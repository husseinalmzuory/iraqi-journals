// يسحب بيانات المجلات عبر OAI-PMH. قابل للاستئناف: node harvest.mjs [id ...]   أو --fresh للبدء من جديد
import fs from 'node:fs'; import path from 'node:path';
import { journals } from './journals.mjs';
const root = path.join(import.meta.dirname, 'data', 'raw');
const args = process.argv.slice(2), fresh = args.includes('--fresh'), only = args.filter(a => !a.startsWith('--'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url, tries = 3) {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { 'User-Agent': 'iraqi-journals-index/0.1 (OAI-PMH harvester)' } });
      const t = await r.text();
      if (r.ok && t.includes('<OAI-PMH')) return t;
      throw new Error('HTTP ' + r.status);
    } catch (e) { if (k >= tries) throw e; await sleep(4000 * (k + 1)); }
  }
}
async function one(j) {
  const dir = path.join(root, j.id), stateFile = path.join(dir, 'state.json');
  fs.mkdirSync(dir, { recursive: true });
  let s = !fresh && fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile)) : { page: 0, token: null, done: false };
  if (s.done) return console.log(j.id, 'already complete');
  try {
    for (;;) {
      const xml = await get(j.oai + (s.token ? '?verb=ListRecords&resumptionToken=' + encodeURIComponent(s.token) : '?verb=ListRecords&metadataPrefix=oai_dc'));
      const e = xml.match(/<error[^>]*code="([^"]+)"/); if (e) throw new Error('OAI ' + e[1]);
      fs.writeFileSync(path.join(dir, String(s.page).padStart(4, '0') + '.xml'), xml);
      const next = xml.match(/<resumptionToken[^>]*>([^<]+)</)?.[1]?.replace(/&amp;/g, '&').trim();
      s = { page: s.page + 1, token: next || null, done: !next, total: xml.match(/completeListSize="(\d+)"/)?.[1] ?? s.total, at: new Date().toISOString() };
      fs.writeFileSync(stateFile, JSON.stringify(s));
      if (s.done) return console.log(j.id, 'DONE pages', s.page, 'total', s.total);
      await sleep(400);
    }
  } catch (e) { console.log(j.id, 'STOPPED at page', s.page, 'of total', s.total, '-', e.message, e.cause?.code ?? ''); process.exitCode = 1; }
}
// بديل عند تعطل خادم المجلة: يسحب حسب فترات التاريخ ويقسم الفترة عند الخطأ (--windows)
const day = t => new Date(t).toISOString().slice(0, 10), DAY = 864e5;
async function windows(j, a, b, lost) {
  const dir = path.join(root, j.id); let n = 0; // الصفحات المكررة بين الفترات يحذفها build.mjs
  try {
    for (let t = null; ;) {
      const xml = await get(j.oai + (t ? '?verb=ListRecords&resumptionToken=' + encodeURIComponent(t) : `?verb=ListRecords&metadataPrefix=oai_dc&from=${day(a)}&until=${day(b)}`), 0);
      if (/code="noRecordsMatch"/.test(xml)) break;
      const e = xml.match(/<error[^>]*code="([^"]+)"/); if (e) throw new Error('OAI ' + e[1]);
      fs.writeFileSync(path.join(dir, `w-${day(a)}-${day(b)}-${String(n++).padStart(3, '0')}.xml`), xml); t = xml.match(/<resumptionToken[^>]*>([^<]+)</)?.[1]?.replace(/&amp;/g, '&').trim(); if (!t) break; await sleep(400);
    }
  } catch (e) {
    if (a >= b) { lost.push(day(a)); }
    else { const m = a + Math.floor((b - a) / DAY / 2) * DAY; await windows(j, a, m, lost); return windows(j, m + DAY, b, lost); }
  }
}
async function byWindows(j) {
  const lost = [], f = path.join(root, j.id, 'state.json'), from = args.find(a => a.startsWith('--from='))?.slice(7) ?? '2015-01-01';
  await windows(j, Date.parse(from), Date.parse(day(Date.now())), lost);
  const s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {};
  fs.writeFileSync(f, JSON.stringify({ ...s, done: true, lostDays: lost })); console.log(j.id, 'windows done; days with server errors:', lost.join(' ') || 'none');
}
await Promise.all(journals.filter(j => !only.length || only.includes(j.id)).map(args.includes('--windows') ? byWindows : one));
