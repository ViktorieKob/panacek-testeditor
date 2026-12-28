"use strict";
// Preview a held jump from editor-runtime. Body poses are independent of world height.
const jumpFlight=2*450/1100*1000;
function cycleTime(id){if(id in verticalModes)return verticalDuration(id);return recovery+(id==="leap"?1500:1020)}
const takeoff=245,landing=takeoff+jumpFlight,recovery=landing+285;
function jumpState(id,ms){
 const moving=id==="leap",pre=moving?750:480;
 const t=ms%cycleTime(id)-pre;
 if(t<0||t>=recovery)return moving?
  {walk:Math.floor(((t<0?t+pre:t-recovery)*24/750))%24,lift:0,phase:"Chůze"}:
  {idle:true,lift:0,phase:"Klid"};
 const seconds=Math.max(0,Math.min(jumpFlight,t-takeoff))/1000;
 const lift=Math.max(0,(450*seconds-550*seconds**2)*495/64);
 const pose=t<takeoff?t/takeoff*11:t<landing?11+seconds*1000/jumpFlight*33:44+(t-landing)/285*15;
 const phase=t<135?"Příprava":t<takeoff?"Odraz":pose<25?"Stoupání":pose<30?"Vrchol":pose<44?"Klesání": "Dopad";
 return {frame:Math.round(pose),lift,phase};
}
function paintJump(ctx,id,ms){
 const state=jumpState(id,ms),x=540,ground=1254,y=ground-504-state.lift;
 ctx.fillStyle="#a5be913f";ctx.fillRect(0,ground,1080,3);
 const travel=id==="leap"?ms*116/375:0;
 for(let j=0;j<12;j++)ctx.fillRect(j*108-travel%108,ground+12,32,5);
 ctx.fillStyle="rgba(8,19,12,"+(.42-state.lift/2350)+")";
 ctx.beginPath();ctx.ellipse(x,ground,116-state.lift*.07,11,0,0,Math.PI*2);ctx.fill();
 if(state.walk!==undefined)walkBody(ctx,state.walk,x,y);
 else if(state.idle){
  ctx.save();ctx.translate(x,y);idleFootPaint(ctx,"side",()=>ctx.drawImage(art["idle-profile-legs"],-163,0,326,512));ctx.restore();
  for(const part of ["body","head"])ctx.drawImage(art["idle-profile-"+part],x-163,y,326,512);
 }else{
  const i=state.frame,[dx,dy]=jumpHeads[id][i];
  ctx.save();ctx.translate(x,y);shod(ctx,id,i,()=>ctx.drawImage(art[id+"-sheet-"+Math.floor(i/15)],i%5*420,Math.floor(i%15/5)*392,420,392,-210,120,420,392));ctx.restore();
  if(id==="leap")ctx.drawImage(art["walk-joined-0"],0,0,326,232,x-163+dx,y+dy,326,232);
  else ctx.drawImage(art["idle-profile-head"],x-163+dx,y+dy,326,512);
 }
 ctx.save();ctx.translate(x,y);
 dress(ctx,state.idle?"side":state.walk!==undefined?"walk":id,state.walk??state.frame,0,ms);
 ctx.restore();
 output.value=state.phase;
}