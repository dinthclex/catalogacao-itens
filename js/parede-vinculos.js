/* =====================================================================================================================
 * js/parede-vinculos.js — [288ª rodada, 25/10/2026] PAREDE: LIGAÇÕES ENTRE VÉRTICES E ARESTAS, ATRAÇÕES E DESTAQUE DE HOVER NO 2D.
 *
 * Pedidos:
 *   • "Ao ligar várias paredes pelos vértices, deve ser possível desvincular/desconectar a ligação entre os vértices daquela parede."
 *       → janela da parede, seção "🔗 Ligações das pontas": cada ponta mostra a que está ligada (vértice/aresta) e tem "Desconectar" /
 *         "Reconectar". Desconectada (w.desligada288[k] = true), a ponta continua no lugar, mas deixa de formar cadeia com as outras (clicar /
 *         arrastar a cadeia não a leva junto) e não fecha canto com elas.
 *   • "Ao clicar em um vértice de uma parede e arrastar para cima de outra parede, os vértices da outra parede devem ficar evidentes. E, se um
 *     vértice cair em cima do outro ao soltar o botão do mouse, deve aparecer uma janela de confirmação, perguntando se deve unir os vértices."
 *       → durante o arraste, os vértices das outras paredes visíveis aparecem (o que está no ímã fica maior); ao soltar em cima de um deles,
 *         janela "Unir os vértices?" (Unir = mesma coordenada e ligados; Não unir = a ponta fica ali, desconectada).
 *   • "Deve ser possível ligar o vértice de uma parede à aresta de outra." / "partir de uma aresta de parede já existente de modo que fique
 *     ligada a ela" → ímã de ARESTA no arraste da ponta e no desenho da parede (começar ou terminar no corpo de outra parede): a ponta fica
 *     na linha de centro da outra e LIGADA a ela (w.ligaAresta288[k] = { wallId, t }) — se a outra parede mudar de lugar/tamanho, a ponta
 *     acompanha; as duas formam cadeia.
 *   • "Sobre a 'atração de vértice' e a 'atração de aresta', deve ter botões de acesso rápido no cabeçalho da grade do mapa 2D." → dois botões
 *     na barra da ferramenta (Parede e Selecionar), lembrados entre sessões.
 *   • Hover: "além da linha tracejada branca, deve ter um destaque de preenchimento (transparente esbranquiçado suave) e contorno (tracejado
 *     branco fino independente de nível de zoom circundando as dimensões do objeto parede, inclusive com 'Curvatura' diferente de 0). Estes
 *     destaques devem ser ativados quando o cursor entrar na área da parede independente do nível de zoom" (antes só perto do meio).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const K = (x, y) => (+x).toFixed(4) + ',' + (+y).toFixed(4);
  const pts = (w) => [[w.x1, w.y1], [w.x2, w.y2]];
  const desl = (w, k) => !!(w && w.desligada288 && w.desligada288[k]);
  const aresta = (w, k) => (w && w.ligaAresta288 && w.ligaAresta288[k]) || null;
  const temVinc = (m) => ((m && m.walls) || []).some((w) => w.desligada288 || w.ligaAresta288);
  const nomeW = (w) => (w && (w.nome || ('Parede ' + String(w.id).slice(-4)))) || 'parede';

  /* ─────────────── atrações (botões no cabeçalho) ─────────────── */
  MV._atrVertice288 = true; MV._atrAresta288 = true;
  try { DB.getSetting('paredeAtracao288', null).then((v) => { if (v && typeof v === 'object') { MV._atrVertice288 = v.v !== false; MV._atrAresta288 = v.a !== false; } }); } catch (e) { /* ignora */ }
  const gravarAtr = () => { try { DB.setSetting('paredeAtracao288', { v: MV._atrVertice288, a: MV._atrAresta288 }); } catch (e) { /* ignora */ } };
  const SVGV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 20L12 9l9 11"/><circle cx="12" cy="9" r="3" fill="currentColor"/></svg>';
  const SVGA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18h18"/><path d="M12 5v13"/><circle cx="12" cy="18" r="2.6" fill="currentColor"/></svg>';
  const u0 = MV._updateToolCtx;
  if (typeof u0 === 'function') MV._updateToolCtx = function () {
    const r = u0.apply(this, arguments);
    try {
      const el = document.getElementById('map-toolctx'); if (!el) return r;
      /* [367ª] "os botões de 'ímãs da parede' devem aparecer quando a ferramenta Parede está selecionada ou quando se seleciona um ou mais objetos
         Parede com as ferramentas de seleção" — antes apareciam com qualquer ferramenta de seleção, mesmo sem parede selecionada */
      const temParede = !!this._selectedWallId || [...(this._toolSelection || [])].some((k) => String(k).indexOf('wall:') === 0);
      const quer = !this._navMode && (this._ptool === 'parede' || temParede);
      if (!quer) { const x = el.querySelector('.atr288'); if (x) x.remove(); return r; }
      if (el.querySelector('.atr288')) return r;
      const b = (id, on, ic, tit) => '<button type="button" class="icon-btn sm" data-atr288="' + id + '" title="' + tit + (on ? ' (ligada)' : ' (desligada)') + '" style="padding:2px 4px;' + (on ? 'outline:2px solid var(--accent,#4f8cff);outline-offset:-2px;border-radius:5px;' : 'opacity:.5;') + '">' + ic + '</button>';
      el.insertAdjacentHTML('beforeend', '<span class="atr288" style="display:inline-flex;gap:2px;align-items:center;margin-left:6px;padding-left:6px;border-left:1px solid var(--border,#3a4250)" title="Ímãs da parede">🧲 '
        + b('v', this._atrVertice288, SVGV, 'Atração de vértice: a ponta encaixa no vértice de outra parede (desenho e arraste das pontas)')
        + b('a', this._atrAresta288, SVGA, 'Atração de aresta: a ponta encaixa na linha de centro de outra parede e fica LIGADA a ela (desenho e arraste das pontas)') + '</span>');
      el.querySelectorAll('[data-atr288]').forEach((bt) => bt.addEventListener('click', () => { if (bt.dataset.atr288 === 'v') this._atrVertice288 = !this._atrVertice288; else this._atrAresta288 = !this._atrAresta288; gravarAtr(); const x = el.querySelector('.atr288'); if (x) x.remove(); this._updateToolCtx(); this._redrawDirty = true; }));
    } catch (e) { console.warn('[Parede 288] atrações', e); }
    return r;
  };

  /* ─────────────── ponto de junção da ferramenta Parede (respeita as atrações; área mínima de 8 px em qualquer zoom) ─────────────── */
  MV._computeParedeHover = function (sx, sy) {
    if (!this._map || !this._renderer) return null;
    const wp = this._screenToWorldRaw(sx, sy), z = (this._renderer.view && this._renderer.view.zoom) || 1, act = this._activeLayerId;
    const onAct = (lid) => this._renderer._layerVisible(lid) && (!lid || lid === act);
    let bE = null, dE = Infinity, bB = null, dB = Infinity;
    (this._map.walls || []).forEach((w) => {
      if (!onAct(w.layerId)) return;
      const half = Math.max(Math.max(0.02, w.espessura || 0.12) / 2, 8 / z);
      if (this._atrVertice288 !== false) pts(w).forEach(([ex, ey], k) => { if (Math.abs(wp.x - ex) <= half && Math.abs(wp.y - ey) <= half) { const d = Math.hypot(wp.x - ex, wp.y - ey); if (d < dE) { dE = d; bE = { x: ex, y: ey, kind: 'endpoint', wallId: w.id, k }; } } });
      if (this._atrAresta288 === false) return;
      const dx = w.x2 - w.x1, dy = w.y2 - w.y1, l2 = dx * dx + dy * dy; if (l2 < 1e-9) return;
      const t = Utils.clamp(((wp.x - w.x1) * dx + (wp.y - w.y1) * dy) / l2, 0, 1), px = w.x1 + t * dx, py = w.y1 + t * dy, d = Math.hypot(wp.x - px, wp.y - py);
      if (d <= half && d < dB) { dB = d; bB = { x: px, y: py, kind: 'body', wallId: w.id, t }; }
    });
    return bE || bB;
  };
  const lsn0 = MV._paredeLineSnap;
  if (typeof lsn0 === 'function') MV._paredeLineSnap = function () { if (this._atrAresta288 === false) return null; return lsn0.apply(this, arguments); };

  /* desenho da parede: começar/terminar no corpo de outra parede deixa a ponta LIGADA à aresta */
  const c0 = MV._onCanvasClick;
  MV._onCanvasClick = async function (e) {
    if (this._ptool !== 'parede' || !this._map || !this._container) return c0.apply(this, arguments);
    let join = null;
    try { const cv = this._container.querySelector('#map-canvas'), rc = cv.getBoundingClientRect(); join = this._computeParedeHover((e.clientX - rc.left) * (cv.width / rc.width), (e.clientY - rc.top) * (cv.height / rc.height)); } catch (er) { join = null; }
    const n0 = (this._map.walls || []).length, ini = this._paredeStart, jIni = this._join288Ini;
    const r = await c0.apply(this, arguments);
    try {
      const L = this._map.walls || [];
      if (L.length > n0) {
        const w = L[L.length - 1];
        [[0, ini ? jIni : null], [1, join]].forEach(([k, j]) => { if (j && j.kind === 'body' && j.wallId !== w.id) { w.ligaAresta288 = Object.assign({}, w.ligaAresta288 || {}, { [k]: { wallId: j.wallId, t: +j.t.toFixed(6) } }); } });
        if (w.ligaAresta288) { this._saveMap('parede ligada à aresta'); toast('🔗 Ponta ligada à aresta de outra parede.'); }
        this._join288Ini = null;   /* a próxima da cadeia começa no vértice desta */
      } else if (this._paredeStart && !ini) this._join288Ini = join;
      else if (!this._paredeStart) this._join288Ini = null;
    } catch (er) { console.warn('[Parede 288] ligação', er); }
    return r;
  };

  /* ─────────────── cadeia (paredes ligadas): vértices coincidentes − pontas desconectadas + ligações de aresta ─────────────── */
  const cw0 = MV._connectedWallIds;
  MV._connectedWallIds = function (startId, idx) {
    if (!temVinc(this._map)) return cw0.apply(this, arguments);
    const walls = this._map.walls || [], byId = new Map(walls.map((w) => [w.id, w])), byPoint = new Map(), adj = new Map();
    walls.forEach((w) => pts(w).forEach(([x, y], k) => { if (desl(w, k)) return; const kk = K(x, y); if (!byPoint.has(kk)) byPoint.set(kk, []); byPoint.get(kk).push(w.id); }));
    const liga = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); if (!adj.has(b)) adj.set(b, new Set()); adj.get(a).add(b); adj.get(b).add(a); };
    walls.forEach((w) => [0, 1].forEach((k) => { const l = aresta(w, k); if (l && byId.has(l.wallId) && !desl(w, k)) liga(w.id, l.wallId); }));
    const vis = new Set(), st = [startId];
    while (st.length) {
      const id = st.pop(); if (vis.has(id)) continue; vis.add(id); const w = byId.get(id); if (!w) continue;
      pts(w).forEach(([x, y], k) => { if (desl(w, k)) return; (byPoint.get(K(x, y)) || []).forEach((o) => { if (!vis.has(o)) st.push(o); }); });
      (adj.get(id) || []).forEach((o) => { if (!vis.has(o)) st.push(o); });
    }
    return [...vis];
  };
  /* junção (fechar canto) no 2D e no 3D: ponta desconectada conta como solta */
  const pc0 = MV._wallPontasConectadas284;
  if (typeof pc0 === 'function') MV._wallPontasConectadas284 = function (walls) {
    const out = pc0.apply(this, arguments); if (!(walls || []).some((w) => w.desligada288)) return out;
    const o2 = new Map(); out.forEach((v, w) => o2.set(w, w.desligada288 ? [v[0] && !desl(w, 0), v[1] && !desl(w, 1)] : v)); return o2;
  };
  (function motor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._pontasConectadas287) { setTimeout(motor, 400); return; } if (E.prototype._pontasConectadas287._p288) return;
    const e0 = E.prototype._pontasConectadas287;
    E.prototype._pontasConectadas287 = function (walls) { const out = e0.apply(this, arguments); try { (walls || []).forEach((w) => { if (!w.desligada288 || !out || !out.get) return; const v = out.get(w.id); if (v) out.set(w.id, [v[0] && !desl(w, 0), v[1] && !desl(w, 1)]); }); } catch (e) { /* ignora */ } return out; };
    E.prototype._pontasConectadas287._p288 = true;
  })();
  /** pontas ligadas a arestas acompanham a parede-alvo (mudou de lugar/tamanho) */
  function manterArestas(M) {
    const m = M._map; if (!m || !m.walls) return false; let mudou = false; const byId = new Map(m.walls.map((w) => [w.id, w]));
    m.walls.forEach((w) => { if (!w.ligaAresta288) return; [0, 1].forEach((k) => { const l = aresta(w, k); if (!l) return; const o = byId.get(l.wallId); if (!o) { delete w.ligaAresta288[k]; mudou = true; return; } if (M._pp284 && M._pp284.w === w && M._pp284.k === k) return;
      const x = +(o.x1 + (o.x2 - o.x1) * l.t).toFixed(6), y = +(o.y1 + (o.y2 - o.y1) * l.t).toFixed(6); if (k === 0 ? (Math.abs(w.x1 - x) > 1e-6 || Math.abs(w.y1 - y) > 1e-6) : (Math.abs(w.x2 - x) > 1e-6 || Math.abs(w.y2 - y) > 1e-6)) { if (k === 0) { w.x1 = x; w.y1 = y; } else { w.x2 = x; w.y2 = y; } mudou = true; } });
      if (w.ligaAresta288 && !Object.keys(w.ligaAresta288).length) delete w.ligaAresta288; });
    return mudou;
  }

  /* ─────────────── arraste da ponta (substitui o da 284ª): ímãs, vértices evidentes, confirmação de união, ligação na aresta ─────────────── */
  MV._paredePontaInicio = function (sx, sy, e, canvas) {
    if (this._navMode || (e && e.button != null && e.button !== 0)) return false;
    const hit = this._paredePontaAt284 && this._paredePontaAt284(sx, sy); if (!hit) return false;
    if (this._elLayerLocked && this._elLayerLocked(hit.w.layerId)) { try { Utils.toast('🔒 Esta parede está numa camada bloqueada.', { type: 'warn' }); e.stopImmediatePropagation(); } catch (er) { /* ignora */ } return true; }
    const w = hit.w, k = hit.k, antes = { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, desligada288: w.desligada288 ? w.desligada288.slice() : undefined, ligaAresta288: w.ligaAresta288 ? JSON.parse(JSON.stringify(w.ligaAresta288)) : undefined }, rect = canvas.getBoundingClientRect();
    this._pp284 = { w, k, antes }; this._pp288 = { alvo: null }; this._redrawDirty = true;
    const mover = (ev) => {
      const kx = canvas.width / (rect.width || 1), ky = canvas.height / (rect.height || 1), px = (ev.clientX - rect.left) * kx, py = (ev.clientY - rect.top) * ky; let p = this._renderer.screenToWorld(px, py);
      let alvo = null;
      /* [327ª] "Deve ser possível ligar um vértice de uma parede no vértice de outra, sem precisar ser por atração. O botão 'Vértices das
         paredes' pode controlar isso." — com a atração ligada, o ímã puxa durante o arraste; com ela desligada e os vértices visíveis, a ponta
         anda livre e, ao soltar perto (12 px) de um vértice, encaixa nele e pergunta se une */
      let cand = null;
      if (this._atrVertice288 !== false || this._verticesVis326 !== false) { let bd = 12; ((this._map && this._map.walls) || []).forEach((o) => { if (o === w || !this._renderer._layerVisible(o.layerId)) return; pts(o).forEach(([x, y], ko) => { const s = this._renderer.worldToScreen(x, y), d = Math.hypot(s.x - px, s.y - py); if (d < bd) { bd = d; cand = { tipo: 'v', x, y, w: o, k: ko }; } }); }); }
      if (this._atrVertice288 !== false) alvo = cand; else this._pp288.perto = cand;
      if (!alvo && this._atrAresta288 !== false) { let bd = 9; ((this._map && this._map.walls) || []).forEach((o) => { if (o === w || !this._renderer._layerVisible(o.layerId)) return; const a = this._renderer.worldToScreen(o.x1, o.y1), b = this._renderer.worldToScreen(o.x2, o.y2), dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy; if (l2 < 1) return; const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2)), d = Math.hypot(a.x + dx * t - px, a.y + dy * t - py), half = (o.espessura || 0.12) * ((this._renderer.view && this._renderer.view.zoom) || 1) / 2; if (d <= Math.max(bd, half) && (!alvo || d < alvo.d)) alvo = { tipo: 'a', x: o.x1 + (o.x2 - o.x1) * t, y: o.y1 + (o.y2 - o.y1) * t, w: o, t, d }; }); }
      if (alvo) p = { x: alvo.x, y: alvo.y };
      else {
        try { if (window.MapSelection && MapSelection.snapPoint) p = MapSelection.snapPoint(p, this._gridSnap, this._gridSnapMeters); } catch (er) { /* ignora */ }
        if (ev.shiftKey) { const o = k === 0 ? { x: w.x2, y: w.y2 } : { x: w.x1, y: w.y1 }; let L = Math.hypot(p.x - o.x, p.y - o.y); if (L > 1e-9) { const a = Math.round(Math.atan2(p.y - o.y, p.x - o.x) / (Math.PI / 12)) * (Math.PI / 12);
          /* [329ª] com o ângulo travado, o comprimento também cai na grade (a ponta não fica "fora da grade" num ângulo reto/raso) e os eixos ficam exatos */
          const gs = this._gridSnap !== false && +this._gridSnapMeters > 0 ? +this._gridSnapMeters : 0; if (gs) L = Math.max(gs, Math.round(L / gs) * gs);
          const c = Math.cos(a), sn = Math.sin(a); p = { x: o.x + (Math.abs(c) < 1e-9 ? 0 : c) * L, y: o.y + (Math.abs(sn) < 1e-9 ? 0 : sn) * L }; } }
      }
      this._pp288.alvo = alvo;
      const o = k === 0 ? { x: w.x2, y: w.y2 } : { x: w.x1, y: w.y1 }; if (Math.hypot(p.x - o.x, p.y - o.y) < 0.02) return;
      if (k === 0) { w.x1 = +p.x.toFixed(6); w.y1 = +p.y.toFixed(6); } else { w.x2 = +p.x.toFixed(6); w.y2 = +p.y.toFixed(6); }
      this._redrawDirty = true;
    };
    const fim = (unir) => {
      const alvo = this._pp288 && this._pp288.alvo; this._pp288 = null;
      const L = Object.assign({}, w.ligaAresta288 || {}); delete L[k];
      const D = (w.desligada288 || [false, false]).slice(); D[k] = false;
      if (alvo && alvo.tipo === 'a' && unir !== false) L[k] = { wallId: alvo.w.id, t: +alvo.t.toFixed(6) };   /* [289ª] "Não ligar" = fica no lugar, solta */
      if (alvo && alvo.tipo === 'v' && unir === false) D[k] = true;
      if (alvo && alvo.tipo === 'v' && unir === true && alvo.w.desligada288) { alvo.w.desligada288[alvo.k] = false; if (!alvo.w.desligada288.some(Boolean)) delete alvo.w.desligada288; }
      /* [326ª] "Unir" vale mesmo entre paredes de camadas/alturas diferentes (que não se uniriam sozinhas) */
      if (alvo && alvo.tipo === 'v' && unir === true && window.ParedeUniao326) ParedeUniao326.forcar(w, k, alvo.w, alvo.k);
      if (Object.keys(L).length) w.ligaAresta288 = L; else delete w.ligaAresta288;
      if (D.some(Boolean)) w.desligada288 = D; else delete w.desligada288;
      const depois = { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, desligada288: w.desligada288 ? w.desligada288.slice() : undefined, ligaAresta288: w.ligaAresta288 ? JSON.parse(JSON.stringify(w.ligaAresta288)) : undefined };
      if (JSON.stringify(depois) === JSON.stringify(antes)) { this._redrawDirty = true; return; }
      const aplicar = (v) => { Object.assign(w, v); ['desligada288', 'ligaAresta288'].forEach((c) => { if (v[c] === undefined) delete w[c]; }); try { Mapping.recalcBounds(this._map); } catch (er) { /* ignora */ } this._saveMap(); this._redrawDirty = true; };
      try { if (window.History && History.push) History.push({ label: 'Mover ponta da parede', undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (er) { /* ignora */ }
      aplicar(depois);
      if (alvo && alvo.tipo === 'a' && unir !== false) toast('🔗 Ponta ligada à aresta de "' + nomeW(alvo.w) + '".');
      try { if (this._wallPanelEl && this._wallPanelEl.isConnected && this._wallPanelEl.dataset.entityId === String(w.id) && this._wallPanelApi) this._wallPanelApi.refresh(w); } catch (er) { /* ignora */ }
    };
    const soltar = () => {
      window.removeEventListener('pointermove', mover, true); window.removeEventListener('pointerup', soltar, true); window.removeEventListener('pointercancel', soltar, true);
      this._pp284 = null; this._redrawDirty = true;
      /* [327ª] sem atração: soltou perto de um vértice → encaixa nele (e pergunta) */
      if (this._pp288 && !this._pp288.alvo && this._pp288.perto) { const q = this._pp288.perto; if (k === 0) { w.x1 = q.x; w.y1 = q.y; } else { w.x2 = q.x; w.y2 = q.y; } this._pp288.alvo = q; }
      const alvo = this._pp288 && this._pp288.alvo;
      if (alvo && alvo.tipo === 'v') confirmar('Unir os vértices?', 'A ponta de "' + nomeW(w) + '" caiu em cima do vértice de "' + nomeW(alvo.w) + '". Unidos, os dois vértices ficam ligados (a cadeia anda junta e o canto fecha conforme a junção). Sem unir, a ponta fica no mesmo lugar, mas solta.', 'Unir', 'Não unir', (ok) => fim(ok));
      /* [289ª] "A janela de confirmação perguntando se deve unir deve aparecer também para quando se coloca um vértice de uma parede em cima da aresta de outra parede." */
      else if (alvo && alvo.tipo === 'a') confirmar('Ligar à aresta?', 'A ponta de "' + nomeW(w) + '" caiu em cima da aresta de "' + nomeW(alvo.w) + '". Ligada, a ponta fica presa na aresta (acompanha a outra parede e forma cadeia com ela). Sem ligar, a ponta fica no mesmo lugar, mas solta.', 'Ligar', 'Não ligar', (ok) => fim(ok));
      else fim(null);
    };
    window.addEventListener('pointermove', mover, true); window.addEventListener('pointerup', soltar, true); window.addEventListener('pointercancel', soltar, true);
    try { e.preventDefault(); e.stopImmediatePropagation(); } catch (er) { /* ignora */ }
    return true;
  };
  function confirmar(titulo, texto, sim, nao, cb) {
    const md = document.createElement('div'); md.className = 'modal-backdrop'; md.style.zIndex = '10006';
    md.innerHTML = '<div class="modal-sheet" style="max-width:400px"><h3 style="margin-top:0">🔗 ' + esc(titulo) + '</h3><p style="font-size:13px;opacity:.85">' + esc(texto) + '</p><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn secondary" data-r="0">' + esc(nao) + '</button><button type="button" class="btn" data-r="1">' + esc(sim) + '</button></div></div>';
    document.body.appendChild(md); let feito = false;
    const fecha = (v) => { if (feito) return; feito = true; md.remove(); document.removeEventListener('keydown', tecla, true); cb(v); };
    const tecla = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); fecha(true); } else if (ev.key === 'Escape') { ev.preventDefault(); fecha(false); } };
    md.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => fecha(b.dataset.r === '1'));
    document.addEventListener('keydown', tecla, true); setTimeout(() => { const b = md.querySelector('[data-r="1"]'); if (b) b.focus(); }, 30);
  }

  /* ─────────────── [289ª] arrastar parede/cadeia/seleção: vértice caindo em cima de outro → confirmação ───────────────
     Pedido: "Ao clicar e arrastar uma parede ou conjunto delas já interligadas, se um vértice cair em cima de outro deve aparecer a janela de
     confirmação também." — ao soltar, cada ponta das paredes arrastadas é comparada com os vértices das paredes paradas (10 px na tela); se
     houver, pergunta: Unir = o conjunto arrastado anda o resto (alinha exato no primeiro par) e as pontas ficam ligadas; Não unir = as pontas
     que coincidirem ficam desconectadas. */
  const up0 = MV._onObjectsPointerUp;
  MV._onObjectsPointerUp = async function () {
    let movidas = null;
    try {
      /* a posição de ANTES do arraste (as paredes já andam ao vivo enquanto se arrasta — comparar com a posição no início do pointerup não
         acusava movimento nenhum) */
      if (this._map && this._wallChainDrag && this._wallChainDrag.moved) movidas = this._wallChainDrag.walls.map((q) => ({ w: q.ref, a: [q.x1, q.y1, q.x2, q.y2].join(',') }));
      else if (this._map && this._moveSelDrag && Array.isArray(this._moveSelDrag.items)) movidas = this._moveSelDrag.items.filter((it) => it.kind === 'wall').map((it) => { const w = it.ref || (this._map.walls || []).find((q) => q.id === it.id); return w ? { w, a: (it.startX1 != null ? [it.startX1, it.startY1, it.startX2, it.startY2] : [w.x1, w.y1, w.x2, w.y2]).join(',') } : null; }).filter(Boolean);
      if (movidas && !movidas.length) movidas = null;
    } catch (e) { movidas = null; }
    const r = await up0.apply(this, arguments);
    try {
      if (!movidas || this._atrVertice288 === false) return r;
      const mov = movidas.filter((q) => [q.w.x1, q.w.y1, q.w.x2, q.w.y2].join(',') !== q.a).map((q) => q.w); if (!mov.length) return r;
      const setMov = new Set(mov), R = this._renderer, pares = [];
      mov.forEach((w) => pts(w).forEach(([x, y], k) => { const s = R.worldToScreen(x, y); let best = null, bd = 10; (this._map.walls || []).forEach((o) => { if (setMov.has(o) || !R._layerVisible(o.layerId)) return; pts(o).forEach(([ox, oy], ko) => { const so = R.worldToScreen(ox, oy), d = Math.hypot(so.x - s.x, so.y - s.y); if (d < bd) { bd = d; best = { o, ko, x: ox, y: oy }; } }); }); if (best) pares.push({ w, k, x, y, alvo: best }); }));
      if (!pares.length) return r;
      const nomes = [...new Set(pares.map((p) => nomeW(p.alvo.o)))].slice(0, 3).join(', ');
      confirmar('Unir os vértices?', pares.length + ' ponta(s) das paredes arrastadas caíram em cima de vértice(s) de ' + nomes + '. Unidos, os vértices ficam ligados (a cadeia anda junta e o canto fecha conforme a junção). Sem unir, as pontas ficam onde estão, mas soltas.', 'Unir', 'Não unir', (ok) => {
        const antes = mov.map((w) => ({ w, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, d: w.desligada288 ? w.desligada288.slice() : undefined }));
        if (ok) {
          const p0 = pares[0], dx = p0.alvo.x - p0.x, dy = p0.alvo.y - p0.y;
          mov.forEach((w) => { w.x1 = +(w.x1 + dx).toFixed(6); w.y1 = +(w.y1 + dy).toFixed(6); w.x2 = +(w.x2 + dx).toFixed(6); w.y2 = +(w.y2 + dy).toFixed(6); });
          pares.forEach((p) => { const [x, y] = pts(p.w)[p.k]; if (Math.hypot(x - p.alvo.x, y - p.alvo.y) < 0.02) { if (p.k === 0) { p.w.x1 = p.alvo.x; p.w.y1 = p.alvo.y; } else { p.w.x2 = p.alvo.x; p.w.y2 = p.alvo.y; } } if (p.w.desligada288) { p.w.desligada288[p.k] = false; if (!p.w.desligada288.some(Boolean)) delete p.w.desligada288; } if (p.alvo.o.desligada288) { p.alvo.o.desligada288[p.alvo.ko] = false; if (!p.alvo.o.desligada288.some(Boolean)) delete p.alvo.o.desligada288; } });
          toast('🔗 Vértices unidos.');
        } else {
          pares.forEach((p) => { const D = (p.w.desligada288 || [false, false]).slice(); D[p.k] = true; p.w.desligada288 = D; });
          toast('⛓ As pontas ficaram soltas.');
        }
        const depois = mov.map((w) => ({ w, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, d: w.desligada288 ? w.desligada288.slice() : undefined }));
        const aplicar = (L) => { L.forEach((q) => { Object.assign(q.w, { x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2 }); if (q.d) q.w.desligada288 = q.d.slice(); else delete q.w.desligada288; }); try { Mapping.recalcBounds(this._map); } catch (e) { /* ignora */ } this._saveMap('unir vértices'); this._redrawDirty = true; };
        try { History.push({ label: ok ? 'Unir vértices das paredes' : 'Deixar pontas soltas', undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (e) { /* ignora */ }
        aplicar(depois);
      });
    } catch (e) { console.warn('[Parede 289] unir no arraste', e); }
    return r;
  };

  /* ─────────────── janela da parede: ligações das pontas ─────────────── */
  function ligacoesDe(M, w, k) {
    const m = M._map, out = []; if (!m) return out; const [x, y] = pts(w)[k], kk = K(x, y);
    (m.walls || []).forEach((o) => { if (o === w) return; pts(o).forEach(([ox, oy], ko) => { if (K(ox, oy) === kk && (!window.ParedeUniao326 || desl(w, k) || ParedeUniao326.unidas(w, k, o, ko))) out.push({ tipo: 'vértice', w: o, k: ko }); }); });   /* [326ª] só as unidas (camada/altura) */
    const l = aresta(w, k); if (l) { const o = (m.walls || []).find((q) => q.id === l.wallId); if (o) out.push({ tipo: 'aresta', w: o }); }
    (m.walls || []).forEach((o) => [0, 1].forEach((ko) => { const lo = aresta(o, ko); if (lo && lo.wallId === w.id) out.push({ tipo: 'presa na aresta', w: o, k: ko }); }));
    return out;
  }
  function htmlLig(M, w) {
    const linha = (k) => { const L = ligacoesDe(M, w, k), d = desl(w, k), ar = aresta(w, k);
      const txt = L.filter((q) => q.tipo !== 'presa na aresta').length ? L.filter((q) => q.tipo !== 'presa na aresta').map((q) => esc(nomeW(q.w)) + ' (' + q.tipo + ')').join(', ') : 'solta';
      return '<div style="display:flex;align-items:center;gap:6px;margin:3px 0;font-size:12px"><b style="min-width:52px">Ponta ' + (k + 1) + '</b><span style="flex:1;opacity:.85">' + (d ? '⛓ desconectada' + (L.length ? ' (encostada em ' + esc(L.map((q) => nomeW(q.w)).join(', ')) + ')' : '') : txt) + '</span>'
        + ((L.length || ar) ? '<button type="button" class="btn sm secondary" data-lig288="' + k + '" title="' + (d ? 'Volta a ligar esta ponta ao que ela encosta (vértice) ' : 'Desliga esta ponta das outras paredes: ela fica no lugar, mas não forma mais cadeia e não fecha canto com elas') + '">' + (d ? '🔗 Reconectar' : '⛓ Desconectar') + '</button>' : '') + '</div>'; };
    const presas = []; (M._map.walls || []).forEach((o) => [0, 1].forEach((ko) => { const lo = aresta(o, ko); if (lo && lo.wallId === w.id) presas.push(nomeW(o) + ' (ponta ' + (ko + 1) + ')'); }));
    return (M._secaoHtml ? M._secaoHtml('🔗 Ligações das pontas') : '<b>🔗 Ligações das pontas</b>') + linha(0) + linha(1)
      + (presas.length ? '<div style="font-size:11.5px;opacity:.75;margin:2px 0 4px">Presas na aresta desta parede: ' + esc(presas.join(', ')) + ' — acompanham se ela mudar.</div>' : '');
  }
  setInterval(() => [MV, window.View3D].forEach((M) => {   /* [328ª] a mesma seção na janela da parede do 2D e do Ver em 3D */
    try {
      const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !pn.getClientRects().length || !M._map) return;   /* (janela fixa: offsetParent é sempre null) */
      const w = (M._map.walls || []).find((q) => String(q.id) === pn.dataset.entityId); if (!w) return;
      let box = pn.querySelector('#wall288-lig'); const html = htmlLig(M, w);
      if (!box) { box = document.createElement('div'); box.id = 'wall288-lig'; const ref = pn.querySelector('#wall-pontascaixa'); const lab = ref && ref.closest('label'); if (lab) lab.parentNode.insertBefore(box, lab.nextSibling); else { const a = pn.querySelector('.map-panel-actions'); if (a) a.parentNode.insertBefore(box, a); else pn.appendChild(box); } }
      if (box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html;
        box.querySelectorAll('[data-lig288]').forEach((b) => b.onclick = () => {
          const k = +b.dataset.lig288, antes = { d: w.desligada288 ? w.desligada288.slice() : undefined, l: w.ligaAresta288 ? JSON.parse(JSON.stringify(w.ligaAresta288)) : undefined };
          const D = (w.desligada288 || [false, false]).slice(); D[k] = !D[k];
          if (D[k] && aresta(w, k)) { const L = Object.assign({}, w.ligaAresta288); delete L[k]; if (Object.keys(L).length) w.ligaAresta288 = L; else delete w.ligaAresta288; }
          if (D.some(Boolean)) w.desligada288 = D; else delete w.desligada288;
          const depois = { d: w.desligada288 ? w.desligada288.slice() : undefined, l: w.ligaAresta288 ? JSON.parse(JSON.stringify(w.ligaAresta288)) : undefined };
          const aplicar = (v) => { if (v.d) w.desligada288 = v.d.slice(); else delete w.desligada288; if (v.l) w.ligaAresta288 = JSON.parse(JSON.stringify(v.l)); else delete w.ligaAresta288; M._saveMap('ligação da parede'); M._redrawDirty = true; try { if (window.View3D && View3D._container && View3D._rebuildScene) View3D._rebuildScene(); } catch (er) { /* ignora */ } };
          try { History.push({ label: D[k] ? 'Desconectar ponta da parede' : 'Reconectar ponta da parede', undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (er) { /* ignora */ }
          aplicar(depois); toast(D[k] ? '⛓ Ponta ' + (k + 1) + ' desconectada.' : '🔗 Ponta ' + (k + 1) + ' reconectada.');
        });
      }
    } catch (e) { /* ignora */ }
  }), 400);

  /* ─────────────── desenho: vértices evidentes no arraste + hover com preenchimento e contorno ─────────────── */
  function contornoParede(w) {
    const e = Math.max(0.005, +w.espessura || 0.12) / 2, P = (window.ParedesCurvas && Math.abs(+w.curva || 0) >= 0.01) ? ParedesCurvas.pontos(w) : pts(w);
    const ini = (w.pontasCaixa ? e : 0), esq = [], dir = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      let x = P[i][0], y = P[i][1]; if (ini && (i === 0 || i === P.length - 1)) { const s = i === 0 ? -1 : 1; x += s * dx / l * ini; y += s * dy / l * ini; }
      esq.push([x + nx * e, y + ny * e]); dir.push([x - nx * e, y - ny * e]);
    }
    return esq.concat(dir.reverse());
  }
  function dentro(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi)) c = !c; } return c; }
  function paredeSobCursor(M) {
    const ms = M._mouseScreen; if (!ms || !M._map || !M._renderer) return null; const wp = M._screenToWorldRaw(ms.x, ms.y), z = (M._renderer.view && M._renderer.view.zoom) || 1, tolM = 3 / z;
    let best = null;
    (M._map.walls || []).forEach((w) => {
      if (w.visibility === false || !M._renderer._layerVisible(w.layerId) || (M._layerInteractable && !M._layerInteractable(w.layerId))) return;
      const mx = Math.min(w.x1, w.x2) - 1 - Math.abs(+w.curva || 0), Mx = Math.max(w.x1, w.x2) + 1 + Math.abs(+w.curva || 0), my = Math.min(w.y1, w.y2) - 1 - Math.abs(+w.curva || 0), My = Math.max(w.y1, w.y2) + 1 + Math.abs(+w.curva || 0);
      if (wp.x < mx || wp.x > Mx || wp.y < my || wp.y > My) return;
      const poly = contornoParede(w); let ok = dentro(poly, wp.x, wp.y);
      if (!ok && (+w.espessura || 0.12) * z < 6) { const P = (window.ParedesCurvas && Math.abs(+w.curva || 0) >= 0.01) ? ParedesCurvas.pontos(w) : pts(w); for (let i = 0; i < P.length - 1 && !ok; i++) ok = M._distToSegment(wp.x, wp.y, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]) <= tolM; }   /* parede fina demais na tela: 3 px de folga */
      if (ok) best = { w, poly };
    });
    return best;
  }
  const d0 = MV._drawMedidasTracos2D;
  MV._drawMedidasTracos2D = function () {
    const r = d0 ? d0.apply(this, arguments) : undefined;
    try { if (temVinc(this._map) && manterArestas(this)) { this._redrawDirty = true; this._saveMap && this._saveMap('ponta presa na aresta'); } } catch (e) { /* ignora */ }
    try {
      const R = this._renderer; if (!R || !this._map || this._mode !== 'view') return r; const ctx = R.ctx;
      /* vértices das outras paredes durante o arraste de uma ponta */
      if (this._pp284 && (this._atrVertice288 !== false || this._verticesVis326 !== false)) {   /* [327ª] também com o botão ◉ Vértices (sem atração) */
        const w0 = this._pp284.w, alvo = this._pp288 && (this._pp288.alvo || this._pp288.perto); ctx.save(); ctx.setLineDash([]);
        (this._map.walls || []).forEach((o) => { if (o === w0 || !R._layerVisible(o.layerId)) return; pts(o).forEach(([x, y], ko) => { const s = R.worldToScreen(x, y); if (s.x < -20 || s.y < -20 || s.x > R.canvas.width + 20 || s.y > R.canvas.height + 20) return; const on = alvo && alvo.tipo === 'v' && alvo.w === o && alvo.k === ko; ctx.beginPath(); ctx.arc(s.x, s.y, on ? 8 : 4.5, 0, Math.PI * 2); ctx.fillStyle = on ? 'rgba(255,209,102,.95)' : 'rgba(255,255,255,.85)'; ctx.fill(); ctx.lineWidth = on ? 2.5 : 1.5; ctx.strokeStyle = on ? '#b45309' : '#2563eb'; ctx.stroke(); }); });
        if (alvo && alvo.tipo === 'a') { const s = R.worldToScreen(alvo.x, alvo.y); ctx.beginPath(); ctx.moveTo(s.x - 7, s.y); ctx.lineTo(s.x + 7, s.y); ctx.moveTo(s.x, s.y - 7); ctx.lineTo(s.x, s.y + 7); ctx.lineWidth = 2.5; ctx.strokeStyle = '#22c55e'; ctx.stroke(); }
        ctx.restore();
      }
      /* hover da parede: preenchimento esbranquiçado suave + contorno tracejado fino (1 px em qualquer zoom), em toda a área (inclusive curva) */
      if (this._ptool === 'select' && !this._navMode && !this._pp284 && !this._wallChainDrag && !this._moveSelDrag && !this._groupDrag) {
        const h = paredeSobCursor(this); this._hoverParede288 = h ? h.w.id : null;
        /* [327ª] "o hover com o tracejado branco independente de zoom deve ser aplicado, mesmo quando o objeto Parede estiver selecionado" */
        if (h) {
          const sel = !!((this._toolSelection && this._toolSelection.has('wall:' + h.w.id)) || String(this._selectedWallId) === String(h.w.id));
          ctx.save(); ctx.beginPath(); h.poly.forEach(([x, y], i) => { const s = R.worldToScreen(x, y); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.closePath();
          ctx.fillStyle = sel ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.14)'; ctx.fill(); ctx.setLineDash([4, 3]); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.stroke(); ctx.restore();
        }
      } else this._hoverParede288 = null;
    } catch (e) { /* ignora */ }
    return r;
  };
  /* o hover precisa redesenhar quando o cursor entra/sai de uma parede */
  document.addEventListener('pointermove', () => { try { const M = MV; if (!M._map || M._ptool !== 'select' || M._navMode) return; const h = paredeSobCursor(M), id = h ? h.w.id : null; if (id !== (M._hoverParede288 || null)) M._redrawDirty = true; } catch (e) { /* ignora */ } }, { passive: true });
  window.ParedeVinculos288 = { contornoParede, paredeSobCursor, ligacoesDe, manterArestas, confirmar };
})();
