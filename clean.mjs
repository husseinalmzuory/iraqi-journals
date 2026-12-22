// تنظيف العناوين والأسماء
export const NOW = new Date().getFullYear(), AR = /[\u0600-\u06ff]/;
const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const dec1 = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => { try { return e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ent[e] ?? m; } catch { return m; } });
export const clean = s => dec1(dec1(s.replace(/<!\[CDATA\[|\]\]>/g, ''))).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '').replace(/\(?\S+@\S+\.\S+\)?/g, ' ').replace(/\s+/g, ' ').trim();
export const all = (r, tag) => [...r.matchAll(new RegExp(`<dc:${tag}[^>]*>([\\s\\S]*?)</dc:${tag}>`, 'g'))].map(m => clean(m[1])).filter(Boolean);

// يحذف الألقاب العلمية من بداية الاسم: أ.د. ، م.م. ، الدكتور ، Prof. Dr. ...
export function name(s) {
  s = s.replace(/^([^,،]+)[,،]\s*([^,،]+)$/, '$2 $1').replace(/\s+/g, ' ').trim();
  for (let p; p !== s;) { p = s; s = s
    .replace(/^(?:(?:prepared by|by)\s*(?:the\s+)?)?(?:researcher|student|author)s?\s*[:.\-–]\s*(?=\S)|^(?:researcher|student)\s+(?=\S+\s)|^prepared by\s*:?\s*(?=\S)/i, '').replace(/^(?:(?:[mpal]|as|pr|pro|lec|asst|assit|assis|asis)\s*\.\s*)+(?=(?:dr|prof|lec|inst)\b)/i, '')
    .replace(/^(?:ال)?باحثة?\s+(?:ال)?دكتورا[هةء]\s*[:\s]\s*(?=\S+\s)|^باحثة?\s*[:\s]\s*(?=\S+\s)|^(?:إعداد|اعداد)\s*(?:الباحثة?|الطالبة?)?\s*:\s*(?=\S)/, '').replace(/\s+[أا]\s*\.\s*[مد]\s*\.?(?:\s*د\s*\.?)?$/, '')
    .replace(/^(?:(?:[أاإ]|م|د|ا\.?م|أ\.?م)\s*[.\/٠]\s*)+(?=\S)/, '')
    .replace(/^[دمأا]\s+(?=\S+\s+\S)/, '')
    .replace(/^ا?ل?[اأإآ]?لم?[اأإآ]?(?:ستاذة?|در[ّ]?[ِ]?س)\s+(?:(?:المساعد|المشارك)\s+)?(?:الد[كک]تورة?\s+)?(?=\S)/, '').replace(/^ا?لد[كک]تور[ةه]?\s*(?=\S+\s\S)/, '')
    .replace(/^(?:الباحثة?|طالبة? الد[كک]توراه|الأستاذة?|الاستاذة?|الد[كک]تور[ةه]?|المدرس|د[كک]تور[ةه]?)(?:\s+(?:المساعد|المشارك))?[\s.]+(?=\S+\s)/, '')
    .replace(/^(?:(?:assist(?:ant)?|assit|assis|asis|lec|asst|ass|assoc|lect(?:urer)?|prof(?:essor)?|dr|ph\.?d)\b\.?\s*)+(?=\S)/i, '')
    .replace(/^[\s.,،\-–:*⁽⁾]+|[\s,،\-–:*⁽⁾]+$/g, ''); }
  return s;
}
// بعض المجلات تضع عدة باحثين في خانة واحدة: يفصلهم عند الترقيم أو اللقب العلمي
export function split(s) {
  return s.replace(/\b(?:&\s*)?et\.? al\b\.?/gi, ' ').replace(/\S+@\S+/g, ' ').replace(/\(?\bp\.?h\.?\s?d\b\.?\)?/gi, ' ').replace(/\([^)]*\)?/g, ' ').replace(/ـ+/g, '').replace(/(?<=[^\s.]{2})\s\.\s(?=[^\s.]{2})/g, ' ')
    .split(/\s*[\d¹²³⁰⁴-⁹ˡ]+\s*[-.–)]*\s*|\s*[\/+]\s*|\s+(?=researcher\b)|\s*(?=(?<![\p{L}.]\s*)[أا]\s*\.\s*(?:م\s*\.?\s*)?[دم]?(?![\p{L}]))|\s+(?=أ\s*\.\s*(?:م\s*\.\s*)?[دم](?!\p{L}))|\s+(?=(?:[أام]\s*\.\s*)*[دم]\s*\.)|\s+(?=(?:(?:asst|assist|assoc|lect|ass)\b\.?|prof\b\.?|dr\.)\s*\S)|\s*[;؛]\s*|\s+(?:&|and)\s+/iu).flatMap(x => (x.match(/،/g)?.length ?? 0) > 1 ? x.split('،') : x);
}
// يستبعد ما ليس اسماً: بريد، أو قسم وكلية وجامعة، أو لقب وحده
const NOTNAME = /@|https?:|(?:^|[\s،,\/])(?:و?ال)?(?:قسم|كلية|كليه|جامعة|جامعه|معهد|وزارة|مديرية|العراق|المشرف)(?:$|[\s،,:\/])|\b(?:universit\w*|college|department|dept|faculty|institute|ministry|directorate|iraq|e-?mail)\b|\b(?:director|commission|student in|master degree)\b|(?:^|\s)(?:إشراف|تحقيق)\s*:?|[=]|^طالبة? (?:ال)?(?:دكتوراه|ماجستير)|^[أامدع.\s]+$|^(?:ال)?(?:باحثة?|مدرسة?)(?:\s+(?:ال)?(?:أول|اول|ثاني|ثالث)ة?)?$|^(?:researcher|student|instructor|sheikh|instruct|and|pro|dep)\.?$|^(?:mr|mrs|ms|lec|إعداد|اعداد)\.?$|^(?:أستاذ|استاذ|مدرس)\s+مشارك\.?$|^(?:asst|assist|prof|lect|dr|assistant|professor|lecturer|teacher|author|مدرس|استاذ|أستاذ|دكتور|باحث)(?:[\s.]+(?:prof|dr|مساعد|دكتور))*\.?$/iu;
// رموز عشوائية وُضعت مكان الاسم، مثل mF و KfYs
const JUNK = x => /^[A-Z]\.?\s?[A-Z]?\.?$/.test(x) || /^[A-Za-z.]{1,6}$/.test(x) && !/^[A-Z][a-z]+\.?$|^[a-z]{3,}$|^[A-Z]{3,}$/.test(x);
export const uniq = a => { const seen = new Set(); return a.filter(x => { x = x || ''; if (NOTNAME.test(x) || x.length > 120 || x.split(' ').length > 9 || JUNK(x)) return false; const k = x.toLowerCase().replace(/[\s.\-]/g, ''); return /\p{L}.*\p{L}/u.test(k) && k.length > 1 && !seen.has(k) && seen.add(k); }); };
export const NOTPAPER = /^(?:هيئة التحرير|هيأة التحرير|المحتويات|الفهرس|فهرس المحتويات|الغلاف|كلمة العدد|افتتاحية(?: العدد)?|غلاف(?: العدد)?|الفهرست|محتويات|المحتويات العربي(?:ة)?|المقدمات والفهرس|محتويات العدد|حول المجلة|العدد كامل[اًا]*|editorial board|table of contents|cover(?: page)?|front matter|back matter|contents|full issue)\s*$/i;

// بعض المجلات أعادت تسجيل بحوث قديمة بتاريخ جديد: تُصحح السنة إذا اتفق عام DOI مع تسلسل مجلدات المجلة وخالفتهما السنة المسجلة
export function fixYears(rows) {
  const off = {}, vol = r => /^\d{1,3}$/.test(r[5]) ? +r[5] : 0; let n = 0;
  for (const r of rows) if (vol(r) && r[4]) { const k = r[4] - vol(r); off[k] = (off[k] ?? 0) + 1; }
  const top = Object.entries(off).sort((a, b) => b[1] - a[1])[0]; if (!top || top[1] < rows.length * .25) return 0;
  for (const r of rows) { const d = +(r[8].replace(/^10\.\d+\//, '').match(/(?<!\d)(20[0-2]\d|19[89]\d)(?!\d)/)?.[1] ?? 0), e = +top[0] + vol(r);
    if (d && d <= NOW && vol(r) && r[4] && Math.abs(d - r[4]) >= 2 && Math.abs(d - e) <= 1 && Math.abs(r[4] - e) > 1) { r[4] = d; n++; } }
  return n;
}
