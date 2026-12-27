// nucleo/pacotes.mjs: junta e compacta os scripts comuns, na ordem da página.
import { minifySync } from 'vite';
import { resumo } from './util.mjs';

const MODOS = {
  seguro: { compress: false, mangle: false },
  sintaxe: { compress: { keepNames: { function: true, class: true }, unused: false }, mangle: false },
  completo: { compress: { keepNames: { function: true, class: true }, unused: false }, mangle: { toplevel: false, keepNames: true } }
};
const LICENCA = /\/\*!|@license|@preserve/;
/** compacta um trecho; se o compactador recusar, segue o texto como estava */
export function compactar(nome, codigo, nivel, mapa) {
  if (nivel === 'nada') return { code: codigo.replace(/^[ \t]*\/\/[#@]\s*sourceMappingURL=.*$/gm, ''), map: null };
  const r = minifySync(nome, codigo, { sourceType: 'script', ...MODOS[nivel], codegen: { removeWhitespace: true, legalComments: LICENCA.test(codigo) ? 'inline' : 'none' }, sourcemap: !!mapa });
  if (r.errors?.length) throw new Error(nome + ': ' + r.errors[0].message);
  return r;
}
const nivelDe = (x, cfg) => (x.leTexto && (cfg.compactar === 'sintaxe' || cfg.compactar === 'completo') ? 'seguro' : cfg.compactar);

function textoDe(x, cfg) {
  if (x.solto) return x.invalido ? { code: x.codigo, map: null } : compactar(x.arquivo, x.codigo, nivelDe(x, cfg), cfg.mapas);
  let c = x.corpo;
  /* o corpo começa na mesma linha do original: os mapas de código continuam apontando para a linha certa */
  if (x.estrito) c = '(function(){' + c + '\n}).call(this);';
  if (cfg.isolarErros) c = 'try{' + c + '\n}catch(e){COMPOR_PRODUCAO.erro(e,' + JSON.stringify(x.arquivo) + ')}';
  return compactar(x.arquivo, c + '\n' + x.textoFuncoes, nivelDe(x, cfg), cfg.mapas);
}

/** grupos (de preparar-entrada) → pacotes prontos: { nome, codigo, mapa, arquivos, modo, grupo } */
export function empacotar(grupos, cfg, aviso = () => {}) {
  const alvo = cfg.empacotar === 'pacotes' ? cfg.tamanhoPacote * 1048576 : cfg.empacotar === 'nao' ? 0 : Infinity, saida = [], total = grupos.reduce((n, g) => n + g.itens.length, 0); let feitos = 0;
  grupos.forEach((g, ig) => {
    let p = null; const fecha = () => { if (p) saida.push(p); p = null; };
    for (const x of g.itens) {
      let r; try { r = textoDe(x, cfg); } catch (e) { r = { code: x.solto ? x.codigo : textoDe(x, { ...cfg, compactar: 'nada' }).code, map: null }; aviso(x.arquivo + ' foi sem compactar: ' + e.message); }
      const n = r.code.length, decl = [...x.lex, ...x.funcoes, ...x.vars];
      /* dois arquivos com o mesmo nome no topo: juntos seriam erro de sintaxe; separados, o navegador decide como no original */
      const choque = p && decl.find((d) => p.nomes.has(d) && (x.lex.includes(d) || p.nomes.get(d) === 'lex'));
      if (choque) aviso(x.arquivo + ' declara de novo "' + choque + '": foi para outro pacote');
      if (p && (x.solto || p.solto || choque || p.tam + n > alvo)) fecha();
      if (!p) p = { grupo: ig, modo: g.modo, solto: x.solto, tam: 0, nomes: new Map(), partes: [], itens: [] };
      p.itens.push(x); p.partes.push(r); p.tam += n; x.lex.forEach((d) => p.nomes.set(d, 'lex')); [...x.funcoes, ...x.vars].forEach((d) => p.nomes.has(d) || p.nomes.set(d, 'fun'));
      if (++feitos % 200 === 0) aviso(null, feitos / total);
    }
    fecha();
  });
  return saida.map((p, i) => {
    const lex = p.solto ? [] : [...new Set(p.itens.flatMap((x) => x.lex))];
    let codigo = lex.length ? 'let ' + lex.join(',') + ';\n' : '', linha = lex.length ? 1 : 0; const secoes = [];
    p.partes.forEach((r) => { if (r.map) secoes.push({ offset: { line: linha, column: 0 }, map: typeof r.map === 'string' ? JSON.parse(r.map) : r.map }); const t = r.code.replace(/\s+$/, '') + (p.partes.length > 1 ? '\n;\n' : '\n'); codigo += t; for (let k = 0; k < t.length; k++) if (t.charCodeAt(k) === 10) linha++; });
    const base = p.itens.length === 1 ? p.itens[0].arquivo.split('/').pop().replace(/\.js$/i, '').replace(/[^\w-]+/g, '-') : 'pacote-' + String(i + 1).padStart(String(saida.length).length, '0');
    return { nome: base + '-' + resumo(codigo) + '.js', codigo, mapa: secoes.length ? { version: 3, sections: secoes } : null, arquivos: p.itens.map((x) => x.arquivo), modo: p.modo, grupo: p.grupo, solto: p.solto };
  });
}

/** para pôr dentro de <script>…</script> sem que o texto feche a tag */
export const paraDentroDoHtml = (c) => c.replace(/<!--/g, '\\x3c!--').replace(/<(\/?script)(?=[\s/>])/gi, '\\x3c$1');
