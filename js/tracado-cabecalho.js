/* =====================================================================================================================
 * js/tracado-cabecalho.js — [247ª rodada, 15/10/2026] CABEÇALHO DO MAPA 2D PARA ESTRADAS E FERROVIAS (window.TracadoCabecalho).
 *
 * Pedido: "Ao selecionar o objeto Estrada, no cabeçalho da grade do mapa 2D é que deve ter a opção de ser o bloco inteiro ou o modo livre
 * para ir colocando ponto a ponto. Deve ser possível colocar uma reta de um ponto até outro, quando se for fazer uma curva e se desejar
 * colocar como bézier, deve ser possível selecionar em botões no cabeçalho (um botão para fazer um traçado reto e outro botão para fazer um
 * traçado curvo, podendo controlar opcionalmente os pontos de controle). O snap de graus deve ser a partir do 0 grau, variando de 15 em 15
 * graus. [...] o desenho é na própria grade do mapa 2D e fica como 'planta de planejamento' ou 'já construída'. [...] Deve ser possível
 * definir onde haverá elevação (pontes) e rebaixamento (abaixo do solo)."
 *
 * COMO FUNCIONA (sem mexer no mapview.js — os métodos do MapView são embrulhados em tempo de execução):
 *   • Ferramenta Objetos com "Estrada" ou "Ferrovia" escolhida → o cabeçalho (#map-toolctx) ganha a seção 🛣️ Traçado:
 *       ▦ Bloco inteiro (o comportamento de sempre: um clique carimba o objeto inteiro) | ✎ Livre (ponto a ponto na grade);
 *       ╱ Reto | ∿ Curvo (Bézier cúbica) | ◇ Alças (mostra/arrasta os pontos de controle) | ∠ 15° (snap angular a partir do 0°);
 *       ▬ Nível | 🌉 Ponte | ⛏️ Subsolo (modificador vertical do PRÓXIMO trecho; o selo no meio de cada trecho troca o de um já desenhado);
 *       📐 Planta de planejamento | ✅ Já construída (vale também para o modo Bloco); ✅ Concluir · ↶ Desfazer · ✕ Cancelar.
 *   • MODO LIVRE: os cliques do botão esquerdo no canvas são capturados ANTES do MapView (fase de captura na janela) — o pan com o botão
 *     do meio/direito e o zoom da roda continuam com o mapa. Clique = novo ponto; no modo Curvo, clicar e ARRASTAR define a tangente de
 *     saída (como a caneta dos editores vetoriais); arrastar uma alça (◆ rosa) muda a curva; arrastar um ponto o move; clicar no 1º ponto
 *     fecha o circuito; Enter / duplo clique / ✅ Concluir finaliza; Backspace desfaz; Esc cancela; Shift desliga o snap enquanto segurado;
 *     PageUp/PageDown = altura do próximo ponto (±0,5 m; Shift ±5 m). As pontas encaixam nas pontas de outras estradas/ferrovias.
 *   • SNAP: θ = atan2(dz, dx) a partir do ponto anterior, travado em k·15° (0°, 15°, 30°… medido do eixo +X), comprimento projetado
 *     (Tracado.snapAngulo) e arredondado a 0,5 m.
 *   • AO CONCLUIR: cria o objeto (estrada no modelo escolhido na barra, ou ferrovia modelo 'livre') com obj.tracado.pts no formato
 *     [x, z, y, arco, { s: 'reto'|'curvo', c1, c2, v: 'ponte'|'subsolo' }] e, em planta de planejamento, obj.obra = Tracado.novaObra(o) —
 *     a Construtora viária (estradas) ou a Operadora ferroviária (trilhos) passa a construir passo a passo no 3D.
 * Estado do cabeçalho: localStorage (conveniência por pessoa). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2, TIPOS = { estrada: 1, ferrovia: 1 }, CHAVE = 'tracadoCabecalho';
  const toast = (t, tipo) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2400, type: tipo }); } catch (e) { /* ignora */ } };
  const E = Object.assign({ modo: 'bloco', seg: 'reto', alcas: true, snap: true, plano: false, vert: null }, (() => { try { return JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch (e) { return {}; } })());
  const gravarE = () => { try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (e) { /* ignora */ } };
  const MV = () => window.MapView, TR = () => window.Tracado;
  /** Tipo armado na ferramenta Objetos, se for estrada/ferrovia. */
  function armado() { const M = MV(); return M && M._ptool === 'objects' && !M._navMode && typeof M._objectStampType === 'string' && TIPOS[M._objectStampType] ? M._objectStampType : null; }
  const largura = (tipo) => (tipo === 'ferrovia' ? 5 : ((window.Estradas && Estradas.SECOES && Estradas.SECOES[modeloEstrada()]) || { W: 13 }).W);
  const modeloEstrada = () => { const M = MV(); return (M && M._objectStampModelo && M._objectStampModelo.estrada) || 'rua'; };

  /* ─────────────────────────── cabeçalho ─────────────────────────── */
  const bt = (id, txt, ativo, tit, extra) => '<button type="button" class="icon-btn sm' + (ativo ? ' active' : '') + '" id="' + id + '" title="' + tit + '"' + (extra || '') + '>' + txt + '</button>';
  function html(tipo) {
    const livre = E.modo === 'livre', n = D ? D.pts.length : 0;
    return '<span class="tracadoCab" style="display:inline-flex;gap:4px;flex-wrap:nowrap;align-items:center;margin-left:4px;padding-left:6px;border-left:1px solid rgba(148,163,184,.35);flex:1 1 auto;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;white-space:nowrap">'
      + '<span class="map2d-toolctx-label">' + (tipo === 'ferrovia' ? '🛤️' : '🛣️') + ' Traçado</span>'
      + bt('tracadoCab-bloco', '▦ Bloco inteiro', !livre, 'Coloca o objeto inteiro como um bloco (um clique na grade)')
      + bt('tracadoCab-livre', '✎ Livre', livre, 'Desenha ponto a ponto na grade: retas e curvas de Bézier, snap de 15°, pontes e subsolo')
      + (livre ? '<span style="opacity:.4">|</span>' + bt('tracadoCab-reto', '╱ Reto', E.seg === 'reto', 'Próximos trechos em linha reta (ponto A → ponto B)')
        + bt('tracadoCab-curvo', '∿ Curvo', E.seg === 'curvo', 'Próximos trechos em Bézier cúbica, tangente ao trecho anterior. Clique e arraste para definir a tangente; as alças (◆) podem ser arrastadas')
        + bt('tracadoCab-alcas', '◇ Alças', E.alcas, 'Mostra e permite arrastar os pontos de controle (alças) das curvas de Bézier')
        + bt('tracadoCab-snap', '∠ 15°', E.snap, 'Snap angular: a direção a partir do ponto anterior trava de 15 em 15 graus a partir do 0° (Shift inverte enquanto segurado)')
        + '<span style="opacity:.4">|</span>' + bt('tracadoCab-vnivel', '▬ Nível', !E.vert, 'Próximo trecho no nível do terreno')
        + bt('tracadoCab-vponte', '🌉 Ponte', E.vert === 'ponte', 'Próximo trecho ELEVADO (ponte/viaduto com pilares automáticos até o chão)')
        + bt('tracadoCab-vsub', '⛏️ Subsolo', E.vert === 'subsolo', 'Próximo trecho ABAIXO DO SOLO (galeria/túnel aberto pela tuneladora)') : '')
      + '<span style="opacity:.4">|</span>' + bt('tracadoCab-plano', '📐 Planta', E.plano, 'Fica como planta (guia tracejada); a ' + (tipo === 'ferrovia' ? 'Operadora ferroviária' : 'Construtora viária') + ' constrói passo a passo com as máquinas (abra o 3D)')
      + bt('tracadoCab-pronta', '✅ Já construída', !E.plano, 'Surge pronta na hora')
      + (livre ? '<span style="opacity:.4">|</span>' + bt('tracadoCab-ok', '✔ Concluir', false, 'Finaliza o traçado (Enter ou duplo clique)', n >= 2 ? '' : ' disabled') + bt('tracadoCab-desf', '↶', false, 'Desfaz o último ponto (Backspace)', n ? '' : ' disabled') + bt('tracadoCab-cancel', '✕', false, 'Cancela o traçado (Esc)', n ? '' : ' disabled') : '')
      + '<span class="map2d-toolctx-info" id="tracadoCab-info" style="font-size:11px">' + (livre ? (n ? n + ' pt · Enter conclui' : 'clique o 1º ponto') : (E.plano ? 'clique: nasce como planta' : 'clique: bloco pronto')) + '</span></span>';
  }
  function ligar(el, tipo) {
    const q = (id) => el.querySelector('#' + id), set = (k, v) => () => { E[k] = v; gravarE(); MV()._updateToolCtx(); };
    const on = (id, fn) => { const b = q(id); if (b) { ['pointerdown', 'mousedown'].forEach((ev) => b.addEventListener(ev, (e) => e.stopPropagation())); b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); } };
    on('tracadoCab-bloco', () => { if (D && D.pts.length) cancelar(); set('modo', 'bloco')(); });
    on('tracadoCab-livre', set('modo', 'livre')); on('tracadoCab-reto', set('seg', 'reto')); on('tracadoCab-curvo', set('seg', 'curvo'));
    on('tracadoCab-alcas', () => set('alcas', !E.alcas)()); on('tracadoCab-snap', () => set('snap', !E.snap)());
    on('tracadoCab-vnivel', set('vert', null)); on('tracadoCab-vponte', set('vert', 'ponte')); on('tracadoCab-vsub', set('vert', 'subsolo'));
    on('tracadoCab-plano', set('plano', true)); on('tracadoCab-pronta', set('plano', false));
    on('tracadoCab-ok', () => concluir()); on('tracadoCab-desf', () => desfazer()); on('tracadoCab-cancel', () => cancelar());
    void tipo;
  }

  /* ─────────────────────────── sessão de desenho (modo livre) ─────────────────────────── */
  let D = null, ov = null, hud = null, raf = 0, ativoCap = false;
  const sessao = (tipo) => { if (!D || D.tipo !== tipo) D = { tipo, pts: [], cursor: null, drag: null, altura: 0, tUlt: 0, shift: false, fechado: false }; return D; };
  const canvas = () => { const M = MV(), R = M && M._renderer; return R && R.canvas && R.canvas.isConnected ? R.canvas : null; };
  function px(e) { const cv = canvas(), r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.width / Math.max(1, r.width)), y: (e.clientY - r.top) * (cv.height / Math.max(1, r.height)) }; }
  function mundo(s) { const w = MV()._renderer.screenToWorld(s.x, s.y); return { x: w.x, z: w.y }; }
  const tela = (x, z) => MV()._renderer.worldToScreen(x, z);
  /** Pontos no formato do Tracado (coordenadas de MUNDO), para a pré-visualização. */
  const comoArr = (lst) => lst.map((p) => [p.x, p.z, p.y || 0, 0, p.ext ? { s: p.ext.s, v: p.ext.v, c1: p.ext.c1 ? [p.ext.c1.x, p.ext.c1.z] : null, c2: p.ext.c2 ? [p.ext.c2.x, p.ext.c2.z] : null } : null]);
  /** Tangente no fim do traçado (para a próxima Bézier sair tangente). */
  function tangenteFim(lst) {
    const u = lst[lst.length - 1]; if (!u) return null; if (u.tanSai) return u.tanSai; if (lst.length < 2) return null;
    const h = TR().horizontal(comoArr(lst).map(TR().P), false), r = h.raw, a = r[r.length - 2], b = r[r.length - 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / l, z: (b.z - a.z) / l };
  }
  /** Pontas de outras estradas/ferrovias de traçado livre (mundo). */
  function pontas() {
    const M = MV(), m = M && M._map, out = []; if (!m || !TR()) return out;
    (m.objects || []).forEach((o) => { if (!TR().ehTracado(o)) return; try { const A = TR().amostrar(o, 2); if (A.fechado) return; [0, A.L].forEach((s) => { const p = TR().noS(A, s), w = TR().paraMundo(o, p.x, p.z); out.push(w); }); } catch (e) { /* ignora */ } });
    return out;
  }
  /** Ajusta o cursor: encaixe nas pontas de outras vias; snap de 15° a partir do ponto anterior (Shift inverte). */
  function ajustar(w, s) {
    const tol = 12, pn = pontas().find((p) => { const q = tela(p.x, p.z); return Math.hypot(q.x - s.x, q.y - s.y) < tol; });
    if (pn) return { x: pn.x, z: pn.z, encaixe: true };
    const ult = D.pts[D.pts.length - 1], snap = E.snap !== !!D.shift;
    if (!ult || !snap) return { x: w.x, z: w.z };
    const r = TR().snapAngulo(ult, w, 15, 0.5); return { x: r.x, z: r.z, graus: r.graus, L: r.L };
  }
  /** Ext do novo trecho A→B conforme o cabeçalho (Bézier com alças automáticas tangentes ao trecho anterior). */
  function extNovo(A, B, lst) {
    const e = { s: E.seg, v: E.vert || null };
    if (E.seg === 'curvo' && A) { const h = TR().alcasAuto(A, B, tangenteFim(lst)); e.c1 = h.c1; e.c2 = h.c2; }
    return e;
  }
  function pertoDe(s, lista, tol) { let b = -1, bd = tol || 9; lista.forEach((q, i) => { if (!q) return; const t = tela(q.x, q.z), d = Math.hypot(t.x - s.x, t.y - s.y); if (d < bd) { bd = d; b = i; } }); return b; }
  /** Selos (meio de cada trecho) para trocar nível/ponte/subsolo. */
  function selos() {
    if (D.pts.length < 2) return [];
    const h = TR().horizontal(comoArr(D.pts).map(TR().P), !!D.fechado), out = [];
    for (let k = 1; k < h.idx.length; k++) { const a = h.idx[k - 1], b = h.idx[k], m = h.raw[Math.round((a + b) / 2)]; out.push({ x: m.x, z: m.z, i: k % D.pts.length === 0 && D.fechado ? 0 : k }); }
    return out;
  }

  function onDown(e) {
    const cv = canvas(); if (!ativoCap || !cv || e.target !== cv || e.button !== 0) return;
    e.preventDefault(); e.stopImmediatePropagation(); try { cv.setPointerCapture && cv.setPointerCapture(e.pointerId); } catch (err) { /* ignora */ }
    const s = px(e), w = mundo(s);
    /* 1) alças */
    if (E.alcas) for (let i = 1; i < D.pts.length; i++) { const x = D.pts[i].ext; if (!x || x.s !== 'curvo' || !x.c1) continue; const k = pertoDe(s, [x.c1, x.c2], 8); if (k >= 0) { D.drag = { tipo: 'alca', i, k: k ? 'c2' : 'c1' }; return; } }
    /* 2) selos de nível/ponte/subsolo */
    const sl = selos(), ks = pertoDe(s, sl, 8);
    if (ks >= 0) { const p = D.pts[sl[ks].i]; if (p) { p.ext = p.ext || { s: 'reto' }; p.ext.v = !p.ext.v ? 'ponte' : p.ext.v === 'ponte' ? 'subsolo' : null; desenhar(); atualizarInfo(); } return; }
    /* 3) vértices (arrastar; 1º ponto fecha; último + duplo clique conclui) */
    const kv = pertoDe(s, D.pts, 9);
    if (kv >= 0) { D.drag = { tipo: 'vert', i: kv, s0: s, movido: false }; return; }
    /* 4) novo ponto */
    const agora = performance.now(), p = ajustar(w, s), ult = D.pts[D.pts.length - 1];
    if (ult && agora - D.tUlt < 380 && Math.hypot(p.x - ult.x, p.z - ult.z) < 1.5) { concluir(); return; }
    if (ult && Math.hypot(p.x - ult.x, p.z - ult.z) < 0.3) return;
    const novo = { x: p.x, z: p.z, y: D.altura, ext: ult ? extNovo(ult, p, D.pts) : null };
    D.pts.push(novo); D.tUlt = agora; D.drag = { tipo: 'novo', i: D.pts.length - 1, s0: s };
    desenhar(); atualizarCab();
  }
  function onMove(e) {
    const cv = canvas(); if (!ativoCap || !cv) return;
    if (e.target !== cv && !D.drag) return;
    if (e.buttons === 0 || D.drag) { e.stopImmediatePropagation(); const M = MV(); M._mouseScreen = null; M._hoverPoint = null; }
    if (e.buttons & 6) return;   /* pan com o botão do meio/direito: deixa o mapa tratar */
    const s = px(e), w = mundo(s); D.mouse = { w, s };
    const g = D.drag;
    if (g && g.tipo === 'alca') { const x = D.pts[g.i].ext; x[g.k] = { x: w.x, z: w.z }; if (g.k === 'c2') D.pts[g.i].tanSai = null; }
    else if (g && g.tipo === 'vert') {
      if (Math.hypot(s.x - g.s0.x, s.y - g.s0.y) > 4) g.movido = true;
      if (g.movido) { const q = D.pts[g.i], dx = w.x - q.x, dz = w.z - q.z, mv = (x, k) => { if (x && x[k]) x[k] = { x: x[k].x + dx, z: x[k].z + dz }; }; mv(q.ext, 'c2'); mv(D.pts[g.i + 1] && D.pts[g.i + 1].ext, 'c1'); q.x = w.x; q.z = w.z; }
    } else if (g && g.tipo === 'novo') {
      const q = D.pts[g.i]; if (q.ext && q.ext.s === 'curvo' && Math.hypot(s.x - g.s0.x, s.y - g.s0.y) > 6) { const v = { x: w.x - q.x, z: w.z - q.z }, l = Math.hypot(v.x, v.z) || 1; q.ext.c2 = { x: q.x - v.x, z: q.z - v.z }; q.tanSai = { x: v.x / l, z: v.z / l }; }
    } else D.cursor = ajustar(w, s);
    desenhar();
  }
  function onUp(e) {
    if (!ativoCap || !D || !D.drag) return; const g = D.drag; D.drag = null; e.stopImmediatePropagation();
    if (g.tipo === 'vert' && !g.movido) {
      if (g.i === 0 && D.pts.length >= 3) { D.fechado = true; concluir(); return; }
      if (g.i === D.pts.length - 1 && performance.now() - D.tUlt < 420) { concluir(); return; }
      D.tUlt = performance.now();
    }
    desenhar(); atualizarCab();
  }
  function bloqueia(e) { const cv = canvas(); if (ativoCap && cv && e.target === cv && (e.button === 0 || e.type === 'dblclick')) { e.preventDefault(); e.stopImmediatePropagation(); } }
  function onKey(e) {
    if (!ativoCap || !D) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.key === 'Shift') { D.shift = e.type === 'keydown'; if (D.mouse) D.cursor = ajustar(D.mouse.w, D.mouse.s); desenhar(); return; }
    if (e.type !== 'keydown') return;
    const k = e.key, para = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (k === 'Enter') { para(); concluir(); }
    else if (k === 'Escape') { if (D.pts.length) { para(); cancelar(); } }
    else if (k === 'Backspace' || k === 'Delete') { if (D.pts.length) { para(); desfazer(); } }
    else if (k === 'PageUp' || k === 'PageDown') { para(); D.altura = +(D.altura + (k === 'PageUp' ? 1 : -1) * (e.shiftKey ? 5 : 0.5)).toFixed(2); desenhar(); }
  }
  function desfazer() { if (!D || !D.pts.length) return; D.pts.pop(); D.fechado = false; desenhar(); atualizarCab(); }
  function cancelar() { if (D) { D.pts = []; D.fechado = false; D.cursor = null; D.drag = null; } desenhar(); atualizarCab(); }
  function atualizarCab() { const M = MV(); if (M && armado()) { try { M._updateToolCtx(); } catch (e) { /* ignora */ } } }
  function atualizarInfo() { const el = document.getElementById('tracadoCab-info'); if (el && D) el.textContent = D.pts.length ? D.pts.length + ' pt · Enter conclui' : 'clique o 1º ponto'; }

  /* ─────────────────────────── desenho do overlay ─────────────────────────── */
  function desenhar() {
    const cv = canvas(); if (!ov || !cv || !D) return; const M = MV(), z = M._renderer.view.zoom, g = ov.getContext('2d');
    if (ov.width !== cv.width || ov.height !== cv.height) { ov.width = cv.width; ov.height = cv.height; }
    ov.style.left = cv.offsetLeft + 'px'; ov.style.top = cv.offsetTop + 'px'; ov.style.width = cv.clientWidth + 'px'; ov.style.height = cv.clientHeight + 'px';
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ov.width, ov.height);
    const lst = D.pts.slice(), c = D.cursor, ult = lst[lst.length - 1];
    if (c && ult && !D.drag) lst.push({ x: c.x, z: c.z, y: D.altura, ext: extNovo(ult, c, D.pts), prev: true });
    const W = largura(D.tipo) * z;
    ov.style.display = lst.length ? '' : 'none';   /* sem nada a desenhar: esconde (alguns compositores não reapresentam um canvas só limpo) */
    if (lst.length >= 2) {
      const h = TR().horizontal(comoArr(lst).map(TR().P), !!D.fechado);
      for (let k = 1; k < h.idx.length; k++) {
        const seg = h.raw.slice(h.idx[k - 1], h.idx[k] + 1), pk = lst[k % lst.length] || lst[k], v = pk.ext && pk.ext.v, prev = !!pk.prev;
        const tr = () => { g.beginPath(); seg.forEach((q, i) => { const s = tela(q.x, q.z); if (i) g.lineTo(s.x, s.y); else g.moveTo(s.x, s.y); }); };
        g.lineCap = 'round'; g.lineJoin = 'round';
        tr(); g.setLineDash([]); g.strokeStyle = E.plano ? 'rgba(56,189,248,' + (prev ? 0.14 : 0.22) + ')' : 'rgba(75,80,88,' + (prev ? 0.35 : 0.6) + ')'; g.lineWidth = Math.max(4, W); g.stroke();
        if (v) { tr(); g.setLineDash(v === 'subsolo' ? [8, 6] : []); g.strokeStyle = v === 'ponte' ? 'rgba(147,197,253,.95)' : 'rgba(180,83,9,.95)'; g.lineWidth = Math.max(3, W * 0.25); g.stroke(); }
        tr(); g.setLineDash(E.plano || prev ? [10, 7] : []); g.strokeStyle = prev ? 'rgba(250,204,21,.7)' : '#facc15'; g.lineWidth = 2.5; g.stroke(); g.setLineDash([]);
      }
      /* selos de nível/ponte/subsolo no meio dos trechos já colocados */
      selos().forEach((sl) => { const s = tela(sl.x, sl.z), p = D.pts[sl.i], v = p && p.ext && p.ext.v; g.beginPath(); g.arc(s.x, s.y, 8, 0, TAU); g.fillStyle = v === 'ponte' ? '#1d4ed8' : v === 'subsolo' ? '#92400e' : 'rgba(15,23,42,.85)'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v === 'ponte' ? 'P' : v === 'subsolo' ? 'S' : '—', s.x, s.y + 0.5); g.textAlign = 'start'; g.textBaseline = 'alphabetic'; });
    }
    /* alças das Béziers */
    if (E.alcas) lst.forEach((p, i) => { const x = p.ext; if (!x || x.s !== 'curvo' || !x.c1 || !x.c2 || i === 0) return; const a = tela(lst[i - 1].x, lst[i - 1].z), b = tela(p.x, p.z), c1 = tela(x.c1.x, x.c1.z), c2 = tela(x.c2.x, x.c2.z); g.strokeStyle = 'rgba(244,114,182,.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(c1.x, c1.y); g.moveTo(b.x, b.y); g.lineTo(c2.x, c2.y); g.stroke(); [c1, c2].forEach((q) => { g.save(); g.translate(q.x, q.y); g.rotate(Math.PI / 4); g.fillStyle = '#f472b6'; g.fillRect(-4.5, -4.5, 9, 9); g.strokeStyle = '#fff'; g.strokeRect(-4.5, -4.5, 9, 9); g.restore(); }); });
    /* vértices */
    lst.forEach((p, i) => { const s = tela(p.x, p.z); g.beginPath(); g.arc(s.x, s.y, p.prev ? 4 : 6, 0, TAU); g.fillStyle = p.prev ? 'rgba(250,204,21,.7)' : i === 0 ? '#22c55e' : (p.ext && p.ext.s === 'curvo' ? '#f59e0b' : '#3b82f6'); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); if (Math.abs(p.y || 0) > 0.01) { g.font = '11px system-ui'; g.fillStyle = '#fff'; g.strokeStyle = '#0f172a'; g.lineWidth = 3; const t = (p.y >= 0 ? '+' : '') + (+p.y).toFixed(1) + ' m'; g.strokeText(t, s.x + 8, s.y - 8); g.fillText(t, s.x + 8, s.y - 8); } });
    /* transferidor: 0° de referência, arco até a direção e rótulo com graus e comprimento */
    if (c && ult && !D.drag) {
      const a = tela(ult.x, ult.z), b = tela(c.x, c.z), ang = Math.atan2(c.z - ult.z, c.x - ult.x), L = Math.hypot(c.x - ult.x, c.z - ult.z), rot = M._renderer.view.rot || 0;
      g.setLineDash([3, 4]); g.strokeStyle = 'rgba(226,232,240,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.x + Math.cos(rot) * 46, a.y + Math.sin(rot) * 46); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.arc(a.x, a.y, 30, rot, rot + ang, ang < 0); g.strokeStyle = 'rgba(250,204,21,.85)'; g.stroke();
      const graus = Math.round(((ang * 180 / Math.PI) % 360 + 360) % 360), txt = (c.encaixe ? '⊙ encaixe · ' : '') + graus + '° · ' + L.toFixed(1) + ' m' + (Math.abs(D.altura) > 0.01 ? ' · y ' + D.altura.toFixed(1) + ' m' : '');
      g.font = 'bold 12px system-ui'; g.lineWidth = 3; g.strokeStyle = '#0f172a'; g.fillStyle = '#fde68a'; g.strokeText(txt, b.x + 12, b.y - 10); g.fillText(txt, b.x + 12, b.y - 10);
    }
    if (hud) hud.innerHTML = '<b>' + (D.tipo === 'ferrovia' ? '🛤️ Ferrovia' : '🛣️ Estrada') + ' — traçado livre</b> · ' + (E.seg === 'curvo' ? '∿ curvo (Bézier)' : '╱ reto') + ' · snap ' + (E.snap !== !!D.shift ? '15°' : 'livre') + ' · ' + (E.vert === 'ponte' ? '🌉 ponte' : E.vert === 'subsolo' ? '⛏️ subsolo' : 'nível') + ' · ' + (E.plano ? '📐 planta' : '✅ construída')
      + '<br>clique = ponto' + (E.seg === 'curvo' ? ' (arraste = tangente)' : '') + ' · arraste ◆ alças / pontos · selo do trecho alterna —/P/S · Shift inverte o snap · PgUp/PgDn altura · Enter/duplo clique conclui · Backspace desfaz · Esc cancela';
  }
  function ligarCaptura(on) {
    if (on === ativoCap) return; ativoCap = on;
    const f = on ? 'addEventListener' : 'removeEventListener';
    window[f]('pointerdown', onDown, true); window[f]('pointermove', onMove, true); window[f]('pointerup', onUp, true);
    ['click', 'mousedown', 'mouseup', 'dblclick'].forEach((ev) => window[f](ev, bloqueia, true));
    document[f]('keydown', onKey, true); document[f]('keyup', onKey, true);
    if (on) {
      const cv = canvas(); ov = document.createElement('canvas'); ov.className = 'tracadoCab-ov'; ov.style.cssText = 'position:absolute;z-index:30;pointer-events:none'; cv.parentElement.appendChild(ov);
      hud = document.createElement('div'); hud.className = 'tracadoCab-hud'; hud.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);bottom:12px;z-index:31;background:rgba(15,23,42,.9);color:#e2e8f0;font:12px system-ui,sans-serif;padding:6px 9px;border-radius:8px;max-width:620px;pointer-events:none;line-height:1.45'; cv.parentElement.appendChild(hud);
      const M = MV(); M._mouseScreen = null; M._hoverPoint = null; M._redrawDirty = true;
      const loop = () => { if (!ativoCap) return; if (!canvas() || !armado() || E.modo !== 'livre') { sincronizar(); return; } desenhar(); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    } else { cancelAnimationFrame(raf); if (ov) ov.remove(); if (hud) hud.remove(); ov = null; hud = null; const M = MV(); if (M) M._redrawDirty = true; }
  }
  /** Liga/desliga a captura conforme a ferramenta armada e o modo do cabeçalho. */
  function sincronizar() { const tipo = armado(), on = !!(tipo && E.modo === 'livre' && canvas() && TR()); if (on) sessao(tipo); ligarCaptura(on); }

  /* ─────────────────────────── concluir: cria o objeto ─────────────────────────── */
  let criando = false;
  function concluir() {
    if (!D) return null; const pts = D.pts.filter((p, i) => i === 0 || Math.hypot(p.x - D.pts[i - 1].x, p.z - D.pts[i - 1].z) > 0.3);
    if (pts.length < 2) { toast('O traçado precisa de pelo menos 2 pontos.', 'warn'); return null; }
    const M = MV(), m = M._map, Tr = TR(), tipo = D.tipo, xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    if (M._activeLayerLocked && M._activeLayerLocked()) return null;
    let o; criando = true;
    try { o = Mapping.addObject(m, cx, cz, tipo, { forma: 'icone', layerId: M._activeLayerId, angulo: 0, modelo: tipo === 'ferrovia' ? 'livre' : modeloEstrada() }); } finally { criando = false; }
    if (!o) return null;
    o.angulo = 0; o.modelo = tipo === 'ferrovia' ? 'livre' : modeloEstrada();
    const loc = pts.map((p) => Tr.serial(p.x - o.x, p.z - o.y, p.y || 0, 0, p.ext ? { s: p.ext.s, v: p.ext.v, c1: p.ext.c1 ? [p.ext.c1.x - o.x, p.ext.c1.z - o.y] : null, c2: p.ext.c2 ? [p.ext.c2.x - o.x, p.ext.c2.z - o.y] : null } : null));
    const r = Tr.recentrar(o, loc);
    Object.assign(o, { x: r.x, y: r.y, largura: r.largura, profundidade: r.profundidade, tracado: { pts: r.pts, fechado: !!D.fechado && pts.length > 2, auto: true, pilares: true } });
    if (E.plano) o.obra = Tr.novaObra(o);
    if (M._colocadosRecentes) M._colocadosRecentes.push({ id: o.id, t: Date.now() - 2000 });
    try { M._saveMap(); } catch (e) { /* ignora */ }
    M._redrawDirty = true;
    const A = Tr.amostrar(o, 2);
    toast((tipo === 'ferrovia' ? '🛤️ Ferrovia' : '🛣️ Estrada') + ' ' + (E.plano ? 'em planta de planejamento' : 'construída') + ' — ' + A.L.toFixed(0) + ' m' + ((A.tuneis || []).length ? ', ' + A.tuneis.length + ' túnel(is)' : '') + ((A.pontes || []).length ? ', ' + A.pontes.length + ' ponte(s)' : ''), 'ok');
    D.pts = []; D.fechado = false; D.cursor = null; D.altura = 0; desenhar(); atualizarCab();
    return o;
  }

  /* ─────────────────────────── ganchos no MapView / Mapping ─────────────────────────── */
  function instalar() {
    const M = MV(); if (!M || M._tracadoCabOk || typeof M._objectsToolctxHtml !== 'function') return false; M._tracadoCabOk = true;
    const h0 = M._objectsToolctxHtml, w0 = M._wireObjectsToolctx, u0 = M._updateToolCtx;
    M._objectsToolctxHtml = function () { let s = h0.apply(this, arguments); const t = armado(); if (t) { s = s.replace(/<span class="map2d-toolctx-info">[^<]*clique\/arraste na grade[^<]*<\/span>/, ''); s += html(t); } return s; };
    M._wireObjectsToolctx = function (el) { const r = w0.apply(this, arguments); const t = armado(); if (t) try { ligar(el, t); } catch (e) { console.warn('[Traçado 247]', e); } return r; };
    M._updateToolCtx = function () { const r = u0.apply(this, arguments); try { sincronizar(); } catch (e) { console.warn('[Traçado 247]', e); } return r; };
    /* modo Bloco + planta de planejamento: o objeto carimbado já nasce como planta */
    const Mp = window.Mapping;
    if (Mp && Mp.addObject && !Mp._tracadoCabOk) {
      Mp._tracadoCabOk = true; const a0 = Mp.addObject;
      Mp.addObject = function (map, x, y, tipo, extra) {
        const o = a0.apply(this, arguments);
        try {
          const M2 = MV();
          if (o && !criando && E.plano && TIPOS[tipo] && M2 && map === M2._map && M2._ptool === 'objects' && E.modo === 'bloco' && TR()) {
            if (tipo === 'ferrovia' && (o.modelo || (extra && extra.modelo)) !== 'livre') toast('Planta de planejamento só para a ferrovia de traçado livre — esta foi colocada já construída.', 'warn');
            else o.obra = TR().novaObra(o);
          }
        } catch (e) { /* ignora */ }
        return o;
      };
    }
    return true;
  }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); const iv = setInterval(() => { if (instalar()) clearInterval(iv); }, 500); setTimeout(() => clearInterval(iv), 30000); }

  window.TracadoCabecalho = { E, estado: () => E, sessao: () => D, desenhar: () => desenhar(), info: () => ({ ativoCap, ov: !!ov, ovNoDom: !!(ov && ov.isConnected), D: !!D }), sincronizar, concluir, cancelar, desfazer, ajustar: (w) => ajustar(w, tela(w.x, w.z)), armado, html, instalar,
    /** Para testes: simula um clique/arrasto no canvas em coordenadas de MUNDO. */
    clicarMundo(x, z, opc) { const cv = canvas(); if (!cv) return; const r = cv.getBoundingClientRect(), s = tela(x, z), cx = r.left + s.x * r.width / cv.width, cy = r.top + s.y * r.height / cv.height, ev = (t, ex) => cv.dispatchEvent(new PointerEvent(t, Object.assign({ bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0, buttons: t === 'pointerup' ? 0 : 1, pointerId: 1, shiftKey: !!(opc && opc.shift) }, ex || {})));
      ev('pointerdown'); if (opc && opc.arrastar) { const s2 = tela(opc.arrastar.x, opc.arrastar.z), c2 = { clientX: r.left + s2.x * r.width / cv.width, clientY: r.top + s2.y * r.height / cv.height }; ev('pointermove', c2); ev('pointerup', c2); } else ev('pointerup'); D && (D.tUlt = (opc && opc.manterTempo) ? D.tUlt : 0); },
    moverMundo(x, z, opc) { const cv = canvas(); if (!cv) return; const r = cv.getBoundingClientRect(), s = tela(x, z); cv.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, clientX: r.left + s.x * r.width / cv.width, clientY: r.top + s.y * r.height / cv.height, buttons: 0, pointerId: 1, shiftKey: !!(opc && opc.shift) })); } };
})();
