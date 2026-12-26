/* =====================================================================================================================
 * js/objetos/armas-antigas-364j.js — [364ª rodada, lote J, 13/12/2026] CANHÃO, BALA DE CANHÃO E ARMAS DE GUERRA DA ANTIGUIDADE (window.Armas364).
 *
 * Pedido (verbatim): "Sobre um novo objeto, canhão. Deve ter o objeto canhão e o objeto bala de canhão. Deve ser funcional. Pesquise sobre a
 * história das armas de guerra e combate, os impasses, problemas e soluções. Pesquise sobre outras armas de guerra usadas na antiguidade e
 * implemente como objetos à parte no catálogo. Faça o modo estudo como os objetos televisão de tubo e carro. Faça diversos modelos conforme os
 * que existem."
 *
 * Objetos (cada um no catálogo):
 *   'canhao364'       — bombarda medieval (aduelas de ferro com aros), colubrina, canhão de campanha de bronze de 12 libras, canhão naval
 *                       em carreta de 4 rodízios, obus e morteiro. FUNCIONAL: E no canhão → limpar/carregar (pólvora + bucha + bala) →
 *                       socar → escorvar → disparar (pavio); mirar ±5° (elevação) e girar ±5°. A bala sai pela boca com a velocidade da
 *                       carga, voa com gravidade e ARRASTO do ar, ricocheteia no chão (tiro rasante), rola e PARA — vira um objeto bala no
 *                       mapa, que pode ser pego e recarregado. Nuvem de fumaça branca da pólvora negra, clarão, estampido e RECUO (a
 *                       carreta anda para trás). Bate em veículos, tanques e estruturas (dano). Granada oca explode.
 *   'bala-canhao364'  — balas de ferro de 6, 12 e 24 libras, pedra de bombarda, bala encadeada, granada oca com espoleta, lata de metralha
 *                       e pilha piramidal. E pega a bala (vai para a mão); com ela na mão, E na boca do canhão carrega.
 *   'catapulta364'    — mangonel de torção (feixe de cordas torcidas, braço com colher): armar e disparar uma pedra.
 *   'trabuco364'      — trabuco de contrapeso (funda na ponta do braço): armar e disparar (o contrapeso cai, o braço gira, a funda solta).
 *   'balista364'      — balista e escorpião (arco de torção, dardo): armar (catraca) e disparar o dardo quase reto.
 *   'ariete364'       — aríete coberto (tronco com ponta de ferro pendurado em correntes sob um telhado sobre rodas): golpear.
 *   'torre-cerco364'  — torre de cerco de madeira sobre rodas com ponte levadiça (E abre a ponte).
 *   'armas-mao364'    — armas de mão: gládio, espada longa, lança, machado de guerra, maça, arco longo com aljava, besta, funda e escudos.
 * Modo estudo (📖 Documentação → 🔬 Modo estudo, no estilo do da TV de tubo/carro: abas, controles, animação, texto, roteiro guiado):
 *   história das armas (linha do tempo), como o canhão funciona (corte animado do carregamento ao disparo), balística (trajetória com e sem
 *   ar, alcance), recuo (quantidade de movimento), máquinas de cerco (torção × contrapeso × tensão, energia) e impasses/problemas/soluções.
 * Pesquisa: assets/pesquisas/canhao-armas-antigas-364.md (nota 235). JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), G = 9.81;
  const V3 = () => window.View3D, OD = () => window.ObjDet;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2200 }); } catch (e) { /* ignora */ } };
  const gravar = (o, patch) => { try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); else Object.assign(o, patch); } catch (e) { Object.assign(o, patch); } };
  const mt = (m) => { if (m && m.userData) m.userData.manterTextura = true; return m; };
  const f1 = (v, n) => String(Math.round(v * Math.pow(10, n || 0)) / Math.pow(10, n || 0)).replace('.', ',');

  /* ═════════════════════ BALAS (dados físicos) ═════════════════════ */
  /* massa (kg), diâmetro (m), Cd; libra francesa/inglesa ≈ 0,45 kg; ferro fundido 7 200 kg/m³ */
  const BALAS = {
    ferro6: { rot: 'Bala de ferro de 6 libras (Ø 9,3 cm, 2,7 kg)', m: 2.72, d: 0.093, cor: 0x2b2b2b },
    ferro12: { rot: 'Bala de ferro de 12 libras (Ø 11,7 cm, 5,4 kg)', m: 5.44, d: 0.117, cor: 0x2b2b2b },
    ferro24: { rot: 'Bala de ferro de 24 libras (Ø 14,7 cm, 10,9 kg)', m: 10.9, d: 0.147, cor: 0x2b2b2b },
    pedra: { rot: 'Pedra de bombarda (granito, Ø 40 cm, 90 kg)', m: 90, d: 0.4, cor: 0x8b8a85, pedra: true },
    encadeada: { rot: 'Bala encadeada (2 meias-balas e corrente — para cortar velame)', m: 5.6, d: 0.117, cor: 0x2b2b2b, corrente: true },
    granada: { rot: 'Granada oca com espoleta (explode ao cair)', m: 3.6, d: 0.117, cor: 0x1f1f1f, explode: true },
    metralha: { rot: 'Lata de metralha (balins de chumbo)', m: 5.0, d: 0.115, cor: 0x9ca3af, lata: true },
    pilha: { rot: 'Pilha piramidal de 20 balas de 12 libras', m: 109, d: 0.117, cor: 0x2b2b2b, pilha: true },
  };
  /* ═════════════════════ CANHÕES ═════════════════════ */
  const CANHOES = {
    bombarda: { rot: 'Bombarda medieval (séc. XV, aduelas de ferro forjado com aros, cama de madeira) — 2,6 m', L: 2.6, cal: 0.4, bala: 'pedra', carga: 18, v0: 150, mat: 'ferro', carreta: 'cama', elev: [0, 0.18] },
    colubrina: { rot: 'Colubrina (séc. XVI, bronze, cano longo e calibre pequeno) — 3,6 m', L: 3.4, cal: 0.093, bala: 'ferro6', carga: 2.5, v0: 420, mat: 'bronze', carreta: 'campanha', elev: [-0.05, 0.3] },
    campanha12: { rot: 'Canhão de campanha de bronze de 12 libras (séc. XIX, alma lisa, carreta de flecha) — 1,9 m', L: 1.9, cal: 0.117, bala: 'ferro12', carga: 1.1, v0: 440, mat: 'bronze', carreta: 'campanha', elev: [-0.08, 0.3] },
    naval24: { rot: 'Canhão naval de ferro de 24 libras (carreta de 4 rodízios, retranca) — 2,9 m', L: 2.9, cal: 0.147, bala: 'ferro24', carga: 3.6, v0: 450, mat: 'ferro', carreta: 'naval', elev: [-0.1, 0.2] },
    obus: { rot: 'Obus de campanha (cano curto com câmara, tiro curvo) — 1,3 m', L: 1.3, cal: 0.15, bala: 'granada', carga: 0.9, v0: 260, mat: 'bronze', carreta: 'campanha', elev: [0, 0.6] },
    morteiro: { rot: 'Morteiro de cerco (cama de madeira, 45°, granada) — 0,9 m', L: 0.9, cal: 0.25, bala: 'granada', carga: 1.5, v0: 160, mat: 'bronze', carreta: 'morteiro', elev: [0.6, 1.2] },
  };
  const CAN = (o) => Object.assign({ elev: null, estado: 'vazio', bala: null }, (o && o.canhao364) || {});
  const ESTADOS = ['vazio', 'limpo', 'polvora', 'bala', 'socado', 'escorvado'];
  const ROT_EST = { vazio: 'Sujo (limpar com a escova molhada)', limpo: 'Limpo (pôr a pólvora)', polvora: 'Com pólvora (pôr a bala)', bala: 'Com bala (socar)', socado: 'Socado (escorvar o ouvido)', escorvado: 'Pronto para disparar' };

  /* materiais */
  const matBronze = (K) => K.metal(0xb0793f, 0.42), matFerro = (K) => K.metal(0x2e2f31, 0.62);
  const matMad = (K) => (K.madeira ? K.madeira(0x7a5230) : K.plastico(0x7a5230, 0.8));

  /** cano: torno ao longo de x (culatra em x = 0, boca em x = L) */
  function cano(P, K, c, cfg) {
    const L = cfg.L, rb = cfg.cal / 2, mat = cfg.mat === 'bronze' ? matBronze(K) : matFerro(K);
    if (cfg.carreta === 'cama' && cfg.mat === 'ferro' && cfg.cal > 0.3) {   /* bombarda: aduelas e aros */
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; P.caixa(L * 1.03, 0.05, 0.1, L * 0.515 + 0.02, Math.cos(a) * (rb + 0.04), Math.sin(a) * (rb + 0.04), mat, { rx: a, semArred: true }); }
      for (let k = 0; k < 9; k++) P.torno([[rb + 0.05, -0.03], [rb + 0.1, -0.03], [rb + 0.1, 0.03], [rb + 0.05, 0.03]], 0.05 + k * L * 0.1265, 0, 0, matFerro(K), { rz: Math.PI / 2, seg: 24 });
      P.cil(rb * 0.55, rb * 0.6, 0.6, -0.1, 0, 0, mat, { rz: Math.PI / 2, seg: 18 });   /* câmara de pólvora */
      P.cil(rb + 0.03, rb + 0.03, 0.01, L - 0.04, 0, 0, K.plastico(0x050505, 0.9), { rz: Math.PI / 2, seg: 24 });   /* [378ª] a alma escura fica dentro da boca (era um disco solto 20 cm à frente) */
      return L + 0.12;
    }
    const rCul = Math.max(rb * 2.2, rb + 0.08), rBoca = Math.max(rb * 1.55, rb + 0.04);
    const perf = cfg.carreta === 'morteiro' ? [[0, -0.12], [rCul * 0.6, -0.1], [rCul * 1.1, 0], [rCul, L * 0.45], [rBoca * 1.15, L * 0.95], [rBoca * 1.25, L], [rb, L]]
      : [[0, -0.16], [0.05, -0.17], [0.06, -0.11], [rCul * 0.55, -0.06], [rCul, 0], [rCul, 0.04], [rCul * 0.95, 0.06], [rCul * 0.92, L * 0.38], [rCul * 0.97, L * 0.4], [rCul * 0.85, L * 0.42],
        [rBoca, L * 0.9], [rBoca * 1.18, L * 0.93], [rBoca * 1.2, L * 0.97], [rBoca * 1.1, L], [rb, L]];
    P.torno(perf, 0, 0, 0, mat, { rz: -Math.PI / 2, seg: 28 });
    P.cil(rb, rb, 0.01, L + 0.002, 0, 0, K.plastico(0x050505, 0.9), { rz: Math.PI / 2, seg: 24 });   /* alma (boca escura) */
    P.esfera(0.05, -0.19, 0, 0, mat);   /* cascavel */
    P.cil(0.012, 0.012, 0.03, 0.12, rCul * 0.98, 0, K.plastico(0x111111), { seg: 8 });   /* ouvido (escorva) */
    [-1, 1].forEach((s) => P.cil(0.055, 0.055, 0.12, L * 0.4, 0, s * (rCul * 0.9 + 0.06), mat, { rx: Math.PI / 2, seg: 16 }));   /* munhões */
    return L;
  }
  function roda(P, K, x, y, z, R, raios, larg) {
    const mad = matMad(K); P.toro(R - 0.04, 0.045, x, y, z, mad, { segT: 8, seg: 36 }); P.toro(R - 0.005, 0.02, x, y, z, matFerro(K), { segT: 6, seg: 36 });   /* aro de madeira e arco de ferro */
    P.cil(0.1, 0.12, larg || 0.22, x, y, z, mad, { rx: Math.PI / 2, seg: 16 });   /* cubo */
    for (let k = 0; k < raios; k++) { const a = k / raios * TAU; P.caixa(0.04, R - 0.12, 0.05, x + Math.sin(a) * (R / 2), y + Math.cos(a) * (R / 2), z, mad, { rz: -a, semArred: true }); }
  }
  /** extensão em x (da conteira/batente à boca) para centrar a peça na caixa do objeto */
  function extCanhao(cfg) { const L = cfg.L; return cfg.carreta === 'campanha' ? [-2.75, 0.6 * L + 0.05] : cfg.carreta === 'naval' ? [-1.4, 0.6 * L + 0.05] : cfg.carreta === 'morteiro' ? [-0.7, 0.7] : [-1.15, 2.6]; }
  function construirCanhao(P0, c, mk) { const e = extCanhao(CANHOES[mk]); P0.sub(-(e[0] + e[1]) / 2, 0, 0, {}, (P) => construirCanhao0(P, c, mk)); }
  function construirCanhao0(P, c, mk) {
    const { K, obj, T } = c, cfg = CANHOES[mk], s = CAN(obj), mad = matMad(K), fer = matFerro(K);
    const elev = s.elev != null ? cl(+s.elev, cfg.elev[0], cfg.elev[1]) : (cfg.carreta === 'morteiro' ? 0.78 : 0.05);
    let pivo;
    if (cfg.carreta === 'campanha') {
      const R = cfg.L > 2.5 ? 0.75 : 0.72, yA = R, bit = 0.62;
      [-1, 1].forEach((sd) => roda(P, K, 0, yA, sd * (bit + 0.06), R, 14));
      P.cilDeitado(0.06, bit * 2 + 0.3, 'z', 0, yA, 0, fer);   /* eixo */
      /* [378ª] os flancos subiam para trás (o ângulo estava trocado) e a flecha, a argola e o cofre ficavam soltos: agora a carreta desce do eixo até a conteira, no chão */
      const yF = (x) => yA + 0.08 + x * 0.2553; [-1, 1].forEach((sd) => P.caixa(2.6, 0.32, 0.09, -1.05, yF(-1.05), sd * 0.24, mad, { rz: 0.25 }));   /* flancos da carreta */
      P.caixa(1.5, 0.14, 0.5, -2.0, yF(-2.0) - 0.01, 0, mad, { rz: 0.25 }); P.toro(0.1, 0.02, -2.78, 0.1, 0, fer, { rx: Math.PI / 2, segT: 6, seg: 18 });   /* flecha e argola da conteira */
      P.caixa(0.12, 0.09, 0.4, -0.45, yF(-0.45) - 0.03, 0, mad); P.cil(0.015, 0.015, 0.24, -0.45, yA + 0.06, 0, fer, { seg: 8 }); P.cil(0.05, 0.05, 0.02, -0.45, yA + 0.0, 0, fer, { seg: 12 });   /* travessa e parafuso de elevação */
      P.caixa(0.3, 0.25, 0.4, -1.2, yF(-1.2) + 0.1, 0, mad, { rz: 0.25 });   /* cofre de munição */
      pivo = [0, yA + 0.22, 0];
    } else if (cfg.carreta === 'naval') {
      [-1, 1].forEach((sd) => { P.caixa(1.6, 0.55, 0.12, -0.2, 0.42, sd * 0.32, mad); P.caixa(0.5, 0.2, 0.12, -0.75, 0.75, sd * 0.32, mad); });   /* flancos em degraus */
      [[-0.75, 0.2], [0.45, 0.22]].forEach(([x, r]) => { P.cilDeitado(0.05, 0.86, 'z', x, r, 0, fer); [-1, 1].forEach((sd) => P.cil(r, r, 0.1, x, r, sd * 0.45, mad, { rx: Math.PI / 2, seg: 18 })); });   /* rodízios */
      P.caixa(1.5, 0.08, 0.6, -0.2, 0.3, 0, mad); P.caixa(0.35, 0.15, 0.25, -0.8, 0.95, 0, mad, { semArred: true });   /* soleira e cunha */
      P.toro(0.06, 0.015, -1.05, 0.45, 0.4, fer, {}); P.toro(0.06, 0.015, -1.05, 0.45, -0.4, fer, {}); P.tubo([[-1.05, 0.45, 0.4], [-0.6, 0.8, 0.25], [-0.25, 1.0, 0]], 0.022, K.tecido ? K.tecido(0xa58b5a) : mad, { curvo: true });   /* retranca */
      pivo = [0, 0.98, 0];
    } else if (cfg.carreta === 'morteiro') {
      P.caixa(1.3, 0.35, 0.9, 0, 0.175, 0, mad); [-1, 1].forEach((sd) => P.caixa(0.6, 0.35, 0.15, 0, 0.5, sd * 0.32, mad)); for (let k = 0; k < 3; k++) P.caixa(0.06, 0.37, 0.92, -0.5 + k * 0.5, 0.18, 0, fer, { semArred: true });
      pivo = [0, 0.52, 0];
    } else {   /* cama da bombarda: viga de madeira no chão, com batente atrás */
      P.caixa(3.4, 0.45, 0.9, 0.9, 0.225, 0, mad); P.caixa(0.4, 0.9, 1.0, -0.95, 0.45, 0, mad); for (let k = 0; k < 4; k++) P.caixa(0.06, 0.47, 0.92, -0.3 + k * 0.8, 0.23, 0, fer, { semArred: true });
      pivo = [-0.7, 0.45 + cfg.cal / 2 + 0.1, 0];
    }
    const g = P.sub(pivo[0] - (cfg.carreta === 'cama' ? 0 : cfg.L * 0.4), pivo[1], pivo[2], { parte: 'cano364', rz: elev }, (Q) => { cano(Q, K, c, cfg); });
    void g; void T;
    c.g.userData.canhao364 = { mk, pivoX: pivo[0] - (cfg.carreta === 'cama' ? 0 : cfg.L * 0.4), pivoY: pivo[1] };
    /* soquete, escova e balde ao lado (o material da guarnição) */
    if (cfg.carreta !== 'cama') { P.cilDeitado(0.015, 2.6, 'x', -0.3, 0.05, 0.95, mad); P.cil(0.06, 0.06, 0.12, 1.0, 0.05, 0.95, K.plastico(0x3b2a1a, 0.9), { rz: Math.PI / 2 }); P.cil(0.15, 0.13, 0.3, -1.6, 0.15, 0.95, mad, { seg: 14 }); }
    /* bala carregada aparece na boca enquanto não socada */
    if (s.estado === 'bala') { const b = BALAS[s.bala || cfg.bala] || BALAS.ferro12; void b; }
  }
  function construirBala(P, c, mk) {
    const { K } = c, b = BALAS[mk] || BALAS.ferro12, r = b.d / 2, mat = b.pedra ? K.plastico(0x8b8a85, 0.95) : K.metal(b.cor, 0.75);
    if (b.pilha) { let n = 0; for (let lv = 0; lv < 4; lv++) { const k = 4 - lv; for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) { P.esfera(r, (j - i / 2) * b.d, 0.038 + r + lv * b.d * 0.8165, (i - (k - 1) * 2 / 3) * b.d * 0.866, mat, { seg: 14, segV: 10 }); n++; } }   /* [378ª] pirâmide de 20 (10+6+3+1), cada bala apoiada em três: eram 30 em camadas quadradas que não se tocavam */ P.caixa(b.d * 4.4, 0.04, b.d * 4.4, 0, 0.02, 0, matMad(K)); return; }   /* o estrado apoia no piso (antes ficava 3 cm dentro dele) */
    if (b.corrente) { [-1, 1].forEach((s) => P.esfera(r, s * 0.25, r, 0, mat, { seg: 14, segV: 8, theta0: 0, thetaL: Math.PI })); for (let k = 0; k < 8; k++) P.toro(0.02, 0.006, (k - 3.5) * 0.0476, r, 0, mat, { rx: k % 2 ? Math.PI / 2 : 0, sx: 1.7, segT: 5, seg: 8 }); return; }   /* [378ª] elos ovais enganchados (eram anéis soltos em fila) */
    if (b.lata) { P.cil(r, r, 0.22, 0, 0.11, 0, K.metal(0x9ca3af, 0.4), { seg: 18 }); P.cil(r, r, 0.012, 0, 0.226, 0, matMad(K), { seg: 18 }); return; }
    P.esfera(r, 0, r, 0, mat, { seg: 20, segV: 14 });
    if (b.explode) { P.cil(0.012, 0.016, 0.05, 0, b.d + 0.02, 0, matMad(K), { seg: 8 }); }
  }

  /* ═════════════════════ MÁQUINAS DE CERCO ═════════════════════ */
  const CERCO = {
    catapulta364: { rotulo: 'Catapulta / mangonel de torção (feixe de cordas torcidas, braço com colher)', icone: '🪨', modelos: {
      mangonel: { rotulo: 'Mangonel romano/medieval — 4,5 × 2,2 × 2,5 m (pedra de 25 kg)', w: 4.5, d: 2.2, h: 2.5, proj: { m: 25, d: 0.27, v0: 32, ang: 0.85, tipo: 'pedra' } },
      onagro: { rotulo: 'Onagro (um braço, funda curta) — 4,0 × 1,8 × 2,2 m', w: 4.0, d: 1.8, h: 2.2, proj: { m: 15, d: 0.22, v0: 34, ang: 0.8, tipo: 'pedra' } },
    } },
    trabuco364: { rotulo: 'Trabuco de contrapeso (braço com funda e caixa de contrapeso)', icone: '🏰', modelos: {
      contrapeso: { rotulo: 'Trabuco de contrapeso — 8 × 5 × 10 m (contrapeso de 6 t, pedra de 100 kg)', w: 8, d: 5, h: 10, proj: { m: 100, d: 0.45, v0: 48, ang: 0.78, tipo: 'pedra' } },
      tracao: { rotulo: 'Trabuco de tração (puxado por homens com cordas) — 5 × 3 × 6 m', w: 5, d: 3, h: 6, proj: { m: 10, d: 0.2, v0: 30, ang: 0.75, tipo: 'pedra' } },
    } },
    balista364: { rotulo: 'Balista e escorpião (arco de torção que dispara dardos)', icone: '🏹', modelos: {
      balista: { rotulo: 'Balista grega/romana — 3,5 × 2,4 × 1,8 m (dardo de 1,8 m)', w: 3.5, d: 2.4, h: 1.8, proj: { m: 3, d: 0.05, v0: 65, ang: 0.12, tipo: 'dardo' } },
      escorpiao: { rotulo: 'Escorpião romano (balista leve sobre tripé) — 1,6 × 1,2 × 1,5 m', w: 1.6, d: 1.2, h: 1.5, proj: { m: 0.6, d: 0.025, v0: 80, ang: 0.08, tipo: 'dardo' } },
    } },
    ariete364: { rotulo: 'Aríete coberto (tronco com cabeça de ferro, telhado sobre rodas)', icone: '🐏', modelos: { coberto: { rotulo: 'Aríete coberto (testudo) — 7 × 3 × 3,2 m', w: 7, d: 3, h: 3.2 }, simples: { rotulo: 'Aríete de mão (tronco com alças, 6 homens) — 4 × 1 × 0,5 m', w: 4, d: 1, h: 0.5 } } },
    'torre-cerco364': { rotulo: 'Torre de cerco (helépole de madeira sobre rodas, ponte levadiça)', icone: '🗼', modelos: { torre: { rotulo: 'Torre de cerco de 3 andares — 5 × 5 × 12 m', w: 5, d: 5, h: 12 } } },
  };
  function construirCerco(P, c, tipo, mk) {
    const { K, obj, W, D, H } = c, mad = matMad(K), fer = matFerro(K), corda = K.tecido ? K.tecido(0xb19b6c) : mad, s = (obj && obj.cerco364) || {}, armado = !!s.armado;
    const rodas = (n, R, bx, bz) => { for (let i = 0; i < n; i++) [-1, 1].forEach((sd) => { const x = n === 1 ? 0 : -bx + 2 * bx * i / (n - 1); P.cil(R, R, 0.16, x, R, sd * bz, mad, { rx: Math.PI / 2, seg: 18 }); P.cil(R * 0.25, R * 0.25, 0.2, x, R, sd * bz, fer, { rx: Math.PI / 2, seg: 10 }); }); };
    if (tipo === 'catapulta364') {
      /* [378ª] "Todas as engrenagens e mecanismos devem funcionar" — a máquina estava ao contrário: armada, o braço deitava para a FRENTE, atravessava o
         batente ao soltar e a pedra saía para o lado oposto; a colher abria para trás e o sarilho ficava solto no ar. Agora: o sarilho puxa o braço para
         trás e para baixo, a colher (ou a funda, no onagro) segura a pedra virada para cima, e o braço para no batente acolchoado, de onde a pedra segue. */
      const zb = D * 0.35, xa = 0.5, xs = -W / 2 + 0.22, onagro = mk === 'onagro', La = Math.max(1.4, Math.min(2.8, H - 0.65)), yBt = Math.min(1.65, 0.6 + La * 0.8);
      [-1, 1].forEach((sd) => { P.caixa(W, 0.25, 0.25, 0, 0.35, sd * zb, mad); P.caixa(0.22, yBt - 0.25, 0.22, 1.2, (yBt + 0.45) / 2, sd * zb, mad); P.tubo([[1.24, yBt - 0.05, sd * zb], [W / 2 - 0.12, 0.42, sd * zb]], 0.07, mad, { seg: 6 }); });   /* flancos, montantes e escoras */
      [-0.5, 1.2, -W / 2 + 0.55].forEach((x) => P.caixa(0.2, 0.2, zb * 2, x, 0.33, 0, mad)); P.caixa(0.26, 0.3, zb * 2 + 0.3, 1.2, yBt, 0, mad); P.caixa(0.16, 0.34, zb * 1.3, 1.0, yBt, 0, corda, { r: 0.05 });   /* travessas e batente com o saco de palha */
      P.cilDeitado(0.24, zb * 2 + 0.3, 'z', xa, 0.6, 0, corda, { seg: 16 }); [-1, 1].forEach((sd) => P.cilDeitado(0.27, 0.05, 'z', xa, 0.6, sd * (zb + 0.15), fer, { seg: 16 })); rodas(2, 0.35, W / 2 - 0.25, D * 0.42);   /* feixe de cordas torcidas, com as arruelas */
      P.sub(xa, 0.6, 0, { parte: 'braco364', rz: armado ? 1.35 : -0.262 }, (Q) => {
        Q.caixa(0.18, La, 0.18, 0, La / 2, 0, mad); [0.3, 0.55, 0.8].forEach((f) => Q.caixa(0.2, 0.06, 0.2, 0, La * f, 0, corda, { semArred: true }));
        if (onagro) { const q = armado ? [0.3, La + 0.35, 0] : [0.2, La - 0.75, 0]; Q.tubo([[0, La - 0.04, 0.05], [q[0], q[1], 0.13]], 0.012, corda, { seg: 5 }); Q.tubo([[0, La - 0.04, -0.05], [q[0], q[1], -0.13]], 0.012, corda, { seg: 5 }); Q.esfera(0.17, q[0], q[1], 0, K.tecido ? K.tecido(0x6b4a2b) : mad, { theta0: 0, thetaL: Math.PI / 2, rz: armado ? 1.6 : -2.9, seg: 12, segV: 5 }); Q.sub(q[0] + 0.05, q[1], 0, { parte: 'solta364' }, (R) => { if (armado) R.esfera(0.14, 0, 0, 0, K.plastico(0x8b8a85, 0.95), { seg: 12, segV: 8 }); }); }
        else { Q.torno([[0, 0], [0.16, 0.02], [0.27, 0.1], [0.3, 0.2], [0.27, 0.2], [0.24, 0.12], [0.14, 0.05], [0, 0.035]], 0.02, La + 0.1, 0, mad, { rz: -Math.PI / 2, seg: 18 }); Q.sub(0.2, La + 0.1, 0, { parte: 'solta364' }, (R) => { if (armado) R.esfera(0.14, 0, 0, 0, K.plastico(0x8b8a85, 0.95), { seg: 12, segV: 8 }); }); }
      });
      [-1, 1].forEach((sd) => { P.caixa(0.14, 0.3, 0.12, xs, 0.6, sd * zb, mad); [0, 1].forEach((i) => P.caixa(0.05, 0.95, 0.05, xs, 0.64, sd * (zb + 0.13), mad, { rx: 0, rz: i * Math.PI / 2 + 0.3, semArred: true })); });   /* mancais e alavancas do sarilho */
      P.cilDeitado(0.07, zb * 2 + 0.34, 'z', xs, 0.64, 0, mad, { seg: 12 }); P.cilDeitado(armado ? 0.12 : 0.085, 0.3, 'z', xs, 0.64, 0, corda, { seg: 14 });   /* sarilho com a corda */
      if (armado) P.tubo([[xs, 0.72, 0], [xa - La * 0.8 * Math.sin(1.35), 0.6 + La * 0.8 * Math.cos(1.35), 0]], 0.014, corda, { seg: 5 });
    } else if (tipo === 'trabuco364') {
      const k = W / 8, hp = H * 0.55;
      [-1, 1].forEach((sd) => { P.caixa(W * 0.9, 0.35 * k, 0.35 * k, 0, 0.2 * k, sd * D * 0.35, mad); const inc = Math.atan2(1.8 * k, hp), cp = Math.hypot(1.8 * k, hp) + 0.2 * k; [-1, 1].forEach((q) => P.caixa(0.3 * k, cp, 0.3 * k, q * 0.9 * k, hp / 2 + 0.1 * k, sd * D * 0.3, mad, { rz: q * inc })); });   /* [378ª] cavalete em A com o eixo no vértice: as pernas abriam para CIMA (em V) e o braço girava no ar */
      for (let i = 0; i < 3; i++) P.caixa(0.3 * k, 0.3 * k, D * 0.75, (i - 1) * 2.5 * k, 0.2 * k, 0, mad);
      P.cilDeitado(0.12 * k, D * 0.7, 'z', 0, hp, 0, fer);   /* eixo */
      const curto = 1.4 * k, longo = H * 0.62;
      /* [378ª] armado, o braço comprido desce para trás até perto do chão e o contrapeso sobe (antes o braço "armado" apontava para o alto); a funda
         corre na calha embaixo da máquina e chicoteia por fora do braço quando ele sobe */
      const th = Math.acos(-(hp - 0.75 * k) / longo), ph = armado ? Math.PI - th - 1.63 : 0.35;
      P.sub(0, hp, 0, { parte: 'braco364', rz: armado ? th : -0.35 }, (Q) => {
        Q.caixa(0.3 * k, curto + longo, 0.3 * k, 0, (longo - curto) / 2, 0, mad);
        if (mk === 'contrapeso') { Q.caixa(1.6 * k, 1.4 * k, 1.6 * k, 0, -curto - 0.6 * k, 0, mad); for (let j = 0; j < 3; j++) Q.caixa(1.62 * k, 0.06, 1.62 * k, 0, -curto - 0.1 * k - j * 0.45 * k, 0, fer, { semArred: true }); }
        else for (let j = 0; j < 6; j++) Q.tubo([[0, -curto, 0], [(j - 2.5) * 0.3 * k, -curto - 2.5 * k, 0.8 * k]], 0.015 * k, corda);   /* cordas de tração */
        Q.sub(0, longo, 0, { parte: 'funda364', rz: ph }, (F) => { [-1, 1].forEach((q) => F.tubo([[0, 0, q * 0.06 * k], [0, -2.25 * k, q * 0.265 * k]], 0.018 * k, corda, { seg: 5 })); F.esfera(0.27 * k, 0, -2.25 * k, 0, K.tecido ? K.tecido(0x6b4a2b) : mad, { thetaL: Math.PI / 2, rz: Math.PI, seg: 12, segV: 5 }); F.sub(0, -2.25 * k, 0, { parte: 'solta364' }, (R) => { if (armado) R.esfera(0.22 * k, 0, 0, 0, K.plastico(0x8b8a85, 0.95), { seg: 12, segV: 8 }); }); });   /* funda */
      });
      P.caixa(3.4 * k, 0.05 * k, D * 0.22, -1.3 * k, 0.375 * k, 0, mad, { semArred: true });   /* calha da funda, sobre as travessas */
    } else if (tipo === 'balista364') {
      /* [378ª] "partes voando, partes incoerentes": o poste da balista não chegava ao chão nem às vigas, os feixes estavam dentro de um bloco maciço e
         os braços atravessavam a madeira. Agora: base com travessas e escoras, moldura ABERTA (pranchas e montantes) com os dois feixes de torção à
         vista (arruelas de bronze e alavancas), braços presos nos feixes, corda de ponta a ponta, corrediça, gatilho e sarilho com manivelas. */
      const esc = mk === 'escorpiao', k = esc ? 0.5 : 1, y0 = esc ? 1.02 : 1.14, xf = W * 0.3, zf = D * 0.2, br = K.metal ? K.metal(0x9a6b2f, 0.4) : fer, La = 0.92 * k, an = armado ? 0.85 : 0.1;
      if (esc) { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI, b = a + TAU / 3, q = [Math.cos(a), Math.sin(a)], t = [Math.cos(b), Math.sin(b)]; P.tubo([[0.045 * q[0], y0 - 0.13, 0.045 * q[1]], [0.5 * q[0], 0.012, 0.5 * q[1]]], 0.03, mad, { seg: 7 }); P.tubo([[0.31 * q[0], 0.4, 0.31 * q[1]], [0.31 * t[0], 0.4, 0.31 * t[1]]], 0.014, mad, { seg: 5 }); } P.cil(0.075, 0.085, 0.16, 0, y0 - 0.13, 0, mad, { seg: 14 }); }
      else {
        [-1, 1].forEach((sd) => P.caixa(2.3, 0.16, 0.16, 0, 0.08, sd * 0.55, mad)); [-0.95, 0, 0.95].forEach((x) => P.caixa(0.16, 0.14, 1.26, x, 0.225, 0, mad)); P.caixa(1.9, 0.12, 0.16, 0, 0.235, 0, mad);   /* vigas do chão e travessas */
        P.caixa(0.24, y0 - 0.38, 0.24, 0, 0.29 + (y0 - 0.38) / 2, 0, mad); P.cil(0.17, 0.17, 0.07, 0, y0 - 0.125, 0, fer, { seg: 16 });   /* poste e o prato em que a máquina gira */
        [-1, 1].forEach((sd) => { P.tubo([[sd * 0.86, 0.28, 0], [sd * 0.1, y0 - 0.3, 0]], 0.055, mad, { seg: 6 }); P.tubo([[0, 0.28, sd * 0.52], [0, y0 - 0.38, sd * 0.1]], 0.05, mad, { seg: 6 }); });   /* escoras */
      }
      P.sub(0, y0, 0, { parte: 'calha364', rz: esc ? 0.08 : 0.12 }, (Q) => {
        Q.caixa(W * 0.92, 0.12 * k, 0.2 * k + 0.02, -W * 0.03, -0.07 * k, 0, mad);   /* estojo */
        const xs = armado ? -W * 0.06 : W * 0.12, xc = -W * 0.25, xt = xf - Math.sin(an) * La, zt = zf + Math.cos(an) * La, yf = 0.09 * k; Q.caixa(W * 0.6, 0.058 * k, 0.12 * k, xs, 0.019 * k, 0, mad); Q.caixa(W * 0.6, 0.004, 0.03 * k, xs, 0.049 * k, 0, fer, { semArred: true });   /* corrediça com o rego do dardo */
        [-0.31, 0.49].forEach((y) => Q.caixa(0.42 * k, 0.07 * k, 2 * zf + 0.46 * k, xf + 0.03 * k, y * k, 0, mad));   /* pranchas de baixo e de cima */
        Q.caixa(0.3 * k, 0.16 * k, 0.16 * k, xf + 0.02 * k, -0.2025 * k, 0, mad);   /* [378ª] calço que prende a moldura no estojo (não se tocavam) */
        [-1, 1].forEach((sd) => {
          Q.caixa(0.09 * k, 0.73 * k, 0.06 * k, xf + 0.02 * k, 0.09 * k, sd * (zf - 0.16 * k), mad); Q.caixa(0.07 * k, 0.73 * k, 0.12 * k, xf + 0.17 * k, 0.09 * k, sd * (zf + 0.08 * k), mad);   /* montantes: o de dentro e o de fora, na frente */
          Q.cil(0.085 * k, 0.085 * k, 0.86 * k, xf, 0.09 * k, sd * zf, corda, { seg: 12 }); [-0.365, 0.545].forEach((y) => { Q.cil(0.125 * k, 0.125 * k, 0.045 * k, xf, y * k, sd * zf, br, { seg: 16 }); Q.caixa(0.27 * k, 0.03 * k, 0.03 * k, xf, (y + (y > 0 ? 0.035 : -0.035)) * k, sd * zf, fer, { semArred: true }); });   /* feixe de torção, arruelas e alavancas */
          Q.sub(xf, yf, sd * zf, { parte: sd < 0 ? 'arcoE364' : 'arcoD364', ry: -sd * an }, (R) => { R.tubo([[0, 0, -sd * 0.07 * k], [0, 0, sd * La]], 0.036 * k, mad, { seg: 8 }); R.caixa(0.05 * k, 0.05 * k, 0.05 * k, 0, 0, sd * (La - 0.03 * k), br, { semArred: true }); });   /* braço, preso no meio do feixe */
          Q.caixa(0.16 * k, 0.24 * k, 0.045 * k, -W * 0.44, 0.0, sd * 0.13 * k, mad); [0, 1].forEach((i) => Q.caixa(0.035 * k, 0.56 * k, 0.035 * k, -W * 0.44, 0.03 * k, sd * (0.19 + i * 0.04) * k, mad, { rz: i * Math.PI / 2 + 0.35, semArred: true }));   /* mancais e manivelas do sarilho */
        });
        Q.cilDeitado(0.05 * k, 0.5 * k, 'z', -W * 0.44, 0.03 * k, 0, mad, { seg: 12 }); Q.tubo([[-W * 0.44, 0.08 * k, 0], [xs - W * 0.3, 0.03 * k, 0]], 0.007 * k + 0.002, corda, { seg: 5 });   /* sarilho e a corda que puxa a corrediça */
        Q.sub(0, 0, 0, { parte: 'corda364' }, (R) => { if (armado) [-1, 1].forEach((sd) => R.tubo([[xt, yf, sd * zt], [xc, yf, 0]], 0.007 * k + 0.002, corda, { seg: 5 })); else R.tubo([[xt, yf, -zt], [xt, yf, zt]], 0.007 * k + 0.002, corda, { seg: 5 }); });
        Q.caixa(0.1 * k, 0.07 * k, 0.09 * k, xs - W * 0.19 - 0.06 * k, 0.083 * k, 0, fer);   /* gatilho (a garra que segura a corda) */
        const k2 = esc ? 0.5 : 1; Q.sub(xc + 0.86 * k2, 0.075 * k, 0, { parte: 'solta364' }, (R) => { if (!armado) return; R.cilDeitado(0.014 * k + 0.004, 1.7 * k2, 'x', 0, 0, 0, mad, { seg: 8 }); R.cil(0, 0.03 * k + 0.004, 0.15 * k2, 0.92 * k2, 0, 0, fer, { rz: -Math.PI / 2, seg: 8 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 2; R.caixa(0.26 * k2, 0.055 * k2, 0.004, -0.66 * k2, Math.sin(a) * 0.036 * k2, Math.cos(a) * 0.036 * k2, K.plastico(0xb23a2a, 0.8), { rx: Math.PI / 2 - a, semArred: true }); } });   /* dardo com ponta de ferro e empenas */
      });
    } else if (tipo === 'ariete364') {
      if (mk === 'simples') { P.cilDeitado(0.2, W * 0.95, 'x', 0, 0.35, 0, mad); P.sub(W * 0.48, 0.35, 0, {}, (Q) => Q.cil(0, 0.24, 0.35, 0, 0, 0, fer, { rz: -Math.PI / 2, seg: 12 })); for (let i = 0; i < 6; i++) P.toro(0.08, 0.015, -W * 0.35 + i * W * 0.14, 0.58, 0, fer, {}); return; }
      rodas(3, 0.45, W * 0.38, D * 0.48);
      [-1, 1].forEach((sd) => { P.caixa(W, 0.25, 0.25, 0, 0.8, sd * D * 0.45, mad); for (let i = 0; i < 4; i++) P.caixa(0.2, 2.0, 0.2, -W * 0.4 + i * W * 0.27, 1.8, sd * D * 0.45, mad); });
      [-1, 1].forEach((sd) => P.caixa(W * 1.02, 0.08, D * 0.62, 0, 3.0, sd * D * 0.28, K.tecido ? K.tecido(0x6b4f33) : mad, { rx: sd * 0.6 }));   /* telhado de couro molhado */
      const bat = !!(obj && obj._golpe364);
      [-1, 1].forEach((q) => P.caixa(0.16, 0.16, D * 0.95, q * W * 0.25, 2.74, 0, mad));   /* [378ª] vigas de onde pendem as cordas do aríete */
      P.sub(0, 2.7, 0, { parte: 'tronco364' }, (Q) => { Q.cilDeitado(0.25, W * 0.95, 'x', bat ? 0.4 : 0, -1.15, 0, mad); Q.cil(0, 0.3, 0.45, W * 0.5 + (bat ? 0.4 : 0), -1.15, 0, fer, { rz: -Math.PI / 2, seg: 12 }); for (let i = 0; i < 2; i++) Q.tubo([[-W * 0.25 + i * W * 0.5, 0, 0], [-W * 0.25 + i * W * 0.5 + (bat ? 0.4 : 0), -1.15, 0]], 0.02, fer); });
    } else if (tipo === 'torre-cerco364') {
      rodas(3, 0.55, W * 0.35, D * 0.52);
      const anda = 3; for (let a = 0; a < anda; a++) { const y = 1.1 + a * (H - 1.5) / anda, w2 = W * (1 - a * 0.08), d2 = D * (1 - a * 0.08), h2 = (H - 1.5) / anda; P.caixa(w2, h2, d2, 0, y + h2 / 2, 0, K.tecido ? K.tecido(0x6b4f33) : mad); P.caixa(w2 + 0.05, 0.12, d2 + 0.05, 0, y, 0, mad); }
      P.sub(W * 0.4, H - 1.0, 0, { parte: 'ponte364', movel: { chave: 'ponte364', tipo: 'porta', eixo: 'z', angulo: -1.45, rotulos: ['baixar a ponte', 'levantar a ponte'] } }, (Q) => { Q.caixa(0.12, 2.6, D * 0.6, 0.06, 1.3, 0, mad); });
      /* [378ª] escada de verdade atrás da torre, um lance por andar, encostada na parede de cada andar (eram 6 tocos soltos ou enterrados) */
      for (let a = 0; a < anda; a++) { const h2 = (H - 1.5) / anda, y = 1.1 + a * h2, x = -W * (1 - a * 0.08) / 2 - 0.1; [-1, 1].forEach((q) => { P.caixa(0.08, h2 + 0.1, 0.08, x, y + h2 / 2, D * 0.2 + q * 0.24, mad); [0.12, 0.88].forEach((f) => P.caixa(0.14, 0.07, 0.07, x + 0.06, y + h2 * f, D * 0.2 + q * 0.24, mad)); }); const nd = Math.round(h2 / 0.35); for (let k = 0; k < nd; k++) P.caixa(0.05, 0.05, 0.44, x, y + (k + 0.5) * h2 / nd, D * 0.2, mad, { semArred: true }); }
    }
  }

  /* ═════════════════════ ARMAS DE MÃO ═════════════════════ */
  const MAO = {
    gladio: { rotulo: 'Gládio romano (espada curta, 70 cm)', w: 0.7, d: 0.1, h: 0.08 }, espada_longa: { rotulo: 'Espada longa medieval (1,2 m)', w: 1.2, d: 0.22, h: 0.06 },
    lanca: { rotulo: 'Lança / pique (2,5 m)', w: 2.5, d: 0.08, h: 0.08 }, machado: { rotulo: 'Machado de guerra (barba, 80 cm)', w: 0.8, d: 0.25, h: 0.05 },
    maca: { rotulo: 'Maça de flanges (70 cm)', w: 0.7, d: 0.12, h: 0.12 }, arco: { rotulo: 'Arco longo de teixo (1,9 m) com aljava e flechas', w: 1.9, d: 0.4, h: 0.15 },
    besta: { rotulo: 'Besta (arco de aço, estribo e noz)', w: 0.9, d: 0.75, h: 0.15 }, funda: { rotulo: 'Funda (cordas e bolsa, com pedras)', w: 0.9, d: 0.2, h: 0.05 },
    escudo_redondo: { rotulo: 'Escudo redondo de madeira com umbo (Ø 80 cm)', w: 0.8, d: 0.8, h: 0.08 }, escudo_romano: { rotulo: 'Escudo romano (scutum curvo, 1,1 × 0,7 m)', w: 0.7, d: 0.2, h: 1.1 },
  };
  function construirMao(P, c, mk) {
    const { K } = c, mad = matMad(K), aco = K.metal(0xc0c4c8, 0.3), fer = matFerro(K), couro = K.tecido ? K.tecido(0x5b3a22) : mad, y = 0.03;
    const lamina = (L, w, x) => { const sh = new c.T.Shape([[0, -w / 2], [L * 0.85, -w / 2], [L, 0], [L * 0.85, w / 2], [0, w / 2]].map(([a, b]) => new c.T.Vector2(a, b))); const g = new c.T.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }); g.rotateX(Math.PI / 2); P.add(g, aco, x, y + 0.003, 0); };
    if (mk === 'gladio' || mk === 'espada_longa') { const L = mk === 'gladio' ? 0.5 : 0.95, w = mk === 'gladio' ? 0.055 : 0.05; lamina(L, w, 0); P.caixa(0.03, 0.03, mk === 'gladio' ? 0.09 : 0.22, -0.01, y, 0, mk === 'gladio' ? mad : fer); P.cilDeitado(0.016, mk === 'gladio' ? 0.1 : 0.22, 'x', -0.08 - (mk === 'gladio' ? 0 : 0.06), y, 0, couro); P.esfera(0.025, mk === 'gladio' ? -0.15 : -0.26, y, 0, mk === 'gladio' ? mad : fer); }
    else if (mk === 'lanca') { P.cilDeitado(0.015, 2.2, 'x', -0.1, y, 0, mad); lamina(0.3, 0.06, 1.0); }
    else if (mk === 'machado') { P.cilDeitado(0.018, 0.8, 'x', 0, y, 0, mad); P.caixa(0.08, 0.02, 0.22, 0.33, y, 0.08, aco, { semArred: true }); }
    else if (mk === 'maca') { P.cilDeitado(0.016, 0.55, 'x', -0.07, y + 0.03, 0, mad); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; P.caixa(0.12, 0.05, 0.008, 0.26, y + 0.03 + Math.cos(a) * 0.03, Math.sin(a) * 0.03, fer, { rx: a, semArred: true }); } }
    else if (mk === 'arco') { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12 - 0.5; pts.push([u * 1.85, y, 0.12 - u * u * 0.5]); } P.tubo(pts, 0.012, mad, { curvo: true }); P.tubo([[-0.92, y, -0.005], [0.92, y, -0.005]], 0.002, couro); P.cil(0.05, 0.05, 0.75, 0, y + 0.05, 0.3, couro, { rz: Math.PI / 2, seg: 12 }); for (let k = 0; k < 5; k++) P.cilDeitado(0.004, 0.8, 'x', 0.1, y + 0.05 + (k % 2) * 0.02, 0.28 + (k - 2) * 0.012, mad); }
    else if (mk === 'besta') { P.caixa(0.85, 0.05, 0.06, 0, y + 0.02, 0, mad); const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8 - 0.5; pts.push([0.36 + Math.abs(u) * 0.08 - 0.04, y + 0.03, u * 0.72]); } P.tubo(pts, 0.01, aco, { curvo: true }); P.tubo([[0.33, y + 0.03, -0.35], [0.05, y + 0.05, 0], [0.33, y + 0.03, 0.35]], 0.002, couro); P.toro(0.06, 0.008, 0.45, y + 0.03, 0, fer, { rx: Math.PI / 2 }); }
    else if (mk === 'funda') { P.tubo([[-0.45, y, 0], [-0.05, y, 0.03]], 0.004, couro); P.tubo([[0.45, y, 0], [0.05, y, 0.03]], 0.004, couro); P.caixa(0.1, 0.01, 0.07, 0, y, 0.03, couro); for (let k = 0; k < 4; k++) P.esfera(0.02, -0.1 + k * 0.07, 0.02, 0.12, K.plastico(0x8b8a85, 0.95)); }
    else if (mk === 'escudo_redondo') { P.cil(0.4, 0.4, 0.025, 0, 0.03, 0, mad, { seg: 32 }); P.toro(0.4, 0.012, 0, 0.03, 0, fer, { rx: Math.PI / 2, seg: 32 }); P.esfera(0.08, 0, 0.04, 0, fer, { thetaL: Math.PI / 2, segV: 6 }); }
    else if (mk === 'escudo_romano') { P.sub(0, 0.55, 0, {}, (Q) => { /* [378ª] "faces invisíveis": a chapa curva só existia por fora (de trás o escudo sumia). Agora tem 8 mm de madeira, as beiradas e a empunhadura */
      const T = c.T, sh = new T.Shape(), a = 0.65, m = Math.PI / 2; sh.absarc(0, 0, 0.55, -m - a, -m + a, false); sh.absarc(0, 0, 0.542, -m + a, -m - a, true); sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: false, curveSegments: 18 }); g.rotateX(-m); g.translate(0, -0.55, 0); Q.add(g, K.pintado(0x8b1d1d), 0, 0, -0.45);
      Q.tubo([[-0.13, 0, 0.082], [-0.1, 0, 0.04], [0.1, 0, 0.04], [0.13, 0, 0.082]], 0.011, mad, { curvo: true }); Q.caixa(0.1, 1.1, 0.03, 0, 0, 0.09, fer); Q.esfera(0.07, 0, 0, 0.11, fer, { thetaL: Math.PI / 2, segV: 6, rx: Math.PI / 2 }); }); }
  }

  /* ═════════════════════ PROJÉTEIS (voo com arrasto, ricochete, rolar, parar) ═════════════════════ */
  const S = { voos: [], fx: null, fxEng: null, anims: [] };
  function fx(eng) { if (S.fx && S.fxEng === eng && S.fx.pontos.parent) return S.fx; if (!window.ParticleEmitter || !eng || !eng.scene) return null; S.fx = new ParticleEmitter(eng.THREE, { max: 3000, gravidade: 0.4, arrasto: 0.9, vida: 4, tam: 0.6, cresce: 2.2, corA: 0xe7e5e4, corB: 0xbdb7b0, alfa: 0.55, nome: 'arma364-fumaca' }); S.fxEng = eng; eng.scene.add(S.fx.pontos); return S.fx; }
  function som(dur, f0, vol) { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const ac = som.ac || (som.ac = new AC()); const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = f0; const g = ac.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); } catch (e) { /* ignora */ } }
  function grupoDe(eng, o) { let g = null; ((eng && eng._group && eng._group.children) || []).forEach((n) => { if (!g && n.userData && n.userData.odObjId === o.id) g = n; }); return g; }
  function parte(g, k) { let r = null; if (g) g.traverse((x) => { if (!r && x.userData && x.userData.parte === k) r = x; }); return r; }
  /** lança um projétil: p (Vector3), v (Vector3), dados { m, d, Cd, tipo, bala (modelo da bala que fica no chão), dono, explode } */
  function lancar(eng, p, v, dados) {
    const T = eng.THREE, r = Math.max(0.03, (dados.d || 0.1) / 2); let mesh;
    if (dados.tipo === 'dardo') { mesh = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 1.6, 8), new T.MeshStandardMaterial({ color: 0x6b4f33, roughness: 0.8 })); mesh.geometry.rotateZ(Math.PI / 2); }
    else mesh = new T.Mesh(new T.SphereGeometry(r, 14, 10), new T.MeshStandardMaterial({ color: dados.tipo === 'pedra' ? 0x8b8a85 : 0x2b2b2b, roughness: 0.8, metalness: dados.tipo === 'pedra' ? 0 : 0.5 }));
    mesh.position.copy(p); mesh.userData.semPick = true; mesh.raycast = () => {}; eng.scene.add(mesh);
    const A = Math.PI * r * r, k = 0.5 * 1.2 * (dados.Cd || 0.47) * A / Math.max(0.05, dados.m || 5);
    S.voos.push({ mesh, v: v.clone(), k, dados, eng, t: 0, quiques: 0, p0: p.clone() });
  }
  function pontoEmObjeto(eng, x, y, z, ignora) {
    for (const k of (eng && eng.pickables) || []) { const r = k.ref; if (!r || r === ignora || !k.obb || k.type !== 'object' || /^(piso|vaga|telha|teto|bala-canhao364)/.test(r.tipo || '')) continue; const dy = y - k.pos.y; if (Math.abs(dy) > k.obb.half.y) continue; const rot = k.obb.rotY || 0, c2 = Math.cos(rot), s2 = Math.sin(rot), dx = x - k.pos.x, dz = z - k.pos.z, lx = dx * c2 - dz * s2, lz = dx * s2 + dz * c2; if (Math.abs(lx) < k.obb.half.x && Math.abs(lz) < k.obb.half.z) return r; }
    return null;
  }
  function impacto(V, eng, p, alvo, energia, dados) {
    const dm = cl(energia / 4000, 5, 90);   /* ~ kJ → % (uma bala de 12 lb a 300 m/s tem ~245 kJ) */
    if (alvo) {
      if (alvo.tipo === 'carro' && window.ObjDetVeiculos && ObjDetVeiculos.danificar) ObjDetVeiculos.danificar(alvo, dm, 'Atingido por ' + (dados.tipo === 'dardo' ? 'dardo' : 'bala de canhão'));
      else if (alvo.tipo === 'tanque-guerra364' && window.Tanques364) Tanques364.danificarTanque(alvo, dm * 0.4);
      else if (window.DestructionEngine && DestructionEngine.danificarEstrutura) { try { DestructionEngine.danificarEstrutura(alvo, p.x, p.z, dm, 'Bala de canhão'); } catch (e) { /* ignora */ } }
      toast('💥 ' + (alvo.nome || alvo.tipo) + ' atingido (' + Math.round(energia / 1000) + ' kJ)', 2000);
    }
    const f = fx(eng); if (f) f.emitir(14, p, { x: 0, y: 1.2, z: 0 }, 1.2, { vida: 2, tam: 0.4, cor: new eng.THREE.Color(0x9b8b74) });   /* poeira */
    if (dados.explode && window.Tanques364 && Tanques364.explodir) Tanques364.explodir(eng, p.clone(), 0.6, alvo);
  }
  function quadro(dt, view) {
    dt = Math.min(0.1, dt || 0.016); const V = view || V3();   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
    for (let i = S.voos.length - 1; i >= 0; i--) {
      const B = S.voos[i]; B.t += dt; let fim = false; const sub = 8, p = B.mesh.position;
      for (let s = 0; s < sub && !fim; s++) {
        const h = dt / sub, sp = B.v.length(); B.v.x -= B.k * sp * B.v.x * h; B.v.z -= B.k * sp * B.v.z * h; B.v.y -= (G + B.k * sp * B.v.y) * h; p.addScaledVector(B.v, h);
        if (B.dados.tipo === 'dardo') B.mesh.rotation.set(0, -Math.atan2(B.v.z, B.v.x), Math.atan2(B.v.y, Math.hypot(B.v.x, B.v.z)));
        const r = (B.dados.d || 0.1) / 2;
        if (!B.rolando) { const alvo = pontoEmObjeto(B.eng, p.x, p.y, p.z, B.dados.dono); if (alvo) { impacto(V, B.eng, p, alvo, 0.5 * (B.dados.m || 5) * sp * sp, B.dados); B.v.multiplyScalar(-0.15); B.v.y = Math.abs(B.v.y); B.rolando = !B.dados.explode ? false : true; if (B.dados.explode || B.dados.tipo === 'dardo') fim = true; } }
        if (p.y <= r) {
          p.y = r; const vh = Math.hypot(B.v.x, B.v.z);
          if (B.dados.explode) { impacto(V, B.eng, p, null, 0, B.dados); fim = true; break; }
          if (B.dados.tipo === 'dardo') { fim = true; break; }
          if (Math.abs(B.v.y) > 3 && B.quiques < 6 && Math.abs(B.v.y) < vh * 0.6) { B.v.y = -B.v.y * 0.35; B.v.x *= 0.65; B.v.z *= 0.65; B.quiques++; const f = fx(B.eng); if (f) f.emitir(8, p, { x: 0, y: 1, z: 0 }, 0.8, { vida: 1.5, tam: 0.35, cor: new B.eng.THREE.Color(0x9b8b74) }); }   /* ricochete (tiro rasante) */
          else { B.v.y = 0; B.rolando = true; const atr = B.dados.tipo === 'pedra' ? 6 : 2.5; const f = Math.max(0, 1 - atr * h / Math.max(0.1, vh)) * Math.exp(-0.6 * h);   /* atrito de rolamento + arrasto no capim/terra */ B.v.x *= f; B.v.z *= f; B.mesh.rotation.z -= vh * h / r; if (vh < 0.25) fim = true; }
        }
      }
      if (fim || B.t > 30 || p.distanceTo(B.p0) > 2500) {
        B.eng.scene.remove(B.mesh); B.mesh.geometry.dispose(); B.mesh.material.dispose(); S.voos.splice(i, 1);
        /* a bala parada vira objeto do mapa (pode ser pega e recarregada) */
        if (fim && !B.dados.explode && B.dados.bala && V && V._map && window.MaoItens && MaoItens.criarObjeto && p.distanceTo(B.p0) < 2500) { try { const md = OD().REG['bala-canhao364'].modelos[B.dados.bala]; MaoItens.criarObjeto(V, { tipo: 'bala-canhao364', modelo: B.dados.bala, x: p.x, y: p.z, largura: md.w, profundidade: md.d, altura: md.h }); } catch (e) { /* ignora */ } }
        if (fim) toast('📏 Alcance: ' + f1(Math.hypot(p.x - B.p0.x, p.z - B.p0.z), 0) + ' m · voo ' + f1(B.t, 1) + ' s', 2600);
      }
    }
    for (let i = S.anims.length - 1; i >= 0; i--) { const A = S.anims[i]; A.t += dt; let k = Math.min(1, A.t / A.dur); try { A.fn(k, dt); } catch (e) { k = 1; } if (k >= 1) { S.anims.splice(i, 1); if (A.fim) try { A.fim(); } catch (e) { /* ignora */ } } }
    if (S.fx) S.fx.update(dt);
  }
  const animar = (dur, fn, fim) => S.anims.push({ t: 0, dur, fn, fim });

  /* ═════════════════════ CANHÃO: carregar, mirar, disparar ═════════════════════ */
  function proximoPasso(o) { const s = CAN(o); return { vazio: ['limpo', '🧽 limpar a alma (escova molhada — apaga brasas do tiro anterior)'], limpo: ['polvora', '🧨 pôr o cartucho de pólvora'], polvora: ['bala', '⚫ pôr a bala (do monte da guarnição)'], bala: ['socado', '🪵 socar (soquete empurra tudo até o fundo)'], socado: ['escorvado', '📍 escorvar (furar o cartucho e pôr pólvora fina no ouvido)'] }[s.estado] || null; }
  function disparar(view, o) {
    const eng = view && view._engine, T = eng && eng.THREE; if (!T) return; const cfg = CANHOES[OD().modeloDe(o)] || CANHOES.campanha12, s = CAN(o);
    if (s.estado !== 'escorvado') { toast('O canhão não está pronto: ' + ROT_EST[s.estado]); return; }
    const g = grupoDe(eng, o), cn = parte(g, 'cano364'); if (!cn) return; cn.updateMatrixWorld(true);
    const L = cfg.carreta === 'cama' ? cfg.L + 0.12 : cfg.L, boca = cn.localToWorld(new T.Vector3(L + 0.05, 0, 0)), base = cn.localToWorld(new T.Vector3(0, 0, 0)), dir = boca.clone().sub(base).normalize();
    const b = BALAS[s.bala || cfg.bala] || BALAS.ferro12, v0 = cfg.v0 * Math.sqrt(cl((s.carga || cfg.carga) / cfg.carga, 0.3, 1.6)) * (b.lata ? 0.85 : 1);
    if (window.Acess376) Acess376.som(o, { rotulo: 'pavio aceso', cat: 'efeitos' }); som(0.3, 2400, 0.5); toast('🔥 Pavio aceso…', 800);
    setTimeout(() => {
      if (b.lata) { for (let k = 0; k < 20; k++) { const d2 = dir.clone().add(new T.Vector3((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.12)).normalize(); lancar(eng, boca, d2.multiplyScalar(v0 * 0.9), { m: 0.12, d: 0.03, tipo: 'ferro', dono: o }); } }
      else lancar(eng, boca, dir.clone().multiplyScalar(v0), { m: b.m, d: b.d, Cd: b.corrente ? 0.9 : 0.47, tipo: b.pedra ? 'pedra' : 'ferro', bala: s.bala || cfg.bala, dono: o, explode: !!b.explode });
      const f = fx(eng); if (f) { f.emitir(90, boca, { x: dir.x * 8, y: dir.y * 8 + 0.6, z: dir.z * 8 }, 2.4, { vida: 5, tam: 1.0 }); const ouv = cn.localToWorld(new T.Vector3(0.12, 0.25, 0)); f.emitir(10, ouv, { x: 0, y: 2, z: 0 }, 0.3, { vida: 2, tam: 0.3 }); }
      const luz = new T.PointLight(0xffb060, 500, 40, 1.5); luz.position.copy(boca); eng.scene.add(luz); setTimeout(() => eng.scene.remove(luz), 110);
      if (window.Acess376) Acess376.som(boca, { rotulo: 'tiro de canhão', cat: 'impacto' }); som(1.6, 650, 1.0);
      /* recuo: quantidade de movimento da bala e dos gases → a carreta corre para trás (atrito freia) */
      const Mc = cfg.carreta === 'naval' ? 2600 : cfg.carreta === 'campanha' ? 1100 : cfg.carreta === 'morteiro' ? 1200 : 3500, vr = (b.m * v0 + (s.carga || cfg.carga) * 1200) / Mc, recuo = cfg.carreta === 'morteiro' || cfg.carreta === 'cama' ? Math.min(0.1, vr * vr / 40) : Math.min(2.5, vr * vr / (2 * 0.35 * G));
      const a = o.angulo || 0, x0 = o.x, y0 = o.y;
      animar(0.6, (k) => { const e = 1 - Math.pow(1 - k, 3); o.x = x0 - Math.cos(a) * recuo * e; o.y = y0 - Math.sin(a) * recuo * e; if (g) g.position.set(o.x, g.position.y, o.y); }, () => { gravar(o, { x: o.x, y: o.y, canhao364: Object.assign({}, CAN(o), { estado: 'vazio', bala: null }) }); try { V3()._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } });
      toast('💥 Fogo! v₀ ≈ ' + Math.round(v0) + ' m/s · recuo ' + f1(recuo, 2) + ' m', 2400);
    }, 700);
  }
  function mirar(o, dElev, dAz) { const cfg = CANHOES[OD().modeloDe(o)] || CANHOES.campanha12, s = CAN(o), e0 = s.elev != null ? s.elev : (cfg.carreta === 'morteiro' ? 0.78 : 0.05); const e = cl(e0 + (dElev || 0), cfg.elev[0], cfg.elev[1]); gravar(o, { canhao364: Object.assign({}, s, { elev: +e.toFixed(3) }), angulo: (o.angulo || 0) + (dAz || 0) }); try { const V = V3(); V._engine.rebuildObjectIncremental(o); } catch (er) { /* ignora */ } toast('🎯 Elevação ' + f1(e * 180 / Math.PI, 0) + '° · direção ' + f1(((o.angulo || 0) * 180 / Math.PI) % 360, 0) + '°', 1500); }
  function passo(o) { const p = proximoPasso(o); if (!p) return; const cfg = CANHOES[OD().modeloDe(o)] || CANHOES.campanha12, s = CAN(o); gravar(o, { canhao364: Object.assign({}, s, { estado: p[0], bala: p[0] === 'bala' ? (s.bala || cfg.bala) : s.bala }) }); toast('✔ ' + ROT_EST[p[0]], 1500); }

  /* ═════════════════════ MÁQUINAS DE CERCO: armar e disparar ═════════════════════ */
  function armar(o) { const s = (o.cerco364 || {}); if (s.armado) { toast('Já está armada.'); return; } gravar(o, { cerco364: Object.assign({}, s, { armado: true }) }); try { V3()._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } toast(o.tipo === 'trabuco364' ? '⛓ Braço baixado e preso; contrapeso no alto; pedra na funda.' : o.tipo === 'balista364' ? '⚙ Catraca puxou a corda; dardo na calha.' : '⚙ Sarilho torceu as cordas; pedra na colher.', 2200); }
  function dispararCerco(view, o) {
    const s = o.cerco364 || {}; if (!s.armado) { toast('Arme primeiro (E → armar).'); return; } const eng = view._engine, T = eng.THREE, md = OD().REG[o.tipo].modelos[OD().modeloDe(o)], pj = md.proj; if (!pj) return;
    const g = grupoDe(eng, o), br = parte(g, 'braco364'), forca = cl(+s.forca || 1, 0.5, 1.3);
    const fimDisparo = () => {
      g.updateMatrixWorld(true); const W = +o.largura || md.w, H = +o.altura || md.h;
      const so = parte(g, 'solta364'), p = so ? so.getWorldPosition(new T.Vector3()) : g.localToWorld(new T.Vector3(o.tipo === 'balista364' ? W * 0.5 : W * 0.15, o.tipo === 'balista364' ? (OD().modeloDe(o) === 'escorpiao' ? 1.2 : 1.3) : H * 0.85, 0)); if (so) so.visible = false;   /* [378ª] a pedra sai de onde ela está */
      const a = o.angulo || 0, v0 = pj.v0 * Math.sqrt(forca), v = new T.Vector3(Math.cos(a) * Math.cos(pj.ang), Math.sin(pj.ang), Math.sin(a) * Math.cos(pj.ang)).multiplyScalar(v0);
      lancar(eng, p, v, { m: pj.m, d: pj.d, Cd: pj.tipo === 'dardo' ? 0.1 : 0.5, tipo: pj.tipo, bala: pj.tipo === 'pedra' ? 'pedra' : null, dono: o });
      if (window.Acess376) Acess376.som(o, { rotulo: 'disparo', cat: 'impacto' }); som(0.5, 300, 0.6); gravar(o, { cerco364: Object.assign({}, o.cerco364 || {}, { armado: false }) }); setTimeout(() => { try { V3()._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }, o.tipo === 'balista364' ? 60 : 600);
    };
    if (br) {
      const tb = o.tipo === 'trabuco364', r0 = br.rotation.z, r1 = tb ? -0.1 : -0.262, fu = parte(g, 'funda364'), f0 = fu ? fu.rotation.z : 0;
      animar(tb ? 1.0 : 0.35, (k) => { br.rotation.z = r0 + (r1 - r0) * k * k; if (fu) fu.rotation.z = f0 + (Math.PI + 0.3 - f0) * k * k * k; }, () => { fimDisparo();
        /* o braço para no batente (ou balança com o contrapeso) até assentar */ animar(0.55, (k) => { const m = Math.exp(-4 * k) * Math.sin(k * (tb ? 7 : 16)); br.rotation.z = tb ? r1 - 0.25 * k - 0.12 * m : r1 + 0.1 * Math.abs(m); if (fu) fu.rotation.z = Math.PI + 0.3 + (0.35 + TAU - Math.PI - 0.3) * k; }); });
    } else {   /* [378ª] balista: os dois braços voltam e a corda solta o dardo */
      const aE = parte(g, 'arcoE364'), aD = parte(g, 'arcoD364'), cd = parte(g, 'corda364'), e0 = aE ? aE.rotation.y : 0, d0 = aD ? aD.rotation.y : 0; if (cd) cd.visible = false;
      if (aE && aD) animar(0.1, (k) => { aE.rotation.y = e0 + (0.1 - e0) * k * k; aD.rotation.y = d0 + (-0.1 - d0) * k * k; }, fimDisparo); else fimDisparo();
    }
    toast(o.tipo === 'trabuco364' ? '🪨 O contrapeso cai, o braço gira e a funda solta a pedra!' : o.tipo === 'balista364' ? '🏹 Gatilho solto — dardo lançado!' : '🪨 Braço solto contra o batente!', 2000);
  }
  function golpear(view, o) {
    const eng = view._engine, g = grupoDe(eng, o), tr = parte(g, 'tronco364'); if (!tr) { toast('Aríete de mão: precisa de 6 homens — aqui ele fica em exposição.'); return; }
    const x0 = tr.position.x; animar(1.2, (k) => { tr.position.x = x0 + Math.sin(k * Math.PI) * (k < 0.5 ? -0.6 : 0.9); tr.rotation.z = Math.sin(k * TAU) * 0.08; }, () => {
      const a = o.angulo || 0, W = +o.largura || 7, px = o.x + Math.cos(a) * (W / 2 + 0.6), pz = o.y + Math.sin(a) * (W / 2 + 0.6), T = eng.THREE, alvo = pontoEmObjeto(eng, px, 1.5, pz, o);
      if (window.Acess376) Acess376.som(o, { rotulo: 'golpe do aríete', cat: 'impacto' }); som(0.4, 180, 0.9); impacto(view, eng, new T.Vector3(px, 1.5, pz), alvo, 60000, { tipo: 'ariete' }); if (!alvo) toast('🐏 Golpe no vazio — aproxime o aríete de uma porta ou muro.', 1800);
    });
  }

  /* ═════════════════════ PAINÉIS ═════════════════════ */
  function painelCanhao(o) {
    const s = CAN(o), cfg = CANHOES[OD().modeloDe(o)] || CANHOES.campanha12, e = s.elev != null ? s.elev : (cfg.carreta === 'morteiro' ? 0.78 : 0.05);
    const ops = Object.keys(BALAS).filter((k) => !BALAS[k].pilha).map((k) => '<option value="' + k + '"' + ((s.bala || cfg.bala) === k ? ' selected' : '') + '>' + BALAS[k].rot + '</option>').join('');
    return '<div class="map-panel-section" id="can364"><div class="map-panel-section-title">💣 Canhão</div>'
      + '<div style="font-size:11px;opacity:.8">Calibre ' + f1(cfg.cal * 100, 1) + ' cm · carga ' + f1(cfg.carga, 1) + ' kg de pólvora negra · v₀ ≈ ' + cfg.v0 + ' m/s</div>'
      + '<div style="font-size:12px;margin:4px 0">Estado: <b>' + ROT_EST[s.estado] + '</b></div>'
      + '<label class="map-panel-field"><span>Elevação: ' + f1(e * 180 / Math.PI, 0) + '°</span><input type="range" data-cn="elev" min="' + Math.round(cfg.elev[0] * 180 / Math.PI) + '" max="' + Math.round(cfg.elev[1] * 180 / Math.PI) + '" step="1" value="' + Math.round(e * 180 / Math.PI) + '"></label>'
      + '<label class="map-panel-field"><span>Carga de pólvora (kg)</span><input type="number" data-cn="carga" min="' + f1(cfg.carga * 0.3, 1).replace(',', '.') + '" max="' + f1(cfg.carga * 1.6, 1).replace(',', '.') + '" step="0.1" value="' + (s.carga || cfg.carga) + '"></label>'
      + '<label class="map-panel-field"><span>Munição</span><select data-cn="bala">' + ops + '</select></label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-cn="carregar">⚙ Carregar tudo</button><button type="button" class="btn sm" data-cn="fogo">💥 Disparar</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px;line-height:1.4">No 3D (E no canhão): limpar → pólvora → bala → socar → escorvar → disparar; mirar ±5°. Com uma bala na mão, E na boca carrega. A bala que para no chão vira objeto e pode ser pega de novo.</div></div>';
  }
  function wireCanhao(panel, o, salvar) {
    const box = panel.querySelector('#can364'); if (!box) return; const up = (p) => salvar({ canhao364: Object.assign({}, CAN(o), p) });
    box.addEventListener('change', (e) => { const k = e.target.dataset.cn; if (k === 'elev') up({ elev: (+e.target.value || 0) * Math.PI / 180 }); else if (k === 'carga') up({ carga: +String(e.target.value).replace(',', '.') || null }); else if (k === 'bala') up({ bala: e.target.value }); });
    box.addEventListener('click', (e) => { const k = e.target.dataset && e.target.dataset.cn; if (k === 'carregar') up({ estado: 'escorvado' }); if (k === 'fogo') { const V = V3(); if (V && V._engine && document.body.classList.contains('view3d-aberto')) disparar(V, o); else toast('Abra o 3D para disparar.'); } });
  }
  function painelCerco(o) {
    const s = o.cerco364 || {}, md = OD().REG[o.tipo] && OD().REG[o.tipo].modelos[OD().modeloDe(o)];
    if (!md || !md.proj) return '<div class="map-panel-section"><div style="font-size:11px;opacity:.75">' + (o.tipo === 'ariete364' ? 'No 3D: E no aríete → golpear (balança o tronco e bate no que estiver na frente).' : 'No 3D: E na ponte levadiça baixa/levanta.') + '</div></div>';
    return '<div class="map-panel-section" id="cer364"><div class="map-panel-section-title">⚙ Máquina de cerco</div><div style="font-size:11px;opacity:.8">Projétil: ' + (md.proj.tipo === 'dardo' ? 'dardo' : 'pedra') + ' de ' + f1(md.proj.m, 1) + ' kg · v₀ ≈ ' + md.proj.v0 + ' m/s · ângulo de soltura ' + Math.round(md.proj.ang * 180 / Math.PI) + '°</div>'
      + '<label class="map-panel-field"><span>' + (o.tipo === 'trabuco364' ? 'Contrapeso' : 'Torção das cordas') + ': ' + Math.round((+s.forca || 1) * 100) + '%</span><input type="range" min="50" max="130" step="5" data-ce="forca" value="' + Math.round((+s.forca || 1) * 100) + '"></label>'
      + '<div style="font-size:11px;opacity:.75">No 3D: E → armar, depois E → disparar. Estado: <b>' + (s.armado ? 'armada' : 'desarmada') + '</b>.</div></div>';
  }
  function wireCerco(panel, o, salvar) { const r = panel.querySelector('[data-ce="forca"]'); if (r) r.addEventListener('change', () => salvar({ cerco364: Object.assign({}, o.cerco364 || {}, { forca: (+r.value || 100) / 100 }) })); }

  /* ═════════════════════ MODO ESTUDO ═════════════════════ */
  function balistica(v0, ang, k, dt) { let x = 0, y = 0, vx = v0 * Math.cos(ang), vy = v0 * Math.sin(ang), t = 0; const pts = [[0, 0]]; let hmax = 0; while (t < 200) { const sp = Math.hypot(vx, vy); vx -= k * sp * vx * dt; vy -= (G + k * sp * vy) * dt; x += vx * dt; y += vy * dt; t += dt; hmax = Math.max(hmax, y); pts.push([x, y]); if (y < 0) break; } return { pts, alcance: x, t, hmax, vf: Math.hypot(vx, vy) }; }
  const HIST = [
    [-3000, 'Funda, arco simples, lança e maça', 'Armas de impulso muscular; o arco composto (madeira, chifre e tendão) dá mais energia com um arco curto.'],
    [-1700, 'Carro de guerra', 'Plataforma móvel para arqueiros; exige terreno plano e cavalos caros.'],
    [-400, 'Gastrafeta e balista (Siracusa)', 'O arco ficou forte demais para os braços: nasce a catraca e, depois, a TORÇÃO (feixes de tendão torcido), que guarda muito mais energia.'],
    [-50, 'Escorpião e onagro romanos', 'Padronização: os engenheiros calculavam o diâmetro do feixe pela massa do projétil (fórmula de Fílon/Héron, raiz cúbica).'],
    [600, 'Trabuco de tração (China → Islã → Europa)', 'Sem cordas torcidas (que perdem força com a umidade): homens puxam cordas no braço curto.'],
    [1150, 'Trabuco de contrapeso', 'Um contrapeso de toneladas substitui os homens: tiro repetível, pedras de 50–150 kg, alcance ~250 m. Resposta: muralhas mais grossas.'],
    [900, 'Pólvora (China)', 'Salitre + enxofre + carvão: queima rápida que gera gases quentes — primeiro em lanças de fogo e foguetes.'],
    [1326, 'Primeiros canhões na Europa', 'Vasos de ferro ou bronze disparando dardos; perigosos — estouravam.'],
    [1450, 'Bombardas (cerco de Constantinopla, 1453)', 'Aduelas de ferro forjado com aros, como um barril; pedras de centenas de kg. Problema: o cano estourava e recarregar levava horas.'],
    [1500, 'Bronze fundido, munhões e colubrinas', 'Cano fundido de uma peça (mais seguro), munhões para mudar a elevação, carreta com rodas: o canhão vai ao campo. Resposta: o forte em estrela (trace italienne), baixo e angulado.'],
    [1700, 'Padronização dos calibres (6, 12, 24 libras)', 'Gribeauval e outros: peças intercambiáveis, carretas leves, alças de mira.'],
    [1800, 'Granadas, obuses e metralha', 'Tiro curvo com projétil explosivo; a lata de metralha vira uma "espingarda gigante" contra infantaria a curta distância.'],
    [1860, 'Raiamento e retrocarga', 'A alma raiada faz o projétil alongado girar (estável e preciso); carregar pela culatra é mais rápido e protege a guarnição.'],
    [1897, 'Freio de recuo hidropneumático', 'O cano recua sobre a carreta e volta sozinho: a peça não sai do lugar e não precisa reapontar a cada tiro (tiro rápido).'],
    [1916, 'Tanque', 'Para atravessar trincheiras e arame farpado sob metralhadoras: blindagem + lagartas + canhão.'],
  ];
  const PROBS = [
    ['O cano estourava', 'Ferro forjado em aduelas com aros → bronze fundido inteiro → ferro fundido em molde com núcleo → aço; provas de pressão com carga dobrada antes de aceitar a peça.'],
    ['Recuo violento', 'Carreta com rodas e retranca de cordas (naval) → cunhas e freios → recuo do cano sobre trilhos com freio hidráulico e mola.'],
    ['Carregar pela boca era lento e perigoso', 'Escovar a alma molhada (apagar brasas), cartuchos prontos de pólvora → retrocarga com obturador.'],
    ['Pouca precisão', 'Folga (vento) entre bala e alma; balas não perfeitamente redondas → calibres padronizados, alças de mira, quadrante → raiamento e projéteis alongados.'],
    ['Peso e mobilidade', 'Bombardas em cama fixa → bronze mais fino com carreta de flecha e armão puxado por cavalos (artilharia a cavalo).'],
    ['Umidade e pólvora', 'Pólvora em grão (corned) que queima por igual e resiste à umidade; paióis secos.'],
    ['Máquinas de torção perdiam força', 'Feixes de tendão/cabelo sensíveis à umidade → trabuco de contrapeso (a gravidade não falha).'],
  ];
  function estudo(abaInicial) {
    if (!window.EstudoLab357) { toast('Modo estudo indisponível.'); return; } const D = EstudoLab357.D;
    EstudoLab357.abrir({ titulo: 'Canhão, bala de canhão e armas antigas', icone: '💣', st: { elev: 10, carga: 1, ar: true, bala: 'ferro12', fase: 0, mc: 6, hist: 0, maq: 'trabuco', forca: 1 },
      abas: [
        { k: 'hist', rot: '📜 História', ctl: [{ k: 'hist', rot: 'Época', tipo: 'range', min: 0, max: HIST.length - 1, step: 1 }],
          texto: (st) => { const h = HIST.slice().sort((a, b) => a[0] - b[0])[Math.round(st.hist)]; return '<h4>' + (h[0] < 0 ? -h[0] + ' a.C.' : h[0] + ' d.C.') + ' — ' + h[1] + '</h4><p>' + h[2] + '</p><p style="opacity:.75">Cada arma nova criou um impasse (a defesa ficou para trás) e cada defesa nova pediu uma arma mais forte: muralha alta → trabuco; muralha medieval → canhão; forte em estrela → artilharia de cerco e morteiros; trincheira e metralhadora → tanque.</p>'; },
          desenhar(g, W, H, st) { const L = HIST.slice().sort((a, b) => a[0] - b[0]), x0 = 40, x1 = W - 40, y = H * 0.55, t0 = -3000, t1 = 1950, X = (t) => x0 + (x1 - x0) * Math.pow((t - t0) / (t1 - t0), 2.2); g.strokeStyle = '#475569'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
            L.forEach((h, i) => { const x = X(h[0]), on = i === Math.round(st.hist); g.fillStyle = on ? '#facc15' : '#38bdf8'; g.beginPath(); g.arc(x, y, on ? 8 : 5, 0, 7); g.fill(); g.save(); g.translate(x, y + (i % 2 ? 22 : -22)); g.rotate(-0.6); D.texto(g, h[1].slice(0, 26), 0, 0, on ? '#fde68a' : '#94a3b8', on ? 12 : 10); g.restore(); });
            [[-3000, 'antiguidade'], [500, 'idade média'], [1450, 'pólvora'], [1850, 'industrial']].forEach(([t, r]) => D.texto(g, r, X(t), H * 0.2, '#64748b', 12)); } },
        { k: 'func', rot: '💥 Como funciona', ctl: [{ k: 'fase', rot: 'Etapa', tipo: 'range', min: 0, max: 7, step: 1 }, { tipo: 'botao', rot: '▶ animar', acao: (st) => { st.anim = 0; } }],
          texto: (st) => { const F = ['<b>Limpar</b>: a escova molhada apaga brasas do tiro anterior (senão a pólvora nova explode na cara de quem carrega).', '<b>Pólvora</b>: o cartucho de pano com pólvora negra (75% salitre, 15% carvão, 10% enxofre) vai ao fundo.', '<b>Bucha</b>: separa a pólvora da bala e veda.', '<b>Bala</b>: entra com folga ("vento") de alguns milímetros.', '<b>Socar</b>: o soquete empurra tudo até o fundo, sem vãos.', '<b>Escorvar</b>: o agulheiro fura o cartucho pelo ouvido e põe pólvora fina.', '<b>Fogo</b>: o bota-fogo acende a escorva; a chama desce pelo ouvido; a pólvora queima em milissegundos e vira gás quente a milhares de atmosferas, que empurra a bala pela alma.', '<b>Recuo</b>: a mesma força empurra o canhão para trás (ação e reação). A carreta corre e é empurrada de volta à posição.']; return '<p>' + F[Math.round(st.fase)] + '</p><p style="opacity:.75">Guarnição de um canhão de campanha: 6 a 8 homens; ritmo de 2 a 3 tiros por minuto.</p>'; },
          desenhar(g, W, H, st, dt) { if (st.anim != null) { st.anim += dt * 0.8; st.fase = Math.min(7, Math.floor(st.anim)); if (st.anim > 8.5) st.anim = null; } const f = Math.round(st.fase), x0 = W * 0.12, y = H * 0.5, L = W * 0.62, r = H * 0.08;
            g.fillStyle = '#7c5a3a'; g.fillRect(x0 - 20, y - r * 2.4, L + 20, r * 4.8); g.fillStyle = '#0b1220'; g.fillRect(x0, y - r, L + 4, r * 2);   /* corte do cano */
            if (f >= 1) { g.fillStyle = '#334155'; g.fillRect(x0 + 2, y - r + 2, L * 0.12, r * 2 - 4); D.texto(g, 'pólvora', x0 + L * 0.06, y + r * 1.8, '#94a3b8', 11, 'center'); }
            if (f >= 2) { g.fillStyle = '#a3a3a3'; g.fillRect(x0 + L * 0.13, y - r + 2, 6, r * 2 - 4); }
            const bx = f >= 6 ? x0 + L * 0.15 + Math.min(L * 1.2, (st.anim != null && st.anim > 6 ? (st.anim - 6) * L * 1.5 : L * 0.9)) : f >= 4 ? x0 + L * 0.15 + r : f >= 3 ? x0 + L * 0.85 : -99;
            if (bx > 0) { g.fillStyle = '#1f2937'; g.beginPath(); g.arc(bx, y, r * 0.85, 0, 7); g.fill(); g.strokeStyle = '#64748b'; g.stroke(); }
            if (f === 4) { g.fillStyle = '#a16207'; g.fillRect(x0 + L * 0.15 + r * 2, y - 5, L, 10); D.texto(g, 'soquete', x0 + L * 0.7, y - 14, '#fde68a', 11); }
            if (f >= 5) { g.fillStyle = '#f97316'; g.fillRect(x0 + L * 0.05, y - r * 2.4, 4, r * 1.4); D.texto(g, 'ouvido', x0 + L * 0.05, y - r * 2.8, '#fdba74', 11, 'center'); }
            if (f >= 6) { g.fillStyle = 'rgba(249,115,22,.55)'; g.fillRect(x0 + 2, y - r + 2, Math.max(0, Math.min(L, bx - x0 - r)), r * 2 - 4); for (let i = 0; i < 6; i++) D.seta(g, x0 + 10 + i * 14, y, x0 + 24 + i * 14, y, '#fde68a', 1.5); }
            if (f >= 7) { D.seta(g, x0 + L * 0.5, y + r * 3.4, x0 + L * 0.5 - 80, y + r * 3.4, '#f87171', 3); D.texto(g, 'recuo', x0 + L * 0.5 - 40, y + r * 4.2, '#fca5a5', 12, 'center'); D.seta(g, x0 + L + 20, y - r * 3.2, x0 + L + 100, y - r * 3.2, '#4ade80', 3); D.texto(g, 'bala', x0 + L + 60, y - r * 4, '#86efac', 12, 'center'); } } },
        { k: 'bal', rot: '🎯 Balística', ctl: [{ k: 'elev', rot: 'Elevação (°)', tipo: 'range', min: 0, max: 60, step: 1 }, { k: 'carga', rot: 'Carga (×)', tipo: 'range', min: 0.4, max: 1.5, step: 0.05 }, { k: 'ar', rot: 'com resistência do ar', tipo: 'check' }, { k: 'bala', rot: 'Bala', tipo: 'select', ops: [['ferro6', '6 lb'], ['ferro12', '12 lb'], ['ferro24', '24 lb'], ['pedra', 'pedra 90 kg']] }],
          texto: (st) => { const b = BALAS[st.bala], v0 = (st.bala === 'pedra' ? 150 : 440) * Math.sqrt(st.carga), k = st.ar ? 0.5 * 1.2 * 0.47 * Math.PI * b.d * b.d / 4 / b.m : 0, r = balistica(v0, st.elev * Math.PI / 180, k, 0.01), r0 = balistica(v0, st.elev * Math.PI / 180, 0, 0.01); return '<h4>Trajetória</h4><p>v₀ = ' + Math.round(v0) + ' m/s · alcance <b>' + f1(r.alcance, 0) + ' m</b> (no vácuo seria ' + f1(r0.alcance, 0) + ' m) · voo ' + f1(r.t, 1) + ' s · altura máx. ' + f1(r.hmax, 0) + ' m · chega a ' + Math.round(r.vf) + ' m/s.</p><p>Sem ar a trajetória é uma parábola e o melhor ângulo é 45°. Com ar, a força de arrasto (½·ρ·Cd·A·v²) freia muito uma bala rápida: a curva cai mais íngreme no fim e o melhor ângulo fica abaixo de 45°. Balas pesadas e grandes (mais massa por área) perdem menos velocidade.</p><p style="opacity:.75">Tiro rasante (0–5°): a bala quica no chão e segue rolando — era assim que o canhão de campanha atravessava fileiras.</p>'; },
          desenhar(g, W, H, st) { const b = BALAS[st.bala], v0 = (st.bala === 'pedra' ? 150 : 440) * Math.sqrt(st.carga), k = 0.5 * 1.2 * 0.47 * Math.PI * b.d * b.d / 4 / b.m, a = st.elev * Math.PI / 180, r = balistica(v0, a, st.ar ? k : 0, 0.02), r0 = balistica(v0, a, 0, 0.02);
            const xm = Math.max(r0.alcance, r.alcance, 100), ym = Math.max(r0.hmax, 20), s = Math.min((W - 80) / xm, (H - 70) / ym), ox = 40, oy = H - 35; g.strokeStyle = '#334155'; g.beginPath(); g.moveTo(ox, oy); g.lineTo(W - 20, oy); g.stroke();
            const linha = (pts, cor, dash) => { g.setLineDash(dash || []); g.strokeStyle = cor; g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], i) => { const px = ox + x * s, py = oy - Math.max(0, y) * s; if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.stroke(); g.setLineDash([]); };
            linha(r0.pts, '#64748b', [6, 5]); if (st.ar) linha(r.pts, '#facc15'); D.texto(g, f1(r.alcance, 0) + ' m', ox + r.alcance * s, oy + 14, '#fde68a', 12, 'center'); D.texto(g, 'vácuo: ' + f1(r0.alcance, 0) + ' m', ox + r0.alcance * s, oy - 12, '#94a3b8', 11, 'center');
            g.save(); g.translate(ox, oy); g.rotate(-a); g.fillStyle = '#b0793f'; g.fillRect(-10, -6, 40, 12); g.restore(); } },
        { k: 'recuo', rot: '↔ Recuo', ctl: [{ k: 'mc', rot: 'Massa do canhão + carreta (×100 kg)', tipo: 'range', min: 3, max: 40, step: 1 }],
          texto: (st) => { const mb = 5.44, v = 440, mg = 1.1, M = st.mc * 100, V = (mb * v + mg * 1200) / M; return '<h4>Ação e reação (quantidade de movimento)</h4><p>Antes do tiro tudo está parado (momento zero). Depois: bala (' + mb + ' kg × ' + v + ' m/s) + gases (' + mg + ' kg × ~1 200 m/s) para a frente = canhão (' + M + ' kg × V) para trás → <b>V ≈ ' + f1(V, 2) + ' m/s</b>. Com atrito de rolamento, a carreta anda ≈ ' + f1(V * V / (2 * 0.35 * G), 2) + ' m.</p><p>Soluções históricas: carreta pesada; retranca de cordas nos navios; rampas e cunhas; no fim do século XIX, o freio hidropneumático (o cano recua e volta, a carreta fica parada).</p>'; },
          desenhar(g, W, H, st) { const M = st.mc * 100, V = (5.44 * 440 + 1.1 * 1200) / M, t = (st.t % 3), x = W * 0.45 - Math.min(W * 0.22, V * V / (2 * 0.35 * G) * 40 * Math.min(1, t)), y = H * 0.6; g.fillStyle = '#7c5a3a'; g.fillRect(x - 60, y - 20, 120, 24); g.fillStyle = '#b0793f'; g.fillRect(x - 40, y - 38, 110, 16); g.strokeStyle = '#94a3b8'; g.lineWidth = 3; [-40, 40].forEach((d) => { g.beginPath(); g.arc(x + d, y + 12, 22, 0, 7); g.stroke(); });
            const bx = W * 0.45 + 70 + t * W * 0.4; if (bx < W) { g.fillStyle = '#1f2937'; g.beginPath(); g.arc(bx, y - 30, 7, 0, 7); g.fill(); } D.seta(g, x, y + 50, x - 70, y + 50, '#f87171', 3); D.texto(g, 'M·V', x - 35, y + 66, '#fca5a5', 12, 'center'); D.seta(g, W * 0.6, y - 60, W * 0.6 + 80, y - 60, '#4ade80', 3); D.texto(g, 'm·v', W * 0.6 + 40, y - 74, '#86efac', 12, 'center'); } },
        { k: 'maq', rot: '🏰 Máquinas de cerco', ctl: [{ k: 'maq', rot: 'Máquina', tipo: 'select', ops: [['trabuco', 'Trabuco de contrapeso'], ['catapulta', 'Catapulta de torção'], ['balista', 'Balista']] }, { k: 'forca', rot: 'Contrapeso / torção (×)', tipo: 'range', min: 0.5, max: 1.5, step: 0.05 }],
          texto: (st) => { const T = { trabuco: ['Contrapeso (gravidade)', 'Energia potencial: E = M·g·h. Um contrapeso de 6 t caindo ~4 m libera ~235 kJ; o braço longo (alavanca 4–6 : 1) e a FUNDA (que alonga o braço e solta no ângulo certo) transformam isso em velocidade da pedra. Rendimento típico 30–60% (o resto vira giro do braço, atrito e balanço do contrapeso; o contrapeso articulado rende mais).', 6000 * G * 4 * st.forca * 0.5, 100], catapulta: ['Torção (cordas de tendão torcidas)', 'Energia elástica guardada no feixe torcido; o braço gira até bater no batente acolchoado e a pedra sai da colher. Sensível à umidade (as cordas afrouxam).', 18000 * st.forca, 25], balista: ['Torção + tensão (dois braços como um arco)', 'Dois feixes torcidos movem dois braços; a corda empurra o dardo pela calha. Tiro quase reto e preciso: "artilharia" de precisão contra pessoas e máquinas.', 9000 * st.forca, 3] }[st.maq]; const v = Math.sqrt(2 * T[2] / T[3]); return '<h4>' + T[0] + '</h4><p>' + T[1] + '</p><p>Energia útil ≈ <b>' + f1(T[2] / 1000, 1) + ' kJ</b> → projétil de ' + T[3] + ' kg sai a ≈ <b>' + f1(v, 0) + ' m/s</b>; alcance (45°, sem ar) ≈ ' + f1(v * v / G, 0) + ' m.</p>'; },
          desenhar(g, W, H, st) { const t = st.t % 4, k = Math.min(1, Math.max(0, (t - 1) / 0.8)), cx = W * 0.35, cy = H * 0.62; g.strokeStyle = '#7c5a3a'; g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 60, cy + 60); g.lineTo(cx, cy - 20); g.lineTo(cx + 60, cy + 60); g.stroke();
            if (st.maq === 'trabuco') { const a = -2.2 + k * k * 3.1, L1 = 150, L2 = 40; const px = cx + Math.cos(a) * L1, py = cy - 20 + Math.sin(a) * L1, qx = cx - Math.cos(a) * L2, qy = cy - 20 - Math.sin(a) * L2; g.lineWidth = 6; g.beginPath(); g.moveTo(qx, qy); g.lineTo(px, py); g.stroke(); g.fillStyle = '#475569'; g.fillRect(qx - 20, qy, 40, 40); D.texto(g, 'M', qx, qy + 20, '#e2e8f0', 13, 'center'); if (k < 1) { g.strokeStyle = '#d6c08f'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 30 * (1 - k), py + 50 * (1 - k)); g.stroke(); } }
            else { const a = -0.3 - k * 1.5, L1 = 120; const px = cx + Math.cos(Math.PI + a) * -L1, py = cy - 20 + Math.sin(a) * L1; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy - 20); g.lineTo(px, py); g.stroke(); g.fillStyle = '#d6c08f'; g.beginPath(); g.arc(cx, cy - 20, 14, 0, 7); g.fill(); }
            if (k >= 1) { const u = (t - 1.8) * 1.2, x = cx + 150 + u * 160, y = cy - 160 + u * u * 120 - u * 60; if (y < cy + 60) { g.fillStyle = '#8b8a85'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); } } } },
        { k: 'prob', rot: '⚠ Impasses e soluções', ctl: [],
          texto: () => '<h4>Problemas e soluções</h4>' + PROBS.map(([p, s]) => '<p><b>' + p + '</b> → ' + s + '</p>').join(''),
          desenhar(g, W, H) { PROBS.forEach(([p], i) => { const y = 30 + i * (H - 40) / PROBS.length; D.caixa(g, 20, y, W * 0.42, 28, '#7f1d1d', '#f87171'); D.texto(g, p, 30, y + 14, '#fee2e2', 12); D.seta(g, W * 0.45 + 10, y + 14, W * 0.52, y + 14, '#94a3b8', 2); D.caixa(g, W * 0.53, y, W * 0.44, 28, '#14532d', '#4ade80'); D.texto(g, PROBS[i][1].split('→').pop().trim().slice(0, 48), W * 0.53 + 8, y + 14, '#dcfce7', 11); }); } },
      ],
      roteiro: [{ aba: 'hist', st: { hist: 0 }, txt: 'As primeiras armas usavam só a força dos músculos: funda, arco, lança.' }, { aba: 'hist', st: { hist: 4 }, txt: 'A torção e o contrapeso guardaram muito mais energia: catapultas e trabucos derrubavam muralhas.' }, { aba: 'func', st: { anim: 0 }, txt: 'O canhão usa a pólvora: limpar, pólvora, bucha, bala, socar, escorvar e fogo.' }, { aba: 'bal', st: { elev: 30, ar: true }, txt: 'A bala voa numa curva; o ar encurta muito o alcance.' }, { aba: 'recuo', txt: 'Ação e reação: o canhão recua.' }, { aba: 'prob', txt: 'Cada problema — cano que estoura, recuo, lentidão, precisão — teve sua solução.' }],
    }, { aba: abaInicial });
  }

  /* ═════════════════════ REGISTRO ═════════════════════ */
  function registrar() {
    const O = OD(); if (!O || !O.registrar) return false; if (O.REG.canhao364) return true;
    const mc = {}; Object.keys(CANHOES).forEach((k) => { const c = CANHOES[k], e = extCanhao(c), w = +(e[1] - e[0]).toFixed(2), d = c.carreta === 'campanha' ? 1.75 : c.carreta === 'naval' ? 1.0 : 1.0, h = c.carreta === 'campanha' ? 1.6 : c.carreta === 'morteiro' ? 1.1 : 1.3; mc[k] = { rotulo: c.rot, w, d, h, semProto353: true, build: (P, cx) => construirCanhao(P, cx, k) }; });
    O.registrar('canhao364', { rotulo: 'Canhão (funcional: carregar, mirar, disparar; bombarda, colubrina, campanha, naval, obus, morteiro)', padrao: 'campanha12', icone: '💣', semProto353: true, semEmpilhar: true, modelos: mc, painelExtra: painelCanhao, wireExtra: (p, o, ctx, salvar) => wireCanhao(p, o, salvar) });
    const mb = {}; Object.keys(BALAS).forEach((k) => { const b = BALAS[k], w = b.pilha ? b.d * 4.4 : b.corrente ? 0.62 : b.d, h = b.pilha ? b.d * 3.6 : b.lata ? 0.23 : b.d + (b.explode ? 0.05 : 0); mb[k] = { rotulo: b.rot, w, d: b.pilha ? b.d * 4.4 : b.d, h, build: (P, cx) => construirBala(P, cx, k) }; });
    O.registrar('bala-canhao364', { rotulo: 'Bala de canhão (ferro 6/12/24 lb, pedra, encadeada, granada, metralha, pilha)', padrao: 'ferro12', icone: '⚫', modelos: mb });
    Object.keys(CERCO).forEach((t) => { const def = CERCO[t], mods = {}; Object.keys(def.modelos).forEach((k) => { mods[k] = Object.assign({ semProto353: true }, def.modelos[k], { build: (P, cx) => construirCerco(P, cx, t, k) }); }); O.registrar(t, { rotulo: def.rotulo, padrao: Object.keys(def.modelos)[0], icone: def.icone, semProto353: true, semEmpilhar: true, modelos: mods, painelExtra: painelCerco, wireExtra: (p, o, ctx, salvar) => wireCerco(p, o, salvar) }); });
    const mm = {}; Object.keys(MAO).forEach((k) => { mm[k] = Object.assign({}, MAO[k], { build: (P, cx) => construirMao(P, cx, k) }); });
    O.registrar('armas-mao364', { rotulo: 'Armas de mão antigas (gládio, espada longa, lança, machado, maça, arco, besta, funda, escudos)', padrao: 'gladio', icone: '🗡️', modelos: mm });
    try { if (window.ObjCategorias && ObjCategorias.definir) ['canhao364', 'bala-canhao364', 'armas-mao364'].concat(Object.keys(CERCO)).forEach((t) => ObjCategorias.definir(t, 'cidade')); } catch (e) { /* ignora */ }
    return true;
  }
  function interacoes() {
    const I = window.Interacao, M = window.MaoItens; if (!I || !I.registrar || !M || !M.registrarAlvos) return false; if (I._arm364) return true; I._arm364 = true;
    const opcoes = (o, view) => { const out = [], p = proximoPasso(o); if (p) out.push({ rotulo: p[1], executar: () => passo(o) }); else out.push({ rotulo: '💥 DISPARAR (acender o pavio)', executar: () => disparar(view || V3(), o) }); out.push({ rotulo: '⬆ elevar 5°', executar: () => mirar(o, 5 * Math.PI / 180, 0) }, { rotulo: '⬇ abaixar 5°', executar: () => mirar(o, -5 * Math.PI / 180, 0) }, { rotulo: '↺ girar 5° (esquerda)', executar: () => mirar(o, 0, -5 * Math.PI / 180) }, { rotulo: '↻ girar 5° (direita)', executar: () => mirar(o, 0, 5 * Math.PI / 180) }); return out; };
    const lista = (o, view) => opcoes(o, view);
    [0, 1, 2, 3, 4].forEach((i) => I.registrar({ id: 'canhao364-' + i, prioridade: 30 - i, alvo(m, view) { const o = m && m.obj; if (!o || o.tipo !== 'canhao364' || m.dist > 4 || (M.segurando && M.segurando())) return null; return lista(o, view)[i] || null; } }));
    I.registrar({ id: 'cerco364', prioridade: 30, alvo(m, view) { const o = m && m.obj; if (!o || !CERCO[o.tipo] || m.dist > 8) return null; if (o.tipo === 'ariete364') return { rotulo: '🐏 golpear com o aríete', executar: () => golpear(view || V3(), o) }; if (o.tipo === 'torre-cerco364') return null; return (o.cerco364 || {}).armado ? { rotulo: '🎯 disparar', executar: () => dispararCerco(view || V3(), o) } : { rotulo: '⚙ armar (puxar, torcer, carregar)', executar: () => armar(o) }; } });
    I.registrar({ id: 'bala364-pegar', prioridade: 26, alvo(m, view) { const o = m && m.obj; if (!o || o.tipo !== 'bala-canhao364' || m.dist > 2.5 || (M.segurando && M.segurando())) return null; const mk = OD().modeloDe(o); if (mk === 'pilha') return { rotulo: 'pegar uma bala da pilha', executar: () => M.segurar(view || V3(), 'bala-canhao364', { modelo: 'ferro12' }) }; return { rotulo: 'pegar a bala (vai para a mão)', executar: () => { const v = view || V3(), dados = JSON.parse(JSON.stringify(o)); M.tirarObjeto(v, o); M.segurar(v, 'bala-canhao364', { modelo: mk }, { desfazer: () => M.criarObjeto(v, dados) }); } }; } });
    M.registrarAlvos((view, tipo, mao) => {
      if (tipo !== 'bala-canhao364') return []; const eng = view._engine, T = eng.THREE, out = [], mk = mao && mao.dados && mao.dados.modelo;
      (view._map.objects || []).forEach((o) => { if (o.tipo !== 'canhao364') return; const s = CAN(o); if (s.estado !== 'polvora') return; const g = grupoDe(eng, o), cn = parte(g, 'cano364'); if (!cn) return; const cfg = CANHOES[OD().modeloDe(o)] || CANHOES.campanha12; cn.updateMatrixWorld(true);
        const w = cn.localToWorld(new T.Vector3((cfg.carreta === 'cama' ? cfg.L + 0.12 : cfg.L) + 0.02, 0, 0)), q = cn.getWorldQuaternion(new T.Quaternion());
        out.push({ w, q, rotulo: 'boca do canhão', acao: 'Pôr a bala no canhão', encaixar: () => { gravar(o, { canhao364: Object.assign({}, CAN(o), { estado: 'bala', bala: mk || cfg.bala }) }); toast('⚫ Bala na boca — agora socar (E no canhão).'); } }); });
      return out;
    });
    return true;
  }
  function ganchoQuadro() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) return false; if (E._arm364) return true; E._arm364 = true; E.porQuadro.push((dt, view) => { try { quadro(dt, view || V3()); } catch (e) { /* ignora */ } }); return true; }
  function regEstudo() { if (!window.EstudoLab357 || !EstudoLab357.registrar) return false; EstudoLab357.registrar('canhao364', 'Canhão: história, funcionamento, balística, recuo, cerco e impasses', () => estudo('func')); EstudoLab357.registrar('bala-canhao364', 'Bala de canhão: balística e recuo', () => estudo('bal')); Object.keys(CERCO).forEach((t) => EstudoLab357.registrar(t, 'Máquinas de cerco e história das armas', () => estudo('maq'))); EstudoLab357.registrar('armas-mao364', 'História das armas de guerra', () => estudo('hist')); return true; }
  function docs() {
    const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) return false; const add = (k, r, u, m) => { if (!D[k]) D[k] = { r, u, m }; };
    add('canhao364', 'Canhões de alma lisa: bombarda (séc. XV), colubrina (XVI), campanha de bronze de 12 lb (XIX), naval de 24 lb, obus e morteiro.', 'E no canhão: limpar → pólvora → bala → socar → escorvar → disparar; mirar ±5°. Painel: elevação, carga, munição, carregar tudo, disparar. 🔬 Modo estudo.', 'Campanha 12 lb (tipo Napoleão 1857): 1,91 m, calibre 11,7–12,1 cm, 626 kg (1 200 kg com carreta), carga 1,1 kg, v₀ ≈ 440 m/s, alcance ≈ 1 480 m a 5°, guarnição 4.');
    add('bala-canhao364', 'Balas de ferro de 6, 12 e 24 libras, pedra de bombarda, encadeada, granada oca, lata de metralha e pilha piramidal.', 'E pega a bala; com ela na mão, E na boca do canhão (depois da pólvora) carrega.', '12 lb: Ø 11,7 cm, 5,4 kg (ferro fundido, 7,2 g/cm³).');
    add('catapulta364', 'Mangonel e onagro de torção.', 'E: armar, depois disparar (pedra).', 'Pedra de 15–25 kg, alcance de 150–300 m.');
    add('trabuco364', 'Trabuco de contrapeso (séc. XII–XV) e de tração.', 'E: armar, depois disparar (o contrapeso cai e a funda solta a pedra).', 'Contrapeso de até 10 t, pedra de 50–150 kg, alcance ~200–300 m.');
    add('balista364', 'Balista e escorpião (torção, dardos).', 'E: armar, depois disparar.', 'Dardo de 0,6–3 kg, até ~400 m.');
    add('ariete364', 'Aríete coberto (testudo) e de mão.', 'E: golpear.', 'Tronco de 6–7 m com cabeça de ferro.');
    add('torre-cerco364', 'Torre de cerco (helépole).', 'E na ponte levadiça.', '3 andares, ~12 m, coberta de couro molhado contra fogo.');
    add('armas-mao364', 'Armas de mão: gládio, espada longa, lança, machado, maça, arco longo, besta, funda e escudos.', 'Exposição (objetos decorativos).', 'Gládio ~70 cm; arco longo ~1,9 m; scutum 1,1 × 0,7 m.');
    return true;
  }
  const passos = [registrar, interacoes, ganchoQuadro, regEstudo, docs], feitos = passos.map(() => false); let n = 0;
  const tm = setInterval(() => { passos.forEach((f, i) => { if (!feitos[i]) try { feitos[i] = !!f(); } catch (e) { console.warn('[364J] armas', e); feitos[i] = true; } }); if (feitos.every(Boolean) || ++n > 160) clearInterval(tm); }, 250);
  window.Armas364 = { CANHOES, BALAS, CERCO, MAO, disparar, dispararCerco, armar, golpear, passo, mirar, estudo, balistica, S, lancar };
})();
