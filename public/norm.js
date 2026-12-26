// توحيد الكتابة: يُستخدم في بناء الفهرس وفي المتصفح، فلا تغيّره دون إعادة البناء
const CH = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ة': 'ه', 'ى': 'ي', 'ی': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ک': 'ك', 'گ': 'ك',
  // الحروف الكوردية إلى أقرب حرف عربي
  'ە': 'ه', 'ھ': 'ه', 'ۀ': 'ه', 'ێ': 'ي', 'ۆ': 'و', 'ڕ': 'ر', 'ڵ': 'ل' };
export const normCh = c => /[\u064b-\u065f\u0670\u0640\u200b-\u200f]/.test(c) ? '' : CH[c] ?? c;
export const norm = s => s.normalize('NFC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640\u200b-\u200f]/g, '').replace(/[أإآٱةىیئؤکگەھۀێۆڕڵ]/g, c => CH[c]).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const STOP = new Set('of the and in on for to an by with from at as is al el في من على عن الى او مع هو هي ما لا ان بن'.split(' '));
export const stem = w => w.replace(/^(?:وال|بال|كال|فال|لل|ال)(?=.{3})/, '');
export const tokens = s => norm(s).split(' ').map(stem).filter(w => w.length > 1 && !STOP.has(w));
// مفتاح الترتيب الأبجدي: العناوين العربية أولاً. البادئة برقم أو لقب أو حرف منفرد أو كتابة تالفة في آخر مجموعتها
export const titleKey = s => { const k = norm(s), l = k.match(/\p{L}/u)?.[0] ?? '', ar = /[\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufeff]/.test(l);
  return (ar ? 0 : l ? 2 : 4) + (/^\p{N}/u.test(k) || ar && /^(?:\S(?: |$)|ء|اا)|[\ufb50-\ufdff\ufe70-\ufefe]/.test(k) ? 1 : 0) + k; };
// رقم ملف التفاصيل الذي يحوي البحث (نحو 60 بحثاً في الملف)
export const bucket = (slug, n) => { let h = 7; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % Math.ceil(n / 60); };
// علامة المجلة: أول حرف من الكلمة المميزة في اسمها، ولون ثابت لكل مؤسسة. ليست شعاراً رسمياً
const GENERIC = new Set('مجله المجله كليه الكليه جامعه الجامعه العراقيه journal of the college university iraqi al'.split(' '));
export const letter = name => { const w = norm(name).split(' '), i = Math.max(0, w.findIndex(x => !GENERIC.has(x))); let k = stem(w[i]); if (k === w[i] && w[i - 1]?.startsWith('ال')) k = k.replace(/^ل(?=.{3})/, ''); return k[0].toUpperCase(); };
export const mark = (name, uni) => { let h = 2166136261; for (const c of norm(uni)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h = (h ^ h >>> 15) >>> 0; const l = letter(name);
  return `<span class="mk" aria-hidden="true" style="--h:${h % 36 * 10};--l:${[.38, .46, .54][(h >>> 9) % 3]}">${l}${/[\u0600-\u06ff]/.test(l) ? '\u200d' : ''}</span>`; };
