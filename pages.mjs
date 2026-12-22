// ينتج نسخة النشر في dist: الموقع + صفحة لكل بحث + sitemap     BASE_URL=https://user.github.io/repo node pages.mjs
import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, pub = path.join(here, 'public'), dist = path.join(here, 'dist');
const base = (process.env.BASE_URL || 'http://localhost:4173').replace(/\/+$/, '');
fs.rmSync(dist, { recursive: true, force: true }); fs.cpSync(pub, dist, { recursive: true });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const load = f => fs.readFileSync(path.join(pub, 'data', f), 'utf8');
const JOURNALS = JSON.parse(load('journals.js').match(/JOURNALS=(\[.*?\]);window/s)[1]);
const rowsOf = id => JSON.parse(load(id + '.js').match(/^addJournal\("[^"]+",(.*)\);$/s)[1]);
const urls = [base + '/'], SITE = 'فهرس المجلات العراقية';
const shell = (title, desc, url, body, ld = '') => `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;700&amp;display=swap"><link rel="stylesheet" href="${base}/style.css">${ld}</head><body><header class="band"><nav><a class="brand" href="${base}/">${SITE}</a><a href="${base}/">بحث</a></nav></header><main class="band">${body}</main></body></html>`;
const write = (rel, html) => { fs.writeFileSync(path.join(dist, rel), html); urls.push(base + '/' + rel.replace(/index\.html$/, '')); };
let n = 0;
for (const j of JOURNALS) {
  fs.mkdirSync(path.join(dist, 'p', j.id), { recursive: true });
  const years = new Map(), used = new Set();
  for (const [ta, te, aa, ae, y, v, no, url, doi] of rowsOf(j.id)) {
    const key = url.replace(/^https?:\/\/[^/]+\//, '').replace(/^.*\/article\/view\//, ''), slug = key.replace(/[^\w]+/g, '-').toLowerCase();
    if (used.has(slug)) throw new Error('duplicate page name ' + j.id + '/' + slug); used.add(slug);
    const t = ta || te, au = aa.length ? aa : ae, rel = `p/${j.id}/${slug}.html`, row = (k, x) => x ? `<dt>${k}</dt><dd>${x}</dd>` : '';
    if (!years.has(y)) years.set(y, []); years.get(y).push([t, slug]);
    const ld = { '@context': 'https://schema.org', '@type': 'ScholarlyArticle', headline: t, author: au.map(name => ({ '@type': 'Person', name })), isPartOf: { '@type': 'Periodical', name: j.ar, alternateName: j.en }, url, ...(ta && te && { alternativeHeadline: te }), ...(y && { datePublished: String(y) }), ...(doi && { sameAs: 'https://doi.org/' + doi }) };
    write(rel, shell(t, [au.join('، '), j.ar, j.uni, y].filter(Boolean).join('، '), base + '/' + rel,
      `<article id="paper"><h1 dir="auto">${esc(t)}</h1>${ta && te ? `<p class="alt" dir="ltr">${esc(te)}</p>` : ''}<div class="acts"><a class="go" href="${esc(url)}">اذهب إلى البحث في موقع المجلة</a></div><dl>${row('الباحثون', esc(aa.join('، ')))}${row(aa.length ? 'بالإنجليزية' : 'الباحثون', ae.length && `<bdi>${esc(ae.join(', '))}</bdi>`)}${row('المجلة', `<a href="${base}/p/${j.id}/">${esc(j.ar)}</a>`)}${row('الجامعة', esc(j.uni))}${row('السنة', y)}${row('المجلد', esc(v))}${row('العدد', esc(no))}${row('DOI', doi && `<bdi>${esc(doi)}</bdi>`)}</dl><p><a href="${esc(base + '/#' + new URLSearchParams({ id: j.id + '/' + key }))}">الاستشهاد بالبحث وبحوث أخرى للباحثين</a></p></article>`,
      `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`)); n++;
  }
  const label = y => y || 'سنة غير مذكورة', ys = [...years.keys()].sort((a, b) => b - a);
  for (const y of ys) write(`p/${j.id}/year-${y}.html`, shell(`${j.ar}، ${label(y)}`, `بحوث ${j.ar}، ${label(y)}`, `${base}/p/${j.id}/year-${y}.html`, `<h1>${esc(j.ar)}، ${label(y)}</h1><p><a href="./">كل السنوات</a></p><ol>${years.get(y).map(([t, s]) => `<li><a href="${s}.html" dir="auto">${esc(t)}</a></li>`).join('')}</ol>`));
  write(`p/${j.id}/index.html`, shell(j.ar, `بحوث ${j.ar}، ${j.uni}`, `${base}/p/${j.id}/`, `<h1>${esc(j.ar)}</h1><p>${esc(j.uni)}. <a href="${esc(j.site)}">الموقع الرسمي</a></p><ol>${ys.map(y => `<li><a href="year-${y}.html">${label(y)}</a> (${years.get(y).length} بحث)</li>`).join('')}</ol>`));
}
if (urls.length > 50000) throw new Error('sitemap over 50,000 links: split it');
// روابط ثابتة في الصفحة الرئيسية كي تصل محركات البحث إلى صفحات المجلات
const idx = path.join(dist, 'index.html'), h = fs.readFileSync(idx, 'utf8'), mark = '<ul id="journals"></ul>'; if (!h.includes(mark)) throw new Error('journals list not found');
fs.writeFileSync(idx, h.replace(mark, () => `<ul id="journals">${JOURNALS.map(j => `<li><a href="p/${j.id}/">${esc(j.ar)}</a></li>`).join('')}</ul>`).replace('</head>', () => `<link rel="canonical" href="${base}/"></head>`));
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${esc(u)}</loc></url>`).join('\n')}</urlset>`);
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
console.log('paper pages', n, '| all links', urls.length, '| base', base);
