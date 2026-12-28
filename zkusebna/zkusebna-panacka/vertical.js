"use strict";
const verticalModes={...taskModes,...specialModes,...transitionModes,...utilityModes,...gardenModes,...accessModes,...controlModes,...powerModes,...ignitionModes,...toolModes,...actionModes,...interactionModes,...deathModes,...ropeModes,...waterModes,...surfaceModes,...lowModes,step:"Nízký schod",fall:"Pád z výšky",up:"Žebřík nahoru",down:"Žebřík dolů",hold:"Zastavení na žebříku"};
const ladderMode=id=>["up","down","hold"].includes(id);
function verticalDuration(id){
 if(id in taskModes)return taskTimes[id];
 if(id in specialModes)return specialTimes[id];
 if(id in transitionModes)return transitionTimes[id];
 if(id in utilityModes)return utilityTimes[id];
 if(id in gardenModes)return gardenTimes[id];
 if(id in accessModes)return accessTimes[id];
 if(id in controlModes)return controlTimes[id];
 if(id in powerModes)return powerTimes[id];
 if(id in ignitionModes)return ignitionTimes[id];
 if(id in toolModes)return toolTimes[id];
 if(id in actionModes)return actionTimes[id];
 if(id in interactionModes)return interactionTimes[id];
 if(id in deathModes)return deathDuration(id);
 if(id in ropeModes)return ropeTimes[id];
 if(id in waterModes)return id==="tread"?4500:id==="swim"?3600:7200;
 if(id in surfaces)return surfaces[id].period*3;
 if(id==="slide")return 2*walkLead+slideDuration;
 if(id==="crawl")return 1350+4*crawlCycle;
 if(ladderMode(id))return id==="hold"?4900:3800;
 return 1560+Math.sqrt(2*(id==="step"?23:94)/1100)*1000;
}
function sheetBody(c,id,i,layer="both"){
 const ladder=id==="ladder",h=ladder?512:392;
 shod(c,id,i,()=>c.drawImage(art[id+"-sheet-"+Math.floor(i/15)],i%5*420,Math.floor(i%15/5)*h,420,h,-210,512-h,420,h),layer);
 const [dx,dy]=jumpHeads[id][i];
 c.drawImage(art[ladder?"idle-back-head":"idle-profile-head"],dx-163,dy,326,512);
 dress(c,id,i,0,0,layer);
}
function verticalPaint(c,id,clock){
 if(id in taskModes)return taskPaint(c,id,clock);
 if(id in specialModes)return specialPaint(c,id,clock);
 if(id in transitionModes)return transitionPaint(c,id,clock);
 if(id in utilityModes)return utilityPaint(c,id,clock);
 if(id in gardenModes)return gardenPaint(c,id,clock);
 if(id in accessModes)return accessPaint(c,id,clock);
 if(id in controlModes)return controlPaint(c,id,clock);
 if(id in powerModes)return powerPaint(c,id,clock);
 if(id in ignitionModes)return ignitionPaint(c,id,clock);
 if(id in toolModes)return toolPaint(c,id,clock);
 if(id in actionModes)return actionPaint(c,id,clock);
 if(id in interactionModes)return interactionPaint(c,id,clock);
 if(id in deathModes)return deathPaint(c,id,clock);
 if(id in ropeModes)return ropePaint(c,id,clock);
 if(id in waterModes)return waterPaint(c,id,clock);
 if(id in surfaces)return surfacePaint(c,id,clock);
 if(id in lowModes)return paintLow(c,id,clock);
 const t=clock%verticalDuration(id);
 if(ladderMode(id)){
  let f=Math.max(0,Math.min(119,(t-380)/25));
  if(id==="hold"&&f>=61)f=Math.min(119,Math.max(61,(t-1480)/25));
  if(id==="down")f=119-f;
  const i=Math.round(f),rise=climbTravel[i];
  c.save();c.translate(460,1160);
  c.drawImage(art.rungs,-177,-536,354,536);
  c.fillStyle="#a4bd87";c.fillRect(-460,0,920,6);
  c.fillRect(-460,-464,310,7);c.fillRect(150,-464,310,7);
  c.translate(0,-470-rise);sheetBody(c,"ladder",i);c.restore();
  output.value=id==="hold"&&i===61?"Zastavení":i<16?(id==="down"?"Sestup":"Nástup"):i>101?(id==="down"?"Nástup":"Výstup"):id==="down"?"Dolů":"Nahoru";
  return;
 }
 const duration=verticalDuration(id)-1560;
 const depth=(id==="step"?23:94)*495/64;
 const p=Math.min(1,Math.max(0,(t-520)/duration));
 const after=Math.max(0,t-520-duration);
 const x=514+(Math.min(t,520+duration)-520)*.37;
 const floor=depth+605,y=605+depth*p*p;
 c.fillStyle="#879c70";c.fillRect(0,605,470,11);c.fillRect(470,floor,610,11);
 c.fillStyle="#859b7055";c.fillRect(460,615,10,depth-10);
 c.save();c.translate(x,y-504);
 if(t<375){
  const k=Math.floor(t/31.25);
  walkBody(c,k);
  dress(c,"walk",k,0,t);output.value="Chůze";
 }else if(after>400){
  idleFootPaint(c,"side",()=>c.drawImage(art["idle-profile-legs"],-163,0,326,512));
  for(const part of ["body","head"])c.drawImage(art["idle-profile-"+part],-163,0,326,512);
  dress(c,"side",0,0,t);output.value="Klid";
 }else{
  const k=Math.round(t<520?6*(t-375)/145:after?42+17*after/400:6+36*p);
  sheetBody(c,id,k);output.value=t<520?"Hrana":after?"Dopad":"Pád";
 }
 c.restore();
}