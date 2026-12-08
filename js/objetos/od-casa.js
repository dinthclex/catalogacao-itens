/* =====================================================================================================================
 * js/objetos/od-casa.js — [281ª rodada, 23/10/2026] OBJETOS NOVOS: escola, limpeza, cozinha, alimentos, jardim, muros, portões, telas, pneus
 *
 *   • Material escolar: MOCHILA (escolar, notebook), GLOBO TERRESTRE (eixo inclinado 23,4°, gira com E) e MINI PLANETÁRIO funcional
 *     (sistema solar mecânico: Sol + os 8 planetas girando com as velocidades relativas dos períodos reais — Mercúrio 0,24 ano … Netuno 164,8
 *     anos —, anéis de Saturno, Lua da Terra; E liga o motor; velocidade no painel).
 *   • Limpeza: SABÃO LÍQUIDO 500 mL (garrafa com o líquido), DISPENSER (parede 800 mL com visor, álcool em gel com pedal, de bancada),
 *     PANO DE CHÃO (dobrado, estendido, no rodo) e TAPETES (sala com franja, redondo, passadeira, capacho, banheiro, infantil).
 *   • Cozinha: POTES de vidro (hermético com travas, redondo com tampa de bambu) e de plástico (retangular, redondo de sorvete) — a tampa
 *     abre (E). Alimentos: POTE DE MARGARINA COM MARGARINA (250 g, 500 g, 1 kg — tampa abre, selo de alumínio meio puxado, marcas de faca).
 *   • Jardinagem: CORTADOR DE GRAMA de 4 rodas (a gasolina com cesto; elétrico) e FLUTUANTE (hover: colchão de ar, sem rodas) — E liga, a
 *     lâmina gira (o flutuante se ergue no colchão de ar).
 *   • MURO (rebocado, tijolo aparente, bloco, METADE PAREDE + METADE GRADE, concreto pré-moldado, com portão social), PORTÃO DE METAL
 *     (social de grade, duas folhas, chapa lambril) com DOBRADIÇAS, FERROLHO (trinco que desliza: fechado, a folha não abre) e fechadura
 *     com chave (js/objetos/portas-chaves.js), TELA DE PROTEÇÃO (alambrado galvanizado, tela plástica, grade soldada ortogonal,
 *     tela em diagonal, tela hexagonal) e PNEUS (175/70 R13 … 295/80 R22,5, moto e bicicleta, com ou sem aro).
 * Marcas fictícias. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2, L = window.Liquido;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2200 }); } catch (e) { /* ignora */ } };

  // ═════════════════════════════════════ ESCOLA ═════════════════════════════════════
  function mochila(P, c, s) {
    const { K } = c, cor = K.tecido(s.cor || 0x1d4ed8), esc = K.tecido(s.cor2 || 0x0f172a), metal = K.metal(0xb8bec4, 0.3), W = s.W, H = s.H, D = s.D;
    P.caixa(W, H, D * 0.75, 0, H / 2, -D * 0.12, cor, { r: 0.04, tinta: true });   /* corpo */
    P.caixa(W * 0.82, H * 0.45, D * 0.3, 0, H * 0.3, D * 0.34, cor, { r: 0.03, tinta: true });   /* bolso da frente */
    P.caixa(W * 0.55, H * 0.2, D * 0.08, 0, H * 0.62, D * 0.29, esc, { r: 0.02 });   /* bolso pequeno de cima */
    /* zíperes (fitas escuras) com os cursores metálicos */
    P.tubo([[-W / 2 + 0.02, 0.05, D * 0.26], [-W / 2 + 0.01, H - 0.05, D * 0.1], [0, H - 0.005, -D * 0.12], [W / 2 - 0.01, H - 0.05, D * 0.1], [W / 2 - 0.02, 0.05, D * 0.26]], 0.004, K.plastico(0x111111, 0.6), { curvo: true, seg: 6 });
    P.tubo([[-W * 0.4, H * 0.52, D * 0.47], [0, H * 0.53, D * 0.49], [W * 0.4, H * 0.52, D * 0.47]], 0.003, K.plastico(0x111111, 0.6), { curvo: true, seg: 6 });
    [[W * 0.15, H - 0.01, -D * 0.05], [W * 0.25, H * 0.53, D * 0.49]].forEach(([x, y, z]) => { P.caixa(0.012, 0.022, 0.004, x, y - 0.012, z, metal, { r: 0.002 }); P.caixa(0.008, 0.03, 0.002, x, y - 0.035, z + 0.002, K.plastico(0x111111, 0.5)); });
    P.toro(0.04, 0.008, 0, H + 0.01, -D * 0.15, esc, { arco: Math.PI, seg: 14 });   /* alça de mão */
    /* alças das costas (acolchoadas) + reguladores */
    [-1, 1].forEach((sx) => { P.tubo([[sx * W * 0.22, H - 0.04, -D * 0.5], [sx * W * 0.26, H * 0.6, -D * 0.62], [sx * W * 0.3, H * 0.25, -D * 0.6], [sx * W * 0.34, 0.03, -D * 0.5]], 0.018, esc, { curvo: true, seg: 8 }); P.caixa(0.03, 0.02, 0.008, sx * W * 0.33, 0.06, -D * 0.52, K.plastico(0x111111, 0.4)); });
    if (s.lateral) [-1, 1].forEach((sx) => P.cil(0.045, 0.04, H * 0.3, sx * (W / 2 + 0.005), H * 0.17, 0, K.plastico(0x111111, 0.85), { seg: 12, aberto: true }));   /* bolsos laterais de tela */
    P.plano(0.06, 0.02, 0, H * 0.2, D * 0.495, CC.rotulo(K, 'moch281', { fundo: '#e5e7eb', nome: 'NORTA', cor: '#111', tam: 0.55, nomeY: 0.5, w: 128, h: 40 }));
  }
  CC.reg('mochila', { rotulo: 'Mochila (escolar, notebook)', icone: '🎒', cat: 'papelaria', mao: true, nomeMao: 'a mochila', modelos: {
    escolar: { rotulo: 'Mochila escolar 30 L (bolsos, zíperes, alças acolchoadas)', w: 0.32, d: 0.2, h: 0.44, build: (P, c) => CC.escalado(P, c, 0.32, 0.44, 0.2, (Q) => mochila(Q, c, { W: 0.32, H: 0.42, D: 0.2, lateral: true })) },
    notebook: { rotulo: 'Mochila para notebook 15,6" (preta)', w: 0.31, d: 0.16, h: 0.46, build: (P, c) => CC.escalado(P, c, 0.31, 0.46, 0.16, (Q) => mochila(Q, c, { W: 0.31, H: 0.44, D: 0.16, cor: 0x1f2937, cor2: 0x111827 })) },
    infantil: { rotulo: 'Mochila infantil (rosa)', w: 0.26, d: 0.12, h: 0.32, build: (P, c) => CC.escalado(P, c, 0.26, 0.32, 0.12, (Q) => mochila(Q, c, { W: 0.26, H: 0.31, D: 0.12, cor: 0xec4899, cor2: 0x7c3aed })) },
  } });

  /* mapa-múndi procedural (equirretangular simplificado, sem imagem externa) */
  const CONT = [
    [[-168, 66], [-140, 70], [-95, 72], [-80, 63], [-60, 55], [-55, 48], [-70, 43], [-75, 35], [-81, 25], [-97, 26], [-105, 20], [-95, 15], [-83, 9], [-78, 8], [-90, 14], [-105, 22], [-117, 32], [-124, 41], [-124, 48], [-135, 58], [-165, 60]],   /* América do Norte */
    [[-78, 8], [-72, 12], [-60, 8], [-50, 0], [-35, -5], [-38, -13], [-48, -26], [-57, -37], [-65, -45], [-68, -55], [-73, -50], [-73, -38], [-71, -20], [-77, -10], [-80, -2]],   /* América do Sul */
    [[-10, 36], [-9, 43], [-2, 48], [5, 51], [8, 54], [12, 55], [20, 60], [25, 65], [20, 70], [30, 70], [45, 68], [60, 70], [80, 73], [110, 76], [140, 72], [170, 68], [180, 66], [160, 60], [140, 53], [135, 43], [122, 40], [120, 30], [110, 20], [105, 10], [100, 3], [95, 15], [90, 22], [80, 15], [77, 8], [72, 20], [67, 25], [57, 25], [50, 30], [48, 28], [56, 24], [52, 17], [43, 13], [35, 28], [32, 31], [28, 36], [26, 40], [20, 40], [15, 38], [12, 44], [8, 44], [3, 43], [-5, 36]],   /* Eurásia */
    [[-17, 21], [-16, 12], [-8, 5], [5, 5], [9, 3], [10, -3], [13, -12], [12, -18], [17, -29], [20, -35], [26, -34], [33, -27], [35, -20], [40, -15], [40, -5], [44, 2], [51, 11], [43, 12], [38, 18], [33, 30], [25, 32], [11, 33], [-1, 36], [-10, 32]],   /* África */
    [[113, -22], [114, -34], [123, -34], [131, -31], [138, -35], [146, -39], [150, -37], [153, -27], [146, -18], [142, -11], [136, -12], [131, -12], [122, -18]],   /* Austrália */
    [[-50, 60], [-42, 60], [-20, 70], [-22, 80], [-40, 83], [-60, 82], [-72, 78], [-55, 70]],   /* Groenlândia */
    [[-180, -70], [-120, -73], [-60, -65], [0, -70], [60, -67], [120, -66], [180, -70], [180, -90], [-180, -90]],   /* Antártida */
    [[46, -14], [50, -16], [48, -25], [44, -24], [43, -18]], [[130, 31], [134, 34], [141, 41], [141, 36], [138, 34]], [[-6, 50], [-3, 58], [1, 52]],   /* Madagascar, Japão, Grã-Bretanha */
  ];
  function texGlobo(K) {
    return K.textura('globo281', (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1e3a8a'); gr.addColorStop(0.5, '#2563eb'); gr.addColorStop(1, '#1e3a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const P = ([lo, la]) => [(lo + 180) / 360 * w, (90 - la) / 180 * h];
      CONT.forEach((pol, i) => { g.beginPath(); pol.forEach((p, k) => { const [x, y] = P(p); if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fillStyle = i === 6 || i === 5 ? '#f1f5f9' : ['#65a30d', '#4d7c0f', '#ca8a04', '#a16207', '#d97706', '#65a30d', '#f1f5f9', '#84cc16', '#16a34a', '#65a30d'][i]; g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2; g.stroke(); });
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; for (let lo = -180; lo <= 180; lo += 30) { const [x] = P([lo, 0]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let la = -60; la <= 60; la += 30) { const [, y] = P([0, la]); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = 'rgba(239,68,68,.6)'; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();   /* equador */
    }, 1024, 512, { roughness: 0.35 });
  }
  /* [282ª] f = escala do modelo (1 = escolar Ø 30 cm; o "globinho" usa 1/3 → Ø 10 cm). "O globo, ao parar, deve ficar congelado na
     rotação atual": a esfera é a parte giratória 'esfera' (opc.giro) — ao desligar, a rotação do momento é gravada em obj.giros282 e a
     reconstrução parte dela (ObjDet.capturarGiros / construir). */
  function globo(P, c, f) {
    f = f || 1; const { K } = c, R = 0.15 * f, cy = 0.27 * f, lig = !!(c.obj && c.obj.ligado), t = (pts) => pts.map(([a, b]) => [a * f, b * f]);
    P.torno(t([[0, 0], [0.1, 0], [0.11, 0.01], [0.09, 0.025], [0.03, 0.035], [0.02, 0.08], [0, 0.08]]), 0, 0, 0, K.madeira(0x5b3a1e), { seg: 32 });   /* base de madeira */
    P.cil(0.012 * f, 0.014 * f, 0.05 * f, 0, 0.1 * f, 0, K.metal(0xc8a24a, 0.3), { seg: 14 });
    P.sub(0, cy, 0, { rz: 0.409 }, (Q) => {   /* eixo inclinado 23,4° */
      Q.toro(R + 0.012 * f, Math.max(0.0015, 0.004 * f), 0, 0, 0, K.metal(0xc8a24a, 0.25), { arco: Math.PI, rz: -Math.PI / 2, seg: 48 });   /* meridiano (meia-volta do polo sul ao polo norte) */
      Q.cil(Math.max(0.0012, 0.003 * f), Math.max(0.0012, 0.003 * f), 2 * R + 0.04 * f, 0, 0, 0, K.metal(0xc8a24a, 0.25), { seg: 10 });
      Q.sub(0, 0, 0, { gira: lig ? { eixo: 'y', vel: 0.6 } : null, parte: 'ligar', giro: 'esfera' }, (G) => G.esfera(R, 0, 0, 0, texGlobo(K), { seg: 48, segV: 32 }));
    });
    P.tubo([[0, 0.12 * f, 0], [Math.sin(0.409) * (R + 0.012 * f) * 0.5, 0.118 * f, 0], [Math.sin(0.409) * (R + 0.012 * f), cy - Math.cos(0.409) * (R + 0.012 * f), 0]], Math.max(0.0015, 0.004 * f), K.metal(0xc8a24a, 0.25), { curvo: true, seg: 6 });   /* braço do pé até o polo sul */
  }
  CC.reg('globo-terrestre', { rotulo: 'Globo terrestre (eixo inclinado 23,4°)', icone: '🌍', cat: 'papelaria', mao: true, nomeMao: 'o globo', ligarSemParte: true, modelos: {
    escolar: { rotulo: 'Globo terrestre escolar Ø 30 cm (gira com E)', w: 0.34, d: 0.34, h: 0.47, build: (P, c) => globo(P, c, 1) },
    globinho: { rotulo: 'Globinho de mesa Ø 10 cm (gira com E)', info: '[282ª] Mesmo globo em escala 1/3 (base, meridiano e eixo inclinado 23,4°).', w: 0.115, d: 0.115, h: 0.157, build: (P, c) => globo(P, c, 1 / 3) } } });
  CC.ligavel('globo-terrestre', ['girar o globo', 'parar o globo']);

  /* mini planetário (planetário mecânico/orrery) — períodos orbitais reais (anos) e tamanhos relativos (escala comprimida) */
  const PLANETAS = [['Mercúrio', 0.241, 0.006, 0x9ca3af, 0.075], ['Vênus', 0.615, 0.009, 0xe8c48a, 0.1], ['Terra', 1, 0.0095, 0x2563eb, 0.13], ['Marte', 1.881, 0.007, 0xc2410c, 0.16], ['Júpiter', 11.86, 0.022, 0xd6a77a, 0.205], ['Saturno', 29.46, 0.018, 0xe5c07b, 0.265], ['Urano', 84.01, 0.013, 0x7dd3fc, 0.31], ['Netuno', 164.8, 0.013, 0x3b82f6, 0.345]];
  function planetario(P, c) {
    const { K } = c, o = c.obj || {}, lig = !!o.ligado, VT = 0.6;   /* Terra: 0,6 rad/s com velocidade 1× */
    P.torno([[0, 0], [0.16, 0], [0.165, 0.012], [0.15, 0.03], [0, 0.03]], 0, 0, 0, K.madeira(0x3f2a16), { seg: 40 });   /* base */
    P.caixa(0.05, 0.012, 0.004, 0, 0.022, 0.155, K.metal(0xc8a24a, 0.3)); P.plano(0.045, 0.009, 0, 0.022, 0.1575, CC.rotulo(K, 'orrery281', { fundo: '#c8a24a', nome: 'SISTEMA SOLAR', cor: '#3f2a16', tam: 0.5, nomeY: 0.5, w: 160, h: 32 }));
    P.cil(0.006, 0.008, 0.2, 0, 0.13, 0, K.metal(0xc8a24a, 0.3), { seg: 14 });   /* eixo central (engrenagens dentro da base) */
    P.esfera(0.035, 0, 0.26, 0, lig ? K.emissor(0xffc533, 1.4) : K.plastico(0xf59e0b, 0.4), { seg: 28, segV: 18 });   /* Sol (acende) */
    PLANETAS.forEach(([nome, per, r, cor, dist], i) => {
      const y = 0.06 + i * 0.022;
      P.sub(0, 0, 0, { gira: lig ? { eixo: 'y', vel: VT / per } : null, ry: i * 0.9, giro: 'planeta' + i }, (Q) => {   /* [282ª] giro: ao desligar, fica congelado onde estava */
        Q.cil(0.0025, 0.0025, 0.004, 0, y, 0, K.metal(0xc8a24a, 0.3), { seg: 10 }); Q.cil(0.0012, 0.0012, dist, dist / 2, y, 0, K.metal(0xc8a24a, 0.3), { rz: Math.PI / 2, seg: 6 });   /* braço */
        Q.cil(0.0012, 0.0012, 0.26 - y + 0.02, dist, (y + 0.28) / 2 - 0.01, 0, K.metal(0xc8a24a, 0.3), { seg: 6 });   /* haste até a altura da eclíptica */
        Q.esfera(r, dist, 0.26, 0, nome === 'Terra' ? texGlobo(K) : K.plastico(cor, nome === 'Júpiter' || nome === 'Saturno' ? 0.5 : 0.4), { seg: 20, segV: 14 });
        if (nome === 'Saturno') [0, Math.PI].forEach((v) => Q.add(new c.T.RingGeometry(r * 1.3, r * 2.2, 32), K.plastico(0xd6b98a, 0.5), dist, 0.26, 0, { rx: -Math.PI / 2 + 0.47 + v }));   /* anel visível por cima e por baixo */
        if (nome === 'Júpiter') for (let b = -2; b <= 2; b++) Q.toro(r * Math.cos(b * 0.3) * 1.002, 0.0008, dist, 0.26 + r * Math.sin(b * 0.3), 0, K.plastico(0xa16207, 0.6), { rx: Math.PI / 2, seg: 24, segT: 4 });
        if (nome === 'Terra') Q.sub(dist, 0.26, 0, { gira: lig ? { eixo: 'y', vel: VT * 13.4 } : null, giro: 'lua' }, (Lu) => { Lu.cil(0.0006, 0.0006, 0.022, 0.011, 0, 0, K.metal(0xc8a24a, 0.3), { rz: Math.PI / 2, seg: 5 }); Lu.esfera(0.0035, 0.022, 0, 0, K.plastico(0xd1d5db, 0.6), { seg: 12, segV: 8 }); });   /* Lua: 13,4 voltas por ano */
      });
    });
  }
  CC.reg('planetario', { rotulo: 'Mini planetário (sistema solar mecânico, 8 planetas)', icone: '🪐', cat: 'papelaria', ligarSemParte: true, modelos: {
    orrery: { rotulo: 'Mini planetário funcional — Sol + 8 planetas e a Lua (E liga o motor)', info: 'Velocidades relativas dos períodos orbitais reais: Mercúrio dá 4 voltas enquanto a Terra dá 1; Netuno leva 164,8 vezes mais.', w: 0.74, d: 0.74, h: 0.32, build: planetario } },
    painelExtra: (o) => '<div class="map-panel-section"><div class="map-panel-section-title">🪐 Planetário</div><label class="map-panel-field"><span>Velocidade do motor (×)</span><input type="number" id="pl-vel" min="0.1" max="50" step="0.1" value="' + (o.velocidade != null ? o.velocidade : 1) + '"></label><div style="font-size:11px;opacity:.75">1× = a Terra dá uma volta em ≈ 10 s. Períodos (anos): ' + PLANETAS.map((p) => p[0] + ' ' + String(p[1]).replace('.', ',')).join(' · ') + '</div></div>',
    wireExtra: (panel, obj, ctx, salvar) => { const v = panel.querySelector('#pl-vel'); if (v) v.addEventListener('change', () => salvar({ velocidade: Math.max(0.1, +v.value || 1) })); } });
  CC.ligavel('planetario', ['ligar o planetário', 'desligar o planetário']);

  // ═════════════════════════════════════ LIMPEZA ═════════════════════════════════════
  if (L && L.TIPOS && !L.TIPOS.sabao) { L.TIPOS.sabao = { rotulo: 'Sabão líquido', cor: 0x22c55e, op: 0.75 }; L.TIPOS.detergente = { rotulo: 'Detergente', cor: 0xfacc15, op: 0.7 }; L.TIPOS.alcool_gel = { rotulo: 'Álcool em gel', cor: 0xe0f2fe, op: 0.35 }; }
  function sabaoLiquido(P, c, s) {
    const { K } = c, perf = [[0.026, 0], [0.034, 0.004], [0.036, 0.02], [0.036, 0.14], [0.03, 0.16], [0.016, 0.175], [0.014, 0.19]];
    P.torno(CC.paredeFina(perf, 0.0015, 0.003), 0, 0, 0, K.vidro(s.frasco || 0xffffff, 0.45), { seg: 32 });
    P.cil(0.018, 0.018, 0.022, 0, 0.2, 0, K.plastico(s.tampa || 0x1d4ed8, 0.4), { seg: 24 }); P.caixa(0.012, 0.004, 0.01, 0, 0.212, 0.008, K.plastico(s.tampa || 0x1d4ed8, 0.4));   /* tampa flip-top */
    P.torno([[0.0362, 0.04], [0.0362, 0.12]], 0, 0, 0, CC.rotulo(K, 'sabao281' + s.marca, { fundo: s.fundo || '#1d4ed8', faixa: '#ffffff', faixaY: 0.66, faixaH: 0.12, nome: s.marca, cor: '#ffffff', sub: 'SABÃO LÍQUIDO · 500 mL', corSub: '#1d4ed8', subY: 0.72, tam: 0.18, nomeY: 0.36, w: 512, h: 256 }), { seg: 32 });
    L && L.desenhar(P, c, CC.perfilInterno(perf, 0.0015, 0.003), 0, 0, { liq: c.obj && c.obj.liquido ? null : { tipo: s.liq || 'sabao' } });
  }
  CC.reg('sabao-liquido', { rotulo: 'Sabão líquido 500 mL (garrafa)', icone: '🧴', cat: 'casa', mao: true, nomeMao: 'o sabão líquido', modelos: {
    roupas: { rotulo: 'Sabão líquido para roupas 500 mL (Limpex)', w: 0.075, d: 0.075, h: 0.215, build: (P, c) => sabaoLiquido(P, c, { marca: 'LIMPEX', fundo: '#1d4ed8', liq: 'sabao' }) },
    detergente: { rotulo: 'Detergente de louça 500 mL (Brilhax)', w: 0.075, d: 0.075, h: 0.215, build: (P, c) => sabaoLiquido(P, c, { marca: 'BRILHAX', fundo: '#ca8a04', tampa: 0xdc2626, liq: 'detergente' }) },
  } });
  L && L.registrar('sabao-liquido', { cap: 0.5, tipoPadrao: 'sabao', nivelPadrao: 0.85 });
  function dispenser(P, c, s) {
    const { K } = c;
    if (s.tipo === 'parede') {   /* 800 mL, visor do nível, botão de empurrar */
      P.caixa(0.115, 0.22, 0.1, 0, 0.11, 0, K.plastico(0xf8fafc, 0.35), { r: 0.012 }); P.caixa(0.03, 0.07, 0.003, 0, 0.12, 0.0505, K.vidro(0x22c55e, 0.55));
      P.sub(0, 0.035, 0.03, { movel: { chave: 'botao', tipo: 'gaveta', curso: [0, 0, -0.01], rotulos: ['apertar', 'soltar'] } }, (Q) => Q.caixa(0.08, 0.035, 0.03, 0, 0, 0.02, K.plastico(0x9ca3af, 0.4), { r: 0.006 }));
      P.cil(0.004, 0.003, 0.012, 0, -0.004, 0.03, K.plastico(0x334155, 0.4), { seg: 10 });
      P.plano(0.08, 0.03, 0, 0.19, 0.0505, CC.rotulo(K, 'disp281', { fundo: '#ffffff', nome: 'HIGIÊ', cor: '#0ea5e9', sub: 'sabonete líquido 800 mL', subY: 0.78, tam: 0.42, nomeY: 0.38, w: 256, h: 96 }));
      return;
    }
    if (s.tipo === 'pedal') {   /* totem de álcool em gel com pedal */
      P.caixa(0.32, 0.03, 0.32, 0, 0.015, 0, K.pintado(0x334155), { r: 0.01 }); P.cil(0.02, 0.02, 1.0, 0, 0.53, 0, K.metal(0xc0c4c8, 0.3), { seg: 16 });
      P.caixa(0.16, 0.16, 0.13, 0, 1.0, 0, K.pintado(0xf8fafc), { r: 0.01 }); P.cil(0.03, 0.03, 0.14, 0, 1.0, 0, K.vidro(0xe0f2fe, 0.4), { seg: 18 });
      P.sub(0, 0.04, 0.12, { movel: { chave: 'pedal', tipo: 'porta', eixo: 'x', angulo: 0.25, rotulos: ['pisar no pedal', 'soltar o pedal'] } }, (Q) => Q.caixa(0.12, 0.02, 0.1, 0, 0, 0.05, K.borracha(0x111111)));
      P.tubo([[0, 0.05, 0.13], [0, 0.6, 0.03], [0, 0.95, 0.03]], 0.004, K.metal(0x9ca3af, 0.3), { seg: 6 });
      return;
    }
    /* de bancada (frasco com bomba) */
    const perf = [[0.03, 0], [0.04, 0.006], [0.042, 0.03], [0.042, 0.13], [0.03, 0.15], [0.015, 0.16]];
    P.torno(CC.paredeFina(perf, 0.0015, 0.003), 0, 0, 0, K.vidro(0xffffff, 0.35), { seg: 32 });
    P.cil(0.016, 0.018, 0.016, 0, 0.165, 0, K.plastico(0xf8fafc, 0.4), { seg: 20 }); P.cil(0.005, 0.005, 0.03, 0, 0.185, 0, K.plastico(0xf8fafc, 0.4), { seg: 12 });
    P.sub(0, 0.205, 0, { movel: { chave: 'bomba', tipo: 'gaveta', curso: [0, -0.012, 0], rotulos: ['apertar a bomba', 'soltar'] } }, (Q) => { Q.caixa(0.02, 0.012, 0.018, 0, 0, 0, K.plastico(0xf8fafc, 0.4), { r: 0.004 }); Q.cil(0.003, 0.003, 0.03, 0, 0.002, 0.022, K.plastico(0xf8fafc, 0.4), { rx: Math.PI / 2 - 0.15, seg: 8 }); });
    L && L.desenhar(P, c, CC.perfilInterno(perf, 0.0015, 0.003), 0, 0, { liq: { tipo: 'alcool_gel', nivel: 0.6 } });
  }
  CC.reg('dispenser', { rotulo: 'Dispenser (parede, álcool em gel com pedal, de bancada)', icone: '🧴', cat: 'casa', modelos: {
    parede: { rotulo: 'Dispenser de parede 800 mL (sabonete, visor do nível, botão)', y0: 1.1, w: 0.115, d: 0.1, h: 0.22, build: (P, c) => dispenser(P, c, { tipo: 'parede' }) },
    pedal: { rotulo: 'Totem de álcool em gel com pedal (1,1 m)', w: 0.32, d: 0.32, h: 1.1, build: (P, c) => dispenser(P, c, { tipo: 'pedal' }) },
    bancada: { rotulo: 'Dispenser de bancada com bomba 500 mL', w: 0.085, d: 0.085, h: 0.22, build: (P, c) => dispenser(P, c, { tipo: 'bancada' }) },
  } });
  function texPano(K, cor) { return K.textura('pano281' + cor, (g, w, h) => { g.fillStyle = '#e7e5df'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) { g.fillStyle = ((x + y) / 6) % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.18)'; g.fillRect(x, y, 6, 6); } g.fillStyle = cor; g.fillRect(0, h * 0.08, w, h * 0.04); g.fillRect(0, h * 0.88, w, h * 0.04); for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(90,80,60,.06)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 256, 256, { roughness: 0.98 }); }
  function pano(P, c, s) {
    const { K, T } = c, mat = texPano(K, s.cor || '#2563eb');
    if (s.forma === 'dobrado') { for (let i = 0; i < 4; i++) P.caixa(0.24 - i * 0.002, 0.004, 0.16, 0, 0.002 + i * 0.004, 0, mat, { r: 0.002 }); return; }
    if (s.forma === 'rodo') {   /* pano sobre o rodo (cabo de madeira + base de borracha) */
      P.caixa(0.6, 0.03, 0.04, 0, 0.02, 0, K.plastico(0x1d4ed8, 0.5), { r: 0.005 }); P.caixa(0.6, 0.012, 0.006, 0, 0.004, 0.012, K.borracha(0x111111));
      P.cil(0.012, 0.012, 1.2, 0, 0.62, -0.05, K.madeira(0xc9a46b), { rx: -0.25, seg: 12 });
      const g = new T.PlaneGeometry(0.62, 0.3, 24, 10), pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, Math.sin(x * 9) * 0.006 - Math.abs(y) * 0.06 + 0.02); } g.computeVertexNormals();
      P.add(g, mat, 0, 0.034, 0, { rx: -Math.PI / 2 }); return;
    }
    const g = new T.PlaneGeometry(0.7, 0.5, 30, 20), pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, (Math.sin(x * 11 + y * 4) * 0.004 + Math.cos(y * 13) * 0.003) + 0.006); } g.computeVertexNormals();
    P.add(g, mat, 0, 0, 0, { rx: -Math.PI / 2 });
  }
  CC.reg('pano-chao', { rotulo: 'Pano de chão (alvejado, xadrez)', icone: '🧽', cat: 'casa', mao: true, nomeMao: 'o pano de chão', modelos: {
    estendido: { rotulo: 'Pano de chão alvejado 70 × 50 cm — estendido', w: 0.7, d: 0.5, h: 0.015, build: (P, c) => pano(P, c, {}) },
    dobrado: { rotulo: 'Pano de chão dobrado', w: 0.24, d: 0.16, h: 0.018, build: (P, c) => pano(P, c, { forma: 'dobrado' }) },
    rodo: { rotulo: 'Rodo de 60 cm com o pano de chão', w: 0.62, d: 0.4, h: 1.3, build: (P, c) => pano(P, c, { forma: 'rodo', cor: '#dc2626' }) },
  } });
  function texTapete(K, k, s) {
    return K.textura('tap281' + k, (g, w, h) => {
      g.fillStyle = s.fundo; g.fillRect(0, 0, w, h);
      if (s.borda) { g.strokeStyle = s.borda; g.lineWidth = w * 0.05; g.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9); g.lineWidth = w * 0.012; g.strokeRect(w * 0.12, h * 0.12, w * 0.76, h * 0.76); }
      if (s.losangos) { g.fillStyle = s.losangos; for (let i = 0; i < 3; i++) { const cx = w / 2, cy = h * (0.3 + i * 0.2), r = w * 0.14; g.beginPath(); g.moveTo(cx, cy - r * 0.6); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r * 0.6); g.lineTo(cx - r, cy); g.closePath(); g.fill(); } }
      if (s.listras) { for (let y = 0; y < h; y += h / 10) { g.fillStyle = s.listras[(y / (h / 10)) % s.listras.length | 0]; g.fillRect(0, y, w, h / 20); } }
      if (s.texto) { g.fillStyle = s.corTexto || '#3f2a16'; let fs = Math.round(h * 0.2); g.font = '900 ' + fs + 'px Arial'; while (g.measureText(s.texto).width > w * 0.86 && fs > 10) { fs--; g.font = '900 ' + fs + 'px Arial'; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.texto, w / 2, h / 2); }
      if (s.amarelinha) { const cores = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7']; for (let i = 0; i < 8; i++) { g.fillStyle = cores[i % 5]; g.fillRect(w * 0.3, h * (0.05 + i * 0.11), w * 0.4, h * 0.1); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(h * 0.06) + 'px Arial'; g.textAlign = 'center'; g.fillText(String(i + 1), w / 2, h * (0.1 + i * 0.11) + 4); } }
      for (let i = 0; i < w * h * 0.04; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.06)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 2); }   /* pelo */
    }, 512, 512, { roughness: 1 });
  }
  const TAPETES = {
    sala: { rot: 'Tapete de sala 2,00 × 1,40 m (com franja)', w: 2.0, d: 1.4, e: 0.012, fundo: '#7f1d1d', borda: '#d6b98a', losangos: '#1e3a8a', franja: true },
    redondo: { rot: 'Tapete redondo Ø 1,50 m', w: 1.5, d: 1.5, e: 0.012, fundo: '#334155', borda: '#cbd5e1', redondo: true },
    passadeira: { rot: 'Passadeira 0,60 × 2,00 m (corredor/cozinha)', w: 0.6, d: 2.0, e: 0.008, fundo: '#e7e5df', listras: ['#1e3a8a', '#e7e5df', '#dc2626'] },
    capacho: { rot: 'Capacho de entrada 60 × 40 cm "BEM-VINDO"', w: 0.6, d: 0.4, e: 0.015, fundo: '#b98a3e', texto: 'BEM-VINDO', corTexto: '#1c1206' },
    banheiro: { rot: 'Tapete de banheiro 50 × 70 cm (felpudo)', w: 0.5, d: 0.7, e: 0.018, fundo: '#e0f2fe', felpudo: true },
    infantil: { rot: 'Tapete infantil amarelinha 0,80 × 2,00 m', w: 0.8, d: 2.0, e: 0.01, fundo: '#fef3c7', amarelinha: true },
  };
  function tapete(P, c, k) {
    const { K } = c, s = TAPETES[k], W = c.W || s.w, D = c.D || s.d, mat = texTapete(K, k, s);
    if (s.redondo) { P.cil(W / 2, W / 2, s.e, 0, s.e / 2, 0, mat, { seg: 48 }); return; }
    P.caixa(W, s.e, D, 0, s.e / 2, 0, mat, { semArred: true });   /* caixa simples: a estampa ocupa o tapete inteiro */
    if (s.felpudo) { const tufo = K.tecido(0xbae6fd); for (let i = 0; i < 90; i++) { let a = Math.sin(i * 12.9898) * 43758.5453; a -= Math.floor(a); let b = Math.sin(i * 78.233) * 12345.678; b -= Math.floor(b); P.esfera(0.012, (a - 0.5) * W * 0.9, s.e, (b - 0.5) * D * 0.9, tufo, { seg: 6, segV: 4, sy: 0.4 }); } }
    if (s.franja) [-1, 1].forEach((sz) => { for (let x = -W / 2 + 0.02; x < W / 2; x += 0.03) P.caixa(0.004, 0.003, 0.06, x, 0.0015, sz * (D / 2 + 0.03), K.tecido(0xe7e5df)); });
  }
  CC.reg('tapete', { rotulo: 'Tapete (sala, redondo, passadeira, capacho, banheiro, infantil)', icone: '🟥', cat: 'casa', modelos: Object.fromEntries(Object.entries(TAPETES).map(([k, s]) => [k, { rotulo: s.rot, info: 'Redimensionável (largura × profundidade).', w: s.w, d: s.d, h: s.e, build: (P, c) => tapete(P, c, k) }])) });

  // ═════════════════════════════════════ COZINHA: POTES ═════════════════════════════════════
  function pote(P, c, s) {
    const { K } = c, vid = s.vidro ? K.vidro(0xe8f2f6, 0.3) : K.plastico(0xf8fafc, 0.3), tampa = K.plastico(s.tampa || 0x2563eb, 0.45);
    if (s.ret) {
      const W = s.W, D = s.D, H = s.H, e = s.vidro ? 0.004 : 0.0018;
      P.caixa(W, e, D, 0, e / 2, 0, vid, { r: 0.01 }); [[W, H, e, 0, D / 2 - e / 2], [W, H, e, 0, -D / 2 + e / 2]].forEach(([w, h, d, x, z]) => P.caixa(w, h, d, x, h / 2, z, vid)); [[e, H, D, W / 2 - e / 2], [e, H, D, -W / 2 + e / 2]].forEach(([w, h, d, x]) => P.caixa(w, h, d, x, h / 2, 0, vid));
      P.sub(0, H, 0, { movel: { chave: 'tampa', tipo: 'gaveta', curso: [0, 0.08, 0], rotulos: ['abrir o pote', 'fechar o pote'] } }, (Q) => {
        Q.caixa(W + 0.006, 0.012, D + 0.006, 0, 0.006, 0, tampa, { r: 0.012 }); Q.caixa(W - 0.01, 0.003, D - 0.01, 0, -0.0015, 0, K.borracha(0x9ca3af));   /* tampa + vedação de silicone */
        if (s.travas) [[0, D / 2 + 0.006, 0], [0, -D / 2 - 0.006, Math.PI], [W / 2 + 0.006, 0, -Math.PI / 2], [-W / 2 - 0.006, 0, Math.PI / 2]].forEach(([x, z, ry]) => Q.caixa(0.03, 0.022, 0.004, x, -0.004, z, tampa, { ry, r: 0.002 }));   /* 4 travas */
      });
      return;
    }
    const R = s.R, H = s.H, perf = [[R * 0.92, 0], [R, 0.006], [R, H]];
    P.torno(CC.paredeFina(perf, s.vidro ? 0.004 : 0.0018, s.vidro ? 0.006 : 0.002), 0, 0, 0, vid, { seg: 40 });
    P.sub(0, H, 0, { movel: { chave: 'tampa', tipo: 'gaveta', curso: [0, 0.08, 0], rotulos: ['abrir o pote', 'fechar o pote'] } }, (Q) => { if (s.bambu) { Q.cil(R + 0.003, R + 0.003, 0.016, 0, 0.004, 0, K.madeira(0xc9a46b), { seg: 40 }); Q.cil(R - 0.001, R - 0.001, 0.004, 0, -0.006, 0, K.borracha(0xe5e7eb), { seg: 40 }); } else { Q.cil(R + 0.004, R + 0.004, 0.012, 0, 0.004, 0, tampa, { seg: 40 }); Q.toro(R + 0.002, 0.003, 0, -0.002, 0, tampa, { rx: Math.PI / 2, seg: 40 }); } });
    if (s.rotulo) P.torno([[R + 0.0005, H * 0.25], [R + 0.0005, H * 0.75]], 0, 0, 0, CC.rotulo(K, 'pote281' + s.rotulo, { fundo: '#ffffff', nome: s.rotulo, cor: '#7c2d12', tam: 0.2, nomeY: 0.45, sub: '2 L', subY: 0.75, w: 512, h: 256 }), { seg: 40 });
  }
  const POTES = {
    vidro_hermetico: { rot: 'Pote de vidro hermético 640 mL (4 travas, vedação de silicone)', ret: true, vidro: true, W: 0.17, D: 0.12, H: 0.06, tampa: 0x1d4ed8, travas: true },
    vidro_bambu: { rot: 'Pote de vidro redondo 1 L com tampa de bambu', vidro: true, R: 0.05, H: 0.15, bambu: true },
    plastico_ret: { rot: 'Pote plástico retangular 1,2 L (tampa azul)', ret: true, W: 0.19, D: 0.13, H: 0.07, tampa: 0x0ea5e9 },
    plastico_redondo: { rot: 'Pote plástico redondo de sorvete 2 L (reaproveitado)', R: 0.075, H: 0.11, tampa: 0xdc2626, rotulo: 'GELATTO' },
  };
  CC.reg('pote', { rotulo: 'Pote (vidro, plástico) — com tampa', icone: '🫙', cat: 'cozinha', mao: true, nomeMao: 'o pote', modelos: Object.fromEntries(Object.entries(POTES).map(([k, s]) => [k, { rotulo: s.rot, info: 'E abre a tampa.', w: s.ret ? s.W + 0.01 : s.R * 2 + 0.008, d: s.ret ? s.D + 0.01 : s.R * 2 + 0.008, h: s.H + 0.015, build: (P, c) => pote(P, c, s) }])) });

  // ═════════════════════════════════════ ALIMENTOS: MARGARINA ═════════════════════════════════════
  function margarina(P, c, s) {
    const { K, T } = c, W = s.W, D = s.D, H = s.H, branco = K.plastico(0xfafaf9, 0.35);
    /* pote oval (seção de retângulo arredondado), levemente cônico */
    const forma = (w, d) => { const sh = new T.Shape(), r = Math.min(w, d) * 0.42, x = -w / 2, y = -d / 2; sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + d - r); sh.quadraticCurveTo(x + w, y + d, x + w - r, y + d); sh.lineTo(x + r, y + d); sh.quadraticCurveTo(x, y + d, x, y + d - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh; };
    P.extrudar(forma(W * 0.94, D * 0.94), 0.003, 0, 0.0015, 0, branco, { rx: -Math.PI / 2 });
    for (let i = 0; i < 6; i++) { const t = i / 5, sh = forma(W * (0.94 + 0.06 * t), D * (0.94 + 0.06 * t)), hole = forma(W * (0.94 + 0.06 * t) - 0.003, D * (0.94 + 0.06 * t) - 0.003); sh.holes.push(hole); P.extrudar(sh, H / 6, 0, H * (i + 0.5) / 6, 0, branco, { rx: -Math.PI / 2 }); }
    /* margarina: superfície com marcas de faca, até 85 % da altura */
    const hm = H * 0.82, mg = K.plastico(0xfacc15, 0.55); P.extrudar(forma(W * 0.97 - 0.004, D * 0.97 - 0.004), hm - 0.004, 0, 0.003 + (hm - 0.004) / 2, 0, mg, { rx: -Math.PI / 2 });
    for (let i = 0; i < 5; i++) P.cil(0.012 + i * 0.002, 0.004, 0.004, (i - 2) * W * 0.12, hm + 0.001, Math.sin(i * 2.1) * D * 0.18, K.plastico(0xeab308, 0.5), { seg: 12, sz: 0.5 });   /* raspadas de faca */
    /* selo de alumínio meio puxado */
    { const g = new T.PlaneGeometry(W * 0.6, D * 0.5, 8, 6), pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setZ(i, Math.max(0, x + W * 0.1) * 0.6); } g.computeVertexNormals(); P.add(g, K.metal(0xe5e7eb, 0.25), W * 0.15, hm + 0.004, 0, { rx: -Math.PI / 2, solta: true }); }
    P.sub(0, H, -D / 2, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.9, rotulos: ['abrir a margarina', 'fechar a margarina'] } }, ((R) => {
      R.extrudar(forma(W + 0.004, D + 0.004), 0.008, 0, 0.004, D / 2, K.plastico(0xfacc15, 0.4), { rx: -Math.PI / 2 });
      R.plano(W * 0.86, D * 0.82, 0, 0.0085, D / 2, CC.rotulo(K, 'marg281' + s.peso, { fundo: '#facc15', faixa: '#15803d', faixaY: 0.62, faixaH: 0.2, nome: 'CAMPO VERDE', cor: '#14532d', sub: 'MARGARINA COM SAL', corSub: '#ffffff', subY: 0.72, peso: s.peso, tam: 0.14, nomeY: 0.36, w: 512, h: 384 }), { rx: -Math.PI / 2 });
    }));
  }
  CC.reg('margarina', { rotulo: 'Pote de margarina com margarina (Campo Verde)', icone: '🧈', cat: 'alimentos', mao: true, nomeMao: 'a margarina', modelos: {
    m500: { rotulo: 'Margarina 500 g (pote com tampa)', info: 'E abre a tampa: margarina com as marcas da faca e o selo de alumínio meio puxado.', w: 0.13, d: 0.1, h: 0.075, build: (P, c) => margarina(P, c, { W: 0.13, D: 0.1, H: 0.062, peso: '500 g' }) },
    m250: { rotulo: 'Margarina 250 g', w: 0.1, d: 0.08, h: 0.065, build: (P, c) => margarina(P, c, { W: 0.1, D: 0.08, H: 0.052, peso: '250 g' }) },
    m1kg: { rotulo: 'Margarina 1 kg', w: 0.16, d: 0.13, h: 0.09, build: (P, c) => margarina(P, c, { W: 0.16, D: 0.13, H: 0.078, peso: '1 kg' }) },
  } });

  // ═════════════════════════════════════ JARDIM: CORTADORES DE GRAMA ═════════════════════════════════════
  function cortador(P0, c, s) { P0.sub(0, 0, s.tipo === 'flutuante' ? 0.28 : 0.25, {}, (P) => cortadorPecas(P, c, s)); }   /* deck na frente, guidão atrás: o conjunto fica centrado */
  function cortadorPecas(P, c, s) {
    const { K } = c, o = c.obj || {}, lig = !!o.ligado, corDeck = K.pintado(s.cor || 0x16a34a), preto = K.plastico(0x1b1b1b, 0.5);
    if (s.tipo === 'flutuante') {   /* hover: deck redondo, ventoinha cria o colchão de ar, sem rodas */
      const sobe = P.sub(0, 0, 0, { parte: 'ligar' }, (Q) => {
        Q.torno([[0, 0.12], [0.08, 0.12], [0.15, 0.1], [0.19, 0.05], [0.2, 0.02], [0.195, 0.015], [0.18, 0.04], [0.14, 0.085], [0.07, 0.105], [0, 0.105]], 0, 0, 0, K.plastico(0xf97316, 0.4), { seg: 40 });
        Q.cil(0.07, 0.08, 0.06, 0, 0.14, 0, K.plastico(0x1b1b1b, 0.45), { seg: 24 });   /* motor + ventoinha */
        Q.sub(0, 0.03, 0, { gira: lig ? { eixo: 'y', vel: 60 } : null }, (L2) => { L2.caixa(0.3, 0.003, 0.03, 0, 0, 0, K.metal(0xb8bec4, 0.3)); });
        Q.tubo([[-0.12, 0.13, -0.1], [-0.16, 0.5, -0.45], [-0.18, 0.95, -0.75]], 0.011, K.metal(0xc0c4c8, 0.3), { seg: 8 }); Q.tubo([[0.12, 0.13, -0.1], [0.16, 0.5, -0.45], [0.18, 0.95, -0.75]], 0.011, K.metal(0xc0c4c8, 0.3), { seg: 8 });
        Q.cil(0.014, 0.014, 0.4, 0, 0.95, -0.75, preto, { rz: Math.PI / 2, seg: 12 }); Q.caixa(0.06, 0.03, 0.04, 0.12, 0.96, -0.74, K.plastico(0xdc2626, 0.4));
      });
      if (sobe) sobe.userData.odSobe = { dy: 0.012, vel: 4, ativo: lig };   /* colchão de ar: ergue 12 mm ligado */
      return;
    }
    /* 4 rodas: deck de aço, motor a gasolina (ou elétrico), cesto atrás, regulagem de altura */
    P.torno([[0, 0.14], [0.2, 0.14], [0.25, 0.12], [0.27, 0.07], [0.265, 0.06], [0.25, 0.1], [0.2, 0.125], [0, 0.125]], 0, 0, 0.02, corDeck, { seg: 40 });
    P.caixa(0.56, 0.02, 0.06, 0, 0.07, -0.2, corDeck, { r: 0.006 });
    [[-0.24, 0.18], [0.24, 0.18], [-0.25, -0.2], [0.25, -0.2]].forEach(([x, z], i) => { const R = i < 2 ? 0.085 : 0.1; P.cil(R, R, 0.045, x + Math.sign(x) * 0.02, R, z, K.borracha(0x111111), { rz: Math.PI / 2, seg: 24 }); P.cil(R * 0.55, R * 0.55, 0.048, x + Math.sign(x) * 0.02, R, z, K.plastico(0xf8fafc, 0.4), { rz: Math.PI / 2, seg: 18 }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; P.caixa(0.048, 0.01, 0.006, x + Math.sign(x) * 0.02, R + Math.cos(a) * R, z + Math.sin(a) * R, K.borracha(0x1f1f1f), { rx: a }); } P.caixa(0.01, 0.04, 0.012, x * 0.92, R + 0.05, z, K.metal(0x9ca3af, 0.3)); });   /* rodas com cravos + alavancas de altura */
    if (s.tipo === 'gasolina') { P.caixa(0.18, 0.13, 0.16, 0, 0.21, 0.04, K.plastico(0x1b1b1b, 0.5), { r: 0.02 }); P.cil(0.05, 0.05, 0.04, 0.06, 0.29, 0.06, K.plastico(0xdc2626, 0.4), { seg: 18 }); P.cil(0.045, 0.045, 0.05, -0.06, 0.3, 0.02, K.plastico(0x111111, 0.4), { seg: 16 }); P.caixa(0.05, 0.03, 0.03, 0, 0.24, 0.13, K.metal(0x9ca3af, 0.3)); P.tubo([[0.08, 0.26, -0.03], [0.1, 0.5, -0.3], [0.12, 0.85, -0.55]], 0.003, K.plastico(0x111111, 0.5), { seg: 4 }); }
    else { P.cil(0.09, 0.1, 0.14, 0, 0.2, 0.02, K.plastico(0x16a34a, 0.4), { seg: 24 }); P.tubo([[0.1, 0.2, 0], [0.15, 0.55, -0.35], [0.18, 0.88, -0.6]], 0.006, K.plastico(0xf97316, 0.5), { curvo: true, seg: 6 }); }   /* motor elétrico + cabo laranja */
    P.sub(0, 0.075, 0.02, { gira: lig ? { eixo: 'y', vel: 70 } : null, parte: 'ligar' }, (Q) => { Q.caixa(0.46, 0.004, 0.05, 0, 0, 0, K.metal(0xb8bec4, 0.25)); [-1, 1].forEach((sx) => Q.caixa(0.06, 0.004, 0.05, sx * 0.21, 0.006, 0.006, K.metal(0xb8bec4, 0.25), { rx: 0.25 })); });   /* lâmina (gira ligado) */
    /* guidão + cesto de grama atrás */
    [-1, 1].forEach((sx) => P.tubo([[sx * 0.2, 0.14, -0.22], [sx * 0.22, 0.55, -0.5], [sx * 0.22, 0.95, -0.78]], 0.012, K.metal(0x2b2f35, 0.3), { seg: 8 }));
    P.cil(0.013, 0.013, 0.46, 0, 0.95, -0.78, preto, { rz: Math.PI / 2, seg: 12 }); P.caixa(0.36, 0.02, 0.02, 0, 0.93, -0.74, K.plastico(0xdc2626, 0.4), { r: 0.006 });   /* alavanca de segurança */
    P.caixa(0.4, 0.26, 0.32, 0, 0.27, -0.42, K.tecido(0x1f2937), { r: 0.04 }); P.caixa(0.36, 0.06, 0.04, 0, 0.36, -0.27, K.plastico(0x111111, 0.5), { r: 0.01 });   /* cesto */
  }
  CC.reg('cortador-grama', { rotulo: 'Cortador de grama (4 rodas, flutuante)', icone: '🌱', cat: 'jardim', ligarSemParte: true, modelos: {
    gasolina: { rotulo: 'Cortador de grama a gasolina 4 rodas (corte 46 cm, cesto 55 L)', info: 'E liga: a lâmina gira.', w: 0.56, d: 1.05, h: 1.0, build: (P, c) => cortador(P, c, { tipo: 'gasolina' }) },
    eletrico: { rotulo: 'Cortador de grama elétrico 4 rodas 1800 W (cabo laranja)', w: 0.56, d: 1.05, h: 1.0, build: (P, c) => cortador(P, c, { tipo: 'eletrico', cor: 0x2563eb }) },
    flutuante: { rotulo: 'Cortador de grama FLUTUANTE (hover, colchão de ar, Ø 40 cm)', info: 'Sem rodas: a ventoinha ergue o deck num colchão de ar e ele desliza em qualquer direção.', w: 0.42, d: 1.0, h: 1.0, build: (P, c) => cortador(P, c, { tipo: 'flutuante' }) },
  } });
  CC.ligavel('cortador-grama', ['ligar o cortador', 'desligar o cortador']);

  // ═════════════════════════════════════ MURO / PORTÃO DE METAL / TELA DE PROTEÇÃO ═════════════════════════════════════
  const grade = (K) => K.pintado(0x1f2937);
  function texReboco(K, cor) { return K.textura('reboco281' + cor, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 256, 256, { roughness: 0.95 }); }
  function texTijoloAp(K) { return K.textura('tijap281', (g, w, h) => { g.fillStyle = '#c9c1b2'; g.fillRect(0, 0, w, h); const bh = h / 8, bw = w / 2; for (let r = 0; r < 8; r++) for (let k = -1; k < 3; k++) { const x = k * bw + (r % 2 ? bw / 2 : 0); g.fillStyle = ['#a8532f', '#b5603a', '#9a4a2a', '#b86b45'][(r * 3 + k + 8) % 4]; g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4); } }, 256, 256, { roughness: 0.9 }); }
  function texBloco(K) { return K.textura('bloco281', (g, w, h) => { g.fillStyle = '#7a7d80'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const x = k * w / 2 + (r % 2 ? w / 4 : 0); g.fillStyle = '#9ca3a8'; g.fillRect(x + 3, r * h / 4 + 3, w / 2 - 6, h / 4 - 6); } for (let i = 0; i < 2000; i++) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } }, 256, 256, { roughness: 0.95 }); }
  function grades(Q, K, W, y0, H, z, passo, ponteira) { const m = grade(K); Q.caixa(W, 0.03, 0.03, 0, y0 + 0.015, z, m); Q.caixa(W, 0.03, 0.03, 0, y0 + H - 0.015, z, m); for (let x = -W / 2 + passo / 2; x < W / 2; x += passo) { Q.caixa(0.016, H, 0.016, x, y0 + H / 2, z, m); if (ponteira) Q.cil(0.012, 0.0005, 0.06, x, y0 + H + 0.03, z, m, { seg: 4 }); } }
  function muro(P, c, s) {
    const { K } = c, W = c.W || 3, H = c.H || 2, E = s.e || 0.15, nP = Math.max(2, Math.round(W / 3) + 1);
    const mat = s.tipo === 'tijolo' ? texTijoloAp(K) : s.tipo === 'bloco' ? texBloco(K) : s.tipo === 'premoldado' ? K.pintado(0xa3a3a3) : texReboco(K, s.cor || '#e7e0d1');
    const hParede = s.tipo === 'meio_grade' || s.tipo === 'gradil' ? (s.tipo === 'gradil' ? 0.6 : H / 2) : H;
    const vao = s.portao ? 1.0 : 0;
    const trecho = (x0, x1) => { const w = x1 - x0; if (w < 0.01) return; P.caixa(w, hParede, E, (x0 + x1) / 2, hParede / 2, 0, mat); P.caixa(w + 0.04, 0.04, E + 0.05, (x0 + x1) / 2, hParede + 0.02, 0, s.tipo === 'premoldado' ? K.pintado(0x8a8a8a) : K.plastico(0xd6d3d1, 0.8)); if (hParede < H) P.sub((x0 + x1) / 2, 0, 0, {}, (Q) => grades(Q, K, w, hParede + 0.04, H - hParede - 0.04, 0, 0.12, s.ponteira !== false)); };   /* grade centrada no trecho */
    if (vao) { trecho(-W / 2, -vao / 2 - 0.15); trecho(vao / 2 + 0.15, W / 2); } else trecho(-W / 2, W / 2);
    for (let i = 0; i < nP; i++) { const x = -W / 2 + i * W / (nP - 1); if (vao && Math.abs(x) < vao / 2 + 0.2) continue; P.caixa(0.25, H + 0.05, E + 0.08, x, (H + 0.05) / 2, 0, mat); P.caixa(0.3, 0.05, E + 0.12, x, H + 0.075, 0, K.plastico(0xd6d3d1, 0.8)); }   /* pilares com chapéu */
    if (vao) {   /* pilares do portão + portão social de grade */
      [-1, 1].forEach((sx) => P.caixa(0.3, H + 0.1, E + 0.1, sx * (vao / 2 + 0.15), (H + 0.1) / 2, 0, mat));
      portaoFolha(P, c, { x: -vao / 2, W: vao, H: Math.min(H, 2.1), z: 0, chave: 'portao', ang: -1.6 });
    }
  }
  /** folha de portão de grade com DOBRADIÇAS e FERROLHO (trinco) — gira no eixo do lado das dobradiças */
  function portaoFolha(P, c, f) {
    const { K } = c, m = grade(K);
    [0.15, f.H / 2, f.H - 0.15].forEach((y) => { P.cil(0.012, 0.012, 0.08, f.x, y, f.z, K.metal(0x52525b, 0.3), { seg: 10 }); P.caixa(0.05, 0.02, 0.006, f.x - 0.025, y, f.z - 0.015, m); });   /* 3 dobradiças (gonzo + chumbador) */
    P.sub(f.x, 0, f.z, { movel: { chave: f.chave, tipo: 'porta', eixo: 'y', angulo: f.ang, rotulos: ['abrir o portão', 'fechar o portão'] } }, (Q) => {
      Q.caixa(0.04, f.H, 0.04, 0.02, f.H / 2, 0, m); Q.caixa(0.04, f.H, 0.04, f.W - 0.02, f.H / 2, 0, m);   /* montantes */
      if (f.chapa) { Q.caixa(f.W - 0.04, f.H - 0.08, 0.012, f.W / 2, f.H / 2, 0, K.pintado(0x334155)); for (let y = 0.08; y < f.H - 0.08; y += 0.08) Q.caixa(f.W - 0.06, 0.012, 0.016, f.W / 2, y, 0.004, K.pintado(0x475569)); }   /* chapa lambril */
      else Q.sub(f.W / 2, 0, 0, {}, (R) => grades(R, K, f.W - 0.08, 0.04, f.H - 0.08, 0, 0.11, false));
      Q.caixa(0.09, 0.12, 0.05, f.W - 0.08, 1.05, 0.03, K.metal(0x6b7280, 0.35), { r: 0.006 }); Q.cil(0.012, 0.012, 0.03, f.W - 0.08, 1.05, 0.06, K.metal(0xd4af37, 0.25), { rx: Math.PI / 2, seg: 12 });   /* fechadura (caixa + cilindro do segredo) */
      Q.caixa(0.11, 0.015, 0.015, f.W - 0.06, 1.12, 0.06, K.metal(0x9ca3af, 0.3));   /* puxador */
    });
    /* ferrolho (trinco) no batente: desliza (E) e prende a folha */
    P.sub(f.x + f.W - 0.06, 1.25, f.z + 0.045, { movel: { chave: 'trinco', tipo: 'gaveta', curso: [0.07, 0, 0], rotulos: ['passar o ferrolho', 'abrir o ferrolho'] } }, (Q) => { Q.cil(0.007, 0.007, 0.12, 0, 0, 0, K.metal(0xa1a1aa, 0.3), { rz: Math.PI / 2, seg: 10 }); Q.cil(0.004, 0.004, 0.03, -0.03, 0.015, 0, K.metal(0xa1a1aa, 0.3), { seg: 8 }); });
    P.caixa(0.04, 0.03, 0.02, f.x + f.W + 0.04, 1.25, f.z + 0.045, K.metal(0x52525b, 0.35));   /* guia do ferrolho */
  }
  const MUROS = {
    rebocado: { rot: 'Muro rebocado e pintado (com pilares e pingadeira)', tipo: 'rebocado' },
    tijolo: { rot: 'Muro de tijolo aparente', tipo: 'tijolo' },
    bloco: { rot: 'Muro de bloco de concreto', tipo: 'bloco' },
    meio_grade: { rot: 'Muro METADE PAREDE (embaixo) + METADE GRADE (em cima)', tipo: 'meio_grade' },
    gradil: { rot: 'Mureta de 60 cm com gradil alto', tipo: 'gradil' },
    premoldado: { rot: 'Muro de placas de concreto pré-moldado', tipo: 'premoldado', e: 0.06 },
    com_portao: { rot: 'Muro com portão social de grade (vão 1,00 m)', tipo: 'meio_grade', portao: true },
  };
  CC.reg('muro', { rotulo: 'Muro (rebocado, tijolo, bloco, meia parede + grade, pré-moldado, com portão)', icone: '🧱', cat: 'rural', semEmpilhar: true, modelos: Object.fromEntries(Object.entries(MUROS).map(([k, s]) => [k, { rotulo: s.rot, info: 'Comprimento e altura redimensionáveis.', w: 3, d: (s.e || 0.15) + 0.12, h: 2.0, build: (P, c) => muro(P, c, s) }])) });
  /* o modelo "com_portao" tem "portao" no id: a tranca com chave (portas-chaves-281) reconhece o muro com portão por ele */
  const PORTOES = {
    social: { rot: 'Portão social de grade 1,00 × 2,10 m (dobradiças, ferrolho, fechadura)', W: 1.0, H: 2.1 },
    duas_folhas: { rot: 'Portão de duas folhas 3,00 × 2,00 m (grade)', W: 3.0, H: 2.0, duas: true },
    chapa: { rot: 'Portão de chapa lambril 1,00 × 2,10 m', W: 1.0, H: 2.1, chapa: true },
  };
  function portaoMetal(P, c, s) {
    const { K } = c, W = c.W || s.W, H = c.H || s.H;
    [-1, 1].forEach((sx) => P.caixa(0.08, H + 0.1, 0.08, sx * (W / 2 + 0.04), (H + 0.1) / 2, 0, K.pintado(0x111827)));   /* colunas (batentes) */
    if (s.duas) { portaoFolha(P, c, { x: -W / 2, W: W / 2, H, z: 0, chave: 'portao', ang: -1.5 }); P.sub(W / 2, 0, 0, { movel: { chave: 'portao2', tipo: 'porta', eixo: 'y', angulo: 1.5, rotulos: ['abrir a 2ª folha', 'fechar a 2ª folha'] } }, (Q) => Q.sub(-W / 2, 0, 0, {}, (R) => { R.caixa(0.04, H, 0.04, 0.02, H / 2, 0, grade(K)); R.caixa(0.04, H, 0.04, W / 2 - 0.02, H / 2, 0, grade(K)); R.sub(W / 4, 0, 0, {}, (S2) => grades(S2, K, W / 2 - 0.08, 0.04, H - 0.08, 0, 0.11, false)); })); P.caixa(0.012, 0.3, 0.012, W / 2 - 0.05, 0.15, 0.04, K.metal(0x9ca3af, 0.3)); return; }   /* fecho de chão da 2ª folha */
    portaoFolha(P, c, { x: -W / 2, W, H, z: 0, chave: 'portao', ang: -1.6, chapa: s.chapa });
  }
  CC.reg('portao-metal', { rotulo: 'Portão de metal (dobradiças, ferrolho, fechadura com chave)', icone: '🚪', cat: 'rural', semEmpilhar: true, modelos: Object.fromEntries(Object.entries(PORTOES).map(([k, s]) => [k, { rotulo: s.rot, info: 'E abre/fecha a folha; E no ferrolho passa/abre a trava; a fechadura usa a chave do portão (T, ou E com a chave na mão).', w: s.W + 0.16, d: 0.12, h: s.H + 0.1, build: (P, c) => portaoMetal(P, c, s) }])) });
  /* ferrolho passado = a folha não abre */
  (function ganchoFerrolho() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoFerrolho, 500); return; } if (I._fer281) return; I._fer281 = true;
    I.registrar({ id: 'ferrolho-281', prioridade: 33, alvo(mi) { const o = mi.obj; if (!o || (o.tipo !== 'portao-metal' && !(o.tipo === 'muro' && o.modelo === 'com_portao'))) return null; const mv = mi.movel && mi.movel.userData && mi.movel.userData.odMovel; if (!mv || mv.chave !== 'portao') return null; const passado = !!(o.abertos && o.abertos.trinco > 0.5); if (!passado) return null; return { rotulo: '🔩 ferrolho passado', executar: () => toast('🔩 O ferrolho está passado — abra o ferrolho (E nele) antes de abrir o portão.') }; } }); })();

  /* tela de proteção: textura com transparência (alphaTest) — barata e com o desenho real da malha */
  const TELAS = {
    alambrado: { rot: 'Alambrado de arame galvanizado (losango 5 cm, fio 2 mm)', cor: '#b8bec4', tipo: 'losango', passo: 0.05, fio: 2, metal: true },
    plastica: { rot: 'Tela plástica verde (losango 2,5 cm)', cor: '#15803d', tipo: 'losango', passo: 0.025, fio: 2.5 },
    soldada: { rot: 'Tela soldada — arames verticais e horizontais (5 × 15 cm)', cor: '#9ca3af', tipo: 'ortogonal', passoX: 0.05, passoY: 0.15, fio: 3, metal: true },
    diagonal: { rot: 'Tela em grade diagonal (arames a 45°, 10 cm)', cor: '#6b7280', tipo: 'diagonal', passo: 0.1, fio: 3, metal: true },
    hexagonal: { rot: 'Tela hexagonal galvanizada (galinheiro, 2,5 cm)', cor: '#cbd5e1', tipo: 'hexagonal', passo: 0.025, fio: 1.5, metal: true },
  };
  function texTela(c, k) {
    const s = TELAS[k], T = c.T, chave = 'tela281' + k; if (c.engine && c.engine._tela281 && c.engine._tela281[chave]) return c.engine._tela281[chave];
    const N = 256, cv = document.createElement('canvas'); cv.width = N; cv.height = N; const g = cv.getContext('2d'); g.clearRect(0, 0, N, N); g.strokeStyle = s.cor; g.lineWidth = s.fio * 5; g.lineCap = 'round';
    if (s.tipo === 'losango' || s.tipo === 'diagonal') { for (let i = -N; i <= N * 2; i += N / 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + N, N); g.stroke(); g.beginPath(); g.moveTo(i, N); g.lineTo(i + N, 0); g.stroke(); } if (s.tipo === 'losango') { g.lineWidth = s.fio * 0.6; g.strokeStyle = 'rgba(255,255,255,.35)'; for (let i = -N; i <= N * 2; i += N / 4) { g.beginPath(); g.moveTo(i + 2, 0); g.lineTo(i + N + 2, N); g.stroke(); } } }
    else if (s.tipo === 'ortogonal') { for (let x = 0; x <= N; x += N / 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, N); g.stroke(); } g.beginPath(); g.moveTo(0, N / 2); g.lineTo(N, N / 2); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(N, 0); g.stroke(); g.fillStyle = s.cor; for (let x = 0; x <= N; x += N / 3) [0, N / 2].forEach((y) => { g.beginPath(); g.arc(x, y, s.fio * 1.6, 0, TAU); g.fill(); }); }   /* pontos de solda */
    else { const r = N / 4; for (let row = -1; row < 5; row++) for (let col = -1; col < 5; col++) { const cx = col * r * 1.5, cy = row * r * Math.sqrt(3) + (col % 2 ? r * Math.sqrt(3) / 2 : 0); g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98); } g.stroke(); } }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    /* de longe o mipmap mistura fio e vão: com mistura (transparent) a tela vira um véu cinza como na vida real, em vez de sumir no alphaTest */
    const m = new T.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.02, depthWrite: false, side: T.DoubleSide, metalness: s.metal ? 0.15 : 0, roughness: s.metal ? 0.45 : 0.6 });   /* pouco metálico: sem mapa de ambiente o metal puro fica preto */ m.userData.odCompartilhado = true;
    if (c.engine) { c.engine._tela281 = c.engine._tela281 || {}; c.engine._tela281[chave] = m; } return m;
  }
  function tela(P, c, k) {
    const { K, T } = c, s = TELAS[k], W = c.W || 2.5, H = c.H || 1.8, mat = texTela(c, k), tile = s.tipo === 'ortogonal' ? [s.passoX * 3, s.passoY * 2] : [(s.passo || 0.05) * 4, (s.passo || 0.05) * 4 * (s.tipo === 'hexagonal' ? 1.15 : 1)];
    const geo = new T.PlaneGeometry(W, H - 0.05), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W / tile[0], uv.getY(i) * (H - 0.05) / tile[1]);
    P.add(geo, mat, 0, (H - 0.05) / 2 + 0.03, 0, { solta: true });
    const tubo = K.metal(0x9ca3af, 0.3), nP = Math.max(2, Math.round(W / 2.5) + 1);
    for (let i = 0; i < nP; i++) { const x = -W / 2 + i * W / (nP - 1); P.cil(0.024, 0.024, H + 0.4, x, (H + 0.4) / 2 - 0.4, 0.03, tubo, { seg: 14 }); P.cil(0.026, 0.026, 0.02, x, H + 0.01, 0.03, K.plastico(0x111111, 0.5), { seg: 14 }); }   /* postes Ø 48 mm (40 cm enterrados) com tampa */
    [0.03, H - 0.02].forEach((y) => P.tubo([[-W / 2, y, 0.005], [W / 2, y, 0.005]], 0.0018, tubo, { seg: 5 }));   /* arames de tensão */
    if (k === 'alambrado') P.cil(0.017, 0.017, W, 0, H - 0.01, 0.03, tubo, { rz: Math.PI / 2, seg: 10 });   /* travessa superior */
  }
  CC.reg('tela-protecao', { rotulo: 'Tela de proteção (galvanizada, plástica, soldada, diagonal, hexagonal)', icone: '🕸️', cat: 'rural', semEmpilhar: true, modelos: Object.fromEntries(Object.entries(TELAS).map(([k, s]) => [k, { rotulo: s.rot, info: 'Comprimento e altura redimensionáveis (postes a cada ≈ 2,5 m).', w: 2.5, d: 0.08, h: 1.8, build: (P, c) => tela(P, c, k) }])) });

  // ═════════════════════════════════════ PNEUS ═════════════════════════════════════
  const PNEUS = {
    p175_70_13: { rot: 'Pneu 175/70 R13 (carro popular)', L: 175, S: 70, aro: 13 },
    p185_65_15: { rot: 'Pneu 185/65 R15', L: 185, S: 65, aro: 15 },
    p205_55_16: { rot: 'Pneu 205/55 R16', L: 205, S: 55, aro: 16 },
    p225_45_17: { rot: 'Pneu 225/45 R17 (perfil baixo)', L: 225, S: 45, aro: 17 },
    p265_70_16: { rot: 'Pneu 265/70 R16 (caminhonete, cravos)', L: 265, S: 70, aro: 16, cravos: true },
    p295_80_225: { rot: 'Pneu 295/80 R22,5 (caminhão)', L: 295, S: 80, aro: 22.5 },
    moto_100_80_18: { rot: 'Pneu de moto 100/80-18', L: 100, S: 80, aro: 18, moto: true },
    bike_26: { rot: 'Pneu de bicicleta aro 26 × 1,95" (ETRTO 50-559)', L: 50, S: 100, aro: 22.0, bike: true },
  };
  /** textura do flanco: texto em arco (a RingGeometry usa UV planar: o centro da imagem é o eixo da roda) */
  function texFlanco(K, s, rIn) {
    const txt = 'RODOVIA  ·  ' + s.L + '/' + s.S + (s.moto ? '-' : ' R') + String(s.aro).replace('.', ',') + '  ·  TUBELESS  ·  ' + (s.L >= 265 ? '121/119 R' : '88 H') + '  ·  RODOVIA  ·  MADE IN BRASIL  ·';
    return K.textura('flanco281' + s.L + '_' + s.aro, (g, w, h) => { g.fillStyle = '#151515'; g.fillRect(0, 0, w, h); const cx = w / 2, cy = h / 2, rr = w / 2 * (rIn + (1 - rIn) * 0.55); g.fillStyle = '#4b4b4b'; g.font = '900 ' + Math.round(w * (1 - rIn) * 0.12) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = txt.length; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * TAU; g.save(); g.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); g.rotate(a + Math.PI / 2); g.fillText(txt[i], 0, 0); g.restore(); } g.strokeStyle = '#222'; g.lineWidth = 3; [0.25, 0.9].forEach((f) => { g.beginPath(); g.arc(cx, cy, w / 2 * (rIn + (1 - rIn) * f), 0, TAU); g.stroke(); }); }, 1024, 1024, { roughness: 0.9 });
  }
  const dimPneu = (s) => { const rAro = s.aro * 0.0254 / 2, h = s.L * s.S / 100 / 1000; return { rAro, h, R: rAro + h, L: s.L / 1000 }; };
  function pneu(P, c, s, comAro) {
    const { K } = c, d = dimPneu(s), bor = K.borracha(0x151515), bor2 = K.borracha(0x262626), R = d.R, L = d.L, rA = d.rAro, h = d.h;
    P.sub(0, R, 0, { rz: Math.PI / 2 }, (Q) => {   /* em pé: eixo do pneu na horizontal (x) */
      /* seção: talões no aro, flancos abaulados e a banda de rodagem */
      const prof = [[rA, -L * 0.42], [rA + h * 0.18, -L * 0.48], [rA + h * 0.55, -L * 0.5], [R - h * 0.12, -L * 0.48], [R, -L * 0.4], [R, L * 0.4], [R - h * 0.12, L * 0.48], [rA + h * 0.55, L * 0.5], [rA + h * 0.18, L * 0.48], [rA, L * 0.42]];
      Q.torno(prof, 0, 0, 0, bor, { seg: 64 });
      /* sulcos longitudinais + blocos transversais da banda */
      const nS = s.bike || s.moto ? 1 : 3; for (let i = 0; i < nS; i++) Q.toro(R - 0.002, 0.0035, 0, (i - (nS - 1) / 2) * L * 0.25, 0, K.borracha(0x080808), { rx: Math.PI / 2, seg: 64, segT: 4 });
      const nB = s.bike ? 60 : 48, esp = s.cravos ? 0.012 : 0.003; for (let i = 0; i < nB; i++) { const a = (i + 0.5) / nB * TAU; [-1, 1].forEach((sd) => Q.caixa(esp, L * 0.3, s.cravos ? 0.03 : 0.006, Math.cos(a + sd * 0.02) * (R + esp / 2 - 0.0015), sd * L * 0.24, Math.sin(a + sd * 0.02) * (R + esp / 2 - 0.0015), s.cravos ? bor2 : K.borracha(0x080808), { ry: -a - sd * 0.02 })); }   /* blocos/sulcos transversais (radial × axial × tangencial) */
      /* inscrição no flanco */
      if (!s.bike) Q.add(new c.T.RingGeometry(rA + h * 0.12, R - h * 0.15, 64), texFlanco(K, s, (rA + h * 0.12) / (R - h * 0.15)), 0, L * 0.5 + 0.001, 0, { rx: -Math.PI / 2 });   /* inscrição em volta do flanco */
      if (comAro) {
        const aco = s.bike ? K.metal(0xc0c4c8, 0.2) : K.metal(0x9ca3af, 0.25);
        Q.cil(rA, rA, L * 0.86, 0, 0, 0, aco, { seg: 48, aberto: true }); Q.cil(rA * 0.3, rA * 0.3, L * 0.5, 0, 0.0, 0, aco, { seg: 24 });   /* tala e cubo */
        if (s.bike) for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; Q.tubo([[0, (i % 2 ? 1 : -1) * 0.03, 0], [Math.cos(a) * rA, 0, Math.sin(a) * rA]], 0.0009, aco, { seg: 4 }); }
        else { Q.add(new c.T.RingGeometry(rA * 0.32, rA * 0.98, 48), aco, 0, L * 0.2, 0, { rx: -Math.PI / 2 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; Q.cil(0.006, 0.006, 0.02, Math.cos(a) * rA * 0.22, L * 0.25, Math.sin(a) * rA * 0.22, K.cromo(), { seg: 6 }); Q.caixa(rA * 0.55, 0.012, 0.04, Math.cos(a) * rA * 0.62, L * 0.21, Math.sin(a) * rA * 0.62, K.plastico(0x0b0b0b, 0.6), { ry: -a }); } }   /* disco com 5 furos de alívio e 5 parafusos */
      }
    });
  }
  CC.reg('pneu', { rotulo: 'Pneu (vários tamanhos e aros, com ou sem roda)', icone: '🛞', cat: 'ferramentas', mao: true, nomeMao: 'o pneu', modelos: Object.fromEntries([].concat(...Object.entries(PNEUS).map(([k, s]) => { const d = dimPneu(s); return [[k, { rotulo: s.rot + ' — Ø ' + Math.round(d.R * 2000) + ' mm', w: d.L, d: d.R * 2, h: d.R * 2, build: (P, c) => pneu(P, c, s, false) }], [k + '_roda', { rotulo: s.rot + ' montado na roda (aro ' + String(s.aro).replace('.', ',') + '")', w: d.L, d: d.R * 2, h: d.R * 2, build: (P, c) => pneu(P, c, s, true) }]]; }))) });

  window.CasaObjetos281 = { mochila, globo, planetario, sabaoLiquido, dispenser, pano, tapete, pote, margarina, cortador, muro, portaoFolha, tela, pneu, PNEUS, PLANETAS };
})();
