"use strict";
// Original rope and garden artwork. Visual interaction studies, not game logic.
const gardenModes={tieRope:"Přivázání lana",plantSeed:"Zasazení semínka"};
const gardenTimes={tieRope:4200,plantSeed:3200};
const gardenAssets=["idle-profile-head","torso","arm","leg","garden-post","garden-rope","garden-atlas"];
const gardenPost={x:548,y:270,w:410*178/311,h:410};
const gardenEye=[gardenPost.x+gardenPost.w*.4944,gardenPost.y+gardenPost.h*.3569];
const gardenPot={x:550,y:455,w:330,h:225};
const gardenSeedCell=[937,11,207,270],gardenPotCell=[1209,83,284,194];
const gardenSeedSize=[gardenPot.w*.2,gardenPot.h*.39],gardenSeedAnchor=[.24,.52];
const gardenSeedRest=[gardenPot.x+gardenPot.w*.4,gardenPot.y-gardenPot.h*.23];
const gardenSeedGrip=toolAdd(gardenSeedRest,[gardenSeedSize[0]*gardenSeedAnchor[0],gardenSeedSize[1]*gardenSeedAnchor[1]]);
const gardenBindAt=1740,gardenPlantAt=1420;
const gardenCoilSize=[136,136*341/728],gardenCoilAnchor=[.44,.50],gardenCoilEnd=[.965,.83];
// Wrist targets are defined in the common stage coordinate system, and the
// existing fixed-length two-bone renderer supplies elbows and shoulder pose.
function gardenRig(x,crouch,lean,near,far,t){
 const s=controlPose(x,crouch,lean,null,[near[0]-x,near[1]-actionY],t);
 if(far){
  const shoulder=s.r.track[0][0];
  s.r.track[0]=interactionIK(shoulder,[far[0]-x,far[1]-actionY],62,60,1);
 }
 return s;
}
function gardenSeedState(t){
 const x=492;
 const raised=actionR(t,180,820),seat=actionR(t,820,1220),withdraw=actionR(t,gardenPlantAt+150,2340);
 const reach=raised*(1-withdraw),crouch=.035+.30*reach,lean=91*reach;
 const rest=[x+47,actionY+340],high=[gardenSeedGrip[0]-35,gardenSeedGrip[1]-44];
 const hand=interactionPoint(interactionPoint(rest,high,raised),gardenSeedGrip,seat);
 const near=interactionPoint(hand,[x+15,actionY+366],withdraw);
 const angle=(-.18*(1-raised)+.13*Math.sin(Math.PI*seat))*(1-withdraw);
 const pose=gardenRig(x,crouch,lean,near,null,t);
 const wrist=actionWorld(x,pose.r.track[3][2]),planted=t>=gardenPlantAt;
 // Small held seed is attached to the palm only until the planting contact.
 const phase=t<180?"Drží semínko":t<820?"Zvedá semínko nad květináč":t<1220?"Přikládá semínko do hlíny":t<gardenPlantAt?"Zasadí semínko":t<2340?"Semínko zasazeno · uvolní ruku":"Čeká na zalití";
 return {id:"plantSeed",t,x,...pose,near,wrist,planted,angle,phase};
}
function gardenRopeState(t){
 const x=500;
 const lift=actionR(t,190,690),thread=actionR(t,690,1100),loop=actionR(t,1100,gardenBindAt);
 const deploy=actionR(t,gardenBindAt+110,2660),relax=actionR(t,gardenBindAt+180,2900);
 const reach=lift*(1-relax),lean=64*reach,crouch=.035+.12*reach;
 const farRest=[x+15,actionY+303],support=[x+75,actionY+315];
 const farHold=interactionPoint(farRest,support,lift),far=interactionPoint(farHold,[x+4,actionY+366],relax);
 const coilHold=toolAdd(farHold,[-gardenCoilSize[0]*gardenCoilAnchor[0],-gardenCoilSize[1]*gardenCoilAnchor[1]]);
 const start=toolAdd(coilHold,[gardenCoilSize[0]*gardenCoilEnd[0],gardenCoilSize[1]*gardenCoilEnd[1]]);
 // Initially the free end is in the near palm; pull it from the coil into
 // the ring, make a small tightening arc, then release once bound.
 const startGrip=toolAdd(farRest,[(gardenCoilEnd[0]-gardenCoilAnchor[0])*gardenCoilSize[0],(gardenCoilEnd[1]-gardenCoilAnchor[1])*gardenCoilSize[1]]);
 const aim=[gardenEye[0]-27,gardenEye[1]+35];
 const approach=interactionPoint(startGrip,aim,lift);
 const threaded=interactionPoint(approach,gardenEye,thread);
 const circle=[10*Math.sin(2*Math.PI*loop),18*Math.sin(Math.PI*loop)];
 const turn=toolAdd(threaded,circle);
 const near=interactionPoint(turn,[x+15,actionY+366],relax);
 const pose=gardenRig(x,crouch,lean,near,far,t);
 const wrist=actionWorld(x,pose.r.track[3][2]),farWrist=actionWorld(x,pose.r.track[0][2]);
 const bound=t>=gardenBindAt,coilScale=1-deploy;
 const endPoint=[gardenEye[0]+158,actionGround-12];
 // The remaining coil feeds out during deployment; the final rope follows
 // the same fixed start/end line as the game, with no free-floating piece.
 const tailAnchor=bound?interactionPoint(start,endPoint,deploy):start;
 const coil=bound?toolAdd(tailAnchor,[-gardenCoilSize[0]*gardenCoilEnd[0]*coilScale,-gardenCoilSize[1]*gardenCoilEnd[1]*coilScale]):coilHold;
 const tail=bound?tailAnchor:start;
 const phase=t<190?"Drží svinuté lano":t<690?"Přitahuje konec lana ke sloupku":t<1100?"Protahuje konec okem":t<gardenBindAt?"Utahuje spoj":t<2660?"Lano uvázáno · rozvíjí se":t<2900?"Uvolňuje ruce":"Lano připravené ke šplhání";
 return {id:"tieRope",t,x,...pose,near,far,wrist,farWrist,bound,coilScale,coil,tail,eye:gardenEye,deploy,phase};
}
function gardenState(id,clock){
 const duration=gardenTimes[id],t=((clock%duration)+duration)%duration;
 return id==="tieRope"?gardenRopeState(t):gardenSeedState(t);
}
function gardenCrop(c,cell,x,y,w,h){c.drawImage(art["garden-atlas"],...cell,x,y,w,h);}
function gardenSeedPaint(c,s){
 if(s.planted)gardenCrop(c,gardenSeedCell,...gardenSeedRest,...gardenSeedSize);
 else{
  c.save();c.translate(...s.wrist);c.rotate(s.angle);
  gardenCrop(c,gardenSeedCell,-gardenSeedSize[0]*gardenSeedAnchor[0],-gardenSeedSize[1]*gardenSeedAnchor[1],...gardenSeedSize);c.restore();
 }
}
function gardenRopeStroke(c,a,b,sag=0){
 // Same dark core, golden fibre and diagonal twists as editorDrawRopeLine
 // on a continuous, sampled flexible path.
 const n=Math.max(2,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/7));
 const points=Array.from({length:n+1},(_,i)=>{const u=i/n;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+Math.sin(Math.PI*u)*sag];});
 c.save();c.lineJoin="round";c.lineCap="round";
 const path=()=>{c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));};
 path();c.strokeStyle="#493026";c.lineWidth=18;c.stroke();path();c.lineWidth=12;c.strokeStyle="#c49a63";c.stroke();
 c.beginPath();for(let i=1;i<points.length;i++){
  const p=points[i],q=points[i-1],len=Math.hypot(p[0]-q[0],p[1]-q[1])||1,dx=(p[0]-q[0])/len,dy=(p[1]-q[1])/len;
  c.moveTo(p[0]-dx*4-dy*5,p[1]-dy*4+dx*5);c.lineTo(p[0]+dy*5,p[1]-dx*5);
 }c.lineWidth=2.3;c.strokeStyle="#f2cc8b";c.stroke();c.restore();
}
function gardenRopePaint(c,s){
 if(s.bound){
  gardenRopeStroke(c,s.eye,s.tail,25*(1-s.deploy));
  c.save();c.fillStyle="#815635";c.beginPath();c.arc(...s.eye,12,0,Math.PI*2);c.fill();
  c.strokeStyle="#e8bf82";c.lineWidth=4;c.beginPath();c.arc(...s.eye,8,.35,Math.PI*1.65);c.stroke();c.restore();
 }else if(Math.hypot(s.wrist[0]-s.tail[0],s.wrist[1]-s.tail[1])>3){
  gardenRopeStroke(c,s.tail,s.wrist,14*actionR(s.t,190,690));
 }
 if(s.coilScale>.002)c.drawImage(art["garden-rope"],...s.coil,gardenCoilSize[0]*s.coilScale,gardenCoilSize[1]*s.coilScale);
}
function gardenPaint(c,id,clock){
 const s=gardenState(id,clock);
 c.fillStyle="#a4bd87";c.fillRect(0,actionGround,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,actionGround+11,31,3);
 if(id==="tieRope")c.drawImage(art["garden-post"],gardenPost.x,gardenPost.y,gardenPost.w,gardenPost.h);
 else gardenCrop(c,gardenPotCell,gardenPot.x,gardenPot.y,gardenPot.w,gardenPot.h);
 // Far sleeve and arm behind actual body; prop and near arm in front only.
 toolArmLayer(c,s,0);
 const body=toolBodyLayer(s);c.drawImage(body.canvas,s.x-body.ox,actionY-body.oy);
 if(id==="tieRope"){
  gardenRopePaint(c,s);
  if(!s.bound)c.drawImage(toolFarGrip(s,body),s.x-body.ox,actionY-body.oy);
 }else gardenSeedPaint(c,s);
 toolArmLayer(c,s,3);output.value=s.phase;
}