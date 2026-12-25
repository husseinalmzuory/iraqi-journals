// بوابة الجودة قبل نشر فهرس الترشيح.   node recommend/check.mjs <out dir> [index السابق]
// أي خلل يوقف النشر، فتبقى آخر نسخة سليمة متاحة للتطبيق. عند النجاح يكتب ملف التعريف recommend.json
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
import { Model, dot } from './model.mjs'; import { unpack } from './pack.mjs'; import { papers, slugHash } from './slug.mjs';
const here = import.meta.dirname, root = path.join(here, '..'), src = process.env.PAPERS || path.join(root, 'papers'), [out, prev] = process.argv.slice(2);
const must = (ok, what) => { if (!ok) throw new Error('توقف النشر: ' + what); };
const gz = fs.readFileSync(path.join(out, 'index.bin.gz')), stats = JSON.parse(fs.readFileSync(path.join(out, 'stats.json'))), M = new Model(path.join(here, 'model.bin.gz')), p = unpack(gz), h = p.header, D = M.dim, K = h.k, m = M.h.pq;
const { journals } = JSON.parse(fs.readFileSync(path.join(src, 'journals.json'))), n = h.total, t = h.journals.reduce((s, j) => s + j.t, 0);
must(h.format === 1 && h.model === M.h.version, 'الصيغة أو النموذج غير متوقع');
must(gz.length < 15e6, 'حجم الملف ' + gz.length);
must(h.journals.length === journals.length && h.journals.every((j, i) => j.id === journals[i].id), 'قائمة المجلات لا تطابق الموقع');
must(h.journals.every((j, i) => j.n === journals[i].n), 'عدد بحوث مجلة لا يطابق الموقع');
for (const [k, size] of Object.entries({ proto: h.journals.length * K * D, hash: n * 4, code: n * m, year: n, term: t * 2, weight: t })) must(h.sections[k]?.[1] === size, 'القسم ' + k);
// معرّفات البحوث هي نفسها التي نشرها pages.mjs
const hash = p.get('hash', Uint32Array), site = path.join(root, 'dist', 'data', 'd'); let checked = 0;
if (fs.existsSync(site) && !process.env.PAPERS) { const pub = Uint32Array.from(fs.readdirSync(site).flatMap(f => JSON.parse(fs.readFileSync(path.join(site, f))).map(d => slugHash(d[2])))).sort(), own = hash.slice().sort(); must(pub.length === n && pub.every((x, i) => x === own[i]), 'معرّفات البحوث لا تطابق صفحات الموقع'); checked = n; }
// لا نقص مفاجئ عن النسخة السابقة
let was = null; if (prev && fs.existsSync(prev)) { was = unpack(fs.readFileSync(prev)).header; must(n >= was.total * .98, `نقص البحوث من ${was.total} إلى ${n}`); must(h.journals.length >= was.journals.length * .98, `نقص المجلات من ${was.journals.length} إلى ${h.journals.length}`); }
// فحص ذاتي: عينة من البحوث يجب أن تعود إلى مجلاتها بالمحاور وحدها. ليس قياساً للدقة لأن البحوث داخل الفهرس
const proto = p.get('proto', Int8Array), step = Math.max(1, Math.floor(n / 2500)); let at = 0, hit = 0, all = 0;
h.journals.forEach((j, ji) => { const rows = JSON.parse(fs.readFileSync(path.join(src, j.id + '.json'))); let i = at; at += j.n; for (const x of papers(j, rows)) if (i++ % step === 0) { const z = M.text(x.ta || x.te), s = h.journals.map((_, k) => { let b = -9; for (let q = 0; q < h.journals[k].topics.length; q++) b = Math.max(b, dot(z, proto.subarray((k * K + q) * D, (k * K + q + 1) * D)) / 127); return b; }); all++; hit += s.filter(v => v > s[ji]).length < 10; } });
must(at === n && hit / all >= .38, `الفحص الذاتي ${hit}/${all}`);
const changed = !was || stats.added + stats.removed + stats.changedJournals + stats.newJournals > 0 || was.journals.length !== h.journals.length, file = `recommend-index-${h.version}.qbr`;
if (changed) { fs.copyFileSync(path.join(out, 'index.bin.gz'), path.join(out, file)); fs.writeFileSync(path.join(out, 'recommend.json'), JSON.stringify({ format: h.format, model: h.model, version: h.version, updated: h.updated, papers: n, journals: h.journals.length, file, size: gz.length, sha256: createHash('sha256').update(gz).digest('hex') })); }
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\nversion=${h.version}\nupdated=${h.updated}\n`);
console.log(changed ? 'سليم وجاهز للنشر' : 'سليم ولا جديد', { papers: n, journals: h.journals.length, checked, self: +(hit / all).toFixed(3), ...stats });
