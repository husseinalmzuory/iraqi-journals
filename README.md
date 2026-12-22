# فهرس المجلات العراقية

واجهة بحث في بيانات المجلات العلمية العراقية، تحيل القارئ إلى موقع المجلة. لا تخزّن ملفات البحوث ولا تعرض ملخصاتها.

## الملفات
- `journals.mjs`: المجلات التي تُسحب من مواقعها عبر OAI-PMH.
- `catalog.json`: المجلات التي تُسحب من Crossref، وأسماؤها ومؤسساتها من قائمة IASJ.
- `harvest.mjs` و`harvest-crossref.mjs` و`crossref.mjs`: سحب البيانات إلى `data/` (لا يُرفع إلى المستودع).
- `linkcheck.mjs`: يفحص عينة روابط لكل مجلة ويكتب `links.json`. المجلة المعطلة روابطها يُحال القارئ إلى صفحتها في IASJ.
- `clean.mjs` و`build.mjs`: التنظيف وكتابة `papers/`.
- `pages.mjs`: ينتج نسخة النشر في `dist`: فهرس بحث مجزأ وصفحة لكل بحث وخريطة للموقع.
- `test.mjs`: اختبار تنظيف الأسماء والبحث. `serve.mjs`: خادم محلي على http://localhost:4173

## التحديث
`node harvest.mjs --fresh`، ثم احذف `data/crossref` وشغّل `node harvest-crossref.mjs`، ثم `node linkcheck.mjs` و`node build.mjs` و`node pages.mjs`.

الرفع إلى فرع `main` ينشر الموقع تلقائياً. بريد طلبات التصحيح والحذف يوضع في `CONTACT` أول `public/app.js`.
