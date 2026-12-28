// إشعار الأعداد الجديدة لمستخدمي تطبيق «قبول»: مرة واحدة يومياً في السابعة مساءً بتوقيت بغداد، ولا يُرسل شيء إن لم يصدر عدد جديد.
// node notify.mjs plan sent.json     يقرر: يكتب go=wait أو go=no وعدد الثواني حتى السابعة
// node notify.mjs send sent.json     يرسل ما لم يُعلن من قبل، ثم يكتب في sent.json ما أُعلن وتاريخ الإرسال.   TOKEN=... من Google
// node notify.mjs try <رمز هاتف>     يرسل آخر الأعداد إلى هاتف واحد للتجربة، ولا يغيّر شيئاً
import fs from 'node:fs'; import path from 'node:path'; import { baghdad } from './news.mjs';
const here = import.meta.dirname, PROJECT = 'qabool-c95a1', TOPIC = 'new-issues', HOUR = 16, LAST = 20; // بالتوقيت العالمي: 7 مساءً و11 ليلاً في بغداد
export const key = x => [x.id, x.y, x.vol, x.no].join('|');
export function pending(news, sent, today) { const said = new Set(sent.issues ?? []), from = sent.date ? baghdad(Date.parse(today) - 3 * 864e5) : today; return news.filter(x => x.date >= from && x.date <= today && !said.has(key(x))); }
const issue = x => [x.vol && `المجلد ${x.vol}`, `العدد ${x.no}`].filter(Boolean).join('، ') + ` (${x.y})`;
export function words(list, names) { const js = [...new Set(list.map(x => x.id))], n = js.length, name = id => names.get(id), title = 'الأعداد الجديدة اليوم';
  if (n === 1) return { title: 'عدد جديد', body: list.length === 1 ? `أصدرت ${name(js[0])} عدداً جديداً: ${issue(list[0])}.` : `أصدرت ${name(js[0])} أعداداً جديدة.` };
  if (n === 2) return { title, body: `أصدرت مجلتان أعداداً جديدة: ${name(js[0])}، و${name(js[1])}.` };
  return { title, body: `أصدرت ${n} ${n % 100 >= 3 && n % 100 <= 10 ? 'مجلات' : 'مجلة'} أعداداً جديدة: ${js.slice(0, 3).map(name).join('، ')}${n > 3 ? '، وغيرها' : ''}.` }; }
export function plan(now, sent, todo) { const d = new Date(now), h = d.getUTCHours(), at = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), HOUR), wait = Math.max(0, Math.ceil((at - now) / 1000));
  // المهمة لا تنتظر أكثر من خمس ساعات: التي تبدأ قبل ذلك تترك الأمر لما بعدها
  return { go: sent.date === baghdad(now) || h >= LAST || wait > 5 * 3600 || !todo ? 'no' : 'wait', wait }; }
export const letter = (to, { title, body }, date) => ({ message: { ...to, notification: { title, body }, data: { open: 'issues', date }, android: { priority: 'HIGH', ttl: '14400s', collapse_key: TOPIC, notification: { channel_id: TOPIC, tag: TOPIC, color: '#007D69' } } } });
const rd = (f, none) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : none;
async function post(m) { const r = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, { method: 'POST', headers: { authorization: 'Bearer ' + process.env.TOKEN, 'content-type': 'application/json', 'x-goog-user-project': PROJECT }, body: JSON.stringify(m), signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`FCM ${r.status} ${(await r.text()).slice(0, 400)}`); }
if (import.meta.filename === process.argv[1]) {
  const [, , what, arg] = process.argv, news = rd(path.join(here, 'papers/news.json'), []), names = new Map(rd(path.join(here, 'papers/journals.json')).journals.map(j => [j.id, j.ar])), today = baghdad();
  if (what === 'try') { const date = news.at(-1).date, w = words(news.filter(x => x.date === date), names); await post(letter({ token: arg }, w, date)); console.log('sent to one phone:', w.body); }
  else { const sent = rd(arg, {}), todo = pending(news, sent, today);
    if (what === 'plan') { const p = plan(Date.now(), sent, todo.length); console.log(p, 'issues', todo.length); if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `go=${p.go}\nwait=${p.wait}\ntoday=${today}\n`); }
    else if (what === 'send') { if (sent.date === today || !todo.length) console.log('nothing to send'); else { const w = words(todo, names); await post(letter({ topic: TOPIC }, w, today)); console.log('sent:', w.body); fs.writeFileSync(arg, JSON.stringify({ date: today, issues: [...(sent.issues ?? []), ...todo.map(key)].slice(-400) })); } }
    else throw new Error('plan | send | try'); }
}
