"use strict";
// Visual studies only, based on the game's single-use battery and patch input.
// All hands use genuine body, sleeve and wrist layers from the V70 rig.
const powerModes={batteryInsert:"Vložení baterie",wireDisconnect:"Odpojení kabelu"};
const powerTimes={batteryInsert:3200,wireDisconnect:3400};
const powerAssets=["idle-profile-head","torso","arm","leg","action-battery","action-battery-socket","action-source","action-input","action-cable","interaction-crate"];
const powerBatteryX=455,powerCableX=730;
const powerSocket={x:600-140*318/335/2,y:425,w:140*318/335,h:140,port:[600,425+140*.52]};
const powerSource={x:280,y:421,w:108,h:96,port:[334,477.64]};
const powerInput={x:815,y:421,w:108,h:104,port:[869,481.32]};
const powerBatterySize=[67*130/184,67],powerBatteryAnchor=[.18,.83];
const powerBatteryAt=1370,powerDetachAt=1000;
// time, wrist x/y in actor coordinates, prop angle, shoulder lean, crouch.
// Reach, orient, settle in the opening, release, withdraw. The cable uses a
// separate pull pose with an anchored grip and a controlled backward lean.
const powerKeys={
 batteryInsert:[
 [0,43,367,-12,0,.03],[210,43,367,-12,0,.03],
 [460,65,328,-16,3,.045],[760,91,313,-9,10,.065],
 [1150,145+(powerBatteryAnchor[0]-.5)*powerBatterySize[0],powerSocket.port[1]-actionY+(powerBatteryAnchor[1]-.5)*powerBatterySize[1],0,36,.19],
 [1370,145+(powerBatteryAnchor[0]-.5)*powerBatterySize[0],powerSocket.port[1]-actionY+(powerBatteryAnchor[1]-.5)*powerBatterySize[1],0,36,.19],
 [1500,145+(powerBatteryAnchor[0]-.5)*powerBatterySize[0],powerSocket.port[1]-actionY+(powerBatteryAnchor[1]-.5)*powerBatterySize[1],0,35,.19],
 [1810,87,330,0,9,.065],[2300,15,365,0,0,.03],[3200,15,365,0,0,.03]],
 wireDisconnect:[
 [0,15,365,0,0,.03],[220,15,365,0,0,.03],
 [520,70,308,0,14,.075],
 [790,127,305.32,0,28,.12],[1000,127,305.32,0,26,.12],
 [1120,98,305.32,-5,7,.13],[1320,74,324,-14,-8,.14],
 [1530,48,349,-8,-4,.09],[1920,36,356,0,0,.045],[2340,15,365,0,0,.03],[3400,15,365,0,0,.03]]
};
function powerState(id,clock){
 const duration=powerTimes[id],t=((clock%duration)+duration)%duration,k=powerKeys[id],v=i=>stoneCurve(k,t,i),battery=id==="batteryInsert";
 const x=battery?powerBatteryX:powerCableX,lean=v(4),crouch=v(5);
 const r=interactionRig({crouch,raised:0,reach:0,walkBlend:0,walk:0});
 const spine=r.track[4];spine[0][0]+=lean;spine[1][0]+=lean*.7;spine[2][0]+=lean*.35;r.head[0]+=lean;
 for(const [idx,off] of [[1,-7],[2,7]]){
  const old=r.track[idx];r.track[idx]=[...interactionIK([spine[2][0]+off,spine[2][1]],old[2],83,83,-1),old[3]];
 }
 const shoulder=[spine[0][0]-9,spine[0][1]+14],farShoulder=[spine[0][0]+11,spine[0][1]+14],target=[v(1),v(2)];
 r.track[3]=interactionIK(shoulder,target,62,60,1);
 r.track[0]=interactionIK(farShoulder,[farShoulder[0]-12-Math.min(0,lean)*.5,farShoulder[1]+106],62,60,1);
 const grip=actionWorld(x,r.track[3][2]),angle=swingRad(v(3));
 const localOffset=ignitionOffset(powerBatterySize,powerBatteryAnchor,[.5,.5],angle);
 const prop=toolAdd(grip,localOffset),connected=!battery&&t<powerDetachAt,powered=battery?t>=powerBatteryAt:connected;
 const fixed=[powerInput.port[0]-12,powerInput.port[1]],source=[powerSource.port[0]-12,powerSource.port[1]];
 const plug=connected?fixed:grip;
 // The actual patch input clears the entire link; it does not leave a
 // dangling plugged-in source. This short crossfade represents that return.
 const lineAlpha=battery?0:1-actionR(t,powerDetachAt,1340);
 const coilAlpha=battery?0:actionR(t,1170,1400)*(1-actionR(t,1600,1930));
 const propAlpha=battery?1-actionR(t,powerBatteryAt,1500):0;
 const phase=battery?(t<210?"Baterie v ruce":t<760?"Zvedá a srovnává baterii":t<1150?"Přikládá do zásuvky":t<powerBatteryAt?"Vkládá baterii":t<1500?"Baterie použita · zásuvka zapnuta":t<2300?"Uvolňuje ruku":"Zásuvka zůstává napájená"):
 (t<220?"Oba konce zapojeny":t<790?"Sahá po zástrčce":t<powerDetachAt?"Uchopil zástrčku":t<1340?"Vytahuje zástrčku · vstup vypnut":t<1930?"Kabel se vrací do inventáře":t<2340?"Uvolňuje ruku":"Vstup odpojen · zdroj je stále napájený");
 return {id,t,x,r,target,battery,grip,prop,angle,powered,connected,plug,source,lineAlpha,coilAlpha,propAlpha,phase};
}
function powerSupport(c,o){
 // Stack square original crate sprites below the housing without floating.
 const bottom=o.y+o.h,height=actionGround-bottom,count=Math.ceil(height/115),size=height/count;
 for(let i=0;i<count;i++)c.drawImage(art["interaction-crate"],o.x+o.w/2-size/2,bottom+i*size,size,size);
}
function powerPort(c,p,on,r){
 if(!on)return;
 c.save();const h=c.createRadialGradient(...p,0,...p,r*2.7);h.addColorStop(0,"#a4ffdc68");h.addColorStop(1,"#a4ffdc00");c.fillStyle=h;c.fillRect(p[0]-r*2.7,p[1]-r*2.7,r*5.4,r*5.4);
 c.strokeStyle="#66ffe5";c.lineWidth=2.6;c.beginPath();c.arc(...p,r,0,Math.PI*2);c.stroke();c.restore();
}
function powerSocketPaint(c,s){
 const o=powerSocket;
 powerSupport(c,o);c.drawImage(art["action-battery-socket"],o.x,o.y,o.w,o.h);
 if(s.powered)powerPort(c,o.port,true,19);
 c.save();c.fillStyle=s.powered?"#66ffe5":"#c8a667";c.font="bold 38px sans-serif";c.textAlign="center";c.textBaseline="middle";
 c.fillText("ϟ",...o.port);c.restore();
}
function powerPaint(c,id,clock){
 const s=powerState(id,clock);
 c.fillStyle="#a4bd87";c.fillRect(0,actionGround,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,actionGround+11,31,3);
 if(s.battery)powerSocketPaint(c,s);
 else{
  for(const [o,key,on,radius] of [[powerSource,"action-source",true,11],[powerInput,"action-input",s.powered,14]]){
   powerSupport(c,o);c.drawImage(art[key],o.x,o.y,o.w,o.h);powerPort(c,o.port,on,radius);
  }
  // Line and fixed source plug are behind the complete actor, never over a hand.
  if(s.lineAlpha>0){
   actionLine(c,s.source,s.plug,false,s.powered,s.t,s.lineAlpha);
   c.save();c.globalAlpha=s.lineAlpha;actionPlug(c,s.source,true);c.restore();
   if(s.connected)actionPlug(c,s.plug,true);
  }
 }
 toolArmLayer(c,s,0);
 const p=toolBodyLayer(s);c.drawImage(p.canvas,s.x-p.ox,actionY-p.oy);
 if(s.battery&&s.propAlpha>0){
  c.save();c.globalAlpha=s.propAlpha;ignitionSprite(c,"action-battery",s.grip,powerBatteryAnchor,powerBatterySize,s.angle);c.restore();
 }else if(!s.battery){
  if(!s.connected&&s.lineAlpha>0){c.save();c.globalAlpha=s.lineAlpha;actionPlug(c,s.plug,false,s.angle);c.restore();}
  if(s.coilAlpha>0)actionProp(c,"action-cable",[s.grip[0]+13,s.grip[1]+2],77,s.angle,s.coilAlpha);
 }
 // The real near hand and sleeve naturally mask the held item, as in V70.
 toolArmLayer(c,s,3);output.value=s.phase;
}