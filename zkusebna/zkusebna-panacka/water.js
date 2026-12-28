"use strict";
const waterModes={swim:"Plavání",dive:"Potápění",rise:"Vynoření",tread:"Šlapání vody"};
const waterPose=document.createElement("canvas");
waterPose.width=800;waterPose.height=700;
function waterPaint(c,id,clock){
 const p=(clock%verticalDuration(id))/verticalDuration(id),a=p*2*Math.PI;
 const tread=id==="tread",travel=id==="rise"||id==="dive";
 const u=(id==="rise"?1:-1)*.5*Math.cos(a)+.5;
 const depth=travel?u*u*(3-2*u):0;
 const stroke=(travel?6:3)*a,i=Math.floor(p*(travel?360:180))%60;
 const extra=hatExtraTop();
 if(waterPose.height!==700+extra)waterPose.height=700+extra;
 const b=waterPose.getContext("2d");
 b.setTransform(1,0,0,1,400,100+extra);b.clearRect(-400,-100-extra,800,700+extra);
 sheetBody(b,tread?"tread":"swim",i);
 const y=(tread?379:254)+depth*290+6*Math.sin(stroke*2);
 const pitch=travel?(id==="rise"?-.68:.69)*Math.sin(a):0;
 function wave(offset,color,edge){
  c.beginPath();
  for(let x=0;x<=860;x+=5)c.lineTo(x,251+offset+6*Math.sin(.024*x+stroke+offset)+3*Math.sin(.05*x-2*a));
  c.strokeStyle=edge;c.lineWidth=3;c.stroke();c.lineTo(860,820);c.lineTo(0,820);c.closePath();c.fillStyle=color;c.fill();
 }
 const sea=c.createLinearGradient(0,245,0,800);
 sea.addColorStop(0,"#409ba6");sea.addColorStop(1,"#112e43");
 wave(-10,sea,"#9fe7d2");
 c.save();c.translate(tread?425:380,y);c.rotate(pitch);
 c.drawImage(waterPose,-400,-410-extra);c.restore();
 wave(6,"#16749842","#b7fcf2bb");
 c.strokeStyle="#d7fffc99";c.lineWidth=2;
 for(let j=0;j<20;j++){
  const t=(p*3+j*.37)%1,x= (tread?320:230)-t*(tread?8:135)+32*Math.sin(j*39+stroke);
  const h=y+62+Math.sin(j)*32-t*165;
  if(h<265)continue;
  c.globalAlpha=Math.sin(t*Math.PI);c.beginPath();c.arc(x,h,2+j%5,0,Math.PI*2);c.stroke();
 }
 c.globalAlpha=1;
 output.value=(travel?(Math.sin(a)*(id==="rise"?-1:1)>=0?"Ponor · ":"Vynoření · "):"")+(i+1)+" / 60";
}