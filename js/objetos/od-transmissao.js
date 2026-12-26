/* =====================================================================================================================
 * js/objetos/od-transmissao.js — [231ª rodada, 12/10/2026] TORRES DE ALTA TENSÃO E SUBESTAÇÕES (window.Transmissao).
 *
 * Pedido: "Deve haver usinas [...], subestações, postes de luz, torres de alta tensão, todo o sistema elétrico, desde a geração, distribuição
 * e consumo. [...] torres de alta tensão indo pela cidade até os prédios e casas." + prompt-IA (item 2: torres com cabos em catenária —
 * CatmullRomCurve3/TubeGeometry —, subestações como nós de rebaixamento).
 *
 * TORRE DE TRANSMISSÃO ('torre-transmissao') — cruzetas no eixo x local, a LINHA passa no eixo z local. Modelos:
 *   • autoportante_500: treliça metálica de 45 m, 3 fases na horizontal (±12 m) com cadeias de isoladores em "I" de 4,5 m, feixe de 4
 *     condutores por fase, 2 cabos para-raios no topo;
 *   • estaiada_500: torre em "V" estaiada (4 estais até as âncoras), 40 m, fases a ±11 m;
 *   • autoportante_230: circuito duplo vertical (3 fases de cada lado, ±6 m, em 3 níveis), 39 m, 1 para-raios;
 *   • tubular_138: poste metálico tubular urbano de 26 m, fases em triângulo, 1 para-raios.
 *   Campo "Linha" (obj.transmissao.linha): torres com a MESMA linha são ligadas entre si (árvore geradora mínima por distância — serve para
 *   linhas retas, com curvas e com derivações); as pontas da linha se ligam à usina/subestação mais próxima (até 800 m). Os cabos (desenhados
 *   pela rede elétrica, od-rede-eletrica.js) pendem em catenária: y(t) = reta(t) − [a·cosh(S/2a) − a·cosh((t − ½)·S/a)], a = T/w ≈ 1.400 m
 *   (500 kV). A torre se alinha sozinha à bissetriz dos vãos (opcional).
 * SUBESTAÇÃO ('subestacao') — pátio AIS com transformadores (tanque, radiadores, buchas), disjuntores, seccionadoras, TCs/TPs, para-raios,
 *   barramentos em pórticos, casa de comando e cerca. Modelos: elevadora (usina → 500 kV), transmissao (500/230 kV), distribuicao
 *   (138/13,8 kV — alimenta a cidade num raio configurável), gis (compacta isolada a SF6, prédio urbano — 15 % da área). Só as de
 *   distribuição e GIS alimentam consumidores e postes (raio de atendimento, padrão 2 km).
 * LIGAR AUTOMÁTICO: "🗼 Ligar" cria as torres em linha reta entre a usina e a subestação mais próxima (vão de 400 m na linha de 500 kV,
 *   220 m na de 138 kV), já com o nome da linha — os cabos aparecem na hora.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2800 }); } catch (e) { /* ignora */ } };

  /* ─────────────────────────── torres ─────────────────────────── */
  /** Pontos de fixação (local: x = cruzeta, y = altura, z = 0) — fases e para-raios. */
  const TORRES = {
    autoportante_500: { rotulo: 'Torre autoportante 500 kV (treliça, 45 m, 3 fases horizontais)', H: 45, kV: 500, vao: 400, a: 1400, fases: [[-12, 32], [0, 32], [12, 32]], pr: [[-7, 45], [7, 45]], feixe: 4 },
    estaiada_500: { rotulo: 'Torre estaiada em "V" 500 kV (40 m, 4 estais)', H: 40, kV: 500, vao: 420, a: 1400, fases: [[-11, 30], [0, 30], [11, 30]], pr: [[-6, 40], [6, 40]], feixe: 4 },
    autoportante_230: { rotulo: 'Torre de circuito duplo 230 kV (39 m, fases verticais)', H: 39, kV: 230, vao: 350, a: 1200, fases: [[-6, 24], [-6, 29], [-6, 34], [6, 24], [6, 29], [6, 34]], pr: [[0, 39]], feixe: 2 },
    tubular_138: { rotulo: 'Poste tubular 138 kV urbano (26 m)', H: 26, kV: 138, vao: 220, a: 900, fases: [[-3.2, 19], [3.2, 21], [-3.2, 23]], pr: [[0, 26]], feixe: 1 },
  };
  const modeloTorre = (o) => TORRES[OD.modeloDe(o)] || TORRES.autoportante_500;
  /** Treliça entre dois pontos (montante com diagonais) */
  function trelica(P, K, x0, x1, y0, y1, z, mat, passo) {
    const n = Math.max(1, Math.round((y1 - y0) / (passo || 3)));
    for (let i = 0; i < n; i++) {
      const ya = y0 + (y1 - y0) * i / n, yb = y0 + (y1 - y0) * (i + 1) / n, xa0 = x0 + (0 - x0) * 0, xa = x0, xb = x1;
      void xa0; P.tubo([[xa, ya, z], [xb, yb, z]], 0.06, mat, { seg: 4 }); P.tubo([[xb, ya, z], [xa, yb, z]], 0.06, mat, { seg: 4 });
    }
  }
  function torreAutoportante(P, c, M) {
    const { K } = c, aco = K.metal(0x8c939b, 0.45), iso = K.pintado(0x9fb7c9), H = M.H, yC = M.fases[0][1] + 4.5;
    const base = H * 0.22, topo = 1.6, pernas = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const lado = (y) => base + (topo - base) * cl(y / yC, 0, 1);   /* meia largura do tronco na altura y */
    pernas.forEach(([sx, sz]) => P.tubo([[sx * base, 0, sz * base], [sx * topo, yC, sz * topo], [sx * topo * 0.7, H, sz * topo * 0.7]], 0.16, aco, { seg: 5 }));
    for (let y = 0; y < yC; y += 4) { const a = lado(y), b = lado(y + 4); [[1, 0], [0, 1]].forEach(([ex, ez]) => { [-1, 1].forEach((s) => { const p0 = ez ? [-a, y, s * a] : [s * a, y, -a], p1 = ez ? [b, y + 4, s * b] : [s * b, y + 4, b]; P.tubo([p0, p1], 0.07, aco, { seg: 4 }); P.tubo([[ez ? a : s * a, y, ez ? s * a : a], [ez ? -b : s * b, y + 4, ez ? s * b : -b]], 0.07, aco, { seg: 4 }); }); }); }
    const xMax = Math.max(...M.fases.map((f) => Math.abs(f[0]))) + 1.2;
    P.caixa(xMax * 2, 0.5, 1.6, 0, yC, 0, aco); P.tubo([[-xMax, yC, 0], [-topo, yC + 3, 0], [topo, yC + 3, 0], [xMax, yC, 0]], 0.1, aco, { seg: 4 });
    M.pr.forEach(([x, y]) => { const s = Math.sign(x) || 1, t7 = topo * 0.75; [-1, 1].forEach((k) => P.tubo([[s * t7, y - 4, k * t7], [x, y, 0]], 0.1, aco, { seg: 4 })); P.tubo([[s * t7, y - 0.2, 0], [x, y, 0]], 0.08, aco, { seg: 4 }); P.caixa(1.2, 0.3, 0.6, x, y, 0, aco); });   /* [378ª] as mísulas dos para-raios saem das pernas da torre (começavam 1,7 m ao lado delas) */
    P.caixa(topo * 2, 0.16, topo * 2, 0, yC, 0, aco); [-1, 1].forEach((s) => { P.caixa(topo * 1.5, 0.14, 0.14, 0, H - 0.2, s * topo * 0.72, aco); P.caixa(0.14, 0.14, topo * 1.5, s * topo * 0.72, H - 0.2, 0, aco); });
    M.fases.forEach(([x, y]) => { P.cil(0.16, 0.16, yC - y, x, (yC + y) / 2, 0, iso, { seg: 8 }); for (let k = 0; k < 8; k++) P.cil(0.36, 0.36, 0.08, x, y + 0.3 + k * (yC - y - 0.6) / 8, 0, iso, { seg: 10 }); });
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => P.caixa(1.4, 0.8, 1.4, sx * base, 0.4, sz * base, K.pintado(0x9ca3af))));
  }
  function torreCircuitoDuplo(P, c, M) {
    const { K } = c, aco = K.metal(0x8c939b, 0.45), iso = K.pintado(0x9fb7c9), H = M.H, base = 4;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => P.tubo([[sx * base, 0, sz * base], [sx * 1.2, H - 2, sz * 1.2]], 0.15, aco, { seg: 5 }));
    for (let y = 0; y < H - 2; y += 4) { const a = base + (1.2 - base) * y / (H - 2), b = base + (1.2 - base) * (y + 4) / (H - 2); [-1, 1].forEach((s) => { P.tubo([[-a, y, s * a], [b, y + 4, s * b]], 0.06, aco, { seg: 4 }); P.tubo([[s * a, y, -a], [s * b, y + 4, b]], 0.06, aco, { seg: 4 }); }); }
    [24, 29, 34].forEach((y) => { P.caixa(13.6, 0.4, 1.2, 0, y + 3.2, 0, aco); const l = 2 * (base + (1.2 - base) * Math.min(1, (y + 3.2) / (H - 2))); P.caixa(l, 0.16, l + 0.1, 0, y + 3.2, 0, aco); });   /* [378ª] quadro que apoia cada cruzeta nas 4 pernas */
    M.fases.forEach(([x, y]) => { P.cil(0.14, 0.14, 3.2, x, y + 1.6, 0, iso, { seg: 8 }); for (let k = 0; k < 6; k++) P.cil(0.3, 0.3, 0.07, x, y + 0.3 + k * 0.45, 0, iso, { seg: 10 }); });
    P.tubo([[0, H - 2, 0], [0, H, 0]], 0.12, aco, { seg: 4 });
  }
  function torreEstaiada(P, c, M) {
    const { K } = c, aco = K.metal(0x8c939b, 0.45), iso = K.pintado(0x9fb7c9), cabo = K.metal(0x52525b, 0.5), H = M.H, yC = M.fases[0][1] + 4.5;
    [-1, 1].forEach((s) => { P.tubo([[0, 0.5, 0], [s * 10, yC, 0]], 0.35, aco, { seg: 6 }); trelica(P, K, s * 0.6, s * 10, 1, yC, 0, aco, 3); });
    P.caixa(26, 0.6, 1.4, 0, yC, 0, aco); M.pr.forEach(([x, y]) => P.tubo([[x * 1.4, yC, 0], [x, y, 0]], 0.1, aco, { seg: 4 }));
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => { P.tubo([[sx * 10, yC, 0], [sx * 18, 0.2, sz * 16]], 0.03, cabo, { cabo: 1, seg: 4 }); P.caixa(1, 0.4, 1, sx * 18, 0.2, sz * 16, K.pintado(0x9ca3af)); });
    M.fases.forEach(([x, y]) => { P.cil(0.16, 0.16, yC - y, x, (yC + y) / 2, 0, iso, { seg: 8 }); for (let k = 0; k < 8; k++) P.cil(0.36, 0.36, 0.08, x, y + 0.3 + k * (yC - y - 0.6) / 8, 0, iso, { seg: 10 }); });
    P.caixa(1.6, 0.6, 1.6, 0, 0.3, 0, K.pintado(0x9ca3af));
  }
  function torreTubular(P, c, M) {
    const { K } = c, aco = K.metal(0x9aa0a6, 0.35), iso = K.pintado(0x9fb7c9), H = M.H;
    P.cil(0.35, 0.75, H, 0, H / 2, 0, aco, { seg: 14 }); P.cil(1.3, 1.3, 0.6, 0, 0.3, 0, K.pintado(0x9ca3af), { seg: 14 });
    M.fases.forEach(([x, y]) => { P.caixa(Math.abs(x), 0.25, 0.25, x / 2, y + 2.2, 0, aco); P.cil(0.12, 0.12, 2.2, x, y + 1.1, 0, iso, { seg: 8 }); for (let k = 0; k < 5; k++) P.cil(0.26, 0.26, 0.06, x, y + 0.3 + k * 0.38, 0, iso, { seg: 10 }); });
  }
  const BUILD_TORRE = { autoportante_500: torreAutoportante, estaiada_500: torreEstaiada, autoportante_230: torreCircuitoDuplo, tubular_138: torreTubular };

  /* ─────────────────────────── subestações ─────────────────────────── */
  const SUBS = {
    elevadora: { rotulo: 'Subestação elevadora (13,8 → 500 kV, junto à usina)', W: 90, D: 60, kVin: 13.8, kVout: 500, distribui: false, mva: 2000 },
    transmissao: { rotulo: 'Subestação de transmissão (500/230 kV)', W: 160, D: 110, kVin: 500, kVout: 230, distribui: false, mva: 1500 },
    distribuicao: { rotulo: 'Subestação de distribuição (138/13,8 kV — alimenta a cidade)', W: 70, D: 50, kVin: 138, kVout: 13.8, distribui: true, mva: 80 },
    gis: { rotulo: 'Subestação compacta GIS (isolada a SF6, prédio urbano)', W: 34, D: 24, kVin: 138, kVout: 13.8, distribui: true, mva: 120 },
  };
  const modeloSub = (o) => SUBS[OD.modeloDe(o)] || SUBS.distribuicao;
  const cfgSub = (o) => Object.assign({ raio: 2000, ativa: true }, o.subestacao || {});
  /** Pórtico de entrada (local): [x, z, altura] — as linhas chegam aqui. */
  const entradaSub = (o) => { const M = modeloSub(o), D = +o.profundidade || M.D; return OD.modeloDe(o) === 'gis' ? [0, -D / 2 - 6, 16] : [0, -D / 2 + 6, 18]; };
  function subestacao(P, c) {
    const { K, W, D, obj } = c, M = modeloSub(obj), modelo = OD.modeloDe(obj);
    const brita = K.pintado(0x8b8f86), aco = K.metal(0x9aa0a6, 0.4), por = K.pintado(0xc8ccd0), tanque = K.pintado(0x5f6b73), disj = K.pintado(0x9ca3af);
    if (modelo === 'gis') {
      P.caixa(W, 12, D, 0, 6, 0, K.pintado(0xd6d3d1)); P.caixa(W + 0.6, 0.6, D + 0.6, 0, 12.3, 0, K.pintado(0x6b7280));
      for (let i = 0; i < 5; i++) P.caixa(1.4, 2.6, 0.06, -W / 2 + 4 + i * 6, 4, D / 2 + 0.04, K.pintado(0x475569));
      const [x, z, h] = entradaSub(obj); [-6, 6].forEach((dx) => P.caixa(0.9, h, 0.9, x + dx, h / 2, z, aco)); P.caixa(13, 0.6, 0.6, x, h, z, aco);
      [-4, 0, 4].forEach((dx) => { P.cil(0.25, 0.25, 4, x + dx, h - 2, z + 1, por, { seg: 8 }); P.tubo([[x + dx, h - 4, z + 1], [x + dx, 8, -D / 2 + 0.2]], 0.15, aco, { seg: 4 }); });
      return;
    }
    P.caixa(W, 0.1, D, 0, 0.05, 0, brita);
    const nBays = cl(Math.round(W / 22), 2, 8), bw = W / nBays;
    for (let i = 0; i < nBays; i++) {
      const x = -W / 2 + (i + 0.5) * bw, zT = -D * 0.05;
      /* transformador: tanque, radiadores, buchas e conservador */
      P.caixa(bw * 0.4, 4.2, 4, x, 2.5, zT, tanque);
      /* [378ª] base de concreto sob o tanque (pairava 30 cm acima da brita); radiadores: aletas separadas e coletores ligados ao tanque (eram quatro chapas sobrepostas, com faces no mesmo plano, soltas ao lado dele) */
      P.caixa(bw * 0.4 + 2.4, 0.4, 5, x - 0.5, 0.25, zT, K.pintado(0x9a9d95)); for (let r = 0; r < 7; r++) P.caixa(1.0, 3.2, 0.12, x - bw * 0.2 - 0.75, 2.2, zT - 1.5 + r * 0.5, tanque); [0.9, 3.4].forEach((y) => { P.caixa(0.16, 0.16, 3.3, x - bw * 0.2 - 0.75, y, zT, tanque); [-1, 1].forEach((s) => P.caixa(0.8, 0.14, 0.14, x - bw * 0.2 - 0.36, y, zT + s * 1.25, tanque)); });
      [-1.2, 0, 1.2].forEach((dx) => { P.cil(0.18, 0.3, 2.8, x + dx, 6, zT - 0.8, por, { seg: 8 }); P.cil(0.1, 0.18, 1.8, x + dx, 5.4, zT + 1.2, por, { seg: 8 }); });
      P.cilDeitado(0.6, 3, 'x', x + bw * 0.1, 5.4, zT + 1.6, tanque, { seg: 10 }); [-1, 1].forEach((s) => P.caixa(0.14, 0.5, 0.6, x + bw * 0.1 + s, 4.8, zT + 1.6, tanque));
      /* disjuntores e seccionadoras do vão de entrada */
      [-1.6, 0, 1.6].forEach((dx) => { P.cil(0.25, 0.3, 3.55, x + dx, 1.825, -D / 2 + 14, disj, { seg: 8 }); P.cil(0.1, 0.1, 2.4, x + dx, 4.8, -D / 2 + 14, por, { seg: 6 }); P.caixa(0.1, 0.1, 5.2, x + dx, 6.0, -D / 2 + 11.5, aco); P.cil(0.12, 0.2, 2.2, x + dx, 2.4, -D / 2 + 9, por, { seg: 8 }); P.cil(0.1, 0.1, 2.5, x + dx, 4.75, -D / 2 + 9, aco, { seg: 6 }); });
      P.caixa(4.0, 1.3, 0.5, x, 0.65, -D / 2 + 9, K.pintado(0x8b8f94));   /* [378ª] base das 3 seccionadoras e hastes até o barramento (as colunas de porcelana flutuavam) */
      /* TCs / TPs e para-raios do lado de baixa */
      [-1.6, 0, 1.6].forEach((dx) => { P.cil(0.3, 0.3, 2.6, x + dx, 1.6, D * 0.22, por, { seg: 8 }); P.cil(0.15, 0.15, 2.2, x + dx, 1.4, D * 0.3, K.pintado(0xa78bfa), { seg: 6 }); }); [0.22, 0.3].forEach((f) => P.caixa(4.2, 0.3, 0.8, x, 0.2, D * f, K.pintado(0x8b8f94)));   /* [378ª] bases dos TCs e para-raios */
    }
    /* pórticos e barramentos */
    const [ex, ez, eh] = entradaSub(obj);
    [-W / 2 + 3, W / 2 - 3].forEach((dx) => { P.caixa(1.0, eh, 1.0, ex + dx, eh / 2, ez, aco); P.caixa(1.0, 10, 1.0, ex + dx, 5, D * 0.12, aco); });
    P.caixa(W - 6, 0.8, 0.8, ex, eh, ez, aco); [-1, 0, 1].forEach((k) => P.tubo([[-W / 2 + 3, 9.6 + k * 0.01, D * 0.12 + k * 1.6], [W / 2 - 3, 9.6, D * 0.12 + k * 1.6]], 0.08, aco, { seg: 4 })); for (let i = 0; i <= 4; i++) P.caixa(0.3, 0.3, 3.6, (-W / 2 + 3.2) + (W - 6.4) * i / 4, 9.38, D * 0.12, aco);   /* [378ª] braços que seguram os três barramentos no pórtico (dois deles ficavam soltos) */
    [-8, 0, 8].forEach((dx) => P.cil(0.15, 0.15, 2.6, ex + dx, eh - 1.7, ez, por, { seg: 6 }));
    /* casa de comando e cerca */
    P.caixa(14, 4, 8, W / 2 - 10, 2, D / 2 - 7, K.pintado(0xe5e7eb)); P.caixa(14.4, 0.3, 8.4, W / 2 - 10, 4.15, D / 2 - 7, K.pintado(0x6b7280));
    [[0, -D / 2, W, 0.05], [0, D / 2, W, 0.05], [-W / 2, 0, 0.05, D], [W / 2, 0, 0.05, D]].forEach(([x, z, w, d]) => P.caixa(w, 2.4, d, x, 1.2, z, K.metal(0x6b7280, 0.6)));
    P.caixa(2.4, 1.6, 0.06, -W / 2 + 4, 1.6, D / 2 + 0.06, K.textura('perigoTex', (g, w, h) => { g.fillStyle = '#facc15'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('⚡ PERIGO', w / 2, h * 0.45); g.font = 'bold 22px Arial'; g.fillText('ALTA TENSÃO', w / 2, h * 0.8); }, 256, 170));
    void M;
  }

  /* ─────────────────────────── painéis ─────────────────────────── */
  const linhaDe = (o) => String((o.transmissao && o.transmissao.linha) || 'LT-1');
  function painelTorre(obj) {
    const M = modeloTorre(obj), t = Object.assign({ linha: 'LT-1', alinhar: true }, obj.transmissao || {}), info = window.GlobalPowerGridEngine ? GlobalPowerGridEngine.infoNo(obj.id) : null;
    return '<div class="map-panel-section linhaTransmissao"><div class="map-panel-section-title">🗼 Linha de transmissão</div>'
      + '<label class="map-panel-field"><span>Linha (torres com o mesmo nome se ligam)</span><input id="linhaTransmissao-linha" type="text" value="' + esc(t.linha) + '"></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="linhaTransmissao-al"' + (t.alinhar !== false ? ' checked' : '') + ' style="width:auto"> <span>Alinhar à bissetriz dos vãos</span></label>'
      + '<div style="font-size:11px;opacity:.8">' + M.kV + ' kV · ' + M.fases.length + ' fase(s) × feixe de ' + M.feixe + ' · vão típico ' + M.vao + ' m · catenária a = ' + M.a + ' m' + (info ? '<br>' + info : '') + '</div>'
      + '<div style="display:flex;gap:4px;margin-top:4px"><button type="button" class="btn btn-primary btn-sm" id="linhaTransmissao-ok">Aplicar</button><button type="button" class="btn btn-sm" id="linhaTransmissao-rede">⚡ Rede elétrica</button></div></div>';
  }
  function wireTorre(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s);
    q('#linhaTransmissao-ok') && q('#linhaTransmissao-ok').addEventListener('click', () => salvar({ transmissao: Object.assign({}, obj.transmissao || {}, { linha: (q('#linhaTransmissao-linha').value || 'LT-1').trim(), alinhar: q('#linhaTransmissao-al').checked }) }));
    q('#linhaTransmissao-rede') && q('#linhaTransmissao-rede').addEventListener('click', () => window.GlobalPowerGridEngine && GlobalPowerGridEngine.abrirPainel());
  }
  function painelSub(obj) {
    const M = modeloSub(obj), c = cfgSub(obj), info = window.GlobalPowerGridEngine ? GlobalPowerGridEngine.infoNo(obj.id) : null;
    return '<div class="map-panel-section subestPainel"><div class="map-panel-section-title">🔌 Subestação — ' + M.kVin + ' / ' + M.kVout + ' kV</div>'
      + (M.distribui ? '<label class="map-panel-field"><span>Raio de atendimento (m)</span><input id="subestPainel-raio" type="number" min="100" max="20000" step="50" value="' + c.raio + '"></label>' : '<div style="font-size:11px;opacity:.8">Subestação de ' + (OD.modeloDe(obj) === 'elevadora' ? 'elevação (saída da usina)' : 'transmissão (liga linhas e rebaixa a tensão)') + ' — não alimenta consumidores diretamente.</div>')
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="subestPainel-at"' + (c.ativa !== false ? ' checked' : '') + ' style="width:auto"> <span>Disjuntores fechados (em serviço)</span></label>'
      + '<div style="font-size:11px;opacity:.85">Capacidade ' + M.mva + ' MVA' + (info ? '<br>' + info : '') + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn btn-primary btn-sm" id="subestPainel-ok">Aplicar</button><button type="button" class="btn btn-sm" id="subestPainel-lig">🗼 Ligar à usina mais próxima</button><button type="button" class="btn btn-sm" id="subestPainel-rede">⚡ Rede elétrica</button></div></div>';
  }
  function wireSub(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s);
    q('#subestPainel-ok') && q('#subestPainel-ok').addEventListener('click', () => { const c = Object.assign({}, obj.subestacao || {}); const r = q('#subestPainel-raio'); if (r) c.raio = cl(+r.value || 2000, 100, 20000); c.ativa = q('#subestPainel-at').checked; salvar({ subestacao: c }); });
    q('#subestPainel-at') && q('#subestPainel-at').addEventListener('change', () => salvar({ subestacao: Object.assign({}, obj.subestacao || {}, { ativa: q('#subestPainel-at').checked }) }));
    q('#subestPainel-lig') && q('#subestPainel-lig').addEventListener('click', () => ligarAutomatico(obj));
    q('#subestPainel-rede') && q('#subestPainel-rede').addEventListener('click', () => window.GlobalPowerGridEngine && GlobalPowerGridEngine.abrirPainel());
  }

  /* ─────────────────────────── ligar automático (cria as torres) ─────────────────────────── */
  function pontoNo(o) {
    if (window.Usinas && Usinas.ehUsina(o)) return Usinas.saida(o);
    if (o.tipo === 'subestacao') { const e = entradaSub(o), a = o.angulo || 0; return { x: o.x + e[0] * Math.cos(a) - e[1] * Math.sin(a), z: o.y + e[0] * Math.sin(a) + e[1] * Math.cos(a), y: (+o.elevacao || 0) + e[2] }; }
    return { x: o.x, z: o.y, y: 0 };
  }
  function ligarAutomatico(origem) {
    const m = mapa(), M = window.Mapping; if (!m || !M) return null;
    const ehUs = window.Usinas && Usinas.ehUsina(origem), alvos = (m.objects || []).filter((o) => (ehUs ? o.tipo === 'subestacao' : (window.Usinas && Usinas.ehUsina(o))) && o.id !== origem.id);
    if (!alvos.length) { toast(ehUs ? 'Coloque uma subestação no mapa para ligar a usina.' : 'Coloque uma usina no mapa para ligar a subestação.'); return null; }
    const a = pontoNo(origem); let best = null; alvos.forEach((o) => { const b = pontoNo(o), d = Math.hypot(b.x - a.x, b.z - a.z); if (!best || d < best.d) best = { o, b, d }; });
    const sub = ehUs ? best.o : origem, us = ehUs ? origem : best.o, A = pontoNo(us), B = pontoNo(sub), L = Math.hypot(B.x - A.x, B.z - A.z);
    const urbana = OD.modeloDe(sub) === 'gis' || OD.modeloDe(sub) === 'distribuicao', modelo = urbana && L < 3000 ? 'tubular_138' : 'autoportante_500', T = TORRES[modelo];
    const n = Math.max(1, Math.round(L / T.vao) - 1), ang = Math.atan2(B.z - A.z, B.x - A.x), linha = 'LT-' + String(us.nome || us.id).replace(/\s+/g, '').slice(0, 10) + '-' + String(sub.nome || sub.id).replace(/\s+/g, '').slice(0, 8);
    const novos = [];
    for (let i = 1; i <= n; i++) { const t = i / (n + 1), o = M.addObject(m, A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t, 'torre-transmissao', { _naoEmpilhar: true }); Object.assign(o, { modelo, angulo: ang + Math.PI / 2, largura: 10, profundidade: 10, altura: T.H, transmissao: { linha, alinhar: true }, nome: linha + ' T' + i }); novos.push(o); }
    const IT = window.InfraTipos; (IT && IT.mapas ? IT.mapas() : []).forEach((mm) => { if (mm === m) return; novos.forEach((o) => { if (!(mm.objects || []).some((x) => x.id === o.id)) (mm.objects = mm.objects || []).push(JSON.parse(JSON.stringify(o))); }); });
    try { if (window.DB) DB.saveMap(m); } catch (e) { /* ignora */ }
    const V = window.View3D; if (V && V._engine && V._rebuildScene) try { V._rebuildScene(); } catch (e) { /* ignora */ }
    if (window.MapView) MapView._redrawDirty = true; if (window.GlobalPowerGridEngine) GlobalPowerGridEngine.invalidar();
    toast('🗼 ' + n + ' torre(s) ' + T.kV + ' kV criadas (' + (L / 1000).toFixed(2) + ' km) — linha ' + linha);
    return { linha, torres: novos, L };
  }

  /* ─────────────────────────── registro ─────────────────────────── */
  const ICONE_TORRE = '<path d="M12 2L7 22M12 2l5 20M8 9h8M7 13h10M9 17h6M5 9h14"/>';
  const ICONE_SUB = '<rect x="3" y="8" width="18" height="12"/><path d="M7 8V5M12 8V4M17 8V5M8 14h3l-1 3h3"/>';
  if (window.InfraTipos && InfraTipos.registrar) {
    InfraTipos.registrar('torre-transmissao', { rotulo: 'Torre de alta tensão (linha de transmissão)', categoria: 'energia', especial: true, perfil: { w: 10, d: 10, h: 45, y0: 0, color: 0x8c939b }, icone: ICONE_TORRE, build: () => true });
    InfraTipos.registrar('subestacao', { rotulo: 'Subestação de energia', categoria: 'energia', especial: true, perfil: { w: 70, d: 50, h: 18, y0: 0, color: 0xeab308 }, icone: ICONE_SUB, build: () => true });
  }
  if (window.ObjCategorias && ObjCategorias.definir) { ObjCategorias.definir('torre-transmissao', 'energia'); ObjCategorias.definir('subestacao', 'energia'); }
  const mT = {}; Object.keys(TORRES).forEach((k) => { const M = TORRES[k]; mT[k] = { rotulo: M.rotulo, w: k === 'estaiada_500' ? 36 : 10, d: k === 'estaiada_500' ? 32 : 10, h: M.H, build: (P, c) => BUILD_TORRE[k](P, c, M), colisores: () => [] }; });
  OD.registrar('torre-transmissao', { rotulo: 'Torre de alta tensão', padrao: 'autoportante_500', naoApoio: true, semEmpilhar: true, painelExtra: painelTorre, wireExtra: wireTorre, modelos: mT });
  const mS = {}; Object.keys(SUBS).forEach((k) => { const M = SUBS[k]; mS[k] = { rotulo: M.rotulo, w: M.W, d: M.D, h: k === 'gis' ? 16 : 18, build: subestacao, colisores: () => [] }; });
  OD.registrar('subestacao', { rotulo: 'Subestação', padrao: 'distribuicao', naoApoio: true, semEmpilhar: true, painelExtra: painelSub, wireExtra: wireSub, modelos: mS });

  window.Transmissao = { TORRES, SUBS, modeloTorre, modeloSub, cfgSub, entradaSub, linhaDe, pontoNo, ligarAutomatico,
    /** pontos de fixação (mundo) dos cabos de uma torre: { fases: [{x,y,z}], pr: [...] } */
    fixacoes(o) {
      const M = modeloTorre(o), a = o.angulo || 0, ca = Math.cos(a), sa = Math.sin(a), y0 = +o.elevacao || 0, W = (lx) => ({ x: o.x + lx * ca, z: o.y + lx * sa });
      return { fases: M.fases.map(([x, y]) => Object.assign(W(x), { y: y0 + y })), pr: M.pr.map(([x, y]) => Object.assign(W(x), { y: y0 + y })), M };
    } };
})();
