// خادم محلي للتجربة: node serve.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.join(import.meta.dirname, process.argv[2] ?? 'dist'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return s.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(fs.existsSync(path.join(root, '404.html')) ? fs.readFileSync(path.join(root, '404.html')) : '');
  s.writeHead(200, { 'Content-Type': (types[path.extname(f)] ?? 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s);
}).listen(+(process.argv[3] ?? 4173), '127.0.0.1', () => console.log('http://localhost:' + (process.argv[3] ?? 4173)));
