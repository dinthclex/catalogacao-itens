/* =====================================================================================================================
 * js/objetos/od-objetos-casa-midia-urbano.js — [314ª rodada, 31/10/2026] OBJETOS NOVOS: CASA, ESCRITÓRIO, MÍDIA, MERCEARIA E RUA.
 *
 * Pedido verbatim: "para todos os novos objetos faça pesquisa sobre modelos, tipos, formatos, medidas, documentação e outras referências em
 * sites especializados. Novos objetos: cesto de roupa; adaptadores de conector elétrico (padrão novo para padrão velho e vice versa e outros
 * adaptadores); adaptadores/conversores de vídeo (HDMI para VGA e vice versa DVI para VGA e vice versa e outros adaptadores de uma conexão para
 * outra e vice versa disponíveis no mercado); [...] cadeado; garrafa de água; filtro de água (de barro, metade de barro e metade de plástico e
 * outros modelos); [...] caneta escolar/escritório com tubo transparente (como as canetas da marca Bic. As canetas devem poder colocar/tirar a
 * tampa e escrever de verdade); fita adesiva transparente; fita crepe; [...] CD/DVD/Bluray, fita cassete (pequena (Cassete) e grande (fita
 * VHS)); aparelho cassete; verduras, legumes, frutas e outra comidas (cebola, alho, cenoura, batata, aipim, couve-verde, açúcar 1kg, farinha
 * 1kg, fermento (pote 100g e sachê), lata de milho, lata de ervilha, azeitonas, macarrão); caixa de cabo de rede (conforme se tem disponível no
 * mercado); tampa de bueiro; gradil de proteção para pedestres (defensa metálica); [...] fruteira (de metal e de plástico); escorredor de louça."
 *
 * TIPOS NOVOS (medidas de mercado — fontes em assets/pesquisas/objetos-casa-midia-urbano-cinematografo-veiculos.md):
 *   adaptador-tomada  · adaptador-video · cadeado · garrafa-agua · filtro-agua · fita-adesiva · midia-disco (CD/DVD/Blu-ray) · fita-cassete
 *   (cassete compacta e VHS) · aparelho-cassete · legume (cebola, alho, cenoura, batata, aipim, couve) · mercearia (açúcar 1 kg, farinha 1 kg,
 *   fermento pote 100 g e sachê 10 g, latas de milho e ervilha, azeitonas, macarrão) · caixa-cabo-rede · tampa-bueiro · gradil-pedestre ·
 *   fruteira · escorredor-louca.  MODELOS NOVOS: cesto-roupas (dobrável de tecido, retangular com alças); caneta (tubo transparente).
 * FUNCIONAL: cadeado abre/fecha (E na haste); filtro de água com torneirinha; fitas e discos vão para a mão; aparelho cassete liga/toca;
 *   CANETA: E na tampa (no cenário) ou R com ela na mão tira/põe a tampa; com a caneta destampada na mão, mirando uma folha de papel ou um
 *   mural, "✍️ Escrever" abre a folha para escrever com o mouse/dedo na cor da tinta — o desenho vira o conteúdo do objeto (textura).
 *   Tampada, ela não escreve.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  /** pseudoaleatório determinístico (a malha sai igual a cada montagem) */
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + (k || 0) * 311.7) * 43758.5453; return x - Math.floor(x); };
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };

  /* ═════════ ajudantes de forma ═════════ */
  /** perfil de torno a partir de [[r, y], …] */
  const torno = (P, pts, x, y, z, mat, opc) => P.torno(pts, x, y, z, mat, Object.assign({ seg: 28 }, opc || {}));
  /** etiqueta (textura de canvas) com texto */
  function etiqueta(K, chave, fundo, linhas, w, h) {
    return K.textura('etq314_' + chave, (g, W, H) => {
      g.fillStyle = fundo; g.fillRect(0, 0, W, H);
      linhas.forEach(([txt, cor, tam, y, fonte]) => { g.fillStyle = cor; g.font = (fonte || 'bold') + ' ' + Math.round(tam * H) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(txt, W / 2, y * H); });
    }, w || 256, h || 128);
  }

  /* ═════════ 1. ADAPTADORES DE TOMADA ═════════ */
  /** pino redondo (NBR 14136: Ø 4 mm para 10 A, Ø 4,8 mm para 20 A; 19 mm de comprimento) ou chato (padrão antigo NEMA 1-15: 6,3 × 1,5 mm) */
  function pinos(P, K, tipo, y, z, sentido) {
    const lat = K.metal(0xd6c48a, 0.25), s = sentido || -1;
    if (tipo === 'redondo2' || tipo === 'redondo3') {
      [-0.0095, 0.0095].forEach((x) => P.cil(0.002, 0.002, 0.019, x, y, z + s * 0.0095, lat, { rx: Math.PI / 2, seg: 12 }));
      if (tipo === 'redondo3') P.cil(0.002, 0.002, 0.019, 0, y - 0.004, z + s * 0.0095, lat, { rx: Math.PI / 2, seg: 12 });
    } else if (tipo === 'chato') [-0.0064, 0.0064].forEach((x) => P.caixa(0.0015, 0.0063, 0.016, x, y, z + s * 0.008, lat, { semArred: true }));
    else if (tipo === 'universal') { [-0.0095, 0.0095].forEach((x) => { P.cil(0.002, 0.002, 0.019, x, y, z + s * 0.0095, lat, { rx: Math.PI / 2, seg: 10 }); P.caixa(0.0015, 0.006, 0.006, x, y, z + s * 0.004, lat); }); }
  }
  /** furos da tomada na face: NBR (rebaixo sextavado com 2 ou 3 furos) ou universal (furo em "+") */
  function furos(P, K, tipo, y, z) {
    const preto = K.plastico(0x0a0a0a, 0.8);
    if (tipo === 'nbr2' || tipo === 'nbr3') {
      P.cil(0.0175, 0.0175, 0.003, 0, y, z - 0.0012, K.plastico(0xd8d8d2, 0.5), { rx: Math.PI / 2, seg: 6 });   /* rebaixo sextavado */
      [-0.0095, 0.0095].forEach((x) => P.cil(0.0024, 0.0024, 0.002, x, y, z + 0.0003, preto, { rx: Math.PI / 2, seg: 10 }));
      if (tipo === 'nbr3') P.cil(0.0024, 0.0024, 0.002, 0, y - 0.0045, z + 0.0003, preto, { rx: Math.PI / 2, seg: 10 });
    } else { [-0.0095, 0.0095].forEach((x) => { P.caixa(0.0016, 0.007, 0.002, x, y, z + 0.0003, preto, { semArred: true }); P.cil(0.0024, 0.0024, 0.002, x, y, z + 0.0004, preto, { rx: Math.PI / 2, seg: 10 }); }); }
  }
  function adaptadorTomada(P, c, s) {
    const { K } = c, corpo = K.plastico(s.cor || 0xf2f2ee, 0.45), W = s.W || 0.04, H = s.H || 0.045, D = s.D || 0.03;
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: 0.006 });
    pinos(P, K, s.pino, H / 2, -D / 2, -1);
    (s.saidas || [[0, H / 2]]).forEach(([x, y, face]) => { if (face === 'cima') { P.sub(x, H + 0.0005, 0, { rx: -Math.PI / 2 }, (Q) => furos(Q, K, s.furo, 0, 0)); } else if (face === 'lado') { P.sub(W / 2 + 0.0005, y, 0, { ry: Math.PI / 2 }, (Q) => furos(Q, K, s.furo, 0, 0)); P.sub(-W / 2 - 0.0005, y, 0, { ry: -Math.PI / 2 }, (Q) => furos(Q, K, s.furo, 0, 0)); } else P.sub(x, y, D / 2, {}, (Q) => furos(Q, K, s.furo, 0, 0)); });
    if (s.selo) P.caixa(0.012, 0.006, 0.0005, 0, H * 0.18, D / 2 + 0.0003, K.textura('inmetro314', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4ed8'; g.font = 'bold ' + Math.round(h * 0.55) + 'px sans-serif'; g.fillText('INMETRO', 4, h * 0.7); }, 128, 64), { semArred: true });
  }
  CC.reg('adaptador-tomada', { rotulo: 'Adaptador de tomada (padrão novo ↔ antigo, T, universal, 20 A → 10 A)', icone: '🔌', cat: 'eletrica', mao: true, nomeMao: 'o adaptador', modelos: {
    novo_antigo: { rotulo: 'Padrão novo (NBR 14136, 2P+T) → tomada antiga/universal — plugue 3 pinos redondos 4 mm, saída universal', info: 'Liga um aparelho de plugue chato/antigo numa tomada do padrão brasileiro (NBR 14136).', w: 0.04, d: 0.05, h: 0.045, build: (P, c) => adaptadorTomada(P, c, { pino: 'redondo3', furo: 'univ', selo: true }) },
    antigo_novo: { rotulo: 'Padrão antigo (pinos chatos) → tomada nova NBR 14136 (2 furos + terra)', info: 'Liga um plugue novo (pinos redondos) numa tomada antiga de pinos chatos — o terra fica sem ligação.', w: 0.04, d: 0.046, h: 0.045, build: (P, c) => adaptadorTomada(P, c, { pino: 'chato', furo: 'nbr3', selo: true }) },
    t_benjamim: { rotulo: 'Adaptador "T" (benjamim) NBR 10 A — 3 saídas', info: 'Uma entrada, três saídas (frente e laterais). Limite de 10 A no total.', w: 0.05, d: 0.05, h: 0.05, build: (P, c) => adaptadorTomada(P, c, { W: 0.05, H: 0.05, D: 0.035, pino: 'redondo2', furo: 'nbr2', saidas: [[0, 0.025], [0, 0.025, 'lado']], selo: true }) },
    vinte_dez: { rotulo: 'Adaptador 20 A → 10 A (pinos de 4,8 mm, saída 4 mm)', info: 'Aparelho de 10 A numa tomada de 20 A. O contrário (20 A em tomada de 10 A) não é seguro.', w: 0.04, d: 0.045, h: 0.045, build: (P, c) => adaptadorTomada(P, c, { pino: 'redondo2', furo: 'nbr2', cor: 0xe74c3c }) },
    universal_viagem: { rotulo: 'Adaptador universal de viagem (EUA/Europa/Reino Unido/Austrália → NBR)', w: 0.055, d: 0.065, h: 0.05, build: (P, c) => adaptadorTomada(P, c, { W: 0.055, H: 0.05, D: 0.045, pino: 'universal', furo: 'univ', cor: 0x1f2937 }) },
  } });

  /* ═════════ 2. ADAPTADORES / CONVERSORES DE VÍDEO ═════════ */
  /** conector visto de frente (macho, apontando para −z) — medidas das cascas: HDMI tipo A 14 × 4,55 mm; DisplayPort 16,1 × 4,8; mini DP 7,5 × 4,6;
   *  USB-C 8,25 × 2,4; VGA (DE-15) e DVI ~31/39 × 10 mm de casca; RCA Ø 8 mm */
  function conector(P, K, tipo, z, femea) {
    const casca = K.metal(0xc8ccd1, 0.25), plast = K.plastico(0x111111, 0.6), s = femea ? 1 : -1;
    const caixa = (w, h, d) => P.caixa(w, h, d, 0, 0, z + s * d / 2, casca, { r: Math.min(w, h) * 0.2 });
    if (tipo === 'hdmi') { caixa(0.014, 0.0046, 0.009); P.caixa(0.0105, 0.0016, 0.007, 0, 0.0004, z + s * 0.004, plast); }
    else if (tipo === 'dp') { caixa(0.0161, 0.0048, 0.009); P.caixa(0.012, 0.0016, 0.007, 0, 0.0004, z + s * 0.004, plast); }
    else if (tipo === 'minidp') { caixa(0.0075, 0.0046, 0.0065); }
    else if (tipo === 'usbc') { caixa(0.0083, 0.0025, 0.0066); }
    else if (tipo === 'vga' || tipo === 'dvi') {
      const w = tipo === 'vga' ? 0.031 : 0.039, sh = new (P.T.Shape)(); const hw = w * 0.42, hb = w * 0.36, hh = 0.0055;
      sh.moveTo(-hw, hh); sh.lineTo(hw, hh); sh.lineTo(hb, -hh); sh.lineTo(-hb, -hh); sh.closePath();
      P.extrudar(sh, 0.006, 0, 0, z + (femea ? 0 : -0.006), casca, {});
      P.caixa(w, 0.0125, 0.0012, 0, 0, z, casca, { semArred: true });   /* flange */
      [-1, 1].forEach((k) => P.cil(0.0022, 0.0022, 0.01, k * (w / 2 - 0.0035), 0, z + s * 0.005, K.metal(0xa8adb3, 0.3), { rx: Math.PI / 2, seg: 10 }));   /* parafusos */
      if (!femea) P.caixa(w * 0.6, 0.007, 0.004, 0, 0, z - 0.003, plast);
    } else if (tipo === 'rca') { ['#facc15', '#f8fafc', '#dc2626'].forEach((c, i) => P.cil(0.004, 0.004, 0.012, (i - 1) * 0.011, 0, z + s * 0.006, K.plastico(parseInt(c.slice(1), 16), 0.4), { rx: Math.PI / 2, seg: 14 })); }
    else if (tipo === 'p2') P.cil(0.0018, 0.0018, 0.014, 0, 0, z + s * 0.007, K.metal(0xd6d9dd, 0.2), { rx: Math.PI / 2, seg: 10 });
  }
  function adaptadorVideo(P, c, s) {
    const { K } = c, corpo = K.plastico(s.cor || 0x1c1c1e, 0.5), L = s.L || 0.06, W = s.W || 0.035, H = s.H || 0.012;
    P.T = c.T; P.caixa(L, H, W, 0, H / 2 + 0.001, 0, corpo, { r: 0.004, ry: Math.PI / 2 });
    P.sub(0, H / 2 + 0.001, -L / 2, {}, (Q) => { Q.T = c.T; conector(Q, K, s.de, 0, false); });
    P.sub(0, H / 2 + 0.001, L / 2 + 0.0004, { ry: Math.PI }, (Q) => { Q.T = c.T; conector(Q, K, s.para, 0, true); });   /* [378ª] a boca da tomada ficava no plano da caixa e brigava com ela: agora sai 0,4 mm */
    if (s.cabo) P.tubo([[0.012, H / 2, -L * 0.1], [0.03, 0.003, -L * 0.2], [0.08, 0.003, -L * 0.25]], 0.0018, K.plastico(0x111111, 0.6), { cabo: 1, curvo: true });   /* cabo USB de alimentação */
    if (s.p2) P.sub(W / 2 + 0.001, H / 2 + 0.001, L * 0.25, { ry: -Math.PI / 2 }, (Q) => { Q.T = c.T; conector(Q, K, 'p2', 0, true); });
    if (s.led) P.cil(0.0012, 0.0012, 0.0006, -W * 0.25, H + 0.0012, L * 0.25, K.emissor(0x22c55e), { seg: 8 });
    P.caixa(L * 0.5, 0.0004, W * 0.6, 0, H + 0.0012, 0, etiqueta(K, s.de + s.para, '#1c1c1e', [[(s.rotDe || s.de.toUpperCase()) + ' → ' + (s.rotPara || s.para.toUpperCase()), '#e5e7eb', 0.36, 0.62]], 256, 96), { semArred: true, ry: Math.PI / 2 });
  }
  const AV = (de, para, rot, extra) => Object.assign({ rotulo: rot, w: 0.075, d: 0.04, h: 0.016, build: (P, c) => adaptadorVideo(P, c, Object.assign({ de, para }, extra || {})) }, extra && extra.dim || {});
  CC.reg('adaptador-video', { rotulo: 'Adaptador/conversor de vídeo (HDMI, VGA, DVI, DisplayPort, USB-C, RCA)', icone: '🔁', cat: 'eletronica', mao: true, nomeMao: 'o adaptador', modelos: {
    hdmi_vga: AV('hdmi', 'vga', 'Conversor HDMI (macho) → VGA (fêmea) com áudio P2 e alimentação USB — ativo (digital → analógico)', { p2: true, cabo: true, led: true }),
    vga_hdmi: AV('vga', 'hdmi', 'Conversor VGA (macho) → HDMI (fêmea) com áudio P2 e USB — ativo (analógico → digital)', { p2: true, cabo: true, led: true }),
    dvi_vga: AV('dvi', 'vga', 'Adaptador DVI-I (macho, 24+5) → VGA (fêmea) — passivo (usa os pinos analógicos do DVI-I)', { rotDe: 'DVI-I', L: 0.045 }),
    vga_dvi: AV('vga', 'dvi', 'Adaptador VGA (macho) → DVI-I (fêmea) — passivo, só com entrada DVI-I/DVI-A', { rotPara: 'DVI-I', L: 0.045 }),
    hdmi_dvi: AV('hdmi', 'dvi', 'Adaptador HDMI (macho) → DVI-D (fêmea) — passivo (mesmo sinal TMDS, sem áudio)', { rotPara: 'DVI-D', L: 0.04 }),
    dvi_hdmi: AV('dvi', 'hdmi', 'Adaptador DVI-D (macho) → HDMI (fêmea) — passivo', { rotDe: 'DVI-D', L: 0.04 }),
    dp_hdmi: AV('dp', 'hdmi', 'Adaptador DisplayPort (macho) → HDMI (fêmea) — DP++ passivo', {}),
    minidp_vga: AV('minidp', 'vga', 'Adaptador Mini DisplayPort → VGA — ativo', {}),
    usbc_hdmi: AV('usbc', 'hdmi', 'Adaptador USB-C (DP Alt Mode) → HDMI 4K', { L: 0.05 }),
    hdmi_rca: AV('hdmi', 'rca', 'Conversor HDMI → AV (RCA amarelo/branco/vermelho, NTSC/PAL) — ativo', { cabo: true, led: true }),
    rca_hdmi: AV('rca', 'hdmi', 'Conversor AV (RCA) → HDMI 720p/1080p — ativo', { cabo: true, led: true }),
  } });

  /* ═════════ 3. CADEADO (E na haste abre/fecha) ═════════ */
  function cadeado(P, c, s) {
    const { K } = c, corpo = s.cor ? K.plastico(s.cor, 0.4) : K.metal(0xc9a24a, 0.3), aco = K.cromo ? K.cromo(0xd4d8dc) : K.metal(0xd4d8dc, 0.15), W = s.W, H = s.H, D = s.D;
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: Math.min(0.004, W * 0.08) });
    P.cil(0.0028, 0.0028, 0.002, W * 0.12, H * 0.25, D / 2 + 0.0008, K.metal(0x8a6a2a, 0.4), { rx: Math.PI / 2, seg: 14 });   /* miolo do cilindro */
    P.caixa(0.0012, 0.004, 0.001, W * 0.12, H * 0.25, D / 2 + 0.0017, K.plastico(0x111111, 0.8), { semArred: true });   /* fenda da chave */
    if (s.segredo) for (let i = 0; i < 4; i++) P.cil(0.0045, 0.0045, 0.006, -W * 0.3 + i * W * 0.2, H * 0.32, D / 2 + 0.002, K.plastico(0x2a2a2a, 0.5), { rz: Math.PI / 2, seg: 10 });
    const r = W * 0.32, ha = s.haste || H * 0.45, ra = Math.max(0.0022, W * 0.06);
    P.sub(0, H, 0, { movel: { chave: 'haste', curso: [0, Math.min(0.012, ha * 0.4), 0], rotulos: ['abrir o cadeado', 'fechar o cadeado'] } }, (Q) => {
      Q.toro(r, ra, 0, ha, 0, aco, { arco: Math.PI, segT: 10, seg: 18 });   /* arco */
      Q.cil(ra, ra, ha, -r, ha / 2, 0, aco, { seg: 12 }); Q.cil(ra, ra, ha + 0.006, r, ha / 2 - 0.003, 0, aco, { seg: 12 });
    });
  }
  CC.reg('cadeado', { rotulo: 'Cadeado (latão, aço, de segredo, haste longa)', icone: '🔒', cat: 'ferramentas', mao: true, nomeMao: 'o cadeado', modelos: {
    latao_20: { rotulo: 'Cadeado de latão 20 mm (haste Ø 3,5 mm)', w: 0.02, d: 0.011, h: 0.034, build: (P, c) => cadeado(P, c, { W: 0.02, H: 0.018, D: 0.011, haste: 0.014 }) },
    latao_30: { rotulo: 'Cadeado de latão 30 mm (haste Ø 5 mm)', w: 0.03, d: 0.015, h: 0.05, build: (P, c) => cadeado(P, c, { W: 0.03, H: 0.027, D: 0.015, haste: 0.02 }) },
    latao_50: { rotulo: 'Cadeado de latão 50 mm (haste Ø 8 mm)', w: 0.05, d: 0.024, h: 0.083, build: (P, c) => cadeado(P, c, { W: 0.05, H: 0.045, D: 0.024, haste: 0.032 }) },
    haste_longa: { rotulo: 'Cadeado 40 mm de haste longa (60 mm)', w: 0.04, d: 0.02, h: 0.105, build: (P, c) => cadeado(P, c, { W: 0.04, H: 0.036, D: 0.02, haste: 0.06 }) },
    segredo: { rotulo: 'Cadeado de segredo (4 dígitos), corpo de zamac', w: 0.035, d: 0.016, h: 0.065, build: (P, c) => cadeado(P, c, { W: 0.035, H: 0.034, D: 0.016, haste: 0.026, segredo: true, cor: 0x2b6cb0 }) },
  } });

  /* ═════════ 4. GARRAFA DE ÁGUA (recipiente com líquido) ═════════ */
  function garrafa(P, c, s) {
    const { K } = c, R = s.R, H = s.H;
    const corpo = s.vidro ? K.vidro(0xd6f0f7) : s.inox ? K.metal(0xcfd4d9, 0.25) : s.pet ? K.vidro(0xe0f2fe) : K.plastico(s.cor || 0x38bdf8, 0.35);
    const pts = [[0.001, 0], [R * 0.92, 0], [R, R * 0.12], [R, H * 0.62], [R * 0.86, H * 0.74], [R * 0.45, H * 0.86], [s.boca, H * 0.9], [s.boca, H * 0.95]];
    torno(P, pts, 0, 0, 0, corpo, { seg: 32 });
    P.cil(s.boca * 1.25, s.boca * 1.25, H * 0.07, 0, H * 0.965, 0, K.plastico(s.tampa || 0x1d4ed8, 0.4), { seg: 20 });   /* tampa */
    if (s.alca) P.toro(s.boca * 1.35, 0.0025, 0, H * 1.01, 0, K.plastico(s.tampa || 0x1d4ed8, 0.4), { rx: Math.PI / 2, seg: 18 });
    if (s.rotulo) P.cil(R * 1.003, R * 1.003, H * 0.22, 0, H * 0.38, 0, etiqueta(K, 'garrafa' + s.rotulo, '#1e3a8a', [[s.rotulo, '#ffffff', 0.32, 0.45], ['ÁGUA MINERAL', '#bae6fd', 0.16, 0.75]]), { seg: 32, aberto: true });
  }
  CC.reg('garrafa-agua', { rotulo: 'Garrafa de água (PET 500 mL, squeeze, inox térmica, vidro)', icone: '🍶', cat: 'cozinha', mao: true, nomeMao: 'a garrafa', modelos: {
    pet_500: { rotulo: 'Garrafa PET de água mineral 500 mL (Ø 6,5 × 21 cm)', w: 0.066, d: 0.066, h: 0.21, build: (P, c) => garrafa(P, c, { R: 0.033, H: 0.2, boca: 0.0125, pet: true, tampa: 0x2563eb, rotulo: 'Fonte Clara' }) },
    pet_1500: { rotulo: 'Garrafa PET 1,5 L (Ø 9 × 32 cm)', w: 0.09, d: 0.09, h: 0.32, build: (P, c) => garrafa(P, c, { R: 0.045, H: 0.31, boca: 0.0135, pet: true, tampa: 0x2563eb, rotulo: 'Fonte Clara' }) },
    squeeze_750: { rotulo: 'Squeeze plástico 750 mL com alça', w: 0.075, d: 0.075, h: 0.25, build: (P, c) => garrafa(P, c, { R: 0.037, H: 0.23, boca: 0.02, cor: 0x22c55e, tampa: 0x111111, alca: true }) },
    inox_1l: { rotulo: 'Garrafa térmica de inox 1 L (parede dupla)', w: 0.085, d: 0.085, h: 0.29, build: (P, c) => garrafa(P, c, { R: 0.042, H: 0.28, boca: 0.022, inox: true, tampa: 0x111827, alca: true }) },
    vidro_1l: { rotulo: 'Garrafa de vidro 1 L com tampa', w: 0.085, d: 0.085, h: 0.3, build: (P, c) => garrafa(P, c, { R: 0.042, H: 0.29, boca: 0.016, vidro: true, tampa: 0x6b7280 }) },
  } });
  { const L = window.Liquido; if (L && L.registrar) L.registrar('garrafa-agua', { cap: 0.5, perfil: [[0.03, 0.005], [0.03, 0.14]] }); }

  /* ═════════ 5. FILTRO DE ÁGUA (barro, barro + plástico, plástico, purificador de parede) ═════════ */
  function filtro(P, c, s) {
    const { K } = c, barro = K.pintado ? K.pintado(0xb5653a) : K.plastico(0xb5653a, 0.9), plast = K.plastico(0xf5f5f4, 0.4), R = s.R, Hs = s.Hs, Hi = s.Hi;
    const inferior = s.inf === 'plastico' ? plast : barro, superior = s.sup === 'plastico' ? K.plastico(0xe7f3fb, 0.3) : barro;
    torno(P, [[0.001, 0], [R * 0.7, 0], [R * 0.95, Hi * 0.15], [R, Hi * 0.6], [R * 0.92, Hi * 0.95], [R * 0.8, Hi]], 0, 0, 0, inferior);   /* pote de baixo (água filtrada) */
    torno(P, [[0.001, 0], [R * 0.72, 0], [R * 0.9, Hs * 0.2], [R * 0.95, Hs * 0.7], [R * 0.9, Hs]], 0, Hi - 0.005, 0, superior);   /* pote de cima (água a filtrar) */
    P.cil(R * 0.92, R * 0.92, 0.012, 0, Hi + Hs + 0.002, 0, superior, { seg: 28 }); P.esfera(R * 0.12, 0, Hi + Hs + 0.022, 0, superior);   /* tampa e pegador */
    for (let i = 0; i < (s.velas || 2); i++) { const vx = (i - ((s.velas || 2) - 1) / 2) * 0.06; P.cil(0.023, 0.023, Hs * 0.7, vx, Hi - 0.005 + Hs * 0.35, 0, K.plastico(0xfaf7ef, 0.95), { seg: 14 }); P.cil(0.006, 0.006, 0.026, vx, Hi - 0.017, 0, K.plastico(0x1d4ed8, 0.5), { seg: 8 }); }   /* velas cerâmicas, em pé no fundo do pote de cima, com o bico roscado que passa para o de baixo ([378ª] o pote de cima não tinha fundo e as velas ficavam no ar) */
    P.sub(0, Hi * 0.18, R * 0.95, { parte: 'torneira' }, (Q) => { Q.cil(0.006, 0.006, 0.03, 0, 0, 0.012, K.plastico(0xf8fafc, 0.4), { rx: Math.PI / 2, seg: 10 }); Q.sub(0, 0.006, 0.022, { parte: 'f378:manopla' }, (M) => M.caixa(0.008, 0.018, 0.008, 0, 0.007, 0, K.plastico(0x2563eb, 0.4))); Q.cil(0.004, 0.003, 0.012, 0, -0.008, 0.026, K.plastico(0xf8fafc, 0.4), { seg: 8 }); Q.sub(0, -0.015, 0.026, { parte: 'f378:bico', rx: Math.PI / 2 }, () => {}); });
    if (s.selo) P.caixa(0.05, 0.02, 0.001, 0, Hi * 0.55, R * 0.99, etiqueta(K, 'selofiltro', '#fffbeb', [['3 VELAS', '#7c2d12', 0.4, 0.55], ['INMETRO NBR 16098', '#1d4ed8', 0.22, 0.85]]), { semArred: true });
  }
  CC.reg('filtro-agua', { rotulo: 'Filtro de água (talha de barro, barro + plástico, plástico, purificador de parede)', icone: '🏺', cat: 'cozinha', modelos: {
    barro_2v: { rotulo: 'Filtro de barro (talha) 6 L, 2 velas cerâmicas — Ø 26 × 52 cm', info: 'O barro mantém a água fresca pela evaporação nos poros. E na torneirinha: água filtrada.', w: 0.27, d: 0.29, h: 0.54, build: (P, c) => filtro(P, c, { R: 0.13, Hi: 0.26, Hs: 0.24, velas: 2 }) },
    barro_3v: { rotulo: 'Filtro de barro 10 L, 3 velas — Ø 30 × 60 cm', w: 0.31, d: 0.33, h: 0.62, build: (P, c) => filtro(P, c, { R: 0.15, Hi: 0.3, Hs: 0.28, velas: 3, selo: true }) },
    barro_plastico: { rotulo: 'Filtro misto: talha de barro embaixo + reservatório plástico em cima (2 velas)', w: 0.27, d: 0.29, h: 0.54, build: (P, c) => filtro(P, c, { R: 0.13, Hi: 0.26, Hs: 0.24, velas: 2, sup: 'plastico' }) },
    plastico: { rotulo: 'Filtro de gravidade todo de plástico 6 L', w: 0.26, d: 0.28, h: 0.5, build: (P, c) => filtro(P, c, { R: 0.125, Hi: 0.24, Hs: 0.22, velas: 1, sup: 'plastico', inf: 'plastico' }) },
    purificador: { rotulo: 'Purificador de água de parede (refil de carvão ativado)', w: 0.24, d: 0.12, h: 0.36, y0: 1.2, build: (P, c) => { const { K } = c; P.caixa(0.24, 0.36, 0.12, 0, 0.18, 0, K.plastico(0xf8fafc, 0.35), { r: 0.02 }); P.caixa(0.16, 0.05, 0.004, 0, 0.27, 0.061, K.plastico(0x0ea5e9, 0.3)); P.sub(0.06, 0.04, 0.07, { parte: 'torneira' }, (Q) => { Q.cilDeitado(0.005, 0.02, 'z', 0, 0.015, -0.006, K.cromo ? K.cromo(0xd4d8dc) : K.metal(0xd4d8dc, 0.15), { seg: 8 }); Q.cil(0.006, 0.006, 0.05, 0, 0, 0, K.cromo ? K.cromo(0xd4d8dc) : K.metal(0xd4d8dc, 0.15), { seg: 10 }); Q.sub(0, 0.03, 0, { parte: 'f378:manopla' }, (M) => M.caixa(0.03, 0.008, 0.012, 0, 0, 0, K.plastico(0x0ea5e9, 0.4))); Q.sub(0, -0.026, 0, { parte: 'f378:bico', rx: Math.PI / 2 }, () => {}); }); } },
  } });

  /* ═════════ 6. FITAS (adesiva transparente e crepe) ═════════ */
  function fita(P, c, s) {
    const { K } = c, nucleo = K.papel ? K.papel(0xd6c3a5) : K.plastico(0xd6c3a5, 0.9), Rn = s.Rn || 0.038, Re = s.Re, L = s.L;
    const rolo = s.crepe ? K.plastico(0xe8d9a8, 0.95) : K.vidro(0xeff6ff);
    P.add(anel(c.T, Re, Rn, L), rolo, 0, Re, 0, { rx: 0 }); P.add(anel(c.T, Rn, Rn - 0.003, L + 0.001), nucleo, 0, Re, 0, {});
    if (s.suporte) { const p = K.plastico(0x1f2937, 0.4); P.caixa(0.14, 0.04, 0.06, 0, 0.02, 0, p, { r: 0.01 }); P.caixa(0.03, 0.02, L + 0.02, 0.07, 0.05, 0, K.metal(0x9ca3af, 0.3)); }
  }
  /** anel (cilindro oco) de eixo z: raio externo/interno, largura */
  function anel(T, Re, Ri, L) { const sh = new T.Shape(); sh.absarc(0, 0, Re, 0, TAU, false); const h = new T.Path(); h.absarc(0, 0, Ri, 0, TAU, true); sh.holes.push(h); const g = new T.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 40 }); g.translate(0, 0, -L / 2); return g; }
  CC.reg('fita-adesiva', { rotulo: 'Fita adesiva (transparente e crepe)', icone: '🩹', cat: 'papelaria', mao: true, nomeMao: 'a fita', modelos: {
    transparente_12: { rotulo: 'Fita adesiva transparente 12 mm × 30 m (núcleo de 1")', w: 0.06, d: 0.012, h: 0.06, build: (P, c) => fita(P, c, { Re: 0.03, Rn: 0.0127, L: 0.012 }) },
    transparente_45: { rotulo: 'Fita de empacotamento transparente 45 mm × 45 m (núcleo de 3")', w: 0.1, d: 0.045, h: 0.1, build: (P, c) => fita(P, c, { Re: 0.05, Rn: 0.038, L: 0.045 }) },
    crepe_18: { rotulo: 'Fita crepe 18 mm × 50 m (papel crepado bege)', w: 0.1, d: 0.018, h: 0.1, build: (P, c) => fita(P, c, { Re: 0.05, Rn: 0.038, L: 0.018, crepe: true }) },
    crepe_48: { rotulo: 'Fita crepe larga 48 mm × 50 m', w: 0.1, d: 0.048, h: 0.1, build: (P, c) => fita(P, c, { Re: 0.05, Rn: 0.038, L: 0.048, crepe: true }) },
    com_suporte: { rotulo: 'Fita transparente 12 mm no suporte de mesa (com serrinha)', w: 0.14, d: 0.06, h: 0.09, build: (P, c) => fita(P, c, { Re: 0.03, Rn: 0.0127, L: 0.012, suporte: true }) },
  } });

  /* ═════════ 7. MÍDIAS: CD, DVD, BLU-RAY (Ø 120 mm × 1,2 mm) ═════════ */
  function texDisco(K, chave, cor) { return K.textura('disco314_' + chave, (g, w, h) => { const cx = w / 2, cy = h / 2, gr = g.createConicGradient ? g.createConicGradient(0, cx, cy) : null; if (gr) { ['#e5e7eb', '#a7f3d0', '#c4b5fd', '#fca5a5', '#fde68a', '#93c5fd', '#e5e7eb'].forEach((c2, i) => gr.addColorStop(i / 6, c2)); g.fillStyle = gr; } else g.fillStyle = '#d1d5db'; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.globalAlpha = 0.35; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.fillStyle = '#f8fafc'; g.beginPath(); g.arc(cx, cy, w * 0.19, 0, TAU); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, w * 0.062, 0, TAU); g.fill(); }, 256, 256); }
  function disco(P, c, s) {
    const { K, T } = c;
    if (s.caixa) { const cx = s.caixa; P.caixa(cx[0], cx[2], cx[1], 0, cx[2] / 2, 0, s.caixaCor === 'azul' ? K.plastico(0x1d4ed8, 0.35) : s.caixaCor === 'preta' ? K.plastico(0x111111, 0.4) : K.vidro(0xf1f5f9), { r: 0.002 }); P.caixa(cx[0] * 0.92, 0.0005, cx[1] * 0.92, 0, cx[2] + 0.0003, 0, etiqueta(K, 'capa' + s.nome, s.capa || '#334155', [[s.nome, '#ffffff', 0.18, 0.5], [s.sub || '', '#e2e8f0', 0.09, 0.72]], 256, 256), { semArred: true }); return; }
    const g = anel(T, 0.06, 0.0075, 0.0012); g.rotateX(Math.PI / 2); P.add(g, K.metal(0xe5e7eb, 0.15), 0, 0.0006, 0);
    P.cil(0.0595, 0.0595, 0.0004, 0, 0.0013, 0, texDisco(K, s.nome, s.cor || '#94a3b8'), { seg: 48 });
  }
  CC.reg('midia-disco', { rotulo: 'Disco óptico — CD, DVD e Blu-ray (Ø 120 mm), com ou sem caixa', icone: '💿', cat: 'eletronica', mao: true, nomeMao: 'o disco', modelos: {
    cd: { rotulo: 'CD (700 MB / 80 min, laser 780 nm) — Ø 12 cm × 1,2 mm', w: 0.12, d: 0.12, h: 0.0015, build: (P, c) => disco(P, c, { nome: 'CD', cor: '#cbd5e1' }) },
    dvd: { rotulo: 'DVD (4,7 GB camada simples, laser 650 nm)', w: 0.12, d: 0.12, h: 0.0015, build: (P, c) => disco(P, c, { nome: 'DVD', cor: '#a78bfa' }) },
    bluray: { rotulo: 'Blu-ray (25 GB por camada, laser 405 nm)', w: 0.12, d: 0.12, h: 0.0015, build: (P, c) => disco(P, c, { nome: 'BD', cor: '#60a5fa' }) },
    caixa_cd: { rotulo: 'CD na caixa acrílica "jewel case" 14,2 × 12,5 × 1 cm', w: 0.142, d: 0.125, h: 0.0104, build: (P, c) => disco(P, c, { nome: 'Álbum', sub: 'CD de áudio', caixa: [0.142, 0.125, 0.0104], capa: '#7c2d12' }) },
    caixa_dvd: { rotulo: 'DVD na caixa "amaray" preta 19 × 13,5 × 1,4 cm', w: 0.135, d: 0.19, h: 0.014, build: (P, c) => disco(P, c, { nome: 'FILME', sub: 'DVD', caixa: [0.135, 0.19, 0.014], caixaCor: 'preta', capa: '#1e1b4b' }) },
    caixa_bluray: { rotulo: 'Blu-ray na caixa azul 17,1 × 13,5 × 1,1 cm', w: 0.135, d: 0.171, h: 0.011, build: (P, c) => disco(P, c, { nome: 'FILME HD', sub: 'Blu-ray Disc', caixa: [0.135, 0.171, 0.011], caixaCor: 'azul', capa: '#0c4a6e' }) },
  } });

  /* ═════════ 8. FITAS MAGNÉTICAS: CASSETE COMPACTA (100,4 × 63,8 × 12 mm) E VHS (187 × 103 × 25 mm) ═════════ */
  function fitaMag(P, c, s) {
    const { K } = c, W = s.W, D = s.D, H = s.H, corpo = s.vhs ? K.plastico(0x0f0f10, 0.45) : K.plastico(s.cor || 0x111827, 0.35);
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: 0.0015 });
    P.caixa(W * 0.76, 0.0005, D * 0.55, 0, H + 0.0003, -D * 0.05, etiqueta(K, (s.vhs ? 'vhs' : 'k7') + (s.rot || ''), s.vhs ? '#f8fafc' : '#fef3c7', [[s.rot || (s.vhs ? 'VHS T-120' : 'C-60'), '#111827', 0.3, 0.45], [s.vhs ? 'Lado único · 2 h SP' : 'Lado A — 30 min', '#374151', 0.16, 0.78]], 256, 128), { semArred: true });
    /* janela com os dois carretéis */
    const zJ = D * (s.vhs ? 0.36 : 0.15); P.caixa(W * (s.vhs ? 0.7 : 0.5), 0.0006, D * (s.vhs ? 0.16 : 0.26), 0, H + 0.0007, zJ, K.plastico(0x15171b, 0.15), { semArred: true });
    /* [378ª] "faces invisíveis": os carretéis ficavam dentro do estojo fechado e a janela, embaixo da etiqueta; agora a fita enrolada e os cubos aparecem na janela */ [-1, 1].forEach((k) => { const x = k * W * (s.vhs ? 0.24 : 0.21); P.cil(s.vhs ? 0.0078 : 0.0082, s.vhs ? 0.0078 : 0.0082, 0.0006, x, H + 0.0012, zJ, K.plastico(0x5b3a20, 0.6), { seg: 18 }); P.cil(0.0052, 0.0052, H + 0.0036, x, H / 2, zJ, K.plastico(0xf8fafc, 0.5), { seg: 6 }); });
    if (!s.vhs) P.caixa(W * 0.55, H * 0.5, 0.004, 0, H * 0.25, -D / 2 - 0.0015, corpo);   /* abertura do cabeçote */
    else P.caixa(W * 0.98, H * 0.9, 0.002, 0, H * 0.45, D / 2 + 0.0008, K.plastico(0x1f1f22, 0.4), { semArred: true });   /* tampa basculante */
    if (s.estojo) P.caixa(W + 0.006, H + 0.006, D + 0.004, 0, (H + 0.006) / 2, 0, K.vidro(0xf8fafc), { r: 0.002 });
  }
  CC.reg('fita-cassete', { rotulo: 'Fita magnética — cassete compacta (K7) e VHS', icone: '📼', cat: 'eletronica', mao: true, nomeMao: 'a fita', modelos: {
    k7_c60: { rotulo: 'Fita cassete compacta C-60 (10,04 × 6,38 × 1,2 cm; fita de 3,81 mm a 4,76 cm/s)', w: 0.1004, d: 0.0638, h: 0.012, build: (P, c) => fitaMag(P, c, { W: 0.1004, D: 0.0638, H: 0.012, rot: 'C-60' }) },
    k7_c90_estojo: { rotulo: 'Cassete C-90 no estojo acrílico', w: 0.11, d: 0.07, h: 0.018, build: (P, c) => fitaMag(P, c, { W: 0.1004, D: 0.0638, H: 0.012, rot: 'C-90', estojo: true, cor: 0x7f1d1d }) },
    vhs_t120: { rotulo: 'Fita VHS T-120 (18,7 × 10,3 × 2,5 cm; fita de 12,65 mm)', w: 0.187, d: 0.103, h: 0.025, build: (P, c) => fitaMag(P, c, { W: 0.187, D: 0.103, H: 0.025, vhs: true, rot: 'VHS T-120' }) },
    vhs_estojo: { rotulo: 'Fita VHS na capa de papelão', w: 0.195, d: 0.108, h: 0.03, build: (P, c) => { fitaMag(P, c, { W: 0.187, D: 0.103, H: 0.025, vhs: true, rot: 'FILME' }); P.caixa(0.195, 0.03, 0.108, 0, 0.015, 0, c.K.papel ? c.K.papel(0x1e3a8a) : c.K.plastico(0x1e3a8a, 0.9), { r: 0.001 }); } },
  } });

  /* ═════════ 9. APARELHO CASSETE (tape deck e gravador portátil) — liga/toca ═════════ */
  function deck(P, c, s) {
    const { K, obj } = c, lig = !!(obj && obj.ligado), corpo = K.metal(s.cor || 0x2b2d31, 0.35), W = s.W, H = s.H, D = s.D;
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: 0.003 });
    if (s.portatil) { P.caixa(W * 0.9, 0.02, 0.02, 0, H + 0.01, 0, K.plastico(0x111111, 0.6)); P.cil(W * 0.18, W * 0.18, 0.003, W * 0.25, H * 0.55, D / 2 + 0.001, K.plastico(0x0a0a0a, 0.8), { rx: Math.PI / 2, seg: 24 }); }   /* alça e alto-falante */
    /* porta do cassete com janela */
    const px = s.portatil ? -W * 0.18 : -W * 0.22;
    P.sub(px, H * 0.55, D / 2 + 0.001, { parte: 'porta', movel: { chave: 'porta', tipo: 'porta', eixo: 'x', angulo: -0.5, rotulos: ['abrir a porta do cassete', 'fechar a porta do cassete'] } }, (Q) => { Q.caixa(0.115, 0.07, 0.004, 0, 0, 0, K.plastico(0x111111, 0.5)); Q.caixa(0.08, 0.03, 0.001, 0, 0.005, 0.0025, K.vidro(0x64748b)); });
    /* teclas de função */
    ['⏮', '▶', '⏭', '⏹', '⏺', '⏏'].forEach((r, i) => P.caixa(0.014, 0.008, 0.01, px - 0.045 + i * 0.018, H * 0.15, D / 2 + 0.004, i === 4 ? K.plastico(0xb91c1c, 0.4) : K.metal(0xc0c5cb, 0.3)));
    if (!s.portatil) { [0.1, 0.16].forEach((x, i) => { P.caixa(0.05, 0.022, 0.002, x, H * 0.62, D / 2 + 0.0015, lig ? K.emissor(0xfbbf24) : K.plastico(0x1c1c1e, 0.5)); P.cil(0.012, 0.012, 0.01, x + (i ? 0.06 : 0.06) * 0, H * 0.25, D / 2 + 0.005, K.metal(0xc0c5cb, 0.3), { rx: Math.PI / 2, seg: 18 }); }); }   /* VU e botões */
    P.cil(0.0025, 0.0025, 0.002, W * 0.42, H * 0.82, D / 2 + 0.001, lig ? K.emissor(0x22c55e) : K.plastico(0x14532d, 0.5), { rx: Math.PI / 2, seg: 10 });   /* LED */
  }
  CC.reg('aparelho-cassete', { rotulo: 'Aparelho cassete (tape deck e gravador portátil)', icone: '📻', cat: 'eletronica', modelos: {
    deck: { rotulo: 'Tape deck estéreo de rack 43 × 10,5 × 28 cm (VU de ponteiro, Dolby)', w: 0.43, d: 0.28, h: 0.105, build: (P, c) => deck(P, c, { W: 0.43, H: 0.105, D: 0.28 }) },
    portatil: { rotulo: 'Gravador cassete portátil com alto-falante 25 × 15 × 6 cm', w: 0.25, d: 0.06, h: 0.17, build: (P, c) => deck(P, c, { W: 0.25, H: 0.15, D: 0.06, portatil: true, cor: 0x1f2937 }) },
  } });
  if (CC.ligavel) CC.ligavel('aparelho-cassete', ['tocar (▶)', 'parar (⏹)']);

  /* ═════════ 10. HORTIFRÚTI (legume) E MERCEARIA ═════════ */
  function legume(P, c, s) {
    const { K, T } = c, k = s.k;
    if (k === 'cebola') { torno(P, [[0.001, 0], [0.02, 0.004], [0.036, 0.03], [0.03, 0.055], [0.008, 0.068], [0.002, 0.075]], 0, 0, 0, K.plastico(0xb5651d, 0.6), { suave: 14, seg: 22 }); P.cil(0.001, 0.003, 0.012, 0, 0.074, 0, K.plastico(0x7c4a1e, 0.8), { seg: 6 }); }
    else if (k === 'alho') { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; torno(P, [[0.001, 0], [0.008, 0.006], [0.009, 0.025], [0.002, 0.042]], Math.cos(a) * 0.011, 0, Math.sin(a) * 0.011, K.plastico(0xf5f0e6, 0.75), { seg: 10, suave: 8, rz: Math.cos(a) * 0.2, rx: -Math.sin(a) * 0.2 }); } P.cil(0.0015, 0.004, 0.012, 0, 0.045, 0, K.plastico(0xe7dccb, 0.8), { seg: 6 }); }
    else if (k === 'cenoura') { const g = new T.ConeGeometry(0.016, 0.18, 14); g.rotateZ(-Math.PI / 2);   /* [378ª] as folhas saíam da ponta: saem do lado grosso */ P.add(g, K.plastico(0xf97316, 0.55), 0, 0.016, 0); P.torno([[0, 0], [0.013, 0.001], [0.016, 0.006]], -0.0955, 0.016, 0, K.plastico(0xf97316, 0.55), { rz: -Math.PI / 2, seg: 14 }); const rama = K.planta ? K.planta(0x15803d) : K.plastico(0x15803d, 0.6); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = i % 2 ? 0.012 : 0.02; P.tubo([[-0.092, 0.016, 0], [-0.11, 0.0165 + Math.sin(a) * r * 0.35, Math.cos(a) * r * 0.35], [-0.145 - (i % 3) * 0.008, Math.max(0.002, 0.016 + Math.sin(a) * r), Math.cos(a) * r]], 0.0011, rama, { curvo: true, seg: 4 }); } }   /* [378ª] a rama nasce no topo da cenoura e abre em leque (as folhas cruzavam soltas) */
    else if (k === 'batata') { const g = new T.SphereGeometry(1, 18, 12); g.scale(0.045, 0.03, 0.035); P.add(g, K.plastico(0xc49a6c, 0.85), 0, 0.03, 0); }
    else if (k === 'aipim') { const g = new T.CylinderGeometry(0.018, 0.028, 0.32, 14); g.rotateZ(Math.PI / 2); P.add(g, K.plastico(0x6b4423, 0.9), 0, 0.028, 0); P.cil(0.024, 0.024, 0.002, 0.16, 0.028, 0, K.plastico(0xf8f1e0, 0.7), { rz: Math.PI / 2, seg: 14 }); }
    else if (k === 'couve') { const v = K.planta ? K.planta(0x166534) : K.plastico(0x166534, 0.6); for (let i = 0; i < 9; i++) { const g = new T.SphereGeometry(1, 12, 8); g.scale(0.12, 0.006, 0.08); P.add(g, v, 0.02 + i * 0.006, 0.006 + i * 0.004, (i % 3 - 1) * 0.01, { ry: (i % 3 - 1) * 0.2 }); } P.cil(0.006, 0.008, 0.08, -0.13, 0.01, 0, K.plastico(0xa3e635, 0.6), { rz: Math.PI / 2, seg: 8 }); P.toro(0.01, 0.002, -0.12, 0.01, 0, K.plastico(0xef4444, 0.5), { ry: Math.PI / 2, seg: 12 }); }
  }
  CC.reg('legume', { rotulo: 'Hortaliça/legume (cebola, alho, cenoura, batata, aipim, couve-manteiga)', icone: '🥕', cat: 'alimentos', mao: true, nomeMao: 'o legume', modelos: {
    cebola: { rotulo: 'Cebola (Ø 7 cm, ~150 g)', w: 0.072, d: 0.072, h: 0.086, build: (P, c) => legume(P, c, { k: 'cebola' }) },
    alho: { rotulo: 'Cabeça de alho (Ø 5 cm, 8 dentes)', w: 0.05, d: 0.05, h: 0.057, build: (P, c) => legume(P, c, { k: 'alho' }) },
    cenoura: { rotulo: 'Cenoura com rama (18 cm)', w: 0.26, d: 0.034, h: 0.034, build: (P, c) => legume(P, c, { k: 'cenoura' }) },
    batata: { rotulo: 'Batata (9 × 7 cm, ~200 g)', w: 0.09, d: 0.07, h: 0.06, build: (P, c) => legume(P, c, { k: 'batata' }) },
    aipim: { rotulo: 'Aipim / mandioca (raiz de 32 cm)', w: 0.33, d: 0.056, h: 0.056, build: (P, c) => legume(P, c, { k: 'aipim' }) },
    couve: { rotulo: 'Maço de couve-manteiga (couve-verde) amarrado', w: 0.32, d: 0.17, h: 0.05, build: (P, c) => legume(P, c, { k: 'couve' }) },
  } });
  function mercearia(P, c, s) {
    const { K } = c;
    if (s.k === 'pacote') { P.caixa(s.w, s.h, s.d, 0, s.h / 2, 0, etiqueta(K, s.id, s.fundo, [[s.marca, s.corT || '#fff', 0.14, 0.3], [s.nome, s.corT || '#fff', 0.2, 0.55], [s.peso, s.corT || '#fff', 0.13, 0.82]], 256, 256), { r: 0.006 }); P.caixa(s.w * 0.98, 0.012, s.d * 0.6, 0, s.h + 0.004, 0, K.plastico(0xe5e7eb, 0.7), { r: 0.003 }); }
    else if (s.k === 'lata') { const R = s.R, H = s.H; P.cil(R, R, H, 0, H / 2, 0, etiqueta(K, s.id, s.fundo, [[s.marca, '#fff', 0.14, 0.32], [s.nome, '#fff', 0.24, 0.6], [s.peso, '#fde68a', 0.12, 0.86]], 512, 256), { seg: 32 }); [0.002, H - 0.002].forEach((y) => P.toro(R * 0.98, 0.0018, 0, y, 0, K.metal(0xcfd4d9, 0.25), { rx: Math.PI / 2, seg: 32 })); P.cil(R * 0.96, R * 0.96, 0.002, 0, H, 0, K.metal(0xd4d8dc, 0.2), { seg: 32 }); if (s.anel) P.toro(0.008, 0.0015, R * 0.4, H + 0.002, 0, K.metal(0xd4d8dc, 0.2), { rx: Math.PI / 2, seg: 12 }); }
    else if (s.k === 'vidro') { torno(P, [[0.001, 0], [s.R, 0.002], [s.R, s.H * 0.82], [s.R * 0.9, s.H * 0.9], [s.R * 0.9, s.H]], 0, 0, 0, K.vidro(0xd9f99d)); for (let i = 0; i < 14; i++) P.esfera(0.008, (rnd(i, 1) - 0.5) * s.R * 1.2, 0.012 + rnd(i, 2) * s.H * 0.7, (rnd(i, 3) - 0.5) * s.R * 1.2, K.plastico(0x4d7c0f, 0.5), { sx: 1.25 }); P.cil(s.R * 0.95, s.R * 0.95, 0.012, 0, s.H + 0.006, 0, K.metal(0xd4af37, 0.3), { seg: 28 }); P.cil(s.R * 1.002, s.R * 1.002, s.H * 0.4, 0, s.H * 0.4, 0, etiqueta(K, s.id, '#14532d', [['AZEITONAS', '#fef9c3', 0.24, 0.5], [s.peso, '#fef9c3', 0.14, 0.8]], 512, 256), { seg: 28, aberto: true }); }
    else if (s.k === 'pote') { P.cil(s.R, s.R * 0.95, s.H, 0, s.H / 2, 0, etiqueta(K, s.id, '#facc15', [['FERMENTO', '#7c2d12', 0.2, 0.45], ['QUÍMICO EM PÓ · 100 g', '#7c2d12', 0.11, 0.75]], 512, 256), { seg: 28 }); P.cil(s.R * 1.04, s.R * 1.04, 0.014, 0, s.H + 0.007, 0, K.plastico(0xdc2626, 0.4), { seg: 28 }); }
    else if (s.k === 'sache') { P.caixa(0.075, 0.004, 0.105, 0, 0.002, 0, etiqueta(K, s.id, '#fef3c7', [['FERMENTO', '#b45309', 0.16, 0.4], ['BIOLÓGICO SECO 10 g', '#b45309', 0.09, 0.7]], 256, 256), { r: 0.0015 }); }
    else if (s.k === 'macarrao') { P.caixa(s.w, s.h, s.d, 0, s.h / 2, 0, K.vidro(0xfefce8), { r: 0.004 }); /* [378ª] a massa eram argolas soltas no ar (ou 40 cilindros): agora é o volume cheio com a massa desenhada, em 12 triângulos */ P.caixa(s.w * 0.95, s.h * (s.espaguete ? 0.9 : 0.84), s.d * 0.9, 0, s.h * (s.espaguete ? 0.5 : 0.44), 0, K.textura('massa_' + (s.espaguete ? 'esp' : 'par'), (g, w, h) => { g.fillStyle = '#d9a531'; g.fillRect(0, 0, w, h); if (s.espaguete) for (let y = 0; y < h; y += 5) { g.fillStyle = y % 10 ? '#f6d873' : '#efc552'; g.fillRect(0, y, w, 3.6); } else for (let i = 0; i < 150; i++) { g.save(); g.translate(rnd(i, 4) * w, rnd(i, 5) * h); g.rotate(rnd(i, 6) * 6.28); for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#f3cf66' : '#f9e08d'; g.beginPath(); g.ellipse(-16 + k * 8, 0, 6.5, 9, 0.6, 0, 6.29); g.fill(); g.strokeStyle = 'rgba(140,88,10,.55)'; g.lineWidth = 1.2; g.stroke(); } g.restore(); } }, 256, 256), { semArred: true }); P.caixa(s.w * 0.5, s.h * 0.6, 0.0006, 0, s.h * 0.5, s.d / 2 + 0.0004, etiqueta(K, s.id, '#1d4ed8', [['MACARRÃO', '#fff', 0.2, 0.45], [s.espaguete ? 'ESPAGUETE Nº 8 · 500 g' : 'PARAFUSO · 500 g', '#fde68a', 0.12, 0.75]], 256, 256), { semArred: true }); }
  }
  const PAC = (id, nome, w, h, d, extra) => ({ rotulo: nome, w, d, h: h + 0.012, build: (P, c) => mercearia(P, c, Object.assign({ k: 'pacote', id, w, h, d }, extra)) });
  CC.reg('mercearia', { rotulo: 'Mercearia (açúcar, farinha, fermento, latas de milho e ervilha, azeitonas, macarrão)', icone: '🥫', cat: 'alimentos', mao: true, nomeMao: 'o produto', modelos: {
    acucar_1kg: PAC('acucar', 'Açúcar refinado 1 kg (pacote 12 × 21 × 7 cm)', 0.12, 0.21, 0.07, { fundo: '#1d4ed8', marca: 'DOCE VALE', nome: 'AÇÚCAR REFINADO', peso: '1 kg' }),
    farinha_1kg: PAC('farinha', 'Farinha de trigo 1 kg (pacote 12 × 20 × 7 cm)', 0.12, 0.2, 0.07, { fundo: '#f8fafc', corT: '#7c2d12', marca: 'MOINHO SUL', nome: 'FARINHA DE TRIGO', peso: 'TIPO 1 · 1 kg' }),
    fermento_pote: { rotulo: 'Fermento químico em pó — pote de 100 g (Ø 5,6 × 8 cm)', w: 0.06, d: 0.06, h: 0.094, build: (P, c) => mercearia(P, c, { k: 'pote', id: 'fermento', R: 0.028, H: 0.08 }) },
    fermento_sache: { rotulo: 'Fermento biológico seco — sachê de 10 g', w: 0.075, d: 0.105, h: 0.004, build: (P, c) => mercearia(P, c, { k: 'sache', id: 'sache' }) },
    lata_milho: { rotulo: 'Lata de milho verde 200 g (Ø 7,3 × 10,5 cm)', w: 0.074, d: 0.074, h: 0.108, build: (P, c) => mercearia(P, c, { k: 'lata', id: 'milho', R: 0.0365, H: 0.105, fundo: '#15803d', marca: 'CAMPO BOM', nome: 'MILHO VERDE', peso: 'PESO DRENADO 170 g', anel: true }) },
    lata_ervilha: { rotulo: 'Lata de ervilha 200 g (Ø 7,3 × 10,5 cm)', w: 0.074, d: 0.074, h: 0.108, build: (P, c) => mercearia(P, c, { k: 'lata', id: 'ervilha', R: 0.0365, H: 0.105, fundo: '#166534', marca: 'CAMPO BOM', nome: 'ERVILHA', peso: 'PESO DRENADO 170 g', anel: true }) },
    azeitonas: { rotulo: 'Azeitonas verdes — vidro de 200 g', w: 0.07, d: 0.07, h: 0.11, build: (P, c) => mercearia(P, c, { k: 'vidro', id: 'azeitona', R: 0.034, H: 0.098, peso: '200 g' }) },
    macarrao_espaguete: { rotulo: 'Macarrão espaguete nº 8 — 500 g (pacote 26 × 7 × 3 cm)', w: 0.26, d: 0.07, h: 0.03, build: (P, c) => mercearia(P, c, { k: 'macarrao', id: 'espaguete', w: 0.26, h: 0.03, d: 0.07, espaguete: true }) },
    macarrao_parafuso: { rotulo: 'Macarrão parafuso — 500 g (pacote 22 × 14 × 6 cm)', w: 0.14, d: 0.06, h: 0.22, build: (P, c) => mercearia(P, c, { k: 'macarrao', id: 'parafuso', w: 0.14, h: 0.22, d: 0.06 }) },
  } });

  /* ═════════ 11. CAIXA DE CABO DE REDE (305 m) ═════════ */
  function caixaCabo(P, c, s) {
    const { K } = c, W = 0.36, H = 0.4, D = 0.205;
    P.caixa(W, H, D, 0, H / 2, 0, etiqueta(K, 'cabo' + s.cat, '#c19a6b', [['CABO DE REDE U/UTP', '#1f2937', 0.07, 0.25], [s.cat.toUpperCase(), s.cor || '#1d4ed8', 0.2, 0.5], ['4 PARES · 24 AWG · 305 m', '#1f2937', 0.06, 0.72], ['CAIXA REELEX — PUXE PELO FURO', '#7c2d12', 0.05, 0.88]], 256, 256), { r: 0.004 });
    P.cil(0.03, 0.03, 0.006, 0, H * 0.6, D / 2 + 0.002, K.plastico(0x111111, 0.5), { rx: Math.PI / 2, seg: 20 });   /* furo com bucha */
    P.tubo([[0, H * 0.6, D / 2 + 0.003], [0, H * 0.6, D / 2 + 0.06], [0.04, 0.02, D / 2 + 0.12], [0.2, 0.004, D / 2 + 0.15]], 0.003, K.plastico(s.capa || 0x3b82f6, 0.5), { cabo: 1, curvo: true });
    P.caixa(0.12, 0.03, 0.006, 0, H + 0.003, 0, K.plastico(0x111111, 0.6));   /* alça */
  }
  CC.reg('caixa-cabo-rede', { rotulo: 'Caixa de cabo de rede (305 m, Cat5e/Cat6)', icone: '📦', cat: 'telecom', semEmpilhar: false, modelos: {
    cat5e: { rotulo: 'Caixa de cabo U/UTP Cat5e 305 m (36 × 40 × 20,5 cm, ~10 kg)', w: 0.36, d: 0.25, h: 0.41, build: (P, c) => caixaCabo(P, c, { cat: 'Cat5e', capa: 0x3b82f6 }) },
    cat6: { rotulo: 'Caixa de cabo U/UTP Cat6 305 m (com cruzeta)', w: 0.36, d: 0.25, h: 0.41, build: (P, c) => caixaCabo(P, c, { cat: 'Cat6', capa: 0x1d4ed8, cor: '#0f766e' }) },
    cat6_externo: { rotulo: 'Caixa de cabo Cat6 externo (capa preta com proteção UV)', w: 0.36, d: 0.25, h: 0.41, build: (P, c) => caixaCabo(P, c, { cat: 'Cat6 ext', capa: 0x111111, cor: '#111827' }) },
  } });

  /* ═════════ 12. TAMPA DE BUEIRO / POÇO DE VISITA ═════════ */
  function tampaBueiro(P, c, s) {
    const { K, T } = c, ferro = K.metal(0x3f3a36, 0.7), conc = K.plastico(0x8d8d88, 0.95);
    /* [378ª] "todos devem ser funcionais e ter água dentro": com a simulação de água ligada, quem abre a tampa e mostra o poço com o nível é ela (parte
       'tampa378', js/agua-378-cena.js); com ela desligada, a tampa sai pelo E e mostra o fundo escuro. */
    const agua = !!(window.Agua378 && Agua378.cfg().ativo !== false);
    if (s.redonda) {
      P.cil(s.D / 2 + 0.06, s.D / 2 + 0.06, 0.04, 0, -0.019, 0, conc, { seg: 40 });   /* colar de concreto */
      P.add(anel(T, s.D / 2 + 0.035, s.D / 2 + 0.002, 0.012).rotateX(Math.PI / 2), ferro, 0, 0.0, 0);   /* aro (telar) */
      P.cil(s.D / 2 - 0.004, s.D / 2 - 0.004, 0.003, 0, 0.0012, 0, K.plastico(0x070605, 1), { seg: 24 });   /* [378ª] o poço, visto quando a tampa é tirada (E) */
      P.sub(0, 0.0095, 0, agua ? { parte: 'tampa378' } : { movel: { chave: 'tampa', tipo: 'gaveta', curso: [s.D * 1.06, 0.004, 0], dur: 1.4, rotulos: ['tirar a tampa (com o gancho)', 'pôr a tampa de volta'] } }, (Pt) => Pt.cil(s.D / 2, s.D / 2, 0.012, 0, 0, 0, K.textura('bueiro314' + (s.grelha ? 'g' : ''), (g, w, h) => { g.fillStyle = '#3f3a36'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2623'; g.lineWidth = 6; for (let i = -w; i < w * 2; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } g.fillStyle = '#d4d4d4'; g.font = 'bold ' + Math.round(h * 0.07) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(s.texto || 'ESGOTO', w / 2, h / 2); g.font = Math.round(h * 0.045) + 'px sans-serif'; g.fillText('D400 · NBR 10160', w / 2, h * 0.62); }, 256, 256), { seg: 40 }));
    } else {
      /* [378ª] colar de concreto, telar de ferro em volta da abertura (4 barras) e, na grelha, o poço escuro por baixo das barras — antes o telar era uma
         chapa inteira no mesmo plano do concreto (piscava) e tapava o vão */
      P.caixa(s.L + 0.12, 0.04, s.L + 0.12, 0, -0.0205, 0, conc, { semArred: true });
      [-1, 1].forEach((k) => { P.caixa(s.L + 0.03, 0.014, 0.015, 0, -0.004, k * (s.L / 2 + 0.0075), ferro, { semArred: true }); P.caixa(0.015, 0.014, s.L, k * (s.L / 2 + 0.0075), -0.004, 0, ferro, { semArred: true }); });
      if (s.grelha) { P.caixa(s.L, 0.002, s.L, 0, 0.0002, 0, K.plastico(0x0b0a09, 1), { semArred: true }); for (let i = 0; i < 10; i++) P.caixa(0.018, 0.014, s.L, -s.L * 0.45 + i * s.L / 10, -0.0035, 0, ferro, { semArred: true }); P.caixa(s.L, 0.01, 0.018, 0, -0.002, 0, ferro, { semArred: true }); }
      else P.sub(0, -0.0035, 0, { parte: 'tampa378' }, (Q) => Q.caixa(s.L - 0.004, 0.012, s.L - 0.004, 0, 0, 0, conc, { semArred: true }));
    }
  }
  CC.reg('tampa-bueiro', { rotulo: 'Tampa de bueiro / poço de visita (ferro fundido, grelha, concreto)', icone: '⚫', cat: 'cidade', naoApoio: true, modelos: {
    redonda_60: { rotulo: 'Tampão redondo de ferro fundido Ø 60 cm classe D400 (NBR 10160) — esgoto', w: 0.72, d: 0.72, h: 0.02, build: (P, c) => tampaBueiro(P, c, { redonda: true, D: 0.6, texto: 'ESGOTO' }) },
    redonda_agua: { rotulo: 'Tampão Ø 60 cm — águas pluviais', w: 0.72, d: 0.72, h: 0.02, build: (P, c) => tampaBueiro(P, c, { redonda: true, D: 0.6, texto: 'ÁGUAS PLUVIAIS' }) },
    grelha_quadrada: { rotulo: 'Grelha quadrada de ferro fundido 60 × 60 cm (boca de lobo)', w: 0.72, d: 0.72, h: 0.02, build: (P, c) => tampaBueiro(P, c, { L: 0.6, grelha: true }) },
    concreto_quadrada: { rotulo: 'Tampa de concreto 60 × 60 cm (caixa de inspeção)', w: 0.72, d: 0.72, h: 0.02, build: (P, c) => tampaBueiro(P, c, { L: 0.6 }) },
  } });

  /* ═════════ 13. GRADIL DE PROTEÇÃO DE PEDESTRES E DEFENSA METÁLICA ═════════ */
  function gradil(P, c, s) {
    const { K } = c, tinta = K.pintado ? K.pintado(s.cor || 0xf59e0b) : K.plastico(s.cor || 0xf59e0b, 0.5), L = s.L;
    if (s.defensa) {
      const galv = K.metal(0xb8bdc4, 0.35);
      [-L / 2 + 0.05, 0, L / 2 - 0.05].forEach((x) => P.caixa(0.1, s.H, 0.05, x, s.H / 2, 0, galv, { semArred: true }));   /* postes (perfil C 150 × 75 aprox.) */
      P.caixa(L, 0.31, 0.012, 0, s.H - 0.2, 0.05, galv, { semArred: true });   /* lâmina em W (aprox.) */
      [0.08, 0, -0.08].forEach((dy, i) => P.caixa(L, 0.03, 0.04, 0, s.H - 0.2 + dy, 0.06 + (i === 1 ? 0.025 : 0), galv, { semArred: true }));
      [0.06, 0.28].forEach((y) => P.caixa(0.01, 0.05, 0.002, L / 2 - 0.3, s.H - y, 0.08, K.emissor ? K.emissor(0xffffff) : galv));   /* refletivos */
      return;
    }
    [-L / 2, L / 2].forEach((x) => P.cil(0.025, 0.025, s.H, x, s.H / 2, 0, tinta, { seg: 12 }));
    [s.H - 0.02, 0.15].forEach((y) => P.cil(0.02, 0.02, L, 0, y, 0, tinta, { rz: Math.PI / 2, seg: 10 }));
    for (let x = -L / 2 + 0.12; x < L / 2 - 0.05; x += 0.12) P.cil(0.008, 0.008, s.H - 0.17, x, (s.H + 0.15) / 2 - 0.01, 0, tinta, { seg: 8 });
    if (s.base) [-L / 2, L / 2].forEach((x) => P.caixa(0.3, 0.08, 0.15, x, 0.04, 0, K.plastico(0x6b7280, 0.9)));
  }
  CC.reg('gradil-pedestre', { rotulo: 'Gradil de proteção de pedestres e defensa metálica', icone: '🚧', cat: 'cidade', modelos: {
    gradil_2m: { rotulo: 'Gradil tubular de calçada 2,0 × 1,1 m (amarelo, chumbado)', w: 2.05, d: 0.06, h: 1.1, build: (P, c) => gradil(P, c, { L: 2, H: 1.1 }) },
    gradil_movel: { rotulo: 'Gradil móvel de contenção 2,0 × 1,1 m com pés de concreto', w: 2.3, d: 0.15, h: 1.1, build: (P, c) => gradil(P, c, { L: 2, H: 1.1, base: true, cor: 0xd1d5db }) },
    defensa_4m: { rotulo: 'Defensa metálica semimaleável (lâmina "W", NBR 6971) — módulo de 4 m, altura 75 cm', w: 4, d: 0.15, h: 0.75, build: (P, c) => gradil(P, c, { L: 4, H: 0.75, defensa: true }) },
  } });

  /* ═════════ 14. FRUTEIRA E ESCORREDOR DE LOUÇA ═════════ */
  function fruteira(P, c, s) {
    const { K } = c, mat = s.metal ? (K.cromo ? K.cromo(0xd4d8dc) : K.metal(0xd4d8dc, 0.2)) : K.plastico(s.cor || 0xef4444, 0.35);
    const andares = s.andares || 1;
    for (let a = 0; a < andares; a++) {
      const y = 0.03 + a * 0.22, R = s.R * (1 - a * 0.15);
      if (s.metal) { for (let i = 0; i < 12; i++) { const ang = i / 12 * TAU; P.tuboDobrado([[0, y, 0], [Math.cos(ang) * R * 0.6, y, Math.sin(ang) * R * 0.6], [Math.cos(ang) * R, y + 0.07, Math.sin(ang) * R]], 0.0022, mat); } P.toro(R, 0.003, 0, y + 0.07, 0, mat, { rx: Math.PI / 2, seg: 32 }); P.toro(R * 0.5, 0.0025, 0, y + 0.02, 0, mat, { rx: Math.PI / 2, seg: 24 }); }
      else torno(P, [[0.001, y], [R * 0.6, y], [R, y + 0.07], [R * 1.02, y + 0.075]], 0, 0, 0, mat, { seg: 36 });
      /* frutas */
      [[0xdc2626, 0.035], [0xf59e0b, 0.04], [0x84cc16, 0.03], [0xf97316, 0.037]].forEach(([cor, r], i) => P.esfera(r, Math.cos(i * 1.7) * R * 0.45, y + r + (s.metal ? 0.002 : 0), Math.sin(i * 1.7) * R * 0.45, K.plastico(cor, 0.45)));
    }
    if (andares > 1) P.cil(0.006, 0.006, 0.26 * andares, 0, 0.13 * andares, 0, mat, { seg: 10 });
    else if (s.metal) P.cil(0.05, 0.06, 0.03, 0, 0.015, 0, mat, { seg: 20 });
  }
  CC.reg('fruteira', { rotulo: 'Fruteira (de metal aramado e de plástico)', icone: '🍇', cat: 'cozinha', modelos: {
    metal_1: { rotulo: 'Fruteira de mesa de arame cromado Ø 30 cm', w: 0.32, d: 0.32, h: 0.12, build: (P, c) => fruteira(P, c, { R: 0.15, metal: true }) },
    metal_2: { rotulo: 'Fruteira de arame 2 andares (h 48 cm)', w: 0.32, d: 0.32, h: 0.52, build: (P, c) => fruteira(P, c, { R: 0.15, metal: true, andares: 2 }) },
    plastico: { rotulo: 'Fruteira de plástico Ø 28 cm', w: 0.3, d: 0.3, h: 0.12, build: (P, c) => fruteira(P, c, { R: 0.14, cor: 0xef4444 }) },
  } });
  /* [316ª] "No escorredor de louça, o prato está posicionado 90 graus do que deveria. Deve ser possível colocar e tirar itens. Ter algumas
     coisas ali deve ser só de exemplo, assim como o objeto mural que tem um exemplo de como fica com coisas nele."
     Os pratos agora ficam EM PÉ entre as divisórias (plano YZ, levemente inclinados), não atravessados. O escorredor tem ENCAIXES
     (pratos, copos/xícaras/canecas de boca para baixo e talheres no porta-talheres); obj.escorredor316 = { itens: { idEncaixe: { tipo, modelo } } }.
     Sem esse campo, aparece a louça de EXEMPLO (4 pratos, 1 copo e 1 garfo) — no painel: "Esvaziar" ou "Louça de exemplo". No 3D: E num item
     pega o item (vai para a mão); com prato/copo/xícara/caneca/talher na mão, mirar um encaixe livre do escorredor e E coloca. */
  const EXEMPLO_ESC316 = { p1: { tipo: 'prato', modelo: 'raso' }, p2: { tipo: 'prato', modelo: 'raso' }, p3: { tipo: 'prato', modelo: 'raso' }, p4: { tipo: 'prato', modelo: 'raso' }, c0: { tipo: 'copo', modelo: 'americano' }, t0: { tipo: 'talher', modelo: 'garfo' } };
  const GRUPO_ESC316 = { prato: 'prato', pires: 'prato', copo: 'copo', xicara: 'copo', caneca: 'copo', talher: 'talher' };
  function encaixesEsc(s) {
    const W = s.W, D = s.D, l = [];
    if (s.plastico) { for (let i = 0; i < 6; i++) l.push({ id: 'p' + i, g: 'prato', x: -W * 0.4 + (i + 0.5) * W * 0.11, y: 0.025, z: 0 }); return l; }
    for (let i = 0; i < 8; i++) l.push({ id: 'p' + i, g: 'prato', x: -W * 0.4 + (i + 0.5) * W * 0.065, y: 0.04, z: -D * 0.05 });
    [[0.2, -0.3], [0.2, 0.02], [0.4, -0.3]].forEach(([fx, fz], i) => l.push({ id: 'c' + i, g: 'copo', x: W * fx, y: 0.043, z: D * fz }));
    for (let i = 0; i < 4; i++) l.push({ id: 't' + i, g: 'talher', x: W * 0.36 + (i % 2 ? 0.018 : -0.018), y: 0.045, z: D * 0.28 + (i < 2 ? -0.018 : 0.018) });
    return l;
  }
  function itensEsc(o) { const e = o && o.escorredor316; return e && e.itens ? e.itens : EXEMPLO_ESC316; }
  /** pose de um item no encaixe (local do escorredor): posição da ORIGEM do desenho do item + giro */
  function poseEsc(e, tipo, modelo) {
    const d = OD.REG[tipo], md = d && d.modelos[modelo] || {};
    if (e.g === 'prato') { const R = (md.w || 0.26) / 2; return { x: e.x, y: e.y + R, z: e.z, rx: 0, rz: Math.PI / 2 - 0.16 }; }   /* em pé, inclinado 9° */
    if (e.g === 'copo') return { x: e.x, y: e.y + (md.h || 0.09), z: e.z, rx: Math.PI, rz: 0 };   /* de boca para baixo */
    return { x: e.x, y: e.y + (md.d || 0.2) / 2, z: e.z, rx: -Math.PI / 2, rz: 0 };   /* talher em pé, cabo para baixo */
  }
  function desenharItensEsc(P, c, s) {
    const o = c.obj || {}, its = itensEsc(o);
    encaixesEsc(s).forEach((e) => {
      const it = its[e.id]; if (!it) return; const d = OD.REG[it.tipo]; if (!d) return; const mid = d.modelos[it.modelo] ? it.modelo : d.padrao, md = d.modelos[mid]; if (!md || !md.build) return;
      const p = poseEsc(e, it.tipo, mid);
      P.sub(p.x, p.y, p.z, { rx: p.rx, rz: p.rz, parte: 'esc316:' + e.id }, (Q) => { try { md.build(Q, Object.assign({}, c, { g: null, W: md.w, D: md.d, H: md.h, obj: { id: (o.id || 'esc') + '_' + e.id, tipo: it.tipo, modelo: mid } })); } catch (er) { /* item que não monta fora do lugar: pula */ } });
    });
  }
  function escorredor(P, c, s) {
    const { K } = c, aco = K.cromo ? K.cromo(0xd4d8dc) : K.metal(0xd4d8dc, 0.2), W = s.W, D = s.D;
    P.caixa(W + 0.02, 0.02, D + 0.02, 0, 0.01, 0, K.plastico(s.bandeja || 0xe5e7eb, 0.4), { r: 0.008 });   /* bandeja */
    if (s.plastico) {
      /* [316ª] cuba oca (fundo + 4 paredes) — antes era um bloco maciço */
      const pl = K.plastico(0xf8fafc, 0.45), e = 0.004;
      P.caixa(W, e, D, 0, 0.022, 0, pl); [-1, 1].forEach((k) => { P.caixa(W, 0.1, e, 0, 0.07, k * (D / 2 - e / 2), pl, { r: 0.002 }); P.caixa(e, 0.1, D - 2 * e, k * (W / 2 - e / 2), 0.07, 0, pl, { r: 0.002 }); });
      for (let i = 0; i < 8; i++) P.caixa(0.004, 0.08, D * 0.8, -W * 0.4 + i * W * 0.11, 0.065, 0, K.plastico(0xe2e8f0, 0.4));
      if (s.tampa) P.sub(0, 0.12, -D / 2, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.7, rotulos: ['abrir a tampa do escorredor', 'fechar a tampa do escorredor'] } }, (Q) => {
        const v = K.vidro(0xf1f5f9); Q.caixa(W + 0.005, 0.003, D + 0.005, 0, 0.2, D / 2, v); [-1, 1].forEach((k) => { Q.caixa(W + 0.005, 0.2, 0.003, 0, 0.1, D / 2 + k * (D / 2 + 0.001), v); Q.caixa(0.003, 0.2, D, k * (W / 2 + 0.001), 0.1, D / 2, v); });
      });
      desenharItensEsc(P, c, s); return;
    }
    [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]].forEach(([x, z]) => P.cil(0.003, 0.003, 0.2, x, 0.12, z, aco, { seg: 8 }));
    [0.04, 0.2].forEach((y) => { P.cil(0.0025, 0.0025, W, 0, y, -D / 2, aco, { rz: Math.PI / 2, seg: 6 }); P.cil(0.0025, 0.0025, W, 0, y, D / 2, aco, { rz: Math.PI / 2, seg: 6 }); P.cil(0.0025, 0.0025, D, -W / 2, y, 0, aco, { rx: Math.PI / 2, seg: 6 }); P.cil(0.0025, 0.0025, D, W / 2, y, 0, aco, { rx: Math.PI / 2, seg: 6 }); });
    for (let i = 0; i < 6; i++) P.cil(0.002, 0.002, W, 0, 0.04, -D / 2 + (i + 1) * D / 7, aco, { rz: Math.PI / 2, seg: 6 });   /* [316ª] grelha do fundo (os copos apoiam nela) */
    for (let i = 0; i < 9; i++) { const x = -W * 0.4 + i * W * 0.065; P.tuboDobrado([[x, 0.04, -D / 2], [x, 0.16, -D * 0.1], [x, 0.04, D * 0.2]], 0.002, aco); }   /* divisórias dos pratos (os pratos ficam ENTRE elas) */
    /* porta-talheres aramado (aberto em cima) */
    { const xt = W * 0.36, zt = D * 0.28; [-1, 1].forEach((k) => { P.caixa(0.08, 0.1, 0.002, xt, 0.09, zt + k * 0.04, aco, { semArred: true }); P.caixa(0.002, 0.1, 0.08, xt + k * 0.04, 0.09, zt, aco, { semArred: true }); }); P.caixa(0.08, 0.002, 0.08, xt, 0.041, zt, aco, { semArred: true }); }
    desenharItensEsc(P, c, s);
  }
  CC.reg('escorredor-louca', { rotulo: 'Escorredor de louça (aramado de inox e de plástico)', icone: '🍽️', cat: 'cozinha',
    painelExtra: (o) => { const its = itensEsc(o), n = Object.keys(its).length; return '<div class="map-panel-section"><div class="map-panel-section-title">🍽️ Louça no escorredor</div><div style="font-size:11.5px;opacity:.8;margin-bottom:4px">' + (o.escorredor316 ? n + ' item(ns) colocado(s).' : 'Mostrando a louça de EXEMPLO (' + n + ' itens).') + ' No 3D: E num item pega; com prato, copo, xícara, caneca ou talher na mão, E num encaixe livre coloca.</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn secondary sm" id="esc316-vazio">🧽 Esvaziar</button><button type="button" class="btn secondary sm" id="esc316-ex">🍽️ Louça de exemplo</button></div></div>'; },
    wireExtra: (p, o, ctx, salvar) => { const a = p.querySelector('#esc316-vazio'), b = p.querySelector('#esc316-ex'); if (a) a.onclick = () => salvar({ escorredor316: { itens: {} } }); if (b) b.onclick = () => salvar({ escorredor316: null }); },
    modelos: {
    inox: { rotulo: 'Escorredor de louça aramado cromado 45 × 33 cm — 8 pratos, 3 copos e porta-talheres, com bandeja', w: 0.47, d: 0.35, h: 0.22, build: (P, c) => escorredor(P, c, { W: 0.45, D: 0.33 }) },
    plastico: { rotulo: 'Escorredor de plástico com bandeja 40 × 30 cm — 6 pratos', w: 0.42, d: 0.32, h: 0.15, build: (P, c) => escorredor(P, c, { W: 0.4, D: 0.3, plastico: true }) },
    plastico_tampa: { rotulo: 'Escorredor de plástico com tampa transparente (abre com E) — 6 pratos', w: 0.42, d: 0.32, h: 0.33, build: (P, c) => escorredor(P, c, { W: 0.4, D: 0.3, plastico: true, tampa: true }) },
  } });
  const SPEC_ESC316 = { inox: { W: 0.45, D: 0.33 }, plastico: { W: 0.4, D: 0.3, plastico: true }, plastico_tampa: { W: 0.4, D: 0.3, plastico: true } };
  (function instalarEsc316() {
    const I = window.Interacao, M = window.MaoItens; if (!I || !I.registrar || !M || !M.registrarAlvos) { setTimeout(instalarEsc316, 500); return; }
    if (I._esc316) return; I._esc316 = true;
    const V3 = () => window.View3D;
    const gravar = (o, itens) => { if (CC.gravarObj) CC.gravarObj(o, { escorredor316: { itens } }); else o.escorredor316 = { itens }; };
    I.registrar({ id: 'escorredor-316', prioridade: 33, alvo(m, view) {
      const o = m.obj; if (!o || o.tipo !== 'escorredor-louca' || !m.parte || m.parte.indexOf('esc316:') !== 0 || m.dist > 2.6 || M.segurando()) return null;
      const id = m.parte.slice(7), its = Object.assign({}, itensEsc(o)), it = its[id]; if (!it) return null;
      const nm = (OD.REG[it.tipo] && OD.REG[it.tipo].modelos[it.modelo] && OD.REG[it.tipo].modelos[it.modelo].rotulo) || it.tipo;
      return { rotulo: 'pegar ' + nm.split(' — ')[0].toLowerCase(), executar: () => {
        delete its[id]; gravar(o, its);
        M.segurar(view || V3(), it.tipo, { modelo: it.modelo }, { desfazer: () => { const a = Object.assign({}, itensEsc(o)); a[id] = it; gravar(o, a); } });
      } };
    } });
    M.registrarAlvos((view, tipo) => {
      const g = GRUPO_ESC316[tipo]; if (!g) return [];
      const eng = view && view._engine; if (!eng || !eng._group) return []; const T = eng.THREE, out = [];
      (eng._group.children || []).forEach((root) => {
        const o = root.userData && root.userData.objRef; if (!o || o.tipo !== 'escorredor-louca') return;
        const sp = SPEC_ESC316[o.modelo] || SPEC_ESC316.inox, its = itensEsc(o);
        if (sp.plastico && o.modelo === 'plastico_tampa' && !(o.abertos && o.abertos.tampa)) return;   /* tampa fechada */
        root.updateMatrixWorld(true); const qr = root.getWorldQuaternion(new T.Quaternion());
        encaixesEsc(sp).forEach((e) => {
          if (e.g !== g || its[e.id]) return;
          const mao = window.MaoItens && MaoItens._m, modelo = (mao && mao.dados && mao.dados.modelo) || null, p = poseEsc(e, tipo, modelo || (OD.REG[tipo] && OD.REG[tipo].padrao));
          const centro = root.localToWorld(new T.Vector3(e.x, e.y + (g === 'prato' ? 0.08 : 0.05), e.z));
          const q = qr.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(p.rx, 0, p.rz)));
          out.push({ w: centro, pos: root.localToWorld(new T.Vector3(p.x, p.y, p.z)), q, rotulo: 'escorredor', acao: 'Pôr no escorredor', encaixar: (d) => { const a = Object.assign({}, itensEsc(o)); a[e.id] = { tipo, modelo: d.modelo }; gravar(o, a); } });
        });
      });
      return out;
    });
  })();

  /* ═════════ 15. CESTO DE ROUPA (modelos a mais) ═════════ */
  (function cestosExtras() {
    const d = OD.REG['cesto-roupas']; if (!d) { setTimeout(cestosExtras, 800); return; }
    if (d.modelos.dobravel_tecido) return;
    d.modelos.dobravel_tecido = { rotulo: 'Cesto de roupas dobrável de tecido com aro de arame 40 × 55 cm', w: 0.42, d: 0.42, h: 0.56, build: (P, c) => { const { K } = c, tec = K.tecido ? K.tecido(0x94a3b8) : K.plastico(0x94a3b8, 0.95); P.torno(window.ParedeOca316 ? ParedeOca316([[0.18, 0], [0.2, 0.55]], 0.003) : [[0.18, 0], [0.2, 0.55]], 0, 0, 0, tec, { seg: 28 });   /* [316ª] parede com as duas faces (oca por dentro) */ P.toro(0.2, 0.004, 0, 0.55, 0, K.metal(0x4b5563, 0.4), { rx: Math.PI / 2, seg: 28 }); [-1, 1].forEach((k) => P.toro(0.04, 0.008, k * 0.2, 0.5, 0, tec, { ry: Math.PI / 2, arco: Math.PI, seg: 12 })); P.cil(0.18, 0.18, 0.01, 0, 0.005, 0, tec, { seg: 28 }); } };
    d.modelos.retangular_alcas = { rotulo: 'Cesto de roupas retangular de plástico com alças 60 L (50 × 35 × 60 cm)', w: 0.5, d: 0.35, h: 0.62, build: (P, c) => { const { K } = c, pl = K.plastico(0x0ea5e9, 0.4); /* [316ª] oco de verdade: fundo + 4 paredes de 6 mm (antes era um bloco maciço — ao abrir a tampa não havia interior) */ const e = 0.006; P.caixa(0.5, e, 0.35, 0, e / 2, 0, pl, { r: 0.002 }); [-1, 1].forEach((k) => { P.caixa(0.5, 0.58, e, 0, 0.29, k * (0.175 - e / 2), pl, { r: 0.002 }); P.caixa(e, 0.58, 0.35 - 2 * e, k * (0.25 - e / 2), 0.29, 0, pl, { r: 0.002 }); }); P.caixa(0.46, 0.003, 0.31, 0, e + 0.0015, 0, K.plastico(0x0369a1, 0.6)); for (let i = 0; i < 6; i++) P.caixa(0.06, 0.18, 0.002, -0.2 + i * 0.08, 0.32, 0.176, K.plastico(0x075985, 0.6)); P.sub(0, 0.592, -0.178, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.6, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => Q.caixa(0.51, 0.025, 0.36, 0, 0, 0.178, pl, { r: 0.01 }));   /* dobradiça na borda de trás */ } };
  })();

  /* ═════════ 16. CANETA DE TUBO TRANSPARENTE (tampa removível, escreve de verdade) ═════════ */
  function canetaCristal(P, c, s) {
    const { K, T, obj } = c, L = 0.149, sem = !!(obj && obj.canetaSemTampa), tinta = K.plastico(s.cor, 0.3);
    /* corpo sextavado transparente (poliestireno cristal) */
    const g = new T.CylinderGeometry(0.0041, 0.0041, L * 0.82, 6); g.rotateZ(Math.PI / 2); P.add(g, K.vidro(0xf1f5f9), -0.008, 0.0045, 0);
    P.cil(0.0011, 0.0011, L * 0.72, -0.01, 0.0045, 0, tinta, { rz: Math.PI / 2, seg: 8 });   /* carga (tubo de tinta) */
    P.cil(0.0024, 0.0016, 0.012, L * 0.43, 0.0045, 0, K.plastico(0xfafafa, 0.5), { rz: -Math.PI / 2, seg: 10 });   /* ponteira branca */
    P.cil(0.0007, 0.0004, 0.003, L * 0.43 + 0.0075, 0.0045, 0, K.metal(0xd4d8dc, 0.2), { rz: -Math.PI / 2, seg: 8 });   /* esfera de tungstênio (1,0 mm) */
    P.cil(0.0036, 0.0036, 0.008, -L * 0.42, 0.0045, 0, tinta, { rz: Math.PI / 2, seg: 10 });   /* tampinha de trás (tampão) */
    if (!sem) P.sub(L * 0.36, 0.0045, 0, { parte: 'tampa' }, (Q) => { Q.cil(0.0047, 0.0047, 0.045, 0, 0, 0, tinta, { rz: Math.PI / 2, seg: 14 }); Q.caixa(0.035, 0.0015, 0.0026, -0.006, 0.0055, 0, tinta); Q.esfera(0.0018, 0.022, 0, 0, tinta); });
  }
  (function canetasExtras() {
    const d = OD.REG.caneta; if (!d) { setTimeout(canetasExtras, 800); return; }
    if (d.modelos.tubo_azul) return;
    [['tubo_azul', 'azul', 0x1d4ed8], ['tubo_preta', 'preta', 0x111111], ['tubo_vermelha', 'vermelha', 0xc62828], ['tubo_verde', 'verde', 0x15803d]].forEach(([k, n, cor]) => {
      d.modelos[k] = { rotulo: 'Caneta de tubo transparente sextavado ' + n + ' 1,0 mm (tampa removível, escreve de verdade)', info: 'E na tampa (ou R com ela na mão) tira/põe a tampa; destampada, mire uma folha de papel e "✍️ Escrever".', w: 0.15, d: 0.012, h: 0.01, build: (P, c) => canetaCristal(P, c, { cor }), corTinta: '#' + cor.toString(16).padStart(6, '0') };
    });
  })();
  const corTinta = (dados) => { const m = OD.REG.caneta && OD.REG.caneta.modelos[dados && dados.modelo] || {}; return m.corTinta || (/vermelh/.test(dados && dados.modelo || '') ? '#c62828' : /pret/.test(dados && dados.modelo || '') ? '#111111' : '#1d4ed8'); };
  /** prancheta para escrever: a folha atual (conteúdo) + o traço do mouse/dedo, na cor da tinta. Ao concluir, vira o conteúdo do objeto. */
  function escrever(alvo, cor, aoConcluir) {
    const W = 840, H = Math.round(W * (alvo.tipo === 'folha-papel' ? 297 / 210 : (+alvo.altura || 1) / Math.max(0.1, +alvo.largura || 1.4)));
    const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;z-index:10600;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;font:13px system-ui';
    f.innerHTML = '<div style="background:#f8fafc;border-radius:12px;padding:10px;max-width:96vw;max-height:94vh;display:flex;flex-direction:column;gap:8px"><div style="display:flex;gap:8px;align-items:center"><b>✍️ Escrevendo em: ' + String(alvo.nome || alvo.tipo).replace(/</g, '&lt;') + '</b><span style="flex:1"></span><span style="font-size:12px;opacity:.7">tinta</span><span style="width:18px;height:18px;border-radius:50%;background:' + cor + '"></span><button data-b="desfazer">↶ Desfazer traço</button><button data-b="ok" style="font-weight:700">✔ Pronto</button><button data-b="x">Cancelar</button></div><canvas style="background:#fff;border:1px solid #cbd5e1;border-radius:6px;touch-action:none;max-width:92vw;max-height:80vh;cursor:crosshair"></canvas></div>';
    document.body.appendChild(f); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    const cv = f.querySelector('canvas'); cv.width = W; cv.height = Math.min(1600, H); const g = cv.getContext('2d');
    const base = alvo.conteudo && alvo.conteudo.dataUrl; const tracos = []; let atual = null;
    const pintarBase = (fim) => { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); if (base) { const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, cv.width, cv.height); redesenhar(); if (fim) fim(); }; im.src = base; } else redesenhar(); };
    const redesenhar = () => { g.strokeStyle = cor; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round'; tracos.forEach((t) => { g.beginPath(); t.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }); };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); atual = [pos(e)]; tracos.push(atual); });
    cv.addEventListener('pointermove', (e) => { if (!atual) return; const p = pos(e), q = atual[atual.length - 1]; atual.push(p); g.strokeStyle = cor; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(p[0], p[1]); g.stroke(); });
    const fim = () => { atual = null; }; cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
    f.querySelector('[data-b="desfazer"]').onclick = () => { tracos.pop(); pintarBase(); };
    f.querySelector('[data-b="x"]').onclick = () => f.remove();
    f.querySelector('[data-b="ok"]').onclick = () => { const url = cv.toDataURL('image/png'); f.remove(); aoConcluir({ dataUrl: url, resolucao: cv.width }); };
    ['keydown', 'keyup'].forEach((t) => f.addEventListener(t, (e) => e.stopPropagation()));
    pintarBase();
  }
  function gravarObj(o, patch) { if (CC.gravarObj) CC.gravarObj(o, patch); else Object.assign(o, patch); }
  (function ganchos() {
    const I = window.Interacao, M = window.MaoItens;
    if (!I || !I.registrar || !M || !M.registrarAlvos || !M.registrarTeclaR) { setTimeout(ganchos, 600); return; }
    if (I._caneta314) return; I._caneta314 = true;
    /* no cenário: E na tampa */
    I.registrar({ id: 'caneta-tampa-314', prioridade: 34, alvo(m) { const o = m.obj; if (!o || o.tipo !== 'caneta' || m.dist > 2.5 || !/^tubo_/.test(OD.modeloDe(o))) return null; if (m.parte === 'tampa' || o.canetaSemTampa) return { rotulo: o.canetaSemTampa ? 'tampar a caneta' : 'tirar a tampa da caneta', executar: () => gravarObj(o, { canetaSemTampa: !o.canetaSemTampa }) }; return null; } });
    /* na mão: R tira/põe a tampa */
    M.registrarTeclaR('caneta', (dados) => { const sem = !dados.canetaSemTampa; toast(sem ? '🖊️ Tampa tirada: mire uma folha de papel ou um mural e "✍️ Escrever".' : '🖊️ Caneta tampada (não escreve).'); return Object.assign({}, dados, { canetaSemTampa: sem }); });
    /* na mão, destampada: escrever numa folha de papel ou mural */
    const ESCREVE = /^(folha-papel|mural|caderno|bloco)/;   /* papel (o quadro branco tem o pincel próprio — quadro-escrita.js) */
    M.registrarAlvos((view, tipo, mao) => {
      if (tipo !== 'caneta' || !mao || !mao.dados) return [];
      const T = view._engine && view._engine.THREE, map = view._map, cam = view._camera; if (!T || !map || !cam) return [];
      const out = [], H = map.alturaPiso || 2.8;
      (map.objects || []).forEach((o) => {
        if (!ESCREVE.test(o.tipo || '') || Math.hypot(o.x - cam.x, o.y - cam.z) > 1.6) return;
        const y = (o.piso || 0) * H + (+o.elevacao || 0) + (o.tipo === 'folha-papel' ? 0.002 : (+o.altura || 1) / 2);
        out.push({ w: new T.Vector3(o.x, y, o.y), q: new T.Quaternion(), livre: true, manter: true, rotulo: o.nome || o.tipo,
          acao: mao.dados.canetaSemTampa || !/^tubo_/.test(mao.dados.modelo || '') ? '✍️ Escrever em ' + (o.nome || o.tipo) : '🖊️ Tampada — R tira a tampa para escrever',
          encaixar: () => {
            if (/^tubo_/.test(mao.dados.modelo || '') && !mao.dados.canetaSemTampa) { toast('🖊️ A caneta está tampada: aperte R para tirar a tampa.'); return null; }
            escrever(o, corTinta(mao.dados), (conteudo) => {
              if (window.OfficeSuite && OfficeSuite.gravarObjeto) OfficeSuite.gravarObjeto(o, { conteudo }); else gravarObj(o, { conteudo });
              toast('✍️ Escrito em ' + (o.nome || o.tipo) + '.');
            });
            return null;
          } });
      });
      return out;
    });
  })();

  /* ═════════ DOCUMENTAÇÃO ═════════ */
  const DOCS = {
    'adaptador-tomada': { r: 'Adaptadores de tomada: do padrão brasileiro (NBR 14136, pinos redondos de 4 mm/10 A ou 4,8 mm/20 A, com terra no meio) para o antigo/universal e vice-versa, o "T" (benjamim) e o universal de viagem.', u: 'Objeto de mão (E pega). Os modelos mostram os pinos e os furos de cada padrão.', m: 'NBR 14136: pinos Ø 4,0 mm (10 A) e Ø 4,8 mm (20 A), 19 mm de comprimento, distância de 19 mm entre fase e neutro; tomada com rebaixo sextavado (proteção contra toque). Padrão antigo: pinos chatos 6,3 × 1,5 mm (NEMA 1-15) ou redondos de 4 mm sem rebaixo. Adaptadores devem ter certificação do Inmetro; o "T" soma a corrente das 3 saídas (máx. 10 A). Ligar aparelho de 20 A em tomada de 10 A é proibido (aquece).', fontes: ['ABNT NBR 14136 — Plugues e tomadas para uso doméstico', 'Inmetro — Portaria de certificação de plugues, tomadas e adaptadores: https://www.gov.br/inmetro'] },
    'adaptador-video': { r: 'Adaptadores e conversores de vídeo: HDMI ↔ VGA, DVI ↔ VGA, HDMI ↔ DVI, DisplayPort → HDMI, Mini DisplayPort → VGA, USB-C → HDMI e HDMI ↔ AV (RCA).', u: 'Objeto de mão. Passivo = só muda o formato do conector (o sinal já é o mesmo: DVI-I↔VGA usa os pinos analógicos; HDMI↔DVI-D é o mesmo TMDS); ativo = tem um chip que converte digital ↔ analógico (precisa de energia USB).', m: 'Cascas: HDMI tipo A 14 × 4,55 mm; DisplayPort 16,1 × 4,8 mm; Mini DP 7,5 × 4,6 mm; USB-C 8,25 × 2,4 mm; VGA (DE-15) e DVI com parafusos 4-40. VGA leva RGB analógico + H/V sync; DVI-D/HDMI levam TMDS digital (HDMI acrescenta áudio e CEC); DP usa pacotes (DP++ permite adaptador passivo para HDMI).', fontes: ['HDMI Specification (HDMI Licensing): https://www.hdmi.org/spec', 'VESA DisplayPort Standard: https://vesa.org/displayport-developer/', 'Digital Visual Interface (DDWG 1.0)'] },
    cadeado: { r: 'Cadeado de latão, de haste longa e de segredo.', u: 'E na haste abre/fecha (a haste sobe). Objeto de mão.', m: 'Tamanhos de mercado pela largura do corpo: 20, 25, 30, 40, 50 mm; haste de aço cementado (Ø 3,5 a 8 mm). Segredo: 4 anéis numerados (10 000 combinações).', fontes: ['Catálogos de cadeados (latão maciço, 20–60 mm)'] },
    'garrafa-agua': { r: 'Garrafa de água: PET de água mineral (500 mL e 1,5 L), squeeze, térmica de inox e de vidro.', u: 'Recipiente com líquido (mão: encher na torneira/pia, despejar, R esvazia).', m: 'PET 500 mL: Ø ~6,5 × 21 cm, gargalo PCO 1881 (28 mm); 1,5 L: Ø ~9 × 32 cm. Inox de parede dupla com vácuo mantém a temperatura por horas.', fontes: ['PCO 1881 — gargalo de garrafas PET'] },
    'filtro-agua': { r: 'Filtro de água de barro (talha), misto (barro + plástico), todo de plástico e purificador de parede.', u: 'E na torneirinha: água filtrada.', m: 'A talha de barro tem 2 potes: o de cima recebe a água, que atravessa as VELAS cerâmicas (porosas, com carvão ativado e prata coloidal) e cai no de baixo. O barro "sua": a evaporação nos poros resfria a água alguns graus. Capacidades comuns: 4 a 10 L, 2 ou 3 velas (~1 L/h cada). Norma: ABNT NBR 16098 (aparelhos para melhoria da qualidade da água).', fontes: ['ABNT NBR 16098', 'Filtro de barro (Wikipedia): https://pt.wikipedia.org/wiki/Filtro_de_barro'] },
    'fita-adesiva': { r: 'Fitas adesivas: transparente (BOPP com adesivo acrílico) e crepe (papel crepado com adesivo de borracha), em rolos de núcleo de 1" e 3".', u: 'Objeto de mão.', m: 'Transparente 12 mm × 30/33 m (núcleo 25 mm); empacotamento 45/48 mm × 45/100 m (núcleo 76 mm); crepe 18, 24 e 48 mm × 50 m.' },
    'midia-disco': { r: 'Discos ópticos de 120 mm: CD, DVD e Blu-ray, sozinhos ou nas caixas.', u: 'Objeto de mão.', m: 'Todos com Ø 120 mm × 1,2 mm e furo de 15 mm. CD: laser 780 nm, trilha de 1,6 µm, 700 MB/80 min. DVD: 650 nm, 0,74 µm, 4,7 GB por camada. Blu-ray: 405 nm (azul-violeta), 0,32 µm, 25 GB por camada. Caixas: jewel case 142 × 125 × 10,4 mm; DVD (Amaray) 190 × 135 × 14 mm; Blu-ray 171 × 135 × 11 mm.', fontes: ['ECMA-130 (CD-ROM)', 'ECMA-267 (DVD)', 'Blu-ray Disc Association — White Paper: https://www.blu-raydisc.info'] },
    'fita-cassete': { r: 'Fitas magnéticas: cassete compacta (K7, áudio) e VHS (vídeo doméstico).', u: 'Objeto de mão.', m: 'Cassete compacta (Philips, 1963): 100,4 × 63,8 × 12 mm, fita de 3,81 mm a 4,76 cm/s, C-60 = 30 min por lado. VHS (JVC, 1976): 187 × 103 × 25 mm, fita de 12,65 mm, varredura helicoidal; T-120 = 2 h em SP.', fontes: ['IEC 60094 (cassete de áudio)', 'VHS (Wikipedia): https://en.wikipedia.org/wiki/VHS'] },
    'aparelho-cassete': { r: 'Aparelho cassete: tape deck de rack e gravador portátil.', u: 'E toca/para; E na porta abre o compartimento.', m: 'Deck de rack: 430 mm de largura (padrão de áudio), cabeçotes de gravação/reprodução e de apagamento, cabrestante (capstan) a 4,76 cm/s, redução de ruído Dolby B/C.' },
    legume: { r: 'Hortaliças e legumes: cebola, alho, cenoura, batata, aipim (mandioca) e couve-manteiga.', u: 'Objetos de mão.', m: 'Tamanhos médios de feira (classificação de hortifrúti): cebola Ø 6–8 cm, batata 80–150 g, cenoura 16–20 cm, raiz de aipim 25–40 cm.' },
    mercearia: { r: 'Mercearia: açúcar e farinha (1 kg), fermento químico (pote 100 g) e biológico (sachê 10 g), latas de milho e ervilha (200 g drenado ~170 g), azeitonas (vidro 200 g) e macarrão (500 g).', u: 'Objetos de mão.', m: 'Medidas das embalagens comuns no varejo brasileiro; marcas fictícias.' },
    'caixa-cabo-rede': { r: 'Caixa de cabo de rede U/UTP de 305 m (1000 pés) — Cat5e, Cat6 e Cat6 externo.', u: 'O cabo sai pelo furo (caixa "Reelex", sem torcer).', m: 'Caixa ~36 × 40 × 20,5 cm, 9–12 kg. Cat5e: 100 MHz; Cat6: 250 MHz (com cruzeta separando os pares). 4 pares, 24/23 AWG. Normas ANSI/TIA-568 e ISO/IEC 11801.', fontes: ['ANSI/TIA-568.2-D'] },
    'tampa-bueiro': { r: 'Tampas de bueiro e poços de visita: tampão redondo de ferro fundido, grelha de boca de lobo e tampa de concreto.', u: 'Fica no chão da rua/calçada.', m: 'Tampão Ø 60 cm, classe D400 (40 t de carga de ensaio) para vias; NBR 10160 (tampões e grelhas de ferro fundido dúctil). Redondo porque não cai pelo próprio buraco em nenhuma posição.', fontes: ['ABNT NBR 10160'] },
    'gradil-pedestre': { r: 'Gradil de proteção de pedestres (calçada) e defensa metálica semimaleável (rodovia).', u: 'Coloque ao longo da via.', m: 'Gradil tubular ~1,1 m de altura. Defensa metálica (NBR 6971/ABNT): lâmina em "W" de aço galvanizado, módulos de 4 m, postes a cada 2–4 m, altura ~75 cm.', fontes: ['ABNT NBR 6971 — Defensas metálicas'] },
    fruteira: { r: 'Fruteira de arame cromado (1 e 2 andares) e de plástico.', u: 'Decorativa (com frutas).' },
    'escorredor-louca': { r: 'Escorredor de louça aramado (inox/cromado) e de plástico, com bandeja.', u: 'Decorativo.', m: 'Aramados de 16 pratos ~45 × 33 cm; plásticos com tampa para guardar a louça seca.' },
  };
  function docs() {
    const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) return false;
    Object.keys(DOCS).forEach((k) => { if (!D[k]) D[k] = DOCS[k]; });
    if (D.caneta && !D.caneta._314) { D.caneta._314 = true; D.caneta.u = (D.caneta.u || '') + ' Modelos "tubo transparente": E na tampa (ou R na mão) tira/põe a tampa; destampada, mirando uma folha de papel ou um mural, "✍️ Escrever" abre a folha para escrever com o mouse — o desenho vira a textura do objeto, na cor da tinta.'; D.caneta.m = (D.caneta.m || '') + ' Caneta de tubo transparente: corpo sextavado de poliestireno cristal (149 mm), carga com tinta à base de óleo, ponta de latão com esfera de tungstênio de 1,0 mm, tampa ventilada (furo de segurança contra asfixia, ISO 11540) e tampão traseiro.'; }
    if (D['cesto-roupas'] && !D['cesto-roupas']._314) { D['cesto-roupas']._314 = true; D['cesto-roupas'].m = (D['cesto-roupas'].m || '') + ' Modelos de mercado: plástico vazado 45–60 L, vime, dobrável de tecido com aro de arame (40 × 55 cm) e retangular com alças e tampa (60 L).'; }
    return true;
  }
  if (!docs()) { const t = setInterval(() => { if (docs()) clearInterval(t); }, 600); setTimeout(() => clearInterval(t), 20000); }
  window.ObjetosCasaMidiaUrbano = { escrever, conector, disco, fitaMag, anel };
})();
