"use strict";
// Safari can ignore viewport zoom limits in a regular browser tab.
for(const type of ["gesturestart","gesturechange"]){
  document.addEventListener(type,event=>event.preventDefault(),{passive:false});
}
document.addEventListener("wheel",event=>{
  if(event.ctrlKey||event.metaKey)event.preventDefault();
},{passive:false});

document.addEventListener("keydown",event=>{
  if((event.ctrlKey||event.metaKey)&&["+", "=", "-", "0"].includes(event.key))event.preventDefault();
});

const byId=id=>document.getElementById(id);
const gameArtGate=typeof SceneArt!=="undefined"?SceneArt.gate(byId("world")):null;
function read(key){try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}}
const initialOutfit={...baseAvatar,shirt:"stripes",shirtColor:"#be484f"};
const outfit={...initialOutfit};
const settings=read("stiny-settings");
function remember(key,data){try{localStorage.setItem(key,JSON.stringify(data));}catch{}}
let closetFacing=0;
function drawClosetPortrait(){
  const density=Math.min(3,Math.max(2,window.devicePixelRatio||1));
  const doll=byId("doll"), ctx=doll.getContext("2d"),stage=doll.parentElement;
  const w=stage.clientWidth||210,h=stage.clientHeight||230;
  doll.width=Math.round(w*density);doll.height=Math.round(h*density);ctx.scale(density,density);
  if(closet.ready())EditorPuppetV82.wardrobeStage(ctx,w,h,closet.isShadow(),closet.material(),closetFacing);
  const label=(closet.isShadow()?"Stín":"Panáček")+" "+({"-1":"zleva",0:"zepředu",1:"zprava",2:"zezadu"}[closetFacing]);
  doll.setAttribute("aria-label",(globalThis.gameText??(text=>text))(label));
}
const closetViews=byId("doll-views");
closetViews.addEventListener("click",event=>{
  const button=event.target.closest("button[data-facing]");
  if(!button)return;
  closetFacing=Number(button.dataset.facing);
  for(const view of closetViews.children)view.setAttribute("aria-pressed",String(view===button));
  drawClosetPortrait();
});
function portrait(){
  drawClosetPortrait();
  const density=Math.max(3,window.devicePixelRatio||1);
  const stage=byId("profile-doll"), art=stage.getContext("2d");
  stage.width=240*density;stage.height=150*density;
  art.scale(density,density);
  if(closet.ready()){EditorPuppetV82.wardrobePreview(art,153,131,2.4,true,closet.material());EditorPuppetV82.wardrobePreview(art,104,131,2.9);}
}

function drawProfileDecorations(){
  for(const canvas of document.querySelectorAll("[data-profile-art]")){
    const ctx=canvas.getContext("2d"), art=canvas.dataset.profileArt;
    if(art==="goal"){
      drawEditorGoal(ctx,{x:80,y:83,w:43,h:75});
    }else if(art==="checkpoint"){
      drawEditorProp(ctx,{type:art,x:39,y:31,w:42,h:58,angle:0},{pressed:true,usedAt:-100},0);
    }else{
      const positions=art==="triple"?[[14,35,42],[54,17,52],[103,35,42]]:[[48,15,64]];
      for(const [x,y,size] of positions){
        drawEditorProp(ctx,{type:"star",x,y,w:size,h:size,angle:0},null,0);
      }
    }
  }
}
drawProfileDecorations();

function button(label,click){const b=document.createElement("button");b.textContent=label;b.onclick=click;return b;}
const closet=setupCloset(outfit,initialOutfit,portrait,()=>saveOutfit());
if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>{if(!byId("closet").hidden)drawClosetPortrait()}).observe(byId("doll").parentElement);
const guestProfileKey="stiny-guest-profile-v1";
async function profileRequest(url,data,context=gameAccount.scope()){
  await gameAccount.ready;gameAccount.assertScope(context);
  if(context.id)return gameAccount.profile(url,data,context);
  const profile=read(guestProfileKey);
  if(url==="/api/appearance"){
    if(data===undefined)return profile.outfit??null;
    profile.outfit=data;
  }else if(data===undefined){
    const ratings=Object.entries(profile.ratings??{});
    return url.includes("?ratings=1")?ratings.map(([level_id,stars])=>({level_id,stars})):ratings.map(([id])=>id);
  }else{
    profile.ratings??={};
    const previous=profile.ratings[data.id];
    profile.ratings[data.id]=Number.isInteger(data.stars)?Math.max(data.stars,previous??0):previous??null;
  }
  localStorage.setItem(guestProfileKey,JSON.stringify(profile));
  return {ok:true};
}
let outfitQueue=Promise.resolve(),outfitRevision=0,outfitOwner=null;
function saveOutfit(){
  const context=gameAccount.scope(),status=byId("outfit-status");
  if(!outfitOwner||!gameAccount.current(outfitOwner)){status.textContent="Nejdřív načti profil aktuálního účtu.";return;}
  const revision=++outfitRevision,snapshot=closet.snapshot();
  status.textContent="Ukládám…";
  outfitQueue=outfitQueue.then(async()=>{
    try{
      gameAccount.assertScope(context);
      await profileRequest("/api/appearance",snapshot,context);
      if(revision===outfitRevision&&gameAccount.current(context))status.textContent=context.id?"Uloženo do účtu":"Uloženo v tomto prohlížeči";
    }catch{
      if(revision===outfitRevision&&gameAccount.current(context))status.textContent="Uložení selhalo. Zkus to znovu.";
    }
  });
}
byId("save-outfit").onclick=saveOutfit;
async function loadOutfit(){
  const revision=++outfitRevision;
  outfitOwner=null;
  closet.restore(null).catch(console.error);
  byId("outfit-status").textContent="Načítám profil…";
  await gameAccount.ready;
  if(outfitRevision!==revision)return;
  const context=gameAccount.scope();
  try{
    const saved=await profileRequest("/api/appearance",undefined,context);
    if(outfitRevision!==revision||!gameAccount.current(context))return;
    await closet.restore(saved);if(outfitRevision!==revision||!gameAccount.current(context))return;outfitOwner=context;
    byId("outfit-status").textContent="";
  }catch{if(outfitRevision===revision&&gameAccount.current(context))byId("outfit-status").textContent="Profil se nepodařilo načíst. Otevři hru znovu.";}
}
loadOutfit();
window.addEventListener("game-account-change",()=>{outfitQueue=Promise.resolve();loadOutfit();});
const motion=byId("motion");
motion.checked=Boolean(settings.motion);
document.body.classList.toggle("reduce",motion.checked);
motion.onchange=()=>{
  settings.motion=motion.checked;
  document.body.classList.toggle("reduce",motion.checked);
  remember("stiny-settings",settings);
};
const effects=byId("effects");
effects.value=settings.effects??80;
effects.oninput=()=>{byId("volume").textContent=effects.value+" %";settings.effects=Number(effects.value);gameAudio.setVolume("effects",settings.effects);remember("stiny-settings",settings);};
effects.oninput();
for(const channel of ["ambient","weather","music"]){
  const input=byId("sound-"+channel),text=byId("sound-"+channel+"-value");
  input.value=gameAudio.mix[channel];
  input.oninput=()=>{text.value=input.value+" %";gameAudio.setVolume(channel,Number(input.value));};
  input.oninput();
}
let audio;
document.addEventListener("click",event=>{
  if(!event.target.closest("button")||!Number(effects.value))return;
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  audio??=new Audio();audio.resume().catch(()=>{});
  const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  tone.frequency.setValueAtTime(420,now);tone.frequency.exponentialRampToValueAtTime(580,now+.065);
  gain.gain.setValueAtTime(Number(effects.value)*.0004,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.09);
  tone.connect(gain);gain.connect(audio.destination);tone.start();tone.stop(now+.1);
});
const mapScroll=byId("map-scroll"),mapTrack=byId("map-track");
const releasesUrl="/hra/api/releases";
const mapWorldPicker=byId("map-world");
const mapBackgrounds=["rooftops","waterworks","glasshouse","factory","cave","rainCity","harbor","winterStation","magicForest","observatory"];
let mapWorld=1,mapReleases=[],mapCompleted=new Map(),mapLoad=0;
const numberOnMap=(world,slot)=>(world-1)*10+slot;
const worldName=world=>world===1?"Svět 1 · Noční střechy":"Svět "+world;
const levelAt=(world,slot)=>readReleases("?world="+world+"&slot="+slot);
async function readReleases(query=""){
  const response=await fetch(releasesUrl+query+(gameLanguage==="en"?(query?"&":"?")+"lang=en":""),{credentials:"include",cache:"no-store"});
  if(!response.ok)throw new Error("Vydané levely se nepodařilo načíst. Zkus mapu otevřít znovu.");
  return response.json();
}
async function refreshReleasedLevels(){
  if(typeof studioRuntimeRefresh==="function")void studioRuntimeRefresh();
  const status=byId("map-status"),request=++mapLoad;
  await gameAccount.ready;
  if(request!==mapLoad)return;
  const context=gameAccount.scope();
  status.hidden=true;
  try{
    const [rows,progress]=await Promise.all([
      readReleases("?world=all"),profileRequest("/hra/api/progress?ratings=1",undefined,context).catch(()=>null)
    ]);
    if(request!==mapLoad||!gameAccount.current(context))return;
    mapReleases=rows;
    mapCompleted=new Map((progress??[]).map(row=>[row.level_id,row.stars]));
    const worlds=[...new Set([1,...rows.map(row=>row.world)])].sort((a,b)=>a-b);
    mapWorldPicker.replaceChildren(...worlds.map(world=>new Option(worldName(world),String(world))));
    mapWorldPicker.hidden=worlds.length===1;
    updateMapWorld(worlds.includes(mapWorld)?mapWorld:1,false);
  }catch{
    if(request!==mapLoad||!gameAccount.current(context))return;
    status.textContent="Vydané levely se nepodařilo načíst.";
    status.hidden=false;
  }
}
function updateMapWorld(world,resetScroll=true){
  mapWorld=world;mapWorldPicker.value=String(world);
  mapTrack.classList.toggle("map-with-training",world===1);
  trainingNode.hidden=world!==1;
  trainingNode.setAttribute("aria-label","0 · Výcvik ovládání");
  byId("map").querySelector(".map-board").style.setProperty("--map-background","url(/panacek-testeditor/hrat/assets/backgrounds/"+mapBackgrounds[world-1]+".webp)");
  for(const [i,node] of mapNodes.entries()){
    const slot=i+1,number=numberOnMap(world,slot);
    const row=mapReleases.find(item=>item.world===world&&item.slot===slot);
    node.firstChild.textContent=String(number);
    node.querySelector(".map-lock").hidden=Boolean(row);
    const done=Boolean(row&&mapCompleted.has(row.level_id));
    const rating=row?mapCompleted.get(row.level_id):null;
    const rated=Number.isInteger(rating);
    const stars=node.querySelector(".map-stars");
    stars.hidden=!rated;
    for(const [index,star] of Array.from(stars.children).entries())star.classList.toggle("earned",index<rating);
    node.querySelector(".map-completed").hidden=!done||rated;
    node.setAttribute("aria-label",row?number+" · "+row.name+(done?" · dokončeno":"")+(rated?" · "+rating+" ze 3 hvězd":""):"Level "+number+" – zamčeno");
    node.title=row?.name||"";
    if(resetScroll)node.setAttribute("aria-pressed",String(i===0));
  }
  worldGate.disabled=!mapReleases.some(row=>row.world>world);
  if(resetScroll)mapScroll.scrollLeft=0;
}
mapWorldPicker.onchange=()=>updateMapWorld(Number(mapWorldPicker.value));
const lock='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 11V8a4 4 0 0 1 8 0v3"/><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M12 14v3"/></svg>';
const mapNodes=Array.from({length:10},(_,i)=>{
  const title="Level "+(i+1);
  const node=button(i+1,async()=>{
    if(suppressMapClick)return;
    mapNodes.forEach(item=>item.setAttribute("aria-pressed",String(item===node)));
    const world=mapWorld,context=gameAccount.scope();
    if(!mapReleases.some(row=>row.world===world&&row.slot===i+1))return;
    const status=byId("map-status");
    try{
      node.disabled=true;
      const snapshot=await levelAt(world,i+1);
      if(!byId("map").hidden&&mapWorld===world&&gameAccount.current(context))start(world,i+1,snapshot,false,context);
    }catch{
      status.textContent="Level už není dostupný nebo se ho nepodařilo načíst.";
      status.hidden=false;
    }finally{node.disabled=false;}
  });
  node.className="map-node";
  node.setAttribute("aria-label",title+" – zamčeno");
  node.setAttribute("aria-pressed",String(i===0));
  const badge=document.createElement("span");badge.className="map-lock";badge.innerHTML=lock;node.append(badge);
  const done=document.createElement("span");done.className="map-lock map-completed";done.hidden=true;done.setAttribute("aria-hidden","true");done.textContent="✓";node.append(done);
  const stars=document.createElement("span");stars.className="map-stars";stars.hidden=true;stars.setAttribute("aria-hidden","true");
  stars.innerHTML=Array.from({length:3},()=>'<svg viewBox="0 0 100 100"><path d="'+completionStarPath+'"/></svg>').join("");
  node.append(stars);
  return node;
});
const worldGate=button("",()=>{
  if(suppressMapClick)return;
  const next=mapReleases.find(row=>row.world>mapWorld);
  if(next)updateMapWorld(next.world);
});
worldGate.className="map-world-gate";
worldGate.disabled=true;
worldGate.setAttribute("aria-label","Brána do dalšího světa");
const trainingNode=button("0",()=>{
  if(!suppressMapClick)startFirstTutorial();
});
trainingNode.className="map-node map-training-node";
const trainingLabel=document.createElement("small");
trainingLabel.textContent="Výcvik";trainingNode.append(trainingLabel);
mapTrack.append(trainingNode,...mapNodes,worldGate);
updateMapWorld(1,false);
const prev=byId("map-prev"),next=byId("map-next");
function mapArrows(){
  prev.disabled=mapScroll.scrollLeft<=1;
  next.disabled=mapScroll.scrollLeft+mapScroll.clientWidth>=mapScroll.scrollWidth-1;
}
const pageMap=direction=>mapScroll.scrollBy({left:direction*mapScroll.clientWidth*.8,behavior:settings.motion?"instant":"smooth"});
prev.onclick=()=>pageMap(-1);next.onclick=()=>pageMap(1);
mapScroll.addEventListener("scroll",mapArrows,{passive:true});
new ResizeObserver(mapArrows).observe(mapScroll);
let mapDrag,suppressMapClick=false;
function mapAxis(event){
  const sideways=matchMedia("(orientation: portrait) and (pointer: coarse)").matches;
  return sideways?event.clientY:event.clientX;
}
mapScroll.addEventListener("pointerdown",event=>{
  if(!event.isPrimary||event.button!==0)return;
  suppressMapClick=false;
  mapDrag={id:event.pointerId,start:mapAxis(event),left:mapScroll.scrollLeft};
});
mapScroll.addEventListener("pointermove",event=>{
  if(mapDrag?.id!==event.pointerId)return;
  const shift=mapAxis(event)-mapDrag.start;
  if(!suppressMapClick&&Math.abs(shift)<7)return;
  if(!suppressMapClick)mapScroll.setPointerCapture(event.pointerId);
  suppressMapClick=true;
  mapScroll.scrollLeft=mapDrag.left-shift;
});
function endMapDrag(event){
  if(mapDrag?.id!==event.pointerId)return;
  mapDrag=null;
  setTimeout(()=>{if(!mapDrag)suppressMapClick=false;},0);
}
mapScroll.addEventListener("pointerup",endMapDrag);
mapScroll.addEventListener("pointercancel",endMapDrag);
mapScroll.addEventListener("pointerleave",event=>{if(!suppressMapClick)endMapDrag(event);});
let run=null,runScope=null,levelId,levelWorld,releasedSnapshot,pressed={},jump=false,slidePressed=false,use=false,switchPressed=false,climbPressed=false,anchorPressed=false,throwPressed=false,wandPressed=false,frame=0,last=0;
const playScreen=byId("play"),overviewButton=byId("level-overview");
let firstTutorialSession=null;
const trainingPreview=new URLSearchParams(location.search).get("nacvik")==="editor"&&window.parent!==window;
let previewTrainingSource=null;
const trainingCard=byId("first-tutorial-card");
const trainingKeys={left:"←",right:"→",up:"↑ / mezerník",down:"↓",slide:"Shift",
  climb:"W",switch:"Q",anchor:"T",use:"E",dropHose:"R",throw:"F",wand:"S",
  overview:"M",pause:"Esc",resume:"Esc"};
let highlightedTrainingControls=[];

function trainingControl(action){
  if(action==="overview")return overviewButton;
  if(action==="pause")return pauseButton;
  if(action==="resume")return byId("pause-continue");
  if(action==="checkpoint")return byId("pause-checkpoint");
  if(action==="gear"||action==="collectibles")return playScreen.querySelector('[data-pocket="'+action+'"]');
  return playScreen.querySelector('[data-key="'+action+'"]');
}
function paintTrainingLesson(){
  for(const control of highlightedTrainingControls)control.classList.remove("training-highlight");
  const lesson=firstTutorialSession?.steps[firstTutorialSession.index];
  trainingCard.hidden=!lesson;
  highlightedTrainingControls=[];
  if(!lesson)return;
  const mobile=signTouchViewport.matches;
  const key=byId("first-tutorial-key");
  const actions=[lesson.action,lesson.also].filter(Boolean);
  key.textContent=actions.map(action=>trainingKeys[action]).filter(Boolean).map(gameText).join(" + ");
  key.hidden=mobile||!key.textContent;
  byId("first-tutorial-title").textContent=lesson.name;
  byId("first-tutorial-text").textContent=lesson.text;
  const hudActions=new Set(["pause","resume","checkpoint","gear","collectibles","overview"]);
  highlightedTrainingControls=actions.filter(action=>mobile||hudActions.has(action)).map(trainingControl).filter(Boolean);
  if(!key.hidden)highlightedTrainingControls.push(key);
  for(const control of highlightedTrainingControls)control.classList.add("training-highlight");
}
function trainingEvent(event){
  if(firstTutorialSession&&advanceFirstTutorial(firstTutorialSession,event))paintTrainingLesson();
}
async function startFirstTutorial(){
  const navigation=++playNavigation;
  let source=firstTutorialSession?.source;
  if(!source){
    try{
      const response=await fetch(releasesUrl+"?tutorial=1"+(gameLanguage==="en"?"&lang=en":""),{credentials:"include",cache:"no-store",signal:AbortSignal.timeout(6000)});
      if(response.ok){
        const published=await response.json();
        if(!trainingProblem(published.level))source=published;
      }
    }catch{}
  }
  if(navigation!==playNavigation)return;
  playFirstTutorial(source??{level:firstTutorialLevel(),name:"Výcvik Panáčka a Stínu"});
}
function reportLevelCompatibility(error){
  if(error.code!=="LEVEL_UNSUPPORTED")throw error;
  const status=byId(!byId("home").hidden?"continue-status":!byId("map").hidden?"map-status":"checkpoint-sync");
  status.textContent=error.message;status.hidden=false;
}
function playFirstTutorial(source){
  let level;
  try{level=editorNormalizeLevel(source.level);}catch(error){reportLevelCompatibility(error);return;}
  ++playNavigation;
  show("play");
  levelId=0;levelWorld=1;releasedSnapshot=null;
  run=new EditorLevelRuntime(level);runScope=gameAccount.scope();
  firstTutorialSession={run,index:0,goalX:run.level.goal.x,steps:run.level.training.steps,source};
  run.level.goal.x=-200;
  prepareFirstTutorial(firstTutorialSession);
  last=0;
  clearPlayInput();
  activeCheckpoint=null;savedCheckpointId=null;
  byId("end").hidden=true;byId("progress-status").hidden=true;byId("save-progress").hidden=true;
  byId("checkpoint-sync").textContent="";
  switchNotice.hidden=true;
  updateEditorSignCard(playSign,null);
  updatePlayPockets();
  paintTrainingLesson();
  byId("world").focus({preventScroll:true});
  frame=requestAnimationFrame(draw);
}
if(trainingPreview){
  window.addEventListener("message",event=>{
    if(event.source!==window.parent||event.origin!==location.origin||event.data?.type!=="stiny-training-draft")return;
    if(trainingProblem(event.data.level))return;
    previewTrainingSource={level:event.data.level,name:event.data.name};
    playFirstTutorial(previewTrainingSource);
  });
  window.parent.postMessage({type:"stiny-training-ready"},location.origin);
}

let overview=false;
const playPocket=byId("play-pocket"),pocketButtons=[...playScreen.querySelectorAll("[data-pocket]")];
const pocketBackground=[byId("world"),playScreen.querySelector(".hud"),playScreen.querySelector(".touch")];
let pocketState;
function clearPlayInput(){
  pressed={};jump=false;slidePressed=false;use=false;switchPressed=false;climbPressed=false;anchorPressed=false;throwPressed=false;wandPressed=false;
  last=0;
}
function updatePlayPockets(){
  if(pocketState?.run===run&&pocketState.collected===run.collected.size&&pocketState.spent===run.spentPower.size&&pocketState.matchUsage===run.matchUsage)return;
  const groups=gameInventory(run);
  pocketState={run,collected:run.collected.size,spent:run.spentPower.size,matchUsage:run.matchUsage};
  for(const button of pocketButtons){
    renderGamePocket(button,groups[button.dataset.pocket],run.level.setting);
  }
}
function openPlayPocket(group){
  if(!run||overview||!byId("end").hidden)return;
  clearPlayInput();
  const gear=group==="gear",items=gameInventory(run)[group];
  byId("play-pocket-title").textContent=gear?"Pomůcky":"Sběratelské předměty";
  const empty=byId("play-pocket-empty");
  empty.hidden=items.length>0;
  empty.textContent=gear?"Zatím nemáš žádné vybavení.":"V tomto levelu zatím nemáš žádné sběratelské předměty.";
  renderGameInventory(byId("play-pocket-items"),items,run.level.setting,()=>{
    playPocket.close();
    throwPressed=true;
  });
  playPocket.show();
  trainingEvent(group);
  for(const element of pocketBackground)element.inert=true;
  byId("close-pocket").focus({preventScroll:true});
}
for(const button of pocketButtons)button.onclick=()=>openPlayPocket(button.dataset.pocket);
byId("close-pocket").onclick=()=>playPocket.close();
playPocket.addEventListener("close",()=>{
  for(const element of pocketBackground)element.inert=false;
  if(run)byId("world").focus({preventScroll:true});
});
const pausePanel=byId("pause-panel"),pauseButton=byId("pause-button");
const pauseBackground=[...pocketBackground,pauseButton];
let savedCheckpointId=null,activeCheckpoint=null,closetFromPause=false;
let playNavigation=0,checkpointQueue=Promise.resolve(),checkpointState=null;
const checkpointConflictMessage="Checkpointy se liší. Hraješ z místní kopie; postup v účtu zůstane nedotčený.";
const checkpointUnknownMessage="Postup v účtu nelze ověřit. Checkpoint zůstane v tomto zařízení.";
async function updateAccountCheckpoint(snapshot,method,body,context=runScope??gameAccount.scope(),state=checkpointState){
  const playing=run,status=byId("checkpoint-sync");
  await gameAccount.ready;
  if(!gameAccount.current(context))return false;
  const storage=gameAccount.localCheckpoints(context);
  const previous=state?.local??null;
  if(!context.id){
    if(method==="DELETE")return clearGameCheckpoint(storage,snapshot,previous);
    const localSaved=readGameCheckpoint(storage,snapshot)===body;
    if(run===playing)status.textContent=localSaved?"Checkpoint uložený v tomto prohlížeči.":"Checkpoint se nepodařilo uložit v prohlížeči.";
    return localSaved;
  }
  checkpointQueue=checkpointQueue.then(async()=>{
    try{
      gameAccount.assertScope(context);
      if(!state||state.conflict||state.expected===undefined)throw Object.assign(new Error(),{code:state?.conflict?"CHECKPOINT_CONFLICT":"CHECKPOINT_UNKNOWN"});
      const result=await gameAccount.checkpoint(snapshot,method,body,context,state.expected);
      gameAccount.assertScope(context);
      state.expected=checkpointToken(result);
      if(method==="DELETE")clearGameCheckpoint(storage,snapshot,previous);
      else acknowledgeGameCheckpoint(storage,snapshot,body);
      if(run===playing&&checkpointState===state)status.textContent=method==="PUT"?"Checkpoint uložený k účtu.":"";
      return true;
    }catch(error){
      if(state&&error.code==="CHECKPOINT_CONFLICT")state.conflict=true;
      if(run===playing&&gameAccount.current(context)&&checkpointState===state)status.textContent=
        error.code==="CHECKPOINT_CONFLICT"?checkpointConflictMessage:error.code==="CHECKPOINT_UNKNOWN"?checkpointUnknownMessage:method==="PUT"?
        (readGameCheckpoint(storage,snapshot)===body?"Checkpoint je v prohlížeči. Uložení k účtu selhalo.":"Checkpoint se nepodařilo uložit do zařízení ani k účtu."):"Checkpoint se nepodařilo smazat z účtu.";
      return false;
    }
  });
  return checkpointQueue;
}
async function loadAccountCheckpoint(snapshot,context=gameAccount.scope()){
  await gameAccount.ready;gameAccount.assertScope(context);
  const storage=gameAccount.localCheckpoints(context);
  let local=readGameCheckpoint(storage,snapshot);
  if(!context.id)return {value:local,synced:false,state:{local}};
  try{
    await checkpointQueue;gameAccount.assertScope(context);
    const row=await gameAccount.checkpoint(snapshot,undefined,undefined,context);
    gameAccount.assertScope(context);
    // Re-read after the network round trip; a second tab may have saved.
    local=readGameCheckpoint(storage,snapshot);
    const choice=chooseGameCheckpoint(local,row,snapshot,checkpointWasAcknowledged(storage,snapshot,local));
    const state={local,expected:choice.expected,conflict:choice.conflict,cloud:row?.revision===snapshot.revision?row.checkpoint:null};
    if(choice.synced&&choice.value){
      if(cacheGameCheckpoint(storage,snapshot,choice.value,local)){
        state.local=choice.value;acknowledgeGameCheckpoint(storage,snapshot,choice.value);
      }else if(readGameCheckpoint(storage,snapshot)!==local)state.conflict=true;
    }else if(!choice.conflict&&!choice.value&&local&&checkpointWasAcknowledged(storage,snapshot,local)){
      if(clearGameCheckpoint(storage,snapshot,local))state.local=null;
    }
    if(choice.retry){
      try{
        const result=await gameAccount.checkpoint(snapshot,"PUT",choice.value,context,state.expected);
        state.expected=checkpointToken(result);
        acknowledgeGameCheckpoint(storage,snapshot,choice.value);choice.synced=true;
      }catch(error){
        gameAccount.assertScope(context);
        if(error.code==="CHECKPOINT_CONFLICT")state.conflict=true;
      }
    }
    return {value:choice.value,synced:choice.synced,state};
  }catch(error){gameAccount.assertScope(context);local=readGameCheckpoint(storage,snapshot);return {value:local,synced:false,state:{local,expected:undefined,conflict:false}};}
}

const checkpointChoice=byId("checkpoint-choice");
function pickCheckpoint(title,description,options){
  if(checkpointChoice.open)checkpointChoice.close();
  byId("checkpoint-choice-title").textContent=title;
  byId("checkpoint-choice-description").textContent=description;
  const actions=byId("checkpoint-choice-actions");actions.replaceChildren();
  return new Promise(resolve=>{
    let selection=null;
    checkpointChoice.addEventListener("close",()=>resolve(selection),{once:true});
    for(const option of options){
      const control=button(option.label,()=>{selection=option.value;checkpointChoice.close();});
      control.type="button";actions.append(control);
    }
    const cancel=button("Zrušit",()=>checkpointChoice.close());cancel.type="button";actions.append(cancel);
    checkpointChoice.showModal();
  });
}
function checkpointCopies(snapshot,context=gameAccount.scope()){
  return gameCheckpointRecoveries(gameAccount.localCheckpoints(context),snapshot);
}
function showRestartConfirmation(active){
  byId("pause-actions").hidden=active;
  byId("pause-confirm").hidden=!active;
  byId("pause-restart-message").textContent=checkpointState?.conflict?
    "Začít v tomto zařízení znovu? Místní checkpoint se přesune do záloh. Postup v účtu zůstane nedotčený.":
    "Začít level znovu? Uložený checkpoint tohoto levelu se smaže.";
  byId(active?"pause-restart-no":"pause-continue").focus({preventScroll:true});
}
function resumePlay(){
  pausePanel.close();
  trainingEvent("resume");
  clearPlayInput();
  for(const element of pauseBackground)element.inert=false;
  byId("world").focus({preventScroll:true});
}
pauseButton.onclick=()=>{
  if(!run||playPocket.open||pausePanel.open||!byId("end").hidden)return;
  clearPlayInput();
  pausePanel.show();
  for(const element of pauseBackground)element.inert=true;
  byId("pause-checkpoint").disabled=!(firstTutorialSession?run.checkpointId:activeCheckpoint);
  byId("pause-checkpoint-recovery").hidden=firstTutorialSession||!releasedSnapshot||!checkpointCopies(releasedSnapshot,runScope).length;
  showRestartConfirmation(false);
  trainingEvent("pause");
};
byId("pause-checkpoint").onclick=rewindCheckpoint;
byId("pause-checkpoint-recovery").onclick=async()=>{
  const context=runScope,snapshot=releasedSnapshot,playing=run;
  if(!snapshot||!gameAccount.current(context))return;
  const copies=checkpointCopies(snapshot,context);
  const selected=await pickCheckpoint("Místní zálohy checkpointu","Vybraná kopie se obnoví jen v tomto zařízení. Postup v účtu zůstane nedotčený.",
    copies.map((value,i)=>{const seconds=Math.floor(JSON.parse(value)?.fields?.time??0);return {label:"Záložní kopie "+(i+1)+" · "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"),value};}));
  if(selected&&run===playing&&gameAccount.current(context))start(levelWorld,levelId,snapshot,false,context,selected);
};
byId("result-checkpoint").onclick=rewindCheckpoint;
byId("pause-continue").onclick=resumePlay;
byId("pause-restart").onclick=()=>showRestartConfirmation(true);
byId("pause-restart-no").onclick=()=>showRestartConfirmation(false);
byId("pause-restart-yes").onclick=()=>firstTutorialSession?startFirstTutorial():start(levelWorld,levelId,releasedSnapshot,true);
byId("pause-map").onclick=()=>show("map");
byId("pause-home").onclick=()=>show("home");
byId("pause-closet").onclick=()=>{
  closetFromPause=true;
  cancelAnimationFrame(frame);
  playScreen.hidden=true;
  byId("closet").hidden=false;
  byId("closet-back").focus({preventScroll:true});
};
function setLevelOverview(active){
  overview=active;
  playScreen.classList.toggle("show-level-overview",active);
  overviewButton.setAttribute("aria-pressed",String(active));
  overviewButton.textContent=active?"Zpět ke hře":"Celý level";
  clearPlayInput();
}
overviewButton.onclick=()=>{
  if(!run||!byId("end").hidden)return;
  setLevelOverview(!overview);
  trainingEvent(overview?"overview":"overview-back");
  if(!overview)byId("world").focus({preventScroll:true});
};
function show(screen){if(screen==="map")screen="home";
  if(screen==="play")gameArtGate?.cover();
  if(previewTrainingSource&&screen!=="play"){
    window.parent.postMessage({type:"stiny-training-close"},location.origin);
    return;
  }
  if(screen!=="play")gameAudio.stop();
  playNavigation++;
  if(playPocket.open)playPocket.close();
  if(pausePanel.open)pausePanel.close();
  for(const element of pauseBackground)element.inert=false;
  closetFromPause=false;
  cancelAnimationFrame(frame);
  if(pausePanel.open)resumePlay();
  run=null;runScope=null;pocketState=null;firstTutorialSession=null;paintTrainingLesson();setLevelOverview(false);
  for(const s of byId("shell").children)s.hidden=s.id!==screen;
  if(screen==="closet")requestAnimationFrame(drawClosetPortrait);
  if(screen==="map")refreshReleasedLevels();
  if(screen==="control-layout")openControlLayout();
}
window.addEventListener("game-account-change",()=>{
  ++playNavigation;++mapLoad;checkpointQueue=Promise.resolve();checkpointState=null;
  if(checkpointChoice.open)checkpointChoice.close();
  mapCompleted=new Map();
  if(run||closetFromPause||!byId("control-layout").hidden){
    if(!trainingPreview){
      show("home");
      const status=byId("continue-status");
      status.textContent="Účet se změnil. Uložený postup zůstává u původního účtu.";status.hidden=false;
    }
  }
  if(!byId("map").hidden){updateMapWorld(mapWorld,false);refreshReleasedLevels();}
  byId("profile-resume").hidden=true;
});
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>show(b.dataset.go));
byId("closet-back").onclick=()=>{
  if(!closetFromPause){show("home");return;}
  closetFromPause=false;
  byId("closet").hidden=true;
  playScreen.hidden=false;
  byId("pause-continue").focus({preventScroll:true});
  frame=requestAnimationFrame(draw);
};
const continueGame=byId("continue-game"),continueStatus=byId("continue-status");
continueGame.onclick=startFirstTutorial;
const profileDialog=byId("account-dialog"), profileResume=byId("profile-resume");
byId("profile-closet").onclick=()=>{
  profileDialog.close();
  show("closet");
};
let profileRequestSequence=0;
window.addEventListener("game-profile-open",async()=>{
  const sequence=++profileRequestSequence, context=gameAccount.scope();
  const current=()=>profileDialog.open&&sequence===profileRequestSequence&&gameAccount.current(context);
  const stats=["profile-completed","profile-stars","profile-perfect"].map(byId);
  const status=byId("profile-resume-status");
  stats.forEach(field=>field.textContent="…");
  profileResume.hidden=true;
  status.textContent="Načítám postup…";

  const ratings=profileRequest("/hra/api/progress?ratings=1",undefined,context).then(rows=>{
    if(!current())return;
    const stars=rows.map(row=>row.stars);
    [rows.length,stars.reduce((total,value)=>total+(value??0),0),stars.filter(value=>value===3).length]
      .forEach((value,index)=>stats[index].textContent=String(value));
  }).catch(()=>{
    if(current())stats.forEach(field=>field.textContent="—");
  });
  try{
    const [releases, revisions]=await Promise.all([
      readReleases("?world=all"),gameAccount.checkpointRevisions(context)
    ]);
    if(!current())return;
    const storage=gameAccount.localCheckpoints(context);
    const candidates=releases.filter(row=>revisions.has(row.level_id)||readGameCheckpoint(storage,{id:row.level_id}));
    for(const row of candidates){
      const snapshot=await levelAt(row.world,row.slot);
      if(!current())return;
      let localRevision;
      try{localRevision=JSON.parse(readGameCheckpoint(storage,snapshot))?.revision;}catch{}
      if(revisions.get(snapshot.id)!==snapshot.revision&&localRevision!==snapshot.revision)continue;
      status.textContent=row.name+" · uložený checkpoint";
      profileResume.hidden=false;
      profileResume.onclick=()=>{
        if(!current())return;
        profileDialog.close();
        start(row.world,row.slot,snapshot,false,context);
      };
      return;
    }
    status.textContent="Zatím nemáš uložený checkpoint.";
  }catch{
    if(current())status.textContent="Rozehraný level se nepodařilo načíst.";
  }finally{await ratings;}
});
profileDialog.addEventListener("close",()=>{profileRequestSequence++;});
async function start(world,id,snapshot,fromBeginning=false,context=gameAccount.scope(),recoveryValue=null){
  // Validate before deleting a checkpoint, navigating or starting a runtime.
  const navigation=++playNavigation;
  let level;
  try{level=editorNormalizeLevel(snapshot.level);}catch(error){reportLevelCompatibility(error);return;}
  let saved;
  try{
    await gameAccount.ready;gameAccount.assertScope(context);
    if(fromBeginning){
      // A restart may remove only the checkpoint observed by this run.
      const state=run&&releasedSnapshot?.id===snapshot.id?checkpointState:(await loadAccountCheckpoint(snapshot,context)).state;
      if(state?.conflict&&context.id){
        const storage=gameAccount.localCheckpoints(context);
        if(!replaceLocalCheckpointWithBackup(storage,snapshot,state.local,null)){
          byId("checkpoint-sync").textContent="Místní zálohu se nepodařilo vytvořit. Obě verze zůstávají beze změny.";
          showRestartConfirmation(false);return;
        }
        saved={state:{...state,local:null,conflict:true}};
      }else if(!await updateAccountCheckpoint(snapshot,"DELETE",undefined,context,state)){
        if(run&&(state?.conflict||state?.expected===undefined))showRestartConfirmation(false);
        return;
      }else saved={state:{local:readGameCheckpoint(gameAccount.localCheckpoints(context),snapshot),expected:state?.expected??null}};
    }else saved=await loadAccountCheckpoint(snapshot,context);
    if(navigation!==playNavigation||!gameAccount.current(context))return;
    if(recoveryValue){
      const storage=gameAccount.localCheckpoints(context),state=saved.state;
      // Validate a backup against the actual level before moving any local data.
      if(!restoreGameCheckpoint(recoveryValue,snapshot,new EditorLevelRuntime(editorNormalizeLevel(snapshot.level)))){
        byId("checkpoint-sync").textContent="Místní zálohu se nepodařilo obnovit.";return;
      }
      const value=stampGameCheckpoint(recoveryValue,undefined);
      if(!replaceLocalCheckpointWithBackup(storage,snapshot,state.local,value)){
        byId("checkpoint-sync").textContent="Místní zálohu se nepodařilo obnovit.";return;
      }
      saved={value,synced:false,state:{...state,local:value,conflict:Boolean(context.id)}};
    }else if(!fromBeginning&&saved?.state?.conflict){
      const state=saved.state,choice=await pickCheckpoint("Dvě verze checkpointu",
        "Místní a cloudový postup se liší. Vyber, odkud chceš pokračovat. Při použití účtu zůstane místní kopie v zálohách.",
        [{label:"Pokračovat z místní kopie",value:"local"},{label:"Pokračovat podle účtu",value:"cloud"}]);
      if(!choice||navigation!==playNavigation||!gameAccount.current(context))return;
      if(choice==="cloud"){
        const storage=gameAccount.localCheckpoints(context);
        if(!replaceLocalCheckpointWithBackup(storage,snapshot,state.local,state.cloud)){
          const status=byId(!byId("map").hidden?"map-status":!byId("home").hidden?"continue-status":"checkpoint-sync");
          status.textContent="Místní zálohu se nepodařilo vytvořit. Obě verze zůstávají beze změny.";status.hidden=false;return;
        }
        if(state.cloud)acknowledgeGameCheckpoint(storage,snapshot,state.cloud);
        saved={value:state.cloud,synced:Boolean(state.cloud),state:{...state,local:state.cloud,conflict:false}};
      }
    }
  }catch(error){if(error.code==="ACCOUNT_CHANGED")return;throw error;}
  mapWorld=levelWorld=world;
  show("play");levelId=id;releasedSnapshot=snapshot;last=0;jump=false;slidePressed=false;use=false;switchPressed=false;climbPressed=false;anchorPressed=false;byId("end").hidden=true;byId("progress-status").hidden=true;byId("save-progress").hidden=true;
  switchNotice.hidden=true;
  updateEditorSignCard(playSign,null);
  run=new EditorLevelRuntime(level);runScope=context;checkpointState=saved?.state??null;
  const resumed=restoreGameCheckpoint(saved?.value,snapshot,run);
  byId("checkpoint-sync").textContent=checkpointState?.conflict?checkpointConflictMessage:
    context.id&&checkpointState?.expected===undefined?checkpointUnknownMessage:
    resumed?(saved.synced?"Checkpoint uložený k účtu.":"Checkpoint načtený z tohoto zařízení."):"";
  savedCheckpointId=run.checkpointId??null;
  activeCheckpoint=resumed?saved.value:null;
  updatePlayPockets();byId("world").focus({preventScroll:true});frame=requestAnimationFrame(draw);
}
function rewindCheckpoint(){
  if(firstTutorialSession&&run?.checkpointId){
    const spawn={...run.spawn};
    run.switchCharacter(true);
    run.teleportForTest(spawn);
    Object.assign(run.actors[1],{x:run.actor.x+48,y:run.actor.y,renderY:run.actor.y,grounded:true,vx:0,vy:0,ropeClimb:null,surface:null});
    trainingEvent("checkpoint");
    resumePlay();
    return;
  }

  if(!activeCheckpoint||!releasedSnapshot||!run||run.won)return;
  let restored;
  try{restored=new EditorLevelRuntime(editorNormalizeLevel(releasedSnapshot.level));}catch(error){reportLevelCompatibility(error);return;}
  if(!restoreGameCheckpoint(activeCheckpoint,releasedSnapshot,restored))return;
  const ended=!byId("end").hidden;
  run=restored;
  byId("end").hidden=true;
  last=0;
  if(pausePanel.open)resumePlay();
  else{
    clearPlayInput();
    byId("world").focus({preventScroll:true});
  }
  updateEditorSignCard(playSign,null);
  updatePlayPockets();
  if(ended)frame=requestAnimationFrame(draw);
}
byId("retry").onclick=()=>firstTutorialSession?startFirstTutorial():start(levelWorld,levelId,releasedSnapshot,Boolean(activeCheckpoint&&!run?.won));
function control(key,active){
  if((overview||playPocket.open||pausePanel.open)&&active)return;
  pressed[key]=active;if(active&&key==="up")jump=true;if(active&&key==="slide")slidePressed=true;if(active&&key==="use")use=true;if(active&&key==="switch")switchPressed=true;if(active&&key==="climb")climbPressed=true;if(active&&key==="anchor")anchorPressed=true;if(active&&key==="dropHose")run?.dropHose();if(active&&key==="throw")throwPressed=true;if(active&&key==="wand")wandPressed=true;
}
const anchorButton=byId("play").querySelector('[data-key="anchor"]');
const signTouchViewport=matchMedia("(pointer: coarse)");
signTouchViewport.addEventListener("change",paintTrainingLesson);
const wandButton=byId("play").querySelector('[data-key="wand"]');
const useButton=byId("play").querySelector('[data-key="use"]');
const hoseButton=byId("play").querySelector('[data-key="dropHose"]');
const throwButton=byId("play").querySelector('[data-key="throw"]');
const ropeButton=byId("play").querySelector('[data-key="climb"]');
const switchButton=byId("play").querySelector('[data-key="switch"]');
const switchNotice=byId("switch-notice"),playSign=byId("play-sign");
let switchNoticeTimer;
const canSwitch=()=>run?.level.shadow&&run.level.companionMode==="switch";
const keys={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",Space:"up",ArrowDown:"down",ShiftLeft:"slide",ShiftRight:"slide",KeyE:"use",KeyQ:"switch",KeyW:"climb",KeyT:"anchor",KeyR:"dropHose",KeyF:"throw",KeyS:"wand"};
window.addEventListener("keydown",e=>{
  if(playPocket.open){
    if(e.code==="Escape"){e.preventDefault();playPocket.close();}
    return;
  }
  if(closetFromPause)return;
  if(!run||!byId("end").hidden)return;
  if(e.code==="Escape"){
    e.preventDefault();
    if(e.repeat)return;
    if(pausePanel.open){
      if(byId("pause-confirm").hidden)resumePlay();
      else showRestartConfirmation(false);
    }else if(overview)overviewButton.click();
    else pauseButton.click();
    return;
  }
  if(pausePanel.open)return;
  if(e.code==="KeyM"&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault();
    if(!e.repeat)overviewButton.click();
    return;
  }
  if(keys[e.code]&&!e.target.closest("input,textarea,select,[contenteditable]")&&
    (e.code!=="Space"||!e.target.closest("button"))){
    e.preventDefault();
    if(!e.repeat)control(keys[e.code],true);
  }
});
window.addEventListener("keyup",e=>{if(keys[e.code])control(keys[e.code],false);});
window.addEventListener("blur",clearPlayInput);
for(const event of ["selectstart","contextmenu"]){
  byId("shell").addEventListener(event,e=>e.preventDefault());
}
document.querySelectorAll("[data-key]").forEach(b=>{
  b.onpointerdown=e=>{
    e.preventDefault();
    if(b.disabled)return;
    if(b===switchButton&&!canSwitch()){
      switchNotice.textContent=run?.level.shadow?"Stín teď opakuje pohyb.":"Stín v této části ještě není aktivní.";
      switchNotice.hidden=false;
      clearTimeout(switchNoticeTimer);
      switchNoticeTimer=setTimeout(()=>{switchNotice.hidden=true;},2200);
      return;
    }
    b.setPointerCapture(e.pointerId);
    control(b.dataset.key,true);
  };
  b.onlostpointercapture=()=>control(b.dataset.key,false);
});
const playControls=byId("play").querySelector(".touch");
gameControlArt.apply(playControls);
const layoutPreview=byId("layout-preview");
const layoutSize=byId("layout-size");
const layoutAvailableOnly=byId("layout-available-only");
for(const button of playControls.querySelectorAll("[data-key]")){
  const slot=document.createElement("span");
  slot.className="control-slot";
  button.replaceWith(slot);
  slot.append(button);
}
layoutPreview.innerHTML=playControls.innerHTML;
for(const button of layoutPreview.querySelectorAll("[data-key]"))button.hidden=false;
anchorButton.hidden=true;
const touchLayoutKey="stiny-touch-layout";
const exportLayoutKey="stiny-touch-export";
let sharedTouchPreferences=sanitizeStinyTouchPreferences(stinyDefaultTouchPreferences);
let savedLayout={},draftLayout={},selectedControl=null,personalTouchLayout=false;
let touchRequest=0,touchChanges=0;
const layoutSave=byId("layout-save"),layoutStatus=byId("layout-status");
function storedGuestTouchLayout(){
  try{
    if(localStorage.getItem(touchLayoutKey)!==null)
      return sanitizeStinyTouchPreferences({layout:read(touchLayoutKey),availableOnly:read("stiny-settings").touchAvailableOnly});
  }catch{}
  return null;
}
function applyTouchPreferences(preferences){
  personalTouchLayout=Boolean(preferences);
  const applied=preferences??sharedTouchPreferences;
  savedLayout={...sharedTouchPreferences.layout,...applied.layout};
  settings.touchAvailableOnly=applied.availableOnly;
  applyControlLayout(playControls,savedLayout);
  remember(exportLayoutKey,{layout:savedLayout,availableOnly:applied.availableOnly});
}
function touchCacheKey(id){return "stiny-touch-profile:"+id;}
async function loadProfileTouchLayout(){
  const request=++touchRequest,change=touchChanges;
  await gameAccount.ready;
  if(request!==touchRequest||change!==touchChanges)return;
  const context=gameAccount.scope(),account=context.id;
  if(!account){applyTouchPreferences(storedGuestTouchLayout());return;}
  const cached=read(touchCacheKey(account)),valid=()=>request===touchRequest&&change===touchChanges&&gameAccount.current(context);
  applyTouchPreferences(cached.layout?sanitizeStinyTouchPreferences(cached):null);
  try{
    let preferences=await gameAccount.touchPreferences(undefined,{context});
    if(!valid())return;
    if(!preferences){
      const previous=cached.layout?cached:storedGuestTouchLayout();
      if(previous){
        await gameAccount.touchPreferences(previous,{ifMissing:true,context});
        preferences=await gameAccount.touchPreferences(undefined,{context});
      }
    }
    if(!valid()||!preferences)return;
    const normalized=sanitizeStinyTouchPreferences(preferences);
    remember(touchCacheKey(account),normalized);applyTouchPreferences(normalized);
  }catch{}
}
const guestLayoutAtStart=storedGuestTouchLayout();
applyTouchPreferences(guestLayoutAtStart);
window.addEventListener("game-account-change",loadProfileTouchLayout);
loadProfileTouchLayout();
fetch("/api/disconnected/api/touch-defaults",{credentials:"omit"})
  .then(response=>response.ok?response.json():null)
  .then(result=>{
    if(!result?.preferences)return;
    sharedTouchPreferences=sanitizeStinyTouchPreferences(result.preferences);
    if(!personalTouchLayout)applyTouchPreferences(null);
  }).catch(()=>{});

function applyControlLayout(container,layout){
  for(const button of container.querySelectorAll("[data-key]")){
    const entry=layout[button.dataset.key]||{};
    button.classList.toggle("positioned",Number.isFinite(entry.x)&&Number.isFinite(entry.y));
    button.style.setProperty("--x",(entry.x??0)*100+"%");
    button.style.setProperty("--y",(entry.y??0)*100+"%");
    button.style.width=button.style.height=entry.size?entry.size+"px":"";
    button.style.setProperty("--radius","calc("+(entry.size?entry.size+"px":"var(--default-control-size)")+" / 2 + 4px)");
  }
}
const touchActions=new WeakMap();
const useArtwork={
  chest:["chest","Otevřít truhlu"],
  waterTap:["tap","Ovládat kohoutek"],lever:["lever","Přepnout páku"],
  button:["button","Stisknout tlačítko"],timedButton:["button","Stisknout tlačítko"],
  keyGate:["key","Použít klíč"],cableInput:["plug","Připojit kabel"],socket:["plug","Použít zásuvku"],
  waterHose:["hose","Zvednout hadici"],ropePost:["rope","Přivázat lano"]
};

function touchActionsFor(runtime){
  let actions=touchActions.get(runtime);
  if(!actions){
    const objects=runtime.level.objects.filter(object=>object.enabled);
    const types=new Set(objects.map(object=>object.type));
    const use=objects.some(o=>o.type==="rope"&&o.ropePostId&&!o.ropePrebound)||runtime.level.blocks.some(b=>b.enabled&&(b.roleHide||b.roleStorage&&b.roleOpen||editorCarryEnabled(b)))||objects.some(object=>editorUseControllers.has(object.type)||object.type==="keyGate"||editorCarryEnabled(object)||
      editorFireStyle(object)&&object.fireIgniters?.length)||
      [...runtime.level.blocks,...objects.filter(object=>editorBreakableTypes.has(object.type))]
        .some(object=>object.enabled&&!object.breakOnSignal&&editorBreakInputs(object).some(method=>Object.hasOwn(editorToolNames,method)));
    actions={types,use,lastChecked:-Infinity,target:null,kind:"hand",label:"Použít"};
    touchActions.set(runtime,actions);
  }
  return actions;
}

function updateTouchAvailability(){
  const showUnavailable=!settings.touchAvailableOnly;
  const actions=touchActionsFor(run);
  anchorButton.disabled=!updateEditorShadowAnchorControl(anchorButton,run);
  ropeButton.disabled=!updateEditorRopeButton(ropeButton,run);
  for(const [button,type,available] of [
    [hoseButton,"waterHose",Boolean(run.heldHose())],
    [throwButton,"throwStone",Boolean(run.lastCollectedOfType("throwStone"))],
    [wandButton,"magicWand",Boolean(run.lastCollectedOfType("magicWand"))]
  ]){
    button.disabled=!available;
    button.hidden=!actions.types.has(type)||!available&&!showUnavailable;
  }
  switchButton.hidden=!canSwitch();
  if(actions.use&&run.time-actions.lastChecked>=.1){
    const target=run.useTarget();
    actions.lastChecked=run.time;
    actions.target=target;
    if(target?.cancelAction){[actions.kind,actions.label]=["hand","Přerušit akci"];}
    else if(target?.ropeAnchor){[actions.kind,actions.label]=["rope",run.spentPower.has(target.linked.id)?"Rozvázat lano":"Přivázat lano"];}
    else if(target?.carryAction){[actions.kind,actions.label]=["hand",target.carryAction==="lower"?"Položit bednu":"Zvednout bednu"];}
    else if(target?.breakTarget){
      const tool=editorBreakInputs(target.o).find(method=>run.tools.has(method));
      [actions.kind,actions.label]=[tool==="chainsaw"?"saw":"tool","Použít nářadí"];
    }else if(target&&editorFireStyle(target.o)){
      [actions.kind,actions.label]=["fire","Zapálit oheň"];
    }else{
      [actions.kind,actions.label]=useArtwork[target?.o.type]??["hand","Použít"];
    }
  }
  useButton.hidden=!actions.use||!showUnavailable&&!actions.target;
  const label=globalThis.gameText?.(actions.label)??actions.label;
  if(useButton.dataset.useIcon!==actions.kind){
    useButton.dataset.useIcon=actions.kind;
    useButton.innerHTML=gameControlArt.useGlyph(actions.kind);
  }
  if(useButton.getAttribute("aria-label")!==label){
    useButton.setAttribute("aria-label",label);
    useButton.title=label+" (E)";
  }
}

function selectControl(button){
  selectedControl=button;
  for(const option of layoutPreview.querySelectorAll("[data-key]")){
    option.setAttribute("aria-pressed",String(option===button));
  }
  layoutSize.disabled=!button;
  if(button)layoutSize.value=button.offsetWidth;
}
function openControlLayout(){
  controlDrag=null;layoutStatus.hidden=true;
  draftLayout=structuredClone(savedLayout);
  layoutAvailableOnly.checked=Boolean(settings.touchAvailableOnly);
  applyControlLayout(layoutPreview,draftLayout);
  selectControl(null);
}
function layoutPoint(clientX,clientY){
  const area=layoutPreview.getBoundingClientRect();
  if(matchMedia("(orientation: portrait) and (pointer: coarse)").matches){
    return [(clientY-area.top)/area.height,(area.right-clientX)/area.width];
  }
  return [(clientX-area.left)/area.width,(clientY-area.top)/area.height];
}
let controlDrag=null;
layoutPreview.addEventListener("pointerdown",event=>{
  const button=event.target.closest("[data-key]");
  if(!button||controlDrag||event.button!==0)return;
  event.preventDefault();
  selectControl(button);
  const rect=button.getBoundingClientRect();
  const [x,y]=layoutPoint(rect.left+rect.width/2,rect.top+rect.height/2);
  const [px,py]=layoutPoint(event.clientX,event.clientY);
  controlDrag={id:event.pointerId,key:button.dataset.key,dx:x-px,dy:y-py};
  // Keep capture on the preview while the button switches to absolute positioning.
  try{layoutPreview.setPointerCapture(event.pointerId);}catch{}
});
window.addEventListener("pointermove",event=>{
  if(controlDrag?.id!==event.pointerId)return;
  const [x,y]=layoutPoint(event.clientX,event.clientY);
  const {key,dx,dy}=controlDrag;
  draftLayout[key]={...draftLayout[key],x:Math.min(1,Math.max(0,x+dx)),y:Math.min(1,Math.max(0,y+dy))};
  applyControlLayout(layoutPreview,draftLayout);
});
function endControlDrag(event){
  if(controlDrag?.id===event.pointerId)controlDrag=null;
}
window.addEventListener("pointerup",endControlDrag);
window.addEventListener("pointercancel",endControlDrag);
window.addEventListener("blur",()=>{controlDrag=null;});
layoutPreview.addEventListener("lostpointercapture",event=>{
  if(event.target===layoutPreview)endControlDrag(event);
});
layoutPreview.addEventListener("click",event=>{
  const button=event.target.closest("[data-key]");
  if(button)selectControl(button);
});
layoutSize.oninput=()=>{
  const key=selectedControl.dataset.key;
  draftLayout[key]={...draftLayout[key],size:Number(layoutSize.value)};
  applyControlLayout(layoutPreview,draftLayout);
};
byId("layout-reset").onclick=()=>{
  draftLayout=structuredClone(sharedTouchPreferences.layout);
  layoutAvailableOnly.checked=sharedTouchPreferences.availableOnly;
  applyControlLayout(layoutPreview,draftLayout);
  selectControl(selectedControl);
};
layoutSave.onclick=async()=>{
  ++touchChanges;layoutSave.disabled=true;layoutStatus.hidden=true;
  const context=gameAccount.scope(),preferences=sanitizeStinyTouchPreferences({layout:draftLayout,availableOnly:layoutAvailableOnly.checked});
  try{
    await gameAccount.ready;gameAccount.assertScope(context);
    const account=context.id;
    if(account){
      await gameAccount.touchPreferences(preferences,{context});
      if(!gameAccount.current(context))return;
      remember(touchCacheKey(account),preferences);
    }else{
      remember(touchLayoutKey,preferences.layout);
      remember("stiny-settings",{...settings,touchAvailableOnly:preferences.availableOnly});
    }
    applyTouchPreferences(preferences);
    if(!byId("control-layout").hidden)show("settings");
  }catch{
    if(!gameAccount.current(context))return;
    layoutStatus.textContent=gameText("Rozložení se nepodařilo uložit k profilu. Zkus Uložit znovu.");
    layoutStatus.hidden=false;
  }finally{layoutSave.disabled=false;}
};
async function saveCompletion(id,stars,context=runScope,snapshot=releasedSnapshot){
  const status=byId("progress-status"),retry=byId("save-progress"),finishedRun=run;
  if(!gameAccount.current(context))return;
  status.hidden=false;status.textContent="Ukládám postup…";retry.hidden=true;
  try{
    await profileRequest("/hra/api/progress",{id,stars},context);
    if(!gameAccount.current(context)||run!==finishedRun)return;
    status.textContent=context.id?"Postup uložen do účtu.":"Postup uložen v tomto prohlížeči.";
    // Keep recovery checkpoint until completion has actually been confirmed.
    if(snapshot?.id===id&&!(await updateAccountCheckpoint(snapshot,"DELETE",undefined,context))&&
      gameAccount.current(context)&&run===finishedRun&&context.id)
      status.textContent="Hvězdy jsou uloženy; checkpoint v účtu zůstává zachován.";
  }catch{
    if(run!==finishedRun||!gameAccount.current(context))return;
    status.textContent="Postup se nepodařilo uložit.";
    retry.hidden=false;retry.onclick=()=>saveCompletion(id,stars,context,snapshot);
  }
}
function showResult(){
  const stats=run.completionStats(),won=run.won;
  if(firstTutorialSession){
    const card=byId("end"),next=byId("next-level");
    renderCompletion(card,stats,won,firstTutorialSession.source.name,run.level.rating);
    card.classList.toggle("result-won",won);
    next.textContent="Hlavní nabídka";
    next.hidden=!won;next.onclick=()=>show("home");
    byId("retry").hidden=false;
    byId("result-checkpoint").hidden=true;
    card.hidden=false;byId("result-title").focus();
    return;
  }
  const card=byId("end"),heading=byId("result-title"),next=byId("next-level");
  renderCompletion(card,stats,won,numberOnMap(levelWorld,levelId)+" · "+releasedSnapshot.name,run.level.rating);
  card.classList.toggle("result-won",won);
  const upcoming=mapReleases.find(row=>row.world>levelWorld||row.world===levelWorld&&row.slot>levelId);
  next.textContent="Další level";
  next.hidden=!won||!upcoming;
  next.onclick=async()=>{
    const finished=run,context=runScope;next.disabled=true;
    try{const snapshot=await levelAt(upcoming.world,upcoming.slot);if(run===finished&&gameAccount.current(context))start(upcoming.world,upcoming.slot,snapshot,false,context);}
    catch{if(run===finished)show("map");}
    finally{next.disabled=false;}
  };
  byId("result-checkpoint").hidden=won||!activeCheckpoint;
  card.hidden=false;heading.focus();
  if(won&&releasedSnapshot?.id){
    saveCompletion(releasedSnapshot.id,completionStars(stats,run.level.rating),runScope,releasedSnapshot);
  }
}

function frameLevelOverview(level,width,height){
  const inset=Math.min(12,width*.04,height*.04);
  const top=Math.min(70,height*.32);
  const scale=Math.min((width-2*inset)/level.width,(height-top-inset)/level.height);
  const mapWidth=level.width*scale,mapHeight=level.height*scale;
  return {scale,mapWidth,mapHeight,left:(width-mapWidth)/2,top:top+(height-top-inset-mapHeight)/2};
}
function drawLevelOverview(ctx,width,height){
  const {scale,mapWidth,mapHeight,left,top}=frameLevelOverview(run.level,width,height);
  ctx.fillStyle="#171426";ctx.fillRect(0,0,width,height);
  ctx.save();ctx.translate(left,top);
  ctx.beginPath();ctx.rect(0,0,mapWidth,mapHeight);ctx.clip();
  drawLevelBackground(ctx,mapWidth,mapHeight,{x:0,y:0,scale},run.level.setting,scale,run.level);
  ctx.save();ctx.scale(scale,scale);
  drawEditorRuntime(ctx,run,outfit,Boolean(settings.motion));
  const effectsView={x:0,y:0,w:run.level.width,h:run.level.height};
  drawEditorWeather(ctx,run.level,effectsView,run.time,{runtime:run,quiet:true});
  drawEditorLighting(ctx,run.level,effectsView,run.time,{runtime:run});
  ctx.restore();
  const focus=run.cameraActor;
  const x=Math.min(mapWidth-4,Math.max(4,focus.x*scale));
  const y=Math.min(mapHeight-4,Math.max(4,(focus.y-run.level.start.h*.55)*scale));
  ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);
  ctx.fillStyle="#ffe19b";ctx.fill();ctx.strokeStyle="#2b2132";ctx.lineWidth=2;ctx.stroke();
  ctx.restore();
  ctx.strokeStyle="#7e6a8c";ctx.lineWidth=1;ctx.strokeRect(left,top,mapWidth,mapHeight);
}

const playRenderBudget=createGameRenderBudget();
function draw(now){
  if(!run){globalThis.GamePerf?.pause();return;}
  if(playPocket.open||pausePanel.open){globalThis.GamePerf?.pause();playRenderBudget(run,now,false,false,1);last=0;gameAudio.update(run,true);frame=requestAnimationFrame(draw);return;}
  const canvas=byId("world"),w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h){globalThis.GamePerf?.pause();last=0;frame=requestAnimationFrame(draw);return;}
  const perf=globalThis.GamePerf;perf?.begin(now,overview?"overview":!gameArtGate||gameArtGate.ready(run)?"game":"loading",run);
  // Use device pixels for sharp edges, while bounding the backing buffer on large displays.
  const nativeDensity=Math.min(window.devicePixelRatio||1,4096/Math.max(w,h),Math.sqrt(4_000_000/(w*h)));
  const density=playRenderBudget(run,now,signTouchViewport.matches,!overview&&(!gameArtGate||gameArtGate.ready(run)),nativeDensity);
  const width=Math.max(1,Math.floor(w*density)),height=Math.max(1,Math.floor(h*density));
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  const ctx=canvas.getContext("2d");
  ctx.setTransform(width/w,0,0,height/h,0,0);
  perf?.mark("setup");
  if(overview){
    last=0;gameAudio.update(run,true);
    gameArtGate?.begin(run);
    drawLevelOverview(ctx,w,h);
    gameArtGate?.end();perf?.mark("world");perf?.end(density,width,height);
    frame=requestAnimationFrame(draw);
    return;
  }
  const artReady=!gameArtGate||gameArtGate.ready(run);
  const cue=run.cameraResult,lesson=firstTutorialSession?.steps[firstTutorialSession.index];
  const trainingShot=lesson?.rule==="camera"&&cue?.id===lesson.target&&run.time<cue.start+cue.duration;
  if(artReady)stepGameFrame(run,last?(now-last)/1000:0,trainingShot?{left:false,right:false,up:false,down:false}:{
    left:Boolean(pressed.left),right:Boolean(pressed.right),up:Boolean(pressed.up),down:Boolean(pressed.down),
    jumpHeld:Boolean(pressed.up)
  },trainingShot?{}:{jumpPressed:jump,slidePressed,usePressed:use,switchPressed,climbPressed,anchorPressed,throwPressed,wandPressed});
  perf?.mark("physics");
  if(firstTutorialSession){
    trainingEvent();
  }
  if(!firstTutorialSession&&run.checkpointId&&savedCheckpointId!==run.checkpointId&&!run.elementDeath){
    if(!gameAccount.current(runScope)){perf?.pause();return;}
    const checkpoint=encodeGameCheckpoint(releasedSnapshot,run);
    if(checkpoint){
      savedCheckpointId=run.checkpointId;
      const storage=gameAccount.localCheckpoints(runScope),state=checkpointState;
      const value=runScope.id?stampGameCheckpoint(checkpoint,state?.conflict?undefined:state?.expected):checkpoint;
      activeCheckpoint=value;
      if(cacheGameCheckpoint(storage,releasedSnapshot,value,state?.local)){
        if(state)state.local=value;
      }else if(runScope.id&&state&&readGameCheckpoint(storage,releasedSnapshot)!==state.local){
        // Another tab wrote a different local branch. Do not overwrite it.
        state.conflict=true;
        const preserved=preserveGameCheckpoint(storage,releasedSnapshot,value);
        byId("checkpoint-sync").textContent=preserved?checkpointConflictMessage:"Checkpoint se nepodařilo uložit do zařízení ani k účtu.";
      }else if(!runScope.id){byId("checkpoint-sync").textContent="Checkpoint se nepodařilo uložit v prohlížeči.";}
      if(!state?.conflict||readGameCheckpoint(storage,releasedSnapshot)===value){
        updateAccountCheckpoint(releasedSnapshot,"PUT",value,runScope,state);
      }
    }
  }
  last=artReady?now:0;jump=false;slidePressed=false;use=false;switchPressed=false;climbPressed=false;anchorPressed=false;throwPressed=false;wandPressed=false;
  gameAudio.update(run,!artReady);
  updateTouchAvailability();
  switchButton.setAttribute("aria-pressed",String(run.controlled===1));
  perf?.mark("controls");
  const baseScale=Math.min(1.5,h/385);
  const focus=settings.motion&&!firstTutorialSession&&!run.cameraResult?.temperature?run.cameraActor:editorCameraResult(run,run.cameraActor,w/baseScale,h/baseScale);
  const fallSpace=run.elementDeath?.kind==="fall"&&run.elementDeath.age<.95?180:0;
  const camera=editorFramePlayCamera(run.level,focus,w,h,baseScale*(focus.zoomFactor??1),fallSpace),{scale}=camera;
  gameArtGate?.begin(run);
  perf?.mark("camera");
  drawLevelBackground(ctx,w,h,camera,run.level.setting,scale,run.level);perf?.mark("background");
  ctx.save();ctx.scale(scale,scale);ctx.translate(-camera.x,-camera.y);
  const effectsView={x:camera.x,y:camera.y,w:w/scale,h:h/scale};
  drawEditorRuntime(ctx,run,outfit,Boolean(settings.motion),effectsView);perf?.mark("world");
  drawEditorWeather(ctx,run.level,effectsView,run.time,{runtime:run,quiet:Boolean(settings.motion)});perf?.mark("weather");
  drawEditorLighting(ctx,run.level,effectsView,run.time,{runtime:run});perf?.mark("lighting");
  ctx.restore();
  drawEditorTemperatureCue(ctx,run,w,h);
  drawEditorDeathFade(ctx,run,w,h);
  drawEditorAccessFeedback(ctx,run,w,h);
  gameArtGate?.end();perf?.mark("overlay");
  const lives="♥".repeat(run.lives)+"♡".repeat(editorLifeCount-run.lives);
  if(byId("lives").textContent!==lives)byId("lives").textContent=lives;
  updatePlayPockets();
  const elementStatus=byId("element-status");
  const elementText=gameText(run.breathLimit>0?"Dech "+Math.ceil(Math.max(0,run.breathLimit-run.breath))+" s":
    run.elementNotice?.until>run.time?run.elementNotice.text:
    run.interactionNotice?.until>run.time?run.interactionNotice.text:"");
  if(elementStatus.textContent!==elementText)elementStatus.textContent=elementText;
  elementStatus.hidden=!elementText;
  updateEditorSignCard(playSign,firstTutorialSession?null:run,{platform:signTouchViewport.matches?"mobile":"desktop",controls:playScreen});
  perf?.end(density,width,height);
  if(!run.elementDeath&&(run.won||run.lost)){gameAudio.update(run,true);showResult();return;}
  frame=requestAnimationFrame(draw);
}
