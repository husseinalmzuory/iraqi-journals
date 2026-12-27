// يحوّل سجل كل مصدر إلى صف: [عنوان عربي، عنوان إنجليزي، باحثون بالعربية، بالإنجليزية، سنة، مجلد، عدد، رابط، DOI]
import fs from 'node:fs'; import path from 'node:path';
import { NOW, AR, clean, all, name, split, uniq, NOTPAPER } from './clean.mjs';
const here = import.meta.dirname, out = path.join(here, 'papers');
export const save = (id, rows) => fs.writeFileSync(path.join(out, id + '.json'), '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
export const load = id => JSON.parse(fs.readFileSync(path.join(out, id + '.json')));
// موقع IASJ انتقل إلى عنوان جديد، والعناوين القديمة لا تعمل
const LINKS = fs.existsSync(path.join(here, 'links.json')) ? JSON.parse(fs.readFileSync(path.join(here, 'links.json'))) : {};
const fixUrl = (u, j) => { u = u.replace(/^https?:\/\/iasj\.rdd\.edu\.iq/, 'https://iasj.mohesr.gov.iq'); let h; try { h = new URL(u).host; } catch { return j?.site ?? ''; } return j && LINKS[j.id + '|' + h.replace('iasj.mohesr.gov.iq', 'iasj.rdd.edu.iq')]?.v === 'dead' || /^(www\.)?iasj\.net$/.test(h) && j ? j.site : u; };
export const crossrefRow = (w, j) => {
  const ts = [...(w.title ?? []), ...(w['original-title'] ?? [])].map(clean).filter(Boolean), url = fixUrl(w.resource?.primary?.URL ?? '', j);
  if (!/^https?:\/\//.test(url) || !ts.length || NOTPAPER.test(ts[0]) || !/\p{L}{3}/u.test(ts[0]) || /\?{4}/.test(ts[0])) return null;
  const cs = uniq((w.author ?? []).map(x => clean(x.name ?? [x.given, x.family].filter(Boolean).join(' '))).flatMap(split).map(name)), y = w.issued?.['date-parts']?.[0]?.[0];
  const igj = w.DOI.match(/^10\.46717\/igj\.(?:20\d\d\.)?(\d+)\.(\d[a-z]?)\./i); // المجلة الجيولوجية تكتب المجلد والعدد في رقم DOI وحده
  return [ts.find(t => AR.test(t)) ?? '', ts.find(t => !AR.test(t)) ?? '', cs.filter(c => AR.test(c)), cs.filter(c => !AR.test(c)), y >= 1950 && y <= NOW ? y : 0, clean(w.volume ?? igj?.[1] ?? ''), clean(w.issue ?? igj?.[2].toUpperCase() ?? ''), url, w.DOI];
};
// سجل OAI-PMH: يعيد الصف، أو سبب الاستبعاد نصاً
export function oaiRow(r) {
    const ids = all(r, 'identifier'), url = ids.find(u => /^https?:\/\//.test(u) && !/\.pdf($|\?)/i.test(u) && !/doi\.org/.test(u));
    if (!url) return 'noLink';
    const ts = all(r, 'title'), ta = ts.find(t => AR.test(t)) ?? '', te = ts.find(t => !AR.test(t)) ?? '';
    if (!ta && !te) return 'noTitle';
    if (NOTPAPER.test(ta || te)) return 'notPaper';
    const cs = uniq(all(r, 'creator').flatMap(split).map(name)), aa = cs.filter(c => AR.test(c)), ae = cs.filter(c => !AR.test(c));
    const src = all(r, 'source').filter(s => /\D/.test(s) && !/^\d{4}-\d{3}[\dxX]$/.test(s) && !/^10\./.test(s));
    const ok = y => y >= 1950 && y <= NOW, ys = src.map(s => +(s.match(/\((\d{4})\)/)?.[1] ?? 0)).find(ok), yd = +(all(r, 'date')[0]?.slice(0, 4) ?? 0);
    const year = ys ?? (ok(yd) ? yd : 0);
    const v = src.map(s => s.match(/(?:Vol(?:ume)?|مجلد|المجلد)\.?\s*(\d+)/i)?.[1]).find(Boolean) ?? url.match(/\/vol(\d+)\//)?.[1] ?? '';
    const n = src.map(s => s.match(/(?:\bNo|Issue|Iss|عدد|العدد)\.?\s*([\w\/-]+)/i)?.[1]).find(Boolean) ?? url.match(/\/iss(\d+)\//)?.[1] ?? '';
    const doi = (ids.find(i => /^(?:info:doi\/|https?:\/\/(?:dx\.)?doi\.org\/)?10\.\d{4,}\//.test(i)) ?? '').replace(/^.*?(?=10\.\d{4,}\/)/, '');
    return [ta, te, aa, ae, year, v, n, url, doi];
}
export function iasjRow(s, [k, t1, a1, t2, a2]) {
    const ts = [t2, t1].map(clean), ta = ts.find(t => AR.test(t)) ?? '', te = ts.find(t => t && !AR.test(t)) ?? '', t = ta || te;
    if (!k || !t || NOTPAPER.test(t) || !/\p{L}{3}/u.test(t) || /\?{4}/.test(t)) return null;
    const cs = uniq([a2, a1].filter((x, i, l) => l.indexOf(x) === i).flatMap(x => x.split(/\s*[,،]\s*/)).map(clean).filter(Boolean).flatMap(split).map(name)), y = +s.y;
    const r = [ta, te, cs.filter(c => AR.test(c)), cs.filter(c => !AR.test(c)), y >= 1950 && y <= NOW ? y : 0, clean(s.v), clean(s.n), `https://iasj.mohesr.gov.iq/journals/journal/issue/${s.id}#${k}`, ''];
    return r;
}
export const iasjKey = r => (r[0] || r[1]) + '|' + r[4] + '|' + [...r[2], ...r[3]].join();
