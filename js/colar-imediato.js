/* =====================================================================================================================
 * js/colar-imediato.js — [286ª rodada, 24/10/2026] COLAR UM VALOR NUM CAMPO DA JANELA DE PROPRIEDADES APLICA NA HORA.
 *
 * Pedido: "Ao colar um novo valor em um campo de posição, a alteração ocorre de forma imediata no cenário 3D, porém, ao colar em um campo de
 * deslocamento da abertura de um objeto pilar, por exemplo, tem que pressionar ENTER ou clicar fora para que o efeito seja aplicado. Deve ser
 * imediato também." — muitos campos só escutam 'change' (que o navegador só dispara ao sair do campo/Enter). Ao colar (Ctrl+V ou menu),
 * depois que o valor entra no campo, disparamos 'input' e 'change' — vale para TODOS os campos das janelas de propriedades (2D e 3D),
 * sem mexer campo a campo. Campos que já aplicavam no 'input' só recebem o mesmo valor de novo (sem efeito extra).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const RAIZES = '.map2d-props-panel, .map-panel, .obj-panel, .props-panel, .mapconfig-modal, .gls-panel';
  document.addEventListener('paste', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'INPUT' || /^(checkbox|radio|file|button|submit|color|range)$/i.test(el.type || '')) return;
    if (!el.closest || !el.closest(RAIZES)) return;
    const antes = el.value;
    setTimeout(() => {
      if (!el.isConnected || el.value === antes) return;
      try { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } catch (er) { /* ignora */ }
    }, 0);
  }, true);
})();
