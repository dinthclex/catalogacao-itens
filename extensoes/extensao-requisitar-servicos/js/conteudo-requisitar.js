/* =====================================================================================================================
 * extensao-requisitar-servicos/js/conteudo-requisitar.js — [343ª rodada, 13/11/2026] O QUE A EXTENSÃO FAZ NA PÁGINA DO IF
 *
 * Pedido: "Faça outra extensão para navegador separada desta que você já fez. Agora, baseada no site
 * https://www.if.ufrgs.br/if/informatica/requisitar-servicos." (…) "as telas devem ser dinâmicas para serem geradas de acordo com o mapa."
 *
 * Causa: a página lista os serviços em texto; quem pede não tem como apontar ONDE está o equipamento com problema.
 *
 * O que faz, só na página "Informática – Requisitar serviços": lê os serviços que a própria página oferece (cada painel da sanfona: título,
 * resumo e o endereço do botão "Solicitar serviço"), põe no alto a faixa "🗺️ Mostrar no mapa" e abre o assistente (página da extensão, num
 * quadro por cima), entregando a ele essa lista. Não altera nem envia nada: só lê a página.
 * JavaScript puro; sem dependências; roda no "mundo isolado" dos scripts de conteúdo.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.top !== window || window.__rs343) return; window.__rs343 = true;
  var api = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) ? chrome : null; if (!api) return;
  var URL_A = api.runtime.getURL('assistente.html'), ORIGEM = URL_A.replace(/\/assistente\.html.*$/, '');
  var el = function (tag, attrs, filhos) {
    var e = document.createElement(tag), k;
    if (attrs) for (k in attrs) { if (k === 'texto') e.textContent = attrs[k]; else if (k.slice(0, 2) === 'ao') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); }
    (filhos || []).forEach(function (f) { if (f != null) e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return e;
  };
  var limpo = function (t) { return String(t || '').replace(/\s+/g, ' ').trim(); };

  /* os serviços como a página os mostra agora: um por painel da sanfona que tenha botão para o Catálogo de Serviços */
  function lerServicos() {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll('.sow-accordion-panel'), function (p) {
      var tit = p.querySelector('.sow-accordion-title'), links = p.querySelectorAll('a[href*="CatalogoServicos"], a.su-button[href]'); if (!tit || !links.length) return;
      var corpo = p.querySelector('.sow-accordion-panel-content');
      Array.prototype.forEach.call(links, function (a) {
        out.push({ titulo: limpo(tit.textContent), botao: limpo(a.textContent), url: a.href, resumo: limpo(corpo ? corpo.textContent : '').slice(0, 260), ancora: p.getAttribute('data-anchor-id') || '' });
      });
    });
    if (!out.length) Array.prototype.forEach.call(document.querySelectorAll('a[href*="CatalogoServicos/servicos/acesso-servico"]'), function (a) { out.push({ titulo: limpo(a.textContent), botao: limpo(a.textContent), url: a.href, resumo: '', ancora: '' }); });
    return out;
  }

  var st = { fundo: null, quadro: null, pronto: false };
  function manda(m) { try { if (st.quadro && st.quadro.contentWindow) st.quadro.contentWindow.postMessage(m, ORIGEM); } catch (e) { /* ainda carregando */ } }
  function abrir() {
    if (!st.fundo) {
      st.quadro = el('iframe', { id: 'rs343-quadro', title: 'Requisitar serviços pelo mapa', src: URL_A + '?embutido=1' });
      var jan = el('div', { id: 'rs343-janela' }, [el('div', { id: 'rs343-cab' }, [el('span', { texto: '🗺️ Requisitar serviços de TI pelo mapa' }), el('button', { type: 'button', texto: '✕ fechar', aoclick: fechar })]), st.quadro]);
      st.fundo = el('div', { id: 'rs343-fundo', aoclick: function (e) { if (e.target === st.fundo) fechar(); } }, [jan]);
      document.body.appendChild(st.fundo);
    }
    st.fundo.classList.add('rs343-aberto');
    if (st.pronto) manda({ rs343: 'servicos', servicos: lerServicos(), pagina: location.href });
  }
  function fechar() { if (st.fundo) st.fundo.classList.remove('rs343-aberto'); }
  window.addEventListener('message', function (ev) {
    if (ev.origin !== ORIGEM || !st.quadro || ev.source !== st.quadro.contentWindow) return;
    var m = ev.data; if (!m || typeof m !== 'object') return;
    if (m.rs343 === 'pronto') { st.pronto = true; manda({ rs343: 'servicos', servicos: lerServicos(), pagina: location.href }); }
    else if (m.rs343 === 'fechar') fechar();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && st.fundo && st.fundo.classList.contains('rs343-aberto')) fechar(); });

  var onde = document.querySelector('.entry-content') || document.querySelector('article') || document.querySelector('#content') || document.body;
  if (!document.getElementById('rs343-faixa')) {
    var faixa = el('div', { id: 'rs343-faixa' }, [el('span', { texto: 'Não sabe qual serviço pedir? Aponte no mapa o prédio, a sala e o equipamento com problema: a descrição do pedido sai pronta.' }), el('button', { type: 'button', id: 'rs343-abrir', texto: '🗺️ Mostrar no mapa', aoclick: abrir })]);
    onde.insertBefore(faixa, onde.firstChild);
  }
})();
