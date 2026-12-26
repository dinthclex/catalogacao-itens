/* =====================================================================================================================
 * fauna-377-poses.js — [377ª] poses e passos dos quadrúpedes refeitos (fauna-377-quad.js)
 *
 * PEDIDO: "Sobre a fauna, exceto os gatos e os cachorros, refaça todos os modelos."
 *
 * Um corpo só, com ossos, não anda bem se as juntas só balançam: o pé escorrega no chão e o focinho para no ar na hora de pastar. Aqui:
 *  • as quatro patas são resolvidas de trás para a frente (a pata fica onde está no chão e o joelho dobra o necessário);
 *  • o pescoço de quem pasta é calculado até o focinho encostar no chão, por espécie (a girafa abre as patas da frente para alcançar);
 *  • deitar tem dois jeitos: casco (canela dobrada para trás, embaixo do peito) e pata mole (antebraço esticado à frente, como esfinge);
 *  • comprimento do passo pela relação de Alexander (λ/h = 2,4·Fr^0,34, com Fr = v²/gh), que vale do rato ao elefante.
 * Medidas das poses em frações da altura do ombro (H); ângulos em radianos, em relação ao animal em pé.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const F = window.Fauna377; if (!F) return;
  const PI = Math.PI, TAU = PI * 2, cl = F.cl, mix = F.mix, suave = (t) => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, as = (v) => Math.asin(cl(v, -1, 1)), LS = [['E', -1], ['D', 1]];
  /* y, x: corpo · a inclinação (+ focinho para cima) · pT/pF gira em torno do quadril/ombro · bp, pp bacia e peito · yaw, roll · n pescoço, ny de lado · c cabeça (ângulo final) · cy, cr
   * mand boca · ling língua · olho 0 aberto a 1 fechado · oy, oz orelhas · r0, rc, ry cauda · f… h… patas: x, y, m (canela), pl (canela deitada), p (pata) · sf/st pata solta do chão
   * kFE…kTD quanto cada pata deitada sobe para não entrar no chão (medido uma vez por bicho, em calibrar)
   * df/dt patas dobradas embaixo do corpo · ab abre as da frente · mE/mD mão na boca · tb, tc, te, ts tromba */
  const BASE = { y: 0, x: 0, a: 0, pT: 0, pF: 0, bp: 0, pp: 0, yaw: 0, roll: 0, n: 0, ny: 0, c: 0, cy: 0, cr: 0, mand: 0, ling: 0, olho: 0, oy: 0, oz: 0, r0: 0, rc: 0, ry: 0, fx: 0, fy: 0, fm: 0, fpl: 0, fp: 0, hx: 0, hy: 0, hm: 0, hpl: 0, hp: 0, sf: 0, st: 0, df: 0, dt: 0, ab: 0, mE: 0, mD: 0, dEx: 0, dEy: 0, dEm: 0, tDx: 0, tDy: 0, tDm: 0, tDp: 0, nb: 0, tb: 0, tc: 0, te: 0, ts: 0, lad: 0, kFE: 0, kFD: 0, kTE: 0, kTD: 0 };
  const CAN = Object.keys(BASE), po = (o) => Object.assign({}, BASE, o);

  /* medidas do esqueleto, uma vez por boneco */
  const PREP = new WeakMap();
  function prep(b) {
    let q = PREP.get(b); if (q) return q; const J = {}; b.juntas.forEach((j) => { J[j.nome] = j; }); const E = b.E, H = E.F[0][1], nn = E.nn, fi = F.ficha(E.id, E.fil), dir = (a, c) => Math.atan2(J[c].y - J[a].y, J[c].x - J[a].x), co = (a, c) => Math.hypot(J[c].x - J[a].x, J[c].y - J[a].y);
    const w = nn === 1 ? [1] : nn === 2 ? [0.62, 0.38] : nn === 3 ? [0.52, 0.28, 0.2] : [0.44, 0.24, 0.18, 0.14]; const L = {}; LS.forEach(([l]) => { [['ombro', 'cotov', 'punho', 'maoF'], ['quadr', 'joelh', 'jarre', 'peT']].forEach((N, k) => { const m = N.map((n) => n + l); L[(k ? 'T' : 'F') + l] = { m, d: [dir(m[0], m[1]), dir(m[1], m[2]), dir(m[2], m[3])], c: [co(m[0], m[1]), co(m[1], m[2]), co(m[2], m[3])], dobra: Math.sign((J[m[1]].x - J[m[0]].x) * (J[m[2]].y - J[m[0]].y) - (J[m[1]].y - J[m[0]].y) * (J[m[2]].x - J[m[0]].x)) || 1 }; }); });
    q = { J, H, nn, w, L, mole: /felino|roedor|coelho/.test(E.tipo), cauda: [0, 1, 2, 3, 4].map((i) => (J['rabo' + i] ? (J['rabo' + (i + 1)] ? [dir('rabo' + i, 'rabo' + (i + 1)), co('rabo' + i, 'rabo' + (i + 1))] : [dir('rabo' + (i - 1), 'rabo' + i), co('rabo' + (i - 1), 'rabo' + i) * 1.15]) : null)), meia: Math.max(...fi.corpo.map((c) => c[3])), costas: Math.max(...fi.corpo.map((c) => c[1] + c[2])), barriga: E.barriga, hs: E.hs, hu: E.hu, boca: E.boca, pesado: /elefante|hipo/.test(E.tipo) }; PREP.set(b, q); return q;
  }

  /** onde fica a boca com o corpo em (x, y, A), o pescoço em n e a cabeça em c (tudo na planta lateral, medidas da malha) */
  const pesos = (q, nb) => (nb ? q.w.map((v, i) => mix(v, i ? 0.24 / (q.nn - 1) : 0.76, nb)) : q.w);   /* nb = quanto da curva fica na base do pescoço */
  function ondeBoca(q, x, y, A, pp, n, c, nb) {
    const W = pesos(q, nb);
    const J = q.J, R = (a, u, v) => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]; let p = R(A, J.peito.x - J.corpo.x, J.peito.y - J.corpo.y), X = x + p[0], Y = y + p[1], ant = J.peito, a = A + pp; for (let i = 0; i < q.nn; i++) { const j = J['pesc' + i]; p = R(a, j.x - ant.x, j.y - ant.y); X += p[0]; Y += p[1]; a = W.slice(0, i + 1).reduce((s, v) => s + v, 0) * n; ant = j; }
    p = R(a, J.cab.x - ant.x, J.cab.y - ant.y); X += p[0]; Y += p[1]; const cx = X, cy = Y; p = R(c, q.boca[0] - J.cab.x, q.boca[1] - J.cab.y); return [X + p[0], Y + p[1], cx, cy];
  }
  /** pose de pastar/beber: o focinho encosta no chão (resolvido uma vez por boneco) */
  const PASTO = new WeakMap();
  function pastar(b, alt) {
    let m = PASTO.get(b); if (!m) { m = {}; PASTO.set(b, m); } const k = (alt || 0).toFixed(2); if (m[k]) return m[k]; const q = prep(b), E = b.E, ang0 = E.ang, alvoC = (q.pesado ? -0.95 : -1.32) - ang0, J = q.J, girafa = E.tipo === 'girafa'; let best = null;
    for (let a = girafa ? -0.16 : 0; a > -0.64 && !best; a -= 0.03) { const f = (n) => ondeBoca(q, J.corpo.x, J.corpo.y + a * (girafa ? 0.5 : 0.21) * q.H, a, 0, n, Math.max(alvoC, -1.5), girafa ? 1 : 0)[1] - (alt || 0) * q.H - 0.012 * q.H; const lim = -(girafa ? 2.5 : E.tipo === 'camelo' ? 2.45 : E.tipo === 'caprino' ? 2.05 : 1.75); if (f(lim) > 0) continue; let lo = lim, hi = 0.2; for (let i = 0; i < 26; i++) { const md = (lo + hi) / 2; if (f(md) > 0) hi = md; else lo = md; } best = po({ a, y: a * (girafa ? 0.5 : 0.21), n: (lo + hi) / 2, c: Math.max(alvoC, -1.5), ab: girafa ? 1 : 0, nb: girafa ? 1 : 0, oz: 0.05 }); }
    return (m[k] = best || po({ a: -0.45, y: -0.12, n: -1.75, c: -1.2, ab: 1 }));
  }

  /** pescoço para a boca chegar na altura y (m da malha), com a cabeça no ângulo c (mamar, beber no cocho) */
  function alcancar(b, y, c) { const q = prep(b), J = q.J, f = (n) => ondeBoca(q, J.corpo.x, J.corpo.y, 0, 0, n, c)[1] - y; let lo = -1.7, hi = 0.5; if (f(lo) > 0) return lo; if (f(hi) < 0) return hi; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; f(m) > 0 ? (hi = m) : (lo = m); } return (lo + hi) / 2; }

  const PASSOS = {   /* fases: dianteira E, dianteira D, traseira E, traseira D · tempo de apoio · altura da pata */
    passo: { f: [0.25, 0.75, 0, 0.5], duty: 0.64, lev: 0.085 }, lateral: { f: [0.13, 0.63, 0, 0.5], duty: 0.64, lev: 0.075 }, pesado: { f: [0.2, 0.7, 0, 0.5], duty: 0.7, lev: 0.06 }, pesadoRapido: { f: [0.2, 0.7, 0, 0.5], duty: 0.52, lev: 0.085 },
    trote: { f: [0, 0.5, 0.5, 0], duty: 0.46, lev: 0.13 }, galope: { f: [0.42, 0.54, 0, 0.12], duty: 0.29, lev: 0.17 }, saltos: { f: [0.5, 0.56, 0.02, 0], duty: 0.34, lev: 0.12 } };
  /** passo pela velocidade: v em m/s, h = altura do quadril em m → { tipo, comprimento do passo λ (m), S = quanto a pata recua no chão } */
  function andadura(tipo, v, h) {
    const Fr = v * v / (9.81 * Math.max(0.01, h)), la = 2.4 * h * Math.pow(Math.max(0.01, Fr), 0.34); let g = tipo === 'coelho' ? 'saltos' : /elefante|hipo/.test(tipo) ? (Fr > 0.32 ? 'pesadoRapido' : 'pesado') : Fr > 1.9 ? 'galope' : Fr > 0.42 && !/girafa/.test(tipo) ? 'trote' : /girafa|camelo/.test(tipo) ? (Fr > 0.5 ? 'galope' : 'lateral') : 'passo'; const G = PASSOS[g]; return { g, la, S: Math.min(la * G.duty, h * (g === 'galope' ? 1.05 : g === 'saltos' ? 1.1 : 0.95)), Fr };
  }

  /** aplica a pose p (canais de BASE) e o passo mv { amp, fase, g, S (em metros) } */
  function posar(b, p, mv) {
    const q = prep(b), o = b.o, J = q.J, H = q.H, e = b.esc, E = b.E, am = mv ? mv.amp : 0, G = am ? PASSOS[mv.g] : null; let by = 0, ba = 0, flex = 0, nod = 0;
    if (am) { const f = mv.fase * TAU; if (mv.g === 'galope') { ba = Math.sin(f + 0.6) * 0.1 * am; by = Math.sin(f - 0.4) * 0.045 * am; flex = Math.sin(f + 2.2) * (q.mole ? 0.24 : 0.07) * am; nod = Math.sin(f + 0.2) * -0.12 * am; } else if (mv.g === 'saltos') { const u = Math.sin(f - 0.9); by = (0.07 + Math.max(0, u) * 0.2) * am; ba = Math.cos(f - 0.9) * 0.16 * am; flex = Math.sin(f + 2.4) * 0.2 * am; } else if (mv.g === 'trote') { by = Math.sin(f * 2) * 0.026 * am; } else { by = Math.sin(f * 2 + 0.6) * 0.011 * am; nod = Math.sin(f * 2 + 1.4) * (q.pesado ? 0.02 : 0.045) * am; } }
    const A = p.a + ba, cA = Math.cos(A), sA = Math.sin(A), pv = (n, k) => { if (!k) return [0, 0]; const x = J[n].x - J.corpo.x, y = J[n].y - J.corpo.y; return [(x - x * cA + y * sA) * k, (y - x * sA - y * cA) * k]; }, o1 = pv('quadrE', p.pT), o2 = pv('ombroE', p.pF), X = J.corpo.x + p.x * H + o1[0] + o2[0], Y = J.corpo.y + (p.y + by) * H + o1[1] + o2[1];
    o.corpo.position.set(X * e, Y * e, 0); o.corpo.rotation.set(p.roll, 0, A); o.bacia.rotation.set(0, -p.yaw, p.bp - flex); o.peito.rotation.set(0, p.yaw * 0.7, p.pp + flex * 0.6); const Af = A + p.pp + flex * 0.6, At = A + p.bp - flex;
    /* pescoço e cabeça: ângulos em relação ao mundo (a cabeça não acompanha o balanço do corpo) */
    const n = p.n + nod, WN = pesos(q, p.nb); for (let i = 0; i < q.nn; i++) { const k = o['pesc' + i]; k.rotation.order = 'YZX'; k.rotation.set(0, (p.ny * (i ? 0.7 : 1.3) + p.cy * 0.4) / q.nn, n * WN[i] - (i ? 0 : Af)); } o.cab.rotation.order = 'YZX'; o.cab.rotation.set(p.cr, p.cy * 0.6, p.c + nod * -0.5 - n);
    o.mand.rotation.z = E.fecha * cl(1 - p.mand / 0.4, 0, 1) - p.mand; if (o.ling) { const l0 = o.ling.userData.p0, k = q.hs * 0.2 * p.ling * e; o.ling.position.set(l0.x + q.hu[0] * k, l0.y + q.hu[1] * k, l0.z); o.ling.rotation.z = -0.35 * p.ling; }
    LS.forEach(([l, s]) => { o['or' + l].rotation.set(0, s * (p.oy + (p['oy' + l] || 0)), p.oz + (p['oz' + l] || 0)); const a = b.palp[l], pp = o['palp' + l]; if (pp && a) pp.quaternion.setFromAxisAngle(F.eixoPalp(b, l), 1.4 * p.olho); });
    const cai = /crina|tufo|peludo/.test(E.rabo) ? 0.85 : 0.2; { /* a cauda não entra no chão: cada pedaço que passaria dele deita */
      const bx = J.bacia.x - J.corpo.x, by0 = J.bacia.y - J.corpo.y, rx = J.rabo0.x - J.bacia.x, ry0 = J.rabo0.y - J.bacia.y; let ty = Y + bx * sA + by0 * cA + rx * Math.sin(At) + ry0 * Math.cos(At), ant = At, so = 0; void rx; const chao = 0.022 * H + (q.mole ? 0.01 * H : 0), on = p.onda || 0, w = (p.t || 0) * (p.ondaF || 2);
      for (let i = 0; i < 5; i++) { const r = o['rabo' + i]; if (!r) break; const [d0, c0] = q.cauda[i]; so += i ? p.rc : p.r0 + (1 - cai) * A; let g = so; if (!p.lad) { const y1 = ty + Math.sin(d0 + g) * c0; if (y1 < chao) { const al = -as((ty - chao) / c0); g = -PI - al - d0; while (g > PI) g -= TAU; while (g < -PI) g += TAU; } ty += Math.sin(d0 + g) * c0; r.rotation.set(0, i ? p.ry * 0.3 + on * Math.sin(w - i * 0.95) : p.ry * 0.7 + on * Math.sin(w), g - ant); ant = g; } else r.rotation.set(0, i === 0 ? as((q.meia - 0.05 * H) / (q.cauda[0][1] + q.cauda[1][1])) : i === 2 ? -as((q.meia - 0.05 * H) / (q.cauda[0][1] + q.cauda[1][1])) : 0, i ? p.rc : p.r0 + 0.5); } }
    if (o.tr0) { const t = p.t || 0; for (let i = 0; i < 7; i++) o['tr' + i].rotation.set((p.ts + 0.05 * Math.sin(t * 0.9 - i * 0.5) + (am ? 0.05 * Math.sin(mv.fase * TAU - i * 0.4) * am : 0)) * (i ? 0.8 : 1.2), 0, i ? p.tc * (i < 4 ? 1 : 0.75) + (i > 3 ? p.te : 0) + 0.02 * Math.sin(t * 0.7 - i * 0.6) : p.tb - p.c); }
    /* patas */
    const boca = p.mE || p.mD ? ondeBoca(q, X, Y, A, p.pp + flex * 0.6, n, p.c, p.nb) : null;
    LS.forEach(([l, s], i) => { [['F', 'peito', Af, 0], ['T', 'bacia', At, 2]].forEach(([k, pai, ang, off]) => {
      const fr = k === 'F', D = q.L[k + l], N = D.m, P = J[pai], pre = fr ? 'f' : 'h', u1 = P.x - J.corpo.x, v1 = P.y - J.corpo.y, u2 = J[N[0]].x - P.x, v2 = J[N[0]].y - P.y, ca = Math.cos(ang), sa = Math.sin(ang), S = [X + u1 * cA - v1 * sA + u2 * ca - v2 * sa, Y + u1 * sA + v1 * cA + u2 * sa + v2 * ca], pe = J[N[3]];
      let gx = 0, gy = 0, gm = 0, gp = 0; if (am) { let u = (mv.fase + G.f[i + off]) % 1; if (u < 0) u += 1; const Sm = mv.S / e * am, kv = q.pesado ? 0.5 : 1; if (u < G.duty) { const t = u / G.duty; gx = Sm * (0.5 - t); gm = (fr ? 0.1 : -0.1) * (t - 0.5) * am; gp = t > 0.75 ? -(t - 0.75) * 1.8 * am * kv : 0; } else { const t = (u - G.duty) / (1 - G.duty), z = Math.sin(t * PI); gx = Sm * (-0.5 + suave(t)); gy = z * G.lev * H * am; gm = -z * (fr ? 1.05 : 0.5) * am * kv; gp = -z * (fr ? 1.15 : 0.8) * am * kv; } if (mv.g === 'saltos' && !fr) {   /* coelho: o calcanhar sobe para empurrar e volta a deitar antes de tocar o chão */ const t = u < G.duty ? suave((u / G.duty - 0.3) / 0.7) : 1 - suave((u - G.duty) / (1 - G.duty) * 1.25); gm = -1.15 * t * am; gp = -0.75 * t * am; } }
      const ex = fr ? (l === 'E' ? 1 : 0) : (l === 'D' ? 1 : 0), dx = fr ? p.dEx * ex : p.tDx * ex, dy = fr ? p.dEy * ex : p.tDy * ex, dm = fr ? p.dEm * ex : p.tDm * ex; let tx = pe.x + (p[pre + 'x'] + dx) * H + gx, ty = pe.y + (p[pre + 'y'] + dy) * H + gy; const plano = p[pre + 'pl']; let m = p[pre + 'm'] + dm + plano * (0.03 - D.d[2]) + gm, pata = p[pre + 'p'] + (fr ? 0 : p.tDp * ex) + gp; const so = fr ? p.sf : p.st;
      if (so) { const rx = pe.x + (p[pre + 'x'] + dx) * H - J.corpo.x, ry = pe.y + (p[pre + 'y'] + dy) * H - J.corpo.y; tx = mix(tx, X + rx * cA - ry * sA, so); ty = mix(ty, Y + rx * sA + ry * cA, so); m += A * so; pata += (A - 0.35) * so; }
      const mb = fr ? (l === 'E' ? p.mE : p.mD) : 0; if (mb) { const L3 = D.c[2], mt = 1.15 - D.d[2] - 0.25; tx = mix(tx, boca[0] - q.hs * 0.1 + (p.mx || 0) * H, mb); ty = mix(ty, boca[1] - q.hs * 0.12 + (p.my || 0) * H * (1 - 0.25 * i), mb); m = mix(m, mt, mb); pata = mix(pata, mt - 1.9, mb); void L3; }
      let ab = 0; if (fr && p.ab) { const Lt = D.c[0] * 0.8 + D.c[1] + D.c[2]; ab = Math.acos(cl((S[1] - ty) / (Lt * 0.99), 0.6, 1)) * p.ab; ty = S[1] - (S[1] - ty) / Math.cos(ab); }
      /* resolve: canela/pata dadas → joelho pelo triângulo */
      const cm = Math.cos(m), sm = Math.sin(m), kx = pe.x - J[N[2]].x, ky = pe.y - J[N[2]].y, wx = tx - (kx * cm - ky * sm) - S[0], wy = ty - (kx * sm + ky * cm) - S[1], [L1, L2] = D.c, dd = cl(Math.hypot(wx, wy), Math.abs(L1 - L2) + 0.004 * H, (L1 + L2) * 0.9992), di = Math.atan2(wy, wx), al = Math.acos(cl((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1)), u = di - D.dobra * al, ux = Math.cos(u) * L1, uy = Math.sin(u) * L1, v = Math.atan2(Math.sin(di) * dd - uy, Math.cos(di) * dd - ux); const vira = (r) => { while (r > PI) r -= TAU; while (r < -PI) r += TAU; return r; }; let ua = vira(u - D.d[0]), va = vira(v - D.d[1]), ma = m, fa = pata; const d = fr ? p.df : p.dt;
      if (d > 0.001) {   /* pata dobrada embaixo do corpo */ let U, V, W, Z; const r = (q.mole ? pe.y : 0.036 * H) + p['k' + k + l] * H; if (fr) { const ye = Math.max(q.mole ? pe.y * 1.5 : 0.13 * H, r * 1.15); U = -PI + as((S[1] - ye) / L1); const yE = S[1] + Math.sin(U) * L1; V = -as((yE - r) / L2); W = q.mole ? 0.02 : -PI + 0.02; Z = q.mole ? 0 : W - D.d[2] - 0.25; } else { const ys = Math.max(q.mole ? 0.3 * H : 0.24 * H, r * 1.4); U = -as((S[1] - ys) / L1); const yJ = S[1] + Math.sin(U) * L1; V = -PI + as((yJ - r) / L2); W = 0.02; Z = q.mole ? 0 : (W - D.d[2]) * 0.8; } ua = mix(ua, U - D.d[0], d); va = mix(va, V - D.d[1], d); ma = mix(ma, W - D.d[2], d); fa = mix(fa, Z, d); }
      const lad = p.lad ? ((l === 'E' ? -as((q.meia + E.zf - 0.1 * H) / (L1 + L2)) : -as((q.meia - E.zf - 0.03 * H) / (L1 + L2 + D.c[2]))) + p['k' + k + l]) * p.lad : 0;
      o[N[0]].rotation.set(-s * (ab + (fr ? 0.05 : 0.2) * d) + lad, 0, ua - ang); o[N[1]].rotation.z = va - ua; o[N[2]].rotation.set(fr && d ? s * 0.12 * d : 0, 0, ma - va); o[N[3]].rotation.z = fa - ma; }); });
    if (o.cost) { const r = p.resp || 0; o.cost.scale.set(1, 1 + r * 0.5, 1 + r); }
    return { boca, X, Y };
  }

  /* ═════════════ poses por grupo ═════════════ */
  const U = {   /* casco: cavalo, zebra, vaca, búfalo, girafa, lhama, ovelha, cabra */
    pe: po({}), alerta: po({ n: 0.12, c: 0.06, oz: -0.12 }), cochilar: po({ n: -0.34, c: -0.12, olho: 0.9, oz: 0.25, oy: 0.3, tDx: 0.05, tDy: 0.03, tDm: -0.25, tDp: -0.75, bp: 0.02 }),
    deitar: po({ df: 1, dt: 1, y: -9, n: 0.02 }), dormir: po({ df: 1, dt: 1, y: -9, n: -0.75, ny: 1.5, c: -0.35, olho: 1, oz: 0.25 }), lado: po({ lad: 1, y: -8, roll: 1.42, sf: 1, st: 1, fx: 0.1, fy: 0.05, fm: -0.35, hx: 0.12, hy: 0.06, n: -0.72, ny: -9, c: -0.35, olho: 1 }),
    empinar: po({ a: 0.86, pT: 1, y: -0.05, x: -0.02, n: 0.32, c: 0.28, sf: 1, fx: 0.16, fy: 0.36, fm: -1.1, fp: -0.8, oz: 0.35, r0: -0.35, mand: 0.14 }), coice: po({ a: -0.52, pF: 1, y: -0.02, n: -0.25, c: -0.1, st: 1, hx: -0.42, hy: 0.24, hm: -0.55, hp: -0.7, r0: -0.6, oz: 0.35 }),
    folhas: po({ n: 0.16, c: 0.62, a: 0.03 }), cabecada: po({ a: -0.06, n: -0.55, c: -0.75, oz: 0.3 }) };
  const FE = {   /* felinos */
    pe: po({}), alerta: po({ n: 0.15, c: 0.02 }), sentar: po({ y: -0.35, x: -0.03, a: 0.7, n: 0.42, c: 0, fx: -0.1, hx: 0.5, hpl: 1, r0: 0.5, rc: 0.16 }), deitar: po({ df: 1, dt: 1, y: -9, n: 0.22, r0: 0.5, rc: 0.12 }),
    dormir: po({ lad: 1, y: -8, roll: 1.42, sf: 1, st: 1, fx: 0.18, fy: 0.12, fm: 0.2, hx: 0.2, hy: 0.14, n: -0.35, ny: -9, c: -0.1, olho: 1, r0: 0.3 }), cochilar: po({ df: 1, dt: 1, y: -9, n: -0.62, c: -0.02, olho: 1, r0: 0.5, rc: 0.12, oz: 0.2 }),
    bocejar: po({ df: 1, dt: 1, y: -9, n: 0.35, c: 0.42, mand: 0.52, ling: 0.5, olho: 0.85, oz: 0.45, r0: 0.5, rc: 0.12 }), rugir: po({ n: 0.02, c: 0.12, mand: 0.42, oz: 0.35, a: 0.02 }), lamber: po({ y: -0.35, x: -0.03, a: 0.68, n: 0.1, c: -0.5, fx: -0.1, hx: 0.5, hpl: 1, r0: 0.5, rc: 0.16, mE: 1, mand: 0.18, olho: 0.6 }),
    espreguicar: po({ y: -0.24, x: -0.1, a: -0.42, bp: 0.12, n: 0.1, c: 0.32, mand: 0.45, olho: 0.8, fx: 0.42, fpl: 0.95, hx: -0.08, r0: -0.3, rc: -0.12, oz: 0.35 }), agachar: po({ y: -0.31, a: -0.03, n: -0.3, c: 0.02, fx: 0.05, fm: 0.25, hx: 0.16, hm: 0.35, r0: 0.15, rc: 0.16, oz: 0.1 }),
    salto: po({ a: 0.35, n: 0.2, c: 0.1, sf: 0.6, fx: 0.42, fy: 0.3, fm: 0.8, fp: 0.5, st: 0.6, hx: -0.3, hy: 0.1, hm: -0.4, hp: -0.5, r0: -0.3, mand: 0.2 }), rolar: po({ y: -7, roll: PI, sf: 1, st: 1, fx: 0.05, fy: 0.46, fm: -0.7, fp: -0.9, hx: 0.16, hy: 0.42, hm: 0.3, n: -0.2, c: -0.25, mand: 0.25, r0: 0.4 }) };
  const RO = {   /* rato, hamster, coelho */
    pe: po({}), alerta: po({ n: 0.2, c: 0.12 }), farejar: po({ n: -0.12, c: -0.22, y: -0.02 }), empe: po({ a: 0.98, pT: 1, y: -0.1, x: -0.12, hx: 0.1, n: 0.62, c: 0.3, sf: 1, fx: 0.1, fy: 0.34, fm: -0.5, fp: -0.6 }), lavar: po({ a: 0.72, pT: 1, y: -0.12, x: -0.12, hx: 0.1, n: 0.35, c: -0.45, sf: 1, mE: 1, mD: 1, olho: 1 }), comer: po({ a: 0.6, pT: 1, y: -0.12, x: -0.1, hx: 0.08, n: 0.3, c: -0.18, sf: 1, mE: 1, mD: 1 }), pastar: po({ y: -0.12, a: -0.06, n: -0.55, c: -0.62 }), dormir: po({ y: -0.34, df: 0.6, a: -0.05, n: -0.62, c: -0.5, olho: 1, oz: 0.5, ny: 0.4 }), deitar: po({ df: 1, y: -0.42, n: 0.05, c: 0, oz: 0.5 }), binky: po({ a: 0.32, n: 0.1, st: 1, sf: 1, hx: -0.5, hy: 0.25, hm: -0.9, fx: 0.1, fy: 0.2, oz: 0.6 }) };
  const HI = Object.assign({}, U, { bocejar: po({ n: 0.32, c: 0.62, mand: 0.95, olho: 0.6, oz: 0.2, a: 0.02 }), deitar: po({ y: -9, df: 1, dt: 1, n: -0.32, c: -0.05 }), dormir: po({ y: -9, df: 1, dt: 1, n: -0.42, c: -0.12, olho: 1 }) });
  const EL = Object.assign({}, U, { pe: po({ te: 0.1 }), alerta: po({ n: 0.1, c: 0.1, oy: -0.75, tb: 0.5, tc: 0.32, te: 0.12 }), pega: po({ n: -0.2, c: -0.12, tb: 0.12, tc: 0.0, te: 0.42 }), boca: po({ n: 0.02, c: 0.1, tb: 0.82, tc: -0.62, te: -0.14, mand: 0.32 }), trombeta: po({ n: 0.28, c: 0.36, tb: 1.85, tc: 0.2, te: 0.14, mand: 0.42, oy: -0.85, a: 0.03 }), poeira: po({ n: 0.2, c: 0.3, tb: 2.2, tc: 0.42, te: 0.2, oy: 0.1 }), cochilar: po({ n: -0.18, c: -0.15, olho: 1, te: 0.25 }) });
  const POSES = { equino: U, bovino: U, girafa: U, camelo: U, caprino: U, hipo: HI, elefante: EL, felino: FE, roedor: RO, coelho: RO };
  /* pontos mais salientes de cada osso (no referencial do osso): bastam para saber se alguma parte do bicho entrou no chão */
  const SENT = new Map(), CAL = new Map();
  function sentinelas(b) {
    const ch = b.E.id + (b.E.fil ? ':f' : ''); let S = SENT.get(ch); if (S) return S; S = {}; const q = prep(b), juba = b.E.tipo === 'felino' && b.E.id === 'leao' && !b.E.fil, D = []; for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, a = i * 2.39996, r = Math.sqrt(1 - y * y); D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    b.malhas.forEach((m) => { const g = m.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight; if (!I) return; for (let i = 0; i < P.count; i++) { let n = -1, w = -1; for (let k = 0; k < 4; k++) { const x = W.getComponent(i, k); if (x > w) { w = x; n = I.getComponent(i, k); } } const nome = m.skeleton.bones[n].name, x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (/^(rabo|or|palp|ling|tr)/.test(nome)) continue; if (juba && (/^(pesc|peito)/.test(nome) || (nome === 'cab' && x < q.J.cab.x + 0.35 * q.hs))) continue; const L = S[nome] || (S[nome] = { v: D.map(() => -1e9), p: D.map(() => null) }); D.forEach((d, k) => { const v = x * d[0] + y * d[1] + z * d[2]; if (v > L.v[k]) { L.v[k] = v; L.p[k] = [x, y, z]; } }); } });
    const J = b.juntas; J.forEach((j) => { if (S[j.nome]) { const e = b.esc; S[j.nome] = S[j.nome].p.filter((p, i, A) => p && A.indexOf(p) === i).map((p) => [p[0] - j.x * e, p[1] - j.y * e, p[2] - (j.z || 0) * e]); } }); SENT.set(ch, S); return S;
  }
  /** altura mais baixa de cada osso (na medida da malha), com o boneco na pose em que está */
  function baixos(b) {
    const S = sentinelas(b), base = b.o.corpo.parent, R = {}; base.updateWorldMatrix(true, true); const inv = new window.THREE.Matrix4().copy(base.matrixWorld).invert(), M = new window.THREE.Matrix4(); for (const n in S) { if (!b.o[n] || !Array.isArray(S[n])) continue; const e = M.multiplyMatrices(inv, b.o[n].matrixWorld).elements; let m = 1e9; for (const p of S[n]) { const y = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13]; if (y < m) m = y; } R[n] = m / b.esc; } return R;
  }
  /** deitado, de lado ou sentado: acerta pata por pata e o corpo até nada ficar dentro do chão nem flutuando (uma vez por espécie e pose) */
  function calibrar(b, nome, p) {
    const chao = p.lad || p.df || p.dt || (p.roll && p.y < -0.1), senta = p.pT || (b.E.tipo === 'roedor' && !p.sf) || (p.y < -0.2 && !chao); if (!(chao || senta)) return p; const ch = b.E.id + (b.E.fil ? ':f' : '') + '|' + nome, c0 = CAL.get(ch); if (c0) return Object.assign(p, c0);
    const q = prep(b), H = q.H, menor = (R, L) => Math.min(...L.map((n) => (R[n] == null ? 1e9 : R[n]))), PT = { FE: ['punhoE', 'maoFE'], FD: ['punhoD', 'maoFD'], TE: ['jarreE', 'peTE'], TD: ['jarreD', 'peTD'] }, TR = ['corpo', 'bacia', 'peito', 'cost'], C = ['cab', 'mand'];
    for (let v = 0; v < 14; v++) {
      posar(b, p, null); const R = baixos(b), al = 0.004 * H; let mexeu = 0; const ajuste = (k, d) => { p[k] += d; mexeu = Math.max(mexeu, Math.abs(d)); };
      const tr = menor(R, TR) - al; if (chao) { if (Math.abs(tr) > 0.004 * H) ajuste('y', -tr / H * 0.8); } else { const tudo = Math.min(...Object.values(R)) - al; if (p.pT ? Math.abs(tudo) > 0.004 * H : tudo < -0.004 * H) ajuste('y', -tudo / H * 0.7); }
      for (const k in PT) { const f = k[0] === 'F', solta = f ? p.sf : p.st; if (p.lad) { const m = Math.min(menor(R, PT[k]), menor(R, f ? ['cotov' + k[1]] : ['joelh' + k[1]])) - al, Lt = q.L[k].c[0] + q.L[k].c[1]; if (k[1] === 'D' ? Math.abs(m) > 0.006 * H : m < -0.006 * H) ajuste('k' + k, -m / Lt * 0.7); } else if (f ? p.df : p.dt) { const m = menor(R, PT[k]) - al; if (m < -0.004 * H || (m > 0.02 * H && p['k' + k] > 0)) ajuste('k' + k, Math.max(-p['k' + k], -m / H * 0.8)); } void solta; }
      const cb = menor(R, Math.abs(p.roll) > 2 ? C.concat('pesc0', 'pesc1') : C) - al; if (p.lad ? Math.abs(cb) > 0.008 * H : cb < 0) { const Ln = Math.hypot(q.J.cab.x - q.J.pesc0.x, q.J.cab.y - q.J.pesc0.y) + 0.35 * q.hs; if (p.lad) ajuste('ny', -cb / Ln * 0.6); else if (Math.abs(p.roll) > 2) ajuste('n', cb / Ln * 0.5); else if (p.n < 0) ajuste('n', Math.min(-p.n, -cb / Ln * 0.7)); else if (p.c < 0) ajuste('c', Math.min(-p.c, 0.12)); else ajuste('a', 0.03); }
      if (mexeu < 0.002) break;
    }
    const r = {}; ['y', 'a', 'n', 'c', 'ny', 'kFE', 'kFD', 'kTE', 'kTD'].forEach((k) => { r[k] = p[k]; }); CAL.set(ch, r); return p;
  }
  /** pose pronta para o boneco (resolve os valores que dependem do corpo: −9 = barriga no chão, −8 = de lado, −7 = de costas; ny −9 = cabeça no chão) */
  const RES = new WeakMap();
  function poseDe(b, nome) {
    let m = RES.get(b); if (!m) { m = {}; RES.set(b, m); } if (m[nome]) return m[nome]; const q = prep(b), g = POSES[b.E.tipo] || U; if (nome === 'pastar' && !g.pastar) return (m[nome] = pastar(b)); const p = Object.assign({}, g[nome] || g.pe), H = q.H, J = q.J;
    if (p.y === -9) { p.y = -(q.barriga - 0.012 * H) / H; if (q.pesado) p.y += 0.02; } else if (p.y === -8) p.y = (q.meia * 0.96 - J.corpo.y) / H; else if (p.y === -7) p.y = ((q.costas - J.corpo.y) * 0.96 - J.corpo.y) / H; if (p.ny === -9) { const Ln = Math.hypot(J.cab.x - J.pesc0.x, J.cab.y - J.pesc0.y) + 0.35 * q.hs; p.ny = -as((q.meia * 0.96 - 0.2 * q.hs) / Ln) * 0.95; } m[nome] = p; return calibrar(b, nome, p);
  }
  Object.assign(F, { BASE_QUAD: BASE, CANAIS_QUAD: CAN, POSES_QUAD: POSES, PASSOS, prepQuad: prep, posarQuad: posar, poseQuad: poseDe, pastarQuad: pastar, andadura, ondeBoca, alcancarQuad: alcancar, baixosQuad: baixos });
})();
