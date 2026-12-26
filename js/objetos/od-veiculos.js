/* =====================================================================================================================
 * [193ª] VEÍCULOS dirigíveis de verdade (tipo "carro") — substituem o carro antigo de 2 caixas.
 *
 * Pedido verbatim: "Implemente carros que se podem dirigir de verdade, elimine o carro que tem nos objetos atualmente. Pesquise por
 * modelos, marcas, tipos e formatos em sites da marcas do mercado. Busque por datasheets, medidas, especificações. Após isto,
 * implemente no projeto. Os veículos devem ter o motor por baixo do capô e ser sujeito a danos em níveis até o carro ficar
 * inutilizável e pegar fogo."
 *
 * MODELOS (campo "Modelo"; medidas e fichas de fabricante — ver assets/pesquisas/pesquisa-objetos-detalhados.md, seção 8):
 *   popular · hatch · sedã · SUV ·
 *   picape cabine dupla · furgão · esportivo de motor traseiro.
 *   Visual genérico (sem logotipos); a ficha (potência, 0–100, velocidade máxima, massa, pneus, motor) vem do fabricante.
 * CARROCERIA: laterais extrudadas com os arcos das rodas, capô/tampa, para-choques, faróis e lanternas (luz de freio acende ao
 *   frear), estufa de vidro com colunas, teto, retrovisores, maçanetas, placas Mercosul, interior (bancos, painel, volante) e rodas com
 *   pneu, aro, raios e disco de freio. Comprimento no eixo x local (frente = +x, a mesma direção em que o carro anda).
 * MOTOR: debaixo do capô (ou da tampa traseira, no esportivo): bloco, tampa de válvulas, coletor, filtro de ar, bateria, radiador,
 *   reservatórios, alternador e correia — a caixa "Capô aberto" no painel levanta o capô.
 * DIRIGIR (clique no carro no 3D; W/S acelera/freia/ré, A/D vira, E sai): modelo de bicicleta (entre-eixos real, esterço que diminui com
 *   a velocidade), aceleração pela ficha (0–100), velocidade máxima, arrasto, rodas girando e esterçando, rolagem/arfagem da
 *   carroceria, colisão com paredes e objetos (o carro para e leva DANO conforme a velocidade do impacto; o outro carro também).
 * DANO (obj.veiculo.dano 0–100, painel "🚗 Estado" ou batidas):
 *   0–19 intacto · 20–49 amassado (riscos, para-choque torto, para-brisa trincado, um farol quebrado) · 50–79 muito danificado
 *   (capô torto, faróis apagados, retrovisor arrancado, fumaça branca, menos potência) · 80–99 INUTILIZÁVEL (não anda, vidros
 *   estourados, pneu murcho, fumaça preta) · 100 FOGO (chamas, luz tremendo) → depois de 60 s fica CARBONIZADO.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar, canvasTex } = window.ObjDet;
  const TAU = Math.PI * 2;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  function semente(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
  /** Raio do pneu pela medida (ex.: "185/65 R15" → (15 × 25,4 / 2 + 185 × 0,65) mm). */
  function raioPneu(med) { const m = /(\d+)\/(\d+)\s*R(\d+)/i.exec(med || ''); if (!m) return 0.31; return (+m[3] * 25.4 / 2 + +m[1] * +m[2] / 100) / 1000; }
  const estadoDe = (obj) => { const v = obj.veiculo || {}; const d = cl(+v.dano || 0, 0, 100); return { dano: d, nivel: v.queimado ? 5 : d >= 100 ? 4 : d >= 80 ? 3 : d >= 50 ? 2 : d >= 20 ? 1 : 0, queimado: !!v.queimado, fogo: !!v.fogoDesde && !v.queimado, capo: !!v.capoAberto }; };
  const NIVEL = ['Intacto', 'Amassado', 'Muito danificado', 'Inutilizável (não anda)', 'Pegando fogo', 'Carbonizado'];

  /* ─────────── [257ª] interior dos veículos, porta sem "duas portas", amortecedores ───────────
   * Pedidos: "Melhore o interior dos veículos. A animação de abrir e fechar a porta, fica como se tivesse duas portas: a animada e uma
   * outra que fica parada. Deve haver alguma configuração de desempenho para não exibir o interior dos veículos, ficando apenas como um
   * vidro sem reflexo e opaco." / "Todos os veículos devem ter amortecedores."
   * • A porta parada era a LATERAL da carroceria (chapa inteira, com friso e maçaneta desenhados) atrás da porta móvel, e o vidro da
   *   porta era parte da estufa (bloco de vidro fixo). Agora a lateral tem o VÃO da porta recortado (furo no perfil), a estufa tem o vão
   *   da janela da porta recortado e a porta móvel leva o próprio vidro com moldura — ao abrir, sobra só o vão (com o interior).
   * • Configurações 3D › 🚗 Veículos › "Não exibir o interior dos veículos": sem bancos/painel/console e vidros opacos e foscos
   *   (sem reflexo nem transparência); o vão da porta mostra um fundo escuro. Ligado o interior, ele só é desenhado até ~35 m da câmera.
   * • Amortecedores: conjunto mola helicoidal + amortecedor (coilover) em cada roda, por dentro da caixa de roda. */
  const semInterior = (eng) => !!(eng && eng._config && eng._config.veiculosSemInterior3D && !eng._estudio3d);
  /** Vidro opaco e fosco (sem reflexo, sem transparência): quem escolheu não exibir o interior. */
  const vidroOpaco = (K) => K.borracha(0x1e262e);
  /** Vão da porta dianteira (o mesmo retângulo da porta móvel). */
  function vaoPorta(G) { const x0 = G.xw - 0.05, x1 = Math.max(G.xb + 0.03, x0 - 1.25); return { x0, x1, y0: G.portaY0 != null ? G.portaY0 : G.yb + 0.13, y1: G.hb - 0.02 }; }   /* [258ª] portaY0: kombi (porta acima da roda) */
  /** Janela da porta dianteira (polígono x-y, anti-horário), dentro da estufa: folga da coluna A (borda(y) = x da coluna A na altura y),
   *  da coluna B e do teto. null se não couber. */
  function janelaPorta(G, borda, yBase, teto) {
    const yb = yBase + 0.035, xB = G.xb + 0.05; let yt = Math.min(G.hR - 0.07, teto ? teto(xB) - 0.07 : 1e9);
    for (let i = 0; i < 40 && borda(yt) - 0.06 < xB + 0.16 && yt > yb + 0.15; i++) yt -= 0.02;
    if (yt <= yb + 0.15 || borda(yb) - 0.06 <= xB + 0.1) return null;
    const pts = [[xB, yb]]; for (let i = 0; i <= 6; i++) { const y = yb + (yt - yb) * i / 6; pts.push([borda(y) - 0.06, y]); } pts.push([xB, yt]); return pts;
  }
  const caminho = (T, pts, Cls) => { const h = new (Cls || T.Path)(); h.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(([x, y]) => h.lineTo(x, y)); h.closePath(); return h; };
  const retPts = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  /** Amortecedores (coilover: mola helicoidal em anéis + corpo do amortecedor + copo superior) por dentro de cada roda. */
  function amortecedores(B, c, G, W, soFrente) {
    const K = c.K, mola = K.pintado(0xb91c1c), corpo = K.metal(0x2f3338, 0.4), haste = K.cromo();
    (soFrente ? [G.xf] : [G.xf, G.xr]).forEach((x) => [-1, 1].forEach((k) => {
      const z = k * (W / 2 - 0.36), y0 = G.rr + 0.04, alt = Math.min(0.42, (x === G.xf ? Math.min(G.hf, G.hb) : G.hb) - G.rr - 0.1); if (alt < 0.12) return;   /* [378ª] na frente o limite é o capô (as molas atravessavam o capô do esportivo e do besouro) */
      B.cil(0.026, 0.026, alt * 0.55, x, y0 + alt * 0.275, z, corpo, { seg: 8 }); B.cil(0.011, 0.011, alt * 0.5, x, y0 + alt * 0.72, z, haste, { seg: 6 });
      /* [378ª] mola de verdade (hélice de 3,5 voltas, do prato de baixo ao de cima): eram quatro anéis soltos em volta da haste */
      const V3 = c.T.Vector3, np = 28, V = []; for (let i = 0; i <= np; i++) { const a = i / 8 * TAU; V.push(new V3(Math.cos(a) * 0.052, alt * (0.2 + 0.8 * i / np), Math.sin(a) * 0.052)); } B.add(new c.T.TubeGeometry(new c.T.CatmullRomCurve3(V), np, 0.009, 4, false), mola, x, y0, z);
      B.cil(0.07, 0.06, 0.03, x, y0 + alt, z, corpo, { seg: 10 }); B.cil(0.06, 0.06, 0.012, x, y0 + alt * 0.2, z, corpo, { seg: 10 });
      /* [378ª] "partes voando": o amortecedor não encostava em nada — em cima, a torre soldada na lateral; embaixo, a manga até o eixo da roda */
      B.caixa(0.16, 0.02, 0.33, x, y0 + alt + 0.018, z + k * 0.155, corpo); B.caixa(0.05, 0.09, 0.05, x, y0 - 0.03, z, corpo);
    }));
  }
  /** Interior do carro (sub 'interior_veiculo'): bancos com abas, cabeceiras e cintos, banco traseiro com encosto, painel com quadro de
   *  instrumentos e central multimídia, console com câmbio e freio de mão, pedais, volante com raios, forro do teto, retrovisor interno e
   *  quebra-sóis; viatura com grade divisória; ambulância com maca. Escondido: só um fundo escuro na cabine. */
  function interiorCarro(B, c, G, m, est, preto, opc) {
    const { K } = c, W = G.W, cabX0 = opc.xTras, cabX1 = G.xw - 0.05, xRF = opc.xrf != null ? opc.xrf : G.xrf, xRR = opc.xrr != null ? opc.xrr : G.xrr, yb0 = G.yb;
    if (semInterior(c.engine)) { B.caixa(cabX1 - cabX0, G.hR - yb0 - 0.14, W - 0.14, (cabX0 + cabX1) / 2, (yb0 + G.hR) / 2 - 0.02, 0, K.borracha(0x0b0c0e)); return; }
    if (opc.yPiso != null) G = Object.assign({}, G, { yb: opc.yPiso });   /* [258ª] piso da cabine elevado (caminhão, kombi): tudo sobe junto */
    B.sub(0, 0, 0, { parte: 'interior_veiculo' }, (I) => {
      const q = est.queimado, assento = q ? K.pintado(0x181614) : K.tecido(m.interior || 0x2b2d31), plast = q ? preto : K.plastico(0x1f2023, 0.6), claro = q ? preto : K.tecido(0x8d8f93);
      if (opc.yPiso != null) I.caixa(cabX1 - cabX0 - 0.06, opc.yPiso - yb0, W - 0.12, (cabX0 + cabX1) / 2, (yb0 + opc.yPiso) / 2, 0, plast);   /* [258ª] base do piso elevado */
      const cinto = K.plastico(0x2a2c30, 0.8), metal = K.metal(0x8b9097, 0.4), yS = G.yb + 0.28, xS = G.xw - 0.75, ws = W * 0.32;
      I.caixa(cabX1 - cabX0 - 0.1, 0.012, W - 0.14, (cabX0 + cabX1) / 2, G.yb + 0.062, 0, K.tecido(0x232427));   /* carpete */
      [-1, 1].forEach((k) => {
        const z = k * W * 0.22;
        I.caixa(0.42, yS - G.yb - 0.12, ws * 0.7, xS, (yS + G.yb) / 2, z, plast);                                         /* base e trilhos */
        I.caixa(0.5, 0.11, ws, xS, yS, z, assento, { r: 0.04 });                                                             /* assento */
        [-1, 1].forEach((j) => I.caixa(0.46, 0.06, 0.055, xS, yS + 0.07, z + j * (ws / 2 - 0.03), assento, { r: 0.02 }));  /* abas laterais */
        I.caixa(0.1, 0.6, ws, xS - 0.27, yS + 0.33, z, assento, { r: 0.04, rz: 0.15 });                                       /* encosto */
        [-1, 1].forEach((j) => I.caixa(0.09, 0.5, 0.06, xS - 0.24, yS + 0.33, z + j * (ws / 2 - 0.02), assento, { r: 0.02, rz: 0.15 }));
        I.caixa(0.08, 0.15, ws * 0.56, xS - 0.34, yS + 0.73, z, assento, { r: 0.04 });                                       /* cabeceira */
        [-0.06, 0.06].forEach((dz) => I.cil(0.006, 0.006, 0.1, xS - 0.335, yS + 0.62, z + dz, metal, { seg: 6 }));
        const zP = k * (W / 2 - 0.09);   /* cinto de segurança: da coluna B até a fivela */
        I.tubo([[G.xb + 0.02, G.hR - 0.18, zP], [xS - 0.2, yS + 0.42, z + k * ws * 0.2], [xS + 0.05, yS + 0.08, z - k * ws * 0.5]], 0.012, cinto, { seg: 4 });
        I.caixa(0.06, 0.08, 0.03, xS + 0.05, yS + 0.06, z - k * (ws / 2 + 0.02), plast);                                       /* fivela */
        I.caixa(0.18, 0.012, W * 0.2, xRF - 0.12, G.hR - 0.07, k * W * 0.22, claro, { rz: 0.25 });                          /* quebra-sol */
      });
      if (opc.fileiras) opc.fileiras.forEach((xT) => {   /* [258ª] fileiras de banco (kombi, van de passageiros): com corredor do lado da porta corrediça (+z) */
        const wB = opc.corredor ? W * 0.6 : W * 0.8, zc = opc.corredor ? -W * 0.1 : 0;
        I.caixa(0.36, yS - G.yb - 0.06, wB * 0.85, xT, (yS + G.yb) / 2, zc, plast);
        I.caixa(0.48, 0.12, wB, xT, yS, zc, assento, { r: 0.04 }); I.caixa(0.1, 0.55, wB, xT - 0.27, yS + 0.31, zc, assento, { r: 0.04, rz: 0.15 });
        const n = Math.max(2, Math.round(wB / 0.45)); for (let j = 0; j < n; j++) I.caixa(0.07, 0.12, wB / n - 0.08, xT - 0.33, yS + 0.64, zc - wB / 2 + (j + 0.5) * wB / n, assento, { r: 0.03 });
      });
      else if (!m.doisLugares && m.estilo !== 'esportivo' && m.estilo !== 'van' && m.estilo !== 'caminhao' && m.estilo !== 'kombi') {   /* banco traseiro com encosto e cabeceiras */
        const xT = G.xb - 0.55; I.caixa(0.5, 0.12, W * 0.78, xT, yS, 0, assento, { r: 0.04 });
        I.caixa(0.1, 0.55, W * 0.78, xT - 0.27, yS + 0.31, 0, assento, { r: 0.04, rz: 0.2 }); [-1, 0, 1].forEach((j) => I.caixa(0.07, 0.13, W * 0.15, xT - 0.34, yS + 0.66, j * W * 0.28, assento, { r: 0.03 }));
      }
      /* painel, quadro de instrumentos, central multimídia, saídas de ar, porta-luvas */
      const xD = G.xw - 0.2, yD = G.hb - 0.07;
      I.caixa(0.34, 0.2, W - 0.14, xD, yD, 0, plast, { r: 0.05 });
      I.caixa(0.12, 0.1, W * 0.26, xD - 0.16, yD + 0.12, -W * 0.22, plast, { r: 0.03 });                                       /* capuz do quadro */
      I.caixa(0.012, 0.08, W * 0.22, xD - 0.215, yD + 0.08, -W * 0.22, q ? preto : K.textura('quadroInstrumentos', (g, w, h) => {
        g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h);
        [[w * 0.27, '#38bdf8'], [w * 0.73, '#f97316']].forEach(([cx, cor]) => { g.strokeStyle = '#d1d5db'; g.lineWidth = 3; g.beginPath(); g.arc(cx, h * 0.6, h * 0.36, Math.PI * 0.8, Math.PI * 2.2); g.stroke(); for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.8 + 1.4 * i / 8); g.beginPath(); g.moveTo(cx + Math.cos(a) * h * 0.3, h * 0.6 + Math.sin(a) * h * 0.3); g.lineTo(cx + Math.cos(a) * h * 0.36, h * 0.6 + Math.sin(a) * h * 0.36); g.stroke(); } g.strokeStyle = cor; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, h * 0.6); g.lineTo(cx + Math.cos(Math.PI * 1.25) * h * 0.32, h * 0.6 + Math.sin(Math.PI * 1.25) * h * 0.32); g.stroke(); });
        g.fillStyle = '#a3e635'; g.font = 'bold 14px Arial'; g.textAlign = 'center'; g.fillText('D  ·  21°C', w / 2, h * 0.88);
      }, 256, 96, { emissive: 0x333333 }), { ry: 0 });
      I.caixa(0.012, 0.14, 0.24, xD - 0.18, yD + 0.1, 0, K.tela ? K.tela(0x0b1220) : preto, { rz: 0.15 });                    /* central multimídia */
      [-0.4, -0.08, 0.08, 0.4].forEach((f) => I.caixa(0.02, 0.04, 0.09, xD - 0.17, yD + 0.02, f * W, preto));                   /* saídas de ar */
      I.caixa(0.012, 0.012, W * 0.3, xD - 0.17, yD - 0.06, W * 0.24, preto);                                                   /* porta-luvas */
      /* console central: câmbio, freio de mão, porta-copos, apoio de braço */
      I.caixa(0.75, 0.2, 0.2, xS + 0.05, G.yb + 0.17, 0, plast, { r: 0.03 }); I.caixa(0.28, 0.3, 0.2, xD - 0.12, G.yb + 0.27, 0, plast, { r: 0.04 });
      I.cil(0.008, 0.008, 0.13, xS + 0.2, G.yb + 0.33, 0, metal, { rz: 0.2, seg: 6 }); I.esfera(0.028, xS + 0.21, G.yb + 0.4, 0, preto, { seg: 10, segV: 8 });   /* alavanca do câmbio */
      I.caixa(0.2, 0.025, 0.035, xS - 0.08, G.yb + 0.3, 0, preto, { rz: 0.35, r: 0.008 });                                    /* freio de mão */
      I.caixa(0.22, 0.05, 0.16, xS - 0.25, G.yb + 0.3, 0, assento, { r: 0.02 });                                              /* apoio de braço */
      /* volante com raios e coluna, pedais */
      const xV = G.xw - 0.45, yV = G.hb + 0.02, zV = -W * 0.22;
      I.toro(0.18, 0.02, xV, yV, zV, preto, { ry: Math.PI / 2, rx: 0.4, seg: 24 });
      [0, 2.2, -2.2].forEach((a) => I.caixa(0.012, 0.16, 0.03, xV, yV + Math.cos(a) * 0.08, zV + Math.sin(a) * 0.08, preto, { rx: -a, rz: 0.4 }));
      I.caixa(0.05, 0.07, 0.07, xV, yV, zV, plast, { rz: 0.4, r: 0.02 }); I.cil(0.025, 0.03, 0.3, xV + 0.13, yV - 0.06, zV, plast, { rz: 1.15, seg: 8 });
      [-0.09, 0, 0.09].forEach((dz, i) => I.caixa(0.03, 0.08, i === 2 ? 0.08 : 0.05, G.xw - 0.12, G.yb + 0.16, zV + dz + 0.02, metal, { rz: -0.4 })); [-0.09, 0, 0.09].forEach((dz) => I.caixa(0.01, 0.13, 0.012, G.xw - 0.1, G.yb + 0.085, zV + dz + 0.02, metal, { rz: 0.25, semArred: true }));   /* pedais, com as hastes */
      /* forro do teto, retrovisor interno, luz de cortesia */
      if (xRF - xRR > 0.35) I.caixa(xRF - xRR - 0.1, 0.014, W * 0.66, (xRF + xRR) / 2, G.hR - 0.045, 0, claro);
      I.caixa(0.03, 0.06, 0.22, xRF - 0.1, G.hR - 0.12, 0, plast, { r: 0.015 }); I.cil(0.008, 0.008, 0.06, xRF - 0.09, G.hR - 0.07, 0, plast, { seg: 6 });
      I.caixa(0.1, 0.012, 0.16, (xRF + G.xb) / 2, G.hR - 0.055, 0, K.plastico(0xe5e7eb, 0.3));
      if (m.pintura === 'policia') I.caixa(0.03, G.hR - G.yb - 0.35, W - 0.2, G.xb - 0.12, (G.hR + G.yb) / 2 + 0.05, 0, K.textura('gradePolicia', (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#1f2937'; g.lineWidth = 3; for (let x = 0; x < w; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, 128, 128, { transparent: true, alphaTest: 0.3, side: c.T.DoubleSide }));
      if (m.pintura === 'ambulancia') {   /* maca com colchão, armário e cilindro de oxigênio */
        const xm = (G.xb + -G.L / 2) / 2; I.caixa(1.9, 0.08, 0.58, xm, G.yb + 0.55, 0.1, K.plastico(0xf1f5f9, 0.5), { r: 0.03 }); I.caixa(1.85, 0.05, 0.55, xm, G.yb + 0.62, 0.1, K.tecido(0xf97316), { r: 0.02 });
        [-0.8, 0.8].forEach((dx) => [-0.2, 0.4].forEach((dz) => I.cil(0.015, 0.015, 0.45, xm + dx, G.yb + 0.3, dz, metal, { seg: 6 })));
        I.caixa(1.6, 1.2, 0.35, xm, G.yb + 0.75, -W / 2 + 0.25, K.plastico(0xe5e7eb, 0.4), { r: 0.02 }); I.cil(0.08, 0.08, 0.9, xm + 0.9, G.yb + 0.55, -W / 2 + 0.45, K.pintado(0x16a34a), { seg: 10 });
        /* [363ª G] "Na parte de trás, dentro do veículo, deve ter um espaço para colocar a maca e o paciente." — baú revestido (antes, aberto,
           via-se o avesso da carroceria): paredes laterais e divisória da cabine com janela de comunicação, banco do socorrista do lado
           oposto ao armário, trilho de fixação da maca no piso e luz de teto. A maca fica no trilho; o espaço livre é o do paciente. */
        const xa = -G.L / 2 + 0.06, xd = G.xb - 0.06, yf = G.yb + 0.07, yt = G.hR - 0.052, rev = K.plastico(0xf3f4f6, 0.6), zW = W / 2 - 0.06;
        [-1, 1].forEach((k) => I.caixa(xd - xa, yt - yf, 0.015, (xa + xd) / 2, (yf + yt) / 2, k * zW, rev));
        const hj = 0.35, yj = yt - 0.45; I.caixa(0.03, yj - hj / 2 - yf, 2 * zW - 0.02, xd, (yf + yj - hj / 2) / 2, 0, rev); I.caixa(0.03, yt - (yj + hj / 2), 2 * zW - 0.02, xd, (yt + yj + hj / 2) / 2, 0, rev);
        [-1, 1].forEach((k) => I.caixa(0.03, hj, zW - 0.32, xd, yj, k * (zW + 0.3) / 2 + k * 0.0, rev));   /* laterais da janela (vão de 60 cm) */
        I.caixa(0.008, hj, 0.6, xd, yj, 0, K.vidro(0xcfe3f0, 0.3));
        I.caixa(1.3, 0.06, 0.42, xm + 0.1, G.yb + 0.48, zW - 0.22, K.tecido(0x1e3a8a), { r: 0.02 }); I.caixa(1.3, 0.45, 0.06, xm + 0.1, G.yb + 0.75, zW - 0.04, K.tecido(0x1e3a8a), { r: 0.02 });   /* banco e encosto do socorrista */
        [-0.55, 0.55].forEach((dx) => I.caixa(0.04, G.yb + 0.45 - yf, 0.38, xm + 0.1 + dx, (yf + G.yb + 0.45) / 2, zW - 0.22, metal));
        I.caixa(2.0, 0.012, 0.06, xm, yf + 0.006, 0.1, metal); I.caixa(0.5, 0.012, 0.2, xm, yt - 0.006, 0, K.emissor(0xffffff, 0.8));
      }
    });
  }

  // ─────────────────────────── texturas ───────────────────────────
  const placaTex = (T, txt) => canvasTex(T, 'placa_' + txt, 256, 84, (g, w, h) => {
    g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4fa3'; g.fillRect(0, 0, w, 20); g.fillStyle = '#fff'; g.font = 'bold 13px Arial'; g.textAlign = 'center'; g.fillText('BRASIL', w / 2, 15);
    g.fillStyle = '#111'; g.font = 'bold 44px "Arial Narrow", Arial'; g.fillText(txt, w / 2, 70); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  });
  const grade = (T) => canvasTex(T, 'grade_carro', 128, 64, (g, w, h) => { g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2b2e'; for (let y = 4; y < h; y += 8) for (let x = (y / 8 % 2) * 5; x < w; x += 10) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 3); g.lineTo(x, y + 6); g.lineTo(x - 5, y + 3); g.fill(); } });
  const trinca = (T) => canvasTex(T, 'vidro_trincado_carro', 256, 256, (g, w, h) => {
    const r = semente('trinca'); g.fillStyle = 'rgba(40,52,62,0.55)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(235,240,245,0.95)'; g.lineWidth = 1.3;
    [[0.3, 0.4], [0.7, 0.6]].forEach(([fx, fy]) => { const cx = w * fx, cy = h * fy; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + r(); g.beginPath(); g.moveTo(cx, cy); let x = cx, y = cy; for (let k = 0; k < 6; k++) { x += Math.cos(a + (r() - 0.5) * 0.4) * 18; y += Math.sin(a + (r() - 0.5) * 0.4) * 18; g.lineTo(x, y); } g.stroke(); } for (let k = 1; k < 4; k++) { g.beginPath(); g.arc(cx, cy, k * 16 + r() * 6, 0, TAU); g.stroke(); } });
  });
  const riscos = (T) => canvasTex(T, 'riscos_carro', 256, 128, (g, w, h) => { const r = semente('riscos'); g.clearRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(30,30,32,' + (0.25 + r() * 0.5) + ')'; g.lineWidth = 0.6 + r() * 2; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + 20 + r() * 60, y + (r() - 0.5) * 12); g.stroke(); } for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(20,20,22,0.35)'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 20, 5 + r() * 10, r() * 3, 0, TAU); g.fill(); } });

  // ─────────────────────────── geometria da carroceria ───────────────────────────
  /** Proporções da silhueta por estilo (x: traseira −L/2 → frente +L/2). */
  function geometria(m, L, W, H) {
    const wb = m.wb * (L / m.L), fo = m.fo != null ? m.fo * (L / m.L) : m.motorTraseiro ? (L - wb) * 0.42 : (L - wb) * (m.estilo === 'van' ? 0.5 : 0.56), xf = L / 2 - fo, xr = xf - wb;   /* [258ª] m.fo: balanço dianteiro da ficha (caminhões) */
    const rr = raioPneu(m.pneu), yb = Math.max(0.11, (m.solo || 0.15)), hbF = { hatch: 0.64, popular: 0.64, sedan: 0.65, suv: 0.62, picape: 0.6, van: 0.46, esportivo: 0.63, kombi: 0.53 }[m.estilo] || 0.64;
    const cam = m.estilo === 'caminhao', bic = cam && !!m.bicudo;
    const hb = cam ? (bic ? 1.72 : m.carga && m.carga !== 'bombeiro' ? 1.9 : 1.45) : H * hbF, hf = cam ? (bic ? 1.58 : hb) : m.estilo === 'kombi' ? hb : m.estilo === 'esportivo' ? H * 0.5 : m.estilo === 'van' ? hb - 0.05 : hb - (m.estilo === 'suv' || m.estilo === 'picape' ? 0.1 : 0.17);
    let xw, xrf, xrr, xrb;
    if (m.estilo === 'van') { xw = L / 2 - 0.6; xrf = xw - 0.55; xrr = -L / 2 + 0.03; xrb = -L / 2 + 0.03; }
    else if (m.estilo === 'kombi') { xw = L / 2 - 0.14; xrf = L / 2 - 0.36; xrr = -L / 2 + 0.1; xrb = -L / 2 + 0.04; }   /* [258ª] frente reta: cabine sobre o eixo dianteiro */
    else if (bic) { xw = L / 2 - 2.05; xrf = xw - 0.22; xrr = xw - 1.6; xrb = xrr; }   /* [258ª] caminhão antigo "bicudo": capô longo à frente da cabine */
    else if (cam) { xw = L / 2 - 0.12; xrf = L / 2 - 0.4; xrr = L / 2 - 2.35; xrb = L / 2 - 2.35; }   /* [194ª] cabine avançada (motor embaixo da cabine) */
    else if (m.estilo === 'picape') { xw = xf - 0.42; xrf = xw - 0.62; xrr = xrf - 1.05; xrb = xrr - 0.06; }
    else if (m.estilo === 'sedan') { xw = xf - 0.45; xrf = xw - 0.72; xrr = -L / 2 + 1.25; xrb = -L / 2 + 0.72; }
    else if (m.estilo === 'esportivo') { xw = xf - 0.62; xrf = xw - 0.62; xrr = -L / 2 + 1.35; xrb = -L / 2 + 0.3; }
    else if (m.estilo === 'suv') { xw = xf - 0.42; xrf = xw - 0.65; xrr = -L / 2 + 0.28; xrb = -L / 2 + 0.07; }
    else { xw = xf - 0.38; xrf = xw - 0.7; xrr = -L / 2 + 0.5; xrb = -L / 2 + 0.1; }
    const xb = m.estilo === 'kombi' ? xw - 0.95 : (xw + xrr) / 2 + (m.estilo === 'picape' ? -0.05 : bic ? 0.1 : 0.08);   /* coluna B */
    const hR = cam ? (bic ? H - 0.04 : Math.min(H - 0.3, 3.0)) : H - 0.035;
    const G = { L, W, H, wb, xf, xr, rr, yb, hb, hf, xw, xrf, xrr, xrb, xb, hR };
    if (m.estilo === 'kombi') G.portaY0 = rr * 2 + 0.1;   /* [258ª] a porta da cabine fica ACIMA da roda dianteira */
    return G;
  }
  /** [258ª] Caminhões de carga e o antigo: a chapa lateral é só a da CABINE (atrás dela ficam o chassi e a carroceria). */
  function lateraisCabine(T, G, m) {
    const { L, rr, yb, hb, hf, xw, xrb, xf } = G, Ra = rr + 0.06, x0 = xrb - 0.02, s = new T.Shape();
    if (m.bicudo) { const yc = Math.max(yb + 0.35, rr * 1.55); s.moveTo(x0, yc); s.lineTo(xw + 0.04, yc); s.lineTo(xw + 0.04, hb); s.lineTo(x0, hb); s.closePath(); return s; }
    const yc = Math.min(yb + 0.3, rr);
    s.moveTo(x0, yc); s.lineTo(xf - Ra, yc); s.absarc(xf, rr, Ra, Math.PI, 0, true); s.lineTo(xf + Ra, yc);
    s.lineTo(L / 2 - 0.06, yc); s.lineTo(L / 2, yc + 0.1); s.lineTo(L / 2, hf - 0.12); s.quadraticCurveTo(L / 2, hf, L / 2 - 0.12, hf); s.lineTo(xw, hb); s.lineTo(x0, hb); s.closePath();
    return s;
  }
  function laterais(T, G, m) {
    if (m.estilo === 'caminhao' && ((m.carga && m.carga !== 'bombeiro') || m.bicudo)) return lateraisCabine(T, G, m);   /* [258ª] */
    const { L, rr, yb, hb, hf, xw, xrb, xf, xr } = G, Ra = rr + 0.045, s = new T.Shape();
    s.moveTo(-L / 2, yb + 0.1); s.lineTo(-L / 2 + 0.05, yb);
    [xr, xf].forEach((x) => { s.lineTo(x - Ra, yb); s.lineTo(x - Ra, Math.max(yb, rr)); s.absarc(x, rr, Ra, Math.PI, 0, true); s.lineTo(x + Ra, yb); });
    s.lineTo(L / 2 - 0.06, yb); s.lineTo(L / 2, yb + 0.12); s.lineTo(L / 2, hf - 0.12); s.quadraticCurveTo(L / 2, hf, L / 2 - 0.14, hf);
    s.lineTo(xw, hb);
    if (m.estilo === 'sedan') { s.lineTo(xrb, hb); s.lineTo(-L / 2 + 0.12, hb - 0.03); s.quadraticCurveTo(-L / 2, hb - 0.05, -L / 2, hb - 0.24); }
    else if (m.estilo === 'esportivo') { s.lineTo(xrb + 0.2, hb - 0.02); s.quadraticCurveTo(-L / 2 + 0.05, hb - 0.08, -L / 2, hb - 0.3); }
    else { s.lineTo(Math.min(xrb, -L / 2 + 0.06), hb); s.quadraticCurveTo(-L / 2, hb - 0.02, -L / 2, hb - 0.2); }
    s.closePath();
    if (m.estilo !== 'caminhao') { const v = vaoPorta(G); s.holes.push(caminho(T, retPts(v.x1 + 0.03, v.x0 - 0.03, v.y0 + 0.04, v.y1 - 0.015))); }   /* [257ª] vão da porta (a porta móvel cobre) */
    return s;
  }

  // ─────────────────────────── motor ───────────────────────────
  function motor(P, c, G, m, xc) {
    const { K } = c, mt = m.motor || {}, n = mt.cil || 4, dies = /diesel/i.test(mt.comb || ''), yb = G.yb + 0.08, hBay = Math.min(0.45, (m.motorTraseiro ? G.hb - 0.1 : G.hf) - yb - 0.06);
    const bl = 0.11 * n * 0.55 + 0.22, larg = mt.layout === 'boxer' ? 0.62 : 0.32, al = hBay * 0.62;
    const blocoCor = dies ? 0x3a3d42 : 0x5d6168, tampaCor = mt.turbo ? 0xb91c1c : dies ? 0x1f2937 : 0x6b7280;
    P.caixa(larg * 0.82, al, bl, xc, yb + al / 2, 0, K.metal(blocoCor, 0.55), { r: 0.02 });                                            /* bloco (transversal) */
    if (mt.layout === 'boxer') [-1, 1].forEach((k) => { P.caixa(0.08, al * 0.5, bl * 0.9, xc + k * larg * 0.45, yb + al * 0.45, 0, K.pintado(0x111111), { r: 0.015 }); });
    else P.caixa(larg * 0.55, 0.06, bl * 0.9, xc, yb + al + 0.03, 0, K.pintado(tampaCor), { r: 0.02 });                              /* tampa de válvulas */
    for (let i = 0; i < n; i++) { const z = -bl / 2 + (i + 0.5) * bl / n; P.tubo([[xc + larg * 0.1, yb + al + 0.05, z], [xc + larg * 0.32, yb + al + 0.1, z], [xc + larg * 0.4, yb + al + 0.02, z * 0.4]], 0.018, K.metal(0x9aa0a6, 0.4), { curvo: true, seg: 6 }); }   /* coletor de admissão */
    P.cil(0.05, 0.05, bl * 0.7, xc + larg * 0.42, yb + al + 0.02, 0, K.metal(0x9aa0a6), { rx: Math.PI / 2, seg: 14 });               /* plenum */
    P.caixa(0.18, 0.1, 0.24, xc - larg * 0.1, yb + al + 0.14, -G.W * 0.28, K.plastico(0x1b1c1e, 0.6), { r: 0.02 });                  /* caixa do filtro de ar */
    P.tubo([[xc - larg * 0.1, yb + al + 0.14, -G.W * 0.16], [xc + larg * 0.2, yb + al + 0.12, -bl * 0.3], [xc + larg * 0.4, yb + al + 0.04, -bl * 0.35]], 0.035, K.borracha(0x16171a), { curvo: true, seg: 8 });
    if (mt.turbo) P.torno([[0.0, -0.04], [0.06, -0.035], [0.065, 0.02], [0.03, 0.05], [0, 0.05]], xc - larg * 0.4, yb + al * 0.6, bl * 0.25, K.metal(0x9ca3af, 0.3), { seg: 16, rz: Math.PI / 2 });   /* turbina */
    P.caixa(0.17, 0.18, 0.25, xc - 0.04, yb + 0.09, G.W * 0.3, K.plastico(0x111111, 0.6), { r: 0.01 });                               /* bateria */
    [[-0.05, 0xb91c1c], [0.05, 0x111111]].forEach(([dz, cor]) => P.cil(0.015, 0.015, 0.02, xc - 0.07, yb + 0.19, G.W * 0.3 + dz, K.plastico(cor)));
    P.caixa(0.05, hBay * 0.875 + 0.04, G.W * 0.72, m.motorTraseiro ? xc - larg * 0.7 : xc + larg * 0.85, yb + hBay * 0.4375 - 0.02, 0, K.pintado(0x2b2d31));   /* radiador (apoiado no assoalho) */
    /* [378ª] "partes voando": filtro de ar, fusíveis e reservatórios flutuavam no cofre — ficam em duas bandejas presas às laterais */
    { const yB = yb + al - 0.021, zE = G.W / 2 - 0.05, zI = G.W * 0.27, chapa = K.metal(0x33373d, 0.5); [-1, 1].forEach((k) => P.caixa(0.36, 0.012, zE - zI, xc - 0.02, yB, k * (zE + zI) / 2, chapa)); P.caixa(0.08, 0.11, 0.05, xc - larg * 0.1, yB + 0.06, -G.W * 0.28, chapa); }
    P.cil(0.05, 0.05, 0.12, xc + 0.08, yb + al + 0.045, G.W * 0.32, K.vidro(0xf2f2ee, 0.75), { seg: 12 });                              /* reservatório de arrefecimento */
    P.cil(0.03, 0.03, 0.07, xc - 0.12, yb + al + 0.02, G.W * 0.36, K.plastico(0xf5d77a, 0.5), { seg: 10 });                             /* fluido de freio */
    P.caixa(0.14, 0.07, 0.12, xc - 0.02, yb + al + 0.02, -G.W * 0.38, K.plastico(0x1c1c1e), { r: 0.01 });                              /* caixa de fusíveis */
    P.cilDeitado(0.05, 0.08, 'x', xc - larg * 0.45, yb + al * 0.7, -bl * 0.35, K.metal(0x9aa0a6), { seg: 14 });                        /* alternador */
    P.tubo([[xc - larg * 0.45, yb + al * 0.7 + 0.05, -bl * 0.35], [xc - larg * 0.45, yb + al * 0.25, -bl * 0.5], [xc - larg * 0.45, yb + al * 0.7 - 0.05, -bl * 0.35]], 0.006, K.borracha(), { curvo: true, seg: 4 });   /* correia */
    return { x: xc, y: yb + al };
  }

  // ─────────────────────────── roda ───────────────────────────
  function eixosRodas(P, c, G, m, W, wpn) {
    const K = c.K; if (K.wf) return; const zc = W / 2 - (raioPneu(m.pneu) > 0.37 ? 0.15 : 0.12) - wpn / 2 + 0.01, ac = K.metal(0x3f4247, 0.5), cf = K.borracha(0x111111), tr = m.motorTraseiro || /traseira/.test(m.tracao || '') ? G.xr : G.xf;
      [G.xf, G.xr].forEach((x) => { const y = G.rr, mot = x === tr || !!m.eletrico, dif = mot && x === G.xr && !m.motorTraseiro && !m.eletrico;
        /* tração dianteira/motor traseiro: os semieixos saem da caixa de câmbio colada ao motor (z ≈ 25 cm); tração traseira: do diferencial;
           elétrico: de cada motor elétrico (z ≈ 16 cm) */
        const z0 = dif ? 0.13 : m.eletrico ? 0.16 : 0.25;
        if (dif) P.caixa(0.22, 0.2, 0.26, x, y, 0, K.metal(0x5b5f66, 0.5), { r: 0.04 });
        if (mot) [-1, 1].forEach((k) => { P.cilDeitado(0.016, zc - z0, 'z', x, y, k * (z0 + (zc - z0) / 2), ac, { seg: 8 }); [z0 + 0.04, zc - 0.05].forEach((zz) => P.cil(0.03, 0.03, 0.07, x, y, k * zz, cf, { rx: Math.PI / 2, seg: 10 })); });
        else P.cilDeitado(0.028, 2 * zc, 'z', x, y, 0, ac, { seg: 10 }); });
  }
  function roda(Q, c, G, m, est, lado, murcha) {
    const { K } = c, R = G.rr, raro = (+((/R(\d+)/i.exec(m.pneu || '') || [])[1]) || 15) * 0.0254 / 2, wp = cl((+((/(\d+)\//.exec(m.pneu || '') || [])[1]) || 185) / 1000, 0.15, 0.3);
    const yS = murcha ? 0.88 : 1;
    if (!est.queimado) Q.torno([[raro + 0.01, -wp / 2], [R - 0.02, -wp / 2], [R, -wp / 2 + 0.035], [R, wp / 2 - 0.035], [R - 0.02, wp / 2], [raro + 0.01, wp / 2]], 0, 0, 0, K.borracha(0x141414), { seg: 28, rx: Math.PI / 2, sy: yS });   /* pneu */
    const aro = est.queimado ? K.pintado(0x2a2624) : K.metal(m.corAro || 0xb9bec5, 0.3);
    Q.cil(raro, raro, wp * 0.9, 0, 0, 0, aro, { rx: Math.PI / 2, seg: 24, aberto: true });
    Q.cil(raro * 0.98, raro * 0.98, 0.01, 0, 0, lado * (wp * 0.35), est.queimado ? aro : K.pintado(0x2a2c30), { rx: Math.PI / 2, seg: 24 });   /* fundo do aro */
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; Q.caixa(raro * 0.9, 0.035, 0.02, Math.cos(a) * raro * 0.48, Math.sin(a) * raro * 0.48, lado * (wp * 0.4), aro, { rz: a }); }   /* raios */
    Q.cil(0.045, 0.05, 0.03, 0, 0, lado * (wp * 0.42), aro, { rx: Math.PI / 2, seg: 16 });
    Q.cil(raro * 0.78, raro * 0.78, 0.012, 0, 0, -lado * 0.02, K.metal(0x8b8f95, 0.45), { rx: Math.PI / 2, seg: 24 });   /* disco de freio */
    Q.cil(0.034, 0.034, wp * 0.85, 0, 0, -lado * wp * 0.03, K.metal(0x3f4247, 0.5), { rx: Math.PI / 2, seg: 8 });   /* [378ª] cubo: o disco pairava dentro do aro, sem ligação com o eixo */
  }

  // ─────────────────────────── [251ª] luzes com material próprio por carro, setas, ré e portas móveis ───────────────────────────
  /** Materiais de luz do carro (um conjunto por carro: o sistema acende/apaga cada um sem afetar os outros). */
  function luzesDe(c, T) {
    if (c.luzes) return c.luzes;
    const mk = (cor, emis, i) => new T.MeshStandardMaterial({ color: cor, emissive: emis, emissiveIntensity: i, roughness: 0.25, metalness: 0.1 });
    c.luzes = { farol: mk(0xf4f7ff, 0xfff4dc, 0.35), setaE: mk(0xb45309, 0xffa21a, 0), setaD: mk(0xb45309, 0xffa21a, 0), re: mk(0xe5e7eb, 0xffffff, 0) };
    return c.luzes;
  }
  /** Setas (frente e traseira, nos cantos), luz de ré e as duas portas dianteiras como peças móveis (dobradiça na frente). */
  function sinalizacaoEportas(B, c, G, m, est, tinta, preto, jp) {
    const { T, K } = c, L = G.L, W = G.W, lz = luzesDe(c, T), q = est.queimado;
    [-1, 1].forEach((k) => {
      const mat = q ? preto : (k < 0 ? lz.setaE : lz.setaD);
      B.caixa(0.05, 0.045, W * 0.09, G.xSeta != null ? G.xSeta : L / 2 - 0.016, G.hf - 0.17, k * W * (G.xSeta != null ? 0.385 : m.bicudo ? 0.33 : 0.43), mat, { r: 0.01 });                     /* seta dianteira — [378ª] na face da frente (ficava enterrada na chapa e a luz não se via) */
      const yT = G.yTras != null ? G.yTras : G.hb - 0.32, xT = G.xTrasF ? G.xTrasF(yT) : G.xTras != null ? G.xTras : -L / 2 - 0.008;   /* [258ª] caminhão: na travessa traseira do chassi */
      B.caixa(0.03, 0.06, W * 0.1, xT, yT, k * W * 0.41, mat, { r: 0.01 });                                         /* seta traseira */
      B.caixa(0.03, 0.04, W * 0.12, G.xTrasF ? G.xTrasF(yT - 0.08) : xT, yT - 0.08, k * W * 0.24, q ? preto : lz.re, { r: 0.01 });                   /* luz de ré */
      B.caixa(0.02, 0.04, 0.06, G.xw - 0.02, G.hb - 0.02, k * (W / 2 + 0.03), mat, { r: 0.008 });                    /* repetidor lateral */
    });
    if (m.estilo === 'caminhao') return;
    const { x0, x1, y0, y1 } = vaoPorta(G), len = x0 - x1, h = y1 - y0;   /* [258ª] o mesmo vão do recorte da lateral */
    [-1, 1].forEach((k) => {
      B.sub(x0, 0, k * (W / 2 + 0.018), { parte: 'porta' }, (Pd) => {
        Pd.caixa(len, h, 0.014, -len / 2, y0 + h / 2, 0, tinta, { r: 0.006, tinta: true });                                  /* folha (chapa) */
        Pd.caixa(len - 0.04, 0.012, 0.004, -len / 2, y1 - 0.01, k * 0.009, preto);                                           /* friso do vidro */
        Pd.caixa(0.11, 0.024, 0.016, -len + 0.16, y1 - 0.12, k * 0.012, q ? preto : K.cromo(), { r: 0.006 });                /* maçaneta */
        Pd.caixa(0.004, h, 0.006, -0.002, y0 + h / 2, k * 0.006, preto); Pd.caixa(0.004, h, 0.006, -len + 0.002, y0 + h / 2, k * 0.006, preto);   /* vãos */
        Pd.caixa(len - 0.06, h - 0.08, 0.02, -len / 2, y0 + h / 2, -k * 0.016, K.plastico(0x2b2d31, 0.7), { r: 0.01 });      /* forro interno */
        (c._decaisPorta || []).filter((d) => d.k === k).forEach((d) => Pd.plano(d.b - d.a, d.h, (d.a + d.b) / 2 - x0, d.y, k * 0.012, d.mat, { ry: k > 0 ? 0 : Math.PI, solta: true }));   /* [258ª] faixa da viatura/táxi na porta */
        if (jp && !semInterior(c.engine)) {   /* [257ª] apoio de braço e puxador no forro */
          Pd.caixa(len * 0.45, 0.05, 0.07, -len * 0.45, G.yb + 0.52, -k * 0.055, K.plastico(0x3a3c40, 0.7), { r: 0.015 }); Pd.caixa(0.1, 0.03, 0.02, -len + 0.25, y1 - 0.14, -k * 0.03, K.cromo(), { r: 0.006 });
        }
        if (jp && jp.jan) {   /* [257ª] o vidro da janela vai COM a porta (a estufa tem o vão recortado) */
          const dz = -k * (W / 2 + 0.018 - jp.zVid), pts = jp.jan.map(([x, y]) => [x - x0, y]);
          if (jp.vidro) Pd.extrudar(caminho(c.T, pts, c.T.Shape), 0.006, 0, 0, dz, jp.vidro, { solta: !!jp.vidroSolto });
          const fech = pts.concat([pts[0]]); Pd.tubo(fech.map(([x, y]) => [x, y, dz]), 0.011, preto, { seg: 4 });          /* moldura */
          Pd.caixa(pts[1][0] - pts[0][0] + 0.04, Math.max(0.025, pts[0][1] - y1), Math.abs(dz) + 0.02, (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + y1) / 2, dz / 2, tinta, { tinta: true });   /* ombro da porta (da chapa até o vidro) */
        }
      });
    });
  }

  // ─────────────────────────── montagem do carro ───────────────────────────
  function carro(P, c) {
    const { K, T, obj } = c, m = c.m, est = estadoDe(obj), r = semente('car' + (obj.id || 'x'));
    let L = Math.max(c.W, c.D), W = Math.min(c.W, c.D); const H = c.H;
    const G = geometria(m, L, W, H); c.G = G; c.est = est;
    /* [258ª] tipos novos: caminhões de carga (baú, carga seca, tanque), caminhão antigo "bicudo", kombi e van de passageiros */
    const cam = m.estilo === 'caminhao', carga = cam && m.carga && m.carga !== 'bombeiro' ? m.carga : null, bic = cam && !!m.bicudo, kombi = m.estilo === 'kombi', vanJ = m.estilo === 'van' && !!m.janelas;
    const yCh = 2 * G.rr + 0.12, xCab0 = G.xrb - 0.02;   /* topo do chassi (caminhão) e traseira da cabine */
    if (carga || bic) { G.yTras = yCh - 0.08; G.xTras = -L / 2 + 0.035; }
    const corBase = est.queimado ? 0x1f1c1a : (c.cor != null ? c.cor : (m.cor != null ? m.cor : 0xb7bcc3));
    const tinta = est.queimado ? K.pintado(0x1f1c1a) : new T.MeshStandardMaterial({ color: corBase, roughness: 0.32, metalness: 0.45 });
    if (!K.wf && !est.queimado) tinta.userData.odCarro = true;
    const preto = K.plastico(est.queimado ? 0x151312 : 0x17181b, 0.55), cromo = est.queimado ? preto : K.cromo();
    const branco = est.queimado ? preto : K.pintado(m.corTeto || 0xf4f4ef);   /* [258ª] saia-e-blusa da kombi */
    const vidroCor = est.nivel >= 3 ? null : (semInterior(c.engine) ? vidroOpaco(K) : K.vidro(0x2b3a45, 0.55));   /* [257ª] sem interior: opaco e fosco */
    const vidroTrinc = est.nivel >= 1 && !est.queimado ? new T.MeshStandardMaterial({ map: trinca(T), transparent: true, opacity: 0.85, roughness: 0.1, depthWrite: false, side: T.DoubleSide }) : null;
    /* tudo que inclina (rolagem/arfagem) fica no sub-grupo "carroceria"; as rodas ficam fora */
    P.sub(0, 0, 0, { parte: 'carroceria' }, (B) => {
      const forma = laterais(T, G, m), esp = 0.045;
      [-1, 1].forEach((k) => B.extrudar(forma, esp, 0, 0, k * (W / 2 - esp / 2), tinta, { bisel: 0.012, tinta: true }));   /* laterais */
      if (bic) {   /* [258ª] laterais do capô (mais estreito que a cabine), para-lamas redondos e estribos */
        const yH0 = G.rr + 0.2, cl0 = new T.Shape(); cl0.moveTo(G.xw, yH0); cl0.lineTo(L / 2 - 0.05, yH0); cl0.lineTo(L / 2, yH0 + 0.08); cl0.lineTo(L / 2, G.hf - 0.06); cl0.lineTo(L / 2 - 0.06, G.hf); cl0.lineTo(G.xw, G.hf); cl0.closePath();
        [-1, 1].forEach((k) => {
          B.extrudar(cl0, 0.03, 0, 0, k * W * 0.37, tinta, { bisel: 0.01, tinta: true });
          const zr = k * (W / 2 - 0.15);
          B.toro(G.rr + 0.1, 0.13, G.xf, G.rr, zr, tinta, { arco: Math.PI, sz: 1.35, segT: 8, seg: 18, tinta: true });               /* para-lama dianteiro */
          B.caixa(0.5, 0.03, W / 2 - 0.15 - W * 0.37 + 0.06, G.xf, 2 * G.rr + 0.06, (zr + k * W * 0.37) / 2, tinta, { tinta: true });   /* avental (topo do para-lama → capô) */
          const xe0 = G.xf - G.rr - 0.22, xe1 = xCab0 + 0.02, yEs = G.rr * 1.2, yCb = Math.max(G.yb + 0.35, G.rr * 1.55);
          if (xe0 > xe1 + 0.2) { B.caixa(xe0 - xe1, 0.035, 0.34, (xe0 + xe1) / 2, yEs, zr, preto); [xe1 + 0.15, xe0 - 0.15].forEach((x) => B.caixa(0.04, yCb - yEs + 0.02, 0.04, x, (yEs + yCb) / 2, k * (W / 2 - 0.08), preto)); }   /* estribo com suportes até a cabine */
        });
        B.caixa(0.04, G.hb - G.hf, W * 0.8, G.xw, (G.hb + G.hf) / 2, 0, tinta, { tinta: true });                                  /* torpedo (capô → para-brisa) */
      }
      if (carga || bic) B.caixa(L / 2 - xCab0 - 0.3, 0.05, W - 0.12, (L / 2 + xCab0) / 2 - 0.1, G.yb + 0.03 + (bic ? G.rr * 0.6 : 0.2), 0, preto);   /* assoalho só da cabine */
      else { /* [363ª G] "As rodas devem ter eixos e não devem ficar encostando na lateral nem da parte de cima, nem da parte de baixo do veículo." — o
         assoalho (chapa preta de 5 cm) ia de uma lateral à outra em todo o comprimento e ATRAVESSAVA os pneus na altura do cubo; agora ele
         para 2 cm antes da face interna dos pneus. */
      const zPi = W / 2 - (raioPneu(m.pneu) > 0.37 ? 0.15 : 0.12) - cl((+((/(\d+)\//.exec(m.pneu || '') || [])[1]) || 185) / 1000, 0.15, 0.3) / 2 - 0.02;
      B.caixa(L - 0.35, 0.05, Math.min(W - 0.08, 2 * zPi), 0, G.yb + 0.03, 0, preto); }                                                         /* assoalho */
      /* frente: grade, para-choque, faróis, placa */
      const dPara = est.nivel >= 1 ? r() * 0.12 : 0, xF = L / 2 - 0.035 - (est.nivel >= 2 ? 0.08 : 0), wFr = bic ? W * 0.74 + 0.03 : W - 0.06, yFr0 = bic ? G.rr + 0.2 : G.yb + 0.1;
      const hFr = G.hf - yFr0 - 0.018; B.caixa(0.07, hFr, wFr,   /* [378ª] até o capô (parava 10 cm antes: sobrava uma fresta para o motor na altura dos faróis) */ xF, yFr0 + hFr / 2, 0, tinta, { tinta: true });
      if (cam && !bic) B.caixa(0.13, 0.13, W - 0.06, L / 2 - 0.08, G.hf - 0.065, 0, tinta, { tinta: true, r: 0.03 });   /* [258ª] fecha o topo da frente da cabine (sem capô) */
      if (!kombi) B.caixa(0.01, (G.hf - G.yb) * (bic ? 0.5 : 0.32), bic ? W * 0.6 : W * 0.5, xF + 0.036, G.yb + (G.hf - G.yb) * (bic ? 0.62 : 0.55), 0, K.textura('gradeCarro', (g, w, h) => g.drawImage(grade(T).image, 0, 0, w, h), 128, 64));
      if (bic) [-1, 1].forEach((k) => B.caixa(0.03, (G.hf - G.yb) * 0.5, 0.04, xF + 0.04, G.yb + (G.hf - G.yb) * 0.62, k * W * 0.3, cromo));   /* moldura cromada da grade */
      B.caixa(0.12, 0.14, W - 0.02, L / 2 - 0.05, (bic ? G.rr + 0.05 : G.yb + 0.12), 0, bic ? cromo : preto, { r: 0.03, rz: dPara * (est.nivel >= 2 ? -2 : 1), ry: dPara * 0.4 });   /* para-choque */
      B.caixa(0.012, 0.13, 0.4, L / 2 + 0.012, (bic ? G.rr + 0.05 : G.yb + 0.2), 0, K.textura('placaFrente_' + (m.placa || 'BRA2E19'), (g, w, h) => g.drawImage(placaTex(T, m.placa || 'BRA2E19').image, 0, 0, w, h), 256, 84));
      const farolM = luzesDe(c, T).farol;
      [-1, 1].forEach((k, i) => {
        const quebrado = est.nivel >= 2 || (est.nivel === 1 && i === 0), fm = quebrado || est.queimado ? K.plastico(0x2a2c30, 0.3) : farolM;
        if (kombi) { B.cil(0.085, 0.085, 0.05, L / 2 - 0.02, G.hf - 0.16, k * W * 0.34, fm, { rz: Math.PI / 2, seg: 18 }); B.toro(0.088, 0.012, L / 2 - 0.0, G.hf - 0.16, k * W * 0.34, cromo, { ry: Math.PI / 2, seg: 18 }); }   /* faróis redondos */
        else if (bic) { const xh = G.xf + 0.12, yh = G.rr + 0.38, zh = k * (W / 2 - 0.15); B.cil(0.12, 0.1, 0.16, xh, yh, zh, cromo, { rz: Math.PI / 2, seg: 16 }); B.cil(0.105, 0.105, 0.01, xh + 0.085, yh, zh, fm, { rz: Math.PI / 2, seg: 16 }); B.cil(0.02, 0.02, 0.2, xh, yh - 0.15, zh, cromo, { seg: 6 }); }   /* faróis sobre os para-lamas, com haste até o para-lama */
        else B.caixa(0.06, 0.085, W * 0.2, L / 2 - 0.016, cam ? G.yb + 0.42 : G.hf - 0.09, k * W * 0.33, fm, { r: 0.02 });   /* faróis ([251ª] material próprio: acende à noite / tecla L) */
      });
      /* traseira: lanternas (luz de freio), placa, escapamento */
      const freio = new T.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0xff1a1a, emissiveIntensity: est.nivel >= 3 ? 0 : 0.6, roughness: 0.3 }); c.freio = freio;
      if (carga || bic) {   /* [258ª] caminhão: lanternas e placa na travessa traseira do chassi */
        [-1, 1].forEach((k) => B.caixa(0.04, 0.08, W * 0.1, -L / 2 + 0.03, yCh - 0.07, k * W * 0.3, est.queimado ? preto : freio, { r: 0.015 }));
        B.caixa(0.012, 0.13, 0.4, -L / 2 + 0.033, yCh - 0.12, 0, K.textura('placaTras_' + (m.placa || 'BRA2E19'), (g, w, h) => g.drawImage(placaTex(T, m.placa || 'BRA2E19').image, 0, 0, w, h), 256, 84));
        const xe = xCab0 - 0.04, ze = W / 2 - 0.22;   /* escapamento vertical atrás da cabine, preso por abraçadeiras */
        B.cil(0.05, 0.05, G.hR + 0.2 - (yCh - 0.2), xe, (G.hR + 0.2 + yCh - 0.2) / 2, ze, cromo, { seg: 12 });
        [yCh + 0.4, G.hR - 0.3].forEach((y) => B.caixa(0.1, 0.04, 0.04, xe + 0.06, y, ze, preto));
      } else {
        const hTr = G.hb - G.yb - 0.14; B.caixa(0.06, hTr, W - 0.06, -L / 2 + 0.035, G.yb + 0.12 + hTr / 2, 0, tinta, { tinta: true });   /* [258ª] painel traseiro até a cintura (antes parava 20 cm abaixo e sobrava uma fresta para dentro do carro) */
        [-1, 1].forEach((k) => B.caixa(0.05, 0.1, W * 0.2, -L / 2 - 0.006, G.hb - 0.2, k * W * 0.36, est.queimado ? preto : freio, { r: 0.015 }));   /* [378ª] por fora da tampa traseira (ela cobria metade da lanterna) */
        B.caixa(0.12, 0.14, W - 0.02, -L / 2 + 0.05, G.yb + 0.12, 0, kombi ? cromo : preto, { r: 0.03 });
        B.caixa(0.012, 0.13, 0.4, -L / 2 - 0.012, G.yb + 0.3, 0, K.textura('placaTras_' + (m.placa || 'BRA2E19'), (g, w, h) => g.drawImage(placaTex(T, m.placa || 'BRA2E19').image, 0, 0, w, h), 256, 84));
        B.cilDeitado(0.03, 0.18, 'x', -L / 2 + 0.05, G.yb + 0.04, -W * 0.3, cromo, { seg: 10 });
        if (m.nome) emblema(B, c, m, -L / 2 + 0.001, G.hb - 0.08, -W * 0.22);   /* [258ª] nome do modelo na tampa traseira */   /* [258ª] nome do modelo na tampa traseira */
      }
      /* para-fogo, cofre do motor e motor */
      const xMotor = m.motorTraseiro ? (G.xr + -L / 2) / 2 + 0.05 : (G.xf + G.xw) / 2 + 0.08;
      B.caixa(0.04, G.hb - G.yb - 0.05, W - 0.1, kombi ? xMotor + 0.45 : m.motorTraseiro ? G.xrb + 0.05 : G.xw - 0.06, G.yb + (G.hb - G.yb) / 2, 0, preto);
      c.motorPos = motor(B, c, G, m, xMotor);
      /* capô (dobradiça junto ao para-brisa) ou tampa traseira do motor */
      if (cam && !bic) { /* cabine avançada: sem capô (o motor fica sob a cabine) */ }
      else if (kombi) {   /* [258ª] tampa do motor na traseira (vertical) e entradas de ar laterais */
        const ab = est.capo ? -1.2 : 0, ht = G.hb - G.yb - 0.45;
        B.sub(-L / 2 - 0.005, G.yb + 0.3 + ht, 0, { parte: 'capo', rz: ab }, (Hd) => { Hd.caixa(0.02, ht, W * 0.5, 0, -ht / 2, 0, tinta, { r: 0.008, tinta: true }); Hd.caixa(0.02, 0.025, 0.14, -0.012, -ht * 0.55, 0, cromo, { r: 0.006 }); });
        [-1, 1].forEach((k) => { for (let i = 0; i < 5; i++) B.caixa(0.32, 0.012, 0.012, -L / 2 + 0.55, G.hb + 0.06 + i * 0.035, k * (W * 0.475 + 0.004), preto); });   /* [378ª] na chapa da estufa (ficavam 4 cm afastadas) */
      } else if (!m.motorTraseiro) {
        const x0 = G.xw - 0.02, x1 = L / 2 - (bic ? 0.12 : 0.03), y0 = bic ? G.hf + 0.012 : G.hb - 0.01, y1 = bic ? G.hf - 0.02 : G.hf + 0.005, comp = Math.hypot(x1 - x0, y1 - y0), inc = Math.atan2(y0 - y1, x1 - x0);
        const ab = est.capo ? 1.05 : est.nivel >= 2 ? 0.18 : 0, wC = bic ? W * 0.74 + 0.04 : W - 0.07;
        B.sub(x0, y0, 0, { parte: 'capo', rz: ab }, (Hd) => { Hd.caixa(comp, 0.022, wC, Math.cos(inc) * comp / 2, -Math.sin(inc) * comp / 2, 0, tinta, { rz: -inc + (est.nivel >= 2 ? 0.05 : 0), r: 0.01, tinta: true, sy: est.nivel >= 2 ? 1.6 : 1 }); if (bic) Hd.caixa(comp * 0.9, 0.03, 0.025, comp / 2, 0.012, 0, cromo); });
      } else {
        const x0 = G.xrb + 0.05, x1 = -L / 2 + 0.1, ab = est.capo ? -1.0 : 0;
        B.sub(x0, G.hb - 0.02, 0, { parte: 'capo', rz: ab }, (Hd) => { Hd.caixa(x0 - x1, 0.022, W - 0.08, -(x0 - x1) / 2, -0.03, 0, tinta, { rz: 0.06, r: 0.01, tinta: true }); for (let i = 0; i < 6; i++) Hd.caixa(0.012, 0.006, W * 0.5, -0.1 - i * 0.04, -0.015, 0, preto); });
        { const xa = G.xw - 0.02, xb = L / 2 - 0.03, ya = G.hb - 0.01, yb2 = G.hf + 0.005; B.caixa(Math.hypot(xb - xa, ya - yb2), 0.02, W - 0.07, (xa + xb) / 2, (ya + yb2) / 2, 0, tinta, { rz: -Math.atan2(ya - yb2, xb - xa), tinta: true }); }   /* tampa dianteira (porta-malas) — [378ª] do para-brisa ao para-choque (cobria só a metade) */
      }
      if (m.estilo === 'sedan') B.caixa(G.xrb + L / 2 - 0.1, 0.02, W - 0.07, (G.xrb - L / 2) / 2 + 0.05, G.hb - 0.015, 0, tinta, { tinta: true });   /* tampa do porta-malas */
      /* caçamba da picape */
      if (m.estilo === 'picape') { const xb0 = G.xrb - 0.08; B.caixa(xb0 + L / 2 - 0.05, 0.03, W - 0.1, (xb0 - L / 2) / 2 + 0.03, G.yb + 0.38, 0, preto); B.caixa(0.04, G.hb - G.yb - 0.38, W - 0.1, xb0, G.yb + 0.38 + (G.hb - G.yb - 0.38) / 2, 0, tinta, { tinta: true }); B.caixa(0.05, G.hb - G.yb - 0.38, W - 0.06, -L / 2 + 0.03, G.yb + 0.38 + (G.hb - G.yb - 0.38) / 2, 0, tinta, { tinta: true }); }
      /* estufa (vidros), teto e colunas */
      const zP = W / 2 - 0.08, hR = G.hR, hJ = kombi ? hR - 0.36 : hR;   /* hJ: topo das janelas (kombi: faixa branca acima) */
      const xJ = G.xw + (G.xrf - G.xw) * (hJ - G.hb) / Math.max(0.05, hR - G.hb);   /* x do para-brisa na altura hJ */
      const wE = kombi || vanJ ? W * 0.95 : cam ? W * 0.92 : W * 0.84;   /* largura da estufa */
      const estufa = new T.Shape(); estufa.moveTo(G.xw, G.hb); estufa.lineTo(xJ, hJ); estufa.lineTo(G.xrr, hJ); estufa.lineTo(G.xrb, G.hb); estufa.closePath();
      const vidMat = est.queimado ? null : (est.nivel >= 3 ? vidroTrinc : vidroCor);
      /* [257ª] janela da porta dianteira: recortada da estufa e levada pela porta móvel */
      const jan = cam ? null : janelaPorta(G, (y) => G.xw + (G.xrf - G.xw) * cl((y - G.hb) / Math.max(0.05, hR - G.hb), 0, 1), G.hb, kombi ? () => hJ : null);
      if (jan) { const zVid = kombi || vanJ ? wE / 2 + 0.006 : W * (m.estilo === 'van' ? 0.43 : 0.42); c._jp = { jan, zVid, vidro: vidMat, vidroSolto: true }; estufa.holes.push(caminho(T, jan)); }
      if (m.estilo === 'van' && !vanJ) {
        /* [365ª] "mesmo abrindo a porta, parece ter uma outra placa; ao abrir a porta, deve ficar livre até o banco": a cabine do furgão era um
           BLOCO de vidro maciço (perfil da cabine extrudado em 86 % da largura, só com o vão da janela recortado) — aberta a porta, ficava uma
           "placa" de vidro atravessando a cabine na altura do rosto. Agora: para-brisa fino + 2 laterais finas de chapa (com o vão da janela
           da porta) — a cabine fica oca e o vão da porta dá direto nos bancos. */
        if (vidMat) { const lw = Math.hypot(G.xrf - G.xw, hR - G.hb); B.caixa(lw, 0.008, W * 0.86, (G.xw + G.xrf) / 2, (G.hb + hR) / 2, 0, vidMat, { rz: Math.atan2(hR - G.hb, G.xrf - G.xw), solta: true, semArred: true }); }
        [-1, 1].forEach((k) => B.extrudar((() => { const s = new T.Shape(); s.moveTo(G.xw - 0.03, G.hb); s.lineTo(G.xrf - 0.02, hR); s.lineTo(G.xb, hR); s.lineTo(G.xb, G.hb); s.closePath(); if (jan) s.holes.push(caminho(T, jan)); return s; })(), 0.012, 0, 0, k * (W * 0.43 + 0.012), tinta, { tinta: true }));
        B.caixa(G.xb + L / 2 - 0.04, hR - G.hb, W - 0.03, (G.xb - L / 2) / 2 + 0.02, G.hb + (hR - G.hb) / 2, 0, tinta, { r: 0.04, tinta: true });   /* baú do furgão */
      } else if (vidMat) B.extrudar(estufa, wE, 0, 0, 0, vidMat, { solta: true });
      if (vidroTrinc && est.nivel < 3 && !kombi) {   /* para-brisa trincado (amassado / muito danificado) */
        const zw = W * 0.4, n = [Math.sin(Math.atan2(G.xw - G.xrf, hR - G.hb)), Math.cos(Math.atan2(G.xw - G.xrf, hR - G.hb))], o2 = 0.01, xT = m.estilo === 'van' ? G.xrf : G.xrf;
        const a = [G.xw + n[0] * o2, G.hb + n[1] * o2, -zw], b = [G.xw + n[0] * o2, G.hb + n[1] * o2, zw], cc = [xT + n[0] * o2, hR + n[1] * o2, zw], d = [xT + n[0] * o2, hR + n[1] * o2, -zw];
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...cc, ...a, ...cc, ...d], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); geo.computeVertexNormals();
        B.add(geo, vidroTrinc, 0, 0, 0, { solta: true });
      }
      if (kombi) {   /* [258ª] kombi: carroceria superior branca (teto e faixa acima das janelas), para-brisa bipartido, colunas entre as janelas */
        B.caixa(xJ + 0.03 - G.xrb, hR - hJ + 0.03, W - 0.02, (xJ + 0.03 + G.xrb) / 2, (hJ + hR) / 2, 0, branco, { r: 0.1 });
        B.tubo([[G.xw + 0.005, G.hb, 0], [xJ + 0.005, hJ, 0]], 0.022, branco, { seg: 6 });
        const zK = wE / 2 + 0.006, posts = [G.xb - 0.03, G.xb - 0.95, G.xb - 1.85, G.xrr + 0.02].filter((x) => x > G.xrr - 0.01);
        [-1, 1].forEach((k) => { B.tubo([[G.xw, G.hb, k * zK], [xJ, hJ, k * zK]], 0.035, branco, { seg: 6 }); posts.forEach((x) => B.caixa(0.07, hJ - G.hb + 0.02, 0.02, x, (G.hb + hJ) / 2, k * zK, branco)); });
        B.caixa(1.0, G.hb - (G.portaY0 || G.yb) - 0.02, 0.006, G.xb - 0.58, (G.hb + (G.portaY0 || G.yb)) / 2, W / 2 + 0.004, preto);   /* porta corrediça (lado direito): vão */
        B.caixa(0.012, 0.012, 1.4, -L / 2 + 0.2, G.hb + 0.02, 0, preto);
        B.cil(0.11, 0.11, 0.02, L / 2 + 0.005, G.hb + 0.08 - 0.3, 0, cromo, { rz: Math.PI / 2, seg: 24 });   /* emblema dianteiro (círculo) */
      } else if (!(m.estilo === 'van' && !vanJ)) B.caixa(Math.abs(G.xrf - G.xrr) + 0.04, 0.04, vanJ ? W * 0.97 : cam ? W * 0.94 : W * 0.86, (G.xrf + G.xrr) / 2, hR + 0.015, 0, tinta, { r: 0.03, tinta: true });   /* teto */
      else B.caixa(Math.abs(G.xrf - G.xrr) + 0.04, 0.04, W * 0.86, (G.xrf + G.xrr) / 2, hR + 0.015, 0, tinta, { r: 0.03, tinta: true });
      if (vanJ) {   /* [258ª] van de passageiros: janelas em toda a lateral, faixa de chapa acima delas, colunas */
        const len = G.xb - G.xrr, zK = wE / 2 + 0.006;
        [-1, 1].forEach((k) => {
          B.caixa(len, 0.44, 0.03, (G.xb + G.xrr) / 2, hR - 0.22, k * (W / 2 - 0.015), tinta, { tinta: true });
          for (let x = G.xb - 0.02; x > G.xrr; x -= 0.95) B.caixa(0.08, hR - G.hb - 0.42, 0.02, x, G.hb + (hR - G.hb - 0.42) / 2, k * zK, tinta, { tinta: true });
          B.caixa(0.1, hR - G.hb, 0.02, G.xrr + 0.05, (G.hb + hR) / 2, k * zK, tinta, { tinta: true });
        });
        B.caixa(1.05, G.hb - G.yb - 0.15, 0.006, G.xb - 0.6, (G.hb + G.yb) / 2 + 0.05, W / 2 + 0.004, preto);   /* porta corrediça: vão */
      }
      if (carga) cargaCaminhao(B, c, G, m, est, tinta, preto, cromo, yCh);
      else if (bic) cargaCaminhao(B, c, G, m, est, tinta, preto, cromo, yCh);
      else if (cam) {   /* [194ª] carroceria de bombeiro: baú com portas de enrolar, plataforma e escada no teto */
        const xb0 = G.xrb - 0.08, xb1 = -L / 2 + 0.12, hb0 = G.yb + 0.45, hb1 = H - 0.45, cx = (xb0 + xb1) / 2, cxL = xb0 - xb1;
        B.caixa(cxL, hb1 - hb0, W - 0.02, cx, (hb0 + hb1) / 2, 0, tinta, { r: 0.05, tinta: true });
        const enr = K.textura('enrolar_bomb', (g, w, h) => { g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, y, w, 1.5); } }, 64, 128);
        [-1, 1].forEach((k) => { for (let i = 0; i < 3; i++) B.caixa(cxL / 3 - 0.12, (hb1 - hb0) * 0.72, 0.012, xb0 - (i + 0.5) * cxL / 3, hb0 + (hb1 - hb0) * 0.45, k * (W / 2 + 0.006), enr); });
        [-1, 1].forEach((k) => B.cilDeitado(0.03, cxL, 'x', cx, hb1 + 0.25, k * 0.4, K.metal(0xc0c4c9), { seg: 8 }));
        [-1, 1].forEach((k) => [0.15, 0.5, 0.85].forEach((f) => B.cil(0.02, 0.02, 0.25, xb1 + cxL * f, hb1 + 0.125, k * 0.4, K.metal(0xc0c4c9), { seg: 6 })));   /* [258ª] suportes da escada até o teto do baú */
        for (let i = 0; i < 14; i++) B.cilDeitado(0.018, 0.8, 'z', xb1 + 0.2 + i * (cxL - 0.4) / 13, hb1 + 0.25, 0, K.metal(0xc0c4c9), { seg: 6 });   /* escada */
        B.caixa(0.5, 0.5, 0.8, xb1 + 0.3, G.yb + 0.75, -W * 0.25, K.pintado(0xd1d5db));   /* bomba d'água (traseira) */
      }
      if (m.pintura === 'taxi') taxiPintura(B, c, G, m, W, L, hR, preto);   /* [258ª] táxi: faixa quadriculada e luminoso "TÁXI" no teto */
      else if (m.pintura === 'imprensa') imprensaPintura(B, c, G, m, W, L, hR);   /* [260ª] unidade móvel de jornalismo: nome da emissora, mastro telescópico e parabólica */
      else if (m.pintura) {   /* [194ª] viaturas: faixas, letreiro nas laterais e sinalizador giratório no teto */
        const P_ = { policia: ['#1e3a8a', '#ffffff', 'POLÍCIA'], ambulancia: ['#dc2626', '#ffffff', 'AMBULÂNCIA'], bombeiros: ['#ffffff', '#b91c1c', 'BOMBEIROS'] }[m.pintura] || ['#111', '#fff', ''];
        const desenhaP = (g, w, h) => { g.fillStyle = P_[0]; g.fillRect(0, h * 0.35, w, h * 0.3); g.fillStyle = P_[1]; g.font = 'bold ' + (h * 0.26 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(P_[2], w / 2, h / 2 + 2); };
        /* [363ª G] a faixa adesiva descia até 35 cm do chão e cobria a metade de cima das rodas (o adesivo é um plano reto, sem o recorte das
           caixas de roda — na ambulância as rodas pareciam "encostadas" na lateral). Agora começa acima do arco das rodas. */
        const yA = 2 * G.rr + 0.075, yD = cam ? G.yb + 0.9 : (Math.max(G.yb + 0.1, yA) + G.hb) / 2 + 0.03, lD = cam ? L * 0.9 : L * 0.82, hD = cam ? 0.9 : Math.max(0.3, G.hb + 0.06 - Math.max(G.yb + 0.1, yA));
        decalLateral(B, c, G, W, 'decal_' + m.pintura, desenhaP, -lD / 2, lD / 2, yD, hD, cam);   /* [258ª] o pedaço da porta vai com a porta */
        const sR = new T.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff1a1a, emissiveIntensity: 0.3 }), sB = new T.MeshStandardMaterial({ color: m.pintura === 'policia' ? 0x1e3a8a : 0x7f1d1d, emissive: m.pintura === 'policia' ? 0x2563eb : 0xff3b3b, emissiveIntensity: 0.3 });
        const xs = cam ? G.xrf - 0.3 : (G.xrf + G.xrr) / 2 + 0.1, ys = hR + 0.05;
        B.caixa(0.28, 0.1, W * 0.62, xs, ys + 0.05, 0, K.plastico(0x111111), { r: 0.03 });
        [-1, 1].forEach((k) => B.caixa(0.24, 0.09, W * 0.27, xs, ys + 0.1, k * W * 0.16, k < 0 ? sR : sB, { r: 0.03 }));
        /* [258ª] mais luzes: estrobos na grade e, na ambulância/bombeiros, nos cantos do teto e nas laterais (alternam vermelho/azul) */
        [-1, 1].forEach((k) => B.caixa(0.02, 0.04, W * 0.1, L / 2 - 0.0, G.hf - 0.24, k * W * 0.16, k < 0 ? sR : sB, { r: 0.008 }));
        if (m.pintura !== 'policia') {
          const xa = m.estilo === 'van' ? G.xb + 0.05 : xCab0 - 0.2, xt = -L / 2 + 0.12, yT = m.estilo === 'van' ? hR + 0.075 : H - 0.42;
          [[xa, -1], [xa, 1], [xt, -1], [xt, 1]].forEach(([x, k], i) => B.caixa(0.14, 0.08, 0.2, x, yT, k * (W / 2 - 0.16), (i % 2 === 0) ? sR : sB, { r: 0.02 }));
          [-1, 1].forEach((k) => [0.3, 0.7].forEach((f, i) => B.caixa(0.18, 0.06, 0.02, xt + (xa - xt) * f, (m.estilo === 'van' ? hR - 0.2 : H - 0.7), k * (W / 2 - 0.008), (i + (k > 0 ? 1 : 0)) % 2 ? sB : sR, { r: 0.01 })));
        }
        c.sirene = [sR, sB]; c.sirenePos = [xs, ys + 0.12];   /* [363ª G] posição da barra de luzes (luzes reais do giroflex) */
      }
      if (m.estilo !== 'van' && !kombi) [-1, 1].forEach((k) => {
        B.tubo([[G.xw, G.hb, k * zP], [G.xrf, hR, k * zP * 0.97]], 0.035, tinta, { seg: 6 });                                  /* coluna A */
        B.tubo([[G.xb, G.hb, k * zP], [G.xb - 0.02, hR, k * zP * 0.97]], 0.04, preto, { seg: 6 });                               /* coluna B */
        if (!cam) B.tubo([[G.xrr, hR, k * zP * 0.97], [G.xrb, G.hb, k * zP]], 0.05, tinta, { seg: 6 });                        /* coluna C */
      });
      if (cam) {   /* [258ª] cabine do caminhão: parte de trás (leito) em chapa, sem vidro */
        const xL1 = carga ? G.xrb + 0.85 : G.xrb + 0.35; B.caixa(xL1 - G.xrb + 0.01, hR - G.hb + 0.01, W - 0.04, (xL1 + G.xrb) / 2, (G.hb + hR) / 2, 0, tinta, { tinta: true, r: 0.03 });
      }
      /* portas: frisos e maçanetas; retrovisores */
      [-1, 1].forEach((k) => {
        /* [257ª] só os frisos/maçaneta da porta TRASEIRA (fixa); a dianteira é a porta móvel — antes havia uma cópia parada atrás dela */
        [m.estilo === 'hatch' || m.estilo === 'popular' || m.estilo === 'esportivo' || m.estilo === 'van' || cam || kombi ? null : G.xrr + 0.12].forEach((x) => { if (x != null) B.caixa(0.006, G.hb - G.yb - 0.25, 0.004, x, G.yb + 0.12 + (G.hb - G.yb - 0.25) / 2, k * (W / 2 + 0.002), preto); });
        [m.estilo === 'sedan' || m.estilo === 'suv' || m.estilo === 'picape' ? G.xrr + 0.2 : null].forEach((x) => { if (x != null) B.caixa(0.12, 0.025, 0.02, x, G.hb - 0.12, k * (W / 2 + 0.01), cromo, { r: 0.008 }); });
        if (cam) {   /* caminhão: contorno da porta, maçaneta, degraus e espelhos grandes em braço */
          const Ra = G.rr + 0.06, yc = bic ? Math.max(G.yb + 0.35, G.rr * 1.55) : Math.min(G.yb + 0.3, G.rr);
          const xd0 = carga ? G.xrb + 0.9 : bic ? G.xb - 0.45 : G.xb - 0.4, xd1 = carga ? L / 2 - 0.25 : G.xw - 0.04, yd0 = carga ? G.rr + Ra + 0.05 : yc + 0.05;
          [xd0, xd1].forEach((x) => B.caixa(0.008, hR - 0.25 - yd0, 0.006, x, (yd0 + hR - 0.25) / 2, k * (W / 2 + 0.003), preto));
          B.caixa(xd1 - xd0, 0.008, 0.006, (xd0 + xd1) / 2, yd0, k * (W / 2 + 0.003), preto);
          B.caixa(0.14, 0.03, 0.024, xd0 + 0.18, G.hb - 0.12, k * (W / 2 + 0.012), cromo, { r: 0.008 });
          const xs = carga ? (G.xrb + G.xf - Ra) / 2 + 0.05 : (xd0 + xd1) / 2, y1 = (G.yb + yc) / 2, y2 = Math.min(yd0 - 0.1, yc + 0.4);   /* degraus (o de baixo fica pendurado em suportes) */
          B.caixa(0.32, 0.035, 0.22, xs, y1, k * (W / 2 - 0.08), K.metal(0x9aa0a6, 0.4));
          [-0.13, 0.13].forEach((dx) => B.caixa(0.03, yc - y1 + 0.02, 0.03, xs + dx, (y1 + yc) / 2, k * (W / 2 - 0.05), K.metal(0x9aa0a6, 0.4)));
          if (y2 > yc + 0.15) B.caixa(0.32, 0.035, 0.12, xs, y2, k * (W / 2 + 0.03), K.metal(0x9aa0a6, 0.4));
          const xm = G.xw - 0.12, ym = G.hb + 0.35, zm = k * (W / 2 + 0.28), fA = (hR - 0.3 - G.hb) / Math.max(0.1, hR - G.hb), zA = k * zP * (1 - 0.03 * fA), xA = G.xw + (G.xrf - G.xw) * fA;
          B.tubo([[xm - 0.02, G.hb - 0.05, k * (W / 2 - 0.005)], [xm + 0.04, G.hb + 0.1, k * (W / 2 + 0.2)], [xm, ym - 0.22, zm]], 0.016, preto, { seg: 6 });   /* braço inferior (preso na lateral) */
          B.tubo([[xA, hR - 0.3, zA], [xm + 0.02, ym + 0.32, k * (W / 2 + 0.18)], [xm, ym + 0.22, zm]], 0.016, preto, { seg: 6 });                            /* braço superior (preso na coluna A) */
          B.caixa(0.06, 0.48, 0.2, xm, ym, zm, preto, { r: 0.02 }); B.caixa(0.005, 0.44, 0.17, xm - 0.032, ym, zm, K.vidro ? K.vidro(0xcfe0ec, 0.3) : cromo);   /* espelho */
        } else if (kombi) {   /* espelho redondo em haste presa na coluna A */
          const xm = G.xw - 0.04, ym = G.hb + 0.1, zm = k * (W / 2 + 0.16);
          B.tubo([[G.xw - 0.03, G.hb - 0.03, k * (W / 2 - 0.003)], [xm, ym, zm]], 0.01, cromo, { seg: 6 }); B.cil(0.07, 0.07, 0.03, xm, ym + 0.02, zm, cromo, { rz: Math.PI / 2, seg: 16 });
        } else if (!(est.nivel >= 2 && k < 0)) { B.caixa(0.04, 0.03, 0.12, G.xw - 0.08, G.hb + 0.04, k * (W / 2 + 0.05), tinta, { tinta: true }); B.caixa(0.06, 0.1, 0.16, G.xw - 0.1, G.hb + 0.1, k * (W / 2 + 0.11), tinta, { r: 0.02, tinta: true }); }
      });
      /* riscos e amassados (decalques) */
      if (est.nivel >= 1 && !est.queimado && !carga) { const rm = K.textura('riscosCarro', (g, w, h) => g.drawImage(riscos(T).image, 0, 0, w, h), 256, 128, { transparent: true, depthWrite: false }); [-1, 1].forEach((k) => B.plano(L * 0.45, (G.hb - G.yb) * 0.7, L * 0.15 * (k > 0 ? 1 : -0.6), G.yb + (G.hb - G.yb) * 0.45, k * (W / 2 + 0.012), rm, { ry: k > 0 ? 0 : Math.PI, solta: true })); }
      sinalizacaoEportas(B, c, G, m, est, tinta, preto, c._jp || {});   /* [251ª] setas/pisca-alerta, luz de ré e portas dianteiras móveis; [257ª] + vidro da porta */
      /* [257ª] interior (motorista à esquerda = −z) e amortecedores; [258ª] fileiras de bancos e piso elevado */
      const fil = []; if (vanJ) for (let x = G.xb - 0.5; x > -L / 2 + 0.75; x -= 0.85) fil.push(x); if (kombi) fil.push(G.xb - 0.45, G.xb - 1.45);
      interiorCarro(B, c, G, m, est, preto, {
        xTras: cam ? (carga ? G.xrb + 0.9 : G.xrr + 0.1) : vanJ ? -L / 2 + 0.35 : kombi ? G.xr - 0.2 : m.estilo === 'van' ? G.xb - 0.5 : Math.max(G.xrb, G.xr + 0.3) + 0.05,
        yPiso: cam ? G.hb - (bic ? 0.62 : 0.55) : kombi ? 0.5 : null, fileiras: fil.length ? fil : null, corredor: vanJ,
      });
      amortecedores(B, c, G, W, cam);   /* [258ª] caminhão: só na frente (atrás, feixes de molas) */
    });
    /* rodas: dianteiras num pivô (esterço); [258ª] caminhões: rodas traseiras duplas e 3º eixo (tandem) */
    const wpn = cl((+((/(\d+)\//.exec(m.pneu || '') || [])[1]) || 185) / 1000, 0.15, 0.3);
    /* [363ª G] "As rodas devem ter eixos" — semieixos (homocinéticas) do diferencial até o cubo de cada roda, com coifas, e o diferencial no
       meio do eixo de tração; no eixo sem tração, um eixo de torção (travessa). Ficam fora da "carroceria" (não inclinam com ela). */
    if (!cam) eixosRodas(P, c, G, m, W, wpn);
    [[G.xf, 1], [G.xr, 0]].concat(m.tandem ? [[G.xr - 1.32, 0]] : []).forEach(([x, fr]) => [-1, 1].forEach((k) => {
      const z = k * (W / 2 - (raioPneu(m.pneu) > 0.37 ? 0.15 : 0.12)), murcha = est.nivel >= 3 && fr && k < 0, y = G.rr * (murcha ? 0.88 : 1);
      if (fr) P.sub(x, y, z, { parte: 'pivo' }, (Q) => Q.sub(0, 0, 0, { parte: 'roda' }, (R) => roda(R, c, G, m, est, k, murcha)));
      else {
        P.sub(x, y, z, { parte: 'roda' }, (R) => roda(R, c, G, m, est, k, false));
        if (cam || m.duplos) P.sub(x, y, z - k * (wpn + 0.03), { parte: 'roda' }, (R) => roda(R, c, G, m, est, k, false));
      }
    }));
  }
  /** [258ª] Nome do modelo (fictício) em letras cromadas na traseira. */
  function emblema(B, c, m, x, y, z) {
    const nome = m.nome || ''; if (!nome || c.K.wf) return;
    const tx = c.K.textura('emblema_' + nome, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = 'italic bold ' + (h * 0.62 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e5e7eb'; g.strokeStyle = '#4b5563'; g.lineWidth = 2; g.strokeText(nome, w / 2, h / 2); g.fillText(nome, w / 2, h / 2); }, 512, 64, { transparent: true, depthWrite: false, metalness: 0.6, roughness: 0.25 });
    B.plano(0.36, 0.045, x, y, z, tx, { ry: -Math.PI / 2, solta: true });
  }
  /** [258ª] Decalque lateral (faixas e letreiro de viatura/táxi) recortado no vão da porta dianteira: o pedaço da porta vai COM a porta
   *  (c._decaisPorta → sinalizacaoEportas). Antes era um plano inteiro do lado de fora: a porta o escondia e, aberta, ele ficava no ar. */
  function decalLateral(B, c, G, W, chave, desenhar, xs0, xs1, y, h, semPorta) {
    const { K } = c, vp = semPorta ? null : vaoPorta(G), Lt = xs1 - xs0;
    const pedacos = vp ? [[xs0, Math.min(xs1, vp.x1), 0], [Math.max(xs0, vp.x1), Math.min(xs1, vp.x0), 1], [Math.max(xs0, vp.x0), xs1, 0]] : [[xs0, xs1, 0]];
    c._decaisPorta = c._decaisPorta || [];
    [-1, 1].forEach((k) => pedacos.forEach(([a, b, porta]) => {
      if (b - a < 0.02) return;
      const u0 = k > 0 ? (a - xs0) / Lt : (xs1 - b) / Lt, u1 = k > 0 ? (b - xs0) / Lt : (xs1 - a) / Lt, wc = Math.max(128, Math.round(1024 * (u1 - u0)));
      const mat = K.textura(chave + '_' + u0.toFixed(3) + '_' + u1.toFixed(3), (g, w, hh) => { g.clearRect(0, 0, w, hh); g.save(); g.scale(wc / ((u1 - u0) * 1024), 1); g.translate(-u0 * 1024, 0); desenhar(g, 1024, hh); g.restore(); }, wc, 128, { transparent: true, depthWrite: false });
      if (porta) c._decaisPorta.push({ k, a, b, y, h, mat });
      else B.plano(b - a, h, (a + b) / 2, y, k * (W / 2 + 0.02), mat, { ry: k > 0 ? 0 : Math.PI, solta: true });
    }));
  }
  /** [260ª] Unidade móvel de jornalismo (pedido: "Certifique-se de que há empresas de reportagens (emissoras, não só o prédio e a torre)
   *  para enviarem equipes nos locais de acontecimentos da cidade"): faixas e o NOME DA EMISSORA nas laterais (obj.imprensa.nome/cor),
   *  mastro telescópico de link de micro-ondas na traseira (parte 'mastro-tv' — recolhido rodando, sobe quando entra AO VIVO; quem
   *  anima é js/objetos/od-jornalismo.js) e antena parabólica de satélite no teto (parte 'parabolica-tv'). */
  function imprensaPintura(B, c, G, m, W, L, hR) {
    const { K } = c, im = (c.obj && c.obj.imprensa) || {}, nome = String(im.nome || 'TV Metrópole').toUpperCase().slice(0, 22), cor = im.cor || '#1d4ed8';
    const desenha = (g, w, h) => {
      g.fillStyle = cor; g.fillRect(0, h * 0.6, w, h * 0.18); g.fillStyle = '#f59e0b'; g.fillRect(0, h * 0.8, w, h * 0.05);
      g.fillStyle = cor; g.font = 'bold ' + (h * 0.3 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, w / 2, h * 0.32, w * 0.9);
      g.fillStyle = '#ffffff'; g.font = 'bold ' + (h * 0.12 | 0) + 'px Arial'; g.fillText('JORNALISMO  ·  AO VIVO', w / 2, h * 0.69);
    };
    decalLateral(B, c, G, W, 'decal_imprensa_' + nome + '_' + cor, desenha, -L * 0.44, L * 0.36, (G.yb + G.hb) / 2 + 0.08, (G.hb - G.yb) * 0.82);
    const met = K.metal(0xd1d5db, 0.35), br = K.pintado(0xf8fafc), xm = -L / 2 + 0.55;
    B.cil(0.11, 0.11, 0.22, xm, hR + 0.11, -W * 0.2, K.metal(0x6b7280));                                     /* base do mastro */
    B.sub(xm, hR + 0.22, -W * 0.2, { parte: 'mastro-tv' }, (Q) => {                                           /* mastro telescópico (3 lances) */
      Q.cil(0.07, 0.07, 1.6, 0, 0.8, 0, met, { seg: 10 }); Q.cil(0.052, 0.052, 1.6, 0, 2.3, 0, met, { seg: 10 }); Q.cil(0.036, 0.036, 1.6, 0, 3.8, 0, met, { seg: 10 });
      Q.caixa(0.3, 0.22, 0.16, 0, 4.7, 0, br, { r: 0.02 });                                                     /* rádio do link */
      Q.cil(0.3, 0.3, 0.05, 0.2, 4.7, 0, br, { rz: Math.PI / 2, seg: 18 });                                   /* antena de micro-ondas (prato) */
      Q.cil(0.02, 0.02, 0.22, 0.32, 4.7, 0, met, { rz: Math.PI / 2, seg: 6 });
    });
    B.sub((G.xrf + G.xrr) / 2 - 0.2, hR + 0.04, W * 0.1, { parte: 'parabolica-tv' }, (Q) => {             /* parabólica de satélite */
      Q.caixa(0.5, 0.08, 0.5, 0, 0.04, 0, K.pintado(0x374151));
      Q.cil(0.05, 0.07, 0.54, 0.03, 0.34, 0, met, { seg: 10 }); Q.cil(0.6, 0.12, 0.16, 0.12, 0.66, 0, br, { rz: -1.05, seg: 20 });
      Q.tubo([[0.46, 0.2, 0], [0.55, 0.92, 0]], 0.015, met, { seg: 6 }); Q.cil(0.05, 0.035, 0.1, 0.52, 0.89, 0, met, { rz: -1.05, seg: 10 });   /* [378ª] poste, braço e alimentador no foco (o braço ficava solto na frente do prato) */
    });
    B.caixa(0.36, 0.06, W * 0.7, xm + 0.9, hR + 0.03, 0, K.metal(0x9ca3af));                                   /* bagageiro de cases */
    B.caixa(0.5, 0.26, 0.4, xm + 1.2, hR + 0.19, W * 0.18, K.plastico(0x111827, 0.5), { r: 0.02 });             /* case da câmera */
  }
  /** [258ª] Táxi: faixa quadriculada nas portas, "TÁXI" e luminoso no teto (aceso = LIVRE; apagado = ocupado). */
  function taxiPintura(B, c, G, m, W, L, hR, preto) {
    const { K, T } = c;
    const desenha = (g, w, h) => {
      const q = h * 0.12, y0 = h * 0.5;
      for (let x = 0, i = 0; x < w; x += q, i++) { g.fillStyle = i % 2 ? '#111827' : '#facc15'; g.fillRect(x, y0, q, q); g.fillStyle = i % 2 ? '#facc15' : '#111827'; g.fillRect(x, y0 + q, q, q); }
      g.fillStyle = '#111827'; g.font = 'bold ' + (h * 0.3 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TÁXI', w / 2, h * 0.38);
    };
    decalLateral(B, c, G, W, 'decal_taxi', desenha, -L * 0.4, L * 0.4, (G.yb + G.hb) / 2 + 0.02, (G.hb - G.yb) * 0.7);
    const tx = canvasTex(T, 'luminoso_taxi', 256, 64, (g, w, h) => { g.fillStyle = '#fef3c7'; g.fillRect(0, 0, w, h); g.fillStyle = '#111827'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TÁXI', w / 2, h / 2 + 2); });
    const luz = new T.MeshStandardMaterial({ color: 0xffffff, map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.9, roughness: 0.4 });
    const xs = (G.xrf + G.xrr) / 2;
    B.caixa(0.3, 0.03, 0.56, xs, hR + 0.05, 0, preto, { r: 0.01 });
    B.caixa(0.2, 0.13, 0.6, xs, hR + 0.13, 0, luz, { r: 0.02 });
    c.taxiLuz = luz;
  }
  /** [258ª] Chassi e carroceria dos caminhões: longarinas e travessas, tanque de combustível e caixa de baterias, para-lamas com apara-barro,
   *  para-choque traseiro (barra de proteção) e a carga — baú de alumínio, carga seca (grade), tanque ou carroceria de madeira (antigo). */
  function cargaCaminhao(B, c, G, m, est, tinta, preto, cromo, yCh) {
    const { K } = c, L = G.L, W = G.W, H = G.H, q = est.queimado, xc = G.xrb - 0.02;
    const chassi = q ? preto : K.pintado(0x1b1d21), aco = q ? preto : K.metal(0xb4b9bf, 0.35), zL = 0.43;
    const x0 = xc - 0.1, x1 = -L / 2 + 0.03, len = x0 - x1, cx = (x0 + x1) / 2;
    /* longarinas (por dentro das rodas) e travessas */
    [-1, 1].forEach((k) => B.caixa(L - 0.5, 0.26, 0.08, -0.2, yCh - 0.14, k * zL, chassi));
    for (let x = -L / 2 + 0.25; x < L / 2 - 0.7; x += 1.1) B.caixa(0.08, 0.18, zL * 2, x, yCh - 0.14, 0, chassi);
    B.caixa(0.08, 0.2, W - 0.1, -L / 2 + 0.08, yCh - 0.12, 0, chassi);   /* travessa traseira (lanternas) */
    const yPc = Math.min(0.55, yCh - 0.36);
    B.caixa(0.1, 0.12, W - 0.24, -L / 2 + 0.14, yPc, 0, K.textura('faixa_refletiva', (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f8fafc' : '#dc2626'; g.fillRect(i * w / 16, 0, w / 16, h); } }, 256, 32));   /* para-choque traseiro (barra de proteção) */
    [-1, 1].forEach((k) => B.caixa(0.06, yCh - 0.27 - yPc + 0.06, 0.06, -L / 2 + 0.16, (yPc + yCh - 0.27) / 2, k * zL, chassi));
    /* para-lamas traseiros (planos sobre as rodas duplas) com suportes até a longarina e apara-barros */
    const eixos = [G.xr].concat(m.tandem ? [G.xr - 1.32] : []), Ra = G.rr + 0.08, xa0 = Math.min(...eixos) - Ra, xa1 = Math.max(...eixos) + Ra, yPa = 2 * G.rr + 0.06, zPa = W / 2 - 0.33;
    [-1, 1].forEach((k) => {
      B.caixa(xa1 - xa0, 0.02, 0.72, (xa0 + xa1) / 2, yPa, k * zPa, preto);
      [xa0 + 0.15, xa1 - 0.15].forEach((x) => B.caixa(0.05, 0.04, zPa - 0.36 - zL + 0.04, x, yPa, k * (zL + 0.04 + (zPa - 0.36 - zL) / 2), chassi));
      B.caixa(0.01, 0.5, 0.62, xa0 - 0.01, yPa - 0.25, k * zPa, K.borracha(0x111111));
      if (!m.bicudo) B.caixa(0.01, 0.5, 0.62, xa1 + 0.01, yPa - 0.25, k * zPa, K.borracha(0x111111));
    });
    /* tanque de combustível (−z) e caixa de baterias (+z), presos à longarina */
    const xg0 = xc - 0.25, xg1 = xa1 + 0.15, lt = Math.min(1.1, xg0 - xg1 - 0.1);
    if (lt > 0.4) {
      const xt = (xg0 + xg1) / 2, yt = yCh - 0.52, rt = 0.26;
      B.cilDeitado(rt, lt, 'x', xt, yt, -(zL + 0.06 + rt), aco, { seg: 18 });
      [-1, 1].forEach((j) => { B.caixa(0.05, 0.04, 2 * rt + 0.1, xt + j * lt * 0.35, yt + rt + 0.01, -(zL + 0.06 + rt), preto); B.caixa(0.05, 0.3, 0.06, xt + j * lt * 0.35, yt + rt - 0.12, -(zL + 0.04), preto); });   /* cintas e suportes */
      B.caixa(Math.min(0.7, lt), 0.36, 0.42, xt, yCh - 0.5, zL + 0.25, preto, { r: 0.02 }); B.caixa(0.5, 0.1, 0.08, xt, yCh - 0.31, zL + 0.06, chassi);
    }
    /* feixes de molas nos eixos traseiros (sobre o eixo, sob a longarina) */
    eixos.forEach((x) => {
      B.cilDeitado(0.07, W - 0.6, 'z', x, G.rr, 0, chassi, { seg: 10 });   /* eixo (até os cubos das rodas internas) */
      [-1, 1].forEach((k) => {
        for (let i = 0; i < 4; i++) B.caixa(1.2 - i * 0.22, 0.025, 0.08, x, yCh - 0.285 - i * 0.028, k * zL, chassi);
        const yMb = yCh - 0.285 - 3 * 0.028 - 0.0125, yEt = G.rr + 0.07; if (yMb > yEt) B.caixa(0.12, yMb - yEt + 0.02, 0.1, x, (yMb + yEt) / 2, k * zL, chassi);   /* calço/grampos do feixe até o eixo */
      });
    });
    const carga = m.bicudo ? 'madeira' : m.carga;
    if (carga === 'bau') {
      const yB0 = yCh, yB1 = H - 0.02, hB = yB1 - yB0;
      const lat = q ? preto : K.textura('bau_aluminio', (g, w, h) => { g.fillStyle = '#e9ecef'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x + 3, 0, 2, h); } g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); }, 256, 128, { metalness: 0.35, roughness: 0.45 });
      B.caixa(len, 0.12, W - 0.02, cx, yB0 + 0.06, 0, chassi);   /* sobrechassi */
      B.caixa(len, hB - 0.12, W, cx, yB0 + 0.12 + (hB - 0.12) / 2, 0, lat, { r: 0.02 });
      const porta = K.textura('bau_portas', (g, w, h) => { g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ca3af'; g.fillRect(w / 2 - 2, 0, 4, h); [0.25, 0.42, 0.58, 0.75].forEach((f) => { g.fillStyle = '#6b7280'; g.fillRect(f * w - 3, 6, 6, h - 12); }); [0.12, 0.88].forEach((f) => [0.15, 0.5, 0.85].forEach((v) => { g.fillStyle = '#374151'; g.fillRect(f * w - 8, v * h - 5, 16, 10); })); g.strokeStyle = '#9ca3af'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }, 256, 256);
      B.caixa(0.012, hB - 0.16, W - 0.06, x1 - 0.007, yB0 + 0.12 + (hB - 0.12) / 2, 0, porta);
      const nomeT = m.empresa || 'ROTA SUL logística';
      const dec = K.textura('decal_bau_' + nomeT, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#0f766e'; g.fillRect(0, h * 0.78, w, h * 0.08); g.font = 'bold ' + (h * 0.3 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#0f766e'; g.fillText(nomeT, w / 2, h * 0.45); }, 1024, 256, { transparent: true, depthWrite: false });
      [-1, 1].forEach((k) => B.plano(len * 0.9, hB * 0.7, cx, yB0 + hB * 0.5, k * (W / 2 + 0.008), dec, { ry: k > 0 ? 0 : Math.PI, solta: true }));
      if (yB1 > G.hR + 0.25) {   /* defletor de ar no teto da cabine */
        const df = new c.T.Shape(); df.moveTo(G.xrf - 0.1, G.hR + 0.03); df.lineTo(xc + 0.05, G.hR + 0.03); df.lineTo(xc + 0.05, yB1 - 0.06); df.lineTo(xc + 0.6, yB1 - 0.06); df.closePath();
        B.extrudar(df, W * 0.86, 0, 0, 0, tinta, { tinta: true });
      }
    } else if (carga === 'grade' || carga === 'madeira') {
      const mad = carga === 'madeira', hG = mad ? 0.95 : 0.6, tab = q ? preto : mad ? K.madeira(0x9a6b3f) : K.textura('guarda_carga', (g, w, h) => { g.fillStyle = '#d97706'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += h / 4) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, y, w, 3); } }, 128, 64);
      const assoalho = q ? preto : K.madeira(0x7c5a3a);
      B.caixa(len, 0.12, W, cx, yCh + 0.06, 0, assoalho);
      const yG = yCh + 0.12 + hG / 2;
      [-1, 1].forEach((k) => B.caixa(len, hG, 0.04, cx, yG, k * (W / 2 - 0.02), tab));                      /* guardas laterais */
      B.caixa(0.04, hG, W, x1 + 0.02, yG, 0, tab);                                                             /* guarda traseira */
      const hCab = mad ? hG + 0.25 : Math.min(G.hR - yCh - 0.1, 1.6);
      B.caixa(0.06, hCab, W - 0.04, x0 - 0.03, yCh + 0.12 + hCab / 2, 0, mad ? tab : K.textura('cabeceira_grade', (g, w, h) => { g.fillStyle = '#374151'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ca3af'; for (let x = 6; x < w; x += 14) g.fillRect(x, 0, 4, h); g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); }, 128, 128));   /* cabeceira */
      const nP = Math.max(3, Math.round(len / 1.4));
      for (let i = 0; i <= nP; i++) [-1, 1].forEach((k) => B.caixa(0.07, hG + 0.08, 0.05, x1 + 0.05 + i * (len - 0.1) / nP, yG + 0.04, k * (W / 2 + 0.005), mad ? K.madeira(0x5b3d22) : chassi));   /* fueiros */
      if (!mad) [[0.7, 1.1, 1.0], [0, 1.0, 0.9], [-0.7, 1.1, 0.75]].forEach(([f, lx, hy], i) => {   /* carga: paletes com caixas e lona */
        const x = cx + f * len * 0.35, y0 = yCh + 0.12;
        if (x - lx / 2 < x1 + 0.1 || x + lx / 2 > x0 - 0.1) return;
        B.caixa(lx, 0.12, 1.0, x, y0 + 0.06, 0, K.madeira(0xb08350)); B.caixa(lx - 0.05, hy, 0.95, x, y0 + 0.12 + hy / 2, 0, i === 1 ? K.tecido(0x1e3a8a) : K.textura('caixas_papelao', (g, w, h) => { g.fillStyle = '#c08a4c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a5a2b'; g.lineWidth = 3; for (let x2 = 0; x2 <= w; x2 += w / 3) { g.beginPath(); g.moveTo(x2, 0); g.lineTo(x2, h); g.stroke(); } for (let y2 = 0; y2 <= h; y2 += h / 3) { g.beginPath(); g.moveTo(0, y2); g.lineTo(w, y2); g.stroke(); } }, 128, 128));
      });
    } else if (carga === 'tanque') {
      const xT0 = x0 - 0.05, xT1 = -L / 2 + 0.4, lT = xT0 - xT1, cT = (xT0 + xT1) / 2, rz = W / 2 - 0.06, ry = Math.min(rz, (H - yCh - 0.2) / 2), yT = yCh + 0.15 + ry, cap = 0.28;
      const inox = q ? preto : K.pintado(0xdadee3);   /* (metal sem mapa de ambiente fica escuro) */
      B.cilDeitado(rz, lT - 2 * cap, 'x', cT, yT, 0, inox, { seg: 32, sx: ry / rz });
      [xT0 - cap, xT1 + cap].forEach((x, i) => B.esfera(rz, x, yT, 0, inox, { seg: 24, segV: 14, sx: cap / rz, sy: ry / rz, theta0: 0 }));   /* tampos (calotas) */
      for (let i = 0; i < 3; i++) B.caixa(0.18, 0.3, zL * 2 + 0.3, xT1 + cap + 0.3 + i * (lT - 2 * cap - 0.6) / 2, yCh + 0.1, 0, chassi);   /* berços */
      [0.2, 0.5, 0.8].forEach((f) => B.cil(0.24, 0.26, 0.14, xT1 + lT * f, yT + ry + 0.04, 0, inox, { seg: 18 }));   /* bocas de visita */
      for (let i = 0; i <= 4; i++) [-0.2, 0.2].forEach((dz) => B.caixa(0.04, 0.12, 0.04, cT - lT * 0.4 + i * lT * 0.2, yT + ry + 0.06, dz, aco));   /* pés da passarela */
      B.caixa(lT * 0.86, 0.025, 0.5, cT, yT + ry + 0.12, 0, K.textura('passarela_tanque', (g, w, h) => { g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b7280'; for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) g.fillRect(x + ((y / 8) % 2) * 4, y, 3, 3); }, 128, 64));   /* passarela */
      [-1, 1].forEach((k) => { for (let i = 0; i <= 4; i++) B.cil(0.015, 0.015, 0.5, xT1 + 0.2 + i * (lT - 0.4) / 4, yT + ry + 0.37, k * 0.24, aco, { seg: 6 }); B.cilDeitado(0.015, lT - 0.4, 'x', cT, yT + ry + 0.62, k * 0.24, aco, { seg: 6 }); });   /* guarda-corpo */
      const xe = -L / 2 + 0.2; [-1, 1].forEach((k) => B.cil(0.018, 0.018, yT + ry + 0.12 - (yCh - 0.1), xe, (yT + ry + 0.12 + yCh - 0.1) / 2, k * 0.2, aco, { seg: 6 }));   /* escada traseira */
      for (let y = yCh; y < yT + ry; y += 0.3) B.cilDeitado(0.014, 0.4, 'z', xe, y, 0, aco, { seg: 6 });
      const xPw = cT - lT * 0.43; B.caixa(xPw - xe + 0.02, 0.04, 0.45, (xPw + xe) / 2, yT + ry + 0.12, 0, aco);   /* escada → passarela */
      if (xa0 - (-L / 2 + 0.3) > 1.1) B.caixa(Math.min(1.2, xa0 - (-L / 2 + 0.3) - 0.2), 0.4, 0.45, (xa0 + (-L / 2 + 0.3)) / 2, yCh - 0.05, W / 2 - 0.3, K.metal(0x9aa0a6, 0.4)); if (xa0 - (-L / 2 + 0.3) > 1.1) [-0.35, 0.35].forEach((dx) => B.caixa(0.06, 0.06, 0.3, (xa0 + (-L / 2 + 0.3)) / 2 + dx, yCh - 0.02, W / 2 - 0.3 - 0.36, chassi));   /* armário das válvulas — [378ª] travessas até a longarina */
      const plac = K.textura('placa_risco', (g, w, h) => { g.fillStyle = '#f97316'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.fillStyle = '#111'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('30', w / 2, h * 0.27); g.fillText('1202', w / 2, h * 0.75); }, 128, 96);
      [-1, 1].forEach((k) => B.caixa(0.36, 0.27, 0.01, cT - lT * 0.3, yT, k * (rz + 0.006), plac));
      B.caixa(0.01, 0.3, 0.4, xe - 0.025, yCh + 0.45, 0, plac);   /* placa de risco na escada traseira */
      const nomeT = m.empresa || 'IPÊ combustíveis';
      const dec = K.textura('decal_tanque_' + nomeT, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#15803d'; g.fillRect(0, h * 0.7, w, h * 0.1); g.font = 'bold ' + (h * 0.3 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nomeT, w / 2, h * 0.4); }, 1024, 256, { transparent: true, depthWrite: false });
      [-1, 1].forEach((k) => B.plano(lT * 0.5, ry * 0.45, cT + 0.6, yT, k * (rz + 0.012), dec, { ry: k > 0 ? 0 : Math.PI, solta: true }));
    }
  }

  // ─────────────────────────── [251ª] carros modernos ARREDONDADOS ───────────────────────────
  /* Pedido: "Deve haver mais carros (além dos atuais) com arredondamentos, sem serem quadrados com poucas curvas (como os carros de antigamente)."
   * A carroceria é um único perfil lateral desenhado com curvas de Bézier (frente em cunha arredondada, capô abaulado, linha de cintura
   * subindo, traseira em gota) extrudado com BISEL GRANDE (10 cm de espessura, 5 segmentos) — as laterais ficam abauladas em vez de chapas
   * planas. A estufa (vidros) é outro perfil curvo, mais estreito e também biselado, com o teto pintado por cima; a pintura é PBR com verniz
   * (clearcoat). Faróis e lanternas em filetes de LED. Rodas, motor, interior, portas móveis, setas e luzes são os mesmos dos outros carros. */
  function bez3(p0, p1, p2, p3, n) { const out = []; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return out; }
  function perfilCurvo(T, G, m) {
    const { L, rr, yb, hb, hf, xw, xrb, xf, xr } = G, Ra = rr + 0.05, s = new T.Shape(), f = m.forma || {};
    const bico = f.bico != null ? f.bico : 0.28, cauda = f.cauda != null ? f.cauda : 0.2;
    s.moveTo(-L / 2 + 0.18, yb);
    [xr, xf].forEach((x) => { s.lineTo(x - Ra, yb); s.lineTo(x - Ra, Math.max(yb, rr * 0.92)); s.absellipse(x, rr, Ra, Math.max(0.05, Math.min(Ra, (x === xf ? hf : hb) - 0.05 - rr)), Math.PI, 0, true); s.lineTo(x + Ra, yb); });   /* [378ª] o arco da roda não passa do capô (perfil se cruzava nos carros baixos) */
    s.lineTo(L / 2 - 0.22, yb);
    s.bezierCurveTo(L / 2 - 0.02, yb, L / 2 + 0.02, yb + 0.12, L / 2, yb + bico);                          /* queixo arredondado */
    s.bezierCurveTo(L / 2 - 0.01, hf - 0.08, L / 2 - 0.08, hf, L / 2 - 0.24, hf + 0.01);                     /* bico */
    s.bezierCurveTo((L / 2 + xw) / 2 + 0.15, hf + 0.035, xw + 0.3, hb - 0.015, xw, hb);                      /* capô abaulado */
    s.lineTo(xrb, hb + (f.cinturaSobe || 0.05));                                                              /* cintura subindo */
    s.bezierCurveTo(-L / 2 + 0.25, hb + 0.03, -L / 2 + 0.02, hb - 0.02, -L / 2, hb - cauda);                  /* tampa traseira em gota */
    s.bezierCurveTo(-L / 2 - 0.03, (hb + yb) / 2, -L / 2 + 0.01, yb + 0.12, -L / 2 + 0.18, yb);               /* para-choque traseiro */
    return s;
  }
  /** Linha superior da estufa: para-brisa inclinado → teto em arco → vidro traseiro (fastback, hatch, SUV ou monovolume). */
  function linhaEstufa(G, m) {
    const f = m.forma || {}, { L, hb, xw, xrb } = G, hR = G.hR, tipo = f.estufa || 'hatch';
    const xTopoF = xw - (hR - hb) * (f.parabrisa || 1.55), xTopoT = tipo === 'fastback' ? xrb + 0.15 : tipo === 'mono' ? -L / 2 + 0.22 : -L / 2 + 0.38;
    const p0 = [xw, hb], pts = [p0];
    pts.push(...bez3(p0, [xw - 0.25, hb + (hR - hb) * 0.45], [xTopoF + 0.25, hR], [xTopoF, hR], 8));
    const xFimTeto = tipo === 'fastback' ? (xTopoF + xTopoT) / 2 + 0.2 : xTopoT + 0.15;
    pts.push(...bez3([xTopoF, hR], [xTopoF - 0.4, hR + 0.03], [xFimTeto + 0.3, hR + 0.01], [xFimTeto, hR - 0.02], 8));
    const xBase = tipo === 'fastback' ? -L / 2 + 0.32 : tipo === 'mono' ? -L / 2 + 0.06 : -L / 2 + 0.16;
    pts.push(...bez3([xFimTeto, hR - 0.02], [xFimTeto - (tipo === 'fastback' ? 0.6 : 0.15), hR - 0.05], [xBase + 0.1, hb + (tipo === 'fastback' ? 0.15 : 0.3)], [xBase, hb + (f.cinturaSobe || 0.05) * 0.6], 8));
    return { pts, xTopoF, xFimTeto, xBase };
  }
  function carroCurvo(P, c) {
    const { K, T, obj } = c, m = c.m, est = estadoDe(obj);
    let L = Math.max(c.W, c.D), W = Math.min(c.W, c.D); const H = c.H;
    const G = geometria(Object.assign({}, m, { estilo: m.base || 'hatch' }), L, W, H); c.G = G; c.est = est;
    /* proporções modernas: cintura mais baixa (estufa maior), capô baixo em cunha */
    { const f = m.forma || {}; G.hb = H * (f.cintura || 0.56); G.hf = G.hb - (f.capoBaixa != null ? f.capoBaixa : 0.16); G.hR = H - 0.03; G.xw = G.xf - (f.capo || 0.35); }
    const corBase = est.queimado ? 0x1f1c1a : (c.cor != null ? c.cor : (m.cor != null ? m.cor : 0x9ca3af));
    const tinta = est.queimado || K.wf ? K.pintado(corBase) : new T.MeshPhysicalMaterial({ color: corBase, roughness: 0.3, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08 });
    if (!K.wf && !est.queimado) tinta.userData.odCarro = true;
    const preto = K.plastico(est.queimado ? 0x151312 : 0x141518, 0.5), cromo = est.queimado ? preto : K.cromo(), lz = luzesDe(c, T);
    const vidroMat = est.queimado ? null : (est.nivel >= 3 ? K.plastico(0x0b0c0e, 0.9) : (K.wf ? K.plastico(0x1a2430) : semInterior(c.engine) ? vidroOpaco(K) : new T.MeshPhysicalMaterial({ color: 0x1b2632, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.78, clearcoat: 1 })));   /* [257ª] sem interior: opaco e fosco */
    P.sub(0, 0, 0, { parte: 'carroceria' }, (B) => {
      const bvT = 0.1, bvS = 0.035, prof = W - 2 * bvT;
      /* [257ª] cabine oca: o perfil (extrudado de lado a lado) tem a cabine recortada — da caixa de roda traseira até o vão da porta
       *  dianteira — e chapas laterais fecham a parte de trás (porta traseira fixa). Antes era um bloco maciço: a porta móvel abria e a
       *  lateral inteira continuava lá (a "segunda porta" parada) e os bancos ficavam enterrados abaixo da cintura. */
      const pf = perfilCurvo(T, G, m), vp = vaoPorta(G), Ra = G.rr + 0.05, xCab0 = G.xr + Ra + 0.04, yCab0 = G.yb + 0.17, yCab1 = G.hb - 0.03;
      if (vp.x0 - 0.03 > xCab0 + 0.3) pf.holes.push(caminho(T, retPts(xCab0, vp.x0 - 0.03, yCab0, yCab1)));
      if (vp.x1 > xCab0 + 0.05) [-1, 1].forEach((k) => {
        B.caixa(vp.x1 - xCab0 + 0.04, yCab1 - yCab0 + 0.04, 0.024, (vp.x1 + xCab0) / 2, (yCab0 + yCab1) / 2, k * (W / 2 - 0.014), tinta, { tinta: true });   /* lateral traseira (porta traseira fixa) */
        B.caixa(vp.x1 - xCab0, yCab1 - yCab0, 0.02, (vp.x1 + xCab0) / 2, (yCab0 + yCab1) / 2, k * (W / 2 - 0.04), K.plastico(0x2b2d31, 0.7));                  /* forro interno */
        if (!m.doisLugares) { B.caixa(0.006, yCab1 - yCab0 - 0.06, 0.004, xCab0 + 0.1, (yCab0 + yCab1) / 2, k * (W / 2 + 0.0), preto); B.caixa(0.11, 0.024, 0.016, vp.x1 - 0.18, G.hb - 0.12, k * (W / 2 + 0.006), cromo, { r: 0.006 }); }
      });
      const g = new T.ExtrudeGeometry(pf, { depth: prof, bevelEnabled: true, bevelThickness: bvT, bevelSize: bvS, bevelSegments: 5, curveSegments: 16 }); g.translate(0, 0, -prof / 2);
      B.add(g, tinta, 0, 0, 0, { tinta: true });                                                                                   /* carroceria inteira */
      /* estufa: vidros curvos + teto pintado + colunas */
      const E = linhaEstufa(G, m), sh = new T.Shape(); if ((m.forma || {}).estufa === 'fastback') G.xDeck = E.xBase - 0.02;   /* [378ª] a tampa do porta-malas começa onde o vidro traseiro termina */
      sh.moveTo(E.pts[0][0], E.pts[0][1]); E.pts.slice(1).forEach(([x, y]) => sh.lineTo(x, y)); sh.lineTo(E.pts[0][0], E.pts[0][1]);
      /* [257ª] janela da porta dianteira recortada da estufa: o vidro vai com a porta */
      const pA = E.pts.slice(0, 9), bordaA = (y) => { for (let i = 0; i < pA.length - 1; i++) { const [xa, ya] = pA[i], [xb2, yb2] = pA[i + 1]; if (y <= yb2 || i === pA.length - 2) { const t = cl((y - ya) / Math.max(1e-4, yb2 - ya), 0, 1); return xa + (xb2 - xa) * t; } } return pA[0][0]; };
      const tetoE = (x) => { let y = -1e9; for (let i = 0; i < E.pts.length - 1; i++) { const [xa, ya] = E.pts[i], [xc, yc] = E.pts[i + 1]; if (x >= Math.min(xa, xc) && x <= Math.max(xa, xc)) y = Math.max(y, ya + (yc - ya) * (Math.abs(xc - xa) < 1e-6 ? 0 : (x - xa) / (xc - xa))); } return y; };
      const jan = janelaPorta(G, bordaA, G.hb + 0.02, tetoE); if (jan) { sh.holes.push(caminho(T, jan)); c._jp = { jan, zVid: W * 0.35 + 0.07, vidro: vidroMat, vidroSolto: true }; }
      const pg = W * 0.7, gE = new T.ExtrudeGeometry(sh, { depth: pg, bevelEnabled: true, bevelThickness: 0.075, bevelSize: 0.02, bevelSegments: 4 }); gE.translate(0, 0, -pg / 2);
      if (vidroMat) B.add(gE, vidroMat, 0, 0, 0, { solta: true });
      const topo = E.pts.filter(([x, y]) => y > G.hR - 0.09 && x < E.xTopoF + 0.02 && x > E.xFimTeto - 0.05);
      if (topo.length > 2) { const tr = new T.Shape(); tr.moveTo(topo[0][0] + 0.02, topo[0][1] + 0.012); topo.forEach(([x, y]) => tr.lineTo(x, y + 0.03)); for (let i = topo.length - 1; i >= 0; i--) tr.lineTo(topo[i][0], topo[i][1] - 0.012); const pr = W * 0.66, gT = new T.ExtrudeGeometry(tr, { depth: pr, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.015, bevelSegments: 4 }); gT.translate(0, 0, -pr / 2); B.add(gT, m.tetoPreto ? preto : tinta, 0, 0, 0, { tinta: !m.tetoPreto }); }
      const zP = pg / 2 + 0.06, colA = E.pts.slice(0, 9).map(([x, y]) => [x, y]), colC = E.pts.slice(-9);
      [-1, 1].forEach((k) => {
        B.tubo(colA.map(([x, y]) => [x, y, k * zP]), 0.03, m.tetoPreto ? preto : tinta, { curvo: true, seg: 8 });                  /* coluna A */
        B.tubo(colC.map(([x, y]) => [x, y, k * zP]), 0.045, m.tetoPreto ? preto : tinta, { curvo: true, seg: 8 });                /* coluna C */
        B.tubo([[G.xb, G.hb + 0.04, k * zP], [G.xb - 0.03, G.hR - 0.03, k * (zP - 0.02)]], 0.03, preto, { seg: 6 });            /* coluna B */
        B.caixa(0.09, 0.07, 0.17, G.xw - 0.1, G.hb + 0.08, k * (W / 2 + 0.07), m.tetoPreto ? preto : tinta, { r: 0.03, tinta: !m.tetoPreto });   /* retrovisor */
      });
      /* frente: faróis em filete de LED, grade (exceto elétrico), para-choque e placa */
      /* [378ª] "faces invisíveis": faróis, grade e setas eram postos a 5–11 cm para DENTRO da carroceria maciça e não apareciam. xFr(y) dá o x da
         superfície da frente (perfil + bisel) em cada altura. */
      const ptsF = pf.getPoints(24).filter((q) => q.x > G.xf + G.rr), xFr = (y) => { let b = -1e9; for (let i = 0; i < ptsF.length - 1; i++) { const a = ptsF[i], d = ptsF[i + 1]; if ((a.y - y) * (d.y - y) <= 0 && Math.abs(d.y - a.y) > 1e-6) b = Math.max(b, a.x + (d.x - a.x) * (y - a.y) / (d.y - a.y)); } return b > -1e8 ? b + bvS : L / 2; };
      const ptsT = pf.getPoints(24).filter((q) => q.x < G.xr - G.rr), xTr = (y) => { let b = 1e9; for (let i = 0; i < ptsT.length - 1; i++) { const a = ptsT[i], d = ptsT[i + 1]; if ((a.y - y) * (d.y - y) <= 0 && Math.abs(d.y - a.y) > 1e-6) b = Math.min(b, a.x + (d.x - a.x) * (y - a.y) / (d.y - a.y)); } return b < 1e8 ? b - bvS : -L / 2; };
      G.xSeta = xFr(G.hf - 0.17) - 0.02; const sal = /sedan/.test(m.base || m.estilo) || (m.forma || {}).estufa === 'fastback' || m.motorTraseiro || m.motorCentral ? 0 : 0.013; G.xTrasF = (y) => xTr(y) + 0.004 - sal * 1.6;   /* sal: por fora da tampa traseira dos hatches */
      [[G.xf, G.hf], [G.xr, G.hb]].forEach(([x, h]) => { if (2 * G.rr + 0.03 > h) [-1, 1].forEach((k) => B.toro(G.rr + 0.055, 0.045, x, G.rr, k * (W / 2 - 0.135), tinta, { arco: Math.PI, sz: 2.9, segT: 8, seg: 20, tinta: true })); });   /* [378ª] para-lama abaulado sobre o pneu que passa da altura do capô */
      [-1, 1].forEach((k) => { B.caixa(0.05, 0.035, W * 0.26, xFr(G.hf - 0.07) - 0.018, G.hf - 0.07, k * W * 0.3, est.nivel >= 2 || est.queimado ? K.plastico(0x2a2c30, 0.3) : lz.farol, { r: 0.015, ry: k * 0.12 }); });
      if (!m.eletrico) B.caixa(0.04, (G.hf - G.yb) * 0.28, W * 0.46, xFr(G.yb + (G.hf - G.yb) * 0.42) - 0.014, G.yb + (G.hf - G.yb) * 0.42, 0, K.textura('gradeCarro', (gg, w, h) => gg.drawImage(grade(T).image, 0, 0, w, h), 128, 64), { r: 0.02 });
      else B.caixa(0.02, 0.012, W * 0.6, xFr(G.hf - 0.12) - 0.006, G.hf - 0.12, 0, lz.farol, { r: 0.004 });                                       /* barra de LED do elétrico */
      B.caixa(0.03, 0.13, 0.4, Math.max(xFr(G.yb + 0.13), xFr(G.yb + 0.21)) - 0.006, G.yb + 0.17, 0, K.textura('placaFrente_' + (m.placa || 'BRA2E19'), (gg, w, h) => gg.drawImage(placaTex(T, m.placa || 'BRA2E19').image, 0, 0, w, h), 256, 84));
      /* traseira: lanterna em barra contínua (luz de freio), placa, difusor */
      const freio = new T.MeshStandardMaterial({ color: 0x9f1239, emissive: 0xff1a1a, emissiveIntensity: est.nivel >= 3 ? 0 : 0.6, roughness: 0.3 }); c.freio = freio;
      B.caixa(0.05, 0.045, W * 0.82, xTr(G.hb - 0.2) + 0.004 - sal, G.hb - 0.2, 0, est.queimado ? preto : freio, { r: 0.012 });
      B.caixa(0.03, 0.13, 0.4, Math.min(xTr(G.yb + 0.28), xTr(G.yb + 0.36)) - 0.006 - sal, G.yb + 0.32, 0, K.textura('placaTras_' + (m.placa || 'BRA2E19'), (gg, w, h) => gg.drawImage(placaTex(T, m.placa || 'BRA2E19').image, 0, 0, w, h), 256, 84));
      B.caixa(0.1, 0.06, W * 0.6, -L / 2 + 0.06, G.yb + 0.06, 0, preto, { r: 0.02 });
      if (!m.eletrico) [-1, 1].forEach((k) => B.cilDeitado(0.035, 0.1, 'x', -L / 2 + 0.03, G.yb + 0.07, k * W * 0.3, cromo, { seg: 12 }));
      { const zPi = W / 2 - (raioPneu(m.pneu) > 0.37 ? 0.15 : 0.12) - cl((+((/(\d+)\//.exec(m.pneu || '') || [])[1]) || 185) / 1000, 0.15, 0.3) / 2 - 0.02;   /* [363ª G] assoalho não atravessa os pneus */
        B.caixa(L - 0.6, 0.04, Math.min(W - 0.22, 2 * zPi), 0, G.yb + 0.03, 0, preto); }                                                                    /* assoalho */
      sinalizacaoEportas(B, c, G, m, est, tinta, preto, c._jp || {});
      /* motor (ou bateria e motor elétrico) */
      const xMotor = m.motorCentral ? G.xr + 0.3 : (G.xf + G.xw) / 2 + 0.05;   /* [258ª] superesportivo: motor central-traseiro */
      if (m.aerofolio) {   /* [258ª] aerofólio em dois pilares sobre a tampa traseira, com placas laterais; entradas de ar laterais */
        const xa = -L / 2 + 0.28, ya = G.hb + 0.26;
        [-1, 1].forEach((k) => { B.caixa(0.1, 0.32, 0.03, xa + 0.04, G.hb + 0.1, k * W * 0.26, preto, { rz: 0.15 }); B.caixa(0.3, 0.12, 0.012, xa, ya + 0.02, k * W * 0.43, preto); B.caixa(0.42, 0.13, 0.03, G.xr + 0.75, (G.yb + G.hb) / 2 + 0.06, k * (W / 2 - 0.005), preto, { r: 0.02 }); });
        B.caixa(0.3, 0.025, W * 0.86, xa, ya, 0, m.tetoPreto ? preto : tinta, { rz: 0.06, r: 0.008 });
      }
      if (m.nome) { const pr = bez3([-L / 2, G.hb - ((m.forma || {}).cauda != null ? m.forma.cauda : 0.2)], [-L / 2 - 0.03, (G.hb + G.yb) / 2], [-L / 2 + 0.01, G.yb + 0.12], [-L / 2 + 0.18, G.yb], 8)[0]; emblema(B, c, m, pr[0] - 0.04, pr[1] + 0.01, -W * 0.22); }   /* [258ª] nome na traseira (o bisel engorda o perfil em ~3,5 cm) */
      if (!m.eletrico) c.motorPos = motor(B, c, G, m, xMotor); else { B.caixa(L * 0.5, 0.12, W * 0.7, -0.1, G.yb + 0.12, 0, K.metal(0x52565c)); B.cilDeitado(0.13, 0.3, 'z', G.xf, G.rr, 0, K.metal(0x9aa0a6)); B.cilDeitado(0.13, 0.3, 'z', G.xr, G.rr, 0, K.metal(0x9aa0a6)); c.motorPos = { x: G.xf, y: G.rr + 0.15 }; }
      /* riscos/amassados */
      if (est.nivel >= 1 && !est.queimado) { const rm = K.textura('riscosCarro', (gg, w, h) => gg.drawImage(riscos(T).image, 0, 0, w, h), 256, 128, { transparent: true, depthWrite: false }); [-1, 1].forEach((k) => B.plano(L * 0.45, (G.hb - G.yb) * 0.6, L * 0.12 * (k > 0 ? 1 : -0.6), G.yb + (G.hb - G.yb) * 0.45, k * (W / 2 + 0.03), rm, { ry: k > 0 ? 0 : Math.PI, solta: true })); }
      /* [257ª] interior completo (ou fundo escuro) e amortecedores */
      interiorCarro(B, c, G, m, est, preto, { xTras: xCab0, xrf: E.xTopoF - 0.05, xrr: E.xFimTeto + 0.15 });
      amortecedores(B, c, G, W);
    });
    eixosRodas(P, c, G, m, W, cl((+((/(\d+)\//.exec(m.pneu || '') || [])[1]) || 185) / 1000, 0.15, 0.3));   /* [363ª G] semieixos e eixo */
    [[G.xf, 1], [G.xr, 0]].forEach(([x, fr]) => [-1, 1].forEach((k) => {
      const z = k * (W / 2 - 0.13), murcha = est.nivel >= 3 && fr && k < 0, y = G.rr * (murcha ? 0.88 : 1);
      if (fr) P.sub(x, y, z, { parte: 'pivo' }, (Q) => Q.sub(0, 0, 0, { parte: 'roda' }, (R) => roda(R, c, G, m, est, k, murcha)));
      else P.sub(x, y, z, { parte: 'roda' }, (R) => roda(R, c, G, m, est, k, false));
    }));
  }

  // ─────────────────────────── partículas (fumaça e fogo) ───────────────────────────
  function particulas(T, n, cor, tam, aditivo) {
    const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), vida = new Float32Array(n);
    for (let i = 0; i < n; i++) vida[i] = Math.random();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const tx = canvasTex(T, 'particula_suave', 64, 64, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const m = new T.PointsMaterial({ color: cor, size: tam, map: tx, transparent: true, depthWrite: false, opacity: aditivo ? 0.9 : 0.55, blending: aditivo ? T.AdditiveBlending : T.NormalBlending });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.userData = { vida, n, semPick: true }; pts.raycast = () => {}; return pts;
  }
  function depois(g, c) {
    const eng = c.engine, T = c.T, est = c.est, G = c.G; if (!G) return;
    g.userData.veiculo = { obj: c.obj, G, m: c.m, freio: c.freio, sirene: c.sirene || null, sirenePos: c.sirenePos || null, _grupo: g, taxi: c.taxiLuz || null, rodas: [], pivos: [], corpo: null, fx: [], luz: null, fase: 0, portas: [], luzes: c.luzes || null, base: [] };
    const V = g.userData.veiculo;
    g.traverse((x) => { const p = x.userData && x.userData.parte; if (p === 'roda') V.rodas.push(x); else if (p === 'pivo') V.pivos.push(x); else if (p === 'carroceria') V.corpo = x; else if (p === 'interior_veiculo') V.interior = x; else if (p === 'porta') V.portas.push({ g: x, k: x.position.z < 0 ? -1 : 1 }); });   /* [257ª] interior: some longe da câmera */
    [...V.pivos, ...V.rodas.filter((r) => !(r.parent && r.parent.userData && r.parent.userData.parte === 'pivo'))].forEach((x) => V.base.push({ g: x, y: x.position.y }));   /* [251ª] suspensão por roda */
    const mp = c.motorPos || { x: G.xf, y: G.hf };
    if (!c.wf && est.nivel >= 2) {
      const fumo = particulas(T, est.nivel >= 3 ? 70 : 40, est.nivel >= 3 || est.queimado ? 0x1a1a1a : 0xd9d9d9, est.nivel >= 3 ? 0.9 : 0.6, false);
      fumo.userData.origem = [mp.x, Math.max(G.hf, mp.y) + 0.05, 0]; fumo.userData.subida = est.nivel >= 3 ? 1.6 : 1.0; fumo.userData.espalha = 0.35; g.add(fumo); V.fx.push(fumo);
    }
    if (!c.wf && est.fogo) {
      [[mp.x, G.hf - 0.05], [(G.xw + G.xrr) / 2, G.hb]].forEach(([x, y]) => { const f = particulas(T, 60, 0xff8a1f, 0.55, true); f.userData.origem = [x, y, 0]; f.userData.subida = 1.4; f.userData.espalha = G.W * 0.35; f.userData.vidaS = 0.7; f.userData.fogo = true; g.add(f); V.fx.push(f); });
      const luz = new T.PointLight(0xff7a20, 2.2, 9, 2); luz.position.set(mp.x, G.hf + 0.4, 0); g.add(luz); V.luz = luz;
    }
    if (!eng._odVeiculos) eng._odVeiculos = new Set(); eng._odVeiculos.add(g);
  }

  // ─────────────────────────── por quadro: posição, rodas, carroceria, efeitos, fogo ───────────────────────────
  function quadro(dt, view, eng) {
    if (!eng || !eng._odVeiculos || !eng._odVeiculos.size) return;
    dt = Math.min(dt || 0.016, 0.1);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
    const alt = (view && view._map && view._map.alturaPiso) || 2.8;
    sirMaisPerto.d = 1e9; sirMaisPerto.tipo = null;
    eng._odVeiculos.forEach((g) => {
      let p = g; while (p && p !== eng._group && p.parent) p = p.parent; if (p !== eng._group) { eng._odVeiculos.delete(g); return; }
      const V = g.userData.veiculo, o = V.obj; if (!V || !o) return;
      const v = o._velocidade || 0, ang = o.angulo || 0;
      if (v !== 0 || V._ux !== o.x || V._uz !== o.y || V._ua !== ang || V._ue !== o.elevacao) {
        g.position.set(o.x, (o.piso || 0) * alt + (o.elevacao || 0), o.y); g.rotation.y = -ang; g.rotation.z = o._arfagem || 0; V._ux = o.x; V._uz = o.y; V._ua = ang; V._ue = o.elevacao;   /* [204ª] arfagem na rampa */
        if (!V.pick) V.pick = (eng.pickables || []).find((k) => k.ref === o) || null;
        if (V.pick) { V.pick.pos.x = o.x; V.pick.pos.z = o.y; if (V.pick.center && V.pick.center !== V.pick.pos) { V.pick.center.x = o.x; V.pick.center.z = o.y; } if (V.pick.obb) V.pick.obb.rotY = -ang; }
      }
      const rr = V.G.rr; if (estadoDe(o).nivel < 4) V.rodas.forEach((r) => { r.rotation.z -= v * dt / rr; });   /* [197ª] DESTROYED: rodas paradas */
      const dir = o._direcao || 0; V.pivos.forEach((pv) => { pv.rotation.y = -dir; });
      const fis = !window.ODFisica || ODFisica.ligada;
      if (window.CarroSistema && CarroSistema.quadroVeiculo(V, o, g, dt, eng, fis)) { /* [251ª] suspensão por roda, portas, luzes e explosão (od-carro-sistema.js) */ }
      else if (V.corpo && fis) {
        const lat = cl((o._lateral || 0) * 0.012, -0.06, 0.06), lon = cl((o._acel || 0) * -0.004, -0.04, 0.04); V.corpo.rotation.x += (lat - V.corpo.rotation.x) * Math.min(1, dt * 6); V.corpo.rotation.z += (lon - V.corpo.rotation.z) * Math.min(1, dt * 6);
        /* [207ª] suspensão: mola-amortecedor; degraus de altura (rampa, passagem de nível) e trancos de aceleração perturbam a carroceria */
        const est = V.susp || (V.susp = { y: 0, v: 0, e: o.elevacao || 0, a: 0 }), dy = (o.elevacao || 0) - est.e, da = (o._acel || 0) - est.a; est.e = o.elevacao || 0; est.a = o._acel || 0;
        const pert = cl(-dy * 0.6, -0.5, 0.5) + cl(-Math.abs(da) * 0.004, -0.2, 0) + (Math.abs(v) > 2 && Math.random() < dt * 0.6 ? (Math.random() - 0.5) * 0.04 * Math.min(1, Math.abs(v) / 15) : 0);
        V.corpo.position.y = window.ODFisica ? ODFisica.suspensao(est, dt, pert) : 0;
      } else if (V.corpo) { V.corpo.rotation.x = 0; V.corpo.rotation.z = 0; V.corpo.position.y = 0; }
      if (V.freio && !window.CarroSistema) V.freio.emissiveIntensity = (o._freando ? 2.6 : 0.6) * (estadoDe(o).nivel >= 3 ? 0 : 1);
      V.fx.forEach((pts) => {
        const pos = pts.geometry.attributes.position, u = pts.userData, n = u.n, [ox, oy, oz] = u.origem, vs = u.vidaS || 2.2;
        for (let i = 0; i < n; i++) {
          u.vida[i] += dt / vs; if (u.vida[i] >= 1) { u.vida[i] -= 1; }
          const t = u.vida[i], sd = (i * 9301 + 49297) % 233280 / 233280, sd2 = (i * 7919 + 104729) % 65536 / 65536;
          pos.setXYZ(i, ox + (sd - 0.5) * u.espalha * (1 + t), oy + t * u.subida * (u.fogo ? 1 : 2.5), oz + (sd2 - 0.5) * u.espalha * (1 + t * 1.5));
        }
        pos.needsUpdate = true; pts.material.size = u.fogo ? 0.55 * (1 + 0.2 * Math.sin(performance.now() * 0.02)) : pts.material.size;
      });
      if (V.luz) V.luz.intensity = 1.6 + Math.random() * 1.4;
      if (V.sirene) {   /* [194ª] sinalizador; [258ª] padrão de estrobo (duas piscadas rápidas por lado) e sirene audível */
        const on = !!(o.veiculo && o.veiculo.sirene) && estadoDe(o).nivel < 3, t = performance.now() / 1000, ciclo = (t * 1.6) % 1, fase = ciclo < 0.5 ? 0 : 1, pis = ((ciclo % 0.5) / 0.5 < 0.18 || ((ciclo % 0.5) / 0.5 > 0.28 && (ciclo % 0.5) / 0.5 < 0.46));
        V.sirene[0].emissiveIntensity = on ? (fase === 0 && pis ? 4 : 0.15) : 0.3; V.sirene[1].emissiveIntensity = on ? (fase === 1 && pis ? 4 : 0.15) : 0.3;
        /* [363ª G] "luzes na parte de cima da cabine [...] que ficam alternando e ligadas de verdade" — antes só o material brilhava; agora o
           giroflex tem 2 luzes pontuais (vermelha e azul/vermelha) que iluminam de fato o chão e as paredes em volta, alternando no mesmo
           estrobo. São criadas na 1ª vez que o sinalizador liga (uma recompilação de shaders só nessa hora) e ficam apagadas quando desliga. */
        if (on && !V._giro && V.sirenePos && V._grupo && view && view._engine && view._engine.THREE) { const T3 = view._engine.THREE;
          V._giro = [new T3.PointLight(0xff2020, 0, 14, 2), new T3.PointLight(V.m.pintura === 'policia' ? 0x2563eb : 0xff3030, 0, 14, 2)]; V._giro.forEach((l, i) => { l.position.set(V.sirenePos[0], V.sirenePos[1], (i ? 1 : -1) * 0.35); l.castShadow = false; V._grupo.add(l); }); }
        if (V._giro) { V._giro[0].intensity = on && fase === 0 && pis ? 6 : 0; V._giro[1].intensity = on && fase === 1 && pis ? 6 : 0; }
        if (on && view && view._camera && V.m.pintura && !(o.veiculo && o.veiculo.sireneMuda)) { const d = Math.hypot(view._camera.x - o.x, view._camera.z - o.y); if (d < sirMaisPerto.d) { sirMaisPerto.d = d; sirMaisPerto.tipo = V.m.pintura; } }
      }
      if (V.taxi) V.taxi.emissiveIntensity = o._taxiOcupado ? 0.03 : 0.9;   /* [258ª] luminoso aceso = livre */
      const ve = o.veiculo; if (!window.CarroSistema && ve && ve.fogoDesde && !ve.queimado && Date.now() - ve.fogoDesde > 60000 && !V._carbonizando) { V._carbonizando = true; setTimeout(() => gravar(o, { queimado: true, fogoDesde: null }), 0); }   /* [251ª] com o sistema: fogo → explosão (od-carro-sistema.js) */
    });
    sireneAudio(sirMaisPerto.d, sirMaisPerto.tipo);
  }
  /** [258ª] Sirene audível (WebAudio, categoria 🚨 Alarmes e sirenes): a mais próxima com o sinalizador ligado; volume cai com a distância
   *  (some a ~180 m). Polícia: "yelp" (sobe e desce rápido); ambulância e bombeiros: "wail" (lento). */
  const sirMaisPerto = { d: 1e9, tipo: null }; let SIR = null;
  function sireneAudio(d, tipo) {
    const A = window.AudioFX, ctx = A && A._ctx; if (!ctx || ctx.state !== 'running') return;
    const vol = tipo ? Math.max(0, 1 - d / 180) * 0.09 : 0;
    if (!SIR && vol <= 0) return;
    if (!SIR) {
      const osc = ctx.createOscillator(), osc2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), lg2 = ctx.createGain(), g = ctx.createGain(), fil = ctx.createBiquadFilter();
      osc.type = 'sawtooth'; osc2.type = 'square'; osc.frequency.value = 900; osc2.frequency.value = 903; lfo.type = 'triangle'; lfo.frequency.value = 0.3;
      lg.gain.value = 420; lg2.gain.value = 420; lfo.connect(lg); lfo.connect(lg2); lg.connect(osc.frequency); lg2.connect(osc2.frequency);
      fil.type = 'lowpass'; fil.frequency.value = 2600; g.gain.value = 0;
      const mix = ctx.createGain(); mix.gain.value = 0.5; osc.connect(mix); osc2.connect(mix); mix.connect(fil); fil.connect(g);
      g.connect((A.destino && A.destino('alarmes')) || ctx.destination); osc.start(); osc2.start(); lfo.start();
      SIR = { osc, osc2, lfo, g, tipo: null };
    }
    const t = ctx.currentTime; SIR.g.gain.setTargetAtTime(vol, t, 0.15);
    if (tipo && tipo !== SIR.tipo) { SIR.tipo = tipo; SIR.lfo.frequency.setTargetAtTime(tipo === 'policia' ? 3.2 : 0.28, t, 0.05); }
  }
  function gravar(o, patch, opc) { if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(o.id, 'veiculo', patch, Object.assign({ refazer: true }, opc || {})); else { o.veiculo = Object.assign({}, o.veiculo || {}, patch); } }
  /** Aplica dano (0–100). Chegando a 100, o carro pega fogo. */
  function danificar(o, qtd, motivo) {
    if (window.PerformanceConfigManager && PerformanceConfigManager.flags.isDestructionEnabled === false) return;   /* [197ª] destruição desligada: carros indestrutíveis (descarta o dano logo na entrada) */
    const est = estadoDe(o); if (est.queimado) return;
    const d = cl(est.dano + qtd, 0, 100), patch = { dano: Math.round(d) };
    if (d >= 100 && !(o.veiculo && o.veiculo.fogoDesde)) patch.fogoDesde = Date.now();
    const antes = est.nivel; gravar(o, patch);
    const depoisN = estadoDe(o).nivel;
    if (window.Utils && Utils.toast) Utils.toast((d >= 100 ? '🔥 ' : '💥 ') + (motivo || 'Dano') + ' — ' + Math.round(d) + '% (' + NIVEL[depoisN] + ')', { duration: 2200 });
    void antes;
  }

  // ─────────────────────────── direção (substitui a física simples do carro antigo) ───────────────────────────
  const especDe = (o) => { const x = o && o.tipo !== 'carro' && window.ODDirigir ? ODDirigir.espec(o) : null; if (x) return x;   /* [258ª] */
    const d = window.ObjDet.REG.carro, m = d && d.modelos[window.ObjDet.modeloDe(o)]; return m || { L: 4.2, W: 1.75, H: 1.45, wb: 2.55, t100: 11, vmax: 170, massa: 1100 }; };
  const IGNORA = { 'vaga-estacionamento': 1, piso: 1, piso_lajotado: 1, telha: 1, 'teto-modular': 1, 'teto-gesso': 1, esgoto_tubo: 1, 'folha-papel': 1, 'ct-ec-rota': 1 };
  function colisao(view, o, x, z, ang, m) {
    const map = view._map, eng = view._engine, L = Math.max(+o.largura || m.L, +o.profundidade || 0), W = Math.min(+o.largura || m.L, +o.profundidade || m.W) || m.W;
    const base = (o.piso || 0) * ((map && map.alturaPiso) || 2.8) + (o.elevacao || 0), H = +o.altura || m.H;
    const cs = Math.cos(ang), sn = Math.sin(ang), pts = [];
    [-0.5, -0.25, 0, 0.25, 0.5].forEach((fx) => [-0.5, 0.5].forEach((fz) => pts.push([x + cs * fx * L - sn * fz * W, z + sn * fx * L + cs * fz * W, fx])));
    pts.push([x + cs * L * 0.5, z + sn * L * 0.5, 0.5], [x - cs * L * 0.5, z - sn * L * 0.5, -0.5]);
    if (window.ODPassagem && ODPassagem.colisaoTrem && ODPassagem.colisaoTrem({ x, z, ang, L, W })) return { tipo: 'objeto', ref: { tipo: 'trem', nome: 'trem' }, frente: true };   /* [205ª] lateral de um trem */
    for (const w of (map && map.walls) || []) {
      if (!(window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(w, o) : (w.piso || 0) === (o.piso || 0)) || w.oculta || w.visibility === false) continue;
      const ex = w.x2 - w.x1, ez = w.y2 - w.y1, l2 = ex * ex + ez * ez; if (!l2) continue; const meia = (w.espessura || 0.12) / 2 + 0.03;
      for (const [px, pz, fx] of pts) { const t = cl(((px - w.x1) * ex + (pz - w.y1) * ez) / l2, 0, 1), dx = px - (w.x1 + ex * t), dz = pz - (w.y1 + ez * t); if (dx * dx + dz * dz < meia * meia) return { tipo: 'parede', frente: fx >= 0 }; }
    }
    const fis = !window.ODFisica || ODFisica.ligada;
    /* [207ª] carros visitantes da garagem (não são objetos do mapa) */
    if (fis && window.ODGaragem && ODGaragem.obbs && window.ODPassagem && ODPassagem.sobrepoe) { const A = { x, z, ang, hx: L / 2, hz: W / 2 }; for (const B of ODGaragem.obbs()) if (Math.abs((B.y || 0) - base) < 1.2 && Math.hypot(B.x - x, B.z - z) < L + B.hx + 1 && ODPassagem.sobrepoe(A, B)) return { tipo: 'objeto', ref: { tipo: 'carro-visitante', nome: 'carro visitante', _visitante: B.visitante }, frente: true }; }
    for (const k of (eng && eng.pickables) || []) {
      const r = k.ref; if (!r || r === o || r.id === o.id || !k.obb || k.type !== 'object' || IGNORA[r.tipo]) continue;
      if (fis && window.ODFisica && ODFisica.SOLTOS[r.tipo] && ODFisica.SOLTOS[r.tipo][0]) continue;   /* [207ª] objeto solto: o carro empurra (od-fisica) em vez de parar */
      if (!fis && r.tipo === 'carro') continue;   /* [207ª] física desligada: carros não batem entre si */
      const dR = window.ObjDet.REG[r.tipo], mR = dR && dR.modelos[window.ObjDet.modeloDe(r)];
      if (r.tipo === 'predio-comercial' && window.ODPredio && ODPredio.colisaoCarro) {   /* [204ª] abaixo da rua (rampa/garagem): muros, pilares e carros parados da garagem */
        const h = ODPredio.colisaoCarro(r, pts, base, { x, z, ang, L, W }); if (h !== 'normal') { if (h) return { tipo: 'parede', frente: true }; continue; }
      }
      if (mR && mR.colisores) {   /* [194ª] lote com pátio livre (posto, quartel, hospital…): só as caixas sólidas barram o carro */
        const Wr = +r.largura || mR.w, Dr = +r.profundidade || mR.d, Hr = +r.altura || mR.h, ar = r.angulo || 0, cr = Math.cos(ar), sr = Math.sin(ar), baseR = (r.piso || 0) * ((map && map.alturaPiso) || 2.8) + (r.elevacao || 0);
        for (const [bx, bz, bw, bd, bh] of mR.colisores(Wr, Dr, Hr, r)) {   /* [197ª] o objeto vai junto: prédio desabado vira só o monte de entulho */
          if (baseR + bh < base + 0.22) continue;
          for (const [px, pz, fx] of pts) { const dx = px - r.x, dz = pz - r.y, lx = dx * cr + dz * sr - bx, lz = -dx * sr + dz * cr - bz; if (Math.abs(lx) < bw / 2 && Math.abs(lz) < bd / 2) return { tipo: 'objeto', ref: r, frente: fx >= 0 }; }
        }
        continue;
      }
      const y0 = k.pos.y - k.obb.half.y, y1 = k.pos.y + k.obb.half.y; if (y1 < base + 0.22 || y0 > base + H * 0.9) continue;
      const rot = k.obb.rotY || 0, c2 = Math.cos(rot), s2 = Math.sin(rot);
      for (const [px, pz, fx] of pts) { const dx = px - k.pos.x, dz = pz - k.pos.z, lx = dx * c2 - dz * s2, lz = dx * s2 + dz * c2; if (Math.abs(lx) < k.obb.half.x && Math.abs(lz) < k.obb.half.z) return { tipo: 'objeto', ref: r, frente: fx >= 0 }; }
    }
    return null;
  }
  function dirigir(dt) {
    const o = this._carroControlado; if (!o) return;
    if (window.CarroSistema && CarroSistema.dirigir) return CarroSistema.dirigir.call(this, dt, { estadoDe, colisao, danificar, pisoPredio, especDe });   /* [251ª] dinâmica de pneus, câmbio, combustível (od-carro-sistema.js) */
    dt = Math.min(dt || 0.016, 0.05);
    const m = especDe(o), est = estadoDe(o), k = this._keys || {};
    const morto = est.nivel >= 3, fator = 1 - est.dano / 130;
    const vmax = (m.vmax || 170) / 3.6 * (1 - est.dano / 200), acel0 = morto ? 0 : 27.78 / (m.t100 || 11) * 1.35 * fator;
    const W_ = k.KeyW || k.ArrowUp, S_ = k.KeyS || k.ArrowDown, A_ = k.KeyA || k.ArrowLeft, D_ = k.KeyD || k.ArrowRight;
    let v = o._velocidade || 0, a = 0; o._freando = false;
    if (W_ && !S_) { a = v >= 0 ? acel0 * Math.max(0.08, 1 - Math.pow(v / vmax, 2)) : 9; }
    else if (S_ && !W_) { if (v > 0.3) { a = -9; o._freando = true; } else a = morto ? 0 : -Math.min(2.6, acel0) * (v < -7 ? 0 : 1); }
    v += a * dt;
    const arr = (0.25 + 0.00042 * v * v * 3.6) * Math.sign(v); if (!(W_ || S_)) v -= Math.sign(v) * Math.min(Math.abs(v), (1.1 + 0.0005 * v * v) * dt); else v -= arr * dt * 0.3;   /* rolamento + arrasto */
    if (Math.abs(v) < 0.03 && !(W_ || S_)) v = 0;
    if (morto && !this._avisoMorto) { this._avisoMorto = true; window.Utils && Utils.toast && Utils.toast('🛑 ' + (est.queimado ? 'Carro carbonizado' : est.fogo ? 'Carro pegando fogo' : 'Motor inutilizado') + ' — o carro não anda (E para sair)', { duration: 2600 }); }
    if (!morto) this._avisoMorto = false;
    /* esterço: máximo ~35° parado, diminui com a velocidade; volta sozinho ao centro */
    const dMax = 0.6 / (1 + Math.abs(v) / 9), alvo = (D_ && !A_ ? 1 : A_ && !D_ ? -1 : 0) * dMax; let dir = o._direcao || 0;
    dir += cl(alvo - dir, -2.4 * dt, 2.4 * dt); o._direcao = dir;
    const wb = m.wb * ((Math.max(+o.largura || 0, +o.profundidade || 0) || m.L) / m.L), yaw = v / wb * Math.tan(dir);
    const ang0 = o.angulo || 0, ang1 = ang0 + yaw * dt, nx = (o.x || 0) + Math.cos(ang1) * v * dt, nz = (o.y || 0) + Math.sin(ang1) * v * dt;
    const hit = Math.abs(v) > 0.01 ? colisao(this, o, nx, nz, ang1, m) : null;
    if (hit) {
      const kmh = Math.abs(v) * 3.6;
      if (kmh > 7) { danificar(o, (kmh - 7) * 1.15, 'Batida a ' + Math.round(kmh) + ' km/h' + (hit.tipo === 'parede' ? ' na parede' : ' em ' + ((hit.ref && (hit.ref.nome || hit.ref.tipo)) || 'objeto'))); if (hit.ref && hit.ref.tipo === 'carro') danificar(hit.ref, (kmh - 7) * 0.8, 'Carro atingido'); if (hit.ref && hit.ref._visitante && window.ODGaragem && ODGaragem.bater) ODGaragem.bater(hit.ref._visitante, kmh, o); if (hit.ref && hit.ref.id && window.DestructionEngine) DestructionEngine.impactoVeiculo(hit.ref, nx, nz, kmh, m);   /* [197ª] batida em pilar de prédio */ }
      v = -v * 0.18;
    } else { o.angulo = ang1; o.x = nx; o.y = nz; }
    pisoPredio(o, m);
    o._acel = a; o._lateral = v * yaw; o._velocidade = v;
    if (window.AudioFX && AudioFX.tocarSomMotorCarro) AudioFX.tocarSomMotorCarro(!morto && (Math.abs(v) > 0.1 || W_), v);
  }
  /** [204ª] Na rampa e na garagem dos prédios o carro desce (elevação) e inclina (arfagem); ao voltar para a rua, volta ao chão. */
  function pisoPredio(o, m) {
    if (!window.ODPredio || !ODPredio.pisoCarro) return; const L = Math.max(+o.largura || 0, +o.profundidade || 0) || m.L;
    const r = ODPredio.pisoCarro(o.x || 0, o.y || 0, (o.piso || 0) * 2.8 + (o.elevacao || 0), o.angulo || 0, L);
    if (r) { o.elevacao = +(r.y - (o.piso || 0) * 2.8).toFixed(3); o._arfagem = r.pitch; o._noPredio = true; }
    else if (o._noPredio) { o.elevacao = 0; o._arfagem = 0; o._noPredio = false; }
  }
  function ganchoDirecao() {
    const V = window.View3D; if (!V || V._odDirecao) return; V._odDirecao = true;
    V._updateCarrosControlados = dirigir;
    const sair = V._sairDoCarro;
    V._sairDoCarro = function () {
      const o = this._carroControlado; const r = sair.apply(this, arguments);
      if (o) { o._velocidade = 0; o._direcao = 0; if (window.InfraTipos) { InfraTipos.paraTodos(o.id, (x) => { x.x = o.x; x.y = o.y; x.angulo = o.angulo; x.elevacao = o.elevacao || 0; }); InfraTipos.salvar(); } }   /* grava onde o carro parou ([204ª] inclusive a elevação: garagem no subsolo) */
      return r;
    };
    const entrar = V._entrarNoCarro;
    V._entrarNoCarro = function (o) { const r = entrar.apply(this, arguments); const e = estadoDe(o || {}); if (o && e.nivel >= 3) window.Utils && Utils.toast && Utils.toast('🛑 Este carro está ' + NIVEL[e.nivel].toLowerCase() + ' e não anda.', { duration: 2400 }); return r; };
  }

  // ─────────────────────────── painel ───────────────────────────
  const fmt = (v, d) => (v == null ? '—' : String(Math.round(v * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).replace('.', ','));
  function painelExtra(obj) {
    const m = especDe(obj), e = estadoDe(obj), mt = m.motor || {};
    return '<div class="map-panel-section od-carro"><div class="map-panel-section-title">🚗 Ficha e estado</div>'
      + (m.nome ? '<div style="font-size:12px;font-weight:600;margin-bottom:2px">' + m.nome + '</div>' : '')   /* [258ª] nome fictício */
      + '<div style="font-size:11px;opacity:.8;line-height:1.45">' + fmt(m.cv) + ' cv · 0–100 km/h em ' + fmt(m.t100, 1) + ' s · máx. ' + fmt(m.vmax) + ' km/h · ' + fmt(m.massa) + ' kg<br>Entre-eixos ' + fmt(m.wb, 3) + ' m · pneus ' + (m.pneu || '') + '<br>Motor ' + (mt.desc || '') + (m.motorTraseiro ? ' (traseiro)' : '') + '</div>'
      + '<label class="map-panel-field"><span>Dano: <b id="obj-car-dano-v">' + Math.round(e.dano) + '%</b> — ' + NIVEL[e.nivel] + '</span><input type="range" id="obj-car-dano" min="0" max="100" step="5" value="' + Math.round(e.dano) + '"></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-car-capo"' + (e.capo ? ' checked' : '') + ' style="width:auto"> <span>' + (m.motorTraseiro ? 'Tampa do motor aberta' : 'Capô aberto (ver o motor)') + '</span></label>'
      + (m.sirene ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-car-sirsom"' + (obj.veiculo && obj.veiculo.sireneMuda ? '' : ' checked') + ' style="width:auto"> <span>🔊 Som da sirene (com o giroflex ligado)</span></label>' : '')
      + (m.sirene ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-car-sirene"' + (obj.veiculo && obj.veiculo.sirene ? ' checked' : '') + ' style="width:auto"> <span>Sinalizador ' + (m.pintura === 'policia' || m.pintura === 'ambulancia' || m.pintura === 'bombeiros' ? 'e sirene ligados' : 'giratório ligado') + '</span></label>' : '')
      + '<div style="display:flex;gap:6px;margin-top:4px"><button type="button" class="btn" id="obj-car-reparar">🔧 Reparar</button><button type="button" class="btn" id="obj-car-fogo">🔥 Pôr fogo</button></div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-car-fisica"' + (!window.PerformanceConfigManager || PerformanceConfigManager.flags.isPhysicsEnabled !== false ? ' checked' : '') + ' style="width:auto"> <span>Física ligada (todo o cenário: suspensão, batidas entre carros, objetos soltos, entulho)</span></label>'
      + (window.CarroSistema ? '<div style="font-size:11px;opacity:.8;line-height:1.45;margin-top:4px">⛽ ' + (m.eletrico ? 'Bateria' : 'Combustível') + ': ' + Math.round(CarroSistema.combustivelDe(obj)) + '% · 🧽 Sujeira: ' + Math.round(CarroSistema.sujeiraDe(obj)) + '%</div>' : '')
      + '<div style="font-size:11px;opacity:.7;margin-top:4px">No 3D: chegue a menos de 1,5 m e aperte <b>E</b> (ou clique no carro) para entrar. W/S acelera e freia/ré, A/D vira, Espaço freio de mão, <b>C</b> câmera (dentro, atrás perto, atrás longe, frente), L faróis, Z/X setas, G pisca-alerta, B buzina, E sai. Batidas causam dano: muito danificado solta fumaça, inutilizado não anda, em chamas explode em 5 s. Oficina mecânica conserta; lava-jato limpa; posto abastece.</div></div>';
  }
  function wireExtra(panel, obj) {
    const r = panel.querySelector('#obj-car-dano'), lv = panel.querySelector('#obj-car-dano-v');
    if (r) { r.addEventListener('input', () => { if (lv) lv.textContent = r.value + '%'; }); r.addEventListener('change', () => { const d = +r.value; gravar(obj, { dano: d, fogoDesde: d >= 100 ? Date.now() : null, queimado: false }); }); }
    const sr = panel.querySelector('#obj-car-sirene'); if (sr) sr.addEventListener('change', () => gravar(obj, { sirene: sr.checked }, { refazer: false }));   /* [194ª] */
    const sm = panel.querySelector('#obj-car-sirsom'); if (sm) sm.addEventListener('change', () => gravar(obj, { sireneMuda: !sm.checked }, { refazer: false }));   /* [363ª G] som da sirene separado do giroflex */
    const cp = panel.querySelector('#obj-car-capo'); if (cp) cp.addEventListener('change', () => gravar(obj, { capoAberto: cp.checked }));
    const rp = panel.querySelector('#obj-car-reparar'); if (rp) rp.addEventListener('click', () => gravar(obj, { dano: 0, fogoDesde: null, queimado: false }));
    const fz = panel.querySelector('#obj-car-fisica'); if (fz && window.PerformanceConfigManager) fz.addEventListener('change', () => PerformanceConfigManager.set({ isPhysicsEnabled: fz.checked }));   /* [207ª] */
    const fg = panel.querySelector('#obj-car-fogo'); if (fg) fg.addEventListener('click', () => gravar(obj, { dano: 100, fogoDesde: Date.now(), queimado: false }));
  }

  // ─────────────────────────── modelos (fichas dos fabricantes) ───────────────────────────
  const MOD = (o) => Object.assign({ w: o.L, d: o.W, h: o.H, build: carro, depois }, o);
  const modelos = {
    hatch: MOD({ rotulo: 'Hatch compacto 1.0 turbo — 4,16 × 1,73 × 1,48 m', estilo: 'hatch', L: 4.163, W: 1.73, H: 1.476, wb: 2.551, solo: 0.128, massa: 1085, cv: 116, t100: 10.1, vmax: 187, pneu: '185/65 R15', cor: 0xb8bdc4, placa: 'BRA2E19', motor: { cil: 3, turbo: true, comb: 'Flex', desc: '1.0 3 cilindros turbo flex (999 cm³)' } }),
    popular: MOD({ rotulo: 'Popular 1.0 — 3,57 × 1,63 × 1,50 m', estilo: 'popular', L: 3.566, W: 1.633, H: 1.502, wb: 2.305, solo: 0.157, massa: 933, cv: 75, t100: 14.5, vmax: 151, pneu: '175/65 R14', cor: 0xb91c1c, placa: 'RIO4A21', motor: { cil: 4, comb: 'Flex', desc: '1.0 4 cilindros flex' } }),
    sedan: MOD({ rotulo: 'Sedã médio 2.0 — 4,63 × 1,78 × 1,46 m', estilo: 'sedan', L: 4.63, W: 1.78, H: 1.455, wb: 2.7, solo: 0.148, massa: 1375, cv: 177, t100: 9.4, vmax: 200, pneu: '205/55 R16', cor: 0x1f2937, placa: 'SPO3C45', motor: { cil: 4, comb: 'Flex', desc: '2.0 16V 4 cilindros flex (1987 cm³)' } }),
    suv: MOD({ rotulo: 'SUV médio 1.3 turbo — 4,40 × 1,82 × 1,63 m', estilo: 'suv', L: 4.404, W: 1.819, H: 1.629, wb: 2.636, solo: 0.2, massa: 1500, cv: 185, t100: 9.3, vmax: 210, pneu: '225/60 R17', cor: 0xf3f4f6, placa: 'BHZ5D67', motor: { cil: 4, turbo: true, comb: 'Flex', desc: '1.3 turbo 4 cilindros flex' } }),
    picape: MOD({ rotulo: 'Picape cabine dupla 2.8 diesel — 5,33 × 1,86 × 1,82 m', estilo: 'picape', L: 5.325, W: 1.855, H: 1.815, wb: 3.085, solo: 0.286, massa: 2090, cv: 204, t100: 12, vmax: 180, pneu: '265/65 R17', cor: 0x5b6470, corAro: 0x8b9099, placa: 'GOI6E89', motor: { cil: 4, turbo: true, comb: 'Diesel', desc: '2.8 turbodiesel 4 cilindros (2755 cm³)' } }),
    furgao: MOD({ rotulo: 'Furgão L2H2 2.0 diesel — 5,69 × 2,08 × 2,50 m', estilo: 'van', L: 5.685, W: 2.08, H: 2.5, wb: 3.682, solo: 0.18, massa: 2150, cv: 170, t100: 14, vmax: 160, pneu: '205/75 R16', cor: 0xf5f5f4, placa: 'CWB7F01', motor: { cil: 4, turbo: true, comb: 'Diesel', desc: '2.0 dCi turbodiesel' } }),
    viatura: MOD({ rotulo: 'Viatura de polícia (sedã, sinalizador giratório) — 4,63 × 1,78 × 1,46 m', estilo: 'sedan', pintura: 'policia', sirene: true, L: 4.63, W: 1.78, H: 1.455, wb: 2.7, solo: 0.148, massa: 1420, cv: 177, t100: 9.6, vmax: 195, pneu: '205/55 R16', cor: 0xf4f4f2, placa: 'POL1C00', motor: { cil: 4, comb: 'Flex', desc: '2.0 16V flex' } }),
    ambulancia: MOD({ rotulo: 'Ambulância (furgão, sinalizador giratório) — 5,69 × 2,08 × 2,50 m', estilo: 'van', pintura: 'ambulancia', sirene: true, L: 5.685, W: 2.08, H: 2.5, wb: 3.682, solo: 0.18, massa: 2600, cv: 170, t100: 15, vmax: 150, pneu: '205/75 R16', cor: 0xfafafa, placa: 'SAM1U92', motor: { cil: 4, turbo: true, comb: 'Diesel', desc: '2.0 turbodiesel' } }),
    auto_bomba: MOD({ rotulo: 'Caminhão de bombeiros (auto bomba tanque, cabine avançada) — 8,5 × 2,5 × 3,3 m', estilo: 'caminhao', pintura: 'bombeiros', sirene: true, L: 8.5, W: 2.5, H: 3.3, wb: 4.4, solo: 0.28, massa: 14000, cv: 280, t100: 35, vmax: 100, pneu: '295/80 R22.5', cor: 0xb91c1c, corAro: 0xd1d5db, placa: 'CBM1B93', motor: { cil: 6, turbo: true, comb: 'Diesel', desc: '6 cilindros turbodiesel (aproximado)' } }),
    /* [251ª] modernos arredondados (perfil em Bézier + bisel grande; fichas típicas de mercado) */
    hatch_moderno: MOD({ rotulo: 'Hatch moderno arredondado 1.0 turbo — 4,07 × 1,74 × 1,47 m', estilo: 'hatch', base: 'hatch', build: carroCurvo, forma: { estufa: 'hatch', bico: 0.3, cauda: 0.22 }, L: 4.07, W: 1.74, H: 1.47, wb: 2.56, solo: 0.14, massa: 1110, cv: 120, t100: 9.8, vmax: 190, pneu: '195/55 R16', cor: 0x2563eb, placa: 'NOV1A23', motor: { cil: 3, turbo: true, comb: 'Flex', desc: '1.0 turbo 3 cilindros flex' } }),
    sedan_fastback: MOD({ rotulo: 'Sedã fastback (teto em arco) 2.0 — 4,70 × 1,82 × 1,43 m', estilo: 'sedan', base: 'sedan', build: carroCurvo, forma: { estufa: 'fastback', parabrisa: 1.9, bico: 0.26, cauda: 0.16 }, L: 4.7, W: 1.82, H: 1.43, wb: 2.75, solo: 0.14, massa: 1420, cv: 175, t100: 8.4, vmax: 215, pneu: '225/45 R18', cor: 0x7f1d1d, placa: 'FST2B45', tetoPreto: true, motor: { cil: 4, turbo: true, comb: 'Gasolina', desc: '2.0 turbo 4 cilindros' } }),
    suv_cupe: MOD({ rotulo: 'SUV cupê arredondado 1.3 turbo — 4,48 × 1,84 × 1,60 m', estilo: 'suv', base: 'suv', build: carroCurvo, forma: { estufa: 'fastback', parabrisa: 1.6, bico: 0.34, cauda: 0.22 }, L: 4.48, W: 1.84, H: 1.6, wb: 2.66, solo: 0.2, massa: 1480, cv: 185, t100: 9.0, vmax: 210, pneu: '225/55 R18', cor: 0xe5e7eb, placa: 'SUV3C67', tetoPreto: true, motor: { cil: 4, turbo: true, comb: 'Flex', desc: '1.3 turbo 4 cilindros flex' } }),
    eletrico: MOD({ rotulo: 'Elétrico (sem grade, barra de LED) — 4,69 × 1,85 × 1,44 m', estilo: 'sedan', base: 'sedan', build: carroCurvo, eletrico: true, forma: { estufa: 'fastback', parabrisa: 2.0, bico: 0.22, cauda: 0.15 }, L: 4.69, W: 1.85, H: 1.44, wb: 2.875, solo: 0.14, massa: 1750, cv: 283, t100: 6.1, vmax: 225, pneu: '235/45 R18', cor: 0xf8fafc, placa: 'ELE4D89', tetoPreto: true, motor: { cil: 0, comb: 'Elétrico', desc: 'motor elétrico traseiro 208 kW, bateria 60 kWh' } }),
    minivan: MOD({ rotulo: 'Monovolume / minivan 7 lugares — 4,78 × 1,83 × 1,72 m', estilo: 'suv', base: 'suv', build: carroCurvo, forma: { estufa: 'mono', parabrisa: 1.2, bico: 0.36, cauda: 0.3, cinturaSobe: 0.02 }, L: 4.78, W: 1.83, H: 1.72, wb: 2.86, solo: 0.16, massa: 1690, cv: 150, t100: 11.5, vmax: 185, pneu: '215/60 R17', cor: 0x166534, placa: 'MVN5E01', motor: { cil: 4, turbo: true, comb: 'Flex', desc: '1.6 turbo 4 cilindros flex' } }),
    cupe: MOD({ rotulo: 'Cupê esportivo arredondado 2 lugares — 4,38 × 1,88 × 1,28 m', estilo: 'esportivo', base: 'esportivo', build: carroCurvo, doisLugares: true, forma: { estufa: 'fastback', parabrisa: 2.2, bico: 0.2, cauda: 0.14, cinturaSobe: 0.08 }, L: 4.38, W: 1.88, H: 1.28, wb: 2.5, solo: 0.11, massa: 1460, cv: 400, t100: 4.2, vmax: 290, pneu: '255/35 R19', cor: 0xea580c, corAro: 0x1f2937, placa: 'CUP6F12', motor: { cil: 6, turbo: true, comb: 'Gasolina', desc: '3.0 biturbo V6 dianteiro' } }),
    esportivo: MOD({ rotulo: 'Esportivo de motor traseiro — 4,52 × 1,85 × 1,30 m', estilo: 'esportivo', L: 4.519, W: 1.852, H: 1.298, wb: 2.45, solo: 0.105, massa: 1505, cv: 385, t100: 4.1, vmax: 293, pneu: '245/35 R20', cor: 0xfacc15, corAro: 0x2b2d31, placa: 'POA8G12', motorTraseiro: true, motor: { cil: 6, turbo: true, layout: 'boxer', comb: 'Gasolina', desc: '3.0 biturbo 6 cilindros boxer' } }),
    /* [258ª] novos: táxi, viatura SUV, kombi, van de passageiros, caminhões (baú, carga seca, tanque, antigo "bicudo") e superesportivo */
    taxi: MOD({ rotulo: 'Táxi (sedã 2.0, luminoso no teto, faixa quadriculada) — 4,63 × 1,78 × 1,46 m', estilo: 'sedan', pintura: 'taxi', taxi: true, L: 4.63, W: 1.78, H: 1.455, wb: 2.7, solo: 0.148, massa: 1390, cv: 177, t100: 9.6, vmax: 195, pneu: '205/55 R16', cor: 0xf8fafc, placa: 'TAX1A23', motor: { cil: 4, comb: 'Flex', desc: '2.0 flex 16V' } }),
    viatura_suv: MOD({ rotulo: 'Viatura de polícia (SUV, sinalizador e estrobos) — 4,40 × 1,82 × 1,63 m', estilo: 'suv', pintura: 'policia', sirene: true, L: 4.404, W: 1.819, H: 1.629, wb: 2.636, solo: 0.2, massa: 1560, cv: 185, t100: 9.6, vmax: 200, pneu: '225/60 R17', cor: 0xf8fafc, placa: 'PMS7G42', motor: { cil: 4, turbo: true, comb: 'Flex', desc: '1.3 turbo flex' } }),
    kombi: MOD({ rotulo: 'Perua de motor traseiro (estilo "kombi", 9 lugares, porta corrediça) — 4,51 × 1,72 × 2,04 m', estilo: 'kombi', motorTraseiro: true, L: 4.505, W: 1.72, H: 2.04, wb: 2.4, solo: 0.2, massa: 1290, cv: 58, t100: 33, vmax: 120, pneu: '185/80 R14', cor: 0x2563eb, corTeto: 0xf5f5f0, corAro: 0xe5e7eb, interior: 0x6b7280, placa: 'KMB1E68', motor: { cil: 4, layout: 'boxer', comb: 'Gasolina', desc: '1.6 de 4 cilindros opostos (aprox.)' } }),
    unidade_movel: MOD({ rotulo: 'Unidade móvel de jornalismo (furgão com mastro telescópico e parabólica) — 5,69 × 2,08 × 2,50 m', estilo: 'van', pintura: 'imprensa', L: 5.685, W: 2.08, H: 2.5, wb: 3.682, solo: 0.18, massa: 3100, cv: 170, t100: 16, vmax: 150, pneu: '205/75 R16', cor: 0xf8fafc, placa: 'TVJ4L60', motor: { cil: 4, turbo: true, comb: 'Diesel', desc: '2.0 turbodiesel' } }),   /* [260ª] */
    van_passageiros: MOD({ rotulo: 'Van de passageiros 16 lugares (teto alto, porta corrediça) — 5,93 × 2,02 × 2,68 m', estilo: 'van', janelas: true, L: 5.93, W: 2.02, H: 2.68, wb: 3.66, solo: 0.18, massa: 2700, cv: 150, t100: 17, vmax: 150, pneu: '215/65 R16', cor: 0xe5e7eb, placa: 'VAN2B16', motor: { cil: 4, turbo: true, comb: 'Diesel', desc: '2.2 turbodiesel' } }),
    caminhao_bau: MOD({ rotulo: 'Caminhão baú semipesado 4×2 (cabine leito, defletor) — 9,5 × 2,55 × 3,6 m', estilo: 'caminhao', carga: 'bau', fo: 1.35, L: 9.5, W: 2.55, H: 3.6, wb: 5.2, solo: 0.25, massa: 9800, cv: 280, t100: 40, vmax: 110, pneu: '275/80 R22.5', cor: 0xe5e7eb, corAro: 0xd1d5db, placa: 'BAU4C28', empresa: 'ROTA SUL logística', motor: { cil: 6, turbo: true, comb: 'Diesel', desc: '6 cilindros turbodiesel, 280 cv (aprox.)' } }),
    caminhao_carga: MOD({ rotulo: 'Caminhão leve de carga seca 4×2 (grade e paletes) — 7,2 × 2,3 × 2,9 m', estilo: 'caminhao', carga: 'grade', fo: 1.15, L: 7.2, W: 2.3, H: 2.9, wb: 3.8, solo: 0.22, massa: 4300, cv: 180, t100: 28, vmax: 110, pneu: '215/75 R17.5', cor: 0x1d4ed8, corAro: 0xd1d5db, placa: 'CGA3D11', motor: { cil: 4, turbo: true, comb: 'Diesel', desc: '4 cilindros turbodiesel' } }),
    caminhao_tanque: MOD({ rotulo: 'Caminhão-tanque de combustível 6×2 (3º eixo, passarela) — 9,8 × 2,5 × 3,4 m', estilo: 'caminhao', carga: 'tanque', tandem: true, fo: 1.4, L: 9.8, W: 2.5, H: 3.4, wb: 4.6, solo: 0.25, massa: 11500, cv: 320, t100: 45, vmax: 100, pneu: '275/80 R22.5', cor: 0xf8fafc, corAro: 0xd1d5db, placa: 'TNQ6F32', empresa: 'IPÊ combustíveis', motor: { cil: 6, turbo: true, comb: 'Diesel', desc: '6 cilindros turbodiesel, 320 cv (aprox.)' } }),
    caminhao_antigo: MOD({ rotulo: 'Caminhão antigo "bicudo" (capô longo, carroceria de madeira) — 8,0 × 2,4 × 2,65 m', estilo: 'caminhao', bicudo: true, fo: 1.2, L: 8.0, W: 2.4, H: 2.65, wb: 4.4, solo: 0.25, massa: 5200, cv: 130, t100: 45, vmax: 85, pneu: '275/80 R22.5', cor: 0x2f6b3a, corAro: 0xb91c1c, placa: 'CAP1966', motor: { cil: 6, comb: 'Diesel', desc: '6 cilindros diesel aspirado (aprox.)' } }),
    supercarro: MOD({ rotulo: 'Superesportivo de motor central V8 (aerofólio) — 4,60 × 2,00 × 1,15 m', estilo: 'esportivo', base: 'esportivo', build: carroCurvo, doisLugares: true, motorCentral: true, aerofolio: true, tetoPreto: true, forma: { estufa: 'fastback', parabrisa: 2.5, bico: 0.15, cauda: 0.12, cinturaSobe: 0.1, cintura: 0.6, capoBaixa: 0.2 }, L: 4.6, W: 2.0, H: 1.15, wb: 2.7, solo: 0.09, massa: 1480, cv: 700, t100: 2.9, vmax: 340, pneu: '305/30 R20', cor: 0xdc2626, corAro: 0x111827, placa: 'SUC7V08', motor: { cil: 8, turbo: true, comb: 'Gasolina', desc: '4.0 V8 biturbo central-traseiro' } }),
  };
  /* [258ª] "Coloque nomes fictícios em todos os veículos. Nenhum deve ter nome de marcas de empresas." — marca e modelo inventados
   * (nomes de bichos e coisas brasileiras); o nome vai no rótulo, no painel e em letras cromadas na traseira. */
  const NOMES = {
    popular: 'Tupã Pirilampo', hatch: 'Tupã Ventania', hatch_moderno: 'Tupã Lume', sedan: 'Corvina Alvorada', sedan_fastback: 'Corvina Arco', taxi: 'Corvina Alvorada',
    viatura: 'Corvina Alvorada', suv: 'Jaguatirica Trilha', suv_cupe: 'Jaguatirica Cupê', viatura_suv: 'Jaguatirica Trilha', picape: 'Siriema Valente', minivan: 'Garça Família 7',
    furgao: 'Garça Furgão', unidade_movel: 'Garça Furgão Link', ambulancia: 'Garça Resgate', van_passageiros: 'Garça Viajante 16', kombi: 'Garça Clássica', eletrico: 'Faísca E-Sete', cupe: 'Sucuri GT',
    esportivo: 'Sucuri Bote', supercarro: 'Sucuri Relâmpago V8', auto_bomba: 'Tamanduá T-160', caminhao_bau: 'Tamanduá T-240', caminhao_carga: 'Tamanduá T-110',
    caminhao_tanque: 'Tamanduá T-260', caminhao_antigo: 'Capivara Bicudo 66',
  };
  Object.keys(NOMES).forEach((k) => { const mm = modelos[k]; if (mm && !mm.nome) { mm.nome = NOMES[k]; mm.rotulo = NOMES[k] + ' · ' + mm.rotulo; } });
  registrar('carro', { rotulo: 'Carro (dirigível)', padrao: 'hatch', modelos, painelExtra, wireExtra });

  /* carros antigos (comprimento no eixo z): passam a ter o comprimento no eixo x — a mesma direção em que o carro anda */
  function migrar(o) { if (o && o.tipo === 'carro' && +o.profundidade > +o.largura) { const L = +o.profundidade, W = +o.largura; if (window.InfraTipos) InfraTipos.paraTodos(o.id, (x) => { x.largura = L; x.profundidade = W; }); else { o.largura = L; o.profundidade = W; } } }
  const def = window.ObjectTypes && ObjectTypes.get('carro');
  if (def && !def._odMigra) { def._odMigra = true; const b0 = def.buildMesh3D; def.buildMesh3D = function (engine, obj, perfil, baseY, wf, cw) { migrar(obj); return b0.call(this, engine, obj, Object.assign({}, perfil || {}, { w: obj.largura, d: obj.profundidade }), baseY, wf, cw); }; }

  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  ganchoDirecao(); document.addEventListener('DOMContentLoaded', ganchoDirecao);
  window.ObjDetVeiculos = { modelos, estadoDe, danificar, colisao, dirigir, raioPneu, NIVEL, especDe, pisoPredio };
})();
