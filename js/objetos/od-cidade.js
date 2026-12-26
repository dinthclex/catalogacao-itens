/* =====================================================================================================================
 * [194ª] Nova categoria "🏙️ Objetos da cidade" — posto de combustível (com bombas, cobertura, loja, totem e TANQUES SUBTERRÂNEOS em
 * y negativo), bomba de combustível, tanque subterrâneo, totem de preços, cones e barreiras de trânsito, quartel do Corpo de Bombeiros,
 * delegacia/batalhão de polícia, hospital (geral com heliponto, pronto-socorro, UBS).
 *
 * Pedido verbatim: "Implemente o posto de gasolina em uma nova categoria como objetos da cidade, cones, corpo de bombeiro, departamente
 * de policia, hospitais com detalhes e otimização." + prompt 1 (tipologias urbanas: EMERGENCY, INFRASTRUCTURE, COMMERCIAL, INDUSTRIAL,
 * RESIDENTIAL — cada edificação carrega a sua tipologia e o comportamento padrão; ver window.TipologiasUrbanas).
 *
 * OTIMIZAÇÃO: cada edificação é UM objeto; as fachadas (janelas, portas de enrolar, faixas) são TEXTURAS repetidas por andar/módulo
 * (canvas, cacheadas por motor) em vez de milhares de peças; as peças são juntadas por material (ObjDet) → poucas chamadas de desenho
 * por prédio. Medidas: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 9).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar, canvasTex } = window.ObjDet;
  const TAU = Math.PI * 2;

  // ─────────────────────────── categoria e tipologias (prompt 1) ───────────────────────────
  function garantirCategoria() {
    const C = window.ObjCategorias; if (!C || C.CATEGORIAS.some((c) => c.id === 'cidade')) return;
    const i = C.CATEGORIAS.findIndex((c) => c.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' });
  }
  const TIPOLOGIAS = {
    EMERGENCY: { rotulo: 'Emergência', energia: 'prioridade crítica (imune a apagões comuns com nobreak/gerador)', cor: '#ef4444' },
    INFRASTRUCTURE: { rotulo: 'Infraestrutura', energia: 'normal; tanques subterrâneos de combustível (eixo −Y)', cor: '#f59e0b' },
    COMMERCIAL: { rotulo: 'Comercial', energia: 'alto consumo; tarifa de horário de ponta 18h–21h', cor: '#3b82f6' },
    INDUSTRIAL: { rotulo: 'Industrial', energia: 'cargas trifásicas pesadas; fator de potência e banco de capacitores', cor: '#8b5cf6' },
    RESIDENTIAL: { rotulo: 'Residencial', energia: 'alta densidade de pontos hidráulicos e esgoto', cor: '#22c55e' },
  };
  const TIPO_TIPOLOGIA = { 'posto-combustivel': 'INFRASTRUCTURE', 'bomba-combustivel': 'INFRASTRUCTURE', 'tanque-combustivel': 'INFRASTRUCTURE', 'totem-preco': 'INFRASTRUCTURE', 'quartel-bombeiros': 'EMERGENCY', 'delegacia-policia': 'EMERGENCY', hospital: 'EMERGENCY', 'predio-comercial': 'COMMERCIAL' };
  window.TipologiasUrbanas = { TIPOLOGIAS, TIPO_TIPOLOGIA, de: (o) => (o && (o.tipologia || TIPO_TIPOLOGIA[o.tipo])) || null, info: (o) => TIPOLOGIAS[(o && (o.tipologia || TIPO_TIPOLOGIA[o.tipo])) || ''] || null };

  // ─────────────────────────── utilidades ───────────────────────────
  /** Material com textura repetida rx × ry (fachadas) — cache por chave e repetição. */
  function fachada(c, chave, w, h, desenhar, rx, ry, ex) {
    const { K, engine, T } = c; if (K.wf) return K.plastico();
    rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
    const C = engine._odMats, k = 'fach_' + chave + '_' + rx + '_' + ry;
    if (!C.has(k)) { const t = canvasTex(T, chave, w, h, desenhar).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); const m = new T.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.75, metalness: 0.05 }, ex || {})); m.userData.odCompartilhado = true; C.set(k, m); }
    return C.get(k);
  }
  const placa = (c, chave, txt, fundo, cor, w, h) => c.K.textura('placa_' + chave, (g, W, H) => { g.fillStyle = fundo; g.fillRect(0, 0, W, H); g.fillStyle = cor; g.font = 'bold ' + Math.floor(H * 0.55) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H / 2 + 2); }, w || 512, h || 96, { emissive: 0xffffff, emissiveIntensity: 0.25 });
  /* módulos de fachada (1 vão × 1 andar) */
  const desJanela = (vidro, moldura, peitoril) => (g, w, h) => { g.fillStyle = peitoril; g.fillRect(0, 0, w, h); g.fillStyle = moldura; g.fillRect(w * 0.08, h * 0.18, w * 0.84, h * 0.62); g.fillStyle = vidro; g.fillRect(w * 0.11, h * 0.21, w * 0.78, h * 0.56); g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(w * 0.11, h * 0.77); g.lineTo(w * 0.4, h * 0.21); g.lineTo(w * 0.55, h * 0.21); g.lineTo(w * 0.26, h * 0.77); g.fill(); g.fillStyle = moldura; g.fillRect(w * 0.49, h * 0.21, w * 0.02, h * 0.56); };
  const desEnrolar = (cor) => (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 1.5); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y + 2, w, 1); } };
  const desConcreto = (g, w, h) => { g.fillStyle = '#9a9ea3'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = 130 + Math.random() * 50 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.35)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } g.strokeStyle = 'rgba(60,60,60,0.5)'; g.strokeRect(0.5, 0.5, w - 1, h - 1); };

  // ─────────────────────────── POSTO DE COMBUSTÍVEL ───────────────────────────
  /** Bomba (dispenser) multiproduto, 2 lados: corpo, painel de preços/LCD, bicos e mangueiras. (x,z) = centro na ilha; frente = ±x. */
  function bomba(P, c, x, y, z, s) {
    const { K } = c, W = 0.669, D = 1.056, H = 2.368, cor = s.cor || 0x1f6f3f, br = K.pintado(0xf4f5f6);
    P.caixa(W, 0.9, D, x, y + 0.45, z, K.pintado(0x5b6068), { r: 0.02 });                                                             /* base (hidráulica) */
    P.caixa(W * 0.9, 0.9, D * 0.85, x, y + 1.35, z, br, { r: 0.02 });                                                                 /* cabeça eletrônica */
    P.caixa(W, H - 1.8, D, x, y + 1.8 + (H - 1.8) / 2, z, K.pintado(cor), { r: 0.03, tinta: true });                                  /* testeira da marca */
    const lcd = K.textura('lcd_bomba', (g, w, h) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, w, h); g.fillStyle = '#7dff9b'; g.font = 'bold 26px monospace'; g.fillText('R$  000,00', 10, 36); g.fillText('L    00,000', 10, 72); g.fillStyle = '#ffd166'; g.fillText('R$/L  6,19', 10, 108); }, 256, 128, { emissive: 0xffffff, emissiveIntensity: 0.6 });
    [-1, 1].forEach((k) => {
      P.caixa(0.003, 0.33, 0.51, x + k * (W * 0.45 + 0.001), y + 1.45, z, K.plastico(0x111111, 0.4)); P.sub(x + k * (W * 0.45 + 0.0032), y + 1.45, z, { parte: 'f378:lcd', ry: k * Math.PI / 2 }, (Q) => Q.plano(0.5, 0.32, 0, 0, 0, lcd));   /* [378ª] visor próprio de cada lado: conta litros e reais */
      for (let i = 0; i < 3; i++) P.caixa(0.004, 0.09, 0.12, x + k * (W * 0.45 + 0.003), y + 1.08, z - 0.25 + i * 0.25, K.pintado([0x16a34a, 0xdc2626, 0x111111][i]));   /* seletores de produto */
      [-0.35, 0.35].forEach((dz, i) => {   /* bico no coldre + mangueira */
        P.sub(x + k * (W / 2 + 0.03), y + 1.05, z + dz, { parte: 'f378:bico' + (k > 0 ? 'D' : 'E') + i }, (Q) => Q.caixa(0.05, 0.16, 0.07, 0, 0, 0, K.pintado(i ? 0x16a34a : 0x111111), { r: 0.01 }));
        P.tubo([[x + k * (W / 2 + 0.04), y + 0.98, z + dz], [x + k * (W / 2 + 0.12), y + 0.55, z + dz * 1.1], [x + k * (W / 2 + 0.06), y + 0.2, z + dz * 1.2], [x + k * (W / 2 + 0.02), y + 1.9, z + dz * 0.8]], 0.014, K.borracha(), { curvo: true, seg: 6 });
      });
    });
  }
  function ilha(P, c, x, z, comp, n) {
    const { K } = c, conc = fachada(c, 'concreto_ilha', 64, 64, desConcreto, comp, 1);
    P.caixa(1.25, 0.2, comp, x, 0.1, z, conc, { r: 0.04 }); [-1, 1].forEach((k) => P.caixa(1.29, 0.04, 0.2, x, 0.21, z + k * (comp / 2 - 0.1), K.pintado(0xf2c230)));
    for (let i = 0; i < n; i++) bomba(P, c, x, 0.2, z - comp / 2 + (i + 0.5) * comp / n, {});
    [-1, 1].forEach((k) => { P.cil(0.08, 0.08, 1.2, x, 0.6, z + k * (comp / 2 + 0.25), K.pintado(0xf2c230), { seg: 12 }); });   /* protetores (pilaretes) — [378ª] do chão (nasciam 20 cm acima dele) */
    P.cil(0.09, 0.09, 0.45, x + 0.45, 0.43, z - comp / 2 + 0.3, K.pintado(0xb91c1c), { seg: 12 });                            /* extintor */
  }
  function tanque(P, c, x, y, z, comp, diam, prod) {
    const { K } = c, r = diam / 2, aco = K.pintado(prod === 'diesel' ? 0x1f2937 : 0x2f5d3a);
    P.cilDeitado(r, comp, 'x', x, y, z, aco, { seg: 24 }); [-1, 1].forEach((k) => P.esfera(r, x + k * comp / 2, y, z, aco, { seg: 20, segV: 10, sx: 0.35 }));   /* casco de parede dupla */
    [-0.3, 0.3].forEach((f) => P.toro(r + 0.02, 0.025, x + f * comp, y, z, K.pintado(0x111111), { ry: Math.PI / 2, seg: 24 }));      /* cintas */
    P.cil(0.32, 0.32, -y - r, x - comp * 0.3, y + r + (-y - r) / 2, z, K.pintado(0x6b7280), { seg: 16, aberto: true });                  /* câmara de acesso (sump) */
    P.cil(0.45, 0.45, 0.04, x - comp * 0.3, 0.02, z, K.metal(0x8b9099), { seg: 20 });                                                   /* tampa da boca de visita (piso) */
    P.cil(0.06, 0.06, -y - r + 0.4, x + comp * 0.3, y + r + (-y - r) / 2, z, K.pintado(0x111111), { seg: 10 });                        /* tubo de descarga */
    P.cil(0.2, 0.2, 0.03, x + comp * 0.3, 0.015, z, K.pintado(prod === 'diesel' ? 0xf2c230 : prod === 'etanol' ? 0x16a34a : 0xdc2626), { seg: 16 });   /* bocal de descarga (cor do produto) */
  }
  function posto(P, c, s) {
    const { K, W, D, T } = c, lot = { W, D };
    P.caixa(W, 0.08, D, 0, 0.04, 0, fachada(c, 'concreto_piso', 64, 64, desConcreto, W / 2, D / 2), { tinta: false });   /* pátio de concreto */
    const cx = s.cobX || -W * 0.08, cz = s.cobZ || D * 0.08, cw = s.cobW || Math.min(18, W * 0.6), cd = s.cobD || Math.min(12, D * 0.5), hc = 5.6;
    /* cobertura: pilares, laje metálica, testeira com a faixa da bandeira e luminárias */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { P.caixa(0.5, hc, 0.5, cx + a * cw * 0.3, hc / 2, cz + b * cd * 0.25, K.pintado(0xe5e7eb), { r: 0.04 }); P.caixa(0.7, 0.9, 0.7, cx + a * cw * 0.3, 0.45 + 0.08, cz + b * cd * 0.25, K.pintado(0xf2c230), { r: 0.04 }); });
    P.caixa(cw, 0.35, cd, cx, hc + 0.18, cz, K.pintado(0xf8fafc));
    const test = K.textura('testeira_posto_' + (s.bandeira || 'g'), (g, w, h) => { g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.fillStyle = s.corBandeira || '#1d4ed8'; g.fillRect(0, h * 0.35, w, h * 0.45); g.fillStyle = s.corFaixa || '#f2c230'; g.fillRect(0, h * 0.8, w, h * 0.2); g.fillStyle = '#fff'; g.font = 'bold ' + (h * 0.32 | 0) + 'px Arial'; g.textAlign = 'center'; g.fillText(s.nome || 'POSTO', w / 2, h * 0.68); }, 1024, 128, { emissive: 0xffffff, emissiveIntensity: 0.15 });
    [-1, 1].forEach((k) => { P.caixa(cw + 0.2, 1.0, 0.06, cx, hc + 0.5, cz + k * (cd / 2 + 0.1), test, { ry: k > 0 ? 0 : Math.PI }); P.caixa(cd + 0.2, 1.0, 0.06, cx + k * (cw / 2 + 0.1), hc + 0.5, cz, test, { ry: k > 0 ? Math.PI / 2 : -Math.PI / 2 }); });   /* [378ª] as testeiras dos lados estavam viradas duas vezes: ficavam atravessadas, paralelas à da frente, soltas da cobertura */
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P.caixa(1.2, 0.04, 0.3, cx - cw * 0.36 + i * cw * 0.24, hc - 0.01, cz - cd * 0.33 + j * cd * 0.33, K.emissor(0xf4f7ff, 1.0));   /* luminárias LED */
    /* ilhas de abastecimento */
    const nI = s.ilhas || 2; for (let i = 0; i < nI; i++) ilha(P, c, cx - cw * 0.3 + (i + 0.5) * cw * 0.6 / nI, cz, Math.min(6.5, cd * 0.62), 2);
    /* loja de conveniência */
    if (s.loja !== false) {
      const lw = Math.min(10, W * 0.35), ld = Math.min(8, D * 0.3), lx = W / 2 - lw / 2 - 1, lz = -D / 2 + ld / 2 + 1, lh = 4;
      P.caixa(lw, lh, ld, lx, lh / 2 + 0.08, lz, K.pintado(0xf1f5f9), { tinta: true });
      P.caixa(lw * 0.8, 2.6, 0.06, lx, 1.4, lz + ld / 2 + 0.03, K.vidro(0x9cc8de, 0.5));
      P.caixa(lw + 0.4, 0.15, 1.6, lx, lh + 0.1, lz + ld / 2 + 0.7, K.pintado(0xe5e7eb));
      P.caixa(lw * 0.7, 0.8, 0.08, lx, lh - 0.5, lz + ld / 2 + 0.04, placa(c, 'conveniencia', 'CONVENIÊNCIA 24h', s.corBandeira || '#1d4ed8', '#ffffff'));
      for (let i = 0; i < 3; i++) P.caixa(0.6, 1.6, 0.35, lx - lw * 0.3 + i * 0.7, 0.9, lz - ld * 0.25, K.pintado(0xd1d5db));   /* gôndolas (vistas pelo vidro) */
    }
    /* totem de preços */
    if (s.totem !== false) totem(P, c, -W / 2 + 1.2, D / 2 - 1.2, 7, s);
    /* calibrador de pneus + água */
    P.caixa(0.35, 1.3, 0.3, -W / 2 + 1.5, 0.73, -D / 2 + 2.5, K.pintado(0x1d4ed8), { r: 0.04 }); P.caixa(0.3, 0.2, 0.02, -W / 2 + 1.5, 1.2, -D / 2 + 2.66, K.tela(0x0b2a1a));
    /* tanques subterrâneos (y negativo) + respiros com mais de 4 m */
    const tz = cz + cd / 2 + 1.8, prods = s.prods || ['gasolina', 'etanol', 'diesel'];
    prods.forEach((p, i) => tanque(P, c, cx, -2.4, Math.min(D / 2 - 1.6, tz) - i * 2.6, 6, 2.0, p));   /* lado a lado, sob o pátio */
    for (let i = 0; i < prods.length; i++) P.cil(0.04, 0.04, 4.6, -W / 2 + 0.4 + i * 0.25, 2.38, -D / 2 + 0.4, K.metal(0x9aa0a6), { seg: 8 });   /* respiros */
    /* faixas de sinalização no piso */
    for (let i = 0; i < 6; i++) P.plano(0.15, 3, -W / 2 + 2 + i * 2.5, 0.081, -D / 2 + 1.8, K.pintado(0xf4f4f0), { rx: -Math.PI / 2 });
    void T; void lot;
  }
  function totem(P, c, x, z, H, s) {
    const { K } = c, larg = 2.4;
    P.caixa(0.5, H - 3.5, 0.5, x, (H - 3.5) / 2, z, K.pintado(0xe5e7eb));
    P.caixa(larg, 3.5, 0.6, x, H - 1.75, z, K.pintado(s.corBandeira ? parseInt(s.corBandeira.slice(1), 16) : 0x1d4ed8), { r: 0.08 });
    const precos = K.textura('totem_precos', (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); [['GASOLINA', '6,19', '#ef4444'], ['ETANOL', '4,29', '#22c55e'], ['DIESEL S10', '6,09', '#facc15']].forEach(([n, p, cor], i) => { const y = 30 + i * 80; g.fillStyle = cor; g.fillRect(10, y - 10, 10, 50); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.fillText(n, 30, y + 25); g.fillStyle = '#ff5a1f'; g.font = 'bold 54px monospace'; g.fillText(p, w - 190, y + 34); }); }, 512, 256, { emissive: 0xffffff, emissiveIntensity: 0.55 });
    [-1, 1].forEach((k) => P.caixa(larg * 0.86, 2.1, 0.02, x, H - 2.2, z + k * 0.31, precos, { ry: k > 0 ? 0 : Math.PI }));
    [-1, 1].forEach((k) => P.caixa(larg * 0.86, 0.8, 0.02, x, H - 0.6, z + k * 0.31, placa(c, 'totem_nome', s.nome || 'POSTO', '#ffffff', s.corBandeira || '#1d4ed8'), { ry: k > 0 ? 0 : Math.PI }));
  }

  // ─────────────────────────── CONES E BARREIRAS ───────────────────────────
  function cone(P, c, s) {
    const { K, H } = c, lar = K.borracha(s.cor || 0xff6a13), br = K.pintado(0xf4f4f0), base = s.base || 0.4;
    /* [377ª] "os anéis brancos estão voando" — causa: cada faixa era um cilindro com raio calculado de cabeça (até 12 mm maior que o cone). Agora a
       faixa é uma cinta fechada de 1,2 mm que segue a parede do corpo (raioEm = raio do corpo na altura y) e fica encostada nela. */
    const cinta = (raioEm, y0, y1, mat, seg) => P.torno([[raioEm(y0) - 0.0015, y0], [raioEm(y0) + 0.0012, y0 + 0.0006], [raioEm(y1) + 0.0012, y1 - 0.0006], [raioEm(y1) - 0.0015, y1], [raioEm(y0) - 0.0015, y0]], 0, 0, 0, mat, { seg: seg || 24 });
    if (s.tipo === 'balizador') {
      /* [377ª] "faça a manutenção do z-fighting" — causa: as faixas eram cilindros cheios com 1 mm a mais que o poste em cima e 6 mm a MENOS embaixo (as
         duas paredes se cruzavam), e a base do poste coincidia com o tampo da base de borracha. */
      const r0 = 0.045, r1 = 0.038, y0 = 0.03, rEm = (y) => r0 + (r1 - r0) * (y - y0) / (H - y0);
      P.torno([[0, 0], [0.142, 0], [0.148, 0.006], [0.148, 0.018], [0.125, 0.032], [0.066, 0.045], [0.052, 0.05], [0, 0.05]], 0, 0, 0, K.borracha(0x1b1b1b), { seg: 32 });
      P.torno([[r0, y0], [r1, H - 0.012], [r1 - 0.004, H - 0.003], [r1 - 0.012, H], [0, H]], 0, 0, 0, lar, { seg: 24, tinta: true });
      P.torno([[r0, 0.05], [r0 + 0.007, 0.05], [r0 + 0.007, 0.062], [r0 + 0.002, 0.068], [r0 - 0.002, 0.068]], 0, 0, 0, K.borracha(0x1b1b1b), { seg: 24 });
      [[0.52, 0.62], [0.72, 0.82]].forEach(([a, b]) => cinta(rEm, H * a, H * b, br, 24));
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; P.cil(0.009, 0.009, 0.008, Math.cos(a) * 0.108, 0.038, Math.sin(a) * 0.108, K.metal(0xb8bdc2, 0.35), { seg: 6 }); }
      return;
    }
    if (s.tipo === 'cavalete') {
      /* [377ª] "deixe as hastes com seções circulares, e a listra acompanhando-as, sem ficar no ar" — causa: as hastes eram um tubo com quina seca no topo
         (seção amassada) e a tábua ficava na vertical, no meio do A, sem tocar em nada. Agora são dois quadros de tubo redondo com dobradiça no topo, e as
         tábuas ficam parafusadas nas pernas, com a mesma inclinação. */
      const pr = K.pintado(0x1b1b1b), r = 0.016, zP = c.D / 2 - r - 0.004, yT = H - 0.03, inc = Math.atan2(zP - 0.018, yT - 0.012), xP = 0.5, cr = K.metal(0xb8bdc2, 0.35);
      const zeb = K.textura('zebra_cav377', (g, w, h) => { g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.fillStyle = '#f97316'; const passo = 64; for (let x = -h - passo; x < w + h; x += passo) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + passo / 2, h); g.lineTo(x + passo / 2 + h, 0); g.lineTo(x + h, 0); g.fill(); } }, 512, 96);
      const zEm = (y) => 0.018 + (yT - y) / (yT - 0.012) * (zP - 0.018);
      [-1, 1].forEach((s1) => {
        /* quadro: uma perna, a travessa de cima e a outra perna num tubo só */
        P.tuboDobrado([[-xP, 0.012, s1 * zP], [-xP, yT, s1 * 0.018], [xP, yT, s1 * 0.018], [xP, 0.012, s1 * zP]], r, pr, { raio: 0.06, seg: 14 });
        P.tuboDobrado([[-xP, 0.24, s1 * zEm(0.24)], [xP, 0.24, s1 * zEm(0.24)]], r * 0.8, pr, { seg: 12 });
        [-1, 1].forEach((k) => P.torno([[0, 0], [r + 0.006, 0], [r + 0.006, 0.008], [r + 0.003, 0.03], [r - 0.002, 0.03]], k * xP, 0, s1 * (zP - 0.002), K.borracha(0x2a2a2a), { seg: 16 }));
        /* tábuas zebradas na face de fora, encostadas nas pernas (mesma inclinação) */
        [[H - 0.2, 0.2], [H - 0.5, 0.14]].forEach(([y, alt]) => {
          const n = r + 0.0085, cz = zEm(y) + n * Math.cos(inc), cy = y + n * Math.sin(inc);
          P.sub(0, cy, s1 * cz, { ry: s1 > 0 ? 0 : Math.PI }, (Q0) => Q0.sub(0, 0, 0, { rx: -inc }, (Q) => {
            Q.caixa(1.18, alt, 0.018, 0, 0, 0, K.pintado(0xf8fafc)); Q.plano(1.176, alt - 0.004, 0, 0, 0.0094, zeb);
            [-1, 1].forEach((k) => { Q.cil(0.009, 0.009, 0.007, k * xP, 0, 0.0125, cr, { rx: Math.PI / 2, seg: 6 }); });
          }));
        });
      });
      [-0.32, 0.32].forEach((x) => { P.caixa(0.07, 0.05, 0.004, x, yT + r + 0.001, 0, cr, { rx: Math.PI / 2 }); P.cil(0.006, 0.006, 0.07, x, yT + r + 0.004, 0, cr, { rz: Math.PI / 2, seg: 10 }); });   /* dobradiças: unem os dois quadros */
      [-1, 1].forEach((k) => P.tuboDobrado([[k * (xP - 0.03), 0.24, -zEm(0.24)], [k * (xP - 0.03), 0.24, zEm(0.24)]], 0.005, cr, { seg: 8 }));   /* trava que limita a abertura */
      return;
    }
    if (s.tipo === 'newjersey') { const conc = fachada(c, 'concreto_nj', 64, 64, desConcreto, c.W / 1.5, 1); P.extrudar((() => { const sh = new c.T.Shape(); const b = c.D / 2; sh.moveTo(-b, 0); sh.lineTo(b, 0); sh.lineTo(b, 0.075); sh.lineTo(b * 0.62, 0.33); sh.lineTo(0.075, H); sh.lineTo(-0.075, H); sh.lineTo(-b * 0.62, 0.33); sh.lineTo(-b, 0.075); sh.closePath(); return sh; })(), c.W, 0, 0, 0, conc, { ry: Math.PI / 2 }); return; }
    if (s.tipo === 'barreira_agua') { const pl = K.plastico(s.cor || 0xf97316, 0.45); P.caixa(c.W, H * 0.7, c.D, 0, H * 0.35, 0, pl, { r: 0.08, tinta: true }); P.caixa(c.W * 0.9, H * 0.3, c.D * 0.45, 0, H * 0.85, 0, pl, { r: 0.06 }); P.caixa(c.W * 0.6, 0.1, 0.01, 0, H * 0.55, c.D / 2 + 0.002, br); P.cil(0.06, 0.06, 0.04, -c.W * 0.3, H + 0.01, 0, K.plastico(0x111111)); return; }
    /* cone: base quadrada, corpo cônico, faixas refletivas */
    P.caixa(base, 0.03, base, 0, 0.015, 0, K.borracha(0x1b1b1b), { r: 0.03 });
    const rb = base * 0.36, rt = Math.min(0.025, base * 0.09), yb = 0.024, rEm = (y) => rb + (rt - rb) * (y - yb) / (H - yb), e = rt * 0.3;
    P.torno([[rb, yb], [rt, H - 0.002], [rt - 0.002, H], [rt - e, H], [rt - e, H - 0.02], [0, H - 0.02]], 0, 0, 0, lar, { seg: 32, tinta: true });
    P.torno([[rb - 0.004, 0.029], [rb + 0.012, 0.03], [rb + 0.004, 0.036], [rEm(0.05) - 0.001, 0.05]], 0, 0, 0, lar, { seg: 32, tinta: true });   /* rodapé que une o cone à base */
    const meia = (H - yb) * 0.055; (s.faixas || [0.55, 0.78]).forEach((f) => { const y = yb + (H - yb) * f; cinta(rEm, y - meia, y + meia, br, 32); });
  }

  // ─────────────────────────── EDIFÍCIOS (casca otimizada) ───────────────────────────
  /** Bloco com fachada de janelas por andar (textura repetida) e laje de cobertura. */
  function bloco(P, c, x, z, w, d, andares, pe, s) {
    const { K } = c, h = andares * pe, chave = s.fachada || 'janela_padrao';
    const fx = fachada(c, chave + '_x', 128, 128, desJanela(s.vidro || '#5f7f99', s.moldura || '#d9dde2', s.parede || '#e7e5e4'), w / (s.vao || 3), andares);
    const fz = fachada(c, chave + '_z', 128, 128, desJanela(s.vidro || '#5f7f99', s.moldura || '#d9dde2', s.parede || '#e7e5e4'), d / (s.vao || 3), andares);
    P.caixa(w, h, 0.02, x, h / 2, z + d / 2 - 0.01, fx); P.caixa(w, h, 0.02, x, h / 2, z - d / 2 + 0.01, fx, { ry: Math.PI });
    P.caixa(0.02, h, d, x + w / 2 - 0.01, h / 2, z, fz); P.caixa(0.02, h, d, x - w / 2 + 0.01, h / 2, z, fz, { ry: Math.PI });
    P.caixa(w - 0.06, h - 0.02, d - 0.06, x, h / 2, z, K.pintado(s.miolo || 0x9aa0a6));   /* miolo (não se vê) */
    P.caixa(w + 0.3, 0.4, d + 0.3, x, h + 0.2, z, K.pintado(s.platibanda || 0xd6d3d1));   /* platibanda */
    for (let i = 1; i < andares; i++) P.caixa(w + 0.06, 0.12, d + 0.06, x, i * pe, z, K.pintado(s.friso || 0xc8c5c2));   /* frisos das lajes */
    return h;
  }
  function bombeiros(P, c, s) {
    const { K, W, D } = c, verm = 0xb91c1c, nP = s.portoes || 3, larP = 4.0, altP = 4.5, gw = nP * (larP + 0.8) + 0.8, gh = 6.2;
    P.caixa(W, 0.1, D, 0, 0.05, 0, fachada(c, 'concreto_patio', 64, 64, desConcreto, W / 2, D / 2));
    const gx = -W / 2 + gw / 2 + 0.5, gz = 0;
    P.caixa(gw, gh, D * 0.62, gx, gh / 2, gz, K.pintado(0xf1f5f9), { tinta: true });                                                    /* garagem das viaturas */
    const enrolar = fachada(c, 'porta_enrolar_verm', 64, 128, desEnrolar('#b91c1c'), 1, 1);
    for (let i = 0; i < nP; i++) { const x = gx - gw / 2 + 0.8 + larP / 2 + i * (larP + 0.8); P.caixa(larP, altP, 0.05, x, altP / 2, gz + D * 0.31 + 0.03, enrolar); P.caixa(larP + 0.3, 0.3, 0.15, x, altP + 0.15, gz + D * 0.31 + 0.08, K.pintado(0xe5e7eb)); P.caixa(0.6, 0.12, 0.08, x - larP * 0.3, altP + 0.45, gz + D * 0.31 + 0.1, K.emissor(0xff2a2a, 1.2)); P.plano(larP - 0.2, 4, x, 0.105, gz + D * 0.31 + 2.2, K.pintado(0xf2c230), { rx: -Math.PI / 2 }); }   /* portões de 4,0 × 4,5 m (NT 06), luz de alerta, faixa amarela */
    P.caixa(gw * 0.9, 1.0, 0.08, gx, gh - 0.75, gz + D * 0.31 + 0.05, placa(c, 'bombeiros', 'CORPO DE BOMBEIROS', '#b91c1c', '#ffffff'));
    const ax = gx + gw / 2 + (W - gw - 1) / 2, aw = W - gw - 2.5; const hA = bloco(P, c, ax, -D * 0.05, aw, D * 0.5, 2, 3.4, { fachada: 'bomb_adm', parede: '#f1f5f9', moldura: '#b91c1c', friso: verm, platibanda: verm });   /* bloco administrativo */
    P.caixa(aw * 0.9, 0.5, 0.06, ax, hA - 0.6, -D * 0.05 + D * 0.25 + 0.04, placa(c, 'bomb193', 'EMERGÊNCIA 193', '#b91c1c', '#ffffff'));
    /* torre de treinamento */
    const tx = -W / 2 + 3, tz = -D / 2 + 3; bloco(P, c, tx, tz, 4, 4, 5, 3, { fachada: 'bomb_torre', parede: '#d6d3d1', vidro: '#2b2b2b', friso: verm });
    for (let i = 0; i < 12; i++) P.caixa(0.6, 0.04, 0.06, tx + 2.05, 1.2 + i * 1.1, tz, K.metal(0x9aa0a6), { ry: Math.PI / 2 });   /* escada marinheiro */
    /* mastros de bandeira */
    [-1, 0, 1].forEach((k) => { P.cil(0.05, 0.06, 8, W / 2 - 2 + k * 1.2, 4, D / 2 - 1.5, K.metal(0xd4d7dc), { seg: 10 }); P.caixa(1.2, 0.8, 0.01, W / 2 - 1.4 + k * 1.2, 7.4, D / 2 - 1.5, K.pintado([0x16a34a, 0xf2c230, 0x1d4ed8][k + 1])); });
  }
  function policia(P, c, s) {
    const { K, W, D } = c, azul = 0x1e3a8a;
    P.caixa(W, 0.1, D, 0, 0.05, 0, fachada(c, 'concreto_patio', 64, 64, desConcreto, W / 2, D / 2));
    const bw = W * 0.82, bd = D * 0.55, bz = -D * 0.15, and = s.andares || 2;
    const h = bloco(P, c, 0, bz, bw, bd, and, 3.5, { fachada: 'pol_' + and, parede: '#f8fafc', moldura: '#1e3a8a', friso: azul, platibanda: azul, vidro: '#3b5568' });
    P.caixa(bw + 0.08, 0.6, bd + 0.08, 0, 1.1, bz, K.pintado(azul));                                                                       /* faixa azul */
    P.caixa(4.2, 3.2, 1.6, 0, 1.6, bz + bd / 2 + 0.8, K.vidro(0x6b8aa0, 0.45)); P.caixa(5, 0.25, 2.2, 0, 3.3, bz + bd / 2 + 1.0, K.pintado(0xe5e7eb));   /* entrada com marquise */
    for (let i = 0; i < 3; i++) P.caixa(5.2, 0.15, 0.35, 0, 0.075 + i * 0.15, bz + bd / 2 + 2.0 + (2 - i) * 0.35, K.pintado(0xd6d3d1));       /* degraus */
    P.caixa(bw * 0.55, 0.9, 0.08, 0, h - 0.7, bz + bd / 2 + 0.05, placa(c, 'policia', s.nome || 'POLÍCIA', '#1e3a8a', '#ffffff'));
    P.caixa(0.8, 0.2, 0.3, bw * 0.22, h + 0.55, bz + bd / 2 - 0.3, K.emissor(0x3b82f6, 1.3)); P.caixa(0.8, 0.2, 0.3, bw * 0.32, h + 0.55, bz + bd / 2 - 0.3, K.emissor(0xef4444, 1.3));   /* sinalizadores */
    /* torre de rádio */
    const tx = bw / 2 - 1.5, tz = bz - bd / 2 + 1.5, ht = s.torre || 14; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; P.tubo([[tx + Math.cos(a) * 0.6, h, tz + Math.sin(a) * 0.6], [tx + Math.cos(a) * 0.12, h + ht, tz + Math.sin(a) * 0.12]], 0.03, K.pintado(k % 2 ? 0xdc2626 : 0xf4f4f0), { seg: 5 }); }
    for (let i = 1; i < 10; i++) P.toro(0.6 - 0.48 * i / 10, 0.012, tx, h + ht * i / 10, tz, K.metal(0x9aa0a6), { rx: Math.PI / 2, seg: 4 });
    P.cil(0.15, 0.15, 1.2, tx, h + ht + 0.6, tz, K.pintado(0xf4f4f0), { seg: 8 });
    /* estacionamento de viaturas (vagas pintadas) e cerca */
    for (let i = 0; i < 4; i++) P.plano(0.12, 5, -bw / 2 + 2 + i * 2.7, 0.105, D / 2 - 3.2, K.pintado(0xf4f4f0), { rx: -Math.PI / 2 });
    [-1, 1].forEach((k) => P.caixa(0.06, 2.2, D, k * (W / 2 - 0.03), 1.1, 0, fachada(c, 'gradil', 64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#374151'; for (let x = 2; x < w; x += 8) g.fillRect(x, 0, 3, h); g.fillRect(0, 4, w, 4); g.fillRect(0, h - 8, w, 4); }, D / 1.5, 1, { transparent: true, alphaTest: 0.4, side: c.T.DoubleSide })));
  }
  function hospital(P, c, s) {
    const { K, W, D } = c;
    P.caixa(W, 0.1, D, 0, 0.05, 0, fachada(c, 'concreto_patio', 64, 64, desConcreto, W / 2, D / 2));
    const bw = W * 0.86, bd = D * 0.6, bz = -D * 0.12, and = s.andares || 6;
    const h = bloco(P, c, 0, bz, bw, bd, and, 3.6, { fachada: 'hosp_' + (s.ubs ? 'ubs' : 'geral'), parede: '#f8fafc', moldura: '#94a3b8', vidro: '#4a6d84', friso: 0x0ea5e9, platibanda: 0xe2e8f0 });
    /* cruzes vermelhas e letreiro */
    const cruz = K.textura('cruz_hosp', (g, w, h2) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h2); g.fillStyle = '#dc2626'; g.fillRect(w * 0.38, h2 * 0.12, w * 0.24, h2 * 0.76); g.fillRect(w * 0.12, h2 * 0.38, w * 0.76, h2 * 0.24); }, 128, 128, { emissive: 0xffffff, emissiveIntensity: 0.35 });
    const cz = bz + bd / 2 + 0.05; P.caixa(2.4, 2.4, 0.08, bw / 2 - 2, h - 1.8, cz, cruz); P.caixa(bw * 0.4, 1.2, 0.08, -bw * 0.15, h - 1.0, cz, placa(c, 'hospital_' + (s.nome || 'h'), s.nome || 'HOSPITAL', '#ffffff', '#0f4c81'));
    /* pronto-socorro: marquise para ambulâncias */
    if (!s.ubs) {
      const mx = -bw * 0.25, mz = cz + 4.2; [[-1], [1]].forEach(([k]) => P.cil(0.2, 0.2, 4.4, mx + k * 3.5, 2.2, mz + 3.2, K.pintado(0xe5e7eb), { seg: 12 }));
      P.caixa(9, 0.35, 8.4, mx, 4.55, mz, K.pintado(0xf8fafc)); P.caixa(9, 0.7, 0.08, mx, 4.2, mz + 4.22, placa(c, 'pronto_socorro', 'PRONTO-SOCORRO', '#dc2626', '#ffffff'));
      for (let i = 0; i < 3; i++) P.plano(0.12, 7, mx - 3 + i * 3, 0.105, mz, K.pintado(0xf2c230), { rx: -Math.PI / 2 });
      P.caixa(3.6, 2.8, 0.08, mx, 1.4, cz + 0.05, K.vidro(0x8fb3c8, 0.5));   /* porta automática */
    } else P.caixa(3.0, 2.6, 0.08, 0, 1.3, cz + 0.05, K.vidro(0x8fb3c8, 0.5));
    /* cobertura: casa de máquinas, resfriadores (chillers) e heliponto */
    P.caixa(6, 3, 5, -bw / 2 + 4, h + 1.5 + 0.4, bz - bd / 4, K.pintado(0xd6d3d1));
    for (let i = 0; i < (s.ubs ? 1 : 3); i++) { P.caixa(2.2, 1.6, 4.2, -bw / 2 + 9 + i * 2.6, h + 0.4 + 0.8, bz - bd / 4, K.pintado(0xcbd5e1)); for (let j = 0; j < 2; j++) P.cil(0.6, 0.6, 0.1, -bw / 2 + 9 + i * 2.6, h + 2.05, bz - bd / 4 - 1 + j * 2, K.plastico(0x1f2937), { seg: 16 }); }
    if (s.heliponto) {
      const hx = bw / 2 - 9, hz = bz, R = 7.5;
      P.cil(R, R, 0.3, hx, h + 0.55, hz, K.pintado(0x4b5563), { seg: 40 });
      P.plano(R * 1.5, R * 1.5, hx, h + 0.71, hz, K.textura('heliponto_hosp', (g, w, h2) => { g.clearRect(0, 0, w, h2); g.strokeStyle = '#f8fafc'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h2 / 2, w * 0.45, 0, TAU); g.stroke(); g.fillStyle = '#f8fafc'; g.fillRect(w * 0.3, h2 * 0.3, w * 0.4, h2 * 0.4); g.fillRect(w * 0.42, h2 * 0.18, w * 0.16, h2 * 0.64); g.fillRect(w * 0.18, h2 * 0.42, w * 0.64, h2 * 0.16); g.fillStyle = '#dc2626'; g.font = 'bold ' + (h2 * 0.36 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', w / 2, h2 / 2 + 4); }, 512, 512, { transparent: true }), { rx: -Math.PI / 2 });   /* H vermelho sobre cruz branca (heliponto de hospital) */
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P.cil(0.08, 0.08, 0.12, hx + Math.cos(a) * (R - 0.2), h + 0.76, hz + Math.sin(a) * (R - 0.2), K.emissor(i % 2 ? 0x22c55e : 0xfacc15, 1.4), { seg: 8 }); }   /* balizamento */
      P.cil(0.05, 0.05, 2.5, hx + R + 0.6, h + 1.65, hz, K.metal(0x9aa0a6), { seg: 8 }); P.cil(0.12, 0.5, 0.9, hx + R + 0.6, h + 2.8, hz, K.pintado(0xf97316), { rz: Math.PI / 2, seg: 10 });   /* biruta */
    }
    /* estacionamento */
    for (let i = 0; i < 8; i++) P.plano(0.12, 5, -W / 2 + 3 + i * 2.6, 0.105, D / 2 - 3.3, K.pintado(0xf4f4f0), { rx: -Math.PI / 2 });
  }

  // ─────────────────────────── colisores (caixas que os carros não atravessam; o resto do lote é pátio livre) ───────────────────────────
  /* cada função recebe (W, D, H) do objeto e devolve [[x, z, largura, profundidade, altura], …] em coordenadas locais */
  function colPosto(s) { return (W, D) => { const cx = s.cobX || -W * 0.08, cz = s.cobZ || D * 0.08, cw = s.cobW || Math.min(18, W * 0.6), cd = s.cobD || Math.min(12, D * 0.5), out = []; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => out.push([cx + a * cw * 0.3, cz + b * cd * 0.25, 0.7, 0.7, 5.6])); const nI = s.ilhas || 2; for (let i = 0; i < nI; i++) out.push([cx - cw * 0.3 + (i + 0.5) * cw * 0.6 / nI, cz, 1.3, Math.min(6.5, cd * 0.62) + 0.6, 2.4]); if (s.loja !== false) { const lw = Math.min(10, W * 0.35), ld = Math.min(8, D * 0.3); out.push([W / 2 - lw / 2 - 1, -D / 2 + ld / 2 + 1, lw, ld, 4]); } out.push([-W / 2 + 1.2, D / 2 - 1.2, 0.6, 0.6, 7]); return out; }; }
  function colBomb(n) { return (W, D) => { const gw = n * 4.8 + 0.8, aw = W - gw - 2.5; return [[-W / 2 + gw / 2 + 0.5, 0, gw, D * 0.62, 6.2], [-W / 2 + gw / 2 + 0.5 + gw / 2 + (W - gw - 1) / 2, -D * 0.05, aw, D * 0.5, 7], [-W / 2 + 3, -D / 2 + 3, 4, 4, 15]]; }; }
  function colBloco(fw, fd, fz) { return (W, D, H) => [[0, D * fz, W * fw, D * fd, H]]; }

  // ─────────────────────────── registro ───────────────────────────
  const ICONES = {
    'posto-combustivel': '<path d="M4 20V8l3-3h6l3 3v12"/><path d="M4 12h12"/><path d="M16 9l3 2v6a1.5 1.5 0 0 0 3 0V9l-2-2"/>',
    'bomba-combustivel': '<rect x="5" y="3" width="10" height="18" rx="1"/><rect x="7" y="5" width="6" height="4"/><path d="M15 8l3 2v6a1.5 1.5 0 0 0 3 0"/>',
    'tanque-combustivel': '<rect x="3" y="9" width="18" height="8" rx="4"/><path d="M8 9V5M16 9V6"/>',
    'totem-preco': '<rect x="6" y="2" width="12" height="12" rx="1"/><path d="M12 14v8M8 6h8M8 9h8M8 12h8"/>',
    cone: '<path d="M12 3l5 16H7z"/><path d="M5 19h14M9.5 11h5M8.5 15h7"/>',
    'quartel-bombeiros': '<path d="M3 21V9l9-5 9 5v12"/><rect x="6" y="13" width="5" height="8"/><rect x="13" y="13" width="5" height="8"/>',
    'delegacia-policia': '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    hospital: '<rect x="4" y="4" width="16" height="17" rx="1"/><path d="M12 8v6M9 11h6"/>',
  };
  function infra(tipo, rotulo, m0, cor) {
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'cidade', especial: true, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: cor }, icone: ICONES[tipo], build: () => true });
    if (window.ObjCategorias) ObjCategorias.definir(tipo, 'cidade');
  }
  const painelTipologia = (obj) => { const t = window.TipologiasUrbanas.info(obj); if (!t) return ''; return '<div class="map-panel-section"><div class="map-panel-section-title">🏙️ Tipologia urbana</div><div style="font-size:12px"><b style="color:' + t.cor + '">' + window.TipologiasUrbanas.de(obj) + '</b> — ' + t.rotulo + '<br><span style="opacity:.75">Energia: ' + t.energia + '</span></div></div>'; };
  function reg(tipo, rotulo, cor, def) { garantirCategoria(); const m0 = def.modelos[def.padrao]; infra(tipo, rotulo, m0, cor); registrar(tipo, Object.assign({ painelExtra: painelTipologia, naoApoio: m0.w > 5 || m0.d > 5 }, def)); }   /* lote grande (posto, quartel, hospital): o que se põe dentro fica no chão, não em cima do telhado */

  reg('posto-combustivel', 'Posto de combustível', 0x1d4ed8, { padrao: 'completo', modelos: {
    completo: { colisores: colPosto({}), rotulo: 'Posto completo 30 × 24 m — cobertura de 5,6 m, 2 ilhas × 2 bombas, loja 24h, totem, 3 tanques subterrâneos', info: 'Tanques de 15 m³ (Ø 2 m × 6 m) a 2,4 m de profundidade; respiros de 4,6 m', w: 30, d: 24, h: 7.2, build: (P, c) => posto(P, c, { nome: 'POSTO', corBandeira: '#1d4ed8' }) },
    verde: { colisores: colPosto({}), rotulo: 'Posto completo (bandeira verde/amarela)', w: 30, d: 24, h: 7.2, build: (P, c) => posto(P, c, { nome: 'AUTO POSTO', corBandeira: '#15803d', corFaixa: '#facc15', bandeira: 'v' }) },
    pequeno: { colisores: colPosto({ ilhas: 1, cobW: 9, cobD: 8, loja: false }), rotulo: 'Posto pequeno 20 × 16 m — 1 ilha, sem loja', w: 20, d: 16, h: 7.2, build: (P, c) => posto(P, c, { nome: 'POSTO', ilhas: 1, cobW: 9, cobD: 8, loja: false, corBandeira: '#b91c1c', bandeira: 'r', prods: ['gasolina', 'diesel'] }) },
  } });
  reg('bomba-combustivel', 'Bomba de combustível', 0x1f6f3f, { padrao: 'helix', modelos: {
    helix: { rotulo: 'Bomba multiproduto 4 bicos (2368 × 669 × 1056 mm, tipo Wayne Helix 4000)', w: 0.67, d: 1.06, h: 2.37, build: (P, c) => bomba(P, c, 0, 0, 0, {}) },
    ilha: { rotulo: 'Ilha de abastecimento com 2 bombas, pilaretes e extintor (1,25 × 6,5 m)', w: 1.3, d: 7.2, h: 2.6, build: (P, c) => ilha(P, c, 0, 0, 6.5, 2) },
  } });
  reg('tanque-combustivel', 'Tanque subterrâneo de combustível', 0x2f5d3a, { padrao: 'g15', modelos: {
    g15: { rotulo: 'Tanque de parede dupla 15 m³ (Ø 2 × 6 m) — gasolina, enterrado a 2,4 m', info: 'Fica abaixo do piso (y negativo); no piso aparecem a boca de visita e o bocal de descarga', w: 6.8, d: 2.0, h: 0.1, build: (P, c) => tanque(P, c, 0, -2.4, 0, 6, 2, 'gasolina') },
    e15: { rotulo: 'Tanque 15 m³ — etanol', w: 6.8, d: 2.0, h: 0.1, build: (P, c) => tanque(P, c, 0, -2.4, 0, 6, 2, 'etanol') },
    d30: { rotulo: 'Tanque 30 m³ (Ø 2,5 × 7 m) — diesel', w: 7.8, d: 2.5, h: 0.1, build: (P, c) => tanque(P, c, 0, -2.8, 0, 7, 2.5, 'diesel') },
  } });
  reg('totem-preco', 'Totem de preços', 0x1d4ed8, { padrao: 't7', modelos: { t7: { rotulo: 'Totem de preços 7 m (gasolina, etanol, diesel)', w: 2.4, d: 0.6, h: 7, build: (P, c) => totem(P, c, 0, 0, 7, {}) } } });
  reg('cone', 'Cone e barreira de trânsito', 0xff6a13, { padrao: 'c75', modelos: {
    c75: { rotulo: 'Cone de 75 cm com 3 faixas refletivas (base de 40 cm)', w: 0.4, d: 0.4, h: 0.75, build: (P, c) => cone(P, c, { faixas: [0.35, 0.58, 0.8] }) },
    c50: { rotulo: 'Cone de 50 cm com 2 faixas', w: 0.3, d: 0.3, h: 0.5, build: (P, c) => cone(P, c, { base: 0.3 }) },
    amarelo: { rotulo: 'Cone de 75 cm preto e amarelo', w: 0.4, d: 0.4, h: 0.75, build: (P, c) => cone(P, c, { cor: 0xfacc15, faixas: [0.35, 0.58, 0.8] }) },
    balizador: { rotulo: 'Balizador flexível (delineador) 75 cm', w: 0.3, d: 0.3, h: 0.75, build: (P, c) => cone(P, c, { tipo: 'balizador' }) },
    cavalete: { rotulo: 'Cavalete de obra com faixa zebrada 1,2 m', w: 1.2, d: 0.65, h: 1.0, build: (P, c) => cone(P, c, { tipo: 'cavalete' }) },
    newjersey: { rotulo: 'Barreira New Jersey de concreto (2 m × 0,81 m)', w: 2.0, d: 0.6, h: 0.81, build: (P, c) => cone(P, c, { tipo: 'newjersey' }) },
    barreira_agua: { rotulo: 'Barreira plástica para água (1,2 m)', w: 1.2, d: 0.45, h: 0.8, build: (P, c) => cone(P, c, { tipo: 'barreira_agua' }) },
  } });
  reg('quartel-bombeiros', 'Quartel do Corpo de Bombeiros', 0xb91c1c, { padrao: 'quartel', modelos: {
    quartel: { colisores: colBomb(3), rotulo: 'Quartel 32 × 24 m — 3 portões de 4,0 × 4,5 m, administração, torre de treinamento', w: 32, d: 24, h: 15.4, build: (P, c) => bombeiros(P, c, { portoes: 3 }) },
    posto: { colisores: colBomb(1), rotulo: 'Posto avançado 20 × 18 m — 1 portão', w: 20, d: 18, h: 15.4, build: (P, c) => bombeiros(P, c, { portoes: 1 }) },
  } });
  reg('delegacia-policia', 'Delegacia / Departamento de Polícia', 0x1e3a8a, { padrao: 'delegacia', modelos: {
    delegacia: { colisores: colBloco(0.82, 0.55, -0.15), rotulo: 'Delegacia 26 × 22 m — 2 andares, torre de rádio, vagas de viaturas', w: 26, d: 22, h: 21, build: (P, c) => policia(P, c, { andares: 2, nome: 'DELEGACIA DE POLÍCIA' }) },
    batalhao: { colisores: colBloco(0.82, 0.55, -0.15), rotulo: 'Batalhão / departamento 36 × 26 m — 4 andares', w: 36, d: 26, h: 30, build: (P, c) => policia(P, c, { andares: 4, nome: 'DEPARTAMENTO DE POLÍCIA', torre: 18 }) },
  } });
  reg('hospital', 'Hospital', 0xdc2626, { padrao: 'geral', modelos: {
    geral: { colisores: colBloco(0.86, 0.6, -0.12), rotulo: 'Hospital geral 48 × 36 m — 6 andares, pronto-socorro, heliponto', w: 48, d: 36, h: 25, build: (P, c) => hospital(P, c, { andares: 6, heliponto: true, nome: 'HOSPITAL' }) },
    pronto_socorro: { colisores: colBloco(0.86, 0.6, -0.12), rotulo: 'Pronto-socorro 32 × 26 m — 2 andares', w: 32, d: 26, h: 10, build: (P, c) => hospital(P, c, { andares: 2, nome: 'PRONTO ATENDIMENTO' }) },
    ubs: { colisores: colBloco(0.86, 0.6, -0.12), rotulo: 'UBS (Unidade Básica de Saúde) 26 × 18 m — térrea', w: 26, d: 18, h: 6, build: (P, c) => hospital(P, c, { andares: 1, ubs: true, nome: 'UBS' }) },
  } });
  window.ODCidade = { TIPOLOGIAS, bloco, fachada, placa };
})();
