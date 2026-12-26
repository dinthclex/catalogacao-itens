/* js/idb-liberar-1249.js — [v1249] CONEXÕES DO INDEXEDDB QUE NÃO DEIXAVAM EXCLUIR OS BANCOS (window.IdbLiberar1249)
 *
 * Problema relatado (17/12/2026): "Ao excluir os bancos do IndexedDB, em muitos deles, aparece a mensagem '⚠️ ⏳ sem resposta em 4 s (ocupado?)'."
 *
 * O QUE ESTAVA ACONTECENDO
 *  • Uns 15 módulos do app abrem o próprio banco (cache da galeria, prévias, mascote, acervo da biblioteca, histórico do buscador, pedaços dos
 *    mapas grandes, configurações espelhadas…) e guardam a conexão aberta para sempre, sem tratar o aviso "versionchange".
 *  • Excluir um banco (indexedDB.deleteDatabase) só termina quando TODAS as conexões com ele fecham. Como a conexão era da própria página e
 *    nunca fechava, a exclusão ficava pendurada ("bloqueada") até recarregar a página.
 *  • Enquanto há uma exclusão pendurada, o navegador põe na fila atrás dela QUALQUER nova abertura daquele banco — inclusive a leitura que a
 *    janela "🗄️ Bancos" faz logo depois de excluir para redesenhar a lista. Ela esperava 4 s e mostrava "⏳ sem resposta em 4 s (ocupado?)".
 *
 * O QUE ESTE ARQUIVO FAZ (carregado antes de qualquer script que abre banco)
 *  • Embrulha indexedDB.open: toda conexão aberta pelo app passa a fechar sozinha quando o navegador avisa "versionchange" (alguém quer
 *    excluir ou atualizar o banco) — a menos que o próprio módulo já trate esse aviso (o banco principal, js/db.js, já trata).
 *  • Anota quais bancos foram fechados assim (IdbLiberar1249.fechados): o módulo dono só reabre o banco ao recarregar a página (F5); a janela
 *    dos Bancos avisa isso com um botão "↻ Recarregar agora".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.IdbLiberar1249 || !window.indexedDB) return;
  const fab = window.indexedDB, abrirOrig = fab.open.bind(fab);
  const abertas = new Map();   /* nome → Set(conexões) */
  const fechados = new Set();
  function anotar(nome, db) {
    if (!abertas.has(nome)) abertas.set(nome, new Set());
    abertas.get(nome).add(db);
    const tirar = () => { const s = abertas.get(nome); if (s) { s.delete(db); if (!s.size) abertas.delete(nome); } };
    db.addEventListener('close', tirar);
    db.addEventListener('versionchange', () => {
      /* o módulo trata o aviso por conta própria (ex.: js/db.js fecha e reabre): não mexe */
      if (typeof db.onversionchange === 'function') { setTimeout(tirar, 0); return; }
      try { db.close(); } catch (e) { /* ignora */ }
      tirar(); fechados.add(nome);
      try { window.dispatchEvent(new CustomEvent('idb1249:fechado', { detail: { nome } })); } catch (e) { /* ignora */ }
    });
    const fecharOrig = db.close.bind(db);
    db.close = function () { tirar(); return fecharOrig(); };
  }
  fab.open = function (nome) {
    const r = abrirOrig.apply(null, arguments);
    try { r.addEventListener('success', () => { try { anotar(String(nome), r.result); } catch (e) { /* ignora */ } }); } catch (e) { /* ignora */ }
    return r;
  };
  window.IdbLiberar1249 = {
    fechados,
    /** quantas conexões desta página estão abertas com o banco */
    abertas: (nome) => (abertas.get(nome) ? abertas.get(nome).size : 0),
    lista: () => [...abertas].map(([n, s]) => [n, s.size]),
    /** fecha à força as conexões desta página com o banco (antes de excluí-lo) */
    fechar(nome) { const s = abertas.get(nome); if (!s) return 0; let n = 0; [...s].forEach((db) => { try { db.close(); n++; } catch (e) { /* ignora */ } }); if (n) fechados.add(nome); return n; },
  };
})();
