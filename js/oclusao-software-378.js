/* =====================================================================================================================
 * js/oclusao-software-378.js — [378ª] O QUE ESTÁ ATRÁS DE PAREDE, PISO OU PRÉDIO NÃO É DESENHADO, TAMBÉM AO AR LIVRE (window.OclusaoSoft378)
 *
 * Pedido (literal): "Pesquise sobre as melhores técnicas para otimizar e tornar fluido (sem travadinhas) a experiência. Como engines e programas de
 * modelagem e renerização 3D fazem esse processo, além do que você já sabe também. A meta é deixar em torno de 10 a 15 fps."
 *
 * CAUSA MEDIDA (mapa grande, de pé entre dois prédios): olhando para uma parede de tijolos que tomava a tela INTEIRA, iam para o desenho 71 mil triângulos —
 * tudo o que havia atrás dela, os 80 m de prédios, salas e forros. O corte pelas paredes (js/oclusao-cena.js) é uma planta baixa: só vale com teto sobre a
 * câmera, porque sem teto uma coisa alta pode aparecer por cima da parede, e ele não sabe a altura das coisas.
 *
 * COMO AS ENGINES FAZEM: "software occlusion culling" (Intel Masked Occlusion Culling; "Software Occlusion Queries" da Unreal): as superfícies grandes e opacas
 * mais importantes do quadro (as "oclusoras") são desenhadas pelo próprio processador numa imagem de profundidade minúscula; a caixa de cada bloco é comparada
 * com ela; se cada ponto da caixa tem na frente algo mais perto, o bloco nem é enviado. Não depende do quadro anterior: nada pisca ao virar a câmera.
 *   • oclusoras: os triângulos opacos de 0,6 m² ou mais de cada célula (parede com os vãos de portas e janelas de verdade, pisos, lajes, telhados), escolhidos a
 *     cada quadro pelo tamanho na tela (até ~700); de um lado só quando o material é de um lado só; vidro, grade e folhagem não tapam;
 *   • a porta que abre sai da malha da célula (js/celula-unica-378.js) e deixa de tapar no mesmo quadro;
 *   • imagem de 160 × 96 com 1/distância; a borda de tudo o que tapa é encolhida em 1 ponto (na dúvida, desenha).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.OclusaoSoft378) return;
  const W = 160, H = 96, BL = 8, TW = W / BL, TH = H / BL, PERTO = 0.06, MAXT = 700;
  const Z = new Float32Array(W * H), A = new Float32Array(W * H), F = new Float32Array(W * H), TM = new Float32Array(TW * TH), M = new Float32Array(16);
  const est = { oclusoras: 0, candidatas: 0, testes: 0, tapados: 0, ms: 0, limiar: 0.003 }; let ligada = false, pausa = false, lim = 0.003;
  const cfg = () => { const c = (window.MapConfig && MapConfig._cache) || {}; return c.oclusaoSoft378 !== false && c.oclusaoParedes !== false; };

  /** triângulos grandes de uma malha de célula: [centro x, y, z, normal × 2 áreas x, y, z, posição no índice, dois lados] */
  function colher(pos, ind, ini, n, dois) {
    const L = []; for (let t = ini; t + 2 < ini + n; t += 3) {
      const a = ind[t] * 3, b = ind[t + 1] * 3, c = ind[t + 2] * 3; if (a === b || b === c) continue; const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * nx + ny * ny + nz * nz < 1.44) continue; L.push((pos[a] + pos[b] + pos[c]) / 3, (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3, nx, ny, nz, t, dois ? 1 : 0);
    }
    return L.length ? new Float32Array(L) : null;
  }

  /** polígono convexo (3 ou 4 cantos em X, Y, 1/w) pintado por linhas; fica o mais perto */
  const PX = new Float64Array(8), PY = new Float64Array(8), PI = new Float64Array(8);
  function pintar(n) {
    let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (let i = 0; i < n; i++) { const y = PY[i], x = PX[i]; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; } if (y1 < 0 || y0 > H || x1 < 0 || x0 > W) return;
    let k = 2, det = 0; for (; k < n; k++) { det = (PX[1] - PX[0]) * (PY[k] - PY[0]) - (PX[k] - PX[0]) * (PY[1] - PY[0]); if (Math.abs(det) > 1) break; } if (k >= n) return;
    const d1 = PI[1] - PI[0], d2 = PI[k] - PI[0], gx = (d1 * (PY[k] - PY[0]) - d2 * (PY[1] - PY[0])) / det, gy = (d2 * (PX[1] - PX[0]) - d1 * (PX[k] - PX[0])) / det, c0 = PI[0] - gx * PX[0] - gy * PY[0];
    const j0 = Math.max(0, Math.ceil(y0 - 0.5)), j1 = Math.min(H - 1, Math.floor(y1 - 0.5));
    for (let j = j0; j <= j1; j++) {
      const y = j + 0.5; let e = 1e9, d = -1e9; for (let i = 0; i < n; i++) { const q = i + 1 < n ? i + 1 : 0, ya = PY[i], yb = PY[q]; if ((ya <= y) === (yb <= y)) continue; const x = PX[i] + (y - ya) / (yb - ya) * (PX[q] - PX[i]); if (x < e) e = x; if (x > d) d = x; }
      const i0 = Math.max(0, Math.ceil(e - 0.5)), i1 = Math.min(W - 1, Math.floor(d - 0.5)); let o = j * W + i0, v = c0 + gy * y + gx * (i0 + 0.5); for (let i = i0; i <= i1; i++, o++, v += gx) if (v > Z[o]) Z[o] = v;
    }
  }
  const CX = new Float64Array(8), CY = new Float64Array(8), CW = new Float64Array(8);
  function triangulo(pos, a, b, c) {
    for (let k = 0; k < 3; k++) { const o = (k === 0 ? a : k === 1 ? b : c) * 3, x = pos[o], y = pos[o + 1], z = pos[o + 2]; CX[k] = M[0] * x + M[4] * y + M[8] * z + M[12]; CY[k] = M[1] * x + M[5] * y + M[9] * z + M[13]; CW[k] = M[3] * x + M[7] * y + M[11] * z + M[15]; }
    let n = 0; for (let k = 0; k < 3; k++) {   /* corta no plano perto da câmera (a parede ao lado do olho é a que mais tapa) */
      const q = k < 2 ? k + 1 : 0, wa = CW[k], wb = CW[q], da = wa > PERTO, db = wb > PERTO; if (da) { PI[n] = 1 / wa; PX[n] = (CX[k] / wa * 0.5 + 0.5) * W; PY[n++] = (0.5 - CY[k] / wa * 0.5) * H; }
      if (da !== db) { const t = (PERTO - wa) / (wb - wa); PI[n] = 1 / PERTO; PX[n] = ((CX[k] + (CX[q] - CX[k]) * t) / PERTO * 0.5 + 0.5) * W; PY[n++] = (0.5 - (CY[k] + (CY[q] - CY[k]) * t) / PERTO * 0.5) * H; }
    }
    if (n > 2) pintar(n);
  }

  const CS = new Float32Array(4096), CG = new Array(4096), CT = new Uint32Array(4096);
  /** começo do quadro: escolhe as oclusoras das células à vista e pinta a imagem de profundidade. malhas = [{ geo, oc }] */
  function preparar(PM, cam, malhas) {
    ligada = false; if (!cfg() || !malhas.length) return false; const t0 = performance.now(), px = cam.x, py = cam.y, pz = cam.z; M.set(PM.elements); let n = 0, cand = 0;
    for (let m = 0; m < malhas.length; m++) { const q = malhas[m], O = q.oc; for (let i = 0; i < O.length; i += 8) { const dx = px - O[i], dy = py - O[i + 1], dz = pz - O[i + 2]; let s = dx * O[i + 3] + dy * O[i + 4] + dz * O[i + 5]; if (s <= 0) { if (!O[i + 7]) continue; s = -s; } const d2 = dx * dx + dy * dy + dz * dz; s /= d2 * Math.sqrt(d2) + 1e-3; if (s < lim) continue; cand++; if (n < 4096) { CS[n] = s; CG[n] = q.geo; CT[n++] = O[i + 6]; } } }
    est.candidatas = cand; if (cand > MAXT) lim = Math.min(0.05, lim * 1.25); else if (cand < MAXT * 0.45) lim = Math.max(0.0012, lim * 0.9); est.limiar = lim; if (!n) { est.oclusoras = 0; return false; }
    Z.fill(0); let k = 0; for (let i = 0; i < n && k < MAXT * 1.5; i++) { const g = CG[i], ix = g.index.array, t = CT[i], a = ix[t], b = ix[t + 1], c = ix[t + 2]; CG[i] = null; if (a === b || b === c) continue; triangulo(g.attributes.position.array, a, b, c); k++; } est.oclusoras = k;
    /* encolhe 1 ponto: cada ponto fica com o vizinho mais longe (vazio = 0) */
    for (let j = 0; j < H; j++) { const o = j * W; for (let i = 0; i < W; i++) { let v = Z[o + i]; if (i > 0 && Z[o + i - 1] < v) v = Z[o + i - 1]; if (i < W - 1 && Z[o + i + 1] < v) v = Z[o + i + 1]; A[o + i] = v; } }
    for (let j = 0; j < H; j++) { const o = j * W; for (let i = 0; i < W; i++) { let v = A[o + i]; if (j > 0 && A[o + i - W] < v) v = A[o + i - W]; if (j < H - 1 && A[o + i + W] < v) v = A[o + i + W]; F[o + i] = v; } }
    TM.fill(1e9); for (let j = 0; j < H; j++) { const t = ((j / BL) | 0) * TW, o = j * W; for (let i = 0; i < W; i++) { const q = t + ((i / BL) | 0), v = F[o + i]; if (v < TM[q]) TM[q] = v; } }
    ligada = true; est.testes = est.tapados = est.soltos = 0; est.ms = performance.now() - t0; return true;
  }

  /** a caixa está toda atrás das oclusoras? */
  function tapada(x0, y0, z0, x1, y1, z1) {
    if (!ligada) return false; est.testes++; let a = 1e9, b = 1e9, c = -1e9, d = -1e9, w0 = 1e9;
    for (let i = 0; i < 8; i++) { const x = i & 1 ? x1 : x0, y = i & 2 ? y1 : y0, z = i & 4 ? z1 : z0, w = M[3] * x + M[7] * y + M[11] * z + M[15]; if (w <= PERTO) return false; const X = ((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * 0.5 + 0.5) * W, Y = (0.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * 0.5) * H; if (X < a) a = X; if (X > c) c = X; if (Y < b) b = Y; if (Y > d) d = Y; if (w < w0) w0 = w; }
    const i0 = Math.max(0, Math.floor(a)), i1 = Math.min(W - 1, Math.floor(c)), j0 = Math.max(0, Math.floor(b)), j1 = Math.min(H - 1, Math.floor(d)); if (i0 > i1 || j0 > j1) return false; const v = 1.004 / w0;
    if ((i1 - i0) * (j1 - j0) > 220) {   /* grande: primeiro pelos ladrilhos de 8 × 8 */
      const I0 = (i0 / BL) | 0, I1 = (i1 / BL) | 0, J0 = (j0 / BL) | 0, J1 = (j1 / BL) | 0;
      for (let J = J0; J <= J1; J++) for (let I = I0; I <= I1; I++) { if (TM[J * TW + I] > v) continue; const ia = Math.max(i0, I * BL), ib = Math.min(i1, I * BL + BL - 1), ja = Math.max(j0, J * BL), jb = Math.min(j1, J * BL + BL - 1); for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) if (F[j * W + i] <= v) return false; }
    } else for (let j = j0; j <= j1; j++) for (let i = i0, o = j * W + i0; i <= i1; i++, o++) if (F[o] <= v) return false;
    est.tapados++; return true;
  }
  /** o que ainda é desenhado solto (fora das células) passa pelo mesmo teste, dentro do corte por campo de visão do próprio three.js */
  function instalar(T) {
    const P = T && T.Frustum && T.Frustum.prototype; if (!P || P.__oc378) return; P.__oc378 = true; const f0 = P.intersectsObject, E = new T.Sphere();
    P.intersectsObject = function (o) {
      if (!ligada || pausa) return f0.call(this, o); let s = o.boundingSphere; if (s === undefined) { const g = o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere(); s = g.boundingSphere; } else if (s === null) { o.computeBoundingSphere(); s = o.boundingSphere; }
      E.copy(s).applyMatrix4(o.matrixWorld); if (!this.intersectsSphere(E)) return false; const m = o.material; if (!m || (Array.isArray(m) ? m.some((q) => q && q.depthTest === false) : m.depthTest === false) || o.userData.semOclusao) return true;   /* desenhado por cima de tudo (realce, alça, medida): nunca é cortado */
      const c = E.center, r = E.radius; if (tapada(c.x - r, c.y - r, c.z - r, c.x + r, c.y + r, c.z + r)) { est.soltos++; return false; } return true;
    };
  }
  window.OclusaoSoft378 = { est, colher, preparar, tapada, instalar, desligar: () => { ligada = false; }, pausar: (v) => { const a = pausa; pausa = !!v; return a; }, ligada: () => ligada && !pausa, imagem: () => ({ W, H, Z, F }), cfg };
})();
