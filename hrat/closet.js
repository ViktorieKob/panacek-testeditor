"use strict";
function setupCloset(outfit,defaults,redraw,save){
 const rig=EditorPuppetV82,materials=ShadowMaterials.presets,catalog=rig.options();
 const groups=[["Hlava",["cap"]],["Trup",["shirt"]],["Nohy",["pants"]],["Boty",["boots"]],["Doplňky",["scarf","watch"]]];
 const legacyMap={hat:{cap:"cap-classic",cowboy:"hat-felt",wizard:"hat-wizard",top:"hat-felt",beanie:"cap-classic"},novelty:{frog:"hat-frog",duck:"hat-duck",bunny:"hat-bunny-ears",crown:"crown-royal",cone:"hat-traffic-cone"},shirt:{stripes:"shirt-striped",plain:"shirt-striped",dots:"shirt-striped",star:"shirt-sun",festive:"shirt-knit-sweater",hoodie:"shirt-hoodie",denim:"shirt-quilted-jacket",tux:"shirt-blazer"},pants:{jeans:"pants-denim",plain:"pants-joggers",shorts:"pants-green",stripes:"pants-loose"},shoes:{boots:"shoes-wellies",winter:"shoes-wellies",skates:"shoes-ice-skates",slippers:"shoes-slides",plain:"shoes-high"},neck:{scarf:"scarf-knit",bow:"bow-meadow"}};
function legacyPainted(saved){
 const result={};for(const [key,part] of [["hat","cap"],["novelty","cap"],["shirt","shirt"],["pants","pants"],["shoes","boots"],["neck","scarf"]]){
  const id=legacyMap[key]?.[saved[key]];if(id)result[part]={id,colors:[saved[key+"Color"]]};}
 return result;
}

 const get=id=>document.getElementById(id),tabs=get("parts"),options=get("options"),colors=get("closet-swatches"),colorLabel=get("closet-color-label"),remove=get("remove-item"),channels=get("closet-color-channels"),baseChannel=get("closet-base-color"),detailChannel=get("closet-detail-color");
 const hex=/^#[0-9a-f]{6}$/i;let active=0,selected=null,editingDetail=false,shadow=false,material="original",painted={},savedLegacy={},itemColors={},itemDecorations={},generation=0,viewRevision=0,ready=false;
 const decorations=document.createElement("div");decorations.id="closet-decorations";colors.after(decorations);
 const decorationLabels={original:"Původní",solid:"Jednobarevný",stripes:"Proužky",dots:"Puntíky",checks:"Kostky",stars:"Hvězdičky",flowers:"Kytičky",none:"Bez potisku",heart:"Srdce",star:"Hvězda",rainbow:"Duha",flower:"Květina",paw:"Tlapka",fox:"Liška",front:"Zepředu",back:"Zezadu",both:"Obě strany"};
 const decorationValues={pattern:rig.patterns,print:rig.prints,placement:rig.placements};
 const initial=rig.prepareFirst();let warmed=false;
 function button(label,click){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=click;return b;}
 function colorControls(){
  colors.replaceChildren();decorations.replaceChildren();decorations.hidden=true;remove.disabled=!selected;channels.hidden=!selected||shadow;
  baseChannel.setAttribute("aria-pressed",String(!editingDetail));detailChannel.setAttribute("aria-pressed",String(editingDetail));
  colorLabel.textContent=selected?(editingDetail?"Detail · ":"Barva · ")+selected.name:"Vyber kus oblečení";
  colors.hidden=!selected||shadow;if(!selected||shadow)return;
  const item=rig.appearance(selected.part),i=editingDetail?1:0,current=item?.colors?.[i];const palette=editingDetail?avatarDetailPalette:avatarPalette;
  for(const [name,color] of palette){const swatch=button("",()=>{if(!ready||!selected)return;rig.color(selected.id,i,color);const result=rig.appearance(selected.part);painted[selected.part]={id:selected.id,colors:result.colors.slice()};itemColors[selected.id]=result.colors.slice();colorControls();redraw();save()});swatch.className="closet-swatch";swatch.dataset.color=color;swatch.style.setProperty("--swatch",color);swatch.title=name;swatch.setAttribute("aria-label",name);swatch.setAttribute("aria-pressed",String(current===color));colors.append(swatch)}
  if(!item?.patternAllowed&&!item?.printAllowed)return;
  decorations.hidden=false;
  function selector(key,label){const wrap=document.createElement("label"),select=document.createElement("select");wrap.textContent=label;select.setAttribute("aria-label",label);for(const value of decorationValues[key]){const opt=document.createElement("option");opt.value=value;opt.textContent=decorationLabels[value]||value;select.append(opt)}select.value=item[key];select.onchange=()=>{if(!ready||!selected||selected.id!==item.id||!decorationValues[key].includes(select.value))return;if(!rig.decoration(item.id,key,select.value))return;const state=rig.appearance(selected.part);itemDecorations[item.id]={pattern:state.pattern,print:state.print,placement:state.placement};const scroll=options.scrollTop;redraw();showTab(active);options.scrollTop=scroll;save()};wrap.append(select);decorations.append(wrap)}
  if(item.patternAllowed)selector("pattern","Vzor");
  if(item.printAllowed){selector("print","Potisk");if(item.print!=="none")selector("placement","Umístění")}

 }
 baseChannel.onclick=()=>{editingDetail=false;colorControls()};detailChannel.onclick=()=>{editingDetail=true;colorControls()};
 function showTab(index){
  active=index;const revision=++viewRevision;
  get("puppet-tab").setAttribute("aria-pressed",String(!shadow));get("shadow-tab").setAttribute("aria-pressed",String(shadow));
  tabs.hidden=shadow;get("closet-colors").hidden=shadow;options.closest(".closet-panel").classList.toggle("shadow-mode",shadow);remove.hidden=shadow;get("save-outfit").textContent=shadow?"Uložit stín":"Uložit outfit";
  if(!ready){options.textContent="Načítám nové malované prvky…";return}
  if(shadow){options.replaceChildren(...materials.map(p=>{const b=button(p.name,()=>{material=p.id;rig.setShadowMaterial(material);redraw();showTab(active);save()});b.setAttribute("aria-pressed",String(material===p.id));const c=document.createElement("canvas");c.width=140;c.height=140;rig.wardrobePreview(c.getContext("2d"),70,129,2.7,true,p.id);b.prepend(c);return b}));return}
  const keys=groups[index][1],items=catalog.filter(i=>keys.includes(i.part));
  selected=items.find(i=>i.id===selected?.id&&painted[i.part]?.id===i.id)||items.find(i=>painted[i.part]?.id===i.id)||null;
  for(const [i,tab] of Array.from(tabs.children).entries())tab.setAttribute("aria-pressed",String(i===index));
  options.replaceChildren(...items.map(item=>{const b=button(item.name,async()=>{
   const token=generation;if(!ready||!await rig.choose(item.part,item.id)||token!==generation)return;
   itemColors[item.id]?.forEach((value,i)=>rig.color(item.id,i,value));const state=rig.appearance(item.part);
   painted[item.part]={id:item.id,colors:state.colors.slice()};itemColors[item.id]=state.colors.slice();selected=item;editingDetail=false;redraw();showTab(index);save()
  });b.setAttribute("aria-pressed",String(painted[item.part]?.id===item.id));b.classList.toggle("color-target",selected===item);
  rig.wardrobeThumbnail(item.id).then(img=>{if(img&&revision===viewRevision&&b.isConnected)b.prepend(img)}).catch(()=>{});return b}));
  colorControls();
 }
 remove.onclick=async()=>{if(!ready||!selected)return;const part=selected.part,token=generation;await rig.choose(part,null);if(token!==generation)return;delete painted[part];selected=null;redraw();showTab(active);save()};
 tabs.append(...groups.map(([label],index)=>button(label,()=>{options.scrollTop=0;editingDetail=false;showTab(index)})));
 get("puppet-tab").onclick=()=>{shadow=false;showTab(active);redraw()};
 get("shadow-tab").onclick=()=>{shadow=true;options.scrollTop=0;showTab(active);redraw()};
 function clean(saved){
  const values={};for(const [part,item] of Object.entries(saved||{})){if(catalog.some(c=>c.id===item?.id&&c.part===part)){values[part]={id:item.id,colors:Array.isArray(item.colors)?item.colors.slice(0,2).map(c=>typeof c==="string"&&hex.test(c)?c:undefined):[]}}}
  return values;
 }
 async function restore(saved){
  const token=++generation;ready=false;showTab(active);savedLegacy=structuredClone(saved||{});
  for(const key of Object.keys(outfit))delete outfit[key];Object.assign(outfit,defaults,saved||{});
  painted=clean(saved?.paintedOutfit??legacyPainted(saved||defaults));itemColors={};for(const [id,values] of Object.entries(saved?.paintedColors||{}))if(catalog.some(i=>i.id===id)&&Array.isArray(values))itemColors[id]=values.slice(0,2).filter(c=>typeof c==="string"&&hex.test(c));
  material=materials.some(p=>p.id===saved?.shadowMaterial)?saved.shadowMaterial:"original";rig.setShadowMaterial(material);
  await initial;if(token!==generation)return false;rig.resetColors();rig.resetDecorations();itemDecorations={};
  for(const [id,entry] of Object.entries(saved?.paintedDecorations||{})){if(!catalog.some(i=>i.id===id)||!entry||typeof entry!=="object")continue;for(const [key,allowed] of Object.entries(decorationValues)){const value=entry[key];if(allowed.includes(value)&&rig.decoration(id,key,value))(itemDecorations[id]??={})[key]=value}}
  await Promise.all(groups.flatMap(g=>g[1]).map(part=>rig.choose(part,painted[part]?.id)));
  if(token!==generation)return false;
  for(const [part,entry] of Object.entries(painted)){entry.colors.forEach((v,i)=>{if(v)rig.color(entry.id,i,v)});const state=rig.appearance(part);if(state){entry.colors=state.colors.slice();itemColors[entry.id]=entry.colors.slice()}}
  ready=true;showTab(active);redraw();if(!warmed){warmed=true;const warm=()=>rig.warm();if(typeof requestIdleCallback==="function")requestIdleCallback(warm,{timeout:1800});else setTimeout(warm,100)}return true;
 }
 showTab(active);
 return {restore,snapshot:()=>({...savedLegacy,paintedOutfit:structuredClone(painted),paintedColors:structuredClone(itemColors),paintedDecorations:structuredClone(itemDecorations),shadowMaterial:material}),isShadow:()=>shadow,material:()=>material,ready:()=>ready};
}
