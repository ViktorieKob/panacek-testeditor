"use strict";
const surfaceModes={ice:"Klouzání po ledě",snow:"Hluboký sníh",moss:"Mech",slime:"Sliz"};
const surfaceInfo={
 ice:"Klouzání ve stoje · přenášení váhy a vyvažování rukama",
 snow:"Vysoký krok · v hlubokém sněhu se část nohy schová",
 moss:"Krátký krok · měkký došlap a stlačení mechu",
 slime:"Přilnutí chodidla · odtržení a protažení slizu"
};
// Three strides per preview. Texture repeats line up across the loop boundary.
const surfaces={
 ice:{period:2160,width:336},snow:{period:1370,width:192},
 moss:{period:1420,width:156},slime:{period:1560,width:184}
};
function surfacePaint(c,id,clock){
 const {period,width}=surfaces[id],cycle=clock/period,p=cycle%1;
 const index=Math.floor(p*60)%60,feet=tracks[id][index].slice(1,3).map(leg=>leg[2]);
 const ice=id==="ice",snow=id==="snow",moss=id==="moss",slime=id==="slime";
 const travel=ice?width*(3*cycle-.24*Math.sin(p*2*Math.PI)):width*cycle;
 const tex=art["ground-"+(slime?"moss":id)];
 const mod=(n,d)=>(n%d+d)%d;
 c.save();c.translate(390,100);
 function dot(x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
 }
 function top(x){
  const u=2*Math.PI*(x+travel)/width;
  if(ice)return 504;
  if(snow)return 407+4*Math.sin(u)+3*Math.cos(3*u);
  if(slime)return 480+3*Math.sin(u*2+2*Math.PI*p)+2*Math.cos(u*3);
  return 490+2*Math.cos(4*u)+feet.reduce((sum,[fx,fy])=>sum+Math.max(0,11-(482-fy))*Math.exp(-((x-fx)**2)/850),0);
 }
 function ground(front){
  c.save();c.beginPath();c.moveTo(-394,620);
  for(let x=-394;x<=394;x+=4)c.lineTo(x,top(x)+(front?0:-6));
  c.lineTo(394,620);c.closePath();c.clip();
  for(let x=-390-mod(travel,width);x<390;x+=width)c.drawImage(tex,x,380,width+.6,240);
  c.fillStyle=slime?"#659b2bce":moss?"#53742591":ice?"#82d6e960":"#ecf7ff6b";c.fillRect(-400,378,800,250);
  if(slime||snow||moss){
   for(let j=0;j<90;j++){
    const x=mod(j*width/18-travel+390,width*5)-390;
    const r=2+3*Math.sin(j*25)**2;
    dot(x,top(x)+r,r,slime?"#c5f96f9c":snow?"#fff":"#95b04d");
   }
  }
  c.restore();
 }
 ground(false);
 if(ice){c.fillStyle="#e4ffff";c.fillRect(-390,500,780,4)}
 c.save();c.beginPath();c.rect(-390,-100-hatExtraTop(),780,605+hatExtraTop());c.clip();sheetBody(c,id,index);c.restore();
 if(!ice)ground(true);
 for(const [fx,fy] of feet){
  const height=482-fy;
  if(slime&&height>15&&height<64){
   const x=fx+6,y=fy+13,w=2+(64-height)*.14;
   c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x,463,x-2*w,487);
   c.lineTo(x+w*2,487);c.quadraticCurveTo(x+2,463,x+w,y);
   c.fillStyle="#9dcc49db";c.fill();dot(x,487,w*1.1,"#b2df61");
  }
  if(snow&&height>56){
   for(let j=0;j<6;j++){
    const age=mod(cycle*6+j*.19,1);
    dot(fx-31-age*45,411-36*Math.sin(Math.PI*age),3*(1-age)+.6,"#effaff");
   }
  }
  if(ice)for(let j=0;j<6;j++){
   const age=mod(cycle*8+j*.17,1);
   dot(fx-29-age*62,501-(j+2)*Math.sin(Math.PI*age),1.9*(1-age),"#d8fcff");
  }
 }
 c.restore();output.value=ice?"Klouzání":(index<30?"Bližší":"Vzdálenější")+" noha v opoře";
}