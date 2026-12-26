/* js/repoligonador-nucleo-375.js — [375ª rodada, lote 13] O CÁLCULO DO REPOLIGONADOR (window.RepolNucleo375)
 *
 * Pedido (verbatim): "O poligonador deve ser robusto o suficiente para poder preservar sempre as principais características do modelo. Pesquise
 * sobre o melhor jeito de fazer isso e torne esse recurso ainda mais robusto."
 *
 * O QUE JÁ HAVIA: a lista do LOD (js/lod-objetos-351.js) funde o objeto numa malha só, com uma cor por vértice. Serve de longe, mas o objeto deixa
 * de abrir, de girar e de ter textura. Aqui a redução é feita PEÇA POR PEÇA, no lugar: cada malha continua sendo ela (material, textura, pai,
 * dobradiça, clique), só com menos triângulos. Por isso o objeto fica com todas as suas características.
 *
 * COMO (nota de pesquisa 271):
 *  1. ERRO ÚNICO PARA O OBJETO TODO. Pedir "40 % de cada malha" estraga as peças simples e poupa as miúdas. Aqui procura-se UM erro em metros
 *     (o quanto a superfície pode sair do lugar) que, aplicado a todas as peças, dá o total de triângulos pedido: o que é maior do que o erro
 *     fica, o que é menor some primeiro (parafusos, chanfros, arredondados) e a forma geral é a última a mudar.
 *  2. SOLDA antes de simplificar: as faces de uma caixa e os gomos de um cilindro não dividem vértices e o simplificador "empaca". Sem textura,
 *     solda pela posição (com a cor e o material como borda); com textura, também pela UV e pela normal, com as costuras da UV protegidas.
 *  3. SIMPLIFICADOR do meshoptimizer (erro quadrático de Garland e Heckbert), em escada: cada nível parte do anterior.
 *  4. PEÇA QUE JÁ É QUASE UMA CAIXA vira caixa (6 faces, orientada pelos eixos da peça) quando o canto mais longe dela cabe no erro. Um cilindro
 *     reduzido demais viraria uma cunha torta; a caixa conserva o tamanho e o lugar. Anéis, molduras e formas em "L" não passam no teste.
 *  5. NORMAIS refeitas com ângulo de quina (50°): o que era redondo continua macio e o que era quina continua quina.
 *  6. Peça com função (porta, botão, gaveta) nunca some: no limite fica como caixa.
 * Só geometria: não sabe nada de telas nem de configurações (isso está em js/repoligonador-375.js). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.RepolNucleo375) return;
  const PASSOS = 29, RAZAO = 1.35, BASE = 1e-4, TETO = 0.06;
  let M = null, msP = null;
  /** o simplificador é WebAssembly embutido: fica pronto alguns milissegundos depois de a página abrir */
  function pronto() { const X = window.MeshoptSimplifier; if (!X) return Promise.resolve(false); if (!msP) msP = X.ready.then(() => { M = X; return true; }).catch(() => false); return msP; }
  pronto();

  // ─────────────────────────── solda ───────────────────────────
  /** junta vértices iguais em todas as colunas (Int32Array). Devolve { id: vértice → soldado, rep: soldado → vértice } */
  function soldar(cols, n) {
    let tam = 16; while (tam < n * 2) tam <<= 1; const tab = new Int32Array(tam).fill(-1), id = new Int32Array(n), rep = [], mk = tam - 1, nc = cols.length;
    for (let i = 0; i < n; i++) {
      let h = 2166136261; for (let c = 0; c < nc; c++) { h = Math.imul(h ^ cols[c][i], 16777619); h ^= h >>> 13; } h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; let p = h & mk;
      for (;;) { const r = tab[p]; if (r < 0) { tab[p] = rep.length; id[i] = rep.length; rep.push(i); break; } const j = rep[r]; let ig = true; for (let c = 0; c < nc; c++) if (cols[c][i] !== cols[c][j]) { ig = false; break; } if (ig) { id[i] = r; break; } p = (p + 1) & mk; }
    }
    return { id, rep: Int32Array.from(rep) };
  }
  const temMapa = (k) => !!(k && (k.map || k.normalMap || k.bumpMap || k.alphaMap || k.roughnessMap || k.metalnessMap || k.emissiveMap || k.aoMap));

  // ─────────────────────────── preparo de uma malha ───────────────────────────
  const PREP = new WeakMap();
  function preparar(mesh) {
    const g = mesh.geometry, L = Array.isArray(mesh.material) ? mesh.material : [mesh.material], tex = !!g.attributes.uv && L.some(temMapa), ch = tex ? 't' : 'c'; let cx = PREP.get(g); if (!cx) PREP.set(g, (cx = {})); if (cx[ch]) return cx[ch];
    const A = g.attributes, P = A.position, nv = P.count, I = g.index, n0 = I ? I.count : nv, nt0 = Math.floor(n0 / 3), pos = new Float32Array(nv * 3); let mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30];
    for (let i = 0; i < nv; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i); pos[i * 3] = a; pos[i * 3 + 1] = b; pos[i * 3 + 2] = c; if (a < mn[0]) mn[0] = a; if (b < mn[1]) mn[1] = b; if (c < mn[2]) mn[2] = c; if (a > mx[0]) mx[0] = a; if (b > mx[1]) mx[1] = b; if (c > mx[2]) mx[2] = c; }
    const S = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1e-9, tol = S * 2e-5, col = () => new Int32Array(nv), qx = col(), qy = col(), qz = col(); if (!Number.isFinite(S)) return (cx[ch] = null);
    for (let i = 0; i < nv; i++) { qx[i] = Math.round((pos[i * 3] - mn[0]) / tol); qy[i] = Math.round((pos[i * 3 + 1] - mn[1]) / tol); qz[i] = Math.round((pos[i * 3 + 2] - mn[2]) / tol); }
    const porPos = soldar([qx, qy, qz], nv), cols = [qx, qy, qz];
    /* material de cada vértice (malhas com vários materiais): vira uma borda que o simplificador respeita */
    const grupos = g.groups && g.groups.length > 1 && Array.isArray(mesh.material) ? g.groups : null, matV = col(), triMat = grupos ? new Int32Array(nt0).fill(-1) : null;
    if (grupos) { grupos.forEach((gr) => { for (let t = Math.floor(gr.start / 3); t < Math.min(nt0, Math.floor((gr.start + gr.count) / 3)); t++) triMat[t] = gr.materialIndex || 0; }); if (I) { /* um vértice usado por dois materiais: fica com o primeiro; o triângulo guarda o seu material pela maioria */ const v = new Uint8Array(nv); for (let t = 0; t < nt0; t++) for (let j = 0; j < 3; j++) { const i = I.getX(t * 3 + j); if (!v[i]) { v[i] = 1; matV[i] = triMat[t]; } } } else for (let t = 0; t < nt0; t++) matV[t * 3] = matV[t * 3 + 1] = matV[t * 3 + 2] = triMat[t]; cols.push(matV); }
    if (A.color) { const a = col(), b = col(), c = col(); for (let i = 0; i < nv; i++) { a[i] = Math.round(A.color.getX(i) * 40); b[i] = Math.round(A.color.getY(i) * 40); c[i] = Math.round(A.color.getZ(i) * 40); } cols.push(a, b, c); }
    if (tex) { const u = col(), v = col(); for (let i = 0; i < nv; i++) { u[i] = Math.round(A.uv.getX(i) * 2048); v[i] = Math.round(A.uv.getY(i) * 2048); } cols.push(u, v); if (A.normal) { const a = col(), b = col(), c = col(); for (let i = 0; i < nv; i++) { a[i] = Math.round(A.normal.getX(i) * 16); b[i] = Math.round(A.normal.getY(i) * 16); c[i] = Math.round(A.normal.getZ(i) * 16); } cols.push(a, b, c); } }
    const W = cols.length === 3 ? porPos : soldar(cols, nv), nw = W.rep.length, wpos = new Float32Array(nw * 3), pid = new Int32Array(nw); for (let i = 0; i < nw; i++) { const r = W.rep[i]; wpos[i * 3] = pos[r * 3]; wpos[i * 3 + 1] = pos[r * 3 + 1]; wpos[i * 3 + 2] = pos[r * 3 + 2]; pid[i] = porPos.id[r]; }
    const tmp = new Uint32Array(nt0 * 3); let k = 0, planos = 0, cantos = 0;
    for (let t = 0; t < nt0; t++) {
      const i0 = I ? I.getX(t * 3) : t * 3, i1 = I ? I.getX(t * 3 + 1) : t * 3 + 1, i2 = I ? I.getX(t * 3 + 2) : t * 3 + 2, a = W.id[i0], b = W.id[i1], c = W.id[i2]; if (pid[a] === pid[b] || pid[b] === pid[c] || pid[a] === pid[c]) continue; tmp[k++] = a; tmp[k++] = b; tmp[k++] = c;
      if (A.normal && (t % 3 === 0 || nt0 < 600)) { const ax = pos[i1 * 3] - pos[i0 * 3], ay = pos[i1 * 3 + 1] - pos[i0 * 3 + 1], az = pos[i1 * 3 + 2] - pos[i0 * 3 + 2], bx = pos[i2 * 3] - pos[i0 * 3], by = pos[i2 * 3 + 1] - pos[i0 * 3 + 1], bz = pos[i2 * 3 + 2] - pos[i0 * 3 + 2]; const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz); if (l > 0) [i0, i1, i2].forEach((i) => { cantos++; if ((nx * A.normal.getX(i) + ny * A.normal.getY(i) + nz * A.normal.getZ(i)) / l > 0.9995) planos++; }); }
    }
    let idx = tmp.slice(0, k);
    /* peças soltas dentro da malha (os quatro pés de uma mesa fundida, por exemplo) */
    const np = porPos.rep.length, pai = new Int32Array(np); for (let i = 0; i < np; i++) pai[i] = i; const raiz = (x) => { while (pai[x] !== x) { pai[x] = pai[pai[x]]; x = pai[x]; } return x; };
    for (let t = 0; t < k; t += 3) { const a = raiz(pid[idx[t]]), b = raiz(pid[idx[t + 1]]); if (a !== b) pai[a] = b; const c = raiz(pid[idx[t + 2]]), d = raiz(b); if (c !== d) pai[c] = d; }
    const num = new Map(), comp = new Int32Array(nw); for (let i = 0; i < nw; i++) { const r = raiz(pid[i]); let c = num.get(r); if (c == null) { c = num.size; num.set(r, c); } comp[i] = c; }
    /* folha com frente e verso desenhados (o pneu do carro): cada triângulo tem um gêmeo ao contrário no mesmo lugar, e o simplificador junta os dois e
       abre buracos. Fica só a frente na conta; o verso é posto de volta no fim, igual a ela */
    const dupla = new Uint8Array(num.size); { const par = new Map(), gem = new Int32Array(k / 3).fill(-1), nd = new Int32Array(num.size), nt = new Int32Array(num.size); for (let t = 0; t < k; t += 3) { let a = pid[idx[t]], b = pid[idx[t + 1]], c = pid[idx[t + 2]], s = 1, x; if (a > b) { x = a; a = b; b = x; s = -s; } if (b > c) { x = b; b = c; c = x; s = -s; } if (a > b) { x = a; a = b; b = x; s = -s; } const ch2 = (a * np + b) * np + c, o = par.get(-ch2 * s); nt[comp[idx[t]]]++; if (o != null && gem[o] < 0) { gem[o] = t / 3; gem[t / 3] = -2; nd[comp[idx[t]]] += 2; } else par.set(ch2 * s, t / 3); }
      let tem = false; for (let c = 0; c < num.size; c++) if (nt[c] && nd[c] >= nt[c] * 0.98) { dupla[c] = 1; tem = true; } if (tem) { const n2 = []; for (let t = 0; t < k; t += 3) if (!(dupla[comp[idx[t]]] && gem[t / 3] === -2)) n2.push(idx[t], idx[t + 1], idx[t + 2]); idx = Uint32Array.from(n2); } }
    const p = { g, tex, S, mn, mx, idx, dupla, tris: k / 3, trisOrig: nt0, wpos, rep: W.rep, comp, nComp: num.size, pid, facetado: cantos > 0 && planos / cantos > 0.985, matV: grupos ? matV : null, pecas: null, niveis: new Map(), at: null, trava: null };
    if (tex) {   /* atributos que contam no erro: normal e UV (peso da UV = inverso da densidade média, como recomenda o meshoptimizer) */
      let area = 0; for (let t = 0; t < k; t += 3) { const u = (i) => A.uv.getX(W.rep[i]), v = (i) => A.uv.getY(W.rep[i]), a = idx[t], b = idx[t + 1], c = idx[t + 2]; area += Math.abs((u(b) - u(a)) * (v(c) - v(a)) - (u(c) - u(a)) * (v(b) - v(a))) / 2; }
      p.pesos = [0.25, 0.25, 0.25, 0, 0]; p.pesos[3] = p.pesos[4] = Math.min(100, 0.5 / Math.sqrt(Math.max(1e-6, area / Math.max(1, k / 3)))); p.at = new Float32Array(nw * 5); p.trava = new Uint8Array(nw); const prim = new Map();
      for (let i = 0; i < nw; i++) { const r = W.rep[i]; if (A.normal) { p.at[i * 5] = A.normal.getX(r); p.at[i * 5 + 1] = A.normal.getY(r); p.at[i * 5 + 2] = A.normal.getZ(r); } p.at[i * 5 + 3] = A.uv.getX(r); p.at[i * 5 + 4] = A.uv.getY(r); const j = prim.get(pid[i]); if (j == null) prim.set(pid[i], i); else if (Math.abs(p.at[i * 5 + 3] - p.at[j * 5 + 3]) > 1e-3 || Math.abs(p.at[i * 5 + 4] - p.at[j * 5 + 4]) > 1e-3) { p.trava[i] = 2; p.trava[j] = 2; } }
    }
    else if (A.color) {   /* manchas e listras pintadas nos vértices: a cor também conta no erro, senão a pele de leopardo vira borrão */
      p.at = new Float32Array(nw * 5); p.pesos = [0.35, 0.35, 0.35, 0, 0]; let dif = 0; for (let i = 0; i < nw; i++) { const r = W.rep[i], R = A.color.getX(r), G = A.color.getY(r), B = A.color.getZ(r); p.at[i * 5] = R; p.at[i * 5 + 1] = G; p.at[i * 5 + 2] = B; dif = Math.max(dif, Math.abs(R - p.at[0]), Math.abs(G - p.at[1]), Math.abs(B - p.at[2])); } if (dif < 0.03) p.at = null;
    }
    return (cx[ch] = p);
  }

  // ─────────────────────────── medidas de cada peça solta ───────────────────────────
  /** eixos principais (Jacobi 3×3) */
  function eixos(C) {
    const a = [[C[0], C[1], C[2]], [C[1], C[3], C[4]], [C[2], C[4], C[5]]], v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let s = 0; s < 24; s++) { let p = 0, q = 1, m = Math.abs(a[0][1]); if (Math.abs(a[0][2]) > m) { m = Math.abs(a[0][2]); p = 0; q = 2; } if (Math.abs(a[1][2]) > m) { m = Math.abs(a[1][2]); p = 1; q = 2; } if (m < 1e-15) break; const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(th), s2 = Math.sin(th); for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s2 * y; a[k][q] = s2 * x + c * y; } for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s2 * y; a[q][k] = s2 * x + c * y; } for (let k = 0; k < 3; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s2 * y; v[k][q] = s2 * x + c * y; } }
    return [0, 1, 2].map((k) => { const e = [v[0][k], v[1][k], v[2][k]], l = Math.hypot(e[0], e[1], e[2]) || 1; return e.map((x) => x / l); });
  }
  /** distância ao quadrado do ponto (x, y, z) ao triângulo que começa em idx[t] */
  function ate(X, I, t, x, y, z) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = X[a], ay = X[a + 1], az = X[a + 2], ux = X[b] - ax, uy = X[b + 1] - ay, uz = X[b + 2] - az, vx = X[c] - ax, vy = X[c + 1] - ay, vz = X[c + 2] - az, px = x - ax, py = y - ay, pz = z - az;
    const d1 = ux * px + uy * py + uz * pz, d2 = vx * px + vy * py + vz * pz, q = (s, r) => (px - ux * s - vx * r) ** 2 + (py - uy * s - vy * r) ** 2 + (pz - uz * s - vz * r) ** 2; if (d1 <= 0 && d2 <= 0) return q(0, 0);
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, d3 = d1 - uu, d4 = d2 - uv; if (d3 >= 0 && d4 <= d3) return q(1, 0); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return q(d1 / (d1 - d3 || 1), 0);
    const d5 = d1 - uv, d6 = d2 - vv; if (d6 >= 0 && d5 <= d6) return q(0, 1); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return q(0, d2 / (d2 - d6 || 1)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1); return q(1 - w, w); }
    const den = va + vb + vc || 1; return q(vb / den, vc / den);
  }
  function medir(p) {
    if (p.pecas) return p.pecas; const n = p.nComp, X = p.wpos, L = []; for (let c = 0; c < n; c++) L.push({ id: c, tris: 0, area: 0, vol: 0, m: [0, 0, 0], C: [0, 0, 0, 0, 0, 0], v: [], cor: null, mat: 0, ref: -1, maior: 0 });
    const visto = new Uint8Array(X.length / 3), tris = L.map(() => []);
    for (let t = 0; t < p.idx.length; t += 3) {
      const a = p.idx[t], b = p.idx[t + 1], c = p.idx[t + 2], q = L[p.comp[a]], A = [X[a * 3], X[a * 3 + 1], X[a * 3 + 2]], B = [X[b * 3], X[b * 3 + 1], X[b * 3 + 2]], D = [X[c * 3], X[c * 3 + 1], X[c * 3 + 2]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0], ar = Math.hypot(nx, ny, nz) / 2;
      q.tris++; tris[q.id].push(t); q.area += ar; q.vol += ((A[0] - p.mn[0]) * nx + (A[1] - p.mn[1]) * ny + (A[2] - p.mn[2]) * nz) / 6; if (ar > q.maior) { q.maior = ar; q.ref = a; } for (let k = 0; k < 3; k++) q.m[k] += ar * (A[k] + B[k] + D[k]) / 3; [a, b, c].forEach((i) => { if (!visto[i]) { visto[i] = 1; q.v.push(i); } });
    }
    L.forEach((q) => { if (q.area > 0) for (let k = 0; k < 3; k++) q.m[k] /= q.area; });
    for (let t = 0; t < p.idx.length; t += 3) { const q = L[p.comp[p.idx[t]]]; for (let j = 0; j < 3; j++) { const i = p.idx[t + j], x = X[i * 3] - q.m[0], y = X[i * 3 + 1] - q.m[1], z = X[i * 3 + 2] - q.m[2], C = q.C; C[0] += x * x; C[1] += x * y; C[2] += x * z; C[3] += y * y; C[4] += y * z; C[5] += z * z; } }
    const caixa = (q, E) => { const a = [1e30, 1e30, 1e30], b = [-1e30, -1e30, -1e30]; q.v.forEach((i) => { for (let k = 0; k < 3; k++) { const d = X[i * 3] * E[k][0] + X[i * 3 + 1] * E[k][1] + X[i * 3 + 2] * E[k][2]; if (d < a[k]) a[k] = d; if (d > b[k]) b[k] = d; } }); return { E, a, b, vol: (b[0] - a[0]) * (b[1] - a[1]) * (b[2] - a[2]) }; };
    L.forEach((q) => {
      if (!q.tris) { q.s = 0; return; } let cx = caixa(q, [[1, 0, 0], [0, 1, 0], [0, 0, 1]]); if (q.tris > 12) { const o = caixa(q, eixos(q.C)); if (o.vol < cx.vol * 0.72) cx = o; } q.cx = cx; const t = [0, 1, 2].map((k) => cx.b[k] - cx.a[k]), mai = Math.max(...t); q.s = Math.hypot(...t); q.fina = Math.min(...t) < mai * 0.004; q.cheia = cx.vol > 0 && !p.dupla[q.id] ? Math.min(1, Math.abs(q.vol) / cx.vol) : 0;
      /* o ponto da caixa que fica mais longe da peça é o que a caixa inventaria: cantos, arestas e centros. Só os cantos não bastam: a lateral do carro tem
         os quatro cantos no lugar e um vão no meio da aresta de baixo, e a caixa tampava as rodas */
      let pior = 0; if (q.tris > 12 && !q.fina && q.cheia >= 0.5) { const F = [0, 0.2, 0.4, 0.6, 0.8, 1], TR = tris[q.id], pulo = Math.max(1, Math.ceil(TR.length / 1500)); F.forEach((fx) => F.forEach((fy) => F.forEach((fz) => { const beira = (fx === 0 || fx === 1) + (fy === 0 || fy === 1) + (fz === 0 || fz === 1); if (beira < 2) return; const f = [fx, fy, fz], w = [0, 1, 2].map((k) => cx.a[k] + (cx.b[k] - cx.a[k]) * f[k]), x = w[0] * cx.E[0][0] + w[1] * cx.E[1][0] + w[2] * cx.E[2][0], y = w[0] * cx.E[0][1] + w[1] * cx.E[1][1] + w[2] * cx.E[2][1], z = w[0] * cx.E[0][2] + w[1] * cx.E[1][2] + w[2] * cx.E[2][2]; let d = 1e30; for (let i = 0; i < TR.length && d > pior; i += pulo) { const e = ate(X, p.idx, TR[i], x, y, z); if (e < d) d = e; } if (d > pior && d < 1e30) pior = d; }))); } q.canto = Math.sqrt(pior); q.ab = caixa(q, [[1, 0, 0], [0, 1, 0], [0, 0, 1]]); q.v = null;
    });
    return (p.pecas = L);
  }
  const viraCaixa = (q, erro) => q.tris > 12 && !q.fina && q.cheia >= 0.5 && erro >= q.canto * 0.55 && erro > 0;

  // ─────────────────────────── níveis ───────────────────────────
  function reduzir(p, idx, erro) {
    if (idx.length <= 6 || !M) return idx; const X = window.RepolFino377; if (X) return X.ate(p, erro).idx;   /* [377ª] uma aresta por vez: não junta por cima das costuras nem abre buracos */
    try { const r = p.at ? M.simplifyWithAttributes(idx, p.wpos, 3, p.at, 5, p.pesos, erro < p.S * 0.04 ? p.trava : null, 0, erro, p.tex ? ['ErrorAbsolute', 'Prune', 'Permissive', 'ErrorClamped'] : ['ErrorAbsolute', 'Prune', 'ErrorClamped']) : M.simplify(idx, p.wpos, 3, 0, erro, ['ErrorAbsolute', 'Prune']); return r[0]; } catch (e) { return idx; }
  }
  /** resultado do degrau k (erro em metros = BASE · S · RAZAO^k) para uma malha com a escala dada; os degraus partem um do outro.
   *  teto = o maior erro com que uma peça pode sumir ou perder a forma (6 % do objeto): acima dele as peças grandes só podem virar caixa —
   *  no monitor, a coluna e a base continuam lá mesmo no último nível antes da caixa. */
  function degrau(p, k, erroCaixa, teto) {
    const erroLocal = Math.min(erroCaixa, teto || erroCaixa), ch = erroCaixa.toPrecision(5) + '|' + erroLocal.toPrecision(5); let r = p.niveis.get(ch); if (r) return r; let ant = p.idx, mk = -1; p.niveis.forEach((x) => { if (x.k < k && x.k > mk && x.erro < erroLocal) { mk = x.k; ant = x.idx; } });
    let idx = reduzir(p, ant, erroLocal); const L = medir(p), n = new Int32Array(p.nComp), ar = new Float64Array(p.nComp), X = p.wpos;
    const conta = () => { n.fill(0); ar.fill(0); for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, k = p.comp[idx[t]], ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2]; n[k]++; ar[k] += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; } }; conta();
    /* chapa mais fina do que o erro (a lateral do gabinete, 0,8 mm): as duas faces se juntam e a peça inteira some, mesmo tendo 40 cm. Peça grande que
       perde a superfície volta a ser o que era no degrau anterior, ou vira caixa (o tamanho e o lugar ficam) */
    /* a lâmina da faca é mais fina do que o erro: some, e o cabo (a mesma peça) fica. A área quase não muda, o comprimento sim: a peça que perde uma ponta
       também volta ao degrau anterior */
    const ext = new Float64Array(p.nComp * 6); for (let i = 0; i < ext.length; i++) ext[i] = i % 2 ? -1e30 : 1e30; for (let t = 0; t < idx.length; t++) { const i = idx[t], c = p.comp[i], E = L[c].cx.E; for (let k = 0; k < 3; k++) { const d = X[i * 3] * E[k][0] + X[i * 3 + 1] * E[k][1] + X[i * 3 + 2] * E[k][2], j = c * 6 + k * 2; if (d < ext[j]) ext[j] = d; if (d > ext[j + 1]) ext[j + 1] = d; } }
    const perdePonta = (c, q) => { for (let k = 0; k < 3; k++) { const l = q.cx.b[k] - q.cx.a[k], f = l - Math.max(0, ext[c * 6 + k * 2 + 1] - ext[c * 6 + k * 2]); if (f > erroLocal * 2.6 && f > l * 0.1) return true; } return false; };
    const caixas = new Uint8Array(p.nComp), volta = new Uint8Array(p.nComp); let alguma = false;
    for (let c = 0; c < p.nComp; c++) { const q = L[c]; if (!q.tris || q.s <= erroLocal * 1.6) continue; if (viraCaixa(q, erroCaixa)) { caixas[c] = 1; continue; } if (q.tris <= 12 ? n[c] < q.tris && ar[c] < q.area * 0.97 : ar[c] < q.area * 0.6 || perdePonta(c, q)) { if (q.tris > 12 && q.cheia >= 0.5) caixas[c] = 1; else { volta[c] = 1; alguma = true; } } }
    if (alguma) { const L2 = []; for (let t = 0; t < idx.length; t += 3) if (!volta[p.comp[idx[t]]]) L2.push(idx[t], idx[t + 1], idx[t + 2]); for (let t = 0; t < ant.length; t += 3) if (volta[p.comp[ant[t]]]) L2.push(ant[t], ant[t + 1], ant[t + 2]); idx = Uint32Array.from(L2); conta(); }
    let tris = 0, cxs = 0; for (let c = 0; c < p.nComp; c++) { if (caixas[c]) { tris += 12; cxs++; } else tris += p.dupla[c] ? n[c] * 2 : n[c]; }
    r = { k, erro: erroLocal, erroCaixa, idx, tris, cxs, caixas }; p.niveis.set(ch, r); return r;
  }

  // ─────────────────────────── geometria final ───────────────────────────
  const FACES = [[0, 1, 3, 2], [5, 4, 6, 7], [4, 0, 2, 6], [1, 5, 7, 3], [4, 5, 1, 0], [2, 3, 7, 6]];   /* cantos (bit0 = eixo 0, bit1 = eixo 1, bit2 = eixo 2) */
  function montar(T, p, r, comCaixaMinima) {
    const A = p.g.attributes, L = !r.caixas && (r.tris || !comCaixaMinima) ? null : medir(p) /* [378ª] a medida de cada peça solta só serve para as que viram caixa */, nomes = Object.keys(A).filter((k) => k !== 'position' && k !== 'normal' && (k !== 'uv' || true)), pos = [], nor = [], ex = nomes.map(() => []), ind = [], matT = [], X = p.wpos, emCaixa = Uint8Array.from(r.caixas || new Uint8Array(p.nComp)); const sobrou = r.idx.length;
    if (comCaixaMinima && !r.tris) { let m = -1, a = -1; L.forEach((q, c) => { if (q.tris && q.area > a) { a = q.area; m = c; } }); if (m >= 0) emCaixa[m] = 2; }
    const poe = (w, nx, ny, nz) => { const i = pos.length / 3, v = p.rep[w]; pos.push(X[w * 3], X[w * 3 + 1], X[w * 3 + 2]); nor.push(nx, ny, nz); nomes.forEach((nm, j) => { const at = A[nm]; for (let c = 0; c < at.itemSize; c++) ex[j].push(c === 0 ? at.getX(v) : c === 1 ? at.getY(v) : c === 2 ? at.getZ(v) : at.getW(v)); }); return i; };
    /* triângulos que ficam */
    const tri = []; for (let t = 0; t < sobrou; t += 3) if (!emCaixa[p.comp[r.idx[t]]]) tri.push(t);
    if (p.tex && A.normal) { const ja = new Map(); tri.forEach((t) => { for (let j = 0; j < 3; j++) { const w = r.idx[t + j]; let i = ja.get(w); if (i == null) { const v = p.rep[w]; i = poe(w, A.normal.getX(v), A.normal.getY(v), A.normal.getZ(v)); ja.set(w, i); } ind.push(i); } matT.push(p.matV ? p.matV[p.rep[r.idx[t]]] : 0); }); }
    else {
      const nf = new Float32Array(tri.length * 3), viz = new Map(); tri.forEach((t, f) => { const a = r.idx[t] * 3, b = r.idx[t + 1] * 3, c = r.idx[t + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2]; nf[f * 3] = uy * vz - uz * vy; nf[f * 3 + 1] = uz * vx - ux * vz; nf[f * 3 + 2] = ux * vy - uy * vx; for (let j = 0; j < 3; j++) { const k = p.pid[r.idx[t + j]]; const l = viz.get(k); if (l) l.push(f); else viz.set(k, [f]); } });
      const un = (f) => Math.hypot(nf[f * 3], nf[f * 3 + 1], nf[f * 3 + 2]) || 1e-20, lim = p.facetado ? 0.9995 : Math.cos(50 * Math.PI / 180), ja = new Map();
      tri.forEach((t, f) => { const lf = un(f); for (let j = 0; j < 3; j++) { const w = r.idx[t + j]; let x = 0, y = 0, z = 0; viz.get(p.pid[w]).forEach((h) => { const d = (nf[f * 3] * nf[h * 3] + nf[f * 3 + 1] * nf[h * 3 + 1] + nf[f * 3 + 2] * nf[h * 3 + 2]) / (lf * un(h)); if (d >= lim) { x += nf[h * 3]; y += nf[h * 3 + 1]; z += nf[h * 3 + 2]; } }); const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const k = w + '|' + Math.round(x * 200) + ',' + Math.round(y * 200) + ',' + Math.round(z * 200); let i = ja.get(k); if (i == null) { i = poe(w, x, y, z); ja.set(k, i); } ind.push(i); } matT.push(p.matV ? p.matV[p.rep[r.idx[t]]] : 0); });
    }
    /* o verso das folhas de duas faces */
    if (p.dupla.some((x) => x)) { const rev = new Map(), vira = (i) => { let j = rev.get(i); if (j == null) { j = pos.length / 3; pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); nor.push(-nor[i * 3], -nor[i * 3 + 1], -nor[i * 3 + 2]); nomes.forEach((nm, m) => { const z = A[nm].itemSize; for (let c = 0; c < z; c++) ex[m].push(ex[m][i * z + c]); }); rev.set(i, j); } return j; }; tri.forEach((t, f) => { if (!p.dupla[p.comp[r.idx[t]]]) return; ind.push(vira(ind[f * 3]), vira(ind[f * 3 + 2]), vira(ind[f * 3 + 1])); matT.push(matT[f]); }); }
    /* peças que viraram caixa */
    for (let c = 0; c < p.nComp; c++) if (emCaixa[c]) {
      const q = L[c], b = q.cx, E = b.E, v0 = p.rep[q.ref], t = [0, 1, 2].map((k) => b.b[k] - b.a[k]), mir = E[0][0] * (E[1][1] * E[2][2] - E[1][2] * E[2][1]) - E[0][1] * (E[1][0] * E[2][2] - E[1][2] * E[2][0]) + E[0][2] * (E[1][0] * E[2][1] - E[1][1] * E[2][0]) < 0; const uv = nomes.indexOf('uv'); let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9; if (uv >= 0 && p.tex) for (let i = 0; i < p.comp.length; i++) if (p.comp[i] === c) { const u = A.uv.getX(p.rep[i]), w = A.uv.getY(p.rep[i]); if (u < u0) u0 = u; if (u > u1) u1 = u; if (w < w0) w0 = w; if (w > w1) w1 = w; }
      const cn = []; for (let k = 0; k < 8; k++) { const w = [0, 1, 2].map((e) => (k >> e & 1 ? b.b[e] : b.a[e])); cn.push([0, 1, 2].map((e) => w[0] * E[0][e] + w[1] * E[1][e] + w[2] * E[2][e])); } void t;
      const cor = nomes.indexOf('color'); let cm = null; if (cor >= 0) { cm = [0, 0, 0, 0]; let n = 0; for (let i = 0; i < p.comp.length; i++) if (p.comp[i] === c) { const v = p.rep[i]; cm[0] += A.color.getX(v); cm[1] += A.color.getY(v); cm[2] += A.color.getZ(v); cm[3] += A.color.itemSize > 3 ? A.color.getW(v) : 1; n++; } cm = cm.map((x) => x / Math.max(1, n)); }
      FACES.forEach((F) => {
        const ord = mir ? [F[0], F[3], F[2], F[1]] : F, a = cn[ord[0]], d = cn[ord[1]], e = cn[ord[2]], ux = d[0] - a[0], uy = d[1] - a[1], uz = d[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        /* sentido: sempre para fora */
        const ce = [0, 1, 2].map((k) => (cn[0][k] + cn[7][k]) / 2), fora = nx * (a[0] - ce[0]) + ny * (a[1] - ce[1]) + nz * (a[2] - ce[2]) >= 0, S = fora ? 1 : -1, i0 = pos.length / 3; ord.forEach((k, j) => { pos.push(cn[k][0], cn[k][1], cn[k][2]); nor.push(nx * S, ny * S, nz * S); nomes.forEach((nm, m) => { const at = A[nm]; for (let h = 0; h < at.itemSize; h++) { let x = h === 0 ? at.getX(v0) : h === 1 ? at.getY(v0) : h === 2 ? at.getZ(v0) : at.getW(v0); if (nm === 'uv' && u1 > u0) x = h === 0 ? (j === 0 || j === 3 ? u0 : u1) : (j < 2 ? w0 : w1); if (nm === 'color' && cm) x = cm[h]; ex[m].push(x); } }); });
        if (fora) ind.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); else ind.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2); const mm = p.matV ? p.matV[v0] : 0; matT.push(mm, mm);
      });
    }
    const g = new T.BufferGeometry(), nv = pos.length / 3; g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); nomes.forEach((nm, j) => { const at = A[nm]; g.setAttribute(nm, new T.Float32BufferAttribute(ex[j], at.itemSize)); });
    if (p.matV) { const por = new Map(); matT.forEach((m, f) => { const l = por.get(m); if (l) l.push(f); else por.set(m, [f]); }); const nI = []; [...por.keys()].sort((a, b) => a - b).forEach((m) => { const i0 = nI.length; por.get(m).forEach((f) => nI.push(ind[f * 3], ind[f * 3 + 1], ind[f * 3 + 2])); g.addGroup(i0, nI.length - i0, m); }); g.setIndex(nv > 65535 ? new T.Uint32BufferAttribute(nI, 1) : new T.Uint16BufferAttribute(nI, 1)); }
    else { g.setIndex(nv > 65535 ? new T.Uint32BufferAttribute(ind, 1) : new T.Uint16BufferAttribute(ind, 1)); if (p.g.groups && p.g.groups.length) g.addGroup(0, ind.length, p.g.groups[0].materialIndex || 0); }
    if (!nv) { g.boundingBox = new T.Box3(new T.Vector3(p.mn[0], p.mn[1], p.mn[2]), new T.Vector3(p.mx[0], p.mx[1], p.mx[2])); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere()); } else { g.computeBoundingBox(); g.computeBoundingSphere(); }
    g.userData = Object.assign({}, p.g.userData, { repol375: true }); return g;
  }

  // ─────────────────────────── objeto inteiro ───────────────────────────
  const invisivel = (k) => !k || k.visible === false || (k.transparent && k.opacity <= 0.001) || k.colorWrite === false;
  function serve(m) {
    if (!m.isMesh || m.isSkinnedMesh || !m.geometry || !m.geometry.attributes || !m.geometry.attributes.position || !m.geometry.attributes.position.count) return false; const L = Array.isArray(m.material) ? m.material : [m.material], g = m.geometry, u = m.userData || {};
    if (L.every(invisivel) || L.some((k) => k && (k.isShaderMaterial || k.isRawShaderMaterial))) return false; if (u.semRepol375 || u.lod351 || u.lod375 || u.semPick && u.destaque) return false; if (g.morphAttributes && Object.keys(g.morphAttributes).length) return false; if (g.attributes.position.isInterleavedBufferAttribute || g.attributes.position.usage === 35048 /* se mexe por vértice */) return false;
    const n = g.index ? g.index.count : g.attributes.position.count; if (g.drawRange && g.drawRange.count !== Infinity && g.drawRange.count < n) return false; return n >= 3;
  }
  /** peça que o usuário mexe: porta, gaveta, botão… (nunca some) */
  function temFuncao(m, topos) { for (let p = m; p && topos.indexOf(p) < 0; p = p.parent) { const u = p.userData || {}; if (u.parte != null || u.acao != null || u.movel != null || u.abre != null) return true; } return !!(m.userData && m.userData.parte != null); }
  /** junta as malhas do objeto: { itens: [{ m, p, esc, n }], S, tris, fixos } */
  function levantar(T, topos, originalDe, minFuncao) {
    const itens = [], cx = new T.Box3(), b = new T.Box3(), v = new T.Vector3(); let tris = 0, fixos = 0;
    topos.forEach((t) => { if (t.updateWorldMatrix) t.updateWorldMatrix(true, true); });
    topos.forEach((t) => t.traverse((m) => {
      if (!m.isMesh || !m.geometry || !m.geometry.attributes || !m.geometry.attributes.position) return; const g0 = originalDe ? originalDe(m) : null, atual = m.geometry; if (g0) m.geometry = g0;
      try { const ok = serve(m), g = m.geometry, n = Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3), k = m.isInstancedMesh ? m.count : 1, L = Array.isArray(m.material) ? m.material : [m.material]; if (L.every(invisivel)) return; if (!ok) { fixos += n * k; return; } const p = preparar(m); if (!p) { fixos += n * k; return; }
        const e = m.matrixWorld.elements; let esc = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])) || 1; if (m.isInstancedMesh && m.count) { const mi = new T.Matrix4(); m.getMatrixAt(0, mi); mi.decompose(new T.Vector3(), new T.Quaternion(), v); esc *= Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) || 1; }
        if (!g.boundingBox) g.computeBoundingBox(); b.copy(g.boundingBox).applyMatrix4(m.matrixWorld); cx.union(b); itens.push({ m, p, esc, n: k, func: temFuncao(m, topos) || !!(minFuncao && b.getSize(v).length() >= minFuncao), g0: g }); tris += n * k; } finally { if (m.geometry !== atual) m.geometry = atual; }
    }));
    return { T, cx, itens, S: cx.isEmpty() ? 0 : cx.getSize(v).length(), tris, fixos };
  }
  /** o objeto inteiro ainda ocupa o mesmo lugar? Mil espelhos pequenos são o campo da usina: cada um é menor do que o erro, mas todos juntos são o objeto */
  function ocupa(O, k, erro) {
    const T = O.T, B = new T.Box3(), b = new T.Box3(), M = new T.Matrix4(); O.itens.forEach((i) => {
      const r = degrau(i.p, k, erro / i.esc, O.S * TETO / i.esc); if (!r.ab) { const L = medir(i.p), v = new Uint8Array(i.p.nComp); for (let t = 0; t < r.idx.length; t += 3) v[i.p.comp[r.idx[t]]] = 1; const a = [1e30, 1e30, 1e30], c = [-1e30, -1e30, -1e30]; L.forEach((q, n) => { if (q.tris && (v[n] || r.caixas[n])) for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], q.ab.a[j]); c[j] = Math.max(c[j], q.ab.b[j]); } }); r.ab = { a, c }; }
      if (r.ab.a[0] > r.ab.c[0]) { if (!i.func) return; b.copy(i.p.g.boundingBox); } else { b.min.fromArray(r.ab.a); b.max.fromArray(r.ab.c); }
      if (i.m.isInstancedMesh) { const p0 = Math.max(1, Math.floor(i.m.count / 200)), c = new T.Box3(); for (let n = 0; n < i.m.count; n += p0) { i.m.getMatrixAt(n, M); B.union(c.copy(b).applyMatrix4(M).applyMatrix4(i.m.matrixWorld)); } } else B.union(b.applyMatrix4(i.m.matrixWorld));
    });
    return !B.isEmpty() && Math.max(B.min.distanceTo(O.cx.min), B.max.distanceTo(O.cx.max)) <= O.S * 0.075;
  }
  function total(O, k, erro) { let s = 0; const feito = new Map(); O.itens.forEach((i) => { const ch = i.esc.toPrecision(6); let mm = feito.get(i.p); if (!mm) feito.set(i.p, (mm = new Map())); let r = mm.get(ch); if (!r) { r = degrau(i.p, k, erro / i.esc, O.S * TETO / i.esc); mm.set(ch, r); } s += (r.tris || (i.func ? 12 : 0)) * i.n; }); return s; }
  /** o erro (m) que deixa o objeto com no máximo `alvo` triângulos. limite = maior erro aceito (fração do objeto): em “Silhueta” a forma vale mais do que a quantidade */
  function procurar(O, alvo, limite) {
    const lim = O.S * (limite || 1);
    if (alvo >= O.tris || !O.itens.length) return { k: -1, erro: 0, tris: O.tris }; const feitos = []; let ant = { k: -1, erro: 0, tris: O.tris };
    for (let k = 0; k < PASSOS; k++) { const erro = O.S * BASE * Math.pow(RAZAO, k); if (erro > lim && k) break; const t = total(O, k, erro); if (t < ant.tris * 0.97 && k > 6 && !ocupa(O, k, erro)) break; feitos.push({ k, erro, tris: t }); if (t <= alvo) { /* afina entre os dois degraus */ let a = ant.erro || erro / RAZAO, b = erro, me = { k, erro, tris: t }; for (let i = 1; i <= 3 && me.tris < alvo * 0.93; i++) { const c = Math.sqrt(a * b), kk = k - 1 + i / 8, x = total(O, kk, c); if (x <= alvo) { b = c; me = { k: kk, erro: c, tris: x }; } else a = c; } return me; } ant = { k, erro, tris: t }; }
    /* não dá para chegar à quantidade pedida (cada peça precisa de pelo menos uma caixa): fica o primeiro degrau que já está perto do menor possível,
       em vez do erro máximo, que só estragaria a forma sem poupar nada */
    const menor = feitos.reduce((m, x) => Math.min(m, x.tris), O.tris); return feitos.find((x) => x.tris <= menor * 1.06) || ant;
  }

  // ─────────────────────────── guarda das malhas prontas (o objeto refeito a cada E não é recalculado) ───────────────────────────
  const GUARDA = new Map(), GMAX = 2500;
  function impressao(p) { if (p.hash) return p.hash; let h = 2166136261, h2 = 5381; const f = (a) => { const u = new Int32Array(a.buffer, a.byteOffset, a.length); for (let i = 0; i < u.length; i++) { h = Math.imul(h ^ u[i], 16777619); h2 = Math.imul(h2, 33) ^ u[i]; } }; f(p.wpos); f(p.idx); if (p.at) f(p.at); const c = p.g.attributes.color; if (c && c.array instanceof Float32Array) f(c.array); return (p.hash = (h >>> 0).toString(36) + (h2 >>> 0).toString(36) + p.idx.length + (p.matV ? 'm' : '') + (p.tex ? 't' : '')); }
  function pronta(T, i, erro, k, S) {
    const loc = erro / i.esc, teto = S * TETO / i.esc, ch = impressao(i.p) + '|' + loc.toPrecision(5) + (loc > teto ? '^' + teto.toPrecision(4) : '') + (i.func ? 'f' : ''); let g = GUARDA.get(ch); if (g) { GUARDA.delete(ch); GUARDA.set(ch, g); return g; }
    const r = degrau(i.p, k, loc, teto); if (r.tris >= i.p.tris && !r.cxs && i.p.tris === i.p.trisOrig) g = i.p.g; else g = montar(T, i.p, r, i.func); GUARDA.set(ch, g); if (GUARDA.size > GMAX) GUARDA.delete(GUARDA.keys().next().value); return g;
  }

  window.RepolNucleo375 = { PASSOS, RAZAO, BASE, TETO, pronto, estaPronto: () => !!M, preparar, medir, levantar, procurar, total, pronta, impressao, montar, degrau, serve, ate, limpar: () => GUARDA.clear(), GUARDA };
})();
