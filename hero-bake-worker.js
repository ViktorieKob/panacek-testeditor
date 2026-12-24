/* Off-main-thread composition of exact dressed frames. Single job, current
 * outfit only, and the decoded images of the current pose only. No physics,
 * input handling, profile writes, or alternative animation renderer. */
const document={createElement(type){
 if(type!=="canvas")throw new Error("Unsupported worker element");
 return new OffscreenCanvas(1,1);
}};
importScripts("/panacek-testeditor/editor-puppet.js?v=batch-motion-2");
const images=new Map();
let configured=false,busy=false;
self.onmessage=async({data})=>{
 const {id,pose,outfit}=data;
 if(busy){self.postMessage({id,error:"Worker busy"});return;}
 busy=true;
 const started=performance.now();
 try{
  if(!configured&&!outfit)throw new Error("Outfit missing");
  const specs=data.images;
  if(!Array.isArray(specs)||!specs.length||specs.length>24||specs.reduce((n,i)=>n+i.width*i.height*4,0)>48*1024*1024)throw new Error("Source budget exceeded");
  // Keep decoded recent poses only within the SAME existing 48 MiB
  // source budget. Evict before decode, reserve every active source, and
  // pass exactly the requested sources into the renderer (not the LRU).
  const budget=48*1024*1024,prepared=[],names=new Set();
  for(const spec of specs){
   const {name,url,width,height}=spec;
   if(!/^[a-zA-Z0-9-]+$/.test(name)||names.has(name)||!(Number.isInteger(width)&&width>0&&Number.isInteger(height)&&height>0))throw new Error("Invalid hero source");
   const u=new URL(url,self.location.origin);
   if(u.origin!==self.location.origin||u.pathname!=="/panacek-testeditor/assets/puppet-lab/"+name+".webp")throw new Error("Unexpected hero source URL");
   names.add(name);prepared.push({...spec,url:u.href,bytes:width*height*4});
  }
  const remove=name=>{images.get(name).image.close();images.delete(name)};
  for(const {name,url,width,height} of prepared){
   const prior=images.get(name);
   if(prior&&(prior.url!==url||prior.image.width!==width||prior.image.height!==height))remove(name);
  }
  const activeBytes=prepared.reduce((sum,s)=>sum+s.bytes,0);
  let spareBytes=0,spareCount=0;
  for(const [name,entry] of images)if(!names.has(name)){spareBytes+=entry.bytes;spareCount++}
  for(const [name,entry] of images){
   if(activeBytes+spareBytes<=budget&&prepared.length+spareCount<=24)break;
   if(!names.has(name)){spareBytes-=entry.bytes;spareCount--;remove(name)}
  }
  for(const {name,url,width,height,bytes} of prepared){
   const prior=images.get(name);
   if(prior){images.delete(name);images.set(name,prior);continue}
   const response=await fetch(url,{credentials:"same-origin",cache:"force-cache"});
   if(!response.ok)throw new Error("Hero asset unavailable");
   const image=await createImageBitmap(await response.blob());
   if(image.width!==width||image.height!==height){image.close();throw new Error("Hero source dimensions changed")}
   images.set(name,{url,image,bytes});
  }
  const frame=EditorPuppetV82.composeHeroWorker(pose,Object.fromEntries(prepared.map(({name})=>[name,images.get(name).image])),outfit);
  configured=true;
  const bitmap=frame.transferToImageBitmap();
  self.postMessage({id,bitmap,ms:performance.now()-started},[bitmap]);
 }catch(error){self.postMessage({id,error:String(error)})}
 finally{busy=false}
};
