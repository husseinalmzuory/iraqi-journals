// يسحب بيانات مجلات catalog.json من Crossref، دون الملخصات. قابل للاستئناف: node harvest-crossref.mjs
import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, dir = path.join(here, 'data', 'crossref'), cat = JSON.parse(fs.readFileSync(path.join(here, 'catalog.json')));
fs.mkdirSync(dir, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
// المجلات الصغيرة تُجمع في طلب واحد
const batches = []; let cur = [], n = 0;
for (const j of cat) { if (cur.length && (n + j.dois > 1000 || cur.length >= 15)) { batches.push(cur); cur = []; n = 0; } cur.push(j); n += j.dois; } if (cur.length) batches.push(cur);
const queue = batches.map((b, i) => [b[0].id, b, i]).filter(([k]) => !fs.existsSync(path.join(dir, k + '.json'))); let failed = 0;
console.log('batches', batches.length, 'left', queue.length);
async function page(url) { for (let k = 0; ; k++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(90000) }); if (r.ok) return (await r.json()).message; throw new Error('HTTP ' + r.status); } catch (e) { if (k >= 6) throw e; await sleep(4000 * (k + 1)); } } }
await Promise.all([0, 1].map(async () => { while (queue.length) { const [key, b] = queue.shift(), out = []; let c = '*';
  try { for (;;) { const m = await page(`https://api.crossref.org/works?rows=1000&cursor=${encodeURIComponent(c)}&select=DOI,title,original-title,author,issued,volume,issue,resource,ISSN&filter=type:journal-article,${b.flatMap(j => j.issn).map(i => 'issn:' + i).join(',')}`);
      out.push(...m.items); if (m.items.length < 1000 && (!m.items.length || out.length >= m['total-results'])) break; c = m['next-cursor']; await sleep(300); }
    fs.writeFileSync(path.join(dir, key + '.json'), JSON.stringify(out)); console.log(key, out.length, 'left', queue.length);
  } catch (e) { failed++; console.log(key, 'FAILED', e.message); } } }));
console.log('FINISHED failed', failed); process.exitCode = failed ? 1 : 0;
