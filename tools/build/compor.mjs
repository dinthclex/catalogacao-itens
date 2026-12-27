#!/usr/bin/env node
// compor.mjs: a composição pelo terminal.  node compor.mjs --ajuda
import path from 'node:path';
import readline from 'node:readline/promises';
import './comum/opcoes.js';
import { compor, analisar, lerPerfil, listarPerfis, AQUI } from './nucleo/compor.mjs';
import { tamanho } from './nucleo/util.mjs';

const C = globalThis.COMPOR, cor = process.stdout.isTTY && !process.env.NO_COLOR, p = (n, t) => (cor ? '\x1b[' + n + 'm' + t + '\x1b[0m' : t);
function ajuda() {
  console.log('Uso: node compor.mjs [--perfil=nome] [opções]\n\n  --perfil=nome       perfil da pasta projetos (padrão: catalogacao-itens; "nenhum" para começar do zero)\n  --analisar          só olha o projeto, sem gravar nada\n  --menu              pergunta as opções principais\n  --servir            no fim, abre um servidor local com o resultado\n  --perfis            lista os perfis\n\nPerfis: ' + listarPerfis().map((x) => x.id).join(', ') + '\n');
  C.GRUPOS.forEach((g) => { console.log(p(1, g.rotulo)); C.OPCOES.filter((o) => o.grupo === g.id).forEach((o) => { const v = o.tipo === 'sim' ? 'sim|nao' : o.tipo === 'escolha' ? o.escolhas.map((e) => e[0]).join('|') : o.tipo === 'lista' ? 'a,b,c' : o.tipo; console.log('  --' + C.kebab(o.id) + '=' + v + '\n      ' + o.texto + ' Padrão: ' + (Array.isArray(o.padrao) ? o.padrao.join(',') || 'vazio' : o.padrao === true ? 'sim' : o.padrao === false ? 'nao' : o.padrao || 'vazio')); }); console.log(''); });
}
function lerArgs(L) {
  const r = {}, x = {}, por = {}; C.OPCOES.forEach((o) => { por[C.kebab(o.id)] = o; });
  for (let i = 0; i < L.length; i++) {
    const m = /^--([^=]+)(?:=([\s\S]*))?$/.exec(L[i]); if (!m) throw new Error('Não entendi "' + L[i] + '". Use --ajuda.'); let [, k, v] = m;
    if (/^(ajuda|help|menu|servir|analisar|perfis|perfil)$/.test(k)) { if (k === 'perfil' && v === undefined) v = L[++i]; x[k === 'help' ? 'ajuda' : k] = v ?? true; continue; }
    let o = por[k]; if (!o && k.startsWith('sem-') && por[k.slice(4)]?.tipo === 'sim') { o = por[k.slice(4)]; v = 'nao'; } if (!o) throw new Error('Opção desconhecida: --' + k + '. Use --ajuda.');
    if (v === undefined) { if (o.tipo === 'sim') v = 'sim'; else v = L[++i]; if (v === undefined) throw new Error('Falta o valor de --' + k); } r[o.id] = C.converter(o.id, v);
  }
  return { r, x };
}
async function menu(cfg) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try { console.log('Enter mantém o valor entre colchetes.\n');
    for (const id of ['projeto', 'saida', 'fileUrl', 'empacotar', 'tamanhoPacote', 'compactar', 'originais', 'sw', 'comprimidos', 'zip', 'conferir']) {
      const o = C.POR_ID[id]; if (o.depende && cfg[o.depende[0]] !== o.depende[1]) continue; const mostra = (v) => (v === true ? 'sim' : v === false ? 'nao' : v);
      console.log(p(1, o.rotulo) + ': ' + o.texto); if (o.tipo === 'escolha') o.escolhas.forEach((e) => console.log('   ' + e[0] + ': ' + e[1] + (e[2] ? '. ' + e[2] : '')));
      for (;;) { const v = (await rl.question('  [' + mostra(cfg[id]) + '] ')).trim(); if (!v) break; try { cfg[id] = C.converter(id, v); break; } catch (e) { console.log('  ' + e.message); } } console.log('');
    } } finally { rl.close(); } return cfg;
}
const num = (n) => n.toLocaleString('pt-BR');
function mostrar(r) {
  console.log('');
  Object.entries(r.paginas).forEach(([pg, x]) => { console.log(p(1, pg)); console.log('  pedidos ao abrir:      ' + num(x.antes.pedidos) + ' → ' + p(32, num(x.depois.pedidos))); console.log('  código e estilos:      ' + tamanho(x.antes.bytes) + ' → ' + p(32, tamanho(x.depois.bytes))); console.log('  o mesmo, com gzip:     ' + tamanho(x.antes.gzip) + ' → ' + p(32, tamanho(x.depois.gzip))); });
  console.log('  pasta inteira:         ' + num(r.arquivos.antes) + ' arquivos (' + tamanho(r.arquivos.bytesAntes) + ') → ' + num(r.arquivos.depois) + ' (' + tamanho(r.arquivos.bytesDepois) + ')');
  if (r.sw?.cache) console.log('  service worker:        ' + r.sw.tirados + ' endereços trocados por ' + r.sw.postos + '; cache ' + r.sw.cache);
  if (r.navegador) { const n = r.navegador; console.log('  no ' + n.navegador + ':  original ' + num(n.original.ms) + ' ms, composto ' + num(n.composto.ms) + ' ms até a página montar; erros ' + n.original.erros + ' → ' + n.composto.erros); }
  if (r.zip) console.log('  zip:                   ' + r.zip.arquivo + ' (' + tamanho(r.zip.bytes) + ')');
  if (r.avisos.length) { console.log('\n' + p(33, 'Avisos')); r.avisos.forEach((a) => console.log('  - ' + a)); }
  if (r.falhas.length) { console.log('\n' + p(31, 'A conferência achou problemas')); r.falhas.forEach((a) => console.log('  - ' + a)); }
  console.log('\n' + (r.falhas.length ? p(31, 'Terminou com problemas') : p(32, 'Pronto')) + ' em ' + String(r.segundosTotal).replace('.', ',') + ' s. Resultado em:\n  ' + r.saida + (r.fileUrl ? '\nAbra o index.html de lá com duplo clique, ou publique essa pasta.' : '\nPublique essa pasta ou abra por um servidor (--servir).'));
}
try {
  const { r, x } = lerArgs(process.argv.slice(2));
  if (x.ajuda) ajuda(); else if (x.perfis) listarPerfis().forEach((q) => console.log(q.id + ': ' + q.nome + '. ' + q.descricao));
  else {
    /* caminhos digitados no terminal contam a partir da pasta em que a pessoa está */
    if (r.projeto !== undefined) r.projeto = path.resolve(r.projeto);
    const semPerfil = x.perfil === undefined && r.projeto !== undefined && r.projeto !== path.resolve(AQUI, '../..'); let cfg = C.juntar(lerPerfil(x.perfil ?? (semPerfil ? 'nenhum' : 'catalogacao-itens')), r);
    if (x.menu) cfg = await menu(cfg);
    if (x.analisar) { const a = analisar(cfg); console.log(`${a.raiz}\n${num(a.arquivos)} arquivos, ${tamanho(a.bytes)}\n${a.pagina}: ${num(a.scripts)} scripts (${tamanho(a.bytesScripts)}), ${a.estilos} folhas de estilo, ${a.modulos} módulos`); a.soltos.forEach((s) => console.log('  fica de fora dos pacotes: ' + s.arquivo + ' (' + s.motivo + ')')); a.avisos.forEach((s) => console.log('  aviso: ' + s)); a.sugestoes.forEach((s) => console.log('  sugestão: ' + s.texto + '  ' + C.argumentos({ ...C.padroes(), ...s.opcoes }).join(' '))); } else {
      let barra = false; const limpa = () => { if (barra) { process.stdout.write('\r\x1b[K'); barra = false; } };
      const res = await compor(cfg, (t, v) => { if (t === 'parte') { if (cor) { process.stdout.write('\r  ' + Math.round(v * 100) + '%'); barra = true; } return; } limpa(); if (t === 'inicio') console.log('Compondo ' + v.raiz); else if (t === 'passo') console.log('  ' + v); });
      limpa(); mostrar(res); if (res.falhas.length) process.exitCode = 2;
      if (x.servir) { const { servirPasta } = await import('./nucleo/servir.mjs'); const s = await servirPasta(res.saida); console.log('\nNo ar em ' + s.url + '  (Ctrl+C para parar)'); }
    }
  }
} catch (e) { console.error('\n' + p(31, 'Não deu para compor: ') + String(e?.message || e).replace(/\x1b\[[0-9;]*m/g, '')); process.exitCode = 1; }
