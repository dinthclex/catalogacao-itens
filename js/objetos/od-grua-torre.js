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
  /* [380ª] "certifique-se de que todas são funcionais e não há problema de subir e descer nela, em nehuma parte da escada e há passagem na parte de cima.
     Deve ser possível pegar contêiners e soltá-los em outra posição." Causas encontradas: a coroa de giro era um cilindro maciço e a plataforma uma
     chapa inteira, as duas por cima da escada (não havia por onde passar); o X do quadro giratório cruzava o meio da plataforma; os patamares de
     descanso avançavam até o corpo de quem sobe; a base não tinha entrada (diagonal nas 4 faces); a grua de lança basculante não tinha comando
     do gancho nem da lança. Agora: coroa em anel, alçapão com tampa que abre sozinha, patamares só atrás de quem sobe, porta na base, cabine com
     porta, banco e manches, escada até a passarela da contralança, e o gancho das quatro gruas pega e solta contêiner de carga. */
  const YD = 0.32, YL = 2.65;   /* sobre o topo do mastro: piso da plataforma e pé da lança */
  const deck = (m) => m.Hm + 0.3 + YD;   /* piso da plataforma da coroa (acima do mastro) */
  const G = (m) => { const s = m.lado / 2, zr = -s + 0.16, ri = s * 0.9; return { s, zr, zc: zr + 0.34, ri, gp: s + 0.6, vao: [zr + 0.02, zr + 0.62], xEsc: -(s + 0.36), zEsc: -0.62 }; };   /* zr: escada; zc: corpo de quem sobe; ri: raio livre da coroa */

  /** barra entre dois pontos */
  const barra = (P, a, b, r, mat) => P.tubo([a, b], r, mat, { seg: 6 });
  /** guarda-corpo NR-18: montantes, travessão a 1,20 m, intermediário a 0,70 m e rodapé de 20 cm; pts = cantos em planta */
  function guarda(P, K, pts, y, mat) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.3));
      [0.7, 1.2].forEach((h) => barra(P, [ax, y + h, az], [bx, y + h, bz], 0.021, mat));
      for (let k = i ? 1 : 0; k <= n; k++) { const f = k / n; P.cil(0.021, 0.021, 1.2, ax + (bx - ax) * f, y + 0.6, az + (bz - az) * f, mat, { seg: 6 }); }
      P.caixa(L, 0.2, 0.012, (ax + bx) / 2, y + 0.1, (az + bz) / 2, mat, { ry: -Math.atan2(bz - az, bx - ax), semArred: true });
    }
  }
  /** seção treliçada de mastro: quadrado de lado s, de y0 a y1; a primeira seção tem a entrada (sem diagonal) na face oposta à escada */
  function mastro(P, K, m, cor) {
    const s = m.lado / 2, r = m.lado > 1.3 ? 0.07 : 0.055, rd = 0.035, n = Math.ceil(m.Hm / SECAO);
    const cs = [[-s, -s], [s, -s], [s, s], [-s, s]];
    cs.forEach(([x, z]) => P.cil(r, r, m.Hm, x, m.Hm / 2, z, cor, { seg: 8 }));   /* banzos (montantes) */
    for (let i = 0; i < n; i++) {
      const y0 = i * SECAO, y1 = Math.min(m.Hm, y0 + SECAO);
      for (let f = 0; f < 4; f++) {
        const [ax, az] = cs[f], [bx, bz] = cs[(f + 1) % 4], porta = i === 0 && f === 2;
        if (!porta) barra(P, [ax, y0 + 0.05, az], [bx, y0 + 0.05, bz], rd, cor);   /* travessa */
        if (porta) { barra(P, [ax, 2.2, az], [bx, 2.2, bz], rd, cor); barra(P, [ax, 2.2, az], [bx, y1, bz], rd, cor); continue; }   /* verga da entrada */
        barra(P, i % 2 ? [ax, y0, az] : [bx, y0, bz], i % 2 ? [bx, y1, bz] : [ax, y1, az], rd, cor);   /* diagonal (em zigue-zague) */
      }
      cs.forEach(([x, z]) => P.caixa(0.22, 0.05, 0.22, x, y1 - 0.03, z, K.metal(0x6b7280, 0.4), { semArred: true }));   /* flanges das emendas, nos quatro montantes */
    }
  }
  /** escada interna (junto da face z = −s), com patamares de descanso atrás de quem sobe */
  function escada(P, K, m) {
    const g = G(m), s = g.s, aco = K.metal(0x9ca3af, 0.35), grade = K.metal(0x52525b, 0.5), topo = m.Hm + YD + 1.0;
    [-0.22, 0.22].forEach((x) => P.cil(0.022, 0.022, topo, x, topo / 2, g.zr, aco, { seg: 6 }));   /* os montantes passam 1 m do piso de cima: pega-mão na chegada */
    for (let y = 0.3; y <= m.Hm + YD + 0.01; y += 0.3) P.cil(0.012, 0.012, 0.44, 0, y, g.zr, aco, { rz: Math.PI / 2, seg: 6 });
    for (let y = 1.5; y < m.Hm; y += 3) [-0.22, 0.22].forEach((x) => barra(P, [x, y, g.zr], [x, y, -s], 0.014, aco));   /* fixação na travessa/face do mastro */
    for (let y = 1.5; y < m.Hm; y += 3) barra(P, [-s, y, -s], [s, y, -s], 0.022, aco);
    for (let y = PATAMAR; y < m.Hm - 1; y += PATAMAR) {   /* o vão de 72 cm da escada fica livre nos dois lados e na frente */
      const z0 = g.zc + 0.36, lat = s - 0.36;
      P.caixa(m.lado, 0.04, s - z0, 0, y, (z0 + s) / 2, grade, { semArred: true });
      [-1, 1].forEach((k) => P.caixa(lat, 0.04, s + z0, k * (0.36 + lat / 2), y, (z0 - s) / 2, grade, { semArred: true }));
      [-1, 1].forEach((k) => barra(P, [k * s, y, -s], [k * s, y, s], 0.03, grade));
    }
  }
  /** treliça triangular (lança/contralança) de 0 a L ao longo de x, largura w, altura h */
  function trelica(P, K, L, w, h, cor, passo) {
    const r = 0.05, rd = 0.028, n = Math.max(2, Math.round(L / passo));
    [[-w / 2, 0], [w / 2, 0]].forEach(([z, y]) => barra(P, [0, y, z], [L, y, z], r, cor)); barra(P, [0, h, 0], [L * 0.98, h * 0.6, 0], r, cor);   /* 2 banzos de baixo, 1 em cima */
    [-1, 1].forEach((k) => barra(P, [0, 0, k * w / 2], [0, h, 0], rd, cor));   /* quadro do pé: o banzo de cima nascia solto */
    for (let i = 0; i < n; i++) {
      const x0 = i * L / n, x1 = (i + 1) * L / n, yt = (x) => (x > L * 0.98 ? h * 0.6 : h - (h * 0.4) * (x / (L * 0.98))), xt = Math.min(x1, L * 0.98);
      barra(P, [x0, 0, -w / 2], [x0, 0, w / 2], rd, cor);
      barra(P, [x0, 0, -w / 2], [xt, yt(x1), 0], rd, cor); barra(P, [x0, 0, w / 2], [xt, yt(x1), 0], rd, cor);
    }
  }
  /** cabine do operador oca: piso, teto, vidros, banco com manches e porta de correr para a plataforma */
  function cabine(Q, K, T, g, amarelo) {
    const x0 = -0.1, x1 = 1.3, z0 = g.gp, z1 = g.gp + 1.6, xm = 0.6, zm = (z0 + z1) / 2, branco = K.pintado(0xf1f5f9), vid = K.vidro(0x9fd6ef, 0.28), aco = K.metal(0x52525b, 0.5), h = 2.1;
    Q.caixa(1.46, 0.1, 1.72, xm, YD - 0.05, zm + 0.0, aco, { semArred: true });
    [x0 + 0.1, x1 - 0.1].forEach((x) => barra(Q, [x, YD - 0.1, z1 - 0.2], [x, YD - 0.95, g.gp - 0.15], 0.04, aco)); barra(Q, [x0 + 0.1, YD - 0.95, g.gp - 0.15], [x1 - 0.1, YD - 0.95, g.gp - 0.15], 0.04, aco);
    [x0 + 0.1, x1 - 0.1].forEach((x) => barra(Q, [x, YD - 0.95, g.gp - 0.15], [x, YD - 0.1, g.gp - 0.15], 0.04, aco));   /* console preso sob a plataforma */
    [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z]) => Q.caixa(0.07, h, 0.07, x + (x < xm ? 0.035 : -0.035), YD + h / 2, z + (z < zm ? 0.035 : -0.035), branco));
    Q.caixa(1.52, 0.09, 1.72, xm, YD + h + 0.045, zm, branco, { r: 0.03 });
    [x0 + 0.03, x1 - 0.03].forEach((x) => { Q.caixa(0.04, 0.75, 1.46, x, YD + 0.375, zm, branco, { semArred: true }); Q.caixa(0.012, 1.35, 1.46, x, YD + 1.425, zm, vid, { semArred: true }); });
    Q.caixa(1.26, 0.45, 0.04, xm, YD + 0.225, z1 - 0.03, branco, { semArred: true }); Q.caixa(1.26, 1.65, 0.012, xm, YD + 1.275, z1 - 0.03, vid, { semArred: true });
    Q.caixa(0.5, h, 0.04, x1 - 0.32, YD + h / 2, z0 + 0.03, branco, { semArred: true });   /* a entrada fica no lado −x, com 76 cm */
    Q.sub(x0 + 0.42, YD, z0 - 0.012, { movel: { chave: 'porta-cabine', tipo: 'gaveta', curso: [0.62, 0, 0], rotulos: ['abrir a porta da cabine', 'fechar a porta da cabine'] } }, (R) => { R.caixa(0.7, 1.98, 0.03, 0, 1.0, 0, branco, { semArred: true }); R.caixa(0.44, 0.8, 0.036, 0, 1.4, 0, vid, { semArred: true }); R.caixa(0.03, 0.2, 0.05, 0.28, 1.0, -0.02, aco, { semArred: true }); });
    Q.cil(0.05, 0.07, 0.42, xm, YD + 0.21, zm + 0.1, aco, { seg: 10 }); Q.caixa(0.48, 0.1, 0.48, xm, YD + 0.46, zm + 0.1, K.plastico(0x1f2937), { r: 0.04 }); Q.caixa(0.46, 0.62, 0.1, xm, YD + 0.82, zm - 0.12, K.plastico(0x1f2937), { r: 0.04 });
    [-1, 1].forEach((k) => { Q.caixa(0.16, 0.3, 0.42, xm + k * 0.38, YD + 0.5, zm + 0.16, K.plastico(0x334155), { r: 0.03 }); Q.caixa(0.05, 0.36, 0.05, xm + k * 0.38, YD + 0.18, zm + 0.16, aco); Q.cil(0.012, 0.012, 0.16, xm + k * 0.38, YD + 0.72, zm + 0.26, K.metal(0x111827, 0.4), { seg: 8 }); Q.esfera(0.03, xm + k * 0.38, YD + 0.81, zm + 0.26, K.plastico(0x111111), { seg: 10 }); });
    Q.caixa(0.34, 0.22, 0.03, xm + 0.42, YD + 1.2, z1 - 0.12, K.led(0x22d3ee), { rx: 0.2 }); Q.caixa(0.04, 0.68, 0.04, xm + 0.42, YD + 0.77, z1 - 0.1, aco);   /* indicador de carga e alcance */
  }
  function grua(P, c, mid) {
    const { K, obj, T } = c, m = MOD[mid], g = G(m), cor = K.pintado(m.cor), lig = !!(obj && obj.ligado), s = g.s, conc = K.plastico(0x9ca3af, 0.95), aco = K.metal(0x52525b, 0.5), amarelo = K.pintado(0xfacc15), H = m.Hm + 0.3;
    /* fundação com chumbadores */
    P.caixa(m.lado + 3, 0.3, m.lado + 3, 0, 0.15, 0, conc, { semArred: true });
    [[-s, -s], [s, -s], [s, s], [-s, s]].forEach(([x, z]) => { P.caixa(0.3, 0.06, 0.3, x, 0.32, z, aco); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => P.cil(0.018, 0.018, 0.07, x + a * 0.115, 0.375, z + b * 0.115, K.metal(0x9ca3af, 0.3), { seg: 6 })); });
    P.sub(0, 0.3, 0, {}, (Q) => { mastro(Q, K, m, cor); escada(Q, K, m); });
    if (m.auto) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { barra(P, [a * s, 0.75, b * s], [a * 3, 0.16, b * 3], 0.08, cor); P.caixa(0.6, 0.16, 0.6, a * 3, 0.08, b * 3, conc); });   /* patolas da automontante: saem dos montantes (passavam pelo meio do mastro, no caminho da escada) */
    /* topo do mastro (parado): quadro, metade fixa da coroa, chapa com o alçapão */
    [[-s, -s, s, -s], [s, -s, s, s], [s, s, -s, s], [-s, s, -s, -s]].forEach(([ax, az, bx, bz]) => P.caixa(ax === bx ? 0.14 : m.lado, 0.14, ax === bx ? m.lado - 0.14 : 0.14, (ax + bx) / 2, H - 0.07, (az + bz) / 2, cor, { semArred: true }));
    const anel = (R0, R1, h, y, mat, Q) => { const q = new T.Shape(); q.absarc(0, 0, R1, 0, Math.PI * 2); const v = new T.Path(); v.absarc(0, 0, R0, 0, Math.PI * 2, true); q.holes.push(v); Q.extrudar(q, h, 0, y, 0, mat, { rx: -Math.PI / 2, curva: 20 }); };
    anel(g.ri, g.ri + 0.18, 0.1, H + 0.05, K.metal(0x374151, 0.4), P);
    P.add(new T.CylinderGeometry(g.ri - 0.004, g.ri - 0.004, YD - 0.09, 28, 1, true), K.metal(0x475569, 0.45), 0, H + (YD - 0.09) / 2, 0);   /* gola que leva a chapa do alçapão */
    P.add((() => { const q = new T.CylinderGeometry(g.ri - 0.012, g.ri - 0.012, YD - 0.09, 28, 1, true); q.scale(-1, 1, 1); return q; })(), K.metal(0x475569, 0.45), 0, H + (YD - 0.09) / 2, 0);   /* face de dentro */
    { const q = new T.Shape(); q.absarc(0, 0, g.ri - 0.006, 0, Math.PI * 2); const v = new T.Path(); v.moveTo(-0.3, -g.vao[1]); v.lineTo(-0.3, -g.vao[0]); v.lineTo(0.3, -g.vao[0]); v.lineTo(0.3, -g.vao[1]); v.closePath(); q.holes.push(v); P.extrudar(q, 0.08, 0, H + YD - 0.04, 0, aco, { rx: -Math.PI / 2, curva: 20 }); }
    P.sub(0, H + YD + 0.006, g.vao[1] + 0.01, { parte: 'alcapao' }, (Q) => { Q.caixa(0.62, 0.018, 0.6, 0, 0.009, -0.3, K.pintado(0xf97316), { semArred: true }); Q.toro(0.05, 0.009, 0, 0.024, -0.5, K.metal(0x111827, 0.4), { rx: Math.PI / 2, seg: 10 }); [-0.2, 0.2].forEach((x) => Q.cil(0.012, 0.012, 0.1, x, 0.012, 0, K.metal(0x111827, 0.4), { rz: Math.PI / 2, seg: 6 })); });
    /* parte giratória (coroa, plataforma, cabine, lança, contralança) */
    const st = estadoGrua(obj || {}, m);
    P.sub(0, H, 0, { parte: 'giro', ry: st.giro * Math.PI / 180, gira: lig ? { eixo: 'y', vel: 0.05 } : null }, (Q) => {
      anel(g.ri + 0.012, g.ri + 0.18, 0.1, 0.16, K.metal(0x1f2937, 0.4), Q);
      { const q = new T.Shape(); q.moveTo(-g.gp, -g.gp); q.lineTo(g.gp, -g.gp); q.lineTo(g.gp, g.gp); q.lineTo(-g.gp, g.gp); q.closePath(); const v = new T.Path(); v.absarc(0, 0, g.ri + 0.012, 0, Math.PI * 2, true); q.holes.push(v); Q.extrudar(q, 0.1, 0, YD - 0.05, 0, aco, { rx: -Math.PI / 2, curva: 20 }); }   /* plataforma com a abertura da coroa */
      const gg = g.gp - 0.03; guarda(Q, K, [[-0.13, gg], [-gg, gg], [-gg, -gg], [gg, -gg], [gg, gg]], YD, amarelo);
      cabine(Q, K, T, g, amarelo);
      const zcl = Math.max(s, 0.8);   /* quadro giratório: colunas nos cantos e mãos-francesas por fora, o meio livre */
      [[-s, -s], [s, -s], [s, s], [-s, s]].forEach(([x, z]) => { barra(Q, [x, YD, z], [x, YL, z], 0.07, cor); barra(Q, [x, YL - 0.55, z], [x, YL, z - Math.sign(z) * 0.5], 0.035, cor); barra(Q, [x, YL - 0.55, z], [x - Math.sign(x) * 0.5, YL, z], 0.035, cor); });
      barra(Q, [s, YL, -zcl], [s, YL, zcl], 0.07, cor); barra(Q, [-s, YL, -zcl], [-s, YL, zcl], 0.07, cor); barra(Q, [-s, YL, -s], [s, YL, -s], 0.07, cor); barra(Q, [-s, YL, s], [s, YL, s], 0.07, cor);
      /* lança */
      Q.sub(s, YL, 0, { parte: 'lanca', rz: m.luff ? st.lan * Math.PI / 180 : 0 }, (R) => {
        trelica(R, K, m.L, m.auto ? 0.8 : 1.2, m.auto ? 0.8 : 1.3, cor, 2.5);
        R.caixa(0.6, 0.3, m.auto ? 0.9 : 1.3, m.L, 0.15, 0, cor);   /* ponta: [378ª] da largura dos banzos */
        if (m.luff) R.caixa(0.14, 0.14, 1.1, m.L * 0.95, -0.02, 0, K.metal(0x374151, 0.3), { semArred: true });   /* eixo da roldana da ponta */
      });
      /* carrinho (ou roldana da ponta), cabos, moitão, gancho e lingas da carga: posição dada por posar() */
      Q.sub(0, YL, 0, { parte: 'carrinho' }, (R) => {
        const meia = m.auto ? 0.4 : 0.6;
        if (!m.luff) { R.caixa(1.2, 0.16, 2 * meia + 0.1, 0, -0.2, 0, K.metal(0x374151, 0.45)); [-0.45, 0.45].forEach((x) => [-1, 1].forEach((k) => R.cil(0.07, 0.07, 0.05, x, -0.1, k * meia, K.metal(0x111827, 0.4), { rx: Math.PI / 2, seg: 12 }))); }   /* rodas sob os banzos da lança */
        else R.cil(0.2, 0.2, 0.34, 0, -0.1, 0, K.metal(0x374151, 0.4), { rx: Math.PI / 2, seg: 16 });
        R.sub(0, -0.2, 0, { parte: 'cabos' }, (U) => [-0.14, 0.14].forEach((z) => U.cil(0.012, 0.012, 1, 0, -0.5, z, K.metal(0x111111, 0.3), { seg: 5 })));   /* cabos de aço (1 m, esticados em y) */
        R.sub(0, -5, 0, { parte: 'moitao' }, (U) => {
          U.caixa(0.7, 0.6, 0.35, 0, 0.3, 0, amarelo); U.cil(0.05, 0.05, 0.2, 0, -0.08, 0, aco, { seg: 10 });
          U.toro(0.16, 0.035, 0, -0.32, 0, K.metal(0x52525b, 0.35), { arco: Math.PI * 1.5, rz: Math.PI * 0.75, seg: 14 });   /* gancho com a abertura para o lado */
          U.sub(0, -0.46, 0, { parte: 'lingas' }, (V) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => barra(V, [0, 0, 0], [a * 0.5, -1, b * 0.5], 0.004, K.metal(0x1f2937, 0.4)))).visible = false;
        });
      });
      if (m.luff) {   /* cavalete de basculamento em A e pendentes até a lança */
        [-0.7, 0.7].forEach((z) => { barra(Q, [-s, YL, z], [-s + 0.4, YL + 8, 0], 0.08, cor); barra(Q, [-s - 1.6, YL + 0.06, z * 0.8], [-s + 0.4, YL + 8, 0], 0.05, cor); }); Q.cil(0.18, 0.18, 0.3, -s + 0.4, YL + 8, 0, K.metal(0x374151, 0.4), { rx: Math.PI / 2, seg: 14 });
        Q.sub(0, 0, 0, { parte: 'pendente' }, (R) => [-0.1, 0.1].forEach((z) => R.cil(0.016, 0.016, 1, 0, 0.5, z, K.metal(0x374151, 0.3), { seg: 5 })));
      }
      /* contralança com passarela, guincho e contrapesos */
      Q.sub(-s, YL, 0, { ry: Math.PI }, (R) => {
        trelica(R, K, m.C, 1.6, 0.9, cor, 2);
        R.caixa(m.C * 0.45 - 0.8, 0.04, 1.5, (m.C * 0.45 - 0.8) / 2, 0.07, 0, aco, { semArred: true });   /* passarela até o guincho */
        [-1, 1].forEach((k) => { const a = k > 0 ? 1.0 : 0.05, b = m.C * 0.45 - 0.8; [0.7, 1.2].forEach((h) => barra(R, [a, 0.09 + h, k * 0.75], [b, 0.09 + h, k * 0.75], 0.021, amarelo)); for (let x = a; x <= b + 0.01; x += (b - a) / 3) R.cil(0.021, 0.021, 1.2, x, 0.69, k * 0.75, amarelo, { seg: 6 }); });
        R.caixa(1.4, 1.0, 1.2, m.C * 0.45, 0.55, 0, K.pintado(0x1f2937)); R.cil(0.35, 0.35, 0.36, m.C * 0.45, 0.6, 0.78, K.metal(0x6b7280, 0.35), { rx: Math.PI / 2, seg: 18 });   /* guincho e tambor */
        for (let i = 0; i < (m.auto ? 2 : 4); i++) R.caixa(0.45, 2.2, 2.0, m.C - 0.4 - i * 0.48, -0.9, 0, conc, { semArred: true });   /* contrapesos de concreto */
      });
      if (!m.auto) { const x = g.xEsc, a = K.metal(0x9ca3af, 0.35), h = YL + 0.09 - YD; [-0.2, 0.2].forEach((d) => Q.cil(0.02, 0.02, h + 0.95, x, YD + (h + 0.95) / 2, g.zEsc + d, a, { seg: 6 })); for (let y = 0.3; y <= h; y += 0.3) Q.cil(0.012, 0.012, 0.4, x, YD + y, g.zEsc, a, { rx: Math.PI / 2, seg: 6 }); [0.9, 1.9].forEach((y) => barra(Q, [x, YD + y, g.zEsc + 0.2], [-s, YD + y, -s], 0.014, a)); }   /* escada da plataforma para a passarela */
      if (m.cabeca) {   /* torre de cabeça (A) e tirantes */
        const hT = 7; [[-s, -s], [s, -s], [s, s], [-s, s]].forEach(([x, z]) => barra(Q, [x, YL, z], [x * 0.12, YL + hT, z * 0.12], 0.08, cor)); [0.33, 0.66].forEach((f) => { const q = s * (1 - 0.88 * f), y = YL + hT * f; [[-q, -q, q, -q], [q, -q, q, q], [q, q, -q, q], [-q, q, -q, -q]].forEach(([a, b, d, e]) => barra(Q, [a, y, b], [d, y, e], 0.035, cor)); });
        const topoL = (f) => 1.3 * (1 - 0.4 * f / 0.98), topoC = (f) => 0.9 * (1 - 0.4 * f / 0.98), cb = K.metal(0x374151, 0.3); Q.caixa(0.3, 0.3, 0.3, 0, YL + hT + 0.05, 0, cor);
        barra(Q, [0, YL + hT, 0], [s + m.L * 0.6, YL + topoL(0.6), 0], 0.03, cb); barra(Q, [0, YL + hT, 0], [s + m.L * 0.95, YL + topoL(0.95), 0], 0.03, cb); barra(Q, [0, YL + hT, 0], [-s - m.C * 0.95, YL + topoC(0.95), 0], 0.03, cb);
        Q.cil(0.14, 0.14, 0.3, 0, YL + hT + 0.35, 0, K.emissor(0xef4444, 1.2), { seg: 12 });   /* luz de balizamento */
      } else if (!m.auto) Q.cil(0.14, 0.14, 0.3, m.luff ? -s + 0.4 : s, YL + (m.luff ? 8.33 : 1.45), 0, K.emissor(0xef4444, 1.2), { seg: 12 });
    });
  }
  const estadoGrua = (o, m) => { const H = m.Hm + 0.3, L = m.L; return { giro: +o.grGiro || 0, car: o.grCarrinho == null ? 0.55 : +o.grCarrinho, gan: Math.max(1, Math.min(H + YL - 2, o.grGancho == null ? H * 0.5 : +o.grGancho)), lan: Math.max(15, Math.min(80, o.grLanca == null ? (m.luff || 0) : +o.grLanca)), H, L }; };
  /** distância do eixo do mastro ao gancho e altura da roldana, para o estado dado */
  const alcanceDe = (m, st) => (m.luff ? { r: m.lado / 2 + m.L * 0.95 * Math.cos(st.lan * Math.PI / 180), y: YL + m.L * 0.95 * Math.sin(st.lan * Math.PI / 180) - 0.02 } : { r: m.lado / 2 + Math.max(3, Math.min(m.L - 1.5, st.car * m.L)), y: YL });
  /** Põe carrinho, lança, cabos, gancho, lingas e pendente na pose do estado (mesma conta na montagem e no comando ao vivo). */
  function posar(p, m, st, carga) {
    const a = alcanceDe(m, st), queda = Math.max(0.6, st.H + a.y - st.gan); if (!p.carrinho) return;
    p.carrinho.position.set(a.r, a.y, 0); p.cabos.scale.y = Math.max(0.2, queda - 0.8); p.moitao.position.y = -queda;
    if (m.luff) {
      const an = st.lan * Math.PI / 180, s = m.lado / 2, ht = 1.3 * 0.62, xt = m.L * 0.93, bx = s + xt * Math.cos(an) - ht * Math.sin(an), by = YL + xt * Math.sin(an) + ht * Math.cos(an), ax = -s + 0.4, ay = YL + 8; p.lanca.rotation.z = an;
      p.pendente.position.set(ax, ay, 0); p.pendente.scale.y = Math.hypot(bx - ax, by - ay); p.pendente.rotation.z = Math.atan2(-(bx - ax), by - ay);
    }
    p.lingas.visible = !!carga; if (carga) { p.lingas.scale.set(carga.L * 0.97, carga.hs, carga.W * 0.95); p.lingas.rotation.y = carga.rot || 0; }
  }
  /** trilho de escalada (coordenadas locais do objeto): do pé do mastro à plataforma da coroa */
  /* [316ª] "Sobre a 'Grua de torre', não está sendo possível subir a escada dela": o trilho exigia ficar a menos de 60 cm do eixo da escada,
     que está DENTRO do mastro (treliça de 1,6 m) — andando até o mastro, a pessoa para na face dele (a ~70 cm) e nunca chegava perto o bastante.
     Agora basta estar encostado no mastro (qualquer lado, alcance = meio lado + 75 cm) e apertar W: a pessoa entra pela abertura da base e sobe. */
  const trilhos = (o, m) => {
    const g = G(m), L = [{ alcance: g.s + 0.55 - g.zc, a: [0, 0.3, g.zc], b: [0, deck(m), g.zc], saida: [g.s + 0.34, deck(m), 0], rotulo: 'Escada interna do mastro da grua (' + m.Hm + ' m)' }];
    if (!m.auto) {   /* escada curta da plataforma até a passarela da contralança: gira com a grua */
      const gira = (x, y, z) => { const p = partesDe(o.id), t = p && p.giro ? p.giro.rotation.y : (+o.grGiro || 0) * Math.PI / 180, c = Math.cos(t), q = Math.sin(t); return [x * c + z * q, y, -x * q + z * c]; }, H = m.Hm + 0.3, x = g.xEsc - 0.3;
      L.push({ get a() { return gira(x, H + YD, g.zEsc); }, get b() { return gira(x, H + YL + 0.09, g.zEsc); }, get saida() { return gira(-g.s - 0.75, H + YL + 0.09, 0); }, rotulo: 'Escada da passarela da contralança' });
    }
    return L;
  };
  const _pt = new Map();
  /** partes móveis da grua montada (guardadas por grupo: a árvore só é percorrida uma vez) */
  function partesDe(id) { const e = window.ODEscadasMetal && ODEscadasMetal.ENT.get(id); if (!e || !e.g) return null; const r = _pt.get(id); if (r && r.g === e.g) return r.p; const p = {}; e.g.traverse((x) => { const k = x.userData && x.userData.parte; if (k && !p[k]) p[k] = x; }); _pt.set(id, { g: e.g, p }); return p; }

  const modelos = {};
  Object.keys(MOD).forEach((k) => {
    const m = MOD[k];
    modelos[k] = { rotulo: m.rotulo, info: 'Encoste no mastro e use W/S na escada interna; o alçapão abre sozinho. O comando 🕹️ mexe a grua e pega e solta contêineres de carga.', w: m.L + m.C + m.lado, d: m.lado + 3, h: m.Hm + 0.3 + YL + (m.cabeca ? 7.6 : m.luff ? Math.max(8.6, m.L * Math.sin(m.luff * Math.PI / 180) + 1.5) : 1.9),   /* [367ª] lança a 2,4 m acima da coroa */
      build: (P, c) => grua(P, c, k),
      depois: (g, c) => { try { const p = {}; g.traverse((x) => { const q = x.userData && x.userData.parte; if (q && !p[q]) p[q] = x; }); posar(p, m, estadoGrua(c.obj, m), cargaDe(c.obj)); if (c.wf || c.engine._estudio3d || !window.ODEscadasMetal) return; ODEscadasMetal.ENT.set(c.obj.id, { obj: c.obj, g, eng: c.engine, trilhos: trilhos(c.obj, m) }); } catch (e) { /* ignora */ } } };
  });
  CC.reg('grua-torre', { rotulo: 'Grua de torre (martelo, flat-top, lança basculante, automontante) — escada interna escalável', icone: '🏗️', cat: 'cidade', modelos,
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">🏗️ Grua</div>'
      + '<label class="map-panel-field"><span>Giro da lança (°)</span><input type="number" id="gr-giro" min="-360" max="360" step="5" value="' + (+obj.grGiro || 0) + '"></label>'
      + '<label class="map-panel-field"><span>Carrinho na lança (%)</span><input type="number" id="gr-car" min="5" max="100" step="5" value="' + Math.round((obj.grCarrinho == null ? 0.55 : +obj.grCarrinho) * 100) + '"></label>'
      + '<label class="map-panel-field"><span>Altura do gancho (m)</span><input type="number" id="gr-gancho" min="1" max="60" step="0.5" value="' + (obj.grGancho == null ? '' : +obj.grGancho) + '" placeholder="metade"></label>'
      + (MOD[OD.modeloDe(obj)] && MOD[OD.modeloDe(obj)].luff ? '<label class="map-panel-field"><span>Ângulo da lança (°)</span><input type="number" id="gr-lan" min="15" max="80" step="1" value="' + (obj.grLanca == null ? 50 : +obj.grLanca) + '"></label>' : '')
      + '<div style="font-size:11px;opacity:.75">No 3D: E liga/desliga o giro lento; encostado no mastro, W/S sobe e desce a escada interna; perto da grua, o comando 🕹️ gira, move o gancho e pega e solta contêineres de carga.</div></div>',
    wireExtra: (panel, obj, ctx, salvar) => {
      const n = (id, f) => { const e = panel.querySelector(id); if (e) e.addEventListener('change', () => f(e.value)); };
      n('#gr-giro', (v) => salvar({ grGiro: +v || 0 })); n('#gr-car', (v) => salvar({ grCarrinho: Math.max(0.05, Math.min(1, (+v || 55) / 100)) })); n('#gr-lan', (v) => salvar({ grLanca: Math.max(15, Math.min(80, +v || 50)) })); n('#gr-gancho', (v) => salvar({ grGancho: v === '' ? undefined : Math.max(1, +v) }));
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
        (map ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'grua-torre') : (map.objects || [])) : []).forEach((o) => {   /* [379ª] só as gruas (era o mapa inteiro a cada consulta do chão) */
          if (!o || o.tipo !== 'grua-torre') return;
          const m = MOD[OD.modeloDe(o)] || MOD.martelo, a = o.angulo || 0, c = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = z - o.y, dz = dy, lx = dx * c - dy * sn, lz = dx * sn + dy * c, base = (o.piso || 0) * H + (o.elevacao || 0);
          if (dx * dx + dz * dz > 400) return; const usa = (h) => { const y = base + h; if ((lim == null || y <= lim + 0.01) && y > r) r = y; };
          if (Math.max(Math.abs(lx), Math.abs(lz)) <= m.lado / 2 + 1.5) usa(0.3);
          /* [380ª] plataforma, cabine e passarela da contralança giram com a grua: o ponto vai para o referencial girado */
          const p = partesDe(o.id), t = p && p.giro ? p.giro.rotation.y : (+o.grGiro || 0) * Math.PI / 180, gx = lx * Math.cos(t) - lz * Math.sin(t), gz = lx * Math.sin(t) + lz * Math.cos(t), gp = m.lado / 2 + 0.6;
          if ((Math.abs(gx) <= gp && Math.abs(gz) <= gp) || (gx > -0.1 && gx < 1.3 && gz > 0 && gz < gp + 1.6)) usa(deck(m));
          if (!m.auto && gx < -m.lado / 2 + 0.1 && gx > -m.lado / 2 - m.C * 0.45 + 0.8 && Math.abs(gz) < 0.75) usa(m.Hm + 0.3 + YL + 0.09);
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
  const TECLAS = { KeyU: 'giroE', KeyO: 'giroD', KeyI: 'carF', KeyK: 'carT', KeyY: 'ganS', KeyN: 'ganD', KeyJ: 'rotE', KeyL: 'rotD' };
  const TIPO_CARGA = 'conteiner-carga', T2 = Math.PI * 2, norm = (a) => ((a % T2) + T2) % T2, difAng = (a) => { a = norm(a); return a > Math.PI ? a - T2 : a; };
  const mapa3 = () => window.View3D && View3D._map, doTipo = (t) => { const m = mapa3(); return !m ? [] : window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, t) : (m.objects || []).filter((o) => o.tipo === t); };
  const objDe = (id) => doTipo(TIPO_CARGA).find((o) => o.id === id) || null, ry = (o) => (window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0));
  const chaoDe = (o) => ((o.piso || 0) * ((mapa3() || {}).alturaPiso || 2.8)) + (+o.elevacao || 0);
  const med = (o) => { const md = ((OD.REG[TIPO_CARGA] || {}).modelos || {})[OD.modeloDe(o)] || { w: 6.06, d: 2.44, h: 2.59 }; return { L: +o.largura || md.w, W: +o.profundidade || md.d, H: +o.altura || md.h }; };
  /** dados da carga presa ao gancho: comprimento, largura, altura e altura das lingas */
  function cargaDe(g) { const c = g && g.grCarga && objDe(g.grCarga); if (!c) return null; const d = med(c); return { o: c, L: d.L, W: d.W, H: d.H, hs: Math.max(1.8, d.L * 0.36), rot: 0 }; }
  /** retângulos girados se sobrepõem? (apoio de um contêiner sobre outro) */
  function cruza(a, da, b, db) {
    const eixos = [ry(a), ry(a) + Math.PI / 2, ry(b), ry(b) + Math.PI / 2], dx = b.x - a.x, dz = b.y - a.y, raio = (o, d, t) => { const r = ry(o); return Math.abs(Math.cos(r) * Math.cos(t) + Math.sin(r) * Math.sin(t)) * d.L / 2 + Math.abs(Math.sin(t - r)) * d.W / 2; };
    return eixos.every((t) => Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < raio(a, da, t) + raio(b, db, t) - 0.05);
  }
  /** Altura (mundo) em que o contêiner c encosta se descer onde está: chão, laje ou o topo de outro contêiner. */
  function apoioDe(c, fundo) {
    let y = 0; try { y = Mapping.alturaDoPiso(mapa3(), c.x, c.y, { limite: fundo + 0.05, ignorarTipos: [TIPO_CARGA, 'grua-torre'] }) || 0; } catch (e) { y = 0; }
    const dc = med(c); doTipo(TIPO_CARGA).forEach((o) => { if (o === c) return; const d = med(o), t = chaoDe(o) + d.H; if (t <= fundo + 0.05 && t > y && cruza(c, dc, o, d)) y = t; }); return y;
  }
  /** Leva o desenho e os dados do contêiner para (x, y, z) com o ângulo rot (rad, em planta). */
  function moverCarga(eng, c, x, y, z, rot) {
    const nos = window.Desempenho ? Desempenho.nos(eng, c) : [], dy = y - chaoDe(c), dx = x - c.x, dz = z - c.y, r0 = ry(c); c.angulo = rot; const dr = ry(c) - r0;
    const ag = performance.now(), novo = !(moverCarga.t > ag - 400) || moverCarga.id !== c.id; if (novo) { moverCarga.t = ag; moverCarga.id = c.id; }
    if (novo) {   /* sai das malhas fundidas e entra na lista dos que andam: o corte por vista usava o lugar antigo, e o contêiner sumia ao mudar de bloco */
      try { if (window.CelulaUnica378) CelulaUnica378.soltarObjeto(eng, c.id); } catch (e) { /* ignora */ }
      try { if (window.Assador && Assador.marcarSujo) Assador.marcarSujo(c); } catch (e) { /* ignora */ }   /* a silhueta de longe da célula só some quando a célula é refeita */
      nos.forEach((n) => { if (window.Assador && Assador.soltarNo354) try { Assador.soltarNo354(eng, n, null); } catch (e) { /* ignora */ } n.traverse((q) => { q.userData.semAssar = true; }); });
      const B = eng._corteBlocos; if (B && B.moveis) { const L = (eng._cullMeshes || []).filter((q) => q.mesh && q.mesh.userData.pick && q.mesh.userData.pick.ref && q.mesh.userData.pick.ref.id === c.id), S = new Set(L); B.blocos.forEach((b) => { ['itens', 'grandes', 'pequenos'].forEach((k) => { if (b[k] && b[k].some((q) => S.has(q))) b[k] = b[k].filter((q) => !S.has(q)); }); }); L.forEach((q) => { if (B.moveis.indexOf(q) < 0) B.moveis.push(q); }); }
    }
    const picks = new Set(); nos.forEach((n) => { n.position.x += dx; n.position.y += dy; n.position.z += dz; n.rotation.y += dr; n.traverse((q) => { const pk = q.userData.pick; if (pk && pk.pos) picks.add(pk.pos); if (pk && pk.center) picks.add(pk.center); }); }); picks.forEach((q) => { q.x += dx; q.y += dy; q.z += dz; });
    (eng._cullMeshes || []).forEach((q) => { const pk = q.mesh && q.mesh.userData.pick; if (pk && pk.ref && pk.ref.id === c.id) { q.x += dx; q.z += dz; } });
    c.x = x; c.y = z; c.elevacao = y - (c.piso || 0) * ((mapa3() || {}).alturaPiso || 2.8); c.semY0 = true;
  }
  function gravarGrua(id, st) {
    const patch = (o) => { o.grGiro = Math.round(st.giro * 10) / 10; o.grCarrinho = Math.round(st.car * 1000) / 1000; o.grGancho = Math.round(st.gan * 100) / 100; if (MOD[OD.modeloDe(o)] && MOD[OD.modeloDe(o)].luff) o.grLanca = Math.round(st.lan * 10) / 10; if (st.carga) o.grCarga = st.carga; else delete o.grCarga; if (st.parou) o.ligado = false; };
    try {
      if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(id, patch); const c = st.carga || st.solto, v = c && objDe(c); if (v) { const k = { x: v.x, y: v.y, angulo: v.angulo, elevacao: v.elevacao, semY0: true }; InfraTipos.paraTodos(c, (o) => Object.assign(o, k)); } InfraTipos.salvar && InfraTipos.salvar(); }
      else { const e = window.ODEscadasMetal && ODEscadasMetal.ENT.get(id); if (e) patch(e.obj); }
    } catch (er) { /* ignora */ }
  }
  function painel() {
    if (CMD.el) return CMD.el; const d = document.createElement('div'); d.className = 'grua367'; d.style.cssText = 'position:fixed;right:14px;bottom:120px;z-index:9000;background:rgba(15,23,42,.92);color:#f8fafc;border:1px solid #f59e0b;border-radius:10px;padding:8px 10px;font:12px system-ui;box-shadow:0 6px 20px rgba(0,0,0,.4);user-select:none;display:none;width:232px;max-width:calc(100vw - 28px);box-sizing:border-box';
    const bt = (k, t, tit, larg) => '<button data-g="' + k + '" title="' + tit + '" style="' + (larg ? 'width:100%' : 'min-width:58px') + ';min-height:30px;padding:4px 6px;margin:2px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer;touch-action:none">' + t + '</button>', lin = (id, nome, a, b) => '<div data-g="' + id + '" style="display:flex;align-items:center;justify-content:space-between"><span>' + nome + '</span><span>' + a + b + '</span></div>';
    d.innerHTML = '<div style="font-weight:700;margin-bottom:4px">🕹️ Comando da grua <span data-g="nome" style="opacity:.7;font-weight:400"></span></div>'
      + lin('linGiro', 'Giro', bt('giroE', '⟲ U', 'Girar a lança para a esquerda (segure; tecla U)'), bt('giroD', '⟳ O', 'Girar a lança para a direita (segure; tecla O)'))
      + lin('linCar', '<span data-g="nomeCar">Carrinho</span>', bt('carF', '→ I', 'Levar o gancho para longe do mastro (segure; tecla I)'), bt('carT', '← K', 'Trazer o gancho para perto do mastro (segure; tecla K)'))
      + lin('linGan', 'Gancho', bt('ganS', '▲ Y', 'Subir o gancho (segure; tecla Y)'), bt('ganD', '▼ N', 'Descer o gancho (segure; tecla N)'))
      + lin('linRot', 'Virar a carga', bt('rotE', '⟲ J', 'Virar o contêiner no gancho (segure; tecla J)'), bt('rotD', '⟳ L', 'Virar o contêiner no gancho (segure; tecla L)'))
      + '<div>' + bt('pega', '📦 Pegar contêiner (P)', 'Leva o gancho até o contêiner mais perto dele e engata; com carga, desce até apoiar e solta (tecla P)', true) + '</div><div data-g="info" style="opacity:.85;margin-top:4px;font-variant-numeric:tabular-nums;line-height:1.35"></div>';
    const solta = () => { CMD.botoes = {}; };
    d.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('[data-g]'); if (!b || b.tagName !== 'BUTTON') return; ev.preventDefault(); ev.stopPropagation(); if (b.dataset.g === 'pega') CMD.pedir = true; else CMD.botoes[b.dataset.g] = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => d.addEventListener(t, solta)); window.addEventListener('pointerup', solta);
    document.body.appendChild(d); CMD.el = d; return d;
  }
  const digita = (t) => t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  document.addEventListener('keydown', (ev) => { if (!CMD.id || ev.ctrlKey || ev.altKey || ev.metaKey || digita(ev.target)) return; if (ev.code === 'KeyP') { if (!ev.repeat) CMD.pedir = true; } else if (TECLAS[ev.code]) CMD.teclas[TECLAS[ev.code]] = true; else return; ev.preventDefault(); ev.stopImmediatePropagation(); }, true);
  document.addEventListener('keyup', (ev) => { if (TECLAS[ev.code]) CMD.teclas[TECLAS[ev.code]] = false; }, true);
  window.addEventListener('blur', () => { CMD.teclas = {}; CMD.botoes = {}; });
  function perto(view) {
    const cam = view && view._camera, ENT = window.ODEscadasMetal && ODEscadasMetal.ENT; if (!cam || !ENT || view._carroControlado) return null;
    let melhor = null, dm = 1e9; const eye = view.EYE_HEIGHT || 1.65;
    ENT.forEach((e, id) => { if (!e || !e.obj || e.obj.tipo !== 'grua-torre' || !e.g || !e.g.parent) return; const m = MOD[OD.modeloDe(e.obj)] || MOD.martelo, gx = e.g.position.x - cam.x, gz = e.g.position.z - cam.z; if (gx * gx + gz * gz > 70 * 70) return;
      const V = perto._v || (perto._v = new e.eng.THREE.Vector3()); e.g.updateWorldMatrix(true, false); const l = e.g.worldToLocal(V.set(cam.x, cam.y - eye, cam.z)), dh = Math.hypot(l.x, l.z);
      /* em comando, o controle remoto alcança 60 m (dá para acompanhar a carga); para começar, 12 m do mastro */
      const ok = (dh < (CMD.id === id ? 60 : 12) && l.y < 4) || (Math.abs(l.y - deck(m)) < 3 && dh < m.lado / 2 + 7); if (ok && dh < dm) { dm = dh; melhor = { e, id, m, l: { x: l.x, y: l.y, z: l.z }, dh }; } });
    return melhor;
  }
  /** Tampa do alçapão: abre para quem está subindo perto do topo ou chega ao lado dela em cima; fecha depois. */
  function alcapao(e, m, l, dt) {
    const p = partesDe(e.obj.id), t = p && p.alcapao; if (!t) return; const g = G(m), dh = Math.hypot(l.x, l.z - g.zc), sub = window.ODEscadasMetal.estado().escalando;
    const abre = (l.y > deck(m) - 3.2 && l.y < deck(m) - 0.05 && dh < 1.2) || (Math.abs(l.y - deck(m)) < 0.4 && dh < 1.5) || (sub && l.y > deck(m) - 3.2 && dh < 1.2), alvo = abre ? 1.75 : 0, a = t.rotation.x; if (a !== alvo) t.rotation.x = a + Math.max(-2.6 * dt, Math.min(2.6 * dt, alvo - a));
  }
  /** Ponto do gancho no mundo e a conta inversa (ponto do mundo → giro, carrinho ou lança). */
  function ganchoMundo(e, m, st) { const a = alcanceDe(m, st), t = st.giro * Math.PI / 180, v = e.g.localToWorld(new e.eng.THREE.Vector3(a.r * Math.cos(t), 0, -a.r * Math.sin(t))); return { x: v.x, z: v.z, y: e.g.position.y + st.gan - 0.46 }; }
  function paraEstado(e, m, x, z) {
    const l = e.g.worldToLocal(new e.eng.THREE.Vector3(x, e.g.position.y, z)), r = Math.hypot(l.x, l.z), s = m.lado / 2, o = { giro: norm(Math.atan2(-l.z, l.x)) * 180 / Math.PI };
    if (m.luff) { const k = (r - s) / (m.L * 0.95); if (k > Math.cos(15 * Math.PI / 180) || k < Math.cos(80 * Math.PI / 180)) return null; o.lan = Math.acos(k) * 180 / Math.PI; } else { const xc = r - s; if (xc < 3 || xc > m.L - 1.5) return null; o.car = xc / m.L; } return o;
  }
  /** Um passo do estado na direção de um alvo; devolve true quando chegou. */
  function rumo(st, al, m, dt) {
    let ok = true; const anda = (k, v, dif) => { const d = dif == null ? al[k] - st[k] : dif; if (Math.abs(d) <= v * dt) st[k] = k === 'giro' ? al[k] : al[k]; else { st[k] += Math.sign(d) * v * dt; ok = false; } };
    if (al.giro != null) { anda('giro', 16, difAng((al.giro - st.giro) * Math.PI / 180) * 180 / Math.PI); st.giro = (st.giro % 360 + 360) % 360; } if (al.car != null) anda('car', 5 / m.L); if (al.lan != null) anda('lan', 6); if (al.gan != null) anda('gan', 4.5); return ok;
  }
  /** Botão 📦: sem carga, busca o contêiner mais perto do gancho; com carga, desce até apoiar e solta. */
  function pedirCarga(p, st) {
    const { e, m } = p, cg = cargaDe(e.obj), alto = Math.min(st.H + (m.luff ? alcanceDe(m, st).y : YL) - 2, Math.max(st.gan, 14));
    if (cg) { const fundo = chaoDe(cg.o), ap = apoioDe(cg.o, fundo); CMD.fila = [{ gan: st.gan - (fundo - ap) }, { fn: () => { st.carga = null; st.solto = cg.o.id; delete e.obj.grCarga; moverCarga.t = 0; CMD.msg = '✅ Contêiner solto.'; CMD.gravarJa = true; } }, { gan: Math.min(alto, st.gan - (fundo - ap) + 3) }]; CMD.msg = '⬇ Descendo a carga…'; return; }
    const h = ganchoMundo(e, m, st); let r = null, dm = 1e9; doTipo(TIPO_CARGA).forEach((o) => { if (!paraEstado(e, m, o.x, o.y)) return; const mt = med(o), topo = chaoDe(o) + mt.H; if (doTipo(TIPO_CARGA).some((q) => q !== o && Math.abs(chaoDe(q) - topo) < 0.3 && cruza(o, mt, q, med(q)))) return; const d = Math.hypot(o.x - h.x, o.y - h.z); if (d < dm) { dm = d; r = o; } });
    if (!r) { CMD.msg = 'Nenhum contêiner de carga livre no alcance da lança. Ponha um pelo catálogo (Contêiner de carga).'; return; }
    const al = paraEstado(e, m, r.x, r.y), d = med(r), hs = Math.max(1.8, d.L * 0.36), topo = chaoDe(r) + d.H - e.g.position.y;
    CMD.fila = [{ gan: Math.max(st.gan, Math.min(alto, topo + hs + 4)) }, al, { gan: topo + hs + 0.46 }, { fn: () => { st.carga = r.id; st.solto = null; e.obj.grCarga = r.id; st.rotC = r.angulo || 0; CMD.msg = '📦 Contêiner engatado.'; CMD.gravarJa = true; } }, { gan: Math.min(alto, topo + hs + 2.5) }]; CMD.msg = '🎯 Buscando o contêiner a ' + dm.toFixed(0) + ' m do gancho…';
  }
  function largar() { if (CMD.id && CMD.sujo) { gravarGrua(CMD.id, CMD.st); CMD.sujo = 0; } if (CMD.st && CMD.st.solto && window.InfraTipos && InfraTipos.refazer) { try { InfraTipos.refazer(CMD.st.solto); } catch (e) { /* ignora */ } CMD.st.solto = null; } CMD.id = null; CMD.fila = null; CMD.msg = ''; }
  function quadroCmd(dt, view) {
    const p = perto(view), d = CMD.el; if (!p) { if (d) d.style.display = 'none'; if (CMD.id) largar(); return; }
    alcapao(p.e, p.m, p.l, Math.min(0.1, dt || 0.016));
    const el = painel(), q = (k) => el.querySelector('[data-g="' + k + '"]');
    if (CMD.id !== p.id || CMD.g !== p.e.g) { if (CMD.id && CMD.id !== p.id) largar(); if (CMD.id !== p.id) { CMD.st = estadoGrua(p.e.obj, p.m); CMD.st.carga = cargaDe(p.e.obj) ? p.e.obj.grCarga : null; const c = cargaDe(p.e.obj); if (c) CMD.st.rotC = c.o.angulo || 0; } CMD.id = p.id; CMD.g = p.e.g; q('nome').textContent = (p.m.rotulo.split('—')[0] || '').replace(/^Grua de torre\s*/, '').trim(); q('nomeCar').textContent = p.m.luff ? 'Lança' : 'Carrinho'; }
    el.style.display = 'block'; const st = CMD.st, m = p.m, k = Object.assign({}, CMD.teclas); Object.keys(CMD.botoes).forEach((x) => { if (CMD.botoes[x]) k[x] = true; });
    const dtt = Math.min(0.1, dt || 0.016), pt = partesDe(p.id); let mexeu = false; if (!pt || !pt.giro) return;
    const quer = CMD.pedir || Object.keys(k).some((x) => k[x]);
    if (p.e.obj.ligado && !quer && !CMD.fila) st.giro = norm(pt.giro.rotation.y) * 180 / Math.PI;   /* giro automático: o comando acompanha */
    if (quer && p.e.obj.ligado) { p.e.obj.ligado = false; st.parou = true; const gi = p.e.eng._odGiro; if (gi && gi.delete) gi.delete(pt.giro); }   /* quem opera assume o giro */
    if (CMD.pedir) { CMD.pedir = false; if (CMD.fila) { CMD.fila = null; CMD.msg = 'Movimento automático cancelado.'; } else pedirCarga(p, st); }
    CMD.seg = Object.keys(k).some((x) => k[x]) ? (CMD.seg || 0) + dtt : 0; const v = CMD.seg > 1.5 ? 2 : 1;   /* segurando mais de 1,5 s, a marcha rápida */
    if (CMD.seg && CMD.fila) { CMD.fila = null; CMD.msg = 'Comando manual.'; }
    if (CMD.fila) { const f = CMD.fila[0]; if (!f) CMD.fila = null; else if (f.fn) { f.fn(); CMD.fila.shift(); } else if (rumo(st, f, m, dtt)) CMD.fila.shift(); mexeu = true; }
    const cg = st.carga ? cargaDe(p.e.obj) : null; if (st.carga && !cg) { st.carga = null; delete p.e.obj.grCarga; mexeu = true; }
    if (k.giroE || k.giroD) { st.giro = ((st.giro + (k.giroE ? 1 : -1) * 8 * v * dtt) % 360 + 360) % 360; mexeu = true; }
    if (k.carF || k.carT) { if (m.luff) st.lan = Math.max(15, Math.min(80, st.lan + (k.carF ? -1 : 1) * 3 * v * dtt)); else st.car = Math.max(3 / m.L, Math.min(1 - 1.5 / m.L, st.car + (k.carF ? 1 : -1) * 2.5 * v * dtt / m.L)); mexeu = true; }
    if (k.ganS || k.ganD) { st.gan += (k.ganS ? 1 : -1) * 2 * v * dtt; mexeu = true; }
    if (cg && (k.rotE || k.rotD)) { st.rotC = (st.rotC || 0) + (k.rotE ? -1 : 1) * 0.35 * dtt; mexeu = true; }
    st.gan = Math.max(1, Math.min(st.H + alcanceDe(m, st).y - 2, st.gan));
    if (mexeu) {
      if (!p.e.obj.ligado) pt.giro.rotation.y = st.giro * Math.PI / 180;
      if (cg) {   /* a carga vai com o gancho e para no que estiver embaixo dela */
        let h = ganchoMundo(p.e, m, st); const y0 = chaoDe(cg.o), x0 = cg.o.x, z0 = cg.o.y; cg.o.x = h.x; cg.o.y = h.z; const ap = apoioDe(cg.o, y0); cg.o.x = x0; cg.o.y = z0; let y = h.y - cg.hs - cg.H; if (y < ap) { st.gan += ap - y; y = ap; }
        moverCarga(p.e.eng, cg.o, h.x, y, h.z, st.rotC || 0); cg.rot = ry(cg.o) - ry(p.e.obj) - pt.giro.rotation.y; CMD.apoiado = y - ap < 0.02;
      }
      posar(pt, m, st, cg); Object.assign(p.e.obj, { grGiro: st.giro, grCarrinho: st.car, grGancho: st.gan }); if (m.luff) p.e.obj.grLanca = st.lan; CMD.sujo = 1; CMD.tGravar = performance.now() + 700;
      if (CMD.gravarJa) { CMD.gravarJa = false; gravarGrua(p.id, st); st.parou = false; }
    } else if (CMD.sujo && performance.now() > CMD.tGravar) { gravarGrua(p.id, st); CMD.sujo = 0; st.parou = false; }
    const bp = q('pega'), tb = CMD.fila ? '✋ Parar (P)' : cg ? '📦 Baixar e soltar (P)' : '📦 Pegar contêiner (P)'; if (bp.textContent !== tb) bp.textContent = tb; const vr = cg ? 'flex' : 'none', lr = q('linRot'); if (lr.style.display !== vr) lr.style.display = vr;
    const info = q('info'), a = alcanceDe(m, st), txt = 'giro ' + st.giro.toFixed(0) + '°' + (m.luff ? ' · lança ' + st.lan.toFixed(0) + '°' : '') + ' · alcance ' + a.r.toFixed(1) + ' m · gancho ' + st.gan.toFixed(1) + ' m' + (cg ? ' · carga ' + (CMD.apoiado ? 'apoiada' : 'suspensa') : '') + (p.e.obj.ligado ? ' · giro automático ligado (E desliga)' : '') + (CMD.msg ? '\n' + CMD.msg : '');
    if (info._t !== txt) { info._t = txt; info.style.whiteSpace = 'pre-line'; info.textContent = txt; }
  }
  const quadroCmdSeguro = (dt, view) => { CMD.tq = performance.now(); try { quadroCmd(dt, view); } catch (e) { console.warn('[grua] comando:', e); } };
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroCmdSeguro);
  else document.addEventListener('DOMContentLoaded', () => { if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroCmdSeguro); });
  setInterval(() => { if (CMD.el && CMD.el.style.display !== 'none' && performance.now() - (CMD.tq || 0) > 600) { CMD.el.style.display = 'none'; if (CMD.id) largar(); } }, 500);   /* saiu do 3D: esconde o painel */

  window.GruaTorre = { MOD, trilhos, deck, YL, alcanceDe, partesDe, apoioDe, comando: { estado: () => CMD.st ? Object.assign({ id: CMD.id }, CMD.st) : null, _cmd: CMD, perto } };
})();
