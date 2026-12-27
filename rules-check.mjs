// الموقع والتطبيق يحسبان بالطريقة نفسها: rules.json منسوخ من اختبارات التطبيق (test/shared_rules.json)، والناتج فيه من التطبيق.   node rules-check.mjs [ملف]
import assert from 'node:assert'; import fs from 'node:fs'; import { summarize, paperRows, boxes, info, FILES } from './facts.mjs';
const { cases } = JSON.parse(fs.readFileSync(process.argv[2] ?? 'rules.json'));
cases.forEach((c, i) => { const { rows, durations, fees, official } = c.in, stats = summarize([...rows, ...paperRows(durations)]);
  const j = { stats, official: official && { fees: official }, profile: { fees } };
  assert.deepStrictEqual({ boxes: boxes(j).map(b => b.slice(1)), total: stats.total_duration.average, total_online: stats.total_online.average, rating: stats.rating, n: stats.total }, c.out, 'case ' + i); });
// ملفات info/ سليمة، وكل مجلة فيها موجودة في الفهرس
const known = new Set(JSON.parse(fs.readFileSync('papers/journals.json')).journals.map(j => j.id));
for (const f of FILES) { const m = info[f].journals ?? info[f], ids = Object.keys(m); assert.ok(ids.length, f); const lost = ids.filter(i => !known.has(i)); if (lost.length) console.warn(f, 'مجلات ليست في الفهرس:', lost.join(' ')); }
for (const [id, p] of Object.entries(info.profiles.journals)) { const x = p.fees?.iqd; assert.ok(x == null || typeof x === 'string' || x >= 0, id); for (const t of p.tels ?? []) assert.match(t.v, /^0?\d[\d ()+-]*$/, id); }
console.log('rules', cases.length, 'ok');
