// معلومات المجلات من مصدر واحد: مجلد info/ يقرأه الموقع وينزّله تطبيق «قبول»، والتجارب وقرارات الإدارة من live.json.
// الحساب والتسميات هنا نفسها في التطبيق (lib/community.dart وlib/widgets.dart)، ويتحقق test.mjs من ذلك بملف rules.json المشترك
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const here = import.meta.dirname, DATES = ['submitted', 'first_response', 'reviewed', 'accepted', 'published', 'rejected', 'withdrawn'], DAY = 864e5;
export const FILES = ['profiles', 'durations', 'indexes', 'issn', 'filter', 'statistics'];
export const sha = b => createHash('sha256').update(b).digest('hex');
export const info = Object.fromEntries(FILES.map(f => [f, JSON.parse(fs.readFileSync(path.join(here, 'info', f + '.json')))]));

const between = (a, b) => a == null || b == null ? null : Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);
const mean = v => v.length ? v.reduce((a, b) => a + b) / v.length : null, whole = v => v.length ? Math.round(mean(v)) : null;
/// بحوث موثّقة من الأعداد الرسمية: تاريخ الاستلام، ثم أيام القبول، ثم أيام النشر
export const paperRows = m => (m?.s ?? []).map((s, i) => { const day = n => new Date(Date.parse(s[0] + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10), last = s.length > 2 ? day(s[1] + s[2]) : null;
  return { paper: i + 1, mode: 'exact', status: last && m.o == null ? 'published' : 'accepted', submitted: s[0], accepted: day(s[1]), ...last && { [m.o != null ? 'online' : 'published']: last }, ratings: [null, null, null, null, null] }; });
export function summarize(rows) {
  const data = rows.filter(e => e.excluded !== true);
  const measure = (a, b, spans = []) => { const all = [], people = []; let rough = 0; const add = (e, d) => { all.push(d); if (e.paper == null) people.push(d); };
    for (const e of data) { if (e.mode !== 'exact' || e[a] == null || e[b] == null) continue; if (b === 'accepted' && !['published', 'accepted'].includes(e.status) || b === 'published' && e.status !== 'published') continue; const d = between(e[a], e[b]); if (d >= 0) add(e, d); }
    for (const e of data) { if (e.mode !== 'approximate' || !spans.length || spans.some(k => e[k]?.value == null)) continue; add(e, Math.round(spans.reduce((s, k) => s + e[k].value * { days: 1, weeks: 7, months: 30 }[e[k].unit], 0))); rough++; }
    return { average: whole(all), n: all.length, papers: all.length - people.length, people: whole(people), ...all.length && { min: Math.min(...all), max: Math.max(...all) }, approximate: rough > 0 && rough === all.length }; };
  const means = [], groups = [[], [], [], [], []], fees = [];
  for (const e of data) { const m = mean(e.ratings.filter(x => x != null)); if (m != null) means.push(m); e.ratings.forEach((x, i) => { if (x != null) groups[i].push(x); }); if (e.currency === 'IQD' && e.fee_category === 'iraqi' && e.fee != null) fees.push(e.fee); }
  return { total: data.length, papers: data.filter(e => e.paper != null).length, rating: mean(means), ratings_n: means.length, local_fee_iqd: whole(fees), fees_n: fees.length, criteria: groups.map(g => ({ mean: mean(g), n: g.length })),
    acceptance: measure('submitted', 'accepted', ['acceptance']), publication: measure('accepted', 'published', ['publication']), online: measure('accepted', 'online'), total_duration: measure('submitted', 'published', ['acceptance', 'publication']), total_online: measure('submitted', 'online') };
}

// ---- التسميات كما في التطبيق
const nf = n => String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1,'), dmy = s => s ? s.split('T')[0].split('-').reverse().join('/') : 'غير معروف';
const days = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n % 100 >= 3 && n % 100 <= 10 ? `${n} أيام` : n % 100 >= 11 ? `${n} يوماً` : `${n} يوم`, len = n => n === 0 ? 'اليوم نفسه' : days(n), after = n => n === 2 ? 'يومين' : days(n);
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n} ${n <= 10 ? few : many}`;
const tries = n => count(n, 'تجربة واحدة', 'تجربتان', 'تجارب', 'تجربة'), proven = n => count(n, 'بحث موثّق', 'بحثان موثّقان', 'بحوث موثّقة', 'بحثاً موثّقاً');
export const sampleOf = s => !s.papers ? tries(s.n) : s.papers === s.n ? proven(s.n) : `${s.papers} ${s.papers <= 10 ? 'موثّقة' : 'موثّقاً'} و${tries(s.n - s.papers)}`;
const iqd = n => n === 0 ? 'مجاني' : nf(n) + ' د.ع', amount = f => f.amount === 0 ? 'مجاني' : `${f.amount} ${f.currency === 'IQD' ? 'د.ع' : f.currency}`;
export function feeOf(j) {
  if (j.official?.fees?.length) return [amount(j.official.fees[0]), null];
  const f = j.profile?.fees, x = f?.iqd, text = typeof x === 'number' ? iqd(x) : x === 'مجاناً' ? 'مجاني' : typeof x === 'string' ? x : null;
  if (text == null && j.stats.local_fee_iqd != null) return [iqd(j.stats.local_fee_iqd), tries(j.stats.fees_n)];
  return [text, f?.src === 'DOAJ' ? 'معلن في DOAJ' : 'معلن من المجلة'];
}
/// المربعات الثلاثة التي تظهر دائماً: [العنوان، القيمة أو null، على ماذا تستند]
export function boxes(j) {
  const wait = (label, key) => { let s = j.stats[key]; if (key === 'publication' && s.average == null && j.stats.online.average != null) { s = j.stats.online; label = 'الإتاحة على الموقع'; }
    return s.average == null ? [label, null, null] : [label, len(s.average), sampleOf(s) + (s.approximate ? ' • مدة تقريبية' : '')]; };
  const [fee, source] = feeOf(j); return [wait('كتاب القبول', 'acceptance'), wait('النشر بعد القبول', 'publication'), ['الأجور', fee, fee == null ? null : source]];
}
export const facts = (id, live) => { const seen = live.rows.filter(r => r.journal === id), papers = paperRows(info.durations.journals[id]);
  return { id, seen, papers, dates: info.durations.journals[id], stats: summarize([...seen, ...papers]), official: live.official[id], profile: info.profiles.journals[id] ?? {}, shown: info.filter.journals[id] ?? {}, issn: info.issn[id] ?? [], index: info.indexes.journals[id] }; };

// ---- HTML
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const a = (u, t, k = '') => /^https?:\/\//.test(u ?? '') ? `<a${k} href="${esc(u)}" rel="nofollow">${t}</a>` : t, src = u => /^https?:\/\//.test(u ?? '') ? ` ${a(u, 'المصدر', ' class="src"')}` : '';
const unsure = m => m.q === 1 ? ' <small>غير مؤكد</small>' : '', dl = rows => { const l = rows.filter(Boolean); return l.length ? `<dl>${l.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''; };
const section = (t, body) => body ? `<section><h2>${t}</h2>${body}</section>` : '', more = (t, body) => body ? `<details><summary>${t}</summary>${body}</details>` : '';
export const boxesHtml = j => `<div class="boxes">${boxes(j).map(([k, v, s]) => `<div><span>${k}</span><b${v == null ? ' class="none"' : ''}>${esc(v ?? 'غير معروف')}</b>${v != null && s ? `<small>${esc(s)}</small>` : ''}</div>`).join('')}</div>`;
const on = x => x ? [...x.scopus != null && x.off == null ? [['Scopus', 'sc']] : [], ...x.wos != null ? [['Clarivate', 'cl']] : []] : [];
export const badges = j => { const l = on(j.index); return l.length ? `<span class="idx">${l.map(([t, c]) => `<span class="${c}">${t}</span>`).join('')}</span>` : ''; };
export const stars = j => j.stats.rating == null ? '' : `<span class="rate"><span aria-hidden="true">★</span> ${j.stats.rating.toFixed(1)} من 5 <small>(${tries(j.stats.ratings_n)})</small></span>`;
const CATEGORY = { iraqi: 'باحث عراقي', international: 'خارج العراق', conference: 'مؤتمر' };
function feesHtml(j) { const f = j.profile.fees, o = j.official, l = [];
  for (const x of o?.fees ?? []) l.push([esc(CATEGORY[x.category] ?? x.category), esc(amount(x)) + src(o.fees_source)]);
  if (f?.iqd != null) l.push(['الباحث العراقي', esc(typeof f.iqd === 'number' ? iqd(f.iqd) : f.iqd) + src(f.u) + (f.src === 'DOAJ' ? f.iqd === 'مجاناً' ? '<br><small>من فهرس DOAJ، ولم نجد تأكيداً في موقع المجلة. اسأل المجلة قبل التقديم.</small>' : ' <small>من فهرس DOAJ</small>' : '')]);
  if (f?.foreign) l.push(['من خارج العراق', esc(f.foreign) + (f.iqd == null ? src(f.u) : '')]);
  if (j.stats.local_fee_iqd != null) l.push(['معدل ما دفعه الباحثون العراقيون', `${iqd(j.stats.local_fee_iqd)} <small>(${tries(j.stats.fees_n)})</small>`]);
  return dl(l) + (f?.more ? '<p class="note">تذكر المجلة مبالغ أخرى حسب الحالة، مثل اللقب العلمي أو الصفحات الإضافية. افتح المصدر للتفاصيل.</p>' : '') + (f && f.iqd == null && !f.foreign ? `<p>${a(f.u, 'صفحة الأجور في موقع المجلة')}</p>` : ''); }
function timesHtml(j) { const s = j.stats, y = j.dates?.y ?? [2025, 2026], k = j.dates?.k ?? 0, cut = k ? `لم نحسب ${k === 1 ? 'بحثاً واحداً لأن مدته' : k === 2 ? 'بحثين لأن مدتهما' : `${k} ${k <= 10 ? 'بحوث' : 'بحثاً'} لأن مدتها`} بعيدة عن أغلبية بحوث المجلة. ` : '', iss = (j.dates?.i ?? []).map(esc), from = iss.length > 1 ? 'بحوث هذه الأعداد الرسمية: ' + iss.join('، ') : iss.length ? 'بحوث هذا العدد الرسمي: ' + iss[0] : `بحوث الأعداد الرسمية ${y[0] === y.at(-1) ? 'لسنة ' + y[0] : `بين ${y[0]} و${y.at(-1)}`}`, row = (k, t) => s[k].average == null ? null : [t, `<b>${s[k].average === 0 ? 'في اليوم نفسه' : 'بمعدل ' + after(s[k].average)}</b><br><small>${s[k].n > 1 ? (s[k].min === s[k].max ? 'المدة نفسها في كل البحوث' : `من ${s[k].min === 0 ? 'اليوم نفسه' : after(s[k].min)} إلى ${after(s[k].max)}`) + '، ' : ''}${sampleOf(s[k])}</small>`];
  const t = dl([row('acceptance', 'من الاستلام إلى القبول'), row('online', 'من القبول إلى الإتاحة على الموقع'), row('publication', 'من القبول إلى النشر في العدد'), row('total_online', 'المدة كاملة حتى الإتاحة على الموقع'), row('total_duration', 'المدة كاملة حتى النشر')]); if (!t) return '';
  return t + `<p class="note">${j.dates?.o != null ? 'الإتاحة على الموقع تعني ظهور البحث وحده على الإنترنت، وقد يسبق ذلك صدور عدده. ' : ''}المعدل هو مجموع المدد مقسوماً على عددها، ولكل بحث أو تجربة الوزن نفسه. ${j.dates ? `البحوث الموثّقة تواريخها مطبوعة على ${from}. ${cut}` : ''}لا تلتزم المجلة بهذه المدد.</p>`
    + more(`تواريخ البحوث الموثّقة (${j.papers.length})`, j.papers.length && `<div class="scroll"><table><tr><th>الاستلام<th>القبول<th>${j.dates.o != null ? 'الإتاحة على الموقع' : 'النشر'}</tr>${j.papers.map(p => `<tr><td>${dmy(p.submitted)}<td>${dmy(p.accepted)}<td>${p.published || p.online ? dmy(p.published ?? p.online) : ''}</tr>`).join('')}</table></div>`); }
const STATUS = { ongoing: 'قيد المتابعة', accepted: 'مقبول بانتظار النشر', published: 'منشور', rejected: 'مرفوض', withdrawn: 'مسحوب' }, KIND = { derived: 'مستل', original: 'غير مستل', conference: 'مؤتمر' }, CRITERIA = ['سرعة الاستجابة', 'وضوح الإجراءات', 'جودة التحكيم', 'حسن التعامل', 'الالتزام بالمواعيد'];
const UNIT = { days: days, weeks: n => count(n, 'أسبوع واحد', 'أسبوعان', 'أسابيع', 'أسبوعاً'), months: n => count(n, 'شهر واحد', 'شهران', 'أشهر', 'شهراً') };
function seenHtml(j) { if (!j.seen.length) return ''; const span = x => x?.value == null ? null : '≈ ' + (UNIT[x.unit]?.(x.value) ?? x.value), exact = (e, p, q) => { const d = between(e[p], e[q]); return d == null ? null : len(d); };
  const card = e => { const m = mean(e.ratings.filter(x => x != null)), ex = e.mode === 'exact', ok = ['accepted', 'published'].includes(e.status), acc = !ok ? null : ex ? exact(e, 'submitted', 'accepted') : span(e.acceptance), pub = e.status !== 'published' ? null : ex ? exact(e, 'accepted', 'published') : span(e.publication), re = ex && exact(e, 'submitted', 'first_response'), rv = ex && exact(e, 'submitted', 'reviewed');
    return `<li><p><b>${esc(STATUS[e.status] ?? '')}</b>${e.verification === 'approved' ? ' <small>موثقة</small>' : ''}</p>${dl([ex && ['الإرسال', dmy(e.submitted)], !ex && e.year && ['سنة الإرسال', esc(e.year)], acc && ['مدة القبول', esc(acc)], pub && ['مدة النشر', esc(pub)], ex && ['rejected', 'withdrawn'].includes(e.status) && [e.status === 'rejected' ? 'الرفض بعد' : 'السحب بعد', esc(exact(e, 'submitted', e.status))], re && ['أول رد بعد', esc(re)], rv && ['التحكيم بعد', esc(rv)], e.fee != null && ['الأجر', e.fee === 0 ? 'مجاني' : `${nf(e.fee)} ${esc(e.currency === 'IQD' ? 'د.ع' : e.currency)}`], KIND[e.kind] && ['نوع البحث', KIND[e.kind]], m != null && ['التقييم', `${m.toFixed(1)} من 5`]])}${e.note?.trim() ? `<blockquote dir="auto">${esc(e.note.trim())}</blockquote>` : ''}</li>`; };
  const c = j.stats.criteria.some(x => x.n) ? dl(j.stats.criteria.map((x, i) => x.n ? [CRITERIA[i], `${x.mean.toFixed(1)} من 5`] : null)) : '';
  return c + `<ul class="seen">${[...j.seen].sort((x, y) => x.created < y.created ? 1 : -1).map(card).join('')}</ul><p class="note">تجارب شاركها باحثون في تطبيق «قبول» دون أسمائهم. تُضاف التجارب من التطبيق وتظهر هنا خلال يوم.</p>`; }
export function journalHtml(j) { const p = j.profile, x = j.index, tel = t => `<a href="tel:+964${t.v.replace(/\D/g, '').replace(/^0/, '')}" dir="ltr">${esc(t.v)}</a>`;
  const contact = dl([...(p.tels ?? []).map(t => [esc([t.r ?? 'هاتف المجلة', t.n].filter(Boolean).join('، ')), tel(t) + unsure(t) + src(t.u)]), ...(p.mails ?? []).map(m => ['البريد الإلكتروني', `<a href="mailto:${esc(m.v)}" dir="ltr">${esc(m.v)}</a>` + unsure(m) + src(m.u)])]);
  const submit = dl([p.site && ['التقديم', a(p.submit ?? p.site, p.submit ? 'صفحة تقديم البحث' : 'التقديم عبر موقع المجلة')], p.guide && ['التعليمات', a(p.guide, 'تعليمات المؤلفين')], p.plag && ['نسبة الاستلال المقبولة', `حتى ${esc(p.plag.n)}%` + src(p.plag.u)], p.langs ? ['لغة النشر', esc(p.langs)] : j.shown.langs && ['لغة النشر', esc(j.shown.langs.join('، ')) + ' <small>مستنتجة من عناوين البحوث</small>']]);
  const announced = dl([p.accept && ['مدة القبول المعلنة', esc(p.accept.t) + src(p.accept.u)], p.publish && ['مدة النشر المعلنة', esc(p.publish.t) + src(p.publish.u)], p.weeks && ['من التقديم إلى النشر', UNIT.weeks(p.weeks.n) + ' <small>من فهرس DOAJ</small>' + src(p.weeks.u)], p.perYear && ['عدد الأعداد', p.perYear === 1 ? 'عدد واحد سنوياً' : p.perYear === 2 ? 'عددان سنوياً' : `${p.perYear} ${p.perYear <= 10 ? 'أعداد' : 'عدداً'} سنوياً`], p.issues && ['المنشور فعلاً', Object.entries(p.issues).map(([y, n]) => `${esc(y)}:&nbsp;${esc(n)}`).join(' • ')]]);
  const indexed = x && dl([x.scopus != null && ['سكوباس', (x.off == null ? 'مفهرسة حالياً' : `أوقف سكوباس فهرستها، وآخر تغطية عام ${esc(x.off)}`) + src('https://www.scopus.com/sourceid/' + x.scopus)], x.wos != null && ['كلاريفيت', `مفهرسة في Web of Science، ضمن ${esc(x.wos)}` + src('https://mjl.clarivate.com/search-results')]]) + `<p class="note">تحققنا بتاريخ ${dmy(x.date ?? info.indexes.date)}</p>`;
  const fields = p.fields ?? j.shown.fields, board = p.board ?? [];
  const boardHtml = dl([p.chief && ['رئيس التحرير', esc(p.chief.n) + unsure(p.chief) + src(p.chief.u)]]) + (board.length ? more(`أسماء الهيئة (${board.length})`, `<ul class="names">${board.map(m => `<li><b>${esc(m[0])}</b> ${esc([m[2], m[1], m[3]].filter(Boolean).join('، '))}</li>`).join('')}</ul>${src(p.boardUrl)}`) : p.boardUrl ? `<p>${a(p.boardUrl, 'صفحة هيئة التحرير')}</p>` : '');
  return section('الأجور', feesHtml(j)) + section('مدد القبول والنشر', timesHtml(j) + announced) + section('التقديم', submit) + section('التواصل مع المجلة', contact) + section('الفهرسة', x ? indexed : '') + section('التخصصات', fields?.length ? `<p class="tags">${fields.map(f => `<span>${esc(f)}</span>`).join('')}</p>${p.fields ? '' : '<p class="note">مستنتجة من عناوين البحوث</p>'}` : '') + section('هيئة التحرير', boardHtml) + section(`تجارب الباحثين (${j.seen.length})`, seenHtml(j))
    + `<p class="note">المعلومات المعلنة جُمعت من مواقع المجلات وبوابة IASJ وفهرس DOAJ بتاريخ ${dmy(info.profiles.date)}. قد تتغير، فتأكد من المجلة قبل التقديم أو الدفع.</p>`; }
export const issnHtml = j => j.issn.length ? `<p class="where">ISSN: <span dir="ltr">${j.issn.map(esc).join(' • ')}</span></p>` : '';

/// ما ينزّله التطبيق: كل ملف وبصمته، فلا ينزّل إلا ما تغيّر
export function publish(dist) { const to = path.join(dist, 'info'), files = {}; fs.mkdirSync(to, { recursive: true });
  for (const f of FILES) { const b = fs.readFileSync(path.join(here, 'info', f + '.json')); fs.writeFileSync(path.join(to, f + '.json'), b); files[f] = sha(b); }
  fs.writeFileSync(path.join(to, 'index.json'), JSON.stringify({ format: 1, files })); }
