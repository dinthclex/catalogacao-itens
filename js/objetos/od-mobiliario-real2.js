/* =====================================================================================================================
 * [220ª] MOBILIÁRIO REAL — 2º LOTE (medido pelo usuário, com fotos nas pastas da Área de Trabalho): Mesas 13, 14 e 15 (as "Mesa 1/2/3"
 * deste lote — numeradas a partir de 13 para não confundir com as Mesas 1–12 já existentes), Cadeiras "1" (giratória preta de courvin)
 * e "2" (fixa preta de tubo), o quadro branco de moldura de madeira e o armário pequeno de 2 gavetas.
 * Convenções do ObjDet (iguais às de od-mobiliario-real.js): frente = +z local (quem usa), base em y = 0, x = largura, z = profundidade;
 * medidas do usuário em metros; esticando o objeto (Personalizado) as peças acompanham proporcionalmente.
 * ESTIMADO pelas fotos (o resto é medida do usuário):
 *   Mesa 13 — perfil da sapata (meio mais alto, 8,5 cm, com arco por baixo), largura da barra sob o tampo (2,5 cm);
 *   Mesa 14 — comprimento das tábuas do canto (60,5 + 30 cm por lado), altura da barra do pé (5 cm), frisos da perna de chapa;
 *   Mesa 15 — seção da perna (3 × 2 cm, igual à do pé);
 *   Cadeira 1 — espessura das almofadas (8 e 6 cm) e a altura do encosto acima do assento; Cadeira 2 — idem e a inclinação das pernas de trás;
 *   Armário pequeno — gaveta aberta a 30 cm; quadro — espessura da faixa branca de cima (2 cm).
 * Gavetas removíveis no armário pequeno (obj.semGavetas / obj.gavetasAbertas, painel "🗄️ Gavetas").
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
    const cilX = (x0, x1, cy, cz, r, mat) => P.cilDeitado(r * Math.min(sy, sz), (x1 - x0) * sx, 'x', (x0 + x1) / 2 * sx, cy * sy, cz * sz, mat);
    const cilZ = (cx, cy, z0, z1, r, mat) => P.cilDeitado(r * Math.min(sx, sy), (z1 - z0) * sz, 'z', cx * sx, cy * sy, (z0 + z1) / 2 * sz, mat);
    return { box, boxC, cilV, cilX, cilZ, sx, sy, sz };
  }
  /** Perfil no plano (z, y) extrudado em x (espessura e, centrado em x) — peças recortadas de lado (sapatas, tábuas com recorte). */
  function perfilZY(P, c, M, pts, x, e, mat) {
    const T = c.T, sh = new T.Shape(); pts.forEach(([z, y], i) => { const u = -z * M.sz, v = y * M.sy; if (i) sh.lineTo(u, v); else sh.moveTo(u, v); }); sh.closePath();
    P.extrudar(sh, e * M.sx, x * M.sx, 0, 0, mat, { ry: Math.PI / 2 });
  }
  /** Perfil no plano (x, y) extrudado em z (espessura e, centrado em z0) */
  function perfilXY(P, c, M, pts, z, e, mat) {
    const T = c.T, sh = new T.Shape(); pts.forEach(([x, y], i) => { const u = x * M.sx, v = y * M.sy; if (i) sh.lineTo(u, v); else sh.moveTo(u, v); }); sh.closePath();
    P.extrudar(sh, e * M.sz, 0, 0, z * M.sz, mat, {});
  }

  // ═══════════════════════════════ MESA 13 ("Mesa 1" do lote) ═══════════════════════════════
  /* tampo 76,5 × 50 × 2 cm, topo a 73,1 cm; detalhe de madeira de 3 cm na horizontal e na vertical (moldura em volta do laminado branco);
   * barra frente-trás sob o tampo em cada lado (40,5 × 3,5), a 4,5 cm da borda lateral; pernas 4 × 7 cm (66,8 de fora a fora); tábua entre
   * as pernas 13,8 × 2,5, rente ao tampo, 2 cm atrás da frente da perna; pé: 25 cm da frente até a perna, 8,5 de trás até a perna,
   * espessura 2,3, pontas de 6 × 2,3 cm. */
  const M13 = { w: 0.765, d: 0.50, h: 0.731 };
  function mesa13(P, c) {
    const { K, cor } = c, M = mk(P, c, M13.w, M13.h, M13.d), H = 0.731;
    const mad = K.madeira(0x6e3a1b), lam = K.plastico(cor || 0xeceae3, 0.5);
    const W2 = 0.3825, D2 = 0.25, b = 0.03;
    M.box(-W2 + b, W2 - b, H - 0.02, H, -D2 + b, D2 - b, lam, { tinta: true });                         /* laminado branco (2 cm) */
    M.box(-W2, W2, H - 0.03, H, D2 - b, D2, mad); M.box(-W2, W2, H - 0.03, H, -D2, -D2 + b, mad);        /* moldura de madeira 3 × 3 */
    M.box(-W2, -W2 + b, H - 0.03, H, -D2 + b, D2 - b, mad); M.box(W2 - b, W2, H - 0.03, H, -D2 + b, D2 - b, mad);
    const yT = H - 0.02, xp = 0.668 / 2 - 0.02;                                                          /* eixo das pernas (4 cm em x) */
    /* pé: 40,5 cm (25 + 7 + 8,5), a perna fica 25 cm atrás da frente do pé — o pé e a barra de cima ocupam a mesma faixa em z (centrada) */
    const zF = 0.405 / 2, zPernaF = zF - 0.25, zPernaT = zPernaF - 0.07, zT = zPernaT - 0.085;
    [-1, 1].forEach((s) => {
      const x = s * xp;
      M.box(x - 0.02, x + 0.02, 0.075, yT, zPernaT, zPernaF, mad);                                       /* perna 4 × 7 */
      perfilZY(P, c, M, [[zF, 0], [zF, 0.06], [zPernaF + 0.03, 0.075], [zPernaF, 0.085], [zPernaT, 0.085], [zPernaT - 0.02, 0.07], [zT, 0.06], [zT, 0], [zT + 0.03, 0], [zT + 0.045, 0.012], [zPernaT + 0.005, 0.014], [zPernaF + 0.04, 0.014], [zF - 0.045, 0.012], [zF - 0.03, 0]], x, 0.023, mad);   /* pé com arco por baixo (perfil estimado) */
      const xb = s * (W2 - 0.045 - 0.0125);
      M.box(xb - 0.0125, xb + 0.0125, yT - 0.035, yT, zT, zF, mad);                                       /* barra sob o tampo 40,5 × 3,5 */
    });
    M.box(-xp + 0.02, xp - 0.02, yT - 0.138, yT, zPernaF - 0.02 - 0.025, zPernaF - 0.02, mad);             /* tábua entre as pernas 13,8 × 2,5 */
  }

  // ═══════════════════════════════ MESA 14 ("Mesa 2") ═══════════════════════════════
  /* tampo em L: 60,5 cm de largura nas extremidades, 136,5 cm de lado no quadrado de referência, 2,5 cm de espessura, topo a 74,5;
   * pernas de chapa nas 2 extremidades (16 × 2,5, com frisos) sobre pés de 6 cm de largura (42 cm entre as peças de encaixe de
   * 6 × 6,5 × 4); barra de 2 × 3 × 43,5 sob o tampo em cada ponta (1,3 cm da parte de trás e 5,2 da lateral); no canto do quadrado, pé
   * cilíndrico Ø 6,5 × 70,5 regulável com disco Ø 12,5 × 0,3 e tábuas de 35 cm fechando o canto (o cilindro fica dentro). */
  const M14 = { w: 1.365, d: 1.365, h: 0.745 };
  function mesa14(P, c) {
    const { K, cor } = c, M = mk(P, c, M14.w, M14.h, M14.d), H = 0.745, e = 0.025, A = 0.605, L2 = 1.365 / 2;
    const bege = K.plastico(cor || 0xe2d8bf, 0.55), met = K.pintado(0xd9cfb4), metE = K.pintado(0xbfb59a), preto = K.plastico(0x3a3a3a), furo = K.plastico(0x0c0c0d, 0.9), tampao = K.plastico(0xf1ede2, 0.5);
    /* tampo em L (canto do quadrado = fundo-esquerda): braço do fundo ao longo de x, braço da esquerda ao longo de z */
    const sh = [[-L2, -L2], [L2, -L2], [L2, -L2 + A], [-L2 + A, -L2 + A], [-L2 + A, L2], [-L2, L2]];
    { const T = c.T, s = new T.Shape(); sh.forEach(([x, z], i) => { const u = x * M.sx, v = -z * M.sz; if (i) s.lineTo(u, v); else s.moveTo(u, v); }); s.closePath(); P.extrudar(s, e * M.sy, 0, (H - e / 2) * M.sy, 0, bege, { rx: -Math.PI / 2, tinta: true, bisel: 0.003 }); }
    const yT = H - e;
    /* pernas de chapa + pés nas 2 extremidades */
    /* [272ª] "a distância entre a parte da frente do pé e a perna é de 11 cm, nos dois pés; assim também nas hastes embaixo da mesa; a parte
       maior fica para dentro": a ponta de fora do pé (e da barra) fica 11 cm além da face de fora da perna e o trecho maior vai para o lado
       de dentro do "L". pc = centro do pé no eixo em que ele corre (antes o pé era centrado na perna). */
    /* [275ª] fotos novas ("mesa 14"): pé de tubo de cantos bem arredondados; as PONTEIRAS são capas um pouco maiores que o pé (2 mm de cada
       lado), com a ponta arredondada, que cobrem a extremidade dele, e as RANHURAS correm ao longo do pé (a 90° das de antes): 4 saliências em
       cima e 2 em cada lateral. A PERNA de chapa tem o perfil das fotos: dois "tubos" arredondados nas bordas e o miolo rebaixado com duas
       nervuras; na face de dentro, dois furos redondos pretos (um perto do pé, outro perto do tampo) e, na de fora, os tampões brancos. */
    const ponta = (cx, cz, aoLongoX, pc) => {
      /* aoLongoX: o pé e a chapa correm em x (ponta do braço da esquerda); senão em z (ponta do braço do fundo). Coordenadas locais: a = ao
         longo do pé/perna, b = espessura (b < 0 = lado de dentro da mesa) */
      const fW = 0.06, fL = 0.42, cap = 0.065, cb = aoLongoX ? cz : cx, ca = aoLongoX ? cx : cz;
      const bx = (a0, a1, y0, y1, b0, b1, mat, o) => (aoLongoX ? M.box(a0, a1, y0, y1, cb + b0, cb + b1, mat, o) : M.box(cb + b0, cb + b1, y0, y1, a0, a1, mat, o));
      const disco = (a, y, b, r, prof, mat) => P.cilDeitado(r * Math.min(M.sx, M.sz), prof * (aoLongoX ? M.sz : M.sx), aoLongoX ? 'z' : 'x', (aoLongoX ? a : cb + b) * M.sx, y * M.sy, (aoLongoX ? cb + b : a) * M.sz, mat);
      /* pé (o tubo entra 3 cm por baixo de cada ponteira) */
      bx(pc - fL / 2 - 0.03, pc + fL / 2 + 0.03, 0.012, 0.05, -fW / 2, fW / 2, met, { r: 0.014 });
      [-1, 1].forEach((s) => {
        const a0 = s < 0 ? pc - fL / 2 - cap : pc + fL / 2, a1 = a0 + cap, ex = s < 0 ? a0 : a1, an = s < 0 ? a1 : a0, g = 0.002;
        bx(a0, a1, 0, 0.052, -fW / 2 - g, fW / 2 + g, met, { r: 0.016 });                                     /* capa (ponta arredondada) */
        bx(Math.min(an, an - s * 0.003), Math.max(an, an - s * 0.003), 0.0015, 0.0525, -fW / 2 - g - 0.0004, fW / 2 + g + 0.0004, metE, { r: 0.014 });     /* boca da capa (borda) */
        const r0 = an + s * 0.006, r1 = ex - s * 0.014, ra = Math.min(r0, r1), rb = Math.max(r0, r1);
        [-0.0135, -0.0045, 0.0045, 0.0135].forEach((b) => bx(ra, rb, 0.051, 0.0545, b - 0.0017, b + 0.0017, met, { r: 0.0015 }));   /* 4 em cima */
        [-1, 1].forEach((lado) => [0.019, 0.031].forEach((y) => bx(ra, rb, y - 0.0018, y + 0.0018, lado > 0 ? fW / 2 + g - 0.001 : -fW / 2 - g - 0.0025, lado > 0 ? fW / 2 + g + 0.0025 : -fW / 2 - g + 0.001, met, { r: 0.0015 })));   /* 2 em cada lateral */
      });
      /* perna: tubos das bordas (4,5 cm, 3,4 cm de espessura, arredondados), miolo rebaixado (1,4 cm) com 2 nervuras */
      [-1, 1].forEach((s) => bx(ca + s * 0.0575 - 0.0225, ca + s * 0.0575 + 0.0225, 0.05, yT - 0.0005, -0.017, 0.017, met, { r: 0.012 }));
      bx(ca - 0.036, ca + 0.036, 0.05, yT - 0.0005, -0.007, 0.007, met);
      [-0.012, 0.012].forEach((d) => bx(ca + d - 0.003, ca + d + 0.003, 0.05, yT - 0.0005, -0.0095, 0.0095, metE, { r: 0.0025 }));
      /* furos pretos na face de dentro (tubo do lado de dentro da mesa) e tampões brancos na de fora */
      const aF = ca + 0.0575;
      [0.13, yT - 0.075].forEach((y) => disco(aF, y, -0.017 - 0.0004, 0.012, 0.0012, furo));
      [0.30, yT - 0.11].forEach((y) => disco(aF, y, 0.017 + 0.0008, 0.0065, 0.002, tampao));
    };
    const bF = 0.013, vF = 0.11, lP = 0.16, cP = -L2 + bF + vF + lP / 2, cPe = -L2 + bF + (0.42 + 2 * 0.065) / 2;   /* perna a 12,3 cm da borda de fora; pé de 55 cm a 1,3 cm dela */
    ponta(L2 - 0.052 - 0.0125, cP, false, cPe);                        /* ponta do braço do fundo */
    ponta(cP, L2 - 0.052 - 0.0125, true, cPe);                         /* ponta do braço da esquerda */
    /* barras 2 × 3 × 43,5 sob o tampo, 1,3 cm da parte de trás e 5,2 da lateral — [272ª] 11 cm além da perna por fora e 16,5 cm por dentro */
    M.box(L2 - 0.052 - 0.02, L2 - 0.052, yT - 0.03, yT, -L2 + 0.013, -L2 + 0.013 + 0.435, met);
    M.box(-L2 + 0.013, -L2 + 0.013 + 0.435, yT - 0.03, yT, L2 - 0.052 - 0.02, L2 - 0.052, met);
    /* canto: tábuas de 35 cm + pé cilíndrico no canto — [272ª] "as tábuas rente ao tampo partem das pernas, não do ar": cada tábua vai da
       face de dentro da perna da ponta do braço até a outra tábua no canto, encostada na face de fora das pernas (12,3 cm da borda) */
    const t = 0.018, fT = -L2 + bF + vF, fimP = L2 - 0.052 - 0.025;
    /* [275ª] "a perna cilíndrica fica do lado de dentro das tábuas em 'L'" (antes ficava por fora): encostada (2 mm) na face de dentro das duas
       tábuas; o anel de cima (Ø 12,5 cm) passa por cima delas, ENCAIXADO num recorte da borda de cima das tábuas (fotos) */
    /* [278ª] "o prato deve ficar embaixo do tampo e rente a ele, não dentro do tampo": o tampo tem bisel de 3 mm (a face de baixo fica em
       yT − 3 mm), e o prato (3 mm) ficava entre yT − 3 mm e yT, ou seja, DENTRO do tampo. Agora o prato vai de yI − 3 mm a yI (yI = face de
       baixo do tampo), encostado nela, e as partes do prato que avançam sobre as tábuas em L abrem o recorte nelas nessa faixa (as tábuas
       continuam até o tampo fora do recorte). */
    const rD = 0.0625, rC = 0.0325, xcil = fT + t + rC + 0.002, zcil = xcil, eD = 0.003, yI = yT - 0.003, yD = yI - eD;
    const wN = Math.sqrt(rD * rD - (zcil - (fT + t)) ** 2) + 0.002;   /* meia largura do recorte, na face de dentro da tábua */
    M.box(fT, fimP, yT - 0.35, yD, fT, fT + t, bege, { tinta: true });
    M.box(xcil + wN, fimP, yD, yT, fT, fT + t, bege, { tinta: true });
    M.box(fT, fT + t, yT - 0.35, yD, fT + t, fimP, bege, { tinta: true });
    M.box(fT, fT + t, yD, yT, zcil + wN, fimP, bege, { tinta: true });
    /* [271ª] sem as duas chapas menores que fechavam o canto: o pé cilíndrico fica à vista, com as duas tábuas compridas do canto */
    M.cilV(xcil, yD, yI - 0.0002, zcil, rD, met); M.cilV(xcil, 0.015, yD, zcil, rC, met); M.cilV(xcil, 0, 0.015, zcil, 0.02, preto);   /* prato, cilindro, regulador */
  }

  // ═══════════════════════════════ MESA 15 ("Mesa 3") ═══════════════════════════════
  /* tampo 61 × 45,5 × 1,9, topo a 66,3; abertura no meio do tampo 40 × 3,5 (pontas em meio-círculo de 3,5); pé 3 × 2 × 40,5 com barra
   * igual rente ao tampo, alinhada; reguladores de 0,8 cm; perna a 10,3 cm da parte de trás; tábua de trás 53,9 × 2 × 20 rente ao tampo,
   * encostada nas pernas, centrada, com recortes de 5 × 3,2 nos cantos de cima. */
  const M15 = { w: 0.61, d: 0.455, h: 0.663 };
  function mesa15(P, c) {
    const { K, cor, T } = c, M = mk(P, c, M15.w, M15.h, M15.d), H = 0.663, e = 0.019;
    const branco = K.plastico(cor || 0xf0efe9, 0.45), borda = K.plastico(0x1c1c1e, 0.4), preto = K.pintado(0x17181a), tabua = K.plastico(0xe9e8e2, 0.5);
    /* tampo com a abertura (shape com furo) + borda preta */
    { const s = new T.Shape(), w = 0.61 * M.sx, d = 0.455 * M.sz; s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
      const f = new T.Path(), r = 0.0175 * Math.min(M.sx, M.sz), L = 0.40 * M.sx; f.moveTo(-L / 2 + r, -r); f.lineTo(L / 2 - r, -r); f.absarc(L / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false); f.lineTo(-L / 2 + r, r); f.absarc(-L / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false); s.holes.push(f);
      P.extrudar(s, e * M.sy, 0, (H - e / 2) * M.sy, 0, branco, { rx: -Math.PI / 2, tinta: true }); }
    const W2 = 0.305, D2 = 0.2275;
    M.box(-W2 - 0.002, W2 + 0.002, H - e, H, D2, D2 + 0.002, borda); M.box(-W2 - 0.002, W2 + 0.002, H - e, H, -D2 - 0.002, -D2, borda); M.box(-W2 - 0.002, -W2, H - e, H, -D2, D2, borda); M.box(W2, W2 + 0.002, H - e, H, -D2, D2, borda);
    const yT = H - e, xi = 0.539 / 2, zPt = -D2 + 0.103;                 /* face interna das pernas; face de trás da perna */
    [-1, 1].forEach((s) => {
      const x0 = s > 0 ? xi : -xi - 0.02, x1 = x0 + 0.02;
      M.box(x0, x1, 0.008, 0.038, -0.2025, 0.2025, preto);                                           /* pé 3 × 2 × 40,5 */
      [-0.19, 0.19].forEach((z) => M.cilV((x0 + x1) / 2, 0, 0.008, z, 0.009, K.plastico(0x111111)));  /* reguladores 0,8 cm */
      M.box(x0, x1, yT - 0.03, yT, -0.2025, 0.2025, preto);                                          /* barra rente ao tampo */
      M.box(x0, x1, 0.038, yT - 0.03, zPt, zPt + 0.03, preto);                                       /* perna (3 × 2) */
    });
    /* tábua de trás com recortes de 5 × 3,2 nos cantos de cima */
    const hT = 0.20, wT = 0.539, z0 = zPt - 0.02;
    perfilXY(P, c, M, [[-wT / 2, yT - hT], [wT / 2, yT - hT], [wT / 2, yT - 0.032], [wT / 2 - 0.05, yT - 0.032], [wT / 2 - 0.05, yT], [-wT / 2 + 0.05, yT], [-wT / 2 + 0.05, yT - 0.032], [-wT / 2, yT - 0.032]], z0 + 0.01, 0.02, tabua);
  }

  // ═══════════════════════════════ CADEIRAS ═══════════════════════════════
  const vinilPreto = (K) => K.plastico(0x141416, 0.42);
  /* Cadeira giratória preta de courvin (a "Cadeira 1"): assento 40 × 40 com o fundo a 45,5 cm; encosto 36,5 × 23,5; base de 5 pontas com
   * hastes de 27,5 cm; 2 hastes cromadas de 2 × 2 ligando assento e encosto — 37,8 cm de fora a fora embaixo do assento e 34,5 na ponta do
   * encosto, abrindo para baixo; a haste termina 8 cm abaixo do topo do encosto. */
  /** [271ª] polilinha com os cantos arredondados (raio r): trechos retos + curva fechada (quadrática) em cada vértice interno */
  function cantoCurvo(pts, r) {
    const out = [pts[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (v) => Math.hypot(v[0], v[1], v[2]);
    for (let i = 1; i < pts.length - 1; i++) {
      const A = pts[i - 1], B = pts[i], C = pts[i + 1], dA = sub(A, B), dC = sub(C, B), lA = len(dA), lC = len(dC);
      const ang = Math.acos(Math.max(-1, Math.min(1, (dA[0] * dC[0] + dA[1] * dC[1] + dA[2] * dC[2]) / (lA * lC || 1)))), t = Math.min(lA * 0.45, lC * 0.45, r / Math.tan(Math.max(0.05, ang) / 2));
      const P0 = B.map((v, k) => v + dA[k] / lA * t), P2 = B.map((v, k) => v + dC[k] / lC * t);
      for (let j = 0; j <= 8; j++) { const u = j / 8; out.push(P0.map((v, k) => (1 - u) * (1 - u) * v + 2 * (1 - u) * u * B[k] + u * u * P2[k])); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  const CG1 = { w: 0.58, d: 0.62, h: 0.865 };   /* a estrela de 5 pontas é mais estreita em x que em z */
  function cadeira1(P, c) {
    const { K, W, H, D } = c, sx = W / CG1.w, sy = H / CG1.h, sz = D / CG1.d, cromo = K.cromo(), preto = K.plastico(0x1a1b1d, 0.5), vin = vinilPreto(K);
    const yS = 0.455, eS = 0.08, yE0 = yS + eS + 0.1, hE = 0.235, eE = 0.06, zE = -0.2 - 0.045;
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, R = 0.275 * Math.min(sx, sz), x = Math.sin(a) * R, z = Math.cos(a) * R;
      P.caixa(0.035, 0.03, R, x / 2, 0.08, z / 2, cromo, { ry: a, r: 0.008 });
      P.cil(0.024, 0.024, 0.022, x, 0.03, z, K.borracha(), { rz: Math.PI / 2, ry: a }); P.cil(0.007, 0.007, 0.03, x, 0.058, z, K.metal(0x333539)); }
    P.cil(0.04, 0.05, 0.05, 0, 0.095, 0, preto); P.cil(0.024, 0.024, (yS - 0.17) * sy, 0, (0.12 + (yS - 0.17) * sy / 2), 0, preto);
    P.caixa(0.22 * sx, 0.035 * sy, 0.22 * sz, 0, (yS - 0.02) * sy, 0, K.metal(0x7a7f85, 0.4));         /* mecanismo */
    P.caixa(0.40 * sx, eS * sy, 0.40 * sz, 0, (yS + eS / 2) * sy, 0, vin, { r: 0.03, chanfro: 0.02, tinta: true });   /* assento */
    P.caixa(0.365 * sx, hE * sy, eE * sz, 0, (yE0 + hE / 2) * sy, zE * sz, vin, { r: 0.03, chanfro: 0.02, tinta: true });   /* encosto */
    /* hastes cromadas: sob o assento (frente→trás) e subindo atrás do encosto, abrindo para baixo */
    [-1, 1].forEach((s) => {
      const xb = s * (0.378 / 2 - 0.01), xt = s * (0.345 / 2 - 0.01), yb = yS - 0.012, zf = 0.12, zb = -0.19, yTop = yE0 + hE - 0.08, zTop = zE - eE / 2 - 0.012;
      /* [271ª] "As hastes que ligam o assento ao encosto são retas nessas partes e a curva é mais fechada": trecho RETO sob o assento
         (frente → trás), curva fechada (raio 3,5 cm) logo atrás do assento e trecho RETO subindo atrás do encosto */
      const cv = cantoCurvo([[xb, yb, zf], [xb, yb, zTop + 0.02], [xt, yTop, zTop]], 0.035);
      P.tubo(cv.map(([x, y, z]) => [x * sx, y * sy, z * sz]), 0.011, cromo, { curvo: false, seg: 8 }); void zb;
    });
  }
  /* Cadeira fixa preta (a "Cadeira 2"): estrutura de tubo 2 × 2 preto, assento 40 × 40, encosto 24 × 40; pernas a 38,2 cm de fora a fora
   * (esquerda-direita) e uma haste esquerda-direita embaixo, de 34,3 cm entre as hastes laterais. */
  const CG2 = { w: 0.40, d: 0.46, h: 0.81 };
  function cadeira2(P, c) {
    const { K, W, H, D } = c, M = mk(P, c, CG2.w, CG2.h, CG2.d), preto = K.pintado(0x161719), vin = vinilPreto(K), t = 0.02;
    const xL = 0.382 / 2 - t / 2, yS = 0.45, zf = 0.17, zb = -0.17;
    [-1, 1].forEach((s) => {
      const x = s * xL;
      M.box(x - t / 2, x + t / 2, 0, yS, zf - t / 2, zf + t / 2, preto);                                     /* perna da frente */
      M.box(x - t / 2, x + t / 2, yS - t, yS, zb, zf, preto);                                              /* haste lateral sob o assento */
      /* perna de trás: sai do assento, desce um pouco inclinada para trás e sobe até o encosto */
      P.tubo([[x * M.sx, 0.005 * M.sy, (zb - 0.06) * M.sz], [x * M.sx, (yS - t) * M.sy, zb * M.sz], [x * M.sx, (yS + 0.36) * M.sy, (zb - 0.035) * M.sz]], 0.011, preto, { curvo: false, seg: 6 });
      M.boxC(x, 0.004, zb - 0.06, 0.024, 0.008, 0.03, K.borracha()); M.boxC(x, 0.004, zf, 0.024, 0.008, 0.024, K.borracha());   /* ponteiras */
    });
    M.box(-0.343 / 2, 0.343 / 2, 0.12, 0.14, zf - t / 2, zf + t / 2, preto);                               /* haste esquerda-direita embaixo */
    M.box(-0.343 / 2, 0.343 / 2, yS - t, yS, zb, zb + t, preto);
    P.caixa(0.40 * M.sx, 0.075 * M.sy, 0.40 * M.sz, 0, (yS + 0.0375) * M.sy, 0.005 * M.sz, vin, { r: 0.03, chanfro: 0.02, tinta: true });
    P.caixa(0.40 * M.sx, 0.24 * M.sy, 0.055 * M.sz, 0, (yS + 0.12 + 0.12) * M.sy, (zb - 0.035) * M.sz, vin, { r: 0.03, chanfro: 0.02, rx: -0.08, tinta: true });
  }

  // ═══════════════════════════════ QUADRO BRANCO ═══════════════════════════════
  /* 120 × 106 × 4,8 cm com moldura de madeira de 3 cm (entra 4 cm até o quadro branco), a 104 cm do chão; em cima, mais 11 cm de faixa
   * (3 cm de espessura, traseira alinhada com a do quadro) com a haste de 4 × 3 cm no alto. */
  const QB = { w: 1.20, d: 0.048, h: 1.17 };
  function quadroMadeira(P, c) {
    const { K } = c, M = mk(P, c, QB.w, QB.h, QB.d), mad = K.madeira(0xa05a2a), branco = K.brilho(0xf6f7f8), D = 0.048, zB = -D / 2;
    const Hq = 1.06, m = 0.03;
    M.box(-0.6 + m, 0.6 - m, m, Hq - m, zB, zB + 0.008, branco, { parte: 'superficie' });               /* superfície branca (4 cm abaixo da moldura) */
    M.box(-0.6, 0.6, 0, m, zB, zB + D, mad); M.box(-0.6, 0.6, Hq - m, Hq, zB, zB + D, mad);
    M.box(-0.6, -0.6 + m, m, Hq - m, zB, zB + D, mad); M.box(0.6 - m, 0.6, m, Hq - m, zB, zB + D, mad);
    /* faixa de cima: 11 cm, 3 cm de espessura (estimado: frente branca de 2 cm), haste 4 × 3 no alto */
    M.box(-0.585, 0.585, Hq, Hq + 0.08, zB, zB + 0.02, branco);   /* [221ª] entre as laterais de madeira (antes ia até a ponta: face coplanar com a madeira = Z-fighting) */
    M.box(-0.6, -0.585, Hq, Hq + 0.08, zB, zB + 0.03, mad); M.box(0.585, 0.6, Hq, Hq + 0.08, zB, zB + 0.03, mad);
    M.box(-0.6, 0.6, Hq + 0.08, Hq + 0.11, zB, zB + 0.04, mad);
    [[-0.1, 0x2563eb], [0.12, 0xdc2626], [0.25, 0xf59e0b]].forEach(([x, cc]) => M.boxC(x, Hq + 0.11 + 0.005, zB + 0.03, 0.03, 0.01, 0.015, K.plastico(cc)));   /* ímãs na haste */
  }

  // ═══════════════════════════════ ARMÁRIO PEQUENO ═══════════════════════════════
  /* 55 × 45,2 × 75 cm (laterais), topo a 69 cm; estante de baixo a 11 cm; espessuras de 1,9 cm; fundo de 1,9 cm recuado 2 cm; trilhos das
   * gavetas com a frente de madeira 1,9 × 4,7 a 37 e 50,8 cm do chão; gavetas: frente 52 × 0,9 × 12,8 e caixa 50,8 × 40,4 × 11,3 (fundo a
   * 0,8 cm de baixo e 10,3 de cima); puxador em U de 7,5 cm, 3 cm para fora, haste Ø 1 cm. */
  const AP = { w: 0.55, d: 0.452, h: 0.75 };
  function armarioPequeno(P, c) {
    const { K, cor, obj } = c, M = mk(P, c, AP.w, AP.h, AP.d), mad = K.madeira(cor || 0x8e4c1c /* [334ª] "ajuste a sua textura padrão pela foto 'armário pequeno de madeira.jpg'" — madeira cor de mel */), madI = K.madeira(0x9a6a3c, 'mdf'), metal = K.metal(0x2a2b2e, 0.45);
    const W2 = 0.275, D2 = 0.226, e = 0.019, xi0 = -W2 + e, xi1 = W2 - e;
    M.box(-W2, -W2 + e, 0, 0.75, -D2, D2, mad, { tinta: true }); M.box(W2 - e, W2, 0, 0.75, -D2, D2, mad, { tinta: true });   /* laterais até 75 */
    M.box(xi0, xi1, 0.69 - e, 0.69, -D2 + 0.02, D2, mad, { tinta: true });                                 /* tampo a 69 */
    M.box(xi0, xi1, 0.11 - e, 0.11, -D2 + 0.02, D2, mad, { tinta: true });                                 /* estante de baixo a 11 */
    M.box(xi0, xi1, 0, 0.75, -D2 + 0.02, -D2 + 0.02 + e, madI);                                            /* fundo recuado 2 cm */
    [0.37, 0.508].forEach((y) => { M.box(xi0, xi1, y - 0.047, y, D2 - e, D2, mad); [-1, 1].forEach((s) => M.box(s > 0 ? xi1 - 0.012 : xi0, s > 0 ? xi1 : xi0 + 0.012, y - 0.02, y, -D2 + 0.04, D2 - e, madI)); });   /* travessas da frente + corrediças */
    if (obj && obj.semGavetas) return;
    /* [222ª] cada gaveta é uma parte móvel (desliza 30 cm; guarda objetos). O antigo "gavetasAbertas" abria só a de cima — vale como legado. */
    [0.37, 0.508].forEach((y, i) => {
      const zf = D2, wf = 0.52, hf = 0.128, bw0 = 0.508, bd0 = 0.404;
      P.sub(0, 0, 0, { movel: { chave: 'gaveta:' + i, tipo: 'gaveta', curso: [0, 0, 0.30 * M.sz], legado: i === 1 && !!(obj && obj.gavetasAbertas), interior: [(-bw0 / 2 + 0.012) * M.sx, (bw0 / 2 - 0.012) * M.sx, (y + 0.017) * M.sy, (y + 0.117) * M.sy, (zf - bd0 + 0.012) * M.sz, zf * M.sz] } }, (Q) => {
      const M = mk(Q, c, AP.w, AP.h, AP.d);
      M.box(-wf / 2, wf / 2, y, y + hf, zf, zf + 0.009, mad, { tinta: true });                              /* frente 52 × 12,8 × 0,9 */
      const bw = 0.508, bd = 0.404, bh = 0.113, z1 = zf, z0 = z1 - bd;
      M.box(-bw / 2, -bw / 2 + 0.012, y + 0.004, y + 0.004 + bh, z0, z1, madI); M.box(bw / 2 - 0.012, bw / 2, y + 0.004, y + 0.004 + bh, z0, z1, madI);
      M.box(-bw / 2, bw / 2, y + 0.004, y + 0.004 + bh, z0, z0 + 0.012, madI);
      M.box(-bw / 2 + 0.012, bw / 2 - 0.012, y + 0.004 + 0.008, y + 0.004 + 0.008 + 0.005, z0 + 0.012, z1, madI);   /* fundo da gaveta a 0,8 cm de baixo */
      /* puxador em U: 7,5 cm de fora a fora, 3 cm para fora, Ø 1 cm */
      const yp = y + hf / 2, zp = zf + 0.009;
      M.box(-0.0375, 0.0375, yp - 0.005, yp + 0.005, zp + 0.02, zp + 0.03, metal);
      [-1, 1].forEach((s) => M.box(s * 0.0375 - (s > 0 ? 0.01 : 0), s * 0.0375 + (s < 0 ? 0.01 : 0), yp - 0.005, yp + 0.005, zp, zp + 0.03, metal));
      });
    });
  }

  function addModelos(tipo, modelos) { const d = REG[tipo]; if (!d) return; Object.assign(d.modelos, modelos); }
  addModelos('mesa', {
    real_mesa13: { rotulo: 'Mesa 13 — madeira, laminado branco 76,5 × 50 cm com moldura de 3 cm, pés em T', info: 'Topo a 73,1 cm; perfil da sapata estimado pela foto', w: M13.w, d: M13.d, h: M13.h, build: mesa13 },
    real_mesa14: { rotulo: 'Mesa 14 — em L bege 136,5 × 136,5 cm (braços de 60,5), pé cilíndrico no canto', info: 'Topo a 74,5 cm; tábuas do canto estimadas pela foto', w: M14.w, d: M14.d, h: M14.h, build: mesa14, vazio: (lx, lz, W, D) => lx > -W / 2 + 0.605 * W / 1.365 && lz > -D / 2 + 0.605 * D / 1.365 },
    real_mesa15: { rotulo: 'Mesa 15 — mesinha 61 × 45,5 cm, tampo branco com abertura, estrutura preta', info: 'Topo a 66,3 cm; reguladores de 0,8 cm', w: M15.w, d: M15.d, h: M15.h, build: mesa15 },
  });
  addModelos('cadeira', {
    real_giratoria_preta: { rotulo: 'Cadeira giratória de courvin preto — assento 40 × 40, hastes cromadas, base de 5 pontas', info: 'Fundo do assento a 45,5 cm; encosto 36,5 × 23,5', w: CG1.w, d: CG1.d, h: CG1.h, build: cadeira1 },
    real_fixa_preta: { rotulo: 'Cadeira fixa de courvin preto — estrutura de tubo 2 × 2 cm, assento 40 × 40', info: 'Pernas a 38,2 cm de fora a fora; encosto 24 × 40', w: CG2.w, d: CG2.d, h: CG2.h, build: cadeira2 },
  });
  addModelos('quadro', {
    real_madeira_120: { rotulo: 'Quadro branco com moldura de madeira 120 × 106 cm (+ faixa de 11 cm em cima)', info: 'Borda de baixo a 104 cm do chão; moldura de 3 cm', w: QB.w, d: QB.d, h: QB.h, y0: 1.04, build: quadroMadeira },
  });
  addModelos('armario', {
    real_armario_pequeno: { rotulo: 'Armário pequeno de madeira — 55 × 45,2 × 75 cm, 2 gavetas removíveis e estante embaixo', info: 'Tampo a 69 cm; estante a 11 cm', w: AP.w, d: AP.d, h: AP.h, build: armarioPequeno, temGavetas: true },
  });

  /* painel "🗄️ Gavetas" (armário pequeno) — juntado ao painel extra que o tipo já tiver */
  const d = REG.armario;
  if (d) {
    const h0 = d.painelExtra, w0 = d.wireExtra, modeloAtual = (obj) => d.modelos[OD.modeloDe(obj)];
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + ((modeloAtual(obj) || {}).temGavetas ? '<div class="map-panel-section"><div class="map-panel-section-title">🗄️ Gavetas</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Desmarque para retirar as 2 gavetas"><input type="checkbox" id="od-gav-col" style="width:auto"' + (obj.semGavetas ? '' : ' checked') + '><span>Gavetas colocadas</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="od-gav-ab" style="width:auto"' + (obj.gavetasAbertas ? ' checked' : '') + (obj.semGavetas ? ' disabled' : '') + '><span>Gaveta de cima aberta</span></label></div>' : '');
    d.wireExtra = (panel, obj, ctx, salvar) => {
      if (w0) w0(panel, obj, ctx, salvar);
      const a = panel.querySelector('#od-gav-col'), b = panel.querySelector('#od-gav-ab');
      if (a) a.addEventListener('change', () => { salvar({ semGavetas: a.checked ? undefined : true }); if (b) b.disabled = !a.checked; });
      if (b) b.addEventListener('change', () => salvar({ gavetasAbertas: b.checked ? true : undefined, abertos: Object.assign({}, obj.abertos || {}, { 'gaveta:0': b.checked, 'gaveta:1': b.checked }) }));   /* [222ª] as 2 gavetas (cada uma também abre sozinha com E) */
    };
  }
  window.MobiliarioReal2 = { mesa13, mesa14, mesa15, cadeira1, cadeira2, quadroMadeira, armarioPequeno, M13, M14, M15, CG1, CG2, QB, AP };
})();
