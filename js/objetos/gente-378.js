/* js/objetos/gente-378.js — [378ª] GENTE COM OSSOS: pedestres e palhaços de circo (window.Gente378).
 *
 * Pedido (verbatim): "Em objetos como o 'corcunda' (3 versões), que não tiverem animações ou não forem muito realistas, faça animações com ossos
 *   (para dar articulações), torne realista com movimentação e interações convincentes e realistas."
 *   "As animações devem funcionar independente de nível de detalhe."
 *
 * CAUSA de parecerem bonecos de montar: o pedestre eram 9 caixas com as pernas e os braços girando retos (sem joelho nem cotovelo), e o palhaço, cones
 *   e cilindros com o pescoço solto e só um braço que mexia. Agora são corpos de pele única (js/core/escultor-377.js) com 57 ossos, que andam com o pé
 *   plantado no chão, respiram, piscam, trocam o peso de perna e olham para quem chega (js/objetos/corcunda-377-gestos.js, com o passo sem mancar).
 * NÍVEIS: de perto a malha fina (cabeça e mãos detalhadas); de longe uma malha com ~1/6 dos triângulos, presa aos MESMOS ossos: o movimento é igual.
 *
 * Medidas do corpo: 1,36 de altura no espaço de repouso (escala aplicada na montagem). Frente = +z; esquerda = +x.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, AB = 0.5236, X = () => window.Escultor377, ALT = 1.36, HS = 0.84;
  const LADOS = [['E', 1], ['D', -1]], LEQUE = [0.24, 0.08, -0.08, -0.27], cl = (v, a, b) => Math.max(a, Math.min(b, v)), su = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const vet = (a, k, b, j, c, l) => [a[0] * k + (b ? b[0] * j : 0) + (c ? c[0] * l : 0), a[1] * k + (b ? b[1] * j : 0) + (c ? c[1] * l : 0), a[2] * k + (b ? b[2] * j : 0) + (c ? c[2] * l : 0)], som = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const ru = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };

  /* ─────────── quem é quem ─────────── */
  const PESSOAS = {
    azul: { camisa: 0x2f62c4, calca: 0x2b3548, pele: 0x6d4630, pele2: 0x573524, cabelo: 0x17120f, corte: 'raspado', sapato: 0xe8e8e6, sola: 0xffffff, manga: 'curta' },
    amarela: { camisa: 0xe3b22c, calca: 0x2f3a5c, pele: 0xe2b394, pele2: 0xcc9478, cabelo: 0x5a3820, corte: 'longo', sapato: 0x3a2a22, sola: 0x1f1814, manga: 'curta', mulher: true, saia: true },
    branca: { camisa: 0xf1f0ea, calca: 0x6a5b48, pele: 0xd9a684, pele2: 0xc08664, cabelo: 0x9a9a98, corte: 'curto', sapato: 0x4a2f1e, sola: 0x20140c, manga: 'longa', bigode: true },
    verde: { camisa: 0x2f8a4e, calca: 0x3f5a86, pele: 0xc98d68, pele2: 0xae7350, cabelo: 0x241912, corte: 'curto', sapato: 0x2b2f36, sola: 0xe5e5e5, manga: 'curta', barba: true },
    vermelha: { camisa: 0xc02f34, calca: 0x23262d, pele: 0xa9714f, pele2: 0x8e5a3d, cabelo: 0x1a1210, corte: 'rabo', sapato: 0xf0f0f0, sola: 0xffffff, manga: 'longa', mulher: true },
    augusto: { palhaco: 'augusto', camisa: 0xf4f4f0, calca: 0x2458c8, pele: 0xf0c39c, pele2: 0xe2a57e, cabelo: 0xf26a1b, corte: 'tufos', sapato: 0xb91c1c, sola: 0x3a0c0c, manga: 'longa', luva: 0xf8fafc },
    branco: { palhaco: 'branco', camisa: 0xf1f5f9, calca: 0xf1f5f9, pele: 0xf7f7f5, pele2: 0xeeeae6, cabelo: 0x111111, corte: 'touca', sapato: 0xf8fafc, sola: 0x9ca3af, manga: 'longa', luva: 0xffffff },
  };

  function corpo(c, q, longe) {
    const E = X(), mu = !!q.mulher, aug = q.palhaco === 'augusto', bra = q.palhaco === 'branco', pal = !!q.palhaco, PELE = q.pele, PELE2 = q.pele2, CAM = q.camisa, CAL = q.calca, MAO = q.luva || PELE, folga = aug ? 1.22 : bra ? 1.1 : 1;
    /* ─── ossos (os mesmos nomes do corcunda: o andar e os gestos servem aos dois) ─── */
    const J = (n, p, x, y, z) => c.junta(n, p, x, y, z); J('pelve', null, 0, 0.74, 0); J('coluna', 'pelve', 0, 0.83, 0); J('peito', 'coluna', 0, 0.955, 0); J('caixa', 'peito', 0, 0.99, 0); J('barriga', 'coluna', 0, 0.87, 0.01); J('pescoco', 'peito', 0, 1.112, -0.006); J('cabeca', 'pescoco', 0, 1.17, 0.008); J('mandibula', 'cabeca', 0, 1.214, 0.03);
    const cy = 1.262, OL = { E: [0.0305, 1.266, 0.0795], D: [-0.0305, 1.266, 0.0795] }, OR = 0.0126; LADOS.forEach(([L]) => { J('olho' + L, 'cabeca', ...OL[L]); J('palp' + L, 'cabeca', ...OL[L]); });
    const G = {}, lo = mu ? 0.134 : 0.15; LADOS.forEach(([L, s]) => {
      const d = [Math.sin(AB) * s, -Math.cos(AB), 0], n = [-Math.cos(AB) * s, -Math.sin(AB), 0], w = [0, 0, 1], om = [lo * s, 1.072, -0.004], co = som(om, vet(d, 0.245)), pu = som(co, vet(d, 0.215)); G[L] = { d, n, w, om, co, pu, ded: [] };
      J('clavicula' + L, 'peito', 0.03 * s, 1.08, 0.02); J('ombro' + L, 'clavicula' + L, ...om); J('cotovelo' + L, 'ombro' + L, ...co); J('mao' + L, 'cotovelo' + L, ...pu);
      for (let i = 0; i < 4; i++) { const z0 = (0.031 - i * 0.0205) * HS, f = LEQUE[i], df = [d[0] * Math.cos(f), d[1] * Math.cos(f), Math.sin(f)], a = som(pu, som(vet(d, (0.088 - Math.abs(i - 1.2) * 0.005) * HS), [0, 0, z0])), lf = [0.041, 0.045, 0.042, 0.034][i] * HS, b = som(a, vet(df, lf)), e = som(b, vet(df, lf * 0.86)); G[L].ded.push([a, b, e, df]); J('d' + i + 'a' + L, 'mao' + L, ...a); J('d' + i + 'b' + L, 'd' + i + 'a' + L, ...b); }
      const p0 = som(pu, som(vet(d, 0.022 * HS, n, 0.006), [0, 0, 0.026 * HS])), p1 = som(pu, som(vet(d, 0.05 * HS, n, 0.012), [0, 0, 0.054 * HS])), p2 = som(pu, som(vet(d, 0.083 * HS, n, 0.016), [0, 0, 0.068 * HS])); G[L].pol = [p0, p1, p2]; J('p0' + L, 'mao' + L, ...p0); J('p1' + L, 'p0' + L, ...p1);
      J('quadril' + L, 'pelve', 0.098 * s, 0.7, 0); J('joelho' + L, 'quadril' + L, 0.1 * s, 0.385, 0.012); J('pe' + L, 'joelho' + L, 0.1 * s, 0.075, -0.008); J('ponta' + L, 'pe' + L, 0.104 * s, 0.028, 0.095);
    });
    /* ─── tronco ─── */
    const fz = folga; c.elip('pelve', [0, 0.752, -0.006], [(mu ? 0.152 : 0.14) * fz, 0.088, (mu ? 0.112 : 0.104) * fz], { cor: CAL }); LADOS.forEach(([, s]) => c.elip('pelve', [0.066 * s, 0.722, -0.052], [0.072, 0.066, 0.058], { cor: CAL, k: 0.05 }));
    c.elip('barriga', [0, 0.862, 0.008], [(mu ? 0.11 : 0.126) * fz, 0.112, (mu ? 0.088 : 0.1) * (aug ? 1.34 : fz)], { cor: CAM, k: 0.08 }); c.elip('caixa', [0, 0.998, 0], [(mu ? 0.126 : 0.146) * fz, 0.13, (mu ? 0.094 : 0.106) * fz], { cor: CAM, k: 0.09 });
    c.cone('peito', [-lo * 0.74, 1.076, -0.008], [lo * 0.74, 1.076, -0.008], 0.046, 0.046, { cor: CAM, k: 0.06 }); c.elip('caixa', [0, 1.03, -0.05], [0.112, 0.1, 0.056], { cor: CAM, k: 0.06 });
    LADOS.forEach(([, s]) => (mu ? c.elip('caixa', [0.058 * s, 0.995, 0.074], [0.052, 0.05, 0.046], { cor: CAM, k: 0.035 }) : c.elip('caixa', [0.06 * s, 1.026, 0.062], [0.064, 0.046, 0.036], { cor: CAM, k: 0.05 })));
    c.cone('pescoco', [0, 1.09, -0.012], [0, 1.192, 0.012], mu ? 0.041 : 0.049, mu ? 0.036 : 0.043, { cor: PELE, k: 0.026 }); LADOS.forEach(([, s]) => c.cone('peito', [0.02 * s, 1.128, -0.024], [0.11 * s, 1.09, -0.012], 0.034, 0.03, { cor: CAM, k: 0.03 }));
    /* ─── cabeça ─── */
    const cab = 'cabeca'; c.elip(cab, [0, cy + 0.018, -0.004], [0.0725, 0.08, 0.088], { cor: PELE, k: 0.03 }); c.elip(cab, [0, cy - 0.016, 0.03], [0.0575, 0.058, 0.054], { cor: PELE, k: 0.028 }); c.elip('mandibula', [0, 1.205, 0.038], [mu ? 0.042 : 0.047, 0.026, 0.041], { cor: PELE, k: 0.024 }); c.elip('mandibula', [0, 1.19, 0.067], [mu ? 0.014 : 0.019, 0.0125, 0.0125], { cor: PELE, k: 0.014 });
    if (q.corte !== 'touca' && q.corte !== 'raspado' && !aug) c.elip(cab, [0, cy + 0.027, -0.013], q.corte === 'curto' ? [0.0765, 0.0805, 0.0885] : [0.078, 0.082, 0.0905], { cor: q.cabelo, k: 0.008 });   /* volume do cabelo */
    LADOS.forEach(([L, s]) => { c.elip(cab, [0.037 * s, 1.238, 0.062], [0.02, 0.017, 0.017], { cor: PELE, k: 0.02 }); c.elip(cab, [0.0735 * s, 1.252, -0.004], [0.0075, 0.021, 0.0135], { cor: PELE2, k: 0.006, rot: [0.12, -0.35 * s, 0] }); c.elip(cab, [OL[L][0], OL[L][1], OL[L][2] + 0.013], [0.0165, 0.0102, 0.022], { neg: true, k: 0.006 }); c.cone(cab, [0.046 * s, 1.284, 0.074], [0.012 * s, 1.283, 0.086], 0.008, 0.0085, { cor: PELE, k: 0.014 }); });
    c.cone(cab, [0, 1.274, 0.0815], [0, 1.2405, mu ? 0.0965 : 0.099], 0.0062, mu ? 0.0082 : 0.0098, { cor: PELE, k: 0.012 }); LADOS.forEach(([, s]) => c.elip(cab, [(mu ? 0.0075 : 0.0088) * s, 1.2368, 0.0925], [0.0064, 0.0056, 0.0075], { cor: PELE2, k: 0.006 }));
    const LAB = pal ? 0xc81e1e : E.rgb(PELE).map((v, i) => v + ([0.66, 0.24, 0.22][i] - v) * (mu ? 0.55 : 0.34)); c.elip(cab, [0, 1.2145, 0.0835], [mu ? 0.0195 : 0.0215, mu ? 0.0052 : 0.0044, 0.0074], { cor: LAB, k: 0.008 }); c.elip('mandibula', [0, 1.206, 0.0815], [0.0175, 0.0054, 0.0074], { cor: LAB, k: 0.008 }); if (!longe) c.elip(cab, [0, 1.2102, 0.0915], [0.0215, 0.0014, 0.0075], { neg: true, k: 0.003 });
    /* ─── braços e mãos ─── */
    LADOS.forEach(([L, s]) => {
      const g = G[L], m = 'braco' + L, R = mu ? 0.86 : 1, F = pal ? 1.28 : 1; c.membro(m, g.om, 0.15, 0.045); c.elip('ombro' + L, [lo * s * 0.97, 1.071, -0.004], [0.043 * R, 0.05 * R, 0.046 * R], { cor: CAM, m, pesos: [['clavicula' + L, 0.45], ['ombro' + L, 0.55]] }); c.cone('ombro' + L, som(g.om, vet(g.d, 0.02)), g.co, 0.0425 * R * F, 0.0355 * R * F, { cor: CAM, m, k: 0.04 }); c.elip('ombro' + L, som(g.om, som(vet(g.d, 0.13), [0, 0, 0.012])), [0.036 * R, 0.066, 0.034 * R], { cor: CAM, m, k: 0.03, rot: [0, 0, AB * s] });
      c.cone('cotovelo' + L, g.co, g.pu, 0.0355 * R * F, 0.0225 * R * (pal ? 1.7 : 1), { cor: PELE, m, k: 0.026 }); c.elip('cotovelo' + L, som(g.co, som(vet(g.d, 0.06), [0, 0, 0.008])), [0.034 * R, 0.066, 0.034 * R], { cor: PELE, m, k: 0.026, rot: [0, 0, AB * s] });
      const h = HS * (mu ? 0.93 : 1) * (aug ? 1.12 : 1); if (longe) { c.elip('mao' + L, som(g.pu, vet(g.d, 0.055 * h)), [0.018 * h, 0.062 * h, 0.038 * h], { cor: MAO, m, k: 0.012, rot: [0, 0, AB * s] }); c.cone('p0' + L, g.pol[0], g.pol[2], 0.013 * h, 0.01 * h, { cor: MAO, m, k: 0.01 }); return; }
      c.cone('mao' + L, som(g.pu, vet(g.d, -0.03)), som(g.pu, vet(g.d, 0.026)), 0.0225 * h / HS, 0.0245 * h / HS, { cor: MAO, m, k: 0.018, ach: [...g.n, 1.3], pesos: [['mao' + L, 0.55], ['cotovelo' + L, 0.45]], mist: 0.026 });
      c.elip('mao' + L, som(g.pu, som(vet(g.d, 0.053 * h, g.n, 0.002), [0, 0, 0.001])), [0.0165 * h, 0.048 * h, 0.039 * h], { cor: MAO, m, k: 0.012, rot: [0, 0, AB * s] }); c.elip('mao' + L, som(g.pu, som(vet(g.d, 0.045 * h, g.n, 0.011), [0, 0, 0.024 * h])), [0.013 * h, 0.03 * h, 0.0165 * h], { cor: MAO, m, k: 0.01, rot: [0, 0, AB * s] }); c.elip('mao' + L, som(g.pu, som(vet(g.d, 0.048 * h, g.n, 0.009), [0, 0, -0.024 * h])), [0.0115 * h, 0.032 * h, 0.0125 * h], { cor: MAO, m, k: 0.01, rot: [0, 0, AB * s] });
      g.ded.forEach(([a, b, e], i) => { const r = [0.0102, 0.0106, 0.0101, 0.0088][i] * h * (mu ? 0.92 : 1), o = { cor: MAO, m, k: 0.005, mist: 0.0042 }; c.cone('mao' + L, som(g.pu, som(vet(g.d, 0.03 * h, g.n, -0.004), [0, 0, (a[2] - g.pu[2]) * 0.72])), som(a, vet(g.n, -0.002)), 0.0105 * h, r * 1.08, { cor: MAO, m, k: 0.009, mist: 0.006 }); c.cone('d' + i + 'a' + L, a, b, r, r * 0.95, o); c.cone('d' + i + 'b' + L, b, e, r * 0.95, r * 0.8, Object.assign({}, o, { k: 0.003 })); });
      const [p0, p1, p2] = g.pol; c.cone('p0' + L, p0, p1, 0.0155 * h, 0.012 * h, { cor: MAO, m, k: 0.011, mist: 0.011 }); c.cone('p1' + L, p1, p2, 0.0118 * h, 0.0095 * h, { cor: MAO, m, k: 0.004, mist: 0.006 });
      const mn = [Math.min(g.pu[0], g.pu[0] + s * 0.12) - 0.04, g.pu[1] - 0.18, g.pu[2] - 0.065], mx = [Math.max(g.pu[0], g.pu[0] + s * 0.12) + 0.04, g.pu[1] + 0.012, g.pu[2] + 0.085]; c.zona(mn, mx, 0.0082);
    });
    /* ─── pernas e pés ─── */
    const largo = aug ? 1.5 : bra ? 1.34 : 1, perna = q.saia ? PELE : CAL; LADOS.forEach(([L, s]) => {
      const m = 'perna' + L, h = [0.082 * s, 0.7, -0.004], j = [0.1 * s, 0.385, 0.012], t = [0.1 * s, 0.075, -0.008]; c.membro(m, h, 0.16, 0.055); c.cone('quadril' + L, [h[0], 0.69, -0.004], j, 0.081 * (aug ? 1.18 : 1), 0.053 * largo, { cor: perna, m }); c.elip('quadril' + L, [0.088 * s, 0.57, 0.018], [0.06, 0.1, 0.048], { cor: perna, m, k: 0.04 }); c.elip('joelho' + L, [0.1 * s, 0.39, 0.036], [0.033, 0.036, 0.025], { cor: perna, m, k: 0.024, pesos: [['quadril' + L, 0.5], ['joelho' + L, 0.5]] });
      const bainha = q.saia ? 0.033 : 0.046 * (aug ? 1.75 : bra ? 1.4 : 1); c.cone('joelho' + L, j, [t[0], pal ? 0.105 : 0.1, t[2]], 0.05 * largo, bainha, { cor: perna, m }); c.elip('joelho' + L, [0.1 * s, 0.28, -0.02], [0.04 * largo, 0.08, 0.036 * largo], { cor: perna, m, k: 0.03 });
      const o = { cor: q.sapato, m, k: 0.026 }, cx = t[0]; c.cone('pe' + L, [cx, 0.105, -0.006], [cx, 0.05, -0.014], 0.035, 0.036, o); c.elip('pe' + L, [cx, 0.034, -0.032], [0.034, 0.034, 0.038], o);
      if (aug) { c.cone('pe' + L, [cx, 0.05, 0.0], [cx + 0.006 * s, 0.045, 0.11], 0.044, 0.052, o); c.elip('ponta' + L, [cx + 0.012 * s, 0.05, 0.185], [0.068, 0.05, 0.085], o); }
      else { c.cone('pe' + L, [cx, 0.048, 0.008], [cx + 0.003 * s, 0.033, 0.078], 0.036, 0.032, Object.assign({}, o, { ach: [0, 1, 0, 1.12] })); c.elip('ponta' + L, [cx + 0.005 * s, 0.029, 0.108], [0.037, 0.028, 0.044], o); }
    });
    if (!longe) { c.zona([-0.1, 1.172, -0.1], [0.1, 1.36, 0.14], 0.0088); c.zona([-0.036, 1.193, 0.056], [0.036, 1.231, 0.118], 0.0049); }
    /* ─── cores finas: manga, calça, sola, listras e xadrez, pintura do rosto ─── */
    const K = (h) => E.rgb(h), kCam = K(CAM), kPele = K(PELE), kCal = K(CAL), kSola = K(q.sola), kSap = K(q.sapato), kMao = K(MAO), corte = q.manga === 'curta' ? 0.62 : 1.9, kBarba = K(q.cabelo), VM = K(0xd32f2f), AM = K(0xf7c81e), BR = K(0xfbfbf8), AZ = K(0xa9c0e6);
    c.tinta = (p, k) => {
      let [r, g, b] = k; const os = p.osso, f = 0.96 + 0.07 * ru(Math.round(p.x * 90), Math.round(p.y * 90), Math.round(p.z * 90)), L = os.slice(-1), usa = (v) => { r = v[0]; g = v[1]; b = v[2]; };
      if (/^(ombro|cotovelo|clavicula)/.test(os) && G[L]) { const a = G[L], t = ((p.x - a.om[0]) * a.d[0] + (p.y - a.om[1]) * a.d[1]) / 0.245; if (t < corte) { usa(kCam); if (aug) usa(Math.floor(t * 5.2 + 40) % 2 ? VM : BR); } else usa(pal ? kMao : kPele); }
      else if (/^mao/.test(os)) usa(kMao);
      else if (/^(caixa|peito|barriga|coluna)$/.test(os) && p.y < 1.1) { if (aug) { const u = Math.atan2(p.x, p.z) / TAU * 18; usa(Math.floor(u + 40.5) % 2 ? VM : BR); } else usa(kCam); if (p.y < 0.772) usa(kCal); }
      if (/^(pelve|quadril|joelho|barriga)/.test(os) && p.y < (aug ? 0.83 : 0.772) && !q.saia || q.saia && os === 'pelve') { usa(kCal); if (aug) { const cx = p.y < 0.68 ? (p.x > 0 ? 0.1 : -0.1) : 0, u = Math.atan2(p.x - cx, p.z) * (p.y < 0.68 ? 1.9 : 3.2); usa((Math.floor(u + 40) + Math.floor(p.y / 0.062)) % 2 ? AM : kCal); } if (bra && p.x > 0) usa(AZ); } if (!pal && /^(pelve|coluna)/.test(os) && p.y >= 0.772) usa(kCam);
      if (bra && /^(caixa|peito|barriga|coluna|clavicula|ombro|cotovelo)/.test(os) && p.y < 1.135 && p.x < 0) usa(AZ);
      if (!pal && /^(pescoco|peito|clavicula)/.test(os) && p.y > 1.04) usa(p.y > 1.119 - 0.3 * p.z && Math.hypot(p.x, p.z) < 0.088 ? kPele : kCam);   /* gola */
      if (/^(pe[ED]|ponta)/.test(os)) { usa(kSap); if (p.y < 0.016) usa(kSola); }
      if (/^(cabeca|mandibula)$/.test(os)) {
        if (!pal) { const ax = Math.abs(p.x), lh = p.z > 0.02 ? 1.262 + 0.05 * su(0.02, 0.062, p.z) + 0.012 * Math.max(0, 1 - Math.abs(ax - 0.05) / 0.02) * su(0.03, 0.06, p.z) : p.z > -0.03 ? (ax > 0.06 ? 1.268 - 0.018 * su(0.008, 0.02, p.z) : 1.262) : 1.262 - 0.05 * su(-0.03, -0.062, p.z); const cb = su(lh - 0.004, lh + 0.004, p.y); if (cb > 0 && !(ax > 0.071 && p.y < 1.275 && p.z > -0.02 && p.z < 0.012)) { const w = cb * (q.corte === 'raspado' ? 0.86 : 1), kh = 0.78 + 0.34 * Math.abs(Math.sin(Math.atan2(p.x, p.z) * 13 + p.y * 40)); r += (kBarba[0] * kh - r) * w; g += (kBarba[1] * kh - g) * w; b += (kBarba[2] * kh - b) * w; if (cb > 0.6) return [r * f, g * f, b * f]; } else if (cb <= 0) { const tomCab = Math.hypot(r - kBarba[0], g - kBarba[1], b - kBarba[2]); if (tomCab < 0.35 && p.y > 1.2 && !(q.barba && p.y < 1.235)) usa(kPele); } }
        const bx = Math.abs(p.x), fr = p.z > 0.045, dn = Math.hypot(p.x, p.y - 1.24, p.z - 0.105), bo = Math.hypot(p.x / 1.25, (p.y - 1.2105) / 0.78);
        if (aug && fr) { if (bo < 0.034 && !(bo < 0.016)) usa(BR); if (bo < 0.0165) usa(VM); if (Math.hypot((bx - 0.031) / 0.85, p.y - 1.277) < 0.026) usa(BR); if (Math.hypot(bx - 0.05, p.y - 1.233) < 0.012) usa([0.93, 0.45, 0.4]); }
        else if (bra) { if (fr && Math.hypot(p.x / 1.35, (p.y - 1.2105) / 0.62) < 0.0125) usa(VM); }
        else { const lab = Math.hypot(p.x / 1.5, p.y - 1.21) < 0.0105 && fr; if (q.barba && !lab && p.y < 1.232 - 0.1 * Math.max(0, 0.03 - bx) && p.z > 0.0 && !(p.y > 1.222 && bx < 0.012)) { const w = 0.72; r += (kBarba[0] - r) * w; g += (kBarba[1] - g) * w; b += (kBarba[2] - b) * w; } const ver = Math.max(0, 1 - dn / 0.024) * 0.22 + Math.max(0, 1 - Math.hypot(bx - 0.04, p.y - 1.236) / 0.02) * (mu ? 0.24 : 0.12); g *= 1 - ver * 0.6; b *= 1 - ver * 0.6; }
      }
      return [r * f, g * f, b * f];
    };
    c.suaveCor = 0.1; c.esculpir(longe ? 0.052 : 0.0235, { ao: longe ? 0 : 0.05 });

    /* ─── acabamentos: bainhas, saia, golas, suspensórios ─── */
    const roda = (cen, d, r1, r2, n, w, gr) => { const T = c.T, D = new T.Vector3(...d).normalize(), U = new T.Vector3(0, 0, 1).addScaledVector(D, -D.z).normalize(), W = new T.Vector3().crossVectors(D, U), A = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; A.push([cen[0] + U.x * Math.cos(a) * r1 + W.x * Math.sin(a) * r2, cen[1] + U.y * Math.cos(a) * r1 + W.y * Math.sin(a) * r2, cen[2] + U.z * Math.cos(a) * r1 + W.z * Math.sin(a) * r2, gr, w]); } return A; };
    const nR = longe ? 8 : 18, esc = (h, k) => K(h).map((v) => v * k);
    if (!pal) c.laco(roda([0, 0.768, 0.0], [0, 1, 0.04], (mu ? 0.107 : 0.108), (mu ? 0.143 : 0.137), nR, [['pelve', 0.7], ['coluna', 0.3]], 0.0085), esc(CAM, 0.9), longe ? 4 : 6, { alto: 1.5 });   /* barra da camisa */
    if (!longe) LADOS.forEach(([L, s]) => { const a = G[L], R = mu ? 0.86 : 1; if (q.manga === 'curta') c.laco(roda(som(a.om, vet(a.d, 0.245 * corte)), a.d, 0.0425 * R, 0.0425 * R, 14, 'ombro' + L, 0.0045), esc(CAM, 0.86), 5, { alto: 1.8 }); else c.laco(roda(som(a.pu, vet(a.d, pal ? -0.012 : -0.018)), a.d, (pal ? 0.037 : 0.0265) * R, (pal ? 0.037 : 0.0265) * R, 14, 'cotovelo' + L, pal ? 0.009 : 0.005), pal ? (aug ? 0xf7c81e : 0xe2e8f0) : esc(CAM, 0.86), 5, { alto: 1.8 }); if (!q.saia) c.laco(roda([0.1 * s, 0.1, -0.008], [0, 1, 0], 0.043 * (aug ? 1.75 : bra ? 1.36 : 1), 0.043 * (aug ? 1.75 : bra ? 1.36 : 1), 14, 'joelho' + L, 0.0058), aug ? 0xb91c1c : esc(CAL, 0.8), 5, { alto: 1.7 }); });
    if (q.saia) { const N = longe ? 12 : 30, aro = (y, rx, rz, t) => { const A = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, d = 1 + 0.03 * t * Math.cos(a * 9), x = Math.sin(a) * rx * d, z = Math.cos(a) * rz * d - 0.006, lado = su(-0.06, 0.06, x), pn = Math.min(1, 1.35 * t); A.push([x, y, z, [['pelve', 1 - pn], ['quadrilE', pn * lado], ['quadrilD', pn * (1 - lado)]].filter((w) => w[1] > 0.001)]); } return A; }; c.tecido([[0.775, 0.122, 0.098, 0], [0.74, 0.156, 0.118, 0.05], [0.66, 0.176, 0.136, 0.35], [0.56, 0.19, 0.152, 0.7], [0.455, 0.198, 0.162, 1]].map((v) => aro(...v)), 0.005, (u, v) => esc(CAL, 0.86 + 0.16 * (0.5 + 0.5 * Math.cos(u * TAU * 9)) * v), { corDentro: esc(CAL, 0.55), sinal: -1 }); }
    if (!pal) c.laco(roda([0, 1.1205, -0.006], [0, 0.955, 0.295], mu ? 0.05 : 0.0565, mu ? 0.056 : 0.066, longe ? 8 : 16, [['peito', 0.8], ['pescoco', 0.2]], 0.006), esc(CAM, 0.88), 5, { alto: q.manga === 'longa' && !mu ? 2 : 1.3 });
    if (aug) {   /* suspensórios verdes com botões, gravata-borboleta roxa e cós folgado */
      LADOS.forEach(([, s]) => { const pt = [[0.062, 0.79, 0.138], [0.066, 0.86, 0.14], [0.068, 0.95, 0.134], [0.066, 1.03, 0.12], [0.062, 1.092, 0.072], [0.06, 1.12, 0.0], [0.05, 1.09, -0.085], [0.042, 0.97, -0.128], [0.036, 0.85, -0.13], [0.034, 0.79, -0.128]]; c.tubo(pt.map(([x, y, z]) => [x * s, y, z, 0.0035, 0.0125, y > 1.05 ? 'peito' : y > 0.93 ? 'caixa' : [['barriga', 0.6], ['pelve', 0.4]]]), 0x15803d, longe ? 4 : 6, { cima: [0, 0, 1] }); c.bola([0.062 * s, 0.792, 0.15], [0.012, 0.012, 0.006], 'pelve', 0xf7c81e, { n: longe ? 6 : 10, m: 4 }); });
      c.k = 0; LADOS.forEach(([, s]) => c.bola([0.044 * s, 1.096, 0.078], [0.043, 0.03, 0.017], 'peito', (e) => esc(0x9b2fae, 0.8 + 0.3 * Math.abs(e.y)), { n: longe ? 6 : 12, m: longe ? 4 : 7 })); c.bola([0, 1.096, 0.086], [0.015, 0.017, 0.015], 'peito', 0x6d1f7c, { n: 8, m: 5 });
      c.laco(roda([0, 0.822, 0.004], [0, 1, 0], 0.142, 0.168, longe ? 10 : 24, [['pelve', 0.6], ['coluna', 0.4]], 0.011), 0xb91c1c, 6, { alto: 1.5 });
    }
    if (bra) {   /* rufo de três voltas onduladas e pompons */
      const N = longe ? 16 : 44; [[1.118, 0.128], [1.136, 0.112], [1.153, 0.094]].forEach(([y, R], k) => { if (longe && k === 1) return; const an = [0.45, 0.75, 1].map((t) => { const A = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, r = R * t; A.push([Math.sin(a) * r, y + Math.sin(i / N * TAU * 11) * 0.011 * t * t, Math.cos(a) * r - 0.004, [['peito', 0.7], ['pescoco', 0.3]]]); } return A; }); c.tecido(an, 0.0025, (u, v) => esc(0xffffff, 0.78 + 0.22 * v), { corDentro: 0xdbe2ea, sinal: 1 }); });
      [1.02, 0.94, 0.86].forEach((y, i) => c.bola([0, y, [0.112, 0.115, 0.112][i]], [0.018, 0.018, 0.015], i < 1 ? 'caixa' : 'barriga', 0x161616, { n: longe ? 6 : 12, m: longe ? 4 : 7 }));
    }
    /* ─── olhos, pálpebras e sobrancelhas ─── */
    LADOS.forEach(([L, s]) => {
      const o = OL[L], r = OR, iris = pal ? 0x2a6fb5 : mu ? 0x5b4a2a : 0x4a2f1c, n = longe ? 6 : 14; c.k = 1; [[0, 0.07, 0x080605, 2], [0.07, 0.15, iris, 2], [0.15, 0.7, 0xf0ebe2, longe ? 2 : 5]].forEach(([a, b, co, m]) => c.bola(o, [r, r, r], 'olho' + L, co, { eixo: [0, 0, 1], de: a, ate: b, n, m })); if (!longe) c.bola([o[0] - 0.0035, o[1] + 0.0045, o[2] + r * 0.965], [0.0015, 0.0015, 0.0008], 'olho' + L, 0xffffff, { n: 6, m: 4 }); c.k = 0;
      const pp = pal ? (aug ? 0xf4f4f0 : 0xeeeae6) : PELE2; c.bola(o, [r * 1.1, r * 1.1, r * 1.1], 'palp' + L, (e) => (e.z > 0.55 ? esc(pp, mu || bra ? 0.45 : 0.85) : pp), { eixo: [0, 0.62, -0.78], ate: 0.56, n: longe ? 6 : 14, m: longe ? 3 : 7 }); c.bola(o, [r * 1.09, r * 1.09, r * 1.09], cab, pal ? pp : PELE, { eixo: [0, -0.93, 0.18], ate: 0.4, n: longe ? 6 : 12, m: longe ? 2 : 4 });
      const so = aug ? 0xb4440f : bra ? 0x101010 : q.cabelo, sb = bra && s > 0 ? 0.014 : 0.004; c.tubo([[0.0135 * s, 1.2895, 0.0905, mu ? 0.0015 : 0.0021, mu ? 0.0024 : 0.0034, cab], [0.031 * s, 1.292 + sb * (aug ? 1.6 : bra ? 1 : 0.35), 0.0885, mu ? 0.0017 : 0.0025, mu ? 0.0026 : 0.0036, cab], [0.049 * s, 1.286 + sb * 0.4, 0.0775, 0.0006, 0.0012, cab]], so, longe ? 4 : 5, { cima: [0, 0, 1] });
    });
    if (bra && !longe) c.bola([0.034, 1.244, 0.082], [0.0032, 0.0062, 0.002], cab, 0x101010, { n: 8, m: 5 });   /* lágrima */
    if (pal) { c.k = 1; const rn = aug ? 0.0225 : 0.0095; c.bola([0, 1.2405, aug ? 0.121 : 0.111], [rn, rn, rn], cab, 0xd40f0f, { n: longe ? 8 : 18, m: longe ? 6 : 12 }); c.k = 0; }
    /* ─── cabelo, barba, chapéus ─── */
    const CAB = q.cabelo, tom = (i) => { const k = 0.8 + 0.4 * ru(i, i * 3.1, 2), a = K(CAB); return (t) => a.map((v) => v * k * (0.82 + 0.35 * t)); }, topo = [0, cy + 0.0215, -0.0085];
    const calota = (rx, ry, rz, ate, ei) => c.bola(topo, [rx, ry, rz], cab, (e) => K(CAB).map((v) => v * (0.72 + 0.3 * Math.abs(Math.sin(Math.atan2(e.x, e.z) * 11 + e.y * 6)))), { eixo: ei || [0, 0.8, -0.6], ate, n: longe ? 10 : 26, m: longe ? 5 : 11 });
    if (q.corte === 'raspado') void 0; else if (q.corte === 'curto') { if (!longe) for (let i = 0; i < 13; i++) { const x = (i / 12 - 0.5) * 0.112, z = 0.077 - x * x * 7; c.tubo([[x, 1.333 - Math.abs(x) * 0.28, z - 0.032, 0.007, 0.0105, cab], [x * 1.06, 1.336 - Math.abs(x) * 0.36, z - 0.008, 0.0072, 0.0105, cab], [x * 1.12 + 0.004, 1.321 - Math.abs(x) * 0.4, z + 0.003, 0.0012, 0.002, cab]], tom(i), 5, { cima: [0, 1, 0.4] }); } }
    else if (q.corte === 'longo' || q.corte === 'rabo') {
      const n = longe ? 5 : 15; if (q.corte === 'longo') for (let i = 0; i < n; i++) { const a = -2.05 + i / (n - 1) * 4.1, x = Math.sin(a) * 0.074, z = -Math.cos(a) * 0.082 - 0.006; c.tubo([[x, 1.292, z, 0.012, 0.015, cab], [x * 1.13, 1.225, z * 1.08, 0.0125, 0.0165, cab], [x * 1.12, 1.15, z * 1.08 - 0.006, 0.0115, 0.016, [[cab, 0.6], ['pescoco', 0.4]]], [x * 1.0, 1.075, z * 0.95 - 0.024, 0.003, 0.006, [[cab, 0.35], ['peito', 0.65]]]].map((p) => (longe ? [p[0], p[1], p[2], p[3] * 1.6, p[4] * 2, p[5]] : p)), tom(i), longe ? 4 : 6, { cima: [Math.sin(a), 0, -Math.cos(a)] }); }
      else c.tubo([[0, 1.3, -0.092, 0.017, 0.018, cab], [0, 1.297, -0.128, 0.0225, 0.0235, cab], [0, 1.243, -0.147, 0.0215, 0.0225, cab], [0, 1.17, -0.136, 0.0145, 0.0165, [[cab, 0.8], ['pescoco', 0.2]]], [0, 1.115, -0.118, 0.002, 0.003, [[cab, 0.6], ['pescoco', 0.4]]]], tom(3), longe ? 5 : 9, { cima: [1, 0, 0] });
      if (!longe) for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.35) * 0.1; c.tubo([[0.012, 1.345, 0.052, 0.006, 0.01, cab], [x * 0.8 + 0.004, 1.334 - Math.abs(x) * 0.12, 0.078 - x * x * 5, 0.006, 0.0095, cab], [x * 1.18, 1.3 - Math.abs(x) * 0.28, 0.074 - x * x * 6, 0.0012, 0.002, cab]], tom(i + 40), 5, { cima: [0, 0.6, 1] }); }
    }
    if (q.bigode && !longe) LADOS.forEach(([, s]) => c.tubo([[0.002 * s, 1.224, 0.1, 0.0045, 0.0045, cab], [0.013 * s, 1.222, 0.0975, 0.005, 0.0052, cab], [0.028 * s, 1.213, 0.084, 0.0008, 0.001, cab]], tom(9), 6, { cima: [0, 0, 1] }));
    if (aug) {   /* dois tufos laranja encaracolados e a cartolinha presa de lado */
      const nb = longe ? 5 : 17; LADOS.forEach(([, s]) => { for (let i = 0; i < nb; i++) { const a = i * 2.399, u = 1 - (i + 0.5) / nb * 1.7, r = Math.sqrt(Math.max(0, 1 - u * u)), R = longe ? 0.034 : 0.021 + 0.006 * ru(i, 3, s); c.bola([s * (0.09 + 0.03 * Math.abs(u)), 1.283 + Math.cos(a) * r * 0.036, -0.012 + Math.sin(a) * r * 0.038], [R, R, R], cab, tom(i + 10)(0.4), { n: longe ? 5 : 8, m: longe ? 4 : 6 }); } });
      const hx = 0.016, inc = -0.2, H = (y, r) => [hx + (y - 1.336) * Math.sin(-inc), y, -0.012, r, r, cab]; c.tubo([H(1.336, 0.06), H(1.342, 0.06)], 0x161616, longe ? 8 : 20, { cima: [0, 0, 1] }); c.tubo([H(1.34, 0.038), H(1.365, 0.036), H(1.402, 0.0405)], (t) => (t < 0.4 ? K(0xd32f2f) : K(0x161616)), longe ? 8 : 20, { cima: [0, 0, 1] });
    }
    if (bra) { c.bola(topo, [0.0775, 0.0855, 0.093], cab, 0xf4f6f8, { eixo: [0, 0.86, -0.5], ate: 0.53, n: longe ? 10 : 24, m: longe ? 4 : 9 }); c.tubo([[0, 1.32, -0.02, 0.066, 0.066, cab], [0, 1.4, -0.033, 0.041, 0.041, cab], [0, 1.545, -0.05, 0.003, 0.003, cab]], (t) => (Math.floor(t * 9) % 3 === 1 ? K(0xcbd5e1) : K(0xf8fafc)), longe ? 8 : 20, { cima: [0, 0, 1] }); [[1.548, -0.05, 0.017], [1.43, 0.008, 0.013], [1.375, 0.03, 0.013]].forEach(([y, z, r]) => c.bola([0, y, z], [r, r, r], cab, 0x161616, { n: longe ? 6 : 10, m: longe ? 4 : 6 })); }
    c.extra = { G }; return 1;
  }

  /* ─────────── boneco com duas malhas (perto e longe) nos mesmos ossos ─────────── */
  const REP = (() => { const o = {}; LADOS.forEach(([L, s]) => { ['ombro', 'cotovelo', 'mao', 'p0', 'p1'].forEach((n) => { o[n + L] = [0, 0, -AB * s]; }); }); return o; })();
  function boneco(T, qual) {
    const nome = String(qual).replace(/^gente:/, ''), q = PESSOAS[nome] || PESSOAS.azul, C = window.Corcunda377, m = [C.material(T, 0), C.material(T, 1)], gd = X().modelo(T, 'gente378:' + nome + ':longe', (c) => corpo(c, q, true)), bn = X().boneco(T, gd, m); bn.ms = gd.ms; bn.triLonge = gd.tri;
    /* começa pela malha de longe (poucos milissegundos); a de perto é esculpida em fatias quando alguém chega (fino = já, para as fotos do catálogo) */
    bn.longe = bn.malhas.slice(); bn.perto = null; bn.nivel = 1; const sk = bn.malhas[0].skeleton, fazer = (c) => corpo(c, q, false), ch = 'gente378:' + nome;
    bn.definirNivel = (n, fino) => {
      if (!n && !bn.perto) { const p = fino ? X().modelo(T, ch, fazer) : X().modeloAos(T, ch, fazer); if (!p) return; bn.tri = p.tri; bn.msPerto = p.ms; bn.perto = p.geos.map((g, k) => { if (!g) return null; const s = new T.SkinnedMesh(g, m[k]); s.frustumCulled = false; s.castShadow = s.receiveShadow = k === 0; s.userData.semAssar = true; s.userData.semLod372 = true; s.raycast = () => {}; s.bind(sk, new T.Matrix4()); s.boundingSphere = g.boundingSphere.clone(); s.visible = false; bn.g.add(s); return s; }).filter(Boolean); }
      if (n === bn.nivel) return; bn.nivel = n; bn.longe.forEach((x) => { x.visible = !!n; }); bn.perto.forEach((x) => { x.visible = !n; });
    };
    const rep = {}; for (const k in REP) rep[k] = REP[k]; bn.pose = new (X().Pose)(T, bn, rep); LADOS.forEach(([L, s]) => { const rz = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -AB * s); LEQUE.forEach((f, i) => { const d = gd.extra.G[L].ded[i][3], w = new T.Quaternion().setFromUnitVectors(new T.Vector3(...d).applyQuaternion(rz).normalize(), new T.Vector3(0, -1, 0)).multiply(rz); ['a', 'b'].forEach((n) => { const j = gd.por['d' + i + n + L]; bn.pose.O[j].copy(w); bn.pose.Oi[j].copy(w).invert(); }); }); }); return bn;
  }

  /* ─────────── ator: o do corcunda, ereto e sem mancar ─────────── */
  let Classe = null; const classe = () => { if (Classe) return Classe; const B = window.CorcundaGestos377 && CorcundaGestos377.Ator; if (!B) return null;
    Classe = class extends B {
      constructor(T, nome) { super(T, 'gente:' + nome); this.nome = nome; this.reto = true; this.yOlho = 1.266; this.zOlho = 0.07; }
      poses(dt, g, ins) {
        const A = super.poses(dt, g, ins), t = g.t || 0, e = g.est, c = this.c, par = (n, x, y, z) => LADOS.forEach(([L, s]) => { A[n + L] = [x, s * (y || 0), s * (z || 0)]; }); const k = this.v > 0.06 ? 0.45 : 0.3; [['coluna', k], ['peito', k]].forEach(([n, m]) => { if (A[n] && (this.v > 0.06 || !e || e === 'parado')) A[n][0] = A[n][0] * m + (n === 'coluna' ? 0.03 * c : 0); });
        if (this.v <= 0.06 && (!e || e === 'parado')) par('ombro', 0.03 + 0.012 * Math.sin(this.tt * 0.8), 0, 0.075 + ins * 0.012);
        if (e === 'malabares') { const w = TAU / g.per; LADOS.forEach(([L, s], i) => { const f = Math.sin(t * w + i * PI); A['ombro' + L] = [-0.32 - 0.16 * f, 0, s * 0.12]; A['cotovelo' + L] = [-1.18 - 0.2 * f, 0, s * (0.1 * Math.cos(t * w + i * PI))]; A['mao' + L] = [-0.12 + 0.12 * f, -s * 1.4, 0]; this.dedos(A, L, s, 0.32, 0.15); }); A.cabeca = [-0.28 + 0.04 * Math.sin(t * w * 2), 0.05 * Math.sin(t * w), 0]; A.pescoco = [-0.1, 0, 0]; A.peito[0] = -0.05; A._dy = -0.022 + 0.008 * Math.sin(t * w * 2); }
        else if (e === 'reverencia') { const f = su(0, 0.9, t) * (1 - su(g.dur - 0.9, g.dur, t)); A.coluna[0] = 0.62 * f; A.peito[0] = 0.34 * f; A.pescoco[0] = 0.12 * f; A.cabeca[0] = 0.2 * f; A.pelve[0] = 0.22 * f; A._dz = -0.1 * f; A._dy = -0.03 * f; A.ombroD = [-0.9 * f, 0, -0.75 * f - 0.08]; A.cotoveloD = [-1.5 * f - 0.2, 0, 0.55 * f]; A.ombroE = [0.35 * f, 0, 0.95 * f + 0.08]; A.cotoveloE = [-0.35 * f - 0.1, 0, 0]; }
        else if (e === 'relogio') { const f = su(0, 0.45, t) * (1 - su(g.dur - 0.45, g.dur, t)); A.ombroE = [-0.78 * f, 0.3 * f, 0.08 + 0.1 * f]; A.cotoveloE = [-1.55 * f - 0.15, 0, -0.62 * f]; A.maoE = [0, 0.5 * f, 0]; A.cabeca = [0.34 * f, 0.26 * f, 0.06 * f]; A.pescoco[0] = 0.12 * f; this.dedos(A, 'E', 1, 0.5); }
        else if (e === 'susto') { const f = su(0, 0.09, t) * (1 - su(0.35, 0.9, t)); A.coluna[0] = -0.2 * f; A.peito[0] = -0.16 * f; A.cabeca = [-0.22 * f, 0, 0]; par('ombro', -0.35 * f, 0, 0.08 + 1.05 * f); par('cotovelo', -1.1 * f - 0.2, 0, 0.3 * f); LADOS.forEach(([L, s]) => this.dedos(A, L, s, 0.05, 0.02)); A._dy = -0.07 * f + 0.05 * Math.sin(cl(t / 0.3, 0, 1) * PI); }
        else if (e === 'tropeco') { const f = Math.sin(cl(t / g.dur, 0, 1) * PI); A.coluna = [0.5 * f, 0, 0.12 * Math.sin(t * 12) * f]; A.cabeca = [-0.3 * f, 0, 0.1 * Math.sin(t * 9) * f]; LADOS.forEach(([L, s]) => { A['ombro' + L] = [-1.2 * f, 0, s * (0.2 + 0.9 * f + 0.35 * f * Math.sin(t * 15 + s))]; A['cotovelo' + L] = [-0.35 * f - 0.15, 0, 0]; }); A._dy = -0.08 * f; }
        else if (e === 'rir') { const h = Math.abs(Math.sin(t * 8.5)); A.coluna[0] = 0.16 + 0.06 * h; A.peito[0] = 0.08 - 0.05 * h; A.cabeca = [-0.16 - 0.07 * h, 0, 0.05 * Math.sin(t * 3)]; A.ombroE = [-0.55, 0, 0.1]; A.cotoveloE = [-1.5, 0, -0.65]; A.ombroD = [-0.5, 0, -0.1]; A.cotoveloD = [-1.55, 0, 0.62]; A._dy = -0.02 * h; }
        return A;
      }
    }; return Classe; };
  const ator = (T, nome) => { const C = classe(); return C && X() && window.Corcunda377 ? new C(T, nome) : null; };

  /* ─────────── montagem num objeto do catálogo ─────────── */
  /** devolve o grupo com o ator, na escala da altura pedida; op.giro = rotação do grupo (o pedestre olha para +x) */
  function montar(P, c, nome, alt, op) {
    op = op || {}; const T = c.T; if (c.wf || !X() || !window.CorcundaGestos377) return null; const A = ator(T, nome); if (!A) return null; const g = new T.Group(), esc = alt / (PESSOAS[nome].palhaco === 'branco' ? 1.565 : nome === 'augusto' ? 1.402 : ALT); g.scale.setScalar(esc); g.rotation.y = op.giro || 0; g.userData.semAssar = true; g.userData.gente378 = true; g.userData.ator = A; g.userData.esc = esc; if (!(window.View3D && View3D._engine && View3D._engine === c.engine)) A.bn.definirNivel(0, true); A.quadro(1, { est: 'parado', t: 0 }); A.quadro(0.3, { est: 'parado', t: 0.3 }); g.add(A.h); A.bn.malhas.forEach((m) => { m.raycast = () => {}; });
    const mt = montar.mt || (montar.mt = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); mt.userData.odCompartilhado = true; const cp = new T.Mesh(montar.gc || (montar.gc = new T.CylinderGeometry(0.2, 0.2, ALT, 8)), mt); cp.position.set(0, ALT / 2, 0); cp.userData.semAssar = true; cp.name = 'capsula378'; g.add(cp); A.capsula = cp; P.soltas.push(g); return { g, A };
  }
  /** nível da malha e ritmo de atualização pela distância até a câmera (m): devolve o dt a usar agora, ou 0 para pular este quadro */
  function ritmo(A, d, dt) { A.bn.definirNivel(d > 9 ? 1 : 0); A._ac = (A._ac || 0) + dt; const p = d < 14 ? 0 : d < 30 ? 0.05 : d < 70 ? 0.12 : 0.5; if (A._ac < p) return 0; const r = Math.min(0.25, A._ac); A._ac = 0; return r; }

  window.Gente378 = { PESSOAS, boneco, ator, montar, ritmo, tem: (q) => /^gente:/.test(String(q)), ALT, su };
})();
