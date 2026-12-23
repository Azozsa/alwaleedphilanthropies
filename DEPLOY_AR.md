# دليل النشر الجديد على Cloudflare — بدون نقل بيانات قديمة

هذه النسخة مخصصة لإنشاء تشغيل جديد تماماً. لا تشغّل أي سكريبت ترحيل ولا تربط أي KV قديمة.

## النشر بدون تثبيت Node على جهازك
1. ارفع ملفات هذا المجلد إلى مستودع GitHub جديد (بعد فك ZIP).
2. أنشئ KV Namespace جديداً وفارغاً من لوحة Cloudflare.
3. انسخ Namespace ID الجديد وضعه بدلاً من `REPLACE_WITH_NEW_KV_NAMESPACE_ID` في `wrangler.jsonc` عبر محرر GitHub.
4. اربط المستودع من Workers & Pages > Create application > GitHub. اختر Worker، وليس Pages static-only.
5. اجعل Deploy command هو `npx wrangler deploy`، واترك Build command فارغاً ما لم تطلب لوحة Cloudflare غير ذلك. Cloudflare ينفذ البناء والنشر على خوادمه؛ لا تحتاج Node مثبتاً محلياً.
6. بعد أول نشر، افتح Worker > Settings > Variables and Secrets، وأضف `ADMIN_PASS` كـ Secret بقيمة كلمة مرور جديدة قوية. لا تضعها في الملفات. أضف `SITE_ORIGIN` كـ Variable بقيمة أصل الموقع مثل `https://example.com` دون مسار أو شرطة أخيرة.
7. أعد النشر بعد إضافة السر والمتغير إذا طلبت لوحة Cloudflare ذلك، ثم افتح `/admin.html`.

## إعدادات المشروع
- Worker name: `alwaleed-philanthropies-new`
- KV binding: `ALWALEED_PORTAL_KV`
- KV namespace: يجب أن تكون جديدة وفارغة، لا تختَر أي namespace قديمة.
- Admin secret: `ADMIN_PASS` — أنشئ قيمة جديدة بنفسك داخل Cloudflare.

## تنبيهات
- هذا المشروع Worker مع Static Assets وواجهات API؛ لا تنشره كـ Pages static-only.
- لا يوجد نقل بيانات في هذا الإصدار. بيانات KV القديمة لن تنتقل تلقائياً.
- آلية الإدارة في المصدر الحالي تعتمد كلمة مرور مشتركة، وليست نظام حسابات وأدوار متعدد المستخدمين.
- لا تستخدم بيانات مستفيدين حساسة قبل معالجة ملاحظات الأمان في `MERGE_AUDIT_AR.md`.
