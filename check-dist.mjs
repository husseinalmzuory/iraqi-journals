// يتأكد أن كل نتيجة بحث وكل رابط منشور سابقاً له تفاصيل في dist:  node check-dist.mjs [sitemap قديم...]
import fs from 'node:fs'; import { bucket } from './public/norm.js';
const M = JSON.parse(fs.readFileSync('dist/data/meta.json')), J = []; M.runs.forEach(([, j, n]) => { for (let i = 0; i < n; i++) J.push(j); });
const N = new Map(M.journals.map(j => [j[0], j[4]])), D = new Map(M.journals.map(j => [j[0], new Map(fs.readdirSync(`dist/data/p/${j[0]}`).map(f => [parseInt(f), new Map(JSON.parse(fs.readFileSync(`dist/data/p/${j[0]}/${f}`)).map(d => [d[9], d]))]))]));
const find = (j, s) => D.get(j)?.get(bucket(s, N.get(j)))?.get(s); let rows = 0, miss = 0, bad = 0, max = 0;
for (let c = 0; c * M.chunk < M.total; c++) JSON.parse(fs.readFileSync(`dist/data/d/${c}.json`)).forEach((r, k) => { rows++; const d = find(M.journals[J[c * M.chunk + k]][0], r[2]); if (!d) miss++; else if ((d[0] || d[1]) !== r[0]) bad++; });
for (const m of D.values()) for (const b of m.values()) max = Math.max(max, b.size); console.log('rows', rows, 'missing', miss, 'mismatched', bad, 'largest file', max);
for (const f of process.argv.slice(2)) { const l = [...fs.readFileSync(f, 'utf8').matchAll(/\/p\/([\w-]+)\/([\w-]+)\.html</g)].filter(m => !/^year-/.test(m[2])), lost = l.filter(m => !find(m[1], m[2])); console.log(f.split(/[\\/]/).pop(), l.length, 'lost', lost.length, lost.slice(0, 5).map(m => m[1] + '/' + m[2]).join(' ')); }
const ord = new Set(); let ordered = 0; for (let i = 0; i * M.order < M.total; i++) for (const x of JSON.parse(fs.readFileSync(`dist/data/o/${i}.json`)).match(/.{4}/g)) { ordered++; ord.add(parseInt(x, 36)); }
const whole = ordered === M.total && ord.size === M.total && [...ord].every(i => i < M.total); console.log('alphabetical', ordered, whole ? 'complete' : 'BROKEN');
if (miss || bad || !whole) process.exit(1);
const cov = JSON.parse(fs.readFileSync('dist/covers/index.json')).covers, gone = Object.entries(cov).filter(([, f]) => !/^https:/.test(f) && !fs.existsSync('dist/covers/' + f.split('?')[0])); console.log('covers', Object.keys(cov).length, 'missing files', gone.length);
if (gone.length) process.exit(1);
const pages = fs.readdirSync('dist', { recursive: true }).filter(f => f.endsWith('.html')), open = pages.filter(f => !fs.readFileSync('dist/' + f, 'utf8').includes('content="noindex')); console.log('hidden from search', pages.length - open.length, 'of', pages.length);
if (open.length || fs.existsSync('dist/sitemap.xml')) process.exit(1);
const bare = pages.filter(f => !/^(404|rights)\.html$/.test(f) && !fs.readFileSync('dist/' + f, 'utf8').includes('rights.html')); console.log('without the rights line', bare.length); if (bare.length) process.exit(1);
