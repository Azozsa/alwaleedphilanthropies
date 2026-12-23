/* وضع محلي: يمنع اتصالات واجهات CMS والبحث القديمة فقط، دون تعطيل تحميل ملفات الموقع أو التنقل. */
(function(){
 const blockedHosts=['con.alwaleedphilanthropies.org','search.alwaleedphilanthropies.org'];
 const nativeFetch=window.fetch&&window.fetch.bind(window);
 if(nativeFetch){
  window.fetch=function(input,init){
   let url='';try{url=typeof input==='string'?input:input.url||''}catch(_){}
   let host='';try{host=new URL(url,location.href).hostname}catch(_){}
   if(blockedHosts.includes(host)){
    const isSearch=host==='search.alwaleedphilanthropies.org';
    const payload=isSearch?{hits:[],estimatedTotalHits:0,processingTimeMs:0,query:''}:{data:[],meta:{pagination:{page:1,pageSize:0,pageCount:0,total:0}}};
    return Promise.resolve(new Response(JSON.stringify(payload),{status:200,headers:{'Content-Type':'application/json'}}));
   }
   return nativeFetch(input,init);
  };
 }
})();
