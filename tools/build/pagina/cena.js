/* pagina/cena.js: desenho em 3D feito em canvas comum, sem biblioteca: cada folha é um script do projeto, cada caixa é um pacote. */
(function () {
  'use strict';
  window.criarCena = function (cv, aoMudar) {
    const g = cv.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion:reduce)'); let W = 0, H = 0, folhas = [], caixas = [], t = 0, giro = -0.5, alvoGiro = -0.5, altura = 0.42, tocando = false, visivel = true, ult = 0, pend = 0, cor = {};
    const lerCor = () => { const s = getComputedStyle(document.documentElement); cor = { papel: s.getPropertyValue('--folha').trim(), linha: s.getPropertyValue('--linha').trim(), marca: s.getPropertyValue('--marca').trim(), escuro: s.colorScheme === 'dark' }; };
    const mist = (h, f) => { const n = parseInt(h.slice(1), 16), c = (k) => Math.max(0, Math.min(255, Math.round((n >> k & 255) * f))); return 'rgb(' + c(16) + ',' + c(8) + ',' + c(0) + ')'; };
    const TOPO = 3.1, L = 1, suave = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
    let sR = 0, cR = 1, sA = 0, cA = 1, esc = 1, ox = 0, oy = 0;
    const proj = (x, y, z) => { const a = x * cR - z * sR, b = x * sR + z * cR, d = 15 / (15 + b * cA - y * sA); return [ox + a * d * esc, oy - (y * cA + b * sA) * d * esc, b * cA - y * sA]; };
    function face(P, c, b) { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); g.fillStyle = c; g.fill(); if (b) { g.strokeStyle = b; g.stroke(); } }
    /** tamanhos (KB) dos scripts e o alvo de cada pacote (KB já compactado) */
    function montar(tam, alvo, fator) {
      const antes = folhas.length; caixas = []; folhas = []; let c = null;
      tam.forEach((k, i) => { const v = k * fator; if (!c || (c.kb + v > alvo && c.n)) { c = { kb: 0, n: 0, ini: i }; caixas.push(c); } c.kb += v; c.n++; folhas.push({ c, kb: k, ordem: c.n }); });
      const col = Math.max(1, Math.ceil(Math.sqrt(caixas.length * 1.5))), lin = Math.ceil(caixas.length / col), passo = Math.min(1.7, 9.5 / Math.max(col, lin * 1.25)); caixas.forEach((x, i) => { const r = Math.floor(i / col), n = r === lin - 1 ? caixas.length - r * col : col; x.x = ((i % col) - (n - 1) / 2) * passo; x.z = (r - (lin - 1) / 2) * passo * 1.05; x.s = passo * 0.36; });
      const N = folhas.length, lado = Math.ceil(Math.sqrt(N * 1.6)), pf = 9.6 / lado; folhas.forEach((f, i) => { const r = Math.floor(i / lado); f.x = ((i % lado) - (lado - 1) / 2) * pf; f.z = (r - (N / lado - 1) / 2) * pf; f.y = TOPO + Math.sin(i * 12.9898) * 0.35; f.s = pf * (0.24 + Math.min(0.2, Math.sqrt(f.kb) / 60)); f.at = i / N * 0.72; });
      aoMudar && aoMudar(caixas.length, N); return antes;
    }
    function desenhar() {
      const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineWidth = 0.7;
      sR = Math.sin(giro); cR = Math.cos(giro); sA = Math.sin(altura); cA = Math.cos(altura); esc = W / 13.4; ox = W / 2; oy = H * 0.7;
      caixas.forEach((c) => { c.d = proj(c.x, 0, c.z)[2]; c.cheia = 0; });
      const ar = []; folhas.forEach((f) => { const k = (t - f.at) / 0.26; if (k >= 1) { f.c.cheia++; return; } const q = suave(k), y = f.y * (1 - q) + (0.35 + Math.sin(q * Math.PI) * 1.1) * q, s = f.s * (1 - q) + f.c.s * 0.34 * q, x = f.x * (1 - q) + f.c.x * q, z = f.z * (1 - q) + f.c.z * q; ar.push([proj(x, y, z)[2], x, y, z, s, q]); });
      const som = proj(0, 0, 0); g.fillStyle = cor.escuro ? 'rgba(0,0,0,.22)' : 'rgba(26,36,43,.06)'; g.beginPath(); g.ellipse(som[0], som[1], esc * 5.2, esc * 5.2 * sA * 0.8, 0, 0, 7); g.fill();
      [...caixas].sort((a, b) => b.d - a.d).forEach((c) => {
        const s = c.s, alt = s * 1.5, V = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([a, b]) => [c.x + a, c.z + b]), bai = V.map((v) => proj(v[0], 0, v[1])), cim = V.map((v) => proj(v[0], alt, v[1])), nivel = c.cheia / c.n, pronta = nivel >= 1;
        const lados = [0, 1, 2, 3].map((i) => { const j = (i + 1) % 4; return { i, j, d: (bai[i][2] + bai[j][2]) / 2, luz: [0.72, 0.86, 1, 0.8][i] }; }).sort((a, b) => b.d - a.d);
        face([cim[0], cim[1], cim[2], cim[3]], mist('#7d5530', 1));
        lados.slice(0, 2).forEach((l) => face([bai[l.i], bai[l.j], cim[l.j], cim[l.i]], mist('#9a6b3f', l.luz)));
        if (!pronta && nivel > 0) { const h2 = alt * nivel * 0.9; face(V.map((v) => proj(c.x + (v[0] - c.x) * 0.94, h2, c.z + (v[1] - c.z) * 0.94)), cor.papel, cor.linha); }
        lados.slice(2).forEach((l) => face([bai[l.i], bai[l.j], cim[l.j], cim[l.i]], mist('#c8935a', l.luz)));
        if (pronta) { face(cim, mist('#dcae7c', 1)); const f1 = 0.16; face([[-f1, -1], [f1, -1], [f1, 1], [-f1, 1]].map(([a, b]) => proj(c.x + a * s, alt, c.z + b * s)), cor.marca); }
      });
      ar.sort((a, b) => b[0] - a[0]).forEach((a) => { const [, x, y, z, s, q] = a, i = q * 2.4, c = Math.cos(i) * s, e = Math.sin(i) * s; face([[-s, -s * 1.3], [s, -s * 1.3], [s, s * 1.3], [-s, s * 1.3]].map(([p, r]) => proj(x + p, y + r * e / s * 0.8, z + r * c / s)), cor.papel, cor.escuro ? '#6b7d86' : '#a9b6bc'); });
    }
    const pedir = () => { if (!pend && visivel) pend = requestAnimationFrame(quadro); };
    function quadro(ag) { pend = 0; const dt = Math.min(60, ag - ult || 16); ult = ag; if (tocando) { t += dt / 6200; if (t >= 1.02) { t = 1.02; tocando = false; } } const dg = alvoGiro - giro; giro += dg * Math.min(1, dt / 120); desenhar(); if (tocando || Math.abs(dg) > 0.002) pedir(); }
    const medir = () => { W = cv.clientWidth; H = cv.clientHeight; if (W) pedir(); }; new ResizeObserver(medir).observe(cv); new IntersectionObserver((e) => { visivel = e[0].isIntersecting; ult = performance.now(); if (visivel) pedir(); }).observe(cv);
    let px = null; cv.addEventListener('pointerdown', (e) => { px = e.clientX; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', (e) => { if (px == null) return; alvoGiro -= (e.clientX - px) * 0.009; px = e.clientX; pedir(); }); ['pointerup', 'pointercancel'].forEach((n) => cv.addEventListener(n, () => { px = null; }));
    cv.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { alvoGiro += e.key === 'ArrowLeft' ? 0.25 : -0.25; e.preventDefault(); pedir(); } });
    lerCor(); return { montar, tocar() { if (calmo.matches) { t = 1.02; tocando = false; } else { t = -0.06; tocando = true; } ult = performance.now(); pedir(); }, pronto() { t = 1.02; tocando = false; pedir(); }, tema() { lerCor(); pedir(); }, ir(x) { t = x; tocando = false; W = cv.clientWidth; H = cv.clientHeight; giro = alvoGiro; desenhar(); } };
  };
})();
