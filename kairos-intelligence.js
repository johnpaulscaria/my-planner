/* Kairos Home Intelligence — voice/text assistant for For World actions only. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let pending=[],recognition=null,listening=false;
function speak(text){
 if(!('speechSynthesis' in window))return;
 try{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-IN';u.rate=1;window.speechSynthesis.speak(u);}catch(e){}
}
function snapshot(){return window.KairosWorldAI?window.KairosWorldAI.snapshot():null;}
function actionLabel(a,data){
 if(a.type==='add_event')return 'Add event: '+a.title+' · '+a.date;
 if(a.type==='add_habit')return 'Add daily task: '+a.title;
 if(a.type==='complete_habit'){const h=data.dailyTasks.find(x=>x.id===a.habitId);return 'Mark complete: '+(h?h.title:'daily task');}
 if(a.type==='move_event'){const ev=data.events.find(x=>x.id===a.eventId);return 'Move '+(ev?ev.title:'event')+' to '+a.date;}
 return 'Unsupported change';
}
function mount(){
 const home=document.getElementById('kairos-home');
 if(!home||home.querySelector('.kairos-intel-home'))return;
 const panel=document.createElement('section');panel.className='kairos-intel kairos-intel-home';
 panel.innerHTML='<div class="kairos-intel-home-top"><div class="kairos-intel-mark">✳</div><div class="kairos-intel-home-copy"><div class="kairos-intel-kicker">YOUR KAIROS ASSISTANT</div><h3>What can I help you with?</h3><p>Talk to Kairos or type an instruction. I can organise your For World workspace.</p></div></div><form class="kairos-intel-compose"><input aria-label="Ask Kairos" placeholder="Ask Kairos anything… e.g. Plan my day" autocomplete="off"><button type="button" class="kairos-intel-mic" aria-label="Speak to Kairos" title="Speak to Kairos">🎙</button><button type="submit" class="kairos-intel-send">Ask ↗</button></form><div class="kairos-intel-status" aria-live="polite">Ready when you are.</div><div class="kairos-intel-output" aria-live="polite"></div><p class="kairos-intel-note">Kairos can read and update For World only. It will ask before applying changes. Voice input requires browser microphone permission.</p>';
 const head=home.querySelector('.home-intro');if(head)head.insertAdjacentElement('afterend',panel);else home.querySelector('.home-content')?.prepend(panel);
 const form=panel.querySelector('form'),input=form.querySelector('input'),out=panel.querySelector('.kairos-intel-output'),status=panel.querySelector('.kairos-intel-status'),mic=panel.querySelector('.kairos-intel-mic'),send=form.querySelector('.kairos-intel-send');
 async function submitInstruction(instruction){
  if(!instruction.trim())return;
  const text=instruction.trim();pending=[];status.textContent='Thinking…';out.replaceChildren();send.disabled=true;mic.disabled=true;
  try{
   if(!window.KairosWorldAI)throw new Error('The planner assistant is not ready. Refresh Kairos and try again.');
   const result=await window.KairosWorldAI.think(text);status.textContent='Here is what I understood';out.textContent=result.message;
   if(result.actions.length){
    const data=snapshot(),list=document.createElement('div');list.className='kairos-intel-actions';
    list.innerHTML=result.actions.map(a=>'<div class="kairos-intel-action">'+esc(actionLabel(a,data))+'</div>').join('')+'<div class="kairos-intel-home-buttons"><button type="button" class="kairos-intel-apply">Approve and apply '+result.actions.length+' change'+(result.actions.length===1?'':'s')+'</button><button type="button" class="kairos-intel-cancel">Cancel</button></div>';
    out.appendChild(list);pending=result.actions;
    list.querySelector('.kairos-intel-apply').addEventListener('click',()=>{
     try{const count=window.KairosWorldAI.apply(pending);pending=[];out.textContent='Done. I applied '+count+' change'+(count===1?'':'s')+' to For World.';status.textContent='Completed';speak('Done. I updated your World workspace.');}
     catch(err){status.textContent='Could not apply changes';out.textContent=err.message||'Please try again.';}
    });
    list.querySelector('.kairos-intel-cancel').addEventListener('click',()=>{pending=[];out.textContent='No changes made.';status.textContent='Cancelled';});
   }
   speak(result.message);
  }catch(err){status.textContent='I need a moment';out.textContent=err.message||'Something went wrong.';}
  finally{send.disabled=false;mic.disabled=false;}
 }
 form.addEventListener('submit',e=>{e.preventDefault();const value=input.value;input.value='';submitInstruction(value);});
 function stopListening(){listening=false;mic.classList.remove('is-listening');mic.textContent='🎙';mic.setAttribute('aria-label','Speak to Kairos');}
 mic.addEventListener('click',()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){status.textContent='Voice input is not supported in this browser. Try Chrome or use the text box.';return;}
  if(listening&&recognition){recognition.stop();return;}
  try{
   recognition=new SR();recognition.lang='en-IN';recognition.interimResults=false;recognition.maxAlternatives=1;
   recognition.onstart=()=>{listening=true;mic.classList.add('is-listening');mic.textContent='■';status.textContent='Listening… speak now';};
   recognition.onresult=e=>{const transcript=e.results[0][0].transcript;input.value=transcript;status.textContent='I heard: “'+transcript+'”';submitInstruction(transcript);};
   recognition.onerror=e=>{status.textContent=e.error==='not-allowed'?'Microphone permission was blocked. Allow microphone access in your browser.':'I could not hear that clearly. Please try again.';stopListening();};
   recognition.onend=stopListening;recognition.start();
  }catch(e){stopListening();status.textContent='Could not start the microphone. Check browser permissions.';}
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
