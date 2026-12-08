/* extensao-znuny/js/popup-mapa.js — [342ª rodada] janelinha do ícone da extensão: quantos dispositivos há e o atalho para abrir o mapa.
 * Pedido: "deve ser possível fazer uma extensão para o navegador de modo que dê para adicionar este recurso ao site".
 * JavaScript global puro; sem script embutido (regra das extensões). */
(function () {
  'use strict';
  window.GuardaDados342.ler('inventario', []).then(function (l) {
    var n = Array.isArray(l) ? l.length : 0, comIp = Array.isArray(l) ? l.filter(function (d) { return d && d.rede && d.rede.ip; }).length : 0;
    document.getElementById('conta').textContent = n ? n + ' dispositivo(s) no inventário, ' + comIp + ' com IP.' : 'Inventário vazio: abra o mapa e use “＋ Novo” ou importe uma planilha.';
  });
})();
/* [346ª] "O reconhecimento da URL pela extensão deve ser configurável (por exemplo https://catalogoservicos.ufrgs.br/atendimento/?Action=
 * AgentDashboard ou outra)." — lista de endereços: cada linha vira um padrão (endereço de página → a pasta dela + *), a permissão do site é
 * pedida aqui (precisa do clique) e o script de fundo (js/fundo.js) registra o script de conteúdo nesses padrões. */
(function () {
  'use strict';
  var API = typeof browser !== 'undefined' && browser.permissions ? browser : (typeof chrome !== 'undefined' ? chrome : null);
  var ta = document.getElementById('urls-lista'), bt = document.getElementById('urls-salvar'), est = document.getElementById('urls-estado');
  if (!API || !API.storage || !ta || !bt) return;
  function padrao(linha) {
    var t = String(linha || '').trim(); if (!t) return null;
    if (/^(\*|https?):\/\/[^/]+\/.*\*$/.test(t)) return t;
    try { var u = new URL(/^[a-z]+:\/\//i.test(t) ? t : 'https://' + t); if (!/^https?:$/.test(u.protocol)) return null; var pasta = u.pathname.replace(/[^/]*$/, ''); return u.protocol + '//' + u.host + pasta + '*'; } catch (e) { return null; }
  }
  var origem = function (p) { var m = /^(\*|https?):\/\/([^/]+)/.exec(p); return m ? m[1] + '://' + m[2] + '/*' : null; };
  function mostrar(lista, msg) {
    if (!lista.length) { est.textContent = msg || 'Nenhum endereço a mais.'; return; }
    Promise.all(lista.map(function (p) { return API.permissions.contains({ origins: [origem(p)] }).then(function (ok) { return (ok ? '✓ ' : '✗ sem permissão: ') + p; }, function () { return '✗ ' + p; }); }))
      .then(function (l) { est.textContent = (msg ? msg + ' ' : '') + l.join(' · '); });
  }
  API.storage.local.get('urlsZnuny346', function (r) { var l = Array.isArray(r && r.urlsZnuny346) ? r.urlsZnuny346 : []; ta.value = l.join('\n'); mostrar(l); if (l.length) document.getElementById('urls346').open = true; });
  bt.addEventListener('click', function () {
    var linhas = ta.value.split(/\n+/), lista = [], ruins = [];
    linhas.forEach(function (x) { if (!x.trim()) return; var p = padrao(x); if (p) { if (lista.indexOf(p) < 0) lista.push(p); } else ruins.push(x.trim()); });
    var origens = lista.map(origem).filter(function (o, i, a) { return o && a.indexOf(o) === i; });
    var pedir = origens.length ? API.permissions.request({ origins: origens }) : Promise.resolve(true);
    Promise.resolve(pedir).then(function (dado) {
      API.storage.local.set({ urlsZnuny346: lista }, function () {
        ta.value = lista.join('\n');
        try { API.runtime.sendMessage({ tipo: 'urls346' }, function () { mostrar(lista, (dado ? 'Salvo.' : 'Salvo, mas a permissão do site foi negada.') + (ruins.length ? ' Ignorados: ' + ruins.join(', ') + '.' : '') + ' Recarregue a página do Znuny.'); }); } catch (e) { mostrar(lista, 'Salvo.'); }
      });
    }, function (e) { est.textContent = 'Não deu para pedir a permissão: ' + (e && e.message || e); });
  });
})();
