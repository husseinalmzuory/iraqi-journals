// ينظّف البيانات الخام ويكتب papers/*.json   —   node build.mjs [--crossref-only]
import fs from 'node:fs'; import path from 'node:path';
import { journals } from './journals.mjs';
import { fixYears } from './clean.mjs'; import { save, crossrefRow, oaiRow, iasjRow, iasjKey } from './rows.mjs'; import { norm } from './public/norm.js';
const here = import.meta.dirname, out = path.join(here, 'papers');
fs.mkdirSync(out, { recursive: true });
let fixed = 0, grand = 0; const meta = [];
for (const [ji, j] of journals.entries()) {
  const dir = path.join(here, 'data', 'raw', j.id), st = { raw: 0, deleted: 0, dup: 0, notPaper: 0, noTitle: 0, noLink: 0, noYear: 0, noAuthor: 0 }, seen = new Set(), rows = [];
  if (!fs.existsSync(dir)) { console.log(j.id, 'no data'); continue; }
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.xml')).sort()) for (const r of fs.readFileSync(path.join(dir, f), 'utf8').split(/<record>/).slice(1)) {
    st.raw++;
    if (/status="deleted"/.test(r)) { st.deleted++; continue; }
    const x = oaiRow(r); if (typeof x === 'string') { st[x]++; continue; }
    if (seen.has(x[7])) { st.dup++; continue; } seen.add(x[7]);
    if (!x[2].length && !x[3].length) st.noAuthor++; if (!x[4]) st.noYear++;
    rows.push(x);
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
    const r = iasjRow(s, [k, t1, a1, t2, a2]); if (!r) { si.bad++; continue; } const key = iasjKey(r);
    if (seen.has(key)) { si.dup++; continue; } if (r.slice(0, 2).some(t => { const h = had.get(norm(t)); return h && Math.abs(h - r[4]) <= 1; })) { si.elsewhere++; continue; } seen.add(key); rows.push(r); }
  if (!rows.length) continue; rows.sort((a, b) => b[4] - a[4]);
  save(j.id, rows); meta.push({ id: j.id, ar: j.ar, en: j.en, uni: j.uni, site: j.site, n: rows.length }); grand += rows.length;
}
console.log('iasj', JSON.stringify(si));
fs.writeFileSync(path.join(here, 'papers', 'journals.json'), JSON.stringify({ updated: new Date().toISOString().slice(0, 10), journals: meta }, null, 1));
console.log('years fixed', fixed); console.log('TOTAL', grand, 'journals', meta.length);
