"use strict";
const views={...verticalModes,jump:"Výskok z místa",leap:"Skok za chůze",front:"Zepředu",side:"Z boku",back:"Zezadu",walk:"Chůze"};
const area=document.querySelector("section"),statusLine=document.querySelector("p"),output=document.querySelector("output");
const pause=document.querySelector("#pause"),slow=document.querySelector("#slow"),flip=document.querySelector("#flip");
const seek=document.querySelector("#seek");
const buttons=[...document.querySelectorAll("[data-mode]")];
let mode="front",playing=!matchMedia("(prefers-reduced-motion: reduce)").matches,reverse=false,speed=1;
let clock=0,last=null,ready=false,panels=[];
const art={};
async function load(id,token){
 const img=new Image();
 img.src=id.startsWith("ground-")?"/panacek-testeditor/zkusebna/assets/materials/"+id.slice(7)+"-continuous.webp":id==="rungs"?"/panacek-testeditor/zkusebna/assets/motion/ladder-0.webp":"/panacek-testeditor/zkusebna/assets/puppet-lab/"+id+".webp"+(/^(ascent|grip|reach|brake|dismount)-sheet-/.test(id)?"?v=14":id.startsWith("leap-sheet-")?"?v=11":"");
 await img.decode();if(generation===token)art[id]=img;
}
let generation=0;
function assetsFor(id){
 const list=garmentAssets();
 const idle=view=>["body","head","legs"].forEach(part=>list.push("idle-"+view+"-"+part));
 const sheets=(name,n=4)=>{for(let i=0;i<n;i++)list.push(name+"-sheet-"+i)};
 if(id in taskModes)list.push(...taskAssetList(id));
 else if(id in specialModes)list.push(...(id==="ladderTurn"?specialLadderAssets:specialAssets));
 else if(id in transitionModes)list.push(...transitionAssets);
 else if(id in utilityModes)list.push(...utilityAssets);
 else if(id in gardenModes)list.push(...gardenAssets);
 else if(id in accessModes)list.push(...accessAssets);
 else if(id in controlModes)list.push(...controlAssets);
 else if(id in powerModes)list.push(...powerAssets);
 else if(id in ignitionModes)list.push(...ignitionAssets);
 else if(id in toolModes)list.push(...toolAssets,toolAssetIds[id]);
 else if(id in actionModes)list.push(...actionAssets);
 else if(id in interactionModes)list.push(...interactionAssets);
 else if(id in deathModes){
  list.push("idle-profile-head");
  if(id==="deathEnemy"){sheets("crawl",3);sheets("fall");}
  else if(id==="deathWater")sheets("tread");
  else{
   sheets("crawl",3);
   if(id==="deathFall")sheets("fall");
   if(["deathFire","deathTrap","deathVine","deathElectric"].includes(id))sheets("jump");
  }
 }
 else if(id==="all")["front","profile","back"].forEach(idle);
 else if(["front","side","back"].includes(id))idle(id==="side"?"profile":id);
 else if(ladderMode(id)){list.push("rungs","idle-back-head");sheets("ladder",8)}
 else{
  if(["walk","slide","step","fall","leap"].includes(id))
   for(let i=0;i<24;i++)list.push("walk-joined-"+i);
  if(["jump","step","fall"].includes(id))idle("profile");
  else if(id!=="walk"&&id!=="leap")list.push("idle-profile-head");
  if(id in ropeModes){
   sheets(({catchRope:"reach",ropeUp:"ascent",ropeDown:"brake"})[id]||"grip");
   if(id==="release")sheets("dismount");
  }else if(id in waterModes)sheets(id==="tread"?"tread":"swim");
  else if(id!=="walk")sheets(id,id==="slide"?2:id==="crawl"?3:4);
  if(id in surfaceModes)list.push("ground-"+(id==="slime"?"moss":id));
 }
 return list;
}
const retry=document.querySelector("#retry");
retry.onclick=()=>choose(mode);
function failure(){
 ready=false;retry.hidden=false;
 statusLine.textContent="Náhled se nepodařilo načíst. Zkus to znovu nebo vyber jiný pohyb.";
}
async function choose(next){
 const token=++generation;
 ready=false;mode=next;last=null;retry.hidden=true;
 for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));
 statusLine.textContent="Načítám "+(views[next]||"porovnání")+"…";
 const needed=assetsFor(next);
 for(const id of Object.keys(art))if(!needed.includes(id)){
  art[id].removeAttribute?.("src");delete art[id];
 }
 try{
  const pending=needed.filter(id=>!art[id]);
  for(let i=0;i<pending.length;i+=3){
   await Promise.all(pending.slice(i,i+3).map(id=>load(id,token)));
   if(token!==generation)return;
  }
  ready=true;show(next);
 }catch(e){if(token===generation)failure()}
}
function show(next){
 mode=next;clock=0;last=null;
 seek.hidden=!(next in jumpHeads||next in verticalModes);seek.value=0;
 for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));
 flip.hidden=!["side","walk","jump","leap","step","fall","slide","crawl",...Object.keys(surfaceModes),...Object.keys(waterModes),...Object.keys(ropeModes),...Object.keys(deathModes),...Object.keys(interactionModes),...Object.keys(actionModes),...Object.keys(toolModes),...Object.keys(ignitionModes),...Object.keys(powerModes),...Object.keys(controlModes),...Object.keys(accessModes),...Object.keys(gardenModes),...Object.keys(utilityModes),...Object.keys(transitionModes),...Object.keys(specialModes),...Object.keys(taskModes)].includes(mode);
 area.classList.toggle("compare",mode==="all");
 for(const panel of panels)panel.ctx.canvas.width=0;
 area.replaceChildren();
 panels=(mode==="all"?["front","side","back"]:[mode]).map(id=>{
  const figure=document.createElement("figure"),canvas=document.createElement("canvas"),label=document.createElement("figcaption");
  canvas.width=1260;canvas.height=1788;
  if(id in jumpHeads){canvas.width=1080;canvas.height=1380}
  if(id in waterModes){canvas.width=850;canvas.height=800}
  if(id in ropeModes){canvas.width=id==="release"?1040:960;canvas.height=982}
  if(ladderMode(id)){canvas.width=920;canvas.height=1220}
  if(id in lowModes||id in surfaceModes){canvas.width=780;canvas.height=650}
  if(id==="step")canvas.height=850;
  if(id in interactionModes){canvas.width=960;canvas.height=738}
  if(id in actionModes||id in toolModes||id in ignitionModes||id in powerModes||id in controlModes||id in accessModes||id in gardenModes||id in utilityModes){canvas.width=actionWidth;canvas.height=738}
  if(id in transitionModes){canvas.width=actionWidth;canvas.height=transitionHeights[id]}
  if(id in taskModes){canvas.width=actionWidth;canvas.height=738}
  if(id in specialModes){canvas.width=actionWidth;canvas.height=specialHeights[id]}
  if(id in deathModes){canvas.width=900;canvas.height=id==="deathFall"?905:id==="deathWater"?800:760}
  label.textContent=views[id];figure.append(canvas,label);area.append(figure);
  return {id,ctx:canvas.getContext("2d"),baseHeight:canvas.height};
 });
 if(ready){statusLine.textContent=mode in taskModes?"Navazující akce · kontakt s předmětem a návrat do postoje.":mode in specialModes?"Plynulá návaznost pohybů · časová osa pro kontrolu kontaktu.":mode in transitionModes?"Plynulý přechod původních pohybů · zkontroluj časovou osu.":(mode in actionModes||mode in toolModes||mode in ignitionModes||mode in powerModes||mode in controlModes||mode in accessModes||mode in gardenModes||mode in utilityModes)?"Skutečné herní předměty · vizuální studie akcí.":mode in interactionModes?"Předmět sleduje úchop · Pauza a časová osa pro kontrolu pohybu.":mode in deathModes?"Vizuální animace · Pozastav pohyb nebo posuň čas ručně.":mode in ropeModes?ropeModes[mode]+" · Zpomal pohyb nebo posuň čas ručně.":mode in waterModes?waterModes[mode]+" · Posuvníkem můžeš procházet celý pohyb.":mode in surfaceModes?surfaceInfo[mode]:mode==="slide"?"Skluz trvá 0,48 s. Pro detail použij zpomalení nebo posuvník.":mode==="crawl"?"Přechod na kolena, čtyři cykly plazení a návrat do stoje.":ladderMode(mode)?"Pohled zezadu · Posuvníkem můžeš procházet jednotlivé příčky.":mode in verticalModes?"Překročení hrany bez odrazu · Dopad podle výšky pádu":mode in jumpHeads?"Plný skok · Podržení tlačítka · Výška letu podle fyziky hry":mode==="walk"?"Původní chůze · 24 snímků za 0,75 s":"Klidné dýchání · chodidla zůstávají na místě";render()}
}
function render(){
 if(mode in jumpHeads||mode in verticalModes)seek.value=Math.floor(1000*(clock%cycleTime(mode))/cycleTime(mode));
 const frame=Math.floor(clock*24/750)%24;
 const breath=(1-Math.cos(clock*Math.PI*2/3600))/2;
 for(const {id,ctx,baseHeight} of panels){
  const pad=hatExtraTop()*(id in verticalModes||id in jumpHeads?1:3);
  const desired=baseHeight+pad;
  if(ctx.canvas.height!==desired)ctx.canvas.height=desired;
  const {width:w,height:h}=ctx.canvas;
  const facing=reverse&&mode!=="all"&&(id==="side"||id==="walk"||id in jumpHeads||id in waterModes||id in ropeModes||id in deathModes||id in interactionModes||id in actionModes||id in toolModes||id in ignitionModes||id in powerModes||id in controlModes||id in accessModes||id in gardenModes||id in utilityModes||id in transitionModes||id in specialModes||id in taskModes)?-1:1;
  ctx.setTransform(facing,0,0,1,facing===1?0:w,0);
  ctx.clearRect(0,0,w,h);
  ctx.translate(0,pad);
  if(id in verticalModes){verticalPaint(ctx,id,clock);continue}
  if(id in jumpHeads){ctx.translate(0,100);paintJump(ctx,id,clock);continue}
  ctx.translate(630,240);ctx.scale(3,3);
  if(id==="walk")walkBody(ctx,frame);

  else{
   const pose=id==="side"?"idle-profile-":"idle-"+id+"-";
   idleFootPaint(ctx,id,()=>ctx.drawImage(art[pose+"legs"],-163,0,326,512));
   ctx.drawImage(art[pose+"body"],-163,-8*breath,326,512);
   ctx.drawImage(art[pose+"head"],-163,-5*breath,326,512);
  }
  dress(ctx,id,frame,breath,clock);
 }
 if(!(mode in jumpHeads||mode in verticalModes))output.value=mode==="walk"?(frame+1)+" / 24":"";
}
function loop(now){
 if(ready&&playing){if(last!==null)clock+=Math.min(80,now-last)*speed;try{render()}catch(e){failure()}}
 last=now;requestAnimationFrame(loop);
}
for(const button of buttons)button.onclick=()=>choose(button.dataset.mode);
seek.oninput=()=>{playing=false;labelPause();clock=cycleTime(mode)*Math.min(.99999,Number(seek.value)/1000);if(ready)render()};
function labelPause(){pause.textContent=playing?"Pauza":"Přehrát"}
pause.onclick=()=>{playing=!playing;labelPause()};
slow.onclick=()=>{speed=speed===1?.5:1;slow.setAttribute("aria-pressed",String(speed===.5))};
flip.onclick=()=>{reverse=!reverse;if(ready)render()};
fitPanel();labelPause();
const linkedMotion=new URLSearchParams(location.search).get("mode");
const linkedButton=buttons.find(b=>b.dataset.mode===linkedMotion);
choose(linkedButton?.dataset.mode||"front");
requestAnimationFrame(loop);

if(buttons.length){
 const el=id=>document.getElementById(id);
 const category=el("category");
 const groups=Array.from(category.options,option=>option.value.split(" "));
 function filter(index){
  category.selectedIndex=(index+groups.length)%groups.length;
  const keys=groups[category.selectedIndex];
  for(const button of buttons)button.hidden=!keys.includes(button.dataset.mode);
 }
 category.onchange=()=>filter(category.selectedIndex);
 el("prev").onclick=()=>filter(category.selectedIndex-1);
 el("next").onclick=()=>filter(category.selectedIndex+1);
 filter(Math.max(0,groups.findIndex(keys=>keys.includes(mode))));
 if(linkedButton)requestAnimationFrame(()=>linkedButton.scrollIntoView({block:"nearest",inline:"nearest"}));
 function tab(closet){
  el("motionTab").setAttribute("aria-pressed",String(!closet));
  el("closetTab").setAttribute("aria-pressed",String(closet));
  el("motions").hidden=closet;el("closet").hidden=!closet;
 }
 el("motionTab").onclick=()=>tab(false);
 el("closetTab").onclick=()=>tab(true);
}