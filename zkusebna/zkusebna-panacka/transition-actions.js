"use strict";
// Opt-in studies: one continuous articulated silhouette, never a crossfade
// of two different figures. Original individual motion clips stay untouched.
const transitionModes={walkStartStop:"Rozchod a zastavení",standJumpReturn:"Postoj → výskok → postoj",walkJumpReturn:"Chůze → skok → chůze",walkSlideReturn:"Chůze → skluz → chůze"};
const transitionTimes={walkStartStop:2650,standJumpReturn:2500,walkJumpReturn:2098.181818181818,walkSlideReturn:1230};
const transitionHeights={walkStartStop:738,standJumpReturn:1480,walkJumpReturn:1480,walkSlideReturn:738};
const transitionAssets=["idle-profile-head","torso","arm","leg"];
const transitionP=interactionPoint,transitionV=116/375;
const transitionClamp=p=>Math.max(0,Math.min(1,p)),transitionEase=p=>p*p*(3-2*p);
const transitionFlight=2*450/1100*1000;
function transitionClip(id,f){
 const list=tracks[id],loop=id==="walk",last=list.length-1;
 const n=loop?((f%list.length)+list.length)%list.length:Math.max(0,Math.min(last,f));
 const a=Math.floor(n),b=loop?(a+1)%list.length:Math.min(last,a+1),q=n-a;
 const head=i=>id==="walk"?[0,list[i][4][0][1]-245]:jumpHeads[id][i];
 return {track:list[a].map((c,k)=>c.map((pt,j)=>transitionP(pt,list[b][k][j],q))),head:transitionP(head(a),head(b),q)};
}
function transitionMix(a,b,p){
 return {track:a.track.map((c,k)=>c.map((pt,j)=>transitionP(pt,b.track[k][j],p))),head:transitionP(a.head,b.head,p)};
}
function transitionSegment(a,b,l){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;return [a[0]+l*dx/d,a[1]+l*dy/d];}
function transitionRig(r,feet=null){
 // Retarget angles, not duplicated skin. Legs use equal rigid segments
 // and exact ankle targets; a small pelvis adjustment prevents lost support
 // at full extension. Toe angle follows the original clip.
 const old=r.track,track=old.map(c=>c.map(p=>[...p]));
 const targets=[1,2].map((idx,i)=>feet?feet[i]:old[idx][2]);
 let adjust=0;
 for(const [i,idx] of [1,2].entries()){
  const dx=targets[i][0]-old[idx][0][0],dy=targets[i][1]-old[idx][0][1];
  if(dy>0)adjust=Math.max(adjust,dy-Math.sqrt(Math.max(0,169.98**2-dx**2)));
 }
 if(adjust>0){for(const c of [0,3,4])for(const p of track[c])p[1]+=adjust;for(const c of [1,2])track[c][0][1]+=adjust;}
 for(const idx of [0,3]){
  const a=track[idx][0],b=transitionSegment(a,[old[idx][1][0],old[idx][1][1]+adjust],62);
  track[idx]=[a,b,transitionSegment(b,[b[0]+old[idx][2][0]-old[idx][1][0],b[1]+old[idx][2][1]-old[idx][1][1]],56)];
 }
 for(const [i,idx] of [1,2].entries()){
  const target=targets[i],leg=interactionIK(track[idx][0],target,85,85,-1);
  track[idx]=[...leg,[target[0]+old[idx][3][0]-old[idx][2][0],target[1]+old[idx][3][1]-old[idx][2][1]]];
 }
 return {track,head:[r.head[0],r.head[1]+adjust]};
}
function transitionWalk(t){
 const idle=transitionClip("jump",0),walk=transitionClip("walk",0),origin=218;
 const start=200,go=653,walkEnd=start+go+750,brake=569;
 const step=101,stop=88,base=step+232;
 let x=origin,r=idle,feet=null,phase="Klidný postoj";
 if(t>=start&&t<start+go){
  const p=(t-start)/go,q=transitionEase(p);x+=step*p*p;
  r=transitionMix(idle,walk,q);
  const lean=9*Math.sin(Math.PI*p);r.track[4][0][0]+=lean;r.track[4][1][0]+=lean*.55;r.head[0]+=lean;for(const idx of [0,3])for(const a of r.track[idx])a[0]+=lean;
  const front=transitionP([-23,482],[step+65,482],q);front[1]-=37*Math.sin(Math.PI*p)**2;
  feet=[[origin+36-x,482],[origin+front[0]-x,front[1]]];phase="Přenos váhy · první krok";
 }else if(t>=start+go&&t<walkEnd){
  const dt=t-start-go;x+=step+dt*transitionV;r=transitionClip("walk",dt/750*24);phase="Plynulá chůze";
 }else if(t>=walkEnd&&t<walkEnd+brake){
  const p=(t-walkEnd)/brake,q=transitionEase(p);x+=base+stop*(2*p-p*p);
  r=transitionMix(walk,idle,q);const far=transitionP([-65,482],[stop+36,482],q);far[1]-=37*Math.sin(Math.PI*p)**2;
  feet=[[origin+base+far[0]-x,far[1]],[origin+base+65-x,482]];phase="Brzdí · dokončí krok";
 }else if(t>=walkEnd+brake){x+=base+stop;phase="Stojí · chodidla zůstávají na místě";}
 return {x,t,r:transitionRig(r,feet),phase,lift:0};
}
function transitionJump(id,t){
 const moving=id==="walkJumpReturn",pre=moving?375:400,prep=245,air=transitionFlight,land=285,elapsed=t-pre;
 const origin=moving?160:540,base=origin+(moving?116:0),liftTime=transitionClamp((elapsed-prep)/air)*air/1000;
 let r,x=base,lift=0,phase,foot=null;
 if(elapsed<0){
  r=moving?transitionClip("walk",12+t/750*24):transitionClip("jump",0);
  x=moving?origin+t*transitionV:origin;phase=moving?"Plynulá chůze":"Klidný postoj";
 }else if(elapsed<prep){
  const p=elapsed/prep;r=transitionClip(moving?"leap":"jump",p*11);
  if(moving){r=transitionMix(transitionClip("walk",0),r,transitionEase(transitionClamp(elapsed/90)));x=base+65-r.track[2][2][0];}
  phase=p<.63?"Pokrčení · příprava":"Odraz";
 }else if(elapsed<prep+air){
  const p=(elapsed-prep)/air;r=transitionClip(moving?"leap":"jump",11+p*33);
  lift=Math.max(0,(450*liftTime-550*liftTime**2)*495/64);
  if(moving)x=base+85+air*p*transitionV;
  phase=p<.43?"Stoupání":p<.57?"Vrchol skoku":"Klesání";
 }else if(elapsed<prep+air+land){
  const dt=elapsed-prep-air,p=dt/land;
  r=transitionClip(moving?"leap":"jump",44+15*p);
  if(moving){r=transitionMix(r,transitionClip("walk",0),transitionEase(transitionClamp((dt-land+95)/95)));x=base+85+air*transitionV+61-r.track[1][2][0];}
  phase=p<.55?"Dopad · kolena tlumí náraz":"Narovnání po dopadu";
 }else{
  const dt=elapsed-prep-air-land;r=moving?transitionClip("walk",dt/750*24):transitionClip("jump",0);
  x=moving?base+85+air*transitionV+126+dt*transitionV:origin;
  phase=moving?"Navazuje chůzí":"Klidný postoj";
 }
 return {x,t,r:transitionRig(r,foot),phase,lift};
}
function transitionSlide(t){
 const pre=375,slide=480,origin=202,dt=t-pre;let x,r,phase;
 if(dt<0){x=origin+t*transitionV;r=transitionClip("walk",12+t/750*24);phase="Chůze";}
 else if(dt<slide){
  const p=dt/slide;const q=transitionEase(transitionClamp(Math.min(dt,slide-dt)/75));
  r=transitionMix(transitionClip("walk",0),transitionClip("slide",29*p),q);
  // Continuous speed at entry and exit, momentum increases on the slide.
  x=origin+116+transitionV*dt+66*(p-Math.sin(2*Math.PI*p)/(2*Math.PI));
  phase=p<.3?"Snižuje těžiště":p<.68?"Skluz po zemi":"Zvedá se do kroku";
 }else{x=origin+116+transitionV*slide+66+(dt-slide)*transitionV;r=transitionClip("walk",(dt-slide)/750*24);phase="Navazuje chůzí";}
 return {x,t,r:transitionRig(r),phase,lift:0};
}
function transitionState(id,clock){
 const t=((clock%transitionTimes[id])+transitionTimes[id])%transitionTimes[id];
 return id==="walkStartStop"?transitionWalk(t):id==="walkSlideReturn"?transitionSlide(t):transitionJump(id,t);
}
function transitionBodyLayer(s,id){
 if(id!=="walkSlideReturn")return toolBodyLayer(s);
 // The existing low-pose collar follows the rotated neck and tucks the
 // scarf upward during the slide. Use it throughout this study so the
 // scarf has no sudden layer/shape switch as the character gets low.
 const g=toolBodyCanvas.getContext("2d"),ox=300,oy=130;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,760,800);g.setTransform(1,0,0,1,ox,oy);
 const oldTrack=tracks.slide,oldHead=jumpHeads.slide;
 tracks.slide=[s.r.track];jumpHeads.slide=[s.r.head];
 try{
  const [,farLeg,nearLeg,,spine]=s.r.track;
  shod(g,"slide",0,()=>{interactionLeg(g,farLeg,true);interactionLeg(g,nearLeg,false);interactionTorso(g,spine);});
  const [hx,hy]=s.r.head;g.drawImage(art["idle-profile-head"],hx-163,hy,326,512);
  dress(g,"slide",0,0,s.t,"body");
 }finally{tracks.slide=oldTrack;jumpHeads.slide=oldHead;}
 return {canvas:toolBodyCanvas,ox,oy};
}
function transitionPaint(c,id,clock){
 const s=transitionState(id,clock),ground=transitionHeights[id]===1480?1354:680;
 c.fillStyle="#a4bd87";c.fillRect(0,ground,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,ground+11,31,3);
 c.fillStyle="rgba(8,19,12,"+(.42-s.lift/2350)+")";c.beginPath();c.ellipse(s.x,ground,116-s.lift*.07,11,0,0,Math.PI*2);c.fill();
 c.save();c.translate(0,ground-actionGround-s.lift);
 toolArmLayer(c,s,0);const body=transitionBodyLayer(s,id);c.drawImage(body.canvas,s.x-body.ox,actionY-body.oy);toolArmLayer(c,s,3);c.restore();
 output.value=s.phase;
}