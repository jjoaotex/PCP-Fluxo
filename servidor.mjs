// Servidor só deste computador: abre a demonstração em http://localhost:8799
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), 'demo'), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(raiz, p === '/' ? 'index.html' : p);
  if (!f.startsWith(raiz + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); }).listen(8799, '127.0.0.1', () => console.log('Demonstração em http://localhost:8799 (feche esta janela para parar)'));
srv.on('error', e => { console.log(e.code === 'EADDRINUSE' ? 'A demonstração já está aberta em http://localhost:8799' : e.message); });
