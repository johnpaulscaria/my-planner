/* Kairos home calendar and dashboard interactions */
(function(){'use strict';
const $=id=>document.getElementById(id), pad=n=>String(n).padStart(2,'0'), dateKey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()), today=()=>dateKey(new Date());
let month=new Date(),selected=today();month.setDate(1);
const api=()=>window.KairosPlannerAPI;
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function monthEvents(){const s=api()?.snapshot?.();return s?.events||[];}
function render(){
 const grid=$('kairos-home-month-grid');if(!grid)return;
 const title=$('kairos-home-month');if(title)title.textContent=month.toLocaleDateString(undefined,{month:'long',year:'numeric'});
 const first=new Date(month.getFullYear(),month.getMonth(),1),offset=(first.getDay()+6)%7,start=new Date(first);start.setDate(1-offset);
 const events=monthEvents();let html='';
 for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const ds=dateKey(d),count=events.filter(e=>e.date===ds||(e.end&&e.date<=ds&&e.end>=ds)).length;html+='<button type="button" class="home-day '+(d.getMonth()!==month.getMonth()?'is-outside ':'')+(ds===today()?'is-today ':'')+(ds===selected?'is-selected':'')+'" data-home-date="'+ds+'"><strong>'+d.getDate()+'</strong>'+(count?'<small>'+count+' '+(count===1?'event':'events')+'</small>':'<small> </small>')+'</button>';}
 grid.innerHTML=html;renderAgenda();
}
function renderAgenda(){
 const head=$('kairos-home-selected-date'),list=$('kairos-home-agenda-list');if(!list)return;
 const d=new Date(selected+'T12:00:00');if(head)head.textContent=d.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
 const events=monthEvents().filter(e=>e.date===selected||(e.end&&e.date<=selected&&e.end>=selected)).sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')));
 list.innerHTML=events.length?events.map(e=>'<div class="kairos-home-event"><b>'+safe(e.title)+'</b><small>'+(e.time?safe(e.time):'All day')+'</small></div>').join(''):'<div class="mute" style="font-size:10px">Nothing scheduled. Add an event to make a plan.</div>';
}
function updateOverview(){
 const p=JSON.parse(localStorage.getItem('planner.v1')||'{}'),tasks=(p.kairosTasks||[]).filter(t=>!t.done),events=(p.events||[]).filter(e=>e.date===today()),books=(p.books||[]).filter(b=>b.status==='reading');
 [['kairos-open-count',tasks.length],['kairos-events-count',events.length],['kairos-reading-count',books.length]].forEach(([id,n])=>{if($(id))$(id).textContent=n;});
 const list=$('kairos-priority-list');if(list)list.innerHTML=tasks.slice(0,6).map(t=>'<li><label><input type="checkbox" data-kairos-done="'+safe(t.id)+'"><span>'+safe(t.text)+'</span></label><small>'+(t.dueDate?'Due '+safe(t.dueDate):'Task')+'</small></li>').join('')||'<li class="priority-empty">Nothing waiting. Enjoy the breathing room.</li>';
}
function bind(){
 document.addEventListener('click',e=>{
  const nav=e.target.closest('[data-home-calendar]');if(nav){const a=nav.dataset.homeCalendar;if(a==='prev')month.setMonth(month.getMonth()-1);if(a==='next')month.setMonth(month.getMonth()+1);if(a==='today'){month=new Date();month.setDate(1);selected=today();}if(a==='add'){const f=$('kairos-home-event-form');if(f){f.hidden=!f.hidden;$('kairos-home-event-title')?.focus();}}render();return;}
  const day=e.target.closest('[data-home-date]');if(day){selected=day.dataset.homeDate;month=new Date(selected+'T12:00:00');month.setDate(1);render();return;}
  const done=e.target.closest('[data-kairos-done]');if(done){setTimeout(()=>{api()?.toggleTask(done.dataset.kairosDone,done.checked);updateOverview();},0);}
 });
 $('kairos-home-event-form')?.addEventListener('submit',e=>{e.preventDefault();const title=$('kairos-home-event-title')?.value.trim();if(!title)return;const r=api()?.createEvent({title,date:selected,time:$('kairos-home-event-time')?.value||'',cat:'other'});if(r?.ok){$('kairos-home-event-title').value='';$('kairos-home-event-time').value='';$('kairos-home-event-form').hidden=true;render();updateOverview();}});
 document.addEventListener('submit',e=>{if(e.target?.id==='kairos-capture-form'){setTimeout(updateOverview,50);}});
}
function init(){const date=$('kairos-home-date');if(date)date.textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'}).toUpperCase();const greet=$('kairos-home-greeting');if(greet)greet.textContent=new Date().toLocaleDateString(undefined,{weekday:'long'}).toUpperCase();const status=$('kairos-home-sync');if(status)status.textContent='Your plans, all in one place';render();updateOverview();bind();window.addEventListener('focus',()=>{render();updateOverview();});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.KairosHome={refresh:()=>{render();updateOverview();}};
})();
