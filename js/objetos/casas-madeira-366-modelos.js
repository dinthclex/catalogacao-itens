/* js/objetos/casas-madeira-366-modelos.js — [366ª, lote 8] MODELOS DAS CASAS (chalé de madeira e casa térrea com garagem e jardim),
 * registro no catálogo, luzes de verdade por circuito, interruptores, controle do portão e painel. Usa as peças de js/objetos/casas-madeira-366.js.
 * Coordenadas da casa: x = largura (−3,6…3,6 no chalé), z = profundidade (frente = +z), y = altura (chão do terreno = 0).
 */
(function () {
  'use strict';
  const C = () => window.CasasMadeira366, A = Math.SQRT1_2;
  const CIRC_NOMES = { sala: 'sala', cozinha: 'cozinha', banheiro: 'banheiro', servico: 'área de serviço', sotao: 'sótão', porao: 'porão', varanda: 'varanda', quarto: 'quarto', garagem: 'garagem', jardim: 'jardim' };
  const PADRAO_LUZ = { sotao: true, sala: true };
  const ligado = (o, k) => { const L = o && o.luzes366; return L && Object.prototype.hasOwnProperty.call(L, k) ? !!L[k] : !!PADRAO_LUZ[k]; };

  /* ═══════════════════════════ CHALÉ ═══════════════════════════ */
  const CH = { HW: 3.6, HD: 4.5, FT: 2.25, FS: 5.10, YF: 6.0, RT: 0.1414, ov: 0.6, og: 0.4, zr: 3.3 };
  CH.YR = CH.YF + CH.HW + CH.RT;   /* topo dos caibros na cumeeira (9,74 m) */
  CH.OX = -1.425; CH.OZ = -0.825;  /* centro do objeto (a escada externa e o alpendre deslocam o centro) */
  const CH_W = 11.3, CH_D = 11.5, CH_H = 10.0;
  /** luzes (posições na casa) por circuito */
  const CH_LUZ = { sala: [[1.2, 4.3, 2.3]], cozinha: [[2.2, 4.3, -2.2]], banheiro: [[-2.4, 4.75, -3.2]], servico: [[-0.35, 4.75, -3.4]], sotao: [[0, 6.55, -0.9], [0, 6.55, 2.7]], porao: [[1.0, 1.9, -1.5]], varanda: [[-1.0, 4.6, 5.5]] };

  function chale(P, c) {
    const T = c.T, K = C(), M = K.mats(c); K.setT(T); const mb = {}; Object.keys(CH_LUZ).forEach((k) => { mb[k] = K.matBulbo(c, k, ligado(c.obj, k)); });
    P.sub(CH.OX, 0, CH.OZ, {}, (Q) => {
      const { HW, HD, FT, FS, YF, RT, YR } = CH, e = 0.12;
      /* ── PORÃO: laje, muros de pedra, pilares, viga central, barrotes e assoalho ── */
      Q.caixa(2 * HW, 0.06, 2 * HD, 0, 0.03, 0, M.concreto);
      const yP = 2.025, ep = 0.3;
      K.parede(Q, M.pedra, 'x', HD - ep / 2, -HW, HW, 0, yP, ep, [[-0.45, 0.45, 1.35, 1.92]]);
      K.parede(Q, M.pedra, 'x', -HD + ep / 2, -HW, HW, 0, yP, ep, [[1.43, 2.47, 0.06, 2.0], [-1.7, -1.0, 1.35, 1.92]]);
      [-1, 1].forEach((s) => K.parede(Q, M.pedra, 'z', s * (HW - ep / 2), -HD + ep, HD - ep, 0, yP, ep, [[-2.05, -1.15, 1.35, 1.92], [1.15, 2.05, 1.35, 1.92]]));
      K.porta(Q, T, M, 'x', -HD + ep / 2, -1, 1.95, 0.06, 0.9, 1.9, ep, 'porta:porao', { aberta: false, cor: M.madeiraEscura, almofadas: 1, dobra: 1 });   /* [369ª lote 9] dobradiça do lado certo (a maçaneta ficava no lado da dobradiça) */
      K.janela(Q, T, M, 'x', HD - ep / 2, 1, 0, 1.35, 0.78, 0.5, ep, { semVeneziana: true, pinazios: 0 });
      K.janela(Q, T, M, 'x', -HD + ep / 2, -1, -1.35, 1.35, 0.58, 0.5, ep, { semVeneziana: true, pinazios: 0 });
      [-1, 1].forEach((s) => [-1.6, 1.6].forEach((a) => K.janela(Q, T, M, 'z', s * (HW - ep / 2), s, a, 1.35, 0.78, 0.5, ep, { semVeneziana: true, pinazios: 0 })));
      [-1.5, 1.5].forEach((z) => Q.caixa(0.3, 1.77, 0.3, 0, 0.945, z, M.pedra));
      Q.caixa(0.16, 0.2, 2 * HD - 2 * ep, 0, 1.925, 0, M.viga);                                                         /* viga central */
      /* [369ª lote 9] "deve ter uma escada que leva do porão para o andar da casa": abertura no assoalho (x 2,5…3,3; z 1,35…4,05) com
         barrotes cortados, viga de borda e cabeceira; escada de 12 espelhos subindo para −z encostada no muro direito; guarda-corpo em cima */
      const EB = { x0: 2.5, x1: 3.3, z0: 1.35, z1: 4.05 };
      for (let i = 0; i <= 16; i++) { const zb = -4.0 + i * 0.5; if (zb > EB.z0 && zb < EB.z1) Q.caixa(EB.x0 - 0.08 + 3.4, 0.2, 0.06, (EB.x0 - 0.08 - 3.4) / 2, 2.125, zb, M.viga); else Q.caixa(2 * HW - 2 * ep + 0.2, 0.2, 0.06, 0, 2.125, zb, M.viga); }   /* barrotes */
      Q.caixa(0.08, 0.2, EB.z1 - EB.z0 + 0.1, EB.x0 - 0.04, 2.125, (EB.z0 + EB.z1) / 2, M.viga); Q.caixa(EB.x1 - EB.x0 + 0.2, 0.2, 0.08, (EB.x0 + EB.x1) / 2 + 0.06, 2.125, EB.z0 - 0.04, M.viga);
      { const nE2 = 12, r2 = (FT - 0.06) / nE2, p2 = 0.25, zc = (k) => EB.z1 + 0.05 - (k - 0.5) * p2, xc = (EB.x0 + EB.x1) / 2;
        for (let k = 1; k < nE2; k++) { Q.caixa(EB.x1 - EB.x0, 0.04, p2 + 0.02, xc, 0.06 + k * r2 - 0.02, zc(k), M.madeira); Q.caixa(EB.x1 - EB.x0 - 0.04, r2 - 0.04, 0.02, xc, 0.06 + (k - 0.5) * r2 - 0.02, zc(k) + p2 / 2, M.madeiraEscura); }
        [EB.x0 + 0.03, EB.x1 - 0.03].forEach((x) => K.barra(Q, T, [x, 0.02, EB.z1 + 0.1], [x, FT - 0.1, EB.z0 + 0.05], 0.05, 0.22, M.viga, [0, 1, 0]));
        const yA = 0.06 + r2 + 0.9, zA = zc(1), yB = 0.06 + (nE2 - 1) * r2 + 0.9, zB = zc(nE2 - 1), tC = Math.min(1, (FT - 0.3 - yA) / (yB - yA));
        K.barra(Q, T, [EB.x0 + 0.02, yA, zA], [EB.x0 + 0.02, yA + (yB - yA) * tC, zA + (zB - zA) * tC], 0.05, 0.05, M.madeira);   /* corrimão do lado aberto (para abaixo do assoalho) */
        for (let k = 1; k < nE2; k += 2) { if (0.06 + k * r2 + 0.9 > FT - 0.3) continue; Q.caixa(0.035, 0.9, 0.035, EB.x0 + 0.02, 0.06 + k * r2 + 0.45, zc(k), M.madeira); }
        K.barra(Q, T, [EB.x1 - 0.03, yA, zA], [EB.x1 - 0.03, yB + 0.05, zB], 0.05, 0.05, M.madeiraEscura);   /* corrimão no muro */
        /* guarda-corpo no térreo, em volta da abertura (a saída é do lado z0) */
        const gcB = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.12)); K.barra(Q, T, [x0, FT + 0.95, z0], [x1, FT + 0.95, z1], 0.07, 0.05, M.madeira); for (let i = 0; i <= n; i++) { const f = i / n; Q.caixa(i % n === 0 ? 0.07 : 0.03, 0.93, i % n === 0 ? 0.07 : 0.03, x0 + (x1 - x0) * f, FT + 0.465, z0 + (z1 - z0) * f, M.madeira); } };
        gcB(EB.x0 - 0.04, EB.z0 + 0.35, EB.x0 - 0.04, EB.z1 + 0.04); gcB(EB.x0 - 0.04, EB.z1 + 0.04, EB.x1 + 0.15, EB.z1 + 0.04); }
      Q.caixa(2 * HW, 0.225, 0.08, 0, 2.1375, HD - 0.04, M.madeiraEscura); Q.caixa(2 * HW, 0.225, 0.08, 0, 2.1375, -HD + 0.04, M.madeiraEscura);
      Q.caixa(0.08, 0.225, 2 * HD, HW - 0.04, 2.1375, 0, M.madeiraEscura); Q.caixa(0.08, 0.225, 2 * HD, -HW + 0.04, 2.1375, 0, M.madeiraEscura);
      { const X0 = -HW + 0.08, X1 = HW - 0.08, Z0 = -HD + 0.08, Z1 = HD - 0.08, pc = (a, b, c2, d2) => Q.caixa(b - a, 0.025, d2 - c2, (a + b) / 2, FT - 0.0125, (c2 + d2) / 2, M.assoalho);   /* assoalho do térreo, com a abertura da escada do porão */
        pc(X0, EB.x0, Z0, Z1); pc(EB.x0, X1, Z0, EB.z0); pc(EB.x0, X1, EB.z1, Z1); pc(EB.x1, X1, EB.z0, EB.z1); }
      /* porão: prateleira com caixas, pilha de lenha, bancada */
      Q.caixa(1.6, 0.03, 0.4, -2.2, 0.9, -4.0, M.madeira); Q.caixa(1.6, 0.03, 0.4, -2.2, 1.4, -4.0, M.madeira); [-2.95, -1.45].forEach((x) => Q.caixa(0.04, 1.5, 0.4, x, 0.81, -4.0, M.madeira));
      [[-2.6, 0.915, 0.35], [-2.1, 0.915, 0.3], [-1.75, 1.415, 0.25], [-2.5, 1.415, 0.3]].forEach(([x, y, s]) => Q.caixa(s, s * 0.6, 0.3, x, y + s * 0.3, -4.0, M.creme));
      for (let i = 0; i < 18; i++) { const row = Math.floor(i / 6), k = i % 6; Q.cil(0.06, 0.06, 0.45, -3.1 + k * 0.12 + row * 0.06, 0.12 + row * 0.11, 3.6, M.madeira, { rx: Math.PI / 2, seg: 7 }); }   /* lenha: do lado esquerdo (a escada nova ocupa o direito) */
      Q.caixa(1.4, 0.05, 0.6, 1.0, 0.9, 2.6, M.madeira); [[0.4, 2.4], [1.6, 2.4], [0.4, 2.8], [1.6, 2.8]].forEach(([x, z]) => Q.caixa(0.06, 0.87, 0.06, x, 0.465, z, M.madeira));
      K.plafon(Q, M, mb.porao, 1.0, 2.025, -1.5); K.interruptor(Q, T, M, 1.25, 1.1, -HD + ep, 0, 0, 'porao', 0.9); K.tomada(Q, M, -HW + ep, 1.0, 2.0, Math.PI / 2, 0.95);

      /* ── VARANDA (frente), alpendre e escada externa lateral ── */
      Q.caixa(2 * HW, 0.04, 1.8, 0, FT - 0.02, HD + 0.9, M.assoalho); Q.caixa(2 * HW, 0.2, 0.12, 0, FT - 0.14, HD + 1.74, M.viga); Q.caixa(0.12, 0.2, 1.8, -HW + 0.06, FT - 0.14, HD + 0.9, M.viga); Q.caixa(0.12, 0.2, 1.8, HW - 0.06, FT - 0.14, HD + 0.9, M.viga);
      for (let i = 0; i < 12; i++) Q.caixa(0.06, 0.18, 1.7, -HW + 0.3 + i * 0.6, FT - 0.13, HD + 0.87, M.viga);
      [-HW + 0.07, -0.05, HW - 0.07].forEach((x) => { Q.caixa(0.35, 0.3, 0.35, x, 0.15, HD + 1.7, M.pedra); Q.caixa(0.14, FT + 1.805, 0.14, x, (FT + 1.805) / 2 + 0.3, HD + 1.73, M.madeira); });   /* [378ª] pilar e viga param embaixo dos caibros (a viga saía por cima das telhas do alpendre) */
      const gc = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.13)); K.barra(Q, T, [x0, FT + 0.95, z0], [x1, FT + 0.95, z1], 0.1, 0.05, M.madeira); K.barra(Q, T, [x0, FT + 0.12, z0], [x1, FT + 0.12, z1], 0.06, 0.04, M.madeira); for (let i = 1; i < n; i++) { const f = i / n; Q.caixa(0.035, 0.8, 0.035, x0 + (x1 - x0) * f, FT + 0.535, z0 + (z1 - z0) * f, M.madeira); } };
      gc(-HW + 0.07, HD + 1.73, -0.05, HD + 1.73); gc(-0.05, HD + 1.73, HW - 0.07, HD + 1.73); gc(-HW + 0.07, HD + 0.05, -HW + 0.07, HD + 1.73); gc(HW - 0.07, HD + 0.05, HW - 0.07, HD + 0.6);
      /* alpendre: viga sobre os pilares, caibros, ripas e telhas */
      const y1 = FT + 2.75, y2 = FT + 2.33, z1 = HD, z2 = HD + 2.05, ya = (z) => y1 + (y2 - y1) * (z - z1) / (z2 - z1);
      Q.caixa(2 * HW + 0.2, 0.18, 0.12, 0, ya(HD + 1.73) - 0.2, HD + 1.73, M.viga); Q.caixa(2 * HW, 0.12, 0.08, 0, y1 - 0.12, HD + 0.06, M.viga);
      for (let i = 0; i <= 12; i++) { const x = -HW + i * 0.6; K.barra(Q, T, [x, ya(z1) - 0.06, z1 + 0.04], [x, ya(z2) - 0.06, z2], 0.05, 0.1, M.viga); }
      for (let z = z1 + 0.2; z < z2; z += 0.33) K.barra(Q, T, [-HW - 0.1, ya(z) + 0.012, z], [HW + 0.1, ya(z) + 0.012, z], 0.05, 0.025, M.madeira);
      const nA = [0, (z2 - z1), (y1 - y2)], nl = Math.hypot(nA[1], nA[2]); K.placa(Q, T, [[-HW - 0.12, ya(z1) + 0.07, z1], [HW + 0.12, ya(z1) + 0.07, z1], [HW + 0.12, ya(z2 + 0.1) + 0.07, z2 + 0.1], [-HW - 0.12, ya(z2 + 0.1) + 0.07, z2 + 0.1]], [0, nA[1] / nl, nA[2] / nl], [1, 0, 0], 0.03, M.telha);
      Q.caixa(2 * HW + 0.25, 0.16, 0.025, 0, ya(z2 + 0.1) + 0.0, z2 + 0.11, M.madeiraEscura);                              /* testeira do alpendre */
      /* escada externa (13 espelhos de 17,3 cm, pisos de 28 cm) descendo para +x */
      const nE = 13, hE = FT / nE, zA = HD + 0.65, zB = HD + 1.7;
      for (let k = 1; k < nE; k++) { const yk = FT - k * hE, x0 = HW + (k - 1) * 0.28; Q.caixa(0.3, 0.04, zB - zA, x0 + 0.15, yk - 0.02, (zA + zB) / 2, M.madeira); }
      [zA - 0.03, zB + 0.03].forEach((z) => { K.barra(Q, T, [HW, FT - 0.1, z], [HW + nE * 0.28, -0.05, z], 0.05, 0.28, M.viga, [0, 1, 0]); K.barra(Q, T, [HW, FT + 0.95, z], [HW + (nE - 1) * 0.28, 0.95 + hE, z], 0.06, 0.05, M.madeira); for (let k = 0; k < nE; k += 2) { const yk = FT - k * hE; Q.caixa(0.04, 0.95, 0.04, HW + k * 0.28 + 0.14, yk + 0.47 - hE * 0.5, z, M.madeira); } });
      K.plafon(Q, M, mb.varanda, -1.0, ya(5.5) - 0.08, 5.5); K.interruptor(Q, T, M, -2.7, FT + 1.1, HD + 0.0, 0, 0, 'varanda', 0);
      K.tomada(Q, M, 2.6, FT + 0.3, HD, 0, 0); K.vasoPlanta(Q, M, -3.2, FT, HD + 1.4, 1.1); K.vasoPlanta(Q, M, 3.2, FT, HD + 0.4, 0.9);
      /* banco da varanda */
      Q.caixa(1.4, 0.04, 0.42, 1.6, FT + 0.45, HD + 0.32, M.madeira); Q.caixa(1.4, 0.4, 0.03, 1.6, FT + 0.7, HD + 0.12, M.madeira); [1.0, 2.2].forEach((x) => Q.caixa(0.05, 0.45, 0.4, x, FT + 0.225, HD + 0.32, M.madeira));

      /* ── TÉRREO: paredes de tábuas (fora e dentro), vãos das esquadrias ── */
      const xi = HW - e, zi = HD - e;   /* faces internas: 3,48 e 4,38 */
      const fJ = (a, w, y0, h) => [a - w / 2 - 0.06, a + w / 2 + 0.06, y0, y0 + h + 0.06], fP = (a, w, h) => [a - w / 2 - 0.07, a + w / 2 + 0.07, FT, FT + h + 0.07];
      K.parede(Q, M.tabuas, 'z', -(HW - e / 2), -HD, HD, FT, YF - 0.15, e, [fJ(1.4, 0.8, 3.6, 1.0), fJ(-3.1, 0.6, 3.75, 0.6)]);
      K.parede(Q, M.tabuas, 'z', HW - e / 2, -HD, HD, FT, YF - 0.15, e, [fJ(2.7, 1.4, 3.15, 1.3)]);
      const gab = [[-HW, FT], [HW, FT], [HW, YF], [1.2, YR - RT - 1.2], [-1.2, YR - RT - 1.2], [-HW, YF]],   /* [369ª lote 9] "a parede da frente está aberta só no lado direito / recortes inclinados": faltava o canto (−HW, YF) e o oitão fechava em diagonal até o piso */ hj = (a, w, y0, h) => { const f = fJ(a, w, y0, h); return [f[0], f[1], f[2], f[3]]; };
      K.oitao(Q, T, M.tabuas, gab, HD - e / 2, e, [fP(-1.9, 0.9, 2.1), hj(1.3, 1.4, 3.15, 1.3), hj(0, 1.0, 6.1, 1.2)]);
      K.oitao(Q, T, M.tabuas, gab, -HD + e / 2, e, [hj(-0.35, 1.1, 3.35, 1.0), hj(2.1, 1.4, 3.35, 1.1), hj(0, 1.0, 6.1, 1.2)]);
      K.porta(Q, T, M, 'x', HD - e / 2, 1, -1.9, FT, 0.9, 2.1, e, 'porta:entrada', { dobra: 1, vidro: true });   /* [369ª lote 9] abre para o lado da sala, não mais para a escada */
      K.janela(Q, T, M, 'x', HD - e / 2, 1, 1.3, 3.15, 1.4, 1.3, e); K.janela(Q, T, M, 'x', HD - e / 2, 1, 0, 6.1, 1.0, 1.2, e);
      K.janela(Q, T, M, 'x', -HD + e / 2, -1, -0.35, 3.35, 1.1, 1.0, e); K.janela(Q, T, M, 'x', -HD + e / 2, -1, 2.1, 3.35, 1.4, 1.1, e); K.janela(Q, T, M, 'x', -HD + e / 2, -1, 0, 6.1, 1.0, 1.2, e);
      K.janela(Q, T, M, 'z', -(HW - e / 2), -1, 1.4, 3.6, 0.8, 1.0, e); K.janela(Q, T, M, 'z', -(HW - e / 2), -1, -3.1, 3.75, 0.6, 0.6, e, { semVeneziana: true, pinazios: 0 });
      K.janela(Q, T, M, 'z', HW - e / 2, 1, 2.7, 3.15, 1.4, 1.3, e);
      /* rodapés e cantoneiras (mata-junta das quinas) */
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => { Q.caixa(0.06, YF - FT, 0.06, sx * (HW + 0.01), (YF + FT) / 2, sz * (HD + 0.01), M.madeiraEscura); });
      /* divisórias internas (banheiro e área de serviço) */
      const yT = FS - 0.22, ed = 0.08;
      K.parede(Q, M.tabuas, 'x', -2.04, -xi, -1.26, FT, yT, ed, [fP(-2.15, 0.7, 2.1)]); K.parede(Q, M.tabuas, 'z', -1.3, -zi, -2.0, FT, yT, ed, []);
      K.parede(Q, M.tabuas, 'x', -2.44, -1.26, 0.6, FT, yT, ed, [[-0.6, 0.2, FT, FT + 2.1]]); K.parede(Q, M.tabuas, 'z', 0.6, -zi, -2.4, FT, yT, ed, []);
      K.porta(Q, T, M, 'x', -2.04, 1, -2.15, FT, 0.7, 2.1, ed, 'porta:banheiro', { dobra: 1, almofadas: 1 });
      Q.caixa(0.8, 0.07, ed + 0.03, -0.2, FT + 2.135, -2.44, M.madeiraEscura);

      /* ── SÓTÃO: vigas do piso (aparentes no forro do térreo), assoalho, abertura da escada com guarda-corpo ── */
      const xa = -2.55, za0 = -0.3, za1 = 3.6;
      for (let i = 0; i < 15; i++) { const z = -4.2 + i * 0.6; if (z > za0 && z < za1) Q.caixa(xi - xa, 0.2, 0.08, (xa + xi) / 2, FS - 0.12, z, M.viga); else Q.caixa(2 * xi, 0.2, 0.08, 0, FS - 0.12, z, M.viga); }
      Q.caixa(0.1, 0.2, za1 - za0, xa, FS - 0.12, (za0 + za1) / 2, M.viga); [za0, za1].forEach((z) => Q.caixa(xi + xa + 0.1, 0.2, 0.1, (-xi + xa) / 2, FS - 0.12, z, M.viga));
      Q.caixa(xi - xa, 0.02, 2 * zi, (xa + xi) / 2, FS - 0.01, 0, M.assoalho); Q.caixa(xi + xa + 0.02, 0.02, za0 + zi, (-xi + xa) / 2, FS - 0.01, (za0 - zi) / 2, M.assoalho); Q.caixa(xi + xa + 0.02, 0.02, zi - za1, (-xi + xa) / 2, FS - 0.01, (za1 + zi) / 2, M.assoalho);
      const gcS = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.12)); K.barra(Q, T, [x0, FS + 0.95, z0], [x1, FS + 0.95, z1], 0.08, 0.05, M.madeira); for (let i = 0; i <= n; i++) { const f = i / n; Q.caixa(i % n === 0 ? 0.08 : 0.03, 0.93, i % n === 0 ? 0.08 : 0.03, x0 + (x1 - x0) * f, FS + 0.465, z0 + (z1 - z0) * f, M.madeira); } };
      gcS(xa + 0.04, za0 + 0.6, xa + 0.04, za1); gcS(-xi, za1 + 0.04, xa + 0.04, za1 + 0.04);
      /* paredinhas (oitão de dentro já é a parede); frechal no alto das paredes laterais */
      [-1, 1].forEach((s) => Q.caixa(0.14, 0.15, 2 * HD, s * (HW - 0.07), YF - 0.075, 0, M.viga));

      /* ── ESCADA DE MADEIRA: costeia a parede esquerda logo depois da porta de entrada, sobe para −z ── */
      const nD = 16, hD = (FS - FT) / nD, pD = 0.26, x0e = -xi, x1e = xa - 0.02, zE = za1;
      for (let k = 1; k < nD; k++) { const zk = zE - (k - 1) * pD; Q.caixa(x1e - x0e, 0.035, pD + 0.03, (x0e + x1e) / 2, FT + k * hD - 0.0175, zk - pD / 2, M.madeiraClara); Q.caixa(x1e - x0e - 0.04, hD - 0.035, 0.02, (x0e + x1e) / 2, FT + (k - 0.5) * hD - 0.0175, zk + 0.005, M.madeira); }
      [x0e + 0.03, x1e - 0.03].forEach((x) => K.barra(Q, T, [x, FT - 0.05, zE + 0.15], [x, FS - 0.02, zE - (nD - 1) * pD - 0.02], 0.05, 0.3, M.madeiraEscura));
      K.barra(Q, T, [x0e + 0.05, FT + 0.9 + hD, zE], [x0e + 0.05, FS + 0.9, zE - (nD - 1) * pD], 0.05, 0.05, M.madeiraEscura);   /* corrimão na parede */
      /* [369ª lote 9] "o corrimão da escada do sótão passa por dentro da madeira do chão do sótão": do lado do vão, o corrimão subia até 0,95 m acima
         do sótão e atravessava a viga de borda da abertura; agora ele (e os balaústres) param abaixo dela — lá em cima o guarda-corpo do sótão continua */
      const yA0 = FT + 0.95 + hD, zA0 = zE - pD / 2, yB0 = FS + 0.95, zB0 = zE - (nD - 1) * pD, tC = Math.min(1, (FS - 0.3 - yA0) / (yB0 - yA0));
      for (let k = 1; k < nD; k += 2) { const zk = zE - (k - 1) * pD - pD / 2; if (FT + k * hD + 0.92 > FS - 0.3) continue; Q.caixa(0.035, 0.9, 0.035, x1e - 0.03, FT + k * hD + 0.45, zk, M.madeira); }
      K.barra(Q, T, [x1e - 0.03, yA0, zA0], [x1e - 0.03, yA0 + (yB0 - yA0) * tC, zA0 + (zB0 - zA0) * tC], 0.07, 0.05, M.madeira);
      Q.caixa(0.09, 1.05, 0.09, x1e - 0.03, FT + 0.52, zE + 0.08, M.madeiraEscura);   /* pilarete de arranque */

      /* ── ESTRUTURA DO TELHADO (à mostra por dentro) ── */
      const yCb = (x) => YR - RT - Math.abs(x), ySem = (x) => YR - 0.30 - Math.abs(x) - 0.113;   /* fundo dos caibros; eixo das empenas */
      [-2.7, -0.9, 0.9, 2.7].forEach((z) => {      /* TESOURAS de linha alta: empenas, linha alta, pendural, escoras */
        [-1, 1].forEach((s) => { K.barra(Q, T, [s * 3.45, ySem(3.45), z], [0, ySem(0), z], 0.06, 0.16, M.viga, [s * A, A, 0]); K.barra(Q, T, [0, 7.75, z], [s * 0.95, ySem(0.95), z], 0.06, 0.1, M.viga, [s * A, A, 0]); });
        K.barra(Q, T, [-1.82, 7.6, z], [1.82, 7.6, z], 0.06, 0.16, M.viga); K.barra(Q, T, [0, 7.52, z], [0, ySem(0) + 0.02, z], 0.07, 0.12, M.viga, [1, 0, 0]);
        Q.caixa(0.12, 0.015, 0.075, 0, 7.6, z, M.ferro); [-1, 1].forEach((s) => Q.caixa(0.1, 0.1, 0.075, s * 1.72, 7.6, z, M.ferro));   /* chapas de ligação */
      });
      [-1, 1].forEach((s) => [1.2, 2.5].forEach((x) => K.barra(Q, T, [s * x, yCb(x) - 0.08, -HD + 0.06], [s * x, yCb(x) - 0.08, HD - 0.06], 0.08, 0.16, M.viga)));   /* TERÇAS */
      K.barra(Q, T, [0, YR - RT - 0.1, -CH.zr], [0, YR - RT - 0.1, CH.zr], 0.08, 0.2, M.viga);                               /* CUMEEIRA */
      const zg = HD + CH.og, xe = HW + CH.ov, cb = (x) => YR - Math.abs(x) - 0.0707;
      [-1, 1].forEach((s) => {
        for (let z = -zg; z <= zg + 1e-6; z += zg / 10) { const xt = Math.max(0.04, Math.abs(z) - CH.zr); K.barra(Q, T, [s * xt, cb(xt), z], [s * xe, cb(xe), z], 0.05, 0.1, M.viga, [s * A, A, 0]); }   /* CAIBROS */
        for (let x = 0.15; x < xe; x += 0.33 * A) { const zl = Math.min(zg, CH.zr + x); K.barra(Q, T, [s * x, YR - x + 0.0177, -zl], [s * x, YR - x + 0.0177, zl], 0.05, 0.025, M.madeira, [s * A, A, 0]); }   /* RIPAS */
        K.barra(Q, T, [s * (xe + 0.012), YR - xe - 0.06, -zg - 0.02], [s * (xe + 0.012), YR - xe - 0.06, zg + 0.02], 0.025, 0.2, M.madeiraEscura);   /* TESTEIRA do beiral */
        [-1, 1].forEach((t) => {
          K.barra(Q, T, [s * 1.6, YR - 1.6 - 0.04, t * (zg + 0.013)], [s * xe, YR - xe - 0.04, t * (zg + 0.013)], 0.025, 0.2, M.madeiraEscura, [s * A, A, 0]);   /* testeira do oitão */
          K.barra(Q, T, [0, YR - 0.1, t * CH.zr], [s * 1.6, YR - 1.6 - 0.1, t * zg], 0.07, 0.14, M.viga);                       /* ESPIGÕES (tacaniça) */
        });
      });
      [-1, 1].forEach((t) => {   /* tacaniças (meias-águas nas pontas): caibros, ripas, testeira */
        for (let x = -1.2; x <= 1.2 + 1e-6; x += 0.4) { const zt = CH.zr + Math.abs(x) + 0.03; K.barra(Q, T, [x, YR - (zt - CH.zr) - 0.0707, t * zt], [x, YR - (zg - CH.zr) - 0.0707, t * zg], 0.05, 0.1, M.viga, [0, A, t * A]); }
        for (let z = CH.zr + 0.12; z < zg; z += 0.33 * A) { const xl = z - CH.zr; K.barra(Q, T, [-xl, YR - xl + 0.0177, t * z], [xl, YR - xl + 0.0177, t * z], 0.05, 0.025, M.madeira, [0, A, t * A]); }
        K.barra(Q, T, [-1.6, YR - 1.6 - 0.06, t * (zg + 0.012)], [1.6, YR - 1.6 - 0.06, t * (zg + 0.012)], 0.025, 0.2, M.madeiraEscura);
      });
      /* TELHAS (francesas) e capotes da cumeeira e dos espigões */
      const Yt = YR + 0.078;
      [-1, 1].forEach((s) => K.placa(Q, T, [[0, Yt, -CH.zr], [0, Yt, CH.zr], [s * 1.6, Yt - 1.6, zg], [s * xe, Yt - xe, zg], [s * xe, Yt - xe, -zg], [s * 1.6, Yt - 1.6, -zg]], [s * A, A, 0], [0, 0, 1], 0.03, M.telha));
      [-1, 1].forEach((t) => K.placa(Q, T, [[0, Yt, t * CH.zr], [-1.6, Yt - 1.6, t * zg], [1.6, Yt - 1.6, t * zg]], [0, A, t * A], [1, 0, 0], 0.03, M.telha));
      K.cilEntre(Q, T, [0, Yt + 0.01, -CH.zr - 0.05], [0, Yt + 0.01, CH.zr + 0.05], 0.085, M.telhaEsc, 10);
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => K.cilEntre(Q, T, [0, Yt + 0.01, t * CH.zr], [s * 1.62, Yt - 1.62 + 0.01, t * (zg + 0.02)], 0.075, M.telhaEsc, 10)));

      /* ── MÓVEIS DO TÉRREO ── */
      K.movel(Q, 1.2, FT, 0.95, 0, (S) => K.sofa(S, M)); K.tapete(Q, M, 1.2, FT, 2.4, 2.2, 1.5);
      Q.caixa(0.9, 0.04, 0.5, 1.2, FT + 0.42, 2.35, M.madeiraClara); [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]].forEach(([x, z]) => Q.caixa(0.04, 0.4, 0.04, 1.2 + x, FT + 0.2, 2.35 + z, M.madeiraClara));
      K.vasoPlanta(Q, M, 2.0, FT, 4.05, 1.2); K.vasoPlanta(Q, M, -0.6, FT, 4.05, 0.9); K.vasoPlanta(Q, M, 1.2, FT + 0.44, 2.35, 0.35);
      Q.caixa(0.4, 0.8, 1.2, 3.26, FT + 0.4, -0.2, M.madeiraClara); Q.caixa(0.02, 0.02, 0.02, 3.26, FT + 0.82, -0.2, M.preto);   /* aparador (encostado na parede, fora da saída da escada do porão) */
      /* cozinha */
      K.movel(Q, 2.3, FT, -xi + 0.3, 0, (S) => K.pia(S, M, 2.2, -0.2, 'pia')); K.movel(Q, 3.15, FT + 1.5, -xi + 0.17, 0, (S) => K.aereos(S, M, 0.6, 'aereo'));
      K.movel(Q, xi - 0.3, FT, -3.3, 3, (S) => K.fogao(S, M)); K.movel(Q, xi - 0.25, FT, -2.25, 3, (S) => K.paneleiro(S, M, 'paneleiro')); K.movel(Q, xi - 0.36, FT, -1.2, 3, (S) => K.geladeira(S, M, 'gel'));
      K.movel(Q, 1.9, FT, -1.2, 0, (S) => K.mesaCadeiras(S, M, 4)); K.tapete(Q, M, 2.3, FT, -3.55, 1.2, 0.5, M.tapete2);
      /* banheiro */
      K.movel(Q, -3.0, FT, -3.9, 0, (S) => K.box(S, M, 0.9, 0.9)); K.movel(Q, -xi + 0.33, FT, -2.75, 1, (S) => K.vasoSanitario(S, M)); K.movel(Q, -1.9, FT, -zi + 0.24, 0, (S) => K.piaBanheiro(S, M));
      Q.caixa(1.0, 2.0, 0.008, -2.98, FT + 1.0, -zi + 0.004, M.azulejo); Q.caixa(0.008, 2.0, 0.95, -xi + 0.004, FT + 1.0, -3.9, M.azulejo); Q.caixa(1.2, 0.5, 0.008, -1.9, FT + 0.97, -zi + 0.004, M.azulejo);
      Q.caixa(2.13, 0.006, 2.33, -2.4, FT + 0.003, -3.21, M.piso); K.tapete(Q, M, -2.75, FT + 0.006, -3.1, 0.6, 0.4, M.tapete2);
      K.movel(Q, -3.0, FT + 1.55, -2.08, 2, (S) => K.toalheiro(S, M));
      /* área de serviço */
      K.movel(Q, -0.9, FT, -zi + 0.31, 0, (S) => K.maquinaLavar(S, M)); K.movel(Q, -0.15, FT, -zi + 0.3, 0, (S) => K.tanque(S, M)); K.movel(Q, 0.3, FT, -3.05, 3, (S) => K.armUtensilios(S, M, 'arm:utensilios'));
      K.cesto(Q, M, -1.0, FT, -2.85); K.movel(Q, -0.45, 0, -3.4, 0, (S) => K.varalTeto(S, M, 1.3, 0.9, FS - 0.22));
      /* ── MÓVEIS DO SÓTÃO ── */
      K.movel(Q, 0, FS, -3.3, 0, (S) => K.cama(S, M, T)); K.criado(Q, M, -1.05, FS, -4.1); K.criado(Q, M, 1.05, FS, -4.1);
      K.tapete(Q, M, 0, FS, -1.75, 1.8, 0.9); K.movel(Q, 1.71, FS, 1.4, 3, (S) => K.roupeiro(S, M, 'roupeiro')); K.cesto(Q, M, 1.75, FS, 2.65);
      K.vasoPlanta(Q, M, -1.6, FS, -4.05, 0.9); K.vasoPlanta(Q, M, 0.9, FS, 4.05, 1.0); K.tapete(Q, M, -0.6, FS, 1.6, 1.4, 1.0, M.tapete2);
      Q.caixa(0.9, 0.42, 0.42, -1.0, FS + 0.21, 3.9, M.madeiraClara); Q.caixa(0.9, 0.04, 0.45, -1.0, FS + 0.44, 3.9, M.madeira);   /* baú */

      /* ── ELÉTRICA: lâmpadas incandescentes, interruptores, tomadas (eletroduto aparente) ── */
      const fios = FS - 0.22;
      K.pendente(Q, M, mb.sala, 1.2, fios, 2.3, 0.55); K.pendente(Q, M, mb.cozinha, 2.2, fios, -2.2, 0.55); K.plafon(Q, M, mb.banheiro, -2.4, fios, -3.2); K.plafon(Q, M, mb.servico, -0.35, fios, -3.4); [[1.2, 2.3], [2.2, -2.2], [-2.4, -3.2], [-0.35, -3.4]].forEach(([x, z]) => { const hc = z < 0 ? 0.2 : 0.115; Q.caixa(0.1, hc, 0.1, x, fios + hc / 2, z, M.madeira); });   /* [378ª] calço de madeira entre o forro e a luminária */
      [-0.9, 2.7].forEach((z) => K.pendente(Q, M, mb.sotao, 0, 7.52, z, 0.92));
      const ip = (x, y, z, ry, k, el) => K.interruptor(Q, T, M, x, y, z, false, ry, k, el);
      ip(-1.2, FT + 1.1, zi, Math.PI, 'sala', fios - FT - 1.16); ip(-xi, FT + 1.1, 4.0, Math.PI / 2, 'sotao', fios - FT - 1.16); ip(-xi, FS + 0.55, -0.8, Math.PI / 2, 'sotao', 0);
      ip(xi, FT + 1.1, 0.1, -Math.PI / 2, 'cozinha', fios - FT - 1.16); ip(-1.55, FT + 1.1, -2.0, 0, 'banheiro', fios - FT - 1.16); ip(0.4, FT + 1.1, -2.4, 0, 'servico', fios - FT - 1.16);
      const tp = (x, y, z, ry, el) => K.tomada(Q, M, x, y, z, ry, el);
      tp(2.2, FT + 0.3, zi, Math.PI, 0); tp(xi, FT + 0.3, 1.8, -Math.PI / 2, 0); tp(-xi, FT + 0.3, 0.38, Math.PI / 2, 0); tp(1.6, FT + 1.1, -zi, 0, fios - FT - 1.14); tp(3.0, FT + 1.1, -zi, 0, 0); tp(xi, FT + 0.3, -0.6, -Math.PI / 2, 0);
      tp(-1.55, FT + 1.1, -zi, 0, 0); tp(-0.5, FT + 1.1, -2.44 - 0.04, Math.PI, 0); tp(-1.2, FT + 0.5, -zi, 0, 0);
      tp(-xi, FS + 0.3, -3.0, Math.PI / 2, 0); tp(xi, FS + 0.3, -2.6, -Math.PI / 2, 0); tp(xi, FS + 0.3, 3.4, -Math.PI / 2, 0); tp(-xi, FS + 0.3, -1.6, Math.PI / 2, 0);
    });
  }

  /* ═══════════════════════════ CASA TÉRREA COM GARAGEM E JARDIM ═══════════════════════════ */
  /* corpo 10,0 × 8,0 m (x −5…5, z −4…4) + garagem 3,4 × 6,0 à direita (x 5…8,4, z −2…4); jardim na frente até z = 10 */
  const TE = { OX: -1.5, OZ: -3.0, W: 16.0, D: 15.0, H: 5.6, PD: 2.8, BASE: 0.3 };
  const TE_LUZ = { sala: [[-2.5, 2.9, 1.5]], cozinha: [[2.6, 2.9, -2.0]], banheiro: [[-0.4, 2.95, -2.6]], quarto: [[-3.0, 2.9, -2.2]], servico: [[3.9, 2.95, 1.8]], garagem: [[6.7, 2.9, 1.0]], jardim: [[-1.0, 2.6, 4.6]] };
  function terrea(P, c) {
    const T = c.T, K = C(), M = K.mats(c); K.setT(T); const mb = {}; Object.keys(TE_LUZ).forEach((k) => { mb[k] = K.matBulbo(c, k, ligado(c.obj, k)); });
    P.sub(TE.OX, 0, TE.OZ, {}, (Q) => {
      const B = TE.BASE, PD = TE.PD, Y1 = B + PD, e = 0.12, W2 = 5, D2 = 4, xi = W2 - e, zi = D2 - e;
      const fJ = (a, w, y0, h) => [a - w / 2 - 0.06, a + w / 2 + 0.06, y0, y0 + h + 0.06], fP = (a, w, h, y0) => [a - w / 2 - 0.07, a + w / 2 + 0.07, y0, y0 + h + 0.07];
      /* JARDIM: gramado, caminho de pedras, canteiros, árvore, cerca de madeira com portão, caixa de correio */
      Q.caixa(19.0, 0.02, 15.0, 1.5, 0.01, 3.0, M.grama);
      for (let z = 4.6; z < 10.4; z += 0.75) Q.caixa(1.1, 0.03, 0.6, -2.4 + Math.sin(z) * 0.15, 0.025, z, M.caminho);
      Q.caixa(3.2, 0.03, 6.4, 6.7, 0.025, 7.2, M.concreto);   /* entrada de carros */
      [[-6.5, 6.5, 3.0, 1.0], [1.6, 6.2, 2.2, 1.0], [-6.8, 0, 0.8, 7.0]].forEach(([x, z, w, d]) => { Q.caixa(w, 0.14, d, x, 0.07, z, M.terra); Q.caixa(w + 0.08, 0.16, 0.06, x, 0.08, z - d / 2, M.pedra); Q.caixa(w + 0.08, 0.16, 0.06, x, 0.08, z + d / 2, M.pedra);
        for (let i = 0; i < Math.round(w * d * 5); i++) { const px = x - w / 2 + 0.15 + ((i * 0.618) % 1) * (w - 0.3), pz = z - d / 2 + 0.15 + ((i * 0.377) % 1) * (d - 0.3), cr = [M.vermelho, M.amarelo, M.creme, M.tapete2][i % 4]; Q.cil(0.006, 0.006, 0.28, px, 0.28, pz, M.folha, { seg: 4 }); Q.esfera(0.045, px, 0.43, pz, cr, { seg: 6, segV: 4 }); Q.esfera(0.06, px + 0.03, 0.22, pz, M.folha2, { seg: 6, segV: 4, sy: 0.5 }); } });
      Q.cil(0.14, 0.2, 2.6, -5.5, 1.3, 8.6, M.madeiraEscura, { seg: 10 }); [[0, 3.4, 0, 1.5], [0.8, 3.0, 0.4, 1.0], [-0.7, 3.1, -0.3, 1.1], [0.1, 4.2, 0.2, 1.0]].forEach(([x, y, z, r]) => Q.esfera(r, -5.5 + x, y, 8.6 + z, M.folha, { seg: 12, segV: 8 }));
      const cerca = (x0, x1, z) => { for (let x = x0; x <= x1 + 1e-6; x += 0.18) Q.caixa(0.09, 1.0, 0.02, x, 0.5, z, M.branco); [0.25, 0.8].forEach((y) => Q.caixa(x1 - x0, 0.07, 0.03, (x0 + x1) / 2, y, z - 0.025, M.branco)); };
      cerca(-8.0, -3.3, 10.4); cerca(-1.5, 5.0, 10.4); [-3.3, -1.5].forEach((x) => Q.caixa(0.12, 1.2, 0.12, x, 0.6, 10.4, M.branco));
      Q.sub(-3.25, 0, 10.4, { movel: { chave: 'portao:jardim', tipo: 'porta', eixo: 'y', angulo: -1.5 } }, (F) => { for (let x = 0.08; x < 1.7; x += 0.18) F.caixa(0.09, 0.95, 0.02, x, 0.52, 0, M.branco); [0.25, 0.8].forEach((y) => F.caixa(1.66, 0.07, 0.03, 0.85, y, -0.025, M.branco)); K.barra(F, T, [0.1, 0.25, -0.03], [1.62, 0.8, -0.03], 0.03, 0.06, M.branco); });
      Q.cil(0.04, 0.04, 1.1, -4.0, 0.55, 10.2, M.madeiraEscura, { seg: 8 }); Q.caixa(0.28, 0.22, 0.42, -4.0, 1.2, 10.2, M.vermelho); Q.cil(0.14, 0.14, 0.42, -4.0, 1.3, 10.2, M.vermelho, { rx: Math.PI / 2, seg: 14, thetaL: Math.PI });
      K.plafon(Q, M, mb.jardim, -1.0, 2.65, 4.6); Q.cil(0.008, 0.008, 0.46, -1.0, 2.88, 4.6, M.eletroduto, { seg: 6 });
      /* BASE (radier) e piso */
      Q.caixa(2 * W2, B, 2 * D2, 0, B / 2, 0, M.concreto); Q.caixa(3.4, 0.1, 6.0, 6.7, 0.05, 1.0, M.concreto); Q.caixa(4.0, B, 1.6, -2.0, B / 2, D2 + 0.8, M.concreto);   /* varanda */
      [[0, 1], [0.5, 2]].forEach(([dz, k]) => Q.caixa(1.4, B / 2 * k, 0.3, -2.4, B / 4 * k, D2 + 1.75 - dz * 0, M.concreto));
      Q.caixa(2 * xi, 0.02, 2 * zi, 0, B + 0.01, 0, M.assoalho);
      /* PAREDES de tábua e mata-junta */
      const fr = [fP(-2.4, 0.9, 2.1, B), fJ(1.2, 1.6, B + 1.0, 1.2), fJ(-4.0, 1.2, B + 1.0, 1.2)];
      K.parede(Q, M.mataJunta, 'x', D2 - e / 2, -W2, W2, B, Y1, e, fr);
      K.parede(Q, M.mataJunta, 'x', -D2 + e / 2, -W2, W2, B, Y1, e, [fJ(-3.0, 1.4, B + 1.0, 1.2), fJ(-0.4, 0.6, B + 1.6, 0.6), fJ(2.6, 1.4, B + 1.2, 1.0)]);
      K.parede(Q, M.mataJunta, 'z', -W2 + e / 2, -D2, D2, B, Y1, e, [fJ(1.8, 1.2, B + 1.0, 1.2)]);
      K.parede(Q, M.mataJunta, 'z', W2 - e / 2, -D2, D2, B, Y1, e, [fP(1.8, 0.8, 2.1, B), fP(-2.6, 0.8, 2.1, B)]);
      K.porta(Q, T, M, 'x', D2 - e / 2, 1, -2.4, B, 0.9, 2.1, e, 'porta:entrada', { dobra: -1, vidro: true, cor: M.vermelho });
      K.janela(Q, T, M, 'x', D2 - e / 2, 1, 1.2, B + 1.0, 1.6, 1.2, e, { corVen: M.azul }); K.janela(Q, T, M, 'x', D2 - e / 2, 1, -4.0, B + 1.0, 1.2, 1.2, e, { corVen: M.azul });
      K.janela(Q, T, M, 'x', -D2 + e / 2, -1, -3.0, B + 1.0, 1.4, 1.2, e, { corVen: M.azul }); K.janela(Q, T, M, 'x', -D2 + e / 2, -1, -0.4, B + 1.6, 0.6, 0.6, e, { semVeneziana: true, pinazios: 0 }); K.janela(Q, T, M, 'x', -D2 + e / 2, -1, 2.6, B + 1.2, 1.4, 1.0, e, { corVen: M.azul });
      K.janela(Q, T, M, 'z', -W2 + e / 2, -1, 1.8, B + 1.0, 1.2, 1.2, e, { corVen: M.azul });
      K.porta(Q, T, M, 'z', W2 - e / 2, 1, 1.8, B, 0.8, 2.1, e, 'porta:garagem', { dobra: -1, almofadas: 1 }); K.porta(Q, T, M, 'z', W2 - e / 2, 1, -2.6, B, 0.8, 2.1, e, 'porta:cozinha-garagem', { dobra: 1, almofadas: 1, aberta: false });
      /* divisórias: quarto (x −5…−1,3; z −4…0), banheiro (x −1,3…0,6; z −4…−1,4), cozinha (x 0,6…5; z −4…0,4), área de serviço (x 3…5; z 0,4…3,4)? → área junto à garagem */
      const yT = Y1;
      K.parede(Q, M.mataJuntaInt, 'x', 0, -xi, -1.3, B, yT, 0.1, [fP(-2.0, 0.8, 2.1, B)]); K.parede(Q, M.mataJuntaInt, 'z', -1.3, -zi, 0, B, yT, 0.1, []);
      K.parede(Q, M.mataJuntaInt, 'x', -1.4, -1.3, 0.6, B, yT, 0.1, [fP(-0.35, 0.7, 2.1, B)]); K.parede(Q, M.mataJuntaInt, 'z', 0.6, -zi, -1.4, B, yT, 0.1, []);
      K.parede(Q, M.mataJuntaInt, 'x', 1.0, 3.0, xi, B, yT, 0.1, [fP(4.0, 0.8, 2.1, B)]); K.parede(Q, M.mataJuntaInt, 'z', 3.0, 1.0, zi, B, yT, 0.1, []);
      K.porta(Q, T, M, 'x', 0, 1, -2.0, B, 0.8, 2.1, 0.1, 'porta:quarto', { dobra: 1, almofadas: 1 }); K.porta(Q, T, M, 'x', -1.4, 1, -0.35, B, 0.7, 2.1, 0.1, 'porta:banheiro', { dobra: -1, almofadas: 1 });
      /* forro de madeira (tábuas) a 2,8 m */
      Q.caixa(2 * xi, 0.02, 2 * zi, 0, Y1 + 0.01, 0, M.tabuasInt);
      /* GARAGEM: paredes, portão basculante (abre pelo controle), lâmpada */
      const gx0 = W2, gx1 = W2 + 3.4, gz0 = -2.0, gz1 = 4.0;
      K.parede(Q, M.mataJunta, 'z', gx1 - e / 2, gz0, gz1, 0.1, Y1, e, [fJ(1.0, 1.0, 1.4, 0.6)]); K.parede(Q, M.mataJunta, 'x', gz0 + e / 2, gx0, gx1, 0.1, Y1, e, []);
      K.parede(Q, M.mataJunta, 'x', gz1 - e / 2, gx0, gx1, 0.1, Y1, e, [[gx0 + 0.3, gx1 - 0.3, 0.1, 0.1 + 2.3]]);
      Q.caixa(gx1 - gx0, 0.02, gz1 - gz0, (gx0 + gx1) / 2, Y1 + 0.01, (gz0 + gz1) / 2, M.tabuasInt);
      /* [369ª lote 9] "o portão da garagem deve abrir para fora (não para dentro) e ir se recolhendo até ficar na posição final": basculante de
         verdade — a parte de baixo sai para fora e sobe enquanto o alto da folha corre para dentro pelos trilhos; aberto, fica deitado sob o forro */
      Q.sub((gx0 + gx1) / 2, 0.1 + 2.3, gz1 - 0.08, { movel: { chave: 'portao:garagem', tipo: 'gaveta', curso: [0, 0, -2.3], dur: 3.2, rotulos: ['abrir o portão da garagem', 'fechar o portão da garagem'] } }, (R) => R.sub(0, 0, 0, { movel: { chave: 'portao:garagem', tipo: 'porta', eixo: 'x', angulo: -(Math.PI / 2 - 0.08), dur: 3.2 } }, (F) => {
        const w = gx1 - gx0 - 0.62; F.caixa(w, 2.28, 0.04, 0, -1.14, 0, M.portao); for (let i = 0; i < 9; i++) F.caixa(w - 0.04, 0.02, 0.05, 0, -0.12 - i * 0.25, 0.01, M.branco); F.caixa(0.3, 0.04, 0.05, 0, -2.0, 0.03, M.inox);
      }));
      Q.caixa(gx1 - gx0 - 0.4, 0.08, 0.1, (gx0 + gx1) / 2, 0.1 + 2.34, gz1 - 0.06, M.ferro); [-1, 1].forEach((k) => Q.caixa(0.04, 0.04, 2.6, (gx0 + gx1) / 2 + k * 1.3, 2.4, gz1 - 1.3, M.ferro));   /* trilhos */
      Q.caixa(0.35, 0.18, 0.5, (gx0 + gx1) / 2, Y1 - 0.12, gz1 - 2.8, M.branco); Q.cil(0.02, 0.02, 0.12, (gx0 + gx1) / 2, Y1 - 0.24, gz1 - 2.8, M.vermelho, { seg: 8 });   /* motor do portão */
      /* CONTROLE remoto pendurado ao lado da porta da garagem (E aciona o portão) */
      Q.sub(W2 + 0.07, B + 1.35, 2.5, { parte: 'controle366' }, (R) => { R.caixa(0.02, 0.2, 0.14, 0, 0, 0, M.madeiraEscura); R.caixa(0.03, 0.09, 0.045, 0.02, -0.02, 0, M.preto); R.cil(0.008, 0.008, 0.012, 0.037, -0.005, -0.01, M.vermelho, { rz: Math.PI / 2, seg: 8 }); R.cil(0.008, 0.008, 0.012, 0.037, -0.005, 0.01, M.azul, { rz: Math.PI / 2, seg: 8 }); R.cil(0.003, 0.003, 0.06, 0.01, 0.06, 0, M.cromo, { seg: 6 }); });
      /* carro estilizado não — fica a vaga com bicicleta e prateleira */
      Q.caixa(0.4, 0.03, 1.6, gx1 - 0.35, 1.4, 0, M.madeira); Q.caixa(0.4, 0.03, 1.6, gx1 - 0.35, 1.9, 0, M.madeira); Q.caixa(0.4, 0.03, 1.6, gx1 - 0.35, 0.6, 0, M.madeira);   /* [369ª lote 9] as prateleiras estavam giradas (1,6 m para fora da parede) */ [[-0.75], [0.75]].forEach(([dz]) => Q.caixa(0.4, 1.8, 0.03, gx1 - 0.35, 0.95, dz, M.madeira));
      [[-0.5, 1.415], [0.2, 1.415], [-0.2, 1.915]].forEach(([dz, y]) => Q.caixa(0.3, 0.14, 0.3, gx1 - 0.35, y + 0.07, dz, M.creme));
      [0.3, 1.5].forEach((dx) => Q.toro(0.32, 0.025, gx0 + 0.5 + dx * 0.0, 0.42, gz0 + 1.0 + dx, M.preto, { seg: 24 }));
      /* TELHADO de 4 águas (espigões e cumeeira) — corpo; a garagem tem meia-água */
      const ov = 0.6, inc = Math.tan(30 * Math.PI / 180), Yb = Y1 + 0.02, xr = W2 - D2;   /* cumeeira de −1 a 1 (x), 30° */
      const yPl = (d) => Yb + 0.2 + (D2 + ov - d) * inc;   /* altura do telhado a d do centro (para dentro do beiral) */
      const Ym = yPl(0), xe = W2 + ov, ze = D2 + ov;
      const nS = [0, Math.cos(Math.atan(inc)), Math.sin(Math.atan(inc))];
      [-1, 1].forEach((t) => K.placa(Q, T, [[-xr, Ym, 0], [xr, Ym, 0], [xe, yPl(ze), t * ze], [-xe, yPl(ze), t * ze]], [0, nS[1], t * nS[2]], [1, 0, 0], 0.03, M.telha));
      [-1, 1].forEach((s) => K.placa(Q, T, [[s * xr, Ym, 0], [s * xe, yPl(ze), ze], [s * xe, yPl(ze), -ze]], [s * nS[2], nS[1], 0], [0, 0, 1], 0.03, M.telha));
      K.cilEntre(Q, T, [-xr - 0.05, Ym + 0.02, 0], [xr + 0.05, Ym + 0.02, 0], 0.08, M.telhaEsc, 10);
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => K.cilEntre(Q, T, [s * xr, Ym + 0.02, 0], [s * (xe + 0.03), yPl(ze) + 0.02, t * (ze + 0.03)], 0.07, M.telhaEsc, 10)));
      /* estrutura (vista da garagem e pelos beirais): frechal, espigões, cumeeira, caibros e testeiras */
      Q.caixa(2 * W2, 0.15, 0.12, 0, Y1 + 0.095, D2 - 0.06, M.viga); Q.caixa(2 * W2, 0.15, 0.12, 0, Y1 + 0.095, -D2 + 0.06, M.viga); Q.caixa(0.12, 0.15, 2 * D2, W2 - 0.06, Y1 + 0.095, 0, M.viga); Q.caixa(0.12, 0.15, 2 * D2, -W2 + 0.06, Y1 + 0.095, 0, M.viga);
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => K.barra(Q, T, [s * xr, Ym - 0.12, 0], [s * xe, yPl(ze) - 0.12, t * ze], 0.07, 0.15, M.viga)));
      K.barra(Q, T, [-xr, Ym - 0.13, 0], [xr, Ym - 0.13, 0], 0.08, 0.18, M.viga);
      [-1, 1].forEach((t) => { K.barra(Q, T, [-xe, yPl(ze) - 0.07, t * (ze + 0.012)], [xe, yPl(ze) - 0.07, t * (ze + 0.012)], 0.025, 0.18, M.madeiraEscura); K.barra(Q, T, [t * (xe + 0.012), yPl(ze) - 0.07, -ze], [t * (xe + 0.012), yPl(ze) - 0.07, ze], 0.025, 0.18, M.madeiraEscura); });
      for (let x = -xe + 0.3; x < xe; x += 0.6) [-1, 1].forEach((t) => { const zl = Math.max(0, Math.abs(x) - xr); const zz = Math.min(ze, ze - zl + 0); if (Math.abs(x) > xr) { const zt = Math.abs(x) - xr; K.barra(Q, T, [x, yPl(zt) - 0.07, t * zt], [x, yPl(ze) - 0.07, t * ze], 0.05, 0.1, M.viga, [0, nS[1], t * nS[2]]); } else K.barra(Q, T, [x, Ym - 0.07, 0], [x, yPl(ze) - 0.07, t * zz], 0.05, 0.1, M.viga, [0, nS[1], t * nS[2]]); });
      /* garagem: meia-água encostada na casa */
      const gy0 = Y1 + 0.35, gy1 = Y1 + 0.05; K.placa(Q, T, [[gx0, gy0 + 0.05, gz0 - 0.4], [gx1 + 0.5, gy1 + 0.05, gz0 - 0.4], [gx1 + 0.5, gy1 + 0.05, gz1 + 0.5], [gx0, gy0 + 0.05, gz1 + 0.5]], [0.3 / 3.9, 1, 0].map((v, i, a) => v / Math.hypot(a[0], a[1])), [0, 0, 1], 0.03, M.telha);
      for (let z = gz0 - 0.3; z <= gz1 + 0.4; z += 0.6) K.barra(Q, T, [gx0, gy0 - 0.05, z], [gx1 + 0.5, gy1 - 0.05, z], 0.05, 0.1, M.viga);
      /* VARANDA da frente: pilares e cobertura plana de policarbonato */
      [-3.9, -0.1].forEach((x) => Q.caixa(0.12, PD, 0.12, x, B + PD / 2, D2 + 1.5, M.madeiraEscura)); Q.caixa(4.0, 0.15, 0.1, -2.0, Y1 - 0.1, D2 + 1.5, M.madeiraEscura); Q.caixa(4.0, 0.02, 1.7, -2.0, Y1 - 0.02, D2 + 0.8, M.vidro);
      /* ── MÓVEIS ── */
      const Fb = B + 0.02;
      K.movel(Q, -2.2, Fb, 0.9, 0, (S) => K.sofa(S, M)); K.tapete(Q, M, -2.2, Fb, 2.3, 2.4, 1.6); K.vasoPlanta(Q, M, -4.5, Fb, 3.5, 1.2); K.vasoPlanta(Q, M, 2.4, Fb, 3.6, 1.0);
      Q.caixa(1.8, 0.5, 0.4, -0.3, Fb + 0.25, 3.65, M.madeiraClara); Q.caixa(1.2, 0.7, 0.05, -0.3, Fb + 0.9, 3.75, M.preto);   /* rack e TV — [369ª lote 9] "ficou um móvel bem na entrada": saiu da frente da porta (x −2,4) */
      K.movel(Q, 2.6, Fb, -zi + 0.3, 0, (S) => K.pia(S, M, 2.4, 0, 'pia')); K.movel(Q, 2.6, Fb + 1.5, -zi + 0.17, 0, (S) => K.aereos(S, M, 2.4, 'aereo')); K.movel(Q, 1.0, Fb, -zi + 0.3, 0, (S) => K.fogao(S, M));
      K.movel(Q, 4.5, Fb, -0.6, 3, (S) => K.geladeira(S, M, 'gel')); K.movel(Q, 2.0, Fb, -1.6, 0, (S) => K.mesaCadeiras(S, M, 4)); K.movel(Q, xi - 0.25, Fb, -1.6, 3, (S) => K.paneleiro(S, M, 'paneleiro'));
      K.movel(Q, -3.2, Fb, -2.8, 0, (S) => K.cama(S, M, T)); K.criado(Q, M, -4.35, Fb, -3.6); K.criado(Q, M, -2.05, Fb, -3.6); K.movel(Q, -4.6, Fb, -0.9, 1, (S) => K.roupeiro(S, M, 'roupeiro')); K.tapete(Q, M, -3.2, Fb, -1.3, 1.8, 0.9); K.cesto(Q, M, -1.7, Fb, -0.4);
      K.movel(Q, 0.05, Fb, -zi + 0.33, 0, (S) => K.vasoSanitario(S, M)); K.movel(Q, -1.3 + 0.05 + 0.24, Fb, -2.15, 1, (S) => K.piaBanheiro(S, M)); K.movel(Q, -0.8, Fb, -zi + 0.45, 0, (S) => K.box(S, M, 0.85, 0.85));   /* [369ª lote 9] o box ficava bem na frente da porta do banheiro: foi para o canto do fundo */
      Q.caixa(1.9, 2.0, 0.008, -0.35, Fb + 1.0, -zi + 0.004, M.azulejoAzul); Q.caixa(1.86, 0.006, 2.55, -0.35, Fb + 0.003, -2.7, M.piso);
      K.movel(Q, 3.5, Fb, 3.55, 2, (S) => K.maquinaLavar(S, M)); K.movel(Q, 4.3, Fb, 3.55, 2, (S) => K.tanque(S, M)); K.movel(Q, 3.3, Fb, 1.6, 1, (S) => K.armUtensilios(S, M, 'arm:utensilios')); K.cesto(Q, M, 4.5, Fb, 2.2); K.movel(Q, 4.0, 0, 2.3, 0, (S) => K.varalTeto(S, M, 1.4, 0.8, Y1));
      /* elétrica */
      const fy = Y1;
      K.pendente(Q, M, mb.sala, -2.5, fy, 1.5, 0.45); K.pendente(Q, M, mb.cozinha, 2.6, fy, -2.0, 0.45); K.plafon(Q, M, mb.banheiro, -0.4, fy, -2.6); K.pendente(Q, M, mb.quarto, -3.0, fy, -2.2, 0.45); K.plafon(Q, M, mb.servico, 3.9, fy, 1.8); K.plafon(Q, M, mb.garagem, 6.7, fy, 1.0);
      const ip = (x, z, ry, k) => K.interruptor(Q, T, M, x, B + 1.1, z, false, ry, k, 0);
      ip(-1.7, zi, Math.PI, 'sala'); ip(-1.6, 0.05, 0, 'quarto'); ip(0.05, -1.35, 0, 'banheiro'); ip(0.65, -1.62, Math.PI / 2, 'cozinha'); ip(3.05, 3.0, Math.PI / 2, 'servico'); ip(W2 + 0.0, 2.3, Math.PI / 2, 'garagem'); ip(-3.0, D2, 0, 'jardim');
      [[-4.2, zi, Math.PI], [0.2, zi, Math.PI], [-xi, 0.6, Math.PI / 2], [1.8, -zi, 0], [3.6, -zi, 0], [-4.2, -zi, 0], [-1.5, -0.08, Math.PI], [0.2, -zi, 0], [xi, 3.2, -Math.PI / 2]].forEach(([x, z, ry], i) => K.tomada(Q, M, x, B + (i === 3 || i === 4 || i === 7 ? 1.1 : 0.3), z, ry, 0));
    });
  }

  /* ═════════════ luzes de verdade (uma por circuito) ═════════════ */
  const LUZES = { chale: { L: CH_LUZ, O: [CH.OX, CH.OZ] }, terrea: { L: TE_LUZ, O: [TE.OX, TE.OZ] } };
  function depois(g, c) {
    const eng = c.engine, T = c.T, o = c.obj; if (!eng || !o || c.wf) return;
    g.traverse((x) => { if (x.isMesh && x.material && x.material.userData && x.material.userData.circ366) { x.userData.semAssar = true; x.castShadow = false; } if (x.userData && /^(int366:|controle366)/.test(x.userData.parte || '')) x.traverse((y) => { y.userData.semAssar = true; }); });
    const Ls = eng._dynamicLights = eng._dynamicLights || []; for (let i = Ls.length - 1; i >= 0; i--) { const l = Ls[i]; if (l.userData && l.userData.casa366 && l.userData.ownerObjId === o.id) { if (l.parent) l.parent.remove(l); Ls.splice(i, 1); } }
    if (eng._config && eng._config.modoLuminarias3D === 'leve') return;
    const md = LUZES[(window.ObjDet && ObjDet.modeloDe ? ObjDet.modeloDe(o) : o.modelo) || 'chale'] || LUZES.chale; g.updateMatrixWorld(true);
    Object.keys(md.L).forEach((k) => { const ps = md.L[k], p = ps.reduce((a, q) => [a[0] + q[0] / ps.length, a[1] + q[1] / ps.length, a[2] + q[2] / ps.length], [0, 0, 0]);
      const luz = new T.PointLight(0xffc98a, 0, k === 'sotao' ? 9 : 6.5, 2); const v = new T.Vector3(p[0] + md.O[0], p[1], p[2] + md.O[1]); g.localToWorld(v); luz.position.copy(v);
      luz.userData = { ownerObjId: o.id, casa366: true, circ: k, semPick: true, _intensidadeOriginal: k === 'sotao' ? 2.6 : 1.8 }; luz.intensity = ligado(o, k) ? luz.userData._intensidadeOriginal : 0; luz.castShadow = false; eng.scene.add(luz); Ls.push(luz); });
  }
  /** acende/apaga um circuito sem refazer o objeto: bulbos (material do circuito), luz de verdade e a alavanca do interruptor */
  function alternar(o, k, raiz) {
    const L = Object.assign({}, o.luzes366 || {}); const novo = !ligado(o, k); L[k] = novo;
    if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, { luzes366: L }); else o.luzes366 = L;
    aplicar(o, k, novo, raiz); try { if (window.Utils && Utils.toast) Utils.toast((novo ? '💡 Acesa' : '🌑 Apagada') + ' a luz: ' + (CIRC_NOMES[k] || k), 1200); } catch (e) { /* ignora */ }
    try { const ac = new (window.AudioContext || window.webkitAudioContext)(), t = ac.currentTime, os = ac.createOscillator(), gn = ac.createGain(); os.type = 'square'; os.frequency.value = 2200; gn.gain.setValueAtTime(0.05, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); os.connect(gn); gn.connect(ac.destination); os.start(t); os.stop(t + 0.04); setTimeout(() => ac.close && ac.close(), 200); } catch (e) { /* ignora */ }
  }
  function grupoDe(o) { const E = window.View3D && View3D._engine; if (!E || !E._group) return null; let r = null; E._group.traverse((x) => { if (!r && x.userData && x.userData.pick && x.userData.pick.ref && x.userData.pick.ref.id === o.id) r = x; }); return r; }
  function aplicar(o, k, on, raiz) {
    const E = window.View3D && View3D._engine; if (!E) return; const g = raiz || grupoDe(o);
    (E._dynamicLights || []).forEach((l) => { if (l.userData && l.userData.casa366 && l.userData.ownerObjId === o.id && l.userData.circ === k) l.intensity = on ? l.userData._intensidadeOriginal : 0; });
    const vistos = new Set(); const vis = (root) => root && root.traverse((x) => { if (x.isMesh && x.material && x.material.userData && x.material.userData.circ366 === k && !vistos.has(x.material)) { vistos.add(x.material); x.material.emissiveIntensity = on ? 2.2 : 0; } if (x.userData && x.userData.parte === 'int366:' + k) x.rotation.x = on ? -0.25 : 0.25; });
    vis(g); if (E.scene) vis(E.scene);   /* malhas assadas/cópias */
  }
  const ehCasa = (o) => o && o.tipo === 'casa-madeira366';
  function portao(o) { const ab = Object.assign({}, o.abertos || {}), k = 'portao:garagem'; ab[k] = !ab[k]; if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, { abertos: ab }); else o.abertos = ab; try { Utils.toast(ab[k] ? '🔘 Controle: abrindo o portão da garagem' : '🔘 Controle: fechando o portão da garagem', 1500); } catch (e) { /* ignora */ } try { const ac = new (window.AudioContext || window.webkitAudioContext)(), t = ac.currentTime, os = ac.createOscillator(), gn = ac.createGain(); os.frequency.value = 1500; gn.gain.setValueAtTime(0.04, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); os.connect(gn); gn.connect(ac.destination); os.start(t); os.stop(t + 0.13); } catch (e) { /* ignora */ } }
  (function registrarE() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(registrarE, 700); return; } if (I._casa366) return; I._casa366 = true;
    I.registrar({ id: 'casa366-interruptor', prioridade: 25, alvo(m) { if (!ehCasa(m.obj) || !m.parte || m.dist > 3) return null; const mt = /^int366:(.+)$/.exec(m.parte); if (mt) { const k = mt[1]; return { rotulo: (ligado(m.obj, k) ? 'apagar' : 'acender') + ' a luz (' + (CIRC_NOMES[k] || k) + ')', executar: () => alternar(m.obj, k, m.raiz) }; } if (m.parte === 'controle366') return { rotulo: '🔘 apertar o controle do portão da garagem', executar: () => portao(m.obj) }; return null; } });
  })();
  /* limpa as luzes de casas apagadas do mapa */
  setInterval(() => { const E = window.View3D && View3D._engine; if (!E || !E._dynamicLights || !E.mapData) return; const ids = new Set((E.mapData.objects || []).map((o) => o.id)); for (let i = E._dynamicLights.length - 1; i >= 0; i--) { const l = E._dynamicLights[i]; if (l.userData && l.userData.casa366 && !ids.has(l.userData.ownerObjId)) { if (l.parent) l.parent.remove(l); E._dynamicLights.splice(i, 1); } } }, 3000);

  /* ═════════════ painel ═════════════ */
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (!pn.isConnected || !pn.dataset.entityId) return; const dono = (window.View3D && View3D._container && View3D._container.contains(pn)) ? View3D : window.MapView, map = dono && dono._map, o = map && (map.objects || []).find((x) => String(x.id) === pn.dataset.entityId);
      const l0 = pn.querySelector(':scope .cm366-linha'); if (!ehCasa(o)) { if (l0) l0.remove(); return; } const md = (window.ObjDet && ObjDet.modeloDe ? ObjDet.modeloDe(o) : o.modelo) || 'chale'; if (l0 && l0.dataset.md === md) return; if (l0) l0.remove();
      const lin = document.createElement('div'); lin.className = 'cm366-linha'; lin.dataset.md = md; lin.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:4px 8px 0;font-size:12px;';
      const circs = Object.keys((LUZES[md] || LUZES.chale).L); lin.innerHTML = '<span title="Liga e desliga cada circuito (também com E no interruptor)">💡</span>' + circs.map((k) => '<button type="button" class="btn sm" data-c="' + k + '">' + (ligado(o, k) ? '💡 ' : '⚫ ') + (CIRC_NOMES[k] || k) + '</button>').join('') + (md === 'terrea' ? '<button type="button" class="btn sm" data-p="1" title="Como o controle remoto pendurado ao lado da porta da garagem">🔘 Controle do portão</button>' : '') + '<button type="button" class="btn sm" data-e="1" title="Modo estudo: construções da Antiguidade até hoje, o chalé e a tesoura do telhado">🔬 Estudo das construções</button>';
      lin.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { alternar(o, b.dataset.c); b.textContent = (ligado(o, b.dataset.c) ? '💡 ' : '⚫ ') + (CIRC_NOMES[b.dataset.c] || b.dataset.c); } if (b.dataset.p) portao(o); if (b.dataset.e && window.EstudoConstrucoes366) EstudoConstrucoes366.abrir(); });
      ['pointerdown', 'mousedown', 'keydown'].forEach((t) => lin.addEventListener(t, (e) => e.stopPropagation()));
      const ref = pn.firstElementChild; if (ref && ref.nextSibling) pn.insertBefore(lin, ref.nextSibling); else pn.appendChild(lin);
    });
  }
  setInterval(painel, 700); if (window.AoPainel332) { try { AoPainel332(painel); } catch (e) { /* ignora */ } }

  /* ═════════════ registro ═════════════ */
  (function registrar(n) {
    const CC = window.CatalogoCasa; if (!CC || !CC.reg || !window.ObjDet || !C() || !window.ObjCategorias) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (ObjDet.REG['casa-madeira366']) return;
    const LC = ObjCategorias.CATEGORIAS; if (LC && !LC.some((q) => q.id === 'construcoes')) { const i = LC.findIndex((q) => q.id === 'outros'); LC.splice(i >= 0 ? i : LC.length, 0, { id: 'construcoes', label: 'Construções — casas detalhadas e grandes obras da história', cor: '#b45309', icone: '🏛️' }); }
    CC.reg('casa-madeira366', { rotulo: 'Casa de madeira detalhada (chalé com porão e sótão; casa térrea com garagem e jardim)', icone: '🏡', cat: 'construcoes', naoApoio: true, semEmpilhar: true, modelos: {
      chale: { rotulo: 'Chalé de madeira — porão de pedra, varanda, sala, cozinha, banheiro, área de serviço, escada junto à parede e sótão com o telhado à mostra (7,2 × 9 m)', info: 'Tesouras de linha alta, terças, cumeeira, caibros, ripas, frechal, testeiras e espigões das tacaniças à mostra no sótão; lâmpadas incandescentes com interruptores (E) e tomadas', w: CH_W, d: CH_D, h: CH_H, semProto353: true, build: chale, depois },
      terrea: { rotulo: 'Casa térrea de madeira com garagem (portão com controle), 4 águas e jardim (10 × 8 m + garagem)', info: 'Tábua e mata-junta, telhado de 4 águas com espigões, sala, cozinha, quarto, banheiro, área de serviço, garagem com portão basculante (controle remoto ao lado da porta) e jardim com canteiros, árvore, cerca e portão', w: TE.W, d: TE.D, h: TE.H, semProto353: true, build: terrea, depois },
    } });
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('casa-madeira366', 'construcoes'); } catch (e) { /* ignora */ }
    try { if (window.ObjDocs && ObjDocs.registrar) ObjDocs.registrar('casa-madeira366', { r: 'Casa de madeira detalhada: chalé (porão, térreo, sótão com a estrutura do telhado à mostra) e casa térrea com garagem e jardim.', u: 'Entre pela porta (E abre/fecha), suba a escada junto à parede; E nos interruptores acende as lâmpadas; na casa térrea, E no controle ao lado da porta da garagem abre o portão. 🔬 Estudo das construções no painel.' }); } catch (e) { /* ignora */ }
  })(0);
  window.CasasModelos366 = { CH, TE, chale, terrea, alternar, portao, ligado, LUZES, painel };
})();
