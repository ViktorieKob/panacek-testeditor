"use strict";
const ropeModes={catchRope:"Zachycení",hang:"Visení",ropeUp:"Šplhání",ropeDown:"Sjezd po laně",swing:"Houpání",release:"Seskok na zem"};
const ropeTimes={catchRope:1900,hang:3200,ropeUp:4800,ropeDown:2060,swing:5400,release:2650};
function ropePaint(c,id,clock){
 const p=clock%ropeTimes[id]/ropeTimes[id],t=p*ropeTimes[id]/1000;
 const turn=2*Math.PI,climb=id==="ropeUp",launch=id==="release",enter=id==="catchRope";
 const phase=p;
 let frame=Math.floor(60*p),track="grip",length=415,theta=.021*Math.sin(p*turn),dx=0,dy=0,rotation=0;
 if(id==="ropeDown"){
  const u=Math.min(1,Math.max(0,(t-.2)/1.44));
  length=288+337*u*u*(3-2*u);
  track="brake";frame=Math.round(59*u);
  theta=.019*Math.sin(turn*u);
 }else if(climb){
  track="ascent";frame=Math.floor(phase*180)%60;
  length=648-2*Math.floor(phase*180);theta=.016*Math.sin(phase*turn*3);
 }else if(id==="swing"){
  theta=(.12+.55*Math.sin(Math.PI*p)**2)*Math.sin(2*turn*p);
  frame=Math.floor(120*p)%60;
 }else if(enter){
  const u=Math.max(0,1-t/.76);
  track="reach";frame=Math.round(59*(1-u));dx=-216*u;dy=173*u*u;
  theta=t<.76?0:.14*Math.sin((t-.76)*4)*Math.exp(-2*(t-.76));
  length+=24*Math.sin(Math.min(Math.PI,Math.max(0,t-.76)*6));
 }else if(launch){
  const flight=Math.max(0,t-.94),omega=2.24,amp=.49;
  theta=-amp*Math.cos(t*omega);
  if(flight>0){
   const angle=-amp*Math.cos(.94*omega),v=amp*omega*Math.sin(.94*omega);
   const vx=length*v*Math.cos(angle),vy=-length*v*Math.sin(angle);
   const ground=890,start=22+length*Math.cos(angle);
   const impact=(Math.sqrt(vy*vy+2080*(ground-272-start))-vy)/1040;
   const air=Math.min(impact,flight),u=air/impact,age=Math.max(0,flight-impact);
   track="dismount";
   frame=age===0?Math.round(36*u):36+Math.min(23,Math.round(age*45));
   // Hold the first planted foot still while the knee absorbs the landing.
   const advance=age>0?61-tracks.dismount[frame][1][2][0]:0;
   dx=length*(Math.sin(angle)-Math.sin(theta))+air*vx+advance;
   dy=length*(Math.cos(angle)-Math.cos(theta))+air*(vy+520*air);
   rotation=theta-angle*(1-u*u*(3-2*u));
  }else frame=Math.floor(t/.94*60)%60;
 }
 const pivot=launch?484:540;
 // Composite the strand in world coordinates between the two painted layers.
 const extra=hatExtraTop();
 if(waterPose.height!==700+extra)waterPose.height=700+extra;
 const b=waterPose.getContext("2d");
 function layer(far){
  b.setTransform(1,0,0,1,400,100+extra);b.clearRect(-400,-100-extra,800,700+extra);
  if(far){
   const img=art[track+"-sheet-"+Math.floor(frame/15)];
   shod(b,track,frame,()=>b.drawImage(img,frame%5*420,1176+Math.floor(frame%15/5)*392,420,392,-210,120,420,392),"far");
   dress(b,track,frame,0,0,"far");
  }else sheetBody(b,track,frame,"near");
  c.save();c.translate(pivot+length*Math.sin(theta)+dx,22+length*Math.cos(theta)+dy);
  c.rotate(rotation-theta);c.drawImage(waterPose,-494,-332-extra);c.restore();
 }
 const holding=!(launch&&t>1.12)&&!(enter&&t<.67);
 if(holding)layer(true);
 c.save();c.translate(pivot,22);c.rotate(-theta);
 const point=y=>{
  const z=Math.max(0,y-length-201)/320;
  return [z*z*(36*Math.sin(6*t-4*z)-theta*174),y];
 };
 const pts=[];
 for(let y=0;y<=868;y+=14)pts.push(point(y));
 c.lineCap=c.lineJoin="round";
 function line(points,color,width){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.lineWidth=width;c.strokeStyle=color;c.stroke();
 }
 line(pts,"#553929",21);line(pts,"#ae7343",16);line(pts.map(([x,y])=>[x-2,y]),"#e3ab61",10);
 for(const [x,y] of pts){
  line([[x-7,y+3],[x+7,y-4]],"#754128",3);
  line([[x-5,y+6],[x+4,y+1]],"#ffe4a0",3);
 }
 c.fillStyle="#cb8846";c.beginPath();c.arc(0,0,18,0,turn);c.fill();
 c.restore();
 if(launch){
  c.fillStyle="#a5be9155";c.fillRect(0,890,1040,4);
  c.fillStyle="#0a1a1655";c.beginPath();c.ellipse(pivot+length*Math.sin(theta)+dx-94,890,89,10,0,0,turn);c.fill();
 }
 if(!holding)layer(true);
 layer(false);
 output.value=(frame+1)+" / 60";
}