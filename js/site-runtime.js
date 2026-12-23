/* Apply centrally managed brand and SEO settings; defer non-critical images. */
(function(){
 fetch('/api/config',{cache:'no-store'}).then(r=>r.json()).then(d=>{
  const s=d&&d.settings||{};
  if(s.faviconUrl){document.querySelectorAll('link[rel~="icon"]').forEach(x=>x.href=s.faviconUrl);}
  const lang=(document.documentElement.lang||'ar').toLowerCase().startsWith('en')?'en':'ar';
  const kw=lang==='en'?(s.keywordsEn||s.keywordsAr):(s.keywordsAr||s.keywordsEn);
  const desc=lang==='en'?(s.descriptionEn||s.descriptionAr):(s.descriptionAr||s.descriptionEn);
  if(kw){let m=document.querySelector('meta[name="keywords"]');if(!m){m=document.createElement('meta');m.name='keywords';document.head.appendChild(m);}m.content=kw;}
  if(desc){let m=document.querySelector('meta[name="description"]');if(!m){m=document.createElement('meta');m.name='description';document.head.appendChild(m);}m.content=desc;}
  if(s.logoUrl){document.querySelectorAll('img[src*="logo-green.svg"],img[src*="logo-white.svg"]').forEach(img=>{img.src=s.logoUrl;});}
 }).catch(()=>{});
 document.querySelectorAll('img').forEach((img,i)=>{if(i>2&&!img.hasAttribute('loading'))img.loading='lazy';img.decoding='async';});
 document.querySelectorAll('iframe').forEach(x=>{if(!x.hasAttribute('loading'))x.loading='lazy';});
})();