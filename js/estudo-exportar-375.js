/* ============================================================================================================================================
 * js/estudo-exportar-375.js — [375ª rodada, lote I] "💾 EXPORTAR PÁGINA" EM TODOS OS MODOS DE ESTUDO (window.EstudoExportar375)
 *
 * Pedido literal: "Sobre o modo estudo de todos os objetos que possuem um modo estudo, devem ter um botão 'Exportar página'."
 *
 * Causa: o botão só era posto por Estudo320.janela (47 dos 160 itens de estudo). TV/monitor de tubo, rádio, placa de circuito, direção de
 *   veículos, cinematógrafo, IBM PC 5150 e os laboratórios (aeronaves, armas antigas, física…) têm janela própria e ficavam sem ele.
 *
 * O que faz: quando uma dessas janelas aparece no <body>, põe o mesmo botão antes do ✕ e entrega à exportação da 348ª/349ª uma descrição da
 *   janela (palco, controles, texto, abas). As quatro saídas são as mesmas: interativa (pasta ou arquivo único) e leve (animação gravada).
 *   Na direção de veículos, a página leve grava também as vistas (2D, 3D, moto, farol).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.EstudoExportar375) return;
  const CLASSES = ['eL357', 'radE', 'pcbE', 'dirE', 'crtE', 'cineE', 'dosE'], SEL = CLASSES.map((c) => '.' + c).join(',');
  function descrever(el) {
    const q = (s) => el.querySelector(s), abasEl = [...el.querySelectorAll('[data-aba]')], vistas = el.classList.contains('dirE') ? [...el.querySelectorAll('[data-vista]')] : [];
    const botao = (id) => (id.indexOf('vista:') === 0 ? vistas.find((b) => b.dataset.vista === id.slice(6)) : abasEl.find((b) => b.dataset.aba === id));
    const item = (b, id) => ({ id, rotulo: b.textContent.trim(), titulo: b.title });
    const api = {
      el, palco: q('.palco') || el,
      ctl: { querySelectorAll: () => [...el.querySelectorAll('.ctl label, .ctl button')].filter((x) => !x.hasAttribute('data-aba') && x.getClientRects().length) },
      get txtEl() { return q('.txt') || { innerHTML: '' }; },
      get aba() { const b = abasEl.find((x) => x.classList.contains('on')); return b ? b.dataset.aba : null; },
      mostrar(id) { const b = botao(id); if (b && !b.classList.contains('on')) b.click(); },
    };
    api.abas = vistas.map((b) => item(b, 'vista:' + b.dataset.vista)).concat(abasEl.map((b) => item(b, b.dataset.aba)));
    if (!api.abas.length) api.abas = [{ id: '', rotulo: 'Tela', titulo: '' }];
    return api;
  }
  function por(el) {
    if (!el.querySelector || el.querySelector('.x348') || !window.EstudoExportar348) return; const cab = el.querySelector('header, .cab'); if (!cab) return;
    const api = descrever(el), u = EstudoExportar348._ult(); if (u && Date.now() - u.t < 4000) api._origem349 = { tipo: u.tipo, i: u.i, rotulo: u.rotulo };
    const b = document.createElement('button'); b.type = 'button'; b.className = 'x348 bt'; b.textContent = '💾 Exportar página'; b.title = 'Exportar este modo estudo como página web independente (interativa ou leve; arquivo único .html ou pasta .zip)';
    const fechar = [...cab.querySelectorAll('button')].filter((x) => /✕/.test(x.textContent)).pop(); cab.insertBefore(b, fechar && fechar.parentNode === cab ? fechar : null);
    b.addEventListener('click', (e) => { e.stopPropagation(); EstudoExportar348.escolher(api, b); });
    el._estudo375 = api;
  }
  function ver(n) { if (n.nodeType === 1 && n.matches(SEL)) setTimeout(() => { if (n.isConnected) por(n); }, 0); }
  function iniciar() { new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(ver))).observe(document.body, { childList: true }); [...document.body.children].forEach(ver); }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
  window.EstudoExportar375 = { CLASSES, descrever, por };
})();
