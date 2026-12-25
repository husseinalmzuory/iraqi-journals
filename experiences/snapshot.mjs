// يجمع التجارب المعلنة في تطبيق «قبول» في ملف واحد، كي لا يقرأها كل هاتف واحدة واحدة.   node experiences/snapshot.mjs <الملف الناتج>
// يقرأ ما هو متاح للعموم أصلاً دون أي مفتاح: لا أسماء ولا عناوين بحوث، والتجارب المخفية لا تدخل الملف
import fs from 'node:fs'; import { gzipSync } from 'node:zlib';
const base = process.env.FIRESTORE || 'https://firestore.googleapis.com', root = `${base}/v1/projects/qabool-c95a1/databases/(default)/documents/experiences`;
const FIELDS = ['journal', 'kind', 'mode', 'status', 'created', 'helpful', 'verification', 'note', 'ratings', 'currency', 'fee', 'fee_category', 'submitted', 'accepted', 'published', 'rejected', 'withdrawn', 'reviewed', 'first_response', 'year', 'acceptance', 'publication'];
const plain = v => { const [k, x] = Object.entries(v)[0]; return k === 'nullValue' ? null : k === 'integerValue' || k === 'doubleValue' ? Number(x) : k === 'arrayValue' ? (x.values ?? []).map(plain) : k === 'mapValue' ? Object.fromEntries(Object.entries(x.fields ?? {}).map(([n, w]) => [n, plain(w)])) : x; };
const at = new Date().toISOString(), rows = []; let page = '', hidden = 0;
do {
  const r = await fetch(`${root}?pageSize=300&pageToken=${encodeURIComponent(page)}`, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('Firestore ' + r.status);
  const d = await r.json(); page = d.nextPageToken ?? '';
  for (const { name, fields = {} } of d.documents ?? []) { if (fields.excluded?.booleanValue) { hidden++; continue; } rows.push({ id: name.split('/').pop(), ...Object.fromEntries(FIELDS.filter(k => k in fields).map(k => [k, plain(fields[k])])) }); }
} while (page);
if (!rows.every(r => r.journal && r.created && Array.isArray(r.ratings))) throw new Error('تجربة ناقصة الحقول');
const gz = gzipSync(JSON.stringify({ format: 1, at, rows }), { level: 9 }); fs.writeFileSync(process.argv[2], gz); console.log({ at, rows: rows.length, hidden, bytes: gz.length });
