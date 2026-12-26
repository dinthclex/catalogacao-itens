/* js/objetos/tanques-agua-375.js — [375ª, lote F] TANQUES DE LAVAR ROUPA E DE ÁGUA QUE FUNCIONAM (window.TanquesAgua375)
 *
 * Pedido: "ajuste a peça inclinada com saliências para esfregar a roupa. Coloque-a dentro do tanque e com a inclinação para dentro, para
 * escorrer a água"; "Todos os 'tanques de água com torneira' devem ter torneira funcional e 'ralo' no fundo da cuba para escoamento da água.
 * Cuide a respeito do z-fighting nos tanques"; "'Reservatório elevado de água tipo taça' […] ajuste as hastes que representam a escada. Deve
 * ser possível subir e descer pela escada e deve ter sistemática de tubos internamente, podendo ligar ao sistema de água por canos".
 *
 * CAUSA: a cuba era feita de 5 caixas que se cruzavam nas quinas (faces no mesmo plano: z-fighting), o esfregador era uma placa solta ATRÁS e
 * por cima da cuba, a torneira era um desenho sem parte móvel e o "ralo" um disco apoiado no fundo. Na taça, os degraus saíam de DENTRO do
 * fuste (a 0,75 m do eixo, com o fuste de 0,9 m) e não havia montantes.
 *
 * O QUE FAZ: bacia numa casca só (PiaKit363: fundo com furo de verdade, válvula, sifão), esfregador em cunha encaixado por dentro da parede da
 * frente, descendo para o fundo; torneira de esfera (E), tampão (E) que deixa encher e esvaziar; saídas dos tanques de água com registro e
 * ponto de encaixe para a tubulação (js/hidraulica-364f.js, via TanquesAgua375.hidraulica); taça com escada marinheiro com gaiola até o
 * passadiço, segunda escada até o teto, porta no fuste, colunas de recalque, distribuição e extravasor, e alçapão com a água visível.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, OD = () => window.ObjDet, KIT = () => window.PiaKit363, HP = () => window.HidPecas375, HI = () => window.Hidraulica364;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), nivelDe = (o, pad) => (o && o.tq364u && o.tq364u.nivel != null ? cl(+o.tq364u.nivel, 0, 100) : pad) / 100;
  const manter = (m) => { if (m && m.userData) m.userData.manterTextura = true; return m; };

  /* ─────────── cuba com aba, ralo, tampão, torneira e esfregador ─────────── */
  /** Aba (tampo) com os recortes das bacias. */
  function aba(P, T, w, d, x, yT, z, esp, cubas, mat) {
    const per = KIT().perimetroRet(w, d, 0.018, 4), sh = new T.Shape(); per.forEach((q, i) => (i ? sh.lineTo(q.x, -q.z) : sh.moveTo(q.x, -q.z)));
    cubas.forEach((c) => { const h = new T.Path(), pf = KIT().perimetroRet(c.w - 0.001, c.d - 0.001, c.r, 6); pf.forEach((q, i) => (i ? h.lineTo(q.x + c.x - x, -(q.z + c.z - z)) : h.moveTo(q.x + c.x - x, -(q.z + c.z - z)))); sh.holes.push(h); });
    const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); P.add(g, mat, x, yT - esp, z, { tinta: true });
  }
  /** Esfregador: cunha por dentro da parede da frente, da borda até o fundo da bacia, com as saliências atravessadas. */
  function esfregador(P, T, c, yT, mat, matN) {
    const zF = c.z + c.d / 2 + 0.004, prof = c.prof * 0.72, av = c.d * 0.42, w = c.w - 0.05, sh = new T.Shape();   /* (z, y) */
    sh.moveTo(0, -0.012); sh.lineTo(-0.02, -0.012); sh.lineTo(-av, -prof); sh.lineTo(-av + 0.012, -prof - 0.008); sh.lineTo(0, -prof - 0.008); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2);   /* X da forma → +Z do tanque, profundidade → X */
    P.add(g, mat, c.x, yT, zF, { tinta: true });
    const dx = -av + 0.02, dy = -prof + 0.012, L = Math.hypot(dx, dy), n = Math.floor((L - 0.03) / 0.02), ang = Math.atan2(-dy, -dx);
    for (let k = 0; k < n; k++) { const u = (0.02 + k * 0.02) / L; P.caixa(w - 0.04, 0.009, 0.009, c.x, yT - 0.012 + dy * u, zF - 0.02 + dx * u, matN, { rx: -ang + Math.PI / 4, semArred: true }); }
  }
  /** Bacia completa. c: { x, z, w, d, r, prof, i (sufixo), rota (cano a partir da válvula: (yV) => pontos) } */
  function bacia(P, K, T, c, yT, mat, opc) {
    const kit = KIT(), suf = c.i != null ? ':' + c.i : '', pvc = K.plastico(0xe8e8e4, 0.5);
    const cb = kit.cubaRet(P, { cx: c.x, cz: c.z, w: c.w, d: c.d, r: c.r, prof: c.prof, rb: opc.rb || 0.045, rF: 0.02, esp: opc.esp || 0.01, yTopo: yT }, mat);
    const yV = kit.valvula(P, K, c.x, cb.yFundo, c.z, cb.rF, { hCorpo: opc.hV || 0.04, porca: pvc });
    if (opc.esfregador) esfregador(P, T, c, yT, mat, opc.matN || mat);
    if (opc.tampao !== false) P.sub(c.x + c.w * 0.28, cb.yFundo + 0.006, c.z - c.d * 0.22, { movel: { chave: 'tampao' + suf, tipo: 'gaveta', curso: [-c.w * 0.28, -0.004, c.d * 0.22], rotulos: ['pôr o tampão no ralo', 'tirar o tampão do ralo'] } }, (Q) => { Q.cil(0.022, 0.019, 0.012, 0, 0, 0, K.borracha(0x1c1d1f), { seg: 18 }); Q.cil(0.006, 0.006, 0.012, 0, 0.011, 0, K.pintado(0xb9bdc2), { seg: 10 }); });
    const rota = c.rota(yV); if (rota.length > 2) P.add(kit.tuboOco(T, rota, 0.02, 0.0175, { curvo: true }), pvc, 0, 0, 0); else P.add(kit.tuboOco(T, rota, 0.02, 0.0175), pvc, 0, 0, 0);
    const fim = rota[rota.length - 1]; P.torno([[0.0202, 0], [0.036, 0], [0.036, 0.003], [0.0202, 0.007], [0.0202, 0]], fim[0], fim[1], opc.zE + 0.0004, K.pintado(0xccd2d8), { rx: Math.PI / 2, seg: 20 });   /* canopla do esgoto */
    const boca = kit.torneira(P, K, { x: c.x, y: yT + (opc.hTorneira || 0.17), z: opc.zParede, tipo: 'parede', dirZ: 1, alcance: opc.alcance || 0.15, chave: 'torneira' + suf });
    const n = nivelDe(opc.obj, 0), max = c.prof - 0.03;
    kit.agua(P, { chave: 'torneira' + suf, boca, yFundo: cb.yFundo, cx: c.x, cz: c.z, rx: c.w / 2 - 0.05, rz: c.d / 2 - 0.05, rF: cb.rF, cano: rota, rCano: 0.011, bacia: { w: c.w, d: c.d, r: c.r, rb: opc.rb || 0.045, max, h0: n * max } });
    return cb;
  }
  const M = {};
  M.plastico_coluna = (P, c) => {
    const { K, T, obj } = c, m = K.plastico(0xf3f3ef, 0.45), nv = K.plastico(0xe4e4de, 0.45), zP = -0.25, yT = 0.85, cu = { x: 0, z: 0.03, w: 0.46, d: 0.37, r: 0.06, prof: 0.21, rota: (yV) => [[0, yV + 0.002, 0.03], [0, 0.47, 0.03], [0, 0.4, 0.0], [0, 0.38, -0.12], [0, 0.38, zP - 0.03]] };
    aba(P, T, 0.56, 0.5, 0, yT, 0, 0.022, [cu], m); P.caixa(0.56, 0.17, 0.016, 0, yT + 0.0845, zP + 0.008, m, { r: 0.005 });   /* frontão encostado na parede: a torneira sai dele */
    bacia(P, K, T, cu, yT, m, { esfregador: true, matN: nv, obj, zE: zP, zParede: zP + 0.016, hTorneira: 0.13 });
    /* coluna aberta atrás: o cano desce por dentro */
    P.caixa(0.24, 0.63, 0.018, 0, 0.315, 0.15, m, { r: 0.006 }); [-1, 1].forEach((s) => P.caixa(0.018, 0.63, 0.24, s * 0.111, 0.315, 0.0205, m, { r: 0.006 }));
  };
  M.plastico_parede = (P, c) => {
    const { K, T, obj } = c, m = K.plastico(0xe9ece9, 0.45), nv = K.plastico(0xd9deda, 0.45), zP = -0.22, yT = 0.27, cu = { x: 0, z: 0.03, w: 0.41, d: 0.31, r: 0.055, prof: 0.18, rota: (yV) => [[0, yV + 0.002, 0.03], [0, yV - 0.02, 0.01], [0, yV - 0.035, -0.06], [0, yV - 0.035, zP - 0.03]] };
    aba(P, T, 0.5, 0.44, 0, yT, 0, 0.02, [cu], m); P.caixa(0.5, 0.17, 0.016, 0, yT + 0.0845, zP + 0.008, m, { r: 0.005 });
    bacia(P, K, T, cu, yT, m, { esfregador: true, matN: nv, obj, zE: zP, zParede: zP + 0.016, hTorneira: 0.13, hV: 0.03 });
    [-1, 1].forEach((s) => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0.3, 0); sh.lineTo(0, -0.19); sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }); g.translate(0, 0, -0.006); g.rotateY(-Math.PI / 2); P.add(g, m, s * 0.232, yT - 0.0195, zP + 0.001, { tinta: true }); });   /* mãos-francesas que prendem na parede */
  };
  M.sintetico = (P, c) => {
    const { K, T, obj } = c, m = manter(OD().texMetro(c, 'granilite375', (g, w, h) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = ['#9c9389', '#6f6a64', '#c9bfb2', '#b08f72'][i % 4]; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } }, 0.3, 0.3, { roughness: 0.4 }, 256));
    const zP = -0.275, yT = 0.88, cu = { x: 0, z: 0.03, w: 0.49, d: 0.4, r: 0.06, prof: 0.23, rota: (yV) => [[0, yV + 0.002, 0.03], [0, 0.47, 0.03], [0, 0.4, 0], [0, 0.38, -0.12], [0, 0.38, zP - 0.03]] }, e = 0.02, hS = 0.27;
    aba(P, T, 0.6, 0.55, 0, yT, 0, 0.03, [cu], m);
    /* saia: frente e lados sem se cruzarem (os lados entram entre a frente e o fundo) */
    P.caixa(0.584, hS, e, 0, yT - 0.0305 - hS / 2, 0.275 - 0.008 - e / 2, m, { semArred: true }); P.caixa(0.584, hS, e, 0, yT - 0.0305 - hS / 2, zP + 0.001 + e / 2, m, { semArred: true });
    [-1, 1].forEach((s) => P.caixa(e, hS, 0.55 - 0.0095 - 2 * e, s * (0.292 - e / 2), yT - 0.0305 - hS / 2, -0.0035, m, { semArred: true }));
    bacia(P, K, T, cu, yT, m, { esfregador: true, obj, zE: zP, zParede: zP + 0.02, hTorneira: 0.13, esp: 0.014 }); P.caixa(0.6, 0.17, 0.02, 0, yT + 0.0845, zP + 0.01, m, { semArred: true });
    P.caixa(0.26, 0.58, 0.022, 0, 0.29, 0.16, m, { semArred: true }); [-1, 1].forEach((s) => P.caixa(0.022, 0.58, 0.26, s * 0.119, 0.29, 0.0185, m, { semArred: true }));
  };
  function pes(P, K, m, xs, zs, h) { xs.forEach((x) => zs.forEach((z) => { P.cil(0.019, 0.019, h - 0.03, x, 0.03 + (h - 0.03) / 2, z, m, { seg: 14 }); P.cil(0.024, 0.028, 0.03, x, 0.015, z, K.plastico(0x222222), { seg: 14 }); })); }
  const inox = (K) => K.pintado(0xcfd4d8);
  M.inox_lavanderia = (P, c) => {
    const { K, T, obj } = c, m = inox(K), zP = -0.3, yT = 0.8, cu = { x: 0, z: 0.04, w: 0.6, d: 0.46, r: 0.05, prof: 0.35, rota: (yV) => [[0, yV + 0.002, 0.04], [0, 0.33, 0.04], [0, 0.29, 0], [0, 0.28, -0.12], [0, 0.28, zP - 0.03]] };
    aba(P, T, 0.7, 0.6, 0, yT, 0, 0.03, [cu], m); P.caixa(0.7, 0.1, 0.018, 0, yT + 0.0495, zP + 0.009, m, { semArred: true });
    bacia(P, K, T, cu, yT, m, { esfregador: false, obj, zE: zP, zParede: zP + 0.018, esp: 0.0015, hTorneira: 0.06, alcance: 0.17 });
    pes(P, K, m, [-0.31, 0.31], [-0.26, 0.26], yT - 0.03); P.caixa(0.66, 0.018, 0.54, 0, 0.18, 0, m, { semArred: true });
  };
  M.inox_cuba_dupla = (P, c) => {
    const { K, T, obj } = c, m = inox(K), zP = -0.3, yT = 0.8, mk = (x, i) => ({ x, z: 0.04, w: 0.42, d: 0.42, r: 0.05, prof: 0.3, i, rota: (yV) => [[x, yV + 0.002, 0.04], [x, 0.36, 0.04], [x, 0.32, 0], [x, 0.31, -0.12], [x, 0.31, zP - 0.03]] }), cs = [mk(-0.45, 0), mk(0.02, 1)];
    aba(P, T, 1.4, 0.6, 0, yT, 0, 0.03, cs, m); P.caixa(1.4, 0.1, 0.018, 0, yT + 0.0495, zP + 0.009, m, { semArred: true });
    cs.forEach((cu) => bacia(P, K, T, cu, yT, m, { obj, zE: zP, zParede: zP + 0.018, esp: 0.0015, hTorneira: 0.06, alcance: 0.17 }));
    for (let k = 0; k < 9; k++) P.caixa(0.36, 0.005, 0.012, 0.48, yT + 0.002, -0.18 + k * 0.052, m, { semArred: true });   /* escorredor: frisos em pé sobre o tampo */
    pes(P, K, m, [-0.66, 0, 0.66], [-0.26, 0.26], yT - 0.03); P.caixa(1.34, 0.018, 0.54, 0, 0.18, 0, m, { semArred: true });
  };
  M.lavadora_caixas = (P, c) => {
    const { K, T, obj } = c, kit = KIT(), m = inox(K), yT = 0.9, cu = { x: 0, z: 0, w: 1.44, d: 0.74, r: 0.05, prof: 0.5 };
    aba(P, T, 1.5, 0.8, 0, yT, 0, 0.025, [cu], m); const cb = kit.cubaRet(P, { cx: 0, cz: 0, w: cu.w, d: cu.d, r: cu.r, prof: cu.prof, rb: 0.05, rF: 0.02, esp: 0.0015, yTopo: yT }, m), yV = kit.valvula(P, K, 0, cb.yFundo, 0, cb.rF, { hCorpo: 0.05 });
    P.add(kit.tuboOco(T, [[0, yV + 0.002, 0], [0, 0.22, 0], [0.1, 0.18, 0], [0.75, 0.16, 0]], 0.02, 0.0175, { curvo: true }), K.plastico(0xe8e8e4, 0.5), 0, 0, 0);
    P.sub(0.2, cb.yFundo + 0.006, -0.12, { movel: { chave: 'tampao', tipo: 'gaveta', curso: [-0.2, -0.004, 0.12], rotulos: ['pôr o tampão no ralo', 'tirar o tampão do ralo'] } }, (Q) => { Q.cil(0.022, 0.019, 0.012, 0, 0, 0, K.borracha(0x1c1d1f), { seg: 18 }); Q.cil(0.006, 0.006, 0.012, 0, 0.011, 0, K.pintado(0xb9bdc2), { seg: 10 }); });
    for (let k = 0; k < 13; k++) P.caixa(0.012, 0.02, 0.735, -0.66 + k * 0.11, 0.7, 0, m, { semArred: true });   /* grelha onde as caixas ficam */
    [-1, 1].forEach((s) => P.caixa(1.43, 0.018, 0.012, 0, 0.681, s * 0.3, m, { semArred: true }));
    pes(P, K, m, [-0.7, 0.7], [-0.35, 0.35], yT - 0.025);
    /* barra de enxágue: a alavanca (E) abre os 6 bicos */
    const yB = 1.35, zB = -0.38; [-0.72, 0.72].forEach((x) => P.cil(0.016, 0.016, yB - yT, x, (yB + yT) / 2, zB, m, { seg: 12 })); P.cilDeitado(0.0175, 1.476, 'x', 0, yB, zB, m, { seg: 14 });
    for (let k = 0; k < 6; k++) { const x = -0.55 + k * 0.22; P.cil(0.009, 0.009, 0.12, x, yB - 0.022, zB + 0.05, m, { rx: Math.PI / 2 + 0.42, seg: 10 }); P.cil(0.012, 0.02, 0.03, x, yB - 0.05, zB + 0.1, K.pintado(0x9aa0a6), { seg: 12 }); }
    P.cil(0.02, 0.02, 0.05, 0.78, yB, zB, m, { rz: Math.PI / 2, seg: 14 });
    P.sub(0.78, yB + 0.022, zB, { movel: { chave: 'torneira', tipo: 'porta', eixo: 'y', angulo: -Math.PI / 2, rotulos: ['abrir os chuveiros', 'fechar os chuveiros'] } }, (Q) => { Q.cil(0.006, 0.006, 0.02, 0, 0, 0, m, { seg: 10 }); Q.caixa(0.09, 0.008, 0.018, 0.045, 0.012, 0, K.pintado(0xdc2626), { r: 0.003 }); });
    const boca = { x: -0.55, y: yB - 0.07, z: zB + 0.1 }; kit.agua(P, { chave: 'torneira', boca, yFundo: cb.yFundo, cx: 0, cz: 0, rx: 0.66, rz: 0.32, rF: cb.rF, bacia: { w: cu.w, d: cu.d, r: cu.r, rb: 0.05, max: 0.27, h0: nivelDe(obj, 0) * 0.27 } });
    for (let k = 1; k < 6; k++) { const g = new T.CylinderGeometry(0.0042, 0.006, boca.y - cb.yFundo, 10, 1, true), mt = new T.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0x1e3a4f, roughness: 0.05, transparent: true, opacity: 0.01, depthWrite: false }); P.add(g, mt, -0.55 + k * 0.22, (boca.y + cb.yFundo) / 2, boca.z, { solta: true, parte: 'agua363:torneira:jato' + k }); }
    [[0.28, 0x1d4ed8], [-0.32, 0xdc2626]].forEach(([x, cor]) => caixaVazada(P, K.plastico(cor, 0.6), x, 0.7105, 0.03, 0.5, 0.26, 0.36));
  };
  /** Caixa plástica vazada (hortifrúti): fundo ripado e 4 lados com frestas; as quinas não se cruzam. */
  function caixaVazada(P, m, x, y, z, w, h, d) {
    const e = 0.008; for (let k = 0; k < 7; k++) P.caixa(0.03, e, d - 2 * e, x - w / 2 + 0.045 + k * (w - 0.09) / 6, y + e / 2, z, m, { semArred: true });
    [0.03, 0.105, 0.18, h - 0.025].forEach((yy, i) => { const hh = i === 3 ? 0.05 : 0.036; [-1, 1].forEach((s) => { P.caixa(w, hh, e, x, y + yy, z + s * (d / 2 - e / 2), m, { semArred: true }); P.caixa(e, hh, d - 2 * e, x + s * (w / 2 - e / 2), y + yy, z, m, { semArred: true }); }); });
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => P.caixa(0.018, h - 0.002, 0.018, x + a * (w / 2 - e - 0.0092), y + h / 2, z + b * (d / 2 - e - 0.0092), m, { semArred: true })));
  }

  /* ─────────── registro + ponto de encaixe na saída de um tanque ─────────── */
  /** Registro de esfera com a ponta livre no ponto p, olhando para n (horizontal). */
  function saida(P, c, p, n, dn, chave, rot) {
    const h = HI(); if (!h || !h.util || !HP()) return; const o2 = { tipo: 'hidraulica364', modelo: 'registro', dn364: dn, linha364: 'fria' }, f = h.forma(o2), L = f.W;
    P.sub(p[0] - n[0] * L / 2, p[1] - f.portas[0].p[1], p[2] - n[2] * L / 2, { ry: Math.atan2(-n[2], n[0]) }, (Q) => HP().montar(Q, { K: c.K, T: c.T, obj: o2, mv: { chave, legado: false, rotulos: rot } }, 'registro', f, h.util)); return L;
  }
  const anelCinta = (P, r, y, h, m) => P.torno([[r - 0.004, -h / 2], [r + 0.012, -h / 2 + 0.004], [r + 0.012, h / 2 - 0.004], [r - 0.004, h / 2], [r - 0.004, -h / 2]], 0, y, 0, m, { seg: 40 });
  M.agricola_pe = (P, c) => {
    const { K } = c, m = K.plastico(0x2f6b3a, 0.5); P.torno([[0, 0], [0.93, 0], [0.945, 0.02], [0.945, 1.83], [0.8, 2.0], [0.26, 2.05], [0, 2.05]], 0, 0, 0, m, { seg: 40 });
    P.torno([[0, 2.0], [0.24, 2.0], [0.24, 2.1], [0.2, 2.12], [0, 2.12]], 0, 0, 0, K.plastico(0x1d3d24), { seg: 24 }); for (let k = 0; k < 6; k++) anelCinta(P, 0.945, 0.3 + k * 0.28, 0.04, m);
    const p = POR.agricola_pe[0].p, L = saida(P, c, p, [1, 0, 0], '50', 'saida375', ['abrir o registro do tanque', 'fechar o registro do tanque']) || 0; P.cilDeitado(0.025, p[0] - L - 0.9 + 0.03, 'x', (p[0] - L + 0.93) / 2, p[1], 0, K.plastico(0x7a4a2a, 0.5), { seg: 18 }); P.torno([[0.0255, 0], [0.055, 0], [0.055, 0.012], [0.0255, 0.016], [0.0255, 0]], 0.944, p[1], 0, K.plastico(0x222222), { rz: -Math.PI / 2, seg: 20 });
  };
  M.agua_vertical_pe = (P, c) => {
    const { K } = c, m = K.plastico(0x2563eb, 0.45); P.torno([[0, 0], [1.175, 0], [1.19, 0.02], [1.19, 2.35], [1.0, 2.53], [0.36, 2.59], [0, 2.59]], 0, 0, 0, m, { seg: 44 }); for (let k = 0; k < 7; k++) anelCinta(P, 1.19, 0.4 + k * 0.29, 0.05, m);
    P.torno([[0, 2.55], [0.3, 2.55], [0.3, 2.64], [0.27, 2.66], [0, 2.66]], 0, 0, 0, K.plastico(0x1e3a8a), { seg: 26 });
    const [e, s] = POR.agua_vertical_pe, pv = K.plastico(0x7a4a2a, 0.5), fl = (y) => P.torno([[0.0255, 0], [0.055, 0], [0.055, 0.012], [0.0255, 0.016], [0.0255, 0]], 1.189, y, 0, K.plastico(0x111111), { rz: -Math.PI / 2, seg: 20 });
    P.add(KIT().tuboOco(c.T, [[1.15, e.p[1], 0], e.p], 0.025, 0.0213, { radial: 20 }), pv, 0, 0, 0); fl(e.p[1]); fl(s.p[1]);
    const L = saida(P, c, s.p, [1, 0, 0], '50', 'saida375', ['abrir o registro do tanque', 'fechar o registro do tanque']) || 0; P.cilDeitado(0.025, s.p[0] - L - 1.13, 'x', (s.p[0] - L + 1.17) / 2, s.p[1], 0, pv, { seg: 18 });
  };

  /* ─────────── reservatório elevado tipo taça ─────────── */
  const TA = { rb: 0.9, rt: 0.6, y0: 0.4, y1: 12, R: 2.0, yP: 13.2, xe: 2.36 };
  const raioFuste = (y) => TA.rb + (TA.rt - TA.rb) * (y - TA.y0) / (TA.y1 - TA.y0);
  M.reservatorio_taca = (P, c) => {
    const { K, T, obj } = c, m = K.pintado(0xe5e7eb), az = K.pintado(0x1d4ed8), am = K.pintado(0xfacc15), con = K.plastico(0x9ca3af, 0.85), cz = K.pintado(0x8b9298), V = (x, y) => new T.Vector2(x, y), f0 = 0.46, yD = 2.35;
    P.torno([[0, 0], [1.3, 0], [1.3, 0.37], [1.27, 0.4], [0, 0.4]], 0, 0, 0, con, { seg: 32 });   /* bloco de fundação */
    /* fuste oco: a parte de baixo tem o vão da porta (para +z) */
    const casca = (y0, y1, a0, a1, s) => { const e = 0.012, r0 = raioFuste(y0), r1 = raioFuste(y1); return new T.LatheGeometry([V(r0 - e, y0), V(r0, y0), V(r1, y1), V(r1 - e, y1), V(r0 - e, y0)], s, a0, a1); };
    P.add(casca(TA.y0, yD, f0, TAU - 2 * f0, 26), m, 0, 0, 0, { tinta: true }); P.add(casca(yD, TA.y1 + 0.01, 0, TAU, 32), m, 0, 0, 0, { tinta: true });
    const xs = Math.sin(f0) * raioFuste(1.4), zs = Math.cos(f0) * raioFuste(1.4); [-1, 1].forEach((s) => P.caixa(0.05, yD - TA.y0, 0.06, s * (xs + 0.012), (yD + TA.y0) / 2, zs - 0.01, az, { semArred: true })); P.caixa(2 * xs + 0.074, 0.06, 0.15, 0, yD + 0.0302, zs + 0.035, az, { semArred: true });
    P.sub(-xs + 0.015, TA.y0 + 0.01, zs - 0.005, { movel: { chave: 'porta375', tipo: 'porta', eixo: 'y', angulo: -1.75, rotulos: ['abrir a porta do fuste', 'fechar a porta do fuste'] } }, (Q) => { const w = 2 * xs - 0.03, h = yD - TA.y0 - 0.03; Q.caixa(w, h, 0.03, w / 2, h / 2, 0, az, { semArred: true }); Q.caixa(0.02, 0.12, 0.05, w - 0.07, h * 0.47, 0.03, cz, { semArred: true }); });
    /* taça: casca com espessura, aberta no alçapão */
    P.torno([[0, 12.0], [0.6, 12.0], [2.0, 13.2], [2.0, 15.2], [1.2, 15.8], [0.36, 15.92], [0.36, 15.89], [1.19, 15.77], [1.97, 15.18], [1.97, 13.22], [0.6, 12.05], [0, 12.05]], 0, 0, 0, az, { seg: 40 });
    const n = nivelDe(obj, 50), yA = 13.2 + 1.9 * n; if (n > 0.02) P.torno([[0, 12.07], [0.58, 12.07], [1.95, 13.24], [1.95, yA], [0, yA]], 0, 0, 0, K.vidro(0x4f8fb0, 0.55), { seg: 36 });
    P.torno([[0.36, 15.9], [0.4, 15.9], [0.4, 16.0], [0.36, 16.0], [0.36, 15.9]], 0, 0, 0, az, { seg: 24 });
    P.sub(-0.42, 16.005, 0, { movel: { chave: 'alcapao375', tipo: 'porta', eixo: 'z', angulo: 1.9, rotulos: ['abrir o alçapão', 'fechar o alçapão'] } }, (Q) => { Q.cil(0.43, 0.43, 0.02, 0.42, 0.011, 0, az, { seg: 24 }); Q.caixa(0.03, 0.04, 0.14, 0.76, 0.04, 0, cz, { semArred: true }); });
    /* passadiço em volta da taça, com o vão da escada */
    const re = 2.95, sh = new T.Shape(), aV = 0.16; { const nA = 60; for (let i = 0; i <= nA; i++) { const a = aV + (TAU - 2 * aV) * i / nA; const x = re * Math.cos(a), z = re * Math.sin(a); i ? sh.lineTo(x, z) : sh.moveTo(x, z); } sh.lineTo(2.31, -re * Math.sin(aV)); sh.lineTo(2.31, re * Math.sin(aV)); sh.closePath(); const f = new T.Path(); f.absarc(0, 0, 2.003, 0, TAU, true); sh.holes.push(f); }
    const gP = new T.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 40 }); gP.rotateX(-Math.PI / 2); P.add(gP, cz, 0, TA.yP - 0.04, 0);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + 0.26; barra(P, T, [2.0 * Math.cos(a), TA.yP - 0.045, 2.0 * Math.sin(a)], [2.9 * Math.cos(a), TA.yP - 0.065, 2.9 * Math.sin(a)], 0.025, cz); barra(P, T, [1.55 * Math.cos(a), 12.82, 1.55 * Math.sin(a)], [2.75 * Math.cos(a), TA.yP - 0.08, 2.75 * Math.sin(a)], 0.022, cz); }
    [1.1, 0.55].forEach((h) => { const g = new T.TorusGeometry(re - 0.04, 0.019, 8, 70, TAU - 2 * aV); g.rotateZ(aV); g.rotateX(Math.PI / 2); P.add(g, am, 0, TA.yP + h, 0); });
    { const g = new T.LatheGeometry([V(re - 0.035, 0), V(re - 0.03, 0), V(re - 0.03, 0.12), V(re - 0.035, 0.12), V(re - 0.035, 0)], 60, Math.PI / 2 + aV, TAU - 2 * aV); P.add(g, am, 0, TA.yP + 0.001, 0); }
    for (let k = 0; k <= 22; k++) { const a = aV + (TAU - 2 * aV) * k / 22; P.cil(0.019, 0.019, 1.1, (re - 0.04) * Math.cos(a), TA.yP + 0.55, (re - 0.04) * Math.sin(a), am, { seg: 10 }); }
    escada(P, T, am, { x: TA.xe, y0: 0.25, y1: TA.yP, dir: 1, gaiola: 2.3, apoio: (y) => raioFuste(Math.min(12, y)) * 0.999 });
    escada(P, T, am, { x: -2.18, y0: TA.yP, y1: 15.35, dir: -1, apoio: () => 1.995 });
    /* tubulação: recalque (entra por cima da água), distribuição (sai do fundo) e extravasor/limpeza */
    const kit = KIT(), pv = K.pintado(0x2f7fc1), br = K.plastico(0xeeede6, 0.45);
    [['entrada', 0.03, 15.12, pv, [0.25, 0]], ['saida', 0.03, 12.35, pv, null], ['extravasor', 0.055, 15.0, br, null]].forEach(([id, r, yt, mt, volta]) => {
      const pt = POR.reservatorio_taca.find((q) => q.id === id), x = pt.p[0], y = pt.p[1], zi = -0.3, L = id === 'saida' && HI() && HI().util && HP() ? HI().forma({ tipo: 'hidraulica364', modelo: 'registro', dn364: '60' }).W : 0;
      const pts = [[x, y, pt.p[2] + (L ? L - 0.03 : 0)], [x, y, zi - 0.12], [x, y + 0.035, zi - 0.035], [x, y + 0.12, zi], [x * 0.8, 11.6, zi], [x * 0.8, yt, zi]]; if (volta) pts.push([x * 0.8, yt + 0.06, zi + 0.05], [x * 0.8, yt + 0.02, zi + 0.16]);
      P.add(kit.tuboOco(T, pts, r, r * 0.86, { seg: 70, radial: 16 }), mt, 0, 0, 0);
      [3, 6, 9].forEach((yy) => P.torno([[r + 0.0005, 0], [r + 0.02, 0], [r + 0.02, 0.03], [r + 0.0005, 0.03], [r + 0.0005, 0]], x * (1 - 0.2 * (yy - 0.6) / 11), yy, zi, cz, { seg: 16 }));   /* braçadeiras */
    });
    [3, 6, 9].forEach((yy) => P.caixa(0.75, 0.03, 0.03, 0, yy + 0.015, -0.3 - 0.085, cz, { semArred: true }));
    const ps = POR.reservatorio_taca.find((q) => q.id === 'saida'); saida(P, c, ps.p, [0, 0, -1], '60', 'saida375', ['abrir o registro da distribuição', 'fechar o registro da distribuição']);
  };
  function barra(P, T, a, b, r, mat) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), g = new T.CylinderGeometry(r, r, d.length(), 8); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); const c = A.add(B).multiplyScalar(0.5); P.add(g, mat, c.x, c.y, c.z); }
  /** Escada marinheiro no plano x = o.x (degraus ao longo de z); a pessoa fica do lado de fora (dir). */
  function escada(P, T, mat, o) {
    const w = 0.45, sai = 1.1; [-1, 1].forEach((s) => P.caixa(0.05, o.y1 + sai - o.y0, 0.0095, o.x, (o.y0 + o.y1 + sai) / 2, s * w / 2, mat, { semArred: true }));   /* montantes em barra chata 2" × 3/8", 1,10 m acima do piso */
    for (let y = o.y0 + 0.3; y <= o.y1 + 0.001; y += 0.3) P.cil(0.011, 0.011, w - 0.006, o.x, y, 0, mat, { rx: Math.PI / 2, seg: 8 });
    for (let y = o.y0 + 0.9; y < o.y1 - 0.2; y += 2.4) [-1, 1].forEach((s) => barra(P, T, [o.x, y, s * (w / 2 - 0.012)], [o.dir * o.apoio(y) * 0.985, y, s * 0.09], 0.016, mat));
    if (!o.gaiola) return; const R = 0.36, xc = o.x + o.dir * 0.05, y0 = o.gaiola, y1 = o.y1 + sai - 0.05, n = Math.round((y1 - y0) / 1.0);
    for (let i = 0; i <= n; i++) { const g = new T.TorusGeometry(R, 0.009, 5, 18, Math.PI); g.rotateZ(-Math.PI / 2); g.rotateX(Math.PI / 2); P.add(g, mat, xc, y0 + (y1 - y0) * i / n, 0, { ry: o.dir > 0 ? 0 : Math.PI }); [-1, 1].forEach((s) => barra(P, T, [xc, y0 + (y1 - y0) * i / n, s * R], [o.x, y0 + (y1 - y0) * i / n, s * w / 2], 0.009, mat)); }
    for (let k = 1; k <= 5; k++) { const a = -Math.PI / 2 + Math.PI * k / 6; P.caixa(0.006, y1 - y0, 0.035, xc + o.dir * (R - 0.011) * Math.cos(a), (y0 + y1) / 2, (R - 0.011) * Math.sin(a), mat, { ry: -a * o.dir, semArred: true }); }
  }
  const trilhosTaca = () => [
    { alcance: 0.75, a: [TA.xe + 0.34, 0, 0], b: [TA.xe + 0.34, TA.yP, 0], saida: [2.47, TA.yP, 0.95], rotulo: 'Escada marinheiro do reservatório (até o passadiço)' },
    { alcance: 0.6, a: [-2.18 - 0.34, TA.yP, 0], b: [-2.18 - 0.34, 15.35, 0], saida: [-1.35, 15.68, 0], rotulo: 'Escada do passadiço até o teto da taça' }];

  /* ─────────── pontos de encaixe para a tubulação (js/hidraulica-364f.js pergunta aqui) ─────────── */
  const POR = {
    agricola_pe: [{ id: 'saida', p: [1.2, 0.12, 0], n: [1, 0, 0], dn: '50' }],
    agua_vertical_pe: [{ id: 'entrada', p: [1.32, 2.2, 0], n: [1, 0, 0], dn: '50' }, { id: 'saida', p: [1.46, 0.12, 0], n: [1, 0, 0], dn: '50' }],
    reservatorio_taca: [{ id: 'entrada', p: [-0.25, 0.65, -1.4], n: [0, 0, -1], dn: '60' }, { id: 'saida', p: [0.05, 0.65, -1.4], n: [0, 0, -1], dn: '60' }, { id: 'extravasor', p: [0.35, 0.65, -1.4], n: [0, 0, -1], dn: '100' }],
  };
  /** { portas, cam, fontes: { idDaPorta: chaveDoRegistro }, pressao } de um tanque ligável, ou null. */
  function hidraulica(o) {
    if (!o || o.tipo !== 'tanque364' || !OD()) return null; const k = OD().modeloDe(o), L = POR[k]; if (!L) return null;
    return { portas: L.map((p) => ({ id: p.id, p: p.p, n: p.n, dn: p.dn, ponta: 'sold' })), cam: [], pia: true, pressao: true, saidas: nivelDe(o, 50) > 0.02 ? { saida: 'saida375' } : {} };
  }

  function instalar() {
    const O = OD(), R = O && O.REG && O.REG.tanque364; if (!R || !KIT()) return false; if (R._375) return true; R._375 = true;
    Object.keys(M).forEach((k) => { const m = R.modelos[k]; if (!m) return; const lava = !POR[k]; m.build = (P, c) => M[k](P, c); m.depois = (g, c) => {
      if (lava) { try { KIT().ligar(g); } catch (e) { /* ignora */ } }
      if (k === 'reservatorio_taca') { try { if (!c.wf && !c.engine._estudio3d && window.ODEscadasMetal) ODEscadasMetal.ENT.set(c.obj.id, { obj: c.obj, g, eng: c.engine, trilhos: trilhosTaca() }); } catch (e) { /* ignora */ } } }; });
    const info = 'Torneira (E) com água, ralo e tampão (E): com o tampão a bacia enche; sem ele, escoa'; ['plastico_coluna', 'plastico_parede', 'sintetico', 'inox_lavanderia', 'inox_cuba_dupla'].forEach((k) => { R.modelos[k].info = info; });
    R.modelos.lavadora_caixas.info = 'Alavanca (E) abre os 6 chuveiros; ralo com tampão (E)'; R.modelos.lavadora_caixas.h = 1.37;
    ['agricola_pe', 'agua_vertical_pe'].forEach((k) => { R.modelos[k].info = 'Registro (E) e pontos de encaixe para a tubulação'; }); R.modelos.agricola_pe.w = 2.2; R.modelos.agua_vertical_pe.w = 2.7;
    Object.assign(R.modelos.reservatorio_taca, { w: 5.9, d: 5.9, info: 'Encoste na escada e segure W para subir, S para descer; porta no fuste, passadiço, alçapão no teto; entrada, saída com registro (E) e extravasor ligam na tubulação' });
    return true;
  }
  if (!instalar()) { let n = 0; const t = setInterval(() => { if (instalar() || ++n > 60) clearInterval(t); }, 250); }
  window.TanquesAgua375 = { MODELOS: M, hidraulica, temBacia: (k) => !!M[k] && !POR[k] };
})();
