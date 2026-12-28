const editorStudioGeometryCache=new WeakMap();
function editorStudioArtValid(ref){
  return !!ref&&typeof ref.id==="string"&&ref.id.length>0&&ref.id.length<=160&&["lamp","block","outBench"].includes(ref.type)&&
    /^[a-zA-Z0-9-]{1,160}$/.test(ref.version)&&/^[a-f0-9]{64}$/.test(ref.sha256)&&Number.isInteger(ref.width)&&Number.isInteger(ref.height)&&ref.width>0&&ref.height>0&&ref.width<=8192&&ref.height<=8192&&
    Array.isArray(ref.paths)&&ref.paths.length>0&&ref.paths.length<=32&&ref.paths.reduce((n,p)=>n+(Array.isArray(p)?p.length:10000),0)<=512&&
    ref.paths.every(p=>Array.isArray(p)&&p.length>=3&&p.every(q=>Array.isArray(q)&&q.length===2&&q.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
}
function editorStudioArtGeometry(ref){
  if(!editorStudioArtValid(ref))return null;
  return editorStudioContourGeometry(ref);
}
// Shared contour triangulation/decomposition, separate from immutable image refs.
function editorStudioContourGeometry(ref){
  if(editorStudioGeometryCache.has(ref))return editorStudioGeometryCache.get(ref);
  const points=ref.paths.flat(),ys=[...new Set(points.map(p=>p[1]))].sort((a,b)=>a-b);
  const edges=ref.paths.flatMap(path=>path.map((a,i)=>[a,path[(i+1)%path.length]]).filter(([a,b])=>a[1]!==b[1]));
  const pieces=[];let previous=new Map();const merge=typeof ref.sprite==="string";
  // Even-odd contour fill as convex horizontal trapezoids: holes stay empty,
  // both sloping and vertical edges retained; avoid feeding concave polygons to SAT.
  for(let i=1;i<ys.length;i++){
    const lo=ys[i-1],hi=ys[i],mid=(lo+hi)/2;
    const crossing=edges.filter(([a,b])=>mid>Math.min(a[1],b[1])&&mid<Math.max(a[1],b[1])).map(([a,b])=>{
      const x=y=>a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
      return {x:x(mid),lo:x(lo),hi:x(hi)};
    }).sort((a,b)=>a.x-b.x);
    if(crossing.length%2)return null;
    const next=new Map();
    for(let j=0;j<crossing.length;j+=2){
      const a=crossing[j],b=crossing[j+1];if(b.x-a.x<=1e-8)continue;
      const key=(l,r)=>[l,r].map(v=>Math.round(v*1e9)).join(":");
      const prior=merge?previous.get(key(a.lo,b.lo)):null;
      const sl=(a.hi-a.lo)/(hi-lo),sr=(b.hi-b.lo)/(hi-lo);
      if(prior&&Math.abs(prior.sl-sl)<1e-7&&Math.abs(prior.sr-sr)<1e-7){
        prior.p[2]=[b.hi,hi];prior.p[3]=[a.hi,hi];next.set(key(a.hi,b.hi),prior);
      }else{
        const p=[[a.lo,lo],[b.lo,lo],[b.hi,hi],[a.hi,hi]];
        pieces.push(p);if(merge)next.set(key(a.hi,b.hi),{p,sl,sr});
      }
    }
    previous=next;if(pieces.length>2048)return null;
  }
  const geometry={pieces:pieces.map(p=>p.filter((q,k,all)=>q[0]!==all[(k+all.length-1)%all.length][0]||q[1]!==all[(k+all.length-1)%all.length][1])).filter(p=>p.length>=3),points};editorStudioGeometryCache.set(ref,geometry);return geometry;
}
window.previewShape=(ref,bitmap)=>{
 if(window.parent===window||!editorStudioArtValid(ref)||ref.width!==bitmap.width||ref.height!==bitmap.height)throw Error()
 const geometry=editorStudioArtGeometry(ref)
 if(!geometry?.pieces.length)throw Error()
 const el=document.querySelector('canvas'),ctx=el.getContext('2d')
 const scale=Math.min(900/ref.width,440/ref.height)
 const w=el.width=Math.max(1,Math.round(scale*ref.width)),h=el.height=Math.max(1,Math.round(scale*ref.height))
 const path=new Path2D()
 for(const polygon of geometry.pieces){
  polygon.forEach(([x,y],i)=>i?path.lineTo(x*w,y*h):path.moveTo(x*w,y*h))
  path.closePath()
 }
 const status=document.querySelector('output')
 function paint(x,y){
  ctx.clearRect(0,0,w,h)
  ctx.drawImage(bitmap,0,0,w,h)
  ctx.fillStyle='#44ddad66';ctx.fill(path)
  if(x===undefined){status.textContent='Počet dílů obrysu: '+geometry.pieces.length;return}
  const hit=ctx.isPointInPath(path,x,y)
  status.textContent=hit?'Uvnitř obrysu':'Mimo obrys'
  ctx.beginPath();ctx.arc(x,y,8,0,2*Math.PI)
  ctx.fillStyle=hit?'#60ff9d':'#ffb654';ctx.fill()
  ctx.strokeStyle='#111';ctx.stroke()
 }
 paint()
 el.onpointerdown=el.onpointermove=e=>{
  const b=el.getBoundingClientRect()
  paint((e.clientX-b.left)*w/b.width,(e.clientY-b.top)*h/b.height)
 }
 installMotion(ref,bitmap,geometry,paint)
 addEventListener('pagehide',()=>bitmap.close(),{once:true})
}
const editorStudioWorldBounds=new WeakMap()
function editorActorPolygon(actor,body){
  const half=actor.halfWidth||12,angle=actor.bodyAngle||0;
  return [[-half,-body],[half,-body],[half,0],[-half,0]].map(([x,y])=>[actor.x+x*Math.cos(angle)-y*Math.sin(angle),actor.y+x*Math.sin(angle)+y*Math.cos(angle)]);
}

function editorBlockContact(actor,body,polygon) {
  // The original SAT axes and tie order are kept exactly. A far, unrotated
  // actor can be rejected without allocating its corners or any SAT axes.
  const angle=actor.bodyAngle||0,half=actor.halfWidth||12;
  if(!angle&&body>=0&&half>=0&&polygon.length){
    const cached=editorStudioWorldBounds.get(polygon);
    let {left,right,top,bottom}=cached||{left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
    if(!cached)for(const point of polygon){
      left=Math.min(left,point[0]);right=Math.max(right,point[0]);
      top=Math.min(top,point[1]);bottom=Math.max(bottom,point[1]);
    }
    // Strict separation only; the precise original epsilon stays in SAT.
    if(actor.x+half<left||actor.x-half>right||actor.y<top||actor.y-body>bottom)return null;
  }
  const actorPolygon=editorActorPolygon(actor,body);
  const cos=Math.cos(angle),sin=Math.sin(angle);
  let result=null;
  function axis(nx,ny){
    let min=Infinity,max=-Infinity,low=Infinity,high=-Infinity;
    for(const point of polygon){
      const p=point[0]*nx+point[1]*ny;
      min=Math.min(min,p);max=Math.max(max,p);
    }
    for(const point of actorPolygon){
      const p=point[0]*nx+point[1]*ny;
      low=Math.min(low,p);high=Math.max(high,p);
    }
    if(high<=min+.0001||low>=max-.0001)return false;
    const negative=min-high,positive=max-low;
    const depth=Math.abs(negative)<positive?negative:positive;
    if(!result||Math.abs(depth)<result.depth)result={x:nx*depth,y:ny*depth,depth:Math.abs(depth),nx:nx*Math.sign(depth),ny:ny*Math.sign(depth)};
    return true;
  }
  if(!axis(cos,sin)||!axis(-sin,cos))return null;
  for(let i=0;i<polygon.length;i++){
    const next=polygon[(i+1)%polygon.length];
    const dx=next[0]-polygon[i][0],dy=next[1]-polygon[i][1],length=Math.hypot(dx,dy);
    if(length&&!axis(-dy/length,dx/length))return null;
  }
  return result;
}

function installMotion(ref,bitmap,geometry,paint){
 const toggle=document.querySelector('#motion'),bar=document.querySelector('#controls')
 if(ref.type!=='block')return
 toggle.hidden=false
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
 const status=document.querySelector('output')
 const scale=180/Math.max(bitmap.width,bitmap.height)
 const w=Math.max(1,Math.round(bitmap.width*scale)),h=Math.max(1,Math.round(bitmap.height*scale))
 const left=130-w/2,top=90
 const polygons=geometry.pieces.map(piece=>piece.map(([x,y])=>[left+w*x,top+h*y]))
 const original=[canvas.width,canvas.height,canvas.onpointerdown]
 let frame=0,prev=0,acc=0,running=false,actor,dir=0
 let jumped=false,walked=0,done=false; function start(x=130){jumped=false;walked=0;
  actor={x,y:40,vy:0,grounded:false,halfWidth:12}
  dir=0
 }
 function step(){
  actor.vy=Math.min(360,actor.vy+1100/120)
  const before=actor.x,wasGrounded=actor.grounded;actor.x+=dir*84/120
  actor.y+=actor.vy/120
  actor.grounded=false
  for(let i=0;i<3;i++){
   let hit=false
   for(const polygon of polygons){
    const c=editorBlockContact(actor,32,polygon)
    if(!c)continue
    hit=true
    actor.x+=c.x;actor.y+=c.y
    if(c.ny<-.55&&actor.vy>=0){actor.grounded=true;actor.vy=0}
    if(c.ny>.55&&actor.vy<0)actor.vy=0
   }
   if(!hit)break
  }
  if(actor.grounded&&wasGrounded&&dir)walked+=Math.max(0,dir*(actor.x-before))
  if(!done&&actor.grounded&&jumped&&walked>=8){
   done=true
   window.dispatchEvent(new Event('block-tested'))
  }
 }
 function draw(t){
  if(!running)return
  acc+=Math.min(60,t-prev);prev=t
  while(acc>=1000/120){step();acc-=1000/120}
  ctx.setTransform(3,0,0,3,0,0)
  ctx.clearRect(0,0,260,top+h+30)
  ctx.drawImage(bitmap,left,top,w,h)
  const {x,y}=actor
  ctx.fillStyle='#ffd798';ctx.beginPath();ctx.arc(x,y-23,9,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#342534';ctx.fillRect(x-5,y-25,2,3);ctx.fillRect(x+3,y-25,2,3)
  ctx.fillStyle='#e56757';ctx.fillRect(x-7,y-14,14,10)
  ctx.fillStyle='#b9e1ff';ctx.fillRect(x-7,y-4,5,4);ctx.fillRect(x+2,y-4,5,4)
  ctx.strokeStyle='#50eac4';ctx.lineWidth=.6;ctx.strokeRect(x-12,y-32,24,32)
  const fell=y>top+h+62||x<0||x>260
  const label=fell?'Pád · klepni na plochu':actor.grounded?'Na povrchu':'Ve vzduchu'
  if(status.textContent!==label)status.textContent=label
  if(!fell)frame=requestAnimationFrame(draw)
  else frame=0
 }
 function restart(x){
  start(x)
  if(!frame){prev=performance.now();frame=requestAnimationFrame(draw)}
 }
 toggle.onclick=()=>{
  running=!running
  bar.hidden=!running
  toggle.textContent=running?'Obrys':'Zkusit pohyb'
  if(running){
   canvas.width=780;canvas.height=3*(top+h+30)
   canvas.onpointermove=null
   canvas.onpointerdown=e=>{const b=canvas.getBoundingClientRect();restart((e.clientX-b.left)*260/b.width)}
   restart()
  }else{
   cancelAnimationFrame(frame);frame=0
   canvas.width=original[0];canvas.height=original[1]
   canvas.onpointerdown=canvas.onpointermove=original[2]
   paint()
  }
 }
 for(const button of bar.querySelectorAll('[data-dir]')){
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);dir=Number(button.dataset.dir)}
  button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>dir=0
 }
 document.querySelector('#jump').onclick=()=>{if(actor.grounded){jumped=true;actor.vy=-250;actor.grounded=false}}
 document.querySelector('#restart').onclick=()=>restart()
 window.addEventListener('blur',()=>dir=0)
}
window.previewMap=(input,ref,bitmap)=>{
 if(window.parent===window||ref.type!=='block'||!editorStudioArtValid(ref)||bitmap.width!==ref.width||bitmap.height!==ref.height)throw Error()
 const {width:w,height:h,blocks,objects}=input
 if(![w,h].every(v=>Number.isFinite(v)&&v>0)||!Array.isArray(blocks)||!Array.isArray(objects))throw Error()
 const id=crypto.randomUUID()
 const draft=structuredClone(input)
 const geometry=editorStudioArtGeometry(ref)
 if(!geometry?.pieces.length)throw Error()
 const block={id,type:'block',shape:'rect',behavior:'solid',studioArt:ref,x:0,y:0}
 draft.blocks.push(block)
 draft.category='test'
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const scale=Math.min(1600/w,850/h)
 canvas.width=Math.max(1,w*scale);canvas.height=Math.max(1,h*scale)
 canvas.style='width:100%;height:auto;max-height:none;touch-action:none;display:block;background:#131122'
 const size=document.createElement('input'),label=document.createElement('label')
 size.type='range';size.min=1;size.max=100;size.value=25
 label.append('Velikost ',size)
 const out=document.createElement('output'),reset=document.createElement('button')
 reset.textContent='Na střed'
 const note=document.createElement('p')
 note.textContent='Schéma kopie · klepni na místo nebo táhni. Světlé plochy označují bloky, fialové objekty.'
 document.body.replaceChildren(note,canvas,label,reset,document.createElement('br'),out)
 let x=w/2,y=h/2
 function draw(){
  const ratio=Math.min(w/ref.width,h/ref.height)*Number(size.value)/100
  block.w=ratio*ref.width;block.h=ratio*ref.height
  block.x=Math.max(0,Math.min(w-block.w,x-block.w/2))
  block.y=Math.max(0,Math.min(h-block.h,y-block.h/2))
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  ctx.clearRect(0,0,w,h)
  for(const items of [blocks,objects]){
   ctx.fillStyle=items===blocks?'#92b9bd99':'#a570cba0'
   for(const o of items)if(o&&[o.x,o.y].every(Number.isFinite))ctx.fillRect(o.x,o.y,o.w||12,o.h||12)
  }
  ctx.drawImage(bitmap,block.x,block.y,block.w,block.h)
  ctx.lineWidth=2/scale;ctx.strokeStyle='#ffdc78'
  for(const path of ref.paths){
   ctx.beginPath()
   path.forEach(([a,b],i)=>ctx[i?'lineTo':'moveTo'](block.x+a*block.w,block.y+b*block.h))
   ctx.closePath();ctx.stroke()
  }
  const placed=block
  report(placed)
 }
 function verify(){
  const copy=JSON.parse(JSON.stringify(draft))
  const placed=copy.blocks.at(-1)
  if(placed.id!==id||placed.studioArt.sha256!==ref.sha256||!editorStudioArtGeometry(placed.studioArt)?.pieces.length)throw Error()
  report(placed)
 }
 function report(placed){
  out.textContent='Kopie · X '+Math.round(placed.x)+' · Y '+Math.round(placed.y)+' · '+Math.round(placed.w)+' × '+Math.round(placed.h)
 }
 function move(e){
  const box=canvas.getBoundingClientRect()
  x=w*(e.clientX-box.left)/box.width;y=h*(e.clientY-box.top)/box.height
  draw()
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);move(e)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))move(e)}
 canvas.onlostpointercapture=verify
 size.oninput=draw;size.onchange=verify
 reset.onclick=()=>{x=w/2;y=h/2;draw();verify()}
 draw();verify()
 const walk=document.createElement('button'),controls=document.createElement('div')
 walk.textContent='Zkusit chůzi'
 controls.hidden=true
 label.before(walk,controls)
 const editNote=note.textContent
 let player,terrain,background,frame=0,last=0,dir=0,elapsed=0
 function button(text,action){
  const b=document.createElement('button')
  b.textContent=text;b.style='touch-action:none;min-width:46px;min-height:44px;margin:2px'
  b.onclick=action;controls.append(b);return b
 }
 for(const d of [-1,1]){
  const b=button(d<0?'←':'→')
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);dir=d}
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>dir=0
 }
 button('Skok',()=>{if(player?.floor){player.vy=-310;player.floor=''}})
 button('Znovu',()=>spawn())
 function spawn(px=block.x+block.w/2,py=block.y-24){
  player={x:px,y:py,vy:0,halfWidth:12,floor:''}
  dir=0
 }
 function prepare(){
  terrain=[]
  let skipped=0
  for(const b of draft.blocks){
   if(!b||![b.x,b.y,b.w,b.h].every(Number.isFinite)||b.w<=0||b.h<=0||
     b.angle||b.rotation||b.flipX||b.flipY||b.passBelow||b.passAbove||b.passFromLeft||b.passFromRight||
     (b.behavior&&b.behavior!=='solid')||(!b.studioArt&&b.shape&&b.shape!=='rect')){skipped++;continue}
   const pieces=b.studioArt?editorStudioArtGeometry(b.studioArt)?.pieces:[[[0,0],[1,0],[1,1],[0,1]]]
   if(!pieces?.length){skipped++;continue}
   for(const piece of pieces)terrain.push({own:b===block,polygon:piece.map(([u,v])=>[b.x+u*b.w,b.y+v*b.h])})
  }
  note.textContent='Model pevných bloků · klepnutím přesuň postavu. Vynecháno bloků: '+skipped
  background=document.createElement('canvas')
  background.width=canvas.width;background.height=canvas.height
  background.getContext('2d').drawImage(canvas,0,0)
 }
 function step(){
  const a=player
  if(a.y>h+50)return
  a.x=Math.max(12,Math.min(w-12,a.x+dir*155/120))
  a.vy=Math.min(460,a.vy+1050/120)
  a.y+=a.vy/120;a.floor=''
  for(let i=0;i<3;i++){
   let hit=false
   for(const {polygon,own} of terrain){
    const c=editorBlockContact(a,32,polygon)
    if(!c)continue
    hit=true;a.x+=c.x;a.y+=c.y
    if(c.ny<-.55&&a.vy>=0){a.vy=0;a.floor=own?'Vložený blok':'Okolní blok'}
    if(c.ny>.55&&a.vy<0)a.vy=0
   }
   if(!hit)break
  }
 }
 function tick(now){
  if(!player)return
  elapsed+=Math.min(70,now-last);last=now
  while(elapsed>=1000/120){step();elapsed-=1000/120}
  ctx.clearRect(0,0,w,h);ctx.drawImage(background,0,0,w,h)
  ctx.fillStyle='#ffda73';ctx.fillRect(player.x-12,player.y-32,24,32)
  ctx.fillStyle='#20223a';ctx.fillRect(player.x-6,player.y-26,4,4);ctx.fillRect(player.x+3,player.y-26,4,4)
  const msg=player.floor||(player.y>h+50?'Pád · zvol Znovu':'Ve vzduchu')
  if(out.textContent!==msg)out.textContent=msg
  frame=requestAnimationFrame(tick)
 }
 const drag=canvas.onpointermove,down=canvas.onpointerdown
 walk.onclick=()=>{
  if(!player){
   verify();prepare();spawn()
   canvas.onpointermove=canvas.onlostpointercapture=null
   canvas.onpointerdown=e=>{const b=canvas.getBoundingClientRect();spawn((e.clientX-b.left)*w/b.width,(e.clientY-b.top)*h/b.height)}
   walk.textContent='Upravit polohu';controls.hidden=false;label.hidden=reset.hidden=true
   last=performance.now();elapsed=0;frame=requestAnimationFrame(tick)
  }else{
   cancelAnimationFrame(frame);player=terrain=background=null
   canvas.onpointermove=drag;canvas.onpointerdown=down;canvas.onlostpointercapture=verify
   note.textContent=editNote;walk.textContent='Zkusit chůzi';controls.hidden=true;label.hidden=reset.hidden=false
   draw()
  }
 }
 window.addEventListener('blur',()=>dir=0)
}
