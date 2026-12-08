/* =====================================================================================================================
 * js/cotas-2d.js — [239ª rodada, 13/10/2026] LARGURA E PROFUNDIDADE DESENHADAS (window.Cotas2D).
 *
 * Pedido: "No mapa 2D, na janela de propriedades do objeto, deve ter um desenho simbólico do objeto com uma reta com setas nas pontas
 * indicando a largura e outra reta com setas nas pontas indicando a profundidade. Ao rotacionar o objeto, este desenho rotaciona também
 * juntamente com as retas. Isto é útil no caso de girar 90°+múltiplos de 180°, situação em que a referência de largura e altura se
 * invertem. Isto ou ter uma checkbox que habilita/desabilita que estas retas apareçam no próprio objeto na grade do mapa 2D com um texto:
 * 'largura' e 'profundidade' próximo de cada reta correspondente."
 *
 * As DUAS coisas:
 *   • Painel de propriedades (seção Rotação): SVG com o retângulo do objeto girado pelo ângulo dele (mesmo sentido do 2D — o giro da grade
 *     também conta), a cota da LARGURA (eixo x do objeto, azul) e a da PROFUNDIDADE (eixo z do objeto, laranja), com setas nas pontas e o
 *     valor; atualiza ao digitar largura, profundidade ou rotação. Os textos ficam sempre na horizontal (legíveis).
 *   • Caixa "Mostrar largura e profundidade na grade" (logo abaixo do desenho; grava em ⚙️ Configurações, chave cotasLP2D): o mapa 2D
 *     desenha as duas cotas com as palavras "largura" e "profundidade" sobre o(s) objeto(s) selecionado(s).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const COR_L = '#38bdf8', COR_P = '#fb923c';
  const fmt = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',');
  const ligado = () => { try { return !!(window.MapConfig && MapConfig._cache && MapConfig._cache.cotasLP2D) || !!window.Cotas2D._forcar; } catch (e) { return false; } };

  /** SVG simbólico: retângulo W × D girado por ang (rad, sentido do 2D), cotas com setas. */
  function svg(W, D, ang, rotGrade) {
    W = Math.max(0.01, +W || 0.5); D = Math.max(0.01, +D || 0.5);
    const s = 70 / Math.max(W, D), w = W * s, d = D * s, graus = ((+ang || 0) + (+rotGrade || 0)) * 180 / Math.PI;
    const off = 11, mk = (id, cor) => '<marker id="' + id + '" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + cor + '"/></marker>';
    /* posição dos rótulos (contra-girados para ficarem na horizontal) */
    const rad = graus * Math.PI / 180, c = Math.cos(rad), sn = Math.sin(rad), pt = (x, y) => [x * c - y * sn, x * sn + y * c];
    const [lx, ly] = pt(0, -d / 2 - off - 9), [px, py] = pt(w / 2 + off + 9, 0);
    return '<svg class="cotasObj-svg" viewBox="-80 -80 160 160" width="150" height="150" role="img" aria-label="Largura ' + fmt(W) + ' m e profundidade ' + fmt(D) + ' m, girado ' + Math.round(graus) + '°">'
      + '<defs>' + mk('cotaL', COR_L) + mk('cotaP', COR_P) + '</defs>'
      + '<g transform="rotate(' + graus.toFixed(2) + ')">'
      + '<rect x="' + (-w / 2) + '" y="' + (-d / 2) + '" width="' + w + '" height="' + d + '" fill="rgba(148,163,184,.18)" stroke="#94a3b8" stroke-width="1.5" rx="2"/>'
      + '<line x1="' + (-w / 2) + '" y1="' + (d / 2 - 6) + '" x2="' + (w / 2) + '" y2="' + (d / 2 - 6) + '" stroke="#64748b" stroke-width="1" stroke-dasharray="2 2"/>'   /* lado da frente (z+) */
      + '<line x1="' + (-w / 2) + '" y1="' + (-d / 2 - off) + '" x2="' + (w / 2) + '" y2="' + (-d / 2 - off) + '" stroke="' + COR_L + '" stroke-width="2" marker-start="url(#cotaL)" marker-end="url(#cotaL)"/>'
      + '<line x1="' + (w / 2 + off) + '" y1="' + (-d / 2) + '" x2="' + (w / 2 + off) + '" y2="' + (d / 2) + '" stroke="' + COR_P + '" stroke-width="2" marker-start="url(#cotaP)" marker-end="url(#cotaP)"/>'
      + '</g>'
      + '<text x="' + lx.toFixed(1) + '" y="' + (ly + 3).toFixed(1) + '" fill="' + COR_L + '" font-size="9" text-anchor="middle" font-family="system-ui,sans-serif">largura ' + fmt(W) + ' m</text>'
      + '<text x="' + px.toFixed(1) + '" y="' + (py + 3).toFixed(1) + '" fill="' + COR_P + '" font-size="9" text-anchor="middle" font-family="system-ui,sans-serif">profundidade ' + fmt(D) + ' m</text>'
      + '</svg>';
  }
  function rotGrade() { try { const R = window.MapView && MapView._renderer; return (R && R.view && +R.view.rot) || 0; } catch (e) { return 0; } }
  /** HTML da seção (painel de propriedades). */
  function html(obj) {
    if (!obj || obj.largura == null) return '';
    return '<div class="cotasObj" id="obj-cotasObj"><div class="cotasObj-desenho">' + svg(obj.largura, obj.profundidade ?? obj.largura, obj.angulo, rotGrade()) + '</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Desenha as cotas de largura e profundidade (com os textos) sobre o objeto selecionado na grade do mapa 2D"><input type="checkbox" id="obj-cotasObj-grade" style="width:auto"' + (ligado() ? ' checked' : '') + '> <span>Mostrar largura e profundidade na grade</span></label></div>';
  }
  /** Liga os campos do painel ao desenho. */
  function wire(panel, obj) {
    const box = panel && panel.querySelector('#obj-cotasObj'); if (!box) return;
    const num = (id, d) => { const el = panel.querySelector(id); const v = el ? parseFloat(el.value) : NaN; return Number.isFinite(v) ? v : d; };
    const atualizar = () => { const W = num('#obj-largura', obj.largura), D = num('#obj-profundidade', obj.profundidade ?? obj.largura), a = num('#obj-angulo', (obj.angulo || 0) * 180 / Math.PI) * Math.PI / 180; const d = box.querySelector('.cotasObj-desenho'); if (d) d.innerHTML = svg(W, D, a, rotGrade()); };
    /* [354ª] painel persistente: o ouvinte da refação anterior sai (antes se somavam — lentidão e memória presa com o tempo) */
    if (panel._cotasInput354) panel.removeEventListener('input', panel._cotasInput354);
    panel._cotasInput354 = (e) => { if (e.target && /^obj-(largura|profundidade|angulo)$/.test(e.target.id || '')) atualizar(); };
    panel.addEventListener('input', panel._cotasInput354);
    const cb = box.querySelector('#obj-cotasObj-grade');
    if (cb) cb.addEventListener('change', async () => { try { if (window.MapConfig && MapConfig.set) await MapConfig.set({ cotasLP2D: cb.checked }); } catch (e) { /* ignora */ } if (window.MapView) MapView._redrawDirty = true; });
    box._atualizar = atualizar;
  }

  /* ── cotas na grade do 2D (objetos selecionados) ── */
  function desenharNaGrade(R) {
    if (!ligado() || !R || !R.mapData || !R.ctx) return; const ctx = R.ctx, ids = new Set();
    if (R.selectedObjectId) ids.add(R.selectedObjectId); try { const MV = window.MapView; if (MV && MV._selectedObjectId) ids.add(MV._selectedObjectId); } catch (e) { /* ignora */ }
    if (!ids.size) return;
    (R.mapData.objects || []).forEach((o) => {
      if (!ids.has(o.id) || o.largura == null) return; const W = +o.largura || 0.5, D = +(o.profundidade ?? o.largura) || 0.5, z = R.view.zoom, a = (o.angulo || 0) + (+R.view.rot || 0);
      const c = R.worldToScreen(o.x, o.y), w = W * z, d = D * z, off = 14;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(c.x, c.y); ctx.rotate(a); ctx.lineWidth = 2;
      const seta = (x1, y1, x2, y2, cor) => { ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); [[x1, y1, x2, y2], [x2, y2, x1, y1]].forEach(([ax, ay, bx, by]) => { const t = Math.atan2(ay - by, ax - bx); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - 8 * Math.cos(t - 0.45), ay - 8 * Math.sin(t - 0.45)); ctx.lineTo(ax - 8 * Math.cos(t + 0.45), ay - 8 * Math.sin(t + 0.45)); ctx.closePath(); ctx.fill(); }); };
      ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(148,163,184,.8)'; ctx.lineWidth = 1; [[-w / 2, -d / 2, -w / 2, -d / 2 - off], [w / 2, -d / 2, w / 2, -d / 2 - off], [w / 2, -d / 2, w / 2 + off, -d / 2], [w / 2, d / 2, w / 2 + off, d / 2]].forEach(([x1, y1, x2, y2]) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }); ctx.setLineDash([]); ctx.lineWidth = 2;
      seta(-w / 2, -d / 2 - off + 4, w / 2, -d / 2 - off + 4, COR_L); seta(w / 2 + off - 4, -d / 2, w / 2 + off - 4, d / 2, COR_P);
      /* textos na horizontal (legíveis) junto de cada cota */
      const P = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
      ctx.rotate(-a); ctx.font = 'bold 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,13,17,.9)';
      [[P(0, -d / 2 - off - 10), 'largura ' + fmt(W) + ' m', COR_L], [P(w / 2 + off + 12, 0), 'profundidade ' + fmt(D) + ' m', COR_P]].forEach(([[x, y], t, cor], i) => {
        /* [286ª] valor fora da tela (zoom alto) → junto do cursor, como a Trena (js/ui-ajustes.js) */
        const cur = window.MapView && MapView._mouseScreen, tw = ctx.measureText(t).width + 8;
        if (cur && window.RotuloCursor286) { const p = RotuloCursor286.posicao(ctx, c.x + x, c.y + y, tw, 16, { x: cur.x, y: cur.y + i * 20 }); if (p) { x = p.x - c.x; y = p.y - c.y; } }
        ctx.strokeText(t, x, y); ctx.fillStyle = cor; ctx.fillText(t, x, y); });
      ctx.restore();
    });
  }
  function instalar() {
    const M = window.Map2DRenderer; if (!M || !M.prototype || M.prototype._cotas) return !!M; M.prototype._cotas = true;
    const r0 = M.prototype._renderFrame; M.prototype._renderFrame = function () { const r = r0.apply(this, arguments); try { desenharNaGrade(this); } catch (e) { /* ignora */ } return r; };
    return true;
  }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500); }
  const Cotas2D = window.Cotas2D = { svg, html, wire, desenharNaGrade, ligado, _forcar: false };
})();
