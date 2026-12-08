/* ============================================================================================================================================
 * js/mapa2d-sem-salto.js — [348ª rodada] O DESENHO DO MAPA 2D NÃO SALTA QUANDO O RODAPÉ DA GRADE MUDA DE ALTURA (window.Mapa2DSemSalto348)
 *
 * Pedido literal: "No rodapé da grade do mapa 2D, quando não cabe tudo na mesma linha, acaba indo para a linha de baixo. Quando isso acontecer o
 * desenho do mapa 2D, acaba dando uma saltada. Essa saltada não deve acontecer."
 *
 * Causa: o rodapé (#bottombar-mapa: X, Y, deltas, zoom) quebra em 2 linhas quando o texto cresce; a área do mapa encolhe, o canvas muda de altura
 *   e (1) o desenho é centrado no centro da área, então todo o mapa "pulava" metade da diferença; (2) entre a mudança de tamanho e o próximo
 *   desenho, o navegador mostrava 1 quadro com a imagem antiga esticada.
 * O que faz: (1) ao mudar o tamanho do canvas, o ponto do mundo que está no meio da BORDA DE CIMA continua no mesmo lugar (o mapa não se
 *   mexe; só aparece mais ou menos dele embaixo); (2) um ResizeObserver no canvas redesenha no mesmo quadro da mudança (antes da pintura),
 *   sem o quadro esticado.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Mapa2DSemSalto348) return;
  function instalar() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || !R.prototype.resize) return false; if (R.prototype.resize._ss348) return true;
    const r0 = R.prototype.resize;
    R.prototype.resize = function () {
      const cv = this.canvas, w0 = cv && cv.width, h0 = cv && cv.height;
      let ancora = null; try { if (w0 > 0 && h0 > 0 && this.view) ancora = this.screenToWorld(w0 / 2, 0); } catch (e) { ancora = null; }
      const r = r0.apply(this, arguments);
      try {
        if (ancora && (cv.width !== w0 || cv.height !== h0) && this.view && Number.isFinite(ancora.x)) {
          const p = this.screenToWorld(cv.width / 2, 0);
          if (p && Number.isFinite(p.x)) { this.view.cx += ancora.x - p.x; this.view.cy += ancora.y - p.y; }
        }
      } catch (e) { /* ignora */ }
      return r;
    };
    R.prototype.resize._ss348 = true;
    const d0 = R.prototype.render; R.prototype.render = function (opts) { this._ultOpts348 = opts; return d0.apply(this, arguments); };   /* o redesenho do ResizeObserver repete o último quadro (seleção, fantasmas…) */
    return true;
  }
  let ro = null, obs = null;
  function vigiar() {
    const MV = window.MapView, rd = MV && MV._renderer, cv = rd && rd.canvas; if (!cv || typeof ResizeObserver === 'undefined') return;
    if (obs === cv) return; if (ro) ro.disconnect(); obs = cv;
    ro = new ResizeObserver(() => { try { if (MV._renderer === rd && cv.isConnected && cv.clientHeight > 0) { rd.render(rd._ultOpts348 || {}); MV._redrawDirty = true; } } catch (e) { /* ignora */ } });
    ro.observe(cv);
  }
  let n = 0; const iv = setInterval(() => { const a = instalar(); vigiar(); if (a && ++n > 2000) clearInterval(iv); }, 500);
  window.Mapa2DSemSalto348 = { instalar };
})();
