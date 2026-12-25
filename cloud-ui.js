import {connect} from './pages-cloud.mjs?v=2'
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
