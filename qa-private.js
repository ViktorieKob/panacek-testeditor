// Private images must never fall through to the public gallery, even on cache eviction.
(()=>{
 const original=window.editorStudioArtImage
 let current=null
 window.editorStudioArtImage=ref=>ref?.version?.startsWith('qa-private-')?
   (current&&current.digest===ref.sha256?current.img:null):original(ref)
 window.qaImage=next=>{current=next}
})()

