/* =====================================================================================================================
 * [212ª] INSTALAÇÕES PREDIAIS que ainda não existiam como objeto individual — usadas pelos prédios modulares (od-edificio-modular.js)
 * e também avulsas, pela janela "Objetos" (categoria "Elétrica, Iluminação e Clima" / "Copa e Sanitários" / "Redes").
 *
 * Pedido verbatim: "Sobre os arranha-céus e os edifícios, devem usar objetos do próprio cenário e suas ligações devem ser funcionais. Se não
 * houver objetos implementados ainda, pesquisa, busque por documentações, medida, formatos, modelos e marcas e implemente no projeto."
 *
 *   'duto-hvac'          duto de ar retangular de chapa galvanizada (flange TDC a cada 1,2 m, tirantes a cada 2,4 m) / isolado / flexível
 *   'difusor-ar'         difusor de insuflamento de teto 4 vias 600 × 600 (estilo TROX ADLQ / Koolair KCD) com plenum
 *   'tubo-agua'          tubo de água fria PVC soldável marrom (NBR 5648; DN 25/32/50, barras de 6 m com luva), PPR verde e prumadas
 *   'busway'             barramento blindado (busway) de 1000 A — com cofre de derivação
 *   'prumada-dados'      leito vertical de cabos com feixes de cabo de rede Cat6 U/UTP (Ø ≈ 6 mm)
 *   'reservatorio-agua'  caixa d'água de polietileno 1000 / 5000 L  e reservatório superior de concreto
 *
 * As LIGAÇÕES funcionais destas peças (prumada de água → andares, busway → quadros dos andares, leito de dados → racks) são calculadas pelo
 * ModularBuildingEngine (grafo hidráulico/elétrico/dados do prédio). O "óculos espião" do Modo Debug (core/SpyGlassesDebug.js) acende cada
 * família numa cor neon: água = azul, elétrica/busway = verde, dados = amarelo, HVAC = roxo.
 * Medidas e fontes: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 25). Frente = +z local; base em y = 0; eixo x = comprimento.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, { registrar, canvasTex } = OD, TAU = Math.PI * 2;

  /** Material com textura repetida (mesmo padrão de od-infra-diversos.js). */
  function texRep(c, chave, desenhar, rx, ry, ex) {
    const { K, engine, T } = c; if (K.wf) return K.plastico();
    rx = Math.max(1, Math.round(rx * 2) / 2); ry = Math.max(1, Math.round(ry * 2) / 2);
    const C = engine._odMats, k = 'inst' + chave + '_' + rx + '_' + ry;
    if (!C.has(k)) {
      const t = canvasTex(T, 'inst_' + chave, 128, 128, desenhar).clone(); t.needsUpdate = true; t.repeat.set(rx, ry); t.wrapS = t.wrapT = T.RepeatWrapping;
      const m = new T.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.45, metalness: 0.55 }, ex || {})); m.userData.odCompartilhado = true; C.set(k, m);
    }
    return C.get(k);
  }
  /* chapa galvanizada: fundo cinza-claro com "flores" de zinco (spangle) */
  const desGalv = (g, w, h) => { g.fillStyle = '#b8bec4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const v = 160 + Math.random() * 70 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 6) + ',0.35)'; g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); for (let k = 0; k < 5; k++) g.lineTo(Math.random() * w, Math.random() * h); g.fill(); } };
  /* manta de lã de vidro com face de alumínio (FSK): faixas e fita */
  const desFSK = (g, w, h) => { g.fillStyle = '#d6d9dc'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,125,130,0.4)'; for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, h); g.stroke(); } g.fillStyle = 'rgba(160,165,170,0.7)'; g.fillRect(0, h / 2 - 6, w, 12); };

  // ─────────────────────────── DUTO DE AR (HVAC) ───────────────────────────
  /** Duto retangular: W = comprimento (x), D = largura da seção, H = altura da seção. Flanges TDC a cada 1,2 m (chapa #24 dobrada formando
   *  a moldura), tirantes roscados de 3/8" a cada 2,4 m com cantoneira de apoio por baixo (SINAPI CT Dutos; SMACNA). */
  function duto(P, c, s) {
    const { K, W, H, D } = c;
    if (s.flex) {   /* duto flexível de alumínio Ø D: anéis a cada 4 cm */
      const r = Math.min(D, H) / 2, n = Math.max(2, Math.round(W / 0.04));
      P.cilDeitado(r * 0.96, W, 'x', 0, r, 0, K.metal(0xc9ced3, 0.35), { seg: 20 });
      for (let i = 0; i <= n; i += 2) P.toro(r * 0.98, r * 0.03, -W / 2 + i * W / n, r, 0, K.metal(0xdfe3e7, 0.3), { ry: Math.PI / 2, seg: 18, segT: 4 });
      return;
    }
    const iso = s.isolado ? 0.025 : 0, Wd = W, Hs = H - iso * 2, Ds = D - iso * 2;
    const corpo = s.isolado ? texRep(c, 'fsk', desFSK, Wd / 0.6, 1, { metalness: 0.4, roughness: 0.5 }) : texRep(c, 'galv', desGalv, Wd / 0.8, 1);
    P.caixa(Wd, H, D, 0, H / 2, 0, corpo, { tinta: !s.isolado });
    if (!s.isolado) {
      const fl = K.metal(0x9aa1a8, 0.4), nf = Math.max(1, Math.floor(Wd / 1.2));
      for (let i = 0; i <= nf; i++) {   /* moldura do flange (4 abas de 3 cm) + grampos */
        const x = -Wd / 2 + Math.min(Wd, i * 1.2); if (x > Wd / 2 + 1e-3) break;
        P.caixa(0.012, 0.03, D + 0.06, x, H + 0.015, 0, fl); P.caixa(0.012, 0.03, D + 0.06, x, -0.015, 0, fl);
        P.caixa(0.012, H + 0.06, 0.03, x, H / 2, D / 2 + 0.015, fl); P.caixa(0.012, H + 0.06, 0.03, x, H / 2, -D / 2 - 0.015, fl);
      }
      void Hs; void Ds;
    }
    const nt = Math.max(1, Math.round(Wd / 2.4)), ts = K.metal(0x7c8288, 0.5);
    for (let i = 0; i < nt; i++) {   /* suporte: cantoneira 1" por baixo + 2 tirantes até a laje (0,5 m acima) */
      const x = -Wd / 2 + (i + 0.5) * Wd / nt;
      P.caixa(0.04, 0.004, D + 0.16, x, -0.03, 0, ts);
      [-1, 1].forEach((k) => P.cil(0.0048, 0.0048, H + 0.55, x, H / 2 + 0.25, k * (D / 2 + 0.06), ts, { seg: 6 }));
    }
  }
  /** Difusor 4 vias 600 × 600: placa frontal com 4 aletas concêntricas por lado, colarinho e plenum de chapa (TROX ADLQ / Koolair KCD-Q). */
  function difusor(P, c) {
    const { K, W, D, H } = c, br = K.pintado(0xf3f4f5), sombra = K.pintado(0x2a2e33);
    P.caixa(W, 0.012, D, 0, 0.006, 0, br, { tinta: true });
    P.caixa(W * 0.86, 0.004, D * 0.86, 0, 0.0005, 0, sombra);
    for (let i = 1; i <= 4; i++) {   /* aletas: quadrados concêntricos inclinados */
      const f = 0.84 - i * 0.16, a = W * f;
      if (a < 0.06) break;
      P.caixa(a, 0.016, 0.01, 0, -0.002, a / 2, br, { rx: 0.5, tinta: true }); P.caixa(a, 0.016, 0.01, 0, -0.002, -a / 2, br, { rx: -0.5, tinta: true });
      P.caixa(0.01, 0.016, a, a / 2, -0.002, 0, br, { rz: -0.5, tinta: true }); P.caixa(0.01, 0.016, a, -a / 2, -0.002, 0, br, { rz: 0.5, tinta: true });
    }
    P.caixa(W * 0.92, H - 0.05, D * 0.92, 0, 0.012 + (H - 0.05) / 2, 0, texRep(c, 'galv', desGalv, 1, 1));   /* plenum */
    P.cil(0.1, 0.1, 0.05, 0, H - 0.025, 0, K.metal(0xc9ced3), { seg: 18 });   /* colarinho Ø 200 para o flexível */
  }

  // ─────────────────────────── TUBO DE ÁGUA ───────────────────────────
  const PVC = { pvc25: { de: 0.025, cor: 0x7a4a2a, rot: 'PVC soldável marrom DN 25 (3/4")' }, pvc32: { de: 0.032, cor: 0x7a4a2a, rot: 'PVC soldável marrom DN 32 (1")' }, pvc50: { de: 0.050, cor: 0x7a4a2a, rot: 'PVC soldável marrom DN 50 (1 1/2")' }, pvc60: { de: 0.060, cor: 0x7a4a2a, rot: 'PVC soldável marrom DN 60 (2")' }, ppr25: { de: 0.025, cor: 0x3f8f4a, rot: 'PPR verde PN 25 Ø 25 (água quente/fria)' },
    /* [213ª] tubo de queda de esgoto (PVC branco série normal DN 100, NBR 5688) e água gelada (aço carbono DN 80 com isolamento de 25 mm) */
    esg100: { de: 0.11, cor: 0xe7e5e4, rot: 'Tubo de queda de esgoto PVC branco DN 100 (NBR 5688)' }, ag80: { de: 0.14, cor: 0x1d4ed8, rot: 'Água gelada DN 80 isolada (7 °C ida / 12 °C retorno)' } };
  /** Horizontal: W = comprimento (x), eixo a meia altura. Vertical (prumada): H = comprimento (y). Luva a cada 6 m (barra comercial),
   *  abraçadeira a cada 1,5 m (horizontal pendurada no tirante; vertical presa à parede/shaft), registro de gaveta no início da prumada. */
  function tubo(P, c, s) {
    const { K, W, H } = c, t = PVC[s.mat], r = t.de / 2, mt = K.plastico(t.cor, 0.5), luva = K.plastico(t.cor === 0x7a4a2a ? 0x6b3f22 : 0x2f7a3a, 0.45), ab = K.metal(0x9aa0a6, 0.4);
    if (s.vertical) {
      P.cil(r, r, H, 0, H / 2, 0, mt, { seg: 14, tinta: true });
      for (let y = 6; y < H; y += 6) P.cil(r * 1.25, r * 1.25, 0.06, 0, y, 0, luva, { seg: 14 });
      for (let y = 0.75; y < H; y += 1.5) { P.toro(r * 1.12, 0.003, 0, y, 0, ab, { rx: Math.PI / 2, seg: 14, segT: 4 }); P.caixa(0.012, 0.02, 0.06, 0, y, -r - 0.03, ab); }
      if (s.registro) {   /* registro de gaveta (corpo de bronze + volante) a 1,0 m */
        P.cil(r * 1.6, r * 1.6, 0.09, 0, 1.0, 0, K.metal(0xb08d57, 0.35), { seg: 12 });
        P.cil(0.006, 0.006, 0.07, 0, 1.0, r * 1.6 + 0.035, K.metal(0xb08d57), { rx: Math.PI / 2, seg: 6 });
        P.toro(0.03, 0.005, 0, 1.0, r * 1.6 + 0.07, K.pintado(0xb91c1c), { seg: 16, segT: 4 });
      }
      return;
    }
    const y = Math.max(r, H / 2);
    P.cilDeitado(r, W, 'x', 0, y, 0, mt, { seg: 14, tinta: true });
    for (let x = -W / 2 + 6; x < W / 2; x += 6) P.cilDeitado(r * 1.25, 0.06, 'x', x, y, 0, luva, { seg: 14 });
    for (let x = -W / 2 + 0.75; x < W / 2; x += 1.5) { P.toro(r * 1.12, 0.003, x, y, 0, ab, { ry: Math.PI / 2, seg: 14, segT: 4 }); P.cil(0.0048, 0.0048, 0.4, x, y + r + 0.2, 0, ab, { seg: 6 }); }
  }

  // ─────────────────────────── BUSWAY (barramento blindado) ───────────────────────────
  /** Invólucro de alumínio extrudado com aletas, juntas a cada 3 m (bloco de junção com parafuso único), cofre de derivação (tap-off) com
   *  manopla de disjuntor caixa moldada. Vertical (prumada de shaft): H = comprimento; horizontal: W = comprimento. */
  function busway(P, c, s) {
    const { K, W, H, D } = c, inv = K.metal(0x9aa3ad, 0.32), jun = K.pintado(0x3b4652), cofre = K.pintado(0x6b7785);
    const L = s.vertical ? H : W, sec = s.vertical ? [W * 0.45, D] : [D, H];
    const eixoPos = (u) => (s.vertical ? [0, u, 0] : [u - W / 2, H / 2, 0]);
    if (s.vertical) P.caixa(sec[0], L, sec[1], 0, L / 2, 0, inv, { tinta: true }); else P.caixa(L, sec[1], sec[0], 0, H / 2, 0, inv, { tinta: true });
    for (let k = -1; k <= 1; k += 2) {   /* aletas de dissipação nas faces largas */
      if (s.vertical) P.caixa(sec[0] + 0.006, L, 0.004, 0, L / 2, k * (sec[1] / 2), K.metal(0xb3bac2, 0.3)); else P.caixa(L, sec[1] + 0.006, 0.004, 0, H / 2, k * (sec[0] / 2), K.metal(0xb3bac2, 0.3));
    }
    for (let u = 3; u < L - 0.1; u += 3) {   /* bloco de junção */
      const [x, y, z] = eixoPos(u);
      if (s.vertical) P.caixa(sec[0] + 0.03, 0.16, sec[1] + 0.03, x, y, z, jun); else P.caixa(0.16, sec[1] + 0.03, sec[0] + 0.03, x, y, z, jun);
    }
    if (s.cofre) {   /* cofre de derivação a 1,2 m (vertical) / no meio (horizontal) */
      const [x, y] = eixoPos(s.vertical ? Math.min(1.2, L - 0.4) : L / 2);
      const zc = (s.vertical ? sec[1] : sec[0]) / 2 + 0.11;
      P.caixa(0.32, 0.42, 0.2, x, y, zc, cofre, { r: 0.01 });
      P.caixa(0.06, 0.1, 0.03, x, y + 0.02, zc + 0.11, K.plastico(0x111111)); P.caixa(0.03, 0.05, 0.02, x, y + 0.04, zc + 0.13, K.plastico(0xdc2626));
      P.caixa(0.1, 0.06, 0.004, x + 0.08, y - 0.15, zc + 0.101, K.pintado(0xfacc15));   /* placa de advertência "risco de choque" */
    }
  }

  // ─────────────────────────── LEITO DE CABOS DE DADOS ───────────────────────────
  /** Leito tipo escada (longarinas de aço galvanizado e travessas a cada 0,3 m) com feixes de Cat6 (Ø ≈ 6,1 mm) amarrados com velcro. */
  function leitoDados(P, c, s) {
    const { K, W, H, D } = c, lg = K.metal(0xb8bec4, 0.35), cores = [0x2563eb, 0xeab308, 0x9ca3af, 0x2563eb];
    const L = s.vertical ? H : W;
    if (s.vertical) {
      [-1, 1].forEach((k) => P.caixa(0.012, L, D, k * (W / 2 - 0.006), L / 2, 0, lg));
      for (let y = 0.15; y < L; y += 0.3) P.caixa(W - 0.02, 0.02, 0.01, 0, y, -D / 2 + 0.005, lg);
      for (let i = 0; i < 4; i++) P.cil(0.022, 0.022, L, -W / 2 + 0.05 + i * (W - 0.1) / 3, L / 2, -D / 2 + 0.035, K.plastico(cores[i], 0.6), { seg: 8 });
      for (let y = 0.5; y < L; y += 1) P.caixa(W - 0.04, 0.02, 0.05, 0, y, -D / 2 + 0.035, K.plastico(0x111827));   /* velcro */
      return;
    }
    [-1, 1].forEach((k) => P.caixa(L, H, 0.012, 0, H / 2, k * (D / 2 - 0.006), lg));
    for (let x = -L / 2 + 0.15; x < L / 2; x += 0.3) P.caixa(0.02, 0.01, D - 0.02, x, 0.005, 0, lg);
    for (let i = 0; i < 4; i++) P.cilDeitado(0.02, L, 'x', 0, 0.03, -D / 2 + 0.04 + i * (D - 0.08) / 3, K.plastico(cores[i], 0.6), { seg: 8 });
  }

  // ─────────────────────────── RESERVATÓRIO DE ÁGUA ───────────────────────────
  /* [378ª] "caixa de água, todos devem ser funcionais e ter água dentro, esvaziando e enchendo os compartimentos" — CAUSA de não caber água: o corpo era
     maciço (um torno sem parede de dentro; no de concreto, uma caixa cheia) e a tampa era soldada. Agora é oco, com paredes de verdade, tampa que
     abre (chave 'tampa378') e um bocal em cada boca onde o cano encaixa (as mesmas posições de js/agua-378-tipos.js). */
  function reservatorio(P, c, s) {
    const { K, W, H, D } = c, B8 = window.Bombas378; if (B8 && B8.bocasReserva) B8.bocasReserva(s.poli ? 'poli' : 'concreto_superior', W, H, D).forEach((b) => B8.flange(P, K, b[1], b[2], b[3]));   /* consumo, entrada da boia, limpeza e ladrão */
    const tampa = (chave, x, y, z, fn) => P.sub(x, y, z, { movel: { chave, tipo: 'porta', eixo: 'z', angulo: 1.75, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, fn);
    if (s.poli) {   /* polietileno azul: corpo troncocônico oco + tampa */
      const r = Math.min(W, D) / 2, e = 0.014, azul = K.plastico(0x2563eb, 0.5);
      P.torno([[0, 0], [r * 0.86, 0], [r * 0.9, 0.04], [r, H * 0.82], [r * 0.98, H * 0.86], [r * 0.98 - e, H * 0.86], [r - e, H * 0.82], [r * 0.9 - e, 0.05], [r * 0.86 - e, e], [0, e]], 0, 0, 0, azul, { seg: 32, tinta: true });
      tampa('tampa378', -r * 0.99, H * 0.86, 0, (Q) => Q.torno([[0, H * 0.14], [r * 0.6, H * 0.14 - 0.02], [r, 0.05], [r * 0.99, 0], [r * 0.99 - e, 0], [r - e, 0.05 - e], [r * 0.6, H * 0.14 - 0.02 - e], [0, H * 0.14 - e], [0, H * 0.14]], r * 0.99, 0, 0, K.plastico(0x1d4ed8, 0.45), { seg: 32 }));
      return;
    }
    /* concreto: 2 células separadas por parede dupla, laje com uma visita de 60 × 60 cm em cada uma, tampas metálicas e escada marinheiro */
    const conc = K.pintado(0xa3a6a8), tp = K.metal(0x6b7280), aco = K.metal(0x9ca3af), e = 0.15, sa = { semArred: true, tinta: true }, v = 0.6, fz = (D - v) / 2;
    P.caixa(W, 0.2, D, 0, 0.1, 0, conc, sa); const hp = H - 0.35, yp = 0.2 + hp / 2;
    [-1, 1].forEach((k) => { P.caixa(e, hp, D, k * (W / 2 - e / 2), yp, 0, conc, sa); P.caixa(W - 2 * e, hp, e, 0, yp, k * (D / 2 - e / 2), conc, sa); }); P.caixa(2 * e, hp, D - 2 * e, 0, yp, 0, conc, sa);
    const yl = H - 0.075; [-1, 1].forEach((k) => P.caixa(W, e, fz, 0, yl, k * (v / 2 + fz / 2), conc, sa)); const xa = W / 4 - v / 2; [-1, 1].forEach((k) => P.caixa(xa, e, v, k * (W / 2 - xa / 2), yl, 0, conc, sa)); P.caixa(2 * xa, e, v, 0, yl, 0, conc, sa);
    [-1, 1].forEach((k) => {
      const x = k * W / 4; [-1, 1].forEach((q) => { P.caixa(v + 0.16, 0.06, 0.08, x, H + 0.03, q * (v / 2 + 0.04), conc, sa); P.caixa(0.08, 0.06, v, x + q * (v / 2 + 0.04), H + 0.03, 0, conc, sa); });   /* borda da visita: a chuva não entra */
      tampa(k < 0 ? 'tampa378' : 'tampa378b', x - v / 2 - 0.06, H + 0.062, 0, (Q) => { Q.caixa(v + 0.12, 0.012, v + 0.12, v / 2 + 0.06, 0.006, 0, tp, { semArred: true }); Q.caixa(0.12, 0.012, 0.012, v + 0.02, 0.03, 0, aco, { semArred: true }); [-1, 1].forEach((q) => Q.caixa(0.012, 0.018, 0.012, v + 0.02 + q * 0.054, 0.021, 0, aco, { semArred: true })); });
    });
    for (let y = 0.3; y < H + 0.6; y += 0.3) P.caixa(0.4, 0.02, 0.02, -W / 2 + 0.6, y, D / 2 + 0.15, aco);
    [-1, 1].forEach((k) => { P.caixa(0.03, H + 0.9, 0.03, -W / 2 + 0.6 + k * 0.2, (H + 0.9) / 2, D / 2 + 0.15, aco); [0.3, H / 2, H - 0.12].forEach((y) => P.caixa(0.02, 0.02, 0.14, -W / 2 + 0.6 + k * 0.2, y, D / 2 + 0.07, aco)); });
  }

  // ─────────────────────────── registro ───────────────────────────
  const icon = (s) => s;
  const reg = (tipo, rotulo, cat, cor, svg, def) => {
    const m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: cat, especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: cor }, icone: icon(svg), build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, cat);
    registrar(tipo, Object.assign({ rotulo }, def));
  };
  reg('duto-hvac', 'Duto de ar (HVAC)', 'eletrica', 0x9aa3ad, '<path d="M3 9h18v6H3z"/><path d="M7 9v6M12 9v6M17 9v6"/>', { padrao: 'retangular_50x30', semEmpilhar: true, modelos: {
    retangular_50x30: { rotulo: 'Duto retangular galvanizado 50 × 30 cm (chapa #24, flange TDC a cada 1,2 m)', info: 'Tirantes 3/8" a cada 2,4 m', w: 2.4, d: 0.5, h: 0.3, y0: 2.75, build: (P, c) => duto(P, c, {}) },
    retangular_40x25: { rotulo: 'Duto retangular galvanizado 40 × 25 cm (chapa #26)', w: 2.4, d: 0.4, h: 0.25, y0: 2.8, build: (P, c) => duto(P, c, {}) },
    retangular_30x20: { rotulo: 'Duto retangular galvanizado 30 × 20 cm (ramal)', w: 2.4, d: 0.3, h: 0.2, y0: 2.85, build: (P, c) => duto(P, c, {}) },
    isolado_50x30: { rotulo: 'Duto 50 × 30 cm isolado com manta de lã de vidro 25 mm face alumínio (FSK)', w: 2.4, d: 0.55, h: 0.35, y0: 2.7, build: (P, c) => duto(P, c, { isolado: true }) },
    flexivel_200: { rotulo: 'Duto flexível de alumínio Ø 200 mm (ligação do difusor)', w: 1.5, d: 0.2, h: 0.2, y0: 2.85, build: (P, c) => duto(P, c, { flex: true }) },
  } });
  reg('difusor-ar', 'Difusor de ar de teto 4 vias', 'eletrica', 0xf3f4f5, '<rect x="4" y="4" width="16" height="16"/><rect x="8" y="8" width="8" height="8"/>', { padrao: 'quatro_vias_600', semEmpilhar: true, modelos: {
    quatro_vias_600: { rotulo: 'Difusor de insuflamento 4 vias 600 × 600 (forro modular, com plenum)', info: 'Estilo TROX ADLQ / Koolair KCD-Q', w: 0.595, d: 0.595, h: 0.32, y0: 2.6, pendura: 0.03, build: (P, c) => difusor(P, c) },
    quatro_vias_450: { rotulo: 'Difusor 4 vias 450 × 450', w: 0.445, d: 0.445, h: 0.28, y0: 2.6, pendura: 0.03, build: (P, c) => difusor(P, c) },
  } });
  reg('tubo-agua', 'Tubo de água (PVC soldável / PPR)', 'copa', 0x7a4a2a, '<path d="M3 10h18v4H3z"/><path d="M8 9v6M16 9v6"/>', { padrao: 'pvc25', semEmpilhar: true, modelos: {
    pvc25: { rotulo: PVC.pvc25.rot + ' — ramal horizontal', info: 'NBR 5648; barras de 6 m', w: 3, d: 0.03, h: 0.03, y0: 2.7, build: (P, c) => tubo(P, c, { mat: 'pvc25' }) },
    pvc32: { rotulo: PVC.pvc32.rot + ' — ramal horizontal', w: 3, d: 0.04, h: 0.04, y0: 2.7, build: (P, c) => tubo(P, c, { mat: 'pvc32' }) },
    pvc50: { rotulo: PVC.pvc50.rot + ' — barrilete horizontal', w: 3, d: 0.06, h: 0.06, y0: 2.7, build: (P, c) => tubo(P, c, { mat: 'pvc50' }) },
    ppr25: { rotulo: PVC.ppr25.rot + ' — ramal horizontal', w: 3, d: 0.03, h: 0.03, y0: 2.7, build: (P, c) => tubo(P, c, { mat: 'ppr25' }) },
    prumada_pvc50: { rotulo: 'Prumada de água fria PVC DN 50 (vertical, 1 andar) com registro de gaveta', w: 0.12, d: 0.12, h: 2.8, y0: 0, build: (P, c) => tubo(P, c, { mat: 'pvc50', vertical: true, registro: true }) },
    prumada_pvc60: { rotulo: 'Prumada de água fria PVC DN 60 (vertical, 1 andar)', w: 0.12, d: 0.12, h: 2.8, y0: 0, build: (P, c) => tubo(P, c, { mat: 'pvc60', vertical: true }) },
    queda_esgoto_100: { rotulo: 'Tubo de queda de esgoto PVC DN 100 (vertical, 1 andar)', info: 'NBR 8160: ventilação no topo; desce até a caixa de inspeção do térreo', w: 0.14, d: 0.14, h: 2.8, y0: 0, build: (P, c) => tubo(P, c, { mat: 'esg100', vertical: true }) },
    agua_gelada_80: { rotulo: 'Prumada de água gelada DN 80 isolada (ida e retorno, 1 andar)', info: 'Chiller na cobertura → fan coils dos andares (7 °C / 12 °C)', w: 0.34, d: 0.16, h: 2.8, y0: 0, build: (P, c) => { tubo(P, c, { mat: 'ag80', vertical: true }); P.cil(0.07, 0.07, c.H, 0.18, c.H / 2, 0, c.K.plastico(0x9ca3af, 0.5), { seg: 14 }); } },
  } });
  reg('busway', 'Barramento blindado (busway)', 'eletrica', 0x9aa3ad, '<rect x="9" y="2" width="6" height="20"/><path d="M9 8h6M9 16h6"/><rect x="15" y="10" width="5" height="5"/>', { padrao: 'vertical_1000a', semEmpilhar: true, modelos: {
    vertical_1000a: { rotulo: 'Busway 1000 A vertical (prumada de shaft, 1 andar) com cofre de derivação', info: 'Invólucro de alumínio, juntas a cada 3 m', w: 0.3, d: 0.18, h: 2.8, y0: 0, build: (P, c) => busway(P, c, { vertical: true, cofre: true }) },
    vertical_1000a_sem: { rotulo: 'Busway 1000 A vertical, sem derivação', w: 0.3, d: 0.18, h: 2.8, y0: 0, build: (P, c) => busway(P, c, { vertical: true }) },
    horizontal_1000a: { rotulo: 'Busway 1000 A horizontal (pendurado)', w: 3, d: 0.14, h: 0.18, y0: 2.6, build: (P, c) => busway(P, c, { cofre: true }) },
  } });
  reg('prumada-dados', 'Leito de cabos de rede (Cat6)', 'redes', 0xeab308, '<path d="M8 2v20M16 2v20M8 6h8M8 12h8M8 18h8"/>', { padrao: 'leito_vertical_300', semEmpilhar: true, modelos: {
    leito_vertical_300: { rotulo: 'Leito vertical 300 mm com feixes Cat6 U/UTP (prumada de telecom, 1 andar)', info: 'Cabos Ø ≈ 6 mm, amarrados com velcro a cada 1 m', w: 0.3, d: 0.1, h: 2.8, y0: 0, build: (P, c) => leitoDados(P, c, { vertical: true }) },
    leito_horizontal_200: { rotulo: 'Leito horizontal 200 mm com cabos Cat6 (sobre o forro)', w: 3, d: 0.2, h: 0.06, y0: 2.75, build: (P, c) => leitoDados(P, c, {}) },
  } });
  reg('reservatorio-agua', 'Reservatório de água', 'copa', 0x2563eb, '<path d="M5 8h14l-1 12H6z"/><path d="M7 5h10v3H7z"/>', { padrao: 'polietileno_1000', modelos: {
    polietileno_1000: { rotulo: "Caixa d'água de polietileno 1000 L (Ø ≈ 1,45 × 0,97 m)", info: 'Polietileno azul com tampa rosqueada', w: 1.45, d: 1.45, h: 0.97, build: (P, c) => reservatorio(P, c, { poli: true }) },
    polietileno_5000: { rotulo: "Caixa d'água de polietileno 5000 L (Ø ≈ 2,40 × 1,70 m)", w: 2.4, d: 2.4, h: 1.7, build: (P, c) => reservatorio(P, c, { poli: true }) },
    concreto_superior: { rotulo: 'Reservatório superior de concreto, 2 células (tampas 60 × 60, escada marinheiro)', w: 4, d: 3, h: 2, build: (P, c) => reservatorio(P, c, {}) },
  } });

  /** Família de utilidade de cada tipo (usada pelo óculos espião e pelos grafos do prédio modular). */
  const FAMILIA = {
    agua: ['tubo-agua', 'reservatorio-agua', 'esgoto_tubo', 'caixa_inspecao', 'ralo_sifonado'],
    eletrica: ['busway', 'quadro-distribuicao', 'disjuntor', 'eletroduto', 'tomada', 'tomada-20a', 'tomada-dupla', 'tomada-tripla', 'tomada-4x4', 'interruptor', 'interruptor-paralelo', 'interruptor-tomada', 'interruptor-pulsador', 'motor-trifasico', 'banco_capacitores'],
    dados: ['prumada-dados', 'tomada-rede', 'tomada-rede-dupla', 'rack', 'switch', 'switch24', 'switch48', 'patchpanel24', 'patchpanel48', 'firewall_utm', 'servidor_rack', 'nas_storage', 'canaleta'],
    hvac: ['duto-hvac', 'difusor-ar', 'ar-condicionado', 'ventilador', 'fancoil', 'chiller_ar', 'torre_resfriamento', 'termostato'],
  };
  const familiaDe = (o) => { if (!o) return null; if (o.tipo === 'tubo-agua' && o.modelo === 'agua_gelada_80') return 'hvac'; for (const f in FAMILIA) if (FAMILIA[f].indexOf(o.tipo) >= 0) return f; if (o.tipo === 'eletrocalha') return (o.modelo && /dados|rede/.test(o.modelo)) ? 'dados' : 'eletrica'; return null; };
  window.ODInstalacoes = { FAMILIA, familiaDe, PVC };
})();
