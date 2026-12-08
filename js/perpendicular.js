/* =====================================================================================================================
 * js/perpendicular.js — [285ª rodada, 24/10/2026] TRENA e TRAÇO GUIA: perpendicular com Ctrl (prolongamentos, dois modos, limite) e
 * SÍMBOLO DE ÂNGULO RETO no cruzamento usado como referência.
 *
 * Pedidos:
 *   • "Ao desenhar uma medida/traço guia e segurar o CTRL, é possível desenhar perpendicular a outras medidas/traços guia. Nas 'configurações 2D'
 *     (Trena e Traço guia) deve ter uma opção para que fique um símbolo de ângulo reto no cruzamento que foi tomado como referência (padrão
 *     ligada)" e "definir se o símbolo vai ser só 'um' ou 'quatro' (circundando o cruzamento)" → a medida/traço criado com Ctrl guarda o
 *     cruzamento (item.perp285 = { x, y, aRef, aNova, refMid }) e a planta desenha o ⌐ (um) ou os quatro cantos.
 *   • "A verificação de perpendicularidade não deve depender de cruzar o traço na grade, deve considerar também o seu PROLONGAMENTO" e "dois
 *     modos": 'último cruzado' (o último segmento — ou prolongamento — cruzado pela reta que está sendo desenhada, do começo até o cursor; se
 *     nenhum, o prolongamento do último traço/medida feito) e 'mais próximo de perpendicularidade' (de todos os testados, o que já está mais
 *     perto de 90° com a direção atual vem primeiro).
 *   • "Com milhões de medidas e traços deve ter um limite: padrão 200, configurável (0 = todos os visíveis); os mais próximos da medida/traço
 *     atual são testados primeiro."
 * Configuração (MapConfig): medidaAngRetoSimbolo285 / tracoAngRetoSimbolo285 (true), medidaAngRetoQtd285 / tracoAngRetoQtd285 ('um' | 'quatro'),
 * medidaPerpModo285 / tracoPerpModo285 ('ultimo' | 'proximo'), medidaPerpLimite285 / tracoPerpLimite285 (200).
 * ↑/↓ com o Ctrl continuam trocando entre os candidatos. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const opc = (tipo, k, pad) => { const v = cfg()[tipo + k]; return v == null ? pad : v; };
  const distPS = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)); return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y); };
  const visivel = (V, it) => it && it.visibility !== false && (!window.Mapping || !Mapping.isLayerVisible || Mapping.isLayerVisible(V._map, it.layerId));
  const seqDe = (it, i) => { const t = it && it.criadoEm ? Date.parse(it.criadoEm) : NaN; return Number.isFinite(t) ? t : i; };

  /* ─────────────── candidatos ─────────────── */
  MV._computePerpCandidates = function (start, cursor) {
    if (!this._map) return [];
    const tipo = this._perpTipo285 || 'medida', modo = opc(tipo, 'PerpModo285', 'ultimo'), lim = Math.max(0, Math.round(+opc(tipo, 'PerpLimite285', 200) || 0));
    let segs = [];
    (this._map.medidas2d || []).forEach((m, i) => { if (visivel(this, m)) segs.push({ it: m, a: { x: m.x1, y: m.y1 }, b: { x: m.x2, y: m.y2 }, seq: seqDe(m, i) }); });
    (this._map.tracos2d || []).forEach((t, i) => { if (visivel(this, t)) segs.push({ it: t, a: { x: t.x1, y: t.y1 }, b: { x: t.x2, y: t.y2 }, seq: seqDe(t, i) }); });
    segs = segs.filter((s) => Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) > 1e-6);
    if (!segs.length) return [];
    /* limite: os mais perto da medida/traço que está sendo feito (do começo até o cursor) são testados primeiro */
    const temDir = Math.hypot(cursor.x - start.x, cursor.y - start.y) > 1e-6;
    segs.forEach((s) => { s.prox = Math.min(distPS(start, s.a, s.b), temDir ? distPS(cursor, s.a, s.b) : Infinity, distPS(s.a, start, cursor), distPS(s.b, start, cursor)); });
    segs.sort((p, q) => p.prox - q.prox); if (lim > 0 && segs.length > lim) segs = segs.slice(0, lim);
    const TOL = 0.06, L = temDir ? Math.hypot(cursor.x - start.x, cursor.y - start.y) : 1, ux = temDir ? (cursor.x - start.x) / L : 0, uy = temDir ? (cursor.y - start.y) / L : 0;
    const out = [];
    segs.forEach((s) => {
      const dirAngle = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x), dl = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y), vx = (s.b.x - s.a.x) / dl, vy = (s.b.y - s.a.y) / dl;
      const perpErr = temDir ? Math.abs(ux * vx + uy * vy) : 1;   /* 0 = já perpendicular; 1 = paralelo */
      const base = { dirAngle, seg: s, perpErr, refMid: { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 } };
      const near = this._nearestPointOnSegment(start, s.a, s.b);
      if (near.dist <= TOL) { out.push(Object.assign({ point: { x: near.x, y: near.y }, dist: 0, t: 0, onSeg: true, cruzou: true }, base)); return; }
      if (!temDir) return;
      const ip = this._lineIntersect(start, cursor, s.a, s.b); if (!ip) return;
      const t = ((ip.x - start.x) * ux + (ip.y - start.y) * uy) / L, onSeg = this._nearestPointOnSegment(ip, s.a, s.b).dist <= 1e-4;
      out.push(Object.assign({ point: ip, dist: Math.hypot(ip.x - start.x, ip.y - start.y), t, onSeg, cruzou: t > 1e-6 && t <= 1 + 1e-6 }, base));
    });
    if (!out.length) return out;
    if (modo === 'proximo') { out.sort((p, q) => (p.perpErr - q.perpErr) || (p.dist - q.dist)); return out; }
    /* 'último cruzado': segmentos cruzados (o último = o mais perto do cursor) → prolongamentos cruzados → prolongamento do último feito */
    const peso = (c) => (c.cruzou && c.onSeg ? 3 : c.cruzou ? 2 : 0);
    const ultimoFeito = out.reduce((m, c) => (!m || c.seg.seq > m.seg.seq ? c : m), null);
    out.sort((p, q) => {
      const wp = peso(p), wq = peso(q); if (wp !== wq) return wq - wp;
      if (wp > 0) return q.t - p.t;   /* o último cruzado primeiro */
      if (p === ultimoFeito) return -1; if (q === ultimoFeito) return 1;
      return p.perpErr - q.perpErr;
    });
    return out;
  };
  /* o snap guarda também a direção da referência (para o símbolo) */
  MV._resolvePerpSnap = function (start, cursor) {
    const c = this._computePerpCandidates(start, cursor); if (!c.length) return null;
    let idx = (((this._perpSnapCandidateIndex || 0) % c.length) + c.length) % c.length;
    /* [287ª] "Se uma Medida ou Traço guia já está em foco, ao mover o mouse a lista é refeita […] e fica mudando de referência. Deve permanecer a
       mesma, mudando apenas se avançar na lista com as setas. Isto deve ser uma opção, desativada por padrão." — com a opção, o alvo atual é
       procurado na lista nova e o índice passa a ser a posição dele (os demais ficam nas outras posições); ↑/↓ mudam o índice e, com ele, o alvo. */
    const tipoP = this._perpTipo285 || 'medida';
    if (opc(tipoP, 'PerpManterAlvo287', false) === true) {
      const alvo = this._perpAlvo287;
      if (alvo && this._perpAlvoIdx287 === this._perpSnapCandidateIndex) { const j = c.findIndex((q) => q.seg.it === alvo); if (j >= 0) { idx = j; this._perpSnapCandidateIndex = j; } }
      this._perpAlvo287 = c[idx].seg.it; this._perpAlvoIdx287 = this._perpSnapCandidateIndex = idx;
    }
    const cand = c[idx], pa = cand.dirAngle + Math.PI / 2, pd = { x: Math.cos(pa), y: Math.sin(pa) };
    const proj = (cursor.x - start.x) * pd.x + (cursor.y - start.y) * pd.y, point = { x: start.x + pd.x * proj, y: start.y + pd.y * proj };
    const b2 = { x: cand.point.x + Math.cos(cand.dirAngle), y: cand.point.y + Math.sin(cand.dirAngle) }, marker = this._lineIntersect(start, point, cand.point, b2) || cand.point;
    /* [287ª] a ponta da referência mais perto do cruzamento (para o prolongamento pontilhado) e os dois extremos (para o destaque) */
    const A = cand.seg.a, B = cand.seg.b, ext = cand.onSeg ? null : (Math.hypot(A.x - marker.x, A.y - marker.y) < Math.hypot(B.x - marker.x, B.y - marker.y) ? A : B);
    return { point, marker, candidatesCount: c.length, activeIndex: idx, dirRef: cand.dirAngle, refMid: cand.refMid, noProlong: !cand.onSeg, refA: A, refB: B, ext };
  };
  const res0 = MV._resolveMedidaOuTracoPonto;
  MV._resolveMedidaOuTracoPonto = function (sx, sy, start, isMedida) { this._perpTipo285 = isMedida ? 'medida' : 'traco'; return res0.apply(this, arguments); };

  /* ─────────────── ao criar: guarda o cruzamento de referência ─────────────── */
  function embrulhar(nome, lista, tipo) {
    const f0 = MV[nome]; if (typeof f0 !== 'function') return;
    MV[nome] = function () {
      const info = this._perpSnapInfo, ctrl = !!this._ctrlDown, n0 = ((this._map && this._map[lista]) || []).length;
      const r = f0.apply(this, arguments);
      const fim = (rr) => {
        try {
          const L = (this._map && this._map[lista]) || []; if (!info || !ctrl || L.length <= n0) return rr;
          const it = L[L.length - 1]; if (!it || it.perp285) return rr;
          const d1 = Math.hypot(it.x1 - info.marker.x, it.y1 - info.marker.y), d2 = Math.hypot(it.x2 - info.marker.x, it.y2 - info.marker.y);
          const far = d1 > d2 ? { x: it.x1, y: it.y1 } : { x: it.x2, y: it.y2 };
          it.perp285 = { x: +info.marker.x.toFixed(5), y: +info.marker.y.toFixed(5), aRef: +info.dirRef.toFixed(6), aNova: +Math.atan2(far.y - info.marker.y, far.x - info.marker.x).toFixed(6), refMid: info.refMid ? { x: +info.refMid.x.toFixed(4), y: +info.refMid.y.toFixed(4) } : null, tipo };
          if (info.ext) it.perp285.ext = { x: +info.ext.x.toFixed(5), y: +info.ext.y.toFixed(5) };   /* [287ª] prolongamento pontilhado */
          this._perpAlvo287 = null;
          this._redrawDirty = true; try { this._saveMap && this._saveMap(); } catch (e) { /* ignora */ }
        } catch (e) { /* ignora */ }
        return rr;
      };
      return r && typeof r.then === 'function' ? r.then(fim) : fim(r);
    };
  }
  embrulhar('_onMedida2DClique', 'medidas2d', 'medida');
  embrulhar('_onTraco2DClique', 'tracos2d', 'traco');

  /* ─────────────── desenho do símbolo de ângulo reto ─────────────── */
  function simbolo(V, ctx, it, tipo) {
    const p = it.perp285; if (!p) return;
    if (p.ext && opc(tipo, 'PerpProlongamento287', true) !== false) prolongamento(V, ctx, p.ext, p, tipo);   /* [287ª] */
    if (opc(tipo, 'AngRetoSimbolo285', true) === false) return;
    const qtd = opc(tipo, 'AngRetoQtd285', 'um'), R = V._renderer, M = R.worldToScreen(p.x, p.y);
    const dir = (a) => { const q = R.worldToScreen(p.x + Math.cos(a) * 0.1, p.y + Math.sin(a) * 0.1), l = Math.hypot(q.x - M.x, q.y - M.y) || 1; return { x: (q.x - M.x) / l, y: (q.y - M.y) / l }; };
    let uR = dir(p.aRef); const uN = dir(p.aNova);
    if (p.refMid) { const m = R.worldToScreen(p.refMid.x, p.refMid.y); if ((m.x - M.x) * uR.x + (m.y - M.y) * uR.y < 0) uR = { x: -uR.x, y: -uR.y }; }   /* o canto fica do lado do traço de referência */
    const s = 10, cor = tipo === 'medida' ? '#ffcc4d' : '#c9a3ff', cantos = qtd === 'quatro' ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 1]];
    ctx.save(); ctx.setLineDash([]); ctx.lineWidth = 1.6; ctx.strokeStyle = cor; ctx.globalAlpha = 0.95;
    cantos.forEach(([a, b]) => {
      const A = { x: M.x + uR.x * s * a, y: M.y + uR.y * s * a }, B = { x: A.x + uN.x * s * b, y: A.y + uN.y * s * b }, C = { x: M.x + uN.x * s * b, y: M.y + uN.y * s * b };
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(C.x, C.y); ctx.stroke();
    });
    ctx.restore();
  }
  /** [287ª] linha pontilhada da ponta da referência até o cruzamento (quando o cruzamento está no prolongamento) */
  function prolongamento(V, ctx, de, ate, tipo) {
    const R = V._renderer, a = R.worldToScreen(de.x, de.y), b = R.worldToScreen(ate.x, ate.y); if (Math.hypot(b.x - a.x, b.y - a.y) < 2) return;
    ctx.save(); ctx.setLineDash([2, 5]); ctx.lineCap = 'round'; ctx.lineWidth = 1.6; ctx.strokeStyle = tipo === 'medida' ? 'rgba(255,204,77,.9)' : 'rgba(201,163,255,.9)';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
  }
  /** [287ª] destaque (brilho) de um segmento */
  function brilho(V, ctx, a, b, cor) {
    const R = V._renderer, A = R.worldToScreen(a.x, a.y), B = R.worldToScreen(b.x, b.y);
    ctx.save(); ctx.setLineDash([]); ctx.lineCap = 'round'; ctx.strokeStyle = cor; ctx.globalAlpha = 0.35; ctx.lineWidth = 9; ctx.shadowColor = cor; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.restore();
  }
  const d0 = MV._drawMedidasTracos2D;
  MV._drawMedidasTracos2D = function () {
    const r = d0.apply(this, arguments);
    try {
      if (!this._map || !this._renderer) return r; const ctx = this._renderer.ctx;
      (this._map.medidas2d || []).forEach((m) => { if (m.perp285 && visivel(this, m)) simbolo(this, ctx, m, 'medida'); });
      (this._map.tracos2d || []).forEach((t) => { if (t.perp285 && visivel(this, t)) simbolo(this, ctx, t, 'traco'); });
      /* prévia: enquanto desenha com Ctrl, o símbolo aparece no cruzamento (além do quadradinho e do rótulo de sempre) */
      const info = this._perpSnapInfo, draft = this._medida2dDraft || this._traco2dDraft;
      if (!draft) { this._perpAlvo287 = null; }
      if (info && draft && info.dirRef != null && this._mouseScreen) { const tipo = this._medida2dDraft ? 'medida' : 'traco', w = this._resolveMedidaOuTracoPonto(this._mouseScreen.x, this._mouseScreen.y, draft, tipo === 'medida');
        /* [287ª] destaque dos dois segmentos (o que está sendo feito e a referência em foco) e o prolongamento pontilhado da referência */
        if (opc(tipo, 'PerpDestacar287', true) !== false && info.refA && info.refB) { brilho(this, ctx, info.refA, info.refB, '#38bdf8'); brilho(this, ctx, draft, w, tipo === 'medida' ? '#ffcc4d' : '#c9a3ff'); }
        if (info.ext && opc(tipo, 'PerpProlongamento287', true) !== false) prolongamento(this, ctx, info.ext, info.marker, tipo); simbolo(this, ctx, { perp285: { x: info.marker.x, y: info.marker.y, aRef: info.dirRef, aNova: Math.atan2(draft.y - info.marker.y, draft.x - info.marker.x) || Math.atan2(w.y - info.marker.y, w.x - info.marker.x), refMid: info.refMid } }, tipo); }
    } catch (e) { /* ignora */ }
    return r;
  };
  /* ─────────────── [287ª] ícones de acesso rápido no cabeçalho da grade (barra da ferramenta Trena / Traço guia) ─────────────── */
  const svg = (d) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const ICONES = [
    { k: 'AngRetoSimbolo285', pad: true, tit: 'Símbolo de ângulo reto no cruzamento de referência', ic: svg('<path d="M4 20h16M8 20V4"/><path d="M8 15h5v5"/>') },
    { k: 'AngRetoQtd285', valores: ['um', 'quatro'], pad: 'um', tit: 'Símbolo: um canto (⌐) ou os quatro cantos em volta do cruzamento', ic: (v) => svg(v === 'quatro' ? '<path d="M12 3v18M3 12h18"/><path d="M15 9h-3V6M9 9h3M9 15h3v3M15 15h-3"/>' : '<path d="M12 3v18M3 12h18"/><path d="M12 8h4v4"/>') },
    { k: 'PerpProlongamento287', pad: true, tit: 'Prolongamento pontilhado da referência até o cruzamento', ic: svg('<path d="M3 17l7-7"/><path d="M12 8l2-2M16 4l1-1" stroke-dasharray="1.5 3"/><path d="M14 20l6-6"/>') },
    { k: 'PerpDestacar287', pad: true, tit: 'Destacar os dois segmentos envolvidos (o novo e a referência em foco)', ic: svg('<path d="M4 18L18 4" stroke-width="3.5" opacity=".35"/><path d="M4 18L18 4"/><path d="M6 6l12 12" stroke-width="3.5" opacity=".35"/><path d="M6 6l12 12"/>') },
    { k: 'PerpManterAlvo287', pad: false, tit: 'Manter a referência em foco ao mover o mouse (só ↑/↓ trocam)', ic: svg('<path d="M12 3v6M8 9h8l-1 5H9z"/><path d="M12 14v7"/>') },
    { k: 'PerpModo285', valores: ['ultimo', 'proximo'], pad: 'ultimo', tit: 'Modo: último cruzado ↔ mais perto de perpendicular', ic: (v) => svg(v === 'proximo' ? '<path d="M4 20h16M12 20V5"/><path d="M8 9l4-4 4 4"/>' : '<path d="M3 12h18M14 5l-6 14"/><circle cx="11" cy="12" r="2"/>') },
  ];
  const u0 = MV._updateToolCtx;
  if (typeof u0 === 'function') MV._updateToolCtx = function () {
    const r = u0.apply(this, arguments);
    try {
      const tipo = this._ptool === 'medida' ? 'medida' : this._ptool === 'traco' ? 'traco' : null, el = document.getElementById('map-toolctx');
      if (!tipo || !el || this._navMode || el.querySelector('.perp287-ic')) return r;
      const html = '<span class="perp287-ic" style="display:inline-flex;gap:2px;align-items:center;margin-left:6px;padding-left:6px;border-left:1px solid var(--border,#3a4250)" title="Perpendicular (Ctrl): opções rápidas — as mesmas das Configurações 2D">⊥ '
        + ICONES.map((o, i) => { const v = opc(tipo, o.k, o.pad), on = o.valores ? true : v !== false && v != null, ic = typeof o.ic === 'function' ? o.ic(v) : o.ic; return '<button type="button" class="icon-btn sm" data-perp287="' + i + '" title="' + o.tit + (o.valores ? ' (agora: ' + v + ')' : on ? ' (ligado)' : ' (desligado)') + '" style="padding:2px 4px;' + (on && !o.valores ? 'outline:2px solid var(--accent,#4f8cff);outline-offset:-2px;border-radius:5px;' : 'opacity:' + (o.valores ? 1 : 0.55) + ';') + '">' + ic + '</button>'; }).join('') + '</span>';
      /* [288ª] "o contorno azul de destaque das opções de acesso rápido está cortado em cima e embaixo" — o contorno passa para DENTRO do botão (outline-offset negativo): a barra corta o que sai dela */
      el.insertAdjacentHTML('beforeend', html);
      el.querySelectorAll('[data-perp287]').forEach((b) => b.addEventListener('click', async () => {
        const o = ICONES[+b.dataset.perp287], v = opc(tipo, o.k, o.pad), novo = o.valores ? o.valores[(o.valores.indexOf(v) + 1) % o.valores.length] : !(v !== false && v != null);
        try { await MapConfig.set({ [tipo + o.k]: novo }); } catch (e) { /* ignora */ }
        this._redrawDirty = true; const box = el.querySelector('.perp287-ic'); if (box) box.remove(); this._updateToolCtx();
      }));
    } catch (e) { console.warn('[Perpendicular 287] ícones', e); }
    return r;
  };
  window.Perpendicular285 = { simbolo, prolongamento, ICONES };
})();
