// يسحب كل أعداد مجلات catalog-iasj.json، ويكمل من حيث توقف:  node harvest-iasj.mjs
import fs from 'node:fs'; import path from 'node:path'; import { open, issueIds, issue, Stop } from './iasj.mjs';
const here = import.meta.dirname, out = path.join(here, 'data', 'iasj'); fs.mkdirSync(out, { recursive: true });
const log = s => { console.log(s); fs.appendFileSync(path.join(here, 'data', 'iasj.log'), s + '\n'); }; await open();
const todo = JSON.parse(fs.readFileSync(path.join(here, 'catalog-iasj.json'))).filter(j => !fs.existsSync(path.join(out, j.id + '.json'))), total = todo.length; let left = total, bad = 0;
await Promise.all([1, 2, 3].map(async () => { while (todo.length) { const j = todo.shift(); try {
  const R = []; for (const id of await issueIds(j.site)) R.push(await issue(id));
  fs.writeFileSync(path.join(out, j.id + '.json'), JSON.stringify(R)); log(`${j.id} issues ${R.length} papers ${R.reduce((s, r) => s + r.a.length, 0)} left ${--left}`);
} catch (e) { if (e instanceof Stop) { log('STOPPED ' + e.message); process.exit(1); } bad++; log(j.id + ' ' + e.message); } } })); log(`FINISHED failed ${bad} of ${total}`);
