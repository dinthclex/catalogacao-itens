// preparar-entrada.mjs: lê a página inicial, acha os scripts e estilos na ordem e diz, para cada script, como ele pode ser juntado.
// A lista vem sempre da página; nada é fixado aqui. Também roda sozinho:  node preparar-entrada.mjs [--projeto=pasta]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseSync } from 'vite';
import { existe, dentro, barra } from './nucleo/util.mjs';

/* ---------- página ---------- */
const TAG = /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea|title|xmp|noscript|template)\b((?:[^>"']|"[^"]*"|'[^']*')*)>|<link\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
export function atributos(t) {
  const r = {}; const re = /([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g; let m;
  while ((m = re.exec(t || ''))) r[m[1].toLowerCase()] = (m[2] ?? m[3] ?? m[4] ?? '').replace(/&amp;/g, '&');
  return r;
}
/** percorre a página: devolve as tags <script> e <link>, os comentários e onde cada um começa e termina */
export function lerPagina(html) {
  const tags = [], comentarios = []; let m, noTemplate = 0; TAG.lastIndex = 0;
  while ((m = TAG.exec(html))) {
    if (m[0].startsWith('<!--')) { comentarios.push([m.index, TAG.lastIndex]); continue; }
    const nome = (m[1] || 'link').toLowerCase();
    if (nome === 'link') { tags.push({ nome, ini: m.index, fim: TAG.lastIndex, at: atributos(m[3]) }); continue; }
    if (nome === 'noscript' || nome === 'template') { const f = html.toLowerCase().indexOf('</' + nome, TAG.lastIndex); if (f > 0) { let c; const re = /<!--[\s\S]*?-->/g; re.lastIndex = TAG.lastIndex; while ((c = re.exec(html)) && c.index < f) comentarios.push([c.index, re.lastIndex]); TAG.lastIndex = f; noTemplate++; } continue; }
    const fecha = new RegExp('</' + nome + '\\s*>', 'gi'); fecha.lastIndex = TAG.lastIndex; const f = fecha.exec(html);
    const fim = f ? fecha.lastIndex : html.length;
    if (nome === 'script') tags.push({ nome, ini: m.index, fim, at: atributos(m[2]), corpo: html.slice(TAG.lastIndex, f ? f.index : html.length) });
    TAG.lastIndex = fim;
  }
  return { tags, comentarios };
}
export const remoto = (u) => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(u);
/** endereço da página → caminho no projeto (null se for remoto, sair da pasta ou não existir) */
export function local(raiz, pagina, url) {
  if (!url || remoto(url) || url.startsWith('#')) return null;
  let u = url.split(/[?#]/)[0]; try { u = decodeURIComponent(u); } catch { /* fica como está */ }
  const abs = u.startsWith('/') ? path.join(raiz, u) : path.resolve(raiz, path.dirname(pagina), u);
  return dentro(raiz, abs) && existe(abs) ? barra(path.relative(raiz, abs)) : null;
}
const JS = /^(?:|text\/javascript|application\/javascript|text\/ecmascript|application\/ecmascript)$/i;

/* ---------- script ---------- */
const nomes = (p, r = []) => { if (!p) return r; switch (p.type) { case 'Identifier': r.push(p.name); break; case 'ObjectPattern': p.properties.forEach((x) => nomes(x.type === 'RestElement' ? x.argument : x.value, r)); break; case 'ArrayPattern': p.elements.forEach((x) => nomes(x, r)); break; case 'AssignmentPattern': nomes(p.left, r); break; case 'RestElement': nomes(p.argument, r); break; default: } return r; };
/* lê o texto de funções em tempo de execução: encurtar nomes ou reescrever poderia quebrar */
const LE_TEXTO = /\.toString\(\s*\)|\.toString\.call\(/;

/** Um script comum depende de regras que mudam quando dois viram um só:
 *   - const, let e class do topo valem para a página toda, mas, no mesmo arquivo, usar um deles antes da linha dele é erro (entre arquivos
 *     separados, typeof respondia "undefined"). Aqui o nome é declarado no início do pacote e a linha vira uma atribuição;
 *   - 'use strict' no topo passaria a valer para os vizinhos. O arquivo vai dentro de uma função;
 *   - um erro no meio parava só aquele arquivo. Cada um fica no seu try.
 * O que não dá para resolver assim fica num arquivo próprio, com o motivo. */
export function examinar(arquivo, codigo) {
  if (codigo.charCodeAt(0) === 0xfeff) codigo = codigo.slice(1);
  const nome = arquivo.split('/').pop(), r = { arquivo, bytes: Buffer.byteLength(codigo), codigo, lex: [], funcoes: [], vars: [], solto: null, leTexto: LE_TEXTO.test(codigo) };
  if (/\bdocument\s*\.\s*currentScript\b/.test(codigo)) r.solto = 'usa document.currentScript para se achar na página';
  else if (/getElementsByTagName\(\s*['"]script|document\.scripts|querySelector(?:All)?\(\s*['"`]script/.test(codigo) && new RegExp(nome.replace(/[.\\]/g, '\\\\?\\.')).test(codigo.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, ''))) r.solto = 'procura a própria tag <script> pelo nome';
  else if (/\bimport\s*\(\s*['"`]\.{1,2}\//.test(codigo)) r.solto = 'usa import() com caminho relativo ao próprio arquivo';
  let a; try { a = parseSync(arquivo, codigo, { sourceType: 'script' }); } catch (e) { a = { errors: [e] }; }
  if (a.errors?.length) { r.solto = 'tem erro de sintaxe: ' + String(a.errors[0].message).split('\n')[0]; r.invalido = true; return r; }
  const corpo = a.program.body, cortes = []; let estrito = false;
  for (const n of corpo) {
    if (n.type === 'ExpressionStatement' && n.directive === 'use strict') estrito = true;
    else if (n.type === 'VariableDeclaration' && n.kind === 'var') n.declarations.forEach((d) => nomes(d.id, r.vars));
    else if (n.type === 'VariableDeclaration') {
      if (n.kind !== 'let' && n.kind !== 'const') { r.solto = r.solto || 'usa uma declaração que não pode ser movida'; continue; }
      n.declarations.forEach((d) => nomes(d.id, r.lex));
      cortes.push([n.start, n.declarations[0].start, ';']);
      n.declarations.forEach((d) => { if (!d.init) cortes.push([d.end, d.end, '=undefined']); else if (d.id.type === 'ObjectPattern') { cortes.push([d.start, d.start, '(']); cortes.push([d.end, d.end, ')']); } });
      if (codigo[n.end - 1] !== ';') cortes.push([n.end, n.end, ';']);
    } else if (n.type === 'ClassDeclaration') { r.lex.push(n.id.name); cortes.push([n.start, n.start, ';' + n.id.name + '=']); cortes.push([n.end, n.end, ';']); } else if (n.type === 'FunctionDeclaration') { r.funcoes.push(n.id.name); cortes.push([n.start, n.end, null]); }
  }
  r.estrito = estrito;
  if (estrito && (r.funcoes.length || r.vars.length)) r.solto = r.solto || "tem 'use strict' no topo e declara funções ou variáveis da página";
  if (r.solto) return r;
  let pos = 0, txt = '', fun = '';
  for (const [i, f, t] of cortes) { txt += codigo.slice(pos, i); if (t === null) { fun += codigo.slice(i, f) + '\n'; txt += codigo.slice(i, f).replace(/[^\n]+/g, ''); } else txt += t; pos = f; }
  r.corpo = txt + codigo.slice(pos); r.textoFuncoes = fun; return r;
}

/** o plano de uma página: trechos de scripts seguidos (com só espaço ou comentário entre eles), estilos e avisos */
export function preparar(raiz, pagina, { soltos = () => false, ajustar = (a, t) => t, original = false } = {}) {
  const html = fs.readFileSync(path.join(raiz, pagina), 'utf8'), { tags, comentarios } = lerPagina(html), avisos = [];
  const vazio = (a, b) => { let t = '', p = a; for (const [i, f] of comentarios) { if (f <= a || i >= b) continue; t += html.slice(p, i); p = f; } return !(t + html.slice(p, b)).trim(); };
  const grupos = [], estilos = [], modulos = [], fixos = []; let g = null, ult = -1;
  for (const t of tags) {
    if (t.nome === 'link') { if (/\bstylesheet\b/i.test(t.at.rel || '')) { const c = local(raiz, pagina, t.at.href); if (c) estilos.push({ ...t, arquivo: c }); } continue; }
    const tipo = (t.at.type || '').trim();
    if (/^module$/i.test(tipo)) { modulos.push({ ...t, arquivo: t.at.src ? local(raiz, pagina, t.at.src) : null }); if (g) g = null; continue; }
    if (!JS.test(tipo)) continue;
    if (t.at.src === undefined) { if (g && !vazio(ult, t.ini)) g = null; if (g) g = null; continue; }
    const c = local(raiz, pagina, t.at.src);
    if (!c) { if (!remoto(t.at.src)) avisos.push('a página pede ' + t.at.src + ', que não existe'); else fixos.push(t.at.src); g = null; continue; }
    const extras = Object.keys(t.at).filter((k) => k !== 'src' && k !== 'type' && k !== 'charset'), modo = extras.length === 1 && 'defer' in t.at ? 'defer' : '';
    if (extras.length && !modo) { g = null; if (!('nomodule' in t.at)) avisos.push(c + ' fica como está: a tag tem ' + extras.join(', ')); fixos.push(c); continue; }
    if (!g || g.modo !== modo || !vazio(ult, t.ini)) { g = { modo, itens: [], ini: t.ini, fim: t.fim }; grupos.push(g); }
    let codigo = fs.readFileSync(path.join(raiz, c), 'utf8'); if (!original) codigo = ajustar(c, codigo);
    const x = examinar(c, codigo); if (!x.solto && soltos(c)) x.solto = 'está na lista dos que ficam de fora';
    x.ini = t.ini; x.fim = t.fim; g.itens.push(x); g.fim = ult = t.fim;
  }
  return { pagina, html, comentarios, grupos, estilos, modulos, fixos, avisos };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const p = process.argv.slice(2).map((x) => /^--projeto=(.*)$/.exec(x)).find(Boolean), raiz = path.resolve(import.meta.dirname, p ? p[1] : '../..');
  const r = preparar(raiz, 'index.html'), L = r.grupos.flatMap((g) => g.itens), so = L.filter((x) => x.solto);
  console.log(`${L.length} scripts em ${r.grupos.length} trechos, ${r.estilos.length} folhas de estilo, ${r.modulos.length} módulos.`);
  console.log(`${L.filter((x) => x.lex.length).length} declaram nomes da página (const, let, class); ${L.filter((x) => x.leTexto).length} leem o texto de funções.`);
  so.forEach((x) => console.log('  de fora: ' + x.arquivo + ' (' + x.solto + ')')); r.avisos.forEach((x) => console.log('  aviso: ' + x));
}
