// يكمل مجلة ناقصة من Crossref: node crossref.mjs <id> <ISSN>
import fs from 'node:fs'; import path from 'node:path';
const [id, issn] = process.argv.slice(2), out = []; let cur = '*';
for (;;) {
  let r; for (let k = 0; k < 4; k++) { r = await fetch(`https://api.crossref.org/journals/${issn}/works?rows=500&cursor=${encodeURIComponent(cur)}&select=DOI,title,original-title,author,issued,volume,issue,resource`, { signal: AbortSignal.timeout(60000) }); if (r.ok) break; await new Promise(s => setTimeout(s, 3000 * (k + 1))); }
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const m = (await r.json()).message; out.push(...m.items); console.log(out.length, 'of', m['total-results']);
  if (!m.items.length || out.length >= m['total-results']) break; cur = m['next-cursor'];
}
fs.writeFileSync(path.join(import.meta.dirname, 'data', 'raw', id, 'crossref.json'), JSON.stringify(out));
