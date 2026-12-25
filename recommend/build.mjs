// يبني فهرس الترشيح من papers/ والنموذج الثابت.   node recommend/build.mjs <out dir> [index السابق]
// المجلة التي لم تتغير بحوثها تُنسخ من النسخة السابقة كما هي، فلا يُعالج إلا الجديد والمتغير والمحذوف
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
import { tokens, norm, stem } from '../public/norm.js'; import { Model, dot, unit } from './model.mjs'; import { pack, unpack } from './pack.mjs'; import { papers, slugHash } from './slug.mjs';
const here = import.meta.dirname, src = process.env.PAPERS || path.join(here, '..', 'papers'), K = 4, TERMS = +process.env.TERMS || 1200, FORMAT = 1;
export function build(modelFile, prevFile, skip = null) {
  const t0 = Date.now(), M = new Model(modelFile), D = M.dim, m = M.h.pq, { updated, journals } = JSON.parse(fs.readFileSync(path.join(src, 'journals.json')));
  const fields = JSON.parse(fs.readFileSync(path.join(here, 'fields.json'))), fv = fields.map(f => { const v = new Float32Array(D); for (const s of f.seeds) { const x = M.text(s); for (let k = 0; k < D; k++) v[k] += x[k]; } return unit(v); });
  const fieldsKey = createHash('sha256').update(JSON.stringify(fields)).digest('hex').slice(0, 8), old = new Map();
  if (prevFile && fs.existsSync(prevFile)) { const p = unpack(fs.readFileSync(prevFile)), h = p.header; if (h.format === FORMAT && h.model === M.h.version && h.fieldsKey === fieldsKey && h.terms === TERMS) {
    const S = { proto: p.get('proto', Int8Array), hash: p.get('hash', Uint32Array), code: p.get('code', Uint8Array), year: p.get('year', Uint8Array), term: p.get('term', Uint16Array), weight: p.get('weight', Uint8Array) }; let a = 0, b = 0;
    h.journals.forEach((j, i) => { old.set(j.id, { j, proto: S.proto.slice(i * K * D, (i + 1) * K * D), hash: S.hash.slice(a, a + j.n), code: S.code.slice(a * m, (a + j.n) * m), year: S.year.slice(a, a + j.n), term: S.term.slice(b, b + j.t), weight: S.weight.slice(b, b + j.t) }); a += j.n; b += j.t; }); } }
  const stats = { added: 0, removed: 0, changedJournals: 0, newJournals: 0, kept: 0 }; let gi = 0;
  const parts = journals.map(j => {
    const file = fs.readFileSync(path.join(src, j.id + '.json')), rows = JSON.parse(file); let list = [...papers(j, rows)]; if (skip) list = list.filter(() => !skip.has(gi++));
    const key = createHash('sha256').update(list.map(p => p.slug + '|' + p.ta + '|' + p.te + '|' + p.y).join('\n')).digest('hex').slice(0, 12), was = old.get(j.id); if (was?.j.key === key) { stats.kept++; return was; }
    const hash = Uint32Array.from(list, p => slugHash(p.slug)); if (was) { const a = new Set(was.hash), b = new Set(hash); stats.added += [...b].filter(x => !a.has(x)).length; stats.removed += [...a].filter(x => !b.has(x)).length; stats.changedJournals++; } else { stats.added += list.length; stats.newJournals++; }
    return profile(M, fields, fv, j, key, list, hash);
  });
  const cat = (k, T) => { const n = parts.reduce((s, p) => s + p[k].length, 0), o = new T(n); let at = 0; for (const p of parts) { o.set(p[k], at); at += p[k].length; } return o; };
  const total = parts.reduce((s, p) => s + p.j.n, 0), head = { format: FORMAT, model: M.h.version, fieldsKey, terms: TERMS, updated, total, k: K, fields: fields.map(f => ({ id: f.id, ar: f.ar })), glossary: JSON.parse(fs.readFileSync(path.join(here, 'glossary.json'))), journals: parts.map(p => p.j) };
  head.version = createHash('sha256').update(JSON.stringify(head)).digest('hex').slice(0, 10);
  return { file: pack(head, { proto: cat('proto', Int8Array), hash: cat('hash', Uint32Array), code: cat('code', Uint8Array), year: cat('year', Uint8Array), term: cat('term', Uint16Array), weight: cat('weight', Uint8Array) }), head, stats, seconds: (Date.now() - t0) / 1000 };
}
function profile(M, fields, fv, j, key, list, hash) {
  const D = M.dim, m = M.h.pq, n = list.length, words = list.map(p => tokens(p.ta + ' ' + p.te)), Z = words.map(w => M.encode(w)), W = list.map(p => p.y >= 2023 ? 1.5 : p.y >= 2018 ? 1 : .6);
  // محاور المجلة: تجميع كروي لمتجهات بحوثها، والبحوث الحديثة أثقل وزناً
  const ks = Math.min(K, Math.max(1, Math.floor(n / 5))), C = [Z[0] ?? new Float32Array(D)]; while (C.length < ks) { let far = 2, at = 0; for (let i = 0; i < n; i += 1 + (n >> 11)) { const s = Math.max(...C.map(c => dot(c, Z[i]))); if (s < far) { far = s; at = i; } } C.push(Z[at]); }
  let own = new Uint8Array(n), c = C.map(x => Float32Array.from(x)); for (let it = 0; it < 12; it++) { const s = c.map(() => new Float32Array(D)), q = c.map(() => 0); for (let i = 0; i < n; i++) { let b = -2; c.forEach((x, k) => { const v = dot(x, Z[i]); if (v > b) { b = v; own[i] = k; } }); const o = s[own[i]]; q[own[i]]++; for (let k = 0; k < D; k++) o[k] += Z[i][k] * W[i]; } c = s.map((x, k) => q[k] ? unit(x) : c[k]); }
  const size = c.map((_, k) => own.reduce((s, o) => s + (o === k), 0)), order = c.map((_, k) => k).filter(k => size[k]).sort((a, b) => size[b] - size[a]), proto = new Int8Array(K * D); order.forEach((k, r) => { for (let d = 0; d < D; d++) proto[r * D + d] = Math.round(c[k][d] * 127); });
  const code = new Uint8Array(n * m); Z.forEach((z, i) => code.set(M.code(z), i * m)); const year = Uint8Array.from(list, p => p.y ? p.y - 1900 : 0);
  // كلمات المجلة المميزة
  const tf = new Map(); for (const w of words) for (const x of w) { const id = M.V.get(x); if (id !== undefined) tf.set(id, (tf.get(id) ?? 0) + 1); }
  let kw = [...tf].map(([id, f]) => [id, Math.log1p(f) * M.idf[id]]); const len = Math.sqrt(kw.reduce((s, x) => s + x[1] * x[1], 0)) || 1; kw = kw.sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, TERMS); const top = kw[0]?.[1] ?? 1; kw = kw.filter(x => x[1] / top * 255 >= 1).sort((a, b) => a[0] - b[0]);
  const share = new Float32Array(fields.length); for (const z of Z) { let b = -2, at = 0; fv.forEach((v, k) => { const s = dot(v, z); if (s > b) { b = s; at = k; } }); share[at]++; }
  const r3 = x => Math.round(x * 1000) / 1000, ar = list.filter(p => p.ta).length, en = list.filter(p => p.te && !p.ta).length;
  return { j: { id: j.id, key, n, t: kw.length, kw: +(top / len).toPrecision(5), topics: order.map(k => ({ n: size[k], ar: label(M, list.filter((_, i) => own[i] === k)) })), fields: [...share].map((s, k) => [k, r3(s / n)]).filter(x => x[1] >= .05).sort((a, b) => b[1] - a[1]), ar: r3(ar / n), en: r3(en / n) },
    proto, hash, code, year, term: Uint16Array.from(kw, x => x[0]), weight: Uint8Array.from(kw, x => Math.round(x[1] / top * 255)) };
}
// اسم المحور: أكثر العبارات تمييزاً في عناوينه، كما كتبها الباحثون
const WEAK = new Set(tokens('دراسة بحث تحليل تحليلية ميدانية تطبيقية مقارنة أثر تأثير دور العراق العراقية جامعة بغداد باستخدام استخدام بعض خلال مدينة محافظة طلبة لدى ضوء أنموذجا نموذجا بين study effect effects using iraq iraqi analysis some case role between its their university baghdad city province based new patients evaluation different'));
function label(M, list) {
  const arabic = list.filter(p => p.ta).length >= list.length * .4, N = new Map();
  for (const p of list) { const raw = (arabic ? p.ta : p.te).normalize('NFC').replace(/[\u064b-\u065f\u0670\u0640]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), t = raw.map(w => { const s = stem(norm(w)); return s.length > 2 && !/\d/.test(s) && tokens(w).length && !WEAK.has(s) ? s : ''; }), seen = new Set();
    for (let i = 0; i < t.length; i++) for (const l of [1, 2]) { const g = t.slice(i, i + l); if (g.length < l || g.some(x => !x)) continue; const k = g.join(' '); if (seen.has(k)) continue; seen.add(k); let e = N.get(k); if (!e) N.set(k, e = { n: 0, f: new Map(), idf: g.reduce((s, x) => s + (M.idf[M.V.get(x)] ?? 12), 0), l }); e.n++; const f = raw.slice(i, i + l).join(' '); e.f.set(f, (e.f.get(f) ?? 0) + 1); } }
  const out = [], used = new Set(); for (const [k, e] of [...N].filter(x => x[1].n >= Math.max(2, list.length * .01)).sort((a, b) => b[1].n * b[1].idf * (b[1].l > 1 ? 1.6 : 1) - a[1].n * a[1].idf * (a[1].l > 1 ? 1.6 : 1))) { const w = k.split(' '); if (w.some(x => used.has(x))) continue; w.forEach(x => used.add(x)); out.push([...e.f].sort((a, b) => b[1] - a[1])[0][0]); if (out.length === 3) break; }
  return out;
}
if (path.basename(process.argv[1]) === 'build.mjs') { const [out, prev] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const r = build(path.join(here, 'model.bin.gz'), prev); fs.writeFileSync(path.join(out, 'index.bin.gz'), r.file); fs.writeFileSync(path.join(out, 'stats.json'), JSON.stringify(r.stats)); console.log(r.head.version, 'papers', r.head.total, 'journals', r.head.journals.length, 'bytes', r.file.length, r.stats, r.seconds + 's'); }
