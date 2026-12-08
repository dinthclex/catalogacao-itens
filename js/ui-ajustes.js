/* =====================================================================================================================
 * js/ui-ajustes.js — [286ª rodada, 24/10/2026] AJUSTES DE INTERFACE.
 *
 * 1) "Na janela de propriedades [da Porta], há alguns espaços vazios entre os campos. Elimine estes espaços vazios, deixando os campos mais
 *    organizados." CAUSA: os grupos em coluna ("Vidros", "Mola aérea", "Partes que abrem"…) são um `.map-panel-field` com
 *    flex-direction: column; a regra geral do rótulo (`.map-panel-field > span { flex: 1 1 120px }`, pensada para a linha rótulo | campo)
 *    virava 120 px de ALTURA no modo coluna — um buraco embaixo de cada título. Em coluna, o título passa a ocupar só a própria altura.
 * 2) RotuloCursor286.posicao(): "Assim como a Medida (Trena), ao dar zoom de modo que a medida não aparece mais na tela, ela passa a ser desenhada
 *    próximo do cursor; no objeto Parede deve ser feito a mesma coisa. Em outros objetos e desenhos que envolvam aparecer um valor de
 *    dimensão enquanto se está fazendo, deve ter esta sistemática também." — mesma regra da Trena (214ª): se a caixa do valor no meio do
 *    traço sair do canvas, ela vai para junto do cursor (à direita e acima), presa às bordas. Usada pela parede em desenho e pela Trena
 *    (prévia e arrastando uma ponta).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const css = document.createElement('style');
  css.id = 'ui-ajustes-286';
  css.textContent = [
    '.map-panel-field[style*="flex-direction:column"] > span, .map-panel-field[style*="flex-direction: column"] > span,',
    '.porta-opc > span, .porta-partes > span, .porta-molaPorta > span { flex: 0 0 auto !important; min-height: 0 !important; }',
    '.map-panel-field[style*="flex-direction:column"] > label, .map-panel-field[style*="flex-direction: column"] > label { flex: 0 0 auto !important; }',
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);
  window.RotuloCursor286 = {
    /** devolve {x,y} (centro da caixa) junto do cursor quando a caixa centrada em (mx,my) sairia do canvas; senão null */
    posicao(ctx, mx, my, boxW, boxH, cursor) {
      if (!ctx || !ctx.canvas || !cursor) return null;
      const cw = ctx.canvas.width, ch = ctx.canvas.height;
      const fora = mx - boxW / 2 < 0 || mx + boxW / 2 > cw || my - boxH / 2 < 0 || my + boxH / 2 > ch;
      if (!fora) return null;
      return { x: Math.max(boxW / 2 + 2, Math.min(cw - boxW / 2 - 2, cursor.x + boxW / 2 + 14)), y: Math.max(boxH / 2 + 2, Math.min(ch - boxH / 2 - 2, cursor.y - boxH - 6)) };
    },
  };
})();
