/* js/objetos/rele-didatico-377.js — [377ª, lote 4] COMPUTADOR A RELÉ DE BANCADA que funciona pela própria mesa (window.ReleDidatico377; usado por
 *   od-computador-rele.js).
 *
 * Pedido (verbatim): "Sobre o objeto 'Computador a relé didático de bancada (~650 relés)', não deixe peças voando. A gaveta deve funcionar de verdade, o
 *   computador deve funcionar de verdade, ligar e funcionar, como possibilidade de se inserir dados e receber resultados."
 *
 * Causas: o painel inclinado ficava 6 cm acima da mesa, sem apoio; os relés flutuavam 3 cm à frente da chapa; os carretéis da fita não tinham braço, e
 *   a fita estava atravessada em relação a eles; a gaveta era um bloco maciço dentro de outro. A máquina já executava programas, mas não tinha chave
 *   geral, nem teclas, nem mostrador na mesa: só dava para usar por uma janela de programação.
 *
 * Agora: mesa com console apoiado, chave geral, teclado (0–9, + − × ÷, =, C), 16 chaves binárias, mostrador, velocidade, impressora de papel, leitor de
 *   cartões e gaveta oca com 10 cartões de programa que se pegam com E. Cada conta é um programa de verdade, em fita, executado relé por relé pelo
 *   emulador (js/core/RelayComputerEngine.js) com 640 relés lógicos: 16 bits, 30 palavras. Divisão e multiplicação são feitas por somas e deslocamentos.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), toast = (t, d) => { try { Utils.toast(t, { duration: d || 2400 }); } catch (e) { /* ignora */ } };
  /* ───────────── programas: X = palavra 20, Y = 21, R = 22, N = 23, Q = 24, T = 25, 26 = 1, 27 = 2, 28 = erro, 29 = sinal ───────────── */
  const PROG = {
    soma: { op: '+', nome: 'SOMA', n: 2, src: 'LDA 20\nADD 21\nJC e\nOUT\nHLT\ne: LDI 1\nSTA 28\nHLT' },
    subtracao: { op: '−', nome: 'SUBTRAÇÃO', n: 2, src: 'LDA 20\nSUB 21\nJC n\nOUT\nHLT\nn: LDA 21\nSUB 20\nOUT\nLDI 1\nSTA 29\nHLT' },
    multiplica: { op: '×', nome: 'MULTIPLICAÇÃO', n: 2, src: 'LDI 0\nSTA 22\nLDI 16\nSTA 23\nl: LDA 22\nSHL\nJC e\nSTA 22\nLDA 20\nSHL\nSTA 20\nJC s\nv: LDA 23\nSUB 26\nSTA 23\nJZ f\nJMP l\ns: LDA 22\nADD 21\nJC e\nSTA 22\nJMP v\nf: LDA 22\nOUT\nHLT\ne: LDI 1\nSTA 28\nHLT' },
    divide: { op: '÷', nome: 'DIVISÃO', n: 2, resto: 22, src: 'LDA 21\nJZ e\nLDI 0\nSTA 22\nSTA 24\nLDI 16\nSTA 23\nl: LDA 20\nSHL\nSTA 20\nLDI 0\nJC a\nJMP b\na: LDI 1\nb: STA 25\nLDA 22\nSHL\nADD 25\nSTA 22\nSUB 21\nJC m\nSTA 22\nLDA 24\nSHL\nADD 26\nSTA 24\nJMP v\nm: LDA 24\nSHL\nSTA 24\nv: LDA 23\nSUB 26\nSTA 23\nJZ f\nJMP l\nf: LDA 24\nOUT\nHLT\ne: LDI 1\nSTA 28\nHLT' },
    raiz: { op: '√', nome: 'RAIZ QUADRADA', n: 1, src: 'LDI 0\nSTA 24\nLDI 1\nSTA 25\nl: LDA 20\nSUB 25\nJC f\nSTA 20\nLDA 25\nADD 27\nSTA 25\nLDA 24\nADD 26\nSTA 24\nJMP l\nf: LDA 24\nOUT\nHLT' },
    mdc: { op: 'mdc', nome: 'MÁXIMO DIVISOR COMUM', n: 2, src: 'LDA 20\nJZ e\nLDA 21\nJZ e\nl: LDA 20\nSUB 21\nJZ f\nJC m\nSTA 20\nJMP l\nm: LDA 21\nSUB 20\nSTA 21\nJMP l\nf: LDA 20\nOUT\nHLT\ne: LDI 1\nSTA 28\nHLT' },
    primo: { op: 'primo?', nome: 'É NÚMERO PRIMO?', n: 1, simnao: true, src: 'LDA 20\nSUB 27\nJC n\nLDI 2\nSTA 25\nl: LDA 25\nSUB 20\nJZ s\nLDA 20\nSTA 22\nd: LDA 22\nSUB 25\nJZ n\nJC p\nSTA 22\nJMP d\np: LDA 25\nADD 26\nSTA 25\nJMP l\ns: LDI 1\nOUT\nHLT\nn: LDI 0\nOUT\nHLT' },
    fibonacci: { op: 'fib', nome: 'FIBONACCI', n: 0, lista: true, src: 'LDI 0\nSTA 22\nLDI 1\nSTA 24\nl: LDA 22\nOUT\nADD 24\nJC f\nSTA 25\nLDA 24\nSTA 22\nLDA 25\nSTA 24\nJMP l\nf: HLT' },
    contagem: { op: 'conta', nome: 'CONTAGEM REGRESSIVA', n: 1, lista: true, src: 'l: LDA 20\nOUT\nJZ f\nSUB 26\nSTA 20\nJMP l\nf: HLT' },
    chaves: { op: '16 chaves', nome: 'LER AS CHAVES', n: 0, src: 'IN\nOUT\nHLT' },
  };
  const ORDEM = Object.keys(PROG), VEL = [[2, 'LENTA'], [20, 'NORMAL'], [200, 'RÁPIDA']], OPT = { '+': 'soma', '-': 'subtracao', '*': 'multiplica', '/': 'divide' };
  /* ───────────── lugar das coisas na mesa (metros) ───────────── */
  const MESA = 0.76, CON = { x: -0.33, y: MESA + 0.055, z: 0.665, w: 1.5, prof: 0.44, sobe: 0.25 }, INC = Math.atan2(CON.sobe, CON.prof), LV = Math.hypot(CON.prof, CON.sobe), CS = Math.cos(INC), SN = Math.sin(INC);
  const noConsole = (u, v, n) => [CON.x + u, CON.y + v * SN + (n || 0) * CS, CON.z - v * CS + (n || 0) * SN], paraConsole = (p) => { const y = p.y - CON.y, z = p.z - CON.z; return { u: p.x - CON.x, v: y * SN - z * CS, n: y * CS + z * SN }; };
  const TEL = { u: 0.06, v: 0.352, w: 0.38, h: 0.2356 }, U0 = -0.585, DU = 0.026, TECLAS = [], CTRL = [];
  [['7', '8', '9', '/'], ['4', '5', '6', '*'], ['1', '2', '3', '-'], ['0', 'C', '=', '+']].forEach((l, r) => l.forEach((k, c) => TECLAS.push({ k, u: 0.36 + c * 0.06, v: 0.44 - r * 0.06 })));
  CTRL.push({ k: 'liga', u: -0.085, v: 0.13 }, { k: 'exec', u: 0.005, v: 0.13 }, { k: 'para', u: 0.065, v: 0.13 }, { k: 'passo', u: 0.125, v: 0.13 }, { k: 'vel', u: 0.205, v: 0.13 });
  const LINHAS = [['SEQ', 5, 0.452], ['PC', 6, 0.41], ['A', 16, 0.368], ['B', 16, 0.326], ['SOMA', 16, 0.284], ['SAIDA', 16, 0.242]], VCH = 0.13, CARTAO = { u: 0.665, v: 0.36 }, IMP = { x: 0.8, z: 0.5 }, LEI = { x: 0.8, z: 0.19 }, GAV = { x: 0.8, z: 0.36, w: 0.46, d: 0.6, h: 0.17 };

  /* ───────────── peças que servem a todos os modelos ───────────── */
  /** silhueta [[z, y]…] extrudada em x */
  function perfilX(P, T, pts, larg, x, mat, opc) { const s = new T.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y))); s.closePath(); P.extrudar(s, larg, x, 0, 0, mat, Object.assign({ ry: Math.PI / 2 }, opc || {})); }
  /** leitor de fita: carcaça, cabeça, roletes, dois carretéis com flanges em braços presos à carcaça. A fita (malha com furos) é montada pela máquina */
  function leitor(P, c, o, larg, X) {
    const K = c.K, T = c.T, car = K.pintado(0x374151), aco = K.plastico(0xa3abb5, 0.35), pr = K.borracha(0x111111), zb = -(larg / 2 + 0.018); X = X || 0.36; const R = Math.min(0.09, X * 0.36), yr = 0.25;
    P.sub(o.x, o.y, o.z, { ry: o.ry || 0 }, (Q) => {
      Q.caixa(0.32, 0.16, larg + 0.1, 0, 0.08, 0, car, { r: 0.006 }); Q.caixa(0.15, 0.036, larg + 0.03, 0, 0.178, 0, aco); Q.caixa(0.03, 0.03, larg + 0.03, 0, 0.243, 0, car); [-1, 1].forEach((s) => Q.caixa(0.03, 0.068, 0.012, 0, 0.224, s * (larg / 2 + 0.0205), car)); Q.caixa(0.012, 0.0024, larg * 0.9, 0, 0.2272, 0, K.emissor(0xfde68a, 1.5));   /* cabeça de leitura com a lâmpada */
      [-1, 1].forEach((s) => { Q.cilDeitado(0.02, larg + 0.02, 'z', s * 0.12, 0.204, 0, pr, { seg: 16 }); [-1, 1].forEach((k) => Q.caixa(0.018, 0.06, 0.004, s * 0.12, 0.186, k * (larg / 2 + 0.013), aco));
        const x0 = s * 0.13, y0 = 0.12, x1 = s * X, l = Math.hypot(x1 - x0, yr - y0); Q.caixa(l + 0.03, 0.028, 0.008, (x0 + x1) / 2, (y0 + yr) / 2, zb, aco, { rz: Math.atan2(yr - y0, x1 - x0) }); Q.caixa(0.05, 0.05, larg / 2 + 0.05 - 0.018, s * 0.125, 0.12, zb / 2 - 0.02, car); });
    });
    [-1, 1].forEach((s, i) => { const q = [o.x + s * X * Math.cos(o.ry || 0), o.y + yr, o.z - s * X * Math.sin(o.ry || 0)]; P.sub(q[0], q[1], q[2], { ry: o.ry || 0 }, (B) => B.sub(0, 0, 0, { parte: 'carretel:' + i }, (Q) => { [-1, 1].forEach((k) => { const f = new T.Shape(); f.absarc(0, 0, R, 0, TAU); for (let j = 0; j < 3; j++) { const h = new T.Path(), a = j * TAU / 3; h.absarc(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6, R * 0.2, 0, TAU); f.holes.push(h); } Q.extrudar(f, 0.003, 0, 0, k * (larg / 2 + 0.004), aco, { curva: 20 }); }); Q.cilDeitado(R * 0.72, larg, 'z', 0, 0, 0, K.papel ? K.papel(0xf2e6b8) : pr, { seg: 28 }); Q.cilDeitado(0.012, larg + 0.045, 'z', 0, 0, -0.008, K.plastico(0x111827), { seg: 14 }); })); });
    const rt = R * 0.735, pts = [[-X + rt * 0.72, yr + rt * 0.695], [-0.128, 0.2246], [-0.112, 0.2256], [0.112, 0.2256], [0.128, 0.2246], [X - rt * 0.72, yr + rt * 0.695]]; c.leitor = { o, larg, pts, R };
  }
  /** fita: tira com a largura em z e o comprimento pela linha dos pontos; v corre no comprimento */
  function geoFita(T, L) { const p = L.pts, pos = [], uv = [], idx = []; let s = 0, meio = 0; const comp = []; p.forEach((a, i) => { if (i) s += Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]); comp.push(s); }); meio = s / 2; p.forEach((a, i) => { [-1, 1].forEach((k, j) => { pos.push(a[0], a[1], k * L.larg / 2); uv.push(j, comp[i] - meio); }); if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  /** gaveta oca que corre dentro de uma caixa pendurada no tampo (topo = altura de baixo do tampo) */
  function gaveta(P, c, o, w, d, h, topo, dentro) {
    const K = c.K, cx = K.pintado(0x4b5563), ma = K.madeira(0xb08d57), e = 0.008, H = h + 0.02, y0 = o.y - H / 2, alt = topo - y0;
    [-1, 1].forEach((s) => P.caixa(e, alt, d + 0.02, o.x + s * (w / 2 + 0.012), y0 + alt / 2, o.z, cx)); P.caixa(w + 0.032, e, d + 0.02, o.x, y0 + e / 2 - 0.0005, o.z, cx); P.caixa(w + 0.015, alt - 0.01, e, o.x, y0 + alt / 2 + 0.004, o.z - d / 2 - 0.004, cx); if (topo - (o.y + H / 2) > 0.02) P.caixa(w + 0.015, 0.006, d, o.x, o.y + H / 2 + 0.004, o.z, cx);
    P.sub(o.x, o.y, o.z + 0.004, { movel: { chave: 'gaveta:0', tipo: 'gaveta', curso: [0, 0, d * 0.72], rotulos: ['abrir a gaveta de cartões', 'fechar a gaveta de cartões'], interior: [-w / 2 + 0.02, w / 2 - 0.02, -h / 2 + 0.01, h / 2, -d / 2 + 0.02, d / 2 - 0.03] } }, (Q) => {
      Q.caixa(w - 0.004, 0.006, d - 0.012, 0, -h / 2 + 0.004, -0.004, ma); [-1, 1].forEach((s) => Q.caixa(0.01, h - 0.03, d - 0.012, s * (w / 2 - 0.007), -0.008, -0.004, ma)); Q.caixa(w - 0.024, h - 0.03, 0.01, 0, -0.008, -d / 2 + 0.007, ma); Q.caixa(w + 0.024, h + 0.012, 0.016, 0, 0, d / 2 + 0.012, ma);
      Q.caixa(w * 0.34, 0.012, 0.012, 0, -0.02, d / 2 + 0.046, K.plastico(0xa3abb5, 0.35)); [-1, 1].forEach((s) => Q.caixa(0.012, 0.012, 0.028, s * w * 0.15, -0.02, d / 2 + 0.033, K.plastico(0xa3abb5, 0.35)));
      if (dentro) dentro(Q); else for (let k = 0; k < 22; k++) Q.caixa(w * 0.82, h * 0.62, 0.0016, 0, -0.018, -d / 2 + 0.05 + k * (d - 0.12) / 22, K.papel ? K.papel(k % 6 ? 0xf5f0dc : 0xd9c58f) : ma, { rx: -0.12 });
    });
  }
  /** corpo que apoia um painel inclinado na mesa (modelos históricos) */
  function apoioPainel(P, c, o, w, h, incl, mesaY, cor) { const T = c.T, s = Math.sin(incl), k = Math.cos(incl), y0 = o.y - h / 2 * k, z0 = o.z + h / 2 * s, y1 = o.y + h / 2 * k, z1 = o.z - h / 2 * s, e = 0.039; perfilX(P, T, [[z0 - e * k, y0 - e * s], [z0 + 0.002, mesaY], [z1 - 0.12, mesaY], [z1 - e * k, y1 - e * s]], w - 0.03, o.x, c.K.pintado(cor)); }

  /* ───────────── o modelo ───────────── */
  const cartaoTex = (K, id, cor) => K.textura('rele377:cartao:' + id, (g, w, h) => { g.fillStyle = '#f3ead0'; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.fillRect(0, 0, w, h * 0.3); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = h * 0.2; g.font = 'bold ' + px + 'px Arial'; while (g.measureText(PROG[id].nome).width > w * 0.94 && px > 8) { px -= 1; g.font = 'bold ' + px + 'px Arial'; } g.fillText(PROG[id].nome, w / 2, h * 0.155); g.fillStyle = '#2b2b2b'; for (let x = 0; x < 32; x++) for (let y = 0; y < 8; y++) if ((x * 7 + y * 13 + ORDEM.indexOf(id) * 5) % 9 < 2) g.fillRect(w * 0.04 + x * w * 0.0288, h * 0.38 + y * h * 0.072, w * 0.012, h * 0.045); }, 384, 192, { roughness: 0.9 });
  const CORC = ['#fca5a5', '#fdba74', '#fde047', '#86efac', '#7dd3fc', '#c4b5fd', '#f9a8d4', '#a7f3d0', '#fcd34d', '#cbd5e1'];
  const zCartao = (i) => -GAV.d / 2 + 0.07 + i * 0.05;
  function face(K) {
    return K.textura('rele377:face3', (g, W, H) => {
      const X = (u) => (u + CON.w / 2) / CON.w * W, Y = (v) => (1 - v / LV) * H, m = W / CON.w, t = (s, u, v, tam, al, cor, peso) => { g.fillStyle = cor || '#e8efe4'; g.font = (peso || 'bold') + ' ' + tam * m + 'px Arial, sans-serif'; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(s, X(u), Y(v)); }, q = (u0, v0, u1, v1) => { g.strokeStyle = 'rgba(232,239,228,.55)'; g.lineWidth = 0.0014 * m; g.strokeRect(X(u0), Y(v1), (u1 - u0) * m, (v1 - v0) / LV * H); };
      g.fillStyle = '#3d4f46'; g.fillRect(0, 0, W, H); for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.035)'; g.fillRect((i * 7919) % W, (i * 104729) % H, 2, 2); }
      q(-0.735, 0.215, -0.15, 0.49); q(-0.735, 0.045, -0.15, 0.2); q(-0.135, 0.045, 0.262, 0.2); q(0.32, 0.215, 0.58, 0.48); q(0.6, 0.215, 0.735, 0.48);
      const N = { SEQ: 'FASE', PC: 'LINHA DA FITA', A: 'REGISTRO A', B: 'REGISTRO B', SOMA: 'SOMADOR', SAIDA: 'SAÍDA' }; LINHAS.forEach(([k, n, v]) => t(N[k], -0.725, v, 0.0145, 'left')); ['Z', 'C'].forEach((k, i) => t(k === 'Z' ? 'ZERO' : 'VAI-UM', U0 + (10 + i * 4) * DU, 0.473, 0.0105));
      t('CHAVES', -0.725, VCH + 0.008, 0.0145, 'left'); t('(entrada binária)', -0.725, VCH - 0.012, 0.0095, 'left', '#c9d6c6', 'normal'); for (let i = 0; i < 16; i++) t(String(2 ** (15 - i)), U0 + i * DU, VCH - 0.05 - (i % 2) * 0.014, 0.0085, 'center', '#c9d6c6', 'normal');
      [['CHAVE GERAL', 'liga'], ['EXECUTAR', 'exec'], ['PARAR', 'para'], ['PASSO', 'passo'], ['VELOCIDADE', 'vel']].forEach(([s, k]) => { const c = CTRL.find((x) => x.k === k); t(s, c.u, VCH - 0.056, 0.0092); }); VEL.forEach((v, i) => { const a = (i - 1) * 0.9; t(v[1][0], 0.205 + Math.sin(a) * 0.036, VCH + Math.cos(a) * 0.036, 0.0105); });
      t('CARTÃO DE PROGRAMA', 0.6675, 0.462, 0.0095); t('COMPUTADOR A RELÉ', 0.45, 0.4925, 0.0145); t('16 BITS · 30 PALAVRAS · 640 RELÉS', 0.6675, 0.232, 0.0062, 'center', '#c9d6c6', 'normal');
    }, 2048, Math.round(2048 * LV / CON.w), { roughness: 0.55 });
  }
  function construir(P, c) {
    const K = c.K, T = c.T, mad = K.madeira(0x7c4a24), esc = K.madeira(0x5f3719), aco = K.plastico(0xa3abb5, 0.35), pr = K.plastico(0x17191c, 0.5), ch = K.pintado(0x2f3336), H = 1.9, zF = -0.17, zT = -0.69, W = 2.36;
    /* armário apoiado no piso */
    P.caixa(W - 0.06, 0.08, zF - zT - 0.05, 0, 0.04, (zF + zT) / 2 - 0.012, esc); [-1, 1].forEach((s) => P.caixa(0.03, H - 0.03, zF - zT, s * (W / 2 - 0.015), (H - 0.03) / 2, (zF + zT) / 2, mad)); P.caixa(W + 0.04, 0.03, zF - zT + 0.04, 0, H - 0.015, (zF + zT) / 2 + 0.005, mad); P.caixa(W - 0.06, H - 0.11, 0.015, 0, 0.08 + (H - 0.11) / 2, zT + 0.0085, esc); P.caixa(W - 0.06, 0.02, zF - zT - 0.05, 0, 0.0895, (zF + zT) / 2 - 0.012, mad);
    [-1, 1].forEach((s) => P.caixa(0.02, H - 0.13, zF - zT - 0.05, s * 0.3833, 0.0995 + (H - 0.13) / 2, (zF + zT) / 2 - 0.012, mad));
    /* 3 estantes: chapa, um trilho por fila de relés, chicote com presilhas e um ramal por fila */
    const NC = 12, NR = 18, px = 0.0535, py = 0.0855, zP = zT + 0.052;
    [-0.7667, 0, 0.7667].forEach((x, k) => {
      P.caixa(0.72, 1.66, 0.012, x, 0.95, zP - 0.006, ch); [-1, 1].forEach((s) => [0.2, 0.95, 1.7].forEach((y) => P.caixa(0.03, 0.03, zP - 0.012 - (zT + 0.016), x + s * 0.32, y, (zP - 0.012 + zT + 0.016) / 2, aco)));
      const xc = x - 0.335, fio = K.plastico([0xb45309, 0x1d4ed8, 0x15803d][k], 0.6); P.tuboDobrado([[xc, 1.74, zP + 0.013], [xc, 0.135, zP + 0.013], [xc, 0.135, zP + 0.05], [xc, 0.095, zP + 0.05]], 0.0115, fio, { cabo: 1, raio: 0.02, seg: 10 }); for (let i = 0; i < 6; i++) P.caixa(0.034, 0.012, 0.027, xc, 0.3 + i * 0.27, zP + 0.0125, pr);
      for (let r = 0; r < NR; r++) { const y = 0.2 + r * py; P.caixa(0.655, 0.008, 0.008, x + 0.02, y - 0.03, zP + 0.004, aco); P.cilDeitado(0.0036, 0.645, 'x', x - 0.0075, y - 0.0385, zP + 0.0036, fio, { seg: 6 }); for (let q = 0; q < NC; q++) c.slots.push({ p: [x - 0.272 + q * px, y, zP - 0.0024], ry: 0 }); }
      P.add(new T.PlaneGeometry(0.42, 0.05), K.textura('rele377:placa' + k, (g, w, h) => { g.fillStyle = '#d6b25e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3b2a10'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#2a1c08'; g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['CONTROLE E ARITMÉTICA', 'MEMÓRIA I', 'MEMÓRIA II'][k], w / 2, h / 2); }, 512, 62, { roughness: 0.4 }), x, 1.832, zF - 0.0195, {});
      /* porta de vidro com moldura (abre) */
      const xd = x - 0.36; P.sub(xd, 0, zF - 0.02, { movel: { chave: 'vidro:' + k, tipo: 'porta', eixo: 'y', angulo: -1.75, rotulos: ['abrir a porta de vidro', 'fechar a porta de vidro'] } }, (Q) => { const w = 0.718, h = 1.69, y0 = 0.104; [0.02, w - 0.02].forEach((u) => Q.caixa(0.04, h, 0.02, u, y0 + h / 2, 0.01, mad)); [0.02, h - 0.02].forEach((u) => Q.caixa(w - 0.08, 0.04, 0.02, w / 2, y0 + u, 0.01, mad)); Q.caixa(w - 0.076, h - 0.076, 0.004, w / 2, y0 + h / 2, 0.01, K.vidro(0xdfeef5, 0.12)); Q.cilDeitado(0.004, 0.02, 'z', w - 0.02, y0 + h * 0.5, 0.028, aco); Q.esfera(0.0105, w - 0.02, y0 + h * 0.5, 0.043, K.plastico(0xc9a227, 0.35)); });
    });
    P.caixa(W - 0.06, 0.066, 0.02, 0, 1.834, zF - 0.031, mad);   /* testeira das placas */
    /* mesa */
    P.caixa(2.36, 0.035, 0.74, 0, MESA - 0.0175, 0.33, mad); [-1, 1].forEach((s) => P.caixa(0.03, MESA - 0.035, 0.68, s * 1.14, (MESA - 0.035) / 2, 0.33, mad)); P.caixa(2.25, 0.36, 0.018, 0, MESA - 0.215, 0.03, esc); P.caixa(0.03, MESA - 0.035, 0.6, 0.47, (MESA - 0.035) / 2, 0.36, mad);
    /* console apoiado no tampo */
    perfilX(P, T, [[CON.z, MESA], [CON.z, CON.y], [CON.z - CON.prof, CON.y + CON.sobe], [CON.z - CON.prof - 0.03, CON.y + CON.sobe], [CON.z - CON.prof - 0.03, MESA]], CON.w, CON.x, K.pintado(0x2f3b35));
    P.sub(CON.x, CON.y, CON.z, { rx: INC - Math.PI / 2 }, (Q) => {
      Q.add(new T.PlaneGeometry(CON.w - 0.004, LV - 0.004), face(K), 0, LV / 2, 0.0008, {});
      LINHAS.forEach(([g, n, v]) => { for (let i = 0; i < n; i++) Q.cil(0.0098, 0.0108, 0.005, U0 + i * DU, v, 0.0033, aco, { rx: Math.PI / 2, seg: 14 }); }); ['Z', 'C'].forEach((k, i) => Q.cil(0.0098, 0.0108, 0.005, U0 + (10 + i * 4) * DU, 0.452, 0.0033, aco, { rx: Math.PI / 2, seg: 14 }));
      for (let i = 0; i < 16; i++) { Q.caixa(0.016, 0.034, 0.003, U0 + i * DU, VCH, 0.0023, pr, { r: 0.001 }); Q.cil(0.0052, 0.0058, 0.006, U0 + i * DU, VCH, 0.0065, aco, { rx: Math.PI / 2, seg: 10 }); }
      Q.caixa(TEL.w + 0.03, 0.015, 0.012, TEL.u, TEL.v + TEL.h / 2 + 0.0075, 0.0068, pr); Q.caixa(TEL.w + 0.03, 0.015, 0.012, TEL.u, TEL.v - TEL.h / 2 - 0.0075, 0.0068, pr); [-1, 1].forEach((s) => Q.caixa(0.015, TEL.h, 0.012, TEL.u + s * (TEL.w / 2 + 0.0075), TEL.v, 0.0068, pr)); Q.caixa(TEL.w, TEL.h, 0.003, TEL.u, TEL.v, 0.0025, K.plastico(0x070503, 0.3));
      Q.sub(TEL.u, TEL.v, 0.0048, { parte: 'consola' }, (S) => S.add(new T.PlaneGeometry(TEL.w, TEL.h), K.plastico(0x070503, 0.3), 0, 0, -0.0003, {}));
      Q.caixa(0.052, 0.066, 0.006, CTRL[0].u, VCH + 0.004, 0.0038, pr, { r: 0.002 }); [1, 2, 3].forEach((i) => Q.cil(0.0185, 0.02, 0.007, CTRL[i].u, VCH, 0.0043, aco, { rx: Math.PI / 2, seg: 22 })); Q.cil(0.0225, 0.0235, 0.003, CTRL[4].u, VCH, 0.0023, aco, { rx: Math.PI / 2, seg: 26 });
      Q.caixa(0.112, 0.034, 0.02, CARTAO.u, CARTAO.v - 0.02, 0.0108, pr, { r: 0.004 }); Q.caixa(0.09, 0.0045, 0.0015, CARTAO.u, CARTAO.v - 0.02, 0.0214, K.plastico(0x000000, 0.9)); Q.caixa(0.112, 0.02, 0.0035, CARTAO.u, CARTAO.v - 0.07, 0.0027, aco);
    });
    LINHAS.forEach(([g, n, v]) => { for (let i = 0; i < n; i++) c.lampadas.push({ p: noConsole(U0 + i * DU, v, 0.0085), g, i: g === 'SEQ' ? i : n - 1 - i, rx: 0 }); }); ['Z', 'C'].forEach((g, i) => c.lampadas.push({ p: noConsole(U0 + (10 + i * 4) * DU, 0.452, 0.0085), g, i: 0, rx: 0 }));
    for (let i = 0; i < 16; i++) c.chaves.push({ p: noConsole(U0 + (15 - i) * DU, VCH, 0.008), i, rx: INC }); c.chaves.eixo = 'x'; c.consola = { w: TEL.w, h: TEL.h };
    /* cabo do console ao armário */
    P.tuboDobrado([[-0.33, 0.86, 0.2], [-0.33, 0.86, -0.075], [-0.33, 0.045, -0.075], [-0.33, 0.045, -0.2]], 0.017, pr, { raio: 0.05, seg: 12 }); P.cilDeitado(0.024, 0.012, 'z', -0.33, 0.86, 0.189, aco, { seg: 18 }); P.cilDeitado(0.024, 0.012, 'z', -0.33, 0.045, -0.2, aco, { seg: 18 });
    leitor(P, c, { x: LEI.x, y: MESA, z: LEI.z }, 0.06, 0.24);
    /* impressora de papel: caixa, rolo em dois suportes e barra de corte */
    P.sub(IMP.x, MESA, IMP.z, {}, (Q) => { perfilX(Q, T, [[0.1, 0], [0.1, 0.05], [0.02, 0.085], [-0.09, 0.085], [-0.09, 0]], 0.24, 0, K.pintado(0x374151)); Q.caixa(0.19, 0.004, 0.012, 0, 0.0855, -0.02, pr); Q.caixa(0.2, 0.014, 0.004, 0, 0.0915, -0.0115, aco); [-1, 1].forEach((s) => Q.caixa(0.006, 0.075, 0.03, s * 0.1, 0.12, -0.068, aco)); Q.cilDeitado(0.005, 0.206, 'x', 0, 0.137, -0.068, aco, { seg: 10 }); Q.cilDeitado(0.038, 0.17, 'x', 0, 0.137, -0.068, K.papel ? K.papel(0xf7f5ee) : pr, { seg: 26 }); });
    /* gaveta com os cartões de programa */
    const cinza = K.papel ? K.papel(0xe9dfc2) : aco;
    gaveta(P, c, { x: GAV.x, y: MESA - 0.035 - 0.01 - GAV.h / 2, z: GAV.z }, GAV.w, GAV.d, GAV.h, MESA - 0.035, (Q) => { ORDEM.forEach((id, i) => { const z = zCartao(i); Q.sub(0, -GAV.h / 2 + 0.0075, z, { rx: -0.3, parte: 'cartao:' + id }, (S) => { S.caixa(0.24, 0.12, 0.0008, 0, 0.06, 0, cinza); S.add(new T.PlaneGeometry(0.238, 0.118), cartaoTex(K, id, CORC[i]), 0, 0.06, 0.0009, {}); }); }); [-1, 1].forEach((s) => Q.caixa(0.004, 0.05, GAV.d - 0.05, s * 0.126, -GAV.h / 2 + 0.032, -0.004, aco)); });
  }

  /* ───────────── estado e lógica ───────────── */
  const EXTRA = new WeakMap();   /* runtime → peças animadas e tela */
  function est(R) { if (!R.did) { const s = (R.obj.rele && R.obj.rele.did) || {}; R.did = Object.assign({ lig: false, x: null, op: null, ent: '', res: null, prog: 'soma', vel: 2, papel: [], msg: '' }, s); R.did.rodando = false; R.maq.clockMax = 240; if (!R.did.lig) apagar(R); else R.maq.setClock(VEL[R.did.vel][0]); } return R.did; }
  function apagar(R) { const m = R.maq, mud = []; m.isRunning = false; for (let j = 0; j < m.total; j++) if (m.rele[j]) { m.rele[j] = 0; mud.push(j); } m.fase = 0; m.parado = false; m._emitir({ tipo: 'pulso', mudou: mud, fase: 0, acao: 'desligado' }); }
  const gravaPal = (R, L) => { const mud = []; L.forEach(([a, v]) => R.maq._memGravar(a, v & R.maq.mascara, mud)); R.maq._emitir({ tipo: 'pulso', mudou: mud, fase: 2, acao: 'console → memória' }); };
  function ligar(R, on) {
    const D = est(R); if (D.lig === on) return; D.lig = on; if (!on) { apagar(R); D.ent = ''; D.res = null; D.op = null; D.x = null; D.rodando = false; D.msg = ''; } else { R.maq.setClock(VEL[D.vel][0]); prepara(R, D.prog); D.msg = 'PRONTO'; }
    mudou(R);
  }
  function prepara(R, id) { const D = est(R); D.prog = PROG[id] ? id : 'soma'; R.maq.stop(); R.maq.carregarFonte('; ' + PROG[D.prog].nome + '\n' + PROG[D.prog].src); gravaPal(R, [[26, 1], [27, 2], [28, 0], [29, 0]]); }
  /** a janela de programação liga a máquina antes de rodar */
  const garantir = (R) => { if (R && R.mid === 'didatico' && !est(R).lig) ligar(R, true); };
  const mudou = (R) => { const X = EXTRA.get(R); if (X) X.suja = true; if (window.ODRele) ODRele.salvar(R); if (window.RelayPCUI && RelayPCUI.atual && RelayPCUI.atual.R === R) RelayPCUI.pintar(); };
  const nEnt = (D) => (D.ent !== '' ? +D.ent : D.res != null && !D.res.txt ? D.res.v : null);
  function tecla(R, k) {
    const D = est(R), m = R.maq; if (!D.lig) { toast('O computador está desligado: ligue a chave geral.'); return; }
    if (k === 'C') { m.stop(); D.rodando = false; Object.assign(D, { x: null, op: null, ent: '', res: null, msg: 'PRONTO' }); m.setChaves(0); mudou(R); return; }
    if (D.rodando) { toast('Calculando. Aperte PARAR ou C para interromper.'); return; }
    if (/^\d$/.test(k)) { if (D.res != null && D.op == null) { D.res = null; } let s = (D.ent === '0' ? '' : D.ent) + k; if (+s > 65535) { D.msg = 'MÁXIMO 65535'; mudou(R); return; } D.ent = s; D.msg = ''; m.setChaves(+s); mudou(R); return; }
    if (OPT[k]) { const v = nEnt(D); if (v == null) { D.msg = 'DIGITE UM NÚMERO'; mudou(R); return; } D.x = Math.abs(v); D.op = OPT[k]; D.ent = ''; D.res = null; D.msg = ''; if (D.prog !== D.op) prepara(R, D.op); mudou(R); return; }
    if (k === '=') executar(R);
  }
  function executar(R) {
    const D = est(R), m = R.maq; if (!D.lig) { toast('O computador está desligado: ligue a chave geral.'); return false; } if (D.rodando) return false; const p = PROG[D.prog]; let X = D.x, Y = null; const v = nEnt(D);
    if (p.n === 2) { if (X == null) { D.msg = 'DIGITE O 1º NÚMERO E ' + (/^[+−×÷]$/.test(p.op) ? 'APERTE ' + p.op : 'APERTE +'); if (v != null) { D.x = Math.abs(v); D.op = D.prog; D.ent = ''; D.res = null; D.msg = 'AGORA O 2º NÚMERO E ='; } mudou(R); return false; } if (v == null) { D.msg = 'FALTA O 2º NÚMERO'; mudou(R); return false; } Y = Math.abs(v); } else if (p.n === 1) { if (v == null) { D.msg = 'DIGITE UM NÚMERO E ='; mudou(R); return false; } X = Math.abs(v); }
    prepara(R, D.prog); const L = []; if (X != null) L.push([20, X]); if (Y != null) L.push([21, Y]); if (L.length) gravaPal(R, L);
    D.conta = p.n === 2 ? (/^[+−×÷]$/.test(p.op) ? X + ' ' + p.op + ' ' + Y : p.op + '(' + X + ',' + Y + ')') : p.n === 1 ? (p.op === '√' ? '√' + X : X + ' ' + p.op) : p.nome.toLowerCase(); D.saidas = []; D.rodando = true; D.msg = 'CALCULANDO'; D.res = null; D.ent = ''; D.pulsos0 = m.pulsos; m.setClock(VEL[D.vel][0]); m.run(); if (p.lista) imprimir(R, p.nome); mudou(R); return true;
  }
  function terminou(R) {
    const D = est(R), m = R.maq, p = PROG[D.prog]; if (!D.rodando) return; D.rodando = false; const erro = m.mem(28), neg = m.mem(29), v = m.SAIDA, np = m.pulsos - (D.pulsos0 || 0);
    if (erro) { D.res = { v: 0, txt: 'ERRO' }; D.msg = D.prog === 'divide' ? 'DIVISÃO POR ZERO' : D.prog === 'mdc' ? 'USE NÚMEROS MAIORES QUE ZERO' : 'PASSOU DE 65535'; imprimir(R, D.conta + ' = ERRO'); } else if (p.simnao) { D.res = { v, txt: v ? 'SIM' : 'NÃO' }; D.msg = np + ' PULSOS'; imprimir(R, D.conta + ' ' + (v ? 'SIM' : 'NÃO')); }
    else { const s = (neg ? '−' : '') + v, r = p.resto ? m.mem(p.resto) : 0; D.res = { v: neg ? -v : v }; D.msg = (r ? 'RESTO ' + r + ' · ' : '') + np + ' PULSOS'; if (p.lista) imprimir(R, '— fim —'); else imprimir(R, D.conta + ' = ' + s + (r ? '  resto ' + r : '')); }
    D.x = null; D.op = null; mudou(R);
  }
  function imprimir(R, t) { const D = est(R), X = EXTRA.get(R); D.papel.push(String(t)); if (D.papel.length > 40) D.papel.splice(0, D.papel.length - 40); if (X) { X.rola = 1; X.papelSujo = true; } if (window.Acess376) try { Acess376.som(R.id, { rotulo: 'impressora', cat: 'mecanica', forca: 0.5 }); } catch (e) { /* ignora */ } }
  /** chamado pela máquina a cada evento (od-computador-rele.js) */
  function evento(R, ev) { if (R.mid !== 'didatico' || !R.did) return; const D = R.did, X = EXTRA.get(R); if (X) X.suja = true; if (ev.tipo !== 'pulso') return; if (D.rodando && ev.fase === 3 && / OUT$/.test(ev.acao) && PROG[D.prog].lista) { imprimir(R, String(R.maq.SAIDA)); D.res = { v: R.maq.SAIDA }; } else if (!D.rodando && ev.fase === 3 && / OUT$/.test(ev.acao)) { D.res = { v: R.maq.SAIDA }; D.ent = ''; D.msg = 'PROGRAMA DA FITA'; } if (R.maq.parado && D.rodando) terminou(R); }
  function comando(R, k) {
    const D = est(R), m = R.maq; if (k === 'liga') return ligar(R, !D.lig); if (!D.lig) { toast('O computador está desligado: ligue a chave geral.'); return; }
    if (k === 'exec') { if (m.isRunning) return; if (D.rodando) { m.run(); D.msg = 'CALCULANDO'; mudou(R); } else executar(R); } else if (k === 'para') { if (m.isRunning) { m.stop(); D.msg = 'PARADO NA LINHA ' + m.PC; } mudou(R); }
    else if (k === 'passo') { if (!D.rodando) { if (!executar(R)) return; } m.stop(); m.pulso(); D.msg = m.ultimo ? m.ultimo.acao : ''; mudou(R); } else if (k === 'vel') { D.vel = (D.vel + 1) % 3; m.setClock(VEL[D.vel][0]); D.msg = 'VELOCIDADE ' + VEL[D.vel][1] + ' (' + VEL[D.vel][0] + ' PULSOS/S)'; mudou(R); }
  }
  function porCartao(R, id) { const D = est(R); if (D.rodando) { toast('Calculando. Pare antes de trocar o cartão.'); return; } const X = EXTRA.get(R); D.cartao = id; if (X) { X.voo = { id, t: 0 }; } if (D.lig) { prepara(R, id); Object.assign(D, { x: null, op: null, ent: '', res: null }); const p = PROG[id]; D.msg = p.nome + (p.n === 2 ? ': DIGITE X, =, Y, =' : p.n === 1 ? ': DIGITE E APERTE =' : ': APERTE ='); } else { D.prog = id; toast('Cartão ' + PROG[id].nome.toLowerCase() + ' no leitor. Ligue a chave geral para usar.'); } mudou(R); }

  /* ───────────── peças animadas (junto dos relés instanciados: somem quando a máquina hiberna) ───────────── */
  function boxes(T, L, cores) { const g0 = L.map(([w, h, d, x, y, z], i) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); const c = new T.Color(cores[i]), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) { a[k * 3] = c.r; a[k * 3 + 1] = c.g; a[k * 3 + 2] = c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }); const n = g0.reduce((s, g) => s + g.attributes.position.count, 0), out = new T.BufferGeometry(); ['position', 'normal', 'uv', 'color'].forEach((k) => { const it = g0[0].attributes[k].itemSize, a = new Float32Array(n * it); let o = 0; g0.forEach((g) => { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }); out.setAttribute(k, new T.BufferAttribute(a, it)); }); g0.forEach((g) => g.dispose()); return out; }
  function montar(R) {
    const T = R.T, G = new T.Group(); G.position.set(CON.x, CON.y, CON.z); G.rotation.x = INC - Math.PI / 2; R.inst.g.add(G); const X = { G, base: null, press: [], suja: true, papelSujo: true, rola: 0 }; EXTRA.set(R, X); R.inst.did377 = X;
    const COR = (k) => (/\d/.test(k) ? 0xf1ead6 : k === 'C' ? 0xdc2626 : k === '=' ? 0x16a34a : 0x8a5a2b), mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
    X.teclas = new T.Mesh(boxes(T, TECLAS.map((t) => [0.046, 0.046, 0.016, t.u, t.v, 0.0092]), TECLAS.map((t) => COR(t.k))), mat); X.nT = 36;
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'); g.clearRect(0, 0, 512, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; TECLAS.forEach((t, i) => { g.fillStyle = /\d/.test(t.k) ? '#1c1917' : '#fff'; g.font = 'bold 92px Arial'; g.fillText({ '/': '÷', '*': '×', '-': '−' }[t.k] || t.k, (i % 4) * 128 + 64, Math.floor(i / 4) * 128 + 70); });
    const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; const pl = [], uv = []; TECLAS.forEach((t, i) => { const a = 0.019, z = 0.0176, u0 = (i % 4) / 4, v1 = 1 - Math.floor(i / 4) / 4, q = [[-a, -a, u0, v1 - 0.25], [a, -a, u0 + 0.25, v1 - 0.25], [a, a, u0 + 0.25, v1], [-a, a, u0, v1]]; [0, 1, 2, 0, 2, 3].forEach((k) => { pl.push(t.u + q[k][0], t.v + q[k][1], z); uv.push(q[k][2], q[k][3]); }); }); const gl = new T.BufferGeometry(); gl.setAttribute('position', new T.Float32BufferAttribute(pl, 3)); gl.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gl.computeVertexNormals(); X.letras = new T.Mesh(gl, new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
    G.add(X.teclas, X.letras); X.b0 = X.teclas.geometry.attributes.position.array.slice(); X.l0 = gl.attributes.position.array.slice();
    const bot = (cor, u) => { const m = new T.Mesh(new T.CylinderGeometry(0.0145, 0.0145, 0.014, 22), new T.MeshStandardMaterial({ color: cor, roughness: 0.45, emissive: cor, emissiveIntensity: 0 })); m.rotation.x = Math.PI / 2; m.position.set(u, VCH, 0.0142); G.add(m); return m; };
    X.exec = bot(0x16a34a, CTRL[1].u); X.para = bot(0xdc2626, CTRL[2].u); X.passo = bot(0xeab308, CTRL[3].u);
    X.liga = new T.Group(); X.liga.position.set(CTRL[0].u, VCH + 0.004, 0.0068); const rk = new T.Mesh(new T.BoxGeometry(0.036, 0.05, 0.014), new T.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, emissive: 0xff2a1a, emissiveIntensity: 0 })); rk.position.z = 0.004; X.liga.add(rk); X.luzG = rk.material; G.add(X.liga);
    X.vel = new T.Group(); X.vel.position.set(CTRL[4].u, VCH, 0.0038); { const k = new T.Mesh(new T.CylinderGeometry(0.0155, 0.018, 0.016, 24), new T.MeshStandardMaterial({ color: 0x16181b, roughness: 0.5 })); k.rotation.x = Math.PI / 2; k.position.z = 0.008; const r = new T.Mesh(new T.BoxGeometry(0.0028, 0.015, 0.0012), new T.MeshBasicMaterial({ color: 0xf8fafc })); r.position.set(0, 0.0072, 0.0164); X.vel.add(k, r); G.add(X.vel); }
    X.cv = document.createElement('canvas'); X.cv.width = 512; X.cv.height = 318; X.tx = new T.CanvasTexture(X.cv); if (T.SRGBColorSpace) X.tx.colorSpace = T.SRGBColorSpace; X.tela = new T.Mesh(new T.PlaneGeometry(TEL.w - 0.004, TEL.h - 0.004), new T.MeshBasicMaterial({ map: X.tx, toneMapped: false })); X.tela.position.set(TEL.u, TEL.v, 0.0052); G.add(X.tela);
    /* papel: sobe da impressora e tomba para trás */
    X.pc = document.createElement('canvas'); X.pc.width = 256; X.pc.height = 420; X.ptx = new T.CanvasTexture(X.pc); if (T.SRGBColorSpace) X.ptx.colorSpace = T.SRGBColorSpace; const N = 16, pp = [], pu = [], ix = []; for (let i = 0; i <= N; i++) { const t = i / N, a = t * 0.9, y = 0.086 + Math.sin(a) / 0.9 * 0.26, z = -0.018 - (1 - Math.cos(a)) / 0.9 * 0.26; [-1, 1].forEach((s, k) => { pp.push(s * 0.08, y, z); pu.push(k, t); }); if (i) { const b = (i - 1) * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(pu, 2)); pg.setIndex(ix); pg.computeVertexNormals();
    X.papel = new T.Mesh(pg, new T.MeshStandardMaterial({ map: X.ptx, side: T.DoubleSide, roughness: 0.9 })); X.papel.position.set(IMP.x, MESA, IMP.z); X.papel.userData.papel377 = true; R.inst.g.add(X.papel);
    /* cartão no leitor do console */
    X.cart = new T.Mesh(new T.PlaneGeometry(0.084, 0.05), new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.9 })); X.cart.position.set(CARTAO.u, CARTAO.v - 0.02, 0.046); X.cart.rotation.x = Math.PI / 2; G.add(X.cart); X.cartId = null; R.g.traverse((n) => { const p = n.userData && n.userData.parte; if (p && String(p).indexOf('cartao:') === 0) (X.gav || (X.gav = {}))[p.slice(7)] = n; if (n.userData && n.userData.odMovel && n.userData.odMovel.chave === 'gaveta:0') X.gaveta = n; });
    est(R); return X;
  }
  const SEGM = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcfgd', '−': 'g' };
  function sete(g, s, xDir, y, h, cor, ap) { const w = h * 0.54, e = h * 0.105; let x = xDir; const seg = { a: [e, 0, w - 2 * e, 0], b: [w, e, 0, h / 2 - 1.5 * e], c: [w, h / 2 + e / 2, 0, h / 2 - 1.5 * e], d: [e, h, w - 2 * e, 0], e: [0, h / 2 + e / 2, 0, h / 2 - 1.5 * e], f: [0, e, 0, h / 2 - 1.5 * e], g: [e, h / 2, w - 2 * e, 0] }; const c = String(s).padStart(6, ' ').split('').reverse(); c.forEach((ch) => { x -= w + h * 0.2; Object.keys(seg).forEach((k) => { const on = SEGM[ch] && SEGM[ch].indexOf(k) >= 0, q = seg[k]; g.fillStyle = on ? cor : ap; g.fillRect(x + q[0] - e / 2, y + q[1] - e / 2, q[2] + e, q[3] + e); }); }); }
  function pintarTela(R, X) {
    const D = est(R), g = X.cv.getContext('2d'), m = R.maq; g.fillStyle = '#0b0603'; g.fillRect(0, 0, 512, 318); if (!D.lig) { X.tx.needsUpdate = true; return; }
    const am = '#ffae2b', ap = '#23140a', t = (s, x, y, px, al, c) => { g.fillStyle = c || am; g.font = 'bold ' + px + 'px "Courier New", monospace'; g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); }, p = PROG[D.prog];
    t('ENTRADA', 16, 24, 20); t(D.op && D.x != null ? D.x + ' ' + (/^[+−×÷]$/.test(p.op) ? p.op : '; ') : p.nome, 496, 24, 20, 'right'); sete(g, D.ent !== '' ? D.ent : D.rodando ? '' : '0', 500, 46, 66, am, ap); t('RESULTADO', 16, 140, 20);
    if (D.res && D.res.txt) { g.fillStyle = am; g.font = 'bold 84px "Courier New", monospace'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(D.res.txt, 496, 208); } else { const v = D.rodando ? m.SAIDA : D.res ? D.res.v : ''; sete(g, D.rodando && !PROG[D.prog].lista ? '' : v < 0 ? '−' + -v : v, 500, 158, 92, '#ffc14d', ap); }
    g.fillStyle = '#3a2210'; g.fillRect(0, 274, 512, 44); let s = D.msg || ''; if (D.rodando && m.isRunning) s = 'CALCULANDO  ' + (m.fita.length ? RelayComputerEngine.desmontar(m.ler('IR')) : '') + '  [' + String(m.PC).padStart(2, '0') + ']'; let px = 21; g.font = 'bold ' + px + 'px "Courier New", monospace'; while (g.measureText(s).width > 484 && px > 11) { px--; g.font = 'bold ' + px + 'px "Courier New", monospace'; } t(s, 16, 297, px); X.tx.needsUpdate = true;
  }
  function pintarPapel(R, X) { const D = est(R), g = X.pc.getContext('2d'); g.fillStyle = '#faf8f1'; g.fillRect(0, 0, 256, 420); g.fillStyle = '#23232a'; g.textAlign = 'left'; g.textBaseline = 'middle'; const L = D.papel.slice(-15), h = 27, dy = X.rola * h; L.forEach((s, i) => { let px = 21; g.font = 'bold ' + px + 'px "Courier New", monospace'; while (g.measureText(s).width > 236 && px > 9) { px--; g.font = 'bold ' + px + 'px "Courier New", monospace'; } g.fillText(s, 10, 420 - 38 - (L.length - 1 - i) * h + dy); }); X.ptx.needsUpdate = true; X.papelSujo = false; }
  function quadro(R, dt) {
    if (!R.inst) { EXTRA.delete(R); return; } let X = EXTRA.get(R); if (!X || R.inst.did377 !== X) X = montar(R); const D = est(R), agora = performance.now();
    if (X.press.length) { X.press = X.press.filter((q) => { const a = (agora - q.t) / 160, d = a >= 1 ? 0 : Math.sin(Math.PI * a) * 0.006, P = X.teclas.geometry.attributes.position, L = X.letras.geometry.attributes.position; for (let k = q.i * X.nT; k < (q.i + 1) * X.nT; k++) P.array[k * 3 + 2] = X.b0[k * 3 + 2] - d; for (let k = q.i * 6; k < (q.i + 1) * 6; k++) L.array[k * 3 + 2] = X.l0[k * 3 + 2] - d; P.needsUpdate = L.needsUpdate = true; return a < 1; }); }
    ['exec', 'para', 'passo'].forEach((k) => { const a = X['t' + k] ? (agora - X['t' + k]) / 180 : 1; X[k].position.z = 0.0142 - (a < 1 ? Math.sin(Math.PI * a) * 0.005 : 0); }); X.exec.material.emissiveIntensity = D.lig && R.maq.isRunning ? 0.8 : 0; X.para.material.emissiveIntensity = D.lig && D.rodando && !R.maq.isRunning ? 0.7 : 0;
    const lg = D.lig ? 0.2 : -0.2; X.liga.rotation.x += (lg - X.liga.rotation.x) * Math.min(1, dt * 18); X.luzG.emissiveIntensity = D.lig ? 0.9 : 0; const rv = -(D.vel - 1) * 0.9; X.vel.rotation.z += (rv - X.vel.rotation.z) * Math.min(1, dt * 12);
    if (X.suja && agora - (X.tt || 0) > 90) { X.suja = false; X.tt = agora; pintarTela(R, X); } if (X.rola > 0) { X.rola = Math.max(0, X.rola - dt * 5); X.papelSujo = true; } if (X.papelSujo) pintarPapel(R, X);
    const id = D.cartao; if (id !== X.cartId) { X.cartId = id; if (id) { const k = X.gav && X.gav[id]; let mp = null; if (k) k.traverse((n) => { if (n.isMesh && n.material && n.material.map) mp = n.material.map; }); X.cart.material.map = mp; X.cart.material.needsUpdate = true; } if (X.gav) Object.keys(X.gav).forEach((q) => { X.gav[q].visible = q !== id; }); } X.cart.visible = !!id; X.cart.position.z = 0.046 + (X.voo ? (X.voo.t = Math.min(1, X.voo.t + dt * 2.2), (1 - X.voo.t) * 0.12) : 0); if (X.voo && X.voo.t >= 1) X.voo = null;
  }

  /* ───────────── mira e teclado ───────────── */
  const RTs = () => window.ODRele && ODRele.RT, NOMET = { '/': '÷', '*': '×', '-': '−' };
  function sobMira(m) {
    const o = m && m.obj; if (!o || o.tipo !== 'computador-rele' || !RTs()) return null; const R = RTs().get(o.id); if (!R || R.mid !== 'didatico' || !m.ponto || m.dist > 2.6 || !R.inst) return null; const p = R.g.worldToLocal(m.ponto.clone()), q = paraConsole(p);
    if (Math.abs(q.u) < CON.w / 2 && q.v > 0 && q.v < LV && q.n > -0.01 && q.n < 0.07) {
      let b = null, bd = 0.034; TECLAS.concat(CTRL).forEach((t) => { const d = Math.hypot(q.u - t.u, q.v - t.v); if (d < bd) { bd = d; b = t; } }); if (b) return { R, tipo: TECLAS.indexOf(b) >= 0 ? 'tecla' : 'ctrl', k: b.k };
      if (Math.abs(q.v - VCH) < 0.03 && q.u > U0 - DU / 2 && q.u < U0 + 15.5 * DU) return { R, tipo: 'chave', k: 15 - Math.round((q.u - U0) / DU) }; if (Math.abs(q.u - CARTAO.u) < 0.07 && Math.abs(q.v - CARTAO.v) < 0.07) return { R, tipo: 'leitor' }; return { R, tipo: 'console' };
    }
    if (Math.abs(p.x - IMP.x) < 0.12 && Math.abs(p.z - IMP.z) < 0.2 && p.y > MESA && p.y < MESA + 0.36) return { R, tipo: 'papel' }; const X = EXTRA.get(R); for (let n = m.malha; n; n = n.parent) { const u = n.userData; if (u && u.parte && String(u.parte).indexOf('cartao:') === 0) { const mv = X && X.gaveta && X.gaveta.userData.odMovel; if (mv && Math.abs(X.gaveta.position.z - mv.base.z) > 0.12) return { R, tipo: 'cartao', k: String(u.parte).slice(7) }; } } return { R, tipo: null };
  }
  function apertar(R, k) { const X = EXTRA.get(R), i = TECLAS.findIndex((t) => t.k === k); if (X && i >= 0) X.press.push({ i, t: performance.now() }); clique(R); tecla(R, k); }
  function clique(R) { try { if (window.Acess376) Acess376.som(R.id, { rotulo: 'tecla', cat: 'mecanica', forca: 0.4 }); } catch (e) { /* ignora */ } }
  let TEC = null;   /* máquina que está recebendo o teclado do PC */
  function soltarTeclado(av) { if (!TEC) return; TEC = null; if (av) toast('Teclado de volta para andar.'); }
  function pegarTeclado(R) { if (!est(R).lig) comando(R, 'liga'); TEC = R; toast('Digite no teclado: números, + − * /, Enter = resultado, C limpa. Esc devolve o teclado.', 5200); }
  window.addEventListener('keydown', (e) => {
    if (!TEC || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; if (e.ctrlKey || e.altKey || e.metaKey) return; const k = e.key; let q = null; if (/^\d$/.test(k)) q = k; else if (k === '+' || k === '-' || k === '*' || k === '/') q = k; else if (k === 'x' || k === 'X' || k === '×') q = '*'; else if (k === 'Enter' || k === '=') q = '='; else if (k === 'c' || k === 'C' || k === 'Delete' || k === 'Backspace') q = 'C'; else if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); soltarTeclado(true); return; } if (!q) { if (/^(w|a|s|d|W|A|S|D|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(k)) soltarTeclado(true); return; }
    e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) apertar(TEC, q);
  }, true);
  (function reg(n) {
    const I = window.Interacao; if (!I || !I.registrar || !window.ODRele) { if (n < 200) setTimeout(() => reg(n + 1), 300); return; } if (I._rele377) return; I._rele377 = true; const A = (id, pr, fn) => I.registrar({ id, prioridade: pr, alvo(m) { const a = sobMira(m); return a ? fn(a, a.R, est(a.R)) : null; } });
    A('rele-tecla377', 30, (a, R, D) => { if (a.tipo === 'tecla') return { rotulo: a.k === 'C' ? 'apertar C (limpar)' : a.k === '=' ? 'apertar = (calcular)' : 'apertar ' + (NOMET[a.k] || a.k), executar: () => apertar(R, a.k) };
      if (a.tipo === 'ctrl') { const X = EXTRA.get(R), t = { liga: D.lig ? 'desligar o computador (chave geral)' : 'ligar o computador (chave geral)', exec: 'executar o programa', para: 'parar o programa', passo: 'dar um pulso (passo a passo)', vel: 'mudar a velocidade (agora: ' + VEL[D.vel][1].toLowerCase() + ')' }[a.k]; return { rotulo: t, executar: () => { if (X) X['t' + a.k] = performance.now(); clique(R); comando(R, a.k); } }; }
      if (a.tipo === 'chave') { const on = (R.maq.chaves >> a.k) & 1; return { rotulo: (on ? 'desligar' : 'ligar') + ' a chave ' + 2 ** a.k, executar: () => { if (!D.lig) { toast('O computador está desligado: ligue a chave geral.'); return; } R.maq.setChaves(R.maq.chaves ^ (1 << a.k)); D.ent = String(R.maq.chaves); D.res = D.op ? D.res : null; clique(R); mudou(R); } }; }
      if (a.tipo === 'cartao') return { rotulo: 'pôr o cartão "' + PROG[a.k].nome.toLowerCase() + '" no leitor', executar: () => porCartao(R, a.k) }; if (a.tipo === 'papel' && D.papel.length) return { rotulo: 'destacar o papel', executar: () => { D.papel = []; const X = EXTRA.get(R); if (X) X.papelSujo = true; mudou(R); } }; if (a.tipo === 'leitor' && D.cartao) return { rotulo: 'tirar o cartão do leitor', executar: () => { if (D.rodando) return; D.cartao = null; mudou(R); } }; return null; });
    A('rele-teclado377', 19, (a, R) => (a.tipo === 'console' || a.tipo === 'papel' || a.tipo === 'leitor' || a.tipo === null ? { rotulo: TEC === R ? 'parar de digitar' : 'digitar pelo teclado (números, + − * /, Enter)', executar: () => (TEC === R ? soltarTeclado(true) : pegarTeclado(R)) } : null));
  })(0);
  function quadros(dt, view) { const M = RTs(); if (!M) return; M.forEach((R) => { if (R.mid !== 'didatico') return; if (!R.did) est(R); if (R.inst) quadro(R, Math.min(dt || 0.016, 0.1)); if (TEC === R && view && view._camera) { const p = R.g.getWorldPosition(new R.T.Vector3()); if (Math.hypot(p.x - view._camera.x, p.z - view._camera.z) > 3.4) soltarTeclado(true); } }); }
  (function gancho(k) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (E._rele377) return; E._rele377 = true; E.porQuadro.push((dt, view) => { try { quadros(dt, view); } catch (e) { if (!quadros.erro) { quadros.erro = true; console.warn('[377ª] computador a relé', e); } } }); })(0);

  /* ───────────── conta direta (janela de propriedades e painel de programação) ───────────── */
  function calcular(R, x, op, y) { if (!est(R).lig) comando(R, 'liga'); tecla(R, 'C'); const D = est(R); if (PROG[op].n >= 1) { D.ent = String(cl(x | 0, 0, 65535)); } if (PROG[op].n === 2) { D.x = +D.ent; D.op = op; D.ent = String(cl(y | 0, 0, 65535)); } if (D.prog !== op) prepara(R, op); return executar(R); }
  function formulario(R) { const D = R ? est(R) : null; if (!R) return '<div style="font-size:12px">Para ligar e usar, abra o Ver em 3D: chave geral, teclado e gaveta de cartões ficam na mesa.</div>'; return '<div class="rele377" style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin:4px 0"><button type="button" class="btn btn-sm" data-rl>' + (D.lig ? '⏻ Desligar' : '⏻ Ligar') + '</button><input type="number" data-rx min="0" max="65535" value="12" style="width:76px" aria-label="Primeiro número"><select data-ro aria-label="Operação">' + ORDEM.filter((k) => k !== 'chaves').map((k) => '<option value="' + k + '">' + (PROG[k].n === 2 && /^[+−×÷]$/.test(PROG[k].op) ? PROG[k].op : PROG[k].nome.toLowerCase()) + '</option>').join('') + '</select><input type="number" data-ry min="0" max="65535" value="34" style="width:76px" aria-label="Segundo número"><button type="button" class="btn btn-primary btn-sm" data-rc>= Calcular</button><output data-rr style="font-weight:600"></output></div>'; }
  function ligarFormulario(raiz, pega) { const f = raiz.querySelector('.rele377'); if (!f) return; const q = (s) => f.querySelector(s), R = () => pega(); q('[data-ro]').onchange = () => { q('[data-ry]').style.display = PROG[q('[data-ro]').value].n === 2 ? '' : 'none'; q('[data-rx]').style.display = PROG[q('[data-ro]').value].n ? '' : 'none'; }; q('[data-rl]').onclick = () => { const r = R(); if (!r) return; comando(r, 'liga'); q('[data-rl]').textContent = est(r).lig ? '⏻ Desligar' : '⏻ Ligar'; }; q('[data-rc]').onclick = () => { const r = R(); if (!r) return; calcular(r, +q('[data-rx]').value, q('[data-ro]').value, +q('[data-ry]').value); q('[data-rl]').textContent = '⏻ Desligar'; const iv = setInterval(() => { if (!f.isConnected) return clearInterval(iv); const D = est(r); q('[data-rr]').textContent = D.rodando ? 'calculando…' : D.res ? (D.res.txt || String(D.res.v).replace('-', '−')) + (/^RESTO/.test(D.msg) ? ' (' + D.msg.split(' · ')[0].toLowerCase() + ')' : '') : D.msg; if (!D.rodando) clearInterval(iv); }, 120); }; }
  window.ReleDidatico377 = { PROG, construir, leitor, geoFita, gaveta, apoioPainel, est, evento, tecla, apertar, comando, porCartao, calcular, garantir, formulario, ligarFormulario, sobMira, _montar: montar, EXTRA, noConsole };
})();
