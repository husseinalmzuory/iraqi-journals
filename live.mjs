// يجلب ما ينشره تطبيق «قبول» للعموم كي يعرضه الموقع: التجارب، وما ثبّتته الإدارة من أجور. يكتبه في live.json ولا يُحفظ في المستودع.   node live.mjs
// إن تعذرت قراءة التجارب يُستعمل ملفها اليومي، وإن تعذر الاثنان يتوقف البناء وتبقى آخر نسخة منشورة كما هي
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { gunzipSync } from 'node:zlib';
const here = import.meta.dirname, base = process.env.FIRESTORE || 'https://firestore.googleapis.com';
const plain = v => { const [k, x] = Object.entries(v)[0]; return k === 'nullValue' ? null : k === 'integerValue' || k === 'doubleValue' ? Number(x) : k === 'arrayValue' ? (x.values ?? []).map(plain) : k === 'mapValue' ? Object.fromEntries(Object.entries(x.fields ?? {}).map(([n, w]) => [n, plain(w)])) : x; };
const get = async (url, ok = [200]) => { for (let i = 1; ; i++) try { const r = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (!ok.includes(r.status)) throw new Error(url + ' ' + r.status); return r; } catch (e) { if (i === 3) throw e; await new Promise(f => setTimeout(f, 2000 * i)); } };
let file;
try { const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'live-')), 'e.gz'); execFileSync(process.execPath, [path.join(here, 'experiences/snapshot.mjs'), tmp], { stdio: 'inherit' }); file = fs.readFileSync(tmp); }
catch (e) { console.warn('تعذرت قراءة التجارب مباشرة، يُستعمل الملف اليومي:', e.message); file = Buffer.from(await (await get('https://github.com/husseinalmzuory/iraqi-journals/releases/download/experiences/experiences.json.gz')).arrayBuffer()); }
const { format, at, rows } = JSON.parse(gunzipSync(file)); if (format !== 1 || !Array.isArray(rows)) throw new Error('ملف التجارب غير صالح');
// 404: لم تثبّت الإدارة شيئاً بعد
const r = await get(`${base}/v1/projects/qabool-c95a1/databases/(default)/documents/catalog/status`, [200, 404]), doc = r.status === 200 ? await r.json() : {};
const official = doc.fields?.journals ? plain(doc.fields.journals) : {};
fs.writeFileSync(path.join(here, 'live.json'), JSON.stringify({ at, rows, official })); console.log({ at, experiences: rows.length, official: Object.keys(official).length });
