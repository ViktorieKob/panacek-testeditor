"use strict";
// V80 opt-in sequences. One articulated actor, original object anchors and
// original interaction timing. No inventory or gameplay state is mutated.
const taskModes={crateJourney:"Chůze · zvednout, nést, položit",pushJourney:"Příchod · tlačení bedny · odchod",leverJourney:"Příchod · páka · odchod",buttonJourney:"Příchod · tlačítko · odchod",valveJourney:"Příchod · ventil · odchod",plateJourney:"Příchod · tlaková deska · odchod",winchJourney:"Příchod · naviják · odchod",cancelLever:"Přerušení dosahu k páce",axeJourney:"Vyjmout · sekera · uložit",swordJourney:"Vyjmout · meč · uložit",hammerJourney:"Vyjmout · kladivo · uložit",pickaxeJourney:"Vyjmout · krumpáč · uložit",sawJourney:"Vyjmout · pila · uložit",cancelHammer:"Přerušení nápřahu kladiva"};
const taskControllerIds={leverJourney:"controlLever",buttonJourney:"controlButton",valveJourney:"controlValve",plateJourney:"controlPlate",cancelLever:"controlLever"};
const taskToolIds={axeJourney:"toolAxe",swordJourney:"toolSword",hammerJourney:"toolHammer",pickaxeJourney:"toolPickaxe",sawJourney:"toolChainsaw",cancelHammer:"toolHammer"};
const taskAssets=["idle-profile-head","torso","arm","leg","interaction-crate"];
const taskTimes={crateJourney:10200,pushJourney:6588,leverJourney:4788,buttonJourney:4288,valveJourney:4988,plateJourney:6088,winchJourney:8888,cancelLever:3388,axeJourney:7088,swordJourney:7588,hammerJourney:7388,pickaxeJourney:7688,sawJourney:8888,cancelHammer:5888};
const taskApproachTime=944,taskEquipTime=1200;
const taskE=p=>interactionEase(p),taskP=interactionPoint,taskLen=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
function taskAssetList(id){
 return taskToolIds[id]?[...toolAssets,toolAssetIds[taskToolIds[id]]]:
  taskControllerIds[id]?controlAssets:id==="winchJourney"?utilityAssets:taskAssets;
}
function taskCopy(r){return {track:r.track.map(c=>c.map(p=>[...p])),head:[...r.head]};}
function taskFeet(r){return [r.track[1][2],r.track[2][2]];}
function taskAngle(a,b,q){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*q;}
function taskBone(a,from,to,q){
 const ang=taskAngle(Math.atan2(from[1][1]-from[0][1],from[1][0]-from[0][0]),Math.atan2(to[1][1]-to[0][1],to[1][0]-to[0][0]),q);
 const l=interactionMix(taskLen(...from),taskLen(...to),q);
 return [a[0]+l*Math.cos(ang),a[1]+l*Math.sin(ang)];
}
// Angle blending of arms avoids the halfway "shortened limb". Legs use
// explicitly planted ankle targets and the original chain lengths.
function taskBlend(a,b,q,feet=null){
 const r=transitionMix(a,b,q);
 for(const i of [0,3]){
  const ac=a.track[i],bc=b.track[i],c=r.track[i];
  c[1]=taskBone(c[0],[ac[0],ac[1]],[bc[0],bc[1]],q);
  c[2]=taskBone(c[1],[ac[1],ac[2]],[bc[1],bc[2]],q);
 }
 if(feet){
  let shift=0;
  for(const [j,i] of [1,2].entries()){
   const l=interactionMix(taskLen(a.track[i][0],a.track[i][1])+taskLen(a.track[i][1],a.track[i][2]),taskLen(b.track[i][0],b.track[i][1])+taskLen(b.track[i][1],b.track[i][2]),q)-.015;
   const dx=feet[j][0]-r.track[i][0][0],dy=feet[j][1]-r.track[i][0][1];if(dy>0)shift=Math.max(shift,dy-Math.sqrt(Math.max(0,l*l-dx*dx)));
  }
  if(shift>0){for(const i of [0,3,4])for(const p of r.track[i])p[1]+=shift;r.head[1]+=shift;for(const i of [1,2])r.track[i][0][1]+=shift;}
  for(const [j,i] of [1,2].entries()){
   const aa=a.track[i],bb=b.track[i],c=r.track[i],l1=interactionMix(taskLen(aa[0],aa[1]),taskLen(bb[0],bb[1]),q),l2=interactionMix(taskLen(aa[1],aa[2]),taskLen(bb[1],bb[2]),q);
   const v=[c[3][0]-c[2][0],c[3][1]-c[2][1]];
   r.track[i]=[...interactionIK(c[0],feet[j],l1,l2,-1),toolAdd(feet[j],v)];
  }
 }
 return r;
}
// Final stance defines where the last supporting step must land. One full
// half-cycle, then an analytic brake; the nearer ankle is fixed in world
// coordinates during the entire brake.
function taskApproach(t,goal,pose){
 const near=pose.track[2][2],far=pose.track[1][2],stop=65-near[0],base=goal-stop;
 if(t<=375){return {x:base-116+t*transitionV,r:transitionRig(transitionClip("walk",12+t/750*24)),phase:"Přichází"};}
 const p=interactionClamp((t-375)/569),q=taskE(p),x=base+stop*(2*p-p*p);
 const moving=transitionRig(transitionClip("walk",0)),front=[base+65-x,interactionMix(482,near[1],q)];
 const back=taskP([base-65,482],[goal+far[0],far[1]],q);back[1]-=37*Math.sin(Math.PI*p)**2;
 return {x,r:p===1?taskCopy(pose):taskBlend(moving,pose,q,[[back[0]-x,back[1]],front]),phase:"Dokončí krok · zastaví"};
}
function taskRetreat(t,goal,pose){const s=taskApproach(taskApproachTime-t,goal,pose);return {...s,phase:t<570?"Ustoupí od předmětu":"Odchází pozpátku"};}
// Original pickup/lower pose, but fixed standing feet and contact-aware
// carry gait. The crate is one rigid shared body and never teleports.
function taskLiftRig(s,walk=null){
 const base=interactionRig({...s,walkBlend:0,walk:0}),r=taskCopy(base),up=s.raised;
 let feet=[[26,482],[-23,482]],toe=[[50,488],[1,488]];
 if(walk){
  const idle=transitionWalk(0).r,delta=(i,j)=>[walk.r.track[i][j][0]-idle.track[i][j][0],walk.r.track[i][j][1]-idle.track[i][j][1]];
  for(let j=0;j<3;j++)r.track[4][j]=toolAdd(r.track[4][j],delta(4,j));
  r.head=toolAdd(r.head,[walk.r.head[0]-idle.head[0],walk.r.head[1]-idle.head[1]]);
  for(const [j,i] of [1,2].entries()){feet[j]=toolAdd(feet[j],delta(i,2));toe[j]=toolAdd(toe[j],delta(i,3));}
 }
 // Preserve exact ankle contacts with consistent 85 px segments.
 let dy=0;
 for(const [j,i] of [1,2].entries()){const hip=[r.track[4][2][0]+(i===1?-7:7),r.track[4][2][1]],dx=feet[j][0]-hip[0];dy=Math.max(dy,feet[j][1]-hip[1]-Math.sqrt(Math.max(0,169.98**2-dx**2)));}
 for(const p of r.track[4])p[1]+=dy;r.head[1]+=dy;
 for(const [j,i] of [1,2].entries()){
  const hip=[r.track[4][2][0]+(i===1?-7:7),r.track[4][2][1]];
  r.track[i]=[...interactionIK(hip,feet[j],85,85,-1),toe[j]];
 }
 const top=r.track[4][0],box=[base.box[0]+(top[0]-base.track[4][0][0])*up,base.box[1]+(top[1]-base.track[4][0][1])*up];
 const grips=[[box[0]-8,box[1]-39],[box[0]-29,box[1]-14]];
 for(const [j,i] of [0,3].entries()){
  const shoulder=[top[0]+(i===0?11:-9),top[1]+14],relax=[shoulder[0]+(i===0?36:-10),shoulder[1]+109];
  r.track[i]=interactionIK(shoulder,taskP(relax,grips[j],s.reach),62,60,1);
 }
 return {...r,box,gripFar:grips[0],gripNear:grips[1]};
}
const taskCrateStart=350,taskCrateEnd=taskCrateStart+421;
function taskCrate(t){
 const grab=interactionState("pickup",0),lift=interactionState("pickup",2999.9),lower=interactionState("putdown",3199.9),a=taskApproachTime,b=a+3000,d=b+2650;
 let r,x,box,held=false,phase;
 if(t<a){const s=taskApproach(t,taskCrateStart,taskLiftRig(grab));({r,x,phase}=s);box=[taskCrateStart+130,actionGround-43];}
 else if(t<b){const s=interactionState("pickup",t-a);r=taskLiftRig(s);x=taskCrateStart;box=actionWorld(x,r.box);held=s.held;phase=s.phase;}
 else if(t<d){const w=transitionWalk(t-b);r=taskLiftRig(lift,w);x=taskCrateStart+w.x-218;box=actionWorld(x,r.box);held=true;phase=w.phase==="Stojí · chodidla zůstávají na místě"?"Zastaví s bednou":"Přenáší bednu · obě ruce v úchopu";}
 else if(t<d+3200){const s=interactionState("putdown",t-d);r=taskLiftRig(s);x=taskCrateEnd;box=actionWorld(x,r.box);held=s.held;phase=s.phase;}
 else{x=taskCrateEnd;r=taskLiftRig(lower);box=actionWorld(x,r.box);phase="Bedna položená · volné ruce";}
 return {id:"crateJourney",x,t,r,box,held,phase,grips:r.gripFar?[actionWorld(x,r.gripFar),actionWorld(x,r.gripNear)]:null};
}
function taskMachine(id,t){
 const ctl=taskControllerIds[id],cancel=id==="cancelLever",source=ctl?u=>controlState(ctl,u):id==="pushJourney"?utilityPush:u=>utilityHoist("operateWinch",u),
 duration=cancel?1500:ctl?controlTimes[ctl]:id==="pushJourney"?utilityTimes.pushCrate:utilityTimes.operateWinch;
 const start=source(0),last=source(cancel?0:duration-.0001),u=t-taskApproachTime;
 let s,pose,phase;
 if(u<0){s=start;pose=taskApproach(t,s.x,s.r);phase=pose.phase;}
 else if(u<duration){
  // Deliberately interrupted BEFORE the switch is engaged. Ease into the
  // partial reach, stop, then reverse; the device never changes state.
  const at=cancel?620*taskE(u<750?u/750:(1500-u)/750):u;
  s=source(at);pose=s;phase=cancel?(u<750?"Začíná sahat k páce":"Přeruší dosah · páka nesepne"):s.phase;
 }else{s=last;pose=taskRetreat(u-duration,s.x,s.r);phase=pose.phase;}
 return {...s,...pose,id,t,phase,source:s,device:ctl?ctl:id==="pushJourney"?"pushCrate":"operateWinch",active:u>=0&&u<duration};
}
function taskToolRest(ready){
 const r=taskCopy(ready.r);
 for(const i of [0,3]){const a=r.track[i][0],target=[a[0]+(i===0?8:-10),a[1]+112];r.track[i]=interactionIK(a,target,62,60,1);}
 return r;
}
function taskEquip(id,t,ready,rest){
 const q=taskE(t/360),lift=taskE((t-360)/840),show=taskE((t-360)/440),hip=taskCopy(rest),a=hip.track[3][0];
 hip.track[3]=interactionIK(a,[a[0]-19,a[1]+83],62,60,1);
 let r;
 if(t<360)r=taskBlend(rest,hip,q);
 else{
  r=taskBlend(hip,ready.r,lift);
  // Secondary hand only closes on its actual second anchor at full equip.
  if(ready.second){const far=taskE((t-620)/580);r.track[0]=taskBlend(rest,ready.r,far).track[0];}
 }
 const x=ready.x,angle=taskAngle(.22,ready.angle,lift);
 return {x,r,world:actionWorld(x,r.track[3][2]),angle,scale:show,second:t>=1200?ready.second:null,t,phase:t<360?"Sahá k inventáři":t<800?"Vyjímá nástroj · úchop":"Připraví nástroj k práci"};
}
function taskTool(id,t){
 const key=taskToolIds[id],cancel=id==="cancelHammer",ready=toolState(key,0),rest=taskToolRest(ready),duration=cancel?1600:toolTimes[key],
 a=taskApproachTime,b=a+taskEquipTime,d=b+duration,e=d+taskEquipTime;
 let s,phase,active=false;
 if(t<a){s=taskApproach(t,ready.x,rest);phase=s.phase;}
 else if(t<b){s=taskEquip(key,t-a,ready,rest);phase=s.phase;}
 else if(t<d){
  const elapsed=t-b,at=cancel?900*taskE(elapsed<800?elapsed/800:(1600-elapsed)/800):elapsed;
  s=toolState(key,at);s.scale=1;active=true;phase=cancel?(elapsed<800?"Nápřah · přeruší před úderem":"Zastaví švih a vrátí nástroj"):s.phase;
 }else if(t<e){s=taskEquip(key,taskEquipTime-(t-d),ready,rest);phase="Uloží nástroj do inventáře";}
 else{s=taskRetreat(t-e,ready.x,rest);phase=s.phase;}
 return {...s,id,t,phase,key,sourceTime:active?s.t:0,scale:s.scale??0,active,cancel};
}
function taskState(id,clock){
 const t=((clock%taskTimes[id])+taskTimes[id])%taskTimes[id];
 return id==="crateJourney"?taskCrate(t):taskToolIds[id]?taskTool(id,t):taskMachine(id,t);
}
function taskActor(c,s,prop=null,farGrip=false){
 toolArmLayer(c,s,0);const body=toolBodyLayer(s);
 c.drawImage(body.canvas,s.x-body.ox,actionY-body.oy);
 if(prop)prop();
 if(farGrip)c.drawImage(toolFarGrip(s,body),s.x-body.ox,actionY-body.oy);
 toolArmLayer(c,s,3);
}
function taskPaint(c,id,clock){
 const s=taskState(id,clock);
 c.fillStyle="#a4bd87";c.fillRect(0,actionGround,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,actionGround+11,31,3);
 c.save();if(id==="pushJourney")c.translate(70,0);else if(id==="crateJourney")c.translate(25,0);
 interactionShadow(c,s.x,actionGround,66);
 if(id==="crateJourney"){
  interactionShadow(c,s.box[0],actionGround,43,.23);
  taskActor(c,s,()=>c.drawImage(art["interaction-crate"],s.box[0]-43,s.box[1]-43,86,86),s.held);
 }else if(taskToolIds[id]){
  const b=toolTarget(s.key),view={...s,id:s.key,t:s.sourceTime};toolMaterial(c,b,view);
  taskActor(c,s,s.scale>0?()=>{const spec=toolSpecs[s.key],size=toolSize(s.key);c.save();c.translate(...s.world);c.rotate(s.angle);c.scale(s.scale,s.scale);c.drawImage(art[toolAssetIds[s.key]],-spec.grip[0]*size[0],-spec.grip[1]*size[1],...size);
   if(s.live){c.strokeStyle="#d6c9a6";c.lineWidth=1.5;c.setLineDash([3,5]);c.lineDashOffset=-s.sourceTime*.09;c.beginPath();c.moveTo((.56-spec.grip[0])*size[0],(.60-spec.grip[1])*size[1]);c.lineTo((.94-spec.grip[0])*size[0],(.60-spec.grip[1])*size[1]);c.stroke();}
   c.restore();}:null,!!s.second);
  if(s.active&&!s.cancel)toolChips(c,b,view);
 }else{
  if(s.device==="pushCrate")utilityCrate(c,s.source.box);
  else if(s.device==="operateWinch")utilityHoistScene(c,s.source);
  else controlPaintDevice(c,{...s.source,id:s.device});
  taskActor(c,s);
 }
 c.restore();output.value=s.phase;
}