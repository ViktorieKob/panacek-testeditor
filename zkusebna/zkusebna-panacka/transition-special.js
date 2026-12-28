"use strict";
// V79: opt-in continuous environment studies. The individual painted motion
// clips, wardrobe, game state and the four V78 studies are not modified.
const specialModes={walkCrawlReturn:"Chůze → plazení → chůze",ladderTurn:"Žebřík · nástup, zastavení a sestup",ropeCatchSlide:"Skok → lano → sjezd → seskok",waterDiveReturn:"Plavání → ponor → vynoření"};
const specialTimes={walkCrawlReturn:5372,ladderTurn:5200,ropeCatchSlide:4200,waterDiveReturn:5750};
const specialHeights={walkCrawlReturn:738,ladderTurn:900,ropeCatchSlide:1080,waterDiveReturn:880};
const specialAssets=["idle-profile-head","torso","arm","leg"];
const specialLadderAssets=["idle-back-head","rungs","ladder-sheet-0","ladder-sheet-1","ladder-sheet-2","ladder-sheet-3","ladder-sheet-4","ladder-sheet-5","ladder-sheet-6","ladder-sheet-7"];
const specialC=transitionClamp,specialE=transitionEase,specialP=transitionP;
function specialLoop(id,frame,first=0,last=tracks[id].length-1){
 const n=last-first+1,k=((frame%n)+n)%n,j=Math.floor(k),q=k-j;
 return transitionMix(transitionClip(id,first+j),transitionClip(id,first+(j+1)%n),q);
}
function specialCrawl(t){
 const idle=transitionRig(transitionClip("jump",0)),brakeStart=375,downStart=944,moveStart=1644,moveEnd=3564,upEnd=4264,walkStart=4464;
 // The V78 contact-aligned brake and first step are reused, not duplicated.
 let x=185+t*transitionV,r,phase;
 if(t<brakeStart){r=transitionRig(transitionClip("walk",12+t/750*24));phase="Chůze";}
 else if(t<downStart){const s=transitionWalk(1603+t-brakeStart);x=s.x-250;r=s.r;phase="Dokončí krok · zastaví";}
 else if(t<moveStart){
  const p=specialC((t-downStart)/700),q=specialE(p);x=389;
  r=transitionMix(idle,transitionClip("crawl",15*q),specialE(specialC(p*4)));phase=p<.48?"Pokrčení kolen · ruce míří k podlaze":"Dlaně a kolena přebírají oporu";
 }else if(t<moveEnd){
  const dt=t-moveStart,frame=dt/960*30;x=389+dt*136/960;
  // The authored diagonal cycle keeps the supporting palm and knee fixed
  // in world space with the 136 px travel per cycle. The swing limbs lift.
  r=specialLoop("crawl",frame,15,44);phase="Plazení · střídá oporu dlaní a kolen";
 }else if(t<upEnd){
  const p=specialC((t-moveEnd)/700),q=specialE(p);x=661;
  r=transitionMix(transitionClip("crawl",15*(1-q)),idle,specialE(specialC((p-.75)*4)));phase=p<.55?"Přenáší váhu zpět na chodidla":"Vstává";
 }else if(t<walkStart){x=661;r=idle;phase="Stabilní postoj";}
 else{const s=transitionWalk(200+t-walkStart);x=s.x-218+661;r=s.r;phase=t<walkStart+653?"Rozchází se":"Navazuje chůzí";}
 return {id:"walkCrawlReturn",x,y:actionY,t,r,phase,floor:680,view:"crawl"};
}
function specialLadder(t){
 // Original rear-view artwork includes a reach, diagonal climb and the
 // final release. Pause with the same exact frame and reverse its motion
 // only after the hold; each painted frame retains its original root.
 let frame,phase;
 if(t<300){frame=0;phase="Postoj u žebříku";}
 else if(t<1875){frame=(t-300)/25;phase=frame<16?"Nástup · uchopí příčky":"Stoupá po příčkách";}
 else if(t<2875){frame=63;phase="Zastaví · drží se žebříku";}
 else if(t<4450){frame=63-(t-2875)/25;phase=frame>16?"Sestup · střídá úchopy":"Došlápne na zem · pouští příčky";}
 else{frame=0;phase="Stojí pod žebříkem";}
 const i=Math.round(frame),rise=climbTravel[i];
 return {id:"ladderTurn",t,frame:i,rise,x:550,y:840-470-rise,phase,floor:840};
}
function specialRope(t){
 const ropeX=710,gripX=ropeX-98.5,floor=991,startY=floor-504,topY=183,slideY=360,origin=285,
 idle=transitionRig(transitionClip("jump",0)),grip=transitionClip("grip",0);
 let x=origin,y=startY,r=idle,phase="Postoj před lanem",holding=false,travel=0;
 if(t<180){}
 else if(t<425){
  r=transitionMix(idle,transitionRig(transitionClip("jump",11*(t-180)/245)),specialE(specialC((t-180)/90)));phase="Pokrčení a odraz";
 }else if(t<1145){
  const p=(t-425)/720,q=specialE(p);x=origin+(gripX-origin)*q;
  y=startY+(topY-startY)*p-600*p*(1-p);
  r=transitionMix(transitionRig(transitionClip("jump",11)),transitionClip("reach",p*59),specialE(specialC(p/.23)));
  phase=p<.5?"Skok k lanu":"Ruce natahuje k lanu";
 }else if(t<1495){
  x=gripX;y=topY;r=specialLoop("grip",(t-1145)/350*6);holding=true;phase="Zachycení · obě ruce drží";
 }else if(t<2945){
  const p=(t-1495)/1450,q=specialE(p);x=gripX;y=topY+(slideY-topY)*q;travel=y-topY;
  const brake=transitionClip("brake",59*p),mix=specialE(specialC(Math.min(p,1-p)/.17));
  r=transitionMix(grip,brake,mix);holding=true;phase=p<.15?"Přenáší váhu na úchop":p<.84?"Sjíždí · ruce kloužou po laně":"Brzdí sevřením lana";
 }else if(t<3195){
  x=gripX;y=slideY;r=grip;holding=true;travel=slideY-topY;phase="Zastaví sjezd";
 }else if(t<3495){
  const p=(t-3195)/300;x=gripX-95*specialE(p);y=slideY+(startY-slideY)*p*p;
  r=transitionClip("dismount",36*p);phase="Pouští lano · seskok";
 }else if(t<3900){
  const p=(t-3495)/405;r=transitionMix(transitionClip("dismount",36+23*p),idle,specialE(specialC((p-.75)*4)));
  x=gripX-95+61-r.track[1][2][0];y=startY;phase=p<.58?"Dopad · kolena tlumí náraz":"Narovnává se";
 }else{x=gripX-95+61-idle.track[1][2][0];r=idle;phase="Obě chodidla na zemi";}
 return {id:"ropeCatchSlide",x,y,t,r,phase,floor,ropeX,holding,travel,view:"grip"};
}
function specialWater(t){
 const surface=260,phaseT=t/1500*60,phaseS=(t-600)/1200*60,tread=specialLoop("tread",phaseT),swim=specialLoop("swim",phaseS);
 const into=specialE(specialC((t-600)/800)),out=specialE(specialC((t-4400)/700)),q=into*(1-out);
 const travel=specialE(specialC((t-600)/4500))*410;
 const d=specialC((t-2600)/1800),depth=250*Math.sin(Math.PI*d)**2,pitch=.46*Math.sin(2*Math.PI*d);
 const r=transitionMix(tread,swim,q);
 // Preserve limb segment lengths through the blend: mixing Cartesian joints
 // alone can collapse an elbow or shin as the two tracks cross.
 if(q>0&&q<1)for(const i of [0,1,2,3]){
  const a=r.track[i],from=tread.track[i],to=swim.track[i];
  for(let j=1;j<=2;j++){
   const len=(1-q)*Math.hypot(from[j][0]-from[j-1][0],from[j][1]-from[j-1][1])+q*Math.hypot(to[j][0]-to[j-1][0],to[j][1]-to[j-1][1]);
   const orig=a[j],next=transitionSegment(a[j-1],a[j],len),dx=next[0]-orig[0],dy=next[1]-orig[1];
   for(let k=j;k<a.length;k++)a[k]=[a[k][0]+dx,a[k][1]+dy];
  }
 }
 // Keep the head above the fixed waterline unless intentionally diving.
 // The pitch pivots at the body's center, not at the top-left of a bitmap.
 const x=255+travel,y=surface-r.head[1]-207+depth+4*Math.sin(t/190);
 return {id:"waterDiveReturn",x,y,t,r,phase:t<600?"Šlape vodu":t<1400?"Tělo přechází do vodorovné polohy":t<2600?"Plave po hladině":t<3500?"Potápí se pod hladinu":t<4400?"Vynořuje se":t<5100?"Zpomaluje · vrací se do svislé polohy":"Šlape vodu",surface,depth,pitch,view:"swim"};
}
function specialState(id,clock){
 const t=((clock%specialTimes[id])+specialTimes[id])%specialTimes[id];
 return id==="walkCrawlReturn"?specialCrawl(t):id==="ladderTurn"?specialLadder(t):id==="ropeCatchSlide"?specialRope(t):specialWater(t);
}
// Use the same original textured body/limb assets and wardrobe. A single
// temporary joint track drives all passes, restored even on exceptions.
// For the rope the actual far arm and leg are behind the strand; the head,
// torso, nearer leg and arm cover it where they should.
function specialRigLayer(c,s,layer){
 const view=s.view,oldTrack=tracks[view],oldHead=jumpHeads[view];
 tracks[view]=[s.r.track];jumpHeads[view]=[s.r.head];
 try{
  const [farArm,farLeg,nearLeg,nearArm,spine]=s.r.track;
  if(layer==="far"){
   shod(c,view,0,()=>interactionLeg(c,farLeg,true),"far");interactionArm(c,farArm,true);
   dress(c,view,0,0,s.t,"far");
  }else{
   shod(c,view,0,()=>{interactionLeg(c,nearLeg,false);interactionTorso(c,spine);},"near");
   const [hx,hy]=s.r.head;c.drawImage(art["idle-profile-head"],hx-163,hy,326,512);
   interactionArm(c,nearArm,false);dress(c,view,0,0,s.t,"near");
   // Wardrobe head restoration may cover the nearer wrist. Restore only
   // the actual nearer arm and its own sleeve, not any copied face pixels.
   c.translate(0,-actionY);toolArmLayer(c,{...s,x:0},3);c.translate(0,actionY);
  }
 }finally{tracks[view]=oldTrack;jumpHeads[view]=oldHead;}
}
const specialCanvas=document.createElement("canvas");
specialCanvas.width=900;specialCanvas.height=730;
function specialAt(c,s,layer){
 const g=specialCanvas.getContext("2d"),ox=400,oy=180;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,900,730);
 g.setTransform(1,0,0,1,ox,oy);specialRigLayer(g,s,layer);
 c.save();c.translate(s.x,s.y);
 if(s.pitch){c.translate(0,280);c.rotate(s.pitch);c.translate(0,-280);}
 c.drawImage(specialCanvas,-ox,-oy);c.restore();
}
function specialGround(c,s){
 c.fillStyle="#a4bd87";c.fillRect(0,s.floor,1100,3);
 c.fillStyle="#a5be9135";for(let x=14;x<1100;x+=88)c.fillRect(x,s.floor+11,31,3);
}
function specialRopeLine(c,s){
 const x=s.ropeX;function line(color,width,dx=0){c.beginPath();c.moveTo(x+dx,22);c.lineTo(x+dx,s.floor-17);c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";c.stroke();}
 line("#553929",21);line("#ae7343",16);line("#e3ab61",10,-2);
 for(let y=27;y<s.floor-17;y+=14){c.strokeStyle="#754128";c.lineWidth=3;c.beginPath();c.moveTo(x-7,y+3);c.lineTo(x+7,y-4);c.stroke();}
 c.fillStyle="#cb8846";c.beginPath();c.arc(x,22,18,0,Math.PI*2);c.fill();
}
function specialWaterWave(c,s,front){
 const h=s.surface+(front?6:-5),paint=front?"#16749842":c.createLinearGradient(0,h,0,880);
 if(!front){paint.addColorStop(0,"#409ba6");paint.addColorStop(1,"#112e43");}
 c.beginPath();for(let x=0;x<=1100;x+=5)c.lineTo(x,h+5*Math.sin(.024*x+s.t/380)+2*Math.sin(.05*x-s.t/280));
 c.strokeStyle=front?"#b7fcf2bb":"#9fe7d2";c.lineWidth=3;c.stroke();c.lineTo(1100,880);c.lineTo(0,880);c.closePath();c.fillStyle=paint;c.fill();
}
function specialPaint(c,id,clock){
 const s=specialState(id,clock);
 if(id==="ladderTurn"){
  c.save();c.translate(550,s.floor);c.drawImage(art.rungs,-177,-536,354,536);
  c.fillStyle="#a4bd87";c.fillRect(-550,0,1100,6);c.fillRect(-550,-464,400,7);c.fillRect(150,-464,400,7);
  c.translate(0,-470-s.rise);sheetBody(c,"ladder",s.frame);c.restore();
 }else if(id==="waterDiveReturn"){
  specialWaterWave(c,s,false);specialAt(c,s,"far");specialAt(c,s,"near");specialWaterWave(c,s,true);
  if(s.depth>12){c.strokeStyle="#d7fffc99";c.lineWidth=2;for(let j=0;j<8;j++){const p=((s.t/850+j*.19)%1),x=s.x+100-35*p+12*Math.sin(j*39),y=s.y+200-100*p;if(y<s.surface+8)continue;c.globalAlpha=Math.sin(p*Math.PI);c.beginPath();c.arc(x,y,3+j%3,0,Math.PI*2);c.stroke();}c.globalAlpha=1;}
 }else{
  specialGround(c,s);specialAt(c,s,"far");if(id==="ropeCatchSlide")specialRopeLine(c,s);specialAt(c,s,"near");
 }
 output.value=s.phase;
}