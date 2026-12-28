"use strict";
// Original game sprites, variant 4. Local visual studies; no gameplay events.
// Each joint is solved against the precise contact point on the moving tool.
const toolModes={toolAxe:"Sekání sekerou",toolSword:"Švih mečem",toolHammer:"Úder kladivem",toolPickaxe:"Práce krumpáčem",toolChainsaw:"Motorová pila"};
const toolAssetIds={toolAxe:"tool-axe",toolSword:"tool-sword",toolHammer:"tool-hammer",toolPickaxe:"tool-pickaxe",toolChainsaw:"tool-chainsaw"};
const toolTimes={toolAxe:2800,toolSword:3300,toolHammer:3100,toolPickaxe:3400,toolChainsaw:4600};
const toolAssets=["idle-profile-head","torso","arm","leg","ground-roughPlanks","ground-crackedSandstone"];
// The four swinging tools have explicit joint rotations, as in a 2D
// FK arm rig. The saw keeps its approved hand-target IK trajectory.
const toolKeys={
 toolChainsaw:[[0,24,77,-3,0,0,.08],[350,24,77,-3,0,0,.08],[740,40,55,-7,-4,-2,.10],[1200,33,45,12,6,3,.14],[1650,49,60,8,13,6,.18],[2750,52,73,14,17,8,.25],[3200,39,62,7,10,5,.18],[3600,24,77,-3,0,0,.08],[4600,24,77,-3,0,0,.08]]
};
// ms, upper arm from +x, elbow flexion (always towards the palm),
// shaft angle relative to the forearm, shoulder/pelvis shift, knee bend.
// Slow lift / readable high anticipation / shoulder leads / wrist lags /
// fast impact / recoil / reset. No interpolation of absolute tool rotation.
const swingKeys={
 toolAxe:[
 [0,86,72,-82,0,0,.02],[200,86,72,-82,0,0,.02],
 [390,40,68,-65,-3,-1,.03],[610,-24,45,-39,-10,-6,.05],
 [790,-94,32,-10,-18,-10,.07],[920,-100,30,-9,-21,-14,.08],
 [1010,-59,52,-26,-7,-8,.10],[1090,-8,40,-30,10,3,.14],
 [1170,48,20,-28,23,11,.24],[1230,45,20,-30,24,12,.24],
 [1320,34,32,-39,18,8,.17],[1510,57,54,-66,10,4,.09],
 [1920,86,72,-82,0,0,.02],[2800,86,72,-82,0,0,.02]],
 toolSword:[
 [0,82,75,-82,0,0,.015],[260,82,75,-82,0,0,.015],
 [410,25,66,-54,-3,-1,.025],[580,-68,38,-22,-13,-7,.06],
 [690,-104,27,-7,-18,-10,.075],[785,-104,27,-7,-18,-10,.075],
 [855,-54,42,-29,-2,-4,.06],[922,4,25,-20,13,7,.07],
 [980,29,12,4,24,12,.11],[1080,59,23,-7,26,13,.13],
 [1240,69,55,-48,8,4,.06],[1450,45,65,-67,-7,-4,.045],
 [1650,13,78,-46,-13,-8,.06],[1730,15,78,-43,-10,-5,.06],
 [1820,20,16,-7,19,10,.08],[1940,41,20,-12,21,11,.10],
 [2200,69,57,-65,5,3,.04],[2600,82,75,-82,0,0,.015],[3300,82,75,-82,0,0,.015]],
 toolHammer:[
 [0,84,72,-77,0,0,.04],[250,84,72,-77,0,0,.04],
 [460,43,60,-68,-5,-3,.05],[690,-12,44,-42,-10,-6,.07],
 [900,-78,31,-20,-20,-12,.10],[1050,-105,25,-8,-23,-14,.12],
 [1120,-79,42,-19,-15,-9,.14],[1190,-30,45,-30,1,1,.20],
 [1260,54,22,-32,23,12,.36],[1340,46,24,-33,22,12,.30],
 [1440,54,24,-34,19,10,.34],[1640,44,55,-61,9,5,.15],
 [2200,84,72,-77,0,0,.04],[3100,84,72,-77,0,0,.04]],
 toolPickaxe:[
 [0,84,69,-78,0,0,.035],[260,84,69,-78,0,0,.035],
 [500,48,65,-64,-5,-2,.06],[750,-13,46,-41,-11,-6,.08],
 [980,-78,30,-19,-19,-11,.11],[1160,-104,25,-8,-23,-14,.12],
 [1240,-77,45,-20,-15,-8,.12],[1320,-21,44,-29,2,1,.18],
 [1400,49,21,-24,24,12,.32],[1510,49,21,-24,24,12,.32],
 [1660,42,30,-35,17,8,.24],[1880,47,51,-56,8,4,.12],
 [2470,84,69,-78,0,0,.035],[3400,84,69,-78,0,0,.035]]
};
// Anchors are measured on the artwork (not its enclosing bounding box).
const toolSpecs={
 toolAxe:{size:190,grip:[.36,.81],second:[.36,.56],tip:[.96,.20],hit:1170},
 toolSword:{size:168,grip:[.50,.81],tip:[.50,.018],hit:980},
 toolHammer:{size:190,grip:[.50,.80],second:[.50,.57],tip:[.96,.15],hit:1260},
 toolPickaxe:{size:204,grip:[.50,.81],second:[.50,.58],tip:[.97,.25],hit:1400},
 toolChainsaw:{size:196,grip:[.12,.58],second:[.42,.22],tip:[.98,.67],hit:1650}
};
function toolSize(id){
 const spec=toolSpecs[id],img=art[toolAssetIds[id]],ratio=img.width/img.height;
 return ratio>1?[spec.size,spec.size/ratio]:[spec.size*ratio,spec.size];
}
function toolOffset(id,anchor,angle){
 const [w,h]=toolSize(id),[gx,gy]=toolSpecs[id].grip;
 const x=(anchor[0]-gx)*w,y=(anchor[1]-gy)*h,c=Math.cos(angle),s=Math.sin(angle);
 return [x*c-y*s,x*s+y*c];
}
const toolAdd=(p,q)=>[p[0]+q[0],p[1]+q[1]];
const swingRad=a=>a*Math.PI/180;
function swingBone(p,l,a){return [p[0]+l*Math.cos(swingRad(a)),p[1]+l*Math.sin(swingRad(a))]}
function swingState(id,clock){
 const duration=toolTimes[id],t=((clock%duration)+duration)%duration,k=swingKeys[id],spec=toolSpecs[id];
 const v=i=>stoneCurve(k,t,i),x=435,crouch=v(6),lean=v(4),hip=v(5);
 const r=interactionRig({crouch,raised:0,reach:0,walkBlend:0,walk:0});
 // Feet do not move; the hips and shoulders shift over them independently.
 const spine=r.track[4];spine[0][0]+=lean;spine[1][0]+=(lean+hip)*.5;spine[2][0]+=hip;r.head[0]+=lean;
 for(const [idx,off] of [[1,-7],[2,7]]){
  const old=r.track[idx];r.track[idx]=[...interactionIK([spine[2][0]+off,spine[2][1]],old[2],83,83,-1),old[3]];
 }
 const shoulder=[spine[0][0]-9,spine[0][1]+14],farShoulder=[spine[0][0]+11,spine[0][1]+14];
 const upper=v(1),flex=v(2),forearm=upper-flex,wrist=v(3);
 const elbow=swingBone(shoulder,62,upper),grip=swingBone(elbow,60,forearm);
 r.track[3]=[shoulder,elbow,grip];
 // A child transform on the wrist; the shaft cannot rotate independently
 // of the arm chain. The elbow never bends in the opposite direction.
 const angle=swingRad(forearm+wrist+90);
 let second=null;
 if(spec.second){
  second=toolAdd(grip,toolOffset(id,spec.second,angle));
  r.track[0]=interactionIK(farShoulder,second,62,60,1);
 }else{
  // Relaxed counterbalance, behind the torso in the strike, not a second
  // dangling reaching hand below the active one.
  const a=98+lean*.55,b=12+Math.max(0,-lean)*.5;
  const e=swingBone(farShoulder,62,a);r.track[0]=[farShoulder,e,swingBone(e,60,a-b)];
 }
 const world=actionWorld(x,grip),tip=toolAdd(world,toolOffset(id,spec.tip,angle));
 const phase=id==="toolSword"?(t<260?"Připravená poloha":t<785?"Vrchní nápřah":t<1080?"Švih a dotažení":t<1730?"Příprava druhého švihu":t<1940?"Vodorovný švih":"Návrat do postoje"):
 t<260?"Připravený úchop":t<spec.hit-180?"Zvedá nástroj k nápřahu":t<spec.hit?"Švih vedený ramenem":t<spec.hit+250?(id==="toolHammer"?"Těžký úder a krátký odraz":id==="toolPickaxe"?"Záběr hrotu":"Dopad ostří"):"Návrat do postoje";
 return {id,t,x,r,world,second:second&&actionWorld(x,second),angle,tip,live:false,phase,upper,flex,forearm,wrist};
}

// Two-handed props: animate the shared rigid shaft, then solve BOTH wrists.
// Inspired by Spine "Holding a two-handed weapon" (IK targets on prop)
// and Animation Mentor character/prop constraint and follow-through.
// ms, near (lower) grip x,y from shoulder, rotation deg, shoulder/hip shift, crouch.
const twoHandKeys={
 toolAxe:[
 [0,78,75,53,0,0,.03],[200,78,75,53,0,0,.03],
 [390,86,29,44,-4,-1,.045],[610,48,-55,-12,-12,-5,.055],
 [790,-52,-68,-53,-20,-10,.08],[920,-64,-64,-57,-22,-12,.09],
 [1010,-17,-88,-17,-10,-6,.10],[1090,66,-61,47,7,3,.13],
 [1170,100,54,112,21,10,.26],[1230,99,53,111,22,10,.25],
 [1320,92,42,92,17,7,.17],[1510,82,66,65,8,4,.09],
 [1920,78,75,53,0,0,.03],[2800,78,75,53,0,0,.03]],
 toolHammer:[
 [0,77,76,51,0,0,.04],[250,77,76,51,0,0,.04],
 [460,88,30,44,-5,-3,.05],[690,59,-49,-9,-10,-6,.07],
 [900,-37,-76,-48,-20,-12,.1],[1050,-65,-63,-57,-23,-14,.12],
 [1120,-34,-83,-34,-15,-9,.14],[1190,57,-62,43,1,1,.20],
 [1260,99,60,117,23,12,.46],[1340,98,51,104,22,12,.37],
 [1440,99,59,115,19,10,.43],[1640,81,61,72,9,5,.15],
 [2200,77,76,51,0,0,.04],[3100,77,76,51,0,0,.04]],
 toolPickaxe:[
 [0,78,75,52,0,0,.035],[260,78,75,52,0,0,.035],
 [500,90,25,43,-5,-2,.06],[750,48,-60,-13,-11,-6,.08],
 [980,-44,-73,-51,-19,-11,.11],[1160,-64,-64,-57,-23,-14,.12],
 [1240,-31,-83,-33,-15,-8,.12],[1320,58,-62,53,2,1,.18],
 [1400,99,54,110,24,12,.38],[1510,99,54,110,24,12,.38],
 [1660,94,43,94,17,8,.24],[1880,81,62,69,8,4,.12],
 [2470,78,75,52,0,0,.035],[3400,78,75,52,0,0,.035]]
};
function twoHandState(id,clock){
 const duration=toolTimes[id],t=((clock%duration)+duration)%duration,k=twoHandKeys[id],spec=toolSpecs[id];
 const v=i=>stoneCurve(k,t,i),x=435,crouch=v(6),lean=v(4),hip=v(5);
 const r=interactionRig({crouch,raised:0,reach:0,walkBlend:0,walk:0});
 const spine=r.track[4];spine[0][0]+=lean;spine[1][0]+=(lean+hip)*.5;spine[2][0]+=hip;r.head[0]+=lean;
 for(const [idx,off] of [[1,-7],[2,7]]){
  const old=r.track[idx];r.track[idx]=[...interactionIK([spine[2][0]+off,spine[2][1]],old[2],83,83,-1),old[3]];
 }
 const shoulder=[spine[0][0]-9,spine[0][1]+14],farShoulder=[spine[0][0]+11,spine[0][1]+14];
 const angle=swingRad(v(3)),offset=toolOffset(id,spec.second,angle);
 let grip=toolAdd(shoulder,[v(1),v(2)]);
 // Project into the intersection of the two reach discs; never stretch arms.
 const farCenter=[farShoulder[0]-offset[0],farShoulder[1]-offset[1]];
 for(let i=0;i<16;i++)for(const p of [shoulder,farCenter]){
  const dx=grip[0]-p[0],dy=grip[1]-p[1],d=Math.hypot(dx,dy);
  if(d>116)grip=[p[0]+dx*116/d,p[1]+dy*116/d];
 }
 r.track[3]=interactionIK(shoulder,grip,62,60,1);
 grip=r.track[3][2];
 const second=toolAdd(grip,offset);
 r.track[0]=interactionIK(farShoulder,second,62,60,1);
 const world=actionWorld(x,grip),tip=toolAdd(world,toolOffset(id,spec.tip,angle));
 const phase=t<260?"Obouruční úchop":t<spec.hit-180?"Zvedá nástroj k nápřahu":t<spec.hit?"Švih k dopadu":t<spec.hit+250?(id==="toolHammer"?"Těžký úder a odraz":id==="toolPickaxe"?"Záběr hrotu":"Dopad ostří"):"Návrat do postoje";
 return {id,t,x,r,world,second:actionWorld(x,second),angle,tip,live:false,phase,twoHand:true};
}
// Separate real skin and garment layer. No clipped copy of HEAD or torso.
// Existing wardrobe's far-only pass draws just a sleeve if shirt is the
// only worn slot; temporarily map the desired arm to that slot.
function toolArmLayer(c,s,idx){
 const arm=s.r.track[idx],far=idx===0;
 c.save();c.translate(s.x,actionY);
 interactionArm(c,arm,far);
 const saved=Array.from(worn),oldTrack=tracks.interaction,oldHead=jumpHeads.interaction;
 try{
  tracks.interaction=[[arm,...s.r.track.slice(1)]];jumpHeads.interaction=[s.r.head];
  worn.clear();if(saved.includes("shirt")){worn.add("shirt");dress(c,"interaction",0,0,s.t,"far");}
  if(!far&&saved.includes("watch"))paintWatch(c,fitted.watch,watchPlacement(arm));
 }finally{
  worn.clear();saved.forEach(item=>worn.add(item));
  if(oldTrack===undefined)delete tracks.interaction;else tracks.interaction=oldTrack;
  if(oldHead===undefined)delete jumpHeads.interaction;else jumpHeads.interaction=oldHead;
 }
 c.restore();
}
// A body-only pass retains the ACTUAL rig and fabric shapes. Neither
// shoulder nor sleeve is moved, duplicated, or drawn into the face mask.
const toolBodyCanvas=document.createElement("canvas");
toolBodyCanvas.width=760;toolBodyCanvas.height=800;
const toolGripCanvas=document.createElement("canvas");
toolGripCanvas.width=760;toolGripCanvas.height=800;
function toolBodyLayer(s){
 const g=toolBodyCanvas.getContext("2d"),ox=300,oy=130;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,760,800);g.setTransform(1,0,0,1,ox,oy);
 const oldTrack=tracks.interaction,oldHead=jumpHeads.interaction;
 tracks.interaction=[s.r.track];jumpHeads.interaction=[s.r.head];
 try{
  const [,farLeg,nearLeg,,spine]=s.r.track;
  shod(g,"interaction",0,()=>{
   interactionLeg(g,farLeg,true);interactionLeg(g,nearLeg,false);interactionTorso(g,spine);
  });
  const [hx,hy]=s.r.head;g.drawImage(art["idle-profile-head"],hx-163,hy,326,512);
  dress(g,"interaction",0,0,s.t,"body");
 }finally{
  if(oldTrack===undefined)delete tracks.interaction;else tracks.interaction=oldTrack;
  if(oldHead===undefined)delete jumpHeads.interaction;else jumpHeads.interaction=oldHead;
 }
 return {canvas:toolBodyCanvas,ox,oy};
}
// Far palm can cover its own shaft only OUTSIDE the actual opaque
// head/hat/scarf/torso silhouette. Never paint it over the face.
function toolFarGrip(s,p){
 const g=toolGripCanvas.getContext("2d"),arm=s.r.track[0];
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="source-over";g.clearRect(0,0,760,800);
 g.save();g.translate(p.ox,p.oy);g.beginPath();g.arc(...arm[2],15,0,Math.PI*2);g.clip();
 interactionSegment(g,art.arm,arm[1],arm[2],35,17,true);g.restore();
 g.globalCompositeOperation="destination-out";g.drawImage(p.canvas,0,0);
 g.globalCompositeOperation="source-over";
 return toolGripCanvas;
}

function toolState(id,clock){
 if(twoHandKeys[id])return twoHandState(id,clock);
 if(id!=="toolChainsaw")return swingState(id,clock);
 const duration=toolTimes[id],t=((clock%duration)+duration)%duration,k=toolKeys[id],spec=toolSpecs[id];
 const v=i=>stoneCurve(k,t,i),x=435,crouch=v(6),lean=v(4),hip=v(5);
 const r=interactionRig({crouch,raised:0,reach:0,walkBlend:0,walk:0});
 const spine=r.track[4];spine[0][0]+=lean;spine[1][0]+=(lean+hip)*.5;spine[2][0]+=hip;r.head[0]+=lean;
 for(const [idx,off] of [[1,-7],[2,7]]){
  const old=r.track[idx];r.track[idx]=[...interactionIK([spine[2][0]+off,spine[2][1]],old[2],83,83,-1),old[3]];
 }
 const shoulder=[spine[0][0]-9,spine[0][1]+14],farShoulder=[spine[0][0]+11,spine[0][1]+14];
 const live=id==="toolChainsaw"&&t>=740&&t<3200;
 const vibration=live?Math.sin(t*.071)*1.5:0;
 const angle=(v(3)+vibration*.6)*Math.PI/180;
 const nearTarget=toolAdd(shoulder,[v(1)+vibration,v(2)+vibration*.45]);
 const secondOffset=spec.second?toolOffset(id,spec.second,angle):null;
 // For two hands constrain the common rigid body to both arm reach discs,
 // so neither hand can slide off its own handle even in-between keyframes.
 let grip=nearTarget;
 if(secondOffset){
  const farCenter=[farShoulder[0]-secondOffset[0],farShoulder[1]-secondOffset[1]];
  for(let i=0;i<8;i++)for(const p of [shoulder,farCenter]){
   const dx=grip[0]-p[0],dy=grip[1]-p[1],d=Math.hypot(dx,dy);
   if(d>118)grip=[p[0]+dx*118/d,p[1]+dy*118/d];
  }
 }
 r.track[3]=interactionIK(shoulder,grip,62,60,1);
 grip=r.track[3][2];
 const second=secondOffset?toolAdd(grip,secondOffset):null;
 r.track[0]=interactionIK(farShoulder,second||toolAdd(farShoulder,[36+Math.max(0,lean)*1.25,99-Math.max(0,-lean)*1.5]),62,60,1);
 const world=actionWorld(x,grip),tip=toolAdd(world,toolOffset(id,spec.tip,angle));
 const phase=id==="toolChainsaw"?(t<350?"Drží pilu oběma rukama":t<740?"Připravuje pilu":t<1200?"Motor v chodu · přikládá pilu":t<2750?"Plynulý řez · obě ruce na madlech":t<3200?"Vytahuje pilu":"Pila v klidu"):
 id==="toolSword"?(t<240?"Připravená poloha":t<790?"Zvedá meč k vrchnímu nápřahu":t<1120?"Diagonální švih":t<1600?"Návrat k druhému švihu":t<1940?"Vodorovný švih":"Návrat do postoje"):
 t<260?"Připravený úchop":t<spec.hit-180?"Zvedá nástroj k nápřahu":t<spec.hit?(id==="toolPickaxe"?"Obouruční švih dolů":"Švih k úderu"):t<spec.hit+250?(id==="toolHammer"?"Těžký úder a krátký odraz":id==="toolPickaxe"?"Záběr hrotu":"Dopad ostří"):"Návrat do postoje";
 return {id,t,x,r,world,second:second&&actionWorld(x,second),angle,tip,live,phase};
}
// Grounded material samples show where the working edge actually meets
// the surface. The source texture remains original; marks are local VFX.
function toolTarget(id){
 if(id==="toolSword")return null;
 const s=toolState(id,toolSpecs[id].hit),[x,y]=s.tip;
 if(id==="toolChainsaw")return {x:x-10,y:y-26,w:86,h:actionGround-y+26,contact:s.tip,wood:true};
 if(id==="toolAxe")return {x:x-9,y:y-1,w:78,h:actionGround-y+1,contact:s.tip,wood:true};
 return {x:x-12,y:y+1,w:78,h:actionGround-y-1,contact:s.tip,wood:false};
}
function toolMaterial(c,b,s){
 if(!b)return;
 c.save();c.beginPath();c.roundRect(b.x,b.y,b.w,b.h,7);c.clip();
 const img=art[b.wood?"ground-roughPlanks":"ground-crackedSandstone"];
 c.drawImage(img,0,0,img.width,img.height,b.x,b.y,b.w,b.h);
 c.strokeStyle="#26372b";c.lineWidth=5;c.stroke();
 // Visible shallow kerf for a running saw, not a change to game collision.
 if(s.id==="toolChainsaw"&&s.t>=1650){
  const u=interactionClamp((s.t-1650)/1100),y=b.contact[1]+u*37;
  c.strokeStyle="#342b22";c.lineWidth=4;c.beginPath();c.moveTo(b.x,y);c.lineTo(b.x+12+u*5,y+2);c.stroke();
 }
 c.restore();
}
function toolChips(c,b,s){
 if(!b)return;
 const ms=s.t-toolSpecs[s.id].hit;
 if(s.id!=="toolChainsaw"&&(ms<0||ms>320))return;
 if(s.id==="toolChainsaw"&&(s.t<1650||s.t>2750))return;
 c.save();
 for(let i=0;i<8;i++){
  const u=s.id==="toolChainsaw"?((ms/340+i/8)%1):ms/320;
  const dx=(i%2?-1:1)*(15+i*3)*u,dy=-42*u+66*u*u;
  c.globalAlpha=(1-u)*.85;c.fillStyle=b.wood?"#c8a06a":"#b9b1a0";
  c.save();c.translate(b.contact[0]+dx,(s.id==="toolChainsaw"?s.tip[1]:b.contact[1])+dy);c.rotate(i+u*4);c.fillRect(-2,-2,4+i%3,3);c.restore();
 }
 c.restore();
}
function toolPaint(c,id,clock){
 const s=toolState(id,clock),spec=toolSpecs[id],img=art[toolAssetIds[id]],size=toolSize(id);
 c.fillStyle="#a4bd87";c.fillRect(0,actionGround,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,actionGround+11,31,3);
 interactionShadow(c,s.x,actionGround,66);
 const target=toolTarget(id);
 toolMaterial(c,target,s);
 let p;
 if(s.twoHand){
  // Back arm AND sleeve behind the body; near arm separately in front.
  // Never reuse a composed actor that contains either arm.
  toolArmLayer(c,s,0);
  p=toolBodyLayer(s);c.drawImage(p.canvas,s.x-p.ox,actionY-p.oy);
 }else p=actionOverhandActor(c,s);
 // Tool follows the closed palm. Restore hand pixels over shaft/handle,
 // not the whole forearm, so blade and handle remain visible.
 c.save();c.translate(...s.world);c.rotate(s.angle);
 c.drawImage(img,-spec.grip[0]*size[0],-spec.grip[1]*size[1],...size);
 if(s.live){
  c.strokeStyle="#d6c9a6";c.lineWidth=1.5;c.setLineDash([3,5]);c.lineDashOffset=-s.t*.09;
  c.beginPath();c.moveTo((.56-spec.grip[0])*size[0],(.60-spec.grip[1])*size[1]);c.lineTo((.94-spec.grip[0])*size[0],(.60-spec.grip[1])*size[1]);c.stroke();
 }
 c.restore();
 if(s.second&&id==="toolChainsaw"){
  // The farther fist may be hidden by torso/head in the standard pass.
  // Paint its original skin segment at the exact second handle, clipped to
  // the palm; foreground sleeve and other hand are then restored normally.
  const arm=s.r.track[0],end=arm[2];
  c.save();c.beginPath();c.arc(...s.second,14,0,Math.PI*2);c.clip();c.translate(s.x,actionY);
  interactionSegment(c,art.arm,arm[1],end,35,17,true);c.restore();
 }
 if(s.twoHand){
  // Far palm grips the shaft; near arm and its own sleeve/watch are the
  // foremost layer, including the actual near palm. The shaft stays rigid.
  c.drawImage(toolFarGrip(s,p),s.x-p.ox,actionY-p.oy);
  toolArmLayer(c,s,3);
 }else actionHandMask(c,p,s,s.world);
 toolChips(c,target,s);
 output.value=s.phase;
}