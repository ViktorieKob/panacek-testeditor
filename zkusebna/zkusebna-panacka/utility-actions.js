"use strict";
// Original game props; isolated visual studies. Never mutate the live inventory,
// the reveal timer or the machine state in the game runtime.
const utilityModes={wandReveal:"Odhalení kouzelnou hůlkou",pushCrate:"Tlačení bedny",pullWinch:"Přitažení bedny navijákem",collectSmall:"Sehnutí a sebrání",storeItem:"Uložení do inventáře",retrieveItem:"Vyjmutí z inventáře",ringBell:"Zazvonění zvonkem",operateWinch:"Ovládání navijáku"};
const utilityTimes={wandReveal:3000,pushCrate:4700,pullWinch:4200,collectSmall:2700,storeItem:2200,retrieveItem:2200,ringBell:3300,operateWinch:7000};
const utilityAssets=["idle-profile-head","torso","arm","leg","interaction-crate","access-key","utility-wand","utility-star","utility-diamond","utility-sound","utility-winch"];
const utilMix=interactionPoint,utilAdd=toolAdd;
const utilityBellCell=[850,13,218,318],utilityListenerCell=[1207,9,274,324];
const utilityWinchCell=[18,335,443,295],utilityHookCell=[462,331,165,305],utilityPulleyCell=[687,330,302,305],utilityEyeCell=[1022,353,250,277],utilityWeightCell=[1300,331,312,299];
const utilRest=x=>[x+20,actionY+366];
function utilityRig(x,t,crouch,lean,near,far=null,feet=null){
 const pose=controlPose(x,crouch,lean,feet,near?[near[0]-x,near[1]-actionY]:null,t);
 if(far)pose.r.track[0]=interactionIK(pose.r.track[0][0],[far[0]-x,far[1]-actionY],62,60,1);
 return {x,t,...pose,near,far,feet,wrist:actionWorld(x,pose.r.track[3][2]),farWrist:actionWorld(x,pose.r.track[0][2])};
}
function utilityWand(t){
 const x=405,castAt=940,up=actionR(t,180,750),flick=actionR(t,750,castAt),after=actionR(t,castAt,1290),back=actionR(t,1460,2310),reach=up*(1-back);
 const rest=[x+67,actionY+335],prep=[x+92,actionY+274],forward=[x+108,actionY+284];
 const near=utilMix(utilMix(utilMix(utilMix(rest,prep,up),forward,flick),[x+82,actionY+325],after),rest,back);
 const angle=controlLerp(controlLerp(.64,.36,up),1.35,flick)-.27*after;
 const s=utilityRig(x,t,.035+.08*reach,22*reach,near);
 const wave=actionR(t,castAt,castAt+460),revealed=t>=castAt+180;
 return {...s,angle:controlLerp(angle,.64,back),wave,revealed,castAt,phase:t<180?"Drží hůlku":t<750?"Připraví kouzlo":t<castAt?"Švih zápěstím":t<castAt+460?"Vysílá odhalovací vlnu":t<2310?"Skrytý předmět odhalen":"Odhalení je dočasné · hůlka zůstává"};
}
function utilityPush(t){
 const start=305,stepSize=94,stepTimes=[[910,1500],[1510,2100],[2110,2700],[2710,3300]];
 const q=stepTimes.map(([a,b])=>actionR(t,a,b));
 const a=q[0]+q[2],b=q[1]+q[3],travel=(a+b)*stepSize/2,x=start+travel;
 const feet=[[start+26+a*stepSize-x,482-31*(Math.sin(Math.PI*q[0])+Math.sin(Math.PI*q[2]))],[start-23+b*stepSize-x,482-31*(Math.sin(Math.PI*q[1])+Math.sin(Math.PI*q[3]))]];
 const reach=actionR(t,160,770)*(1-actionR(t,3430,4200)),box={x:start+116+travel,y:actionGround-181,w:174,h:181};
 const nearGrip=[box.x+5,box.y+50],farGrip=[box.x+15,box.y+23];
 const near=utilMix(utilRest(x),nearGrip,reach),far=utilMix([x+8,actionY+364],farGrip,reach);
 const s=utilityRig(x,t,.04+.24*reach,42*reach,near,far,feet);
 return {...s,box,nearGrip,farGrip,contact:reach===1,travel,phase:t<160?"Před těžkou bednou":t<770?"Zapře se a přikládá dlaně":t<3300?"Tlačí · přenáší váhu mezi kroky":t<3430?"Bedna zastavila":t<4200?"Uvolní ruce a narovná se":"Bedna zůstala posunutá"};
}
function utilityCollect(t){
 const x=452,at=1050,down=actionR(t,140,910),up=actionR(t,at+130,2050),q=down*(1-up);
 const star={x:x+86,y:actionGround-62,w:63,h:62},grip=[star.x+23,star.y+12];
 const near=utilMix(utilRest(x),grip,q),s=utilityRig(x,t,.035+.91*q,23*q,near);
 const picked=t>=at,visibility=picked?1-actionR(t,1540,1950):1;
 return {...s,star,grip,picked,visibility,phase:t<140?"Hvězda na zemi":t<910?"Ohýbá kolena a sahá k předmětu":t<at?"Dotyk hvězdy":t<1540?"Sebráno · zvedá se":t<2050?"Hvězda přidána do sbírky":"Návrat do postoje"};
}
function utilityInventory(id,t){
 const x=530,store=id==="storeItem",arrive=actionR(t,180,900),leave=actionR(t,1180,1910),q=arrive*(1-leave);
 const held=[x+79,actionY+319],hip=[x+17,actionY+339],rest=utilRest(x);
 const near=store?utilMix(utilMix(held,hip,arrive),rest,leave):utilMix(utilMix(rest,hip,arrive),held,leave);
 const at=1040,scale=store?1-actionR(t,900,at):actionR(t,at,1180);
 const s=utilityRig(x,t,.04+.08*q,8*q,near);
 return {...s,scale,stored:store?t>=at:t<at,phase:t<180?(store?"Klíč v ruce":"Klíč v inventáři"):t<900?(store?"Přikládá klíč k pasu":"Sahá k pasu"):t<1180?(store?"Klíč uložen":"Vyjímá klíč"):t<1910?(store?"Uvolňuje ruku":"Zvedá klíč do úchopu"):(store?"Klíč v inventáři":"Klíč připravený k použití")};
}
const utilityBell={x:550,y:441,w:105,h:153,anchor:[.5,.14]},utilityBellGrip=[utilityBell.x+utilityBell.w*.5,utilityBell.y+utilityBell.h*.14];
function utilityRing(t){
 const x=478,at=990,reach=actionR(t,160,850),lift=actionR(t,at,1530),lower=actionR(t,2240,3050);
 const high=[x+87,actionY+273],ready=[x+56,actionY+278],rest=utilRest(x);
 const near=utilMix(utilMix(utilMix(rest,utilityBellGrip,reach),high,lift),ready,lower);
 const s=utilityRig(x,t,.04+.05*reach*(1-lift),20*reach*(1-lift),near);
 const ring=t>=at,age=(t-at)/1000,angle=ring?Math.sin(age*24)*Math.max(0,.65-age):0;
 return {...s,ring,angle,age,phase:t<160?"Zvonek na podstavci":t<850?"Sahá po zvonku":t<at?"Uchopí rukojeť":t<1640?"Zvoní · zvuk sepne přijímač":t<2240?"Zvonek se uklidní":"Zvonek zůstává v ruce"};
}
// The crank is a rigid rotating part of the ORIGINAL winch sprite. Source
// coordinates are relative to its 443×295 atlas cell, before the mirror.
// A hand crank is projected as an ellipse in the side plane of the drum;
// the wooden grip stays parallel to the drum axis rather than rotating
// like a clock hand. The wrist follows its true center via fixed-length IK.
const utilityMachine={x:455,y:410,w:246,h:164};
const utilityCrank={pivot:[358,94],rest:[6,77],gripOffset:[69,0],depthRadius:31};
const utilityWinchPoint=([px,py])=>[utilityMachine.x+utilityMachine.w-px*utilityMachine.w/443,utilityMachine.y+py*utilityMachine.h/295];
const utilityRopeStart=utilityWinchPoint([221.5,141.6]);
const utilityPulley=[858,279];
function utilityCrankPose(angle){
 const {pivot,rest,depthRadius,gripOffset}=utilityCrank;
 const vector=[rest[0]*Math.cos(angle)+depthRadius*Math.sin(angle),rest[1]*Math.cos(angle)];
 const end=utilAdd(pivot,vector),grip=utilAdd(end,gripOffset);
 return {angle,pivot,vector,end,grip,hand:utilityWinchPoint(grip),axis:utilityWinchPoint(pivot)};
}
function utilityHoist(id,t){
 const horizontal=id==="pullWinch",x=372;
 const unwindAt=3100,releaseAt=horizontal?3350:5460;
 const reach=actionR(t,170,800)*(1-actionR(t,releaseAt,horizontal?4050:6150));
 const attached=t>=870&&(horizontal||t<5460);
 // Cable displacement drives crank angle and the pulley from the same
 // scalar. There is no independent hand animation and no movement while
 // the shaft is stopped. Integer turns end at the original painted pose.
 const travel=actionR(t,870,horizontal?3230:2700)-(horizontal?0:actionR(t,unwindAt,5000));
 const angle=(horizontal?4:6)*Math.PI*travel,crank=utilityCrankPose(angle);
 const working=t>=870&&(horizontal?t<3230:t<2700||t>=unwindAt&&t<5000);
 const effort=working?Math.sin(angle)*reach:0;
 const near=utilMix(utilRest(x),crank.hand,reach);
 const s=utilityRig(x,t,.035+.095*reach+.035*effort,25*reach+7*effort,near);
 const load=horizontal?{x:876-131*travel,y:actionGround-118,w:113,h:118}:{x:utilityPulley[0]-68,y:actionGround-130-213*travel,w:136,h:130};
 const eye=horizontal?[load.x+2,load.y+29]:[load.x+load.w*.5,load.y+12];
 const route=horizontal?[utilityRopeStart,eye]:[utilityRopeStart,utilityPulley,eye];
 const mode=t<870?"idle":horizontal?"reel":t<unwindAt?"reel":t<5460?"pay":"released";
 const phase=t<170?"Naviják připraven":t<870?"Uchopí kliku navijáku":horizontal?(t<3230?"Otáčí klikou · přitahuje bednu":t<releaseAt?"Bedna přitažená · zastaví kliku":"Uvolní kliku · bedna přitažená"):t<2700?"Otáčí klikou · zvedá břemeno":t<unwindAt?"Přidrží kliku a mění směr":t<5000?"Točí opačně · spouští břemeno":t<5460?"Břemeno na zemi · rozpojuje":"Hák odpojen · uvolní kliku";
 return {...s,reach,attached,travel,angle,crank,working,load,eye,route,mode,horizontal,phase};
}
function utilityState(id,clock){
 const dur=utilityTimes[id],t=((clock%dur)+dur)%dur;
 if(id==="wandReveal")return utilityWand(t);
 if(id==="pushCrate")return utilityPush(t);
 if(id==="collectSmall")return utilityCollect(t);
 if(id==="storeItem"||id==="retrieveItem")return utilityInventory(id,t);
 if(id==="ringBell")return utilityRing(t);
 return utilityHoist(id,t);
}
function utilityCrop(c,atlas,cell,x,y,w,h){c.drawImage(art[atlas],...cell,x,y,w,h);}
function utilityCrate(c,o){c.drawImage(art["interaction-crate"],o.x,o.y,o.w,o.h);}
function utilityHeld(c,s,img,w,h,anchor,angle=0,opacity=1){
 c.save();c.globalAlpha=opacity;c.translate(...s.wrist);c.rotate(angle);
 c.drawImage(art[img],-w*anchor[0],-h*anchor[1],w,h);c.restore();
}
function utilityWandScene(c,s){
 if(s.revealed)c.drawImage(art["utility-diamond"],747,actionGround-49,63,49);
 if(s.wave>0&&s.wave<1){
  c.save();c.globalAlpha=(1-s.wave)*.9;c.strokeStyle="#dfb4ff";c.lineWidth=7*(1-s.wave)+2;c.shadowBlur=15;c.shadowColor="#b879fb";c.beginPath();c.arc(s.x+20,actionY+320,24+370*s.wave,0,Math.PI*2);c.stroke();c.restore();
 }
}
function utilityBellPaint(c,x,y,angle=0){
 const o=utilityBell;c.save();c.translate(x,y);c.rotate(angle);
 utilityCrop(c,"utility-sound",utilityBellCell,-o.w*o.anchor[0],-o.h*o.anchor[1],o.w,o.h);c.restore();
}
// Divide the existing artwork without repainting the fixed stand. The
// empty region previously occupied by the static crank is simply not
// drawn. The original metal arm, fixed hub and pink grip are separate
// rectangular atlas cuts; all the flowers, legs and barrel are retained.
function utilityCrankArt(c,s){
 const o=utilityMachine,[ox,oy]=utilityWinchCell;
 const part=(x,y,w,h,dx=x,dy=y)=>c.drawImage(art["utility-winch"],ox+x,oy+y,w,h,dx,dy,w,h);
 c.save();c.translate(o.x+o.w,o.y);c.scale(-o.w/443,o.h/295);
 part(0,0,443,80);part(0,80,350,115);part(0,195,443,100);
 // Moving arm rotates about the shaft. Projecting the shaft plane changes
 // the apparent length, but the pink freely turning grip stays horizontal.
 const {pivot,vector,end}=s.crank,[rx,ry]=utilityCrank.rest;
 const a0=Math.atan2(-rx,ry),a=Math.atan2(-vector[0],vector[1]);
 c.save();c.translate(...pivot);c.rotate(a);c.scale(1,Math.hypot(...vector)/Math.hypot(rx,ry));c.rotate(-a0);
 part(350,80,26,110,350-pivot[0],80-pivot[1]);c.restore();
 part(340,81,29,28);
 // Keep the handle clear of the decorated post through the foreshortened
 // quarter turns. Lengthen only the original gold shaft, not the grip.
 c.drawImage(art["utility-winch"],ox+374,oy+149,15,44,end[0]+10,end[1]-22,33,44);
 part(389,149,54,44,end[0]+43,end[1]-22);
 c.restore();
}
function utilityWindingRope(c,points,distance){
 // Same fibre and core as gardenRopeStroke; the diagonal weave advances
 // continuously with the cable displacement across every route segment.
 let lengthSoFar=0;
 c.save();c.lineJoin="round";c.lineCap="round";
 const path=()=>{c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));};
 path();c.strokeStyle="#493026";c.lineWidth=18;c.stroke();path();c.lineWidth=12;c.strokeStyle="#c49a63";c.stroke();
 c.beginPath();
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.01)continue;
  const dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len;
  const first=(((-distance-lengthSoFar)%7)+7)%7;
  for(let f=first;f<len;f+=7){
   if(f<4||f>len-4)continue;
   const x=a[0]+dx*f,y=a[1]+dy*f;
   c.moveTo(x-dx*4-dy*5,y-dy*4+dx*5);c.lineTo(x+dy*5,y-dx*5);
  }
  lengthSoFar+=len;
 }
 c.lineWidth=2.3;c.strokeStyle="#f2cc8b";c.stroke();c.restore();
}
function utilityHoistScene(c,s){
 const o=utilityMachine;
 utilityCrate(c,{x:o.x+9,y:o.y+o.h-2,w:o.w-18,h:actionGround-(o.y+o.h-2)});
 utilityCrankArt(c,s);
 if(!s.horizontal){
  // Visible fixed support for the guide pulley, and the original pulley art.
  c.drawImage(art["interaction-crate"],45,6,260,52,utilityPulley[0]-53,utilityPulley[1]-69,actionWidth-utilityPulley[0]+53,44);
 }
 if(s.horizontal){
  utilityCrate(c,s.load);
  utilityCrop(c,"utility-winch",utilityEyeCell,s.eye[0]-12,s.eye[1]-13,24,27);
 }else utilityCrop(c,"utility-winch",utilityWeightCell,s.load.x,s.load.y,s.load.w,s.load.h);
 if(s.attached){
  const prev=s.route[s.route.length-2],end=s.eye,dx=end[0]-prev[0],dy=end[1]-prev[1],len=Math.hypot(dx,dy)||1;
  const hookTop=[end[0]-dx/len*31,end[1]-dy/len*31];
  utilityWindingRope(c,[...s.route.slice(0,-1),hookTop],(s.horizontal?131:213)*s.travel);
  c.save();c.translate(...end);c.rotate(Math.atan2(-dx,dy));utilityCrop(c,"utility-winch",utilityHookCell,-10,-35,20,37);c.restore();
 }
 if(!s.horizontal){c.save();c.translate(...utilityPulley);c.rotate(-213*s.travel/42);utilityCrop(c,"utility-winch",utilityPulleyCell,-42,-42.5,84,85);c.restore();}
}
function utilityPaint(c,id,clock){
 const s=utilityState(id,clock);
 c.fillStyle="#a4bd87";c.fillRect(0,actionGround,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,actionGround+11,31,3);
 if(id==="wandReveal")utilityWandScene(c,s);
 else if(id==="pushCrate")utilityCrate(c,s.box);
 else if(id==="collectSmall"&&!s.picked)c.drawImage(art["utility-star"],s.star.x,s.star.y,s.star.w,s.star.h);
 else if(id==="ringBell"){
  utilityCrate(c,{x:utilityBell.x-7,y:utilityBell.y+utilityBell.h,w:119,h:actionGround-utilityBell.y-utilityBell.h});
  if(!s.ring)utilityBellPaint(c,...utilityBellGrip);
  if(s.ring){c.save();c.shadowBlur=24;c.shadowColor="#ffd16b";c.fillStyle="#ffd16b38";c.beginPath();c.arc(843,602,68,0,Math.PI*2);c.fill();c.restore();}
  utilityCrop(c,"utility-sound",utilityListenerCell,766,actionGround-165,140,165);
 }else if(id==="pullWinch"||id==="operateWinch")utilityHoistScene(c,s);
 toolArmLayer(c,s,0);
 const body=toolBodyLayer(s);c.drawImage(body.canvas,s.x-body.ox,actionY-body.oy);
 if(id==="wandReveal")utilityHeld(c,s,"utility-wand",108,182,[.5,.79],s.angle);
 else if(id==="collectSmall"&&s.picked&&s.visibility>0)utilityHeld(c,s,"utility-star",63,62,[23/63,12/62],0,s.visibility);
 else if((id==="storeItem"||id==="retrieveItem")&&s.scale>0)utilityHeld(c,s,"access-key",48,80,[.5,.6],.24,s.scale);
 else if(id==="ringBell"&&s.ring)utilityBellPaint(c,...s.wrist,s.angle);
 toolArmLayer(c,s,3);output.value=s.phase;
}