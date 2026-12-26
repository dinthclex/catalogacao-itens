/* =====================================================================================================================
 * js/objetos/od-alimentos.js — [280ª rodada, 23/10/2026] ALIMENTOS (todos vão para a mão e podem ser guardados na geladeira e na despensa)
 *
 *   • frutas: maçã (Ø 7,5 cm), banana (18 cm; avulsa e penca de 6), laranja (Ø 7,5 cm, casca com poros), pera (9 cm), mamão papaia (15 cm) e
 *     formosa (25 cm);
 *   • pães: pão francês (12 cm), pão de forma em pacote (500 g, 26 × 11 × 11 cm), bisnaguinhas;
 *   • leite longa vida 1 L (caixa 7 × 9,5 × 19,5 cm — também é recipiente: dá para despejar no copo);
 *   • pacotes (marcas fictícias): arroz 5 kg, feijão 1 kg, massa (espaguete e parafuso, 500 g), fubá para polenta 1 kg, café 500 g (tijolinho
 *     a vácuo), açúcar 1 kg e 5 kg, bolacha água e sal, bolacha doce (maisena), bolacha recheada;
 *   • chocolate em barra (90 g), doce de leite (pote 400 g), goiabada (bloco 300 g e lata cascão 600 g).
 * Medidas: embalagens padrão do varejo brasileiro. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, TAU = Math.PI * 2;

  // ─────────────────────────── FRUTAS ───────────────────────────
  function texFruta(K, chave, base, pinta) {
    return K.textura('fruta_' + chave, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = pinta[(Math.random() * pinta.length) | 0]; g.globalAlpha = 0.25 + Math.random() * 0.4; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } g.globalAlpha = 1; }, 128, 128, { roughness: 0.45 });
  }
  function fruta(P, c, tipo) {
    const { K, T } = c;
    if (tipo === 'maca') {
      P.torno([[0, 0.004], [0.02, 0.0], [0.034, 0.012], [0.038, 0.035], [0.034, 0.058], [0.02, 0.07], [0.008, 0.066], [0, 0.062]], 0, 0, 0, texFruta(K, 'maca', '#b3141c', ['#f2c14e', '#7a0a10', '#d6402a']), { seg: 28 });
      P.cil(0.0015, 0.0012, 0.018, 0.001, 0.07, 0, K.madeira(0x5a3a1a), { rz: 0.2, seg: 6 }); P.esfera(1, 0.008, 0.074, 0, K.planta(0x3f8f2f), { sx: 0.012, sy: 0.002, sz: 0.006, seg: 8 });
    } else if (tipo === 'laranja') {
      P.esfera(0.037, 0, 0.036, 0, texFruta(K, 'laranja', '#f08a1c', ['#d86a10', '#f7a83c', '#c25a08']), { seg: 28, segV: 18, sy: 0.96 });
      P.cil(0.004, 0.005, 0.004, 0, 0.072, 0, K.planta(0x5a7a2a), { seg: 6 });
    } else if (tipo === 'pera') {
      P.torno([[0, 0.003], [0.02, 0], [0.032, 0.018], [0.03, 0.04], [0.019, 0.062], [0.016, 0.08], [0.008, 0.09], [0, 0.09]], 0, 0, 0, texFruta(K, 'pera', '#b9c94a', ['#8aa030', '#d9d26a', '#9a6a2a']), { seg: 28 });
      P.cil(0.0014, 0.0012, 0.02, 0.002, 0.098, 0, K.madeira(0x4a3018), { rz: 0.3, seg: 6 });
    } else if (tipo === 'mamao' || tipo === 'formosa') {
      const L0 = tipo === 'formosa' ? 0.25 : 0.15, R = tipo === 'formosa' ? 0.06 : 0.045;
      const g = new T.SphereGeometry(1, 28, 16); const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), f = 1 - 0.18 * y; pos.setXYZ(i, pos.getX(i) * R * f, y * L0 / 2, pos.getZ(i) * R * f); } g.computeVertexNormals();
      P.add(g, texFruta(K, tipo, '#e9a23b', ['#6f9a2a', '#f2c14e', '#c87f1a']), 0, R * 0.95, 0, { rz: Math.PI / 2 });
    } else if (tipo === 'banana' || tipo === 'penca') {
      const casca = texFruta(K, 'banana', '#f2d33b', ['#c9a42a', '#5a3a1a', '#e8c020']), n = tipo === 'penca' ? 6 : 1;
      for (let i = 0; i < n; i++) {
        /* [280ª] penca: as bananas saem da coroa (x = -0,09) em leque, cada uma um pouco mais alta que a vizinha */
        const a = (i - (n - 1) / 2) * 0.17, pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10, ang = -0.9 + t * 1.8; pts.push([Math.sin(ang) * 0.09 + (n > 1 ? 0.09 : 0), 0.018 + (1 - Math.cos(ang)) * 0.05 + (n > 1 ? (1 - Math.abs(i - (n - 1) / 2) / 3) * 0.012 : 0), 0]); }
        P.sub(n > 1 ? -0.09 : 0, 0, 0, { ry: a }, (Q) => { Q.tubo(pts, 0.017, casca, { curvo: true, seg: 7 }); Q.cil(0.004, 0.006, 0.02, pts[0][0] - 0.008, pts[0][1] + 0.004, pts[0][2], K.madeira(0x3a2a14), { rz: 1.0, seg: 6 }); Q.cil(0.006, 0.003, 0.01, pts[10][0] + 0.004, pts[10][1] + 0.002, pts[10][2], K.plastico(0x2a1a0a), { rz: -1.0, seg: 6 }); });
      }
      if (n > 1) P.caixa(0.03, 0.025, 0.05, -0.1, 0.03, 0, K.madeira(0x6a5a2a), { r: 0.008 });
    }
  }
  CC.reg('fruta', { rotulo: 'Fruta (maçã, banana, laranja, pera, mamão)', icone: '🍎', cat: 'alimentos', mao: true, modelos: {
    maca: { rotulo: 'Maçã gala (Ø 7,5 cm)', w: 0.077, d: 0.077, h: 0.09, build: (P, c) => fruta(P, c, 'maca') },
    banana: { rotulo: 'Banana-prata avulsa (18 cm)', w: 0.18, d: 0.05, h: 0.07, build: (P, c) => fruta(P, c, 'banana') },
    penca: { rotulo: 'Penca de banana (6 unidades)', w: 0.24, d: 0.22, h: 0.09, build: (P, c) => fruta(P, c, 'penca') },
    laranja: { rotulo: 'Laranja-pera (Ø 7,5 cm)', w: 0.075, d: 0.075, h: 0.076, build: (P, c) => fruta(P, c, 'laranja') },
    pera: { rotulo: 'Pera williams (9 cm)', w: 0.065, d: 0.065, h: 0.11, build: (P, c) => fruta(P, c, 'pera') },
    mamao: { rotulo: 'Mamão papaia (15 cm)', w: 0.15, d: 0.09, h: 0.09, build: (P, c) => fruta(P, c, 'mamao') },
    formosa: { rotulo: 'Mamão formosa (25 cm)', w: 0.25, d: 0.12, h: 0.12, build: (P, c) => fruta(P, c, 'formosa') },
  } });

  // ─────────────────────────── EMBALAGENS ───────────────────────────
  /** pacote (caixa de cantos suaves) com rótulo na frente e no verso; selo de solda em cima (pacote plástico) */
  function pacote(P, c, s) {
    const { K } = c, w = s.w, h = s.h, d = s.d, corpo = K.plastico(s.corpo || '#ffffff', s.brilho ? 0.25 : 0.6);
    /* [280ª] com janela (grãos à mostra), a faixa do rótulo sobe para não ficar escondida atrás dela; textura na proporção da embalagem */
    const rot = CC.rotulo(K, s.chave, Object.assign({ rough: s.brilho ? 0.3 : 0.6, w: 256, h: Math.round(256 * Math.min(2.5, Math.max(0.5, h / w))) }, s.rotulo, s.janela ? { faixaY: 0.38, faixaH: 0.15, subY: 0.455 } : {}));
    const rr = Math.min(s.r == null ? 0.008 : s.r, w / 3, d / 3), lw = Math.min(w * 0.94, w - 1.2 * rr), lh = Math.min(h * 0.9, h - 1.2 * rr); P.caixa(w, h, d, 0, h / 2, 0, corpo, { r: rr });
    P.plano(lw, lh, 0, h / 2, d / 2 + 0.0008, rot); P.plano(lw, lh, 0, h / 2, -d / 2 - 0.0008, rot, { ry: Math.PI });   /* [378ª] o rótulo cabe na parte plana (no pão de forma os cantos dele ficavam no ar) */
    if (s.solda) { P.caixa(w * 1.02, 0.018, 0.004, 0, h + 0.006, 0, corpo); for (let i = 0; i < 12; i++) P.caixa(0.002, 0.016, 0.0045, -w / 2 + (i + 0.5) * w / 12, h + 0.006, 0, K.plastico(s.corpo || '#ffffff', 0.4)); }
    if (s.janela) P.plano(w * 0.45, h * 0.2, 0, h * 0.27, d / 2 + 0.0012, K.textura('graos_' + s.chave, (g, W2, H2) => { g.fillStyle = s.janela; g.fillRect(0, 0, W2, H2); for (let i = 0; i < 260; i++) { g.fillStyle = s.janela2 || '#fff'; g.beginPath(); g.ellipse(Math.random() * W2, Math.random() * H2, 3, 2, Math.random() * 3, 0, 7); g.fill(); } }, 128, 64));
  }
  const PAC = {
    arroz_5: { rot: 'Arroz branco tipo 1 — 5 kg (marca fictícia)', w: 0.22, h: 0.36, d: 0.1, solda: true, janela: '#f4f1e6', janela2: '#ffffff', rotulo: { fundo: '#fbf7ec', faixa: '#c62828', nome: 'GRÃO DOURADO', sub: 'ARROZ BRANCO TIPO 1', peso: '5 kg', cor: '#c62828', corSub: '#fff', subY: 0.72, nomeY: 0.18 } },
    feijao_1: { rot: 'Feijão carioca — 1 kg', w: 0.15, h: 0.23, d: 0.05, solda: true, janela: '#b88a5a', janela2: '#6b4a2a', rotulo: { fundo: '#fff7e6', faixa: '#2e7d32', nome: 'SÍTIO BOM', sub: 'FEIJÃO CARIOCA', peso: '1 kg', cor: '#2e7d32', corSub: '#fff', subY: 0.72, nomeY: 0.18 } },
    feijao_preto: { rot: 'Feijão preto — 1 kg', w: 0.15, h: 0.23, d: 0.05, solda: true, janela: '#1b1b1b', janela2: '#3a3a3a', rotulo: { fundo: '#fffde7', faixa: '#111111', nome: 'SÍTIO BOM', sub: 'FEIJÃO PRETO', peso: '1 kg', cor: '#111', corSub: '#fff', subY: 0.72, nomeY: 0.18 } },
    espaguete: { rot: 'Macarrão espaguete nº 8 — 500 g', w: 0.075, h: 0.27, d: 0.04, solda: true, brilho: true, corpo: '#f3e2a8', rotulo: { fundo: '#1e3a8a', faixa: '#f4c430', nome: 'BELLA PASTA', sub: 'ESPAGUETE Nº 8', peso: '500 g', cor: '#ffffff', corSub: '#1e3a8a', subY: 0.72, nomeY: 0.25, tam: 0.11 } },
    parafuso: { rot: 'Macarrão parafuso — 500 g', w: 0.16, h: 0.22, d: 0.06, solda: true, brilho: true, janela: '#f0d78a', janela2: '#e0c060', rotulo: { fundo: '#1e3a8a', faixa: '#f4c430', nome: 'BELLA PASTA', sub: 'PARAFUSO', peso: '500 g', cor: '#ffffff', corSub: '#1e3a8a', subY: 0.72, nomeY: 0.18 } },
    fuba: { rot: 'Fubá mimoso para polenta — 1 kg', w: 0.14, h: 0.21, d: 0.07, solda: true, rotulo: { fundo: '#ffe082', faixa: '#e65100', nome: 'MOINHO VELHO', sub: 'FUBÁ PARA POLENTA', peso: '1 kg', cor: '#bf360c', corSub: '#fff', subY: 0.72 } },
    cafe_500: { rot: 'Café torrado e moído — 500 g (tijolinho a vácuo)', w: 0.09, h: 0.17, d: 0.06, r: 0.004, brilho: true, corpo: '#3b1f0e', rotulo: { fundo: '#3b1f0e', faixa: '#c9a24a', nome: 'CAFÉ SERRANO', sub: 'TRADICIONAL · TORRADO E MOÍDO', peso: '500 g', cor: '#f4e4c1', corSub: '#3b1f0e', subY: 0.72, tam: 0.1 } },
    acucar_1: { rot: 'Açúcar refinado — 1 kg', w: 0.13, h: 0.2, d: 0.06, solda: true, rotulo: { fundo: '#ffffff', faixa: '#1565c0', nome: 'DOCE VALE', sub: 'AÇÚCAR REFINADO', peso: '1 kg', cor: '#1565c0', corSub: '#fff', subY: 0.72 } },
    acucar_5: { rot: 'Açúcar cristal — 5 kg', w: 0.24, h: 0.36, d: 0.1, solda: true, rotulo: { fundo: '#ffffff', faixa: '#2e7d32', nome: 'DOCE VALE', sub: 'AÇÚCAR CRISTAL', peso: '5 kg', cor: '#2e7d32', corSub: '#fff', subY: 0.72 } },
    agua_sal: { rot: 'Bolacha água e sal — 400 g (3 pacotinhos)', w: 0.22, h: 0.07, d: 0.065, r: 0.01, brilho: true, corpo: '#f2f2f2', rotulo: { fundo: '#ffffff', faixa: '#c62828', nome: 'CROC', sub: 'ÁGUA E SAL', peso: '400 g', cor: '#c62828', corSub: '#fff', subY: 0.72, tam: 0.22 } },
    maisena: { rot: 'Bolacha doce maisena — 400 g', w: 0.22, h: 0.07, d: 0.065, r: 0.01, brilho: true, corpo: '#ffe0a0', rotulo: { fundo: '#fff3d6', faixa: '#ef6c00', nome: 'CROC', sub: 'MAISENA', peso: '400 g', cor: '#ef6c00', corSub: '#fff', subY: 0.72, tam: 0.22 } },
    recheada: { rot: 'Bolacha recheada de chocolate — 140 g', w: 0.14, h: 0.05, d: 0.045, r: 0.008, brilho: true, corpo: '#5d2f1a', rotulo: { fundo: '#4e2a12', faixa: '#ffffff', nome: 'RECHEADA', sub: 'SABOR CHOCOLATE', peso: '140 g', cor: '#ffffff', corSub: '#4e2a12', subY: 0.72, tam: 0.18 } },
    pao_forma: { rot: 'Pão de forma — 500 g (pacote)', w: 0.26, h: 0.11, d: 0.11, r: 0.03, brilho: true, corpo: '#f7e7c4', rotulo: { fundo: '#ffffff', faixa: '#d84315', nome: 'PADARIA DO BAIRRO', sub: 'PÃO DE FORMA TRADICIONAL', peso: '500 g', cor: '#d84315', corSub: '#fff', subY: 0.72, tam: 0.12 } },
  };
  CC.reg('pacote-alimento', { rotulo: 'Pacote de alimento (arroz, feijão, massa, fubá, café, açúcar, bolachas, pão de forma)', icone: '🛍️', cat: 'alimentos', mao: true, nomeMao: 'o pacote',
    modelos: Object.fromEntries(Object.entries(PAC).map(([k, s]) => [k, { rotulo: s.rot, w: s.w, d: s.d, h: s.h + (s.solda ? 0.014 : 0), build: (P, c) => CC.escalado(P, c, s.w, s.h + (s.solda ? 0.014 : 0), s.d, (Q) => pacote(Q, c, Object.assign({ chave: k }, s))) }])) });

  /* [378ª] corte (pestana) que acompanha a curva do pão — era uma ripa reta atravessada em cima dele. a, b, r = semieixos; o corte tem comprimento
     `comp`, largura `larg`, centro em x0 e giro `giro` (rad). Origem: centro do pão. */
  CC.corteDePao = (T, a, b, r, comp, larg, x0, giro) => {
    const g = new T.PlaneGeometry(1, 1, 12, 4), p = g.attributes.position, cg = Math.cos(giro || 0), sg = Math.sin(giro || 0); g.rotateX(-Math.PI / 2);
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getZ(i) * 2, s = u * comp / 2, t = v * larg / 2 * Math.sqrt(Math.max(0, 1 - u * u * 0.98)), x = (x0 || 0) + s * cg + t * sg, z = -s * sg + t * cg, k = Math.max(0, 1 - (x * x) / (a * a) - (z * z) / (r * r)); p.setXYZ(i, x, b * 1.004 * Math.sqrt(k) + larg * 0.1 * (1 - v * v) * (1 - u * u), z); }
    g.computeVertexNormals(); return g;
  };
  // pão francês / bisnaguinha
  function pao(P, c, s) {
    const { K, T } = c, casca = K.textura('pao_casca', (g, w, h) => { g.fillStyle = '#c98a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(240,200,130,.5)' : 'rgba(120,70,20,.35)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 128, 128, { roughness: 0.8 });
    const n = s.n || 1;
    for (let i = 0; i < n; i++) {
      const g = new T.SphereGeometry(1, 24, 14); g.scale(s.L / 2, s.h / 2, s.r); const x = (i % 5 - 2) * 0.045 * (n > 1 ? 1 : 0), z = Math.floor(i / 5) * 0.06 - (n > 1 ? 0.03 : 0);
      P.add(g, casca, x, s.h / 2, z, { ry: n > 1 ? 0 : 0 });
      if (s.pestana) P.add(CC.corteDePao(T, s.L / 2, s.h / 2, s.r, s.L * 0.74, 0.017, 0, 0.12), K.plastico(0xe8c48a, 0.8), x, s.h / 2, z);   /* pestana do pão francês */
    }
  }
  CC.reg('pao', { rotulo: 'Pão (francês, bisnaguinha)', icone: '🥖', cat: 'alimentos', mao: true, modelos: {
    frances: { rotulo: 'Pão francês (12 cm, 50 g)', w: 0.12, d: 0.07, h: 0.06, build: (P, c) => pao(P, c, { L: 0.12, h: 0.06, r: 0.035, pestana: true }) },
    bisnaguinha: { rotulo: 'Bisnaguinhas (10 unidades)', w: 0.24, d: 0.12, h: 0.035, build: (P, c) => pao(P, c, { L: 0.045, h: 0.035, r: 0.022, n: 10 }) },
  } });

  // leite longa vida (recipiente)
  function leite(P, c, s) {
    const { K } = c, w = 0.07, d = 0.095, h = 0.195, rot = CC.rotulo(K, 'leite_' + s.k, { fundo: '#ffffff', faixa: s.faixa, nome: 'LEITE NOVO', sub: s.sub, peso: '1 L', cor: s.faixa, corSub: '#fff', subY: 0.72, h: 384 });
    P.caixa(w, h, d, 0, h / 2, 0, K.plastico(0xf6f6f6, 0.45)); P.plano(d * 0.96, h * 0.88, w / 2 + 0.0008, h / 2, 0, rot, { ry: Math.PI / 2 }); P.plano(d * 0.96, h * 0.88, -w / 2 - 0.0008, h / 2, 0, rot, { ry: -Math.PI / 2 });
    P.caixa(w * 0.98, 0.012, 0.008, 0, h + 0.006, 0, K.plastico(0xf0f0f0, 0.45)); P.cil(0.012, 0.012, 0.012, 0, h - 0.002, d * 0.25, K.plastico(s.tampa, 0.35), { seg: 16, rx: -0.15 });   /* aba de solda e tampa de rosca */
    window.Liquido.desenhar(P, c, [[0.03, 0.002], [0.03, h - 0.004]], 0, 0, { folga: 0 });
  }
  CC.reg('leite', { rotulo: 'Leite longa vida 1 L (caixa)', icone: '🥛', cat: 'alimentos', mao: true, modelos: {
    integral: { rotulo: 'Leite UHT integral 1 L', w: 0.07, d: 0.095, h: 0.21, build: (P, c) => leite(P, c, { k: 'int', faixa: '#1565c0', sub: 'INTEGRAL', tampa: 0x1565c0 }) },
    desnatado: { rotulo: 'Leite UHT desnatado 1 L', w: 0.07, d: 0.095, h: 0.21, build: (P, c) => leite(P, c, { k: 'des', faixa: '#2e7d32', sub: 'DESNATADO', tampa: 0x2e7d32 }) },
  } });
  window.Liquido.registrar('leite', { cap: 1, tipoPadrao: 'leite', nivelPadrao: 1 });

  // doces
  function doce(P, c, s) {
    const { K } = c;
    if (s.tipo === 'chocolate') { P.caixa(0.16, 0.01, 0.075, 0, 0.005, 0, CC.rotulo(K, 'choc', { fundo: '#4e2a12', faixa: '#c9a24a', nome: 'CACAU REAL', sub: 'AO LEITE · 90 g', cor: '#f4e4c1', corSub: '#4e2a12', subY: 0.72, tam: 0.18 }), { r: 0.002 }); }
    else if (s.tipo === 'doce_leite') { const vid = K.vidro(0xeef4f6, 0.35); P.torno([[0, 0], [0.045, 0], [0.046, 0.075], [0.04, 0.08], [0.04, 0.088], [0, 0.088]], 0, 0, 0, vid, { seg: 28, solta: true }); P.cil(0.043, 0.043, 0.07, 0, 0.037, 0, K.plastico(0xa86a2a, 0.3), { seg: 28 }); P.cil(0.043, 0.043, 0.014, 0, 0.09, 0, K.metal(0xc62828, 0.4), { seg: 28 }); P.cil(0.0455, 0.0455, 0.045, 0, 0.04, 0, CC.rotulo(K, 'ddl', { fundo: '#fff3e0', faixa: '#6d4c41', nome: 'FAZENDINHA', sub: 'DOCE DE LEITE · 400 g', cor: '#6d4c41', corSub: '#fff', subY: 0.72, w: 512, h: 128 }), { seg: 28, aberto: true }); }
    else if (s.tipo === 'goiabada') { P.caixa(0.13, 0.03, 0.08, 0, 0.015, 0, K.plastico(0x9b1b2a, 0.35), { r: 0.004 }); P.plano(0.12, 0.07, 0, 0.0305, 0, CC.rotulo(K, 'goi', { fundo: '#ffffff', faixa: '#b71c1c', nome: 'GOIABADA', sub: 'CASCÃO · 300 g', cor: '#b71c1c', corSub: '#fff', subY: 0.72 }), { rx: -Math.PI / 2 }); }
    else if (s.tipo === 'goiabada_lata') { P.cil(0.05, 0.05, 0.055, 0, 0.0275, 0, K.metal(0xc8ccd0, 0.3), { seg: 28 }); P.cil(0.0505, 0.0505, 0.04, 0, 0.0275, 0, CC.rotulo(K, 'goil', { fundo: '#b71c1c', faixa: '#ffd54f', nome: 'GOIABADA', sub: 'CASCÃO · 600 g', cor: '#ffffff', corSub: '#b71c1c', subY: 0.72, w: 512, h: 128 }), { seg: 28, aberto: true }); P.toro(0.048, 0.002, 0, 0.055, 0, K.metal(0xc8ccd0, 0.3), { rx: Math.PI / 2, seg: 28 }); }
  }
  CC.reg('doce', { rotulo: 'Doce (chocolate, doce de leite, goiabada)', icone: '🍫', cat: 'alimentos', mao: true, modelos: {
    chocolate: { rotulo: 'Chocolate ao leite em barra — 90 g', w: 0.16, d: 0.075, h: 0.01, build: (P, c) => doce(P, c, { tipo: 'chocolate' }) },
    doce_leite: { rotulo: 'Doce de leite em pote de vidro — 400 g', w: 0.092, d: 0.092, h: 0.097, build: (P, c) => doce(P, c, { tipo: 'doce_leite' }) },
    goiabada: { rotulo: 'Goiabada cascão em bloco — 300 g', w: 0.13, d: 0.08, h: 0.031, build: (P, c) => doce(P, c, { tipo: 'goiabada' }) },
    goiabada_lata: { rotulo: 'Goiabada cascão em lata — 600 g', w: 0.1, d: 0.1, h: 0.056, build: (P, c) => doce(P, c, { tipo: 'goiabada_lata' }) },
  } });

  window.Alimentos = { fruta, pacote, pao, leite, doce, PAC };
})();
