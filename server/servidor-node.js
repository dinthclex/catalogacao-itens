// server/servidor-node.js — [322ª] partes novas do servidor Node (usado por receive.js): o app inteiro pelo Node, com a mesma
// abertura rápida do index.php (pacotes), e as mesmas ações novas do receive.php (info-servidor, salvar-mapa, salvar-foto, arquivar,
// restauracao-pastas, instalar-objeto, excluir-objeto, salvar-arquivo). Ver os comentários grandes em receive.php e carga-rapida.php.
// Pedido verbatim: "Ao rodar por um servidor, todas as coisas devem estar preparadas, simples e intuitivas para que funcionem."
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const zlib = require('zlib');

const DIR = __dirname;
function raizDoApp() {
  const pai = path.dirname(DIR);
  if (path.basename(DIR) === 'server' && fs.existsSync(path.join(pai, 'index.html'))) return pai;
  if (fs.existsSync(path.join(DIR, 'index.html'))) return DIR;
  return null;
}
function pastaPadrao() { const r = raizDoApp(); return (r && r !== DIR) ? path.join(r, 'storage') : path.join(DIR, 'storage'); }
const temConteudo = (p) => { try { return fs.statSync(p).isDirectory() && fs.readdirSync(p).length > 0; } catch (e) { return false; } };
function migrarDeServerStorage(abs) {
  const antiga = path.join(DIR, 'storage');
  try { if (fs.existsSync(antiga) && fs.existsSync(abs) && fs.realpathSync(antiga) === fs.realpathSync(abs)) return; } catch (e) { /* segue */ }
  if (!temConteudo(antiga)) return;
  if (!temConteudo(abs)) { try { if (fs.existsSync(abs)) fs.rmdirSync(abs); fs.renameSync(antiga, abs); } catch (e) { /* deixa como está */ } }
}

// ---------------- carga rápida (mesmo algoritmo de carga-rapida.php) ----------------
const CR_FORMATO = 3, CR_MAX_BYTES = 2200000, CR_MAX_ARQUIVOS = 90;
function crCaminhoSeguro(rel) {
  rel = String(rel || '').replace(/\\/g, '/').split('?')[0];
  if (!rel || rel.includes('..') || rel[0] === '/' || /^[a-z]+:/i.test(rel) || !/\.js$/i.test(rel)) return null;
  const abs = path.join(raizDoApp() || DIR, rel);
  try { return fs.statSync(abs).isFile() ? abs : null; } catch (e) { return null; }
}
function crAnalisar(html) {
  const iBody = html.search(/<body/i); if (iBody < 0) return null;
  const cab = html.slice(0, iBody), corpo = html.slice(iBody);
  const re = /<!--[\s\S]*?-->|<script\s+src="([^"<>]+)"\s*>\s*<\/script>/gi;
  const partes = [{ html: cab }], grupos = [];
  let pos = 0, run = null, runBytes = 0, pend = '', m;
  const fechar = () => { if (run && run.length) { grupos.push(run); partes.push({ grupo: grupos.length - 1 }); } run = null; runBytes = 0; };
  while ((m = re.exec(corpo))) {
    const txt = m[0], off = m.index, entre = corpo.slice(pos, off); pos = off + txt.length;
    if (entre.trim() !== '') { fechar(); partes.push({ html: pend + entre }); pend = ''; } else if (!run) pend += entre;
    if (m[1] === undefined) { if (!run) pend += txt; continue; }
    const p = crCaminhoSeguro(m[1]);
    if (!p) { fechar(); partes.push({ html: pend + txt }); pend = ''; continue; }
    if (!run) { if (pend) { partes.push({ html: pend }); pend = ''; } run = []; }
    const tam = fs.statSync(p).size;
    if (run.length && (runBytes + tam > CR_MAX_BYTES || run.length >= CR_MAX_ARQUIVOS)) { fechar(); run = []; }
    run.push(m[1]); runBytes += tam;
  }
  fechar(); partes.push({ html: pend + corpo.slice(pos) });
  return { partes, grupos };
}
function crHash(arquivos) {
  let s = CR_FORMATO + '|';
  for (const a of arquivos) { const p = crCaminhoSeguro(a); let st = null; try { st = p && fs.statSync(p); } catch (e) { /* x */ } s += a + ':' + (st ? (Math.floor(st.mtimeMs / 1000) + '.' + st.size) : 'x') + '|'; }
  return crypto.createHash('md5').update(s).digest('hex').slice(0, 16);
}
function lerIndex() { try { return fs.readFileSync(path.join(raizDoApp() || DIR, 'index.html'), 'utf8'); } catch (e) { return null; } }
function runtimeDoIndexPhp(total) {
  // usa o MESMO trecho do index.php (uma fonte só): pega o que está entre <<<'JS' e JS;
  try {
    const php = fs.readFileSync(path.join(raizDoApp() || DIR, 'index.php'), 'utf8');
    const i = php.indexOf("<<<'JS'\n"), f = php.indexOf('\nJS;', i);
    if (i >= 0 && f > i) return php.slice(i + 8, f).replace('__TOTAL__', String(total));
  } catch (e) { /* sem index.php: sem carga rápida */ }
  return null;
}
function indexRapido() {
  const html = lerIndex(); if (!html) return null;
  const a = crAnalisar(html); if (!a || !a.grupos.length) return html;
  const rt = runtimeDoIndexPhp(a.grupos.length); if (!rt) return html;
  let out = '', primeiro = true;
  for (const p of a.partes) {
    if (p.html !== undefined) { out += p.html; continue; }
    if (primeiro) { out += rt + '\n'; primeiro = false; }
    out += `<script src="server/pacote.php?g=${p.grupo}&amp;h=${crHash(a.grupos[p.grupo])}" onerror="CargaPacotes.falhou(${p.grupo})"></script>\n`;
  }
  return out;
}
function pacote(g, h, aceitaGzip) {
  const html = lerIndex(); const a = html && crAnalisar(html);
  if (!a || !(g >= 0 && g < a.grupos.length)) return null;
  const arquivos = a.grupos[g], hash = crHash(arquivos);
  let s = `/* pacote ${g + 1} de ${a.grupos.length} — ${arquivos.length} arquivos (servidor Node) */\n`;
  for (const src of arquivos) {
    const p = crCaminhoSeguro(src); let cod = null;
    try { cod = p ? fs.readFileSync(p, 'utf8') : null; } catch (e) { cod = null; }
    if (cod && cod.charCodeAt(0) === 0xFEFF) cod = cod.slice(1);
    s += `CargaPacotes.r(${JSON.stringify(src)},${JSON.stringify(cod)});\n`;
  }
  s += `CargaPacotes.fim(${g});\n`;
  let corpo = Buffer.from(s, 'utf8'); const cab = { 'Content-Type': 'application/javascript; charset=utf-8', ETag: `"${hash}"`, 'Cache-Control': h === hash ? 'public, max-age=31536000, immutable' : 'no-cache' };
  if (aceitaGzip) { corpo = zlib.gzipSync(corpo, { level: 5 }); cab['Content-Encoding'] = 'gzip'; cab.Vary = 'Accept-Encoding'; }
  return { corpo, cab, hash };
}

// ---------------- arquivos estáticos (o app inteiro pelo Node) ----------------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.obj': 'text/plain; charset=utf-8', '.mtl': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.wasm': 'application/wasm',
  '.pdf': 'application/pdf', '.zip': 'application/zip', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.hdr': 'application/octet-stream' };
/** Atende GET/HEAD. Devolve true se tratou. */
function servirGet(req, res) {
  const raiz = raizDoApp(); if (!raiz) return false;
  const u = new URL(req.url, 'http://x'); let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '');
  const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.removeHeader('Content-Type');
  if (rel === 'server/pacote.php') {
    const pk = pacote(parseInt(u.searchParams.get('g'), 10), u.searchParams.get('h') || '', gz);
    if (!pk) { res.writeHead(404, { 'Content-Type': 'application/javascript' }); res.end('/* pacote inexistente */'); return true; }
    if ((req.headers['if-none-match'] || '').replace(/"/g, '') === pk.hash) { res.writeHead(304); res.end(); return true; }
    res.writeHead(200, pk.cab); res.end(req.method === 'HEAD' ? undefined : pk.corpo); return true;
  }
  if (rel === '' || rel === 'index.php') {
    const html = u.searchParams.get('carga') === 'normal' ? lerIndex() : indexRapido();
    res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' }); res.end(html || 'index.html não encontrado'); return true;
  }
  if (/(^|\/)\./.test(rel) || /^server\/(config\.json|config\.php)$/.test(rel)) { res.writeHead(403); res.end(); return true; }
  const abs = path.join(raiz, rel);
  if (!abs.startsWith(raiz)) { res.writeHead(403); res.end(); return true; }
  let st; try { st = fs.statSync(abs); } catch (e) { st = null; }
  if (st && st.isDirectory()) { const idx = path.join(abs, 'index.html'); try { st = fs.statSync(idx); rel = path.join(rel, 'index.html'); } catch (e) { st = null; } }
  if (!st) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('não encontrado: ' + rel); return true; }
  const arq = path.join(raiz, rel), ext = path.extname(arq).toLowerCase(), etag = `"${Math.floor(st.mtimeMs)}-${st.size}"`;
  if (req.headers['if-none-match'] === etag) { res.writeHead(304); res.end(); return true; }
  const cab = { 'Content-Type': MIME[ext] || 'application/octet-stream', ETag: etag, 'Cache-Control': 'no-cache' };
  if (req.method === 'HEAD') { res.writeHead(200, cab); res.end(); return true; }
  if (gz && /^(text|application\/(javascript|json))/.test(cab['Content-Type']) && st.size > 1024) {
    cab['Content-Encoding'] = 'gzip'; cab.Vary = 'Accept-Encoding'; res.writeHead(200, cab); fs.createReadStream(arq).pipe(zlib.createGzip({ level: 5 })).pipe(res);
  } else { cab['Content-Length'] = st.size; res.writeHead(200, cab); fs.createReadStream(arq).pipe(res); }
  return true;
}

// ---------------- ações novas ----------------
function leiaMe() {
  return ['PASTA DE DADOS DO APP (storage/) — gravada pelo servidor local (server/receive.php ou receive.js)', '='.repeat(86),
    'Tudo o que é SEU fica aqui; o resto da pasta do app é o programa. Para guardar/levar seus dados, copie só esta pasta.', '',
    '  app/                 preferências do app (preferencias-usuario.json) e o índice do servidor',
    '  text/mapas/          um arquivo .json por mapa (arraste no app para importar)',
    '  text/itens/          um arquivo por patrimônio (quando ligado em Configurações)',
    '  text/                catalogo-unico.json, backup-completo.json, recebidos/',
    '  images/fotos/        fotos dos ambientes, uma pasta por mapa (a foto .jpg/.png + os dados .json)',
    '  3d/importados/       os .obj/.mtl originais dos objetos importados (o objeto instalado fica em assets/modelos/js/)',
    '  3d/exportados/       objetos exportados do app (.glb, .obj, .stl, .json…)',
    '  raw/                 planilhas (.csv)',
    '  aparelhos/           [323ª] o que cada celular/outro PC enviou — uma pasta por aparelho (itens/ = patrimônios, mapas/, fotos/, aparelho.json)',
    '  lixeira/             mapas e fotos apagados no app (o servidor nunca apaga de vez — apague você, se quiser)', ''].join('\r\n');
}
function slug(s, max) {
  const t = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase().replace(/^-+|-+$/g, '');
  return (t || 'sem-nome').slice(0, max || 60);
}
function gravar(p, conteudo) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp-${process.pid}-${Date.now()}`; fs.writeFileSync(tmp, conteudo); fs.renameSync(tmp, p);
}
let _filaIndice = Promise.resolve();
function comIndice(pastaDados, fn) {   // um por vez (o Node é um processo só — basta uma fila)
  const rodar = () => {
    const p = path.join(pastaDados, 'app', 'indice-servidor.json');
    let idx = {}; try { idx = JSON.parse(fs.readFileSync(p, 'utf8')) || {}; } catch (e) { idx = {}; }
    ['mapas', 'fotos', 'arquivos', 'itens'].forEach((k) => { if (!idx[k] || typeof idx[k] !== 'object' || Array.isArray(idx[k])) idx[k] = {}; });
    const r = fn(idx); gravar(p, JSON.stringify(idx)); return r;
  };
  const prom = _filaIndice.then(rodar, rodar); _filaIndice = prom.catch(() => {}); return prom;
}
function ipsDaRede() {
  const ips = [];
  Object.values(os.networkInterfaces()).forEach((l) => (l || []).forEach((i) => { if (i.family === 'IPv4' && !i.internal) ips.push(i.address); }));
  const priv = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
  return [...new Set(ips)].sort((a, b) => priv(b) - priv(a));
}
const rel = (abs) => { const r = raizDoApp(); const a = abs.replace(/\\/g, '/'); if (r) { const rr = r.replace(/\\/g, '/') + '/'; if (a.startsWith(rr)) return a.slice(rr.length); } return a; };
function arquivar(pastaDados, origem, tipo) {
  if (!fs.existsSync(origem)) return null;
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const dest = path.join(pastaDados, 'lixeira', tipo, `${stamp}__${path.basename(origem)}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true }); try { fs.renameSync(origem, dest); return dest; } catch (e) { return null; }
}
const tipoValido = (t) => typeof t === 'string' && /^[a-z0-9][a-z0-9-]{0,62}$/.test(t);
function linhaManifesto(o) {
  const q = (v) => "'" + String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]/g, ' ') + "'";
  const n = (v, p) => { const x = Number.isFinite(+v) ? +v : p; return String(Math.round(x * 1000) / 1000); };
  const m = o.medidas || {};
  return `NovosObjetos.registrar({ tipo: ${q(o.tipo)}, nome: ${q(o.nome || o.tipo)}, categoria: ${q(String(o.categoria || 'outros').replace(/[^a-z0-9-]/g, '') || 'outros')}, criadoEm: ${q(String(o.criadoEm || new Date().toISOString()).replace(/[^0-9TZ:.\-+]/g, ''))}, w: ${n(m.w, 0.5)}, d: ${n(m.d, 0.5)}, h: ${n(m.h, 0.5)}, y0: ${n(m.y0, 0)} });`;
}
function malhaJs(tipo, nomeObj, texto, mats) {
  let opts = '';
  if (mats && typeof mats === 'object') {
    const linhas = Object.entries(mats).filter(([, i]) => i && /^[0-9a-fA-F]{6}$/.test(i.corHex || '')).map(([nm, i]) => `    ${JSON.stringify(nm)}: { cor: 0x${i.corHex.toLowerCase()}${(typeof i.opacidade === 'number' && i.opacidade < 1) ? `, opacidade: ${i.opacidade}` : ''} }`);
    if (linhas.length) opts = `, {\n  materiais: {\n${linhas.join(',\n')}\n  }\n}`;
  }
  return `/* assets/modelos/js/${tipo}.malha.js\n * GRAVADO PELO SERVIDOR (receive.js, ação instalar-objeto) a partir de "${path.basename(String(nomeObj || tipo + '.obj')).replace(/\*\//g, '')}".\n`
    + ' * NÃO É CÓDIGO DE VERDADE: é o texto do .obj embrulhado numa chamada JS (assim funciona igual por file:/// e por servidor). Ver js/objmeshsource.js.\n */\n'
    + `window.ObjMeshSource.register(${JSON.stringify(tipo)}, ${JSON.stringify(String(texto))}${opts});\n`;
}
function configJs(tipo, nome) {
  return `/* assets/modelos/js/${tipo}.config.js -- GRAVADO PELO SERVIDOR (ação instalar-objeto).\n * Liga o tipo "${tipo}" à malha estática ${tipo}.malha.js. Edite os eventos abaixo se o objeto precisar de comportamento próprio. */\n`
    + `window.ObjectAssets.registerModel(${JSON.stringify(tipo)}, {\n  malhaEstatica: true,\n  id: ${JSON.stringify(tipo)},\n  nome: ${JSON.stringify(String(nome || tipo))},\n  propriedades: { interativo: true },\n  onModelClick(entity, ctx) { ctx.view3d._showObjectCard3D(entity); },\n});\n`;
}
function tirarDoManifesto(txt, tipo) {
  let fora = 0;
  const linhas = String(txt || '').split(/\r?\n/).filter((l) => { if (l.trimStart().startsWith('NovosObjetos.registrar(') && l.includes(`tipo: '${tipo}'`)) { fora++; return false; } return true; });
  return [linhas.join('\n'), fora];
}
const LIMITE_MAPA = 200 * 1048576, LIMITE_FOTO = 40 * 1048576;
/* [323ª] aparelhos (celulares/outros PCs) mandam os arquivos para storage/aparelhos/<nome>__<id>/ (itens/, mapas/, fotos/) — ver receive.php */
function aparelho323(data) { const a = data && data.aparelho; if (!a || typeof a !== 'object') return null; const id = String(a.id || ''); if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return null; return { id, nome: String(a.nome || 'aparelho').slice(0, 60) }; }
function pastaAparelho323(pd, ap, req) {
  const base = path.join(pd, 'aparelhos'), alvo = path.join(base, `${slug(ap.nome, 40)}__${slug(ap.id, 40)}`);
  if (!fs.existsSync(alvo) && fs.existsSync(base)) { const ant = fs.readdirSync(base).find((n) => n.endsWith('__' + slug(ap.id, 40))); if (ant) try { fs.renameSync(path.join(base, ant), alvo); } catch (e) { /* ignora */ } }
  fs.mkdirSync(alvo, { recursive: true });
  const info = path.join(alvo, 'aparelho.json'); let j = {}; try { j = JSON.parse(fs.readFileSync(info, 'utf8')) || {}; } catch (e) { j = {}; }
  Object.assign(j, { id: ap.id, nome: ap.nome, ultimoEnvio: new Date().toISOString(), ip: (req && req.socket && req.socket.remoteAddress) || '', navegador: String((req && req.headers['user-agent']) || '').slice(0, 200) }); if (!j.primeiroEnvio) j.primeiroEnvio = j.ultimoEnvio;
  gravar(info, JSON.stringify(j, null, 2)); return alvo;
}

/** Trata as ações novas. Devolve uma Promise (ou null se a ação não é daqui). `responder(status, objeto|string)`. */
function acao322(data, pastaDadosAtual, req, responder) {
  const a = data && data.acao;
  const pd = () => pastaDadosAtual();
  const AP = aparelho323(data);
  /* [352ª] "📌 Definir padrões" (Configurações do app/2D/3D): grava js/padroes-app.js do app — só do próprio PC (localhost) */
  if (a === 'salvar-padroes') {
    const raiz = raizDoApp(), ip = String((req && req.socket && req.socket.remoteAddress) || ''), txt = String(data.texto || '');
    if (!/^(::1|127\.|::ffff:127\.)/.test(ip)) { responder(403, { ok: false, erro: 'só pelo próprio PC do servidor (localhost)' }); return Promise.resolve(true); }
    if (!raiz || txt.length > 4000000 || txt.indexOf('/* js/padroes-app.js') !== 0 || txt.indexOf('window.PADROES_APP_ARQUIVO = ') < 0 || /<\/?script/i.test(txt)) { responder(400, { ok: false, erro: 'conteúdo inválido' }); return Promise.resolve(true); }
    try { gravar(path.join(raiz, 'js', 'padroes-app.js'), txt); responder(200, { ok: true, acao: 'salvar-padroes', caminho: 'js/padroes-app.js' }); } catch (e) { responder(500, { ok: false, erro: String(e.message || e) }); }
    return Promise.resolve(true);
  }
  /* [363ª] "📌 Definir padrões" em arquivos separados (js/padroes/*.js) — só do próprio PC */
  if (a === 'salvar-padroes363') {
    const raiz = raizDoApp(), ip = String((req && req.socket && req.socket.remoteAddress) || ''), txt = String(data.texto || ''), arq = String(data.arquivo || '');
    const OK = ['padroes-config-app.js', 'padroes-config-2d.js', 'padroes-config-3d.js', 'padroes-planta-baixa.js', 'padroes-ver-em-3d.js'];
    if (!/^(::1|127\.|::ffff:127\.)/.test(ip)) { responder(403, { ok: false, erro: 'só pelo próprio PC do servidor (localhost)' }); return Promise.resolve(true); }
    if (!raiz || OK.indexOf(arq) < 0 || txt.length > 4000000 || txt.indexOf('/* js/padroes/' + arq) !== 0 || txt.indexOf('window.PADROES_ARQ363') < 0 || /<\/?script/i.test(txt)) { responder(400, { ok: false, erro: 'conteúdo inválido' }); return Promise.resolve(true); }
    try { fs.mkdirSync(path.join(raiz, 'js', 'padroes'), { recursive: true }); gravar(path.join(raiz, 'js', 'padroes', arq), txt); responder(200, { ok: true, acao: 'salvar-padroes363', caminho: 'js/padroes/' + arq }); } catch (e) { responder(500, { ok: false, erro: String(e.message || e) }); }
    return Promise.resolve(true);
  }
  if (a === 'info-servidor') {
    const p = pd(); let gravavel = true; try { fs.accessSync(p, fs.constants.W_OK); } catch (e) { gravavel = false; }
    const raiz = raizDoApp(); let podeObj = false; try { fs.accessSync(path.join(raiz, 'assets', 'modelos', 'js'), fs.constants.W_OK); podeObj = true; } catch (e) { /* não */ }
    const host = req.headers.host || ''; const porta = +(host.split(':')[1] || (req.socket && req.socket.localPort) || 0);
    responder(200, { ok: true, acao: 'info-servidor', servidor: 'node', versao: process.version, host, porta, base: '/', ips: ipsDaRede(), nomeMaquina: os.hostname(),
      pastaDados: p, pastaDadosRel: rel(p), gravavel, raizApp: raiz ? raiz.replace(/\\/g, '/') : null, podeInstalarObjetos: !!raiz && podeObj, cargaRapida: !!raiz && fs.existsSync(path.join(raiz, 'index.php')),
      servePaginas: !!raiz, limites: { postBytes: 512 * 1048576 } });
    return Promise.resolve(true);
  }
  /* [348ª] mapas da pasta storage (listar/ler) e gravar o mapa simples direto na pasta da extensão (só if-navegavel/if-extremo/if-completo) */
  if (a === 'listar-mapas') {
    const pasta = path.join(pd(), 'text', 'mapas');
    return comIndice(pd(), (idx) => {
      const porArq = {}; Object.keys(idx.mapas || {}).forEach((id) => { const e = idx.mapas[id]; if (e && e.arquivo && id.indexOf('ap:') !== 0) porArq[e.arquivo] = { id, nome: e.nome || '' }; });
      let fs0 = []; try { fs0 = fs.readdirSync(pasta).filter((f) => /\.json$/i.test(f)); } catch (e) { fs0 = []; }
      return { mapas: fs0.map((f) => { const st = fs.statSync(path.join(pasta, f)), e = porArq[f], pt = f.replace(/\.json$/i, '').split('__'); return { arquivo: f, id: e ? e.id : (pt[1] || ''), nome: e ? e.nome : pt[0], bytes: st.size, em: st.mtime.toISOString() }; }) };
    }).then((r) => responder(200, Object.assign({ ok: true, acao: 'listar-mapas' }, r)), (e) => responder(500, { ok: false, erro: e.message })).then(() => true);
  }
  if (a === 'ler-mapa') {
    const f = path.basename(String(data.arquivo || '')), c = path.join(pd(), 'text', 'mapas', f);
    if (!f || !/\.json$/i.test(f) || !fs.existsSync(c)) { responder(404, { ok: false, erro: 'mapa não encontrado' }); return Promise.resolve(true); }
    responder(200, { ok: true, acao: 'ler-mapa', texto: fs.readFileSync(c, 'utf8') }); return Promise.resolve(true);
  }
  if (a === 'gravar-extensao') {
    const id = String(data.id || ''), texto = data.texto, raiz = raizDoApp();
    if (['if-navegavel', 'if-extremo', 'if-completo'].indexOf(id) < 0 || typeof texto !== 'string' || !texto || !raiz) { responder(400, { ok: false, erro: 'pedido inválido' }); return Promise.resolve(true); }
    const alvos = [path.join(raiz, 'extensoes', 'extensao-znuny', 'mapas', id + '.js')];
    if (id === 'if-navegavel' && fs.existsSync(path.join(raiz, 'extensoes', 'extensao-requisitar-servicos', 'mapas'))) alvos.push(path.join(raiz, 'extensoes', 'extensao-requisitar-servicos', 'mapas', 'if-navegavel.js'));
    try { alvos.forEach((x) => fs.writeFileSync(x, texto)); responder(200, { ok: true, acao: 'gravar-extensao', arquivos: alvos.map((x) => rel(x)) }); } catch (e) { responder(500, { ok: false, erro: e.message }); }
    return Promise.resolve(true);
  }
  /* [349ª] o 🧩 Construtor de extensões grava um arquivo gerado dentro de uma das extensões: só mapas/<nome>.js e config-assistente.js */
  if (a === 'gravar-arquivo-extensao') {
    const ext = String(data.extensao || ''), cam = String(data.caminho || ''), texto = data.texto, raiz = raizDoApp();
    if (['extensao-znuny', 'extensao-requisitar-servicos'].indexOf(ext) < 0 || !/^(mapas\/[a-z0-9][a-z0-9-]{0,59}\.js|config-assistente\.js)$/.test(cam) || typeof texto !== 'string' || !texto || !raiz) { responder(400, { ok: false, erro: 'pedido inválido' }); return Promise.resolve(true); }
    const alvo = path.join(raiz, 'extensoes', ext, cam);
    try { if (!fs.existsSync(path.dirname(alvo))) throw new Error('a pasta ' + rel(path.dirname(alvo)) + ' não existe'); fs.writeFileSync(alvo, texto); responder(200, { ok: true, acao: 'gravar-arquivo-extensao', arquivo: rel(alvo), bytes: texto.length }); } catch (e) { responder(500, { ok: false, erro: e.message }); }
    return Promise.resolve(true);
  }
  if (a === 'salvar-mapa') {
    const id = String(data.id || ''), nome = String(data.nome || ''), hash = String(data.hash || ''), json = data.mapaJson;
    if (!id || typeof json !== 'string' || json[0] !== '{') { responder(400, { ok: false, erro: 'mapa inválido' }); return Promise.resolve(true); }
    if (json.length > LIMITE_MAPA) { responder(413, { ok: false, erro: 'mapa grande demais' }); return Promise.resolve(true); }
    const pasta = AP ? path.join(pastaAparelho323(pd(), AP, req), 'mapas') : path.join(pd(), 'text', 'mapas'), arq = `${slug(nome, 50)}__${slug(id, 40)}.json`, chave = AP ? `ap:${AP.id}:${id}` : id;
    return comIndice(pd(), (idx) => {
      const ant = idx.mapas[chave];
      if (ant && hash && ant.hash === hash && ant.arquivo === arq && fs.existsSync(path.join(pasta, arq))) return { gravado: false, motivo: 'sem mudanças' };
      const conteudo = `{"app":"catalogacao-itens","tipoArquivo":"mapa","salvoEm":${JSON.stringify(new Date().toISOString())},"maps":[${json}]}`;
      gravar(path.join(pasta, arq), conteudo);
      if (ant && ant.arquivo && ant.arquivo !== arq) { try { fs.unlinkSync(path.join(pasta, ant.arquivo)); } catch (e) { /* já não existe */ } }
      idx.mapas[chave] = { hash, arquivo: arq, pasta, nome, em: new Date().toISOString(), bytes: conteudo.length };
      return { gravado: true, arquivo: rel(path.join(pasta, arq)) };
    }).then((r) => responder(200, Object.assign({ ok: true }, r)), (e) => responder(500, { ok: false, erro: e.message })).then(() => true);
  }
  if (a === 'salvar-foto') {
    const id = String(data.id || ''), mapaId = String(data.mapaId || 'sem-mapa'), mapaNome = String(data.mapaNome || ''), hash = String(data.hash || ''), meta = data.metaJson, img = data.dataUrl;
    if (!id || typeof meta !== 'string' || meta[0] !== '{') { responder(400, { ok: false, erro: 'foto inválida' }); return Promise.resolve(true); }
    if (typeof img === 'string' && img.length > LIMITE_FOTO) { responder(413, { ok: false, erro: 'foto grande demais' }); return Promise.resolve(true); }
    const pasta = path.join(AP ? path.join(pastaAparelho323(pd(), AP, req), 'fotos') : path.join(pd(), 'images', 'fotos'), `${slug(mapaNome, 40)}__${slug(mapaId, 40)}`), chave = AP ? `ap:${AP.id}:${id}` : id;
    return comIndice(pd(), (idx) => {
      const ant = idx.fotos[chave], base = slug(id, 60), mesma = ant && ant.pasta === pasta;
      if (ant && mesma && hash && ant.hash === hash && fs.existsSync(path.join(pasta, base + '.json'))) return { gravado: false, motivo: 'sem mudanças' };
      let ext = 'jpg'; const mm = typeof img === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.exec(img);
      if (mm) { ext = mm[1].toLowerCase() === 'jpeg' ? 'jpg' : mm[1].toLowerCase(); gravar(path.join(pasta, `${base}.${ext}`), Buffer.from(img.slice(img.indexOf(',') + 1), 'base64')); }
      else if (!mesma && ant && ant.imagem && fs.existsSync(path.join(ant.pasta, ant.imagem))) { fs.mkdirSync(pasta, { recursive: true }); fs.renameSync(path.join(ant.pasta, ant.imagem), path.join(pasta, ant.imagem)); ext = path.extname(ant.imagem).slice(1) || 'jpg'; }
      else if (ant && ant.imagem) ext = path.extname(ant.imagem).slice(1) || 'jpg';
      else if (typeof img !== 'string') return { precisaImagem: true };
      gravar(path.join(pasta, base + '.json'), meta);
      if (ant && !mesma && ant.pasta) { try { fs.unlinkSync(path.join(ant.pasta, base + '.json')); } catch (e) { /* ok */ } }
      idx.fotos[chave] = { hash, pasta, imagem: `${base}.${ext}`, em: new Date().toISOString() };
      return { gravado: true, arquivo: rel(path.join(pasta, `${base}.${ext}`)) };
    }).then((r) => responder(200, Object.assign({ ok: true }, r)), (e) => responder(500, { ok: false, erro: e.message })).then(() => true);
  }
  if (a === 'arquivar') {
    const tipo = ['foto', 'item'].includes(data.tipo) ? data.tipo : 'mapa', id0 = String(data.id || ''), id = AP ? `ap:${AP.id}:${id0}` : id0;
    return comIndice(pd(), (idx) => {
      if (tipo === 'item') { const ant = idx.itens[id]; if (!ant) return { arquivado: false }; arquivar(pd(), ant.arquivo, 'itens'); delete idx.itens[id]; return { arquivado: true }; }
      if (tipo === 'mapa') { const ant = idx.mapas[id]; if (!ant) return { arquivado: false }; arquivar(pd(), path.join(ant.pasta || path.join(pd(), 'text', 'mapas'), ant.arquivo), 'mapas'); delete idx.mapas[id]; return { arquivado: true }; }
      const ant = idx.fotos[id]; if (!ant) return { arquivado: false };
      arquivar(pd(), path.join(ant.pasta, ant.imagem || ''), 'fotos'); arquivar(pd(), path.join(ant.pasta, slug(id0, 60) + '.json'), 'fotos'); delete idx.fotos[id]; return { arquivado: true };
    }).then((r) => responder(200, Object.assign({ ok: true }, r))).then(() => true);
  }
  if (a === 'salvar-item' && AP && data.item && data.item.id) {   /* [323ª] item de outro aparelho (salvamento automático): na pasta dele, fora do catálogo do PC */
    const it = data.item, arq = path.join(pastaAparelho323(pd(), AP, req), 'itens', `${it.patrimonio ? slug(it.patrimonio, 40) + '__' : ''}${slug(it.id, 50)}.json`);
    gravar(arq, JSON.stringify(it, null, 2)); responder(200, { ok: true, acao: 'salvar-item', aparelho: AP.nome, arquivoIndividual: path.basename(arq), caminhos: [arq] }); return Promise.resolve(true);
  }
  if (a === 'salvar-item-aparelho') {   /* [323ª] */
    const id = String(data.id || ''), pat = String(data.patrimonio || ''), hash = String(data.hash || ''), json = data.itemJson;
    if (!AP || !id || typeof json !== 'string' || json[0] !== '{') { responder(400, { ok: false, erro: 'item ou aparelho inválido' }); return Promise.resolve(true); }
    if (json.length > LIMITE_FOTO) { responder(413, { ok: false, erro: 'item grande demais' }); return Promise.resolve(true); }
    const arq = path.join(pastaAparelho323(pd(), AP, req), 'itens', `${pat ? slug(pat, 40) + '__' : ''}${slug(id, 50)}.json`), chave = `ap:${AP.id}:${id}`;
    return comIndice(pd(), (idx) => {
      const ant = idx.itens[chave];
      if (ant && hash && ant.hash === hash && ant.arquivo === arq && fs.existsSync(arq)) return { gravado: false, motivo: 'sem mudanças' };
      gravar(arq, json); if (ant && ant.arquivo && ant.arquivo !== arq) { try { fs.unlinkSync(ant.arquivo); } catch (e) { /* ok */ } }
      idx.itens[chave] = { hash, arquivo: arq, em: new Date().toISOString() }; return { gravado: true, arquivo: rel(arq) };
    }).then((r) => responder(200, Object.assign({ ok: true }, r)), (e) => responder(500, { ok: false, erro: e.message })).then(() => true);
  }
  if (a === 'listar-aparelhos' || a === 'itens-aparelhos') {
    const base = path.join(pd(), 'aparelhos'), lst = fs.existsSync(base) ? fs.readdirSync(base).map((n) => path.join(base, n)).filter((d) => fs.statSync(d).isDirectory()) : [];
    const jsons = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((n) => n.endsWith('.json')).map((n) => path.join(d, n)) : []);
    const info = (d) => { try { return JSON.parse(fs.readFileSync(path.join(d, 'aparelho.json'), 'utf8')) || {}; } catch (e) { return {}; } };
    if (a === 'listar-aparelhos') {
      const out = lst.map((d) => { const fd = path.join(d, 'fotos'); return Object.assign({ nome: path.basename(d) }, info(d), { pasta: rel(d), itens: jsons(path.join(d, 'itens')).length, mapas: jsons(path.join(d, 'mapas')).length, fotos: fs.existsSync(fd) ? fs.readdirSync(fd).reduce((n, x) => n + jsons(path.join(fd, x)).length, 0) : 0 }); }).sort((x, y) => String(y.ultimoEnvio || '').localeCompare(String(x.ultimoEnvio || '')));
      responder(200, { ok: true, aparelhos: out }); return Promise.resolve(true);
    }
    const so = String(data.aparelhoId || ''), partes = [];
    lst.forEach((d) => { const j = info(d); if (so && j.id !== so) return; const itens = jsons(path.join(d, 'itens')).map((f) => fs.readFileSync(f, 'utf8').trim()).filter((t) => t[0] === '{'); const mapas = []; jsons(path.join(d, 'mapas')).forEach((f) => { try { (JSON.parse(fs.readFileSync(f, 'utf8')).maps || []).forEach((m) => mapas.push(JSON.stringify(m))); } catch (e) { /* pula */ } }); partes.push(`{"id":${JSON.stringify(j.id || path.basename(d))},"nome":${JSON.stringify(j.nome || path.basename(d))},"itens":[${itens.join(',')}],"mapas":[${mapas.join(',')}]}`); });
    responder(200, `{"ok":true,"aparelhos":[${partes.join(',')}]}`); return Promise.resolve(true);
  }
  if (a === 'restauracao-pastas') {
    const p = pd(), maps = [], mapPhotos = [];
    const dirM = path.join(p, 'text', 'mapas');
    if (fs.existsSync(dirM)) fs.readdirSync(dirM).filter((n) => n.endsWith('.json')).forEach((n) => { try { const j = JSON.parse(fs.readFileSync(path.join(dirM, n), 'utf8')); (j.maps || []).forEach((m) => maps.push(m)); } catch (e) { /* pula */ } });
    const dirF = path.join(p, 'images', 'fotos');
    if (fs.existsSync(dirF)) fs.readdirSync(dirF).forEach((d) => {
      const dd = path.join(dirF, d); if (!fs.statSync(dd).isDirectory()) return;
      fs.readdirSync(dd).filter((n) => n.endsWith('.json')).forEach((n) => {
        try {
          const m = JSON.parse(fs.readFileSync(path.join(dd, n), 'utf8')); const b = n.slice(0, -5);
          const img = fs.readdirSync(dd).find((x) => x.startsWith(b + '.') && /\.(jpg|png|webp|gif)$/i.test(x));
          if (img) { const e = path.extname(img).slice(1).toLowerCase(); m.dataUrl = `data:image/${e === 'jpg' ? 'jpeg' : e};base64,` + fs.readFileSync(path.join(dd, img)).toString('base64'); }
          mapPhotos.push(m);
        } catch (e) { /* pula */ }
      });
    });
    responder(200, { ok: true, backup: { app: 'catalogacao-itens', tipoArquivo: 'restauracao-pastas', maps, mapPhotos } });
    return Promise.resolve(true);
  }
  if (a === 'instalar-objeto') {
    const raiz = raizDoApp(), o = data.objeto || {}, tipo = o.tipo;
    if (!raiz) { responder(409, { ok: false, erro: 'este receive.js não está na pasta server/ do app' }); return Promise.resolve(true); }
    if (!tipoValido(tipo)) { responder(400, { ok: false, erro: 'nome do tipo inválido (use letras minúsculas, números e hífen)' }); return Promise.resolve(true); }
    const texto = String(o.obj || '');
    if (!texto || texto.length > 120 * 1048576 || !/^\s*v\s/m.test(texto)) { responder(400, { ok: false, erro: 'o .obj está vazio ou não tem vértices' }); return Promise.resolve(true); }
    const dir = path.join(raiz, 'assets', 'modelos', 'js');
    try {
      gravar(path.join(dir, `${tipo}.malha.js`), malhaJs(tipo, o.nomeObj, texto, o.materiais));
      gravar(path.join(dir, `${tipo}.config.js`), configJs(tipo, o.nome));
      const man = path.join(dir, '_novos-objetos.js');
      const [semEle, tinha] = tirarDoManifesto(fs.existsSync(man) ? fs.readFileSync(man, 'utf8') : '', tipo);
      gravar(man, semEle.replace(/\s+$/, '') + '\n' + linhaManifesto(o) + '\n');
      const orig = path.join(pd(), '3d', 'importados', tipo); fs.mkdirSync(orig, { recursive: true });
      fs.writeFileSync(path.join(orig, path.basename(String(o.nomeObj || tipo + '.obj')).replace(/[^A-Za-z0-9._-]/g, '_') || tipo + '.obj'), texto);
      if (typeof o.mtl === 'string' && o.mtl) fs.writeFileSync(path.join(orig, path.basename(String(o.nomeMtl || tipo + '.mtl')).replace(/[^A-Za-z0-9._-]/g, '_') || tipo + '.mtl'), o.mtl);
      responder(200, { ok: true, acao: 'instalar-objeto', tipo, substituiu: !!tinha, linha: linhaManifesto(o), arquivos: [`assets/modelos/js/${tipo}.malha.js`, `assets/modelos/js/${tipo}.config.js`, 'assets/modelos/js/_novos-objetos.js', rel(orig) + '/'] });
    } catch (e) { responder(500, { ok: false, erro: 'não consegui gravar: ' + e.message }); }
    return Promise.resolve(true);
  }
  if (a === 'excluir-objeto') {
    const raiz = raizDoApp(), tipo = data.tipo;
    if (!raiz || !tipoValido(tipo)) { responder(400, { ok: false, erro: 'tipo inválido' }); return Promise.resolve(true); }
    const dir = path.join(raiz, 'assets', 'modelos', 'js'), man = path.join(dir, '_novos-objetos.js');
    const [novo, tinha] = tirarDoManifesto(fs.existsSync(man) ? fs.readFileSync(man, 'utf8') : '', tipo);
    if (!tinha) { responder(200, { ok: false, erro: 'este objeto não é um objeto importado (não está em _novos-objetos.js) — nada foi apagado' }); return Promise.resolve(true); }
    gravar(man, novo); const apagados = [];
    ['malha', 'config', 'glb'].forEach((e) => { const f = path.join(dir, `${tipo}.${e}.js`); try { fs.unlinkSync(f); apagados.push(`assets/modelos/js/${tipo}.${e}.js`); } catch (er) { /* não existia */ } });
    responder(200, { ok: true, acao: 'excluir-objeto', apagados, originaisMantidos: rel(path.join(pd(), '3d', 'importados', tipo)) + '/' });
    return Promise.resolve(true);
  }
  if (a === 'salvar-arquivo') {
    const sub = String(data.pasta || '3d/exportados').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!/^(3d|images|text|raw|app)(\/[A-Za-z0-9._-]+){0,3}$/.test(sub)) { responder(400, { ok: false, erro: 'pasta inválida' }); return Promise.resolve(true); }
    const nome = path.basename(String(data.nome || 'arquivo.bin')).replace(/[^A-Za-z0-9._-]/g, '_') || 'arquivo.bin';
    const bin = data.base64 != null ? Buffer.from(String(data.base64), 'base64') : Buffer.from(String(data.texto || ''), 'utf8');
    const pasta = path.join(pd(), sub), sha = crypto.createHash('sha1').update(bin).digest('hex');
    return comIndice(pd(), (idx) => {
      const chave = sub + '|' + sha;
      if (idx.arquivos[chave] && fs.existsSync(path.join(pasta, idx.arquivos[chave]))) return { gravado: false, motivo: 'o mesmo conteúdo já está guardado', arquivo: sub + '/' + idx.arquivos[chave] };
      const ext = path.extname(nome), base = nome.slice(0, nome.length - ext.length); let final = nome, i = 2;
      while (fs.existsSync(path.join(pasta, final))) final = `${base}-${i++}${ext}`;
      gravar(path.join(pasta, final), bin); idx.arquivos[chave] = final;
      return { gravado: true, arquivo: sub + '/' + final };
    }).then((r) => responder(200, Object.assign({ ok: true }, r))).then(() => true);
  }
  return null;
}

module.exports = { raizDoApp, pastaPadrao, migrarDeServerStorage, servirGet, acao322, leiaMe, indexRapido, pacote, crAnalisar };
