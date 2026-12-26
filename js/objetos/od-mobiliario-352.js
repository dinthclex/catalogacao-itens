/* =====================================================================================================================
 * js/objetos/od-mobiliario-352.js — [352ª rodada, 18/11/2026] NOVOS MÓVEIS (medidas do usuário + fotos) e PILHAS como objetos.
 *
 * Pedidos (literais, resumidos só onde são listas de medidas):
 *   • "Nova mesa: Tampo: 90 × 60 × 3 cm. Embaixo, das bordas para o centro, entra 6,4 cm (laterais e frente) e 8,5 cm (fundo) e sobe 1 cm; a
 *     partir daí, a parte de baixo continua com 2 cm de espessura. Altura do topo do tampo ao chão: 73 cm. Lateral: 45,1 × 67,7 × 2,5 cm, com 2
 *     pés reguláveis, ajustados para a lateral de MDF ficar a 1,3 cm do chão. Entre a lateral e o tampo há 1 cm de vão, preso por duas peças de
 *     5 × 2,5 × 1 cm a 0,8 cm da ponta de cima da lateral de MDF. Tábua horizontal de baixo: 28,9 cm de altura, de lateral a lateral, 1 cm para
 *     dentro do fundo das laterais. Juntando duas mesas pelo lado de 90 cm: duas tábuas de 10 × 1,5 × 33 cm embaixo do tampo, no fundo, a 2,9 cm
 *     da lateral (cada uma do seu lado). Calha de alumínio em U embaixo das mesas juntas (para os cabos): 68,8 cm de comprimento, abas verticais
 *     de 5,5 cm, fundo de 15,5 cm e uma dobra horizontal de 1,5 cm que prende embaixo da mesa. Divisória removível em T invertido, que encaixa nas
 *     tábuas embaixo dos dois tampos juntos, no vão: parte horizontal 12 × 2,5 cm; parte vertical 34 × 1,5 cm; comprimento 90,2 cm; de cada lado
 *     da parte vertical, 3 rasgos (retângulos com as pontas em semicírculo) de 5,8 × 3 cm, a 1,1 cm um do outro; 4 pinos de madeira embaixo, com
 *     os centros a 2,8 cm e a 7,8 cm das bordas de baixo da parte horizontal; parte horizontal presa na vertical com 2 parafusos a 10 cm de cada
 *     ponta." Fotos: grupos de 4 mesas, tampo de carvalho claro, laterais pretas.
 *   • "Novo armário: 150 × 80,1 × 30 cm (a caixa acima do chão), elevado 7,3 cm. Todas as tábuas com 1,9 cm. 4 compartimentos; a prateleira do
 *     meio a 51,2 cm do chão. Dois pés em forma de tora 'achatada'." (foto: estante baixa de madeira, 2 × 2 nichos)
 *   • "Nova mesa 2: tampo redondo de 179,3 cm de diâmetro e 5,5 cm de espessura; altura do topo ao chão 75 cm. Sem pernas: uma coluna quadrada
 *     de 48,3 cm de lado. Degraus da base: 69,2 × 69,2 × 3,7 cm no chão e, em cima, 57,8 × 57,8 × 3,7 cm."
 *   • "Novo armário 2: lateral 197 × 45,2 × 1,9 cm; portas 187,6 × 54,5 × 1,9 cm; prateleiras 54 × 42 × 1,9 cm; do topo das prateleiras ao
 *     chão (incluindo o fundo e o topo do armário): 9; 81,9; 119,6; 156,6; 194,5 cm." (fotos: 2 portas creme, laterais de madeira, dobradiça piano)
 *   • "Pilhas: as AAA (usadas no controle do projetor) devem ser objetos do cenário. Pesquise modelos, tipos, formatos e medidas de pilhas e
 *     implemente outros modelos."
 *
 * O que faz:
 *   MESA 37 (tipo 'mesa', 3 modelos): sozinha; "conjunto de 2" (duas mesas de frente, juntas pelo lado de 90 cm, com o vão de 12,2 cm onde
 *     encaixa a divisória, as 2 tábuas de junção, a calha em U parafusada embaixo das tábuas e a divisória em T); "conjunto de 4" (dois
 *     conjuntos de 2 lado a lado, como nas fotos). A divisória é REMOVÍVEL: E / duplo clique nela a levanta e tira (e encaixa de volta);
 *     no painel, "Divisória encaixada" e "Calha de cabos". Medidas montadas exatamente como pedidas (ver as contas nos comentários).
 *   ARMÁRIO DE MADEIRA 5 (tipo 'armario'): estante baixa 150 × 30 × 87,4 cm (caixa de 80,1 cm a 7,3 cm do chão) com 4 nichos e 2 pés de tora
 *     achatada. ARMÁRIO DE MADEIRA 6: 113,7 × 45,2 × 197 cm, 2 portas creme com dobradiça piano (abrem com E), divisória no meio e as
 *     prateleiras nas alturas pedidas. MESA 38: redonda Ø 179,3 cm em coluna quadrada de 48,3 cm sobre a base de 2 degraus.
 *   PILHA (tipo 'pilha', novo): 13 modelos com as medidas das normas (IEC 60086 / ANSI C18): AAAA, AAA, AA, C, D, N, 9 V, 4,5 V quadrada,
 *     CR2032, CR2025, LR44, 18650, CR123A — corpo com rótulo de marca fictícia ("Voltara"), polo + saliente, polo − liso; a pilha pode ficar
 *     em pé ou deitada (botão no painel). O CONTROLE REMOTO do projetor usa pilhas de verdade: "tirar as pilhas" põe 2 pilhas AAA no cenário,
 *     ao lado do controle (com a carga que tinham); "colocar 2 pilhas" usa as 2 pilhas AAA mais próximas do controle que estiverem no mapa
 *     (até 3 m) e, sem nenhuma, põe 2 novas (window.Pilhas352.soltar / pegar, chamados por js/objecttypes/projetor-controle-350.js).
 * Convenções do ObjDet: frente = +z local (quem usa), base em y = 0, x = largura, z = profundidade; esticando, as peças acompanham.
 * Pesquisa: assets/pesquisas/pesquisa-170-*.md. JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, REG = OD.REG, TAU = Math.PI * 2;
  function addModelos(tipo, modelos) { const d = REG[tipo]; if (!d) return false; Object.assign(d.modelos, modelos); return true; }
  /* caixa por cantos (x0..x1, y0..y1, z0..z1) em metros NOMINAIS → escala do objeto (sx, sy, sz) */
  function escala(P, c, w0, h0, d0) {
    const sx = c.W / w0, sy = c.H / h0, sz = c.D / d0;
    const box = (x0, x1, y0, y1, z0, z1, mat, o) => { const w = Math.abs(x1 - x0) * sx, h = Math.abs(y1 - y0) * sy, d = Math.abs(z1 - z0) * sz; if (!(w > 1e-5 && h > 1e-5 && d > 1e-5)) return; P.caixa(w, h, d, (x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, Object.assign({ semArred: true }, o || {})); };
    return { box, sx, sy, sz };
  }

  // ═══════════════════════════════ MESA 37 (90 × 60 × 73 cm) ═══════════════════════════════
  /* Contas (cm, y do chão):
   *   tampo: topo 73; a borda de 3 cm (y 70–73) ocupa 6,4 cm nas laterais e na frente e 8,5 cm no fundo; no miolo, 2 cm (y 71–73).
   *   lateral 67,7 × 45,1 × 2,5: 70 (baixo da borda) − 1 (vão) − 67,7 = 1,3 cm do chão ✓ (os 2 pés reguláveis ocupam esses 1,3 cm);
   *     fica 1 cm para dentro da borda do tampo (x de 41,5 a 44 do centro) e com o fundo a 11,5 cm do fundo do tampo (estimado pela foto:
   *     deixa as tábuas de junção — 10,4 cm sob cada tampo — passarem atrás dela).
   *   calços 5 (z) × 2,5 (x) × 1 (y) entre a lateral e o tampo, a 0,8 cm de cada ponta de cima da lateral.
   *   tábua de baixo (saia): 28,9 de altura, de lateral a lateral, 1 cm para dentro do fundo das laterais; espessura 1,5 cm (estimada).
   *   junção: vão de 12,2 cm entre os tampos (a aba de 12 cm da divisória + 1 mm de folga de cada lado); tábuas 10 (x) × 1,5 (y) × 33 (z),
   *     a 2,9 cm da face de dentro da lateral (x de 28,6 a 38,6), topo em 70 (rente ao baixo da borda), atravessando o vão.
   *   divisória: aba 90,2 × 12 × 2,5 apoiada nas tábuas (y 70–72,5, 5 mm abaixo do tampo), parte vertical 90,2 × 34 × 1,5 (y 72,5–106,5);
   *     pinos Ø 8 mm com os centros a 7,8 cm das pontas e a 2,8 cm das bordas da aba (caem dentro das tábuas: 37,3 cm do centro ∈ 28,6–38,6 ✓);
   *     2 parafusos a 10 cm de cada ponta. Rasgos: 3 de cada lado (perto de cada ponta), 5,8 × 3 cm com as pontas em semicírculo, 1,1 cm
   *     entre eles, numa fileira na altura da mão (pegadores para tirar a divisória) — a posição exata não foi dada: estimada.
   *   calha em U: 68,8 de comprimento, fundo 15,5, abas 5,5, dobras de 1,5 cm parafusadas embaixo das tábuas (y 68,5), chapa de 1,5 mm. */
  const M37 = { w: 0.90, d: 0.60, h: 0.73 }, G37 = 0.122;
  function mesa37Uma(P, K, B, cz, s, cores, xc, recuo) {
    xc = xc || 0; recuo = Number.isFinite(recuo) ? Math.max(0.02, Math.min(0.14, recuo)) : 0.115;   /* [353ª] recuo da lateral (do fundo do tampo) ajustável no painel */
    const Z = (z) => cz + s * z, bz = (x0, x1, y0, y1, z0, z1, mat, o) => B.box(x0, x1, y0, y1, Math.min(Z(z0), Z(z1)), Math.max(Z(z0), Z(z1)), mat, o);
    const tampo = cores.tampo, lat = cores.lat, metal = K.metal(0x8f949a, 0.35), borr = K.borracha(0x111214);
    /* tampo: miolo de 2 cm + borda de 3 cm (faixas de 1 cm por baixo) */
    bz(-0.45, 0.45, 0.71, 0.73, -0.30, 0.30, tampo);
    bz(-0.45, -0.386, 0.70, 0.71, -0.30, 0.30, tampo); bz(0.386, 0.45, 0.70, 0.71, -0.30, 0.30, tampo);
    bz(-0.386, 0.386, 0.70, 0.71, 0.236, 0.30, tampo); bz(-0.386, 0.386, 0.70, 0.71, -0.30, -0.215, tampo);
    const zB = -0.30 + recuo, zF = zB + 0.451;   /* lateral: fundo a 11,5 cm do fundo do tampo (padrão; obj.recuoLateral353) */
    [-1, 1].forEach((k) => {
      const x0 = k > 0 ? 0.415 : -0.44, x1 = k > 0 ? 0.44 : -0.415;
      bz(x0, x1, 0.013, 0.69, zB, zF, lat, { tinta: true });                                   /* lateral de MDF */
      bz(x0, x1, 0.69, 0.70, zB + 0.008, zB + 0.058, lat, { tinta: true }); bz(x0, x1, 0.69, 0.70, zF - 0.058, zF - 0.008, lat, { tinta: true });   /* calços */
      [zB + 0.05, zF - 0.05].forEach((z) => {                                                  /* pés reguláveis (sapata + rosca) */
        P.cil(0.017 * B.sx, 0.018 * B.sx, 0.005 * B.sy, (xc + k * 0.4275) * B.sx, 0.0025 * B.sy, Z(z) * B.sz, borr, { seg: 14 });
        P.cil(0.004 * B.sx, 0.004 * B.sx, 0.008 * B.sy, (xc + k * 0.4275) * B.sx, 0.009 * B.sy, Z(z) * B.sz, metal, { seg: 8 });
      });
    });
    bz(-0.415, 0.415, 0.401, 0.69, zB + 0.01, zB + 0.025, lat, { tinta: true });                /* saia (tábua de baixo) */
  }
  function juncao37(P, K, B, xc, obj) {
    const X = (x) => xc + x, bx = (x0, x1, y0, y1, z0, z1, mat, o) => B.box(X(x0), X(x1), y0, y1, z0, z1, mat, o);
    const tabua = K.madeira(0xc8b08a, 'mdf'), alu = K.metal(0xc3c7cc, 0.32);
    [-1, 1].forEach((k) => bx(k > 0 ? 0.286 : -0.386, k > 0 ? 0.386 : -0.286, 0.685, 0.70, -0.165, 0.165, tabua));   /* tábuas de junção */
    if (obj.semCalha352 !== true) {   /* calha em U parafusada embaixo das tábuas */
      const e = 0.0015, L = 0.344;
      bx(-L, L, 0.630, 0.630 + e, -0.0775, 0.0775, alu);
      [-1, 1].forEach((k) => { bx(-L, L, 0.630, 0.685, k * 0.0775 - e / 2, k * 0.0775 + e / 2, alu); bx(-L, L, 0.685 - e, 0.685, k > 0 ? 0.0775 : -0.0925, k > 0 ? 0.0925 : -0.0775, alu); });
      [-1, 1].forEach((k) => [-1, 1].forEach((j) => P.cil(0.004 * B.sx, 0.004 * B.sx, 0.002 * B.sy, X(k * 0.32) * B.sx, 0.6835 * B.sy, j * 0.085 * B.sz, K.cromo(), { seg: 8 })));   /* parafusos das dobras */
    }
    if (obj.semDivisoria352 === true) return;
    const idxDiv = xc > 0 ? 1 : xc < 0 ? 0 : 2;
    if (obj.divSem358 && obj.divSem358[idxDiv]) return;   /* [358ª] a divisória desta junção foi tirada (virou objeto avulso ou está na mão) */
    /* divisória em T invertido — parte móvel: E / duplo clique levanta e tira (curso de 45 cm para cima) */
    P.sub(X(0) * B.sx, 0, 0, { parte: 'divisoria352', movel: { chave: 'divisoria352:' + idxDiv, tipo: 'gaveta', curso: [0, 0.45, 0], dur: 0.9, rotulos: ['tirar a divisória (levantar)', 'encaixar a divisória'] } }, (Q) => desenharDivisoria37(Q, K, obj, B.sx, B.sy, B.sz));
  }
  /** [358ª] a divisória em T (a mesma peça no conjunto e no objeto avulso 'divisoria-mesa37' — js/objetos/mesa37-358.js) */
  function desenharDivisoria37(Q, K, obj, sx0, sy0, sz0) {
    {
      /* [354ª] "Sobre a mesa 37, sobre a divisória em 'T', aquelas aberturas ficam da parte horizontal do 'T', não na parte vertical, como está
         atualmente. Ficam 3 aberturas em cada lado da parte vertical do 'T', posicionadas no centro da extensão da divisória. Sua cor é preta.
         [...] O objetivo dessas aberturas é para passar os cabos que ficam na calha metálica embaixo" — a parte vertical ficou lisa; os 6 rasgos
         (5,8 × 3 cm, pontas em semicírculo, 1,1 cm entre eles) atravessam a ABA (12 × 2,5 cm), 3 de cada lado da parte vertical, no meio do
         comprimento; divisória preta (como nas fotos). Os 4 pinos de madeira continuam a 2,8 cm da borda comprida e a 7,8 cm das pontas. */
      const mad = K.madeira(obj.corDivisoria354 ? parseInt(String(obj.corDivisoria354).slice(1), 16) : 0x1b1b1d, 'mdf'), sx = sx0, sy = sy0, sz = sz0;
      const T = Q.T, Lh = 0.451 * sx, y0 = 0.725 * sy, y1 = 1.065 * sy, abaW = 0.06 * sz, vE = 0.0075 * sz;
      Q.caixa(0.902 * sx, y1 - y0, 0.015 * sz, 0, (y0 + y1) / 2, 0, mad, { semArred: true });       /* parte vertical (lisa) */
      const aba = new T.Shape(); aba.moveTo(-Lh, -abaW); aba.lineTo(Lh, -abaW); aba.lineTo(Lh, abaW); aba.lineTo(-Lh, abaW); aba.closePath();
      const rw = 0.058 * sx, rh = 0.03 * sz, r = rh / 2, gap = 0.011 * sx, zc = vE + (abaW - vE) / 2;
      [-1, 1].forEach((k) => { for (let i = -1; i <= 1; i++) {
        const cx = i * (rw + gap), cy = k * zc, p = new T.Path();
        p.moveTo(cx - rw / 2 + r, cy - r); p.lineTo(cx + rw / 2 - r, cy - r); p.absarc(cx + rw / 2 - r, cy, r, -Math.PI / 2, Math.PI / 2, false); p.lineTo(cx - rw / 2 + r, cy + r); p.absarc(cx - rw / 2 + r, cy, r, Math.PI / 2, Math.PI * 1.5, false);
        aba.holes.push(p); } });
      Q.extrudar(aba, 0.025 * sy, 0, 0.7125 * sy, 0, mad, { curva: 10, rx: -Math.PI / 2 });   /* aba (parte horizontal) com os rasgos */
      void y0;
      [-1, 1].forEach((k) => [-1, 1].forEach((j) => Q.cil(0.004 * sx, 0.004 * sx, 0.012 * sy, k * (0.451 - 0.078) * sx, 0.694 * sy, j * (0.06 - 0.028) * sz, K.madeira(0xb08a5a), { seg: 8 })));   /* 4 pinos */
      [-1, 1].forEach((k) => Q.cil(0.005 * sx, 0.005 * sx, 0.001 * sy, k * (0.451 - 0.10) * sx, 0.6995 * sy, 0, K.cromo(), { seg: 10 }));   /* cabeças dos 2 parafusos */
    }
  }
  function mesa37(P, c, n) {   /* n = 1 (sozinha) | 2 (conjunto de 2) | 4 (conjunto de 4) */
    const { K, obj } = c, W0 = n === 4 ? 1.8 : 0.9, D0 = n === 1 ? 0.6 : 1.2 + G37, B = escala(P, c, W0, M37.h, D0);
    const cores = { tampo: K.madeira(0xd2b48a), lat: K.madeira(c.cor || 0x1c1c1e, 'mdf') };
    const xs = n === 4 ? [-0.45, 0.45] : [0];
    xs.forEach((xc) => {
      const B2 = { sx: B.sx, sy: B.sy, sz: B.sz, box: (x0, x1, y0, y1, z0, z1, mat, o) => B.box(xc + x0, xc + x1, y0, y1, z0, z1, mat, o) };
      const rec = obj.recuoLateral353 != null && obj.recuoLateral353 !== '' ? +obj.recuoLateral353 : NaN;
      if (n === 1) mesa37Uma(P, K, B2, 0, 1, cores, xc, rec);
      else { mesa37Uma(P, K, B2, 0.30 + G37 / 2, 1, cores, xc, rec); mesa37Uma(P, K, B2, -(0.30 + G37 / 2), -1, cores, xc, rec); juncao37(P, K, B, xc, obj); }
    });
  }

  // ═══════════════════════════════ MESA 38 — redonda em coluna ═══════════════════════════════
  const M38 = { w: 1.793, d: 1.793, h: 0.75 };
  function mesa38(P, c) {
    const { K } = c, sx = c.W / M38.w, sy = c.H / M38.h, sz = c.D / M38.d, base = K.pintado(c.cor || 0xe6e3dc);
    const topo = P.cil(1, 1, 0.055 * sy, 0, (0.75 - 0.0275) * sy, 0, K.madeira(0xd8c09a), { seg: 64, sx: 0.8965 * sx, sz: 0.8965 * sz });
    void topo;
    P.caixa(0.483 * sx, (0.695 - 0.074) * sy, 0.483 * sz, 0, (0.074 + 0.695) / 2 * sy, 0, base, { tinta: true, semArred: true });   /* coluna quadrada */
    P.caixa(0.578 * sx, 0.037 * sy, 0.578 * sz, 0, 0.0555 * sy, 0, base, { tinta: true, semArred: true });   /* degrau de cima */
    P.caixa(0.692 * sx, 0.037 * sy, 0.692 * sz, 0, 0.0185 * sy, 0, base, { tinta: true, semArred: true });   /* degrau do chão */
  }

  // ═══════════════════════════════ ARMÁRIO DE MADEIRA 5 — estante baixa 2 × 2 ═══════════════════════════════
  const A5 = { w: 1.50, d: 0.30, h: 0.874 };
  function armario5(P, c) {
    const { K } = c, B = escala(P, c, A5.w, A5.h, A5.d), mad = K.madeira(c.cor || 0xb98a5a), tora = K.madeira(0x7a5230), e = 0.019;
    B.box(-0.75, -0.731, 0.073, 0.874, -0.15, 0.15, mad, { tinta: true }); B.box(0.731, 0.75, 0.073, 0.874, -0.15, 0.15, mad, { tinta: true });   /* laterais */
    B.box(-0.731, 0.731, 0.073, 0.073 + e, -0.15, 0.15, mad, { tinta: true }); B.box(-0.731, 0.731, 0.874 - e, 0.874, -0.15, 0.15, mad, { tinta: true });   /* fundo e tampo */
    B.box(-0.731, 0.731, 0.512 - e, 0.512, -0.15, 0.15, mad, { tinta: true });             /* prateleira do meio: topo a 51,2 cm do chão */
    B.box(-e / 2, e / 2, 0.073 + e, 0.874 - e, -0.15, 0.15, mad, { tinta: true });          /* divisória do meio (4 nichos) */
    B.box(-0.731, 0.731, 0.073 + e, 0.874 - e, -0.15, -0.147, K.madeira(0x9a7048, 'mdf'));  /* fundo de 3 mm */
    /* 2 pés de tora "achatada": cilindro deitado no sentido da profundidade, achatado na altura (7,3 cm) */
    [-1, 1].forEach((k) => P.cil(0.055 * B.sx, 0.055 * B.sx, 0.30 * B.sz, k * 0.56 * B.sx, 0.0365 * B.sy, 0, tora, { rx: Math.PI / 2, sz: 0.0365 / 0.055 * B.sy / B.sx, seg: 18 }));
  }

  // ═══════════════════════════════ ARMÁRIO DE MADEIRA 6 — 2 portas, dobradiça piano ═══════════════════════════════
  /* largura = 2 laterais + 2 vãos de 54 (prateleiras) + divisória do meio = 1,9 × 3 + 108 = 113,7 cm; portas de 54,5 embutidas entre as
     laterais (folga de 3 mm); prateleiras de 42 cm atrás das portas (45,2 − 1,9 da porta − 1,3 do fundo); topos a 9 / 81,9 / 119,6 / 156,6 /
     194,5 cm; portas de 187,6 cm do baixo do fundo (7,1) até 194,7 cm. */
  const A6 = { w: 1.137, d: 0.452, h: 1.97 };
  function armario6(P, c) {
    const { K } = c, B = escala(P, c, A6.w, A6.h, A6.d), lat = K.madeira(0xa0703f), creme = K.pintado(c.cor || 0xeee8d6), e = 0.019;
    const xL = A6.w / 2, zF = A6.d / 2, zB = -A6.d / 2;
    B.box(-xL, -xL + e, 0, 1.97, zB, zF, lat); B.box(xL - e, xL, 0, 1.97, zB, zF, lat);             /* laterais 197 × 45,2 */
    B.box(-xL + e, xL - e, 0, 0.071, zF - 0.04, zF - 0.022, lat);                                   /* rodapé */
    B.box(-xL + e, xL - e, 0.09 - e, 1.97 - 0.025, zB, zB + 0.006, K.madeira(0x9a7048, 'mdf'));     /* fundo de 6 mm */
    [0.09, 1.945].forEach((yt) => B.box(-xL + e, xL - e, yt - e, yt, zB + 0.006, zF - e - 0.001, creme, { tinta: true }));   /* fundo e tampo do armário */
    B.box(-e / 2, e / 2, 0.09, 1.945 - e, zB + 0.006, zF - e - 0.002, creme, { tinta: true });     /* divisória do meio */
    [0.819, 1.196, 1.566].forEach((yt) => [-1, 1].forEach((k) => B.box(k > 0 ? e / 2 : -xL + e, k > 0 ? xL - e : -e / 2, yt - e, yt, zF - e - 0.004 - 0.42, zF - e - 0.004, creme, { tinta: true })));   /* prateleiras 54 × 42 */
    /* portas: giram na dobradiça piano (contínua) presa na lateral */
    const wP = 0.545, hP = 1.876, y0P = 0.071;
    [-1, 1].forEach((k, i) => {
      const hx = k * (xL - e - 0.0015);   /* eixo da dobradiça, rente à face de dentro da lateral */
      P.sub(hx * B.sx, 0, zF * B.sz, { movel: { chave: 'porta:' + i, tipo: 'porta', eixo: 'y', angulo: (k < 0 ? -1 : 1) * 100 * Math.PI / 180 } }, (Q) => {
        const cx = -k * wP / 2;
        Q.caixa(wP * B.sx, hP * B.sy, e * B.sz, cx * B.sx, (y0P + hP / 2) * B.sy, -e / 2 * B.sz, creme, { tinta: true, r: 0.001 });
        Q.cil(0.004 * B.sx, 0.004 * B.sx, hP * B.sy, 0, (y0P + hP / 2) * B.sy, 0.001 * B.sz, K.metal(0xb5b9be, 0.3), { seg: 8 });   /* dobradiça piano */
        Q.cil(0.015 * B.sx, 0.012 * B.sx, 0.022 * B.sz, -k * (wP - 0.04) * B.sx, 1.05 * B.sy, 0.011 * B.sz, K.metal(0x8f949a, 0.3), { rx: Math.PI / 2, seg: 14 });   /* puxador redondo */
      });
    });
  }

  addModelos('mesa', {
    real_mesa37: { rotulo: 'Mesa 37 — 90 × 60 cm, tampo de 3 cm com rebaixo, laterais de MDF preto em pés reguláveis', info: 'Topo a 73 cm; laterais 45,1 × 67,7 × 2,5 cm a 1,3 cm do chão; saia de 28,9 cm', w: M37.w, d: M37.d, h: M37.h, build: (P, c) => mesa37(P, c, 1) },
    real_mesa37_par: { rotulo: 'Mesa 37 — conjunto de 2 (juntas pelo lado de 90 cm) com calha de cabos e divisória em T removível', info: 'Vão de 12,2 cm entre os tampos; tábuas de junção 10 × 1,5 × 33 cm; calha em U de 68,8 cm', w: M37.w, d: 1.2 + G37, h: M37.h, build: (P, c) => mesa37(P, c, 2), juncao352: true },
    real_mesa37_quad: { rotulo: 'Mesa 37 — conjunto de 4 (2 + 2) com calhas e divisórias', info: '180 × 132,2 cm', w: 1.8, d: 1.2 + G37, h: M37.h, build: (P, c) => mesa37(P, c, 4), juncao352: true },
    real_mesa38: { rotulo: 'Mesa 38 — redonda Ø 179,3 cm, tampo de 5,5 cm, coluna quadrada de 48,3 cm e base de 2 degraus', info: 'Topo a 75 cm; degraus 69,2 e 57,8 cm (3,7 cm cada)', w: M38.w, d: M38.d, h: M38.h, build: mesa38 },
  });
  addModelos('armario', {
    real_madeira5: { rotulo: 'Armário de madeira 5 (estante baixa) — 150 × 30 × 80,1 cm a 7,3 cm do chão, 4 nichos, pés de tora', info: 'Tábuas de 1,9 cm; prateleira do meio a 51,2 cm', w: A5.w, d: A5.d, h: A5.h, build: armario5 },
    real_madeira6: { rotulo: 'Armário de madeira 6 — 2 portas creme com dobradiça piano, 113,7 × 45,2 × 197 cm', info: 'Prateleiras 54 × 42 cm; topos a 9 / 81,9 / 119,6 / 156,6 / 194,5 cm', w: A6.w, d: A6.d, h: A6.h, build: armario6 },
  });
  /* painel da Mesa 37 (conjuntos): divisória e calha */
  (function () {
    const d = REG.mesa; if (!d) return;
    const h0 = d.painelExtra, w0 = d.wireExtra, eh = (obj) => { const m = d.modelos[OD.modeloDe(obj)]; return !!(m && m.juncao352); }, eh37 = (obj) => /^real_mesa37/.test(OD.modeloDe(obj) || '');
    d.painelExtra = (obj) => {
      let prev = h0 ? (h0(obj) || '') : '';
      /* [353ª] as duas medidas que foram estimadas pelas fotos ficam ajustáveis */
      if (eh37(obj)) prev += '<div class="map-panel-section"><div class="map-panel-section-title">📐 Medidas estimadas (Mesa 37)</div>'
        + '<label class="map-panel-field" title="Do fundo do tampo até o fundo da lateral de MDF (padrão 11,5 cm, estimado pela foto)"><span>Recuo da lateral (cm)</span><input type="number" id="od353-recuo" min="2" max="14" step="0.1" value="' + (obj.recuoLateral353 != null ? Math.round(obj.recuoLateral353 * 1000) / 10 : 11.5) + '"></label>'
        + '</div>';   /* [354ª] os rasgos foram para a aba da divisória (no meio do comprimento): o campo "Rasgos: distância do topo" saiu */
      if (!eh(obj)) return prev;
      return prev + '<div class="map-panel-section"><div class="map-panel-section-title">🪵 Junção das mesas</div>'
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Divisória em T invertido encaixada no vão (no 3D: E / duplo clique nela tira e põe de volta)"><input type="checkbox" id="od352-div" style="width:auto"' + (obj.semDivisoria352 ? '' : ' checked') + '><span>Divisória encaixada</span></label>'
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Calha de alumínio em U parafusada embaixo das tábuas de junção, para os cabos"><input type="checkbox" id="od352-calha" style="width:auto"' + (obj.semCalha352 ? '' : ' checked') + '><span>Calha de cabos</span></label></div>';
    };
    d.wireExtra = (panel, obj, ctx, salvar) => {
      if (w0) w0(panel, obj, ctx, salvar);
      [['#od353-recuo', 'recuoLateral353'], ['#od353-rasgos', 'rasgosTopo353']].forEach(([q, k]) => { const e = panel.querySelector(q); if (e) e.addEventListener('change', () => { const v = parseFloat(String(e.value).replace(',', '.')); salvar({ [k]: Number.isFinite(v) ? v / 100 : undefined }); }); });
      if (!eh(obj)) return;
      const a = panel.querySelector('#od352-div'), b = panel.querySelector('#od352-calha');
      if (a) a.addEventListener('change', () => salvar({ semDivisoria352: a.checked ? undefined : true }));
      if (b) b.addEventListener('change', () => salvar({ semCalha352: b.checked ? undefined : true }));
    };
  })();

  // ═══════════════════════════════ PILHAS ═══════════════════════════════
  /* Medidas (mm) — IEC 60086-2 / ANSI C18.1M: Ø × altura; 9 V e 4,5 V: largura × profundidade × altura. cor = faixa do rótulo. */
  const PIL = {
    aaa: { nome: 'AAA (palito) — LR03, 1,5 V', d: 10.5, h: 44.5, nub: [3.8, 0.8], cor: '#1f6feb', v: '1,5 V', iec: 'LR03' },
    aa: { nome: 'AA (pequena) — LR6, 1,5 V', d: 14.5, h: 50.5, nub: [5.5, 1.0], cor: '#d97706', v: '1,5 V', iec: 'LR6' },
    c: { nome: 'C (média) — LR14, 1,5 V', d: 26.2, h: 50.0, nub: [7.5, 1.5], cor: '#16a34a', v: '1,5 V', iec: 'LR14' },
    d: { nome: 'D (grande) — LR20, 1,5 V', d: 34.2, h: 61.5, nub: [9.5, 1.5], cor: '#b91c1c', v: '1,5 V', iec: 'LR20' },
    aaaa: { nome: 'AAAA — LR61, 1,5 V (canetas, apontadores laser)', d: 8.3, h: 42.5, nub: [3.0, 0.6], cor: '#7c3aed', v: '1,5 V', iec: 'LR61' },
    n: { nome: 'N — LR1, 1,5 V', d: 12.0, h: 30.2, nub: [4.0, 0.8], cor: '#0891b2', v: '1,5 V', iec: 'LR1' },
    v9: { nome: '9 V (bateria quadrada) — 6LR61', caixa: [26.5, 17.5, 48.5], cor: '#334155', v: '9 V', iec: '6LR61' },
    v45: { nome: '4,5 V quadrada (lanterna) — 3LR12', caixa: [62, 22, 67], cor: '#ca8a04', v: '4,5 V', iec: '3LR12' },
    cr2032: { nome: 'CR2032 (moeda de lítio) — 3 V', d: 20.0, h: 3.2, moeda: true, v: '3 V', iec: 'CR2032' },
    cr2025: { nome: 'CR2025 (moeda de lítio) — 3 V', d: 20.0, h: 2.5, moeda: true, v: '3 V', iec: 'CR2025' },
    lr44: { nome: 'LR44 / AG13 (botão alcalina) — 1,5 V', d: 11.6, h: 5.4, moeda: true, v: '1,5 V', iec: 'LR44' },
    li18650: { nome: '18650 (íon-lítio recarregável) — 3,6 V', d: 18.6, h: 65.2, nub: [7.0, 0.8], cor: '#0f766e', v: '3,7 V', iec: 'INR18650' },
    cr123a: { nome: 'CR123A (lítio, câmeras e lanternas) — 3 V', d: 17.0, h: 34.5, nub: [6.0, 0.9], cor: '#111827', v: '3 V', iec: 'CR17345' },
  };
  function texRotulo(K, id, p) {
    return K.textura('pilha352_' + id, (g, w, h) => {
      g.fillStyle = '#16181b'; g.fillRect(0, 0, w, h);
      g.fillStyle = p.cor || '#1f6feb'; g.fillRect(0, h * 0.0, w, h * 0.38);                       /* faixa colorida (perto do polo +) */
      g.fillStyle = '#c9cdd2'; g.fillRect(0, h * 0.38, w, h * 0.03);
      g.fillStyle = '#ffffff'; g.font = 'bold ' + Math.round(h * 0.2) + 'px Arial, sans-serif'; g.textBaseline = 'middle';
      for (let k = 0; k < 2; k++) { const x0 = k * w / 2 + 8; g.fillText('VOLTARA', x0, h * 0.62); g.font = Math.round(h * 0.13) + 'px Arial, sans-serif'; g.fillText((p.iec || '') + ' · ' + (p.v || ''), x0, h * 0.84); g.font = 'bold ' + Math.round(h * 0.2) + 'px Arial, sans-serif'; g.fillText('+', x0, h * 0.19); }
    }, 256, 128, { roughness: 0.4, metalness: 0.15 });
  }
  function pilha(P, c, id) {
    const { K, W, H, D } = c, p = PIL[id], aco = K.metal(0xc3c7cc, 0.25), preto = K.plastico(0x1b1d20);
    if (p.caixa) {   /* 9 V / 4,5 V: caixa com os terminais em cima */
      const [w0, d0, h0] = p.caixa.map((v) => v / 1000), sx = W / w0, sy = H / h0, sz = D / d0;
      P.caixa(W, H * 0.94, D, 0, H * 0.47, 0, K.textura('pilha352_cx_' + id, (g, w, h) => { g.fillStyle = '#16181b'; g.fillRect(0, 0, w, h); g.fillStyle = p.cor; g.fillRect(0, 0, w, h * 0.35); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.fillText('VOLTARA', 14, h * 0.6); g.font = '22px Arial'; g.fillText(p.iec + ' · ' + p.v, 14, h * 0.82); }, 256, 128), { r: 0.002 });
      P.caixa(W * 0.98, H * 0.06, D * 0.98, 0, H * 0.97, 0, preto, { r: 0.001 });
      if (id === 'v9') { P.cil(0.0029 * sx, 0.0029 * sx, 0.004 * sy, -0.00635 * sx, H + 0.002 * sy, 0, aco, { seg: 6 }); P.cil(0.0042 * sx, 0.0042 * sx, 0.004 * sy, 0.00635 * sx, H + 0.002 * sy, 0, aco, { seg: 10 }); }   /* snap macho / fêmea (12,7 mm entre eles) */
      else { P.caixa(0.006 * sx, 0.022 * sy, 0.0005, -0.015 * sx, H + 0.011 * sy, 0, K.metal(0xc8a24a, 0.3)); P.caixa(0.006 * sx, 0.03 * sy, 0.0005, 0.015 * sx, H + 0.015 * sy, 0, K.metal(0xc8a24a, 0.3)); }   /* lingüetas de latão (curta +, comprida −) */
      return;
    }
    if (p.moeda) {   /* moeda / botão: + é a face de cima (maior), − o "copinho" embaixo */
      P.cil(W / 2, W / 2, H * 0.82, 0, H * 0.59, 0, aco, { seg: 32 });
      P.cil(W / 2 * 0.86, W / 2 * 0.86, H * 0.18, 0, H * 0.09, 0, K.metal(0xa9adb3, 0.3), { seg: 28 });
      P.caixa(W * 0.5, 0.0002, W * 0.12, 0, H + 0.0001, 0, K.plastico(0x5b6067));   /* gravação do +/código na face */
      return;
    }
    /* cilíndrica: em pé (altura = comprimento) ou deitada (largura = comprimento) */
    const deitada = W > H * 1.2, L = deitada ? W : H, R = (deitada ? H : W) / 2, nubR = Math.min(R * 0.6, p.nub[0] / 2000), nubH = Math.min(L * 0.05, p.nub[1] / 1000), corpo = L - nubH;
    const rot = texRotulo(K, id, p);
    const em = (fn) => deitada ? P.sub(0, R, 0, { rz: -Math.PI / 2 }, fn) : fn(P, 0);
    em((Q) => {
      const y0 = deitada ? 0 : 0, yc = (v) => deitada ? v - L / 2 : v;   /* deitada: eixo y do sub = comprimento, centro no meio */
      Q.cil(R, R, corpo * 0.96, 0, yc(corpo * 0.5), 0, rot, { seg: 28, aberto: true, ry: Math.PI });   /* rótulo (lado) */
      Q.cil(R * 0.98, R * 0.98, corpo * 0.02, 0, yc(corpo * 0.01), 0, aco, { seg: 24 });               /* polo − (fundo liso) */
      Q.cil(R * 0.97, R * 0.97, corpo * 0.02, 0, yc(corpo * 0.99), 0, aco, { seg: 24 });               /* tampa de cima */
      Q.cil(nubR, nubR, nubH, 0, yc(corpo + nubH / 2), 0, aco, { seg: 16 });                           /* polo + saliente */
      void y0;
    });
  }
  const modelosPilha = {};
  Object.keys(PIL).forEach((id) => {
    const p = PIL[id]; let w, d, h;
    if (p.caixa) { [w, d, h] = p.caixa.map((v) => v / 1000); } else { w = d = p.d / 1000; h = p.h / 1000; }
    modelosPilha[id] = { rotulo: 'Pilha ' + p.nome, info: p.caixa ? p.caixa.join(' × ') + ' mm' : 'Ø ' + String(p.d).replace('.', ',') + ' × ' + String(p.h).replace('.', ',') + ' mm', w, d, h, build: (P, c) => pilha(P, c, id), pilha352: id };
  });
  OD.registrar('pilha', { padrao: 'aaa', rotulo: 'Pilha / bateria (AAA, AA, C, D, 9 V, moeda…)', icone: '🔋', modelos: modelosPilha });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('pilha', 'escritorio');
  (function () {   /* painel: deitar / pôr em pé */
    const d = REG.pilha; if (!d) return;
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + (PIL[OD.modeloDe(obj)] && !PIL[OD.modeloDe(obj)].caixa && !PIL[OD.modeloDe(obj)].moeda
      ? '<div class="map-panel-section"><div class="map-panel-section-title">🔋 Pilha</div><button type="button" class="btn sm" id="od352-deitar">↔️ Deitar / pôr em pé</button>'
        + (obj.carga352 != null ? '<div style="font-size:12px;opacity:.8">Carga: ' + Math.round(+obj.carga352) + ' %</div>' : '') + '</div>' : '');
    d.wireExtra = (panel, obj, ctx, salvar) => {
      if (w0) w0(panel, obj, ctx, salvar);
      const b = panel.querySelector('#od352-deitar'); if (!b) return;
      b.addEventListener('click', () => { const m = d.modelos[OD.modeloDe(obj)], W = +obj.largura || m.w, H = +obj.altura || m.h; const dei = W > H * 1.2; salvar(dei ? { largura: m.w, profundidade: m.d, altura: m.h } : { largura: m.h, profundidade: m.w, altura: m.w }); });
    };
  })();

  /* ── pilhas de verdade no controle remoto do projetor ── */
  const mapas = () => { const L = []; [window.View3D && View3D._map, window.MapView && MapView._map].forEach((m) => { if (m && L.indexOf(m) < 0) L.push(m); }); return L; };
  function refazer3D(objs) { try { const V = window.View3D, e = V && V._engine; if (!e || !V._map) return; objs.forEach((o) => { const oo = (V._map.objects || []).find((x) => x.id === o.id); if (oo) e.rebuildObjectIncremental(oo); else e.rebuildObjectIncremental(o); }); } catch (err) { /* ignora */ } }
  function salvarMapa(m) { try { const V = window.View3D; if (V && V._map === m && V._saveMap) V._saveMap('pilhas'); else if (window.MapView && MapView._map === m && MapView._saveMap) MapView._saveMap('pilhas'); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { /* ignora */ } }
  /** tira n pilhas do aparelho e as põe no cenário, ao lado dele (deitadas, com a carga que tinham) */
  function soltar(aparelho, n, modelo, carga) {
    const m = mapas()[0]; if (!m || !aparelho) return [];
    const p = PIL[modelo || 'aaa'], L = p.h / 1000, Dm = p.d / 1000, a = aparelho.angulo || 0, cs = Math.cos(a), sn = Math.sin(a), novos = [];
    for (let i = 0; i < (n || 2); i++) {
      const dx = 0.07 + i * (Dm + 0.004), x = aparelho.x + dx * cs, y = aparelho.y + dx * sn;
      const extra = { modelo: modelo || 'aaa', largura: L, profundidade: Dm, altura: Dm, angulo: a + Math.PI / 2, elevacao: aparelho.elevacao, piso: aparelho.piso || 0, carga352: carga != null ? carga : 100, origem352: aparelho.id };
      let o = null;
      if (window.Mapping && Mapping.addObject) o = Mapping.addObject(m, x, y, 'pilha', extra);
      if (!o || !o.id) { o = Object.assign({ id: (window.Utils && Utils.uid) ? Utils.uid('obj') : 'obj' + Date.now() + i, x, y, tipo: 'pilha' }, extra); (m.objects = m.objects || []).push(o); }
      novos.push(o);
    }
    refazer3D(novos); salvarMapa(m); return novos;
  }
  /** pega n pilhas do modelo no mapa, as mais próximas do aparelho (até 3 m); devolve { n, carga } (a menor carga entre elas) */
  function pegar(aparelho, n, modelo) {
    const m = mapas()[0]; if (!m || !aparelho) return { n: 0 };
    const cand = (m.objects || []).filter((o) => o.tipo === 'pilha' && (o.modelo || 'aaa') === (modelo || 'aaa') && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(o, aparelho) : (o.piso || 0) === (aparelho.piso || 0)))
      .map((o) => ({ o, d: Math.hypot(o.x - aparelho.x, o.y - aparelho.y) })).filter((x) => x.d <= 3).sort((a, b) => a.d - b.d).slice(0, n || 2);
    if (cand.length < (n || 2)) return { n: 0, faltam: (n || 2) - cand.length };
    const ids = new Set(cand.map((x) => x.o.id)), carga = Math.min.apply(null, cand.map((x) => (x.o.carga352 != null ? +x.o.carga352 : 100)));
    mapas().forEach((mm) => { mm.objects = (mm.objects || []).filter((o) => !ids.has(o.id)); });
    try { const V = window.View3D, e = V && V._engine; if (e && e._group) { const fora = e._group.children.filter((g) => { let s = false; g.traverse((x) => { const pk = x.userData && x.userData.pick; if (pk && pk.ref && ids.has(pk.ref.id)) s = true; }); return s; }); fora.forEach((g) => e._group.remove(g)); e._pickMeshes = (e._pickMeshes || []).filter((x) => !(x.userData && x.userData.pick && x.userData.pick.ref && ids.has(x.userData.pick.ref.id))); e.pickables = (e.pickables || []).filter((p) => !(p && p.ref && ids.has(p.ref.id))); } } catch (err) { /* ignora */ }
    salvarMapa(m); return { n: cand.length, carga };
  }
  window.Pilhas352 = { PIL, soltar, pegar, mesa37, desenharDivisoria37 /* [358ª] */, mesa38, armario5, armario6, M37, M38, A5, A6, G37 };
})();
