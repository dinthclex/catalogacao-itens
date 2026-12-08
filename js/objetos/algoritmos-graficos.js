/* =====================================================================================================================
 * js/objetos/algoritmos-graficos.js — [321ª rodada] CoreAlgoritmosGraficos: BRESENHAM (como no artigo de 1965) e DE CASTELJAU (curvas de Bézier),
 * a história dos algoritmos e os SONS procedurais (Web Audio) da plotter Calcomp 565 e do IBM PC 5150 — window.CoreAlgoritmosGraficos.
 *
 * Pedido verbatim: "Faça uma pesquisa sobre o Jack Elton Bresenham e seu algoritmo para desenhar linhas em matrizes. Deve ter uma explicação
 * detalhada sobre este algoritmo e seu funcionamento nos objetos 'Plotter Calcomp 565' e 'IBM PC' [...] O algoritmo de Bézier (ou de De
 * Casteljau) deve ser pesquisado e implementado no mesmo nível de detalhamento também. A história do desenvolvimento dos algoritmos, de quem os
 * desenvolveu, as circunstâncias e onde trabalhavam, anos e época devem estar presentes no modo estudo [...]" (prompt "bresenham e Bèzier":
 * bresenhamLine com matemática inteira, deCasteljauBezier recursivo, dossiês históricos, Bézier → segmentos → Bresenham → passos da plotter
 * com som pela Web Audio API).
 *
 * BRESENHAM, J. E. "Algorithm for computer control of a digital plotter", IBM Systems Journal 4(1), 1965, p. 25–30 (baseado na palestra "An
 * incremental algorithm for digital plotting", ACM National Conference, Denver, 30/08/1963). A plotter dá UM dos 8 movimentos M1…M8 (Figura 1)
 * por pulso, numa malha de 1/100 de polegada. Para o segmento D1→D2:
 *   Δa, Δb = |Δx|, |Δy| (ou trocados, conforme o octante — Tabela 1);   ∇1 = 2Δb − Δa
 *   para i = 1…Δa:  se ∇i < 0 → executa m1 (passo "reto") e ∇i+1 = ∇i + 2Δb;  se ∇i ≥ 0 → executa m2 (passo diagonal) e ∇i+1 = ∇i + 2Δb − 2Δa.
 * O octante sai de três variáveis booleanas X = (Δx ≥ 0), Y = (Δy ≥ 0), Z = (|Δx| − |Δy| ≥ 0) e das funções F(X,Y,Z) e G(X,Y) (m1 e m2).
 * Só somas, subtrações e comparações (2Δb e 2Δa são somas ou deslocamentos de 1 bit): 333 posições de memória no IBM 1401 (que controlava a
 * IBM 1627 = Calcomp 565), ~1,5 ms entre incrementos — contra 513 posições e 2,4 ms do XMOVE de F. G. Stockton (CACM, 1963).
 * DE CASTELJAU: P(t) por interpolações lineares repetidas: P_i^(r) = (1 − t)·P_i^(r−1) + t·P_{i+1}^(r−1), até sobrar um ponto.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';

  /* ═════════════ 1. BRESENHAM ═════════════ */
  /** Movimentos da plotter (Figura 1 do artigo): M1 = +x, M2 = +x+y, M3 = +y, M4 = −x+y, M5 = −x, M6 = −x−y, M7 = −y, M8 = +x−y */
  const MOV = { 1: [1, 0], 2: [1, 1], 3: [0, 1], 4: [-1, 1], 5: [-1, 0], 6: [-1, -1], 7: [0, -1], 8: [1, -1] };
  /** Tabela 1 do artigo: (X, Y, Z) → octante, troca de eixos (Δa = |Δy|?), m1 e m2 */
  const TABELA1 = {
    '111': { oct: 1, troca: false, m1: 1, m2: 2 }, '110': { oct: 2, troca: true, m1: 3, m2: 2 },
    '101': { oct: 8, troca: false, m1: 1, m2: 8 }, '100': { oct: 7, troca: true, m1: 7, m2: 8 },
    '011': { oct: 4, troca: false, m1: 5, m2: 4 }, '010': { oct: 3, troca: true, m1: 3, m2: 4 },
    '001': { oct: 5, troca: false, m1: 5, m2: 6 }, '000': { oct: 6, troca: true, m1: 7, m2: 6 },
  };
  /** Classificação de um segmento como no artigo: { X, Y, Z, chave, oct, da, db, m1, m2 } */
  function octante(dx, dy) {
    const X = dx >= 0 ? 1 : 0, Y = dy >= 0 ? 1 : 0, ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy, Z = ax - ay >= 0 ? 1 : 0, chave = '' + X + Y + Z, t = TABELA1[chave];
    return { X, Y, Z, chave, oct: t.oct, da: t.troca ? ay : ax, db: t.troca ? ax : ay, m1: t.m1, m2: t.m2 };
  }
  /** Passos da plotter (formulação do artigo): [{ m (1..8), nabla (∇ antes do passo), x, y (depois do passo) }] — só inteiros, sem × nem ÷ */
  function bresenhamPassos(x0, y0, x1, y1) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const o = octante(x1 - x0, y1 - y0), out = [];
    const db2 = o.db + o.db, da2 = o.da + o.da;   /* 2Δb e 2Δa: somas (no 1401, deslocamento de 1 casa) */
    let nabla = db2 - o.da, x = x0, y = y0;
    for (let i = 1; i <= o.da; i++) {
      const m = nabla < 0 ? o.m1 : o.m2, d = MOV[m];
      out.push({ m, nabla, x: (x += d[0]), y: (y += d[1]) });
      nabla += nabla < 0 ? db2 : db2 - da2;
    }
    return out;
  }
  /** bresenhamLine(x0, y0, x1, y1) → [{x, y}] (o ponto inicial incluído) — a matriz de pixels/pontos de malha */
  function bresenhamLine(x0, y0, x1, y1) {
    const pts = [{ x: x0 | 0, y: y0 | 0 }]; bresenhamPassos(x0, y0, x1, y1).forEach((p) => pts.push({ x: p.x, y: p.y })); return pts;
  }

  /* ═════════════ 2. DE CASTELJAU ═════════════ */
  /** níveis da construção para um t: [[P0..Pn], [n pontos], …, [P(t)]] */
  function deCasteljauNiveis(P, t) {
    const niveis = [P.map((p) => p.slice ? p.slice() : [p.x, p.y, p.z || 0])];
    while (niveis[niveis.length - 1].length > 1) { const a = niveis[niveis.length - 1], b = []; for (let i = 0; i < a.length - 1; i++) b.push(a[i].map((v, k) => (1 - t) * v + t * a[i + 1][k])); niveis.push(b); }
    return niveis;
  }
  /** recursivo, como na formulação de De Casteljau: B(P0..Pn; t) = (1 − t)·B(P0..Pn−1; t) + t·B(P1..Pn; t) */
  function deCasteljauRec(P, t) {
    if (P.length === 1) return P[0].slice();
    const a = deCasteljauRec(P.slice(0, -1), t), b = deCasteljauRec(P.slice(1), t);
    return a.map((v, k) => (1 - t) * v + t * b[k]);
  }
  /** deCasteljauBezier(pontosControle, numPontos) → pontos da curva com t de 0 a 1 (pontos = [x, y] ou [x, y, z] ou {x, y, z}) */
  function deCasteljauBezier(pontosControle, numPontos) {
    const P = pontosControle.map((p) => (Array.isArray(p) ? p.slice() : [p.x, p.y, p.z || 0])), n = Math.max(2, numPontos | 0 || 32), out = [];
    for (let i = 0; i < n; i++) out.push(deCasteljauRec(P, i / (n - 1)));
    return out;
  }
  /** curva → polilinha → pontos inteiros da malha (Bresenham por segmento): o que a plotter executa */
  function curvaParaPassos(polilinha) {
    const passos = []; for (let i = 0; i < polilinha.length - 1; i++) { const a = polilinha[i], b = polilinha[i + 1]; bresenhamPassos(Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1])).forEach((p) => passos.push(p)); }
    return passos;
  }
  /** polinômios de Bernstein (a mesma curva, escrita como Bézier a publicou: soma dos pontos pesados) */
  function bernstein(n, i, t) { let c = 1; for (let k = 0; k < i; k++) c = c * (n - k) / (k + 1); return c * Math.pow(t, i) * Math.pow(1 - t, n - i); }

  /* ═════════════ 3. HISTÓRIA ═════════════ */
  const HISTORIA = {
    bresenham: [
      { a: '1937', t: 'Jack Elton Bresenham', d: 'Nasce em Clovis, Novo México (EUA). Formado em engenharia elétrica (Universidade do Novo México, 1959), faz mestrado e doutorado em engenharia industrial em Stanford.' },
      { a: '1959', t: 'Calcomp 565', d: 'A California Computer Products (Anaheim, Califórnia) lança a 565, a primeira plotter de tambor vendida em série: passos de 1/100 de polegada (0,254 mm), papel de 12 polegadas (11 de área útil) num rolo de 120 pés, caneta esferográfica levantada por um solenoide. A IBM a revende como IBM 1627 modelo 1, ligada aos IBM 1401 e 1620.' },
      { a: '1962', t: 'IBM, San Jose', d: 'Bresenham entra no laboratório de computação do Dr. Eugene Lindstrom, na IBM de San Jose (Califórnia). Um IBM 1401 — que também fazia a entrada e saída de um IBM 7090 — controlava uma Calcomp 565 de 11 polegadas. Os pedidos de desenho chegavam de vários departamentos e o programa de plotagem precisava ser rápido e caber na memória pequena do 1401.' },
      { a: '1962', t: 'O problema', d: 'O 1401 era uma máquina comercial, de aritmética decimal: multiplicar e dividir era caro (em alguns modelos, nem havia a instrução). Calcular y = y0 + (Δy/Δx)·(x − x0) a cada passo, com frações, era lento. Bresenham percebeu que bastava saber, a cada passo, qual dos dois pontos vizinhos da malha fica mais perto da reta — e que essa decisão pode ser carregada de um passo para o outro só com somas inteiras (o termo ∇).' },
      { a: '30/08/1963', t: 'ACM, Denver', d: 'Apresenta "An incremental algorithm for digital plotting" na Conferência Nacional da ACM, em Denver (Colorado).' },
      { a: '1965', t: 'IBM Systems Journal', d: 'Publica "Algorithm for computer control of a digital plotter" (vol. 4, nº 1, p. 25–30): os 8 movimentos M1…M8, a recorrência de ∇, a Tabela 1 dos octantes com as funções booleanas F(X,Y,Z) e G(X,Y). O programa do 1401 ocupava 333 posições de memória e levava ~1,5 ms entre incrementos (o XMOVE de Stockton, 1963: 513 posições e 2,4 ms). Agradece aos colegas D. Clark e A. Hoffman.' },
      { a: 'depois', t: 'Da plotter à tela', d: 'Como a tela de varredura também é uma malha (de pixels), o mesmo algoritmo passou a desenhar as linhas dos monitores — no IBM PC (1981), nos jogos, nas placas de vídeo e nas impressoras. Bresenham também criou o algoritmo de círculos por ponto médio (1977). Ficou 27 anos na IBM e depois foi professor (Winthrop University).' },
    ],
    bezier: [
      { a: '1959', t: 'Paul de Casteljau — Citroën', d: 'Matemático e físico, contratado pela Citroën (Paris) para levar a matemática ao desenho das carrocerias, que até então era copiado de maquetes e gabaritos de madeira. Cria as curvas e superfícies por "polos" (pontos de controle) e o algoritmo de interpolações lineares repetidas. A Citroën mantém tudo em segredo: os relatórios de 1959 e 1963 ficam internos.' },
      { a: '1962', t: 'Pierre Bézier — Renault', d: 'Engenheiro da Renault (onde trabalhou de 1933 a 1975), começa o UNISURF, sistema de CAD/CAM para desenhar e usinar as peças da carroceria em máquinas de comando numérico. As curvas são definidas por pontos de controle FORA da curva, que o projetista move: a curva segue, suave. Bézier publica (a partir de 1966) e o nome dele fica nas curvas.' },
      { a: '1970s', t: 'Bernstein e De Casteljau', d: 'Robin Forrest mostra (1972) que as curvas de Bézier são somas dos pontos de controle pesadas pelos polinômios de Bernstein (1912). Wolfgang Böhm e outros dão o crédito do algoritmo a De Casteljau, cujo trabalho só ficou conhecido fora da Citroën na década de 1970.' },
      { a: 'hoje', t: 'Em toda parte', d: 'Fontes TrueType (quadráticas) e PostScript/OpenType (cúbicas), SVG, Illustrator, o "caminho" dos programas de desenho, animações (easing) e as superfícies dos programas de CAD. O algoritmo de De Casteljau é o jeito estável de calcular e dividir essas curvas.' },
    ],
    maquinas: [
      { a: '1959', t: 'Calcomp 565 / IBM 1627', d: 'Tambor dentado move o papel (eixo Y); o carrinho da caneta corre num trilho (eixo X); motores de passo; 0,01" por passo; ~300 passos/s (18 000 por minuto, segundo a IBM; outras fontes citam 250); solenoide levanta a caneta.' },
      { a: '1981', t: 'IBM PC 5150', d: 'Intel 8088 a 4,77 MHz; 16 a 256 KB de RAM; disquetes de 5¼" (160 KB); vídeo monocromático (MDA: 80 × 25 caracteres de 9 × 14 pontos = 720 × 350, monitor 5151 de fósforo verde de longa persistência) ou colorido (CGA); teclado de 83 teclas (Model F, molas que "flambam"); impressora matricial 5152 (80 caracteres/s). Gabinete de 20 × 16 × 5,5 polegadas.' },
    ],
  };

  /* ═════════════ 4. SONS (Web Audio, gerados por código) ═════════════ */
  const Som = {
    ctx: null, ruido: null, on: true,
    pronto() { if (!this.on) return null; try { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; this.ctx = new C(); } if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; } catch (e) { return null; } },
    bufRuido() { const c = this.ctx; if (this.ruido) return this.ruido; const b = c.createBuffer(1, c.sampleRate * 0.25, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (this.ruido = b); },
    /** pulso de motor de passo (onda quadrada curtíssima) em t (s do AudioContext); freq conforme eixo e velocidade */
    passo(t, freq, vol) { const c = this.pronto(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = freq || 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || 0.035, t + 0.0005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.006); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.008); },
    /** zumbido contínuo (passos rápidos demais para pulsos separados) */
    zumbido(on, freq) { const c = this.pronto(); if (!c) return; if (on && !this._z) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = freq || 300; g.gain.value = 0.02; o.connect(g).connect(c.destination); o.start(); this._z = { o, g }; } if (this._z) { if (on) this._z.o.frequency.setTargetAtTime(freq || 300, c.currentTime, 0.05); else { try { this._z.o.stop(); } catch (e) { /* ignora */ } this._z = null; } } },
    /** clique de ruído (solenoide da caneta, tecla do Model F, passo do braço do disquete) */
    clique(forte, agudo) { const c = this.pronto(); if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.bufRuido(); f.type = 'bandpass'; f.frequency.value = agudo || 2500; f.Q.value = 1.2; g.gain.setValueAtTime(forte || 0.25, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.03); s.connect(f).connect(g).connect(c.destination); s.start(t, Math.random() * 0.2, 0.04); },
    /** bipe do alto-falante do PC (POST): onda quadrada pura */
    bipe(freq, dur) { const c = this.pronto(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'square'; o.frequency.value = freq || 896; g.gain.setValueAtTime(0.06, t); g.gain.setValueAtTime(0.06, t + (dur || 0.12)); g.gain.linearRampToValueAtTime(0, t + (dur || 0.12) + 0.01); o.connect(g).connect(c.destination); o.start(t); o.stop(t + (dur || 0.12) + 0.02); },
    /** motor do drive de disquete: grave + ruído, por "dur" segundos, com passos do braço */
    disquete(dur) { const c = this.pronto(); if (!c) return; const t = c.currentTime, d = dur || 1.6, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 50; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.15); g.gain.setValueAtTime(0.05, t + d - 0.2); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.05); for (let i = 0; i < 8; i++) setTimeout(() => this.clique(0.12, 900 + Math.random() * 400), 200 + i * (d * 1000 - 400) / 8 + Math.random() * 60); },
    fechar() { this.zumbido(false); try { if (this.ctx) this.ctx.close(); } catch (e) { /* ignora */ } this.ctx = null; this.ruido = null; },
  };

  window.CoreAlgoritmosGraficos = { MOV, TABELA1, octante, bresenhamPassos, bresenhamLine, deCasteljauNiveis, deCasteljauRec, deCasteljauBezier, curvaParaPassos, bernstein, HISTORIA, Som };
})();
