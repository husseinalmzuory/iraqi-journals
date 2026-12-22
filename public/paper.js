// صفحة التفاصيل الواحدة: paper.html?p=<المجلة>/<البحث>
import { bucket, mark } from './norm.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const row = (k, x) => x ? `<dt>${k}</dt><dd>${x}</dd>` : '', au = l => l.map(n => `<a href="./#${esc(new URLSearchParams({ au: n }))}">${esc(n)}</a>`).join('');
const show = h => { $('paper').innerHTML = h; $('paper').removeAttribute('aria-busy'); }, home = '<p><a href="./">ابحث في الفهرس</a></p>';
function cite(d, j) { const ar = !!d[0], a = ar && d[2].length || !d[3].length ? d[2] : d[3]; return `${a.length ? a.join(ar ? '، ' : ', ') + ' ' : ''}(${d[4] || (ar ? 'د.ت.' : 'n.d.')}). ${(d[0] || d[1]).replace(/\.$/, '')}. ${ar ? j[1] : j[2]}${d[5] ? (ar ? '، ' : ', ') + d[5] : ''}${d[6] ? `(${d[6]})` : ''}. ${d[8] ? 'https://doi.org/' + d[8] : d[7]}`; }
try {
  const [id, ...rest] = (new URLSearchParams(location.search).get('p') ?? '').split('/'), slug = rest.join('/');
  const M = await fetch('data/meta.json', { cache: 'no-cache' }).then(r => r.json()), j = M.journals.find(x => x[0] === id);
  const B = j && slug ? await fetch(`data/p/${id}/${bucket(slug, j[4])}.json?v=${M.v}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }) : [], d = B.find(x => x[9] === slug);
  if (!d) { document.title = 'البحث غير موجود'; show('<h1>لم نجد هذا البحث</h1><p>قد يكون الرابط ناقصاً أو حُذف البحث من الفهرس.</p>' + home); }
  else {
    const t = d[0] || d[1], site = j[5], url = /^https?:\/\//.test(d[7]) ? d[7] : site, iasj = /^https:\/\/iasj\./.test(site); document.title = t;
    const go = url === site ? 'اذهب إلى صفحة المجلة في IASJ' : /\/journal\/issue\//.test(url) ? 'اذهب إلى العدد في موقع IASJ' : 'اذهب إلى البحث في موقع المجلة';
    show(`<h1 dir="auto">${esc(t)}</h1>${d[0] && d[1] ? `<p class="alt" dir="ltr">${esc(d[1])}</p>` : ''}<div class="acts"><a class="go" href="${esc(url)}">${go}</a></div>${/\/journal\/issue\//.test(url) ? '<p class="note">تفتح صفحة العدد كاملاً. ابحث فيها عن العنوان.</p>' : iasj && url !== site ? `<p class="note">إذا لم يعمل الرابط، فافتح <a href="${esc(site)}">صفحة المجلة في IASJ</a> وابحث عن العنوان فيها.</p>` : ''}<dl>${row('الباحثون', au(d[2]))}${row(d[2].length ? 'بالإنجليزية' : 'الباحثون', d[3].length && `<span dir="ltr">${au(d[3])}</span>`)}${row('المجلة', `${mark(j[1], j[3])}<a href="p/${esc(id)}/">${esc(j[1])}</a>`)}${row('المؤسسة', esc(j[3]))}${row('السنة', d[4])}${row('المجلد', esc(d[5]))}${row('العدد', esc(d[6]))}${row('DOI', d[8] && `<bdi>${esc(d[8])}</bdi>`)}</dl><h3>الاستشهاد بالبحث</h3><p class="cite" id="cite" dir="auto">${esc(cite(d, j))}</p><button class="ghost" id="copy">نسخ الاستشهاد</button><p class="note">صيغة قريبة من APA. راجعها قبل اعتمادها في بحثك.</p>`);
    $('copy').onclick = async e => { try { await navigator.clipboard.writeText($('cite').textContent); e.target.textContent = 'تم النسخ'; } catch { getSelection().selectAllChildren($('cite')); e.target.textContent = 'النص محدد، انسخه يدوياً'; } };
  }
} catch (e) { console.error(e); show('<h1>تعذّر تحميل البحث</h1><p>تحقق من الاتصال ثم أعد تحميل الصفحة.</p>' + home); }
