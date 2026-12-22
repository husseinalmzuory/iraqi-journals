// يفحص عينة روابط لكل مجلة وموقع، ويحفظ المعطل منها في links.json:  node linkcheck.mjs
import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, cdir = path.join(here, 'data', 'crossref'), cat = JSON.parse(fs.readFileSync(path.join(here, 'catalog.json')));
const by = new Map(cat.flatMap(j => j.issn.map(i => [i, j.id]))), G = new Map();
for (const f of fs.readdirSync(cdir).filter(f => f.endsWith('.json'))) for (const w of JSON.parse(fs.readFileSync(path.join(cdir, f)))) {
  const id = (w.ISSN ?? []).map(i => by.get(i)).find(Boolean), u = w.resource?.primary?.URL; let h; try { h = new URL(u).host; } catch { continue; } if (!id) continue; const k = id + '|' + h; if (!G.has(k)) G.set(k, []); G.get(k).push(u); }
const file = path.join(here, 'links.json'), R = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, t0 = Date.now(), hosts = new Map();
const probe = async u => { try { const r = await fetch(u, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; iraqi-journals-linkcheck/0.1)' } }); r.body?.cancel(); return r.status; } catch (e) { return e.cause?.code || e.name; } };
// طلب واحد في كل مرة لكل موقع
for (const [k, l] of G) if (!R[k]) { const h = k.split('|')[1]; if (/^(www\.)?iasj\.net$/.test(h)) { R[k] = { n: l.length, s: ['old-iasj'], v: 'dead' }; continue; } if (!hosts.has(h)) hosts.set(h, []); hosts.get(h).push([k, l]); }
const q = [...hosts.values()]; await Promise.all(Array.from({ length: 16 }, async () => { while (q.length) for (const [k, l] of q.shift()) { if (Date.now() - t0 > 60000) return;
  const s = []; for (const f of l.length < 5 ? l.map((_, i) => i / l.length) : [.08, .3, .5, .7, .92]) { const x = await probe(l[Math.floor(f * l.length)].replace('iasj.rdd.edu.iq', 'iasj.mohesr.gov.iq')); s.push(x); if (s.length === 2 && s.every(x => /ENOTFOUND|ECONNREFUSED|Timeout/.test(x))) break; await new Promise(r => setTimeout(r, 200)); }
  const gone = s.filter(x => x === 404 || x === 410 || /ENOTFOUND|ECONNREFUSED/.test(x)).length, ok = s.filter(x => x === 200).length;
  R[k] = { n: l.length, s, v: gone > s.length / 2 ? 'dead' : ok > s.length / 2 ? 'ok' : gone ? 'mixed' : 'unknown' }; fs.writeFileSync(file, JSON.stringify(R, null, 0)); } }));
fs.writeFileSync(file, '{\n' + Object.entries(R).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
const c = {}; for (const v of Object.values(R)) { (c[v.v] ??= [0, 0])[0]++; c[v.v][1] += v.n; } console.log('groups', G.size, 'checked', Object.keys(R).length, JSON.stringify(c));
