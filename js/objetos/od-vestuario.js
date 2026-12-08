/* =====================================================================================================================
 * js/objetos/od-vestuario.js — [280ª rodada, 23/10/2026] VESTUÁRIO (vai para a mão; pode ser guardado no roupeiro, nas gavetas e no cesto)
 *
 *   Peças "estendidas" (deitadas sobre a cama/mesa/chão, com o contorno real da modelagem) e "dobradas" (como ficam na prateleira):
 *   • calça jeans (tam. 42: cintura 42 cm, comprimento 102 cm) e social; camiseta (M: 50 × 70 cm, manga 20 cm); cueca boxer e slip;
 *     meia (par, cano médio); blusão de tricô; jaqueta jeans e corta-vento; moletom com capuz e bolso canguru; boné (aba curva, 6 gomos);
 *     manta de sofá (1,25 × 1,50 m) dobrada e estendida;
 *   • calçados (par, nº 41 ≈ 27,5 cm de palmilha): sapato social com cadarço, botina de couro (cano 15 cm, biqueira), chinelo de dedo,
 *     sandália de tiras com fivela.
 *   A cor do painel pinta o tecido (peças "corpo").  JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa;

  // ─────────────────────────── texturas de tecido ───────────────────────────
  function texJeans(K, cor) {
    return K.textura('jeans_' + cor, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; for (let i = -h; i < w; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.08 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } }, 128, 128, { roughness: 0.92 });
  }
  function texTricô(K, cor) {
    return K.textura('trico_' + cor, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.2; for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 6) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 6); g.lineTo(x + 8, y); g.stroke(); } }, 128, 128, { roughness: 0.97 });
  }
  function texXadrez(K, a, b) {
    return K.textura('xadrez_' + a + b, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.globalAlpha = 0.55; for (let i = 0; i < w; i += 32) { g.fillRect(i, 0, 12, h); g.fillRect(0, i, w, 12); } g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < w; i += 32) { g.fillRect(i + 20, 0, 2, h); g.fillRect(0, i + 20, w, 2); } }, 128, 128, { roughness: 0.95 });
  }

  // ─────────────────────────── peças estendidas (contorno extrudado) ───────────────────────────
  function shape(c, pts) { const s = new c.T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; }
  const espelhar = (meio) => meio.concat(meio.slice().reverse().map(([x, y]) => [-x, y]));
  /** deita o contorno (x = largura, y = comprimento) no chão com espessura e = 2 camadas de tecido */
  function deitar(P, c, pts, e, mat, y0) { P.extrudar(shape(c, pts), e, 0, (y0 || 0) + e / 2, 0, mat, { rx: -Math.PI / 2, bisel: e * 0.35, curva: 6, tinta: true }); }
  /** blusa genérica: corpo L × C, manga curta (mc) ou longa */
  function contornoBlusa(L, C, mc, ombro) {
    const h = C / 2, l = L / 2, ml = mc ? 0.2 : 0.6, a = mc ? 0.55 : 1.05;   /* comprimento e ângulo da manga */
    const ax = l, ay = h - 0.2, sx = l + Math.sin(a) * ml, sy = ay + 0.04 - Math.cos(a) * ml * 0.6;
    return espelhar([[0, -h], [l, -h], [l, ay - 0.02], [sx - 0.02, sy - 0.03], [sx + 0.06 * (mc ? 1 : 0.6), sy + (mc ? 0.13 : 0.11)], [ombro || l * 0.82, h - 0.02], [0.085, h], [0.06, h - 0.035], [0.0, h - 0.05]]).slice(0, -1);
  }
  function camiseta(P, c, s) {
    const { K } = c, mat = s.mat || K.tecido(s.cor), L = 0.5, C = 0.7;
    deitar(P, c, contornoBlusa(L, C, s.mc !== false), 0.006, mat);
    P.toro(0.075, 0.006, 0, 0.007, -(C / 2 - 0.045), K.tecido(s.gola || s.cor), { rx: Math.PI / 2, arco: Math.PI, rz: Math.PI, seg: 16, tinta: !s.gola });   /* gola careca */
    if (s.estampa) P.plano(0.2, 0.14, 0, 0.0065, -0.08, CC.rotulo(K, 'est_' + s.estampa, { fundo: 'rgba(0,0,0,0)', nome: s.estampa, cor: '#ffffff', tam: 0.3, nomeY: 0.5 }), { rx: -Math.PI / 2 });
  }
  function calca(P, c, s) {
    const { K } = c, mat = s.mat || texJeans(K, s.cor), h = 0.51;
    deitar(P, c, [[-0.21, h], [-0.26, -h], [-0.04, -h], [0, 0.2], [0.04, -h], [0.26, -h], [0.21, h]], 0.01, mat);   /* cintura em +y (vira -z, do lado do cós) */
    P.caixa(0.43, 0.012, 0.045, 0, 0.011, -h + 0.02, mat, { tinta: true });   /* cós */
    [-0.15, -0.05, 0.05, 0.15].forEach((x) => P.caixa(0.012, 0.004, 0.05, x, 0.017, -h + 0.02, mat));   /* passantes */
    P.cil(0.008, 0.008, 0.004, 0.1, 0.019, -h + 0.02, K.metal(0xb08d57, 0.3), { seg: 12 });   /* botão */
    P.caixa(0.004, 0.002, 0.15, 0.03, 0.0115, -h + 0.12, K.metal(0xb08d57, 0.3));   /* zíper */
    [-1, 1].forEach((sx) => P.extrudar(shape(c, [[0, 0], [0.12, 0], [0.12, 0.1], [0.06, 0.13], [0, 0.1]]), 0.002, sx * 0.12, 0.011, -h + 0.08, mat, { rx: -Math.PI / 2, ry: sx > 0 ? Math.PI : 0 }));   /* bolsos */
  }
  function cueca(P, c, s) {
    const { K } = c, mat = K.tecido(s.cor), cos = K.tecido(s.elastico || 0x111111);
    if (s.tipo === 'slip') deitar(P, c, [[-0.17, 0.12], [-0.16, 0.02], [-0.05, -0.12], [0.05, -0.12], [0.16, 0.02], [0.17, 0.12]], 0.005, mat);
    else deitar(P, c, [[-0.17, 0.12], [-0.19, -0.13], [-0.03, -0.13], [0, -0.05], [0.03, -0.13], [0.19, -0.13], [0.17, 0.12]], 0.005, mat);
    P.caixa(0.345, 0.007, 0.035, 0, 0.006, -0.105, cos);   /* elástico */
    P.plano(0.14, 0.022, 0, 0.0098, -0.105, CC.rotulo(K, 'cueca', { fundo: '#111111', nome: 'BÁSICO', cor: '#ffffff', tam: 0.45, nomeY: 0.5, w: 256, h: 40 }), { rx: -Math.PI / 2 });
  }
  function meias(P, c, s) {
    const { K } = c, mat = K.tecido(s.cor), pts = [[0, 0.03, -0.11], [0, 0.03, 0.02], [0.01, 0.03, 0.08], [0.06, 0.03, 0.11], [0.15, 0.03, 0.11]];
    [-0.045, 0.045].forEach((x) => P.sub(x, 0, 0, { ry: Math.PI / 2 }, (Q) => { Q.tubo(pts.map(([a, b, cc]) => [a, 0.035, cc]), 0.032, mat, { curvo: true, seg: 12, tinta: true, sy: 0.5 });   /* meia achatada (deitada) */ Q.esfera(0.032, 0.15, 0.0165, 0.11, K.tecido(s.ponta || 0x777777), { sy: 0.5, seg: 12 }); Q.cil(0.033, 0.033, 0.02, 0, 0.0165, -0.11, K.tecido(s.punho || s.cor), { rx: Math.PI / 2, sy: 0.5, seg: 12 }); }));
  }
  function moletom(P, c, s) {
    const { K } = c, mat = K.tecido(s.cor);
    deitar(P, c, contornoBlusa(0.56, 0.72, false), 0.012, mat);
    P.extrudar(shape(c, [[-0.15, 0], [0.15, 0], [0.12, 0.17], [-0.12, 0.17]]), 0.004, 0, 0.015, 0.14, mat, { rx: -Math.PI / 2, tinta: true });   /* bolso canguru */
    P.esfera(0.13, 0, 0.012, -0.4, mat, { sy: 0.18, sz: 0.8, seg: 16, tinta: true });   /* capuz deitado atrás da gola */
    [-0.04, 0.04].forEach((x) => P.tubo([[x, 0.02, -0.33], [x * 1.3, 0.02, -0.22], [x * 1.1, 0.02, -0.14]], 0.003, K.tecido(0xeeeeee), { curvo: true, seg: 4 }));   /* cordões */
    [-1, 1].forEach((sx) => P.caixa(0.08, 0.014, 0.05, sx * 0.34, 0.006, 0.06, K.tecido(s.cor), { ry: sx * 1.0, tinta: true }));   /* punhos */
    P.caixa(0.56, 0.014, 0.06, 0, 0.006, 0.33, mat, { tinta: true });   /* barra canelada */
  }
  function blusao(P, c, s) {
    const { K } = c, mat = texTricô(K, s.cor);
    deitar(P, c, contornoBlusa(0.54, 0.68, false), 0.012, mat);
    P.toro(0.085, 0.012, 0, 0.012, -0.29, mat, { rx: Math.PI / 2, arco: Math.PI, rz: Math.PI, seg: 16 });   /* gola canelada */
    P.caixa(0.54, 0.016, 0.06, 0, 0.007, 0.31, mat);
  }
  function jaqueta(P, c, s) {
    const { K } = c, mat = s.jeans ? texJeans(K, s.cor) : K.plastico(s.cor, 0.45);
    deitar(P, c, contornoBlusa(0.56, 0.66, false), 0.014, mat);
    P.caixa(0.006, 0.004, 0.6, 0, 0.016, 0.02, K.metal(0xb8b8b8, 0.3));   /* zíper frontal */
    P.extrudar(shape(c, [[-0.13, 0], [-0.03, 0.05], [0.03, 0.05], [0.13, 0], [0.1, -0.06], [-0.1, -0.06]]), 0.006, 0, 0.017, -0.29, mat, { rx: -Math.PI / 2 });   /* gola */
    if (s.jeans) { [-1, 1].forEach((sx) => { P.caixa(0.12, 0.004, 0.1, sx * 0.13, 0.017, -0.1, mat); P.cil(0.007, 0.007, 0.004, sx * 0.13, 0.02, -0.13, K.metal(0xb08d57, 0.3), { seg: 10 }); }); for (let i = 0; i < 5; i++) P.cil(0.007, 0.007, 0.004, 0.035, 0.02, -0.24 + i * 0.13, K.metal(0xb08d57, 0.3), { seg: 10 }); }
  }
  function bone(P, c, s) {
    const { K, T } = c, mat = K.tecido(s.cor);
    P.esfera(0.09, 0, 0.003, 0, mat, { theta0: 0, thetaL: Math.PI / 2, seg: 24, sy: 0.82, tinta: true });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P.tubo(Array.from({ length: 8 }, (_, k) => { const t = k / 7 * Math.PI / 2; return [Math.cos(a) * Math.cos(t) * 0.0905, 0.003 + Math.sin(t) * 0.0745, Math.sin(a) * Math.cos(t) * 0.0905]; }), 0.0015, K.tecido(0x222222), { curvo: true, seg: 3 }); }
    P.cil(0.008, 0.008, 0.006, 0, 0.078, 0, mat, { seg: 12 });   /* botão */
    /* [280ª] aba: meia-lua de ~7 cm à frente (−z), curvada nas laterais */
    const aba = new T.Shape(), A0 = Math.PI * 0.12, A1 = Math.PI * 0.88; for (let i = 0; i <= 16; i++) { const a = A0 + (A1 - A0) * i / 16; (i ? aba.lineTo.bind(aba) : aba.moveTo.bind(aba))(Math.cos(a) * 0.088, Math.sin(a) * 0.084); }
    for (let i = 16; i >= 0; i--) { const a = A0 + (A1 - A0) * i / 16; aba.lineTo(Math.cos(a) * 0.094, Math.sin(a) * 0.084 + Math.sin((i / 16) * Math.PI) * 0.072); }
    const g = new T.ExtrudeGeometry(aba, { depth: 0.004, bevelEnabled: false, curveSegments: 24 }); const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setZ(i, pos.getZ(i) - x * x * 1.8); } g.computeVertexNormals();
    P.add(g, K.tecido(s.aba || s.cor), 0, 0.008, 0, { rx: -Math.PI / 2 + 0.1, tinta: !s.aba });
    P.caixa(0.06, 0.012, 0.004, 0, 0.012, 0.088, K.plastico(0x111111, 0.6));   /* regulador traseiro */
    if (s.logo) P.plano(0.06, 0.03, 0, 0.042, -0.072, CC.rotulo(K, 'bone_' + s.logo, { fundo: 'rgba(0,0,0,0)', nome: s.logo, cor: '#ffffff', tam: 0.5, nomeY: 0.5, w: 128, h: 64 }), { rx: 0.45, ry: Math.PI });
  }
  function manta(P, c, s) {
    const { K } = c, mat = texXadrez(K, s.a, s.b);
    if (s.dobrada) { P.caixa(0.42, 0.09, 0.32, 0, 0.045, 0, mat, { r: 0.02 }); for (let i = 0; i < 4; i++) P.caixa(0.43, 0.004, 0.33, 0, 0.012 + i * 0.022, 0, mat, { r: 0.002 }); for (let i = 0; i < 18; i++) P.cil(0.002, 0.002, 0.04, -0.2 + i * 0.0235, 0.03, 0.18, K.tecido(s.a), { rx: Math.PI / 2, seg: 4 }); }   /* franjas */
    else { P.caixa(1.25, 0.006, 1.5, 0, 0.003, 0, mat); for (let i = 0; i < 52; i++) [-1, 1].forEach((sz) => P.cil(0.002, 0.002, 0.06, -0.62 + i * 0.0243, 0.003, sz * 0.78, K.tecido(s.a), { rx: Math.PI / 2, seg: 4 })); }
  }
  function dobrada(P, c, s) {
    const { K } = c, mat = s.jeans ? texJeans(K, s.cor) : (s.trico ? texTricô(K, s.cor) : K.tecido(s.cor));
    const n = s.n || 1;
    for (let i = 0; i < n; i++) { const y = i * (s.h + 0.002); P.caixa(s.w, s.h, s.d, 0, y + s.h / 2, 0, mat, { r: s.h * 0.45, tinta: true }); if (s.gola) P.toro(0.06, 0.005, 0, y + s.h, -s.d / 2 + 0.06, mat, { rx: Math.PI / 2, arco: Math.PI, rz: Math.PI, seg: 14 }); if (s.jeans) P.caixa(s.w * 0.3, 0.003, s.d * 0.25, s.w * 0.2, y + s.h + 0.0015, s.d * 0.2, mat); }
  }

  // ─────────────────────────── calçados (par) ───────────────────────────
  function palmilha(L, W) {   /* contorno de palmilha (pé direito); y = comprimento, frente em -y */
    const p = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI * 2, y = Math.cos(t) * L / 2, f = y < 0 ? 1 : 0.78 + 0.22 * (1 - y / (L / 2)), x = Math.sin(t) * W / 2 * f * (y < -L * 0.2 ? 1 : (y > L * 0.1 ? 0.85 : 0.8)); p.push([x + (y < 0 ? -y * 0.06 : 0), y]); } return p;
  }
  function calcado(P, c, s) {
    const { K, T } = c, L = s.L || 0.29, W = s.W || 0.105, couro = K.plastico(s.cor, s.brilho == null ? 0.35 : s.brilho), sola = K.borracha(s.sola || 0x1b1b1b);
    [-1, 1].forEach((lado) => { const gp = P.sub(lado * (W * 0.62), 0, 0, {}, (Q) => {
      const es = s.esp || 0.014; Q.extrudar(shape(c, palmilha(L, W)), es, 0, es / 2, 0, sola, { rx: -Math.PI / 2, bisel: 0.002 });
      if (s.tipo === 'sapato' || s.tipo === 'botina') {
        Q.caixa(W * 0.72, 0.022, 0.07, 0, es + 0.011 - 0.004, L / 2 - 0.04, sola, { r: 0.006 });   /* salto */
        const g = new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(W * 0.5, s.tipo === 'botina' ? 0.085 : 0.07, L * 0.5); Q.add(g, couro, 0, es, 0.0, { tinta: true });
        Q.esfera(1, 0, es + 0.003, L * 0.18, K.plastico(0x1a1410, 0.9), { sx: W * 0.33, sy: 0.07 * 0.9, sz: L * 0.17, thetaL: Math.PI / 2, seg: 16 });   /* boca (forro escuro) */
        for (let i = 0; i < 4; i++) [-1, 1].forEach((sx) => Q.cil(0.0025, 0.0025, 0.004, sx * 0.016, es + (s.tipo === 'botina' ? 0.075 : 0.064) - i * 0.002, -0.0 - i * 0.017, K.metal(0x9a9a9a, 0.3), { seg: 8 }));
        for (let i = 0; i < 3; i++) Q.caixa(0.034, 0.002, 0.003, 0, es + (s.tipo === 'botina' ? 0.077 : 0.066) - i * 0.002, -0.008 - i * 0.017, K.tecido(s.cadarco || 0x111111));
        if (s.tipo === 'botina') { Q.cil(W * 0.42, W * 0.46, 0.12, 0, es + 0.11, L * 0.2, couro, { sz: 1.15, seg: 22, aberto: true, tinta: true }); Q.cil(W * 0.4, W * 0.4, 0.002, 0, es + 0.17, L * 0.2, K.plastico(0x1a1410, 0.9), { sz: 1.15, seg: 22 }); Q.toro(0.012, 0.003, 0, es + 0.18, L * 0.2 + W * 0.5, K.tecido(0x5a3a1a), { seg: 10 }); Q.esfera(1, 0, es + 0.01, -L * 0.36, K.plastico(s.cor, 0.25), { sx: W * 0.45, sy: 0.045, sz: L * 0.15, thetaL: Math.PI / 2, seg: 16, tinta: true }); }   /* cano, alça e biqueira */
      } else if (s.tipo === 'chinelo') {
        Q.extrudar(shape(c, palmilha(L * 0.97, W * 0.95)), 0.004, 0, es + 0.004, 0, K.borracha(s.cor), { rx: -Math.PI / 2, tinta: true });
        const t0 = [0.008, es + 0.003, -L * 0.28]; [-1, 1].forEach((sx) => Q.tubo([t0, [sx * 0.02, es + 0.03, -L * 0.15], [sx * W * 0.48, es + 0.012, -L * 0.02], [sx * W * 0.48, es + 0.002, 0.0]], 0.0055, K.borracha(s.tira || s.cor), { curvo: true, seg: 8 }));
        Q.cil(0.006, 0.006, 0.012, t0[0], es + 0.006, t0[2], K.borracha(s.tira || s.cor), { seg: 10 });
      } else if (s.tipo === 'sandalia') {
        Q.extrudar(shape(c, palmilha(L * 0.97, W * 0.95)), 0.003, 0, es + 0.0015, 0, K.plastico(0xcaa27a, 0.7), { rx: -Math.PI / 2 });
        [-L * 0.25, -L * 0.08].forEach((z) => Q.tubo([[-W * 0.5, es, z], [0, es + 0.035, z], [W * 0.5, es, z]], 0.008, couro, { curvo: true, seg: 8 }));
        Q.tubo([[-W * 0.46, es, L * 0.25], [-W * 0.4, es + 0.06, L * 0.35], [0, es + 0.07, L * 0.45], [W * 0.4, es + 0.06, L * 0.35], [W * 0.46, es, L * 0.25]], 0.006, couro, { curvo: true, seg: 10 });
        Q.caixa(0.016, 0.014, 0.003, W * 0.42, es + 0.06, L * 0.36, K.metal(0xc9a24a, 0.3), { ry: 0.6 });   /* fivela */
      }
    }); if (gp && lado < 0) gp.scale.x = -1; });   /* pé esquerdo = espelho do direito */
  }

  const CM = 'Cor do painel = cor do tecido.';
  CC.reg('roupa', { rotulo: 'Roupa (calça, camiseta, cueca, meia, blusão, jaqueta, moletom, boné, manta)', icone: '👕', cat: 'vestuario', mao: true, nomeMao: 'a roupa', modelos: {
    calca_jeans: { rotulo: 'Calça jeans (42) — estendida', info: CM, w: 0.52, d: 1.02, h: 0.02, build: (P, c) => calca(P, c, { cor: '#2f4f7f' }) },
    calca_social: { rotulo: 'Calça social — estendida', w: 0.52, d: 1.02, h: 0.02, build: (P, c) => calca(P, c, { cor: '#2b2b2b', mat: c.K.tecido(0x2b2b2b) }) },
    calca_dobrada: { rotulo: 'Calça jeans dobrada', w: 0.3, d: 0.36, h: 0.05, build: (P, c) => dobrada(P, c, { w: 0.3, h: 0.05, d: 0.36, cor: '#2f4f7f', jeans: true }) },
    camiseta: { rotulo: 'Camiseta (M) — estendida', info: CM, w: 0.86, d: 0.7, h: 0.014, build: (P, c) => camiseta(P, c, { cor: 0xe8e8e8 }) },
    camiseta_estampa: { rotulo: 'Camiseta estampada — estendida', w: 0.86, d: 0.7, h: 0.014, build: (P, c) => camiseta(P, c, { cor: 0x1f2937, estampa: 'ONDA' }) },
    camiseta_dobrada: { rotulo: 'Camisetas dobradas (pilha de 4)', w: 0.26, d: 0.32, h: 0.11, build: (P, c) => dobrada(P, c, { w: 0.26, h: 0.025, d: 0.32, cor: 0x4f6d8f, n: 4, gola: true }) },
    cueca_boxer: { rotulo: 'Cueca boxer', w: 0.38, d: 0.26, h: 0.012, build: (P, c) => cueca(P, c, { cor: 0x30343c }) },
    cueca_slip: { rotulo: 'Cueca slip', w: 0.35, d: 0.25, h: 0.012, build: (P, c) => cueca(P, c, { cor: 0xf2f2f2, tipo: 'slip', elastico: 0x1e3a8a }) },
    meia: { rotulo: 'Meias (par, cano médio)', w: 0.3, d: 0.18, h: 0.04, build: (P, c) => meias(P, c, { cor: 0x222222 }) },
    meia_branca: { rotulo: 'Meias esportivas brancas (par)', w: 0.3, d: 0.18, h: 0.04, build: (P, c) => meias(P, c, { cor: 0xf4f4f4, ponta: 0xaaaaaa, punho: 0xd0d0d0 }) },
    blusao: { rotulo: 'Blusão de tricô — estendido', w: 1.3, d: 0.75, h: 0.03, build: (P, c) => blusao(P, c, { cor: '#8a6a4a' }) },
    blusao_dobrado: { rotulo: 'Blusão de tricô dobrado', w: 0.3, d: 0.34, h: 0.06, build: (P, c) => dobrada(P, c, { w: 0.3, h: 0.06, d: 0.34, cor: '#8a6a4a', trico: true, gola: true }) },
    jaqueta_jeans: { rotulo: 'Jaqueta jeans — estendida', w: 1.35, d: 0.72, h: 0.03, build: (P, c) => jaqueta(P, c, { cor: '#4a6a9a', jeans: true }) },
    corta_vento: { rotulo: 'Jaqueta corta-vento — estendida', w: 1.35, d: 0.72, h: 0.03, build: (P, c) => jaqueta(P, c, { cor: 0x1f6f4f }) },
    moletom: { rotulo: 'Moletom com capuz — estendido', w: 1.35, d: 0.9, h: 0.04, build: (P, c) => moletom(P, c, { cor: 0x6b7280 }) },
    bone: { rotulo: 'Boné (aba curva, 6 gomos)', w: 0.19, d: 0.28, h: 0.09, build: (P, c) => bone(P, c, { cor: 0x1e3a8a, aba: 0x1e3a8a, logo: 'ONDA' }) },
    manta_dobrada: { rotulo: 'Manta de sofá dobrada (1,25 × 1,50 m)', w: 0.43, d: 0.4, h: 0.09, build: (P, c) => manta(P, c, { a: '#7a2a2a', b: '#d9c7a0', dobrada: true }) },
    manta: { rotulo: 'Manta de sofá estendida (1,25 × 1,50 m)', w: 1.25, d: 1.6, h: 0.01, build: (P, c) => manta(P, c, { a: '#7a2a2a', b: '#d9c7a0' }) },
  } });
  CC.reg('calcado', { rotulo: 'Calçado (sapato, botina, chinelo, sandália) — par', icone: '👞', cat: 'vestuario', mao: true, nomeMao: 'o par de calçados', modelos: {
    sapato: { rotulo: 'Sapato social com cadarço (nº 41)', info: CM, w: 0.24, d: 0.3, h: 0.09, build: (P, c) => calcado(P, c, { tipo: 'sapato', cor: 0x1b1310, brilho: 0.18 }) },
    sapato_marrom: { rotulo: 'Sapato casual marrom (nº 41)', w: 0.24, d: 0.3, h: 0.09, build: (P, c) => calcado(P, c, { tipo: 'sapato', cor: 0x6b3f1f, sola: 0x3a2a1a }) },
    botina: { rotulo: 'Botina de couro com biqueira (nº 41, cano 15 cm)', w: 0.25, d: 0.3, h: 0.2, build: (P, c) => calcado(P, c, { tipo: 'botina', cor: 0x5a3a1e, esp: 0.02, W: 0.11, sola: 0x2a1a10, cadarco: 0x8a6a3a }) },
    chinelo: { rotulo: 'Chinelo de dedo (nº 41)', w: 0.24, d: 0.29, h: 0.04, build: (P, c) => calcado(P, c, { tipo: 'chinelo', cor: 0x1e5aa8, sola: 0xf2f2f2, tira: 0x1e5aa8, esp: 0.012 }) },
    sandalia: { rotulo: 'Sandália de tiras com fivela (nº 41)', w: 0.24, d: 0.29, h: 0.09, build: (P, c) => calcado(P, c, { tipo: 'sandalia', cor: 0x6b3f1f, sola: 0x3a2a1a, esp: 0.018 }) },
  } });

  window.Vestuario = { camiseta, calca, cueca, meias, moletom, blusao, jaqueta, bone, manta, dobrada, calcado };
})();
