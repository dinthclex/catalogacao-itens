/* =====================================================================================================================
 * js/altura-y.js — [286ª rodada, 24/10/2026] MOVER NA ALTURA (EIXO Y DO 3D) NO MAPA 2D + "MOVER TUDO JUNTO" EM Y.
 *
 * Pedido: "Em uma pasta ou aba, ao marcar 'Mover tudo junto', é possível mover tudo nos eixos X e Z. Deve ser possível mover tudo no eixo Y
 * também de algum jeito. Então, no rodapé da grade do mapa 2D, deve aparecer delta Y (que é a altura)."
 *   • PageUp / PageDown (Modo Desenho, com algo selecionado): sobe / desce a seleção um passo do snap em vigor (o mesmo das setas);
 *     Shift = 10 passos. Se o selecionado está numa aba/pasta com "✥ Mover tudo junto", sobe/desce TUDO o que está nela (como as setas).
 *   • Configurações da aba/pasta (janela Camadas): linha "↕ Altura (Y)" com ▼ / ▲ e o passo em cm, para mover tudo junto na vertical.
 *   • O que sobe: objeto (elevação), parede (elevação da base, levando junto as portas/janelas presas nela) e porta/janela soltas.
 *     O rodapé mostra ΔX ΔZ (chão) e ΔY (altura) — js/mapa2d-utilidades.js. Ctrl+Z desfaz.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  const ARR = { object: 'objects', wall: 'walls', porta: 'portas', janela: 'janelas' };
  const arred = (v) => Math.round(v * 1e6) / 1e6;

  /** elementos (com altura) a partir de chaves "kind:id" */
  function elementos(M, chaves) {
    const m = M._map, out = [];
    chaves.forEach((k) => { const i = k.indexOf(':'), kind = k.slice(0, i), id = k.slice(i + 1), arr = ARR[kind]; if (!arr) return; const el = (m[arr] || []).find((e) => String(e.id) === id); if (el) out.push({ kind, el }); });
    return out;
  }
  /** chaves da seleção atual; com "mover tudo junto", todas as do nó */
  function chavesAlvo(M) {
    let ch = [];
    if (M._toolSelection && M._toolSelection.size) ch = [...M._toolSelection];
    else if (M._selectedObjectId) ch = ['object:' + M._selectedObjectId];
    else if (M._selectedWallId) ch = ['wall:' + M._selectedWallId];
    else if (M._selectedDoorId) ch = ['porta:' + M._selectedDoorId];
    else if (M._selectedWindowId) ch = ['janela:' + M._selectedWindowId];
    try {
      if (M._moverJuntoNo && M._moverJuntoRefs) {
        for (const k of ch) { const i = k.indexOf(':'), el = M._elDoHit && M._elDoHit({ kind: k.slice(0, i), id: k.slice(i + 1) }); const no = el && M._moverJuntoNo(el.layerId); if (no) { ch = M._moverJuntoRefs(no).chaves; break; } }
      }
    } catch (e) { /* ignora */ }
    return ch;
  }
  /** aplica dy (m) nas chaves; devolve quantos mudaram (com Ctrl+Z) */
  function moverY(M, chaves, dy, rotulo) {
    const m = M._map; if (!m || !dy) return 0;
    const els = elementos(M, chaves); if (!els.length) return 0;
    const camadaBloq = (el) => { const l = (m.layers || []).find((q) => q.id === el.layerId); return !!(l && l.bloqueada); };
    const alvo = els.filter((x) => !camadaBloq(x.el)); if (!alvo.length) { toast('🔒 Camada bloqueada — nada foi movido.', 'warn'); return 0; }
    const ids = new Set(alvo.filter((x) => x.kind === 'wall').map((x) => x.el.id));
    /* portas/janelas presas numa parede que sobe vão junto (a altura delas é absoluta) */
    ['portas', 'janelas'].forEach((arr) => (m[arr] || []).forEach((d) => { if (d.parentWallId && ids.has(d.parentWallId) && !alvo.some((x) => x.el === d)) alvo.push({ kind: arr === 'portas' ? 'porta' : 'janela', el: d }); }));
    const campo = (k) => (k === 'object' ? 'elevacao' : 'elevacaoBase');
    const antes = alvo.map((x) => ({ el: x.el, c: campo(x.kind), v: x.el[campo(x.kind)] }));
    const aplicar = (fn) => { antes.forEach(fn); try { Mapping.recalcBounds(m); } catch (e) { /* ignora */ } M._redrawDirty = true; try { M._saveMap('altura Y'); } catch (e) { /* ignora */ } };
    aplicar((a) => { a.el[a.c] = arred((+a.v || 0) + dy); });
    try { if (window.History && History.push) History.push({ label: rotulo || ('altura ' + (dy > 0 ? '+' : '−') + Math.abs(dy * 100).toFixed(1) + ' cm'), undo: () => aplicar((a) => { if (a.v === undefined) delete a.el[a.c]; else a.el[a.c] = a.v; }), redo: () => aplicar((a) => { a.el[a.c] = arred((+a.v || 0) + dy); }) }); } catch (e) { /* ignora */ }
    try { if (M._panelEl && M._selectedObjectId) { const o = (m.objects || []).find((q) => q.id === M._selectedObjectId); if (o && M._openObjectPanel) M._openObjectPanel(o); } } catch (e) { /* ignora */ }
    return alvo.length;
  }
  const passoDe = (M) => ((M._gridSnap && M._gridSnapMeters > 0) ? M._gridSnapMeters : (M._setaSnapPadraoMetros ? M._setaSnapPadraoMetros() : 0.01)) || 0.01;

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
    const M = window.MapView; if (!M || !M._map || M._navMode || !document.getElementById('map-canvas')) return;
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.getElementById('map-canvas').offsetParent === null) return;
    const ch = chavesAlvo(M); if (!ch.length) return;
    const dy = (e.key === 'PageUp' ? 1 : -1) * passoDe(M) * (e.shiftKey ? 10 : 1);
    if (moverY(M, ch, dy)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* Configurações da aba/pasta: "↕ Altura (Y)" ao lado do "✥ Mover tudo junto" */
  function instalarGLS() {
    const G = window.GroupLayerSettings;
    if (!G || typeof G.desenhar !== 'function' || G.desenhar._y286) return !!(G && G.desenhar && G.desenhar._y286);
    const d0 = G.desenhar;
    G.desenhar = function () {
      const r = d0.apply(this, arguments);
      try {
        const st = this._st, el = this._el; if (!st || !el || el.querySelector('#gls286-y')) return r;
        const ref = el.querySelector('#gls284-junto'); if (!ref) return r;
        const M = st.mv, T = window.LayerTree, n = T && T.no(M._map, st.id);
        const html = '<div class="map-panel-field" id="gls286-y" title="Sobe ou desce TODOS os elementos d' + 'esta aba/pasta na altura (eixo Y do 3D): objetos, paredes (com as portas e janelas presas) e portas/janelas soltas. No mapa, com algo selecionado, PageUp/PageDown fazem o mesmo (Shift = 10×). Ctrl+Z desfaz."><span>↕ Altura (Y) — mover tudo</span>'
          + '<span style="display:inline-flex;gap:4px;align-items:center"><button type="button" class="btn sm secondary" data-y="-1" title="Descer">▼</button><input type="number" id="gls286-passo" value="10" min="0.1" step="0.1" style="width:64px" title="Passo em cm"> cm<button type="button" class="btn sm secondary" data-y="1" title="Subir">▲</button></span></div>';
        ref.closest('label').insertAdjacentHTML('afterend', html);
        el.querySelectorAll('#gls286-y [data-y]').forEach((b) => b.addEventListener('click', () => {
          const passo = Math.max(0.001, (+el.querySelector('#gls286-passo').value || 10) / 100) * (+b.dataset.y);
          let chaves = [];
          try { chaves = M._moverJuntoRefs({ id: st.id }).chaves; } catch (er) { chaves = []; }
          const nome = (n && n.nome) || 'aba/pasta';
          const k = moverY(M, chaves, passo, 'altura de "' + nome + '" ' + (passo > 0 ? '+' : '−') + Math.abs(passo * 100).toFixed(1) + ' cm');
          toast(k ? '↕ ' + k + ' elemento(s) ' + (passo > 0 ? 'subiram' : 'desceram') + ' ' + Math.abs(passo * 100).toFixed(1) + ' cm.' : 'Nada para mover na altura aqui.', k ? 'ok' : 'warn');
        }));
      } catch (e) { console.warn('[Altura Y 286]', e); }
      return r;
    };
    G.desenhar._y286 = true; return true;
  }
  if (!instalarGLS()) { const t = setInterval(() => { if (instalarGLS()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
  window.AlturaY286 = { moverY, chavesAlvo };
})();
