"use strict";
// Isolated visual studies of the existing single-use match and reusable lighter.
// The original assets are unchanged; no game inventory or fire state is written.
const ignitionModes={igniteMatch:"Škrtnutí sirkou",igniteLighter:"Použití zapalovače"};
const ignitionTimes={igniteMatch:3400,igniteLighter:2850};
const ignitionAssets=["idle-profile-head","torso","arm","leg","ignition-matches","ignition-lighter","ignition-candle","interaction-crate"];
const ignitionX=435,ignitionWick=[137,299],ignitionBox=[74,341];
const ignitionBoxSize=[80*158/232,80],ignitionBoxAnchor=[.50,.73];
const ignitionLighterSize=[87*209/232,87],ignitionLighterGrip=[.70,.73],ignitionBurner=[.67,.24];
// ms, tip/burner x,y, angle, torso lean, knee bend.
const ignitionKeys={
 igniteMatch:[
 [0,47,367,-20,0,.03],[180,47,367,-20,0,.03],[420,74,305,-90,2,.04],
 [590,92,268,-90,3,.04],[720,101,292,-65,8,.06],[890,101,325,-65,10,.09],
 [1010,118,282,-50,8,.06],[1420,137,299,-33,22,.12],[1770,137,299,-33,22,.12],
 [1990,121,282,-45,10,.065],[2150,102,323,-40,4,.04],[2450,91,359,-20,5,.08],
 [2800,47,367,-20,0,.03],[3400,47,367,-20,0,.03]],
 igniteLighter:[
 [0,48,325,0,0,.03],[190,48,325,0,0,.03],
 [410,86,298,-8,7,.08],[530,90,285,-13,5,.06],[610,94,283,15,7,.065],
 [760,105,294,12,10,.075],[1140,133,310,40,28,.18],[1510,133,310,40,28,.18],
 [1770,113,291,6,18,.13],[2050,83,309,0,10,.08],[2440,48,325,0,0,.03],[2850,48,325,0,0,.03]]
};
function ignitionOffset(size,anchor,point,angle){
 const dx=(point[0]-anchor[0])*size[0],dy=(point[1]-anchor[1])*size[1],c=Math.cos(angle),s=Math.sin(angle);
 return [dx*c-dy*s,dx*s+dy*c];
}
function ignitionState(id,clock){
 const duration=ignitionTimes[id],t=((clock%duration)+duration)%duration,k=ignitionKeys[id],v=i=>stoneCurve(k,t,i),match=id==="igniteMatch";
 const lean=v(4),crouch=v(5),r=interactionRig({crouch,raised:0,reach:0,walkBlend:0,walk:0});
 const spine=r.track[4];spine[0][0]+=lean;spine[1][0]+=lean*.7;spine[2][0]+=lean*.35;r.head[0]+=lean;
 for(const [idx,off] of [[1,-7],[2,7]]){
  const old=r.track[idx];r.track[idx]=[...interactionIK([spine[2][0]+off,spine[2][1]],old[2],83,83,-1),old[3]];
 }
 const shoulder=[spine[0][0]-9,spine[0][1]+14],farShoulder=[spine[0][0]+11,spine[0][1]+14],angle=swingRad(v(3));
 const target=[v(1),v(2)],offset=match?[29*Math.cos(angle),29*Math.sin(angle)]:ignitionOffset(ignitionLighterSize,ignitionLighterGrip,ignitionBurner,angle);
 const grip=[target[0]-offset[0],target[1]-offset[1]];
 r.track[3]=interactionIK(shoulder,grip,62,60,1);
 r.track[0]=interactionIK(farShoulder,match?ignitionBox:[farShoulder[0]-11,farShoulder[1]+107],62,60,1);
 const localGrip=r.track[3][2],tip=toolAdd(localGrip,offset),live=match?t>=900&&t<2230:t>=610&&t<1740,lit=t>=(match?1560:1280);
 const phase=match?(t<180?"Drží krabičku":t<590?"Bere sirku":t<900?"Škrtá sirkou":t<1420?"Přikládá plamínek":t<1770?"Zapaluje svíčku":t<2230?"Oddaluje sirku":t<2450?"Sirku zhasíná":t<2800?"Pouští spotřebovanou sirku":"Návrat do postoje"):
 (t<190?"Drží zapalovač":t<610?"Připravuje zapalovač":t<1140?"Rozžehne a přikládá":t<1510?"Zapaluje svíčku":t<1740?"Oddaluje plamen":"Zhasne zapalovač a vrátí ruku");
 return {id,t,x:ignitionX,r,angle,target,tip,grip:localGrip,live,lit,phase,match};
}
function ignitionSprite(c,id,p,anchor,size,angle){
 c.save();c.translate(...p);c.rotate(angle);
 c.drawImage(art[id],-anchor[0]*size[0],-anchor[1]*size[1],...size);c.restore();
}
const ignitionBackCanvas=document.createElement("canvas");
ignitionBackCanvas.width=760;ignitionBackCanvas.height=800;
function ignitionBackProp(s,p){
 const g=ignitionBackCanvas.getContext("2d");
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="source-over";g.clearRect(0,0,760,800);
 g.setTransform(1,0,0,1,p.ox,p.oy);
 ignitionSprite(g,"ignition-matches",s.r.track[0][2],ignitionBoxAnchor,ignitionBoxSize,0);
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="destination-out";g.drawImage(p.canvas,0,0);
 g.globalCompositeOperation="source-over";return ignitionBackCanvas;
}
function ignitionFlame(c,p,t,h){
 const wiggle=Math.sin(t*.023)*.13+Math.sin(t*.037)*.09;
 c.save();c.translate(...p);
 const glow=c.createRadialGradient(0,-h*.45,0,0,-h*.45,h*1.35);
 glow.addColorStop(0,"#ffd36b38");glow.addColorStop(1,"#ffbe5200");c.fillStyle=glow;
 c.fillRect(-h*1.35,-h*1.85,h*2.7,h*2.7);
 for(const [scale,color] of [[1,"#e78a2c"],[.78,"#ffc45c"],[.46,"#fff4bd"]]){
  const y=h*scale,w=y*.27;
  c.fillStyle=color;c.beginPath();c.moveTo(0,1);
  c.bezierCurveTo(-w*1.4,-y*.15,-w,-y*.48,wiggle*y,-y);
  c.bezierCurveTo(w*.1,-y*.52,w*1.6,-y*.12,0,1);c.fill();
 }
 c.restore();
}
function ignitionMatchStick(c,p,angle,spent){
 c.save();c.translate(...p);c.rotate(angle);
 c.lineCap="round";c.strokeStyle="#b48649";c.lineWidth=5;c.beginPath();c.moveTo(-39,0);c.lineTo(-2,0);c.stroke();
 c.strokeStyle="#ebc78b";c.lineWidth=2;c.beginPath();c.moveTo(-38,-1);c.lineTo(-3,-1);c.stroke();
 c.fillStyle=spent?"#4d3832":"#a83f37";c.beginPath();c.ellipse(0,0,4.7,3.8,0,0,Math.PI*2);c.fill();c.restore();
}
function ignitionPaint(c,id,clock){
 const s=ignitionState(id,clock),t=s.t,wick=actionWorld(s.x,ignitionWick),candleH=105,candleW=candleH*400/535,base=wick[1]+candleH*(1-.01495);
 c.fillStyle="#a4bd87";c.fillRect(0,actionGround,actionWidth,3);
 c.fillStyle="#a5be9135";for(let x=14;x<actionWidth;x+=88)c.fillRect(x,actionGround+11,31,3);
 c.save();c.drawImage(art["interaction-crate"],wick[0]-52,base,104,actionGround-base);
 ignitionSprite(c,"ignition-candle",wick,[.495,.01495],[candleW,candleH],0);
 c.restore();
 toolArmLayer(c,s,0);
 const p=toolBodyLayer(s);
 c.drawImage(p.canvas,s.x-p.ox,actionY-p.oy);
 if(s.match){
  c.drawImage(ignitionBackProp(s,p),s.x-p.ox,actionY-p.oy);
  c.drawImage(toolFarGrip(s,p),s.x-p.ox,actionY-p.oy);
  if(t>=420&&t<2450)ignitionMatchStick(c,actionWorld(s.x,s.tip),s.angle,t>=2230);
  if(t>=2450&&t<2780){
   const start=ignitionState(id,2450),u=(t-2450)/330;
   ignitionMatchStick(c,actionWorld(s.x,[start.tip[0]+u*19,start.tip[1]+(482-start.tip[1])*u*u]),start.angle+u*1.3,true);
  }
 }else ignitionSprite(c,"ignition-lighter",actionWorld(s.x,s.grip),ignitionLighterGrip,ignitionLighterSize,s.angle);
 toolArmLayer(c,s,3);
 if(s.live)ignitionFlame(c,actionWorld(s.x,s.tip),t,s.match?22:27);
 if(s.lit)ignitionFlame(c,wick,t+130,37);
 output.value=s.phase;
}