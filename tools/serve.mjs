// node tools/serve.mjs [port]   — a local server for the whole disk, no install.
//
// Serves the repo the way GitHub Pages will (static files, correct types),
// regenerates hub/disk.json on every request for it, so a new folder shows up
// on reload, and sends no-store so you never debug a cached copy.

import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT, writeDisk } from './disk.mjs';

const port = Number(process.argv[2]) || 8000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.mod': 'application/octet-stream' };

http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (p === '/hub/disk.json') writeDisk({ skip: (why) => console.log(`left off the disk: ${why}`) });
  let f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (existsSync(f) && statSync(f).isDirectory()) {
    if (!p.endsWith('/')) { res.writeHead(301, { location: p + '/' }); return res.end(); }
    f = path.join(f, 'index.html');
  }
  if (!existsSync(f)) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('404 ' + p); }
  // Safari only plays a video from a server that can send part of a file
  const part = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''), size = statSync(f).size;
  if (part && +part[1] < size) {
    const start = +part[1], end = part[2] ? Math.min(+part[2], size - 1) : size - 1;
    res.writeHead(206, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1, 'accept-ranges': 'bytes', 'cache-control': 'no-store' });
    return createReadStream(f, { start, end }).pipe(res);
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(f).pipe(res);
}).listen(port, () => console.log(`SHAREZ on http://localhost:${port}/`));
