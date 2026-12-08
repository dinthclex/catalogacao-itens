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
    if (m.auto) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { barra(P, [0, 0.4, 0], [a * 3, 0.3, b * 3], 0.08, cor); P.caixa(0.6, 0.12, 0.6, a * 3, 0.06, b * 3, conc); });   /* patolas e lastro da automontante */
    /* parte giratória (coroa, plataforma, cabine, lança, contralança) */
    const H = m.Hm + 0.3, giro = (+obj.grGiro || 0) * Math.PI / 180;
    P.sub(0, H, 0, { parte: 'giro', ry: giro, gira: lig ? { eixo: 'y', vel: 0.05 } : null }, (Q) => {
      Q.cil(m.lado * 0.55, m.lado * 0.55, 0.25, 0, 0.12, 0, K.metal(0x374151, 0.4), { seg: 28 });   /* coroa de giro (rolamento) */
      Q.caixa(m.lado + 1.2, 0.1, m.lado + 1.2, 0, deck(m) - m.Hm - 0.3 + 0.0, 0, K.metal(0x52525b, 0.5), { semArred: true });   /* plataforma da coroa (piso) */
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => Q.caixa(a ? 0.04 : m.lado + 1.2, 1.1, b ? 0.04 : m.lado + 1.2, a * (m.lado / 2 + 0.6), deck(m) - m.Hm + 0.25, b * (m.lado / 2 + 0.6), K.pintado(0xfacc15), { semArred: true }));   /* guarda-corpo */
      /* cabine do operador (lado +z, na frente da lança) */
      Q.caixa(1.4, 2.1, 1.6, 0.6, 1.4, m.lado / 2 + 1.0, K.pintado(0xf8fafc), { r: 0.08 });
      Q.caixa(1.42, 1.1, 1.0, 0.6, 1.75, m.lado / 2 + 1.25, K.vidro(0x7dd3fc, 0.5), { semArred: true });
      const yL = 0.9;   /* altura do pé da lança acima da coroa */
      /* lança */
      const ang = m.luff ? m.luff * Math.PI / 180 : 0;
      Q.sub(m.lado / 2, yL, 0, { rz: ang }, (R) => {
        trelica(R, K, m.L, m.auto ? 0.8 : 1.2, m.auto ? 0.8 : 1.3, cor, 2.5);
        R.caixa(0.6, 0.3, 0.5, m.L, 0.15, 0, cor);   /* ponta */
        if (!m.luff) {
          /* carrinho e moitão com o gancho */
          const xc = Math.max(3, Math.min(m.L - 1.5, (obj.grCarrinho == null ? 0.55 : +obj.grCarrinho) * m.L));
          const yG = Math.max(1, Math.min(H + yL - 2, obj.grGancho == null ? H * 0.5 : +obj.grGancho)), queda = H + yL - yG;
          R.sub(xc, -0.15, 0, { parte: 'carrinho' }, (T) => {
            T.caixa(1.2, 0.35, 1.3, 0, 0, 0, K.metal(0x374151, 0.45));
            [-0.25, 0.25].forEach((z) => T.cil(0.008, 0.008, queda - 0.5, 0, -queda / 2, z, K.metal(0x111111, 0.3), { seg: 5 }));   /* cabos de aço */
            T.caixa(0.7, 0.6, 0.35, 0, -queda + 0.3, 0, K.pintado(0xfacc15));   /* moitão */
            T.toro(0.16, 0.035, 0, -queda - 0.15, 0, K.metal(0x52525b, 0.35), { arco: Math.PI * 1.5, rz: Math.PI * 0.25, seg: 14 });   /* gancho */
          });
        } else { const cab = m.L * 0.95; R.cil(0.008, 0.008, 12, cab, -6, 0, K.metal(0x111111, 0.3), { seg: 5 }); R.caixa(0.6, 0.5, 0.35, cab, -12, 0, K.pintado(0xfacc15)); }
      });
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
        barra(Q, [0, yL + hT, 0], [m.lado / 2 + m.L * 0.6, yL + 1.1, 0], 0.03, K.metal(0x374151, 0.3));
        barra(Q, [0, yL + hT, 0], [m.lado / 2 + m.L * 0.95, yL + 0.9, 0], 0.03, K.metal(0x374151, 0.3));
        barra(Q, [0, yL + hT, 0], [-m.lado / 2 - m.C * 0.95, yL + 0.6, 0], 0.03, K.metal(0x374151, 0.3));
        Q.cil(0.25, 0.25, 0.4, 0, yL + hT + 0.2, 0, K.emissor(0xef4444, 1.2), { seg: 12 });   /* luz de balizamento */
      } else if (!m.auto) Q.cil(0.2, 0.2, 0.3, 0, yL + 1.6, 0, K.emissor(0xef4444, 1.2), { seg: 12 });
      if (m.luff) barra(Q, [-0.5, yL, 0], [0, yL + 8, 0], 0.09, cor);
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
    modelos[k] = { rotulo: m.rotulo, info: 'Entre no mastro e use W/S na escada interna; no alto, W passa para a plataforma. E liga o giro lento.', w: m.L + m.C + m.lado, d: m.lado + 3, h: m.Hm + (m.cabeca ? 9 : 3),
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
  window.GruaTorre = { MOD, trilhos, deck };
})();
