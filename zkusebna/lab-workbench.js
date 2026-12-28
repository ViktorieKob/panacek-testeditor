/* Toolbar delegates to the original studio controls; animation and wardrobe stay independent. */
(()=>{
 'use strict';
 const controls=[...document.querySelectorAll('[data-lab-control]')];
 const isShadow=()=>location.hash==='#stin';
 const sync=()=>{
  const part=isShadow()?'shadow':'puppet';
  for(const button of controls){
   const native=document.getElementById(button.dataset.labControl);
   if(!native)continue;
   button.hidden=button.dataset.labPart!==part;
   button.disabled=native.disabled||native.hidden;
   const pressed=native.getAttribute('aria-pressed');
   if(pressed!==null)button.setAttribute('aria-pressed',pressed);
   const name=native.textContent.trim();
   button.title=name;button.setAttribute('aria-label',name);
   const label=button.querySelector('span');
   if(button.dataset.labControl==='shadow-single')label.textContent=pressed==='true'?'Více':'Jeden';
   else if(button.dataset.labControl==='shadow-bare')label.textContent='Postava';
   else label.textContent=name;
   const path=button.querySelector('path');
   if(button.dataset.labControl==='pause'||button.dataset.labControl==='shadow-pause'){
    path.setAttribute('d',name==='Přehrát'||name==='Pokračovat'?'M8 5v14l12-7Z':'M9 5v14M15 5v14');
   }
  }
 };
 for(const button of controls){
  const native=document.getElementById(button.dataset.labControl);
  if(!native)continue;
  button.addEventListener('click',()=>{native.click();sync()});
  new MutationObserver(sync).observe(native,{attributes:true,childList:true,characterData:true,subtree:true});
 }
 // Both panels are always visible: legacy selectors stay available to the original renderer.
 const motion=document.getElementById('motions'),closet=document.getElementById('closet');
 function showBoth(){if(motion.hidden)motion.hidden=false;if(closet.hidden)closet.hidden=false}
 new MutationObserver(showBoth).observe(motion,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(showBoth).observe(closet,{attributes:true,attributeFilter:['hidden']});
 showBoth();
 document.addEventListener('lab-panel-change',sync);
 sync();
})();