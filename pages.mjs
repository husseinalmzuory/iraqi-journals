// ينتج نسخة النشر في dist: الموقع + فهرس بحث مجزأ + صفحة لكل بحث + خريطة الموقع
// BASE_URL=https://user.github.io/repo node pages.mjs     (PAGES=0 يتخطى صفحات البحوث للتجربة السريعة)
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
import { norm, tokens } from './public/norm.js';
const here = import.meta.dirname, dist = path.join(here, 'dist'), src = path.join(here, 'papers');
const base = (process.env.BASE_URL || 'http://localhost:4173').replace(/\/+$/, ''), CHUNK = 100, SHARD = 120000, SITE = 'فهرس المجلات العراقية';
fs.rmSync(dist, { recursive: true, force: true }); fs.cpSync(path.join(here, 'public'), dist, { recursive: true });
// رقم إصدار من محتوى الملفات: يتغير الرابط عند تغير الملف، فلا يستعمل المتصفح نسخة قديمة محفوظة
const hash = l => l.reduce((h, x) => h.update(x), createHash('sha256')).digest('hex').slice(0, 10), text = f => fs.readFileSync(path.join(here, 'public', f), 'utf8').replace(/\r\n/g, '\n');
const VER = hash(fs.readdirSync(path.join(here, 'public')).filter(f => /\.(js|css|html)$/.test(f)).sort().map(text)), dataHash = createHash('sha256');
const swap = (f, a, b) => { const x = path.join(dist, f), s = fs.readFileSync(x, 'utf8'); if (s.split(a).length !== 2) throw new Error(`${f}: ${a}`); fs.writeFileSync(x, s.replace(a, () => b)); };
swap('app.js', "'./norm.js'", `'./norm.js?v=${VER}'`); swap('index.html', 'src="app.js"', `src="app.js?v=${VER}"`); swap('index.html', 'href="style.css"', `href="style.css?v=${VER}"`);
for (const d of ['d', 'i', 'a']) fs.mkdirSync(path.join(dist, 'data', d), { recursive: true });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const out = (rel, s) => { if (rel.startsWith('data/')) dataHash.update(rel).update(s); fs.writeFileSync(path.join(dist, rel), s); }, json = o => JSON.stringify(o);
const { updated, journals } = JSON.parse(fs.readFileSync(path.join(src, 'journals.json')));

// 1) كل البحوث مرتبة من الأحدث، ورقم البحث هو موقعه في هذا الترتيب
const docs = [];
journals.forEach((j, ji) => { const used = new Set();
  for (const [ta, te, aa, ae, y, v, no, url, doi] of JSON.parse(fs.readFileSync(path.join(src, j.id + '.json')))) {
    const raw = /^j\d/.test(j.id) ? doi.replace(/^10\.\d+\//, '') : url.replace(/^https?:\/\/[^/]+\//, '').replace(/^.*\/article\/view\//, '');
    const s0 = raw.replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 90) || 'x'; let slug = s0; for (let k = 2; used.has(slug); k++) slug = s0 + '-' + k; used.add(slug);
    docs.push({ ji, ta, te, aa, ae, y, v, no, url, doi, slug });
  } });
docs.sort((a, b) => (b.y || 0) - (a.y || 0) || a.ji - b.ji);
const runs = []; for (const d of docs) { const r = runs.at(-1); if (r && r[0] === d.y && r[1] === d.ji) r[2]++; else runs.push([d.y, d.ji, 1]); }
const shown = d => d.ta && d.aa.length || !d.ae.length ? d.aa : d.ae;
for (let i = 0; i < docs.length; i += CHUNK) out(`data/d/${i / CHUNK}.json`, json(docs.slice(i, i + CHUNK).map(d => [d.ta || d.te, shown(d).join(d.aa.length && shown(d) === d.aa ? '، ' : ', '), d.slug])));

// 2) الفهرس: كلمة ← أرقام البحوث (فروق بالأساس 36)، مجزأ إلى ملفات مرتبة أبجدياً
const T = new Map(), N = new Map(), put = (m, k, f, id) => { let e = m.get(k); if (!e) m.set(k, e = [[], []]); if (e[f].at(-1) !== id) e[f].push(id); };
docs.forEach((d, id) => { for (const w of tokens(d.ta + ' ' + d.te)) put(T, w, 0, id); for (const n of [...d.aa, ...d.ae]) { for (const w of tokens(n)) put(T, w, 1, id); const k = norm(n); if (k) put(N, k, 0, id); } });
const pack = a => { let p = 0; return a.map(x => { const s = (x - p).toString(36); p = x; return s; }).join(','); };
function shards(m, dir) { const first = []; let buf = [], size = 0; const flush = () => { if (buf.length) { out(`data/${dir}/${first.length}.json`, json(Object.fromEntries(buf))); first.push(buf[0][0]); buf = []; size = 0; } };
  // مفاتيح الأرقام فقط تُسبق بعلامة كي يحافظ JSON على الترتيب
  for (const k of [...m.keys()].sort()) { const [a, b] = m.get(k), v = pack(a) + (b.length ? ';' + pack(b) : ''); if (size && size + v.length + k.length > SHARD) flush(); buf.push(['_' + k, v]); size += v.length + k.length + 6; } flush(); return first.map(s => s.slice(1)); }
const idx = shards(T, 'i'), aut = shards(N, 'a');
out('data/meta.json', json({ updated, v: dataHash.copy().digest('hex').slice(0, 10), chunk: CHUNK, total: docs.length, journals: journals.map(j => [j.id, j.ar, j.en, j.uni, j.n]), runs, idx, aut }));
console.log('papers', docs.length, 'journals', journals.length, 'words', T.size, 'in', idx.length, 'files; authors', N.size, 'in', aut.length, 'files');

// 3) الصفحات الثابتة
const urls = ['/'], up = '../../';
const shell = (title, desc, rel, body, extra = '') => `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(base + rel)}"><link rel="stylesheet" href="${up}style.css?v=${VER}"></head><body><header class="band"><nav><a class="brand" href="${up}">${SITE}</a><a href="${up}">بحث</a></nav></header><main class="band">${body}</main>${extra}</body></html>`;
const write = (rel, html) => { out(rel, html); urls.push('/' + rel.replace(/index\.html$/, '')); }, row = (k, x) => x ? `<dt>${k}</dt><dd>${x}</dd>` : '', label = y => y || 'سنة غير مذكورة';
const cite = (d, j) => { const ar = !!d.ta, a = shown(d); return `${a.length ? a.join(ar ? '، ' : ', ') + ' ' : ''}(${d.y || (ar ? 'د.ت.' : 'n.d.')}). ${(d.ta || d.te).replace(/\.$/, '')}. ${ar ? j.ar : j.en}${d.v ? (ar ? '، ' : ', ') + d.v : ''}${d.no ? `(${d.no})` : ''}. ${d.doi ? 'https://doi.org/' + d.doi : d.url}`; };
const by = new Map(); docs.forEach(d => { if (!by.has(d.ji)) by.set(d.ji, new Map()); const m = by.get(d.ji); if (!m.has(d.y)) m.set(d.y, []); m.get(d.y).push(d); });
const au = l => l.map(n => `<a href="${up}#${esc(new URLSearchParams({ au: n }))}">${esc(n)}</a>`).join('');
let made = 0;
for (const [ji, years] of by) { const j = journals[ji]; fs.mkdirSync(path.join(dist, 'p', j.id), { recursive: true });
  for (const [y, list] of years) { const rel = `p/${j.id}/year-${label(y) === y ? y : 0}.html`;
    write(rel, shell(`${j.ar}، ${label(y)}`, `بحوث ${j.ar}، ${j.uni}، ${label(y)}`, '/' + rel, `<h1>${esc(j.ar)}، ${label(y)}</h1><p><a href="./">كل السنوات</a></p><ol>${list.map(d => `<li><a href="${d.slug}.html" dir="auto">${esc(d.ta || d.te)}</a></li>`).join('')}</ol>`));
    if (process.env.PAGES !== '0') for (const d of list) { const t = d.ta || d.te, rel = `p/${j.id}/${d.slug}.html`; made++;
      write(rel, shell(t, [shown(d).join('، '), j.ar, j.uni, d.y].filter(Boolean).join('، '), '/' + rel, `<article id="paper"><h1 dir="auto">${esc(t)}</h1>${d.ta && d.te ? `<p class="alt" dir="ltr">${esc(d.te)}</p>` : ''}<div class="acts"><a class="go" href="${esc(d.url)}">${/iasj\.mohesr\.gov\.iq\/journals\/journal\/view/.test(d.url) ? 'اذهب إلى صفحة المجلة في IASJ' : 'اذهب إلى البحث في موقع المجلة'}</a></div>${/iasj\./.test(j.site) && d.url !== j.site ? `<p class="note">إذا لم يعمل الرابط، فافتح <a href="${esc(j.site)}">صفحة المجلة في IASJ</a> وابحث عن العنوان فيها.</p>` : ''}<dl>${row('الباحثون', au(d.aa))}${row(d.aa.length ? 'بالإنجليزية' : 'الباحثون', d.ae.length && `<span dir="ltr">${au(d.ae)}</span>`)}${row('المجلة', `<a href="./">${esc(j.ar)}</a>`)}${row('المؤسسة', esc(j.uni))}${row('السنة', d.y)}${row('المجلد', esc(d.v))}${row('العدد', esc(d.no))}${row('DOI', d.doi && `<bdi>${esc(d.doi)}</bdi>`)}</dl><h3>الاستشهاد بالبحث</h3><p class="cite" id="cite" dir="auto">${esc(cite(d, j))}</p><button class="ghost" id="copy">نسخ الاستشهاد</button><p class="note">صيغة قريبة من APA. راجعها قبل اعتمادها في بحثك.</p></article>`, `<script src="${up}paper.js?v=${VER}"></script>`)); } }
  const ys = [...years.keys()].sort((a, b) => b - a);
  write(`p/${j.id}/index.html`, shell(j.ar, `بحوث ${j.ar}، ${j.uni}`, `/p/${j.id}/`, `<h1>${esc(j.ar)}</h1><p>${esc(j.uni)}. <a href="${esc(j.site)}">${/iasj\./.test(j.site) ? 'صفحة المجلة في IASJ' : 'الموقع الرسمي'}</a></p><p><a href="${up}#j=${j.id}">ابحث داخل هذه المجلة</a></p><ol>${ys.map(y => `<li><a href="year-${y}.html">${label(y)}</a> (${years.get(y).length} بحث)</li>`).join('')}</ol>`)); }
const ix = path.join(dist, 'index.html'), h = fs.readFileSync(ix, 'utf8'), mark = '<div id="journals"></div>'; if (!h.includes(mark)) throw new Error('journals list not found');
const unis = Map.groupBy(journals, j => j.uni);
fs.writeFileSync(ix, h.replace(mark, () => `<div id="journals">${[...unis].sort((a, b) => b[1].length - a[1].length).map(([u, l]) => `<details><summary>${esc(u)} (${l.length})</summary><ul>${l.map(j => `<li><a href="p/${j.id}/">${esc(j.ar)}</a> (${j.n})</li>`).join('')}</ul></details>`).join('')}</div>`).replace('</head>', () => `<link rel="canonical" href="${base}/"></head>`));
const maps = []; for (let i = 0; i < urls.length; i += 40000) { const f = `sitemap-${maps.length + 1}.xml`; out(f, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.slice(i, i + 40000).map(u => `<url><loc>${esc(base + u)}</loc></url>`).join('\n')}</urlset>`); maps.push(f); }
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${maps.map(f => `<sitemap><loc>${base}/${f}</loc></sitemap>`).join('')}</sitemapindex>`);
out('.nojekyll', ''); console.log('paper pages', made, '| links', urls.length, '| base', base);
