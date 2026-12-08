/* js/estrutura-telhado-361.js — [361ª, lote E] MADEIRAS DO TELHADO (CAIBRO, RIPA, TERÇA, SARRAFO), ESTRUTURA DE MADEIRA DA COBERTURA TRANSLÚCIDA,
 * OBJETO TELHA (TIPOS DO MERCADO), TELHADO CONFIGURÁVEL, ORBS DA CUMEEIRA NA "TELHA (TELHADO DE 2 ÁGUAS)" E TIJOLOS (VIDRO E OUTROS) COMO TEXTURA
 * (window.EstruturaTelhado361).
 *
 * Pedidos (verbatim):
 *  • "Sobre os objetos tesoura (de telhado), deve-se ter um objeto 'caibro', outro objeto 'ripa', outro objeto 'terça'. São os objetos de madeira
 *    que compõem o telhado."
 *  • "Tem um objeto que é a cobertura translúcida (telha de fibra de vidro, domus). Deve haver alguma estrutura em madeira que possa ter ajustes,
 *    assim como esse objeto tem para poder servir de tesoura (de telha) para ela."
 *  • "Deve ter um novo objeto, o objeto Telha. Pesquise sobre tipos, medidas, formatos usados no mercado. Telhas cerâmicas, de fibrocimento,
 *    metálicas, onduladas etc. Já tem o objeto 'Telha (telhado de 2 águas)', no 'Ver em 3D', no 'Modo Edição', ao estar o objeto selecionado, deve
 *    ter orbs brancos para controlar as quinas de cima também, assim como aparece nas 4 extremidades da parte de baixo desse objeto."
 *  • "Deve-se ter um novo objeto telhado, com diversos tipos de controle."
 *  • "Sobre os objetos tijolo, deve ter o tijolo de vidro. [...] As paredes, pilares, vigas, patamares, escadas e pisos devem poder ter texturas de
 *    acordo com esses tipos de tijolos. Componha o padrão de formação de textura para cada tipo de tijolo e a sistemática de repetição. Para os
 *    controles de textura, deve ter o espaçamento entre eles."
 *
 * O QUE FAZ
 *  • Objeto "Madeira de telhado" (madeira-telhado361): caibro 5 × 6 cm, ripa 1,5 × 5 cm, terça 6 × 12 cm, sarrafo 2,5 × 10 cm, viga 6 × 16 cm; o
 *    comprimento é a Largura da Forma (gira como qualquer objeto). Madeira com veio.
 *  • "Estrutura de madeira para cobertura" (estrutura-cobertura361): tesouras (banzo, pernas, pendural, escoras) a cada X m, terças por água,
 *    caibros e ripas opcionais, inclinação, vão e comprimento ajustáveis — 1 água (para a telha translúcida inclinada) ou 2 águas.
 *  • Objeto "Telha" (telha361): colonial (capa e canal), portuguesa, romana, francesa, americana, plan, fibrocimento ondulada 6 mm, metálica
 *    trapezoidal TP-40, metálica ondulada, translúcida ondulada e shingle — cada uma com as medidas usuais (nota 207); várias numa fiada (qtd).
 *  • "Telhado" (telhado361): contorno retangular, 1, 2 ou 4 águas, inclinação (%), beiral, cumeeira, material da telha (cerâmica, fibrocimento,
 *    metálica, translúcida), oitões e calha — tudo pela janela.
 *  • "Telha (telhado de 2 águas)" no Modo Edição do 3D: além dos 4 orbs das quinas de baixo (os do contorno), 2 orbs nas pontas da cumeeira —
 *    mire, segure e mova a mira: a altura da cumeeira muda (a inclinação acompanha); solte para gravar (Ctrl+Z).
 *  • Tijolos como textura: tijolo de vidro (19 × 19 × 8 cm, liso/ondulado/xadrez/canelado), maciço, baiano (8 furos), laminado, bloco de concreto e
 *    cobogó — o desenho do ladrilho com junta (espaçamento ajustável, padrão 1 cm) e assentamento (a prumo ou em amarração). Entram nas listas de
 *    texturas da Escada e do Patamar (que leem a lista do Piso) e no Piso, e nos materiais das faces da parede.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const opts = (lst, v) => lst.map(([k, t]) => '<option value="' + k + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>').join('');

  /* ═════════════ tijolos como textura ═════════════ */
  const TIJOLOS = {
    tijVidro: { rot: '🧱 Tijolo de vidro 19 × 19 cm (liso)', w: 0.19, h: 0.19, desenho: 'vidro', cor: '#bfe1ec' },
    tijVidroOnd: { rot: '🧱 Tijolo de vidro 19 × 19 cm (ondulado)', w: 0.19, h: 0.19, desenho: 'vidroOnd', cor: '#b5d9e6' },
    tijVidroXad: { rot: '🧱 Tijolo de vidro 19 × 19 cm (xadrez)', w: 0.19, h: 0.19, desenho: 'vidroXad', cor: '#c4e2ee' },
    tijVidroCan: { rot: '🧱 Tijolo de vidro 19 × 9 cm (canelado, meio)', w: 0.19, h: 0.09, desenho: 'vidroCan', cor: '#bcdde8' },
    tijMacico: { rot: '🧱 Tijolo maciço 19 × 5 cm (em amarração)', w: 0.19, h: 0.05, desenho: 'macico', cor: '#a85a3c', amarra: true },
    tijBaiano: { rot: '🧱 Tijolo baiano 8 furos 19 × 19 cm (aparente)', w: 0.19, h: 0.19, desenho: 'baiano', cor: '#b5643f', amarra: true },
    tijLaminado: { rot: '🧱 Tijolo laminado 23 × 5,5 cm (em amarração)', w: 0.23, h: 0.055, desenho: 'macico', cor: '#9b4b31', amarra: true },
    blocoConcreto: { rot: '🧱 Bloco de concreto 39 × 19 cm (em amarração)', w: 0.39, h: 0.19, desenho: 'bloco', cor: '#a3a39c', amarra: true },
    cobogo361: { rot: '🧱 Cobogó 39 × 39 cm (vazado, a prumo)', w: 0.39, h: 0.39, desenho: 'cobogo', cor: '#e4ddd0' },
  };
  function desenharTijolo(g, N, t, junta) {
    const W = N, H = Math.round(N * t.h / t.w * (t.amarra ? 2 : 1)), jm = Math.max(1, junta / t.w * N);
    g.canvas.height = H; g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, W, H);
    const linhas = t.amarra ? 2 : 1, hL = H / linhas;
    for (let r = 0; r < linhas; r++) { const off = t.amarra && r % 2 ? W / 2 : 0; for (let k = -1; k < 2; k++) { const x0 = k * W + off + jm / 2, y0 = r * hL + jm / 2, w = W - jm, h = hL - jm; if (x0 > W || x0 + w < 0) continue;
      const gr = g.createLinearGradient(x0, y0, x0 + w, y0 + h); gr.addColorStop(0, t.cor); gr.addColorStop(1, shade(t.cor, -0.18)); g.fillStyle = gr; g.fillRect(x0, y0, w, h);
      if (/vidro/.test(t.desenho)) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, w * 0.02); g.strokeRect(x0 + w * 0.08, y0 + h * 0.08, w * 0.84, h * 0.84);
        if (t.desenho === 'vidroOnd') { g.strokeStyle = 'rgba(255,255,255,.35)'; for (let i = 1; i < 6; i++) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x0 + x, y0 + i * h / 6 + Math.sin(x / w * Math.PI * 4) * h * 0.03); g.stroke(); } }
        if (t.desenho === 'vidroXad') { g.strokeStyle = 'rgba(255,255,255,.3)'; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x0 + i * w / 5, y0); g.lineTo(x0 + i * w / 5, y0 + h); g.moveTo(x0, y0 + i * h / 5); g.lineTo(x0 + w, y0 + i * h / 5); g.stroke(); } }
        if (t.desenho === 'vidroCan') { g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 8; i++) g.fillRect(x0 + i * w / 8, y0, w / 16, h); }
        const rg = g.createRadialGradient(x0 + w * 0.3, y0 + h * 0.3, 1, x0 + w * 0.3, y0 + h * 0.3, w * 0.6); rg.addColorStop(0, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(x0, y0, w, h); }
      else if (t.desenho === 'baiano') { g.fillStyle = 'rgba(40,20,10,.55)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.fillRect(x0 + w * (0.1 + i * 0.21), y0 + h * (0.18 + j * 0.42), w * 0.15, h * 0.24); }
      else if (t.desenho === 'bloco') { g.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 4000 * w * h / (N * N); i++) g.fillRect(x0 + Math.random() * w, y0 + Math.random() * h, 1.5, 1.5); }
      else if (t.desenho === 'cobogo') { g.fillStyle = '#3d3a35'; [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].forEach(([fx, fy]) => { g.beginPath(); g.arc(x0 + fx * w, y0 + fy * h, w * 0.16, 0, Math.PI * 2); g.fill(); }); }
      else { g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 60; i++) g.fillRect(x0 + Math.random() * w, y0 + Math.random() * h, 2, 2); } } }
  }
  function shade(hex, f) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, m = (v) => Math.round(cl(v + v * f, 0, 255)); return '#' + [m(r), m(g), m(b)].map((v) => v.toString(16).padStart(2, '0')).join(''); }
  const CACHE = {};
  function texTijolo(T, chave, junta) {
    const t = TIJOLOS[chave]; if (!t) return null; junta = cl(num(junta, 0.01), 0, 0.05); const k = chave + ':' + junta; if (CACHE[k]) return CACHE[k];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d'); desenharTijolo(g, 256, t, junta);
    const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.userData = { metros: [t.w + junta, (t.h + junta) * (t.amarra ? 2 : 1)] };
    CACHE[k] = tx; return tx;
  }
  /* entra na lista do Piso (que a Escada, o Patamar e o Piso leem) — o PisoCustom desenha pelo seu próprio material; aqui registramos o padrão */
  (function registrarPadroes(n) {
    const PC = window.PisoCustom; if (!PC || !PC.PADROES) { if (n < 200) setTimeout(() => registrarPadroes(n + 1), 300); return; }
    Object.keys(TIJOLOS).forEach((k) => { if (!PC.PADROES[k]) PC.PADROES[k] = TIJOLOS[k].rot; });
    /* material do padrão: o PisoCustom pergunta por materialPadrao(T, chave, obj); para os tijolos respondemos aqui (junta = obj.juntaTijolo361) */
    if (typeof PC.materialPadrao === 'function' && !PC._tij361) { PC._tij361 = true; const m0 = PC.materialPadrao; PC.materialPadrao = function (eng, obj, T0) { const chave = obj && obj.padrao; if (TIJOLOS[chave]) { const T = T0 || (eng && eng.THREE); const tx = texTijolo(T, chave, obj && obj.juntaTijolo361); const t2 = tx.clone(); t2.needsUpdate = true; t2.repeat.set(1 / tx.userData.metros[0], 1 / tx.userData.metros[1]);   /* UVs em metros (como os desenhos do Piso) */ const mt = new T.MeshStandardMaterial({ map: t2, roughness: /vidro/.test(TIJOLOS[chave].desenho) ? 0.15 : 0.85, metalness: 0, transparent: /vidro/.test(TIJOLOS[chave].desenho), opacity: /vidro/.test(TIJOLOS[chave].desenho) ? 0.88 : 1 }); mt.userData.metrosLadrilho = tx.userData.metros; return mt; } return m0.apply(this, arguments); }; }
  })(0);
  /* faces da parede: os tijolos entram na lista de materiais (com a textura desenhada) */
  (function registrarParede(n) {
    const PF = window.ParedeFaces326; if (!PF || !PF.MATS || !PF.TEX359) { if (n < 200) setTimeout(() => registrarParede(n + 1), 300); return; }
    Object.keys(TIJOLOS).forEach((k) => { const t = TIJOLOS[k]; if (PF.MATS.some(([x]) => x === k)) return; PF.MATS.push([k, t.rot.replace('🧱 ', '')]); PF.COR_PAD[k] = 0xffffff;
      PF.TEX359[k] = { m: t.w + 0.01, brilho: /vidro/.test(t.desenho) ? 80 : 6, f(g, N) { desenharTijolo(g, N, t, 0.01); } }; });
  })(0);

  /* ═════════════ objetos do catálogo ═════════════ */
  (function registrar(n) {
    const OD = window.ObjDet; if (!OD || !OD.registrar) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (OD.REG.telha361) return;
    /* — madeiras do telhado — */
    const PECAS = { caibro: ['Caibro 5 × 6 cm', 0.05, 0.06], ripa: ['Ripa 1,5 × 5 cm', 0.05, 0.015], terca: ['Terça 6 × 12 cm', 0.06, 0.12], sarrafo: ['Sarrafo 2,5 × 10 cm', 0.10, 0.025], viga: ['Viga de madeira 6 × 16 cm', 0.06, 0.16] };
    const modMad = {}; Object.keys(PECAS).forEach((k) => { const [rot, b, h] = PECAS[k]; modMad[k] = { rotulo: rot + ' (comprimento = largura da Forma)', info: 'Peça de madeira serrada do telhado', w: 3, d: b, h, build: (P, c) => { const { K, W } = c; P.caixa(W, h, b, 0, h / 2, 0, K.madeira(0x9a6a3c, 'serrada'), { semArred: true }); } }; });
    OD.registrar('madeira-telhado361', { rotulo: 'Madeira de telhado (caibro, ripa, terça, sarrafo, viga)', padrao: 'caibro', icone: '🪵', modelos: modMad });

    /* — estrutura de madeira para cobertura (tesouras + terças + caibros + ripas) — */
    function estrutura(P, c) {
      const { K, W, D, obj } = c, s = Object.assign({ aguas: 1, incl: 15, esp: 1.5, tercas: 3, caibros: true, ripas: false }, (obj && obj.est361) || {});
      const mad = K.madeira(0x9a6a3c, 'serrada'), a = cl(num(s.incl, 15), 3, 45) * Math.PI / 180, vao = D, H = s.aguas === 2 ? Math.tan(a) * vao / 2 : Math.tan(a) * vao;
      const nT = Math.max(2, Math.round(W / cl(num(s.esp, 1.5), 0.6, 4)) + 1);
      for (let i = 0; i < nT; i++) {
        const x = -W / 2 + 0.03 + i * (W - 0.06) / (nT - 1);
        P.caixa(0.06, 0.12, vao, x, 0.06, 0, mad, { semArred: true });   /* banzo inferior (linha) */
        if (s.aguas === 2) { const L = Math.hypot(vao / 2, H); [-1, 1].forEach((k) => P.caixa(0.06, 0.12, L, x, 0.12 + H / 2, k * vao / 4, mad, { rx: k * a, semArred: true })); P.caixa(0.06, H, 0.08, x, 0.12 + H / 2, 0, mad, { semArred: true }); [-1, 1].forEach((k) => { const Le = Math.hypot(vao / 4, H / 2); P.caixa(0.05, 0.08, Le, x, 0.12 + H / 4, k * vao / 8, mad, { rx: -k * Math.atan2(H / 2, vao / 4), semArred: true }); }); }
        else { const L = Math.hypot(vao, H); P.caixa(0.06, 0.12, L, x, 0.12 + H / 2, 0, mad, { rx: a, semArred: true }); P.caixa(0.06, H, 0.08, x, 0.12 + H / 2, -vao / 2 + 0.04, mad, { semArred: true }); P.caixa(0.06, H / 2, 0.08, x, 0.12 + H / 4, 0, mad, { semArred: true }); }
      }
      /* terças ao longo de x, sobre as pernas */
      const nTe = cl(Math.round(num(s.tercas, 3)), 2, 10), aguas = s.aguas === 2 ? [-1, 1] : [1];
      aguas.forEach((k) => { for (let j = 0; j < nTe; j++) { const f = j / (nTe - 1), zz = s.aguas === 2 ? k * (vao / 2) * (1 - f) : vao / 2 - f * vao, yy = s.aguas === 2 ? 0.12 + H * f : 0.12 + H * f; P.caixa(W, 0.12, 0.06, 0, yy + 0.12, zz, mad, { semArred: true }); } });
      if (s.caibros) aguas.forEach((k) => { const L = s.aguas === 2 ? Math.hypot(vao / 2, H) : Math.hypot(vao, H); for (let x = -W / 2 + 0.25; x <= W / 2 - 0.2; x += 0.5) P.caixa(0.05, 0.06, L, x, 0.12 + 0.15 + H / 2, s.aguas === 2 ? k * vao / 4 : 0, mad, { rx: (s.aguas === 2 ? k : 1) * a, semArred: true }); });
      if (s.ripas) aguas.forEach((k) => { const L = s.aguas === 2 ? Math.hypot(vao / 2, H) : Math.hypot(vao, H), n = Math.floor(L / 0.35); for (let j = 0; j <= n; j++) { const f = j / Math.max(1, n), zz = s.aguas === 2 ? k * (vao / 2) * (1 - f) : vao / 2 - f * vao; P.caixa(W, 0.015, 0.05, 0, 0.12 + 0.21 + H * f, zz, mad, { semArred: true }); } });
    }
    OD.registrar('estrutura-cobertura361', {
      rotulo: 'Estrutura de madeira para cobertura (tesouras, terças, caibros, ripas) — serve à cobertura translúcida e a telhas', padrao: 'tesouras', icone: '🏗️',
      painelExtra: (obj) => { const s = Object.assign({ aguas: 1, incl: 15, esp: 1.5, tercas: 3, caibros: true, ripas: false }, obj.est361 || {}); return '<div class="map-panel-section"><div class="map-panel-section-title">🏗️ Estrutura</div>'
        + '<label class="map-panel-field"><span>Águas</span><select id="e361-aguas">' + opts([[1, '1 água (telha translúcida inclinada)'], [2, '2 águas (cumeeira no meio)']], s.aguas) + '</select></label>'
        + '<label class="map-panel-field"><span>Inclinação (°)</span><input type="number" id="e361-incl" min="3" max="45" step="1" value="' + s.incl + '"></label>'
        + '<label class="map-panel-field" title="Distância entre tesouras (a Largura da Forma é o comprimento da estrutura; a Profundidade, o vão)"><span>Tesouras a cada (m)</span><input type="number" id="e361-esp" min="0.6" max="4" step="0.1" value="' + s.esp + '"></label>'
        + '<label class="map-panel-field"><span>Terças por água</span><input type="number" id="e361-tercas" min="2" max="10" step="1" value="' + s.tercas + '"></label>'
        + '<label class="map-panel-field"><span>Caibros (a cada 50 cm)</span><input type="checkbox" id="e361-caibros"' + (s.caibros ? ' checked' : '') + '></label>'
        + '<label class="map-panel-field"><span>Ripas (a cada 35 cm)</span><input type="checkbox" id="e361-ripas"' + (s.ripas ? ' checked' : '') + '></label>'
        + '<div style="font-size:11px;opacity:.75">Para a cobertura translúcida: mesma largura e inclinação dela; a telha vai por cima das terças (sem caibros nem ripas).</div></div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { const up = (p) => salvar({ est361: Object.assign({}, obj.est361 || {}, p) }); const q = (s) => panel.querySelector(s);
        q('#e361-aguas')?.addEventListener('change', (e) => up({ aguas: +e.target.value })); ['incl', 'esp', 'tercas'].forEach((k) => q('#e361-' + k)?.addEventListener('change', (e) => up({ [k]: num(String(e.target.value).replace(',', '.'), 1) }))); ['caibros', 'ripas'].forEach((k) => q('#e361-' + k)?.addEventListener('change', (e) => up({ [k]: e.target.checked }))); },
      modelos: { tesouras: { rotulo: 'Tesouras de madeira com terças (vão 3,7 m × 4 m)', info: 'Ajuste águas, inclinação, espaçamento, terças, caibros e ripas', w: 4, d: 3.72, h: 1.2, build: estrutura } },
    });

    /* — Telha (unidades do mercado) — */
    const TELHAS = {
      colonial: ['Colonial (capa e canal) 46 × 18 cm', 0.18, 0.46], portuguesa: ['Portuguesa 40 × 24 cm', 0.24, 0.40], romana: ['Romana 41 × 22 cm', 0.22, 0.41], francesa: ['Francesa 40 × 24 cm (encaixe)', 0.24, 0.40],
      americana: ['Americana 42 × 26 cm', 0.26, 0.42], plan: ['Plan 46 × 18 cm', 0.18, 0.46], fibrocimento: ['Fibrocimento ondulada 6 mm — 244 × 110 cm', 1.10, 2.44], trapezoidal: ['Metálica trapezoidal TP-40 — 300 × 98 cm (útil)', 0.98, 3.0],
      onduladaMetal: ['Metálica ondulada 17 mm — 200 × 95 cm', 0.95, 2.0], translucida: ['Translúcida ondulada (fibra) — 244 × 50 cm', 0.50, 2.44], shingle: ['Shingle asfáltico 100 × 33 cm', 1.0, 0.33],
    };
    const COR = { colonial: 0xb4552f, portuguesa: 0xb85b34, romana: 0xa94c2c, francesa: 0xb3542f, americana: 0x9e4a2b, plan: 0xb05a35, fibrocimento: 0xb8b8b2, trapezoidal: 0xc9ced4, onduladaMetal: 0xc5cbd2, translucida: 0xdfe9e6, shingle: 0x4b4f55 };
    function ondulada(T, larg, comp, ondas, amp, trap) { const nx = Math.max(8, ondas * (trap ? 4 : 12)), g = new T.PlaneGeometry(larg, comp, nx, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = (x / larg + 0.5) * ondas; const f = trap ? (((u % 1) + 1) % 1 < 0.35 ? 1 : ((u % 1) + 1) % 1 < 0.5 ? 1 - (((u % 1) - 0.35) / 0.15) : ((u % 1) + 1) % 1 < 0.85 ? 0 : (((u % 1) - 0.85) / 0.15)) : (0.5 + 0.5 * Math.cos(u * Math.PI * 2)); p.setZ(i, f * amp); } g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; }
    function telha(P, c) {
      const { T, K, obj } = c, s = Object.assign({ qtd: 1 }, (obj && obj.telha361) || {}), tp = OD.modeloDe(obj) || 'colonial', [, larg, comp] = TELHAS[tp] || TELHAS.colonial, n = cl(Math.round(num(s.qtd, 1)), 1, 40);
      const mat = tp === 'translucida' ? new T.MeshStandardMaterial({ color: COR[tp], transparent: true, opacity: 0.6, roughness: 0.4, side: T.DoubleSide }) : /trap|ondulMetal|onduladaMetal/.test(tp) ? (K.metal ? K.metal(COR[tp], 0.35) : K.pintado(COR[tp])) : K.pintado(COR[tp]);
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * larg * 0.92;
        if (tp === 'colonial' || tp === 'plan') { const r0 = larg / 2; const canal = new T.CylinderGeometry(r0, r0 * 0.85, comp, 18, 1, true, Math.PI / 2, Math.PI); canal.rotateX(Math.PI / 2); P.add(canal, mat, x, r0, 0, { tinta: true }); if (tp === 'colonial' && i < n - 1) { const capa = new T.CylinderGeometry(r0 * 0.9, r0 * 0.75, comp, 18, 1, true, -Math.PI / 2, Math.PI); capa.rotateX(Math.PI / 2); P.add(capa, mat, x + larg * 0.46, r0 * 1.4, 0); } }
        else if (tp === 'fibrocimento' || tp === 'onduladaMetal' || tp === 'translucida') P.add(ondulada(T, larg, comp, Math.round(larg / (tp === 'fibrocimento' ? 0.177 : 0.076)), tp === 'fibrocimento' ? 0.051 : 0.017, false), mat, x, 0.002, 0);
        else if (tp === 'trapezoidal') P.add(ondulada(T, larg, comp, 4, 0.04, true), mat, x, 0.002, 0);
        else if (tp === 'shingle') { P.caixa(larg, 0.004, comp, x, 0.002, 0, mat); for (let k = 0; k < 3; k++) P.caixa(0.004, 0.0045, comp * 0.45, x - larg / 2 + (k + 1) * larg / 4, 0.003, comp * 0.27, K.pintado(0x2b2e33)); }
        else { /* portuguesa, romana, francesa, americana: corpo plano com onda (canal + capa) */ P.add(ondulada(T, larg, comp, tp === 'francesa' ? 3 : 1, tp === 'americana' ? 0.035 : 0.05, false), mat, x, 0.003, 0); P.caixa(larg * 0.9, 0.012, 0.02, x, 0.01, -comp / 2 + 0.01, mat); }
      }
    }
    const modT = {}; Object.keys(TELHAS).forEach((k) => { const [rot, w, d] = TELHAS[k]; modT[k] = { rotulo: 'Telha ' + rot, info: 'Unidade real do mercado (nota 207); "Quantidade" monta uma fiada', w, d, h: 0.06, build: telha }; });
    OD.registrar('telha361', { rotulo: 'Telha (cerâmica, fibrocimento, metálica, translúcida, shingle)', padrao: 'colonial', icone: '🟫',
      painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">🟫 Telha</div><label class="map-panel-field"><span>Quantidade na fiada</span><input type="number" id="t361-q" min="1" max="40" step="1" value="' + ((obj.telha361 && obj.telha361.qtd) || 1) + '"></label></div>',
      wireExtra: (panel, obj, ctx, salvar) => panel.querySelector('#t361-q')?.addEventListener('change', (e) => salvar({ telha361: Object.assign({}, obj.telha361 || {}, { qtd: cl(Math.round(+e.target.value || 1), 1, 40) }) })),
      modelos: modT });

    /* — Telhado configurável — */
    function telhado(P, c) {
      const { T, K, W, D, obj } = c, s = Object.assign({ aguas: 2, incl: 30, beiral: 0.5, material: 'ceramica', oitao: true, calha: false, cumeeira: true }, (obj && obj.telhado361) || {});
      const a = cl(num(s.incl, 30), 0, 60) * Math.PI / 180, b = cl(num(s.beiral, 0.5), 0, 1.5), et = 0.04;
      const cores = { ceramica: 0xa4533e, fibrocimento: 0xb8b8b2, metalica: 0xc9ced4, translucida: 0xdfe9e6, shingle: 0x4b4f55 };
      const mat = s.material === 'translucida' ? new T.MeshStandardMaterial({ color: cores.translucida, transparent: true, opacity: 0.55, side: T.DoubleSide }) : s.material === 'metalica' && K.metal ? K.metal(cores.metalica, 0.35) : K.pintado(cores[s.material] || cores.ceramica);
      const parede = K.pintado(0xe7e1d6), cap = K.pintado(0x7a3524);
      if (s.aguas === 1) { const H = Math.tan(a) * D, L = Math.hypot(D, H) + b; P.caixa(W + 2 * b, et, L, 0, H / 2, b / 2 * Math.cos(a), mat, { rx: a, semArred: true }); if (s.oitao) [-1, 1].forEach((k) => { const sh = new T.Shape([new T.Vector2(-D / 2, 0), new T.Vector2(D / 2, 0), new T.Vector2(-D / 2, H)]); P.extrudar(sh, 0.12, k * (W / 2 - 0.06), 0, 0, parede, { ry: Math.PI / 2 }); }); if (s.calha) P.caixa(W + 2 * b, 0.12, 0.15, 0, -b * Math.sin(a), D / 2 + b * Math.cos(a), K.pintado(0x9ca3af)); return; }
      if (s.aguas === 4) { const H = Math.tan(a) * Math.min(W, D) / 2, r = Math.min(W, D) / 2, v = [[-W / 2 - b, 0, -D / 2 - b], [W / 2 + b, 0, -D / 2 - b], [W / 2 + b, 0, D / 2 + b], [-W / 2 - b, 0, D / 2 + b], [-(W / 2 - r), H, 0], [W / 2 - r, H, 0]]; const f = [[0, 1, 5, 4], [2, 3, 4, 5], [1, 2, 5], [3, 0, 4]], pos = []; f.forEach((q) => { if (q.length === 4) pos.push(...v[q[0]], ...v[q[2]], ...v[q[1]], ...v[q[0]], ...v[q[3]], ...v[q[2]]); else pos.push(...v[q[0]], ...v[q[2]], ...v[q[1]]); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const mt = mat.clone ? mat.clone() : mat; if (mt.side != null) mt.side = T.DoubleSide; P.add(g, mt, 0, 0, 0); if (s.cumeeira && W !== D) P.cilDeitado(0.06, Math.abs(W - D), 'x', 0, H + 0.02, 0, cap, { seg: 10 }); return; }
      const H = Math.tan(a) * D / 2, L = Math.hypot(D / 2, H) + b;
      [-1, 1].forEach((k) => P.caixa(W + 2 * b, et, L, 0, H / 2 - Math.sin(a) * b / 2, k * (D / 4 + Math.cos(a) * b / 2), mat, { rx: k * a, semArred: true }));
      if (s.cumeeira) P.cilDeitado(0.07, W + 2 * b + 0.02, 'x', 0, H + et, 0, cap, { seg: 12 });
      if (s.oitao) [-1, 1].forEach((k) => { const sh = new T.Shape([new T.Vector2(-D / 2, 0), new T.Vector2(D / 2, 0), new T.Vector2(0, H)]); P.extrudar(sh, 0.12, k * (W / 2 - 0.06), 0, 0, parede, { ry: Math.PI / 2 }); });
      if (s.calha) [-1, 1].forEach((k) => P.caixa(W + 2 * b, 0.12, 0.15, 0, -Math.sin(a) * b, k * (D / 2 + Math.cos(a) * b), K.pintado(0x9ca3af)));
    }
    OD.registrar('telhado361', { rotulo: 'Telhado configurável (1, 2 ou 4 águas, inclinação, beiral, material, oitões, calha)', padrao: 'retangular', icone: '🏠',
      painelExtra: (obj) => { const s = Object.assign({ aguas: 2, incl: 30, beiral: 0.5, material: 'ceramica', oitao: true, calha: false, cumeeira: true }, obj.telhado361 || {}); return '<div class="map-panel-section"><div class="map-panel-section-title">🏠 Telhado</div>'
        + '<label class="map-panel-field"><span>Águas</span><select id="th361-aguas">' + opts([[1, '1 água (meia-água)'], [2, '2 águas'], [4, '4 águas']], s.aguas) + '</select></label>'
        + '<label class="map-panel-field" title="Graus (30° ≈ 58 %; cerâmica pede 30–35 %, fibrocimento ≥ 9°, metálica ≥ 5°)"><span>Inclinação (°)</span><input type="number" id="th361-incl" min="0" max="60" step="1" value="' + s.incl + '"></label>'
        + '<label class="map-panel-field"><span>Beiral (m)</span><input type="number" id="th361-beiral" min="0" max="1.5" step="0.05" value="' + s.beiral + '"></label>'
        + '<label class="map-panel-field"><span>Material</span><select id="th361-mat">' + opts([['ceramica', 'Telha cerâmica'], ['fibrocimento', 'Fibrocimento'], ['metalica', 'Metálica'], ['translucida', 'Translúcida'], ['shingle', 'Shingle']], s.material) + '</select></label>'
        + ['oitao:Oitões (empenas)', 'cumeeira:Cumeeira', 'calha:Calhas no beiral'].map((x) => { const [k, t] = x.split(':'); return '<label class="map-panel-field"><span>' + t + '</span><input type="checkbox" id="th361-' + k + '"' + (s[k] ? ' checked' : '') + '></label>'; }).join('') + '</div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { const up = (p) => salvar({ telhado361: Object.assign({}, obj.telhado361 || {}, p) }); const q = (s) => panel.querySelector(s);
        q('#th361-aguas')?.addEventListener('change', (e) => up({ aguas: +e.target.value })); q('#th361-incl')?.addEventListener('change', (e) => up({ incl: num(e.target.value, 30) })); q('#th361-beiral')?.addEventListener('change', (e) => up({ beiral: num(String(e.target.value).replace(',', '.'), 0.5) })); q('#th361-mat')?.addEventListener('change', (e) => up({ material: e.target.value }));
        ['oitao', 'cumeeira', 'calha'].forEach((k) => q('#th361-' + k)?.addEventListener('change', (e) => up({ [k]: e.target.checked }))); },
      modelos: { retangular: { rotulo: 'Telhado retangular 8 × 6 m', info: 'Águas, inclinação, beiral, material, oitões, cumeeira e calhas pela janela', w: 8, d: 6, h: 2, build: telhado } } });
  })(0);

  /* ═════════════ orbs da cumeeira na "Telha (telhado de 2 águas)" ═════════════ */
  const ORB = { grupo: null, cena: null, esf: [], drag: null, hover: null };
  const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  function cumeeira(v, o) {
    const PC = window.PisoCustom, CR = window.CustomRoof; if (!PC || !CR) return null; const pp = PC.dados(o), cfg = CR.cfgDe(o); if (!pp || !pp.contorno || pp.contorno.length < 3) return null;
    const xs = pp.contorno.map((p) => p[0]), ys = pp.contorno.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), lx = x1 - x0, ly = y1 - y0, longoX = lx >= ly;
    const meio = longoX ? (y0 + y1) / 2 : (x0 + x1) / 2, curto = longoX ? ly : lx, ag = +cfg.aguas || 2, a = (+cfg.inclinacao || 30) * Math.PI / 180;
    const meia = ag === 1 ? curto : curto / 2, H = Math.tan(a) * meia; let A0 = longoX ? x0 : y0, A1 = longoX ? x1 : y1;
    if (ag === 4) { A0 += meia; A1 -= meia; if (A1 < A0) A0 = A1 = (A0 + A1) / 2; } else if (ag === 3) A1 -= meia;
    const linha = ag === 1 ? (longoX ? y0 : x0) : meio, P = (aa) => (longoX ? [aa, linha] : [linha, aa]);
    const m = v._engine && v._engine._pickMeshes && v._engine._pickMeshes.find((q) => q.userData && q.userData.pick && q.userData.pick.ref === o); const yb = m ? m.getWorldPosition(new v._engine.THREE.Vector3()).y : ((o.piso || 0) * ((v._map && v._map.alturaPiso) || 2.8) + (+o.elevacao || 0));
    return [P(A0), P(A1)].map(([lx2, ly2]) => { const r = rot(lx2, ly2, o.angulo || 0); return { x: (o.x || 0) + r[0], y: yb + num(o.altura, 0.1) + H, z: (o.y || 0) + r[1] }; }).concat([{ H, meia, a, longoX }]);
  }
  function update3D(v) {
    const eng = v && v._engine; if (!eng || !eng.THREE || !eng.scene) return; const id = v._pisoEditId, o = id && (v._map.objects || []).find((x) => x.id === id && x.tipo === 'telha');
    if (!o || !v._modelarObjetosHabilitado) { if (ORB.grupo) ORB.grupo.visible = false; ORB.drag = null; return; }
    const T = eng.THREE; if (!ORB.grupo || ORB.cena !== eng.scene) { ORB.grupo = new T.Group(); ORB.grupo.name = 'telha361-cumeeira'; ORB.grupo.userData.semPick = true; ORB.cena = eng.scene; eng.scene.add(ORB.grupo); ORB.esf = []; }
    while (ORB.esf.length < 2) { const m = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true, opacity: 0.95 })); m.renderOrder = 999; m.raycast = () => {}; ORB.grupo.add(m); ORB.esf.push(m); }
    if (ORB.drag) seguir(v, eng, o);
    const C = cumeeira(v, o); if (!C) { ORB.grupo.visible = false; return; } ORB.grupo.visible = true; const cam = eng.camera3 ? eng.camera3.position : { x: 0, y: 0, z: 0 };
    [0, 1].forEach((k) => { const p = C[k], m = ORB.esf[k], d = Math.hypot(cam.x - p.x, cam.y - p.y, cam.z - p.z), r = Math.min(0.5, Math.max(0.05, d * 0.018)); m.position.set(p.x, p.y, p.z); m.userData.r = r; const q = ORB.drag ? true : (ORB.hover && ORB.hover.k === k); m.scale.setScalar(q ? r * 1.5 : r); m.material.color.setHex(q ? 0xffe066 : 0xffffff); });
    if (!ORB.drag) ORB.hover = document.pointerLockElement ? pick(eng.centerRay(v._camera)) : null;
  }
  function pick(ray) { const D = ray.dir, L = Math.hypot(D.x, D.y, D.z) || 1; let best = null; ORB.esf.forEach((m, k) => { if (!ORB.grupo.visible) return; const px = m.position.x - ray.origin.x, py = m.position.y - ray.origin.y, pz = m.position.z - ray.origin.z, t = (px * D.x + py * D.y + pz * D.z) / L; if (t <= 0) return; const d = Math.hypot(px - t * D.x / L, py - t * D.y / L, pz - t * D.z / L); if (d <= (m.userData.r || 0.1) * 2.2 && (!best || d < best.d)) best = { d, k }; }); return best; }
  function seguir(v, eng, o) {
    const C = cumeeira(v, o); if (!C) return; const info = C[2], p = C[ORB.drag.k], ray = eng.centerRay(v._camera);
    const hz = Math.hypot(p.x - ray.origin.x, p.z - ray.origin.z), dh = Math.hypot(ray.dir.x, ray.dir.z) || 1e-6, yMira = ray.origin.y + ray.dir.y * hz / dh;
    const base = p.y - info.H, H = Math.max(0, yMira + ORB.drag.off - base), incl = cl(Math.atan2(H, info.meia) * 180 / Math.PI, 0, 75); ORB.drag.off *= 0.8;
    const atual = window.CustomRoof.cfgDe(o).inclinacao; if (Math.abs((+atual || 0) - incl) < 0.05) return;
    o.telha = Object.assign({}, o.telha || {}, { inclinacao: +incl.toFixed(1) }); ORB.drag.mudou = true;
    try { if (!eng.rebuildObjectIncremental(o)) v._rebuildScene && v._rebuildScene(); } catch (e) { /* ignora */ }
  }
  function mouseDown3D(v) {
    const eng = v && v._engine, id = v && v._pisoEditId, o = id && (v._map.objects || []).find((x) => x.id === id && x.tipo === 'telha'); if (!o || !ORB.grupo || !ORB.grupo.visible) return false;
    const h = pick(eng.centerRay(v._camera)); if (!h) return false; const C = cumeeira(v, o), ray = eng.centerRay(v._camera), p = C[h.k], hz = Math.hypot(p.x - ray.origin.x, p.z - ray.origin.z), dh = Math.hypot(ray.dir.x, ray.dir.z) || 1e-6;
    ORB.drag = { k: h.k, id, antes: JSON.parse(JSON.stringify(o.telha || {})), off: p.y - (ray.origin.y + ray.dir.y * hz / dh) }; return true;
  }
  function mouseUp3D(v) {
    const d = ORB.drag; if (!d) return false; ORB.drag = null; const o = (v._map.objects || []).find((x) => x.id === d.id); if (!o || !d.mudou) return true;
    const depois = JSON.parse(JSON.stringify(o.telha || {})), ap = (t) => { [window.MapView && MapView._map, v._map].forEach((m) => { const x = m && (m.objects || []).find((q) => q.id === d.id); if (x) x.telha = JSON.parse(JSON.stringify(t)); }); try { v._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } try { DB.saveMap(v._map); } catch (e) { /* ignora */ } try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ } };
    try { History.push({ label: '🏠 Altura da cumeeira (orb no 3D)', undo: () => ap(d.antes), redo: () => ap(depois) }); } catch (e) { /* ignora */ } ap(depois); return true;
  }
  (function gancho(n) {
    const P = window.PisoCustomEdit; if (!P || !P.update3D) { if (n < 200) setTimeout(() => gancho(n + 1), 300); return; } if (P._t361) return; P._t361 = true;
    const u0 = P.update3D, d0 = P.mouseDown3D, m0 = P.mouseUp3D;
    P.update3D = function (v) { const r = u0.apply(this, arguments); try { update3D(v); } catch (e) { /* ignora */ } return r; };
    P.mouseDown3D = function (v, e) { try { if (mouseDown3D(v, e)) return true; } catch (er) { /* ignora */ } return d0.apply(this, arguments); };
    P.mouseUp3D = function (v) { let r = false; try { r = mouseUp3D(v); } catch (er) { /* ignora */ } return m0.apply(this, arguments) || r; };
  })(0);

  window.EstruturaTelhado361 = { TIJOLOS, texTijolo, desenharTijolo, cumeeira, ORB, update3D, mouseDown3D, mouseUp3D };
})();
