# فهرس المجلات العراقية: نسخة أولى

واجهة بحث في بيانات 12 مجلة عراقية، تحيل القارئ إلى موقع المجلة. لا تخزّن ملفات البحوث ولا تعرض ملخصاتها.

- `journals.mjs`: قائمة المجلات. لإضافة مجلة أضف سطراً فيه رابط OAI-PMH.
- `harvest.mjs`: يسحب البيانات. يستأنف من حيث توقف، و`--fresh` يعيد السحب من البداية.
- `build.mjs`: ينظّف البيانات ويكتب `public/data`.
- `public/`: الموقع نفسه، ملفات ثابتة تصلح لـ GitHub Pages.
- `serve.mjs`: خادم محلي للتجربة على http://localhost:4173

التحديث: `node harvest.mjs --fresh` ثم `node build.mjs`.

لإظهار بريد طلبات التصحيح والحذف، ضع عنوانه في `CONTACT` أول ملف `public/app.js`.

مجلد `data/raw` يحتوي الملخصات كما وردت من المجلات، فلا ترفعه إلى مستودع عام (مستثنى في `.gitignore`).

`crossref.mjs`: يكمل مجلة تعطل خادمها، مثل `node crossref.mjs jeh 2710-124X`. وخيار `harvest.mjs <id> --windows` يسحب حسب التاريخ لتجاوز السجلات المعطوبة.

## النشر

`node pages.mjs` ينتج نسخة النشر في `dist`، وفيها صفحة لكل بحث و`sitemap.xml`. عند الرفع إلى فرع `main` على GitHub ينشرها `.github/workflows/pages.yml` تلقائياً، بعد اختيار Settings ثم Pages ثم Source: GitHub Actions.
