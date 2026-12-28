"use strict";
const PlayableTest=(()=>{
 const rig=EditorPuppetV82, $=id=>document.getElementById(id);
 const raw={version:1,width:1600,height:480,setting:"magicForest",shadow:false,start:{x:105,y:330,w:40,h:80},goal:{x:1500,y:330,w:60,h:100},blocks:[
  {id:"ground-a",type:"block",x:0,y:330,w:610,h:150,material:"grassCobble"},
  {id:"ground-b",type:"block",x:700,y:330,w:900,h:150,material:"grassCobble"},
  {id:"step",type:"block",x:420,y:283,w:130,h:47,material:"honeyPlanks"},
  {id:"tunnel",type:"block",x:880,y:210,w:245,h:76,material:"honeyPlanks"}
 ],objects:[],groups:[]};
 let activeScenario="basic",withShadow=false;
 function level(){const specimen=activeScenario==="basic"?raw:LabScenarios[activeScenario].raw;return new EditorLevelRuntime(editorNormalizeLevel({...structuredClone(specimen),shadow:withShadow,shadowDelay:.5}))}
 const canvas=$("game"),ctx=canvas.getContext("2d");let runtime=level(),last=0,carry=0,started=false,failed=false;
 const keys=new Set(),pressed=new Set(),touch=new Map();
 function mark(key,on){if(on){if(!keys.has(key))pressed.add(key);keys.add(key)}else keys.delete(key)}
 const inputs={ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",ArrowDown:"down",KeyS:"down",Space:"jump",ArrowUp:"up",KeyW:"climb",KeyE:"use",KeyF:"throw",KeyQ:"wand",KeyR:"dropHose",ShiftLeft:"slide",ShiftRight:"slide"};
 const keyboard=new Set();function recompute(){for(const k of ["left","right","up","down","jump","slide","climb","use","throw","wand","dropHose"])mark(k,[...keyboard].some(code=>inputs[code]===k)||[...touch.values()].includes(k))}
 window.addEventListener("keydown",e=>{if(!inputs[e.code]||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.tagName==="BUTTON"&&e.code==="Space")return;e.preventDefault();keyboard.add(e.code);recompute()});
 window.addEventListener("keyup",e=>{keyboard.delete(e.code);recompute()});
 function clear(){keyboard.clear();touch.clear();keys.clear();pressed.clear();document.querySelectorAll(".held").forEach(b=>b.classList.remove("held"))}
 window.addEventListener("blur",clear);document.addEventListener("visibilitychange",()=>{clear();last=0;carry=0});
 for(const b of document.querySelectorAll("[data-key]")){
  const release=e=>{touch.delete(e.pointerId);recompute();if(![...touch.values()].includes(b.dataset.key))b.classList.remove("held")};
  b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch.set(e.pointerId,b.dataset.key);b.classList.add("held");recompute()});
  for(const name of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(name,release);
 }
 const motionAtlas={crateJourney:[],cancelLever:[],leverReach:[],cancelHammer:[],deathElectric:[],axe:[],sword:[],hammer:[],pickaxe:[],chainsaw:[],throw:[],pushCrate:[],carryBell:[],lever:[],button:[],valve:[],plate:[],ringBell:[],accessDoor:[],accessKeyGate:[],accessChest:[],operateWinch:[],pullWinch:[],batteryInsert:[],wireConnect:[],waterHose:[],tieRope:[],plantSeed:[],igniteMatch:[],igniteLighter:[],wandReveal:[],collectSmall:[],step:["step"],basic:["jump","leap","fall","slide","crawl"],ice:["ice"],snow:["snow"],moss:["moss"],slime:["slime"],ladder:["ladder"],rope:["grip","ascent","brake","reach","dismount"],water:["swim","tread"]};
 for(const [id,spec] of Object.entries(LabScenarios))$("scenario").add(new Option(spec.label,id));
 function refreshControls(){document.querySelector('[data-key="use"]').hidden=!["crateJourney","cancelLever","leverReach","cancelHammer","axe","sword","hammer","pickaxe","chainsaw","carryBell","lever","button","valve","ringBell","accessDoor","accessKeyGate","accessChest","operateWinch","pullWinch","batteryInsert","wireConnect","waterHose","tieRope","plantSeed","igniteMatch","igniteLighter"].includes(activeScenario);document.querySelector('[data-key="throw"]').hidden=activeScenario!=="throw";document.querySelector('[data-key="wand"]').hidden=activeScenario!=="wandReveal";document.querySelector('[data-key="dropHose"]').hidden=activeScenario!=="waterHose";const vertical=["ladder","rope","water"].includes(activeScenario);document.querySelector('[data-key="up"]').hidden=!vertical;document.querySelector('[data-key="climb"]').hidden=activeScenario!=="rope";document.querySelector('[data-key="slide"]').hidden=vertical; $("scenario-tip").textContent=LabScenarios[activeScenario]?.tip||"Šipky / A D · mezerník skok · Shift skluz · ↓ plazení"}
 function restart(){runtime=level();clear();carry=0;$("goal").textContent=""}
 $("restart").onclick=restart;
 $("shadow").onclick=()=>{withShadow=!withShadow;$("shadow").setAttribute("aria-pressed",String(withShadow));restart()};
 let scenarioToken=0;
 $("scenario").onchange=async()=>{const token=++scenarioToken,next=$("scenario").value;started=false;clear();$("scenario").disabled=true;$("pose").textContent="Načítám scénu…";try{await Promise.all(motionAtlas[next].map(m=>rig.prepareMode(m)));if(next!=="basic")await rig.prepareActionTools(LabScenarios[next].raw);if(next==="deathElectric")await rig.deathRuntimePrepare("electric");if(token!==scenarioToken)return;activeScenario=next;restart();refreshControls();started=true}catch(e){console.error(e);$("scenario").value=activeScenario;started=true}finally{if(token===scenarioToken)$("scenario").disabled=false}};
 refreshControls();
 function draw(){
  const w=Math.round(canvas.clientWidth* Math.min(devicePixelRatio||1,1.5)),h=Math.round(canvas.clientHeight*Math.min(devicePixelRatio||1,1.5));
  if(!w||!h)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const zoom=h/370, focus=runtime.cameraActor, camera={x:Math.max(0,Math.min(runtime.level.width-w/zoom,focus.x-w/zoom*.40)),y:Math.max(10,focus.y-310)};
  ctx.setTransform(1,0,0,1,0,0);drawLevelBackground(ctx,w,h,camera,runtime.level.setting,zoom,runtime.level);
  ctx.save();ctx.scale(zoom,zoom);ctx.translate(-camera.x,-camera.y);drawEditorRuntime(ctx,runtime,{...baseAvatar,hat:"cap",shirt:"stripes",pants:"jeans",shoes:"sneakers",neck:"scarf"},true);ctx.restore();
  const death=runtime.elementDeath,actor=runtime.actor,pose=editorPuppetFrame(runtime,actor).puppetPose;
  const state=runtime.lost?"Došly životy":runtime.won?"Cíl dosažen":death?(death.age>=death.visualDuration?"Obnovení":({fall:"Smrt pádem",fire:"Uhoření",lava:"Uhoření",water:"Utonutí",boulder:"Rozmáčknutí",spikes:"Bodáky",vine:"Liána",laser:"Laser",impact:"Zásah nepřítelem",electric:"Elektrický výboj"}[death.kind]||"Ztráta života")):(runtime.action?.kind==="throw"?"Hod kamínkem":pose?.actionVisual&&["igniteMatch","igniteLighter","wandReveal"].includes(pose.id)?({igniteMatch:"Zapálení sirkou",igniteLighter:"Zapálení zapalovačem",wandReveal:"Kouzelná hůlka"}[pose.id]):pose?.id==="cancelHammer"?"Přerušený úder kladivem":runtime.action?.tool?({axe:"Sekera",sword:"Meč",hammer:"Kladivo",pickaxe:"Krumpáč",chainsaw:"Motorová pila"}[runtime.action.tool]||"Použití nástroje"):pose?.contactMotion?({crateJourney:"Zvednutí / nesení / položení bedny",cancelLever:"Přerušená páka",batteryInsert:"Vložení baterie",wireConnect:"Zapojení / nesení kabelu",wireDisconnect:"Odpojení kabelu",waterHose:"Práce s hadicí",tieRope:"Přivázání lana",plantSeed:"Zasazení semínka",collectSmall:"Sebrání předmětu",storeItem:"Uložení do inventáře",retrieveItem:"Vyjmutí z inventáře",pickup:"Zvednutí předmětu",carry:"Přenášení předmětu",putdown:"Položení předmětu",pushCrate:"Tlačení bedny",controlLever:"Překlopení páky",controlButton:"Stisk tlačítka",controlValve:"Otočení ventilu",controlPlate:"Tlaková deska",ringBell:"Zazvonění",accessDoor:"Otevření dveří",accessKeyGate:"Odemčení brány",accessChest:"Odemčení truhly",operateWinch:"Ovládání navijáku",pullWinch:"Přitažení bedny navijákem"}[pose.id]):pose?.stepAction?({descend:"Sestup ze schodu",land:"Dopad ze schodu"}[pose.stepAction]):pose?.waterAction?({dive:"Potápění",rise:"Vynoření"}[pose.waterAction]):({front:"Postoj",side:"Postoj",back:"Postoj",walk:"Chůze",jump:"Výskok",leap:"Skok za chůze",fall:"Pád",slide:"Skluz",crawl:"Plazení",ice:"Led",snow:"Sníh",moss:"Mech",slime:"Sliz",ladder:"Žebřík",swim:"Plavání",tread:"Šlapání vody",ascent:"Šplhání",brake:"Sjezd po laně",grip:"Visení",reach:"Zachycení lana",dismount:"Seskok z lana"}[pose?.id]||"Postoj")),goal=runtime.lost?"Zkus Od začátku":runtime.won?"Hotovo":`Životy: ${runtime.lives}`;if($("pose").textContent!==state)$("pose").textContent=state;if($("goal").textContent!==goal)$("goal").textContent=goal;
 }
 function tick(now){
  if(failed)return;
  try{
   if(started&&last){carry+=Math.min(.08,(now-last)/1000);while(carry>=1/120){runtime.step(1/120,{left:keys.has("left"),right:keys.has("right"),down:keys.has("down"),up:keys.has("up")&&["ladder","rope","water"].includes(activeScenario),jumpPressed:pressed.has("jump")||pressed.has("up")&&!["ladder","rope","water"].includes(activeScenario),jumpHeld:keys.has("jump")||keys.has("up")&&!["ladder","rope","water"].includes(activeScenario),slidePressed:pressed.has("slide"),climbPressed:pressed.has("climb"),usePressed:pressed.has("use"),throwPressed:pressed.has("throw"),wandPressed:pressed.has("wand"),dropHosePressed:pressed.has("dropHose")});pressed.clear();carry-=1/120} }
   last=now;if(started)draw();requestAnimationFrame(tick);
  }catch(e){failed=true;console.error(e);$("pose").textContent="Chyba kresby: "+e.message}
 }
 const parts={cap:"Hlava",shirt:"Svršek",pants:"Kalhoty",boots:"Boty",scarf:"Krk",watch:"Zápěstí"};
 const label={original:"Původní",solid:"Jednobarevný",stripes:"Proužky",dots:"Puntíky",checks:"Kostky",stars:"Hvězdy",flowers:"Květiny",none:"Bez potisku",heart:"Srdce",star:"Hvězda",rainbow:"Duha",flower:"Květina",paw:"Tlapka",fox:"Liška",front:"Vpředu",back:"Vzadu",both:"Obě strany"};
 function opts(el,values){for(const v of values){const o=document.createElement("option");o.value=v;o.textContent=label[v]||v;el.append(o)}}
 for(const [part,name] of Object.entries(parts)){
  const l=document.createElement("label");l.textContent=name;const s=document.createElement("select");s.dataset.part=part;
  s.add(new Option("Bez oděvu",""));for(const i of rig.options().filter(i=>i.part===part))s.add(new Option(i.name,i.id));s.value=rig.appearance(part)?.id||"";
  l.append(s);$("slots").append(l);
  $("stylePart").add(new Option(name,part));
  s.onchange=async()=>{const id=s.value;s.disabled=true;$("wardStatus").textContent="Načítám oděv…";try{await rig.choose(part,id);$("stylePart").value=part;refreshStyles();$("wardStatus").textContent=""}catch(e){s.value=rig.appearance(part)?.id||"";$("wardStatus").textContent="Oděv se nepodařilo načíst."}finally{s.disabled=false}};
 }
 opts($("pattern"),rig.patterns);opts($("print"),rig.prints);opts($("placement"),rig.placements);
 function refreshStyles(){
  const a=rig.appearance($("stylePart").value);
  $("mainColorLabel").hidden=$("accentColorLabel").hidden=!a?.colors;$("patternLabel").hidden=!a?.patternAllowed;$("printLabel").hidden=$("placementLabel").hidden=!a?.printAllowed;
  if(a?.colors){$("mainColor").value=a.colors[0];$("accentColor").value=a.colors[1]}
  if(a){$("pattern").value=a.pattern;$("print").value=a.print;$("placement").value=a.placement;$("placement").disabled=a.print==="none"}
 }
 $("stylePart").onchange=refreshStyles;
 ["mainColor","accentColor"].forEach((id,i)=>{$(id).oninput=()=>{const a=rig.appearance($("stylePart").value);if(a)rig.color(a.id,i,$(id).value)}});
 for(const id of ["pattern","print","placement"])$(id).onchange=()=>{const a=rig.appearance($("stylePart").value);if(a)rig.decoration(a.id,id,$(id).value);refreshStyles()};
 $("closet").onclick=()=>{const open=$("wardrobe").hidden;$("wardrobe").hidden=!open;$("closet").setAttribute("aria-expanded",String(open));if(open)refreshStyles()};
 async function boot(){try{await rig.prepare();for(const m of ["jump","leap","fall","slide","crawl"])await rig.prepareMode(m);await Promise.all([rig.deathRuntimePrepare("fall"),rig.deathRuntimePrepare("respawn")]);rig.prepareWalkStart();
 const linkedScenario=new URLSearchParams(location.search).get("scenario");
 if(linkedScenario&&Object.hasOwn(LabScenarios,linkedScenario)&&Object.hasOwn(motionAtlas,linkedScenario)){
  $("scenario").value=linkedScenario;
  await $("scenario").onchange();
 }else{started=true;$("scenario").disabled=false}
 requestAnimationFrame(tick)}catch(e){console.error(e);$("pose").textContent="Načítání se nezdařilo. Obnov stránku."}}
 boot();
 return {level,raw,get runtime(){return runtime}};
})();