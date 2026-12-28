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
 addEventListener('pagehide',()=>bitmap.close(),{once:true})
}

