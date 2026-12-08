/* =====================================================================================================================
 * js/arrastar-rolagem.js — [284ª rodada, 24/10/2026] CLICAR E ARRASTAR PARA ROLAR linhas de botões com sobra (no PC), no app inteiro.
 *
 * Pedido: "As linhas de botões que têm overflow (com o destaque esbranquiçado nas laterais) devem permitir clicar e arrastar no PC para rolar,
 * em todo o app." No celular o dedo já rola; no PC só dava pela roda/barra. Agora, com o MOUSE, segurar o botão esquerdo em qualquer ponto de
 * um elemento que rola na horizontal (overflow-x auto/scroll com conteúdo maior que a largura) e arrastar rola a linha; passando de 5 px o
 * clique que viria ao soltar é cancelado (não aciona o botão onde o arraste começou). Ignora campos de texto/listas/controles deslizantes,
 * elementos arrastáveis (draggable) e quem já tem arraste próprio (faixa de fotos do "Mapa" → "Fotos", marcado com data-arrasto-proprio).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.ArrastarRolagem284) return;
  const LIMIAR = 5;
  /* [354ª] "Na janela 'Camadas' [...] quando está habilitado para reposicionar as camadas, ao clicar e arrastar uma camada, não deve rolar junto,
     apenas quando se aproximar do limite de cima ou do limite de baixo." — CAUSA: as linhas da lista têm botões (👁️ 🔒…) e textos curtos, então
     este módulo achava que a lista era um "menu vertical de botões" e o arraste rolava a lista em vez de reposicionar. A lista de camadas (2D e
     3D) tem arraste próprio (reposicionar, com rolagem só nas bordas; ou "↕️ Arrastar rola", que já faz a rolagem): fica fora daqui. */
  const ignorar = (el) => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"], [draggable="true"], canvas, video, .ambphotos-strip, [data-arrasto-proprio], .no-arrasto-rolagem, #map-layers-list, .camadas-row, .map-layer-row, .v3d-camadas'));
  function rolavel(el) {
    for (let n = el; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 2) { const ox = getComputedStyle(n).overflowX; if (ox === 'auto' || ox === 'scroll') return n; }
    }
    return null;
  }
  /* [327ª] pedido verbatim: "Os menus verticais (como o menu do lado direito do 2D) mostram o efeito esbranquiçado, mas o clique e arraste
     para rolar verticalmente não funciona. Estruture os menus horizontais e verticais para que ao adicionar botões, funcione genericamente." —
     antes só a rolagem HORIZONTAL era arrastável. Agora também a vertical, mas só em MENUS/BARRAS DE BOTÕES (mesmo critério do degradê, ver
     js/bordas-rolagem.js BordasRolagem327.ehBarra) — listas de texto, documentos e formulários continuam com a seleção de texto normal. */
  /* menu vertical = marcado, ou a maioria dos filhos diretos são botões (ou separadores / subgrupos só de botões). Janelas com listas que se
     reordenam arrastando (Camadas etc.) não entram: os filhos delas não são botões. */
  function ehMenuVertical(n) {
    if (n.matches('.map2d-drawer, [data-bordas-rolagem], .bordas-rolagem, [role="menu"], [role="toolbar"]')) return true;
    if (n.closest('[data-sem-bordas-rolagem], [data-arrasto-proprio]')) return false;
    const filhos = [...n.children].filter((c) => c.offsetParent !== null || c.getClientRects().length); if (filhos.length < 3) return false;
    const BT = 'button, .icon-btn, [role="button"], [role="menuitem"], [role="tab"]';
    const ok = filhos.filter((c) => c.matches(BT) || c.matches('hr, [class*="sep"]') || (c.querySelector(BT) && !c.querySelector('input:not([type="checkbox"]):not([type="radio"]), textarea, select, [draggable="true"]') && (c.textContent || '').trim().length < 60)).length;
    return ok / filhos.length >= 0.6;
  }
  function rolavelY(el) {
    for (let n = el; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 2) {
        const oy = getComputedStyle(n).overflowY;
        if (oy === 'auto' || oy === 'scroll') return ehMenuVertical(n) ? n : null;
      }
    }
    return null;
  }
  let st = null;
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || ignorar(e.target)) return;
    const alvo = rolavel(e.target), alvoY = rolavelY(e.target); if (!alvo && !alvoY) return;
    st = { alvo, alvoY, x0: e.clientX, y0: e.clientY, s0: alvo ? alvo.scrollLeft : 0, s0y: alvoY ? alvoY.scrollTop : 0, mov: false, id: e.pointerId };
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (!st || e.pointerId !== st.id) return;
    if (!(e.buttons & 1)) { st = null; return; }
    const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
    if (!st.mov && ((st.alvo && Math.abs(dx) > LIMIAR) || (st.alvoY && Math.abs(dy) > LIMIAR))) { st.mov = true; (st.alvo || st.alvoY).classList.add('arrastando-rolagem'); document.body.style.userSelect = 'none'; }
    if (st.mov) { if (st.alvo) st.alvo.scrollLeft = st.s0 - dx; if (st.alvoY) st.alvoY.scrollTop = st.s0y - dy; e.preventDefault(); }
  }, true);
  const fim = (e) => {
    if (!st || (e && e.pointerId !== st.id)) return;
    const mov = st.mov; (st.alvo || st.alvoY).classList.remove('arrastando-rolagem'); document.body.style.userSelect = ''; st = null;
    if (mov) { const anular = (ev) => { ev.stopPropagation(); ev.preventDefault(); window.removeEventListener('click', anular, true); }; window.addEventListener('click', anular, true); setTimeout(() => window.removeEventListener('click', anular, true), 60); }
  };
  document.addEventListener('pointerup', fim, true); document.addEventListener('pointercancel', fim, true);
  const css = document.createElement('style'); css.textContent = '.arrastando-rolagem{cursor:grabbing!important}.arrastando-rolagem *{cursor:grabbing!important}'; document.head.appendChild(css);
  window.ArrastarRolagem284 = { rolavel, rolavelY };
})();
