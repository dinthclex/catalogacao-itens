// nucleo/servir.mjs: servidor de arquivos simples, só para este computador (127.0.0.1).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { dentro } from './util.mjs';

export const TIPOS = { html: 'text/html', htm: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', map: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', mp4: 'video/mp4', webm: 'video/webm', wasm: 'application/wasm', pdf: 'application/pdf', txt: 'text/plain', md: 'text/plain', xml: 'application/xml', webmanifest: 'application/manifest+json' };
export const tipoDe = (f) => { const t = TIPOS[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream'; return /^text|json|xml/.test(t) ? t + '; charset=utf-8' : t; };
/** só atende quem chamou por 127.0.0.1 ou localhost: um site aberto no navegador não consegue se passar por outro endereço */
export const hostCerto = (req, porta) => req.headers.host === '127.0.0.1:' + porta || req.headers.host === 'localhost:' + porta;

export function servirPasta(pasta, porta = 0) {
  return new Promise((ok, ko) => {
    const s = http.createServer((req, res) => {
      const fim = (c, t) => { res.writeHead(c, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(t); };
      if (!hostCerto(req, s.address().port)) return fim(403, 'endereço recusado'); if (req.method !== 'GET' && req.method !== 'HEAD') return fim(405, 'só leitura');
      let u; try { u = decodeURIComponent(req.url.split(/[?#]/)[0]); } catch { return fim(400, 'endereço inválido'); }
      let f = path.join(pasta, u); if (u.includes('\0') || !dentro(pasta, f)) return fim(403, 'fora da pasta');
      fs.stat(f, (e, st) => { if (!e && st.isDirectory()) { if (!u.endsWith('/')) { res.writeHead(302, { Location: encodeURI(u).replace(/^\/+/, '/') + '/' }); return res.end(); } f = path.join(f, 'index.html'); }
        fs.stat(f, (e2, s2) => { if (e2 || !s2.isFile()) return fim(404, 'não existe'); const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''), h = { 'Content-Type': tipoDe(f), 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' }; let op;
          if (m && +m[1] < s2.size) { const a = +m[1], b = Math.min(m[2] ? +m[2] : s2.size - 1, s2.size - 1); op = { start: a, end: b }; res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${s2.size}`, 'Content-Length': b - a + 1 }); } else res.writeHead(200, { ...h, 'Content-Length': s2.size });
          if (req.method === 'HEAD') return res.end(); fs.createReadStream(f, op).on('error', () => res.destroy()).pipe(res); }); });
      return undefined;
    });
    s.on('error', ko); s.listen(porta, '127.0.0.1', () => { const p = s.address().port; ok({ porta: p, url: 'http://127.0.0.1:' + p + '/', fechar: () => { s.close(); s.closeAllConnections?.(); } }); });
  });
}
