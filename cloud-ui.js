import {connect} from './pages-cloud.mjs'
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
  fill('local',Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>local(k.slice(prefix.length))))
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
      el('upload').disabled=!el('local').value
      el('restore').disabled=!el('remote').value
    }
  })
}
bind('login','submit',async()=>{
  const [email,pw]=el('login').querySelectorAll('input')
  try{
    client=await connect(key,email.value.trim(),pw.value)
    await refresh()
    el('account').textContent=email.value
    el('login').hidden=true
    el('workspace').hidden=el('logout').hidden=false
    message('Přihlášeno')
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
bind('restore','click',async()=>{
  const {name,level}=await client.read(el('remote').value)
  if(!Array.isArray(level.blocks)||!Array.isArray(level.objects))throw Error()
  const id=crypto.randomUUID()
  localStorage.setItem(prefix+id,JSON.stringify({id,name:name.slice(0,86)+' (obnoveno)',level:{...level,category:'test'},revision:1,updated_at:new Date().toISOString()}))
  await refresh()
  el('local').value=id
  message('Kopie byla obnovena do zařízení.')
})
bind('logout','click',async()=>{
  try{await client.logout();message('Odhlášeno')}
  finally{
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
