/* js/objetos/ferramentas-corte-377.js — [377ª, lote 3] FERRAMENTAS DE CORTE E MEDIDA refeitas (window.FerramentasCorte377).
 *
 * Pedidos (verbatim): "Sobre o objeto 'Estilete 18 mm', remodele-o." · "Sobre o segundo objeto 'Estilete 18 mm', que na verdade é uma tesoura
 *   [...] sem deixar partes voando, sem z-fighting, faces invisíveis ou invertidas. Deve ser funcional, com o pivô bem posicionado." · "Sobre a
 *   'Régua de aço 30 cm' e o 'Esquadro 45° (20 cm)', coloque as marcações de centímetro e os números." · "Sobre o objeto 'Compasso', refaça o
 *   modelo. Deve ser funcional. Não deixe partes voando. Cuide o z-fighting, as faces invisíveis e as invertidas." · "Sobre o 'Cortador de
 *   isopor a fio quente', remodele-o. Deve ser possível aquecer o fio para cortar isopor (blocos, esferas e outras formas)."
 *
 * Causa dos defeitos: os modelos antigos (maquete-materiais-366.js) eram caixas soltas postas a olho: as argolas da tesoura ficavam a 3 cm do pino,
 * sem haste; o fio do cortador ficava ao lado do arco, sem tocar nele; o grafite do compasso ficava no meio do ar, entre as pernas; a régua tinha
 * riscos de 0,1 mm meio enterrados na chapa e nenhum número.
 *
 * O que há aqui:
 *  • Desenho das 6 ferramentas (o tipo 'tesoura' da papelaria usa o mesmo desenho da tesoura).
 *  • Compasso: abertura (raio) nas propriedades e no E; "riscar" gira o compasso em volta da ponta seca e deixa a circunferência na superfície.
 *  • Fio quente: E liga/desliga (o fio fica alaranjado). Quente, corta as peças de isopor por perto: escolhe-se a peça, a direção e a posição do
 *    corte, com o plano mostrado em 3D antes. As duas metades viram objetos separados, que podem ser cortados de novo.
 *  • Peças de isopor em outras formas (cilindro, cone, cubo, meia esfera, prisma) no catálogo, categoria Maquetes.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, MM = window.MaqueteMateriais366; if (!MM || !MM.B) { console.warn('[FerramentasCorte377] maquete-materiais-366 não carregado'); return; }
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), toast = (t, d) => { try { window.Utils && Utils.toast(t, { duration: d || 2600 }); } catch (e) { /* ignora */ } };
  const aco = (K, claro) => K.textura('aco377' + (claro ? 'c' : ''), (g, w, h) => { g.fillStyle = claro ? '#dfe3e7' : '#b9bfc5'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(70,80,90,.08)'; g.fillRect(0, (i * 37 % h), w, 1); } }, 64, 64, { metalness: 0.45, roughness: 0.32 });

  /** Chapa fina deitada (contorno no plano x–z, y de baixo = y): lados e fundo com um material, tampo com outro (textura medida em `uv(x, v)` → [0..1]).
      As faces não se sobrepõem: nada de plano de textura flutuando em cima da peça. */
  function chapa(P, T, shape, esp, y, mLado, mTopo, uv, curva) {
    const pts = shape.extractPoints(curva || 24), S = T.ShapeUtils; let ct = pts.shape.slice(); const fu = pts.holes.map((h) => h.slice());
    if (ct.length > 1 && ct[0].equals(ct[ct.length - 1])) ct.pop(); fu.forEach((h) => { if (h.length > 1 && h[0].equals(h[h.length - 1])) h.pop(); });
    if (S.isClockWise(ct)) ct = ct.reverse(); fu.forEach((h, i) => { if (!S.isClockWise(h)) fu[i] = h.reverse(); });
    const pos = [], add = (a, ya) => pos.push(a.x, ya, -a.y);
    [ct].concat(fu).forEach((c) => { for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; add(a, y); add(b, y); add(b, y + esp); add(a, y); add(b, y + esp); add(a, y + esp); } });
    const tri = S.triangulateShape(ct, fu), todos = ct.concat(...fu), topo = [], uvs = [];
    tri.forEach(([a, b, c]) => { [c, b, a].forEach((i) => add(todos[i], y)); [a, b, c].forEach((i) => { const p = todos[i]; topo.push(p.x, y + esp, -p.y); const q = uv ? uv(p.x, p.y) : [0, 0]; uvs.push(q[0], q[1]); }); });
    const geo = (arr, u) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u || new Float32Array(arr.length / 3 * 2), 2)); g.computeVertexNormals(); return g; };
    P.add(geo(pos), mLado, 0, 0, 0, {}); P.add(geo(topo, uvs), mTopo || mLado, 0, 0, 0, {});
  }
  const forma = (T, pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  /** contorno suave fechado por pontos (Catmull-Rom), para corpos ergonômicos */
  const suave = (T, pts, n) => { const c = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), true, 'centripetal'); return forma(T, c.getPoints(n || 60).slice(0, -1).map((p) => [p.x, p.y])); };

  /* ═════════════ estilete 18 mm ═════════════ */
  function estilete(P, c) {
    const { K, T } = c, am = K.plastico(0xf2b91e, 0.42), pr = K.borracha(0x1d1f21), ac = aco(K), acC = aco(K, true);
    /* corpo em duas cascas, com a guia de aço da lâmina no meio (a lâmina corre dentro dela) */
    const topo = [[-0.078, 0.0135], [-0.045, 0.0165], [-0.005, 0.0148], [0.03, 0.0168], [0.058, 0.0142], [0.0665, 0.0122]], contorno = (ini) => { const s = new T.Shape(); s.moveTo(-0.078, -ini); s.lineTo(-0.078, 0.0135); s.splineThru(topo.slice(1).map(([x, y]) => new T.Vector2(x, y))); s.lineTo(0.0665, -0.0122); s.splineThru(topo.slice(0, -1).reverse().map(([x, y]) => new T.Vector2(x, -y))); return s; };
    const casca = (y, h, fenda) => { const s = contorno(0); if (fenda) { const f = new T.Path(); f.moveTo(-0.052, -0.0032); f.lineTo(0.058, -0.0032); f.lineTo(0.058, 0.0032); f.lineTo(-0.052, 0.0032); f.closePath(); s.holes.push(f); } P.extrudar(s, h, 0, y, 0, am, { rx: -Math.PI / 2, bisel: 0.0012, curva: 5 }); };
    casca(0.0047, 0.007, false); casca(0.0147, 0.0052, true);
    const lat = (k) => { const s = new T.Shape(); s.moveTo(-0.078, 0.0102 * k); s.lineTo(-0.078, 0.0135 * k); s.splineThru(topo.slice(1).map(([x, y]) => new T.Vector2(x, y * k))); s.lineTo(0.0665, 0.0102 * k); s.closePath(); P.extrudar(s, 0.0034, 0, 0.0107, 0, am, { rx: -Math.PI / 2, curva: 5 }); };
    lat(1); lat(-1);
    /* guia de aço dobrada: fundo, dois lados e duas abas por cima (a lâmina aparece entre as abas) */
    P.caixa(0.155, 0.0006, 0.0204, 0.0035, 0.0097, 0, ac); [-1, 1].forEach((k) => { P.caixa(0.155, 0.0026, 0.0006, 0.0035, 0.0107, k * 0.0099, ac); P.caixa(0.155, 0.0005, 0.0042, 0.0035, 0.01195, k * 0.0081, ac); });
    /* tampa de trás: quebra a ponta gasta da lâmina na fenda */
    const tp = new T.Shape(); tp.moveTo(-0.0765, -0.0118); tp.lineTo(-0.0765, 0.0118); tp.quadraticCurveTo(-0.0845, 0.0112, -0.0855, 0.006); tp.lineTo(-0.0855, -0.006); tp.quadraticCurveTo(-0.0845, -0.0112, -0.0765, -0.0118); P.extrudar(tp, 0.0135, 0, 0.0100, 0, pr, { rx: -Math.PI / 2, bisel: 0.0008 });
    /* pega emborrachada dos dois lados, com nervuras */
    const curvaT = new T.SplineCurve(topo.map(([x, y]) => new T.Vector2(x, y))).getPoints(80), meiaL = (x) => { const q = curvaT.find((p) => p.x >= x); return q ? q.y : 0.0122; };
    [-1, 1].forEach((k) => { for (let i = 0; i < 9; i++) { const x = 0.012 + i * 0.0052; P.caixa(0.0028, 0.0145, 0.003, x, 0.0098, k * (meiaL(x) + 0.0009), pr, { r: 0.0009 }); } });
    /* lâmina de 18 mm com o botão (E: a lâmina avança 45 mm e trava) */
    P.sub(0, 0, 0, { movel: { chave: 'lamina', tipo: 'gaveta', curso: [0.045, 0, 0], suave: true, rotulos: ['avançar a lâmina', 'recolher a lâmina'] } }, (Q) => {
      const tex = K.textura('lamina18_377', (g, w, h) => { g.fillStyle = '#c3c9cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9edf0'; g.fillRect(0, h * 0.84, w, h * 0.16); g.strokeStyle = 'rgba(40,46,52,.8)'; g.lineWidth = 2; for (let i = 1; i < 20; i++) { const x = i * w / 20; g.beginPath(); g.moveTo(x, 0); g.lineTo(x - h * 0.5, h); g.stroke(); } }, 1024, 184, { metalness: 0.45, roughness: 0.25 });
      const b = forma(T, [[-0.026, -0.009], [0.0652, -0.009], [0.0756, 0.009], [-0.026, 0.009]].map(([x, z]) => [x, z])); chapa(Q, T, b, 0.0006, 0.0103, acC, tex, (x, z) => [(x + 0.026) / 0.1016, 0.5 + z / 0.018]);
      Q.caixa(0.017, 0.0072, 0.0052, -0.014, 0.0145, 0, pr); Q.caixa(0.023, 0.0042, 0.0125, -0.014, 0.0203, 0, pr, { r: 0.0012 }); for (let i = 0; i < 5; i++) Q.caixa(0.0014, 0.0012, 0.0115, -0.022 + i * 0.004, 0.0228, 0, pr);
    });
  }

  /* ═════════════ tesoura ═════════════ */
  /** s = { L: comprimento, cor, multiuso } — o pino fica na origem; cada metade tem a argola de um lado e a lâmina do outro (como na tesoura de verdade) */
  function tesoura(P, c, s) {
    s = s || {}; const { K, T } = c, e = (s.L || 0.175) / 0.175, ac = aco(K, true), pl = K.plastico(s.cor != null ? s.cor : 0xd62f2f, 0.4), RAD = 0.3;
    const lam = (k) => forma(T, [[0.087, 0.0004], [0.0855, -0.0022], [0.06, -0.0062], [0.03, -0.0085], [0.004, -0.0092], [-0.006, -0.0072], [-0.012, -0.0016], [-0.019, 0.0024], [-0.034, 0.0045], [-0.034, 0.0095], [-0.018, 0.0098], [-0.008, 0.0092], [0.003, 0.0072], [0.009, 0.0036], [0.013, 0.0004]].map(([x, y]) => [x * e, y * k * e]));
    const cabo = (k, gr) => {
      const cx = -0.0585 * e, cy = 0.0205 * k * e, ru = (gr ? 0.0285 : 0.0265) * e, rv = 0.0178 * e, iu = ru - 0.0062 * e, iv = rv - 0.0062 * e;
      const s1 = new T.Shape(), a0 = 0.42, a1 = TAU - 0.95; for (let i = 0; i <= 44; i++) { const a = a0 + (a1 - a0) * i / 44, x = cx + Math.cos(a) * ru, y = cy + Math.sin(a) * rv * k; if (i) s1.lineTo(x, y); else s1.moveTo(x, y); }
      s1.quadraticCurveTo(-0.03 * e, 0.0008 * k * e, -0.0165 * e, 0.0008 * k * e); s1.lineTo(-0.0145 * e, 0.0035 * k * e); s1.lineTo(-0.0145 * e, 0.0094 * k * e); s1.quadraticCurveTo(-0.024 * e, 0.0122 * k * e, cx + Math.cos(a0) * ru, cy + Math.sin(a0) * rv * k);
      const f = new T.Path(); f.absellipse(cx - 0.0006 * e, cy, iu, iv, 0, TAU, false, 0); s1.holes.push(f); return s1;
    };
    const esp = 0.0016 * e, yM = 0.0062 * e;   /* yM = plano onde as duas lâminas se encostam */
    [1, -1].forEach((k) => P.sub(0, 0, 0, { movel: { chave: 'lamina', tipo: 'porta', eixo: 'y', angulo: -k * RAD, rotulos: ['abrir a tesoura', 'fechar a tesoura'] } }, (Q) => {
      chapa(Q, T, lam(k), esp, k > 0 ? yM - esp - 0.00005 : yM + 0.00005, ac);
      Q.extrudar(cabo(k, k < 0 && s.multiuso), 0.0078 * e, 0, yM, 0, pl, { rx: -Math.PI / 2, bisel: 0.0011 * e, curva: 28 });
    }));
    /* pino: parafuso com fenda em cima, cabeça lisa embaixo, atravessando as duas lâminas */
    P.cil(0.0042 * e, 0.0042 * e, 0.0014 * e, 0, yM + esp + 0.0007 * e, 0, ac, { seg: 20 }); P.cil(0.0036 * e, 0.0036 * e, 0.0012 * e, 0, yM - esp - 0.0006 * e, 0, ac, { seg: 20 }); P.cil(0.002 * e, 0.002 * e, esp * 2.4, 0, yM, 0, ac, { seg: 12 });
    P.caixa(0.0066 * e, 0.0002 * e, 0.0009 * e, 0, yM + esp + 0.00145 * e, 0, K.plastico(0x2a2d30, 0.6));
  }

  /* ═════════════ régua e esquadro ═════════════ */
  /** desenha uma escala no canvas: x0 = pixel do zero, px = pixels por milímetro, mm = comprimento, y = borda, s = sentido (+1 desce, −1 sobe) */
  function escala(g, x0, px, mm, y, s, tam, cor, semNum) {
    g.fillStyle = cor; for (let i = 0; i <= mm; i++) { const cm = i % 10 === 0, m = i % 5 === 0, a = tam * (cm ? 1 : m ? 0.75 : 0.5), lw = Math.max(1.6, px * (cm ? 0.3 : 0.2)); g.fillRect(x0 + i * px - lw / 2, s > 0 ? y : y - a, lw, a); }
    if (semNum) return; g.textAlign = 'center'; g.textBaseline = s > 0 ? 'top' : 'bottom'; g.font = 'bold ' + Math.round(tam * 0.95) + 'px Arial'; for (let i = 0; i <= mm; i += 10) g.fillText(String(i / 10), cl(x0 + i * px, tam * 0.5, g.canvas.width - tam * 0.6), y + s * tam * 1.12);
  }
  function regua(P, c) {
    const { K, T } = c, L = 0.32, D = 0.03, e = 0.001, r = 0.0025;
    const tex = K.textura('regua30_377', (g, w, h) => {
      g.fillStyle = '#cfd4d9'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(60,70,80,.05)'; g.fillRect(0, i * 53 % h, w, 1); }
      const px = w / 320, x0 = 7 * px; escala(g, x0, px, 300, 0, 1, h * 0.24, '#15181b'); escala(g, x0, px, 300, h, -1, h * 0.17, '#15181b', true);
      g.fillStyle = '#15181b'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = Math.round(h * 0.13) + 'px Arial'; g.fillText('cm', x0 + px * 2, h * 0.66); g.fillText('AÇO INOX · 30 cm', x0 + 120 * px, h * 0.66);
    }, 4096, 384, { metalness: 0.35, roughness: 0.36 });
    const q = forma(T, [[-L / 2, -D / 2], [L / 2 - 0.004, -D / 2], [L / 2, -D / 2 + 0.004], [L / 2, D / 2 - 0.004], [L / 2 - 0.004, D / 2], [-L / 2, D / 2]]); const f = new T.Path(); f.absarc(L / 2 - 0.0068, 0, r, 0, TAU, false); q.holes.push(f);
    chapa(P, T, q, e, 0, aco(K), tex, (x, y) => [x / L + 0.5, y / D + 0.5]);
  }
  function esquadro(P, c) {
    const { T, K } = c, L = 0.2, s = 0.017, e = 0.003, pl = new T.MeshStandardMaterial({ color: 0x8fc3f0, transparent: true, opacity: 0.5, roughness: 0.12, side: T.FrontSide, depthWrite: false });
    const o = -L / 2, tex = K.textura('esquadro20_377', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(143,195,240,.5)'; g.fillRect(0, 0, w, h); escala(g, 0, w / 200, 190, h, -1, h * 0.36, 'rgba(12,24,48,1)'); }, 2048, 174, { transparent: true, roughness: 0.15 });
    /* o tampo é dividido em três partes que se encostam (as duas faixas com a escala e o resto): nada fica sobreposto */
    const lados = [[0, 0], [L, 0], [0, L]], fi = 0.045, lf = 0.066;
    const geo = (tri, mat, uv) => { const p = [], u = []; tri.forEach(([x, y]) => { p.push(o + x, e, -(o + y)); const q = uv ? uv(x, y) : [0, 0]; u.push(q[0], q[1]); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); P.add(g, mat, 0, 0, 0, {}); };
    geo([[0, 0], [L, 0], [L - s, s], [0, 0], [L - s, s], [s, s]], tex, (x, y) => [x / L, y / s]);
    geo([[0, 0], [s, s], [s, L - s], [0, 0], [s, L - s], [0, L]], tex, (x, y) => [y / L, x / s]);
    const furo = [[fi, fi], [fi, fi + lf], [fi + lf, fi]], tri2 = (a, b, d) => [a, b, d];
    const ex = [[s, s], [L - s, s], [s, L - s]];   /* triângulo de dentro das faixas, com o vão */
    const F = [furo[0], furo[2], furo[1]], q = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; q.push(...tri2(ex[i], ex[j], F[j]), ...tri2(ex[i], F[j], F[i])); } geo(q, pl);
    /* lados e fundo */
    const p = [], ad = (a, y) => p.push(o + a[0], y, -(o + a[1])), par = (a, b) => { ad(a, 0); ad(b, 0); ad(b, e); ad(a, 0); ad(b, e); ad(a, e); };
    for (let i = 0; i < 3; i++) { par(lados[i], lados[(i + 1) % 3]); par(F[(i + 1) % 3], F[i]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals(); P.add(g, new T.MeshStandardMaterial({ color: 0x5fa8e6, transparent: true, opacity: 0.75, roughness: 0.12 }), 0, 0, 0, {});
  }

  /* ═════════════ compasso ═════════════ */
  const RMIN = 0.01, RMAX = 0.1, LP = 0.128;   /* raio de 1 a 10 cm; perna de 128 mm do pino à ponta */
  const raioC = (o) => cl(+(o && o.compasso377 && o.compasso377.r) || 0.04, RMIN, RMAX);
  function compasso(P, c) {
    const { K } = c, ac = aco(K), acC = aco(K, true), pr = K.plastico(0x1f2937, 0.4), r = raioC(c.obj), a = Math.asin(r / 2 / LP), yP = Math.cos(a) * LP;
    /* pino, garfo e cabo recartilhado */
    P.cilDeitado(0.0055, 0.0112, 'z', 0, yP, 0, acC, { seg: 20 }); P.cilDeitado(0.0028, 0.0136, 'z', 0, yP, 0, ac, { seg: 6 });
    P.torno([[0, 0.0035], [0.0042, 0.0035], [0.0042, 0.009], [0.0026, 0.0105], [0.0026, 0.012], [0.0036, 0.013], [0.0036, 0.0255], [0.0028, 0.027], [0, 0.027]], 0, yP, 0, ac, { seg: 20 });
    for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; P.caixa(0.0005, 0.0115, 0.0006, Math.cos(q) * 0.0036, yP + 0.0192, Math.sin(q) * 0.0036, acC, { ry: -q }); }
    /* pernas: a perna fica entre o pino e a ponta; as duas têm o mesmo ângulo e as pontas tocam a superfície (y = 0) */
    [-1, 1].forEach((k) => P.sub(0, yP, 0, { rz: k * a }, (Q) => {
      const dz = k * 0.0021;   /* os olhais das duas pernas ficam lado a lado no pino */
      Q.cilDeitado(0.0068, 0.004, 'z', 0, 0, dz, ac, { seg: 20 });
      Q.caixa(0.0056, 0.066, 0.004, 0, -0.036, dz, ac, { r: 0.0012 }); Q.caixa(0.0068, 0.022, 0.0086, 0, -0.076, 0, ac, { r: 0.0016 });
      Q.cil(0.0024, 0.0024, 0.018, 0, -0.094, 0, acC, { seg: 14 });
      Q.cilDeitado(0.0034, 0.0052, 'x', k * 0.0055, -0.08, 0, pr, { seg: 14 });   /* parafuso que aperta a ponta */
      if (k < 0) { Q.cil(0.0017, 0.0017, 0.0085, 0, -0.1065, 0, ac, { seg: 12 }); Q.torno([[0, 0], [0.0009, 0.007], [0.0009, 0.019], [0, 0.019]], 0, -LP, 0, acC, { seg: 10 }); }   /* ponta seca */
      else { Q.cil(0.0021, 0.0017, 0.014, 0, -0.109, 0, pr, { seg: 12 }); Q.torno([[0, 0], [0.001, 0.0045], [0.001, 0.014], [0, 0.014]], 0, -LP, 0, K.plastico(0x23262a, 0.7), { seg: 10 }); }   /* grafite */
    }));
    /* fuso com a roda: atravessa as porcas das duas pernas (mantém a abertura firme) */
    const yF = yP - Math.cos(a) * 0.05, xF = Math.sin(a) * 0.05, meio = Math.max(xF + 0.012, 0.03);
    P.cilDeitado(0.0011, meio * 2, 'x', 0, yF, 0, ac, { seg: 10 }); [-1, 1].forEach((k) => { P.cilDeitado(0.0036, 0.0075, 'z', k * xF, yF, 0, acC, { seg: 16 }); P.esfera(0.0019, k * meio, yF, 0, ac, { seg: 10, segV: 8 }); });
    if (xF > 0.0065) { P.cilDeitado(0.0062, 0.0032, 'x', 0, yF, 0, pr, { seg: 22 }); for (let i = 0; i < 18; i++) { const q = i / 18 * TAU; P.caixa(0.0033, 0.0009, 0.0009, 0, yF + Math.cos(q) * 0.0062, Math.sin(q) * 0.0062, ac, { rx: q }); } }
  }
  function anel(T, r, esp, arco) {   /* fita circular deitada, começando na ponta do grafite */
    const N = 160, p = [], idx = []; for (let i = 0; i <= N; i++) { const a = i / N * (arco || TAU), x = Math.cos(a), z = -Math.sin(a); p.push(x * (r - esp / 2), 0, z * (r - esp / 2), x * (r + esp / 2), 0, z * (r + esp / 2)); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(p.length).map((v, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); return g;
  }
  const matRisco = (T) => new T.MeshStandardMaterial({ color: 0x24282d, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  function risco(P, c) { const r = Math.max(0.005, c.W / 2 - 0.0004); P.add(anel(c.T, r, 0.0007), matRisco(c.T), 0, 0.0006, 0, {}); P.add(anel(c.T, 0.0009, 0.0006), matRisco(c.T), 0, 0.0006, 0, {}); }

  /* ═════════════ cortador de isopor a fio quente ═════════════ */
  const FIO = 0.224;   /* comprimento útil do fio */
  const quente = (o) => !!(o && o.fioQuente377 && o.fioQuente377.on);
  function fio(P, c) {
    const { K, T } = c, az = K.plastico(0x1f5fbf, 0.42), pr = K.borracha(0x1c1e20), ac = aco(K), acC = aco(K, true), lt = K.metal(0xc8a24a, 0.3), on = quente(c.obj), y = 0.018, xF = 0.118, zB = FIO / 2 + 0.003;
    /* cabo com as pilhas: corpo oval, tampa, faixas de borracha, botão e luz */
    P.torno([[0, 0], [0.0125, 0], [0.0155, 0.003], [0.0172, 0.02], [0.0158, 0.05], [0.0172, 0.082], [0.0165, 0.1], [0.012, 0.11], [0.0075, 0.114], [0, 0.114]], -0.128, y, 0, az, { rz: -Math.PI / 2, seg: 28 });
    for (let i = 0; i < 5; i++) P.torno([[0.0152, 0], [0.0172, 0.0008], [0.0172, 0.0034], [0.0152, 0.0042], [0.0152, 0]], -0.09 + i * 0.0095, y, 0, pr, { rz: -Math.PI / 2, seg: 28 });
    P.torno([[0.012, 0], [0.0176, 0.0008], [0.0176, 0.0052], [0.012, 0.006], [0.012, 0]], -0.12, y, 0, pr, { rz: -Math.PI / 2, seg: 28 });
    P.caixa(0.02, 0.005, 0.0105, -0.036, y + 0.0166, 0, pr, { r: 0.0012 }); P.caixa(0.0095, 0.0032, 0.0075, -0.036 + (on ? 0.0035 : -0.0035), y + 0.0202, 0, K.plastico(on ? 0xd92c1d : 0x8f9399, 0.4), { r: 0.0008 });
    P.esfera(0.0021, -0.021, y + 0.0158, 0, on ? K.emissor(0xff3b1a, 2) : K.plastico(0x4a1510, 0.3), { seg: 10, segV: 8 });
    /* arco de aço: sai do cabo, abre para os lados e termina nos dois isoladores que esticam o fio */
    P.tuboDobrado([[-0.018, y, 0], [0.004, y, 0]], 0.0045, ac, { seg: 14 });
    P.tuboDobrado([[xF, y, -zB], [0.004, y, -zB], [0.004, y, zB], [xF, y, zB]], 0.0032, ac, { raio: 0.022, seg: 14 });
    P.cilDeitado(0.0062, 0.014, 'z', 0.004, y, 0, acC, { seg: 18 });
    [-1, 1].forEach((k) => {
      P.cil(0.0062, 0.0062, y + 0.006, xF, (y + 0.006) / 2, k * zB, K.plastico(0xf3efe6, 0.5), { seg: 18 });   /* isolador de cerâmica: também é o pé do arco */
      P.cil(0.0036, 0.0036, 0.004, xF, y + 0.008, k * zB, lt, { seg: 6 }); P.cilDeitado(0.0014, 0.0052, 'z', xF, y, k * (zB - 0.0076), lt, { seg: 10 });
      /* cabo elétrico preso no arco por abraçadeiras */
      P.tuboDobrado([[-0.012, y + 0.0062, k * 0.002], [0.0045, y + 0.0046, k * 0.012], [0.0045, y + 0.0046, k * (zB - 0.022)], [0.026, y + 0.0046, k * zB], [xF - 0.004, y + 0.0046, k * zB], [xF - 0.001, y + 0.0075, k * zB]], 0.0012, K.plastico(k > 0 ? 0xc62828 : 0x1a1a1a, 0.5), { cabo: 1, raio: 0.01, seg: 8 });
      [0.045, 0.085].forEach((x) => P.torno([[0.003, 0], [0.0062, 0], [0.0062, 0.0028], [0.003, 0.0028], [0.003, 0]], x, y + 0.0014, k * zB, pr, { rz: -Math.PI / 2, seg: 14 }));
    });
    /* o fio de níquel-cromo, esticado entre os dois terminais */
    const mf = on ? new T.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff5a12, emissiveIntensity: 2.2, roughness: 0.5 }) : ac; P.sub(xF, y, 0, { parte: 'fio377' }, (Q) => { Q.cilDeitado(0.0005, (zB - 0.0055) * 2, 'z', 0, 0, 0, mf, { seg: 8 }); if (on) Q.cilDeitado(0.0022, (zB - 0.006) * 2, 'z', 0, 0, 0, new T.MeshBasicMaterial({ color: 0xff7a22, transparent: true, opacity: 0.28, depthWrite: false }), { seg: 10 }); });
  }

  Object.assign(MM.B, { 'corte:estilete': estilete, 'corte:tesoura': (P, c) => tesoura(P, c, {}), 'corte:regua': regua, 'corte:esquadro': esquadro, 'corte:compasso': compasso, 'corte:fio': fio });
  const m = MM.MOD['maq-corte366'].m;
  m.estilete = ['Estilete 18 mm', 0.165, 0.036, 0.024, 'corte:estilete']; m.tesoura = ['Tesoura 17 cm', 0.175, 0.078, 0.0125, 'corte:tesoura']; m.compasso = ['Compasso', 0.075, 0.018, 0.153, 'corte:compasso']; m.fio = ['Cortador de isopor a fio quente', 0.255, 0.244, 0.04, 'corte:fio'];
  window.FerramentasCorte377 = { tesoura, chapa, forma, suave, aco, anel, matRisco, risco, raioC, quente, FIO, RMIN, RMAX, escala };
})();
