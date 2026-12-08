/* =====================================================================================================================
 * js/objetos/od-mobiliario-real3.js — [228ª] MOBILIÁRIO REAL — 3º LOTE (medidas do usuário + fotos nas pastas da Área de Trabalho).
 *
 *   Mesa 16 ("mesa 1")  tampo 150 × 100 × 2,5 cm, um lado reto e o outro em meia-circunferência de Ø 100; topo a 75 cm. Perna de chapa preta
 *                       com relevos 3,5 + 10 + 3,5 cm; pé 3 × 4,5 cm com pezinhos de 1 cm e 0,5 cm entre o pezinho e o pé.
 *   Mesa 17 ("mesa 2", balcão) tampo 201 × 37 × 2,5 cm a 85 cm; rodapé de madeira de 7,4 cm na frente e nas laterais; vão de 15 cm sob o tampo
 *                       e balcão de 1,5 cm; 3 portas de correr 67,3 × 56,5 cm com anel metálico (sem maçaneta); prateleira interna de 1,5 cm a
 *                       14,7 cm da parte de baixo.
 *   Mesa 18 ("mesa 3")  tampo 70 × 64,2 × 1,5 cm a 80,5 cm; saia de 12,5 cm rente ao tampo; pernas que afinam até 4,5 × 4,5 cm embaixo.
 *   Mesa 19 ("mesa 4")  tampo em L de 2,5 cm a 73,5 cm; ponta esquerda reta de 60 cm, ponta direita em meia-circunferência de Ø 80 cm;
 *                       pernas e pés de metal pintado de preto (pé painel), painéis frontais de madeira.
 *   Cadeira giratória azul (foto da mesa 1) e cadeira de auditório azul ("cadeira 2"): variações do objeto Cadeira.
 *   Púlpito (novo tipo): plano e inclinado.   Cortina (novo tipo): blackout com pregas e persiana vertical.
 * ESTIMADO pelas fotos (o resto é medida do usuário): comprimento do pé da Mesa 16 (80 cm) e a viga sob o tampo; espessura das laterais do
 * balcão (1,5 cm) e os trilhos; seção de cima das pernas da Mesa 18 (5,8 cm); medidas gerais da Mesa 19 (160 × 140 cm, raio do canto
 * interno 15 cm) e a forma dos pés; cadeiras (assento, encosto, base — com base em especificações de cadeiras de escritório e de auditório);
 * púlpitos (55 × 45 cm; 100 e 95–112 cm de altura); cortina (pregas a cada ~12 cm).
 * Convenções do ObjDet: frente = +z local (quem usa), base em y = 0, x = largura, z = profundidade; esticando, as peças acompanham.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, REG = OD.REG;
  function mk(P, c, w0, h0, d0) {
    const sx = c.W / w0, sy = c.H / h0, sz = c.D / d0;
    const box = (x0, x1, y0, y1, z0, z1, mat, o) => { const w = Math.abs(x1 - x0) * sx, h = Math.abs(y1 - y0) * sy, d = Math.abs(z1 - z0) * sz; if (!(w > 1e-4 && h > 1e-4 && d > 1e-4)) return; P.caixa(w, h, d, (x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, o); };
    const boxC = (cx, cy, cz, w, h, d, mat, o) => box(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, cz - d / 2, cz + d / 2, mat, o);
    const cilV = (cx, y0, y1, cz, r, mat, o) => P.cil(r * Math.min(sx, sz), r * Math.min(sx, sz), (y1 - y0) * sy, cx * sx, (y0 + y1) / 2 * sy, cz * sz, mat, o);
    /** Tampo: forma no plano (x, z) extrudada em y (topo em yTop, espessura e). pts = [[x, z]...] ou shape pronta. */
    const tampo = (shape, yTop, e, mat, o) => P.extrudar(shape, e * sy, 0, (yTop - e / 2) * sy, 0, mat, Object.assign({ rx: -Math.PI / 2, curva: 24 }, o || {}));
    const forma = (fn) => { const s = new c.T.Shape(); fn(s, (x, z) => [x * sx, -z * sz]); return s; };
    return { box, boxC, cilV, tampo, forma, sx, sy, sz };
  }
  const MAD_CLARA = 0xd4a46a, MAD_CEREJA = 0xc9803c, MAD_ESCURA = 0x5b3519, BEGE = 0xcdb894, AZUL = 0x1f45b8;

  // ═══════════════════════════════ MESA 16 ("mesa 1") ═══════════════════════════════
  const M16 = { w: 1.5, d: 1.0, h: 0.75 };
  function mesa16(P, c) {
    const { K, cor } = c, M = mk(P, c, M16.w, M16.h, M16.d), mad = K.madeira(cor || MAD_CLARA), preto = K.pintado(0x1a1b1d), borr = K.borracha(0x111111);
    /* tampo: retângulo de x = −0,75 a +0,25 e meia-circunferência de raio 0,5 centrada em x = +0,25 */
    const sh = M.forma((s, p) => { s.moveTo(...p(-0.75, -0.5)); s.lineTo(...p(0.25, -0.5)); const N = 24; for (let i = 1; i <= N; i++) { const a = -Math.PI / 2 + Math.PI * i / N; s.lineTo(...p(0.25 + 0.5 * Math.cos(a), 0.5 * Math.sin(a))); } s.lineTo(...p(-0.75, 0.5)); s.closePath(); });
    M.tampo(sh, 0.75, 0.025, mad, { tinta: true });
    /* viga preta sob o tampo (ao longo do comprimento) e coluna de chapa com relevos 3,5 + 10 + 3,5 cm */
    const xc = -0.05, yTopo = 0.725;
    M.box(xc - 0.32, xc + 0.32, yTopo - 0.04, yTopo, -0.03, 0.03, preto);
    const yPe = 0.015 + 0.045, d = 0.07;
    M.box(xc - 0.085, xc - 0.05, yPe, yTopo - 0.04, -d / 2, d / 2, preto);            /* relevo esquerdo 3,5 cm */
    M.box(xc + 0.05, xc + 0.085, yPe, yTopo - 0.04, -d / 2, d / 2, preto);            /* relevo direito 3,5 cm */
    M.box(xc - 0.05, xc + 0.05, yPe, yTopo - 0.04, -d / 2 + 0.012, d / 2 - 0.012, preto);   /* canal do meio 10 cm (rebaixado) */
    [0.18, 0.32, 0.46].forEach((y) => M.box(xc - 0.04, xc + 0.04, y, y + 0.05, d / 2 - 0.0125, d / 2 - 0.011, K.plastico(0x0c0c0d)));   /* rasgos do canal */
    /* pé: 80 cm × 3 (largura) × 4,5 (altura) cm, apoiado em 2 pezinhos de 1 cm com 0,5 cm de haste */
    M.box(xc - 0.40, xc + 0.40, 0.015, 0.06, -0.015, 0.015, preto);
    [-1, 1].forEach((s) => { const x = xc + s * 0.36; M.cilV(x, 0.01, 0.015, 0, 0.006, K.metal(0x8a8f96)); M.cilV(x, 0, 0.01, 0, 0.018, borr); });
  }

  // ═══════════════════════════════ MESA 17 ("mesa 2", balcão com portas de correr) ═══════════════════════════════
  const M17 = { w: 2.01, d: 0.37, h: 0.85 };
  function mesa17(P, c) {
    const { K, cor } = c, M = mk(P, c, M17.w, M17.h, M17.d), mad = K.madeira(cor || MAD_CEREJA), madI = K.madeira(0xb47335, 'mdf'), cromo = K.cromo();
    const W2 = M17.w / 2, D2 = M17.d / 2, e = 0.015, xi0 = -W2 + e, xi1 = W2 - e;
    M.box(-W2, W2, 0.825, 0.85, -D2, D2, mad, { tinta: true });                                  /* tampo 2,5 cm */
    [-1, 1].forEach((s) => M.box(s > 0 ? W2 - e : -W2, s > 0 ? W2 : -W2 + e, 0, 0.825, -D2, D2, mad, { tinta: true }));   /* laterais */
    M.box(xi0, xi1, 0, 0.074, D2 - e, D2, mad, { tinta: true });                                   /* rodapé de 7,4 cm na frente */
    M.box(xi0, xi1, 0.074, 0.089, -D2 + 0.006, D2, mad, { tinta: true });                          /* fundo do armário */
    M.box(xi0, xi1, 0.66, 0.675, -D2 + 0.006, D2, mad, { tinta: true });                           /* balcão de 1,5 cm, 15 cm abaixo do tampo */
    M.box(xi0, xi1, 0.089 + 0.147, 0.089 + 0.147 + e, -D2 + 0.006, D2 - 0.05, madI);               /* prateleira interna a 14,7 cm */
    M.box(xi0, xi1, 0.074, 0.825, -D2, -D2 + 0.006, madI);                                         /* costas */
    /* trilhos de cima e de baixo (2 canais) */
    [0.089, 0.66].forEach((y) => [D2 - 0.022, D2 - 0.042].forEach((z) => M.box(xi0, xi1, y + (y < 0.3 ? 0 : -0.004), y + (y < 0.3 ? 0.004 : 0), z - 0.009, z + 0.009, K.metal(0x9aa0a6))));
    /* 3 portas de correr 67,3 × 56,5 cm (esquerda e direita no trilho de trás, a do meio na frente), cada uma com o anel metálico */
    const wp = 0.673, hp = 0.565, y0 = 0.092;
    [['porta:esq', -W2 + e + wp / 2, D2 - 0.042, +0.60, 1], ['porta:meio', 0, D2 - 0.022, -0.60, -1], ['porta:dir', W2 - e - wp / 2, D2 - 0.042, -0.60, -1]].forEach(([chave, x, z, curso, ladoAnel]) => {
      P.sub(x * M.sx, 0, z * M.sz, { movel: { chave, tipo: 'gaveta', curso: [curso * M.sx, 0, 0] } }, (Q) => {
        const N = mk(Q, c, M17.w, M17.h, M17.d);
        N.box(-wp / 2, wp / 2, y0, y0 + hp, -0.0075, 0.0075, mad, { tinta: true });
        const xa = ladoAnel * (wp / 2 - 0.06), ya = y0 + hp / 2;
        Q.add(new c.T.TorusGeometry(0.017 * M.sx, 0.0035 * M.sx, 8, 20), cromo, xa * M.sx, ya * M.sy, 0.0085 * M.sz, {});
        N.boxC(xa, ya, 0.004, 0.026, 0.026, 0.002, K.plastico(0x1b1b1c));                            /* fundo do anel (embutido) */
      });
    });
  }

  // ═══════════════════════════════ MESA 18 ("mesa 3", pernas que afinam) ═══════════════════════════════
  const M18 = { w: 0.70, d: 0.642, h: 0.805 };
  function mesa18(P, c) {
    const { K, cor } = c, M = mk(P, c, M18.w, M18.h, M18.d), mad = K.madeira(cor || MAD_ESCURA);
    const W2 = M18.w / 2, D2 = M18.d / 2;
    M.box(-W2, W2, 0.79, 0.805, -D2, D2, mad, { tinta: true });                                   /* tampo 1,5 cm */
    const ins = 0.02, ys0 = 0.79 - 0.125;
    M.box(-W2 + ins, W2 - ins, ys0, 0.79, D2 - ins - 0.02, D2 - ins, mad); M.box(-W2 + ins, W2 - ins, ys0, 0.79, -D2 + ins, -D2 + ins + 0.02, mad);   /* saia 12,5 cm */
    M.box(-W2 + ins, -W2 + ins + 0.02, ys0, 0.79, -D2 + ins, D2 - ins, mad); M.box(W2 - ins - 0.02, W2 - ins, ys0, 0.79, -D2 + ins, D2 - ins, mad);
    /* pernas: tronco de pirâmide de seção quadrada (5,8 cm em cima → 4,5 cm embaixo) */
    const topo = 0.058, base = 0.045, h = 0.79;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const x = sx * (W2 - ins - topo / 2), z = sz * (D2 - ins - topo / 2);
      P.cil(topo / Math.SQRT2 * Math.min(M.sx, M.sz), base / Math.SQRT2 * Math.min(M.sx, M.sz), h * M.sy, x * M.sx, h / 2 * M.sy, z * M.sz, mad, { seg: 4, ry: Math.PI / 4 });
    });
    /* gaveta rasa na saia da frente (puxador pequeno) */
    M.box(-0.17, 0.17, ys0 + 0.025, 0.79 - 0.02, D2 - ins, D2 - ins + 0.004, mad);
    M.boxC(0, ys0 + 0.065, D2 - ins + 0.012, 0.03, 0.012, 0.016, K.metal(0xb8a06a));
  }

  // ═══════════════════════════════ MESA 19 ("mesa 4", em L, pé painel preto) ═══════════════════════════════
  const M19 = { w: 1.60, d: 1.40, h: 0.735 };
  function mesa19(P, c) {
    const { K, cor } = c, M = mk(P, c, M19.w, M19.h, M19.d), mad = K.madeira(cor || BEGE), madP = K.madeira(0xb59c76), preto = K.pintado(0x161718), borr = K.borracha(0x111111);
    const W2 = M19.w / 2, D2 = M19.d / 2, prof = 0.60, larg = 0.80, R = larg / 2, rc = 0.15;
    const xr0 = W2 - larg, zc = D2 - R, zb = -D2 + prof;   /* braço da direita: x de xr0 a W2; semicírculo centrado em (xr0 + R, zc) */
    const sh = M.forma((s, p) => {
      s.moveTo(...p(-W2, -D2)); s.lineTo(...p(W2, -D2)); s.lineTo(...p(W2, zc));
      const N = 24; for (let i = 1; i <= N; i++) { const a = Math.PI * i / N; s.lineTo(...p(xr0 + R + R * Math.cos(a), zc + R * Math.sin(a))); }
      s.lineTo(...p(xr0, zb + rc)); for (let i = 1; i <= 8; i++) { const a = -(Math.PI / 2) * (i / 8); s.lineTo(...p(xr0 - rc + rc * Math.cos(a), zb + rc + rc * Math.sin(a))); }   /* canto interno arredondado */
      s.lineTo(...p(-W2, zb)); s.closePath();
    });
    M.tampo(sh, 0.735, 0.025, mad, { tinta: true });
    /* painéis frontais de madeira (costas do braço principal e lateral externa do braço da direita) */
    M.box(-W2 + 0.04, W2 - 0.04, 0.36, 0.71, -D2 + 0.03, -D2 + 0.048, madP);
    M.box(W2 - 0.048, W2 - 0.03, 0.36, 0.71, -D2 + 0.04, zc, madP);
    /* pés de metal preto: quadro na ponta esquerda (ao longo da profundidade), coluna no canto de fora e quadro sob o semicírculo */
    const quadro = (eixo, x, z, comp) => {
      const tub = 0.05, esp = 0.03, yt = 0.71;
      if (eixo === 'z') {
        [-1, 1].forEach((s) => M.box(x - esp / 2, x + esp / 2, 0.035, yt, z + s * (comp / 2 - 0.06) - tub / 2, z + s * (comp / 2 - 0.06) + tub / 2, preto));
        M.box(x - esp / 2, x + esp / 2, 0.012, 0.045, z - comp / 2, z + comp / 2, preto); M.box(x - 0.02, x + 0.02, yt - 0.03, yt, z - comp / 2 + 0.03, z + comp / 2 - 0.03, preto);
        [-1, 1].forEach((s) => M.cilV(x, 0, 0.012, z + s * (comp / 2 - 0.03), 0.016, borr));
      } else {
        [-1, 1].forEach((s) => M.box(x + s * (comp / 2 - 0.06) - tub / 2, x + s * (comp / 2 - 0.06) + tub / 2, 0.035, yt, z - esp / 2, z + esp / 2, preto));
        M.box(x - comp / 2, x + comp / 2, 0.012, 0.045, z - esp / 2, z + esp / 2, preto); M.box(x - comp / 2 + 0.03, x + comp / 2 - 0.03, yt - 0.03, yt, z - 0.02, z + 0.02, preto);
        [-1, 1].forEach((s) => M.cilV(x + s * (comp / 2 - 0.03), 0, 0.012, z, 0.016, borr));
      }
    };
    quadro('z', -W2 + 0.06, -D2 + prof / 2, prof - 0.04);
    quadro('x', xr0 + R, zc, larg - 0.08);
    M.box(W2 - 0.11, W2 - 0.05, 0.012, 0.71, -D2 + 0.05, -D2 + 0.11, preto);   /* coluna do canto de fora */
  }

  // ═══════════════════════════════ [278ª] auxiliares das cadeiras azuis: superfície curva e barra chata dobrada ═══════════════════════════════
  /* [278ª] "Eles não são retos na superfície": almofada com superfície CURVA (malha própria, não caixa). Contorno de retângulo de cantos
   * arredondados no plano (a, b) — meia-largura ha, meia-altura hb, raio R —, espessura em h: de h0 (embaixo) a h1 (em cima, na borda), borda de
   * cima arredondada (raio r), a de baixo (rb), e a "barriga" (crown) que sobe no meio da face de cima. map(a, b, h) → [x, y, z] em metros do
   * mundo: quem chama aplica afunilamento, encurvamento (encosto côncavo), inclinação e escala. */
  function almofada(P, c, mat, o, opc) {
    const T = c.T, ha = o.ha, hb = o.hb, R = Math.min(o.R, ha - 1e-3, hb - 1e-3), h0 = o.h0, h1 = o.h1, r = o.r, rb = o.rb || 0.004, crown = o.crown || 0, map = o.map;
    const O = [], cs = [[ha - R, hb - R, 0], [-(ha - R), hb - R, 0.5], [-(ha - R), -(hb - R), 1], [ha - R, -(hb - R), 1.5]];
    cs.forEach(([ca, cb, a0], i) => {
      for (let k = 0; k <= 8; k++) { const t = (a0 + k / 16) * Math.PI; O.push([ca + Math.cos(t) * R, cb + Math.sin(t) * R]); }
      const nx = cs[(i + 1) % 4], t1 = nx[2] * Math.PI, p0 = O[O.length - 1], p1 = [nx[0] + Math.cos(t1) * R, nx[1] + Math.sin(t1) * R];
      const n = Math.max(2, Math.round(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.035));
      for (let k = 1; k < n; k++) O.push([p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n]);
    });
    const rows = [];
    for (let j = 0; j <= 8; j++) { const s = j / 8; rows.push((p, L) => { const f = s * (1 - r / L); return [p[0] * f, p[1] * f, h1 + crown * (1 - s * s)]; }); }
    for (let j = 1; j <= 6; j++) { const f = j / 6 * Math.PI / 2; rows.push((p, L) => { const q = 1 - (r - r * Math.sin(f)) / L; return [p[0] * q, p[1] * q, h1 - r + r * Math.cos(f)]; }); }
    if (h1 - r > h0 + rb + 1e-4) rows.push((p) => [p[0], p[1], h0 + rb]);
    for (let j = 1; j <= 3; j++) { const f = j / 3 * Math.PI / 2; rows.push((p, L) => { const q = 1 - (rb - rb * Math.cos(f)) / L; return [p[0] * q, p[1] * q, h0 + rb - rb * Math.sin(f)]; }); }
    for (let j = 1; j <= 2; j++) { const s = 1 - j / 2; rows.push((p, L) => { const f = s * (1 - rb / L); return [p[0] * f, p[1] * f, h0]; }); }
    const N = O.length, Mr = rows.length, pos = new Float32Array(N * Mr * 3), uv = new Float32Array(N * Mr * 2), idx = [];
    for (let j = 0; j < Mr; j++) for (let i = 0; i < N; i++) {
      const p = O[i], L = Math.max(1e-4, Math.hypot(p[0], p[1])), [a, b, h] = rows[j](p, L), v = map(a, b, h), k = j * N + i;
      pos[k * 3] = v[0]; pos[k * 3 + 1] = v[1]; pos[k * 3 + 2] = v[2]; uv[k * 2] = i / N; uv[k * 2 + 1] = j / (Mr - 1);
    }
    for (let j = 0; j + 1 < Mr; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c2 = (j + 1) * N + (i + 1) % N, d = (j + 1) * N + i; idx.push(a, d, b, b, d, c2); }
    /* orientação: a normal da face de cima tem de apontar para "fora" (h crescente) */
    const P3 = (k) => new T.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]), a = P3(N), d = P3(2 * N), b = P3(N + 1);
    const nrm = d.clone().sub(a).cross(b.clone().sub(a)), up = new T.Vector3(...map(0, 0, h1 + 0.01)).sub(new T.Vector3(...map(0, 0, h1)));
    if (nrm.dot(up) < 0) for (let t = 0; t < idx.length; t += 3) { const x = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = x; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return P.add(g, mat, 0, 0, 0, opc);
  }
  /** [278ª] barra chata (aço) ao longo de uma poligonal num plano vertical: 'xy' (z constante; larg medida em z) ou 'yz' (x constante; larg em x).
   *  pts já em metros do mundo; esp = espessura no próprio plano. Cada trecho é uma caixa girada (as emendas se sobrepõem um pouco). */
  function barra(P, pts, plano, larg, esp, mat) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0, z0] = pts[i], [x1, y1, z1] = pts[i + 1], xm = (x0 + x1) / 2, ym = (y0 + y1) / 2, zm = (z0 + z1) / 2;
      if (plano === 'xy') { const L = Math.hypot(x1 - x0, y1 - y0); P.caixa(L + esp * 0.5, esp, larg, xm, ym, zm, mat, { rz: Math.atan2(y1 - y0, x1 - x0) }); }
      else { const L = Math.hypot(y1 - y0, z1 - z0); P.caixa(larg, esp, L + esp * 0.5, xm, ym, zm, mat, { rx: Math.atan2(-(y1 - y0), z1 - z0) }); }
    }
  }
  /** curva de Bézier quadrática (p0 → p2, controle p1) em n trechos — para as dobras "em curva" das barras */
  const bezier2 = (p0, p1, p2, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u; return p0.map((v, k) => a * v + b * p1[k] + d * p2[k]); });

  // ═══════════════════════════════ CADEIRA GIRATÓRIA AZUL (foto da mesa 1) ═══════════════════════════════
  /* courvin azul, espaldar médio, braços fixos em arco ("braço corsa") pretos, base de 5 pontas de nylon com rodízios de 50 mm, pistão a gás.
   * [277ª] refeita pelas fotos novas (atrás, embaixo, embaixo do assento, de cima, de lado):
   *   • assento: espuma em courvin azul sobre COMPENSADO aparente por baixo, com perfil de borda preto (PVC) em volta;
   *   • encosto: frente azul estofada, borda preta e capa de TECIDO PRETO atrás (com etiqueta), levemente inclinado para trás;
   *   • mecanismo preto sob o assento (chapa com parafusos, corpo, manípulo estriado de tensão na frente e alavanca de altura);
   *   • pistão preto com capa telescópica em degraus; estrela de nylon preto com pontas que descem para fora e nervura em cima; rodízios duplos.
   * [278ª] pelo retorno do usuário:
   *   • encosto MAIS LONGO (50 cm) e mais PRÓXIMO do assento (~4,5 cm acima dele), cantos bem arredondados e a parte de cima um pouco MAIS ESTREITA
   *     que a de baixo (afunila 12 %); frente CÔNCAVA (encurvado para dentro: as laterais avançam 3 cm) — malha curva, não caixa;
   *   • assento com "barriga" (face de cima abaulada, ~1,6 cm no meio) — malha curva;
   *   • braço: peça ÚNICA de tubo — "círculo achatado": em cima e embaixo menos arredondado, atrás inclinado, na frente uma barriga; 2 ENCAIXES
   *     embaixo do laço onde entram as 2 hastes de aço chato que vêm de baixo do assento (aparafusadas no compensado) e dobram para baixo até eles;
   *   • a haste de aço que une o encosto ao assento por baixo forma o "L" com uma DOBRA EM CURVA (raio ~8 cm), sem quina; fole curto acima da dobra. */
  const CGA = { w: 0.64, d: 0.64, h: 1.03 };
  function cadeiraGiratoriaAzul(P, c) {
    const { K, cor, T } = c, M = mk(P, c, CGA.w, CGA.h, CGA.d), azul = K.plastico(cor || AZUL, 0.32), preto = K.plastico(0x111214, 0.5), nylon = K.plastico(0x18191b, 0.62);
    const metal = K.pintado(0x1c1d20), zinco = K.metal(0xb9bdc3, 0.3), compens = K.madeira(0xc99a62, 'mdf'), tecido = K.tecido(0x17181a), etiq = K.plastico(0xe9e9e6, 0.6);
    const S = (p) => [p[0] * M.sx, p[1] * M.sy, p[2] * M.sz], tubo = (pts, r, mat, curvo) => P.tubo(pts.map(S), r * M.sx, mat, { curvo, seg: 8 });
    /* contorno de retângulo de cantos arredondados no plano (x, z), para M.forma (com furo = moldura) */
    const ret = (s, p, x0, x1, z0, z1, r) => { const q = []; [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 0.5], [x0 + r, z0 + r, 1], [x1 - r, z0 + r, 1.5]].forEach(([cx, cz, a0]) => { for (let k = 0; k <= 5; k++) { const a = (a0 + k / 10) * Math.PI; q.push(p(cx + Math.cos(a) * r, cz + Math.sin(a) * r)); } }); s.moveTo(...q[0]); q.slice(1).forEach((v) => s.lineTo(...v)); };
    const ys = 0.48, zs = 0.02;
    /* ── assento: espuma azul ABAULADA ("barriga") + compensado + perfil de borda preto ── */
    almofada(P, c, azul, { ha: 0.235, hb: 0.23, R: 0.07, h0: ys - 0.064, h1: ys - 0.017, r: 0.03, rb: 0.004, crown: 0.017, map: (a, b, h) => [a * M.sx, h * M.sy, (zs + b) * M.sz] }, { tinta: true });
    M.box(-0.222, 0.222, ys - 0.075, ys - 0.06, zs - 0.217, zs + 0.217, compens, { r: 0.045, chanfro: 0.002 });
    M.tampo(M.forma((s, p) => { ret(s, p, -0.237, 0.237, zs - 0.232, zs + 0.232, 0.062); const h = new T.Path(); ret(h, p, -0.226, 0.226, zs - 0.221, zs + 0.221, 0.05); s.holes.push(h); }), ys - 0.054, 0.024, preto);
    /* ── encosto (t rad para trás) em coordenadas locais (a = largura, b = altura, n = espessura, + para a frente): afunila para cima e é côncavo ── */
    const t = 0.1, yb = 0.775, zb = -0.25, ct = Math.cos(t), st = Math.sin(t), HB = 0.25, HA = 0.215, TAP = 0.12, CONC = 0.03;
    const encMap = (a, b, n) => { const x = a * (1 - TAP * (b + HB) / (2 * HB)), nn = n + CONC * (x / HA) * (x / HA); return [x * M.sx, (yb + b * ct + nn * st) * M.sy, (zb - b * st + nn * ct) * M.sz]; };
    const encW = (b, n) => { const v = encMap(0, b, n); return [v[0] / M.sx, v[1] / M.sy, v[2] / M.sz]; };
    almofada(P, c, azul, { ha: HA, hb: HB, R: 0.1, h0: -0.012, h1: 0.03, r: 0.022, rb: 0.003, crown: 0.006, map: encMap }, { tinta: true });   /* frente estofada azul */
    almofada(P, c, preto, { ha: HA + 0.005, hb: HB + 0.005, R: 0.104, h0: -0.03, h1: -0.002, r: 0.008, rb: 0.006, map: encMap });             /* borda / casco preto */
    almofada(P, c, tecido, { ha: HA - 0.022, hb: HB - 0.02, R: 0.085, h0: -0.034, h1: -0.026, r: 0.003, rb: 0.002, map: encMap });            /* capa de tecido preto atrás */
    { const [x, y, z] = encW(0.17, -0.0345); P.caixa(0.05 * M.sx, 0.022 * M.sy, 0.002 * M.sz, x * M.sx, y * M.sy, z * M.sz, etiq, { rx: -t }); }   /* etiqueta */
    /* ── haste de aço em "L" COM DOBRA EM CURVA: sob o assento (horizontal) → curva → sobe atrás do encosto (inclinada com ele) ── */
    { const nB = -0.041, topo = encW(-0.03, nB), pe = encW(-0.36, nB), yH = ys - 0.106;   /* reta de trás: de pe a topo; reta de baixo em y = yH */
      const kz = (yH - pe[1]) / (topo[1] - pe[1]), canto = [0, yH, pe[2] + (topo[2] - pe[2]) * kz];   /* encontro das duas retas (o canto do "L") */
      const R0 = 0.085, dir = [0, topo[1] - pe[1], topo[2] - pe[2]], dl = Math.hypot(dir[1], dir[2]);
      const ini = [0, yH, canto[2] + R0], fim = [0, canto[1] + dir[1] / dl * R0, canto[2] + dir[2] / dl * R0];
      const pts = [[0, yH, -0.07], ini, ...bezier2(ini, canto, fim, 10).slice(1), topo].map(S);
      barra(P, pts, 'yz', 0.05 * M.sx, 0.012 * M.sy, metal);
      /* fole sanfonado curto logo acima da dobra (cobre a haste entre o assento e o pé do encosto) */
      const f0 = encW(-0.345, nB), f1 = encW(-0.27, nB);
      for (let i = 0; i <= 7; i++) { const u = i / 7, y = f0[1] + (f1[1] - f0[1]) * u, z = f0[2] + (f1[2] - f0[2]) * u, rr = i % 2 ? 0.03 : 0.036; P.caixa(0.062 * M.sx + rr * 0.4 * M.sx, 0.011 * M.sy, rr * M.sz, 0, y * M.sy, z * M.sz, preto, { rx: -t, r: 0.004 }); }
      [[-0.016, -0.06], [0.016, -0.06], [-0.016, -0.13], [0.016, -0.13]].forEach(([dx, b]) => { const [x, y, z] = encW(b, nB - 0.0065); P.cil(0.0055 * M.sx, 0.0055 * M.sx, 0.003 * M.sz, dx * M.sx, y * M.sy, z * M.sz, zinco, { rx: Math.PI / 2 - t, seg: 8 }); });
    }
    /* ── mecanismo ── */
    M.boxC(0, ys - 0.081, 0.005, 0.24, 0.009, 0.2, metal);                                             /* chapa aparafusada no compensado */
    [[-0.1, -0.08], [0.1, -0.08], [-0.1, 0.09], [0.1, 0.09]].forEach(([x, z]) => M.cilV(x, ys - 0.088, ys - 0.084, z, 0.007, zinco));
    M.boxC(0, ys - 0.102, 0.0, 0.14, 0.034, 0.17, metal, { r: 0.012, chanfro: 0.006 });                /* corpo */
    M.boxC(0, ys - 0.1, 0.105, 0.05, 0.022, 0.05, metal, { r: 0.008 });
    P.cil(0.027 * M.sx, 0.03 * M.sx, 0.055 * M.sy, 0, (ys - 0.13) * M.sy, 0.125 * M.sz, preto, { rx: -0.55, seg: 10 });   /* manípulo estriado (tensão) */
    tubo([[-0.06, ys - 0.1, 0.03], [-0.17, ys - 0.105, 0.05], [-0.205, ys - 0.112, 0.075]], 0.0045, metal, true);          /* alavanca de altura */
    P.caixa(0.03 * M.sx, 0.012 * M.sy, 0.05 * M.sz, -0.212 * M.sx, (ys - 0.114) * M.sy, 0.085 * M.sz, preto, { ry: 0.5, r: 0.005 });
    /* ── pistão preto com capa telescópica em degraus ── */
    M.cilV(0, 0.33, ys - 0.115, 0, 0.0245, preto);
    M.cilV(0, 0.245, 0.335, 0, 0.029, nylon); M.cilV(0, 0.326, 0.338, 0, 0.031, nylon);
    M.cilV(0, 0.13, 0.25, 0, 0.034, nylon); M.cilV(0, 0.242, 0.255, 0, 0.037, nylon);
    P.cil(0.043 * M.sx, 0.05 * M.sx, 0.06 * M.sy, 0, 0.115 * M.sy, 0, nylon, { seg: 20 });             /* cubo da estrela */
    /* ── estrela de 5 pontas (Ø 64 cm): perfil lateral extrudado, pontas descendo para fora, nervura em cima; rodízios duplos ── */
    const perfil = (pts) => { const s = new T.Shape(); s.moveTo(pts[0][0] * M.sx, pts[0][1] * M.sy); pts.slice(1).forEach(([r, y]) => s.lineTo(r * M.sx, y * M.sy)); s.closePath(); return s; };
    const braco = perfil([[0.03, 0.085], [0.27, 0.07], [0.293, 0.072], [0.302, 0.085], [0.296, 0.1], [0.2, 0.11], [0.03, 0.142]]);
    const nerv = perfil([[0.04, 0.13], [0.27, 0.095], [0.27, 0.103], [0.04, 0.148]]);
    for (let i = 0; i < 5; i++) {
      const a = i * 2 * Math.PI / 5, ux = Math.sin(a), uz = Math.cos(a);
      P.extrudar(braco, 0.046 * M.sx, 0, 0, 0, nylon, { ry: a - Math.PI / 2 });
      P.extrudar(nerv, 0.012 * M.sx, 0, 0, 0, nylon, { ry: a - Math.PI / 2 });
      const xr = ux * 0.282, zr = uz * 0.282, xw = ux * 0.292, zw = uz * 0.292;
      M.cilV(xr, 0.055, 0.075, zr, 0.0075, metal);                                                        /* haste do rodízio */
      P.caixa(0.034 * M.sx, 0.026 * M.sy, 0.052 * M.sz, xw * M.sx, 0.046 * M.sy, zw * M.sz, nylon, { ry: a, r: 0.009, chanfro: 0.006 });   /* capa */
      [-1, 1].forEach((e) => P.cil(0.024 * M.sx, 0.024 * M.sx, 0.012 * M.sx, (xw - uz * e * 0.02) * M.sx, 0.024 * M.sy, (zw + ux * e * 0.02) * M.sz, preto, { rz: Math.PI / 2, ry: a, seg: 16 }));   /* rodas duplas */
    }
    /* ── braços: peça ÚNICA de tubo, "círculo achatado" (em cima e embaixo mais retos, atrás inclinado, barriga na frente), com 2 encaixes embaixo
          onde entram as 2 hastes de aço chato que vêm de baixo do assento ── */
    const laco = [[-0.11, -0.125], [0.0, -0.128], [0.1, -0.12], [0.168, -0.085], [0.207, -0.015], [0.219, 0.06], [0.207, 0.135], [0.163, 0.186], [0.08, 0.206], [-0.03, 0.207], [-0.12, 0.198], [-0.178, 0.168], [-0.183, 0.115], [-0.163, 0.035], [-0.14, -0.06]];
    const yEnc = ys - 0.127, zEnc = [-0.055, 0.065];   /* altura (centro do tubo) e posições dos 2 encaixes */
    [-1, 1].forEach((s) => {
      const x = s * 0.258, V = laco.map(([z, y]) => new T.Vector3(x * M.sx, (ys + y) * M.sy, (zs + z) * M.sz));
      P.add(new T.TubeGeometry(new T.CatmullRomCurve3(V, true, 'centripetal'), 110, 0.012 * M.sx, 10, true), preto, 0, 0, 0);
      zEnc.forEach((z) => {
        M.boxC(x, yEnc + 0.004, zs + z, 0.034, 0.036, 0.04, preto, { r: 0.008, chanfro: 0.004 });           /* encaixe (luva) no laço */
        /* haste de aço chato: aparafusada sob o compensado, sai para fora e DOBRA para baixo até entrar no encaixe */
        const y0 = ys - 0.079, pts = [[s * 0.15, y0, 0], [s * 0.2, y0, 0], ...bezier2([s * 0.2, y0, 0], [s * 0.222, y0, 0], [s * 0.247, yEnc + 0.018, 0], 6).slice(1), [s * 0.252, yEnc + 0.008, 0]];
        barra(P, pts.map(([px, py]) => [px * M.sx, py * M.sy, (zs + z) * M.sz]), 'xy', 0.03 * M.sz, 0.008 * M.sy, metal);
        [0.165, 0.19].forEach((xx) => M.cilV(s * xx, ys - 0.0845, ys - 0.0825, zs + z, 0.006, zinco));
      });
    });
  }

  // ═══════════════════════════════ CADEIRA DE AUDITÓRIO AZUL ("cadeira 2") ═══════════════════════════════
  /* pés em "T" invertido, braços pretos em laço, grade porta-objetos sob o assento e prancheta escamoteável opcional
   * (obj.prancheta: 'sem' | 'baixada' | 'aberta' — também abre/recolhe com E).
   * [277ª] pelas 32 fotos: pé = barra de chão com ponteiras + coluna de 2 tubos lado a lado; assento com casco preto e feltro por baixo; grade
   *   de moldura chata e arames; prancheta laminada bege com chapa preta.
   * [278ª] pelo retorno do usuário:
   *   • laço do braço com abertura vertical MAIOR, descendo até ABAIXO do assento (o assento apoia nas travessas que pousam na parte de baixo do
   *     laço); forma de retângulo de cantos arredondados com as laterais da frente e de trás INCLINADAS PARA TRÁS e paralelas (paralelogramo);
   *     a coluna do pé TERMINA na parte de baixo do laço (não o atravessa);
   *   • SEM haste atrás do encosto: as laterais do encosto se prendem aos laços dos braços (2 chapinhas de cada lado);
   *   • grade: atrás os arames DESCEM (hastes verticais) e dobram para vir subindo inclinados até a frente da moldura;
   *   • assento com "barriga" e encosto côncavo (malhas curvas);
   *   • prancheta: retângulo de cantos arredondados com uma PROJEÇÃO (cantos arredondados) num canto, laterais pretas; mecanismo de 2 eixos:
   *     eixo 1 (no laço do braço, transversal) gira 180° — a prancheta, pendurada por fora do braço, sobe pela frente e fica em pé acima dele —;
   *     eixo 2 (dobradiça na chapa metálica sob a prancheta, frente–trás) gira 90° e deita a prancheta para dentro, sobre o braço e o colo.
   *     Os 2 estágios são SEQUENCIAIS (1º giro na 1ª metade da animação, 2º na 2ª — ver `sequencial`), e nada atravessa nada: a prancheta e a
   *     chapa ficam numa faixa por fora do apoio de braço durante o 1º giro e o 2º giro passa por cima dele.
   *   • pés: ponteiras plásticas nas 2 pontas, cada uma com uma orelha (do lado de dentro) com furo e parafuso para fixar no chão. */
  const CAU = { w: 0.62, d: 0.62, h: 0.98 };
  /** [278ª] giro em estágios com a mesma chave: o ângulo efetivo de uma parte 'porta' passa a ser angulo × f(k), com f indo de 0 a 1 só dentro da
   *  faixa [k0, k1] da animação (suavizado). aplicarPose (ObjetosDetalhados) faz rotation += mv.angulo × k depois de gravar mv.k — então o getter
   *  devolve A·f(k)/k. O setter mantém o espelhamento (espelharX troca o sinal do ângulo) funcionando. */
  function sequencial(g, k0, k1) {
    const mv = g && g.userData && g.userData.odMovel; if (!mv) return;
    let A = mv.angulo || 0; const f = (k) => { const u = Math.max(0, Math.min(1, (k - k0) / (k1 - k0))); return u * u * (3 - 2 * u); };
    Object.defineProperty(mv, 'angulo', { configurable: true, enumerable: true,
      get() { const k = +this.k || 0; return k > 1e-6 ? A * f(k) / k : A; },
      set(v) { const k = +this.k || 0, fk = f(k); A = k > 1e-6 && fk > 1e-9 ? v * k / fk : v; } });
  }
  function cadeiraAuditorio(P, c) {
    const { K, cor, obj, T } = c, M = mk(P, c, CAU.w, CAU.h, CAU.d), azul = K.plastico(cor || AZUL, 0.3), preto = K.plastico(0x141518, 0.45), tub = K.pintado(0x151617);
    const borr = K.borracha(0x121314), feltro = K.tecido(0x1b1c1e), etiq = K.plastico(0xeeeeea, 0.6), zinco = K.metal(0xb9bdc3, 0.3), furo = K.plastico(0x050506, 0.9);
    const S = (p) => [p[0] * M.sx, p[1] * M.sy, p[2] * M.sz];
    const ret = (s, p, x0, x1, z0, z1, r) => { const q = []; [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 0.5], [x0 + r, z0 + r, 1], [x1 - r, z0 + r, 1.5]].forEach(([cx, cz, a0]) => { for (let k = 0; k <= 5; k++) { const a = (a0 + k / 10) * Math.PI; q.push(p(cx + Math.cos(a) * r, cz + Math.sin(a) * r)); } }); s.moveTo(...q[0]); q.slice(1).forEach((v) => s.lineTo(...v)); };
    const ys = 0.46, xb = 0.285, zC = 0.0;
    /* laço: travessa de baixo (centro do tubo) ABAIXO do assento, topo, trás e frente (embaixo), raio; CIS = inclinação das laterais (para trás) */
    const yL0 = 0.335, yL1 = 0.665, zL0 = -0.168, zL1 = 0.262, rL = 0.06, CIS = 0.22, cis = (y, z) => z - CIS * (y - yL0);
    /* ── encosto: frente azul côncava, casco preto com etiqueta; preso pelas laterais nos laços ── */
    const t = 0.14, yb = 0.705, zb = -0.248,   /* [281ª] encosto mais perto do assento (antes y 0,735 / z −0,255) */ ct = Math.cos(t), st = Math.sin(t), HA = 0.235, HB = 0.225, CONC = 0.03;
    const encMap = (a, b, n) => { const nn = n + CONC * (a / HA) * (a / HA); return [a * M.sx, (yb + b * ct + nn * st) * M.sy, (zb - b * st + nn * ct) * M.sz]; };
    const encW = (a, b, n) => { const v = encMap(a, b, n); return [v[0] / M.sx, v[1] / M.sy, v[2] / M.sz]; };
    /* ── pés em T invertido + laço do braço, de cada lado ── */
    [-1, 1].forEach((s) => {
      const x = s * xb;
      M.boxC(x, 0.02, 0, 0.034, 0.03, 0.48, tub, { r: 0.004 });                                            /* barra do chão */
      [-1, 1].forEach((e) => {
        M.boxC(x, 0.0205, e * 0.2615, 0.041, 0.041, 0.087, borr, { r: 0.012, chanfro: 0.009 });          /* ponteira plástica */
        /* orelha da ponteira, do lado de DENTRO, com furo e parafuso de fixação no chão */
        const zo = e * 0.236;
        M.box(x - s * 0.018, x - s * 0.052, 0, 0.006, zo - 0.016, zo + 0.016, borr, { r: 0.007, chanfro: 0.0015 });
        M.box(x - s * 0.018, x - s * 0.026, 0.006, 0.016, zo - 0.012, zo + 0.012, borr, { r: 0.003 });   /* reforço junto da ponteira */
        M.cilV(x - s * 0.038, 0.0055, 0.0062, zo, 0.0075, furo);
        M.cilV(x - s * 0.038, 0.006, 0.0095, zo, 0.0058, zinco);                                          /* cabeça do parafuso */
        M.box(x - s * 0.0365, x - s * 0.0395, 0.0094, 0.0098, zo - 0.004, zo + 0.004, furo);              /* fenda */
        /* coluna: 2 tubos lado a lado, do chão até a parte de BAIXO do laço (termina nele, não o cruza) */
        M.box(x - 0.016, x + 0.016, 0.034, yL0 - 0.004, zC + e * 0.001, zC + e * 0.035, tub);
      });
      /* laço do braço: retângulo de cantos arredondados com as laterais inclinadas para trás (paralelas) */
      const pts = [], arc = (cy, cz, a0) => { for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; pts.push([cy + Math.sin(a) * rL, cz + Math.cos(a) * rL]); } };
      arc(yL1 - rL, zL1 - rL, 0); arc(yL1 - rL, zL0 + rL, Math.PI / 2); arc(yL0 + rL, zL0 + rL, Math.PI); arc(yL0 + rL, zL1 - rL, 1.5 * Math.PI); pts.push(pts[0]);
      /* [281ª] "haste grossa com faces invertidas": o tubo era uma POLILINHA (CurvePath de retas) — nas quinas os referenciais de Frenet
         viravam e as faces do tubo saíam torcidas/invertidas. Agora é uma curva FECHADA e suave (Catmull-Rom centrípeta) sem ponto repetido. */
      { const V = pts.slice(0, -1).map(([y, z]) => { const v = S([x, y, cis(y, z)]); return new T.Vector3(v[0], v[1], v[2]); }); P.add(new T.TubeGeometry(new T.CatmullRomCurve3(V, true, 'centripetal'), 96, 0.0125 * M.sx, 12, true), tub, 0, 0, 0, {}); }
      /* apoio de braço acolchoado preto sobre o topo do laço, dobrando na quina da frente (seção achatada) */
      { const R = rL + 0.024, cp = [[yL1 + 0.024, zL0 + rL + 0.025], [yL1 + 0.024, zL1 - rL - 0.04]];
        for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 - k / 8 * (Math.PI / 2 - 0.55); cp.push([yL1 - rL + R * Math.sin(a), zL1 - rL + R * Math.cos(a)]); }
        const V = cp.map(([y, z]) => new T.Vector3(0, y * M.sy, cis(y, z) * M.sz)), ap = { sx: 1.45 };   /* seção achatada: ~5 × 3,4 cm */
        P.add(new T.TubeGeometry(new T.CatmullRomCurve3(V, false, 'centripetal'), 28, 0.017 * M.sx, 12, false), preto, x * M.sx, 0, 0, ap);
        [V[0], V[V.length - 1]].forEach((v) => P.add(new T.SphereGeometry(0.017 * M.sx, 12, 8), preto, x * M.sx, v.y, v.z, ap)); }
      /* ligação encosto ↔ laço: 2 chapinhas por lado, da lateral do encosto até o lado de trás do laço */
      [0.575, 0.603].forEach((y) => {
        const n = -0.018, b = (y - yb - n * st) / ct, [xs, , zs2] = encW(s * (HA - 0.014), b, n), zl = cis(y, zL0), x0 = xs, x1 = x;
        const L = Math.hypot(x1 - x0, zl - zs2);
        P.caixa((L + 0.012) * M.sx, 0.03 * M.sy, 0.006 * M.sz, (x0 + x1) / 2 * M.sx, y * M.sy, (zs2 + zl) / 2 * M.sz, tub, { ry: -Math.atan2(zl - zs2, x1 - x0), r: 0.002 });
        P.cil(0.006 * M.sx, 0.006 * M.sx, 0.004 * M.sz, (x0 + s * 0.026) * M.sx, y * M.sy, ((zs2 + zl) / 2 - 0.004) * M.sz, zinco, { rx: Math.PI / 2, seg: 8 });
      });
      /* suporte da grade na coluna */
      M.box(s * 0.236, s * 0.27, 0.205, 0.224, -0.02, 0.02, tub);
    });
    /* ── assento: espuma azul ABAULADA, casco preto, feltro e etiqueta por baixo; travessas pousadas na parte de baixo dos laços ── */
    almofada(P, c, azul, { ha: 0.25, hb: 0.24, R: 0.085, h0: 0.388, h1: ys - 0.016, r: 0.034, rb: 0.004, crown: 0.016, map: (a, b, h) => [a * M.sx, h * M.sy, (0.03 + b) * M.sz] }, { tinta: true });
    M.boxC(0, 0.384, 0.03, 0.492, 0.022, 0.472, preto, { r: 0.07, chanfro: 0.008 });
    M.boxC(0, 0.372, 0.03, 0.42, 0.003, 0.40, feltro);
    M.boxC(0.07, 0.3703, -0.02, 0.05, 0.001, 0.02, etiq);
    [-0.098, 0.16].forEach((z) => M.box(-xb, xb, yL0 + 0.0125, 0.372, z - 0.012, z + 0.012, tub));
    M.box(-xb, xb, 0.297, yL0 - 0.004, zC - 0.02, zC + 0.02, tub);                                       /* travessa forte entre as colunas, sob os laços */
    /* encosto */
    almofada(P, c, azul, { ha: HA, hb: HB, R: 0.09, h0: -0.016, h1: 0.036, r: 0.026, rb: 0.003, crown: 0.008, map: encMap }, { tinta: true });
    almofada(P, c, preto, { ha: HA + 0.004, hb: HB + 0.004, R: 0.094, h0: -0.033, h1: -0.003, r: 0.01, rb: 0.008, map: encMap });
    { const [x, y, z] = encW(0, 0.12, -0.0335); P.caixa(0.05 * M.sx, 0.016 * M.sy, 0.002 * M.sz, x * M.sx, y * M.sy, z * M.sz, etiq, { rx: -t }); }
    /* ── grade porta-objetos: moldura de barra chata; atrás os arames DESCEM e dobram para vir subindo inclinados até a frente ── */
    M.tampo(M.forma((s, p) => { ret(s, p, -0.238, 0.238, -0.17, 0.17, 0.055); const h = new T.Path(); ret(h, p, -0.231, 0.231, -0.163, 0.163, 0.048); s.holes.push(h); }), 0.228, 0.026, tub);
    /* [281ª] "6 varetas frente-trás, 1,5× o diâmetro, uma curva só, sem varetas de lado a lado": cada arame sai do alto da moldura atrás,
       desce numa única curva suave até o fundo e sobe até a frente da moldura */
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.068, cv = new T.QuadraticBezierCurve3(new T.Vector3(...S([x, 0.224, -0.166])), new T.Vector3(...S([x, 0.02, -0.14])), new T.Vector3(...S([x, 0.222, 0.166])));
      P.add(new T.TubeGeometry(cv, 24, 0.00375 * M.sx, 8, false), tub, 0, 0, 0, {});
    }
    /* ── prancheta escamoteável (destro: do lado direito de quem senta = −x; canhoto: +x) ── */
    const pr = (obj && obj.prancheta) || 'baixada';
    if (pr !== 'sem') {
      /* [253ª] obj.ladoPrancheta ('destro' | 'canhoto'). [278ª] Geometria (lado L, em metros, x medido para fora a partir do centro):
         eixo 1 (A): pino transversal (x) na chapinha soldada por fora do topo do laço, em (y 0,65; z 0,06); haste curta até a dobradiça (B) — eixo 2,
         frente–trás (z) — presa na chapa sob a prancheta. Recolhida: B a 5,5 cm abaixo de A e a prancheta pendurada POR FORA do braço
         (x 0,332…0,350), chapa virada para o assento. Estágio 1: −180° em x (sobe pela frente) → B 5,5 cm acima de A, prancheta em pé acima do
         braço. Estágio 2: 90° em z, para dentro → deitada a 1 cm acima do apoio de braço, chapa por baixo. */
      const L = obj && obj.ladoPrancheta === 'canhoto' ? 1 : -1, ab = pr === 'aberta', rot = ['abrir a prancheta', 'recolher a prancheta'];
      const bege = K.plastico(0xdcd3bd, 0.5);
      const xH = 0.322, yA = 0.65, zA = 0.06, yB = 0.705, zB = 0.03, yB0 = 2 * yA - yB, zB0 = 2 * zA - zB;
      /* chapinha no laço (por fora, sob o apoio) + pino do eixo 1 */
      M.box(L * 0.2975, L * 0.3055, 0.622, 0.672, zA - 0.032, zA + 0.032, tub, { r: 0.003 });
      [[0.636, zA - 0.02], [0.636, zA + 0.02]].forEach(([y, z]) => P.cil(0.0045 * M.sx, 0.0045 * M.sx, 0.003 * M.sx, L * 0.3065 * M.sx, y * M.sy, z * M.sz, zinco, { rz: Math.PI / 2, seg: 8 }));
      P.cil(0.0055 * M.sx, 0.0055 * M.sx, 0.026 * M.sx, L * 0.314 * M.sx, yA * M.sy, zA * M.sz, zinco, { rz: Math.PI / 2, seg: 10 });
      /* contorno da prancheta ABERTA no plano (xo, zo) do lado +x (xo = para fora): retângulo de cantos arredondados + projeção no canto de dentro e
         de trás (cantos arredondados, concordância côncava com a borda de trás). o = folga da fita de borda */
      /* [281ª] prancheta 10 % maior (50 → 55 cm, 32 → 35,2 cm), PROJEÇÃO do lado da DOBRADIÇA (borda de fora) e 30 % menor (6,3 × 4,9 cm), com
         raio de transição maior — a chapa metálica fica inteira embaixo da projeção */
      const XI = -0.198, XO = 0.352, ZT = -0.02, ZF = 0.332, XP = XO - 0.063, ZP = ZT - 0.049, R1 = 0.034, R2 = 0.015, RF = 0.03;
      const tampo = (o) => { const s = new T.Shape(), p = (xo, zo) => [(zB - zo) * M.sz, (xo - xH) * M.sy];   /* → (z, y) no referencial da dobradiça, recolhida */
        const xi = XI - o, xe = XO + o, zt = ZT - o, zf = ZF + o, xp = XP + o, zp = ZP - o;
        s.moveTo(...p(xe, zf - R1)); s.lineTo(...p(xe, zp + R2)); s.quadraticCurveTo(...p(xe, zp), ...p(xe - R2, zp));   /* borda de fora reta até o fim da projeção */
        s.lineTo(...p(xp + R2, zp)); s.quadraticCurveTo(...p(xp, zp), ...p(xp, zp + R2)); s.lineTo(...p(xp, zt - RF)); s.quadraticCurveTo(...p(xp, zt), ...p(xp - RF, zt));   /* projeção + concordância côncava */
        s.lineTo(...p(xi + R1, zt)); s.quadraticCurveTo(...p(xi, zt), ...p(xi, zt + R1)); s.lineTo(...p(xi, zf - R1)); s.quadraticCurveTo(...p(xi, zf), ...p(xi + R1, zf));
        s.lineTo(...p(xe - R1, zf)); s.quadraticCurveTo(...p(xe, zf), ...p(xe, zf - R1)); return s; };
      let g2 = null;
      const g1 = P.sub(L * xH * M.sx, yA * M.sy, zA * M.sz, { movel: { chave: 'prancheta', tipo: 'porta', eixo: 'x', angulo: Math.PI, legado: ab, rotulos: rot } }   /* [281ª] gira 180° no sentido oposto (antes −π) */, (Q) => {
        /* haste dobrada do eixo 1 (A) até a dobradiça (B) + bosses */
        Q.tubo([[0, 0, 0], [0, -0.022, 0.006], [0, -0.04, 0.022], [0, yB0 - yA, zB0 - zA]].map(S), 0.0045 * M.sx, tub, { curvo: true, seg: 8 });
        Q.cil(0.0095 * M.sx, 0.0095 * M.sx, 0.01 * M.sx, 0, 0, 0, tub, { rz: Math.PI / 2, seg: 12 });
        g2 = Q.sub(0, (yB0 - yA) * M.sy, (zB0 - zA) * M.sz, { movel: { chave: 'prancheta', tipo: 'porta', eixo: 'z', angulo: -L * Math.PI / 2, legado: ab, rotulos: rot } }, (R) => {
          R.extrudar(tampo(0), 0.018 * M.sx, L * 0.019 * M.sx, 0, 0, bege, { ry: -Math.PI / 2, curva: 8 });          /* laminado bege */
          R.extrudar(tampo(0.0025), 0.013 * M.sx, L * 0.019 * M.sx, 0, 0, preto, { ry: -Math.PI / 2, curva: 8 });   /* laterais pretas (fita de borda) */
          R.caixa(0.004 * M.sx, 0.09 * M.sy, 0.13 * M.sz, L * 0.008 * M.sx, -0.025 * M.sy, 0, preto);              /* chapa metálica (sob a prancheta, aberta) */
          [[-0.05, -0.058], [0.05, -0.058], [-0.05, 0.008], [0.05, 0.008], [0, -0.025]].forEach(([z, y]) => R.cil(0.0045 * M.sx, 0.0045 * M.sx, 0.003 * M.sx, L * 0.0045 * M.sx, y * M.sy, z * M.sz, zinco, { rz: Math.PI / 2, seg: 8 }));
          R.cil(0.006 * M.sx, 0.006 * M.sx, 0.05 * M.sz, 0, 0, 0, tub, { rx: Math.PI / 2, seg: 12 });               /* dobradiça (eixo 2) */
        });
      });
      sequencial(g1, 0, 0.5); sequencial(g2, 0.5, 1);
    }
  }

  function addModelos(tipo, modelos) { const d = REG[tipo]; if (!d) return; Object.assign(d.modelos, modelos); }
  addModelos('mesa', {
    real_mesa16: { rotulo: 'Mesa 16 — tampo 150 × 100 cm com uma ponta em meia-circunferência (Ø 100), perna de chapa preta com relevos', info: 'Topo a 75 cm; tampo 2,5 cm; pé 3 × 4,5 cm com pezinhos de 1 cm', w: M16.w, d: M16.d, h: M16.h, build: mesa16 },
    real_mesa17: { rotulo: 'Mesa 17 — balcão 201 × 37 cm a 85 cm, 3 portas de correr com anel metálico', info: 'Vão de 15 cm sob o tampo; rodapé de 7,4 cm; portas 67,3 × 56,5 cm (abrem com E)', w: M17.w, d: M17.d, h: M17.h, build: mesa17, temGavetas: false },
    real_mesa18: { rotulo: 'Mesa 18 — madeira 70 × 64,2 cm a 80,5 cm, saia de 12,5 cm, pernas que afinam', info: 'Pernas 5,8 → 4,5 cm (em cima estimado pela foto)', w: M18.w, d: M18.d, h: M18.h, build: mesa18 },
    real_mesa19: { rotulo: 'Mesa 19 — em L, ponta reta de 60 cm e ponta em meia-circunferência (Ø 80), pés de metal preto', info: 'Topo a 73,5 cm; tampo 2,5 cm; 160 × 140 cm estimado pela foto', w: M19.w, d: M19.d, h: M19.h, build: mesa19,
      vazio: (lx, lz, W, D) => lx < W / 2 - 0.80 * W / M19.w && lz > -D / 2 + 0.60 * D / M19.d },
  });
  addModelos('cadeira', {
    real_giratoria_azul: { rotulo: 'Cadeira giratória azul — courvin, encosto com capa de tecido preto, braços em laço, base de 5 pontas', info: 'Assento 47 × 46 cm a 48 cm; encosto 42 × 44,5 cm', w: CGA.w, d: CGA.d, h: CGA.h, build: cadeiraGiratoriaAzul },
    real_auditorio_azul: { rotulo: 'Cadeira de auditório azul — pés em T invertido, braços em laço, grade porta-objetos e prancheta escamoteável', info: 'Assento 50 × 48 cm a 46 cm; prancheta abre/recolhe com E', w: CAU.w, d: CAU.d, h: CAU.h, build: cadeiraAuditorio },
  });
  /* prancheta: escolha no painel da cadeira */
  { const d = REG.cadeira; if (d) { const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + (OD.modeloDe(obj) === 'real_auditorio_azul' ? `<div class="map-panel-section"><div class="map-panel-section-title">📝 Prancheta</div><label class="map-panel-field"><span>Prancheta</span><select id="od-prancheta">${[['baixada', 'Baixada (ao lado do braço)'], ['aberta', 'Aberta (sobre o colo)'], ['sem', 'Sem prancheta']].map(([v, t]) => `<option value="${v}" ${(obj.prancheta || 'baixada') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>` : '');
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const s = panel.querySelector('#od-prancheta'); if (s) s.addEventListener('change', () => salvar({ prancheta: s.value, abertos: Object.assign({}, obj.abertos || {}, { prancheta: s.value === 'aberta' }) })); };
  } }

  // ═══════════════════════════════ PÚLPITO (novo tipo) ═══════════════════════════════
  const PU = { w: 0.55, d: 0.45, h: 1.0 };
  function pulpito(P, c, inclinado) {
    const { K, cor } = c, M = mk(P, c, PU.w, inclinado ? 1.12 : PU.h, PU.d), mad = K.madeira(cor || MAD_CEREJA), madI = K.madeira(0xb06a2a, 'mdf'), preto = K.plastico(0x161616);
    const W2 = PU.w / 2, D2 = PU.d / 2, e = 0.018, y0 = 0.05;
    const hF = inclinado ? 0.95 : 1.0, hT = inclinado ? 1.12 : 1.0;
    /* laterais (inclinado: recortadas na diagonal) */
    [-1, 1].forEach((s) => {
      const x = s * (W2 - e / 2);
      if (!inclinado) M.box(x - e / 2, x + e / 2, y0, hF, -D2, D2, mad, { tinta: true });
      else { const sh = new c.T.Shape(); [[D2, y0], [D2, hF], [-D2, hT], [-D2, y0]].forEach(([z, y], i) => (i ? sh.lineTo(-z * M.sz, y * M.sy) : sh.moveTo(-z * M.sz, y * M.sy))); sh.closePath(); P.extrudar(sh, e * M.sx, x * M.sx, 0, 0, mad, { ry: Math.PI / 2, tinta: true }); }
    });
    M.box(-W2 + e, W2 - e, y0, y0 + e, -D2, D2, mad);                                                 /* fundo */
    M.box(-W2 + e, W2 - e, y0, hF - 0.02, -D2, -D2 + 0.008, madI);                                     /* costas */
    M.box(-W2 + e, W2 - e, 0.55, 0.55 + e, -D2 + 0.01, D2 - 0.02, madI);                               /* prateleira interna */
    if (!inclinado) {
      M.box(-W2, W2, hF, hF + 0.022, -D2 - 0.01, D2 + 0.01, mad, { tinta: true });                     /* tampo plano */
    } else {
      const ang = Math.atan2(hT - hF, PU.d), L = Math.hypot(PU.d, hT - hF);
      P.caixa((PU.w - 0.02) * M.sx, 0.02 * M.sy, L * M.sz, 0, ((hF + hT) / 2 + 0.01) * M.sy, 0, mad, { rx: ang, tinta: true });   /* tampo inclinado */
      M.box(-W2, W2, hF + 0.005, hF + 0.05, D2 - 0.02, D2, mad);                                     /* aparador da frente (segura papel) */
      M.box(-W2, W2, hT - 0.005, hT + 0.04, -D2, -D2 + 0.12, mad);                                    /* faixa plana de trás */
      M.cilV(0, hT - 0.005, hT + 0.041, -D2 + 0.06, 0.018, preto);                                    /* furo do microfone */
    }
    /* porta da frente (abre com E) e puxador */
    P.sub((-W2 + e) * M.sx, 0, (D2 + 0.009) * M.sz, { movel: { chave: 'porta', tipo: 'porta', angulo: -Math.PI / 2 * 0.95 } }, (Q) => {
      const N = mk(Q, c, PU.w, inclinado ? 1.12 : PU.h, PU.d), wp = PU.w - 2 * e - 0.004;
      N.box(0.002, wp, y0 + e + 0.004, hF - (inclinado ? 0.06 : 0.03), -0.009, 0.009, mad, { tinta: true });
      N.box(0.05, 0.065, 0.45, 0.62, 0.009, 0.03, K.metal(0x8a6a3a));
      N.boxC(0.12, 0.88, 0.0095, 0.04, 0.025, 0.001, K.plastico(0xd62828));                           /* etiqueta de patrimônio */
    });
    /* rodízios */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const x = sx * (W2 - 0.04), z = sz * (D2 - 0.04); M.cilV(x, 0.025, y0, z, 0.008, K.metal()); P.cil(0.022 * M.sx, 0.022 * M.sx, 0.018 * M.sx, x * M.sx, 0.022 * M.sy, z * M.sz, preto, { rz: Math.PI / 2, seg: 12 }); });
  }

  // ═══════════════════════════════ CORTINA (novo tipo) ═══════════════════════════════
  /* tecido blackout creme com pregas (onda senoidal), preso num trilho no teto; obj.cortinaAbertura (0 = fechada … 100 = toda recolhida) e
   * obj.cortinaLado ('esquerda' | 'direita' | 'centro': para onde ela recolhe). Persiana vertical: lâminas de 9 cm que giram (abertura). */
  const CO = { w: 2.0, d: 0.12, h: 2.6 };
  function cortinaBlackout(P, c) {
    const { K, cor, obj, T } = c, sx = c.W / CO.w, sy = c.H / CO.h, sz = c.D / CO.d;
    const ab = Math.max(0, Math.min(100, +(obj && obj.cortinaAbertura) || 0)) / 100, lado = (obj && obj.cortinaLado) || 'direita';
    const W = c.W, H = c.H, trilho = K.metal(0xd9dcdf, 0.35), corT = K.hex(cor, 0xe8e3cc);
    const tecido = K.textura('cortina_' + corT, (g, w, h) => { const r = (corT >> 16) & 255, gg = (corT >> 8) & 255, b = corT & 255; g.fillStyle = 'rgb(' + r + ',' + gg + ',' + b + ')'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const k = ((x + y) % 4 === 0 ? 6 : -4) + Math.random() * 6 - 3; g.fillStyle = 'rgba(' + (r + k | 0) + ',' + (gg + k | 0) + ',' + (b + k | 0) + ',0.5)'; g.fillRect(x, y, 2, 2); } }, 64, 64, { side: T.DoubleSide, roughness: 0.95 });   /* tecido visto dos dois lados */
    P.caixa(W, 0.03 * sy, 0.05 * sz, 0, H - 0.015 * sy, 0, trilho);                                    /* trilho */
    /* folha com pregas: Wcheio = largura que ela cobre fechada; recolhe para a borda `xBorda` (lado 'esq' ou 'dir') */
    const folha = (Wcheio, ancora, xBorda) => {
      const comp = Math.max(0.12, Wcheio * (1 - 0.82 * ab)), amp = (0.035 + 0.05 * (1 - comp / Wcheio)) * sz;
      const nx = Math.max(8, Math.round(comp / 0.03)), g = new T.PlaneGeometry(comp, H - 0.04 * sy, nx, 6), p = g.attributes.position, k = 2 * Math.PI / 0.12;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin((x + comp / 2) * k) * amp + Math.sin(y * 2.1 + x * 3) * 0.006); }
      g.computeVertexNormals();
      const xc = ancora === 'dir' ? xBorda - comp / 2 : xBorda + comp / 2;
      P.add(g, tecido, xc, (H - 0.04 * sy) / 2 + 0.005, 0, {});
    };
    if (lado === 'centro') { folha(W / 2, 'esq', -W / 2); folha(W / 2, 'dir', W / 2); }
    else if (lado === 'esquerda') folha(W, 'esq', -W / 2);
    else folha(W, 'dir', W / 2);
    /* ganchos/rodízios no trilho */
    const nG = Math.max(4, Math.round(W / 0.12)); for (let i = 0; i < nG; i++) P.caixa(0.012, 0.02, 0.012, -W / 2 + (i + 0.5) * W / nG, H - 0.035 * sy, 0, trilho);
    void sx;
  }
  function persianaVertical(P, c) {
    const { K, cor, obj } = c, W = c.W, H = c.H, sy = c.H / CO.h;
    const ab = Math.max(0, Math.min(100, obj && obj.cortinaAbertura != null ? +obj.cortinaAbertura : 60)) / 100, trilho = K.metal(0xe6e6e2, 0.4), lam = K.tecido(cor || 0xd8ccb0);
    P.caixa(W, 0.04 * sy, 0.06, 0, H - 0.02 * sy, 0, trilho);
    const n = Math.max(3, Math.round(W / 0.08)), passo = W / n, giro = ab * Math.PI / 2 * 0.9;
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + (i + 0.5) * passo;
      P.caixa(0.089, H - 0.06 * sy, 0.002, x, (H - 0.06 * sy) / 2 + 0.01, 0, lam, { ry: giro });
      P.caixa(0.08, 0.012, 0.004, x, 0.02, 0, K.plastico(0xd8d6cf), { ry: giro });                    /* peso de baixo */
    }
    /* correntinha de baixo (une as lâminas) e cordão de comando */
    P.caixa(W - passo, 0.003, 0.003, 0, 0.012, 0, K.plastico(0xe8e8e4));
    P.cil(0.002, 0.002, H * 0.7, W / 2 - 0.03, H * 0.62, 0.035, K.plastico(0xf2f2ee), { seg: 5 });
  }
  const cortinaPainel = (obj) => `<div class="map-panel-section"><div class="map-panel-section-title">🪟 Cortina</div>
      <label class="map-panel-field" title="0 = fechada; 100 = toda recolhida (blackout) ou lâminas abertas (persiana)"><span>Abertura (%)</span><input type="range" id="od-cort-ab" min="0" max="100" step="5" value="${obj.cortinaAbertura != null ? +obj.cortinaAbertura : (OD.modeloDe(obj) === 'persiana_vertical' ? 60 : 0)}" style="flex:1"></label>
      ${OD.modeloDe(obj) === 'persiana_vertical' ? '' : `<label class="map-panel-field"><span>Recolhe para</span><select id="od-cort-lado">${[['direita', 'Direita'], ['esquerda', 'Esquerda'], ['centro', 'Os dois lados (2 folhas)']].map(([v, t]) => `<option value="${v}" ${(obj.cortinaLado || 'direita') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}</div>`;
  const cortinaWire = (panel, obj, ctx, salvar) => {
    const a = panel.querySelector('#od-cort-ab'), l = panel.querySelector('#od-cort-lado');
    if (a) a.addEventListener('change', () => salvar({ cortinaAbertura: +a.value }));
    if (l) l.addEventListener('change', () => salvar({ cortinaLado: l.value }));
  };

  OD.registrar('pulpito', { rotulo: 'Púlpito', padrao: 'inclinado', modelos: {
    inclinado: { rotulo: 'Púlpito inclinado — madeira, tampo inclinado com aparador e furo de microfone, porta e rodízios', info: '55 × 45 cm; 95 cm na frente e 112 cm atrás (estimado pela foto)', w: PU.w, d: PU.d, h: 1.12, build: (P, c) => pulpito(P, c, true) },
    plano: { rotulo: 'Púlpito plano — madeira, tampo reto, porta e rodízios', info: '55 × 45 × 100 cm (estimado pela foto)', w: PU.w, d: PU.d, h: PU.h, build: (P, c) => pulpito(P, c, false) },
  } });
  OD.registrar('cortina', { rotulo: 'Cortina', padrao: 'blackout', modelos: {
    blackout: { rotulo: 'Cortina blackout creme com pregas, em trilho de teto', info: 'Abertura e lado para onde recolhe no painel', w: CO.w, d: CO.d, h: CO.h, build: cortinaBlackout },
    persiana_vertical: { rotulo: 'Persiana vertical de tecido (lâminas de 9 cm que giram)', info: 'Abertura = giro das lâminas', w: CO.w, d: 0.10, h: 2.2, y0: 0.4, build: persianaVertical },
  }, painelExtra: cortinaPainel, wireExtra: cortinaWire });

  /* catálogo (Mobiliário e Decoração) */
  const ICONES = {
    pulpito: '<path d="M5 9l14-3v3H5z"/><rect x="6" y="9" width="12" height="11" rx="1"/><path d="M8 22v-2M16 22v-2"/>',
    cortina: '<path d="M3 3h18"/><path d="M5 3c1 4-1 8 0 18M9 3c1 4-1 8 0 18M14 3c1 5 3 9 6 11"/>',
  };
  const COR = { pulpito: 0xc9803c, cortina: 0xe8e3cc };
  Object.keys(ICONES).forEach((tipo) => {
    const def = REG[tipo], m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[tipo])) InfraTipos.registrar(tipo, { rotulo: def.rotulo, categoria: 'mobiliario', especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: COR[tipo] }, icone: ICONES[tipo], build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'mobiliario');
    OD.registrar(tipo, def);
  });
  /* [229ª] "A cortina deve abrir/fechar com 'E', também." — E (ou duplo clique) na cortina mirada: abre (100 %) ⇄ fecha (0 %), animada em
   * passos (a malha é refeita a cada passo, ~0,6 s). Ao fechar, guarda a abertura anterior para voltar a ela na próxima vez. */
  const copiasCortina = (id) => { const V = window.View3D, out = [], vistos = new Set(); [V && V._map, V && V._engine && V._engine.mapData, window.MapView && MapView._map].filter(Boolean).forEach((m) => (m.objects || []).forEach((o) => { if (o.id === id && !vistos.has(o)) { vistos.add(o); out.push(o); } })); return out; };
  const aberturaDe = (o) => (o.cortinaAbertura != null ? +o.cortinaAbertura : (OD.modeloDe(o) === 'persiana_vertical' ? 60 : 0));
  function animarCortina(o, alvo) {
    const V = window.View3D, eng = V && V._engine; clearInterval(animarCortina['_' + o.id]);
    const ini = aberturaDe(o), DUR = 600, t0 = performance.now();   /* pelo tempo: em máquina lenta dá menos passos, mas termina em ~0,6 s */
    const iv = animarCortina['_' + o.id] = setInterval(() => {
      const f = Math.min(1, (performance.now() - t0) / DUR), v = f >= 1 ? alvo : Math.round(ini + (alvo - ini) * f);
      copiasCortina(o.id).forEach((x) => { x.cortinaAbertura = v; });
      try { const m = V && V._map, ob = m && (m.objects || []).find((x) => x.id === o.id); if (eng && eng.rebuildObjectIncremental && ob) eng.rebuildObjectIncremental(ob); } catch (e) { /* ignora */ }
      if (f >= 1) { clearInterval(iv); try { if (window.DB && V && V._map) DB.saveMap(V._map); } catch (e) { /* ignora */ } }
    }, 90);
  }
  function alternarCortina(o) {
    const ab = aberturaDe(o), abrir = ab < 50, ant = +o.cortinaAberturaAnt || 0, alvo = abrir ? (ant >= 50 ? Math.min(100, ant) : 100) : 0;
    if (!abrir) copiasCortina(o.id).forEach((x) => { x.cortinaAberturaAnt = ab >= 50 ? ab : 100; });
    animarCortina(o, alvo); return true;
  }
  function instalarInteracaoCortina() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._cortina) return true; I._cortina = true;
    I.registrar({ id: 'cortina', prioridade: 24, alvo(m) {
      const o = m && m.obj; if (!o || o.tipo !== 'cortina') return null;
      const persiana = OD.modeloDe(o) === 'persiana_vertical', aberta = aberturaDe(o) >= 50;
      return { rotulo: persiana ? (aberta ? 'fechar as lâminas da persiana' : 'abrir as lâminas da persiana') : (aberta ? 'fechar a cortina' : 'abrir a cortina'), executar: () => alternarCortina(o) };
    } });
    return true;
  }
  if (!instalarInteracaoCortina()) { const iv = setInterval(() => { if (instalarInteracaoCortina()) clearInterval(iv); }, 500); }

  window.MobiliarioReal3 = { mesa16, mesa17, mesa18, mesa19, cadeiraGiratoriaAzul, cadeiraAuditorio, pulpito, cortinaBlackout, persianaVertical, M16, M17, M18, M19, alternarCortina };
})();
