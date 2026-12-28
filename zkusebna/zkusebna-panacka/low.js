"use strict";
const lowModes={slide:"Skluz",crawl:"Plazení"};
const slideDuration=480,walkLead=750,crawlCycle=960;
function lowState(id,ms){
 const t=ms%verticalDuration(id);
 if(id==="slide"){
  const s=Math.max(0,Math.min(slideDuration,t-walkLead));
  // Integrate the game's 420 to 255 speed ramp. Preview follows the actor.
  const travel=116/375*(t-s+(420*s-82.5*s*s/slideDuration)/230);
  if(t<walkLead||t>=walkLead+slideDuration){
   return {walk:Math.floor((t-s)/31.25)%24,travel,phase:"Chůze"};
  }
  return {frame:Math.min(29,Math.floor(s*30/slideDuration)),travel,phase:s<145?"Do skluzu":s<340?"Skluz":"Vstávání"};
 }
 const movement=t-450;
 const travel=Math.max(0,Math.min(4*crawlCycle,movement))*136/crawlCycle;
 if(movement<0)return {frame:Math.floor(t/30),travel,phase:"Na kolena"};
 if(movement<4*crawlCycle)return {frame:15+Math.floor(movement%crawlCycle/32),travel,phase:"Plazení"};
 return {frame:Math.max(0,14-Math.floor((movement-4*crawlCycle)/30)),travel,phase:movement<4*crawlCycle+450?"Vstávání":"Klid"};
}
function paintLow(c,id,clock){
 const s=lowState(id,clock);
 c.save();c.translate(390,108);
 c.fillStyle="#a4bd87";c.fillRect(-390,504,780,3);
 c.fillStyle="#a5be9166";
 for(let x=-408-s.travel%68;x<400;x+=68)c.fillRect(x,515,20,4);
 c.beginPath();c.rect(-390,-108-hatExtraTop(),780,612+hatExtraTop());c.clip();
 if(s.walk!==undefined){
  walkBody(c,s.walk);
  dress(c,"walk",s.walk,0,clock);
 }else sheetBody(c,id,s.frame);
 c.restore();output.value=s.phase;
}