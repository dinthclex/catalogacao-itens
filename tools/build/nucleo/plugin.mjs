// nucleo/plugin.mjs: o plugin do Vite que faz a composição.
// O Vite cuida do CSS, dos módulos ES e da página. Este plugin cuida do que o Vite não faz: scripts comuns (que dependem de variáveis globais e da
// ordem), abertura em file:///, cópia dos arquivos pedidos enquanto o projeto roda, service worker e conferência.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { build, loadConfigFromFile, mergeConfig, parseSync, version as versaoVite } from 'vite';
import { preparar, lerPagina, remoto } from '../preparar-entrada.mjs';
import { empacotar, compactar, paraDentroDoHtml } from './pacotes.mjs';
import { adaptarSw, refazerLista, swSimples } from './offline.mjs';
import { barra, dentro, ehPasta, existe, filtro, listar, resumo, tamanho, zipar } from './util.mjs';

export const MARCA = '.compor.json', PASTA = 'pacotes';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const relAte = (pagina) => '../'.repeat(pagina.split('/').length - 1);

export function caminhos(cfg, aqui) {
  const raiz = path.resolve(aqui, cfg.projeto), saida = path.resolve(raiz, cfg.saida);
  if (!ehPasta(raiz)) throw new Error('A pasta do projeto não existe: ' + raiz);
  if (saida === raiz || dentro(saida, raiz)) throw new Error('A pasta de saída não pode ser o projeto nem uma pasta acima dele: ' + saida);
  if (dentro(aqui, saida) || dentro(saida, aqui)) throw new Error('A pasta de saída não pode ser a da própria ferramenta: ' + saida);
  if (!cfg.entrada.length) throw new Error('Diga ao menos uma página de entrada.');
  cfg.entrada.forEach((e) => { const p = path.resolve(raiz, e); if (!dentro(raiz, p) || !/\.html?$/i.test(e)) throw new Error('Página de entrada inválida: ' + e); if (!existe(p)) throw new Error('A página de entrada não existe: ' + p); });
  if (cfg.fileUrl && !/^\.?\/?$/.test(cfg.base) ) throw new Error('Com file:/// ligado, o endereço base precisa ser ./');
  return { raiz, saida };
}
/** a pasta de saída só pode ser esvaziada se foi esta ferramenta que a fez */
export function conferirSaida(saida) {
  if (!fs.existsSync(saida)) return; if (!ehPasta(saida)) throw new Error('A saída já existe e não é uma pasta: ' + saida);
  const L = fs.readdirSync(saida).filter((n) => n !== '.git');
  if (L.length && !existe(path.join(saida, MARCA))) throw new Error('A pasta de saída já tem arquivos que não foram criados por esta ferramenta: ' + saida + '\nEscolha outra pasta ou esvazie essa você mesmo.');
}

function inicio(cfg, info) {
  return '<script>window.COMPOR_PRODUCAO=' + JSON.stringify(info).replace(/</g, '\\u003c') + ';COMPOR_PRODUCAO.erro=function(e,a){console.error("[erro em "+a+"]",e);if(window.reportError)reportError(e);else setTimeout(function(){throw e})};</script>';
}

/** um módulo já junto → texto que roda sem ser módulo: sem export, com o endereço próprio calculado a partir da página. Com `modulo`, continua módulo
 *  (importa algo da internet), mas embutido na página, que é o jeito que o navegador aceita em file:/// */
function moduloSolto(codigo, endereco, modulo) {
  const a = parseSync('modulo.js', codigo, { sourceType: 'module' }), cortes = []; if (a.errors?.length) throw new Error(a.errors[0].message); let url = false, espera = false;
  (function andar(n, emFuncao) {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach((x) => andar(x, emFuncao)); return; }
    if (n.type === 'MetaProperty' && n.meta.name === 'import') { url = true; cortes.push([n.start, n.end, '({url:COMPOR_URL})']); return; }
    if ((n.type === 'AwaitExpression' || (n.type === 'ForOfStatement' && n.await)) && !emFuncao) espera = true;
    const f = emFuncao || /Function/.test(n.type); for (const k in n) if (typeof n[k] === 'object') andar(n[k], f);
  })(a.program.body, false);
  if (!modulo) a.program.body.forEach((n) => { if (n.type === 'ExportNamedDeclaration' && !n.declaration) cortes.push([n.start, n.end, '']); });
  cortes.sort((x, y) => y[0] - x[0]).forEach(([i, f, t]) => { codigo = codigo.slice(0, i) + t + codigo.slice(f); });
  const pre = url ? 'const COMPOR_URL=new URL(' + JSON.stringify(endereco) + ',document.baseURI).href;' : '';
  return modulo ? pre + codigo : '(' + (espera ? 'async ' : '') + 'function(){"use strict";' + pre + codigo + '\n})();\n';
}

export function pluginCompor(cfg, onde, diz = () => {}) {
  const { raiz, saida } = onde, soltos = filtro(cfg.soltos), usados = new Set(), t0 = Date.now();
  const rel = { avisos: [], paginas: {}, pacotes: [], fileUrl: cfg.fileUrl };
  const aviso = (t) => { if (!rel.avisos.includes(t)) { rel.avisos.push(t); diz('aviso', t); } };
  const ajustar = (arq, txt) => { for (const a of cfg.ajustes) if (a.arquivo === arq) { if (txt.includes(a.de)) { txt = txt.split(a.de).join(a.para); usados.add(a); } } return txt; };
  const planos = new Map(), extras = new Map(), blocos = new Map(); let marca = '';
  const poe = (nome, dado) => { extras.set(nome, dado); return nome; };

  /* módulos ES da página: em file:/// o navegador recusa <script type="module" src>, então viram um script comum (ou um módulo embutido, se
     importarem algo da internet) */
  async function moduloComum(plano, m, i) {
    const id = 'compor:modulo-' + i + '.js', pag = path.join(raiz, plano.pagina), mapa = {}; let externo = false;
    lerPagina(plano.html).tags.forEach((t) => { if (t.nome === 'script' && /^importmap$/i.test(t.at.type || '')) try { Object.assign(mapa, JSON.parse(t.corpo).imports); } catch { aviso(plano.pagina + ': o importmap não é um JSON válido'); } });
    const doMapa = (s) => { if (mapa[s]) return mapa[s]; const k = Object.keys(mapa).filter((x) => x.endsWith('/') && s.startsWith(x)).sort((a, b) => b.length - a.length)[0]; return k ? mapa[k] + s.slice(k.length) : null; };
    const base = { ...cfgVite(cfg, onde, aviso), plugins: [{ name: 'compor:entrada', enforce: 'pre',
      resolveId(s, de) { if (s === id) return '\0' + id; const alvo = doMapa(s) || s; if (remoto(alvo) && /^(https?:)?\/\//.test(alvo)) { externo = true; return { id: alvo, external: true }; } if (alvo !== s) return this.resolve(alvo.startsWith('/') ? path.join(raiz, alvo) : path.resolve(path.dirname(pag), alvo)); if (de === '\0' + id && /^\.{0,2}\//.test(s)) return this.resolve(s.startsWith('/') ? path.join(raiz, s) : path.resolve(path.dirname(pag), s)); return null; },
      load(x) { return x === '\0' + id ? (m.arquivo ? 'import ' + JSON.stringify(path.join(raiz, m.arquivo).split(path.sep).join('/')) : m.corpo) : null; } }] };
    const s = await build(mergeConfig(cfg.projetoVite || {}, mergeConfig(base, { build: { write: false, emptyOutDir: false, modulePreload: false, rolldownOptions: { input: id, output: { format: 'es', codeSplitting: false, entryFileNames: PASTA + '/modulo-[hash].js', assetFileNames: PASTA + '/[name]-[hash][extname]' } } } })));
    let tag = ''; for (const o of (Array.isArray(s) ? s[0] : s).output) {
      if (o.type === 'asset') { poe(o.fileName, o.source); if (/\.css$/.test(o.fileName)) tag = '<link vite-ignore rel="stylesheet" href="' + relAte(plano.pagina) + esc(o.fileName) + '">' + tag; continue; }
      const cod = moduloSolto(o.code, relAte(plano.pagina) + o.fileName, externo);
      if (externo) tag += '<script vite-ignore type="module">' + paraDentroDoHtml(cod) + '</script>';
      else if (cfg.empacotar === 'embutido') tag += '<script vite-ignore>document.addEventListener("DOMContentLoaded",function(){' + paraDentroDoHtml(cod) + '\n})</script>';
      else { const nome = PASTA + '/modulo-' + resumo(cod) + '.js'; poe(nome, cod); tag += '<script vite-ignore defer src="' + relAte(plano.pagina) + esc(nome) + '"></script>'; rel.pacotes.push({ nome, bytes: Buffer.byteLength(cod), arquivos: Object.keys(o.modules).filter((x) => !x.startsWith('\0')).map((x) => barra(path.relative(raiz, x))) }); }
    }
    return tag;
  }

  async function comporPagina(pagina) {
    const p = preparar(raiz, pagina, { soltos, ajustar }); planos.set(pagina, p); p.avisos.forEach(aviso);
    const itens = p.grupos.flatMap((g) => g.itens); diz('passo', `${pagina}: ${itens.length} scripts, ${p.estilos.length} folhas de estilo, ${p.modulos.length} módulos`);
    itens.filter((x) => x.invalido).forEach((x) => aviso(x.arquivo + ' ' + x.solto));
    const t = Date.now(), pac = empacotar(p.grupos, cfg, (txt, f) => (txt ? aviso(txt) : diz('parte', f)));
    diz('passo', `código junto em ${pac.length} ${pac.length === 1 ? 'arquivo' : 'arquivos'} (${((Date.now() - t) / 1000).toFixed(1).replace('.', ',')} s)`);
    const dir = relAte(pagina), cortes = [], embute = cfg.empacotar === 'embutido';
    p.grupos.forEach((g, ig) => {
      const tags = pac.filter((x) => x.grupo === ig).map((x) => {
        const nome = PASTA + '/' + x.nome; let cod = x.codigo;
        /* quem procura a própria tag precisa achar o caminho de antes */
        if (x.solto && !x.arquivos[0].includes('..') && /procura|currentScript|import\(\)|lista/.test(x.solto)) { poe(x.arquivos[0], cod); rel.pacotes.push({ nome: x.arquivos[0], bytes: Buffer.byteLength(cod), arquivos: x.arquivos, solto: x.solto }); return '<script vite-ignore' + (x.modo ? ' ' + x.modo : '') + ' src="' + dir + esc(x.arquivos[0]) + '"></script>'; }
        rel.pacotes.push({ nome: embute ? '(na página)' : nome, bytes: Buffer.byteLength(cod), arquivos: x.arquivos, ...(x.solto ? { solto: x.solto } : {}) });
        if (embute && !x.modo) { const k = 'COMPOR_BLOCO_' + blocos.size + '_'; blocos.set(k, paraDentroDoHtml(cod)); return '<script>/*' + k + '*/</script>'; }
        if (x.mapa && cfg.mapas) { poe(nome + '.map', JSON.stringify(x.mapa)); cod += '//# sourceMappingURL=' + x.nome + '.map\n'; }
        poe(nome, cod); return '<script vite-ignore' + (x.modo ? ' ' + x.modo : '') + ' src="' + dir + nome + '"></script>';
      });
      cortes.push([g.ini, g.fim, tags.join('\n')]);
    });
    if (cfg.fileUrl) for (let i = 0; i < p.modulos.length; i++) { const m = p.modulos[i]; if (m.at.src && !m.arquivo) continue; if ('data-compor-manter' in m.at) continue; cortes.push([m.ini, m.fim, (await moduloComum(p, m, planos.size + '-' + i))]); }
    p.original = { pedidos: 1 + itens.length + p.estilos.length + p.modulos.length, bytesJs: itens.reduce((n, x) => n + x.bytes, 0) };
    /* o que não é estilo já vai com o caminho de antes (a pasta é copiada): o Vite não precisa renomear */
    let h = p.html; const seguras = cfg.copiar === 'tudo';
    lerPagina(h).tags.forEach((x) => { if (x.nome === 'link' && (!cfg.juntarCss || (seguras && !/\bstylesheet\b/i.test(x.at.rel || '')))) cortes.push([x.ini + 5, x.ini + 5, ' vite-ignore']); });
    cortes.sort((a, b) => b[0] - a[0]).forEach(([i, f, s]) => { h = h.slice(0, i) + s + h.slice(f); });
    const prim = lerPagina(h).tags.find((x) => x.nome === 'script')?.ini ?? -1; const info = { em: new Date(t0).toISOString(), pacotes: 0, originais: {} };
    if (cfg.originais) { info.originais[pagina] = pagina.replace(/(\.html?)$/i, '.original$1'); if (cfg.sw === 'adaptar' && existe(path.join(raiz, cfg.arquivoSw))) info.originais[cfg.arquivoSw] = cfg.arquivoSw.replace(/(\.js)$/i, '.original$1'); }
    p.info = info; if (prim >= 0) h = h.slice(0, prim) + '<!--COMPOR_INICIO-->' + h.slice(prim);
    return h;
  }

  /** a página já montada pelo Vite: tira comentários, prepara para file:/// e embute o que foi pedido */
  function acabar(pagina, html, pacote) {
    const p = planos.get(pagina); html = String(html);
    if (cfg.limparHtml) { const c = lerPagina(html).comentarios.filter(([i, f]) => { const t = html.slice(i, f); return t !== '<!--COMPOR_INICIO-->' && !/^<!--\[if|^<!--<!\[endif/i.test(t); }); let r = '', pos = 0; for (const [i, f] of c) { r += html.slice(pos, i); pos = f; } html = (r + html.slice(pos)).replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n'); }
    if (cfg.fileUrl) html = html.replace(/<(link|script)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi, (m, n, a) => { const at = / crossorigin(?:="[^"]*")?/i; const u = /(?:href|src)="([^"]*)"/i.exec(a)?.[1]; return u && !remoto(u) ? '<' + n + a.replace(at, '') + '>' : m; });
    if (cfg.empacotar === 'embutido') html = html.replace(/<link\b[^>]*\brel="stylesheet"[^>]*>/gi, (m) => { const u = /href="([^"]+)"/.exec(m)?.[1], nome = u && !remoto(u) && path.posix.join(path.posix.dirname(pagina), u), a = nome && (pacote[nome]?.source ?? extras.get(nome)); if (!a) return m; delete pacote[nome]; extras.delete(nome); const d = u.replace(/[^/]*$/, ''); return '<style>' + String(a).replace(/url\((["']?)(?!data:|[a-z]+:|\/|#)/gi, (x, q) => 'url(' + q + d).replace(/<\/style/gi, '<\\/style') + '</style>'; });
    p.info.pacotes = lerPagina(html).tags.filter((t) => t.nome === 'script' && t.at.src).length;
    html = html.replace(/<(script|link) {2,}/g, '<$1 ').replace('<!--COMPOR_INICIO-->', () => inicio(cfg, p.info) + '\n'); if (/COMPOR_BLOCO_/.test(html)) html = html.replace(/\/\*(COMPOR_BLOCO_\d+_)\*\//g, (m, k) => blocos.get(k));
    if (cfg.sw === 'gerar' && !existe(path.join(raiz, cfg.arquivoSw)) && !/serviceWorker/.test(html)) html = html.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => '<script>if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol))addEventListener("load",function(){navigator.serviceWorker.register("' + relAte(pagina) + 'sw.js")})</script>\n</body>');
    const f = lerPagina(html).tags; p.composto = { pedidos: 1 + f.filter((t) => (t.nome === 'script' && t.at.src) || (t.nome === 'link' && /\bstylesheet\b/i.test(t.at.rel || ''))).length, bytesHtml: Buffer.byteLength(html) };
    return html;
  }

  return [{
    name: 'compor', enforce: 'pre',
    buildStart() { conferirSaida(saida); },
    transformIndexHtml: { order: 'pre', async handler(html, ctx) { return comporPagina(barra(path.relative(raiz, ctx.filename))); } }
  }, {
    name: 'compor:saida', enforce: 'post',
    generateBundle: { order: 'post', async handler(o, pacote) {
      for (const pg of cfg.entrada.map((x) => barra(path.normalize(x)))) { const a = pacote[pg]; if (!a) throw new Error('O Vite não devolveu a página ' + pg); a.source = acabar(pg, a.source, pacote); }
      for (const [n, d] of extras) this.emitFile({ type: 'asset', fileName: n, source: d });
      const h = Object.values(pacote).map((x) => x.fileName + resumo(x.type === 'asset' ? x.source : x.code)).concat([...extras].map(([n, d]) => n + resumo(d))).sort(); marca = resumo(h.join());
      cfg.ajustes.forEach((a) => { if (!usados.has(a) && existe(path.join(raiz, a.arquivo))) aviso('o ajuste em ' + a.arquivo + ' não achou o trecho e não foi feito' + (a.motivo ? ' (' + a.motivo + ')' : '')); });
      fs.mkdirSync(saida, { recursive: true }); fs.writeFileSync(path.join(saida, MARCA), '{}');   /* a marca vem antes: se algo parar no meio, a próxima composição sabe que a pasta é dela */
      for (const n of fs.readdirSync(saida)) if (n !== '.git' && n !== MARCA) fs.rmSync(path.join(saida, n), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } },
    writeBundle: { order: 'post', async handler() {
      const juntos = new Set(), entradas = new Set(planos.keys()); planos.forEach((p) => { p.grupos.forEach((g) => g.itens.forEach((x) => juntos.add(x.arquivo))); if (cfg.juntarCss) p.estilos.forEach((x) => 'media' in x.at || juntos.add(x.arquivo)); });
      const relSaida = dentro(raiz, saida) ? barra(path.relative(raiz, saida)) + '/' : null, fora = filtro([...cfg.excluir, ...(relSaida ? [relSaida, relSaida.slice(0, -1) + '.zip'] : []), 'tools/build/']);
      const antes = listar(raiz, fora), tinha = new Set(antes), escritos = new Set(listar(saida).filter((x) => x !== MARCA));
      if (cfg.copiar === 'tudo') {
        const L = antes.filter((a) => !entradas.has(a) && !escritos.has(a) && (cfg.originais || !juntos.has(a)) && !(a === cfg.arquivoSw && cfg.sw !== 'manter')); diz('passo', `copiando ${L.length} arquivos`);
        const pastas = new Set(L.map((a) => path.dirname(a))); for (const d of pastas) fs.mkdirSync(path.join(saida, d), { recursive: true });
        let k = 0; await Promise.all(Array.from({ length: 16 }, async () => { while (k < L.length) { const a = L[k++]; await fs.promises.copyFile(path.join(raiz, a), path.join(saida, a)); if (k % 200 === 0) diz('parte', k / L.length); } }));
      }
      const grava = (n, d) => { fs.mkdirSync(path.dirname(path.join(saida, n)), { recursive: true }); fs.writeFileSync(path.join(saida, n), d); };
      if (cfg.originais) planos.forEach((p) => { grava(p.info.originais[p.pagina], p.html); });
      const temSw = existe(path.join(raiz, cfg.arquivoSw)), agora = () => new Set(listar(saida).filter((x) => x !== MARCA));
      const novos = [...escritos].filter((x) => !tinha.has(x) && !x.endsWith('.map'));
      if (cfg.sw === 'adaptar' && temSw) {
        const o = fs.readFileSync(path.join(raiz, cfg.arquivoSw), 'utf8'), dep = agora();
        /* os originais levados só para leitura não entram na lista do que se guarda para uso sem internet */
        try { const r = adaptarSw(o, { existeAntes: (x) => existe(path.join(raiz, x)), existeDepois: (x) => entradas.has(x) || (dep.has(x) && (!juntos.has(x) || escritos.has(x))), novos, marca }); grava(cfg.arquivoSw, cfg.compactar === 'nada' ? r.codigo : '/* ' + marca + ' */' + compactar('sw.js', r.codigo, 'seguro').code); rel.sw = { listas: r.listas, tirados: r.tirados, postos: r.listas ? novos.length : 0, cache: r.cache }; if (!r.listas) aviso('o service worker não tem uma lista de arquivos que eu reconheça: só renovei a versão'); if (!r.cache) aviso('não achei o nome do cache no service worker; confira se ele troca de versão sozinho'); if (cfg.originais) grava(cfg.arquivoSw.replace(/(\.js)$/i, '.original$1'), o); } catch (e) { aviso(e.message + '; foi copiado sem mudança'); grava(cfg.arquivoSw, o); }
      } else if (cfg.sw === 'gerar') { if (temSw) { aviso('o projeto já tem um service worker: ele foi copiado, nenhum foi criado'); grava(cfg.arquivoSw, fs.readFileSync(path.join(raiz, cfg.arquivoSw))); } else grava('sw.js', swSimples(marca, ['./', ...[...entradas].map((x) => './' + x), ...novos.map((x) => './' + x)])); }
      if (cfg.nojekyll) grava('.nojekyll', ''); if (cfg.dominio) grava('CNAME', cfg.dominio + '\n'); if (cfg.pagina404) fs.copyFileSync(path.join(saida, [...entradas][0]), path.join(saida, '404.html'));
      if (cfg.cabecalhos === 'netlify') grava('_headers', '/' + PASTA + '/*\n  Cache-Control: public, max-age=31536000, immutable\n'); if (cfg.cabecalhos === 'apache') grava(PASTA + '/.htaccess', '<IfModule mod_headers.c>\nHeader set Cache-Control "public, max-age=31536000, immutable"\n</IfModule>\n');
      for (const a of cfg.listas) { const o = path.join(raiz, a); if (!existe(o)) { aviso('a lista ' + a + ' não existe'); continue; } const L = [...agora()].map((x) => [x, fs.statSync(path.join(saida, x)).size]), n = refazerLista(fs.readFileSync(o, 'utf8'), L, (x) => existe(path.join(raiz, x))); if (n) grava(a, n); else aviso('não reconheci a lista dentro de ' + a); }

      /* medidas: o que a abertura pede, antes e depois, também com gzip (é assim que os servidores costumam entregar) */
      const gz = promisify(zlib.gzip), pesa = async (base, L) => { let n = 0, z = 0; for (const a of L) { const f = path.join(base, a); if (!existe(f)) continue; const d = await fs.promises.readFile(f); n += d.length; z += (await gz(d, { level: 6 })).length; } return { bytes: n, gzip: z }; };
      diz('passo', 'medindo');
      for (const p of planos.values()) {
        const css = p.estilos.map((x) => x.arquivo), jsA = p.grupos.flatMap((g) => g.itens.map((x) => x.arquivo)), html = fs.readFileSync(path.join(saida, p.pagina), 'utf8'), pede = lerPagina(html).tags.map((t) => (t.nome === 'script' ? t.at.src : /\bstylesheet\b/i.test(t.at.rel || '') ? t.at.href : null)).filter((u) => u && !remoto(u)).map((u) => path.posix.join(path.posix.dirname(p.pagina), u.split(/[?#]/)[0]));
        rel.paginas[p.pagina] = { antes: { pedidos: p.original.pedidos, ...(await pesa(raiz, [p.pagina, ...css, ...jsA, ...p.modulos.map((m) => m.arquivo).filter(Boolean)])) }, depois: { pedidos: p.composto.pedidos, ...(await pesa(saida, [p.pagina, ...pede])) } };
      }
      if (cfg.comprimidos !== 'nao') { diz('passo', 'gerando cópias comprimidas'); const L = [...agora()].filter((x) => /\.(js|css|html|json|svg|txt|md|wasm|map|obj|mtl)$/i.test(x)), br = promisify(zlib.brotliCompress); let k = 0;
        await Promise.all(Array.from({ length: 4 }, async () => { while (k < L.length) { const a = path.join(saida, L[k++]), d = await fs.promises.readFile(a); if (d.length < 1024) continue; if (cfg.comprimidos !== 'brotli') await fs.promises.writeFile(a + '.gz', await gz(d, { level: 9 })); if (cfg.comprimidos !== 'gzip') await fs.promises.writeFile(a + '.br', await br(d, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: d.length } })); } })); }
      const fim = [...agora()]; rel.arquivos = { antes: antes.length, depois: fim.length, bytesAntes: antes.reduce((n, a) => n + fs.statSync(path.join(raiz, a)).size, 0), bytesDepois: fim.reduce((n, a) => n + fs.statSync(path.join(saida, a)).size, 0) };
      rel.marca = marca; rel.vite = versaoVite; rel.segundos = Math.round((Date.now() - t0) / 100) / 10; rel.em = new Date(t0).toISOString();
      grava(MARCA, JSON.stringify(rel));
      if (cfg.zip) { diz('passo', 'gerando o .zip'); rel.zip = { arquivo: saida + '.zip', bytes: await zipar(saida, fim, saida + '.zip', path.basename(saida) + '/') }; }
    } },
    api: { relatorio: rel, aviso }
  }];
}

/** a parte comum da configuração do Vite */
/* os avisos do Vite entram no relatório; um trecho de CSS inválido é pulado, como o navegador faz */
const registro = (aviso) => { const vistos = new Set(), limpa = (t) => String(t).replace(/\x1b\[[0-9;]*m/g, '').trim(), w = (t) => { t = limpa(t); if (/PLUGIN_TIMINGS|didn't resolve at build time/.test(t)) return; const c = /^\[lightningcss minify\] ([^\n]*)([\s\S]*)/.exec(t); aviso(c ? 'CSS com um trecho que o navegador ignora: ' + c[1] + (/^\s*(\d+)\s*\|(.*)\n\s*\|\s*\^/m.exec(c[2]) || [, , ''])[2].trim().replace(/^(.{0,90}).*$/, ' em "$1"') : t.split('\n').slice(0, 2).join(' ')); };
  return { info() {}, warn: w, warnOnce(t) { if (!vistos.has(t)) { vistos.add(t); w(t); } }, error: (t) => w(t), clearScreen() {}, hasErrorLogged: () => false, hasWarned: false }; };
export function cfgVite(cfg, { raiz, saida }, aviso = () => {}) {
  return {
    configFile: false, root: raiz, base: cfg.base || './', publicDir: false, logLevel: 'warn', clearScreen: false, css: { lightningcss: { errorRecovery: true } },
    customLogger: registro(aviso), envDir: cfg.configDoProjeto ? undefined : false,
    build: {
      outDir: saida, emptyOutDir: false, target: cfg.alvo, assetsDir: PASTA, assetsInlineLimit: cfg.embutirAte * 1024, cssCodeSplit: cfg.entrada.length > 1, cssMinify: cfg.compactarCss ? 'lightningcss' : false,
      minify: cfg.compactar === 'nada' || cfg.compactar === 'seguro' ? false : 'oxc', sourcemap: cfg.mapas, reportCompressedSize: false, chunkSizeWarningLimit: 1e6, modulePreload: cfg.fileUrl ? false : { polyfill: false },
      rolldownOptions: { output: { entryFileNames: PASTA + '/[name]-[hash].js', chunkFileNames: PASTA + '/[name]-[hash].js', assetFileNames: PASTA + '/[name]-[hash][extname]' } }
    }
  };
}
export async function configuracao(cfg, aqui, diz) {
  const onde = caminhos(cfg, aqui); conferirSaida(onde.saida);
  if (cfg.configDoProjeto) { const r = await loadConfigFromFile({ command: 'build', mode: 'production' }, undefined, onde.raiz); if (!r) throw new Error('O projeto não tem vite.config para usar.'); cfg.projetoVite = { plugins: r.config.plugins, resolve: r.config.resolve, define: r.config.define, css: r.config.css, publicDir: r.config.publicDir }; }
  const plugins = pluginCompor(cfg, onde, diz), base = cfgVite(cfg, onde, plugins[1].api.aviso); if (cfg.configDoProjeto) base.publicDir = 'public';
  const input = Object.fromEntries(cfg.entrada.map((e) => [barra(path.normalize(e)).replace(/\.html?$/i, '').replace(/\//g, '-'), path.join(onde.raiz, e)]));
  return { onde, relatorio: plugins[1].api.relatorio, vite: mergeConfig(cfg.projetoVite || {}, mergeConfig(base, { plugins, build: { rolldownOptions: { input } } })) };
}
export { tamanho };
