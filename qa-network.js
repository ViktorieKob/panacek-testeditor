(()=>{
 const request=window.fetch.bind(window)
 window.fetch=(input,options={})=>{
  const url=new URL(input instanceof Request?input.url:input,location.href)
  const method=(options.method||(input instanceof Request?input.method:'GET')).toUpperCase()
  if(url.origin===location.origin&&method==='GET'){
   if(url.pathname==='/api/studio-terrain-replacements')return Promise.resolve(new Response(null,{status:204}))
   if(url.pathname.startsWith('/panacek-testeditor/')||url.pathname.startsWith('/panacek-grafika/'))return request(input,options)
  }
  if(url.origin==='https://hgvyyoghbbharjleezsd.supabase.co'){
   if(method==='POST'&&['/auth/v1/token','/auth/v1/logout','/rest/v1/rpc/can_backup_test'].includes(url.pathname))return request(input,options)
   if(method==='GET'&&['/rest/v1/pilot_levels','/rest/v1/studio_test_blocks'].includes(url.pathname))return request(input,options)
  }
  return Promise.reject(Error('QA · Nepovolená operace'))
 }
})()

