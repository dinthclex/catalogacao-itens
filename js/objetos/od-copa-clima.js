/* =====================================================================================================================
 * [188ª] Objetos detalhados — COPA, SANITÁRIOS (antigos), ELETRODOMÉSTICOS e CLIMA.
 *   bebedouro · geladeira · cafeteira · micro-ondas (NOVO) · vaso-sanitario · mictorio · pia · ventilador · ar-condicionado ·
 *   chuveiro-eletrico · motor-trifasico
 * Medidas: assets/pesquisas/pesquisa-objetos-detalhados.md (split 12.000 BTU; frigobar; bebedouro de 25 L; ventiladores de
 * teto de 130 cm e de coluna de 40 cm; chuveiros e motores de catálogo). Frente = +z local; base em y = 0.
 * Os tipos "vaso-sanitario", "mictorio" e "pia" antigos passam a mostrar as peças detalhadas do banheiro (175ª) — sem mudar o
 * tipo do objeto (o mapa continua o mesmo) — e a pia ganha versões de cozinha e tanque.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet;
  const TAU = Math.PI * 2;

  // ─────────────────────────── BEBEDOUROS ───────────────────────────
  /* [374ª G] "Todos os bebedouros deve ser possível abrir e fechar a água e com um copo." — as teclas das torneiras viram partes móveis (E ou
     duplo clique), a água cai na bandeja ou no copo (que enche), e as ligações (galão/rede, dreno, tomada) seguem o estado de obj.beb374
     (js/objetos/bebedouros-374.js; peças comuns em js/objetos/objetos-369.js). Os bicos ficavam soltos abaixo das torneiras (1 a 2 cm de vão)
     e o bico do purificador ficava escondido dentro da caixa: agora encostam no corpo e saem para a frente. */
  function bebedouro(P, c, s) {
    const { K, W, H, D, cor, T } = c, corpo = s.inox ? K.metal(0xc3c8cd, 0.32) : K.plastico(cor || 0xf1f2f0, 0.45), cinza = K.plastico(0x2b2d31, 0.5);
    const O = window.Objetos369, B = window.Bebedouros374, st = B ? B.estado(c.obj) : { entrada: true, dreno: true, energia: true };
    const cfg = Object.assign({ copo: true, mangueiras: true, registroAlt: 0.55, ralo: 0.35 }, (c.obj && c.obj.beb369) || {}), comCopo = cfg.copo !== false, vivo = !!(O && B);
    if (s.parede) {   /* purificador de parede */
      P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: 0.03, tinta: true });
      P.caixa(W * 0.75, H * 0.28, 0.01, 0, H * 0.62, D / 2 + 0.003, cinza, { r: 0.01 });
      const yS = H * 0.36, yB = H * 0.06;   /* bico e topo da bandeja */
      P.caixa(0.03, 0.02, 0.045, 0, yS + 0.02, D / 2 + 0.0225, K.cromo()); P.cil(0.01, 0.01, 0.03, 0, yS, D / 2 + 0.04, K.cromo(), { seg: 12 });
      P.caixa(W * 0.6, 0.02, 0.12, 0, yB - 0.01, D / 2 + 0.03, cinza, { r: 0.008 });
      [[-0.04, 0xf8fafc, 'natural'], [0.04, 0x60a5fa, 'gelada']].forEach(([x, cl, ch], i) => {
        if (!vivo) { P.caixa(0.03, 0.01, 0.012, x, H * 0.62, D / 2 + 0.01, K.led(cl)); return; }
        O.bicaBeb(P, T, K, st, { x, y: H * 0.62, z: D / 2 + 0.011, chave: ch, curso: [0, 0, -0.003], desenho: (Q) => Q.caixa(0.03, 0.012, 0.006, 0, 0, 0, K.led(cl)),
          boca: { x: 0, y: yS - 0.015, z: D / 2 + 0.04 }, yFundo: yB + 0.001, poca: { cx: 0, cz: D / 2 + 0.04, rx: 0.05, rz: 0.04 },
          copo: comCopo && i === 0 ? { x: 0, y: yB, z: D / 2 + 0.04, chaves: ['natural', 'gelada'] } : null, noCopo: comCopo && i === 1 ? { y: yB } : null });
      });
      if (vivo && cfg.mangueiras !== false) O.mangueiras(P, K, { c: cfg, st, xDir: W / 2, xEsq: -W / 2, zTras: -D / 2, zParede: -D / 2 - 0.004, yr: H * 0.5, yCabo: H * 0.25, yTomada: H * 0.75, semDreno: true, pendurado: true });
      return;
    }
    const hc = s.garrafao ? H - 0.5 : H;
    P.caixa(W, hc - 0.02, D, 0, 0.02 + (hc - 0.02) / 2, 0, corpo, { r: 0.02, tinta: true });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.cil(0.015, 0.015, 0.02, sx * (W / 2 - 0.04), 0.01, sz * (D / 2 - 0.04), K.borracha(), { seg: 10 }));
    // nicho das torneiras, torneiras (azul = natural, vermelha/branca = gelada), bandeja de respingos com grade
    const yN = hc * 0.72, yT = yN + hc * 0.06, ySp = yN + hc * 0.02, yB = yN - hc * 0.13, yBt = yB + 0.0075;
    P.caixa(W * 0.78, hc * 0.18, 0.06, 0, yN, D / 2 - 0.028, cinza, { r: 0.01 });
    (s.torneiras || [0x1e88e5, 0xf8fafc]).forEach((cc, i, a) => {
      const x = (i - (a.length - 1) / 2) * 0.08, yb = ySp - 0.0125, yc = yT - 0.0175;   /* o bico vai da boca até encostar na torneira */
      P.caixa(0.03, 0.035, 0.05, x, yT, D / 2 + 0.024, K.plastico(cc, 0.35), { r: 0.008 }); P.cil(0.006, 0.006, yc - yb + 0.003, x, (yb + yc) / 2, D / 2 + 0.035, K.plastico(cc), { seg: 10 });
      if (vivo) O.bicaBeb(P, T, K, st, { x, y: yT - 0.003, z: D / 2 + 0.052, chave: 't' + (i + 1), curso: [0, 0, -0.005], rotulos: ['empurrar a tecla (abrir a água)', 'soltar a tecla (fechar a água)'],
        desenho: (Q) => Q.caixa(0.022, 0.02, 0.006, 0, 0, 0, K.plastico(0xf8fafc, 0.35), { r: 0.003 }),
        boca: { x, y: yb, z: D / 2 + 0.035 }, yFundo: yBt + 0.001, poca: { cx: x, cz: D / 2 + 0.035, rx: 0.03, rz: 0.03 }, copo: comCopo && i === 0 ? { x, y: yBt, z: D / 2 + 0.037 } : null });
    });
    P.caixa(W * 0.7, 0.015, 0.08, 0, yB, D / 2 + 0.04, cinza, { r: 0.006 });
    if (s.inox) { P.cil(0.02, 0.02, 0.03, W * 0.25, hc + 0.015, 0.0, K.cromo()); P.torno([[0.11, 0], [0.13, 0.04], [0.12, 0.045], [0, 0.02]], 0, hc, 0, corpo, { seg: 24 }); }   /* jato + cuba no topo */
    if (s.garrafao) {   /* garrafão de 20 L de cabeça para baixo (policarbonato azul translúcido); sem ele ("tirar o galão"), a base fica à mostra */
      if (st.entrada) {
        P.torno([[0.0, 0], [0.03, 0], [0.03, 0.06], [0.13, 0.13], [0.135, 0.42], [0.11, 0.48], [0.0, 0.49]], 0, hc + 0.0, 0, K.vidro(0x5fa8e0, 0.45), { seg: 28, solta: true });
        P.toro(0.1345, 0.004, 0, hc + 0.42, 0, K.vidro(0x5fa8e0, 0.5), { rx: Math.PI / 2 });
      }
      P.cil(0.135, 0.12, 0.03, 0, hc - 0.005, 0, corpo, { seg: 28 });
    }
    for (let i = 0; i < 10; i++) P.caixa(W * 0.6, 0.004, 0.003, 0, 0.08 + i * 0.03, -D / 2 - 0.0015, K.metal(0x333));   /* serpentina (atrás), encostada no corpo */
    if (vivo && cfg.mangueiras !== false) O.mangueiras(P, K, { c: cfg, st, xDir: W / 2, xEsq: -W / 2, zTras: -D / 2, semRede: !!s.garrafao, semDreno: !!s.garrafao, yDreno: 0.1, yCabo: 0.15 });
  }
  const depBeb = (g, c) => { if (window.Bebedouros374) Bebedouros374.depois(g, c && c.obj); };   /* [374ª G] água, copo e som */
  registrar('bebedouro', { padrao: 'garrafao', modelos: {
    garrafao: { rotulo: 'Bebedouro de garrafão 20 L (coluna, água gelada e natural) — 31 × 33 × 147 cm', info: 'Coluna de ~97 cm + garrafão de 20 L', w: 0.31, d: 0.33, h: 1.47, build: (P, c) => bebedouro(P, c, { garrafao: true }), depois: depBeb },
    industrial_inox: { rotulo: 'Bebedouro industrial de inox 25 L, 2 torneiras — 32 × 54 × 125 cm', info: '350 W, 7 níveis de temperatura, filtro externo', w: 0.32, d: 0.54, h: 1.25, build: (P, c) => bebedouro(P, c, { inox: true, torneiras: [0x1e88e5, 0xe53935] }), depois: depBeb },
    purificador: { rotulo: 'Purificador de água de parede — 27 × 32 × 42 cm', w: 0.27, d: 0.32, h: 0.42, y0: 1.1, build: (P, c) => bebedouro(P, c, { parede: true }), depois: depBeb },
  } });

  // ─────────────────────────── GELADEIRAS ───────────────────────────
  function geladeira(P, c, s) {
    const { K, W, H, D, cor, T } = c, corpo = s.inox ? K.metal(0xc8ccd0, 0.3) : K.plastico(cor || 0xf4f5f4, 0.3), pux = s.inox ? K.metal(0x9aa0a6, 0.25) : K.plastico(0xd9dcdf, 0.3), ped = 0.03;
    P.caixa(W, H - ped, D - 0.05, 0, ped + (H - ped) / 2, -0.025, corpo, { r: 0.01, tinta: !s.inox });
    P.caixa(W - 0.08, ped, 0.02, 0, ped / 2, D / 2 - 0.06, K.plastico(0x1d1e21));   /* grade de ventilação inferior */
    [[-1], [1]].forEach(([sx]) => P.cil(0.018, 0.018, ped, sx * (W / 2 - 0.05), ped / 2, D / 2 - 0.1, K.borracha(), { seg: 10 }));
    const portas = s.portas;   /* [{ x0, x1, y0, y1, puxador: 'esq'|'dir'|'baixo' }] em frações de W e H */
    portas.forEach((p) => {
      const x = (p.x0 + p.x1) / 2 * W - W / 2, w = (p.x1 - p.x0) * W - 0.006, y = ped + (p.y0 + p.y1) / 2 * (H - ped), h = (p.y1 - p.y0) * (H - ped) - 0.008;
      if (p.vidro) { P.caixa(w, h, 0.04, x, y, D / 2 - 0.02, K.plastico(0x1d1e21, 0.4)); P.caixa(w - 0.08, h - 0.1, 0.01, x, y, D / 2 + 0.002, K.vidro(0xcfe8f0, 0.25), { solta: true }); }
      else P.caixa(w, h, 0.05, x, y, D / 2 - 0.025, corpo, { r: 0.012, tinta: !s.inox });
      P.caixa(w - 0.01, 0.006, 0.006, x, y - h / 2 + 0.003, D / 2 - 0.05, K.borracha());   /* borracha de vedação aparente */
      const px = p.puxador === 'esq' ? x - w / 2 + 0.04 : x + w / 2 - 0.04;
      P.caixa(0.025, Math.min(0.35, h * 0.6), 0.035, px, y + (p.y1 > 0.9 ? -h * 0.15 : h * 0.15), D / 2 + 0.018, pux, { r: 0.008 });
      if (p.dispenser) { P.caixa(w * 0.45, 0.25, 0.03, x, y + h * 0.05, D / 2 + 0.004, K.plastico(0x2b2d31, 0.4), { r: 0.01 }); P.caixa(w * 0.3, 0.05, 0.01, x, y + h * 0.18, D / 2 + 0.02, K.tela(0x0a1520)); }
    });
    if (s.expositora) {   /* prateleiras com latas/garrafas iluminadas por LED */
      const nPr = 5; for (let i = 0; i < nPr; i++) { const y = ped + 0.12 + i * (H - 0.4) / nPr; P.caixa(W - 0.1, 0.008, D - 0.18, 0, y, -0.03, K.metal(0x8a8f96)); for (let k = 0; k < 6; k++) P.cil(0.03, 0.03, 0.12, -W / 2 + 0.1 + k * (W - 0.18) / 5, y + 0.065, 0.02, K.plastico([0xd32f2f, 0x388e3c, 0xfbc02d, 0x1976d2][(i + k) % 4], 0.3), { seg: 12 }); }
      P.caixa(W - 0.06, 0.02, 0.02, 0, H - 0.08, D / 2 - 0.06, K.emissor(0xffffff, 1.2)); P.caixa(W, 0.16, D - 0.05, 0, H - 0.08, -0.025, K.plastico(0xc62828, 0.4));
    }
  }
  registrar('geladeira', { padrao: 'duplex', modelos: {
    duplex: { rotulo: 'Geladeira frost free duplex 375 L — 62,1 × 75,5 × 176 cm', info: 'Freezer em cima (86 L)', w: 0.621, d: 0.755, h: 1.76, build: (P, c) => geladeira(P, c, { portas: [{ x0: 0, x1: 1, y0: 0.72, y1: 1, puxador: 'esq' }, { x0: 0, x1: 1, y0: 0, y1: 0.72, puxador: 'esq' }] }) },
    frigobar: { rotulo: 'Frigobar 120 L — 48 × 52 × 85 cm', w: 0.48, d: 0.52, h: 0.85, build: (P, c) => geladeira(P, c, { portas: [{ x0: 0, x1: 1, y0: 0, y1: 1, puxador: 'dir' }] }) },
    side_by_side: { rotulo: 'Side by side inox com dispenser — 91 × 73 × 178 cm', w: 0.91, d: 0.73, h: 1.78, build: (P, c) => geladeira(P, c, { inox: true, portas: [{ x0: 0, x1: 0.42, y0: 0, y1: 1, puxador: 'dir', dispenser: true }, { x0: 0.42, x1: 1, y0: 0, y1: 1, puxador: 'esq' }] }) },
    expositora: { rotulo: 'Geladeira expositora de bebidas, porta de vidro — 60 × 65 × 190 cm', w: 0.6, d: 0.65, h: 1.9, build: (P, c) => geladeira(P, c, { expositora: true, portas: [{ x0: 0, x1: 1, y0: 0, y1: 0.9, puxador: 'dir', vidro: true }] }) },
  } });

  // ─────────────────────────── CAFETEIRAS / MICRO-ONDAS ───────────────────────────
  function cafeteira(P, c, s) {
    const { K, W, H, D, cor, T } = c, corpo = K.plastico(cor || 0x1b1c1f, 0.4), vid = K.vidro(0xe8eef2, 0.35);
    if (s.tipo === 'eletrica') {
      P.caixa(W, H * 0.12, D, 0, H * 0.06, 0, corpo, { r: 0.02, tinta: true });                       /* base com chapa aquecedora */
      P.caixa(W, H - 0.02, D * 0.3, 0, H / 2, -D / 2 + D * 0.15, corpo, { r: 0.02, tinta: true });   /* coluna/reservatório */
      P.caixa(W, H * 0.22, D * 0.75, 0, H - H * 0.11, -D * 0.12, corpo, { r: 0.02, tinta: true });  /* tampa/porta-filtro */
      P.cil(W * 0.36, W * 0.36, 0.006, 0, H * 0.125, D * 0.12, K.metal(0x555)); P.torno([[0.05, 0], [0.075, 0.03], [0.08, 0.12], [0.06, 0.16], [0.05, 0.17]], 0, H * 0.13, D * 0.12, vid, { seg: 22, solta: true });
      P.torno([[0.0, 0], [0.074, 0.0], [0.074, 0.05], [0, 0.05]], 0, H * 0.135, D * 0.12, K.plastico(0x3b2414, 0.2), { seg: 22 });   /* café */
      P.caixa(0.02, 0.1, 0.03, 0.08, H * 0.24, D * 0.12 + 0.07, corpo, { r: 0.006 });
      P.caixa(0.03, 0.012, 0.004, W * 0.3, H * 0.06, D / 2 + 0.001, K.led(0xef4444));
      return;
    }
    if (s.tipo === 'espresso') {
      /* [378ª] "faces invisíveis, partes incoerentes": o corpo era um bloco maciço que escondia o porta-filtro, o vaporizador, o manômetro e a xícara.
         Agora tem base com bandeja, coluna atrás e o grupo saindo do cabeçote, com o vão da xícara de verdade. */
      const inox = K.metal(0xb9bec4, 0.3), zf = D * 0.36, esc = K.metal(0x2d2f33, 0.4);
      P.caixa(W, H * 0.16, D * 0.9, 0, H * 0.08, 0, inox, { r: 0.012 }); P.caixa(W, H * 0.9, D * 0.42, 0, H * 0.55, -D * 0.24, inox, { r: 0.012 }); P.caixa(W, H * 0.36, D * 0.79, 0, H * 0.82, -D * 0.035, inox, { r: 0.012 });
      P.caixa(W * 0.86, 0.006, D * 0.36, 0, H * 0.16 + 0.002, D * 0.22, K.metal(0x5b6066, 0.4)); for (let i = 0; i < 9; i++) P.caixa(0.006, 0.004, D * 0.33, (i - 4) * W * 0.095, H * 0.16 + 0.006, D * 0.22, K.cromo(), { semArred: true });   /* bandeja com grelha */
      P.cil(0.038, 0.038, 0.022, 0, H * 0.64 - 0.01, D * 0.18, esc, { seg: 22 }); P.cil(0.034, 0.028, 0.026, 0, H * 0.64 - 0.034, D * 0.18, K.cromo(), { seg: 22 }); P.caixa(0.022, 0.022, 0.13, 0, H * 0.64 - 0.034, D * 0.18 + 0.092, K.plastico(0x1b1c1f), { r: 0.008, rx: 0.1 });   /* grupo, porta-filtro e cabo */
      [-0.011, 0.011].forEach((x) => P.cil(0.005, 0.004, 0.016, x, H * 0.64 - 0.053, D * 0.18, K.cromo(), { seg: 8 }));   /* bico duplo */
      P.tubo([[W * 0.4, H * 0.66, D * 0.2], [W * 0.42, H * 0.5, D * 0.3], [W * 0.4, H * 0.3, D * 0.33]], 0.004, K.cromo(), { curvo: true }); P.esfera(0.009, W * 0.4, H * 0.645, D * 0.2, esc, { seg: 10, segV: 6 });   /* bico vaporizador */
      P.cilDeitado(0.022, 0.012, 'z', -W * 0.26, H * 0.84, zf + 0.004, K.cromo(), { seg: 20 }); P.cilDeitado(0.018, 0.002, 'z', -W * 0.26, H * 0.84, zf + 0.0112, K.plastico(0xf5f5f2, 0.3), { seg: 20 }); P.caixa(0.0016, 0.015, 0.001, -W * 0.26 + 0.004, H * 0.84 + 0.005, zf + 0.0126, K.plastico(0xc62828, 0.4), { rz: -0.7, semArred: true });   /* manômetro */
      [0, 1, 2].forEach((i) => P.cilDeitado(0.0095, 0.006, 'z', W * (0.02 + i * 0.13), H * 0.84, zf + 0.003, i ? K.plastico(0x1b1c1f, 0.4) : K.led(0xf59e0b), { seg: 14 }));   /* botões */
      P.add(new T.CylinderGeometry(0.033, 0.026, 0.055, 18, 1, true), K.papel(0xfbfbf8), 0, H * 0.16 + 0.036, D * 0.18, { solta: true }); P.cil(0.026, 0.026, 0.003, 0, H * 0.16 + 0.0095, D * 0.18, K.papel(0xfbfbf8), { seg: 18 }); P.cil(0.0305, 0.03, 0.003, 0, H * 0.16 + 0.05, D * 0.18, K.plastico(0x3b2414, 0.2), { seg: 18 });   /* xícara com café */
      return;
    }
    if (s.tipo === 'capsula') {
      /* [378ª] coluna atrás, cabeçote com o bico e bandeja embaixo: o corpo era um bloco inteiro e escondia o bico */ P.caixa(W, H, D * 0.6, 0, H / 2, -D * 0.2, corpo, { r: W * 0.25, tinta: true }); P.caixa(W, H * 0.4, D * 0.85, 0, H * 0.8, D * 0.065, corpo, { r: W * 0.2, tinta: true }); P.caixa(W * 0.86, 0.03, D * 0.44, 0, 0.015, D * 0.28, corpo, { r: 0.006, tinta: true }); P.caixa(W * 0.76, 0.004, D * 0.34, 0, 0.0315, D * 0.3, K.metal(0x8a8f96));
      P.caixa(W * 0.8, 0.04, D * 0.3, 0, H - 0.018, D * 0.1, K.metal(0xaeb3b9, 0.3), { r: 0.01 }); P.caixa(0.05, 0.03, 0.05, 0, H * 0.6 - 0.008, D * 0.32, corpo, { r: 0.008 }); P.cil(0.012, 0.01, 0.018, 0, H * 0.6 - 0.03, D * 0.32, K.cromo());
      return;
    }
    // garrafa térmica com bomba (airpot)
    P.torno([[0, 0], [W * 0.46, 0], [W * 0.48, 0.02], [W * 0.46, H * 0.78], [W * 0.38, H * 0.82], [0, H * 0.82]], 0, 0, 0, K.metal(0xc0c5ca, 0.3), { seg: 28 });
    P.torno([[0, 0], [W * 0.38, 0], [W * 0.4, 0.04], [W * 0.18, 0.1], [0, 0.11]], 0, H * 0.82, 0, corpo, { seg: 24, tinta: true });
    P.tubo([[0, H * 0.84, W * 0.36], [0, H * 0.95, W * 0.62], [0, H * 0.82, W * 0.62]], 0.008, corpo); P.tubo([[0, H * 0.7, -W * 0.44], [0, H * 0.95, -W * 0.5], [0, H * 0.95, -W * 0.2]], 0.009, corpo, { curvo: true });
  }
  registrar('cafeteira', { padrao: 'eletrica', modelos: {
    eletrica: { rotulo: 'Cafeteira elétrica (jarra de vidro, 30 xícaras) — 20 × 26 × 33 cm', w: 0.2, d: 0.26, h: 0.33, build: (P, c) => cafeteira(P, c, { tipo: 'eletrica' }) },
    espresso: { rotulo: 'Máquina de espresso com porta-filtro e vaporizador — 28 × 30 × 30 cm', w: 0.28, d: 0.3, h: 0.3, build: (P, c) => cafeteira(P, c, { tipo: 'espresso' }) },
    capsula: { rotulo: 'Cafeteira de cápsulas — 12 × 33 × 25 cm', w: 0.12, d: 0.33, h: 0.25, build: (P, c) => cafeteira(P, c, { tipo: 'capsula' }) },
    garrafa: { rotulo: 'Garrafa térmica de pressão (airpot) 1,9 L — 15 × 15 × 35 cm', w: 0.15, d: 0.15, h: 0.35, build: (P, c) => cafeteira(P, c, { tipo: 'garrafa' }) },
  } });
  function microondas(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = s.inox ? K.metal(0xc4c9ce, 0.3) : K.plastico(cor || 0xf2f2f0, 0.35), pain = W * 0.27;
    P.caixa(W, H - 0.01, D, 0, 0.01 + (H - 0.01) / 2, 0, corpo, { r: 0.01, tinta: !s.inox });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.cil(0.012, 0.012, 0.01, sx * (W / 2 - 0.04), 0.005, sz * (D / 2 - 0.04), K.borracha(), { seg: 10 }));
    P.caixa(W - pain - 0.01, H - 0.04, 0.02, -pain / 2, H / 2 + 0.005, D / 2 + 0.005, K.plastico(0x111214, 0.2), { r: 0.006 });   /* porta */
    P.caixa(W - pain - 0.12, H - 0.12, 0.002, -pain / 2 - 0.02, H / 2 + 0.005, D / 2 + 0.016, K.textura('furos_mo', (g, w, h) => { g.fillStyle = '#1e2023'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3d41'; for (let y = 2; y < h; y += 5) for (let x = 2; x < w; x += 5) g.fillRect(x, y, 2, 2); }, 128, 96, { roughness: 0.3 }));
    P.caixa(pain - 0.01, H - 0.04, 0.012, W / 2 - pain / 2, H / 2 + 0.005, D / 2 + 0.001, K.plastico(0x1c1d20, 0.35));
    P.caixa(pain * 0.7, 0.03, 0.004, W / 2 - pain / 2, H * 0.8, D / 2 + 0.008, K.textura('lcd_mo', (g, w, h) => { g.fillStyle = '#071a0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#3cff7a'; g.font = 'bold 30px monospace'; g.fillText('12:00', 8, 36); }, 128, 48, { emissive: 0x0a3015 }));
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) P.caixa(pain * 0.2, 0.016, 0.004, W / 2 - pain + pain * 0.22 + k * pain * 0.26, H * 0.66 - r * 0.03, D / 2 + 0.008, K.plastico(0xb9bec4));
    P.caixa(pain * 0.6, 0.03, 0.006, W / 2 - pain / 2, H * 0.2, D / 2 + 0.008, K.plastico(0x9aa0a6));   /* botão de abrir */
  }
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('micro-ondas', { rotulo: 'Micro-ondas', categoria: 'copa', especial: false, perfil: { w: 0.44, d: 0.33, h: 0.26, y0: 0, color: 0xf2f2f0 }, icone: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><rect x="5" y="8" width="10" height="8" rx="1"/><path d="M18 9v1M18 12v1M18 15v1"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('micro-ondas', 'copa');
  registrar('micro-ondas', { padrao: 'mo20', modelos: {
    mo20: { rotulo: 'Micro-ondas 20 L branco — 44 × 33 × 26 cm', w: 0.44, d: 0.33, h: 0.26, build: (P, c) => microondas(P, c, {}) },
    mo30: { rotulo: 'Micro-ondas 30 L inox — 52 × 40 × 31 cm', w: 0.52, d: 0.4, h: 0.31, build: (P, c) => microondas(P, c, { inox: true }) },
  } });

  // ─────────────────────────── SANITÁRIOS ANTIGOS → peças do banheiro (175ª) + cozinha/tanque ───────────────────────────
  function piaCozinha(P, c, s) {
    const { K, W, H, D, cor } = c, inox = K.metal(0xc7ccd1, 0.28), mov = K.madeira(cor || 0xece8e1, 'mdf');
    if (s.tanque) {   /* tanque de lavar roupa de louça/marmorite com coluna */
      const lc = K.plastico(0xeeeeea, 0.3);
      P.caixa(W, 0.25, D, 0, H - 0.125, 0, lc, { r: 0.02 }); P.caixa(W * 0.85, 0.2, D * 0.55, 0, H - 0.11, D * 0.12, K.plastico(0xd8d8d3, 0.35));
      for (let i = 0; i < 8; i++) P.caixa(W * 0.85, 0.006, 0.012, 0, H - 0.02, -D * 0.38 + i * 0.03, K.plastico(0xd8d8d3)); P.caixa(W * 0.2, H - 0.25, D * 0.25, 0, (H - 0.25) / 2, -D * 0.25, lc, { r: 0.03 });
      P.tubo([[0, H + 0.2, -D / 2 + 0.02], [0, H + 0.24, -D / 2 + 0.05], [0, H + 0.24, -D / 2 + 0.15], [0, H + 0.18, -D / 2 + 0.16]], 0.009, K.cromo());
      return;
    }
    const hb = H - 0.03;
    P.caixa(W, hb - 0.1, D - 0.03, 0, 0.1 + (hb - 0.1) / 2, -0.015, mov, { tinta: true });                         /* gabinete */
    P.caixa(W - 0.06, 0.1, D - 0.1, 0, 0.05, -0.04, K.plastico(0x2b2b2b));                                          /* rodapé */
    const portas = Math.max(2, Math.round(W / 0.4)); for (let i = 0; i < portas; i++) { const pw = (W - 0.01) / portas, x = -W / 2 + 0.005 + pw * (i + 0.5); P.caixa(pw - 0.006, hb - 0.12, 0.018, x, 0.1 + (hb - 0.1) / 2, D / 2 - 0.009, mov, { r: 0.002, tinta: true }); P.caixa(0.01, 0.12, 0.022, x + (i % 2 ? -1 : 1) * (pw / 2 - 0.04), hb - 0.12, D / 2 + 0.01, K.metal(0x2a2b2e, 0.4), { r: 0.003 }); }
    P.caixa(W, 0.03, D, 0, H - 0.015, 0, inox, { r: 0.004 });                                                        /* tampo de inox */
    const cw = Math.min(0.5, W * 0.4), cx = -W / 2 + 0.06 + cw / 2;
    P.caixa(cw, 0.002, D * 0.6, cx, H + 0.001, 0, K.metal(0x8e939a, 0.35)); P.cil(0.025, 0.025, 0.003, cx, H + 0.002, 0, K.metal(0x5c6167));   /* cuba (abertura) + válvula */
    for (let i = 0; i < 8; i++) P.caixa(W - cw - 0.16, 0.003, 0.012, cx + cw / 2 + 0.05 + (W - cw - 0.16) / 2, H + 0.0015, -D * 0.3 + i * D * 0.075, K.metal(0xb0b6bc, 0.3));   /* escorredor estampado */
    P.cil(0.02, 0.025, 0.04, cx, H + 0.02, -D / 2 + 0.06, K.cromo()); P.tubo([[cx, H + 0.03, -D / 2 + 0.06], [cx, H + 0.32, -D / 2 + 0.07], [cx, H + 0.34, -D / 2 + 0.2], [cx, H + 0.24, -D / 2 + 0.23]], 0.011, K.cromo(), { curvo: true });   /* torneira gourmet */
  }
  /* [224ª] tipo antigo 'vaso-sanitario' removido — só ficam as peças do banheiro (vaso_caixa_acoplada / vaso_valvula / vaso_caixa_elevada); mapas antigos são convertidos em Mapping.ensureNewFields */
  registrar('mictorio', { padrao: 'louca', modelos: {
    louca: { rotulo: 'Mictório individual de louça', info: 'Borda a ~60 cm do piso', w: 0.33, d: 0.32, h: 0.62, y0: 0.45, delegar: 'mictorio_louca', build: () => {} },
    coletivo: { rotulo: 'Mictório coletivo de inox (calha) 1,5 m', w: 1.5, d: 0.36, h: 0.42, y0: 0.47, delegar: 'mictorio_coletivo', build: () => {} },
  } });
  registrar('pia', { padrao: 'cozinha', modelos: {
    cozinha: { rotulo: 'Pia de cozinha: gabinete de 120 cm com tampo de inox, cuba e torneira gourmet', w: 1.2, d: 0.55, h: 0.9, build: (P, c) => piaCozinha(P, c, {}) },
    cozinha_160: { rotulo: 'Pia de cozinha 160 cm (4 portas)', w: 1.6, d: 0.55, h: 0.9, build: (P, c) => piaCozinha(P, c, {}) },
    lavatorio: { rotulo: 'Lavatório suspenso de louça (PCD) — peça do banheiro', w: 0.46, d: 0.42, h: 0.18, y0: 0.62, delegar: 'lavatorio_suspenso', build: () => {} },
    bancada: { rotulo: 'Bancada de granito com 2 cubas — peça do banheiro', w: 1.4, d: 0.55, h: 0.12, y0: 0.76, delegar: 'bancada_cubas', build: () => {} },
    tanque: { rotulo: 'Tanque de lavar roupa com coluna — 60 × 55 × 85 cm', w: 0.6, d: 0.55, h: 0.85, build: (P, c) => piaCozinha(P, c, { tanque: true }) },
  } });

  // ─────────────────────────── VENTILADORES ───────────────────────────
  function pas(Q, K, n, R, larg, cor, inc) { for (let i = 0; i < n; i++) { const a = i * TAU / n; Q.caixa(R, 0.006, larg, Math.cos(a) * R / 2, 0, -Math.sin(a) * R / 2, cor, { ry: a, rx: inc || 0.12, r: larg * 0.3 }); } }
  function ventilador(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = K.plastico(cor || s.cor || 0xf2f2f0, 0.4);
    if (s.teto) {
      P.cil(0.06, 0.06, 0.02, 0, H - 0.01, 0, corpo, { seg: 20 }); P.cil(0.012, 0.012, s.haste, 0, H - 0.02 - s.haste / 2, 0, K.metal(0xd9dcdf, 0.3));
      const ym = H - 0.02 - s.haste - 0.06; P.torno([[0.0, 0.08], [0.08, 0.08], [0.1, 0.05], [0.1, 0.02], [0.07, 0]], 0, ym - 0.02, 0, corpo, { seg: 24, tinta: true });
      P.sub(0, ym - 0.03, 0, { gira: { eixo: 'y', vel: 7 }, parte: 'pas' }, (Q) => { Q.cil(0.04, 0.04, 0.02, 0, 0, 0, corpo); pas(Q, K, s.nPas || 3, W / 2 - 0.02, 0.14, s.pasMadeira ? K.madeira(0x7a5230) : corpo, 0.1); });
      if (s.luz) { P.torno([[0.0, 0], [0.09, 0.0], [0.11, -0.06], [0.08, -0.12], [0, -0.13]], 0, ym - 0.05, 0, K.vidro(0xfffaf0, 0.55), { seg: 22, solta: true }); P.cil(0.014, 0.014, 0.05, 0, ym - 0.07, 0, K.plastico(0xf2f1ee), { seg: 12 }); P.esfera(0.035, 0, ym - 0.12, 0, K.emissor(0xfff1d0, 1.3)); }
      return;
    }
    const R = s.grade / 2, yC = H - R - 0.02;
    if (s.parede) { P.caixa(0.12, 0.16, 0.04, 0, yC, -D / 2 + 0.02, corpo, { r: 0.02 }); P.caixa(0.06, 0.06, D * 0.4, 0, yC, -D / 2 + D * 0.24, corpo, { r: 0.02 }); }
    else {
      P.cil(s.base / 2, s.base / 2 + 0.01, 0.035, 0, 0.0175, 0, corpo, { seg: 32, tinta: true });
      P.cil(0.016, 0.016, yC - 0.12, 0, 0.035 + (yC - 0.12) / 2, 0, K.metal(0xd9dcdf, 0.3)); P.cil(0.022, 0.022, 0.12, 0, yC - 0.1, 0, corpo);
      [0x1e88e5, 0x43a047, 0xfdd835].forEach((cc, i) => P.caixa(0.03, 0.01, 0.02, -0.04 + i * 0.04, 0.04, s.base / 2 - 0.08, K.plastico(cc)));   /* botões de velocidade */
    }
    P.caixa(0.11, 0.11, 0.14, 0, yC, -0.07, corpo, { r: 0.04, tinta: true });   /* motor */
    P.cilDeitado(0.005, 0.05, 'z', 0, yC, 0.02, K.cromo(), { seg: 10 });   /* [378ª] eixo do motor até o cubo da hélice (ela girava solta no ar) */
    for (let i = 0; i < 4; i++) { const a = TAU / 8 + i * TAU / 4; P.caixa(0.012, 0.016, 0.082, Math.cos(a) * R, yC + Math.sin(a) * R, 0.055, corpo, { rz: a, semArred: true }); }   /* [378ª] presilhas que unem as duas metades da grade (a da frente não encostava em nada) */
    // grade (aros + raios), hélice girando e emblema central
    const gr = K.metal(cor || s.cor || 0xe8e8e6, 0.35); [0, 1].forEach((k) => { const z = 0.02 + k * 0.07; P.toro(R, 0.004, 0, yC, z, gr, { seg: 40 }); P.toro(R * 0.62, 0.002, 0, yC, z + (k ? 0.015 : -0.015), gr, { seg: 32 }); for (let i = 0; i < 24; i++) { const a = i * TAU / 24; P.tubo([[Math.cos(a) * R * 0.15, yC + Math.sin(a) * R * 0.15, k ? 0.11 : -0.01], [Math.cos(a) * R, yC + Math.sin(a) * R, z]], 0.0018, gr); } });
    P.sub(0, yC, 0.055, { gira: { eixo: 'z', vel: 14 }, parte: 'helice' }, (Q) => { Q.cilDeitado(0.035, 0.03, 'z', 0, 0, 0, corpo); for (let i = 0; i < (s.nPas || 6); i++) { const a = i * TAU / (s.nPas || 6); /* [354ª] "Sobre o objeto Ventilador ('Ventilador de parede 50 cm (oscilante)'), refaça a movimentação de suas pás para que girem
       corretamente." — CAUSA: o giro da pá era {rz: a, rx: 90° + 0,3} na ordem XYZ do three.js — o rz entrava PRIMEIRO e o rx depois, em
       volta do eixo X do ventilador, então só a pá deitada no eixo X ficava no plano da hélice; as outras tombavam para fora do plano (giravam
       "tortas", varrendo um cone). Agora: a pá (comprimento radial × largura × 4 mm) inclina 20° em volta do PRÓPRIO eixo radial e só então
       gira para o ângulo dela (ordem Z·X, convertida para a ordem do kit) — todas no plano da grade, com o mesmo passo. */
      const Pa = K.plastico(s.corPa || 0xdfe7ee, 0.3), T354 = c.T, e354 = T354 ? new T354.Euler() : null, q354 = T354 ? new T354.Quaternion() : null;
      const ang = T354 ? (() => { e354.set(0.35, 0, a, 'ZYX'); q354.setFromEuler(e354); const o = new T354.Euler().setFromQuaternion(q354, 'XYZ'); return { rx: o.x, ry: o.y, rz: o.z }; })() : { rz: a };
      Q.caixa(R * 0.78, R * 0.34, 0.004, Math.cos(a) * R * 0.47, Math.sin(a) * R * 0.47, 0, Pa, Object.assign({ r: 0.03 }, ang)); } });
    P.cilDeitado(0.045, 0.01, 'z', 0, yC, 0.11, gr);
  }
  registrar('ventilador', { padrao: 'teto3', ligaDesliga: 'Ligado (pás girando)', modelos: {
    teto3: { rotulo: 'Ventilador de teto 3 pás, Ø 130 cm, com luminária', info: 'Haste de 30 cm; instalado no teto (altura do objeto = do teto às pás)', w: 1.3, d: 1.3, h: 0.5, y0: 2.3, build: (P, c) => ventilador(P, c, { teto: true, haste: 0.3, luz: true }) },
    teto4_madeira: { rotulo: 'Ventilador de teto 4 pás de madeira, Ø 120 cm', w: 1.2, d: 1.2, h: 0.45, y0: 2.35, build: (P, c) => ventilador(P, c, { teto: true, haste: 0.25, nPas: 4, pasMadeira: true, cor: 0x3a3b3e }) },
    coluna40: { rotulo: 'Ventilador de coluna 40 cm, 6 pás — altura 1,25 m', w: 0.48, d: 0.42, h: 1.25, build: (P, c) => ventilador(P, c, { grade: 0.46, base: 0.42 }) },
    mesa30: { rotulo: 'Ventilador de mesa 30 cm', w: 0.34, d: 0.24, h: 0.48, build: (P, c) => ventilador(P, c, { grade: 0.32, base: 0.22, cor: 0x2b2d31, corPa: 0x3a3d42 }) },
    parede50: { rotulo: 'Ventilador de parede 50 cm (oscilante)', w: 0.56, d: 0.38, h: 0.6, y0: 1.9, build: (P, c) => ventilador(P, c, { grade: 0.54, parede: true, cor: 0x2b2d31, corPa: 0x2b2d31 }) },
  } });

  // ─────────────────────────── AR-CONDICIONADO ───────────────────────────
  function arCond(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = K.plastico(cor || 0xf4f5f5, 0.35);
    if (s.tipo === 'split') {
      P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: 0.04, chanfro: 0.02, tinta: true });
      P.caixa(W - 0.04, 0.03, 0.01, 0, H * 0.22, D / 2 - 0.015, K.plastico(0xdfe2e4, 0.4), { rx: -0.6 });   /* aleta direcional */
      P.caixa(W - 0.06, 0.04, D * 0.7, 0, 0.02, 0.0, K.plastico(0x9aa0a6));                                   /* saída de ar (embaixo) */
      for (let i = 0; i < 18; i++) P.caixa(0.002, 0.035, D * 0.6, -W / 2 + 0.05 + i * (W - 0.1) / 17, 0.022, 0.0, K.plastico(0xc9cdd0));
      P.caixa(0.07, 0.016, 0.004, W / 2 - 0.12, H * 0.45, D / 2 + 0.001, K.textura('display_ac', (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.fillStyle = '#7dd3fc'; g.font = 'bold 22px monospace'; g.fillText('23°', 6, 22); }, 64, 28, { emissive: 0x0b2030 }));
      P.tubo([[W / 2 - 0.08, H * 0.4, -D / 2], [W / 2 + 0.08, H * 0.3, -D / 2 + 0.02], [W / 2 + 0.1, -0.4, -D / 2 + 0.02]], 0.022, K.plastico(0xf2f2ee, 0.6), { curvo: true });   /* canaleta das tubulações (descendo) */
      return;
    }
    if (s.tipo === 'condensadora') {
      const cz = K.plastico(cor || 0xeceeee, 0.45); P.caixa(W, H - 0.04, D, 0, 0.04 + (H - 0.04) / 2, 0, cz, { r: 0.01, tinta: true });
      [-1, 1].forEach((sx) => P.caixa(0.06, 0.04, D + 0.04, sx * (W / 2 - 0.08), 0.02, 0, K.pintado(0x5c6167)));
      const R = Math.min(H, W) * 0.38, xg = -W * 0.12; P.cilDeitado(R, 0.01, 'z', xg, H / 2, D / 2 + 0.001, K.plastico(0x1d1e21));
      for (let i = 0; i < 8; i++) P.toro(R * (0.2 + i * 0.1), 0.003, xg, H / 2, D / 2 + 0.008, K.plastico(0xcfd3d6), { seg: 40 }); for (let i = 0; i < 4; i++) P.caixa(R * 2, 0.008, 0.006, xg, H / 2, D / 2 + 0.01, K.plastico(0xcfd3d6), { rz: i * Math.PI / 4 });
      P.sub(xg, H / 2, D / 2 - 0.05, { gira: { eixo: 'z', vel: 10 }, parte: 'helice' }, (Q) => { for (let i = 0; i < 3; i++) Q.caixa(R * 0.85, 0.004, R * 0.5, Math.cos(i * TAU / 3) * R * 0.45, Math.sin(i * TAU / 3) * R * 0.45, 0, K.plastico(0x2b2d31), { rz: i * TAU / 3, rx: Math.PI / 2 + 0.35 }); });
      for (let i = 0; i < 20; i++) P.caixa(0.002, H * 0.8, 0.002, W / 2 - 0.02 - i * 0.008, H / 2, D / 2 + 0.002, K.metal(0x9aa0a6));   /* grade lateral da serpentina */
      P.caixa(0.08, 0.1, 0.012, W / 2 - 0.08, H * 0.5, D / 2 + 0.006, K.pintado(0xcfd3d6));   /* tampa das conexões */
      return;
    }
    if (s.tipo === 'cassete') {
      P.caixa(W * 0.88, H - 0.03, D * 0.88, 0, (H - 0.03) / 2 + 0.03, 0, K.pintado(0x9aa0a6));
      P.caixa(W, 0.03, D, 0, 0.015, 0, corpo, { r: 0.02, tinta: true });
      P.caixa(W * 0.42, 0.004, D * 0.42, 0, -0.001, 0, K.textura('grelha_cass', (g, w, h) => { g.fillStyle = '#e6e8ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8bcc0'; for (let y = 3; y < h; y += 6) g.fillRect(0, y, w, 2); }, 64, 64));
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([sx, sz]) => P.caixa(sx ? 0.08 : W * 0.6, 0.006, sz ? 0.08 : D * 0.6, sx * W * 0.36, -0.003, sz * D * 0.36, K.plastico(0xcfd3d6), { rx: sz * 0.5, rz: -sx * 0.5 }));
      return;
    }
    if (s.tipo === 'pisoteto') {
      P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: 0.05, chanfro: 0.03, tinta: true }); P.caixa(W - 0.1, 0.05, 0.02, 0, H * 0.3, D / 2 - 0.005, K.plastico(0xdfe2e4), { rx: -0.6 });
      for (let i = 0; i < 26; i++) P.caixa(0.002, H * 0.5, 0.004, -W / 2 + 0.05 + i * (W - 0.1) / 25, H * 0.62, D / 2 + 0.001, K.plastico(0xd7dbde));
      return;
    }
    if (s.tipo === 'janela') {
      P.caixa(W, H, D, 0, H / 2, 0, K.pintado(0xd7dbde), { r: 0.006 }); P.caixa(W - 0.01, H - 0.01, 0.03, 0, H / 2, D / 2 - 0.01, corpo, { r: 0.01, tinta: true });
      for (let i = 0; i < 14; i++) P.caixa(W * 0.55, 0.006, 0.01, -W * 0.15, 0.04 + i * (H - 0.08) / 13, D / 2 + 0.006, K.plastico(0xdcdfe1), { rx: -0.4 });
      P.caixa(W * 0.22, H * 0.7, 0.01, W * 0.36, H * 0.5, D / 2 + 0.006, K.plastico(0xe9ebec)); [0, 1].forEach((i) => P.cilDeitado(0.016, 0.012, 'z', W * 0.36, H * 0.65 - i * 0.07, D / 2 + 0.014, K.plastico(0x9aa0a6)));
      for (let i = 0; i < 16; i++) P.caixa(0.003, H * 0.8, 0.003, -W / 2 + 0.02 + i * (W - 0.04) / 15, H / 2, -D / 2 - 0.002, K.metal(0x8a8f96));
      return;
    }
    // portátil com mangueira de exaustão
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: 0.04, tinta: true }); P.caixa(W * 0.8, 0.05, D * 0.6, 0, H - 0.04, 0.0, K.plastico(0x9aa0a6), { r: 0.01 });
    for (let i = 0; i < 4; i++) P.cil(0.025, 0.025, 0.03, (i % 2 ? 1 : -1) * (W / 2 - 0.06), 0.015, (i < 2 ? 1 : -1) * (D / 2 - 0.06), K.borracha(), { seg: 10 });
    const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([0, H * 0.4 + Math.sin(t * Math.PI) * 0.4, -D / 2 - t * 0.8]); } P.tubo(pts, 0.065, K.plastico(0xe0e2e3, 0.7), { curvo: true });
  }
  registrar('ar-condicionado', { padrao: 'split12', modelos: {
    split12: { rotulo: 'Split hi-wall 12.000 BTU/h — evaporadora 83,7 × 18,9 × 30,7 cm', info: 'Instalada a ~2,20 m; canaleta descendo com as tubulações', w: 0.837, d: 0.189, h: 0.307, y0: 2.2, build: (P, c) => arCond(P, c, { tipo: 'split' }) },
    condensadora12: { rotulo: 'Condensadora 12.000 BTU/h — 71,7 × 23 × 48,3 cm (área externa)', info: 'Hélice girando; pés de borracha/suporte', w: 0.717, d: 0.23, h: 0.483, build: (P, c) => arCond(P, c, { tipo: 'condensadora' }) },
    janela10: { rotulo: 'Ar-condicionado de janela 10.000 BTU/h — 48 × 56 × 34 cm', w: 0.48, d: 0.56, h: 0.34, y0: 1.4, build: (P, c) => arCond(P, c, { tipo: 'janela' }) },
    pisoteto36: { rotulo: 'Piso-teto 36.000 BTU/h — 128 × 68 × 24 cm (no teto)', w: 1.28, d: 0.68, h: 0.24, y0: 2.5, build: (P, c) => arCond(P, c, { tipo: 'pisoteto' }) },
    cassete: { rotulo: 'Cassete 4 vias (painel 95 × 95 cm, embutido no forro)', w: 0.95, d: 0.95, h: 0.28, y0: 2.5, build: (P, c) => arCond(P, c, { tipo: 'cassete' }) },
    portatil: { rotulo: 'Ar-condicionado portátil 12.000 BTU/h com mangueira — 45 × 35 × 75 cm', w: 0.45, d: 0.35, h: 0.75, build: (P, c) => arCond(P, c, { tipo: 'portatil' }) },
  } });

  // ─────────────────────────── CHUVEIRO ELÉTRICO / MOTOR ───────────────────────────
  function chuveiro(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = K.plastico(cor || 0xf4f4f2, 0.35), cr = K.cromo();
    P.caixa(0.06, 0.06, 0.012, 0, H - 0.03, -D / 2 + 0.006, cr, { r: 0.01 });   /* canopla/cotovelo na parede */
    P.tubo([[0, H - 0.03, -D / 2], [0, H - 0.03, -D / 2 + 0.25], [0, H - 0.08, -D / 2 + 0.3]], 0.011, s.tipo === 'teto' ? cr : corpo, { curvo: true });
    const zc = -D / 2 + 0.3;
    if (s.tipo === 'eletrico') {
      P.torno([[0.0, 0.0], [0.08, 0.0], [0.085, 0.02], [0.07, 0.14], [0.05, 0.2], [0, 0.21]], 0, H - 0.3, zc, corpo, { seg: 28, tinta: true });
      P.cil(0.08, 0.08, 0.006, 0, H - 0.302, zc, K.plastico(0xd8d8d4)); for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.012 + (i / 18) * 0.06; P.cil(0.0025, 0.0025, 0.003, Math.cos(a) * r, H - 0.306, zc + Math.sin(a) * r, K.plastico(0x9aa0a6), { seg: 6 }); }   /* crivo */
      P.caixa(0.03, 0.02, 0.012, 0.06, H - 0.2, zc + 0.05, K.plastico(0x1e88e5), { ry: -0.6 });   /* seletor inverno/verão */
      P.tubo([[0.04, H - 0.12, zc], [0.04, H - 0.05, -D / 2 + 0.05], [0.04, H, -D / 2 + 0.01]], 0.003, K.borracha(0xb71c1c), { cabo: 1, curvo: true });   /* fiação (vermelho) */
    } else if (s.tipo === 'ducha') {
      P.caixa(0.12, 0.05, 0.2, 0, H - 0.12, zc, corpo, { r: 0.02, tinta: true }); P.caixa(0.1, 0.004, 0.17, 0, H - 0.146, zc, K.plastico(0x9aa0a6));
    } else {   /* chuveiro de teto (rain) quadrado de inox */
      P.caixa(0.3, 0.008, 0.3, 0, H - 0.1, zc + 0.1, cr, { r: 0.01 }); P.caixa(0.28, 0.002, 0.28, 0, H - 0.105, zc + 0.1, K.metal(0x8a8f96));
    }
    P.tubo([[0.1, 1.1 - (H > 1 ? 0 : 0), -D / 2 + 0.01], [0.1, 1.1, -D / 2 + 0.05]], 0.009, cr); P.cilDeitado(0.03, 0.01, 'z', 0.1, 1.1, -D / 2 + 0.06, cr);   /* registro de parede */
  }
  registrar('chuveiro-eletrico', { padrao: 'eletrico', modelos: {
    eletrico: { rotulo: 'Chuveiro elétrico 5.500 W (220 V) com braço — instalado a 2,10 m', info: 'Seletor de temperatura, crivo, registro de parede a 1,10 m', w: 0.2, d: 0.4, h: 2.15, build: (P, c) => chuveiro(P, c, { tipo: 'eletrico' }) },
    ducha: { rotulo: 'Ducha eletrônica retangular', w: 0.2, d: 0.4, h: 2.15, build: (P, c) => chuveiro(P, c, { tipo: 'ducha' }) },
    teto: { rotulo: 'Chuveiro de inox quadrado 30 × 30 cm (água aquecida a gás/solar)', w: 0.35, d: 0.6, h: 2.2, build: (P, c) => chuveiro(P, c, { tipo: 'teto' }) },
  } });
  function motor(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = K.pintado(cor || 0x1f6f43), R = H * 0.42, yc = H * 0.5;
    P.caixa(W * 0.85, 0.03, D * 0.8, 0, 0.015, 0, K.pintado(0x3a3d41));   /* base / trilho */
    [-1, 1].forEach((sx) => P.caixa(0.04, yc - R * 0.6, D * 0.6, sx * W * 0.25, (yc - R * 0.6) / 2 + 0.02, 0, corpo));   /* pés */
    P.cilDeitado(R, W * 0.6, 'x', -W * 0.05, yc, 0, corpo, { tinta: true });
    for (let i = 0; i < 14; i++) { const a = i * TAU / 14; P.caixa(W * 0.58, 0.012, 0.03, -W * 0.05, yc + Math.sin(a) * (R + 0.012), Math.cos(a) * (R + 0.012), corpo, { rx: -a }); }   /* aletas */
    /* [378ª] "Todas as engrenagens e mecanismos devem funcionar": tampa defletora oca, com a ventoinha girando atrás da grade (eram 8 discos pretos no mesmo plano), chaveta no eixo e, na motobomba, a luva entre o motor e a bomba */
    { const Rt = R * 1.05, xt = -W * 0.5, preto = K.plastico(0x15171a), Lt = W * 0.18; P.torno([[Rt, 0], [Rt, Lt], [Rt - 0.005, Lt], [Rt - 0.005, 0], [Rt, 0]], xt, yc, 0, corpo, { rz: -Math.PI / 2, seg: 28 });
      [0.42, 0.68, 0.94].forEach((f) => P.toro(Rt * f, 0.0016, xt + 0.002, yc, 0, preto, { ry: Math.PI / 2, seg: 24, segT: 4 })); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; P.caixa(0.003, Rt * 0.54, 0.004, xt + 0.002, yc + Math.cos(a) * Rt * 0.68, Math.sin(a) * Rt * 0.68, preto, { rx: a }); }
      P.sub(xt + Lt * 0.36, yc, 0, { parte: 'f378:eixo' }, (Q) => { Q.cilDeitado(R * 0.2, 0.03, 'x', 0, 0, 0, K.plastico(0x2563eb, 0.5), { seg: 14 }); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; Q.caixa(0.026, R * 0.68, 0.005, 0, Math.cos(a) * R * 0.53, Math.sin(a) * R * 0.53, K.plastico(0x2563eb, 0.5), { rx: a, ry: 0 }); } }); }
    P.cilDeitado(R * 0.25, W * 0.16, 'x', W * 0.31, yc, 0, K.metal(0x9aa0a6));
    P.sub(s.bomba ? W * 0.41 : W * 0.45, yc, 0, { parte: 'f378:eixo' }, (Q) => { const L = s.bomba ? W * 0.1 : W * 0.18; Q.cilDeitado(R * 0.12, L, 'x', 0, 0, 0, K.metal(0xc0c4c8, 0.3), { seg: 16 });   /* flange + eixo */
      if (s.bomba) { Q.cilDeitado(R * 0.24, L * 0.5, 'x', -L * 0.2, 0, 0, K.metal(0x30343a, 0.4), { seg: 16 }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; Q.caixa(L * 0.2, 0.012, 0.012, -L * 0.2, Math.cos(a) * R * 0.25, Math.sin(a) * R * 0.25, K.pintado(0xfacc15), { rx: a }); } } else Q.caixa(L * 0.62, 0.007, 0.007, L * 0.14, R * 0.12, 0, K.metal(0x5a6068, 0.4)); });
    P.caixa(W * 0.22, R * 0.6, R * 0.6, 0, yc + R + R * 0.25, 0, corpo, { r: 0.01 });   /* caixa de ligação */
    P.caixa(0.06, 0.04, 0.002, -W * 0.05, yc, R + 0.013, K.metal(0xd6d9dc, 0.3));   /* placa de identificação */
    if (s.bomba) { P.cilDeitado(R * 1.1, W * 0.18, 'x', W * 0.48, yc, 0, K.metal(0x2a4e86, 0.4)); P.cil(0.03, 0.03, R * 0.9, W * 0.48, yc + R * 1.1, 0, K.metal(0x2a4e86)); P.cilDeitado(0.03, 0.12, 'x', W * 0.62, yc, 0, K.metal(0x2a4e86)); }
  }
  registrar('motor-trifasico', { padrao: 'motor', modelos: {
    motor: { rotulo: 'Motor elétrico trifásico 5,5 kW (7,5 cv), carcaça aletada — 46 × 26 × 30 cm', w: 0.46, d: 0.26, h: 0.3, build: (P, c) => motor(P, c, {}) },
    motobomba: { rotulo: 'Motobomba centrífuga trifásica 5 cv — 60 × 30 × 35 cm', w: 0.6, d: 0.3, h: 0.35, build: (P, c) => motor(P, c, { bomba: true }) },
  } });
})();
