/* js/objetos/obras-366-base.js — [366ª, lote 9] BASE DAS GRANDES OBRAS DA HISTÓRIA (window.Obras366)
 *
 * Pedido (verbatim): "Para cada um, faça uma pesquisa detalhada, arquiteture as dimensões, cômodos e câmaras internas e partes externas,
 * escolha as texturas que melhor representem. Coloque apenas os polígonos necessários [...] use dos recursos do renderizador para que os
 * maiores detalhes apareçam de perto. Otimize as estruturas montadas para se ver de diversas distâncias."
 *
 * Como cada obra é montada (mesma técnica do Coliseu e da Torre de Pisa — js/objetos/od-monumentos-render.js):
 *  · TRÊS NÍVEIS DE DETALHE (LOD) em sub-grupos 'lod0' / 'lod1' / 'lod2', gerados pela MESMA função gerar(Q, c, nivel): no nível 0 entram as
 *    câmaras internas, as escadas, as colunas caneladas, as nervuras, os merlões, as treliças de verdade; no 1 só as massas e as texturas;
 *    no 2 uma casca mínima. A troca é feita pelo Monumentos316.prepararLOD (distância à câmera, transição por pontilhado — sem "pulo").
 *  · os níveis 1 e 2 não entram na colisão (semColisao): de perto anda-se sobre a geometria detalhada (pisos, rampas, escadas, terraços).
 *  · texturas em METROS (ObjDet.texMetro: a mesma densidade em qualquer face) desenhadas por código: calcário, granito, tijolo romano e Ming,
 *    telha de Florença, chumbo, reboco, pedra de Paris, vitral, mármore policromo, arenito vermelho com filetes de mármore, pietra dura,
 *    caligrafia, azulejos persas (haft-rangi, mosaico, banna'i), Iznik, tapete, treliça de ferro recortada, fachadas de vidro e de
 *    calcário com janelas, telhas de Sydney, vitral de Brasília, asfalto com faixas, água, LEDs.
 *  · pontos de visita (🎥 no painel): voo de câmera até as câmaras e mirantes de cada obra.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Obras366 || !window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + (k || 0) * 311.7) * 43758.5453; return x - Math.floor(x); };

  /* ═════════════ texturas (desenho do canvas: g, w, h) ═════════════ */
  const blocos = (base, junta, varr, nx, ny, extra) => (g, w, h) => { g.fillStyle = junta; g.fillRect(0, 0, w, h); const bh = h / ny, j = Math.max(0.6, w / 160); for (let r = 0; r < ny; r++) { const n = nx + (r % 3 === 1 ? 1 : 0), off = rnd(r, 2) * w / n; for (let q = -1; q <= n; q++) { const bw = w / n, x = q * bw + off, v = (rnd(q * 17 + r, 5) - 0.5) * varr; g.fillStyle = 'rgb(' + base.map((cc) => Math.round(Math.max(0, Math.min(255, cc + v)))).join(',') + ')'; g.fillRect(x + j, r * bh + j, bw - 2 * j, bh - 2 * j); } } if (extra) extra(g, w, h); };
  const pontos = (n, cor, rmax) => (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = typeof cor === 'function' ? cor(i) : cor; g.beginPath(); g.arc(rnd(i, 1) * w, rnd(i, 2) * h, 0.3 + rnd(i, 3) * rmax, 0, TAU); g.fill(); } };
  const roseta = (g, cx, cy, r, n, cores) => { for (let k = 0; k < n; k++) { const a = k / n * TAU; g.fillStyle = cores[k % cores.length]; g.beginPath(); g.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.42, r * 0.18, a, 0, TAU); g.fill(); } g.fillStyle = cores[cores.length - 1]; g.beginPath(); g.arc(cx, cy, r * 0.22, 0, TAU); g.fill(); };
  const estrela = (g, cx, cy, r, n, cor, k) => { g.fillStyle = cor; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, rr = i % 2 ? r * (k || 0.5) : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  const TEX = {
    calcario: [blocos([206, 182, 138], '#9c8763', 34, 3, 4, pontos(260, 'rgba(110,90,60,.35)', 1.3)), 4.5, 4.0, { roughness: 0.95 }],
    calcarioLiso: [blocos([236, 226, 204], '#cfc2a4', 10, 2, 3), 6, 4.5, { roughness: 0.7 }],
    granito: [(g, w, h) => { blocos([176, 120, 112], '#6b4b45', 26, 2, 4)(g, w, h); pontos(900, (i) => ['rgba(40,30,30,.55)', 'rgba(240,220,210,.5)', 'rgba(120,70,60,.6)'][i % 3], 1.1)(g, w, h); }, 4, 4, { roughness: 0.55 }],
    tijolo: [blocos([176, 104, 70], '#cfc6b4', 30, 4, 16), 1.6, 0.8, { roughness: 0.9 }],
    tijoloCinza: [blocos([128, 126, 118], '#b9b4a6', 22, 4, 16), 1.6, 0.8, { roughness: 0.92 }],
    telhaVermelha: [(g, w, h) => { g.fillStyle = '#7c2d17'; g.fillRect(0, 0, w, h); const n = 8, m = 6; for (let r = 0; r < m; r++) for (let q = 0; q < n; q++) { const x = q * w / n + (r % 2) * w / n / 2, y = r * h / m, v = rnd(q + r * 9, 3) * 40; const gr = g.createLinearGradient(x, 0, x + w / n, 0); gr.addColorStop(0, 'rgb(' + (140 + v) + ',58,32)'); gr.addColorStop(0.5, 'rgb(' + (196 + v * 0.6) + ',92,52)'); gr.addColorStop(1, 'rgb(' + (130 + v) + ',52,30)'); g.fillStyle = gr; g.fillRect(x + 0.6, y, w / n - 1.2, h / m - 0.8); } }, 1.2, 0.9, { roughness: 0.8 }],
    chumbo: [(g, w, h) => { g.fillStyle = '#7d848a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(40,46,52,.55)'; g.fillRect(i * w / 4, 0, 1.4, h); g.fillStyle = 'rgba(220,225,230,.25)'; g.fillRect(i * w / 4 + 1.4, 0, 1, h); } g.fillStyle = 'rgba(40,46,52,.35)'; g.fillRect(0, h / 2, w, 1); pontos(160, 'rgba(255,255,255,.06)', 3)(g, w, h); }, 2.4, 2.4, { roughness: 0.55, metalness: 0.45 }],
    reboco: [(g, w, h) => { g.fillStyle = '#d7a77a'; g.fillRect(0, 0, w, h); pontos(400, (i) => i % 2 ? 'rgba(150,90,50,.12)' : 'rgba(255,230,200,.12)', 4)(g, w, h); }, 4, 4, { roughness: 0.95 }],
    mosaicoOuro: [(g, w, h) => { g.fillStyle = '#a77b28'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const v = rnd(x * 7 + y, 4); g.fillStyle = 'rgb(' + Math.round(190 + v * 60) + ',' + Math.round(150 + v * 50) + ',' + Math.round(50 + v * 30) + ')'; g.fillRect(x + 0.4, y + 0.4, 3.2, 3.2); } }, 1.5, 1.5, { roughness: 0.35, metalness: 0.6 }],
    pedraParis: [blocos([214, 204, 182], '#a99f8a', 18, 2, 5, pontos(200, 'rgba(90,80,60,.2)', 1.2)), 3, 3, { roughness: 0.9 }],
    vitral: [(g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); const C = ['#1d4ed8', '#b91c1c', '#15803d', '#ca8a04', '#7e22ce', '#0e7490']; const n = 8; for (let y = 0; y < n; y++) for (let x = 0; x < n / 2; x++) { g.fillStyle = C[Math.floor(rnd(x + y * 9, 6) * C.length)]; g.fillRect(x * w / (n / 2) + 1, y * h / n + 1, w / (n / 2) - 2, h / n - 2); } }, 1.2, 2.4, { emissive: 0x333333, roughness: 0.3 }],
    marmorePolicromo: [(g, w, h) => { g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f5d43'; g.lineWidth = w / 40; g.strokeRect(w * 0.08, h * 0.06, w * 0.84, h * 0.4); g.strokeRect(w * 0.08, h * 0.54, w * 0.38, h * 0.4); g.strokeRect(w * 0.54, h * 0.54, w * 0.38, h * 0.4); g.fillStyle = '#c98b8b'; g.fillRect(w * 0.2, h * 0.16, w * 0.6, h * 0.2); g.fillStyle = '#2f5d43'; g.fillRect(0, h * 0.48, w, h * 0.03); }, 6, 6, { roughness: 0.45 }],
    arenito: [blocos([170, 82, 60], '#8a4b3a', 22, 2, 5, pontos(220, 'rgba(90,40,30,.25)', 1)), 3, 3, { roughness: 0.85 }],
    arenitoPainel: [(g, w, h) => { g.fillStyle = '#ad5a42'; g.fillRect(0, 0, w, h); pontos(220, 'rgba(90,40,30,.2)', 1)(g, w, h); g.strokeStyle = '#efe9df'; g.lineWidth = w / 32; g.strokeRect(w * 0.08, h * 0.08, w * 0.84, h * 0.84); g.beginPath(); g.moveTo(w * 0.2, h * 0.9); g.lineTo(w * 0.2, h * 0.45); g.quadraticCurveTo(w * 0.2, h * 0.2, w * 0.5, h * 0.16); g.quadraticCurveTo(w * 0.8, h * 0.2, w * 0.8, h * 0.45); g.lineTo(w * 0.8, h * 0.9); g.stroke(); estrela(g, w * 0.5, h * 0.55, w * 0.1, 6, '#efe9df', 0.5); }, 4, 4, { roughness: 0.8 }],
    pietraDura: [(g, w, h) => { g.fillStyle = '#f1ede4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b4a2a'; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); const C = ['#b45309', '#065f46', '#7f1d1d', '#1e3a8a', '#a16207']; for (let i = 0; i < 4; i++) { const cx = (i % 2 + 0.5) * w / 2, cy = (Math.floor(i / 2) + 0.5) * h / 2; g.fillStyle = C[i % 5]; g.beginPath(); g.moveTo(cx, cy - h * 0.18); g.quadraticCurveTo(cx + w * 0.12, cy, cx, cy + h * 0.18); g.quadraticCurveTo(cx - w * 0.12, cy, cx, cy - h * 0.18); g.fill(); roseta(g, cx, cy, w * 0.07, 6, [C[(i + 1) % 5], C[(i + 2) % 5], '#facc15']); } g.strokeStyle = '#a16207'; g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, k * h / 6); g.lineTo(w, k * h / 6 + h / 12); g.stroke(); } }, 1.6, 1.6, { roughness: 0.35 }],
    caligrafia: [(g, w, h) => { g.fillStyle = '#f3efe6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 2.2; for (let i = 0; i < 6; i++) { const x0 = i * w / 6 + 4; g.beginPath(); g.moveTo(x0, h * 0.72); g.lineTo(x0, h * 0.2); g.moveTo(x0 + 6, h * 0.72); g.quadraticCurveTo(x0 + 14, h * 0.4, x0 + 18, h * 0.72); g.lineTo(x0 - 2, h * 0.72); g.stroke(); g.beginPath(); g.arc(x0 + 12, h * 0.3, 2, 0, TAU); g.stroke(); } g.fillStyle = '#111'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); }, 2, 1, { roughness: 0.4 }],
    azulejoHaft: [(g, w, h) => { g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fde68a'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); for (let t = 0; t <= 40; t++) { const a = t / 40 * TAU * 1.5 + k * Math.PI / 2, r = 6 + t * 0.9; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } g.stroke(); } [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]].forEach(([x, y], i) => roseta(g, x, y, w * 0.13, 8, i === 4 ? ['#f8fafc', '#38bdf8', '#facc15'] : ['#38bdf8', '#f8fafc', '#facc15'])); g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 1; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2); }, 1.4, 1.4, { roughness: 0.25 }],
    azulejoCupula: [(g, w, h) => { g.fillStyle = '#1d9fb3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fef3c7'; g.lineWidth = 2.5; for (let k = 0; k < 3; k++) { g.beginPath(); for (let t = 0; t <= 60; t++) { const x = t / 60 * w, y = h * (0.2 + k * 0.3) + Math.sin(t / 60 * TAU * 2 + k) * h * 0.1; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 6; i++) roseta(g, (i % 3 + 0.5) * w / 3, (Math.floor(i / 3) * 0.5 + 0.35) * h, w * 0.06, 6, ['#fef3c7', '#1e3a8a', '#facc15']); }, 3, 3, { roughness: 0.25 }],
    azulejoMosaico: [(g, w, h) => { g.fillStyle = '#e6eef0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const cx = (i % 2 + 0.5) * w / 2, cy = (Math.floor(i / 2) + 0.5) * h / 2; estrela(g, cx, cy, w * 0.22, 8, '#1e40af', 0.62); estrela(g, cx, cy, w * 0.13, 8, '#22a6b3', 0.55); estrela(g, cx, cy, w * 0.05, 8, '#f8fafc', 0.5); } estrela(g, 0, 0, w * 0.1, 4, '#0f766e', 0.4); estrela(g, w, h, w * 0.1, 4, '#0f766e', 0.4); estrela(g, w / 2, h / 2, w * 0.08, 4, '#ca8a04', 0.4); }, 1.6, 1.6, { roughness: 0.3 }],
    tijoloAzul: [(g, w, h) => { blocos([196, 160, 116], '#9e8664', 18, 4, 16)(g, w, h); const s = w / 16; g.fillStyle = '#1e5fa8'; const pad = [[1, 1, 6, 1], [1, 1, 1, 6], [6, 1, 1, 6], [1, 6, 6, 1], [3, 3, 2, 2], [9, 9, 6, 1], [9, 9, 1, 6], [14, 9, 1, 6], [9, 14, 6, 1], [11, 11, 2, 2]]; pad.forEach(([x, y, ww, hh]) => g.fillRect(x * s, y * s, ww * s, hh * s)); g.fillStyle = '#22a6b3'; g.fillRect(3 * s, 3 * s, 2 * s, 2 * s); }, 3, 3, { roughness: 0.6 }],
    iznik: [(g, w, h) => { g.fillStyle = '#f5f7f8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1e3a8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w * 0.42, h * 0.6, w / 2, h * 0.3); g.stroke(); [[0.5, 0.25, '#b91c1c'], [0.32, 0.55, '#1d4ed8'], [0.68, 0.55, '#0e9aa7']].forEach(([x, y, c]) => { g.fillStyle = c; g.beginPath(); g.moveTo(w * x, h * (y - 0.12)); g.quadraticCurveTo(w * (x + 0.09), h * y, w * x, h * (y + 0.08)); g.quadraticCurveTo(w * (x - 0.09), h * y, w * x, h * (y - 0.12)); g.fill(); }); g.fillStyle = '#16a34a'; g.beginPath(); g.ellipse(w * 0.38, h * 0.8, w * 0.1, h * 0.03, -0.6, 0, TAU); g.ellipse(w * 0.62, h * 0.8, w * 0.1, h * 0.03, 0.6, 0, TAU); g.fill(); g.strokeStyle = '#94a3b8'; g.lineWidth = 1; g.strokeRect(0, 0, w, h); }, 0.6, 0.6, { roughness: 0.2 }],
    tapete: [(g, w, h) => { g.fillStyle = '#8b1e2b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c27a'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#5b1220'; g.beginPath(); g.moveTo(w * 0.2, h * 0.9); g.lineTo(w * 0.2, h * 0.35); g.quadraticCurveTo(w * 0.5, h * 0.05, w * 0.8, h * 0.35); g.lineTo(w * 0.8, h * 0.9); g.fill(); roseta(g, w / 2, h * 0.55, w * 0.12, 8, ['#e8c27a', '#1e3a8a', '#e8c27a']); }, 1.2, 1.6, { roughness: 0.98 }],
    trelica: [(g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#5b4636'; g.lineCap = 'square'; g.lineWidth = w / 14; g.strokeRect(0, 0, w, h); g.lineWidth = w / 26; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }, 4, 4, { transparent: false, alphaTest: 0.5, side: 2, roughness: 0.6, metalness: 0.4 }],
    empire: [(g, w, h) => { g.fillStyle = '#c9c2b0'; g.fillRect(0, 0, w, h); g.fillStyle = '#8e9aa4'; g.fillRect(w * 0.2, 0, w * 0.6, h); g.fillStyle = '#26303a'; g.fillRect(w * 0.26, h * 0.12, w * 0.48, h * 0.62); g.fillStyle = 'rgba(160,190,215,.35)'; g.fillRect(w * 0.27, h * 0.13, w * 0.2, h * 0.3); g.fillStyle = '#6b7680'; g.fillRect(w * 0.2, h * 0.76, w * 0.6, h * 0.24); g.fillStyle = '#b9b2a0'; g.fillRect(w * 0.2 - 1, 0, 2, h); g.fillRect(w * 0.8 - 1, 0, 2, h); }, 1.6, 3.8, { roughness: 0.6 }],
    vidroBurj: [(g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fb3c9'); gr.addColorStop(1, '#5b7f97'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#d8e0e6'; g.fillRect(0, 0, w * 0.08, h); g.fillRect(0, h * 0.94, w, h * 0.06); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(w * 0.12, h * 0.05, w * 0.2, h * 0.85); }, 1.5, 4.0, { roughness: 0.12, metalness: 0.75 }],
    telhaSydney: [(g, w, h) => { g.fillStyle = '#d9d3c4'; g.fillRect(0, 0, w, h); const n = 8; for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { const ch = (q + r) % 2; g.fillStyle = ch ? '#f6f4ee' : '#e7e1d2'; g.save(); g.translate((q + 0.5) * w / n, (r + 0.5) * h / n); g.rotate((r % 2 ? 1 : -1) * Math.PI / 4); g.fillRect(-w / n * 0.33, -h / n * 0.33, w / n * 0.66, h / n * 0.66); g.restore(); } }, 1.2, 1.2, { roughness: 0.25 }],
    vitralBrasilia: [(g, w, h) => { g.fillStyle = '#e2f0f7'; g.fillRect(0, 0, w, h); [['#1e5fa8', 0], ['#38bdf8', 1.4], ['#16a34a', 2.6], ['#f8fafc', 3.7], ['#7c4a1e', 4.4]].forEach(([c, ph]) => { g.strokeStyle = c; g.lineWidth = w * 0.06; g.beginPath(); for (let t = 0; t <= 60; t++) { const y = t / 60 * h; g.lineTo(w / 2 + Math.sin(t / 60 * TAU + ph) * w * 0.38, y); } g.stroke(); }); }, 6, 9, { roughness: 0.15, transparent: true, opacity: 0.82, side: 2, emissive: 0x18323f, depthWrite: false }],
    concreto: [(g, w, h) => { g.fillStyle = '#d4d2cc'; g.fillRect(0, 0, w, h); pontos(500, (i) => i % 2 ? 'rgba(120,118,112,.18)' : 'rgba(255,255,255,.2)', 1.5)(g, w, h); g.fillStyle = 'rgba(100,100,95,.25)'; g.fillRect(0, h / 2, w, 1); g.fillRect(w / 2, 0, 1, h); }, 2.4, 1.2, { roughness: 0.9 }],
    concretoEsc: [(g, w, h) => { g.fillStyle = '#a3a39c'; g.fillRect(0, 0, w, h); pontos(500, (i) => i % 2 ? 'rgba(70,70,66,.22)' : 'rgba(230,230,225,.2)', 1.5)(g, w, h); g.fillStyle = 'rgba(60,60,58,.3)'; g.fillRect(0, h / 2, w, 1); }, 3, 1.5, { roughness: 0.92 }],
    grama: [(g, w, h) => { g.fillStyle = '#4d7c34'; g.fillRect(0, 0, w, h); pontos(700, (i) => ['rgba(30,70,20,.35)', 'rgba(140,180,80,.3)', 'rgba(90,70,40,.15)'][i % 3], 1.6)(g, w, h); }, 6, 6, { roughness: 1 }],
    rocha: [(g, w, h) => { g.fillStyle = '#9a8f7e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(' + (60 + rnd(i, 3) * 80) + ',' + (55 + rnd(i, 4) * 70) + ',' + (45 + rnd(i, 5) * 60) + ',.35)'; g.fillRect(rnd(i, 1) * w, rnd(i, 2) * h, 6 + rnd(i, 6) * 30, 2 + rnd(i, 7) * 8); } }, 20, 20, { roughness: 1 }],
    asfalto: [(g, w, h) => { g.fillStyle = '#3a3d40'; g.fillRect(0, 0, w, h); pontos(400, 'rgba(255,255,255,.06)', 1)(g, w, h); }, 4, 4, { roughness: 0.9 }],
    pisoMarmore: [(g, w, h) => { g.fillStyle = '#e9e4da'; g.fillRect(0, 0, w, h); g.fillStyle = '#7f1d1d'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.3, 0, TAU); g.fill(); g.fillStyle = '#374151'; g.fillRect(0, 0, w * 0.12, h * 0.12); g.fillRect(w * 0.88, 0, w * 0.12, h * 0.12); g.fillRect(0, h * 0.88, w * 0.12, h * 0.12); g.fillRect(w * 0.88, h * 0.88, w * 0.12, h * 0.12); g.strokeStyle = '#9ca3af'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); }, 3.2, 3.2, { roughness: 0.3 }],
    jali: [(g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f2eee6'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) estrela(g, (x + 0.5) * w / 4, (y + 0.5) * h / 4, w * 0.1, 6, '#000', 0.55); g.globalCompositeOperation = 'source-over'; }, 0.8, 0.8, { alphaTest: 0.5, side: 2, roughness: 0.4 }],
    afresco: [(g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d7c49e'); gr.addColorStop(0.5, '#a9b8c9'); gr.addColorStop(1, '#c9a87e'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = rnd(i, 1) * w, y = rnd(i, 2) * h; g.fillStyle = ['#8b3a2a', '#e8d7b9', '#3f5f7f', '#c9a24a'][i % 4]; g.beginPath(); g.ellipse(x, y, 3, 7, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(x, y - 9, 2.6, 0, TAU); g.fill(); } }, 8, 8, { roughness: 0.8 }],
  };
  /** material de textura em metros (cache em engine._odMats via ObjDet.texMetro) */
  function M(c, k) { const d = TEX[k]; if (!d) return c.K.plastico(0x999999); const ex = Object.assign({}, d[3] || {}); if (ex.side === 2) ex.side = c.T.DoubleSide; const m = OD.texMetro(c, 'ob366' + k, d[0], d[1], d[2], ex, 128); if (ex.alphaTest && m.userData) m.userData.manterTextura = true; return m; }   /* treliça/jali recortados: a forma ESTÁ na textura, então ela fica mesmo com "Texturas dos objetos: desligadas" */
  /** mármore/travertino com relevo (POM no nível 0) do Monumentos316, se carregado */
  function pedra(c, tipo, nivel) { try { if (window.Monumentos316 && Monumentos316.matPedra) return Monumentos316.matPedra(c, tipo, nivel); } catch (e) { /* ignora */ } return c.K.plastico(tipo === 'marmore' ? 0xefebe2 : 0xd6c6a8, 0.6); }
  const agua = (c) => { const C = c.engine && c.engine._odMats, k = 'ob366agua'; if (C && C.has(k)) return C.get(k); const m = new c.T.MeshStandardMaterial({ color: 0x2b6f8f, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.8, depthWrite: false }); m.userData.compartilhado = true; if (C) C.set(k, m); return m; };
  /** asfalto com faixas: a pista corre em X, de largura `larg` (m) e `n` faixas; UV em metros (v = z / larg) */
  function asfaltoFaixas(c, larg, n) {
    return OD.texMetro(c, 'ob366asf' + larg + '_' + n, (g, w, h) => { g.fillStyle = '#383b3e'; g.fillRect(0, 0, w, h); pontos(300, 'rgba(255,255,255,.05)', 0.8)(g, w, h); for (let k = 0; k <= n; k++) { const v = ((-0.5 + k / n) % 1 + 1) % 1, y = v * h; g.fillStyle = k === 0 || k === n ? '#e5e7eb' : k === n / 2 ? '#facc15' : '#e5e7eb'; if (k === 0 || k === n || k === n / 2) g.fillRect(0, y - 0.8, w, 1.6); else for (let x = 0; x < w; x += w / 4) g.fillRect(x, y - 0.6, w / 8, 1.2); } }, 12, larg, { roughness: 0.9 }, 128);
  }

  /* ═════════════ geometrias ═════════════ */
  const V3 = (T, a) => new T.Vector3(a[0], a[1], a[2]);
  /** barra de seção quadrada (ou s × t) entre dois pontos */
  function barra(Q, mat, a, b, s, t) {
    const T = Q.T, A = V3(T, a), B = V3(T, b), d = B.clone().sub(A), L = d.length(); if (L < 1e-4) return;
    const geo = new T.BoxGeometry(s, L, t || s); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), e = new T.Euler().setFromQuaternion(q);
    Q.add(geo, mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { rx: e.x, ry: e.y, rz: e.z });
  }
  /** cilindro (cabo, estai, coluna) entre dois pontos */
  function cabo(Q, mat, a, b, r, seg) {
    const T = Q.T, A = V3(T, a), B = V3(T, b), d = B.clone().sub(A), L = d.length(); if (L < 1e-4) return;
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), e = new T.Euler().setFromQuaternion(q);
    Q.add(new T.CylinderGeometry(r, r, L, seg || 6, 1, true), mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { rx: e.x, ry: e.y, rz: e.z });
  }
  /** face plana com furos: origem O, eixos unitários U (u) e V (v); pts/furos em (u, v). Normal = U × V. dupla: as duas faces */
  function face(Q, mat, O, U, Vv, pts, furos, dupla) {
    const T = Q.T, sh = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1])));
    (furos || []).forEach((f) => sh.holes.push(new T.Path(f.map((p) => new T.Vector2(p[0], p[1])))));
    const g = new T.ShapeGeometry(sh, 8), u = V3(T, U).normalize(), v = V3(T, Vv).normalize(), n = u.clone().cross(v).normalize();
    const Mx = new T.Matrix4().makeBasis(u, v, n).setPosition(V3(T, O)); g.applyMatrix4(Mx);
    Q.add(g, mat, 0, 0, 0);
    if (dupla) { const g2 = g.clone(); const ix = g2.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } const nr = g2.attributes.normal; for (let i = 0; i < nr.count; i++) nr.setXYZ(i, -nr.getX(i), -nr.getY(i), -nr.getZ(i)); Q.add(g2, mat, 0, 0, 0); }
  }
  /** prisma de planta qualquer: pts [[x, z]…] (anti-horário visto de cima), de y0 a y1; furos opcionais */
  function prisma(Q, mat, pts, y0, y1, furos) {
    const T = Q.T, sh = new T.Shape(pts.map((p) => new T.Vector2(p[0], -p[1])));
    (furos || []).forEach((f) => sh.holes.push(new T.Path(f.map((p) => new T.Vector2(p[0], -p[1])))));
    const g = new T.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 12 }); g.rotateX(-Math.PI / 2); Q.add(g, mat, 0, y0, 0); return g;
  }
  const poligono = (n, r, a0) => Array.from({ length: n }, (_, i) => { const a = (a0 || 0) + i / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
  /** contorno de um arco (vão): largura w, altura até o pé hp, tipo 'redondo' | 'ogival' | 'persa' (quatro centros) | 'reto'; origem no meio da base */
  function arcoPts(w, hp, tipo, n) {
    n = n || 10; const r = w / 2, P = [[-r, 0], [r, 0], [r, hp]];
    if (tipo === 'circulo') { const C = []; for (let i = 0; i < n * 3; i++) { const a = i / (n * 3) * Math.PI * 2; C.push([Math.cos(a) * r, hp + Math.sin(a) * r]); } return C; }   /* [378ª] óculo/rosácea: círculo inteiro com o centro em hp */
    if (tipo === 'reto') P.push([-r, hp]);
    else if (tipo === 'ogival' || tipo === 'persa') {
      const R = tipo === 'persa' ? w * 0.72 : w * 0.9, k = tipo === 'persa' ? 0.9 : 1, cx = r - R, ta = Math.acos(Math.max(-1, Math.min(1, -cx / R))), dir = [];
      for (let i = 1; i <= n; i++) { const th = ta * i / n; dir.push([cx + R * Math.cos(th), hp + R * Math.sin(th) * k]); }
      dir[dir.length - 1][0] = 0; dir.forEach((q) => P.push(q)); for (let i = dir.length - 2; i >= 0; i--) P.push([-dir[i][0], dir[i][1]]); P.push([-r, hp]);
    }
    else { for (let i = 1; i < n; i++) { const a = i / n * Math.PI; P.push([Math.cos(a) * r, hp + Math.sin(a) * r]); } P.push([-r, hp]); }
    return P;
  }
  /** parede reta com vãos em arco: comprimento L (eixo u), altura H, espessura e; centro da base em (x, y, z), girada ry; vaos: [[u, v0, w, hp, tipo]] */
  function paredeVaos(Q, mat, x, y, z, ry, L, H, e, vaos) {
    const T = Q.T, sh = new T.Shape([new T.Vector2(-L / 2, 0), new T.Vector2(L / 2, 0), new T.Vector2(L / 2, H), new T.Vector2(-L / 2, H)]);
    (vaos || []).forEach(([u, v0, w, hp, tipo]) => sh.holes.push(new T.Path(arcoPts(w, hp, tipo).map((p) => new T.Vector2(u + p[0], v0 + p[1])))));
    const g = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -e / 2); Q.add(g, mat, x, y, z, { ry: ry || 0 });
  }
  /** perfil de cúpula para torno: tipo 'hemi' | 'cebola' | 'persa' | 'raso' | 'ogival'; r = raio da base, h = altura; n pontos */
  const CEBOLA = [[0, 1], [0.12, 1.12], [0.25, 1.19], [0.38, 1.17], [0.5, 1.05], [0.62, 0.84], [0.74, 0.58], [0.85, 0.32], [0.93, 0.13], [1, 0]];
  function perfilCupula(tipo, r, h, n) {
    n = n || 16; const P = [];
    if (tipo === 'persa' || tipo === 'ogival') { const R = r * (tipo === 'persa' ? 1.45 : 1.25), cx = r - R, ta = Math.acos(-cx / R), ym = R * Math.sin(ta); for (let i = 0; i <= n; i++) { const th = ta * i / n; P.push([Math.max(0, cx + R * Math.cos(th)), R * Math.sin(th) / ym * h]); } }
    else if (tipo === 'cebola') { for (let i = 0; i <= n; i++) { const t = i / n; let k = 0; for (let j = 1; j < CEBOLA.length; j++) if (t <= CEBOLA[j][0]) { const [t0, k0] = CEBOLA[j - 1], [t1, k1] = CEBOLA[j]; k = k0 + (k1 - k0) * (t - t0) / (t1 - t0); break; } P.push([r * k, h * t]); } }
    else if (tipo === 'raso') { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; P.push([r * Math.sin(Math.PI / 2 - a), h * Math.sin(a)]); } }
    else { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; P.push([r * Math.cos(a), h * Math.sin(a)]); } }
    P[P.length - 1][0] = 0; return P;
  }
  /** cúpula pelo torno; dentro: superfície interna (normais para o eixo) */
  function cupula(Q, mat, x, y, z, r, h, tipo, seg, dentro, rTopo) {
    let P = perfilCupula(tipo || 'hemi', r, h, seg > 24 ? 20 : 12);
    if (rTopo) { P = P.filter((p) => p[0] >= rTopo); P.push([rTopo, P[P.length - 1][1]]); }
    if (dentro) P = P.slice().reverse();
    Q.torno(P, x, y, z, mat, { seg: seg || 24 });
  }
  /** tambor/anel cilíndrico com face de fora e de dentro (oco) */
  function anel(Q, mat, x, y, z, rFora, rDentro, h, seg) { Q.torno([[rDentro, h], [rDentro, 0], [rFora, 0], [rFora, h], [rDentro, h]], x, y, z, mat, { seg: seg || 32 }); }
  /** degraus retos: largura w (x local), n degraus de espelho e e piso p, subindo em +z local; origem no pé do 1º degrau */
  function escada(Q, mat, x, y, z, ry, w, n, e, p) { for (let i = 0; i < n; i++) Q.caixa(w, e * (i + 1), p, x + Math.sin(ry || 0) * (i + 0.5) * p, y + e * (i + 1) / 2, z + Math.cos(ry || 0) * (i + 0.5) * p, mat, { ry: ry || 0, semArred: true }); }
  /** rampa (prancha inclinada) entre dois pontos do eixo, largura w, espessura t */
  /** rotação (rx, ry, rz em XYZ, como o coletor de peças usa) de uma peça deitada em +z local apontada para (dx, dy, dz): primeiro a inclinação, depois o rumo */
  function orient(T, dx, dy, dz) { const e = new T.Euler(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ'), m = new T.Matrix4().makeRotationFromEuler(e), e2 = new T.Euler().setFromRotationMatrix(m, 'XYZ'); return { rx: e2.x, ry: e2.y, rz: e2.z }; }
  function rampa(Q, mat, a, b, w, t) { const T = Q.T, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), tt = t || 0.3, o = orient(T, dx, dy, dz), up = upDe(T, o); Q.add(new T.BoxGeometry(w, tt, L), mat, (a[0] + b[0]) / 2 - up.x * tt / 2, (a[1] + b[1]) / 2 - up.y * tt / 2, (a[2] + b[2]) / 2 - up.z * tt / 2, Object.assign({ semArred: true }, o)); }
  const upDe = (T, o) => new T.Vector3(0, 1, 0).applyEuler(new T.Euler(o.rx, o.ry, o.rz, 'XYZ'));
  /** túnel/corredor de seção w × h ao longo do eixo do piso de a até b (paredes, piso e teto de espessura t); lados: { semPiso, semTeto, matPiso } */
  function tunel(Q, mat, a, b, w, h, t, lados) {
    lados = lados || {}; t = t || 0.8; const T = Q.T, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); if (L < 0.01) return;
    const o = orient(T, dx, dy, dz), E = new T.Euler(o.rx, o.ry, o.rz, 'XYZ'), up = new T.Vector3(0, 1, 0).applyEuler(E), rt = new T.Vector3(1, 0, 0).applyEuler(E), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const put = (gw, gh, ou, or, mm) => Q.add(new T.BoxGeometry(gw, gh, L), mm || mat, m[0] + up.x * ou + rt.x * or, m[1] + up.y * ou + rt.y * or, m[2] + up.z * ou + rt.z * or, Object.assign({ semArred: true }, o));
    if (!lados.semPiso) put(w + 2 * t, t, -t / 2, 0, lados.matPiso); if (!lados.semTeto) put(w + 2 * t, t, h + t / 2, 0);
    put(t, h, h / 2, -(w + t) / 2); put(t, h, h / 2, (w + t) / 2);
  }
  /** coluna: fuste (torno com êntase), base e capitel simples; nivel 0 com caneluras (n) */
  function coluna(Q, mat, x, y, z, r, h, opc) {
    opc = opc || {}; const T = Q.T, niv = opc.nivel || 0, seg = niv === 0 ? (opc.can ? opc.can * 2 : 16) : niv === 1 ? 10 : 6;
    const perfil = []; for (let i = 0; i <= 6; i++) { const t = i / 6; perfil.push([r * (1 - 0.18 * t) * (1 + 0.025 * Math.sin(t * Math.PI)), t * h]); }
    const g = new T.LatheGeometry(perfil.map((p) => new T.Vector2(p[0], p[1])), seg);
    if (niv === 0 && opc.can) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const px = p.getX(i), pz = p.getZ(i), a = Math.atan2(pz, px), k = 1 - 0.06 * (0.5 + 0.5 * Math.cos(a * opc.can)); p.setX(i, px * k); p.setZ(i, pz * k); } g.computeVertexNormals(); }
    Q.add(g, mat, x, y, z);
    if (opc.capitel !== false) { const mc = opc.matCap || mat; Q.cil(r * (opc.capitel === 'dorico' ? 1.15 : 1.1), r * 0.84, r * 0.45, x, y + h + r * 0.22, z, mc, { seg: Math.min(seg, 16) }); Q.caixa(r * 2.4, r * 0.32, r * 2.4, x, y + h + r * 0.6, z, mc, { semArred: true }); }
    if (opc.base) Q.cil(r * 1.25, r * 1.3, r * 0.4, x, y + r * 0.2, z, opc.matBase || mat, { seg: Math.min(seg, 16) });
  }
  /** minarete: fuste cônico, varandas (alturas relativas), topo 'lapis' (cone de chumbo), 'chhatri' (cupulazinha em colunas) ou 'persa' (lanterna e cúpula) */
  function minarete(Q, m, x, y, z, h, r, varandas, topo, nivel) {
    const seg = nivel === 0 ? 16 : nivel === 1 ? 10 : 6, hf = topo === 'lapis' ? h * 0.8 : h * 0.86;
    Q.cil(r * 0.86, r, hf, x, y + hf / 2, z, m.fuste, { seg });
    if (nivel <= 1) (varandas || []).forEach((f) => { const yy = y + hf * f; Q.cil(r * 1.45, r * 1.05, 0.7, x, yy, z, m.varanda || m.fuste, { seg }); if (nivel === 0) { Q.torno([[r * 1.45, 0], [r * 1.45, 1.0]], x, yy + 0.35, z, m.grade || m.fuste, { seg }); } });
    if (topo === 'lapis') { Q.cil(r * 0.75, r * 0.86, h * 0.04, x, y + hf + h * 0.02, z, m.fuste, { seg }); Q.cil(0.02, r * 0.95, h * 0.16, x, y + hf + h * 0.04 + h * 0.08, z, m.topo || m.fuste, { seg }); if (nivel === 0) Q.cil(0.08, 0.08, 2.2, x, y + h + 1.1, z, m.ouro || m.fuste, { seg: 6 }); }
    else if (topo === 'chhatri') chhatri(Q, m, x, y + hf, z, r * 1.25, h - hf, nivel);
    else { Q.cil(r * 0.9, r * 0.86, h * 0.07, x, y + hf + h * 0.035, z, m.fuste, { seg }); cupula(Q, m.topo || m.fuste, x, y + hf + h * 0.07, z, r * 0.95, h * 0.07, 'persa', seg); }
  }
  /** chhatri (pavilhão mogol): plataforma, colunas, cúpula, remate */
  function chhatri(Q, m, x, y, z, r, h, nivel) {
    const hc = h * 0.45, nc = nivel === 0 ? 8 : 4;
    Q.cil(r * 1.1, r * 1.1, h * 0.06, x, y + h * 0.03, z, m.fuste, { seg: nivel === 0 ? 16 : 8 });
    if (nivel <= 1) for (let i = 0; i < nc; i++) { const a = i / nc * TAU; Q.cil(r * 0.07, r * 0.07, hc, x + Math.cos(a) * r * 0.85, y + h * 0.06 + hc / 2, z + Math.sin(a) * r * 0.85, m.fuste, { seg: 6 }); }
    else Q.cil(r * 0.85, r * 0.85, hc, x, y + h * 0.06 + hc / 2, z, m.fuste, { seg: 6 });
    Q.cil(r * 1.12, r * 1.0, h * 0.06, x, y + h * 0.06 + hc + h * 0.03, z, m.fuste, { seg: nivel === 0 ? 16 : 8 });
    cupula(Q, m.cupula || m.fuste, x, y + h * 0.12 + hc, z, r * 0.95, h * 0.34, 'cebola', nivel === 0 ? 16 : 8);
    if (nivel === 0) Q.cil(0.03 * r + 0.03, 0.06 * r + 0.04, h * 0.12, x, y + h * 0.94, z, m.ouro || m.fuste, { seg: 6 });
  }
  /** pishtaq / iwan: portal retangular com vão em arco persa e o nicho atrás (abóbada); w × h, profundidade p; centro da base (x,y,z), ry; frente para +z local */
  function iwan(Q, m, x, y, z, ry, w, h, p, wa, ha, nivel) {
    const e = Math.max(0.8, p * 0.2), T = Q.T;
    paredeVaos(Q, m.moldura, x, y, z, ry, w, h, e, [[0, 0, wa, ha * 0.62, nivel === 0 ? 'persa' : 'ogival']]);
    const cs = Math.cos(ry), sn = Math.sin(ry), L = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
    const [bx, bz] = L(0, -p); Q.caixa(wa, ha, 0.6, bx, y + ha / 2, bz, m.fundo || m.nicho, { ry, semArred: true });
    [-1, 1].forEach((s) => { const [sx, sz] = L(s * (wa / 2 + 0.3), -p / 2); Q.caixa(0.6, ha * 0.62, p, sx, y + ha * 0.31, sz, m.nicho, { ry, semArred: true }); });
    /* abóbada do nicho: meio-cilindro (nível 0: com muqarnas — fileiras de alvéolos) */
    const g = new T.CylinderGeometry(wa / 2, wa / 2, p, nivel === 0 ? 16 : 8, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(0); g.scale(1, (ha * 0.38) / (wa / 2), 1);
    const gi = g.clone(); const ix = gi.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } gi.computeVertexNormals();
    const [vx, vz] = L(0, -p / 2); Q.add(gi, m.nicho, vx, y + ha * 0.62, vz, { ry: ry + Math.PI / 2 });
    if (nivel === 0 && m.muqarnas) {
      /* [378ª] "partes voando": os alvéolos (muqarnas) pairavam soltos no nicho. Agora há a semicúpula do fundo e cada fileira está nela */
      const gs = new T.SphereGeometry(1, 14, 6, 0, Math.PI, 0, Math.PI / 2); gs.scale(wa / 2, ha * 0.38, -p * 0.65); gs.computeVertexNormals(); { const [qx, qz] = L(0, -p * 0.35); Q.add(gs, m.muqarnas, qx, y + ha * 0.62, qz, { ry }); }
      for (let fila = 0; fila < 3; fila++) { const nf = 5 + fila * 2, k = 0.9 - fila * 0.22; for (let i = 0; i < nf; i++) { const a = Math.PI * (i + 0.5) / nf, [cx, cz] = L(Math.cos(a) * wa / 2 * k, -p * (0.35 + 0.65 * Math.sqrt(1 - k * k)) + 0.1); Q.caixa(wa / nf * 0.8 * k, 0.6, 0.6, cx, y + ha * 0.62 + Math.sin(a) * ha * 0.38 * k, cz, m.muqarnas, { ry: ry - (a - Math.PI / 2) * 0.6, semArred: true }); } } }
  }

  /* ═════════════ registro de uma obra (3 níveis de detalhe) ═════════════ */
  const REG = {};
  /** def: { rotulo, icone, estudo (chave no estudo das construções), docs: { r, u }, modelos: { k: { rotulo, w, d, h, raio, gerar(Q, c, nivel), visitas: [[rótulo, [x,y,z] (câmera), [x,y,z] (olhar)]] } } } */
  function obra(tipo, def) {
    REG[tipo] = def; const modelos = {};
    Object.keys(def.modelos).forEach((k) => {
      const md = def.modelos[k];
      modelos[k] = { rotulo: md.rotulo, info: md.info, w: md.w, d: md.d, h: md.h, semProto353: true,
        build: (P, c) => {
          const est = c.engine && c.engine._estudio3d, n = est || c.wf ? 1 : 3;
          for (let nv = 0; nv < n; nv++) { const gr = P.sub(0, 0, 0, { parte: 'lod' + nv }, (Q) => { try { md.gerar(Q, c, est ? 1 : nv); } catch (e) { console.warn('[366ª obra]', tipo, k, nv, e); } }); if (gr && nv) gr.visible = false; }
        },
        depois: (g, c) => {
          /* os 3 níveis ficam fora do "assar" (a fusão juntaria os níveis escondidos ao desenho) e só o nível 0 entra na colisão */
          g.traverse((x) => { if (x.isMesh) x.userData.semAssar = true; const p = x.userData && x.userData.parte; if (p === 'lod1' || p === 'lod2') x.traverse((y) => { if (y.isMesh) y.userData.semColisao = true; }); });
          try { if (md.depois) md.depois(g, c); } catch (e) { console.warn('[366ª obra depois]', tipo, e); }
          try { if (window.Monumentos316 && !c.wf) Monumentos316.prepararLOD(g, c, md.raio || Math.max(md.w, md.d) / 2); } catch (e) { /* ignora */ }
        } };
    });
    CC.reg(tipo, { rotulo: def.rotulo, icone: def.icone || '🏛️', cat: 'construcoes', semEmpilhar: true, naoApoio: true, modelos,
      painelExtra: () => '<div class="map-panel-section"><div class="map-panel-section-title">' + (def.icone || '🏛️') + ' Visitar</div><div class="ob366-vis" style="display:flex;flex-wrap:wrap;gap:4px"></div><div style="font-size:11px;opacity:.75;margin-top:4px">Três níveis de detalhe por distância (LOD com transição suave): de perto, as câmaras internas e os detalhes; de longe, só as massas.</div></div>',
      wireExtra: (p, o) => {
        const box = p.querySelector('.ob366-vis'); if (!box) return; const mk = (OD.modeloDe ? OD.modeloDe(o) : o.modelo) || Object.keys(def.modelos)[0], md = def.modelos[mk] || def.modelos[Object.keys(def.modelos)[0]];
        (md.visitas || []).forEach(([rot, cam, alvo]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm'; b.textContent = '🎥 ' + rot; b.onclick = () => visitar(o, md, cam, alvo); box.appendChild(b); });
        const e = document.createElement('button'); e.type = 'button'; e.className = 'btn secondary sm'; e.textContent = '🔬 Estudo'; e.onclick = () => { try { window.EstudoConstrucoes366.abrir({ obra: def.estudo }); } catch (er) { /* ignora */ } }; box.appendChild(e);
      } });
    try { if (window.EstudoLab357 && EstudoLab357.registrar) EstudoLab357.registrar(tipo, 'Construções: história, problemas e soluções', () => window.EstudoConstrucoes366 && EstudoConstrucoes366.abrir({ obra: def.estudo })); } catch (e) { /* ignora */ }
    (function docs(n) { if (window.ObjDocs && ObjDocs.registrar) { try { ObjDocs.registrar(tipo, def.docs); } catch (e) { /* ignora */ } } else if (n < 40) setTimeout(() => docs(n + 1), 500); })(0);
  }
  /** voo de câmera até um ponto da obra (coordenadas locais em metros do modelo; escala pelas medidas do objeto) */
  function visitar(o, md, cam, alvo) {
    const V = window.View3D; if (!V || !V._engine) { try { Utils.toast('Abra o Ver em 3D para visitar.'); } catch (e) { /* ignora */ } return; }
    const sx = (+o.largura || md.w) / md.w, sz = (+o.profundidade || md.d) / md.d, sy = (+o.altura || md.h) / md.h, H = (V._map && V._map.alturaPiso) || 2.8, a = o.angulo || 0, base = (o.piso || 0) * H + (o.elevacao || 0);
    const W = (p) => { const lx = p[0] * sx, lz = p[2] * sz; return { x: o.x + lx * Math.cos(a) - lz * Math.sin(a), y: base + p[1] * sy, z: o.y + lx * Math.sin(a) + lz * Math.cos(a) }; };
    const c1 = W(cam), al = W(alvo);
    if (window.Monumentos316 && Monumentos316.voar) Monumentos316.voar(V, [{ x: c1.x, y: c1.y, z: c1.z, alvo: [al.x, al.y, al.z] }], 4500);
    else { const dx = al.x - c1.x, dy = al.y - c1.y, dz = al.z - c1.z; Object.assign(V._camera, { x: c1.x, y: c1.y, z: c1.z, yaw: Math.atan2(-dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) }); }
  }

  /** inverte uma geometria (as faces passam a apontar para o outro lado: superfície vista por dentro) */
  function inverter(geo) { const g = geo.index ? geo : geo; if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } } else { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { for (let k = 0; k < 3; k++) { const t = p.getComponent ? null : null; void t; } const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i); p.setXYZ(i, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ax, ay, az); } } const n = g.attributes.normal; if (n) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g; }
  /** malha a partir de uma grade de pontos (linhas × colunas de [x,y,z]); fechar: liga a última coluna à primeira; normal desejada: função (p) → [nx,ny,nz] para conferir o sentido */
  function grade(T, L, fechar, normalQuer) {
    const nl = L.length, nc = L[0].length, pos = [], idx = []; L.forEach((lin) => lin.forEach((p) => pos.push(p[0], p[1], p[2])));
    for (let i = 0; i < nl - 1; i++) for (let j = 0; j < (fechar ? nc : nc - 1); j++) { const j1 = (j + 1) % nc, a = i * nc + j, b = i * nc + j1, c = (i + 1) * nc + j, d = (i + 1) * nc + j1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (normalQuer) { const n = g.attributes.normal, k = Math.floor(n.count / 2), q = normalQuer([pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]]); if (n.getX(k) * q[0] + n.getY(k) * q[1] + n.getZ(k) * q[2] < 0) inverter(g); }
    return g;
  }
  window.Obras366 = { inverter, grade, orient, tunel, TEX, M, pedra, agua, asfaltoFaixas, barra, cabo, face, prisma, poligono, arcoPts, paredeVaos, perfilCupula, cupula, anel, escada, rampa, coluna, minarete, chhatri, iwan, obra, visitar, REG, rnd };
})();
