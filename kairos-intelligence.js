/* Kairos Intelligence UI: only mounted inside For World. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let pending=[];
function mount(){
 const dash=document.getElementById('v-dash');
 if(!dash||document.documentElement.dataset.kairosWorld!=='worldly'||dash.querySelector('.kairos-intel'))return;
 const panel=document.createElement('section');panel.className='kairos-intel';
 panel.innerHTML='<div class="kairos-intel-head"><div class="kairos-intel-mark">✳</div><div><div class="kairos-intel-kicker">KAIROS INTELLIGENCE · WORLD</div><h3>Tell Kairos what to do.</h3><p>Plan, organise and update your workspace using everyday language.</p></div></div><form class="kairos-intel-compose"><input aria-label="Instruction for Kairos" placeholder="e.g. Add a daily task to practise SQL…" autocomplete="off"><button type="submit">Ask Kairos ↗</button></form><div class="kairos-intel-output" aria-live="polite"></div><p class="kairos-intel-note">Kairos will show proposed changes before applying them. Your For Heaven workspace is not connected.</p>';
 dash.insertBefore(panel,dash.firstChild);
 const form=panel.querySelector('form'),input=form.querySelector('input'),out=panel.querySelector('.kairos-intel-output');
 form.addEventListener('submit',async e=>{
  e.preventDefault();const instruction=input.value.trim();if(!instruction)return;
  const submit=form.querySelector('button');submit.disabled=true;submit.textContent='Thinking…';out.textContent='Understanding your instruction…';pending=[];
  try{
   if(!window.KairosWorldAI)throw new Error('Kairos Intelligence is still loading. Refresh and try again.');
   const result=await window.KairosWorldAI.think(instruction);out.textContent=result.message;
   pending=result.actions;
   if(pending.length){
    const list=document.createElement('div');list.className='kairos-intel-actions';
    const labels=pending.map(a=>{
     if(a.type==='add_event')return 'Add event: '+a.title+' · '+a.date;
     if(a.type==='add_habit')return 'Add daily task: '+a.title;
     if(a.type==='complete_habit'){const h=window.KairosWorldAI.snapshot().dailyTasks.find(x=>x.id===a.habitId);return 'Mark complete: '+(h?h.title:'daily task');}
     if(a.type==='move_event'){const ev=window.KairosWorldAI.snapshot().events.find(x=>x.id===a.eventId);return 'Move '+(ev?ev.title:'event')+' to '+a.date;}
     return 'Unsupported change';
    });
    list.innerHTML=labels.map(x=>'<div class="kairos-intel-action">'+esc(x)+'</div>').join('')+'<button type="button" class="kairos-intel-apply">Approve and apply '+pending.length+' change'+(pending.length===1?'':'s')+'</button>';
    out.appendChild(list);
    list.querySelector('button').addEventListener('click',()=>{
     try{const n=window.KairosWorldAI.apply(pending);pending=[];out.textContent='Done. Applied '+n+' change'+(n===1?'':'s')+' to your World workspace.';mount();}
     catch(err){out.textContent=err.message||'Could not apply those changes.';}
    });
   }
   input.value='';
  }catch(err){out.textContent=err.message||'Something went wrong.';}
  finally{submit.disabled=false;submit.textContent='Ask Kairos ↗';}
 });
}
const observer=new MutationObserver(mount);
function start(){mount();const target=document.getElementById('v-dash');if(target)observer.observe(target,{childList:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
document.addEventListener('click',e=>{if(e.target.closest('[data-enter-world="worldly"]'))setTimeout(mount,100);});
})();
