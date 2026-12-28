"use strict";
// All added textile decoration is painted into the source garment atlas.
// The existing cut, alpha, occlusion and skeletal transforms are unchanged.
textileDecor=(()=>{
 const patterned=new Set(["shirt-sun","shirt-knit-sweater","shirt-quilted-jacket","shirt-hoodie","shirt-blazer","shirt-wool-coat","pants-denim","pants-green","pants-shorts-long","pants-shorts-sport","pants-shorts-denim","pants-joggers","pants-loose","pants-leggings"]);
 const printable=new Set(["shirt-hoodie","shirt-knit-sweater"]);
 const cache=new Map(),maskCache=new WeakMap();
 function supports(id,key){return key==="pattern"?patterned.has(id):["print","placement"].includes(key)&&printable.has(id)}
 // Pattern scale follows the actual cut: leg panel and sleeve scale are
 // comparable to the trunk, not to the total dimensions of an atlas.
 function period(item){
  if(item.atlas==="top-hoodie-side-v48")return 245;
  if(item.atlas==="cloth")return 132;
  if(item.atlas==="meadow")return item.id==="shirt-sun"?107:96;
  if(item.part==="pants"||item.id.startsWith("pants-"))return 128;
  return 148;
 }
 function weights(item,palette,w,h,x,y,r,g,b){
  const [p,q]=maskWeights(palette.mask,x*1254/w,y*1254/h,r,g,b);
  // Retain the brass hardware of the wool coat, including highlights and
  // dark engraving; the brown wool is not a hardware color mask.
  if(palette.mask==="top-coat"){
   const buttons=[[213,192,17,18],[213,259,17,18],[213,331,17,18],[213,410,17,18],
    [658,195,9,20],[659,264,9,20],[660,333,9,20],[668,410,9,21]];
   let preserve=0;
   for(const [cx,cy,rx,ry] of buttons)preserve=Math.max(preserve,1-smoothMask(.9,1.12,Math.hypot((x-cx)/rx,(y-cy)/ry)));
   return [p*(1-preserve),q*(1-preserve)];
  }
  return [p,q];
 }
 function mask(item,src,palette,d,w,h){
  let map=maskCache.get(src);if(!map){map=new Map();maskCache.set(src,map)}
  const key=palette.mask+"|"+item.atlas;
  if(map.has(key))return map.get(key);
  const a=new Uint8Array(w*h),b=new Uint8Array(w*h);
  for(let k=0,i=0;k<a.length;k++,i+=4){
   if(!d[i+3])continue;
   const [p,q]=weights(item,palette,w,h,k%w,Math.floor(k/w),d[i],d[i+1],d[i+2]);
   a[k]=Math.round(p*255);b[k]=Math.min(255-a[k],Math.round(q*255));
  }
  const value=[a,b];map.set(key,value);return value;
 }
 // Motifs live on the chest/back panel only, never on a sleeve, hood,
 // collar or the canvas above the body. The separate profile painting
 // is foreshortened towards the respective edge of the garment.
 function stamps(item,decor,accent,w,h){
  if(!printable.has(item.id)||decor.print==="none")return [];
  const img=shirtPrintArt(decor.print,accent),front=decor.placement!=="back",back=decor.placement!=="front",out=[];
  function add(cx,cy,sw,sh){
   const x=Math.round(cx-sw/2),y=Math.round(cy-sh/2),c=document.createElement("canvas");
   c.width=Math.round(sw);c.height=Math.round(sh);
   const g=c.getContext("2d");g.drawImage(img,0,0,c.width,c.height);
   out.push({x,y,w:c.width,h:c.height,data:g.getImageData(0,0,c.width,c.height).data});
  }
  if(item.atlas==="top-hoodie-side-v48"){
   if(front)add(568,504,102,220);
   if(back)add(225,481,96,220);
  }else if(item.id==="shirt-hoodie"){
   if(front)add(199,180,118,118);
   if(back)add(848,270,157,157);
   if(front)add(605,175,63,128);
   if(back)add(447,175,63,128);
  }else{
   if(front)add(270,218,170,170);
   if(back)add(1177,221,176,176);
   if(front)add(833,207,75,170);
   if(back)add(604,210,75,170);
  }
  return out;
 }
 function texture(item,src,decor){
  if(!patterned.has(item.id)||decor.pattern==="original"&&decor.print==="none")return null;
  const entry=wardrobeById[item.id],palette=entry.palette,colors=colorsFor(item.id),native=palette.sourceDefaults||palette.defaults;
  const slot=item.id+"|"+item.atlas,key=[decor.pattern,decor.print,decor.placement,...colors].join("|"),old=cache.get(slot);
  if(old?.key===key&&old.src===src){cache.delete(slot);cache.set(slot,old);return old.canvas}
  const w=src.width,h=src.height,c=document.createElement("canvas");c.width=w;c.height=h;
  const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(src,0,0);
  const pixels=g.getImageData(0,0,w,h),d=pixels.data,[main,trim]=mask(item,src,palette,d,w,h),base=native.map(rgb),target=colors.map(rgb);
  const hasPattern=decor.pattern!=="original",tile=hasPattern?patternTile(decor.pattern,...colors):null,step=period(item);
  const active=colors.map((color,i)=>color!==native[i]),reference=Math.max(1,luma(base[0]));
  const table=base.map((b,i)=>Array.from({length:256},(_,v)=>shadeRgb([v,v,v],b,target[i])));
  const xTile=Array.from({length:w},(_,x)=>Math.floor(x%step*112/step)*4);
  const yTile=Array.from({length:h},(_,y)=>Math.floor(y%step*112/step)*112*4);
  for(let y=0,k=0,i=0;y<h;y++)for(let x=0;x<w;x++,k++,i+=4){
   if(!d[i+3])continue;
   const p=main[k]/255,q=trim[k]/255;if(!(p||q))continue;
   const v=Math.round(luma([d[i],d[i+1],d[i+2]])),light=Math.max(.12,Math.min(1.48,v/reference)),at=yTile[y]+xTile[x];
   for(let j=0;j<3;j++){
    const ink=hasPattern?(light<=1?tile[at+j]*light:tile[at+j]+(255-tile[at+j])*(light-1)*.52):active[0]?table[0][v][j]:d[i+j];
    const edge=active[1]?table[1][v][j]:d[i+j];
    d[i+j]=d[i+j]*(1-p-q)+ink*p+edge*q;
   }
  }
  // Print is shaded by fabric and limited by the textile's primary mask.
  // Alpha is never changed, so hands and the established garment layers
  // naturally occlude it in every pose.
  for(const stamp of stamps(item,decor,colors[1],w,h)){
   for(let yy=0;yy<stamp.h;yy++)for(let xx=0;xx<stamp.w;xx++){
    const x=stamp.x+xx,y=stamp.y+yy;if(x<0||y<0||x>=w||y>=h)continue;
    const k=y*w+x,i=k*4,j=(yy*stamp.w+xx)*4;
    if(!d[i+3]||!stamp.data[j+3])continue;
    const a=stamp.data[j+3]/255*main[k]/255*.92;
    const shade=Math.max(.58,Math.min(1.16,luma([d[i],d[i+1],d[i+2]])/Math.max(1,luma(target[0]))*.38+.62));
    for(let n=0;n<3;n++)d[i+n]=d[i+n]*(1-a)+stamp.data[j+n]*shade*a;
   }
  }
  g.putImageData(pixels,0,0);
  cache.delete(slot);cache.set(slot,{key,src,canvas:c});
  while(cache.size>6)cache.delete(cache.keys().next().value);
  return c;
 }
 // The original denim bolt is assembled from overlapping source tiles.
 // Apply a continuous pattern after that construction; otherwise each
 // repeat would be cross-faded with a different flower or stripe.
 function denimPattern(item){return item.id==="pants-denim"&&shirtDecoration(item.id).pattern!=="original"}
 function paintDenimSheet(item,c){
  if(!denimPattern(item))return;
  const colors=colorsFor(item.id),kind=shirtDecoration(item.id).pattern,ink=patternTile(kind,...colors);
  const g=c.getContext("2d"),w=c.width,h=c.height,im=g.getImageData(0,0,w,h),d=im.data;
  const ref=Math.max(1,luma(rgb(colors[0]))),repeat=112;
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
   if(!d[k+3])continue;
   const at=4*((y%repeat)*112+x%repeat),v=Math.max(.15,Math.min(1.48,luma([d[k],d[k+1],d[k+2]])/ref));
   for(let j=0;j<3;j++)d[k+j]=v<=1?ink[at+j]*v:ink[at+j]+(255-ink[at+j])*(v-1)*.52;
  }
  g.putImageData(im,0,0);
 }
 return {supports,texture,weights,denimPattern,paintDenimSheet};
})();