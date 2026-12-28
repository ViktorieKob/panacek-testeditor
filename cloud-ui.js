import {connect} from './pages-cloud.mjs?v=4'
const key='sb_publishable_rW6Lj-Z98gGednMnbMy1Yg_cPqZT4n6'
const el=id=>document.getElementById(id)
const prefix='panacek-testeditor-v1:'
let client
const message=text=>document.querySelector('output').textContent=text
const local=id=>JSON.parse(localStorage.getItem(prefix+id))
function fill(id,rows){
  const select=el(id)
  select.replaceChildren(...rows.map(r=>new Option(r.name+' · '+new Date(r.updated_at).toLocaleString('cs'),r.id)))
  if(!rows.length)select.add(new Option('Zatím prázdné',''))
  select.disabled=!rows.length
}
async function refresh(){
  fill('remote',await client.list())
  reloadLocal()
}
function bind(id,event,action){
  el(id).addEventListener(event,async e=>{
    e.preventDefault()
    document.querySelectorAll('button').forEach(b=>b.disabled=true)
    message('Pracuji…')
    try{await action()}catch(error){
      message(id==='login'?'Přihlášení se nezdařilo. Ověř údaje a oprávnění.':'Operace se nezdařila. Zkontroluj seznam kopií, připojení a přihlášení.')
    }finally{
      document.querySelectorAll('button').forEach(b=>b.disabled=false)
      el('disable').disabled=el('enable').disabled=el('upload').disabled=!el('local').value
      el('continue').disabled=el('restore').disabled=!el('remote').value
    }
  })
}
let registering=false
function switchMode(value){
  registering=value
  el('login').reset()
  el('repeat').hidden=el('info').hidden=!value
  el('repeat').querySelector('input').required=value
  el('login').querySelector('[type=password]').autocomplete=value?'new-password':'current-password'
  el('submit').textContent=value?'Vytvořit účet a odeslat ověření':'Přihlásit se'
  el('mode').textContent=value?'Zpět k přihlášení':'První přístup · vytvořit účet'
  message('')
}
el('mode').disabled=false
el('mode').onclick=()=>switchMode(!registering)
bind('login','submit',async()=>{
  const [email,pw]=el('login').querySelectorAll('input')
  if(registering){
    const repeat=el('repeat').querySelector('input')
    if(pw.value.length<12)return message('Zvol heslo dlouhé alespoň 12 znaků.')
    if(pw.value!==repeat.value)return message('Hesla se neshodují.')
    try{
      const response=await fetch('https://hgvyyoghbbharjleezsd.supabase.co/auth/v1/signup',{
        method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
        body:JSON.stringify({email:email.value.trim(),password:pw.value}),redirect:'error',cache:'no-store'})
      if(!response.ok){
        message(response.status===429?'Limit e-mailů byl vyčerpán. Zkus to později.':'Registrace se nezdařila. Zkontroluj adresu a heslo nebo se přihlas.')
        return
      }
      switchMode(false)
      message('Zkontroluj e-mail i spam. Po potvrzení odkazu se vrať do této karty a přihlas se. Pokud už účet máš, přihlas se rovnou.')
    }catch{message('Nepodařilo se spojit se službou.')}
    finally{pw.value=repeat.value=''}
    return
  }
  try{
    client=await connect(key,email.value.trim(),pw.value)
    await refresh()
    el('account').textContent=email.value
    el('login').hidden=true
    el('workspace').hidden=el('logout').hidden=false
    message('Přihlášeno');resume()
  }catch(e){if(client)await client.logout();client=null;throw e}
  finally{pw.value=''}
})
bind('upload','click',async()=>{
  const src=local(el('local').value)
  const id=await client.copy(src)
  await refresh()
  el('remote').value=id
  message('Záloha vytvořena.')
})
bind('restore','click',()=>restore(false))
bind('continue','click',()=>restore(true))
async function restore(sync){
  const {name,level,id:remoteId,revision}=await client.read(el('remote').value)
  if(!Array.isArray(level.blocks)||!Array.isArray(level.objects))throw Error()
  const id=crypto.randomUUID()
  localStorage.setItem(prefix+id,JSON.stringify({id,name:name.slice(0,86)+' (obnoveno)',level:{...level,category:'test'},revision:1,updated_at:new Date().toISOString()}))
  if(sync){link(id,remoteId,revision,1);report('Cloud · uloženo')}
  await refresh()
  el('local').value=id
  message('Kopie byla obnovena do zařízení.')
}
bind('logout','click',async()=>{
  el('trial').replaceChildren();el('blockList').replaceChildren();try{await client.logout();message('Odhlášeno')}
  finally{
    for(const timer of waiting.values())clearTimeout(timer)
    waiting.clear()
    report('TEST · místní ukládání')
    client=null
    el('account').textContent=''
    el('workspace').hidden=el('logout').hidden=true
    el('login').hidden=false
    el('login').reset()
    fill('local',[]);fill('remote',[])
  }
})
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
el('login').querySelector('button').disabled=false

const embedded=parent!==window
function report(text){
  el('sync-state').textContent=text
  if(embedded)parent.postMessage({type:'cloud-status',text},location.origin)
}
const ownerKey=()=> 'ps-sync-v1:'+client.uid+':'
const linkKey=id=>ownerKey()+id
function link(id,cloudId,revision,localRevision){
  localStorage.setItem(linkKey(id),JSON.stringify({cloudId,revision,localRevision}))
}
const waiting=new Map()
function queue(id,delay=1500){
  if(!embedded || !client || el('workspace').hidden || !localStorage.getItem(linkKey(id)))return
  const account=client
  const key=linkKey(id)
  if(waiting.has(key))clearTimeout(waiting.get(key))
  report('Cloud · čeká na uložení')
  waiting.set(key,setTimeout(async()=>{
    waiting.delete(key)
    async function run(){
      if(client!==account)return
      const row=local(id), binding=JSON.parse(localStorage.getItem(key))
      if(!binding||!row)return
      if(row.revision>binding.localRevision){
        const revision=await account.update(binding.cloudId,binding.revision,row)
        localStorage.setItem(key,JSON.stringify({...binding,revision,localRevision:row.revision}))
      }
      if(client===account)report(waiting.size?'Cloud · čeká na uložení':'Cloud · uloženo')
    }
    try{
      if(navigator.locks)await navigator.locks.request(key,run)
      else await run()
    }catch(error){
      if(client!==account)return
      if(error.message==='conflict')report('Cloud · konflikt, vytvoř novou kopii')
      else if(error.message==='HTTP 401')report('Cloud · přihlas se znovu')
      else if(error.message==='size')report('Cloud · level přesahuje 1 MB')
      else{
        queue(id,30000)
        report('Jen místně · zkusím znovu')
      }
    }
  },delay))
}
function resume(){
  if(!embedded||!client||el('workspace').hidden)return
  for(const key of Object.keys(localStorage).filter(k=>k.startsWith(ownerKey()))){
    const id=key.slice(ownerKey().length)
    if(local(id)?.revision>JSON.parse(localStorage.getItem(key)).localRevision)queue(id,0)
  }
}
function reloadLocal(){
  const before=el('local').value
  fill('local',Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>local(k.slice(prefix.length))))
  if(before && local(before))el('local').value=before
  el('upload').disabled=el('enable').disabled=!el('local').value
}
addEventListener('online',resume)
addEventListener('message',e=>{
  if(!embedded||e.origin!==location.origin||e.source!==parent||!client||el('workspace').hidden)return
  if(e.data?.type==='saved')queue(e.data.id)
  if(e.data?.type==='refresh-local')reloadLocal()
})
el('auto').hidden=el('switches').hidden=el('continue').hidden=!embedded
bind('enable','click',async()=>{
  const row=local(el('local').value)
  const id=await client.copy(row)
  link(row.id,id,1,row.revision)
  report('Cloud · uloženo')
  await refresh()
  el('remote').value=id
  message('Automatické ukládání zapnuto pro '+row.name)
  resume()
})
bind('disable','click',async()=>{
  const key=linkKey(el('local').value)
  clearTimeout(waiting.get(key));waiting.delete(key)
  if(navigator.locks)await navigator.locks.request(key,()=>localStorage.removeItem(key))
  else localStorage.removeItem(key)
  report('Vybraný level · jen místně')
  message('Další změny tohoto levelu zůstanou v zařízení.')
})
bind('blocks','click',async()=>{
 el('trial').replaceChildren()
 el('blockList').replaceChildren()
 const rows=await client.blocks()
 el('blockList').replaceChildren(...rows.map(r=>new Option(r.asset_id+' · verze '+r.revision,r.edition)))
 message(rows.length?'Vyber blok pro izolovanou zkoušku.':'Žádný dostupný blok.')
})
bind('showBlock','click',()=>showEdition(false))
bind('mapTrial','click',()=>showEdition(true))
async function showEdition(map){
 const source=map&&el('local').value?local(el('local').value):null
 if(map&&!source?.level)return message('Vyber místní testovací level v části záloh.')
 el('trial').replaceChildren()
 const id=el('blockList').value
 if(!id)return message('Nejdřív načti seznam bloků.')
 const rows=await client.blocks(id)
 if(rows.length!==1||rows[0].edition!==id)return message('Vydání už není dostupné.')
 const row=rows[0],raw=row.image.slice(2)
 if(raw.length>8388608||raw.length<66||raw.length%2||!/^[a-f0-9]+$/i.test(raw))throw Error()
 const bytes=new Uint8Array(raw.length/2)
 for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(raw.slice(i*2,i*2+2),16)
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
 if(sha!==row.digest)throw Error()
 const frame=document.createElement('iframe')
 frame.style='width:100%;height:355px;border:none'
 frame.title='Soukromá zkouška bloku'
 try{
  await new Promise((ok,fail)=>{
   const timer=setTimeout(fail,15000)
   frame.onload=()=>{clearTimeout(timer);ok()}
   frame.src='shape-preview.html?v=5'
   el('trial').replaceChildren(frame)
  })
  const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
  try{const show=map?ref=>frame.contentWindow.previewMap(source.level,ref,bitmap):ref=>frame.contentWindow.previewShape(ref,bitmap);show({id:row.asset_id,version:'test-'+row.revision,type:'block',sha256:sha,width:bitmap.width,height:bitmap.height,paths:row.paths})}
  catch(e){bitmap.close();throw e}
  message(map?'Kopie v paměti · '+source.name+' · bez ukládání':'Soukromá zkouška · bez změny mapy.')
 }catch(e){frame.remove();throw e}
}
