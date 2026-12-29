import {connect} from './pages-cloud.mjs?v=4'
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),stage=document.querySelector('section')
const art=SceneArt.gate(canvas)
let client,game,source,last,frame
const held=new Map(),actions={}
function clear(){held.clear();for(const k of Object.keys(actions))delete actions[k]}
function stop(){art.abort();gameAudio.stop();qaImage(null);closeBag();cancelAnimationFrame(frame);clear();stage.hidden=true;game=source=null}
function fail(){stop();$('msg').textContent='Zkoušku nelze spustit. Ověř zálohu a přístup.'}
async function busy(fn){
 const buttons=document.querySelectorAll('main button')
 buttons.forEach(b=>b.disabled=true)
 $('msg').textContent='Načítám…'
 try{await fn()}catch{fail()}finally{buttons.forEach(b=>b.disabled=false)}
}
async function list(){
 $('levels').replaceChildren()
 const rows=await client.list()
 $('levels').replaceChildren(...rows.map(r=>new Option(r.name+' · '+r.revision,r.id)))
 $('msg').textContent=rows.length?'':'Nejdřív vytvoř testovací zálohu v editoru.'
}
$('login').onsubmit=e=>{
 e.preventDefault()
 const [email,pw]=e.target.elements
 const secret=pw.value;pw.value=''
 busy(async()=>{
  client=await connect('sb_publishable_rW6Lj-Z98gGednMnbMy1Yg_cPqZT4n6',email.value.trim(),secret)
  $('login').hidden=true;$('pick').hidden=false
  await list()
 })
}
$('reload').onclick=()=>busy(list)
$('logout').onclick=()=>busy(async()=>{
 $('private').open=false;resetEditions()
 const old=client;client=null;$('levels').replaceChildren();$('pick').hidden=true;$('login').hidden=false
 await old.logout();$('msg').textContent='Odhlášeno.'
})
$('start').onclick=()=>busy(async()=>{
 const id=$('levels').value
 if(!id)return list()
 const row=await client.read(id)
 if(row.id!==id||row.level.category!=='test'||!Array.isArray(row.level.blocks)||!Array.isArray(row.level.objects))throw Error()
 source=editorNormalizeLevel(structuredClone(row.level))
 if($('edition').value)await insertBlock($('edition').value)
 $('msg').textContent=''
 run()
})
$('exit').onclick=stop
$('restart').onclick=()=>{try{run()}catch{fail()}}
function run(){
 closeBag()
 cancelAnimationFrame(frame);clear()
 gameAudio.stop()
 game=new EditorLevelRuntime(source)
 art.cover();stage.hidden=false;last=performance.now();frame=requestAnimationFrame(draw)
}
function press(id,key){held.set(id,key);actions[key+'Pressed']=true}
for(const [key,text] of Object.entries({left:'←',right:'→',down:'↓',up:'↑',switch:'Stín',climb:'Lano',anchor:'Kotva',throw:'Hod',wand:'Hůlka',slide:'Skluz',use:'Použít',jump:'Skok'})){
 const b=document.createElement('button')
 b.textContent=text
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(e.pointerId,key)}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>held.delete(e.pointerId)
 document.querySelector('nav').append(b)
}
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',Space:'jump',KeyE:'use',KeyA:'left',KeyD:'right',KeyC:'slide',ShiftLeft:'slide',ShiftRight:'slide',KeyS:'wand',KeyQ:'switch',KeyT:'anchor',KeyW:'climb',KeyL:'climb',KeyF:'throw'}
addEventListener('keydown',e=>{if(game&&$('bag').hidden&&keys[e.code]){e.preventDefault();if(!e.repeat)press(e.code,keys[e.code])}})
addEventListener('keyup',e=>held.delete(e.code))
addEventListener('blur',clear)
document.addEventListener('visibilitychange',clear)
function draw(now){
 try{
 const dt=Math.min(.08,(now-last)/1000);last=now
 const ready=art.ready(game)
 const has=k=>[...held.values()].includes(k)
 if(ready&&!game.won&&!game.lost&&$('bag').hidden)stepGameFrame(game,dt,{left:has('left'),right:has('right'),down:has('down'),up:has('up'),jumpHeld:has('jump')||has('up')},actions)
 if(soundOn)gameAudio.update(game,!ready||game.won||game.lost||!$("bag").hidden)
 for(const k of Object.keys(actions))delete actions[k]
 const h=600,w=Math.round(h*stage.clientWidth/stage.clientHeight)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const level=game.level,camera={x:Math.max(0,Math.min(level.width-w,game.actor.x-w*.4)),y:Math.max(0,Math.min(level.height-h,game.actor.y-h*.62))}
 const view={...camera,w,h}
 art.begin(game)
 drawLevelBackground(ctx,w,h,camera,level.setting,1,level)
 ctx.save()
 try{
 ctx.translate(-camera.x,-camera.y)
 drawEditorRuntime(ctx,game,baseAvatar,false,view)
 drawEditorWeather(ctx,level,view,game.time,{runtime:game})
 drawEditorLighting(ctx,level,view,game.time,{runtime:game})
 }finally{ctx.restore()}
 art.end()
 $('state').textContent=game.won?'Dokončeno':game.lost?'Konec hry':'TEST · '+Math.floor(game.time)+' s'
 frame=requestAnimationFrame(draw)
 }catch(e){fail();throw e}
}
function resetEditions(){$('edition').replaceChildren(new Option('Bez změn',''))}
$('loadBlocks').onclick=()=>busy(async()=>{
 resetEditions()
 const rows=await client.blocks()
 for(const row of rows)$('edition').add(new Option(row.asset_id+' · verze '+row.revision,row.edition))
 $('msg').textContent=rows.length?'Vyber blok nebo ponech mapu bez změn.':'Žádné dostupné vydání.'
})
async function insertBlock(id){
 const rows=await client.blocks(id)
 if(rows.length!==1||rows[0].edition!==id)throw Error()
 const row=rows[0],raw=row.image.slice(2)
 if(raw.length>8388608||raw.length<66||raw.length%2||!/^[a-f0-9]+$/i.test(raw))throw Error()
 const bytes=new Uint8Array(raw.length/2)
 for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(raw.slice(i*2,i*2+2),16)
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
 if(sha!==row.digest)throw Error()
 const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}))
 const img=new Image()
 try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
 const ref={id:row.asset_id,type:'block',version:'qa-private-'+row.revision,sha256:sha,width:img.naturalWidth,height:img.naturalHeight,paths:row.paths,name:row.asset_id}
 const block=editorStudioArtObject(ref)
 if(!block||!editorStudioArtGeometry(ref)?.pieces.length)throw Error()
 const x=$('posX').valueAsNumber,y=$('posY').valueAsNumber
 if(![x,y].every(Number.isFinite)||x<0||y<0||x+block.w>source.width||y+block.h>source.height)throw Error()
 Object.assign(block,{id:crypto.randomUUID(),x,y,enabled:true})
 qaImage({digest:sha,img})
 source.blocks.push(block)
}
function closeBag(){
 $('bag').hidden=true
 $('gear').replaceChildren()
 $('items').replaceChildren()
 clear()
}
$('openBag').onclick=()=>{
 if(!$('bag').hidden)return closeBag()
 clear()
 const {gear,collectibles}=gameInventory(game)
 renderGameInventory($('gear'),gear,game.level.setting,()=>{closeBag();actions.throwPressed=true})
 renderGameInventory($('items'),collectibles,game.level.setting)
 $('bag').hidden=false
}
$('closeBag').onclick=closeBag
let soundOn=false
$('sound').onclick=()=>{
 soundOn=!soundOn
 $('sound').setAttribute('aria-pressed',String(soundOn))
 $('sound').textContent=soundOn?'Zvuk zap.':'Zvuk vyp.'
 if(soundOn)gameAudio.unlock()
 else gameAudio.stop()
}

if(document.querySelector("#mix div")){
const sliders=[]
for(const [channel,title,initial] of [['effects','Efekty',80],['ambient','Prostředí',65],['weather','Počasí',17]]){
 const label=document.createElement('label'),value=document.createElement('output'),range=document.createElement('input')
 range.type='range'
 range.min='0'
 range.max='100'
 range.id='mix-'+channel
 range.setAttribute('aria-label',title)
 label.htmlFor=range.id
 label.append(title,value,range)
 document.querySelector('#mix div').append(label)
 function display(n){
  range.value=String(n)
  value.textContent=range.value+' %'
  range.setAttribute('aria-valuetext',value.textContent)
 }
 const saved=gameAudio.mix[channel]
 display(Number.isFinite(saved)?saved:initial)
 gameAudio.mix[channel]=range.valueAsNumber
 range.oninput=()=>{
  display(range.valueAsNumber)
  gameAudio.setVolume(channel,range.valueAsNumber)
 }
 sliders.push(()=>{display(initial);range.oninput()})
}
$('defaults').onclick=()=>sliders.forEach(reset=>reset())
}

