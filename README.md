# فهرس المجلات العراقية

واجهة بحث في بيانات المجلات العلمية العراقية، تحيل القارئ إلى موقع المجلة. لا تخزّن ملفات البحوث ولا تعرض ملخصاتها.

## الملفات
- `journals.mjs`: المجلات التي تُسحب من مواقعها عبر OAI-PMH.
- `catalog.json`: المجلات التي تُسحب من Crossref، وأسماؤها ومؤسساتها من قائمة IASJ.
- `harvest.mjs` و`harvest-crossref.mjs` و`crossref.mjs`: سحب البيانات إلى `data/` (لا يُرفع إلى المستودع).
- `linkcheck.mjs`: يفحص عينة روابط لكل مجلة ويكتب `links.json`. المجلة المعطلة روابطها يُحال القارئ إلى صفحتها في IASJ.
- `clean.mjs` و`build.mjs`: التنظيف وكتابة `papers/`.
- `catalog-iasj.json` و`harvest-iasj.mjs`: المجلات التي تُسحب بيانات أعدادها من IASJ، ورابط كل بحث فيها هو صفحة العدد.
- `pages.mjs`: ينتج نسخة النشر في `dist`: فهرس بحث مجزأ وملفات التفاصيل وصفحات المجلات وخريطة للموقع. تعرض `paper.html` تفاصيل أي بحث، وتحوّل `404.html` روابط البحوث القديمة إليها.
- `check-dist.mjs`: يتأكد أن لكل نتيجة تفاصيل، وأن الروابط المنشورة سابقاً ما زالت تعمل.
- `test.mjs`: اختبار تنظيف الأسماء والبحث. `serve.mjs`: خادم محلي على http://localhost:4173

## التحديث
`node harvest.mjs --fresh`، ثم احذف `data/crossref` وشغّل `node harvest-crossref.mjs`، ثم `node linkcheck.mjs` و`node build.mjs` و`node pages.mjs`.

الرفع إلى فرع `main` ينشر الموقع تلقائياً. بريد طلبات التصحيح والحذف يوضع في `CONTACT` أول `public/app.js`.
