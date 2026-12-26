/* =====================================================================================================================
 * js/objetos/od-jardinagem.js — [280ª rodada, 23/10/2026] JARDINAGEM
 *
 *   • torneira de jardim (bica de parede ½" com bico de engate rápido) — FONTE de água para encher regador, pulverizador, baldes, copos…;
 *   • mangueira de jardim ½" (enrolada no suporte de parede/no carrinho, 15–30 m) com esguicho de pistola — também é fonte de água;
 *   • pazinha de jardim (transplantador e pá larga), garfo de 3 dentes;
 *   • regador de plástico 5 L e de metal 10 L (bico com crivo) — recipiente: enche na torneira e "rega" despejando em vaso/canteiro;
 *   • pulverizador manual 1,5 L (gatilho/compressão prévia) e costal 20 L — recipientes;
 *   • aspersores (E liga/desliga): ROTATIVO (2 braços que giram, Ø 6–12 m), OSCILANTE (barra de 16 bicos que vai e volta, área 13 × 15 m)
 *     e ESCAMOTEÁVEL "pop-up" (embutido no gramado: o bocal SOBE ao ligar e gira; volta para dentro ao desligar).
 *   Medidas de catálogos de jardinagem (mangueira ½" Ø ext. 18 mm; regador 5 L ~ 45 × 18 × 30 cm). JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const verde = (K) => K.plastico(0x2e8b3e, 0.45), amarelo = (K) => K.plastico(0xf2b705, 0.4), preto = (K) => K.plastico(0x1b1b1b, 0.5);

  /** jatos d'água (só com o aspersor ligado): arcos de tubinhos translúcidos */
  function jatos(P, c, n, alcance, alt, y0, giro) {
    const agua = c.K.vidro(0xbfe6ff, 0.35);
    for (let i = 0; i < n; i++) { const a = (giro || 0) + i / n * TAU, pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8, r = t * alcance; pts.push([Math.cos(a) * r, y0 + 4 * alt * t * (1 - t), Math.sin(a) * r]); } P.tubo(pts, 0.004, agua, { curvo: true, seg: 5 }); }
  }

  // ─────────────────────────── torneira de jardim / mangueira ───────────────────────────
  function torneira(P, c) {
    const { K } = c, lat = K.metal(0xc8a24a, 0.3);
    P.caixa(0.08, 0.08, 0.01, 0, 0.04, -0.005, K.plastico(0xdddddd, 0.6), { r: 0.008 });   /* espelho */
    P.cil(0.012, 0.012, 0.05, 0, 0.04, 0.025, lat, { rx: Math.PI / 2, seg: 16 }); P.cil(0.012, 0.012, 0.05, 0, 0.015, 0.05, lat, { seg: 16 });   /* corpo e bica */
    P.cil(0.009, 0.011, 0.02, 0, -0.018, 0.05, K.plastico(0xf2b705, 0.4), { seg: 16 });   /* engate rápido */
    P.sub(0, 0.07, 0.03, { parte: 'ligar' }, (Q) => { Q.cil(0.004, 0.004, 0.02, 0, 0, 0, lat, { seg: 8 }); Q.caixa(0.05, 0.008, 0.01, 0, 0.012, 0, K.plastico(0xc62828, 0.4), { r: 0.003, ry: c.obj && c.obj.ligado ? Math.PI / 2 : 0 }); });   /* registro borboleta */
    if (c.obj && c.obj.ligado && !(window.Agua378 && Agua378.cfg().ativo !== false && !K.wf)) P.tubo([[0, -0.03, 0.05], [0, -0.2, 0.052]], 0.005, K.vidro(0xbfe6ff, 0.45), { seg: 6 });
  }
  function mangueira(P, c, s) {
    const { K } = c, mang = K.plastico(s.cor || 0x2e8b3e, 0.45), R = s.R || 0.14, voltas = s.voltas || 9;
    if (s.carrinho) { [-1, 1].forEach((sx) => { P.cil(0.12, 0.12, 0.025, sx * 0.16, 0.12, 0, preto(K), { rz: Math.PI / 2, seg: 20 }); P.caixa(0.02, 0.5, 0.02, sx * 0.19, 0.4, -0.08, verde(K), { rx: -0.2 }); }); P.cil(0.012, 0.012, 0.42, 0, 0.12, 0, K.metal(0x888888), { rz: Math.PI / 2 }); P.cil(0.015, 0.015, 0.42, 0, 0.645, -0.13, preto(K), { rz: Math.PI / 2 }); }
    const sY = s.carrinho ? 0 : Math.max(0, 2 * R - 0.264);   /* [379ª] as voltas da mangueira de 30 m (raio 15 cm) chegavam 1,5 cm abaixo do piso: o suporte sobe com o raio e sobram 2 cm */
    if (!s.carrinho) { P.caixa(0.12, 0.2, 0.01, 0, 0.3 + sY, -0.12, verde(K), { r: 0.01 }); P.caixa(0.25, 0.03, 0.2, 0, 0.27 + sY, -0.02, verde(K), { r: 0.01 }); }   /* suporte de parede */
    const cy = s.carrinho ? 0.32 : 0.3, cz = s.carrinho ? 0 : 0.02;
    /* [378ª] as voltas ficavam no ar em volta do suporte: agora se apoiam nele (ou no tambor do carrinho) */ const yV = (r) => (s.carrinho ? cy : 0.285 + sY - (r - 0.0085)); if (s.carrinho) { P.cilDeitado(R - 0.02, 0.25, 'x', 0, cy, cz, verde(K), { seg: 18 }); [-1, 1].forEach((sx) => { P.cilDeitado(R + 0.02, 0.008, 'x', sx * 0.128, cy, cz, verde(K), { seg: 20 }); P.caixa(0.06, 0.03, 0.03, sx * 0.162, cy, cz - 0.03, verde(K)); P.caixa(0.02, 0.03, 0.08, sx * 0.19, cy, -0.035, verde(K)); }); }
    for (let i = 0; i < voltas; i++) { const x = -0.11 + (i / (voltas - 1)) * 0.22, r = R - (i % 2) * 0.012; P.toro(r, 0.009, x, yV(r), cz, mang, { ry: Math.PI / 2, seg: 26, segT: 6, tinta: true }); }
    /* ponta solta com o esguicho de pistola */
    P.tubo([[0.11, yV(R) - R * 0.8, cz + R * 0.6], [0.18, 0.04, cz + 0.16], [0.25, 0.012, cz + 0.3], [0.2, 0.021, cz + 0.45]], 0.009, mang, { curvo: true, seg: 8, tinta: true });
    P.sub(0.2, 0.021, cz + 0.5, { ry: 0.3, rz: Math.PI / 2 }, (Q) =>   /* [378ª] a pistola solta fica deitada de lado (antes o cabo dela entrava 5 cm no piso) */ { Q.cil(0.016, 0.014, 0.12, 0, 0, 0, amarelo(K), { rx: Math.PI / 2, seg: 14 }); Q.caixa(0.022, 0.08, 0.03, 0, -0.04, -0.035, preto(K), { r: 0.008, rx: 0.2 }); Q.caixa(0.012, 0.05, 0.015, 0, -0.03, -0.0, K.plastico(0xc62828, 0.4), { r: 0.004 }); Q.cil(0.02, 0.02, 0.012, 0, 0, 0.065, K.plastico(0xc62828, 0.4), { rx: Math.PI / 2, seg: 14 }); Q.sub(0, 0, 0.072, { parte: 'f378:bico', ry: 0.35 }, () => {});   /* com a pistola deitada, é este giro que aponta o jato para cima */ });
  }
  CC.reg('torneira-jardim', { rotulo: 'Torneira de jardim (bica ½" com engate rápido)', icone: '🚰', cat: 'jardim', modelos: {
    bica: { rotulo: 'Torneira de parede ½" + engate', info: 'É fonte de água: com regador, balde ou copo na mão, mire-a e clique. E abre/fecha o registro.', w: 0.08, d: 0.07, h: 0.1, y0: 0.6, build: torneira },
  } });
  CC.ligavel('torneira-jardim', ['abrir a torneira', 'fechar a torneira']);
  CC.reg('mangueira', { rotulo: 'Mangueira de jardim ½" (com esguicho)', icone: '🧵', cat: 'jardim', modelos: {
    suporte_15: { rotulo: 'Mangueira 15 m no suporte de parede', info: 'Fonte de água (com o recipiente na mão, mire o esguicho).', w: 0.32, d: 0.7, h: 0.42, build: (P, c) => mangueira(P, c, { R: 0.13, voltas: 7 }) },
    suporte_30: { rotulo: 'Mangueira 30 m no suporte de parede', w: 0.34, d: 0.72, h: 0.46, build: (P, c) => mangueira(P, c, { R: 0.15, voltas: 11 }) },
    carrinho: { rotulo: 'Mangueira 30 m no carrinho enrolador', w: 0.42, d: 0.8, h: 0.75, build: (P, c) => mangueira(P, c, { R: 0.17, voltas: 11, carrinho: true }) },
  } });

  // ─────────────────────────── ferramentas de mão ───────────────────────────
  function pazinha(P, c, s) {
    const { K, T } = c, aco = K.metal(0x9aa4ad, 0.35), cabo = s.cabo ? K.plastico(s.cabo, 0.5) : K.madeira(0xb07a45);
    P.cil(0.016, 0.014, 0.12, 0, 0.016, 0.07, cabo, { rx: Math.PI / 2, seg: 14 }); P.cil(0.0085, 0.0085, 0.03, 0, 0.016, 0.0, aco, { rx: Math.PI / 2, seg: 10 });
    if (!s.garfo) P.tubo([[0, 0.016, -0.01], [0, 0.013, -0.024], [0, 0.0065, -0.04], [0, 0.0045, -0.062]], 0.0052, aco, { curvo: true, seg: 8 });   /* [378ª] pescoço que desce até a concha (ela ficava solta) */
    if (s.garfo) { for (let i = -1; i <= 1; i++) P.tubo([[i * 0.006, 0.016, -0.01], [i * 0.025, 0.014, -0.05], [i * 0.025, 0.006, -0.13], [i * 0.025, 0.001, -0.15]], 0.003, aco, { curvo: true, seg: 6 }); return; }
    const L = 0.15, Wd = s.larga ? 0.1 : 0.055, g = new T.PlaneGeometry(Wd, L, 8, 10), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), t = (y + L / 2) / L, w = Wd / 2 * (s.larga ? (0.55 + 0.45 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.5)) * (t > 0.85 ? 1 - (t - 0.85) * 2.2 : 1) : Math.sin(Math.min(1, (1 - t) * 1.2 + 0.2) * Math.PI * 0.5)); const xx = x / (Wd / 2) * w; pos.setXYZ(i, xx, y, Math.pow(Math.abs(xx) / (Wd / 2), 2) * 0.02); }
    g.computeVertexNormals(); const inc = { rx: -Math.PI / 2 + 0.05 }; P.add(g, aco, 0, 0.0062, -0.022 - L / 2, inc); P.add(ObjDet.virar378(g.clone()), aco, 0, 0.0054, -0.022 - L / 2, inc);   /* concha (2 faces) — [378ª] as costas eram a mesma chapa virada ao contrário: o bico aparecia no cabo */
  }
  CC.reg('pazinha-jardim', { rotulo: 'Pazinha de jardim (transplantador, pá larga, garfo)', icone: '🪴', cat: 'jardim', mao: true, nomeMao: 'a pazinha', modelos: {
    estreita: { rotulo: 'Pazinha transplantadora (cabo de madeira, 30 cm)', w: 0.06, d: 0.31, h: 0.035, build: (P, c) => pazinha(P, c, {}) },
    larga: { rotulo: 'Pazinha larga (cabo plástico verde, 32 cm)', w: 0.1, d: 0.32, h: 0.04, build: (P, c) => pazinha(P, c, { larga: true, cabo: 0x2e8b3e }) },
    garfo: { rotulo: 'Garfo de jardim 3 dentes (sachador)', w: 0.06, d: 0.31, h: 0.035, build: (P, c) => pazinha(P, c, { garfo: true }) },
  } });

  // ─────────────────────────── regador ───────────────────────────
  function regador(P, c, s) {
    const { K } = c, mat = s.metal ? K.metal(0x8f9aa3, 0.35) : K.plastico(s.cor || 0x2e8b3e, 0.4), R = s.R, H = s.H;
    const perf = [[R * 0.9, 0], [R, 0.01], [R, H * 0.85], [R * 0.75, H], [R * 0.3, H * 1.02]];
    P.torno(CC.paredeFina(perf, 0.0025, 0.003), 0, 0, 0, mat, { seg: 32, tinta: true });
    window.Liquido.desenhar(P, c, CC.perfilInterno(perf, 0.0025, 0.003), 0, 0, {});
    P.tubo([[0, H * 0.98, -R * 0.55], [0, H * 1.35, -R * 0.2], [0, H * 1.35, R * 0.3], [0, H * 0.85, R * 1.0]], 0.012, mat, { curvo: true, seg: 10, tinta: true });   /* alça */
    const b0 = [0, H * 0.2, -R * 0.9], b1 = [0, H * 1.05, -R * 2.6];
    P.tubo([b0, [0, H * 0.6, -R * 1.7], b1], s.metal ? 0.012 : 0.014, mat, { curvo: true, seg: 10, tinta: true });   /* bico */
    P.sub(b1[0], b1[1], b1[2], { rx: -0.9 }, (Q) => { Q.cil(0.035, 0.016, 0.05, 0, 0.025, 0, s.metal ? K.metal(0xc8a24a, 0.3) : K.plastico(0xf2b705, 0.4), { seg: 18 }); Q.cil(0.035, 0.035, 0.002, 0, 0.051, 0, K.textura('crivo', (g, w, h) => { g.fillStyle = '#c8a24a'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; for (let r = 8; r < 60; r += 9) for (let a = 0; a < TAU; a += 0.5 * 9 / r) { g.beginPath(); g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2, 0, 7); g.fill(); } }, 128, 128), { seg: 18 }); });   /* crivo (chuveirinho) */
  }
  /* [378ª] regando: o regador tomba para a frente apoiado na borda do fundo (com ele de pé a água não chega ao crivo) */
  function regadorTomba(P, c, s) { if (!(c.obj && c.obj.abertos && c.obj.abertos.regar378)) return regador(P, c, s); return P.sub(0, 0, -s.R, { rx: -0.55 }, (Q) => Q.sub(0, 0, s.R, {}, (S) => regador(S, c, s))); }
  CC.reg('regador', { rotulo: 'Regador (5 L plástico, 10 L metal)', icone: '🚿', cat: 'jardim', mao: true, nomeMao: 'o regador', modelos: {
    plast_5: { rotulo: 'Regador de plástico 5 L', info: 'Recipiente: enche na torneira de jardim/mangueira/pia; com ele na mão, mire um vaso ou outro recipiente para regar/despejar.', w: 0.18, d: 0.46, h: 0.3, build: (P, c) => regadorTomba(P, c, { R: 0.09, H: 0.22 }) },
    metal_10: { rotulo: 'Regador de metal galvanizado 10 L', w: 0.24, d: 0.6, h: 0.42, build: (P, c) => regadorTomba(P, c, { R: 0.12, H: 0.3, metal: true }) },
  } });
  window.Liquido.registrar('regador', { cap: (m) => (m === 'metal_10' ? 10 : 5), tipoPadrao: 'agua', nivelPadrao: 0 });

  // ─────────────────────────── pulverizador ───────────────────────────
  function pulverizador(P, c, s) {
    const { K } = c, frasco = K.vidro(0xf2f2f2, 0.55);
    if (s.costal) {
      const perf = [[0.11, 0], [0.13, 0.03], [0.13, 0.45], [0.09, 0.5], [0.05, 0.52]];
      P.torno(perf, 0, 0, 0, K.plastico(0xf6f6f2, 0.5), { seg: 28, sx: 1.25, sz: 0.75 });
      window.Liquido.desenhar(P, c, CC.perfilInterno(perf, 0.004, 0.004), 0, 0, {});
      P.cil(0.05, 0.05, 0.03, 0, 0.53, 0, K.plastico(0xc62828, 0.4), { seg: 18 });   /* tampa */
      [-1, 1].forEach((sx) => P.tubo([[sx * 0.1, 0.45, 0.1], [sx * 0.12, 0.25, 0.14], [sx * 0.1, 0.05, 0.1]], 0.012, preto(K), { curvo: true, seg: 6 }));   /* alças */
      P.tubo([[0.15, 0.4, -0.06], [0.2, 0.3, -0.1], [0.12, 0.06, -0.12]], 0.008, preto(K), { curvo: true, seg: 6 });   /* alavanca */
      P.tubo([[-0.15, 0.06, 0], [-0.25, 0.1, -0.1], [-0.2, 0.25, -0.3]], 0.006, preto(K), { curvo: true, seg: 6 }); P.tubo([[-0.2, 0.25, -0.3], [-0.2, 0.38, -0.73]], 0.006, K.metal(0x9a9a9a), { seg: 8 });   /* mangueira e lança */
      return;
    }
    const perf = [[0.045, 0], [0.055, 0.01], [0.055, 0.18], [0.04, 0.21], [0.02, 0.22]];
    P.torno(perf, 0, 0, 0, frasco, { seg: 28 }); window.Liquido.desenhar(P, c, CC.perfilInterno(perf, 0.002, 0.003), 0, 0, {});
    P.cil(0.028, 0.028, 0.03, 0, 0.235, 0, K.plastico(0x2e8b3e, 0.45), { seg: 18 }); P.cil(0.01, 0.01, 0.104, 0, 0.296, 0, K.plastico(0x2e8b3e, 0.45), { seg: 12 }); P.cil(0.018, 0.018, 0.02, 0, 0.35, 0, amarelo(K), { seg: 12 });   /* bomba de compressão */
    P.cil(0.006, 0.006, 0.08, 0, 0.255, -0.05, K.plastico(0x2e8b3e, 0.45), { rx: 0.3 - Math.PI / 2, seg: 10 }); P.cil(0.008, 0.01, 0.02, 0, 0.2688, -0.0943, amarelo(K), { rx: 0.3 - Math.PI / 2, seg: 10 });   /* bico regulável */
  }
  CC.reg('pulverizador', { rotulo: 'Pulverizador (manual 1,5 L e costal 20 L)', icone: '💦', cat: 'jardim', mao: true, nomeMao: 'o pulverizador', modelos: {
    manual: { rotulo: 'Pulverizador de compressão prévia 1,5 L', w: 0.11, d: 0.2, h: 0.36, build: (P, c) => pulverizador(P, c, {}) },
    costal: { rotulo: 'Pulverizador costal 20 L (alavanca)', w: 0.5, d: 0.75, h: 0.56, build: (P, c) => pulverizador(P, c, { costal: true }) },
  } });
  window.Liquido.registrar('pulverizador', { cap: (m) => (m === 'costal' ? 20 : 1.5), tipoPadrao: 'agua', nivelPadrao: 0.6 });

  // ─────────────────────────── aspersores ───────────────────────────
  /** [281ª] BICO real: marcador (Object3D) na ponta do bocal, com o eixo local +x na direção do jato — o sistema de partículas
   *  (js/objetos/fx-particulas.js) solta as gotas daqui, seguindo o giro/oscilação do bocal, quando há água chegando. */
  function bico(Q, x, y, z, rot, dados) { const o = new Q.T.Object3D(); o.position.set(x, y, z); o.rotation.set(rot.rx || 0, rot.ry || 0, rot.rz || 0); o.userData.bico281 = dados || {}; Q.soltas.push(o); return o; }
  function aspersor(P, c, s) {
    const { K } = c, lig = !!(c.obj && c.obj.ligado), base = K.plastico(0x2e8b3e, 0.45), metal = K.metal(0xb8bec4, 0.3);
    if (s.tipo === 'rotativo') {
      P.cil(0.09, 0.1, 0.02, 0, 0.01, 0, base, { seg: 24 }); P.cil(0.012, 0.012, 0.12, 0, 0.08, 0, metal, { seg: 12 }); P.cil(0.02, 0.02, 0.02, 0.08, 0.02, 0, K.plastico(0xf2b705, 0.4), { rz: Math.PI / 2, seg: 12 });   /* base, haste, engate */
      const g = P.sub(0, 0.15, 0, { gira: lig ? { eixo: 'y', vel: 3.2 } : null, parte: 'ligar' }, (Q) => {
        Q.cil(0.018, 0.018, 0.03, 0, 0, 0, K.plastico(0xc62828, 0.4), { seg: 12 });
        [-1, 1].forEach((sx) => { Q.tubo([[0, 0, 0], [sx * 0.12, 0.01, 0], [sx * 0.16, 0.02, sx * 0.03]], 0.006, metal, { curvo: true, seg: 6 }); Q.cil(0.007, 0.005, 0.02, sx * 0.165, 0.025, sx * 0.04, K.plastico(0xc62828, 0.4), { rx: sx * 1.2, seg: 8 }); });
        [-1, 1].forEach((sx) => bico(Q, sx * 0.172, 0.03, sx * 0.045, { ry: Math.atan2(-sx * 0.5, sx) }, { elev: 0.55, taxa: 170, abre: 1 }));   /* [281ª] jatos = partículas reais (antes: tubinhos parados) */
      });
    } else if (s.tipo === 'oscilante') {
      P.caixa(0.36, 0.03, 0.08, 0, 0.015, 0, base, { r: 0.01 }); [-1, 1].forEach((sx) => P.caixa(0.02, 0.08, 0.05, sx * 0.17, 0.06, 0, base, { r: 0.006 }));
      P.caixa(0.06, 0.05, 0.06, -0.15, 0.055, 0, K.plastico(0xf2b705, 0.4), { r: 0.008 });   /* motor hidráulico (turbina) */
      P.sub(0, 0.08, 0, { parte: 'ligar' }, (Q) => {
        Q.toro(0.15, 0.007, 0, -0.02, 0, metal, { arco: Math.PI, rz: 0, seg: 20 }); for (let i = 0; i < 16; i++) { const a = Math.PI * (i + 0.5) / 16; Q.cil(0.003, 0.003, 0.012, Math.cos(a) * 0.15, -0.02 + Math.sin(a) * 0.15 + 0.008, 0, K.plastico(0x1b1b1b, 0.5), { rz: -(Math.PI / 2 - a), seg: 6 }); }
        for (let i = 0; i < 16; i++) { const a = Math.PI * (i + 0.5) / 16; bico(Q, Math.cos(a) * 0.15, -0.02 + Math.sin(a) * 0.15 + 0.016, 0, { rz: Math.PI / 2 - (Math.PI / 2 - a) * 0.35 }, { d3: true, forca: 0.55, taxa: 45, abre: 0.6 }); }   /* [281ª] 16 bicos: leque que acompanha a oscilação da barra */
      });
    } else {   /* escamoteável (pop-up) */
      P.cil(0.045, 0.045, 0.012, 0, 0.006, 0, preto(K), { seg: 22 }); P.cil(0.05, 0.05, 0.004, 0, 0.002, 0, K.planta(0x3f8f2f), { seg: 22 });
      P.cil(0.04, 0.04, 0.006, 0, 0.012, 0, K.plastico(0x7a3fa0, 0.45), { seg: 22 });   /* tampa roxa = água de reúso (padrão) */
      const g = P.sub(0, -0.055, 0, { parte: 'ligar' }, (Q) => {   /* recolhido: o bocal fica rente à tampa */
        Q.cil(0.02, 0.02, 0.1, 0, 0.0, 0, K.plastico(0x2b2b2b, 0.5), { seg: 16 }); Q.cil(0.026, 0.026, 0.02, 0, 0.055, 0, preto(K), { seg: 16 });
        Q.sub(0, 0.06, 0, { gira: lig ? { eixo: 'y', vel: 1.4 } : null }, (R) => { R.cil(0.008, 0.008, 0.012, 0.022, 0.0, 0, K.plastico(0xc62828, 0.4), { rz: Math.PI / 2, seg: 8 }); bico(R, 0.03, 0.0, 0, {}, { elev: 0.42, taxa: 150, abre: 0.8 }); });
      });
      if (g) g.userData.odSobe = { dy: 0.1, vel: 3, ativo: lig };
    }
  }
  const DIC = 'E liga/desliga. Água de verdade (gotas com gravidade) quando ligado ao encanamento: torneira de jardim aberta (mangueira automática) ou rede enterrada.';
  CC.reg('aspersor', { rotulo: 'Aspersor de jardim (rotativo, oscilante, escamoteável/pop-up)', icone: '⛲', cat: 'jardim', ligarSemParte: true, modelos: {
    rotativo: { rotulo: 'Aspersor rotativo de 2 braços (raio até 6 m)', info: DIC, w: 0.34, d: 0.2, h: 0.2, build: (P, c) => aspersor(P, c, { tipo: 'rotativo' }) },
    oscilante: { rotulo: 'Aspersor oscilante 16 bicos (13 × 15 m)', info: DIC, w: 0.36, d: 0.1, h: 0.24, build: (P, c) => aspersor(P, c, { tipo: 'oscilante' }) },
    popup: { rotulo: 'Aspersor escamoteável pop-up (sobe 10 cm ao ligar)', info: DIC, w: 0.1, d: 0.1, h: 0.08, build: (P, c) => aspersor(P, c, { tipo: 'popup' }) },
  } });
  CC.ligavel('aspersor', ['ligar o aspersor', 'desligar o aspersor']);
  /* oscilante: a barra de bicos vai e volta (±60°) só com ele ligado — o animador de CatalogoCasa lê userData.odOsc */
  (function ganchoOsc() { const OD = window.ObjDet; const d = OD.REG.aspersor; const b0 = d.modelos.oscilante.build; d.modelos.oscilante.build = (P, c) => { b0(P, c); if (c.obj && c.obj.ligado) { const g = P.soltas.find((m) => m.userData && m.userData.parte === 'ligar'); if (g) g.userData.odOsc = { eixo: 'x', amp: 1.0, freq: 0.12 }; } }; })();

  window.Jardinagem = { torneira, mangueira, pazinha, regador, pulverizador, aspersor, jatos };
})();
