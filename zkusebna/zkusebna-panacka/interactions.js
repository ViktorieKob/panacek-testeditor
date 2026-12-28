"use strict";
// Original puppet art + articulated grip; this is a purely visual study.
// The local pose key is installed only for the existing wardrobe draw pass.
const interactionModes={pickup:"Zvednutí předmětu",carry:"Přenášení předmětu",putdown:"Položení předmětu"};
const interactionTimes={pickup:3000,carry:3400,putdown:3200};
const interactionAssets=["idle-profile-head","torso","arm","leg","interaction-crate"];
const interactionGround=680,interactionFloor=504,interactionBoxSize=86;
const interactionClamp=x=>Math.max(0,Math.min(1,x));
const interactionEase=x=>{x=interactionClamp(x);return x*x*(3-2*x)};
const interactionRamp=(t,a,b)=>interactionEase((t-a)/(b-a));
const interactionMix=(a,b,u)=>a+(b-a)*u;
const interactionPoint=(a,b,u)=>a.map((v,i)=>interactionMix(v,b[i],u));
function interactionState(id,clock){
 const duration=interactionTimes[id],t=((clock%duration)+duration)%duration;
 let crouch=0,reach=0,raised=0,held=false,phase="",x=355,travel=0,walk=0,walkBlend=0;
 if(id==="pickup"){
  crouch=interactionRamp(t,210,850)*(1-interactionRamp(t,1040,1880));
  reach=interactionRamp(t,260,850);raised=interactionRamp(t,1040,1880);held=t>=850;
  phase=t<210?"Před zvednutím":t<850?"Pokrčí kolena a natáhne ruce":t<1040?"Uchopí bednu":t<1880?"Zvedá bednu a narovnává se":"Drží bednu oběma rukama";
 }else if(id==="putdown"){
  crouch=interactionRamp(t,240,1110)*(1-interactionRamp(t,1380,2200));
  reach=1-interactionRamp(t,1240,1850);raised=1-interactionRamp(t,240,1110);held=t<1110;
  phase=t<240?"Drží bednu":t<1110?"Pomalu pokládá bednu":t<1380?"Bedna dosedne · uvolní ruce":t<2200?"Narovná se":"Bedna zůstává na zemi";
 }else{
  reach=raised=1;held=true;const u=interactionClamp((t-300)/2600);
  // A low-weight walk, traversing the stage at the same cadence as the feet.
  travel=370*u;x=235+travel;walk=travel/255*24;
  walkBlend=interactionRamp(t,300,620)*(1-interactionRamp(t,2580,2900));
  phase=t<300?"Drží bednu":t<2900?"Přenáší bednu · obě ruce ji drží":"Zastaví s bednou";
 }
 return {id,t,crouch,reach,raised,held,phase,x,travel,walk,walkBlend};
}
// Two-bone solution with a fixed maximum extension and a defined bend side.
// Legs bend forwards; arms flex down/back towards a load in front.
function interactionIK(a,target,l1,l2,bend){
 const dx=target[0]-a[0],dy=target[1]-a[1],raw=Math.hypot(dx,dy),d=Math.max(Math.abs(l1-l2)+.01,Math.min(l1+l2-.01,raw));
 const ux=raw?dx/raw:0,uy=raw?dy/raw:1,along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 const joint=[a[0]+ux*along-bend*uy*height,a[1]+uy*along+bend*ux*height],end=[a[0]+ux*d,a[1]+uy*d];
 return [a,joint,end];
}
function interactionWalkTrack(frame){
 const a=Math.floor(frame)%24,b=(a+1)%24,q=frame-Math.floor(frame);
 return tracks.walk[a].map((chain,k)=>chain.map((pt,j)=>interactionPoint(pt,tracks.walk[b][k][j],q)));
}
function interactionRig(s){
 const q=s.crouch,spine=[[40*q,245+99*q],[13*q,291+85*q],[-19*q,325+76*q]];
 const leg=(far)=>{
  const hip=[spine[2][0]+(far?-7:7),spine[2][1]],ankle=far?[26,482]:[-23,482];
  return [...interactionIK(hip,ankle,83,83,-1),[ankle[0]+24,ankle[1]+6]];
 };
 let farLeg=leg(true),nearLeg=leg(false);
 if(s.walkBlend>0){
  const k=interactionWalkTrack(s.walk);
  for(let n=0;n<3;n++)spine[n]=interactionPoint(spine[n],k[4][n],s.walkBlend);
  farLeg=farLeg.map((pt,i)=>interactionPoint(pt,k[1][i],s.walkBlend));
  nearLeg=nearLeg.map((pt,i)=>interactionPoint(pt,k[2][i],s.walkBlend));
 }
 const top=spine[0],dx=top[0]-40*q,dy=top[1]-(245+99*q);
 const head=[top[0]+5+10*q,top[1]-244];
 // Raised load remains the same object; position is analytic and uses the
 // same grip offsets for lift, carry and lowering.
 const box=[interactionMix(130,96,s.raised)+dx*s.raised,interactionMix(interactionFloor-interactionBoxSize/2,340,s.raised)+dy*s.raised];
 const gripNear=[box[0]-29,box[1]-14],gripFar=[box[0]-8,box[1]-39];
 const arm=(far)=>{
  const shoulder=[top[0]+(far?11:-9),top[1]+14],relax=[shoulder[0]+(far?36:-10),shoulder[1]+109];
  const target=interactionPoint(relax,far?gripFar:gripNear,s.reach);
  return interactionIK(shoulder,target,62,60,1);
 };
 const farArm=arm(true),nearArm=arm(false);
 return {track:[farArm,farLeg,nearLeg,nearArm,spine],head,box,gripNear,gripFar};
}
const interactionActor=document.createElement("canvas");
interactionActor.width=760;interactionActor.height=800;
function interactionSegment(c,img,a,b,width,extra,far=false){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<.01)return;
 c.save();c.translate(...a);c.rotate(Math.atan2(-dx,dy));if(far)c.filter="brightness(.90) saturate(.95)";
 c.drawImage(img,-width/2,-extra,width,len+extra*2);c.restore();
}
function interactionArm(c,arm,far){
 const [a,b,d]=arm;interactionSegment(c,art.arm,a,b,40,19,far);interactionSegment(c,art.arm,b,d,35,17,far);
}
function interactionLeg(c,leg,far){
 const [a,b,d,toe]=leg;interactionSegment(c,art.leg,a,b,53,24,far);interactionSegment(c,art.leg,b,d,46,19,far);
 // The rounded foot uses the same painted skin; closed shoes still mask it
 // with the normal ankle and toe track.
 interactionSegment(c,art.leg,d,toe,35,18,far);
}
function interactionTorso(c,spine){
 const [a,,b]=spine;interactionSegment(c,art.torso,a,b,88,24);
}
function interactionRenderActor(r,ms){
 const g=interactionActor.getContext("2d");g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,interactionActor.width,interactionActor.height);
 const ox=300,oy=130;g.setTransform(1,0,0,1,ox,oy);
 const oldTrack=tracks.interaction,oldHead=jumpHeads.interaction;
 tracks.interaction=[r.track];jumpHeads.interaction=[r.head];
 try{
  const [farArm,farLeg,nearLeg,nearArm,spine]=r.track;
  shod(g,"interaction",0,()=>{
   interactionArm(g,farArm,true);interactionLeg(g,farLeg,true);interactionLeg(g,nearLeg,false);
   interactionTorso(g,spine);interactionArm(g,nearArm,false);
  });
  const [hx,hy]=r.head;g.drawImage(art["idle-profile-head"],hx-163,hy,326,512);
  dress(g,"interaction",0,0,ms);
 }finally{
  if(oldTrack===undefined)delete tracks.interaction;else tracks.interaction=oldTrack;
  if(oldHead===undefined)delete jumpHeads.interaction;else jumpHeads.interaction=oldHead;
 }
 return {canvas:interactionActor,ox,oy};
}
function interactionShadow(c,x,y,width,alpha=.25){
 c.save();c.globalAlpha=alpha;c.fillStyle="#23382a";c.beginPath();c.ellipse(x,y-2,width,8,0,0,Math.PI*2);c.fill();c.restore();
}
function interactionPaint(c,id,clock){
 const s=interactionState(id,clock),r=interactionRig(s),y=interactionGround-interactionFloor;
 c.fillStyle="#a4bd87";c.fillRect(0,interactionGround,960,3);
 c.fillStyle="#a5be9135";for(let x=14;x<960;x+=88)c.fillRect(x,interactionGround+11,31,3);
 interactionShadow(c,s.x,interactionGround,66);
 interactionShadow(c,s.x+r.box[0],interactionGround,43,.23-.14*s.raised);
 const p=interactionRenderActor(r,s.t);
 c.save();c.translate(s.x,y);
 c.drawImage(p.canvas,-p.ox,-p.oy);
 const half=interactionBoxSize/2;
 c.drawImage(art["interaction-crate"],r.box[0]-half,r.box[1]-half,interactionBoxSize,interactionBoxSize);
 // The crate occludes the far hand; the near reaching forearm and its
 // actual sleeve/watch/skin remain in front of the contacted edge.
 if(s.reach>.03){
  const [,elbow,hand]=r.track[3];
  c.save();c.beginPath();c.moveTo(...interactionPoint(elbow,hand,.35));c.lineTo(...hand);
  c.lineWidth=37;c.lineCap="round";
  // A stroked mask is made geometrically, not via a second skin painting.
  const a=interactionPoint(elbow,hand,.35),b=hand,dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len*19,ny=dx/len*19;
  c.beginPath();c.moveTo(a[0]-nx,a[1]-ny);c.lineTo(b[0]-nx,b[1]-ny);c.lineTo(b[0]+nx,b[1]+ny);c.lineTo(a[0]+nx,a[1]+ny);c.closePath();c.moveTo(b[0]+19,b[1]);c.arc(...b,19,0,Math.PI*2);
  c.clip();c.drawImage(p.canvas,-p.ox,-p.oy);c.restore();
 }
 c.restore();output.value=s.phase;
}