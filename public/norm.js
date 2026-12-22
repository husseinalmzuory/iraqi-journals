// توحيد الكتابة: يُستخدم في بناء الفهرس وفي المتصفح، فلا تغيّره دون إعادة البناء
const CH = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ة': 'ه', 'ى': 'ي', 'ی': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ک': 'ك', 'گ': 'ك' };
export const normCh = c => /[\u064b-\u065f\u0670\u0640]/.test(c) ? '' : CH[c] ?? c;
export const norm = s => s.normalize('NFC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱةىیئؤکگ]/g, c => CH[c]).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const STOP = new Set('of the and in on for to an by with from at as is al el في من على عن الى او مع هو هي ما لا ان بن'.split(' '));
export const stem = w => w.replace(/^(?:وال|بال|كال|فال|لل|ال)(?=.{3})/, '');
export const tokens = s => norm(s).split(' ').map(stem).filter(w => w.length > 1 && !STOP.has(w));
// رقم ملف التفاصيل الذي يحوي البحث (نحو 60 بحثاً في الملف)
export const bucket = (slug, n) => { let h = 7; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % Math.ceil(n / 60); };
