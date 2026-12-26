/* js/objetos/cortinas-377.js — [377ª, lote 4] CORTINA BLACKOUT E PERSIANA VERTICAL QUE SE MOVEM DE VERDADE (window.Cortinas377; usado por
 *   od-mobiliario-real3.js).
 *
 * Pedidos (verbatim):
 *   "Sobre o objeto 'Cortina blackout creme com pregas, em trilho de teto', mesmo ela sendo mais pesada, ao fazer o movimento (para fechar ou para
 *   abrir), a cortina deve dar uma balançada."
 *   "Sobre o objeto 'Persiana vertical de tecido (lâminas de 9 cm que giram)', na janela de propriedades, deve ser possível controlar o nível de
 *   abertura. O botão de interação ('E') abre total e fecha total."
 *   "Acho que há algum problema na otimização das cortinas [...] Pois a cortina 'Cortina de voil branco — 2,8 × 2,6 m' tem muito mais faces e é fluida a
 *   movimentação. Verifique o que está acontecendo, aplique a otimização e informe-me o que houve."
 *
 * O QUE HAVIA (medido): o movimento era feito por um relógio de 90 ms durante 0,6 s, ou seja, no máximo 6 ou 7 posições (2 no teste, porque o
 *   agendador do app atrasa relógios quando o quadro está pesado), e em cada posição o objeto INTEIRO era apagado e montado de novo: geometria, material,
 *   programa da placa de vídeo, 12 a 30 envios de memória, lista da mira. O número de faces não era o problema. O voil é fluido porque nunca é
 *   remontado: só os vértices mudam de lugar, a cada quadro.
 *
 * AGORA: montadas uma vez; o movimento só reescreve a posição dos vértices, a cada quadro desenhado.
 *   • Trilho: corrente de carrinhos com espaçamento mínimo (pregas juntas) e máximo (tecido esticado). A ponta puxa; os outros são empurrados ou
 *     arrastados quando encostam, como num trilho.
 *   • Pregas: comprimento de tecido constante; quanto mais juntas, mais fundas.
 *   • Balanço: cada prega é um pano pesado pendurado, com os dois primeiros modos de uma corrente suspensa (J0(μ√(1−t)), ω = μ/2·√(g/L), fatores 1,60 e
 *     −1,07) excitados pela mudança de velocidade do carrinho, com amortecimento e atrito com as vizinhas.
 *   • Persiana: abertura (recolhe) e giro separados. Abrir: as lâminas ficam de lado e recolhem; fechar: correm e depois giram.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MU = [2.4048, 5.5201], GAM = [1.602, -1.065], cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (v != null && isFinite(+v) ? +v : d);
  const J0 = (x) => { let s = 1, t = 1; for (let k = 1; k < 18; k++) { t *= -(x * x / 4) / (k * k); s += t; } return s; };
  const PASSO = 0.12, SEG = 8, NY = 10, LAM = 0.089, PL = 0.08, PMIN = 0.013, TORTO = 0.13, TR = 6;   /* lâminas "fechadas" ficam 7° tortas: as bordas passam uma na frente da outra sem encostar */
  const ehPers = (o) => !!(o && o.tipo === 'cortina' && window.ObjDet && ObjDet.modeloDe(o) === 'persiana_vertical');
  /** estado gravado → { ab (0–1 recolhida), giro (0–180°) }. Persiana salva antes da v1313: a "abertura" era só o giro. */
  function estado(o) {
    if (!ehPers(o)) return { ab: cl(num(o && o.cortinaAbertura, 0), 0, 100) / 100, giro: 0 };
    if (o.persGiro377 == null) return { ab: 0, giro: cl(num(o.cortinaAbertura, 60), 0, 100) * 0.81 }; return { ab: cl(num(o.cortinaAbertura, 0), 0, 100) / 100, giro: cl(num(o.persGiro377, 0), 0, 180) };
  }
  const folhasDe = (o, W) => { const l = (o && o.cortinaLado) || 'direita'; return l === 'centro' ? [{ x0: -W / 2, dir: 1, L: W / 2 }, { x0: W / 2, dir: -1, L: W / 2 }] : l === 'esquerda' ? [{ x0: -W / 2, dir: 1, L: W }] : [{ x0: W / 2, dir: -1, L: W }]; };

  /* ───────────── corrente de carrinhos: x[i] = distância até a borda presa ───────────── */
  function folhaNova(f, tipo, H, ab) {
    const pers = tipo === 'pers', n = Math.max(2, Math.round(f.L / (pers ? PL : PASSO))), p0 = f.L / n, pm = pers ? PMIN : p0 * 0.18, C = { tipo, dir: f.dir, x0: f.x0, L: f.L, H, n, p0, pm, x: new Float32Array(n + 1), xa: new Float32Array(n + 1), q: [new Float32Array(n + 1), new Float32Array(n + 1)], v: [new Float32Array(n + 1), new Float32Array(n + 1)], vel: new Float32Array(n + 1), S: Math.hypot(p0, 4.39 * 0.035) };
    por(C, ab); return C;
  }
  const curso = (C, ab) => C.n * C.p0 - (C.n * (C.p0 - C.pm)) * ab;   /* posição da ponta */
  function por(C, ab) { const X = curso(C, ab); for (let i = 0; i <= C.n; i++) C.x[i] = C.xa[i] = X * i / C.n; C.q.forEach((q) => q.fill(0)); C.v.forEach((q) => q.fill(0)); C.vel.fill(0); }
  /** avança: a ponta vai a X; os carrinhos obedecem ao espaçamento; o pano recebe o tranco de cada mudança de velocidade */
  function avancar(C, X, dt, solto) {
    const n = C.n, x = C.x; x[n] = X;
    for (let i = n - 1; i > 0; i--) { const u = X * i / n; if (solto) x[i] += (u - x[i]) * Math.min(1, dt * 0.9); x[i] = cl(x[i], x[i + 1] - C.p0, x[i + 1] - C.pm); } for (let i = 1; i < n; i++) if (x[i] < x[i - 1] + C.pm) x[i] = x[i - 1] + C.pm;
    const lg = C.tipo === 'pers' ? 1.2 : 1, zt = C.tipo === 'pers' ? 0.1 : 0.13, G = C.tipo === 'pers' ? 0.4 : 0.55; let mov = 0;
    for (let i = 0; i <= n; i++) { const v = (x[i] - C.xa[i]) / dt, dv = cl(v - C.vel[i], -0.9, 0.9); C.xa[i] = x[i]; C.vel[i] = v; for (let k = 0; k < 2; k++) C.v[k][i] -= GAM[k] * G * dv; }
    const passos = Math.max(1, Math.ceil(dt / 0.012)), h = dt / passos;
    for (let k = 0; k < 2; k++) { const w = MU[k] / 2 * Math.sqrt(9.81 / C.H) * lg, w2 = w * w, c = 2 * zt * w * (k ? 1.8 : 1), kv = C.tipo === 'pers' ? 4 : 26, q = C.q[k], v = C.v[k];
      for (let s = 0; s < passos; s++) { for (let i = 0; i <= n; i++) { const a = i ? q[i - 1] : q[i], b = i < n ? q[i + 1] : q[i]; v[i] += (-w2 * q[i] - c * v[i] + kv * (a + b - 2 * q[i])) * h; } for (let i = 0; i <= n; i++) q[i] += v[i] * h; }
      for (let i = 0; i <= n; i++) mov = Math.max(mov, Math.abs(q[i]), Math.abs(v[i]) * 0.25); }
    return mov;
  }
  const FI = {}; function modos(ny) { if (FI[ny]) return FI[ny]; const L = MU.map((m) => { const a = new Float32Array(ny + 1); for (let j = 0; j <= ny; j++) a[j] = J0(m * Math.sqrt(1 - j / ny)); return a; }); return (FI[ny] = L); }   /* j = 0 no trilho */

  /** posição de cada prega em cada altura (0 = trilho … ny): carrinho + balanço, sem deixar uma prega atravessar a vizinha nem esticar além do tecido */
  function niveis(C, ny) {
    const n = C.n, m = n + 1, F = modos(ny), R = C.R && C.R.length === m * (ny + 1) ? C.R : (C.R = new Float32Array(m * (ny + 1))), mi = C.pm * 0.8, ma = Math.max(C.p0, C.S * 0.95), a = new Float32Array(m), b = new Float32Array(m);
    for (let j = 0; j <= ny; j++) { const f0 = F[0][j], f1 = F[1][j]; for (let i = 0; i < m; i++) a[i] = b[i] = C.x[i] + C.q[0][i] * f0 + C.q[1][i] * f1; for (let i = 1; i < m; i++) a[i] = cl(a[i], a[i - 1] + mi, a[i - 1] + ma); for (let i = n - 1; i >= 0; i--) b[i] = cl(b[i], b[i + 1] - ma, b[i + 1] - mi); for (let i = 0; i < m; i++) R[j * m + i] = (a[i] + b[i]) / 2; }
    return R;
  }

  /* ───────────── pano com pregas ───────────── */
  function geoPano(T, C) {
    const nx = C.n * SEG, nv = (nx + 1) * (NY + 1), g = new T.BufferGeometry(), uv = new Float32Array(nv * 2), idx = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= NY; j++) { const k = i * (NY + 1) + j; uv[k * 2] = i / SEG * C.S * 5; uv[k * 2 + 1] = (1 - j / NY) * C.H * 5; if (i < nx && j < NY) { const a = k, b = k + 1, c = k + NY + 1, d = c + 1; if (C.dir > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); bolha(T, g, C); desenhaPano(g, C); return g;
  }
  function bolha(T, g, C) { g.boundingSphere = new T.Sphere(new T.Vector3(C.x0 + C.dir * C.L / 2, C.H / 2, 0), Math.hypot(C.L / 2 + 0.35, C.H / 2, 0.15)); }
  function desenhaPano(g, C) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, R = niveis(C, NY), m1 = C.n + 1, nx = C.n * SEG, ph = 2 * Math.PI;
    const amp = (i) => { const p = i < C.n ? C.x[i + 1] - C.x[i] : C.x[i] - C.x[i - 1]; return Math.sqrt(Math.max(0, C.S * C.S - p * p)) / 4.39; }, A = new Float32Array(C.n + 1); for (let i = 0; i <= C.n; i++) A[i] = i ? (amp(i - 1) + amp(Math.min(i, C.n))) / 2 : amp(0);
    for (let i = 0; i <= nx; i++) {
      const s = i / SEG, k = Math.min(C.n - 1, s | 0), f = s - k, xt = C.x[k] + (C.x[k + 1] - C.x[k]) * f, pit = Math.max(1e-3, C.x[k + 1] - C.x[k]), a = A[k] + (A[k + 1] - A[k]) * f, sn = Math.sin(s * ph), cs = Math.cos(s * ph), sw = Math.sin(s * 0.83 + 0.6);
      for (let j = 0; j <= NY; j++) {
        const o = (i * (NY + 1) + j) * 3, t = j / NY, y = C.H * (1 - t), aj = a * (0.62 + 0.38 * Math.min(1, t * 2.5)), xj = R[j * m1 + k] + (R[j * m1 + k + 1] - R[j * m1 + k]) * f, bal = xj - xt, on = Math.sin(y * 2.1 + s * 0.36) * 0.006 * Math.min(1, t * 3);
        P[o] = C.x0 + C.dir * xj; P[o + 1] = y; P[o + 2] = sn * aj + on + bal * 0.16 * sw * t;
        let nxv = -cs * aj * ph / pit * C.dir, l = Math.hypot(nxv, 1); if (l > 6) { nxv *= 6 / l; l = Math.hypot(nxv, 1); } N[o] = nxv / l; N[o + 1] = 0; N[o + 2] = 1 / l;
      }
    }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  }

  /* ───────────── peças pequenas repetidas (ganchos, lâminas, pesos, correntinha): caixas numa malha só ───────────── */
  const CX = [[1, 0, 0, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [-1, 0, 0, [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]], [0, 1, 0, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [0, -1, 0, [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]], [0, 0, 1, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [0, 0, -1, [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]]];
  function geoCaixas(T, n) { const g = new T.BufferGeometry(), idx = [], uv = new Float32Array(n * 48); for (let i = 0; i < n * 6; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3); uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 72), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 72), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
  /** caixa i com centro (x,y,z), meias-medidas (a,b,c), giro ry e desvio dx na base (cisalha: o pé fica dx à frente do topo) */
  function caixa(g, i, x, y, z, a, b, c, ry, dx, dz) { const P = g.attributes.position.array, N = g.attributes.normal.array, co = Math.cos(ry), se = Math.sin(ry); let o = i * 72; for (const [nx, ny, nz, V] of CX) for (const v of V) { const lx = v[0] * a, lz = v[2] * c, k = v[1] < 0 ? 1 : 0; P[o] = x + lx * co + lz * se + (dx || 0) * k; P[o + 1] = y + v[1] * b; P[o + 2] = z - lx * se + lz * co + (dz || 0) * k; N[o] = nx * co + nz * se; N[o + 1] = ny; N[o + 2] = -nx * se + nz * co; o += 3; } }
  /** lâminas contínuas: TR + 1 anéis de 8 vértices (cada canto com a normal das duas faces) e as duas pontas fechadas; sem emendas no meio */
  function geoLam(T, n) { const nv = n * (TR + 1) * 8, g = new T.BufferGeometry(), idx = [], uv = new Float32Array(nv * 2); for (let i = 0; i < n; i++) { const b = i * (TR + 1) * 8; for (let j = 0; j <= TR; j++) for (let k = 0; k < 8; k++) { uv[(b + j * 8 + k) * 2] = k & 1; uv[(b + j * 8 + k) * 2 + 1] = 6 * (1 - j / TR); if (j < TR && !(k & 1)) { const a = b + j * 8 + k, d = a + 8; idx.push(a, d, a + 1, a + 1, d, d + 1); } } const f = b + TR * 8; idx.push(b, b + 1, b + 4, b + 4, b + 5, b, f, f + 4, f + 1, f + 4, f, f + 5); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
  /* cantos do anel, em pares por face: +z, +x, −z, −x */
  const AN = [[-1, 1, 0, 1], [1, 1, 0, 1], [1, 1, 1, 0], [1, -1, 1, 0], [1, -1, 0, -1], [-1, -1, 0, -1], [-1, -1, -1, 0], [-1, 1, -1, 0]];
  function anelLam(g, i, j, x, y, z, ry) { const P = g.attributes.position.array, N = g.attributes.normal.array, co = Math.cos(ry), se = Math.sin(ry); let o = (i * (TR + 1) + j) * 24; for (const [a, b, nx, nz] of AN) { const lx = a * LAM / 2, lz = b * 0.0008; P[o] = x + lx * co + lz * se; P[o + 1] = y; P[o + 2] = z - lx * se + lz * co; N[o] = nx * co + nz * se; N[o + 1] = 0; N[o + 2] = -nx * se + nz * co; o += 3; } }
  const pronto = (g) => { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; };
  function desenhaGanchos(g, C, Ht) { for (let i = 0; i <= C.n; i++) caixa(g, i, C.x0 + C.dir * cl(C.x[i], 0.006, C.L - 0.006), Ht - 0.041, 0, 0.0045, 0.012, 0.0045, 0); pronto(g); }
  /** lâminas (curvam com o balanço), pinos, pesos e correntinha */
  function desenhaPers(G, C, giro, Ht) {
    const R = niveis(C, TR), m1 = C.n + 1, e = cl(giro * Math.PI / 180, TORTO, Math.PI - TORTO), y1 = Ht - 0.062, y0 = 0.028, hh = (y1 - y0) / TR; let pes = [];
    for (let i = 0; i < C.n; i++) {
      const xi = (C.x[i] + C.x[i + 1]) / 2, k = (j) => (R[j * m1 + i] + R[j * m1 + i + 1]) / 2 - xi, X = C.x0 + C.dir * xi, ry = e + k(TR) * 0.9 * Math.sin(i * 1.7), zz = (j) => k(j) * 0.12 * Math.cos(i * 1.3);
      caixa(G.pinos, i, X, Ht - 0.052, 0, 0.004, 0.011, 0.004, ry);
      for (let j = 0; j <= TR; j++) anelLam(G.lam, i, j, X + k(j) * C.dir, y1 - j * hh, zz(j), ry);
      const xp = X + k(TR) * C.dir, zp = zz(TR); caixa(G.peso, i, xp, 0.021, zp, 0.041, 0.0075, 0.0026, ry); pes.push([xp, zp, ry]);
    }
    for (let i = 0; i < C.n - 1; i++) [-1, 1].forEach((s, w) => { const pt = (p) => [p[0] + s * 0.036 * Math.cos(p[2]) + 0.0034 * Math.sin(p[2]) * 1, p[1] - s * 0.036 * Math.sin(p[2]) + 0.0034 * Math.cos(p[2])], a = pt(pes[i]), b = pt(pes[i + 1]), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); caixa(G.corr, i * 2 + w, (a[0] + b[0]) / 2, 0.0165, (a[1] + b[1]) / 2, l / 2 + 0.0008, 0.0009, 0.0009, Math.atan2(-dz, dx)); });   /* correntinhas de esferas, dos dois lados do peso */
    ['pinos', 'lam', 'peso', 'corr'].forEach((n) => pronto(G[n]));
  }

  /* ───────────── modelos ───────────── */
  function malha(Q, g, m, papel, C) { const x = Q.add(g, m, 0, 0, 0, { solta: true }); if (x) { x.userData.cort377 = { papel, C }; x.userData.semLod372 = true; } return x; }
  function blackout(P, c) {
    const { K, T } = c, o = c.obj || {}, W = c.W, H = c.H, sy = H / 2.6, sz = c.D / 0.12, trilho = K.plastico(0xd9dcdf, 0.35), corT = K.hex(c.cor, 0xe8e3cc);
    const tecido = K.textura('cortina_' + corT, (g, w, h) => { const r = (corT >> 16) & 255, gg = (corT >> 8) & 255, b = corT & 255; g.fillStyle = 'rgb(' + r + ',' + gg + ',' + b + ')'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const k = ((x + y) % 4 === 0 ? 6 : -4) + Math.random() * 6 - 3; g.fillStyle = 'rgba(' + (r + k | 0) + ',' + (gg + k | 0) + ',' + (b + k | 0) + ',0.5)'; g.fillRect(x, y, 2, 2); } }, 64, 64, { side: T.DoubleSide, roughness: 0.95 });
    P.caixa(W, 0.03 * sy, 0.05 * sz, 0, H - 0.015 * sy, 0, trilho); const Ht = H - 0.03 * sy + 0.03, e = estado(o);
    P.sub(0, 0, 0, { parte: 'cortina377' }, (Q) => folhasDe(o, W).forEach((f) => { const C = folhaNova(f, 'pano', H - 0.03 * sy - 0.018, e.ab); C.Ht = Ht; malha(Q, geoPano(T, C), tecido, 'pano', C); const g = geoCaixas(T, C.n + 1); bolha(T, g, C); desenhaGanchos(g, C, Ht); malha(Q, g, trilho, 'gancho', C); }));
  }
  function persiana(P, c) {
    const { K, T } = c, o = c.obj || {}, W = c.W, H = c.H, sy = H / 2.6, trilho = K.plastico(0xe6e6e2, 0.4), lam = K.tecido(c.cor || 0xd8ccb0), pes = K.plastico(0xd8d6cf), br = K.plastico(0xeeeeea), e = estado(o);
    P.caixa(W, 0.04 * sy, 0.06, 0, H - 0.02 * sy, 0, trilho); const Ht = H - 0.04 * sy + 0.04;
    P.sub(0, 0, 0, { parte: 'cortina377' }, (Q) => folhasDe(o, W).forEach((f) => { const C = folhaNova(f, 'pers', H - 0.1, e.ab), G = { pinos: geoCaixas(T, C.n), lam: geoLam(T, C.n), peso: geoCaixas(T, C.n), corr: geoCaixas(T, Math.max(1, (C.n - 1) * 2)) }; C.Ht = Ht; C.G = G; Object.keys(G).forEach((k) => bolha(T, G[k], C)); desenhaPers(G, C, e.giro, Ht);
      malha(Q, G.pinos, br, 'pinos', C); malha(Q, G.lam, lam, 'lam', C); malha(Q, G.peso, pes, 'peso', C); malha(Q, G.corr, br, 'corr', C); }));
    const xc = (o.cortinaLado === 'esquerda' ? -1 : 1) * (W / 2 - 0.02); [-1, 1].forEach((s) => P.cil(0.0016, 0.0016, H * 0.62, xc + s * 0.007, H - 0.045 * sy - H * 0.31, 0.047, br, { seg: 6 })); P.caixa(0.026, 0.014, 0.03, xc, H - 0.03 * sy, 0.04, trilho); P.cil(0.0085, 0.0085, 0.05, xc, H * 0.38 - 0.045 * sy - 0.022, 0.047, br, { seg: 12 });   /* comando: saída do trilho, corrente em laço e peso */
  }

  /* ───────────── movimento ───────────── */
  const vivas = new Map();   /* id → { o, ab, giro, de, alvo, t, T, fase, nos } */
  const copias = (id) => { const V = window.View3D, out = []; [V && V._map, V && V._engine && V._engine.mapData, window.MapView && MapView._map].filter(Boolean).forEach((m) => (m.objects || []).forEach((o) => { if (o.id === id && out.indexOf(o) < 0) out.push(o); })); return out; };
  function nos(eng, o) { const L = []; (window.Desempenho ? Desempenho.nos(eng, o) : eng._group.children.filter((n) => n.userData && n.userData.pick && n.userData.pick.ref === o)).forEach((n) => n.traverse((x) => { if (x.userData && x.userData.cort377) L.push(x); })); return L; }
  const ativo3D = () => { const V = window.View3D; return !!(V && V._engine && V._engine._group && V._map); };
  /** leva a cortina até { ab: 0–1, giro: 0–180 } movendo só os vértices; opc.rapido = arrastando o controle do painel */
  function ir(o, alvo, opc) {
    if (!ativo3D()) return false; const e = estado(o); let S = vivas.get(o.id); const L = nos(View3D._engine, o); if (!L.length) return false;
    if (!S) { S = { id: o.id, ab: e.ab, giro: e.giro }; vivas.set(o.id, S); }
    S.pers = ehPers(o); S.nos = L; S.fim = false; const d = { ab: S.ab, giro: S.giro }, a = { ab: alvo.ab != null ? alvo.ab : S.ab, giro: alvo.giro != null ? alvo.giro : S.giro }, C = L[0].userData.cort377.C, dist = Math.abs(a.ab - d.ab) * C.L; S.L = [];
    const giraT = (g0, g1) => (opc && opc.rapido ? 0.15 : 0.25) + Math.abs(g1 - g0) / 180 * 1.4, correT = opc && opc.rapido ? 0.35 : 0.9 + dist * 0.9;
    if (!S.pers) S.L.push({ T: correT, ab: [d.ab, a.ab], giro: [0, 0] });
    else if (dist < 0.004) S.L.push({ T: giraT(d.giro, a.giro), ab: [d.ab, d.ab], giro: [d.giro, a.giro] });
    else { const m = 90; if (Math.abs(d.giro - m) > 4) S.L.push({ T: giraT(d.giro, m), ab: [d.ab, d.ab], giro: [d.giro, m] }); S.L.push({ T: correT, ab: [d.ab, a.ab], giro: [m, m] }); if (Math.abs(a.giro - m) > 4 && a.ab < 0.97) S.L.push({ T: giraT(m, a.giro), ab: [a.ab, a.ab], giro: [m, a.giro] }); else a.giro = a.ab < 0.97 ? a.giro : m; }
    S.t = 0; S.alvo = a; copias(o.id).forEach((x) => gravarCampos(x, a)); return true;
  }
  function gravarCampos(x, a) { x.cortinaAbertura = Math.round(a.ab * 100); if (ehPers(x)) x.persGiro377 = Math.round(a.giro); }
  let tSalvar = 0; const salvarMapa = () => { clearTimeout(tSalvar); tSalvar = setTimeout(() => { try { const V = window.View3D; if (window.DB && V && V._map) DB.saveMap(V._map); } catch (e) { /* ignora */ } }, 400); };
  function quadro(dt, eng) {
    dt = cl(dt, 0.001, 0.1); vivas.forEach((S, id) => {
      const o = copias(id)[0]; if (!o || !eng || !eng._group) { vivas.delete(id); return; } if (!S.nos.length || !S.nos[0].parent || !emCena(S.nos[0], eng)) { S.nos = nos(eng, o); if (!S.nos.length) { vivas.delete(id); return; } S.nos.forEach((m) => { if (m.userData.cort377.papel === 'pano' || m.userData.cort377.papel === 'pinos') por(m.userData.cort377.C, S.ab); }); }
      const e = S.L[0]; if (e) { S.t += dt; const f = cl(S.t / e.T, 0, 1), s = f - Math.sin(2 * Math.PI * f) / (2 * Math.PI); S.ab = e.ab[0] + (e.ab[1] - e.ab[0]) * s; S.giro = e.giro[0] + (e.giro[1] - e.giro[0]) * s; if (f >= 1) { S.L.shift(); S.t = 0; if (!S.L.length) { S.parou = 0; salvarMapa(); } } } else S.parou = (S.parou || 0) + dt;
      let mov = 0; const vistos = new Set(); S.nos.forEach((m) => { const C = m.userData.cort377.C; if (!vistos.has(C)) { vistos.add(C); mov = Math.max(mov, avancar(C, curso(C, S.ab), dt, !e)); if (C.tipo === 'pers') desenhaPers(C.G, C, S.giro, C.Ht); } });
      S.nos.forEach((m) => { const u = m.userData.cort377; if (u.papel === 'pano') desenhaPano(m.geometry, u.C); else if (u.papel === 'gancho') desenhaGanchos(m.geometry, u.C, u.C.Ht); });
      if (!S.L.length && (mov < 0.0008 || S.parou > 14)) { vistos.forEach((C) => por(C, S.ab)); S.nos.forEach((m) => { const u = m.userData.cort377; if (u.papel === 'pano') desenhaPano(m.geometry, u.C); else if (u.papel === 'gancho') desenhaGanchos(m.geometry, u.C, u.C.Ht); else if (u.papel === 'lam') desenhaPers(u.C.G, u.C, S.giro, u.C.Ht); }); vivas.delete(id); }
    });
  }
  const emCena = (n, eng) => { for (let p = n; p; p = p.parent) if (p === eng.scene) return true; return false; };
  /** E: abre tudo ⇄ fecha tudo */
  function alternar(o) {
    const S = vivas.get(o.id), ab = S && S.alvo ? S.alvo.ab : estado(o).ab, abrir = ab < 0.5; if (ehPers(o)) return ir(o, abrir ? { ab: 1, giro: 90 } : { ab: 0, giro: 0 });
    if (!abrir) copias(o.id).forEach((x) => { x.cortinaAberturaAnt = Math.round(ab * 100); }); const ant = +o.cortinaAberturaAnt || 0; return ir(o, { ab: abrir ? (ant >= 50 ? Math.min(100, ant) : 100) / 100 : 0 });
  }
  (function gancho(k) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (E._cort377) return; E._cort377 = true; E.porQuadro.push((dt, view, eng) => { if (!vivas.size) return; try { quadro(dt || 0.016, eng || (window.View3D && View3D._engine)); } catch (e) { vivas.clear(); console.warn('[377ª] cortinas', e); } }); })(0);

  /* ───────────── janela de propriedades ───────────── */
  const faixa = (id, rot, tit, v, max, pas, un) => `<label class="map-panel-field" title="${tit}"><span>${rot}</span><input type="range" id="${id}" min="0" max="${max}" step="${pas}" value="${v}" style="flex:1"><output for="${id}" style="min-width:3.2em;text-align:right">${v}${un}</output></label>`;
  function painel(o) {
    const p = ehPers(o), e = estado(o), lado = o.cortinaLado || 'direita';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🪟 Cortina</div>' + faixa('od-cort-ab', 'Abertura', p ? '0 = lâminas espalhadas, cobrindo o vão; 100 = todas recolhidas no canto. No Ver em 3D, E abre total e fecha total.' : '0 = fechada; 100 = toda recolhida. No Ver em 3D, E abre e fecha.', Math.round(e.ab * 100), 100, 5, '%')
      + (p ? faixa('od-cort-giro', 'Giro das lâminas', '0° = fechadas; 90° = de lado, a luz passa; 180° = fechadas para o outro lado', Math.round(e.giro), 180, 5, '°') : '')
      + `<label class="map-panel-field"><span>Recolhe para</span><select id="od-cort-lado">${[['direita', 'Direita'], ['esquerda', 'Esquerda'], ['centro', 'Os dois lados (2 folhas)']].map(([v, t]) => `<option value="${v}" ${lado === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>`;
  }
  function ligar(panel, obj, ctx, salvar) {
    const a = panel.querySelector('#od-cort-ab'), g = panel.querySelector('#od-cort-giro'), l = panel.querySelector('#od-cort-lado'), O = () => copias(obj.id)[0] || obj;
    const mostra = (el, un) => { const s = el.parentNode.querySelector('output'); if (s) s.textContent = el.value + un; }, alvo = () => { const r = { ab: +a.value / 100 }; if (g) r.giro = +g.value; return r; }, campos = () => { const r = { cortinaAbertura: +a.value }; if (g) r.persGiro377 = +g.value; return r; };
    [[a, '%'], [g, '°']].forEach(([el, un]) => { if (!el) return; el.addEventListener('input', () => { mostra(el, un); if (ativo3D()) ir(O(), alvo(), { rapido: true }); }); el.addEventListener('change', () => { if (ativo3D() && ir(O(), alvo(), { rapido: true })) { copias(obj.id).concat([obj]).forEach((x) => Object.assign(x, campos())); salvarMapa(); } else salvar(campos()); }); });
    if (l) l.addEventListener('change', () => salvar({ cortinaLado: l.value }));
  }
  window.Cortinas377 = { blackout, persiana, estado, ir, alternar, painel, ligar, vivas, _quadro: quadro };
})();
