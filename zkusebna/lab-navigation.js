/* Change sections without loading a second page or resetting the existing wardrobe. */
(()=>{'use strict';
 const puppet=document.getElementById('puppet-panel'),shadow=document.getElementById('shadow-panel');
 const pt=document.getElementById('lab-puppet-tab'),st=document.getElementById('lab-shadow-tab');
 let active='panacek', resume=playing;
 function activate(){
  const next=location.hash==='#stin'?'stin':'panacek';
  if(next!==active){
   if(next==='stin'){resume=playing;playing=false;}
   else{playing=resume;last=null;labelPause();}
   active=next;
  }
  puppet.hidden=next!=='panacek';shadow.hidden=next!=='stin';
  if(next==='panacek'){pt.setAttribute('aria-current','page');st.removeAttribute('aria-current');}
  else{st.setAttribute('aria-current','page');pt.removeAttribute('aria-current');}
  document.dispatchEvent(new CustomEvent('lab-panel-change',{detail:next}));
 }
 addEventListener('hashchange',activate);activate();
})();