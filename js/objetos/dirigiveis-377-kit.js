/* =====================================================================================================================
 * js/objetos/dirigiveis-377-kit.js — [377ª rodada, lote 6, 24/12/2026] PEÇAS PARA CONSTRUIR OS BALÕES E DIRIGÍVEIS
 *
 * Pedido (partes que valem para vários modelos): "Não deixe partes voando, as rodas devem ser funcionais." · "ajuste a cabine e os lemes.
 * Não devem ter partes voando ou desacopladas. Deve ter mecânicas de funcionamento." · "ajuste a cabine, as hélices e os lemes".
 *
 * Por que os modelos antigos não atendiam: o corpo tinha 7 a 10 anéis (dava para ver as quinas do perfil); a cabine era uma caixa com vidros
 * colados por cima da parede; os lemes eram uma peça só com a empena (não havia o que mover); as rodas eram cilindros parados.
 *
 * O que este arquivo oferece (window.Dirigiveis377Kit), usado por dirigiveis-377-modelos.js:
 *  • corpo(...)     raio de um corpo fuselado contínuo (nariz e cauda arredondados), em qualquer posição do comprimento;
 *  • casca(...)     superfície por células: chapa, vidro ou vão. Tem lado de fora, forro por dentro e a beirada dos vãos (janela de verdade);
 *  • gondola(...)   cabine oca arredondada, com para-brisa e janelas no próprio casco, porta que corre e piso;
 *  • empena(...)    empena fixa com a superfície móvel (leme ou profundor) articulada na linha de dobradiça, com chifre e dobradiças;
 *  • helice(...)    pás torcidas com perfil (corda e passo mudam da raiz à ponta), cubo e cone;
 *  • trem(...)      amortecedor, garfo em rodízio e roda com pneu, aro e cubo;
 *  • móveis         poltronas, cadeiras, mesas, beliches, escadas e corrimãos;
 *  • corda viva     corda ou haste entre dois pontos que se movem (comando do leme).
 * Cada peça que se mexe leva userData.d377 = { t: tipo, … }; quem anima é js/objetos/dirigiveis-377.js.
 * O nariz fica em −z, o lado direito (estibordo) em +x. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /** raio de um corpo fuselado: R = raio maior, L = comprimento (centrado em z = 0), m = onde fica o raio maior (fração), p/s1 = nariz, q/s2 = cauda */
  function corpo(o) {
    return (z) => { const x = cl((z + o.L / 2) / o.L, 0, 1), f = x < o.m, u = f ? (o.m - x) / o.m : (x - o.m) / (1 - o.m); return o.R * Math.pow(Math.max(0, 1 - Math.pow(u, f ? o.p : o.q)), f ? o.s1 : o.s2); };
  }
  /** estações de z mais juntas no nariz e na cauda (onde a curva fecha) */
  const estacoes = (L, n) => Array.from({ length: n + 1 }, (_, i) => -L / 2 * Math.cos(PI * i / n));

  /** superfície por células. o = { ni, nj, pos(i, j) → [x,y,z], uv(i, j) → [u,v], centro(i, j) → ponto de dentro, tipo(i, j) → 0 chapa | 1 vidro | 2 vão,
   *  esp (espessura), dentro(i, j) → bool (tem forro), chaveF/chaveD(i, j) → nome do material, fechada (j dá a volta) } → { nome: geometria } */
  function casca(T, o) {
    const ni = o.ni, nj = o.nj, J = nj + 1, P = new Array((ni + 1) * J), N = new Array((ni + 1) * J), out = {}, esp = o.esp || 0.04, tipo = o.tipo || (() => 0);
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) P[i * J + j] = o.pos(i, j);
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, p = (i, j) => P[i * J + j];
    let S = 0;
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(ni, i + 1), j0 = o.fechada ? (j ? j - 1 : nj - 1) : Math.max(0, j - 1), j1 = o.fechada ? (j < nj ? j + 1 : 1) : Math.min(nj, j + 1);
      let du = sub(p(i1, j), p(i0, j)), dv = sub(p(i, j1), p(i, j0)); if (Math.hypot(...dv) < 1e-6) { const k = i === 0 ? 1 : i - 1; dv = sub(p(k, j1), p(k, j0)); }
      const n = nrm(cr(dv, du)), d = dot(n, sub(p(i, j), o.centro(i, j))); if (i === (ni >> 1) && j === (nj >> 2)) S = d < 0 ? -1 : 1; N[i * J + j] = n;
    }
    if (S < 0) for (let k = 0; k < N.length; k++) N[k] = [-N[k][0], -N[k][1], -N[k][2]];
    const dentroP = (i, j, e) => { const a = P[i * J + j], n = N[i * J + j]; return [a[0] - n[0] * e, a[1] - n[1] * e, a[2] - n[2] * e]; }, uv = o.uv || ((i, j) => [j / nj, 1 - i / ni]);
    const por = (k) => out[k] || (out[k] = { p: [], n: [], u: [] });
    const tri = (g, a, b, c, na, nb, nc, ua, ub, uc) => { g.p.push(...a, ...b, ...c); g.n.push(...na, ...nb, ...nc); g.u.push(...ua, ...ub, ...uc); };
    const quad = (g, a, b, c, d, na, nb, nc, nd, ua, ub, uc, ud) => { tri(g, a, b, c, na, nb, nc, ua, ub, uc); tri(g, a, c, d, na, nc, nd, ua, uc, ud); };
    const neg = (n) => [-n[0], -n[1], -n[2]];
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
      const t = tipo(i, j); if (t === 2) continue; if (o.so && !o.so(i, j)) continue;
      const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], v = q.map(([a, b]) => p(a, b)), n = q.map(([a, b]) => N[a * J + b]), u = q.map(([a, b]) => uv(a, b)), ord = S > 0 ? [0, 1, 2, 3] : [0, 3, 2, 1], ro = [ord[0], ord[3], ord[2], ord[1]];
      const Q = (g, vv, nn, os) => quad(g, vv[os[0]], vv[os[1]], vv[os[2]], vv[os[3]], nn[os[0]], nn[os[1]], nn[os[2]], nn[os[3]], u[os[0]], u[os[1]], u[os[2]], u[os[3]]);
      if (t === 1) { const vm = q.map(([a, b]) => dentroP(a, b, esp * 0.5)), g = por(o.chaveV ? o.chaveV(i, j) : 'vidro'); Q(g, vm, n, ord); Q(g, vm, n.map(neg), ro); continue; }
      Q(por(o.chaveF ? o.chaveF(i, j) : 'fora'), v, n, ord);
      const temD = o.dentro && o.dentro(i, j); if (temD) Q(por(o.chaveD ? o.chaveD(i, j) : 'dentro'), q.map(([a, b]) => dentroP(a, b, esp)), n.map(neg), ro);
      if (!temD && !o.beirada) continue;
      /* beirada: lado da célula que dá para um vão, para um vidro ou para o fim da superfície */
      const viz = [[i - 1, j, 0, 1], [i, j + 1, 1, 2], [i + 1, j, 2, 3], [i, j - 1, 3, 0]];
      viz.forEach(([a, b, x, y]) => {
        let jj = b; if (o.fechada) jj = (b + nj) % nj; const fim = a < 0 || a >= ni || jj < 0 || jj >= nj || (o.so && !o.so(a, jj)); if (fim && o.semFim) return; if (!fim && tipo(a, jj) === 0) return;
        const A = v[x], B = v[y], Ai = dentroP(q[x][0], q[x][1], esp), Bi = dentroP(q[y][0], q[y][1], esp), g = por('beirada'); let nb = nrm(cr(sub(B, A), sub(Ai, A))); const c = [(v[0][0] + v[2][0]) / 2, (v[0][1] + v[2][1]) / 2, (v[0][2] + v[2][2]) / 2];
        const fora = dot(nb, sub(A, c)) > 0; if (!fora) nb = neg(nb); const z = [0, 0]; if (fora) quad(g, A, B, Bi, Ai, nb, nb, nb, nb, z, z, z, z); else quad(g, A, Ai, Bi, B, nb, nb, nb, nb, z, z, z, z);
      });
    }
    const res = {}; Object.keys(out).forEach((k) => { const g = new T.BufferGeometry(), e = out[k]; g.setAttribute('position', new T.Float32BufferAttribute(e.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(e.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(e.u, 2)); res[k] = g; });
    return res;
  }

  /** corpo de revolução deitado (balão, casco), com vãos opcionais. θ = 0 embaixo, cresce para estibordo (+x). A textura tem o nariz no alto da folha,
   *  a barriga nas bordas e o dorso no meio. o = { R(z), zs, seg | ths, poli (nº de lados retos), yc, tipo(z0, z1, a0, a1), dentro, esp } */
  function casco(T, o) {
    const ths = o.ths || Array.from({ length: o.seg + 1 }, (_, i) => TAU * i / o.seg), zs = o.zs, L0 = o.zUv0 != null ? o.zUv0 : zs[0], L1 = o.zUv1 != null ? o.zUv1 : zs[zs.length - 1];
    const raio = (z, a) => { const r = o.R(z); if (!o.poli) return r; const pa = TAU / o.poli, m = (Math.floor(a / pa + 1e-9) + 0.5) * pa; return r * Math.cos(pa / 2) / Math.cos(a - m); };
    return casca(T, { ni: zs.length - 1, nj: ths.length - 1, fechada: true, esp: o.esp, pos: (i, j) => { const a = ths[j] >= TAU - 1e-9 ? 0 : ths[j], r = Math.max(0.0005, raio(zs[i], a)); return [r * Math.sin(a), o.yc - r * Math.cos(a), zs[i]]; }, centro: (i) => [0, o.yc, zs[i]],
      uv: (i, j) => [1 - ths[j] / TAU, 1 - (zs[i] - L0) / (L1 - L0)], tipo: o.tipo ? (i, j) => o.tipo(zs[i], zs[i + 1], ths[j], ths[j + 1]) : null, dentro: o.dentro ? (i, j) => o.dentro(zs[i], zs[i + 1], ths[j], ths[j + 1]) : null, chaveF: o.chaveF ? (i, j) => o.chaveF(zs[i], zs[i + 1], ths[j], ths[j + 1]) : null, semFim: o.semFim });
  }
  /** junta listas de cortes (ordenadas, sem repetir) */
  const cortes = (...ls) => { const v = [].concat(...ls).sort((a, b) => a - b), out = []; v.forEach((x) => { if (!out.length || x - out[out.length - 1] > 1e-4) out.push(x); }); return out; };

  /** cabine oca. o = { zs, sec(z) → meia-seção [[x, y] …] do meio de baixo ao meio de cima (mesmo nº de pontos em todo z), tipoZ(i) → 's' | 'j' | 'p',
   *  jan: [nível de baixo, nível de cima], porta: { lado: ±1, niveis: [a, b], corre: m, vidro: [a, b] }, frente: 'vidro' | 'chapa', tras: idem, esp,
   *  mats: { fora, dentro, piso, vidro, beirada } } → grupo da porta */
  function gondola(P, T, o) {
    const zs = o.zs, S = zs.map(o.sec), n = S[0].length - 1, M = o.mats, esp = o.esp || 0.05;
    const nivel = (j) => (j < n ? j : 2 * n - 1 - j), lado = (j) => (j < n ? 1 : -1), ptoS = (i, j) => { const k = j <= n ? j : 2 * n - j, s = j <= n ? 1 : -1, q = S[i][k]; return [s * q[0], q[1], zs[i] + (o.dz ? o.dz(zs[i], q[1]) : 0)]; };   /* dz: inclinação do para-brisa e do nariz da carenagem */
    const janela = (j) => nivel(j) >= o.jan[0] && nivel(j) < o.jan[1], pt = o.porta, vaoPorta = (i, j) => pt && o.tipoZ(i) === 'p' && lado(j) === pt.lado && nivel(j) >= pt.niveis[0] && nivel(j) < pt.niveis[1];
    const comum = { ni: zs.length - 1, nj: 2 * n, fechada: true, esp, pos: ptoS, centro: (i) => [0, (S[i][0][1] + S[i][n][1]) / 2, zs[i]] };
    const matDe = { fora: M.fora, dentro: M.dentro, piso: M.piso, vidro: M.vidro, beirada: M.beirada || M.fora }, por = (Q, gs) => Object.keys(gs).forEach((k) => Q.add(gs[k], matDe[k] || M.fora, 0, 0, 0, { tinta: k === 'fora' && o.tinta }));
    por(P, casca(T, Object.assign({}, comum, { tipo: (i, j) => (vaoPorta(i, j) || (o.vao && o.vao(zs[i], zs[i + 1], nivel(j), lado(j))) ? 2 : janela(j) && (o.tipoZ(i) === 'j' || (o.tipoZ(i) === 'p' && lado(j) !== (pt && pt.lado))) ? 1 : 0), dentro: () => true, chaveD: (i, j) => (nivel(j) === 0 ? 'piso' : 'dentro') })));
    /* frente e traseira (tampas) por faixas de altura */
    [[0, -1, o.frente], [zs.length - 1, 1, o.tras]].forEach(([i, dz, modo]) => {
      if (!modo) return; for (let k = 0; k < n; k++) { const a = ptoS(i, k), b = ptoS(i, k + 1); if (Math.abs(b[1] - a[1]) < 1e-5) continue; const vid = modo === 'vidro' && k >= o.jan[0] && k < o.jan[1], e = vid ? -dz * esp * 0.4 : 0;
        const f = (zz, m, s) => { const g = new T.BufferGeometry(), v = [[-a[0], a[1], a[2] + zz], [a[0], a[1], a[2] + zz], [b[0], b[1], b[2] + zz], [-b[0], b[1], b[2] + zz]], q = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; g.setAttribute('position', new T.Float32BufferAttribute([].concat(...q.map((x) => v[x])), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(12).fill(0.5), 2)); g.computeVertexNormals(); P.add(g, m, 0, 0, 0); };
        if (vid) { f(e, M.vidro, dz); f(e, M.vidro, -dz); } else { f(0, M.fora, dz); f(-dz * esp, M.dentro, -dz); } }
    });
    if (!pt) return null;
    /* folha da porta: as mesmas células do vão, 2 cm para dentro da borda, com janela; corre para fora e ao longo do casco */
    const zi = zs.map((_, i) => i).filter((i) => i < zs.length - 1 && o.tipoZ(i) === 'p'), zm = (zs[zi[0]] + zs[zi[zi.length - 1] + 1]) / 2;
    const g = P.sub(0, 0, 0, { parte: 'porta377' }, (Q) => {
      por(Q, casca(T, Object.assign({}, comum, { pos: (i, j) => { const q = ptoS(i, j); q[2] = zm + (q[2] - zm) * 0.975; return q; }, so: (i, j) => vaoPorta(i, j), tipo: (i, j) => (vaoPorta(i, j) ? (pt.vidro && nivel(j) >= pt.vidro[0] && nivel(j) < pt.vidro[1] ? 1 : 0) : 2), dentro: () => true })));
      const zb = zs[zi[0]] + 0.12, qq = S[zi[0]][o.jan[0]], xm = pt.lado * (qq[0] + 0.03); Q.caixa(0.03, 0.03, 0.16, xm, qq[1] - 0.1, zb, M.metal, { semArred: true }); Q.caixa(0.03, 0.03, 0.16, pt.lado * (qq[0] - esp - 0.03), qq[1] - 0.1, zb, M.metal, { semArred: true });   /* maçanetas */
    });
    g.userData.d377 = { t: 'porta', dx: pt.lado * (esp + 0.03), dz: pt.corre }; g.userData.semAssar = true;
    return g;
  }

  /** empena entre a raiz (y0) e a ponta (y0 + h), presa no plano que passa pelo eixo do corpo; a = giro em volta do corpo (0 = em cima, π/2 = estibordo).
   *  o = { yc, a, y0, h, zLE, sweep, cr (corda na raiz até a dobradiça), zD (z da dobradiça), cm (corda da parte móvel), ctm (na ponta), ym0 (onde começa a móvel), t, tp, folga } */
  function empena(P, T, mats, o) {
    const t = o.t || 0.3, tp = o.tp || t * 0.5, y1 = o.y0 + o.h, ym0 = o.ym0 != null ? o.ym0 : o.y0, ctm = o.ctm != null ? o.ctm : o.cm, sL = -Math.cos(o.a), sP = -Math.sin(o.a), F = o.folga || 0.04;
    /** superfície lofted: seções [[z, meia-espessura] …] na raiz e na ponta */
    const loft = (ya, A, yb, B) => {
      const pos = [], nn = A.length, v = (y, s, sg) => [sg * s[1], y, s[0]], f4 = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let k = 0; k < nn - 1; k++) { f4(v(ya, A[k], 1), v(yb, B[k], 1), v(yb, B[k + 1], 1), v(ya, A[k + 1], 1)); f4(v(ya, A[k], -1), v(ya, A[k + 1], -1), v(yb, B[k + 1], -1), v(yb, B[k], -1)); }
      for (let k = 0; k < nn - 1; k++) { f4(v(yb, B[k], 1), v(yb, B[k], -1), v(yb, B[k + 1], -1), v(yb, B[k + 1], 1)); f4(v(ya, A[k], -1), v(ya, A[k], 1), v(ya, A[k + 1], 1), v(ya, A[k + 1], -1)); }   /* ponta e raiz fechadas */
      [[0, -1], [nn - 1, 1]].forEach(([k, d]) => { if (A[k][1] < 1e-4 && B[k][1] < 1e-4) return; const a = v(ya, A[k], -1), b = v(ya, A[k], 1), c = v(yb, B[k], 1), e = v(yb, B[k], -1); if (d > 0) f4(a, b, c, e); else f4(b, a, e, c); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); g.computeVertexNormals(); return g;
    };
    const zD = o.zD, z0 = o.zLE, z1 = o.zLE + (o.sweep || 0), sec = (za, zb, e) => [[za, 0.02], [za + (zb - za) * 0.12, e * 0.32], [za + (zb - za) * 0.45, e * 0.5], [zb, e * 0.34]];
    let mov = null;
    const g = P.sub(0, o.yc, 0, { rz: -o.a }, (Q) => {
      Q.add(loft(o.y0, sec(z0, zD - F, t), y1, sec(z1, zD - F, tp)), mats.fixa, 0, 0, 0, { tinta: true });
      if (ym0 > o.y0 + 0.05) Q.add(loft(o.y0, [[zD - F, t * 0.34], [zD + o.cm * 0.6, t * 0.12]], ym0 - F, [[zD - F, t * 0.33], [zD + o.cm * 0.6, t * 0.1]]), mats.fixa, 0, 0, 0, { tinta: true });
      const nD = Math.max(2, Math.round((y1 - ym0) / (o.h > 8 ? 3 : 1.2)));
      for (let i = 0; i <= nD; i++) { const y = ym0 + 0.12 + (y1 - ym0 - 0.24) * i / nD; Q.cil(t * 0.12 + 0.012, t * 0.12 + 0.012, 0.09, 0, y, zD, mats.metal, { seg: 8 }); }   /* dobradiças na linha de articulação */
      mov = Q.sub(0, 0, zD, { parte: o.a === 0 || Math.abs(o.a - PI) < 1e-6 ? 'leme377' : 'profundor377' }, (R) => {
        const e0 = t * 0.3, e1 = tp * 0.3; R.add(loft(ym0, [[0.0, e0], [o.cm * 0.5, e0 * 0.55], [o.cm, 0.012]], y1 - F, [[0.0, e1], [ctm * 0.5, e1 * 0.55], [ctm, 0.012]]), mats.movel, 0, 0, 0, { tinta: true });
        const yh = ym0 + (y1 - ym0) * 0.3, ch = cl(o.h * 0.06, 0.18, 0.8); [-1, 1].forEach((s) => R.tubo([[s * e0 * 0.6, yh, 0.05], [s * (e0 + ch), yh, 0.0]], 0.015 + o.h * 0.0015, mats.metal, { seg: 6 }));   /* chifre de comando */
      });
      mov.userData.d377 = { t: 'sup', l: +sL.toFixed(4), p: +sP.toFixed(4) };
      const yh = ym0 + (y1 - ym0) * 0.3, ch = cl(o.h * 0.06, 0.18, 0.8), e0 = t * 0.3, rb = 0.006 + o.h * 0.0006;
      [-1, 1].forEach((s) => { const zc = z0 + (zD - z0) * 0.5, m = cordaViva(Q, T, mats.metal, rb, 'k' + s); ligarCorda(T, m, { r: rb, a: { p: [s * t * 0.45, yh, zc] }, b: { sup: { l: +sL.toFixed(4), p: +sP.toFixed(4) }, o: [0, 0, zD], p: [s * (e0 + ch), yh, 0] } }); });   /* cabos de comando: da empena ao chifre */
    });
    g.userData.semAssar = true; return g;
  }
  /** corda (cilindro de altura 1) reposicionada pela animação entre dois pontos; d377 = { t: 'corda', a, b, r }. Nasce já esticada na pose parada */
  function cordaViva(Q, T, mat, r) { const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 5, 1, true), mat); m.userData.parte = 'corda377'; m.userData.semAssar = true; Q.soltas.push(m); m.scale.set(r, 1, r); return m; }

  /** liga a corda aos dois pontos e a deixa esticada na pose parada (Galeria, Apresentação e miniaturas não rodam a animação) */
  function ligarCorda(T, m, d) { const a = d.a.p, o = d.b.o, q = d.b.p, dx = o[0] + q[0] - a[0], dy = o[1] + q[1] - a[1], dz = o[2] + q[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-3; m.userData.d377 = Object.assign({ t: 'corda' }, d); m.position.set(a[0] + dx / 2, a[1] + dy / 2, a[2] + dz / 2); m.scale.set(d.r, L, d.r); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx / L, dy / L, dz / L)); return m; }

  /** hélice de eixo z com pás torcidas. o = { x, y, z, r, n, vel, corda (fração do raio), mat, cubo, cone: ±1 (lado do bico), eixo, solo (raio do furo) } */
  function paGeo(T, o) {
    const NS = 9, NP = 8, pos = [], idx = [], r0 = o.r * 0.1, passo = o.passo || o.r * 1.5;
    for (let k = 0; k <= NS; k++) {
      const f = k / NS, r = r0 + (o.r - r0) * f, c = o.r * (o.corda || 0.16) * (f < 0.12 ? 0.45 + f * 4.5 : Math.sqrt(Math.max(0.04, 1 - Math.pow((f - 0.35) / 0.72, 2)))) * (k === NS ? 0.4 : 1), e = Math.max(0.006 * o.r, c * (0.26 - 0.18 * f)), ang = Math.atan2(passo, TAU * r) * (o.sentido || 1), ca = Math.cos(ang), sa = Math.sin(ang);
      for (let p = 0; p < NP; p++) { const a = p / NP * TAU, u = Math.cos(a) * c / 2, w = Math.sin(a) * e / 2 * (Math.cos(a) > 0 ? 1 : 0.8); pos.push(u * ca - w * sa, r, u * sa + w * ca); }
    }
    for (let k = 0; k < NS; k++) for (let p = 0; p < NP; p++) { const a = k * NP + p, b = k * NP + (p + 1) % NP, c2 = a + NP, d = b + NP; idx.push(a, c2, b, b, c2, d); }
    const t = pos.length / 3; pos.push(0, o.r * 1.004, 0); for (let p = 0; p < NP; p++) idx.push(NS * NP + p, t, NS * NP + (p + 1) % NP);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); g.setIndex(idx); g.computeVertexNormals();
    const q = g.toNonIndexed(), a = q.attributes.position, m = q.attributes.normal; /* confere o lado das faces: a normal tem de apontar para fora da pá */ let s = 0; for (let i = 0; i < a.count; i += 7) { const y = a.getY(i); if (y > o.r * 0.95) continue; s += m.getX(i) * a.getX(i) + m.getZ(i) * a.getZ(i); }
    if (s < 0) { const ar = a.array; for (let i = 0; i < ar.length; i += 9) for (let k = 0; k < 3; k++) { const v = ar[i + 3 + k]; ar[i + 3 + k] = ar[i + 6 + k]; ar[i + 6 + k] = v; } q.computeVertexNormals(); }
    return q;
  }
  function helice(P, T, K, o) {
    const cubo = o.cubo || K.metal(0x8a9096, 0.35), ge = paGeo(T, o);
    const g = P.sub(o.x || 0, o.y || 0, o.z || 0, { gira: { eixo: 'z', vel: o.vel || 28 }, parte: 'helice' }, (Q) => {
      for (let i = 0; i < o.n; i++) Q.add(ge, o.mat, 0, 0, 0, { rz: i * TAU / o.n + 0.4 });
      Q.cil(o.r * 0.11, o.r * 0.11, o.r * 0.2, 0, 0, 0, cubo, { rx: PI / 2, seg: 18 });
      if (o.cone) Q.torno([[0.0001, -o.r * 0.24], [o.r * 0.05, -o.r * 0.2], [o.r * 0.095, -o.r * 0.1], [o.r * 0.112, 0], [0.0001, 0]].map(([r, y]) => [r, y]), 0, 0, o.cone * o.r * 0.1, cubo, { rx: o.cone > 0 ? -PI / 2 : PI / 2, seg: 18 });
      if (o.extra) o.extra(Q);
    });
    g.userData.d377 = { t: 'helice', v0: o.vel || 28, lado: o.lado || 0, k: o.k || '' }; g.userData.semAssar = true; return g;
  }

  /** trem de pouso: amortecedor (canela que entra no cilindro), garfo em rodízio e roda(s) com pneu. o = { x, z, yTopo, r, larg, gemea, avanco } */
  function trem(P, T, K, o) {
    const aco = K.metal(0xb8bdc3, 0.35), esc = K.metal(0x5a5f66, 0.4), pin = o.mat || K.pintado(0xd6d9dd), bor = K.borracha(0x17181a), r = o.r, L = o.larg || r * 0.45, rt = o.rt || r * 0.2, av = o.avanco != null ? o.avanco : r * 0.45, yG = r * 2 + r * 0.35;
    P.cil(rt, rt * 1.05, o.yTopo - yG - 0.02 + 0.06, o.x, (o.yTopo + 0.06 + yG + 0.02) / 2, o.z, pin, { seg: 16 }); P.cil(rt * 1.25, rt * 1.25, r * 0.12, o.x, yG + 0.02 + r * 0.06, o.z, esc, { seg: 16 });
    const rz = P.sub(o.x, 0, o.z, { parte: 'rodizio377' }, (Q) => {
      Q.cil(rt * 0.7, rt * 0.7, yG * 0.42, 0, yG - yG * 0.12, 0, aco, { seg: 14 });   /* canela cromada: entra no cilindro */
      Q.caixa((o.gemea ? L * 0.5 : L * 1.5) + 0.02, r * 0.2, r * 0.4, 0, yG - r * 0.22, av * 0.3, esc, { r: 0.01 });
      const xs = o.gemea ? [0] : [-1, 1]; xs.forEach((s) => Q.tubo([[s * (L * 0.72), yG - r * 0.25, av * 0.3], [s * (L * 0.72), r, av]], r * 0.09, esc, { seg: 8 }));
      Q.cilDeitado(r * 0.07, o.gemea ? L * 3.1 : L * 1.7, 'x', 0, r, av, aco, { seg: 10 });
      const rod = Q.sub(0, r, av, { parte: 'roda377' }, (R) => (o.gemea ? [-1, 1] : [0]).forEach((s) => {
        const x = s * L * 0.95, w = L / 2; R.torno([[r * 0.62, -w * 0.8], [r * 0.86, -w], [r * 0.97, -w * 0.72], [r, -w * 0.3], [r, w * 0.3], [r * 0.97, w * 0.72], [r * 0.86, w], [r * 0.62, w * 0.8], [r * 0.62, -w * 0.8]], x, 0, 0, bor, { rz: PI / 2, seg: 28 });
        R.torno([[0.0001, -w * 0.35], [r * 0.2, -w * 0.45], [r * 0.24, -w * 0.3], [r * 0.52, -w * 0.3], [r * 0.63, -w * 0.82], [r * 0.63, w * 0.82], [r * 0.52, w * 0.3], [r * 0.24, w * 0.3], [r * 0.2, w * 0.45], [0.0001, w * 0.35]], x, 0, 0, aco, { rz: PI / 2, seg: 24 });
        for (let i = 0; i < 5; i++) { const a = i * TAU / 5; [-1, 1].forEach((q) => R.cilDeitado(r * 0.045, w * 0.1, 'x', x + q * w * 0.33, Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, esc, { seg: 6 })); }   /* parafusos do cubo: mostram o giro */
      }));
      rod.userData.d377 = { t: 'roda', r }; rod.userData.semAssar = true;
    });
    rz.userData.d377 = { t: 'rodizio' }; rz.userData.semAssar = true; return rz;
  }

  /** caixa de cantos macios com 44 triângulos (a caixa arredondada comum tem quase 400: só os 25 camarotes somariam 76 mil). A quina é um chanfro
   *  com as normais das duas faces vizinhas: a luz a mostra redonda */
  function bloco(T, w, h, d, r) {
    const H = [w / 2, h / 2, d / 2], pos = [], nor = [], pt = (c, a) => [0, 1, 2].map((i) => c[i] * (H[i] - (i === a ? 0 : r))), nn = (c, a) => [0, 1, 2].map((i) => (i === a ? c[i] : 0));
    const tri = (v) => { const [A, B2, C] = v.map((q) => pt(q[0], q[1])), u = [B2[0] - A[0], B2[1] - A[1], B2[2] - A[2]], t = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], k = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], f = k[0] * A[0] + k[1] * A[1] + k[2] * A[2] < 0 ? [v[0], v[2], v[1]] : v; f.forEach((q) => { pos.push(...pt(q[0], q[1])); nor.push(...nn(q[0], q[1])); }); }, quad = (a, b, c, e) => { tri([a, b, c]); tri([a, c, e]); };
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, K = (x, y, z) => { const v = [0, 0, 0]; v[a] = x; v[b] = y; v[c] = z; return v; }; [-1, 1].forEach((s) => { quad([K(s, -1, -1), a], [K(s, 1, -1), a], [K(s, 1, 1), a], [K(s, -1, 1), a]); }); [-1, 1].forEach((s) => [-1, 1].forEach((t) => quad([K(-1, s, t), b], [K(-1, s, t), c], [K(1, s, t), c], [K(1, s, t), b]))); }
    [-1, 1].forEach((x) => [-1, 1].forEach((y) => [-1, 1].forEach((z) => tri([[[x, y, z], 0], [[x, y, z], 1], [[x, y, z], 2]]))));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); return g;
  }
  /** faz as caixas com { r } deste construtor (e dos sub-conjuntos) usarem o bloco leve */
  function leve(P, T) { if (P._leve377) return P; P._leve377 = true; const cx = P.caixa, sb = P.sub; P.caixa = function (w, h, d, x, y, z, m, o) { return o && o.r ? this.add(bloco(T, w, h, d, Math.min(o.r, w / 2.2, h / 2.2, d / 2.2)), m, x, y, z, o) : cx.apply(this, arguments); }; P.sub = function (x, y, z, o, fn) { return sb.call(this, x, y, z, o, (Q) => fn(leve(Q, T))); }; return P; }

  /** construtor em volta de um ponto girado (móveis): as medidas são locais; z− = frente do móvel */
  function local(Q, T, x, y, z, ry) {
    const base = new T.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z);
    const add = (geo, mat, px, py, pz, o) => { o = o || {}; const m = new T.Matrix4().compose(new T.Vector3(px, py, pz), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(1, 1, 1)); const g = geo.clone().applyMatrix4(base.clone().multiply(m)); Q.add(g, mat, 0, 0, 0); };
    return { add, caixa: (w, h, d, px, py, pz, mat, o) => add(o && o.r ? bloco(T, w, h, d, Math.min(o.r, w / 2.2, h / 2.2, d / 2.2)) : new T.BoxGeometry(w, h, d), mat, px, py, pz, o), cil: (rt, rb, h, px, py, pz, mat, o) => add(new T.CylinderGeometry(rt, rb, h, (o && o.seg) || 12), mat, px, py, pz, o) };
  }
  /** poltrona de aeronave (assento, encosto reclinado, apoios de braço e de cabeça, pés no trilho) — quem senta olha para z− girado de ry */
  function poltrona(Q, T, M, x, y, z, ry, o) {
    o = o || {}; const L = local(Q, T, x, y, z, ry), w = o.w || 0.46; [-1, 1].forEach((s) => { L.caixa(0.04, 0.3, 0.36, s * (w / 2 - 0.05), 0.17, 0.02, M.metal); L.caixa(0.05, 0.025, 0.5, s * (w / 2 - 0.05), 0.0125, 0.02, M.metal); });
    L.caixa(w, 0.1, 0.46, 0, 0.36, 0, M.estrutura, { r: 0.02 }); L.caixa(w - 0.03, 0.1, 0.45, 0, 0.45, -0.01, M.estofo, { r: 0.04 }); L.caixa(w - 0.02, 0.62, 0.09, 0, 0.79, 0.25, M.estofo, { r: 0.035, rx: 0.16 }); L.caixa(w - 0.02, 0.6, 0.03, 0, 0.76, 0.305, M.estrutura, { r: 0.01, rx: 0.16 });
    if (o.cabeca !== false) L.caixa(w * 0.62, 0.17, 0.08, 0, 1.17, 0.31, M.estofo, { r: 0.03, rx: 0.16 });
    if (o.bracos !== false) [-1, 1].forEach((s) => { L.caixa(0.05, 0.04, 0.36, s * (w / 2 + 0.012), 0.64, 0.03, M.estrutura, { r: 0.015 }); L.caixa(0.03, 0.24, 0.04, s * (w / 2 + 0.012), 0.52, 0.17, M.metal); });
  }
  /** cadeira leve de tubo de alumínio (salão de jantar) */
  function cadeira(Q, T, M, x, y, z, ry) {
    const L = local(Q, T, x, y, z, ry); [-1, 1].forEach((s) => { L.cil(0.014, 0.014, 0.44, s * 0.2, 0.22, -0.18, M.metal, { seg: 6 }); L.cil(0.014, 0.014, 0.86, s * 0.2, 0.43, 0.2, M.metal, { seg: 6, rx: 0.06 }); L.cil(0.012, 0.012, 0.38, s * 0.2, 0.64, 0.01, M.metal, { seg: 6, rx: PI / 2 }); });
    L.caixa(0.42, 0.06, 0.42, 0, 0.45, 0, M.estofo, { r: 0.02 }); L.caixa(0.4, 0.3, 0.04, 0, 0.72, 0.215, M.estofo, { r: 0.015, rx: 0.06 });
  }
  function mesa(Q, T, M, x, y, z, w, d, o) { o = o || {}; Q.caixa(w, 0.03, d, x, y + 0.72, z, o.tampo || M.madeira, { semArred: true }); if (o.toalha) { Q.caixa(w + 0.02, 0.012, d + 0.02, x, y + 0.742, z, M.linho, { semArred: true }); [-1, 1].forEach((s) => { Q.caixa(w + 0.02, 0.2, 0.006, x, y + 0.65, z + s * (d / 2 + 0.013), M.linho, { semArred: true }); Q.caixa(0.006, 0.2, d + 0.02, x + s * (w / 2 + 0.013), y + 0.65, z, M.linho, { semArred: true }); }); } Q.cil(0.03, 0.03, 0.7, x, y + 0.36, z, M.metal, { seg: 10 }); Q.cil(0.2, 0.22, 0.03, x, y + 0.015, z, M.metal, { seg: 16 }); }

  /** escada de degraus entre (z0, y0) e (z1, y1), largura w em x; corrimão dos dois lados se o.corrimao */
  function escada(Q, M, x, w, z0, y0, z1, y1, o) {
    o = o || {}; const n = o.n || Math.max(2, Math.round(Math.abs(y1 - y0) / 0.21)), dz = (z1 - z0) / n, dy = (y1 - y0) / n, pr = Math.abs(dz) * 1.25;
    for (let i = 1; i < n; i++) Q.caixa(w - 0.06, 0.03, pr, x, y0 + dy * i - 0.015, z0 + dz * (i + 0.5) - dz * 0.5, M.degrau, { semArred: true });
    const L = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y1 - y0, z1 - z0); [-1, 1].forEach((s) => { Q.caixa(0.03, 0.18, L, x + s * (w / 2 - 0.015), (y0 + y1) / 2 - 0.05, (z0 + z1) / 2, M.estrutura, { rx: -a, semArred: true });
      if (o.corrimao) { Q.tubo([[x + s * (w / 2 - 0.015), y0 + 0.9, z0], [x + s * (w / 2 - 0.015), y1 + 0.9, z1]], 0.018, M.metal, { seg: 8 }); [0.02, 0.5, 0.98].forEach((f) => Q.cil(0.013, 0.013, 0.92, x + s * (w / 2 - 0.015), y0 + (y1 - y0) * f + 0.45, z0 + (z1 - z0) * f, M.metal, { seg: 6 })); } });
  }
  /** guarda-corpo reto entre dois pontos (postes e 2 tubos) */
  function guarda(Q, M, a, b, h, o) { o = o || {}; h = h || 0.95; const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / (o.passo || 1))); for (let i = 0; i <= n; i++) { const f = i / n; Q.cil(0.014, 0.014, h, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + h / 2, a[2] + (b[2] - a[2]) * f, M.metal, { seg: 6 }); } [h, h * 0.52].forEach((y) => Q.tubo([[a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]]], y === h ? 0.02 : 0.011, y === h ? (M.corrimao || M.metal) : M.metal, { seg: 8 })); }

  /** roda de comando com raios (timão): eixo 'z' (de frente para quem pilota) ou 'x' (de lado); t = o que ela comanda */
  function timao(P, T, M, x, y, z, r, eixo, t, o) {
    o = o || {}; const g = P.sub(x, y, z, { parte: t === 'leme' ? 'timao377' : 'rodaprofundor377' }, (Q) => {
      Q.toro(r, o.aro || r * 0.055, 0, 0, 0, M.aro, eixo === 'x' ? { ry: PI / 2, seg: 32, segT: 8 } : { seg: 32, segT: 8 }); const n = o.raios || 6;
      for (let i = 0; i < n; i++) { const a = i * TAU / n, c = Math.cos(a), s = Math.sin(a), k = o.punhos ? 1.22 : 1; Q.tubo(eixo === 'x' ? [[0, 0, 0], [0, s * r, c * r]] : [[0, 0, 0], [c * r, s * r, 0]], r * 0.032, M.aro, { seg: 6 }); if (o.punhos) Q.tubo(eixo === 'x' ? [[0, s * r, c * r], [0, s * r * k, c * r * k]] : [[c * r, s * r, 0], [c * r * k, s * r * k, 0]], r * 0.045, M.aro, { seg: 8 }); }
      if (eixo === 'x') Q.cilDeitado(r * 0.13, r * 0.16, 'x', 0, 0, 0, M.metal, { seg: 16 }); else Q.cilDeitado(r * 0.13, r * 0.16, 'z', 0, 0, 0, M.metal, { seg: 16 });
    });
    g.userData.d377 = { t: t === 'leme' ? 'timao' : 'timaoProf', eixo, k: o.k || (eixo === 'x' ? 2.6 : 2.6) }; g.userData.semAssar = true; return g;
  }
  /** manete (alavanca) que acompanha o acelerador */
  function manete(P, M, x, y, z, h, o) { o = o || {}; const g = P.sub(x, y, z, { parte: 'manete377' }, (Q) => { Q.tubo([[0, 0, 0], [0, h, 0]], 0.007, M.metal, { seg: 6 }); Q.esfera(0.02, 0, h, 0, o.bola || M.aro, { seg: 12, segV: 8 }); }); g.userData.d377 = { t: 'manete', k: o.k || 0.5 }; g.userData.semAssar = true; return g; }

  /** quadro de instrumentos desenhado (mostradores com escala e ponteiro) */
  function texInstrumentos(K, chave, o) {
    return K.textura('instr377' + chave, (g, w, h) => {
      g.fillStyle = o.fundo || '#23272d'; g.fillRect(0, 0, w, h); const nx = o.nx, ny = o.ny, cw = w / nx, ch = h / ny;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * cw, y = (j + 0.46) * ch, r = Math.min(cw, ch) * 0.38, nm = (o.nomes || [])[j * nx + i] || ''; g.fillStyle = '#0b0d10'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.lineWidth = r * 0.1; g.strokeStyle = o.aro || '#b08d3e'; g.stroke(); g.fillStyle = o.mostra || '#f4efe0'; g.beginPath(); g.arc(x, y, r * 0.88, 0, TAU); g.fill();
        g.strokeStyle = '#1c1f24'; for (let k = 0; k <= 10; k++) { const a = PI * 0.75 + k / 10 * PI * 1.5; g.lineWidth = k % 5 ? r * 0.03 : r * 0.07; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.lineTo(x + Math.cos(a) * r * (k % 5 ? 0.7 : 0.62), y + Math.sin(a) * r * (k % 5 ? 0.7 : 0.62)); g.stroke(); }
        const b = PI * 0.75 + ((i * 37 + j * 53) % 100) / 100 * PI * 1.2; g.strokeStyle = '#8f1d1d'; g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * r * 0.62, y + Math.sin(b) * r * 0.62); g.stroke(); g.fillStyle = '#1c1f24'; g.beginPath(); g.arc(x, y, r * 0.09, 0, TAU); g.fill();
        g.font = '600 ' + Math.round(r * 0.26) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(nm, x, y + r * 0.5); }
    }, 256 * Math.max(1, Math.round(o.nx / 2)), 256 * Math.max(1, Math.round(o.ny / 2)), { roughness: 0.45 });
  }
  /** telas digitais (cabine moderna) */
  function texTelas(K, chave, n) {
    return K.textura('telas377' + chave, (g, w, h) => { g.fillStyle = '#0a0d12'; g.fillRect(0, 0, w, h); const c = w / n; for (let i = 0; i < n; i++) { const x = i * c + c * 0.05, L = c * 0.9, y = h * 0.06, H = h * 0.88; if (i % 3 === 0) { const s = g.createLinearGradient(0, y, 0, y + H); s.addColorStop(0, '#1d6fb8'); s.addColorStop(0.5, '#6fb6ea'); s.addColorStop(0.505, '#8a5a2b'); s.addColorStop(1, '#5d3a17'); g.fillStyle = s; g.fillRect(x, y, L, H); g.strokeStyle = '#fff'; g.lineWidth = 2; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x + L * (0.5 - (k ? 0.1 : 0.22)), y + H * (0.5 + k * 0.1)); g.lineTo(x + L * (0.5 + (k ? 0.1 : 0.22)), y + H * (0.5 + k * 0.1)); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, y, L * 0.16, H); g.fillRect(x + L * 0.84, y, L * 0.16, H); }
      else if (i % 3 === 1) { g.fillStyle = '#0f1a12'; g.fillRect(x, y, L, H); g.strokeStyle = '#2f7d4a'; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.arc(x + L / 2, y + H * 0.62, L * 0.13 * k, 0, TAU); g.stroke(); } g.strokeStyle = '#e879f9'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + L / 2, y + H * 0.62); g.lineTo(x + L * 0.62, y + H * 0.35); g.lineTo(x + L * 0.5, y + H * 0.12); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + L / 2, y + H * 0.57); g.lineTo(x + L * 0.53, y + H * 0.67); g.lineTo(x + L * 0.47, y + H * 0.67); g.fill(); }
      else { g.fillStyle = '#0c1118'; g.fillRect(x, y, L, H); ['HÉLIO', 'BALONETE', 'MOTOR 1', 'MOTOR 2', 'MOTOR 3'].forEach((t, k) => { const yy = y + H * (0.13 + k * 0.18); g.fillStyle = '#9ca3af'; g.font = Math.round(H * 0.075) + 'px system-ui,sans-serif'; g.textAlign = 'left'; g.fillText(t, x + L * 0.06, yy); g.fillStyle = '#1f2937'; g.fillRect(x + L * 0.06, yy + H * 0.03, L * 0.88, H * 0.045); g.fillStyle = k < 2 ? '#38bdf8' : '#4ade80'; g.fillRect(x + L * 0.06, yy + H * 0.03, L * 0.88 * (0.55 + 0.09 * k), H * 0.045); }); } } }, 256 * n, 256, { roughness: 0.3, emissive: 0x4a4a4a });
  }
  const marcar = (g, d) => { g.userData.d377 = d; g.userData.semAssar = true; return g; };
  window.Dirigiveis377Kit = { PI, TAU, cl, corpo, estacoes, casca, casco, cortes, gondola, empena, cordaViva, ligarCorda, helice, paGeo, trem, bloco, leve, local, poltrona, cadeira, mesa, escada, guarda, timao, manete, texInstrumentos, texTelas, marcar };
})();
