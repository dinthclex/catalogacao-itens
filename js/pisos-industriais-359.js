/* js/pisos-industriais-359.js — [359ª, lote E] PISOS INDUSTRIAIS (texturas) E TETOS: TIPOS NOVOS + AÇÃO DO TEMPO (window.PisosIndustriais359).
 *
 * Pedidos (verbatim):
 *  • "Sobre o objeto Piso, deve ter pisos usados na indústria (pisos, corredores, passarelas etc). Piso de metal antiderrapante, piso metálico
 *    vazado e outros. Faça uma pesquisa dis tipos e implemente no nosso projeto como tipo de piso novo e como textura. • Chapa Xadrez (ou Chapa
 *    Piso) [...] • Grade de Piso (Eletrofundida) [...] • Chapa Perfurada / Expandida [...] • Piso Wall / Prancha Metálica [...]"
 *  • "Sobre o objeto Teto, atualmente tem o Modular e o de Gesso, deve haver outros tipos. Assim como no objeto Piso, deve ter o botão para definir
 *    a ação do tempo característica de teto. Por exemplo, folhas, musgo, escurecimento etc."
 *
 * TEXTURAS (PisoCustom.PADROES — "Desenho de referência" do Piso e do Teto; canvas gerados na hora, em metros):
 *  • chapaXadrez     — chapa de aço com relevo "pé de galinha" (ressaltos em lentilha alternados a ±45°, passo de 30 mm), com relevo (bumpMap).
 *  • gradeEletro     — grade eletrofundida 30 × 100 mm (barras portantes de 3 mm a cada 30 mm, travessas torcidas a cada 100 mm), VAZADA (o vão
 *                      é transparente: dá para ver embaixo).
 *  • chapaPerfurada  — furos redondos Ø 5 mm, passo 8 mm em 60° (vazada).
 *  • chapaExpandida  — malha losangular 50 × 25 mm, cordão de 4 mm (vazada).
 *  • pranchaMetalica — prancha de aço de 24 cm com furos losangulares de bordas repuxadas (antiderrapante; vazada nos furos) e a junta das pranchas.
 *  • pisoWall        — painel "wall" (miolo de madeira com faces cimentícias) 120 × 250 cm, juntas e parafusos — mezaninos e porta-paletes.
 *  • forroPVC, lambri, forroMineral, forroMetalLinear, forroAcartonado — desenhos de forro para os tetos novos.
 *  (o objeto "Piso industrial", com as barras de verdade, está em js/objetos/piso-industrial-meio-fio-359.js)
 *
 * TETO (Teto de gesso / Teto modular):
 *  • "🏠 Tipo de teto": gesso liso (com rodelas), gesso acartonado (drywall, juntas a cada 1,20 m), modular 62,5 (fibra mineral), modular 60
 *    (como era), forro de PVC em réguas, lambri de madeira, forro metálico linear e laje aparente (concreto) — cada um ajusta o desenho, a cor e a
 *    espessura do teto.
 *  • "🍂 Ação do tempo" (obj.tempo359 = { escurecer, mofo, infiltracao, musgo, folhas } em %): escurecimento (encardido/fuligem, mais forte junto
 *    das bordas), mofo/bolor (pontos escuros nos cantos), manchas de infiltração (auréolas amareladas), musgo (verde, nas bordas — teto externo,
 *    marquise) e folhas (só na face de CIMA, a que fica para o céu — laje de marquise, pergolado). Uma camada no shader (2 texturas pequenas e
 *    compartilhadas por configuração), sem malha nova.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const PC = () => window.PisoCustom;
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function ruido(g, w, h, n, a, r) { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,' + (a * r()).toFixed(3) + ')' : 'rgba(255,255,255,' + (a * r()).toFixed(3) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5); } }

  /* ═════════════ desenhos (cada um devolve { cor, relevo?, mu, mv, vazado?, metal?, rough? }) ═════════════ */
  const DES = {
    chapaXadrez() {   /* módulo 60 × 60 mm, 4 ressaltos (passo 30 mm) */
      const N = 256, k = N / 0.06, a = cv(N, N), b = cv(N, N), g = a.getContext('2d'), h = b.getContext('2d'), r = rnd(31);
      g.fillStyle = '#8d9398'; g.fillRect(0, 0, N, N); for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.03 + r() * 0.05).toFixed(3) + ')'; g.fillRect(0, r() * N, N, 1); } ruido(g, N, N, 2500, 0.08, r);
      h.fillStyle = '#000'; h.fillRect(0, 0, N, N);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const x = (i + 0.5) * 0.03 * k + dx * N, y = (j + 0.5) * 0.03 * k + dy * N, ang = ((i + j) % 2 ? 1 : -1) * Math.PI / 4;
        [[g, 'lent'], [h, 'b']].forEach(([c, m]) => { c.save(); c.translate(x, y); c.rotate(ang); const gr = c.createLinearGradient(0, -0.0035 * k, 0, 0.0035 * k);
          if (m === 'lent') { gr.addColorStop(0, '#c9ced2'); gr.addColorStop(0.5, '#a3a9ae'); gr.addColorStop(1, '#6d7378'); } else { gr.addColorStop(0, '#999'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, '#999'); }
          c.fillStyle = gr; c.beginPath(); c.ellipse(0, 0, 0.0125 * k, 0.0032 * k, 0, 0, 7); c.fill(); c.restore(); });
      }
      return { cor: a, relevo: b, mu: 0.06, mv: 0.06, metal: 0.55, rough: 0.42 };
    },
    gradeEletro() {   /* módulo 60 × 100 mm: 2 barras portantes (3 mm) e 1 travessa (6 mm, torcida) */
      const W = 192, H = 320, k = W / 0.06, a = cv(W, H), g = a.getContext('2d'), r = rnd(41);
      g.clearRect(0, 0, W, H);
      const bar = (x) => { g.fillStyle = '#b4b8bb'; g.fillRect(x - 0.0015 * k, 0, 0.003 * k, H); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 0.0015 * k, 0, 0.0008 * k, H); };
      bar(0.0015 * k); bar(0.0315 * k); g.fillStyle = '#b4b8bb'; g.fillRect(W - 0.0015 * k, 0, 0.0015 * k, H);
      const y = H / 2; g.fillStyle = '#9da2a6'; g.fillRect(0, y - 0.003 * k, W, 0.006 * k); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < W; x += 0.004 * k) g.fillRect(x, y - 0.003 * k, 0.0012 * k, 0.006 * k);
      const d = g.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] > 0) { const v = (r() - 0.5) * 18; d.data[i] += v; d.data[i + 1] += v; d.data[i + 2] += v; } g.putImageData(d, 0, 0);
      return { cor: a, mu: 0.06, mv: 0.1, vazado: true, metal: 0.5, rough: 0.5 };
    },
    chapaPerfurada() {   /* furos Ø 5 mm, passo 8 mm em 60°: módulo 16 × 27,7 mm */
      const mu = 0.016, mv = 0.008 * Math.sqrt(3) * 2, W = 128, H = Math.round(W * mv / mu), k = W / mu, a = cv(W, H), g = a.getContext('2d'), r = rnd(51);
      g.fillStyle = '#a2a7ab'; g.fillRect(0, 0, W, H); ruido(g, W, H, 900, 0.08, r);
      g.globalCompositeOperation = 'destination-out';
      const furo = (x, y) => { g.beginPath(); g.arc(x * k, y * k, 0.0025 * k, 0, 7); g.fill(); };
      for (let i = -1; i <= 2; i++) for (let j = -1; j <= 4; j++) furo(i * 0.008 + (j % 2 ? 0.004 : 0), j * 0.008 * Math.sqrt(3) / 2);
      g.globalCompositeOperation = 'source-over'; return { cor: a, mu, mv, vazado: true, metal: 0.5, rough: 0.45 };
    },
    chapaExpandida() {   /* losango 50 × 25 mm, cordão de 4 mm */
      const mu = 0.05, mv = 0.025, W = 256, H = 128, k = W / mu, a = cv(W, H), g = a.getContext('2d'), r = rnd(61);
      g.fillStyle = '#8f9599'; g.fillRect(0, 0, W, H); ruido(g, W, H, 1500, 0.08, r);
      const s = 0.004 * k, los = (cx, cy) => { const hx = W / 2 - s * 1.6, hy = H / 2 - s; g.beginPath(); g.moveTo(cx - hx, cy); g.lineTo(cx, cy - hy); g.lineTo(cx + hx, cy); g.lineTo(cx, cy + hy); g.closePath(); };
      /* cordão com a face inclinada (mais clara de um lado) */
      [[W / 2, H / 2], [0, 0], [W, 0], [0, H], [W, H]].forEach(([x, y]) => { g.save(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = s * 0.8; los(x, y - s * 0.3); g.stroke(); g.restore(); });
      g.globalCompositeOperation = 'destination-out'; [[W / 2, H / 2], [0, 0], [W, 0], [0, H], [W, H]].forEach(([x, y]) => { los(x, y); g.fill(); });
      g.globalCompositeOperation = 'source-over'; return { cor: a, mu, mv, vazado: true, metal: 0.45, rough: 0.5 };
    },
    pranchaMetalica() {   /* prancha de 24 cm (3 furos por fileira, fileiras a cada 30 mm alternadas), módulo 240 × 60 mm */
      const mu = 0.24, mv = 0.06, W = 512, H = 128, k = W / mu, a = cv(W, H), b = cv(W, H), g = a.getContext('2d'), h = b.getContext('2d'), r = rnd(71);
      g.fillStyle = '#9aa0a4'; g.fillRect(0, 0, W, H); ruido(g, W, H, 3000, 0.08, r); h.fillStyle = '#000'; h.fillRect(0, 0, W, H);
      g.fillStyle = '#4a4f53'; g.fillRect(0, 0, 0.004 * k, H); g.fillRect(W - 0.004 * k, 0, 0.004 * k, H);   /* dobra das bordas (junta das pranchas) */
      const furo = (c, x, y, fe) => { c.beginPath(); c.moveTo(x - 0.012 * k, y); c.lineTo(x, y - 0.008 * k); c.lineTo(x + 0.012 * k, y); c.lineTo(x, y + 0.008 * k); c.closePath(); fe(c); };
      const pos = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) pos.push([0.03 + i * 0.06 + (j ? 0.03 : 0) - (j && i === 3 ? 0.24 : 0), 0.015 + j * 0.03]);
      pos.forEach(([x, y]) => { [0, mu].forEach((o) => { furo(g, (x + o) * k, y * k, (c) => { c.fillStyle = '#c7ccd0'; c.lineWidth = 0.004 * k; c.strokeStyle = '#c7ccd0'; c.stroke(); }); furo(h, (x + o) * k, y * k, (c) => { c.lineWidth = 0.005 * k; c.strokeStyle = '#fff'; c.stroke(); }); }); });
      g.globalCompositeOperation = 'destination-out'; pos.forEach(([x, y]) => { [0, mu].forEach((o) => furo(g, (x + o) * k, y * k, (c) => c.fill())); }); g.globalCompositeOperation = 'source-over';
      return { cor: a, relevo: b, mu, mv, vazado: true, metal: 0.5, rough: 0.45 };
    },
    pisoWall() {   /* painel 120 × 250 cm */
      const mu = 1.2, mv = 2.5, W = 480, H = 1000, k = W / mu, a = cv(W, H), g = a.getContext('2d'), r = rnd(81);
      g.fillStyle = '#a19e97'; g.fillRect(0, 0, W, H); ruido(g, W, H, 26000, 0.1, r);
      for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H, rr = 20 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() < 0.5 ? 'rgba(80,78,72,.1)' : 'rgba(220,216,206,.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      g.fillStyle = '#4b4944'; g.fillRect(0, 0, W, 2); g.fillRect(0, 0, 2, H);
      g.fillStyle = '#5d5b56'; for (let y = 0.15; y < mv; y += 0.3) [0.03, 0.6, mu - 0.03].forEach((x) => { g.beginPath(); g.arc(x * k, y * k, 2.2, 0, 7); g.fill(); });
      return { cor: a, mu, mv, metal: 0, rough: 0.9 };
    },
    forroPVC() {   /* réguas de 20 cm com friso no meio */
      const W = 128, H = 64, a = cv(W, H), g = a.getContext('2d'), r = rnd(91); g.fillStyle = '#f1f1ec'; g.fillRect(0, 0, W, H); ruido(g, W, H, 300, 0.03, r);
      g.fillStyle = '#bdbdb6'; g.fillRect(0, 0, 2, H); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(W / 2, 0, 1, H); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(2, 0, 1, H);
      return { cor: a, mu: 0.2, mv: 0.1, rough: 0.35 };
    },
    lambri() {   /* madeira, réguas de 10 cm, emendas desencontradas: módulo 40 × 120 cm */
      const W = 256, H = 768, k = W / 0.4, a = cv(W, H), g = a.getContext('2d'), r = rnd(101);
      for (let i = 0; i < 4; i++) { const x0 = i * 0.1 * k, base = [176, 122, 69].map((c) => c + (r() - 0.5) * 22); g.fillStyle = 'rgb(' + base.map(Math.round).join(',') + ')'; g.fillRect(x0, 0, 0.1 * k, H);
        for (let l = 0; l < 26; l++) { g.strokeStyle = 'rgba(80,45,20,' + (0.05 + r() * 0.1).toFixed(3) + ')'; g.lineWidth = 0.6 + r(); g.beginPath(); const xx = x0 + r() * 0.1 * k; g.moveTo(xx, 0); for (let y = 0; y <= H; y += 24) g.lineTo(xx + Math.sin(y * 0.01 + l) * 2.5, y); g.stroke(); }
        g.fillStyle = 'rgba(40,22,10,.55)'; g.fillRect(x0, 0, 1.5, H); const e = ((i * 0.3) % 1.2) * k; g.fillRect(x0, e, 0.1 * k, 1.5); }
      return { cor: a, mu: 0.4, mv: 1.2, rough: 0.6 };
    },
    forroMineral() {   /* placa 62,5 × 62,5 de fibra mineral (fissurada) com perfil T de 24 mm */
      const N = 320, k = N / 0.625, a = cv(N, N), g = a.getContext('2d'), r = rnd(111); g.fillStyle = '#ecebe6'; g.fillRect(0, 0, N, N); ruido(g, N, N, 6000, 0.06, r);
      g.strokeStyle = 'rgba(120,118,110,.35)'; for (let i = 0; i < 380; i++) { g.lineWidth = 0.8 + r() * 0.8; g.beginPath(); let x = r() * N, y = r() * N; g.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (r() - 0.5) * 6; y += (r() - 0.5) * 6; g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, N, 0.012 * k); g.fillRect(0, N - 0.012 * k, N, 0.012 * k); g.fillRect(0, 0, 0.012 * k, N); g.fillRect(N - 0.012 * k, 0, 0.012 * k, N);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0.012 * k, 0.012 * k, N - 0.024 * k, 1); g.fillRect(0.012 * k, 0.012 * k, 1, N - 0.024 * k);
      return { cor: a, mu: 0.625, mv: 0.625, rough: 0.95 };
    },
    forroMetalLinear() {   /* lâminas de 84 mm com vão de 16 mm (módulo 100 mm) */
      const W = 128, H = 32, k = W / 0.1, a = cv(W, H), g = a.getContext('2d'); g.fillStyle = '#e9ebec'; g.fillRect(0, 0, W, H);
      const gr = g.createLinearGradient(0, 0, 0.084 * k, 0); gr.addColorStop(0, '#cfd3d6'); gr.addColorStop(0.15, '#f4f5f6'); gr.addColorStop(0.85, '#f4f5f6'); gr.addColorStop(1, '#c6cacd'); g.fillStyle = gr; g.fillRect(0, 0, 0.084 * k, H);
      g.fillStyle = '#1e2124'; g.fillRect(0.084 * k, 0, 0.016 * k, H);
      return { cor: a, mu: 0.1, mv: 0.1, metal: 0.6, rough: 0.3 };
    },
    forroAcartonado() {   /* drywall: placas 120 × 180 cm com a junta tratada (quase invisível) */
      const W = 240, H = 360, a = cv(W, H), g = a.getContext('2d'), r = rnd(121); g.fillStyle = '#f4f3ef'; g.fillRect(0, 0, W, H); ruido(g, W, H, 2500, 0.03, r);
      g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, 0, W, 3); g.fillRect(0, 0, 3, H);
      return { cor: a, mu: 1.2, mv: 1.8, rough: 0.92 };
    },
  };
  const NOMES = {
    chapaXadrez: '🏭 Chapa xadrez (chapa piso, antiderrapante "pé de galinha")',
    gradeEletro: '🏭 Grade de piso eletrofundida 30 × 100 mm (vazada)',
    chapaPerfurada: '🏭 Chapa perfurada Ø 5 mm (vazada)',
    chapaExpandida: '🏭 Chapa expandida 50 × 25 mm (vazada)',
    pranchaMetalica: '🏭 Prancha metálica antiderrapante 24 cm (furos repuxados)',
    pisoWall: '🏭 Piso wall 120 × 250 cm (painel cimentício — mezanino)',
    forroPVC: '🏠 Forro de PVC em réguas de 20 cm',
    lambri: '🏠 Lambri de madeira (réguas de 10 cm)',
    forroMineral: '🏠 Forro de fibra mineral 62,5 × 62,5 cm (perfil T)',
    forroMetalLinear: '🏠 Forro metálico linear (lâminas de 84 mm)',
    forroAcartonado: '🏠 Gesso acartonado (drywall, juntas tratadas)',
  };
  const CACHE = {};
  function texturas(T, k) {
    if (CACHE[k]) return CACHE[k]; const d = DES[k](), mk = (c, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / d.mu, 1 / d.mv); if (srgb && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.userData = { compartilhado: true, piso359: true };
      if (d.vazado && srgb) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }   /* vazado: sem mipmap — a média dos furos com o metal (alfa ≈ 0,4) faria a chapa sumir ou virar chuvisco de longe; assim os furos continuam furos */
      return t; };
    CACHE[k] = { map: mk(d.cor, true), bump: d.relevo ? mk(d.relevo, false) : null, d }; return CACHE[k];
  }
  function material(T, k) {
    const tx = texturas(T, k), d = tx.d;
    const m = new T.MeshStandardMaterial({ map: tx.map, color: 0xffffff, metalness: d.metal || 0, roughness: d.rough != null ? d.rough : 0.7 });
    if (tx.bump) { m.bumpMap = tx.bump; m.bumpScale = 1.2; }
    if (d.vazado) { m.alphaTest = 0.5; m.side = T.DoubleSide; m.transparent = false; }
    m.userData.piso359 = k; if (d.vazado || tx.bump) m.userData.semRelevo328 = true; return m;
  }

  /* ═════════════ ação do tempo (tetos) ═════════════ */
  const TEMPO0 = { escurecer: 0, mofo: 0, infiltracao: 0, musgo: 0, folhas: 0 };
  const tempoDe = (o) => Object.assign({}, TEMPO0, (o && o.tempo359) || {});
  const temTempo = (o) => { const t = tempoDe(o); return Object.keys(TEMPO0).some((k) => +t[k] > 0); };
  const TCACHE = {};
  function texTempo(T, t) {
    const ch = ['mofo', 'infiltracao', 'musgo', 'folhas'].map((k) => Math.round(+t[k] || 0)).join('_'); if (TCACHE[ch]) return TCACHE[ch];
    const N = 512, a = cv(N, N), g = a.getContext('2d'), r = rnd(7), f = cv(N, N), h = f.getContext('2d');
    const mancha = (x, y, rr, cor, al) => { const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, cor.replace('A', al)); gr.addColorStop(1, cor.replace('A', 0)); g.fillStyle = gr; [-N, 0, N].forEach((ox) => [-N, 0, N].forEach((oy) => g.fillRect(x + ox - rr, y + oy - rr, rr * 2, rr * 2))); };
    const inf = (+t.infiltracao || 0) / 100; for (let i = 0; i < Math.round(inf * 4); i++) { const x = r() * N, y = r() * N, rr = 50 + r() * 90; for (let j = 0; j < 4; j++) mancha(x, y, rr * (1 - j * 0.18), 'rgba(150,112,48,A)', (0.18 + j * 0.06).toFixed(2)); g.strokeStyle = 'rgba(120,84,30,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rr * 0.82, 0, 7); g.stroke(); }
    const mo = (+t.mofo || 0) / 100; for (let i = 0; i < Math.round(mo * 900); i++) { const cx = r() * N, cy = r() * N; for (let j = 0; j < 6; j++) { g.fillStyle = 'rgba(' + (25 + r() * 20 | 0) + ',' + (32 + r() * 18 | 0) + ',' + (24 + r() * 10 | 0) + ',' + (0.25 + r() * 0.4).toFixed(2) + ')'; g.beginPath(); g.arc(cx + (r() - 0.5) * 14, cy + (r() - 0.5) * 14, 0.6 + r() * 2.2, 0, 7); g.fill(); } }
    const mu = (+t.musgo || 0) / 100; for (let i = 0; i < Math.round(mu * 60); i++) mancha(r() * N, r() * N, 14 + r() * 40, 'rgba(58,92,34,A)', (0.35 + r() * 0.3).toFixed(2));
    const fo = (+t.folhas || 0) / 100, cores = ['#7a4a1c', '#a0642a', '#5b6b2a', '#8a3d1e', '#b5832f', '#4f3a1f'];
    for (let i = 0; i < Math.round(fo * 160); i++) { const x = r() * N, y = r() * N, L = 10 + r() * 16, ang = r() * 6.3; h.save(); h.translate(x, y); h.rotate(ang); h.fillStyle = cores[(r() * cores.length) | 0]; h.beginPath(); h.moveTo(-L, 0); h.quadraticCurveTo(0, -L * 0.45, L, 0); h.quadraticCurveTo(0, L * 0.45, -L, 0); h.fill(); h.strokeStyle = 'rgba(40,25,10,.5)'; h.lineWidth = 0.8; h.beginPath(); h.moveTo(-L, 0); h.lineTo(L * 1.15, 0); h.stroke(); h.restore(); }
    const mk = (c) => { const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.userData = { compartilhado: true }; return tx; };
    TCACHE[ch] = { manchas: mk(a), folhas: mk(f) }; return TCACHE[ch];
  }
  /** aplica a camada da ação do tempo num material (encadeia com o onBeforeCompile que já houver) */
  function aplicarTempo(T, m, obj) {
    if (!m || !temTempo(obj)) return m; const t = tempoDe(obj), tx = texTempo(T, t), P = PC();
    let bb = { x0: -1, x1: 1, y0: -1, y1: 1 }; try { if (P && P.bbox) bb = P.bbox(obj); else { const w = (+obj.largura || 2) / 2, d = (+obj.profundidade || 2) / 2; bb = { x0: -w, x1: w, y0: -d, y1: d }; } } catch (e) { /* ignora */ }
    const ob0 = m.onBeforeCompile, k0 = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
    m.onBeforeCompile = function (sh, r) {
      if (ob0) ob0.call(this, sh, r);
      sh.uniforms.tMan359 = { value: tx.manchas }; sh.uniforms.tFol359 = { value: tx.folhas }; sh.uniforms.uBox359 = { value: new T.Vector4(bb.x0, bb.y0, bb.x1, bb.y1) };
      sh.uniforms.uEsc359 = { value: (+t.escurecer || 0) / 100 }; sh.uniforms.uFol359 = { value: (+t.folhas || 0) > 0 ? 1 : 0 };
      sh.vertexShader = 'varying vec2 vUvT359; varying float vNy359;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vUvT359 = uv; vNy359 = normalize(mat3(modelMatrix) * objectNormal).y;');
      sh.fragmentShader = 'uniform sampler2D tMan359; uniform sampler2D tFol359; uniform vec4 uBox359; uniform float uEsc359; uniform float uFol359; varying vec2 vUvT359; varying float vNy359;\n'
        + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n'
        + '  { float bd359 = min(min(vUvT359.x - uBox359.x, uBox359.z - vUvT359.x), min(vUvT359.y - uBox359.y, uBox359.w - vUvT359.y)); float e359 = 1.0 - smoothstep(0.0, 0.8, bd359);\n'
        + '    vec4 mn = texture2D(tMan359, vUvT359 / 2.0); diffuseColor.rgb = mix(diffuseColor.rgb, mn.rgb, mn.a * mix(0.45, 1.0, e359));\n'
        + '    diffuseColor.rgb *= 1.0 - uEsc359 * (0.18 + 0.32 * e359) * (0.75 + 0.5 * texture2D(tMan359, vUvT359 / 7.0).a);\n'
        + '    if (uFol359 > 0.5 && vNy359 > 0.5) { vec4 fl = texture2D(tFol359, vUvT359 / 2.0); diffuseColor.rgb = mix(diffuseColor.rgb, fl.rgb, fl.a); } }');
    };
    m.customProgramCacheKey = () => k0() + '|tempo359';
    m.userData.tempo359 = true; return m;
  }

  /* ═════════════ tipos de teto (presets) ═════════════ */
  const TIPOS_TETO = {
    gesso: { rot: 'Gesso liso (com rodelas de acesso)', padrao: 'nenhum', cor: '#ffffff', alt: 0.02 },
    acartonado: { rot: 'Gesso acartonado (drywall)', padrao: 'forroAcartonado', cor: '#ffffff', alt: 0.0125 },
    mineral: { rot: 'Modular de fibra mineral 62,5 × 62,5 (perfil T)', padrao: 'forroMineral', cor: '#ffffff', alt: 0.015 },
    modular60: { rot: 'Modular 60 × 60 (como era)', padrao: 'modular60', cor: '#f3f4f6', alt: 0.02 },
    pvc: { rot: 'Forro de PVC em réguas', padrao: 'forroPVC', cor: '#ffffff', alt: 0.01 },
    lambri: { rot: 'Lambri de madeira', padrao: 'lambri', cor: '#ffffff', alt: 0.012 },
    metal: { rot: 'Metálico linear (lâminas)', padrao: 'forroMetalLinear', cor: '#ffffff', alt: 0.015 },
    laje: { rot: 'Laje aparente (concreto)', padrao: 'concreto', cor: '#ffffff', alt: 0.1 },
  };
  const ehTeto = (t) => t === 'teto-gesso' || t === 'teto-modular';

  function instalar() {
    const P = PC(); if (!P || typeof P.materialPadrao !== 'function') return false; if (P._p359) return true; P._p359 = true;
    Object.assign(P.PADROES, NOMES);
    const k0 = P.kindDe, m0 = P.materialPadrao;
    P.kindDe = function (pad) { if (DES[pad]) return 'i359:' + pad; return k0.apply(this, arguments); };
    P.materialPadrao = function (engine, obj, T, corPadrao, wireframe) {
      let m = null; const pad = this.padraoDe(obj);
      if (!wireframe && DES[pad]) { try { m = material(T, pad); } catch (e) { console.warn('[PisosIndustriais359]', e); } }
      if (!m) m = m0.apply(this, arguments);
      if (!wireframe && obj && ehTeto(obj.tipo)) try { aplicarTempo(T, m, obj); } catch (e) { console.warn('[PisosIndustriais359] tempo', e); }
      return m;
    };
    return true;
  }
  /* o motor (piso sem contorno, caminho antigo) pede a textura pelo kind */
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype._getProceduralFloorTexture) return false; if (E.prototype._pind359) return true; E.prototype._pind359 = true;   /* [359ª, v1173] marcador próprio: _p359 é o de js/portas-359.js (com o mesmo nome, as portas não se instalavam) */
    const f0 = E.prototype._getProceduralFloorTexture;
    E.prototype._getProceduralFloorTexture = function (kind, w, d) { if (typeof kind === 'string' && kind.indexOf('i359:') === 0) { const tx = texturas(this.THREE, kind.slice(5)), t = tx.map.clone(); t.needsUpdate = true; t.repeat.set(Math.max(0.1, +w || 10) / tx.d.mu, Math.max(0.1, +d || 10) / tx.d.mv); t.userData = { compartilhado: true, piso359: true }; return t; }   /* caixa com UV 0..1: repetição = medida ÷ módulo */ return f0.apply(this, arguments); };
    return true;
  }
  /* teto de gesso sem desenho com ação do tempo: usa a malha do teto editável (para a camada valer) */
  function instalarTeto() {
    const OT = window.ObjectTypes; if (!OT || !OT.get) return false; const d = OT.get('teto-gesso'); if (!d || !d.matchesMesh3D) return false; if (d._t359) return true; d._t359 = true;
    const a0 = d.matchesMesh3D, b0 = d.malhaPropria;
    d.matchesMesh3D = function (obj) { return (obj && obj.tipo === 'teto-gesso' && temTempo(obj)) || a0.apply(this, arguments); };
    if (b0) d.malhaPropria = function (obj) { return (obj && obj.tipo === 'teto-gesso' && temTempo(obj)) || b0.apply(this, arguments); };
    return true;
  }

  /* ═════════════ painel do teto ═════════════ */
  function ctxDe(pn) { return pn.classList.contains('v3d-obj-props') || pn.closest('.view3d-wrap') ? (window.View3D || window.MapView) : window.MapView; }
  function gravar(obj, patch) {
    const vistos = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].filter(Boolean).forEach((m) => (m.objects || []).forEach((o) => { if (o.id === obj.id && !vistos.has(o)) { vistos.add(o); Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete o[k]; else o[k] = JSON.parse(JSON.stringify(patch[k])); }); } }));
    try { const M = window.MapView; if (M && M._map) { M._saveMap && M._saveMap('🏠 teto'); M._redrawDirty = true; } } catch (e) { /* ignora */ }
    try { const V = window.View3D, E = V && V._engine; if (E && E._ready) { const o = (E.mapData.objects || []).find((x) => x.id === obj.id); if (o && E.rebuildObjectIncremental) E.rebuildObjectIncremental(o); } } catch (e) { /* ignora */ }
  }
  function tipoAtual(o) { const pad = PC() ? PC().padraoDe(o) : o.padrao; return Object.keys(TIPOS_TETO).find((k) => TIPOS_TETO[k].padrao === pad && (k !== 'gesso' || o.tipo === 'teto-gesso')) || ''; }
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      const C = ctxDe(pn), m = C && C._map; const obj = m && (m.objects || []).find((o) => o && String(o.id) === pn.dataset.entityId); if (!obj || !ehTeto(obj.tipo)) return;
      const t = tempoDe(obj), assin = JSON.stringify([obj.id, t, obj.padrao || '', obj.tipo]); let box = pn.querySelector('.teto359');
      if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement)) return; if (box) box.remove();
      box = document.createElement('div'); box.className = 'map-panel-section teto359'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0;border-left:3px solid #a3a3a3;padding-left:6px';
      const atual = tipoAtual(obj);
      const sl = (k, rot, tit) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + ': <b data-v359="' + k + '">' + (+t[k] || 0) + '%</b></span><input type="range" min="0" max="100" step="5" data-t359="' + k + '" value="' + (+t[k] || 0) + '"></label>';
      box.innerHTML = '<div class="map-panel-section-title">🏠 Tipo de teto</div>'
        + '<label class="map-panel-field" title="Ajusta o desenho de referência, a cor e a espessura do teto (o contorno, a altura e os recortes continuam)"><span>Tipo</span><select data-tipo359><option value=""' + (atual ? '' : ' selected') + '>— (personalizado)</option>' + Object.keys(TIPOS_TETO).filter((k) => k !== 'gesso' || obj.tipo === 'teto-gesso').map((k) => '<option value="' + k + '"' + (k === atual ? ' selected' : '') + '>' + TIPOS_TETO[k].rot + '</option>').join('') + '</select></label>'
        + '<div class="map-panel-section-title" style="margin-top:6px">🍂 Ação do tempo</div>'
        + sl('escurecer', 'Escurecimento (encardido)', 'Fuligem/poeira: escurece o teto, mais junto das bordas')
        + sl('mofo', 'Mofo / bolor', 'Pontinhos escuros esverdeados (umidade), mais nos cantos')
        + sl('infiltracao', 'Manchas de infiltração', 'Auréolas amareladas de água que vazou de cima')
        + sl('musgo', 'Musgo', 'Verde nas bordas — teto externo, marquise, beiral')
        + sl('folhas', 'Folhas', 'Folhas secas na face de CIMA (a que fica para o céu): laje de marquise, pergolado, cobertura')
        + '<div style="display:flex;gap:6px;margin-top:3px"><button type="button" class="btn secondary sm" data-pre359="externo" title="Musgo, folhas e escurecimento">🌿 Externo envelhecido</button><button type="button" class="btn secondary sm" data-pre359="umido" title="Mofo e infiltração">💧 Banheiro/úmido</button><button type="button" class="btn secondary sm" data-pre359="zero">✨ Novo (0%)</button></div>';
      const ref = pn.querySelector('#obj-padrao'); const lb = ref && ref.closest('label'); if (lb) lb.after(box); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.t359; if (k) { const b = box.querySelector('[data-v359="' + k + '"]'); if (b) b.textContent = e.target.value + '%'; } });
      box.addEventListener('change', (e) => {
        const o2 = (m.objects || []).find((o) => o.id === obj.id) || obj;
        if (e.target.dataset.tipo359 != null) { const p = TIPOS_TETO[e.target.value]; if (!p) return; gravar(o2, { padrao: p.padrao, cor: p.cor, altura: p.alt }); try { const s = pn.querySelector('#obj-padrao'); if (s) s.value = p.padrao; } catch (er) { /* ignora */ } return; }
        const k = e.target.dataset.t359; if (!k) return; const t2 = tempoDe(o2); t2[k] = +e.target.value; gravar(o2, { tempo359: Object.values(t2).some((v) => +v > 0) ? t2 : undefined });
      });
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-pre359]'); if (!b) return; const o2 = (m.objects || []).find((o) => o.id === obj.id) || obj;
        const v = b.dataset.pre359 === 'externo' ? { escurecer: 45, mofo: 10, infiltracao: 0, musgo: 55, folhas: 60 } : b.dataset.pre359 === 'umido' ? { escurecer: 20, mofo: 60, infiltracao: 50, musgo: 0, folhas: 0 } : null;
        gravar(o2, { tempo359: v || undefined }); });
    });
  }
  (function tentar(n) { const a = instalar(), b = instalarMotor(), c = instalarTeto(); if (!(a && b && c) && n < 160) setTimeout(() => tentar(n + 1), 250); })(0);
  setInterval(() => { try { painel(); } catch (e) { /* ignora */ } }, 500);
  window.PisosIndustriais359 = { DES, NOMES, texturas, material, aplicarTempo, tempoDe, temTempo, TIPOS_TETO, texTempo };
})();
