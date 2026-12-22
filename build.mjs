// ينظّف البيانات الخام ويكتب public/data/*.js   —   node build.mjs
import fs from 'node:fs'; import path from 'node:path';
import { journals } from './journals.mjs';
const here = import.meta.dirname, out = path.join(here, 'public', 'data');
fs.mkdirSync(out, { recursive: true });
const NOW = new Date().getFullYear(), AR = /[\u0600-\u06ff]/;
const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const dec1 = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => { try { return e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ent[e] ?? m; } catch { return m; } });
const clean = s => dec1(dec1(s.replace(/<!\[CDATA\[|\]\]>/g, ''))).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '').replace(/\s+/g, ' ').trim();
const all = (r, tag) => [...r.matchAll(new RegExp(`<dc:${tag}[^>]*>([\\s\\S]*?)</dc:${tag}>`, 'g'))].map(m => clean(m[1])).filter(Boolean);

// يحذف الألقاب العلمية من بداية الاسم: أ.د. ، م.م. ، الدكتور ، Prof. Dr. ...
export function name(s) {
  s = s.replace(/^([^,،]+)[,،]\s*([^,،]+)$/, '$2 $1').replace(/\s+/g, ' ').trim();
  for (let p; p !== s;) { p = s; s = s
    .replace(/^(?:(?:[أاإ]|م|د|ا\.?م|أ\.?م)\s*[.\/٠]\s*)+(?=\S)/, '')
    .replace(/^[دمأا]\s+(?=\S+\s+\S)/, '')
    .replace(/^ا?ل?[اأإآ]?لم?[اأإآ]?(?:ستاذة?|در[ّ]?[ِ]?س)\s+(?:(?:المساعد|المشارك)\s+)?(?:الد[كک]تورة?\s+)?(?=\S)/, '').replace(/^ا?لد[كک]تور[ةه]?\s*(?=\S+\s\S)/, '')
    .replace(/^(?:الباحثة?|طالبة? الد[كک]توراه|الأستاذة?|الاستاذة?|الد[كک]تور[ةه]?|المدرس|د[كک]تور[ةه]?)(?:\s+(?:المساعد|المشارك))?[\s.]+(?=\S+\s)/, '')
    .replace(/^(?:(?:assist(?:ant)?|asst|ass|assoc|lect(?:urer)?|prof(?:essor)?|dr|ph\.?d)\b\.?\s*)+(?=\S)/i, '')
    .replace(/^[\s.,،\-–:*]+|[\s,،\-–:*]+$/g, ''); }
  return s;
}
// بعض المجلات تضع عدة باحثين في خانة واحدة: يفصلهم عند الترقيم أو اللقب العلمي
export function split(s) {
  return s.replace(/\(?\bp\.?h\.?\s?d\b\.?\)?/gi, ' ').replace(/\([^)]*\)?/g, ' ').replace(/ـ+/g, '').replace(/(?<=[^\s.]{2})\s\.\s(?=[^\s.]{2})/g, ' ')
    .split(/\s*\d+\s*[-.–)]*\s*|\s*(?=(?<![\p{L}.]\s*)[أا]\s*\.\s*(?:م\s*\.?\s*)?[دم]?(?![\p{L}]))|\s+(?=أ\s*\.\s*(?:م\s*\.\s*)?[دم](?!\p{L}))|\s+(?=(?:[أام]\s*\.\s*)*[دم]\s*\.)|\s+(?=(?:(?:asst|assist|assoc|lect|ass)\b\.?|prof\b\.?|dr\.)\s*\S)|\s*[;؛]\s*/iu);
}
const uniq = a => { const seen = new Set(); return a.filter(x => { x = x || ''; const k = x.toLowerCase().replace(/[\s.\-]/g, ''); return /\p{L}.*\p{L}/u.test(k) && k.length > 1 && !seen.has(k) && seen.add(k); }); };
const NOTPAPER = /^(?:هيئة التحرير|هيأة التحرير|المحتويات|الفهرس|فهرس المحتويات|الغلاف|كلمة العدد|محتويات العدد|حول المجلة|العدد كامل[اًا]*|editorial board|table of contents|cover(?: page)?|front matter|back matter|contents|full issue)\s*$/i;

let grand = 0; const meta = [];
for (const [ji, j] of journals.entries()) {
  const dir = path.join(here, 'data', 'raw', j.id), st = { raw: 0, deleted: 0, dup: 0, notPaper: 0, noTitle: 0, noLink: 0, noYear: 0, noAuthor: 0 }, seen = new Set(), rows = [];
  if (!fs.existsSync(dir)) { console.log(j.id, 'no data'); continue; }
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.xml')).sort()) for (const r of fs.readFileSync(path.join(dir, f), 'utf8').split(/<record>/).slice(1)) {
    st.raw++;
    if (/status="deleted"/.test(r)) { st.deleted++; continue; }
    const ids = all(r, 'identifier'), url = ids.find(u => /^https?:\/\//.test(u) && !/\.pdf($|\?)/i.test(u) && !/doi\.org/.test(u));
    if (!url) { st.noLink++; continue; }
    if (seen.has(url)) { st.dup++; continue; } seen.add(url);
    const ts = all(r, 'title'), ta = ts.find(t => AR.test(t)) ?? '', te = ts.find(t => !AR.test(t)) ?? '';
    if (!ta && !te) { st.noTitle++; continue; }
    if (NOTPAPER.test(ta || te)) { st.notPaper++; continue; }
    const cs = uniq(all(r, 'creator').flatMap(split).map(name)), aa = cs.filter(c => AR.test(c)), ae = cs.filter(c => !AR.test(c));
    if (!cs.length) st.noAuthor++;
    const src = all(r, 'source').filter(s => /\D/.test(s) && !/^\d{4}-\d{3}[\dxX]$/.test(s) && !/^10\./.test(s));
    const ok = y => y >= 1950 && y <= NOW, ys = src.map(s => +(s.match(/\((\d{4})\)/)?.[1] ?? 0)).find(ok), yd = +(all(r, 'date')[0]?.slice(0, 4) ?? 0);
    const year = ys ?? (ok(yd) ? yd : 0); if (!year) st.noYear++;
    const v = src.map(s => s.match(/(?:Vol(?:ume)?|مجلد|المجلد)\.?\s*(\d+)/i)?.[1]).find(Boolean) ?? url.match(/\/vol(\d+)\//)?.[1] ?? '';
    const n = src.map(s => s.match(/(?:\bNo|Issue|Iss|عدد|العدد)\.?\s*([\w\/-]+)/i)?.[1]).find(Boolean) ?? url.match(/\/iss(\d+)\//)?.[1] ?? '';
    const doi = (ids.find(i => /^(?:info:doi\/|https?:\/\/(?:dx\.)?doi\.org\/)?10\.\d{4,}\//.test(i)) ?? '').replace(/^.*?(?=10\.\d{4,}\/)/, '');
    rows.push([ta, te, aa, ae, year, v, n, url, doi]);
  }
  // سجلات من Crossref لما لم يعطه خادم المجلة (انظر crossref.mjs)
  const cf = path.join(dir, 'crossref.json'), art = u => u.match(/\/article\/view\/(\d+)/)?.[1] ?? u;
  if (fs.existsSync(cf)) { const have = new Set(rows.map(r => art(r[7]))), dois = new Set(rows.map(r => r[8].toLowerCase()).filter(Boolean)); st.crossref = 0;
    for (const w of JSON.parse(fs.readFileSync(cf))) {
      const url = w.resource?.primary?.URL ?? '', ts = [...(w.title ?? []), ...(w['original-title'] ?? [])].map(clean).filter(Boolean);
      if (!/^https?:\/\//.test(url) || !ts.length || have.has(art(url)) || dois.has(w.DOI.toLowerCase()) || NOTPAPER.test(ts[0])) continue; have.add(art(url));
      const cs = uniq((w.author ?? []).map(x => clean(x.name ?? [x.given, x.family].filter(Boolean).join(' '))).flatMap(split).map(name)), y = w.issued?.['date-parts']?.[0]?.[0];
      rows.push([ts.find(t => AR.test(t)) ?? '', ts.find(t => !AR.test(t)) ?? '', cs.filter(c => AR.test(c)), cs.filter(c => !AR.test(c)), y >= 1950 && y <= NOW ? y : 0, w.volume ?? '', w.issue ?? '', url, w.DOI]); st.crossref++;
    } }
  rows.sort((a, b) => b[4] - a[4]);
  fs.writeFileSync(path.join(out, j.id + '.js'), `addJournal(${JSON.stringify(j.id)},${JSON.stringify(rows).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ')});`);
  let state = {}; try { state = JSON.parse(fs.readFileSync(path.join(dir, 'state.json'))); } catch {}
  meta.push({ id: j.id, ar: j.ar, en: j.en, uni: j.uni, site: j.site, n: rows.length });
  grand += rows.length; console.log(j.id.padEnd(7), 'papers', rows.length, state.done ? 'complete' : 'PARTIAL', JSON.stringify(st));
}
fs.writeFileSync(path.join(out, 'journals.js'), `window.JOURNALS=${JSON.stringify(meta)};window.UPDATED=${JSON.stringify(new Date().toISOString().slice(0, 10))};`);
console.log('TOTAL', grand);
