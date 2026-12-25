// A tiny local web server. Run: npm start, then open http://localhost:8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), port = process.env.PORT || 8080;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
createServer(async (q, s) => { const path = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^([/\\]|\.\.)+/, ''); try { const f = await readFile(join(root, path || 'index.html')); s.writeHead(200, { 'content-type': types[extname(path || 'index.html')] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(f); } catch { s.writeHead(404); s.end('not found'); } }).listen(port, () => console.log(`http://localhost:${port}`));
