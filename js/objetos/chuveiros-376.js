/* js/objetos/chuveiros-376.js — [376ª] CHUVEIROS COM ÁGUA DE VERDADE E LIGAÇÃO NA TUBULAÇÃO (window.Chuveiros376)
 *
 * Pedido: "Sobre os objetos 'Chuveiro', para todas as 9 VARIAÇÕES, refine seus modelos, melhore seus acabamentos de ligação com canos, tubos e
 * roscas. Deve sair água de verdade, deve ser possível ligar às tubulações de água. Certifique-se de que no catálogo há peças que encaixam e é
 * possível construir toda a rede hidráulica."
 *
 * CAUSA: os 9 modelos eram um cano encostado na parede, um cabeçote e um registro solto a 1,10 m, sem nada entre eles: não havia rosca, porca,
 * canopla nem cano, o registro não abria e o chuveiro não existia para o sistema de tubulação (js/hidraulica-364f.js).
 *
 * O QUE FAZ:
 *  • Do ponto de água ao crivo, tudo ligado: bolsa soldável (25 mm) → registro de pressão → cano → joelho LR com bucha de latão → braço com rosca
 *    ½", fita veda-rosca e canopla → porca → chuveiro. A tubulação pode ficar EMBUTIDA, APARENTE (com abraçadeiras) ou ser só o BRAÇO, para
 *    montar o resto com as peças do catálogo.
 *  • ÁGUA: cada furo do crivo solta um filete com a velocidade da vazão (parábola), que bate no chão, respinga e forma a lâmina. Quente solta vapor.
 *  • REDE: com peças de tubulação encaixadas no ponto de água do chuveiro, só sai água se houver uma fonte aberta do outro lado. Sem peças
 *    encaixadas vale a rede embutida da casa (opção no painel).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TIPO = 'chuveiro-eletrico', TAU = Math.PI * 2, OD = () => window.ObjDet, HP = () => window.HidPecas375, H6 = () => window.HidPecas376, KIT = () => window.PiaKit363, HI = () => window.Hidraulica364, V3 = () => window.View3D;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  /* alt: altura do braço; frente: distância da parede ao centro do crivo; q: vazão L/min; el: elétrico; duas: quente + fria */
  const DEF = {
    eletrico: { el: 5500, q: 5, frente: 0.3 }, ducha: { el: 7500, q: 6, frente: 0.3 }, economico360: { el: 4500, q: 4, frente: 0.26 }, cano360: { q: 5, frente: 0.2 }, plastico360: { q: 5, frente: 0.26 },
    teto: { duas: 1, q: 14, frente: 0.42 }, redondo360: { duas: 1, q: 11, frente: 0.36 }, barra360: { duas: 1, q: 8, frente: 0.15, mao: 1 }, piscina360: { coluna: 1, q: 12, frente: 0.24 },
  };
  const mdl = (o) => (OD().modeloDe ? OD().modeloDe(o) : o.modelo) || 'eletrico', cfg = (o) => Object.assign({ tubo: 'embutida', casa: true, som: true, temp: 'verao' }, (o && o.chuv376) || {});
  const medida = (o, k) => { const m = OD().REG[TIPO].modelos[k]; return { D: +o.profundidade || m.d, H: +o.altura || m.h }; };

  /* ═════════════ pontos de água (portas) ═════════════ */
  const X2 = 0.1;   /* meia distância entre os registros de quente e fria */
  function portas(o) {
    const k = mdl(o), d = DEF[k]; if (!d) return null; const { D, H } = medida(o, k), zW = -D / 2, c = cfg(o), P = (id, p, n, dn, ponta) => ({ id, p, n, dn, ponta });
    if (d.coluna) return { portas: [P('fria', [0, -0.03, 0], [0, -1, 0], '25', 'sold')], cam: [[[0, -0.03, 0], [0, 1.0, 0]]], consumo: true };
    const zc = c.tubo === 'aparente' ? zW + 0.021 : zW - 0.032;
    if (d.mao) return { portas: [-1, 1].map((s) => P(s < 0 ? 'quente' : 'fria', [s * 0.075, 0.82, zc], [0, -1, 0], '25', 'sold')), cam: [-1, 1].map((s) => [[s * 0.075, 0.82, zc], [s * 0.075, 1.0, zc], [s * 0.075, 1.0, zW + 0.04]]), consumo: true };
    if (c.tubo === 'braco') return { portas: [P('fria', [0, H - 0.05, zW], [0, 0, -1], 'r12', 'rosca')], cam: [], consumo: true };
    if (d.duas) return { portas: [-1, 1].map((s) => P(s < 0 ? 'quente' : 'fria', [s * X2, 0.94, zc], [0, -1, 0], '25', 'sold')), cam: [-1, 1].map((s) => [[s * X2, 0.94, zc], [s * X2, 1.3, zc], [0, 1.3, zc], [0, H - 0.05, zc]]), consumo: true };
    return { portas: [P('fria', [0, 0.94, zc], [0, -1, 0], '25', 'sold')], cam: [[[0, 0.94, zc], [0, H - 0.05, zc]]], consumo: true };
  }

  /* ═════════════ peças ═════════════ */
  const FRIA = 0x7a4a2a, QUENTE = 0xd8c39a;
  function ferram(P, c) {
    const { K, T } = c, M = Object.assign({}, HI().util), cr = K.pintado(0xccd2d8), lat = K.pintado(0xb8923f), oco = (pts, rE, rI, m, opc) => P.add(KIT().tuboOco(T, pts, rE, rI, Object.assign({ radial: 16 }, opc || {})), m, 0, 0, 0, opc && opc.tinta ? { tinta: true } : undefined);
    /** torno ao longo de um eixo: dir = 'z' (para a frente), 'x', '-x', 'y', '-y' */
    const torno = (pf, m, x, y, z, dir, opc) => { const R = { z: { ry: -Math.PI / 2 }, '-z': { ry: Math.PI / 2 }, x: {}, '-x': { ry: Math.PI }, y: { rz: Math.PI / 2 }, '-y': { rz: -Math.PI / 2 } }[dir || 'z']; return P.add(HP().torneado(T, pf, Object.assign({ seg: 24 }, opc || {})), m, x, y, z, Object.assign({ tinta: !!(opc && opc.tinta) }, R)); };
    const bolsa = (p, n, dn, pt, m, latao) => H6().ponta(P, T, K, { p, n, dn, ponta: pt }, m, M, latao);
    /** cano com cantos arredondados de raio R, oco */
    const cano = (pts, rE, rI, m, R, opc) => {
      const V = pts.map((p) => new T.Vector3(p[0], p[1], p[2])), cv = new T.CurvePath(); let a = V[0];
      for (let i = 1; i < V.length - 1; i++) { const u = V[i - 1].clone().sub(V[i]), w = V[i + 1].clone().sub(V[i]), r = Math.min(R, u.length() * 0.49, w.length() * 0.49); u.normalize(); w.normalize(); const p1 = V[i].clone().addScaledVector(u, r), p2 = V[i].clone().addScaledVector(w, r), h = r * 0.5523; if (a.distanceTo(p1) > 1e-5) cv.add(new T.LineCurve3(a, p1)); cv.add(new T.CubicBezierCurve3(p1, p1.clone().addScaledVector(u, -h), p2.clone().addScaledVector(w, -h), p2)); a = p2; }
      if (a.distanceTo(V[V.length - 1]) > 1e-5) cv.add(new T.LineCurve3(a, V[V.length - 1])); return oco(cv, rE, rI, m, Object.assign({ seg: Math.max(4, V.length * 9) }, opc || {}));
    };
    const canopla = (x, y, z, r0, R, m) => torno([[0, r0], [0, R], [0.0015, R + 0.0012], [0.005, R - 0.003], [0.013, r0 + 0.005], [0.015, r0 + 0.0005]], m || cr, x, y, z + 0.0003, 'z');
    const porca = (m, x, y, z, dir, r, h) => torno([[0, r], [0, r + 0.0042, 2], [h || 0.011, r + 0.0042, 2], [h || 0.011, r]], m, x, y, z, dir);
    const veda = (x, y, z, dir, r) => torno([[0, r - 0.001], [0, r + 0.0006], [0.004, r + 0.0008], [0.0045, r - 0.001]], K.plastico(0xffffff, 0.7), x, y, z, dir);   /* sobra da fita veda-rosca */
    /** braço: rosca ½" que entra 18 mm no joelho, fita, canopla, tubo curvo e ponta com rosca */
    const braco = (y, zW, pts, r, m, op) => { op = op || {}; const p = 0.001814; torno([[-0.018, r - 0.002], [-0.018, 0.0095]].concat(HP().filetes(-0.0175, -0.001, 0.0104, -p * 0.5, p), [[0, 0.0095], [0, r - 0.002]]), op.latao ? lat : m, 0, y, zW, 'z', { passo: p, zona: [-0.0175, -0.001] }); veda(0, y, zW - 0.0005, 'z', 0.0104); canopla(0, y, zW, r + 0.0002, op.R || 0.026, op.can || m); cano([[0, y, zW]].concat(pts), r, r - 0.0018, m, op.raio || 0.04, { tinta: !!op.tinta }); };
    const abra = (x, y, z, m) => { torno([[-0.006, 0.0126], [-0.006, 0.0145], [0.006, 0.0145], [0.006, 0.0126]], m, x, y, z, 'y'); P.caixa(0.05, 0.012, 0.002, x, y, z - 0.0195, m, { semArred: true }); [-1, 1].forEach((s) => P.cil(0.003, 0.003, 0.002, x + s * 0.0195, y, z - 0.018, cr, { rx: Math.PI / 2, seg: 8 })); };
    /** registro de pressão em (x, y, zc): corpo de latão, bolsas dos canos, canopla no azulejo e manopla (tecla E) */
    const registro = (x, y, zc, zW, chave, corT, quente) => {
      [[-1, 1]].forEach(() => { bolsa([x, y - 0.045, zc], [0, -1, 0], '25', 'sold', corT); bolsa([x, y + 0.045, zc], [0, 1, 0], '25', 'sold', corT); });
      torno([[-0.0225, 0.0095], [-0.0225, 0.0165], [-0.012, 0.0175], [0, 0.019], [0.012, 0.0175], [0.0225, 0.0165], [0.0225, 0.0095]], lat, x, y, zc, 'y'); const zf = Math.max(zW + 0.0005, zc + 0.02); torno([[0, 0], [0, 0.0125], [zf - zc + 0.03, 0.0125], [zf - zc + 0.03, 0]], lat, x, y, zc, 'z');
      torno([[0, 0.0127], [0, 0.031], [0.0015, 0.0325], [0.006, 0.027], [0.024, 0.0165], [0.026, 0.0127]], cr, x, y, zf, 'z', { seg: 32 });
      P.sub(x, y, zf + 0.0265, { movel: { chave, tipo: 'porta', eixo: 'z', angulo: Math.PI * 0.75, rotulos: quente ? ['abrir a água quente', 'fechar a água quente'] : ['abrir o chuveiro', 'fechar o chuveiro'] } }, (Q) => H6().manopla(Q, K, cr, quente ? 0xdc2626 : 0x1d4ed8));
    };
    return { K, T, P, M, cr, lat, oco, torno, bolsa, cano, canopla, porca, veda, braco, abra, registro };
  }
  /** tubulação do ponto de água até o joelho do braço */
  function rede(F, o, k, D, H, yB) {
    const { P, K } = F, d = DEF[k], c = cfg(o), zW = -D / 2; if (c.tubo === 'braco') return; const ap = c.tubo === 'aparente', zc = ap ? zW + 0.021 : zW - 0.032, fr = K.plastico(FRIA, 0.5), qt = K.plastico(QUENTE, 0.5), rE = 0.0125, rI = 0.0108, yR = 1.1, B = 0.0225;
    const joelhoLR = (m) => { const e1 = F.bolsa([0, yB - 0.04, zc], [0, -1, 0], '25', 'sold', m), zJ = Math.max(zW - 0.0005, zc + 0.0305), e2 = F.bolsa([0, yB, zJ], [0, 0, 1], 'r12', 'roscaF', m, true); F.cano([e1, [0, yB, zc], e2], 0.014, 0.0085, m, 0.016); return zJ; };
    const reto = (x, y0, y1, m) => { F.oco([[x, y0, zc], [x, y1, zc]], rE, rI, m, { seg: 1 }); if (ap) for (let y = y0 + 0.12; y < y1 - 0.05; y += 0.45) F.abra(x, y, zc, K.plastico(0xe5e7eb, 0.5)); };
    if (d.duas) {
      [[-1, 'quente', qt], [1, 'registro', fr]].forEach(([s, ch, m]) => { const x = s * X2, yT = 1.3; F.bolsa([x, 0.94, zc], [0, -1, 0], '25', 'sold', m); reto(x, 0.96, yR - B, m); F.registro(x, yR, zc, zW, ch, m, s < 0); reto(x, yR + B, yT - 0.018, m);
        const a = F.bolsa([x, yT - 0.04, zc], [0, -1, 0], '25', 'sold', m), b = F.bolsa([x - s * 0.04, yT, zc], [-s, 0, 0], '25', 'sold', m); F.cano([a, [x, yT, zc], b], 0.014, 0.0108, m, 0.016); F.oco([[x - s * 0.018, yT, zc], [s * 0.018, yT, zc]], rE, rI, m, { seg: 1 }); });
      const t = [F.bolsa([-0.04, 1.3, zc], [-1, 0, 0], '25', 'sold', fr), F.bolsa([0.04, 1.3, zc], [1, 0, 0], '25', 'sold', fr), F.bolsa([0, 1.34, zc], [0, 1, 0], '25', 'sold', fr)]; F.oco([t[0], t[1]], 0.014, 0.0108, fr, { seg: 1 }); F.oco([[0, 1.312, zc], t[2]], 0.014, 0.0108, fr, { seg: 1 }); reto(0, 1.32, yB - 0.02, fr);
    } else { F.bolsa([0, 0.94, zc], [0, -1, 0], '25', 'sold', fr); reto(0, 0.96, yR - B, fr); F.registro(0, yR, zc, zW, 'registro', fr, false); reto(0, yR + B, yB - 0.02, fr); }
    return joelhoLR(fr);
  }
  /** furos do crivo (círculo em espiral ou retângulo): pontos no plano local, com o eixo da água para baixo; devolve [[x, y, z]] */
  function crivo(P, K, T, x, y, z, f, tilt) {
    const pts = [], m = K.plastico(0x1b2126, 0.8), tl = tilt || 0; if (f.r) for (let i = 0; i < f.n; i++) { const a = i * 2.39996, r = f.r * Math.sqrt((i + 0.6) / f.n); pts.push([Math.cos(a) * r, Math.sin(a) * r]); } else for (let i = 0; i < f.nx; i++) for (let j = 0; j < f.nz; j++) pts.push([(i / (f.nx - 1) - 0.5) * f.w, (j / (f.nz - 1) - 0.5) * f.d]);
    return pts.map(([a, b]) => { const g = new T.CircleGeometry(f.furo || 0.0011, 6); g.rotateX(Math.PI / 2); g.translate(a, 0, b); g.rotateX(-tl); P.add(g, m, x, y, z); return [x + a, y + b * Math.sin(tl), z + b * Math.cos(tl)]; });
  }
  const BUILD = {};
  function eletricoBase(F, c, k, D, H, yB, frente) {   /* fiação: conduíte da parede, conector de porcelana e os três fios */
    const { P, K } = F, zW = -D / 2; F.torno([[0, 0], [0, 0.021], [0.003, 0.021], [0.005, 0.017], [0.005, 0]], K.plastico(0xf4f4f2, 0.5), 0.06, yB + 0.03, zW + 0.0003, 'z');
    P.caixa(0.022, 0.016, 0.03, 0.06, yB + 0.03, zW + 0.03, K.plastico(0xfafafa, 0.25), { r: 0.003 });
    [[0xb91c1c, -0.006], [0x15803d, 0], [0x1d4ed8, 0.006]].forEach(([cor, dx]) => { P.tubo([[0.06 + dx, yB + 0.03, zW + 0.004], [0.06 + dx, yB + 0.03, zW + 0.016]], 0.0016, K.plastico(cor, 0.6), { cabo: 1, seg: 6 }); P.tubo([[0.06 + dx, yB + 0.03, zW + 0.044], [0.058 + dx, yB + 0.034, zW + 0.09], [0.045 + dx, yB + 0.012, zW + frente * 0.62], [0.026 + dx * 0.6, yB - 0.086, zW + frente - 0.008]], 0.0016, K.plastico(cor, 0.6), { cabo: 1, curvo: true, seg: 6 }); });
  }
  function seletor(P, K, x, y, z, o, ry, n) {   /* alavanca de 3 posições: frio, verão, inverno */
    const i = { frio: 0, verao: 1, inverno: 2 }[cfg(o).temp] || 0, a = (i - 1) * 0.5; P.sub(x, y, z, { ry, parte: 'seletor376' }, (Q) => { Q.caixa(0.05, 0.016, 0.004, 0, 0, 0.001, K.plastico(0xd8dce0, 0.5), { r: 0.0015 }); [0x38bdf8, 0xfacc15, 0xef4444].forEach((cor, j) => Q.caixa(0.012, 0.003, 0.001, (j - 1) * 0.015, -0.0055, 0.0033, K.plastico(cor, 0.5), { semArred: true })); Q.caixa(0.008, 0.012, 0.014, Math.sin(a) * 0.031, 0.0015, 0.0085, K.plastico(0x1e6fd8, 0.4), { r: 0.002 }); });
  }
  BUILD.eletrico = (P, c, F, D, H, yB, zC) => {
    const { K, obj } = c, m = K.plastico(c.cor || 0xf6f6f4, 0.35), y0 = yB - 0.255; F.braco(yB, -D / 2, [[0, yB, zC], [0, yB - 0.043, zC]], 0.0105, m, { raio: 0.03, tinta: true }); F.veda(0, yB - 0.044, zC, 'y', 0.0104); F.porca(m, 0, yB - 0.056, zC, 'y', 0.0106, 0.014);
    F.torno([[0, 0.0835], [0.003, 0.0865], [0.017, 0.0885], [0.0195, 0.0868], [0.0205, 0.0868], [0.023, 0.0885], [0.06, 0.086], [0.1, 0.078], [0.135, 0.064], [0.162, 0.047], [0.182, 0.033], [0.196, 0.0275], [0.2, 0.017], [0.2, 0.0085], [0.006, 0.0085], [0.006, 0.078], [0, 0.08]], m, 0, y0, zC, 'y', { seg: 36, tinta: true });   /* corpo com a emenda das duas metades */
    F.torno([[0, 0], [0, 0.0795], [0.005, 0.0795], [0.005, 0]], K.plastico(0xdde1e4, 0.35), 0, y0 + 0.0008, zC, 'y', { seg: 36 }); [0.03, 0.055].forEach((r) => F.torno([[-0.0006, r - 0.0012], [-0.0006, r + 0.0012], [0.001, r + 0.0012], [0.001, r - 0.0012]], K.plastico(0xc5cacf, 0.4), 0, y0 + 0.0006, zC, 'y', { seg: 32 }));
    seletor(P, K, 0, y0 + 0.05, zC + 0.0868, obj, 0); eletricoBase(F, c, 'eletrico', D, H, yB, zC + D / 2);
    P.cil(0.011, 0.011, 0.016, -0.082, y0 + 0.03, zC + 0.02, m, { rz: Math.PI / 2, seg: 14 }); P.cil(0.0085, 0.0085, 0.008, -0.094, y0 + 0.03, zC + 0.02, K.plastico(0xc5cacf, 0.4), { rz: Math.PI / 2, seg: 14 });   /* saída da duchinha, com tampa */
    return crivo(P, K, c.T, 0, y0 - 0.0002, zC, { r: 0.071, n: 54 });
  };
  BUILD.ducha = (P, c, F, D, H, yB, zC) => {
    const { K, T, obj } = c, m = K.plastico(c.cor || 0xf6f6f4, 0.3), pr = K.plastico(0x20252b, 0.2), y0 = yB - 0.13; F.braco(yB, -D / 2, [[0, yB, zC - 0.03], [0, yB - 0.043, zC - 0.03]], 0.0105, m, { raio: 0.03, tinta: true }); F.veda(0, yB - 0.044, zC - 0.03, 'y', 0.0104); F.porca(m, 0, yB - 0.056, zC - 0.03, 'y', 0.0106, 0.014);
    F.torno([[0, 0.03], [0.012, 0.026], [0.024, 0.0165], [0.024, 0.0085], [0, 0.0085]], m, 0, y0 + 0.052, zC - 0.03, 'y', { tinta: true });
    P.caixa(0.15, 0.05, 0.24, 0, y0 + 0.028, zC, m, { r: 0.012, tinta: true }); P.caixa(0.142, 0.004, 0.232, 0, y0 + 0.0018, zC, K.plastico(0xc9ced3, 0.35), { r: 0.0015 }); P.caixa(0.06, 0.0012, 0.05, 0, y0 + 0.0535, zC + 0.07, pr, { r: 0.0004 });
    P.caixa(0.1, 0.026, 0.0016, 0, y0 + 0.03, zC + 0.1206, pr, { r: 0.0005 }); const i = { frio: 1, verao: 5, inverno: 8 }[cfg(obj).temp]; for (let j = 0; j < 8; j++) P.caixa(0.0075, 0.003 + j * 0.0014, 0.0008, -0.035 + j * 0.01, y0 + 0.022 + j * 0.0007, zC + 0.1218, j < i ? K.emissor(j < 3 ? 0x38bdf8 : j < 6 ? 0xfacc15 : 0xef4444, 0.8) : K.plastico(0x3a424b, 0.5), { semArred: true });
    P.sub(0, y0 + 0.03, zC + 0.122, { parte: 'seletor376' }, (Q) => Q.caixa(0.014, 0.014, 0.004, 0.058, 0, 0.001, K.plastico(0x9aa3ab, 0.35), { r: 0.0015 })); eletricoBase(F, c, 'ducha', D, H, yB, zC + D / 2 - 0.02);
    void T; return crivo(P, K, c.T, 0, y0 - 0.0004, zC, { w: 0.115, d: 0.2, nx: 7, nz: 9 });
  };
  BUILD.economico360 = (P, c, F, D, H, yB, zC) => {
    const { K, obj } = c, m = K.plastico(c.cor || 0xf6f6f4, 0.4), y0 = yB - 0.2; F.braco(yB, -D / 2, [[0, yB, zC], [0, yB - 0.036, zC]], 0.0105, m, { raio: 0.028, tinta: true }); F.veda(0, yB - 0.037, zC, 'y', 0.0104); F.porca(m, 0, yB - 0.048, zC, 'y', 0.0106, 0.013);
    F.torno([[0, 0.06], [0.003, 0.0635], [0.014, 0.0645], [0.016, 0.062], [0.1, 0.055], [0.125, 0.045], [0.14, 0.026], [0.153, 0.018], [0.153, 0.0085], [0.005, 0.0085], [0.005, 0.057], [0, 0.0575]], m, 0, y0, zC, 'y', { seg: 28, tinta: true }); F.torno([[0, 0], [0, 0.057], [0.004, 0.057], [0.004, 0]], K.plastico(0xd8dce0, 0.4), 0, y0 + 0.0008, zC, 'y', { seg: 28 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.314; if (Math.sin(a) > 0.8) continue; P.caixa(0.004, 0.07, 0.003, Math.cos(a) * 0.0595, y0 + 0.058, zC + Math.sin(a) * 0.0595, m, { ry: -a, rz: 0, semArred: true, tinta: true }); }
    seletor(P, K, 0, y0 + 0.05, zC + 0.061, obj, 0); eletricoBase(F, c, 'economico360', D, H, yB, zC + D / 2); return crivo(P, K, c.T, 0, y0 - 0.0002, zC, { r: 0.05, n: 36 });
  };
  BUILD.cano360 = (P, c, F, D, H, yB, zC) => {
    const { K } = c, m = K.pintado(c.cor || 0xb4bac0), y0 = yB - 0.115; F.braco(yB, -D / 2, [[0, yB, zC], [0, yB - 0.05, zC]], 0.0106, m, { raio: 0.05, can: m, tinta: true }); F.veda(0, yB - 0.052, zC, 'y', 0.0104); F.porca(F.lat, 0, yB - 0.066, zC, 'y', 0.0106, 0.015);
    F.torno([[0, 0.037], [0.0015, 0.0385], [0.006, 0.0385], [0.008, 0.036], [0.03, 0.02], [0.046, 0.0145], [0.05, 0.0145], [0.05, 0.009], [0.028, 0.012], [0.004, 0.034], [0.004, 0]].concat([[0, 0]]), F.cr, 0, y0, zC, 'y', { seg: 28 }); return crivo(P, K, c.T, 0, y0 - 0.0002, zC, { r: 0.031, n: 26, furo: 0.0013 });
  };
  BUILD.plastico360 = (P, c, F, D, H, yB, zC) => {
    const { K } = c, m = K.plastico(c.cor || 0xf2f2ee, 0.45), y0 = yB - 0.1; F.braco(yB, -D / 2, [[0, yB, zC], [0, yB - 0.04, zC]], 0.0105, m, { raio: 0.035, tinta: true }); F.veda(0, yB - 0.041, zC, 'y', 0.0104); F.porca(m, 0, yB - 0.054, zC, 'y', 0.0106, 0.015);
    F.torno([[0, 0.053], [0.002, 0.055], [0.008, 0.055], [0.011, 0.052], [0.018, 0.032], [0.034, 0.018], [0.047, 0.016], [0.047, 0.009], [0.03, 0.011], [0.006, 0.05], [0.006, 0], [0, 0]], m, 0, y0, zC, 'y', { seg: 32, tinta: true }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.caixa(0.022, 0.0016, 0.0022, Math.cos(a) * 0.041, y0 + 0.0147, zC + Math.sin(a) * 0.041, m, { ry: -a, rz: -0.38, semArred: true, tinta: true }); }
    return crivo(P, K, c.T, 0, y0 - 0.0002, zC, { r: 0.046, n: 44 });
  };
  const rotula = (F, y, z, m) => { F.torno([[0, 0.0106], [0, 0.0148, 2], [0.012, 0.0148, 2], [0.012, 0.0106]], m, 0, y - 0.013, z, 'y'); F.P.esfera(0.0125, 0, y - 0.021, z, m, { seg: 18, segV: 12 }); F.torno([[0, 0.02], [0.005, 0.02], [0.016, 0.0135], [0.016, 0.0085], [0, 0.0085]], m, 0, y - 0.041, z, 'y'); };   /* porca + rótula + porca de aperto */
  BUILD.teto = (P, c, F, D, H, yB, zC) => {
    const { K } = c, m = K.pintado(c.cor || 0xccd2d8), y0 = yB - 0.097; P.caixa(0.06, 0.06, 0.008, 0, yB, -D / 2 + 0.0044, m, { r: 0.0035 }); F.braco(yB, -D / 2, [[0, yB, zC], [0, yB - 0.04, zC]], 0.0118, m, { raio: 0.022, R: 0.02, can: m, latao: true }); rotula(F, yB - 0.038, zC, m);
    P.caixa(0.3, 0.006, 0.3, 0, y0 + 0.0085, zC, m, { r: 0.0025 }); P.caixa(0.292, 0.004, 0.292, 0, y0 + 0.0045, zC, K.pintado(0xaeb5bc), { r: 0.001 }); return crivo(P, K, c.T, 0, y0 + 0.0021, zC, { w: 0.25, d: 0.25, nx: 9, nz: 9, furo: 0.0014 });
  };
  BUILD.redondo360 = (P, c, F, D, H, yB, zC) => {
    const { K } = c, m = K.pintado(c.cor || 0xccd2d8), y0 = yB - 0.101; F.braco(yB, -D / 2, [[0, yB, zC], [0, yB - 0.04, zC]], 0.0112, m, { raio: 0.045, R: 0.03, can: m, latao: true }); rotula(F, yB - 0.038, zC, m);
    F.torno([[0.002, 0.098], [0.004, 0.1], [0.009, 0.1], [0.012, 0.097], [0.017, 0.045], [0.022, 0.02], [0.022, 0.0085], [0.014, 0.0085], [0.007, 0.094], [0.002, 0.094]], m, 0, y0, zC, 'y', { seg: 44 }); F.torno([[0, 0], [0, 0.0935], [0.004, 0.0935], [0.004, 0]], K.pintado(0xaeb5bc), 0, y0 + 0.002, zC, 'y', { seg: 44 }); return crivo(P, K, c.T, 0, y0 + 0.0018, zC, { r: 0.084, n: 60, furo: 0.0014 });
  };
  BUILD.barra360 = (P, c, F, D, H) => {   /* misturador de parede com dois registros, mangueira e ducha de mão na barra deslizante */
    const { K, obj } = c, cr = K.pintado(c.cor || 0xccd2d8), zW = -D / 2, y = 1.0, zM = zW + 0.052, ap = cfg(obj).tubo === 'aparente', zc = ap ? zW + 0.021 : zW - 0.032;
    [[-1, 'quente', K.plastico(QUENTE, 0.5)], [1, 'registro', K.plastico(FRIA, 0.5)]].forEach(([s, ch, m]) => { const x = s * 0.075; F.bolsa([x, 0.82, zc], [0, -1, 0], '25', 'sold', m); F.oco([[x, 0.84, zc], [x, y - 0.02, zc]], 0.0125, 0.0108, m, { seg: 1 }); const a = F.bolsa([x, y - 0.04, zc], [0, -1, 0], '25', 'sold', m), zJ = Math.max(zW - 0.0005, zc + 0.0305), b = F.bolsa([x, y, zJ], [0, 0, 1], 'r12', 'roscaF', m, true); F.cano([a, [x, y, zc], b], 0.014, 0.0085, m, 0.016);
      F.veda(x, y, Math.max(zW, zJ), 'z', 0.0104); F.canopla(x, y, Math.max(zW, zJ), 0.0107, 0.029, cr); F.oco([[x, y, zJ - 0.016], [x, y, zM - 0.012]], 0.0104, 0.008, cr, { seg: 1 }); F.porca(cr, x, y, zM - 0.024, 'z', 0.0106, 0.012);
      P.sub(s * 0.1185, y, zM, { ry: s * Math.PI / 2, movel: { chave: ch, tipo: 'porta', eixo: 'x', angulo: Math.PI * 0.75, rotulos: s < 0 ? ['abrir a água quente', 'fechar a água quente'] : ['abrir a água fria', 'fechar a água fria'] } }, (Q) => H6().manopla(Q, K, cr, s < 0 ? 0xdc2626 : 0x1d4ed8)); });
    F.torno([[-0.118, 0], [-0.118, 0.015], [-0.114, 0.0175], [-0.03, 0.0165], [0.03, 0.0165], [0.114, 0.0175], [0.118, 0.015], [0.118, 0]], cr, 0, y, zM, 'x', { seg: 24 }); F.porca(cr, 0, y - 0.028, zM, 'y', 0.0085, 0.013);
    /* barra: dois suportes parafusados, cursor com trava e o encaixe da ducha */
    P.cil(0.0095, 0.0095, 0.66, 0, 1.5, zW + 0.045, cr, { seg: 16 }); [1.19, 1.81].forEach((yy) => { F.torno([[0, 0], [0, 0.0195], [0.003, 0.0195], [0.006, 0.011], [0.046, 0.011], [0.05, 0.0125], [0.05, 0]], cr, 0, yy, zW + 0.0003, 'z', { seg: 20 }); });
    const yS = cl(num(cfg(obj).ducha, 1.72), 1.3, 1.76); P.caixa(0.034, 0.042, 0.055, 0, yS, zW + 0.0595, K.plastico(0x9aa3ab, 0.35), { r: 0.006 }); P.cil(0.008, 0.008, 0.014, 0.024, yS, zW + 0.047, K.plastico(0x5b646d, 0.4), { rz: Math.PI / 2, seg: 14 });
    const tl = -0.35, zD = zW + 0.1; P.sub(0, yS, zD, { rx: -tl }, (Q) => { Q.torno([[0.0125, -0.012], [0.0165, -0.012], [0.0175, 0.012], [0.0135, 0.012], [0.0125, -0.012]], 0, 0, 0, K.plastico(0x9aa3ab, 0.35), { seg: 20 }); Q.torno([[0, -0.085], [0.0095, -0.085], [0.0105, -0.07], [0.012, 0], [0.0125, 0.046], [0.011, 0.058], [0, 0.06]], 0, 0, 0, cr, { seg: 18 }); Q.cil(0.0105, 0.0105, 0.016, 0, -0.09, 0, cr, { seg: 6 });
      Q.add(HP().torneado(c.T, [[0, 0.0445], [0.003, 0.0485], [0.011, 0.05], [0.017, 0.046], [0.022, 0.03], [0.024, 0], [0.004, 0], [0.004, 0.0435]], { seg: 32 }), cr, 0, 0.1, 0.018, { ry: Math.PI / 2, rz: 0 }); Q.cilDeitado(0.0433, 0.003, 'z', 0, 0.1, 0.0155, K.plastico(0xdde1e4, 0.35), { seg: 32 }); });
    const cs = Math.cos(tl), sn = Math.sin(tl), w = (yy, zz) => [0, yS + yy * cs + zz * sn, zD - yy * sn + zz * cs], pB = w(-0.1, 0);
    P.add(KIT().sanfonado(c.T, [[0, y - 0.03, zM], [0.002, y - 0.14, zM + 0.01], [0.05, y - 0.25, zM + 0.04], [0.11, y - 0.1, zM + 0.06], [0.1, y + 0.3, zM + 0.075], [0.03, pB[1] - 0.12, pB[2] + 0.035], pB], 0.0068, 0.0055), manga(c.T), 0, 0, 0);   /* mangueira de aço flexível */
    const pts = [], mt = K.plastico(0x1b2126, 0.8); for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = 0.038 * Math.sqrt((i + 0.6) / 40), X = Math.cos(a) * r, Y = 0.1 + Math.sin(a) * r, g = new c.T.CircleGeometry(0.0011, 6), q = w(Y, 0.0172); g.rotateX(-tl); P.add(g, mt, X, q[1], q[2]); pts.push([X, q[1], q[2]]); }
    pts.dir = [0, sn, cs]; return pts;
  };
  let _mg = null; const manga = (T) => _mg || (_mg = Object.assign(new T.MeshStandardMaterial({ color: 0xc3cad1, roughness: 0.35, metalness: 0.25, side: T.DoubleSide }), { userData: { odCompartilhado: true, manterTextura: true } }));
  BUILD.piscina360 = (P, c, F, D, H) => {
    const { K } = c, m = K.pintado(c.cor || 0xccd2d8), zC = 0.24, y0 = H - 0.075; const fr = K.plastico(FRIA, 0.5); F.bolsa([0, -0.03, 0], [0, -1, 0], '25', 'sold', fr); F.oco([[0, -0.01, 0], [0, 0.03, 0]], 0.0125, 0.0108, fr, { seg: 1 });   /* cano que sobe do piso, por dentro da coluna */
    P.torno([[0, 0], [0.1, 0], [0.1, 0.006], [0.094, 0.0095], [0.034, 0.0095], [0.031, 0.024], [0.0255, 0.028], [0, 0.028]], 0, 0.0003, 0, m, { seg: 36, tinta: true }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; P.cil(0.0095, 0.0095, 0.006, Math.cos(a) * 0.075, 0.0125, Math.sin(a) * 0.075, K.pintado(0x9aa3ab), { seg: 6 }); P.cil(0.0045, 0.0045, 0.012, Math.cos(a) * 0.075, 0.016, Math.sin(a) * 0.075, K.pintado(0xc9ced3), { seg: 10 }); }   /* flange com 4 chumbadores */
    F.cano([[0, 0.02, 0], [0, H - 0.015, 0], [0, H - 0.015, zC], [0, y0 + 0.02, zC]], 0.0254, 0.0236, m, 0.07, { radial: 20, tinta: true }); F.torno([[0.002, 0.1], [0.004, 0.103], [0.012, 0.103], [0.016, 0.098], [0.024, 0.04], [0.03, 0.028], [0.03, 0.0236], [0.012, 0.0236], [0.008, 0.095], [0.002, 0.096]], m, 0, y0, zC, 'y', { seg: 40, tinta: true }); F.torno([[0, 0], [0, 0.0955], [0.004, 0.0955], [0.004, 0]], K.pintado(0xaeb5bc), 0, y0 + 0.002, zC, 'y', { seg: 40 });
    const reg = (y, ch, rot) => { F.torno([[0, 0.012], [0.02, 0.0175], [0.0265, 0.0175], [0.0265, 0.0125], [0.042, 0.0125], [0.042, 0]].concat([[0, 0]]), m, 0, y, 0.006, 'z'); P.sub(0, y, 0.0475, { movel: { chave: ch, tipo: 'porta', eixo: 'z', angulo: Math.PI * 0.75, rotulos: rot } }, (Q) => H6().manopla(Q, K, m, 0x1d4ed8)); };
    reg(1.1, 'registro', ['abrir o chuveiro', 'fechar o chuveiro']); reg(0.56, 'lavapes', ['abrir o lava-pés', 'fechar o lava-pés']); F.cano([[0, 0.45, 0.022], [0, 0.45, 0.12], [0, 0.42, 0.12]], 0.0106, 0.0088, m, 0.018); F.torno([[0, 0.0115], [0, 0.0135], [0.012, 0.0135], [0.012, 0.0104]].concat([[0, 0.0088]]), m, 0, 0.415, 0.12, 'y'); F.torno([[0, 0.0106], [0, 0.017], [0.004, 0.017], [0.008, 0.0106]], m, 0, 0.45, 0.0235, 'z');
    const r = crivo(P, K, c.T, 0, y0 + 0.0018, zC, { r: 0.086, n: 60, furo: 0.0014 }); r.pes = [[0, 0.414, 0.12]]; return r;
  };

  function montar(P, c, k) {
    const D = c.D, H = c.H, o = c.obj || {}, yB = H - 0.05, d = DEF[k]; if (!HP() || !H6() || !KIT() || !HI()) { P.cil(0.08, 0.08, 0.15, 0, H - 0.2, 0, c.K.plastico(0xf4f4f2)); return; }
    const F = ferram(P, c); let zJ = null; if (!d.coluna && !d.mao) zJ = rede(F, o, k, D, H, yB);
    /* com a tubulação aparente o joelho fica à frente do azulejo: o braço nasce na boca dele */
    const D2 = zJ != null ? -2 * zJ : D, zC = -D / 2 + d.frente; c._furos376 = BUILD[k](P, c, F, d.mao || d.coluna ? D : D2, H, yB, zC);
  }

  /* ═════════════ água ═════════════ */
  const ENT = new Map(); let M3 = null;
  function mats(T) {
    if (M3 && M3.T === T) return M3; const cv = document.createElement('canvas'); cv.width = 8; cv.height = 128; const g = cv.getContext('2d'); g.clearRect(0, 0, 8, 128); let y = 0, s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; while (y < 128) { const h = 6 + rnd() * 16; g.fillStyle = 'rgba(235,247,255,' + (0.55 + rnd() * 0.45).toFixed(2) + ')'; g.fillRect(0, y, 8, h); y += h + 1 + rnd() * 5; }
    const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; const vc = document.createElement('canvas'); vc.width = vc.height = 64; const h = vc.getContext('2d'), gr = h.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); h.fillStyle = gr; h.fillRect(0, 0, 64, 64);
    const U = { odCompartilhado: true, manterTextura: true }; M3 = { T, tx, fio: new T.MeshBasicMaterial({ color: 0xe6f4ff, map: tx, transparent: true, opacity: 0.62, depthWrite: false }), gota: new T.MeshBasicMaterial({ color: 0xe6f4ff, transparent: true, opacity: 0.7, depthWrite: false }), chao: new T.MeshStandardMaterial({ color: 0xbfd9ea, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }), vapor: new T.SpriteMaterial({ map: new T.CanvasTexture(vc), color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false }) }; [M3.fio, M3.gota, M3.chao, M3.vapor].forEach((m) => Object.assign(m.userData, U)); return M3;
  }
  /** filetes: um prisma fino por furo, na parábola da gota, até o piso (y = yF). Os índices vão do crivo ao chão para a frente da água "descer". */
  function filetes3D(T, furos, dir, v0, yF, abre) {
    const nS = 9, pos = [], uv = [], idx = [], pouso = []; const cx = furos.reduce((s, p) => s + p[0], 0) / furos.length, cz = furos.reduce((s, p) => s + p[2], 0) / furos.length; let tMax = 0; const base = [];
    furos.forEach((p) => { const vx = dir[0] * v0 + (p[0] - cx) * abre, vy = dir[1] * v0, vz = dir[2] * v0 + (p[2] - cz) * abre, h = p[1] - yF, t1 = (vy + Math.sqrt(vy * vy + 19.62 * h)) / 9.81; tMax = Math.max(tMax, t1); base.push([p, vx, vy, vz, t1]); pouso.push([p[0] + vx * t1, p[2] + vz * t1]); });
    base.forEach(([p, vx, vy, vz, t1]) => { for (let i = 0; i <= nS; i++) { const t = t1 * Math.pow(i / nS, 0.8), x = p[0] + vx * t, y = p[1] + vy * t - 4.905 * t * t, z = p[2] + vz * t, r = 0.0011 * (1 - 0.35 * i / nS) + 0.0006 * (i / nS) * (i / nS); for (let j = 0; j < 3; j++) { const a = j * 2.0944; pos.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r); uv.push(j / 3 + p[0] * 40, t * 6 + (p[0] * 91 + p[2] * 57) % 1); } } });
    for (let i = 0; i < nS; i++) base.forEach((b, f) => { const a = f * (nS + 1) * 3 + i * 3; for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; idx.push(a + j, a + 3 + j, a + k, a + k, a + 3 + j, a + 3 + k); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); return { g, pouso, tMax, porAnel: base.length * 18, nS };
  }
  function criaAgua(e, furos, dir, vazao, pes) {
    const T = e.eng.THREE, M = mats(T), o = e.obj, yF = -(num(o.elevacao, 0)) + 0.003, R = new T.Group(); R.userData.semAssar = true; R.userData.semPick = true;
    const v0 = pes ? 0.9 : cl(0.9 + vazao * 0.09, 1, 2.6), F = filetes3D(T, furos, dir || [0, -1, 0], v0, yF, pes ? 0 : 1.1), fio = new T.Mesh(F.g, M.fio); fio.renderOrder = 4; R.add(fio);
    const sx = F.pouso.reduce((s, p) => s + p[0], 0) / F.pouso.length, sz = F.pouso.reduce((s, p) => s + p[1], 0) / F.pouso.length, nG = Math.min(48, F.pouso.length), gt = new T.InstancedMesh(new T.OctahedronGeometry(0.0022, 0), M.gota, nG); gt.frustumCulled = false; gt.renderOrder = 4; R.add(gt);
    const ch = new T.Mesh(new T.CircleGeometry(1, 36), M.chao); ch.rotation.x = -Math.PI / 2; ch.position.set(sx, yF + 0.0004, sz); ch.renderOrder = 3; ch.scale.setScalar(0.01); R.add(ch); const on = new T.Mesh(new T.RingGeometry(0.93, 1, 32), M.gota); on.rotation.x = -Math.PI / 2; on.position.set(sx, yF + 0.0012, sz); R.add(on);
    R.traverse((x) => { x.raycast = () => {}; x.castShadow = x.receiveShadow = false; x.userData.semPick = true; x.userData.semAssar = true; });
    return { R, F, fio, gt, ch, on, G: [...Array(nG)].map((_, i) => ({ i, t: Math.random(), v: 0 })), frente: 0, fim: 1, raio: 0.01, vap: null, sx, sz, yF };
  }
  function pontoGrupo(e) { let g = e.g; while (g.parent) g = g.parent; return g.isScene; }
  function limpaAgua(A) { if (!A) return; if (A.R.parent) A.R.parent.remove(A.R); A.F.g.dispose(); A.gt.geometry.dispose(); A.gt.dispose && A.gt.dispose(); A.ch.geometry.dispose(); A.on.geometry.dispose(); }
  const kDe = (e, ch) => { const m = e.mv[ch]; return m && m.userData.odMovel ? cl(m.userData.odMovel.k || 0, 0, 1) : 0; };
  /** o que sai agora: { q (L/min), temp (0 fria … 1 quente), pes } */
  function estado(e) {
    const o = e.obj, c = cfg(o), d = e.d, fl = HI() && HI().est.fluxo, pe = HI() && HI().est.pecas.find((p) => p.id === o.id), lig = (id) => { const p = pe && pe.portas.find((x) => x.pt.id === id); return !!(p && p.lig); }, dep = fl && fl.consumo && fl.consumo.get(o.id);
    const ag = window.Agua378 && Agua378.ap && Agua378.cfg().ativo !== false ? Agua378.ap(o.id) : null, seco = !!(ag && (ag.seca.fria || ag.seca.quente) && !(ag.est.jato > 1e-4));   /* [378ª] pediu água e ela não veio (caixa vazia, rua fechada): não cai nada */
    const tem = (id) => !seco && (lig(id) ? !!(dep && dep[id]) : !!(c.casa && !(pe && pe.portas.some((x) => x.lig)))); const kf = tem('fria') ? kDe(e, 'registro') : 0, kq = d.duas && tem('quente') ? kDe(e, 'quente') : 0, q0 = cl(num(c.vazao, d.q), 1, 25), s = d.duas ? Math.min(1, (kf + kq) * 0.62) : kf;
    let temp = d.duas ? (kf + kq > 0.02 ? kq / (kf + kq) : 0) : 0, energia = true; if (d.el) { try { energia = !window.InfraRede || !e.mapa().eletrica || !e.mapa().eletrica.ativo || InfraRede.energizado(e.mapa(), o).ok; } catch (er) { energia = true; } temp = energia ? { frio: 0, verao: 0.55, inverno: 0.95 }[c.temp] || 0 : 0; }
    return { q: q0 * s, s, temp, pes: tem('fria') ? kDe(e, 'lavapes') : 0, falta: (kDe(e, 'registro') > 0.5 || kDe(e, 'quente') > 0.5) && !(kf + kq), energia };
  }
  const TMP = { m: null };
  function anima(e, A, forca, dt, temp) {
    const T = e.eng.THREE, vel = 1 / Math.max(0.2, A.F.tMax); A.R.visible = true; if (forca > 0.03) { A.frente = Math.min(1, A.frente + dt * vel); A.fim = 0; } else { A.fim = Math.min(1, A.fim + dt * vel); }
    const a = Math.floor(A.fim * A.F.nS), b = Math.ceil(A.frente * A.F.nS); A.fio.geometry.setDrawRange(a * A.F.porAnel, Math.max(0, b - a) * A.F.porAnel); const cai = A.frente > 0.98 && A.fim < 0.98; A.fio.scale.set(1, 1, 1);
    const m4 = TMP.m || (TMP.m = new T.Matrix4()); A.G.forEach((g, i) => { g.t -= dt; if (g.t <= 0) { const p = A.F.pouso[(Math.random() * A.F.pouso.length) | 0], an = Math.random() * TAU, v = 0.2 + Math.random() * 0.7; g.on = cai; g.x = p[0]; g.z = p[1]; g.y = 0; g.vx = Math.cos(an) * v * 0.5; g.vz = Math.sin(an) * v * 0.5; g.vy = 0.5 + Math.random() * 0.8; g.t = g.vy / 4.905; } if (g.on) { g.x += g.vx * dt; g.z += g.vz * dt; g.vy -= 9.81 * dt; g.y = Math.max(0, g.y + g.vy * dt); } m4.makeTranslation(g.x || 0, g.on ? A.yF + g.y + 0.002 : -50, g.z || 0); A.gt.setMatrixAt(i, m4); }); A.gt.instanceMatrix.needsUpdate = true;
    A.raio = cai ? Math.min(0.5, A.raio + dt * 0.12 * (0.55 - A.raio)) : Math.max(0.005, A.raio - dt * 0.03); A.ch.scale.setScalar(A.raio); A.ch.visible = A.raio > 0.02; A.on.visible = cai; const f = (e.t * 1.7) % 1; A.on.scale.setScalar(0.04 + f * Math.min(0.3, A.raio)); 
    const vp = cai && temp > 0.4; if (vp && !A.vap) { A.vap = [...Array(6)].map((_, i) => { const s = new T.Sprite(mats(T).vapor); s.raycast = () => {}; s.userData.semPick = s.userData.semAssar = true; s.userData.f = i / 6; s.renderOrder = 5; A.R.add(s); return s; }); }
    if (A.vap) A.vap.forEach((s, i) => { s.visible = vp; if (!vp) return; const f2 = (e.t * 0.16 + s.userData.f) % 1; s.position.set(A.sx + Math.sin(i * 2.3 + e.t * 0.4) * 0.16, A.yF + 0.3 + f2 * 1.9, A.sz + Math.cos(i * 1.7 + e.t * 0.3) * 0.13); s.scale.setScalar((0.25 + f2 * 0.55) * Math.sin(f2 * Math.PI) * (0.6 + temp * 0.5)); });
    return A.fim < 1 || A.raio > 0.006;
  }
  function quadro(dt) {
    if (!ENT.size) return; dt = Math.min(0.1, dt || 0.016); let vol = 0; const V = V3();
    ENT.forEach((e, id) => {
      if (!e.eng || V._engine !== e.eng || !e.eng._group) { soltar(e); ENT.delete(id); return; } e.t += dt; const s = e.s = estado(e), abre = s.s > 0.03;
      if (!abre && !e.A && !(s.pes > 0.03) && !e.B) return;
      if (!pontoGrupo(e)) return; const pai = (k) => { if (!e[k].R.parent) e.eng.scene.add(e[k].R); e.g.updateWorldMatrix(true, false); e[k].R.position.setFromMatrixPosition(e.g.matrixWorld); e[k].R.quaternion.setFromRotationMatrix(e.g.matrixWorld); };
      if (abre && !e.A && e.furos && e.furos.length) { e.q = s.q; e.A = criaAgua(e, e.furos, e.furos.dir ? [0, e.furos.dir[1], e.furos.dir[2]] : null, s.q); } if (e.A) { pai('A'); if (!anima(e, e.A, s.s, dt, s.temp)) { limpaAgua(e.A); e.A = null; } }
      if (s.pes > 0.03 && !e.B && e.furos.pes) e.B = criaAgua(e, e.furos.pes.concat(e.furos.pes.map((p) => [p[0] + 0.003, p[1], p[2]]), e.furos.pes.map((p) => [p[0] - 0.003, p[1], p[2]])), null, 6, true); if (e.B) { pai('B'); if (!anima(e, e.B, s.pes, dt, 0)) { limpaAgua(e.B); e.B = null; } }
      if ((e.A || e.B) && cfg(e.obj).som !== false && V._camera) { if (window.Acess376) Acess376.cont('ch:' + e.obj.id, e.obj, { rotulo: 'água do chuveiro', cat: 'agua', forca: 0.7 }); const p = e.g.matrixWorld.elements, d = Math.hypot(p[12] - V._camera.x, p[14] - V._camera.z, p[13] + 1 - V._camera.y); vol = Math.max(vol, Math.max(e.A && e.A.fim < 1 ? 0.2 + s.q * 0.02 : 0, e.B && e.B.fim < 1 ? 0.12 : 0) * cl(1 - d / 9, 0, 1) / (1 + d * 0.35)); }
    });
    if (M3) M3.tx.offset.y -= dt * 6; som(vol);
  }
  const soltar = (e) => { limpaAgua(e.A); limpaAgua(e.B); e.A = e.B = null; };
  let AC = null; function som(v) {
    if (!AC && v > 0.01) { try { const X = window.AudioContext || window.webkitAudioContext, a = new X(), n = a.sampleRate * 2, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.75 + 0.25 * Math.sin(i * 0.0007)); const s = a.createBufferSource(); s.buffer = b; s.loop = true; const h = a.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 900; const l = a.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 6500; const g = a.createGain(); g.gain.value = 0; s.connect(h); h.connect(l); l.connect(g); g.connect(a.destination); s.start(); AC = { a, g, v: 0 }; } catch (e) { AC = { v: 0 }; } }
    if (AC && AC.g && Math.abs(AC.v - v) > 0.004) { AC.v = v; AC.g.gain.setTargetAtTime(v, AC.a.currentTime, 0.12); if (v > 0 && AC.a.state === 'suspended') AC.a.resume().catch(() => {}); if (!v) setTimeout(() => { if (AC.v === 0 && AC.a.state === 'running') AC.a.suspend().catch(() => {}); }, 900); }
  }
  function depois(g, c) {
    if (c.wf || !c.engine || c.engine._estudio3d || !c.obj || !c.obj.id) return; const ant = ENT.get(c.obj.id); if (ant) soltar(ant); const mv = {}; g.traverse((x) => { const m = x.userData && x.userData.odMovel; if (m) mv[m.chave] = x; });
    ENT.set(c.obj.id, { obj: c.obj, g, eng: c.engine, d: DEF[mdl(c.obj)], furos: c._furos376 || [], mv, t: 0, A: null, B: null, mapa: () => (V3() && V3()._map) || {} });
  }

  /* ═════════════ painel ═════════════ */
  function painel(o) {
    const k = mdl(o), d = DEF[k]; if (!d) return ''; const c = cfg(o), pe = HI() && HI().est.pecas.find((p) => p.id === o.id), lig = !!(pe && pe.portas.some((p) => p.lig)), op = (v, l) => l.map((x) => '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>').join(''), P = portas(o);
    return '<div class="map-panel-section ch376"><div class="map-panel-section-title">🚿 Chuveiro</div>'
      + '<label class="map-panel-field"' + (d.coluna ? ' style="opacity:.45" title="A coluna recebe a água pelo piso"' : '') + '><span>Tubulação</span><select data-c="tubo"' + (d.coluna ? ' disabled' : '') + '>' + op(c.tubo, [['embutida', 'Embutida na parede'], ['aparente', 'Aparente, com abraçadeiras']].concat(d.mao ? [] : [['braco', 'Só o braço (monto o resto com as peças)']])) + '</select></label>'
      + '<label class="map-panel-field"' + (d.el ? '' : ' style="opacity:.45" title="Só nos chuveiros elétricos"') + '><span>Temperatura</span><select data-c="temp"' + (d.el ? '' : ' disabled') + '>' + op(c.temp, [['frio', 'Desligado (fria)'], ['verao', 'Verão (morna)'], ['inverno', 'Inverno (quente)']]) + '</select></label>'
      + '<label class="map-panel-field"><span>Vazão: <b data-v>' + String(num(c.vazao, d.q)).replace('.', ',') + '</b> L/min</span><input type="range" min="2" max="25" step="0.5" value="' + num(c.vazao, d.q) + '" data-c="vazao"></label>'
      + (d.mao ? '<label class="map-panel-field"><span>Altura da ducha na barra (m)</span><input type="number" min="1.3" max="1.76" step="0.02" value="' + num(c.ducha, 1.72) + '" data-c="ducha"></label>' : '')
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12px;margin:4px 0' + (lig ? ';opacity:.45' : '') + '"><input type="checkbox" data-c="casa"' + (c.casa ? ' checked' : '') + (lig ? ' disabled' : '') + '> Usar a rede de água da casa (sem tubos no mapa)</label><label style="display:flex;gap:6px;align-items:center;font-size:12px;margin:4px 0"><input type="checkbox" data-c="som"' + (c.som ? ' checked' : '') + '> Som da água</label>'
      + '<div style="font-size:11.5px;line-height:1.5;opacity:.9">' + (pe ? pe.portas.map((p) => (p.lig ? '🟢 ' : p.inc ? '🔴 ' : '🟠 ') + (p.pt.id === 'quente' ? 'Água quente' : 'Água fria') + ' (' + HI().rotDN(p.pt.dn) + '): ' + (p.lig ? 'ligada a ' + String(p.lig.peca.nome).slice(0, 50).replace(/</g, '&lt;') : p.inc ? 'bitola diferente encostada' : 'livre')).join('<br>') : (P.portas.length > 1 ? 'Dois pontos de água (quente e fria), ' : 'Um ponto de água, ') + HI().rotDN(P.portas[0].dn) + '.') + '</div>'
      + '<button type="button" class="btn secondary sm" data-m style="margin-top:5px"' + (lig || c.tubo === 'braco' ? ' disabled title="' + (lig ? 'Já está ligado à tubulação' : 'Com só o braço, monte com joelho LR, tubos e registro') + '"' : ' title="Acrescenta ao mapa cano, joelho e ponto de água com registro, já encaixados"') + '>🔧 Pôr os canos até um ponto de água</button><div style="font-size:11.5px;opacity:.75;margin-top:4px">No 3D: E no registro abre a água' + (d.el ? '; E na chave de temperatura troca frio, verão e inverno' : '') + '.</div></div>';
  }
  function ligaPainel(panel, o, ctx, salvar) {
    const b = panel.querySelector('.ch376'); if (!b) return; b.addEventListener('input', (e) => { if (e.target.dataset.c === 'vazao') b.querySelector('[data-v]').textContent = e.target.value.replace('.', ','); });
    b.addEventListener('change', (e) => { const k = e.target.dataset.c; if (!k) return; const v = Object.assign({}, o.chuv376 || {}); v[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'select-one' ? e.target.value : +e.target.value; salvar({ chuv376: v }); });
    b.querySelector('[data-m]').addEventListener('click', () => porCanos(o));
  }
  /** acrescenta cano + joelho + ponto de água para cada entrada do chuveiro, já na posição de encaixe */
  async function porCanos(o) {
    const h = HI(), m = (V3() && V3()._map && document.body.classList.contains('view3d-aberto') ? V3()._map : (window.MapView && MapView._map)); if (!m || !h) return; const P = portas(o), ps = h.poseDe(o), rad = ps.ry, cs = Math.cos(rad), sn = Math.sin(rad), W = (p) => [ps.x + p[0] * cs + p[2] * sn, ps.y + p[1], ps.z - p[0] * sn + p[2] * cs], novos = [];
    const add = (modelo, mais, ang, alvoLocal, porta) => { const n = Object.assign({ id: 'hid' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), tipo: 'hidraulica364', modelo, forma: 'retangulo', angulo: ang, piso: o.piso || 0, layerId: o.layerId, itemIds: [], cor: '#7a4a2a' }, mais), f = h.forma(n), q = f.portas.find((x) => x.id === porta), r = -ang, c2 = Math.cos(r), s2 = Math.sin(r), w = alvoLocal; n.largura = +f.W.toFixed(4); n.profundidade = +f.D.toFixed(4); if (modelo !== 'tubo_vertical') n.altura = +f.H.toFixed(4); n.x = +(w[0] - (q.p[0] * c2 + q.p[2] * s2)).toFixed(5); n.y = +(w[2] - (-q.p[0] * s2 + q.p[2] * c2)).toFixed(5); n.elevacao = +(w[1] - q.p[1]).toFixed(5); n._elevAuto = false; novos.push(n); const o2 = f.portas.find((x) => x.id !== porta); return o2 && [n.x + o2.p[0] * c2 + o2.p[2] * s2, n.elevacao + o2.p[1], n.y - o2.p[0] * s2 + o2.p[2] * c2]; };
    P.portas.forEach((pt) => {   /* desce até 45 cm do piso (a coluna de área externa vem por baixo do piso) */
      const linha = pt.id === 'quente' ? 'quente' : 'fria', a = o.angulo || 0; let w = W(pt.p); const desce = DEF[mdl(o)].coluna ? 0.12 : pt.p[1] - 0.45;
      w = add('tubo_vertical', { dn364: '25', linha364: linha, altura: +desce.toFixed(3) }, a, w, 'b'); w = add('joelho90', { dn364: '25', linha364: linha, pos364: 'vi' }, a + Math.PI, w, 'a'); add('ponto_agua', { dn364: '25', linha364: linha, nome: linha === 'quente' ? 'Ponto de água quente' : 'Ponto de água fria' }, a, w, 'a'); });
    try { m.objects.push(...novos); if (V3() && V3()._map === m && V3()._engine) novos.forEach((n) => { try { V3()._engine.rebuildObjectIncremental(n); } catch (e) { /* ignora */ } }); await h.gravar('🔧 Canos do chuveiro', novos); novos.forEach(h.marcarPose); Utils.toast('🔧 Canos e ponto de água postos. Abra o registro do ponto de água e o do chuveiro (E).', { duration: 4200 }); } catch (e) { console.warn('[Chuveiros376]', e); }
    return novos;
  }

  /* ═════════════ instalação ═════════════ */
  function instalar() {
    const d = OD() && OD().REG && OD().REG[TIPO]; if (!d || !d._c360 || !HP() || !H6() || !HI() || !KIT()) return false; if (d._c376) return true; d._c376 = true;
    Object.keys(DEF).forEach((k) => { const m = d.modelos[k]; if (!m) return; m.build = (P, c) => montar(P, c, k); m.depois = depois; m.semProto353 = true; m.info = (DEF[k].el ? DEF[k].el.toLocaleString('pt-BR') + ' W · ' : '') + 'Registro (E) com água; ponto de encaixe para a tubulação (' + (DEF[k].duas ? 'quente e fria' : 'fria') + ')'; });
    Object.assign(d.modelos.teto, { d: 0.6 }); d.modelos.piscina360.d = 0.4; const p0 = d.painelExtra, w0 = d.wireExtra; d.painelExtra = function (o) { return (p0 ? p0.apply(this, arguments) || '' : '') + painel(o); }; d.wireExtra = function (p, o, ctx, s) { if (w0) w0.apply(this, arguments); ligaPainel(p, o, ctx, s); };
    HI().externos[TIPO] = portas;
    HI().est.raloMolhado = (pc) => { for (const e of ENT.values()) if (e.A && e.A.frente > 0.98 && e.A.fim < 1 && e.g) { const m = e.g.matrixWorld.elements; if (Math.hypot(m[12] - pc.ps.x, m[14] - pc.ps.z) < 1.6 && Math.abs(m[13] - pc.ps.y) < 1) return true; } return false; };
    const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) E.porQuadro.push((dt) => { try { quadro(dt); } catch (er) { console.warn('[Chuveiros376]', er); ENT.clear(); } });
    const I = window.Interacao; if (I && I.registrar) I.registrar({ id: 'chuv376-temp', prioridade: 30, alvo(m, view) { const o = m && m.obj; if (!o || o.tipo !== TIPO || !DEF[mdl(o)] || !DEF[mdl(o)].el || m.dist > 2.6) return null; let x = m.object || m.malha || m.mesh, s = m.parte === 'seletor376'; while (x && !s) { s = x.userData && x.userData.parte === 'seletor376'; x = x.parent; } if (!s) return null; const L = ['frio', 'verao', 'inverno'], n = L[(L.indexOf(cfg(o).temp) + 1) % 3]; return { rotulo: 'passar a chave para ' + { frio: 'desligado (água fria)', verao: 'verão (morna)', inverno: 'inverno (quente)' }[n], executar: () => { o.chuv376 = Object.assign({}, o.chuv376 || {}, { temp: n }); const v = view || V3(); v._engine.rebuildObjectIncremental(o); if (window.DB) DB.saveMap(v._map); } }; } });
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  window.Chuveiros376 = { DEF, portas, montar, porCanos, estado: (id) => { const e = ENT.get(id); return e ? estado(e) : null; }, vazaoDe: (id) => { const e = ENT.get(id); return e && e.s ? e.s.q + (e.s.pes > 0.03 ? 6 : 0) : 0; }, ENT };
})();
