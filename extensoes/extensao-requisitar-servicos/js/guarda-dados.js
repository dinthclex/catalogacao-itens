/* =====================================================================================================================
 * extensao-znuny/js/guarda-dados.js — [342ª rodada, 12/11/2026] ONDE OS DADOS FICAM — window.GuardaDados342
 *
 * Pedido: "Como eu não tenho acesso ao servidor, deve ser possível fazer uma extensão para o navegador de modo que dê para adicionar este
 * recurso ao site."
 *
 * Causa: sem servidor, o inventário (PCs, impressoras, IP, MAC…) e o mapa escolhido precisam ficar guardados no próprio navegador.
 *
 * O que faz: uma só interface (ler / gravar / aoMudar) sobre o armazenamento disponível:
 *   • na extensão: chrome.storage.local (compartilhado entre a página do visualizador e o script injetado no Znuny);
 *   • [343ª] instalado no servidor do Znuny (pacote MapaInventario): o próprio Znuny guarda, igual para todos os atendentes;
 *   • fora dela (página aberta direto, file:///): localStorage, com try/catch; se nem isso houver, memória (vale até fechar a aba).
 *   • [344ª] dentro do app catalogacao-itens (Ver em 3D › 🧊 Modo simples, página aberta com ?app=1 num iframe): quem guarda é o APP — o
 *     inventário vai para o mapa aberto e os campos/preferências para as configurações do app; a conversa é por postMessage
 *     ({ cz342: 'ler' | 'gravar' } → { cz342: 'dado' }).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function (raiz) {
  'use strict';
  var PREFIXO = 'cz342.', ouvintes = [], memoria = {};
  var ext = null;
  try { if (raiz.chrome && raiz.chrome.storage && raiz.chrome.storage.local && raiz.chrome.runtime && raiz.chrome.runtime.id) ext = raiz.chrome.storage.local; } catch (e) { ext = null; }
  /* [343ª] "já faça uma versão para ser colocada dentro do servidor, podendo funcionar junto com o Znuny": instalado como pacote do Znuny, quem
   * guarda é o próprio Znuny (módulo AgentMapaInventario, um arquivo JSON por chave em var/mapa-inventario) — o inventário passa a ser o mesmo
   * para todos os atendentes. Vale na página do Znuny (Core.Config existe) e no visualizador aberto por ela (?servidor=1, lê o Core.Config do pai). */
  var srvAchado = null;
  function achaSrv() {   /* preguiçoso: no pacote do Znuny este arquivo carrega antes de o Core.Config ser preenchido */
    if (srvAchado || ext) return srvAchado;
    try {
      var W = (raiz.Core && raiz.Core.Config && raiz.Core.Config.Get) ? raiz : ((/[?&]servidor=1/.test(String(raiz.location && raiz.location.search)) && raiz.parent && raiz.parent !== raiz && raiz.parent.Core && raiz.parent.Core.Config) ? raiz.parent : null);
      if (W && W.Core.Config.Get('Baselink')) srvAchado = { base: function () { return String(W.Core.Config.Get('Baselink')); }, token: function () { return String(W.Core.Config.Get('ChallengeToken') || ''); }, versoes: {} };
    } catch (e0) { srvAchado = null; }
    return srvAchado;
  }
  function pedir(metodo, corpo) {
    var srv = achaSrv(), url = srv.base() + (metodo === 'GET' ? corpo : ''), op = { method: metodo, credentials: 'same-origin', headers: {} };
    if (metodo === 'POST') { op.headers['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8'; op.body = corpo; }
    return raiz.fetch(url, op).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  /* [344ª] "Deve ter um jeito de adicionar os dispositivos (aba 'Dispositivos' da extensão) no 'Ver em 3D'": embutido no app, o app guarda */
  var app = null;
  try { if (!ext && /[?&]app=1/.test(String(raiz.location && raiz.location.search)) && raiz.parent && raiz.parent !== raiz) app = { pend: {}, n: 0 }; } catch (e5) { app = null; }
  if (app) raiz.addEventListener('message', function (ev) {
    var m = ev.data; if (!m || typeof m !== 'object' || ev.source !== raiz.parent) return;
    if (m.cz342 === 'dado' && app.pend[m.id]) { var f = app.pend[m.id]; delete app.pend[m.id]; f(m.existe ? m.valor : undefined); }
    else if (m.cz342 === 'mudou' && m.chave) ouvintes.forEach(function (fn) { try { fn(m.chave, m.valor); } catch (e) { /* segue */ } });
  });
  var temLocal = false;
  if (!ext) { try { raiz.localStorage.setItem(PREFIXO + 't', '1'); raiz.localStorage.removeItem(PREFIXO + 't'); temLocal = true; } catch (e2) { temLocal = false; } }

  function ler(chave, padrao) {
    if (app) return new Promise(function (ok) {
      var id = ++app.n, feito = false, fim = function (v) { if (feito) return; feito = true; ok(v === undefined ? padrao : v); };
      app.pend[id] = fim; try { raiz.parent.postMessage({ cz342: 'ler', id: id, chave: chave }, '*'); } catch (e) { fim(undefined); }
      raiz.setTimeout(function () { delete app.pend[id]; fim(undefined); }, 2500);
    });
    var srv = app ? null : achaSrv();
    if (srv) return pedir('GET', 'Action=AgentMapaInventario;Subaction=Ler;Chave=' + encodeURIComponent(chave)).then(function (j) {
      if (j && j.Versao != null) srv.versoes[chave] = j.Versao;
      return (j && j.Existe && j.Dados !== undefined) ? j.Dados : padrao;
    }).catch(function () { try { var t = raiz.localStorage.getItem(PREFIXO + chave); return t == null ? padrao : JSON.parse(t); } catch (e) { return padrao; } });
    return new Promise(function (ok) {
      if (ext) { try { ext.get([PREFIXO + chave], function (r) { var v = r ? r[PREFIXO + chave] : undefined; ok(v === undefined ? padrao : v); }); } catch (e) { ok(padrao); } return; }
      if (temLocal) { try { var t = raiz.localStorage.getItem(PREFIXO + chave); ok(t == null ? padrao : JSON.parse(t)); } catch (e3) { ok(padrao); } return; }
      ok(Object.prototype.hasOwnProperty.call(memoria, chave) ? memoria[chave] : padrao);
    });
  }
  function gravar(chave, valor) {
    if (app) return new Promise(function (ok) { try { raiz.parent.postMessage({ cz342: 'gravar', chave: chave, valor: valor }, '*'); ok(true); } catch (e) { ok(false); } });
    var srv = achaSrv();
    if (srv) {
      try { raiz.localStorage.setItem(PREFIXO + chave, JSON.stringify(valor)); } catch (e) { /* cópia local é só reserva */ }
      return pedir('POST', 'Action=AgentMapaInventario&Subaction=Gravar&Chave=' + encodeURIComponent(chave) + '&ChallengeToken=' + encodeURIComponent(srv.token()) + '&Dados=' + encodeURIComponent(JSON.stringify(valor)))
        .then(function (j) { if (j && j.Versao != null) srv.versoes[chave] = j.Versao; return !!(j && j.Ok); }).catch(function () { return false; });
    }
    return new Promise(function (ok) {
      if (ext) { try { var o = {}; o[PREFIXO + chave] = valor; ext.set(o, function () { ok(!(raiz.chrome.runtime && raiz.chrome.runtime.lastError)); }); } catch (e) { ok(false); } return; }
      if (temLocal) { try { raiz.localStorage.setItem(PREFIXO + chave, JSON.stringify(valor)); ok(true); } catch (e3) { memoria[chave] = valor; ok(false); } return; }
      memoria[chave] = valor; ok(true);
    });
  }
  function aoMudar(fn) { ouvintes.push(fn); }
  try {
    if (ext && raiz.chrome.storage.onChanged) raiz.chrome.storage.onChanged.addListener(function (mud, area) {
      if (area !== 'local') return;
      Object.keys(mud).forEach(function (k) { if (k.indexOf(PREFIXO) === 0) ouvintes.forEach(function (f) { try { f(k.slice(PREFIXO.length), mud[k].newValue); } catch (e) { /* ouvinte com erro não derruba os outros */ } }); });
    });
    else if (temLocal) raiz.addEventListener('storage', function (e) { if (e.key && e.key.indexOf(PREFIXO) === 0) { var v; try { v = JSON.parse(e.newValue); } catch (x) { v = undefined; } ouvintes.forEach(function (f) { f(e.key.slice(PREFIXO.length), v); }); } });
  } catch (e4) { /* sem avisos de mudança */ }

  /* no servidor não há aviso de mudança: confere a versão do inventário a cada 20 s (outro atendente pode ter gravado) */
  if (!ext) raiz.setInterval(function () {
    var srv = achaSrv(); if (!srv || !ouvintes.length || (raiz.document && raiz.document.hidden)) return;
    pedir('GET', 'Action=AgentMapaInventario;Subaction=Versao;Chave=inventario').then(function (j) {
      if (!j || j.Versao == null || srv.versoes.inventario === undefined || j.Versao === srv.versoes.inventario) { if (j && j.Versao != null && srv.versoes.inventario === undefined) srv.versoes.inventario = j.Versao; return; }
      ler('inventario', []).then(function (v) { ouvintes.forEach(function (f) { try { f('inventario', v); } catch (e) { /* segue */ } }); });
    }).catch(function () { /* servidor fora do ar: tenta de novo depois */ });
  }, 20000);
  raiz.GuardaDados342 = { ler: ler, gravar: gravar, aoMudar: aoMudar };
  Object.defineProperty(raiz.GuardaDados342, 'onde', { get: function () { return app ? 'app' : ext ? 'extensao' : achaSrv() ? 'servidor' : temLocal ? 'navegador' : 'memoria'; } });
})(typeof window !== 'undefined' ? window : globalThis);
