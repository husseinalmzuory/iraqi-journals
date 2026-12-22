import { norm, normCh, tokens, mark } from './norm.js';
const CONTACT = 'men88women@gmail.com'; // بريد طلبات التصحيح والحذف، يظهر في صفحة "عن الفهرس"
const $ = id => document.getElementById(id), PAGE = 25, AR = /[\u0600-\u06ff]/;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = n => n.toLocaleString('en-US');
const state = () => new URLSearchParams(location.hash.slice(1));
const link = o => '#' + new URLSearchParams(Object.entries(o).filter(([, v]) => v)).toString();
const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
let M, J, Y, hits = [], shown = PAGE, run = 0;

const cache = new Map();
function get(f) { if (!cache.has(f)) cache.set(f, fetch('data/' + f + '.json?v=' + M.v).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }).catch(e => { cache.delete(f); throw e; })); return cache.get(f); }
const unpack = s => { if (!s) return []; let p = 0; return s.split(',').map(x => p += parseInt(x, 36)); };
// آخر ملف تبدأ كلماته قبل k أو عندها
const at = (list, k) => { let lo = 0, hi = list.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (list[m] <= k) lo = m; else hi = m - 1; } return lo; };

// نتائج كلمة واحدة: رقم البحث ← درجة الصلة. الكلمات من 3 أحرف فأكثر تطابق بداية الكلمة أيضاً
async function word(w) {
  const a = at(M.idx, w); let b = w.length > 2 ? at(M.idx, w + '\uffff') : a; if (b - a > 7) b = a;
  const parts = await Promise.all(Array.from({ length: b - a + 1 }, (_, i) => get('i/' + (a + i)))), S = new Map();
  for (const p of parts) for (const key in p) { const k = key.slice(1), full = k === w; if (!full && !(w.length > 2 && k.startsWith(w))) continue;
    const [t, u] = p[key].split(';'); for (const l of [t, u]) for (const id of unpack(l)) { const sc = full ? 4 : 2; if ((S.get(id) ?? 0) < sc) S.set(id, sc); } }
  return S;
}
async function search(s) {
  const T = [...new Set(tokens(s.get('q') ?? ''))], au = s.get('au') && norm(s.get('au')), sets = await Promise.all([...T.map(word), ...(au ? [get('a/' + at(M.aut, au)).then(p => new Map(unpack(p['_' + au]?.split(';')[0]).map(i => [i, 0])))] : [])]);
  const u = s.get('u'), j = s.get('j'), f = +s.get('from'), t = +s.get('to'), o = s.get('s');
  const okJ = M.journals.map(x => (!u || x[3] === u) && (!j || x[0] === j)), ok = i => okJ[J[i]] && (!f || Y[i] >= f) && (!t || Y[i] && Y[i] <= t);
  let ids = [];
  if (sets.length) { sets.sort((a, b) => a.size - b.size); const sc = new Map(); for (const [id, v] of sets[0]) { let sum = v, all = true; for (let k = 1; k < sets.length; k++) { const x = sets[k].get(id); if (x === undefined) { all = false; break; } sum += x; } if (all && ok(id)) sc.set(id, sum); }
    ids = [...sc.keys()].sort(o ? (a, b) => a - b : (a, b) => sc.get(b) - sc.get(a) || a - b); }
  else if (!(s.get('q') ?? '').trim()) for (let i = 0; i < M.total; i++) if (ok(i)) ids.push(i);
  if (o === 'old') { ids.reverse(); const k = ids.findIndex(i => Y[i]); if (k > 0) ids = [...ids.slice(k), ...ids.slice(0, k)]; }
  return ids;
}
// تظليل بداية الكلمات المطابقة مع الحفاظ على النص الأصلي
function hi(text, T) {
  if (!T.length) return esc(text);
  let n = ''; const map = [], src = [...text], on = new Set(); src.forEach((c, i) => { for (const x of normCh(c.toLowerCase())) { n += x; map.push(i); } });
  for (const w of T) for (const m of n.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])(?:وال|بال|كال|فال|لل|ال)?(${w})${w.length > 2 ? '' : '(?![\\p{L}\\p{N}])'}`, 'gu'))) for (let k = m.index + m[0].length - w.length; k < m.index + m[0].length; k++) on.add(map[k]);
  let h = '', mk = false; src.forEach((c, i) => { if (on.has(i) !== mk) { h += mk ? '</mark>' : '<mark>'; mk = !mk; } h += esc(c); }); return h + (mk ? '</mark>' : '');
}
async function draw(me) {
  const T = tokens(state().get('q') ?? ''), ids = hits.slice(0, shown), rows = await Promise.all(ids.map(async i => (await get('d/' + Math.floor(i / M.chunk)))[i % M.chunk])); if (me !== run) return;
  $('count').textContent = hits.length ? `عدد النتائج: ${num(hits.length)}` : 'لا توجد نتائج. جرّب كلمات أقل أو أزل بعض عوامل التصفية.';
  $('results').innerHTML = rows.map(([t, a, slug], k) => { const j = M.journals[J[ids[k]]];
    return `<li dir="${AR.test(t) ? 'rtl' : 'ltr'}">${mark(j[1], j[3])}<div><h3><a href="paper.html?p=${esc(j[0])}/${esc(slug)}">${hi(t, T)}</a></h3><p class="by"><bdi>${a ? hi(a, T) : 'الباحث غير مذكور'}</bdi></p><p class="where"><bdi>${esc([j[1], j[3], Y[ids[k]] || 'السنة غير مذكورة'].join('، '))}</bdi></p></div></li>`; }).join('');
  $('more').hidden = hits.length <= shown; $('list').removeAttribute('aria-busy');
}
function fillJournals(u) { const by = Map.groupBy ? Map.groupBy(M.journals.filter(j => !u || j[3] === u), j => j[3]) : new Map([['المجلات', M.journals.filter(j => !u || j[3] === u)]]);
  $('j').innerHTML = opt('', 'كل المجلات') + [...by].map(([n, l]) => `<optgroup label="${esc(n)}">${l.map(j => opt(j[0], `${j[1]} (${num(j[4])})`)).join('')}</optgroup>`).join(''); }
const fail = () => { $('count').textContent = 'تعذّر تحميل النتائج. تحقق من الاتصال ثم أعد المحاولة.'; $('results').innerHTML = ''; $('more').hidden = true; $('list').removeAttribute('aria-busy'); };
async function route() {
  const s = state(), about = location.hash === '#about', id = s.get('id'), me = ++run;
  // روابط النسخة الأولى
  if (id) { const [j, ...k] = id.split('/'); if (M.journals.some(x => x[0] === j)) location.replace(`paper.html?p=${j}/${k.join('/').replace(/[^\w]+/g, '-').toLowerCase()}`); return; }
  $('list').hidden = about; $('aboutbox').hidden = !about; if (about) return $('aboutbox').scrollIntoView();
  fillJournals(s.get('u')); $('q').value = s.get('q') ?? ''; for (const k of ['u', 'j', 'from', 'to', 's']) $(k).value = s.get(k) ?? '';
  const au = s.get('au'); $('chips').innerHTML = au ? `<button id="clearau">الباحث: ${esc(au)} (إزالة)</button>` : ''; if (au) $('clearau').onclick = () => set({ au: '' });
  $('list').setAttribute('aria-busy', 'true'); $('count').textContent = 'جارٍ البحث…';
  try { const r = await search(s); if (me !== run) return; hits = r; await draw(me); } catch (e) { console.error(e); if (me === run) fail(); }
}
function set(o) { const s = Object.fromEntries(state()); delete s.about; const h = link({ ...s, ...o }); if (h.slice(1) === location.hash.slice(1)) { shown = PAGE; route(); } else location.hash = h.slice(1); }

$('form').onsubmit = e => { e.preventDefault(); if (M) set({ q: $('q').value.trim(), au: '' }); $('q').blur(); };
for (const k of ['j', 'from', 'to', 's']) $(k).onchange = e => set({ [k]: e.target.value });
$('u').onchange = e => set({ u: e.target.value, j: '' });
$('more').onclick = () => { shown += PAGE; draw(run).catch(fail); };
if (innerWidth < 600) $('filters').open = false;
if (CONTACT) { const a = $('contact').querySelector('a'); a.href = 'mailto:' + CONTACT; a.textContent = CONTACT; $('contact').hidden = false; }
try {
  M = await fetch('data/meta.json', { cache: 'no-cache' }).then(r => r.json()); J = new Uint16Array(M.total); Y = new Uint16Array(M.total);
  let i = 0; for (const [y, j, n] of M.runs) { J.fill(j, i, i + n); Y.fill(y, i, i + n); i += n; }
  $('stats').textContent = `${num(M.total)} بحث من ${num(M.journals.length)} مجلة`; $('updated').textContent = 'آخر تحديث للبيانات: ' + M.updated;
  $('u').innerHTML = opt('', 'كل المؤسسات') + [...new Set(M.journals.map(j => j[3]))].sort((a, b) => a.localeCompare(b, 'ar')).map(u => opt(u, u)).join('');
  const ys = [...new Set(M.runs.map(r => r[0]))].filter(Boolean).sort((a, b) => b - a); for (const k of ['from', 'to']) $(k).innerHTML = opt('', 'الكل') + ys.map(y => opt(y, y)).join('');
  addEventListener('hashchange', () => { shown = PAGE; route(); }); route();
} catch (e) { console.error(e); $('stats').textContent = 'تعذّر تحميل الفهرس. أعد تحميل الصفحة.'; }
