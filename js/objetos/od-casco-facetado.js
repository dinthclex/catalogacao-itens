/* =====================================================================================================================
 * js/objetos/od-casco-facetado.js — [253ª] NERVURAS RENTES A CASCOS FACETADOS (normal e Low poly) — window.CascoFacetado.
 *
 * Pedido: "no Low poly, a saia deve acompanhar as linhas da cúpula e as nervuras devem ficar rentes à cúpula e à saia [...] o arco principal
 * deve ser reduzido nos polígonos também e seguir as faces limitadas da cúpula" e "Para todos os tipos de nervuras, elas devem seguir a
 * curvatura do casco e vice-versa. Para não acontecer que, em uma parte a nervura esteja mais para dentro e, em outra parte do casco, a
 * nervura esteja mais para fora. Mesmo quando estiver no 'Low poly', as nervuras devem encostar (ficar rentes) ao casco."
 * Antes, as nervuras eram tubos que passavam por pontos da curva lisa (e o Low poly ainda cortava o tubo em 8 trechos retos), enquanto o
 * casco era uma malha de poucas faces: em umas partes a nervura afundava no casco e em outras flutuava.
 * Agora o casco é descrito como uma GRADE de pontos (linhas × colunas, cada quadrilátero é plano — torno e cilindros) e as nervuras saem
 * da MESMA grade:
 *   • cortePlano(grade, n, c)  — o caminho da nervura é o corte do casco por um plano (meridiano, paralelo, plano de z constante...), calculado
 *                                faceta a faceta: cada trecho reto fica DENTRO de uma faceta, com a normal dela.
 *   • nervura(T, caminho, ...) — a seção da nervura é "assentada" no casco: cada coluna da base é projetada na superfície (raio contra as
 *                                facetas) e fica 1 mm acima dela — a nervura nunca entra no casco e nunca fica no ar, com qualquer número
 *                                de faces. Perto de um polo (onde várias nervuras se encontram), a largura afina até zero, sem sobreposição.
 *   • malhaGrade / aba         — malha do casco a partir da grade e a aba de contorno ("arco principal") assentada nas facetas da borda.
 * Funções puras (sem estado); usadas por od-estrutura-concreto.js (cúpula de fechamento) e od-cobertura-translucida.js.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const lowPoly = () => !!(window.LowPoly && window.LowPoly.ativo);

  /** Grade de pontos P[i][j] (THREE.Vector3) com as normais das facetas apontando para fora (fora(p) → vetor aproximado "para fora"). */
  function grade(T, P, fora) {
    const nI = P.length - 1, nJ = P[0].length - 1, N = [];
    const a = new T.Vector3(), b = new T.Vector3();
    for (let i = 0; i < nI; i++) {
      const lin = [];
      for (let j = 0; j < nJ; j++) {
        const p00 = P[i][j], p01 = P[i][j + 1], p11 = P[i + 1][j + 1], p10 = P[i + 1][j];
        a.subVectors(p11, p00); b.subVectors(p10, p01);
        let n = new T.Vector3().crossVectors(a, b);
        if (n.lengthSq() < 1e-16) { a.subVectors(p10, p00); b.subVectors(p11, p00); n.crossVectors(a, b); }
        if (n.lengthSq() < 1e-16) { a.subVectors(p01, p00); b.subVectors(p11, p00); n.crossVectors(a, b); }
        const cen = new T.Vector3().add(p00).add(p01).add(p11).add(p10).multiplyScalar(0.25);
        if (n.dot(fora(cen)) < 0) n.negate();
        lin.push(n.normalize());
      }
      N.push(lin);
    }
    return { P, N, nI, nJ };
  }

  /** Malha (indexada) da grade; uv 0..1. A ordem dos triângulos segue a normal "para fora" da grade (inverter = true: para dentro). */
  function malhaGrade(T, G, inverter) {
    const pos = [], uv = [], idx = [], nC = G.nJ + 1;
    for (let i = 0; i <= G.nI; i++) for (let j = 0; j <= G.nJ; j++) { const p = G.P[i][j]; pos.push(p.x, p.y, p.z); uv.push(j / Math.max(1, G.nJ), 1 - i / Math.max(1, G.nI)); }
    /* descobre a ordem que dá a normal da grade numa faceta boa */
    let ordem = 1;
    const e1 = new T.Vector3(), e2 = new T.Vector3(), nn = new T.Vector3();
    outer: for (let i = 0; i < G.nI; i++) for (let j = 0; j < G.nJ; j++) {
      const a = G.P[i][j], c = G.P[i + 1][j + 1], d = G.P[i + 1][j];
      e1.subVectors(d, a); e2.subVectors(c, a); nn.crossVectors(e1, e2);
      if (nn.lengthSq() > 1e-14) { ordem = nn.dot(G.N[i][j]) >= 0 ? 1 : -1; break outer; }
    }
    if (inverter) ordem = -ordem;
    for (let i = 0; i < G.nI; i++) for (let j = 0; j < G.nJ; j++) {
      const a = i * nC + j, b = a + 1, d = a + nC, c = d + 1;
      if (ordem > 0) idx.push(a, d, c, a, c, b); else idx.push(a, c, d, a, b, c);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  /** Corte da grade pelo plano n·p = c → lista de caminhos { pts: [Vector3], fac: [{ G, i, j }] (uma faceta por trecho) }. */
  function cortePlano(G, n, c) {
    const P = G.P, f = P.map((lin) => lin.map((p) => { let v = p.x * n.x + p.y * n.y + p.z * n.z - c; if (Math.abs(v) < 1e-9) v = 1e-9; return v; }));
    const cruz = new Map(), segs = [];
    const ponto = (k, p, q, fp, fq) => { if (!cruz.has(k)) cruz.set(k, p.clone().lerp(q, fp / (fp - fq))); return k; };
    for (let i = 0; i < G.nI; i++) for (let j = 0; j < G.nJ; j++) {
      const cs = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], ks = ['h' + i + '_' + j, 'v' + i + '_' + (j + 1), 'h' + (i + 1) + '_' + j, 'v' + i + '_' + j], hits = [];
      for (let e = 0; e < 4; e++) {
        const [i1, j1] = cs[e], [i2, j2] = cs[(e + 1) % 4], f1 = f[i1][j1], f2 = f[i2][j2];
        if ((f1 > 0) !== (f2 > 0)) hits.push(ponto(ks[e], P[i1][j1], P[i2][j2], f1, f2));
      }
      if (hits.length >= 2) segs.push({ a: hits[0], b: hits[1], i, j });
      if (hits.length === 4) segs.push({ a: hits[2], b: hits[3], i, j });
    }
    const adj = new Map();
    segs.forEach((s, k) => [s.a, s.b].forEach((key) => { if (!adj.has(key)) adj.set(key, []); adj.get(key).push(k); }));
    const usado = segs.map(() => false), out = [];
    const andar = (k0, key0) => {
      const pts = [cruz.get(key0).clone()], fac = []; let k = k0, key = key0;
      while (k != null && !usado[k]) {
        usado[k] = true; const s = segs[k], nk = s.a === key ? s.b : s.a;
        pts.push(cruz.get(nk).clone()); fac.push({ G, i: s.i, j: s.j }); key = nk;
        k = (adj.get(key) || []).find((x) => !usado[x]);
      }
      return limpar({ pts, fac });
    };
    adj.forEach((lst, key) => { if (lst.length === 1 && !usado[lst[0]]) out.push(andar(lst[0], key)); });
    segs.forEach((s, k) => { if (!usado[k]) out.push(andar(k, s.a)); });
    return out.filter((cm) => cm.pts.length >= 2);
  }
  /** tira pontos repetidos (trechos de menos de 0,3 mm), ficando com a faceta do trecho seguinte */
  function limpar(cm) {
    const pts = [cm.pts[0]], fac = [];
    for (let k = 1; k < cm.pts.length; k++) {
      if (cm.pts[k].distanceTo(pts[pts.length - 1]) < 0.0003) { if (k === cm.pts.length - 1 && fac.length) { pts[pts.length - 1] = cm.pts[k]; } continue; }
      pts.push(cm.pts[k]); fac.push(cm.fac[k - 1]);
    }
    return { pts, fac };
  }
  /** Recorta o caminho onde dent(p) ≥ 0 (função com sinal; devolve os pedaços que ficam). */
  function recortar(cm, dent) {
    const out = []; let cur = null;
    for (let k = 0; k < cm.pts.length; k++) {
      const p = cm.pts[k], d = dent(p);
      if (k > 0) {
        const q = cm.pts[k - 1], dq = dent(q), fc = cm.fac[k - 1];
        if ((dq >= 0) !== (d >= 0)) { const x = q.clone().lerp(p, dq / (dq - d)); if (cur) { cur.pts.push(x); cur.fac.push(fc); out.push(cur); cur = null; } else cur = { pts: [x], fac: [] }; }
        if (d >= 0 && cur) { cur.pts.push(p.clone()); cur.fac.push(fc); }
      }
      if (d >= 0 && !cur) cur = { pts: [p.clone()], fac: [] };
    }
    if (cur) out.push(cur);
    return out.map(limpar).filter((x) => x.pts.length >= 2);
  }
  /** Junta caminhos cujas pontas coincidem (cúpula + saia → uma nervura só). */
  function juntar(lista, tol) {
    tol = tol || 0.002; const L = lista.map((c) => ({ pts: c.pts.slice(), fac: c.fac.slice() }));
    const inv = (c) => ({ pts: c.pts.slice().reverse(), fac: c.fac.slice().reverse() });
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (let a = 0; a < L.length && !mudou; a++) for (let b = 0; b < L.length && !mudou; b++) {
        if (a === b) continue; const A = L[a], B = L[b];
        const ae = A.pts[A.pts.length - 1];
        let Bx = null;
        if (ae.distanceTo(B.pts[0]) < tol) Bx = B; else if (ae.distanceTo(B.pts[B.pts.length - 1]) < tol) Bx = inv(B);
        if (!Bx) continue;
        L[a] = { pts: A.pts.concat(Bx.pts.slice(1)), fac: A.fac.concat(Bx.fac) }; L.splice(b, 1); mudou = true;
      }
    }
    return L;
  }

  /* raio × triângulo (Möller–Trumbore) — devolve t ou null */
  function raioTri(o, d, a, b, c) {
    const e1x = b.x - a.x, e1y = b.y - a.y, e1z = b.z - a.z, e2x = c.x - a.x, e2y = c.y - a.y, e2z = c.z - a.z;
    const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-14) return null;
    const inv = 1 / det, tx = o.x - a.x, ty = o.y - a.y, tz = o.z - a.z, u = (tx * px + ty * py + tz * pz) * inv;
    if (u < -1e-6 || u > 1 + 1e-6) return null;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d.x * qx + d.y * qy + d.z * qz) * inv;
    if (v < -1e-6 || u + v > 1 + 1e-6) return null;
    return (e2x * qx + e2y * qy + e2z * qz) * inv;
  }
  function raioFaceta(o, d, G, i, j) {
    if (i < 0 || j < 0 || i >= G.nI || j >= G.nJ) return null;
    const a = G.P[i][j], b = G.P[i][j + 1], c = G.P[i + 1][j + 1], e = G.P[i + 1][j];
    const t1 = raioTri(o, d, a, c, e), t2 = raioTri(o, d, a, b, c);
    if (t1 == null) return t2; if (t2 == null) return t1; return Math.min(t1, t2);
  }
  /** Projeta q na superfície ao longo de −nv (busca nas facetas vizinhas; depois em todas). Devolve o ponto ou null. */
  function projetar(T, q, nv, perto, grades) {
    const SOBE = 0.03, MAX = 0.09, o = q.clone().addScaledVector(nv, SOBE), d = nv.clone().negate();
    let best = null;
    const testa = (G, i, j) => { const t = raioFaceta(o, d, G, i, j); if (t != null && t >= -0.002 && t <= MAX && (best == null || t < best)) best = t; };
    perto.forEach((fc) => { for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) testa(fc.G, fc.i + di, fc.j + dj); });
    if (best == null) grades.forEach((G) => { for (let i = 0; i < G.nI; i++) for (let j = 0; j < G.nJ; j++) testa(G, i, j); });
    return best == null ? null : o.addScaledVector(d, best);
  }

  /**
   * Nervura assentada no casco ao longo do caminho (pontos sobre a superfície + faceta de cada trecho).
   * opc: { larg, alt, folga (1 mm), colunas (5–9), forma: 'meia' | 'reta', polos: [{ p: Vector3, r }] (afina a largura perto deles), grades }
   * Devolve uma BufferGeometry (ou null).
   */
  function nervura(T, cm, opc) {
    const pts = cm.pts, m = pts.length; if (m < 2) return null;
    const w = opc.larg || 0.02, h = opc.alt || 0.01, folga = opc.folga != null ? opc.folga : 0.001, K = Math.max(3, opc.colunas || 7), grades = opc.grades || [cm.fac[0].G];
    const Ns = cm.fac.map((fc) => fc.G.N[fc.i][fc.j]);
    const dirs = []; for (let k = 0; k < m - 1; k++) dirs.push(pts[k + 1].clone().sub(pts[k]).normalize());
    const alturas = []; for (let k = 0; k < K; k++) { const u = -1 + 2 * k / (K - 1); alturas.push(opc.forma === 'reta' ? (Math.abs(u) > 0.99 ? 0.6 : 1) : 0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - u * u))); }
    const aneis = [];
    for (let i = 0; i < m; i++) {
      const na = Ns[Math.max(0, i - 1)], nb = Ns[Math.min(m - 2, i)];
      const nv = na.clone().add(nb); if (nv.lengthSq() < 1e-10) nv.copy(nb); nv.normalize();
      const t = dirs[Math.max(0, i - 1)].clone().add(dirs[Math.min(m - 2, i)]); if (t.lengthSq() < 1e-10) t.copy(dirs[Math.min(m - 2, i)]);
      t.addScaledVector(nv, -t.dot(nv)).normalize();
      const b = new T.Vector3().crossVectors(t, nv).normalize();
      let esc = 1; (opc.polos || []).forEach((pl) => { esc = Math.min(esc, Math.max(0, Math.min(1, pts[i].distanceTo(pl.p) / Math.max(1e-6, pl.r)))); });
      const perto = [cm.fac[Math.max(0, i - 1)], cm.fac[Math.min(m - 2, i)]];
      const base = [], topo = [];
      for (let k = 0; k < K; k++) {
        const u = -1 + 2 * k / (K - 1), q = pts[i].clone().addScaledVector(b, u * w / 2 * esc);
        let s = projetar(T, q, nv, perto, grades);
        if (!s) { const N = Ns[Math.min(m - 2, i)], den = nv.dot(N); s = q.clone().addScaledVector(nv, -(q.clone().sub(pts[i]).dot(N)) / (Math.abs(den) < 0.2 ? 0.2 : den)); }
        const bb = s.addScaledVector(nv, folga);
        base.push(bb); topo.push(bb.clone().addScaledVector(nv, h * alturas[k]));
      }
      aneis.push(base.concat(topo.reverse()));
    }
    /* malha: laterais (anéis consecutivos) + tampas nas pontas (leque a partir do centro) */
    const pos = [], idx = [], uv = [], nR = 2 * K; let s0 = 0;
    for (let i = 0; i < m; i++) { if (i) s0 += pts[i].distanceTo(pts[i - 1]); aneis[i].forEach((p, k) => { pos.push(p.x, p.y, p.z); uv.push(s0, k / nR); }); }
    /* [253ª] a face de baixo (encostada no casco, 1 mm acima dele) não é desenhada: é invisível por fora (o casco a cobre) e, com material de
       dupla face, ficaria a 1 mm da chapa — nas dobras das facetas a corda entre duas estações chega a 0,2 mm (z-fighting). */
    const semBase = opc.base !== true;
    for (let i = 0; i < m - 1; i++) for (let k = 0; k < nR; k++) {
      if (semBase && k < K - 1) continue;
      const a = i * nR + k, b = i * nR + (k + 1) % nR, c = a + nR, d = b + nR;
      idx.push(a, b, d, a, d, c);
    }
    [0, m - 1].forEach((i, e) => {
      const cen = new T.Vector3(); aneis[i].forEach((p) => cen.add(p)); cen.multiplyScalar(1 / nR);
      const ci = pos.length / 3; pos.push(cen.x, cen.y, cen.z); uv.push(0, 0);
      const b0 = pos.length / 3; aneis[i].forEach((p) => { pos.push(p.x, p.y, p.z); uv.push(0, 0); });
      for (let k = 0; k < nR; k++) { const a = b0 + k, b = b0 + (k + 1) % nR; if (e) idx.push(ci, a, b); else idx.push(ci, b, a); }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  /** Ponto do anel (polilinha que começa na borda) onde a distância ao plano da borda (normal nb, por pb) chega a L; se não chega, o mais longe. */
  function pontoADistancia(anel, nb, pb, L) {
    const dist = (p) => Math.abs((p.x - pb.x) * nb.x + (p.y - pb.y) * nb.y + (p.z - pb.z) * nb.z);
    let melhor = anel[0], dm = 0;
    for (let k = 1; k < anel.length; k++) {
      const d0 = dist(anel[k - 1]), d1 = dist(anel[k]);
      if (d1 >= L && d0 < L) return anel[k - 1].clone().lerp(anel[k], (L - d0) / Math.max(1e-9, d1 - d0));
      if (d1 > dm) { dm = d1; melhor = anel[k]; }
    }
    return melhor.clone();
  }
  /**
   * Aba de contorno assentada nas facetas da borda: estações { B (na borda), F (na superfície, a L da borda), u (para fora, no plano da borda) }.
   * Faces: de fora (B'F'), da frente (F F'), de trás (B B') e as duas tampas. A face de dentro fica encostada no casco (não é desenhada).
   */
  function aba(T, est, saliencia) {
    const pos = [], idx = [], uv = [], n = est.length; if (n < 2) return null;
    const q = (p) => { pos.push(p.x, p.y, p.z); uv.push(0, 0); return pos.length / 3 - 1; };
    const V = est.map((e) => { const B2 = e.B.clone().addScaledVector(e.u, saliencia), F2 = e.F.clone().addScaledVector(e.u, saliencia); return [e.B, e.F, F2, B2]; });
    const quad = (a, b, c, d) => { const ia = q(a), ib = q(b), ic = q(c), id = q(d); idx.push(ia, ib, ic, ia, ic, id); };
    for (let k = 0; k < n - 1; k++) {
      const A = V[k], B = V[k + 1];
      quad(A[3], B[3], B[2], A[2]);   /* de fora */
      quad(A[1], A[2], B[2], B[1]);   /* frente */
      quad(A[0], B[0], B[3], A[3]);   /* trás (no plano da borda) */
    }
    quad(V[0][0], V[0][3], V[0][2], V[0][1]); quad(V[n - 1][0], V[n - 1][1], V[n - 1][2], V[n - 1][3]);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  window.CascoFacetado = { lowPoly, grade, malhaGrade, cortePlano, recortar, juntar, nervura, projetar, pontoADistancia, aba };
})();
