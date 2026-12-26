/* js/repoligonador-fino-377.js — [377ª rodada, lote 2] REPOLIGONADOR FINO: UMA ARESTA POR VEZ, SEM ABRIR BURACOS (window.RepolFino377)
 *
 * Pedido (verbatim): "sobre o poligonador, refine-o. De modo que seja possível ter maior controle sobre a quantidade de faces, arestas, vértices, ao
 * se estar desmarcada a opção 'Encaixar nos níveis'. Pesquise sobre como poder fazer isso de forma mais robusta, sem deixar partes abertas onde não
 * tinham antes. […] Deve promover um refinamento, mantendo características, enquanto vai diminuindo os polígonos até onde for possível para a
 * quantidade de polígonos definida. […] Fiz o teste com o objeto 'Esponja de banho (oval, macia)' (acabou ficando algumas partes sem faces e, em
 * baixo, ficou com um buraco)."
 *
 * CAUSA DO BURACO: o cálculo anterior (js/repoligonador-nucleo-375.js) andava em 29 degraus de erro; em peças com textura ele liberava juntar vértices
 * por cima das costuras da textura, e juntava num mesmo resultado pedaços de dois degraus diferentes. As duas coisas podem separar faces vizinhas.
 *
 * COMO É AGORA (nota de pesquisa 277): malha progressiva (Hoppe, 1996; é o que os motores de jogo usam para os níveis de detalhe). Cada passo junta UMA
 * aresta: o vértice v vai para o vizinho u, e saem os triângulos dos dois lados dela. A ordem é a do erro quadrático de Garland e Heckbert (a distância
 * aos planos das faces originais): primeiro saem os pontos de regiões planas, que não mudam nada, depois os arredondados miúdos, e a forma geral por
 * último. A lista de passos fica guardada, e qualquer quantidade de triângulos é só "até qual passo ir". Por isso o ajuste anda de 1 ou 2 triângulos.
 *  • Nada se abre: um passo só vale se os vizinhos comuns de v e u forem exatamente os dos triângulos que saem (condição de elo). Uma malha fechada
 *    continua fechada; a beira de uma malha aberta só anda ao longo dela mesma.
 *  • Costura de textura, troca de material e beira aberta contam como planos extras: só somem quando o desvio delas também é pequeno.
 *  • Nenhuma face vira ao contrário nem se dobra sobre outra.
 *  • Nenhuma peça passa de um desvio de 9 % do tamanho dela: é o menor desenho em que ela ainda se reconhece (o mínimo que a tela informa). Peça quase
 *    quadrada vira uma caixa de 12 triângulos em vez de perder os cantos.
 *  • Peça solta pequena (parafuso, botão) sai inteira quando o erro chega à metade do tamanho dela, em vez de virar um caco. A peça maior e as que se
 *    mexem nunca saem.
 * Do nível "Blocos principais" para cima continua valendo o cálculo anterior (caixas). JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.RepolFino377) return;
  const N = window.RepolNucleo375; if (!N) return;
  const MAXT = 36000, SEQ = new WeakMap();

  // ───────────── a sequência de uma malha ─────────────
  function sequencia(p) {
    let s = SEQ.get(p); if (s) return s; const X = p.wpos, pid = p.pid, nw = pid.length, A = p.g.attributes; let base = p.idx, pre = null, erroPre = 0;
    if (base.length / 3 > MAXT && window.MeshoptSimplifier) { try { const r = MeshoptSimplifier.simplify(base, X, 3, MAXT * 3, p.S * 0.004, ['ErrorAbsolute']); if (r[0].length < base.length) { pre = r[0]; erroPre = r[1]; base = pre; } } catch (e) { /* segue com a malha inteira */ } }
    let np = 0; for (let i = 0; i < nw; i++) if (pid[i] >= np) np = pid[i] + 1; const nt = base.length / 3, W = Uint32Array.from(base), V = new Int32Array(nt * 3), P = new Float64Array(np * 3), viva = new Uint8Array(nt).fill(1);
    for (let i = 0; i < nw; i++) { const q = pid[i] * 3; P[q] = X[i * 3]; P[q + 1] = X[i * 3 + 1]; P[q + 2] = X[i * 3 + 2]; }
    const adj = new Array(np); for (let i = 0; i < nt * 3; i++) { V[i] = pid[W[i]]; const a = adj[V[i]]; if (a) a.push(i / 3 | 0); else adj[V[i]] = [i / 3 | 0]; }
    const Q = new Float64Array(np * 10), PW = new Float64Array(np);
    const plano = (v, a, b, c, d, w) => { const q = v * 10; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; };
    const NF = new Float64Array(nt * 3), bordas = new Map();
    for (let t = 0; t < nt; t++) {
      const a = V[t * 3] * 3, b = V[t * 3 + 1] * 3, c = V[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z), ar = l / 2; if (l > 0) { x /= l; y /= l; z /= l; } NF[t * 3] = x; NF[t * 3 + 1] = y; NF[t * 3 + 2] = z;
      const d = -(x * P[a] + y * P[a + 1] + z * P[a + 2]); for (let j = 0; j < 3; j++) { const v = V[t * 3 + j]; plano(v, x, y, z, d, ar); PW[v] += ar; const k = V[t * 3 + (j + 1) % 3], ch = v < k ? v * np + k : k * np + v, o = bordas.get(ch); if (o === undefined) bordas.set(ch, t * 3 + j); else if (o >= 0) { /* segundo lado: costura quando os cantos não são os mesmos */ const e = o % 3, ot = (o - e) / 3, w0 = W[ot * 3 + e], w1 = W[ot * 3 + (e + 1) % 3], g0 = W[t * 3 + j], g1 = W[t * 3 + (j + 1) % 3]; if ((w0 === g1 && w1 === g0) || (w0 === g0 && w1 === g1)) bordas.set(ch, -1); else { bordas.set(ch, -1); const costura = !p.tex || !A.uv || dife(w0, g1) || dife(w1, g0); if (costura) { cerca(ot, e, 1.5); cerca(t, j, 1.5); } } } }
    }
    function dife(a, b) { const i = p.rep[a], j = p.rep[b]; return Math.abs(A.uv.getX(i) - A.uv.getX(j)) > 1e-3 || Math.abs(A.uv.getY(i) - A.uv.getY(j)) > 1e-3; }
    /** plano de pé sobre a aresta e da face t: segura a beira (ou a costura) no lugar */
    function cerca(t, e, k) { const a = V[t * 3 + e], b = V[t * 3 + (e + 1) % 3], ex = P[b * 3] - P[a * 3], ey = P[b * 3 + 1] - P[a * 3 + 1], ez = P[b * 3 + 2] - P[a * 3 + 2], nx = NF[t * 3], ny = NF[t * 3 + 1], nz = NF[t * 3 + 2]; let x = ey * nz - ez * ny, y = ez * nx - ex * nz, z = ex * ny - ey * nx; const l = Math.hypot(x, y, z); if (!(l > 0)) return; x /= l; y /= l; z /= l; const d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]), w = (ex * ex + ey * ey + ez * ez) * k; plano(a, x, y, z, d, w); plano(b, x, y, z, d, w); }
    bordas.forEach((o) => { if (o >= 0) cerca(o / 3 | 0, o % 3, 8); }); bordas.clear();
    const valor = (v, x, y, z) => { const q = v * 10; return Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; };

    /* textura e cor: quanto a imagem escorregaria em volta de v se ele fosse para u */
    const attr = p.at ? { a: p.at, tex: p.tex } : null; let escUV = 0; if (attr && p.tex) { let aw = 0, au = 0; for (let t = 0; t < nt; t += Math.max(1, nt >> 11)) { const a = W[t * 3] * 5, b = W[t * 3 + 1] * 5, c = W[t * 3 + 2] * 5, U = p.at; au += Math.abs((U[b + 3] - U[a + 3]) * (U[c + 4] - U[a + 4]) - (U[c + 3] - U[a + 3]) * (U[b + 4] - U[a + 4])); const i = V[t * 3] * 3, j = V[t * 3 + 1] * 3, k = V[t * 3 + 2] * 3, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2]; aw += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); } escUV = au > 1e-12 ? Math.sqrt(aw / au) : 0; }
    function erroAttr(v, u) {
      if (!attr) return 0; const L = adj[v], U = attr.a, px = P[v * 3], py = P[v * 3 + 1], pz = P[v * 3 + 2]; let pior = 0, achou = false;
      for (let i = 0; i < L.length; i++) { const t = L[i], j = V[t * 3] === v ? 0 : V[t * 3 + 1] === v ? 1 : 2, a = V[t * 3 + (j + 1) % 3], b = V[t * 3 + (j + 2) % 3]; if (a === u || b === u) continue;
        const ax = P[a * 3] - P[u * 3], ay = P[a * 3 + 1] - P[u * 3 + 1], az = P[a * 3 + 2] - P[u * 3 + 2], bx = P[b * 3] - P[u * 3], by = P[b * 3 + 1] - P[u * 3 + 1], bz = P[b * 3 + 2] - P[u * 3 + 2], qx = px - P[u * 3], qy = py - P[u * 3 + 1], qz = pz - P[u * 3 + 2], aa = ax * ax + ay * ay + az * az, ab = ax * bx + ay * by + az * bz, bb = bx * bx + by * by + bz * bz, qa = qx * ax + qy * ay + qz * az, qb = qx * bx + qy * by + qz * bz, den = aa * bb - ab * ab; if (!(den > 1e-30)) continue; const s = (bb * qa - ab * qb) / den, r = (aa * qb - ab * qa) / den; if (s < -0.05 || r < -0.05 || s + r > 1.05) continue;
        const wu = parOf(v, u, W[t * 3 + j]); if (wu < 0) return 1e9; const k0 = W[t * 3 + j] * 5, k1 = W[t * 3 + (j + 1) % 3] * 5, k2 = W[t * 3 + (j + 2) % 3] * 5, k3 = wu * 5; let e; const dv = (c) => U[k3 + c] * (1 - s - r) + U[k1 + c] * s + U[k2 + c] * r - U[k0 + c];
        if (attr.tex) e = Math.hypot(dv(3), dv(4)) * escUV * 0.6 + Math.hypot(dv(0), dv(1), dv(2)) * p.S * 0.006; else e = Math.hypot(dv(0), dv(1), dv(2)) * p.S * 0.05; if (e > pior) pior = e; achou = true; }
      return achou ? pior : 0;
    }
    /** o canto de u que continua a mesma pele (textura, material) do canto w de v; -1 se a aresta não toca essa pele */
    function parOf(v, u, w) { const L = adj[v]; for (let i = 0; i < L.length; i++) { const t = L[i] * 3; let a = -1, b = -1; for (let j = 0; j < 3; j++) { if (V[t + j] === v) a = W[t + j]; else if (V[t + j] === u) b = W[t + j]; } if (b >= 0 && a === w) return b; } return -1; }

    const marca = new Int32Array(np), cont = new Int32Array(np); let mk = 0;
    /** vizinhos de v com a quantidade de triângulos em cada aresta (em cont); devolve a lista e se v pode sair */
    const vz = [], info = { beira: 0, ruim: false };
    function vizinhos(v) { mk++; vz.length = 0; info.beira = 0; info.ruim = false; const L = adj[v]; for (let i = 0; i < L.length; i++) { const t = L[i] * 3; for (let j = 0; j < 3; j++) { const k = V[t + j]; if (k === v) continue; if (marca[k] !== mk) { marca[k] = mk; cont[k] = 1; vz.push(k); } else cont[k]++; } } for (let i = 0; i < vz.length; i++) { const c = cont[vz[i]]; if (c === 1) info.beira++; else if (c > 2) info.ruim = true; } if (info.beira > 2) info.ruim = true; }
    const m2 = new Int32Array(np); let k2 = 0;
    /** o passo v → u mantém a malha inteira? (vizinhos(v) já chamado) */
    function vale(v, u) {
      const c = cont[u]; if (c > 2 || (info.beira && c !== 1)) return false; const Lu = adj[u], Lv = adj[v]; k2++; let comuns = 0;
      for (let i = 0; i < Lu.length; i++) { const t = Lu[i] * 3; for (let j = 0; j < 3; j++) { const k = V[t + j]; if (k !== u && k !== v && m2[k] !== k2) { m2[k] = k2; if (marca[k] === mk) comuns++; } } } if (comuns !== c) return false;
      let sobra = 0; const ux = P[u * 3], uy = P[u * 3 + 1], uz = P[u * 3 + 2];
      for (let i = 0; i < Lv.length; i++) {
        const t = Lv[i], j = V[t * 3] === v ? 0 : V[t * 3 + 1] === v ? 1 : 2, a = V[t * 3 + (j + 1) % 3], b = V[t * 3 + (j + 2) % 3]; if (a === u || b === u) continue; sobra++;
        if (m2[a] === k2 && m2[b] === k2) for (let h = 0; h < Lu.length; h++) { const q = Lu[h] * 3; let n = 0; for (let g = 0; g < 3; g++) if (V[q + g] === a || V[q + g] === b) n++; if (n === 2) return false; }   /* dobraria sobre uma face que já existe */
        if (parOf(v, u, W[t * 3 + j]) < 0) return false;
        const ax = P[a * 3] - ux, ay = P[a * 3 + 1] - uy, az = P[a * 3 + 2] - uz, bx = P[b * 3] - ux, by = P[b * 3 + 1] - uy, bz = P[b * 3 + 2] - uz, x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z), cx = ax - bx, cy = ay - by, cz = az - bz, mai = Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz); if (l < mai * 0.004) return false; if ((x * NF[t * 3] + y * NF[t * 3 + 1] + z * NF[t * 3 + 2]) / l < 0.25) return false;
      } return sobra > 0;
    }
    // fila (monte binário com versões)
    const ver = new Int32Array(np), alvo = new Int32Array(np).fill(-1), hv = [], hc = [], hs = [];
    const sobe = (v, c, s) => { let i = hv.length; hv.push(v); hc.push(c); hs.push(s); while (i) { const q = (i - 1) >> 1; if (hc[q] <= c) break; hv[i] = hv[q]; hc[i] = hc[q]; hs[i] = hs[q]; i = q; } hv[i] = v; hc[i] = c; hs[i] = s; };
    const tira = () => { const n = hv.length - 1, r = [hv[0], hc[0], hs[0]], v = hv.pop(), c = hc.pop(), s = hs.pop(); if (n) { let i = 0; for (;;) { let q = i * 2 + 1; if (q >= n) break; if (q + 1 < n && hc[q + 1] < hc[q]) q++; if (hc[q] >= c) break; hv[i] = hv[q]; hc[i] = hc[q]; hs[i] = hs[q]; i = q; } hv[i] = v; hc[i] = c; hs[i] = s; } return r; };
    const cs = [], eps = p.S * 1e-9, des = new Float64Array(np);
    /** quanto o ponto que sai fica longe da superfície que entra no lugar dele (a média dos planos sozinha deixaria uma barriga redonda virar um plano) */
    function longe(v, u) { const L = adj[v]; let m = 1e30; TRI[0] = u; for (let i = 0; i < L.length; i++) { const t = L[i] * 3, j = V[t] === v ? 0 : V[t + 1] === v ? 1 : 2, a = V[t + (j + 1) % 3], b = V[t + (j + 2) % 3]; if (a === u || b === u) continue; TRI[1] = a; TRI[2] = b; const d = N.ate(P, TRI, 0, P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); if (d < m) m = d; } return m < 1e29 ? Math.sqrt(m) : 0; }
    const TRI = [0, 0, 0];
    function avaliar(v) {
      ver[v]++; alvo[v] = -1; const L = adj[v]; if (!L || !L.length) return; vizinhos(v); if (info.ruim) return; cs.length = 0; const w = PW[v] || 1e-30;
      for (let i = 0; i < vz.length; i++) { const u = vz[i], x = P[u * 3], y = P[u * 3 + 1], z = P[u * 3 + 2]; let c = Math.sqrt(Math.max(0, valor(v, x, y, z)) / w); c += eps * Math.hypot(x - P[v * 3], y - P[v * 3 + 1], z - P[v * 3 + 2]) / p.S; cs.push([c, u]); }
      cs.sort((a, b) => a[0] - b[0]); let me = 1e30, mu = -1; for (let i = 0; i < cs.length && cs[i][0] < me; i++) { const u = cs[i][1]; if (!vale(v, u)) continue; let c = Math.max(cs[i][0], longe(v, u) + des[v] * 0.5); if (attr && c < me) c = Math.max(c, erroAttr(v, u)); if (c < me) { me = c; mu = u; } }
      if (mu >= 0 && me <= diag[tc[L[0]]] * 0.09) {   /* daí em diante a peça deixaria de ser reconhecível: ela para aqui */ alvo[v] = mu; sobe(v, me, ver[v]); }
    }

    // peças soltas: tamanho e quantos triângulos ainda têm
    const nc = p.nComp, cx = new Float64Array(nc * 6), nT = new Int32Array(nc), aC = new Float64Array(nc); for (let c = 0; c < nc; c++) for (let k = 0; k < 6; k++) cx[c * 6 + k] = k < 3 ? 1e30 : -1e30;
    const tc = new Int32Array(nt); let aT = 0; for (let t = 0; t < nt; t++) { const c = tc[t] = p.comp[W[t * 3]]; nT[c]++; for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const x = P[V[t * 3 + j] * 3 + k]; if (x < cx[c * 6 + k]) cx[c * 6 + k] = x; if (x > cx[c * 6 + 3 + k]) cx[c * 6 + 3 + k] = x; } const a = V[t * 3] * 3, b = V[t * 3 + 1] * 3, d = V[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz2 = P[d + 2] - P[a + 2], ar = Math.hypot(uy * vz2 - uz * vy, uz * vx - ux * vz2, ux * vy - uy * vx) / 2; aC[c] += ar; aT += ar; }
    const diag = new Float64Array(nc), ordem = []; for (let c = 0; c < nc; c++) if (nT[c]) { diag[c] = Math.hypot(cx[c * 6 + 3] - cx[c * 6], cx[c * 6 + 4] - cx[c * 6 + 1], cx[c * 6 + 5] - cx[c * 6 + 2]); ordem.push(c); } ordem.sort((a, b) => diag[a] - diag[b]); const triC = ordem.length > 1 ? (() => { const m = new Map(); for (let t = 0; t < nt; t++) { const l = m.get(tc[t]); if (l) l.push(t); else m.set(tc[t], [t]); } return m; })() : null;
    for (let v = 0; v < np; v++) if (adj[v]) avaliar(v);
    // passos: em op, pares (canto, novo canto) ou (canto, -1) quando o triângulo sai
    const op = [], ini = [0], er = [], tr = []; let tris = 0, emax = 0, foiA = 0, io = 0, ib = 0; const peso = (c) => (p.dupla[c] ? 2 : 1); for (let c = 0; c < nc; c++) tris += nT[c] * peso(c); const t0 = tris;
    const fecha = (c) => { if (c > emax) emax = c; ini.push(op.length); er.push(emax); tr.push(tris); }, custoPeca = () => { if (io >= ordem.length - 1) return 1e30; const c = ordem[io], r = 1 - (foiA + aC[c]) / (aT || 1); return diag[c] > p.S * 0.15 || r < 0.35 ? 1e30 : diag[c] * 0.5 / (r * r); };
    /* peça que já é quase uma caixa: vira uma (12 triângulos) quando o canto mais longe dela cabe no erro. É melhor do que ir perdendo os cantos */
    const med = N.medir(p), cxs = ordem.filter((c) => med[c] && med[c].tris > 12 && !med[c].fina && med[c].cheia >= 0.5 && med[c].canto <= diag[c] * 0.07 /* um disco não vira quadrado */).sort((a, b) => med[a].canto - med[b].canto), morta = new Uint8Array(nc), lista = (c) => (triC ? triC.get(c) : TODOS || (TODOS = Array.from({ length: nt }, (x, t) => t))); let TODOS = null;
    const esvazia = (c) => lista(c).forEach((t) => { if (!viva[t]) return; viva[t] = 0; for (let j = 0; j < 3; j++) { const v = V[t * 3 + j]; ver[v]++; adj[v] = []; } }), nV = Int32Array.from(nT);
    for (;;) {
      while (hv.length && hs[0] !== ver[hv[0]]) tira(); const cp = custoPeca(), ca = hv.length ? hc[0] : 1e30; while (ib < cxs.length && morta[cxs[ib]]) ib++; let cb = ib < cxs.length ? med[cxs[ib]].canto * 0.55 : 1e30; if (cb <= ca && ca < cb * 1.6 && nV[cxs[ib]] > 48) cb = ca * 1.0001;   /* com muitas faces ainda, vai perdendo aos poucos: a troca pela caixa seria um salto na quantidade */ if (cp >= 1e30 && ca >= 1e30 && cb >= 1e30) break;
      if (cp <= ca && cp <= cb) { const c = ordem[io++]; foiA += aC[c]; tris -= morta[c] ? 12 : nV[c] * peso(c); if (!morta[c]) esvazia(c); morta[c] = 1; op.push(-c - 1, 0); fecha(cp); continue; }
      if (cb <= ca) { const c = cxs[ib++], n = nV[c] * peso(c); if (n <= 12) continue; tris += 12 - n; esvazia(c); morta[c] = 1; op.push(-c - 1, 1); fecha(cb); continue; }
      const [v, custo] = tira(), u = alvo[v]; vizinhos(v); if (u < 0 || marca[u] !== mk || !vale(v, u)) { avaliar(v); continue; }
      const Lv = adj[v], cantos = new Map(), nov = []; for (let i = 0; i < Lv.length; i++) { const t = Lv[i] * 3; let a = -1, b = -1; for (let j = 0; j < 3; j++) { if (V[t + j] === v) a = W[t + j]; else if (V[t + j] === u) b = W[t + j]; } if (b >= 0) cantos.set(a, b); }
      for (let i = 0; i < Lv.length; i++) {
        const t = Lv[i], j = V[t * 3] === v ? 0 : V[t * 3 + 1] === v ? 1 : 2, a = V[t * 3 + (j + 1) % 3], b = V[t * 3 + (j + 2) % 3];
        if (a === u || b === u) { viva[t] = 0; op.push(t * 3, -1); nV[tc[t]]--; tris -= peso(tc[t]); const o = a === u ? b : a; adj[o] = adj[o].filter((x) => x !== t); adj[u] = adj[u].filter((x) => x !== t); continue; }
        const nw2 = cantos.get(W[t * 3 + j]); W[t * 3 + j] = nw2; V[t * 3 + j] = u; op.push(t * 3 + j, nw2); nov.push(t);
        const x1 = P[a * 3] - P[u * 3], y1 = P[a * 3 + 1] - P[u * 3 + 1], z1 = P[a * 3 + 2] - P[u * 3 + 2], x2 = P[b * 3] - P[u * 3], y2 = P[b * 3 + 1] - P[u * 3 + 1], z2 = P[b * 3 + 2] - P[u * 3 + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, l = Math.hypot(x, y, z) || 1; NF[t * 3] = x / l; NF[t * 3 + 1] = y / l; NF[t * 3 + 2] = z / l;
      }
      for (let k = 0; k < 10; k++) Q[u * 10 + k] += Q[v * 10 + k]; PW[u] += PW[v]; if (custo > des[u]) des[u] = custo; adj[u] = adj[u].concat(nov); adj[v] = []; ver[v]++; fecha(custo);
      vizinhos(u); const viz = vz.slice(); avaliar(u); for (let i = 0; i < viz.length; i++) avaliar(viz[i]);
    }
    s = { base, tc, nc, pre: !!pre, erroPre, op: Int32Array.from(op), ini: Int32Array.from(ini), er: Float64Array.from(er), tr: Int32Array.from(tr), t0, maior: ordem.length ? diag[ordem[ordem.length - 1]] : 0, area: aT }; SEQ.set(p, s); return s;
  }

  // ─────────────── a malha num passo, ou num erro ───────────────
  /** depois de `n` passos: { idx: triângulos (índices de canto), caixas: 1 nas peças soltas que viraram caixa, tris } */
  function estado(p, n) {
    const s = sequencia(p); if (s._e && s._n === n) return s._e; const W = Uint32Array.from(s.base), fora = new Uint8Array(W.length / 3), f = s.ini[Math.max(0, Math.min(n, s.ini.length - 1))], pc = new Uint8Array(s.nc), caixas = new Uint8Array(s.nc); let k = 0;
    for (let i = 0; i < f; i += 2) { const c = s.op[i], w = s.op[i + 1]; if (c < 0) { pc[-c - 1] = 1; caixas[-c - 1] = w; } else if (w < 0) fora[c / 3 | 0] = 1; else W[c] = w; } for (let t = 0; t < fora.length; t++) if (!fora[t] && !pc[s.tc[t]]) { W[k++] = W[t * 3]; W[k++] = W[t * 3 + 1]; W[k++] = W[t * 3 + 2]; } s._n = n; return (s._e = { idx: W.slice(0, k), caixas, tris: n > 0 ? s.tr[Math.min(n, s.tr.length) - 1] : s.t0 });
  }
  /** quantos passos cabem no erro e (m, na escala da peça) */
  function passosAte(s, e) { let a = 0, b = s.er.length; while (a < b) { const m = (a + b) >> 1; if (s.er[m] <= e) a = m + 1; else b = m; } return a; }
  const trisEm = (s, n) => (n > 0 ? s.tr[n - 1] : s.t0);
  const ate = (p, erro) => { const s = sequencia(p); return erro < s.erroPre ? { idx: p.idx, caixas: null } : estado(p, passosAte(s, erro)); };

  // ─────────────── o objeto inteiro: a quantidade certa ───────────────
  /** peça inteira que pode sumir: nunca a que se mexe, nem a que passa de 1/8 do objeto */
  function sumico(O) {
    if (O._sumico377) return O._sumico377; const L = O.itens.map((i, j) => ({ j, t: sequencia(i.p).maior * i.esc, a: sequencia(i.p).area * i.esc * i.esc * i.n, f: i.func })), aT = L.reduce((x, y) => x + y.a, 0) || 1, R = new Float64Array(L.length).fill(1e30); let foi = 0;
    L.filter((x) => !x.f && x.t < O.S * 0.125).sort((a, b) => a.t - b.t).forEach((x) => { foi += x.a; const s = Math.max(0.02, 1 - foi / aT); R[x.j] = s < 0.35 ? 1e30 : x.t * 0.5 / (s * s); }); return (O._sumico377 = R);
  }
  /** { erro, tris, passos: [passos de cada peça; -1 = saiu] } com no máximo `alvo` triângulos; limite = maior erro aceito (fração do objeto) ou 0 */
  function procurar(O, alvo, limite) {
    const I = O.itens; if (alvo >= O.tris || !I.length) return { k: -1, erro: 0, tris: O.tris }; const Q = I.map((i) => sequencia(i.p)), Z = sumico(O), cheio = Q.reduce((s, q, j) => s + q.t0 * I[j].n, 0);
    if (alvo > cheio && Q.some((q) => q.pre)) {   /* malha enorme pouco reduzida: a quantidade vem do meshoptimizer, sem juntar por cima das costuras */
      let livre = alvo, soma = 0; I.forEach((i, j) => { if (Q[j].pre) soma += i.p.idx.length / 3 * i.n; else livre -= Q[j].t0 * i.n; }); const f = Math.max(0, livre / soma), largo = I.map((i, j) => (Q[j].pre ? Math.max(4, Math.floor(i.p.idx.length / 3 * f)) : 0)); let e = 0, t = 0; const larg = I.map((i, j) => { if (!Q[j].pre) { t += Q[j].t0 * i.n; return null; } const r = largura(i.p, largo[j]); e = Math.max(e, r.e * i.esc); t += r.idx.length / 3 * i.n; return r; });
      return { k: 1, fino: true, erro: e, tris: t, passos: I.map(() => 0), larg };
    }
    const conta = (e) => { let t = 0; for (let j = 0; j < I.length; j++) if (Z[j] > e) t += trisEm(Q[j], passosAte(Q[j], e / I[j].esc)) * I[j].n; return t; };
    let a = 0, b = O.S * (limite || 4); if (conta(0) <= alvo) b = 0; else if (conta(b) > alvo) a = b; else for (let i = 0; i < 60 && b - a > O.S * 1e-13; i++) { const m = i < 40 && a > 0 ? Math.sqrt(a * b) : i < 6 ? b * 1e-2 : (a + b) / 2; if (m <= a || m >= b) break; if (conta(m) <= alvo) b = m; else a = m; }
    const e0 = b === 0 ? -1 : a, passos = I.map((i, j) => (Z[j] <= e0 ? -1 : passosAte(Q[j], e0 / i.esc))); let t = I.reduce((s, i, j) => s + (passos[j] < 0 ? 0 : trisEm(Q[j], passos[j]) * i.n), 0);
    if (a !== b) for (let j = 0; j < I.length && t > alvo; j++) { const q = Q[j]; if (passos[j] < 0) continue; const f = passosAte(q, b / I[j].esc); while (passos[j] < f && t > alvo) { t -= (trisEm(q, passos[j]) - trisEm(q, passos[j] + 1)) * I[j].n; passos[j]++; } if (t > alvo && Z[j] <= b) { t -= trisEm(q, passos[j]) * I[j].n; passos[j] = -1; } }
    if (t < alvo - 1) {   /* uma peça que virou caixa tira muitos de uma vez: o que sobrou da quantidade volta para onde o corte mais se via */
      const preso = new Uint8Array(I.length); for (let v = 0; v < 60000; v++) { let m = -1, c = -1; for (let j = 0; j < I.length; j++) { if (preso[j] || passos[j] <= 0) continue; const x = Q[j].er[passos[j] - 1] * I[j].esc; if (x > c) { c = x; m = j; } } if (m < 0) break; const g = (trisEm(Q[m], passos[m] - 1) - trisEm(Q[m], passos[m])) * I[m].n; if (t + g > alvo) { preso[m] = 1; continue; } t += g; passos[m]--; }
    }
    return { k: 1, fino: true, erro: b, tris: t, passos };
  }
  function largura(p, n) { let c = p._larg377; if (c && c.n === n) return c; let r = [p.idx, 0]; try { r = MeshoptSimplifier.simplify(p.idx, p.wpos, 3, n * 3, 1, ['ErrorAbsolute']); } catch (e) { /* fica inteira */ } c = p._larg377 = { n, idx: r[0], e: r[1] }; return c; }
  /** o mínimo a que dá para chegar sem abrir nem tirar o que se mexe */
  function minimo(O) { const Z = sumico(O); return O.itens.reduce((s, i, j) => { const q = sequencia(i.p); return s + (Z[j] < 1e29 ? 0 : trisEm(q, q.er.length)) * i.n; }, 0); }
  const chave = (i, r, O) => { const j = O.itens.indexOf(i), L = r.larg && r.larg[j]; return L ? 'L' + L.n : String(r.passos[j]); };
  /** a malha pronta de uma peça; solta = não fica na guarda (as contagens da busca passam por dezenas delas) */
  function pronta(T, i, r, O, solta) {
    const j = O.itens.indexOf(i), n = r.passos[j], L = r.larg && r.larg[j], ch = N.impressao(i.p) + '|fino' + chave(i, r, O), G = N.GUARDA; let g = G.get(ch); if (g) { G.delete(ch); G.set(ch, g); return g; }
    const q = sequencia(i.p); if (n === 0 && !L && !q.pre && i.p.tris === i.p.trisOrig) g = i.p.g; else { const e = n < 0 ? { idx: new Uint32Array(0) } : L ? { idx: L.idx } : estado(i.p, n); g = N.montar(T, i.p, { idx: e.idx, tris: e.idx.length / 3, caixas: e.caixas || null }, false); }
    if (!solta) { G.set(ch, g); if (G.size > 2500) G.delete(G.keys().next().value); } return g;
  }
  /** beiras abertas (arestas de um triângulo só), para conferir que nada se abriu */
  function abertas(p, idx) { const m = new Map(), np = p.pid.length + 1; for (let t = 0; t < idx.length; t += 3) for (let j = 0; j < 3; j++) { const a = p.pid[idx[t + j]], b = p.pid[idx[t + (j + 1) % 3]], k = a < b ? a * np + b : b * np + a; m.set(k, (m.get(k) || 0) + 1); } let n = 0; m.forEach((x) => { if (x === 1) n++; }); return n; }
  window.RepolFino377 = { sequencia, estado, ate, procurar, minimo, pronta, chave, abertas, passosAte };
})();
