/* ============================================================================================================================================
 * js/agua-378-cena.js — [378ª rodada, lote 8] A ÁGUA VISÍVEL (3D e planta 2D) — window.Agua378Cena
 *
 * Pedido (verbatim): "… todos devem ser funcionais e ter água dentro, esvaziando e enchendo os compartimentos."
 *
 * O QUE DESENHA (com os litros de js/agua-378.js):
 *  • a água parada de cada compartimento, na forma dele por dentro e na altura que o volume dá (a tabela altura × volume sai da própria forma);
 *  • a água andando nos canos, da entrada para a frente, no sentido e na velocidade da vazão; no esgoto, uma lâmina no fundo do tubo;
 *  • jatos (ponta de cano aberta, esguicho, hidrante, torneira de prova…) e a poça onde eles caem;
 *  • ver por dentro ("raio X"): ao mirar uma peça de água, o que há nela e nos canos ligados aparece através da parede, com litros e vazão;
 *  • a tampa aberta de caixa enterrada (e a grelha, sempre) mostra o poço por dentro: paredes, fundo e a água na altura em que está.
 *
 * DESEMPENHO: toda a água da cena cabe em 2 malhas (uma normal, uma por dentro das paredes), refeitas até 5 vezes por segundo e só quando alguma
 * coisa mudou; o movimento das faixas é uma conta no material. Só entra na conta o que está perto (raio da janela "💧 Água e esgoto").
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  const A = window.Agua378; if (!A || window.Agua378Cena) return;
  const V3 = () => window.View3D, H = () => window.Hidraulica364, TAU = Math.PI * 2, cl = A.API.cl, num = A.API.num, LUZ = [0.34, 0.82, 0.46];
  const E = { eng: null, g: null, mn: null, mx: null, mira: null, conj: null, t: 0, sujo: true, pocas: new Map(), perto: [], uT: 0, anda: false, buracos: new Map(), tampas: new Map() };
  /** como ver por dentro: 'mira' (só o que está na mira ou selecionado), 'perto' (tudo no raio) ou 'nunca' */
  const modoX = () => { const r = A.cfg().raiox; return r === 'perto' || r === true ? 'perto' : r === 'nunca' ? 'nunca' : 'mira'; };

  /* ═════════════ volume × altura de cada compartimento ═════════════ */
  const y0F = (f) => (f.t === 'dei' ? f.y - f.r : f.t === 'tor' ? f.perfil[0][1] : f.y0), y1F = (f) => (f.t === 'dei' ? f.y + f.r : f.t === 'tor' ? f.perfil[f.perfil.length - 1][1] : f.y1);
  const raioTor = (f, y) => { const P = f.perfil; for (let i = 1; i < P.length; i++) if (y <= P[i][1] || i === P.length - 1) { const a = P[i - 1], b = P[i], k = b[1] - a[1] ? cl((y - a[1]) / (b[1] - a[1]), 0, 1) : 1; return a[0] + (b[0] - a[0]) * k; } return 0; };
  function secao(f, y) {
    if (f.visor || f.t === 'tubo' || y < y0F(f) - 1e-9 || y > y1F(f) + 1e-9) return 0; const k = f.t === 'dei' || f.t === 'tor' ? 0 : (y - f.y0) / Math.max(1e-6, f.y1 - f.y0);
    if (f.t === 'cil') { const r = f.r + (f.r1 - f.r) * k; return Math.PI * r * r; } if (f.t === 'cx') return (f.w + (f.w1 - f.w) * k) * (f.d + (f.d1 - f.d) * k); if (f.t === 'tor') { const r = raioTor(f, y); return Math.PI * r * r; } return 2 * Math.sqrt(Math.max(0, f.r * f.r - (y - f.y) * (y - f.y))) * f.L;
  }
  function tabela(n) {
    if (n._tb) return n._tb; const F = (n.s.formas || []).filter((f) => !f.visor && f.t !== 'tubo'); if (!F.length) return (n._tb = { vazia: true }); const y0 = Math.min(...F.map(y0F)), y1 = Math.max(...F.map(y1F)), N = 48, ys = [y0], vs = [0]; let ac = 0;
    for (let i = 1; i <= N; i++) { const ya = y0 + (y1 - y0) * (i - 1) / N, yb = y0 + (y1 - y0) * i / N, ym = (ya + yb) / 2; ac += F.reduce((s, f) => s + secao(f, ym), 0) * (yb - ya); ys.push(yb); vs.push(ac); } for (let i = 0; i <= N; i++) vs[i] /= ac || 1; return (n._tb = { y0, y1, ys, vs });
  }
  /** altura da água (local) para a fração f do volume */
  function altura(n, f) { const t = tabela(n); if (t.vazia) return 0; if (f <= 0) return t.y0; if (f >= 1) return t.y1; let a = 0, b = t.vs.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t.vs[m] < f) a = m; else b = m; } const k = (f - t.vs[a]) / Math.max(1e-9, t.vs[b] - t.vs[a]); return t.ys[a] + (t.ys[b] - t.ys[a]) * k; }

  /* ═════════════ malha que cresce ═════════════ */
  class Malha {
    constructor() { this.cv = 2048; this.ci = 6144; this.p = new Float32Array(this.cv * 3); this.c = new Float32Array(this.cv * 3); this.f = new Float32Array(this.cv * 3); this.i = new Uint32Array(this.ci); this.zera(); this.maior = true; }
    zera() { this.n = 0; this.k = 0; this.ox = 0; this.oy = 0; this.oz = 0; this.cs = 1; this.sn = 0; this.cr = [1, 1, 1]; this.vel = 0; }
    cabe(v, i) { if (this.n + v > this.cv) { while (this.n + v > this.cv) this.cv *= 2; ['p', 'c', 'f'].forEach((q) => { const a = new Float32Array(this.cv * 3); a.set(this[q]); this[q] = a; }); this.maior = true; } if (this.k + i > this.ci) { while (this.k + i > this.ci) this.ci *= 2; const a = new Uint32Array(this.ci); a.set(this.i); this.i = a; this.maior = true; } }
    pose(ap) { this.ox = ap.x; this.oy = ap.y; this.oz = ap.z; this.cs = Math.cos(ap.ry); this.sn = Math.sin(ap.ry); }
    livre() { this.ox = this.oy = this.oz = 0; this.cs = 1; this.sn = 0; }
    /** vértice local com normal local; tipo: 0 = lado, 2 = superfície */
    v(x, y, z, nx, ny, nz, u, tipo, bri) {
      const q = this.n * 3, c = this.cs, s = this.sn, wx = nx * c + nz * s, wz = -nx * s + nz * c, l = (0.62 + 0.42 * Math.max(0, wx * LUZ[0] + ny * LUZ[1] + wz * LUZ[2])) * (bri || 1); this.p[q] = this.ox + x * c + z * s; this.p[q + 1] = this.oy + y; this.p[q + 2] = this.oz - x * s + z * c;
      this.c[q] = this.cr[0] * l; this.c[q + 1] = this.cr[1] * l; this.c[q + 2] = this.cr[2] * l; this.f[q] = u || 0; this.f[q + 1] = tipo || 0; this.f[q + 2] = this.vel; return this.n++;
    }
    tri(a, b, c) { this.i[this.k++] = a; this.i[this.k++] = b; this.i[this.k++] = c; }
    qd(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  }
  /* a parede do tanque é um polígono de poucos lados: com o mesmo raio, as quinas da água atravessavam o plástico */
  const FOLGA = 0.984, SG = 20, CO = [], SI = []; for (let i = 0; i <= SG; i++) { CO.push(Math.cos(i / SG * TAU)); SI.push(Math.sin(i / SG * TAU)); }
  /** pilha de anéis [[raio, y]…] em volta de (x, z), com a superfície em cima */
  function aneis(M, x, z, L) {
    M.cabe(L.length * (SG + 1) + SG + 2, L.length * SG * 6 + SG * 3); let ant = -1; L.forEach(([r, y], j) => { const b = M.n; for (let i = 0; i <= SG; i++) M.v(x + r * CO[i], y, z + r * SI[i], CO[i], 0, SI[i], 0, 0); if (j) for (let i = 0; i < SG; i++) M.qd(ant + i, b + i, b + i + 1, ant + i + 1); ant = b; });
    const [r, y] = L[L.length - 1], c = M.v(x, y, z, 0, 1, 0, 0, 2, 1.16), b = M.n; for (let i = 0; i < SG; i++) M.v(x + r * CO[i], y, z + r * SI[i], 0, 1, 0, 0, 2, 1.16); for (let i = 0; i < SG; i++) M.tri(c, b + (i + 1) % SG, b + i);
  }
  function caixa(M, x, z, y0, y1, w0, d0, w1, d1) {
    M.cabe(20, 30); const a = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const p = a[i], q = a[(i + 1) % 4], nx = i === 1 ? 1 : i === 3 ? -1 : 0, nz = i === 0 ? -1 : i === 2 ? 1 : 0; M.qd(M.v(x + p[0] * w0 / 2, y0, z + p[1] * d0 / 2, nx, 0, nz), M.v(x + p[0] * w1 / 2, y1, z + p[1] * d1 / 2, nx, 0, nz), M.v(x + q[0] * w1 / 2, y1, z + q[1] * d1 / 2, nx, 0, nz), M.v(x + q[0] * w0 / 2, y0, z + q[1] * d0 / 2, nx, 0, nz)); }
    const t = a.map((p) => M.v(x + p[0] * w1 / 2, y1, z + p[1] * d1 / 2, 0, 1, 0, 0, 2, 1.16)); M.qd(t[0], t[3], t[2], t[1]);
  }
  /** cilindro deitado com água até yL */
  function deitado(M, f, yL) {
    const h = cl(yL - (f.y - f.r), 0, 2 * f.r); if (h < 1e-4) return; const am = Math.acos(cl(1 - h / f.r, -1, 1)), n = Math.max(4, Math.round(16 * am / Math.PI)), X = f.eixo === 'x'; M.cabe((n + 1) * 4 + 8, n * 12 + 12);
    const P = (o, y, l) => (X ? [f.x + l, y, f.z + o] : [f.x + o, y, f.z + l]), N = (o, y) => (X ? [0, y, o] : [o, y, 0]), a = [], b = []; for (let i = 0; i <= n; i++) { const t = -am + 2 * am * i / n, o = f.r * Math.sin(t), y = f.y - f.r * Math.cos(t), m = N(Math.sin(t), -Math.cos(t)), p = P(o, y, -f.L / 2), q = P(o, y, f.L / 2); a.push(M.v(p[0], p[1], p[2], m[0], m[1], m[2])); b.push(M.v(q[0], q[1], q[2], m[0], m[1], m[2])); }
    for (let i = 0; i < n; i++) M.qd(a[i], a[i + 1], b[i + 1], b[i]); [[-1, a], [1, b]].forEach(([s, L]) => { const q = N(0, 0); q[X ? 0 : 2] = s; const v = []; for (let i = 0; i <= n; i++) { const t = -am + 2 * am * i / n, p = P(f.r * Math.sin(t), f.y - f.r * Math.cos(t), s * f.L / 2); v.push(M.v(p[0], p[1], p[2], q[0], q[1], q[2])); } void L; for (let i = 1; i < n; i++) M.tri(v[0], v[i], v[i + 1]); });
    const c = f.r * Math.sin(am), y = f.y - f.r * Math.cos(am), t = [[-c, -1], [c, -1], [c, 1], [-c, 1]].map(([o, s]) => { const p = P(o, y, s * f.L / 2); return M.v(p[0], p[1], p[2], 0, 1, 0, 0, 2, 1.16); }); M.cabe(0, 6); M.qd(t[0], t[1], t[2], t[3]);
  }
  /** cano pelos pontos do mundo (seis faces), com a posição ao longo dele em u */
  function cano(M, P, r, u0, desce) {
    M.livre(); let u = u0 || 0; for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-4) continue; const t = [d[0] / L, d[1] / L, d[2] / L]; let n = Math.abs(t[1]) > 0.94 ? [1, 0, 0] : [-t[2], 0, t[0]]; const ln = Math.hypot(n[0], n[1], n[2]); n = n.map((q) => q / ln); const m = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]], dy = desce ? -desce * (1 - Math.abs(t[1])) : 0; M.cabe(14, 36);
      const A0 = [], B0 = []; for (let k = 0; k < 7; k++) { const an = k / 6 * TAU, c = Math.cos(an), s = Math.sin(an), x = n[0] * c + m[0] * s, y = n[1] * c + m[1] * s, z = n[2] * c + m[2] * s; A0.push(M.v(a[0] + x * r, a[1] + y * r + dy, a[2] + z * r, x, y, z, u, 0)); B0.push(M.v(b[0] + x * r, b[1] + y * r + dy, b[2] + z * r, x, y, z, u + L, 0)); } for (let k = 0; k < 6; k++) M.qd(A0[k], A0[k + 1], B0[k + 1], B0[k]); u += L;
    } return u;
  }
  /** poça: borda irregular que some aos poucos (flu.x = distância do centro, tipo 3) */
  const SP = 30; function disco(M, x, y, z, r) { M.livre(); M.cabe(SP + 1, SP * 3); const c = M.v(x, y, z, 0, 1, 0, 0, 3), b = M.n, f1 = x * 3.1 + z, f2 = z * 2.3 - x; for (let i = 0; i < SP; i++) { const a = i / SP * TAU, q = r * (1 + 0.1 * Math.sin(2 * a + f1) + 0.07 * Math.sin(3 * a + f2) + 0.03 * Math.sin(5 * a + f1)); M.v(x + q * Math.cos(a), y, z + q * Math.sin(a), 0, 1, 0, 1, 3); } for (let i = 0; i < SP; i++) M.tri(c, b + (i + 1) % SP, b + i); }

  /* ═════════════ material (um programa só para tudo) ═════════════ */
  const VS = '#include <common>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nattribute vec3 cor; attribute vec3 flu; varying vec3 vC; varying vec3 vF; varying vec3 vW;\nvoid main(){ vC = cor; vF = flu; vW = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n#include <clipping_planes_vertex>\n}';
  const FS = '#include <common>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nuniform float uT; uniform float uA; varying vec3 vC; varying vec3 vF; varying vec3 vW;\nvoid main(){\n#include <clipping_planes_fragment>\n#include <logdepthbuf_fragment>\nvec3 c = vC; float a = uA; if (vF.y > 1.5) { float w = sin(vW.x * 15.0 + vW.z * 8.0 + uT * 1.9) + sin(vW.z * 17.0 - vW.x * 6.0 - uT * 1.4 + 1.8 * sin(vW.x * 3.1 + uT * 0.6)); c *= 1.0 + 0.028 * w; if (vF.y > 2.5) a = 0.3 * (1.0 - smoothstep(0.7, 1.0, vF.x)); c = mix(c, vec3(0.62, 0.74, 0.84), 0.35); } else if (abs(vF.z) > 0.001) { float f = fract(vF.x * 3.2 - uT * vF.z * 3.2); float s = smoothstep(0.0, 0.14, f) * (1.0 - smoothstep(0.34, 0.52, f)); c = c * (0.86 + 0.5 * s) + vec3(0.05, 0.06, 0.07) * s; }\ngl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}';
  function malha3D(T, x) {
    const m = new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: x ? 0.72 : 0.84 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: !x, side: T.DoubleSide, clipping: true });
    const o = new T.Mesh(new T.BufferGeometry(), m); o.frustumCulled = false; o.renderOrder = x ? 60 : 4; o.raycast = () => {}; o.castShadow = o.receiveShadow = false; o.userData.semPick = true; o.userData.semAssar = true; o.userData.manterTextura = true; o.name = x ? 'agua378-x' : 'agua378'; o.visible = false; return o;
  }
  function subir(T, o, M) {
    const g = o.geometry; if (M.maior) { g.setAttribute('position', new T.BufferAttribute(M.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('cor', new T.BufferAttribute(M.c, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('flu', new T.BufferAttribute(M.f, 3).setUsage(T.DynamicDrawUsage)); g.setIndex(new T.BufferAttribute(M.i, 1).setUsage(T.DynamicDrawUsage)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6); M.maior = false; }
    else if (M.k) { ['position', 'cor', 'flu'].forEach((k) => { const a = g.attributes[k]; if (a.clearUpdateRanges) { a.clearUpdateRanges(); a.addUpdateRange(0, M.n * 3); } a.needsUpdate = true; }); if (g.index.clearUpdateRanges) { g.index.clearUpdateRanges(); g.index.addUpdateRange(0, M.k); } g.index.needsUpdate = true; }
    g.setDrawRange(0, M.k); o.visible = M.k > 0;
  }
  const CORES = new Map(); const corDe = (T, l) => { let c = CORES.get(l); if (!c) { const q = new T.Color((A.LINHA[l] || A.LINHA.fria).cor); c = [q.r, q.g, q.b]; CORES.set(l, c); } return c; };
  /* [379ª] a cor da linha serve para ver por dentro do cano; fora dele, a água do hidrante e a quente são água comum (o jato do hidrante saía vermelho) */
  const foraDoCano = (l) => (l === 'incendio' || l === 'quente' ? 'fria' : l);

  /* ═════════════ o que desenhar ═════════════ */
  /** aberto à vista (calha, tanque sem tampa, tampa levantada) */
  const enterrado = (ap) => !!BUR[ap.o.tipo] && (ap.o.tipo !== 'cisterna378' || ap.k === 'enterrada_5000');
  const aVista = (ap) => { if (enterrado(ap)) return false; const v = ap.def.vis; if (typeof v === 'function' ? v(ap) : v) return true; return A.API.aberto(ap.o, 'tampa378') || A.API.aberto(ap.o, 'tampa378b'); };
  function forma(M, n, f, yL) {
    if (yL <= y0F(f) + 1e-4) return; if (f.t === 'dei') return deitado(M, f, yL); const y = Math.min(yL, f.t === 'tor' ? y1F(f) : f.y1);
    if (f.t === 'cil') { const k = (y - f.y0) / Math.max(1e-6, f.y1 - f.y0); return aneis(M, f.x, f.z, [[f.r * FOLGA, f.y0], [(f.r + (f.r1 - f.r) * k) * FOLGA, y]]); }
    if (f.t === 'cx') { const k = (y - f.y0) / Math.max(1e-6, f.y1 - f.y0); return caixa(M, f.x, f.z, f.y0, y, f.w, f.d, f.w + (f.w1 - f.w) * k, f.d + (f.d1 - f.d) * k); }
    if (f.t === 'tor') { const L = f.perfil.filter((p) => p[1] < y - 1e-4); L.push([raioTor(f, y), y]); return aneis(M, f.x, f.z, L.map((q) => [q[0] * FOLGA, q[1]])); }
  }
  function compartimentos(M, T, ap, soVisor) {
    ap.lista.forEach((n) => { const F = n.s.formas; if (!F || n.s.proprio || n.q <= n.V * 0.001) return; M.pose(ap); M.cr = corDe(T, n.s.linha || 'fria'); M.vel = 0; const y = altura(n, cl(n.q / n.V, 0, 1)); F.forEach((f) => { if (f.t === 'tubo') { const W = f.pts.map((p) => A.mundo(ap, p)); cano(M, W, f.r, 0); M.pose(ap); return; } if (!soVisor || f.visor) forma(M, n, f, y); }); });
  }
  const passaTubo = (c) => { const pc = c.pc; if (c._W && c._ps === pc.ps) return c._W; c._ps = pc.ps; const h = H(); c._W = (pc.f.cam || []).map((cm) => cm.map((p) => h.mundo(pc.ps, p))); return c._W; };
  const compP = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); return L; };
  function corta(P, L) { const r = [P[0]]; let s = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (s + d >= L) { const k = d ? (L - s) / d : 0; r.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); return r; } r.push(b); s += d; } return r; }
  const d2 = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]);
  /** água dentro de uma peça de tubulação: abastecimento enche pela frente; esgoto corre no fundo */
  function dentroDoCano(M, T, c) {
    if (c.q < c.V * 0.002 && c.vaz < 1e-4) return; const W = passaTubo(c), r = A.diam(c.dn) / 2 * 0.96, f = cl(c.q / c.V, 0, 1), ent = c.ent && c.ent.w, v = c.vaz > 1e-4 ? cl(c.vaz / 1000 / A.area(c.dn), 0.12, 2.6) : 0; M.cr = corDe(T, c.linha);
    W.forEach((P0) => { if (P0.length < 2) return; let P = P0; if (ent ? d2(P[P.length - 1], ent) < d2(P[0], ent) : c.linha === 'esgoto' && c.prox && c.prox._W && c.prox._W[0] && d2(P[0], c.prox._W[0][0]) < d2(P[P.length - 1], c.prox._W[0][0])) P = P.slice().reverse(); M.vel = v;
      if (c.linha === 'esgoto') { const e = cl(Math.sqrt(Math.max(f, v ? 0.05 : 0)), 0.12, 0.96); cano(M, P, r * e, 0, r * (1 - e)); } else cano(M, f > 0.995 ? P : corta(P, compP(P) * f), r, 0); });
  }
  function noColetor(M, T, t) { if (t.q < 0.003 && t.vaz < 1e-4) return; const r = A.diam(t.dn) / 2 * 0.96, e = cl(Math.sqrt(t.q / t.V) * 1.2, 0.14, 0.95), P = t.P.map((p) => [p.x, p.y + A.diam(t.dn) / 2, p.z]); M.cr = corDe(T, 'esgoto'); M.vel = t.vaz > 1e-4 ? t.vel : 0; cano(M, P, r * e, 0, r * (1 - e)); }
  /** peças ligadas à que está na mira, até a próxima caixa ou aparelho */
  function redeDe(id) {
    const R = A.rede(), S = { aps: new Set(), canos: new Set(), tubos: new Set() }; if (!R) return S; const a0 = R.ap.get(id), fila = [], visto = new Set([id]); if (a0) S.aps.add(a0); if (R.canos.has(id)) S.canos.add(R.canos.get(id));
    const vizinhos = (i) => { const pc = R.pcDe && R.pcDe.get(i); if (pc) pc.portas.forEach((p) => { if (p.lig && !visto.has(p.lig.peca.id)) { visto.add(p.lig.peca.id); fila.push(p.lig.peca.id); } }); }; vizinhos(id);
    while (fila.length && S.canos.size < 400) { const i = fila.shift(), c = R.canos.get(i); if (c) { S.canos.add(c); vizinhos(i); if (c.saiPara) desce(c.saiPara); } else if (R.ap.get(i)) S.aps.add(R.ap.get(i)); }
    function desce(n) { let k = 0; while (n && k++ < 80) { if (n.P) { if (S.tubos.has(n)) return; S.tubos.add(n); } else { if (S.aps.has(n) && n !== a0) return; S.aps.add(n); } n = n.jus; } }
    if (a0 && a0.jus) desce(a0.jus); const t0 = R.tubos.get(id); if (t0) desce(t0); if (a0 && a0.def.esgoto) R.tubos.forEach((t) => { if (t.jus === a0) S.tubos.add(t); }); return S;
  }
  /** jatos próprios de alguns objetos: [ponto local, direção local, raio, y do chão local] */
  const BICO = { barro_2v: [0, 0.032, 0.149], barro_plastico: [0, 0.032, 0.149], barro_3v: [0, 0.039, 0.168], plastico: [0, 0.028, 0.145], purificador: [0.06, 0.014, 0.07] };   /* [379ª] a boca da torneirinha de cada filtro (o jato saía 1 a 6 cm ao lado dela) */
  const JATO = {
    'torneira-jardim': () => [[0, -0.03, 0.05], [0, -1, 0.02], 0.005], regador: (ap) => { const m = ap.k === 'metal_10', R = m ? 0.12 : 0.09, H = m ? 0.3 : 0.22; return [[0, 0.895 * H - 0.836 * R + 0.006, -0.549 * H - 2.364 * R - 0.05], [0, 0.12, -0.99], 0.01]; }, ete: (ap) => [[ap.d.W / 2 + 6, 0.3, 0], [1, 0, 0], 0.18], 'lava-jato': (ap) => [[0, 2.2, 0], [0, -1, 0], 0.012],
    mangueira: (ap) => [[0.221, 0.03, ap.k === 'carrinho' ? 0.569 : 0.589], [0.28, 0.5, 0.82], 0.006], 'caixa-hidrante': (ap) => [[0, ap.d.H * 0.35, ap.d.D / 2 + 0.15], [0, 0.18, 0.98], 0.012],
    hidrante: () => [[0.236, 0.5, 0], [0.98, 0.06, 0], 0.03, true], 'filtro-agua': (ap) => [BICO[ap.k] || [0, ap.d.H * 0.08, ap.d.D / 2 + 0.005], [0, -1, 0.02], 0.003], 'tanque364': (ap) => [[ap.d.W / 2 + 0.02, 0.3, 0], [0.9, -0.2, 0], 0.02], 'aquecedor-solar-363': (ap) => [[0.5, ap.d.H - 0.6, -0.45], [0, -1, 0], 0.005],
    'calha-cocho': (ap) => [[0, 0.03, ap.d.D / 2], [0, -0.3, 0.6], 0.012], 'viga-calha': (ap) => (ap.d.W >= ap.d.D ? [[ap.d.W / 2, 0.05, 0], [0.6, -0.3, 0], 0.012] : [[0, 0.05, ap.d.D / 2], [0, -0.3, 0.6], 0.012]), 'emenda-calha': (ap) => (ap.d.W >= ap.d.D ? [[ap.d.W / 2, 0.02, 0], [0.5, -0.4, 0], 0.01] : [[0, 0.02, ap.d.D / 2], [0, -0.4, 0.5], 0.01]),
  };
  /** água saindo pelo registro de limpeza de uma caixa (a boca é a do encaixe do cano) */
  const JLIMPA = (ap) => { const p = ap.pc && ap.pc.portas.find((x) => A.uDe(x.pt) === 'limpeza'); return p ? [p.pt.p, p.pt.n, 0.014] : [[0, 0.06, ap.d.D / 2 + 0.03], [0, 0, 1], 0.014]; };
  /** arco do jato até o chão; devolve onde caiu */
  function arco(M, T, p, n, q, r, linha, yc) {
    const v0 = cl(q / 1000 / Math.max(1e-6, Math.PI * r * r), 0.35, 9), P = [p.slice()]; let x = p[0], y = p[1], z = p[2], vx = n[0] * v0, vy = n[1] * v0, vz = n[2] * v0; const dt = 0.05; for (let i = 0; i < 60 && y > yc; i++) { vy -= 9.81 * dt; x += vx * dt; y += vy * dt; z += vz * dt; if (y < yc) y = yc; P.push([x, y, z]); }
    M.cr = corDe(T, foraDoCano(linha)); M.vel = cl(v0, 0.8, 3); cano(M, P, cl(r, 0.0025, 0.05), 0); return P[P.length - 1];
  }
  function chaoDe(o, y) { const m = E.eng && E.eng.mapData || {}, alt = +m.alturaPiso || 2.8; if (o && o.edificioId) return Math.floor((y + 0.05) / alt) * alt + 0.155; return (o && +o.piso || 0) * alt + 0.006; }
  function molha(x, y, z, q, linha) { const k = Math.round(x * 5) + '|' + Math.round(z * 5) + '|' + Math.round(y * 5); let p = E.pocas.get(k); if (!p) { if (E.pocas.size > 40) return; p = { x, y, z, r: 0.05 }; E.pocas.set(k, p); } p.tk = E.t; p.q = q; p.linha = linha || 'fria'; p.max = cl(0.35 + Math.sqrt(q) * 0.75, 0.35, 1.3); }

  function refazer(eng) {
    const T = eng.THREE, R = A.rede(), Mn = E.mn, Mx = E.mx, cam = V3()._camera, raio = cl(num(A.cfg().raio, 14), 4, 60); Mn.zera(); Mx.zera(); E.anda = false; E.perto = []; if (!R || !cam) return;
    R.aps.forEach((a) => { const lim = a.def.longe || raio, h = Math.hypot(a.x - cam.x, a.z - cam.z) - Math.max(a.d.W, a.d.D) / 2; if (h < lim && (a.def.longe || Math.abs(a.y + Math.min(2, a.d.H / 2) - cam.y) < 6)) E.perto.push(a); });
    const mx = modoX(), alvo = mx === 'mira' ? alvoAgora() : null, S = alvo ? conjunto(alvo) : null; E.alvo = alvo;
    E.perto.forEach((a) => { const v = aVista(a); compartimentos(Mn, T, a, !v); const j = +a.est.jato || 0, J = j > 1e-4 && (JATO[a.o.tipo] || (/^(ct-ha-caixa|reservatorio-agua|cisterna378)/.test(a.o.tipo) ? JLIMPA : null)); if (J) { const d = J(a), p = A.mundo(a, d[0]), o0 = A.mundo(a, [0, 0, 0]), w = A.mundo(a, d[1]), n = [w[0] - o0[0], w[1] - o0[1], w[2] - o0[2]], ln = Math.hypot(n[0], n[1], n[2]) || 1, un = n.map((q) => q / ln), yc = chaoDe(a.o, a.y); const f = arco(Mn, T, p, un, d[3] ? j / 2 : j, d[2], a.lista[0].s.linha || 'fria', yc); if (d[3]) { const p2 = A.mundo(a, [-d[0][0], d[0][1], d[0][2]]); arco(Mn, T, p2, [-un[0], un[1], -un[2]], j / 2, d[2], 'incendio', yc); } if (!/filtro|solar/.test(a.o.tipo)) molha(f[0], f[1] + 0.004, f[2], j, a.lista[0].s.linha); E.anda = true; } });
    (R.livres || []).forEach((l) => { if (!(l.q > 1e-4) || Math.hypot(l.w[0] - cam.x, l.w[2] - cam.z) > raio) return; const r = l.jato ? 0.006 : A.diam(l.dn) / 2 * cl(Math.sqrt(l.q / A.vazaoCano(l.dn)), 0.25, 0.9), f = arco(Mn, T, l.w, l.n, l.q, r, l.linha, chaoDe(null, l.w[1]) > l.w[1] ? l.w[1] - 1 : piso(l.w)); molha(f[0], f[1] + 0.004, f[2], l.q, l.linha); E.anda = true; });
    E.pocas.forEach((p) => { Mn.cr = corDe(T, foraDoCano(p.linha)); Mn.vel = 0; if (p.r > 0.03) disco(Mn, p.x, p.y, p.z, p.r); });
    /* por dentro das paredes */
    if (mx === 'perto') { E.perto.forEach((a) => { if (!aVista(a) && !a.def.longe) compartimentos(Mx, T, a, false); }); let k = 0; R.canos.forEach((c) => { if (k > 500) return; const s = c.pc.ps; if (Math.hypot(s.x - cam.x, s.z - cam.z) < raio && Math.abs(s.y - cam.y) < 5) { k++; dentroDoCano(Mx, T, c); if (c.vaz > 1e-4) E.anda = true; } }); R.tubos.forEach((t) => { const p = t.P[0]; if (p && Math.hypot(p.x - cam.x, p.z - cam.z) < raio + 6 && Math.abs(p.y - cam.y) < 9) { noColetor(Mx, T, t); if (t.vaz > 1e-4) E.anda = true; } }); }
    else if (S) { S.aps.forEach((a) => { if (!aVista(a)) compartimentos(Mx, T, a, false); }); S.canos.forEach((c) => { const s = c.pc.ps; if (Math.hypot(s.x - cam.x, s.z - cam.z) < raio + 4) { dentroDoCano(Mx, T, c); if (c.vaz > 1e-4) E.anda = true; } }); S.tubos.forEach((t) => { noColetor(Mx, T, t); if (t.vaz > 1e-4) E.anda = true; }); }
  }
  const piso = (w) => { const m = E.eng && E.eng.mapData || {}, alt = +m.alturaPiso || 2.8; return w[1] < 0.02 ? w[1] - 0.6 : Math.max(0.006, Math.floor((w[1] - 0.02) / alt) * alt + (E.predio ? 0.155 : 0.006)); };

  /* ═════════════ mira ═════════════ */
  function alvoAgora() { const m = E.mira; if (m && E.t - m.t < 0.7) return m.id; const V = V3(), s = V && V._selectedObjectId; if (s && ehAgua(s)) return s; return null; }
  const ehAgua = (id) => { const R = A.rede(); return !!(R && (R.ap.has(id) || R.canos.has(id) || R.tubos.has(id))); };
  function conjunto(id) { const R = A.rede(); if (E.conj && E.conj.id === id && E.conj.R === R && E.conj.v === R.verH) return E.conj.S; E.conj = { id, R, v: R.verH, S: redeDe(id) }; return E.conj.S; }
  /* letreiro com os litros do que está na mira */
  let LET = null; const fm = (v, c) => (v < 1000 ? v.toLocaleString('pt-BR', { maximumFractionDigits: c == null ? (v < 10 ? 2 : v < 100 ? 1 : 0) : c }) + ' L' : v < 1e6 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' m³' : v < 1e9 ? (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil m³' : (v / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' milhões de m³');
  const vz = (q) => { const l = Math.abs(q) * 60; return l >= 600 ? (Math.abs(q)).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' L/s' : l.toLocaleString('pt-BR', { maximumFractionDigits: l < 10 ? 1 : 0 }) + ' L/min'; };
  const linhaTxt = (n) => { const v = n.vaz || 0, e = Math.abs(v) < 1e-4 ? '' : v > 0 ? ', enchendo ' + vz(v) : ', saindo ' + vz(v); return n.s.rot.charAt(0).toUpperCase() + n.s.rot.slice(1) + ': ' + fm(n.q) + ' de ' + fm(n.V) + ' (' + Math.round(cl(n.q / n.V, 0, 1) * 100) + ' %)' + e; };
  function textoDe(id) {
    const R = A.rede(), a = R && R.ap.get(id); if (a) { const L = a.lista.filter((n) => n.V > 0.045).slice(0, 5).map(linhaTxt); if (a.def.bomba) L.unshift(a.est.ligada ? 'Bomba ligada' + (a.est.vazao || a.est.vazaoE ? ': ' + vz((a.est.vazao || 0) + (a.est.vazaoE || 0)) : ', esperando pedido de água') : 'Bomba parada'); if (a.seca.fria || a.seca.entra) L.push('🚱 Pediu água e não chegou'); if (R.transborda.has(a)) L.push('⚠️ Transbordando'); const pq = window.AguaPorque380 && AguaPorque380.porque(id); if (pq) { const i = L.indexOf('🚱 Pediu água e não chegou'); if (i >= 0) L.splice(i, 1); L.push((pq.chega ? '🚱 Não chega água: ' : '🚱 Não sai água: ') + pq.t); } return L; }
    const c = R && (R.canos.get(id) || R.tubos.get(id)); if (!c) return []; const li = A.LINHA[c.linha] || A.LINHA.fria, fechado = c.pc && /^registro|ponto_agua/.test(A.papel(c.pc)) && !A.API.aberto(c.pc.o, 'registro364', !/ponto_agua/.test(A.papel(c.pc)) && !(c.pc.f && c.pc.f.fechado378));
    return [li.rot.charAt(0).toUpperCase() + li.rot.slice(1) + ' (cano ' + (H() && H().rotDN && H().DN[c.dn] ? H().rotDN(c.dn) : 'DN ' + c.dn) + '): ' + fm(c.q) + ' de ' + fm(c.V) + (c.vaz > 1e-4 ? ', passando ' + vz(c.vaz) : c.q > c.V * 0.02 ? ', parada' : ', vazio') + (fechado ? ' · fechado' : '')].concat(c.pc && window.AguaPorque380 && AguaPorque380.linha(id) || []);   /* [380ª V8] o motivo de não sair água */
  }
  function letreiro() {
    const V = V3(), id = A.cfg().rotulos === false ? null : E.alvo || (modoX() !== 'mira' ? alvoAgora() : null), L = id ? textoDe(id) : [], cont = V && V._container; if (!L.length || !cont) { if (LET && LET.style.display !== 'none') { LET.style.display = 'none'; LET._t = ''; } return; }
    if (!LET || !LET.isConnected || LET.parentNode !== cont) { LET = document.createElement('div'); LET.id = 'agua378-letreiro'; LET.setAttribute('role', 'status'); LET.style.cssText = 'position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);max-width:min(560px,92%);padding:6px 11px;border-radius:9px;background:rgba(9,20,33,.86);color:#e6f2fb;font:600 12.5px/1.45 system-ui;pointer-events:none;z-index:6;text-align:left;border:1px solid rgba(96,180,240,.38);white-space:normal'; cont.appendChild(LET); LET._t = ''; }
    const t = L.join('\n'); if (LET._t !== t) { LET._t = t; LET.textContent = ''; L.forEach((x, i) => { const d = document.createElement('div'); d.textContent = (i ? '' : '💧 ') + x; if (i) d.style.fontWeight = '500'; LET.appendChild(d); }); } if (LET.style.display !== 'block') LET.style.display = 'block';
  }

  /* ═════════════ caixas enterradas: tampa e buraco no chão ═════════════ */
  /* CAUSA de não se ver a água nelas: o piso é uma placa inteira que passa por cima. O vão da tampa vira um "visor" no nível do piso: o material dele
     acompanha o raio do olhar para dentro do poço e mostra a parede, o fundo ou a água que esse raio encontra. Não precisa furar o piso, e o que está na
     frente do vão (uma pessoa, um móvel) continua cobrindo como deve. */
  const C1 = 0x9b9a95, C2 = 0x8f8d86;
  const BUR = {
    caixa_inspecao: (o) => ({ v: { w: 0.6, d: 0.6 }, y: 0.004, p: { w: 0.6, d: 0.6, y0: Math.min(-0.4, fundo(o, -0.8) - 0.1), y1: 0 }, cor: C1, c: 'agua' }), caixa_gordura: (o) => ({ v: { r: 0.28 }, y: 0.004, p: { r: 0.28, y0: Math.min(-0.4, fundo(o, -0.7) - 0.1), y1: 0 }, cor: C1, c: 'agua' }),
    fossa_septica: () => ({ v: { r: 0.3 }, y: 0.004, p: { r: 0.74, y0: -1.85, y1: -0.1 }, cor: C2, c: 'agua' }), filtro_anaerobio: () => ({ v: { r: 0.3 }, y: 0.004, p: { r: 0.74, y0: -1.85, y1: -0.1 }, cor: C2, c: 'agua' }), biodigestor: () => ({ v: { r: 0.205 }, y: 0.158, p: { r: 0.56, y0: -1.95, y1: -0.05 }, cor: 0x2c6aa0, c: 'agua' }), rede_publica: () => ({ v: { r: 0.3 }, y: 0.004, p: { r: 0.49, y0: -1.65, y1: -0.1 }, cor: C2, c: 'agua' }),
    'tampa-bueiro': (o, k) => (/quadrada/.test(k) ? { v: { w: 0.56, d: 0.56 }, y: k === 'grelha_quadrada' ? 0.0025 : 0.004, p: { w: 0.56, d: 0.56, y0: -0.97, y1: 0 }, cor: C2, c: 'poco', sempre: k === 'grelha_quadrada' } : { v: { r: 0.29 }, y: 0.004, p: { r: 0.52, y0: -1.68, y1: -0.25 }, cor: C2, c: 'poco' }), cisterna378: (o, k) => (k === 'enterrada_5000' ? { v: { r: 0.33 }, y: 0.02, p: { r: 1.105, y0: -1.785, y1: -0.35 }, cor: 0x2b6cb0, c: 'agua' } : null),
    'grelha-canaleta368': (o, k, d) => canaleta(d, Math.max(0.08, Math.min(d.W, d.D) - 0.02)), 'cantoneira-canaleta368': (o, k, d) => canaleta(d, 0.12),
  };
  const canaleta = (d, b) => { const L = Math.max(d.W, d.D) - 0.01, X = d.W >= d.D, v = X ? { w: L, d: b } : { w: b, d: L }; return { v, y: 0.003, p: Object.assign({ y0: -0.18, y1: 0 }, v), cor: 0x77756e, c: 'canal', sempre: true }; };
  const fundo = (o, p) => { const f = o.esgoto && Number.isFinite(+o.esgoto.fundo) ? +o.esgoto.fundo : p; return Math.min(-0.25, f); };
  const VF = '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vP; varying vec3 vO;\nvoid main(){ vP = position; vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}';
  const FF = '#include <common>\n#include <clipping_planes_pars_fragment>\nuniform vec3 uB; uniform vec3 uM; uniform vec3 uY; uniform vec3 uC; uniform vec3 uL; uniform float uT; varying vec3 vP; varying vec3 vO;\n/* até a parede: R = (raio, meia largura, meia profundidade); raio 0 = caixa retangular */\nfloat ate(vec3 o, vec3 d, vec3 R){ if (R.x > 0.0) { float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - R.x * R.x; return a < 1e-8 ? 1e6 : (-b + sqrt(max(0.0, b * b - a * c))) / a; } vec2 s = vec2(d.x < 0.0 ? -1.0 : 1.0, d.z < 0.0 ? -1.0 : 1.0), m = max(abs(d.xz), vec2(1e-6)); vec2 t = (R.yz - s * o.xz) / m; return min(t.x, t.y); }\nfloat lado(vec3 p, vec3 R){ return R.x > 0.0 ? 0.58 + 0.34 * abs(p.z / max(length(p.xz), 0.01)) : (R.y - abs(p.x) < R.z - abs(p.z) ? 0.9 : 0.68); }\nvoid main(){\n#include <clipping_planes_fragment>\nvec3 d = normalize(vP - vO); if (d.y > -0.002) discard; vec3 o = vP; float h = -uY.x, t1 = uY.y / d.y, tb = ate(o, d, uB); vec3 c; float y;\nif (tb < t1) { vec3 p = o + d * tb; y = p.y; c = uC * lado(p, uB) * 1.04; }\nelse { float tp = ate(o, d, uM), tf = uY.x / d.y, ta = uY.z > uY.x + 0.002 ? uY.z / d.y : 1e6; if (ta < tp && ta < tf) { vec3 p = o + d * ta; float r = sin(p.x * 21.0 + uT * 1.9) * sin(p.z * 18.0 - uT * 1.5), k = 1.0 + d.y; y = p.y * 0.35; c = uL * (0.92 + 0.07 * r) + vec3(0.22, 0.27, 0.31) * k * k * (0.7 + 0.3 * r); } else if (tf < tp) { y = uY.x; c = uC * 0.7; } else { vec3 p = o + d * tp; y = p.y; c = uC * lado(p, uM); if (p.y < uY.z) c = mix(c, uL, 0.6); } }\nc *= mix(1.0, 0.3, pow(clamp(-y / max(h, 0.8), 0.0, 1.0), 0.8)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}';
  function furo(eng, ap) {
    const T = eng.THREE, b = BUR[ap.o.tipo] && BUR[ap.o.tipo](ap.o, ap.k, ap.d); if (!b) return null; const v3 = (q) => (q.r ? new T.Vector3(q.r, q.r, q.r) : new T.Vector3(0, q.w / 2, q.d / 2)), geo = b.v.r ? new T.CircleGeometry(b.v.r, 32) : new T.PlaneGeometry(b.v.w, b.v.d); geo.rotateX(-Math.PI / 2);
    const m = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: VF, fragmentShader: FF, clipping: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { uB: { value: v3(b.v) }, uM: { value: v3(b.p) }, uY: { value: new T.Vector3(b.p.y0 - b.y, b.p.y1 - b.y, b.p.y0) }, uC: { value: new T.Color(b.cor) }, uL: { value: new T.Color(0x2f8fe0) }, uT: { value: 0 } } }));
    m.position.set(ap.x, ap.y + b.y, ap.z); m.rotation.y = ap.ry; m.renderOrder = 1; m.raycast = () => {}; m.userData.semPick = true; m.userData.semAssar = true; m.userData.manterTextura = true; m.userData.bur = b; m.name = 'agua378-vao'; nivelFuro(eng, m, ap); return m;
  }
  function nivelFuro(eng, m, ap) { const b = m.userData.bur, n = ap.comps[b.c] || ap.lista[0], u = m.material.uniforms; u.uY.value.z = n.q > n.V * 0.001 ? altura(n, cl(n.q / n.V, 0, 1)) - b.y : u.uY.value.x; const c = corDe(eng.THREE, n.s.linha || 'fria'); u.uL.value.setRGB(c[0], c[1], c[2]); }
  const soltaG = (g) => { if (g.parent) g.parent.remove(g); g.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); };
  function tampas(eng, dt) {
    const vivos = new Set(); E.perto.forEach((a) => { if (!BUR[a.o.tipo]) return; if (!enterrado(a)) return; const b0 = BUR[a.o.tipo](a.o, a.k, a.d), ab = b0.sempre || A.API.aberto(a.o, 'tampa378'); if (!ab && !E.tampas.has(a.id)) return; vivos.add(a.id);
      let f = E.buracos.get(a.id); if (ab && !f) { f = furo(eng, a); if (f) { E.g.add(f); E.buracos.set(a.id, f); } } if (f) f.material.uniforms.uT.value = E.uT;
      if (b0.sempre) return; if (a.o.tipo === 'cisterna378') { if (ab) E.tampas.set(a.id, { k: 1, ls: [] }); else { if (f) { soltaG(f); E.buracos.delete(a.id); } E.tampas.delete(a.id); } return; }
      let t = E.tampas.get(a.id); if (!t || !t.ls.length || !naCena(t.ls[0].m, eng.scene)) { const g = grupoDoObjeto(eng, a.id), ls = []; if (g) g.traverse((m) => { if (m.userData && (m.userData.parte === 'tampa' || m.userData.parte === 'tampa378')) ls.push({ m, x: m.userData._t378x == null ? (m.userData._t378x = m.position.x) : m.userData._t378x, y: m.userData._t378y == null ? (m.userData._t378y = m.position.y) : m.userData._t378y }); }); ls.forEach((q) => { try { if (window.Assador && Assador.soltarNo354) Assador.soltarNo354(eng, q.m, a.o); } catch (e) { /* ignora */ } q.m.matrixAutoUpdate = true; }); t = { k: t ? t.k : 0, ls }; E.tampas.set(a.id, t); }
      const alvo = ab ? 1 : 0; if (Math.abs(alvo - t.k) > 1e-4) { t.k += cl(alvo - t.k, -dt * 1.6, dt * 1.6); const k = t.k * t.k * (3 - 2 * t.k), larg = /inspecao|quadrada/.test(a.o.tipo + a.k) ? 0.74 : 0.68; t.ls.forEach((q) => { q.m.position.x = q.x + larg * cl(k * 1.4 - 0.4, 0, 1); q.m.position.y = q.y + 0.035 * cl(k * 3, 0, 1); q.m.updateMatrix(); }); }
      if (!ab && t.k <= 0.001) { if (f) { soltaG(f); E.buracos.delete(a.id); } E.tampas.delete(a.id); } });
    E.buracos.forEach((g, id) => { if (!vivos.has(id)) { soltaG(g); E.buracos.delete(id); E.tampas.delete(id); } });
  }
  const naCena = (n, c) => { let p = n; while (p) { if (p === c) return true; p = p.parent; } return false; };
  const GD = { eng: null, m: new Map() }; function grupoDoObjeto(eng, id) { if (GD.eng !== eng) { GD.eng = eng; GD.m.clear(); } let g = GD.m.get(id); if (g && naCena(g, eng.scene)) return g; g = null; const pk = (eng._pickMeshes || []).find((m) => m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === id); let p = pk; while (p && p.parent && p.parent !== eng._group && p.parent !== eng.scene) p = p.parent; g = p || null; if (g) GD.m.set(id, g); return g; }

  /* ═════════════ quadro ═════════════ */
  function largar() { if (!E.g) return; E.buracos.forEach(soltaG); E.buracos.clear(); E.tampas.clear(); if (E.g.parent) E.g.parent.remove(E.g); [E.on, E.ox].forEach((o) => { if (o) { o.geometry.dispose(); o.material.dispose(); } }); E.g = null; E.eng = null; E.conj = null; CORES.clear(); }
  function quadro(dt, view, eng) {
    eng = eng || (view && view._engine); if (!eng || !eng.scene || eng._estudio3d) return; const R = A.rede(); if (!R || R.vazia || A.cfg().ativo === false) { if (E.g) largar(); if (LET && LET.style.display !== 'none') LET.style.display = 'none'; return; }
    if (E.eng !== eng || !E.g || E.g.parent !== eng.scene) { largar(); const T = eng.THREE; E.eng = eng; E.g = new T.Group(); E.g.name = 'agua378'; E.g.userData.semAssar = true; E.mn = new Malha(); E.mx = new Malha(); E.on = malha3D(T, false); E.ox = malha3D(T, true); E.g.add(E.on, E.ox); eng.scene.add(E.g); E.sujo = true; E.ult = 0; E.predio = (R.map.objects || []).some((o) => o.edificioId); }
    dt = Math.min(0.1, dt || 0.016); E.t += dt; const cam = V3()._camera, andou = E.cx == null || Math.hypot(cam.x - E.cx, cam.z - E.cz, cam.y - E.cy) > 1.2, al = modoX() === 'mira' ? alvoAgora() : null;
    if (E.t - (E.ult || 0) > 0.18 && (E.sujo || andou || al !== E.alvo || E.pocas.size)) {
      E.ult = E.t; E.sujo = false; E.cx = cam.x; E.cy = cam.y; E.cz = cam.z; const p0 = E.tp || E.t, dp = E.t - p0; E.tp = E.t; E.pocas.forEach((p, k) => { if (p.tk != null && E.t - p.tk < 0.6) p.r += (p.max - p.r) * (1 - Math.exp(-dp * (0.12 + Math.sqrt(p.q || 0) * 0.5))); else { p.r -= dp * 0.05; if (p.r < 0.03) E.pocas.delete(k); } });
      refazer(eng); subir(eng.THREE, E.on, E.mn); subir(eng.THREE, E.ox, E.mx); E.buracos.forEach((f, id) => { const a = R.ap.get(id); if (a) nivelFuro(eng, f, a); }); letreiro();
    }
    if (E.on.visible || E.ox.visible) { E.uT += dt; E.on.material.uniforms.uT.value = E.uT; E.ox.material.uniforms.uT.value = E.uT; }
    tampas(eng, dt); const B = window.Bombas378; if (B) E.perto.forEach((a) => { if (/^(bomba-agua378|boia-caixa378)$/.test(a.o.tipo)) B.animar(a, dt); });
  }
  (function gancho(n) { const Q = window.EnvironmentTimeSystem; if (!Q || !Q.porQuadro) { if (n < 200) setTimeout(() => gancho(n + 1), 300); return; } if (Q._agua378) return; Q._agua378 = true; Q.porQuadro.push((dt, view, eng) => quadro(dt, view, eng)); })(0);
  A.ouvir(() => { E.sujo = true; pedir2D(); });

  /* ═════════════ tecla E: o que cada peça de água oferece ═════════════ */
  (function teclas(n) {
    const I = window.Interacao; if (!I || !I.registrar) { if (n < 200) setTimeout(() => teclas(n + 1), 300); return; }
    let ch = null, L = []; const lista = (m) => { const o = m && m.obj; if (!o || A.cfg().ativo === false) return []; if (ch && ch.id === o.id && performance.now() - ch.t < 60) return L; ch = { id: o.id, t: performance.now() }; L = []; if (!ehAgua(o.id)) return L; E.mira = { id: o.id, t: E.t }; const a = A.ap(o); if (a && a.def.acoes) { try { L = a.def.acoes(a, m) || []; } catch (e) { L = []; } } if (window.Agua378Janela && (a ? a.def.tanque || a.def.bomba || a.def.esgoto || a.def.longe : A.rede().canos.has(o.id))) L = L.concat([{ rot: 'água e esgoto (níveis, registros e bombas)', ex: () => Agua378Janela.abrir(o.id) }]); return L; };
    for (let i = 0; i < 6; i++) I.registrar({ id: 'agua378:' + i, prioridade: 1 - i * 0.05, alvo(m) { const q = lista(m)[i]; return q ? { rotulo: q.rot, executar: q.ex } : null; } });
  })(0);

  /* ═════════════ planta 2D: água por cima do mapa, num quadro próprio (o mapa não é redesenhado) ═════════════ */
  const D = { cv: null, tk: 0, off: 0 };
  function pedir2D() { const M = window.MapView, r = M && M._renderer; if (!r || !r.canvas || !r.canvas.isConnected || document.body.classList.contains('view3d-aberto') || A.cfg().d2 === false) { if (D.cv && D.cv.style.display !== 'none') D.cv.style.display = 'none'; return; } if (!D.tk) D.tk = requestAnimationFrame(() => { D.tk = 0; try { pintar2D(r); } catch (e) { console.warn('[Agua378 2D]', e); } }); }
  function pintar2D(R2) {
    const R = A.rede(), M = window.MapView; if (!R || R.vazia || !M || R.map !== M._map || A.cfg().ativo === false || A.cfg().d2 === false) { if (D.cv) D.cv.style.display = 'none'; return; }
    const base = R2.canvas, w = base.clientWidth, h = base.clientHeight, dpr = Math.min(1.5, window.devicePixelRatio || 1); if (!D.cv || !D.cv.isConnected || D.cv._pai !== base) { if (D.cv) D.cv.remove(); D.cv = document.createElement('canvas'); D.cv.id = 'agua378-2d'; D.cv._pai = base; D.cv.style.cssText = 'position:absolute;pointer-events:none;z-index:1'; base.parentNode.insertBefore(D.cv, base.nextSibling); }
    const cv = D.cv, W = Math.round(w * dpr), Hh = Math.round(h * dpr); if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; cv.style.width = w + 'px'; cv.style.height = h + 'px'; } if (cv.style.left !== base.offsetLeft + 'px') cv.style.left = base.offsetLeft + 'px'; if (cv.style.top !== base.offsetTop + 'px') cv.style.top = base.offsetTop + 'px'; if (cv.style.display !== 'block') cv.style.display = 'block';
    const g = cv.getContext('2d'), z = R2.view.zoom || 1; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); if (z < 6) return; const vis = (o) => (R2._pisoVisible ? R2._pisoVisible(o) : true), S = (x, y) => R2.worldToScreen(x, y), fora = (s, m) => s.x < -m || s.y < -m || s.x > w + m || s.y > h + m; D.off = (performance.now() / 1000) % 1000; g.lineCap = 'round'; g.lineJoin = 'round';
    const hex = (l) => '#' + ('00000' + (A.LINHA[l] || A.LINHA.fria).cor.toString(16)).slice(-6), risco = (P, l, dn, q, V, vaz) => { const s = P.map((p) => S(p[0], p[2])); if (s.every((p) => fora(p, 40))) return; const lg = Math.max(1.4, A.diam(dn) * z * 0.8); g.strokeStyle = hex(l); g.globalAlpha = 0.25 + 0.65 * cl(q / V, 0, 1); g.lineWidth = lg; g.setLineDash([]); g.beginPath(); s.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); if (vaz > 1e-4) { g.globalAlpha = 0.95; g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, lg * 0.45); g.setLineDash([6, 9]); g.lineDashOffset = -D.off * 26; g.beginPath(); s.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); } };
    R.canos.forEach((c) => { if ((c.q < c.V * 0.01 && c.vaz < 1e-4) || !vis(c.pc.o)) return; const ent = c.ent && c.ent.w; passaTubo(c).forEach((P0) => { let P = P0; if (ent && P.length > 1 && d2(P[P.length - 1], ent) < d2(P[0], ent)) P = P.slice().reverse(); risco(P, c.linha, c.dn, c.q, c.V, c.vaz); }); });
    R.tubos.forEach((t) => { if (t.q < 0.01 || !vis(t.o)) return; risco(t.P.map((p) => [p.x, p.y, p.z]), 'esgoto', t.dn, Math.max(t.q / t.V, 0.3), 1, t.vaz); }); g.setLineDash([]); g.globalAlpha = 1;
    /* nível: barra ao lado de cada compartimento grande e de cada caixa; a porcentagem aparece com o zoom */
    if (z >= 22) R.aps.forEach((a) => { if (!vis(a.o)) return; const s = S(a.x, a.z); if (fora(s, 60)) return; const L = a.lista.filter((n) => !n.s.fixo && n.V > 0.3); if (!L.length || (!a.def.tanque && !a.def.esgoto && L.every((n) => n.q < n.V * 0.02 && Math.abs(n.vaz) < 1e-4))) return; const hb = cl(z * 0.32, 12, 34), wb = cl(z * 0.06, 4, 7), y = s.y - hb / 2; let x = s.x + Math.min(a.d.W, a.d.D) * z / 2 * 0.72; L.slice(0, 4).forEach((n) => { const f = cl(n.q / n.V, 0, 1); g.fillStyle = 'rgba(6,14,24,.82)'; g.fillRect(x - 1, y - 1, wb + 2, hb + 2); g.fillStyle = hex(n.s.linha || 'fria'); g.fillRect(x, y + hb * (1 - f), wb, hb * f); g.strokeStyle = 'rgba(226,240,252,.7)'; g.lineWidth = 1; g.strokeRect(x - 0.5, y - 0.5, wb + 1, hb + 1); x += wb + 4; }); if (z >= 46 && A.cfg().rotulos !== false) { g.font = '600 10.5px system-ui'; g.textBaseline = 'middle'; const t = Math.round(L[0].q / L[0].V * 100) + ' %'; const m = g.measureText(t).width; g.fillStyle = 'rgba(6,14,24,.82)'; g.fillRect(x, s.y - 8, m + 8, 16); g.fillStyle = '#e6f2fb'; g.fillText(t, x + 4, s.y + 0.5); } });
    if (R.andou > 1e-6 && !document.hidden) { clearTimeout(D.to); D.to = setTimeout(pedir2D, 90); }
  }
  (function gancho2D(k) { const C = window.Map2DRenderer; if (!C || !C.prototype || !C.prototype._renderFrame) { if (k < 200) setTimeout(() => gancho2D(k + 1), 300); return; } if (C.prototype._agua378) return; C.prototype._agua378 = true; const r0 = C.prototype._renderFrame; C.prototype._renderFrame = function () { const r = r0.apply(this, arguments); try { if (window.MapView && MapView._renderer === this && A.rede() && !A.rede().vazia) pintar2D(this); } catch (e) { /* nunca atrapalha o mapa */ } return r; }; })(0);

  window.Agua378Cena = { E, altura, tabela, redeDe, refazer, quadro, textoDe, modoX, fm, vz, linhaTxt, pedir2D, BUR, aVista, mirar: (id) => { E.mira = id ? { id, t: E.t } : null; E.sujo = true; } };
})();
