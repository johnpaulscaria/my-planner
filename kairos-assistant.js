/* Kairos Core v2 — AI-assisted planning with local task capture. */
(function(){
'use strict';
const STORE='kairos.core.v1', $=id=>document.getElementById(id);
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto?.randomUUID?crypto.randomUUID():'k-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
function load(){try{const v=JSON.parse(localStorage.getItem(STORE)||'{}');return{tasks:Array.isArray(v.tasks)?v.tasks:[],memories:Array.isArray(v.memories)?v.memories:[],conversations:Array.isArray(v.conversations)?v.conversations:[],preferences:v.preferences||{}};}catch(_){return{tasks:[],memories:[],conversations:[],preferences:{}};}}
let state=load(),busy=false,recognition=null,listening=false;
function persist(){try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){}}
function planner(){try{return JSON.parse(localStorage.getItem('planner.v1')||'{}');}catch(_){return{};}}
function status(s,error=false){const n=$('kairos-core-status');if(n){n.textContent=s;n.classList.toggle('is-error',error);}}
function allTasks(){const api=window.KairosPlannerAPI;return api?.getTasks?api.getTasks():state.tasks;}
function addItem(text,kind='task',dueDate=''){const clean=String(text||'').trim();if(!clean)return false;let item;if(kind==='task'&&window.KairosPlannerAPI?.createTask){const r=window.KairosPlannerAPI.createTask({text:clean,due_date:dueDate});if(!r.ok)return false;item=window.KairosPlannerAPI.getTasks().find(t=>t.id===r.id)||r;state.tasks=window.KairosPlannerAPI.getTasks();}else{item={id:uid(),text:clean.slice(0,240),kind,done:false,createdAt:new Date().toISOString(),dueDate};(kind==='idea'?state.memories:state.tasks).unshift(item);}persist();renderHome();return item;}
function append(role,text){const list=$('kairos-messages');if(!list)return;const node=document.createElement('div');node.className='kairos-message '+(role==='user'?'is-user':'is-assistant');node.textContent=text;list.appendChild(node);list.scrollTop=list.scrollHeight;state.conversations.push({role,text:String(text).slice(0,1800),at:new Date().toISOString()});state.conversations=state.conversations.slice(-30);persist();}
function renderHome(){
 const p=planner(),tasks=allTasks().filter(t=>!t.done),events=Array.isArray(p.events)?p.events:[],habits=Array.isArray(p.habits)?p.habits:[],books=Array.isArray(p.books)?p.books:[];
 const todayEvents=events.filter(e=>e&&e.date===today()).sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')));
 const upcoming=events.filter(e=>e&&e.date>today()).sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(0,3);
 const over=document.querySelector('.home-intro .home-overline');if(over)over.textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'2-digit',month:'long',year:'numeric'}).toUpperCase();
 const h=$('kairos-greeting');if(h)h.textContent=(new Date().getHours()<12?'Good morning':new Date().getHours()<18?'Good afternoon':'Good evening')+'.';
 const d=$('kairos-briefing-date');if(d)d.textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
 [['kairos-open-count',tasks.length],['kairos-events-count',todayEvents.length],['kairos-reading-count',books.filter(b=>b.status==='reading').length]].forEach(([id,n])=>{if($(id))$(id).textContent=n;});
 const brief=$('kairos-briefing-list');if(brief)brief.innerHTML=[
  ...todayEvents.slice(0,3).map(e=>'<li><span class="brief-dot"></span><span><b>'+safe(e.title||'Untitled event')+'</b><small>'+(e.time?safe(e.time)+' · ':'')+'Today</small></span></li>'),
  ...(tasks.length?['<li><span class="brief-dot brief-dot-cyan"></span><span><b>'+tasks.length+' open tasks</b><small>'+safe(tasks[0].text)+'</small></span></li>']:['<li><span class="brief-dot brief-dot-cyan"></span><span><b>Clear space for one priority</b><small>Ask Kairos to create your next task.</small></span></li>']),
  ...(upcoming.length?upcoming.slice(0,1).map(e=>'<li><span class="brief-dot brief-dot-gold"></span><span><b>Coming up: '+safe(e.title)+'</b><small>'+safe(e.date)+'</small></span></li>'):['<li><span class="brief-dot brief-dot-gold"></span><span><b>Keep room for what matters</b><small>Plan work, learning and rest.</small></span></li>'])
 ].join('');
 const list=$('kairos-priority-list');if(list)list.innerHTML=tasks.slice(0,5).map(t=>'<li><label><input type="checkbox" data-kairos-done="'+safe(t.id)+'"><span>'+safe(t.text)+'</span></label><small>'+(t.dueDate?'Due '+safe(t.dueDate):'Task')+'</small></li>').join('')||'<li class="priority-empty">Nothing waiting. Ask Kairos to plan something.</li>';
}
function context(){const p=planner();return{today:today(),tasks:allTasks().slice(0,25).map(t=>({text:t.text,done:t.done})),events:(p.events||[]).slice(0,20).map(e=>({title:e.title,date:e.date,time:e.time})),habits:(p.habits||[]).slice(0,20).map(h=>({t:h.t})),books:(p.books||[]).slice(0,20).map(b=>({title:b.title,status:b.status}))};}
function runActions(actions){
 const results=[];const api=window.KairosPlannerAPI;
 for(const a of (Array.isArray(actions)?actions.slice(0,5):[])){
  if(a.type==='create_task'){const v=addItem(a.text,'task',a.due_date||'');if(v)results.push('Task added: '+v.text);}
  else if(a.type==='create_idea'){const v=addItem(a.text,'idea');if(v)results.push('Idea saved: '+v.text);}
  else if(a.type==='create_event'&&api){const v=api.createEvent(a);if(v.ok)results.push('Calendar event created: '+v.title+' ('+a.date+').');else results.push(v.error);}
  else if(a.type==='create_habit'&&api){const v=api.createHabit(a);if(v.ok)results.push('Daily habit created: '+v.title+'.');else results.push(v.error);}
  else if(a.type==='create_book'&&api){const v=api.createBook(a);if(v.ok)results.push('Book added to Reading Room: '+v.title+'.');else results.push(v.error);}
  else if(a.type==='create_quote'&&api){const v=api.createQuote(a);if(v.ok)results.push('Quote saved.');else results.push(v.error);}
 }
 return results;
}
function localCommand(text){
 const m=text.match(/^\s*(?:please\s+)?(?:add|create|remind me to|remember to)\s+(?:a task to\s+|a task\s+|task\s+)?(.+)$/i);
 if(m){const item=addItem(m[1].replace(/[.!?]+$/,'').trim(),'task');return item?'Added to your Kairos task list: '+item.text+'.':'';}
 const idea=text.match(/^\s*(?:save|capture)\s+(?:this )?(?:idea|thought)[: ]+(.+)$/i);
 if(idea){const item=addItem(idea[1],'idea');return item?'Saved that in your Ideas list.':'';}
 return '';
}
async function send(source='text'){
 const input=$('kairos-chat-input'),text=input?.value.trim();if(!text||busy)return;
 input.value='';append('user',text);busy=true;status('THINKING · KAIROS AI');
 const direct=localCommand(text);
 if(direct){append('assistant',direct);busy=false;status('READY');return;}
 try{
  const api=window.KairosPlannerAPI;
  if(!api?.askAI)throw new Error('AI connection is not available in this version.');
  const result=await api.askAI(text,context());
  if(result?.error)throw new Error(result.error);
  const done=runActions(result.actions);
  append('assistant',[result.reply||'Here is what I suggest.',...done].join('\n\n'));
  status('READY · ACTIONS SYNCED');
 }catch(e){
  append('assistant','I could not reach the AI service. '+(e.message||'Please try again.')+' You can still add a task by starting your message with “Add task…”.');
  status('AI CONNECTION ISSUE',true);
 }
 busy=false;
}
function setupVoice(){
 const mic=$('kairos-mic'),statusNode=$('kairos-voice-status');if(!mic)return;
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){mic.disabled=true;if(statusNode)statusNode.textContent='Voice input is not supported in this browser. You can type instead.';return;}
 recognition=new SR();recognition.lang='en-IN';recognition.interimResults=false;recognition.continuous=false;
 recognition.onstart=()=>{listening=true;mic.classList.add('is-listening');mic.setAttribute('aria-pressed','true');if(statusNode)statusNode.textContent='Listening…';};
 recognition.onresult=e=>{const t=Array.from(e.results).map(r=>r[0].transcript).join(' ').trim();if($('kairos-chat-input'))$('kairos-chat-input').value=t;};
 recognition.onerror=e=>{if(statusNode)statusNode.textContent=e.error==='not-allowed'?'Microphone permission blocked.':'I did not catch that. Try again.';};
 recognition.onend=()=>{listening=false;mic.classList.remove('is-listening');mic.setAttribute('aria-pressed','false');if($('kairos-chat-input')?.value.trim())send('voice');else if(statusNode)statusNode.textContent='Ready when you are.';};
 mic.addEventListener('click',()=>{if(listening){recognition.stop();return;}try{recognition.start();}catch(_){if(statusNode)statusNode.textContent='Microphone is busy.';}});
}
function bind(){
 $('kairos-chat-form')?.addEventListener('submit',e=>{e.preventDefault();send();});
 $('kairos-capture-form')?.addEventListener('submit',e=>{e.preventDefault();const input=$('kairos-capture-input'),kind=$('kairos-capture-type')?.value||'task';if(input?.value.trim()){const v=addItem(input.value,kind);input.value='';status(kind==='idea'?'IDEA SAVED':'TASK ADDED');}});
 $('kairos-priority-list')?.addEventListener('change',e=>{const id=e.target?.dataset?.kairosDone;if(!id)return;const t=allTasks().find(x=>x.id===id);if(t){if(window.KairosPlannerAPI?.toggleTask)window.KairosPlannerAPI.toggleTask(id,!!e.target.checked);else{t.done=!!e.target.checked;t.completedAt=t.done?new Date().toISOString():'';}state.tasks=allTasks();persist();renderHome();}});
 const messages=$('kairos-messages');if(messages&&!messages.children.length)state.conversations.slice(-8).forEach(m=>{const n=document.createElement('div');n.className='kairos-message '+(m.role==='user'?'is-user':'is-assistant');n.textContent=m.text;messages.appendChild(n);});
 setupVoice();
 document.querySelectorAll('[data-kairos-prompt]').forEach(b=>b.addEventListener('click',()=>{const i=$('kairos-chat-input');if(i){i.value=b.dataset.kairosPrompt||'';i.focus();}}));
}
function init(){if(!$('kairos-command-centre'))return;const api=window.KairosPlannerAPI;if(api?.getTasks){const existing=api.getTasks();if(!existing.length&&state.tasks.length){state.tasks.slice().reverse().forEach(t=>api.createTask({text:t.text,due_date:t.dueDate||''}));}state.tasks=api.getTasks();}renderHome();bind();status('READY · PERSONAL AI');}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.KairosCore={refresh:renderHome,addTask:t=>addItem(t,'task'),addIdea:t=>addItem(t,'idea'),getStatus:()=>({mode:'ai-assisted',openTasks:state.tasks.filter(t=>!t.done).length,savedIdeas:state.memories.length})};
})();