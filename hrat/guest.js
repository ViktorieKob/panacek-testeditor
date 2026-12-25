(()=>{
 const get=window.fetch.bind(window);
 window.fetch=async(input,init={})=>{
   const url=new URL(input instanceof Request?input.url:input,location.href);
   if(url.origin===location.origin && url.pathname.startsWith('/panacek-testeditor/hrat/') && (init.method||input.method||'GET')==='GET')return get(input,init);
   return Response.json({error:'Offline demo'},{status:404});
 };
})();