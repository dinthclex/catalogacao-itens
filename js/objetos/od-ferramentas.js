/* =====================================================================================================================
 * js/objetos/od-ferramentas.js — [280ª rodada, 23/10/2026] FERRAMENTAS (todas vão para a mão; as articuladas abrem/fecham com E)
 *
 *   • ALICATES ARTICULADOS (as duas metades giram no rebite — E abre/fecha): universal 8" isolado 1000 V, bico meia-cana reto 6", bico
 *     curvo 45°, bico redondo, corte diagonal 6", corte frontal (torquês) e corte rente (flush cutter de eletrônica). Mordentes com serrilha,
 *     gume, rebite e cabos com capa;
 *   • MARTELOS: unha 27 mm (cabo de madeira), bola/pena (engenharia), de borracha (macete);
 *   • PÁ (bico e quadrada com punho "D"), ENXADA (lâmina 2,5 lb, olho e cabo 1,40 m), PÉ DE CABRA (sextavado 60 cm, unha e cinzel);
 *   • NÍVEL de alumínio com 3 bolhas (40 e 60 cm) e de bolso;
 *   • MALETAS: plástico com tampa e organizador, metal sanfonada (3 andares) e alumínio — tampa abre (E);
 *   • CHAVES: fenda, phillips, pozidriv, torx, robertson (quadrada), jogo allen em "L", combinada, boca (fixa), estrela, canhão e INGLESA
 *     AJUSTÁVEL (o mordente desliza com E);
 *   • FURADEIRA de impacto e PARAFUSADEIRA a bateria (E liga: o mandril gira); PARAFUSOS, PORCAS, ARRUELAS e PREGOS.
 *   Medidas de catálogos de ferramentas (DIN/ISO: alicate universal 8" = 200 mm; chave combinada 13 mm ≈ 170 mm). JavaScript global; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const aco = (K) => K.metal(0x8f969c, 0.32), cromo = (K) => K.metal(0xd8dde2, 0.14), oxid = (K) => K.metal(0x3b3f44, 0.45);

  // ─────────────────────────── ALICATES ───────────────────────────
  /** contorno do mordente (meia-metade) a partir de larguras ao longo do comprimento; frente = −x */
  function mordente(T, L, w0, w1, curvo, lado) {
    const s = new T.Shape(), n = 10, pts = [], k = lado || 1;   /* lado −1 = espelho (contorno espelhado, não escala negativa: as faces continuam para fora) */
    for (let i = 0; i <= n; i++) { const t = i / n, x = -t * L, w = w0 + (w1 - w0) * t; let px = x, pz = w; if (curvo && t > 0.45) { const a = (t - 0.45) / 0.55 * 0.8; px = -0.45 * L - Math.sin(a) * (t - 0.45) * L * 1.1; pz = w + (1 - Math.cos(a)) * (t - 0.45) * L * 1.2; } pts.push([px, pz]); }
    s.moveTo(0.012, -0.002 * k); pts.forEach(([x, z]) => s.lineTo(x, z * k)); for (let i = n; i >= 0; i--) { const [x, z] = pts[i]; s.lineTo(x, (z - (w0 + (w1 - w0) * i / n) * 1.0 - 0.0005) * k); } s.lineTo(0.012, -0.008 * k); s.closePath(); return s;
  }
  /* [281ª] ALICATES MAIS DETALHADOS (pedido: "detalhe mais os alicates e chaves, nos cabos e partes metálicas. Pesquise em sites de
   *  ferragens por formatos, modelos, tipos e medidas"). Referências: universal 8" (200 mm) DIN ISO 5746 — cabeça forjada ≈ 24 mm de
   *  largura e 10 mm de espessura (junta sobreposta, cada metade ≈ 5 mm), gumes temperados por indução (≈ 63 HRC) junto ao rebite, garra
   *  para tubos (entalhe redondo serrilhado) no meio do mordente e ponta de apertar plana com serrilha cruzada; cabos BIMATERIAL (núcleo
   *  rígido + capa macia de outra cor), com o BATENTE de proteção (VDE 1000 V, IEC 60900) e o triângulo duplo gravado; ponta do cabo
   *  arredondada com furo para cordão nos modelos de eletrônica. */
  /** cabo bimaterial por torno (eixo do cabo = direção (cos φ, sen φ) no plano XZ) */
  function caboAlicate(Q, K, x0, z0, Lc, phi, cor1, cor2, opc) {
    opc = opc || {}; const rot = { rz: -Math.PI / 2, ry: -phi }, nucleo = K.plastico(cor1, 0.55), capa = K.plastico(cor2, 0.75), g = opc.esc || 1;
    const perf = [[0, 0], [0.0062 * g, 0], [opc.batente ? 0.0115 * g : 0.0072 * g, 0.004], [opc.batente ? 0.0115 * g : 0.0074 * g, 0.0065], [0.0072 * g, 0.011], [0.0068 * g, 0.03], [0.0074 * g, Lc * 0.55], [0.0078 * g, Lc * 0.8], [0.0072 * g, Lc - 0.006], [0.005 * g, Lc - 0.0015], [0, Lc]];
    Q.torno(perf, x0, 0, z0, nucleo, Object.assign({ seg: 18, tinta: !!opc.tinta }, rot));
    /* capa macia (outra cor) em "gota" na parte de apoio da mão, levemente mais alta que o núcleo */
    Q.torno([[0.0069 * g, 0.016], [0.0078 * g, 0.022], [0.0081 * g, Lc * 0.55], [0.0084 * g, Lc * 0.78], [0.0077 * g, Lc - 0.01], [0.0068 * g, Lc - 0.006]], x0, 0, z0, capa, Object.assign({ seg: 18 }, rot));
    /* frisos antideslizantes na capa */
    const cx = Math.cos(phi), cz = Math.sin(phi);
    for (let i = 0; i < 5; i++) { const t = 0.03 + i * (Lc * 0.6 - 0.03) / 4; Q.toro(0.0081 * g, 0.0007, x0 + cx * t, 0, z0 + cz * t, nucleo, { ry: -phi + Math.PI / 2, seg: 18, segT: 4 }); }
    if (opc.furo) Q.toro(0.0035, 0.0012, x0 + cx * (Lc - 0.008), 0, z0 + cz * (Lc - 0.008), K.plastico(0x111111, 0.6), { rx: Math.PI / 2, seg: 12, segT: 6, sz: 5.8 });
  }
  function alicate(P, c, s) {
    const { K, T } = c, Lc = s.cabo || 0.12, e = 0.01, forj = K.metal(0x5b6066, 0.42), polido = K.metal(0xc9ced3, 0.18), escuro = oxid(K);
    const metade = (Q, lado) => {
      const yC = lado * e * 0.25;   /* junta sobreposta: cada metade ocupa meia espessura */
      if (s.redondo) { Q.cil(0.0045, 0.0015, s.L, -s.L / 2 - 0.005, yC, lado * 0.0035, polido, { rz: Math.PI / 2, seg: 16 }); }
      else Q.extrudar(mordente(T, s.L, s.w0, s.w1, s.curvo, lado), e * 0.5, 0, yC, 0, forj, { rx: -Math.PI / 2 });
      /* cabeça forjada: "olho" da articulação (disco com chanfro) e flancos polidos */
      Q.cil(0.0125, 0.0125, e * 0.5, 0, yC, 0, forj, { seg: 28 }); Q.cil(0.0118, 0.0125, 0.0008, 0, yC + lado * e * 0.25, 0, polido, { seg: 28 });
      /* gumes temperados (faixa mais clara, com o fio em V) junto ao rebite */
      if (s.gume) { Q.caixa(0.013, e * 0.52, 0.0012, -0.017, yC, 0.0004 * lado, polido); Q.caixa(0.013, e * 0.1, 0.0006, -0.017, yC + lado * e * 0.2, 0.0011 * lado, K.metal(0xe6e9ec, 0.1)); }
      /* garra para tubos (universal): entalhe redondo com dentes */
      if (s.tubo) { const xg = -0.028; Q.toro(0.0042, 0.0009, xg, yC, 0.0042 * lado * 0.2, escuro, { rx: Math.PI / 2, seg: 14, arco: Math.PI }); for (let i = 0; i < 6; i++) { const a = Math.PI * (i + 0.5) / 6; Q.caixa(0.0007, e * 0.5, 0.0016, xg + Math.cos(a) * 0.0042, yC, Math.sin(a) * 0.0042 * lado * 0.3, escuro, { ry: a }); } }
      /* serrilha cruzada da ponta (dentes transversais + sulco longitudinal) */
      if (s.serrilha) { const x0 = s.tubo ? -0.036 : -0.024, n = s.tubo ? 9 : 12; for (let i = 0; i < n; i++) Q.caixa(0.0009, e * 0.51, 0.0042, x0 - i * 0.0022, yC, 0.0009 * lado, escuro); Q.caixa(0.0022 * n, e * 0.52, 0.0005, x0 - 0.0011 * n, yC, 0.0024 * lado, escuro); }
      /* haste de aço que entra no cabo (visível entre a cabeça e o batente) */
      const phi = Math.atan2(lado * 0.016, Lc);
      Q.caixa(0.016, e * 0.42, 0.0085, 0.015, yC * 0.4, lado * 0.0018, forj, { ry: -phi, r: 0.002 });
      caboAlicate(Q, K, 0.021, lado * 0.0028, Lc - 0.012, phi, lado > 0 ? (s.capa || 0xd32f2f) : (s.mono ? (s.capa || 0xd32f2f) : (s.capa2 || s.capa || 0xd32f2f)), s.capaMacia || (lado > 0 ? 0x1b1b1b : 0x1b1b1b), { batente: s.batente, furo: s.furo, tinta: lado > 0, esc: s.escCabo || 1 });
      /* triângulo duplo do isolamento 1000 V (VDE) gravado no cabo */
      if (s.batente && lado > 0) Q.plano(0.012, 0.009, 0.04, 0.0087, 0.0058, CC.rotulo(K, 'vde1000', { fundo: '#d32f2f', w: 64, h: 48, desenho: (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.15, h * 0.85); g.lineTo(w * 0.35, h * 0.2); g.lineTo(w * 0.55, h * 0.85); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(w * 0.45, h * 0.85); g.lineTo(w * 0.65, h * 0.2); g.lineTo(w * 0.85, h * 0.85); g.closePath(); g.stroke(); }, nome: '1000V', cor: '#fff', tam: 0.22, nomeY: 0.62 }), { rx: -Math.PI / 2, ry: 0 });
    };
    P.sub(0, 0.012, 0, {}, (Q) => metade(Q, 1));
    P.sub(0, 0.012, 0, { movel: { chave: 'abrir', tipo: 'porta', eixo: 'y', angulo: -(s.abre || 0.32), rotulos: ['abrir o alicate', 'fechar o alicate'] } }, (Q) => metade(Q, -1));
    /* rebite da articulação: cabeça abaulada dos dois lados */
    P.esfera(0.0052, 0, 0.012 + e * 0.5, 0, K.metal(0xb0b6bc, 0.22), { sy: 0.35, seg: 16, segV: 8 }); P.esfera(0.0052, 0, 0.012 - e * 0.5, 0, K.metal(0xb0b6bc, 0.22), { sy: 0.35, seg: 16, segV: 8 });
    if (s.mola) P.tubo([[0.012, 0.012, 0.004], [0.018, 0.012, 0], [0.012, 0.012, -0.004]], 0.0008, K.metal(0xd8dde2, 0.2), { curvo: true, seg: 6 });   /* mola de abertura (corte/eletrônica) */
  }
  const ALI = {
    universal: { rot: 'Alicate universal 8" (200 mm) isolado 1000 V — cabeça 24 × 10 mm, garra para tubos, cabo bimaterial', L: 0.055, w0: 0.012, w1: 0.0055, serrilha: true, gume: true, tubo: true, cabo: 0.135, batente: true, capa: 0xd32f2f, capa2: 0xf2b705 },
    bico_reto: { rot: 'Alicate de bico meia-cana reto 6"', L: 0.07, w0: 0.008, w1: 0.0015, serrilha: true, gume: true, cabo: 0.1, capa: 0x1d4ed8, capa2: 0xf2b705 },
    bico_curvo: { rot: 'Alicate de bico curvo 45° 6"', L: 0.065, w0: 0.008, w1: 0.0015, curvo: true, serrilha: true, cabo: 0.1, capa: 0x1d4ed8, capa2: 0xf2b705 },
    bico_redondo: { rot: 'Alicate de bico redondo 5" (dobrar fios/anéis)', L: 0.045, redondo: true, cabo: 0.09, capa: 0x16a34a, mono: true },
    corte_diagonal: { rot: 'Alicate de corte diagonal 6"', L: 0.024, w0: 0.012, w1: 0.003, gume: true, cabo: 0.11, capa: 0xd32f2f, capa2: 0xf2b705, abre: 0.25 },
    corte_frontal: { rot: 'Alicate de corte frontal (torquês) 7"', L: 0.016, w0: 0.016, w1: 0.012, gume: true, cabo: 0.13, capa: 0x111111, mono: true, abre: 0.2 },
    corte_rente: { rot: 'Alicate de corte rente 5" (flush cutter, eletrônica) — com mola', L: 0.018, w0: 0.006, w1: 0.0015, gume: true, cabo: 0.09, capa: 0x16a34a, mono: true, abre: 0.22, mola: true, furo: true, escCabo: 0.85 },
  };
  CC.reg('alicate', { rotulo: 'Alicate (universal, bico, corte) — articulado', icone: '🛠️', cat: 'ferramentas', mao: true, nomeMao: 'o alicate',
    modelos: Object.fromEntries(Object.entries(ALI).map(([k, s]) => [k, { rotulo: s.rot, info: 'E abre/fecha (as metades giram no rebite)', w: s.L + (s.cabo || 0.12) + 0.01, d: 0.05, h: 0.022, build: (P, c) => alicate(P, c, s) }])) });

  // ─────────────────────────── MARTELOS / PÁ / ENXADA / PÉ DE CABRA ───────────────────────────
  function martelo(P, c, s) {
    const { K } = c, cabo = s.fibra ? K.plastico(0xf2b705, 0.4) : K.madeira(0xc49158), L = s.L || 0.33;
    /* [378ª] "verificar se estão funcionando": deitado DE LADO, cabo ao longo de +x e cabeça ao longo de z. Antes só o cabo deitava: a cabeça ficava em pé, com a
       unha 7 cm para dentro do piso ou da mesa (a medida declarada, 3,5 cm de altura, já era a do martelo de lado) */
    P.sub(0, s.tipo === 'borracha' ? 0.0322 : 0.0168, 0, { rz: -Math.PI / 2, rx: Math.PI / 2 }, (Q) => {
      Q.cil(0.013, 0.016, L, 0, L / 2, 0, cabo, { seg: 14, sz: 0.7 }); if (s.fibra) Q.cil(0.017, 0.017, 0.11, 0, L * 0.18, 0, K.borracha(0x111111), { seg: 14, sz: 0.75 });
      if (s.tipo === 'borracha') { Q.cil(0.032, 0.032, 0.11, 0, L + 0.02, 0, K.borracha(0x1b1b1b), { rz: Math.PI / 2, seg: 22 }); return; }
      Q.cil(0.014, 0.014, 0.035, 0, L + 0.012, 0, aco(K), { seg: 12 });   /* olho/alvado */
      Q.cil(0.0135, 0.016, 0.055, -0.03, L + 0.02, 0, aco(K), { rz: Math.PI / 2, seg: 16 }); Q.cil(0.0165, 0.0165, 0.006, -0.06, L + 0.02, 0, cromo(K), { rz: Math.PI / 2, seg: 18 });   /* cabeça e face */
      if (s.tipo === 'unha') Q.tubo([[0.012, L + 0.02, 0], [0.04, L + 0.018, 0], [0.065, L - 0.0, 0], [0.078, L - 0.025, 0]], 0.009, aco(K), { curvo: true, seg: 8, sx: 1 });
      else Q.esfera(0.015, 0.03, L + 0.02, 0, aco(K), { seg: 14 });   /* bola */
      if (s.tipo === 'unha') Q.caixa(0.002, 0.03, 0.02, 0.07, L - 0.012, 0, K.plastico(0x0b0b0b, 0.6), { rz: -0.6 });   /* fenda da unha */
    });
  }
  function pa(P, c, s) {
    const { K, T } = c, L = 1.2, cabo = K.madeira(0xc49158);
    P.cil(0.017, 0.017, L, 0, 0.02, -L / 2, cabo, { rx: Math.PI / 2, seg: 12 });
    if (s.quadrada) { P.tubo([[0, 0.02, -L], [-0.06, 0.02, -L - 0.1], [0.06, 0.02, -L - 0.1], [0, 0.02, -L]], 0.012, K.plastico(0x111111, 0.4), { seg: 8 }); }
    const Wd = s.quadrada ? 0.24 : 0.23, Lb = s.quadrada ? 0.28 : 0.3, g = new T.PlaneGeometry(Wd, Lb, 10, 10), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), t = (y + Lb / 2) / Lb; let w = 1; if (!s.quadrada && t > 0.55) w = Math.cos((t - 0.55) / 0.45 * Math.PI / 2 * 0.95); pos.setXYZ(i, x * w, y, Math.pow(x * w / (Wd / 2), 2) * 0.03); }
    g.computeVertexNormals(); P.add(g, K.pintado(s.quadrada ? 0x1f2937 : 0x334155), 0, 0.022, 0.19, { rx: -Math.PI / 2 + 0.12, rz: Math.PI }); P.add(ObjDet.virar378(g.clone()), K.pintado(0x1f2937), 0, 0.021, 0.19, { rx: -Math.PI / 2 + 0.12, rz: Math.PI });   /* [378ª] a lâmina estava de trás para a frente (o bico no cabo), solta do alvado e sem as costas */
    P.cil(0.022, 0.018, 0.12, 0, 0.025, 0.0, K.pintado(0x1f2937), { rx: Math.PI / 2, seg: 12 });   /* alvado (luva do cabo) */
  }
  function enxada(P, c) {
    const { K } = c; P.cil(0.018, 0.018, 1.4, 0, 0.02, -0.7 + 0.08, K.madeira(0xc49158), { rx: Math.PI / 2, seg: 12 });
    P.caixa(0.2, 0.14, 0.003, 0, 0.08, 0.1, K.metal(0x5a5f64, 0.45), { rx: -0.25 }); P.cil(0.022, 0.022, 0.05, 0, 0.02, 0.1, K.metal(0x5a5f64, 0.45), { seg: 12 });   /* lâmina e olho */
    P.caixa(0.2, 0.012, 0.004, 0, 0.012, 0.115, K.metal(0xb8bec4, 0.25), { rx: -0.25 });   /* gume afiado */
  }
  function peCabra(P, c, s) {
    const { K } = c, L = s.L, mat = K.pintado(0xc62828), pts = [[0, 0.012, -L / 2 + 0.04], [0, 0.012, L / 2 - 0.06], [0, 0.03, L / 2 - 0.01], [0, 0.07, L / 2 + 0.0], [0, 0.09, L / 2 - 0.04]];
    P.tubo(pts, 0.0095, mat, { curvo: true, seg: 6 }); P.tubo([[0, 0.012, -L / 2 + 0.05], [0, 0.016, -L / 2 + 0.01], [0, 0.026, -L / 2 - 0.01]], 0.0085, mat, { curvo: true, seg: 6 });   /* sextavado, unha curva e ponta cinzel */
    P.caixa(0.022, 0.004, 0.02, 0, 0.09, L / 2 - 0.05, aco(K), { rx: 1.2 }); P.caixa(0.002, 0.006, 0.02, 0, 0.09, L / 2 - 0.05, K.plastico(0x0b0b0b, 0.6), { rx: 1.2 });   /* fenda da unha */
  }
  function nivel(P, c, s) {
    const { K } = c, L = s.L, al = K.metal(0xc8ccd0, 0.3), h = s.bolso ? 0.025 : 0.05, e = s.bolso ? 0.018 : 0.025;
    P.caixa(L, h, e, 0, h / 2, 0, al, { r: 0.002 }); if (!s.bolso) { P.caixa(L * 0.86, h * 0.6, e + 0.001, 0, h / 2, 0, K.plastico(0xf2b705, 0.4)); }
    const ampola = (x, rotY, horiz) => P.sub(x, h / 2, 0, { ry: rotY }, (Q) => { Q.caixa(0.04, 0.016, e + 0.002, 0, 0, 0, K.plastico(0x111111, 0.5), { r: 0.002 }); /* [378ª] "faces invisíveis": o tubo e a bolha ficavam escondidos dentro do corpo do nível; agora aparecem nas duas janelas */ [-1, 1].forEach((f) => { Q.cil(0.0055, 0.0055, 0.032, 0, 0, f * (e / 2 + 0.0012), K.vidro(0x84cc16, 0.75), { rz: horiz ? Math.PI / 2 : 0, seg: 12, sz: 0.4 }); Q.esfera(0.0034, 0, horiz ? 0.0012 : 0.006, f * (e / 2 + 0.0026), K.plastico(0xffffff, 0.2), { seg: 8, segV: 5, sx: horiz ? 1.5 : 1, sz: 0.4 }); }); [-1, 1].forEach((k) => (horiz ? Q.caixa(0.0008, 0.0125, e + 0.0074, k * 0.006, 0, 0, K.plastico(0x111111, 0.5), { semArred: true }) : Q.caixa(0.0125, 0.0008, e + 0.0074, 0, k * 0.006, 0, K.plastico(0x111111, 0.5), { semArred: true }))); });
    ampola(0, 0, true); if (!s.bolso) { ampola(-L * 0.38, 0, false); ampola(L * 0.38, 0, true); }
    if (s.bolso) P.caixa(0.03, 0.006, e, L / 2 - 0.02, h, 0, K.metal(0x8a8a8a, 0.3));   /* ímã/clip */
  }
  CC.reg('martelo', { rotulo: 'Martelo (unha, bola, borracha)', icone: '🔨', cat: 'ferramentas', mao: true, nomeMao: 'o martelo', modelos: {
    unha: { rotulo: 'Martelo de unha 27 mm, cabo de madeira (33 cm)', w: 0.4, d: 0.1, h: 0.035, build: (P, c) => martelo(P, c, { tipo: 'unha' }) },
    unha_fibra: { rotulo: 'Martelo de unha 25 mm, cabo de fibra', w: 0.4, d: 0.1, h: 0.035, build: (P, c) => martelo(P, c, { tipo: 'unha', fibra: true }) },
    bola: { rotulo: 'Martelo de bola (engenharia) 300 g', w: 0.38, d: 0.1, h: 0.035, build: (P, c) => martelo(P, c, { tipo: 'bola', L: 0.3 }) },
    borracha: { rotulo: 'Martelo de borracha (macete) 450 g', w: 0.4, d: 0.11, h: 0.065, build: (P, c) => martelo(P, c, { tipo: 'borracha' }) },
  } });
  CC.reg('pa', { rotulo: 'Pá (bico, quadrada)', icone: '⛏️', cat: 'ferramentas', mao: true, nomeMao: 'a pá', modelos: {
    bico: { rotulo: 'Pá de bico com cabo 1,20 m', w: 0.24, d: 1.55, h: 0.08, build: (P, c) => pa(P, c, {}) },
    quadrada: { rotulo: 'Pá quadrada com cabo e punho "D"', w: 0.25, d: 1.65, h: 0.08, build: (P, c) => pa(P, c, { quadrada: true }) },
  } });
  CC.reg('enxada', { rotulo: 'Enxada (lâmina 2,5 lb, cabo 1,40 m)', icone: '⛏️', cat: 'ferramentas', mao: true, nomeMao: 'a enxada', modelos: { larga: { rotulo: 'Enxada larga 2,5 lb com cabo de 1,40 m', w: 0.21, d: 1.5, h: 0.16, build: enxada } } });
  CC.reg('pe-de-cabra', { rotulo: 'Pé de cabra (alavanca sextavada)', icone: '🔧', cat: 'ferramentas', mao: true, nomeMao: 'o pé de cabra', modelos: {
    c60: { rotulo: 'Pé de cabra 60 cm (sextavado 3/4")', w: 0.04, d: 0.64, h: 0.11, build: (P, c) => peCabra(P, c, { L: 0.6 }) },
    c90: { rotulo: 'Pé de cabra 90 cm', w: 0.04, d: 0.94, h: 0.11, build: (P, c) => peCabra(P, c, { L: 0.9 }) },
  } });
  CC.reg('nivel', { rotulo: 'Nível de bolha (alumínio)', icone: '📐', cat: 'ferramentas', mao: true, nomeMao: 'o nível', modelos: {
    n40: { rotulo: 'Nível de alumínio 40 cm, 3 bolhas', w: 0.4, d: 0.027, h: 0.05, build: (P, c) => nivel(P, c, { L: 0.4 }) },
    n60: { rotulo: 'Nível de alumínio 60 cm, 3 bolhas', w: 0.6, d: 0.027, h: 0.05, build: (P, c) => nivel(P, c, { L: 0.6 }) },
    bolso: { rotulo: 'Nível de bolso 9" com ímã', w: 0.23, d: 0.02, h: 0.03, build: (P, c) => nivel(P, c, { L: 0.23, bolso: true }) },
  } });

  // ─────────────────────────── MALETAS ───────────────────────────
  function maleta(P, c, s) {
    const { K } = c, W = s.W, D = s.D, H = s.H, cor = s.aluminio ? K.metal(0xc8ccd0, 0.3) : s.metal ? K.pintado(c.cor || 0xc62828) : K.plastico(c.cor || 0x1b1b1b, 0.45), hb = H * (s.metal ? 0.55 : 0.7);
    P.caixa(W, hb, D, 0, hb / 2, 0, cor, { r: 0.006, tinta: !s.aluminio });
    P.caixa(W - 0.01, 0.004, D - 0.01, 0, hb * 0.55, 0, K.plastico(0x2a2a2a, 0.5));   /* bandeja interna */
    if (!s.metal) { [-1, 1].forEach((k) => P.caixa(0.03, 0.02, 0.012, k * W * 0.3, hb, D / 2 + 0.004, s.aluminio ? K.metal(0x8a8a8a, 0.3) : K.plastico(0xf2b705, 0.4), { r: 0.003 })); }   /* fechos */
    if (s.metal) {   /* sanfonada: 2 bandejas que sobem em braços articulados (fixas na pose aberta) */
      [0, 1].forEach((i) => { const y = hb + 0.03 + i * 0.05, dx = (i + 1) * 0.04; [-1, 1].forEach((sz) => P.caixa(W - 0.001, 0.035, D * 0.45, 0, y, sz * (D * 0.27 + dx * 0.25), cor, { r: 0.003, tinta: true })); });   /* [378ª] bandejas de lado a lado, presas nos braços (eram meias bandejas soltas) */
      /* [378ª] braços articulados (pantógrafo) que ligam a caixa às bandejas de cada lado, e a alça presa neles — as bandejas e a alça flutuavam */
      const aB = K.metal(0x8a8a8a, 0.3); [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => { const a = [hb - 0.02, sz * D * 0.12], b = [hb + 0.092, sz * D * 0.34], L = Math.hypot(b[0] - a[0], b[1] - a[1]); P.caixa(0.004, L, 0.014, sx * (W / 2 + 0.002), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, aB, { rx: Math.atan2(b[1] - a[1], b[0] - a[0]), semArred: true }); }));
      [-1, 1].forEach((sx) => P.caixa(0.004, 0.16, 0.016, sx * (W / 2 + 0.006), hb + 0.055, 0, aB, { semArred: true })); P.tubo([[-W / 2 - 0.006, hb + 0.13, 0], [-W * 0.46, hb + 0.165, 0], [W * 0.46, hb + 0.165, 0], [W / 2 + 0.006, hb + 0.13, 0]], 0.008, K.plastico(0x111111, 0.4), { curvo: true, seg: 6 });
      return;
    }
    P.sub(0, hb, -D / 2, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.9, rotulos: ['abrir a maleta', 'fechar a maleta'] } }, (Q) => {
      Q.caixa(W, H - hb, D, 0, (H - hb) / 2, D / 2, cor, { r: 0.006, tinta: !s.aluminio }); for (let i = 0; i < 4; i++) Q.caixa(W * 0.2, 0.012, D * 0.4, -W * 0.3 + i * W * 0.2, 0.004, D * 0.5, K.vidro(0xe2e8f0, 0.45));   /* organizador na tampa */
      Q.tubo([[-W * 0.18, H - hb, D * 0.5], [-W * 0.16, H - hb + 0.04, D * 0.5], [W * 0.16, H - hb + 0.04, D * 0.5], [W * 0.18, H - hb, D * 0.5]], 0.009, K.plastico(0x111111, 0.4), { curvo: true, seg: 6 });
    });
    for (let i = 0; i < 5; i++) P.caixa(W * 0.12, 0.02, D * 0.6, -W * 0.36 + i * W * 0.18, hb * 0.55 + 0.012, 0, [aco(K), K.plastico(0xd32f2f, 0.5), K.plastico(0x1d4ed8, 0.5), cromo(K), K.plastico(0xf2b705, 0.5)][i], { r: 0.004 });   /* ferramentas na bandeja */
  }
  CC.reg('maleta-ferramentas', { rotulo: 'Maleta de ferramentas (plástico, metal sanfonada, alumínio)', icone: '🧰', cat: 'ferramentas', mao: true, nomeMao: 'a maleta', modelos: {
    plastico: { rotulo: 'Maleta plástica 16" com organizador na tampa', info: 'Tampa abre (E)', w: 0.41, d: 0.22, h: 0.2, build: (P, c) => maleta(P, c, { W: 0.41, D: 0.22, H: 0.2 }) },
    metal_sanfonada: { rotulo: 'Caixa de ferramentas de metal sanfonada 3 andares (50 cm)', w: 0.5, d: 0.21, h: 0.38, build: (P, c) => maleta(P, c, { W: 0.5, D: 0.21, H: 0.38, metal: true }) },
    aluminio: { rotulo: 'Maleta de alumínio com espuma (46 cm)', w: 0.46, d: 0.33, h: 0.15, build: (P, c) => maleta(P, c, { W: 0.46, D: 0.33, H: 0.15, aluminio: true }) },
  } });

  // ─────────────────────────── CHAVES ───────────────────────────
  /* [281ª] CHAVES DETALHADAS. Chave de fenda (tabela de fabricante, DIN ISO 2380): fenda 6 × 1,2 mm com haste Ø 6 mm (1/4"),
   *  4 × 0,8 com Ø 4, 3 × 0,55 com Ø 3; comprimento total = haste + ≈ 110 mm de cabo. A lâmina é FORJADA em cunha (a haste redonda se achata
   *  e alarga levemente até a ponta), com SEXTAVADO na base da haste (para ajudar com chave de boca); cabo de polipropileno com 6 lóbulos,
   *  insertos de borracha, anel de batente e furo para pendurar. Phillips PH2/Pozidriv PZ2: cone de 4 aletas; Torx: estrela de 6 pontas. */
  function chaveFenda(P, c, s) {
    const { K, T } = c, Lh = s.Lh || 0.105, Ls = s.Ls || 0.1, cab = K.plastico(s.cor || 0xd32f2f, 0.35), bor = K.borracha(s.corBor || 0x161616), cr = cromo(K), rh = (s.haste || 6) / 2000, g = Lh / 0.105;
    P.sub(0, 0.016 * g, 0, { rz: -Math.PI / 2 }, (Q) => {
      /* cabo: perfil de torno (batente → pescoço → barriga → ponta abaulada) */
      Q.torno([[0, -0.0005], [0.0072 * g, -0.0005], [0.0105 * g, 0.004], [0.0112 * g, 0.008], [0.0098 * g, 0.014], [0.0125 * g, 0.03 * g], [0.0152 * g, 0.06 * g], [0.0156 * g, 0.078 * g], [0.0146 * g, Lh - 0.01 * g], [0.012 * g, Lh - 0.004 * g], [0.007 * g, Lh - 0.0005], [0, Lh]], 0, 0, 0, cab, { seg: 6, tinta: true });
      Q.torno([[0.0101 * g, 0.0135], [0.0127 * g, 0.03 * g], [0.0154 * g, 0.06 * g], [0.0158 * g, 0.078 * g], [0.0149 * g, Lh - 0.011 * g]], 0, 0, 0, cab, { seg: 6, ry: Math.PI / 6 });   /* lóbulos */
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; Q.caixa(0.0045 * g, 0.05 * g, 0.0025, Math.sin(a) * 0.0138 * g, 0.058 * g, Math.cos(a) * 0.0138 * g, bor, { ry: a, r: 0.001 }); }   /* insertos de borracha */
      Q.toro(0.0045 * g, 0.0013, 0, Lh - 0.007 * g, 0, K.plastico(0x111111, 0.5), { ry: Math.PI / 2, seg: 12, segT: 6, sz: 10.5 * g });   /* furo para pendurar */
      Q.plano(0.008 * g, 0.022 * g, 0, 0.045 * g, 0.0158 * g, CC.rotulo(K, 'chf' + (s.ponta || '') + (s.haste || 6) + (s.cor || 0), { fundo: '#' + ((s.cor || 0xd32f2f) >>> 0).toString(16).padStart(6, '0'), w: 32, h: 96, desenho: (gg, w, h) => { gg.save(); gg.translate(w / 2, h / 2); gg.rotate(-Math.PI / 2); gg.fillStyle = '#f5f5f5'; gg.font = '700 22px Arial'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(s.marca || (s.ponta === 'fenda' ? (s.haste || 6) + 'x' + Math.round(Ls * 1000) : (s.cod || 'PH2')), 0, 0); gg.restore(); } }), { ry: 0 });
      /* haste: sextavado na base + haste redonda cromada */
      Q.cil(rh * 1.45, rh * 1.45, 0.009, 0, -0.0045, 0, cr, { seg: 6 }); Q.cil(rh * 1.45, rh, 0.003, 0, -0.0105, 0, cr, { seg: 6 });
      const Lp = s.ponta === 'fenda' ? Math.min(0.022, Ls * 0.3) : 0.009, Lr = Ls - Lp;
      Q.cil(rh, rh, Lr - 0.012, 0, -0.012 - (Lr - 0.012) / 2, 0, cr, { seg: s.ponta === 'robertson' ? 4 : 16 });
      if (s.ponta === 'fenda') {   /* lâmina forjada em cunha */
        const geo = new T.BoxGeometry(rh * 2, Lp, rh * 2, 1, 4, 1), pos = geo.attributes.position, larg = (s.larg || 6.5) / 2000, esp = (s.esp || 1.2) / 2000;
        for (let i = 0; i < pos.count; i++) { const t = (Lp / 2 - pos.getY(i)) / Lp, sx = Math.sign(pos.getX(i)), sz = Math.sign(pos.getZ(i)); pos.setX(i, sx * (rh + (larg - rh) * t)); pos.setZ(i, sz * (rh + (esp - rh) * Math.pow(t, 0.7))); }
        geo.computeVertexNormals(); Q.add(geo, cr, 0, -Lr - Lp / 2, 0, {});
        Q.caixa(larg * 2 * 0.98, 0.0012, esp * 2 * 1.05, 0, -Ls + 0.0006, 0, K.metal(0x2a2d31, 0.4));   /* ponta temperada (escurecida) */
      } else if (s.ponta === 'torx') {
        Q.cil(rh * 0.75, rh * 0.62, Lp, 0, -Lr - Lp / 2, 0, cr, { seg: 6 });
        for (let i = 0; i < 6; i++) Q.caixa(0.0011, Lp, rh * 1.25, 0, -Lr - Lp / 2, 0, cr, { ry: i * Math.PI / 3, r: 0.0004 });
      } else if (s.ponta === 'robertson') { Q.cil(rh * 0.9, rh * 0.62, Lp, 0, -Lr - Lp / 2, 0, cr, { seg: 4, ry: Math.PI / 4 }); }
      else {   /* phillips/pozidriv: cone com 4 aletas e os 4 canais */
        Q.cil(rh, rh * 0.12, Lp, 0, -Lr - Lp / 2, 0, cr, { seg: 16 });
        for (let i = 0; i < 4; i++) Q.caixa(0.0009, Lp * 0.95, rh * 1.9, 0, -Lr - Lp / 2 + 0.0005, 0, K.metal(0x3a3e44, 0.4), { ry: i * Math.PI / 4 + Math.PI / 8 });
        if (s.ponta === 'pozidriv') for (let i = 0; i < 4; i++) Q.caixa(0.0004, Lp * 0.7, rh * 1.6, 0, -Lr - Lp * 0.45, 0, K.metal(0x8a9096, 0.3), { ry: i * Math.PI / 4 });
      }
    });
  }
  /* Chave combinada (catálogo de fabricante, DIN 3113): 10 mm → L 130, cabeça de boca 21,4 × 4,5, estrela 17,4 × 8,5; 13 mm → L 163,
   *  boca 28,2 × 5,5, estrela 21,7 × 10,5; 17 mm → L 210, 36,6 × 7 / 27,9 × 12,5. Boca a 15° do eixo; estrela de 12 pontas inclinada 15°;
   *  haste em perfil "I" (bordas altas e miolo rebaixado com a gravação da medida). */
  const MED_CH = { 10: { L: 0.13, bW: 0.0214, bE: 0.0045, eW: 0.0174, eE: 0.0085 }, 11: { L: 0.14, bW: 0.023, bE: 0.0048, eW: 0.0185, eE: 0.009 }, 12: { L: 0.15, bW: 0.0255, bE: 0.005, eW: 0.0198, eE: 0.0095 }, 13: { L: 0.163, bW: 0.0282, bE: 0.0055, eW: 0.0217, eE: 0.0105 }, 17: { L: 0.21, bW: 0.0366, bE: 0.007, eW: 0.0279, eE: 0.0125 } };
  const medCh = (mm) => MED_CH[mm] || (() => { const k = mm / 13, b = MED_CH[13]; return { L: b.L * k, bW: b.bW * k, bE: b.bE * k, eW: b.eW * k, eE: b.eE * k }; })();
  /** contorno da cabeça de BOCA: círculo de raio R com a abertura (largura mm) inclinada 15°, apontando para −x */
  function formaBoca(T, R, mm, ang) {
    const w = mm / 2000 + 0.0002, ux = -Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux, tOut = Math.sqrt(Math.max(1e-8, R * R - w * w)), tB = -w * 0.25;
    const P1 = [tOut * ux + w * nx, tOut * uy + w * ny], P2 = [tOut * ux - w * nx, tOut * uy - w * ny];
    let a1 = Math.atan2(P1[1], P1[0]), a2 = Math.atan2(P2[1], P2[0]); const au = Math.atan2(uy, ux);
    const dentro = (a, x, b) => { const n = (v) => (v % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); return n(x - a) < n(b - a); };
    const sh = new T.Shape(); sh.moveTo(P1[0], P1[1]); const ccw = !dentro(a1, au, a2), N = 28;
    let d = ((a2 - a1) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); if (!ccw) d = d - 2 * Math.PI;
    for (let i = 1; i <= N; i++) { const a = a1 + d * i / N; sh.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
    sh.lineTo(tB * ux - w * nx, tB * uy - w * ny);
    const rc = w * 0.35; for (let i = 0; i <= 4; i++) { const t = -w + rc + (2 * w - 2 * rc) * i / 4; sh.lineTo((tB - (i === 0 || i === 4 ? 0 : rc * 0.3)) * ux + t * nx, (tB - (i === 0 || i === 4 ? 0 : rc * 0.3)) * uy + t * ny); }
    sh.lineTo(tB * ux + w * nx, tB * uy + w * ny); sh.closePath(); return sh;
  }
  /** contorno da cabeça de ESTRELA: círculo com furo de 12 pontas (duplo sextavado) para a medida mm */
  function formaEstrela(T, R, mm) {
    const sh = new T.Shape(); sh.absarc(0, 0, R, 0, Math.PI * 2, false);
    const h = new T.Path(), rf = mm / 2000 * 1.02, rp = mm / 2000 / Math.cos(Math.PI / 6) * 1.02;
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 2 ? rf * 1.035 : rp; if (i) h.lineTo(Math.cos(a) * r, Math.sin(a) * r); else h.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    h.closePath(); sh.holes.push(h); return sh;
  }
  function chaveBoca(P, c, s) {
    const { K, T } = c, m = cromo(K), fosco = K.metal(0xaab0b6, 0.32), M1 = medCh(s.mm), M2 = medCh(s.mm2 || s.mm), L = s.L || M1.L;
    const xa = -L / 2 + M1.bW / 2, xb = L / 2 - (s.tipo === 'boca' ? M2.bW : M2.eW) / 2, eH = Math.min(M1.bE, M2.bE) * 0.9, yH = Math.max(M1.bE, M2.bE) / 2;
    const cabBoca = (x, M, mm, ang, lado) => P.extrudar(formaBoca(T, M.bW / 2, mm, ang), M.bE, x, M.bE / 2, 0, m, { rx: -Math.PI / 2, ry: lado < 0 ? Math.PI : 0, bisel: 0.0004, curva: 12 });
    const cabEstrela = (x, M, mm, lado) => P.sub(x, M.eE / 2 + 0.002, 0, { rz: lado * 0.26 }, (Q) => Q.extrudar(formaEstrela(T, M.eW / 2, mm), M.eE, 0, 0, 0, m, { rx: -Math.PI / 2, bisel: 0.0005, curva: 16 }));
    /* haste em "I": miolo + duas bordas */
    const w0 = (M1.bW + M2.eW) * 0.21, x0 = xa + M1.bW * 0.35, x1 = xb - (s.tipo === 'boca' ? M2.bW : M2.eW) * 0.35, Lh = x1 - x0, xm = (x0 + x1) / 2;
    const sh = new T.Shape(); sh.moveTo(x0, -w0 * 0.62); sh.lineTo(x1, -w0 * 0.5); sh.lineTo(x1, w0 * 0.5); sh.lineTo(x0, w0 * 0.62); sh.closePath();
    P.extrudar(sh, eH * 0.7, 0, yH, 0, fosco, { rx: -Math.PI / 2 });
    [-1, 1].forEach((sz) => P.caixa(Lh, eH, w0 * 0.18, xm, yH, sz * w0 * 0.47, m, { r: 0.0008, ry: -sz * Math.atan2(w0 * 0.12, Lh) }));
    if (s.tipo === 'combinada') { cabBoca(xa, M1, s.mm, 0.26, 1); cabEstrela(xb, M2, s.mm, 1); }
    else if (s.tipo === 'boca') { cabBoca(xa, M1, s.mm, 0.26, 1); cabBoca(xb, M2, s.mm2, 0.26, -1); }
    else { cabEstrela(-L / 2 + M1.eW / 2, M1, s.mm, -1); cabEstrela(L / 2 - M2.eW / 2, M2, s.mm2, 1); }
    P.plano(Lh * 0.45, w0 * 0.55, xm, yH + eH * 0.36, 0, CC.rotulo(K, 'ch281' + s.mm + (s.mm2 || ''), { fundo: '#a9afb5', nome: (s.mm2 ? s.mm + '×' + s.mm2 : s.mm) + ' mm  Cr-V', cor: '#2b2f33', tam: 0.5, nomeY: 0.5, w: 192, h: 40 }), { rx: -Math.PI / 2 });
  }
  function chaveCanhao(P, c, s) { const { K } = c; P.sub(0, 0.014, 0, { rz: -Math.PI / 2 }, (Q) => { Q.cil(0.014, 0.012, 0.09, 0, 0.05, 0, K.plastico(0xf2b705, 0.4), { seg: 6 }); Q.cil(0.0045, 0.0045, 0.13, 0, -0.045, 0, cromo(K), { seg: 12 }); Q.cil(s.mm / 1000 * 0.8, s.mm / 1000 * 0.8, 0.02, 0, -0.12, 0, cromo(K), { seg: 16 }); Q.cil(s.mm / 1000 * 0.55, s.mm / 1000 * 0.55, 0.021, 0, -0.12, 0, K.plastico(0x0b0b0b, 0.8), { seg: 6 }); }); }
  /* [378ª] a chave inglesa era um T de caixas com os mordentes virados para fora; as allen do jogo se atravessavam na dobra (as pernas curtas apontavam
     para a chave seguinte, mais comprida). */
  function inglesa(P, c, s) {
    const { K, T } = c, f = s.L / 0.2, m = cromo(K), e = 0.009, placa = (pts, esp, furo) => { const sh = new T.Shape(); pts.forEach((p, n) => (n ? sh.lineTo(p[0] * f, p[1] * f) : sh.moveTo(p[0] * f, p[1] * f))); if (furo) { const h = new T.Path(); h.absarc(furo[0] * f, furo[1] * f, furo[2] * f, 0, Math.PI * 2, true); sh.holes.push(h); } const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 10 }); g.rotateX(Math.PI / 2); return g; };
    P.add(placa([[0.1, -0.005], [0.1, 0.005], [0.097, 0.009], [0.07, 0.0088], [0.01, 0.0068], [-0.04, 0.0085], [-0.056, 0.02], [-0.07, 0.027], [-0.088, 0.027], [-0.1, 0.02], [-0.104, 0.0125], [-0.102, 0.0102], [-0.074, 0.0102], [-0.074, -0.022], [-0.062, -0.024], [-0.052, -0.02], [-0.04, -0.0085], [0.01, -0.0068], [0.07, -0.0088], [0.097, -0.009]], e, [0.09, 0, 0.0045]), m, 0, e, 0);   /* cabo, cabeça e mordente fixo, com o furo de pendurar */
    P.caixa(0.075 * f, 0.0006, 0.007 * f, 0.03 * f, e + 0.0002, 0, K.metal(0x8a8f96, 0.45), { semArred: true });   /* rebaixo do cabo */
    P.cilDeitado(0.0052 * f, 0.013 * f, 'x', -0.0655 * f, e / 2, -0.0165 * f, K.metal(0x6b7078, 0.45), { seg: 14 }); for (let i = 0; i < 4; i++) P.toro(0.0053 * f, 0.0006, (-0.0702 + i * 0.0032) * f, e / 2, -0.0165 * f, m, { ry: Math.PI / 2, seg: 14, segT: 4 });   /* rosca sem-fim */
    P.sub(0, e * 0.95, 0, { movel: { chave: 'mordente', tipo: 'gaveta', curso: [0, 0, -0.022 * f], rotulos: ['abrir o mordente', 'fechar o mordente'] } }, (Q) => Q.add(placa([[-0.0745, 0.0098], [-0.102, 0.0098], [-0.1035, 0.0075], [-0.099, -0.001], [-0.088, -0.0095], [-0.0745, -0.012]], e * 0.9), m, 0, 0, 0));
  }
  function allen(P, c) {
    const { K } = c, mm = [1.5, 2, 2.5, 3, 4, 5, 6, 8, 10], aco = K.metal(0x2a2d31, 0.4); let zf = 0.004, ant = 0;
    mm.forEach((d, i) => { const r = d / 2000, x = -0.056 + i * 0.0145; zf += (d + ant) / 2000 + 0.0009; ant = d; P.tubo([[x, Math.max(r, 0.006), -0.06], [x, Math.max(r, 0.006), zf], [x - 0.012 - d * 0.0014, Math.max(r, 0.006), zf]], r, aco, { seg: 6 }); });
    P.caixa(0.142, 0.012, 0.03, 0.003, 0.006, -0.05, K.plastico(0xd32f2f, 0.4), { r: 0.004 });
  }
  CC.reg('chave-fenda', { rotulo: 'Chave de fenda / phillips / pozidriv / torx / robertson', icone: '🪛', cat: 'ferramentas', mao: true, nomeMao: 'a chave', modelos: {
    fenda: { rotulo: 'Chave de fenda 1/4" × 6" (6,5 × 1,2 mm, haste Ø 6 × 152 mm)', w: 0.262, d: 0.032, h: 0.032, build: (P, c) => chaveFenda(P, c, { ponta: 'fenda', Ls: 0.152, haste: 6, larg: 6.5, esp: 1.2 }) },
    fenda_3_16: { rotulo: 'Chave de fenda 3/16" × 4" (4 × 0,8 mm, haste Ø 4 × 100 mm)', w: 0.2, d: 0.028, h: 0.028, build: (P, c) => chaveFenda(P, c, { ponta: 'fenda', Ls: 0.1, Lh: 0.095, haste: 4, larg: 4, esp: 0.8, cor: 0xf2b705 }) },
    phillips: { rotulo: 'Chave phillips PH2 × 100 mm', w: 0.21, d: 0.032, h: 0.032, build: (P, c) => chaveFenda(P, c, { ponta: 'phillips', cor: 0x1d4ed8 }) },
    pozidriv: { rotulo: 'Chave pozidriv PZ2 × 100 mm', w: 0.21, d: 0.032, h: 0.032, build: (P, c) => chaveFenda(P, c, { ponta: 'pozidriv', cor: 0x16a34a }) },
    torx: { rotulo: 'Chave torx T20 × 100 mm', w: 0.21, d: 0.032, h: 0.032, build: (P, c) => chaveFenda(P, c, { ponta: 'torx', cor: 0x7c3aed }) },
    robertson: { rotulo: 'Chave robertson (quadrada) nº 2', w: 0.21, d: 0.032, h: 0.032, build: (P, c) => chaveFenda(P, c, { ponta: 'robertson', cor: 0xf59e0b }) },
    precisao: { rotulo: 'Chave de precisão (eletrônica) fenda 2 mm', w: 0.15, d: 0.02, h: 0.02, build: (P, c) => chaveFenda(P, c, { ponta: 'fenda', Lh: 0.08, Ls: 0.06, haste: 2.5, larg: 2, esp: 0.4, cor: 0x111111 }) },
  } });
  CC.reg('chave-boca', { rotulo: 'Chave combinada / boca / estrela / canhão / inglesa / allen', icone: '🔧', cat: 'ferramentas', mao: true, nomeMao: 'a chave', modelos: {
    combinada_13: { rotulo: 'Chave combinada 13 mm (L 163 mm, boca 15°, estrela 12 pontas a 15°)', w: 0.163, d: 0.03, h: 0.014, build: (P, c) => chaveBoca(P, c, { tipo: 'combinada', mm: 13 }) },
    combinada_10: { rotulo: 'Chave combinada 10 mm (L 130 mm)', w: 0.13, d: 0.024, h: 0.012, build: (P, c) => chaveBoca(P, c, { tipo: 'combinada', mm: 10 }) },
    combinada_17: { rotulo: 'Chave combinada 17 mm (L 210 mm)', w: 0.21, d: 0.038, h: 0.016, build: (P, c) => chaveBoca(P, c, { tipo: 'combinada', mm: 17 }) },
    boca_10_11: { rotulo: 'Chave de boca fixa 10 × 11 mm', w: 0.16, d: 0.03, h: 0.008, build: (P, c) => chaveBoca(P, c, { tipo: 'boca', L: 0.16, mm: 10, mm2: 11 }) },
    estrela_12_13: { rotulo: 'Chave estrela 12 × 13 mm (estrela rebaixada)', w: 0.2, d: 0.03, h: 0.016, build: (P, c) => chaveBoca(P, c, { tipo: 'estrela', L: 0.2, mm: 12, mm2: 13 }) },
    canhao_10: { rotulo: 'Chave canhão 10 mm', w: 0.22, d: 0.03, h: 0.03, build: (P, c) => chaveCanhao(P, c, { mm: 10 }) },
    inglesa_8: { rotulo: 'Chave inglesa (ajustável) 8" — mordente desliza (E)', w: 0.2, d: 0.06, h: 0.01, build: (P, c) => inglesa(P, c, { L: 0.2 }) },
    inglesa_12: { rotulo: 'Chave inglesa (ajustável) 12"', w: 0.3, d: 0.07, h: 0.012, build: (P, c) => inglesa(P, c, { L: 0.3 }) },
    allen_jogo: { rotulo: 'Jogo de chaves allen em "L" 1,5–10 mm (9 peças)', w: 0.16, d: 0.15, h: 0.012, build: allen },
  } });

  // ─────────────────────────── FURADEIRA / PARAFUSADEIRA / FIXADORES ───────────────────────────
  function furadeira(P, c, s) {
    const { K } = c, lig = !!(c.obj && c.obj.ligado), cor = K.plastico(c.cor || s.cor || 0x1d4ed8, 0.4), pr = K.plastico(0x1b1b1b, 0.5);
    P.caixa(0.2, 0.07, 0.065, 0, 0.19, 0, cor, { r: 0.025, tinta: true }); P.caixa(0.05, 0.13, 0.05, 0.05, 0.1, 0, pr, { r: 0.018, rz: 0.2 });   /* corpo e empunhadura */
    if (s.bateria) P.caixa(0.09, 0.05, 0.075, 0.05, 0.025, 0, pr, { r: 0.008 }); else { P.caixa(0.08, 0.035, 0.07, 0.06, 0.03, 0, cor, { r: 0.01 }); P.tubo([[0.1, 0.03, 0], [0.18, 0.02, 0.05], [0.3, 0.005, 0.1]], 0.004, pr, { cabo: 1, curvo: true, seg: 6 }); }
    P.caixa(0.016, 0.036, 0.02, 0.013, 0.142, 0, K.plastico(0xd32f2f, 0.4), { r: 0.004, parte: 'ligar' });   /* gatilho */
    P.sub(-0.105, 0.19, 0, { gira: lig ? { eixo: 'x', vel: 30 } : null }, (Q) => { Q.cil(0.02, 0.016, 0.05, -0.02, 0, 0, K.metal(0x2a2d31, 0.35), { rz: Math.PI / 2, seg: 16 }); Q.cil(0.003, 0.002, s.broca || 0.08, -0.045 - (s.broca || 0.08) / 2, 0, 0, cromo(K), { rz: Math.PI / 2, seg: 8 }); for (let i = 0; i < 3; i++) Q.caixa(0.04, 0.0015, 0.004, -0.09, Math.cos(i * 2.1) * 0.0025, Math.sin(i * 2.1) * 0.0025, cromo(K), { rx: i * 2.1 }); });   /* mandril + broca */
  }
  CC.reg('furadeira', { rotulo: 'Furadeira / parafusadeira', icone: '🛠️', cat: 'ferramentas', mao: true, nomeMao: 'a furadeira', ligarSemParte: true, modelos: {
    impacto: { rotulo: 'Furadeira de impacto 650 W (mandril 1/2", broca 8 mm)', info: 'E liga/desliga (mandril gira)', w: 0.32, d: 0.08, h: 0.23, build: (P, c) => furadeira(P, c, { broca: 0.1 }) },
    bateria: { rotulo: 'Parafusadeira/furadeira a bateria 12 V', w: 0.27, d: 0.08, h: 0.23, build: (P, c) => furadeira(P, c, { bateria: true, cor: 0xf59e0b, broca: 0.05 }) },
  } });
  CC.ligavel('furadeira', ['ligar a furadeira', 'desligar a furadeira']);
  function fixador(P, c, k) {
    const { K } = c, z = K.metal(0xc8ccd0, 0.25), lat = K.metal(0xc8a24a, 0.3), rosca = (Q, r, L, y0) => { Q.cil(r, r, L, 0, y0 - L / 2, 0, z, { seg: 10 }); for (let i = 0; i < L / (r * 0.9); i++) Q.toro(r, r * 0.18, 0, y0 - r * 0.6 - i * r * 0.9, 0, z, { rx: Math.PI / 2, seg: 10, segT: 3 }); };
    /* [378ª] cada peça apoia no piso: altura do eixo = raio da cabeça (parafuso M8 10 mm, bucha 6 mm, prego 3,5 mm); a caixa fica em pé (antes 3,4 cm dela entravam na mesa) */
    const yEixo = { sextavado: 0.0095, phillips: 0.0055, bucha: 0.006, prego: 0.0035, porca: 0.0063, arruela: 0.0058, caixa: 0.025 }[k];
    P.sub(0, yEixo, 0, { rz: k === 'porca' || k === 'arruela' || k === 'caixa' ? 0 : -Math.PI / 2 }, (Q) => {
      if (k === 'sextavado') { Q.cil(0.0095, 0.0095, 0.0055, 0, 0.003, 0, z, { seg: 6 }); rosca(Q, 0.004, 0.035, 0); }
      else if (k === 'phillips') { Q.cil(0.0055, 0.0045, 0.003, 0, 0.0015, 0, z, { seg: 16 }); Q.caixa(0.0065, 0.0012, 0.0012, 0, 0.003, 0, K.plastico(0x111111, 0.6)); Q.caixa(0.0012, 0.0012, 0.0065, 0, 0.003, 0, K.plastico(0x111111, 0.6)); rosca(Q, 0.002, 0.025, 0); Q.cil(0.002, 0.0002, 0.004, 0, -0.027, 0, z, { seg: 8 }); }
      else if (k === 'bucha') { Q.cil(0.004, 0.0035, 0.03, 0, -0.015, 0, K.plastico(0x9aa0a6, 0.6), { seg: 10 }); for (let i = 0; i < 6; i++) Q.toro(0.0042, 0.0007, 0, -0.004 - i * 0.004, 0, K.plastico(0x9aa0a6, 0.6), { rx: Math.PI / 2, seg: 10, segT: 3 }); Q.cil(0.006, 0.006, 0.0015, 0, 0.0005, 0, K.plastico(0x9aa0a6, 0.6), { seg: 12 }); }
      else if (k === 'prego') { Q.cil(0.0035, 0.0035, 0.001, 0, 0.0005, 0, z, { seg: 14 }); Q.cil(0.0013, 0.0013, 0.06, 0, -0.03, 0, z, { seg: 8 }); Q.cil(0.0013, 0.0001, 0.004, 0, -0.062, 0, z, { seg: 6 }); }
      else if (k === 'porca') { Q.cil(0.0095, 0.0095, 0.0065, 0, -0.003, 0, z, { seg: 6 }); Q.cil(0.0042, 0.0042, 0.0067, 0, -0.003, 0, K.plastico(0x0b0b0b, 0.8), { seg: 12 }); }
      else if (k === 'arruela') { Q.torno([[0.0042, -0.0058], [0.0085, -0.0058], [0.0085, -0.0042], [0.0042, -0.0042], [0.0042, -0.0058]], 0, 0, 0, z, { seg: 24 }); }   /* [378ª] lisa de verdade: disco de 17 mm com furo de 8,4 e 1,6 mm de chapa (era um anel de seção redonda) */
      else if (k === 'caixa') { Q.caixa(0.08, 0.05, 0.03, 0, 0, 0, CC.rotulo(K, 'cxparaf', { fundo: '#fef3c7', faixa: '#b45309', nome: 'FIXA-BEM', sub: 'PARAFUSOS 4,0 × 25 · 100 un', cor: '#b45309', corSub: '#fff', subY: 0.72 }), { r: 0.003 }); }
    });
  }
  CC.reg('fixador', { rotulo: 'Parafusos, porcas, arruelas, buchas e pregos', icone: '🔩', cat: 'ferramentas', mao: true, nomeMao: 'a peça', modelos: {
    sextavado: { rotulo: 'Parafuso sextavado M8 × 35 (zincado)', w: 0.045, d: 0.019, h: 0.019, build: (P, c) => fixador(P, c, 'sextavado') },
    phillips: { rotulo: 'Parafuso phillips cabeça panela 4,0 × 25 (madeira)', w: 0.035, d: 0.011, h: 0.011, build: (P, c) => fixador(P, c, 'phillips') },
    bucha: { rotulo: 'Bucha de nylon S6', w: 0.035, d: 0.012, h: 0.012, build: (P, c) => fixador(P, c, 'bucha') },
    prego: { rotulo: 'Prego com cabeça 17 × 27 (6,2 cm)', w: 0.067, d: 0.007, h: 0.007, build: (P, c) => fixador(P, c, 'prego') },
    porca: { rotulo: 'Porca sextavada M8', w: 0.019, d: 0.019, h: 0.0065, build: (P, c) => fixador(P, c, 'porca') },
    arruela: { rotulo: 'Arruela lisa M8', w: 0.017, d: 0.017, h: 0.0016, build: (P, c) => fixador(P, c, 'arruela') },
    caixa: { rotulo: 'Caixa com 100 parafusos 4,0 × 25', w: 0.08, d: 0.03, h: 0.05, build: (P, c) => fixador(P, c, 'caixa') },
  } });

  window.Ferramentas = { alicate, martelo, pa, enxada, peCabra, nivel, maleta, chaveFenda, chaveBoca, chaveCanhao, inglesa, allen, furadeira, fixador, ALI };
})();
