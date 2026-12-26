/* js/objetos/obras-366-antigas.js — [366ª, lote 9] OBRAS DA ANTIGUIDADE: Grande Pirâmide de Gizé, Partenon, Panteão e Grande Muralha.
 * Cada uma com 3 níveis de detalhe (ver js/objetos/obras-366-base.js). Medidas: nota de pesquisa 245. */
(function () {
  'use strict';
  const O = window.Obras366; if (!O) return;
  const TAU = Math.PI * 2;

  /* ═════════════ GRANDE PIRÂMIDE DE GIZÉ ═════════════
     Base de 230,33 m (lado), altura original 146,6 m (inclinação 51,84°), hoje 138,5 m sem o revestimento de calcário de Tura.
     Entrada original na face norte a ~17 m; corredor descendente a 26,5°; corredor ascendente (39 m); Grande Galeria (46,7 m, 8,6 m de
     altura, 7 fiadas em mísula); Câmara da Rainha (5,75 × 5,23 m, teto em duas águas, 21 m); Câmara do Rei (10,47 × 5,23 × 5,97 m, granito,
     43 m) com o sarcófago; túnel de Al-Mamun (séc. IX, a 7 m — a entrada dos visitantes hoje). Corredores com 2,1 m de altura no modelo
     (o real tem ~1,2 m) para a câmera passar. Norte = −z. */
  const PI = { B: 115.165, H: 146.6, Hh: 138.5, alfa: Math.atan(146.6 / 115.165) };
  PI.zFace = (y) => -(PI.B - y / Math.tan(PI.alfa));
  function piramide(Q, c, nv, hoje) {
    const { K } = c, B = PI.B, H = PI.H, mCas = O.M(c, 'calcarioLiso'), mCore = O.M(c, 'calcario'), mGr = O.M(c, 'granito'), slant = Math.hypot(B, H);
    const faces = (mat, furosNorte, hTopo) => {
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dz], k) => {
        const U = [dz, 0, -dx], O0 = [B * dx - B * U[0], 0, B * dz - B * U[2]], Vd = [-B * dx, H, -B * dz];
        const vTop = hTopo ? hTopo / H * slant : slant, sTop = hTopo ? B * (1 - hTopo / H) : 0;
        const pts = hTopo ? [[0, 0], [2 * B, 0], [B + sTop, vTop], [B - sTop, vTop]] : [[0, 0], [2 * B, 0], [B, slant]];
        O.face(Q, mat, O0, U, Vd, pts, k === 0 ? furosNorte : null);
      });
      if (hTopo) { const s = B * (1 - hTopo / H); Q.caixa(2 * s, 0.4, 2 * s, 0, hTopo - 0.2, 0, mat, { semArred: true }); }
    };
    const vDe = (y) => y / Math.sin(PI.alfa), uDe = (x) => B - x;   /* face norte: u cresce para −x */
    const furo = (x, y0, y1, w) => [[uDe(x) - w / 2, vDe(y0)], [uDe(x) + w / 2, vDe(y0)], [uDe(x) + w / 2, vDe(y1)], [uDe(x) - w / 2, vDe(y1)]];
    if (nv >= 1) {
      faces(hoje ? mCore : mCas, null, hoje ? PI.Hh : 0);
      if (!hoje && nv === 1) Q.cil(0.01, 4.4, 4.0, 0, H - 2.0, 0, K.metal(0xd8b25a, 0.3), { seg: 4, ry: Math.PI / 4 });
      return;
    }
    /* ── nível 0 ── */
    const ent = [0, 16.9, PI.zFace(16.9)], dD = [0, -Math.sin(26.5 * Math.PI / 180), Math.cos(26.5 * Math.PI / 180)];
    const J = [0, ent[1] + dD[1] * 28, ent[2] + dD[2] * 28], fundo = [0, 0.6, J[2] + (J[1] - 0.6) / Math.tan(26.5 * Math.PI / 180)];
    const aS = 26 * Math.PI / 180, A = [0, J[1] + Math.sin(aS) * 39.3, J[2] + Math.cos(aS) * 39.3], G1 = [0, A[1] + Math.sin(aS) * 46.7, A[2] + Math.cos(aS) * 46.7];
    if (!hoje) {
      faces(mCas, [furo(0, 15.3, 19.2, 1.4)], 0);
      Q.cil(0.01, 4.4, 4.0, 0, H - 2.0, 0, K.metal(0xd8b25a, 0.3), { seg: 4, ry: Math.PI / 4 });   /* piramídio (cápsula dourada — hipótese) */
    } else {
      /* núcleo em degraus (fiadas de ~1 m): anéis de 4 blocos; o furo da entrada original e o túnel de Al-Mamun atravessam a face norte */
      const n = Math.round(PI.Hh), t = 3.2;
      for (let k = 0; k < n; k++) {
        const y0 = k * PI.Hh / n, y1 = (k + 1) * PI.Hh / n, s = B * (1 - y1 / H) + 0.35, ym = (y0 + y1) / 2, hh = y1 - y0;
        Q.caixa(2 * s, hh, t, 0, ym, s - t / 2, mCore, { semArred: true }); Q.caixa(t, hh, 2 * s - 2 * t, s - t / 2, ym, 0, mCore, { semArred: true }); Q.caixa(t, hh, 2 * s - 2 * t, -s + t / 2, ym, 0, mCore, { semArred: true });
        const corta = (ym > 14.8 && ym < 19.6) || (ym > 5.6 && ym < 9.4);
        if (!corta) Q.caixa(2 * s, hh, t, 0, ym, -s + t / 2, mCore, { semArred: true });
        else { const g = 1.1; Q.caixa(s - g, hh, t, -(s + g) / 2, ym, -s + t / 2, mCore, { semArred: true }); Q.caixa(s - g, hh, t, (s + g) / 2, ym, -s + t / 2, mCore, { semArred: true }); }
      }
      const s = B * (1 - PI.Hh / H) + 0.35; Q.caixa(2 * s, 0.4, 2 * s, 0, PI.Hh + 0.2, 0, mCore, { semArred: true });
      /* restos do revestimento na base (face norte) e o túnel de Al-Mamun (rocha bruta) até o corredor ascendente */
      O.face(Q, mCas, [B, 0, -B], [-1, 0, 0], [0, H, B], [[60, 0], [170, 0], [168, 3.2], [62, 3.2]]);
      const zT = PI.zFace(7), yA = J[1] + (-73 - J[2]) * Math.tan(aS);
      O.tunel(Q, mCore, [0, 6.6, zT - 2], [0, yA, -73.5], 2.0, 2.3, 0.8, { matPiso: mCore });
      O.escada(Q, mCore, -1.0, 0, zT - 12, 0, 2.0, 11, 0.6, 0.9);
    }
    /* corredor descendente (entrada → junção → segue para a câmara subterrânea, gradeado) */
    O.tunel(Q, mCore, [ent[0], ent[1] - 1.0, ent[2] - 1.5], J, 1.1, 2.1, 0.8);
    O.tunel(Q, mCore, J, fundo, 1.1, 2.1, 0.8); Q.caixa(1.1, 2.1, 0.06, 0, fundo[1] + 1.05, fundo[2] - 0.5, K.metal(0x2b2b2b), { semArred: true });
    /* corredor ascendente (com os 3 tampões de granito na base) */
    O.tunel(Q, mCore, J, A, 1.1, 2.1, 0.8); for (let i = 0; i < 3; i++) { const f = 0.02 + i * 0.045; Q.caixa(1.12, 0.25, 1.4, 0, J[1] + (A[1] - J[1]) * f + 2.2, J[2] + (A[2] - J[2]) * f, mGr, { semArred: true }); }
    /* corredor horizontal e Câmara da Rainha (teto em duas águas, nicho em mísula na parede leste) */
    O.tunel(Q, mCore, [0, A[1], A[2]], [0, A[1], -2.6], 1.1, 2.1, 0.8);
    const yQ = A[1] - 0.4; Q.caixa(5.23, 0.6, 5.75, 0, yQ - 0.3, 0, mCore, { semArred: true });
    [-1, 1].forEach((s) => Q.caixa(0.8, 4.7, 5.75, s * (5.23 / 2 + 0.4), yQ + 2.35, 0, mCore, { semArred: true }));
    Q.caixa(5.23 + 1.6, 4.7, 0.8, 0, yQ + 2.35, 2.875 + 0.4, mCore, { semArred: true });
    O.paredeVaos(Q, mCore, 0, yQ, -2.875 - 0.4, 0, 5.23 + 1.6, 4.7, 0.8, [[0, 0.4, 1.1, 2.1, 'reto']]);
    [-1, 1].forEach((s) => Q.caixa(3.2, 0.7, 6.0, s * 1.3, yQ + 4.7 + 0.85, 0, mCore, { rz: s * -0.53, semArred: true }));
    for (let i = 0; i < 4; i++) Q.caixa(0.8, 1.15, 1.6 - i * 0.3, 2.615 - 0.1, yQ + 0.6 + i * 1.15, 0, mCore, { semArred: true });
    /* Grande Galeria: rampas laterais, 7 fiadas em mísula (cada uma avança 7,5 cm), teto em degraus */
    O.tunel(Q, mCore, A, G1, 1.05, 2.0, 0.5, { semTeto: true, semPiso: false });
    const o = O.orient(Q.T, 0, G1[1] - A[1], G1[2] - A[2]), Lg = Math.hypot(G1[1] - A[1], G1[2] - A[2]), up = [0, Math.cos(aS), -Math.sin(aS)];
    [-1, 1].forEach((s) => { Q.add(new Q.T.BoxGeometry(0.5, 0.6, Lg), mCore, s * 0.78, (A[1] + G1[1]) / 2 + up[1] * 0.3, (A[2] + G1[2]) / 2 + up[2] * 0.3, Object.assign({ semArred: true }, o)); for (let f = 0; f < 7; f++) { const x = s * (1.03 + 0.3 - f * 0.075), hb = 2.3 + f * 0.9; Q.add(new Q.T.BoxGeometry(0.6, 0.92, Lg), mCore, x, (A[1] + G1[1]) / 2 + up[1] * hb, (A[2] + G1[2]) / 2 + up[2] * hb, Object.assign({ semArred: true }, o)); } });
    Q.add(new Q.T.BoxGeometry(2.4, 0.6, Lg), mCore, 0, (A[1] + G1[1]) / 2 + up[1] * 8.9, (A[2] + G1[2]) / 2 + up[2] * 8.9, Object.assign({ semArred: true }, o));
    /* grande degrau, antecâmara (granito, ranhuras das grades levadiças) e a Câmara do Rei */
    const yK = 43.03; Q.caixa(2.06, 0.9, 2.0, 0, G1[1] + 0.45 - 0.3, G1[2] + 1.0, mCore, { semArred: true }); O.tunel(Q, mGr, [0, yK, G1[2] + 2], [0, yK, 8.86], 1.1, 2.1, 0.8);
    for (let i = 0; i < 3; i++) Q.caixa(1.1, 0.35, 0.3, 0, yK + 2.1 - 0.18, G1[2] + 3.4 + i * 1.6, mGr, { semArred: true });
    const kx = 10.47 / 2, kz0 = 8.86, kz1 = 8.86 + 5.234, kzc = (kz0 + kz1) / 2, kh = 5.974;
    Q.caixa(10.47 + 2, 0.8, 5.234 + 2, 0, yK - 0.4, kzc, mGr, { semArred: true }); Q.caixa(10.47 + 2, 0.8, 5.234 + 2, 0, yK + kh + 0.4, kzc, mGr, { semArred: true });
    [-1, 1].forEach((s) => Q.caixa(1, kh, 5.234, s * (kx + 0.5), yK + kh / 2, kzc, mGr, { semArred: true }));
    Q.caixa(10.47 + 2, kh, 1, 0, yK + kh / 2, kz1 + 0.5, mGr, { semArred: true });
    O.paredeVaos(Q, mGr, 0, yK, kz0 - 0.5, 0, 10.47 + 2, kh, 1, [[kx - 1.3 - 0.55 - 3.2 + 3.2 - kx + 0, 0, 1.1, 2.1, 'reto']]);
    Q.caixa(2.28, 1.05, 0.98, -kx + 1.9, yK + 0.525, kzc, mGr, { semArred: true }); Q.caixa(1.98, 0.1, 0.68, -kx + 1.9, yK + 1.0, kzc, K.plastico(0x2a1e1c), { semArred: true });
    /* câmaras de alívio (5) sobre a Câmara do Rei — vigas de granito e o telhado em "V" de calcário (só vistas voando) */
    for (let i = 0; i < 5; i++) { const y = yK + kh + 0.8 + i * 1.5; for (let j = 0; j < 9; j++) Q.caixa(1.1, 0.9, 5.4, -kx + 0.6 + j * 1.15, y + 0.45, kzc, mGr, { semArred: true }); }
    [-1, 1].forEach((s) => Q.caixa(6.8, 1.4, 6.0, s * 2.6, yK + kh + 9.6, kzc, mCore, { rz: s * -0.6, semArred: true }));
  }
  O.obra('piramide-gize366', { rotulo: 'Grande Pirâmide de Gizé — 230,33 m de base, 146,6 m (original) com câmaras e corredores internos', icone: '🔺', estudo: 'piramide',
    docs: { r: 'Grande Pirâmide de Quéops (Khufu), Gizé, c. 2560 a.C.: a construção mais alta do mundo por ~3 800 anos.', u: 'Entre pela face norte (entrada original a 17 m ou, no modelo "hoje", pelo túnel de Al-Mamun a 7 m com escada) e suba pelo corredor ascendente e pela Grande Galeria até a Câmara do Rei. 🎥 no painel leva às câmaras. Os corredores têm 2,1 m no modelo (1,2 m no real).' },
    modelos: {
      original: { rotulo: 'Como construída (c. 2560 a.C.) — revestimento liso de calcário de Tura e piramídio', w: 230.4, d: 230.4, h: 146.6, raio: 140, gerar: (Q, c, n) => piramide(Q, c, n, false),
        visitas: [['Câmara do Rei', [-3.8, 44.7, 11.5], [4, 44.2, 11.5]], ['Grande Galeria', [0, 23.4, -38.5], [0, 40, 0]], ['Câmara da Rainha', [0, 22.8, -2], [0, 22, 2.5]], ['Entrada norte', [0, 22, -135], [0, 17, -100]]] },
      hoje: { rotulo: 'Hoje — 138,5 m, núcleo de blocos em degraus, túnel de Al-Mamun', w: 230.4, d: 230.4, h: 138.9, raio: 140, gerar: (Q, c, n) => piramide(Q, c, n, true),
        visitas: [['Câmara do Rei', [-3.8, 44.7, 11.5], [4, 44.2, 11.5]], ['Grande Galeria', [0, 23.4, -38.5], [0, 40, 0]], ['Túnel de Al-Mamun', [0, 8, -122], [0, 7, -105]], ['Topo', [0, 141, -12], [0, 120, -90]]] },
    } });

  /* ═════════════ PARTENON ═════════════
     Estilóbato 69,5 × 30,9 m sobre 3 degraus; 46 colunas dóricas de 10,43 m (Ø 1,9 m, 20 caneluras, êntase), 8 × 17; entablamento
     (arquitrave, friso de tríglifos e métopas, cornija) ~3,3 m; frontões a ~15°; cela com pronaos e opistódomo (6 colunas cada), naos com
     colunata dórica em dois andares em U, estátua de Atena Partenos (~11,5 m, ouro e marfim) diante de um espelho d'água; sala do tesouro
     com 4 colunas jônicas. */
  function partenon(Q, c, nv, hoje) {
    const { K } = c, m = O.pedra(c, 'marmore', nv), L = 69.5, W = 30.9, yS = 1.5, hc = 10.43, r = 0.95, yE = yS + hc, mTelha = O.M(c, 'calcarioLiso');
    for (let i = 0; i < 3; i++) Q.caixa(L + (3 - i) * 1.4, 0.5, W + (3 - i) * 1.4, 0, i * 0.5 + 0.25, 0, m, { semArred: true });
    const xs = Array.from({ length: 17 }, (_, i) => -L / 2 + 1.0 + i * (L - 2.0) / 16), zs = Array.from({ length: 8 }, (_, j) => -W / 2 + 1.0 + j * (W - 2.0) / 7);
    const pos = []; xs.forEach((x) => { pos.push([x, zs[0]]); pos.push([x, zs[7]]); }); zs.slice(1, 7).forEach((z) => { pos.push([xs[0], z]); pos.push([xs[16], z]); });
    const opc = { nivel: nv, can: nv === 0 ? 20 : 0, capitel: nv <= 1 ? 'dorico' : false };
    if (nv <= 1) pos.forEach(([x, z]) => O.coluna(Q, m, x, yS, z, r, hc - 0.72, opc));
    else pos.forEach(([x, z]) => Q.cil(r * 0.85, r, hc, x, yS + hc / 2, z, m, { seg: 6 }));
    /* entablamento */
    Q.caixa(L, 1.35, W, 0, yE + 0.675, 0, m, { semArred: true }); Q.caixa(L - 0.1, 1.35, W - 0.1, 0, yE + 1.35 + 0.675, 0, m, { semArred: true }); Q.caixa(L + 0.8, 0.6, W + 0.8, 0, yE + 2.7 + 0.3, 0, m, { semArred: true });
    if (nv === 0) {
      const tri = K.plastico(0x5b6b84, 0.6), n = 2 * 16 + 1, nz = 2 * 7 + 1;
      for (let i = 0; i < n; i++) { const x = -L / 2 + 1.0 + i * (L - 2.0) / (n - 1); [-1, 1].forEach((s) => Q.caixa(0.85, 1.3, 0.12, x, yE + 2.025, s * (W / 2 - 0.02), tri, { semArred: true })); }
      for (let j = 0; j < nz; j++) { const z = -W / 2 + 1.0 + j * (W - 2.0) / (nz - 1); [-1, 1].forEach((s) => Q.caixa(0.12, 1.3, 0.85, s * (L / 2 - 0.02), yE + 2.025, z, tri, { semArred: true })); }
      for (let i = 0; i < n - 1; i++) { const x = -L / 2 + 1.0 + (i + 0.5) * (L - 2.0) / (n - 1); [-1, 1].forEach((s) => Q.caixa(1.0, 1.15, 0.08, x, yE + 2.025, s * (W / 2 - 0.04), K.plastico(0xb4533a, 0.8), { semArred: true })); }
    }
    const yC = yE + 3.3, hp = (W / 2 + 0.4) * Math.tan(15 * Math.PI / 180);
    if (!hoje || nv === 0) {
      /* frontões (leste e oeste): tímpano e cornija inclinada */
      [-1, 1].forEach((s) => { O.face(Q, m, [s * (L / 2 - 0.3), yC, s * (W / 2 + 0.4) * 1], [0, 0, -s], [0, 1, 0], [[0, 0], [W + 0.8, 0], [W / 2 + 0.4, hp]], null, true); });
      if (nv === 0) [-1, 1].forEach((s) => { for (let k = 0; k < 9; k++) { const z = -W / 2 + 3 + k * (W - 6) / 8, h = (1 - Math.abs(z) / (W / 2)) * hp * 0.8; Q.caixa(0.9, h, 0.9, s * (L / 2 - 0.9), yC + h / 2, z, m, { semArred: true }); } });
    }
    if (!hoje) {
      /* telhado de telhas de mármore em duas águas, acrotérios */
      const sl = Math.hypot(W / 2 + 0.6, hp);
      [-1, 1].forEach((s) => Q.caixa(L + 0.6, 0.3, sl, 0, yC + hp / 2 + 0.15, s * (W / 4 + 0.3), mTelha, { rx: s * 15 * Math.PI / 180, semArred: true }));
      if (nv === 0) [-1, 1].forEach((s) => Q.caixa(0.6, 1.8, 0.6, s * (L / 2 - 0.3), yC + hp + 0.9, 0, m, { semArred: true }));
    }
    if (nv === 2) return;
    /* cela: paredes, pronaos e opistódomo (6 colunas), porta leste, naos com colunata em U, estátua, sala do tesouro */
    const cx0 = -24.2, cx1 = 24.2, cz = 9.6, e = 1.2, hW = hc + 1.2, ry = 0;
    const altW = hoje ? 1.2 : hW;
    [-1, 1].forEach((s) => Q.caixa(cx1 - cx0, altW, e, (cx0 + cx1) / 2, yS + altW / 2, s * (cz - e / 2), m, { semArred: true }));
    if (!hoje || nv === 0) { O.paredeVaos(Q, m, cx1 - e / 2, yS, 0, Math.PI / 2, 2 * cz, hoje ? hW * 0.4 : hW, e, [[0, 0, 4.9, 9.6, 'reto']]); O.paredeVaos(Q, m, cx0 + e / 2, yS, 0, Math.PI / 2, 2 * cz, hoje ? hW * 0.6 : hW, e, [[0, 0, 3.4, 7.2, 'reto']]); O.paredeVaos(Q, m, -9.0, yS, 0, Math.PI / 2, 2 * cz, altW, e, [[0, 0, 2.6, 6.0, 'reto']]); }
    void ry;
    [-1, 1].forEach((s) => { for (let j = 0; j < 6; j++) { const z = -cz + 1 + j * (2 * cz - 2) / 5; if (nv === 0) O.coluna(Q, m, s * 27.2, yS, z, 0.85, 9.3, { nivel: 0, can: 20, capitel: 'dorico' }); else Q.cil(0.72, 0.85, 10.0, s * 27.2, yS + 5, z, m, { seg: 8 }); } });
    if (nv === 0) {
      /* naos: colunata em U de dois andares (10 + 10 + 5) */
      const xs2 = Array.from({ length: 10 }, (_, i) => -6.4 + i * 2.95);
      const U = []; xs2.forEach((x) => { U.push([x, -5.4]); U.push([x, 5.4]); }); for (let j = 0; j < 5; j++) U.push([-6.4, -5.4 + j * 2.7]);
      U.forEach(([x, z]) => { O.coluna(Q, m, x, yS, z, 0.5, 5.6, { nivel: 0, can: 16, capitel: 'dorico' }); O.coluna(Q, m, x, yS + 6.4, z, 0.36, 4.0, { nivel: 0, can: 16, capitel: 'dorico' }); });
      Q.caixa(29.6, 0.45, 0.9, 7.2, yS + 6.2, -5.4, m, { semArred: true }); Q.caixa(29.6, 0.45, 0.9, 7.2, yS + 6.2, 5.4, m, { semArred: true });
      /* sala do tesouro (oeste): 4 colunas jônicas */
      [[-16.6, -3.2], [-16.6, 3.2], [-12.0, -3.2], [-12.0, 3.2]].forEach(([x, z]) => O.coluna(Q, m, x, yS, z, 0.55, hW - 1.2, { nivel: 0, capitel: true }));
      if (!hoje) {
        /* Atena Partenos (reconstrução): pedestal, figura com égide e lança, Nike na mão, escudo; espelho d'água à frente */
        const ouro = K.metal(0xd4af37, 0.28), marfim = K.plastico(0xf1e6cf, 0.5);
        Q.caixa(8.0, 1.2, 4.1, -4.6, yS + 0.6, 0, m, { semArred: true });
        Q.cil(1.1, 1.9, 6.0, -4.6, yS + 1.2 + 3.0, 0, ouro, { seg: 16 }); Q.cil(0.75, 1.1, 2.4, -4.6, yS + 1.2 + 7.2, 0, ouro, { seg: 16 }); Q.esfera(0.55, -4.6, yS + 1.2 + 8.9, 0, marfim, { seg: 14 }); Q.cil(0.1, 0.55, 1.2, -4.6, yS + 1.2 + 9.7, 0, ouro, { seg: 10 });
        Q.cil(0.06, 0.06, 11, -4.2, yS + 1.2 + 5.5, -1.6, ouro, { seg: 6 }); Q.cil(1.5, 1.5, 0.2, -4.0, yS + 1.2 + 1.6, 1.7, ouro, { seg: 20, rx: Math.PI / 2 }); /* [378ª] braço, mão e a coluna que a apoiava (a Nike era uma bola solta no ar) */ Q.cil(0.26, 0.32, 5.1, -3.0, yS + 1.2 + 2.55, 0.9, m, { seg: 12 }); Q.caixa(0.7, 0.18, 0.7, -3.0, yS + 1.2 + 5.18, 0.9, m, { semArred: true }); Q.tubo([[-4.1, yS + 1.2 + 7.7, 0.55], [-3.6, yS + 1.2 + 5.9, 0.85], [-2.9, yS + 1.2 + 5.45, 0.9]], 0.17, marfim, { curvo: true, seg: 8 }); Q.cil(0.12, 0.3, 1.1, -3.0, yS + 1.2 + 6.1, 0.9, ouro, { seg: 10 }); Q.esfera(0.14, -3.0, yS + 1.2 + 6.78, 0.9, marfim, { seg: 8 }); [-1, 1].forEach((k) => Q.caixa(0.05, 0.7, 0.4, -3.15, yS + 1.2 + 6.35, 0.9 + k * 0.3, ouro, { rx: k * 0.5, semArred: true }));
        Q.caixa(7.5, 0.05, 5.6, 2.4, yS + 0.03, 0, O.agua(c), { semArred: true });
        /* teto de caixotões (madeira) */
        Q.caixa(cx1 - cx0, 0.4, 2 * cz, 0, yE + 1.6, 0, K.madeira(0x6b4a2b), { semArred: true });
      }
    }
  }
  O.obra('partenon366', { rotulo: 'Partenon (Atenas, 447–432 a.C.) — 69,5 × 30,9 m, 46 colunas dóricas, cela com a Atena Partenos', icone: '🏛️', estudo: 'partenon',
    docs: { r: 'Partenon, templo de Atena na Acrópole de Atenas (Ictino, Calícrates e Fídias), mármore pentélico.', u: 'Suba os degraus do estilóbato e entre pela porta leste: na naos, a colunata em U de dois andares e a reconstrução da Atena Partenos com o espelho d\'água. O modelo "hoje" mostra a ruína sem telhado.' },
    modelos: {
      antigo: { rotulo: 'Como foi construído (438 a.C.) — telhado, frontões, cela e a estátua de Atena', w: 73.8, d: 35.2, h: 19.2, raio: 40, gerar: (Q, c, n) => partenon(Q, c, n, false), visitas: [['Atena Partenos', [12, 4.2, 0], [-4.6, 9, 0]], ['Fachada leste', [62, 7, 0], [0, 8, 0]], ['Colunata norte', [-30, 3, -17.3], [30, 6, -15.5]]] },
      hoje: { rotulo: 'Hoje — ruína sem telhado, restos da cela', w: 73.8, d: 35.2, h: 19.2, raio: 40, gerar: (Q, c, n) => partenon(Q, c, n, true), visitas: [['Fachada leste', [62, 7, 0], [0, 8, 0]], ['Dentro da cela', [18, 3.2, 0], [-20, 6, 0]]] },
    } });

  /* ═════════════ PANTEÃO ═════════════
     Rotunda de 43,3 m de diâmetro interno; a altura até o óculo é a mesma (uma esfera inteira cabe dentro); paredes de 6,2 m; óculo de
     8,2 m; caixotões em 5 anéis de 28; cúpula externa com anéis em degraus; pórtico de 33,1 × 15,5 m com 16 colunas de granito de 11,9 m
     (8 na frente e 2 fileiras de 4), frontão e a inscrição de Agripa; bloco de transição; portas de bronze de ~7,5 m. Pórtico ao norte (−z). */
  function panteao(Q, c, nv) {
    const { T, K } = c, Ri = 21.65, Ro = 27.85, yT = 30.2, seg = nv === 0 ? 64 : nv === 1 ? 32 : 16;
    const tij = O.M(c, 'tijolo'), conc = O.M(c, 'concreto'), mar = O.pedra(c, 'marmore', nv), gran = O.M(c, 'granito'), bronze = K.metal(0x6e5a3a, 0.45), chumbo = O.M(c, 'chumbo');
    if (nv === 2) { Q.cil(Ro, Ro, yT, 0, yT / 2, 0, tij, { seg }); Q.torno([[Ro, 0], [Ro - 4, 4], [Ro - 9, 8.5], [4.2, 13.3]], 0, yT, 0, chumbo, { seg }); Q.caixa(34, 24, 22, 0, 12, -Ro - 9, gran, { semArred: true }); return; }
    /* paredes da rotunda: abaixo de 12 m com o vão da porta (lathe parcial), acima inteira */
    const gap = 0.16, perfilA = [[Ri, 12], [Ri, 0], [Ro, 0], [Ro, 12]], perfilB = [[Ri, Ri], [Ri, 12], [Ro, 12], [Ro, yT], [Ri + 3.5, yT]];
    Q.add(new T.LatheGeometry(perfilA.map((p) => new T.Vector2(p[0], p[1])), seg, Math.PI + gap, TAU - 2 * gap), tij, 0, 0, 0);
    Q.add(new T.LatheGeometry(perfilB.map((p) => new T.Vector2(p[0], p[1])), seg), tij, 0, 0, 0);
    [-1, 1].forEach((s) => { const a = Math.PI + s * gap, rm = (Ri + Ro) / 2; Q.caixa(0.3, 12, Ro - Ri, Math.sin(a) * rm, 6, Math.cos(a) * rm, mar, { ry: a, semArred: true }); });
    Q.caixa(2 * Math.sin(gap) * Ri + 0.6, 0.4, Ro - Ri, 0, 12, -(Ri + Ro) / 2, mar, { semArred: true });
    /* cúpula: superfície interna (hemisfério até o óculo) e externa com 7 anéis em degraus */
    const rOc = 4.1, Pin = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI / 2, rr = Ri * Math.cos(a); if (rr < rOc) break; Pin.push([rr, Ri + Ri * Math.sin(a)]); } Pin.push([rOc, Ri + Math.sqrt(Ri * Ri - rOc * rOc)]);
    Q.torno(Pin.slice().reverse(), 0, 0, 0, conc, { seg });
    const yOc = Ri + Math.sqrt(Ri * Ri - rOc * rOc), Pout = [[Ro, yT]];
    for (let k = 0; k < 7 && nv === 0; k++) { const r0 = Ro - k * 1.05; Pout.push([r0 - 1.05, yT + k * 0.85], [r0 - 1.05, yT + (k + 1) * 0.85]); }
    const r7 = nv === 0 ? Ro - 7 * 1.05 : Ro - 6, y7 = nv === 0 ? yT + 7 * 0.85 : yT + 5.5; if (nv) Pout.push([r7, y7]);
    for (let i = 1; i <= 10; i++) { const t = i / 10, rr = r7 + (rOc + 0.6 - r7) * t, yy = y7 + (yOc + 0.4 - y7) * Math.sin(t * Math.PI / 2); Pout.push([rr, yy]); }
    Q.torno(Pout, 0, 0, 0, chumbo, { seg }); Q.add(new T.RingGeometry(rOc, rOc + 0.7, seg, 1).rotateX(-Math.PI / 2), bronze, 0, yOc + 0.4, 0);
    Q.torno([[rOc + 0.6, yOc + 0.4], [rOc, yOc + 0.4], [rOc, yOc]], 0, 0, 0, bronze, { seg });
    /* piso (mármore em quadrados e círculos) */
    Q.cil(Ri, Ri, 0.3, 0, 0.15, 0, O.M(c, 'pisoMarmore'), { seg });
    if (nv === 0) {
      /* caixotões: 28 nervuras e 6 anéis */
      const el = [8, 18.5, 28.5, 38, 47, 56].map((d) => d * Math.PI / 180);
      el.forEach((e) => Q.toro(Ri * Math.cos(e), 0.45, 0, Ri + Ri * Math.sin(e), 0, conc, { seg: 64, segT: 6, rx: Math.PI / 2 }));
      for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; for (let j = 0; j < 5; j++) { const e0 = el[j], e1 = el[j + 1], p = (e, d) => [Math.cos(a) * (Ri - d) * Math.cos(e), Ri + (Ri - d) * Math.sin(e), Math.sin(a) * (Ri - d) * Math.cos(e)]; O.barra(Q, conc, p(e0, 0.4), p(e1, 0.4), 0.8, 0.8); } }
      /* ordem inferior: 8 nichos com pares de colunas, cornija a 8,9 m, ático */
      for (let k = 1; k < 8; k++) { const a = Math.PI + k / 8 * TAU; [-1, 1].forEach((s) => { const aa = a + s * 0.085; O.coluna(Q, O.M(c, 'calcarioLiso'), Math.sin(aa) * (Ri - 0.7), 0.3, Math.cos(aa) * (Ri - 0.7), 0.5, 7.6, { nivel: 0, can: 24 }); }); Q.caixa(5.2, 7.4, 0.3, Math.sin(a) * (Ri - 0.02), 4.2, Math.cos(a) * (Ri - 0.02), K.plastico(0x5e4a3c, 0.8), { ry: a, semArred: true }); }
      Q.toro(Ri - 0.35, 0.5, 0, 8.9, 0, mar, { seg: 64, segT: 6, rx: Math.PI / 2 }); Q.toro(Ri - 0.25, 0.35, 0, Ri - 0.2, 0, mar, { seg: 64, segT: 6, rx: Math.PI / 2 });
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + 0.2; if (Math.abs(Math.cos(a) + 1) < 0.1) continue; Q.caixa(1.6, 3.0, 0.2, Math.sin(a) * (Ri - 0.05), 13.5, Math.cos(a) * (Ri - 0.05), K.plastico(0x7a5c4c, 0.7), { ry: a, semArred: true }); }
      /* altar-mor (nicho do fundo, sul) e a tumba de Rafael */
      Q.caixa(3.2, 1.1, 1.2, 0, 0.85, Ri - 1.4, mar, { semArred: true });
    }
    /* bloco de transição e pórtico */
    const zP0 = -Ro + 1.5, zP1 = -Ro - 6.5, zF = -Ro - 6.5 - 15.5, yCol = 0.9, hCol = 11.9;
    Q.caixa(34.2, 26.5, zP0 - zP1, 0, 13.25, (zP0 + zP1) / 2, tij, { semArred: true });
    if (nv === 0) O.paredeVaos(Q, mar, 0, 0, zP1 - 0.01, 0, 12, 14.5, 0.2, [[0, 0.3, 7.6, 12.2, 'reto']]);
    Q.caixa(6.6, 12.2, 0.25, -1.65 * 0 - 1.85, 6.4, zP0 - 0.4, bronze, { semArred: true }); Q.caixa(3.6, 12.2, 0.25, 1.85 + 1.8, 6.4, zP0 - 0.4, bronze, { semArred: true });
    void zP0; Q.caixa(34.2, 0.9, 16.2, 0, 0.45, (zP1 + zF) / 2, gran, { semArred: true });
    const xsF = Array.from({ length: 8 }, (_, i) => -14.7 + i * 4.2), cols = []; xsF.forEach((x) => cols.push([x, zF + 1.4])); [-14.7, -6.3, 6.3, 14.7].forEach((x) => { cols.push([x, zF + 6.3]); cols.push([x, zF + 11.2]); });
    cols.forEach(([x, z]) => { if (nv === 0) { O.coluna(Q, gran, x, yCol, z, 0.75, hCol + 0.5, { nivel: 1, matCap: mar, capitel: true, base: true, matBase: mar });   /* [378ª] as 16 colunas do pórtico pairavam 50 cm acima do piso */ Q.cil(0.95, 0.72, 1.4, x, yCol + 0.5 + hCol + 0.7, z, mar, { seg: 12 }); } else Q.cil(0.72, 0.75, hCol + 2, x, yCol + (hCol + 2) / 2, z, gran, { seg: 8 }); });
    const yE = yCol + hCol + 2.4, fr = K.textura('panteaoFriso366', (g, w, h) => { g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#3b3328'; g.font = 'bold ' + Math.round(h * 0.55) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M·AGRIPPA·L·F·COS·TERTIVM·FECIT', w / 2, h / 2); }, 1024, 64);
    Q.caixa(33.4, 1.5, 16, 0, yE + 0.75, (zP1 + zF) / 2, mar, { semArred: true }); Q.add(new T.PlaneGeometry(30, 1.3), fr, 0, yE + 2.2, zF - 0.25); Q.caixa(33.4, 1.5, 16, 0, yE + 2.2, (zP1 + zF) / 2 + 0.4, mar, { semArred: true }); Q.caixa(34.6, 0.7, 16.8, 0, yE + 3.3, (zP1 + zF) / 2, mar, { semArred: true });
    const yF = yE + 3.65, hpF = 17.3 * Math.tan(23 * Math.PI / 180);
    O.face(Q, mar, [-17.3, yF, zF - 0.35], [1, 0, 0], [0, 1, 0], [[0, 0], [34.6, 0], [17.3, hpF]], null, true);
    [-1, 1].forEach((s) => Q.caixa(19.2, 0.4, 17.8, s * 8.4, yF + hpF / 2 + 0.2, (zP1 + zF) / 2, chumbo, { rz: -s * 23 * Math.PI / 180, semArred: true }));
    O.face(Q, mar, [-17.1, 26.5, zP1 - 0.3], [1, 0, 0], [0, 1, 0], [[0, 0], [34.2, 0], [17.1, 6.5]], null, true);
  }
  O.obra('panteao366', { rotulo: 'Panteão (Roma, c. 125 d.C.) — cúpula de 43,3 m com óculo, caixotões e pórtico de 16 colunas', icone: '🏛️', estudo: 'panteao',
    docs: { r: 'Panteão de Adriano: maior cúpula de concreto não armado do mundo; a esfera de 43,3 m cabe inteira dentro da rotunda.', u: 'Entre pelo pórtico (16 colunas de granito) e pelas portas de bronze: a luz do óculo de 8,2 m percorre os caixotões. 🎥 no painel: centro da rotunda e o óculo.' },
    modelos: { antigo: { rotulo: 'Panteão (c. 125 d.C. — como está hoje, igreja de Santa Maria ad Martyres)', w: 56, d: 78, h: 45, raio: 45, gerar: panteao,
      visitas: [['Centro da rotunda', [0, 1.7, -14], [0, 30, 6]], ['Óculo (de cima)', [0, 50, -6], [0, 40, 0]], ['Pórtico', [0, 2, -60], [0, 10, -35]]] } } });

  /* ═════════════ GRANDE MURALHA (trecho Ming, tipo Badaling) ═════════════
     Muro de 7,8 m (base 6,5 m, topo 5,8 m), passadiço de tijolo, ameias externas de 1,7 m com seteiras, parapeito interno de 1 m, base de
     pedra e corpo de tijolo com argamassa de cal; torres de vigia de 2 andares (11 × 11 m, salas com janelas em arco, terraço com ameias)
     nas curvas; o trecho acompanha a serra (terreno incluído) e tem uma escada de acesso no começo. Todas as seções somam ~21.196 km. */
  const MUR = { pts: [[-185, 28], [-95, -12], [0, 22], [92, -24], [185, 12]], alt: [2, 18, 33, 21, 5], H: 7.8 };
  function amostrasMuralha(passo) {
    const P = MUR.pts, out = []; for (let i = 0; i < P.length - 1; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / passo)); for (let k = 0; k < n; k++) { const t = k / n, s = 0.5 - 0.5 * Math.cos(t * Math.PI); out.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, y: MUR.alt[i] + (MUR.alt[i + 1] - MUR.alt[i]) * s, seg: i }); } }
    const l = P[P.length - 1]; out.push({ x: l[0], z: l[1], y: MUR.alt[P.length - 1], seg: P.length - 2 }); return out;
  }
  function muralha(Q, c, nv) {
    const { T, K } = c, S = amostrasMuralha(nv === 0 ? 4 : nv === 1 ? 8 : 16), H = MUR.H, tij = O.M(c, 'tijoloCinza'), pedra = O.M(c, 'calcario'), grama = O.M(c, 'grama');
    /* serra (terreno) sob o muro */
    const pos = [], idx = [], perfil = [-48, -24, -6, 6, 24, 48];
    S.forEach((p, i) => { const q = S[Math.min(i + 1, S.length - 1)], r0 = S[Math.max(i - 1, 0)], dx = q.x - r0.x, dz = q.z - r0.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      perfil.forEach((d) => { const ad = Math.abs(d), y = ad <= 6 ? p.y - 0.2 : Math.max(0, p.y * (1 - (ad - 6) / 42) - 0.2); pos.push(p.x + nx * d, y, p.z + nz * d); }); });
    for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < perfil.length - 1; j++) { const a = i * perfil.length + j, b = a + 1, cc = a + perfil.length, d = cc + 1; idx.push(a, b, cc, b, d, cc); }   /* [378ª] a serra estava do avesso: só aparecia vista de baixo */
    const gT = new T.BufferGeometry(); gT.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gT.setIndex(idx); gT.computeVertexNormals(); Q.add(gT, grama, 0, 0, 0);
    /* muro: trechos entre amostras (corpo, passadiço, parapeitos) */
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) + 0.25, o = O.orient(T, dx, dy, dz), E = new T.Euler(o.rx, o.ry, o.rz, 'XYZ'), rt = new T.Vector3(1, 0, 0).applyEuler(E), m = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2];
      const put = (w, h, yy, off, mat) => Q.add(new T.BoxGeometry(w, h, L), mat, m[0] + rt.x * off, m[1] + yy, m[2] + rt.z * off, Object.assign({ semArred: true }, o));
      if (nv === 0) { put(6.4, 2.4, 1.2 - 0.5, 0, pedra); put(6.0, H - 2.4, 2.4 - 0.5 + (H - 2.4) / 2, 0, tij); } else put(6.2, H + 0.5, H / 2 - 0.25, 0, tij);
      if (nv <= 1) { put(0.5, 1.0, H + 0.5, 2.85, tij); if (nv === 1) put(0.5, 1.7, H + 0.85, -2.85, tij); }
      if (nv === 0) { const nm = Math.max(1, Math.round(L / 2.2)); for (let k = 0; k < nm; k++) { const f = (k + 0.5) / nm - 0.5; Q.add(new T.BoxGeometry(0.55, 1.7, L / nm - 0.7), tij, m[0] + rt.x * -2.85 + dx * f, m[1] + dy * f + H + 0.85, m[2] + rt.z * -2.85 + dz * f, Object.assign({ semArred: true }, o)); } put(0.55, 0.5, H + 0.25, -2.85, tij); }
    }
    /* torres de vigia nos vértices internos e nas pontas */
    MUR.pts.forEach(([x, z], i) => {
      const y = MUR.alt[i], p0 = MUR.pts[Math.max(0, i - 1)], p1 = MUR.pts[Math.min(MUR.pts.length - 1, i + 1)], ry = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), s = 11, h1 = H + 5.2;
      if (nv === 2) { Q.caixa(s, h1, s, x, y + h1 / 2 - 0.5, z, tij, { ry, semArred: true }); return; }
      Q.caixa(s + 0.6, H + 0.5, s + 0.6, x, y + H / 2 - 0.25, z, pedra, { ry, semArred: true });
      if (nv === 1) { Q.caixa(s, 5.2, s, x, y + H + 2.6, z, tij, { ry, semArred: true }); Q.caixa(s + 0.4, 1.6, s + 0.4, x, y + h1 + 0.8, z, tij, { ry, semArred: true }); return; }
      const cs = Math.cos(ry), sn = Math.sin(ry), L2 = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs], e = 1.0;
      [[0, s / 2 - e / 2, 0], [0, -s / 2 + e / 2, 0], [s / 2 - e / 2, 0, Math.PI / 2], [-s / 2 + e / 2, 0, Math.PI / 2]].forEach(([u, v, r], k) => { const [px, pz] = L2(u, v); O.paredeVaos(Q, tij, px, y + H, pz, ry + r, s, 5.2, e, k < 2 ? [[0, 0, 2.2, 2.6, 'redondo'], [-3.2, 1.0, 1.1, 1.4, 'redondo'], [3.2, 1.0, 1.1, 1.4, 'redondo']] : [[-3.2, 1.0, 1.1, 1.4, 'redondo'], [0, 1.0, 1.1, 1.4, 'redondo'], [3.2, 1.0, 1.1, 1.4, 'redondo']]); });
      Q.caixa(s, 0.5, s, x, y + H + 5.2 - 0.25, z, tij, { ry, semArred: true });
      for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) { const u = -s / 2 + 1.1 + j * (s - 2.2) / 4, [px, pz] = k < 2 ? L2(u, (k ? 1 : -1) * (s / 2 - 0.3)) : L2((k === 2 ? 1 : -1) * (s / 2 - 0.3), u); Q.caixa(1.1, 1.4, 1.1, px, y + h1 + 0.7, pz, tij, { ry, semArred: true }); }
      const [ex, ez] = L2(-s / 2 + 1.6, -s / 2 + 2); for (let k = 0; k < 9; k++) Q.caixa(1.2, 0.58, 0.5, ex, y + H + 0.29 + k * 0.58, ez + 0.5 * k * 0 + 0, pedra, { ry, semArred: true });
      void ez; Q.caixa(1.3, 0.3, 1.3, x, y + H + 0.05, z, K.madeira(0x5a3d22), { ry, semArred: true });
    });
    /* escada de acesso no começo (do chão ao passadiço) */
    if (nv === 0) { const [x0, z0] = MUR.pts[0], y0 = MUR.alt[0]; O.escada(Q, pedra, x0 - 11, 0, z0 + 8, Math.PI / 2, 3.0, Math.round((y0 + H) / 0.3), 0.3, 0.45); }
  }
  O.obra('muralha-china366', { rotulo: 'Grande Muralha da China — trecho Ming (tipo Badaling) com torres de vigia, ameias e a serra', icone: '🧱', estudo: 'muralha',
    docs: { r: 'Grande Muralha: muros, torres e fortes de vários séculos que somam ~21.196 km; aqui um trecho de ~400 m da dinastia Ming (1368–1644).', u: 'Suba pela escada do começo e ande pelo passadiço (com subidas e descidas da serra), entre nas torres de vigia (salas com janelas em arco) e suba ao terraço. 🎥 no painel.' },
    modelos: { ming: { rotulo: 'Trecho Ming (~400 m, 5 torres) sobre a serra', w: 470, d: 160, h: 47, raio: 200, gerar: muralha,
      visitas: [['Passadiço no alto da serra', [-34, 39.6, 9.9], [0, 42.5, 22]], ['Dentro da torre', [-3, 42.4, 21], [4, 42.2, 23]], ['Vista da serra', [-60, 60, 120], [0, 30, 0]]] } } });

  window.ObrasAntigas366 = { PI, MUR };
})();
