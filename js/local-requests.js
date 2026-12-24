/* Dynamic request form, international phone input and WhatsApp handoff. */
(function(){
 const form=document.getElementById('requestForm');
 const DEFAULT_FIELDS=[
  {key:'fullName',labelAr:'الاسم الكامل',type:'text',required:true,enabled:true},
  {key:'nationalId',labelAr:'رقم الهوية / الإقامة',type:'text',required:true,enabled:true},
  {key:'phone',labelAr:'رقم الهاتف',type:'tel',required:true,enabled:true},
  {key:'email',labelAr:'البريد الإلكتروني',type:'email',required:false,enabled:true},
  {key:'requestType',labelAr:'نوع الطلب',type:'select',options:['طلب جديد','استفسار','شكوى','أخرى'],required:true,enabled:true},
  {key:'country',labelAr:'الدولة',type:'text',required:true,enabled:true},
  {key:'city',labelAr:'المدينة',type:'text',required:true,enabled:true},
  {key:'details',labelAr:'تفاصيل الطلب',type:'textarea',required:true,enabled:true}
 ];
 let settings={}, phoneWidget=null;
 const COUNTRY_CODES=('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW').split(' ');
 const countryNames=new Intl.DisplayNames(['ar'],{type:'region'});
 function countryLabel(code){return countryNames.of(code)||code;}
 const $=id=>document.getElementById(id);
 function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function show(el,html){if(!el)return;el.className='ap-result show';el.innerHTML=html;}
 function renderFields(){
  const host=$('requestFields'); if(!host)return;
  const fields=(Array.isArray(settings.applicationFields)&&settings.applicationFields.length?settings.applicationFields:DEFAULT_FIELDS).filter(f=>f.enabled!==false);
  host.innerHTML=fields.map(f=>{
   const key=esc(f.key), label=esc(f.labelAr||f.labelEn||f.key), req=f.required?'required':'', star=f.required?' *':'';
   let control='';
   if(key==='country'){control=`<select id="rf_country" name="country" ${req}>${COUNTRY_CODES.map(code=>`<option value="${code}" ${code==='SA'?'selected':''}>${esc(countryLabel(code))}</option>`).join('')}</select>`;}
   else if(f.type==='textarea') control=`<textarea id="rf_${key}" name="${key}" maxlength="3000" ${req}></textarea>`;
   else if(f.type==='select') control=`<select id="rf_${key}" name="${key}" ${req}><option value="">اختر</option>${(f.options||[]).map(o=>`<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`;
   else control=`<input id="rf_${key}" name="${key}" type="${['email','tel','number','date'].includes(f.type)?f.type:'text'}" ${f.type==='tel'?'autocomplete="tel"':''} ${req} maxlength="${f.type==='tel'?40:250}">`;
   return `<div class="ap-field ${f.type==='textarea'?'full':''}"><label for="rf_${key}">${label}${star}</label>${control}</div>`;
  }).join('');
  const phone=$('rf_phone');
  if(phone&&window.intlTelInput){phoneWidget=window.intlTelInput(phone,{initialCountry:'sa',countryOrder:['sa','ae','kw','qa','bh','om'],separateDialCode:true,nationalMode:true,preferredCountries:['sa','ae','kw','qa','bh','om'],utilsScript:'https://cdn.jsdelivr.net/npm/intl-tel-input@25.3.1/build/js/utils.js'});}
  const countrySelect=$('rf_country');
  if(countrySelect){countrySelect.value='SA';countrySelect.addEventListener('change',()=>{if(phoneWidget)phoneWidget.setCountry(countrySelect.value.toLowerCase());});}
  if(phone&&phoneWidget){phone.addEventListener('countrychange',()=>{const selected=phoneWidget.getSelectedCountryData();if(countrySelect&&selected&&selected.iso2){countrySelect.value=selected.iso2.toUpperCase();}});}
 }
 async function loadConfig(){try{const r=await fetch('/api/config',{cache:'no-store'});const d=await r.json();settings=d.settings||{};return true;}catch(_){settings={};return true;}}
 if(form){loadConfig().then(ok=>{if(ok)renderFields();});form.addEventListener('submit',async e=>{
  e.preventDefault();if(!form.reportValidity())return;
  const host=$('requestFields'), customFields={};host.querySelectorAll('input,select,textarea').forEach(el=>{customFields[el.name]=el.value.trim();});
  const countrySelect=$('rf_country');
  const countryCode=countrySelect?String(countrySelect.value||'SA').toUpperCase():'SA';
  const countryName=countrySelect?countrySelect.options[countrySelect.selectedIndex]?.text||'المملكة العربية السعودية':'المملكة العربية السعودية';
  const phoneInput=$('rf_phone');let phone=phoneWidget&&phoneWidget.getNumber?phoneWidget.getNumber():String((phoneInput&&phoneInput.value)||'').trim();if(phoneWidget&&!/^\+[1-9]\d{7,14}$/.test(phone)){const selected=phoneWidget.getSelectedCountryData?phoneWidget.getSelectedCountryData():{dialCode:'966'};let local=String((phoneInput&&phoneInput.value)||'').replace(/\D/g,'');if(local.startsWith('00'))local=local.slice(2);if(local.startsWith('0'))local=local.slice(1);phone='+'+String(selected.dialCode||'966')+local;}else if(!phoneWidget&&countryCode!=='SA'&&!phone.startsWith('+')){show($('requestResult'),'تعذر تحميل أداة مفتاح الدولة. اكتب الرقم بالصيغة الدولية التي تبدأ بعلامة + ثم مفتاح الدولة.');phoneInput&&phoneInput.focus();return;}else if(!phoneWidget&&countryCode==='SA'&&!phone.startsWith('+')){let local=phone.replace(/\D/g,'');if(local.startsWith('0'))local=local.slice(1);phone='+966'+local;}
  if(phoneInput){const digits=String(phone||'').replace(/\D/g,'');if(!/^\+[1-9]\d{7,14}$/.test(phone)||digits.length<8||digits.length>15){show($('requestResult'),'يرجى إدخال رقم هاتف صحيح مع اختيار الدولة ومفتاح الاتصال الدولي.');phoneInput.focus();return;}}
  if(countrySelect)customFields.country=countryName;
  const payload={...customFields,customFields,phone,country:countryName,countryCode};
  const configured=(Array.isArray(settings.applicationFields)&&settings.applicationFields.length?settings.applicationFields:DEFAULT_FIELDS).filter(f=>f.enabled!==false);
  const missing=configured.filter(f=>f.required && !String(payload[f.key]??'').trim());
  if(!payload.fullName?.trim()||!payload.nationalId?.trim()||missing.length){show($('requestResult'),'يرجى تعبئة جميع الحقول المطلوبة والمفعّلة في النموذج.');const first=missing[0];if(first){const el=$('rf_'+first.key);el?.focus();}return;}
  if(!payload.phone?.trim()){show($('requestResult'),'يرجى إدخال رقم هاتف صحيح.');phoneInput?.focus();return;}
  const submit=form.querySelector('[type="submit"]');if(submit)submit.disabled=true;
  try{
   const res=await fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});const data=await res.json().catch(()=>({}));
   if(!res.ok){const errors={duplicate:'يوجد طلب سابق مسجل بهذه البيانات.',invalid_input:'راجع الحقول المطلوبة وتأكد من صحة رقم الهاتف والدولة.',rate_limited:'محاولات كثيرة. يرجى الانتظار ثم المحاولة مجدداً.',storage_unavailable:'خدمة الطلبات غير متاحة مؤقتاً.'};throw new Error(errors[data.error]||'تعذر إرسال الطلب حالياً. يرجى المحاولة لاحقاً.');}
   if(data.duplicate){show($('requestResult'),'يوجد طلب سابق مسجل برقم الهوية هذا. انتقل إلى صفحة الاستعلام وأدخل رقم الهوية لمعرفة الحالة.');return;}
   if(!data.success||!data.item||!data.item.id)throw new Error('لم يتم تأكيد استلام الطلب من الخادم.');
   const values={...payload,requestId:data.item.id};let message=String(settings.whatsappMessageAr||'السلام عليكم، وصل طلب جديد. رقم الطلب: {requestId}');
   message=message.replace(/\{([a-zA-Z0-9_]+)\}/g,(_,k)=>String(values[k]??''));
   const extraLines=Object.entries(customFields).filter(([k,v])=>!['fullName','nationalId','phone','email','requestType','country','city','details'].includes(k)&&String(v||'').trim()).map(([k,v])=>k+': '+v);
   if(extraLines.length)message+='\n\nالحقول الإضافية:\n'+extraLines.join('\n');
   const wa=String(settings.whatsapp||'').replace(/\D/g,'');
   const mayUseWhatsApp=data.whatsappAllowed===true && countryCode!=='YE';
   let liveStatus='';
   try{const check=await fetch('/api/track?nationalId='+encodeURIComponent(payload.nationalId),{cache:'no-store'});const checked=await check.json();if(check.ok&&checked.items&&checked.items[0])liveStatus='<p>حالة الطلب الحالية: <strong>'+esc(checked.items[0].status||'قيد الانتظار')+'</strong></p>';}catch(_){liveStatus='<p>يمكنك متابعة الحالة لاحقاً من صفحة الاستعلام.</p>';}
   const statusLine='<p>يمكنك متابعة حالة الطلب من صفحة الاستعلام.</p>'; 
   show($('requestResult'),'<strong>تم تسجيل الطلب بنجاح.</strong><p>رقم الطلب: <b dir="ltr">'+esc(data.item.id)+'</b></p>'+liveStatus+statusLine+'<p><a href="track-request.html">استعلام عن الطلب برقم الهوية</a></p>');
   if(mayUseWhatsApp&&wa){const link='https://wa.me/'+wa+'?text='+encodeURIComponent(message);setTimeout(()=>window.location.assign(link),5000);}
   form.reset();if(phoneWidget)phoneWidget.setCountry('sa');if(countrySelect)countrySelect.value='SA';
  }catch(err){show($('requestResult'),esc(err.message||'حدث خطأ في الاتصال.'));}finally{if(submit)submit.disabled=false;}
 });}
 const track=$('trackForm');if(track)track.addEventListener('submit',async e=>{e.preventDefault();const nationalId=($('trackNationalId')?.value||'').trim(),box=$('trackResult');if(!nationalId){show(box,'أدخل رقم الهوية أو الإقامة المسجل في الطلب.');return;}try{const r=await fetch('/api/track?nationalId='+encodeURIComponent(nationalId),{cache:'no-store'}),d=await r.json().catch(()=>({}));if(r.status===429)throw new Error('تم تجاوز عدد المحاولات. حاول بعد عشر دقائق.');if(!r.ok)throw new Error('تعذر التحقق من البيانات.');if(!Array.isArray(d.items)||!d.items.length){show(box,'لم يتم العثور على طلب مطابق لرقم الهوية.');return;}const a=d.items[0];show(box,'<strong>حالة الطلب</strong><p>الحالة: '+esc(a.status||'قيد الانتظار')+'</p><p>تاريخ التقديم: '+esc(a.createdAt||'')+'</p>');}catch(err){show(box,esc(err.message));}});
})();
