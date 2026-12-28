"use strict";
// Isolated visual studies: these timelines never change the game's health or physics.
// All articulated poses and clothes come from the already approved puppet atlases.
const deathModes={deathEnemy:"Zásah nepřítelem",deathFall:"Smrt pádem",deathFire:"Uhoření",deathWater:"Utonutí",deathCrush:"Rozmáčknutí balvanem",deathTrap:"Podlahové bodáky",deathVine:"Trnová liána",deathLaser:"Zásah laserem",deathElectric:"Elektrický výboj",respawn:"Obnovení postavy"};
const deathSequences={
 deathEnemy:{duration:3500,ground:700,steps:[
  [0,350,"crawl",0,0,0,0,0,0,0,1,false,"Před zásahem"],
  [350,540,"fall",43,33,0,-.52,0,-48,42,1,false,"Tvrdá rána a odhození"],
  [540,860,"fall",33,43,-.52,-1.47,-48,-112,82,1,false,"Pád dozadu"],
  [860,1080,"crawl",0,0,-1.47,-Math.PI/2,-112,-120,0,1,true,"Dopad na záda"],
  [1080,3500,"crawl",0,0,-Math.PI/2,-Math.PI/2,-120,-120,0,1,true,"Bezvládně leží na zádech"]
 ]},
 deathFall:{duration:3500,ground:845,steps:[
  [0,730,"fall",7,43,0,1.51,-24,24,0,1,false,"Nekontrolovaný pád hlavou dopředu"],
  [730,805,"crawl",0,0,1.51,Math.PI/2,24,35,0,1,true,"Hlava narazí na zem"],
  [805,970,"crawl",0,0,Math.PI/2,Math.PI/2,35,42,0,1,true,"Hlava se krátce odrazí"],
  [970,1100,"crawl",0,0,Math.PI/2,Math.PI/2,42,42,0,1,true,"Hlava klesne zpět"],
  [1100,3500,"crawl",0,0,Math.PI/2,Math.PI/2,42,42,0,1,true,"Bezvládně leží na břiše"]
 ]},
 deathFire:{duration:4800,ground:700,steps:[
  [0,340,"crawl",0,0,0,0,0,0,0,1,false,"Plameny šlehají od země"],
  [340,880,"jump",1,12,-.05,-.10,0,-25,18,1,false,"Panika · plameny zachvacují oděv"],
  [880,1420,"jump",12,1,-.10,.12,-25,20,12,1,false,"Plameny zachvacují celé tělo"],
  [1420,1920,"crawl",1,5,.12,.02,20,0,0,1,true,"Tělo černá a ztrácí síly"],
  [1920,2650,"crawl",5,5,.02,.02,0,0,0,1,true,"Zuhelnatění a rozpad na popel"],
  [2650,4800,"crawl",5,5,.02,.02,0,0,0,0,true,"Zůstává hromádka popela"]
 ]},
 deathWater:{duration:3900,ground:null,steps:[
  [0,1050,"tread",0,46,0,.02,0,12,0,1,false,"Bojuje o hladinu"],
  [1050,2120,"tread",46,59,.02,.22,12,26,0,1,false,"Ztrácí síly"],
  [2120,2720,"tread",59,59,.22,.38,26,32,0,1,true,"Klesá pod hladinu"],
  [2720,3900,"tread",59,59,.38,.38,32,32,0,0,true,"Pod hladinou"]
 ]},
 deathCrush:{duration:3600,ground:700,steps:[
  [0,480,"crawl",0,0,0,0,0,0,0,1,false,"Balvan padá shora"],
  [480,760,"crawl",0,0,0,0,0,0,0,1,false,"Balvan se blíží k hlavě"],
  [760,930,"crawl",0,0,0,0,0,0,0,1,true,"Rozmáčknutí celého těla"],
  [930,1500,"crawl",0,0,0,0,0,0,0,1,true,"Balvan přitlačí postavu k zemi"],
  [1500,2300,"crawl",0,0,0,0,0,0,0,1,true,"Balvan se odvalí"],
  [2300,3600,"crawl",0,0,0,0,0,0,0,1,true,"Zůstává zploštělá postava"]
 ]},
 deathTrap:{duration:3500,ground:700,steps:[
  [0,480,"crawl",0,0,0,0,0,0,0,1,false,"Skryté hroty pod nohama"],
  [480,675,"jump",1,7,0,-.17,0,0,0,1,false,"Hroty prudce vyjedou"],
  [675,1040,"crawl",6,15,-.17,-.04,0,8,0,1,true,"Trhnutí a svěšení těla na hrotech"],
  [1040,3500,"crawl",15,15,-.04,-.04,8,8,0,1,true,"Postava zůstává na hrotech"]
 ]},
 deathVine:{duration:3900,ground:700,steps:[
  [0,360,"crawl",0,0,0,0,0,0,0,1,false,"Přichází k ostnité liáně"],
  [360,820,"jump",1,7,0,-.14,0,-12,25,1,false,"Liána zachytí nohy"],
  [820,1450,"crawl",1,5,-.14,.11,-12,6,0,1,false,"Trnité výhonky se ovinou kolem těla"],
  [1450,2060,"crawl",5,8,.11,.21,6,16,0,1,true,"Postava ztrácí síly"],
  [2060,3900,"crawl",8,8,.21,.21,16,16,0,1,true,"Bezvládně uvázne v trní"]
 ]},
 deathLaser:{duration:3500,ground:700,steps:[
  [0,340,"crawl",0,0,0,0,0,0,0,1,false,"Paprsek se vysouvá"],
  [340,590,"crawl",0,0,0,-.09,0,-6,9,1,false,"Přímý zásah laserem"],
  [590,1080,"crawl",0,0,-.09,-.09,-6,-6,0,1,true,"Horký pruh a rozpad na světelné jiskry"],
  [1080,1550,"crawl",0,0,-.09,-.09,-6,-6,0,1,true,"Silueta se rozpadá"],
  [1550,3500,"crawl",0,0,0,0,-6,-6,0,0,true,"Paprsek pohasne · zůstává žhnoucí stopa"]
 ]},
 deathElectric:{duration:3700,ground:700,steps:[
  [0,330,"crawl",0,0,0,0,0,0,0,1,false,"Před výbojem"],
  [330,1380,"crawl",0,0,0,0,0,0,0,1,false,"Křeč · opakované elektrické výboje"],
  [1380,1620,"jump",3,3,0,-.10,0,0,30,1,true,"Závěrečný výboj"],
  [1620,3700,"crawl",0,0,0,0,0,0,0,0,true,"Po záblesku zůstává ožehnutá stopa"]
 ]},
 respawn:{duration:2800,ground:700,steps:[
  [0,400,"crawl",0,0,0,0,0,0,0,0,false,"Světelné částice se shromažďují"],
  [400,1300,"crawl",0,0,0,0,0,0,0,1,false,"Postava se skládá ze světla"],
  [1300,1600,"crawl",0,0,0,0,0,0,0,1,false,"Znovu získává rovnováhu"],
  [1600,2800,"crawl",0,0,0,0,0,0,0,1,false,"Připraven pokračovat"]
 ]}
};
const deathDuration=id=>deathSequences[id].duration;
const deathClamp=n=>Math.max(0,Math.min(1,n));
const deathEase=n=>n*n*(3-2*n);
const deathRamp=(t,a,b)=>deathEase(deathClamp((t-a)/(b-a)));
const deathHash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
function deathState(id,clock){
 const seq=deathSequences[id],t=((clock%seq.duration)+seq.duration)%seq.duration;
 const step=seq.steps.find(s=>t>=s[0]&&t<s[1])||seq.steps.at(-1);
 const [start,end,pose,from,to,angle0,angle1,x0,x1,bounce,opacity,closed,phase]=step;
 const f=deathClamp((t-start)/(end-start)),q=deathEase(f);
 let lift=bounce*Math.sin(Math.PI*f),alpha=opacity,sx=1,sy=1,angle=angle0+(angle1-angle0)*q,shift=x0+(x1-x0)*q,burn=0,dissolve=0,shock=0,assemble=1,settle=0,headBounce=0,laser=0;
 if(id==="deathEnemy"){
  if(t>=350&&t<540){sx=1+.09*Math.sin(f*Math.PI);sy=1-.08*Math.sin(f*Math.PI)}
  settle=deathRamp(t,640,1080);
  if(t>=860&&t<1080)headBounce=14*Math.sin(Math.PI*f);
 }
 if(id==="deathFall"){
  if(t<730)lift=260*(1-(t/730)**2);
  settle=deathRamp(t,535,805);
  // A small isolated, damped head bounce AFTER the first contact.
  if(t>=805&&t<1100){const u=(t-805)/295;headBounce=32*Math.sin(Math.PI*u)*(1-.24*u)}
 }
 if(id==="deathVine"&&t>=360&&t<1450){const power=1-deathRamp(t,1060,1450);angle+=.06*Math.sin((t-360)*.031)*power;shift+=5*Math.sin((t-360)*.029)*power}
 if(id==="deathLaser"){
  laser=deathRamp(t,250,450)*(1-deathRamp(t,1050,1530));
  dissolve=deathRamp(t,590,1550);
  if(t>1160)alpha=1-deathRamp(t,1160,1550);
 }
 if(id==="deathWater"&&start===2720)alpha=1-q;
 if(id==="deathFire"){
  burn=deathRamp(t,750,1860);dissolve=deathRamp(t,1830,2630);
  if(t>=1420){const sag=deathRamp(t,1420,2350);sy=1-.22*sag;sx=1+.10*sag}
  if(t>=2400)alpha=1-deathRamp(t,2400,2650);
 }
 if(id==="deathCrush"){
  const press=deathRamp(t,760,930);
  sx=1+.36*press;sy=1-.88*press;
 }
 if(id==="deathTrap"){
  lift=156*deathRamp(t,480,675)-8*deathRamp(t,675,1040);
  if(t>=480&&t<675){sx=1-.11*Math.sin(Math.PI*f);sy=1+.10*Math.sin(Math.PI*f)}
 }
 if(id==="deathElectric"&&t>=330&&t<1620){
  const u=(t-330)/105;shock=.55+.45*Math.sin(u*2.7)**2;
  shift=8*Math.sin(u*5.2);angle=.025*Math.sin(u*3.1);sy=1+.045*Math.sin(u*4);sx=1-.035*Math.sin(u*4);
  if(t>1460)alpha=1-deathRamp(t,1460,1620);
 }
 if(id==="respawn"){assemble=deathRamp(t,400,1300);if(t>=1300&&t<1600){const b=Math.sin(Math.PI*f);sx=1+.05*b;sy=1-.05*b}}
 return {id,t,pose,frame:Math.round(from+(to-from)*f),angle,shift,lift,alpha,closed,phase,ground:seq.ground,sx,sy,burn,dissolve,shock,assemble,settle,headBounce,laser};
}
const deathActor=document.createElement("canvas");
const deathEyePatches=new WeakMap();
let deathActorKey="",deathProfile=null;
// An eye closure uses skin from the same painted head (not a flat skin dot),
// feathered into the original eye region. The original sprite is unmodified.
function deathEyePatch(img){
 let patch=deathEyePatches.get(img);
 if(patch)return patch;
 patch=document.createElement("canvas");patch.width=90;patch.height=90;
 const c=patch.getContext("2d"),scale=img.width/326;
 c.drawImage(img,222*scale,112*scale,30*scale,30*scale,0,0,90,90);
 c.globalCompositeOperation="destination-in";
 const mask=c.createRadialGradient(45,45,30,45,45,45);
 mask.addColorStop(0,"#000");mask.addColorStop(1,"#0000");
 c.fillStyle=mask;c.fillRect(0,0,90,90);c.globalCompositeOperation="source-over";
 deathEyePatches.set(img,patch);return patch;
}
const deathClosedHeads=new WeakMap();
function deathClosedHead(head){
 let variant=deathClosedHeads.get(head);if(variant)return variant;
 variant=document.createElement("canvas");variant.width=head.width;variant.height=head.height;
 const g=variant.getContext("2d");g.drawImage(head,0,0);
 const scale=head.width/326;g.scale(scale,scale);
 g.drawImage(deathEyePatch(head),248,114,30,30);
 g.save();g.translate(263,129);
 g.beginPath();g.moveTo(-6,-.6);g.quadraticCurveTo(0,5,6,-.6);
 g.strokeStyle="#65371f";g.lineWidth=2.8;g.lineCap="round";g.stroke();g.restore();
 deathClosedHeads.set(head,variant);return variant;
}
function deathOutfitKey(s){
 // Re-render when selection, colors, pattern or lazily loaded garment changes.
 // A single cached pose avoids per-frame canvas reads while holding still.
 const clothing=[...worn].map(part=>{
  const item=fitted[part],id=item.id;
  return [part,id,colorsFor(id),(part==="shirt"||part==="pants")?shirtDecoration(id):null,
   !!sourceFor(item.atlas),!!sourceFor(item.sideAtlas)];
 });
 return JSON.stringify([generation,s.pose,s.frame,s.closed,clothing,hatExtraTop()]);
}
function deathRenderActor(s){
 const key=deathOutfitKey(s);
 if(key===deathActorKey&&deathProfile)return deathProfile;
 const pad=hatExtraTop(),ox=380,oy=170+pad;
 deathActor.width=760;deathActor.height=780+pad;
 const c=deathActor.getContext("2d",{willReadFrequently:true});
 c.setTransform(1,0,0,1,ox,oy);
 const i=s.frame,h=392;
 shod(c,s.pose,i,()=>c.drawImage(art[s.pose+"-sheet-"+Math.floor(i/15)],i%5*420,Math.floor(i%15/5)*h,420,h,-210,120,420,h));
 const [dx,dy]=jumpHeads[s.pose][i],head=art["idle-profile-head"];
 // The existing wardrobe restores the head before its hat. Supply the
 // closed-eye variant only for this synchronous dress pass, then restore
 // the original asset even if rendering fails. Hats retain occlusion.
 if(s.closed)art["idle-profile-head"]=deathClosedHead(head);
 try{
  c.drawImage(art["idle-profile-head"],dx-163,dy,326,512);
  dress(c,s.pose,i,0,0);
 }finally{art["idle-profile-head"]=head}
 // Ground support uses the dressed silhouette, not approximate feet. Sample
 // the first and last opaque point of each row of this exact composited pose.
 const {width:w,height:h2}=deathActor,bits=c.getImageData(0,0,w,h2).data,contour=[],seeds=[];
 for(let y=0;y<h2;y++){
  let first=-1,last=-1;
  for(let x=0;x<w;x++)if(bits[(y*w+x)*4+3]>112){first=x;break}
  if(first<0)continue;
  for(let x=w-1;x>=first;x--)if(bits[(y*w+x)*4+3]>112){last=x;break}
  contour.push([first-ox,y-oy],[last-ox,y-oy]);
  if(y%15===0)for(let x=first;x<=last;x+=15)if(bits[(y*w+x)*4+3]>160){
   const rnd=deathHash(x*179+y);seeds.push({x,y,r:9+rnd*7,rank:.30*y/h2+.70*rnd});
  }
 }
 if(!contour.length)throw Error("Prázdná póza úmrtí");
 const [ax,ay]=tracks[s.pose][i][4][2];
 deathProfile={ox,oy,contour,seeds,ax,ay,headX:dx,headY:dy};
 deathActorKey=key;return deathProfile;
}
// Two-part articulation for true relaxed end poses. Render the original
// wardrobe normally into body and head+hat layers, keeping both original
// sources and shared motion tracks untouched. Each layer has its own support.
const deathRestBody=document.createElement("canvas"),deathRestHead=document.createElement("canvas"),deathBlankHead=document.createElement("canvas"),deathRestCap=document.createElement("canvas");
let deathRestKey="",deathRestCache=null;
function deathLayerContour(canvas,ox,oy){
 const {width:w,height:h}=canvas,bits=canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data,contour=[];
 for(let y=0;y<h;y++){
  let first=-1,last=-1;for(let x=0;x<w;x++)if(bits[(y*w+x)*4+3]>112){first=x;break}
  if(first<0)continue;for(let x=w-1;x>=first;x--)if(bits[(y*w+x)*4+3]>112){last=x;break}
  contour.push([first-ox,y-oy],[last-ox,y-oy]);
 }return contour;
}
// Dedicated lying leg pose: a side-on standing stance would stack the feet
// vertically when rotated. The relaxed legs instead share a support plane
// and are staggered along the body's longitudinal axis.
const deathRestProbe=document.createElement("canvas");
let deathLegKey="",deathLegPlan=null;
function deathLyingTracks(original,ankles){
 const next=original.map(chain=>chain.map(pt=>pt.slice()));
 for(let n=1;n<=2;n++){
  const leg=next[n],x=ankles[n-1],y=n===1?482:449;
  leg[1]=[x,(leg[0][1]+y)/2];leg[2]=[x,y];leg[3]=[x+24,y+6];
 }
 return next;
}
function deathRestSkinLeg(c,leg,far,source,foot=true){
 const [hip,knee,ankle,toe]=leg;
 // Reuse a painted skin sample from the real upright atlas. Clip it to
 // continuous, tapered anatomy; the old standing feet are never copied.
 c.save();c.beginPath();
 const outline=(a,b,r1,r2)=>{
  const d=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/d,uy=(b[1]-a[1])/d;
  c.moveTo(a[0]-uy*r1,a[1]+ux*r1);c.lineTo(a[0]+uy*r1,a[1]-ux*r1);
  c.lineTo(b[0]+uy*r2,b[1]-ux*r2);c.lineTo(b[0]-uy*r2,b[1]+ux*r2);c.closePath();
  c.moveTo(a[0]+r1,a[1]);c.arc(...a,r1,0,Math.PI*2);c.moveTo(b[0]+r2,b[1]);c.arc(...b,r2,0,Math.PI*2);
 };
 outline(hip,knee,28,26);outline(knee,ankle,26,20);
 if(foot){
  c.moveTo(ankle[0]+20,ankle[1]);c.arc(...ankle,20,0,Math.PI*2);
  c.moveTo(toe[0]+19,toe[1]);c.arc(...toe,19,0,Math.PI*2);
  c.rect(ankle[0],ankle[1]-15,toe[0]-ankle[0],33);
 }
 c.clip();c.fillStyle="#f1b571";c.fillRect(-220,260,440,280);
 c.drawImage(source,187,257,17,51,-100,280,200,260);
 const shade=c.createLinearGradient(ankle[0]-28,0,ankle[0]+28,0);
 shade.addColorStop(0,far?"#a0542466":"#a0542438");shade.addColorStop(.55,far?"#ae682d28":"#ffffff12");shade.addColorStop(1,"#a054242c");
 c.fillStyle=shade;c.fillRect(-220,260,440,280);c.restore();
}
function deathRestUpper(c,source){
 c.save();c.beginPath();c.rect(-210,120,420,244);
 for(const [x,y] of [[-19,369],[44,355]]){c.moveTo(x+21,y);c.ellipse(x,y,21,21,0,0,Math.PI*2)}
 c.clip();c.drawImage(source,0,0,420,392,-210,120,420,392);c.restore();
}
function deathRestSupport(contour,sign){return Math.max(...contour.map(([x])=>sign*x))}
function deathLyingPlan(s,ox,oy,original,parts){
 const sign=s.id==="deathEnemy"?-1:1,source=art["crawl-sheet-0"],key=deathOutfitKey(s)+":"+sign;
 if(deathLegKey===key&&deathLegPlan)return deathLegPlan;
 const g=deathRestProbe.getContext("2d",{willReadFrequently:true});
 deathRestProbe.width=deathRestBody.width;deathRestProbe.height=deathRestBody.height;
 function reset(){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,deathRestProbe.width,deathRestProbe.height);g.setTransform(1,0,0,1,ox,oy)}
 function setParts(p){worn.clear();p.forEach(x=>worn.add(x))}
 // The exact clothed trunk, including scarf and arms, defines the plane.
 setParts(parts.filter(x=>!["cap","pants","boots"].includes(x)));reset();deathRestUpper(g,source);dress(g,"crawl",0,0,0);
 const target=deathRestSupport(deathLayerContour(deathRestProbe,ox,oy).filter(([,y])=>y<=390),sign);
 const ankles=[0,0],boots=parts.includes("boots");
 function probe(n){
  reset();const leg=tracks.crawl[0][n];
  if(!boots||fitted.boots.open)deathRestSkinLeg(g,leg,n===1,source);
  if(boots){setParts(["boots"]);dress(g,"crawl",0,0,0,n===1?"far":"near")}
  const contour=deathLayerContour(deathRestProbe,ox,oy);
  return deathRestSupport(contour.filter(([,y])=>y>=leg[2][1]-27),sign);
 }
 // Measure the real silhouette of each shoe (also bare feet/open shoes).
 // Translate the target ankle and knee together with its clothing.
 try{
  for(let pass=0;pass<3;pass++){
   tracks.crawl[0]=deathLyingTracks(original,ankles);
   for(let n=1;n<=2;n++)ankles[n-1]+=sign*(target-probe(n));
  }
  tracks.crawl[0]=deathLyingTracks(original,ankles);
  const contacts=[probe(1),probe(2)];
  deathLegPlan={track:tracks.crawl[0],target,contacts,ankles};deathLegKey=key;
  return deathLegPlan;
 }finally{tracks.crawl[0]=original;setParts(parts.filter(x=>x!=="cap"))}
}
// Only the projecting visor bends. The painted crown, face and shared pose
// keep their original pixels. A monotonic weighted strip deformation keeps
// the seam fixed and progressively curls the free end away from the ground.
function deathVisorBend(s){
 if(s.id!=="deathFall")return 0;
 const contact=deathRamp(s.t,730,805),rebound=Math.min(1,s.headBounce/28);
 return contact*(1-.80*rebound);
}
function deathVisorColumn(x,root,bend){
 const u=Math.max(0,x-root),w=deathClamp(u/82);
 const dx=bend*(u-82*Math.log1p(5*u/82)/5);
 return [x-dx,-bend*61*w*w];
}
function deathDrawRestCap(c,source,ox,hx,bend){
 const root=Math.round(ox+hx+108),end=Math.ceil(ox+hx+194);
 c.drawImage(source,0,0,root,source.height,0,0,root,source.height);
 for(let x=root;x<end;x++){
  const [a,y]=deathVisorColumn(x,root,bend),[b]=deathVisorColumn(x+1,root,bend);
  c.drawImage(source,x,0,1,source.height,a,y,b-a+.18,source.height);
 }
}
function deathRestLayers(s){
 const lying=s.pose==="crawl"&&s.frame===0&&s.settle>0;
 const mix=lying?Math.round(s.settle*8)/8:0,visor=worn.has("cap")&&fitted.cap.id==="cap-classic"?Math.round(deathVisorBend(s)*12)/12:0,key=deathOutfitKey(s)+(lying?":"+s.id+":"+mix:"")+":"+visor;if(key===deathRestKey&&deathRestCache)return deathRestCache;
 const pad=hatExtraTop(),ox=380,oy=170+pad,i=s.frame,pose=s.pose,original=art["idle-profile-head"],parts=[...worn];
 const [hx,hy]=jumpHeads[pose][i];
 for(const canvas of [deathRestBody,deathRestHead]){canvas.width=760;canvas.height=780+pad}
 const body=deathRestBody.getContext("2d",{willReadFrequently:true}),head=deathRestHead.getContext("2d",{willReadFrequently:true});
 body.setTransform(1,0,0,1,ox,oy);head.setTransform(1,0,0,1,ox,oy);
 const selectedHead=s.closed?deathClosedHead(original):original;let skin,legPlan;const originalTrack=tracks[pose][i];
 deathBlankHead.width=original.width;deathBlankHead.height=original.height;
 try{
  // Restrict only this synchronous dress operation, then restore exact order.
  worn.delete("cap");art["idle-profile-head"]=deathBlankHead;
  if(lying&&mix>0){
   legPlan=deathLyingPlan(s,ox,oy,originalTrack,parts);
   const target=legPlan.track;
   tracks[pose][i]=originalTrack.map((chain,n)=>chain.map((pt,j)=>pt.map((v,k)=>v+(target[n][j][k]-v)*mix)));
   const source=art["crawl-sheet-0"];
   shod(body,pose,i,()=>{
    deathRestSkinLeg(body,tracks[pose][i][1],true,source);
    deathRestSkinLeg(body,tracks[pose][i][2],false,source);
    deathRestUpper(body,source);
   });
  }else shod(body,pose,i,()=>body.drawImage(art[pose+"-sheet-"+Math.floor(i/15)],i%5*420,Math.floor(i%15/5)*392,420,392,-210,120,420,392));
  dress(body,pose,i,0,0);
  tracks[pose][i]=originalTrack;
  worn.clear();if(parts.includes("cap"))worn.add("cap");
  art["idle-profile-head"]=selectedHead;
  head.drawImage(selectedHead,hx-163,hy,326,512);
  skin=deathLayerContour(deathRestHead,ox,oy);
  if(visor>0&&parts.includes("cap")){
   deathRestCap.width=deathRestHead.width;deathRestCap.height=deathRestHead.height;
   const cap=deathRestCap.getContext("2d");cap.setTransform(1,0,0,1,ox,oy);
   dress(cap,pose,i,0,0);
   head.save();head.setTransform(1,0,0,1,0,0);
   deathDrawRestCap(head,deathRestCap,ox,hx,visor);head.restore();
  }else dress(head,pose,i,0,0);
 }finally{tracks[pose][i]=originalTrack;worn.clear();parts.forEach(part=>worn.add(part));art["idle-profile-head"]=original}
 const torso=deathLayerContour(deathRestBody,ox,oy),skull=deathLayerContour(deathRestHead,ox,oy);
 deathRestCache={ox,oy,torso,skull,skin,hx,hy,legPlan,lying:lying&&mix===1};deathRestKey=key;return deathRestCache;
}
function deathRestGeometry(p,s,center=450){
 const sx=s.sx,sy=s.sy,ax=p.hx??0,ay=(p.hy??0)+235;
 function bounds(contour,angle){
  const cs=Math.cos(angle),sn=Math.sin(angle);let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,trunk=-Infinity,feet=-Infinity;
  for(const [x,y] of contour){
   const u=cs*(x-ax)*sx-sn*(y-ay)*sy,v=sn*(x-ax)*sx+cs*(y-ay)*sy;
   left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);
   if(y>=235&&y<=344)trunk=Math.max(trunk,v);
   if(y>=367)feet=Math.max(feet,v);
  }
  return {left,right,top,bottom,trunk,feet};
 }
 // In the terminal pose, bring both the relaxed trunk and the shoes down.
 // A small tilt around the shared neck anchor is solved from the true opaque
 // contour of the current outfit, rather than a fixed rotation or foot pivot.
 const sign=s.id==="deathEnemy"?-1:1,nominal=sign*Math.PI/2;
 let bodyRest=nominal,headRest=nominal;
 const angleKey=sign+":"+sx+":"+sy,saved=p.restAngles?.[angleKey];
 if(s.settle>0&&saved){[bodyRest,headRest]=saved}
 else if(s.settle>0){
  let best=Infinity;
  for(let i=0;!p.lying&&i<=26;i++){const angle=nominal-.18+i*.36/26,bb=bounds(p.torso,angle);
   const cost=Math.abs(bb.trunk-bb.feet)+Math.abs(angle-nominal)*8;
   if(cost<best){best=cost;bodyRest=angle}
  }
  // With a visor or tall hat, choose a gentle cheek/back-of-head angle
  // so its furthest brim is not the only point supporting the head.
  if(p.skin?.length){
   best=Infinity;
   for(let i=0;i<=32;i++){const angle=nominal-.48+i*.96/32,h=bounds(p.skull,angle),skin=bounds(p.skin,angle);
    const cost=Math.max(0,h.bottom-skin.bottom)+Math.abs(angle-nominal)*18;
    if(cost<best){best=cost;headRest=angle}
   }
  }
  (p.restAngles??={})[angleKey]=[bodyRest,headRest];
 }
 const bodyAngle=s.angle+(bodyRest-s.angle)*s.settle,headAngle=s.angle+(headRest-s.angle)*s.settle;
 const b=bounds(p.torso,bodyAngle),h=bounds(p.skull,headAngle),left=Math.min(b.left,h.left),right=Math.max(b.right,h.right),support=Math.max(b.bottom,h.bottom);
 const x=Math.max(14-left,Math.min(886-right,center+s.shift-(left+right)/2));
 const base=s.ground-support-s.lift,headSettle=s.id==="deathFall"?Math.max(s.settle,deathRamp(s.t,535,730)):s.settle;
 const bodyY=base+(support-b.bottom)*s.settle,headY=base+(support-h.bottom)*headSettle-s.headBounce;
 return {x,bodyY,headY,bodyAngle,headAngle,ax,ay,sx,sy,left:x+left,right:x+right,top:Math.min(bodyY+b.top,headY+h.top),bottom:Math.max(bodyY+b.bottom,headY+h.bottom),headBottom:headY+h.bottom,bodyBottom:bodyY+b.bottom,headX:x+(h.left+h.right)/2,trunkGap:b.bottom-b.trunk,headSkinGap:p.skin?h.bottom-bounds(p.skin,headAngle).bottom:0};
}
function deathRestPaint(c,s){
 const p=deathRestLayers(s),m=deathRestGeometry(p,s),ground=s.ground;
 c.fillStyle="#839c75";c.fillRect(0,ground,900,3);
 deathShadow(c,(m.left+m.right)/2,ground,s.lift,1,s.settle>.35);
 if(s.id==="deathFall"&&s.t>=730)deathFracture(c,m.headX,ground,deathRamp(s.t,730,970));
 for(const [canvas,y,angle] of [[deathRestBody,m.bodyY,m.bodyAngle],[deathRestHead,m.headY,m.headAngle]]){
  c.save();c.translate(m.x,y);c.rotate(angle);c.scale(m.sx,m.sy);c.drawImage(canvas,-p.ox-m.ax,-p.oy-m.ay);c.restore();
 }
 if(s.id==="deathFall"){
  deathBurst(c,m.headX,ground-14,(s.t-730)/210,"#f7d8a1");
  deathDust(c,m.headX,ground,(s.t-730)/480);
 }else{
  deathBurst(c,515,ground-260,(s.t-350)/290,"#f7dda4");
  deathBlood(c,462,ground-260,ground,s.t,350,-1,7);
  deathDust(c,(m.left+m.right)/2,ground,(s.t-860)/460);
 }
 output.value=s.phase;
}
function deathRestAngle(p,s){
 if(s.id==="deathTrap"||s.id==="deathCrush"||s.id==="deathFire"||s.id==="deathElectric")return s.angle;
 const crawl=s.pose==="crawl"&&s.frame>=10,slide=s.pose==="slide"&&s.frame>=11;
 if(!crawl&&!slide)return s.angle;
 const blend=deathEase(deathClamp(crawl?(s.frame-10)/5:(s.frame-11)/6));
 if(!blend)return s.angle;
 if(Number.isFinite(p.restAngle))return s.angle+(p.restAngle-s.angle)*blend;
 let left=Infinity,right=-Infinity;
 for(const [x] of p.contour){left=Math.min(left,x);right=Math.max(right,x)}
 const split=(left+right)/2;
 // Balance the head-side and leg-side contacts as the body settles,
 // rather than balancing it unnaturally on its head alone.
 function delta(a){const sn=Math.sin(a),cs=Math.cos(a);let l=-Infinity,r=-Infinity;
  for(const [x,y] of p.contour){const v=sn*x+cs*y;if(x<split)l=Math.max(l,v);else r=Math.max(r,v)}
  return r-l;
 }
 let lo=-.34,hi=.34;
 for(let j=0;j<15;j++){const mid=(lo+hi)/2;if(delta(mid)>0)hi=mid;else lo=mid}
 p.restAngle=(lo+hi)/2;return s.angle+(p.restAngle-s.angle)*blend;
}
function deathGroundTransform(profile,s,center){
 const angle=deathRestAngle(profile,s),sin=Math.sin(angle),cos=Math.cos(angle),sx=s.sx??1,sy=s.sy??1;
 let left=Infinity,right=-Infinity,support=-Infinity,top=Infinity;
 for(const [x,y] of profile.contour){
  const u=cos*x*sx-sin*y*sy,v=sin*x*sx+cos*y*sy;
  left=Math.min(left,u);right=Math.max(right,u);support=Math.max(support,v);top=Math.min(top,v);
 }
 const pivot=.25*(cos*profile.ax*sx-sin*profile.ay*sy)+.75*(left+right)/2;
 const x=Math.max(14-left,Math.min(886-right,center+s.shift-pivot)),y=s.ground-support-s.lift;
 return {x,y,angle,sx,sy,left:x+left,right:x+right,top:y+top,bottom:y+support};
}
function deathShadow(c,x,ground,lift,alpha,flat){
 c.save();c.globalAlpha=alpha*Math.max(.13,.35-lift/1000);
 c.fillStyle="#101d15";c.beginPath();c.ellipse(x,ground,flat?150:73,8,0,0,Math.PI*2);c.fill();c.restore();
}
function deathBurst(c,x,y,u,color){
 if(u<=0||u>=1)return;
 c.save();c.strokeStyle=color;c.lineCap="round";c.globalAlpha=(1-u)*.8;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4+.21,r=18+u*52;
  c.lineWidth=2.5;c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);
  c.lineTo(x+Math.cos(a)*(r+14*(1-u)),y+Math.sin(a)*(r+14*(1-u)));c.stroke();
 }c.restore();
}
function deathDust(c,x,y,u){
 if(u<=0||u>=1)return;
 c.save();c.fillStyle="#d8c6a2";c.globalAlpha=.46*(1-u);
 for(let i=0;i<9;i++){
  const d=(i-4)*16*(1+u*1.1),r=(6+i%3*3)*(1+u*.9);
  c.beginPath();c.ellipse(x+d,y-5-u*(13+i%4*6),r,r*.68,0,0,Math.PI*2);c.fill();
 }c.restore();
}
// Effects are original, deterministic illustrations. They are drawn around
// the composited silhouette, so all existing wardrobe choices share them.
function deathDot(c,x,y,rx,ry,color,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),angle,0,Math.PI*2);c.fill();
}
function deathWorldPoint(m,x,y){
 return [m.x+Math.cos(m.angle)*x*m.sx-Math.sin(m.angle)*y*m.sy,m.y+Math.sin(m.angle)*x*m.sx+Math.cos(m.angle)*y*m.sy];
}
function deathBlood(c,x,y,ground,t,start,direction=1,n=9){
 const u=(t-start)/1000;if(u<0)return;
 c.save();
 for(let i=0;i<n;i++){
  const r=deathHash(i+52),v=45+deathHash(i+44)*140,dx=direction*(20+deathHash(i+10)*95),flight=(v+Math.sqrt(v*v+2*680*Math.max(0,ground-y)))/680;
  const p=Math.min(u,flight),px=x+dx*p+(i-n/2)*3,py=Math.min(ground-3,y-v*p+340*p*p),size=4+r*6;
  if(u>=flight){deathDot(c,px,ground-1,size*1.7,size*.32,"#8d332d");deathDot(c,px-2,ground-2,size*.65,size*.18,"#b84c40");}
  else {deathDot(c,px,py,size*.64,size*1.25,"#b73537",direction*.34);deathDot(c,px-1,py-2,size*.20,size*.35,"#f07866",direction*.34)}
 }c.restore();
}
function deathFracture(c,x,y,u){
 c.save();c.lineCap="round";c.lineJoin="round";
 const k=deathClamp(u);for(let i=0;i<8;i++){
  const d=i%2?-1:1,l=(35+deathHash(i+81)*140)*k,sy=(i%4-1.5)*3;
  c.strokeStyle="#26342b";c.lineWidth=3.0;c.beginPath();c.moveTo(x,y);c.lineTo(x+d*l*.33,y+sy);c.lineTo(x+d*l*.56,y+sy-6);c.lineTo(x+d*l,y+sy+4);c.stroke();
  c.strokeStyle="#acb295";c.lineWidth=1;c.stroke();
 }c.restore();
}
function deathFlame(c,x,y,w,h,t,i){
 const sway=Math.sin(t*.012+i*2.7),twist=Math.sin(t*.009+i*1.1),g=c.createLinearGradient(x,y-h,x,y);
 g.addColorStop(0,"#ffdd7bca");g.addColorStop(.24,"#ffb94b");g.addColorStop(.6,"#ef6a25");g.addColorStop(1,"#a83322ba");
 c.beginPath();c.moveTo(x-w*.73,y);
 c.bezierCurveTo(x-w*1.24,y-h*.20,x-w*.98,y-h*.39,x-w*.46,y-h*.52);
 c.bezierCurveTo(x-w*.35,y-h*.32,x+w*.12,y-h*.51,x+sway*w*.70,y-h);
 c.bezierCurveTo(x+sway*w*.60-w*.23,y-h*.76,x+w*(.92+twist*.18),y-h*.49,x+w*.78,y-h*.30);
 c.bezierCurveTo(x+w*1.19,y-h*.16,x+w*.69,y+h*.04,x+w*.25,y+h*.02);
 c.quadraticCurveTo(x-w*.5,y+h*.07,x-w*.73,y);c.fillStyle=g;c.fill();
 const inner=c.createLinearGradient(x,y-h*.66,x,y);inner.addColorStop(0,"#fff5b4b0");inner.addColorStop(.55,"#ffd26cf5");inner.addColorStop(1,"#ffb64333");
 c.beginPath();c.moveTo(x-w*.40,y);
 c.bezierCurveTo(x-w*.62,y-h*.23,x+w*.15,y-h*.31,x+sway*w*.33,y-h*.66);
 c.bezierCurveTo(x+w*.28,y-h*.42,x+w*.69,y-h*.30,x+w*.36,y-h*.13);
 c.quadraticCurveTo(x+w*.22,y+h*.02,x-w*.40,y);c.fillStyle=inner;c.fill();
}
function deathFireLayers(c,s,m,front){
 const t=s.t,ignite=deathRamp(t,0,340),climb=deathRamp(t,280,1120),fade=1-deathRamp(t,2050,2800);
 if(fade<=0)return;const x=(m.left+m.right)/2,ground=s.ground,top=m.top,w=m.right-m.left,bodyH=ground-top;
 c.save();
 const glow=c.createRadialGradient(x,ground-bodyH*climb*.44,30,x,ground-bodyH*climb*.44,Math.max(165,bodyH*.56));
 glow.addColorStop(0,"#ffb84850");glow.addColorStop(.58,"#ef742b22");glow.addColorStop(1,"#eb5d1600");
 c.globalAlpha=fade*ignite;c.fillStyle=glow;c.fillRect(0,0,900,760);
 // Broad, overlapping ribbons from the feet, plus shorter tongues hugging
 // torso/shoulders. This creates a continuous fire envelope, not isolated icons.
 c.globalAlpha=fade*(front?.73:.91);
 const positions=front?[-.46,-.23,.04,.28,.49]:[-.60,-.37,-.14,.11,.34,.58];
 for(let i=0;i<positions.length;i++){
  const j=i+(front?25:0),r=deathHash(j+8),height=80+55*r+Math.sin(t*.016+j*3)*18;
  const tall=front?(.30+.25*r):(.74+.29*r);
  deathFlame(c,x+positions[i]*w,ground+3,(37+15*r)*ignite,Math.max(15,ignite*(height+bodyH*climb*tall)),t,j);
 }
 if(climb>.10){
  c.globalAlpha=fade*climb*(front?.78:.86);
  for(let i=0;i<(front?7:5);i++){
   const j=i+(front?45:9),r=deathHash(j+7),level=.26+(i%3)*.24;
   const side=i%2?-1:1,px=x+side*w*(.24+.15*r),py=ground-bodyH*climb*level;
   deathFlame(c,px,py,28+13*r,85+65*r+36*Math.sin(t*.011+j),t,j);
  }
 }
 c.restore();
 if(!front)return;
 c.save();for(let i=0;i<34;i++){
  const u=(t/850+deathHash(i+100))%1,px=x+(deathHash(i+33)-.5)*(w+170)*u,py=ground-u*(bodyH+125)*climb;
  c.globalAlpha=fade*(1-u)*ignite;deathDot(c,px,py,2+deathHash(i)*3,4+deathHash(i+4)*3,i%3?"#ffab3c":"#ffe9a8",.32);
 }c.restore();
}
const deathFxActor=document.createElement("canvas");
function deathMaterial(s,p){
 if(!s.burn&&!s.dissolve&&!s.shock&&!s.laser&&s.assemble===1)return deathActor;
 const c=deathFxActor.getContext("2d");deathFxActor.width=deathActor.width;deathFxActor.height=deathActor.height;
 c.drawImage(deathActor,0,0);
 c.globalCompositeOperation="source-atop";
 if(s.id==="deathFire"&&s.burn>0){
  c.globalAlpha=s.burn*.94;c.fillStyle="#211b1b";c.fillRect(0,0,deathFxActor.width,deathFxActor.height);
  c.globalAlpha=s.burn*.38;for(const seed of p.seeds){const col=deathHash(seed.x+seed.y*2);if(col>.73)deathDot(c,seed.x,seed.y,seed.r*.8,seed.r*.47,col>.9?"#cb5a2c":"#63504a",col*3)}
 }
 if(s.id==="deathElectric"&&s.shock>0){c.globalAlpha=.34+.61*Math.sin(s.t*.079)**2;c.fillStyle=Math.sin(s.t*.041)>.35?"#f2ffff":"#223349";c.fillRect(0,0,deathFxActor.width,deathFxActor.height)}
 if(s.id==="deathLaser"&&s.laser>0){
  c.globalAlpha=s.laser*.68;c.fillStyle="#ff8bc1";c.fillRect(0,0,deathFxActor.width,deathFxActor.height);
  c.globalAlpha=s.laser;const cy=p.oy+320,g=c.createLinearGradient(0,cy-38,0,cy+38);
  g.addColorStop(0,"#ff4a9e00");g.addColorStop(.42,"#ff5facdd");g.addColorStop(.5,"#fffde8");g.addColorStop(.58,"#ff5facdd");g.addColorStop(1,"#ff4a9e00");
  c.fillStyle=g;c.fillRect(0,cy-38,deathFxActor.width,76);
 }
 if(s.id==="respawn"&&s.assemble<1){c.globalAlpha=(1-s.assemble)*.62;c.fillStyle="#e9ffe1";c.fillRect(0,0,deathFxActor.width,deathFxActor.height)}
 c.globalCompositeOperation="destination-out";c.globalAlpha=1;
 if(s.dissolve>0||s.assemble<1){
  for(const seed of p.seeds){
   const cutoff=s.id==="respawn"?1-s.assemble:s.dissolve;
   const rank=s.id==="deathLaser"?Math.min(.97,Math.abs(seed.y-p.oy-320)/400*.76+deathHash(seed.x*179+seed.y)*.24):seed.rank;
   if(rank>cutoff)continue;
   const rand=deathHash(seed.x+seed.y*5),r=seed.r*(.75+.55*deathClamp((cutoff-rank)*5));
   c.beginPath();c.moveTo(seed.x-r,seed.y);
   c.lineTo(seed.x-r*.3,seed.y-r);c.lineTo(seed.x+r*.8,seed.y-r*.59);
   c.lineTo(seed.x+r,seed.y+r*.4);c.lineTo(seed.x-r*.28,seed.y+r);c.closePath();c.fillStyle="#000";c.fill();
  }
 }
 c.globalCompositeOperation="source-over";c.globalAlpha=1;return deathFxActor;
}
function deathAsh(c,s,p,m){
 const t=s.t,u=s.dissolve,ground=s.ground,x=450;
 if(t<1780)return;
 // Detached fragments drift from their actual sprite positions, not one origin.
 c.save();for(let i=0;i<p.seeds.length;i+=3){
  const seed=p.seeds[i],age=(u-seed.rank)*1.5;if(age<0||age>1.3||t>3280)continue;
  const [px,py]=deathWorldPoint(m,seed.x-p.ox,seed.y-p.oy);
  const a=deathHash(i+7),y=Math.min(ground-4,py-65*age+age*age*230);
  c.globalAlpha=(1-deathRamp(t,2650,3280))*(1-age*.55);
  deathDot(c,px+(a-.5)*age*165,y,seed.r*.48,seed.r*.28,i%6===0?"#d66e35":"#524740",age*4+a);
 }c.restore();
 const pile=deathRamp(t,1880,2780);
 if(pile>0){
  c.save();c.globalAlpha=pile;
  deathDot(c,x,ground-2,138*pile,11,"#282822");
  c.beginPath();c.moveTo(x-134*pile,ground);c.quadraticCurveTo(x-90*pile,ground-28*pile,x-45*pile,ground-30*pile);c.quadraticCurveTo(x,ground-87*pile,x+49*pile,ground-35*pile);c.quadraticCurveTo(x+95*pile,ground-20*pile,x+134*pile,ground);c.closePath();
  const g=c.createLinearGradient(x,ground-60*pile,x,ground);g.addColorStop(0,"#858078");g.addColorStop(.45,"#5b514a");g.addColorStop(1,"#2f2c28");c.fillStyle=g;c.fill();
  for(let i=0;i<86;i++){
   const r=deathHash(i+43),px=x+(deathHash(i+10)-.5)*243*pile,py=ground-5-deathHash(i+31)*46*(1-Math.abs(px-x)/135)*pile;
   deathDot(c,px,py,(5+r*13)*pile,3+r*6,i%5===0?"#77746b":i%3===0?"#514a44":"#352f2d",r*.6);
   if(i%11===0&&t<4200)deathDot(c,px,py,2+r*2,1.8,"#d37b3c");
  }c.restore();
 }
}
function deathSmoke(c,x,y,t){
 if(t<900)return;
 c.save();const fade=deathRamp(t,900,1650)*(1-deathRamp(t,3750,4800));
 for(let i=0;i<19;i++){const u=(t/1750+deathHash(i+33))%1,px=x+Math.sin(u*4+i)*35+(deathHash(i)-.5)*105*u,py=y-u*335;
  const r=12+u*50,g=c.createRadialGradient(px,py,3,px,py,r);g.addColorStop(0,"#57585199");g.addColorStop(.5,"#78756f55");g.addColorStop(1,"#77746a00");
  c.globalAlpha=fade*(1-u)*.7;c.fillStyle=g;c.fillRect(px-r,py-r,2*r,2*r);
 }c.restore();
}
const deathRock=document.createElement("canvas");
function deathRockArt(){
 if(deathRock.width===384&&deathRock.height===384)return deathRock;
 const r=181;deathRock.width=384;deathRock.height=384;const c=deathRock.getContext("2d");
 c.save();c.translate(192,192);
 const shape=()=>{c.beginPath();for(let i=0;i<=36;i++){const a=i/36*Math.PI*2,n=r*(.97+.026*Math.sin(a*7)+.018*Math.cos(a*11));if(i)c.lineTo(n*Math.cos(a),n*Math.sin(a));else c.moveTo(n*Math.cos(a),n*Math.sin(a))}c.closePath()};
 const g=c.createRadialGradient(-65,-82,5,0,3,r*1.12);g.addColorStop(0,"#bcb6a4");g.addColorStop(.36,"#969180");g.addColorStop(.68,"#6e6c63");g.addColorStop(1,"#494a44");
 shape();c.fillStyle=g;c.fill();c.save();c.clip();
 for(let i=0;i<980;i++){
  const px=(deathHash(i+2)-.5)*r*2,py=(deathHash(i+1828)-.5)*r*2,sz=.6+deathHash(i+577)*3;
  c.globalAlpha=.06+deathHash(i+52)*.13;deathDot(c,px,py,sz,sz*.65,i%2?"#f0e2c6":"#373b35",i*.17);
 }
 c.globalAlpha=.52;
 for(let i=0;i<11;i++){
  const a=i/11*Math.PI*2,q=r*(.34+deathHash(i+90)*.10);
  c.beginPath();c.moveTo(Math.cos(a)*q,Math.sin(a)*q);c.lineTo(Math.cos(a+.13)*r*.69,Math.sin(a+.13)*r*.69);c.lineTo(Math.cos(a-.08)*r,Math.sin(a-.08)*r);c.strokeStyle="#514f49";c.lineWidth=2.7;c.stroke();
  c.translate(-1,-1);c.strokeStyle="#d2c8b3";c.lineWidth=1.1;c.stroke();c.translate(1,1);
 }
 c.restore();shape();c.lineWidth=3;c.strokeStyle="#44463f";c.stroke();c.restore();
 return deathRock;
}

function deathBoulder(c,m,s){
 const r=181,t=s.t;let x=450,y;
 if(t<760){const f=deathClamp(t/760);y=-r-45+(m.top+45)*f*f}
 else if(t<1500)y=m.top-r+2;
 else {const k=deathRamp(t,1500,2300);x=450+670*k;y=s.ground-r-10*(1-k);}
 if(t>=2300)return;
 c.save();c.translate(x,y);c.rotate(Math.max(0,x-450)/r);c.drawImage(deathRockArt(),-192,-192);c.restore();
}
function deathSpikes(c,s,front=false){
 const rise=deathRamp(s.t,480,675),base=s.ground,span=315,x=450;
 if(!front){
  const g=c.createLinearGradient(0,base-22,0,base+12);g.addColorStop(0,"#807b6c");g.addColorStop(.5,"#494b43");g.addColorStop(1,"#292e28");
  c.fillStyle=g;c.beginPath();c.roundRect(x-span/2,base-14,span,25,5);c.fill();c.strokeStyle="#a5a18e";c.lineWidth=1.7;c.stroke();
  for(let i=0;i<7;i++)deathDot(c,x-135+i*45,base-4,15,4,"#282d28");
 }
 if(rise<=0)return;
 for(let i=0;i<7;i++){
  if(front!==(i%3===1))continue;
  const px=x-135+i*45,h=(180+((i%3)*16))*rise,tip=base-h,w=19;
  const g=c.createLinearGradient(px-w,tip,px+w,tip);g.addColorStop(0,"#5e6260");g.addColorStop(.43,"#c0c6c1");g.addColorStop(.54,"#e4e6d9");g.addColorStop(1,"#62696a");
  c.beginPath();c.moveTo(px-w,base-9);c.lineTo(px-2,tip);c.lineTo(px+w,base-9);c.closePath();c.fillStyle=g;c.fill();c.lineWidth=1.5;c.strokeStyle="#434a49";c.stroke();
  if(s.t>600&&i>=2&&i<=5){
   const stain=deathRamp(s.t,610,920);c.save();c.globalAlpha=stain*.84;c.beginPath();c.moveTo(px-2,tip+2);c.lineTo(px-7,tip+49);c.lineTo(px+4,tip+36);c.closePath();c.fillStyle="#9f423b";c.fill();c.restore();
  }
 }
}
// Trnová liána (the game's vine hazard), not the metal floor spikes.
// Two passes give the stems a genuine wrapping depth around the clothes.
function deathThornStem(c,points,width,front,t){
 c.save();c.lineCap="round";c.lineJoin="round";
 const path=()=>{c.beginPath();points.forEach(([x,y],i)=>{if(!i)c.moveTo(x,y);else c.lineTo(x,y)})};
 c.strokeStyle="#263f2b";c.lineWidth=width+4;path();c.stroke();
 c.strokeStyle="#637d3c";c.lineWidth=width;path();c.stroke();
 c.strokeStyle="#9fbb61";c.lineWidth=Math.max(1,width*.23);path();c.stroke();
 for(let i=3;i<points.length-1;i+=3){
  const [x,y]=points[i],a=points[i-1],b=points[i+1],angle=Math.atan2(b[1]-a[1],b[0]-a[0]),dir=i%2?1:-1;
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(-width*.45,dir*width*.3);c.quadraticCurveTo(-8,dir*11,-13,dir*(13+width*.8));c.lineTo(7,dir*width*.40);c.closePath();c.fillStyle="#a5a46b";c.fill();c.strokeStyle="#56653d";c.lineWidth=1.2;c.stroke();c.restore();
  if(i%6===0){
   c.save();c.translate(x,y);c.rotate(angle+dir*.85);
   const g=c.createLinearGradient(-7,0,20,0);g.addColorStop(0,"#354f32");g.addColorStop(.5,"#799848");g.addColorStop(1,"#a3b965");
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(8,-12,21,-12,32,0);c.bezierCurveTo(19,9,10,9,0,0);c.fillStyle=g;c.fill();
   c.strokeStyle="#c1cb81";c.lineWidth=1;c.beginPath();c.moveTo(2,0);c.lineTo(30,0);c.stroke();c.restore();
  }
 }
 c.restore();
}
function deathVines(c,s,m,front){
 const t=s.t,g=s.ground,x=(m.left+m.right)/2,root=450,rise=deathRamp(t,360,1380),height=rise*Math.min(330,g-m.top-90),w=deathClamp((t-360)/400)*(55+(m.right-m.left)*.14);
 // Low thorny shrub is visible even before the character touches it.
 if(!front){
  const pts=Array.from({length:31},(_,i)=>[root-180+i*12,g-9-17*Math.sin(i*.65)**2]);deathThornStem(c,pts,13,false,t);
  for(let i=0;i<6;i++)deathDot(c,root-146+i*55,g-8,20,6,"#3d5132");
 }
 if(rise<=0)return;
 // Helical vines are split by front/back depth; thorns move with stems.
 for(let k=0;k<2;k++){
  const all=Array.from({length:57},(_,i)=>{const u=i/56,a=u*Math.PI*(3.3+k*.8)+k*Math.PI;return {x:x+Math.sin(a)*w*(1-u*.31)+(k?15:-15),y:g-6-u*height,near:Math.cos(a)>0}});
  let path=[];
  for(const pt of all){
   if(pt.near===front){path.push([pt.x,pt.y]);continue}
   if(path.length>1)deathThornStem(c,path,12-k*2,front,t);path=[];
  }
  if(path.length>1)deathThornStem(c,path,12-k*2,front,t);
 }
 if(front&&rise>.25){
  // A rose-like bloom makes the plant identifiable without turning decorative
  // roses into hazards. Thorny stems are what catches the character.
  for(let j=0;j<3;j++){
   const px=x+(j-1)*w*.72,py=g-30-(j%2)*height*.40,rad=13+j*2;
   for(let i=0;i<6;i++){const a=i*Math.PI/3;deathDot(c,px+Math.cos(a)*rad*.52,py+Math.sin(a)*rad*.52,rad*.66,rad*.47,i%2?"#b65b65":"#8e3c4b",a)}
   deathDot(c,px,py,rad*.46,rad*.46,"#d98c83");deathDot(c,px-2,py-2,rad*.22,rad*.22,"#eab3a4");
  }
 }
}
function deathLaserBeam(c,s,m,front){
 const t=s.t,ground=s.ground,y=ground-185,left=70,right=830;
 const extend=deathRamp(t,70,610),retract=1-deathRamp(t,1570,2010),end=left+(right-left)*extend*retract;
 if(!front){
  for(const [x,dir] of [[left,-1],[right,1]]){
   const g=c.createLinearGradient(x-20,y-52,x+20,y+52);g.addColorStop(0,"#d6bdbb");g.addColorStop(.42,"#8d7376");g.addColorStop(1,"#473d46");
   c.fillStyle=g;c.beginPath();c.roundRect(x-21,y-48,42,96,7);c.fill();c.strokeStyle="#544550";c.lineWidth=2;c.stroke();
   c.fillStyle="#4a4148";c.fillRect(x-15,y-33,30,66);deathDot(c,x,y,14,24,"#a97689");deathDot(c,x,y,9,17,t<2010?"#f65b9f":"#604a5b");
  }
  if(end>left+1){
   const glow=c.createLinearGradient(0,y-33,0,y+33);glow.addColorStop(0,"#ff4a9e00");glow.addColorStop(.37,"#ff4a9e75");glow.addColorStop(.5,"#ff8bc1cc");glow.addColorStop(.63,"#ff4a9e75");glow.addColorStop(1,"#ff4a9e00");
   c.fillStyle=glow;c.fillRect(left,y-33,end-left,66);
  }
  return;
 }
 if(end>left+1){
  c.save();c.lineCap="round";c.strokeStyle="#e7448a";c.lineWidth=13;c.beginPath();c.moveTo(left,y);c.lineTo(end,y);c.stroke();
  c.strokeStyle="#ff8bc8";c.lineWidth=6;c.stroke();c.strokeStyle="#fff3ef";c.lineWidth=2.2;c.stroke();c.restore();
 }
 if(t>=340&&t<1900){
  const cx=(m.left+m.right)/2,p=deathClamp((t-340)/1400),power=1-deathRamp(t,1350,1900);
  c.save();const r=85+115*p,glow=c.createRadialGradient(cx,y,3,cx,y,r);glow.addColorStop(0,"#fff4dcdd");glow.addColorStop(.25,"#ff92bd6e");glow.addColorStop(1,"#ff4a9e00");c.globalAlpha=power*.85;c.fillStyle=glow;c.fillRect(cx-r,y-r,2*r,2*r);
  for(let i=0;i<48;i++){
   const age=(t-350-deathHash(i+100)*850)/1000;if(age<0||age>1.3)continue;
   const a=deathHash(i+55)*Math.PI*2,v=52+deathHash(i+22)*180,px=cx+Math.cos(a)*v*age,py=y+Math.sin(a)*v*age-62*age;
   c.globalAlpha=power*(1-age/1.3);deathDot(c,px,py,2+deathHash(i)*4,1.8+i%3,i%4?"#ff8cc1":"#fff7dd",a);
  }c.restore();
 }
 if(t>1200){
  c.save();c.globalAlpha=deathRamp(t,1200,1550)*(1-.55*deathRamp(t,2050,3500));
  deathDot(c,450,ground-1,86,8,"#563640");deathDot(c,450,ground-3,60,3,"#bd586b");c.restore();
 }
}
function deathLightning(c,s,m){
 if(s.t<330||s.t>1700)return;
 const u=Math.floor(s.t/60),power=s.t<1620?Math.max(.25,s.shock):1-deathRamp(s.t,1620,1700),w=m.right-m.left,h=m.bottom-m.top;
 c.save();c.globalAlpha=power;
 const cx=(m.left+m.right)/2,cy=(m.top+m.bottom)/2;
 const g=c.createRadialGradient(cx,cy,30,cx,cy,Math.max(w,h)*.70);g.addColorStop(0,"#bcf9ff55");g.addColorStop(.5,"#49acff40");g.addColorStop(1,"#75caff00");c.fillStyle=g;c.fillRect(0,0,900,760);
 for(let i=0;i<8;i++){
  const a=deathHash(i+u*17)*Math.PI*2,px=cx+Math.cos(a)*w*.53,py=cy+Math.sin(a)*h*.55;
  c.beginPath();c.moveTo(px,py);for(let j=1;j<=6;j++){
   const d=j/6,xx=px+(cx-px)*d+(deathHash(i*17+j+u*37)-.5)*55,yy=py+(cy-py)*d+(deathHash(i*81+j+u*21)-.5)*70;c.lineTo(xx,yy);
  }
  c.lineCap="round";c.lineJoin="round";c.strokeStyle="#56adf4";c.lineWidth=10;c.stroke();c.strokeStyle="#d6ffff";c.lineWidth=3;c.stroke();
 }
 if(s.t>1380){const flash=Math.sin(Math.PI*deathClamp((s.t-1380)/320));c.globalAlpha=flash*.84;const radius=Math.max(w,h)*.60,light=c.createRadialGradient(cx,cy,8,cx,cy,radius);
 light.addColorStop(0,"#ffffff");light.addColorStop(.23,"#e0ffffdf");light.addColorStop(.65,"#89ddff55");light.addColorStop(1,"#80ccff00");c.fillStyle=light;c.fillRect(cx-radius,cy-radius,radius*2,radius*2)}
 c.restore();
}
function deathScorch(c,s){
 const u=deathRamp(s.t,1430,1720);if(u<=0)return;c.save();c.globalAlpha=u;
 deathDot(c,450,s.ground-3,130,13,"#252b2a");deathDot(c,450,s.ground-2,90,7,"#1b211e");
 for(let i=0;i<34;i++){const a=deathHash(i+3),x=450+(deathHash(i+81)-.5)*242;deathDot(c,x,s.ground-4-a*6,2+a*3,1+a,"#414744")}
 c.restore();
}
function deathWaterPaint(c,s,p){
 const waterline=265,w=900,h=800,t=s.t;
 const depth=t<1050?7*Math.sin(t*.011):t<2120?115*deathEase((t-1050)/1070):115+315*deathEase(deathClamp((t-2120)/1400));
 function wave(offset,fill,edge){
  c.beginPath();for(let x=0;x<=w;x+=6){const y=waterline+offset+4*Math.sin(x*.021+t*.0025)+2*Math.sin(x*.049-t*.002);if(!x)c.moveTo(x,y);else c.lineTo(x,y)}
  c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fillStyle=fill;c.fill();
  c.beginPath();for(let x=0;x<=w;x+=6){const y=waterline+offset+4*Math.sin(x*.021+t*.0025)+2*Math.sin(x*.049-t*.002);if(!x)c.moveTo(x,y);else c.lineTo(x,y)}
  c.lineWidth=2.5;c.strokeStyle=edge;c.stroke();
 }
 const sea=c.createLinearGradient(0,waterline,0,h);sea.addColorStop(0,"#498c94");sea.addColorStop(1,"#143746");
 wave(-6,sea,"#9ed0c3");
 const x=450+s.shift,y=waterline-170-p.headY+depth;
 c.save();c.globalAlpha=s.alpha;c.translate(x,y);c.rotate(s.angle);c.drawImage(deathActor,-p.ox,-p.oy);c.restore();
 wave(3,"#1b718763","#a4ded2");
 for(let j=0;j<10;j++){
  const a=((t/1200+j*.29)%1),by=y+p.headY+150-a*130;
  if(by<waterline+8||by>h-10)continue;
  c.save();c.globalAlpha=Math.sin(a*Math.PI)*Math.max(0,1-(t-2400)/1200)*.62;c.strokeStyle="#c4ebe2";c.lineWidth=1.5;
  c.beginPath();c.arc(x+108+8*Math.sin(j*12+t*.005)+j%3*9,by,3+j%3,0,Math.PI*2);c.stroke();c.restore();
 }
}
function deathRespawnLight(c,x,y,t){
 const p=deathClamp(t/1550);if(p>=1)return;
 const power=Math.sin(Math.PI*Math.min(1,p*1.15));
 c.save();const glow=c.createRadialGradient(x,y-170,12,x,y-170,230);
 glow.addColorStop(0,"#ffe7a84a");glow.addColorStop(.46,"#d9e8a82c");glow.addColorStop(1,"#d9e8a800");c.globalAlpha=power;
 c.fillStyle=glow;c.fillRect(x-240,y-410,480,480);
 c.fillStyle="#f8eab9";
 for(let i=0;i<14;i++){
  const a=i*2.399963,rad=44+i%4*23+(1-p)*48,px=x+Math.cos(a)*rad,py=y-40-(p*210+(i%7)*24);
  c.beginPath();c.ellipse(px,py,2.2+i%3,2+i%2,0,0,Math.PI*2);c.fill();
 }c.restore();
}
function deathPaint(c,id,clock){
 const s=deathState(id,clock);
 if(id==="deathEnemy"||id==="deathFall"){deathRestPaint(c,s);return}
 const p=deathRenderActor(s);
 if(id==="deathWater"){deathWaterPaint(c,s,p);output.value=s.phase;return}
 const ground=s.ground,center=450,m=deathGroundTransform(p,s,center),x=(m.left+m.right)/2;
 c.fillStyle="#839c75";c.fillRect(0,ground,900,3);
 deathShadow(c,center+s.shift,ground,s.lift,s.alpha,s.closed&&id!=="respawn"||s.pose==="slide"&&s.frame>9);
 if(id==="deathFire"){deathSmoke(c,x,ground-80,s.t);deathFireLayers(c,s,m,false)}
 if(id==="deathTrap")deathSpikes(c,s,false);
 if(id==="deathVine")deathVines(c,s,m,false);
 if(id==="deathLaser")deathLaserBeam(c,s,m,false);
 if(id==="deathElectric")deathScorch(c,s);
 if(id==="respawn")deathRespawnLight(c,center,ground,s.t);
 if(id==="deathCrush"&&s.t>=800)deathBlood(c,center,ground-30,ground,s.t,800,1,6);
 c.save();c.globalAlpha=s.alpha;c.translate(m.x,m.y);c.rotate(m.angle);c.scale(m.sx,m.sy);c.drawImage(deathMaterial(s,p),-p.ox,-p.oy);c.restore();
 if(id==="deathTrap"){deathSpikes(c,s,true);deathBlood(c,x,ground-190,ground,s.t,610,1,8)}
 if(id==="deathFire"){deathFireLayers(c,s,m,true);deathAsh(c,s,p,m)}
 if(id==="deathCrush"){deathBoulder(c,m,s);deathDust(c,center,ground,(s.t-830)/570);deathBurst(c,x,ground-25,(s.t-850)/300,"#e7d0ac")}
 if(id==="deathElectric")deathLightning(c,s,m);
 if(id==="deathVine"){deathVines(c,s,m,true);deathBlood(c,x+30,ground-160,ground,s.t,650,-1,7)}
 if(id==="deathLaser")deathLaserBeam(c,s,m,true);
 output.value=s.phase;
}