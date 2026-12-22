// ينظّف البيانات الخام ويكتب papers/*.json   —   node build.mjs [--crossref-only]
import fs from 'node:fs'; import path from 'node:path';
import { journals } from './journals.mjs';
import { NOW, AR, clean, all, name, split, uniq, NOTPAPER, fixYears } from './clean.mjs'; import { norm } from './public/norm.js';
const here = import.meta.dirname, out = path.join(here, 'papers');
fs.mkdirSync(out, { recursive: true });
// موقع IASJ انتقل إلى عنوان جديد، والعناوين القديمة لا تعمل
const LINKS = fs.existsSync(path.join(here, 'links.json')) ? JSON.parse(fs.readFileSync(path.join(here, 'links.json'))) : {};
const fixUrl = (u, j) => { u = u.replace(/^https?:\/\/iasj\.rdd\.edu\.iq/, 'https://iasj.mohesr.gov.iq'); let h; try { h = new URL(u).host; } catch { return j?.site ?? ''; } return j && LINKS[j.id + '|' + h.replace('iasj.mohesr.gov.iq', 'iasj.rdd.edu.iq')]?.v === 'dead' || /^(www\.)?iasj\.net$/.test(h) && j ? j.site : u; };
const crossrefRow = (w, j) => {
  const ts = [...(w.title ?? []), ...(w['original-title'] ?? [])].map(clean).filter(Boolean), url = fixUrl(w.resource?.primary?.URL ?? '', j);
  if (!/^https?:\/\//.test(url) || !ts.length || NOTPAPER.test(ts[0]) || !/\p{L}{3}/u.test(ts[0]) || /\?{4}/.test(ts[0])) return null;
  const cs = uniq((w.author ?? []).map(x => clean(x.name ?? [x.given, x.family].filter(Boolean).join(' '))).flatMap(split).map(name)), y = w.issued?.['date-parts']?.[0]?.[0];
  return [ts.find(t => AR.test(t)) ?? '', ts.find(t => !AR.test(t)) ?? '', cs.filter(c => AR.test(c)), cs.filter(c => !AR.test(c)), y >= 1950 && y <= NOW ? y : 0, clean(w.volume ?? ''), clean(w.issue ?? ''), url, w.DOI];
};
const save = (id, rows) => fs.writeFileSync(path.join(out, id + '.json'), '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
let fixed = 0, grand = 0; const meta = [];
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
      const r = crossrefRow(w); if (!r || have.has(art(r[7])) || dois.has(w.DOI.toLowerCase())) continue; have.add(art(r[7])); rows.push(r); st.crossref++;
    } }
  fixed += fixYears(rows); rows.sort((a, b) => b[4] - a[4]);
  save(j.id, rows);
  let state = {}; try { state = JSON.parse(fs.readFileSync(path.join(dir, 'state.json'))); } catch {}
  meta.push({ id: j.id, ar: j.ar, en: j.en, uni: j.uni, site: j.site, n: rows.length });
  grand += rows.length; console.log(j.id.padEnd(7), 'papers', rows.length, state.done ? 'complete' : 'PARTIAL', JSON.stringify(st));
}
// مجلات catalog.json من Crossref
const cat = JSON.parse(fs.readFileSync(path.join(here, 'catalog.json'))), byIssn = new Map(cat.flatMap(j => j.issn.map(i => [i, j.id]))), R = new Map(cat.map(j => [j.id, []])), seenDoi = new Set(), st = { raw: 0, dup: 0, bad: 0, foreign: 0 }, cdir = path.join(here, 'data', 'crossref');
for (const f of fs.readdirSync(cdir).filter(f => f.endsWith('.json'))) for (const w of JSON.parse(fs.readFileSync(path.join(cdir, f)))) {
  st.raw++; const d = w.DOI.toLowerCase(); if (seenDoi.has(d)) { st.dup++; continue; } seenDoi.add(d);
  const id = (w.ISSN ?? []).map(i => byIssn.get(i)).find(Boolean); if (!id) { st.foreign++; continue; }
  const r = crossrefRow(w, cat.find(j => j.id === id)); if (!r) { st.bad++; continue; } R.get(id).push(r);
}
for (const j of cat) {
  fixed += fixYears(R.get(j.id)); const seen = new Set(), rows = R.get(j.id).filter(r => { const k = r[0] + '|' + r[1] + '|' + r[4] + '|' + r[2].join() + r[3].join(); return !seen.has(k) && seen.add(k); }).sort((a, b) => b[4] - a[4] || (a[8] < b[8] ? -1 : 1));
  st.dup += R.get(j.id).length - rows.length; if (!rows.length) continue;
  save(j.id, rows); meta.push({ id: j.id, ar: j.ar, en: j.en, uni: j.uni, site: j.site, n: rows.length }); grand += rows.length;
}
console.log('crossref', JSON.stringify(st));
// مجلات catalog-iasj.json من صفحات الأعداد في IASJ. الرابط إلى العدد، ورقم البحث بعد # يميز البحوث
// بعض بحوث هذه المجلات موجودة أصلاً ضمن مجلة سابقة: نفس العنوان والسنة
const had = new Map(); for (const m of meta) for (const r of JSON.parse(fs.readFileSync(path.join(out, m.id + '.json')))) for (const t of [r[0], r[1]].map(norm)) if (t.length > 25) had.set(t, r[4]);
const idir = path.join(here, 'data', 'iasj'), si = { raw: 0, elsewhere: 0, dup: 0, bad: 0, missing: 0 };
for (const j of JSON.parse(fs.readFileSync(path.join(here, 'catalog-iasj.json')))) {
  const f = path.join(idir, j.id + '.json'); if (!fs.existsSync(f)) { si.missing++; continue; }
  const seen = new Set(), rows = [];
  for (const s of JSON.parse(fs.readFileSync(f))) for (const [k, t1, a1, t2, a2] of s.a) { si.raw++;
    const ts = [t2, t1].map(clean), ta = ts.find(t => AR.test(t)) ?? '', te = ts.find(t => t && !AR.test(t)) ?? '', t = ta || te;
    if (!k || !t || NOTPAPER.test(t) || !/\p{L}{3}/u.test(t) || /\?{4}/.test(t)) { si.bad++; continue; }
    const cs = uniq([a2, a1].filter((x, i, l) => l.indexOf(x) === i).flatMap(x => x.split(/\s*[,،]\s*/)).map(clean).filter(Boolean).flatMap(split).map(name)), y = +s.y;
    const r = [ta, te, cs.filter(c => AR.test(c)), cs.filter(c => !AR.test(c)), y >= 1950 && y <= NOW ? y : 0, clean(s.v), clean(s.n), `https://iasj.mohesr.gov.iq/journals/journal/issue/${s.id}#${k}`, ''], key = t + '|' + y + '|' + cs.join();
    if (seen.has(key)) { si.dup++; continue; } if ([ta, te].some(t => { const h = had.get(norm(t)); return h && Math.abs(h - y) <= 1; })) { si.elsewhere++; continue; } seen.add(key); rows.push(r); }
  if (!rows.length) continue; rows.sort((a, b) => b[4] - a[4]);
  save(j.id, rows); meta.push({ id: j.id, ar: j.ar, en: j.en, uni: j.uni, site: j.site, n: rows.length }); grand += rows.length;
}
console.log('iasj', JSON.stringify(si));
fs.writeFileSync(path.join(here, 'papers', 'journals.json'), JSON.stringify({ updated: new Date().toISOString().slice(0, 10), journals: meta }, null, 1));
console.log('years fixed', fixed); console.log('TOTAL', grand, 'journals', meta.length);
