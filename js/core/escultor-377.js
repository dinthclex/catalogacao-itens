/* =====================================================================================================================
 * js/core/escultor-377.js — [377ª] ESCULTOR DE CORPOS: pele contínua, com ossos, para pessoas e bichos — window.Escultor377.
 *
 * Pedidos: "Sobre os objetos 'Quasímodo' e 'Le Bossu, o pedreiro da restauração', deve respirar, ter ossos para ter articulações realistas."
 * "Sobre a fauna, exceto os gatos e os cachorros, refaça todos os modelos."
 *
 * Como funciona
 *   1. O corpo é descrito por volumes simples (cones de pontas redondas e elipsoides) presos a ossos: músculos, barriga, focinho, casco…
 *   2. Os volumes são somados com uma união suave (campo de distâncias), então não há esferas encostadas nem fresta na junta: a pele é uma só.
 *   3. A superfície é extraída numa grade esparsa (redes de superfície): só os blocos por onde a pele passa são calculados. Cada vértice é puxado
 *      para a superfície exata, e a normal sai do próprio campo; por isso poucos polígonos já parecem lisos.
 *   4. Zonas (cabeça, mãos, patas) podem ter a malha mais fina que o resto.
 *   5. O peso de cada osso sai da distância aos volumes dele: a pele dobra na articulação em vez de abrir.
 *   6. A sombra das dobras (oclusão) também sai do campo e fica na cor do vértice: não custa nada por quadro.
 * A malha é guardada por modelo: dez cavalos usam a mesma geometria, cada um com os seus ossos.
 *
 * [378ª] MAIS RÁPIDO, COM A MESMA PELE. O projeto mostrou salas de bichos vazias por segundos depois de um salto: cada raça levava de 0,3 a 0,6 s aqui, com a
 * tela parada (a aba "Fauna refeita" gastava 11,7 s só nisto). O que mudou: blocos em dois tamanhos (o de 8 células só escolhe quais de 4 calcular, e cada um
 * leva a lista curta de volumes que o alcançam); volume cuja esfera está longe demais para se misturar nem é calculado; os pesos e a cor de cada vértice olham
 * só os volumes ao alcance; o segundo ajuste do vértice para quando ele já está na superfície.
 * JavaScript global puro; só usa o three.js do projeto; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, cl = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const smin = (a, b, k) => { if (k <= 1e-6) return a < b ? a : b; const h = k - Math.abs(a - b); return h <= 0 ? (a < b ? a : b) : (a < b ? a : b) - h * h * 0.25 / k; };
  const rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255], lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const GUARDA = new Map();

  class Corpo {
    constructor(T) { this.T = T; this.juntas = []; this.por = {}; this.prim = []; this.memb = [null]; this.membPor = {}; this.zonas = []; this.S = [this._saida(), this._saida()]; this.k = 0; this.tinta = null; this.uv = null; this.suaveCor = 0.35; }
    _saida() { return { p: [], n: [], c: [], u: [], si: [], sw: [], ix: [] }; }
    /** osso em (x, y, z) no espaço do corpo em repouso */
    junta(nome, pai, x, y, z) { this.por[nome] = this.juntas.length; this.juntas.push({ nome, pai: pai == null ? -1 : this.por[pai], x, y: y || 0, z: z || 0 }); return nome; }
    J(nome) { const j = this.juntas[this.por[nome]]; return [j.x, j.y, j.z]; }
    /** membro (braço, perna, orelha…): liga-se ao corpo só perto da raiz, com raio de mistura K; dois membros nunca se fundem */
    membro(nome, raiz, alcance, K) { this.membPor[nome] = this.memb.length; this.memb.push({ nome, raiz, alcance, K }); return nome; }
    /** cone de pontas redondas de a (raio ra) até b (raio rb). o: {k, cor, m, neg, so, ach: [nx, ny, nz, fator]} */
    cone(osso, a, b, ra, rb, o) { o = o || {}; const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2] || 1e-9; return this._add({ t: 0, osso, a, ba, l2, ra, rb, rr: ra - rb, c: [a[0] + ba[0] / 2, a[1] + ba[1] / 2, a[2] + ba[2] / 2], r: Math.max(ra, rb) + Math.sqrt(l2) / 2, rm: (ra + rb) / 2 }, o); }
    /** elipsoide de centro c e raios r; o.rot = [rx, ry, rz] */
    elip(osso, c, r, o) { o = o || {}; let m = null; if (o.rot) { const q = new this.T.Matrix4().makeRotationFromEuler(new this.T.Euler(...o.rot)).transpose().elements; m = [q[0], q[4], q[8], q[1], q[5], q[9], q[2], q[6], q[10]]; } return this._add({ t: 1, osso, c, e: r, mt: m, r: Math.max(...r), rm: Math.min(...r) }, o); }
    _add(p, o) { p.k = o.k == null ? p.rm * 0.6 : o.k; p.cor = o.cor == null ? null : typeof o.cor === 'number' ? rgb(o.cor) : o.cor; p.m = o.m ? this.membPor[o.m] : 0; p.neg = !!o.neg; p.so = !!o.so; p.pesos = o.pesos || null; p.mist = o.mist || Math.max(0.6 * p.rm, 1e-4); if (o.ach) { const [x, y, z, f] = o.ach, L = Math.hypot(x, y, z) || 1; p.ach = [x / L, y / L, z / L, f - 1]; p.af = Math.max(1, f); p.r *= Math.max(1, 1 / f); } this.prim.push(p); return p; }
    /** contas de cada volume que não mudam: tudo em números soltos, na mesma ordem para os dois tipos (o navegador lê bem mais rápido) */
    _preparar() {
      this.prim.forEach((p, i) => {
        const A = p.a || p.c, B = p.ba || p.e, m = p.mt || [1, 0, 0, 0, 1, 0, 0, 0, 1], l2 = p.l2 || 1, rr = p.rr || 0, h = p.ach;
        p.F = { t: p.t, m: p.m, neg: p.neg, k: p.k, ax: A[0], ay: A[1], az: A[2], bx: B[0], by: B[1], bz: B[2], l2, rr, ra: p.ra || 0, rb: p.rb || 0, a2: l2 - rr * rr, i2: 1 / l2, sr: Math.sign(rr) * rr * rr, rm: p.rm, giro: !!p.mt, m0: m[0], m1: m[1], m2: m[2], m3: m[3], m4: m[4], m5: m[5], m6: m[6], m7: m[7], m8: m[8], cx: p.c[0], cy: p.c[1], cz: p.c[2],
          /* a conta dá sempre pelo menos (distância ao centro − raio) ÷ mu: no elipsoide ela é aproximada (menor que a real nos compridos) e no achatado, dividida */
          raio: p.r, mu: (p.t ? Math.max(...p.e) / Math.max(1e-6, Math.min(...p.e)) : 1) * (h ? Math.max(h[3] + 1, 1 / (h[3] + 1)) : 1), ach: !!h, hx: h ? h[0] : 0, hy: h ? h[1] : 0, hz: h ? h[2] : 0, hf: h ? h[3] : 0, af: h ? p.af : 1, i };
      });
    }
    /** os dois lados de uma vez: f(lado 'E' | 'D', sinal de z) */
    pares(f) { f('E', -1); f('D', 1); }
    zona(min, max, celula) { this.zonas.push({ min, max, c: celula }); }

    dist(p, x, y, z) {
      if (p.ach) { const A = p.ach, d = ((x - p.c[0]) * A[0] + (y - p.c[1]) * A[1] + (z - p.c[2]) * A[2]) * A[3]; x += A[0] * d; y += A[1] * d; z += A[2] * d; return this._d(p, x, y, z) / p.af; }
      return this._d(p, x, y, z);
    }
    _d(p, x, y, z) {
      if (p.t === 0) {
        const px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2], b = p.ba, l2 = p.l2, rr = p.rr, a2 = l2 - rr * rr, i2 = 1 / l2, Y = px * b[0] + py * b[1] + pz * b[2], Z = Y - l2, ux = px * l2 - b[0] * Y, uy = py * l2 - b[1] * Y, uz = pz * l2 - b[2] * Y, x2 = ux * ux + uy * uy + uz * uz, y2 = Y * Y * l2, z2 = Z * Z * l2, k = Math.sign(rr) * rr * rr * x2;
        if (a2 <= 0) return Math.sqrt(px * px + py * py + pz * pz) - p.ra;
        if (Math.sign(Z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * i2 - p.rb;
        if (Math.sign(Y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * i2 - p.ra;
        return (Math.sqrt(x2 * a2 * i2) + Y * rr) * i2 - p.ra;
      }
      let px = x - p.c[0], py = y - p.c[1], pz = z - p.c[2]; const m = p.mt; if (m) { const a = m[0] * px + m[1] * py + m[2] * pz, b = m[3] * px + m[4] * py + m[5] * pz, c = m[6] * px + m[7] * py + m[8] * pz; px = a; py = b; pz = c; }
      const e = p.e, ax = px / e[0], ay = py / e[1], az = pz / e[2], k0 = Math.sqrt(ax * ax + ay * ay + az * az); if (k0 < 1e-5) return -p.rm; const bx = ax / e[0], by = ay / e[1], bz = az / e[2]; return k0 * (k0 - 1) / Math.sqrt(bx * bx + by * by + bz * bz);
    }
    /** distância até o volume preparado f (a mesma conta de dist) */
    _df(f, x, y, z) {
      if (f.ach) { const d = ((x - f.cx) * f.hx + (y - f.cy) * f.hy + (z - f.cz) * f.hz) * f.hf; x += f.hx * d; y += f.hy * d; z += f.hz * d; }
      let r; const px = x - f.ax, py = y - f.ay, pz = z - f.az;
      if (f.t === 0) {
        const l2 = f.l2, a2 = f.a2, bx = f.bx, by = f.by, bz = f.bz;
        if (a2 <= 0) r = Math.sqrt(px * px + py * py + pz * pz) - f.ra;
        else {
          const Y = px * bx + py * by + pz * bz, Z = Y - l2, ux = px * l2 - bx * Y, uy = py * l2 - by * Y, uz = pz * l2 - bz * Y, x2 = ux * ux + uy * uy + uz * uz, y2 = Y * Y * l2, z2 = Z * Z * l2, k = f.sr * x2;
          if ((Z > 0 ? a2 * z2 : Z < 0 ? -a2 * z2 : 0) > k) r = Math.sqrt(x2 + z2) * f.i2 - f.rb;
          else if ((Y > 0 ? a2 * y2 : Y < 0 ? -a2 * y2 : 0) < k) r = Math.sqrt(x2 + y2) * f.i2 - f.ra;
          else r = (Math.sqrt(x2 * a2 * f.i2) + Y * f.rr) * f.i2 - f.ra;
        }
      } else {
        let qx = px, qy = py, qz = pz; if (f.giro) { qx = f.m0 * px + f.m1 * py + f.m2 * pz; qy = f.m3 * px + f.m4 * py + f.m5 * pz; qz = f.m6 * px + f.m7 * py + f.m8 * pz; }
        const ax = qx / f.bx, ay = qy / f.by, az = qz / f.bz, k0 = Math.sqrt(ax * ax + ay * ay + az * az);
        if (k0 < 1e-5) r = -f.rm; else { const bx = ax / f.bx, by = ay / f.by, bz = az / f.bz; r = k0 * (k0 - 1) / Math.sqrt(bx * bx + by * by + bz * bz); }
      }
      return r / f.af;
    }
    campo(x, y, z, L) {
      if (this._np !== this.prim.length) { this._preparar(); this._np = this.prim.length; }
      const M = this._M || (this._M = new Float64Array(64)), nm = this.memb.length; for (let i = 0; i < nm; i++) M[i] = 1e9; let neg = false;
      for (let i = 0; i < L.length; i++) {
        const f = L[i].F; if (f.neg) { neg = true; continue; } const m = f.m, a = M[m], k = f.k;
        /* longe demais para se misturar com o que já se achou: a conta não mudaria o resultado */
        if (a < 1e8) { const ak = a + k, l = (ak > 0 ? ak * f.mu : ak) + f.raio; if (l <= 0) continue; const u = x - f.cx, v = y - f.cy, w = z - f.cz; if (u * u + v * v + w * w > l * l) continue; }
        const d = this._df(f, x, y, z); if (a > 1e8) M[m] = d; else if (k <= 1e-6) M[m] = a < d ? a : d; else { const e = a < d ? d - a : a - d, h = k - e; M[m] = h <= 0 ? (a < d ? a : d) : (a < d ? a : d) - h * h * 0.25 / k; }
      }
      const B = M[0]; let r = B; for (let i = 1; i < nm; i++) { if (M[i] > 1e8) continue; const m = this.memb[i], q = m.raiz, dr = Math.hypot(x - q[0], y - q[1], z - q[2]), kk = m.K * (1 - suave(m.alcance * 0.45, m.alcance, dr)), v = B > 1e8 ? M[i] : smin(B, M[i], kk); if (v < r) r = v; }
      if (neg) for (let i = 0; i < L.length; i++) { const f = L[i].F; if (f.neg) r = -smin(-r, this._df(f, x, y, z), f.k); }
      return r;
    }
    /** ponto da pele onde um raio vindo de fora encosta; null se passa ao largo */
    raio(o, d, max) { const l = Math.hypot(d[0], d[1], d[2]) || 1; let t = 0; d = [d[0] / l, d[1] / l, d[2] / l]; for (let i = 0; i < 90; i++) { const p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], f = this.campo(p[0], p[1], p[2], this.prim); if (f < 1e-4 * (max || l)) return p; t += f * 0.8; if (t > (max || l)) return null; } return null; }
    grad(x, y, z, L, e) { const f = (a, b, c) => this.campo(x + a * e, y + b * e, z + c * e, L), a = f(1, -1, -1), b = f(-1, -1, 1), c = f(-1, 1, -1), d = f(1, 1, 1); return [(a - b - c + d) / (4 * e), (-a - b + c + d) / (4 * e), (-a + b - c + d) / (4 * e)]; }

    /** extrai a pele. celula = tamanho da malha no corpo todo; o.ao = alcance da sombra das dobras (m) */
    esculpir(celula, o) {
      if (this.adiar378) { this.fila378 = [celula, o]; return this; }   /* [378ª] ver modeloAos */
      this._preparar(); this._np = this.prim.length; o = o || {}; const P = this.prim, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; P.forEach((p) => { if (p.neg) return; for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p.c[i] - p.r); mx[i] = Math.max(mx[i], p.c[i] + p.r); } });
      const Z = [{ min: mn, max: mx, c: celula, base: true }].concat(this.zonas); if (o.passos378) return this._passos378(Z, o); Z.forEach((z, i) => { const G = this._zona(z, Z, i, o); while (!G.next().done) { /* tudo de uma vez */ } }); return this;
    }
    *_passos378(Z, o) { for (let i = 0; i < Z.length; i++) yield* this._zona(Z[i], Z, i, o); }
    *_zona(zn, Z, zi, o) {
      const c = zn.c, P = this.prim, nb = 8, sb = 4, mg = c * 2, x0 = zn.min[0] - mg, y0 = zn.min[1] - mg, z0 = zn.min[2] - mg, N = [0, 1, 2].map((i) => Math.ceil((zn.max[i] - zn.min[i] + 2 * mg) / c / nb) * nb), nx = N[0] + 1, ny = N[1] + 1, nz = N[2] + 1, G = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), R = c * nb * 0.8661, R4 = c * sb * 0.8661, blocos = [], LB = new Map(), kmx = P.reduce((a, p) => Math.max(a, p.k), 0) + this.memb.reduce((a, m) => Math.max(a, m ? m.K : 0), 0);
      const chB = (bi, bj, bk) => bi / sb + 2000 * (bj / sb + 2000 * (bk / sb)), folga = (f) => 1 + Math.min(4, f.mu);   /* quanto a conta do volume pode variar dentro do bloco */
      const encher = (bi, bj, bk, n, f, L) => { const fi = bi + n + (bi + n === N[0] ? 1 : 0), fj = bj + n + (bj + n === N[1] ? 1 : 0), fk = bk + n + (bk + n === N[2] ? 1 : 0); for (let k = bk; k < fk; k++) for (let j = bj; j < fj; j++) { let q = id(bi, j, k); for (let i = bi; i < fi; i++, q++) G[q] = L ? this.campo(x0 + i * c, y0 + j * c, z0 + k * c, L) : f; } };
      for (let bk = 0; bk < N[2]; bk += nb) for (let bj = 0; bj < N[1]; bj += nb) for (let bi = 0; bi < N[0]; bi += nb) {
        const cx = x0 + (bi + nb / 2) * c, cy = y0 + (bj + nb / 2) * c, cz = z0 + (bk + nb / 2) * c, f = this.campo(cx, cy, cz, P);
        if (Math.abs(f) >= R * 1.25 + c * 2) { encher(bi, bj, bk, nb, f, null); continue; }
        const L = P.filter((p) => this._df(p.F, cx, cy, cz) < (p.neg ? R * 1.3 + p.k + c * 2 : Math.max(f, 0) + R * 2.3 + kmx * 0.6 + c * 2));
        for (let sk = bk; sk < bk + nb; sk += sb) for (let sj = bj; sj < bj + nb; sj += sb) for (let si = bi; si < bi + nb; si += sb) {
          const ux = x0 + (si + sb / 2) * c, uy = y0 + (sj + sb / 2) * c, uz = z0 + (sk + sb / 2) * c, g = this.campo(ux, uy, uz, L); if (Math.abs(g) >= R4 * 1.25 + c * 2) { encher(si, sj, sk, sb, g, null); continue; }
          const L4 = L.filter((p) => this._df(p.F, ux, uy, uz) < (p.neg ? R4 * 1.3 + p.k + c * 2 : Math.max(g, 0) + R4 * folga(p.F) + kmx * 0.6 + c * 2)); blocos.push([si, sj, sk]); LB.set(chB(si, sj, sk), L4); encher(si, sj, sk, sb, g, L4);
        }
        yield;
      }
      const V = new Int32Array(nx * ny * nz).fill(-1), S = this.S[0], eps = c * 0.12, todos = P.filter((p) => !p.neg), LV = new Map(), mistMx = todos.reduce((a, p) => Math.max(a, p.mist), 0) * 0.6;
      /* volumes que alcançam os vértices deste bloco (peso dos ossos, cor e sombra das dobras) */
      const alcancam = (bx, by, bz, ch) => { let L = LV.get(ch); if (L) return L; const ux = x0 + (bx + sb / 2) * c, uy = y0 + (by + sb / 2) * c, uz = z0 + (bz + sb / 2) * c; L = todos.filter((p) => this._df(p.F, ux, uy, uz) < Math.max(p.mist, mistMx, p.rm * this.suaveCor, (o.ao || 0) * 2.2) + kmx * 0.3 + (R4 + c) * folga(p.F)); if (!L.length) L = todos; LV.set(ch, L); return L; };
      const dentroFina = (x, y, z) => { for (let q = 1; q < Z.length; q++) { if (q === zi) continue; const w = Z[q]; if (w.c >= c) continue; const g = c * 0.8; if (x > w.min[0] + g && x < w.max[0] - g && y > w.min[1] + g && y < w.max[1] - g && z > w.min[2] + g && z < w.max[2] - g) return true; } if (!zn.base && (x < zn.min[0] || x > zn.max[0] || y < zn.min[1] || y > zn.max[1] || z < zn.min[2] || z > zn.max[2])) return true; return false; };
      const cant = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], vals = new Float64Array(8);
      const vert = (i, j, k) => {   /* cria o vértice da célula na primeira vez que uma face precisa dele */
        const q = id(i, j, k); if (V[q] >= 0) return V[q]; let sx = 0, sy = 0, sz = 0, n = 0; for (let a = 0; a < 8; a++) vals[a] = G[id(i + cant[a][0], j + cant[a][1], k + cant[a][2])];
        for (let a = 0; a < 12; a++) { const u = ar[a][0], w = ar[a][1], fu = vals[u], fw = vals[w]; if ((fu < 0) === (fw < 0)) continue; const t = fu / (fu - fw), A = cant[u], B = cant[w]; sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; n++; }
        let x = x0 + (i + sx / n) * c, y = y0 + (j + sy / n) * c, z = z0 + (k + sz / n) * c; const bx = Math.min(N[0] - sb, Math.floor(i / sb) * sb), by = Math.min(N[1] - sb, Math.floor(j / sb) * sb), bz = Math.min(N[2] - sb, Math.floor(k / sb) * sb), ch = chB(bx, by, bz), L = LB.get(ch) || P, ox = x, oy = y, oz = z;
        for (let r = 0; r < 2; r++) { const f = this.campo(x, y, z, L); if (r && Math.abs(f) < c * 0.004) break; const g = this.grad(x, y, z, L, eps), l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2]; if (l < 1e-6) break; const s = cl(f / l, -c * 0.5, c * 0.5); x -= g[0] * s; y -= g[1] * s; z -= g[2] * s; }
        if (Math.hypot(x - ox, y - oy, z - oz) > c) { x = ox; y = oy; z = oz; }
        const g = this.grad(x, y, z, L, eps), l = Math.hypot(g[0], g[1], g[2]) || 1; V[q] = this._vertice(S, x, y, z, g[0] / l, g[1] / l, g[2] / l, alcancam(bx, by, bz, ch), o); return V[q];
      };
      const face = (a, b, d, e, inv) => { const pt = S.p, ds = (u, w) => (pt[u * 3] - pt[w * 3]) ** 2 + (pt[u * 3 + 1] - pt[w * 3 + 1]) ** 2 + (pt[u * 3 + 2] - pt[w * 3 + 2]) ** 2, q = inv ? [a, e, d, b] : [a, b, d, e]; ds(q[0], q[2]) <= ds(q[1], q[3]) ? S.ix.push(q[0], q[1], q[2], q[0], q[2], q[3]) : S.ix.push(q[0], q[1], q[3], q[1], q[2], q[3]); };
      let nb378 = 0; for (const [bi, bj, bk] of blocos) { for (let k = Math.max(1, bk); k < bk + sb; k++) for (let j = Math.max(1, bj); j < bj + sb; j++) for (let i = Math.max(1, bi); i < bi + sb; i++) {
        const v = G[id(i, j, k)], x = x0 + i * c, y = y0 + j * c, z = z0 + k * c, h = c * 0.5, d = v < 0;
        if ((G[id(i + 1, j, k)] < 0) !== d && !dentroFina(x + h, y, z)) face(vert(i, j - 1, k - 1), vert(i, j, k - 1), vert(i, j, k), vert(i, j - 1, k), !d);
        if ((G[id(i, j + 1, k)] < 0) !== d && !dentroFina(x, y + h, z)) face(vert(i - 1, j, k - 1), vert(i - 1, j, k), vert(i, j, k), vert(i, j, k - 1), !d);
        if ((G[id(i, j, k + 1)] < 0) !== d && !dentroFina(x, y, z + h)) face(vert(i - 1, j - 1, k), vert(i, j - 1, k), vert(i, j, k), vert(i - 1, j, k), !d);
      } if ((++nb378 & 3) === 0) yield; }
    }
    _vertice(S, x, y, z, nx, ny, nz, todos, o) {
      if (this.relevo) {   /* relevo fino (lã, pelo, casca): desloca o vértice ao longo da normal e inclina a normal junto */
        const R = this.relevo, e = o.passo || 1e-3, d = R(x, y, z, nx, ny, nz); if (d) { const gx = (R(x + e, y, z, nx, ny, nz) - d) / e, gy = (R(x, y + e, z, nx, ny, nz) - d) / e, gz = (R(x, y, z + e, nx, ny, nz) - d) / e, gn = gx * nx + gy * ny + gz * nz; x += nx * d; y += ny * d; z += nz * d; nx -= gx - nx * gn; ny -= gy - ny * gn; nz -= gz - nz * gn; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; } }
      let dm = 1e9, pm = null; const D = this._D || (this._D = []); D.length = todos.length; for (let i = 0; i < todos.length; i++) { const d = D[i] = this._df(todos[i].F, x, y, z); if (d < dm) { dm = d; pm = todos[i]; } }
      const mb = pm ? pm.m : 0, W = this._W || (this._W = new Float64Array(256)); W.fill(0); let cr = 0, cg = 0, cb = 0, cw = 0;
      for (let i = 0; i < todos.length; i++) {
        const p = todos[i]; if (p.m !== mb && p.m && mb) continue; let perto = 1; if (p.m !== mb) { const m = this.memb[p.m || mb]; perto = 1 - suave(m.alcance * 0.5, m.alcance * 1.1, Math.hypot(x - m.raiz[0], y - m.raiz[1], z - m.raiz[2])); if (perto <= 0) continue; }
        const e = D[i] - dm, w0 = 1 - e / Math.max(p.mist, pm.mist * 0.6); if (w0 > 0) { const w = w0 * w0 * perto; if (p.pesos) p.pesos.forEach((q) => { W[this.por[q[0]]] += w * q[1]; }); else W[this.por[p.osso]] += w; }
        if (p.cor) { const s = p.rm * this.suaveCor + 1e-4, q = 1 - e / s; if (q > 0) { const w = q * q * q * perto; cr += p.cor[0] * w; cg += p.cor[1] * w; cb += p.cor[2] * w; cw += w; } }
      }
      let c = cw ? [cr / cw, cg / cw, cb / cw] : pm && pm.cor ? pm.cor.slice() : [0.8, 0.8, 0.8]; const info = { osso: pm ? pm.osso : '', x, y, z, nx, ny, nz }; if (this.tinta) { const q = this.tinta(info, c); if (q != null) c = typeof q === 'number' ? rgb(q) : q; }
      let ao = 1; if (o.ao) { const h1 = o.ao * 0.35, h2 = o.ao, A = this._A || (this._A = []); A.length = 0; for (let i = 0; i < todos.length; i++) if (D[i] < h2 * 2.2) A.push(todos[i]); ao = 1 - 0.55 * cl(1 - this.campo(x + nx * h1, y + ny * h1, z + nz * h1, A) / h1, 0, 1) - 0.4 * cl(1 - this.campo(x + nx * h2, y + ny * h2, z + nz * h2, A) / h2, 0, 1); ao = Math.max(0.3, ao); }
      S.p.push(x, y, z); S.n.push(nx, ny, nz); S.c.push(lin(c[0]) * ao, lin(c[1]) * ao, lin(c[2]) * ao); const uv = this.uv ? this.uv(info) : [0, 0]; S.u.push(uv[0], uv[1]);
      let L = []; for (let i = 0; i < this.juntas.length; i++) if (W[i] > 0) L.push([i, W[i]]); L.sort((a, b) => b[1] - a[1]); L = L.slice(0, 4); const s = L.reduce((a, q) => a + q[1], 0) || 1; for (let i = 0; i < 4; i++) { S.si.push(L[i] ? L[i][0] : 0); S.sw.push(L[i] ? L[i][1] / s : i ? 0 : 1); }
      return S.p.length / 3 - 1;
    }

    /* ─────────── peças à mão (roupa, olho, mecha, casco): entram na mesma pele; k = 0 fosca, 1 brilhante ─────────── */
    v(x, y, z, pesos, cor, uv) { const S = this.S[this.k], c = typeof cor === 'number' ? rgb(cor) : cor; S.p.push(x, y, z); S.n.push(0, 0, 0); S.c.push(lin(c[0]), lin(c[1]), lin(c[2])); { const u0 = uv || this.uv0 || [0, 0]; S.u.push(u0[0], u0[1]); } if (typeof pesos === 'string') pesos = [[pesos, 1]]; const s = pesos.reduce((a, q) => a + q[1], 0) || 1; for (let i = 0; i < 4; i++) { const q = pesos[i]; S.si.push(q ? this.por[q[0]] : 0); S.sw.push(q ? q[1] / s : 0); } return S.p.length / 3 - 1; }
    /** peça à mão: f() cria vértices e faces; as normais saem das faces dela */
    peca(f) { const S = this.S[this.k], v0 = S.p.length / 3, i0 = S.ix.length; f(S.ix); const n = S.n, p = S.p, ix = S.ix; for (let i = i0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2], X = uy * wz - uz * wy, Y = uz * wx - ux * wz, Q = ux * wy - uy * wx; [a, b, c].forEach((q) => { n[q] += X; n[q + 1] += Y; n[q + 2] += Q; }); } for (let i = v0 * 3; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } }
    ponte(a, b, inv) { const I = this.S[this.k].ix, n = a.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; inv ? I.push(a[i], b[j], a[j], a[i], b[i], b[j]) : I.push(a[i], a[j], b[j], a[i], b[j], b[i]); } }
    /** tubo por pontos [x, y, z, r1, r2, pesos]; r1 na direção "cima" (o.cima), r2 na outra; afina até fechar se r = 0 */
    tubo(A, cor, n, o) {
      o = o || {}; n = n || 6; const T = this.T, up = new T.Vector3(...(o.cima || [0, 1, 0])), D = new T.Vector3(), U = new T.Vector3(), W = new T.Vector3(), V = new T.Vector3(); this.peca((I) => { const R = A.map((a, i) => { const p = A[Math.max(0, i - 1)], q = A[Math.min(A.length - 1, i + 1)]; D.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); if (!i) { U.copy(up).addScaledVector(D, -up.dot(D)); if (U.lengthSq() < 1e-5) U.set(1, 0, 0).addScaledVector(D, -D.x); } else U.addScaledVector(D, -U.dot(D)); U.normalize(); W.crossVectors(D, U); const r = []; for (let j = 0; j < n; j++) { const t = j / n * TAU + (o.fase || 0), c = Math.cos(t), s = Math.sin(t); V.set(a[0], a[1], a[2]).addScaledVector(U, c * a[3]).addScaledVector(W, s * (a[4] == null ? a[3] : a[4])); r.push(this.v(V.x, V.y, V.z, a[5], typeof cor === 'function' ? cor(i / (A.length - 1), c, s, V) : cor)); } return r; });
        for (let i = 1; i < R.length; i++) this.ponte(R[i - 1], R[i]); const tp = (r, a, fim) => { const m = this.v(a[0], a[1], a[2], a[5], typeof cor === 'function' ? cor(fim ? 1 : 0, 0, 0, V.set(a[0], a[1], a[2])) : cor); for (let j = 0; j < n; j++) { const q = (j + 1) % n; fim ? I.push(r[j], r[q], m) : I.push(r[q], r[j], m); } }; if (!o.semInicio) tp(R[0], A[0], false); if (!o.semFim) tp(R[R.length - 1], A[A.length - 1], true); });
    }
    /** tubo fechado em laço (cordão, gola, tira de couro): pts = [[x, y, z, raio, pesos]…] */
    laco(pts, cor, n, o) { o = o || {}; n = n || 6; const T = this.T, m = pts.length, D = new T.Vector3(), U = new T.Vector3(), W = new T.Vector3(), c0 = [0, 0, 0]; pts.forEach((p) => { c0[0] += p[0] / m; c0[1] += p[1] / m; c0[2] += p[2] / m; }); this.peca(() => { const R = pts.map((p, i) => { const a = pts[(i + m - 1) % m], b = pts[(i + 1) % m]; D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); U.set(p[0] - c0[0], p[1] - c0[1], p[2] - c0[2]); U.addScaledVector(D, -U.dot(D)).normalize(); W.crossVectors(D, U); const r = []; for (let j = 0; j < n; j++) { const t = j / n * TAU, c = Math.cos(t) * p[3], q = Math.sin(t) * p[3] * (o.alto || 1); r.push(this.v(p[0] + U.x * c + W.x * q, p[1] + U.y * c + W.y * q, p[2] + U.z * c + W.z * q, p[4], typeof cor === 'function' ? cor(i / m, t) : cor)); } return r; }); for (let i = 0; i < m; i++) this.ponte(R[i], R[(i + 1) % m]); }); }
    /** elipsoide à mão; o.de/o.ate = parte da esfera (0 a 1, do polo para baixo); eixo do polo em o.eixo; dentro = também por dentro */
    bola(c, r, pesos, cor, o) {
      o = o || {}; const T = this.T, n = o.n || 12, m = o.m || 8, de = (o.de || 0) * PI, ate = (o.ate == null ? 1 : o.ate) * PI, q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...(o.eixo || [0, 1, 0])).normalize()), V = new T.Vector3(); (o.dentro ? [0, 1] : [0]).forEach((inv) => this.peca((I) => { const R = []; for (let j = 0; j <= m; j++) { const t = de + (ate - de) * j / m, L = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; V.set(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)); const e = o.eixo ? V.clone().applyQuaternion(q) : V, f = 1 - inv * (o.esp || 0.06); L.push(this.v(c[0] + e.x * r[0] * f, c[1] + e.y * r[1] * f, c[2] + e.z * r[2] * f, typeof pesos === 'function' ? pesos(e) : pesos, typeof cor === 'function' ? cor(e, t) : cor)); } R.push(L); } for (let j = 1; j < R.length; j++) this.ponte(R[j - 1], R[j], !!inv); void I; }));
    }
    /** tecido com espessura: anéis (cada um = lista de pontos [x, y, z, pesos]) com o lado de dentro e a barra fechada */
    tecido(aneis, esp, cor, o) {
      o = o || {}; const n = aneis[0].length, cd = o.corDentro || cor; this.peca(() => { const F = aneis.map((A, j) => A.map((p, i) => this.v(p[0], p[1], p[2], p[3], typeof cor === 'function' ? cor(i / n, j / (aneis.length - 1), p) : cor))), N = aneis.map((A, j) => A.map((p, i) => { const a = A[(i + 1) % n], b = A[(i + n - 1) % n], u = aneis[Math.max(0, j - 1)][i], d = aneis[Math.min(aneis.length - 1, j + 1)][i], ax = a[0] - b[0], ay = a[1] - b[1], az = a[2] - b[2], bx = d[0] - u[0], by = d[1] - u[1], bz = d[2] - u[2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; })), sg = o.sinal || 1, D = aneis.map((A, j) => A.map((p, i) => this.v(p[0] - N[j][i][0] * esp * sg, p[1] - N[j][i][1] * esp * sg, p[2] - N[j][i][2] * esp * sg, p[3], typeof cd === 'function' ? cd(i / n, j / (aneis.length - 1), p) : cd))); for (let j = 1; j < F.length; j++) { this.ponte(F[j - 1], F[j], sg < 0); this.ponte(D[j - 1], D[j], sg > 0); } const u = F.length - 1; this.ponte(F[u], D[u], sg < 0); if (!o.semTopo) this.ponte(F[0], D[0], sg > 0); });
    }

    /** geometrias prontas (uma por acabamento), na escala pedida */
    geometrias(esc) { esc = esc || 1; const T = this.T; return this.S.map((S) => { if (!S.ix.length) return null; const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(esc === 1 ? S.p : S.p.map((v) => v * esc), 3)); G.setAttribute('normal', new T.Float32BufferAttribute(S.n, 3)); G.setAttribute('color', new T.Float32BufferAttribute(S.c, 3)); if (this.uv) G.setAttribute('uv', new T.Float32BufferAttribute(S.u, 2)); G.setAttribute('skinIndex', new T.Uint16BufferAttribute(S.si, 4)); G.setAttribute('skinWeight', new T.Float32BufferAttribute(S.sw, 4)); G.setIndex(S.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(S.ix, 1) : new T.Uint16BufferAttribute(S.ix, 1)); G.computeBoundingSphere(); return G; }); }
  }

  /** guarda = { juntas, por, geos, esc } → grupo com ossos e peles próprios, geometria compartilhada. mats = [fosco, brilhante] */
  function boneco(T, gd, mats) {
    const g = new T.Group(), B = gd.juntas.map((j) => { const b = new T.Bone(); b.name = j.nome; return b; }), o = {}, e = gd.esc; gd.juntas.forEach((j, i) => { const p = j.pai >= 0 ? gd.juntas[j.pai] : { x: 0, y: 0, z: 0 }; B[i].position.set((j.x - p.x) * e, (j.y - p.y) * e, (j.z - p.z) * e); B[i].userData.p0 = B[i].position.clone(); (j.pai >= 0 ? B[j.pai] : g).add(B[i]); o[j.nome] = B[i]; });
    g.updateMatrixWorld(true); const sk = new T.Skeleton(B), M = []; gd.geos.forEach((G, k) => { if (!G) return; const m = new T.SkinnedMesh(G, mats[k]); m.frustumCulled = false; m.castShadow = k === 0; m.receiveShadow = k === 0; m.userData.semAssar = true; m.userData.semLod372 = true; m.bind(sk, new T.Matrix4()); m.boundingSphere = G.boundingSphere.clone();   /* sem isto o three.js passa por todos os pontos, osso por osso, no 1º quadro */ g.add(m); M.push(m); });
    return { g, o, juntas: gd.juntas, por: gd.por, esc: e, malhas: M };
  }
  /** a malha de longe pode ter menos ossos (penas agrupadas): cada osso dela é ligado ao osso de mesmo nome do modelo de perto; nos numerados, ao de posição equivalente */
  function casar(perto, longe) {
    if (longe.casado) return longe.geos; const idx = new Map(perto.juntas.map((j, i) => [j.nome, i])), conta = (L, a, z) => { let n = 0; while (L.some((j) => j.nome === a + n + z)) n++; return n; };
    const M = longe.juntas.map((j) => { const i = idx.get(j.nome), m = /^([a-z]+)(\d+)([ED]?)$/.exec(j.nome); if (m) { const nP = conta(perto.juntas, m[1], m[3]), nL = conta(longe.juntas, m[1], m[3]); if (nP && nP !== nL) return idx.get(m[1] + Math.round(+m[2] * (nP - 1) / Math.max(1, nL - 1)) + m[3]); } if (i != null) return i; let p = j; while (p && p.pai >= 0) { p = longe.juntas[p.pai]; if (idx.has(p.nome)) return idx.get(p.nome); } return 0; });
    if (M.some((v, i) => v !== i)) longe.geos.forEach((g) => { if (!g) return; const A = g.attributes.skinIndex, a = A.array; for (let i = 0; i < a.length; i++) a[i] = M[a[i]] || 0; A.needsUpdate = true; }); longe.casado = true; return longe.geos;
  }
  /** monta uma vez por chave; fazer(corpo) descreve o corpo e devolve a escala */
  function modelo(T, chave, fazer) { let gd = GUARDA.get(chave); if (!gd) { const c = new Corpo(T), t0 = performance.now(), e = fazer(c) || 1; gd = { juntas: c.juntas.map((j) => Object.assign({}, j)), por: c.por, geos: c.geometrias(e), esc: e, ms: performance.now() - t0, tri: c.S.reduce((a, s) => a + s.ix.length / 3, 0), extra: c.extra || {} }; gd.geos.forEach((G) => { if (G) G.userData.escultor377 = chave; }); GUARDA.set(chave, gd); if (GUARDA.size > 150) { const k = GUARDA.keys().next().value; GUARDA.delete(k); } } return gd; }

  /** [378ª] o mesmo que modelo(), mas em fatias de poucos milissegundos (esculpir uma pessoa de uma vez parava a tela por mais de meio segundo na 1ª vez).
      Devolve a guarda quando estiver pronta e null enquanto trabalha; quem pede continua com a malha de longe até lá. */
  const OBRAS = new Map(); let relogio378 = 0, ult378 = 0;
  function modeloAos(T, chave, fazer) {
    const g = GUARDA.get(chave); if (g) return g; if (!OBRAS.has(chave)) { const c = new Corpo(T); c.adiar378 = true; OBRAS.set(chave, { c, fazer, T, ms: 0, G: null, e: 1 }); } if (!relogio378) relogio378 = setTimeout(fatia378, 20); return null;
  }
  function fatia378() {
    relogio378 = 0; const it = OBRAS.entries().next().value; if (!it) return; const [chave, w] = it, t0 = performance.now(), c = w.c, fat = cl((t0 - ult378) * 0.12, 7, 18); ult378 = t0;   /* 12 % do tempo entre quadros */
    try {
      if (!w.G) { w.e = w.fazer(c) || 1; c.adiar378 = false; const f = c.fila378; w.G = f ? c.esculpir(f[0], Object.assign({ passos378: true }, f[1])) : (function* () { /* só peças à mão */ })(); }
      let fim = false; while (!fim && performance.now() - t0 < fat) fim = w.G.next().done; w.ms += performance.now() - t0;
      if (fim) { OBRAS.delete(chave); if (!GUARDA.has(chave)) { const gd = { juntas: c.juntas.map((j) => Object.assign({}, j)), por: c.por, geos: c.geometrias(w.e), esc: w.e, ms: w.ms, tri: c.S.reduce((a, s) => a + s.ix.length / 3, 0), extra: c.extra || {}, aos: true }; gd.geos.forEach((G) => { if (G) G.userData.escultor377 = chave; }); GUARDA.set(chave, gd); } }
    } catch (e) { OBRAS.delete(chave); console.warn('[Escultor377] em fatias', chave, e); }
    if (OBRAS.size) relogio378 = setTimeout(fatia378, 24);
  }

  /* ─────────── pose de gente: rotações anatômicas (braço caído = 0) + membros que alcançam um ponto (dois ossos) ─────────── */
  class Pose {
    /** bn = boneco; repouso = { osso: [rx, ry, rz] } gira a malha de repouso (braço aberto) para a posição neutra */
    constructor(T, bn, repouso) { this.T = T; this.bn = bn; const J = bn.juntas; this.n = J.length; this.O = J.map((j) => new T.Quaternion().setFromEuler(new T.Euler(...((repouso || {})[j.nome] || [0, 0, 0]), 'YXZ'))); this.Oi = this.O.map((q) => q.clone().invert()); this.at = new Float32Array(this.n * 3); this.al = new Float32Array(this.n * 3); this.W = J.map(() => new T.Quaternion()); this.P = J.map(() => new T.Vector3()); this.raiz = [0, 0, 0]; this.off = J.map((j, i) => { const p = j.pai >= 0 ? J[j.pai] : { x: 0, y: 0, z: 0 }; return new T.Vector3((j.x - p.x) * bn.esc, (j.y - p.y) * bn.esc, (j.z - p.z) * bn.esc); }); this.ik = {}; this.abs = {}; this.q = new T.Quaternion(); this.q2 = new T.Quaternion(); this.e = new T.Euler(); this.V = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new T.Vector3()); this.m = new T.Matrix4(); }
    alvo(pose) { this.al.fill(0); for (const k in pose) { const i = this.bn.por[k]; if (i == null) continue; const v = pose[k]; this.al[i * 3] = v[0] || 0; this.al[i * 3 + 1] = v[1] || 0; this.al[i * 3 + 2] = v[2] || 0; } }
    /** aproxima a pose do alvo (k = rapidez em 1/s) */
    seguir(dt, k) { const f = 1 - Math.exp(-k * dt); for (let i = 0; i < this.at.length; i++) this.at[i] += (this.al[i] - this.at[i]) * f; }
    /** rotação do osso a partir da direção d (do osso) e do eixo da dobradiça h, no espaço do corpo */
    _base(d, h, q) { const V = this.V, y = V[5].copy(d).negate(), x = V[6].copy(h).addScaledVector(y, -h.dot(y)).normalize(), z = V[7].crossVectors(x, y); this.m.makeBasis(x, y, z); return q.setFromRotationMatrix(this.m); }
    /** ik[osso de cima] = { b: osso do meio, c: ponta, alvo: Vector3, polo: Vector3, s: 1 joelho | −1 cotovelo, peso: 0..1 } */
    resolver() {
      const J = this.bn.juntas, B = this.bn.o, W = this.W, P = this.P, V = this.V; for (let i = 0; i < this.n; i++) {
        const pi = J[i].pai, b = B[J[i].nome], K = this.ik[J[i].nome]; this.e.set(this.at[i * 3], this.at[i * 3 + 1], this.at[i * 3 + 2], 'YXZ'); if (pi >= 0) { P[i].copy(this.off[i]).applyQuaternion(W[pi]).add(P[pi]); if (b._desl) P[i].add(V[0].copy(b._desl).applyQuaternion(W[pi])); W[i].copy(W[pi]).multiply(this.Oi[pi]).multiply(this.q.setFromEuler(this.e)).multiply(this.O[i]); } else { P[i].set(this.raiz[0], this.raiz[1], this.raiz[2]).add(this.off[i]); W[i].setFromEuler(this.e).multiply(this.O[i]); }
        const f = this._fim && this._fim[i]; if (f) { W[i].copy(f); this._fim[i] = null; }
        const ab = this.abs && this.abs[J[i].nome]; if (ab && ab.peso > 0) { const alvoQ = this.q2.copy(ab.q).multiply(this.O[i]); ab.peso >= 0.999 ? W[i].copy(alvoQ) : W[i].slerp(alvoQ, ab.peso); }   /* direção fixa no espaço do corpo (sola no chão, mão na corda) */
        if (K && K.peso > 0.001) {
          const ib = this.bn.por[K.b], ic = this.bn.por[K.c], L1 = this.off[ib].length(), L2 = this.off[ic].length(); let A = V[0].copy(K.alvo);
          if (K.peso < 0.999) { const wb = this.q2.copy(W[i]), pb = V[1].copy(this.off[ib]).applyQuaternion(wb).add(P[i]); this.e.set(this.at[ib * 3], this.at[ib * 3 + 1], this.at[ib * 3 + 2], 'YXZ'); wb.multiply(this.Oi[i]).multiply(this.q.setFromEuler(this.e)).multiply(this.O[ib]); A.lerp(V[2].copy(this.off[ic]).applyQuaternion(wb).add(pb), 1 - K.peso); }
          const D = V[1].copy(A).sub(P[i]), dl = D.length(), l = cl(dl, Math.abs(L1 - L2) + 0.002, (L1 + L2) * 0.9995); D.multiplyScalar(1 / (dl || 1)); const po = V[2].copy(K.polo).addScaledVector(D, -K.polo.dot(D)).normalize(), ca = cl((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1), sa = Math.sqrt(1 - ca * ca), u = V[3].copy(D).multiplyScalar(ca).addScaledVector(po, sa), cot = V[4].copy(u).multiplyScalar(L1), w = this._w || (this._w = new this.T.Vector3()); w.copy(D).multiplyScalar(l).sub(cot).normalize(); const h = (this._h || (this._h = new this.T.Vector3())).crossVectors(D, po).multiplyScalar(-(K.s || 1)).normalize();
          this._base(u, h, W[i]).multiply(this.O[i]); (this._fim || (this._fim = []))[ib] = this._base(w, h, new this.T.Quaternion()).multiply(this.O[ib]).clone();
        }
        if (pi >= 0) { b.quaternion.copy(this.q.copy(W[pi]).invert()).multiply(W[i]); b.position.copy(this.off[i]); if (b._desl) b.position.add(b._desl); } else { b.quaternion.copy(W[i]); b.position.copy(P[i]); }
      }
    }
    pos(nome) { return this.P[this.bn.por[nome]]; }
    ponto(nome, x, y, z, d) { const i = this.bn.por[nome]; return (d || new this.T.Vector3()).set(x, y, z).applyQuaternion(W0(this, i)).add(this.P[i]); }
  }
  const W0 = (p, i) => p.q.copy(p.W[i]).multiply(p.Oi[i]);
  window.Escultor377 = { Pose, novo: (T) => new Corpo(T), modelo, modeloAos, boneco, casar, GUARDA, rgb, suave, mix, cl, lin };
})();
