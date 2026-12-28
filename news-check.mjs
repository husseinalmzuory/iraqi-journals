// اختبار اكتشاف الأعداد الجديدة وموعد إشعارها: يعمل ضمن test.mjs
import assert from 'node:assert'; import { fresh, merge, page, newestFirst, baghdad } from './news.mjs'; import { pending, words, plan, key } from './notify.mjs';
const p = (y, v, n, u = `${y}/${v}/${n}/x`) => ['بحث', '', ['باحث'], [], y, v, n, u, ''], T = '2026-12-28', got = (a, b, t = T) => fresh(a, b, t).map(i => [i.y, i.vol, i.no].join('/')), old = [p(2026, '38', '3'), p(2025, '37', '4')];
assert.deepEqual(got(old, [...old, p(2026, '38', '4')]), ['2026/38/4']);
assert.deepEqual(got(old, [...old, p(2026, '38', '3', 'b')]), []); // بحث في عدد صدر سابقاً
assert.deepEqual(got(old, [...old, p(2024, '36', '1'), p(2026, '38', '2')]), []); // أعداد قديمة وصلت متأخرة
assert.deepEqual(got(old, [...old, p(2026, '', ''), p(2026, '38', 'عدد خاص 9'), p(2026, '38', '9 (Special Issue)')]), []);
assert.deepEqual(got([], [p(2026, '1', '1')]), []); // أول جلب للمجلة
assert.deepEqual(got(old, [...old, p(2062, '38', '4')]), []); // سنة مطبوعة خطأ
assert.deepEqual(got([p(2026, '1', '66')], [p(2026, '1', '66'), p(2026, '2', '67')]), ['2026/2/67']);
assert.deepEqual(got(old, [...old, p(2026, '38', '4')], '2027-01-05'), ['2026/38/4']); assert.deepEqual(got(old, [...old, p(2026, '38', '4')], '2027-05-05'), []);
const a = { date: T, id: 'a', y: 2026, vol: '1', no: '2' }, b = { ...a, id: 'b' }, was = { ...a, date: '2026-12-26', id: 'c' }, N = new Map([['a', 'مجلة أ'], ['b', 'مجلة ب'], ['c', 'مجلة ج'], ['d', 'مجلة د']]);
assert.equal(merge([a], [{ ...a }, b], T).length, 2);
assert.equal(page([a, b], () => [p(2026, '1', '2'), p(2026, '1', '1')], N, T).issues[0].papers.length, 1);
assert.deepEqual(pending([was, a], {}, T), [a]); assert.deepEqual(pending([was, a], { date: '2026-12-27', issues: [key(a)] }, T), [was]); // ما فات إعلانه لا يضيع، وما أُعلن لا يعاد
assert.equal(words([a], N).body, 'أصدرت مجلة أ عدداً جديداً: المجلد 1، العدد 2 (2026).'); assert.equal(words(['a', 'b', 'c', 'd'].map(id => ({ ...a, id })), N).body, 'أصدرت 4 مجلات أعداداً جديدة: مجلة أ، مجلة ب، مجلة ج، وغيرها.');
const at = h => Date.parse(`${T}T${h}:00Z`); assert.equal(baghdad(at('21:30')), '2026-12-29');
assert.deepEqual(plan(at('13:00'), {}, 1), { go: 'wait', wait: 3 * 3600 }); assert.deepEqual(plan(at('17:00'), {}, 1), { go: 'wait', wait: 0 }); // تأخر المهمة لا يلغي الإشعار
assert.equal(plan(at('13:00'), {}, 0).go, 'no'); assert.equal(plan(at('17:00'), { date: T }, 1).go, 'no'); assert.equal(plan(at('07:30'), {}, 1).go, 'no'); assert.equal(plan(at('20:10'), {}, 1).go, 'no');
assert.equal(page([was], () => [p(2026, '1', '2')], N, '2027-03-01').issues.length, 0);
const d = (ji, y, v, no) => ({ ji, y, v, no }), seen = l => newestFirst(l, [{ id: 'b', y: 2026, vol: '3', no: '2' }, { id: 'a', y: 2025, vol: '1', no: '4' }], ['a', 'b']).map(g => `${g[0].ji}/${g[0].y}/${g[0].no}x${g.length}`);
// آخر ما صدر أولاً ولو كانت سنته أقدم، ثم آخر عدد في السنة، ثم ما لا عدد له، ثم ما لا سنة له
assert.deepEqual(seen([d(0, 0, '', ''), d(0, 2026, '2', '1'), d(1, 2026, '3', '2'), d(0, 2026, '', ''), d(0, 2026, '2', '2'), d(0, 2025, '1', '4'), d(1, 2026, '3', '2'), d(1, 2026, '3', '10')]), ['0/2025/4x1', '1/2026/2x2', '0/2026/2x1', '1/2026/10x1', '0/2026/1x1', '0/2026/x1', '0/0/x1']);
console.log('news ok');
