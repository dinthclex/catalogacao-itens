/* js/objetos/aeronaves-360.js — [360ª, lote F] AERONAVES: AVIÃO, JATINHO, DIRIGÍVEL E HELICÓPTERO — das primeiras versões às modernas
 * (window.Aeronaves360). O modo estudo fica em js/objetos/aeronaves-estudo-360.js.
 *
 * Pedido (verbatim): "sobre novos objetos: avião, jatinho, dirigível e helicóptero. Pesquise sobre a história da avição e dos dispositivos que
 * levantam voo, implemente versões de cada objeto. As probelmáticas, as decisões que tiveram de ser tomadas, as dificuldades e soluções aplicadas.
 * Versões antigas, primeiros já feitos de cada tipo até os mais modernos. Faça o modo estudo desses objetos no estilo do modo estudo feito para o
 * objeto televisão de tubo."
 *
 * Tipos (categoria "Objetos da cidade"):
 *   'aviao'          planador de Lilienthal (1894), Wright Flyer (1903), 14-bis (1906), Blériot XI (1909), DC-3 (1936), Boeing 707 (1958),
 *                    Concorde (1969) e o jato comercial bimotor moderno ("Albatroz A-20neo", marca fictícia, anos 2010);
 *   'aviao-jatinho'  Learjet 23 (1963), jato leve VLJ (anos 2000), motores sobre a asa ("Garça GJ-5", marca fictícia, 2015) e executivo de longo alcance (anos 2010);
 *   'dirigivel'      balão de ar quente dos Montgolfier (1783), dirigível a vapor de Giffard (1852), Santos-Dumont nº 6 (1901), Zeppelin rígido
 *                    (classe LZ 129, 1936), blimp não rígido e semirrígido moderno ("Nimbo SR-97", fictício, 1997);
 *   'helicoptero'    Cornu (1907), Sikorsky VS-300 (1939), Bell 47 (1946), turboeixo UH-1 (1956), tandem CH-47 (1962) e o moderno com fenestron.
 * Cada modelo vem no TAMANHO REAL (Largura = envergadura ou diâmetro do rotor, Profundidade = comprimento, nariz para o "norte" do 2D) e tem a
 * ficha: ano, quem fez, o PROBLEMA, a DECISÃO e a SOLUÇÃO. O painel tem "Motores ligados" (hélices e rotores giram no 3D; E no Ver em 3D liga e
 * desliga), a escala (real, maquetes 1:10 a 1:144 — a geometria acompanha as medidas) e o botão do modo estudo.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, OD = () => window.ObjDet;
  const TIPOS = ['aviao', 'aviao-jatinho', 'dirigivel', 'helicoptero'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ═════════════════════════ geometria ═════════════════════════ */
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /** prisma de 8 vértices (0–3 embaixo, 4–7 em cima, na mesma ordem); as faces viram para fora sozinhas */
  function prisma8(T, v) {
    const c = v.reduce((a, p) => [a[0] + p[0] / 8, a[1] + p[1] / 8, a[2] + p[2] / 8], [0, 0, 0]), pos = [];
    [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].forEach((f) => {
      let q = f.map((i) => v[i]); const n = cruz(sub3(q[1], q[0]), sub3(q[2], q[0])), fc = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
      if (n[0] * (fc[0] - c[0]) + n[1] * (fc[1] - c[1]) + n[2] * (fc[2] - c[2]) < 0) q = q.slice().reverse();
      pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); g.computeVertexNormals(); return g;
  }
  /** meia-asa trapezoidal (lado = ±1): raiz em x0, ponta em x0 + semi; enflechamento (sweep, m que a ponta recua), diedro (rad) */
  function asa(P, T, mat, o) {
    (o.lados || [-1, 1]).forEach((s) => {
      const x0 = s * o.x0, x1 = s * (o.x0 + o.semi), y1 = o.y + o.semi * Math.tan(o.die || 0), zt = o.zLE + (o.sweep || 0), tr = o.tr / 2, tt = (o.tt != null ? o.tt : o.tr * 0.55) / 2;
      const b = [[x0, o.y - tr, o.zLE], [x1, y1 - tt, zt], [x1, y1 - tt, zt + o.ct], [x0, o.y - tr, o.zLE + o.cr]];
      P.add(prisma8(T, b.concat([[x0, o.y + tr, o.zLE], [x1, y1 + tt, zt], [x1, y1 + tt, zt + o.ct], [x0, o.y + tr, o.zLE + o.cr]])), mat, 0, 0, 0, { tinta: o.tinta });
    });
  }
  /** deriva (superfície vertical): raiz em y0 com corda cr, topo em y0 + h (ou y0 − h se h < 0) */
  function deriva(P, T, mat, o) {
    const t = (o.t || 0.12) / 2, b = [[o.x - t, o.y0, o.zLE], [o.x - t, o.y0 + o.h, o.zLE + (o.sweep || 0)], [o.x - t, o.y0 + o.h, o.zLE + (o.sweep || 0) + o.ct], [o.x - t, o.y0, o.zLE + o.cr]];
    P.add(prisma8(T, b.concat(b.map((p) => [p[0] + 2 * t, p[1], p[2]]))), mat, 0, 0, 0, { tinta: o.tinta, ...(o.rz ? {} : {}) });
  }
  /** corpo de revolução ao longo de z (perfil [[raio, z]…] com z crescente — o nariz fica em −z) */
  const fus = (P, mat, perfil, y, opc) => P.torno(perfil, 0, y, 0, mat, Object.assign({ rx: Math.PI / 2, seg: 28 }, opc || {}));
  /** corpo de revolução fora do eixo (motor, tanque de ponta de asa) */
  const pod = (P, mat, perfil, x, y, z, opc) => P.torno(perfil, x, y, z, mat, Object.assign({ rx: Math.PI / 2, seg: 20 }, opc || {}));
  /** hélice (eixo z): n pás de raio r; gira se o objeto estiver "ligado" (o laço de giro do ObjDet respeita obj.ligado) */
  function helice(P, K, o) {
    const pa = o.mat || K.madeira(0x8a5a33), cubo = K.metal(0x6b7078, 0.35);
    return P.sub(o.x, o.y, o.z, { gira: { eixo: 'z', vel: o.vel || 28, inercia: 1.2 }, parte: 'helice' }, (Q) => {
      Q.cil(o.r * 0.1, o.r * 0.13, o.r * 0.22, 0, 0, 0, cubo, { rx: Math.PI / 2, seg: 14 });
      for (let i = 0; i < o.n; i++) { const a = i * TAU / o.n + 0.4; Q.caixa(o.r * (o.corda || 0.15), o.r * 0.9, o.r * 0.035, Math.cos(a) * o.r * 0.52, Math.sin(a) * o.r * 0.52, 0, pa, { rz: a - Math.PI / 2, semArred: true }); }
    });
  }
  /** rotor de sustentação (eixo y) */
  function rotor(P, K, o) {
    const pa = o.mat || K.pintado(0x2b2f35), cubo = K.metal(0x8a9096, 0.35);
    return P.sub(o.x || 0, o.y, o.z, { gira: { eixo: 'y', vel: o.vel || 22, inercia: 2.2 }, parte: o.parte || 'rotor' }, (Q) => {
      Q.cil(o.r * 0.05, o.r * 0.06, o.r * 0.05, 0, 0, 0, cubo, { seg: 14 });
      for (let i = 0; i < o.n; i++) { const a = i * TAU / o.n, L = o.r * 0.94, rc = o.r * 0.06 + L / 2; Q.caixa(L, o.esp || o.r * 0.012, o.corda || o.r * 0.055, Math.cos(a) * rc, 0, Math.sin(a) * rc, pa, { ry: -a, semArred: true }); }
      if (o.barra) Q.caixa(0.05, 0.05, o.r * 0.42, 0, 0.12, 0, cubo, { ry: Math.PI / 2 + 0.0, semArred: true });   /* barra estabilizadora (Bell 47) */
    });
  }
  /** rotor de cauda (eixo x) */
  function rotorCauda(P, K, o) {
    const pa = o.mat || K.pintado(0x2b2f35);
    return P.sub(o.x, o.y, o.z, { gira: { eixo: 'x', vel: o.vel || 60, inercia: 2.2 }, parte: 'rotor de cauda' }, (Q) => {
      Q.cilDeitado(o.r * 0.12, 0.12, 'x', 0, 0, 0, K.metal(0x8a9096), { seg: 12 });
      for (let i = 0; i < o.n; i++) { const a = (o.desigual ? [0, 0.53, 1.31, 1.97, 2.71, 3.25, 3.93, 4.62, 5.18, 5.83][i] : i * TAU / o.n); Q.caixa(0.03, o.r * 0.86, o.r * (o.corda || 0.16), 0, Math.cos(a) * o.r * 0.54, Math.sin(a) * o.r * 0.54, pa, { rx: a, semArred: true }); }
    });
  }
  const roda = (P, K, x, z, r, l, y0) => { P.cilDeitado(r, l || r * 0.55, 'x', x, (y0 || 0) + r, z, K.borracha(0x17181a), { seg: 20 }); P.cilDeitado(r * 0.55, (l || r * 0.55) * 1.06, 'x', x, (y0 || 0) + r, z, K.metal(0xb5b9be, 0.35), { seg: 14 }); };
  const perna = (P, K, x, z, y0, y1, r) => P.cil(r || 0.05, r || 0.05, Math.max(0.01, y1 - y0), x, (y0 + y1) / 2, z, K.metal(0x9aa0a6, 0.35), { seg: 10 });
  const cabo = (P, K, a, b, r) => P.tubo([a, b], r || 0.006, K.metal(0x55595e, 0.4), { cabo: 1, seg: 5 });
  /** janelas laterais num casco de raio r (centro em yc) */
  function janelas(P, mat, o) { const y = o.yc + (o.dy || 0), x = Math.sqrt(Math.max(0, o.r * o.r - (o.dy || 0) * (o.dy || 0))) + 0.004; for (let i = 0; i < o.n; i++) { const z = o.z0 + (o.z1 - o.z0) * i / Math.max(1, o.n - 1); [-1, 1].forEach((s) => P.caixa(0.025, o.h, o.w, s * x, y, z, mat, { semArred: true })); } }
  /** para-brisa: faixa escura na frente do casco */
  /** janelas da cabine de comando: 3 de cada lado, mais altas que as da cabine de passageiros (r = raio do casco naquele ponto) */
  const parabrisa = (P, mat, r, yc, z) => { const dy = r * 0.42, x = Math.sqrt(Math.max(0, r * r - dy * dy)) - r * 0.03; [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => P.caixa(0.03, r * 0.2, r * 0.26, s * (x - i * r * 0.04), yc + dy - i * r * 0.01, z + i * r * 0.3, mat, { ry: s * (0.25 - i * 0.1), rz: -s * 0.35, semArred: true }))); };

  /** [365ª] "as cabines devem ser detalhadas": cabine OCA (piso, paredes finas com janelas de vidro de verdade, para-brisa inclinado, porta
   *  lateral, assentos com encosto, painel de instrumentos, manche/roda do leme). o = { z0, z1 (frente → trás), y0 (piso), w, h, cor, nAss } */
  function cabine365(P, K, o) {
    const cas = K.pintado(o.cor || 0xf1f2f4), vid = K.vidro(0x9fc3d8, 0.35), esc = K.plastico(0x2b2f35, 0.6), tec = K.tecido ? K.tecido(0x3b4a6b) : esc, e = 0.06, w = o.w, h = o.h, y0 = o.y0, z0 = o.z0, z1 = o.z1, L = z1 - z0, yj0 = y0 + h * 0.42, yj1 = y0 + h * 0.82;
    P.caixa(w, e, L, 0, y0 + e / 2, (z0 + z1) / 2, cas, { semArred: true }); P.caixa(w, e, L, 0, y0 + h - e / 2, (z0 + z1) / 2, cas, { semArred: true });   /* piso e teto */
    P.caixa(w - 0.2, 0.01, L - 0.3, 0, y0 + e + 0.005, (z0 + z1) / 2, K.tecido ? K.tecido(0x5a5f66) : esc, { semArred: true });   /* carpete */
    P.caixa(w, h, e, 0, y0 + h / 2, z1 - e / 2, cas, { semArred: true });   /* parede de trás */
    const nJ = Math.max(2, Math.round(L / 1.6)), pz = (L - 1.2) / nJ;
    [-1, 1].forEach((s) => { const x = s * (w / 2 - e / 2);
      P.caixa(e, yj0 - y0, L, x, (y0 + yj0) / 2, (z0 + z1) / 2, cas, { semArred: true }); P.caixa(e, y0 + h - yj1, L, x, (yj1 + y0 + h) / 2, (z0 + z1) / 2, cas, { semArred: true });   /* faixas de baixo e de cima */
      for (let i = 0; i <= nJ; i++) P.caixa(e, yj1 - yj0, 0.14, x, (yj0 + yj1) / 2, z0 + 1.2 + i * pz - 0.07 + (i === nJ ? -0.0 : 0), cas, { semArred: true });   /* colunas entre as janelas */
      P.caixa(0.012, yj1 - yj0, L - 1.25, x, (yj0 + yj1) / 2, z0 + 1.2 + (L - 1.2) / 2, vid, { semArred: true });   /* vidros */
      P.caixa(e, yj1 - yj0, 1.2, x, (yj0 + yj1) / 2, z0 + 0.6, cas, { semArred: true }); });
    if (o.porta !== false) { P.caixa(0.02, h * 0.78, 0.8, w / 2 + 0.012, y0 + h * 0.41, z1 - 1.0, K.pintado(0xd9dde1), { semArred: true }); P.caixa(0.03, 0.04, 0.16, w / 2 + 0.03, y0 + h * 0.45, z1 - 1.3, K.metal(0x8a9096, 0.3), { semArred: true }); }   /* porta */
    /* frente: para-brisa inclinado em 3 painéis + painel de instrumentos + 2 assentos de pilotagem + roda do leme */
    const inc = 0.5; P.caixa(w - 0.02, h - (yj0 - y0), 0.02, 0, (yj0 + y0 + h) / 2, z0 + 0.12, vid, { rx: inc * 0.4, semArred: true }); P.caixa(w, yj0 - y0, e, 0, (y0 + yj0) / 2, z0 + e / 2, cas, { semArred: true });
    P.caixa(w - 0.3, 0.25, 0.4, 0, yj0 - 0.05, z0 + 0.35, esc, { rx: -0.35, semArred: true }); for (let i = 0; i < 6; i++) P.cil(0.045, 0.045, 0.012, -w * 0.3 + i * w * 0.12, yj0 + 0.02, z0 + 0.27, K.brilho ? K.brilho(0xdfe7f0) : cas, { rx: Math.PI / 2 - 0.35, seg: 12 });   /* mostradores */
    [-1, 1].forEach((s) => { const x = s * w * 0.22; P.caixa(0.5, 0.08, 0.5, x, y0 + 0.45, z0 + 1.1, tec, { semArred: true }); P.caixa(0.5, 0.6, 0.08, x, y0 + 0.8, z0 + 1.35, tec, { rx: -0.15, semArred: true }); P.cil(0.04, 0.04, 0.4, x, y0 + 0.22, z0 + 1.1, esc, { seg: 8 }); });
    P.toro(0.18, 0.02, -w * 0.22, yj0 + 0.05, z0 + 0.62, esc, { seg: 20 }); P.cil(0.02, 0.02, 0.3, -w * 0.22, yj0 - 0.05, z0 + 0.5, esc, { rx: Math.PI / 2 - 0.4, seg: 8 });   /* roda do leme */
    /* assentos de passageiros (2 por fileira, corredor no meio) */
    for (let r = 0; r < (o.nAss || 0); r++) { const z = z0 + 2.2 + r * 0.95; if (z > z1 - 0.6) break; [-1, 1].forEach((s) => { const x = s * w * 0.3; P.caixa(0.45, 0.08, 0.45, x, y0 + 0.45, z, tec, { semArred: true }); P.caixa(0.45, 0.55, 0.07, x, y0 + 0.75, z + 0.24, tec, { semArred: true }); P.cil(0.035, 0.035, 0.4, x, y0 + 0.22, z, esc, { seg: 8 }); }); }
  }

  /* ═════════════════════════ AVIÕES ═════════════════════════ */
  function lilienthal(P, c) {
    const { K, T } = c, pano = K.plastico(0xe8dcc0, 0.85), vara = K.madeira(0x9a6b3a);
    asa(P, T, pano, { x0: 0.25, semi: 3.1, y: 1.55, zLE: -1.25, cr: 2.0, ct: 0.7, sweep: 0.9, die: 0.07, tr: 0.04, tt: 0.02 });
    for (let i = 0; i <= 5; i++) { const a = -0.25 + i * 0.22; [-1, 1].forEach((s) => cabo(P, K, [0, 1.55, -0.5], [s * 3.3 * Math.cos(a * 0.5), 1.6 + 0.2 * i / 5, -0.5 + Math.sin(a) * 1.4], 0.012)); }   /* costelas de salgueiro */
    P.tubo([[0, 1.5, -0.4], [0, 1.45, 1.7]], 0.025, vara);
    asa(P, T, pano, { x0: 0, semi: 0.75, y: 1.45, zLE: 1.05, cr: 0.65, ct: 0.35, sweep: 0.15, tr: 0.02 });
    deriva(P, T, pano, { x: 0, y0: 1.45, h: 0.55, zLE: 1.05, cr: 0.65, ct: 0.3, sweep: 0.2, t: 0.02 });
    [[-0.3, 0], [0.3, 0]].forEach(([x]) => P.tubo([[x, 1.55, -0.2], [x * 1.3, 0.95, 0.1]], 0.02, vara)); P.tubo([[-0.4, 0.95, 0.1], [0.4, 0.95, 0.1]], 0.02, vara);   /* armação onde o piloto se pendura */
  }
  function wright(P, c) {
    const { K, T } = c, pano = K.plastico(0xeee3c6, 0.85), mad = K.madeira(0xb7864f), aco = K.metal(0x7d8186, 0.4);
    [0.75, 2.58].forEach((y) => asa(P, T, pano, { x0: 0, semi: 6.15, y, zLE: -1.0, cr: 1.98, ct: 1.98, sweep: 0, die: -0.008, tr: 0.06, tt: 0.05, tinta: true }));
    [0.3, 1.7, 3.1, 4.5, 5.9].forEach((x) => [-1, 1].forEach((s) => [-0.9, 0.85].forEach((z) => P.cil(0.018, 0.018, 1.83, s * x, 1.665, z, mad, { seg: 6 }))));   /* montantes */
    [1.0, 1.55].forEach((y) => asa(P, T, pano, { x0: 0, semi: 2.4, y, zLE: -3.2, cr: 0.75, ct: 0.6, sweep: 0.05, tr: 0.03, tinta: true }));   /* profundor duplo à frente (canard) */
    [-0.5, 0.5].forEach((x) => { P.tubo([[x, 0.75, -1.0], [x * 0.4, 1.0, -2.5]], 0.02, mad); P.tubo([[x, 2.58, -1.0], [x * 0.4, 1.55, -2.5]], 0.02, mad); });
    [-0.3, 0.3].forEach((x) => { deriva(P, T, pano, { x, y0: 0.85, h: 1.65, zLE: 2.55, cr: 0.6, ct: 0.6, t: 0.03, tinta: true }); P.tubo([[x * 3, 0.75, 1.0], [x, 0.9, 2.6]], 0.018, mad); P.tubo([[x * 3, 2.58, 1.0], [x, 2.45, 2.6]], 0.018, mad); });   /* leme duplo atrás */
    [-0.55, 0.55].forEach((x) => { P.tubo([[x, 0.1, -3.0], [x, 0.05, -2.6], [x, 0.05, 1.0]], 0.035, mad, { curvo: true }); P.cil(0.02, 0.02, 0.7, x, 0.4, -0.6, mad, { seg: 6 }); P.cil(0.02, 0.02, 0.7, x, 0.4, 0.6, mad, { seg: 6 }); });   /* esquis */
    P.caixa(0.55, 0.42, 0.62, 0.45, 1.0, 0.35, aco); P.caixa(0.1, 0.08, 0.6, -0.55, 0.85, 0.2, mad);   /* motor 12 hp e o lugar do piloto (deitado) */
    helice(P, K, { x: -1.65, y: 1.65, z: 1.25, r: 1.3, n: 2, vel: 22, corda: 0.13 }); helice(P, K, { x: 1.65, y: 1.65, z: 1.25, r: 1.3, n: 2, vel: -22, corda: 0.13 });   /* contra-rotativas */
    [-1.65, 1.65].forEach((x) => P.tubo([[0.45, 1.15, 0.35], [x, 1.65, 1.2]], 0.008, K.metal(0x3b3f45)));   /* correntes */
  }
  function b14bis(P, c) {
    const { K, T } = c, pano = K.plastico(0xece2c8, 0.85), mad = K.madeira(0xb08850), d8 = Math.tan(0.14);
    const yi = (x, y0) => y0 + Math.abs(x) * d8;
    [1.45, 2.45].forEach((y) => asa(P, T, pano, { x0: 0.55, semi: 5.2, y, zLE: 1.2, cr: 2.5, ct: 2.5, die: 0.14, tr: 0.05, tt: 0.05, tinta: true }));
    [0.55, 3.15, 5.75].forEach((x) => [-1, 1].forEach((s) => { const xx = s * x, yb = yi(x - 0.55, 1.45), yt = yi(x - 0.55, 2.45); P.add(prisma8(T, [[xx - 0.015, yb, 1.2], [xx - 0.015, yt, 1.2], [xx - 0.015, yt, 3.7], [xx - 0.015, yb, 3.7], [xx + 0.015, yb, 1.2], [xx + 0.015, yt, 1.2], [xx + 0.015, yt, 3.7], [xx + 0.015, yb, 3.7]]), pano, 0, 0, 0, {}); }));   /* paredes das células (pipa de Hargrave) */
    P.add(prisma8(T, [[-0.15, 1.85, -3.6], [0.15, 1.85, -3.6], [0.3, 1.7, 1.5], [-0.3, 1.7, 1.5], [-0.15, 2.15, -3.6], [0.15, 2.15, -3.6], [0.3, 2.3, 1.5], [-0.3, 2.3, 1.5]]), pano, 0, 0, 0, { tinta: true });   /* fuselagem (viga entelada) */
    const cz0 = -4.85, cz1 = -3.6;   /* célula-canard da frente (leme de direção e profundidade ao mesmo tempo) */
    [1.35, 2.65].forEach((y) => P.caixa(2.0, 0.02, cz1 - cz0, 0, y, (cz0 + cz1) / 2, pano, { semArred: true })); [-1, 1].forEach((s) => P.caixa(0.02, 1.3, cz1 - cz0, s * 1.0, 2.0, (cz0 + cz1) / 2, pano, { semArred: true }));
    /* [363ª G] "não deve ter peças voando. Devem ter varetas sustentando as partes como no modelo original." — o cesto ficava 10 cm abaixo
       da asa sem tocar nada e o motor/hélice flutuavam atrás das células: agora o cesto sobe até a asa de baixo e tem 4 varetas até a viga;
       o motor fica num berço de varetas preso às longarinas de trás das duas asas (como no 14-bis original). */
    P.caixa(0.6, 0.8, 0.6, 0, 1.05, 0.9, mad); [[-0.28, 0.62], [0.28, 0.62], [-0.28, 1.18], [0.28, 1.18]].forEach(([x, z]) => P.tubo([[x, 1.43, z], [x * 0.9, 1.72, z < 0.9 ? 0.8 : 1.3]], 0.015, mad));   /* cesto do piloto (em pé) */
    P.caixa(0.5, 0.45, 0.7, 0, 2.0, 3.9, K.metal(0x3e4248, 0.45)); helice(P, K, { x: 0, y: 2.0, z: 4.45, r: 1.25, n: 2, vel: 25, mat: K.metal(0x9aa0a6, 0.35), corda: 0.12 });   /* Antoinette 50 cv e hélice propulsora */
    [-1, 1].forEach((s) => { P.tubo([[s * 0.25, 1.78, 3.7], [s * 0.6, 1.48, 3.6]], 0.02, mad); P.tubo([[s * 0.25, 2.22, 3.7], [s * 0.6, 2.42, 3.6]], 0.02, mad); P.tubo([[s * 0.25, 1.78, 4.1], [s * 0.6, 1.48, 3.65]], 0.015, mad); });   /* berço do motor */
    P.tubo([[0, 1.75, 1.5], [0, 1.9, 3.55]], 0.025, mad);   /* viga até o berço */
    [-0.85, 0.85].forEach((x) => { roda(P, K, x, 1.9, 0.38, 0.08); perna(P, K, x, 1.9, 0.38, 1.45, 0.025); }); P.cil(0.02, 0.02, 0.6, 0, 1.15, -1.5, mad, { seg: 6 });
  }
  function bleriot(P, c) {
    const { K, T } = c, pano = K.plastico(0xe9dfc2, 0.85), mad = K.madeira(0xa77b45), aco = K.metal(0x55595f, 0.45);
    P.caixa(0.75, 0.8, 2.2, 0, 1.3, -2.25, pano, { tinta: true });
    [[-0.37, 0.92], [0.37, 0.92], [-0.37, 1.68], [0.37, 1.68]].forEach(([x, y]) => P.tubo([[x, y, -1.15], [x * 0.15, y * 0.55 + 0.62, 3.6]], 0.018, mad));   /* longarinas da fuselagem treliçada */
    for (let i = 0; i < 6; i++) { const z = -1.1 + i * 0.75, k = 1 - (z + 1.15) / 4.75 * 0.85, yc = 1.3 + (1.4 - 1.3) * (z + 1.15) / 4.75; P.tubo([[-0.37 * k, yc - 0.38 * k, z], [0.37 * k, yc + 0.38 * k, z]], 0.008, aco); }
    asa(P, T, pano, { x0: 0.38, semi: 3.52, y: 1.6, zLE: -2.6, cr: 2.0, ct: 1.85, die: 0.02, tr: 0.07, tt: 0.05, tinta: true });
    [-1, 1].forEach((s) => { P.tubo([[0, 2.45, -1.8], [s * 2.6, 1.68, -1.8]], 0.006, aco); P.tubo([[0, 0.55, -2.0], [s * 2.6, 1.55, -1.9]], 0.006, aco); }); P.tubo([[-0.3, 1.6, -1.8], [0, 2.45, -1.8], [0.3, 1.6, -1.8]], 0.02, mad);   /* pirâmide e estais (cabos de aço) */
    P.cil(0.38, 0.38, 0.22, 0, 1.3, -3.42, aco, { rx: Math.PI / 2, seg: 16 }); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 1.0; P.cil(0.07, 0.07, 0.3, Math.cos(a) * 0.32, 1.3 + Math.sin(a) * 0.32, -3.42, aco, { rz: a - Math.PI / 2, seg: 8 }); }   /* Anzani 25 cv (3 cilindros em leque) */
    P.cil(0.045, 0.045, 0.2, 0, 1.3, -3.6, aco, { rx: Math.PI / 2, seg: 10 }); helice(P, K, { x: 0, y: 1.3, z: -3.7, r: 1.04, n: 2, vel: 30, corda: 0.17 });   /* [378ª] eixo do motor até a hélice */
    asa(P, T, pano, { x0: 0.05, semi: 0.95, y: 1.4, zLE: 2.85, cr: 0.75, ct: 0.65, tr: 0.04, tinta: true }); deriva(P, T, pano, { x: 0, y0: 1.4, h: 0.9, zLE: 3.15, cr: 0.6, ct: 0.45, sweep: 0.1, t: 0.03 });
    [-0.7, 0.7].forEach((x) => { roda(P, K, x, -2.45, 0.34, 0.07); P.tubo([[x, 0.34, -2.45], [x * 0.5, 0.95, -2.2]], 0.025, aco); }); P.caixa(1.5, 0.05, 0.05, 0, 0.95, -2.2, mad);
  }
  function dc3(P, c) {
    const { K, T } = c, cas = K.metal(0xc9cdd2, 0.45), esc2 = K.brilho(0x1b2230), yc = 2.55;
    fus(P, cas, [[0.01, -9.85], [0.55, -9.45], [0.95, -8.7], [1.2, -7.0], [1.2, 1.6], [0.95, 5.5], [0.5, 8.6], [0.12, 9.6]], yc, { tinta: true });
    janelas(P, esc2, { n: 7, z0: -4.8, z1: 2.6, yc, r: 1.2, dy: 0.3, w: 0.42, h: 0.38 }); parabrisa(P, esc2, 1.18, yc, -7.4, 0.9);
    asa(P, T, cas, { x0: 1.1, semi: 13.4, y: 1.9, zLE: -3.6, cr: 4.4, ct: 1.6, sweep: 1.7, die: 0.09, tr: 0.55, tt: 0.18, tinta: true });
    [-4.0, 4.0].forEach((x) => { const y = 1.9 + Math.abs(x - 1.1) * 0.09 * 0.0 + 0.25; pod(P, cas, [[0.2, -1.6], [0.72, -1.3], [0.76, 0.2], [0.5, 2.6], [0.05, 3.0]], x, y, -4.1, { tinta: true }); P.cil(0.6, 0.6, 0.2, x, y, -5.75, esc2, { rx: Math.PI / 2, seg: 18 }); helice(P, K, { x, y, z: -5.95, r: 1.75, n: 3, vel: x > 0 ? 34 : 34, mat: K.metal(0x6b7078, 0.35), corda: 0.1 }); roda(P, K, x, -3.0, 0.6, 0.35); perna(P, K, x, -3.0, 0.6, y - 0.5, 0.08); });
    asa(P, T, cas, { x0: 0.35, semi: 4.0, y: 2.95, zLE: 7.0, cr: 2.6, ct: 1.2, sweep: 1.0, tr: 0.2, tinta: true });
    deriva(P, T, cas, { x: 0, y0: 3.3, h: 1.86, zLE: 6.6, cr: 3.0, ct: 1.3, sweep: 1.9, t: 0.2, tinta: true });
    roda(P, K, 0, 8.2, 0.28, 0.15); perna(P, K, 0, 8.2, 0.3, 2.4, 0.05);
  }
  function b707(P, c) {
    const { K, T } = c, cas = K.pintado(0xeef0f2), esc2 = K.brilho(0x1b2230), met = K.metal(0xbfc3c8, 0.4), yc = 3.3;
    fus(P, cas, [[0.01, -23.3], [0.9, -22.6], [1.6, -21.0], [1.88, -18.5], [1.88, 12.0], [1.4, 17.5], [0.6, 22.0], [0.2, 23.2]], yc, { tinta: true });
    janelas(P, esc2, { n: 32, z0: -16.5, z1: 11.7, yc, r: 1.88, dy: 0.4, w: 0.26, h: 0.34 }); parabrisa(P, esc2, 1.86, yc, -20.8, 0.85);
    asa(P, T, met, { x0: 1.5, semi: 18.4, y: 2.252, zLE: -6.28, cr: 8.124, ct: 2.4, sweep: 12.88, die: 0.12, tr: 0.9, tt: 0.22 });
    [6.6, 11.6].forEach((ax) => [-1, 1].forEach((s) => { const f = (ax - 1.9) / 18, yw = 2.3 + (ax - 1.9) * Math.tan(0.12), zle = -6 + 12.6 * f, yp = yw - 1.35; pod(P, met, [[0.55, -2.6], [0.72, -2.2], [0.68, 1.5], [0.4, 2.4]], s * ax, yp, zle - 1.6); P.cil(0.52, 0.52, 0.06, s * ax, yp, zle - 4.2, esc2, { rx: Math.PI / 2, seg: 16 }); P.caixa(0.18, 1.0, 2.6, s * ax, yp + 0.85, zle - 0.4, met); }));
    asa(P, T, cas, { x0: 0.5, semi: 6.2, y: 4.3, zLE: 16.5, cr: 4.5, ct: 1.6, sweep: 4.3, die: 0.1, tr: 0.35, tinta: true });
    deriva(P, T, cas, { x: 0, y0: 3.8, h: 9.0, zLE: 13.08, cr: 7.65, ct: 2.3, sweep: 7.52, t: 0.4, tinta: true });
    [-0.28, 0.28].forEach((x) => roda(P, K, x, -19.0, 0.45, 0.28)); perna(P, K, 0, -19.0, 0.45, 1.6, 0.1);
    [-3.4, 3.4].forEach((x) => { [-0.6, 0.6].forEach((dz) => roda(P, K, x, 1.0 + dz, 0.56, 0.36)); perna(P, K, x, 1.0, 0.56, 2.2, 0.13); });
  }
  function concorde(P, c) {
    const { K, T } = c, cas = K.pintado(0xf4f5f6), esc2 = K.brilho(0x1b2230), yc = 4.6;
    fus(P, cas, [[1.45, -24.0], [1.45, -18.0], [1.45, 14.0], [1.15, 22.0], [0.55, 28.5], [0.15, 30.6]], yc, { tinta: true });
    P.sub(0, yc, -24.0, { rx: -0.09, parte: 'nariz basculante' }, (Q) => { Q.torno([[0.01, -6.85], [0.35, -5.2], [0.85, -3.2], [1.3, -1.0], [1.45, 0]], 0, 0, 0, cas, { rx: Math.PI / 2, seg: 24 }); Q.esfera(1.3, 0, 0.35, -0.6, esc2, { seg: 16, segV: 6, thetaL: 0.6, sz: 0.6, rx: -1.0 }); });
    janelas(P, esc2, { n: 30, z0: -19, z1: 12, yc, r: 1.45, dy: 0.35, w: 0.18, h: 0.24 });
    asa(P, T, cas, { x0: 1.4, semi: 3.6, y: 3.6, zLE: -14.0, cr: 30.0, ct: 22.0, sweep: 8.0, tr: 0.9, tt: 0.6, tinta: true });
    asa(P, T, cas, { x0: 5.0, semi: 7.8, y: 3.6, zLE: -6.0, cr: 22.0, ct: 7.5, sweep: 14.5, die: -0.02, tr: 0.6, tt: 0.15, tinta: true });
    [-1, 1].forEach((s) => { P.caixa(3.4, 1.25, 12.5, s * 5.0, 2.55, 9.5, K.pintado(0xdfe1e4)); P.caixa(1.5, 0.95, 0.12, s * 4.2, 2.55, 3.2, esc2, { semArred: true }); P.caixa(1.5, 0.95, 0.12, s * 5.8, 2.55, 3.2, esc2, { semArred: true }); });   /* 2 naceles com 2 Olympus 593 cada */
    deriva(P, T, cas, { x: 0, y0: 5.95, h: 6.2, zLE: 17.0, cr: 12.5, ct: 3.4, sweep: 9.4, t: 0.35, tinta: true });
    [-3.9, 3.9].forEach((x) => { [-0.5, 0.5].forEach((dz) => [-0.35, 0.35].forEach((dx) => roda(P, K, x + dx, 3.0 + dz, 0.6, 0.3))); perna(P, K, x, 3.0, 0.6, 3.3, 0.14); });
    [-0.25, 0.25].forEach((x) => roda(P, K, x, -20.0, 0.48, 0.28)); perna(P, K, 0, -20.0, 0.48, 3.2, 0.1);
  }
  function a320(P, c) {
    const { K, T } = c, cas = K.pintado(0xf2f4f6), esc2 = K.brilho(0x1b2230), met = K.metal(0xc4c8cd, 0.4), yc = 3.25;
    fus(P, cas, [[0.01, -18.8], [0.9, -18.1], [1.6, -16.6], [1.98, -14.0], [1.98, 8.5], [1.5, 13.5], [0.7, 17.4], [0.25, 18.6]], yc, { tinta: true });
    janelas(P, esc2, { n: 26, z0: -12.5, z1: 8.4, yc, r: 1.98, dy: 0.42, w: 0.27, h: 0.36 }); parabrisa(P, esc2, 1.96, yc, -15.7, 0.85);
    asa(P, T, met, { x0: 1.5, semi: 16.0, y: 2.064, zLE: -3.805, cr: 6.215, ct: 1.6, sweep: 8.205, die: 0.09, tr: 0.75, tt: 0.16 });   /* [378ª] a raiz da asa entra na fuselagem (ali embaixo ela é mais estreita e sobrava um vão) */
    [-1, 1].forEach((s) => deriva(P, T, cas, { x: s * 17.5 - 0.06, y0: 2.1 + 15.6 * Math.tan(0.09), h: 2.4, zLE: 4.4, cr: 1.6, ct: 0.6, sweep: 1.3, t: 0.12, tinta: true }));   /* sharklets */
    [-1, 1].forEach((s) => { const x = s * 5.75, yp = 1.75, zf = -5.3; pod(P, cas, [[1.02, -2.3], [1.17, -1.9], [1.17, 0.7], [0.85, 2.0], [0.42, 2.3]], x, yp, zf + 2.3, { tinta: true }); P.cil(1.11, 1.11, 0.05, x, yp, zf + 0.25, K.metal(0x4b5058, 0.4), { rx: Math.PI / 2, seg: 24 }); helice(P, K, { x, y: yp, z: zf + 0.18, r: 1.0, n: 18, vel: 40, mat: K.metal(0x8d939a, 0.35), corda: 0.2 });   /* fan (gira com os motores ligados) */ P.cil(0.32, 0.12, 0.45, x, yp, zf + 0.05, K.metal(0xe5e7ea, 0.3), { rx: -Math.PI / 2, seg: 14 }); P.caixa(0.3, 1.0, 3.6, x, yp + 1.05, zf + 3.1, cas); });   /* turbofan de alto bypass (fan, cone, pilone) */
    asa(P, T, cas, { x0: 0.6, semi: 5.6, y: 4.1, zLE: 13.0, cr: 3.9, ct: 1.4, sweep: 3.8, die: 0.1, tr: 0.32, tinta: true });
    deriva(P, T, cas, { x: 0, y0: 4.0, h: 7.75, zLE: 10.02, cr: 6.45, ct: 1.9, sweep: 6.88, t: 0.38, tinta: true });
    [-0.25, 0.25].forEach((x) => roda(P, K, x, -14.5, 0.38, 0.25)); perna(P, K, 0, -14.5, 0.38, 1.6, 0.09);
    [-3.8, 3.8].forEach((x) => { [-0.45, 0.45].forEach((dx) => roda(P, K, x + dx, 1.2, 0.58, 0.36)); perna(P, K, x, 1.2, 0.58, 2.1, 0.12); });
  }
  /* ═════════════════════════ JATINHOS ═════════════════════════ */
  function jatoCauda(P, c, o) {
    const { K, T } = c, cas = K.pintado(o.cor || 0xf4f4f5), esc2 = K.brilho(0x1b2230), met = K.metal(0xc4c8cd, 0.4), r = o.r, yc = o.yc, L = o.L;
    fus(P, cas, [[0.01, -L / 2], [r * 0.5, -L / 2 + r * 0.8], [r * 0.9, -L / 2 + r * 2.0], [r, -L / 2 + r * 3.4], [r, L * 0.12], [r * 0.75, L * 0.3], [r * 0.35, L * 0.45], [r * 0.12, L / 2 - 0.1]], yc, { tinta: true });
    janelas(P, esc2, { n: o.nj || 5, z0: -L / 2 + r * 4.2, z1: L * 0.05, yc, r, dy: r * 0.15, w: o.oval ? 0.42 : 0.3, h: o.oval ? 0.34 : 0.3 }); parabrisa(P, esc2, r * 0.98, yc, -L / 2 + r * 3.0, 0.9);
    { const e = r * 0.12, q = e / o.semi; asa(P, T, met, { x0: r * 0.9 - e, semi: o.semi + e, y: yc - r * 0.55 - e * Math.tan(0.05), zLE: o.zA - o.sw * q, cr: o.cr + (o.cr - o.ct) * q, ct: o.ct, sweep: o.sw * (1 + q), die: 0.05, tr: 0.35, tt: 0.1 }); }
    if (o.tanque) [-1, 1].forEach((s) => pod(P, cas, [[0.01, -1.4], [0.3, -0.7], [0.3, 0.6], [0.05, 1.4]], s * (r * 0.9 + o.semi), yc - r * 0.55 + o.semi * Math.tan(0.05), o.zA + o.sw + o.ct * 0.4, { tinta: true }));
    if (o.winglet) [-1, 1].forEach((s) => deriva(P, T, cas, { x: s * (r * 0.9 + o.semi) - 0.04, y0: yc - r * 0.55 + o.semi * Math.tan(0.05), h: o.winglet, zLE: o.zA + o.sw + 0.1, cr: o.ct * 0.9, ct: o.ct * 0.4, sweep: o.winglet * 0.6, t: 0.08, tinta: true }));
    /* [378ª] nacele com a boca e a saída abertas: a frente era tapada e o disco do ventilador ficava escondido dentro dela */ const mot = (x, y, z) => { pod(P, met, [[o.rm * 0.8, -o.lm * 0.43], [o.rm * 0.84, -o.lm * 0.5], [o.rm * 0.94, -o.lm * 0.49], [o.rm, -o.lm * 0.3], [o.rm * 0.9, o.lm * 0.4], [o.rm * 0.62, o.lm * 0.5], [o.rm * 0.56, o.lm * 0.46]], x, y, z); P.cil(o.rm * 0.86, o.rm * 0.86, 0.03, x, y, z - o.lm * 0.44, esc2, { rx: Math.PI / 2, seg: 16 }); P.cil(o.rm * 0.2, 0.01, o.lm * 0.06, x, y, z - o.lm * 0.465, met, { rx: -Math.PI / 2, seg: 10 }); P.cil(o.rm * 0.6, o.rm * 0.6, 0.03, x, y, z + o.lm * 0.465, esc2, { rx: Math.PI / 2, seg: 14 }); };
    if (o.sobreAsa) [-1, 1].forEach((s) => { const x = s * (r * 0.9 + o.semi * 0.38), yw = yc - r * 0.55 + o.semi * 0.38 * Math.tan(0.05); mot(x, yw + 0.75, o.zA + o.sw * 0.38 + o.cr * 0.75); P.caixa(0.15, 0.6, 1.0, x, yw + 0.35, o.zA + o.sw * 0.38 + o.cr * 0.6, met); });   /* OTWEM: pilone sobre a asa */
    else [-1, 1].forEach((s) => { mot(s * (r + o.rm + 0.12), yc + r * 0.25, o.zM); { const xi = r * 0.45, xf = r + o.rm * 0.35; P.caixa(xf - xi, 0.18, 1.0, s * (xi + xf) / 2, yc + r * 0.2, o.zM, met); } });   /* o pilone alcança a fuselagem, que ali já é mais fina */
    { const db = r * 0.5; deriva(P, T, cas, { x: 0, y0: yc + r * 0.6 - db, h: o.hf + db, zLE: o.zF - db * 0.85, cr: o.cf + db * 0.45, ct: o.cf * 0.55, sweep: (o.hf + db) * 0.85, t: 0.22, tinta: true }); }   /* [378ª] a deriva desce até a fuselagem, que afina para trás (a parte de trás dela ficava no ar) */
    if (o.tCauda) asa(P, T, cas, { x0: 0.08, semi: o.sh, y: yc + r * 0.6 + o.hf, zLE: o.zF + o.hf * 0.85 - 0.05, cr: o.cf * 0.55, ct: o.cf * 0.3, sweep: o.sh * 0.5, tr: 0.15, tinta: true });
    else asa(P, T, cas, { x0: r * 0.35, semi: o.sh, y: yc + r * 0.1, zLE: o.zF + 0.3, cr: o.cf * 0.6, ct: o.cf * 0.3, sweep: o.sh * 0.55, tr: 0.15, die: 0.05, tinta: true });
    roda(P, K, 0, -L / 2 + r * 2.8, o.rr * 0.75, 0.16); perna(P, K, 0, -L / 2 + r * 2.8, o.rr * 0.75, yc - r * 0.6, 0.05);
    [-1, 1].forEach((s) => { roda(P, K, s * (r * 0.9 + 0.7), o.zA + o.cr * 0.65, o.rr, 0.2); perna(P, K, s * (r * 0.9 + 0.7), o.zA + o.cr * 0.65, o.rr, yc - r * 0.55, 0.06); });
  }
  /* ═════════════════════════ DIRIGÍVEIS ═════════════════════════ */
  function montgolfier(P, c) {
    const { K } = c, pano = K.plastico(0x1e3a8a, 0.8), ouro = K.plastico(0xd4a017, 0.6), mad = K.madeira(0x8a5a33);
    P.torno([[2.7, 2.2], [3.6, 3.4], [5.4, 6.0], [7.1, 9.5], [7.5, 13.0], [7.0, 17.0], [5.3, 20.5], [2.6, 22.6], [0.01, 23.0]], 0, 0, 0, pano, { seg: 32, tinta: true });
    [5.0, 11.0, 15.5].forEach((y) => { const r = y < 9 ? 5.0 : y < 14 ? 7.55 : 6.75; P.toro(r, 0.09, 0, y, 0, ouro, { rx: Math.PI / 2, seg: 40, segT: 6 }); });
    P.toro(2.85, 0.12, 0, 1.8, 0, mad, { rx: Math.PI / 2, seg: 32 }); P.cil(2.9, 2.9, 0.95, 0, 1.3, 0, K.madeira(0x7a4f2a), { aberto: true, seg: 32 }); P.toro(2.9, 0.08, 0, 0.83, 0, mad, { rx: Math.PI / 2, seg: 32 });   /* galeria em volta da boca */
    P.cil(0.45, 0.35, 0.3, 0, 1.5, 0, K.metal(0x3b3b3b), { seg: 12 }); P.esfera(0.32, 0, 1.75, 0, K.emissor(0xff7a1a, 1.6), { sy: 1.4 });   /* braseiro (palha e lã queimando) */
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; cabo(P, K, [Math.cos(a) * 2.8, 0.85, Math.sin(a) * 2.8], [Math.cos(a) * 7.4, 0, Math.sin(a) * 7.4], 0.015); }   /* amarras */
  }
  /* [363ª G] estado de destruição do dirigível (lido do objeto no build): 'furado' (rasgo + vazamento; desce), 'fogo' (chamas no runtime),
     'queimado' (o tecido/hidrogênio queimou: sobra o esqueleto escurecido, sem envelope e sem os cabos que o prendiam) */
  const ST363 = { est: '' };
  function envelope(P, mat, perfil, yc, opc) {
    if (ST363.est === 'queimado') return null;
    const r = fus(P, mat, perfil, yc, Object.assign({ seg: 32, tinta: true }, opc || {}));
    if (ST363.est === 'furado') { const R = raioDe(perfil), zf = perfil[perfil.length - 1][1] * 0.25, rr = R(zf); P.esfera(Math.max(0.3, rr * 0.18), rr * 0.97, yc + rr * 0.12, zf, K363(P).rasgo, { sx: 0.25, sy: 0.6, seg: 14, segV: 8 }); }   /* rasgo escuro no costado */
    return r;
  }
  const K363 = (P) => P._k363 || (P._k363 = { rasgo: new P.T.MeshStandardMaterial({ color: 0x1a1410, roughness: 1 }) });
  /** [363ª G] raio do envelope numa posição z (interpolação do perfil) — usado para os cabos tocarem o tecido de verdade */
  function raioDe(perfil) { return (z) => { if (z <= perfil[0][1]) return perfil[0][0]; for (let i = 1; i < perfil.length; i++) if (z <= perfil[i][1]) { const [r0, z0] = perfil[i - 1], [r1, z1] = perfil[i]; return r0 + (r1 - r0) * (z - z0) / (z1 - z0); } return perfil[perfil.length - 1][0]; }; }
  /** [363ª G] cabo da quilha até um ponto do TECIDO: direção (dx, dy) a partir do eixo do envelope; termina 3 cm dentro dele (nada solto) */
  function caboEnv(P, K, de, R, yc, z, dx, dy, r) { if (ST363.est === 'queimado') return; const n = Math.hypot(dx, dy) || 1, rz = Math.max(0.05, R(z) - 0.03); cabo(P, K, de, [dx / n * rz, yc + dy / n * rz, z], r); }
  function giffard(P, c) {
    const { K, T } = c, pano = K.plastico(0xd9ccaa, 0.85), mad = K.madeira(0x8a5a33), yc = 13.9, perfil = [[0.01, -22], [2.5, -17], [4.8, -10], [6.0, 0], [4.8, 10], [2.5, 17], [0.01, 22]], R = raioDe(perfil);
    envelope(P, pano, perfil, yc);
    P.tubo([[0, 6.6, -10], [0, 6.6, 10]], 0.08, mad);   /* vara (quilha) de 20 m */
    /* [363ª G] os cabos usavam uma parábola no lugar do perfil real: nas pontas ficavam soltos no ar ou entravam no tecido — agora terminam nele */
    for (let i = 0; i <= 8; i++) { const z = -16 + i * 4; [-1, 1].forEach((k) => caboEnv(P, K, [0, 6.6, Math.max(-10, Math.min(10, z * 0.6))], R, yc, z, k * 0.6, -0.8, 0.025)); }
    P.caixa(1.2, 0.9, 4.0, 0, 0.45, 0, mad); [-0.5, 0.5].forEach((x) => cabo(P, K, [x, 0.9, -1.8], [0, 6.6, -4], 0.02)); [-0.5, 0.5].forEach((x) => cabo(P, K, [x, 0.9, 1.8], [0, 6.6, 4], 0.02));   /* barquinha */
    P.cil(0.35, 0.35, 1.2, 0, 1.5, 0.3, K.metal(0x2f3236), { seg: 12 }); P.cil(0.1, 0.1, 1.3, 0, 0.75, 1.0, K.metal(0x2f3236), { seg: 8 });   /* caldeira e chaminé VIRADA PARA BAIXO (longe do hidrogênio) */
    P.tubo([[0, 1.9, 0.6], [0, 6.6, 9.5], [0, 6.6, 10.0]], 0.03, K.metal(0x55595e));   /* [363ª G] transmissão chega ao cubo da hélice */
    helice(P, K, { x: 0, y: 6.6, z: 10.2, r: 1.7, n: 3, vel: 10 });
    /* [363ª G] leme (vela) articulado num mastro preso ao tecido, atrás do disco da hélice; gira com A/D ao pilotar */
    const zl = 10.8, yl = yc - R(zl); P.cil(0.04, 0.04, yl - 6.6 + 0.1, 0, (yl + 6.6) / 2, zl, mad, { seg: 8 }); P.tubo([[0, 6.6, 10.0], [0, 6.6, zl]], 0.03, mad);
    P.sub(0, 6.7, zl, { parte: 'leme363' }, (Q) => Q.add(prisma8(T, [[-0.02, 0, 0], [-0.02, yl - 6.7, 0], [-0.02, yl - 6.7 + 0.4, 2.4], [-0.02, 0, 2.4], [0.02, 0, 0], [0.02, yl - 6.7, 0], [0.02, yl - 6.7 + 0.4, 2.4], [0.02, 0, 2.4]]), pano, 0, 0, 0, {}));
  }
  /* [363ª G] "Sobre o objeto 'Dirigível', não deve ter partes voando, nem as cordas, nem a caixa de madeira. A hélice atrás deve ser funcional
     e girar de verdade, deve haver um mecanismo funcional para mover a hélice para gerar fluxo de vento e fazer o veículo virar para os lados
     no modelo 'Santos-Dumont'." — CAUSAS: os cabos iam até pontos calculados com o raio do MEIO do envelope (nas pontas ficavam até 10 cm fora
     do tecido); o cesto de vime (75 cm) era mais estreito que a quilha (90 cm) e ficava 5 cm abaixo dela, sem tocar em nada; o motor flutuava
     entre os tubos; a hélice não tinha eixo até o motor; o leme ficava no plano da hélice (as pás o atravessariam) e solto atrás da quilha; e o
     "guide-rope" pendia no ar. Agora: quilha em treliça (tubos + quadros triangulares), cesto e motor apoiados nela, árvore de transmissão com
     mancais até a hélice de popa, e LEME de direção articulado sob a cauda do envelope, ATRÁS do disco da hélice: o vento da hélice passa
     por ele — virando o leme (A/D ao pilotar), o fluxo desvia e a aeronave gira. Cabos de comando do cesto até o chifre do leme. */
  function sd6(P, c) {
    const { K, T } = c, pano = K.plastico(0xe6dcc4, 0.82), bam = K.madeira(0xc9a55b), yc = 9.9, perfil = [[0.01, -16.5], [1.8, -14.2], [2.8, -10.0], [3.0, -4.0], [2.8, 4.0], [1.9, 11.0], [0.01, 16.5]], R = raioDe(perfil);
    envelope(P, pano, perfil, yc);
    const qy = 5.1, xq = (z) => 0.45 * (Math.abs(z) <= 3 ? 1 : 1 - 0.6 * (Math.abs(z) - 3) / 6.5);
    [[-1, 0], [1, 0], [0, 0.9]].forEach(([k, dy]) => P.tubo([-9.5, -3, 3, 9.5].map((z) => [k * xq(z), qy + dy, z]), 0.035, bam));   /* quilha triangular (pinho e bambu) */
    for (let z = -9; z <= 9.01; z += 1.5) { const x = xq(z); P.tubo([[-x, qy, z], [0, qy + 0.9, z], [x, qy, z]], 0.018, bam); P.tubo([[-x, qy, z], [x, qy, z]], 0.018, bam); }   /* quadros da treliça */
    for (let i = 0; i < 10; i++) { const z = -8.5 + i * 1.9; [-1, 1].forEach((k) => caboEnv(P, K, [0, qy + 0.9, z], R, yc, z * 1.05, k * 1.6, -2.5, 0.014)); }   /* cabos de suspensão: terminam NO tecido */
    P.caixa(0.9, 1.0, 0.9, 0, qy - 0.5, -3.2, K.madeira(0xb08a50));   /* cesto de vime do piloto: a borda de cima abraça os dois tubos de baixo */
    P.caixa(0.96, 0.03, 0.9, 0, qy, 1.0, bam); P.caixa(0.5, 0.45, 0.8, 0, qy + 0.24, 1.0, K.metal(0x2f3236, 0.45));   /* berço e motor Buchet 4 cilindros */
    P.cilDeitado(0.025, 9.6 - 1.4, 'z', 0, qy + 0.3, 1.4 + (9.6 - 1.4) / 2, K.metal(0x8a8f96, 0.4), { seg: 8 });   /* árvore de transmissão */
    [3, 6, 9].forEach((z) => P.caixa(0.05, 0.3, 0.05, 0, qy + 0.15, z, K.metal(0x55595e, 0.4)));   /* mancais (apoiados na travessa de baixo) */
    helice(P, K, { x: 0, y: qy + 0.3, z: 9.65, r: 2.0, n: 2, vel: 14, mat: K.plastico(0xe6dcc4, 0.8), corda: 0.3 });
    /* leme: articulado em z = 11 sob o envelope (atrás do disco da hélice, que termina 0,6 m abaixo do tecido) */
    const zl = 11.0, yl = yc - R(zl);
    P.cil(0.03, 0.03, 1.85, 0, yl - 0.9, zl, K.metal(0x55595e, 0.4), { seg: 8 });   /* eixo do leme (preso no tecido) */
    P.sub(0, yl, zl, { parte: 'leme363' }, (Q) => { Q.add(prisma8(T, [[-0.02, -1.8, 0], [-0.02, 0, 0], [-0.02, 0, 1.6], [-0.02, -1.4, 1.6], [0.02, -1.8, 0], [0.02, 0, 0], [0.02, 0, 1.6], [0.02, -1.4, 1.6]]), pano, 0, 0, 0, {}); Q.caixa(0.6, 0.04, 0.04, 0, -0.05, 0.03, K.metal(0x55595e, 0.4)); });
    /* cabos de comando: cesto → quilha → sobem antes da hélice → correm rente ao tecido → pontas do chifre do leme */
    [-1, 1].forEach((k) => { const yE = yc - R(9.0) - 0.02; P.tubo([[k * 0.3, qy, -2.75], [k * 0.05, qy + 0.88, -2.0], [k * 0.05, qy + 0.88, 8.8], [k * 0.05, yE, 9.0], [k * 0.29, yl - 0.05, zl + 0.03]], 0.006, K.metal(0x55595e, 0.4), { cabo: 1, seg: 4 }); });
  }
  function zeppelin(P, c) {
    const { K, T } = c, cas = K.pintado(0xc4c8cd), anel = K.pintado(0xaeb3b9), esc2 = K.brilho(0x1b2230), yc = 24.0;
    const perfil = [[0.01, -122.5], [6, -117], [12, -105], [17.5, -85], [20.6, -50], [20.6, 20], [18, 60], [12, 95], [5, 115], [0.01, 122.5]];
    envelope(P, cas, perfil, yc);
    const raio = (z) => { for (let i = 1; i < perfil.length; i++) if (z <= perfil[i][1]) { const [r0, z0] = perfil[i - 1], [r1, z1] = perfil[i]; return r0 + (r1 - r0) * (z - z0) / (z1 - z0); } return 0; };
    for (let z = -105; z <= 105; z += 15) P.toro(raio(z) + 0.02, 0.18, 0, yc, z, anel, { seg: 36, segT: 5 });   /* anéis principais da estrutura de duralumínio */
    const zf = 92, rf = raio(zf + 10);
    deriva(P, T, cas, { x: 0, y0: yc + rf - 1.5, h: 10.5, zLE: zf, cr: 28, ct: 12, sweep: 14, t: 0.6, tinta: true }); deriva(P, T, cas, { x: 0, y0: yc - rf + 1.5, h: -10.0, zLE: zf, cr: 28, ct: 12, sweep: 14, t: 0.6, tinta: true });
    asa(P, T, cas, { x0: rf - 1.5, semi: 10.5, y: yc, zLE: zf, cr: 28, ct: 12, sweep: 14, tr: 0.6, tinta: true });
    { const yb = yc - raio(-78) + 0.25, hC = 2.4; cabine365(P, K, { z0: -85, z1: -71, y0: yb - hC, w: 2.8, h: hC, cor: 0xd6d9dd, nAss: 0 });   /* [365ª] cabine de comando OCA, presa ao casco (antes era um bloco 3 m abaixo do casco, solto) */
      P.caixa(2.4, 0.3, 12, 0, yb - 0.05, -78, anel, { semArred: true });   /* carenagem de ligação cabine ↔ casco */
      P.cil(0.12, 0.12, yb - hC - 0.5, 0, (yb - hC + 0.5) / 2, -74, anel, { seg: 10 }); roda(P, K, 0, -74, 0.5, 0.35); }   /* escora do amortecedor até a roda de pouso */
    /* [363ª G] "algumas estão com a hélice entrando no balão": as gôndolas ficavam a 1,1 m do casco e as hélices têm 3 m de raio (entravam
       ~2 m no envelope). Agora o centro da hélice fica a raio do casco + 3,6 m (0,6 m de folga) e um braço tubular liga cada gôndola ao casco. */
    [[-17.5, -8], [17.5, -8], [-19.5, 28], [19.5, 28]].forEach(([x0, z]) => { const rz = raio(z), dx = x0, dy = -rz * 0.62, n = Math.hypot(dx, dy), D = Math.max(n, Math.max(rz, raio(z + 3.6)) + 3.6), x = dx / n * D, yy = yc + dy / n * D;
      pod(P, cas, [[0.01, -3.2], [1.1, -2.0], [1.2, 1.0], [0.4, 3.2]], x, yy, z, { tinta: true }); P.tubo([[x - dx / n * 1.0, yy - dy / n * 1.0, z], [dx / n * (rz - 0.2), yc + dy / n * (rz - 0.2), z]], 0.12, anel); helice(P, K, { x, y: yy, z: z + 3.6, r: 3.0, n: 4, vel: 18, mat: K.madeira(0x7a4f2a) }); });   /* 4 gôndolas de motor diesel */
  }
  function blimp(P, c) {
    const { K, T } = c, cas = K.pintado(0xd9dde1), esc2 = K.brilho(0x1b2230), yc = 10.5;
    envelope(P, cas, [[0.01, -29], [3.6, -26.5], [6.2, -21], [7.5, -12], [7.6, -4], [7.1, 6], [5.4, 16], [2.8, 24], [0.01, 29]], yc);
    const zf = 19; [1, -1].forEach((s) => deriva(P, T, cas, { x: 0, y0: yc + s * 3.5, h: s * 5.2, zLE: zf, cr: 7.5, ct: 4, sweep: 3.0, t: 0.25, tinta: true })); asa(P, T, cas, { x0: 3.5, semi: 4.3, y: yc, zLE: zf, cr: 7.5, ct: 4, sweep: 3.0, tr: 0.25, tinta: true });
    cabine365(P, K, { z0: -9, z1: -2, y0: 1.1, w: 2.4, h: 2.2, cor: 0xf1f2f4, nAss: 4 }); P.caixa(2.0, 0.6, 6.4, 0, 3.4, -5.5, K.pintado(0xf1f2f4), { semArred: true });   /* [365ª] gôndola oca com assentos + berço preso ao envelope */
    P.cil(0.08, 0.08, 0.7, 0, 0.75, -4.5, K.metal(0x9aa0a6, 0.4), { seg: 8 }); roda(P, K, 0, -4.5, 0.45, 0.3);   /* escora + roda */
    /* [363ª G] as hélices (raio 1 m, centro a 2,6 m) entravam 0,3 m no envelope e os motores não tinham nada que os prendesse: agora ficam
       mais baixos (topo do disco 0,35 m abaixo do tecido) em braços tubulares que saem da gôndola */
    [-1, 1].forEach((s) => { const yp = 2.0; pod(P, K.metal(0xaab0b6, 0.4), [[0.01, -0.9], [0.45, -0.4], [0.45, 0.6], [0.2, 0.9]], s * 2.4, yp, -2.5); P.tubo([[s * 1.15, yp, -2.6], [s * 2.0, yp, -2.6]], 0.08, K.metal(0x9aa0a6, 0.4)); P.tubo([[s * 1.15, yp + 0.5, -3.4], [s * 2.1, yp + 0.25, -2.6]], 0.05, K.metal(0x9aa0a6, 0.4)); helice(P, K, { x: s * 2.4, y: yp, z: -1.4, r: 1.0, n: 3, vel: 30, mat: K.pintado(0x22262b) }); });
  }
  function zeppelinNT(P, c) {
    const { K, T } = c, cas = K.pintado(0xf0f1f3), esc2 = K.brilho(0x1b2230), yc = 9.6;
    envelope(P, cas, [[0.01, -37.5], [3.8, -34.5], [6.4, -28], [7.1, -18], [7.1, 0], [6.3, 14], [4.3, 26], [1.6, 34.5], [0.01, 37.5]], yc);
    const zf = 27; [0, 2.094, -2.094].forEach((a) => P.sub(0, yc, 0, { rz: -a }, (Q) => deriva(Q, T, cas, { x: 0, y0: 3.0, h: 5.0, zLE: zf, cr: 7, ct: 3.6, sweep: 2.5, t: 0.25, tinta: true })));   /* 3 empenas em Y invertido */
    cabine365(P, K, { z0: -22, z1: -12, y0: 0.6, w: 2.3, h: 2.1, cor: 0xfafafa, nAss: 8 }); P.caixa(2.0, 0.5, 9.4, 0, 2.85, -17, K.pintado(0xfafafa), { semArred: true }); [-0.7, 0.7].forEach((x) => { P.cil(0.06, 0.06, 0.35, x, 0.6, -14.5, K.metal(0x9aa0a6, 0.4), { seg: 8 }); roda(P, K, x, -14.5, 0.38, 0.22); });   /* [365ª] gôndola oca (8 assentos) */
    /* [365ª] "as hélices devem girar sem bater nas estruturas": a hélice ficava no plano do braço (as pás cortavam o pilone) e fora do eixo do
       anel inclinado. Agora o braço termina na NACELE do motor; a hélice é propulsora, 1,3 m atrás dela, no MESMO conjunto vetorável do anel
       (gira junto quando a hélice é vetorada) — o disco fica livre do braço, da nacele e do casco (folga ≥ 0,8 m). */
    [-1, 1].forEach((s) => { P.tubo([[s * 6.6, yc - 1.5, -2], [s * 9.0, yc - 1.8, -2]], 0.12, K.metal(0x9aa0a6)); P.sub(s * 9.0, yc - 1.8, -2, { rx: -0.3, parte: 'hélice vetorável' }, (Q) => { pod(Q, K.pintado(0xe5e7ea), [[0.01, -0.9], [0.32, -0.6], [0.34, 0.5], [0.12, 0.95]], 0, 0, 0, {}); Q.toro(1.32, 0.08, 0, 0, 1.3, K.pintado(0xbfc3c8), { seg: 24 }); [0, 1, 2, 3].forEach((i) => { const a = i * Math.PI / 2 + Math.PI / 4; Q.tubo([[Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.6], [Math.cos(a) * 1.28, Math.sin(a) * 1.28, 1.05]], 0.025, K.metal(0x9aa0a6, 0.4)); }); helice(Q, K, { x: 0, y: 0, z: 1.3, r: 1.2, n: 4, vel: 26, mat: K.pintado(0x2b2f35) }); }); });   /* motores laterais vetoráveis */
    helice(P, K, { x: 0, y: yc, z: 37.6, r: 1.4, n: 4, vel: 26, mat: K.pintado(0x2b2f35) });   /* hélice de popa */
  }
  /* ═════════════════════════ HELICÓPTEROS ═════════════════════════ */
  function cornu(P, c) {
    const { K } = c, aco = K.metal(0x6a6e73, 0.4), pano = K.plastico(0xe8dcc0, 0.85);
    [[-0.8, 0], [0.8, 0]].forEach(([x]) => P.tubo([[x * 0.2, 0.6, -3.0], [x, 0.7, 0], [x * 0.2, 0.6, 3.0]], 0.04, aco));
    [-3.0, 3.0].forEach((z) => { P.tubo([[0, 0.6, z], [0, 2.5, z]], 0.05, aco); });
    P.caixa(0.7, 0.55, 0.9, 0, 0.95, 0, K.metal(0x33373c, 0.45)); P.caixa(0.45, 0.08, 0.45, 0, 0.6, -0.9, K.madeira(0x8a5a33)); P.caixa(0.1, 0.16, 0.5, 0, 0.62, -0.55, aco); P.caixa(1.5, 0.05, 0.06, 0, 0.665, -0.2, aco);   /* Antoinette 24 cv e banco — [378ª] com a longarina que os liga ao quadro */
    P.tubo([[0, 1.2, 0], [0, 2.5, -3.0]], 0.012, K.borracha(0x222222)); P.tubo([[0, 1.2, 0], [0, 2.5, 3.0]], 0.012, K.borracha(0x222222));   /* correias */
    [[-3.0, 14], [3.0, -14]].forEach(([z, v]) => { P.sub(0, 2.55, z, { gira: { eixo: 'y', vel: v }, parte: 'rotor' }, (Q) => { Q.toro(3.0, 0.03, 0, 0, 0, aco, { rx: Math.PI / 2, seg: 36, segT: 5 }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; Q.tubo([[0, 0, 0], [Math.cos(a) * 3, 0, Math.sin(a) * 3]], 0.008, aco); } [0, Math.PI].forEach((a) => Q.caixa(1.0, 0.02, 0.6, Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4, pano, { ry: -a, rx: 0.15, semArred: true })); }); P.caixa(1.0, 0.02, 0.6, 0, 1.6, z * 1.05, pano, { rx: 0.5, semArred: true }); });   /* rotores de bicicleta com 2 pás + aletas de controle */
    [[-0.5, -2.5], [0.5, -2.5], [-0.5, 2.5], [0.5, 2.5]].forEach(([x, z]) => roda(P, K, x, z, 0.3, 0.06));
  }
  function vs300(P, c) {
    const { K } = c, aco = K.metal(0xb4b8bc, 0.4), z0 = -0.45;
    [[-0.35, 0.3], [0.35, 0.3], [-0.35, 1.25], [0.35, 1.25]].forEach(([x, y]) => P.tubo([[x, y, -1.8], [x, y, 0.8], [x * 0.2, 1.0 + (y - 0.8) * 0.15, 4.2]], 0.02, aco));
    /* [378ª] cavernas: os quatro tubos da fuselagem não se ligavam entre si, nem ao motor, às rodas e ao rotor de cauda */
    const cv = (z) => { const u = Math.max(0, (z - 0.8) / 3.4), x = 0.35 * (1 - 0.8 * u), a = 0.3 + (0.925 - 0.3) * u, b = 1.25 + (1.0675 - 1.25) * u; return [x, a, b]; };
    [-1.8, -0.5, 0.1, 1.15, 2.3, 3.3].forEach((z) => { const [x, a, b] = cv(z); P.caixa(2 * x, 0.025, 0.025, 0, a, z, aco); P.caixa(2 * x, 0.025, 0.025, 0, b, z, aco); [-1, 1].forEach((s) => P.caixa(0.025, b - a, 0.025, s * x, (a + b) / 2, z, aco)); }); [-0.45, 0.05].forEach((z) => P.caixa(0.72, 0.05, 0.05, 0, 0.9, z, aco));
    P.caixa(0.2, 0.22, 0.1, 0, 1.0, 4.22, aco); P.tubo([[0, 1.1, 4.25], [0, 1.15, 4.25], [0.12, 1.15, 4.25]], 0.02, aco);
    P.caixa(0.5, 0.06, 0.5, 0, 0.75, -1.4, K.madeira(0x5a3a22)); P.caixa(0.6, 0.55, 0.7, 0, 0.9, -0.2, K.metal(0x2d3136, 0.45)); P.caixa(0.74, 0.04, 0.06, 0, 0.3, -1.4, aco); [-0.2, 0.2].forEach((x) => P.caixa(0.04, 0.44, 0.04, x, 0.52, -1.4, aco)); P.caixa(0.5, 0.5, 0.05, 0, 1.02, -1.13, K.madeira(0x5a3a22));   /* assento e motor Lycoming 75 hp — [378ª] assento com pés no quadro e encosto */
    P.cil(0.05, 0.05, 2.0, 0, 2.0, z0, aco, { seg: 8 });
    rotor(P, K, { y: 3.0, z: z0, r: 4.27, n: 3, vel: 22, corda: 0.24 });
    P.cil(0.03, 0.03, 0.4, 0, 1.0, 4.25, aco, { seg: 6 }); rotorCauda(P, K, { x: 0.12, y: 1.15, z: 4.25, r: 0.6, n: 2, vel: 70 });
    [[-1.0, -1.5], [1.0, -1.5], [0, 2.3]].forEach(([x, z]) => { roda(P, K, x, z, 0.2, 0.08); P.tubo([[x, 0.2, z], [x * 0.35, x ? 0.3 : 0.364, z * 0.5]], 0.02, aco); });
  }
  function bell47(P, c) {
    const { K } = c, vid = K.vidro ? K.vidro(0xcfe3ee) : K.brilho(0x9fb7c6), ver = K.pintado(0x2e5e3a), aco = K.metal(0xaab0b6, 0.4), zr = -0.9;
    P.esfera(1.0, 0, 1.3, -2.45, vid, { seg: 22, segV: 14, sy: 1.05, sz: 1.05 });   /* a bolha de acrílico */
    P.caixa(1.5, 0.5, 1.6, 0, 0.62, -2.2, ver, { tinta: true }); P.caixa(0.8, 0.75, 1.2, 0, 1.15, -0.8, K.metal(0x3b3f45, 0.45));   /* piso, tanque e motor Franklin */
    P.cil(0.06, 0.06, 1.5, 0, 2.05, zr, aco, { seg: 8 }); rotor(P, K, { y: 2.83, z: zr, r: 5.66, n: 2, vel: 20, corda: 0.27, barra: true });
    [[-0.35, 1.0], [0.35, 1.0], [0, 1.6]].forEach(([x, y]) => P.tubo([[x, y, -0.4], [x * 0.15, 1.45 + (y - 1.2) * 0.2, 5.55]], 0.03, ver));   /* cone de cauda treliçado */
    for (let i = 0; i < 7; i++) { const z = 0 + i * 0.8, k = 1 - i / 7; P.tubo([[-0.35 * k, 1.0 + 0.45 * (1 - k), z], [0, 1.6 - 0.15 * (1 - k), z + 0.4], [0.35 * k, 1.0 + 0.45 * (1 - k), z]], 0.012, ver); }
    P.tubo([[0, 1.45, 5.45], [0, 1.45, 5.75], [0.13, 1.45, 5.75]], 0.045, aco);   /* [378ª] caixa do rotor de cauda (ele pairava ao lado do cone) */
    rotorCauda(P, K, { x: 0.18, y: 1.45, z: 5.75, r: 0.85, n: 2, vel: 70 });
    [-1.15, 1.15].forEach((x) => { P.tubo([[x, 0.12, -3.0], [x, 0.05, -2.6], [x, 0.05, 1.0]], 0.045, aco, { curvo: true }); [-2.0, 0.4].forEach((z) => P.tubo([[x, 0.08, z], [x * 0.45, 0.6, z]], 0.035, aco)); });
  }
  function huey(P, c) {
    const { K } = c, cas = K.pintado(0x5a6235), esc2 = K.brilho(0x1b2230), aco = K.metal(0x9aa0a6, 0.4), zr = -1.3;
    P.caixa(2.6, 2.2, 5.6, 0, 1.45, -2.2, cas, { r: 0.45, tinta: true }); P.esfera(1.25, 0, 1.4, -5.0, cas, { sy: 0.9, sz: 1.2, tinta: true }); P.esfera(1.27, 0, 1.6, -5.0, esc2, { thetaL: 1.0, rx: -1.2, sz: 1.15, verso: true });
    fus(P, cas, [[0.75, 0.6], [0.6, 2.5], [0.35, 6.0], [0.25, 7.6]], 1.95, { tinta: true });
    deriva(P, T0(c), cas, { x: 0, y0: 1.9, h: 1.6, zLE: 6.9, cr: 1.3, ct: 0.8, sweep: 0.9, t: 0.15, tinta: true });
    asa(P, T0(c), cas, { x0: 0.25, semi: 1.2, y: 1.95, zLE: 4.6, cr: 0.55, ct: 0.45, tr: 0.08, tinta: true });
    P.caixa(1.1, 0.75, 2.6, 0, 2.85, -0.6, cas, { r: 0.2, tinta: true }); P.cil(0.08, 0.08, 1.0, 0, 3.7, zr, aco, { seg: 8 });   /* turboeixo e mastro */
    rotor(P, K, { y: 4.3, z: zr, r: 7.3, n: 2, vel: 19, corda: 0.53 });
    P.cilDeitado(0.06, 0.34, 'x', 0.17, 3.0, 7.9, aco, { seg: 10 }); rotorCauda(P, K, { x: 0.35, y: 3.0, z: 7.9, r: 1.3, n: 2, vel: 60, corda: 0.2 });   /* [378ª] eixo do rotor de cauda até a deriva */
    [-1.3, 1.3].forEach((x) => { P.tubo([[x, 0.15, -4.4], [x, 0.06, -4.0], [x, 0.06, 1.6]], 0.06, aco, { curvo: true }); [-3.0, 0.5].forEach((z) => P.tubo([[x, 0.08, z], [x * 0.6, 0.45, z]], 0.05, aco)); });
  }
  const T0 = (c) => c.T;
  function chinook(P, c) {
    const { K, T } = c, cas = K.pintado(0x4f5634), esc2 = K.brilho(0x1b2230), aco = K.metal(0x9aa0a6, 0.4);
    P.caixa(3.8, 3.3, 15.0, 0, 2.15, 0, cas, { r: 0.55, tinta: true }); P.esfera(1.75, 0, 2.3, -7.4, cas, { sy: 0.95, sz: 0.8, tinta: true }); P.esfera(1.775, 0, 2.3, -7.4, esc2, { sy: 0.95, sz: 0.8, phi0: Math.PI * 1.5 - 1.15, phiL: 2.3, theta0: 0.62, thetaL: 0.74, seg: 18, segV: 6, verso: true });   /* [378ª] o para-brisa acompanha o nariz (pairava 11 cm à frente dele) */
    [-1, 1].forEach((s) => P.caixa(0.7, 1.0, 9.5, s * 2.2, 1.0, 0.4, cas, { r: 0.3, tinta: true }));   /* carenagens laterais (combustível) */
    P.caixa(1.6, 1.4, 2.4, 0, 4.4, -5.9, cas, { r: 0.3, tinta: true }); P.add(prisma8(T, [[-0.9, 3.7, 3.5], [0.9, 3.7, 3.5], [0.9, 3.7, 7.6], [-0.9, 3.7, 7.6], [-0.6, 5.6, 5.0], [0.6, 5.6, 5.0], [0.6, 5.6, 6.8], [-0.6, 5.6, 6.8]]), cas, 0, 0, 0, { tinta: true });   /* torres dos rotores (a de trás é mais alta) */
    rotor(P, K, { y: 5.2, z: -5.9, r: 9.14, n: 3, vel: 16, corda: 0.64 }); rotor(P, K, { y: 5.75, z: 5.9, r: 9.14, n: 3, vel: -16, corda: 0.64 });
    [-1.5, 1.5].forEach((x) => { [-4.5, 4.2].forEach((z) => { [-0.2, 0.2].forEach((dz) => roda(P, K, x * 1.15, z + dz, 0.45, 0.25)); perna(P, K, x * 1.15, z, 0.45, 1.0, 0.1); }); });
  }
  function fenestron(P, c) {
    const { K, T } = c, cas = K.pintado(0xc8102e), esc2 = K.brilho(0x1b2230), aco = K.metal(0x9aa0a6, 0.4), zr = -0.9;
    P.esfera(1.0, 0, 1.45, -1.3, cas, { sx: 0.78, sy: 0.85, sz: 2.0, seg: 24, segV: 14, tinta: true }); P.esfera(1.01, 0, 1.6, -2.2, esc2, { sx: 0.79, sy: 0.82, sz: 1.3, thetaL: 1.1, rx: -1.3, verso: true });
    fus(P, cas, [[0.5, 0.4], [0.42, 2.0], [0.28, 4.6], [0.25, 5.0]], 1.75, { tinta: true });
    asa(P, T, cas, { x0: 0.25, semi: 1.15, y: 1.75, zLE: 4.0, cr: 0.5, ct: 0.4, tr: 0.07, tinta: true }); [-1, 1].forEach((s) => deriva(P, T, cas, { x: s * 1.4, y0: 1.45, h: 0.65, zLE: 3.95, cr: 0.55, ct: 0.45, t: 0.05, tinta: true }));
    /* [378ª] "faces invisíveis": a deriva era um bloco maciço e as 10 pás giravam escondidas dentro dele; agora tem o duto de verdade */ { const sh = new T.Shape(), m = 0.725, q = 0.14, fu = new T.Path(); sh.moveTo(-m + q, -m); sh.lineTo(m - q, -m); sh.quadraticCurveTo(m, -m, m, -m + q); sh.lineTo(m, m - q); sh.quadraticCurveTo(m, m, m - q, m); sh.lineTo(-m + q, m); sh.quadraticCurveTo(-m, m, -m, m - q); sh.lineTo(-m, -m + q); sh.quadraticCurveTo(-m, -m, -m + q, -m); fu.absarc(0, 0, 0.5, 0, Math.PI * 2, true); sh.holes.push(fu); P.extrudar(sh, 0.32, 0, 2.15, 5.4, cas, { ry: Math.PI / 2, curva: 14, tinta: true }); P.caixa(0.05, 0.98, 0.07, 0.1, 2.15, 5.4, aco); } P.toro(0.5, 0.07, 0.17, 2.15, 5.4, K.pintado(0x8b0d22), { ry: Math.PI / 2, seg: 28 }); P.toro(0.5, 0.07, -0.17, 2.15, 5.4, K.pintado(0x8b0d22), { ry: Math.PI / 2, seg: 28 });   /* duto do fenestron */
    deriva(P, T, cas, { x: 0, y0: 2.85, h: 0.6, zLE: 5.0, cr: 1.1, ct: 0.6, sweep: 0.5, t: 0.12, tinta: true });
    rotorCauda(P, K, { x: 0, y: 2.15, z: 5.4, r: 0.48, n: 10, vel: 90, corda: 0.25, desigual: true });   /* 10 pás com espaçamento desigual (menos ruído) */
    P.caixa(1.0, 0.55, 2.0, 0, 2.55, -0.4, cas, { r: 0.2, tinta: true }); P.cil(0.07, 0.07, 0.7, 0, 3.05, zr, aco, { seg: 8 });
    rotor(P, K, { y: 3.4, z: zr, r: 5.1, n: 4, vel: 24, corda: 0.3 });
    [-1.0, 1.0].forEach((x) => { P.tubo([[x, 0.12, -3.0], [x, 0.05, -2.7], [x, 0.05, 0.9]], 0.045, aco, { curvo: true }); [-2.0, 0.3].forEach((z) => P.tubo([[x, 0.07, z], [x * 0.55, 0.65, z]], 0.04, aco)); });
  }

  /* ═════════════════════════ fichas (história: problema → decisão → solução) ═════════════════════════ */
  const F = (ano, quem, problema, decisao, solucao, extra) => ({ ano, quem, problema, decisao, solucao, extra: extra || '' });
  const MODELOS = {
    aviao: {
      lilienthal1894: { rot: 'Planador de Lilienthal (1894) — asa de morcego, pilotado com o corpo', w: 6.7, d: 3.6, h: 2.0, b: lilienthal, d2: 'aviao', ficha: F(1894, 'Otto Lilienthal (Alemanha)', 'Ninguém sabia como uma asa se comportava de verdade: as tentativas eram saltos sem dados.', 'Fazer ~2 000 voos planados descendo um morro artificial, medindo e publicando tabelas de sustentação; controle deslocando o próprio corpo (asa-delta).', 'Provou que voar planando era possível e repetível — mas o controle pelo corpo não bastava: morreu numa queda em 1896. Os Wright partiram das tabelas dele.') },
      wright1903: { rot: 'Wright Flyer (1903) — biplano canard, torção das asas, 2 hélices', w: 12.3, d: 6.4, h: 2.8, b: wright, d2: 'canard', ficha: F(1903, 'Orville e Wilbur Wright (EUA)', 'Controlar o avião nos TRÊS eixos e ter dados confiáveis (as tabelas antigas erravam a sustentação).', 'Túnel de vento próprio (1901) com ~200 perfis testados; torção das asas (wing warping) para inclinar, profundor à frente, leme atrás; motor próprio de 12 hp em alumínio fundido; hélices calculadas como asas que giram.', '17/12/1903 em Kitty Hawk: 12 s e 36 m no 1º voo, 59 s no 4º. Decolava de um trilho (depois com catapulta) — esquis, sem rodas.') },
      '14bis': { rot: '14-bis (1906) — Santos-Dumont, células de Hargrave, hélice propulsora', w: 11.5, d: 9.7, h: 3.4, b: b14bis, d2: 'canard', ficha: F(1906, 'Alberto Santos-Dumont (Paris)', 'Decolar sozinho, sem trilho, sem catapulta e sem vento a favor, diante de testemunhas oficiais.', 'Configuração "canard" com a célula de pipa de Hargrave na frente (leme de profundidade e de direção juntos), motor Antoinette de 50 cv, hélice propulsora e rodas. Testado pendurado no dirigível nº 14 (daí o nome 14-bis).', '23/10/1906: ~60 m; 12/11/1906: 220 m em 21,5 s — primeiro recorde de voo homologado pelo Aéro-Club de France. Para a rolagem ganhou ailerons octogonais entre as asas, comandados por um colete no corpo do piloto.') },
      bleriot1909: { rot: 'Blériot XI (1909) — monoplano com hélice tratora (travessia da Mancha)', w: 7.8, d: 7.6, h: 2.6, b: bleriot, d2: 'aviao', ficha: F(1909, 'Louis Blériot (França)', 'Fazer um avião pequeno e confiável o bastante para voar 36 km sobre o mar, com motores fracos que superaqueciam.', 'Monoplano com hélice TRATORA na frente, cauda atrás, fuselagem treliçada de madeira com estais de aço, torção das asas e trem de rodas com amortecedores; motor Anzani de 25 cv.', '25/07/1909: Calais → Dover em ~37 min. O arranjo "motor na frente, cauda atrás" virou o padrão dos aviões.') },
      dc3_1936: { rot: 'Douglas DC-3 (1936) — monocoque de alumínio, bimotor de hélice', w: 29.0, d: 19.7, h: 5.2, b: dc3, d2: 'aviao', ficha: F(1936, 'Douglas Aircraft (EUA)', 'As companhias só tinham lucro com o correio aéreo; levar só passageiros dava prejuízo.', 'Estrutura monocoque de alumínio (a pele trabalha), asa baixa multicelular, 2 motores radiais com hélices de passo variável, flaps e trem retrátil; ~21 a 32 passageiros.', 'Primeiro avião a dar lucro só com passageiros; mais de 16 mil fabricados (com os militares C-47). Pousava "sentado" na bequilha de cauda.') },
      b707_1958: { rot: 'Boeing 707 (1958) — asa enflechada a 35°, 4 jatos em pilones', w: 39.9, d: 46.6, h: 12.9, b: b707, d2: 'aviao', ficha: F(1958, 'Boeing (EUA)', 'O primeiro jato de passageiros (Comet, 1952) caiu por FADIGA do metal em volta das janelas quadradas pressurizadas (1954).', 'Asa enflechada a 35° (adia as ondas de choque perto do som), motores pendurados em pilones sob a asa (longe da fuselagem, aliviam a asa e facilitam a manutenção), janelas arredondadas e estrutura "à prova de falha" (fail-safe).', 'Cruzeiro perto de 960 km/h a 11 km de altura: começou a era do jato. Os turbojatos ruidosos deram lugar, a partir de 1961, aos primeiros turbofans.') },
      concorde1969: { rot: 'Concorde (1969) — asa delta ogival, Mach 2, nariz basculante', w: 25.6, d: 61.7, h: 12.2, b: concorde, d2: 'delta', ficha: F(1969, 'Aérospatiale e BAC (França e Reino Unido)', 'Voar a Mach 2: onda de choque, aquecimento (o nariz chega a ~127 °C) e um avião que também precisa pousar devagar.', 'Asa delta ogival (em baixa velocidade sustenta por vórtices, sem flaps), nariz que abaixa para o piloto enxergar a pista, motores Olympus com pós-combustor e combustível bombeado entre tanques para mover o centro de gravidade.', 'Paris–Nova York em ~3,5 h. Mas o estrondo sônico (proibido sobre terra), o consumo e o custo limitaram: só 20 construídos; aposentado em 2003.') },
      a320neo: { rot: 'Jato comercial bimotor moderno "Albatroz A-20neo" (marca fictícia, anos 2010) — turbofan de alto bypass, sharklets', w: 35.8, d: 37.6, h: 11.8, b: a320, d2: 'aviao', ficha: F(2016, 'Albatroz Aeronáutica (fictícia) — geração de motores de alto bypass', 'Gastar menos combustível e fazer menos ruído com o mesmo avião.', 'Turbofans de alto bypass (~11:1 — a maior parte do ar passa por fora do núcleo, devagar e com mais eficiência), pontas de asa (sharklets/winglets) contra o vórtice de ponta, comandos fly-by-wire com proteção do envelope e materiais compostos.', 'Cerca de 15 a 20 % menos combustível que a geração anterior; o par de motores grandes exige trem mais alto (ou motores mais à frente).') },
    },
    'aviao-jatinho': {
      learjet1963: { rot: 'Learjet 23 (1963) — o primeiro jatinho executivo de sucesso: cauda em T, tanques na ponta', w: 10.8, d: 13.2, h: 3.8, b: (P, c) => jatoCauda(P, c, { r: 0.8, yc: 1.35, L: 13.2, semi: 4.7, zA: -1.3, cr: 2.6, ct: 1.3, sw: 0.9, tanque: true, rm: 0.38, lm: 2.4, zM: 3.4, hf: 1.65, zF: 4.0, cf: 2.2, tCauda: true, sh: 2.1, rr: 0.3, nj: 5 }), d2: 'aviao', ficha: F(1963, 'Bill Lear (EUA), a partir da asa do caça suíço P-16', 'Um avião pequeno, rápido e de jato para executivos — até então eram bimotores a hélice.', 'Motores na cauda (asa limpa e cabine silenciosa), cauda em T (o estabilizador fica fora da esteira dos motores) e tanques nas pontas das asas.', 'Voava a ~800 km/h. A cauda em T trouxe o risco de "estol profundo" (a asa estolada cobre o profundor) — resolvido com o vibrador e o empurrador do manche (stick shaker/pusher).') },
      vlj2008: { rot: 'Jato leve VLJ (anos 2000) — monopiloto, cabine de vidro', w: 12.3, d: 12.8, h: 4.35, b: (P, c) => jatoCauda(P, c, { r: 0.85, yc: 1.45, L: 12.8, semi: 5.3, zA: -1.2, cr: 2.3, ct: 1.0, sw: 1.1, winglet: 0.55, rm: 0.4, lm: 2.2, zM: 3.2, hf: 2.0, zF: 3.8, cf: 2.0, tCauda: true, sh: 2.4, rr: 0.32, nj: 4, oval: true }), d2: 'aviao', ficha: F(2008, 'Classe "Very Light Jet" (ex.: o fictício Colibri VLJ-1)', 'Baratear a hora de voo de um jato para táxi aéreo e donos-pilotos.', 'Um piloto só, painel de telas (cabine de vidro) que faz o trabalho do copiloto, 2 turbofans pequenos na cauda, cauda em T.', 'Jatos de 4 a 6 passageiros com custo próximo ao de um turbo-hélice.') },
      hondajet2015: { rot: 'Jato com motores SOBRE a asa ("Garça GJ-5", marca fictícia, 2015) — OTWEM', w: 12.1, d: 13.0, h: 4.5, b: (P, c) => jatoCauda(P, c, { r: 0.82, yc: 1.45, L: 13.0, semi: 5.2, zA: -1.6, cr: 2.2, ct: 1.0, sw: 1.0, winglet: 0.45, sobreAsa: true, rm: 0.4, lm: 2.3, hf: 2.1, zF: 3.9, cf: 2.0, tCauda: false, sh: 2.3, rr: 0.32, nj: 5, oval: true }), d2: 'aviao', ficha: F(2015, 'Garça Aviação (fictícia) — configuração OTWEM', 'Motores na cauda roubam espaço da cabine; motores sobre a asa pareciam aumentar o arrasto.', 'OTWEM: motores sobre a asa numa posição exata em que a interferência com o escoamento REDUZ o arrasto de onda; nariz e asa de escoamento laminar natural; fuselagem de composto.', 'Cabine mais longa para o mesmo comprimento de avião e menos consumo; ruído menor na cabine.') },
      executivo2012: { rot: 'Executivo de longo alcance (anos 2010) — winglets, Mach 0,9', w: 30.4, d: 30.4, h: 7.7, b: (P, c) => jatoCauda(P, c, { r: 1.3, yc: 2.0, L: 30.4, semi: 13.6, zA: -2.5, cr: 6.0, ct: 1.4, sw: 8.0, winglet: 1.8, rm: 0.75, lm: 4.5, zM: 9.6, hf: 3.9, zF: 10.0, cf: 4.5, tCauda: true, sh: 4.6, rr: 0.5, nj: 7, oval: true }), d2: 'aviao', ficha: F(2012, 'Classe de longo alcance (ex.: o fictício Condor LR-9)', 'Atravessar oceanos sem escala com cabine confortável e perto da velocidade do som.', 'Asa enflechada fina com winglets, cabine pressurizada mais baixa (menos cansaço), janelas ovais grandes, motores turbofan na cauda.', 'Mais de 12 000 km sem escala a Mach 0,85–0,9.') },
    },
    dirigivel: {
      montgolfier1783: { rot: 'Balão de ar quente dos irmãos Montgolfier (1783) — o primeiro voo tripulado', w: 15.2, d: 15.2, h: 23.0, b: montgolfier, d2: 'balao', ficha: F(1783, 'Joseph-Michel e Jacques-Étienne Montgolfier (França)', 'Subir — sem saber por quê: achavam que a fumaça tinha um "gás" especial.', 'Envelope de pano e papel, boca embaixo com um braseiro (palha e lã); ar quente é menos denso que o ar frio e o balão flutua (empuxo de Arquimedes).', '21/11/1783: Pilâtre de Rozier e o marquês de Arlandes voam ~9 km sobre Paris em ~25 min. Mas balão vai para onde o vento quer — faltava DIRIGIR.') },
      giffard1852: { rot: 'Dirigível a vapor de Giffard (1852) — o primeiro com motor', w: 12.0, d: 44.0, h: 20.0, b: giffard, d2: 'dirig', ficha: F(1852, 'Henri Giffard (França)', 'Fazer o balão ir aonde se quer, contra ou de través ao vento.', 'Envelope alongado de hidrogênio (44 m, menos arrasto), motor a vapor de 3 cv girando uma hélice de 3 pás e vela triangular como leme; chaminé virada para baixo, longe do hidrogênio.', '24/09/1852: Paris → Trappes, 27 km a ~10 km/h. Motor pesado e fraco: não conseguiu voltar contra o vento.') },
      sd6_1901: { rot: 'Santos-Dumont nº 6 (1901) — contornou a Torre Eiffel', w: 6.0, d: 33.0, h: 13.0, b: sd6, d2: 'dirig', ficha: F(1901, 'Alberto Santos-Dumont (Paris)', 'O envelope perdia gás, amolecia e dobrava; o vapor era pesado demais.', 'Balonete interno de AR inflado por ventilador (mantém a forma), motor a gasolina leve, quilha triangular de pinho e bambu, pesos deslizantes para subir/descer o nariz e um cabo-guia arrastando no chão.', '19/10/1901: Saint-Cloud → Torre Eiffel → Saint-Cloud (11 km) em 29 min 30 s — Prêmio Deutsch; dividiu o dinheiro entre os mecânicos e os pobres de Paris.') },
      zeppelin1936: { rot: 'Zeppelin rígido (classe LZ 129, 1936) — 245 m, estrutura de duralumínio', w: 41.2, d: 245.0, h: 44.7, b: zeppelin, d2: 'dirig', ficha: F(1936, 'Luftschiffbau Zeppelin (Alemanha)', 'Levar dezenas de passageiros atravessando o Atlântico — e um envelope gigante não se sustenta só com a pressão do gás.', 'Esqueleto RÍGIDO de anéis e longarinas de duralumínio com 16 bolsas de gás dentro, 4 gôndolas com motores diesel. Projetado para hélio, voou com HIDROGÊNIO (os EUA não vendiam hélio).', '06/05/1937, Lakehurst: o hidrogênio pegou fogo e 36 pessoas morreram — o fim da era dos grandes dirigíveis de passageiros. Os novos usam hélio.') },
      blimp: { rot: 'Blimp não rígido (século XX) — a forma vem só da pressão do hélio', w: 15.2, d: 58.0, h: 18.0, b: blimp, d2: 'dirig', ficha: F(1925, 'Dirigíveis de publicidade e patrulha (ex.: frota da Goodyear)', 'Ter um dirigível barato, leve e seguro.', 'Nenhuma estrutura interna: hélio (não inflama) sob leve pressão mantém a forma; balonetes de ar na frente e atrás regulam a pressão e o equilíbrio; gôndola presa ao envelope.', 'Usado em publicidade, filmagens de eventos e patrulha costeira. Lento e sensível ao vento forte.') },
      zeppelinNT1997: { rot: 'Dirigível semirrígido moderno ("Nimbo SR-97", marca fictícia, 1997) — hélices vetoráveis', w: 19.5, d: 75.0, h: 17.4, b: zeppelinNT, d2: 'dirig', ficha: F(1997, 'Zeppelin Luftschifftechnik (Alemanha)', 'Os não rígidos precisavam de muita gente no chão para pousar e manobrar.', 'Treliça interna triangular de fibra de carbono e alumínio (semirrígido) que segura motores e empenas; hélio; 3 hélices que GIRAM o eixo (vetoráveis) — sobe, desce e para no ar.', 'Pousa e decola com 3 pessoas em solo; voos turísticos e científicos.') },
    },
    helicoptero: {
      cornu1907: { rot: 'Cornu (1907) — dois rotores em tandem, o primeiro a subir com piloto', w: 6.2, d: 12.2, h: 3.0, b: cornu, d2: 'tandem', ficha: F(1907, 'Paul Cornu (França)', 'Levantar o próprio peso + piloto só com rotores e sem o corpo girar ao contrário (TORQUE).', 'Dois rotores contra-rotativos (um anula o torque do outro) movidos por correias de um motor Antoinette de 24 cv; aletas sob os rotores para tentar dirigir.', '13/11/1907: ~20 s a cerca de 30 cm do chão. Sem controle de verdade — o caminho ficou parado por 30 anos.') },
      vs300_1939: { rot: 'Sikorsky VS-300 (1939) — rotor único + rotor de cauda (o padrão até hoje)', w: 8.5, d: 9.8, h: 3.1, b: vs300, d2: 'heli', ficha: F(1939, 'Igor Sikorsky (EUA)', 'Controlar o helicóptero: inclinar o disco do rotor e equilibrar o torque.', 'Um rotor principal de 3 pás com comando CÍCLICO (inclina o disco para ir para frente/lados) e COLETIVO (sobe/desce), e um pequeno rotor de cauda que empurra de lado contra o torque.', 'Voos estáveis em 1940–41; a configuração virou o padrão. Primeiro modelo de série: o R-4 (1942).') },
      bell47_1946: { rot: 'Bell 47 (1946) — a bolha, cauda treliçada, primeiro helicóptero civil certificado', w: 11.3, d: 13.2, h: 2.83, b: bell47, d2: 'heli', ficha: F(1946, 'Bell Aircraft (Arthur Young)', 'Um helicóptero estável e simples para uso civil (rotores instáveis cansavam o piloto).', 'Rotor de 2 pás com BARRA ESTABILIZADORA (giroscópio que amortece as perturbações), bolha de acrílico com visão total, cauda treliçada leve e esquis.', '08/03/1946: primeiro helicóptero certificado para uso civil; usado na agricultura, no resgate (Coreia) e na TV.') },
      uh1_1956: { rot: 'Turboeixo UH-1 "Huey" (1956) — a turbina chega ao helicóptero', w: 14.6, d: 17.4, h: 4.4, b: huey, d2: 'heli', ficha: F(1956, 'Bell Helicopter (EUA)', 'Os motores a pistão eram pesados para a potência: o helicóptero levava pouca carga.', 'Motor TURBOEIXO (turbina a gás que gira um eixo): muito mais potência por quilo, menos vibração e querosene em vez de gasolina.', 'Cabine para ~10–14 pessoas ou macas; símbolo das evacuações aeromédicas.') },
      ch47_1962: { rot: 'Tandem CH-47 (1962) — dois rotores, sem rotor de cauda', w: 18.3, d: 30.1, h: 5.7, b: chinook, d2: 'tandem2', ficha: F(1962, 'Boeing Vertol (EUA)', 'Levar cargas pesadas: o rotor de cauda gasta potência sem sustentar nada.', 'Dois rotores grandes girando em sentidos opostos (um anula o torque do outro); toda a potência vai para sustentar; o de trás fica mais alto para não pegar a esteira do da frente.', 'Carrega cerca de 10 t; a fuselagem inteira vira porão com rampa atrás.') },
      moderno_fenestron: { rot: 'Helicóptero moderno com fenestron (anos 1990–2020) — rotor sem articulação, 2 turbinas', w: 10.2, d: 12.2, h: 3.5, b: fenestron, d2: 'heli', ficha: F(1996, 'Fabricante fictício (ex.: Beija-flor H-35)', 'Rotor de cauda exposto: acidentes em solo, ruído e vibração.', 'FENESTRON: rotor de cauda carenado dentro de um duto, com pás de espaçamento DESIGUAL (espalha o ruído em vários tons); rotor principal sem articulações (as pás de composto flexionam), FADEC e duas turbinas.', 'Mais seguro em solo, mais silencioso e com manutenção menor; usado em resgate e polícia.') },
    },
  };
  const ROTULOS = { aviao: ['Avião (histórico ao moderno: Lilienthal, Wright, 14-bis, Blériot, DC-3, 707, Concorde, bimotor moderno)', '✈️'], 'aviao-jatinho': ['Jatinho executivo (Learjet, VLJ, motores sobre a asa, longo alcance)', '🛩️'], dirigivel: ['Dirigível e balão (Montgolfier, Giffard, Santos-Dumont nº 6, Zeppelin, blimp, semirrígido moderno)', '🎈'], helicoptero: ['Helicóptero (Cornu, VS-300, Bell 47, UH-1, tandem CH-47, fenestron)', '🚁'] };
  const PADRAO = { aviao: '14bis', 'aviao-jatinho': 'learjet1963', dirigivel: 'sd6_1901', helicoptero: 'bell47_1946' };
  const ESTUDO_ABA = { aviao: 'historia', 'aviao-jatinho': 'propulsao', dirigivel: 'flutuacao', helicoptero: 'rotor' };

  /** monta o modelo em tamanho real e escala o conjunto para as medidas do objeto */
  function build(tipo, k) {
    return (P, c) => {
      const m = MODELOS[tipo][k]; let sx = c.W / m.w, sy = c.H / m.h, sz = c.D / m.d;
      /* [377ª] dirigível colocado antes da 377ª guarda as medidas do modelo antigo: mantém a escala dele (sem esticar) e usa o corpo novo */
      const a0 = m.antes377; if (a0) { const kw = c.W / a0.w, kh = c.H / a0.h, kd = c.D / a0.d; if (Math.abs(kw - kd) < 0.01 * kd && Math.abs(kh - kd) < 0.01 * kd) sx = sy = sz = kd; }
      ST363.est = tipo === 'dirigivel' && c.obj ? String(c.obj.estado363 || '') : '';
      const g = P.sub(0, 0, 0, { parte: 'aeronave' }, (Q) => { Q._k363 = null; m.b(Q, c); }); ST363.est = ''; g.scale.set(sx, sy, sz); g.userData.aero360 = true; if (tipo === 'dirigivel') g.userData.semLod372 = true;   /* [377ª] de perto (a bordo) a redução automática de faces quinava nacele, cabine e pneus */
    };
  }

  /* ═════════════════════════ 2D (vista de cima; nariz para o alto da folha) ═════════════════════════ */
  function desenhar2D(ctx, o, box, sw) {
    const tipo = o.tipo, m = (MODELOS[tipo] || {})[o.modelo || PADRAO[tipo]] || MODELOS[tipo][PADRAO[tipo]], w = box.w, h = box.h, f = m.d2;
    ctx.save(); ctx.lineWidth = Math.max(1, sw * 0.9); ctx.strokeStyle = 'rgba(51,65,85,.95)'; ctx.fillStyle = 'rgba(241,245,249,.92)';
    const pol = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    const elip = (cx, cy, rx, ry) => { ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, TAU); ctx.fill(); ctx.stroke(); };
    if (f === 'balao') { elip(0, 0, w / 2, h / 2); ctx.beginPath(); ctx.arc(0, 0, Math.min(w, h) * 0.19, 0, TAU); ctx.stroke(); ctx.restore(); return; }
    if (f === 'dirig') { const fy = h * 0.36; pol([[-w * 0.04, fy], [-w / 2, h / 2], [w / 2, h / 2], [w * 0.04, fy]]); elip(0, 0, Math.min(w / 2, h * 0.09 + w * 0.36), h / 2); ctx.beginPath(); ctx.moveTo(0, -h * 0.3); ctx.lineTo(0, h * 0.42); ctx.stroke(); ctx.restore(); return; }
    if (f === 'heli' || f === 'tandem' || f === 'tandem2') {
      const fw = Math.max(3, w * 0.16); elip(0, -h * 0.12, fw, h * 0.22); ctx.beginPath(); ctx.moveTo(0, -h * 0.02); ctx.lineTo(0, h * 0.44); ctx.stroke(); ctx.lineWidth = Math.max(1, sw * 0.6);
      ctx.setLineDash([5, 4]); const rot = f === 'heli' ? [[0, -h / 2 + w / 2 + h * 0.0]] : [[0, -h / 2 + w / 2], [0, h / 2 - w / 2]];
      if (f === 'heli') rot[0][1] = -h / 2 + w / 2; rot.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, w / 2, 0, TAU); ctx.stroke(); }); ctx.setLineDash([]); ctx.restore(); return;
    }
    const fw = Math.max(3, w * (f === 'delta' ? 0.06 : 0.09)); elip(0, 0, fw, h / 2);
    if (f === 'delta') pol([[0, -h * 0.25], [w / 2, h * 0.42], [-w / 2, h * 0.42]]);
    else if (f === 'canard') { pol([[-w / 2, h * 0.08], [w / 2, h * 0.08], [w / 2, h * 0.36], [-w / 2, h * 0.36]]); pol([[-w * 0.17, -h * 0.47], [w * 0.17, -h * 0.47], [w * 0.17, -h * 0.36], [-w * 0.17, -h * 0.36]]); }
    else { pol([[0, -h * 0.12], [w / 2, h * 0.08], [w / 2, h * 0.14], [0, h * 0.1], [-w / 2, h * 0.14], [-w / 2, h * 0.08]]); pol([[0, h * 0.36], [w * 0.17, h * 0.45], [w * 0.17, h * 0.49], [-w * 0.17, h * 0.49], [-w * 0.17, h * 0.45]]); }
    ctx.restore();
  }

  /* ═════════════════════════ painel ═════════════════════════ */
  const ESCALAS = [[1, 'Tamanho real'], [0.1, 'Maquete 1:10'], [1 / 24, 'Maquete 1:24'], [1 / 48, 'Maquete 1:48'], [1 / 72, 'Maquete 1:72'], [1 / 144, 'Maquete 1:144']];
  function painelHtml(obj) {
    const tipo = obj.tipo, m = MODELOS[tipo][obj.modelo || PADRAO[tipo]] || MODELOS[tipo][PADRAO[tipo]], f = m.ficha, esc0 = (obj.aero360 && obj.aero360.escala) || 1;
    return '<div class="map-panel-section ae360"><div class="map-panel-section-title">' + ROTULOS[tipo][1] + ' Ficha — ' + esc(f.ano) + '</div>'
      + '<div style="font-size:12px;line-height:1.45"><b>' + esc(f.quem) + '</b><br><b style="color:#dc2626">Problema:</b> ' + esc(f.problema) + '<br><b style="color:#2563eb">Decisão:</b> ' + esc(f.decisao) + '<br><b style="color:#16a34a">Resultado:</b> ' + esc(f.solucao) + '</div>'
      + '<label class="map-panel-field"><span>Escala</span><select data-ae="escala">' + ESCALAS.map(([v, r]) => '<option value="' + v + '"' + (Math.abs(v - esc0) < 1e-6 ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn btn-primary btn-sm" data-ae="estudo">🔬 Modo estudo</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">Medidas reais: ' + m.w.toString().replace('.', ',') + ' × ' + m.d.toString().replace('.', ',') + ' × ' + m.h.toString().replace('.', ',') + ' m (envergadura/diâmetro × comprimento × altura). No Ver em 3D, E liga/desliga os motores.</div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const s = panel.querySelector('.ae360'); if (!s) return;
    s.addEventListener('change', (e) => { if (e.target.dataset.ae !== 'escala') return; const f = +e.target.value || 1, m = MODELOS[obj.tipo][obj.modelo || PADRAO[obj.tipo]]; salvar({ largura: +(m.w * f).toFixed(4), profundidade: +(m.d * f).toFixed(4), altura: +(m.h * f).toFixed(4), aero360: Object.assign({}, obj.aero360 || {}, { escala: f }) }); });
    s.addEventListener('click', (e) => { const b = e.target.closest('[data-ae]'); if (!b) return; if (b.dataset.ae === 'estudo') abrirEstudo(obj.tipo); });
  }
  function abrirEstudo(tipo, aba) { if (window.AeronavesEstudo360) AeronavesEstudo360.abrir({ aba: aba || ESTUDO_ABA[tipo] || 'historia', tipo }); }

  function registrar() {
    if (!OD() || !OD().registrar) return false; if (OD().REG && TIPOS.every((t) => OD().REG[t])) return true;
    TIPOS.forEach((tipo) => {
      if (OD().REG[tipo]) return; const mods = {}, M = MODELOS[tipo];
      Object.keys(M).forEach((k) => { const m = M[k]; mods[k] = { rotulo: m.rot, w: m.w, d: m.d, h: m.h, build: build(tipo, k), depois: () => {} }; });
      const p = M[PADRAO[tipo]];
      try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo: ROTULOS[tipo][0], categoria: 'cidade', especial: true, perfil: { w: p.w, d: p.d, h: p.h, y0: 0, color: 0xcbd5e1 }, icone: tipo === 'helicoptero' ? '<path d="M3 6h18M12 6v3"/><ellipse cx="10" cy="13" rx="5" ry="3.5"/><path d="M15 13h6l1-2"/>' : tipo === 'dirigivel' ? '<ellipse cx="11" cy="10" rx="9" ry="4.5"/><path d="M18 6l3-2v12l-3-2M9 15h4v3H9z"/>' : '<path d="M12 2v20M3 11l9-2 9 2M8 20l4-1 4 1"/>', build: () => true }); } catch (e) { /* ignora */ }
      OD().registrar(tipo, { rotulo: ROTULOS[tipo][0], padrao: PADRAO[tipo], icone: ROTULOS[tipo][1], modelos: mods, semEmpilhar: true, ligaDesliga: 'Motores ligados (hélices e rotores girando)', painelExtra: painelHtml, wireExtra: wire });
      const OT = window.ObjectTypes; if (OT && OT.get) { const t = OT.get(tipo); if (t) { t.matchesDraw2D = (o) => o.tipo === tipo; t.draw2D = (R, cx, o, box, sc, sw) => desenhar2D(cx, o, box, sw); } if (OT._neg2D) OT._neg2D.clear(); }
    });
    /* aeronave nova nasce com os motores DESLIGADOS (estacionada) */
    if (window.Mapping && Mapping.addObject && !Mapping._aero360) { const ao = Mapping.addObject.bind(Mapping); Mapping.addObject = function (...a) { const o = ao(...a); try { if (o && TIPOS.includes(o.tipo) && o.ligado == null && !(a[4] && a[4].id)) o.ligado = false; } catch (e) { /* ignora */ } return o; }; Mapping._aero360 = true; }
    const I = window.Interacao;
    if (I && I.registrar && !I._aero360) { I._aero360 = true; I.registrar({ id: 'aeronave360', prioridade: 25, alvo(mi) { const o = mi.obj; if (!o || !TIPOS.includes(o.tipo)) return null; if (window.AvioesHist365 && AvioesHist365.fichaDe && /^aviao/.test(o.tipo) && AvioesHist365.fichaDe(o).planador) return null;   /* [378ª] o planador oferecia "ligar os motores" */ const lig = o.ligado !== false, fogo = o.tipo === 'dirigivel' && window.ObjDet && ObjDet.modeloDe(o) === 'montgolfier1783'; return { rotulo: fogo ? (lig ? 'apagar o fogo' : 'acender o fogo') : lig ? 'desligar os motores' : 'ligar os motores', executar: () => { const v = !lig; o.ligado = v; try { (I.gravarObj || (() => {}))(o.id, { ligado: v }); } catch (e) { /* ignora */ } } }; } }); }
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);

  window.Aeronaves360 = { MODELOS, PADRAO, TIPOS, prisma8, desenhar2D, abrirEstudo, registrar };
})();
