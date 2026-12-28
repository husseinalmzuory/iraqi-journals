// ينتج نسخة النشر في dist: الموقع + فهرس بحث مجزأ + ملفات تفاصيل تعرضها paper.html + صفحات المجلات وسنواتها
// BASE_URL=https://user.github.io/repo node pages.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
import { titleKey, norm, tokens, bucket, mark as badge } from './public/norm.js'; import { facts, boxesHtml, badges, stars, issnHtml, journalHtml, publish } from './facts.mjs'; import { page, newestFirst } from './news.mjs';
const here = import.meta.dirname, dist = path.join(here, 'dist'), src = path.join(here, 'papers');
const base = (process.env.BASE_URL || 'http://localhost:4173').replace(/\/+$/, ''), CHUNK = 100, SHARD = 120000, SITE = 'فهرس المجلات العراقية';
fs.rmSync(dist, { recursive: true, force: true }); fs.cpSync(path.join(here, 'public'), dist, { recursive: true });
// رقم إصدار من محتوى الملفات: يتغير الرابط عند تغير الملف، فلا يستعمل المتصفح نسخة قديمة محفوظة
const hash = l => l.reduce((h, x) => h.update(x), createHash('sha256')).digest('hex').slice(0, 10), text = f => fs.readFileSync(path.join(here, 'public', f), 'utf8').replace(/\r\n/g, '\n');
const VER = hash(fs.readdirSync(path.join(here, 'public')).filter(f => /\.(js|css|html)$/.test(f)).sort().map(text)), dataHash = createHash('sha256');
const swap = (f, a, b) => { const x = path.join(dist, f), s = fs.readFileSync(x, 'utf8'); if (s.split(a).length !== 2) throw new Error(`${f}: ${a}`); fs.writeFileSync(x, s.replace(a, () => b)); };
swap('paper.js', "'./norm.js'", `'./norm.js?v=${VER}'`); swap('paper.html', 'src="paper.js"', `src="paper.js?v=${VER}"`); swap('paper.html', 'href="style.css"', `href="style.css?v=${VER}"`);
fs.writeFileSync(path.join(dist, '404.html'), fs.readFileSync(path.join(dist, '404.html'), 'utf8').replaceAll('%BASE%', base));
swap('rights.html', 'href="style.css"', `href="style.css?v=${VER}"`);
swap('app.js', "'./norm.js'", `'./norm.js?v=${VER}'`); swap('index.html', 'src="app.js"', `src="app.js?v=${VER}"`); swap('index.html', 'href="style.css"', `href="style.css?v=${VER}"`);
for (const d of ['d', 'i', 'a']) fs.mkdirSync(path.join(dist, 'data', d), { recursive: true });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const out = (rel, s) => { if (rel.startsWith('data/')) dataHash.update(rel).update(s); fs.writeFileSync(path.join(dist, rel), s); }, json = o => JSON.stringify(o);
const { updated, journals } = JSON.parse(fs.readFileSync(path.join(src, 'journals.json')));
// على GitHub تُجلب التجارب والأجور من جديد عند كل بناء
if (process.env.CI || !fs.existsSync(path.join(here, 'live.json'))) await import('./live.mjs');
const live = JSON.parse(fs.readFileSync(path.join(here, 'live.json'))), known = journals.map(j => facts(j.id, live)), covers = JSON.parse(fs.readFileSync(path.join(here, 'public/covers/index.json'))).covers; publish(dist);
fs.writeFileSync(path.join(dist, 'info/news.json'), JSON.stringify(page(JSON.parse(fs.readFileSync(path.join(src, 'news.json'))), id => JSON.parse(fs.readFileSync(path.join(src, id + '.json'))), new Map(journals.map(j => [j.id, j.ar])))));
const cover = (j, up) => { const f = covers[j.id]; return f ? `<img class="cover" src="${esc(/^https:/.test(f) ? f : up + 'covers/' + encodeURI(f))}" alt="غلاف ${esc(j.ar)}" loading="lazy">` : badge(j.ar, j.uni); };

// 1) كل البحوث مرتبة من الأحدث، ورقم البحث هو موقعه في هذا الترتيب
const docs = [];
journals.forEach((j, ji) => { const used = new Set();
  for (const [ta, te, aa, ae, y, v, no, url, doi] of JSON.parse(fs.readFileSync(path.join(src, j.id + '.json')))) {
    const raw = /\/journal\/issue\/\d+#\d+$/.test(url) ? url.split('#')[1] : /^j\d/.test(j.id) ? doi.replace(/^10\.\d+\//, '') : url.replace(/^https?:\/\/[^/]+\//, '').replace(/^.*\/article\/view\//, '');
    const s0 = raw.replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 90) || 'x'; let slug = s0; for (let k = 2; used.has(slug); k++) slug = s0 + '-' + k; used.add(slug);
    docs.push({ ji, ta, te, aa, ae, y, v, no, url, doi, slug });
  } });
const groups = newestFirst(docs, JSON.parse(fs.readFileSync(path.join(src, 'news.json'))), journals.map(j => j.id)); docs.length = 0; for (const g of groups) for (const d of g) docs.push(d);
const runs = groups.map(g => [g[0].y, g[0].ji, g.length]); // كل سطر عدد واحد
const shown = d => d.ta && d.aa.length || !d.ae.length ? d.aa : d.ae;
for (let i = 0; i < docs.length; i += CHUNK) out(`data/d/${i / CHUNK}.json`, json(docs.slice(i, i + CHUNK).map(d => [d.ta || d.te, shown(d).join(d.aa.length && shown(d) === d.aa ? '، ' : ', '), d.slug])));
// الترتيب الأبجدي للعناوين: العربية ثم الإنكليزية. كل رقم بحث في 4 خانات (أساس 36)، و20000 رقم في الملف
const ORDER = 20000, abc = docs.map((d, i) => [titleKey(d.ta || d.te), i]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]);
fs.mkdirSync(path.join(dist, 'data', 'o'), { recursive: true });
for (let i = 0; i < abc.length; i += ORDER) out(`data/o/${i / ORDER}.json`, json(abc.slice(i, i + ORDER).map(x => x[1].toString(36).padStart(4, '0')).join('')));

// 2) الفهرس: كلمة ← أرقام البحوث (فروق بالأساس 36)، مجزأ إلى ملفات مرتبة أبجدياً
const T = new Map(), N = new Map(), put = (m, k, f, id) => { let e = m.get(k); if (!e) m.set(k, e = [[], []]); if (e[f].at(-1) !== id) e[f].push(id); };
docs.forEach((d, id) => { for (const w of tokens(d.ta + ' ' + d.te)) put(T, w, 0, id); for (const n of [...d.aa, ...d.ae]) { for (const w of tokens(n)) put(T, w, 1, id); const k = norm(n); if (k) put(N, k, 0, id); } });
const pack = a => { let p = 0; return a.map(x => { const s = (x - p).toString(36); p = x; return s; }).join(','); };
function shards(m, dir) { const first = []; let buf = [], size = 0; const flush = () => { if (buf.length) { out(`data/${dir}/${first.length}.json`, json(Object.fromEntries(buf))); first.push(buf[0][0]); buf = []; size = 0; } };
  // مفاتيح الأرقام فقط تُسبق بعلامة كي يحافظ JSON على الترتيب
  for (const k of [...m.keys()].sort()) { const [a, b] = m.get(k), v = pack(a) + (b.length ? ';' + pack(b) : ''); if (size && size + v.length + k.length > SHARD) flush(); buf.push(['_' + k, v]); size += v.length + k.length + 6; } flush(); return first.map(s => s.slice(1)); }
// تفاصيل كل بحث، مقسمة حسب المجلة ثم حسب معرّف البحث
for (const [ji, l] of Map.groupBy(docs, d => d.ji)) { const j = journals[ji], B = new Map(); if (j.n !== l.length) throw new Error('count ' + j.id); for (const d of l) { const k = bucket(d.slug, j.n); if (!B.has(k)) B.set(k, []); B.get(k).push([d.ta, d.te, d.aa, d.ae, d.y, d.v, d.no, d.url === j.site ? '' : d.url, d.doi, d.slug]); }
  fs.mkdirSync(path.join(dist, 'data', 'p', j.id), { recursive: true }); for (const [k, x] of B) out(`data/p/${j.id}/${k}.json`, json(x)); }
const idx = shards(T, 'i'), aut = shards(N, 'a');
out('data/meta.json', json({ updated, v: dataHash.copy().digest('hex').slice(0, 10), chunk: CHUNK, order: ORDER, total: docs.length, journals: journals.map(j => [j.id, j.ar, j.en, j.uni, j.n, j.site]), runs, idx, aut }));
console.log('papers', docs.length, 'journals', journals.length, 'words', T.size, 'in', idx.length, 'files; authors', N.size, 'in', aut.length, 'files');

// 3) الصفحات الثابتة
const urls = ['/'], up = '../../';
const shell = (title, desc, rel, body, extra = '') => `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(base + rel)}"><link rel="stylesheet" href="${up}style.css?v=${VER}"></head><body><header class="band"><nav><a class="brand" href="${up}">${SITE}</a><a href="${up}">بحث</a></nav></header><main class="band">${body}</main><footer class="band rightsline">© 2026 فهرس المجلات العراقية. جميع الحقوق محفوظة، ويُمنع نسخ البيانات أو سحبها. <a href="${up}rights.html">الشروط</a></footer>${extra}</body></html>`;
const write = (rel, html) => { out(rel, html); urls.push('/' + rel.replace(/index\.html$/, '')); }, label = y => y || 'سنة غير مذكورة';
const by = new Map(); docs.forEach(d => { if (!by.has(d.ji)) by.set(d.ji, new Map()); const m = by.get(d.ji); if (!m.has(d.y)) m.set(d.y, []); m.get(d.y).push(d); });
for (const [ji, years] of by) { const j = journals[ji]; fs.mkdirSync(path.join(dist, 'p', j.id), { recursive: true });
  for (const [y, list] of years) { const rel = `p/${j.id}/year-${label(y) === y ? y : 0}.html`;
    write(rel, shell(`${j.ar}، ${label(y)}`, `بحوث ${j.ar}، ${j.uni}، ${label(y)}`, '/' + rel, `<h1>${esc(j.ar)}، ${label(y)}</h1><p><a href="./">كل السنوات</a></p><ol>${list.map(d => `<li><a href="${up}paper.html?p=${j.id}/${d.slug}" dir="auto">${esc(d.ta || d.te)}</a></li>`).join('')}</ol>`)); }
  const ys = [...years.keys()].sort((a, b) => b - a);
  write(`p/${j.id}/index.html`, shell(j.ar, `بحوث ${j.ar}، ${j.uni}`, `/p/${j.id}/`, `${cover(j, up)}<h1>${esc(j.ar)}</h1>${badges(known[ji])}${stars(known[ji])}<p>${esc(j.uni)}. <a href="${esc(j.site)}">${/iasj\./.test(j.site) ? 'صفحة المجلة في IASJ' : 'الموقع الرسمي'}</a>${known[ji].profile.site && /iasj\./.test(j.site) ? ` <a href="${esc(known[ji].profile.site)}">الموقع الرسمي</a>` : ''}</p>${issnHtml(known[ji])}${boxesHtml(known[ji])}${journalHtml(known[ji])}<h2>البحوث المنشورة</h2><p><a href="${up}#j=${j.id}">ابحث داخل هذه المجلة</a></p><ol>${ys.map(y => `<li><a href="year-${y}.html">${label(y)}</a> (${years.get(y).length} بحث)</li>`).join('')}</ol>`)); }
const ix = path.join(dist, 'index.html'), h = fs.readFileSync(ix, 'utf8'), mark = '<div id="journals"></div>'; if (!h.includes(mark)) throw new Error('journals list not found');
const facts0 = new Map(known.map(k => [k.id, k])), unis = Map.groupBy(journals, j => j.uni);
fs.writeFileSync(ix, h.replace(mark, () => `<div id="journals">${[...unis].sort((a, b) => b[1].length - a[1].length).map(([u, l]) => `<details><summary>${esc(u)} (${l.length})</summary><ul>${l.map(j => `<li>${badge(j.ar, j.uni)}<a href="p/${j.id}/">${esc(j.ar)}</a> (${j.n})${badges(facts0.get(j.id))}${boxesHtml(facts0.get(j.id))}</li>`).join('')}</ul></details>`).join('')}</div>`).replace('</head>', () => `<link rel="canonical" href="${base}/"></head>`));
// لا خريطة للموقع، وكل صفحة تطلب من محركات البحث ألا تعرضها (robots): قرار صاحب الموقع في 28/12/2026
out('.nojekyll', ''); console.log('links', urls.length, '| base', base);
