// التحديث اليومي: يضيف إلى papers/ البحوث الجديدة فقط، ولا يحذف شيئاً.   node update.mjs [oai] [crossref] [iasj]
// update-state.json يحفظ تاريخ آخر نجاح لكل مصدر، فإذا تعطل مصدر يُعوّض ما فاته في المرة التالية
import fs from 'node:fs'; import path from 'node:path';
import { journals as own } from './journals.mjs'; import { fixYears } from './clean.mjs'; import { norm } from './public/norm.js';
import { load, save, crossrefRow, oaiRow, iasjRow, iasjKey } from './rows.mjs'; import * as iasj from './iasj.mjs'; import { record } from './news.mjs';
const here = import.meta.dirname, rd = f => JSON.parse(fs.readFileSync(path.join(here, f))), only = process.argv.slice(2), want = s => !only.length || only.includes(s);
const S = rd('update-state.json'), J = rd('papers/journals.json'), cat = rd('catalog.json'), ci = rd('catalog-iasj.json'), DAY = 864e5, day = t => new Date(t).toISOString().slice(0, 10), today = day(Date.now());
const LIMIT = 6000, sleep = ms => new Promise(r => setTimeout(r, ms)), P = new Map(J.journals.map(j => [j.id, load(j.id)])), before = new Map([...P].map(([k, l]) => [k, l.length])), touched = new Set(), report = [];
const viaCrossref = { jeh: '2710-124X', mjh: '2958-0722', 'ijas-k': '2958-6941', kja: '1994-8999', wjfh: '2790-346X', ijser: '2710-2165', jubpas: '2312-8135' }, art = u => u.match(/\/article\/view\/(\d+)/)?.[1] ?? u; // خوادم هذه المجلات ترفض الاتصال من GitHub، فتُحدّث من Crossref
const since = d => day(Date.parse(d) - 3 * DAY); // تداخل 3 أيام
const add = (id, rows) => { if (!rows.length) return; if (!P.has(id)) P.set(id, []); P.get(id).push(...rows); touched.add(id); };
const say = (src, ok, n, note = '') => { report.push({ src, ok, n, note }); console.log(ok ? 'ok  ' : 'FAIL', src, 'new', n, note); };

async function oai() { await Promise.all(own.filter(j => !viaCrossref[j.id]).map(async j => { try {
  const have = new Set(P.get(j.id).map(r => r[7])), dois = new Set(P.get(j.id).map(r => r[8].toLowerCase()).filter(Boolean)), arts = new Set([...have].map(art)), rows = [];
  for (let t = null, end = Date.now() + 5 * 6e4; ;) { if (Date.now() > end) throw new Error('too slow');
    let x; for (let n = 0; ; n++) try { const r = await fetch(j.oai + '?verb=ListRecords&' + (t ? 'resumptionToken=' + encodeURIComponent(t) : 'metadataPrefix=oai_dc&from=' + since(S.oai[j.id])), { signal: AbortSignal.timeout(45000) }); x = await r.text(); if (!r.ok || !x.includes('<OAI-PMH')) throw new Error('HTTP ' + r.status); break; } catch (e) { if (n >= 2) throw e; await sleep(4000 * (n + 1)); }
    if (/code="noRecordsMatch"/.test(x)) break; const e = x.match(/<error[^>]*code="([^"]+)"/); if (e) throw new Error('OAI ' + e[1]);
    for (const rec of x.split(/<record>/).slice(1)) { if (/status="deleted"/.test(rec)) continue; const r = oaiRow(rec); if (typeof r === 'string' || have.has(r[7]) || arts.has(art(r[7])) || r[8] && dois.has(r[8].toLowerCase())) continue; have.add(r[7]); arts.add(art(r[7])); rows.push(r); }
    t = x.match(/<resumptionToken[^>]*>([^<]+)</)?.[1]?.replace(/&amp;/g, '&').trim(); if (!t) break; await sleep(400);
  }
  add(j.id, rows); S.oai[j.id] = today; say('oai ' + j.id, true, rows.length);
} catch (e) { say('oai ' + j.id, false, 0, e.cause?.code ?? e.message); } })); }

async function crossref() { let n = 0; try {
  const cx = [...cat, ...Object.entries(viaCrossref).map(([id, i]) => ({ ...own.find(j => j.id === id), issn: [i] }))], arts = new Set(Object.keys(viaCrossref).flatMap(id => P.get(id).map(r => id + '|' + art(r[7])))), by = new Map(cx.flatMap(j => j.issn.map(i => [i, j]))), have = new Set(cx.flatMap(j => P.get(j.id) ?? []).map(r => r[8].toLowerCase())), keys = new Map(), key = r => r[0] + '|' + r[1] + '|' + r[4] + '|' + r[2].join() + r[3].join(), N = new Map();
  for (let i = 0; i < cx.length; i += 20) for (let c = '*'; ;) {
    let m; for (let k = 0; ; k++) try { const r = await fetch(`https://api.crossref.org/works?rows=500&cursor=${encodeURIComponent(c)}&select=DOI,title,original-title,author,issued,volume,issue,resource,ISSN&filter=type:journal-article,from-created-date:${since(S.crossref)},${cx.slice(i, i + 20).flatMap(j => j.issn).map(x => 'issn:' + x).join(',')}`, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error('HTTP ' + r.status); m = (await r.json()).message; break; } catch (e) { if (k >= 5) throw e; await sleep(4000 * (k + 1)); }
    for (const w of m.items) { const d = w.DOI.toLowerCase(), j = (w.ISSN ?? []).map(x => by.get(x)).find(Boolean); if (!j || have.has(d)) continue; have.add(d); const r = crossrefRow(w, j); if (!r || viaCrossref[j.id] && arts.has(j.id + '|' + art(r[7]))) continue;
      if (!keys.has(j.id)) keys.set(j.id, new Set((P.get(j.id) ?? []).map(key))); if (keys.get(j.id).has(key(r))) continue; keys.get(j.id).add(key(r)); if (!N.has(j.id)) N.set(j.id, []); N.get(j.id).push(r); n++; }
    if (m.items.length < 500) break; c = m['next-cursor']; await sleep(300); }
  for (const [id, rows] of N) { add(id, rows); fixYears(P.get(id)); }
  S.crossref = today; say('crossref', true, n);
} catch (e) { say('crossref', false, 0, e.cause?.code ?? e.message); } }

async function iasjUpdate() { let n = 0, bad = 0, opened = 0, stop = ''; try { await iasj.open();
  const had = new Map(); for (const [id, l] of P) if (!ci.some(j => j.id === id)) for (const r of l) for (const t of r.slice(0, 2).map(norm)) if (t.length > 25) had.set(t, r[4]);
  const todo = [...ci], wd = Math.floor(Date.now() / DAY) % 7;
  await Promise.all([1, 2, 3].map(async () => { while (todo.length && !stop) { const j = todo.shift(); try {
    const ids = await iasj.issueIds(j.site), known = new Set(S.iasj[j.id] ?? []), last = String(Math.max(...ids.map(Number)));
    // أحدث عدد يُعاد فتحه مرة في الأسبوع، فقد تُضاف إليه بحوث لاحقاً
    const open = ids.filter(i => !known.has(i) || i === last && +j.id.slice(1) % 7 === wd), l = P.get(j.id) ?? [], urls = new Set(l.map(r => r[7])), keys = new Set(l.map(iasjKey)), rows = [];
    for (const id of open) { const s = await iasj.issue(id); opened++; for (const a of s.a) { const r = iasjRow(s, a); if (!r || urls.has(r[7]) || keys.has(iasjKey(r)) || r.slice(0, 2).some(t => { const h = had.get(norm(t)); return h && Math.abs(h - r[4]) <= 1; })) continue; urls.add(r[7]); keys.add(iasjKey(r)); rows.push(r); } if (s.a.length) known.add(id); }
    add(j.id, rows); n += rows.length; S.iasj[j.id] = [...known];
  } catch (e) { bad++; if (e instanceof iasj.Stop) stop = e.message; } } }));
} catch (e) { stop = e.cause?.code ?? e.message; }
  say('iasj', !stop && bad < 20, n, `issues opened ${opened}, journals failed ${bad}${stop ? ', stopped: ' + stop : ''}`); }

await Promise.all([want('oai') && oai(), want('crossref') && crossref(), want('iasj') && iasjUpdate()]);
let total = 0; for (const id of touched) { const l = P.get(id), b = before.get(id) ?? 0; if (l.length < b) throw new Error('journal shrank: ' + id); total += l.length - b; }
const sum = report.map(r => `| ${r.src} | ${r.ok ? 'يعمل' : 'تعذر'} | ${r.n} | ${r.note} |`).join('\n'), set = (k, v) => process.env.GITHUB_OUTPUT && fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `بحوث جديدة: ${total}\n\n| المصدر | الحالة | الجديد | ملاحظة |\n|---|---|---|---|\n${sum}\n`);
if (total > LIMIT) { console.log('too many new papers, nothing saved:', total); process.exit(1); }
for (const id of touched) { const l = P.get(id).sort((a, b) => b[4] - a[4]); save(id, l); const m = J.journals.find(j => j.id === id); if (m) m.n = l.length; else { const j = [...cat, ...ci].find(j => j.id === id); J.journals.push({ id, ar: j.ar, en: j.en, uni: j.uni, site: j.site, n: l.length }); } }
if (total) { J.updated = today; fs.writeFileSync(path.join(here, 'papers', 'journals.json'), JSON.stringify(J, null, 1)); fs.writeFileSync(path.join(here, 'update-state.json'), JSON.stringify(S) + '\n'); try { record(); } catch (e) { console.warn('new issues:', e.message); } }
set('added', total); set('failed', report.filter(r => !r.ok).length); console.log('ADDED', total, 'journals', touched.size, 'sources failed', report.filter(r => !r.ok).length, 'of', report.length);
if (report.length && report.every(r => !r.ok)) process.exit(1);
