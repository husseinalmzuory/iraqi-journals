// يعيد بحوث المجلة مع معرّف كل بحث كما يحسبه pages.mjs، كي يفتح التطبيق صفحة البحث نفسه. يتحقق check.mjs من التطابق
export function* papers(j, rows) { const used = new Set();
  for (const [ta, te, , , y, , , url, doi] of rows) {
    const raw = /\/journal\/issue\/\d+#\d+$/.test(url) ? url.split('#')[1] : /^j\d/.test(j.id) ? doi.replace(/^10\.\d+\//, '') : url.replace(/^https?:\/\/[^/]+\//, '').replace(/^.*\/article\/view\//, '');
    const s0 = raw.replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 90) || 'x'; let slug = s0; for (let k = 2; used.has(slug); k++) slug = s0 + '-' + k; used.add(slug);
    yield { ta, te, y, slug }; } }
export const slugHash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
