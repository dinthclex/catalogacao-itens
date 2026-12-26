/* js/impressora3d/fatiador-376.js — [376ª] FATIADOR (window.Fatiador376): da malha ao caminho do bico
 *
 * Pedido: "poder imprimir os objetos do cenário, exemplos já prontos … o que já foi depositado, fica com aspecto de camadas nas superfícies externas e é
 *   possível ver o interior, mesmo com os suportes (para não imprimir no ar)".
 *
 * Como funciona: para cada camada, os triângulos são cortados pelo plano e viram um CAMPO DE DISTÂNCIA numa grade (positivo dentro da peça, em milímetros
 * até a borda mais próxima). Peças do cenário são montadas com sólidos que se atravessam, e o campo já entrega a união deles. As paredes são curvas de
 * nível desse campo (meia largura do cordão para dentro, depois uma largura e meia…); o preenchimento são retas (ou giroide) recortadas nele; camada cheia
 * é onde falta material nas camadas vizinhas de cima ou de baixo; suporte é a sombra do que passaria do ângulo limite, projetada até a mesa.
 * Trabalha em fatias curtas de tempo, para a tela não travar. JavaScript global puro; funciona em file:///.
 *
 * Percurso (mesmo formato dos arquivos .gcode/.x3g): { n, p[3n] mm, tp[n], cor[n], t[n] s acumulados, cam[], z[], alt[], larg, filamento mm, tempo s }.
 */
(function nucleo(window) {
  'use strict';
  const ESC = 80, LIM = 127;   /* campo em Int8: 1/80 mm por unidade, até ±1,58 mm */
  const PAD = { alt: 0.2, larg: 0.45, paredes: 2, dens: 0.15, topo: 4, padrao: 'grade', suporte: true, angulo: 50, aba: true, vaso: false, vel: { 0: 150, 1: 45, 2: 60, 3: 90, 4: 60, 5: 80, 6: 40 }, filamento: 1.75 };
  const emTrabalho = typeof document === 'undefined', respira = () => (emTrabalho ? Promise.resolve() : new Promise((r) => setTimeout(r, 0)));

  function caixa(m) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.length; i += 3) for (let k = 0; k < 3; k++) { const q = m[i + k]; if (q < a[k]) a[k] = q; if (q > b[k]) b[k] = q; } return { min: a, max: b, tam: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] }; }
  /** centraliza na mesa (0,0), apoia em z = 0, com escala, giro (graus, em torno de Z) e limite de tamanho [x,y,z] */
  function assentar(m, o) { o = o || {}; const c = caixa(m); let k = o.escala || 1; if (o.limite) k = Math.min(k, ...c.tam.map((t, i) => (t > 0 ? o.limite[i] / t : 1e9))); const g = (o.giro || 0) * Math.PI / 180, cs = Math.cos(g), sn = Math.sin(g), cx = (c.min[0] + c.max[0]) / 2, cy = (c.min[1] + c.max[1]) / 2, r = new Float32Array(m.length); for (let i = 0; i < m.length; i += 3) { const x = (m[i] - cx) * k, y = (m[i + 1] - cy) * k; r[i] = x * cs - y * sn; r[i + 1] = x * sn + y * cs; r[i + 2] = (m[i + 2] - c.min[2]) * k; } r.escala = k; return r; }

  async function campos(m, o, prog) {
    const B = caixa(m), alt = o.alt, nz = Math.max(1, Math.round(B.tam[2] / alt)), M = 2.2; let cel = 0.2; const LX = B.tam[0] + 2 * M, LY = B.tam[1] + 2 * M; while (LX / cel * LY / cel * nz > 7e7 || Math.max(LX, LY) / cel > 900) cel *= 1.15; const nx = Math.ceil(LX / cel) + 1, ny = Math.ceil(LY / cel) + 1, x0 = B.min[0] - M, y0 = B.min[1] - M, dados = new Int8Array(nx * ny * nz), nt = m.length / 9;
    /* triângulos por camada (balde), para não percorrer a malha inteira a cada corte */
    const conta = new Uint32Array(nz + 1), faixa = (i) => { const a = m[i * 9 + 2], b = m[i * 9 + 5], c = m[i * 9 + 8], z0 = Math.min(a, b, c), z1 = Math.max(a, b, c); return [Math.max(0, Math.ceil(z0 / alt - 0.5)), Math.min(nz - 1, Math.floor(z1 / alt - 0.5))]; }; for (let i = 0; i < nt; i++) { const [a, b] = faixa(i); for (let k = a; k <= b; k++) conta[k + 1]++; } for (let k = 0; k < nz; k++) conta[k + 1] += conta[k]; const lista = new Uint32Array(conta[nz]), pos = conta.slice(); for (let i = 0; i < nt; i++) { const [a, b] = faixa(i); for (let k = a; k <= b; k++) lista[pos[k]++] = i; }
    const F = new Float32Array(nx * ny), W = new Int16Array(nx * ny), R = LIM / ESC, cruz = Array.from({ length: ny }, () => []); let tq = performance.now();
    for (let c = 0; c < nz; c++) {
      const z = (c + 0.5) * alt + 1.7e-5, seg = []; for (let q = conta[c]; q < conta[c + 1]; q++) { const i = lista[q] * 9, P = []; for (let e = 0; e < 3; e++) { const a = i + e * 3, b = i + ((e + 1) % 3) * 3, za = m[a + 2] - z, zb = m[b + 2] - z; if ((za > 0) !== (zb > 0)) { const f = za / (za - zb); P.push(m[a] + (m[b] - m[a]) * f, m[a + 1] + (m[b + 1] - m[a + 1]) * f, za > 0 ? 1 : 0); } } if (P.length === 6) { if (P[2]) seg.push(P[0], P[1], P[3], P[4]); else seg.push(P[3], P[4], P[0], P[1]); } }
      for (let j = 0; j < ny; j++) cruz[j].length = 0; for (let s = 0; s < seg.length; s += 4) { const ya = (seg[s + 1] - y0) / cel, yb = (seg[s + 3] - y0) / cel; if (ya === yb) continue; const up = yb > ya, a = Math.ceil(Math.min(ya, yb) - 1e-7), b = Math.min(ny - 1, Math.ceil(Math.max(ya, yb) - 1e-7) - 1); for (let j = Math.max(0, a); j <= b; j++) cruz[j].push([(seg[s] + (seg[s + 2] - seg[s]) * (j - ya) / (yb - ya) - x0) / cel, up ? 1 : -1]); }
      W.fill(0); for (let j = 0; j < ny; j++) { const L = cruz[j]; if (!L.length) continue; L.sort((a, b) => a[0] - b[0]); let tot = 0; L.forEach((q) => { tot += q[1]; }); let w = 0, par = tot !== 0; for (let q = 0; q < L.length; q++) { w += par ? (q % 2 ? -1 : 1) : L[q][1]; if (w && q + 1 < L.length) { const a = Math.max(0, Math.ceil(L[q][0])), b = Math.min(nx - 1, Math.floor(L[q + 1][0])); for (let i = a; i <= b; i++) W[j * nx + i] = 1; } } if (par && L.length % 2) { const a = Math.max(0, Math.ceil(L[L.length - 1][0])); for (let i = a; i < nx; i++) W[j * nx + i] = 0; } }
      F.fill(R); const den = (x, y) => { const i = Math.round((x - x0) / cel), j = Math.round((y - y0) / cel); return i >= 0 && j >= 0 && i < nx && j < ny && W[j * nx + i]; };
      for (let s = 0; s < seg.length; s += 4) { const ax = seg[s], ay = seg[s + 1], bx = seg[s + 2], by = seg[s + 3], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; if (l2 < 1e-10) continue; const l = Math.sqrt(l2), qx = -dy / l * cel * 1.1, qy = dx / l * cel * 1.1, mx = (ax + bx) / 2, my = (ay + by) / 2; if (den(mx + qx, my + qy) && den(mx - qx, my - qy) && den(ax + dx * 0.1 + qx, ay + dy * 0.1 + qy) && den(ax + dx * 0.1 - qx, ay + dy * 0.1 - qy) && den(ax + dx * 0.9 + qx, ay + dy * 0.9 + qy) && den(ax + dx * 0.9 - qx, ay + dy * 0.9 - qy)) continue;   /* face escondida dentro da união */
        const j0 = Math.max(0, Math.floor((Math.min(ay, by) - R - y0) / cel)), j1 = Math.min(ny - 1, Math.ceil((Math.max(ay, by) + R - y0) / cel)), ux = dx / l, uy = dy / l; for (let j = j0; j <= j1; j++) { const y = y0 + j * cel; let xa = Math.min(ax, bx), xb = Math.max(ax, bx); if (Math.abs(uy) > 0.05) { const xc1 = ax + (y - ay) * ux / uy, hw = R / Math.abs(uy); xa = Math.max(xa - R, xc1 - hw); xb = Math.min(xb + R, xc1 + hw); if (y < Math.min(ay, by) || y > Math.max(ay, by)) { xa = Math.min(ax, bx) - R; xb = Math.max(ax, bx) + R; } } else { xa -= R; xb += R; } const i0 = Math.max(0, Math.floor((xa - x0) / cel)), i1 = Math.min(nx - 1, Math.ceil((xb - x0) / cel)); for (let i = i0; i <= i1; i++) { const px = x0 + i * cel - ax, py = y - ay; let f = (px * dx + py * dy) / l2; f = f < 0 ? 0 : f > 1 ? 1 : f; const ex = px - dx * f, ey = py - dy * f, d = Math.sqrt(ex * ex + ey * ey), k = j * nx + i; if (d < F[k]) F[k] = d; } } }
      const o0 = c * nx * ny; for (let k = 0; k < nx * ny; k++) { const d = Math.round(F[k] * ESC); dados[o0 + k] = W[k] ? Math.max(1, Math.min(LIM, d)) : -Math.max(0, Math.min(LIM, d)); }
      if (performance.now() - tq > 14) { if (prog) prog(c / nz * 0.55); await respira(); if (o.cancelado && o.cancelado()) return null; tq = performance.now(); }
    }
    return { nx, ny, nz, cel, x0, y0, dados, alt, caixa: B };
  }

  /** curvas de nível de f (Float32/Int8) → lista de polilinhas em mm; fechadas repetem o primeiro ponto. dentro(i,j) opcional limita as células. */
  function nivel(f, o0, C, iso, limite) {
    const { nx, ny, cel, x0, y0 } = C, prox = new Map(), pt = (a) => { const v = a & 1, k = a >> 1, i = k % nx, j = (k / nx) | 0, A = f[o0 + k] - iso, B = f[o0 + k + (v ? nx : 1)] - iso, q = A / (A - B); return [x0 + (i + (v ? 0 : q)) * cel, y0 + (j + (v ? q : 0)) * cel]; }; const liga = (a, b) => { prox.set(a, b); };
    for (let j = 0; j < ny - 1; j++) { let k = j * nx, p = o0 + k; for (let i = 0; i < nx - 1; i++, k++, p++) { const a = f[p] > iso, b = f[p + 1] > iso, c = f[p + nx + 1] > iso, d = f[p + nx] > iso; if (a === b && b === c && c === d) continue; if (limite && !limite(i, j)) continue; const S = k * 2, N = (k + nx) * 2, O = k * 2 + 1, L = (k + 1) * 2 + 1, cs = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0);   /* segue com o lado de dentro à esquerda */
      switch (cs) { case 1: liga(S, O); break; case 2: liga(L, S); break; case 3: liga(L, O); break; case 4: liga(N, L); break; case 6: liga(N, S); break; case 7: liga(N, O); break; case 8: liga(O, N); break; case 9: liga(S, N); break; case 11: liga(L, N); break; case 12: liga(O, L); break; case 13: liga(S, L); break; case 14: liga(O, S); break; case 5: liga(S, O); liga(N, L); break; case 10: liga(L, S); liga(O, N); break; default: } } }
    const R = [], ini = new Set(prox.keys()); prox.forEach((b) => ini.delete(b)); const anda = (a) => { const P = [], a0 = a; let g = 0; while (a != null && prox.has(a) && g++ < 1e6) { P.push(pt(a)); const b = prox.get(a); prox.delete(a); a = b; } if (a === a0 && P.length > 2) P.push(P[0].slice()); else if (a != null) P.push(pt(a)); if (P.length > 1) R.push(P); }; ini.forEach(anda); while (prox.size) anda(prox.keys().next().value); return R;
  }
  function simplifica(P, tol) { const n = P.length; if (n < 4) return P; const fica = new Uint8Array(n), fecha = P[0][0] === P[n - 1][0] && P[0][1] === P[n - 1][1]; fica[0] = fica[n - 1] = 1; const pl = [[0, n - 1]]; if (fecha) { const h = n >> 1; fica[h] = 1; pl[0] = [0, h]; pl.push([h, n - 1]); } while (pl.length) { const [a, b] = pl.pop(); if (b - a < 2) continue; const ax = P[a][0], ay = P[a][1], dx = P[b][0] - ax, dy = P[b][1] - ay, l = Math.hypot(dx, dy) || 1e-9; let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - ax) * dy - (P[i][1] - ay) * dx) / l; if (d > m) { m = d; k = i; } } if (m > tol) { fica[k] = 1; pl.push([a, k], [k, b]); } } return P.filter((_, i) => fica[i]); }
  const comp = (P) => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };

  /** retas paralelas (ângulo em graus, espaçamento em mm) recortadas por vale(x,y): devolve zigue-zague de trechos */
  function hachura(C, ang, esp, vale) {
    const { nx, ny, cel, x0, y0 } = C, g = ang * Math.PI / 180, ux = Math.cos(g), uy = Math.sin(g), vx = -uy, vy = ux, cs = [[x0, y0], [x0 + nx * cel, y0], [x0, y0 + ny * cel], [x0 + nx * cel, y0 + ny * cel]]; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; cs.forEach(([x, y]) => { const s = x * ux + y * uy, t = x * vx + y * vy; a = Math.min(a, s); b = Math.max(b, s); c = Math.min(c, t); d = Math.max(d, t); }); const R = [], ps = cel * 0.9; let inv = false;
    for (let k = Math.ceil(c / esp); k * esp <= d; k++) { const t = k * esp, L = []; let ini = null; for (let s = a; s <= b; s += ps) { const ok = vale(s * ux + t * vx, s * uy + t * vy); if (ok && ini == null) ini = s; else if (!ok && ini != null) { if (s - ps - ini > 0.5) L.push([ini, s - ps]); ini = null; } } if (!L.length) continue; if (inv) L.reverse(); L.forEach(([p, q]) => { if (inv) { const r = p; p = q; q = r; } R.push([[p * ux + t * vx, p * uy + t * vy], [q * ux + t * vx, q * uy + t * vy]]); }); inv = !inv; } return R;
  }

  async function fatiar(malha, opc, prog) {
    const o = Object.assign({}, PAD, opc || {}); o.vel = Object.assign({}, PAD.vel, (opc || {}).vel || {}); const C = await campos(malha, o, prog); if (!C) return null; const { nx, ny, nz, cel, x0, y0, dados, alt } = C, N = nx * ny, w = o.larg, G = window.Imp3DArquivos376.gravador();
    const cel_ = (x, y) => { const i = Math.round((x - x0) / cel), j = Math.round((y - y0) / cel); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
    /* suportes: de cima para baixo */
    let S = null; if (o.suporte && !o.vaso) { S = new Uint8Array(N * nz); const passo = alt * Math.tan(o.angulo * Math.PI / 180), folga = Math.round(0.42 * ESC), lim = -Math.round((passo + 0.06) * ESC); let tq = performance.now(); for (let c = nz - 2; c >= 0; c--) { const o0 = c * N, o1 = o0 + N; for (let k = 0; k < N; k++) { const ac = c + 1 < nz && (S[o1 + k] || (dados[o1 + k] > 0 && dados[o0 + k] < lim)); if (ac && dados[o0 + k] < -folga) S[o0 + k] = 1; } if (performance.now() - tq > 14) { if (prog) prog(0.55 + 0.05 * (1 - c / nz)); await respira(); tq = performance.now(); } }
      /* tira ilhas minúsculas (degraus da grade) e a camada que encostaria na peça */
      for (let c = 0; c < nz; c++) { const o0 = c * N, o1 = o0 + N; for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = o0 + j * nx + i; if (S[k] === 1 && ((c + 1 < nz && dados[o1 + j * nx + i] > 0) || !(S[k - 1] + S[k + 1] > 0 && S[k - nx] + S[k + nx] > 0))) S[k] = 2; } } }
    const MS = S ? new Float32Array(N) : null; let tq = performance.now(), t0c; const area = PI(o.filamento), poe = (P, tp, z, z1) => { G.ate(P[0][0], P[0][1], z, 0, o.vel[0], 0); const L = z1 != null ? comp(P) || 1 : 0; let l = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); l += d; G.ate(P[i][0], P[i][1], z1 != null ? z + (z1 - z) * l / L : z, tp, t0c ? Math.min(22, o.vel[tp]) : o.vel[tp], d * w * alt / area, 0); } };
    const perto = (L) => { const R = []; let u = G.p; const r = L.slice(); while (r.length) { let b = 0, m = 1e9; for (let i = 0; i < r.length; i++) { const d = Math.hypot(r[i][0][0] - u[0], r[i][0][1] - u[1]); if (d < m) { m = d; b = i; } } const q = r.splice(b, 1)[0]; R.push(q); u = q[q.length - 1]; } return R; };
    const gir = o.padrao === 'giroide' && o.dens > 0.01 ? new Float32Array(N) : null;
    for (let c = 0; c < nz; c++) {
      const o0 = c * N, z = (c + 1) * alt, L1 = [], L2 = [], np = o.vaso && c >= 3 ? 1 : o.paredes; t0c = c === 0; G.camada(z); if (t0c && o.aba) for (let q = 2; q >= 0; q--) perto(nivel(dados, o0, C, -(q + 0.5) * w * ESC).map((P) => simplifica(P, 0.02))).forEach((P) => poe(P, 6, z));
      for (let q = 0; q < np; q++) nivel(dados, o0, C, (q + 0.5) * w * ESC + 0.013).forEach((P) => { if (comp(P) > 1.2) (q ? L2 : L1).push(simplifica(P, 0.018)); });
      if (S) { const v = (x, y) => { const k = cel_(x, y); return k >= 0 && S[o0 + k] === 1; }; for (let k = 0; k < N; k++) MS[k] = S[o0 + k] === 1 ? 1 : 0; perto(nivel(MS, 0, C, 0.45).map((P) => simplifica(P, 0.12)).filter((P) => comp(P) > 1.6)).forEach((P) => poe(P, 5, z)); hachura(C, 90, 2.6, v).forEach((P) => poe(P, 5, z)); if (c < 2 || c % 15 === 0) hachura(C, 0, 2.6, v).forEach((P) => poe(P, 5, z)); }
      perto(L2).forEach((P) => poe(P, 2, z)); perto(L1).forEach((P) => poe(P, 1, z, o.vaso && c >= 3 ? z + alt : null));
      if (!(o.vaso && c >= 3)) { const dentro = (np - 0.15) * w * ESC, K = o.vaso ? 3 : o.topo, cheia = new Uint8Array(N); let tem = false, resto = false; for (let k = 0; k < N; k++) if (dados[o0 + k] > dentro) { let ok = c >= K && c + K < nz; for (let q = 1; ok && q <= K; q++) if (dados[o0 + k + q * N] <= 0 || dados[o0 + k - q * N] <= 0) ok = false; if (!ok) { cheia[k] = 1; tem = true; } else { cheia[k] = 2; resto = true; } }
        if (tem) hachura(C, c % 2 ? 45 : -45, w, (x, y) => { const k = cel_(x, y); return k >= 0 && cheia[k] === 1; }).forEach((P) => poe(P, 4, z));
        if (resto && o.dens > 0.01) { const v = (x, y) => { const k = cel_(x, y); return k >= 0 && cheia[k] === 2; }; if (o.dens > 0.98) hachura(C, c % 2 ? 45 : -45, w, v).forEach((P) => poe(P, 3, z)); else if (gir) { const L = w / o.dens * 1.35, f = Math.PI * 2 / (L * 2); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X = (x0 + i * cel) * f, Y = (y0 + j * cel) * f, Z = z * f; gir[j * nx + i] = Math.sin(X) * Math.cos(Y) + Math.sin(Y) * Math.cos(Z) + Math.sin(Z) * Math.cos(X); } perto(nivel(gir, 0, C, 0.0001, (i, j) => cheia[j * nx + i] === 2).map((P) => simplifica(P, 0.05)).filter((P) => comp(P) > 1)).forEach((P) => poe(P, 3, z)); } else if (o.padrao === 'triangulos') hachura(C, (c % 3) * 60, w / o.dens / 1.05, v).forEach((P) => poe(P, 3, z)); else if (o.padrao === 'linhas') hachura(C, c % 2 ? 45 : -45, w / o.dens, v).forEach((P) => poe(P, 3, z)); else { hachura(C, 45, 2 * w / o.dens, v).forEach((P) => poe(P, 3, z)); hachura(C, -45, 2 * w / o.dens, v).forEach((P) => poe(P, 3, z)); } } }
      if (performance.now() - tq > 14) { if (prog) prog(0.6 + 0.4 * c / nz); await respira(); if (o.cancelado && o.cancelado()) return null; tq = performance.now(); }
    }
    const r = G.fim({ larg: w, campo: C, opc: o }); r.alt = new Float32Array(nz).fill(alt); if (!r.n) throw new Error('a peça ficou pequena demais para a largura do cordão'); if (prog) prog(1); return r;
  }
  function PI(d) { return Math.PI * d * d / 4; }
  /** gramas, metros e horas de um percurso (densidade g/cm³) */
  function conta(p, dens, dia) { const v = p.filamento * PI(dia || 1.75) / 1000; return { metros: p.filamento / 1000, gramas: v * (dens || 1.24), cm3: v, horas: p.tempo / 3600 }; }
  if (emTrabalho) { window.Fatiador376 = { fatiar }; return; }
  /* À PARTE DA TELA: fatiar leva de 0,1 a 3 s de conta. Num trabalhador (Web Worker feito do próprio texto desta função, então abre também em file:///)
     o mapa continua andando enquanto a peça é fatiada. Se o navegador recusar, a conta é feita aqui em pedaços de 14 ms entre os quadros. */
  let url = null;
  function fatiarFora(malha, op, prog) {
    return new Promise((ok, no) => {
      let w = null; const aqui = () => { if (w) w.terminate(); fatiar(malha, op, prog).then(ok, no); }; if (typeof Worker === 'undefined' || (op && op.cancelado)) { aqui(); return; }
      try {
        if (!url) url = URL.createObjectURL(new Blob(['self.window = self; self.Imp3DArquivos376 = { gravador: ' + window.Imp3DArquivos376.gravador.toString() + ' }; (' + nucleo.toString() + ')(self); self.onmessage = async (e) => { try { const r = await self.Fatiador376.fatiar(e.data.malha, e.data.op, (f) => self.postMessage({ f })); const tr = new Set(), ve = (o) => { Object.keys(o).forEach((k) => { const v = o[k]; if (v && v.buffer instanceof ArrayBuffer) tr.add(v.buffer); }); }; if (r) { ve(r); if (r.campo) ve(r.campo); } self.postMessage({ r }, Array.from(tr)); } catch (x) { self.postMessage({ erro: String(x.message || x) }); } };'], { type: 'text/javascript' }));
        w = new Worker(url); let vivo = false; w.onmessage = (e) => { vivo = true; const d = e.data; if (d.f != null) { if (prog) prog(d.f); return; } w.terminate(); if (d.erro) no(new Error(d.erro)); else ok(d.r); }; w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); if (!vivo) { url = null; aqui(); } else { w.terminate(); no(new Error('o fatiador parou: ' + (e.message || ''))); } }; w.postMessage({ malha, op });
      } catch (e) { aqui(); }
    });
  }
  window.Fatiador376 = { fatiar: fatiarFora, fatiarAqui: fatiar, campos, assentar, caixa, conta, nivel, PAD, ESC };
})(window);
