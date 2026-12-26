/* =====================================================================================================================
 * js/objetos/estudo-algoritmos.js — [321ª rodada] MODO ESTUDO de Bresenham e de Bézier/De Casteljau, da plotter Calcomp 565 e do IBM PC 5150
 * — window.EstudoAlgoritmos321.
 *
 * Pedido verbatim: "Deve ter uma explicação detalhada sobre este algoritmo e seu funcionamento nos objetos 'Plotter Calcomp 565' e 'IBM PC' com
 * interação, esquemático 2D e 3D. No 3D, deve ser possível, em parte da apresentação e um botão para isso, aproximar até a ponta da caneta [...]
 * podendo reduzir a velocidade do tempo para isso. [...] A história do desenvolvimento dos algoritmos [...] Deve ser possível interagir com os
 * pontos de controle, definir traçados de bèzier."
 * ABAS
 *  📏 Bresenham — a malha (passos de 0,254 mm da Calcomp ou pixels do PC): arraste as pontas; a reta analítica por baixo, os pontos escolhidos,
 *     passo a passo com o ∇ de cada passo, o movimento (M1…M8) e a decisão "∇ < 0 → m1 / ∇ ≥ 0 → m2" — só somas e subtrações.
 *  🧭 Octantes — a Tabela 1 e a Figura 5 do artigo de 1965: arraste a ponta D2 em volta de D1; X, Y, Z, Δa, Δb, m1, m2 e a linha da tabela.
 *  〰️ Bézier — pontos de controle arrastáveis (duplo clique acrescenta, botão direito remove), t, as interpolações de De Casteljau coloridas por
 *     nível, os pesos de Bernstein e a curva convertida em passos de Bresenham.
 *  🧊 Bézier em 3D — esferas arrastáveis no espaço, a "gaiola", a curva e as interpolações do t atual.
 *  ⚙️ Mecânica da plotter — corte do tambor, papel, carrinho, correia, polias, pinhão e coroa, com as fórmulas passo → ângulo.
 *  🖊️ Plotter em 3D — o modelo do catálogo desenhando; "🔍 Ponta da caneta" leva a câmera a ~2 cm da esfera da caneta, com a lupa do papel
 *     (fibras, poros, tinta se espalhando, brilho da tinta fresca) e o tempo mais lento.
 *  🖥️ Tela do PC e 🖥️ PC em 3D — o PC DOS/BASIC simulado: LINE e BEZIER desenhados pixel por pixel.
 *  📜 História — Bresenham (IBM San Jose, 1962–1965), De Casteljau (Citroën, 1959) e Bézier (Renault, 1962), e as máquinas.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const E3 = () => window.Estudo320, AG = () => window.CoreAlgoritmosGraficos;
  const PI = Math.PI, TAU = PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const NOME_M = { 1: 'M1 → (+x)', 2: 'M2 ↗ (+x +y)', 3: 'M3 ↑ (+y)', 4: 'M4 ↖ (−x +y)', 5: 'M5 ← (−x)', 6: 'M6 ↙ (−x −y)', 7: 'M7 ↓ (−y)', 8: 'M8 ↘ (+x −y)' };
  const SETA = { 1: '→', 2: '↗', 3: '↑', 4: '↖', 5: '←', 6: '↙', 7: '↓', 8: '↘' };

  /* ═════════ 1. BRESENHAM (malha) ═════════ */
  function bresenham(api, opc) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desBres(g, W, H, t, dt, s), {
      aoArrastar: (x, y, s, ini) => { const p = s.pxMalha ? s.pxMalha(x, y) : null; if (!p) return; if (ini) { const d0 = Math.hypot(p[0] - s.a[0], p[1] - s.a[1]), d1 = Math.hypot(p[0] - s.b[0], p[1] - s.b[1]); s.arr = d0 < d1 ? 'a' : 'b'; } if (s.arr) { s[s.arr] = p; s.i = s.auto ? 0 : 1e9; } },
      aoSoltar: (x, y, s) => { s.arr = null; } });
    st.a = [2, 3]; st.b = [27, 14]; st.i = 0; st.auto = true; st.vel = 3; st.modo = opc && opc.origem === 'pc' ? 'pixels' : 'malha';
    E3().controles(api, [['select', 'Malha', [['malha', 'Calcomp 565: pontos da malha (0,254 mm)'], ['pixels', 'IBM PC: pixels']], st.modo, (v) => { st.modo = v; }], ['botao', '▶ Passo a passo', () => { st.i = 0; st.auto = true; }], ['botao', '⏭ Tudo', () => { st.i = 1e9; st.auto = false; }], ['botao', '⏯', () => { st.auto = !st.auto; }], ['range', 'Velocidade', 0.5, 20, 0.5, 3, (v) => { st.vel = v; }, (v) => String(v).replace('.', ',') + ' passos/s']]);
    api.texto('<b>O problema</b>: entre dois pontos inteiros da malha, a plotter (ou a tela) só pode ir para um dos 8 vizinhos a cada pulso. <b>A ideia de Bresenham</b>: no 1º octante, a cada passo só há duas escolhas — m1 (reto, →) ou m2 (diagonal, ↗) — e decide-se pelo ponto mais perto da reta. O sinal de ∇ = (r′ − q′)·Δa diz qual é; e ∇ do passo seguinte sai do anterior somando <b>2Δb</b> (se foi m1) ou <b>2Δb − 2Δa</b> (se foi m2). Começa em ∇₁ = 2Δb − Δa. Nada de multiplicar, dividir ou de frações: no IBM 1401 isso coube em 333 posições de memória e levava ~1,5 ms por passo. Arraste as pontas.');
    return st;
  }
  function desBres(g, W, H, t, dt, st) {
    const D = E3().D, A = AG(); g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const nx = 30, ny = 17, cel = Math.min((W * 0.62 - 40) / nx, (H - 60) / ny), ox = 30, oy = H - 30;
    const X = (i) => ox + i * cel, Y = (j) => oy - j * cel;
    st.pxMalha = (x, y) => { const i = Math.round((x - ox) / cel), j = Math.round((oy - y) / cel); return i >= 0 && i <= nx && j >= 0 && j <= ny ? [i, j] : null; };
    /* malha */
    if (st.modo === 'pixels') { g.strokeStyle = 'rgba(148,163,184,.18)'; for (let i = 0; i <= nx + 1; i++) { g.beginPath(); g.moveTo(X(i) - cel / 2, Y(-0.5)); g.lineTo(X(i) - cel / 2, Y(ny + 0.5)); g.stroke(); } for (let j = 0; j <= ny + 1; j++) { g.beginPath(); g.moveTo(X(-0.5), Y(j) + cel / 2); g.lineTo(X(nx + 0.5), Y(j) + cel / 2); g.stroke(); } }
    else { g.strokeStyle = 'rgba(148,163,184,.25)'; for (let i = 0; i <= nx; i++) { g.beginPath(); g.moveTo(X(i), Y(0)); g.lineTo(X(i), Y(ny)); g.stroke(); } for (let j = 0; j <= ny; j++) { g.beginPath(); g.moveTo(X(0), Y(j)); g.lineTo(X(nx), Y(j)); g.stroke(); } }
    const passos = A.bresenhamPassos(st.a[0], st.a[1], st.b[0], st.b[1]), o = A.octante(st.b[0] - st.a[0], st.b[1] - st.a[1]);
    if (st.auto && st.i < passos.length) st.i = Math.min(passos.length, st.i + dt * st.vel);
    const k = Math.min(passos.length, Math.floor(st.i));
    /* reta analítica */
    g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X(st.a[0]), Y(st.a[1])); g.lineTo(X(st.b[0]), Y(st.b[1])); g.stroke(); g.setLineDash([]);
    /* pontos escolhidos */
    const pts = [[st.a[0], st.a[1]]].concat(passos.slice(0, k).map((p) => [p.x, p.y]));
    if (st.modo === 'pixels') pts.forEach(([i, j], n) => { g.fillStyle = n === pts.length - 1 ? '#facc15' : 'rgba(239,68,68,.85)'; g.fillRect(X(i) - cel / 2 + 1, Y(j) - cel / 2 + 1, cel - 2, cel - 2); });
    else { g.strokeStyle = '#ef4444'; g.lineWidth = 3; g.beginPath(); pts.forEach(([i, j], n) => (n ? g.lineTo(X(i), Y(j)) : g.moveTo(X(i), Y(j)))); g.stroke(); pts.forEach(([i, j], n) => { g.fillStyle = n === pts.length - 1 ? '#facc15' : '#ef4444'; g.beginPath(); g.arc(X(i), Y(j), Math.max(2.5, cel * 0.16), 0, TAU); g.fill(); }); }
    /* próxima decisão: q (mais perto) e r */
    if (k < passos.length) { const p = passos[k], c = pts[pts.length - 1], m1 = A.MOV[o.m1], m2 = A.MOV[o.m2]; [[m1, '#a3e635', 'm1'], [m2, '#f472b6', 'm2']].forEach(([m, cor, n]) => { g.strokeStyle = cor; g.lineWidth = 2; g.beginPath(); g.arc(X(c[0] + m[0]), Y(c[1] + m[1]), cel * 0.32, 0, TAU); g.stroke(); D.rot(g, n, X(c[0] + m[0]) + cel * 0.45, Y(c[1] + m[1]) - cel * 0.45, { tam: 11, cor }); }); void p; }
    [[st.a, 'D1'], [st.b, 'D2']].forEach(([p, n]) => { g.fillStyle = '#facc15'; g.beginPath(); g.arc(X(p[0]), Y(p[1]), 7, 0, TAU); g.fill(); D.rot(g, n + ' (' + p[0] + ', ' + p[1] + ')', X(p[0]) + 10, Y(p[1]) - 14, { tam: 11, al: 'left', cor: '#fde68a' }); });
    /* tabela dos passos */
    const tx = W * 0.64 + 10; let ty = 26;
    D.rot(g, 'Octante ' + o.oct + ' · Δa = ' + o.da + ' · Δb = ' + o.db + ' · m1 = M' + o.m1 + ' ' + SETA[o.m1] + ' · m2 = M' + o.m2 + ' ' + SETA[o.m2], tx, ty, { tam: 12, al: 'left', cor: '#fde68a', peso: 'bold' }); ty += 20;
    D.rot(g, '∇₁ = 2Δb − Δa = ' + (2 * o.db - o.da) + '   · 2Δb = ' + 2 * o.db + '   · 2Δb − 2Δa = ' + (2 * o.db - 2 * o.da), tx, ty, { tam: 11.5, al: 'left', cor: '#cbd5e1' }); ty += 22;
    D.rot(g, ' i      ∇ᵢ     decisão         movimento', tx, ty, { tam: 11, al: 'left', cor: '#94a3b8', fonte: 'monospace' }); ty += 16;
    const ini = Math.max(0, k - 14);
    for (let n = ini; n < Math.min(passos.length, ini + 16); n++) { const p = passos[n], at = n === k - 1, fut = n >= k; D.rot(g, String(n + 1).padStart(2) + '   ' + String(p.nabla).padStart(5) + '   ' + (p.nabla < 0 ? '∇<0 → m1' : '∇≥0 → m2') + '     ' + NOME_M[p.m], tx, ty, { tam: 11, al: 'left', fonte: 'monospace', cor: at ? '#facc15' : fut ? '#475569' : '#e2e8f0', fundo: at ? 'rgba(250,204,21,.12)' : null }); ty += 15; }
    D.rot(g, k + ' de ' + passos.length + ' passos', tx, H - 16, { tam: 11.5, al: 'left', cor: '#94a3b8' });
  }

  /* ═════════ 2. OCTANTES (Tabela 1 e Figura 5) ═════════ */
  function octantes(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desOct(g, W, H, s), { aoArrastar: (x, y, s) => { s.p = [x, y]; } });
    st.p = null;
    api.texto('Para os outros octantes, o artigo gira os eixos (a, b) e troca os papéis de Δx e Δy (Figura 5). Três variáveis booleanas — <b>X</b> = (Δx ≥ 0), <b>Y</b> = (Δy ≥ 0) e <b>Z</b> = (|Δx| − |Δy| ≥ 0) — escolhem a linha da <b>Tabela 1</b>: Δa e Δb e os dois movimentos possíveis m1 e m2, dados pelas funções F(X,Y,Z) = (XZ, YZ̄, X̄Z, ȲZ̄) e G(X,Y) = (XY, X̄Y, X̄Ȳ, XȲ). O resto do algoritmo não muda. Arraste o ponto D2.');
    return st;
  }
  function desOct(g, W, H, st) {
    const D = E3().D, A = AG(); g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const cx = W * 0.27, cy = H * 0.5, R = Math.min(W * 0.24, H * 0.42);
    if (!st.p) st.p = [cx + R * 0.8, cy - R * 0.35];
    const dx = Math.round((st.p[0] - cx) / 6), dy = Math.round((cy - st.p[1]) / 6), o = A.octante(dx, dy);
    /* 8 fatias */
    for (let k = 0; k < 8; k++) { const oct = [1, 2, 3, 4, 5, 6, 7, 8][k]; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, -(k + 1) * PI / 4, -k * PI / 4); g.closePath(); g.fillStyle = oct === o.oct ? 'rgba(250,204,21,.22)' : 'rgba(148,163,184,' + (k % 2 ? 0.06 : 0.1) + ')'; g.fill(); D.rot(g, String(oct), cx + Math.cos(-(k + 0.5) * PI / 4) * R * 0.85, cy + Math.sin(-(k + 0.5) * PI / 4) * R * 0.85, { tam: 14, peso: 'bold', cor: oct === o.oct ? '#fde68a' : '#64748b' }); }
    /* 8 movimentos */
    Object.keys(A.MOV).forEach((m) => { const v = A.MOV[m], L = R * 0.32; g.strokeStyle = +m === o.m1 ? '#a3e635' : +m === o.m2 ? '#f472b6' : 'rgba(148,163,184,.35)'; g.lineWidth = +m === o.m1 || +m === o.m2 ? 4 : 1.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + v[0] * L, cy - v[1] * L); g.stroke(); D.rot(g, 'M' + m, cx + v[0] * L * 1.25, cy - v[1] * L * 1.25, { tam: 10.5, cor: g.strokeStyle }); });
    /* segmento */
    g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx * 6, cy - dy * 6); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#facc15'; g.beginPath(); g.arc(cx + dx * 6, cy - dy * 6, 7, 0, TAU); g.fill(); D.rot(g, 'D2 (Δx = ' + dx + ', Δy = ' + dy + ')', cx + dx * 6 + 10, cy - dy * 6 - 14, { tam: 11, al: 'left', cor: '#fde68a' }); D.rot(g, 'D1', cx - 14, cy + 12, { tam: 11, cor: '#fde68a' });
    /* Tabela 1 */
    const tx = W * 0.56, rows = [['111', '≥0', '≥0', '≥0'], ['110', '≥0', '≥0', '<0'], ['101', '≥0', '<0', '≥0'], ['100', '≥0', '<0', '<0'], ['011', '<0', '≥0', '≥0'], ['010', '<0', '≥0', '<0'], ['001', '<0', '<0', '≥0'], ['000', '<0', '<0', '<0']];
    let ty = 30; D.rot(g, 'Tabela 1 (Bresenham, 1965)', tx, ty, { tam: 13, peso: 'bold', al: 'left', cor: '#fde68a' }); ty += 22;
    D.rot(g, 'Δx   Δy  |Δx|−|Δy| OCT  Δa    Δb    X Y Z  m1  m2', tx, ty, { tam: 11, al: 'left', fonte: 'monospace', cor: '#94a3b8' }); ty += 17;
    rows.forEach(([ch, a, b, c]) => { const r = A.TABELA1[ch], on = ch === o.chave; D.rot(g, a.padEnd(5) + b.padEnd(5) + c.padEnd(9) + String(r.oct).padEnd(5) + (r.troca ? '|Δy| |Δx| ' : '|Δx| |Δy| ') + ch.split('').join(' ') + '  M' + r.m1 + '  M' + r.m2, tx, ty, { tam: 11, al: 'left', fonte: 'monospace', cor: on ? '#facc15' : '#cbd5e1', fundo: on ? 'rgba(250,204,21,.14)' : null }); ty += 17; });
    ty += 10; D.rot(g, 'X = ' + o.X + '  Y = ' + o.Y + '  Z = ' + o.Z + '  →  octante ' + o.oct + ', Δa = ' + o.da + ', Δb = ' + o.db, tx, ty, { tam: 12.5, al: 'left', cor: '#f8fafc', peso: 'bold' }); ty += 20;
    D.rot(g, 'm1 = M' + o.m1 + ' ' + SETA[o.m1] + ' (quando ∇ < 0)   m2 = M' + o.m2 + ' ' + SETA[o.m2] + ' (quando ∇ ≥ 0)', tx, ty, { tam: 12, al: 'left', cor: '#cbd5e1' });
  }

  /* ═════════ 3. BÉZIER 2D ═════════ */
  const CORES = ['#94a3b8', '#38bdf8', '#a3e635', '#f472b6', '#fb923c', '#c084fc', '#22d3ee'];
  function bezier(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desBez(g, W, H, t, dt, s), {
      aoArrastar: (x, y, s, ini, e) => { if (ini) { s.arr = s.P.findIndex((p) => Math.hypot(p[0] * s.W - x, p[1] * s.H - y) < 14); if (e && e.button === 2 && s.arr >= 0 && s.P.length > 2) { s.P.splice(s.arr, 1); s.arr = -1; } } if (s.arr >= 0) s.P[s.arr] = [cl(x / s.W, 0.02, 0.98), cl(y / s.H, 0.04, 0.96)]; },
      aoSoltar: (x, y, s) => { s.arr = -1; } });
    st.P = [[0.08, 0.8], [0.22, 0.15], [0.48, 0.92], [0.62, 0.22]]; st.tb = 0.4; st.anima = true; st.raster = false; st.arr = -1;
    st.cv.addEventListener('dblclick', (e) => { const r = st.cv.getBoundingClientRect(); st.P.push([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]); });
    st.cv.addEventListener('contextmenu', (e) => e.preventDefault());
    E3().controles(api, [['range', 't', 0, 1, 0.01, 0.4, (v) => { st.tb = v; st.anima = false; }, (v) => v.toFixed(2).replace('.', ',')], ['botao', '▶ animar t', () => { st.anima = !st.anima; }], ['check', 'converter em passos (Bresenham)', false, (v) => { st.raster = v; }], ['select', 'Exemplo', [['c', 'cúbica (4 pontos)'], ['q', 'quadrática (3 pontos — fontes TrueType)'], ['5', 'grau 5 (6 pontos)']], 'c', (v) => { st.P = v === 'q' ? [[0.1, 0.8], [0.3, 0.1], [0.6, 0.8]] : v === '5' ? [[0.05, 0.8], [0.15, 0.1], [0.3, 0.9], [0.42, 0.1], [0.52, 0.85], [0.62, 0.3]] : [[0.08, 0.8], [0.22, 0.15], [0.48, 0.92], [0.62, 0.22]]; }]]);
    api.texto('<b>De Casteljau</b> (Citroën, 1959): com o t entre 0 e 1, cada segmento da "gaiola" é dividido na proporção t (cinza → azul → verde → …); repetindo com os novos pontos, sobra UM ponto — o ponto da curva em t. Arraste os pontos de controle; <b>duplo clique</b> acrescenta um (o grau sobe), <b>botão direito</b> remove. <b>Bézier</b> (Renault, 1962) escreveu a mesma curva como soma dos pontos pesados (os polinômios de Bernstein, à direita). Com "converter em passos", a curva vira segmentos e cada segmento vira passos de Bresenham — exatamente o que a plotter e o PC fazem.');
    return st;
  }
  /* [325ª] "Na aba 'Bézier', ao clicar no botão 'animar t', o traçado sai e não volta mais." — o t da curva usava st.t, o MESMO campo em que
     o laço do 2D (Estudo320.tela2D) soma o tempo: parado, o t passava de 1 e o ponto saía da curva para sempre. Agora o t da curva é st.tb. */
  function desBez(g, W, H, t, dt, st) {
    const D = E3().D, A = AG(); st.W = W * 0.66; st.H = H; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    if (st.anima) st.tb = (st.tb + dt * 0.18) % 1;
    const P = st.P.map((p) => [p[0] * st.W, p[1] * st.H]), niv = A.deCasteljauNiveis(P, st.tb);
    /* curva */
    const curva = A.deCasteljauBezier(P, 100);
    if (st.raster) { const cel = 9, pts = curva.map((p) => [Math.round(p[0] / cel), Math.round(p[1] / cel)]); g.fillStyle = 'rgba(239,68,68,.75)'; let n = 0; for (let i = 0; i < pts.length - 1; i++) A.bresenhamLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]).forEach((p) => { g.fillRect(p.x * cel - cel / 2 + 1, p.y * cel - cel / 2 + 1, cel - 2, cel - 2); n++; }); D.rot(g, n + ' passos de Bresenham (malha de ' + cel + ' px)', 12, H - 14, { tam: 11.5, al: 'left', cor: '#fca5a5' }); }
    g.strokeStyle = '#facc15'; g.lineWidth = 3; g.beginPath(); curva.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    /* níveis */
    niv.forEach((l, k) => { if (l.length < 2 && k < niv.length - 1) return; g.strokeStyle = CORES[k % CORES.length]; g.lineWidth = k ? 1.6 : 1.2; g.setLineDash(k ? [] : [5, 4]); g.beginPath(); l.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.setLineDash([]); l.forEach((p) => { g.fillStyle = CORES[k % CORES.length]; g.beginPath(); g.arc(p[0], p[1], k ? 3.5 : 0, 0, TAU); g.fill(); }); });
    const pt = niv[niv.length - 1][0]; g.fillStyle = '#facc15'; g.beginPath(); g.arc(pt[0], pt[1], 7, 0, TAU); g.fill();
    P.forEach((p, i) => { g.fillStyle = '#e2e8f0'; g.strokeStyle = '#0b1220'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], 8, 0, TAU); g.fill(); g.stroke(); D.rot(g, 'P' + i, p[0] + 10, p[1] - 12, { tam: 11, al: 'left', cor: '#e2e8f0' }); });
    /* Bernstein */
    const n = P.length - 1, bx = W * 0.7, bw = W * 0.27, by = 40, bh = H * 0.42;
    D.rot(g, 'Grau ' + n + ' · t = ' + st.tb.toFixed(2).replace('.', ','), bx, by - 18, { tam: 13, al: 'left', peso: 'bold', cor: '#fde68a' });
    g.strokeStyle = '#334155'; g.strokeRect(bx, by, bw, bh);
    for (let i = 0; i <= n; i++) { g.strokeStyle = CORES[(i + 1) % CORES.length]; g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 60; k++) { const tt = k / 60, v = A.bernstein(n, i, tt); const x = bx + tt * bw, y = by + bh - v * bh; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.strokeStyle = '#facc15'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(bx + st.tb * bw, by); g.lineTo(bx + st.tb * bw, by + bh); g.stroke(); g.setLineDash([]);
    let ty = by + bh + 22; D.rot(g, 'pesos de Bernstein em t (somam 1):', bx, ty, { tam: 11.5, al: 'left', cor: '#cbd5e1' }); ty += 16;
    for (let i = 0; i <= n; i++) { const v = A.bernstein(n, i, st.tb); g.fillStyle = CORES[(i + 1) % CORES.length]; g.fillRect(bx + 40, ty - 6, v * (bw - 90), 10); D.rot(g, 'P' + i, bx, ty, { tam: 11, al: 'left', cor: '#e2e8f0' }); D.rot(g, v.toFixed(3).replace('.', ','), bx + bw - 44, ty, { tam: 11, al: 'left', cor: '#e2e8f0' }); ty += 16; }
    ty += 8; D.quebrar(g, 'B(t) = Σ C(n,i) · tⁱ · (1 − t)ⁿ⁻ⁱ · Pᵢ — o mesmo ponto amarelo que De Casteljau achou só com interpolações.', bx, ty, bw, 15, { tam: 11, cor: '#94a3b8' });
  }

  /* ═════════ 4. BÉZIER 3D ═════════ */
  async function bezier3d(api) {
    const st = await E3().cena3D(api, { tipo: 'disquete-525', modelo: 'padrao', hora: 11, afastar: 1, nomesOn: false });
    if (!st.E) return st; const T = st.T, E = st.E;
    st.orb.alvo = new T.Vector3(0, 0.6, 0); st.orb.d = 3.2; st.orb.yaw = 0.7; st.orb.pitch = 0.35;
    const grupo = new T.Group(); E.scene.add(grupo); api.limpezas.push(() => { grupo.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); E.scene.remove(grupo); });
    const P = [[-1, 0.2, 0.3], [-0.4, 1.4, -0.6], [0.5, 0.1, 0.8], [1.1, 1.1, -0.2]].map((p) => new T.Vector3(p[0], p[1] + 0.2, p[2]));
    const esfM = new T.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.1 }), esferas = P.map((p) => { const m = new T.Mesh(new T.SphereGeometry(0.06, 20, 14), esfM); m.position.copy(p); grupo.add(m); return m; });
    const linha = (cor, w) => { const l = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: cor, linewidth: w || 1 })); grupo.add(l); return l; };
    const gaiola = linha(0x94a3b8), niveis = [linha(0x38bdf8), linha(0xa3e635), linha(0xf472b6)], pontoT = new T.Mesh(new T.SphereGeometry(0.045, 16, 10), new T.MeshBasicMaterial({ color: 0xfacc15 })); grupo.add(pontoT);
    let tubo = null; const tuboM = new T.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, emissive: 0x332200 });
    st.t3 = 0.35; st.anima = true;
    const refazer = () => {
      const pts = P.map((p) => [p.x, p.y, p.z]), curva = AG().deCasteljauBezier(pts, 80).map((q) => new T.Vector3(q[0], q[1], q[2]));
      if (tubo) { tubo.geometry.dispose(); grupo.remove(tubo); } tubo = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curva), 120, 0.012, 8, false), tuboM); grupo.add(tubo);
      gaiola.geometry.setFromPoints(P);
    };
    const doT = () => { const niv = AG().deCasteljauNiveis(P.map((p) => [p.x, p.y, p.z]), st.t3); niveis.forEach((l, k) => { const n = niv[k + 1]; if (n) l.geometry.setFromPoints(n.map((q) => new T.Vector3(q[0], q[1], q[2]))); l.visible = !!n && n.length > 1; }); const f = niv[niv.length - 1][0]; pontoT.position.set(f[0], f[1], f[2]); };
    refazer();
    /* arrastar as esferas: no plano de frente para a câmera que passa pela esfera (antes da órbita do estudo) */
    let arr = null; const ray = new T.Raycaster(), cv = api.palco.querySelector('canvas');
    const ndc = (e) => { const r = cv.getBoundingClientRect(); return new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
    api.palco.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; ray.setFromCamera(ndc(e), E.camera3); const h = ray.intersectObjects(esferas)[0]; if (!h) return; e.stopPropagation(); const n = new T.Vector3(); E.camera3.getWorldDirection(n); arr = { m: h.object, plano: new T.Plane().setFromNormalAndCoplanarPoint(n, h.object.position) }; try { api.palco.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } }, true);
    api.palco.addEventListener('pointermove', (e) => { if (!arr) return; e.stopPropagation(); ray.setFromCamera(ndc(e), E.camera3); const p = new T.Vector3(); if (ray.ray.intersectPlane(arr.plano, p)) { arr.m.position.copy(p); P[esferas.indexOf(arr.m)].copy(p); refazer(); } }, true);
    api.palco.addEventListener('pointerup', (e) => { if (arr) { e.stopPropagation(); arr = null; } }, true);
    const q0 = st.raf; void q0;
    const loop = () => { if (!api.vivo || !st.vivo) return; if (st.anima) st.t3 = (st.t3 + 0.004 * (api.velG || 1)) % 1; doT(); requestAnimationFrame(loop); }; loop();
    E3().controles(api, [['range', 't', 0, 1, 0.01, 0.35, (v) => { st.t3 = v; st.anima = false; }, (v) => v.toFixed(2).replace('.', ',')], ['botao', '▶ animar t', () => { st.anima = !st.anima; }], ['botao', '⤢ vista', () => { st.alvoTo = new T.Vector3(0, 0.7, 0); st.dTo = 3.2; }]]);
    api.texto('A mesma construção no espaço: arraste as <b>esferas</b> (pontos de controle). A "gaiola" cinza liga os pontos; as linhas azul, verde e rosa são as interpolações de De Casteljau no t atual; o ponto amarelo é a curva em t. Os programas de CAD (como o UNISURF de Bézier) usavam isso para as superfícies das carrocerias. Arraste fora das esferas para girar a vista.');
    return st;
  }

  /* ═════════ 5. MECÂNICA DA PLOTTER (corte) ═════════ */
  function mecanica(api) {
    const Pl = window.Plotter321, A = AG(), st = E3().tela2D(api, (g, W, H, t, dt, s) => desMec(g, W, H, t, dt, s));
    st.fila = Pl.filaDe(Pl.programa('bezier').slice(0, 4), 0, 0).filter((c) => c.m); st.i = 0; st.sx = 0; st.sy = 0; st.vel = 40; st.m = 1;
    E3().controles(api, [['range', 'Passos por segundo', 2, 300, 1, 40, (v) => { st.vel = v; }, (v) => v + ' passos/s']]);
    api.texto('<b>Eixo Y</b> (o papel): o motor de passo gira <b>1,8° por pulso</b> (200 por volta); o pinhão (8 mm) gira a coroa do tambor (44,5 mm) — redução de 1 : 5,565 — e o tambor de 45 mm de raio gira 0,323°, puxando o papel <b>0,254 mm</b> pelos pinos das margens. <b>Eixo X</b> (a caneta): o outro motor gira a polia da correia (raio 8,085 mm = 200 × 0,254 mm / 2π) e o carrinho anda 0,254 mm. <b>Eixo Z</b>: o solenoide levanta a caneta ~2 mm; a mola a devolve ao papel. A plotter só sabe dar os 8 movimentos M1…M8 — a geometria vem do computador, pelo algoritmo de Bresenham. ' + A.HISTORIA.maquinas[0].d);
    return st;
  }
  function desMec(g, W, H, t, dt, st) {
    const D = E3().D, A = AG(), Pl = window.Plotter321; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    st.acc = (st.acc || 0) + dt * st.vel; while (st.acc >= 1) { st.acc--; const c = st.fila[st.i++ % st.fila.length]; const d = A.MOV[c.m]; st.sx += d[0]; st.sy += d[1]; st.m = c.m; }
    const STEP = Pl.STEP, aT = -st.sy * STEP / Pl.RT, aP = st.sy * STEP / Pl.RT * (Pl.R_COROA / Pl.R_PINHAO), aX = -(st.sx * STEP) / Pl.R_POLIA;
    /* corte lateral (Y–Z): tambor, papel, rolos, pinhão/coroa, caneta */
    const s = Math.min(W * 0.45, H) / 0.42, cx = W * 0.25, cy = H * 0.55;
    const P = (y, z) => [cx + z * s, cy - (y - Pl.YD) * s];
    const engr = (x, y, r, n, a, cor) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cor; g.beginPath(); for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? r : r + Math.max(2, r * 0.08), aa = i / (n * 2) * TAU; g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } g.closePath(); g.fill(); g.strokeStyle = '#0b1220'; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.8, 0); g.stroke(); g.restore(); };
    const [tx, ty] = P(Pl.YD, Pl.ZD);
    engr(tx, ty, Pl.R_COROA * s, 56, aT, 'rgba(176,141,87,.5)');
    g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(tx, ty, Pl.RT * s, 0, TAU); g.fill(); g.save(); g.translate(tx, ty); g.rotate(aT); for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); g.fillStyle = '#64748b'; g.fillRect(Pl.RT * s - 2, -2, 6, 4); } g.restore();
    engr(tx, ty + (Pl.R_COROA + Pl.R_PINHAO) * s + 2, Pl.R_PINHAO * s, 10, aP, '#94a3b8');
    D.rot(g, 'coroa 44,5 mm', tx + Pl.R_COROA * s + 6, ty + 18, { tam: 10.5, al: 'left', cor: '#d4b483' }); D.rot(g, 'pinhão 8 mm (motor Y: 1,8°/passo)', tx + 14, ty + (Pl.R_COROA + Pl.R_PINHAO * 2) * s + 14, { tam: 10.5, al: 'left', cor: '#cbd5e1' });
    /* papel: do rolo de trás ao da frente, por cima do tambor */
    g.strokeStyle = '#f5f5f0'; g.lineWidth = 2; g.beginPath(); const [ax, ay] = P(0.194, -0.165), [bx, by] = P(0.13, 0.165); g.moveTo(ax, ay); g.arc(tx, ty, Pl.RT * s + 2, -PI + 0.18, -0.18); g.lineTo(bx, by); g.stroke();
    [[-0.165, 0.16, 0.034], [0.165, 0.16, 0.03]].forEach(([z, y, r]) => { const [x2, y2] = P(y, z); g.fillStyle = '#e7e2d5'; g.beginPath(); g.arc(x2, y2, r * s, 0, TAU); g.fill(); g.save(); g.translate(x2, y2); g.rotate(aT * Pl.RT / r); g.strokeStyle = '#94a3b8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * s, 0); g.stroke(); g.restore(); });
    /* furos andando no papel (pinos) */
    for (let i = 0; i < 14; i++) { const a = -PI + 0.25 + ((i * 0.22 + (-st.sy * STEP / Pl.RT)) % (PI - 0.5) + (PI - 0.5)) % (PI - 0.5); g.fillStyle = '#475569'; g.beginPath(); g.arc(tx + Math.cos(a) * (Pl.RT * s + 2), ty + Math.sin(a) * (Pl.RT * s + 2), 2.2, 0, TAU); g.fill(); }
    /* caneta e solenoide */
    const [px, py] = P(Pl.YD + Pl.RT, Pl.ZD); g.fillStyle = '#b45309'; g.fillRect(px - 9, py - 70, 18, 22); g.fillStyle = '#1e40af'; g.fillRect(px - 3, py - 50, 6, 46); g.fillStyle = '#b08d57'; g.beginPath(); g.moveTo(px - 3, py - 4); g.lineTo(px + 3, py - 4); g.lineTo(px, py); g.fill();
    D.rot(g, 'solenoide (Z)', px + 14, py - 60, { tam: 10.5, al: 'left', cor: '#fdba74' }); D.rot(g, 'caneta', px + 8, py - 26, { tam: 10.5, al: 'left', cor: '#93c5fd' });
    D.rot(g, 'tambor R = 45 mm (pinos de tração)', tx - 10, ty - Pl.RT * s - 34, { tam: 10.5, cor: '#e2e8f0' });
    D.rot(g, 'CORTE LATERAL (eixo Y: papel)', cx, 18, { tam: 12.5, peso: 'bold', cor: '#fde68a' });
    /* vista de cima (eixo X): trilho, carrinho, correia e polias */
    const vx0 = W * 0.52, vw = W * 0.44, vy = H * 0.3, kx = vw / 0.62;
    D.rot(g, 'VISTA DE CIMA (eixo X: carrinho)', vx0 + vw / 2, 18, { tam: 12.5, peso: 'bold', cor: '#fde68a' });
    g.fillStyle = '#f5f5f0'; g.fillRect(vx0 + vw / 2 - Pl.LARG_PAPEL / 2 * kx, vy + 40, Pl.LARG_PAPEL * kx, 90);
    g.strokeStyle = '#94a3b8'; g.lineWidth = 3; [vy, vy + 14].forEach((y) => { g.beginPath(); g.moveTo(vx0, y); g.lineTo(vx0 + vw, y); g.stroke(); });
    [[vx0 + vw / 2 + 0.29 * kx, 'motora'], [vx0 + vw / 2 - 0.29 * kx, 'louca']].forEach(([x, n]) => { engr(x, vy - 22, Pl.R_POLIA * kx * 1.6 + 6, 14, aX, '#9ca3af'); D.rot(g, 'polia ' + n, x, vy - 46, { tam: 10, cor: '#94a3b8' }); });
    g.strokeStyle = '#1f2937'; g.lineWidth = 4; g.beginPath(); g.moveTo(vx0 + vw / 2 - 0.29 * kx, vy - 22 - 10); g.lineTo(vx0 + vw / 2 + 0.29 * kx, vy - 22 - 10); g.moveTo(vx0 + vw / 2 - 0.29 * kx, vy - 22 + 10); g.lineTo(vx0 + vw / 2 + 0.29 * kx, vy - 22 + 10); g.stroke();
    const xc = vx0 + vw / 2 + (Pl.X0 + (((st.sx % 1100) + 1100) % 1100) * STEP) * kx; g.fillStyle = '#64748b'; g.fillRect(xc - 16, vy - 12, 32, 36); g.fillStyle = '#1e40af'; g.beginPath(); g.arc(xc, vy + 6, 5, 0, TAU); g.fill();
    D.rot(g, 'carrinho: x = ' + st.sx + ' passos = ' + (st.sx * 0.254).toFixed(1).replace('.', ',') + ' mm', xc, vy + 36, { tam: 10.5, cor: '#e2e8f0', fundo: 'rgba(2,6,23,.7)' });
    /* números */
    let yy = vy + 150; const L = [['Movimento agora', NOME_M[st.m]], ['Passos X / Y', st.sx + ' / ' + st.sy], ['Ângulo do tambor', (aT * 180 / PI).toFixed(1).replace('.', ',') + '°'], ['Ângulo do motor Y', (aP * 180 / PI).toFixed(0) + '° (1,8° por passo)'], ['Ângulo da polia X', (-aX * 180 / PI).toFixed(0) + '° (1,8° por passo)']];
    L.forEach(([a, b]) => { D.rot(g, a, vx0, yy, { tam: 11.5, al: 'left', cor: '#94a3b8' }); D.rot(g, b, vx0 + 150, yy, { tam: 12, al: 'left', cor: '#f8fafc', peso: 'bold' }); yy += 19; });
  }

  /* ═════════ 6. PLOTTER EM 3D (com a ponta da caneta) ═════════ */
  async function plotter3d(api) {
    const Pl = window.Plotter321;
    const st = await E3().cena3D(api, { tipo: 'plotter-calcomp565', modelo: 'mesa', hora: 11, afastar: 0.85, fov: 40, nomes: { tambor: 'Tambor (Y)', carrinho: 'Carrinho (X)', caneta: 'Caneta e solenoide (Z)', pinhao: 'Pinhão do motor Y', poliaD: 'Polia motora (X)', roloSup: 'Rolo de papel', roloTom: 'Rolo que recolhe' },
      textos: { tambor: 'Gira 0,323° por passo e puxa o papel 0,254 mm pelos pinos das margens.', carrinho: 'Corre nas barras cromadas puxado pela correia dentada: 0,254 mm por passo.', caneta: 'Esferográfica apertada por uma mola; o solenoide a levanta ~2 mm para os movimentos sem traço.' },
      aoMontar: (s) => { const rt = Pl.RTS.get(s.obj.id); if (rt) { rt.estudo321 = true; s.rt = rt; rt.vel = 120; rt.sx = 550; rt.sy = 500; rt.iniciarDesenho(Pl.programa('bresenham')); }   /* começa no centro: o 1º traço sai na hora */ },
      porQuadro: (dt, E, raiz, s) => { const rt = s.rt; if (!rt) return; rt.tick(dt * (s.tempo || 1), true); if (s.ponta) { const T = s.T, p = rt.g.localToWorld(new T.Vector3(Pl.X0 + rt.sx * Pl.STEP, Pl.YD + Pl.RT, Pl.ZD)); s.orb.alvo.lerp(p, 0.25); s.alvoTo = null; rt.lupa.visible = true; } else rt.lupa.visible = s.orb.d < 0.25; if (s.info2) s.info2.textContent = (rt.ultimo ? NOME_M[rt.ultimo.m] + '  ∇ = ' + rt.ultimo.nabla : '') + (rt.pena ? '  · caneta no papel' : '  · caneta levantada') + '  · ' + rt.vel + ' passos/s × tempo ' + String(s.tempo || 1).replace('.', ','); } });
    api.limpezas.push(() => { Pl.RTS.forEach((r, id) => { if (r.estudo321) { try { r.dispose(); } catch (e) { /* ignora */ } Pl.RTS.delete(id); } }); AG().Som.zumbido(false); });
    if (!st.rt) return st;
    const info2 = document.createElement('div'); info2.style.cssText = 'position:absolute;right:10px;top:10px;background:rgba(15,23,42,.88);border:1px solid #334155;border-radius:8px;padding:5px 9px;font:12px monospace;color:#fde68a;z-index:3'; api.palco.appendChild(info2); st.info2 = info2;
    st.tempo = 1;
    const ponta = (on) => { st.ponta = on; if (on) { st.dTo = 0.024; st.orb.d = Math.min(st.orb.d, 0.07); st.orb.pitch = 0.5; st.orb.yaw = 0.35; st.tempo = 0.25; st.rt.gradeLupa = true; } else { st.geral(); st.tempo = 1; st.rt.gradeLupa = false; } };
    E3().controles(api, [['select', 'Desenho', Pl.PROGRAMAS, 'bresenham', (v) => { st.rt.novaFolha(); st.rt.iniciarDesenho(Pl.programa(v)); }], ['select', 'Passos/s', [['5', '5'], ['30', '30'], ['120', '120'], ['300', '300 (real)'], ['2000', '2 000'], ['1000000', 'instantâneo']], '120', (v) => { st.rt.vel = +v; }], ['range', 'Tempo', 0.02, 1, 0.01, 1, (v) => { st.tempo = v; }, (v) => '×' + v.toFixed(2).replace('.', ',')], ['botao', '🔍 Ponta da caneta', () => ponta(true)], ['botao', '⤢ Visão geral', () => ponta(false)], ['botao', '⏯', () => { st.rt.rodando = !st.rt.rodando; }], ['botao', '📄 Nova folha', () => { st.rt.novaFolha(); }], ['check', 'som', true, (v) => { st.rt.som = v; if (!v) AG().Som.zumbido(false); }]]);
    E3().controles3D(api, st, {});
    api.texto('A Calcomp 565 do catálogo desenhando, passo a passo. <b>🔍 Ponta da caneta</b> leva a câmera a poucos centímetros da esfera da esferográfica (o tempo cai para ×0,25; use "Tempo" para ir mais devagar): a lupa mostra o papel em 50 pontos por mm — fibras, poros, a tinta que se espalha nas fibras e o brilho da tinta fresca — e a malha de 0,254 mm em vermelho: cada passo anda uma casa, na horizontal, na vertical ou na diagonal (o canto de cima à direita diz qual movimento e o ∇). A câmera segue a caneta.');
    return st;
  }

  /* ═════════ 7. TELA DO PC (2D) e PC em 3D ═════════ */
  function tela(api) {
    const D = window.IBMPC321, dos = new D.DOS({ disco: true, aoDisco: (d) => AG().Som.disquete(d), plotter: () => (window.Plotter321 ? Plotter321.enviar(Plotter321.programa('bezier')) : false), imprimir: () => {} });
    const cvT = document.createElement('canvas'); cvT.width = 720; cvT.height = 350; const gT = cvT.getContext('2d'); gT.fillStyle = '#000'; gT.fillRect(0, 0, 720, 350);
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => { dos.tick(dt); dos.desenhar(gT); g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H); const k = Math.min(W / 760, H / 390), w = 720 * k, h = 350 * k, x = (W - w) / 2, y = (H - h) / 2; g.fillStyle = '#0c120e'; g.fillRect(x - 14, y - 14, w + 28, h + 28); g.drawImage(cvT, x, y, w, h); g.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = 0; yy < h; yy += 2 * k) g.fillRect(x, y + yy, w, k * 0.7); if (!s.foco) E3().D.rot(g, 'clique na tela para digitar', W / 2, H - 12, { tam: 11.5, cor: '#86efac' }); },
      { aoClicar: (x, y, s) => { s.foco = true; } });
    dos.vel = 400; dos.ligar();
    const kd = (e) => { if (!st.foco || !api.vivo || api.oculta) return; if (e.key === 'Escape') { st.foco = false; return; } e.preventDefault(); e.stopPropagation(); AG().Som.clique(0.18, 2400); dos.tecla(e); };
    document.addEventListener('keydown', kd, true); api.limpezas.push(() => document.removeEventListener('keydown', kd, true));
    const cmd = (c) => { st.foco = true; if (dos.modo === 'basic' && !/^\d/.test(c)) { dos.execBasic('SYSTEM'); } c.split('').forEach((ch) => dos.tecla({ key: ch })); dos.tecla({ key: 'Enter' }); };
    E3().controles(api, [['botao', 'DIR', () => cmd('DIR')], ['botao', 'TYPE README.TXT', () => cmd('TYPE README.TXT')], ['botao', 'BRESENHAM', () => cmd('BRESENHAM')], ['botao', 'BEZIER', () => cmd('BEZIER')], ['botao', 'CLS', () => cmd('CLS')], ['select', 'Pontos/s', [['30', '30'], ['400', '400'], ['4000', '4 000'], ['1000000', 'instantâneo']], '400', (v) => { dos.vel = +v; }], ['botao', '⏻ Reiniciar', () => { AG().Som.pronto(); dos.ligar(); }]]);
    api.texto('O PC DOS e o BASIC simulados. <b>BRESENHAM</b> desenha 16 raios (os 8 octantes) e <b>BEZIER</b> desenha curvas por De Casteljau → segmentos → Bresenham — <b>pixel por pixel</b>, na velocidade escolhida (30 pontos/s mostra cada pixel acendendo). A tela gráfica tem 720 × 348 pontos, como a placa Hercules (1982), que dava gráficos no monitor 5151; o fósforo de longa persistência deixa um rastro que some devagar. No BASIC: SCREEN 2, LINE (x1,y1)-(x2,y2), PSET, BEZIER x0,y0,…, LIST, RUN, SYSTEM.');
    return st;
  }
  async function pc3d(api) {
    const D = window.IBMPC321;
    const st = await E3().cena3D(api, { tipo: 'ibm-pc-5150', modelo: 'completo', hora: 15, afastar: 0.85, nomes: { tela: 'Monitor 5151 (fósforo verde)', trincoA: 'Trinco da unidade A:', discoA: 'Disquete', cabeca: 'Cabeça da impressora 5152', interruptor: 'Chave liga/desliga' }, textos: {},
      aoMontar: (s) => { const rt = D.RTS.get(s.obj.id); if (rt) { rt.estudo321 = true; s.rt = rt; rt.ligar(); } },
      porQuadro: (dt, E, raiz, s) => { if (s.rt) s.rt.tick(dt); } });
    api.limpezas.push(() => { D.soltar(); D.RTS.forEach((r, id) => { if (r.estudo321) { try { r.dispose(); } catch (e) { /* ignora */ } D.RTS.delete(id); } }); });
    if (!st.rt) return st;
    E3().controles(api, [['botao', '⌨️ Digitar', () => D.capturar(st.rt)], ['botao', '🔍 Tela', () => { st.focar(st.rt.tela, 0.42); }], ['botao', '⤢ Visão geral', () => st.geral()], ['botao', 'BRESENHAM', () => { const d = st.rt.dos; if (d.modo === 'basic') d.execBasic('SYSTEM'); 'BRESENHAM'.split('').forEach((c) => d.tecla({ key: c })); d.tecla({ key: 'Enter' }); }], ['botao', 'PRINT README.TXT', () => { const d = st.rt.dos; 'PRINT README.TXT'.split('').forEach((c) => d.tecla({ key: c })); d.tecla({ key: 'Enter' }); }], ['botao', '💾 Disquete', () => { st.rt.discoA = !st.rt.discoA; st.rt.trincoA = st.rt.discoA; st.rt.poseDrive('A'); if (st.rt.discoA) st.rt.drive(0.6); }]]);
    E3().controles3D(api, st, {});
    api.texto('O IBM PC 5150 do catálogo, ligado: a contagem de memória, o bipe e o PC DOS. <b>⌨️ Digitar</b> captura o teclado (Esc solta): as teclas do Model F descem e clicam. O monitor usa um shader de fósforo verde (curvatura do tubo, linhas de varredura, brilho e persistência).');
    return st;
  }

  /* ═════════ 8. HISTÓRIA ═════════ */
  function historia(api, opc) {
    const H0 = AG().HISTORIA, grupos = [['bresenham', '📏 Bresenham'], ['bezier', '〰️ Bézier e De Casteljau'], ['maquinas', '🖊️ As máquinas']];
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desHist(g, W, H, t, s), { aoClicar: (x, y, s) => { const L = H0[s.gr], i = Math.round((x - 40) / ((s.W - 80) / Math.max(1, L.length - 1))); if (y > s.H - 80 && i >= 0 && i < L.length) { s.sel = i; mostrar(); } } });
    st.gr = (opc && opc.gr) || 'bresenham'; st.sel = 0;
    const mostrar = () => { const m = H0[st.gr][st.sel]; api.texto('<b>' + m.a + ' — ' + m.t + '</b>: ' + m.d, api.voz() ? m.t + '. ' + m.d : null); };
    E3().controles(api, [['select', 'Assunto', grupos, st.gr, (v) => { st.gr = v; st.sel = 0; mostrar(); }], ['botao', '◀', () => { st.sel = Math.max(0, st.sel - 1); mostrar(); }], ['botao', '▶', () => { st.sel = Math.min(H0[st.gr].length - 1, st.sel + 1); mostrar(); }]]);
    mostrar(); return st;
  }
  function desHist(g, W, H, t, st) {
    const D = E3().D, L = AG().HISTORIA[st.gr]; st.W = W; st.H = H; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const y = H - 60, x0 = 40, p = (W - 80) / Math.max(1, L.length - 1);
    g.strokeStyle = '#475569'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(W - 40, y); g.stroke();
    L.forEach((m, i) => { const x = x0 + i * p, on = i === st.sel; g.fillStyle = on ? '#facc15' : '#64748b'; g.beginPath(); g.arc(x, y, on ? 8 : 5, 0, TAU); g.fill(); D.rot(g, m.a, x, y + 18, { tam: 10, cor: on ? '#fde68a' : '#94a3b8' }); D.rot(g, m.t, x, y + 32 + (i % 2) * 13, { tam: 9.5, cor: on ? '#f8fafc' : '#64748b' }); });
    const m = L[st.sel], cx = W / 2, cy = (y - 40) / 2 + 20, s = Math.min(W * 0.6, y - 60);
    g.save(); g.translate(cx, cy);
    /* desenho do marco: uma malha com a linha de Bresenham, a gaiola de Bézier, a plotter ou o PC */
    if (st.gr === 'bresenham') { const n = 14, c = s / n / 1.6; g.strokeStyle = 'rgba(148,163,184,.25)'; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(-n * c / 2 + i * c, -n * c / 3); g.lineTo(-n * c / 2 + i * c, n * c / 3); g.stroke(); } const k = Math.floor((t * 4) % 15); AG().bresenhamLine(0, 0, 13, 6).slice(0, k + 1).forEach((q) => { g.fillStyle = '#ef4444'; g.fillRect(-n * c / 2 + q.x * c - 3, n * c / 3 - q.y * c * 1.0 - 3, 6, 6); }); g.strokeStyle = '#38bdf8'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(-n * c / 2, n * c / 3); g.lineTo(-n * c / 2 + 13 * c, n * c / 3 - 6 * c); g.stroke(); g.setLineDash([]); }
    else if (st.gr === 'bezier') { const P = [[-s * 0.4, s * 0.2], [-s * 0.2, -s * 0.3], [s * 0.2, s * 0.3], [s * 0.4, -s * 0.2]], tt = (t * 0.2) % 1, niv = AG().deCasteljauNiveis(P, tt); niv.forEach((l, k) => { g.strokeStyle = CORES[k]; g.beginPath(); l.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); }); g.strokeStyle = '#facc15'; g.lineWidth = 3; g.beginPath(); AG().deCasteljauBezier(P, 60).forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); g.lineWidth = 1; }
    else { g.fillStyle = '#8aa3b8'; g.fillRect(-s * 0.4, 0, s * 0.8, s * 0.12); g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(0, -s * 0.02, s * 0.07, 0, TAU); g.fill(); g.fillStyle = '#64748b'; const x = Math.sin(t) * s * 0.3; g.fillRect(x - 10, -s * 0.16, 20, 16); g.fillStyle = '#d8d0bd'; g.fillRect(-s * 0.2, -s * 0.5, s * 0.4, s * 0.26); g.fillStyle = '#0a1a0e'; g.fillRect(-s * 0.15, -s * 0.47, s * 0.3, s * 0.18); g.fillStyle = '#33ff66'; g.font = '12px monospace'; g.fillText('A>_', -s * 0.13, -s * 0.38); }
    g.restore();
    D.rot(g, m.a + ' — ' + m.t, W / 2, 18, { tam: 15, peso: 'bold', cor: '#fde68a' });
  }

  /* ═════════ janela ═════════ */
  let J = null;
  function abrir(opc) {
    const o = opc || {}; if (J && J.vivo) J.fechar();
    const pc = o.origem === 'pc';
    const abas = pc ? [['tela', '🖥️ Tela do PC'], ['pc3d', '🖥️ PC em 3D'], ['bresenham', '📏 Bresenham'], ['octantes', '🧭 Octantes'], ['bezier', '〰️ Bézier'], ['bezier3d', '🧊 Bézier em 3D'], ['historia', '📜 História']]
      : [['plotter3d', '🖊️ Plotter em 3D'], ['bresenham', '📏 Bresenham'], ['octantes', '🧭 Octantes'], ['mecanica', '⚙️ Mecânica'], ['bezier', '〰️ Bézier'], ['bezier3d', '🧊 Bézier em 3D'], ['historia', '📜 História']];
    J = E3().janela({ velGlobal: true, titulo: pc ? '🔬 IBM PC 5150 — Bresenham e Bézier na tela' : '🔬 Plotter Calcomp 565 — Bresenham, Bézier e a ponta da caneta', voz: !!o.voz, aba: o.aba || abas[0][0],
      abas: abas.map(([id, r]) => ({ id, rotulo: r })),
      aoFechar: () => { AG().Som.zumbido(false); try { window.IBMPC321 && IBMPC321.soltar(); } catch (e) { /* ignora */ } },
      aoTrocar: (id, api) => {
        AG().Som.zumbido(false);
        const f2 = { bresenham, octantes, bezier, mecanica, historia, tela }[id]; if (f2) { api._st = f2(api, o); return; }
        if (id === 'bezier3d') bezier3d(api).then((s) => { api._st = s; });
        if (id === 'plotter3d') plotter3d(api).then((s) => { api._st = s; });
        if (id === 'pc3d') pc3d(api).then((s) => { api._st = s; });
      } });
    return J;
  }
  function docs() {
    const D = window.ObjDocsDados && window.ObjDocsDados.D; if (!D) return false;
    const F = ['Bresenham, J. E. — Algorithm for computer control of a digital plotter (IBM Systems Journal, 1965): https://ibm1401.computerhistory.org/Pics3/bresenham1965.pdf', 'IBM 1401 — Bresenham line draw: https://ibm1401.computerhistory.org/BresenhamLineDraw.html', 'Wikipedia — Calcomp plotter: https://en.wikipedia.org/wiki/Calcomp_plotter', 'Wikipedia — IBM 1627: https://en.wikipedia.org/wiki/IBM_1627', 'Wikipedia — Bresenham\'s line algorithm: https://en.wikipedia.org/wiki/Bresenham%27s_line_algorithm'];
    if (!D['plotter-calcomp565']) D['plotter-calcomp565'] = { r: 'Plotter de tambor Calcomp 565 (1959; IBM 1627 mod. 1) funcionando: tambor dentado (Y), carrinho com correia e polias (X), solenoide da caneta (Z), papel de 12" com furos de tração; desenha pelo algoritmo de Bresenham (e Bézier → Bresenham), com sons dos motores e do solenoide.', u: 'E desenha/pausa; painel: desenho, velocidade (25 a 5 000 passos/s ou instantâneo), nova folha, som. O modo estudo leva a câmera até a ponta da caneta.', m: 'Passo 0,01" (0,254 mm) nos dois eixos; ~300 passos/s; papel de 12" (11" úteis), rolo de 120 pés; tambor de 45 mm de raio; motores de 1,8°/passo; gabinete ≈ 0,78 × 0,42 × 0,40 m (aprox.).', fontes: F.concat(['Computermuseum UvA — Calcomp 565: https://ub.fnwi.uva.nl/computermuseum/calcomp565.html']) };
    if (!D['ibm-pc-5150']) D['ibm-pc-5150'] = { r: 'IBM PC 5150 (1981) com monitor 5151 de fósforo verde, teclado Model F de 83 teclas (cabo espiralado), impressora matricial 5152 e duas unidades de 5¼"; PC DOS e BASIC simulados (DIR, TYPE, BASIC, LINE, BEZIER, RUN PLOTTER, PRINT).', u: 'E na chave vermelha liga; E na tela/teclado digita (Esc sai); E no trinco e na fenda da unidade A:. BRESENHAM e BEZIER desenham pixel por pixel.', m: 'Gabinete 20" × 16" × 5,5"; teclado 20" × 8" × 2"; monitor 15" × 14" × 11", 80 × 25 caracteres (720 × 350); impressora 16" × 15" × 4", 80 car./s; Intel 8088 a 4,77 MHz; 16–256 KB.', fontes: ['Jim Austin Computer Collection — IBM 5150: https://computermuseum.org.uk/fixed_pages/IBM5150.html', 'Lo-tech — IBM Personal Computer 5150: https://lo-tech.co.uk/wiki/IBM_Personal_Computer_5150'].concat(F) };
    if (!D['disquete-525']) D['disquete-525'] = { r: 'Disquete de 5¼" (160 KB no PC DOS 1.0): capa preta flexível, etiqueta, furo do eixo, janela de leitura e recorte de proteção.', u: 'Decoração; a unidade A: do IBM PC tem o seu próprio disquete (E na fenda).', m: '133 × 133 mm.', fontes: ['Lo-tech — IBM Personal Computer 5150: https://lo-tech.co.uk/wiki/IBM_Personal_Computer_5150'] };
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    const it = (o) => [['📏 Bresenham (passo a passo)', 'bresenham'], ['🧭 Octantes (Tabela 1)', 'octantes'], ['〰️ Bézier / De Casteljau', 'bezier'], ['🧊 Bézier em 3D', 'bezier3d'], ['📜 História', 'historia']].map(([r, a]) => ({ rotulo: r, abrir: () => abrir({ aba: a, origem: o }) }));
    window.ObjDocsEstudos['plotter-calcomp565'] = [{ rotulo: '🖊️ Plotter em 3D (ponta da caneta)', abrir: () => abrir({ aba: 'plotter3d' }) }, { rotulo: '⚙️ Mecânica', abrir: () => abrir({ aba: 'mecanica' }) }].concat(it('plotter'));
    window.ObjDocsEstudos['ibm-pc-5150'] = [{ rotulo: '🖥️ Tela do PC', abrir: () => abrir({ aba: 'tela', origem: 'pc' }) }, { rotulo: '🖥️ PC em 3D', abrir: () => abrir({ aba: 'pc3d', origem: 'pc' }) }].concat(it('pc'));
    return true;
  }
  if (!docs()) { const t = setInterval(() => { if (docs()) clearInterval(t); }, 600); setTimeout(() => clearInterval(t), 20000); }
  window.EstudoAlgoritmos321 = { abrir };
})();
