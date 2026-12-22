// يسحب العناوين والباحثين فقط من صفحات الأعداد في IASJ، ببطء، ويكمل من حيث توقف:  node harvest-iasj.mjs
import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, out = path.join(here, 'data', 'iasj'), B = 'https://iasj.mohesr.gov.iq/journals', GAP = 450; fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)), log = s => { console.log(s); fs.appendFileSync(path.join(here, 'data', 'iasj.log'), s + '\n'); };
const jar = async l => (await fetch(B + '/language/' + l, { redirect: 'manual' })).headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
let next = 0, fails = 0;
async function get(u, c) { for (let k = 0; k < 5; k++) { const w = Math.max(0, next - Date.now()); next = Math.max(next, Date.now()) + GAP; await sleep(w);
  try { const r = await fetch(u, { headers: { cookie: c }, signal: AbortSignal.timeout(30000) }), t = await r.text(); if (r.status === 200) { fails = 0; return t; } if (r.status === 404) return ''; if (r.status === 403) throw new Error('403'); } catch (e) { if (e.message === '403') { log('STOPPED 403'); process.exit(1); } }
  if (++fails > 25) { log('STOPPED too many failures'); process.exit(1); } await sleep(4000 * 2 ** k); } throw new Error('failed ' + u); }
const T = s => (s ?? '').replace(/<[^>]*>/g, ' ').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const items = h => h.split('article-title mb-2').slice(1).map(x => [x.match(/data-article-id="(\d+)"/)?.[1], T(x.match(/article-toggle"[^>]*>([\s\S]*?)<\/a>/)?.[1]), T(x.match(/article-authors[^>]*>([\s\S]*?)<\/div>/)?.[1])]);
const field = (h, l) => T(h.match(new RegExp('<strong>' + l + ':<\\/strong>([\\s\\S]*?)<\\/p>'))?.[1]);
const en = await jar('en'), ar = await jar('ar'), list = JSON.parse(fs.readFileSync(path.join(here, 'catalog-iasj.json'))), todo = list.filter(j => !fs.existsSync(path.join(out, j.id + '.json'))); let left = todo.length, bad = 0; const total = left;
await Promise.all([1, 2, 3].map(async () => { while (todo.length) { const j = todo.shift(); try {
  const ids = [...new Set([...(await get(j.site, en)).matchAll(/journal\/issue\/(\d+)/g)].map(x => x[1]))], R = [];
  for (const id of ids) { const [e, a] = await Promise.all([get(`${B}/journal/issue/${id}`, en), get(`${B}/journal/issue/${id}`, ar)]), A = new Map(items(a).map(x => [x[0], x]));
    R.push({ id, v: field(e, 'Volume'), n: field(e, 'Issue'), y: field(e, 'Publication Year'), a: items(e).map(([k, t, au]) => [k, t, au, A.get(k)?.[1] ?? '', A.get(k)?.[2] ?? '']) }); }
  fs.writeFileSync(path.join(out, j.id + '.json'), JSON.stringify(R)); log(`${j.id} issues ${R.length} papers ${R.reduce((s, r) => s + r.a.length, 0)} left ${--left}`);
} catch (e) { bad++; log(j.id + ' ' + e.message); } } })); log(`FINISHED failed ${bad} of ${total}`);
