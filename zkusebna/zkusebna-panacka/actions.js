"use strict";
// Visual studies only. Copies of actual game artwork; the flexible line,
// coupling and nozzle follow the game runtime geometry, not a rigid sprite.
const actionModes={throwStone:"Hod kamínkem",waterHose:"Připojení a použití hadice",wireConnect:"Zapojení kabelu"};
const actionTimes={throwStone:3800,waterHose:7600,wireConnect:7100};
const actionAssets=["idle-profile-head","torso","arm","leg","action-stone","action-hose","action-cable","action-tap","action-source","action-input"];
const actionWidth=1100,actionGround=680,actionY=176;
const actionTap={x:430,y:428,w:100,h:96,port:[450,520.16],handle:[478,443]};
const actionSource={x:355,y:421,w:108,h:96,port:[409,477.64]};
const actionInput={x:900,y:421,w:108,h:104,port:[954,481.32]};
const actionR=interactionRamp,actionP=interactionPoint;
const actionWorld=(x,p)=>[x+p[0],actionY+p[1]];
const actionLocal=(x,p)=>[p[0]-x,p[1]-actionY];
const actionLerp=(a,b,t)=>interactionMix(a,b,t);
function actionPose(x,crouch,travel,walkBlend,near,far){
 const base=interactionRig({crouch,raised:0,reach:0,walkBlend,walk:Math.max(0,travel)/255*24});
 const top=base.track[4][0];
 for(const [idx,dest,offset] of [[3,near,-9],[0,far,11]]){
  if(!dest)continue;
  const shoulder=[top[0]+offset,top[1]+14],relax=base.track[idx][2];
  const target=actionP(relax,actionLocal(x,dest.point),dest.blend??1);
  base.track[idx]=interactionIK(shoulder,target,62,60,1);
 }
 return base;
}
function actionHands(x,r){return {near:actionWorld(x,r.track[3][2]),far:actionWorld(x,r.track[0][2])}}
// Compact overarm throw: lift in FRONT of the chest first, then draw the
// raised wrist back across the upper arc. No low rearward pendulum swing.
// Original reference: Tuts+ "How to Animate a Character Throwing a Ball";
// Winnipeg School Division "Overhand Throwing" (ready, weight shift, elbow
// leads, follow-through). Original puppet proportions and assets retained.
const stoneRelease=1080;
// The projected absolute angles are in degrees (negative is up). Monotone
// Hermite interpolation keeps velocity continuous between pose breakdowns
// instead of coming to a full stop at every drawn pose.
function stoneCurve(keys,t,col){
 if(t<=keys[0][0])return keys[0][col];
 if(t>=keys.at(-1)[0])return keys.at(-1)[col];
 const slope=i=>(keys[i+1][col]-keys[i][col])/(keys[i+1][0]-keys[i][0]);
 const tangent=i=>{if(i===0||i===keys.length-1)return 0;const a=slope(i-1),b=slope(i);return a*b>0?2*a*b/(a+b):0;};
 const j=keys.findIndex(k=>k[0]>t)-1,k=keys[j],n=keys[j+1],d=n[0]-k[0],u=(t-k[0])/d,u2=u*u,u3=u2*u;
 return (2*u3-3*u2+1)*k[col]+(u3-2*u2+u)*d*tangent(j)+(-2*u3+3*u2)*n[col]+(u3-u2)*d*tangent(j+1);
}
const stoneKeys=[
 // time, upper arm, forearm, torso lean, hip shift, crouch
 [0,100,20,0,0,0],[210,100,20,0,0,0],
 [340,65,-48,5,0,.03],       // wrist rises IN FRONT
 [470,20,-85,2,-3,.05],      // chest to eye level
 [610,-35,-95,-14,-8,.10],   // elevated forward wrist
 [710,-85,-100,-22,-12,.14], // passes across high arc
 [800,-155,-88,-25,-14,.16], // raised bent elbow behind shoulder
 [850,-153,-92,-24,-14,.16], // clear anticipation
 [930,-112,-150,-12,-6,.12], // elbow leads, wrist lags behind
 [1000,-72,-102,11,5,.06],  // high snap
 [1080,-28,-35,26,13,.04],  // release forwards and above shoulder
 [1190,12,10,35,17,.13],    // follow-through and weight transfer
 [1400,66,74,18,8,.10],
 [1900,100,20,0,0,0],
 [3800,100,20,0,0,0]
];
function stoneArmAngles(t){return [stoneCurve(stoneKeys,t,1),stoneCurve(stoneKeys,t,2)]}
function stonePose(t){
 const x=260,lean=stoneCurve(stoneKeys,t,3),hip=stoneCurve(stoneKeys,t,4),crouch=stoneCurve(stoneKeys,t,5);
 const r=interactionRig({crouch,raised:0,reach:0,walkBlend:0,walk:0});
 // Weight shifts over a planted stance. Feet remain on their exact original
 // ground anchors; the legs solve back to the relocated hips.
 const spine=r.track[4];
 spine[0][0]+=lean;spine[1][0]+=(lean+hip)*.5;spine[2][0]+=hip;
 r.head[0]+=lean;
 for(const [idx,off] of [[1,-7],[2,7]]){
  const old=r.track[idx],ankle=old[2];
  r.track[idx]=[...interactionIK([spine[2][0]+off,spine[2][1]],ankle,83,83,-1),old[3]];
 }
 const shoulder=[spine[0][0]-9,spine[0][1]+14],farShoulder=[spine[0][0]+11,spine[0][1]+14];
 const brace=actionR(t,340,700)*(1-actionR(t,900,1450));
 r.track[0]=interactionIK(farShoulder,actionP([farShoulder[0]+35,farShoulder[1]+109],[farShoulder[0]+109,farShoulder[1]+10],brace),62,60,1);
 const [upper,lower]=stoneArmAngles(t).map(a=>a*Math.PI/180);
 const segment=(p,a,l)=>[p[0]+Math.cos(a)*l,p[1]+Math.sin(a)*l];
 const elbow=segment(shoulder,upper,62),hand=segment(elbow,lower,60);
 r.track[3]=[shoulder,elbow,hand];
 const grip=actionWorld(x,segment(hand,lower,13));
 return {x,r,hand:actionWorld(x,hand),grip};
}
function actionStoneState(t){
 const s=stonePose(t),release=stoneRelease,start=stonePose(release).grip;
 // First free-flight sample is exactly the same grip anchor at release.
 const f=interactionClamp((t-release)/950),land=[902,actionGround-16];
 let stone=t<release?s.grip:[actionLerp(start[0],land[0],f),actionLerp(start[1],land[1],f)-210*4*f*(1-f)];
 if(f===1){const b=interactionClamp((t-release-950)/330);stone=[land[0]+40*b,land[1]-40*4*b*(1-b)];}
 return {...s,stone,held:t<release,spin:t<release?-.12:f*5+Math.max(0,Math.min(1,(t-release-950)/330))*.75,
 phase:t<210?"Kamínek v ruce":t<710?"Zvedá ruku obloukem vpředu":t<850?"Vrchní nápřah":t<release?"Švih":t<2030?"Vypuštění a let kamínku":t<2360?"Dopad a krátký odskok":"Kamínek leží na zemi"};
}
function actionLineState(id,t){
 const hose=id==="waterHose",source=hose?actionTap:actionSource;
 const startX=hose?388:300,endX=hose?716:837,attach=1800,transferEnd=2250;
 const moveStart=hose?2760:2250,moveEnd=hose?4350:4750;
 const travel=(endX-startX)*interactionClamp((t-moveStart)/(moveEnd-moveStart));
 const walkBlend=actionR(t,moveStart,moveStart+220)*(1-actionR(t,moveEnd-200,moveEnd));
 const x=startX+travel;
 const crouch=.86*actionR(t,170,660)*(1-actionR(t,770,1230))+
   (hose?1.15*actionR(t,5840,6370)*(1-actionR(t,6570,7050)):0);
 const pick=[startX+65,635],port=source.port;
 const fixed=hose?[port[0],port[1]+12]:[port[0]-12,port[1]];
 const carry=[x+87,510],farHeld=[x+61,525];
 const reach=actionR(t,240,660);
 let near=actionP([x+12,545],pick,reach);
 near=actionP(near,fixed,actionR(t,850,attach));
 // The second end is already held in the farther hand as the first is attached.
 let far=actionP([x+35,535],pick,reach);
 far=actionP(far,farHeld,actionR(t,850,1350));
 const transfer=actionR(t,attach,transferEnd);
 if(t>=attach){
  near=actionP(fixed,farHeld,transfer);
  far=actionP(farHeld,[x+35,544],actionR(t,transferEnd,transferEnd+280));
  near=actionP(near,carry,actionR(t,transferEnd,transferEnd+280));
 }
 if(hose){
  // Free nozzle is briefly held close to the body while reaching for the tap.
  if(t>transferEnd&&t<moveStart){
   const touch=actionR(t,transferEnd,2460)*(1-actionR(t,2530,moveStart));
   far=actionP(far,source.handle,touch);
  }
  if(t>=moveEnd){
   const aim=actionR(t,moveEnd,4620);
   near=actionP(carry,[x+105,482+Math.sin((t-4620)/270)*6],aim);
   near=actionP(near,[x+60,actionGround-15],actionR(t,5840,6370));
   near=actionP(near,[x+10,545],actionR(t,6570,7050));
  }
 }else if(t>=moveEnd){
  near=actionP(carry,[actionInput.port[0]-12,actionInput.port[1]],actionR(t,moveEnd,5350));
  near=actionP(near,[x+8,545],actionR(t,5530,6100));
 }
 const r=actionPose(x,crouch,travel,walkBlend,{point:near},{point:far}),hands=actionHands(x,r);
 const connected=t>=attach;
 const coil=t<770?pick:actionP(pick,hands.near,actionR(t,770,1060));
 // The first coupling is physically in the reaching hand until contact.
 const a=connected?fixed:hands.near;
 let b=t<attach?hands.far:actionP(hands.far,hands.near,transfer);
 if(hose&&t>=6370)b=actionHands(endX,actionPose(endX,1.15,travel,0,{point:[endX+60,actionGround-15]},null)).near;
 if(!hose&&t>=5350)b=[actionInput.port[0]-12,actionInput.port[1]];
 const finished=hose?t>=6370:t>=5350;
 const phase=t<170?(hose?"Hadice na zemi":"Kabel na zemi"):t<770?"Pokrčení a uchopení":t<1060?"Zvedá předmět":t<attach?"Připojuje první konec":t<transferEnd?"První konec zapojen · přebírá volný konec":hose&&t<moveStart?"Otevírá kohoutek":t<moveEnd?(hose?"Odvíjí hadici a nese trysku":"Odvíjí kabel a nese zástrčku"):hose?(t<4620?"Namíří trysku":t<5840?"Proud vody z trysky":t<6370?"Pokládá trysku":"Tryska na zemi · voda dál proudí"):t<5350?"Zasouvá zástrčku do vstupu":t<5530?"Oba konce zapojeny":t<6100?"Pouští zástrčku · stroj je napájený":"Uvolnil kabel · stroj je napájený";
 return {id,t,hose,x,r,hands,a,b,connected,finished,coil,coilAlpha:1-actionR(t,1060,1340),lineAlpha:actionR(t,1060,1340),spray:hose&&t>=2530,phase,port};
}
function actionStroke(c,points,width,color){
 c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.lineWidth=width;c.strokeStyle=color;c.lineCap="round";c.lineJoin="round";c.stroke();
}
function actionLine(c,a,b,hose,live,t,alpha){
 c.save();c.globalAlpha=alpha;c.lineCap="round";c.lineJoin="round";
 const span=Math.abs(b[0]-a[0]),sag=Math.min(actionGround-10,Math.max(a[1],b[1])+Math.min(145,span*.7+36));
 const trace=()=>{c.beginPath();c.moveTo(...a);c.bezierCurveTo(a[0],sag,a[0]+(b[0]-a[0])*.25,sag,(a[0]+b[0])/2,sag);c.bezierCurveTo(a[0]+(b[0]-a[0])*.75,sag,b[0],sag,...b)};
 trace();c.lineWidth=hose?14:12;c.strokeStyle="#162b23";c.stroke();
 c.lineWidth=hose?10.5:8.5;c.strokeStyle=hose?"#397948":"#177c83";c.stroke();
 c.save();c.translate(-1,-1.7);trace();c.lineWidth=2.8;c.strokeStyle=hose?"#8ac69a":"#79d3c5";c.stroke();c.restore();
 if(live){trace();c.lineWidth=2;c.strokeStyle="#dbffbf";c.setLineDash([12,36]);c.lineDashOffset=-t*.08;c.stroke()}
 c.restore();
}
function actionBox(c,x,y,w,h,r,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function actionPlug(c,p,inserted,angle=0){
 c.save();c.translate(...p);c.rotate(angle);
 // Same prongs, shell and highlight as drawEditorPlug (scale x2.8).
 c.scale(2.8,2.8);
 if(inserted)actionBox(c,-9,-2.5,6,5,1.5,"#26243a");
 actionBox(c,-5,-4,9,8,2,"#16777e");
 actionBox(c,-1,-3.3,2.4,6.6,1,"#ce9e50");
 actionStroke(c,[[-4,-3],[2,-3]],1,"#d1fff1");
 if(!inserted){actionStroke(c,[[4,-2],[7,-2]],1.3,"#f9dba1");actionStroke(c,[[4,2],[7,2]],1.3,"#f9dba1")}
 c.restore();
}
function actionCoupling(c,p,angle=-Math.PI/2){
 c.save();c.translate(...p);c.rotate(angle);c.scale(3.1,3.1);
 actionBox(c,-2,-3.6,7,7.2,1,"#293a35");actionBox(c,2,-3,3,6,1,"#b2a57a");
 actionStroke(c,[[-.8,-2.5],[-.8,2.5]],1,"#739283");c.restore();
}
function actionNozzle(c,p,angle=0){
 c.save();c.translate(...p);c.rotate(angle);c.scale(3.1,3.1);
 const cone=[[3,-4.5],[16,-2.5],[18,-1.7],[18,1.7],[16,2.5],[3,4.5]];
 c.beginPath();c.moveTo(...cone[0]);cone.slice(1).forEach(q=>c.lineTo(...q));c.closePath();
 const g=c.createLinearGradient(0,-5,0,5);g.addColorStop(0,"#d5e0dc");g.addColorStop(.4,"#75848e");g.addColorStop(1,"#43535c");c.fillStyle=g;c.fill();c.strokeStyle="#25313a";c.lineWidth=1.15;c.stroke();
 actionBox(c,0,-5,5,10,1,"#273c38");actionStroke(c,[[1.2,-4],[1.2,4],[3.3,4]],1,"#a0bcb2");actionBox(c,17,-2.9,3,5.8,1,"#283636");c.restore();
}
function actionProp(c,key,p,size,angle=0,alpha=1){
 c.save();c.globalAlpha=alpha;c.translate(...p);c.rotate(angle);
 const img=art[key],ratio=img.width/img.height,w=ratio>=1?size:size*ratio,h=ratio>=1?size/ratio:size;
 c.drawImage(img,-w/2,-h/2,w,h);c.restore();
}
// Extra visual layer only for an overhand throw. The existing outfit pass
// normally restores the head last. Reuse its exact shirt/watch drawing on a
// separate cropped arm pass, with no head or neck accessories in that pass.
const actionFrontArmCanvas=document.createElement("canvas");
actionFrontArmCanvas.width=760;actionFrontArmCanvas.height=800;
const actionArmMaskCanvas=document.createElement("canvas");
actionArmMaskCanvas.width=760;actionArmMaskCanvas.height=800;
const actionBlankHead=document.createElement("canvas");
actionBlankHead.width=326;actionBlankHead.height=512;
function actionActor(c,s){
 const p=interactionRenderActor(s.r,s.t||0);
 c.drawImage(p.canvas,s.x-p.ox,actionY-p.oy);
 return p;
}
function actionOverhandActor(c,s){
 const p=interactionRenderActor(s.r,s.t||0),[shoulder,elbow,hand]=s.r.track[3];
 // Do not change the original draw order when the arm is at rest.
 if(Math.min(elbow[1],hand[1])>=shoulder[1]-8){c.drawImage(p.canvas,s.x-p.ox,actionY-p.oy);return p;}
 const g=actionFrontArmCanvas.getContext("2d");
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,760,800);
 // Snapshot before the shared actor canvas is cleared by the headless pass.
 // A pixel copy here avoids renderer-dependent deferred canvas aliases.
 g.putImageData(p.canvas.getContext("2d").getImageData(0,0,760,800),0,0);
 const saved=Array.from(worn),head=art["idle-profile-head"];
 try{
  // Preserve all wardrobe state and fitted textures, suppress only the
  // layers that should be below the foreground throwing arm.
  worn.delete("cap");worn.delete("scarf");
  art["idle-profile-head"]=actionBlankHead;
  const armSource=interactionRenderActor(s.r,s.t||0);
  // Clip around the wrist-to-elbow section and elevated upper arm only.
  // This keeps scarf/torso pixels outside the arm untouched.
  const mask=actionArmMaskCanvas;
  const m=mask.getContext("2d");m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation="source-over";m.clearRect(0,0,760,800);m.translate(p.ox,p.oy);
  const mid=actionP(shoulder,elbow,.27);
  m.lineCap=m.lineJoin="round";m.strokeStyle="#fff";m.lineWidth=worn.has("shirt")?54:39;
  m.beginPath();m.moveTo(...mid);m.lineTo(...elbow);m.stroke();
  m.lineWidth=worn.has("shirt")?49:35;
  m.beginPath();m.moveTo(...elbow);m.lineTo(...hand);m.stroke();
  m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation="source-in";m.drawImage(armSource.canvas,0,0);
  g.drawImage(mask,0,0);
 }finally{
  art["idle-profile-head"]=head;worn.clear();saved.forEach(item=>worn.add(item));
 }
 c.drawImage(actionFrontArmCanvas,s.x-p.ox,actionY-p.oy);
 return {canvas:actionFrontArmCanvas,ox:p.ox,oy:p.oy};
}
function actionHandMask(c,p,s,point){
 c.save();c.beginPath();c.arc(...point,15,0,Math.PI*2);c.clip();c.drawImage(p.canvas,s.x-p.ox,actionY-p.oy);c.restore();
}
function actionSpray(c,s){
 const start=[s.b[0]+62,s.b[1]],len=Math.min(250,1080-start[0]);
 const floor=actionGround-2;
 c.save();c.lineCap="round";
 for(let j=0;j<4;j++){
  c.beginPath();c.moveTo(...start);c.quadraticCurveTo(start[0]+len*.65,start[1]-20+j*4,start[0]+len,Math.min(floor,start[1]+42+j*17));c.lineWidth=j===1?4:2;c.strokeStyle=j===1?"#b7eef4b9":"#81cde0a0";c.stroke();
 }
 for(let i=0;i<24;i++){const u=(s.t*.002+i/24)%1;const x=start[0]+len*u,y=Math.min(floor,start[1]+76*u*u-23*u+Math.sin(i*7.9)*14*u);c.fillStyle=i%3?"#a7efffb8":"#effffff0";c.beginPath();c.ellipse(x,y,3.6-u,2,0,0,Math.PI*2);c.fill()}
 c.restore();
}
function actionPaint(c,id,clock){
 const duration=actionTimes[id],t=((clock%duration)+duration)%duration;
 c.fillStyle="#a4bd87";c.fillRect(0,actionGround,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,actionGround+11,31,3);
 if(id==="throwStone"){
  const s=actionStoneState(t);s.t=t;
  interactionShadow(c,s.x,actionGround,66);interactionShadow(c,s.stone[0],actionGround,19,.16);
  const p=actionOverhandActor(c,s);actionProp(c,"action-stone",s.stone,32,s.spin);
  if(s.held)actionHandMask(c,p,s,s.hand);
  output.value=s.phase;return;
 }
 const s=actionLineState(id,t);
 const src=s.hose?actionTap:actionSource;
 if(s.hose){
  // Mirrored tap exposes the physical outlet to the approaching hand.
  const img=art["action-tap"],open=actionR(t,2460,2530),cut=Math.round(img.height*.30);
  c.save();c.translate(src.x+src.w,src.y);c.scale(-1,1);
  c.drawImage(img,0,cut,img.width,img.height-cut,0,src.h*cut/img.height,src.w,src.h*(1-cut/img.height));
  const w=src.w*(1-open*.20);
  c.drawImage(img,0,0,img.width,cut,(src.w-w)/2,0,w,src.h*cut/img.height);
  c.restore();
 }else c.drawImage(art["action-source"],src.x,src.y,src.w,src.h);
 if(!s.hose)c.drawImage(art["action-input"],actionInput.x,actionInput.y,actionInput.w,actionInput.h);
 interactionShadow(c,s.x,actionGround,66);
 if(s.coilAlpha>0)actionProp(c,s.hose?"action-hose":"action-cable",[s.coil[0],s.coil[1]],84,0,s.coilAlpha);
 if(s.lineAlpha>0){
  actionLine(c,s.a,s.b,s.hose,!s.hose&&s.finished,t,s.lineAlpha);
  c.save();c.globalAlpha=s.lineAlpha;
  if(s.hose)actionCoupling(c,s.a);else{actionPlug(c,s.a,s.connected);actionPlug(c,s.b,s.finished);}
  c.restore();
 }
 const p=actionActor(c,s);
 if(s.hose&&s.lineAlpha>0){
  c.save();c.globalAlpha=s.lineAlpha;
  actionNozzle(c,s.b);
  c.restore();
  if(!s.connected)actionHandMask(c,p,s,s.hands.near);
  if(!s.finished)actionHandMask(c,p,s,t<1800?s.hands.far:s.hands.near);
 }
 if(s.spray)actionSpray(c,s);
 if(!s.hose&&s.finished){c.save();c.globalAlpha=.55+.15*Math.sin(t*.012);c.fillStyle="#d8ffac";c.beginPath();c.arc(actionInput.port[0],actionInput.y+15,5,0,Math.PI*2);c.fill();c.restore()}
 output.value=s.phase;
}