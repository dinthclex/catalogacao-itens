/* js/parede-medida-ao-arrastar.js — [334ª] medida da parede enquanto se arrasta um vértice (window.ParedeMedidaArrasto334).
 *
 * Pedido (verbatim): "Ao clicar encima de um vértice, no mapa 2D, e arrastar para poder redefinir o comprimento da parede, assim como no
 * ghost, deve aparecer a sua medida, enquanto se arrasta."
 *
 * Funciona com qualquer jeito de arrastar um vértice (seleção, articulação, ferramenta Parede): no início do arraste guarda as pontas das
 * paredes; enquanto o botão está apertado, cada parede que mudou de COMPRIMENTO (uma ponta parada e a outra andando — não a parede inteira
 * transladada) ganha a mesma caixinha verde de medida do ghost, no meio dela (ou junto da ponta que se move, se o meio sair da tela).
 * Até 6 paredes por vez (num vértice ligado a várias, todas aparecem). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  let foto = null;   /* Map id → [x1,y1,x2,y2] no início do arraste */
  function inicio(e) {
    const M = window.MapView; if (!M || !M._map || e.button !== 0) return;
    const ws = M._map.walls || []; if (ws.length > 20000) return;
    foto = new Map(); ws.forEach((w) => foto.set(w.id, [w.x1, w.y1, w.x2, w.y2]));
  }
  function fim() { if (foto) { foto = null; if (window.MapView) MapView._redrawDirty = true; } }
  const fmt = (m) => { const M = window.MapView; try { return M._fmtComprimentoPreciso ? M._fmtComprimentoPreciso(m) : M._formatLength(m); } catch (e) { return (Math.round(m * 1000) / 1000).toString().replace('.', ',') + ' m'; } };
  function caixa(ctx, mx, my, texto, ponta) {
    const cor = '#6bdb9a'; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.font = '600 12px sans-serif';
    const padX = 7, boxW = ctx.measureText(texto).width + padX * 2, boxH = 19;
    { const p = window.RotuloCursor286 ? RotuloCursor286.posicao(ctx, mx, my, boxW, boxH, ponta) : null; if (p) { mx = p.x; my = p.y; } }
    const r = 5, x0 = mx - boxW / 2, y0 = my - boxH / 2;
    ctx.fillStyle = 'rgba(10,12,16,.85)'; ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.arcTo(x0 + boxW, y0, x0 + boxW, y0 + boxH, r); ctx.arcTo(x0 + boxW, y0 + boxH, x0, y0 + boxH, r); ctx.arcTo(x0, y0 + boxH, x0, y0, r); ctx.arcTo(x0, y0, x0 + boxW, y0, r); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = cor; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = cor; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, mx, my + 0.5); ctx.restore();
  }
  function desenhar(R) {
    if (!foto || !R || !R.mapData || !R.ctx) return;
    let n = 0;
    for (const w of R.mapData.walls || []) {
      const f = foto.get(w.id); if (!f) continue;
      const p1 = Math.hypot(w.x1 - f[0], w.y1 - f[1]) > 1e-4, p2 = Math.hypot(w.x2 - f[2], w.y2 - f[3]) > 1e-4; if (!(p1 ^ p2)) continue;
      const L0 = Math.hypot(f[2] - f[0], f[3] - f[1]), L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1); if (Math.abs(L - L0) < 1e-4) continue;
      const a = R.worldToScreen(w.x1, w.y1), b = R.worldToScreen(w.x2, w.y2);
      caixa(R.ctx, (a.x + b.x) / 2, (a.y + b.y) / 2, fmt(L), p1 ? a : b);
      if (++n >= 6) break;
    }
  }
  function instalar() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || !R.prototype._renderFrame) return false; if (R.prototype._medArr334) return true; R.prototype._medArr334 = true;
    const r0 = R.prototype._renderFrame; R.prototype._renderFrame = function () { const r = r0.apply(this, arguments); try { desenhar(this); } catch (e) { /* ignora */ } return r; };
    return true;
  }
  document.addEventListener('pointerdown', (e) => { const M = window.MapView; if (M && M._renderer && e.target === M._renderer.canvas) inicio(e); }, true);
  window.addEventListener('pointerup', fim, true); window.addEventListener('pointercancel', fim, true); window.addEventListener('blur', fim);
  (function tentar(n) { if (!instalar() && n < 60) setTimeout(() => tentar(n + 1), 300); })(0);
  window.ParedeMedidaArrasto334 = { desenhar };
})();
