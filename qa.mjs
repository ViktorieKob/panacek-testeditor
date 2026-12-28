import {connect} from './pages-cloud.mjs?v=4'
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),stage=document.querySelector('section')
let client,game,source,last,frame
const held=new Map(),actions={}
function clear(){held.clear();for(const k of Object.keys(actions))delete actions[k]}
function stop(){cancelAnimationFrame(frame);clear();stage.hidden=true;game=source=null}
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
 const old=client;client=null;$('levels').replaceChildren();$('pick').hidden=true;$('login').hidden=false
 await old.logout();$('msg').textContent='Odhlášeno.'
})
$('start').onclick=()=>busy(async()=>{
 const id=$('levels').value
 if(!id)return list()
 const row=await client.read(id)
 if(row.id!==id||row.level.category!=='test'||!Array.isArray(row.level.blocks)||!Array.isArray(row.level.objects))throw Error()
 source=editorNormalizeLevel(structuredClone(row.level))
 $('msg').textContent=''
 run()
})
$('exit').onclick=stop
$('restart').onclick=()=>{try{run()}catch{fail()}}
function run(){
 cancelAnimationFrame(frame);clear()
 game=new EditorLevelRuntime(source)
 stage.hidden=false;last=performance.now();frame=requestAnimationFrame(draw)
}
function press(id,key){held.set(id,key);actions[key+'Pressed']=true}
for(const [key,text] of Object.entries({left:'←',right:'→',down:'↓',up:'↑',switch:'Stín',climb:'Lano',anchor:'Kotva',throw:'Hod',wand:'Hůlka',slide:'Skluz',use:'Použít',jump:'Skok'})){
 const b=document.createElement('button')
 b.textContent=text
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(e.pointerId,key)}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>held.delete(e.pointerId)
 document.querySelector('nav').append(b)
}
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',Space:'jump',KeyE:'use',KeyS:'switch',KeyL:'climb'}
addEventListener('keydown',e=>{if(game&&keys[e.code]){e.preventDefault();if(!e.repeat)press(e.code,keys[e.code])}})
addEventListener('keyup',e=>held.delete(e.code))
addEventListener('blur',clear)
document.addEventListener('visibilitychange',clear)
function draw(now){
 try{
 const dt=Math.min(.08,(now-last)/1000);last=now
 const has=k=>[...held.values()].includes(k)
 if(!game.won&&!game.lost)stepGameFrame(game,dt,{left:has('left'),right:has('right'),down:has('down'),up:has('up'),jumpHeld:has('jump')||has('up')},actions)
 for(const k of Object.keys(actions))delete actions[k]
 const h=600,w=Math.round(h*stage.clientWidth/stage.clientHeight)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const level=game.level,camera={x:Math.max(0,Math.min(level.width-w,game.actor.x-w*.4)),y:Math.max(0,Math.min(level.height-h,game.actor.y-h*.62))}
 const view={...camera,w,h}
 drawLevelBackground(ctx,w,h,camera,level.setting,1,level)
 ctx.save()
 try{
 ctx.translate(-camera.x,-camera.y)
 drawEditorRuntime(ctx,game,baseAvatar,false,view)
 drawEditorWeather(ctx,level,view,game.time,{runtime:game})
 drawEditorLighting(ctx,level,view,game.time,{runtime:game})
 }finally{ctx.restore()}
 $('state').textContent=game.won?'Dokončeno':game.lost?'Konec hry':'TEST · '+Math.floor(game.time)+' s'
 frame=requestAnimationFrame(draw)
 }catch(e){fail();throw e}
}

