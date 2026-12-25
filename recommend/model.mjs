// نموذج دلالي خفيف ثنائي اللغة: متجه العنوان = مجموع متجهات كلماته ومقاطعها. مطابق لـ lib/recommend.dart في التطبيق
import fs from 'node:fs'; import { tokens } from '../public/norm.js'; import { unpack } from './pack.mjs';
export const hash = s => { let x = 7; for (const c of s) x = (Math.imul(x, 31) + c.codePointAt(0)) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2654435) >>> 0; return (x ^ x >>> 13) >>> 0; };
export class Model {
  constructor(file) {
    const { header, get } = unpack(fs.readFileSync(file)); this.h = header; this.dim = header.dim; this.buckets = header.buckets;
    this.words = new TextDecoder().decode(get('vocab', Uint8Array)).split('\n'); this.V = new Map(this.words.map((w, i) => [w, i]));
    this.e = get('e4', Uint8Array); this.scale = get('scale', Float32Array); this.idf = get('idf', Float32Array); this.pq = get('pq', Float32Array); this.cache = new Map();
  }
  row(i, out, w = 1) { const d = this.dim, s = this.scale[i] * w; for (let k = 0, p = i * d / 2; k < d; k += 2, p++) { const b = this.e[p]; out[k] += ((b & 15) - 8) * s; out[k + 1] += ((b >> 4) - 8) * s; } }
  word(w) { let v = this.cache.get(w); if (!v) { v = new Float32Array(this.dim); const n = this.words.length, id = this.V.get(w), z = [...'<' + w + '>']; if (id !== undefined) this.row(id, v);
    for (const k of [3, 4, 5]) for (let i = 0; i + k <= z.length; i++) this.row(n + hash(z.slice(i, i + k).join('')) % this.buckets, v); this.cache.set(w, v); } return v; }
  encode(words) { const v = new Float32Array(this.dim); for (const w of new Set(words)) { const x = this.word(w); for (let k = 0; k < v.length; k++) v[k] += x[k]; } return unit(v); }
  text(s) { return this.encode(tokens(s)); }
  code(v) { const m = this.h.pq, d = this.dim / m, out = new Uint8Array(m); for (let a = 0; a < m; a++) { let best = Infinity; for (let c = 0; c < 256; c++) { let s = 0; for (let k = 0; k < d; k++) { const x = v[a * d + k] - this.pq[(a * 256 + c) * d + k]; s += x * x; } if (s < best) { best = s; out[a] = c; } } } return out; }
}
export const dot = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += a[k] * b[k]; return s; };
export const unit = v => { const n = Math.sqrt(dot(v, v)) || 1; for (let k = 0; k < v.length; k++) v[k] /= n; return v; };
