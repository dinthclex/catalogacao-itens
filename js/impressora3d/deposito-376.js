/* js/impressora3d/deposito-376.js — [376ª] O MATERIAL DEPOSITADO (window.Deposito376)
 *
 * Pedido: "o que já foi depositado, fica com aspecto de camadas nas superfícies externas e é possível ver o interior, mesmo com os suportes".
 * Transforma um percurso (fatiador-376.js ou arquivo .gcode/.x3g) em cordões com o formato de losango achatado, um sobre o outro: a superfície de fora fica
 * com as camadas de verdade, e um corte mostra paredes, preenchimento e suportes. São três malhas (casca, miolo e suporte), cada uma desenhada só até o
 * ponto em que o bico está, sem refazer geometria. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const CAT = [-1, 0, 1, 1, 1, 2, 0];   /* tipo do trecho → malha */
  const COR_TIPO = [0, 0xf2913d, 0xf5d04c, 0xb0483a, 0x9a5fc9, 0x5fb56a, 0x5aa9d6];
  const NOMES = ['Deslocamento', 'Parede de fora', 'Parede de dentro', 'Preenchimento', 'Camada cheia', 'Suporte', 'Aba e purga'];
  function criar(p, o) {
    const T = window.THREE; o = Object.assign({ cor: 0xe8762c, corSuporte: 0xd9d4c4, completo: true, limite: 900000 }, o || {}); const n = p.n, w = p.larg || 0.45, G = new T.Group(); G.rotation.x = -Math.PI / 2; G.scale.setScalar(0.001); const malhas = [];
    let tr = 0; for (let i = 0; i < n; i++) if (p.tp[i]) tr++; const baixo = o.completo && tr * 8 < o.limite;   /* face de baixo dos cordões só enquanto couber */
    const altDe = new Float32Array(n); for (let c = 0; c + 1 < p.cam.length; c++) for (let i = p.cam[c]; i < p.cam[c + 1]; i++) altDe[i] = p.alt[c];
    for (let c = 0; c < 3; c++) {
      let np = 0, ns = 0; for (let i = 1; i < n; i++) if (CAT[p.tp[i]] === c) { ns++; np++; if (CAT[p.tp[i - 1]] !== c || p.tp[i - 1] !== p.tp[i]) np++; } const ini = new Uint32Array(n + 1); if (!ns) { for (let i = 0; i <= n; i++) ini[i] = 0; malhas.push({ m: null, ini }); continue; }
      const V = new Float32Array(np * 12), N = new Int8Array(np * 12), I = new Uint32Array(ns * (baixo ? 24 : 12)), tipo = new Uint8Array(np), ferr = new Uint8Array(np); let v = 0, q = 0, ant = false; const P = p.p;
      const ponto = (i, a, b, tp, h) => {   /* a = anterior, b = próximo (ou −1) */ const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let d1x = 0, d1y = 0, d2x = 0, d2y = 0; if (a >= 0) { d1x = x - P[a * 3]; d1y = y - P[a * 3 + 1]; const l = Math.hypot(d1x, d1y) || 1; d1x /= l; d1y /= l; } if (b >= 0) { d2x = P[b * 3] - x; d2y = P[b * 3 + 1] - y; const l = Math.hypot(d2x, d2y) || 1; d2x /= l; d2y /= l; } let dx = d1x + d2x, dy = d1y + d2y, l = Math.hypot(dx, dy); if (l < 0.2) { dx = a >= 0 ? d1x : d2x; dy = a >= 0 ? d1y : d2y; l = 1; } dx /= l; dy /= l; const mi = a >= 0 && b >= 0 ? Math.min(1.8, 1 / Math.max(0.35, dx * d1x + dy * d1y)) : 1, s = w * 0.55 * mi, ex = a < 0 ? -dx * w * 0.4 : b < 0 ? dx * w * 0.4 : 0, ey = a < 0 ? -dy * w * 0.4 : b < 0 ? dy * w * 0.4 : 0, X = x + ex, Y = y + ey, zm = z - h * 0.5, k = v * 12, nx = -dy, ny = dx; V[k] = X + nx * s; V[k + 1] = Y + ny * s; V[k + 2] = zm; V[k + 3] = X; V[k + 4] = Y; V[k + 5] = z + h * 0.06; V[k + 6] = X - nx * s; V[k + 7] = Y - ny * s; V[k + 8] = zm; V[k + 9] = X; V[k + 10] = Y; V[k + 11] = z - h * 1.06; N[k] = nx * 118; N[k + 1] = ny * 118; N[k + 2] = 46; N[k + 5] = 127; N[k + 6] = -nx * 118; N[k + 7] = -ny * 118; N[k + 8] = 46; N[k + 11] = -127; tipo[v] = tp; ferr[v] = p.cor ? p.cor[i] : 0; return v++; };
      let ul = 0, i0 = -1; for (let i = 0; i < n; i++) { ini[i] = q; const tp = p.tp[i]; if (i && CAT[tp] === c) { const cont = ant && p.tp[i - 1] === tp; if (!cont) { i0 = i - 1; ul = ponto(i - 1, -1, i, tp, altDe[i]); } let b = i + 1 < n && p.tp[i + 1] === tp ? i + 1 : -1; if (b < 0 && Math.hypot(P[i * 3] - P[i0 * 3], P[i * 3 + 1] - P[i0 * 3 + 1]) < 0.02 && i - i0 > 2) b = -1; const u = ponto(i, i - 1, b, tp, altDe[i]), A = ul * 4, B = u * 4; const f = (a, d) => { I[q++] = A + a; I[q++] = A + d; I[q++] = B + a; I[q++] = A + d; I[q++] = B + d; I[q++] = B + a; }; f(1, 0); f(2, 1); if (baixo) { f(0, 3); f(3, 2); } ul = u; ant = true; } else ant = false; } ini[n] = q;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(V, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3, true)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(np * 12), 3, true)); g.setIndex(new T.BufferAttribute(I, 1)); const m = new T.Mesh(g, new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 34, specular: 0x2a2a2a })); m.frustumCulled = false; m.userData = { tipo, ferr, np }; m.raycast = () => {}; G.add(m); malhas.push({ m, ini });
    }
    const D = { grupo: G, malhas, p, tri: 0, a: 0, b: n,
      /** desenha do ponto a ao ponto b do percurso (a > 0 mostra só as camadas de cima) */
      faixa(a, b) { a = Math.max(0, Math.min(n, a | 0)); b = Math.max(a, Math.min(n, Math.ceil(b))); D.a = a; D.b = b; D.tri = 0; malhas.forEach((q) => { if (!q.m) return; const s = q.ini[a], e = b >= n ? q.ini[n] : q.ini[b + 1 > n ? n : b + 1]; q.m.geometry.setDrawRange(s, e - s); D.tri += q.m.visible ? (e - s) / 3 : 0; }); },
      /** 'material' = cor do filamento; 'tipo' = uma cor para cada função do trecho; 'altura' = degradê por camada */
      pintar(modo, cor, cores) { const c = new T.Color(), b = new T.Color(), L = cores && cores.length ? cores : [cor != null ? cor : o.cor]; malhas.forEach((q) => { if (!q.m) return; const a = q.m.geometry.attributes.color, u = q.m.userData, pz = q.m.geometry.attributes.position, zt = p.z[p.z.length - 1] || 1; for (let i = 0; i < u.np; i++) { const t = u.tipo[i]; if (modo === 'tipo') c.set(COR_TIPO[t]); else if (modo === 'altura') c.setHSL(0.66 - 0.66 * Math.max(0, pz.getZ(i * 4 + 1)) / zt, 0.7, 0.52); else { c.set(L[u.ferr[i] % L.length]); if (t === 5) { c.lerp(b.set(o.corSuporte), 0.55); } else if (t === 3) c.multiplyScalar(0.86); else if (t === 2) c.multiplyScalar(0.95); } for (let k = 0; k < 4; k++) a.setXYZ(i * 4 + k, c.r, c.g, c.b); } a.needsUpdate = true; }); },
      cortar(planos) { malhas.forEach((q) => { if (q.m) { q.m.material.clippingPlanes = planos || []; q.m.material.needsUpdate = true; } }); },
      ver(casca, miolo, suporte) { [casca, miolo, suporte].forEach((v2, i) => { if (malhas[i].m) malhas[i].m.visible = !!v2; }); D.faixa(D.a, D.b); },
      fim() { malhas.forEach((q) => { if (q.m) { q.m.geometry.dispose(); q.m.material.dispose(); } }); if (G.parent) G.parent.remove(G); } };
    D.pintar('material'); D.faixa(0, n); return D;
  }
  /** instante (s) → índice fracionário no percurso e posição do bico */
  function emT(p, t, sai) { let a = 0, b = p.n - 1; if (t >= p.t[b]) a = b; else { while (a < b) { const m = (a + b) >> 1; if (p.t[m] < t) a = m + 1; else b = m; } } const i = a, r = sai || {}, ta = i ? p.t[i - 1] : 0, dt = p.t[i] - ta, f = dt > 0 ? Math.max(0, Math.min(1, (t - ta) / dt)) : 1, j = Math.max(0, i - 1); r.i = i; r.f = f; r.x = p.p[j * 3] + (p.p[i * 3] - p.p[j * 3]) * f; r.y = p.p[j * 3 + 1] + (p.p[i * 3 + 1] - p.p[j * 3 + 1]) * f; r.z = p.p[j * 3 + 2] + (p.p[i * 3 + 2] - p.p[j * 3 + 2]) * f; r.tp = p.tp[i]; return r; }
  function camadaDe(p, i) { let a = 0, b = p.cam.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (p.cam[m] <= i) a = m; else b = m - 1; } return a; }
  window.Deposito376 = { criar, emT, camadaDe, COR_TIPO, NOMES };
})();
