// nucleo/painel.mjs: o servidor local da página e do programa.
// Ele grava arquivos no computador, então só atende este computador (127.0.0.1), com uma chave sorteada a cada abertura, e exige um cabeçalho
// próprio nos pedidos: outro site aberto no navegador não consegue mandar comandos para cá.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fork, spawn } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import '../comum/opcoes.js';
import { AQUI, PERFIS, lerPerfil, listarPerfis } from './compor.mjs';
import { hostCerto, servirPasta, tipoDe } from './servir.mjs';
import { existe } from './util.mjs';

const C = globalThis.COMPOR, PUBLICAS = /^(pagina|programa|comum)\/[\w./-]+$/;
export function abrirNoSistema(alvo) {
  const [c, a] = process.platform === 'win32' ? (/^https?:/.test(alvo) ? ['rundll32', ['url.dll,FileProtocolHandler', alvo]] : ['explorer.exe', [alvo]]) : process.platform === 'darwin' ? ['open', [alvo]] : ['xdg-open', [alvo]];
  return new Promise((ok) => { const p = spawn(c, a, { stdio: 'ignore', detached: true }); p.on('error', () => ok(false)); p.on('spawn', () => { p.unref(); ok(true); }); });
}
/** perfil → configuração completa, com a pasta do projeto por extenso */
function completa(cru) { const c = C.juntar(cru); c.projeto = path.resolve(AQUI, c.projeto); return c; }
function pastas(d) {
  if (!d && process.platform === 'win32') return { pasta: '', acima: null, itens: 'CDEFGHIJKLMNOPQRSTUVWXYZAB'.split('').map((l) => l + ':\\').filter((x) => fs.existsSync(x)).map((x) => ({ nome: x, caminho: x })) };
  const a = path.resolve(d || os.homedir()), itens = fs.readdirSync(a, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('$')).map((e) => ({ nome: e.name, caminho: path.join(a, e.name) })).sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR', { numeric: true }));
  const pai = path.dirname(a); return { pasta: a, acima: pai !== a ? pai : process.platform === 'win32' ? '' : null, temPagina: existe(path.join(a, 'index.html')), itens };
}

export function painel({ aoFicarSo } = {}) {
  const chave = randomBytes(24).toString('hex'); let filho = null, ultima = null, previa = null, vivos = 0, relogio = null, porta = 0;
  const certa = (x) => { const a = Buffer.from(String(x || '')), b = Buffer.from(chave); return a.length === b.length && timingSafeEqual(a, b); };
  const corpo = (req) => new Promise((ok, ko) => { let t = ''; req.setEncoding('utf8'); req.on('data', (d) => { t += d; if (t.length > 2e6) { ko(new Error('pedido grande demais')); req.destroy(); } }); req.on('end', () => { try { ok(t ? JSON.parse(t) : {}); } catch { ko(new Error('pedido inválido')); } }); req.on('error', ko); });
  function trabalho(tipo, cfg, ouvir) {
    if (filho) throw new Error('Já há uma composição em andamento.');
    filho = fork(path.join(import.meta.dirname, 'trabalho.mjs'), [], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'] }); let err = '', fim = false; filho.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
    filho.on('message', (m) => { if (m.t === 'fim' || m.t === 'erro') fim = true; ouvir(m); });
    filho.on('exit', () => { const c = filho?.cancelado; filho = null; if (!fim) ouvir({ t: 'erro', v: c ? 'Cancelado.' : 'A composição parou sem terminar. ' + err.split('\n').slice(0, 3).join(' ') }); });
    filho.send({ tipo, cfg });
  }
  const api = {
    async estado() { return { ocupado: !!filho, sistema: process.platform, aqui: AQUI, node: process.versions.node, perfis: listarPerfis(), previa: previa?.url || null }; },
    async perfil(b) { return completa(lerPerfil(b.id)); },
    async salvar(b) {
      const id = String(b.id || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (!id) throw new Error('Dê um nome ao perfil.');
      const f = path.join(PERFIS, id + '.json'); if (existe(f) && !b.trocar) return { existe: true, id };
      const c = C.juntar(b.cfg), pad = C.padroes(), r = { nome: String(b.id), descricao: String(b.descricao || '') }; r.projeto = path.relative(AQUI, c.projeto).split(path.sep).join('/') || '.'; if (path.isAbsolute(r.projeto) || r.projeto.split('/').filter((x) => x === '..').length > 4) r.projeto = c.projeto;
      C.OPCOES.forEach((o) => { if (o.id !== 'projeto' && JSON.stringify(c[o.id]) !== JSON.stringify(pad[o.id])) r[o.id] = c[o.id]; }); if (c.listas.length) r.listas = c.listas; if (c.ajustes.length) r.ajustes = c.ajustes;
      fs.writeFileSync(f, JSON.stringify(r, null, 2) + '\n'); return { id };
    },
    async pastas(b) { return pastas(b.pasta); },
    async cancelar() { if (filho) { filho.cancelado = true; filho.kill(); } return {}; },
    async abrir(b) {
      if (!ultima) throw new Error('Ainda não há resultado para abrir.');
      if (b.oque === 'previa') { if (previa?.pasta !== ultima) { previa?.fechar(); previa = Object.assign(await servirPasta(ultima), { pasta: ultima }); } return { url: previa.url }; }
      return { abriu: await abrirNoSistema(b.oque === 'arquivo' ? path.join(ultima, 'index.html') : ultima), caminho: ultima };
    }
  };
  const s = http.createServer(async (req, res) => {
    const texto = (c, t) => { res.writeHead(c, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(t); }, json = (c, o) => { res.writeHead(c, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
    try {
      if (!hostCerto(req, porta)) return texto(403, 'endereço recusado');
      const u = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'GET' && certa(u.searchParams.get('chave'))) { res.writeHead(302, { 'Set-Cookie': `compor${porta}=${chave}; HttpOnly; SameSite=Strict; Path=/`, Location: u.pathname, 'Referrer-Policy': 'no-referrer' }); return res.end(); }
      if (!certa(new RegExp('(?:^|; )compor' + porta + '=([0-9a-f]+)').exec(req.headers.cookie || '')?.[1])) return texto(403, 'Abra pela página ou pelo programa: este endereço precisa da chave.');
      if (u.pathname.startsWith('/api/')) {
        if (req.headers['x-compor'] !== '1') return texto(403, 'pedido recusado');
        const nome = u.pathname.slice(5);
        if (nome === 'vivo') { vivos++; clearTimeout(relogio); res.writeHead(200, { 'Content-Type': 'text/plain' }); res.write('.'); const t = setInterval(() => res.write('.'), 20000); req.on('close', () => { clearInterval(t); if (--vivos === 0 && aoFicarSo) relogio = setTimeout(() => { if (!filho) aoFicarSo(); }, 5000); }); return undefined; }
        if (req.method !== 'POST') return texto(405, 'use POST'); const b = await corpo(req);
        if (nome === 'compor' || nome === 'analisar') {
          const cfg = completa(b.cfg || {}); let aberto = true; res.on('close', () => { aberto = false; });
          trabalho(nome, cfg, (m) => { if (m.t === 'fim' && nome === 'compor') ultima = m.v.saida; if (!aberto) return; res.write(JSON.stringify(m) + '\n'); if (m.t === 'fim' || m.t === 'erro') res.end(); }); res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' }); res.flushHeaders(); return undefined;
        }
        if (!Object.hasOwn(api, nome)) return json(404, { erro: 'não existe' }); return json(200, await api[nome](b));
      }
      let p = decodeURIComponent(u.pathname).slice(1) || 'pagina/'; if (p === 'pagina' || p === 'programa') { res.writeHead(302, { Location: '/' + p + '/' }); return res.end(); } if (u.pathname === '/') { res.writeHead(302, { Location: '/pagina/' }); return res.end(); } if (p.endsWith('/')) p += 'index.html';
      if (!PUBLICAS.test(p) || p.includes('..') || !existe(path.join(AQUI, p))) return texto(404, 'não existe');
      res.writeHead(200, { 'Content-Type': tipoDe(p), 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'", 'X-Content-Type-Options': 'nosniff' }); return fs.createReadStream(path.join(AQUI, p)).pipe(res);
    } catch (e) { if (!res.headersSent) json(400, { erro: String(e?.message || e) }); else res.end(); return undefined; }
  });
  return new Promise((ok, ko) => { s.on('error', ko); s.listen(0, '127.0.0.1', () => { porta = s.address().port; ok({ porta, url: (q) => `http://127.0.0.1:${porta}/${q}/?chave=${chave}`, fechar() { filho?.kill(); previa?.fechar(); s.close(); s.closeAllConnections(); } }); }); });
}
