/* ============================================================================================================================================
 * js/mini-tres-375.js — [375ª rodada, lote D] DESENHISTA 3D MÍNIMO EM CANVAS 2D (window.MiniTres375)
 *
 * Pedido (verbatim): "Nas 'configurações 3D', na seção '⚡ Desempenho e renderização', cada uma das 3 janelas que há ali deve ser possível
 * 'Exportar páginas' ou duas ou apenas uma delas."
 *
 * Por que existe: o 🖼️ Simulador do corte desenha com o three.js, que em file:/// o app não consegue ler do disco para pôr na página exportada
 * (e pesaria ~700 KB). Este arquivo tem só as peças que o simulador usa, com os mesmos nomes do three.js, e pinta do fundo para a frente num
 * canvas 2D. NÃO é usado no app: vai apenas dentro da página exportada (o código sai de MiniTres375.codigo()).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function moduloMiniTres() {
  'use strict';
  if (window.MiniTres375) return;
  class Vector2 { constructor(x, y) { this.x = x || 0; this.y = y || 0; } }
  class Vector3 {
    constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    project(c) { const b = c._base(), dx = this.x - c.position.x, dy = this.y - c.position.y, dz = this.z - c.position.z, vx = dx * b.r[0] + dy * b.r[1] + dz * b.r[2], vy = dx * b.u[0] + dy * b.u[1] + dz * b.u[2], vz = dx * b.f[0] + dy * b.f[1] + dz * b.f[2]; const p = c._proj(vx, vy, vz); this.x = p[0]; this.y = p[1]; this.z = vz < c.near ? 2 : 0; return this; }
  }
  class Color {
    constructor(h) { if (h instanceof Color) { this.r = h.r; this.g = h.g; this.b = h.b; } else { h = h || 0; this.r = (h >> 16 & 255) / 255; this.g = (h >> 8 & 255) / 255; this.b = (h & 255) / 255; } }
    getHex() { return Math.round(this.r * 255) << 16 | Math.round(this.g * 255) << 8 | Math.round(this.b * 255); }
    lerp(c, t) { this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t; this.b += (c.b - this.b) * t; return this; }
  }
  class Object3D { constructor() { this.position = new Vector3(); this.rotation = { x: 0, y: 0, z: 0 }; this.scale = new Vector3(1, 1, 1); this.up = new Vector3(0, 1, 0); this.children = []; this.renderOrder = 0; } add(o) { this.children.push(o); return this; } traverse(f) { f(this); this.children.forEach((c) => c.traverse(f)); } }
  class Scene extends Object3D {}
  class Luz extends Object3D { constructor() { super(); this.luz = true; } }
  /* geometria = polígonos (faces) e/ou uma lista de pontos (linhas) */
  class BufferGeometry { constructor() { this.faces = []; this.pts = []; } setAttribute(n, a) { if (n === 'position') { this.pts = []; for (let i = 0; i < a.a.length; i += 3) this.pts.push([a.a[i], a.a[i + 1], a.a[i + 2]]); } return this; } setFromPoints(p) { this.pts = p.map((v) => [v.x, v.y, v.z || 0]); return this; } dispose() {} }
  class Float32BufferAttribute { constructor(a) { this.a = a; } }
  class PlaneGeometry extends BufferGeometry { constructor(w, h) { super(); const a = w / 2, b = h / 2; this.faces = [[[-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0]]]; } }
  class BoxGeometry extends BufferGeometry { constructor(w, h, d) { super(); const a = w / 2, b = h / 2, c = d / 2, v = (x, y, z) => [x * a, y * b, z * c]; this.faces = [[v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1)], [v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1)], [v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)], [v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)], [v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1)]]; this.arestas = []; [-1, 1].forEach((s) => [-1, 1].forEach((t) => this.arestas.push(v(-1, s, t), v(1, s, t), v(s, -1, t), v(s, 1, t), v(s, t, -1), v(s, t, 1)))); } }
  class CylinderGeometry extends BufferGeometry { constructor(rt, rb, h, n) { super(); const T = [], B = [], b = h / 2; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; T.push([Math.sin(a) * rt, b, Math.cos(a) * rt]); B.push([Math.sin(a) * rb, -b, Math.cos(a) * rb]); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.faces.push([B[i], B[j], T[j], T[i]]); } this.faces.push(T); } }
  class RingGeometry extends BufferGeometry { constructor(a, b, n) { super(); for (let i = 0; i < n; i++) { const p = i / n * Math.PI * 2, q = (i + 1) / n * Math.PI * 2, c = (r, t) => [Math.cos(t) * r, Math.sin(t) * r, 0]; this.faces.push([c(a, p), c(b, p), c(b, q), c(a, q)]); } } }
  class Shape { constructor(p) { this.p = p; } }
  class ShapeGeometry extends BufferGeometry { constructor(s) { super(); this.faces = [s.p.map((v) => [v.x, v.y, 0])]; } }
  class EdgesGeometry extends BufferGeometry { constructor(g) { super(); this.pts = g.arestas || []; } }
  class Material { constructor(o) { Object.assign(this, { opacity: 1 }, o || {}); this.c = new Color(this.color); } dispose() {} }
  class MeshBasicMaterial extends Material {} class LineBasicMaterial extends Material {} class LineDashedMaterial extends Material { constructor(o) { super(o); this.traco = true; } }
  class MeshLambertMaterial extends Material { constructor(o) { super(o); this.luz = true; } }
  class Peca extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } computeLineDistances() { return this; }
    mundo(p) { const s = this.scale, R = this.rotation, t = this.position; let x = p[0] * s.x, y = p[1] * s.y, z = p[2] * s.z, a, b; if (R.x) { const c = Math.cos(R.x), n = Math.sin(R.x); a = y * c - z * n; b = y * n + z * c; y = a; z = b; } if (R.y) { const c = Math.cos(R.y), n = Math.sin(R.y); a = x * c + z * n; b = -x * n + z * c; x = a; z = b; } return [x + t.x, y + t.y, z + t.z]; } }
  class Mesh extends Peca {} class Line extends Peca { constructor(g, m) { super(g, m); this.modo = 'fio'; } } class LineLoop extends Peca { constructor(g, m) { super(g, m); this.modo = 'laco'; } } class LineSegments extends Peca { constructor(g, m) { super(g, m); this.modo = 'pares'; } }
  class Camera extends Object3D {
    lookAt(x, y, z) { if (typeof x === 'object') { z = x.z; y = x.y; x = x.x; } this.alvo = [x, y, z]; this._b = null; }
    _base() { if (this._b) return this._b; const n = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], p = this.position, f = n([this.alvo[0] - p.x, this.alvo[1] - p.y, this.alvo[2] - p.z]), r = n(x(f, [this.up.x, this.up.y, this.up.z])); return (this._b = { f, r, u: x(r, f) }); }
  }
  class PerspectiveCamera extends Camera { constructor(fov, asp, near, far) { super(); this.near = near; this.far = far; this.k = 1 / Math.tan(fov * Math.PI / 360); this.asp = asp; } _proj(x, y, z) { z = Math.max(z, 1e-4); return [x / z * this.k / this.asp, y / z * this.k]; } }
  class OrthographicCamera extends Camera { constructor(l, r, t, b, near, far) { super(); this.near = near; this.far = far; this.w = (r - l) / 2; this.h = (t - b) / 2; this.orto = true; } _proj(x, y) { return [x / this.w, y / this.h]; } }
  class WebGLRenderer {
    constructor() { this.domElement = document.createElement('canvas'); this.g = this.domElement.getContext('2d'); this.pr = 1; this.fundo = '#000'; }
    setPixelRatio(p) { this.pr = p; } setClearColor(c) { this.fundo = '#' + new Color(c).getHex().toString(16).padStart(6, '0'); } dispose() {}
    setSize(w, h) { const c = this.domElement, W = Math.round(w * this.pr), H = Math.round(h * this.pr); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } }
    render(cena, cam) {
      const g = this.g, W = this.domElement.width, H = this.domElement.height, b = cam._base(), L = [], pos = cam.position, N = cam.near, luz = [-0.35, 0.92, -0.2];
      const V = (p) => { const x = p[0] - pos.x, y = p[1] - pos.y, z = p[2] - pos.z; return [x * b.r[0] + y * b.r[1] + z * b.r[2], x * b.u[0] + y * b.u[1] + z * b.u[2], x * b.f[0] + y * b.f[1] + z * b.f[2]]; };
      const S = (v) => { const p = cam._proj(v[0], v[1], v[2]); return [(p[0] + 1) / 2 * W, (1 - p[1]) / 2 * H]; };
      const corta = (P) => { const o = []; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], a = A[2] >= N, c = B[2] >= N; if (a) o.push(A); if (a !== c) { const t = (N - A[2]) / (B[2] - A[2]); o.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, N]); } } return o; };
      const cor = (m, k) => 'rgba(' + [m.c.r, m.c.g, m.c.b].map((x) => Math.round(Math.min(1, x * k) * 255)).join(',') + ',' + (m.transparent ? m.opacity : 1) + ')';
      cena.children.forEach((o, i) => {
        if (o.luz) return; const m = o.material, chao = !m.luz;   /* o que é desenho no chão vem antes, na altura dele; as caixas depois, da mais longe para a mais perto */
        if (o.modo) { const P = o.geometry.pts.map((p) => V(o.mundo(p))), seg = []; if (o.modo === 'pares') for (let k = 0; k + 1 < P.length; k += 2) seg.push([P[k], P[k + 1]]); else { for (let k = 0; k + 1 < P.length; k++) seg.push([P[k], P[k + 1]]); if (o.modo === 'laco') seg.push([P[P.length - 1], P[0]]); } L.push({ ord: o.renderOrder, chao: true, y: o.geometry.pts.length ? o.geometry.pts[0][1] + o.position.y + 0.001 : 0, i, seg, m }); return; }
        o.geometry.faces.forEach((f) => { const M = f.map((p) => o.mundo(p)); let k = 1; if (m.luz) { const u = [M[1][0] - M[0][0], M[1][1] - M[0][1], M[1][2] - M[0][2]], w = [M[2][0] - M[0][0], M[2][1] - M[0][1], M[2][2] - M[0][2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l); const frente = cam.orto ? n[0] * b.f[0] + n[1] * b.f[1] + n[2] * b.f[2] : n[0] * (M[0][0] - pos.x) + n[1] * (M[0][1] - pos.y) + n[2] * (M[0][2] - pos.z); if (frente >= 0) return; k = 0.5 + 0.5 * Math.max(0, n[0] * luz[0] + n[1] * luz[1] + n[2] * luz[2]) + 0.12 * Math.abs(n[0]); }
          const P = corta(M.map(V)); if (P.length < 3) return; const z = P.reduce((s, p) => s + p[2], 0) / P.length; if (m.luz && z > cam.far) return; L.push({ ord: o.renderOrder, chao, y: o.position.y, z, i, P, m, k }); });
      });
      L.sort((a, c) => (a.ord - c.ord) || (c.chao - a.chao) || (a.chao ? (a.y - c.y) || (a.i - c.i) : c.z - a.z));
      g.fillStyle = this.fundo; g.fillRect(0, 0, W, H); g.lineWidth = this.pr;
      L.forEach((q) => { g.setLineDash(q.m.traco ? [5 * this.pr, 4 * this.pr] : []); g.beginPath();
        if (q.seg) { q.seg.forEach(([A, B]) => { if (A[2] < N && B[2] < N) return; if (A[2] < N || B[2] < N) { const t = (N - A[2]) / (B[2] - A[2]), C = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, N]; if (A[2] < N) A = C; else B = C; } const p = S(A), r = S(B); g.moveTo(p[0], p[1]); g.lineTo(r[0], r[1]); }); g.strokeStyle = cor(q.m, 1); g.stroke(); return; }
        q.P.forEach((v, i) => { const p = S(v); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fillStyle = cor(q.m, q.k); g.fill(); });
      g.setLineDash([]);
    }
  }
  window.MiniTres375 = { Vector2, Vector3, Color, Scene, Mesh, Line, LineLoop, LineSegments, BufferGeometry, Float32BufferAttribute, PlaneGeometry, BoxGeometry, CylinderGeometry, RingGeometry, Shape, ShapeGeometry, EdgesGeometry, MeshBasicMaterial, MeshLambertMaterial, LineBasicMaterial, LineDashedMaterial, AmbientLight: Luz, DirectionalLight: Luz, PerspectiveCamera, OrthographicCamera, WebGLRenderer, DoubleSide: 2, codigo: () => moduloMiniTres.toString() };
})();
