"use strict";
// Original painted doors, chest and key. Animated visual studies, not game logic.
const accessModes={accessKeyGate:"Odemčení brány klíčem",accessDoor:"Otevření dveří",accessChest:"Odemčení truhly"};
const accessTimes={accessKeyGate:3400,accessDoor:2800,accessChest:3600};
const accessAssets=["idle-profile-head","torso","arm","leg","access-door","access-chest","access-key"];
const accessDoorBox={x:493,y:110,w:570*267/351,h:570};
const accessChestBox={x:540,y:480,w:200*740/435,h:200};
const accessKeySize=[100*111/184,100],accessKeyAnchor=[.50,.24],accessKeyTip=[.48,.91];
const accessKeyGateAt=1370,accessChestAt=1520,accessDoorAt=900;
const accessPoint=(o,u,v)=>[o.x+o.w*u,o.y+o.h*v];
function accessKeyOffset(scale,angle){
 // Key bows are seen turning in depth, along the shaft. Its tip remains at
 // the lock; a separate world-space wrist follows the bow, not vice versa.
 const dx=(accessKeyTip[0]-accessKeyAnchor[0])*accessKeySize[0]*scale,dy=(accessKeyTip[1]-accessKeyAnchor[1])*accessKeySize[1];
 return [dx*Math.cos(angle)-dy*Math.sin(angle),dx*Math.sin(angle)+dy*Math.cos(angle)];
}
function accessState(id,clock){
 const duration=accessTimes[id],t=((clock%duration)+duration)%duration,chest=id==="accessChest",key=id!=="accessDoor",o=chest?accessChestBox:accessDoorBox;
 const release=chest?accessChestAt:key?accessKeyGateAt:accessDoorAt,open=actionR(t,release,chest?release+420:key?release+600:release+600);
 const x=chest?543:key?555:616;
 let grip,point,angle=0,scale=1,fade=0,contact=false,lean,crouch,phase;
 if(key){
  const align=actionR(t,220,chest?920:820),arrive=chest?1040:950;
  const attach=actionR(t,chest?760:690,arrive),pull=actionR(t,release,release+240);
  const twist=actionR(t,arrive,release),back=actionR(t,release+240,release+780);
  scale=1-.53*Math.sin(Math.PI*twist);
  angle=-Math.PI*.5*align+.12*Math.sin(Math.PI*twist)*(1-pull);
  const lock=chest?accessPoint(o,.50,.62):accessPoint(o,.5,.59);
  const off=accessKeyOffset(scale,angle),before=[lock[0]-off[0]-29,lock[1]-off[1]+13];
  const rest=[x+30,actionY+364+(chest?4:4)];
  const exact=[lock[0]-off[0],lock[1]-off[1]];
  const held=interactionPoint(interactionPoint(rest,before,align),exact,attach);
  const withdrawn=[exact[0]-33,exact[1]+17];
  grip=interactionPoint(interactionPoint(held,withdrawn,pull),rest,back);
  point=toolAdd(grip,off);contact=t>=arrive&&t<=release;
  fade=1-actionR(t,release+310,release+660);
  const reach=align*(1-back);
  lean=(chest?44:23)*reach;
  crouch=(chest?.69:.11)*reach+.035;
  phase=t<220?"Drží správný klíč":t<arrive?"Přikládá klíč k zámku":t<release?"Otáčí klíčem v zámku":t<release+240?(chest?"Truhla se otevírá":"Brána odemčena"):"Klíč se vrací do inventáře";
  if(t>release+850)phase=chest?"Truhla otevřena":"Brána zůstává otevřená";
 }else{
  const reach=actionR(t,180,750)*(1-actionR(t,1100,1850));
  const hinge=.21,b=.58,ring=.655,ringY=.615;
  // The actual oak-door renderer projects the panel about its left edge.
  const projected=hinge+(ring-hinge)*(1-open);
  const handle=accessPoint(o,projected,ringY);
  const follow=t<=1100?handle:accessPoint(o,hinge+(ring-hinge)*(1-actionR(1100,release,release+600)),ringY);
  const rest=[x+15,actionY+366];
  grip=interactionPoint(rest,follow,reach);point=handle;contact=reach===1&&t<=1100;
  lean=44*reach;crouch=.035+.17*reach;
  phase=t<180?"Před dveřmi":t<750?"Sahá po klice":t<release?"Uchopí madlo":t<1100?"Otevírá dveře":t<1850?"Pustí madlo":"Dveře zůstávají otevřené";
 }
 const pose=controlPose(x,crouch,lean,null,[grip[0]-x,grip[1]-actionY],t);
 return {id,t,x,o,...pose,key,chest,open,release,grip,point,angle,scale,fade,contact,phase};
}
function accessDoorPaint(c,s){
 const {o,open:p}=s,img=art["access-door"];
 c.save();c.translate(o.x,o.y);c.scale(o.w,o.h);
 const piece=(a,b,w,h,x=a,y=b,W=w,H=h)=>{
  if(W>0&&H>0)c.drawImage(img,a*img.width,b*img.height,w*img.width,h*img.height,x,y,W,H);
 };
 // Same projected stationary frame and shrinking oak door panel as drawDoorArt.
 if(!p)piece(0,0,1,1);
 else{piece(0,0,1,.2);piece(0,.2,.21,.8);piece(.79,.2,.21,.8);piece(.21,.2,.58,.8,.21,.2,.58*(1-p),.8);}
 if(s.key&&p<.65){
  c.globalAlpha=1-p/.65;c.lineWidth=.035;c.strokeStyle="#51331d";
  c.beginPath();c.arc(.5,.52,.056,Math.PI,2*Math.PI);c.stroke();
  c.fillStyle="#ffca47";c.fillRect(.41,.52,.18,.13);
  c.fillStyle="#432416";c.fillRect(.486,.56,.028,.06);
 }
 c.restore();
}
function accessChestPaint(c,s){
 const {o,open}=s,img=art["access-chest"];
 c.save();c.translate(o.x,o.y);c.scale(o.w,o.h);
 if(!open)c.drawImage(img,0,0,1,1);
 else{
  // Original caseChestGold split as in drawCaseArt. Separate lid moves up.
  const p=1-(1-open)**3,y=.406;
  const slice=(a,b,w,h,X,Y,W,H)=>c.drawImage(img,a*img.width,b*img.height,w*img.width,h*img.height,X,Y,W,H);
  slice(0,y,1,1-y,0,y,1,1-y);
  const glow=c.createRadialGradient(.5,.52,0,.5,.5,.44);glow.addColorStop(0,open<.8?"#fff1a7":"#704124");glow.addColorStop(1,"#20111b");
  c.fillStyle=glow;c.fillRect(.04,y-.26*p,.92,.035+.26*p);
  slice(0,0,1,y,0,-.26*p,1,y+.005);
 }
 c.restore();
}
function accessKeyPaint(c,s){
 if(!s.fade)return;
 c.save();c.globalAlpha=s.fade;c.translate(...s.grip);c.rotate(s.angle);c.scale(s.scale,1);
 c.drawImage(art["access-key"],-accessKeySize[0]*accessKeyAnchor[0],-accessKeySize[1]*accessKeyAnchor[1],...accessKeySize);c.restore();
}
function accessPaint(c,id,clock){
 const s=accessState(id,clock);
 c.fillStyle="#a4bd87";c.fillRect(0,actionGround,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,actionGround+11,31,3);
 if(s.chest)accessChestPaint(c,s);else accessDoorPaint(c,s);
 toolArmLayer(c,s,0);
 const body=toolBodyLayer(s);c.drawImage(body.canvas,s.x-body.ox,actionY-body.oy);
 if(s.key)accessKeyPaint(c,s);
 toolArmLayer(c,s,3);output.value=s.phase;
}