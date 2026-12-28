// الأعداد الجديدة التي أصدرتها المجلات، لصفحة «الأعداد الجديدة» وإشعار السابعة مساءً في تطبيق «قبول».
// يستدعيه update.mjs بعد حفظ البحوث في papers/ وقبل إيداعها: يقارنها بآخر نسخة مودعة، ويكتب الأعداد في papers/news.json
// العدد الجديد هو ما يفوق أحدث عدد كنا نعرفه للمجلة. البحوث المضافة إلى عدد صدر سابقاً أو إلى أعداد قديمة ليست عدداً جديداً
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const here = import.meta.dirname, KEEP = 400, SHOWN = 30; // يُحفظ تاريخ الصدور سنة لترتيب البحوث، وتعرض الصفحة آخر شهر
export const baghdad = (t = Date.now()) => new Date(t + 3 * 36e5).toISOString().slice(0, 10);
const num = x => { const m = String(x ?? '').trim().match(/^\d+/); return m ? +m[0] : null; };
export const order = (a, b) => a.y - b.y || (a.v != null && b.v != null ? a.v - b.v : 0) || a.n - b.n;
// الأعداد المرقّمة وحدها: ما لا رقم له بحوث نُشرت قبل عددها، أو ملحق، أو عدد خاص
export function issues(rows, today) { const max = +today.slice(0, 4) + (today.slice(5, 7) === '12' ? 1 : 0), m = new Map();
  for (const r of rows) { const n = num(r[6]); if (n == null || !(r[4] <= max) || /خاص|ملحق|مؤتمر|special|suppl|conf/i.test(r[5] + ' ' + r[6])) continue; const k = [r[4], r[5], r[6]].join('|'); if (!m.has(k)) m.set(k, { y: r[4], vol: r[5], no: r[6], v: num(r[5]), n, papers: [] }); m.get(k).papers.push(r); }
  return [...m.values()].sort(order); }
export function fresh(before, after, today) { const old = issues(before, today).at(-1); if (!old) return []; // أول جلب لمجلة ليس إصداراً
  const oldest = +today.slice(0, 4) - (today.slice(5, 7) <= '03' ? 1 : 0), l = issues(after, today).filter(i => order(i, old) > 0 && i.y >= oldest);
  return l.length > 3 ? l.slice(-1) : l; }
export const same = (a, b) => a.id === b.id && a.y === b.y && a.vol === b.vol && a.no === b.no;
export function merge(news, found, today) { const from = baghdad(Date.parse(today) - KEEP * 864e5); return [...news.filter(x => x.date >= from), ...found.filter(f => !news.some(x => same(x, f)))]; }
// ما ينزّله التطبيق: كل عدد مع بحوثه الموجودة وقت البناء
export function page(news, load, names, today = baghdad()) { const from = baghdad(Date.parse(today) - SHOWN * 864e5); return { format: 1, issues: news.filter(x => x.date >= from).toReversed().flatMap(x => { const papers = load(x.id).filter(r => r[4] === x.y && r[5] === x.vol && r[6] === x.no); return papers.length ? [{ ...x, ar: names.get(x.id), papers: papers.map(r => [r[0] || r[1], (r[0] && r[2].length || !r[3].length ? r[2] : r[3]).join(r[0] && r[2].length || !r[3].length ? '، ' : ', '), r[7]]) }] : []; }) }; }
// ترتيب البحوث من الأحدث: الأعداد التي عرفنا يوم صدورها أولاً، ثم سنة النشر، ثم موقع العدد بين أعداد مجلته في سنته (آخر عدد لكل مجلة قبل ما سبقه)
// كل مجموعة عدد واحد متصل، فيستطيع التطبيق خلط بحوثه وحدها. ما لا عدد له يأتي آخر سنته
export function newestFirst(docs, news, ids) { const G = new Map(), Y = new Map(), out = new Map(news.map((x, i) => [[x.id, x.y, x.vol, x.no].join('|'), i + 1]));
  for (const d of docs) { const k = [ids[d.ji], d.y, d.v, d.no].join('|'); let g = G.get(k); if (!g) { G.set(k, g = { ji: d.ji, y: d.y || 0, v: num(d.v), n: num(d.no), out: out.get(k) ?? 0, part: 0, docs: [] }); const j = d.ji + '|' + d.y; if (!Y.has(j)) Y.set(j, []); Y.get(j).push(g); } g.docs.push(d); }
  for (const l of Y.values()) { const s = l.filter(g => g.n != null).sort(order); s.forEach((g, i) => { g.part = (i + 1) / s.length; }); }
  return [...G.values()].sort((a, b) => b.out - a.out || b.y - a.y || b.part - a.part || a.ji - b.ji).map(g => g.docs); }
const file = path.join(here, 'papers/news.json'), git = (...a) => execFileSync('git', a, { cwd: here, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'ignore'] });
export function compare(a, b, today) { const files = git('diff', '--name-only', ...(b ? [a, b] : [a]), '--', 'papers').split('\n').filter(f => /^papers\/(?!journals\.|news\.)[\w-]+\.json$/.test(f)), found = [];
  for (const f of files) { let old; try { old = JSON.parse(git('show', `${a}:${f}`)); } catch { continue; } const now = JSON.parse(b ? git('show', `${b}:${f}`) : fs.readFileSync(path.join(here, f)));
    for (const i of fresh(old, now, today)) found.push({ date: today, id: path.basename(f, '.json'), y: i.y, vol: i.vol, no: i.no }); }
  return found; }
export function record() { const today = baghdad(), old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [], found = compare('HEAD', null, today), all = merge(old, found, today); fs.writeFileSync(file, JSON.stringify(all, null, 0).replaceAll('},{', '},\n{') + '\n'); console.log('new issues', found.length, 'kept', all.length); }
