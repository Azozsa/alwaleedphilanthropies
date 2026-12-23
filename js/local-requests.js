/* Unified request integration: submits to the existing Cloudflare Worker API. */
(function(){
 const form=document.getElementById('requestForm');
 if(form) form.addEventListener('submit',async function(e){
  e.preventDefault();
  if(!form.reportValidity()) return;
  const fd=new FormData(form), result=document.getElementById('requestResult');
  const payload={fullName:String(fd.get('fullName')||'').trim(),nationalId:String(fd.get('nationalId')||'').trim(),phone:String(fd.get('phone')||'').trim(),email:String(fd.get('email')||'').trim(),requestType:String(fd.get('requestType')||''),country:String(fd.get('country')||''),city:String(fd.get('city')||''),details:String(fd.get('details')||'').trim()};
  if(!payload.fullName||!payload.nationalId||!payload.phone||!payload.requestType||!payload.country||!payload.city||!payload.details){show(result,'يرجى استكمال الحقول المطلوبة.');return;}
  const submit=form.querySelector('[type="submit"]'); if(submit) submit.disabled=true;
  try{
   const res=await fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});
   const data=await res.json().catch(()=>({}));
   if(!res.ok) throw new Error(data.error==='duplicate'?'يوجد طلب سابق مسجل بهذه البيانات.': 'تعذر إرسال الطلب حالياً. يرجى المحاولة لاحقاً.');
   if(data.duplicate){show(result,'يوجد طلب سابق مسجل. للاستعلام استخدم رقم الطلب ورقم الهاتف المسجل.');return;}
   if(!data.success||!data.item||!data.item.id) throw new Error('لم يتم تأكيد استلام الطلب من الخادم.');
   show(result,'<strong>تم إرسال الطلب إلى النظام.</strong><p>رقم الطلب: <b dir="ltr">'+escapeHtml(data.item.id)+'</b></p><p>احتفظ بالرقم ورقم الهاتف المسجل للاستعلام عن الحالة.</p>'); form.reset();
  }catch(err){show(result,escapeHtml(err.message||'حدث خطأ في الاتصال.'));}
  finally{if(submit) submit.disabled=false;}
 });
 const track=document.getElementById('trackForm');
 if(track) track.addEventListener('submit',async function(e){
  e.preventDefault(); const id=(document.getElementById('demoId')?.value||'').trim();
  const phone=(document.getElementById('trackPhone')?.value||'').trim(); const box=document.getElementById('trackResult');
  if(!id||!phone){show(box,'أدخل رقم الطلب ورقم الهاتف المسجل للتحقق من الملكية.');return;}
  try{
   const url='/api/track?q='+encodeURIComponent(id)+'&phone='+encodeURIComponent(phone);
   const res=await fetch(url,{cache:'no-store'}); const data=await res.json().catch(()=>({}));
   if(!res.ok) throw new Error('تعذر التحقق من البيانات.');
   if(!Array.isArray(data.items)||!data.items.length){show(box,'لم يتم العثور على طلب مطابق. تحقق من رقم الطلب والهاتف المسجل.');return;}
   const item=data.items[0];
   show(box,'<strong>بيانات حالة الطلب</strong><p>رقم الطلب: <b dir="ltr">'+escapeHtml(item.id)+'</b></p><p>الحالة: '+escapeHtml(item.status||'قيد الانتظار')+'</p><p>تاريخ التقديم: '+escapeHtml(item.createdAt||'')+'</p>');
  }catch(err){show(box,escapeHtml(err.message||'حدث خطأ في الاتصال.'));}
 });
 function show(el,html){if(!el)return;el.className='ap-result show';el.innerHTML=html;}
 function escapeHtml(v){return String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
})();
