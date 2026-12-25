// صيغة ملفات الترشيح: "QBR1" ثم طول الترويسة ثم ترويسة JSON ثم الأقسام الثنائية. الملف كله مضغوط gzip
import { gzipSync, gunzipSync } from 'node:zlib';
export function pack(header, sections) {
  let at = 0; const map = {}, bufs = Object.entries(sections).map(([k, a]) => { const b = Buffer.from(a.buffer ?? a, a.byteOffset ?? 0, a.byteLength ?? a.length), pad = (8 - b.length % 8) % 8; map[k] = [at, b.length]; at += b.length + pad; return [b, Buffer.alloc(pad)]; }).flat();
  let h = Buffer.from(JSON.stringify({ ...header, sections: map })); const top = Buffer.alloc(8); h = Buffer.concat([h, Buffer.alloc((8 - h.length % 8) % 8, ' ')]);
  top.write('QBR1', 'latin1'); top.writeUInt32LE(h.length, 4);
  return gzipSync(Buffer.concat([top, h, ...bufs]), { level: 9 });
}
export function unpack(gz) {
  const b = gunzipSync(gz); if (b.toString('latin1', 0, 4) !== 'QBR1') throw new Error('ملف ترشيح غير صالح');
  const n = b.readUInt32LE(4), header = JSON.parse(b.toString('utf8', 8, 8 + n)), base = 8 + n;
  return { header, get: (k, T) => { const [at, len] = header.sections[k], c = Buffer.from(b.subarray(base + at, base + at + len)); return new T(c.buffer.slice(c.byteOffset, c.byteOffset + len)); } };
}
