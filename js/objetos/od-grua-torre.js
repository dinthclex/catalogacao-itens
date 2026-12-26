/* =====================================================================================================================
 * js/objetos/od-grua-torre.js — [314ª rodada, 31/10/2026] GRUA DE TORRE (guindaste de torre) COM ESCADA INTERNA ESCALÁVEL
 *
 * Pedido verbatim: "grua de torre (pesquise tipos, modelos, em sites de fabricantes e construção, detalhe a estrutura metálica, a escada
 * interna, deve ser possível subir/descer)".
 *
 * TIPOS (pesquisa em assets/pesquisas/cinematografo-lumiere-xadrez-radio-grua-veiculos.md):
 *  • martelo  — grua de topo giratório com torre de cabeça (A) e tirantes: lança horizontal (aqui 40 m), contralança com contrapesos de
 *               concreto, carrinho e moitão (gancho) correndo na lança — a mais comum nos prédios;
 *  • flat_top — "topless": sem torre de cabeça (lança e contralança presas por uma treliça rígida), mais fácil de montar perto de outras gruas;
 *  • luffing  — lança basculante (sobe/desce o ângulo), para canteiros apertados na cidade (o giro não invade o terreno do vizinho);
 *  • automontante — pequena, de mastro telescópico, montada sem guindaste auxiliar (casas e obras baixas).
 * ESTRUTURA: base de concreto com chumbadores; MASTRO de seções treliçadas de 3 m (perfil 1,6 × 1,6 m; 1,2 m na automontante) — 4 montantes
 *  (banzos) com diagonais e travessas; ESCADA INTERNA vertical com degraus a cada 30 cm e PLATAFORMAS DE DESCANSO a cada ~9 m (com alçapão);
 *  coroa de giro (rolamento) e plataforma giratória; cabine do operador; lança triangular treliçada; contralança com passarela, guincho e
 *  contrapesos. NO JOGO: encostado na escada (dentro do mastro), W sobe e S desce (Espaço solta); no alto, W passa para a plataforma da coroa.
 *  E na grua liga/desliga o giro lento; o painel tem o giro (°), a posição do carrinho e a altura do gancho.
 * Usa o sistema de escalada das escadas de metal (js/objetos/od-escadas-metal.js — ODEscadasMetal.ENT). JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa;
  const MOD = {
    martelo: { rotulo: 'Grua de torre "martelo" (topo giratório com torre de cabeça) — mastro 30 m, lança 40 m', Hm: 30, L: 40, C: 12, lado: 1.6, cabeca: true, cor: 0xf5b301 },
    flat_top: { rotulo: 'Grua de torre "flat-top" (sem torre de cabeça) — mastro 36 m, lança 50 m', Hm: 36, L: 50, C: 14, lado: 1.6, cor: 0xe11d48 },
    luffing: { rotulo: 'Grua de torre de lança basculante (luffing) — mastro 30 m, lança 35 m a 50°', Hm: 30, L: 35, C: 10, lado: 1.6, luff: 50, cor: 0xf5b301 },
    automontante: { rotulo: 'Grua automontante — mastro 18 m (1,2 m), lança 26 m', Hm: 18, L: 26, C: 7, lado: 1.2, auto: true, cor: 0xf59e0b },
  };
  const SECAO = 3, PATAMAR = 9;   /* seção de mastro de 3 m; plataforma de descanso a cada 9 m */
  const deck = (m) => m.Hm + 0.45;   /* piso da plataforma da coroa (acima do mastro) */

  /** barra entre dois pontos */
  const barra = (P, a, b, r, mat) => P.tubo([a, b], r, mat, { seg: 6 });
  /** seção treliçada de mastro: quadrado de lado s, de y0 a y1 */
  function mastro(P, K, m, cor) {
    const s = m.lado / 2, r = m.lado > 1.3 ? 0.07 : 0.055, rd = 0.035, n = Math.ceil(m.Hm / SECAO);
    const cs = [[-s, -s], [s, -s], [s, s], [-s, s]];
    cs.forEach(([x, z]) => P.cil(r, r, m.Hm, x, m.Hm / 2, z, cor, { seg: 8 }));   /* banzos (montantes) */
    for (let i = 0; i < n; i++) {
      const y0 = i * SECAO, y1 = Math.min(m.Hm, y0 + SECAO);
      for (let f = 0; f < 4; f++) {
        const [ax, az] = cs[f], [bx, bz] = cs[(f + 1) % 4];
        barra(P, [ax, y0 + 0.05, az], [bx, y0 + 0.05, bz], rd, cor);   /* travessa */
        barra(P, i % 2 ? [ax, y0, az] : [bx, y0, bz], i % 2 ? [bx, y1, bz] : [ax, y1, az], rd, cor);   /* diagonal (em zigue-zague) */
      }
      [[-s, -s], [s, s]].forEach(([x, z]) => P.caixa(0.22, 0.04, 0.22, x, y1 - 0.02, z, K.metal(0x6b7280, 0.4), { semArred: true }));   /* flanges/pinos das emendas */
    }
  }
  /** escada interna (face z = −s), com plataformas de descanso */
  function escada(P, K, m) {
    const s = m.lado / 2, zr = -s + 0.32, aco = K.metal(0x9ca3af, 0.35), grade = K.metal(0x52525b, 0.5);
    [-0.22, 0.22].forEach((x) => P.cil(0.022, 0.022, m.Hm, x, m.Hm / 2 + 0.1, zr, aco, { seg: 6 }));
    for (let y = 0.3; y <= m.Hm + 0.05; y += 0.3) P.cil(0.012, 0.012, 0.44, 0, y, zr, aco, { rz: Math.PI / 2, seg: 6 });
    for (let y = PATAMAR; y < m.Hm - 1; y += PATAMAR) {   /* plataforma de descanso com alçapão (o vão da escada fica livre) */
      P.caixa(m.lado - 0.12, 0.04, m.lado - 0.72, 0, y, 0.3, grade, { semArred: true });
      P.caixa(m.lado - 0.12, 0.04, 0.12, 0, y, -s + 0.08, grade, { semArred: true });
      P.caixa(0.06, 0.6, 0.04, -s + 0.1, y + 0.3, 0.3, K.pintado(0xfacc15), { semArred: true });
    }
  }
  /** treliça triangular (lança/contralança) de 0 a L ao longo de x, largura w, altura h */
  function trelica(P, K, L, w, h, cor, passo) {
    const r = 0.05, rd = 0.028, n = Math.max(2, Math.round(L / passo));
    [[-w / 2, 0], [w / 2, 0]].forEach(([z, y]) => barra(P, [0, y, z], [L, y, z], r, cor)); barra(P, [0, h, 0], [L * 0.98, h * 0.6, 0], r, cor);   /* 2 banzos de baixo, 1 em cima */
    for (let i = 0; i < n; i++) {
      const x0 = i * L / n, x1 = (i + 1) * L / n, yt = (x) => h - (h * 0.4) * (x / L);
      barra(P, [x0, 0, -w / 2], [x0, 0, w / 2], rd, cor);
      barra(P, [x0, 0, -w / 2], [x1, yt(x1), 0], rd, cor); barra(P, [x0, 0, w / 2], [x1, yt(x1), 0], rd, cor);
    }
  }
  function grua(P, c, mid) {
    const { K, obj } = c, m = MOD[mid], cor = K.pintado(m.cor), lig = !!(obj && obj.ligado), s = m.lado / 2, conc = K.plastico(0x9ca3af, 0.95);
    /* fundação com chumbadores */
    P.caixa(m.lado + 3, 0.3, m.lado + 3, 0, 0.15, 0, conc, { semArred: true });
    [[-s, -s], [s, -s], [s, s], [-s, s]].forEach(([x, z]) => P.caixa(0.3, 0.12, 0.3, x, 0.36, z, K.metal(0x52525b, 0.5)));
    P.sub(0, 0.3, 0, {}, (Q) => { mastro(Q, K, m, cor); escada(Q, K, m); });
    if (m.auto) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { barra(P, [0, 0.4, 0], [a * 3, 0.16, b * 3], 0.08, cor);   /* [367ª] a patola encosta na sapata (antes ficava 18 cm acima) */ P.caixa(0.6, 0.12, 0.6, a * 3, 0.06, b * 3, conc); });   /* patolas e lastro da automontante */
    /* parte giratória (coroa, plataforma, cabine, lança, contralança) */
    const H = m.Hm + 0.3, giro = (+obj.grGiro || 0) * Math.PI / 180;
    P.sub(0, H, 0, { parte: 'giro', ry: giro, gira: lig ? { eixo: 'y', vel: 0.05 } : null }, (Q) => {
      Q.cil(m.lado * 0.55, m.lado * 0.55, 0.25, 0, 0.12, 0, K.metal(0x374151, 0.4), { seg: 28 });   /* coroa de giro (rolamento) */
      Q.caixa(m.lado + 1.2, 0.1, m.lado + 1.2, 0, deck(m) - m.Hm - 0.3 + 0.0, 0, K.metal(0x52525b, 0.5), { semArred: true });   /* plataforma da coroa (piso) */
      /* [367ª] "verifique se há objetos voando": a cabine flutuava 15 cm acima do piso e 1,2 m dela ficava no ar além da plataforma; o pé da lança e
         da contralança (0,9 m acima da coroa) não tinha nada embaixo. Agora: cabine apoiada num console sob o piso, guarda-corpo da frente
         recortado na cabine, e um QUADRO GIRATÓRIO (4 colunas + vigas) leva a lança e a contralança a 2,4 m — dá para andar na plataforma sem
         bater a cabeça na treliça. */
      const yD = deck(m) - m.Hm - 0.3 + 0.05, gp = m.lado / 2 + 0.6, amarelo = K.pintado(0xfacc15);   /* yD: topo do piso da plataforma (local) */
      const xc0 = 0.6 - 0.7, xc1 = 0.6 + 0.7;   /* cabine: x de −0,1 a 1,3 */
      Q.caixa(0.04, 1.1, 2 * gp, gp, yD + 0.55, 0, amarelo, { semArred: true }); Q.caixa(0.04, 1.1, 2 * gp, -gp, yD + 0.55, 0, amarelo, { semArred: true });
      Q.caixa(2 * gp, 1.1, 0.04, 0, yD + 0.55, -gp, amarelo, { semArred: true });
      Q.caixa(xc0 + gp, 1.1, 0.04, (-gp + xc0) / 2, yD + 0.55, gp, amarelo, { semArred: true });   /* frente: só até a cabine */
      /* cabine do operador (lado +z, na frente da lança), sobre o console */
      const zc = m.lado / 2 + 1.0;
      Q.caixa(1.5, 0.1, 1.7, 0.6, yD - 0.05, zc, K.metal(0x52525b, 0.5), { semArred: true });   /* console (piso da cabine, preso à plataforma) */
      [xc0 + 0.1, xc1 - 0.1].forEach((x) => barra(Q, [x, yD - 0.1, zc + 0.8], [x, yD - 0.1 - 0.9, gp - 0.2], 0.04, K.metal(0x52525b, 0.5)));   /* mãos-francesas do console */
      Q.caixa(1.4, 2.1, 1.6, 0.6, yD + 1.05, zc, K.pintado(0xf8fafc), { r: 0.08 });
      Q.caixa(1.42, 1.1, 1.0, 0.6, yD + 1.4, zc + 0.25, K.vidro(0x7dd3fc, 0.5), { semArred: true });
      const yL = 2.4;   /* altura do pé da lança acima da coroa ([367ª] era 0,9 — sem apoio e na altura da cabeça) */
      { const s2 = m.lado / 2, zcl = Math.max(s2, 0.8), aco = cor;   /* quadro giratório */
        [[-s2, -s2], [s2, -s2], [s2, s2], [-s2, s2]].forEach(([x, z]) => barra(Q, [x, yD, z], [x, yL, z], 0.07, aco));
        barra(Q, [s2, yL, -s2], [s2, yL, s2], 0.07, aco); barra(Q, [-s2, yL, -zcl], [-s2, yL, zcl], 0.07, aco);
        barra(Q, [-s2, yL, -s2], [s2, yL, -s2], 0.07, aco); barra(Q, [-s2, yL, s2], [s2, yL, s2], 0.07, aco);
        [[-s2, -s2, s2, s2], [s2, -s2, -s2, s2]].forEach(([a, b, c2, d]) => barra(Q, [a, yD + 0.1, b], [c2, yL - 0.1, d], 0.035, aco)); }
      /* lança */
      const ang = m.luff ? m.luff * Math.PI / 180 : 0;
      Q.sub(m.lado / 2, yL, 0, { rz: ang }, (R) => {
        trelica(R, K, m.L, m.auto ? 0.8 : 1.2, m.auto ? 0.8 : 1.3, cor, 2.5);
        R.caixa(0.6, 0.3, m.auto ? 0.9 : 1.3, m.L, 0.15, 0, cor);   /* ponta: [378ª] da largura dos banzos (com 50 cm ficava solta entre eles) */
        if (!m.luff) {
          /* carrinho e moitão com o gancho */
          const xc = Math.max(3, Math.min(m.L - 1.5, (obj.grCarrinho == null ? 0.55 : +obj.grCarrinho) * m.L));
          const yG = Math.max(1, Math.min(H + yL - 2, obj.grGancho == null ? H * 0.5 : +obj.grGancho)), queda = H + yL - yG;
          /* [367ª] cabos e moitão em partes próprias (comando da grua: o gancho sobe/desce ao vivo sem refazer o objeto) */
          R.sub(xc, -0.15, 0, { parte: 'carrinho' }, (T) => {
            T.caixa(1.2, 0.35, 1.3, 0, 0, 0, K.metal(0x374151, 0.45));
            const cb = T.sub(0, -0.15, 0, { parte: 'cabos' }, (U) => [-0.14, 0.14].forEach((z) => U.cil(0.008, 0.008, 1, 0, -0.5, z, K.metal(0x111111, 0.3), { seg: 5 })));   /* cabos de aço (1 m, esticados em y) */
            cb.scale.y = Math.max(0.2, queda - 0.5); cb.userData.grCabos = true;
            T.sub(0, -queda, 0, { parte: 'moitao' }, (U) => {
              U.caixa(0.7, 0.6, 0.35, 0, 0.3, 0, K.pintado(0xfacc15));   /* moitão */
              U.toro(0.16, 0.035, 0, -0.15, 0, K.metal(0x52525b, 0.35), { arco: Math.PI * 1.5, rz: Math.PI * 0.25, seg: 14 });   /* gancho */
            });
          });
        }
      });
      if (m.luff) {   /* [367ª] lança basculante: o cabo do gancho cai na VERTICAL da ponta (antes descia inclinado junto com a lança) e o cabo de basculamento liga o mastro à ponta */
        const cab = m.L * 0.95, xp = m.lado / 2 + cab * Math.cos(ang), yp = yL + cab * Math.sin(ang);
        Q.cil(0.008, 0.008, 12, xp, yp - 6, 0, K.metal(0x111111, 0.3), { seg: 5 }); Q.caixa(0.6, 0.5, 0.35, xp, yp - 12, 0, amarelo); Q.caixa(0.14, 0.14, 1.1, xp, yp, 0, K.metal(0x374151, 0.3), { semArred: true });   /* [378ª] eixo da roldana na ponta da lança */
        const hT = 1.3 * 0.6, xT = 0.98 * m.L; barra(Q, [-m.lado / 2 + 0.4, yL + 8, 0], [m.lado / 2 + xT * Math.cos(ang) - hT * Math.sin(ang), yL + xT * Math.sin(ang) + hT * Math.cos(ang), 0], 0.025, K.metal(0x374151, 0.3));
      }
      /* contralança com passarela, guincho e contrapesos */
      Q.sub(-m.lado / 2, yL, 0, { ry: Math.PI }, (R) => {
        trelica(R, K, m.C, 1.6, 0.9, cor, 2);
        R.caixa(m.C, 0.04, 0.7, m.C / 2, 0.02, 0, K.metal(0x52525b, 0.5), { semArred: true });   /* passarela */
        R.caixa(1.4, 1.0, 1.2, m.C * 0.45, 0.55, 0, K.pintado(0x1f2937));   /* guincho de elevação */
        R.cil(0.35, 0.35, 1.0, m.C * 0.45, 0.6, 0.85, K.metal(0x6b7280, 0.35), { rx: Math.PI / 2, seg: 18 });   /* tambor */
        for (let i = 0; i < (m.auto ? 2 : 4); i++) R.caixa(0.45, 2.2, 2.0, m.C - 0.4 - i * 0.48, -0.9, 0, conc, { semArred: true });   /* contrapesos de concreto */
      });
      if (m.cabeca) {   /* torre de cabeça (A) e tirantes */
        const hT = 7; [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]].forEach(([x, z]) => barra(Q, [x, yL, z], [0, yL + hT, 0], 0.08, cor));
        const topoL = (f) => 1.3 * (1 - 0.4 * f / 0.98), topoC = (f) => 0.9 * (1 - 0.4 * f / 0.98);   /* [367ª] tirantes terminam EXATAMENTE no banzo de cima (antes 5–12 cm acima) */
        barra(Q, [0, yL + hT, 0], [m.lado / 2 + m.L * 0.6, yL + topoL(0.6), 0], 0.03, K.metal(0x374151, 0.3));
        barra(Q, [0, yL + hT, 0], [m.lado / 2 + m.L * 0.95, yL + topoL(0.95), 0], 0.03, K.metal(0x374151, 0.3));
        barra(Q, [0, yL + hT, 0], [-m.lado / 2 - m.C * 0.95, yL + topoC(0.95), 0], 0.03, K.metal(0x374151, 0.3));
        Q.cil(0.25, 0.25, 0.4, 0, yL + hT + 0.2, 0, K.emissor(0xef4444, 1.2), { seg: 12 });   /* luz de balizamento */
      } else if (!m.auto) Q.cil(0.2, 0.2, 0.3, m.lado / 2, yL + 1.3 + 0.15, 0, K.emissor(0xef4444, 1.2), { seg: 12 });   /* [367ª] luz sobre o banzo de cima da lança (antes flutuava sobre o mastro) */
      if (m.luff) barra(Q, [-m.lado / 2, yL, 0], [-m.lado / 2 + 0.4, yL + 8, 0], 0.09, cor);   /* [367ª] mastro de basculamento nasce na viga do quadro */
    });
  }
  /** trilho de escalada (coordenadas locais do objeto): do pé do mastro à plataforma da coroa */
  /* [316ª] "Sobre a 'Grua de torre', não está sendo possível subir a escada dela": o trilho exigia ficar a menos de 60 cm do eixo da escada,
     que está DENTRO do mastro (treliça de 1,6 m) — andando até o mastro, a pessoa para na face dele (a ~70 cm) e nunca chegava perto o bastante.
     Agora basta estar encostado no mastro (qualquer lado, alcance = meio lado + 75 cm) e apertar W: a pessoa entra pela abertura da base e sobe. */
  const trilhos = (o, m) => [{ alcance: m.lado / 2 + 0.75, a: [0, 0.3, -m.lado / 2 + 0.6], b: [0, deck(m) - 0.05, -m.lado / 2 + 0.6], saida: [m.lado / 2 + 0.35, deck(m), 0], rotulo: 'Escada interna do mastro da grua (' + m.Hm + ' m)' }];
  const modelos = {};
  Object.keys(MOD).forEach((k) => {
    const m = MOD[k];
    modelos[k] = { rotulo: m.rotulo, info: 'Entre no mastro e use W/S na escada interna; no alto, W passa para a plataforma. E liga o giro lento.', w: m.L + m.C + m.lado, d: m.lado + 3, h: m.Hm + 0.3 + 2.4 + (m.cabeca ? 7.6 : m.luff ? m.L * Math.sin(m.luff * Math.PI / 180) + 1.5 : 1.9),   /* [367ª] lança a 2,4 m acima da coroa */
      build: (P, c) => grua(P, c, k),
      depois: (g, c) => { try { if (c.wf || c.engine._estudio3d || !window.ODEscadasMetal) return; ODEscadasMetal.ENT.set(c.obj.id, { obj: c.obj, g, eng: c.engine, trilhos: trilhos(c.obj, m) }); } catch (e) { /* ignora */ } } };
  });
  CC.reg('grua-torre', { rotulo: 'Grua de torre (martelo, flat-top, lança basculante, automontante) — escada interna escalável', icone: '🏗️', cat: 'cidade', modelos,
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">🏗️ Grua</div>'
      + '<label class="map-panel-field"><span>Giro da lança (°)</span><input type="number" id="gr-giro" min="-360" max="360" step="5" value="' + (+obj.grGiro || 0) + '"></label>'
      + '<label class="map-panel-field"><span>Carrinho na lança (%)</span><input type="number" id="gr-car" min="5" max="100" step="5" value="' + Math.round((obj.grCarrinho == null ? 0.55 : +obj.grCarrinho) * 100) + '"></label>'
      + '<label class="map-panel-field"><span>Altura do gancho (m)</span><input type="number" id="gr-gancho" min="1" max="60" step="0.5" value="' + (obj.grGancho == null ? '' : +obj.grGancho) + '" placeholder="metade"></label>'
      + '<div style="font-size:11px;opacity:.75">No 3D: E liga/desliga o giro lento; dentro do mastro, W/S sobe e desce a escada interna.</div></div>',
    wireExtra: (panel, obj, ctx, salvar) => {
      const n = (id, f) => { const e = panel.querySelector(id); if (e) e.addEventListener('change', () => f(e.value)); };
      n('#gr-giro', (v) => salvar({ grGiro: +v || 0 })); n('#gr-car', (v) => salvar({ grCarrinho: Math.max(0.05, Math.min(1, (+v || 55) / 100)) })); n('#gr-gancho', (v) => salvar({ grGancho: v === '' ? undefined : Math.max(1, +v) }));
    },
  });
  CC.ligavel('grua-torre', ['ligar o giro da grua', 'parar o giro']);

  /* a plataforma da coroa e a fundação são piso (para sair da escada lá em cima e andar) */
  (function piso() {
    const M = window.Mapping; if (!M || !M.objectTopHeightAt) { setTimeout(piso, 600); return; } if (M._grua314) return; M._grua314 = true;
    const f0 = M.objectTopHeightAt.bind(M);
    M.objectTopHeightAt = function (o, x, y, alturaPiso, map) {
      if (!o || o.tipo !== 'grua-torre') return f0(o, x, y, alturaPiso, map);
      try {
        const m = MOD[OD.modeloDe(o)] || MOD.martelo, a = o.angulo || 0, c = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = y - o.y, lx = dx * c - dy * sn, lz = dx * sn + dy * c, el = o.elevacao || 0;
        const cand = [];
        if (Math.abs(lx) <= m.lado / 2 + 1.5 && Math.abs(lz) <= m.lado / 2 + 1.5) cand.push(0.3);   /* fundação */
        if (Math.abs(lx) <= m.lado / 2 + 0.6 && Math.abs(lz) <= m.lado / 2 + 0.6) cand.push(deck(m));   /* plataforma da coroa */
        if (!cand.length) return el;
        return el + Math.min.apply(null, cand);   /* o topo "de apoio" padrão é a fundação; a plataforma da coroa entra pelo alturaDoPiso (com limite) abaixo */
      } catch (e) { return o.elevacao || 0; }
    };
    if (M.alturaDoPiso && !M._grua314b) {
      M._grua314b = true; const a0 = M.alturaDoPiso;
      M.alturaDoPiso = function (map, x, z, opc) {
        let r = a0.call(this, map, x, z, opc); const lim = opc && opc.limite != null ? opc.limite : null, H = (map && map.alturaPiso) || 2.8;
        (map && map.objects || []).forEach((o) => {
          if (!o || o.tipo !== 'grua-torre') return;
          const m = MOD[OD.modeloDe(o)] || MOD.martelo, a = o.angulo || 0, c = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = z - o.y, lx = dx * c - dy * sn, lz = dx * sn + dy * c, base = (o.piso || 0) * H + (o.elevacao || 0);
          [[0.3, m.lado / 2 + 1.5], [deck(m), m.lado / 2 + 0.6]].forEach(([h, R]) => { if (Math.abs(lx) <= R && Math.abs(lz) <= R) { const y = base + h; if ((lim == null || y <= lim + 0.01) && y > r) r = y; } });
        });
        return r;
      };
    }
  })();

  const D0 = { r: 'Grua de torre (guindaste de torre): martelo (topo giratório com torre de cabeça e tirantes), flat-top (sem torre de cabeça), de lança basculante (luffing) e automontante.', u: 'E liga/desliga o giro lento da parte de cima. Painel: giro da lança, posição do carrinho e altura do gancho. Para subir: entre no mastro (lado da escada) e segure W; S desce, Espaço solta; no alto, W passa para a plataforma da coroa (com guarda-corpo).', m: 'Mastro em seções treliçadas de 3 m com perfil de 1,6 × 1,6 m (automontante 1,2 m): 4 montantes, travessas e diagonais, emendas com pinos/flanges. Escada interna vertical com degraus a cada 30 cm e plataformas de descanso a cada ~9 m (com alçapão). Coroa de giro, cabine, lança treliçada triangular (aqui 26 a 50 m) com carrinho e moitão; contralança com passarela, guincho e contrapesos de concreto. Altura livre sob o gancho de 18 a 36 m nos modelos; gruas reais chegam a 60–80 m sem ancoragem e mais de 200 m ancoradas ao prédio.', faz: ['Escada interna escalável (W/S)', 'Plataforma da coroa é piso', 'Giro, carrinho e gancho ajustáveis'], fontes: ['Tower Cranes: Types, Parts, and How They Work (Maxim Crane): https://www.maximcrane.com/blog/all-about-tower-cranes/', 'Liebherr — gruas de torre (EC-H, EC-B flat-top, HC-L luffing): https://www.liebherr.com/en/int/products/construction-machines/tower-cranes/tower-cranes.html', 'Potain (Manitowoc) — gruas de topo, flat-top e automontantes: https://www.manitowoc.com/potain', 'NR-18 — Condições de segurança e saúde no trabalho na indústria da construção (gruas, item 18.11)', 'EN 14439 — Cranes. Safety. Tower cranes'] };
  (function docs() { const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) { setTimeout(docs, 600); return; } if (!D['grua-torre']) D['grua-torre'] = D0; })();
  /* ═════════ [367ª] COMANDO DA GRUA (controle remoto de rádio, como nas obras): "verifique se está funcional e a máquina é operável" ═════════
     Perto da grua (até 12 m do mastro, no chão) ou em cima da plataforma da coroa aparece o painel 🕹️ Comando da grua. Segurar os botões
     (ou as teclas U/O giro · I/K carrinho · Y/N gancho) mexe a grua AO VIVO — giro da parte de cima, carrinho na lança, gancho subindo e
     descendo — sem refazer o objeto; ao soltar, os valores (grGiro, grCarrinho, grGancho) ficam gravados no mapa (e no painel do 2D). */
  const CMD = { el: null, id: null, teclas: {}, botoes: {}, sujo: 0, tGravar: 0 };
  const TECLAS = { KeyU: 'giroE', KeyO: 'giroD', KeyI: 'carF', KeyK: 'carT', KeyY: 'ganS', KeyN: 'ganD' };
  function partes(g) { const o = {}; g.traverse((x) => { const p = x.userData && x.userData.parte; if (p && !o[p]) o[p] = x; }); return o; }
  function estadoGrua(obj, m) { const H = m.Hm + 0.3, yL = 2.4; return { giro: +obj.grGiro || 0, car: obj.grCarrinho == null ? 0.55 : +obj.grCarrinho, gan: obj.grGancho == null ? H * 0.5 : +obj.grGancho, H, yL }; }
  function aplicarVivo(e, m, st) {
    const p = partes(e.g); if (p.giro && !(e.obj && e.obj.ligado)) p.giro.rotation.y = st.giro * Math.PI / 180;
    if (m.luff) return;
    const xc = Math.max(3, Math.min(m.L - 1.5, st.car * m.L)), yG = Math.max(1, Math.min(st.H + st.yL - 2, st.gan)), queda = st.H + st.yL - yG;
    if (p.carrinho) p.carrinho.position.x = xc; if (p.cabos) p.cabos.scale.y = Math.max(0.2, queda - 0.5); if (p.moitao) p.moitao.position.y = -queda;
  }
  function gravarGrua(id, st) {
    const patch = (o) => { o.grGiro = Math.round(st.giro * 10) / 10; o.grCarrinho = Math.round(st.car * 1000) / 1000; o.grGancho = Math.round(st.gan * 100) / 100; };
    try { if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(id, patch); InfraTipos.salvar && InfraTipos.salvar(); } else { const e = window.ODEscadasMetal && ODEscadasMetal.ENT.get(id); if (e) patch(e.obj); } } catch (er) { /* ignora */ }
  }
  function painel() {
    if (CMD.el) return CMD.el; const d = document.createElement('div'); d.className = 'grua367'; d.style.cssText = 'position:fixed;right:14px;bottom:120px;z-index:9000;background:rgba(15,23,42,.92);color:#f8fafc;border:1px solid #f59e0b;border-radius:10px;padding:8px 10px;font:12px system-ui;box-shadow:0 6px 20px rgba(0,0,0,.4);user-select:none;display:none;min-width:210px';
    const bt = (k, t, tit) => '<button data-g="' + k + '" title="' + tit + '" style="min-width:44px;padding:4px 6px;margin:2px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer">' + t + '</button>';
    d.innerHTML = '<div style="font-weight:700;margin-bottom:4px">🕹️ Comando da grua <span data-g="nome" style="opacity:.7;font-weight:400"></span></div>'
      + '<div>Giro ' + bt('giroE', '⟲ U', 'Girar a lança para a esquerda (segure; tecla U)') + bt('giroD', '⟳ O', 'Girar a lança para a direita (segure; tecla O)') + '</div>'
      + '<div data-g="linCar">Carrinho ' + bt('carF', '→ I', 'Levar o carrinho para a ponta da lança (segure; tecla I)') + bt('carT', '← K', 'Trazer o carrinho para perto do mastro (segure; tecla K)') + '</div>'
      + '<div data-g="linGan">Gancho ' + bt('ganS', '▲ Y', 'Subir o gancho (segure; tecla Y)') + bt('ganD', '▼ N', 'Descer o gancho (segure; tecla N)') + '</div>'
      + '<div data-g="info" style="opacity:.8;margin-top:4px;font-variant-numeric:tabular-nums"></div>';
    const solta = () => { CMD.botoes = {}; };
    d.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('[data-g]'); if (!b || b.tagName !== 'BUTTON') return; ev.preventDefault(); ev.stopPropagation(); CMD.botoes[b.dataset.g] = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => d.addEventListener(t, solta)); window.addEventListener('pointerup', solta);
    document.body.appendChild(d); CMD.el = d; return d;
  }
  document.addEventListener('keydown', (ev) => { if (!CMD.id || !TECLAS[ev.code]) return; const t = ev.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return; CMD.teclas[TECLAS[ev.code]] = true; ev.preventDefault(); ev.stopImmediatePropagation(); }, true);
  document.addEventListener('keyup', (ev) => { if (TECLAS[ev.code]) CMD.teclas[TECLAS[ev.code]] = false; }, true);
  window.addEventListener('blur', () => { CMD.teclas = {}; CMD.botoes = {}; });
  function perto(view) {
    const cam = view && view._camera, ENT = window.ODEscadasMetal && ODEscadasMetal.ENT; if (!cam || !ENT || view._carroControlado) return null;
    let melhor = null, dm = 1e9; const eye = view.EYE_HEIGHT || 1.65;
    ENT.forEach((e, id) => { if (!e || !e.obj || e.obj.tipo !== 'grua-torre' || !e.g || !e.g.parent) return; const m = MOD[OD.modeloDe(e.obj)] || MOD.martelo;
      e.g.updateMatrixWorld(true); const l = e.g.worldToLocal(new e.eng.THREE.Vector3(cam.x, cam.y - eye, cam.z)), dh = Math.hypot(l.x, l.z);
      const ok = (dh < 12 && l.y < 4) || (Math.abs(l.y - deck(m)) < 1.2 && dh < m.lado / 2 + 2.5); if (ok && dh < dm) { dm = dh; melhor = { e, id, m }; } });
    return melhor;
  }
  function quadroCmd(dt, view) {
    const p = perto(view), d = CMD.el; if (!p) { if (d) d.style.display = 'none'; if (CMD.id && CMD.sujo) { gravarGrua(CMD.id, CMD.st); CMD.sujo = 0; } CMD.id = null; return; }
    const el = painel(); if (CMD.id !== p.id) { CMD.id = p.id; CMD.st = estadoGrua(p.e.obj, p.m); el.querySelector('[data-g="nome"]').textContent = (p.m.rotulo.split('—')[0] || '').replace(/^Grua de torre\s*/, '').trim(); el.querySelector('[data-g="linCar"]').style.display = el.querySelector('[data-g="linGan"]').style.display = p.m.luff ? 'none' : ''; }
    el.style.display = 'block'; const st = CMD.st, m = p.m, k = Object.assign({}, CMD.teclas); Object.keys(CMD.botoes).forEach((x) => { if (CMD.botoes[x]) k[x] = true; });
    const dtt = Math.min(0.1, dt || 0.016); let mexeu = false;
    if (k.giroE || k.giroD) { st.giro = ((st.giro + (k.giroE ? 1 : -1) * 12 * dtt) % 360 + 360) % 360; mexeu = true; }
    if (!m.luff && (k.carF || k.carT)) { st.car = Math.max(3 / m.L, Math.min(1 - 1.5 / m.L, st.car + (k.carF ? 1 : -1) * 2.5 * dtt / m.L)); mexeu = true; }
    if (!m.luff && (k.ganS || k.ganD)) { st.gan = Math.max(1, Math.min(st.H + st.yL - 2, st.gan + (k.ganS ? 1 : -1) * 1.6 * dtt)); mexeu = true; }
    if (mexeu) { aplicarVivo(p.e, m, st); Object.assign(p.e.obj, { grGiro: st.giro, grCarrinho: st.car, grGancho: st.gan }); CMD.sujo = 1; CMD.tGravar = performance.now() + 700; }
    else if (CMD.sujo && performance.now() > CMD.tGravar) { gravarGrua(p.id, st); CMD.sujo = 0; }
    const info = el.querySelector('[data-g="info"]'), txt = 'giro ' + st.giro.toFixed(0) + '°' + (m.luff ? '' : ' · carrinho ' + (st.car * m.L).toFixed(1) + ' m · gancho ' + st.gan.toFixed(1) + ' m') + (p.e.obj.ligado ? ' · giro automático ligado (E desliga)' : '');
    if (info.textContent !== txt) info.textContent = txt;
  }
  const quadroCmdSeguro = (dt, view) => { CMD.tq = performance.now(); try { quadroCmd(dt, view); } catch (e) { console.warn('[grua] comando:', e); } };
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroCmdSeguro);
  else document.addEventListener('DOMContentLoaded', () => { if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroCmdSeguro); });
  setInterval(() => { if (CMD.el && CMD.el.style.display !== 'none' && performance.now() - (CMD.tq || 0) > 600) { CMD.el.style.display = 'none'; if (CMD.id && CMD.sujo) { gravarGrua(CMD.id, CMD.st); CMD.sujo = 0; } CMD.id = null; } }, 500);   /* saiu do 3D: esconde o painel */

  window.GruaTorre = { MOD, trilhos, deck, comando: { estado: () => CMD.st ? Object.assign({ id: CMD.id }, CMD.st) : null, _cmd: CMD, perto } };
})();
