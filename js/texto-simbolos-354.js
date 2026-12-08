/* js/texto-simbolos-354.js — [354ª] símbolos no objeto Texto (✓ ✔ ✅ 🙈 🙉 🙊 👋 ✋ 🖐 🤚) com poucos polígonos (window.TextoSimbolos354).
 *
 * Pedido (verbatim): "Sobre o objeto Texto (acessível pela janela 'Ferramentas'), deve ser possível reconhecer caracteres como '✓', '✔' ou '✅',
 * também, '🙈', '🙉', '🙊', também, '👋', '✋', '🖐', '🤚' e caracteres que produzem esse tipo de desenho. Elabore um jeito simples de
 * representá-los, de modo que sejam feitos apenas com os polígonos necessários para preservar as características e não pesar na renderização."
 *
 * CAUSA: a fonte do Texto (js/modeler/modeler-font.js, DejaVu Sans, Latin + Latin-1) não tem esses caracteres — viravam "?". Os emojis ainda
 * ocupam 2 posições do texto (pares substitutos do UTF-16) e o gerador lê letra a letra: eram dois "?".
 *
 * O QUE FAZ: desenha cada símbolo como contornos retos (em unidades da fonte, 1000 por em) e os põe na tabela da fonte. O texto passa por um
 * filtro antes do gerador (ModelerMesh.textoMesh): os emojis viram um caractere só (área de uso privado U+E640…), e os modificadores (tom de
 * pele, U+FE0F/FE0E, ZWJ) saem. Cada símbolo: ✓ 6 pontos, ✔ 6, ✅ 34 (quadrado arredondado com o ✔ vazado), macacos ≈ 150, mãos ≈ 70 — a
 * mesma extrusão/chanfro das letras, sem textura, contornos também no 2D.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const area = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  /* externo = horário (área negativa, como o TrueType); furo = anti-horário */
  const ori = (P, furo) => ((area(P) > 0) === !furo ? P.slice().reverse() : P);
  const caminho = (formas) => formas.map(([P, furo]) => 'M' + ori(P, furo).map((p) => Math.round(p[0]) + ' ' + Math.round(p[1])).join('L') + 'Z').join('');
  const circ = (cx, cy, rx, ry, n) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P.push([cx + rx * Math.cos(a), cy + (ry == null ? rx : ry) * Math.sin(a)]); } return P; };
  const retR = (x0, y0, x1, y1, r, n) => { const P = [], k = n || 4; [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]].forEach(([cx, cy, q]) => { for (let i = 0; i <= k; i++) { const a = (q + i / k) * Math.PI / 2; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } }); return P; };
  const girar = (P, cx, cy, g) => { const c = Math.cos(g), s = Math.sin(g); return P.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
  const espelhar = (P, cx) => P.map(([x, y]) => [2 * cx - x, y]);
  const desloc = (P, dx, dy) => P.map(([x, y]) => [x + dx, y + dy]);
  const dedo = (x0, x1, y0, y1) => retR(x0, y0, x1, y1, (x1 - x0) / 2, 4);

  /* ─── símbolos ─── */
  const CHECK = [[90, 360], [190, 460], [330, 300], [690, 700], [790, 600], [330, 100]];
  const CHECK2 = [[60, 390], [200, 530], [330, 400], [690, 770], [830, 630], [330, 120]];
  function maos(tipo) {   /* palma + 4 dedos + polegar (pedaços separados por 10 unidades: sem sobreposição) */
    const F = [[retR(250, 0, 760, 400, 90, 4), false]];
    const dedos = [[262, 372, 790], [387, 497, 860], [512, 622, 840], [637, 747, 760]];
    dedos.forEach(([a, b, t], i) => { let P = dedo(a, b, 410, t); if (tipo === 'leque') P = girar(P, (a + b) / 2, 410, [0.32, 0.11, -0.11, -0.32][i]); F.push([P, false]); });
    let pol = dedo(0, 110, 0, 300); pol = girar(pol, 0, 0, 0.5); pol = desloc(pol, 120, 120);   /* polegar inclinado para fora, separado da palma (sem sobrepor) */ if (tipo === 'leque') pol = girar(pol, 240, 260, 0.25); F.push([pol, false]);
    return F;
  }
  function macaco(tipo) {
    const F = [[circ(500, 330, 360, 350, 28), false]];
    const orelha = (lado) => [circ(lado < 0 ? 62 : 938, 360, 68, 80, 12), false];
    const olhos = () => [[circ(375, 430, 48, 55, 10), true], [circ(625, 430, 48, 55, 10), true]];
    const boca = [circ(500, 165, 95, 40, 12), true];
    if (tipo === 'ver') { F.push(orelha(-1), orelha(1), [retR(220, 345, 780, 540, 40, 3), true], [retR(240, 365, 488, 520, 30, 3), false], [retR(512, 365, 760, 520, 30, 3), false], boca); }
    else if (tipo === 'ouvir') { F.push(...olhos(), boca, [retR(-10, 230, 125, 560, 40, 3), false], [retR(875, 230, 1010, 560, 40, 3), false]); }
    else { F.push(orelha(-1), orelha(1), ...olhos(), [retR(280, 90, 720, 285, 40, 3), true], [retR(300, 110, 700, 265, 30, 3), false]); }
    return F;
  }
  const quadro = () => [[retR(40, -60, 940, 840, 130, 5), false], [desloc(CHECK2.map(([x, y]) => [x * 0.86 + 40, y * 0.86 + 60]), 20, 0), true]];
  const ACENO = () => { const H = maos('reta').map(([P, f]) => [girar(P, 500, 0, -0.35), f]); H.push([[[40, 700], [90, 760], [150, 700], [100, 650]], false], [[[0, 560], [40, 620], [90, 560], [50, 505]], false]); return H; };
  const GLIFOS = {
    '✓': { a: 880, f: () => [[CHECK, false]] },
    '✔': { a: 900, f: () => [[CHECK2, false]] },
    '✅': { a: 980, f: quadro },
    '✋': { a: 900, f: () => maos('reta') },
    '': { a: 1080, f: () => macaco('ver'), emoji: '\u{1F648}' },
    '': { a: 1080, f: () => macaco('ouvir'), emoji: '\u{1F649}' },
    '': { a: 1080, f: () => macaco('falar'), emoji: '\u{1F64A}' },
    '': { a: 980, f: ACENO, emoji: '\u{1F44B}' },
    '': { a: 980, f: () => maos('leque'), emoji: '\u{1F590}' },
    '': { a: 900, f: () => maos('reta').map(([P, fu]) => [espelhar(P, 500), fu]), emoji: '\u{1F91A}' },
  };
  /* outros com o mesmo desenho: ☑ ✔️ ✓ pesado, 🗸, ✌ não (é outro gesto) */
  const ALIAS = { '☑': '✅', '\u{1F5F8}': '✓', '✔️': '✔', '\u{1F44C}': null };
  const MODIF = /[︎️‍]|\uD83C[\uDFFB-\uDFFF]/g;
  let mapa = null;
  function filtro(t) {
    if (!t || !/[☑✅✓✔✋\uD83D\uD83E]/.test(t)) return t;
    if (!mapa) { mapa = new Map(); Object.keys(GLIFOS).forEach((k) => { if (GLIFOS[k].emoji) mapa.set(GLIFOS[k].emoji, k); }); Object.keys(ALIAS).forEach((k) => { if (ALIAS[k]) mapa.set(k.replace(MODIF, ''), ALIAS[k]); }); }
    const s = String(t).replace(MODIF, '');
    let o = ''; for (const ch of s) o += mapa.get(ch) || ch;   /* for…of anda por código (emoji inteiro) */
    return o;
  }
  function instalar() {
    const F = window.ModelerFont, MM = window.ModelerMesh; if (!F || !F.data || !MM || typeof MM.textoMesh !== 'function') return false; if (MM._simb354) return true; MM._simb354 = true;
    Object.keys(GLIFOS).forEach((k) => { if (!F.data[k]) F.data[k] = { a: GLIFOS[k].a, p: caminho(GLIFOS[k].f()) }; });
    const t0 = MM.textoMesh;
    MM.textoMesh = function (params) { if (params && typeof params.texto === 'string') { const f = filtro(params.texto); if (f !== params.texto) params = Object.assign({}, params, { texto: f }); } return t0.call(this, params); };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 60) setTimeout(() => tentar(n + 1), 300); })(0);
  window.TextoSimbolos354 = { GLIFOS, filtro, caminho };
})();
