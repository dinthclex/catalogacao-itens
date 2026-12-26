/* =====================================================================================================================
 * js/objetos/aeronaves-historicas-365.js — [365ª rodada, lote 6] AVIÕES HISTÓRICOS REFEITOS E PILOTÁVEIS (window.AvioesHist365)
 *
 * Pedidos (resumo):
 *  • 14-bis: "haste vertical de madeira voando", "a parte da frente flutuando", "deve haver hastes para servir de armação da parte da frente",
 *    "essa parte é móvel para direcionar o vento", "deve haver um eixo entre as rodas", materiais "hastes de bambu, seda japonesa e fios de
 *    aço de piano"; "o avião deve ser um veículo que se pode dirigir, decolar, pousar, manobrar. Faça o mesmo para todos os aviões históricos."
 *  • Blériot XI: "as hastes estão voando, devem ficar ligadas à estrutura".
 *  • Wright Flyer: "detalhe mais os motores e a mecânica de funcionamento e movimentação".
 *  • "Planador de Otto Lilienthal (1894)": materiais e estrutura pesquisados; mais detalhes e articulações ("coloque ossos se for preciso").
 *
 * Pesquisa (nota assets/pesquisas/aeronaves-historicas-voo-365.md):
 *  • 14-bis (1906): estrutura de BAMBU e pinho com juntas de alumínio, entelagem de SEDA japonesa envernizada, estais de corda de PIANO;
 *    6 células de Hargrave (3 de cada lado) com diedro de ~10°; célula-canard na frente sobre uma JUNTA UNIVERSAL (cardã) — ela inclina
 *    para cima/baixo (profundor) e gira para os lados (leme); o piloto vai EM PÉ num cesto de vime; Antoinette V8 de 50 cv atrás, com hélice
 *    propulsora de 2,5 m (pás de alumínio em braços de aço); trem de 2 rodas de bicicleta com EIXO e amortecedores, e um patim de madeira na
 *    frente. Em 12/11/1906 recebeu ailerons octogonais nas células de fora (220 m a ~41 km/h).
 *  • Wright Flyer (1903): longarinas de abeto, entelagem de musselina; motor de 4 cilindros em linha deitado, 12 cv, refrigerado a água
 *    (radiador vertical num montante, tanque de gasolina pendurado), volante, 2 correntes de bicicleta em tubos-guia até 2 hélices de 2,6 m
 *    contra-rotativas (uma corrente cruzada em "8"); piloto DEITADO num berço de quadril que torce as asas e move o leme duplo de trás;
 *    profundor duplo na frente; esquis.
 *  • Blériot XI (1909): fuselagem em treliça de freixo com estais de aço, pilone (cabana) acima da asa com cabos até a asa e cabos de
 *    baixo até o trem de pouso, Anzani 3 cilindros em leque de 25 cv; roda de cauda.
 *  • Lilienthal "Normalsegelapparat" (1894): envergadura 6,7 m, 13 m², ~20 kg; costelas de SALGUEIRO irradiando como a asa do morcego
 *    (dobrável), longarina de bambu, entelagem de algodão ("Shirting") encerado; o piloto pendurado pelos antebraços num quadro e controla
 *    MOVENDO O CORPO (quadril e pernas) — o profundor de cauda é articulado e pode subir; decolagem correndo morro abaixo contra o vento.
 *
 * O que este módulo faz:
 *  • troca o desenho (build) de lilienthal1894, wright1903, 14bis e bleriot1909 em Aeronaves360.MODELOS (o rótulo do Lilienthal passa a
 *    "Planador de Otto Lilienthal (1894)"); peças móveis com nome: 'canard365' (14-bis), 'profundor365', 'leme365', 'aileron365:e|d',
 *    'berco365' (Wright), 'cauda365' e os OSSOS do piloto do planador ('quadril365:e|d', 'joelho365:e|d', 'tronco365');
 *  • PILOTAR todos os aviões (tipo 'aviao' e 'aviao-jatinho'): E apontando para o avião (ou "🎮 Pilotar" no painel) —
 *      W/S acelerador · ↑/↓ profundor (↓ cabra) · A/D aileron (no chão: direção) · ←/→ leme · Espaço freio · E sai (no chão).
 *    Modelo simples de voo: sustentação ∝ (velocidade/velocidade de estol)², ângulo da trajetória persegue a atitude quando há sustentação,
 *    estol derruba o nariz, curva coordenada (giro = g·tan(inclinação)/v), arrasto ∝ v² (vmax a pleno), pouso duro acima de 3,5 m/s de
 *    descida ou inclinado. O planador não tem motor: no chão W = correr (até 5,5 m/s) contra o vento de frente; as pernas correm e, no ar,
 *    o quadril e as pernas balançam para o lado/para a frente conforme o comando (é assim que ele era pilotado).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.AvioesHist365) return;
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = () => window.View3D;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2400 }); } catch (e) { /* ignora */ } };
  const A = () => window.Aeronaves360;

  /* ═════════════ materiais ═════════════ */
  const MC = new WeakMap();
  function mats(c) {
    const { K, T } = c; let m = MC.get(T); if (m && m.K === K) return m;
    const bambu = K.textura('bambu365', (g, w, h) => { g.fillStyle = '#d2b26a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(120,90,30,' + (0.05 + 0.05 * Math.sin(y)) + ')'; g.fillRect(0, y, w, 1); } [0.18, 0.62].forEach((f) => { g.fillStyle = '#8f6c2c'; g.fillRect(0, h * f, w, 5); g.fillStyle = '#e7cf8f'; g.fillRect(0, h * f + 5, w, 2); }); }, 32, 128, { roughness: 0.55 });
    const vime = K.textura('vime365', (g, w, h) => { g.fillStyle = '#9b7a45'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 8; x < w; x += 16) { g.fillStyle = '#c4a067'; g.fillRect(x, y + 1, 12, 6); } g.strokeStyle = 'rgba(60,40,15,.6)'; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, 64, 64, { roughness: 0.9 });
    const seda = new T.MeshStandardMaterial({ color: 0xf2e7c9, roughness: 0.72, metalness: 0, transparent: true, opacity: 0.84, side: T.DoubleSide });   /* seda envernizada: translúcida (vê-se a armação) */
    const algodao = new T.MeshStandardMaterial({ color: 0xece0bf, roughness: 0.9, metalness: 0, side: T.DoubleSide });
    seda.userData.manterTextura = algodao.userData.manterTextura = true;
    m = { K, bambu, vime, seda, algodao, piano: K.metal(0xb9bec4, 0.25), alu: K.metal(0xcfd3d8, 0.3), aco: K.metal(0x5a5f66, 0.4), ferro: K.metal(0x2f3236, 0.5), borracha: K.borracha ? K.borracha(0x1a1a1a) : K.plastico(0x1a1a1a, 0.9), abeto: K.madeira(0xc9a067), salgueiro: K.madeira(0x9c7a4c), pele: K.plastico(0xd9a886, 0.7), roupa: K.tecido ? K.tecido(0x3a3328) : K.plastico(0x3a3328, 0.9), cobre: K.metal(0xb87333, 0.35) };
    MC.set(T, m); return m;
  }
  const tb = (P, a, b, r, mat, seg) => P.tubo([a, b], r, mat, { seg: seg || 6 });
  const fio = (P, M, a, b) => P.tubo([a, b], 0.0035, M.piano, { cabo: 1, seg: 4 });
  /** plano fino (4 cantos em ordem) com espessura t (normal aproximada = y) */
  function placa(P, T, mat, q, t) { const h = (t || 0.012) / 2; P.add(A().prisma8(T, q.map((p) => [p[0], p[1] - h, p[2]]).concat(q.map((p) => [p[0], p[1] + h, p[2]]))), mat, 0, 0, 0, {}); }
  /** painel vertical (parede de célula) no plano x = cte entre y0(z) e y1(z) */
  function parede(P, T, mat, x, yb, yt, z0, z1, t) { const h = (t || 0.01) / 2; P.add(A().prisma8(T, [[x - h, yb, z0], [x - h, yt, z0], [x - h, yt, z1], [x - h, yb, z1], [x + h, yb, z0], [x + h, yt, z0], [x + h, yt, z1], [x + h, yb, z1]]), mat, 0, 0, 0, {}); }
  /** roda de bicicleta (eixo x): pneu, aro, cubo e raios */
  function rodaRaios(P, M, x, y, z, r, larg) {
    P.toro(r - 0.025, 0.025, x, y, z, M.borracha, { ry: Math.PI / 2, seg: 28, segT: 8 }); P.toro(r - 0.055, 0.008, x, y, z, M.alu, { ry: Math.PI / 2, seg: 28, segT: 5 });
    P.cil(0.03, 0.03, larg || 0.1, x, y, z, M.aco, { rz: Math.PI / 2, seg: 10 });
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16, s = i % 2 ? 1 : -1; tb(P, [x + s * 0.04, y, z], [x, y + Math.sin(a) * (r - 0.06), z + Math.cos(a) * (r - 0.06)], 0.002, M.piano, 4); }
  }

  /* ═════════════ 14-bis (1906) ═════════════ */
  function b14bis(P, c) {
    const { K, T } = c, M = mats(c), di = Math.tan(10 * Math.PI / 180), yb = (x) => 1.45 + Math.max(0, Math.abs(x) - 0.55) * di, gap = 1.0, zLE = 1.2, zTE = 3.7;
    const pans = [0.55, 2.283, 4.017, 5.75];
    [-1, 1].forEach((s) => {
      /* planos de cima e de baixo (seda) com longarinas e nervuras de bambu */
      [0, gap].forEach((dy) => { const xa = s * 0.55, xb = s * 5.75, ya = yb(xa) + dy, yb2 = yb(xb) + dy;
        placa(P, T, M.seda, [[xa, ya, zLE], [xb, yb2, zLE], [xb, yb2, zTE], [xa, ya, zTE]], 0.01);
        tb(P, [xa, ya, zLE], [xb, yb2, zLE], 0.028, M.bambu); tb(P, [xa, ya, zTE], [xb, yb2, zTE], 0.02, M.bambu);
        for (let i = 0; i <= 12; i++) { const x = s * (0.55 + 5.2 * i / 12), y = yb(x) + dy; tb(P, [x, y + 0.012, zLE], [x, y + 0.012, zTE], 0.009, M.bambu, 5); } });
      /* paredes das células (pipa de Hargrave) e montantes de bambu nas 4 quinas de cada parede */
      pans.forEach((px, i) => { const x = s * px, y0 = yb(x), y1 = y0 + gap; parede(P, T, M.seda, x, y0, y1, zLE, zTE, 0.008);
        [zLE, zTE].forEach((z) => tb(P, [x, y0, z], [x, y1, z], 0.02, M.bambu));
        if (i < pans.length - 1) { const x2 = s * pans[i + 1], y2 = yb(x2); [zLE, zTE].forEach((z) => { fio(P, M, [x, y0, z], [x2, y2 + gap, z]); fio(P, M, [x, y1, z], [x2, y2, z]); }); } });   /* estais de corda de piano em X */
      /* aileron octogonal na célula de fora (novembro de 1906) */
      const xm = s * (pans[2] + pans[3]) / 2, ym = yb(xm) + gap / 2;
      P.sub(xm, ym, zLE + 0.05, { parte: 'aileron365:' + (s < 0 ? 'e' : 'd') }, (Q) => { const sh = new T.Shape(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + TAU / 16; const p = [Math.cos(a) * 0.42, Math.sin(a) * 0.42]; if (k) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); } Q.extrudar(sh, 0.01, 0, 0, 0, M.seda, { rx: Math.PI / 2 }); tb(Q, [-0.45, 0, 0], [0.45, 0, 0], 0.012, M.bambu); });
      tb(P, [xm - 0.5 * s, ym, zLE + 0.05], [xm + 0.5 * s, ym, zLE + 0.05], 0.008, M.aco);   /* eixo do aileron entre as paredes */
    });
    /* seção central (liga as duas asas por cima e por baixo da fuselagem) */
    [0, gap].forEach((dy) => [zLE, zTE].forEach((z) => tb(P, [-0.55, 1.45 + dy, z], [0.55, 1.45 + dy, z], 0.03, M.bambu)));
    /* fuselagem: viga em caixa de bambu, entelada com seda na parte da frente; quadros com estais em X */
    const zN = -3.55, zR = 3.8, sec = (z) => z <= zLE ? 0.15 + (0.3 - 0.15) * (z - zN) / (zLE - zN) : 0.3, yF = 2.0;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => P.tubo([[a * sec(zN), yF + b * sec(zN), zN], [a * sec(zLE), yF + b * sec(zLE), zLE], [a * 0.3, yF + b * 0.3, zR]], 0.022, M.bambu, { seg: 6 }));
    for (let z = zN; z <= zR + 0.01; z += 0.74) { const h = sec(z); [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(([a, b, a2, b2]) => tb(P, [a * h, yF + b * h, z], [a2 * h, yF + b2 * h, z], 0.012, M.bambu, 5)); }
    for (let z = zN; z < zLE - 0.1; z += 0.74) { const z2 = Math.min(zLE, z + 0.74), h = sec(z), h2 = sec(z2); [-1, 1].forEach((a) => { fio(P, M, [a * h, yF - h, z], [a * h2, yF + h2, z2]); fio(P, M, [a * h, yF + h, z], [a * h2, yF - h2, z2]); }); }
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b], i) => { if (i > 1) return; placa(P, T, M.seda, [[-sec(zN), yF + b * sec(zN), zN], [sec(zN), yF + b * sec(zN), zN], [sec(zLE), yF + b * sec(zLE), zLE], [-sec(zLE), yF + b * sec(zLE), zLE]], 0.006); void a; });
    [-1, 1].forEach((a) => P.add(A().prisma8(T, [[a * sec(zN) - 0.003, yF - sec(zN), zN], [a * sec(zN) - 0.003, yF + sec(zN), zN], [a * sec(zLE) - 0.003, yF + sec(zLE), zLE], [a * sec(zLE) - 0.003, yF - sec(zLE), zLE], [a * sec(zN) + 0.003, yF - sec(zN), zN], [a * sec(zN) + 0.003, yF + sec(zN), zN], [a * sec(zLE) + 0.003, yF + sec(zLE), zLE], [a * sec(zLE) + 0.003, yF - sec(zLE), zLE]]), M.seda, 0, 0, 0, {}));
    /* nariz: placa de alumínio com o cardã (junta universal) */
    P.caixa(0.34, 0.34, 0.04, 0, yF, zN - 0.01, M.alu, { semArred: true }); P.cil(0.04, 0.04, 0.12, 0, yF, zN - 0.08, M.aco, { rx: Math.PI / 2, seg: 10 });
    /* CÉLULA-CANARD sobre o cardã: inclina (profundor) e gira (leme) — armação de bambu, seda e estais */
    P.sub(0, yF, zN - 0.14, { parte: 'canard365' }, (Q) => {
      Q.caixa(0.08, 0.12, 0.08, 0, 0, 0, M.aco, { semArred: true }); Q.cil(0.012, 0.012, 0.16, 0, 0, 0, M.piano, { seg: 6 }); Q.cil(0.012, 0.012, 0.16, 0, 0, 0, M.piano, { rz: Math.PI / 2, seg: 6 });   /* cruzeta do cardã */
      const x = 1.0, y = 0.65, z0 = -1.4, z1 = -0.15;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { tb(Q, [a * x, b * y, z0], [a * x, b * y, z1], 0.018, M.bambu); tb(Q, [a * x, b * y, z1], [a * 0.06, b * 0.06, 0], 0.016, M.bambu); });   /* arestas e o garfo até o cardã */
      [z0, z1].forEach((z) => { [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(([a, b, a2, b2]) => tb(Q, [a * x, b * y, z], [a2 * x, b2 * y, z], 0.016, M.bambu)); fio(Q, M, [-x, -y, z], [x, y, z]); fio(Q, M, [x, -y, z], [-x, y, z]); });
      [-y, y].forEach((yy) => placa(Q, T, M.seda, [[-x, yy, z0], [x, yy, z0], [x, yy, z1], [-x, yy, z1]], 0.008)); [-x, x].forEach((xx) => parede(Q, T, M.seda, xx, -y, y, z0, z1, 0.008));
      tb(Q, [0, 0, 0], [0, y + 0.25, -0.05], 0.012, M.aco); tb(Q, [0, 0, 0], [0.35, 0, -0.05], 0.012, M.aco);   /* chifres de comando */
    });
    /* cabos de comando: do cesto aos chifres (correm por dentro da fuselagem) */
    fio(P, M, [0.05, yF + 0.1, zN + 0.05], [0.05, 1.7, 0.65]); fio(P, M, [-0.05, yF + 0.12, zN + 0.05], [-0.05, 1.7, 0.65]);
    /* cesto de vime do piloto (em pé), pendurado na fuselagem por 4 varetas */
    const cz = 0.9, cy0 = 0.78, cy1 = 1.55; P.caixa(0.6, 0.03, 0.6, 0, cy0, cz, M.vime, { semArred: true }); [[0, -0.3, 0.6, 0.03], [0, 0.3, 0.6, 0.03]].forEach(([x, dz, w, t]) => P.caixa(w, cy1 - cy0, t, x, (cy0 + cy1) / 2, cz + dz, M.vime, { semArred: true })); [-0.3, 0.3].forEach((dx) => P.caixa(0.03, cy1 - cy0, 0.6, dx, (cy0 + cy1) / 2, cz, M.vime, { semArred: true }));
    [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].forEach(([dx, dz]) => tb(P, [dx, cy1, cz + dz], [dx * 0.9, yF - 0.29, cz + dz * 0.9], 0.015, M.bambu));
    P.toro(0.14, 0.014, 0, 1.35, cz - 0.15, M.ferro, { seg: 18 }); tb(P, [0, 1.35, cz - 0.15], [0, 1.35, cz - 0.3], 0.012, M.ferro); [0, 2.094, 4.189].forEach((a) => tb(P, [0, 1.35, cz - 0.15], [Math.sin(a) * 0.14, 1.35 + Math.cos(a) * 0.14, cz - 0.15], 0.006, M.ferro));   /* volante do profundor — [378ª] com raios e eixo na borda do cesto */
    /* motor Antoinette V8 (8 cilindros em V a 90°) num berço preso às longarinas de trás das asas */
    const zM = 4.0; P.caixa(0.32, 0.22, 0.6, 0, yF, zM, M.alu, { semArred: true });
    for (let i = 0; i < 4; i++) [-1, 1].forEach((s) => { const z = zM - 0.21 + i * 0.14; P.cil(0.055, 0.055, 0.22, s * 0.16, yF + 0.16, z, M.aco, { rz: -s * Math.PI / 4, seg: 10 }); P.cil(0.012, 0.012, 0.18, s * 0.27, yF + 0.27, z, M.cobre, { rz: -s * Math.PI / 4, seg: 6 }); });
    [-1, 1].forEach((s) => { P.cil(0.012, 0.012, 0.62, s * 0.334, yF + 0.334, zM, M.cobre, { rx: Math.PI / 2, seg: 6 }); tb(P, [s * 0.15, yF - 0.1, zM - 0.25], [s * 0.55, yb(0.55), zTE], 0.018, M.bambu); tb(P, [s * 0.15, yF + 0.1, zM - 0.25], [s * 0.55, yb(0.55) + gap, zTE], 0.018, M.bambu); tb(P, [s * 0.15, yF - 0.1, zM + 0.25], [s * 0.3, yF - 0.3, zR], 0.014, M.bambu); });
    P.cil(0.025, 0.025, 0.5, 0, yF, zM + 0.5, M.aco, { rx: Math.PI / 2, seg: 8 });   /* eixo da hélice */
    A_helice(P, K, { x: 0, y: yF, z: zM + 0.78, r: 1.25, n: 2, vel: 25, mat: M.alu, corda: 0.14 });
    /* trem de pouso: 2 rodas de bicicleta com EIXO, pernas em V com amortecedores pneumáticos, presas à seção central de baixo */
    const zr = 1.95, rr = 0.38; [-0.85, 0.85].forEach((x) => rodaRaios(P, M, x, rr, zr, rr, 0.1));
    tb(P, [-0.92, rr, zr], [0.92, rr, zr], 0.022, M.aco);   /* eixo entre as rodas */
    [-1, 1].forEach((s) => { tb(P, [s * 0.72, rr, zr], [s * 0.55, 1.45, zLE], 0.022, M.aco); tb(P, [s * 0.72, rr, zr], [s * 0.55, 1.45, zTE], 0.022, M.aco); P.cil(0.04, 0.04, 0.35, s * 0.66, 0.85, (zr + zLE) / 2 + 0.05, M.ferro, { rx: 0.45, seg: 10 }); });
    /* patim de madeira na frente (apoio da fuselagem no chão) */
    const zp = -1.5, hp = sec(zp); tb(P, [0, yF - hp, zp], [0, 0.06, zp - 0.15], 0.025, M.abeto); P.caixa(0.08, 0.05, 0.6, 0, 0.03, zp - 0.15, M.abeto, { semArred: true }); fio(P, M, [-hp, yF - hp, zp + 0.6], [0, 0.3, zp - 0.1]); fio(P, M, [hp, yF - hp, zp + 0.6], [0, 0.3, zp - 0.1]);
  }
  const A_helice = (P, K, o) => helice2(P, K, o);
  /** hélice com braços de aço e pás (alumínio/madeira), gira com o motor (opc.gira) */
  function helice2(P, K, o) {
    return P.sub(o.x, o.y, o.z, { gira: { eixo: 'z', vel: o.vel || 25 }, parte: 'helice' }, (Q) => {
      Q.cil(o.r * 0.06, o.r * 0.08, o.r * 0.16, 0, 0, 0, K.metal(0x5a5f66, 0.4), { rx: Math.PI / 2, seg: 12 });
      for (let i = 0; i < o.n; i++) { const a = i * TAU / o.n + 0.4, ca = Math.cos(a), sa = Math.sin(a); Q.tubo([[ca * o.r * 0.05, sa * o.r * 0.05, 0], [ca * o.r * 0.5, sa * o.r * 0.5, 0]], o.r * 0.018, K.metal(0x5a5f66, 0.4), { seg: 6 }); Q.caixa(o.r * (o.corda || 0.15), o.r * 0.5, o.r * 0.025, ca * o.r * 0.74, sa * o.r * 0.74, 0, o.mat || K.madeira(0x8a5a33), { rz: a - Math.PI / 2, ry: 0.25, semArred: true }); }
    });
  }

  /* ═════════════ Wright Flyer (1903) ═════════════ */
  function wright(P, c) {
    const { K, T } = c, M = mats(c), pano = M.algodao, mad = M.abeto, yL = 0.75, yU = 2.58, zLE = -1.0, zTE = 0.98;
    [yL, yU].forEach((y) => { placa(P, T, pano, [[-6.15, y, zLE], [6.15, y, zLE], [6.15, y, zTE], [-6.15, y, zTE]], 0.03); [zLE, zTE].forEach((z) => tb(P, [-6.15, y, z], [6.15, y, z], 0.025, mad)); for (let x = -6.0; x <= 6.01; x += 0.5) tb(P, [x, y + 0.018, zLE], [x, y + 0.018, zTE], 0.008, mad, 5); });
    const xs = [-5.9, -4.5, -3.1, -1.7, -0.3, 0.3, 1.7, 3.1, 4.5, 5.9];
    xs.forEach((x) => [zLE + 0.1, zTE - 0.13].forEach((z) => P.cil(0.018, 0.018, yU - yL, x, (yL + yU) / 2, z, mad, { seg: 6 })));   /* montantes de abeto */
    for (let i = 0; i < xs.length - 1; i++) { if (Math.abs(xs[i]) < 0.31 && Math.abs(xs[i + 1]) < 0.31) continue; [zLE + 0.1, zTE - 0.13].forEach((z) => { fio(P, M, [xs[i], yL, z], [xs[i + 1], yU, z]); fio(P, M, [xs[i], yU, z], [xs[i + 1], yL, z]); }); }   /* estais de aço */
    /* profundor duplo na frente (articulado) e as vigas que o seguram */
    const zE = -2.8, yE = 1.275;
    [-0.5, 0.5].forEach((x) => { tb(P, [x, yL, zLE], [x * 0.4, yE - 0.28, zE + 0.05], 0.02, mad); tb(P, [x, yU, zLE], [x * 0.4, yE + 0.28, zE + 0.05], 0.02, mad); });
    P.sub(0, yE, zE, { parte: 'profundor365' }, (Q) => { [-0.275, 0.275].forEach((y) => { placa(Q, T, pano, [[-2.4, y, -0.4], [2.4, y, -0.4], [2.4, y, 0.35], [-2.4, y, 0.35]], 0.025); tb(Q, [-2.4, y, -0.4], [2.4, y, -0.4], 0.018, mad); }); [-1.2, 0, 1.2].forEach((x) => Q.cil(0.012, 0.012, 0.55, x, 0, -0.1, mad, { seg: 5 })); tb(Q, [-0.2, 0, -0.1], [0.2, 0, -0.1], 0.012, M.aco); });
    /* lemes duplos atrás (articulados) com as vigas */
    const zR = 2.55, yR = 1.67;
    [-0.3, 0.3].forEach((x) => { tb(P, [x * 3, yL, zTE], [x, yR - 0.8, zR], 0.018, mad); tb(P, [x * 3, yU, zTE], [x, yR + 0.8, zR], 0.018, mad); });
    P.sub(0, yR, zR, { parte: 'leme365' }, (Q) => [-0.3, 0.3].forEach((x) => { parede(Q, T, pano, x, -0.82, 0.82, 0, 0.6, 0.025); tb(Q, [x, -0.82, 0], [x, 0.82, 0], 0.015, mad); }));
    tb(P, [-0.3, yR, zR], [0.3, yR, zR], 0.015, M.aco);
    /* esquis */
    [-0.55, 0.55].forEach((x) => { P.tubo([[x, 0.1, -3.0], [x, 0.05, -2.6], [x, 0.05, 1.0]], 0.035, mad, { curvo: true }); tb(P, [x, 0.05, -0.6], [x, yL, -0.6], 0.02, mad); tb(P, [x, 0.05, 0.6], [x, yL, 0.6], 0.02, mad); tb(P, [x, 0.07, -2.6], [x * 0.4, yE - 0.28, zE + 0.05], 0.02, mad); });
    /* MOTOR: 4 cilindros em linha deitados (12 cv, água), cárter de alumínio, volante na frente, coroas das correntes atrás */
    const xM = 0.45, yM = yL + 0.2;
    P.caixa(0.22, 0.2, 0.62, xM, yM, 0.2, M.alu, { semArred: true });   /* cárter (eixo de manivelas no sentido do voo) */
    for (let i = 0; i < 4; i++) { const z = -0.03 + i * 0.15; P.cil(0.055, 0.055, 0.26, xM + 0.22, yM + 0.02, z, M.ferro, { rz: Math.PI / 2, seg: 12 }); for (let k = 0; k < 5; k++) P.cil(0.066, 0.066, 0.008, xM + 0.14 + k * 0.035, yM + 0.02, z, M.ferro, { rz: Math.PI / 2, seg: 12 }); P.cil(0.03, 0.03, 0.06, xM + 0.37, yM + 0.02, z, M.cobre, { rz: Math.PI / 2, seg: 8 }); }   /* cilindros com aletas e cabeçotes */
    tb(P, [xM + 0.4, yM + 0.06, -0.03], [xM + 0.4, yM + 0.06, 0.42], 0.012, M.cobre); tb(P, [xM + 0.4, yM + 0.06, 0.42], [xM + 0.1, yM + 0.55, 0.85], 0.012, M.cobre);   /* tubo de água até o radiador */
    P.sub(xM, yM, -0.2, { gira: { eixo: 'z', vel: 30 }, parte: 'volante' }, (Q) => { Q.cil(0.16, 0.16, 0.04, 0, 0, 0, M.ferro, { rx: Math.PI / 2, seg: 20 }); for (let k = 0; k < 4; k++) Q.caixa(0.02, 0.28, 0.02, 0, 0, 0.02, M.alu, { rz: k * Math.PI / 4, semArred: true }); });
    P.caixa(0.05, 0.62, 0.36, xM + 0.1, yL + 0.95, 0.85, M.cobre, { semArred: true }); for (let k = 0; k < 10; k++) P.caixa(0.055, 0.006, 0.34, xM + 0.1, yL + 0.68 + k * 0.06, 0.85, M.alu, { semArred: true });   /* radiador vertical no montante */
    P.cil(0.07, 0.07, 0.32, xM + 0.1, yU - 0.25, 0.85, M.alu, { seg: 12 }); tb(P, [xM + 0.1, yU - 0.41, 0.85], [xM, yM + 0.1, 0.3], 0.006, M.cobre);   /* tanque de gasolina pendurado e a linha */
    [-1, 1].forEach((s) => { P.cil(0.08, 0.08, 0.02, xM + s * 0.06, yM, 0.53, M.aco, { rx: Math.PI / 2, seg: 16 }); });   /* 2 coroas no fim do eixo */
    /* hélices contra-rotativas: eixos em mancais presos aos montantes, coroas, correntes em tubos-guia (a da esquerda cruzada em "8") */
    [-1, 1].forEach((s) => { const xp = s * 1.65, yp = 1.65;
      tb(P, [xp, yp, 0.75], [xp, yp, 1.18], 0.02, M.aco); tb(P, [xp, yp, 0.85], [s * 1.7, yL, zTE - 0.13], 0.015, M.aco); tb(P, [xp, yp, 0.85], [s * 1.7, yU, zTE - 0.13], 0.015, M.aco);   /* eixo e escoras ao montante */
      P.cil(0.11, 0.11, 0.015, xp, yp, 0.8, M.aco, { rx: Math.PI / 2, seg: 16 });
      if (s < 0) { tb(P, [xM - 0.06, yM + 0.08, 0.53], [(xM + xp) / 2, (yM + yp) / 2 - 0.05, 0.68], 0.014, M.ferro); tb(P, [(xM + xp) / 2, (yM + yp) / 2 - 0.05, 0.68], [xp, yp - 0.1, 0.8], 0.014, M.ferro); tb(P, [xM - 0.06, yM - 0.08, 0.53], [(xM + xp) / 2, (yM + yp) / 2 + 0.05, 0.68], 0.014, M.ferro); tb(P, [(xM + xp) / 2, (yM + yp) / 2 + 0.05, 0.68], [xp, yp + 0.1, 0.8], 0.014, M.ferro); }   /* corrente cruzada (inverte o giro) */
      else { tb(P, [xM + 0.06, yM + 0.08, 0.53], [xp, yp + 0.1, 0.8], 0.014, M.ferro); tb(P, [xM + 0.06, yM - 0.08, 0.53], [xp, yp - 0.1, 0.8], 0.014, M.ferro); }
      helice2(P, K, { x: xp, y: yp, z: 1.25, r: 1.3, n: 2, vel: s * 22, mat: mad, corda: 0.13 }); });
    /* piloto DEITADO no berço do quadril (o berço desliza para os lados: torce as asas e move o leme) */
    P.sub(-0.3, yL + 0.04, 0.1, { parte: 'berco365' }, (Q) => { Q.caixa(0.32, 0.05, 0.5, 0, 0.03, 0.1, mad, { semArred: true }); tb(Q, [-0.16, 0.05, 0.1], [-1.2, 0.02, 0.6], 0.004, M.piano); tb(Q, [0.16, 0.05, 0.1], [1.2, 0.02, 0.6], 0.004, M.piano);
      Q.caixa(0.36, 0.2, 0.6, 0, 0.16, -0.05, M.roupa, { semArred: true }); Q.esfera(0.11, 0, 0.18, -0.45, M.pele, { seg: 12, segV: 8 }); [-0.09, 0.09].forEach((x) => Q.cil(0.06, 0.06, 0.8, x, 0.1, 0.65, M.roupa, { rx: Math.PI / 2, seg: 8 })); });
    P.caixa(0.08, 0.3, 0.05, -0.55, yL + 0.15, -0.55, mad, { semArred: true });   /* alavanca do profundor */
  }

  /* ═════════════ Blériot XI (1909) ═════════════ */
  function bleriot(P, c) {
    const { K, T } = c, M = mats(c), pano = M.algodao, mad = K.madeira(0xa77b45), aco = M.aco;
    /* fuselagem: frente entelada + treliça de freixo; os quadros e diagonais agora caem EXATAMENTE nas longarinas (antes ficavam soltos) */
    P.caixa(0.75, 0.8, 2.2, 0, 1.3, -2.25, pano, { tinta: true });
    const z0 = -1.15, z1 = 3.6, lg = (x, y) => (z) => { const u = (z - z0) / (z1 - z0); return [x * (1 - 0.85 * u), y + (y * 0.55 + 0.62 - y) * u, z]; };
    const L = [lg(-0.37, 0.92), lg(0.37, 0.92), lg(-0.37, 1.68), lg(0.37, 1.68)]; L.forEach((f) => tb(P, f(z0), f(z1), 0.018, mad));
    for (let i = 0; i <= 6; i++) { const z = z0 + 0.1 + i * 0.73; if (z > z1 - 0.05) break; const [a, b, cc, d] = L.map((f) => f(z)); tb(P, a, b, 0.01, mad, 5); tb(P, cc, d, 0.01, mad, 5); tb(P, a, cc, 0.01, mad, 5); tb(P, b, d, 0.01, mad, 5); if (i < 6) { const zn = Math.min(z1 - 0.05, z + 0.73), [a2, b2, c2, d2] = L.map((f) => f(zn)); fio(P, M, a, c2); fio(P, M, b, d2); fio(P, M, a, b2); fio(P, M, cc, d2); } }
    placa(P, T, pano, [[-0.38, 1.0, -2.6], [0.38, 1.0, -2.6], [0.38, 1.0, -1.0], [-0.38, 1.0, -1.0]], 0.01);   /* assoalho da cabine */
    P.caixa(0.4, 0.06, 0.4, 0, 1.05, -1.55, mad, { semArred: true });   /* banco */
    /* asa com torção (asa de estais): longarinas e nervuras, pilone acima (cabana) e cabos de cima e de baixo ATÉ A ESTRUTURA */
    const yA = 1.6; [-1, 1].forEach((s) => { placa(P, T, pano, [[s * 0.38, yA, -2.6], [s * 3.9, yA + 0.07, -2.6], [s * 3.9, yA + 0.07, -0.75], [s * 0.38, yA, -0.6]], 0.06); [-2.4, -1.2].forEach((z) => tb(P, [s * 0.38, yA, z], [s * 3.9, yA + 0.07, z], 0.02, mad)); for (let i = 1; i <= 8; i++) { const x = s * (0.38 + i * 0.44); tb(P, [x, yA + 0.035 + i * 0.008, -2.6], [x, yA + 0.035 + i * 0.008, -0.65], 0.008, mad, 5); } });
    tb(P, [-0.3, 1.68, -1.8], [0, 2.45, -1.8], 0.02, mad); tb(P, [0.3, 1.68, -1.8], [0, 2.45, -1.8], 0.02, mad); tb(P, [-0.3, 1.68, -1.3], [0, 2.45, -1.8], 0.016, mad); tb(P, [0.3, 1.68, -1.3], [0, 2.45, -1.8], 0.016, mad);   /* cabana (pilone) */
    [-1, 1].forEach((s) => [-2.4, -1.2].forEach((z) => { [1.3, 2.6].forEach((x) => { fio(P, M, [0, 2.45, -1.8], [s * x, yA + 0.07 * x / 3.9 + 0.035, z]); fio(P, M, [s * 0.35, 0.95, -2.2], [s * x, yA + 0.07 * x / 3.9 - 0.035, z]); }); }));   /* cabos de cima (cabana) e de baixo (do quadro do trem) */
    /* motor Anzani W (3 cilindros em leque) + hélice tratora */
    P.cil(0.15, 0.15, 0.2, 0, 1.3, -3.42, aco, { rx: Math.PI / 2, seg: 16 }); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + (i - 1) * 1.0; P.cil(0.065, 0.065, 0.3, Math.cos(a) * 0.3, 1.3 + Math.sin(a) * 0.3, -3.42, aco, { rz: a - Math.PI / 2, seg: 10 }); for (let k = 0; k < 4; k++) P.cil(0.08, 0.08, 0.008, Math.cos(a) * (0.22 + k * 0.04), 1.3 + Math.sin(a) * (0.22 + k * 0.04), -3.42, aco, { rz: a - Math.PI / 2, seg: 10 }); }
    tb(P, [0, 1.3, -3.42], [0, 1.3, -3.35], 0.15, aco); tb(P, [0, 1.3, -3.5], [0, 1.3, -3.66], 0.04, aco);   /* [378ª] eixo do motor até a hélice */
    helice2(P, K, { x: 0, y: 1.3, z: -3.7, r: 1.04, n: 2, vel: 30, corda: 0.17, mat: mad });
    /* cauda: profundor com pontas móveis e leme articulados */
    const zt = 3.1, ft = L.map((f) => f(zt)), yT = (ft[0][1] + ft[2][1]) / 2;
    placa(P, T, pano, [[-0.95, yT, 2.85], [0.95, yT, 2.85], [0.95, yT, 3.35], [-0.95, yT, 3.35]], 0.03);
    P.sub(0, yT, 3.35, { parte: 'profundor365' }, (Q) => [-1, 1].forEach((s) => placa(Q, T, pano, [[s * 0.3, 0, 0], [s * 0.95, 0, 0], [s * 0.95, 0, 0.35], [s * 0.3, 0, 0.35]], 0.025)));
    const fz = L.map((f) => f(3.55)); P.sub(0, (fz[0][1] + fz[2][1]) / 2, 3.55, { parte: 'leme365' }, (Q) => { parede(Q, T, pano, 0, -0.25, 0.75, 0, 0.55, 0.025); tb(Q, [0, -0.25, 0], [0, 0.75, 0], 0.012, mad); });
    /* trem: quadro de freixo com rodas com amortecedor e RODA DE CAUDA (a cauda não fica no ar) */
    P.caixa(1.5, 0.05, 0.05, 0, 0.95, -2.2, mad, { semArred: true }); [-0.6, 0.6].forEach((x) => tb(P, [x, 0.95, -2.2], [x * 0.55, 0.95, -2.0], 0.02, mad));
    [-0.7, 0.7].forEach((x) => { rodaRaios(P, M, x, 0.34, -2.45, 0.34, 0.08); tb(P, [x, 0.34, -2.45], [x * 0.5, 0.95, -2.2], 0.025, aco); tb(P, [x, 0.34, -2.45], [x * 0.5, 0.95, -2.65], 0.02, aco); P.cil(0.03, 0.03, 0.3, x * 0.75, 0.72, -2.4, M.ferro, { rz: x > 0 ? -0.45 : 0.45, seg: 8 }); });
    const ftw = L.map((f) => f(2.2)); tb(P, [0, ftw[0][1], 2.2], [0, 0.16, 2.35], 0.02, aco); rodaRaios(P, M, 0, 0.15, 2.35, 0.15, 0.05);
  }

  /* ═════════════ Planador de Otto Lilienthal (1894) — asa de morcego, piloto com OSSOS ═════════════ */
  function lilienthal(P, c) {
    const { K, T } = c, M = mats(c), pano = M.algodao, sal = M.salgueiro, yH = 1.55, zH = -0.35;
    /* costelas de salgueiro irradiando do ombro (arqueadas: perfil curvo) e a membrana de algodão entre elas */
    const nC = 8, pts = (s, i) => { const a = -0.55 + i * (1.45 / (nC - 1)), L = 3.25 - Math.abs(i - 2.6) * 0.18, ex = Math.cos(a) * L, ez = Math.sin(a) * L * 0.55; const A0 = [s * 0.28, yH, zH], A2 = [s * (0.28 + ex), yH + 0.28 + Math.abs(ex) * 0.02, zH + ez + (i - 2) * 0.12]; const A1 = [(A0[0] + A2[0]) / 2, (A0[1] + A2[1]) / 2 + 0.12, (A0[2] + A2[2]) / 2]; return [A0, A1, A2]; };
    [-1, 1].forEach((s) => {
      const R = []; for (let i = 0; i < nC; i++) { const p = pts(s, i); R.push(p); P.tubo(p, i === 0 ? 0.02 : 0.011, i === 0 ? M.bambu : sal, { curvo: true, seg: 5 }); }
      /* membrana: tiras triangulares entre costelas vizinhas (amostradas nas curvas) */
      const pos = []; const q = (p, t) => { const u = 1 - t; return [u * u * p[0][0] + 2 * u * t * p[1][0] + t * t * p[2][0], u * u * p[0][1] + 2 * u * t * p[1][1] + t * t * p[2][1], u * u * p[0][2] + 2 * u * t * p[1][2] + t * t * p[2][2]]; };
      for (let i = 0; i < nC - 1; i++) for (let k = 0; k < 6; k++) { const a0 = q(R[i], k / 6), a1 = q(R[i], (k + 1) / 6), b0 = q(R[i + 1], k / 6), b1 = q(R[i + 1], (k + 1) / 6); pos.push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); g.computeVertexNormals(); P.add(g, pano, 0, 0, 0, {});
      P.tubo(R.map((p) => p[2]), 0.006, sal, { curvo: true, seg: 4 });   /* bordo de fuga (cordão) */
    });
    /* quadro central: barras dos antebraços, aro e longarina; trava das costelas */
    [-0.3, 0.3].forEach((x) => { tb(P, [x, yH - 0.08, zH - 0.4], [x, yH - 0.08, zH + 0.5], 0.02, M.bambu); tb(P, [x, yH - 0.08, zH - 0.4], [x * 0.9, yH, zH - 0.45], 0.015, sal); tb(P, [x, yH - 0.08, zH + 0.5], [x * 0.9, yH, zH + 0.5], 0.015, sal); });
    tb(P, [-0.3, yH, zH], [0.3, yH, zH], 0.025, M.bambu); P.toro(0.32, 0.012, 0, yH - 0.06, zH, sal, { rx: Math.PI / 2, seg: 20 });
    tb(P, [0, yH, zH - 0.45], [0, yH - 0.05, 1.75], 0.02, M.bambu);   /* viga da cauda */
    /* cauda: deriva fixa e profundor articulado (pode subir — evita o mergulho) */
    parede(P, T, pano, 0, yH - 0.05, yH + 0.55, 1.15, 1.75, 0.012); tb(P, [0, yH - 0.05, 1.15], [0, yH + 0.55, 1.6], 0.01, sal);
    P.sub(0, yH - 0.05, 1.1, { parte: 'cauda365' }, (Q) => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0.8, 0.25); sh.lineTo(0.75, 0.6); sh.lineTo(0, 0.68); sh.lineTo(-0.75, 0.6); sh.lineTo(-0.8, 0.25); sh.closePath(); Q.extrudar(sh, 0.01, 0, 0, 0, pano, { rx: Math.PI / 2 }); tb(Q, [-0.8, 0, 0.25], [0.8, 0, 0.25], 0.008, sal); });
    /* PILOTO com ossos: tronco pendurado nos antebraços, quadril e joelhos articulados (o planador é pilotado balançando o corpo) */
    P.sub(0, yH - 0.08, zH, { parte: 'tronco365' }, (Q) => {
      Q.cil(0.17, 0.15, 0.62, 0, -0.32, 0.02, M.roupa, { seg: 12 }); Q.esfera(0.11, 0, 0.12, 0, M.pele, { seg: 14, segV: 10 }); Q.cil(0.115, 0.12, 0.06, 0, 0.21, 0, M.roupa, { seg: 12 });   /* tronco, cabeça e boné */
      [-1, 1].forEach((s) => { Q.cil(0.045, 0.045, 0.3, s * 0.22, -0.08, 0, M.roupa, { rz: s * 0.3, seg: 8 }); Q.cil(0.04, 0.04, 0.42, s * 0.3, 0, -0.02, M.roupa, { rx: Math.PI / 2, seg: 8 }); Q.esfera(0.04, s * 0.3, 0, -0.25, M.pele, { seg: 8, segV: 6 }); });   /* braços apoiados nas barras, mãos no tubo da frente */
      [-1, 1].forEach((s) => Q.sub(s * 0.08, -0.62, 0.02, { parte: 'quadril365:' + (s < 0 ? 'e' : 'd') }, (H) => { H.cil(0.065, 0.055, 0.44, 0, -0.22, 0, M.roupa, { seg: 10 });   /* coxa */
        H.sub(0, -0.44, 0, { parte: 'joelho365:' + (s < 0 ? 'e' : 'd') }, (J) => { J.cil(0.05, 0.04, 0.42, 0, -0.21, 0, M.roupa, { seg: 10 }); J.caixa(0.08, 0.06, 0.2, 0, -0.44, -0.05, M.ferro, { semArred: true }); }); }));   /* canela e bota */
    });
  }

  /* ═════════════ instalação dos modelos novos ═════════════ */
  function instalar() {
    const Ae = A(), OD = window.ObjDet; if (!Ae || !Ae.MODELOS || !OD || !OD.REG || !OD.REG.aviao) return false; if (Ae._h365) return true; Ae._h365 = true;
    const Mv = Ae.MODELOS.aviao;
    Mv.lilienthal1894.b = lilienthal; Mv.lilienthal1894.rot = 'Planador de Otto Lilienthal (1894) — asa de morcego (salgueiro e algodão), pilotado com o corpo';
    Mv.wright1903.b = wright; Mv['14bis'].b = b14bis; Mv.bleriot1909.b = bleriot;
    Mv['14bis'].rot = '14-bis (1906) — Santos-Dumont: bambu, seda japonesa e corda de piano, canard em cardã, hélice propulsora';
    const R = OD.REG.aviao.modelos; Object.keys(R).forEach((k) => { if (Mv[k] && Mv[k].rot) R[k].rotulo = Mv[k].rot; });
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 120) setTimeout(() => tentar(n + 1), 400); })(0);

  /* ═════════════ PILOTAR ═════════════ */
  const FICHA = {
    lilienthal1894: { planador: true, vs: 8.5, vmax: 12, a: 0, corre: 5.5, vento: 4.5, ld: 3.6, roll: 0.35 },
    wright1903: { vs: 9.5, vmax: 13.5, a: 1.4, vento: 4.5, roll: 0.35, esqui: true },
    '14bis': { vs: 9.5, vmax: 12.5, a: 1.6, vento: 0, roll: 0.3 },
    bleriot1909: { vs: 14, vmax: 21, a: 1.6, vento: 0, roll: 0.5 },
    dc3_1936: { vs: 33, vmax: 92, a: 2.6, roll: 0.8 }, b707_1958: { vs: 68, vmax: 250, a: 3.2, roll: 0.75 }, concorde1969: { vs: 105, vmax: 600, a: 5.2, roll: 0.7 }, a320neo: { vs: 66, vmax: 230, a: 3.2, roll: 0.75 },
  };
  const fichaDe = (o) => FICHA[(window.ObjDet && ObjDet.modeloDe(o)) || ''] || (o.tipo === 'aviao-jatinho' ? { vs: 52, vmax: 230, a: 4.2, roll: 0.8 } : { vs: 30, vmax: 90, a: 2.5, roll: 0.7 });
  const PIL = { o: null, r: null, teclas: {} };
  const grupoDe = (o) => { const v = V3(), eng = v && v._engine; if (!eng || !eng._group) return null; const gs = eng._group.children.filter((r) => r.userData && r.userData.odObjId === o.id); return gs.find((r) => r.visible) || gs[gs.length - 1] || null; };
  function gravar(o, patch) { Object.assign(o, patch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); } catch (e) { /* ignora */ } }
  function pilotar(o) {
    const v = V3(); if (!v || !v._engine) { toast('Abra o "Ver em 3D" para pilotar.'); return; } const r = grupoDe(o); if (!r) return; if (PIL.o) return;
    try { if (window.Assador && Assador.soltarNo354) Assador.soltarNo354(v._engine, r, o); } catch (e) { /* ignora */ }
    const F = fichaDe(o), box = new v._engine.THREE.Box3().setFromObject(r);
    Object.assign(PIL, { o, r, F, teclas: {}, th: 0, v: 0, gam: 0, alfa: 0, estol: false, pitch: 0, roll: 0, yaw: r.rotation.y, ry0: r.rotation.y, a0: +o.angulo || 0, x0: r.position.x, z0: r.position.z, ox: o.x, oy: o.y, y0: r.position.y, el0: +o.elevacao || 0, chao: true, ctrl: { el: 0, ai: 0, le: 0 }, t: 0,
      camDist: Math.max(7, (box.max.z - box.min.z + box.max.x - box.min.x) * 0.5), alturaCam: Math.max(1.5, (box.max.y - box.min.y) * 0.7) });
    r.rotation.order = 'YXZ'; PIL.yBase = r.position.y - PIL.el0; PIL.yChao = chaoEm(v, r.position.x, r.position.z, r.position.y);
    if (r.position.y - PIL.yChao > 0.4) { PIL.chao = false; PIL.v = F.vs * 1.3; PIL.alfa = 0.12; }   /* elevado sem nada embaixo (telhado, torre, guindaste): começa no ar, como se lançado */
    v._gravityEnabled = false; if (!F.planador) gravar(o, { ligado: true });
    toast(F.planador ? '🪂 Planador: W corre (contra o vento) · ↑/↓ corpo p/ frente/trás · A/D corpo p/ os lados · E sai (no chão)' : '✈️ Pilotando: W/S acelerador · ↑/↓ profundor (↓ sobe) · A/D aileron (no chão: direção) · ←/→ leme · Espaço freio · E sai (no chão)', 5000);
  }
  /** chão sob o avião: relevo ou topo de objeto (Mapping.alturaDoPiso), ignorando os aviões; sem mapa → a base do objeto */
  function chaoEm(view, x, z, y) { try { const M = window.Mapping, map = view && view._map; if (M && M.alturaDoPiso && map) { const h = M.alturaDoPiso(map, x, z, { limite: y + 0.6, ignorarTipos: ['aviao', 'aviao-jatinho'] }); if (Number.isFinite(h)) return h; } } catch (e) { /* ignora */ } return PIL.yBase || 0; }
  function sair(forcar) {
    const o = PIL.o, r = PIL.r; if (!o) return; if (!PIL.chao && !forcar) { toast('Pouse antes de sair.'); return; } PIL.o = null;
    if (r) { r.rotation.x = 0; r.rotation.z = 0; gravar(o, { x: +(PIL.ox + (r.position.x - PIL.x0)).toFixed(3), y: +(PIL.oy + (r.position.z - PIL.z0)).toFixed(3), elevacao: +Math.max(0, PIL.el0 + (r.position.y - PIL.y0)).toFixed(3), angulo: +(PIL.a0 - (r.rotation.y - PIL.ry0)).toFixed(4), ligado: false }); }
    const v = V3(); if (v) v._gravityEnabled = true; hud(null); toast('Você saiu do avião.');
  }
  window.addEventListener('keydown', (e) => {
    if (!PIL.o) return; const t = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(t)) return;
    const k = e.code; if (!/^(Key[WASDE]|Arrow(Up|Down|Left|Right)|Space)$/.test(k)) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (k === 'KeyE' && !e.repeat) { sair(); return; } PIL.teclas[k] = true;
  }, true);
  window.addEventListener('keyup', (e) => { if (!PIL.o) return; if (PIL.teclas[e.code]) { PIL.teclas[e.code] = false; e.stopPropagation(); } }, true);
  const G = 9.81;
  function passo(dt, view) {
    const o = PIL.o; if (!o) return; let r = PIL.r; const r2 = grupoDe(o); if (!r2) { PIL.o = null; return; }
    if (r2 !== r) { r2.position.copy(r.position); r2.rotation.order = 'YXZ'; r2.rotation.set(r.rotation.x, r.rotation.y, r.rotation.z); PIL.r = r = r2; }
    const F = PIL.F, k = PIL.teclas, C = PIL.ctrl; PIL.t += dt;
    /* comandos com inércia */
    const el = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0), ai = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), le = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0);
    C.el += (el - C.el) * Math.min(1, dt * 4); C.ai += (ai - C.ai) * Math.min(1, dt * 4); C.le += (le - C.le) * Math.min(1, dt * 4);
    if (!F.planador) { if (k.KeyW) PIL.th = Math.min(1, PIL.th + dt * 0.6); if (k.KeyS) PIL.th = Math.max(0, PIL.th - dt * 0.6); }
    /* modelo de voo (arcade, estável): o profundor escolhe o ÂNGULO DE ATAQUE alvo (α); fator de carga n = (Var/Vestol)²·α/αmáx;
       a trajetória (γ) curva para cima quando n·cos(inclinação) > cos γ; acima de α 0,30 a asa estola e a sustentação cai. */
    const vento = F.vento || 0, va = Math.max(0, PIL.v + vento), q = (va / F.vs) * (va / F.vs), eff = cl(va / F.vs, 0.15, 1.5), AMAX = 0.25;
    /* estabilidade (como um avião bem compensado): sem comando, o α vai para o valor que traz a trajetória de volta ao nível (γ → 0)
       limitado a 0,22 (margem do estol) — sem motor ele plana descendo; com o profundor o piloto desloca esse alvo. */
    const nAuto = Math.cos(PIL.gam) - (Math.max(va, 3) / G) * 0.6 * PIL.gam, aAuto = cl(AMAX * nAuto / Math.max(0.05, q * Math.max(0.3, Math.cos(PIL.roll))), -0.05, 0.22);
    const alvoA = C.el >= 0 ? aAuto + C.el * (0.29 - aAuto) : aAuto + C.el * (aAuto + 0.05);   /* ↓ cabra até 0,29 (estol acima de 0,30); ↑ pica até −0,05 */
    PIL.alfa = PIL.alfa == null ? 0 : PIL.alfa;
    const nDe = (a) => q * (a > 0.3 ? Math.max(0.35, 1 - (a - 0.3) * 6) * 0.3 : a) / AMAX;
    if (PIL.chao) {
      /* no chão: rolagem (ou corrida do planador), direção, freio; decola quando a asa já sustenta o peso */
      const podeCabrar = va > F.vs * 0.8; PIL.alfa += ((podeCabrar ? Math.max(0, C.el) * 0.27 : 0) - PIL.alfa) * Math.min(1, dt * 2.5);
      const n = nDe(PIL.alfa), drag = F.a > 0 ? F.a * (PIL.v * PIL.v) / (F.vmax * F.vmax) : (G / (F.ld || 4)) * n;
      let acc = F.a * PIL.th - drag - (F.esqui ? 0.06 : 0.025) * G * Math.max(0, 1 - n) * (PIL.v > 0 ? 1 : 0) - (k.Space ? 3.5 * Math.sign(PIL.v) : 0);   /* atrito de rolagem cai à medida que as asas sustentam o peso */
      if (F.planador) acc = k.KeyW ? (PIL.v < F.corre ? 2.2 : 0) : -1.5;
      PIL.v = Math.max(0, PIL.v + acc * dt); if (PIL.v < 0.05 && !k.KeyW && !(PIL.th > 0.05)) PIL.v = 0;
      PIL.yaw -= (C.ai + C.le) * 0.5 * Math.min(1, PIL.v / 3) * dt;
      PIL.pitch = PIL.alfa; PIL.roll += (0 - PIL.roll) * Math.min(1, dt * 4); PIL.gam = 0;
      if (n > 1.02 && PIL.alfa > 0.08) { PIL.chao = false; PIL.gam = 0.02; toast(F.planador ? '🪂 No ar!' : '✈️ Decolou!', 1500); }
    } else {
      PIL.alfa += (alvoA - PIL.alfa) * Math.min(1, dt * 2.2 * Math.max(0.4, Math.min(1, eff)));
      const n = nDe(PIL.alfa), drag = (F.a > 0 ? F.a * (PIL.v * PIL.v) / (F.vmax * F.vmax) : (G / (F.ld || 4)) * Math.max(0.6, n)) + G * 0.25 * Math.max(0, PIL.alfa) * Math.max(0, n - 1);   /* arrasto + induzido nas manobras */
      PIL.roll += (C.ai * 0.8 * Math.min(1.2, eff) - (Math.abs(C.ai) < 0.1 ? PIL.roll * 0.6 : 0)) * dt; PIL.roll = cl(PIL.roll, -F.roll * 1.25, F.roll * 1.25);
      PIL.gam += (G / Math.max(va, 3)) * (n * Math.cos(PIL.roll) - Math.cos(PIL.gam)) * dt; PIL.gam = cl(PIL.gam, -1.2, 0.7);
      PIL.v = Math.max(0, PIL.v + (F.a * PIL.th - drag - G * Math.sin(PIL.gam)) * dt);
      PIL.yaw -= ((G * n * Math.sin(PIL.roll)) / Math.max(va, 4) + C.le * 0.12) * dt;
      PIL.pitch = PIL.gam + PIL.alfa; PIL.estol = PIL.alfa > 0.3 || q < 0.75;
    }
    const fw = [-Math.sin(PIL.yaw), -Math.cos(PIL.yaw)], vh = PIL.v * Math.cos(PIL.gam), vy = PIL.v * Math.sin(PIL.gam);
    r.position.x += fw[0] * vh * dt; r.position.z += fw[1] * vh * dt; let y = r.position.y + vy * dt;
    if ((PIL._nc = (PIL._nc || 0) + 1) % 2 === 0) { const yc = chaoEm(view, r.position.x, r.position.z, Math.max(y, r.position.y)); if (PIL.chao && yc < PIL.yChao - 0.4) { PIL.chao = false; PIL.gam = -0.02; PIL.alfa = Math.max(PIL.alfa, 0.1); toast(F.planador ? '🪂 Saltou do morro!' : '✈️ No ar.', 1400); } PIL.yChao = yc; }   /* correu além da borda (morro, telhado): está no ar */
    if (!PIL.chao && y <= PIL.yChao) { const duro = vy < -3.5 || Math.abs(PIL.roll) > 0.35 || PIL.pitch < -0.15; PIL.chao = true; PIL.gam = 0; y = PIL.yChao; PIL.v *= duro ? 0.3 : 0.92; toast(duro ? '💥 Pouso duro!' : '🛬 Pousou.', 1800); }
    if (PIL.chao) y = PIL.yChao;
    r.position.y = y; r.rotation.set(PIL.pitch, PIL.yaw, -PIL.roll); r.updateMatrixWorld(true);
    /* superfícies de comando, hélices e o corpo do piloto do planador */
    const run = F.planador && PIL.chao && PIL.v > 0.3, fase = PIL.t * (2 + PIL.v * 1.3);
    r.traverse((x) => { const p = x.userData && x.userData.parte; if (!p) { return; }
      if (p === 'canard365') { x.rotation.x = -C.el * 0.3; x.rotation.y = -C.le * 0.35 - (PIL.chao ? C.ai * 0.25 : 0); }
      else if (p === 'profundor365') x.rotation.x = -C.el * 0.35; else if (p === 'leme365') x.rotation.y = -C.le * 0.4;
      else if (p === 'aileron365:e') x.rotation.x = C.ai * 0.5; else if (p === 'aileron365:d') x.rotation.x = -C.ai * 0.5;
      else if (p === 'berco365') x.position.x = -0.3 + C.ai * 0.12;
      else if (p === 'cauda365') x.rotation.x = -Math.max(0, C.el) * 0.25;
      else if (p === 'tronco365') { x.rotation.z = C.ai * 0.18; x.rotation.x = -C.el * 0.12; }
      else if (p.indexOf('quadril365') === 0) { const s = p.endsWith('e') ? 1 : -1; x.rotation.x = run ? Math.sin(fase + (s > 0 ? 0 : Math.PI)) * 0.7 : (PIL.chao ? 0 : -0.45 - C.el * 0.45); x.rotation.z = PIL.chao ? 0 : C.ai * 0.35; }
      else if (p.indexOf('joelho365') === 0) { const s = p.endsWith('e') ? 1 : -1; x.rotation.x = run ? Math.max(0, Math.sin(fase + (s > 0 ? 0 : Math.PI) - 1.2)) * 1.1 : (PIL.chao ? 0 : 0.6); }
      else if (p === 'helice' && x.userData.odGira) { let g = x.userData.odGira; if (!g._pil365) { g = x.userData.odGira = Object.assign({}, g, { _pil365: true, _v0: Math.abs(g.vel || 20), _s: Math.sign(g.vel || 1) }); } g.vel = g._s * g._v0 * (F.planador ? 0 : 0.12 + PIL.th * 1.1); }
    });
    /* câmera atrás e acima (segue a proa) */
    const cam = view._camera; if (cam) { const d = PIL.camDist; cam.x = r.position.x - fw[0] * d; cam.z = r.position.z - fw[1] * d; cam.y = r.position.y + PIL.alturaCam + d * 0.18; cam.yaw = Math.atan2(-fw[0], fw[1]); cam.pitch = 0.18 - PIL.gam * 0.5; if (view._keys) ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].forEach((q) => { view._keys[q] = false; }); }
    hud(view, o, F, va);
  }
  function hud(view, o, F, va) {
    const w = (view && view._container) || (V3() && V3()._container) || document.body; let h = w.querySelector('.aviao365'); if (!PIL.o || !view) { if (h) h.remove(); return; }
    if (!h) { h = document.createElement('div'); h.className = 'aviao365'; h.style.cssText = 'position:absolute;left:64px;bottom:120px;z-index:30;padding:10px 12px;border-radius:12px;background:rgba(10,14,20,.8);color:#e5e7eb;font:12px/1.45 system-ui,sans-serif;min-width:250px;pointer-events:none'; w.appendChild(h); }
    const alt = Math.max(0, PIL.r.position.y - PIL.yChao), est = !PIL.chao && PIL.estol;
    h.innerHTML = '<b>' + (F.planador ? '🪂 ' : '✈️ ') + (o.nome || 'Avião') + '</b> ' + (PIL.chao ? '· no chão' : '· em voo') + '<br>Vel. do ar: <b>' + (va * 3.6).toFixed(0) + ' km/h</b> (estol ' + (F.vs * 3.6).toFixed(0) + ') · Altitude: <b>' + alt.toFixed(1) + ' m</b>'
      + '<br>' + (F.planador ? 'Vento de frente: ' + ((F.vento || 0) * 3.6).toFixed(0) + ' km/h' : 'Acelerador: ' + Math.round(PIL.th * 100) + '%') + ' · Inclinação: ' + (PIL.roll * 57.3).toFixed(0) + '° · Arfagem: ' + (PIL.pitch * 57.3).toFixed(0) + '°'
      + (est ? '<br><span style="color:#f87171">⚠ ESTOL — baixe o nariz (↑)</span>' : '')
      + '<div style="opacity:.65;font-size:10.5px;margin-top:3px">' + (F.planador ? 'W corre · ↑/↓ corpo frente/trás · A/D corpo para os lados · E sai' : 'W/S acelerador · ↑/↓ profundor · A/D aileron · ←/→ leme · Espaço freio · E sai') + '</div>';
  }
  /* laço, E e painel */
  (function ligar(n) {
    const E = window.EnvironmentTimeSystem, I = window.Interacao, OD = window.ObjDet;
    if (!E || !E.porQuadro || !I || !I.registrar || !OD || !OD.REG || !OD.REG.aviao) { if (n < 120) setTimeout(() => ligar(n + 1), 500); return; }
    if (E._av365) return; E._av365 = true;
    E.porQuadro.push((dt, view) => { try { for (let q = Math.min(0.2, Math.max(0, dt || 0.016)); q > 0.001 && PIL.o; q -= 0.05) passo(Math.min(0.05, q), view || V3());   /* [378ª] tempo real em passos curtos: com 10 quadros por segundo o avião voava na metade da velocidade */ } catch (e) { console.warn('[365ª] avião', e); } });
    I.registrar({ id: 'aviao365', prioridade: 26, alvo(m) { if (!m.obj || !/^aviao/.test(m.obj.tipo || '') || PIL.o) return null; return { rotulo: '🎮 pilotar ' + (fichaDe(m.obj).planador ? 'o planador' : 'o avião'), executar: () => pilotar(m.obj) }; } });
    ['aviao', 'aviao-jatinho'].forEach((t) => { const d = OD.REG[t]; if (!d || d._p365) return; d._p365 = true; const h0 = d.painelExtra, w0 = d.wireExtra;
      d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section av365"><div class="map-panel-section-title">🎮 Pilotar</div><button type="button" class="btn btn-primary btn-sm" data-av365>🎮 Pilotar (no 3D)</button><div style="font-size:11px;opacity:.75;margin-top:4px">Decolar, voar, manobrar e pousar. W/S acelerador · ↑/↓ profundor · A/D aileron (no chão: direção) · ←/→ leme · Espaço freio · E sai no chão.</div></div>';
      d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const b = panel.querySelector('[data-av365]'); if (b) b.onclick = () => pilotar(obj); }; });
  })(0);
  setInterval(() => { if (!PIL.o) hud(null); }, 1500);
  window.AvioesHist365 = { FICHA, PIL, pilotar, sair, _passo: passo, b14bis, wright, bleriot, lilienthal, fichaDe };
})();
