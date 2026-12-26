/* =====================================================================================================================
 * [187ª] Objetos detalhados — MOBILIÁRIO E DECORAÇÃO (Ferramentas › Objetos › Mobiliário). Substitui caixas/cilindros antigos.
 *   mesa · cadeira · poltrona (poltrona/sofás/puff) · armario · estante · lixeira · extintor · planta · caixa-som · caixa-generica
 * Medidas: assets/pesquisas/pesquisa-objetos-detalhados.md (NBR 13966 mesas 70–75 cm; cadeira giratória da Prodam/SP; Pandin;
 * extintores pela NT 2-01: alça ≤ 1,60 m, fundo ≥ 10 cm do piso).
 * Frente = +z local (o lado de quem senta/usa); base em y = 0.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar, tex } = window.ObjDet;
  const TAU = Math.PI * 2;

  // ─────────────────────────── MESAS ───────────────────────────
  function pesTubo(P, K, W, D, h, rec, mat) { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.04, h, 0.04, sx * (W / 2 - rec), h / 2, sz * (D / 2 - rec), mat)); }
  function mesaEscritorio(P, c, s) {
    const { K, W, H, D, cor } = c, tampo = K.madeira(cor || s.corTampo || 0xb8a284, 'mdf'), est = K.pintado(s.corEst || 0x2d3035), esp = 0.025, ht = H - esp;
    if (s.L) {   /* tampo em L: braço principal ao longo de x (fundo) + retorno à direita */
      const T = c.T, sh = new T.Shape(), pr = 0.6;
      sh.moveTo(-W / 2, -D / 2); sh.lineTo(W / 2, -D / 2); sh.lineTo(W / 2, D / 2); sh.lineTo(W / 2 - pr, D / 2); sh.lineTo(W / 2 - pr, -D / 2 + pr); sh.lineTo(-W / 2, -D / 2 + pr); sh.lineTo(-W / 2, -D / 2);
      const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }); g.rotateX(Math.PI / 2); g.translate(0, H, 0); P.add(g, tampo, 0, 0, 0, { tinta: true });
      [[-W / 2 + 0.05, -D / 2 + pr / 2], [W / 2 - pr / 2, D / 2 - 0.05], [W / 2 - pr / 2, -D / 2 + pr / 2]].forEach(([x, z], i) => { if (i < 2) { P.caixa(0.05, ht, pr - 0.08, x, ht / 2, z, est, { ry: i === 1 ? Math.PI / 2 : 0 }); P.caixa(0.06, 0.03, pr - 0.04, x, 0.015, z, est, { ry: i === 1 ? Math.PI / 2 : 0 }); } });
      P.caixa(W - pr - 0.05, 0.35, 0.018, -pr / 2, H - 0.25, -D / 2 + 0.06, est);   /* saia de privacidade */
      P.cil(0.03, 0.03, 0.006, W / 2 - pr / 2, H + 0.003, -D / 2 + pr / 2, K.plastico(0x1b1c1f), { seg: 20 });   /* passa-cabo no canto */
      return;
    }
    P.caixa(W, esp, D, 0, H - esp / 2, 0, tampo, { r: 0.004, chanfro: 0.002, tinta: true });
    P.caixa(W - 0.004, 0.003, D - 0.004, 0, H - esp - 0.0015, 0, K.plastico(0x2a2b2e));   /* fita de borda inferior */
    // pés em painel metálico "T" invertido (laterais) + travessa + saia frontal
    [-1, 1].forEach((sx) => { const x = sx * (W / 2 - 0.06); P.caixa(0.05, ht - 0.03, 0.05, x, (ht - 0.03) / 2 + 0.03, 0, est, { r: 0.004 }); P.caixa(0.06, 0.03, D - 0.06, x, 0.015, 0, est, { r: 0.004 }); P.caixa(0.05, 0.03, D - 0.1, x, ht - 0.015, 0, est); [-1, 1].forEach((sz) => P.cil(0.012, 0.012, 0.01, x, 0.005, sz * (D / 2 - 0.05), K.borracha(), { seg: 10 })); });
    P.caixa(W - 0.14, 0.05, 0.03, 0, ht - 0.05, -D / 2 + 0.08, est);
    /* [272ª] Mesas 30 e 31: "a tábua rente ao tampo vai de uma perna até a outra, não fica no ar" — a saia encosta no tampo (sem fresta) e nas
       faces de trás das duas pernas (antes ficava atrás, solta entre as travessas de cima) */
    if (s.saia !== false) P.caixa(W - 0.12, 0.32, 0.016, 0, ht - 0.16, -0.025 - 0.008, K.madeira(cor || s.corTampo || 0xb8a284, 'mdf'));
    P.cil(0.03, 0.03, 0.006, W / 2 - 0.12, H + 0.003, -D / 2 + 0.08, K.plastico(0x1b1c1f), { seg: 20 });   /* passa-cabo Ø 60 mm */
  }
  function mesaRedonda(P, c) {
    const { K, W, H, cor } = c, R = W / 2, tampo = K.madeira(cor || 0x8a6a4a, 'mdf'), est = K.pintado(0x2b2d31);
    P.cil(R, R, 0.03, 0, H - 0.015, 0, tampo, { seg: 40, tinta: true });
    P.cil(0.04, 0.04, H - 0.06, 0, (H - 0.06) / 2 + 0.03, 0, est, { seg: 16 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; P.caixa(0.05, 0.03, R * 0.85, Math.sin(a) * R * 0.42, 0.015, Math.cos(a) * R * 0.42, est, { ry: a }); P.cil(0.015, 0.015, 0.01, Math.sin(a) * R * 0.83, 0.005, Math.cos(a) * R * 0.83, K.borracha(), { seg: 10 }); }
    P.cil(0.16, 0.16, 0.02, 0, H - 0.04, 0, est, { seg: 20 });
  }
  function mesaReuniao(P, c) {
    const { K, W, H, D, cor, T } = c, tampo = K.madeira(cor || 0x6f4e37), est = K.pintado(0x2b2d31);
    const sh = c.retArred(W, D, D * 0.45), g = new T.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 14 }); g.rotateX(Math.PI / 2); g.translate(0, H, 0); P.add(g, tampo, 0, 0, 0, { tinta: true });
    [-1, 1].forEach((sx) => { const x = sx * W * 0.3; P.caixa(0.2, H - 0.07, 0.08, x, (H - 0.07) / 2 + 0.03, 0, est, { r: 0.01 }); P.caixa(0.5, 0.03, D * 0.75, x, 0.015, 0, est, { r: 0.01 }); });
    P.caixa(0.3, 0.008, 0.12, 0, H + 0.006, 0, K.metal(0x9aa0a6, 0.3), { r: 0.01 });   /* caixa de tomadas/rede no tampo */
  }
  function mesaJantar(P, c, s) {
    const { K, W, H, D, cor } = c, mad = K.madeira(cor || 0x7a4e2d), esp = 0.035;
    if (s.vidro) { P.caixa(W, 0.01, D, 0, H - 0.005, 0, K.vidro(0xcfe8ee, 0.35), { solta: true }); P.caixa(W - 0.06, 0.04, D - 0.06, 0, H - 0.03, 0, mad, { tinta: true }); P.caixa(W - 0.1, 0.02, D - 0.1, 0, 0.12, 0, mad); }
    else P.caixa(W, esp, D, 0, H - esp / 2, 0, mad, { r: 0.006, tinta: true });
    P.caixa(W - 0.12, 0.08, 0.025, 0, H - esp - 0.04, D / 2 - 0.06, mad); P.caixa(W - 0.12, 0.08, 0.025, 0, H - esp - 0.04, -D / 2 + 0.06, mad);
    [-1, 1].forEach((sx) => P.caixa(0.025, 0.08, D - 0.12, sx * (W / 2 - 0.06), H - esp - 0.04, 0, mad));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.torno([[0.02, 0], [0.028, 0.02], [0.022, 0.08], [0.03, 0.2], [0.024, (H - esp) * 0.6], [0.028, H - esp - 0.08], [0.03, H - esp]], sx * (W / 2 - 0.07), 0, sz * (D / 2 - 0.07), mad, { seg: 12 }));
  }
  registrar('mesa', { padrao: 'escritorio120', modelos: {
    /* [271ª] "Coloque número nas mesas que ainda não têm": as genéricas viram Mesa 30 a 36 (as reais vão até a 29) */
    escritorio120: { rotulo: 'Mesa 30 — de escritório 120 × 60 cm, tampo MDF 25 mm, pés de aço (NBR 13966)', info: 'Altura 74 cm, saia de privacidade e passa-cabo', w: 1.2, d: 0.6, h: 0.74, build: (P, c) => mesaEscritorio(P, c, {}) },
    escritorio160: { rotulo: 'Mesa 31 — de escritório 160 × 70 cm', w: 1.6, d: 0.7, h: 0.74, build: (P, c) => mesaEscritorio(P, c, {}) },
    em_L: { rotulo: 'Mesa 32 — em L 150 × 150 cm (estação de trabalho)', info: 'Braços de 60 cm de profundidade, passa-cabo no canto', w: 1.5, d: 1.5, h: 0.74, build: (P, c) => mesaEscritorio(P, c, { L: true }), vazio: (lx, lz, W, D) => lx < W / 2 - 0.6 && lz > -D / 2 + 0.6 },
    reuniao_redonda: { rotulo: 'Mesa 33 — de reunião redonda Ø 120 cm (4 lugares)', w: 1.2, d: 1.2, h: 0.74, build: mesaRedonda },
    reuniao_8: { rotulo: 'Mesa 34 — de reunião 240 × 110 cm (8 lugares), com caixa de tomadas', w: 2.4, d: 1.1, h: 0.75, build: mesaReuniao },
    jantar: { rotulo: 'Mesa 35 — de jantar de madeira maciça 160 × 90 cm, pés torneados', w: 1.6, d: 0.9, h: 0.78, build: (P, c) => mesaJantar(P, c, {}) },
    centro: { rotulo: 'Mesa 36 — de centro 100 × 60 cm com tampo de vidro', w: 1.0, d: 0.6, h: 0.4, build: (P, c) => mesaJantar(P, c, { vidro: true }) },
  } });

  // ─────────────────────────── CADEIRAS ───────────────────────────
  function baseEstrela(P, K, R, y, mat) {
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5, x = Math.sin(a) * R, z = Math.cos(a) * R;
      P.caixa(0.05, 0.035, R, x / 2, y + 0.05, z / 2, mat, { ry: a, r: 0.012 });
      P.cil(0.008, 0.008, 0.03, x, y + 0.035, z, K.metal(0x333539));
      P.cilDeitado(0.027, 0.022, 'x', x, 0.027, z, K.borracha(0x1b1c1e), { ry: a });   /* rodízio duplo Ø 55 mm */
      P.cilDeitado(0.027, 0.022, 'x', x, 0.027, z + 0.0001, K.borracha(0x1b1c1e), { ry: a + Math.PI / 2 * 0 });
    }
    P.cil(0.05, 0.06, 0.04, 0, y + 0.06, 0, mat, { seg: 16 });
  }
  function giratoria(P, c, s) {
    const { K, W, H, D, cor } = c, est = K.plastico(0x1d1e21, 0.5), est2 = K.metal(0x1d1e21, 0.4), est3 = s.malha ? K.textura('malha_cad', (g, w, h) => { g.fillStyle = '#26282c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#141517'; g.lineWidth = 2; for (let i = -h; i < w; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } }, 128, 128, { roughness: 0.9 }) : null;
    const tecido = K.tecido(cor || s.cor || 0x2a2d33), R = Math.min(W, D) / 2 - 0.03, ya = s.yAssento;
    baseEstrela(P, K, R, 0, est);
    P.cil(0.025, 0.025, ya - 0.17, 0, 0.1 + (ya - 0.17) / 2, 0, K.cromo(), { seg: 14 });      /* pistão a gás */
    P.caixa(0.22, 0.05, 0.24, 0, ya - 0.07, 0, est2, { r: 0.01 });                               /* mecanismo relax */
    P.cilDeitado(0.006, 0.12, 'x', 0.16, ya - 0.08, 0.05, est);                                  /* alavanca */
    P.caixa(s.la, 0.08, s.pa, 0, ya - 0.02, 0.02, tecido, { r: 0.05, chanfro: 0.025, tinta: true });  /* assento estofado */
    // encosto (curvo) + haste
    const he = s.he, ye = ya + 0.08, ze = -s.pa / 2 + 0.02;
    if (s.cabeca) {
      /* [278ª] Cadeira presidente: "a parte do encosto para a cabeça está voando ('no ar'), deve ser integrada ao restante da estrutura".
         Antes o apoio de cabeça ficava 13 cm atrás do topo do encosto, com outra inclinação, e a lâmina que deveria segurá-lo pendia solta
         atrás dele. Agora encosto e apoio de cabeça ficam no MESMO plano (inclinado ~6° para trás), presos por uma coluna de aço contínua
         nas costas — do mecanismo, sob o assento, até o meio do apoio de cabeça — e por duas hastes cromadas de regulagem que saem do topo
         do encosto e entram no apoio. Altura total = os 1,23 m do catálogo (antes o apoio passava de 1,40 m). */
      const a = -0.1, ca = Math.cos(a), sa = Math.sin(a), y0 = ya + 0.05, z0 = ze - 0.075;   /* pé do encosto (meio da espessura) */
      const pt = (ly, lz) => [y0 + ly * ca - lz * sa, z0 + ly * sa + lz * ca];                /* (ao longo do encosto, espessura) → (y, z) */
      const hc = 0.17, fr = 0.025, yc = he + fr + hc / 2, lzC = -0.052, ly0 = -0.13, ly1 = he + fr + hc * 0.75;
      let [y, z] = pt(he / 2, 0); P.caixa(s.le, he, 0.08, 0, y, z, tecido, { r: 0.06, chanfro: 0.03, rx: a, tinta: true });          /* encosto */
      [y, z] = pt(yc, 0.004); P.caixa(0.33, hc, 0.075, 0, y, z, tecido, { r: 0.05, chanfro: 0.025, rx: a, tinta: true });            /* apoio de cabeça */
      [y, z] = pt(he + fr / 2, 0); [-1, 1].forEach((sx) => P.cil(0.008, 0.008, fr + 0.09, sx * 0.09, y, z, K.cromo(), { seg: 10, rx: a }));   /* hastes de regulagem */
      [y, z] = pt((ly0 + ly1) / 2, lzC); P.caixa(0.07, ly1 - ly0, 0.03, 0, y, z, est2, { r: 0.008, rx: a });                         /* coluna do encosto */
      const [yb, zb] = pt(ly0, lzC), zFim = zb - 0.015, zIni = -0.1;                                                                    /* braço até o mecanismo */
      P.caixa(0.07, 0.04, zIni - zFim, 0, yb + 0.02, (zIni + zFim) / 2, est2, { r: 0.008 });
    } else {
      P.caixa(0.06, 0.04, 0.16, 0, ya - 0.04, ze - 0.03, est2);
      P.caixa(0.06, 0.25, 0.03, 0, ya + 0.08, ze - 0.11, est2, { rx: 0.12 });
      if (s.malha) { P.caixa(s.le, he, 0.02, 0, ye + he / 2, ze - 0.09, est3, { r: 0.03, rx: 0.12 }); P.caixa(s.le + 0.03, he + 0.03, 0.015, 0, ye + he / 2, ze - 0.1, est, { r: 0.04, rx: 0.12 }); }
      else P.caixa(s.le, he, 0.08, 0, ye + he / 2, ze - 0.08, tecido, { r: 0.06, chanfro: 0.03, rx: 0.12, tinta: true });
    }
    /* [278ª] braços: o montante ficava 1,25 cm ao lado do assento, sem tocar em nada (presidente e executiva). Agora desce até a altura do
       mecanismo e uma travessa sob o assento o prende ao mecanismo (braço em "L", como nas cadeiras reais) */
    if (s.bracos) [-1, 1].forEach((sx) => { const x = sx * (s.la / 2 + 0.03), xi = sx * 0.09; P.caixa(0.035, 0.28, 0.05, x, ya + 0.04, 0.0, est, { r: 0.01 }); P.caixa(Math.abs(x - xi) + 0.0175, 0.03, 0.05, (x + sx * 0.0175 + xi) / 2, ya - 0.085, 0.0, est, { r: 0.008 }); P.caixa(0.06, 0.03, 0.24, x, ya + 0.19, 0.02, K.borracha(0x2c2d30), { r: 0.012 }); });
  }
  function cadeiraFixa(P, c, s) {
    const { K, W, H, D, cor } = c, est = K.pintado(0x1f2023), tecido = K.tecido(cor || s.cor || 0x24364f), ya = 0.46;
    if (s.plastica) {   /* monobloco de polipropileno: assento, encosto vazado e pernas numa peça */
      /* [224ª] "parece desmontada, as partes não se encaixam" — refeita com as peças PRESAS umas nas outras: as pernas saem dos cantos do
         assento (abertas para fora, tubos de ponto a ponto), as traseiras continuam para cima e viram os montantes do encosto, e as
         travessas do encosto ficam exatamente sobre a linha inclinada entre esses montantes (de montante a montante). Saia em volta do
         assento e braços que ligam o encosto à perna dianteira, como numa cadeira monobloco de verdade. */
      const pl = K.plastico(cor || 0xf2f2ef, 0.55), rp = 0.017, zf = D / 2 - 0.05, zt = -D / 2 + 0.11, xs = W / 2 - 0.035;
      const ySa = ya, zSa0 = zt - 0.015, zSa1 = zf + 0.025;
      P.caixa(W - 0.03, 0.03, zSa1 - zSa0, 0, ySa, (zSa0 + zSa1) / 2, pl, { r: 0.012, tinta: true });                                     /* assento */
      P.caixa(W - 0.03, 0.045, 0.018, 0, ySa - 0.03, zSa1 - 0.009, pl, { tinta: true });                                                   /* saia frontal */
      [-1, 1].forEach((sx) => P.caixa(0.018, 0.045, zSa1 - zSa0, sx * (W / 2 - 0.024), ySa - 0.03, (zSa0 + zSa1) / 2, pl, { tinta: true })); /* saias laterais */
      const yTopo = H - 0.025, zTopo = zt - 0.1, xTopo = xs - 0.015;
      [-1, 1].forEach((sx) => {
        P.tubo([[sx * xs, ySa - 0.01, zf], [sx * (xs + 0.03), 0.012, zf + 0.04]], rp, pl, { tinta: true });                               /* perna dianteira */
        P.tubo([[sx * (xs + 0.03), 0.012, zt - 0.06], [sx * xs, ySa - 0.01, zt], [sx * xTopo, yTopo, zTopo]], rp, pl, { tinta: true });   /* perna traseira + montante do encosto */
        P.tubo([[sx * xs, ySa + 0.2, zt - 0.045], [sx * (xs + 0.012), ySa + 0.2, zf - 0.05], [sx * xs, ySa - 0.01, zf]], 0.014, pl, { tinta: true });   /* braço */
      });
      const ang = Math.atan2(zt - zTopo, yTopo - ySa);   /* inclinação do encosto */
      for (let i = 0; i < 6; i++) {
        const t = 0.28 + i * 0.14, y = ySa + t * (yTopo - ySa), z = zt + t * (zTopo - zt), x = xs + t * (xTopo - xs);
        P.caixa(2 * x, i === 5 ? 0.06 : 0.04, 0.016, 0, y, z, pl, { r: 0.006, rx: -ang, tinta: true });
      }
      return;
    }
    if (s.madeira) {
      const mad = K.madeira(cor || 0x6d4428);
      P.caixa(W - 0.02, 0.04, D - 0.06, 0, ya, 0.02, K.tecido(0xd8cfc0), { r: 0.02 });
      P.caixa(W, 0.03, D - 0.04, 0, ya - 0.035, 0.02, mad);
      [[-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.035, ya - 0.05, 0.035, sx * (W / 2 - 0.03), (ya - 0.05) / 2, sz * (D / 2 - 0.04), mad));
      [-1, 1].forEach((sx) => P.caixa(0.035, H, 0.035, sx * (W / 2 - 0.03), H / 2, -D / 2 + 0.03, mad, { rx: -0.05 }));
      [0.62, 0.78].forEach((y) => P.caixa(W - 0.06, 0.06, 0.02, 0, y, -D / 2 + 0.02 - (y - 0.5) * 0.05, mad));
      return;
    }
    P.caixa(W - 0.04, 0.06, D - 0.08, 0, ya, 0.03, tecido, { r: 0.04, tinta: true });
    P.caixa(W - 0.06, H - ya - 0.12, 0.05, 0, ya + 0.08 + (H - ya - 0.12) / 2, -D / 2 + 0.06, tecido, { r: 0.04, rx: -0.08, tinta: true });
    // estrutura em "S" de tubo de aço (interlocutor)
    [-1, 1].forEach((sx) => { const x = sx * (W / 2 - 0.03); P.tubo([[x, 0.012, -D / 2 + 0.05], [x, 0.012, D / 2 - 0.04], [x, 0.04, D / 2 - 0.02], [x, ya - 0.06, D / 2 - 0.03], [x, ya - 0.035, D / 2 - 0.07], [x, ya - 0.035, -D / 2 + 0.07], [x, ya, -D / 2 + 0.05], [x, H - 0.06, -D / 2 + 0.03]], 0.011, est, { curvo: true }); });   /* balanço (cantilever): corre no chão, sobe na frente, volta sob o assento e vira encosto */
  }
  function longarina(P, c) {
    /* [278ª] Longarina: "os descansos para os braços estão voando, devem ser integrados ao restante da estrutura". Antes os braços eram
       blocos soltos 2 cm acima dos assentos, e assentos e encostos também não tocavam a viga. Agora:
       • braços (nas 2 pontas e entre os assentos) = montante de aço que nasce DENTRO da viga + apoio de braço no topo;
       • cada assento tem 2 suportes de tubo em "L" apoiados na viga, que passam sob o assento e sobem pelas costas até o encosto;
       • os assentos ficam nos vãos entre os montantes (folga de 6 mm), sem se atravessarem. */
    const { K, W, D, cor } = c, est = K.pintado(0x1f2023), n = Math.max(2, Math.round(W / 0.56));
    const yV = 0.36, zV = -0.02, topoV = yV + 0.025, mb = 0.04, xm0 = W / 2 - 0.025, passo = (2 * xm0) / n;
    P.caixa(W - 0.04, 0.05, 0.06, 0, yV, zV, est);                                                                                         /* viga */
    [-1, 1].forEach((sx) => { const x = sx * (W / 2 - 0.08); P.caixa(0.05, yV, 0.05, x, yV / 2, zV, est); P.caixa(0.05, 0.03, D - 0.06, x, 0.015, 0, est); });   /* pés */
    const yApoio = 0.655, apoio = K.borracha(0x2c2d30);
    for (let k = 0; k <= n; k++) {   /* braços: montante (da viga ao apoio) + apoio */
      const x = -xm0 + passo * k, y0 = yV - 0.015, y1 = yApoio - 0.01;
      P.caixa(mb, y1 - y0, 0.04, x, (y0 + y1) / 2, zV, est, { r: 0.006 });
      P.caixa(0.055, 0.03, 0.28, x, yApoio, 0.03, apoio, { r: 0.012 });
    }
    for (let i = 0; i < n; i++) { const x = -xm0 + passo * (i + 0.5); giratoriaAssento(P, K, x, passo - mb - 0.012, D, cor, est); }
  }
  function giratoriaAssento(P, K, x, w, D, cor, est) {
    const tec = K.tecido(cor || 0x2a2d33), a = -0.1, yE = 0.68, zE = -D / 2 + 0.07;
    P.caixa(w, 0.06, D * 0.72, x, 0.43, 0.04, tec, { r: 0.04, tinta: true });
    P.caixa(w, 0.4, 0.05, x, yE, zE, tec, { r: 0.05, rx: a, tinta: true });
    /* [278ª] suportes em "L" (tubo Ø 24 mm): sob o assento, encostando na viga e no assento, e subindo pelas costas do encosto */
    const pt = (ly) => [yE + ly * Math.cos(a) + 0.036 * Math.sin(a), zE + ly * Math.sin(a) - 0.036 * Math.cos(a)];
    const [ya, za] = pt(-0.15), [yb, zb] = pt(0.1);
    [-1, 1].forEach((sx) => { const xs = x + sx * Math.min(0.15, w / 2 - 0.06); P.tubo([[xs, 0.393, 0.17], [xs, 0.393, -D / 2 + 0.1], [xs, ya, za], [xs, yb, zb]], 0.012, est, { curvo: true }); });
  }
  registrar('cadeira', { padrao: 'presidente', modelos: {
    presidente: { rotulo: 'Cadeira giratória presidente (encosto alto e apoio de cabeça)', info: 'Base de 5 pontas Ø 70 cm, rodízios duplos de 55 mm; assento 52 × 45 cm a 48–58 cm do chão; braços reguláveis', w: 0.7, d: 0.7, h: 1.23, build: (P, c) => giratoria(P, c, { yAssento: 0.53, la: 0.52, pa: 0.46, le: 0.48, he: 0.46, cabeca: true, bracos: true }) },
    executiva_tela: { rotulo: 'Cadeira giratória executiva com encosto de tela (mesh)', w: 0.64, d: 0.64, h: 1.05, build: (P, c) => giratoria(P, c, { yAssento: 0.5, la: 0.48, pa: 0.45, le: 0.46, he: 0.48, malha: true, bracos: true }) },
    secretaria: { rotulo: 'Cadeira giratória secretária (sem braços)', w: 0.6, d: 0.6, h: 0.92, build: (P, c) => giratoria(P, c, { yAssento: 0.48, la: 0.45, pa: 0.43, le: 0.4, he: 0.36 }) },
    interlocutor: { rotulo: 'Cadeira fixa interlocutor, estrutura em "S" de tubo de aço', w: 0.5, d: 0.56, h: 0.86, build: (P, c) => cadeiraFixa(P, c, {}) },
    plastica: { rotulo: 'Cadeira de plástico monobloco (polipropileno)', w: 0.44, d: 0.52, h: 0.8, build: (P, c) => cadeiraFixa(P, c, { plastica: true }) },
    madeira: { rotulo: 'Cadeira de madeira com assento estofado (jantar)', w: 0.45, d: 0.5, h: 0.95, build: (P, c) => cadeiraFixa(P, c, { madeira: true }) },
    longarina3: { rotulo: 'Longarina 3 lugares (sala de espera) — 170 × 60 × 80 cm', w: 1.7, d: 0.6, h: 0.8, build: longarina },
  } });

  // ─────────────────────────── POLTRONA / SOFÁ / PUFF ───────────────────────────
  function sofa(P, c, s) {
    const { K, W, H, D, cor } = c, tec = s.couro ? K.plastico(cor || 0x3b2a20, 0.42) : K.tecido(cor || s.cor || 0x5a6470), pe = K.madeira(0x3b2717), hp = 0.1, hb = 0.42;
    if (s.puff) { P.caixa(W, H - 0.03, D, 0, 0.03 + (H - 0.03) / 2, 0, tec, { r: 0.08, chanfro: 0.04, tinta: true }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.cil(0.015, 0.012, 0.03, sx * (W / 2 - 0.06), 0.015, sz * (D / 2 - 0.06), pe, { seg: 10 })); return; }
    const ba = 0.16, lugares = s.lugares || 1, li = (W - ba * 2) / lugares;
    P.caixa(W, 0.2, D, 0, hp + 0.1, 0, tec, { r: 0.03, tinta: true });                              /* base */
    P.caixa(W - 0.02, H - hp - 0.05, 0.2, 0, hp + (H - hp - 0.05) / 2 + 0.02, -D / 2 + 0.1, tec, { r: 0.06, chanfro: 0.04, tinta: true });   /* encosto */
    [-1, 1].forEach((sx) => P.caixa(ba, 0.62 - hp, D, sx * (W / 2 - ba / 2), hp + (0.62 - hp) / 2, 0, tec, { r: 0.06, chanfro: 0.04, tinta: true }));   /* braços */
    for (let i = 0; i < lugares; i++) {
      const x = -W / 2 + ba + li * (i + 0.5);
      P.caixa(li - 0.01, 0.14, D - 0.26, x, hb - 0.07 + 0.02, 0.08, tec, { r: 0.07, chanfro: 0.05, tinta: true });            /* almofada do assento */
      P.caixa(li - 0.02, 0.36, 0.16, x, hb + 0.2, -D / 2 + 0.26, tec, { r: 0.07, chanfro: 0.06, rx: -0.14, tinta: true });    /* almofada do encosto */
    }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.torno([[0.018, 0], [0.024, hp]], sx * (W / 2 - 0.06), 0, sz * (D / 2 - 0.06), pe, { seg: 10 }));
  }
  registrar('poltrona', { padrao: 'poltrona', modelos: {
    poltrona: { rotulo: 'Poltrona estofada com braços e pés de madeira — 78 × 80 × 82 cm', w: 0.78, d: 0.8, h: 0.82, build: (P, c) => sofa(P, c, { lugares: 1, cor: 0x7a5a48 }) },
    sofa2: { rotulo: 'Sofá 2 lugares — 150 × 85 × 85 cm', w: 1.5, d: 0.85, h: 0.85, build: (P, c) => sofa(P, c, { lugares: 2 }) },
    sofa3: { rotulo: 'Sofá 3 lugares — 210 × 90 × 85 cm', w: 2.1, d: 0.9, h: 0.85, build: (P, c) => sofa(P, c, { lugares: 3 }) },
    recepcao_couro: { rotulo: 'Sofá de recepção 2 lugares em couro sintético', w: 1.4, d: 0.75, h: 0.78, build: (P, c) => sofa(P, c, { lugares: 2, couro: true }) },
    puff: { rotulo: 'Puff quadrado 45 × 45 × 42 cm', w: 0.45, d: 0.45, h: 0.42, build: (P, c) => sofa(P, c, { puff: true, cor: 0x8a6d4a }) },
  } });

  // ─────────────────────────── ARMÁRIOS ───────────────────────────
  function texFuros(T) { return tex(T, 'furos_vent', 64, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 12) g.fillRect(x - 2, y - 4, 4, 8); }); }
  function armario(P, c, s) {
    const { K, W, H, D, cor, T } = c, corpo = s.madeira ? K.madeira(cor || 0xa98d6f, 'mdf') : K.pintado(cor || 0x8f959c), rodape = s.madeira ? 0.06 : 0.05, hc = H - rodape;
    /* [222ª] corpo OCO (laterais, tampo, base, fundo e prateleiras) e portas que abrem uma a uma (E): dá para guardar objetos dentro.
     *  Antes o corpo era um bloco maciço com as portas desenhadas na frente. */
    const e = s.madeira ? 0.018 : 0.008, zt = -D / 2 + 0.0, zf = D / 2 - 0.02, dIn = zf - zt;
    /* [354ª] "versão dele com o fundo (parte de baixo) maior, ou seja, como uma caixa oca na parte de baixo do armário. Deve ser possível controlar
       a altura dessa superfície de fundo." — s.fundo: o piso de dentro sobe para obj.alturaFundo354 (padrão 20 cm) acima do rodapé; embaixo
       fica uma caixa oca fechada (chapa da frente + base). fz = 0 nos outros modelos (tudo como antes). */
    const fz = s.fundo ? Math.max(0.03, Math.min(hc * 0.6, +((c.obj || {}).alturaFundo354) > 0 ? +c.obj.alturaFundo354 : 0.2)) : 0, rb = rodape + fz, hcI = hc - fz;
    P.caixa(e, hc, dIn, -W / 2 + e / 2, rodape + hc / 2, (zt + zf) / 2, corpo, { tinta: true }); P.caixa(e, hc, dIn, W / 2 - e / 2, rodape + hc / 2, (zt + zf) / 2, corpo, { tinta: true });   /* laterais */
    P.caixa(W - 2 * e, e, dIn, 0, H - e / 2, (zt + zf) / 2, corpo, { tinta: true }); P.caixa(W - 2 * e, e, dIn, 0, rb + e / 2, (zt + zf) / 2, corpo, { tinta: true });   /* tampo e base */
    if (fz > 0) { P.caixa(W - 2 * e, e, dIn, 0, rodape + e / 2, (zt + zf) / 2, corpo, { tinta: true }); P.caixa(W - 2 * e, fz, e, 0, rodape + fz / 2, zf - e / 2, corpo, { tinta: true }); }   /* [354ª] caixa oca: base de baixo + chapa da frente */
    P.caixa(W - 2 * e, hc - 2 * e, e, 0, rodape + hc / 2, zt + e / 2, corpo, { tinta: true });                                                                     /* fundo */
    P.caixa(W - 0.04, rodape, D - 0.06, 0, rodape / 2, -0.02, s.madeira ? K.plastico(0x2b2b2b) : K.pintado(0x3a3d41));
    const o354 = c.obj || {}, nP = (!s.vestiario && +o354.portasArm354 === 1) ? 1 : (s.portas || 2), colunas = (!s.vestiario && +o354.portasArm354 === 1) ? 1 : (s.colunas || nP), linhas = Math.max(1, Math.round(nP / colunas)), pw = (W - 0.01) / colunas, ph = (hcI - 0.01) / linhas;   /* [354ª] 1 porta */
    /* prateleiras internas: 3 por linha de portas (armário alto), 1 (baixo) ou nenhuma (vestiário: só a divisão entre as linhas e as colunas) */
    const nPrat = s.vestiario ? 0 : (hcI > 1.2 ? 3 : 1), E339 = window.EstanteAco339;
    const d357 = !s.vestiario && c.obj && c.obj.estantes357 && window.Estantes357 && window.Estantes357.defDe(c.obj);   /* [357ª] estantes configuradas */
    if (!s.madeira && E339 && E339.layoutFechado && !fz) {
      /* [339ª] "Todo essa sistemática do 'Armário 6' deve funcionar nos demais armários metálicos." — no armário de aço fechado as prateleiras
         ficam em FUROS de cremalheiras (4 por vão, coladas nas laterais por dentro, um furo a cada 5 cm): forma do furo, furo de cada
         prateleira, quantidade de prateleiras e o pino/parafuso/rebite em cada furo usado — ver layoutFechado em od-mobiliario-real.js */
      const obj = c.obj, cols = s.vestiario ? colunas : 1, Lf = E339.layoutFechado({ rodape, e, hc, linhas, nPrat }, obj), F = E339.formaFuro(obj), fix = E339.fixacaoDe(obj, 'pino');
      const zs = [zf - 0.045, zt + e + 0.045], esc = K.plastico(0x15161a), matTira = obj && obj.furos335 === false ? corpo : E339.matFurado(c, corpo, F, 0.02, Lf.N);
      for (let li = 0; li < linhas; li++) {
        const R = Lf.linhas[li];
        if (li > 0) P.caixa(W - 2 * e, e, dIn - e, 0, R.y0, (zt + zf) / 2 + e / 2, corpo, { tinta: true });
        for (let ci = 0; ci < cols; ci++) {
          const xL = ci === 0 ? -W / 2 + e : -W / 2 + ci * W / cols + e / 2, xR = ci === cols - 1 ? W / 2 - e : -W / 2 + (ci + 1) * W / cols - e / 2, hT = Lf.N * 0.05, yT = R.yc0 + hT / 2;
          [[xL, 1], [xR, -1]].forEach(([xw, sd]) => zs.forEach((zz) => {
            P.caixa(0.001, hT, 0.02, xw + sd * 0.0005, yT, zz, esc);                       /* fundo escuro atrás dos furos */
            P.caixa(0.0015, hT, 0.02, xw + sd * 0.00175, yT, zz, matTira, { tinta: true });   /* a cremalheira furada */
          }));
          Lf.furos.forEach((n) => {
            const yy = R.furoY(n); P.caixa(xR - xL - 0.006, e, dIn - e - 0.004, (xL + xR) / 2, yy + 0.0045 + e / 2, (zt + zf) / 2 + e / 2, corpo, { tinta: true });
            if (!(obj && obj.parafusos335 === false)) { const M1 = { sx: 1, sy: 1, sz: 1 }; [[xL, 1], [xR, -1]].forEach(([xw, sd]) => zs.forEach((zz) => E339.fixador(P, M1, K, fix, 'x', sd, xw + sd * 0.0025, yy, zz))); }
          });
        }
      }
    } else
    for (let li = 0; li < linhas; li++) {
      const y0 = rb + e + li * (hcI - 2 * e) / linhas, hl = (hcI - 2 * e) / linhas;
      if (li > 0) P.caixa(W - 2 * e, e, dIn - e, 0, y0, (zt + zf) / 2 + e / 2, corpo, { tinta: true });
      for (let k = 1; k <= (d357 ? 0 : nPrat); k++) P.caixa(W - 2 * e, e, dIn - e, 0, y0 + hl * k / (nPrat + 1), (zt + zf) / 2 + e / 2, corpo, { tinta: true });
    }
    /* [357ª] "deve ser possível definir a posição delas (de cada uma). Isso deve servir para os outros armários também, tanto a posição das
       estantes quanto a quantidade de estantes" — com obj.estantes357 (painel › 📚 Estantes, js/objetos/lab-moveis-357.js) as prateleiras
       de fábrica dão lugar às configuradas (quantidade, altura de cada uma, material) */
    if (d357) window.Estantes357.desenhar(P, K, c.obj, d357, rb + e, -W / 2 + e, W / 2 - e, zt + e, zf, { cor: s.madeira ? (cor || 0xa98d6f) : (cor || 0x8f959c) });
    if (s.vestiario) for (let ci = 1; ci < colunas; ci++) P.caixa(e, hc - 2 * e, dIn - e, -W / 2 + ci * W / colunas, rodape + hc / 2, (zt + zf) / 2 + e / 2, corpo, { tinta: true });
    for (let li = 0; li < linhas; li++) for (let ci = 0; ci < colunas; ci++) {
      const x = -W / 2 + 0.005 + pw * (ci + 0.5), y = rb + 0.005 + ph * (li + 0.5);
      const lado = colunas === 1 ? (o354.ladoPortas354 === 'direita' ? -1 : 1) : (ci % 2 ? -1 : 1), hx = x - lado * pw / 2, idx = li * colunas + ci;   /* lado = onde fica o puxador; a dobradiça fica do outro lado */
      P.sub(hx, 0, D / 2, { movel: { chave: 'porta:' + idx, tipo: 'porta', eixo: 'y', angulo: (lado > 0 ? -1 : 1) * 100 * Math.PI / 180 } }, (Q) => {
        const rx = (xx) => xx - hx, rz = (zz) => zz - D / 2;   /* coordenadas relativas à dobradiça */
        Q.caixa(pw - 0.006, ph - 0.006, 0.018, rx(x), y, rz(D / 2 - 0.009), corpo, { r: 0.002, tinta: true });
        if (s.vestiario) {   /* respiros estampados + porta-cadeado */
          Q.plano(pw * 0.5, 0.08, rx(x), y + ph * 0.36, rz(D / 2 + 0.0006), K.plastico(0x111111));
          Q.caixa(0.03, 0.05, 0.012, rx(x + pw * 0.36), y, rz(D / 2 + 0.006), K.cromo(), { r: 0.004 }); Q.caixa(0.06, 0.04, 0.003, rx(x), y - ph * 0.3, rz(D / 2 + 0.002), K.papel(0xffffff));
        } else {
          const xp = x + lado * (pw / 2 - 0.05);
          if (s.madeira) Q.caixa(0.012, 0.16, 0.025, rx(xp), y, rz(D / 2 + 0.012), K.metal(0x2a2b2e, 0.4), { r: 0.004 });
          else { Q.caixa(0.02, 0.12, 0.02, rx(xp), y, rz(D / 2 + 0.01), K.cromo(), { r: 0.006 }); if (ci === 0) Q.cilDeitado(0.009, 0.012, 'z', rx(xp), y + 0.12, rz(D / 2 + 0.006), K.cromo()); }
        }
      });
    }
    void T; void texFuros;
  }
  registrar('armario', { padrao: 'aco2p', modelos: {
    aco2p: { rotulo: 'Armário de aço 2 portas — 90 × 40 × 200,7 cm', info: '4 prateleiras (1 fixa + 3 móveis), fechadura cilíndrica, chapa 26', w: 0.9, d: 0.4, h: 2.007, build: (P, c) => armario(P, c, {}) },
    aco2p_fundo: { rotulo: 'Armário de aço 2 portas com fundo alto (caixa oca embaixo) — 90 × 40 × 200,7 cm', info: 'O piso de dentro fica na "Altura do fundo" (padrão 20 cm); embaixo, uma caixa oca fechada', w: 0.9, d: 0.4, h: 2.007, build: (P, c) => armario(P, c, { fundo: true }) },   /* [354ª] */
    aco_baixo: { rotulo: 'Armário baixo de aço 2 portas (balcão) — 90 × 40 × 75 cm', w: 0.9, d: 0.4, h: 0.75, build: (P, c) => armario(P, c, {}) },
    mdf_2p: { rotulo: 'Armário de escritório MDF 2 portas — 80 × 45 × 160 cm', w: 0.8, d: 0.45, h: 1.6, build: (P, c) => armario(P, c, { madeira: true }) },
    vestiario8: { rotulo: 'Roupeiro de aço (vestiário) 8 portas com porta-cadeado — 118 × 42 × 194 cm', w: 1.18, d: 0.42, h: 1.94, build: (P, c) => armario(P, c, { portas: 8, colunas: 4, vestiario: true }) },
  } });

  // ─────────────────────────── ESTANTES ───────────────────────────
  /** [316ª] aba de cantoneira perfurada (30 mm × altura H, espessura t) com furos oblongos vazados — geometria guardada por altura */
  const _abas316 = {};
  function abaFurada(T, H, t) {
    const k = H.toFixed(3) + '|' + t; if (_abas316[k]) return _abas316[k];
    const L = 0.03, sh = new T.Shape(); sh.moveTo(-L / 2, -H / 2); sh.lineTo(L / 2, -H / 2); sh.lineTo(L / 2, H / 2); sh.lineTo(-L / 2, H / 2); sh.lineTo(-L / 2, -H / 2);
    const rf = 0.0035, hf = 0.018, passo = 0.025;
    for (let y = -H / 2 + 0.03; y < H / 2 - 0.03; y += passo) {
      const h = new T.Path(), y0 = y + rf, y1 = y + hf - rf;
      h.moveTo(rf, y0); h.lineTo(rf, y1); h.absarc(0, y1, rf, 0, Math.PI, false); h.lineTo(-rf, y0); h.absarc(0, y0, rf, Math.PI, 2 * Math.PI, false);
      sh.holes.push(h);
    }
    const g = new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -t / 2);
    return (_abas316[k] = g);
  }
  function estante(P, c, s) {
    const { K, W, H, D, cor, T } = c, n = s.prateleiras || 5;
    if (s.madeira || s.nichos) {
      const mad = K.madeira(cor || 0x9c7b5b, 'mdf'), esp = 0.018;
      [-1, 1].forEach((sx) => P.caixa(esp, H, D, sx * (W / 2 - esp / 2), H / 2, 0, mad, { tinta: true })); P.caixa(W, H, 0.004, 0, H / 2, -D / 2 + 0.002, mad);   /* fundo */
      const nl = s.nichos ? 3 : n, hn = (H - esp) / nl;
      for (let i = 0; i <= nl; i++) P.caixa(W - esp * 2, esp, D, 0, esp / 2 + i * hn - (i === nl ? esp : 0) + (i === 0 ? 0 : 0), 0, mad, { tinta: true });
      if (s.nichos) for (let k = 1; k < 3; k++) P.caixa(esp, H - esp, D, -W / 2 + W * k / 3, H / 2, 0, mad, { tinta: true });
      if (!s.nichos) {   /* livros coloridos nas prateleiras */
        let seed = 3; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
        for (let i = 0; i < nl; i++) { let x = -W / 2 + esp + 0.01; const y0 = esp + i * hn; while (x < W / 2 - esp - 0.05) { const lw = 0.02 + rnd() * 0.03, lh = Math.min(hn - 0.04, 0.18 + rnd() * 0.1); if (rnd() < 0.15) { x += 0.06; continue; } P.caixa(lw, lh, D * 0.75, x + lw / 2, y0 + lh / 2, 0.01, K.plastico([0x8b1e1e, 0x1e3a8a, 0x14532d, 0xb45309, 0x4c1d95, 0xe7e5e4, 0x0f172a][Math.floor(rnd() * 7)], 0.7)); x += lw + 0.002; } }
      } else { P.caixa(W / 3 - 0.06, 0.25, D - 0.05, -W / 3, 0.15, 0.01, K.tecido(0xbfa98a), { r: 0.02 }); P.esfera(0.08, W / 3, (H - esp) / 3 + 0.1, 0, K.plastico(0x2f7d32)); }
      return;
    }
    // aço: 4 colunas em cantoneira perfurada + prateleiras de chapa com reforço
    const col = K.pintado(cor || 0x8f959c), tfuro = K.textura('cant_furos', (g, w, h) => { g.fillStyle = '#8f959c'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2c30'; for (let y = 6; y < h; y += 16) g.fillRect(w / 2 - 3, y, 6, 9); }, 16, 256, { roughness: 0.5, metalness: 0.3 });
    /* [316ª] "deve ter as colunas verdadeiramente perfuradas como uma opção ou textura apenas como está atualmente": com
       obj.colunasFuradas316 = true, cada aba da cantoneira (30 mm, chapa ~1,9 mm) é uma extrusão com os furos oblongos vazados de verdade
       (7 × 18 mm a cada 25 mm, como nas cantoneiras de estante) — dá para ver através; sem a opção, fica a textura de antes (mais leve). */
    if (c.obj && c.obj.colunasFuradas316) {
      const t = 0.0019, aba = abaFurada(T, H, t);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const x = sx * (W / 2 - 0.015), z = sz * (D / 2 - 0.015);
        P.add(aba.clone(), col, x, H / 2, z + sz * (0.015 - t / 2), { tinta: true });
        P.add(aba.clone(), col, x + sx * (0.015 - t / 2), H / 2, z, { tinta: true, ry: Math.PI / 2 }); });
    } else
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const x = sx * (W / 2 - 0.015), z = sz * (D / 2 - 0.015); P.caixa(0.03, H, 0.002, x, H / 2, z + sz * 0.014, col, { tinta: true }); P.caixa(0.002, H, 0.03, x + sx * 0.014, H / 2, z, col, { tinta: true }); P.plano(0.02, H, x, H / 2, z + sz * 0.0155, tfuro, { ry: sz < 0 ? Math.PI : 0 }); });
    for (let i = 0; i < n; i++) { const y = 0.06 + i * (H - 0.1) / (n - 1); P.caixa(W - 0.004, 0.003, D - 0.004, 0, y, 0, col, { tinta: true }); P.caixa(W - 0.01, 0.03, 0.003, 0, y - 0.015, D / 2 - 0.004, col, { tinta: true }); P.caixa(W - 0.01, 0.03, 0.003, 0, y - 0.015, -D / 2 + 0.004, col, { tinta: true }); }
    if (s.caixas) [[0, 1], [1, 2], [2, 0]].forEach(([i, k]) => { const y = 0.06 + (i + 1) * (H - 0.1) / (n - 1); for (let j = 0; j < 2 + k % 2; j++) P.caixa(0.32, 0.22, D * 0.8, -W / 2 + 0.2 + j * 0.34, y - (H - 0.1) / (n - 1) + 0.12, 0, K.papel(0xb08a5a)); });
  }
  registrar('estante', { padrao: 'aco5',
    /* [316ª] colunas: textura (leve) ou furos de verdade — só nos modelos de aço */
    painelExtra: (o) => (/^aco/.test(o.modelo || 'aco5') ? '<div class="map-panel-section"><label class="map-panel-field" title="Furos de verdade: os furos oblongos das cantoneiras ficam vazados (dá para ver através). Textura: desenho dos furos (mais leve para cenas com muitas estantes)">Colunas (cantoneira perfurada)<select id="est-furos316"><option value="0"' + (o.colunasFuradas316 ? '' : ' selected') + '>Textura dos furos (mais leve)</option><option value="1"' + (o.colunasFuradas316 ? ' selected' : '') + '>Furos de verdade (vazados)</option></select></label></div>' : ''),
    wireExtra: (p, o, ctx, salvar) => { const el = p.querySelector('#est-furos316'); if (el) el.addEventListener('change', () => salvar({ colunasFuradas316: el.value === '1' })); },
    modelos: {
    aco5: { rotulo: 'Estante de aço 5 prateleiras, colunas em cantoneira perfurada — 92 × 30 × 198 cm', w: 0.92, d: 0.3, h: 1.98, build: (P, c) => estante(P, c, { prateleiras: 5 }) },
    aco5_caixas: { rotulo: 'Estante de aço 5 prateleiras com caixas de arquivo-morto', w: 0.92, d: 0.4, h: 1.98, build: (P, c) => estante(P, c, { prateleiras: 5, caixas: true }) },
    livros: { rotulo: 'Estante de livros em MDF — 80 × 30 × 180 cm (com livros)', w: 0.8, d: 0.3, h: 1.8, build: (P, c) => estante(P, c, { madeira: true, prateleiras: 5 }) },
    nichos: { rotulo: 'Estante de nichos 3 × 3 — 110 × 35 × 110 cm', w: 1.1, d: 0.35, h: 1.1, build: (P, c) => estante(P, c, { nichos: true }) },
  } });

  // ─────────────────────────── LIXEIRAS ───────────────────────────
  function lixeira(P, c, s) {
    const { K, W, H, D, cor, T } = c, R = Math.min(W, D) / 2;
    if (s.cesto) {
      const tela = K.textura('cesto_tela', (g, w, h) => { g.fillStyle = '#1d1e21'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) g.fillRect(x - 2.5, y - 2.5, 5, 5); }, 128, 128, { transparent: true, alphaTest: 0.5, side: T.DoubleSide, metalness: 0.4, roughness: 0.5 });
      P.add(new T.CylinderGeometry(R, R * 0.82, H - 0.01, 24, 1, true), tela, 0, (H - 0.01) / 2 + 0.01, 0);
      P.cil(R * 0.82, R * 0.82, 0.01, 0, 0.005, 0, K.metal(0x1d1e21)); P.toro(R, 0.004, 0, H, 0, K.metal(0x1d1e21), { rx: Math.PI / 2, seg: 32 });
      return;
    }
    if (s.contentor) {   /* contentor de 120 L com rodas (coleta) */
      const pl = K.plastico(cor || 0x2e7d32, 0.6);
      P.caixa(W * 0.92, H - 0.1, D * 0.86, 0, 0.05 + (H - 0.1) / 2, 0.02, pl, { r: 0.03, tinta: true });
      P.caixa(W, 0.04, D, 0, H - 0.03, 0, pl, { r: 0.02, tinta: true }); P.cilDeitado(0.015, W * 0.8, 'x', 0, H - 0.06, -D / 2 + 0.02, K.plastico(0x111111));
      [-1, 1].forEach((sx) => P.cilDeitado(0.1, 0.04, 'x', sx * (W / 2 - 0.04), 0.1, -D / 2 + 0.1, K.borracha()));
      return;
    }
    // lixeira com pedal (inox ou plástico): corpo cilíndrico, tampa com aro, pedal na frente
    const corpo = s.inox ? K.metal(0xc6cbd0, 0.3) : K.plastico(cor || 0xe8e8e3, 0.5);
    P.torno([[R * 0.9, 0], [R, 0.02], [R, H - 0.04], [R * 0.98, H - 0.03], [0, H - 0.03]], 0, 0, 0, corpo, { seg: 32, tinta: !s.inox });
    P.torno([[R * 1.01, 0], [R * 1.02, 0.02], [R * 0.85, 0.035], [0, 0.04]], 0, H - 0.04, 0, s.inox ? K.metal(0xd4d8dc, 0.22) : K.plastico(cor || 0xe8e8e3, 0.45), { seg: 32 });
    P.caixa(0.07, 0.015, 0.06, 0, 0.03, R + 0.02, s.inox ? K.plastico(0x111111) : K.plastico(0x9aa0a6), { r: 0.006 });
    if (s.adesivo) P.plano(R * 0.9, 0.08, 0, H * 0.6, R + 0.0005, K.textura('lix_' + s.adesivo, (g, w, h) => { g.fillStyle = ['#1e88e5', '#e53935', '#43a047', '#fdd835'][s.adesivo - 1]; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText(['PAPEL', 'PLÁSTICO', 'VIDRO', 'METAL'][s.adesivo - 1], w / 2, 40); }, 160, 60));
  }
  registrar('lixeira', { padrao: 'pedal_inox', modelos: {
    pedal_inox: { rotulo: 'Lixeira de inox com pedal 30 L — Ø 30 × 48 cm', w: 0.3, d: 0.3, h: 0.48, build: (P, c) => lixeira(P, c, { inox: true }) },
    pedal_plastico: { rotulo: 'Lixeira de plástico com pedal 15 L — Ø 26 × 40 cm', w: 0.26, d: 0.26, h: 0.4, build: (P, c) => lixeira(P, c, {}) },
    cesto_tela: { rotulo: 'Cesto de escritório em tela metálica — Ø 28 × 30 cm', w: 0.28, d: 0.28, h: 0.3, build: (P, c) => lixeira(P, c, { cesto: true }) },
    seletiva_papel: { rotulo: 'Lixeira de coleta seletiva 50 L — PAPEL (azul)', w: 0.38, d: 0.38, h: 0.7, build: (P, c) => lixeira(P, c, { adesivo: 1, cor: 0x1e88e5 }) },
    contentor_120: { rotulo: 'Contentor com rodas 120 L — 48 × 55 × 93 cm', w: 0.48, d: 0.55, h: 0.93, build: (P, c) => lixeira(P, c, { contentor: true }) },
  } });

  // ─────────────────────────── EXTINTORES ───────────────────────────
  /* NT 2-01 (CBMERJ): alça a no máximo 1,60 m do piso; fundo a no mínimo 10 cm. Aqui o objeto inclui o suporte de parede e a placa. */
  function extintor(P, c, s) {
    const { K, W, H, D, T } = c, verm = K.plastico(0xc41e1e, 0.35), R = s.raio, hCil = s.hCil, y0 = s.piso ? 0.04 : H - hCil - 0.22, z = s.piso ? 0 : -D / 2 + R + 0.02;
    P.torno([[0, 0], [R * 0.96, 0], [R, 0.015], [R, hCil - R * 0.6], [R * 0.75, hCil - R * 0.15], [R * 0.3, hCil], [0, hCil]], 0, y0, z, s.co2 ? K.plastico(0x1d1d1d, 0.35) : verm, { seg: 28 });
    if (s.co2) P.cil(R * 1.005, R * 1.005, 0.08, 0, y0 + hCil - 0.06, z, verm, { seg: 28 });
    // rótulo branco (sem marca), válvula, alavanca, manômetro (PQS/água), mangueira
    P.add(new T.CylinderGeometry(R * 1.004, R * 1.004, hCil * 0.32, 28, 1, true, -0.9, 1.8), K.textura('rot_ext', (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c41e1e'; g.fillRect(0, 0, w, 18); g.fillStyle = '#222'; g.font = 'bold 22px sans-serif'; g.fillText(s.rotulo, 10, 52); g.font = '14px sans-serif'; g.fillText('CLASSE ' + s.classe, 10, 78); }, 200, 100), 0, y0 + hCil * 0.55, z);
    P.cil(0.018, 0.022, 0.05, 0, y0 + hCil + 0.025, z, K.cromo(), { seg: 14 });
    P.sub(-0.02, y0 + hCil + 0.053, z, { parte: 'f378:gatilho' }, (Q) => Q.caixa(0.11, 0.012, 0.025, 0.05, 0.007, 0, K.plastico(0x1d1d1d), { rz: 0.15 }));   /* [378ª] gatilho: E descarrega */
    if (s.co2) P.sub(R + 0.03, y0 + hCil * 0.4 - 0.2, z + 0.02, { parte: 'f378:bico', rx: 0.95 }, () => {}); else P.sub(R + 0.025, y0 + hCil * 0.35, z + 0.01, { parte: 'f378:bico', rx: 0.35 }, () => {});
    P.caixa(0.1, 0.012, 0.025, 0.03, y0 + hCil + 0.035, z, K.cromo(), { rz: -0.05 });
    if (!s.co2) { P.cilDeitado(0.02, 0.012, 'z', -0.03, y0 + hCil + 0.04, z + 0.012, K.cromo()); P.cilDeitado(0.016, 0.003, 'z', -0.03, y0 + hCil + 0.04, z + 0.019, K.papel(0xffffff)); }
    if (s.co2) { P.tubo([[0.02, y0 + hCil + 0.03, z], [0.07, y0 + hCil - 0.05, z + 0.03], [R + 0.03, y0 + hCil * 0.4, z + 0.02]], 0.01, K.borracha(), { curvo: true }); P.cil(0.03, 0.06, 0.2, R + 0.03, y0 + hCil * 0.4 - 0.1, z + 0.02, K.plastico(0x1d1d1d)); }
    else P.tubo([[0.02, y0 + hCil + 0.03, z], [R + 0.02, y0 + hCil - 0.08, z + 0.01], [R + 0.025, y0 + hCil * 0.35, z + 0.01]], 0.007, K.borracha(), { curvo: true });
    if (s.piso) { const sup = K.pintado(0xc41e1e); P.caixa(R * 2.6, 0.03, R * 2.6, 0, 0.015, 0, sup, { r: 0.02 }); P.cil(0.01, 0.01, hCil * 0.7, 0, hCil * 0.35, -R - 0.02, sup); P.toro(R + 0.01, 0.006, 0, hCil * 0.6, 0, sup, { rx: Math.PI / 2 }); return; }
    // suporte de parede + placa fotoluminescente acima (NBR 13434)
    P.caixa(0.06, 0.12, 0.012, 0, y0 + hCil * 0.72, -D / 2 + 0.006, K.pintado(0xc41e1e)); P.caixa(0.05, 0.03, R + 0.02, 0, y0 + hCil * 0.66, -D / 2 + (R + 0.02) / 2, K.pintado(0xc41e1e));
    P.caixa(0.2, 0.2, 0.003, 0, H - 0.1, -D / 2 + 0.0015, K.textura('placa_ext', (g, w, h) => { g.fillStyle = '#d32f2f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffe9a8'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#ffe9a8'; g.beginPath(); g.roundRect ? g.roundRect(w * 0.4, h * 0.3, w * 0.2, h * 0.5, 12) : g.fillRect(w * 0.4, h * 0.3, w * 0.2, h * 0.5); g.fill(); g.fillRect(w * 0.44, h * 0.2, w * 0.12, h * 0.12); g.fillRect(w * 0.56, h * 0.22, w * 0.16, h * 0.05); }, 128, 128, { emissive: 0x220606 }));
  }
  registrar('extintor', { padrao: 'pqs4', modelos: {
    pqs4: { rotulo: 'Extintor PQS 4 kg (BC) no suporte de parede, com placa', info: 'Alça a ≤ 1,60 m e fundo a ≥ 10 cm do piso (NT 2-01); placa fotoluminescente acima', w: 0.25, d: 0.2, h: 1.8, build: (P, c) => extintor(P, c, { raio: 0.075, hCil: 0.4, rotulo: 'PQS 4 kg', classe: 'B C' }) },
    abc6: { rotulo: 'Extintor ABC 6 kg no suporte de parede, com placa', w: 0.28, d: 0.22, h: 1.8, build: (P, c) => extintor(P, c, { raio: 0.08, hCil: 0.47, rotulo: 'PQS ABC 6 kg', classe: 'A B C' }) },
    co2_6: { rotulo: 'Extintor CO₂ 6 kg (difusor) no suporte de parede', w: 0.32, d: 0.24, h: 1.8, build: (P, c) => extintor(P, c, { raio: 0.075, hCil: 0.62, rotulo: 'CO2 6 kg', classe: 'B C', co2: true }) },
    agua10_piso: { rotulo: 'Extintor de água 10 L (AP) em suporte de piso', w: 0.5, d: 0.5, h: 0.75, build: (P, c) => extintor(P, c, { raio: 0.09, hCil: 0.6, rotulo: 'ÁGUA 10 L', classe: 'A', piso: true }) },
  } });

  // ─────────────────────────── PLANTAS ───────────────────────────
  function folha(P, K, x, y, z, comp, larg, ry, rx, mat) { const g = new P.T.SphereGeometry(0.5, 8, 4); g.scale(larg, 0.01, comp); g.translate(0, 0, comp / 2); P.add(g, mat, x, y, z, { ry, rx }); }
  function planta(P, c, s) {
    const { K, W, H, D, cor } = c, R = Math.min(W, D) / 2, vaso = s.vasoCor ? K.plastico(s.vasoCor, 0.6) : K.plastico(cor || 0xb5532f, 0.7), hv = s.hVaso;
    P.torno([[R * 0.62 * s.vaso, 0], [R * 0.7 * s.vaso, 0.02], [R * 0.95 * s.vaso, hv - 0.03], [R * s.vaso, hv], [R * 0.9 * s.vaso, hv]], 0, 0, 0, vaso, { seg: 28, tinta: true });
    P.cil(R * 0.88 * s.vaso, R * 0.88 * s.vaso, 0.01, 0, hv - 0.03, 0, K.terra(), { seg: 20 });
    const verde = K.planta(s.verde || 0x2f7d32), verde2 = K.planta(s.verde2 || 0x3f9142);
    let seed = s.seed || 5; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    if (s.tipo === 'ficus') {
      /* [378ª] tronco plantado na terra (parava 2 cm acima) e 15 galhos que saem dele; as folhas nascem nos galhos — antes eram 120 folhas espalhadas no ar */
      const mad = K.madeira(0x5a3b22), yT = hv - 0.045, lT = H * 0.545 + 0.045; P.cil(0.014, 0.03, lT, 0, yT + lT / 2, 0, mad, { seg: 10 });
      const yc = hv + (H - hv) * 0.62, rc = Math.min(R * 1.1, (H - hv) * 0.4), nG = 15;
      for (let k = 0; k < nG; k++) {
        const u = 1 - 2 * (k + 0.5) / nG, a = k * 2.4, sr = Math.sqrt(1 - u * u), r = rc * (0.8 + rnd() * 0.2), E = [Math.cos(a) * sr * r, yc + u * r * 0.95, Math.sin(a) * sr * r], y0 = Math.min(hv + H * 0.54, Math.max(hv + H * 0.28, E[1] - 0.12)), M = [E[0] * 0.45, y0 + (E[1] - y0) * 0.35, E[2] * 0.45], pt = (t) => [0, 1, 2].map((q) => { const A = q === 1 ? y0 : 0; return (1 - t) * (1 - t) * A + 2 * t * (1 - t) * M[q] + t * t * E[q]; });
        P.tubo([pt(0), pt(0.5), pt(1)], 0.004, mad, { seg: 4 });
        for (let i = 0; i < 8; i++) { const p = pt(0.42 + i * 0.083); folha(P, K, p[0], p[1], p[2], 0.11, 0.055, a + (i % 2 ? 1 : -1) * (0.5 + rnd() * 0.9) + Math.PI / 2 - 0, 0.2 + rnd() * 0.8, i % 2 ? verde : verde2); }
      }
    } else if (s.tipo === 'palmeira') {
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + rnd() * 0.4, hh = H * (0.55 + rnd() * 0.3); const V = [[0, hv - 0.04, 0], [Math.cos(a) * R * 0.25, hv + hh * 0.6, Math.sin(a) * R * 0.25], [Math.cos(a) * R * 0.9, hv + hh, Math.sin(a) * R * 0.9]], cv = new P.T.CatmullRomCurve3(V.map((q) => new P.T.Vector3(q[0], q[1], q[2]))); P.tubo(V, 0.006, K.planta(0x6b8e23), { curvo: true }); for (let j = 1; j < 9; j++) { const t = j / 9, pp = cv.getPoint(0.5 + t * 0.49), px = pp.x, py = pp.y, pz = pp.z;   /* [378ª] a folha nasce na haste */ [-1, 1].forEach((sd) => folha(P, K, px, py, pz, 0.22 * (1 - t * 0.5), 0.025, a + sd * 1.2, 0.6, j % 2 ? verde : verde2)); } }
    } else if (s.tipo === 'espada') {
      for (let k = 0; k < 11; k++) { const a = rnd() * TAU, r = rnd() * R * 0.5, hh = (H - hv) * (0.55 + rnd() * 0.45), g = new P.T.ConeGeometry(0.03, hh, 4); g.scale(1, 1, 0.2); P.add(g, k % 2 ? verde : K.planta(0x556b2f), Math.cos(a) * r, hv - 0.035 + hh / 2, Math.sin(a) * r, { ry: a, rz: (rnd() - 0.5) * 0.15 }); }
    } else {   /* suculenta / folhagem baixa */
      /* [358ª] "ajeite o desenho da planta de modo que não cruze o vaso. Atualmente, a planta salta pela lateral do vaso em vez de por cima." —
         o giro da folha era um Euler XYZ (rx aplicado depois do ry, no eixo X do mundo): as folhas viradas para −z inclinavam para BAIXO e
         atravessavam a parede do vaso. Agora cada folha é inclinada para cima no próprio plano (rotateX e depois rotateY na geometria), nasce
         dentro da boca do vaso e sobe por cima da borda; as de baixo, mais compridas, abrem mais (roseta). */
      const rb = R * 0.9 * s.vaso;
      for (let i = 0; i < 18; i++) { const a = i * 2.4, t = i / 18, comp = 0.035 + 0.035 * (1 - t), sobe = 0.35 + t * 0.85, g = new P.T.SphereGeometry(0.5, 8, 4); g.scale(0.026, 0.01, comp); g.translate(0, 0, comp / 2); g.rotateX(-sobe); g.rotateY(a);
        const r0 = Math.min(0.0065, 0.003 + (1 - t) * rb * 0.3); if (!i) P.cil(0.006, 0.013, 0.062, 0, hv + 0.003, 0, K.planta(0x5f9a4c), { seg: 8 });   /* [378ª] caule: as folhas da roseta saem dele */ P.add(g, i % 2 ? K.planta(0x7fb069) : K.planta(0x5f9a4c), Math.sin(a) * r0, hv - 0.004 + t * 0.03, Math.cos(a) * r0); }
    }
  }
  registrar('planta', { padrao: 'ficus', modelos: {
    ficus: { rotulo: 'Fícus em vaso de cerâmica — Ø 45 × 120 cm', w: 0.45, d: 0.45, h: 1.2, build: (P, c) => planta(P, c, { tipo: 'ficus', hVaso: 0.32, vaso: 0.75, seed: 4 }) },
    palmeira: { rotulo: 'Palmeira areca em vaso — Ø 60 × 160 cm', w: 0.6, d: 0.6, h: 1.6, build: (P, c) => planta(P, c, { tipo: 'palmeira', hVaso: 0.38, vaso: 0.6, seed: 8, vasoCor: 0x2b2d31 }) },
    espada: { rotulo: 'Espada-de-são-jorge em vaso — Ø 35 × 90 cm', w: 0.35, d: 0.35, h: 0.9, build: (P, c) => planta(P, c, { tipo: 'espada', hVaso: 0.28, vaso: 0.85, seed: 3, vasoCor: 0xe6e2da }) },
    suculenta: { rotulo: 'Suculenta de mesa em vasinho — Ø 12 × 12 cm', w: 0.12, d: 0.12, h: 0.12, build: (P, c) => planta(P, c, { tipo: 'suculenta', hVaso: 0.08, vaso: 0.9 }) },
  } });

  // ─────────────────────────── CAIXAS DE SOM ───────────────────────────
  function caixaSom(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = s.madeira ? K.madeira(cor || 0x3a2a1e) : K.plastico(cor || 0x17181b, 0.5), tela = K.textura('tela_som', (g, w, h) => { g.fillStyle = '#121214'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = y % 6 ? '#1a1a1d' : '#0c0c0e'; g.fillRect(0, y, w, 1); } }, 64, 64, { roughness: 0.95 });
    if (s.bluetooth) { P.cilDeitado(H / 2 - 0.002, W - 0.006, 'x', 0, H / 2, 0, tela); [-1, 1].forEach((sx) => P.cilDeitado(H / 2, 0.012, 'x', sx * (W / 2 - 0.006), H / 2, 0, K.borracha(cor || 0x1e3a5f))); P.caixa(W * 0.5, 0.008, 0.02, 0, H - 0.002, 0, K.borracha(0x2b2d31), { r: 0.004 }); return; }
    /* [378ª] "faces invisíveis, partes voando, partes incoerentes": os cones saíam PARA FORA e a calota do meio ficava escondida dentro da caixa
       maciça. Agora a frente é uma chapa com os furos dos alto-falantes; o cone é fundo, com a borda de borracha e a calota no meio. */
    const prof = Math.min(0.03, D * 0.2), falantes = s.torre ? [[H * 0.18, W * 0.3], [H * 0.42, W * 0.3], [H * 0.84, W * 0.12]] : [[H * 0.33, W * 0.36], [H * 0.78, W * 0.12]], zf = D / 2 + 0.001;
    P.caixa(W, H, D - prof, 0, H / 2, -prof / 2, corpo, { r: 0.004, tinta: !s.madeira });
    { const T = P.T, sh = new T.Shape(), a = W / 2 - 0.001; sh.moveTo(-a, 0.001); sh.lineTo(a, 0.001); sh.lineTo(a, H - 0.001); sh.lineTo(-a, H - 0.001); sh.closePath(); falantes.forEach(([y, r]) => { const f = new T.Path(); f.absarc(0, y, r, 0, Math.PI * 2, true); sh.holes.push(f); }); P.extrudar(sh, prof, 0, 0, D / 2 - prof / 2, corpo, { curva: 14, tinta: !s.madeira }); }
    const pf = Math.min(prof * 0.8, W * 0.12), alto = (y, r) => { const pp = Math.min(pf, r * 0.55); P.torno([[r * 1.12, 0.0035], [r * 1.12, 0], [r * 0.98, -0.001], [r * 0.9, 0.0015], [r * 0.82, -0.002]], 0, y, zf, K.plastico(0x1a1a1c, 0.8), { rx: Math.PI / 2, seg: 28 }); P.sub(0, y, zf, { parte: r > W * 0.2 ? 'f378:cone' : 'f378:agudo' }, (Pc) => { const P = Pc; P.torno([[r * 0.82, -0.002], [r * 0.3, -pp], [0, -pp]], 0, 0, 0, K.plastico(0x1a1a1c, 0.8), { rx: Math.PI / 2, seg: 28 }); P.esfera(r * 0.34, 0, 0, -pp, K.plastico(0x2b2b2e, 0.3), { sz: 0.45, seg: 14, segV: 8 }); }); };
    falantes.forEach(([y, r]) => alto(y, r));
    if (s.torre) { P.cilDeitado(0.02, 0.02, 'z', 0, H * 0.06, zf, K.plastico(0x050505)); P.caixa(W + 0.04, 0.02, D + 0.04, 0, 0.01, 0, K.metal(0x2a2b2e)); }
    else P.cilDeitado(0.012, 0.02, 'z', 0, H * 0.08, zf, K.plastico(0x050505));
    if (s.ativa) { P.cilDeitado(0.01, 0.01, 'z', W * 0.32, H * 0.08, zf + 0.004, K.metal(0xc0c4c8, 0.3)); P.cilDeitado(0.002, 0.003, 'z', -W * 0.32, H * 0.08, D / 2 + 0.0002, K.led(0x3b82f6)); }
  }
  registrar('caixa-som', { padrao: 'bookshelf', modelos: {
    bookshelf: { rotulo: 'Caixa de som de estante (2 vias) — 18 × 22 × 30 cm', w: 0.18, d: 0.22, h: 0.3, build: (P, c) => caixaSom(P, c, { madeira: true }) },
    torre: { rotulo: 'Caixa acústica torre (3 alto-falantes) — 22 × 30 × 95 cm', w: 0.22, d: 0.3, h: 0.95, build: (P, c) => caixaSom(P, c, { torre: true, madeira: true }) },
    pc_ativa: { rotulo: 'Caixa de som ativa para PC (USB/P2) — 9 × 10 × 18 cm', w: 0.09, d: 0.1, h: 0.18, build: (P, c) => caixaSom(P, c, { ativa: true }) },
    bluetooth: { rotulo: 'Caixa de som portátil Bluetooth — 20 × 8 × 8 cm', w: 0.2, d: 0.08, h: 0.08, build: (P, c) => caixaSom(P, c, { bluetooth: true }) },
  } });

  // ─────────────────────────── CAIXA GENÉRICA → caixas de verdade ───────────────────────────
  function caixas(P, c, s) {
    const { K, W, H, D, cor, T } = c;
    if (s.papelao) {
      const pap = K.textura('papelao', (g, w, h) => { g.fillStyle = '#b8895a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(90,60,30,0.08)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } g.strokeStyle = 'rgba(60,40,20,0.35)'; g.strokeRect(w * 0.3, h * 0.35, w * 0.4, h * 0.25); g.fillStyle = 'rgba(40,30,20,0.6)'; g.font = 'bold 16px sans-serif'; g.fillText('⬆ ESTE LADO PARA CIMA', 12, 24); }, 256, 256, { roughness: 0.92 });
      const fita = K.textura('fita', (g, w, h) => { g.fillStyle = 'rgba(210,180,120,0.9)'; g.fillRect(0, 0, w, h); }, 8, 8, { roughness: 0.3 }); P.caixa(W, H - 0.0015, D, 0, (H - 0.0015) / 2, 0, pap);
      P.caixa(W + 0.003, 0.0015, 0.05, 0, H - 0.00075, 0, fita); [-1, 1].forEach((sx) => P.caixa(0.0015, 0.07, 0.05, sx * (W / 2 + 0.00075), H - 0.0365, 0, fita)); return;   /* [378ª] a fita fecha a emenda de cima e desce 7 cm nas duas pontas (a segunda tira ficava no mesmo plano da tampa) */
    }
    if (s.caixote) { const mad = K.madeira(cor || 0xc8a070); for (let i = 0; i < 3; i++) { const y = 0.02 + i * (H - 0.04) / 2.6; [-1, 1].forEach((sz) => P.caixa(W, (H - 0.04) / 3.4, 0.015, 0, y + (H - 0.04) / 6.8, sz * (D / 2 - 0.0075), mad, { tinta: true })); [-1, 1].forEach((sx) => P.caixa(0.015, (H - 0.04) / 3.4, D, sx * (W / 2 - 0.0075), y + (H - 0.04) / 6.8, 0, mad, { tinta: true })); } [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => P.caixa(0.04, H, 0.04, sx * (W / 2 - 0.035), H / 2, sz * (D / 2 - 0.035), mad))); P.caixa(W - 0.03, 0.012, D - 0.03, 0, 0.006, 0, mad); return; }
    if (s.organizadora) { const pl = K.plastico(cor || 0xe8eef2, 0.3); P.add(new T.BoxGeometry(W * 0.94, H - 0.04, D * 0.92), K.vidro(0xdfe9ee, 0.55), 0, (H - 0.04) / 2, 0, { solta: true }); P.caixa(W, 0.04, D, 0, H - 0.02, 0, pl, { r: 0.02, tinta: true }); [-1, 1].forEach((sx) => P.caixa(0.03, 0.03, 0.12, sx * (W / 2 + 0.005), H - 0.04, 0, K.plastico(0x1e88e5, 0.4), { r: 0.008 })); P.caixa(W * 0.8, H * 0.5, D * 0.75, 0, H * 0.27, 0, K.tecido(0x6a7b8c)); return; }
    P.caixa(W, H, D, 0, H / 2, 0, K.plastico(cor || 0x8a92a3), { r: 0.01, tinta: true });
  }
  registrar('caixa-generica', { padrao: 'papelao', modelos: {
    papelao: { rotulo: 'Caixa de papelão com fita adesiva — 40 × 30 × 30 cm', w: 0.4, d: 0.3, h: 0.3, build: (P, c) => caixas(P, c, { papelao: true }) },
    caixote: { rotulo: 'Caixote de madeira (feira) — 50 × 35 × 30 cm', w: 0.5, d: 0.35, h: 0.3, build: (P, c) => caixas(P, c, { caixote: true }) },
    organizadora: { rotulo: 'Caixa organizadora de plástico com travas — 55 × 38 × 30 cm', w: 0.55, d: 0.38, h: 0.3, build: (P, c) => caixas(P, c, { organizadora: true }) },
    lisa: { rotulo: 'Bloco liso genérico (marcador de volume)', w: 0.5, d: 0.5, h: 0.5, build: (P, c) => caixas(P, c, {}) },
  } });
})();
