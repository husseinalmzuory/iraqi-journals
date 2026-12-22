'use strict';
const CONTACT = ''; // ضع هنا بريد طلبات التصحيح والحذف ليظهر في صفحة "عن الفهرس"
const $ = id => document.getElementById(id), PAGE = 25, AR = /[\u0600-\u06ff]/;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = n => n.toLocaleString('en-US');
// توحيد أشكال الحروف: أإآ←ا، ة←ه، ى←ي، وحذف التشكيل
const CH = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ة': 'ه', 'ى': 'ي', 'ی': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ک': 'ك', 'گ': 'ك' };
const normCh = c => /[\u064b-\u065f\u0670\u0640]/.test(c) ? '' : CH[c] ?? c;
const norm = s => s.normalize('NFC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱةىیئؤکگ]/g, c => CH[c]).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const terms = q => norm(q).split(' ').filter(Boolean).map(t => /^(?:ال|وال|بال)/.test(t) && t.length > 5 ? t.replace(/^(?:وال|بال|ال)/, '') : t);
const byId = Object.fromEntries(JOURNALS.map(j => [j.id, j])), P = [], byKey = new Map();
let loaded = 0, failed = 0, shown = PAGE, hits = [];

window.addJournal = (id, rows) => { for (const r of rows) {
  const [ta, te, aa, ae, y, v, n, url, doi] = r, names = [...aa, ...ae];
  const p = { j: byId[id], ta, te, aa, ae, y, v, n, url, doi, key: id + '/' + url.replace(/^https?:\/\/[^/]+\//, '').replace(/^.*\/article\/view\//, ''), nt: ' ' + norm(ta + ' ' + te), na: ' ' + names.map(norm).join(' | ') };
  P.push(p); byKey.set(p.key, p); } };
for (const j of JOURNALS) { const s = document.createElement('script'); s.src = 'data/' + j.id + '.js';
  const done = () => { loaded++; if (loaded < JOURNALS.length) $('stats').textContent = `جارٍ تحميل الفهرس… ${loaded} من ${JOURNALS.length} مجلة`; else ready(); };
  s.onload = done; s.onerror = () => { failed++; done(); }; document.head.append(s); }

const state = () => new URLSearchParams(location.hash.slice(1));
const link = o => '#' + new URLSearchParams(Object.entries(o).filter(([, v]) => v)).toString();
function set(o) { const s = Object.fromEntries(state()); delete s.id; delete s.about; location.hash = link({ ...s, ...o }).slice(1); }
const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
function fillJournals(u) { $('j').innerHTML = opt('', 'كل المجلات') + JOURNALS.filter(j => !u || j.uni === u).map(j => opt(j.id, `${j.ar} (${num(j.n)})`)).join(''); }

function ready() {
  $('stats').textContent = `${num(P.length)} بحث من ${JOURNALS.length - failed} مجلة` + (failed ? `. تعذّر تحميل ${failed} مجلة، أعد تحميل الصفحة.` : '');
  $('u').innerHTML = opt('', 'كل الجامعات') + [...new Set(JOURNALS.map(j => j.uni))].map(u => opt(u, u)).join('');
  const ys = [...new Set(P.map(p => p.y).filter(Boolean))].sort((a, b) => b - a);
  for (const i of ['from', 'to']) $(i).innerHTML = opt('', 'الكل') + ys.map(y => opt(y, y)).join('');
  $('journals').innerHTML = JOURNALS.map(j => `<li><a href="${esc(link({ j: j.id }))}">${esc(j.ar)}</a><p class="where">${esc(j.uni)}، ${num(j.n)} بحث. <a href="${esc(j.site)}" target="_blank" rel="noopener">الموقع الرسمي</a></p></li>`).join('');
  $('updated').textContent = 'آخر تحديث للبيانات: ' + UPDATED;
  if (CONTACT) { const a = $('contact').querySelector('a'); a.href = 'mailto:' + CONTACT; a.textContent = CONTACT; $('contact').hidden = false; }
  if (innerWidth < 600) $('filters').open = false;
  addEventListener('hashchange', () => { shown = PAGE; route(); }); route();
}

function search(s) {
  const T = terms(s.get('q') ?? ''), u = s.get('u'), j = s.get('j'), f = +s.get('from'), t = +s.get('to'), au = s.get('au') && norm(s.get('au')), out = [];
  for (const p of P) {
    if (u && p.j.uni !== u || j && p.j.id !== j || f && !(p.y >= f) || t && !(p.y && p.y <= t)) continue;
    if (au && !(p.na + ' | ').includes(' ' + au + ' | ')) continue;
    let sc = 0, ok = true;
    for (const w of T) { const a = p.nt.indexOf(w), b = p.na.indexOf(w); if (a < 0 && b < 0) { ok = false; break; }
      sc += Math.max(a < 0 ? 0 : /^ (ال)?$/.test(p.nt.slice(Math.max(0, a - 3), a).match(/ (ال)?$/)?.[0] ?? '') ? 3 : 1, b < 0 ? 0 : p.na[b - 1] === ' ' ? 3 : 1); }
    if (ok) out.push([sc, p]);
  }
  const o = s.get('s'), Y = p => p.y || (o === 'old' ? 9999 : 0);
  return out.sort((a, b) => o === 'old' ? Y(a[1]) - Y(b[1]) : o === 'new' || !T.length ? Y(b[1]) - Y(a[1]) : b[0] - a[0] || Y(b[1]) - Y(a[1])).map(x => x[1]);
}
// تظليل الكلمات المطابقة مع الحفاظ على النص الأصلي
function hi(text, T) {
  if (!T.length) return esc(text);
  let n = ''; const map = []; [...text].forEach((c, i) => { for (const x of normCh(c.toLowerCase())) { n += x; map.push(i); } });
  const src = [...text], on = new Set();
  for (const w of T) for (let i = n.indexOf(w); i >= 0; i = n.indexOf(w, i + w.length)) for (let k = i; k < i + w.length; k++) on.add(map[k]);
  let h = '', m = false; src.forEach((c, i) => { if (on.has(i) !== m) { h += m ? '</mark>' : '<mark>'; m = !m; } h += esc(c); }); return h + (m ? '</mark>' : '');
}
const names = p => p.ta && p.aa.length || !p.ae.length ? p.aa : p.ae;
const where = p => [p.j.ar, p.j.uni, p.y || 'السنة غير مذكورة'].join('، ');

function route() {
  const s = state(), id = s.get('id'), about = location.hash === '#about';
  $('list').hidden = !!id || about; $('paper').hidden = !id; $('aboutbox').hidden = !about;
  document.title = 'فهرس المجلات العراقية';
  if (about) return $('aboutbox').scrollIntoView();
  if (id) return paper(byKey.get(id));
  fillJournals(s.get('u')); $('q').value = s.get('q') ?? ''; for (const k of ['u', 'j', 'from', 'to', 's']) $(k).value = s.get(k) ?? '';
  const au = s.get('au'); $('chips').innerHTML = au ? `<button id="clearau">الباحث: ${esc(au)} (إزالة)</button>` : ''; if (au) $('clearau').onclick = () => set({ au: '' });
  hits = search(s); draw(terms(s.get('q') ?? ''));
}
function draw(T) {
  $('count').textContent = hits.length ? `عدد النتائج: ${num(hits.length)}` : 'لا توجد نتائج. جرّب كلمات أقل أو أزل بعض عوامل التصفية.';
  $('results').innerHTML = hits.slice(0, shown).map(p => { const t = p.ta || p.te, a = names(p);
    return `<li dir="${p.ta ? 'rtl' : 'ltr'}"><h3><a href="${esc(link({ id: p.key }))}">${hi(t, T)}</a></h3><p class="by"><bdi>${a.length ? hi(a.join(AR.test(a[0]) ? '، ' : ', '), T) : 'الباحث غير مذكور'}</bdi></p><p class="where"><bdi>${esc(where(p))}</bdi></p></li>`; }).join('');
  $('more').hidden = hits.length <= shown;
}
function cite(p) {
  const ar = !!p.ta, a = names(p), t = p.ta || p.te, d = p.doi ? 'https://doi.org/' + p.doi : p.url, y = p.y || (ar ? 'د.ت.' : 'n.d.');
  return `${a.length ? a.join(ar ? '، ' : ', ') + ' ' : ''}(${y}). ${t.replace(/\.$/, '')}. ${ar ? p.j.ar : p.j.en}${p.v ? (ar ? '، ' : ', ') + p.v : ''}${p.n ? `(${p.n})` : ''}. ${d}`;
}
function paper(p) {
  const box = $('paper'); if (!p) { box.innerHTML = '<h2>لم نجد هذا البحث</h2><p><a href="#">العودة إلى البحث</a></p>'; return; }
  const t = p.ta || p.te, alt = p.ta && p.te, au = l => l.map(n => `<a href="${esc(link({ au: n }))}">${esc(n)}</a>`).join('');
  document.title = t; const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  box.innerHTML = `<button class="ghost" id="back">رجوع</button><h2 dir="auto">${esc(t)}</h2>${alt ? `<p class="alt" dir="ltr">${esc(p.te)}</p>` : ''}
  <div class="acts"><a class="go" href="${esc(p.url)}" target="_blank" rel="noopener">اذهب إلى البحث في موقع المجلة</a></div>
  <dl>${row('الباحثون', au(p.aa))}${row(p.aa.length ? 'بالإنجليزية' : 'الباحثون', p.ae.length ? `<span dir="ltr">${au(p.ae)}</span>` : '')}${row('المجلة', `<a href="${esc(link({ j: p.j.id }))}">${esc(p.j.ar)}</a>`)}${row('الجامعة', esc(p.j.uni))}${row('السنة', p.y)}${row('المجلد', esc(p.v))}${row('العدد', esc(p.n))}${row('DOI', p.doi && `<bdi>${esc(p.doi)}</bdi>`)}</dl>
  <h3>الاستشهاد بالبحث</h3><p class="cite" id="cite" dir="auto">${esc(cite(p))}</p><button class="ghost" id="copy">نسخ الاستشهاد</button><p class="note">صيغة قريبة من APA. راجعها قبل اعتمادها في بحثك.</p>`;
  $('back').onclick = () => history.length > 1 ? history.back() : location.hash = '';
  $('copy').onclick = async e => { try { await navigator.clipboard.writeText(cite(p)); e.target.textContent = 'تم النسخ'; } catch { getSelection().selectAllChildren($('cite')); e.target.textContent = 'النص محدد، انسخه يدوياً'; } };
  box.scrollIntoView();
}
$('form').onsubmit = e => { e.preventDefault(); set({ q: $('q').value.trim(), au: '' }); $('q').blur(); };
for (const k of ['j', 'from', 'to', 's']) $(k).onchange = e => set({ [k]: e.target.value });
$('u').onchange = e => set({ u: e.target.value, j: '' });
$('more').onclick = () => { shown += PAGE; draw(terms(state().get('q') ?? '')); };
