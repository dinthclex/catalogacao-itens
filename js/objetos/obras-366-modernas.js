/* js/objetos/obras-366-modernas.js — [366ª, lote 9] OBRAS DOS SÉCULOS XIX A XXI: Torre Eiffel, Golden Gate, Empire State, Ópera de
 * Sydney, Catedral de Brasília, Viaduto de Millau, Burj Khalifa, Ponte Hong Kong–Zhuhai–Macau (trecho) e Sphere (Las Vegas).
 * 3 níveis de detalhe cada (js/objetos/obras-366-base.js). Medidas: nota de pesquisa 245. */
(function () {
  'use strict';
  const O = window.Obras366; if (!O) return;
  const TAU = Math.PI * 2;
  const interp = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [x0, y0] = P[i - 1], [x1, y1] = P[i], t = (x - x0) / (x1 - x0), s = t * t * (3 - 2 * t); return y0 + (y1 - y0) * (0.35 * t + 0.65 * s); } return P[P.length - 1][1]; };
  const quad = (Q, mat, a, b, c, d) => { const T = Q.T, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); const u = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); const w = u(a, b), h = u(a, d); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, w / 4, 0, w / 4, h / 4, 0, 0, w / 4, h / 4, 0, h / 4], 2)); g.computeVertexNormals(); Q.add(g, mat, 0, 0, 0); };

  /* ═════════════ TORRE EIFFEL ═════════════
     300 m na inauguração (330 m hoje com antenas); base de 124,9 m (pilares de ~25 m e 74,9 m entre eles); 1º andar a 57,6 m, 2º a
     115,7 m, 3º a 276 m; 18.038 peças de ferro pudlado e ~2,5 milhões de rebites; arcos decorativos entre os pilares. A curva dos pilares
     segue o momento do vento. Nível 0: banzos e travamentos em X de verdade; níveis 1/2: as faces dos pilares com a treliça desenhada numa
     textura recortada (alphaTest). */
  const EF = { W: [[0, 62.45], [57.6, 35.5], [115.7, 20.5], [200, 11.5], [276, 8.25], [300, 4.2], [312, 1.6]], I: [[0, 37.5], [57.6, 15.5], [115.7, 2.5]] };
  function eiffel(Q, c, nv) {
    const { K } = c, fe = K.pintado(0x5b4636), tre = nv === 2 ? (() => { const m = fe.clone(); m.side = c.T.DoubleSide; return m; })() : O.M(c, 'trelica'),   /* de muito longe a treliça vira silhueta cheia (o recorte sumiria nos mipmaps) */ piso = O.M(c, 'concreto'), vid = K.vidro(0x9fc3d6, 0.45), W = (y) => interp(EF.W, y), I = (y) => interp(EF.I, y);
    const nS = nv === 0 ? 24 : nv === 1 ? 8 : 4, ys = Array.from({ length: nS + 1 }, (_, i) => 115.7 * i / nS);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
      const cant = (y) => [[sx * I(y), sz * I(y)], [sx * W(y), sz * I(y)], [sx * W(y), sz * W(y)], [sx * I(y), sz * W(y)]];
      for (let i = 0; i < nS; i++) {
        const y0 = ys[i], y1 = ys[i + 1], A = cant(y0), B = cant(y1);
        if (nv === 0) {
          for (let k = 0; k < 4; k++) { O.barra(Q, fe, [A[k][0], y0, A[k][1]], [B[k][0], y1, B[k][1]], 1.3); const k2 = (k + 1) % 4; O.barra(Q, fe, [A[k][0], y0, A[k][1]], [B[k2][0], y1, B[k2][1]], 0.45); O.barra(Q, fe, [A[k2][0], y0, A[k2][1]], [B[k][0], y1, B[k][1]], 0.45); if (i % 3 === 0) O.barra(Q, fe, [A[k][0], y0, A[k][1]], [A[k2][0], y0, A[k2][1]], 0.6); }
        } else for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; quad(Q, tre, [A[k][0], y0, A[k][1]], [A[k2][0], y0, A[k2][1]], [B[k2][0], y1, B[k2][1]], [B[k][0], y1, B[k][1]]); }
      }
    });
    /* fuste único acima do 2º andar */
    const nT = nv === 0 ? 20 : nv === 1 ? 6 : 3, yt = Array.from({ length: nT + 1 }, (_, i) => 115.7 + (300 - 115.7) * i / nT);
    for (let i = 0; i < nT; i++) { const y0 = yt[i], y1 = yt[i + 1], w0 = W(y0), w1 = W(y1), A = [[w0, w0], [w0, -w0], [-w0, -w0], [-w0, w0]], B = [[w1, w1], [w1, -w1], [-w1, -w1], [-w1, w1]];
      for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; if (nv === 0) { O.barra(Q, fe, [A[k][0], y0, A[k][1]], [B[k][0], y1, B[k][1]], 1.0); O.barra(Q, fe, [A[k][0], y0, A[k][1]], [B[k2][0], y1, B[k2][1]], 0.35); O.barra(Q, fe, [A[k2][0], y0, A[k2][1]], [B[k][0], y1, B[k][1]], 0.35); } else quad(Q, tre, [A[k][0], y0, A[k][1]], [A[k2][0], y0, A[k2][1]], [B[k2][0], y1, B[k2][1]], [B[k][0], y1, B[k][1]]); } }
    /* arcos decorativos da base (um em cada face) */
    if (nv <= 1) [0, 1, 2, 3].forEach((f) => { const pts = []; for (let i = 0; i <= (nv === 0 ? 16 : 6); i++) { const t = i / (nv === 0 ? 16 : 6), u = -1 + 2 * t, yy = 17 + 22 * Math.sqrt(Math.max(0, 1 - u * u)), x = u * I(yy) * 0.98, z = W(yy) * 0.92 * 0 + (I(yy) + (W(yy) - I(yy)) * 0.15); pts.push(f % 2 ? [(f === 1 ? 1 : -1) * z, yy, x] : [x, yy, (f === 0 ? 1 : -1) * z]); } for (let i = 0; i < pts.length - 1; i++) O.barra(Q, fe, pts[i], pts[i + 1], nv === 0 ? 1.4 : 1.8); });
    /* 1º andar (anel com o vazio central e o vidro), 2º andar, 3º andar fechado, topo e antenas */
    const w1 = W(57.6) + 1.5, w2 = W(115.7) + 1, w3 = W(276) + 0.5;
    O.prisma(Q, piso, [[-w1, -w1], [w1, -w1], [w1, w1], [-w1, w1]], 57.0, 57.8, [[[-12, -12], [12, -12], [12, 12], [-12, 12]]]);
    [-1, 1].forEach((s) => { Q.caixa(2 * w1, 4.5, 0.6, 0, 60.2, s * w1, fe, { semArred: true }); Q.caixa(0.6, 4.5, 2 * w1, s * w1, 60.2, 0, fe, { semArred: true }); });
    if (nv <= 1) { Q.caixa(30, 4, 8, 0, 59.8, -w1 + 5, vid, { semArred: true }); Q.caixa(8, 4, 30, w1 - 5, 59.8, 0, vid, { semArred: true }); Q.add(new Q.T.PlaneGeometry(24, 24).rotateX(-Math.PI / 2), K.vidro(0xbfe3f0, 0.25), 0, 57.4, 0); }
    Q.caixa(2 * w2, 0.8, 2 * w2, 0, 115.3, 0, piso, { semArred: true }); [-1, 1].forEach((s) => { Q.caixa(2 * w2, 1.2, 0.2, 0, 116.3, s * w2, fe, { semArred: true }); Q.caixa(0.2, 1.2, 2 * w2, s * w2, 116.3, 0, fe, { semArred: true }); });
    if (nv <= 1) Q.caixa(2 * w2 - 12, 4, 2 * w2 - 12, 0, 117.8, 0, vid, { semArred: true });
    Q.caixa(2 * w3, 0.6, 2 * w3, 0, 275.7, 0, piso, { semArred: true }); Q.caixa(2 * w3 - 2, 6, 2 * w3 - 2, 0, 279, 0, vid, { semArred: true }); Q.caixa(2 * w3, 0.5, 2 * w3, 0, 282.2, 0, fe, { semArred: true });
    Q.caixa(7, 3.2, 7, 0, 284, 0, K.plastico(0xd7cfc0, 0.6), { semArred: true });
    Q.cil(1.6, 2.4, 16, 0, 292, 0, fe, { seg: 8 }); Q.cil(0.5, 1.2, 14, 0, 307, 0, K.plastico(0xe5e5e5, 0.5), { seg: 8 }); Q.cil(0.25, 0.4, 16, 0, 322, 0, K.plastico(0xd04a3a, 0.5), { seg: 6 });
    if (nv === 0) { Q.esfera(0.8, 0, 300.5, 0, K.emissor(0xfff1b8, 2), { seg: 10 }); [-1, 1].forEach((s) => O.escada(Q, fe, s * 50, 0, s * 50, s > 0 ? Math.PI * 1.25 : Math.PI * 0.25, 2.2, 40, 0.18, 0.22)); }
    Q.caixa(130, 0.15, 130, 0, 0.08, 0, O.M(c, 'grama'), { semArred: true });
  }
  O.obra('torre-eiffel366', { rotulo: 'Torre Eiffel (Paris, 1889) — 330 m, base de 124,9 m, 3 andares, treliça de ferro pudlado', icone: '🗼', estudo: 'eiffel',
    docs: { r: 'Torre Eiffel (Gustave Eiffel; Koechlin, Nouguier e Sauvestre), 1887–1889, 18.038 peças e ~2,5 milhões de rebites.', u: 'Os 3 andares têm piso para andar (o 1º com o vazio central e o piso de vidro). 🎥 no painel: 1º andar, 2º andar e o topo. De longe, a treliça vira faces com a textura recortada (muito mais leve).' },
    modelos: { atual: { rotulo: 'Hoje (330 m com antenas)', w: 131, d: 131, h: 330, raio: 70, gerar: eiffel,
      visitas: [['1º andar (piso de vidro)', [0, 59.4, -24], [0, 40, 0]], ['2º andar', [-16, 117.5, -16], [80, 60, 80]], ['Topo (3º andar)', [-9, 277.6, 0], [-200, 150, 0]], ['Sob a torre', [0, 1.7, -55], [0, 80, 0]]] } } });

  /* ═════════════ GOLDEN GATE ═════════════
     2.737 m; vão central de 1.280 m (o maior do mundo de 1937 a 1964), vãos laterais de 343 m; torres de 227 m acima da água; tabuleiro a
     67 m, 27,4 m de largura (6 faixas), treliça de enrijecimento de 7,6 m; cabos de 0,92 m (27.572 fios) a 27,4 m um do outro, pendurais a
     cada 15,2 m; ancoragens de concreto; "laranja internacional". Água em y = 0. */
  function golden(Q, c, nv) {
    const { K } = c, lar = K.pintado(0xc0362c), conc = O.M(c, 'concretoEsc'), yD = 67, xT = 640, xA = 1000, xE = 1368, zc = 13.7;
    Q.caixa(2 * xE, 0.2, 420, 0, -0.1, 0, O.agua(c), { semArred: true });
    [-1, 1].forEach((s) => { O.prisma(Q, O.M(c, 'grama'), [[s * xA - s * 60, -210], [s * xE, -210], [s * xE, 210], [s * xA - s * 60, 210]].map(([x, z]) => s > 0 ? [x, z] : [x, -z]), 0, 40); Q.caixa(60, 55, 70, s * (xA + 30), 27.5 + 40, 0, conc, { semArred: true }); });
    /* tabuleiro: laje com 6 faixas, calçadas, treliça */
    const asf = O.asfaltoFaixas(c, 19.4, 6);
    Q.caixa(2 * xE, 0.5, 19.4, 0, yD - 0.25, 0, asf, { semArred: true }); [-1, 1].forEach((s) => { Q.caixa(2 * xE, 0.4, 3.0, 0, yD - 0.1, s * 11.2, conc, { semArred: true }); Q.caixa(2 * xE, 1.2, 0.15, 0, yD + 0.7, s * 12.7, lar, { semArred: true }); });
    const passo = nv === 0 ? 7.6 : nv === 1 ? 30.4 : 0;
    [-1, 1].forEach((s) => { Q.caixa(2 * xE, 0.8, 0.8, 0, yD - 0.9, s * zc, lar, { semArred: true }); Q.caixa(2 * xE, 0.8, 0.8, 0, yD - 7.6, s * zc, lar, { semArred: true }); if (passo) for (let x = -xE; x < xE - 1; x += passo) { O.barra(Q, lar, [x, yD - 7.6, s * zc], [x + passo / 2, yD - 0.9, s * zc], 0.45); O.barra(Q, lar, [x + passo / 2, yD - 0.9, s * zc], [x + passo, yD - 7.6, s * zc], 0.45); } });
    if (nv === 0) for (let x = -xE; x < xE; x += 15.2) O.barra(Q, lar, [x, yD - 7.6, -zc], [x, yD - 7.6, zc], 0.4);
    /* torres: 2 pernas com recuos e 4 travessas em portal acima do tabuleiro */
    [-1, 1].forEach((s) => { const x = s * xT;
      [-1, 1].forEach((k) => { [[0, 70, 10, 16], [70, 140, 9, 14], [140, 190, 8, 12], [190, 227, 7, 10]].forEach(([y0, y1, a, b]) => Q.caixa(b, y1 - y0, a, x, (y0 + y1) / 2, k * (zc + 1.6), lar, { semArred: true })); });
      [[yD + 26, 7], [yD + 70, 6], [yD + 113, 6], [yD + 152, 7]].forEach(([y, h]) => { Q.caixa(8, h, 2 * zc + 3, x, y, 0, lar, { semArred: true }); if (nv === 0) for (let i = 0; i < 3; i++) Q.caixa(8.2, h * 0.7, 1.0, x, y, -zc + 6 + i * 7.7, K.pintado(0x8f2a22), { semArred: true }); });
      Q.caixa(30, 12, 70, x, 6, 0, conc, { semArred: true }); if (nv === 0) [-1, 1].forEach((k) => Q.caixa(8, 3, 4, x, 228.5, k * zc, lar, { semArred: true }));
    });
    /* cabos principais (parábolas) e pendurais */
    const nC = nv === 0 ? 64 : nv === 1 ? 24 : 10, yS = 227, yM = yD + 2.2;
    const cabo = (x) => { const ax = Math.abs(x); if (ax <= xT) return yM + (yS - yM) * (x / xT) ** 2; const t = (ax - xT) / (xA - xT); return yS + (yD + 6 - yS) * t + 22 * t * (1 - t) * -1; };
    [-1, 1].forEach((k) => { const pts = []; for (let i = 0; i <= nC; i++) { const x = -xA + 2 * xA * i / nC; pts.push([x, cabo(x), k * zc]); } for (let i = 0; i < pts.length - 1; i++) O.cabo(Q, lar, pts[i], pts[i + 1], 0.46, nv === 0 ? 8 : 5);
      const dP = nv === 0 ? 15.2 : nv === 1 ? 45.6 : 0; if (dP) for (let x = -xA + dP; x < xA; x += dP) if (Math.abs(Math.abs(x) - xT) > 4) O.cabo(Q, lar, [x, cabo(x), k * zc], [x, yD, k * zc], 0.08, 4); });
    if (nv === 0) { const lamp = K.emissor(0xffd38a, 1.6); for (let x = -xE + 25; x < xE; x += 50) [-1, 1].forEach((k) => { Q.cil(0.1, 0.12, 7, x, yD + 3.5, k * 12.4, lar, { seg: 6 }); Q.esfera(0.3, x, yD + 7, k * 12.0, lamp, { seg: 6 }); }); }
  }
  O.obra('golden-gate366', { rotulo: 'Ponte Golden Gate (São Francisco, 1937) — 2.737 m, vão de 1.280 m, torres de 227 m', icone: '🌉', estudo: 'golden',
    docs: { r: 'Golden Gate (Joseph Strauss, Charles Ellis, Leon Moisseiff, Irving Morrow), 1933–1937: ponte pênsil, laranja internacional.', u: 'Ande pelas calçadas do tabuleiro (a 67 m da água). 🎥 no painel: o meio do vão, o alto da torre e a vista de baixo. Ponte longa: aumente a distância de renderização nas Configurações 3D para vê-la inteira.' },
    modelos: { atual: { rotulo: 'Ponte inteira com as margens e a água', w: 2736, d: 420, h: 230, raio: 700, gerar: golden,
      visitas: [['Calçada, perto da torre', [420, 68.8, 11.4], [-640, 120, 0]], ['Topo da torre sul', [650, 232, 20], [-640, 150, 0]], ['De baixo (na água)', [-300, 5, 150], [0, 80, 0]]] } } });

  /* ═════════════ EMPIRE STATE BUILDING ═════════════
     381 m até o teto (102 andares), 443,2 m com a antena; lote de 129 × 60 m; base de 5 andares, recuos aos 6º, 21º, 25º, 30º, 72º, 81º e
     85º; mirante aberto do 86º (320 m) e fechado do 102º (373 m); mastro art déco; fachada de calcário de Indiana com faixas de alumínio;
     saguão art déco de 3 andares. Erguido em ~410 dias (1930–1931). Fachada da 5ª Avenida em −z. */
  function empire(Q, c, nv) {
    const { K } = c, fac = nv <= 1 ? O.M(c, 'empire') : K.plastico(0xb9b2a0, 0.7), lim = O.M(c, 'calcarioLiso'), al = K.metal(0xc8ccd0, 0.3);
    const T = [[12, 25, 129, 60], [25, 85, 122, 54], [85, 115, 96, 46], [115, 272, 62, 42], [272, 296, 50, 34], [296, 310, 42, 28], [310, 320, 34, 24]];
    if (nv === 0) {
      /* saguão (vazado): paredes com as portas, teto dourado, bancos de elevadores, balcão */
      [-1, 1].forEach((s) => { O.paredeVaos(Q, lim, 0, 0, s * 29.6, 0, 129, 12, 0.8, s < 0 ? [[0, 0, 6, 7, 'reto'], [-8, 0, 3, 4, 'reto'], [8, 0, 3, 4, 'reto']] : [[0, 0, 4, 5, 'reto']]); Q.caixa(0.8, 12, 58.4, s * 64.1, 6, 0, lim, { semArred: true }); });
      Q.caixa(129, 0.6, 60, 0, 12.3, 0, lim, { semArred: true }); Q.caixa(40, 0.1, 14, 0, 11.9, -10, O.M(c, 'mosaicoOuro'), { semArred: true }); Q.caixa(129, 0.2, 60, 0, 0.1, 0, O.pedra(c, 'marmore', 0), { semArred: true });
      [-1, 1].forEach((s) => Q.caixa(30, 11.5, 12, s * 20, 5.75, 8, K.plastico(0x5b3a24, 0.4), { semArred: true })); Q.caixa(6, 1.1, 1.2, 0, 0.55, -18, K.plastico(0x3a2a1e, 0.4), { semArred: true });
      Q.caixa(12, 0.4, 3, 0, 8.5, -31.5, al, { semArred: true });
    } else Q.caixa(129, 12, 60, 0, 6, 0, fac, { semArred: true });
    T.forEach(([y0, y1, w, d]) => Q.caixa(w, y1 - y0, d, 0, (y0 + y1) / 2, 0, fac, { semArred: true }));
    if (nv === 0) { /* pilastras verticais de alumínio no fuste */ for (let i = 0; i <= 16; i++) [-1, 1].forEach((s) => { Q.caixa(0.5, 157, 0.4, -31 + i * 62 / 16, 193.5, s * 21.2, al, { semArred: true }); }); for (let i = 0; i <= 10; i++) [-1, 1].forEach((s) => Q.caixa(0.4, 157, 0.5, s * 31.2, 193.5, -21 + i * 4.2, al, { semArred: true })); }
    /* mirante do 86º: terraço com parapeito e grade */
    Q.caixa(40, 0.4, 30, 0, 320.2, 0, lim, { semArred: true }); [-1, 1].forEach((s) => { Q.caixa(40, 1.4, 0.4, 0, 321.1, s * 15, lim, { semArred: true }); Q.caixa(0.4, 1.4, 30, s * 20, 321.1, 0, lim, { semArred: true }); });
    if (nv === 0) [-1, 1].forEach((s) => { for (let i = 0; i < 20; i++) { Q.caixa(0.06, 2.6, 0.06, -19.5 + i * 2.05, 323.1, s * 15.2, al, { semArred: true }); Q.caixa(0.06, 2.6, 0.06, s * 20.2, 323.1, -14.5 + i * 1.5, al, { semArred: true }); } Q.caixa(40, 0.08, 0.08, 0, 324.4, s * 15.2, al, { semArred: true }); });
    Q.caixa(26, 8, 18, 0, 324.4, 0, fac, { semArred: true });
    /* mastro, mirante do 102º e antena */
    Q.cil(9, 10, 20, 0, 338.4, 0, lim, { seg: nv === 0 ? 8 : 6 }); if (nv <= 1) for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; Q.caixa(3, 26, 1.2, Math.cos(a) * 9.5, 341, Math.sin(a) * 9.5, al, { ry: -a, semArred: true }); }
    Q.cil(7, 8, 22, 0, 359.4, 0, lim, { seg: 8 }); Q.cil(5.2, 5.2, 4, 0, 372.4, 0, K.vidro(0x9fc3d6, 0.5), { seg: 12 }); Q.cil(4.6, 5.4, 6, 0, 377.4, 0, lim, { seg: 8 });
    Q.cil(0.6, 2.2, 30, 0, 395.4, 0, al, { seg: 8 }); Q.cil(0.15, 0.6, 32, 0, 426.4, 0, K.plastico(0xdadada), { seg: 6 });
    if (nv === 0) { const luz = K.emissor(0x7fb3ff, 1.4); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; Q.caixa(1, 0.5, 1, Math.cos(a) * 8.2, 348.64, Math.sin(a) * 8.2, luz, { semArred: true });   /* [378ª] os refletores apoiam no terraço (metade pairava na beirada) */ } }
  }
  O.obra('empire-state366', { rotulo: 'Empire State Building (Nova York, 1931) — 381 m (443 m com a antena), 102 andares', icone: '🏙️', estudo: 'empire',
    docs: { r: 'Empire State Building (Shreve, Lamb & Harmon), erguido em ~410 dias (1930–1931); o prédio mais alto do mundo até 1970.', u: 'Entre pelo saguão (5ª Avenida, −z): teto dourado e os bancos de elevadores. 🎥 no painel: o mirante aberto do 86º andar (com a grade) e a antena.' },
    modelos: { atual: { rotulo: 'Hoje (com a antena)', w: 130, d: 61, h: 443, raio: 70, gerar: empire,
      visitas: [['Saguão', [0, 1.7, -24], [0, 6, 8]], ['Mirante do 86º', [-17, 322.2, -13], [-200, 250, -200]], ['Vista da 5ª Avenida', [-60, 30, -220], [0, 200, 0]]] } } });

  /* ═════════════ ÓPERA DE SYDNEY ═════════════
     Pódio de ~183 × 120 m com a grande escadaria ao sul; conchas que são gomos de UMA esfera de 75,2 m de raio (a "solução esférica" de
     Utzon, 1961), revestidas com ~1 milhão de azulejos suecos brancos e creme; Sala de Concertos (oeste) e Teatro Joan Sutherland (leste),
     restaurante Bennelong; paredes de vidro nas bocas das conchas; dentro da sala de concertos, as arquibancadas, o palco, o órgão e os
     anéis acústicos. Porto em volta (água). Norte (porto) = −x. */
  function concha(Q, c, mats, x0, zc, yP, H, tilt, alfa, frente, nv) {
    /* gomo (lua) de uma esfera de raio 75,2 m: ápice na frente, abre para trás e desce até o pódio */
    const T = Q.T, R = 75.2, nu = nv === 0 ? 14 : nv === 1 ? 8 : 4, nvv = nv === 0 ? 22 : nv === 1 ? 10 : 5, L = [], s = -frente;
    const ap = [x0, yP + H, zc], cx = ap[0] - R * frente * Math.sin(tilt), cy = ap[1] - R * Math.cos(tilt), a = -frente * tilt, ca = Math.cos(a), sa = Math.sin(a);
    const pt = (th, ph) => { const lx = s * Math.sin(th) * Math.cos(ph), ly = Math.cos(th), lz = Math.sin(th) * Math.sin(ph); return [cx + R * (lx * ca - ly * sa), cy + R * (lx * sa + ly * ca), zc + R * lz]; };
    for (let j = 0; j <= nu; j++) { /* cada nervura (φ) vai do ápice até tocar o pódio */
      const ph = -alfa + 2 * alfa * j / nu; let a0 = 0, a1 = 0.02; while (a1 < Math.PI && pt(a1, ph)[1] > yP) a1 += 0.02; a0 = Math.max(0, a1 - 0.02); for (let k = 0; k < 18; k++) { const m = (a0 + a1) / 2; if (pt(m, ph)[1] > yP) a0 = m; else a1 = m; }
      const col = []; for (let i = 0; i <= nvv; i++) { const p = pt(0.001 + (a1 - 0.001) * i / nvv, ph); p[1] = Math.max(yP, p[1]); col.push(p); } L.push(col); }
    Q.add(O.grade(T, L, false, (p) => [p[0] - cx, p[1] - cy, p[2] - zc]), mats.telha, 0, 0, 0);
    if (nv <= 1) Q.add(O.grade(T, L, false, (p) => [cx - p[0], cy - p[1], zc - p[2]]), mats.dentro, 0, 0, 0);
    if (nv <= 1) { /* parede de vidro na boca (leque a partir do ápice) */
      const e0 = L[0], e1 = L[nu], pos = [];
      for (let i = 0; i < e0.length - 1; i++) pos.push(...ap, ...e0[i], ...e0[i + 1], ...ap, ...e1[i + 1], ...e1[i]);
      pos.push(...ap, ...e0[e0.length - 1], ...e1[e1.length - 1]);
      const gv = new T.BufferGeometry(); gv.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gv.computeVertexNormals(); Q.add(gv, mats.vidro, 0, 0, 0); }
  }
  function sydney(Q, c, nv) {
    const { K } = c, yP = 8, mats = { telha: O.M(c, 'telhaSydney'), dentro: O.M(c, 'concreto'), vidro: (() => { const v = K.vidro(0x5d7f8f, 0.55).clone(); v.side = c.T.DoubleSide; return v; })() }, gran = O.M(c, 'granito');
    Q.caixa(300, 0.2, 260, 0, 0.1, 0, O.agua(c), { semArred: true });
    O.prisma(Q, gran, [[-95, -62], [70, -62], [92, -40], [92, 40], [70, 62], [-95, 62], [-112, 22], [-112, -22]], 0, yP);
    for (let i = 0; i < 10; i++) Q.caixa(3.0, yP * (i + 1) / 10, 96, 92 + 30 - i * 3.0 - 1.5, yP * (i + 1) / 20, 0, gran, { semArred: true });
    /* Sala de Concertos (z = −24) e Teatro (z = +24): conchas A, B, C (bocas para o norte) e D (para o sul), restaurante */
    [[-24, 1], [24, 0.86]].forEach(([zc, k]) => {
      concha(Q, c, mats, -58, zc, yP, 59 * k, -0.32, 0.36, -1, nv); concha(Q, c, mats, -30, zc, yP, 53 * k, -0.36, 0.34, -1, nv); concha(Q, c, mats, -4, zc, yP, 44 * k, -0.4, 0.32, -1, nv); concha(Q, c, mats, 44, zc, yP, 30 * k, -0.45, 0.32, 1, nv);
    });
    concha(Q, c, mats, 70, 44, yP, 19, -0.4, 0.34, 1, nv); concha(Q, c, mats, 52, 44, yP, 15, -0.45, 0.34, -1, nv);
    if (nv === 0) {
      /* interior da Sala de Concertos: arquibancadas em degraus, palco, órgão (tubos), anéis acústicos */
      const zc = -24, ass = K.tecido(0x8b1e2b), mad = K.madeira(0xb07a46);
      Q.caixa(14, 1.2, 18, -34, yP + 0.6, zc, mad, { semArred: true });
      for (let r = 0; r < 18; r++) { Q.caixa(2.2, 0.45 * (r + 1), 26 - r * 0.2, -24 + r * 2.2, yP + 0.225 * (r + 1), zc, ass, { semArred: true }); }
      for (let i = 0; i < 28; i++) Q.cil(0.25, 0.25, 6 + (i % 7), -42, yP + 8 + (6 + (i % 7)) / 2, zc - 7 + i * 0.5, K.metal(0xc9b37a, 0.3), { seg: 6 });
      { /* [378ª] "partes voando": o órgão tem a caixa embaixo dos tubos (começavam 8 m acima do piso) e os anéis acústicos pendem de uma grelha com cabos até as conchas */ Q.caixa(1.6, 7.75, 15, -42, yP + 4.175, zc, mad, { semArred: true }); const yA = yP + 24.2, fe = K.metal(0x8a8f96, 0.4); [-6, 0, 6].forEach((dz) => Q.caixa(27.6, 0.12, 0.12, -17.5, yA, zc + dz, fe, { semArred: true })); [[-30, 49.9], [-17.5, 34.15], [-5, 45.05]].forEach(([x, yt]) => { Q.caixa(0.12, 0.12, 12.1, x, yA, zc, fe, { semArred: true }); [-6, 6].forEach((dz) => Q.cil(0.03, 0.03, yt - yA, x, (yt + yA) / 2, zc + dz, fe, { seg: 4 })); }); }
      for (let i = 0; i < 18; i++) Q.toro(1.2, 0.18, -30 + (i % 6) * 5, yP + 24, zc - 6 + Math.floor(i / 6) * 6, K.plastico(0xd8d2c8, 0.4), { seg: 16, segT: 6, rx: Math.PI / 2 });
      Q.caixa(80, 0.3, 30, -10, yP + 0.15, zc, mad, { semArred: true });
    }
  }
  O.obra('opera-sydney366', { rotulo: 'Ópera de Sydney (1973) — conchas de uma esfera de 75,2 m, pódio e escadaria, sala de concertos', icone: '🎭', estudo: 'sydney',
    docs: { r: 'Sydney Opera House (Jørn Utzon; engenharia Ove Arup), 1959–1973: as conchas são gomos de uma mesma esfera (raio 75,2 m).', u: 'Suba a grande escadaria (sul) até o pódio; entre pelas bocas de vidro. Dentro da Sala de Concertos: arquibancadas, palco, órgão e os anéis acústicos. 🎥 no painel.' },
    modelos: { atual: { rotulo: 'Ópera de Sydney com o pódio e o porto', w: 300, d: 260, h: 68, raio: 120, gerar: sydney,
      visitas: [['Sala de Concertos', [12, 18, -24], [-42, 12, -24]], ['Escadaria (sul)', [140, 4, 20], [-20, 30, -10]], ['Vista do porto', [-220, 25, -120], [0, 30, 0]]] } } });

  /* ═════════════ CATEDRAL DE BRASÍLIA ═════════════
     16 pilares de concreto em hiperboloide de revolução (~90 t cada) sobre um círculo de 60 m, que se fecham num anel de compressão e se
     abrem em coroa até 40 m; vitrais de Marianne Peretti (1990) entre eles; nave 3 m abaixo da esplanada, com entrada por um túnel escuro;
     anjos suspensos por cabos; espelho d'água em volta; campanário e batistério à parte; os 4 evangelistas em bronze na entrada. */
  const BR = { r0: 7, yw: 30, cc: 7.19, yP: 3 };
  BR.r = (y) => BR.r0 * Math.sqrt(1 + ((y - BR.yw) / BR.cc) ** 2);
  function brasilia(Q, c, nv) {
    const { T, K } = c, conc = O.M(c, 'concreto'), yP = BR.yP, n = nv === 0 ? 24 : nv === 1 ? 10 : 5;
    /* esplanada (3 m), espelho d'água, piso da nave */
    O.prisma(Q, conc, O.poligono(48, 62, 0), 0, yP, [O.poligono(32, 31, 0)]); Q.cil(30.6, 30.6, 0.3, 0, 0.15, 0, O.M(c, 'pisoMarmore'), { seg: 32 });
    if (nv <= 1) Q.add(new T.RingGeometry(33, 47, 48, 1).rotateX(-Math.PI / 2), O.agua(c), 0, yP + 0.2, 0);
    /* 16 pilares (lâmina no plano radial, 1,2 m de espessura) */
    for (let k = 0; k < 16; k++) {
      const sh = new T.Shape(), Pin = [], Pout = [];
      for (let i = 0; i <= n; i++) { const y = 40 * i / n, d = y < 34 ? 0.6 + 3.2 * Math.sin(Math.PI * Math.min(1, y / 34)) : 0.6 - 0.3 * (y - 34) / 6; Pin.push([BR.r(y), y]); Pout.push([BR.r(y) + Math.max(0.3, d), y]); }
      sh.moveTo(Pin[0][0], Pin[0][1]); Pin.forEach((p) => sh.lineTo(p[0], p[1])); Pout.slice().reverse().forEach((p) => sh.lineTo(p[0], p[1])); sh.lineTo(Pin[0][0], Pin[0][1]);
      const g = new T.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -0.6);
      const a = k / 16 * TAU; Q.add(g, conc, 0, yP, 0, { ry: -a });
    }
    Q.toro(BR.r0 + 0.6, 0.7, 0, yP + BR.yw, 0, conc, { seg: 32, segT: 8, rx: Math.PI / 2 });
    /* vitrais entre os pilares (hiperboloide) e a cobertura de vidro no alto */
    const prof = []; for (let i = 0; i <= n; i++) { const y = 0.2 + (BR.yw - 0.2) * i / n; prof.push(new T.Vector2(BR.r(y) + 0.9, y)); }
    Q.add(new T.LatheGeometry(prof, nv === 0 ? 48 : 16), O.M(c, 'vitralBrasilia'), 0, yP, 0); Q.add(new T.CircleGeometry(BR.r0 + 0.9, 24).rotateX(Math.PI / 2), O.M(c, 'vitralBrasilia'), 0, yP + BR.yw, 0);
    if (nv === 2) return;
    /* túnel de entrada e rampa */
    O.tunel(Q, K.plastico(0x2b2b2b, 0.9), [-72, yP, 0], [-48, 0.3, 0], 6, 3.2, 0.5, { semTeto: true }); O.tunel(Q, K.plastico(0x1f1f1f, 0.9), [-48, 0.3, 0], [-30.5, 0.3, 0], 6, 3.0, 0.5);
    /* os quatro evangelistas (bronze) */
    /* [378ª] a rampa de entrada e os quatro evangelistas ficavam 3 m no ar, fora da esplanada: adro na altura dela, com escadaria até o chão */
    O.prisma(Q, conc, [[-84, -12], [-72, -12], [-72, 12], [-84, 12]], 0, yP); [-1, 1].forEach((s) => O.prisma(Q, conc, s > 0 ? [[-72, 3.4], [-46, 3.4], [-46, 12], [-72, 12]] : [[-72, -12], [-46, -12], [-46, -3.4], [-72, -3.4]], 0, yP)); for (let i = 1; i < 17; i++) Q.caixa(0.36, yP * (1 - i / 17), 12, -84 - 0.36 * (i - 0.5), yP * (1 - i / 17) / 2, 0, conc, { semArred: true });
    const br = K.metal(0x5a4a32, 0.5); [-9, -5, 5, 9].forEach((z, i) => { Q.caixa(1.2, 0.6, 1.2, -78 + (i % 2) * 2, yP + 0.3, z, conc, { semArred: true }); Q.cil(0.28, 0.4, 3.0, -78 + (i % 2) * 2, yP + 2.1, z, br, { seg: 8 }); Q.esfera(0.3, -78 + (i % 2) * 2, yP + 3.9, z, br, { seg: 8 }); });
    /* campanário (4 sinos) e batistério */
    Q.caixa(1.2, 20, 1.2, -40, yP + 10, 46, conc, { semArred: true }); Q.caixa(1.2, 20, 1.2, -32, yP + 10, 46, conc, { semArred: true }); Q.caixa(10, 1.2, 2.4, -36, yP + 20, 46, conc, { semArred: true });
    [-38.5, -36.8, -35.2, -33.5].forEach((x, i) => Q.add(new T.LatheGeometry([[0.05, 0], [0.5 + i * 0.12, -0.2], [0.75 + i * 0.12, -1.3 - i * 0.2], [0.05, -1.1]].map((p) => new T.Vector2(p[0], p[1])), 12), K.metal(0x8a6a3a, 0.35), x, yP + 19.4, 46));
    const gb = new T.SphereGeometry(8, 16, 8, 0, TAU, 0, Math.PI / 2); gb.scale(1.4, 0.55, 1); Q.add(gb, K.plastico(0xf2f2f2, 0.5), 42, yP, -38);
    if (nv === 0) {
      /* anjos suspensos (Alfredo Ceschiatti), altar, bancos */
      const anjo = K.metal(0x8a7a5a, 0.5); [[-6, 14, 0, 4.2], [4, 17, 6, 3.4], [6, 20, -5, 2.6]].forEach(([x, y, z, s]) => { Q.cil(0.12 * s, 0.25 * s, s, x, yP + y, z, anjo, { seg: 8, rz: 0.4 }); Q.caixa(s * 0.9, 0.05, s * 0.35, x + 0.3, yP + y + s * 0.2, z, anjo, { rz: 0.5, semArred: true }); O.cabo(Q, K.metal(0x333333), [x - s * 0.19, yP + y + s * 0.45, z], [x * 0.2, yP + BR.yw, z * 0.2], 0.02, 3); });
      Q.caixa(6, 0.8, 4, 14, 0.7, 0, O.pedra(c, 'marmore', 0), { semArred: true }); Q.caixa(3, 1.0, 1.2, 14, 1.6, 0, O.pedra(c, 'marmore', 0), { semArred: true });
      for (let r = 0; r < 9; r++) [-1, 1].forEach((s) => Q.caixa(1.0, 0.45, 9, -12 + r * 2.2, 0.55, s * 6.2, K.madeira(0x7a5230), { semArred: true }));
    }
  }
  O.obra('catedral-brasilia366', { rotulo: 'Catedral de Brasília (Niemeyer, 1970) — 16 pilares em hiperboloide, vitrais, nave abaixo do chão', icone: '⛪', estudo: 'brasilia',
    docs: { r: 'Catedral Metropolitana de Brasília (Oscar Niemeyer; cálculo de Joaquim Cardozo); vitrais de Marianne Peretti (1990); anjos de Alfredo Ceschiatti.', u: 'Desça pela rampa e pelo túnel escuro (oeste) até a nave, 3 m abaixo da esplanada: a luz dos vitrais e os anjos suspensos. 🎥 no painel.' },
    modelos: { atual: { rotulo: 'Catedral com a esplanada, o espelho d\'água, o campanário e o batistério', w: 124, d: 124, h: 44, raio: 62, gerar: brasilia,
      visitas: [['Dentro da nave', [-24, 1.7, 4], [8, 18, 0]], ['Entrada (evangelistas)', [-92, 5, 10], [0, 20, 0]], ['Vista aérea', [60, 60, 80], [0, 15, 0]]] } } });

  /* ═════════════ VIADUTO DE MILLAU ═════════════
     2.460 m; 7 pilares (P2 com 245 m, o mais alto do mundo) que se dividem em dois nos últimos 90 m; mastros de 87 m em "Y invertido"
     acima do tabuleiro, com 11 pares de estais num plano central; tabuleiro de aço de 32 m e 4,2 m de altura a ~270 m sobre o rio Tarn;
     vãos de 204 + 6 × 342 + 204 m; para-ventos de 3 m. O vale (terreno) vem junto, com o rio. */
  const MI = { piers: [-1026, -684, -342, 0, 342, 684, 1026], alt: [94.5, 245, 221, 144.2, 136.4, 111.9, 77.6], yD: 270, x0: -1230, x1: 1230 };
  MI.chao = (x) => { const P = [[-1330, 262], [-1230, 262]].concat(MI.piers.map((p, i) => [p, MI.yD - 4.2 - MI.alt[i]])).concat([[-513, 0]]).sort((a, b) => a[0] - b[0]).concat([[1230, 262], [1330, 262]]); return interp(P, x); };
  function millau(Q, c, nv) {
    const { T, K } = c, conc = O.M(c, 'concreto'), aco = K.pintado(0xf2f2f2), yD = MI.yD, nx = nv === 0 ? 90 : nv === 1 ? 45 : 20;
    /* vale: terreno ao longo da ponte (rio no fundo) e paredes de corte */
    const L = []; for (let i = 0; i <= nx; i++) { const x = -1330 + 2660 * i / nx, y = MI.chao(x); L.push([[x, 0, -320], [x, y, -320], [x, y, 0], [x, y, 320], [x, 0, 320]]); }
    const lin = L.map((r) => [r[1], r[2], r[3]]); Q.add(O.grade(T, lin, false, () => [0, 1, 0]), O.M(c, 'grama'), 0, 0, 0);
    [0, 2].forEach((k) => { const ld = L.map((r) => k === 0 ? [r[0], r[1]] : [r[3], r[4]]); Q.add(O.grade(T, ld, false, () => [0, 0, k === 0 ? -1 : 1]), O.M(c, 'rocha'), 0, 0, 0); });
    Q.caixa(60, 0.4, 640, -513, 0.6, 0, O.agua(c), { semArred: true });
    /* pilares (divididos em dois nos 90 m de cima) e mastros em Y invertido */
    MI.piers.forEach((x, i) => {
      const yb = MI.chao(x), ys = yD - 4.2 - 90, yt = yD - 4.2;
      if (nv === 2) { Q.caixa(14, yt - yb, 12, x, (yb + yt) / 2, 0, conc, { semArred: true }); } else {
        const n = nv === 0 ? 6 : 2; for (let k = 0; k < n; k++) { const y0 = yb + (ys - yb) * k / n, y1 = yb + (ys - yb) * (k + 1) / n, f0 = 1 - k / n, f1 = 1 - (k + 1) / n; void f1; Q.caixa(15 + 9 * f0, y1 - y0, 10 + 7 * f0, x, (y0 + y1) / 2, 0, conc, { semArred: true }); }
        [-1, 1].forEach((s) => Q.caixa(5.5, 90, 10, x + s * 4.5, ys + 45, 0, conc, { semArred: true }));
      }
      /* mastro */
      [-1, 1].forEach((s) => O.barra(Q, aco, [x + s * 8, yD, 0], [x, yD + 38, 0], 2.6, 3.4)); Q.cil(1.0, 1.7, 49, x, yD + 38 + 24.5, 0, aco, { seg: 6 });
      const nE = nv === 0 ? 11 : nv === 1 ? 4 : 0; for (let e = 0; e < nE; e++) { const hy = yD + 45 + e * 3.8, d = 32 + e * (140 / Math.max(1, nE - 1)); [-1, 1].forEach((s) => O.cabo(Q, K.plastico(0xf5c400, 0.5), [x, hy, 0], [x + s * d, yD + 0.6, 0], nv === 0 ? 0.12 : 0.25, 4)); }
    });
    /* tabuleiro trapezoidal de aço, pista (2 × 2 faixas + acostamento), barreira central, para-ventos */
    const sh = new T.Shape([new T.Vector2(-16, 0), new T.Vector2(16, 0), new T.Vector2(11, -4.2), new T.Vector2(-11, -4.2)]); const gD = new T.ExtrudeGeometry(sh, { depth: MI.x1 - MI.x0, bevelEnabled: false }); gD.translate(0, 0, -(MI.x1 - MI.x0) / 2); gD.rotateY(Math.PI / 2); Q.add(gD, aco, 0, yD, 0);
    [-1, 1].forEach((s) => Q.caixa(MI.x1 - MI.x0, 0.1, 13.5, 0, yD + 0.05, s * 7.75, O.asfaltoFaixas(c, 13.5, 3), { semArred: true })); Q.caixa(MI.x1 - MI.x0, 0.9, 0.6, 0, yD + 0.45, 0, conc, { semArred: true });
    if (nv <= 1) [-1, 1].forEach((s) => { Q.caixa(MI.x1 - MI.x0, 3, 0.05, 0, yD + 1.5, s * 15.6, K.vidro(0xcfe3ee, 0.3), { semArred: true }); if (nv === 0) for (let x = MI.x0; x < MI.x1; x += 12) Q.caixa(0.15, 3.2, 0.15, x, yD + 1.6, s * 15.6, aco, { semArred: true }); });
    [MI.x0, MI.x1].forEach((x) => Q.caixa(30, 12, 36, x + Math.sign(x) * 15, yD - 6, 0, conc, { semArred: true }));
  }
  O.obra('millau366', { rotulo: 'Viaduto de Millau (França, 2004) — 2.460 m, pilar de 245 m, mastros a 343 m, com o vale do Tarn', icone: '🌉', estudo: 'millau',
    docs: { r: 'Viaduto de Millau (Michel Virlogeux e Norman Foster), 2001–2004: ponte estaiada multivãos; tabuleiro lançado por macacos hidráulicos.', u: 'O vale do Tarn vem junto (terreno de 2,6 km). Ande pelo tabuleiro (a 270 m do rio) entre os para-ventos. 🎥 no painel. Aumente a distância de renderização para ver o viaduto inteiro.' },
    modelos: { atual: { rotulo: 'Viaduto com o vale e o rio', w: 2660, d: 640, h: 357, raio: 700, gerar: millau,
      visitas: [['No tabuleiro', [-700, 272, 5], [400, 300, 0]], ['Pé do pilar P2', [-640, 40, 90], [-684, 200, 0]], ['Vista do vale', [-300, 120, 520], [0, 200, 0]]] } } });

  /* ═════════════ BURJ KHALIFA ═════════════
     828 m; planta em Y (núcleo hexagonal com 3 asas, inspirada na flor Hymenocallis) com 27 recuos em espiral ("confundir o vento");
     ocupação até ~585 m e a agulha até 828 m; terraço do mirante "At the Top" no 124º andar (452 m); vidro refletivo com aletas verticais
     de aço inoxidável; lago e fontes na base. */
  function contornoY(L3, hw, nTip) {
    const P = [], ang = [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 + 2 * TAU / 3], cc = hw / Math.sin(Math.PI / 3);
    ang.forEach((a, k) => { const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], L = L3[k], ab = a - Math.PI / 3; P.push([Math.cos(ab) * cc, Math.sin(ab) * cc]);
      P.push([u[0] * (L - hw) - v[0] * hw, u[1] * (L - hw) - v[1] * hw]); for (let i = 1; i < nTip; i++) { const t = -Math.PI / 2 + Math.PI * i / nTip; P.push([u[0] * (L - hw + Math.cos(t) * hw) + v[0] * Math.sin(t) * hw, u[1] * (L - hw + Math.cos(t) * hw) + v[1] * Math.sin(t) * hw]); } P.push([u[0] * (L - hw) + v[0] * hw, u[1] * (L - hw) + v[1] * hw]); });
    return P;
  }
  function burj(Q, c, nv) {
    const { K } = c, vid = nv <= 1 ? O.M(c, 'vidroBurj') : K.plastico(0x8aa3b5, 0.3), inox = K.metal(0xd0d6db, 0.25), hw = 13, nT = nv === 0 ? 10 : nv === 1 ? 5 : 2;
    const L3 = [62, 62, 62], nTier = nv === 2 ? 9 : 27, yMax = 585; let y0 = 0;
    for (let i = 0; i < nTier; i++) { const t1 = (i + 1) / nTier, y1 = yMax * (1 - Math.pow(1 - t1, 1.25)); O.prisma(Q, vid, contornoY(L3, hw, nT), y0, y1); if (nv === 0 && i % 3 === 2) O.prisma(Q, inox, contornoY(L3.map((l) => l + 0.4), hw + 0.4, nT), y1 - 0.6, y1); y0 = y1; const k = i % 3; L3[k] = Math.max(hw + 2, L3[k] - (62 - 16) / (nTier / 3)); }
    Q.cil(9, 11, 60, 0, yMax + 30, 0, vid, { seg: 6 }); Q.cil(4, 9, 80, 0, yMax + 100, 0, inox, { seg: 6 }); Q.cil(1.2, 4, 70, 0, yMax + 175, 0, inox, { seg: 6 }); Q.cil(0.2, 1.2, 33, 0, 811.5, 0, inox, { seg: 6 });
    /* terraço "At the Top" (124º andar, 452 m) na ponta da asa A, com guarda-corpo de vidro */
    const yT = 452, pA = 62 - 6 * ((62 - 16) / 9);
    Q.caixa(16, 0.5, 8, 0, yT - 0.25, pA + 3, inox, { semArred: true }); Q.caixa(16, 1.3, 0.06, 0, yT + 0.65, pA + 7, K.vidro(0xcfe3ee, 0.35), { semArred: true }); [-1, 1].forEach((s) => Q.caixa(0.06, 1.3, 8, s * 8, yT + 0.65, pA + 3, K.vidro(0xcfe3ee, 0.35), { semArred: true }));
    /* base: pódio de entrada, lago e fontes */
    Q.caixa(60, 6, 30, 0, 3, -70, O.M(c, 'concreto'), { semArred: true }); Q.caixa(220, 0.2, 110, 0, 0.1, 110, O.agua(c), { semArred: true });
    if (nv === 0) for (let i = 0; i < 40; i++) Q.cil(0.25, 0.4, 6 + (i % 5) * 4, -90 + i * 4.5, 3 + (i % 5) * 2, 110 + Math.sin(i * 0.5) * 25, K.emissor(0xe8f4ff, 0.6), { seg: 6 });
  }
  O.obra('burj-khalifa366', { rotulo: 'Burj Khalifa (Dubai, 2010) — 828 m, planta em Y com 27 recuos em espiral', icone: '🏙️', estudo: 'burj',
    docs: { r: 'Burj Khalifa (SOM: Adrian Smith e Bill Baker), 2004–2010: núcleo com contrafortes, a construção mais alta do mundo.', u: '🎥 no painel: o terraço do 124º andar (452 m) e a vista do lago. Aumente a distância de renderização para vê-lo inteiro.' },
    modelos: { atual: { rotulo: 'Burj Khalifa com o lago e as fontes', w: 230, d: 230, h: 828, raio: 120, gerar: burj,
      visitas: [['Terraço do 124º (452 m)', [0, 453.8, 44], [0, 300, 400]], ['Base (lago)', [-60, 8, 200], [0, 300, 0]], ['Agulha', [40, 800, 40], [0, 700, 0]]] } } });

  /* ═════════════ PONTE HONG KONG–ZHUHAI–MACAU (trecho) ═════════════
     55 km no total (29,6 km de pontes estaiadas, túnel imerso de 6,7 km entre duas ilhas artificiais). Trecho de ~3,6 km em "corte": canal
     de Qingzhou (mastros em H com o "nó chinês", vão de 458 m, 42 m de gabarito), viaduto, ilha artificial (625 × 180 m) com o portal e o
     começo do túnel imerso (elementos de 180 m × 38 m × 11,4 m) no fundo do mar. Mar com 20 m de profundidade (superfície em y = 20). */
  function hzmb(Q, c, nv) {
    const { T, K } = c, conc = O.M(c, 'concreto'), aco = K.pintado(0xe8e8e8), yM = 20, X0 = -1800, X1 = 1800;
    const yDeck = (x) => x < -800 ? 45 + (x + 1800) / 1000 * 17 : x < 150 ? 62 : x < 650 ? 62 - (x - 150) / 500 * 36 : 26;
    Q.caixa(X1 - X0, 0.3, 800, 0, 0.15, 0, K.terra(), { semArred: true });
    Q.caixa(X1 - X0, 0.2, 800, 0, yM, 0, O.agua(c), { semArred: true });
    if (nv <= 1) [[-400, 0], [400, 0]].forEach(([z]) => Q.caixa(X1 - X0, yM, 0.2, 0, yM / 2, z, O.agua(c), { semArred: true }));
    /* viaduto (pilares a cada 110 m) e tabuleiro com 2 × 3 faixas */
    const asf = O.asfaltoFaixas(c, 33, 6), passo = nv === 2 ? 30 : 12;
    for (let x = X0; x < 650; x += passo) { const x1 = Math.min(650, x + passo), y0 = yDeck(x), y1 = yDeck(x1), o = O.orient(T, x1 - x, y1 - y0, 0); Q.add(new T.BoxGeometry(33, 0.6, Math.hypot(x1 - x, y1 - y0) + 0.05), asf, (x + x1) / 2, (y0 + y1) / 2, 0, o); Q.add(new T.BoxGeometry(24, 3.2, Math.hypot(x1 - x, y1 - y0) + 0.05), conc, (x + x1) / 2, (y0 + y1) / 2 - 1.9, 0, o); }
    for (let x = X0 + 55; x < 640; x += 110) { if (x > -560 && x < 20) continue; const y = yDeck(x); Q.caixa(6, y - 3.5, 10, x, (y - 3.5) / 2, 0, conc, { semArred: true }); }
    /* canal de Qingzhou: 2 mastros em H com o nó chinês, estais em leque (2 planos) */
    [-500, -42].forEach((x) => { const y = 62, H = 163;
      [-1, 1].forEach((s) => Q.caixa(5, H, 7, x, H / 2, s * 21, conc, { semArred: true })); Q.caixa(5, 4, 42, x, y - 5, 0, conc, { semArred: true });
      if (nv <= 1) { Q.toro(9, 1.1, x, 142, 0, aco, { seg: nv === 0 ? 24 : 12, segT: 6, ry: Math.PI / 2 }); Q.toro(5.5, 0.9, x, 142, 0, aco, { seg: nv === 0 ? 24 : 12, segT: 6, ry: Math.PI / 2, rz: Math.PI / 4 }); [-1, 1].forEach((s) => Q.caixa(5, 2.4, 36, x, 128 + s * 22, 0, aco, { semArred: true })); /* [369ª lote 8] "as vigas horizontais entre os pilares estão flutuando": tinham 21 m e o vão entre as faces dos pilares é de 35 m — agora vão de um pilar ao outro */ }
      const nE = nv === 0 ? 14 : nv === 1 ? 5 : 0; for (let e = 0; e < nE; e++) { const hy = 85 + e * 5, d = 20 + e * 15.5; [-1, 1].forEach((s) => [-1, 1].forEach((k) => O.cabo(Q, K.plastico(0xf4f4f4, 0.5), [x, hy, k * 21], [x + s * d, y + 0.5, k * 15], nv === 0 ? 0.12 : 0.3, 4))); }
    });
    /* ilha artificial, quebra-mar de tetrápodes, portal do túnel e a rampa que desce */
    const ilha = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; ilha.push([950 + Math.cos(a) * 312, Math.sin(a) * 90]); }
    O.prisma(Q, O.M(c, 'concretoEsc'), ilha, 0, 26); O.prisma(Q, O.M(c, 'grama'), ilha.map(([x, z]) => [950 + (x - 950) * 0.92, z * 0.85]), 26, 26.3);
    if (nv === 0) for (let i = 0; i < 160; i++) { const a = i / 160 * TAU; Q.caixa(2.2, 2.2, 2.2, 950 + Math.cos(a) * 313.2, yM - 0.4 + (i % 3) * 1.1, Math.sin(a) * 91.2, O.M(c, 'concretoEsc'), { rx: i, ry: i * 2, semArred: true }); }
    O.rampa(Q, asf, [880, 26.3, 0], [1180, 1.3, 0], 33, 0.6);
    const gP = new T.SphereGeometry(30, nv === 0 ? 24 : 10, 8, 0, Math.PI, 0, Math.PI / 2); gP.scale(2.2, 0.6, 1); Q.add(gP, K.plastico(0xe8eef2, 0.4), 960, 26, 0, { ry: Math.PI / 2 });
    /* túnel imerso: elementos de 180 m no fundo, com as duas galerias de pista e a galeria central */
    for (let i = 0; i < (nv === 2 ? 1 : 4); i++) { const x0 = 1180 + i * 180.5, xm = x0 + 90; if (nv === 0) { O.tunel(Q, conc, [x0, 1.3, -9.5], [x0 + 180, 1.3, -9.5], 14.5, 7.2, 1.2); O.tunel(Q, conc, [x0, 1.3, 9.5], [x0 + 180, 1.3, 9.5], 14.5, 7.2, 1.2); Q.caixa(180, 0.1, 14.5, xm, 1.35, -9.5, asf, { semArred: true }); Q.caixa(180, 0.1, 14.5, xm, 1.35, 9.5, asf, { semArred: true }); for (let x = x0 + 5; x < x0 + 180; x += 10) [-1, 1].forEach((s) => Q.caixa(6, 0.15, 0.4, x, 8.3, s * 9.5, K.emissor(0xfff3d0, 1.5), { semArred: true })); } else Q.caixa(180, 11.4, 38, xm, 5.7, 0, conc, { semArred: true }); }
  }
  O.obra('ponte-hzmb366', { rotulo: 'Ponte Hong Kong–Zhuhai–Macau (2018) — trecho em corte: estaiada, ilha artificial e túnel imerso', icone: '🌉', estudo: 'hzmb',
    docs: { r: 'HZMB (2009–2018): 55 km, a maior travessia marítima do mundo; ponte estaiada, ilhas artificiais e túnel imerso de 6,7 km.', u: 'Trecho de 3,6 km "em corte" (o mar tem 20 m e as paredes de água deixam ver o túnel no fundo). Desça a rampa da ilha e entre no túnel imerso (duas galerias de pista). 🎥 no painel.' },
    modelos: { atual: { rotulo: 'Trecho: canal de Qingzhou, ilha oeste e túnel', w: 3600, d: 800, h: 165, raio: 900, gerar: hzmb,
      visitas: [['No tabuleiro estaiado', [-600, 64, 10], [-42, 120, 0]], ['Dentro do túnel', [1200, 3.0, -9.5], [1400, 3.0, -9.5]], ['Ilha e portal', [700, 80, 260], [950, 26, 0]]] } } });

  /* ═════════════ SPHERE (LAS VEGAS) ═════════════
     157 m de diâmetro, 112 m de altura; exosfera com ~1,2 milhão de discos de LED (~54.000 m²) — aqui a Terra girando; tela interna de
     16K × 16K (~15.000 m²) que envolve a plateia; arena para ~17.500 pessoas; átrio de vidro na base. */
  const SP = { R: 78.5, yc: 33.5 };
  function sphere(Q, c, nv) {
    const { T, K } = c, R = SP.R, yc = SP.yc, seg = nv === 0 ? 72 : nv === 1 ? 36 : 16, thMax = Math.acos((8 - yc) / R);
    const led = K.textura('sphereTerra366', (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b2a5b'); gr.addColorStop(0.5, '#1561a8'); gr.addColorStop(1, '#0b2a5b'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const cont = [[0.12, 0.35, 0.09, 0.16], [0.2, 0.62, 0.05, 0.13], [0.45, 0.3, 0.07, 0.1], [0.5, 0.55, 0.06, 0.16], [0.7, 0.32, 0.16, 0.11], [0.82, 0.68, 0.05, 0.06]]; cont.forEach(([x, y, rx, ry], i) => { g.fillStyle = i % 2 ? '#3f8f3a' : '#6b8f3a'; g.beginPath(); g.ellipse(x * w, y * h, rx * w, ry * h, i * 0.6, 0, TAU); g.fill(); }); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(((i * 37) % 100) / 100 * w, ((i * 53) % 100) / 100 * h, 30, 6, 0.3, 0, TAU); g.fill(); } g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) g.fillRect(x + 3, y, 1, 4); }, 1024, 512, { emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.4 });
    if (led.emissiveMap !== led.map) { led.emissiveMap = led.map; led.needsUpdate = true; }
    Q.sub(0, 0, 0, { gira: { eixo: 'y', vel: 0.05 } }, (G) => G.add(new T.SphereGeometry(R, seg, Math.round(seg / 2), 0, TAU, 0, thMax), led, 0, yc, 0));
    Q.add(new T.CylinderGeometry(R * 0.93, R * 0.93, 8, seg, 1, true), K.vidro(0x9fb8c8, 0.45), 0, 4, 0); Q.add(new T.RingGeometry(R * 0.93, Math.sqrt(R * R - (8 - yc) ** 2), seg, 1).rotateX(Math.PI / 2), K.plastico(0x2b2f35, 0.6), 0, 8, 0);
    if (nv >= 1) return;
    /* interior: tela envolvente (meia esfera interna), plateia em degraus (220°), palco, piso */
    const tela = K.textura('sphereTela366', (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0e1b3d'); gr.addColorStop(0.45, '#f39a5b'); gr.addColorStop(0.6, '#ffd59a'); gr.addColorStop(1, '#3b2a1a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#2d2a3a'; g.beginPath(); g.moveTo(0, h * 0.62); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.55 + 0.08 * Math.sin(x * 0.02) + 0.04 * Math.sin(x * 0.07))); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(w * 0.5, h * 0.52, 26, 0, TAU); g.fill(); }, 1024, 512, { emissive: 0xffffff, emissiveIntensity: 0.9 });
    if (tela.emissiveMap !== tela.map) { tela.emissiveMap = tela.map; tela.needsUpdate = true; }
    const gt = new T.SphereGeometry(R - 8, 48, 24, Math.PI * 0.3, Math.PI * 1.4, Math.PI * 0.08, Math.PI * 0.5); O.inverter(gt); Q.add(gt, tela, 0, yc - 4, 0);
    const P = [[60, 0]]; for (let r = 0; r < 26; r++) { const y = 3 + r * 1.55, rr = 18 + r * 1.6; P.push([rr, y - 1.55 + (r ? 1.55 : 0)], [rr, y]); } P.push([62, 3 + 26 * 1.55]);
    const gs = new T.LatheGeometry(P.map(([a, b]) => new T.Vector2(a, b)), 48, Math.PI * 1.05, Math.PI * 1.2); Q.add(gs, K.tecido(0x22345a), 0, 0, 0, { ry: 0 });
    Q.cil(66, 66, 0.3, 0, 0.15, 0, K.plastico(0x1f2328, 0.8), { seg: 48 }); Q.caixa(24, 1.4, 12, -30, 0.7, 0, K.plastico(0x111111, 0.5), { semArred: true });
  }
  O.obra('sphere366', { rotulo: 'Sphere (Las Vegas, 2023) — 157 m × 112 m, exosfera de LEDs, tela interna 16K e arena', icone: '🔮', estudo: 'sphere',
    docs: { r: 'Sphere (Populous), 2018–2023: a maior construção esférica do mundo; a exosfera de LEDs aqui mostra a Terra girando.', u: 'Entre pelo átrio de vidro da base: a plateia em degraus diante da tela envolvente (16K). 🎥 no painel.' },
    modelos: { atual: { rotulo: 'Sphere com a exosfera (Terra) e o interior', w: 157, d: 157, h: 112, raio: 80, gerar: sphere,
      visitas: [['Plateia (diante da tela)', [40, 30, 10], [-40, 40, 0]], ['Vista da rua', [-200, 10, -120], [0, 50, 0]]] } } });

  window.ObrasModernas366 = { EF, MI, BR, SP };
})();
