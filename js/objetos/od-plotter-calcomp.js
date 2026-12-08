/* =====================================================================================================================
 * js/objetos/od-plotter-calcomp.js — [321ª rodada] PLOTTER DE TAMBOR CALCOMP 565 (1959) — window.Plotter321.
 *
 * Pedido verbatim: "Plotter gráfica (Plotter Calcomp 565) [...] Deve ter uma explicação detalhada sobre este algoritmo e seu funcionamento nos
 * objetos 'Plotter Calcomp 565' e 'IBM PC' com interação, esquemático 2D e 3D. No 3D, deve ser possível, em parte da apresentação e um botão para
 * isso, aproximar até a ponta da caneta da impressora e ver ela se deslocando conforme o algoritmo (ou na horizontal ou na vertical ou na
 * diagonal). Isso deve ser algo especial para essa plotter gráfica, poder se aproximar até a ponta da caneta e ver cada traço sendo feito bem de
 * perto, podendo reduzir a velocidade do tempo para isso. O nível de detalhe da folha (porosidade, tinta sendo impressa) e das partes mecânicas
 * da plotter devem ter uma atenção especial [...]" (prompt "plotter gráfica Calcomp 565": tambor dentado (Y), carrinho com correia e polias (X),
 * solenoide da caneta (Z), papel perfurado contínuo com CanvasTexture, fila de passos de Bresenham, velocidade (250 passos/s → 1000+ → instantâneo),
 * engrenagens e motores proporcionais aos passos, sons procedurais dos motores e do solenoide, iniciarDesenho(dadosVetoriais), dispose).
 *
 * MEDIDAS (Calcomp 565 / IBM 1627 modelo 1): passo de 0,01" = 0,254 mm nos dois eixos; ~300 passos/s (18 000/min, IBM; outras fontes: 250);
 * papel de 12" (304,8 mm) com 11" (279,4 mm = 1 100 passos) de área útil, rolo de 120 pés (36,6 m), furos de tração nas margens; caneta
 * esferográfica apertada por mola contra o papel e levantada por um solenoide. As dimensões externas do gabinete (≈ 0,78 × 0,42 × 0,40 m) são
 * aproximadas, pelas fotos (o modelo de mesa).
 * MECÂNICA (fórmulas usadas no 3D): motor de passo de 1,8° (200 passos por volta). Eixo X: polia de raio r = 200 × 0,254 mm / 2π = 8,085 mm →
 * 1 passo = 1,8° na polia = 0,254 mm no carrinho. Eixo Y: tambor de raio R = 45 mm (circunferência = 1 113 passos) movido pelo motor por um
 * pinhão de 8 mm e uma coroa de 44,5 mm (redução 1 : 5,565) → 1 passo = 1,8° no motor = 0,254 mm de papel = 0,323° no tambor.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, PI = Math.PI, TAU = PI * 2;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const AG = () => window.CoreAlgoritmosGraficos;

  /* ═════════════ medidas ═════════════ */
  const STEP = 0.000254, LARG_PAPEL = 0.3048, AREA = 1100, RT = 0.045, YD = 0.27, ZD = 0.0, R_POLIA = 200 * STEP / TAU, R_PINHAO = 0.008, R_COROA = 0.008 * (TAU * RT / STEP) / 200;
  const X0 = -AREA * STEP / 2;   /* passo 0 do carrinho (borda esquerda da área útil) */
  const PAPEL_L = 1.2192, CW = 1024, CH = 4096;   /* canvas do papel: 12" × 48" */
  const PERIODO_ROLO = { sup: [-0.165, 0.16, 0.034], tom: [0.165, 0.16, 0.03] };   /* rolos (z, y, raio) */

  /* ═════════════ programas de teste (vetores em passos) ═════════════ */
  function programa(nome) {
    const A = AG(), out = [], cx = 550, cy = 500;
    if (nome === 'bresenham') {
      /* 16 raios (todos os octantes) + quadrado + losango: cada raio usa um par (m1, m2) diferente */
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; out.push([[cx, cy], [Math.round(cx + Math.cos(a) * 380), Math.round(cy + Math.sin(a) * 380)]]); }
      out.push([[cx - 420, cy - 420], [cx + 420, cy - 420], [cx + 420, cy + 420], [cx - 420, cy + 420], [cx - 420, cy - 420]]);
      out.push([[cx, cy - 300], [cx + 300, cy], [cx, cy + 300], [cx - 300, cy], [cx, cy - 300]]);
    } else if (nome === 'bezier') {
      /* curvas cúbicas por De Casteljau, quebradas em segmentos e passadas por Bresenham */
      const C = [[[150, 200], [150, 900], [950, -100], [950, 700]], [[150, 700], [400, 1000], [700, 400], [950, 900]], [[550, 120], [100, 450], [300, 760], [550, 520]], [[550, 520], [800, 760], [1000, 450], [550, 120]]];
      C.forEach((P) => { out.push(A.deCasteljauBezier(P, 60).map((p) => [Math.round(p[0]), Math.round(p[1])])); out.push(P.map((p) => [Math.round(p[0]), Math.round(p[1])])); });
    } else if (nome === 'espiral') {
      const pts = []; for (let i = 0; i <= 720; i++) { const a = i / 40, r = 6 + i * 0.6; pts.push([Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)]); } out.push(pts);
    } else if (nome === 'senoide') {
      out.push([[60, cy], [1040, cy]]); out.push([[80, cy - 420], [80, cy + 420]]);
      [1, 2, 3].forEach((h) => { const pts = []; for (let x = 80; x <= 1040; x += 6) pts.push([x, Math.round(cy + Math.sin((x - 80) / 960 * TAU * h) * 360 / h)]); out.push(pts); });
    } else {
      /* casa (o desenho de teste mais clássico): paredes, telhado, porta, janela */
      out.push([[250, 150], [850, 150], [850, 600], [250, 600], [250, 150]]); out.push([[200, 600], [550, 900], [900, 600]]);
      out.push([[480, 150], [480, 420], [620, 420], [620, 150]]); out.push([[300, 450], [420, 450], [420, 540], [300, 540], [300, 450]]); out.push([[360, 450], [360, 540]]); out.push([[300, 495], [420, 495]]);
    }
    return out;
  }
  /** traços → fila de comandos { m (movimento 1..8), pena (true = no papel) } a partir de (sx, sy) */
  function filaDe(tracos, sx, sy) {
    const A = AG(), fila = []; let x = sx, y = sy;
    tracos.forEach((tr) => {
      if (!tr.length) return;
      const [x0, y0] = tr[0];
      if (x0 !== x || y0 !== y) { fila.push({ pena: false, sobe: true }); A.bresenhamPassos(x, y, x0, y0).forEach((p) => fila.push({ m: p.m, nabla: p.nabla, pena: false })); x = x0; y = y0; }
      fila.push({ pena: true, desce: true });
      for (let i = 1; i < tr.length; i++) { const [x1, y1] = tr[i]; A.bresenhamPassos(x, y, x1, y1).forEach((p) => fila.push({ m: p.m, nabla: p.nabla, pena: true })); x = x1; y = y1; }
    });
    fila.push({ pena: false, sobe: true });
    return fila;
  }

  /* ═════════════ texturas próprias ═════════════ */
  let TILE = null;
  /** fibras do papel em 50 px/mm (tile de 5,12 mm): porosidade e fibras de celulose */
  function tileFibras() {
    if (TILE) return TILE; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 256, 256);
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 900; i++) { const x = rnd() * 256, y = rnd() * 256, a = rnd() * PI, L = 10 + rnd() * 40; g.strokeStyle = 'rgba(' + (180 + rnd() * 40 | 0) + ',' + (170 + rnd() * 40 | 0) + ',' + (150 + rnd() * 30 | 0) + ',' + (0.12 + rnd() * 0.2).toFixed(2) + ')'; g.lineWidth = 0.6 + rnd() * 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L / 2 + rnd() * 6, y + Math.sin(a) * L / 2 + rnd() * 6, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    for (let i = 0; i < 1600; i++) { g.fillStyle = 'rgba(120,110,90,' + (0.05 + rnd() * 0.12).toFixed(2) + ')'; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 0.4 + rnd() * 1.4, 0, TAU); g.fill(); }   /* poros */
    return (TILE = cv);
  }

  /* ═════════════ modelo ═════════════ */
  function construir(P, c) {
    const { K } = c;
    const azul = K.pintado(0x8aa3b8), escuro = K.pintado(0x1f2937), cromo = K.cromo ? K.cromo() : K.metal(0xd1d5db, 0.15), aco = K.metal(0x9ca3af, 0.35), alu = K.metal(0xcfd6dd, 0.25), preto = K.plastico(0x111111, 0.5), latao = K.metal(0xb08d57, 0.3);
    /* gabinete: base, laterais (caixas dos motores) e painel frontal */
    P.caixa(0.78, 0.15, 0.42, 0, 0.075, 0, azul);
    P.caixa(0.11, 0.26, 0.40, -0.335, 0.28, -0.005, azul); P.caixa(0.11, 0.26, 0.40, 0.335, 0.28, -0.005, azul);
    P.caixa(0.56, 0.06, 0.06, 0, 0.18, 0.18, escuro);   /* frente inclinada com o painel */
    P.caixa(0.56, 0.012, 0.11, 0, 0.152, 0.16, escuro, { rx: -0.35 });
    [['CHART', -0.2], ['PEN', -0.1], ['STEP', 0.0], ['RUN', 0.1], ['POWER', 0.2]].forEach(([t, x], i) => { P.cil(0.009, 0.009, 0.012, x, 0.172, 0.185, i === 4 ? K.plastico(0xb91c1c, 0.4) : K.plastico(0xe5e7eb, 0.4), { rx: 1.22, seg: 12 }); });
    P.esfera(0.006, 0.2, 0.195, 0.165, K.emissor ? K.emissor(0xff5533, 1.5) : K.plastico(0xff5533, 0.3), { seg: 10 });
    P.caixa(0.16, 0.035, 0.004, 0, 0.12, 0.211, K.metal(0xd4d4d8, 0.25));   /* plaqueta (sem logotipo) */
    /* mancais do tambor e coroa (lado esquerdo) */
    [-1, 1].forEach((s) => { P.cil(0.012, 0.012, 0.02, s * 0.27, YD, ZD, aco, { rz: PI / 2, seg: 16 }); });
    /* trilho do carrinho: duas barras cromadas sobre o tambor + travessa traseira */
    const yTr = YD + RT + 0.05;
    [-0.012, 0.018].forEach((z) => P.cil(0.005, 0.005, 0.62, 0, yTr + (z > 0 ? 0 : 0.012), ZD + z, cromo, { rz: PI / 2, seg: 14 }));
    P.caixa(0.62, 0.03, 0.012, 0, yTr + 0.01, ZD - 0.04, azul);
    /* polias da correia (X) e motor X (direita) */
    P.caixa(0.06, 0.056, 0.056, 0.3, yTr + 0.005, ZD - 0.06, preto);   /* motor de passo X (corpo quadrado, 200 passos/volta) */
    P.cil(0.03, 0.03, 0.006, 0.3, yTr + 0.005, ZD - 0.088, aco, { rx: PI / 2, seg: 20 });
    /* motor Y (esquerda) */
    P.caixa(0.056, 0.056, 0.06, -0.3, YD - 0.04, ZD - 0.07, preto);
    /* papel: suporte do rolo de alimentação (atrás) e do rolo que recolhe (frente) */
    [PERIODO_ROLO.sup, PERIODO_ROLO.tom].forEach(([z, y]) => [-1, 1].forEach((s) => P.caixa(0.012, y - 0.15, 0.03, s * 0.2, 0.15 + (y - 0.15) / 2, z, aco)));
    P.caixa(0.36, 0.004, 0.02, 0, PERIODO_ROLO.tom[1] + 0.045, PERIODO_ROLO.tom[0] - 0.03, cromo, { rx: 0.4 });   /* barra de rasgar */
    /* ── partes móveis ── */
    /* TAMBOR (Y): cilindro de alumínio com coroas de pinos de tração nas pontas e a coroa dentada do lado esquerdo */
    P.sub(0, YD, ZD, { parte: 'tambor' }, (Q) => {
      Q.cil(RT, RT, 0.34, 0, 0, 0, alu, { rz: PI / 2, seg: 48 });
      Q.cil(0.004, 0.004, 0.56, 0, 0, 0, aco, { rz: PI / 2, seg: 10 });
      [-1, 1].forEach((s) => { const xs = s * (LARG_PAPEL / 2 - 0.006); Q.cil(RT + 0.001, RT + 0.001, 0.008, xs, 0, 0, aco, { rz: PI / 2, seg: 40 }); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; Q.cil(0.0012, 0.0016, 0.004, xs, Math.cos(a) * (RT + 0.003), Math.sin(a) * (RT + 0.003), aco, { rx: a, seg: 6 }); } });
      Q.cil(R_COROA, R_COROA, 0.008, -0.255, 0, 0, latao, { rz: PI / 2, seg: 48 }); const nC = 56; for (let i = 0; i < nC; i++) { const a = i / nC * TAU; Q.caixa(0.008, 0.004, 0.003, -0.255, Math.cos(a) * (R_COROA + 0.0015), Math.sin(a) * (R_COROA + 0.0015), latao, { rx: a, semArred: true }); }
    });
    /* pinhão do motor Y (engrena na coroa) */
    P.sub(-0.255, YD - R_COROA - R_PINHAO - 0.001, ZD, { parte: 'pinhao' }, (Q) => { Q.cil(R_PINHAO, R_PINHAO, 0.01, 0, 0, 0, aco, { rz: PI / 2, seg: 20 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; Q.caixa(0.01, 0.003, 0.0025, 0, Math.cos(a) * (R_PINHAO + 0.0012), Math.sin(a) * (R_PINHAO + 0.0012), aco, { rx: a, semArred: true }); } Q.cil(0.003, 0.003, 0.05, -0.025, 0, 0, aco, { rz: PI / 2, seg: 8 }); });
    /* polias X (motora à direita, louca à esquerda) */
    [['poliaD', 0.29], ['poliaE', -0.29]].forEach(([k, x]) => P.sub(x, yTr + 0.005, ZD - 0.05, { parte: k }, (Q) => { Q.cil(R_POLIA, R_POLIA, 0.008, 0, 0, 0, aco, { rx: PI / 2, seg: 24 }); Q.cil(R_POLIA + 0.002, R_POLIA + 0.002, 0.0015, 0, 0, 0.0045, aco, { rx: PI / 2, seg: 24 }); Q.cil(R_POLIA + 0.002, R_POLIA + 0.002, 0.0015, 0, 0, -0.0045, aco, { rx: PI / 2, seg: 24 }); Q.caixa(R_POLIA * 1.6, 0.0016, 0.009, 0, 0, 0, K.metal(0x52525b, 0.4), { semArred: true }); }));
    /* rolos de papel */
    [['roloSup', PERIODO_ROLO.sup], ['roloTom', PERIODO_ROLO.tom]].forEach(([k, [z, y, r]]) => P.sub(0, y, z, { parte: k }, (Q) => { Q.cil(r, r, LARG_PAPEL, 0, 0, 0, K.papel ? K.papel(0xf4f1e8) : K.plastico(0xf4f1e8, 0.9), { rz: PI / 2, seg: 32 }); Q.cil(0.012, 0.012, 0.4, 0, 0, 0, aco, { rz: PI / 2, seg: 12 }); Q.caixa(0.004, r * 1.6, 0.002, LARG_PAPEL / 2 + 0.002, 0, 0, K.plastico(0x9ca3af, 0.6), { semArred: true }); }));
    /* CARRINHO (X): bloco com buchas nas barras, solenoide e o porta-caneta (Z) */
    P.sub(X0, yTr, ZD, { parte: 'carrinho' }, (Q) => {
      Q.caixa(0.05, 0.03, 0.06, 0, 0.004, 0.004, K.metal(0x64748b, 0.4));
      [-0.012, 0.018].forEach((z) => Q.cil(0.008, 0.008, 0.05, 0, z > 0 ? 0 : 0.012, z, aco, { rz: PI / 2, seg: 14 }));
      Q.caixa(0.012, 0.006, 0.014, 0, 0.004, -0.04, K.metal(0x374151, 0.4), { semArred: true });   /* garra na correia */
      Q.cil(0.011, 0.011, 0.03, 0.0, 0.035, 0.0, K.metal(0xb45309, 0.35), { seg: 18 });   /* bobina do solenoide (cobre) */
      Q.cil(0.012, 0.012, 0.004, 0, 0.052, 0, escuro, { seg: 18 });
      Q.sub(0, 0, 0, { parte: 'caneta' }, (R) => {   /* sobe 2 mm quando o solenoide liga (pena levantada) */
        /* a ponta (esfera de 0,7 mm) toca o papel no topo do tambor: y local = −(trilho − topo do tambor) = −0,0494 m */
        R.cil(0.0035, 0.0035, 0.06, 0, -0.012, 0, K.plastico(0x1e40af, 0.35), { seg: 12 });   /* corpo da esferográfica */
        R.cil(0.0012, 0.0032, 0.006, 0, -0.045, 0, latao, { seg: 12 });   /* cone da ponta */
        R.esfera(0.00035, 0, -0.04905, 0, K.metal(0xe5e7eb, 0.1), { seg: 10 });   /* a esfera */
        R.toro(0.0045, 0.0009, 0, -0.02, 0, K.metal(0x9ca3af, 0.3), { seg: 16, rx: PI / 2 });   /* mola */
      });
    });
  }

  /* ═════════════ runtime ═════════════ */
  const RTS = new Map();
  class PlotterRT {
    constructor(g, c) {
      this.g = g; this.obj = c.obj; this.T = c.T; const T = this.T; this.mats = []; this.geos = [];
      const P = {}; g.traverse((x) => { const k = x.userData && x.userData.parte; if (k && !P[k]) P[k] = x; }); this.P = P;
      this.sx = 0; this.sy = 0; this.pena = false; this.penaZ = 1; this.fila = []; this.acc = 0; this.t = 0; this.tinta = []; this.som = this.obj.plotterSom !== false; this.vel = +this.obj.plotterVel || 300; this.rodando = false;
      this.cv = document.createElement('canvas'); this.cv.width = CW; this.cv.height = CH; this.g2 = this.cv.getContext('2d'); this.novaFolha();
      this.tex = new T.CanvasTexture(this.cv); this.tex.colorSpace = T.SRGBColorSpace; this.tex.wrapT = T.RepeatWrapping; this.tex.anisotropy = 8;
      const mP = new T.MeshStandardMaterial({ map: this.tex, roughness: 0.92, metalness: 0, side: T.DoubleSide }); this.mats.push(mP);
      this.montarPapel(mP); this.montarCorreia();
      this.y0Pena = this.P.caneta ? this.P.caneta.position.y : 0;
      this.atualizar();
      g.userData.plotter321 = this;
    }
    /* caminho do papel: rolo de trás → tambor (arco por cima) → rolo da frente; v = metros ao longo do caminho */
    montarPapel(mat) {
      const T = this.T, th0 = -1.75, th1 = 1.75, NA = 40, pts = [];
      const [zs, ys, rs] = PERIODO_ROLO.sup, [zt, yt, rtm] = PERIODO_ROLO.tom;
      pts.push([ys + rs, zs]);
      for (let i = 0; i <= NA; i++) { const th = th0 + (th1 - th0) * i / NA; pts.push([YD + (RT + 0.0006) * Math.cos(th), ZD + (RT + 0.0006) * Math.sin(th)]); }
      pts.push([yt - rtm, zt]);
      let s = 0; const S = [0]; for (let i = 1; i < pts.length; i++) { s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); S.push(s); }
      this.sPena = S[1 + NA / 2];   /* topo do tambor (θ = 0): onde a caneta toca */
      const pos = [], uv = [], idx = [], n = pts.length;
      pts.forEach(([y, z], i) => { [-LARG_PAPEL / 2, LARG_PAPEL / 2].forEach((x, j) => { pos.push(x, y, z); uv.push(j, S[i] / PAPEL_L); }); });
      for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); this.geos.push(geo);
      const m = new T.Mesh(geo, mat); m.userData.parte = 'papel'; m.receiveShadow = true; this.g.add(m); this.papel = m;
      /* lupa: pedaço de 16 × 16 mm em alta resolução (48 px/mm) sobre o topo do tambor, sob a ponta da caneta — fibras, poros e a tinta */
      this.cvL = document.createElement('canvas'); this.cvL.width = this.cvL.height = 768; this.gL = this.cvL.getContext('2d');
      this.texL = new T.CanvasTexture(this.cvL); this.texL.colorSpace = T.SRGBColorSpace; this.texL.anisotropy = 8;
      const gL = new T.PlaneGeometry(0.016, 0.016, 1, 16); const pa = gL.attributes.position;
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), yy = pa.getY(i); const z = -yy; pa.setXYZ(i, x, YD + Math.sqrt(RT * RT - z * z) + 0.0009 - YD, z); }
      gL.computeVertexNormals(); this.geos.push(gL);
      const mL = new T.MeshStandardMaterial({ map: this.texL, roughness: 0.85, metalness: 0, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); this.mats.push(mL);
      this.lupa = new T.Mesh(gL, mL); this.lupa.position.set(0, YD, ZD); this.lupa.visible = false; this.lupa.userData.semColisao = true; this.lupa.userData.naoPick = true; this.g.add(this.lupa);
    }
    /* correia dentada (X): textura própria que corre com o carrinho */
    montarCorreia() {
      const T = this.T, cv = document.createElement('canvas'); cv.width = 256; cv.height = 16; const g = cv.getContext('2d'); g.fillStyle = '#1f1f1f'; g.fillRect(0, 0, 256, 16); for (let i = 0; i < 64; i++) { g.fillStyle = '#3a3a3a'; g.fillRect(i * 4, 0, 2, 16); }
      this.texC = new T.CanvasTexture(cv); this.texC.wrapS = T.RepeatWrapping; this.texC.repeat.x = 12;
      const m = new T.MeshStandardMaterial({ map: this.texC, roughness: 0.8 }); this.mats.push(m);
      const yTr = YD + RT + 0.05 + 0.005, L = 0.58;
      [R_POLIA, -R_POLIA].forEach((dy) => { const geo = new T.BoxGeometry(L, 0.0015, 0.006); this.geos.push(geo); const b = new T.Mesh(geo, m); b.position.set(0, yTr + dy, ZD - 0.05); b.userData.parte = 'correia'; this.g.add(b); });
    }
    novaFolha() {
      const g = this.g2; g.fillStyle = '#f3f0e6'; g.fillRect(0, 0, CW, CH);
      g.globalAlpha = 0.5; g.drawImage(tileFibras(), 0, 0, 256, 256, 0, 0, CW, CW * 0.6); g.globalAlpha = 1;
      for (let i = 0; i < 1400; i++) { g.fillStyle = 'rgba(140,125,100,' + (0.04 + Math.random() * 0.06).toFixed(2) + ')'; g.fillRect(Math.random() * CW, Math.random() * CH, 1, 1 + Math.random() * 2); }
      /* furos de tração nas margens (a cada 1/2") e a linha da margem */
      const pxM = CW / (LARG_PAPEL * 1000);
      const pyMm = CH / (PAPEL_L * 1000);
      for (let y = 6; y < CH; y += 12.7 * pyMm) [7 * pxM, CW - 7 * pxM].forEach((x) => { g.fillStyle = '#5b5f66'; g.beginPath(); g.arc(x, y, 2.2 * pxM, 0, TAU); g.fill(); });
      g.strokeStyle = 'rgba(80,120,200,.25)'; g.lineWidth = 1; [12.7 * pxM, CW - 12.7 * pxM].forEach((x) => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, CH); g.stroke(); });
      this.tinta = []; if (this.tex) this.tex.needsUpdate = true;
    }
    /** coordenadas no papel (mm) do ponto de tinta (x passos, y passos) */
    papelMM(sx, sy) { return [((X0 + sx * STEP) + LARG_PAPEL / 2) * 1000, sy * STEP * 1000]; }
    tingir(xa, ya, xb, yb) {
      /* canvas do papel: tinta na posição do papel (v = posição ao longo do papel, que corre) */
      const pxM = CW / (LARG_PAPEL * 1000), pyM = CH / (PAPEL_L * 1000);
      const v = (mm) => { const vv = (this.sPena * 1000 + mm) % (PAPEL_L * 1000); return CH - ((vv + PAPEL_L * 1000) % (PAPEL_L * 1000)) * pyM; };
      const g = this.g2; g.strokeStyle = 'rgba(28,36,92,0.88)'; g.lineWidth = 1.2; g.lineCap = 'round';
      const [ax, ay] = this.papelMM(xa, ya), [bx, by] = this.papelMM(xb, yb);
      g.beginPath(); g.moveTo(ax * pxM, v(ay)); g.lineTo(bx * pxM, v(by)); g.stroke();
      this.tinta.push([ax, ay, bx, by, this.t]); if (this.tinta.length > 60000) this.tinta.splice(0, 20000);
      this._sujo = true;
    }
    /** executa um comando da fila */
    executar(cmd, tAudio) {
      const S = AG().Som;
      if (cmd.desce) { this.pena = true; if (this.som && this.ouvir) S.clique(0.3, 1800); return; }
      if (cmd.sobe) { this.pena = false; if (this.som && this.ouvir) S.clique(0.15, 3200); return; }
      const d = AG().MOV[cmd.m], xa = this.sx, ya = this.sy; this.sx += d[0]; this.sy += d[1]; this.ultimo = cmd;
      if (this.pena) this.tingir(xa, ya, this.sx, this.sy);
      if (this.som && this.ouvir && tAudio != null && this.vel <= 700) S.passo(tAudio, d[0] && d[1] ? 1000 : d[0] ? 1250 : 820, 0.03);
    }
    iniciarDesenho(tracos) { this.fila = filaDe(tracos, this.sx, this.sy); this.rodando = true; this.total = this.fila.length; }
    tick(dt, ouvir) {
      this.t += dt; this.ouvir = !!ouvir; const S = AG().Som;
      if (this.rodando && this.fila.length) {
        if (this.vel >= 1e6) { let n = 0; while (this.fila.length && n++ < 200000) this.executar(this.fila.shift(), null); }
        else {
          this.acc += dt * this.vel; const n = Math.min(this.fila.length, Math.floor(this.acc)); this.acc -= n;
          const ctx = this.som && this.ouvir ? S.pronto() : null, t0 = ctx ? ctx.currentTime + 0.02 : null;
          for (let i = 0; i < n; i++) { const cmd = this.fila.shift(); this.executar(cmd, t0 != null ? t0 + i / this.vel : null); if (cmd.desce || cmd.sobe) { this.acc = Math.min(this.acc, 0); break; } }
          if (this.som && this.ouvir && this.vel > 700) S.zumbido(true, 120 + this.vel * 0.12); else S.zumbido(false);
        }
        if (!this.fila.length) { this.rodando = false; S.zumbido(false); if (this.aoTerminar) try { this.aoTerminar(); } catch (e) { /* ignora */ } }
      } else if (this._zOn) S.zumbido(false);
      this._zOn = this.rodando && this.vel > 700;
      this.atualizar(dt);
    }
    /** pose das peças pelos passos (fórmulas do cabeçalho) */
    atualizar(dt) {
      const P = this.P, papel = -this.sy * STEP;
      if (P.carrinho) P.carrinho.position.x = X0 + this.sx * STEP;
      if (P.tambor) P.tambor.rotation.x = papel / RT;
      if (P.pinhao) P.pinhao.rotation.x = -papel / RT * (R_COROA / R_PINHAO);
      if (P.poliaD) P.poliaD.rotation.z = -(this.sx * STEP) / R_POLIA; if (P.poliaE) P.poliaE.rotation.z = -(this.sx * STEP) / R_POLIA;
      if (P.roloSup) P.roloSup.rotation.x = papel / PERIODO_ROLO.sup[2]; if (P.roloTom) P.roloTom.rotation.x = papel / PERIODO_ROLO.tom[2];
      if (this.texC) this.texC.offset.x = (this.sx * STEP) / 0.58 * 12;
      /* solenoide: pena levantada 2 mm (sobe rápido, desce com a mola) */
      const alvo = this.pena ? 0 : 1; this.penaZ += (alvo - this.penaZ) * Math.min(1, (dt || 0.016) * (this.pena ? 40 : 60));
      if (P.caneta) P.caneta.position.y = this.y0Pena + 0.002 * this.penaZ;
      /* papel correndo */
      this.tex.offset.y = -papel / PAPEL_L; if (this._sujo) { this.tex.needsUpdate = true; this._sujo = false; this._lupaSuja = true; }
      if (this.lupa.visible) { this.lupa.position.x = X0 + this.sx * STEP; this.desenharLupa(); }
    }
    /** a lupa: 16 × 16 mm em volta da ponta, com as fibras presas ao papel (correm junto) e a tinta com borda irregular e brilho de tinta fresca */
    desenharLupa() {
      const g = this.gL, N = 768, k = N / 16, [px, py] = this.papelMM(this.sx, this.sy);
      g.setTransform(1, 0, 0, 1, 0, 0);
      const pat = this._pat || (this._pat = g.createPattern(tileFibras(), 'repeat'));
      const ox = ((N / 2 - px * k) % 256 + 256) % 256 - 256, oy = ((N / 2 - py * k) % 256 + 256) % 256 - 256;   /* o padrão das fibras fica preso ao papel */
      g.save(); g.translate(ox, oy); g.fillStyle = pat; g.fillRect(-ox, -oy, N, N); g.restore();
      /* coordenadas: centro = ponta da caneta; o y do papel cresce para a frente (para baixo na lupa) */
      const X = (mm) => N / 2 + (mm - px) * k, Y = (mm) => N / 2 + (mm - py) * k;
      g.lineCap = 'round'; g.lineJoin = 'round';
      const perto = this.tinta.filter((s) => Math.abs(s[0] - px) < 10 && Math.abs(s[1] - py) < 10);
      g.strokeStyle = 'rgba(30,40,110,0.22)'; g.lineWidth = 0.55 * k; perto.forEach((s) => { g.beginPath(); g.moveTo(X(s[0]), Y(s[1])); g.lineTo(X(s[2]), Y(s[3])); g.stroke(); });   /* a tinta que se espalha nas fibras */
      g.strokeStyle = 'rgba(22,30,88,0.92)'; g.lineWidth = 0.36 * k; perto.forEach((s) => { g.beginPath(); g.moveTo(X(s[0]), Y(s[1])); g.lineTo(X(s[2]), Y(s[3])); g.stroke(); });
      g.globalCompositeOperation = 'multiply'; g.save(); g.translate(ox, oy); g.globalAlpha = 0.55; g.fillStyle = pat; g.fillRect(-ox, -oy, N, N); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';   /* porosidade por cima da tinta */
      perto.filter((s) => this.t - s[4] < 1.5).forEach((s) => { const f = 1 - (this.t - s[4]) / 1.5; g.strokeStyle = 'rgba(130,150,255,' + (0.35 * f).toFixed(3) + ')'; g.lineWidth = 0.14 * k; g.beginPath(); g.moveTo(X(s[0]), Y(s[1])); g.lineTo(X(s[2]), Y(s[3])); g.stroke(); });   /* brilho da tinta fresca */
      /* grade da malha de passos (0,254 mm) bem fraca, para ver os passos */
      if (this.gradeLupa) { g.strokeStyle = 'rgba(220,60,60,.22)'; g.lineWidth = 1; const pmm = STEP * 1000 * k; const x0 = (N / 2) % pmm, y0 = (N / 2) % pmm; for (let x = x0; x < N; x += pmm) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, N); g.stroke(); } for (let y = y0; y < N; y += pmm) { g.beginPath(); g.moveTo(0, y); g.lineTo(N, y); g.stroke(); } }
      /* sombra da ponta */
      const gr = g.createRadialGradient(N / 2, N / 2 + 6, 2, N / 2, N / 2 + 6, 30 + 40 * this.penaZ); gr.addColorStop(0, 'rgba(0,0,0,' + (0.35 - 0.2 * this.penaZ).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
      this.texL.needsUpdate = true;
    }
    dispose() { AG().Som.zumbido(false); this.tex.dispose(); this.texL.dispose(); if (this.texC) this.texC.dispose(); this.mats.forEach((m) => m.dispose()); this.geos.forEach((g) => g.dispose()); }
  }
  function depois(g, c) {
    const obj = c.obj; if (!obj || !c.T) return;
    const ant = RTS.get(obj.id); if (ant) try { ant.dispose(); } catch (e) { /* ignora */ }
    const rt = new PlotterRT(g, c); RTS.set(obj.id, rt);
    if (obj.plotterLigada) rt.iniciarDesenho(programa(obj.plotterPrograma || 'bresenham'));
    rt.aoTerminar = () => { if (obj.plotterRepetir) setTimeout(() => { rt.novaFolha(); rt.iniciarDesenho(programa(obj.plotterPrograma || 'bresenham')); }, 2500); };
  }
  (function laco() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(laco, 600); return; } if (E._plotter321) return; E._plotter321 = true;
    E.porQuadro.push((dt, view) => { const cam = view && view._engine && view._engine.camera3; RTS.forEach((rt, id) => { try { if (rt.estudo321) return; let n = rt.g, ok = false; while (n) { if (n.type === 'Scene') { ok = true; break; } n = n.parent; } if (!ok) { rt.dispose(); RTS.delete(id); return; } let ouvir = false; if (cam) { const p = rt.g.getWorldPosition(new rt.T.Vector3()); ouvir = p.distanceTo(cam.position) < 5; } rt.tick(Math.min(0.1, dt || 0.016), ouvir); } catch (e) { /* ignora */ } }); });
  })();
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 600); return; } if (I._plotter321) return; I._plotter321 = true;
    I.registrar({ id: 'plotter321', prioridade: 26, alvo(m) { const o = m.obj; if (!o || o.tipo !== 'plotter-calcomp565' || m.dist > 3) return null; const rt = RTS.get(o.id); if (!rt) return null;
      return { rotulo: rt.rodando ? 'pausar a plotter' : (rt.fila.length ? 'continuar o desenho' : 'desenhar (' + (o.plotterPrograma || 'bresenham') + ')'), executar: () => { AG().Som.pronto(); if (rt.rodando) rt.rodando = false; else if (rt.fila.length) rt.rodando = true; else rt.iniciarDesenho(programa(o.plotterPrograma || 'bresenham')); } }; } });
  })();

  const PROGRAMAS = [['bresenham', 'Bresenham: raios nos 8 octantes'], ['bezier', 'Curvas de Bézier (De Casteljau)'], ['espiral', 'Espiral'], ['senoide', 'Senoides'], ['casa', 'Casa (desenho de teste)']];
  CC.reg('plotter-calcomp565', { rotulo: 'Plotter de tambor Calcomp 565 (1959) — Bresenham, Bézier, passos de 0,254 mm', icone: '🖊️', cat: 'eletronica',
    modelos: { mesa: { rotulo: 'Calcomp 565 (IBM 1627 mod. 1): tambor dentado, carrinho da caneta, papel de 12"', w: 0.78, d: 0.46, h: 0.42, build: (P, c) => construir(P, c), depois: (g, c) => depois(g, c) } },
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">🖊️ Plotter Calcomp 565</div>'
      + '<label class="map-panel-field"><span>Desenho</span><select id="pl-prog">' + PROGRAMAS.map(([k, t]) => '<option value="' + k + '"' + ((obj.plotterPrograma || 'bresenham') === k ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field"><span>Velocidade (passos/s)</span><select id="pl-vel">' + [[25, '25 (devagar)'], [300, '300 (real, IBM 1627)'], [1000, '1 000'], [5000, '5 000'], [1e6, 'instantâneo']].map(([v, t]) => '<option value="' + v + '"' + ((+obj.plotterVel || 300) === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn primary sm" id="pl-ir">▶ Desenhar</button><button type="button" class="btn secondary sm" id="pl-pausa">⏸</button><button type="button" class="btn secondary sm" id="pl-folha">📄 Nova folha</button></div>'
      + '<label style="display:flex;gap:6px;align-items:center;margin-top:4px"><input type="checkbox" id="pl-som"' + (obj.plotterSom !== false ? ' checked' : '') + '> sons dos motores e do solenoide</label>'
      + '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="pl-rep"' + (obj.plotterRepetir ? ' checked' : '') + '> repetir (nova folha ao terminar)</label>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">No 3D: E na plotter desenha/pausa. O carrinho (X), o tambor (Y), as polias, o pinhão, a coroa, os rolos e a caneta (solenoide) se movem passo a passo, pelo algoritmo de Bresenham.</div>'
      + '<button type="button" class="btn secondary sm" id="pl-estudo" style="margin-top:6px">🔬 Modo estudo (Bresenham, Bézier, ponta da caneta)</button></div>',
    wireExtra: (panel, obj, ctx, salvar) => {
      const q = (s) => panel.querySelector(s), rt = () => RTS.get(obj.id);
      if (q('#pl-prog')) q('#pl-prog').onchange = (e) => { obj.plotterPrograma = e.target.value; salvar({ plotterPrograma: e.target.value }); };
      if (q('#pl-vel')) q('#pl-vel').onchange = (e) => { const v = +e.target.value; obj.plotterVel = v; const r = rt(); if (r) r.vel = v; salvar({ plotterVel: v }); };
      if (q('#pl-ir')) q('#pl-ir').onclick = () => { AG().Som.pronto(); const r = rt(); if (r) { if (r.fila.length && !r.rodando) r.rodando = true; else r.iniciarDesenho(programa(obj.plotterPrograma || 'bresenham')); } };
      if (q('#pl-pausa')) q('#pl-pausa').onclick = () => { const r = rt(); if (r) r.rodando = false; };
      if (q('#pl-folha')) q('#pl-folha').onclick = () => { const r = rt(); if (r) { r.fila = []; r.rodando = false; r.novaFolha(); } };
      if (q('#pl-som')) q('#pl-som').onchange = (e) => { const r = rt(); if (r) r.som = e.target.checked; salvar({ plotterSom: e.target.checked }); };
      if (q('#pl-rep')) q('#pl-rep').onchange = (e) => { obj.plotterRepetir = e.target.checked; salvar({ plotterRepetir: e.target.checked }); };
      if (q('#pl-estudo')) q('#pl-estudo').onclick = () => window.EstudoAlgoritmos321 && EstudoAlgoritmos321.abrir({ aba: 'plotter3d', origem: 'plotter' });
    },
  });
  window.Plotter321 = { RTS, programa, filaDe, PROGRAMAS, STEP, RT, YD, ZD, X0, R_POLIA, R_COROA, R_PINHAO, AREA, LARG_PAPEL,
    /** RUN PLOTTER do IBM PC: manda vetores para a plotter mais próxima na cena (ou a primeira) */
    enviar(tracos, perto) { let alvo = null, dm = Infinity; RTS.forEach((rt) => { if (rt.estudo321 && !perto) return; const d = perto ? rt.g.getWorldPosition(new rt.T.Vector3()).distanceTo(perto) : 0; if (d < dm) { dm = d; alvo = rt; } }); if (!alvo) return false; alvo.iniciarDesenho(tracos); return true; } };
})();
