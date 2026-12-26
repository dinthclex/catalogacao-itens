/* =====================================================================================================================
 * extensao-znuny/js/visualizador-leve.js — [342ª rodada, 12/11/2026] VISUALIZADOR 3D LEVE DO MAPA SIMPLES — window.VisualizadorLeve342
 *
 * Pedido: "Faça duas versões: uma com otimizações o suficiente para poder navegar no mapa ficando detalhado só o que está a alguns metros
 * (20m) da câmera; outra versão com extremo lowpoly." (…) "Pesquise sobre implementações de grandes conjuntos de prédios e sistemática de
 * representação 3D simples de modo que seja possível rodar alguma representação (mesmo que com bem menos detalhes) de forma fluida."
 *
 * Causa: o Ver em 3D do app (three.js, materiais, sombras, centenas de módulos) é pesado demais para morar dentro de outra página.
 *
 * O que faz: desenha o "mapa simples" (só caixas, gerado por mapa-simples-exportar.js) com WebGL 1 puro, sem biblioteca:
 *   • cada célula de 10 m de cada prédio vira UMA malha por nível (perto/longe) — 1 chamada de desenho por célula visível; o prédio que
 *     não tem nenhuma célula perto sai inteiro numa só chamada;
 *   • a luz é calculada uma vez, na montagem (cor já sombreada por face): o sombreador só multiplica a matriz e aplica a neblina;
 *   • nível de detalhe por distância: a célula a menos do raio (20 m) usa a malha "perto"; as outras, a "longe" (com folga para não piscar);
 *   • descarta o que está fora da vista (caixa envolvente × 6 planos) e só redesenha quando algo muda (parado = 0 quadros);
 *   • resolução adaptativa: se os quadros demoram, desenha com menos pixels (até 50 %) e volta quando sobra tempo;
 *   • malhas "perto" são montadas só na primeira vez que a câmera chega perto;
 *   • dispositivos: 1 caixa de longe, até 3 de perto; clique = raio × caixa orientada (sem malha de colisão);
 *   • planta: corta o prédio na altura do andar escolhido (descarta o que está acima), para ver as salas de cima.
 * JavaScript global puro; sem dependências; funciona em file:/// e dentro de extensão (sem eval, sem script embutido).
 * ===================================================================================================================== */
(function (raiz) {
  'use strict';

  /* [362ª, lote J] "Sobre a qualidade dos mapas [...] pode gerar-se um mapa com texturas, sombra, efeitos. Atualmente, só gera mapas, com cores e
   * desenhos muito simples." — o mapa simples traz ms.qualidade = { texturas, sombras, efeitos } (Configurações 3D › 🧩 Mapa das extensões).
   * Texturas: padrões calculados no próprio sombreador pela posição no mundo (piso em placas de 60 cm, tijolo nas paredes, telhas, grama no
   * terreno, veio de madeira nos móveis) — nenhum arquivo de imagem a mais; o tipo de cada caixa vai no canal alfa da cor (20, 40, 60…; 255 =
   * sem padrão). Sombras: oclusão no pé e no alto de cada andar das paredes e sombra dos prédios projetada no chão na direção do sol (até 16
   * prédios). Efeitos: luz quente do sol, mais contraste e névoa suave na distância. Tudo desligado = o desenho de antes. */
  var VS = 'attribute vec3 aPos; attribute vec4 aCor; uniform mat4 uMVP; varying vec3 vCor; varying float vDist; varying float vY; varying vec3 vPos; varying float vPad;' +
    'void main(){ gl_Position = uMVP * vec4(aPos, 1.0); vCor = aCor.rgb; vDist = gl_Position.w; vY = aPos.y; vPos = aPos; vPad = aCor.a; }';
  var FS = 'precision mediump float; uniform vec3 uNeb; uniform vec2 uFaixa; uniform float uCorte; uniform float uBrilho; uniform vec3 uQual; uniform vec2 uSol; uniform float uAndarH; uniform vec4 uPred[16]; uniform float uPredH[16]; uniform float uNPred;' +
    'varying vec3 vCor; varying float vDist; varying float vY; varying vec3 vPos; varying float vPad;' +
    'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }' +
    'void main(){ if (vY > uCorte) discard; vec3 c = vCor * uBrilho; float pad = vPad > 0.99 ? 0.0 : floor(vPad * 255.0 / 20.0 + 0.5);' +
    ' if (uQual.x > 0.5 && pad > 0.5) {' +
    '  if (pad < 1.5) { vec2 g = abs(fract(vPos.xz / 0.6) - 0.5); c *= 1.0 - 0.14 * step(0.47, max(g.x, g.y)); c *= 0.95 + 0.08 * h21(floor(vPos.xz / 0.6)); }' +
    '  else if (pad < 2.5) { float row = floor(vPos.y / 0.075); float uu = (vPos.x + vPos.z) / 0.2 + 0.5 * mod(row, 2.0); float m = max(step(0.88, fract(vPos.y / 0.075)), step(0.93, fract(uu))); c *= (1.0 - 0.09 * m) * (0.96 + 0.06 * h21(vec2(floor(uu), row))); }' +
    '  else if (pad < 3.5) { c *= 0.88 + 0.12 * abs(sin(vPos.x * 14.3)); c *= 1.0 - 0.08 * step(0.9, fract(vPos.z / 0.33)); }' +
    '  else if (pad < 4.5) { float n = 0.5 * h21(floor(vPos.xz * 2.0)) + 0.5 * h21(floor(vPos.xz * 9.0)); c *= 0.86 + 0.26 * n; }' +
    '  else { c *= 0.9 + 0.1 * sin(vPos.x * 38.0 + sin(vPos.z * 5.0) * 3.0 + vPos.y * 9.0); }' +
    ' }' +
    ' if (uQual.y > 0.5) {' +
    '  if (pad > 1.5 && pad < 2.5) { float hh = mod(vPos.y + 0.001, uAndarH); c *= mix(0.72, 1.0, smoothstep(0.0, 0.5, hh)) * mix(1.0, 0.9, smoothstep(uAndarH - 0.3, uAndarH, hh)); }' +
    '  if (pad > 3.5 && pad < 4.5) { float sh = 1.0; for (int i = 0; i < 16; i++) { if (float(i) >= uNPred) break; vec4 r = uPred[i]; vec2 o = uSol * uPredH[i]; vec2 lo = min(r.xy, r.xy + o); vec2 hi = max(r.zw, r.zw + o); vec2 d = max(lo - vPos.xz, vPos.xz - hi); sh = min(sh, mix(0.6, 1.0, smoothstep(-0.3, 1.5, max(d.x, d.y)))); } c *= sh; }' +
    ' }' +
    ' float f = clamp((vDist - uFaixa.x) / (uFaixa.y - uFaixa.x), 0.0, 1.0);' +
    ' if (uQual.z > 0.5) { c = mix(c, c * c * 1.25, 0.18) * vec3(1.05, 1.0, 0.93); f = f * f * (3.0 - 2.0 * f); }' +
    ' gl_FragColor = vec4(mix(c, uNeb, f * 0.85), 1.0); }';
  /* padrão de textura por categoria (CAT_NOMES): parede e parede interna = tijolo, piso e rampa = placas, telhado = telha, terreno = grama,
     porta e móvel = madeira, pilar e viga = tijolo/reboco */
  var PAD_CAT = [2, 1, 3, 0, 2, 2, 5, 0, 5, 1, 4, 2];

  var LUZ = (function () { var v = [0.42, 0.82, 0.38], n = Math.hypot(v[0], v[1], v[2]); return [v[0] / n, v[1] / n, v[2] / n]; })();
  var CAT_NOMES = ['parede', 'piso', 'telhado', 'forro', 'pilar', 'viga', 'porta', 'janela', 'movel', 'rampa', 'terreno', 'paredeInterna'];
  /* [343ª] níveis de detalhe (o mesmo arquivo "navegável" serve do 5 ao 0; o "extremo" só tem o 1 e o 0) */
  var NIVEIS = [
    'Blocos: uma caixa por prédio',
    'Extremo: só as paredes de fora, as lajes e o telhado',
    'Sem detalhe de perto: paredes de cada linha fundidas, sem vãos',
    'Perto com vãos, portas, janelas e pilares; sem móveis nem vigas',
    'Perto sem vigas e sem os móveis pequenos',
    'Completo: tudo o que o mapa simples tem'
  ];

  /* cores e formas dos dispositivos: [cor do corpo, cor do detalhe] e tamanho padrão [largura, profundidade, altura, altura da base] */
  var DISP = {
    pc: { rot: 'PC', cor: '#3d4b5c', det: '#7fd0ff', dim: [0.19, 0.42, 0.40, 0.0], icone: '🖥️' },
    notebook: { rot: 'Notebook', cor: '#59606b', det: '#7fd0ff', dim: [0.34, 0.24, 0.03, 0.74], icone: '💻' },
    monitor: { rot: 'Monitor', cor: '#1d232b', det: '#4aa3df', dim: [0.52, 0.18, 0.36, 0.74], icone: '🖥️' },
    impressora: { rot: 'Impressora', cor: '#e9e7e0', det: '#3a3f47', dim: [0.45, 0.40, 0.32, 0.74], icone: '🖨️' },
    projetor: { rot: 'Projetor', cor: '#f3f3f0', det: '#262a30', dim: [0.32, 0.25, 0.11, 2.35], icone: '📽️', teto: true },   /* [347ª] teto: ao pôr no mapa, o snap vertical padrão é logo abaixo do teto */
    rack: { rot: 'Rack', cor: '#22262c', det: '#57c26a', dim: [0.60, 0.60, 1.20, 0.0], icone: '🗄️' },
    switch: { rot: 'Switch', cor: '#2c5282', det: '#57c26a', dim: [0.44, 0.25, 0.045, 1.0], icone: '🔀' },
    roteador: { rot: 'Roteador / AP', cor: '#f0efe9', det: '#3fae5a', dim: [0.20, 0.20, 0.045, 2.5], icone: '📶', teto: true },
    servidor: { rot: 'Servidor', cor: '#2b3038', det: '#f0a030', dim: [0.44, 0.70, 0.09, 0.6], icone: '🧮' },
    nobreak: { rot: 'Nobreak', cor: '#2a2a2c', det: '#e0c040', dim: [0.15, 0.35, 0.22, 0.0], icone: '🔋' },
    telefone: { rot: 'Telefone', cor: '#34383f', det: '#c9ced6', dim: [0.20, 0.20, 0.08, 0.74], icone: '☎️' },
    camera: { rot: 'Câmera', cor: '#fafafa', det: '#20242a', dim: [0.10, 0.16, 0.10, 2.5], icone: '📷', teto: true },
    teclado: { rot: 'Teclado', cor: '#2b2f36', det: '#c9ced6', dim: [0.44, 0.14, 0.03, 0.74], icone: '⌨️' },   /* [347ª] tipos do catálogo (padrão: teclado e mouse) */
    mouse: { rot: 'Mouse', cor: '#2b2f36', det: '#9aa4b2', dim: [0.07, 0.11, 0.04, 0.74], icone: '🖱️' },
    outro: { rot: 'Outro', cor: '#c07a2c', det: '#ffe0a0', dim: [0.30, 0.30, 0.30, 0.0], icone: '📦' }
  };

  function hexRgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return [200, 200, 200]; var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  /* ---------- matrizes (coluna a coluna, como o WebGL espera) ---------- */
  function perspectiva(fovY, aspecto, perto, longe) {
    var f = 1 / Math.tan(fovY / 2), nf = 1 / (perto - longe);
    return [f / aspecto, 0, 0, 0, 0, f, 0, 0, 0, 0, (longe + perto) * nf, -1, 0, 0, 2 * longe * perto * nf, 0];
  }
  function vista(cam) { /* câmera em cam.x,y,z olhando para a direção (yaw, pitch); yaw 0 = −z, cresce para a direita (+x) */
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    var fx = sy * cp, fy = sp, fz = -cy * cp;            /* frente */
    var rx = cy, ry = 0, rz = sy;                        /* direita */
    var ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx; /* cima = direita × frente */
    return [rx, ux, -fx, 0, ry, uy, -fy, 0, rz, uz, -fz, 0,
      -(rx * cam.x + ry * cam.y + rz * cam.z), -(ux * cam.x + uy * cam.y + uz * cam.z), (fx * cam.x + fy * cam.y + fz * cam.z), 1];
  }
  function mult(a, b) { /* a × b */
    var o = new Array(16), i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
    return o;
  }
  function planos(m) { /* 6 planos da vista a partir de MVP: [a,b,c,d] com a·x+b·y+c·z+d >= 0 dentro */
    var p = [], l = function (i) { return [m[i], m[4 + i], m[8 + i], m[12 + i]]; }, r3 = l(3), k, s, q;
    for (k = 0; k < 3; k++) { q = l(k); for (s = -1; s <= 1; s += 2) p.push([r3[0] + s * q[0], r3[1] + s * q[1], r3[2] + s * q[2], r3[3] + s * q[3]]); }
    return p;
  }
  function caixaNaVista(pl, x0, y0, z0, x1, y1, z1) {
    for (var i = 0; i < 6; i++) { var p = pl[i]; if (p[0] * (p[0] > 0 ? x1 : x0) + p[1] * (p[1] > 0 ? y1 : y0) + p[2] * (p[2] > 0 ? z1 : z0) + p[3] < 0) return false; }
    return true;
  }

  /* ---------- malha de caixas: 36 vértices por caixa, 16 bytes por vértice (xyz float + rgba byte), cor já sombreada ---------- */
  var FACES = [ /* [cantos (índices 0..7), normal local] — cantos: bit0 = +u, bit1 = +y, bit2 = +v */
    [[2, 6, 7, 3], [0, 1, 0]], [[0, 1, 5, 4], [0, -1, 0]], [[1, 3, 7, 5], [1, 0, 0]], [[0, 4, 6, 2], [-1, 0, 0]], [[4, 5, 7, 6], [0, 0, 1]], [[0, 2, 3, 1], [0, 0, -1]]
  ];
  function Montador(n) { this.buf = new ArrayBuffer(n * 36 * 16); this.f = new Float32Array(this.buf); this.b = new Uint8Array(this.buf); this.v = 0; this.cap = n * 36; }
  Montador.prototype.caixa = function (x, y, z, w, h, d, a, rgb, inc, semBase, pad) {
    if (this.v + 36 > this.cap) return;
    var ca = Math.cos(a), sa = Math.sin(a), hw = w / 2, hd = d / 2, P = [], i, k;
    for (i = 0; i < 8; i++) {
      var lu = (i & 1) ? hw : -hw, lv = (i & 4) ? hd : -hd, py = y + ((i & 2) ? h : 0);
      if (inc) py += inc * (lv / d + 0.5);
      P.push([x + lu * ca - lv * sa, py, z + lu * sa + lv * ca]);
    }
    for (k = 0; k < 6; k++) {
      if (semBase && k === 1) continue;
      var F = FACES[k], n = F[1], nx = n[0] * ca - n[2] * sa, nz = n[0] * sa + n[2] * ca, ny = n[1];
      var luz = Math.max(0, nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]), s = k === 1 ? 0.5 : 0.58 + 0.42 * luz;
      var r = Math.min(255, rgb[0] * s), g = Math.min(255, rgb[1] * s), bl = Math.min(255, rgb[2] * s);
      var q = F[0], ordem = [q[0], q[1], q[2], q[0], q[2], q[3]];
      for (i = 0; i < 6; i++) { var p = P[ordem[i]], o = this.v * 4, ob = this.v * 16 + 12; this.f[o] = p[0]; this.f[o + 1] = p[1]; this.f[o + 2] = p[2]; this.b[ob] = r; this.b[ob + 1] = g; this.b[ob + 2] = bl; this.b[ob + 3] = pad ? pad * 20 : 255; this.v++; }
    }
  };

  /* ---------- o visualizador ---------- */
  function Visualizador(canvas, opc) {
    opc = opc || {};
    this.canvas = canvas; this.opc = opc;
    this.cam = { x: 0, y: 1.65, z: 8, yaw: 0, pitch: -0.1 };
    this.modo = 'andar'; this.andarY = 0; this.alturaOlho = 1.65; this.alturaPlanta = 45;
    this.raio = 20; this.catVisivel = {}; this.mostrarDisp = true;
    this.predios = []; this.disp = []; this.malhasDisp = null; this.sel = null; this.mapa = null;
    this.estat = { quadros: 0, fps: 0, chamadas: 0, triangulos: 0, celulasPerto: 0, celulasLonge: 0, msQuadro: 0 };
    this._sujo = true; this._teclas = {}; this._anim = null; this._ult = 0; this._hist = [];
    this.aoSelecionar = null; this.aoClicarChao = null; this.aoQuadro = null; this.pegarChao = false;
    this._gl();
    if (!opc.semControles) this._controles();
    var eu = this; this._laco = function (t) { eu._quadro(t); }; raiz.requestAnimationFrame(this._laco);
  }
  var V = Visualizador.prototype;

  V._gl = function () {
    var c = this.canvas, gl = c.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || c.getContext('experimental-webgl');
    this.gl = gl; if (!gl) { this.semWebGL = true; return; }
    var sh = function (tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); this.prog = p;
    this.loc = { aPos: gl.getAttribLocation(p, 'aPos'), aCor: gl.getAttribLocation(p, 'aCor'), uMVP: gl.getUniformLocation(p, 'uMVP'), uNeb: gl.getUniformLocation(p, 'uNeb'), uFaixa: gl.getUniformLocation(p, 'uFaixa'), uCorte: gl.getUniformLocation(p, 'uCorte'), uBrilho: gl.getUniformLocation(p, 'uBrilho'), uQual: gl.getUniformLocation(p, 'uQual'), uSol: gl.getUniformLocation(p, 'uSol'), uAndarH: gl.getUniformLocation(p, 'uAndarH'), uPred: gl.getUniformLocation(p, 'uPred'), uPredH: gl.getUniformLocation(p, 'uPredH'), uNPred: gl.getUniformLocation(p, 'uNPred') };
    gl.enableVertexAttribArray(this.loc.aPos); gl.enableVertexAttribArray(this.loc.aCor);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    this.ceu = [0.74, 0.83, 0.92];
    var eu = this;
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    c.addEventListener('webglcontextrestored', function () { eu._gl(); eu._refazerTudo(); });
  };
  V._malha = function (lista, cores, filtro) { /* lista de caixas codificadas → { buf, n } */
    var gl = this.gl, m = new Montador(lista.length), i;
    for (i = 0; i < lista.length; i++) { var b = lista[i]; if (filtro && !filtro(b)) continue; m.caixa(b[0], b[1], b[2], b[3], b[4], b[5], b[6], cores[b[7]] || [200, 200, 200], b[9] || 0, b[1] < 0.02 && !b[9], PAD_CAT[b[8]] || 0); }
    if (!m.v) return { buf: null, n: 0 };
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(m.buf, 0, m.v * 16), gl.STATIC_DRAW);
    return { buf: buf, n: m.v };
  };
  V._soltar = function (m) { if (m && m.buf && this.gl) this.gl.deleteBuffer(m.buf); };

  /* ----- mapa ----- */
  V.definirMapa = function (ms, manterCamera) {
    var eu = this, gl = this.gl;
    this.predios.forEach(function (p) { eu._soltar(p.mLonge); eu._soltar(p.mBloco); p.celulas.forEach(function (c) { eu._soltar(c.mLonge); eu._soltar(c.mPerto); }); });
    this._soltar(this.mChao); this.mChao = null;
    this.mapa = ms; this.predios = [];
    if (!ms || !gl) { this._sujo = true; return; }
    this.cores = (ms.cores || []).map(hexRgb);
    this.raio = ms.raioDetalhe > 0 ? ms.raioDetalhe : 0;
    (ms.predios || []).forEach(function (p) {
      eu.predios.push({ id: p.id, nome: p.nome, lim: p.lim, andares: p.andares || [{ nome: 'Térreo', y: 0 }], temParede: (p.celulas || []).some(function (c) { return (c.longe || []).some(function (x) { return x[8] === 0 || x[8] === 11; }); }), celulas: (p.celulas || []).map(function (c) { return { lim: c.lim, longe: c.longe || [], perto: c.perto || null, mLonge: null, mPerto: null, nivel: 0 }; }) });
    });
    var L = ms.limites || { minX: -20, minZ: -20, maxX: 20, maxZ: 20, maxY: 6 }, mg = 80;
    var ch = new Montador(1); ch.caixa((L.minX + L.maxX) / 2, -0.25, (L.minZ + L.maxZ) / 2, L.maxX - L.minX + 2 * mg, 0.2, L.maxZ - L.minZ + 2 * mg, 0, [126, 140, 112], 0, true, 4);
    /* [362ª, J] qualidade do mapa e os prédios para a sombra no chão */
    var Q = ms.qualidade || {}; this.qualidade = [Q.texturas ? 1 : 0, Q.sombras ? 1 : 0, Q.efeitos ? 1 : 0]; this.andarH = +ms.alturaPiso > 0 ? +ms.alturaPiso : 2.8;
    var pr = new Float32Array(64), ph = new Float32Array(16), np = 0; (ms.predios || []).forEach(function (q) { if (np >= 16 || !q.lim) return; pr[np * 4] = q.lim[0]; pr[np * 4 + 1] = q.lim[1]; pr[np * 4 + 2] = q.lim[2]; pr[np * 4 + 3] = q.lim[3]; ph[np] = Math.max(0.5, +q.lim[4] || 3); np++; }); this._pred = pr; this._predH = ph; this._nPred = np;
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(ch.buf, 0, ch.v * 16), gl.STATIC_DRAW); this.mChao = { buf: buf, n: ch.v };
    if (!manterCamera) {
      if (ms.camera && isFinite(ms.camera.x)) { this.cam = { x: ms.camera.x, y: ms.camera.y || 1.65, z: ms.camera.z, yaw: isFinite(ms.camera.yaw) ? ms.camera.yaw : 0, pitch: isFinite(ms.camera.pitch) ? Math.max(-1.5, Math.min(1.5, ms.camera.pitch)) : -0.05 }; this.modo = ms.camera.modo === 'voar' ? 'voar' : 'andar';   /* [344ª] o app manda também para onde a câmera olha */ this.andarY = Math.max(0, this.cam.y - this.alturaOlho); }
      else this.verTudo();
    }
    this._sujo = true;
  };
  V._refazerTudo = function () { var ms = this.mapa, d = this.disp; this.predios = []; this.mChao = null; this.malhasDisp = null; this.definirMapa(ms, true); this.definirDispositivos(d); };
  V.verTudo = function () {
    var L = (this.mapa && this.mapa.limites) || { minX: -20, minZ: -20, maxX: 20, maxZ: 20, maxY: 6 }, cx = (L.minX + L.maxX) / 2, cz = (L.minZ + L.maxZ) / 2, t = Math.max(L.maxX - L.minX, L.maxZ - L.minZ);
    this.modo = 'voar'; this.cam = { x: cx, y: Math.max(25, t * 0.55), z: cz + t * 0.75, yaw: 0, pitch: -0.62 }; this._sujo = true;
  };

  /* ----- dispositivos ----- */
  V.definirDispositivos = function (lista) {
    this.disp = lista || []; var eu = this;
    if (this.malhasDisp) this.malhasDisp.forEach(function (g) { eu._soltar(g.mLonge); eu._soltar(g.mPerto); });
    this.malhasDisp = null; this._sujo = true;
  };
  V.dimDisp = function (d) {
    var T = DISP[d.tipo] || DISP.outro;
    return { l: d.l > 0 ? d.l : T.dim[0], p: d.p > 0 ? d.p : T.dim[1], a: d.a > 0 ? d.a : T.dim[2], T: T };
  };
  V._montarDisp = function () {
    var gl = this.gl, grupos = {}, cel = 20, eu = this;
    this.disp.forEach(function (d) {
      if (!isFinite(d.x) || !isFinite(d.z)) return;
      var k = Math.floor(d.x / cel) + '_' + Math.floor(d.z / cel), g = grupos[k] = grupos[k] || { itens: [], lim: [Infinity, Infinity, -Infinity, -Infinity, 0] };
      g.itens.push(d); g.lim[0] = Math.min(g.lim[0], d.x - 1); g.lim[1] = Math.min(g.lim[1], d.z - 1); g.lim[2] = Math.max(g.lim[2], d.x + 1); g.lim[3] = Math.max(g.lim[3], d.z + 1); g.lim[4] = Math.max(g.lim[4], (d.y || 0) + 3);
    });
    this.malhasDisp = Object.keys(grupos).map(function (k) {
      var g = grupos[k], mL = new Montador(g.itens.length), mP = new Montador(g.itens.length * 3);
      g.itens.forEach(function (d) {
        var D = eu.dimDisp(d), c = hexRgb(D.T.cor), det = hexRgb(D.T.det), a = d.ang || 0, y = d.y || 0;
        mL.caixa(d.x, y, d.z, D.l, D.a, D.p, a, c, 0, false);
        mP.caixa(d.x, y, d.z, D.l, D.a, D.p, a, c, 0, false);
        /* detalhe de perto: faixa da frente (tela, painel, luzes) e, no PC, o monitor ao lado */
        var ca = Math.cos(a), sa = Math.sin(a), fr = D.p / 2 + 0.006;
        mP.caixa(d.x - fr * sa, y + D.a * 0.25, d.z + fr * ca, D.l * 0.8, D.a * 0.5, 0.012, a, det, 0, false);
        if (d.tipo === 'pc') mP.caixa(d.x + (D.l / 2 + 0.3) * ca, y + 0.05, d.z + (D.l / 2 + 0.3) * sa, 0.5, 0.34, 0.04, a, [24, 28, 34], 0, false);
      });
      var faz = function (m) { if (!m.v) return { buf: null, n: 0 }; var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(m.buf, 0, m.v * 16), gl.STATIC_DRAW); return { buf: b, n: m.v }; };
      return { lim: g.lim, mLonge: faz(mL), mPerto: faz(mP), nivel: 0 };
    });
  };
  V.selecionar = function (d, silencioso) { this.sel = d || null; this._selAte = raiz.performance.now() + 3500; this._sujo = true; if (!silencioso && this.aoSelecionar) this.aoSelecionar(this.sel); };

  /* ----- câmera ----- */
  V.definirModo = function (m) {
    if (m === this.modo) return;
    if (m === 'planta') { this._antesPlanta = { y: this.cam.y, pitch: this.cam.pitch }; this.cam.yaw = 0; this._anim = null; this.cam.pitch = -Math.PI / 2 + 0.001; this.cam.y = this.andarY + this.alturaPlanta; }
    else if (this.modo === 'planta') { this.cam.pitch = -0.15; this.cam.y = this.andarY + (m === 'andar' ? this.alturaOlho : 12); }
    if (m === 'andar') this.cam.y = this.andarY + this.alturaOlho;
    this.modo = m; this._sujo = true;
  };
  V.definirAndar = function (y) { this.andarY = y; if (this.modo === 'andar') this.cam.y = y + this.alturaOlho; if (this.modo === 'planta') this.cam.y = y + this.alturaPlanta; this._sujo = true; };
  V.andaresAqui = function () { /* andares do prédio sob a câmera (ou do mais próximo) */
    var c = this.cam, melhor = null, dm = Infinity;
    this.predios.forEach(function (p) { var dx = Math.max(p.lim[0] - c.x, 0, c.x - p.lim[2]), dz = Math.max(p.lim[1] - c.z, 0, c.z - p.lim[3]), d = Math.hypot(dx, dz); if (d < dm) { dm = d; melhor = p; } });
    return melhor ? { predio: melhor, andares: melhor.andares, dist: dm } : { predio: null, andares: [{ nome: 'Térreo', y: 0 }], dist: Infinity };
  };
  /* há parede ou porta entre A e B? (segmento × caixa orientada, só nas células por onde o segmento passa) */
  V.caminhoLivre = function (ax, ay, az, bx, by, bz) {
    var x0 = Math.min(ax, bx) - 0.3, x1 = Math.max(ax, bx) + 0.3, z0 = Math.min(az, bz) - 0.3, z1 = Math.max(az, bz) + 0.3, livre = true;
    this.predios.forEach(function (p) {
      if (!livre || x1 < p.lim[0] || x0 > p.lim[2] || z1 < p.lim[1] || z0 > p.lim[3]) return;
      p.celulas.forEach(function (ce) {
        if (!livre) return; var L = ce.lim; if (x1 < L[0] || x0 > L[2] || z1 < L[1] || z0 > L[3]) return;
        var lista = ce.perto && ce.perto.length ? ce.perto : ce.longe, i, k;
        for (i = 0; i < lista.length && livre; i++) {
          var b = lista[i]; if (b[8] !== 0 && b[8] !== 6) continue;
          var ca = Math.cos(b[6]), sa = Math.sin(b[6]), ox = ax - b[0], oz = az - b[2], dx = bx - ax, dz = bz - az;
          var o = [ox * ca + oz * sa, ay - (b[1] + b[4] / 2), -ox * sa + oz * ca], d = [dx * ca + dz * sa, by - ay, -dx * sa + dz * ca], m = [b[3] / 2, b[4] / 2, b[5] / 2], t0 = 0, t1 = 1, fora = false;
          for (k = 0; k < 3 && !fora; k++) { if (Math.abs(d[k]) < 1e-9) { if (Math.abs(o[k]) > m[k]) fora = true; continue; } var a1 = (-m[k] - o[k]) / d[k], a2 = (m[k] - o[k]) / d[k]; if (a1 > a2) { var tr = a1; a1 = a2; a2 = tr; } t0 = Math.max(t0, a1); t1 = Math.min(t1, a2); if (t0 > t1) fora = true; }
          if (!fora) livre = false;
        }
      });
    });
    return livre;
  };
  /* de (tx,ty,tz), na direção unitária (dx,dy,dz): distância até a primeira caixa (qualquer categoria: parede, piso, forro, telhado, pilar,
   * viga, porta, janela, móvel), até `max`. Caixas que contêm o próprio ponto de partida não contam (a mesa sob o PC, por exemplo). */
  V.alcanceLivre = function (tx, ty, tz, dx, dy, dz, max) {
    var ex = tx + dx * max, ez = tz + dz * max, x0 = Math.min(tx, ex) - 0.4, x1 = Math.max(tx, ex) + 0.4, z0 = Math.min(tz, ez) - 0.4, z1 = Math.max(tz, ez) + 0.4, melhor = max;
    this.predios.forEach(function (p) {
      if (x1 < p.lim[0] || x0 > p.lim[2] || z1 < p.lim[1] || z0 > p.lim[3]) return;
      p.celulas.forEach(function (ce) {
        var L = ce.lim; if (x1 < L[0] - 6 || x0 > L[2] + 6 || z1 < L[1] - 6 || z0 > L[3] + 6) return; /* folga: caixas compridas ficam na célula do centro */
        var lista = ce.perto && ce.perto.length ? ce.perto : ce.longe, i, k;
        for (i = 0; i < lista.length; i++) {
          var b = lista[i]; if (b[9]) continue;
          var ca = Math.cos(b[6]), sa = Math.sin(b[6]), ox = tx - b[0], oz = tz - b[2];
          var o = [ox * ca + oz * sa, ty - (b[1] + b[4] / 2), -ox * sa + oz * ca], d = [dx * ca + dz * sa, dy, -dx * sa + dz * ca], m = [b[3] / 2, b[4] / 2, b[5] / 2];
          if (Math.abs(o[0]) <= m[0] + 0.01 && Math.abs(o[1]) <= m[1] + 0.01 && Math.abs(o[2]) <= m[2] + 0.01) continue; /* o ponto está dentro/encostado: não é obstáculo */
          var t0 = 0, t1 = melhor, fora = false;
          for (k = 0; k < 3 && !fora; k++) { if (Math.abs(d[k]) < 1e-9) { if (Math.abs(o[k]) > m[k]) fora = true; continue; } var a1 = (-m[k] - o[k]) / d[k], a2 = (m[k] - o[k]) / d[k]; if (a1 > a2) { var tr = a1; a1 = a2; a2 = tr; } t0 = Math.max(t0, a1); t1 = Math.min(t1, a2); if (t0 > t1) fora = true; }
          if (!fora && t0 < melhor) melhor = t0;
        }
      });
    });
    return melhor;
  };
  /* [343ª] "quando se clica em um dispositivo na lista, na câmera não deve ter uma parede ou piso ou teto na frente": do alvo saem raios em 16
   * direções, para 6 distâncias e as alturas possíveis; vale a posição mais afastada de onde o alvo é visto SEM nenhuma caixa no meio e com
   * 22 cm de folga atrás da câmera (para ela não ficar colada/dentro de uma parede). Se nenhuma servir, a câmera pára logo antes do obstáculo. */
  V.melhorVista = function (x, y, z, andarY, modo) {
    var c = this.cam, px = c.x - x, pz = c.z - z, pd = Math.hypot(px, pz), base = pd > 0.3 ? Math.atan2(pz, px) : 0, FOLGA = 0.22;
    var alturas = modo === 'andar' ? [andarY + this.alturaOlho] : [y + 1.1, andarY + this.alturaOlho, y + 0.45, y + 1.8], dists = [2.6, 2.0, 1.5, 1.1, 0.8, 0.55], melhor = null, reserva = null, ia, ih, id;
    for (ia = 0; ia < 16; ia++) {
      var desvio = Math.ceil(ia / 2) * (Math.PI / 8) * (ia % 2 ? 1 : -1), ang = base + desvio, ex = Math.cos(ang), ez = Math.sin(ang);
      for (ih = 0; ih < alturas.length; ih++) for (id = 0; id < dists.length; id++) {
        var D = dists[id], cy = alturas[ih], vx = ex * D, vy = cy - y, vz = ez * D, len = Math.hypot(vx, vy, vz); if (len < 0.3) continue;
        var L = this.alcanceLivre(x, y, z, vx / len, vy / len, vz / len, len + FOLGA + 0.05), nota = D - Math.abs(desvio) * 0.22 - ih * 0.3;
        if (L >= len + FOLGA) { if (!melhor || nota > melhor.nota) melhor = { x: x + vx, y: cy, z: z + vz, nota: nota, dist: D }; break; } /* a maior distância livre desta direção */
        if (!reserva || L > reserva.L) reserva = { L: L, ux: vx / len, uy: vy / len, uz: vz / len };
      }
    }
    if (melhor) return melhor;
    if (reserva) { var r = Math.max(0.3, reserva.L - FOLGA); return { x: x + reserva.ux * r, y: y + reserva.uy * r, z: z + reserva.uz * r, dist: r, apertado: true }; }
    return { x: x + 1.5, y: andarY + this.alturaOlho, z: z, dist: 1.5, apertado: true };
  };
  V.irPara = function (x, y, z, opc) { /* voa até perto do ponto e olha para ele */
    opc = opc || {}; var c = this.cam, alvo;
    if (this.modo === 'planta') { this.andarY = opc.andarY != null ? opc.andarY : this.andarY; alvo = { x: x, y: this.andarY + Math.min(this.alturaPlanta, opc.altura || 14), z: z, yaw: c.yaw, pitch: c.pitch }; this.alturaPlanta = alvo.y - this.andarY; }
    else {
      if (opc.andarY != null) this.andarY = opc.andarY;
      if (this.corteAndar != null && opc.andarY != null) this.corteAndar = opc.andarY;
      var v = this.melhorVista(x, y, z, this.andarY, this.modo);
      if (v.apertado && this.modo === 'andar' && Math.abs(v.y - (this.andarY + this.alturaOlho)) > 0.05) this.modo = 'voar'; /* canto apertado: só dá para ver de outra altura */
      var hx = x - v.x, hz = z - v.z, hd = Math.hypot(hx, hz) || 0.001;
      alvo = { x: v.x, y: v.y, z: v.z, yaw: Math.atan2(hx, -hz), pitch: Math.max(-1.45, Math.min(1.45, Math.atan2(y - v.y, hd))) };
    }
    var dy = alvo.yaw - c.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; alvo.yaw = c.yaw + dy;
    this._anim = { de: { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch }, para: alvo, t: 0, dur: Math.min(1.6, 0.45 + Math.hypot(alvo.x - c.x, alvo.z - c.z) / 90) };
    this._sujo = true;
  };
  V.irParaDispositivo = function (d) {
    if (!d || !isFinite(d.x)) return;
    var an = null, melhor = null; this.predios.forEach(function (p) { if (d.x >= p.lim[0] - 1 && d.x <= p.lim[2] + 1 && d.z >= p.lim[1] - 1 && d.z <= p.lim[3] + 1) melhor = p; });
    if (melhor) melhor.andares.forEach(function (a) { if ((d.y || 0) >= a.y - 0.3) an = a; });
    this.irPara(d.x, (d.y || 0) + this.dimDisp(d).a * 0.6, d.z, { andarY: an ? an.y : 0 });
  };


  /* ----- controles ----- */
  V._controles = function () {
    var eu = this, c = this.canvas, arr = null, moveu = 0;
    c.tabIndex = 0; c.style.outline = 'none'; c.style.touchAction = 'none';
    c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* [363ª] "O 'Modo simples' deve proporcionar uma opção de mesma sistemática do mouse como no 'Ver em 3D' e movimentação (ou seja, o
       apontamento da câmera com o cursor e clique nos objetos)" — com eu.mira363 ligado (o app manda { cz342: 'mira', on }): clicar no
       quadro trava o cursor (como o Ver em 3D); mover o mouse vira a câmera, a mira fica no centro e o clique seleciona o que está na mira;
       W/A/S/D andam; Esc solta o cursor. Desligado: o arrastar de sempre. */
    var travado = function () { var d = c.ownerDocument; return d.pointerLockElement === c; };
    c.ownerDocument.addEventListener('pointerlockchange', function () { var m = c.parentNode && c.parentNode.querySelector('.mira363'); if (m) m.style.display = travado() ? '' : 'none'; eu._sujo = true; });
    c.addEventListener('mousemove', function (e) { if (!eu.mira363 || !travado() || eu.modo === 'planta') return; var cam = eu.cam; eu._anim = null; cam.yaw += (e.movementX || 0) * 0.0025; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch - (e.movementY || 0) * 0.0025)); eu._sujo = true; });
    /* [375ª H] "Ao manter o botão do meio do mouse pressionado, deve ficar 1/10 da velocidade normal, assim como é no 'Ver em 3D'." — vale para
       andar, voar, a planta e a roda; com o meio pressionado, mover o mouse continua virando a câmera (deslocar é com o direito ou Shift) */
    var meio = function (e) { var m = !!(e.buttons & 4); if (m !== !!eu._meio) { eu._meio = m; eu._sujo = true; } };
    ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup'].forEach(function (n) { c.ownerDocument.addEventListener(n, meio, true); });
    c.addEventListener('mousedown', function (e) { if (e.button === 1) e.preventDefault(); }); c.addEventListener('auxclick', function (e) { if (e.button === 1) e.preventDefault(); });
    c.addEventListener('pointerdown', function (e) {
      if (eu.mira363 && eu.modo !== 'planta' && e.pointerType === 'mouse') {
        if (!travado()) { try { c.focus(); var pr = c.requestPointerLock && c.requestPointerLock(); if (pr && pr.catch) pr.catch(function () { /* ok */ }); } catch (x) { /* ok */ } if (!c.parentNode.querySelector('.mira363')) { var mi = c.ownerDocument.createElement('div'); mi.className = 'mira363'; mi.style.cssText = 'position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;pointer-events:none;z-index:5;display:none;background:radial-gradient(circle,#fff 0 1.5px,transparent 2px),linear-gradient(#fff,#fff) center/2px 14px no-repeat,linear-gradient(#fff,#fff) center/14px 2px no-repeat;mix-blend-mode:difference'; if (getComputedStyle(c.parentNode).position === 'static') c.parentNode.style.position = 'relative'; c.parentNode.appendChild(mi); } e.preventDefault(); return; }
        if (e.button === 0) { var r = c.getBoundingClientRect(); eu._clique({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); e.preventDefault(); return; }
      }
      c.focus(); try { c.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } arr = { x: e.clientX, y: e.clientY, bt: e.button, id: e.pointerId }; moveu = 0; });
    c.addEventListener('pointermove', function (e) {
      if (eu.pegarChao) { var rr = c.getBoundingClientRect(); eu._raioUlt = [e.clientX - rr.left, e.clientY - rr.top]; try { eu._raioNaTela(eu._raioUlt[0], eu._raioUlt[1]); } catch (x) { /* ok */ } } else if (eu._cvRaio && eu._cvRaio.style.display !== 'none') eu._raioNaTela(null);   /* [347ª] raio do Pôr no mapa */
      if (!arr || arr.id !== e.pointerId) return;
      var dx = e.clientX - arr.x, dy = e.clientY - arr.y; arr.x = e.clientX; arr.y = e.clientY; moveu += Math.abs(dx) + Math.abs(dy);
      var cam = eu.cam; eu._anim = null;
      if (eu.modo === 'planta') { var k = (cam.y - eu.andarY) * 0.0021 * (900 / Math.max(300, c.clientHeight)); cam.x -= (dx * Math.cos(cam.yaw) - dy * Math.sin(cam.yaw)) * k; cam.z -= (dx * Math.sin(cam.yaw) + dy * Math.cos(cam.yaw)) * k; }
      else if (arr.bt === 2 || e.shiftKey) { var v = Math.max(0.01, (eu.modo === 'andar' ? 0.012 : 0.03 + cam.y * 0.002)); cam.x -= dx * Math.cos(cam.yaw) * v; cam.z -= dx * Math.sin(cam.yaw) * v; if (eu.modo === 'voar') cam.y = Math.max(0.3, cam.y + dy * v); }
      else { cam.yaw += dx * 0.0042; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch - dy * 0.0042)); }
      eu._sujo = true;
    });
    var solta = function (e) {
      if (!arr || arr.id !== e.pointerId) return; var eraClique = moveu < 6 && arr.bt === 0; arr = null;
      if (eraClique) eu._clique(e);
    };
    c.addEventListener('pointerup', solta); c.addEventListener('pointercancel', function () { arr = null; });
    c.addEventListener('wheel', function (e) {
      if (eu.pegarChao && eu._snapCands && eu._snapCands.length > 1) { e.preventDefault(); e.stopPropagation(); eu._snapIdx = Math.max(0, Math.min(eu._snapCands.length - 1, (eu._snapIdx || 0) + (e.deltaY < 0 ? 1 : -1))); eu._snapManual = eu._snapIdx; if (eu._raioUlt) eu._raioNaTela(eu._raioUlt[0], eu._raioUlt[1]); return; }   /* [347ª] snap vertical */
      e.preventDefault(); var cam = eu.cam, s = (e.deltaY > 0 ? 1 : -1) * (e.shiftKey ? 3 : 1) * (eu._meio ? 0.1 : 1); eu._anim = null;
      if (eu.modo === 'planta') { eu.alturaPlanta = Math.max(4, Math.min(600, eu.alturaPlanta * Math.pow(1.15, (s > 0 ? 1 : -1) * (eu._meio ? 0.1 : 1)))); cam.y = eu.andarY + eu.alturaPlanta; }
      else { var p = eu.modo === 'andar' ? 1.2 : Math.max(1.5, cam.y * 0.12), cp = eu.modo === 'andar' ? 1 : Math.cos(cam.pitch); cam.x -= Math.sin(cam.yaw) * cp * p * s; cam.z += Math.cos(cam.yaw) * cp * p * s; if (eu.modo === 'voar') cam.y = Math.max(0.3, cam.y - Math.sin(cam.pitch) * p * s); }
      eu._sujo = true;
    }, { passive: false });
    c.addEventListener('keydown', function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['w', 'a', 's', 'd', 'q', 'e', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Shift', 'PageUp', 'PageDown', ' '].indexOf(k) >= 0) { eu._teclas[k] = true; eu._sujo = true; e.preventDefault(); }
    });
    c.addEventListener('keyup', function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; delete eu._teclas[k]; });
    c.addEventListener('blur', function () { eu._teclas = {}; eu._meio = false; });
    if (raiz.ResizeObserver) new raiz.ResizeObserver(function () { eu._sujo = true; }).observe(c); else raiz.addEventListener('resize', function () { eu._sujo = true; });
  };
  V._raio = function (px, py) { /* raio do olho pelo pixel (em CSS px) */
    var c = this.canvas, cam = this.cam, w = c.clientWidth, h = c.clientHeight, t = Math.tan(this.fov / 2), nx = (2 * px / w - 1) * t * (w / h), ny = (1 - 2 * py / h) * t;
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    var f = [sy * cp, sp, -cy * cp], r = [cy, 0, sy], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    var d = [f[0] + r[0] * nx + u[0] * ny, f[1] + r[1] * nx + u[1] * ny, f[2] + r[2] * nx + u[2] * ny], n = Math.hypot(d[0], d[1], d[2]);
    return { o: [cam.x, cam.y, cam.z], d: [d[0] / n, d[1] / n, d[2] / n] };
  };
  V.dispositivoNoPixel = function (px, py) {
    var R = this._raio(px, py), melhor = null, tm = Infinity, eu = this, corte = this._corteY();
    this.disp.forEach(function (d) {
      if (!isFinite(d.x) || (d.y || 0) > corte) return;
      var D = eu.dimDisp(d), a = d.ang || 0, ca = Math.cos(a), sa = Math.sin(a), f = 0.06 + Math.min(0.25, Math.hypot(d.x - R.o[0], d.z - R.o[2]) * 0.006);
      var ox = R.o[0] - d.x, oz = R.o[2] - d.z, o = [ox * ca + oz * sa, R.o[1] - (d.y || 0) - D.a / 2, -ox * sa + oz * ca], dd = [R.d[0] * ca + R.d[2] * sa, R.d[1], -R.d[0] * sa + R.d[2] * ca];
      var m = [D.l / 2 + f, D.a / 2 + f, D.p / 2 + f], t0 = 0, t1 = Infinity, i;
      for (i = 0; i < 3; i++) { if (Math.abs(dd[i]) < 1e-9) { if (Math.abs(o[i]) > m[i]) return; continue; } var a1 = (-m[i] - o[i]) / dd[i], a2 = (m[i] - o[i]) / dd[i]; if (a1 > a2) { var x = a1; a1 = a2; a2 = x; } t0 = Math.max(t0, a1); t1 = Math.min(t1, a2); if (t0 > t1) return; }
      if (t0 < tm) { tm = t0; melhor = d; }
    });
    return melhor;
  };
  V.pontoNoChao = function (px, py, y) { var R = this._raio(px, py); if (Math.abs(R.d[1]) < 1e-6) return null; var t = (y - R.o[1]) / R.d[1]; if (t <= 0) return null; return { x: R.o[0] + R.d[0] * t, y: y, z: R.o[2] + R.d[2] * t }; };
  /* [347ª] "na aba 'Dispositivos', ao clicar no botão '+ Novo' para adicionar um novo dispositivo, deve aparecer o raio do raycaster. E o raio
   * do raycaster deve bater em cima de superfícies como os objetos que estão na cena. [...] apontei para a parte de cima de uma mesa e o
   * dispositivo acabou sendo posto no nível do piso, mais atrás" — o clique só cortava o plano horizontal do andar (pontoNoChao): o raio passava
   * pela mesa e o ponto ia para o chão, atrás dela. Agora o raio é testado contra as CAIXAS do mapa (móveis, pisos, paredes, pilares…; as que
   * estão acima do corte da planta/andar não contam) e vale a 1ª superfície acertada — no tampo da mesa, o dispositivo fica em cima dela. Sem
   * caixa no caminho, vale o chão do andar como antes. Enquanto o "Pôr no mapa" está ativo, o raio aparece na tela (linha do pé da tela até o
   * ponto, anel no ponto e o que foi acertado). */
  V.pontoNaSuperficie = function (px, py) {
    var R = this._raio(px, py), corte = this._corteY(), melhor = null, tm = Infinity, o = R.o, d = R.d, eu = this;
    this.predios.forEach(function (p) {
      p.celulas.forEach(function (ce) {
        var L = ce.lim, t0 = 0, t1 = 1e5, lo = [L[0], -1, L[1]], hi = [L[2], L[4] + 0.5, L[3]], ax = [0, 1, 2], oo = [o[0], o[1], o[2]], dd = [d[0], d[1], d[2]], fora = false;
        ax.forEach(function (k) { if (fora) return; var lk = k === 1 ? lo[1] : lo[k === 0 ? 0 : 2], hk = k === 1 ? hi[1] : hi[k === 0 ? 0 : 2];
          if (Math.abs(dd[k]) < 1e-9) { if (oo[k] < lk || oo[k] > hk) fora = true; return; } var a1 = (lk - oo[k]) / dd[k], a2 = (hk - oo[k]) / dd[k]; if (a1 > a2) { var x = a1; a1 = a2; a2 = x; } t0 = Math.max(t0, a1); t1 = Math.min(t1, a2); if (t0 > t1) fora = true; });
        if (fora || t0 > tm) return;
        var lista = ce.perto && ce.perto.length ? ce.perto : ce.longe;
        for (var i = 0; i < lista.length; i++) {
          var b = lista[i], cat = b[8]; if (cat === 2 || cat === 3 || cat === 7 || !eu.catVisivelCat(cat)) continue; if (b[1] >= corte) continue;
          var ca = Math.cos(b[6]), sa = Math.sin(b[6]), ox = o[0] - b[0], oz = o[2] - b[2];
          var lo2 = [ox * ca + oz * sa, o[1] - (b[1] + b[4] / 2), -ox * sa + oz * ca], ld = [d[0] * ca + d[2] * sa, d[1], -d[0] * sa + d[2] * ca], m = [b[3] / 2, b[4] / 2, b[5] / 2], a0 = 0, a9 = Infinity, eixo = -1, sinal = 1, sai = false;
          for (var k = 0; k < 3 && !sai; k++) { if (Math.abs(ld[k]) < 1e-9) { if (Math.abs(lo2[k]) > m[k]) sai = true; continue; } var q1 = (-m[k] - lo2[k]) / ld[k], q2 = (m[k] - lo2[k]) / ld[k], sg = -1; if (q1 > q2) { var tq = q1; q1 = q2; q2 = tq; sg = 1; } if (q1 > a0) { a0 = q1; eixo = k; sinal = sg; } a9 = Math.min(a9, q2); if (a0 > a9) sai = true; }
          if (sai || a0 <= 0.02 || a0 >= tm) continue;
          var n = [0, 0, 0]; if (eixo === 1) n = [0, sinal > 0 ? 1 : -1, 0]; else if (eixo === 0) n = [sinal * ca, 0, sinal * sa]; else if (eixo === 2) n = [-sinal * sa, 0, sinal * ca];
          if (eixo === 1) n[1] = ld[1] < 0 ? 1 : -1;
          tm = a0; melhor = { x: o[0] + d[0] * a0, y: o[1] + d[1] * a0, z: o[2] + d[2] * a0, n: n, cat: cat, t: a0, b: b };
        }
      });
    });
    var ch = this.pontoNoChao(px, py, this.andarY);
    if (ch) { var tc = Math.hypot(ch.x - o[0], ch.y - o[1], ch.z - o[2]); if (!melhor || tc < melhor.t) return { x: ch.x, y: ch.y, z: ch.z, n: [0, 1, 0], cat: -1, t: tc, chao: true }; }
    if (melhor) { melhor.sup = true; if (melhor.n[1] > 0.5) melhor.y = melhor.b[1] + melhor.b[4]; }
    return melhor;
  };
  V.catVisivelCat = function (cat) { var nome = ['parede', 'piso', 'telhado', 'forro', 'pilar', 'viga', 'porta', 'janela', 'movel', 'rampa', 'terreno', 'paredeInterna'][cat]; return !nome || this.catVisivel[nome] !== false; };
  V.paraTela = function (p) {
    var c = this.canvas, cam = this.cam, w = c.clientWidth, h = c.clientHeight, t = Math.tan(this.fov / 2);
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    var f = [sy * cp, sp, -cy * cp], r = [cy, 0, sy], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    var v = [p.x - cam.x, p.y - cam.y, p.z - cam.z], z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2]; if (z <= 0.01) return null;
    var x = (v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) / z / (t * w / h), y = (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) / z / t;
    return { x: (x + 1) / 2 * w, y: (1 - y) / 2 * h };
  };
  /* [347ª] SNAP VERTICAL ao pôr um dispositivo: "Deve ser possível controlar o snap entre as superfícies em linha perpendicular ao chão. Deste
   * modo o projetor pode dar snap na superfície de cima de uma mesa ou na superfície de baixo (ou de cima) do teto do andar. [...] habilitar
   * algum checkbox para incluir na lista vertical de snaps de andar. Funcionando assim: snap de baixo e snap de cima. O snap de baixo do andar
   * é o andar com uma margem para baixo. E o snap para cima do andar é o snap do andar com alguma margem para cima." — na vertical do ponto
   * mirado: o chão do andar, o tampo/topo e a face de baixo das caixas (mesas, lajes, forro, vigas) e, com "andares" ligado, cada andar menos a
   * margem de baixo (pendurado) e mais a margem de cima (apoiado). A roda do mouse troca o snap enquanto o "Pôr no mapa" está ativo; o padrão
   * do projetor, AP e câmera é logo abaixo do teto. */
  V.snapsVerticais = function (x, z, yRef) {
    var S = (window.InventarioRede342 && InventarioRede342.SNAP) || { andares: true, margemBaixo: 0.15, margemCima: 0.02 }, out = [], eu = this, NOME = ['parede', 'laje/piso', 'telhado', 'forro', 'pilar', 'viga', 'porta', 'janela', 'móvel', 'rampa', 'terreno', 'parede'];
    var y0 = this.andarY - 0.6, y1 = this.andarY + 7, pon = function (y, tipo, txt) { if (y < y0 - 0.01 || y > y1) return; out.push({ y: y, tipo: tipo, txt: txt }); };
    pon(this.andarY, 'cima', 'chão do andar');
    this.predios.forEach(function (p) { if (x < p.lim[0] - 1 || x > p.lim[2] + 1 || z < p.lim[1] - 1 || z > p.lim[3] + 1) return;
      p.celulas.forEach(function (ce) { var L = ce.lim; if (x < L[0] || x > L[2] || z < L[1] || z > L[3]) return; var lista = ce.perto && ce.perto.length ? ce.perto : ce.longe;
        lista.forEach(function (b) { var cat = b[8]; if (cat === 0 || cat === 11 || cat === 6 || cat === 7 || !eu.catVisivelCat(cat)) return; var ca = Math.cos(b[6]), sa = Math.sin(b[6]), ox = x - b[0], oz = z - b[2];
          if (Math.abs(ox * ca + oz * sa) > b[3] / 2 || Math.abs(-ox * sa + oz * ca) > b[5] / 2) return;
          pon(b[1] + b[4], 'cima', 'em cima: ' + NOME[cat]); if (cat === 1 || cat === 2 || cat === 3 || cat === 5) pon(b[1], 'baixo', 'embaixo: ' + NOME[cat] + ' (teto)'); }); }); });
    if (S.andares) this.andaresAqui().andares.forEach(function (a) { if (a.y > 0.3) pon(a.y - S.margemBaixo, 'baixo', 'andar ' + a.nome + ' − ' + Math.round(S.margemBaixo * 100) + ' cm'); pon(a.y + S.margemCima, 'cima', 'andar ' + a.nome + ' + ' + Math.round(S.margemCima * 100) + ' cm'); });
    out.sort(function (a, b) { return a.y - b.y; }); var u = []; out.forEach(function (c) { if (!u.length || Math.abs(u[u.length - 1].y - c.y) > 0.01 || u[u.length - 1].tipo !== c.tipo) u.push(c); });
    return u;
  };
  V._raioNaTela = function (px, py) {
    var c = this.canvas, cv = this._cvRaio;
    if (!cv) { cv = this._cvRaio = document.createElement('canvas'); cv.className = 'raio347'; cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:4'; (c.parentNode || document.body).appendChild(cv); }
    var w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    cv.style.left = c.offsetLeft + 'px'; cv.style.top = c.offsetTop + 'px';
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    if (px == null || !this.pegarChao) { cv.style.display = 'none'; return null; }
    cv.style.display = '';
    var p = this.pontoNaSuperficie(px, py); if (!p) return null;
    var T = DISP[this.tipoPegar] || DISP.outro, cands = this.snapsVerticais(p.x, p.z, p.y), chave = Math.round(p.x * 4) + ',' + Math.round(p.z * 4);
    if (chave !== this._snapChave) { this._snapChave = chave; var iH = 0, dm = Infinity; cands.forEach(function (c, i) { var dd = Math.abs(c.y - p.y) + (c.tipo === 'baixo' ? 0.05 : 0); if (dd < dm) { dm = dd; iH = i; } });
      if (T.teto) { var it = -1; cands.forEach(function (c, i) { if (it < 0 && c.tipo === 'baixo' && c.y > p.y + 1.2) it = i; }); if (it >= 0) iH = it; }
      if (this._snapManual == null) this._snapIdx = iH; else this._snapIdx = Math.max(0, Math.min(cands.length - 1, this._snapManual)); }
    var esc = cands[this._snapIdx] || null; this._snapCands = cands; this._snapAtual = esc;
    if (esc) { p.ySnap = esc.y; p.snapTipo = esc.tipo; }
    var s = this.paraTela(p) || { x: px, y: py };
    g.strokeStyle = 'rgba(255,60,60,.9)'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(w / 2, h + 4); g.lineTo(s.x, s.y); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(255,60,60,.25)'; g.strokeStyle = '#ff3c3c'; g.beginPath(); g.arc(s.x, s.y, 9, 0, Math.PI * 2); g.fill(); g.stroke();
    var tip = p.chao ? 'chão do andar' : (['parede', 'piso', 'telhado', 'forro', 'pilar', 'viga', 'porta', 'janela', 'em cima do móvel', 'rampa', 'terreno', 'parede'][p.cat] || 'superfície');
    var txt = tip + ' · ' + p.y.toFixed(2).replace('.', ',') + ' m'; g.font = '600 12px system-ui,sans-serif'; var tw = g.measureText(txt).width;
    g.fillStyle = 'rgba(15,18,24,.85)'; g.fillRect(s.x + 12, s.y - 22, tw + 10, 18); g.fillStyle = '#fff'; g.fillText(txt, s.x + 17, s.y - 9);
    /* lista dos snaps verticais (a roda do mouse troca) */
    if (cands.length > 1) { g.font = '11px system-ui,sans-serif'; var yy = s.y + 8, larg = 0; cands.forEach(function (c) { larg = Math.max(larg, g.measureText(c.txt + ' · ' + c.y.toFixed(2)).width); });
      g.fillStyle = 'rgba(15,18,24,.78)'; g.fillRect(s.x + 12, yy - 2, larg + 26, cands.length * 15 + 18);
      g.fillStyle = '#9fd0ff'; g.fillText('↕ roda do mouse: snap vertical', s.x + 17, yy + 10);
      cands.slice().reverse().forEach(function (c, k) { var i = cands.length - 1 - k, at = c === esc; g.fillStyle = at ? '#ffd84a' : '#e6e9ee'; g.fillText((at ? '▶ ' : '   ') + c.txt + ' · ' + c.y.toFixed(2).replace('.', ',') + ' m', s.x + 17, yy + 25 + k * 15); void i; }); }
    return p;
  };
  V._clique = function (e) {
    var r = this.canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (this.pegarChao && this.aoClicarChao) { var p = this._raioNaTela(px, py) || this.pontoNaSuperficie(px, py) || this.pontoNoChao(px, py, this.andarY); this._raioNaTela(null); this._snapManual = null; this._snapChave = null;
      if (p && p.ySnap != null) { p.y = p.ySnap; p.sup = true; p.pendurado = p.snapTipo === 'baixo'; } if (p) this.aoClicarChao(p); return; }
    this.selecionar(this.dispositivoNoPixel(px, py));
  };
  /* corte: na Planta, sempre no andar escolhido; no Andar/Voar, só se um andar foi escolhido em "Andar à mostra" (corteAndar) */
  /* [349ª] "A animação de transição do 'Instituto' para 'Prédio' deve ser no 'mesmo cenário', pois parece que há uma troca de tela" — a altura
   * do corte pode ser animada junto com a câmera (_anim.corteDe → _anim.cortePara): o telhado e os andares de cima vão sumindo de cima para
   * baixo durante o zoom, em vez de sumirem de uma vez */
  V._corteY = function () { if (this._corteAnim != null && this._anim) return this._corteAnim; if (this.semCorte) return 1e9; return this.modo === 'planta' ? this.andarY + 2.35 : (this.corteAndar != null ? this.corteAndar + 2.35 : 1e9); };   /* semCorte: vista geral de cima, com os telhados (assistente de requisição) */
  V.definirCorteAndar = function (y) { this.corteAndar = (y == null ? null : y); if (y != null) this.definirAndar(y); this._sujo = true; };

  /* ----- quadro ----- */
  V.fov = 62 * Math.PI / 180;
  V.pedirQuadro = function () { this._sujo = true; };
  V._mover = function (dt) {
    var T = this._teclas, cam = this.cam, mexeu = false, rapido = (T.Shift ? 3 : 1) * (this._meio ? 0.1 : 1), v, f = 0, l = 0, s = 0;
    /* [343ª] "O botão de seta para cima e de seta para baixo deve servir para subir e descer a câmera do personagem quando o botão Voar (…) estiver ativo." */
    var voando = this.modo === 'voar';
    if (T.w || (!voando && T.ArrowUp)) f += 1; if (T.s || (!voando && T.ArrowDown)) f -= 1; if (T.d) l += 1; if (T.a) l -= 1; if (T.e || T.PageUp || T[' '] || (voando && T.ArrowUp)) s += 1; if (T.q || T.PageDown || (voando && T.ArrowDown)) s -= 1;
    if (T.ArrowLeft) { cam.yaw -= 1.6 * dt; mexeu = true; } if (T.ArrowRight) { cam.yaw += 1.6 * dt; mexeu = true; }
    if (f || l || s) {
      this._anim = null; mexeu = true;
      if (this.modo === 'planta') { v = (cam.y - this.andarY) * 0.9 * rapido * dt; cam.x += (l * Math.cos(cam.yaw) + f * Math.sin(cam.yaw)) * v; cam.z += (l * Math.sin(cam.yaw) - f * Math.cos(cam.yaw)) * v; if (s) { this.alturaPlanta = Math.max(4, Math.min(600, this.alturaPlanta * (1 - s * 1.2 * dt * (this._meio ? 0.1 : 1)))); cam.y = this.andarY + this.alturaPlanta; } }
      else {
        v = (this.modo === 'andar' ? 4.2 : Math.max(8, cam.y * 0.9)) * rapido * dt;
        var cp = this.modo === 'voar' ? Math.cos(cam.pitch) : 1;
        cam.x += (Math.sin(cam.yaw) * cp * f + Math.cos(cam.yaw) * l) * v; cam.z += (-Math.cos(cam.yaw) * cp * f + Math.sin(cam.yaw) * l) * v;
        if (this.modo === 'voar') cam.y = Math.max(0.3, cam.y + (Math.sin(cam.pitch) * f + s) * v);
      }
    }
    if (this._anim) {
      var A = this._anim; A.t = Math.min(1, A.t + dt / A.dur); var k = A.t * A.t * (3 - 2 * A.t), arco = this.modo === 'voar' ? Math.sin(Math.PI * k) * Math.min(18, Math.hypot(A.para.x - A.de.x, A.para.z - A.de.z) * 0.12) : 0;
      ['x', 'y', 'z', 'yaw', 'pitch'].forEach(function (c) { cam[c] = A.de[c] + (A.para[c] - A.de[c]) * k; }); cam.y += arco;
      if (A.cortePara != null && A.corteDe != null) this._corteAnim = A.corteDe + (A.cortePara - A.corteDe) * k;
      if (A.t >= 1) { this._anim = null; this._corteAnim = null; if (A.aoFim) { try { A.aoFim(); } catch (e) { /* segue */ } } } mexeu = true;
    }
    return mexeu;
  };
  V._quadro = function (t) {
    raiz.requestAnimationFrame(this._laco);
    var dt = Math.min(0.1, (t - this._ult) / 1000 || 0.016); this._ult = t;
    var mexeu = this._mover(dt);
    /* [349ª] "priorizando o detalhamento ou a fluidez [...] usar um modo menos detalhado, se movimentar no mapa e ajustar para mais detalhado
     * quando posicionar a câmera onde se deseja" — com "detalhar ao parar" ligado: andando vale a posição da barra; 0,35 s depois de parar,
     * um quadro é refeito com o detalhe máximo (e fica assim até mexer de novo) */
    var pulso = !!this._pulso; if (pulso) { this._pulso = false; this._sujo = true; }   /* a seta do selecionado pulsando redesenha, mas não é movimento */
    if (mexeu || (this._sujo && !this._sujoParado && !pulso)) { this._ultMov = t; this._detParado = false; }
    else if (this.detalharParado && !this._detParado && t - (this._ultMov || 0) > 350) { this._detParado = true; this._sujo = true; this._sujoParado = true; }
    if (!this._sujo && !mexeu) return;                    /* parado: não desenha */
    this._forcaMax = !!(this.detalharParado && this._detParado);
    this._sujo = false; this._sujoParado = false; this._desenhar(t, dt);
  };
  V._desenhar = function (t, dt) {
    var gl = this.gl, c = this.canvas; if (!gl) return;
    var t0 = raiz.performance.now();
    /* resolução adaptativa: em movimento, se os quadros demoram (média > 38 ms ≈ menos de 26 fps) desenha com menos pixels (até 50 %); sobrando
     * tempo (média < 20 ms), volta aos poucos. Em máquina sem placa de vídeo o que pesa são os pixels, não os triângulos. */
    var esc = this._escala || 1;
    if (this.opc.resolucaoFixa !== true && this._ultDes && t - this._ultDes < 250) {
      var H = this._tempos || (this._tempos = []); H.push(t - this._ultDes); if (H.length > 14) H.shift();
      if (H.length >= 10) { var soma = 0, i0; for (i0 = 0; i0 < H.length; i0++) soma += H[i0]; soma /= H.length;
        if (soma > 38 && esc > 0.5) { esc = Math.max(0.5, esc - 0.125); this._tempos = []; } else if (soma < 20 && esc < 1) { esc = Math.min(1, esc + 0.125); this._tempos = []; } }
    } else this._tempos = [];
    /* [343ª] nível automático: em movimento, enquanto a média ficar abaixo da meta (30 fps), desce um nível de detalhe por vez (não sobe sozinho) */
    if (this.autoNivel && this._ultDes && t - this._ultDes < 250) {
      var HN = this._hNivel || (this._hNivel = []); HN.push(t - this._ultDes);
      if (HN.length >= 24) { var sm = 0, i1; for (i1 = 0; i1 < HN.length; i1++) sm += HN[i1]; sm /= HN.length; this._hNivel = [];
        if (sm > 1000 / (this.metaFps || 30) * 1.08 && this.nivelAtual() > 0) { this.nivel = this.nivelAtual() - 1; if (this.aoMudarNivel) this.aoMudarNivel(this.nivel); } }
    } else if (!this.autoNivel) this._hNivel = [];
    this._ultDes = t; this._escala = esc; this.estat.escala = esc;
    var dpr = Math.min(raiz.devicePixelRatio || 1, this.opc.dprMax || 1.5) * esc, w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    gl.viewport(0, 0, w, h);
    var cam = this.cam, longe = this.modo === 'planta' ? cam.y + 400 : 900, P = perspectiva(this.fov, w / h, 0.12, longe), MVP = mult(P, vista(cam)), pl = planos(MVP);
    this.mvp = MVP;
    gl.clearColor(this.ceu[0], this.ceu[1], this.ceu[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.loc.uMVP, false, new Float32Array(MVP)); gl.uniform3f(this.loc.uNeb, this.ceu[0], this.ceu[1], this.ceu[2]);
    var planta = this.modo === 'planta';
    gl.uniform2f(this.loc.uFaixa, planta ? 1e6 : 120, planta ? 2e6 : 700); gl.uniform1f(this.loc.uCorte, this._corteY()); gl.uniform1f(this.loc.uBrilho, 1);
    var qq = this.qualidade || [0, 0, 0]; gl.uniform3f(this.loc.uQual, qq[0], qq[1], qq[2]); gl.uniform2f(this.loc.uSol, -LUZ[0] / LUZ[1] * 0.9, -LUZ[2] / LUZ[1] * 0.9); gl.uniform1f(this.loc.uAndarH, this.andarH || 2.8);
    if (this._pred) { gl.uniform4fv(this.loc.uPred, this._pred); gl.uniform1fv(this.loc.uPredH, this._predH); } gl.uniform1f(this.loc.uNPred, this._nPred || 0);
    var E = this.estat, eu = this; E.chamadas = 0; E.triangulos = 0; E.celulasPerto = 0; E.celulasLonge = 0;
    var desenha = function (m) { if (!m || !m.buf) return; gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.vertexAttribPointer(eu.loc.aPos, 3, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(eu.loc.aCor, 4, gl.UNSIGNED_BYTE, true, 16, 12); gl.drawArrays(gl.TRIANGLES, 0, m.n); E.chamadas++; E.triangulos += m.n / 3; };
    desenha(this.mChao);
    /* o centro do detalhe: a câmera; na planta, o ponto do chão sob ela e um raio que cresce com a altura (até 45 m de altura) */
    var raio = this._forcaMax ? 1e6 : this.raio, cx = cam.x, cy = cam.y, cz = cam.z, usaAltura = !planta;
    if (planta) raio = raio > 0 && (cam.y - this.andarY) <= 60 ? Math.max(raio, (cam.y - this.andarY) * 0.9) : 0;
    var filtro = this._filtroCat(), nv = this.nivelAtual(); E.nivel = nv;
    if (nv <= 2) raio = 0;                                 /* níveis 0–2: sem o nível "perto" */
    this.predios.forEach(function (p) {
      if (!caixaNaVista(pl, p.lim[0], -0.5, p.lim[1], p.lim[2], p.lim[4] + 0.5, p.lim[3])) return;
      if (nv === 0 && p.temParede) {                       /* nível 0: o prédio é uma caixa (como o LOD1 do CityGML) */
        if (!p.mBloco) { var mb = new Montador(1); mb.caixa((p.lim[0] + p.lim[2]) / 2, 0, (p.lim[1] + p.lim[3]) / 2, p.lim[2] - p.lim[0], p.lim[4], p.lim[3] - p.lim[1], 0, [186, 180, 168], 0, true); var bb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(mb.buf, 0, mb.v * 16), gl.STATIC_DRAW); p.mBloco = { buf: bb, n: mb.v }; }
        desenha(p.mBloco); E.celulasLonge += p.celulas.length; return;
      }
      /* 1º: o nível de cada célula; se nenhuma está perto, o prédio inteiro sai numa só chamada (malha "longe" do prédio todo) */
      var algumaPerto = false;
      p.celulas.forEach(function (ce) {
        var L = ce.lim, nivel = 0;
        if (raio > 0 && ce.perto) {
          var dx = Math.max(L[0] - cx, 0, cx - L[2]), dz = Math.max(L[1] - cz, 0, cz - L[3]), dy = usaAltura ? Math.max(0, cy - L[4]) : 0, d = Math.sqrt(dx * dx + dz * dz + dy * dy);
          nivel = d <= (ce.nivel === 1 ? raio * 1.15 : raio) ? 1 : 0;
        }
        ce.nivel = nivel; if (nivel) algumaPerto = true;
      });
      if (!algumaPerto) {
        if (!p.mLonge || p.fLonge !== filtro.chave) { eu._soltar(p.mLonge); var todas = []; p.celulas.forEach(function (ce) { for (var i = 0; i < ce.longe.length; i++) todas.push(ce.longe[i]); }); p.mLonge = eu._malha(todas, eu.cores, filtro.f); p.fLonge = filtro.chave; }
        desenha(p.mLonge); E.celulasLonge += p.celulas.length; return;
      }
      p.celulas.forEach(function (ce) {
        var L = ce.lim; if (!caixaNaVista(pl, L[0], -0.5, L[1], L[2], L[4] + 0.5, L[3])) return;
        var nivel = ce.nivel;
        if (nivel === 1) { if (!ce.mPerto || ce.fPerto !== filtro.chave) { eu._soltar(ce.mPerto); ce.mPerto = eu._malha(ce.perto, eu.cores, filtro.f); ce.fPerto = filtro.chave; } desenha(ce.mPerto); E.celulasPerto++; }
        else { if (!ce.mLonge || ce.fLonge !== filtro.chave) { eu._soltar(ce.mLonge); ce.mLonge = eu._malha(ce.longe, eu.cores, filtro.f); ce.fLonge = filtro.chave; } desenha(ce.mLonge); E.celulasLonge++; }
      });
    });
    if (this.mostrarDisp && this.disp.length) {
      if (!this.malhasDisp) this._montarDisp();
      var rd = Math.max(12, (this._forcaMax ? 1e6 : this.raio) || 12);
      this.malhasDisp.forEach(function (g) {
        var L = g.lim; if (!caixaNaVista(pl, L[0], -0.5, L[1], L[2], L[4], L[3])) return;
        var dx = Math.max(L[0] - cx, 0, cx - L[2]), dz = Math.max(L[1] - cz, 0, cz - L[3]);
        desenha(nv <= 2 || Math.hypot(dx, dz) > rd || planta ? g.mLonge : g.mPerto);
      });
      if (this.sel && isFinite(this.sel.x)) this._marcador(t, desenha);
    }
    E.msQuadro = raiz.performance.now() - t0; E.quadros++;
    this._hist.push(t); while (this._hist.length > 40) this._hist.shift();
    E.fps = this._hist.length > 5 ? Math.round(1000 * (this._hist.length - 1) / (this._hist[this._hist.length - 1] - this._hist[0])) : 0;
    if (this.aoQuadro) this.aoQuadro(E);
  };
  V._marcador = function (t, desenha) { /* seta amarela pulsando sobre o selecionado (1 malha de 2 caixas, refeita a cada quadro em que aparece) */
    var gl = this.gl, d = this.sel, D = this.dimDisp(d), y = (d.y || 0) + D.a, vivo = raiz.performance.now() < (this._selAte || 0), pulso = vivo ? 0.5 + 0.5 * Math.sin(t / 220) : 0.5, dist = Math.hypot(d.x - this.cam.x, d.z - this.cam.z, y - this.cam.y), k = Math.max(1, dist / 14);
    var m = new Montador(3); m.caixa(d.x, y + (0.25 + 0.12 * pulso) * k, d.z, 0.07 * k, 0.5 * k, 0.07 * k, 0.785, [255, 214, 10], 0, false); m.caixa(d.x, y + (0.1 + 0.12 * pulso) * k, d.z, 0.2 * k, 0.16 * k, 0.2 * k, 0.785, [255, 170, 0], 0, false);
    m.caixa(d.x, (d.y || 0) - 0.01, d.z, D.l + 0.12, 0.02, D.p + 0.12, d.ang || 0, [255, 214, 10], 0, false);
    if (!this._mMarc) this._mMarc = { buf: gl.createBuffer(), n: 0 };
    gl.bindBuffer(gl.ARRAY_BUFFER, this._mMarc.buf); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(m.buf, 0, m.v * 16), gl.DYNAMIC_DRAW); this._mMarc.n = m.v;
    gl.uniform1f(this.loc.uCorte, 1e9); desenha(this._mMarc); if (vivo) this._pulso = true; /* a seta pulsa por 3,5 s e depois fica parada (volta a 0 quadros) */
  };
  V._filtroCat = function () {
    var oc = [], cv = this.catVisivel, n = this.nivelAtual(); CAT_NOMES.forEach(function (nm, i) { if (cv[nm] === false) oc.push(i); });
    if (cv.parede === false) oc.push(11);
    if (!oc.length && n >= 5) return { chave: '', f: null };
    return { chave: oc.join(',') + '|n' + n, f: function (b) {
      var c = b[8]; if (oc.indexOf(c) >= 0) return false;
      if (n <= 4 && c === 5) return false;                                         /* vigas */
      if (n === 4 && c === 8 && Math.max(b[3], b[4], b[5]) < 0.7) return false;    /* móveis pequenos (cadeiras…) */
      if (n <= 3 && c === 8) return false;                                         /* móveis */
      if (n <= 1 && c === 11) return false;                                        /* paredes de dentro */
      return true;
    } };
  };
  V.nivelMax = function () { return this.mapa && this.mapa.modo === 'extremo' ? 1 : 5; };
  V.nivelAtual = function () { if (this._forcaMax) return this.nivelMax(); return Math.max(0, Math.min(this.nivelMax(), this.nivel == null ? 5 : this.nivel)); };
  /* [349ª] BARRA "fluidez ⇄ detalhe" (0 a 10): cada posição é um par [nível de detalhe, raio do detalhe em metros]. 0 = cada prédio uma
   * caixa; 5 = como era o padrão (nível 5, 20 m); 10 = tudo com todos os detalhes, a qualquer distância. */
  var DETALHE = [[0, 0], [1, 0], [2, 0], [3, 10], [4, 15], [5, 20], [5, 30], [5, 45], [5, 60], [5, 120], [5, 1e6]];
  V.definirDetalhe = function (d) { d = Math.max(0, Math.min(10, Math.round(d))); this.detalhe = d; this.nivel = DETALHE[d][0]; this.raio = DETALHE[d][1]; this._hNivel = []; this._sujo = true; return d; };
  V.detalheAtual = function () { if (this.detalhe != null) return this.detalhe; var n = this.nivelAtual(), r = this.raio || 0, m = 0, i; for (i = 0; i < DETALHE.length; i++) if (DETALHE[i][0] <= n && (DETALHE[i][0] < n || DETALHE[i][1] <= r)) m = i; return m; };
  V.definirNivel = function (n) { this.nivel = Math.max(0, Math.min(5, Math.round(n))); this._hNivel = []; this._sujo = true; };
  V.definirCategoria = function (nome, visivel) { this.catVisivel[nome] = !!visivel; this._sujo = true; };
  V.definirRaio = function (r) { this.raio = Math.max(0, r); this._sujo = true; };
  V.naTela = function (x, y, z) { /* → { x, y } em px CSS, ou null se atrás da câmera */
    var m = this.mvp; if (!m) return null; var w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w <= 0.05) return null;
    var cx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, cy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
    return { x: (cx * 0.5 + 0.5) * this.canvas.clientWidth, y: (0.5 - cy * 0.5) * this.canvas.clientHeight, w: w };
  };
  V.contagem = function () { /* caixas e triângulos do mapa carregado, por nível */
    var o = { caixasPerto: 0, caixasLonge: 0, celulas: 0 };
    this.predios.forEach(function (p) { p.celulas.forEach(function (c) { o.celulas++; o.caixasLonge += c.longe.length; o.caixasPerto += (c.perto || []).length; }); });
    return o;
  };

  raiz.VisualizadorLeve342 = { Visualizador: Visualizador, DISP: DISP, CAT_NOMES: CAT_NOMES, NIVEIS: NIVEIS, _Montador: Montador, _mat: { perspectiva: perspectiva, vista: vista, mult: mult, planos: planos, caixaNaVista: caixaNaVista } };
})(typeof window !== 'undefined' ? window : globalThis);
