/* js/previa-exportacao.js — modo "pré-visualização" do app, usado dentro da janela 📦 Exportar versão do app › 🔬 Detalhada.
 *
 * [303ª] NOVO — pedido verbatim: "Sobre poder exportar uma versão do app, deve haver a versão simples (que é a atual) e a
 * versão detalhada (em que se pode ativar/desativar todos os botões de todas as telas do app e poder ter uma
 * pré-visualização de como vai ficar o app com o que foi marcado, ou seja, como aparecerá na tela ao ser carregado no
 * navegador)."
 *
 * A pré-visualização é o PRÓPRIO app (index.html) aberto num <iframe> com ?previaExportacao=1&f=<funcionalidades>&ap=<apoio>.
 * Este arquivo é o 1º <script> do index.html e, só nesse modo:
 *  - isola os dados: localStorage/sessionStorage viram memória (começam vazios — como uma instalação nova) e todo banco
 *    IndexedDB aberto ganha o sufixo "__previa" (o principal é apagado a cada abertura). Nada do que se faz na prévia
 *    toca nos patrimônios, mapas e configurações de verdade;
 *  - não envia nada a servidor nenhum (POST/PUT/PATCH/DELETE, XHR e sendBeacon respondem "indisponível");
 *  - guarda a seleção em window.__PREVIA_EXPORTACAO (lida por js/modulos-app.js no lugar de FUNCIONALIDADES_ATIVAS);
 *  - marca <html class="previa-exportacao">.
 * Os botões escondidos e o modo "escolher botões" chegam por postMessage (js/personalizar-botoes.js).
 * Fora desse modo, não faz nada. Funciona em file:/// (só <script> comum).
 */
(function () {
  'use strict';
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { return; }
  if (q.get('previaExportacao') !== '1') return;

  /** Storage em memória (mesma interface do localStorage). */
  function memoria() {
    var d = Object.create(null);
    var s = {
      getItem: function (k) { k = String(k); return k in d ? d[k] : null; },
      setItem: function (k, v) { d[String(k)] = String(v); },
      removeItem: function (k) { delete d[String(k)]; },
      clear: function () { Object.keys(d).forEach(function (k) { delete d[k]; }); },
      key: function (i) { return Object.keys(d)[i] || null; },
    };
    Object.defineProperty(s, 'length', { get: function () { return Object.keys(d).length; } });
    return s;
  }
  ['localStorage', 'sessionStorage'].forEach(function (nome) {
    var m = memoria();
    try { Object.defineProperty(window, nome, { configurable: true, get: function () { return m; } }); } catch (e) { /* segue com o de verdade */ }
  });

  // IndexedDB: todo banco aberto na prévia ganha "__previa"; o principal começa vazio a cada abertura
  try {
    var F = window.IDBFactory && IDBFactory.prototype;
    if (F && !F.__previa303) {
      var abrir = F.open, apagar = F.deleteDatabase;
      F.open = function (nome, versao) { return versao === undefined ? abrir.call(this, nome + '__previa') : abrir.call(this, nome + '__previa', versao); };
      F.deleteDatabase = function (nome) { return apagar.call(this, nome + '__previa'); };
      F.__previa303 = true;
      apagar.call(indexedDB, 'catalogacao_itens_db__previa');
    }
  } catch (e) { /* sem IndexedDB */ }

  // nada sai da prévia para um servidor: envios (POST/PUT/PATCH/DELETE e sendBeacon) respondem "indisponível" sem ir à rede
  try {
    var fetchOrig = window.fetch;
    if (fetchOrig) window.fetch = function (url, op) {
      var m = String((op && op.method) || (url && url.method) || 'GET').toUpperCase();
      if (m !== 'GET' && m !== 'HEAD') return Promise.resolve(new Response('', { status: 503, statusText: 'pre-visualizacao' }));
      return fetchOrig.apply(this, arguments);
    };
    var X = window.XMLHttpRequest && XMLHttpRequest.prototype;
    if (X) {
      var abrirX = X.open, enviarX = X.send;
      X.open = function (m) { this.__previaBloqueado = !/^(GET|HEAD)$/i.test(String(m || 'GET')); return abrirX.apply(this, arguments); };
      X.send = function () { if (this.__previaBloqueado) { var x = this; setTimeout(function () { try { x.dispatchEvent(new Event('error')); } catch (e) { /* ignora */ } }, 0); return; } return enviarX.apply(this, arguments); };
    }
    if (navigator.sendBeacon) navigator.sendBeacon = function () { return false; };
  } catch (e) { /* segue */ }

  /* [305ª] padrões já definidos no exportador ("📌 Definir padrões") chegam pelo nome do <iframe> (lido na hora, antes do app subir; funciona em file:///):
     a prévia abre com eles, como a versão exportada abrirá (js/db.js _padroesApp) */
  try { if (String(window.name || '').indexOf('padroes305:') === 0) { window.__PADROES_PREVIA = JSON.parse(window.name.slice(11)) || null; } } catch (e) { /* nome inválido */ }
  try { var h = String(location.hash || ''); if (!window.__PADROES_PREVIA && h.indexOf('#padroes305=') === 0) window.__PADROES_PREVIA = JSON.parse(decodeURIComponent(h.slice(12))) || null; } catch (e) { /* fragmento inválido */ }   /* em file:/// o nome do iframe se perde; o fragmento não */

  var lista = function (k) { return (q.get(k) || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
  window.__PREVIA_EXPORTACAO = { funcs: lista('f'), apoio: lista('ap') };
  try { document.documentElement.classList.add('previa-exportacao'); } catch (e) { /* sem DOM */ }
})();
