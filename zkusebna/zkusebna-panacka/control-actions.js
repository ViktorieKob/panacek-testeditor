"use strict";
// Isolated studies of the actual lever, button, pressure switch and pipe stop.
// The moving wrist is solved from the controller's contact point, not from a
// separate decorative hand track. Far arm + its sleeve always precede the body.
const controlModes={controlLever:"Překlopení páky",controlButton:"Stisk tlačítka",controlPlate:"Tlaková deska",controlValve:"Otevření ventilu"};
const controlTimes={controlLever:2900,controlButton:2400,controlPlate:4200,controlValve:3100};
const controlAssets=["idle-profile-head","torso","arm","leg","interaction-crate","control-Arm","control-Base","control-Frame","control-Round","control-Foot","control-Cap","control-copper"];
const controlLeverBox={x:520,y:440,w:240,h:240};
const controlButtonBox={x:500,y:366,w:190,h:190};
const controlValveBox={x:470,y:385,w:250,h:146};
const controlPlateBox={x:500,y:625,w:240,h:55};
const controlLerp=(a,b,q)=>a+(b-a)*q;
function controlLight(c,x,y,r,on){
 c.save();c.fillStyle=on?"#5fffae":"#e34128";c.shadowColor=c.fillStyle;c.shadowBlur=on?r*1.6:0;c.strokeStyle="#452815";c.lineWidth=r*.32;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();c.restore();
}
function controlController(id,t){
 const lever=id==="controlLever",button=id==="controlButton",valve=id==="controlValve";
 const o=lever?controlLeverBox:button?controlButtonBox:controlValveBox;
 const at=lever?900:button?790:950,done=lever?1230:button?1000:1330;
 const p=actionR(t,at,done),on=t>=at;
 let grip,angle;
 if(lever){
  angle=(p-.5)*1.32;
  // ctlArm has knob centre ~.5/.12; draw with runtime proportions.
  const pivot=[o.x+o.w/2,o.y+o.h*.68],radius=o.h*(.55-.635*.12);
  grip=[pivot[0]+radius*Math.sin(angle),pivot[1]-radius*Math.cos(angle)];
 }else if(button){
  const dim=.61-p*.10;
  grip=[o.x+o.w*((1-dim)/2+.13*dim),o.y+o.h*(.5+.035*p)];
 }else{
  angle=p*2.7;const a=1.77+angle,r=Math.min(o.h*.95,o.w*.68)*.43;
  grip=[o.x+o.w/2+r*Math.cos(a),o.y+o.h/2+r*Math.sin(a)];
 }
 return {o,p,on,grip,angle,at,done,lever,button,valve};
}
function controlPose(x,crouch,lean,feet,armTarget,t,step=0,lift=0){
 const r=interactionRig({crouch,raised:0,reach:0,walkBlend:0,walk:0});
 const spine=r.track[4];spine[0][0]+=lean;spine[1][0]+=lean*.7;spine[2][0]+=lean*.35;r.head[0]+=lean;for(const pos of spine)pos[1]-=lift;r.head[1]-=lift;
 for(const [idx,off,i] of [[1,-7,0],[2,7,1]]){
  const foot=feet?feet[i]:r.track[idx][2],toe=[foot[0]+24,foot[1]+6];
  r.track[idx]=[...interactionIK([spine[2][0]+off,spine[2][1]],foot,83,83,-1),toe];
 }
 const shoulder=[spine[0][0]-9,spine[0][1]+14],far=[spine[0][0]+11,spine[0][1]+14];
 const target=armTarget||[shoulder[0]-10+step*28,shoulder[1]+108-Math.abs(step)*6];
 r.track[3]=interactionIK(shoulder,target,62,60,1);
 r.track[0]=interactionIK(far,[far[0]-12-step*25,far[1]+106-Math.abs(step)*6],62,60,1);
 return {r,target};
}
function controlPlateState(t){
 // Two distinct steps in and out, with fixed support points. The returning
 // segment reverses the weight transfer, not the sprite or prop.
 const u=t<2000?t:t<2500?1800:Math.max(0,1800-(t-2500)*1800/1500);
 const lead=actionR(u,180,820),trail=actionR(u,835,1510);
 const x=430+64*actionR(u,160,820)+71*actionR(u,835,1510);
 const on=t>=985&&t<3280,cap=actionR(t,985,1195)*(1-actionR(t,3280,3490));
 const top=controlPlateBox.y+controlPlateBox.h*.30*cap;
 const foot=(start,end,q)=>[controlLerp(start,end,q)-x,controlLerp(482,top-actionY-22,q)-Math.sin(Math.PI*q)*48];
 const feet=[foot(456,591,lead),foot(407,542,trail)];
 const crouch=.085+.34*Math.sin(Math.PI*lead)+.28*Math.sin(Math.PI*trail)+.24*lead*(1-trail);
 const lean=12*Math.sin(Math.PI*lead)+12*Math.sin(Math.PI*trail),step=Math.sin(Math.PI*lead)-Math.sin(Math.PI*trail);
 const pose=controlPose(x,crouch,lean,feet,null,t,step,(actionGround-top)*trail);
 const phase=t<180?"Před deskou":t<985?"Přenáší váhu na první nohu":t<1510?"Deska sepnutá · druhý krok":t<2500?"Stojí na desce · sepnutá":t<3280?"Sestupuje z desky":t<4000?"Deska se uvolní":"Vrací se do postoje";
 return {id:"controlPlate",t,x,...pose,feet,top,on,p:cap,phase};
}
function controlState(id,clock){
 const duration=controlTimes[id],t=((clock%duration)+duration)%duration;
 if(id==="controlPlate")return controlPlateState(t);
 const ctl=controlController(id,t);
 const arrive=ctl.button?720:ctl.valve?850:820,release=ctl.done+210;
 const reach=actionR(t,210,arrive)*(1-actionR(t,release,release+650));
 // Enough shoulder lean for the actual handle arc, including the final extreme.
 const x=ctl.lever?480+55*ctl.p*reach:ctl.valve?465:435;
 const feet=ctl.lever?[[530-x,482],[466-x,482]]:null;
 const lean=(ctl.lever?20+50*ctl.p:ctl.valve?37:30)*reach;
 const crouch=.035+(ctl.button?.10:ctl.lever?.28:.16)*reach;
 const rest=[15+crouch*12,366+crouch*96];
 const local=[ctl.grip[0]-x,ctl.grip[1]-actionY];
 const target=interactionPoint(rest,local,reach),pose=controlPose(x,crouch,lean,feet,target,t);
 const phase=t<210?"Výchozí postoj":t<arrive?"Sahá k ovladači":t<ctl.at?(ctl.button?"Dotyk tlačítka":"Uchopení"):t<ctl.done?(ctl.lever?"Překlápí páku":ctl.button?"Stiskne tlačítko":"Otáčí ventilem"):t<release?(ctl.valve?"Ventil otevřen · kontakt":"Sepnuto · kontakt"):t<release+650?"Uvolňuje ruku":ctl.valve?"Ventil zůstává otevřený":"Ovladač zůstává zapnutý";
 return {id,t,x,...pose,feet,ctl,reach,phase};
}
function controlPaintDevice(c,s){
 if(s.id==="controlPlate"){
  const o=controlPlateBox;
  c.drawImage(art["control-Foot"],o.x,o.y+o.h*.26,o.w,o.h*.74);
  c.drawImage(art["control-Cap"],o.x+o.w*.03,s.top,o.w*.94,o.h*.46);
  controlLight(c,o.x+o.w*.5,o.y+o.h*.69,o.h*.092,s.on);return;
 }
 const a=s.ctl,o=a.o,{x,y,w,h}=o,part=(name,rx,ry,rw,rh)=>c.drawImage(art["control-"+name],x+rx*w,y+ry*h,rw*w,rh*h);
 if(!a.lever)powerSupport(c,a.valve?{...o,h:h/2+Math.min(h*.95,w*.68)*.47-5}:o);
 if(a.lever){
  part("Base",.05,.53,.9,.45);
  c.save();c.translate(x+w*.5,y+h*.68);c.rotate(a.angle);c.drawImage(art["control-Arm"],-h*.085,-h*.55,h*.17,h*.635);c.restore();
  controlLight(c,x+w*.5,y+h*.68,h*.04,a.on);
 }else if(a.button){
  part("Frame",0,0,1,1);
  const dim=.61-a.p*.10;part("Round",(1-dim)/2,(1-dim)/2+.035*a.p,dim,dim);
  controlLight(c,x+w*.5,y+h*.905,h*.051,a.on);
 }else{
  // Exact source rectangles used by copper pipe renderer in the live game.
  const sheet=art["control-copper"],cx=x+w/2,cy=y+h/2,d=43,size=Math.min(h*.95,w*.68);
  c.drawImage(sheet,54,132,325,167,x,cy-d/2,w,d);
  c.drawImage(sheet,831,868,399,298,cx-size*.63,cy-size*.47,size*1.26,size*.94);
  c.drawImage(sheet,480,76,293,280,x+4,cy-d*.67,d*.92,d*1.34);
  c.save();c.translate(cx,cy);c.rotate(a.angle);c.drawImage(sheet,849,19,376,383,-size/2,-size/2,size,size);c.restore();
  controlLight(c,cx,cy,size*.057,a.on);
 }
}
function controlPaint(c,id,clock){
 const s=controlState(id,clock);
 c.fillStyle="#a4bd87";c.fillRect(0,actionGround,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,actionGround+11,31,3);
 controlPaintDevice(c,s);
 toolArmLayer(c,s,0);
 const body=toolBodyLayer(s);c.drawImage(body.canvas,s.x-body.ox,actionY-body.oy);
 toolArmLayer(c,s,3);output.value=s.phase;
}