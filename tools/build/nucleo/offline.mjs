// nucleo/offline.mjs: acerta o service worker e as listas de arquivos que o projeto guarda em código.
import { parseSync } from 'vite';

function andar(n, fn) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach((x) => andar(x, fn)); return; } if (typeof n.type === 'string' && fn(n) === false) return; for (const k in n) if (k !== 'parent' && typeof n[k] === 'object') andar(n[k], fn); }
const texto = (n) => (n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : null);
const limpo = (u) => u.replace(/^\.?\//, '').split(/[?#]/)[0];
const troca = (codigo, cortes) => { cortes.sort((a, b) => b[0] - a[0]).forEach(([i, f, t]) => { codigo = codigo.slice(0, i) + t + codigo.slice(f); }); return codigo; };

/** listas de endereços: tira os que não foram para a saída e põe os novos no lugar. Nome do cache: ganha o código desta composição. */
export function adaptarSw(codigo, { existeAntes, existeDepois, novos, marca }) {
  const a = parseSync('sw.js', codigo, { sourceType: 'script' }); if (a.errors?.length) throw new Error('o service worker tem erro de sintaxe: ' + a.errors[0].message);
  const cortes = [], r = { listas: 0, tirados: 0, cache: null };
  andar(a.program, (n) => {
    if (n.type !== 'ArrayExpression') return true;
    const v = n.elements.map(texto).filter((x) => x !== null), do_ = v.filter((x) => existeAntes(limpo(x)));
    if (do_.length < 2 || do_.length < v.length / 2) return true;
    const pre = /^(\.?\/)/.exec(do_[0])?.[1] || '', ficam = v.filter((x) => { const l = limpo(x); return !l || !existeAntes(l) || existeDepois(l); }), vistos = new Set(ficam.map(limpo));
    const outros = n.elements.filter((e) => e && texto(e) === null).map((e) => codigo.slice(e.start, e.end));
    r.listas++; r.tirados += v.length - ficam.length;
    cortes.push([n.start, n.end, '[\n' + [...ficam.map((x) => JSON.stringify(x)), ...novos.filter((x) => !vistos.has(x)).map((x) => JSON.stringify(pre + x)), ...outros].map((x) => '  ' + x).join(',\n') + '\n]']); return false;
  });
  const cand = []; a.program.body.forEach((n) => { if (n.type === 'VariableDeclaration') n.declarations.forEach((d) => { const t = texto(d.init); if (t && d.id.type === 'Identifier' && /cache|vers/i.test(d.id.name)) cand.push([d.id.name, d.init, t]); }); });
  const c = cand.find((x) => /cache/i.test(x[0])) || cand[0]; if (c) { r.cache = c[2] + '-p' + marca; cortes.push([c[1].start, c[1].end, JSON.stringify(r.cache)]); }
  return { codigo: '/* composição ' + marca + ' */\n' + troca(codigo, cortes), ...r };
}

/** listas [["caminho", bytes], …] ou ["caminho", …] que o projeto usa para saber o que tem: refeitas com o que foi para a saída */
export function refazerLista(codigo, arquivos, existeAntes) {
  const a = parseSync('lista.js', codigo, { sourceType: 'script' }); if (a.errors?.length) return null; let achou = null;
  andar(a.program, (n) => {
    if (achou || n.type !== 'ArrayExpression' || n.elements.length < 3) return !achou;
    const pares = n.elements.every((e) => e?.type === 'ArrayExpression' && texto(e.elements[0]) !== null && typeof e.elements[1]?.value === 'number'), soltos = !pares && n.elements.every((e) => texto(e) !== null);
    if (!pares && !soltos) return true;
    const L = n.elements.map((e) => (pares ? texto(e.elements[0]) : texto(e))); if (L.filter((x) => existeAntes(limpo(x))).length < L.length / 3) return true;
    achou = [n.start, n.end, JSON.stringify(arquivos.map(([p, b]) => (pares ? [p, b] : p)))]; return false;
  });
  return achou ? troca(codigo, [achou]) : null;
}

export const swSimples = (marca, lista) => `/* criado pelo compositor */
const CACHE = 'composto-${marca}', LISTA = ${JSON.stringify(lista)};
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(LISTA)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE && x.startsWith('composto-')).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const guardar = (p) => { if (p.ok && p.type === 'basic') { const c = p.clone(); caches.open(CACHE).then((k) => k.put(r, c)); } return p; };
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(guardar).catch(() => caches.match(r).then((x) => x || caches.match('./index.html')))); return; }
  e.respondWith(caches.match(r).then((x) => x || fetch(r).then(guardar)));
});
`;
