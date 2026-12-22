// قراءة صفحات IASJ ببطء: العناوين والباحثون فقط
export const B = 'https://iasj.mohesr.gov.iq/journals';
const GAP = 450, sleep = ms => new Promise(r => setTimeout(r, ms)); let next = 0, fails = 0;
export class Stop extends Error {}
const jar = async l => (await fetch(B + '/language/' + l, { redirect: 'manual', signal: AbortSignal.timeout(30000) })).headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
let en, ar; export const open = async () => { en = await jar('en'); ar = await jar('ar'); };
async function get(u, c, tries = 5) { for (let k = 0; k < tries; k++) { if (fails > 25) throw new Stop('too many failures'); const w = Math.max(0, next - Date.now()); next = Math.max(next, Date.now()) + GAP; await sleep(w);
  let s = 0; try { const r = await fetch(u, { headers: { cookie: c }, signal: AbortSignal.timeout(30000) }), t = await r.text(); s = r.status; if (s === 200) { fails = 0; return t; } } catch {}
  if (s === 404) return ''; if (s === 403) { fails = 99; throw new Stop('403'); } fails++; if (k < tries - 1) await sleep(4000 * 2 ** k); } throw new Error('failed ' + u); }
const T = s => (s ?? '').replace(/<[^>]*>/g, ' ').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const items = h => h.split('article-title mb-2').slice(1).map(x => [x.match(/data-article-id="(\d+)"/)?.[1], T(x.match(/article-toggle"[^>]*>([\s\S]*?)<\/a>/)?.[1]), T(x.match(/article-authors[^>]*>([\s\S]*?)<\/div>/)?.[1])]);
const field = (h, l) => T(h.match(new RegExp('<strong>' + l + ':<\\/strong>([\\s\\S]*?)<\\/p>'))?.[1]);
export const issueIds = async site => [...new Set([...(await get(site, en)).matchAll(/journal\/issue\/(\d+)/g)].map(x => x[1]))];
export async function issue(id) { const [e, a] = await Promise.all([get(`${B}/journal/issue/${id}`, en), get(`${B}/journal/issue/${id}`, ar)]), A = new Map(items(a).map(x => [x[0], x]));
  return { id, v: field(e, 'Volume'), n: field(e, 'Issue'), y: field(e, 'Publication Year'), a: items(e).map(([k, t, au]) => [k, t, au, A.get(k)?.[1] ?? '', A.get(k)?.[2] ?? '']) }; }
