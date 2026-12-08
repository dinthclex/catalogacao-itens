/* =====================================================================================================================
 * js/parede-pontas.js — [284ª rodada, 24/10/2026] PAREDE: arrastar as EXTREMIDADES no mapa 2D + seção "Posição" na janela da parede.
 *
 * Pedidos: "Deve ser possível clicar nas extremidades da parede, no 2D, e reposicioná-las (ela passa a ter uma nova direção)" e "Na janela de
 * propriedades da parede (2D e 3D) deve haver a seção 'Posição' (X, Y, Z, Y local, Y global, Andar)".
 *   • Com a ferramenta Selecionar e a parede selecionada (clique nela ou janela aberta), as duas pontas ganham bolinhas; segurar e arrastar uma
 *     bolinha move só aquela ponta (a outra fica parada): snap na grade (🧲), ímã nas pontas de outras paredes (12 px) e Shift = direção em
 *     passos de 15°. Ctrl+Z desfaz. Camada bloqueada não deixa.
 *   • Janela da parede: "Posição" com X/Z do centro (move a parede inteira), X/Z de cada ponta, Andar, Y global e Y local da base
 *     (wall.piso e wall.elevacaoBase — os mesmos que o 3D usa).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const R_PX = 10;
  const selecionadas = (V) => {
    const ws = (V._map && V._map.walls) || [], ids = new Set();
    if (V._selectedWallId != null) ids.add(String(V._selectedWallId));
    try { (V._toolSelection || new Set()).forEach((k) => { const s = String(k); if (s.indexOf('wall:') === 0) ids.add(s.slice(5)); }); } catch (e) { /* ignora */ }
    return ws.filter((w) => ids.has(String(w.id)) && w.visibility !== false);
  };
  const ptsDe = (w) => [[w.x1, w.y1], [w.x2, w.y2]];

  /* bolinhas nas pontas da parede selecionada (no mesmo passe das medidas/traços, por cima do desenho) */
  const d0 = MV._drawMedidasTracos2D;
  MV._drawMedidasTracos2D = function () {
    const r = d0 ? d0.apply(this, arguments) : undefined;
    try {
      if (this._mode !== 'view' || this._ptool !== 'select' || this._navMode || !this._renderer || this._verticesVis326 === false) return r;   /* [326ª] botão ◉ Vértices no cabeçalho */
      const ctx = this._renderer.ctx, ws = selecionadas(this); if (!ws.length) return r;
      ctx.save(); ctx.setLineDash([]);
      ws.forEach((w) => ptsDe(w).forEach(([x, y], k) => {
        const s = this._renderer.worldToScreen(x, y), ativo = this._pp284 && this._pp284.w === w && this._pp284.k === k, hov = this._pp284h && this._pp284h.w === w && this._pp284h.k === k;
        ctx.beginPath(); ctx.arc(s.x, s.y, ativo || hov ? 7 : 5.5, 0, Math.PI * 2); ctx.fillStyle = ativo ? '#ffd166' : hov ? '#93c5fd' : '#ffffff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#2563eb'; ctx.stroke();
      }));
      ctx.restore();
    } catch (e) { /* ignora */ }
    return r;
  };
  MV._paredePontaAt284 = function (sx, sy) {
    if (this._verticesVis326 === false) return null;   /* [326ª] "A região de tolerância do vértice deve surgir quando o vértices estiver habilitado para aparecer e a parede estiver selecionada." */
    let best = null, bd = R_PX;
    selecionadas(this).forEach((w) => ptsDe(w).forEach(([x, y], k) => { const s = this._renderer.worldToScreen(x, y), d = Math.hypot(s.x - sx, s.y - sy); if (d <= bd) { bd = d; best = { w, k }; } }));
    return best;
  };
  /** chamado pelo pointerdown da ferramenta Selecionar (js/mapview.js) — true = a ponta foi pega (o resto do clique é ignorado) */
  MV._paredePontaInicio = function (sx, sy, e, canvas) {
    if (this._navMode || (e && e.button != null && e.button !== 0)) return false;
    const hit = this._paredePontaAt284(sx, sy); if (!hit) return false;
    if (this._elLayerLocked && this._elLayerLocked(hit.w.layerId)) { try { Utils.toast('🔒 Esta parede está numa camada bloqueada.', { type: 'warn' }); e.stopImmediatePropagation(); } catch (er) { /* ignora */ } return true; }
    const w = hit.w, antes = { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2 }, rect = canvas.getBoundingClientRect();
    this._pp284 = { w, k: hit.k, antes }; this._redrawDirty = true;
    const mover = (ev) => {
      const kx = canvas.width / (rect.width || 1), ky = canvas.height / (rect.height || 1), px = (ev.clientX - rect.left) * kx, py = (ev.clientY - rect.top) * ky;   /* pixels do canvas (como o sx/sy do mapview) */ let p = this._renderer.screenToWorld(px, py);
      /* ímã: ponta de outra parede a até 12 px */
      let ima = null, bd = 12; ((this._map && this._map.walls) || []).forEach((o) => { if (o === w) return; ptsDe(o).forEach(([x, y]) => { const s = this._renderer.worldToScreen(x, y), d = Math.hypot(s.x - px, s.y - py); if (d < bd) { bd = d; ima = { x, y }; } }); });
      if (ima) p = ima;
      else {
        try { if (window.MapSelection && MapSelection.snapPoint) p = MapSelection.snapPoint(p, this._gridSnap, this._gridSnapMeters); } catch (er) { /* ignora */ }
        if (ev.shiftKey) { const o = hit.k === 0 ? { x: w.x2, y: w.y2 } : { x: w.x1, y: w.y1 }, L = Math.hypot(p.x - o.x, p.y - o.y); if (L > 1e-9) { const a = Math.round(Math.atan2(p.y - o.y, p.x - o.x) / (Math.PI / 12)) * (Math.PI / 12); p = { x: o.x + Math.cos(a) * L, y: o.y + Math.sin(a) * L }; } }
      }
      const o = hit.k === 0 ? { x: w.x2, y: w.y2 } : { x: w.x1, y: w.y1 }; if (Math.hypot(p.x - o.x, p.y - o.y) < 0.02) return;   /* não deixa a parede com comprimento zero */
      if (hit.k === 0) { w.x1 = +p.x.toFixed(6); w.y1 = +p.y.toFixed(6); } else { w.x2 = +p.x.toFixed(6); w.y2 = +p.y.toFixed(6); }
      this._redrawDirty = true;
    };
    const soltar = () => {
      window.removeEventListener('pointermove', mover, true); window.removeEventListener('pointerup', soltar, true); window.removeEventListener('pointercancel', soltar, true);
      const depois = { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2 }; this._pp284 = null; this._redrawDirty = true;
      if (depois.x1 === antes.x1 && depois.y1 === antes.y1 && depois.x2 === antes.x2 && depois.y2 === antes.y2) return;
      const aplicar = (v) => { Object.assign(w, v); try { Mapping.recalcBounds(this._map); } catch (er) { /* ignora */ } this._saveMap(); this._redrawDirty = true; };
      try { if (window.History && History.push) History.push({ label: 'Mover ponta da parede', undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (er) { /* ignora */ }
      aplicar(depois);
      try { if (this._wallPanelEl && this._wallPanelEl.isConnected && this._wallPanelEl.dataset.entityId === String(w.id) && this._wallPanelApi) this._wallPanelApi.refresh(w); } catch (er) { /* ignora */ }
    };
    window.addEventListener('pointermove', mover, true); window.addEventListener('pointerup', soltar, true); window.addEventListener('pointercancel', soltar, true);
    /* [285ª] "Ao clicar no vértice da parede e arrastar, em vez de mover o vértice está movendo a grade": o pan da grade (_attachPanZoom) é outro
       listener de pointerdown no MESMO canvas — stopPropagation não o impede; stopImmediatePropagation sim (como o arraste de itens faz) */
    try { e.preventDefault(); e.stopImmediatePropagation(); } catch (er) { /* ignora */ }
    return true;
  };
  /* hover: destaca a bolinha sob o cursor e troca o cursor */
  document.addEventListener('pointermove', (e) => {
    const V = window.MapView; if (!V || !V._renderer || V._pp284 || V._mode !== 'view' || V._ptool !== 'select') return;
    const cv = (V._container && V._container.querySelector('#map-canvas')) || V._renderer.canvas;   /* o mesmo canvas do sx/sy do mapview */ if (!cv || e.target !== cv) { if (V._pp284h) { V._pp284h = null; V._redrawDirty = true; } return; }
    const r = cv.getBoundingClientRect(), h = V._paredePontaAt284((e.clientX - r.left) * cv.width / (r.width || 1), (e.clientY - r.top) * cv.height / (r.height || 1)), ant = V._pp284h;
    if ((h && (!ant || ant.w !== h.w || ant.k !== h.k)) || (!h && ant)) { V._pp284h = h; V._redrawDirty = true; cv.style.cursor = h ? 'grab' : ''; }
  }, true);

  /* ─────────────── seção "Posição" da janela da parede ─────────────── */
  MV._paredePosicaoHtml284 = function (w) {
    const aP = (this._map && this._map.alturaPiso) || 2.8, piso = w.piso || 0, yl = +w.elevacaoBase || 0, f = (v) => (window.Utils && Utils.fmtAuto ? Utils.fmtAuto(v) : +(+v).toFixed(4));
    const ax = '<span class="map-panel-axis-arrow" title="Sentido em que o eixo aumenta">';
    const campo = (rot, id, v, tit, ex) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + f(v) + '"' + (ex || '') + '></label>';
    return (this._secaoHtml ? this._secaoHtml('Posição') : '<div class="map-panel-section-title">Posição</div>')
      + campo('Posição X (m) ' + ax + '→</span> <small style="opacity:.7">(centro)</small>', 'wall-px', (w.x1 + w.x2) / 2, 'Centro da parede: mudar move a parede inteira (as duas pontas juntas)')
      + campo('Posição Z (m) ' + ax + '↓</span> <small style="opacity:.7">(centro)</small>', 'wall-pz', (w.y1 + w.y2) / 2, 'Centro da parede: mudar move a parede inteira')
      + campo('Ponta 1 — X (m)', 'wall-x1', w.x1, 'Mover só esta ponta (a parede muda de direção). No 2D, com a parede selecionada, dá para arrastar a bolinha da ponta.') + campo('Ponta 1 — Z (m)', 'wall-y1', w.y1)
      + campo('Ponta 2 — X (m)', 'wall-x2', w.x2) + campo('Ponta 2 — Z (m)', 'wall-y2', w.y2)
      + '<label class="map-panel-field" title="Número inteiro do andar (0 = térreo, 1 = primeiro andar, -1 = subsolo...). Y global = andar × altura do andar + Y local."><span>Andar / piso</span><input type="number" step="1" id="wall-piso" value="' + piso + '"></label>'
      + campo('Y global (m) ' + ax + '⊙</span> <small style="opacity:.7">(mundo, base)</small>', 'wall-yg', piso * aP + yl, 'Altura da BASE da parede no mundo (0 = chão do andar 0)')
      + campo('Y local (m) ' + ax + '⊙</span> <small style="opacity:.7">(no andar, base)</small>', 'wall-yl', yl, 'Altura da base da parede acima do chão do andar (parede apoiada numa superfície)');
  };
  MV._paredePosicaoWire284 = function (panel, w) {
    const q = (id) => panel.querySelector('#' + id), aP = () => (this._map && this._map.alturaPiso) || 2.8, num = (el) => { const v = parseFloat(String(el.value).replace(',', '.')); return Number.isFinite(v) ? v : null; };
    const gravar = (label, fn) => {
      if (this._elLayerLocked && this._elLayerLocked(w.layerId)) { try { Utils.toast('🔒 Esta parede está numa camada bloqueada.', { type: 'warn' }); } catch (e) { /* ignora */ } return; }
      const antes = { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, piso: w.piso, elevacaoBase: w.elevacaoBase }; fn(); const depois = { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, piso: w.piso, elevacaoBase: w.elevacaoBase };
      const aplicar = (v) => { Object.assign(w, v); if (!w.elevacaoBase) delete w.elevacaoBase; try { Mapping.recalcBounds(this._map); } catch (e) { /* ignora */ } this._saveMap(); this._redrawDirty = true; };
      try { if (window.History && History.push) History.push({ label, undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (e) { /* ignora */ }
      aplicar(depois); atualizar();
    };
    const atualizar = () => { const f = (v) => (window.Utils && Utils.fmtAuto ? Utils.fmtAuto(v) : +(+v).toFixed(4)), set = (id, v) => { const el = q(id); if (el && document.activeElement !== el) el.value = f(v); }; set('wall-px', (w.x1 + w.x2) / 2); set('wall-pz', (w.y1 + w.y2) / 2); set('wall-x1', w.x1); set('wall-y1', w.y1); set('wall-x2', w.x2); set('wall-y2', w.y2); set('wall-yg', (w.piso || 0) * aP() + (+w.elevacaoBase || 0)); set('wall-yl', +w.elevacaoBase || 0); const c = q('wall-comp'); if (c && document.activeElement !== c) c.value = f(Math.hypot(w.x2 - w.x1, w.y2 - w.y1)); };
    /* [329ª] os campos de posição/pontas/comprimento acompanham a parede mesmo quando ela muda por fora (Comprimento, arraste da ponta no
       2D, desfazer): antes ficavam com o valor antigo e, se a pessoa mexesse num deles depois, a parede pulava para o lugar antigo */
    panel.__atualizarPos329 = atualizar;
    { let sig = ''; const t = setInterval(() => { if (!panel.isConnected) { clearInterval(t); return; } const s2 = [w.x1, w.y1, w.x2, w.y2, w.piso, w.elevacaoBase].join(','); if (s2 !== sig) { sig = s2; atualizar(); } }, 350); }
    const ch = (id, fn) => { const el = q(id); if (el) el.addEventListener('change', () => { const v = num(el); if (v != null) fn(v); }); };
    ch('wall-px', (v) => gravar('Mover parede (X)', () => { const d = v - (w.x1 + w.x2) / 2; w.x1 += d; w.x2 += d; }));
    ch('wall-pz', (v) => gravar('Mover parede (Z)', () => { const d = v - (w.y1 + w.y2) / 2; w.y1 += d; w.y2 += d; }));
    [['wall-x1', 'x1'], ['wall-y1', 'y1'], ['wall-x2', 'x2'], ['wall-y2', 'y2']].forEach(([id, k]) => ch(id, (v) => gravar('Mover ponta da parede', () => { w[k] = v; })));
    ch('wall-piso', (v) => gravar('Andar da parede', () => { w.piso = Math.round(v); }));
    ch('wall-yl', (v) => gravar('Y local da parede', () => { w.elevacaoBase = v; }));
    ch('wall-yg', (v) => gravar('Y global da parede', () => { w.elevacaoBase = v - (w.piso || 0) * aP(); }));
  };
  window.ParedePontas284 = { selecionadas };
})();
