/* =====================================================================================================================
 * js/parede-vertices.js — [326ª rodada, 03/11/2026] BOTÃO "◉ VÉRTICES" NO CABEÇALHO DA GRADE DO 2D (paredes)
 *
 * Pedido verbatim: "Os vértices das paredes devem ser controlados se aparecem ou não com um botão de controle no cabeçalho da grade do mapa
 * 2D, quando o objeto Parede está selecionado. Assim não haverá este problema. [...] A região de tolerância do vértice deve surgir quando o
 * vértices estiver habilitado para aparecer e a parede estiver selecionada."
 *   • Ferramenta Parede ou Selecionar com parede selecionada: botão "◉ Vértices" (ligado = as bolinhas das pontas aparecem na parede
 *     selecionada e dá para arrastá-las; desligado = sem bolinhas e sem a área de clique delas — o clique pega só o desenho da parede).
 *   • Lembrado entre sessões (DB 'paredeVertices326'); padrão: ligado (como antes).
 *   • Quem respeita a chave: js/parede-pontas.js (_paredePontaAt284 e o desenho das bolinhas).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  MV._verticesVis326 = true;
  try { DB.getSetting('paredeVertices326', null).then((v) => { if (v === false) { MV._verticesVis326 = false; MV._redrawDirty = true; } }); } catch (e) { /* ignora */ }
  const SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 18L19 6"/><circle cx="5" cy="18" r="3" fill="currentColor"/><circle cx="19" cy="6" r="3" fill="currentColor"/></svg>';
  const temParedeSel = (M) => !!(window.ParedePontas284 && ParedePontas284.selecionadas(M).length);
  MV.alternarVertices326 = function (v) {
    this._verticesVis326 = v != null ? !!v : !this._verticesVis326;
    try { DB.setSetting('paredeVertices326', this._verticesVis326); } catch (e) { /* ignora */ }
    this._pp284h = null; this._redrawDirty = true;
    try { Utils.toast(this._verticesVis326 ? '◉ Vértices das paredes visíveis (bolinhas nas pontas da parede selecionada).' : '○ Vértices das paredes ocultos: o clique pega só o desenho da parede.', { duration: 2200 }); } catch (e) { /* ignora */ }
    try { this._updateToolCtx(); } catch (e) { /* ignora */ }
  };
  const u0 = MV._updateToolCtx;
  if (typeof u0 === 'function') MV._updateToolCtx = function () {
    const r = u0.apply(this, arguments);
    try {
      const el = document.getElementById('map-toolctx'); if (!el || this._navMode || el.querySelector('[data-vert326]')) return r;
      if (!(this._ptool === 'parede' || (this._ptool === 'select' && temParedeSel(this)))) return r;
      const on = this._verticesVis326 !== false;
      /* perto do começo da barra (a barra rola na horizontal e o fim dela fica escondido em telas estreitas) */
      /* [327ª] "O botão 'Vértices das paredes' deve ficar próximo dos botões de atração." — dentro do grupo 🧲 (atração de vértice e de aresta) */
      const grupoAtr = el.querySelector('.atr288');
      (grupoAtr ? { insertAdjacentHTML: (a, h) => grupoAtr.insertAdjacentHTML('beforeend', h) } : (el.querySelector('.map2d-toolctx-label') || { insertAdjacentHTML: (a, h) => el.insertAdjacentHTML('beforeend', h) })).insertAdjacentHTML('afterend', '<button type="button" class="icon-btn sm" data-vert326 title="Vértices das paredes: ' + (on ? 'VISÍVEIS — as pontas da parede selecionada têm bolinhas para arrastar e, ao arrastar uma, os vértices das outras paredes aparecem; soltar em cima de um deles encaixa e pergunta se une (mesmo com a atração desligada). Clique para ocultar' : 'OCULTOS — sem bolinhas e sem a área de clique delas (clique para mostrar)') + '" style="margin-left:6px;display:inline-flex;align-items:center;gap:3px;padding:2px 6px;' + (on ? 'outline:2px solid var(--accent,#4f8cff);outline-offset:-2px' : 'opacity:.7') + '">' + SVG + '<span style="font-size:12px">Vértices</span></button>');
      el.querySelector('[data-vert326]').addEventListener('click', () => this.alternarVertices326());
    } catch (e) { console.warn('[Vértices 326]', e); }
    return r;
  };
  window.ParedeVertices326 = { visiveis: () => MV._verticesVis326 !== false };
})();
