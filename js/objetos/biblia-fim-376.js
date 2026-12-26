/* =====================================================================================================================
 * js/objetos/biblia-fim-376.js — [376ª] FINAL DA LEITURA COM LUZ DE VELA — window.BibliaFim376.
 *
 * Pedido: "Após terminar a leitura: 'após terminar a leitura-2026-12-23 00-40-15.mp4'. Parece ser uma luz de fogo ou de vela. Deve ser
 * opcional esse final após a leitura, por padrão habilitado, no modo plano infnito e no modo normal do livro. Deve ser possível configurar quais
 * livros aparece essa animação de fim. Por padrão, apenas no livro de Apocalipse."
 *
 * O que mostra (≈ 7 s, como no vídeo): a página clareia até um clarão creme; surge, quase todo desfocado, um tinteiro com a pena junto de velas
 * acesas; corte para a mesa de escrita mais de longe, com a vela iluminando as folhas; clarão branco e a página volta. O clique pula o final.
 * O que não se mexe é desenhado uma vez, pequeno e já desfocado; por quadro só mudam as chamas e o clarão delas (barato até sem placa de vídeo).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const W = 640, H = 360, DUR = 7.2, T1 = 0.75, T2 = 3.7, T3 = 6.35;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sv = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rad = (g, x, y, r, cores) => { const q = g.createRadialGradient(x, y, 0, x, y, r); cores.forEach(([p, c]) => q.addColorStop(p, c)); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  /** desenha numa camada e devolve desfocada (px); sem "filter", reduz e amplia */
  function camada(px, fn) { const c = cv(W, H), g = c.getContext('2d'); fn(g); if (!px) return c; const d = cv(W, H), h = d.getContext('2d'); if ('filter' in h) { h.filter = 'blur(' + px + 'px)'; h.drawImage(c, 0, 0); } else { const k = Math.max(2, px), p = cv(W / k | 0, H / k | 0); p.getContext('2d').drawImage(c, 0, 0, p.width, p.height); h.drawImage(p, 0, 0, W, H); } return d; }
  const poli = (g, pts, cor) => { g.fillStyle = cor; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  function vela(g, x, y, l, h, cor) { const q = g.createLinearGradient(x - l / 2, 0, x + l / 2, 0); q.addColorStop(0, '#3a2413'); q.addColorStop(0.45, cor || '#c99a62'); q.addColorStop(1, '#4a2f1a'); g.fillStyle = q; g.beginPath(); g.moveTo(x - l / 2, y); g.quadraticCurveTo(x, y + l * 0.22, x + l / 2, y); g.lineTo(x + l / 2, y + h); g.lineTo(x - l / 2, y + h); g.closePath(); g.fill(); const t = g.createLinearGradient(0, y, 0, y + h * 0.7); t.addColorStop(0, 'rgba(255,196,110,.75)'); t.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = t; g.fillRect(x - l / 2, y, l, h * 0.7); }
  function pena(g, x0, y0, x1, y1, larg) {   /* pena de ave: haste curva e barbas com falhas */
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, P = (t, o) => { const c = Math.sin(t * Math.PI) * L * 0.07; return [x0 + dx * t + nx * (c + o), y0 + dy * t + ny * (c + o)]; };
    const lado = (s, cor) => { const p = []; for (let i = 0; i <= 40; i++) { const t = 0.26 + 0.74 * i / 40, f = Math.sin(Math.pow((t - 0.26) / 0.74, 0.62) * Math.PI) * larg * (s > 0 ? 1 : 0.62), falha = (i % 11 === 7 ? 0.55 : 1); p.push(P(t, s * f * falha)); } for (let i = 40; i >= 0; i--) p.push(P(0.26 + 0.74 * i / 40, 0)); poli(g, p, cor); };
    lado(1, '#8d7458'); lado(-1, '#b99c78'); g.strokeStyle = '#e8d3ad'; g.lineWidth = larg * 0.13; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = P(i / 24, 0); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  }
  let CENAS = null;
  function cenas() {
    if (CENAS) return CENAS; const f = 'Leitura376, Georgia, serif';
    /* cena 1: de perto, o tinteiro com a pena; velas fora de foco atrás */
    const a0 = camada(16, (g) => { g.fillStyle = '#0b0705'; g.fillRect(0, 0, W, H); rad(g, 510, 170, 330, [[0, 'rgba(120,62,22,.75)'], [0.5, 'rgba(60,28,10,.45)'], [1, 'rgba(0,0,0,0)']]); poli(g, [[0, 262], [640, 236], [640, 360], [0, 360]], '#3b2314'); vela(g, 506, 196, 40, 74); vela(g, 588, 226, 30, 46); vela(g, 392, 218, 24, 46, '#a57c4c'); poli(g, [[40, 40], [130, 20], [150, 250], [50, 262]], '#1a110b'); });
    const a1 = camada(1.4, (g) => { const t = g.createLinearGradient(0, 268, 0, 360); t.addColorStop(0, 'rgba(98,60,33,0)'); t.addColorStop(0.35, '#6b4326'); t.addColorStop(1, '#2a180d'); g.fillStyle = t; g.beginPath(); g.moveTo(0, 292); g.lineTo(640, 268); g.lineTo(640, 360); g.lineTo(0, 360); g.fill();
      poli(g, [[60, 330], [330, 300], [420, 360], [40, 360]], '#b98f5e'); poli(g, [[60, 330], [330, 300], [334, 303], [62, 334]], '#e6bf86'); g.save(); g.setTransform(1, -0.11, 0.35, 0.5, 60, 336); g.fillStyle = 'rgba(48,26,12,.8)'; g.font = 'italic 19px ' + f; g.fillText('E vi um novo céu e uma nova terra', 8, 14); g.fillText('porque já se foram o primeiro céu', 8, 38); g.restore();
      /* tinteiro de vidro */ g.save(); g.translate(388, 262); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(-26, 62, 74, 11, 0, 0, 7); g.fill();
      const v = g.createLinearGradient(-46, 0, 46, 0); v.addColorStop(0, '#20140d'); v.addColorStop(0.3, '#0d0a0b'); v.addColorStop(0.72, '#1b1210'); v.addColorStop(0.93, '#b87a3b'); v.addColorStop(1, '#4e2f17'); g.fillStyle = v; g.beginPath(); g.moveTo(-24, 0); g.lineTo(24, 0); g.quadraticCurveTo(26, 14, 42, 22); g.quadraticCurveTo(50, 28, 47, 56); g.quadraticCurveTo(0, 72, -47, 56); g.quadraticCurveTo(-50, 28, -42, 22); g.quadraticCurveTo(-26, 14, -24, 0); g.fill(); g.fillStyle = '#6d4a2a'; g.beginPath(); g.ellipse(0, 0, 27, 6.5, 0, 0, 7); g.fill(); g.fillStyle = '#050404'; g.beginPath(); g.ellipse(0, 0, 20, 4.4, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,196,120,.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(43, 30); g.quadraticCurveTo(46, 42, 43, 54); g.stroke(); g.restore();
      pena(g, 384, 268, 232, 48, 21); g.save(); g.translate(388, 262); g.fillStyle = '#6d4a2a'; g.beginPath(); g.ellipse(0, 2.4, 27, 6.5, 0, 0, Math.PI); g.lineTo(-20, 1); g.ellipse(0, 0, 20, 4.4, 0, Math.PI, 0, true); g.fill(); g.restore(); });
    /* cena 2: a mesa de escrita, mais de longe */
    const b0 = camada(5, (g) => { const p = g.createLinearGradient(0, 0, 0, 260); p.addColorStop(0, '#080605'); p.addColorStop(1, '#1d130c'); g.fillStyle = p; g.fillRect(0, 0, W, H); for (let r = 0; r < 7; r++) for (let q = 0; q < 9; q++) { g.fillStyle = 'rgba(' + (52 + (r * 7 + q * 13) % 17) + ',' + (34 + (r * 5 + q * 3) % 9) + ',21,.5)'; g.fillRect(q * 78 - (r % 2) * 39 + 2, r * 38 + 2, 74, 34); }
      g.fillStyle = '#050403'; g.fillRect(76, 26, 112, 176); g.beginPath(); g.arc(132, 26, 56, Math.PI, 0); g.fill(); g.fillStyle = '#2b1a0e'; g.fillRect(470, 92, 150, 8); g.fillRect(470, 164, 150, 8); [[478, 40, 14, '#4b2a17'], [494, 46, 12, '#3b3320'], [508, 34, 17, '#5a3018'], [527, 44, 13, '#2f2a22'], [560, 50, 20, '#4a3a1e'], [482, 112, 16, '#5b3a1c'], [500, 118, 12, '#33241a'], [516, 108, 18, '#4a2316']].forEach(([x, y, l, c]) => { g.fillStyle = c; g.fillRect(x, y, l, (y < 92 ? 92 : 164) - y); }); });
    const b1 = camada(0.8, (g) => { const m = g.createLinearGradient(0, 244, 0, 360); m.addColorStop(0, '#6d4425'); m.addColorStop(0.25, '#4b2c17'); m.addColorStop(1, '#170d07'); g.fillStyle = m; g.fillRect(0, 244, 640, 116); g.fillStyle = '#8a5a33'; g.fillRect(0, 244, 640, 2.5);
      poli(g, [[196, 262], [392, 256], [424, 322], [176, 330]], '#c69f6b'); poli(g, [[176, 330], [424, 322], [425, 328], [176, 337]], '#7d5b36'); g.strokeStyle = 'rgba(54,30,14,.62)'; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { const t = i / 9, y = 270 + t * 50, x0 = 204 - t * 16; g.setLineDash([9, 3, 14, 4, 6, 3]); g.lineDashOffset = i * 5; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 176 + t * 34 - (i === 8 ? 90 : 0), y - 5); g.stroke(); } g.setLineDash([]);
      /* rolos de pergaminho */ [[74, 252, 84, 15], [92, 238, 70, 13]].forEach(([x, y, l, h]) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#d7ae76'); q.addColorStop(0.5, '#a67a48'); q.addColorStop(1, '#4e3219'); g.fillStyle = q; g.fillRect(x, y, l, h); g.fillStyle = '#e2bd86'; g.beginPath(); g.ellipse(x + l, y + h / 2, 4, h / 2, 0, 0, 7); g.fill(); g.fillStyle = '#5a3a1e'; g.beginPath(); g.ellipse(x + l, y + h / 2, 1.8, h / 4, 0, 0, 7); g.fill(); });
      /* castiçal de pratinho e vela */ g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(476, 296, 52, 8, 0, 0, 7); g.fill(); g.fillStyle = '#7a5422'; g.beginPath(); g.ellipse(482, 288, 42, 9, 0, 0, 7); g.fill(); g.fillStyle = '#c08a3c'; g.beginPath(); g.ellipse(482, 285.5, 38, 7, 0, 0, 7); g.fill(); g.fillStyle = '#6b481c'; g.fillRect(470, 262, 24, 22); vela(g, 482, 196, 19, 72, '#e0b67c');
      /* tinteiro e pena */ g.fillStyle = '#120c09'; g.beginPath(); g.moveTo(534, 266); g.lineTo(554, 266); g.lineTo(566, 298); g.lineTo(522, 298); g.fill(); g.fillStyle = '#7b5228'; g.beginPath(); g.ellipse(544, 266, 11, 2.8, 0, 0, 7); g.fill(); pena(g, 544, 267, 590, 160, 9); });
    CENAS = { a0, a1, b0, b1 }; return CENAS;
  }
  const trem = (t, f) => 1 + 0.07 * Math.sin(t * 11.3 + f) * Math.sin(t * 6.1 + f * 2) + 0.05 * Math.sin(t * 23.7 + f * 3) + 0.05 * Math.sin(t * 3.1 + f);
  /* chama em gota: halo, corpo alaranjado, miolo claro, base azulada; "des" = fora de foco */
  function chama(g, x, y, h, t, f, des) {
    const k = trem(t, f), v = Math.sin(t * 2.3 + f) * 0.05 + Math.sin(t * 7.9 + f) * 0.025; g.save(); g.globalCompositeOperation = 'lighter';
    rad(g, x, y - h * 0.45, h * 4.6, [[0, 'rgba(255,150,54,' + (0.42 * k) + ')'], [0.3, 'rgba(220,96,26,' + (0.17 * k) + ')'], [1, 'rgba(120,40,8,0)']]);
    if (des) { rad(g, x + v * h, y - h * 0.5, h * 0.95 * k, [[0, 'rgba(255,240,200,.95)'], [0.3, 'rgba(255,208,120,.85)'], [0.6, 'rgba(255,150,56,.42)'], [0.82, 'rgba(255,110,30,.13)'], [1, 'rgba(255,90,20,0)']]); g.restore(); return; }
    const gota = (e, c0, c1) => { const H2 = h * e * k, L = h * 0.21 * e, tx = x + v * H2 * 2; const q = g.createLinearGradient(0, y - H2, 0, y); q.addColorStop(0, c1); q.addColorStop(1, c0); g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - L * 1.5, y - H2 * 0.18, x - L * 0.9, y - H2 * 0.55, tx, y - H2); g.bezierCurveTo(x + L * 0.9, y - H2 * 0.55, x + L * 1.5, y - H2 * 0.18, x, y); g.fill(); };
    g.globalCompositeOperation = 'source-over'; gota(1, 'rgba(255,150,50,.85)', 'rgba(255,120,30,.55)'); gota(0.82, 'rgba(255,196,96,.95)', 'rgba(255,214,130,.9)'); gota(0.56, 'rgba(255,246,214,1)', 'rgba(255,250,228,1)'); g.fillStyle = 'rgba(70,110,210,.35)'; g.beginPath(); g.ellipse(x, y - h * 0.05, h * 0.09, h * 0.07, 0, 0, 7); g.fill(); g.restore();
  }
  /** pinta o instante t (s) em g (640 × 360) */
  function pintar(g, t) {
    const C = cenas(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    const cena = (n) => { const ini = n ? T2 : T1, p = cl((t - ini) / ((n ? T3 : T2) - ini), 0, 1), z = n ? 1.06 + 0.05 * p : 1.1 - 0.06 * p, dx = n ? -8 * p : 10 * (1 - p); g.save(); g.translate(W / 2 + dx, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); g.fillStyle = '#080503'; g.fillRect(-60, -40, W + 120, H + 80);
      if (!n) { g.drawImage(C.a0, 0, 0); chama(g, 506, 198, 52, t, 0, true); chama(g, 588, 228, 38, t, 2.1, true); chama(g, 392, 220, 30, t, 4.4, true); g.drawImage(C.a1, 0, 0); } else { g.drawImage(C.b0, 0, 0); g.drawImage(C.b1, 0, 0); chama(g, 482, 197, 34, t, 1.3, false); }
      /* a luz da vela sobre a cena: o que está longe dela escurece, e o conjunto treme com a chama */
      const lx = n ? 482 : 500, ly = n ? 214 : 210, k = trem(t, n ? 1.3 : 0); g.globalCompositeOperation = 'multiply'; const R = (n ? 430 : 520) * (0.94 + 0.06 * k), q = g.createRadialGradient(lx, ly, 0, lx, ly, R); q.addColorStop(0, 'rgb(255,240,214)'); q.addColorStop(0.35, 'rgb(' + Math.round(205 * cl(k, 0.8, 1.15)) + ',150,104)'); q.addColorStop(0.75, 'rgb(74,46,32)'); q.addColorStop(1, 'rgb(26,17,14)'); g.fillStyle = q; g.fillRect(-60, -40, W + 120, H + 80); g.restore(); };
    let alfa = 1, br = 0, tom = '255,247,229';
    if (t < T1) { g.fillStyle = 'rgba(255,247,229,' + sv(0, T1 * 0.85, t) + ')'; g.fillRect(0, 0, W, H); return; }
    cena(t >= T2 ? 1 : 0); br = 1 - sv(T1, T1 + 0.7, t); if (t > T2 - 0.12 && t < T2 + 0.35) br = Math.max(br, 0.35 * (1 - Math.abs(t - T2) / 0.35)); if (t > T3 - 0.35) { br = sv(T3 - 0.35, T3, t); tom = '255,253,248'; }
    if (t >= T3) { alfa = 1 - sv(T3 + 0.05, DUR, t); g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(' + tom + ',' + alfa + ')'; g.fillRect(0, 0, W, H); return; }
    if (br > 0) { g.fillStyle = 'rgba(' + tom + ',' + br + ')'; g.fillRect(0, 0, W, H); }
  }
  /** toca o final por cima do palco; devolve { fim: Promise(true = foi até o fim ou foi pulado, false = interrompido), parar } */
  function tocar(palco) {
    const c = cv(W, H), g = c.getContext('2d'); c.className = 'fim376'; c.title = 'Clique para pular'; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:4;cursor:pointer'; palco.appendChild(c); let raf = 0, res = null, acabou = false; const t0 = performance.now();
    const sair = (ok) => { if (acabou) return; acabou = true; cancelAnimationFrame(raf); c.remove(); res(ok); }, fim = new Promise((r) => { res = r; });
    const q = () => { const t = (performance.now() - t0) / 1000; if (!c.isConnected) { sair(false); return; } if (t >= DUR) { sair(true); return; } pintar(g, t); raf = requestAnimationFrame(q); }; c.onclick = () => sair(true); q();
    return { fim, parar: () => sair(false), el: c };
  }
  let AB = null;
  /** lista de livros (66 da Bíblia e os apócrifos) com caixas de marcar */
  function escolherLivros(BT, ancora, atuais, mudou) {
    if (AB) { AB(); return; } const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); const M = new Set(atuais), nomes = BT.dados.livros.map((l) => l.n), aps = (window.Apocrifos376 ? Apocrifos376.LIVROS : []).map((l) => l.cur);
    if (!document.getElementById('fim376-css')) { const s = document.createElement('style'); s.id = 'fim376-css'; s.textContent = '.fl376{position:fixed;z-index:2147483000;width:min(520px,94vw);max-height:min(520px,78vh);display:flex;flex-direction:column;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:10px;box-shadow:0 14px 44px rgba(0,0,0,.6);font:13px system-ui}.fl376 .t{display:flex;flex-wrap:wrap;gap:6px;padding:8px;border-bottom:1px solid #1e293b;align-items:center}.fl376 button{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:4px 9px;cursor:pointer;font:inherit}.fl376 .c{overflow:auto;padding:4px 12px 12px}.fl376 h5{margin:10px 0 4px;font:600 12px system-ui;color:#fbbf24}.fl376 .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:3px 10px}.fl376 label{display:flex;gap:6px;align-items:center;cursor:pointer}'; document.head.appendChild(s); }
    const el = document.createElement('div'); el.className = 'fl376'; const gr = (t, l) => (l.length ? '<h5>' + t + '</h5><div class="g">' + l.map((n) => '<label><input type="checkbox" value="' + esc(n) + '"' + (M.has(n) ? ' checked' : '') + '>' + esc(n) + '</label>').join('') + '</div>' : '');
    el.innerHTML = '<div class="t"><b style="flex:1">Final com luz de vela depois de…</b><button data-q="todos">Todos</button><button data-q="nenhum">Nenhum</button><button data-q="ap">Só Apocalipse</button><button data-q="x" title="Fechar">✕</button></div><div class="c">' + gr('ANTIGO TESTAMENTO', nomes.slice(0, 39)) + gr('NOVO TESTAMENTO', nomes.slice(39)) + gr('APÓCRIFOS', aps) + '</div>';
    (document.fullscreenElement || document.body).appendChild(el); const cx = () => Array.from(el.querySelectorAll('input')), dar = () => mudou(cx().filter((i) => i.checked).map((i) => i.value));
    el.addEventListener('change', dar); el.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b) return; const q = b.dataset.q; if (q === 'x') { AB(); return; } cx().forEach((i) => { i.checked = q === 'todos' || (q === 'ap' && i.value === 'Apocalipse'); }); dar(); });
    const r = ancora.getBoundingClientRect(); el.style.left = Math.max(6, Math.min(innerWidth - el.offsetWidth - 6, r.left)) + 'px'; el.style.top = Math.max(6, r.bottom + el.offsetHeight + 6 < innerHeight ? r.bottom + 4 : r.top - el.offsetHeight - 4) + 'px';
    const fora = (e) => { if (!el.contains(e.target) && !ancora.contains(e.target)) AB(); }, tec = (e) => { if (e.key === 'Escape') { e.stopPropagation(); AB(); } }; setTimeout(() => { document.addEventListener('pointerdown', fora, true); document.addEventListener('keydown', tec, true); }, 0);
    AB = () => { document.removeEventListener('pointerdown', fora, true); document.removeEventListener('keydown', tec, true); el.remove(); AB = null; };
  }
  window.BibliaFim376 = { tocar, pintar, escolherLivros, DUR, W, H };
})();
