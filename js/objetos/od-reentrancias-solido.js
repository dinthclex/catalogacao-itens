/* =====================================================================================================================
 * js/objetos/od-reentrancias-solido.js — [253ª] SÓLIDO DO PILAR / VIGA POR RECORTE (subtração de volumes) — window.ODSolidoRe.
 *
 * Pedidos (verbatim, resumidos):
 *  • "no 'Pilar redondo de concreto' [...] Ao ativar a 'Abertura para passar uma viga', o pedaço de cilindro deve seguir as faces já definidas
 *     em cima e embaixo a fim de que fiquem alinhadas e coplanares, mesmo quando está no 'Low poly'. Deve ser possível colocar reentrância neste
 *     pilar redondo. Elas partem da forma quadrada de seção transversal [...]. Só vão começar a aparecer na forma cilíndrica, depois de avançar
 *     um pouco mesmo."
 *  • "pilar e viga: O canto arredondado/chanfrado só está aparecendo, quando a 'Largura no fundo' da reentrância é igual ou maior do que a
 *     'Largura da reentrância'. Deve aparecer em qualquer medida. A medida de fundo deve poder ir além da medida de fora. [...] Aquela inclinação
 *     da reentrância que é gerada formando um trapézio deve ser possível definir se esta inclinação também ficará na parte de dentro dos
 *     contornos das extremidades também."
 *
 * Como funciona: o corpo (retângulo com as quinas do objeto, ou o cilindro com os MESMOS segmentos do modelo — 32, ou 6 no Low poly) é um
 * prisma; de cada lado com reentrância, cada trecho aberto entre dois volumes de contorno vira um "cortador" (prisma com a seção do entalhe:
 * trapézio, retângulo ou cauda de andorinha, já com as quinas da boca arredondadas/chanfradas) e é SUBTRAÍDO do corpo por uma árvore BSP
 * (o mesmo método do csg.js, reescrito aqui em poucas linhas — sem dependência nova). Com "inclinação também nos contornos", as pontas do
 * cortador ficam inclinadas como as paredes do trapézio (o entalhe vira um cocho de paredes todas inclinadas). A abertura para viga é mais um
 * cortador (caixa) — por isso, no pilar redondo, a faixa do furo sai do MESMO cilindro e fica alinhada com o de cima e o de baixo.
 * O resultado é uma malha única, sem faces sobrepostas (sem z-fighting). Resultados iguais são guardados (cache) e reaproveitados.
 * [255ª] Também: união (projeções viram uma peça só com o corpo), interseção (pontas do entalhe arredondadas onde encostam num volume, com
 * 'Cantos arredondados'), aberturas como caixas orientadas (yaw/pitch), seção qualquer (perfil H do pilar e I da viga) e trecho [sIni, sFim].
 * Coordenadas canônicas: u = x (largura), v = z (profundidade, frente = +v), s = y (comprimento, de 0 a L).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const EPS = 1e-5;
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // ─────────────────────────── núcleo BSP (subtração de sólidos) ───────────────────────────
  class Vert {
    constructor(p, n) { this.p = p; this.n = n; }
    clone() { return new Vert(this.p.slice(), this.n.slice()); }
    flip() { this.n = [-this.n[0], -this.n[1], -this.n[2]]; }
    interp(o, t) { return new Vert(lerp3(this.p, o.p, t), lerp3(this.n, o.n, t)); }
  }
  class Plano {
    constructor(n, w) { this.n = n; this.w = w; }
    clone() { return new Plano(this.n.slice(), this.w); }
    flip() { this.n = [-this.n[0], -this.n[1], -this.n[2]]; this.w = -this.w; }
    /** Plano pelo método de Newell (robusto mesmo com 3 primeiros pontos alinhados). null se o polígono for degenerado. */
    static de(vs) {
      let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0; const k = vs.length;
      for (let i = 0; i < k; i++) {
        const a = vs[i].p, b = vs[(i + 1) % k].p;
        nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
        cx += a[0]; cy += a[1]; cz += a[2];
      }
      const L = Math.hypot(nx, ny, nz); if (L < 1e-12) return null;
      const n = [nx / L, ny / L, nz / L]; return new Plano(n, (n[0] * cx + n[1] * cy + n[2] * cz) / k);
    }
    split(pol, cf, cb, f, b) {
      const COP = 0, FR = 1, BK = 2, SP = 3; let tipo = 0; const tipos = [];
      for (const v of pol.v) { const t = dot3(this.n, v.p) - this.w, ty = t < -EPS ? BK : t > EPS ? FR : COP; tipo |= ty; tipos.push(ty); }
      if (tipo === COP) (dot3(this.n, pol.plano.n) > 0 ? cf : cb).push(pol);
      else if (tipo === FR) f.push(pol);
      else if (tipo === BK) b.push(pol);
      else {
        const ff = [], bb = [], k = pol.v.length;
        for (let i = 0; i < k; i++) {
          const j = (i + 1) % k, ti = tipos[i], tj = tipos[j], vi = pol.v[i], vj = pol.v[j];
          if (ti !== BK) ff.push(vi); if (ti !== FR) bb.push(ti !== BK ? vi.clone() : vi);
          if ((ti | tj) === SP) { const t = (this.w - dot3(this.n, vi.p)) / dot3(this.n, sub3(vj.p, vi.p)), v = vi.interp(vj, t); ff.push(v); bb.push(v.clone()); }
        }
        if (ff.length >= 3) f.push(new Poli(ff, pol.cil, pol.plano.clone()));
        if (bb.length >= 3) b.push(new Poli(bb, pol.cil, pol.plano.clone()));
      }
    }
  }
  class Poli {
    constructor(v, cil, plano) { this.v = v; this.cil = !!cil; this.plano = plano || Plano.de(v); }
    clone() { return new Poli(this.v.map((x) => x.clone()), this.cil, this.plano.clone()); }
    flip() { this.v.reverse(); this.v.forEach((x) => x.flip()); this.plano.flip(); }
  }
  class No {
    constructor(pols) { this.plano = null; this.f = null; this.b = null; this.pols = []; if (pols) this.build(pols); }
    invert() {
      const pilha = [this];
      while (pilha.length) { const n = pilha.pop(); n.pols.forEach((p) => p.flip()); if (n.plano) n.plano.flip(); const t = n.f; n.f = n.b; n.b = t; if (n.f) pilha.push(n.f); if (n.b) pilha.push(n.b); }
    }
    clipPols(pols) {
      if (!this.plano) return pols.slice();
      let f = [], b = []; for (const p of pols) this.plano.split(p, f, b, f, b);
      if (this.f) f = this.f.clipPols(f);
      b = this.b ? this.b.clipPols(b) : [];
      return f.concat(b);
    }
    clipTo(bsp) { const pilha = [this]; while (pilha.length) { const n = pilha.pop(); n.pols = bsp.clipPols(n.pols); if (n.f) pilha.push(n.f); if (n.b) pilha.push(n.b); } }
    todos() { const out = [], pilha = [this]; while (pilha.length) { const n = pilha.pop(); for (const p of n.pols) out.push(p); if (n.f) pilha.push(n.f); if (n.b) pilha.push(n.b); } return out; }
    build(pols) {
      if (!pols.length) return;
      if (!this.plano) this.plano = pols[0].plano.clone();
      const f = [], b = []; for (const p of pols) this.plano.split(p, this.pols, this.pols, f, b);
      if (f.length) { if (!this.f) this.f = new No(); this.f.build(f); }
      if (b.length) { if (!this.b) this.b = new No(); this.b.build(b); }
    }
  }
  /** A − B (listas de polígonos de sólidos fechados, normais para fora). */
  function subtrair(A, B) {
    const a = new No(A.map((p) => p.clone())), b = new No(B.map((p) => p.clone()));
    a.invert(); a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert(); a.build(b.todos()); a.invert();
    return a.todos();
  }
  /** [255ª] A ∪ B — faces coplanares das duas peças viram UMA (a projeção encostada na face do pilar não deixa duas faces no mesmo plano). */
  function unir(A, B) {
    const a = new No(A.map((p) => p.clone())), b = new No(B.map((p) => p.clone()));
    a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert(); a.build(b.todos());
    return a.todos();
  }
  /** [255ª] A ∩ B (cortador da reentrância com as pontas arredondadas = prisma da seção ∩ prisma do perfil das pontas). */
  function intersectar(A, B) {
    const a = new No(A.map((p) => p.clone())), b = new No(B.map((p) => p.clone()));
    a.invert(); b.clipTo(a); b.invert(); a.clipTo(b); b.clipTo(a); a.build(b.todos()); a.invert();
    return a.todos();
  }

  // ─────────────────────────── polígonos 2D e prismas ───────────────────────────
  const area2 = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const norm2 = (x, y) => { const L = Math.hypot(x, y) || 1; return [x / L, y / L]; };
  /** Arredonda (ou chanfra) as quinas CONVEXAS de um polígono anti-horário. segs = segmentos do arco. */
  function arredondar(pts, r, chanfro, segs) {
    if (!(r > 0.0005) || pts.length < 3) return pts.slice();
    const out = [], k = pts.length;
    for (let i = 0; i < k; i++) {
      const p = pts[(i + k - 1) % k], c = pts[i], q = pts[(i + 1) % k];
      const cr = (c[0] - p[0]) * (q[1] - c[1]) - (c[1] - p[1]) * (q[0] - c[0]);
      const lp = Math.hypot(p[0] - c[0], p[1] - c[1]), lq = Math.hypot(q[0] - c[0], q[1] - c[1]);
      if (cr <= 1e-12 || lp < 1e-6 || lq < 1e-6) { out.push(c); continue; }
      const u1 = [(p[0] - c[0]) / lp, (p[1] - c[1]) / lp], u2 = [(q[0] - c[0]) / lq, (q[1] - c[1]) / lq];
      const al = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1]))); if (al > Math.PI - 0.02) { out.push(c); continue; }
      out.push(...canto(c, u1, u2, r, chanfro, segs, 0.45 * Math.min(lp, lq)));
    }
    return out;
  }
  /** Pontos do arco (ou chanfro) de uma quina c com direções u1 (para o ponto de antes) e u2 (para o de depois); tfMax limita o recuo. */
  function canto(c, u1, u2, r, chanfro, segs, tfMax) {
    const al = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
    const tf = Math.min(r / Math.tan(al / 2), tfMax); if (!(tf > 1e-5)) return [c];
    const A = [c[0] + u1[0] * tf, c[1] + u1[1] * tf], B = [c[0] + u2[0] * tf, c[1] + u2[1] * tf];
    if (chanfro) return [A, B];
    const rr = tf * Math.tan(al / 2), bi = norm2(u1[0] + u2[0], u1[1] + u2[1]), dC = rr / Math.sin(al / 2), C = [c[0] + bi[0] * dC, c[1] + bi[1] * dC];
    const tA = Math.atan2(A[1] - C[1], A[0] - C[0]); let dT = Math.atan2(B[1] - C[1], B[0] - C[0]) - tA;
    while (dT > Math.PI) dT -= 2 * Math.PI; while (dT < -Math.PI) dT += 2 * Math.PI;
    const out = []; for (let i = 0; i <= segs; i++) { const a = tA + dT * i / segs; out.push([C[0] + rr * Math.cos(a), C[1] + rr * Math.sin(a)]); }
    return out;
  }
  /** Círculo com a MESMA fase do CylinderGeometry do three.js (x = r·sen θ, z = r·cos θ), em ordem anti-horária no plano (u, v). */
  function circulo(r, N) { const out = []; for (let i = 0; i < N; i++) { const t = (i / N) * Math.PI * 2; out.push([r * Math.sin(t), r * Math.cos(t)]); } return area2(out) < 0 ? out.reverse() : out; }

  /** Polígono 3D orientado (normal na direção `quer`); normais por vértice opcionais. */
  function poli(pts, quer, normais, cil) {
    let vs = pts.map((p, i) => new Vert(p.slice(), normais ? normais[i].slice() : [0, 0, 0]));
    let pl = Plano.de(vs); if (!pl) return null;
    if (quer && dot3(pl.n, quer) < 0) { vs = vs.reverse(); pl.flip(); }
    if (!normais) vs.forEach((v) => { v.n = pl.n.slice(); });
    return new Poli(vs, cil, pl);
  }
  /** Prisma de seção `sec` (u, v) ao longo de s, com as pontas s0[i] e s1[i] por vértice (pontas inclinadas = planos). cil = lados lisos (cilindro). */
  function prisma(T, sec, s0, s1, opc) {
    opc = opc || {};
    let P = sec.slice(), A0 = s0.slice(), A1 = s1.slice();
    if (area2(P) < 0) { P.reverse(); A0.reverse(); A1.reverse(); }
    const out = [], k = P.length;
    for (let i = 0; i < k; i++) {
      const j = (i + 1) % k, a = P[i], b = P[j], du = b[0] - a[0], dv = b[1] - a[1]; if (Math.hypot(du, dv) < 1e-7) continue;
      const pts = [[a[0], A0[i], a[1]], [b[0], A0[j], b[1]], [b[0], A1[j], b[1]], [a[0], A1[i], a[1]]];
      const nr = opc.cil ? [a, b, b, a].map((q) => { const L = Math.hypot(q[0], q[1]) || 1; return [q[0] / L, 0, q[1] / L]; }) : null;
      const pp = poli(pts, [dv, 0, -du], nr, !!opc.cil); if (pp) out.push(pp);
    }
    const tampa = (S, quer) => {
      if (opc.convexo) { const pp = poli(P.map((q, i) => [q[0], S[i], q[1]]), quer); if (pp) out.push(pp); return; }
      const tri = T.ShapeUtils.triangulateShape(P.map((q) => new T.Vector2(q[0], q[1])), []);
      tri.forEach(([x, y, z]) => { const pp = poli([x, y, z].map((i) => [P[i][0], S[i], P[i][1]]), quer); if (pp) out.push(pp); });
    };
    tampa(A0, [0, -1, 0]); tampa(A1, [0, 1, 0]);
    return out;
  }

  /** [255ª] Prisma de seção `sec` (x, y) extrudado em z de z0 a z1, levado ao espaço canônico por `map(x, y, z) → [u, s, v]` (mapa rígido). */
  function prismaMap(T, sec, z0, z1, map) {
    let P = sec.slice(); if (area2(P) < 0) P.reverse();
    const o = map(0, 0, 0), lin = (x, y, z) => { const q = map(x, y, z); return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; };
    const out = [], k = P.length;
    for (let i = 0; i < k; i++) {
      const a = P[i], b = P[(i + 1) % k], dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.hypot(dx, dy) < 1e-7) continue;
      const pp = poli([map(a[0], a[1], z0), map(b[0], b[1], z0), map(b[0], b[1], z1), map(a[0], a[1], z1)], lin(dy, -dx, 0)); if (pp) out.push(pp);
    }
    const tri = T.ShapeUtils.triangulateShape(P.map((q) => new T.Vector2(q[0], q[1])), []);
    [[z0, -1], [z1, 1]].forEach(([z, sg]) => tri.forEach(([x, y, w]) => { const pp = poli([x, y, w].map((i) => map(P[i][0], P[i][1], z)), lin(0, 0, sg)); if (pp) out.push(pp); }));
    return out;
  }
  /** [255ª] Caixa orientada: centro c, eixos unitários e (3) e meias-medidas h (3) — 6 faces com a normal para fora. */
  function caixaPols(c, e, h) {
    const P = (a, b, d) => [0, 1, 2].map((i) => c[i] + e[0][i] * a * h[0] + e[1][i] * b * h[1] + e[2][i] * d * h[2]), out = [];
    [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(([i, j, k]) => [-1, 1].forEach((sg) => {
      const q = (a, b) => { const t = [0, 0, 0]; t[i] = sg; t[j] = a; t[k] = b; return P(t[0], t[1], t[2]); };
      const pp = poli([q(1, 1), q(-1, 1), q(-1, -1), q(1, -1)], e[i].map((x) => x * sg)); if (pp) out.push(pp);
    }));
    return out;
  }
  /** [255ª] BufferGeometry (triângulos, normais por vértice) deslocada por `d` → polígonos (peça arredondada unida ao corpo). */
  function geoPols(g, d) {
    const pos = g.attributes.position, nor = g.attributes.normal, idx = g.index, n = idx ? idx.count : pos.count, out = [];
    const V = (i) => { const j = idx ? idx.getX(i) : i; return new Vert([pos.getX(j) + d[0], pos.getY(j) + d[1], pos.getZ(j) + d[2]], nor ? [nor.getX(j), nor.getY(j), nor.getZ(j)] : [0, 0, 0]); };
    for (let i = 0; i + 2 < n; i += 3) {
      const vs = [V(i), V(i + 1), V(i + 2)], pl = Plano.de(vs); if (!pl) continue;
      if (!nor) vs.forEach((v) => { v.n = pl.n.slice(); });
      out.push(new Poli(vs, false, pl));
    }
    return out;
  }

  // ─────────────────────────── entalhe (cortador de um lado) ───────────────────────────
  /** Referencial de cada lado: M = centro da face (do quadrado/retângulo envolvente), t = ao longo da face, n = para dentro. */
  function referencial(lado, U, V) {
    if (lado === 'frente') return { M: [0, V / 2], t: [1, 0], n: [0, -1], face: U, prof: V };
    if (lado === 'tras') return { M: [0, -V / 2], t: [-1, 0], n: [0, 1], face: U, prof: V };
    if (lado === 'dir') return { M: [U / 2, 0], t: [0, -1], n: [-1, 0], face: V, prof: U };
    return { M: [-U / 2, 0], t: [0, 1], n: [1, 0], face: V, prof: U };
  }
  const paraCan = (R, a, t) => [R.M[0] + R.t[0] * a + R.n[0] * t, R.M[1] + R.t[1] * a + R.n[1] * t];
  const paraLoc = (R, p) => { const x = p[0] - R.M[0], y = p[1] - R.M[1]; return [x * R.t[0] + y * R.t[1], x * R.n[0] + y * R.n[1]]; };
  /** Entrada da reta P0 + λ·dir no polígono-base (coordenadas locais): o primeiro ponto em que ela fura o contorno vindo de fora. */
  function entrada(baseLoc, P0, dir) {
    let melhor = null;
    for (let i = 0; i < baseLoc.length; i++) {
      const a = baseLoc[i], b = baseLoc[(i + 1) % baseLoc.length], ex = b[0] - a[0], ey = b[1] - a[1];
      const den = dir[0] * ey - dir[1] * ex; if (Math.abs(den) < 1e-12) continue;
      const wx = a[0] - P0[0], wy = a[1] - P0[1], lam = (wx * ey - wy * ex) / den, mu = (wx * dir[1] - wy * dir[0]) / den;
      if (mu < -1e-9 || mu > 1 + 1e-9) continue;
      if (!melhor || lam < melhor.lam) melhor = { lam, p: [P0[0] + dir[0] * lam, P0[1] + dir[1] * lam], e: norm2(ex, ey) };
    }
    return melhor;
  }
  /** Seção (local a, t) do cortador de um lado, com as quinas da boca arredondadas. Devolve { pts (canônicos), ts (profundidade local) }. */
  function secaoEntalhe(R, baseLoc, w0, w1, d, r, chanfro, segs, ext) {
    const lado = (sg) => {   /* sg = −1 parede da esquerda (a < 0), +1 da direita */
      const M0 = [sg * w0 / 2, 0], B = [sg * w1 / 2, d], len = Math.hypot(B[0] - M0[0], B[1] - M0[1]), dir = [(B[0] - M0[0]) / len, (B[1] - M0[1]) / len];
      const sem = [[sg * w0 / 2, -ext], M0, B];
      if (!(r > 0.0005)) return sem;
      const E = entrada(baseLoc, [M0[0] - dir[0] * 10, M0[1] - dir[1] * 10], dir); if (!E) return sem;
      const lamE = E.lam - 10; if (lamE > len - 1e-4) return sem;   /* a parede nem chega a furar o corpo */
      let fd = E.e; if (fd[0] * sg < 0) fd = [-fd[0], -fd[1]];      /* ao longo da face, para longe do entalhe */
      const resto = Math.max(1e-4, len - Math.max(0, lamE)), faixa = Math.max(0.002, Math.min(r * 4, (R.face - Math.max(w0, w1)) / 2));
      const pts = canto(E.p, fd, dir, r, chanfro, segs, Math.min(0.45 * resto, 0.45 * faixa)); if (pts.length < 2) return sem;
      const A = pts[0]; let no = [fd[1], -fd[0]]; if (no[1] > 0) no = [-no[0], -no[1]];   /* normal para fora (t negativo) */
      const Aout = [A[0] + no[0] * 0.002, A[1] + no[1] * 0.002];
      return [[Aout[0], -ext], Aout].concat(pts, [B]);
    };
    const esq = lado(-1), dir = lado(1).reverse(), loc = esq.concat(dir);
    return { pts: loc.map((q) => paraCan(R, q[0], q[1])), ts: loc.map((q) => q[1]) };
  }

  // ─────────────────────────── montagem do sólido ───────────────────────────
  const CACHE = new Map();
  /**
   * opc = { forma: 'ret'|'redondo', U, V, L, N (segmentos do cilindro), arred (raio das quinas), chanfro, segArco,
   *         re: { w0, w1, d, lados: { frente: [[p0, p1, incl0, incl1], ...], ... } } | null,   ← trechos abertos; incl = ponta inclinada (contorno)
   *         abertura: { eixo: 'u'|'v', larg, s0, s1 } | null, uv: 'caixa'|'cilindro' }
   * Devolve uma BufferGeometry (posição, normal, uv) no espaço canônico (u = x, s = y, v = z).
   */
  function geometria(T, opc) {
    const chave = JSON.stringify(opc);
    if (CACHE.has(chave)) { const g = CACHE.get(chave); CACHE.delete(chave); CACHE.set(chave, g); return g.clone(); }
    const g = montar(T, opc);
    CACHE.set(chave, g); if (CACHE.size > 60) { const k = CACHE.keys().next().value; const v = CACHE.get(k); CACHE.delete(k); try { v.dispose(); } catch (e) { /* ignora */ } }
    return g.clone();
  }
  function montar(T, o) {
    const { U, V, L } = o, segs = Math.max(1, o.segArco || 4);
    const redondo = o.forma === 'redondo', r = Math.min(U, V) / 2, sA = o.sIni || 0, sB = o.sFim != null ? o.sFim : L;
    const base = redondo ? circulo(r, Math.max(3, o.N || 32)) : o.forma === 'poli' && Array.isArray(o.secao) ? o.secao.map((p) => p.slice())
      : arredondar([[-U / 2, -V / 2], [U / 2, -V / 2], [U / 2, V / 2], [-U / 2, V / 2]], o.arred || 0, !!o.chanfro, segs);
    let pols = prisma(T, base, base.map(() => sA), base.map(() => sB), { cil: redondo, convexo: o.forma !== 'poli' });
    const ext = 0.05;
    if (o.re) {
      const re = o.re;
      Object.keys(re.lados || {}).forEach((lado) => {
        const trechos = re.lados[lado]; if (!trechos || !trechos.length) return;
        const R = referencial(lado, U, V), w0 = Math.max(0.01, Math.min(re.w0, R.face - 0.04)), w1 = Math.max(0.005, Math.min(re.w1, R.face - 0.02)), d = Math.max(0.004, Math.min(re.d, R.prof / 2 - 0.01));
        const sec = secaoEntalhe(R, base.map((p) => paraLoc(R, p)), w0, w1, d, o.arred || 0, !!o.chanfro, segs, ext);
        const k = (w0 - w1) / (2 * d);   /* inclinação das paredes do trapézio (negativa na cauda de andorinha) */
        trechos.forEach((tr) => {
          const cut = cortadorTrecho(T, R, sec, d, k, tr, o, segs, ext); if (cut) pols = subtrair(pols, cut);
        });
      });
    }
    /* [255ª] projeções (caixas, arredondadas ou não) UNIDAS ao corpo já rebaixado: viram uma peça só com ele (sem face dupla no encontro) */
    (o.uniao || []).forEach((b) => {
      let add;
      const rr = Math.min(+b.r || 0, b.h[0] / 1.1, b.h[1] / 1.1, b.h[2] / 1.1);
      if (rr > 0.0005 && window.ObjDet) {
        const g = b.chanfro && ObjDet.prismaArred ? ObjDet.prismaArred(T, b.h[0] * 2, b.h[1] * 2, b.h[2] * 2, [rr, rr, rr, rr], true) : ObjDet.caixaArred(T, b.h[0] * 2, b.h[1] * 2, b.h[2] * 2, rr);
        add = geoPols(g, b.c); g.dispose();
      } else add = caixaPols(b.c, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], b.h);
      if (add.length) pols = unir(pols, add);
    });
    /* [255ª] aberturas: caixas orientadas (yaw/pitch) que atravessam a peça — cortam corpo, volumes e projeções */
    (o.aberturas || []).forEach((a) => { pols = subtrair(pols, caixaPols(a.c, a.e, a.h)); });
    if (o.abertura) {
      const a = o.abertura, h = a.larg / 2, sec = a.eixo === 'v' ? [[-U, -h], [U, -h], [U, h], [-U, h]] : [[-h, -V], [h, -V], [h, V], [-h, V]];
      pols = subtrair(pols, prisma(T, sec, sec.map(() => a.s0), sec.map(() => a.s1), { convexo: true }));
    }
    return paraGeometria(T, pols, o);
  }
  /** Cortador de um trecho aberto [p0, p1] da reentrância. tr = [p0, p1, incl0, incl1, m0, m1]: incl = ponta inclinada como o trapézio;
   *  m = recuo máximo do arredondamento da ponta (0 = ponta viva). [255ª] "os cantos dos volumes não estão sendo arredondados": com 'Cantos
   *  arredondados', a aresta da boca em cada ponta que encosta num volume ganha o mesmo arco (ou chanfro) — o cortador vira
   *  (prisma da seção) ∩ (prisma do perfil das pontas, extrudado ao longo da face). */
  function cortadorTrecho(T, R, sec, d, k, tr, o, segs, ext) {
    const [p0, p1, i0, i1] = tr, r = o.arred || 0;
    let k0 = i0 ? k : 0, k1 = i1 ? k : 0;
    if (k0 + k1 > 0 && p1 - p0 - (k0 + k1) * d < 0.002) { const f = Math.max(0, (p1 - p0 - 0.002) / ((k0 + k1) * d)); k0 *= f; k1 *= f; }   /* o fundo do cocho nunca some */
    const lim = 0.45 * Math.min(p1 - p0, d);
    const m0 = r > 0.0005 && +tr[4] > 0 ? Math.min(+tr[4], lim) : 0, m1 = r > 0.0005 && +tr[5] > 0 ? Math.min(+tr[5], lim) : 0;
    if (!(m0 > 1e-4) && !(m1 > 1e-4)) {
      const A0 = sec.ts.map((t) => p0 + k0 * t), A1 = sec.ts.map((t) => p1 - k1 * t);
      if (A0.some((a, i) => A1[i] - a < 1e-4)) return null;
      return prisma(T, sec.pts, A0, A1);
    }
    const far = r + 0.03, D2 = d + 0.02;
    const A0 = sec.ts.map((t) => (m0 > 1e-4 ? p0 - far : p0 + k0 * t)), A1 = sec.ts.map((t) => (m1 > 1e-4 ? p1 + far : p1 - k1 * t));
    if (A0.some((a, i) => A1[i] - a < 1e-4)) return null;
    const P1 = prisma(T, sec.pts, A0, A1), pts = [];
    if (m0 > 1e-4) { const arc = canto([p0, 0], [-1, 0], norm2(k0, 1), r, !!o.chanfro, segs, m0); pts.push([arc[0][0], -ext], ...arc, [p0 + k0 * D2, D2]); }
    else pts.push([p0 - far - 1, -ext], [p0 - far - 1, D2]);
    if (m1 > 1e-4) { const arc = canto([p1, 0], [1, 0], norm2(-k1, 1), r, !!o.chanfro, segs, m1); pts.push([p1 - k1 * D2, D2], ...arc.slice().reverse(), [arc[0][0], -ext]); }
    else pts.push([p1 + far + 1, D2], [p1 + far + 1, -ext]);
    const F = R.face + 0.1, map = (s, t, a) => [R.M[0] + R.t[0] * a + R.n[0] * t, s, R.M[1] + R.t[1] * a + R.n[1] * t];
    const P2 = prismaMap(T, pts, -F, F, map);
    return intersectar(P1, P2);
  }
  function paraGeometria(T, pols, o) {
    const pos = [], nor = [], uv = [], { U, V, L } = o, cil = o.uv === 'cilindro', r = Math.min(U, V) / 2, P = 2 * Math.PI * r, S = Math.max(U, V);
    pols.forEach((pl) => {
      if (pl.v.length < 3) return;
      const n = pl.plano.n, ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
      const uvs = pl.v.map((v) => {
        const [x, y, z] = v.p;
        if (cil) {
          if (pl.cil) return [Math.atan2(x, z) / (2 * Math.PI) + 0.5, y / L];
          if (ay >= Math.max(ax, az)) return [x / P + 0.5, z / L + 0.5];
          return ax >= az ? [z / P + 0.5, y / L] : [x / P + 0.5, y / L];
        }
        if (ay >= Math.max(ax, az)) return [x / S + 0.5, z / S + 0.5];
        return ax >= az ? [z / S + 0.5, y / L] : [x / S + 0.5, y / L];
      });
      if (cil && pl.cil) { const us = uvs.map((q) => q[0]); if (Math.max(...us) - Math.min(...us) > 0.5) uvs.forEach((q) => { if (q[0] < 0.5) q[0] += 1; }); }
      if (o.uvTroca) uvs.forEach((q) => { const t = q[0]; q[0] = q[1]; q[1] = t; });   /* [255ª] viga: o u da textura corre ao longo do comprimento */
      for (let i = 1; i < pl.v.length - 1; i++) {
        [0, i, i + 1].forEach((k) => {
          const v = pl.v[k], nn = v.n, Ln = Math.hypot(nn[0], nn[1], nn[2]) || 1;
          pos.push(v.p[0], v.p[1], v.p[2]); nor.push(nn[0] / Ln, nn[1] / Ln, nn[2] / Ln); uv.push(uvs[k][0], uvs[k][1]);
        });
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }

  /** Borda do polígono do pilar redondo na face `lado`, no trecho lateral [a0, a1] (local): a menor profundidade da superfície (para as projeções). */
  function fundoRedondo(r, N, lado, a0, a1) {
    const R = referencial(lado, 2 * r, 2 * r), base = circulo(r, N).map((p) => paraLoc(R, p));
    const tEm = (a) => { const E = entrada(base, [a, -10], [0, 1]); return E ? E.lam - 10 : null; };
    let pior = 0; const cand = [a0, a1]; base.forEach((p) => { if (p[0] > a0 && p[0] < a1 && p[1] < r) cand.push(p[0]); });
    for (const a of cand) { const t = tEm(a); if (t == null) return r; pior = Math.max(pior, t); }
    return Math.min(r, pior);
  }

  window.ODSolidoRe = { geometria, subtrair, unir, intersectar, prisma, prismaMap, caixaPols, arredondar, circulo, fundoRedondo, referencial, _cache: CACHE };
})();
