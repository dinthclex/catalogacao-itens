/* =====================================================================================================================
 * js/objetos/od-ibm-pc.js — [321ª rodada] IBM PC 5150 (1981): gabinete com 2 drives de 5¼", monitor 5151 de fósforo verde, teclado Model F de 83
 * teclas com cabo espiralado, impressora matricial 5152, disquete de 5¼" — e o PC DOS / BASIC simulados — window.IBMPC321.
 *
 * Pedido verbatim: "IBM PC: 'prompt-IA IBM PC.txt'. [...] Deve ter uma explicação detalhada sobre este algoritmo [Bresenham] e seu funcionamento
 * nos objetos 'Plotter Calcomp 565' e 'IBM PC' com interação, esquemático 2D e 3D." (prompt: gabinete com 2 drives e trincos giratórios, monitor
 * 5151 com shader de fósforo verde (varredura, curvatura, rastro), teclado Model F com teclas que descem, cabo espiralado (CatmullRomCurve3),
 * impressora 5152 com tração e cabeça móvel, tela 720 × 350 em CanvasTexture, PC DOS 1.0 (DIR, TYPE README.TXT, BASIC, RUN PLOTTER), contagem
 * de memória no boot, disquete que entra na unidade A: (trinco gira, LED pisca), sons do alto-falante, das teclas e do drive, dispose).
 * MEDIDAS (IBM): gabinete 20" × 16" × 5,5" (508 × 406 × 140 mm); teclado 20" × 8" × 2"; monitor 15" × 14" × 11" (381 × 356 × 279 mm), tela de
 * 11,5", 80 × 25 caracteres (MDA: 720 × 350 pontos, caracteres de 9 × 14); impressora 16" × 15" × 4" (406 × 381 × 102 mm), 80 caracteres/s.
 * O desenho no BASIC usa uma tela gráfica monocromática de 720 × 348 (como a placa Hercules de 1982, que dava gráficos no monitor 5151),
 * desenhada PIXEL POR PIXEL pelo algoritmo de Bresenham (LINE) e por De Casteljau → Bresenham (BEZIER), com a velocidade escolhida.
 * Sem logotipos de marca (só "5150", "5151", "5152" nas plaquetas).
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, PI = Math.PI, TAU = PI * 2;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const AG = () => window.CoreAlgoritmosGraficos;
  const IN = 0.0254;

  /* ═════════════ 1. PC DOS / BASIC simulados ═════════════ */
  const ARQS = {
    'COMMAND.COM': { kb: 3231, d: '08-04-81' }, 'IBMBIO.COM': { kb: 1920, d: '08-04-81', oculto: true }, 'IBMDOS.COM': { kb: 6400, d: '08-04-81', oculto: true },
    'BASIC.COM': { kb: 10880, d: '08-04-81' }, 'BASICA.COM': { kb: 16256, d: '08-04-81' }, 'README.TXT': { kb: 1536, d: '10-31-81' },
    'PLOTTER.DAT': { kb: 2048, d: '10-31-81' }, 'BRESENHA.BAS': { kb: 640, d: '10-31-81' }, 'BEZIER.BAS': { kb: 512, d: '10-31-81' },
  };
  const README = ['README.TXT - disquete de demonstracao (simulado)', '', 'Comandos do DOS:', '  DIR             lista os arquivos', '  TYPE arquivo    mostra um arquivo de texto', '  CLS  VER  DATE  TIME', '  BASIC           entra no BASIC (SYSTEM volta ao DOS)',
    '  RUN PLOTTER     envia PLOTTER.DAT para a plotter Calcomp 565', '                  que estiver na mesma cena', '  BRESENHAM       linhas pixel por pixel (Bresenham, 1962)', '  BEZIER          curvas por De Casteljau (Citroen, 1959)', '  PRINT arquivo   imprime na 5152',
    '', 'No BASIC:  SCREEN 2, LINE (x1,y1)-(x2,y2), PSET (x,y),', '  BEZIER x0,y0,x1,y1,x2,y2,x3,y3, CLS, PRINT "texto",', '  LOAD "BRESENHA" / LOAD "BEZIER", LIST, RUN, NEW, SYSTEM', '', 'A tela grafica tem 720 x 348 pontos (como a placa Hercules).'];
  const PROGS = {
    BRESENHA: ['10 SCREEN 2', '20 CLS', '30 REM 16 RAIOS: OS 8 OCTANTES DE BRESENHAM', '40 LINE (360,174)-(700,174)', '50 LINE (360,174)-(674,304)', '60 LINE (360,174)-(600,340)', '70 LINE (360,174)-(490,344)', '80 LINE (360,174)-(360,344)', '90 LINE (360,174)-(230,344)', '100 LINE (360,174)-(120,340)', '110 LINE (360,174)-(46,304)', '120 LINE (360,174)-(20,174)', '130 LINE (360,174)-(46,44)', '140 LINE (360,174)-(120,8)', '150 LINE (360,174)-(230,4)', '160 LINE (360,174)-(360,4)', '170 LINE (360,174)-(490,4)', '180 LINE (360,174)-(600,8)', '190 LINE (360,174)-(674,44)'],
    BEZIER: ['10 SCREEN 2', '20 CLS', '30 REM CURVAS DE BEZIER (DE CASTELJAU)', '40 BEZIER 40,300,160,20,420,330,680,40', '50 BEZIER 40,40,300,340,420,0,680,300', '60 LINE (40,300)-(160,20)', '70 LINE (420,330)-(680,40)'],
  };
  class DOS {
    constructor(opc) {
      this.o = opc || {}; this.cols = 80; this.rows = 25; this.txt = []; for (let r = 0; r < this.rows; r++) this.txt.push(new Array(this.cols).fill(' '));
      this.cx = 0; this.cy = 0; this.linha = ''; this.modo = 'off'; this.basic = { prog: {} }; this.gr = null; this.fila = []; this.vel = 400; this.sujo = true; this.cursorT = 0; this.disco = this.o.disco !== false;
    }
    /* tela de texto */
    put(ch) { if (ch === '\n') { this.cx = 0; this.cy++; } else { this.txt[this.cy][this.cx] = ch; this.cx++; if (this.cx >= this.cols) { this.cx = 0; this.cy++; } } if (this.cy >= this.rows) { this.txt.shift(); this.txt.push(new Array(this.cols).fill(' ')); this.cy = this.rows - 1; } this.sujo = true; }
    print(s) { String(s).split('').forEach((c) => this.put(c)); }
    println(s) { this.print((s || '') + '\n'); }
    cls() { this.txt.forEach((l) => l.fill(' ')); this.cx = 0; this.cy = 0; this.sujo = true; }
    prompt() { this.print(this.modo === 'basic' ? '' : (this.drive || 'A') + '>'); }
    /* liga: teste de memória (conta até 64 KB), bipe, DOS (com disquete) ou BASIC em ROM (sem) */
    ligar() {
      this.cls(); this.gr = null; this.modo = 'boot'; this.boot = { t: 0, kb: 0 }; this.linha = ''; this.drive = 'A';
    }
    desligar() { this.modo = 'off'; this.cls(); this.gr = null; this.fila = []; }
    tick(dt) {
      this.cursorT += dt;
      if (this.modo === 'boot') {
        const b = this.boot; b.t += dt;
        if (b.kb < 64) { b.kb = Math.min(64, Math.floor(b.t * 40) * 1); this.txt[0].fill(' '); const s = String(b.kb).padStart(3, ' ') + ' KB OK'; s.split('').forEach((c, i) => { this.txt[0][i] = c; }); this.sujo = true; if (b.kb >= 64) { b.fim = b.t; AG().Som.bipe(896, 0.14); } }
        else if (b.t - b.fim > 0.9) {
          this.cls();
          if (this.disco) { this.modo = 'dos'; this.println('PC DOS  Versao 1.00 (simulado)'); this.println(''); this.println('Digite AJUDA ou TYPE README.TXT'); this.println(''); this.prompt(); if (this.o.aoDisco) this.o.aoDisco(1.2); }
          else { this.modo = 'basic'; this.rom = true; this.println('BASIC em ROM C1.00 (sem disquete)'); this.println('61404 Bytes livres'); this.println('Ok'); }
        }
      }
      /* desenho pixel a pixel (Bresenham) */
      if (this.fila.length && this.gr) { const n = this.vel >= 1e6 ? this.fila.length : Math.min(this.fila.length, Math.max(1, Math.floor((this._acc = (this._acc || 0) + dt * this.vel)))); if (this.vel < 1e6) this._acc -= n; for (let i = 0; i < n; i++) { const [x, y, cor] = this.fila.shift(); this.pset(x, y, cor); } this.sujo = true; }
      if (Math.floor(this.cursorT * 2.5) !== this._cb) { this._cb = Math.floor(this.cursorT * 2.5); this.sujo = true; }
    }
    pset(x, y, c) { if (!this.gr || x < 0 || y < 0 || x >= 720 || y >= 348) return; this.gr[y * 720 + x] = c == null ? 1 : c; }
    linhaPx(x0, y0, x1, y1, cor) { AG().bresenhamLine(x0, y0, x1, y1).forEach((p) => this.fila.push([p.x, p.y, cor])); }
    bezierPx(P) { const pts = AG().deCasteljauBezier(P, 48); for (let i = 0; i < pts.length - 1; i++) this.linhaPx(Math.round(pts[i][0]), Math.round(pts[i][1]), Math.round(pts[i + 1][0]), Math.round(pts[i + 1][1]), 1); }
    tela2() { if (!this.gr) this.gr = new Uint8Array(720 * 348); this.sujo = true; }
    /* teclado */
    tecla(e) {
      if (this.modo === 'off' || this.modo === 'boot') return;
      if (e.key === 'Enter') { const l = this.linha; this.linha = ''; this.put('\n'); this.exec(l); return; }
      if (e.key === 'Backspace') { if (this.linha.length) { this.linha = this.linha.slice(0, -1); this.cx = Math.max(0, this.cx - 1); this.txt[this.cy][this.cx] = ' '; this.sujo = true; } return; }
      if (e.key.length === 1) { const c = e.key.toUpperCase(); this.linha += c; this.put(c); }
    }
    exec(l) {
      const s = l.trim(), U = s.toUpperCase();
      if (this.modo === 'basic') { this.execBasic(s); return; }
      if (!s) { this.prompt(); return; }
      const [cmd, ...resto] = U.split(/\s+/), arg = resto.join(' ');
      if (cmd === 'DIR') { this.println(''); this.println(' Volume na unidade ' + this.drive + ' nao tem nome'); this.println(' Diretorio de ' + this.drive + ':\\'); this.println(''); Object.keys(ARQS).filter((k) => !ARQS[k].oculto).forEach((k) => { const [n, x] = k.split('.'); this.println(n.padEnd(9) + (x || '').padEnd(4) + String(ARQS[k].kb).padStart(8) + '  ' + ARQS[k].d); }); this.println('     ' + Object.keys(ARQS).filter((k) => !ARQS[k].oculto).length + ' Arquivo(s)'); if (this.o.aoDisco) this.o.aoDisco(0.8); }
      else if (cmd === 'TYPE') { if (arg === 'README.TXT') { README.forEach((x) => this.println(x)); if (this.o.aoDisco) this.o.aoDisco(0.6); } else if (ARQS[arg]) this.println('(arquivo binario)'); else this.println('Arquivo nao encontrado'); }
      else if (cmd === 'PRINT') { if (arg === 'README.TXT') { if (this.o.imprimir) this.o.imprimir(README.slice()); this.println('Imprimindo README.TXT na 5152...'); } else this.println('Arquivo nao encontrado'); }
      else if (cmd === 'CLS') { this.cls(); this.gr = null; }
      else if (cmd === 'VER') this.println('PC DOS Versao 1.00 (simulado)');
      else if (cmd === 'DATE') this.println('Data atual: ' + new Date().toLocaleDateString('pt-BR'));
      else if (cmd === 'TIME') this.println('Hora atual: ' + new Date().toLocaleTimeString('pt-BR'));
      else if (cmd === 'AJUDA' || cmd === 'HELP') README.slice(2, 13).forEach((x) => this.println(x));
      else if (cmd === 'BASIC' || cmd === 'BASICA') { this.modo = 'basic'; this.rom = false; this.println('BASIC Versao D1.00 (simulado)'); this.println('Ok'); if (this.o.aoDisco) this.o.aoDisco(0.9); return; }
      else if (cmd === 'RUN' && arg === 'PLOTTER' || cmd === 'PLOTTER') { const ok = this.o.plotter ? this.o.plotter() : false; this.println(ok ? 'PLOTTER.DAT enviado para a Calcomp 565 (IBM 1627).' : 'Nenhuma plotter Calcomp 565 na cena.'); if (this.o.aoDisco) this.o.aoDisco(0.7); }
      else if (cmd === 'BRESENHAM') { this.basic.prog = {}; PROGS.BRESENHA.forEach((x) => this.guardar(x)); this.modoRun(); return; }
      else if (cmd === 'BEZIER') { this.basic.prog = {}; PROGS.BEZIER.forEach((x) => this.guardar(x)); this.modoRun(); return; }
      else if (/^[AB]:$/.test(cmd)) { if (cmd === 'B:' && !this.o.temB) this.println('Nao esta pronto lendo unidade B'); else this.drive = cmd[0]; }
      else this.println('Comando ou nome de arquivo invalido');
      this.prompt();
    }
    guardar(l) { const m = l.match(/^(\d+)\s*(.*)$/); if (!m) return false; if (m[2]) this.basic.prog[+m[1]] = m[2]; else delete this.basic.prog[+m[1]]; return true; }
    modoRun() { const ant = this.modo; this.modo = 'basic'; if (ant !== 'basic') this._voltarDOS = true; this.execBasic('RUN'); }
    execBasic(s) {
      const U = s.toUpperCase().trim(); if (!U) return;
      if (/^\d/.test(U)) { this.guardar(U); return; }
      const ok = () => this.println('Ok');
      if (U === 'SYSTEM') { if (this.rom) { this.println('(BASIC em ROM: insira um disquete e reinicie)'); ok(); return; } this.modo = 'dos'; this.gr = null; this.prompt(); return; }
      if (U === 'LIST') { Object.keys(this.basic.prog).map(Number).sort((a, b) => a - b).forEach((n) => this.println(n + ' ' + this.basic.prog[n])); ok(); return; }
      if (U === 'NEW') { this.basic.prog = {}; ok(); return; }
      const ld = U.match(/^LOAD\s*"?([A-Z]+)/); if (ld) { const p = PROGS[ld[1].slice(0, 8)]; if (p && !this.rom) { this.basic.prog = {}; p.forEach((x) => this.guardar(x)); if (this.o.aoDisco) this.o.aoDisco(0.8); ok(); } else this.println('Arquivo nao encontrado'); return; }
      if (U === 'RUN') { Object.keys(this.basic.prog).map(Number).sort((a, b) => a - b).forEach((n) => this.instr(this.basic.prog[n])); if (this._voltarDOS) { this._voltarDOS = false; this.modo = 'dos'; this.println(''); this.prompt(); } else ok(); return; }
      if (this.instr(U) !== false) ok(); else this.println('Erro de sintaxe');
    }
    instr(U) {
      U = U.trim(); let m;
      if (/^REM/.test(U)) return true;
      if (U === 'CLS') { if (this.gr) this.gr.fill(0); this.cls(); return true; }
      if (/^SCREEN\s*2/.test(U)) { this.tela2(); return true; }
      if (/^SCREEN\s*0/.test(U)) { this.gr = null; this.sujo = true; return true; }
      if ((m = U.match(/^PRINT\s*"(.*)"?$/))) { this.println(m[1].replace(/"$/, '')); return true; }
      if ((m = U.match(/^LINE\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)\s*-\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/))) { this.tela2(); this.linhaPx(+m[1], +m[2], +m[3], +m[4], 1); return true; }
      if ((m = U.match(/^PSET\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/))) { this.tela2(); this.fila.push([+m[1], +m[2], 1]); return true; }
      if ((m = U.match(/^BEZIER\s+([\d\s,]+)$/))) { const v = m[1].split(',').map((x) => +x.trim()); if (v.length < 6 || v.length % 2) return false; this.tela2(); const P = []; for (let i = 0; i < v.length; i += 2) P.push([v[i], v[i + 1]]); this.bezierPx(P); return true; }
      return false;
    }
    /** desenha a tela (720 × 350) com o fósforo: o quadro anterior não some na hora (persistência longa do P39 do 5151) */
    desenhar(g) {
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, 720, 350);   /* decaimento do fósforo */
      if (this.modo === 'off') return;
      if (this.gr) { const id = this._id || (this._id = g.createImageData(720, 348)); const d = id.data; for (let i = 0, j = 0; i < this.gr.length; i++, j += 4) { const v = this.gr[i] ? 255 : 0; d[j] = 0; d[j + 1] = v; d[j + 2] = 0; d[j + 3] = v; } g.putImageData(id, 0, 1); }
      g.globalCompositeOperation = 'lighter'; g.fillStyle = '#33ff66'; g.font = 'bold 13px "Courier New", "Liberation Mono", monospace'; g.textBaseline = 'top';
      for (let r = 0; r < this.rows; r++) { const l = this.txt[r].join(''); if (l.trim()) g.fillText(l, 0, r * 14, 720); }
      if ((this.modo === 'dos' || this.modo === 'basic') && this._cb % 2 === 0) g.fillRect(this.cx * 9, this.cy * 14 + 11, 9, 2);
      g.globalCompositeOperation = 'source-over';
    }
  }

  /* ═════════════ 2. shader do monitor 5151 (fósforo verde) ═════════════ */
  function materialTela(T, tex) {
    return new T.ShaderMaterial({ uniforms: { map: { value: tex }, brilho: { value: 1.0 } }, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform sampler2D map; uniform float brilho; varying vec2 vUv;',
        'void main(){',
        '  vec2 c = vUv * 2.0 - 1.0; float r2 = dot(c, c); vec2 uv = (c * (1.0 + 0.085 * r2)) * 0.5 + 0.5;   /* curvatura do tubo (barril) */',
        '  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { gl_FragColor = vec4(0.006, 0.012, 0.008, 1.0); return; }',
        '  float g = texture2D(map, uv).g; float glow = texture2D(map, uv + vec2(0.0018, 0.0)).g * 0.25 + texture2D(map, uv - vec2(0.0018, 0.0)).g * 0.25;',
        '  float scan = 0.72 + 0.28 * sin(uv.y * 350.0 * 3.14159);   /* linhas de varredura */',
        '  float vin = smoothstep(1.25, 0.35, r2);',
        '  vec3 cor = vec3(0.18, 1.0, 0.36) * (g + glow) * scan * brilho + vec3(0.01, 0.03, 0.015);',
        '  gl_FragColor = vec4(cor * vin, 1.0);',
        '}'].join('\n') });
  }

  /* ═════════════ 3. modelo ═════════════ */
  const TECLADO = (() => {
    /* layout simplificado do Model F de 83 teclas: bloco de funções (F1–F10 em 2 colunas), principal e teclado numérico */
    const L = [], u = 0.019;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) L.push({ k: 'F' + (i * 2 + j + 1), x: j * u, y: i, w: 1 });
    const linhas = [['Escape', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'Backspace'], ['Tab', 'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', 'Enter'], ['Control', 'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'", '`'], ['Shift', '\\', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', 'ShiftR', '*'], ['Alt', ' ', 'CapsLock']];
    const largs = { Backspace: 2, Tab: 1.5, Enter: 1.5, Control: 1.75, Shift: 1.25, ShiftR: 1.75, Alt: 1.5, ' ': 9, CapsLock: 1.5, Escape: 1 };
    linhas.forEach((lin, r) => { let x = 2.5 * u; lin.forEach((k) => { const w = largs[k] || 1; L.push({ k, x: x + (w - 1) * u / 2, y: r, w }); x += w * u; }); });
    ['NumLock', 'ScrollLock', '7', '8', '9', '-', '4', '5', '6', '+', '1', '2', '3', '0', '.'].forEach((k, i) => { const pos = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [0.5, 4], [2, 4]][i]; L.push({ k: 'N' + k, x: 0.3 + pos[0] * u, y: pos[1], w: k === '0' ? 2 : 1 }); });
    return L;
  })();
  function construir(P, c) {
    const { K } = c, bege = K.pintado(0xd8d0bd), begeE = K.pintado(0xc2b9a3), preto = K.plastico(0x1c1c1c, 0.6), cinza = K.plastico(0x3a3a3a, 0.5), aco = K.metal(0x9ca3af, 0.35);
    const W = 20 * IN, D = 16 * IN, H = 5.5 * IN;
    /* GABINETE 5150 */
    P.caixa(W, H, D, 0, H / 2, 0, bege);
    P.caixa(W + 0.002, 0.004, D + 0.002, 0, H - 0.002, 0, begeE);
    P.caixa(W * 0.98, H * 0.92, 0.01, 0, H / 2, D / 2 + 0.005, begeE);   /* moldura frontal */
    for (let i = 0; i < 18; i++) P.caixa(0.08, 0.004, 0.012, -W / 2 + 0.06, 0.02 + i * 0.0065, D / 2 + 0.008, preto, { semArred: true });   /* grade de ventilação à esquerda */
    P.caixa(0.06, 0.016, 0.004, -0.13, H * 0.72, D / 2 + 0.011, K.metal(0xd4d4d8, 0.3));   /* plaqueta "5150" (sem logotipo) */
    /* chave liga/desliga vermelha na lateral direita, atrás */
    P.sub(W / 2 + 0.005, H * 0.55, -D / 2 + 0.06, { parte: 'interruptor' }, (Q) => { Q.caixa(0.012, 0.03, 0.02, 0, 0, 0, K.plastico(0xb91c1c, 0.4)); });
    /* duas unidades de 5¼" (A à esquerda, B à direita), com fenda, trinco e LED */
    ['A', 'B'].forEach((u, i) => {
      const x = 0.035 + i * 0.152, y = H / 2, z = D / 2 + 0.011;
      P.caixa(0.146, 0.084, 0.006, x, y, z, K.plastico(0x2b2b2b, 0.55));
      P.caixa(0.112, 0.005, 0.004, x, y + 0.004, z + 0.003, K.plastico(0x050505, 0.8));   /* fenda */
      P.sub(x - 0.062, y - 0.03, z + 0.004, { parte: 'led' + u }, (Q) => Q.caixa(0.006, 0.004, 0.003, 0, 0, 0, K.plastico(0x4a0d0d, 0.3)));
      P.sub(x, y + 0.004, z + 0.007, { parte: 'trinco' + u }, (Q) => { Q.cil(0.006, 0.006, 0.006, 0, 0, 0, cinza, { rx: PI / 2, seg: 12 }); Q.caixa(0.012, 0.05, 0.006, 0, 0, 0.003, K.plastico(0x9a9a9a, 0.45)); });   /* trinco (vertical = fechado) */
      P.sub(x, y + 0.004, z - 0.12, { parte: 'disco' + u }, (Q) => { Q.caixa(0.1334, 0.0016, 0.1334, 0, 0, 0, K.plastico(0x0d0d0d, 0.7), { rx: PI / 2, semArred: true }); Q.caixa(0.06, 0.0018, 0.03, 0, 0.04, 0.0002, K.plastico(0xf5f5f0, 0.8), { rx: PI / 2, semArred: true }); });
    });
    /* MONITOR 5151 em cima do gabinete */
    const mw = 15 * IN, md = 14 * IN, mh = 11 * IN, y0 = H;
    P.caixa(mw * 0.62, 0.02, md * 0.55, 0, y0 + 0.01, -0.02, begeE);   /* base */
    P.caixa(mw, mh * 0.92, md * 0.62, 0, y0 + 0.02 + mh * 0.46, -0.03, bege);
    P.caixa(mw * 0.7, mh * 0.6, md * 0.36, 0, y0 + 0.02 + mh * 0.42, -md * 0.42, bege);   /* traseira do tubo */
    P.caixa(mw * 0.98, mh * 0.88, 0.024, 0, y0 + 0.02 + mh * 0.46, md * 0.31 - 0.03, begeE);   /* moldura */
    P.caixa(0.27, 0.205, 0.006, 0, y0 + 0.02 + mh * 0.5, md * 0.31 - 0.016, K.plastico(0x0b0b0b, 0.4));   /* recesso da tela */
    [0, 1].forEach((i) => P.cil(0.007, 0.007, 0.01, mw * 0.36 + i * 0.022, y0 + 0.04, md * 0.31 - 0.014, K.plastico(0x6b6b6b, 0.5), { rx: PI / 2, seg: 12 }));   /* brilho e contraste */
    P.caixa(0.04, 0.012, 0.004, -mw * 0.38, y0 + 0.04, md * 0.31 - 0.016, K.metal(0xd4d4d8, 0.3));
    /* TECLADO Model F (na frente) — corpo; as 83 teclas são malhas próprias (descem ao digitar) */
    const kz = D / 2 + 0.17, kw = 20 * IN, kd = 8 * IN;
    P.caixa(kw, 0.03, kd, 0, 0.015, kz, bege, { rx: 0.08 });
    P.caixa(kw * 0.98, 0.014, kd * 0.92, 0, 0.035, kz + 0.004, begeE, { rx: 0.08 });
    /* cabo espiralado do teclado até a frente do gabinete (hélice em volta de uma curva Catmull-Rom) */
    { const base = [[-0.2, 0.02, kz - kd / 2], [-0.22, 0.03, kz - kd / 2 - 0.06], [-0.24, 0.025, D / 2 + 0.05], [-0.23, 0.02, D / 2 + 0.005]], pts = [], n = 140; let ant = null;
      for (let i = 0; i <= n; i++) { const t = i / n, f = t * (base.length - 1), k = Math.min(base.length - 2, Math.floor(f)), u = f - k, a = base[k], b = base[k + 1], p = a.map((v, j) => v + (b[j] - v) * u), ang = t * 22 * TAU; pts.push([p[0] + Math.cos(ang) * 0.006, p[1] + Math.sin(ang) * 0.006, p[2]]); ant = p; } void ant;
      P.tubo(pts, 0.0018, preto, { cabo: 1, curvo: true, seg: 6 }); }
    /* IMPRESSORA 5152 à direita */
    const ix = W / 2 + 0.26, iw = 16 * IN, id = 15 * IN, ih = 4 * IN;
    P.caixa(iw, ih, id, ix, ih / 2, 0, bege);
    P.caixa(iw * 0.86, 0.01, id * 0.36, ix, ih + 0.005, -id * 0.18, K.plastico(0x2b2b2b, 0.5));   /* tampa escura sobre a cabeça */
    P.caixa(0.06, 0.012, 0.004, ix + iw * 0.3, ih * 0.5, id / 2 + 0.002, K.metal(0xd4d4d8, 0.3));
    [-1, 1].forEach((s) => P.sub(ix + s * iw * 0.42, ih + 0.01, -id * 0.05, { parte: 'tracao' + (s < 0 ? 'E' : 'D') }, (Q) => { Q.cil(0.016, 0.016, 0.02, 0, 0, 0, preto, { rz: PI / 2, seg: 16 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; Q.cil(0.0012, 0.0012, 0.004, 0, Math.cos(a) * 0.018, Math.sin(a) * 0.018, aco, { rx: a, seg: 5 }); } }));
    P.sub(ix - iw * 0.36, ih - 0.006, -id * 0.16, { parte: 'cabeca' }, (Q) => { Q.caixa(0.04, 0.03, 0.045, 0, 0, 0, K.plastico(0x111111, 0.5)); Q.caixa(0.012, 0.012, 0.012, 0, -0.006, 0.026, K.metal(0x6b7280, 0.4)); });
    P.cil(0.004, 0.004, iw * 0.84, ix, ih - 0.004, -id * 0.13, aco, { rz: PI / 2, seg: 10 });
    P.tubo([[ix - iw * 0.2, ih * 0.4, -id / 2 + 0.01], [ix - iw * 0.3, 0.02, -id / 2 - 0.07], [W / 2 + 0.03, 0.02, -id / 2 - 0.09], [W / 2 - 0.08, 0.05, -id / 2 + 0.02]], 0.005, K.plastico(0xc9c2ae, 0.6), { curvo: true, seg: 6 });   /* [378ª] cabo paralelo até o computador */
  }

  /* ═════════════ 4. runtime ═════════════ */
  const RTS = new Map();
  class PcRT {
    constructor(g, c) {
      this.g = g; this.obj = c.obj; this.T = c.T; const T = this.T; this.mats = []; this.geos = []; this.texs = [];
      const P = {}; g.traverse((x) => { const k = x.userData && x.userData.parte; if (k && !P[k]) P[k] = x; }); this.P = P;
      this.discoA = this.obj.pcDiscoA !== false; this.trincoA = this.discoA; this.t = 0; this.ledT = 0; this.teclas = new Map(); this.impr = null;
      const self = this;
      this.dos = new DOS({ disco: this.discoA, temB: false, aoDisco: (d) => self.drive(d), plotter: () => self.plotter(), imprimir: (ls) => self.imprimir(ls) });
      /* tela */
      this.cv = document.createElement('canvas'); this.cv.width = 720; this.cv.height = 350; this.gc = this.cv.getContext('2d'); this.gc.fillStyle = '#000'; this.gc.fillRect(0, 0, 720, 350);
      this.tex = new T.CanvasTexture(this.cv); this.tex.colorSpace = T.SRGBColorSpace; this.tex.minFilter = T.LinearFilter; this.tex.generateMipmaps = false; this.texs.push(this.tex);
      const mt = materialTela(T, this.tex); this.mats.push(mt);
      const H = 5.5 * IN, mh = 11 * IN, md = 14 * IN;
      const geo = new T.PlaneGeometry(0.25, 0.19, 16, 12); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, 0.012 * (1 - (x * x) / (0.125 * 0.125 * 2) - (y * y) / (0.095 * 0.095 * 2))); } geo.computeVertexNormals(); this.geos.push(geo);   /* tela levemente abaulada */
      this.tela = new T.Mesh(geo, mt); this.tela.position.set(0, H + 0.02 + mh * 0.5, md * 0.31 - 0.016); this.tela.userData.parte = 'tela'; g.add(this.tela);
      this.montarTeclas(); this.montarPapel();
      ['A', 'B'].forEach((u) => this.poseDrive(u));
      if (this.obj.pcLigado) this.ligar();
      g.userData.pc321 = this;
    }
    montarTeclas() {
      const T = this.T, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const g = cv.getContext('2d'); g.fillStyle = '#d9d2c2'; g.fillRect(0, 0, 1024, 1024);
      const n = TECLADO.length, cols = 10, cw = 1024 / cols, ch = 1024 / Math.ceil(n / cols);
      const rot = { Escape: 'Esc', Backspace: '←', Tab: '⇆', Enter: '↵', Control: 'Ctrl', Shift: '⇧', ShiftR: '⇧', Alt: 'Alt', ' ': '', CapsLock: 'Caps', NNumLock: 'Num', NScrollLock: 'Scr' };
      TECLADO.forEach((t, i) => { const cx = (i % cols) * cw, cy = Math.floor(i / cols) * ch; g.fillStyle = /^F\d|Escape|Tab|Control|Shift|Alt|CapsLock|Backspace|Enter|^N/.test(t.k) ? '#a8a091' : '#ddd6c6'; g.fillRect(cx + 2, cy + 2, cw - 4, ch - 4); g.fillStyle = '#222'; g.font = 'bold ' + Math.round(ch * 0.42) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(rot[t.k] != null ? rot[t.k] : t.k.replace(/^N/, '').toUpperCase().slice(0, 4), cx + cw / 2, cy + ch / 2); });
      const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; this.texs.push(tex);
      const mTopo = new T.MeshStandardMaterial({ map: tex, roughness: 0.65 }), mCorpo = new T.MeshStandardMaterial({ color: 0xcfc8b6, roughness: 0.7 }); this.mats.push(mTopo, mCorpo);
      const D = 16 * IN, kz = D / 2 + 0.17, kd = 8 * IN, u = 0.019, x0 = -0.235, z0 = kz - kd / 2 + 0.03;
      const grp = new T.Group(); grp.rotation.x = 0.08; grp.position.set(0, 0.0465, kz);   /* [378ª] "faces invisíveis": o grupo girava em volta de um ponto 37 cm atrás do teclado, e as 83 teclas afundavam 3 cm para dentro dele */ this.g.add(grp); this.grpTeclas = grp;
      TECLADO.forEach((t, i) => {
        const w = t.w * u - 0.002, gb = new T.BoxGeometry(w, 0.009, u - 0.002); this.geos.push(gb);
        const gt = new T.PlaneGeometry(w * 0.9, (u - 0.002) * 0.85); const uv = gt.attributes.uv, cx = (i % 10) / 10, cy = 1 - (Math.floor(i / 10) + 1) / Math.ceil(TECLADO.length / 10), sw = 0.1, sh = 1 / Math.ceil(TECLADO.length / 10);
        for (let j = 0; j < uv.count; j++) uv.setXY(j, cx + uv.getX(j) * sw, cy + uv.getY(j) * sh); this.geos.push(gt);
        const m = new T.Mesh(gb, mCorpo), top = new T.Mesh(gt, mTopo); top.rotation.x = -PI / 2; top.position.y = 0.0046; m.add(top);
        const x = t.k.startsWith('N') ? x0 + 0.38 + (t.x - 0.3) : (t.k.startsWith('F') && /^F\d+$/.test(t.k) ? x0 + t.x : x0 + 0.045 + t.x);
        m.position.set(x, 0, z0 + t.y * u - kz); m.userData.y0 = 0; m.userData.parte = 'tecla'; grp.add(m);
        const k = t.k.toLowerCase(); this.teclas.set(k.startsWith('n') && k.length > 1 && t.k.startsWith('N') ? t.k : k, m);
      });
    }
    montarPapel() {
      const T = this.T, W = 20 * IN, ih = 4 * IN, iw = 16 * IN, id = 15 * IN, ix = W / 2 + 0.26;
      this.cvP = document.createElement('canvas'); this.cvP.width = 512; this.cvP.height = 1024; this.gP = this.cvP.getContext('2d'); this.limparPapel();
      this.texP = new T.CanvasTexture(this.cvP); this.texP.colorSpace = T.SRGBColorSpace; this.texP.wrapT = T.RepeatWrapping; this.texs.push(this.texP);
      const m = new T.MeshStandardMaterial({ map: this.texP, roughness: 0.9, side: T.DoubleSide }); this.mats.push(m);
      const geo = new T.PlaneGeometry(iw * 0.82, 0.22); this.geos.push(geo);
      const p = new T.Mesh(geo, m); p.position.set(ix, ih + 0.1, -id * 0.18); p.rotation.x = -0.25; p.userData.parte = 'papel'; this.g.add(p); this.papel = p;
    }
    limparPapel() { const g = this.gP; g.fillStyle = '#f2f2ea'; g.fillRect(0, 0, 512, 1024); for (let y = 0; y < 1024; y += 32) { g.fillStyle = 'rgba(160,200,170,.25)'; g.fillRect(0, y, 512, 16); } for (let y = 8; y < 1024; y += 16) [10, 502].forEach((x) => { g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }); this.linhaP = 2; if (this.texP) this.texP.needsUpdate = true; }
    imprimir(ls) { this.impr = { ls: ls.slice(), i: 0, c: 0, t: 0 }; }
    tickImpr(dt) {
      const I = this.impr; if (!I) return; I.t += dt; const P = this.P, W = 20 * IN, iw = 16 * IN, ix = W / 2 + 0.26;
      const porSeg = 80; while (I.t > 1 / porSeg && I.i < I.ls.length) { I.t -= 1 / porSeg; const l = I.ls[I.i]; if (I.c < l.length) { const g = this.gP; g.fillStyle = '#1f2937'; g.font = 'bold 10px "Courier New", monospace'; g.fillText(l[I.c], 24 + I.c * 6, 40 + (this.linhaP % 60) * 16); I.c++; if (this.obj.pcSom !== false && I.c % 2) AG().Som.clique(0.05, 4200); } else { I.i++; I.c = 0; this.linhaP++; } this.texP.needsUpdate = true; }
      const col = I.i < I.ls.length ? I.c : 0; if (P.cabeca) P.cabeca.position.x = ix - iw * 0.36 + col / 80 * iw * 0.72;
      this.texP.offset.y = -(this.linhaP % 64) / 64; if (P.tracaoE) P.tracaoE.rotation.x = -this.linhaP * 0.25; if (P.tracaoD) P.tracaoD.rotation.x = -this.linhaP * 0.25;
      if (I.i >= I.ls.length) this.impr = null;
    }
    ligar() { this.dos.disco = this.discoA && this.trincoA; this.dos.ligar(); this.ligado = true; }
    desligar() { this.dos.desligar(); this.ligado = false; }
    drive(d) { this.ledT = Math.max(this.ledT, d || 1); if (this.obj.pcSom !== false) AG().Som.disquete(d || 1); }
    plotter() { const Pl = window.Plotter321; if (!Pl) return false; return Pl.enviar(Pl.programa('bezier'), this.g.getWorldPosition(new this.T.Vector3())); }
    poseDrive(u) {
      const P = this.P, D = 16 * IN, disco = P['disco' + u], tr = P['trinco' + u], tem = u === 'A' ? this.discoA : false, fechado = u === 'A' ? this.trincoA : false;
      if (disco) { disco.userData.alvoZ = tem ? D / 2 + 0.011 - 0.075 : D / 2 + 0.011 + 0.09; disco.visible = tem || disco.position.z > D / 2 - 0.05; }
      if (tr) tr.userData.alvoR = fechado ? 0 : -PI / 2;   /* trinco vertical = fechado; horizontal = aberto */
    }
    /** tecla (do teclado real) → DOS + a tecla do 3D desce */
    tecla(e) {
      const k = (e.key || '').toLowerCase(), m = this.teclas.get(k === 'shift' && e.location === 2 ? 'shiftr' : k);
      if (m) { m.position.y = -0.0035; m.userData.t = 0.09; }
      if (this.obj.pcSom !== false) { AG().Som.clique(0.22, 2200 + Math.random() * 500); setTimeout(() => AG().Som.clique(0.12, 3000), 18); }   /* clique duplo da mola que flamba (buckling spring) */
      this.dos.tecla(e);
    }
    tick(dt) {
      this.t += dt; const P = this.P;
      this.dos.tick(dt);
      if (this.dos.sujo || this.dos.modo !== 'off' || this._decai > 0) { this.dos.desenhar(this.gc); this.tex.needsUpdate = true; this._decai = this.dos.sujo ? 0.6 : (this._decai || 0) - dt; this.dos.sujo = false; }
      this.teclas.forEach((m) => { if (m.userData.t > 0) { m.userData.t -= dt; if (m.userData.t <= 0) m.position.y = 0; } });
      ['A', 'B'].forEach((u) => { const d = P['disco' + u], tr = P['trinco' + u]; if (d && d.userData.alvoZ != null) { d.position.z += (d.userData.alvoZ - d.position.z) * Math.min(1, dt * 6); const D = 16 * IN; d.visible = (u === 'A' && this.discoA) || d.position.z > D / 2 + 0.02; } if (tr && tr.userData.alvoR != null) tr.rotation.z += (tr.userData.alvoR - tr.rotation.z) * Math.min(1, dt * 10); });
      this.ledT = Math.max(0, this.ledT - dt); const led = P.ledA; if (led) led.traverse((x) => { if (x.isMesh) x.scale.setScalar(this.ledT > 0 && Math.floor(this.t * 12) % 2 ? 1.35 : 1); });
      if (this._ledM === undefined && led) { const T = this.T; this._ledM = new T.MeshBasicMaterial({ color: 0xff2a1a }); this.mats.push(this._ledM); led.traverse((x) => { if (x.isMesh) { x.userData.m0 = x.material; } }); }
      if (led) led.traverse((x) => { if (x.isMesh) x.material = this.ledT > 0 ? this._ledM : x.userData.m0; });
      this.tickImpr(dt);
      this.tela.material.uniforms.brilho.value = this.ligado ? 1 : 0;
    }
    dispose() { this.texs.forEach((t) => t.dispose()); this.mats.forEach((m) => m.dispose()); this.geos.forEach((g) => g.dispose()); }
  }
  function depois(g, c) { const obj = c.obj; if (!obj || !c.T) return; const ant = RTS.get(obj.id); if (ant) try { ant.dispose(); } catch (e) { /* ignora */ } RTS.set(obj.id, new PcRT(g, c)); }
  (function laco() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(laco, 600); return; } if (E._pc321) return; E._pc321 = true;
    E.porQuadro.push((dt) => { RTS.forEach((rt, id) => { try { if (rt.estudo321) return; let n = rt.g, ok = false; while (n) { if (n.type === 'Scene') { ok = true; break; } n = n.parent; } if (!ok) { rt.dispose(); RTS.delete(id); if (CAP && CAP.rt === rt) soltar(); return; } rt.tick(Math.min(0.1, dt || 0.016)); } catch (e) { /* ignora */ } }); });
  })();
  /* ═════════════ 5. digitar no PC (captura do teclado) ═════════════ */
  let CAP = null;
  function capturar(rt) {
    soltar(); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    const aviso = document.createElement('div'); aviso.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:100200;background:rgba(6,30,12,.92);color:#5dff8a;border:1px solid #22c55e;border-radius:8px;padding:6px 12px;font:13px "Courier New",monospace;pointer-events:none';
    aviso.textContent = '⌨️ Digitando no IBM PC 5150 — Esc para sair'; document.body.appendChild(aviso);
    const kd = (e) => { if (e.key === 'Escape') { soltar(); e.preventDefault(); e.stopPropagation(); return; } if (e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopPropagation(); rt.tecla(e); };
    document.addEventListener('keydown', kd, true);
    const ku = (e) => { e.stopPropagation(); }; document.addEventListener('keyup', ku, true);
    CAP = { rt, kd, ku, aviso }; AG().Som.pronto();
  }
  function soltar() { if (!CAP) return; document.removeEventListener('keydown', CAP.kd, true); document.removeEventListener('keyup', CAP.ku, true); CAP.aviso.remove(); CAP = null; }
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 600); return; } if (I._pc321) return; I._pc321 = true;
    I.registrar({ id: 'pc321', prioridade: 26, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'ibm-pc-5150' || m.dist > 3) return null; const rt = RTS.get(o.id); if (!rt) return null;
      let n = m.malha, parte = ''; while (n && !parte) { parte = n.userData && n.userData.parte || ''; n = n.parent; }
      const grava = (ch) => { Object.assign(o, ch); try { I.gravarObj(o.id, ch); } catch (e) { /* ignora */ } };
      if (parte === 'interruptor') return { rotulo: rt.ligado ? 'desligar o PC' : 'ligar o PC', executar: () => { AG().Som.pronto(); if (rt.ligado) { rt.desligar(); grava({ pcLigado: false }); } else { rt.ligar(); grava({ pcLigado: true }); } } };
      if (parte === 'trincoA') return { rotulo: rt.trincoA ? 'abrir o trinco da unidade A:' : 'fechar o trinco da unidade A:', executar: () => { rt.trincoA = !rt.trincoA; if (!rt.discoA) rt.trincoA = false; rt.poseDrive('A'); AG().Som.clique(0.2, 1400); if (rt.trincoA) rt.drive(0.6); } };
      if (parte === 'discoA' || parte === 'ledA' || /^disco/.test(parte)) return { rotulo: rt.discoA ? (rt.trincoA ? 'abra o trinco para tirar o disquete' : 'tirar o disquete da unidade A:') : 'inserir um disquete na unidade A:', executar: () => { if (rt.discoA && rt.trincoA) return; rt.discoA = !rt.discoA; if (!rt.discoA) rt.trincoA = false; rt.poseDrive('A'); grava({ pcDiscoA: rt.discoA }); AG().Som.clique(0.15, 900); } };
      /* [324ª] "deve ser possível utilizá-lo/acessá-lo como os PCs simulados (PCSim)" — E abre a tela do 5151 numa janela (a mesma máquina) */
      if (parte === 'tela' || parte === 'tecla' || parte === 'papel' || !parte) return { rotulo: rt.ligado ? 'usar o computador (abrir a tela)' : 'ligar o PC e abrir a tela', executar: () => { if (!rt.ligado) { rt.ligar(); grava({ pcLigado: true }); } if (window.IBMPCDos324) IBMPCDos324.abrir({ rt, aba: 'tela', voo: true }); else capturar(rt); } };   /* [325ª] com o voo da câmera até a tela e de volta */
      return null;
    } });
  })();
  /* disquete de 5¼" (objeto separado) */
  function disquete(P, c) {
    const { K } = c, s = 0.1334;
    P.caixa(s, 0.0016, s, 0, 0.0008, 0, K.plastico(0x0e0e0e, 0.75), { semArred: true });
    P.caixa(0.075, 0.0002, 0.03, -0.01, 0.0017, -0.045, K.plastico(0xf6f6ee, 0.85), { semArred: true });   /* etiqueta */
    P.cil(0.0145, 0.0145, 0.0002, 0, 0.0017, 0, K.plastico(0x5a4a3a, 0.5), { seg: 24 });   /* furo do eixo (mídia marrom) */
    P.caixa(0.012, 0.0002, 0.036, 0, 0.0017, 0.037, K.plastico(0x5a4a3a, 0.5), { semArred: true });   /* janela de leitura */
    P.caixa(0.006, 0.0002, 0.006, 0.06, 0.0017, -0.035, K.plastico(0x1e1e1e, 0.6), { semArred: true });   /* recorte de proteção contra gravação */
  }
  CC.reg('ibm-pc-5150', { rotulo: 'IBM PC 5150 (1981) — monitor 5151, teclado Model F, impressora 5152, PC DOS e BASIC simulados', icone: '🖥️', cat: 'eletronica',
    modelos: { completo: { rotulo: 'IBM PC 5150 com monitor 5151, teclado de 83 teclas e impressora 5152', w: 1.12, d: 0.72, h: 0.45, build: (P, c) => construir(P, c), depois: (g, c) => depois(g, c) } },
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">🖥️ IBM PC 5150</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn primary sm" id="pc-liga">⏻ Ligar/desligar</button><button type="button" class="btn secondary sm" id="pc-disco">💾 Disquete na A:</button><button type="button" class="btn secondary sm" id="pc-dig" title="Digitar no monitor do 3D sem sair da cena (Esc sai)">⌨️ Digitar no 3D</button><button type="button" class="btn secondary sm" id="pc-tela324" title="Abre a tela do 5151 numa janela, como os PCs simulados (a mesma máquina)">🖥️ Abrir a tela</button><button type="button" class="btn secondary sm" id="pc-cmd324" title="Todos os comandos do PC DOS com descrição, testáveis numa tela de época (nesta máquina)">📚 Comandos do DOS</button></div>'
      + '<label class="map-panel-field"><span>Desenho pixel a pixel (pontos/s)</span><select id="pc-vel">' + [[60, '60 (bem devagar)'], [400, '400'], [4000, '4 000'], [1e6, 'instantâneo']].map(([v, t]) => '<option value="' + v + '"' + ((+obj.pcVel || 400) === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="pc-som"' + (obj.pcSom !== false ? ' checked' : '') + '> sons (bipe, teclas, drive, impressora)</label>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">No 3D: E na chave vermelha (lateral) liga; E na tela/teclado abre a tela do 5151 (como os PCs simulados; Esc fecha); E no trinco e na fenda do drive A:. Comandos: DIR, TYPE README.TXT, BASIC, BRESENHAM, BEZIER, RUN PLOTTER, PRINT README.TXT.</div>'
      + '<button type="button" class="btn secondary sm" id="pc-estudo" style="margin-top:6px">🔬 Modo estudo (Bresenham e Bézier na tela)</button></div>',
    wireExtra: (panel, obj, ctx, salvar) => {
      const q = (s) => panel.querySelector(s), rt = () => RTS.get(obj.id);
      if (q('#pc-liga')) q('#pc-liga').onclick = () => { AG().Som.pronto(); const r = rt(); if (!r) return; if (r.ligado) { r.desligar(); salvar({ pcLigado: false }); } else { r.ligar(); salvar({ pcLigado: true }); } };
      if (q('#pc-disco')) q('#pc-disco').onclick = () => { const r = rt(); if (!r) return; r.discoA = !r.discoA; r.trincoA = r.discoA; r.poseDrive('A'); if (r.discoA) r.drive(0.6); salvar({ pcDiscoA: r.discoA }); };
      if (q('#pc-dig')) q('#pc-dig').onclick = () => { const r = rt(); if (!r) return; if (!r.ligado) r.ligar(); capturar(r); };
      if (q('#pc-tela324')) q('#pc-tela324').onclick = () => { const r = rt(); if (window.IBMPCDos324) IBMPCDos324.abrir({ rt: r || null, aba: 'tela' }); };
      if (q('#pc-cmd324')) q('#pc-cmd324').onclick = () => { const r = rt(); if (window.IBMPCDos324) IBMPCDos324.abrir({ rt: r || null, aba: 'comandos' }); };
      if (q('#pc-vel')) q('#pc-vel').onchange = (e) => { const v = +e.target.value; const r = rt(); if (r) r.dos.vel = v; salvar({ pcVel: v }); };
      if (q('#pc-som')) q('#pc-som').onchange = (e) => salvar({ pcSom: e.target.checked });
      if (q('#pc-estudo')) q('#pc-estudo').onclick = () => window.EstudoAlgoritmos321 && EstudoAlgoritmos321.abrir({ aba: 'tela', origem: 'pc' });
    },
  });
  CC.reg('disquete-525', { rotulo: 'Disquete de 5¼" (160 KB, 1981)', icone: '💾', cat: 'eletronica', modelos: { padrao: { rotulo: 'Disquete de 5¼" com etiqueta', w: 0.1334, d: 0.1334, h: 0.002, build: (P, c) => disquete(P, c) } } });
  window.IBMPC321 = { RTS, DOS, materialTela, capturar, soltar, get capturado() { return CAP; }, PROGS, README, TECLADO };
})();
