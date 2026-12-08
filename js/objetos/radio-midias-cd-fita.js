/* =====================================================================================================================
 * js/objetos/radio-midias-cd-fita.js — [323ª rodada, 02/11/2026] MODO ESTUDO DO RÁDIO: CD/DVD/BLU-RAY E FITA CASSETE EM 2D E 3D
 * (window.RadioMidias — usado pela janela de js/objetos/radio-estudo-3em1.js)
 *
 * Pedido verbatim: "Sobre o objeto rádio, na aba 'Fita cassete', os rolos devem encher e esvaziar verdadeiramente. Na aba 'CD', deve haver maior
 * nível de detalhe e sincronia entre o CD, a animação do laser e os 'zeros' e 'uns' lidos. Deve haver um controle de velocidade deslizante,
 * assim como no modo estudo da televisão. Deve ser possível controlar por opções (...) características do CD, se é DVD, a capacidade de
 * armazenamento, se é somente leitura ou dá para gravar (o processo de gravar para este tipo deve ter uma esplicação detalhada e esquemático
 * 2D e 3D) etc. No 2D do CD deve ser possível aproximar tamanhamente até ver os pits (covas) de 0,5 µm de largura numa trilha em espiral de
 * passo 1,6 µm e ~5,7 km. (...) Para as explicações das abas CD e Fita cassete deve ter os esquemáticos 2D em alto nível de detalhamento e 3D
 * no mesmo nível de detalhamento. O cabeçote do leitor da fita cassete deve ser detalhado e funcional na versão 3D."
 *
 * CD/DVD/BD — um MODELO ÚNICO de tempo para tudo: a trilha é uma sequência determinística de pits e lands (comprimentos 3T…11T, como no EFM
 * do CD; o DVD usa EFM+ 3T–14T e o BD 2T–8T), lida a velocidade linear constante (CLV: 1,2–1,4 m/s no CD, 3,49 no DVD, 4,92 no BD). O disco
 * gira a ω = v/r, o carrinho do laser anda para fora uma trilha por volta, e o que passa sob o ponto do laser é o MESMO que aparece no
 * sinal do fotodiodo (claro no land, escuro no pit) e nos bits (borda = 1, sem borda = 0, um bit por T). A ampliação vai do disco inteiro
 * (120 mm) até os pits (1 px = poucos nanômetros), com régua; no gravável, o laser de escrita (potência alta, pulsos) "queima" marcas no
 * corante (R) ou funde a liga (RW: mudança de fase cristalina ↔ amorfa) atrás do ponto.
 * FITA — os rolos com o raio de verdade: r = √(r_cubo² + comprimento enrolado × espessura / π) — o da esquerda esvazia e o da direita enche
 * conforme a posição na fita (C60/C90, lado A/B); o carretel que recolhe gira mais devagar quando cheio (ω = v/r). Cabeçotes: apagamento,
 * gravação/reprodução (núcleo em anel, bobina, entreferro de ~1 µm com o campo saindo para a fita), cabrestante e rolete de pressão,
 * guias e a almofada de feltro com a mola.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  /* ─────────── mídias ópticas (fontes no fim da documentação e em assets/pesquisas/) ─────────── */
  const MIDIAS = {
    cd74: { nome: 'CD 74 min / 650 MB', fam: 'CD', lambda: 780, na: 0.45, passo: 1.6, pitMin: 0.833, larg: 0.5, prof: 0.11, v: 1.3, r0: 23, r1: 58, cap: '650 MB (74 min de áudio)', T: [3, 11] },
    cd80: { nome: 'CD 80 min / 700 MB', fam: 'CD', lambda: 780, na: 0.45, passo: 1.5, pitMin: 0.8, larg: 0.5, prof: 0.11, v: 1.2, r0: 23, r1: 58, cap: '700 MB (80 min de áudio)', T: [3, 11] },
    dvd5: { nome: 'DVD-5 (uma camada) 4,7 GB', fam: 'DVD', lambda: 650, na: 0.6, passo: 0.74, pitMin: 0.4, larg: 0.32, prof: 0.1, v: 3.49, r0: 24, r1: 58, cap: '4,7 GB', T: [3, 14] },
    dvd9: { nome: 'DVD-9 (duas camadas) 8,5 GB', fam: 'DVD', lambda: 650, na: 0.6, passo: 0.74, pitMin: 0.44, larg: 0.32, prof: 0.1, v: 3.84, r0: 24, r1: 58, cap: '8,5 GB (2 camadas)', T: [3, 14], camadas: 2 },
    bd25: { nome: 'Blu-ray 25 GB', fam: 'BD', lambda: 405, na: 0.85, passo: 0.32, pitMin: 0.149, larg: 0.13, prof: 0.08, v: 4.92, r0: 24, r1: 58, cap: '25 GB', T: [2, 8] },
    bd50: { nome: 'Blu-ray 50 GB (duas camadas)', fam: 'BD', lambda: 405, na: 0.85, passo: 0.32, pitMin: 0.149, larg: 0.13, prof: 0.08, v: 4.92, r0: 24, r1: 58, cap: '50 GB (2 camadas)', T: [2, 8], camadas: 2 },
  };
  const TIPOS = { rom: 'Prensado (somente leitura: -ROM / áudio)', r: 'Gravável uma vez (-R: corante orgânico)', rw: 'Regravável (-RW: liga de mudança de fase)' };
  const comprimentoKm = (m) => Math.PI * ((m.r1 * 1e-3) ** 2 - (m.r0 * 1e-3) ** 2) / (m.passo * 1e-6) / 1000;
  /** sequência determinística de comprimentos (em T) — pit, land, pit, land… */
  function seq(i, m) { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453, f = x - Math.floor(x), a = m.T[0], b = m.T[1]; return a + Math.floor(Math.pow(f, 1.6) * (b - a + 1)); }
  /** posição (µm ao longo da trilha) → { pit (bool), ini, fim, k } — com tabela acumulada em blocos */
  const _blocos = new Map();   /* "mídia|bloco" → { ini: Float64Array, n, k0, T } (cache das bordas, com limite) */
  function bloco(m, b) {
    const ch = m.nome + '|' + b; let e = _blocos.get(ch); if (e) return e;
    const T = m.pitMin / m.T[0], s0 = b * 4000, ini = []; let p = s0, k = b * 100000;
    while (p < s0 + 4000) { ini.push(p); p += seq(k, m) * T; k++; } ini.push(p);
    e = { ini: Float64Array.from(ini), k0: b * 100000, T }; _blocos.set(ch, e); if (_blocos.size > 64) _blocos.delete(_blocos.keys().next().value); return e;
  }
  /** posição s (µm ao longo da trilha) → { pit, ini, fim, k, T } — a trilha recomeça a sequência a cada 4 mm (determinística) */
  function trecho(m, s) {
    const b = Math.floor(Math.max(0, s) / 4000), e = bloco(m, b), a = e.ini; let lo = 0, hi = a.length - 2;
    while (lo < hi) { const md = (lo + hi + 1) >> 1; if (a[md] <= s) lo = md; else hi = md - 1; }
    const k = e.k0 + lo; return { pit: (lo % 2) === 0, ini: a[lo], fim: Math.min(a[lo + 1], (b + 1) * 4000), k, T: e.T };
  }
  /* ═══════════════════════════════ CD 2D ═══════════════════════════════ */
  /**
   * st: { t (s simulados), midia, tipo, gravar, zoom (1…~3e5) } — desenha em g (W × H). O raio do laser avança 1 passo por volta (CLV).
   * retorna { r (mm), s (µm), bits }
   */
  function cd2D(g, W, H, st) {
    const m = MIDIAS[st.midia] || MIDIAS.cd74, v = m.v * 1e6;   /* µm/s */
    /* s = distância percorrida na trilha desde o começo (µm); r(s) pela espiral: s = π(r² − r0²)/p  →  r = √(r0² + s·p/π) */
    const s = (st.s0 || 0) + st.t * v, rUm = Math.sqrt((m.r0 * 1e3) ** 2 + s * m.passo / Math.PI), r = rUm / 1e3;
    const ang = (rUm - m.r0 * 1e3) / m.passo * TAU;   /* ângulo total girado */
    g.fillStyle = '#030712'; g.fillRect(0, 0, W, H);
    const area = { x: 0, y: 0, w: W * 0.62, h: H - 120 }, cx = area.w / 2, cy = area.h / 2 + 6;
    const pxPorMm = (Math.min(area.w, area.h) * 0.46 / 60) * st.zoom;
    const umPx = 1000 / pxPorMm;   /* µm por pixel */
    g.save(); g.beginPath(); g.rect(area.x, area.y, area.w, area.h); g.clip();
    /* centro do disco na tela: em zoom alto, o laser fica no centro */
    const fz = Math.min(1, Math.log10(st.zoom) / 1.2), lx = r * pxPorMm, ox = cx - lx * fz, oy = cy;
    if (umPx > 8) {   /* o disco visto de longe: arco-íris (difração na trilha), furo, rótulo transparente */
      const R = 60 * pxPorMm, rr = 7.5 * pxPorMm;
      const gr = g.createConicGradient ? g.createConicGradient(-ang % TAU, ox, oy) : null;
      if (gr) { ['#cbd5e1', '#a5b4fc', '#f9a8d4', '#fde68a', '#a7f3d0', '#93c5fd', '#cbd5e1'].forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c)); g.fillStyle = gr; } else g.fillStyle = '#cbd5e1';
      g.beginPath(); g.arc(ox, oy, R, 0, TAU); g.fill();
      g.fillStyle = 'rgba(15,23,42,.55)'; g.beginPath(); g.arc(ox, oy, m.r0 * pxPorMm, 0, TAU); g.fill();
      g.fillStyle = '#030712'; g.beginPath(); g.arc(ox, oy, rr, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(2,6,23,.35)'; g.lineWidth = 1; for (let k = 0; k < 12; k++) { const a = -ang + k / 12 * TAU; g.beginPath(); g.moveTo(ox + Math.cos(a) * m.r0 * pxPorMm, oy + Math.sin(a) * m.r0 * pxPorMm); g.lineTo(ox + Math.cos(a) * R * 0.99, oy + Math.sin(a) * R * 0.99); g.stroke(); }
      /* área já lida/gravada (até o raio do laser) */
      g.strokeStyle = st.gravar ? 'rgba(76,29,149,.55)' : 'rgba(34,197,94,.25)'; g.lineWidth = Math.max(1, (r - m.r0) * pxPorMm); g.beginPath(); g.arc(ox, oy, (m.r0 + r) / 2 * pxPorMm, 0, TAU); g.stroke();
      /* trilho do carrinho do laser */
      g.strokeStyle = '#64748b'; g.lineWidth = 3; g.beginPath(); g.moveTo(ox + m.r0 * 0.8 * pxPorMm, oy + 10); g.lineTo(ox + 62 * pxPorMm, oy + 10); g.stroke();
      g.fillStyle = '#334155'; g.fillRect(ox + lx - 9, oy + 4, 18, 14);
    } else {
      /* de perto: trilhas (anéis) e pits ao longo delas, girando sob o laser parado no centro */
      const passoPx = m.passo / umPx;
      const nTr = Math.ceil(area.h / passoPx / 2) + 2;
      for (let j = -nTr; j <= nTr; j++) {
        const yT = cy + j * passoPx; if (yT < -4 || yT > area.h + 4) continue;
        const sTr = s - j * TAU * rUm;   /* a trilha j voltas para fora/dentro (aproximação local: espiral ≈ anéis) */
        if (sTr < 0) continue;
        if (passoPx < 2.2) { g.fillStyle = 'rgba(148,163,184,.25)'; g.fillRect(0, yT - 0.5, area.w, 1); continue; }
        const lw = Math.max(1, m.larg / umPx);
        /* pits: posição na trilha que está no x da tela = s + (x − cx)·µm/px */
        const sIni = sTr + (0 - cx) * umPx, sFim = sTr + (area.w - cx) * umPx; let p = sIni, guarda = 0;
        while (p < sFim && guarda++ < 4000) {
          const tc = trecho(m, p), x0 = cx + (tc.ini - sTr) / umPx, x1 = cx + (tc.fim - sTr) / umPx;
          const gravada = st.tipo !== 'rom' && st.gravar ? (j > 0 || (j === 0 && tc.fim < s)) : true;
          if (tc.pit && gravada) {
            if (st.tipo === 'rom') { g.fillStyle = '#475569'; } else if (st.tipo === 'r') g.fillStyle = '#4c1d95'; else g.fillStyle = '#1f2937';
            const y0 = yT - lw / 2, w = Math.max(1, x1 - x0); g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, w, lw, Math.min(lw / 2, w / 2)); else g.rect(x0, y0, w, lw); g.fill();
          }
          p = tc.fim + 1e-6;
        }
        if (st.tipo !== 'rom') { g.strokeStyle = 'rgba(148,163,184,.35)'; g.lineWidth = Math.max(1, lw * 0.4); g.beginPath(); for (let x = 0; x <= area.w; x += 4) { const w8 = Math.sin((sTr + (x - cx) * umPx) / 54 * TAU) * Math.min(3, 0.03 / umPx); x ? g.lineTo(x, yT + w8) : g.moveTo(x, yT + w8); } g.stroke(); }   /* sulco-guia com "wobble" (pré-gravado) */
      }
      /* ponto do laser (disco de Airy ~1,22·λ/NA) */
      const dSpot = 1.22 * m.lambda / 1000 / m.na, rs = Math.max(3, dSpot / 2 / umPx), cor = m.lambda > 700 ? '255,80,80' : m.lambda > 600 ? '255,60,40' : '120,90,255';
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rs * 1.6); rg.addColorStop(0, 'rgba(' + cor + ',' + (st.gravar ? 0.95 : 0.7) + ')'); rg.addColorStop(0.6, 'rgba(' + cor + ',.25)'); rg.addColorStop(1, 'rgba(' + cor + ',0)');
      g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, rs * 1.6, 0, TAU); g.fill();
      if (st.gravar) { g.fillStyle = 'rgba(255,200,120,.25)'; g.beginPath(); g.ellipse(cx - rs * 0.6, cy, rs * 1.3, rs * 0.7, 0, 0, TAU); g.fill(); }   /* calor atrás do ponto */
      D_rot(g, '⌀ do ponto ≈ ' + fmt(dSpot, 2) + ' µm', cx, cy - rs * 1.6 - 8, '#fecaca');
    }
    g.restore();
    /* régua */
    const regUm = escolherRegua(umPx * 120); const regPx = regUm / umPx;
    g.strokeStyle = '#e2e8f0'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, area.h - 16); g.lineTo(14 + regPx, area.h - 16); g.stroke(); D_rot(g, rotuloRegua(regUm), 14 + regPx / 2, area.h - 26, '#e2e8f0');
    D_rot(g, 'ampliação ' + fmtZoom(st.zoom) + ' · 1 px = ' + rotuloRegua(umPx), area.w / 2, 14, '#94a3b8');
    /* painel lateral: números */
    const px = area.w + 12, L = comprimentoKm(m), rpm = (m.v / (2 * Math.PI * r * 1e-3)) * 60;
    const linhas = [m.nome, TIPOS[st.tipo] || '', '', 'laser: ' + m.lambda + ' nm · lente NA ' + m.na, 'passo da trilha: ' + fmt(m.passo, 2) + ' µm', 'pit: ' + fmt(m.larg, 2) + ' µm de largura, mín. ' + fmt(m.pitMin, 3) + ' µm', 'profundidade ≈ λ/4 no policarbonato (~' + fmt(m.prof, 2) + ' µm)', 'trilha: ' + fmt(L, 1) + ' km (raio ' + m.r0 + '→' + m.r1 + ' mm)' + (m.camadas ? ' × ' + m.camadas + ' camadas' : ''), 'capacidade: ' + m.cap, 'velocidade linear: ' + fmt(m.v, 2) + ' m/s (CLV)', 'cabeçote em ' + fmt(r, 2) + ' mm do centro → ' + Math.round(rpm) + ' rpm reais', 'na tela (velocidade ' + (st.vel >= 0.999 ? '1×' : '1/' + fmt(1 / st.vel, 0) + '×') + '): ' + ((x) => x >= 1 ? fmt(x, 1) + ' rpm' : x * 60 >= 1 ? fmt(x * 60, 2) + ' rotações/hora' : '1 volta a cada ' + fmt(1 / x / 1440, 1) + ' dias')(rpm * (st.vel || 1)) /* [324ª] "As RPM … devem ser ajustadas de acordo com a velocidade definida" */, 'lidos: ' + fmt(s / 1e6, 3) + ' m de trilha'].concat(st.batida ? ((b) => ['💥 disco balançando: ±' + fmt(Math.abs(b.h) * 1e6, 0) + ' µm no ponto — o servo de foco acompanha'])(balanco(st, r * 1e-3)) : []);
    linhas.forEach((t, i) => D_rot(g, t, px, 22 + i * 17, i === 0 ? '#fde68a' : '#cbd5e1', 'left', i === 0 ? 'bold 13px' : '12px'));
    if (st.gravar && st.tipo !== 'rom') {
      const yy = 22 + linhas.length * 17 + 10; D_rot(g, st.tipo === 'r' ? 'gravando: o laser sobe de ~0,7 para ~20 mW em pulsos;' : 'gravando: pulsos fundem a liga (~600 °C) e o', px, yy, '#fca5a5', 'left');
      D_rot(g, st.tipo === 'r' ? 'o corante aquece (~250 °C), escurece e deforma: a marca' : 'resfriamento rápido a deixa AMORFA (escura); ~200 °C', px, yy + 15, '#fca5a5', 'left');
      D_rot(g, st.tipo === 'r' ? 'reflete menos, como um pit.' : 'por mais tempo a recristaliza (apaga).', px, yy + 30, '#fca5a5', 'left');
    }
    /* sinal do fotodiodo e bits, sincronizados com o que passa sob o laser */
    const y0 = H - 112, larg = W - 24, janelaUm = Math.max(m.pitMin * 18, umPx * 40), T = m.pitMin / m.T[0];
    g.fillStyle = '#0b1220'; g.fillRect(12, y0, larg, 104); g.strokeStyle = '#1e293b'; g.strokeRect(12, y0, larg, 104);
    D_rot(g, 'sinal do fotodiodo (claro no land, escuro no pit) — o mesmo trecho que está sob o laser agora', 18, y0 + 11, '#94a3b8', 'left', '11px');
    g.strokeStyle = '#38bdf8'; g.lineWidth = 1.6; g.beginPath(); let bits = '';
    for (let i = 0; i <= larg; i++) { const ss = s - janelaUm / 2 + i / larg * janelaUm, tc = trecho(m, ss); const borda = Math.min(ss - tc.ini, tc.fim - ss) / (T * 0.6); const nv = tc.pit ? 0.25 + 0.75 * Math.max(0, 1 - Math.min(1, borda)) * 0.5 : 1 - 0.75 * Math.max(0, 1 - Math.min(1, borda)) * 0.5; const yv = y0 + 26 + (1 - nv) * 36; i ? g.lineTo(12 + i, yv) : g.moveTo(12, yv); }
    g.stroke(); g.lineWidth = 1;
    g.strokeStyle = '#f87171'; g.beginPath(); g.moveTo(12 + larg / 2, y0 + 18); g.lineTo(12 + larg / 2, y0 + 100); g.stroke();
    /* bits: um por T; 1 = borda pit/land */
    const nT = Math.floor(janelaUm / T), s0b = Math.floor((s - janelaUm / 2) / T) * T;
    g.font = 'bold 12px ui-monospace,monospace'; g.textAlign = 'center';
    for (let i = 0; i < nT; i++) { const sa = s0b + i * T, sb = sa + T, x = 12 + ((sa + T / 2) - (s - janelaUm / 2)) / janelaUm * larg; if (x < 14 || x > 12 + larg - 2) continue; const a = trecho(m, sa + T * 0.01), b = trecho(m, sb - T * 0.01); const um = a.k !== b.k ? '1' : '0'; bits += um; g.fillStyle = um === '1' ? '#facc15' : '#64748b'; g.fillText(um, x, y0 + 88); }
    g.textAlign = 'left'; D_rot(g, 'bits (1 = borda pit↔land, 0 = sem borda; 1 bit a cada T = ' + fmt(T * 1000, 0) + ' nm) → ' + (m.fam === 'CD' ? 'EFM: 14 bits = 1 byte' : m.fam === 'DVD' ? 'EFM+: 16 bits = 1 byte' : '17PP: 3 bits = 2 de dado'), 18, y0 + 100, '#94a3b8', 'left', '11px');
    return { r, s, rpm, ox, oy, pxPorMm, discoVisivel: umPx > 8, areaW: area.w };
  }
  function escolherRegua(um) { const e = Math.pow(10, Math.floor(Math.log10(um))); for (const k of [1, 2, 5]) if (k * e >= um * 0.5) return k * e; return 10 * e; }
  function rotuloRegua(um) { return um >= 1000 ? fmt(um / 1000, um >= 1e4 ? 0 : 1) + ' mm' : um >= 1 ? fmt(um, um >= 10 ? 0 : 1) + ' µm' : fmt(um * 1000, 0) + ' nm'; }
  const fmtZoom = (z) => (z >= 1000 ? fmt(z / 1000, 0) + ' mil×' : fmt(z, z < 10 ? 1 : 0) + '×');
  const fmt = (v, c) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: c == null ? 2 : c, minimumFractionDigits: 0 });
  function D_quebrar(g, t, x, y, larg, cor) { g.font = '11px system-ui'; g.fillStyle = cor || '#e2e8f0'; g.textAlign = 'left'; g.textBaseline = 'middle'; let l = '', yy = y; String(t).split(' ').forEach((p) => { const tt = l ? l + ' ' + p : p; if (g.measureText(tt).width > larg && l) { g.fillText(l, x, yy); yy += 14; l = p; } else l = tt; }); if (l) g.fillText(l, x, yy); g.textBaseline = 'alphabetic'; }
  function D_rot(g, t, x, y, cor, al, fonte) { g.fillStyle = cor || '#e2e8f0'; g.font = (fonte || '11px') + ' system-ui'; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }

  /* ═══════════════════════════════ FITA 2D ═══════════════════════════════ */
  const FITAS = { c60: { nome: 'C60 (30 min por lado)', min: 60, esp: 18, comp: 92 }, c90: { nome: 'C90 (45 min por lado)', min: 90, esp: 12, comp: 135 }, c120: { nome: 'C120 (60 min por lado)', min: 120, esp: 9, comp: 180 } };
  const TIPOS_FITA = { I: 'Tipo I — óxido de ferro (normal, 120 µs)', II: 'Tipo II — dióxido de cromo/cobalto (70 µs)', IV: 'Tipo IV — metal puro (70 µs)' };
  const R_CUBO = 11;   /* mm */
  /** estado dos rolos: posição p (m de fita já passada do lado escolhido) → raios */
  function rolos(f, p) {
    const L = f.comp, e = f.esp * 1e-3;   /* mm */
    const esq = Math.max(0, L - p) * 1000, dir = Math.max(0, p) * 1000;   /* mm de fita em cada rolo */
    return { rE: Math.sqrt(R_CUBO * R_CUBO + esq * e / Math.PI), rD: Math.sqrt(R_CUBO * R_CUBO + dir * e / Math.PI) };
  }
  /* [325ª] "A fita deve ser enrolada de verdade [...] No 3D, a fita deve fazer o contorno sobre a superfície dos cilindros de verdade e encher
     e esvaziar os rolos indo pela lateral do rolo, não no meio do rolo" — o CAMINHO da fita, em mm no quadro do cassete (u: 0–100,4 da
     esquerda para a direita; v: 0–63,8 de trás para a frente), como uma correia: tangentes externas entre os rolos (raio de cada um pelo
     comprimento enrolado) e os roletes-guia dos cantos, com arcos de contato nos roletes; a fita entra/sai de cada rolo pela LATERAL
     (tangente à superfície do rolo). Ao longo do caminho, s (mm) dá a posição de cada ponto na fita (para os ímãs gravados). */
  const C_E = [28.75, 31], C_D = [71.25, 31], GUIA_R = 2.2, G_E = [8.6, 55.6], G_D = [91.8, 55.6], V_FRENTE = G_E[1] + GUIA_R, INTERIOR = [50.2, 30];
  function tangente(A, rA, B, rB) {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), c = Math.max(-1, Math.min(1, (rA - rB) / L)), f = Math.atan2(dy, dx), q = Math.acos(c), M = [(A[0] + B[0]) / 2 - INTERIOR[0], (A[1] + B[1]) / 2 - INTERIOR[1]];
    let a = f + q; if (Math.cos(a) * M[0] + Math.sin(a) * M[1] < 0) a = f - q;
    return { a, pA: [A[0] + rA * Math.cos(a), A[1] + rA * Math.sin(a)], pB: [B[0] + rB * Math.cos(a), B[1] + rB * Math.sin(a)] };
  }
  function arco(C, r, a1, a2, n) { let d = a2 - a1; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const m = a1 + d / 2; if (Math.cos(m) * (C[0] - INTERIOR[0]) + Math.sin(m) * (C[1] - INTERIOR[1]) < 0) d = d > 0 ? d - TAU : d + TAU; const out = []; for (let i = 1; i < n; i++) { const a = a1 + d * i / n; out.push([C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)]); } return out; }
  function caminhoFita(rE, rD) {
    const t1 = tangente(C_E, rE, G_E, GUIA_R), t2 = tangente(G_E, GUIA_R, G_D, GUIA_R), t3 = tangente(G_D, GUIA_R, C_D, rD);
    const pts = [t1.pA, t1.pB, ...arco(G_E, GUIA_R, t1.a, t2.a, 8), t2.pA, t2.pB, ...arco(G_D, GUIA_R, t2.a, t3.a, 8), t3.pA, t3.pB];
    const sAc = [0]; for (let i = 1; i < pts.length; i++) sAc.push(sAc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, s: sAc, frente: [t2.pA, t2.pB], aE: Math.atan2(t1.pA[1] - C_E[1], t1.pA[0] - C_E[0]), aD: Math.atan2(t3.pB[1] - C_D[1], t3.pB[0] - C_D[0]) };
  }
  /** magnetização gravada (analógica) num ponto da fita: o som de então (exagerado: 1 kHz na fita real = 47,6 µm) */
  const LAMBDA = 7;   /* mm por ciclo no desenho */
  function magnetizacao(sMm) { const u = sMm / LAMBDA; return 0.62 * Math.sin(TAU * u) + 0.26 * Math.sin(TAU * u * 2.37 + 1) + 0.12 * Math.sin(TAU * u * 0.41); }
  function fita2D(g, W, H, st) {
    /* [324ª] "os rolos da fita devem girar de forma coerente, esvaziando um e enchendo o outro em velocidades de acordo. Produza um
       algoritmo para controlar o giro de acordo com o comprimento da fita." — ALGORITMO (a cada quadro, passo dt):
         1. raios pelo comprimento enrolado: rE = √(r₀² + (L − p)·e/π), rD = √(r₀² + p·e/π)  (r₀ = cubo, e = espessura, p = fita já passada);
         2. velocidade linear da fita: tocar/gravar → o CABRESTANTE impõe v = 4,76 cm/s; avanço → o motor gira o rolo da DIREITA a ω_m
            constante (v = ω_m·rD, cresce conforme ele enche); rebobinar → o motor gira o da ESQUERDA (v = ω_m·rE);
         3. Δp = v·dt, limitado ao começo/fim da fita (no fim o motor para e os rolos param);
         4. cada rolo gira Δθ = Δp / r — o cheio gira devagar, o vazio depressa, e a soma das voltas bate com o comprimento passado. */
    const f = FITAS[st.fita] || FITAS.c60, L = f.comp, OMEGA_M = TAU * 5.2;   /* ~310 rpm no motor de bobinamento */
    const dir = st.modo === 'rew' ? -1 : 1, r0s = rolos(f, st.pos || 0);
    const v = st.modo === 'parado' ? 0 : st.modo === 'ff' ? OMEGA_M * r0s.rD / 1000 : st.modo === 'rew' ? OMEGA_M * r0s.rE / 1000 : 0.0476;
    const pAnt = st.pos || 0; st.pos = Math.max(0, Math.min(L, pAnt + dir * v * (st.dt || 0))); const dP = st.pos - pAnt;
    /* [325ª] "quando a fita chegar ao fim, deve parar de girar" — no fim (ou no começo, rebobinando) o mecanismo desarma: tudo para */
    if (st.modo !== 'parado' && ((dir > 0 && st.pos >= L) || (dir < 0 && st.pos <= 0))) { st.fimMsg = dir > 0 ? 'fim da fita — ⏪ rebobine ou vire o lado' : 'fita rebobinada (início)'; st.modo = 'parado'; if (st._aoParar) st._aoParar(); }
    const { rE, rD } = rolos(f, st.pos);
    /* [328ª] "No 3D e no 2D, o sentido de giro e o encher e esvaziar está com a lógica invertida. Pois pelo sentido de giro, atualmente, está
       enchendo, quando deveria estar esvaziando e está esvaziando quando deveria estar enchendo." — a fita sai pela lateral EXTERNA do rolo
       de alimentação (à esquerda, descendo para o rolete-guia) e entra pela lateral externa do de recolhimento (à direita, subindo): como numa
       correia por fora de duas polias, tocando os DOIS rolos giram no sentido ANTI-HORÁRIO (visto pela janela do lado tocado); antes giravam
       no horário, que é o sentido de quem enche o da esquerda e esvazia o da direita. Ângulo do desenho: positivo = horário (y para baixo). */
    st.dAngE = -dP / (rE * 1e-3); st.dAngD = -dP / (rD * 1e-3);
    st.rpmE = st.dt ? Math.abs(st.dAngE) / st.dt * 60 / TAU : 0; st.rpmD = st.dt ? Math.abs(st.dAngD) / st.dt * 60 / TAU : 0; st.vFita = st.dt ? Math.abs(dP) / st.dt : 0;
    g.fillStyle = '#060b16'; g.fillRect(0, 0, W, H);
    const k = Math.min(W * 0.56 / 104, (H - 92) / 100), ox = 14, oy = 12;   /* a fita (100,4 × 63,8 mm) à esquerda; o cabeçote ampliado à direita */   /* fita de 100,4 × 63,8 mm em escala */
    const X = (mm) => ox + mm * k, Y = (mm) => oy + mm * k;
    /* casco */
    g.fillStyle = '#1f2937'; g.strokeStyle = '#475569'; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(X(0), Y(0), 100.4 * k, 63.8 * k, 4 * k); else g.rect(X(0), Y(0), 100.4 * k, 63.8 * k); g.fill(); g.stroke();
    g.fillStyle = '#0f172a'; g.fillRect(X(30), Y(18), 40 * k, 20 * k); D_rot(g, 'janela', X(50), Y(16), '#64748b');
    g.fillStyle = '#e5e7eb'; g.fillRect(X(4), Y(4), 92 * k, 8 * k); D_rot(g, 'LADO ' + (st.lado || 'A') + ' · ' + f.nome + ' · ' + (st.tipoFita || 'I'), X(50), Y(8), '#111827', 'center', 'bold ' + Math.max(9, Math.round(3.4 * k)) + 'px');
    /* rolos (centros a 42,5 mm um do outro) */
    const cE = [X(28.75), Y(31)], cD = [X(71.25), Y(31)];
    const angE = (st.angE = (st.angE || 0) + st.dAngE), angD = (st.angD = (st.angD || 0) + st.dAngD);
    /* [328ª] a espiral do enrolamento presa ao cubo: no de alimentação a fita, seguida do cubo para fora, vai no sentido anti-horário
       (sp = −1); no de recolhimento, no horário (sp = +1). Girando os dois no anti-horário, a espiral da esquerda parece correr para dentro
       (esvaziando) e a da direita para fora (enchendo) — o que o olho espera de cada um. */
    [[cE, rE, angE, -1], [cD, rD, angD, 1]].forEach(([c, r, a, sp]) => {
      g.fillStyle = '#3f2a1d'; g.beginPath(); g.arc(c[0], c[1], r * k, 0, TAU); g.fill();
      { g.strokeStyle = 'rgba(0,0,0,.28)'; g.beginPath(); const voltas = Math.max(0.2, (r - R_CUBO) / 1.6), pas = Math.ceil(voltas * 48); for (let i = 0; i <= pas; i++) { const u = i / pas, rr = R_CUBO + (r - R_CUBO) * u, aa = a + sp * u * voltas * TAU; const px = c[0] + Math.cos(aa) * rr * k, py = c[1] + Math.sin(aa) * rr * k; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }   /* [325ª] o enrolamento é uma espiral (espaçamento exagerado), que gira com o rolo */
      g.strokeStyle = 'rgba(253,230,138,.55)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const aa = a + i / 3 * TAU; g.beginPath(); g.moveTo(c[0] + Math.cos(aa) * R_CUBO * k, c[1] + Math.sin(aa) * R_CUBO * k); g.lineTo(c[0] + Math.cos(aa) * r * k, c[1] + Math.sin(aa) * r * k); g.stroke(); } g.lineWidth = 1;   /* marcas no rolo (mostram o giro) */
      g.fillStyle = '#f3f4f6'; g.beginPath(); g.arc(c[0], c[1], R_CUBO * k, 0, TAU); g.fill();
      g.fillStyle = '#9ca3af'; g.beginPath(); g.arc(c[0], c[1], 4.2 * k, 0, TAU); g.fill();
      g.fillStyle = '#f3f4f6'; for (let i = 0; i < 6; i++) { const aa = a + i / 6 * TAU; g.beginPath(); g.arc(c[0] + Math.cos(aa) * 3.6 * k, c[1] + Math.sin(aa) * 3.6 * k, 0.9 * k, 0, TAU); g.fill(); }   /* dentes do cubo girando */
    });
    D_rot(g, 'alimentação: r ' + fmt(rE, 1) + ' mm · ' + fmt(st.rpmE, 0) + ' rpm', cE[0], Y(56), '#cbd5e1'); D_rot(g, 'recolhimento: r ' + fmt(rD, 1) + ' mm · ' + fmt(st.rpmD, 0) + ' rpm', cD[0], Y(60), '#cbd5e1');
    /* [325ª] o caminho de verdade: tangente de cada rolo → roletes-guia dos cantos (com o arco de contato) → frente (cabeçotes) → rolo;
       a fita é uma FITA (espessura exagerada no desenho; a real tem ~12 µm) com o lado do óxido marrom e o da base mais claro */
    const CF = caminhoFita(rE, rD), espPx = Math.max(2.5, 0.9 * k), sBase = (st.pos || 0) * 1000;
    [[G_E, '#e5e7eb'], [G_D, '#e5e7eb']].forEach(([c, cor]) => { g.fillStyle = cor; g.beginPath(); g.arc(X(c[0]), Y(c[1]), GUIA_R * k, 0, TAU); g.fill(); g.fillStyle = '#9ca3af'; g.beginPath(); g.arc(X(c[0]), Y(c[1]), GUIA_R * k * 0.35, 0, TAU); g.fill(); });
    g.lineJoin = 'round'; g.lineCap = 'butt';
    g.strokeStyle = '#b07a4a'; g.lineWidth = espPx + 1.5; g.beginPath(); CF.pts.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])))); g.stroke();
    g.strokeStyle = '#5b3416'; g.lineWidth = espPx; g.stroke();
    /* ímãs gravados ao longo do caminho (analógico: a força segue o som): N vermelho / S azul, intensidade = |magnetização| */
    const nSeg = CF.pts.length - 1, iF = CF.pts.indexOf(CF.frente[0]), sCab2 = (iF >= 0 ? CF.s[iF] : 0) + (50.2 - CF.frente[0][0]);
    for (let i = 0; i < nSeg; i++) { const a = CF.pts[i], b = CF.pts[i + 1], Ls = CF.s[i + 1] - CF.s[i], n = Math.max(1, Math.round(Ls / 1.1)); for (let j = 0; j < n; j++) { const u0 = j / n, sa = CF.s[i] + Ls * (u0 + 0.5 / n), m = (st.modo === 'gravar' && sa > sCab2) ? 0 : magnetizacao(sBase - sa), x = a[0] + (b[0] - a[0]) * (u0 + 0.5 / n), y = a[1] + (b[1] - a[1]) * (u0 + 0.5 / n); g.fillStyle = m > 0 ? 'rgba(239,68,68,' + (0.15 + 0.8 * m) + ')' : 'rgba(59,130,246,' + (0.15 - 0.8 * m) + ')'; g.fillRect(X(x) - espPx * 0.35, Y(y) - espPx * 0.35, espPx * 0.7, espPx * 0.7); } }
    /* a fita entra pela lateral do rolo: marca do ponto de tangência */
    [[C_E, rE, CF.aE], [C_D, rD, CF.aD]].forEach(([c, r, a]) => { g.fillStyle = '#fde68a'; g.beginPath(); g.arc(X(c[0] + r * Math.cos(a)), Y(c[1] + r * Math.sin(a)), 2, 0, TAU); g.fill(); });
    const yF = Y(V_FRENTE);
    /* mecanismo (abaixo): cabeçote de apagamento, cabeçote R/P, cabrestante, rolete, almofada de feltro */
    const yM = yF + espPx / 2 + 0.5;   /* os cabeçotes encostam na fita pela frente (pelas janelas do cassete) */
    g.fillStyle = '#94a3b8'; g.fillRect(X(30) - 9, yM, 18, 22); D_rot(g, 'cabeçote de apagamento', X(30), yM + 32, '#cbd5e1');
    if (st.modo === 'gravar') { g.fillStyle = 'rgba(250,204,21,.35)'; g.beginPath(); g.arc(X(30), yF, 9, Math.PI, 0); g.fill(); }
    g.fillStyle = '#d1d5db'; g.fillRect(X(50) - 12, yM, 24, 26); g.fillStyle = '#111827'; g.fillRect(X(50) - 0.6, yM, 1.2, 4); D_rot(g, 'cabeçote de gravação/reprodução', X(50), yM + 50, '#cbd5e1');
    g.fillStyle = '#a16207'; g.fillRect(X(50) - 8, yF - 7, 16, 5); D_rot(g, 'feltro + mola', X(50), yF - 14, '#fde68a');
    g.fillStyle = '#e5e7eb'; g.beginPath(); g.arc(X(72), yF - espPx / 2 - 3, 3, 0, TAU); g.fill(); g.fillStyle = '#111827'; g.beginPath(); g.arc(X(72), yF + espPx / 2 + 7, 7, 0, TAU); g.fill();   /* cabrestante por dentro, rolete por fora: a fita entre os dois */
    g.save(); g.translate(X(72), yF + espPx / 2 + 7); g.rotate(st.pos * 40); g.fillStyle = '#4b5563'; g.fillRect(-1, -6, 2, 12); g.restore();
    D_rot(g, 'cabrestante + rolete de pressão (' + (st.modo === 'ff' || st.modo === 'rew' ? 'soltos' : '4,76 cm/s') + ')', X(72), yM + 68, '#cbd5e1');
    /* ampliação do cabeçote (à direita): núcleo em anel, bobina, entreferro, o campo e o sinal */
    const hx = Math.round(W * 0.6), hy = 12, hw = W - hx - 12, hh = H - 44;
    g.fillStyle = '#0b1220'; g.fillRect(hx, hy, hw, hh); g.strokeStyle = '#1e293b'; g.strokeRect(hx, hy, hw, hh);
    D_rot(g, 'cabeçote de gravação/reprodução ampliado', hx + hw / 2, hy + 12, '#94a3b8');
    const cxh = hx + hw / 2, cyh = hy + hh * 0.42, rN = Math.min(46, hw * 0.16);
    /* fita passando sobre o entreferro, com os domínios */
    g.fillStyle = '#7c4a21'; g.fillRect(hx + 8, cyh - rN - 16, hw - 16, 10);
    for (let i = 0; i < 40; i++) { const x = hx + 8 + ((i * (hw - 16) / 40 + st.pos * 4000) % (hw - 16)), sg = Math.sin((x - st.pos * 4000) / 23); g.fillStyle = sg > 0 ? '#ef4444' : '#3b82f6'; g.fillRect(x, cyh - rN - 16, (hw - 16) / 40 * 0.8, 10); }
    D_rot(g, 'fita (ímãs gravados: N→S vermelho, S→N azul)', cxh, cyh - rN - 26, '#fca5a5');
    g.strokeStyle = '#9ca3af'; g.lineWidth = 12; g.beginPath(); g.arc(cxh, cyh, rN, -Math.PI / 2 + 0.06, -Math.PI / 2 - 0.06 + TAU); g.stroke(); g.lineWidth = 1;   /* núcleo em anel, entreferro em cima */
    for (let i = 0; i < 8; i++) { g.strokeStyle = '#d97706'; g.lineWidth = 2; g.beginPath(); g.ellipse(cxh - rN * 0.55 + i * rN * 0.16, cyh + rN, 3, 10, 0, 0, TAU); g.stroke(); } g.lineWidth = 1;
    D_rot(g, 'bobina', cxh, cyh + rN + 22, '#fdba74'); D_rot(g, 'núcleo (ferrite/permalloy)', cxh + rN + 12, cyh, '#cbd5e1', 'left');
    const gravando = st.modo === 'gravar', sg = Math.sin(st.pos * 900);
    g.strokeStyle = 'rgba(250,204,21,' + (0.4 + 0.5 * Math.abs(sg)) + ')'; for (let j = 1; j <= 3; j++) { g.beginPath(); g.ellipse(cxh, cyh - rN - 4, 4 + j * 5, 3 + j * 4, 0, Math.PI, 0); g.stroke(); }
    D_quebrar(g, 'entreferro ~1 µm: ' + (gravando ? 'a corrente da bobina (áudio + polarização de ~100 kHz) faz o campo sair por ele e MAGNETIZAR a fita' : 'os ímãs da fita passando fazem o fluxo no núcleo variar → tensão na bobina'), hx + 10, cyh + rN + 40, hw - 20, '#fde68a');
    /* sinal na bobina */
    const gy = hy + hh - 70, gw = hw - 24;
    g.strokeStyle = '#1e293b'; g.beginPath(); g.moveTo(hx + 12, gy); g.lineTo(hx + 12 + gw, gy); g.stroke();
    g.strokeStyle = '#22c55e'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= gw; i++) { const ph = st.pos * 900 - (gw - i) * 0.05, yv = gy - (Math.sin(ph) * 0.7 + Math.sin(ph * 2.7) * 0.25) * 26 * (st.modo === 'ff' || st.modo === 'rew' ? 0.1 : 1); i ? g.lineTo(hx + 12 + i, yv) : g.moveTo(hx + 12, yv); } g.stroke(); g.lineWidth = 1;
    D_rot(g, gravando ? 'corrente de gravação (o som)' : 'tensão na bobina (milivolts → pré-amplificador)', cxh, gy + 40, '#86efac');
    const ladoMin = f.min / 2, tMin = st.pos / 0.0476 / 60;
    D_rot(g, (st.modo === 'parado' ? '⏹ parado' : st.modo === 'ff' ? '⏩ avanço rápido' : st.modo === 'rew' ? '⏪ rebobinando' : st.modo === 'gravar' ? '⏺ gravando' : '▶ tocando') + ' · ' + fmt(tMin, 1) + ' de ' + ladoMin + ' min · ' + fmt(st.pos, 1) + ' de ' + L + ' m de fita (' + f.esp + ' µm de espessura)', W / 2, H - 14, '#e2e8f0');
    if (st.modo === 'parado') D_rot(g, '⏹ ' + (st.fimMsg || 'parado'), X(50.2), Y(46), '#fbbf24', 'center', 'bold 14px');
  }

  /* ═══════════════════════════════ 3D: CD/DVD/BD ═══════════════════════════════ */
  /* [325ª] "Faça um 3D robusto de todas as peças envolvidas na leitura/gravação do CD/DVD/Blu-ray. O motor que inicia o giro do disco, o
     cabeçote se movendo, o laser batendo nas irregularidades da superfície, as engrenagens, o carrossel dentado de borracha que o cabeçote
     usa, o flat cable, os sinais elétricos. Deve ter um botão para simular uma batida de modo que o disco balance enquanto está girando. Deve
     haver um som da batida e um barulho que o disco faz enquanto está balançando. O leitor do cabeçote deve usar seu sistema magnético para
     manter a distância [...] subindo e descendo o leitor de acordo com a distância do disco em relação a ele." — o leitor inteiro:
       • chassi; motor do prato (sem escovas: estator com 9 bobinas, rotor externo, eixo), prato com anel de borracha, cone de centragem,
         grampo magnético por cima;
       • unidade óptica (OPU) no carrinho, correndo em duas guias: diodo laser, grade de difração (3 feixes), divisor de feixe polarizado,
         colimadora, espelho de 45°, lente objetiva no ATUADOR (bobina de foco, 2 de trilha, 4 fios de suspensão e os ímãs N/S), fotodiodo
         de 4 quadrantes; o caminho de ida e de volta da luz;
       • cremalheira dentada (plástico/borracha) presa no carrinho, engrenagem de saída, engrenagem dupla intermediária e o pinhão do motor
         do carrinho — giram de acordo com o deslocamento;
       • cabo flexível (flat cable) com a dobra em U que acompanha o carrinho, a placa com os CIs (DSP/decodificador, driver dos motores,
         amplificador de RF) e pulsos dos sinais correndo pelo cabo e pelas trilhas; osciloscópio com o RF, o erro de foco (FE) e o de trilha;
       • 💥 batida: o disco balança (oscila e precessa, amortecendo), com o som do impacto e o ruído do balanço; o servo de foco sobe e
         desce a lente para manter o ponto na camada (FE ≈ 0 depois de um atraso pequeno). */
  const SOM_CD = { ac: null };
  function batida(st) {
    st.batida = { t0: performance.now(), A: 0.045 };
    try {
      const ac = SOM_CD.ac || (SOM_CD.ac = new (window.AudioContext || window.webkitAudioContext)()); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime;
      const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      /* impacto: ruído curto + baque grave */
      const s1 = ac.createBufferSource(); s1.buffer = b; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; const g1 = ac.createGain(); g1.gain.setValueAtTime(0.6, t); g1.gain.exponentialRampToValueAtTime(0.001, t + 0.18); s1.connect(lp); lp.connect(g1); g1.connect(ac.destination); s1.start(t); s1.stop(t + 0.3);
      const o = ac.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25); const g2 = ac.createGain(); g2.gain.setValueAtTime(0.5, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g2); g2.connect(ac.destination); o.start(t); o.stop(t + 0.35);
      /* o balanço: zumbido arranhado com batimento na frequência do giro, que some com o amortecimento */
      const s2 = ac.createBufferSource(); s2.buffer = b; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 850; bp.Q.value = 3; const g3 = ac.createGain(); g3.gain.setValueAtTime(0.0001, t); g3.gain.linearRampToValueAtTime(0.22, t + 0.08); g3.gain.exponentialRampToValueAtTime(0.0005, t + 3.8);
      const lfo = ac.createOscillator(); lfo.frequency.value = 7; const lg = ac.createGain(); lg.gain.value = 0.5; const am = ac.createGain(); am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
      s2.connect(bp); bp.connect(am); am.connect(g3); g3.connect(ac.destination); s2.start(t); lfo.start(t); s2.stop(t + 4); lfo.stop(t + 4);
    } catch (e) { /* sem áudio */ }
  }
  /** balanço do disco agora (rad) e o desvio vertical no raio r (m) */
  function balanco(st, r) {
    const B = st.batida; if (!B) return { tx: 0, tz: 0, h: 0, e: 0 };
    const t = (performance.now() - B.t0) / 1000, e = Math.exp(-t / 1.1); if (e < 0.003) { st.batida = null; return { tx: 0, tz: 0, h: 0, e: 0 }; }
    const w = TAU * 6.5, A = B.A * e, tx = A * Math.sin(w * t), tz = A * Math.cos(w * t) * 0.8 + A * 0.4 * Math.sin(TAU * 17 * t);
    return { tx, tz, h: r * tz, e };
  }
  function cd3D(palco, st) {
    const MM = window.Mini3D; const P = MM && MM.criar(palco, { fundo: 0x050a14, alvo: [0.03, -0.006, 0], dist: 0.3, yaw: 0.7, pitch: 0.5, distMin: 0.003 }); if (!P) return null;
    const T = P.T, M = MM.M, g = new T.Group(); P.cena.add(g);
    const m = () => MIDIAS[st.midia] || MIDIAS.cd74;
    const metal = (c, ex) => M.mat(T, c, Object.assign({ metalness: 0.85, roughness: 0.3 }, ex || {}));
    /* ── chassi ── */
    const chassi = M.caixa(T, 0.17, 0.0015, 0.12, metal(0x6b7280, { roughness: 0.5 }), 0.035, -0.0225, 0); g.add(chassi); P.rotulo(chassi, 'chassi (chapa)', 'rgba(203,213,225,.9)');
    /* [328ª] detalhes: parafusos do chassi com arruelas e as buchas de borracha (amortecedores) nos cantos */
    [[-0.045, -0.055], [-0.045, 0.055], [0.115, -0.055], [0.115, 0.055]].forEach(([x, z]) => { g.add(M.cil(T, 0.0035, 0.0035, 0.004, M.mat(T, 0x111111, { roughness: 0.95 }), x, -0.0245, z, 20)); g.add(M.cil(T, 0.0018, 0.0018, 0.0008, metal(0xd1d5db), x, -0.0213, z, 16)); g.add(M.caixa(T, 0.0024, 0.0003, 0.0005, M.mat(T, 0x374151), x, -0.0208, z)); });
    /* ── motor do prato (sem escovas) ── */
    const motor = new T.Group(); g.add(motor);
    motor.add(M.cil(T, 0.017, 0.017, 0.0012, M.mat(T, 0x166534), 0, -0.0205, 0, 32));   /* placa do motor */
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, c = M.caixa(T, 0.003, 0.004, 0.0035, M.mat(T, 0xb45309, { metalness: 0.6 }), Math.cos(a) * 0.0085, -0.0175, Math.sin(a) * 0.0085); c.rotation.y = -a; motor.add(c); }
    const rotor = new T.Group(); motor.add(rotor);
    const can = M.cil(T, 0.0135, 0.0135, 0.006, new T.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.25, transparent: true, opacity: 0.55 }), 0, -0.0145, 0, 40); rotor.add(can);
    rotor.add(M.caixa(T, 0.002, 0.0062, 0.0008, M.basico(T, 0xfbbf24), 0.0133, -0.0145, 0));   /* marca no rotor */
    rotor.add(M.cil(T, 0.0013, 0.0013, 0.02, metal(0xe5e7eb), 0, -0.008, 0, 12));   /* eixo */
    const prato = M.cil(T, 0.0145, 0.0145, 0.0028, M.mat(T, 0x1f2937, { roughness: 0.7 }), 0, -0.0026, 0, 40); rotor.add(prato);
    const borr = new T.Mesh(new T.TorusGeometry(0.0118, 0.0009, 8, 48), M.mat(T, 0x111111, { roughness: 0.95 })); borr.rotation.x = Math.PI / 2; borr.position.y = -0.0011; rotor.add(borr);
    const cone = new T.Mesh(new T.CylinderGeometry(0.0055, 0.0075, 0.003, 32), M.mat(T, 0x374151)); cone.position.y = 0.0003; rotor.add(cone);
    P.rotulo(can, 'motor do prato (sem escovas, 9 bobinas)', 'rgba(203,213,225,.95)'); P.rotulo(borr, 'anel de borracha do prato', 'rgba(156,163,175,.95)');
    /* ── disco (grupo que balança) ── */
    const bal = new T.Group(); g.add(bal); const disco = new T.Group(); bal.add(disco);
    const policarb = new T.Mesh(new T.RingGeometry(0.0075, 0.06, 128, 1), new T.MeshPhysicalMaterial({ color: 0xdfe6ee, metalness: 0.9, roughness: 0.15, iridescence: 1, iridescenceIOR: 1.5, side: T.DoubleSide, transparent: true, opacity: 0.9 })); policarb.rotation.x = -Math.PI / 2; disco.add(policarb);
    const camada = new T.Mesh(new T.RingGeometry(0.023, 0.058, 128, 1), new T.MeshStandardMaterial({ color: 0xa5b4fc, metalness: 0.6, roughness: 0.3, transparent: true, opacity: 0.25, side: T.DoubleSide, depthWrite: false })); camada.rotation.x = -Math.PI / 2; camada.position.y = 0.0004; disco.add(camada);
    /* marca de referência impressa no rótulo (só mostra o giro; não é uma peça do leitor) */
    const marca = M.caixa(T, 0.01, 0.0003, 0.0015, M.basico(T, 0xf43f5e), 0.04, 0.0009, 0); disco.add(marca); P.rotulo(marca, 'marca de referência (mostra o giro)', 'rgba(254,205,211,.95)');
    const grampo = new T.Group(); bal.add(grampo);
    grampo.add(M.cil(T, 0.016, 0.016, 0.0035, M.mat(T, 0x111827, { roughness: 0.6, transparent: true, opacity: 0.75 }), 0, 0.0033, 0, 36));
    grampo.add(M.cil(T, 0.006, 0.006, 0.0015, M.mat(T, 0xdc2626), 0, 0.0022, 0, 24)); grampo.add(M.cil(T, 0.006, 0.006, 0.0015, M.mat(T, 0x2563eb), 0, 0.0037, 0, 24));
    P.rotulo(grampo, 'grampo com ímã (prende o disco no prato)', 'rgba(226,232,240,.95)'); P.rotulo(policarb, 'disco (policarbonato + camada refletora)');
    /* ── guias do carrinho ── */
    const guiaA = M.cil(T, 0.0015, 0.0015, 0.07, metal(0xe5e7eb, { roughness: 0.15 }), 0.045, -0.0105, 0.0165, 16); guiaA.rotation.z = Math.PI / 2; g.add(guiaA);
    const guiaB = M.caixa(T, 0.07, 0.002, 0.0025, metal(0x9ca3af), 0.045, -0.0105, -0.0165); g.add(guiaB); P.rotulo(guiaA, 'guia principal (eixo polido)', 'rgba(226,232,240,.95)');
    /* ── unidade óptica (carrinho) ── */
    const carro = new T.Group(); g.add(carro);
    const corpo = M.caixa(T, 0.026, 0.007, 0.036, new T.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.5, transparent: true, opacity: 0.4, depthWrite: false }), 0, -0.0105, 0); corpo.renderOrder = 4; carro.add(corpo);
    carro.add(M.caixa(T, 0.004, 0.003, 0.006, metal(0x9ca3af), 0, -0.0105, 0.0165)); carro.add(M.caixa(T, 0.004, 0.003, 0.004, metal(0x9ca3af), 0, -0.0105, -0.0165));   /* buchas nas guias */
    /* óptica interna (y = -0,0095): diodo → grade → divisor → colimadora → espelho 45° → para cima */
    const yo = -0.0095;
    const diodo = M.cil(T, 0.0028, 0.0028, 0.004, metal(0xd1d5db), -0.009, yo, 0.012, 16); diodo.rotation.x = Math.PI / 2; carro.add(diodo);
    const janelaD = M.cil(T, 0.0012, 0.0012, 0.0004, new T.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xef4444, emissiveIntensity: 0.8 }), -0.009, yo, 0.0098, 12); janelaD.rotation.x = Math.PI / 2; carro.add(janelaD);
    const grade = M.caixa(T, 0.003, 0.003, 0.0005, new T.MeshPhysicalMaterial({ color: 0xc7d2fe, transmission: 0.6, transparent: true, opacity: 0.6, iridescence: 1 }), -0.009, yo, 0.0075); carro.add(grade);
    const pbs = M.caixa(T, 0.0034, 0.0034, 0.0034, new T.MeshPhysicalMaterial({ color: 0xbae6fd, transmission: 0.7, transparent: true, opacity: 0.55, roughness: 0.05 }), -0.009, yo, 0.004); carro.add(pbs);
    const colim = M.cil(T, 0.002, 0.002, 0.0008, new T.MeshPhysicalMaterial({ color: 0xe0f2fe, transmission: 0.8, transparent: true, opacity: 0.6 }), -0.009, yo, 0.0015, 16); colim.rotation.x = Math.PI / 2; carro.add(colim);
    const espelho = M.caixa(T, 0.0035, 0.0003, 0.0045, metal(0xf8fafc, { roughness: 0.03, metalness: 1 }), -0.009, yo, -0.0015); espelho.rotation.x = Math.PI / 4; carro.add(espelho);
    /* volta: o divisor desvia para o lado → lente cilíndrica → fotodiodo de 4 quadrantes */
    const cil2 = M.cil(T, 0.0014, 0.0014, 0.0007, new T.MeshPhysicalMaterial({ color: 0xe0f2fe, transmission: 0.8, transparent: true, opacity: 0.6 }), -0.004, yo, 0.004, 12); cil2.rotation.z = Math.PI / 2; carro.add(cil2);
    const fdio = new T.Group(); fdio.position.set(-0.0005, yo, 0.004); carro.add(fdio); fdio.add(M.caixa(T, 0.0006, 0.0034, 0.0034, M.mat(T, 0x1e3a8a), 0, 0, 0));
    const quad = []; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const q = M.caixa(T, 0.0002, 0.0014, 0.0014, new T.MeshBasicMaterial({ color: 0x1d4ed8 }), -0.0004, a * 0.0008, b * 0.0008); fdio.add(q); quad.push(q); });
    P.rotulo(diodo, 'diodo laser', 'rgba(252,165,165,.95)'); P.rotulo(grade, 'grade de difração (3 feixes)', 'rgba(199,210,254,.95)'); P.rotulo(pbs, 'divisor de feixe polarizado', 'rgba(186,230,253,.95)'); P.rotulo(espelho, 'espelho 45°', 'rgba(229,231,235,.95)'); P.rotulo(fdio, 'fotodiodo 4 quadrantes (A B C D)', 'rgba(147,197,253,.95)');
    /* ── atuador da lente: bobina de foco, bobinas de trilha, fios de suspensão e ímãs N/S ── */
    const atuador = new T.Group(); atuador.position.set(-0.009, -0.0055, -0.0015); carro.add(atuador);
    const ima = (x, nCima) => { const gI = new T.Group(); gI.position.set(x, 0, 0); atuador.add(gI); const n = M.caixa(T, 0.0016, 0.0024, 0.006, M.mat(T, 0xdc2626, { metalness: 0.3 }), 0, nCima ? 0.0012 : -0.0012, 0), s2 = M.caixa(T, 0.0016, 0.0024, 0.006, M.mat(T, 0x2563eb, { metalness: 0.3 }), 0, nCima ? -0.0012 : 0.0012, 0); gI.add(n); gI.add(s2); const tN = M.texto(T, 'N', { altura: 0.0014, cor: '#fff' }), tS = M.texto(T, 'S', { altura: 0.0014, cor: '#fff' }); tN.position.set(0, nCima ? 0.0012 : -0.0012, 0.0032); tS.position.set(0, nCima ? -0.0012 : 0.0012, 0.0032); gI.add(tN); gI.add(tS); gI.add(M.caixa(T, 0.0006, 0.006, 0.0066, metal(0x4b5563), x > 0 ? 0.0011 : -0.0011, 0, 0)); return gI; };
    const imaE = ima(-0.0042, true), imaD = ima(0.0042, false); P.rotulo(imaE, 'ímãs do atuador (N/S) + culatra', 'rgba(252,165,165,.95)');
    const bobina = new T.Group(); atuador.add(bobina);   /* parte móvel: sobe/desce (foco) e anda de lado (trilha) */
    bobina.add(M.caixa(T, 0.0052, 0.0034, 0.0052, M.mat(T, 0x0f172a, { roughness: 0.6 }), 0, 0, 0));
    const focoBob = new T.Mesh(new T.TorusGeometry(0.0031, 0.00045, 8, 32), M.mat(T, 0xd97706, { metalness: 0.7, roughness: 0.35 })); focoBob.rotation.x = Math.PI / 2; bobina.add(focoBob);
    [-1, 1].forEach((k) => bobina.add(M.caixa(T, 0.0007, 0.0024, 0.0024, M.mat(T, 0xb45309, { metalness: 0.7 }), k * 0.0029, 0, 0)));
    const lente = M.cil(T, 0.0019, 0.0019, 0.0011, new T.MeshPhysicalMaterial({ color: 0xbfe3ff, transmission: 0.85, roughness: 0.03, transparent: true, opacity: 0.8 }), 0, 0.0021, 0, 24); bobina.add(lente);
    const fios = []; [-1, 1].forEach((k) => [-1, 1].forEach((j) => { const f = M.caixa(T, 0.00018, 0.00018, 0.009, metal(0xfbbf24), k * 0.0024, j * 0.0011, -0.0068); atuador.add(f); fios.push(f); }));
    atuador.add(M.caixa(T, 0.006, 0.004, 0.0015, M.mat(T, 0x14532d), 0, 0, -0.0115));   /* base dos fios (placa do atuador) */
    P.rotulo(lente, 'lente objetiva (sobe/desce = foco)', 'rgba(191,219,254,.95)'); P.rotulo(focoBob, 'bobina de foco', 'rgba(253,186,116,.95)'); P.rotulo(fios[0], '4 fios de suspensão (levam a corrente)', 'rgba(253,224,71,.95)');
    /* luz: ida (diodo → disco) e volta (disco → fotodiodo); o cone sai da lente e converge no disco */
    const linhaIda = M.linha(T, [[-0.009, yo, 0.0098], [-0.009, yo, -0.0015], [-0.009, -0.0035, -0.0015]], 0xff3b3b, { transparent: true, opacity: 0.95 }); carro.add(linhaIda);
    const linhaVolta = M.linha(T, [[-0.0088, -0.0035, -0.0013], [-0.0088, yo, -0.0013], [-0.0088, yo, 0.004], [-0.0005, yo, 0.004]], 0xfb923c, { transparent: true, opacity: 0.7 }); carro.add(linhaVolta);
    const feixe = new T.Mesh(new T.ConeGeometry(0.0018, 1, 24, 1, true), new T.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false })); carro.add(feixe);
    const pontoD = new T.Mesh(new T.CircleGeometry(0.0006, 16), new T.MeshBasicMaterial({ color: 0xffb4b4, transparent: true, opacity: 0.95, side: T.DoubleSide })); pontoD.rotation.x = Math.PI / 2; g.add(pontoD); P.rotulo(pontoD, 'ponto do laser na camada', 'rgba(254,202,202,.95)');
    /* ── cremalheira (no carrinho) + engrenagens + motor do carrinho ── */
    /* [328ª] "Na aba 'CD / DVD / Blu-ray', ajuste a posição das engrenagens, pois estão entrando dentro da haste dentada. Detalhe os modelos 3D."
       Refeito como trem de engrenagens de verdade, todas do MESMO módulo da cremalheira (passo 1 mm → m = 1/π mm), para os dentes casarem:
         • cremalheira: perfil trapezoidal extrudado (adendo m, dedendo 1,25 m), com as abas de fixação no carrinho;
         • engrenagem de saída (18 dentes) com o círculo primitivo TANGENTE à linha primitiva da cremalheira (distância = raio primitivo);
         • engrenagem dupla: o pinhão de 10 no nível da de saída e a coroa de 32 num nível ABAIXO da cremalheira (não a alcança);
         • pinhão do motor (8) engrenando na coroa; o motor fica sob o chassi, com o eixo passando por um furo.
       As engrenagens são uma peça só (ExtrudeGeometry com dentes trapezoidais, cubo, furo do eixo e, nas grandes, os furos de alívio); a fase
       de cada uma é calculada a partir da posição do carrinho, para que o dente de uma caia sempre no vão da outra (sem um dente dentro do outro). */
    const PASSO = 0.001, MOD = PASSO / Math.PI, Y_CREM = -0.0105, Y_COROA = Y_CREM - 0.0026;
    const plastico = (c) => M.mat(T, c, { roughness: 0.55, metalness: 0.05 });
    function engr(n, cor, alt, opc) {
      opc = opc || {}; const rp = n * MOD / 2, ra = rp + MOD, rr = rp - 1.25 * MOD, sh = new T.Shape(), pa = Math.PI / n;
      for (let k = 0; k < n; k++) { const a = k / n * TAU; [[a - pa, rr], [a - pa * 0.5, rr + 0.25 * MOD], [a - pa * 0.28, ra], [a + pa * 0.28, ra], [a + pa * 0.5, rr + 0.25 * MOD], [a + pa * 0.999, rr]].forEach(([b, r], j) => { const x = Math.cos(b) * r, y = Math.sin(b) * r; if (k === 0 && j === 0) sh.moveTo(x, y); else sh.lineTo(x, y); }); }
      const furo = new T.Path(); furo.absarc(0, 0, opc.furo || 0.00045, 0, TAU, true); sh.holes.push(furo);
      if (opc.alivio && rr > 0.0035) for (let k = 0; k < opc.alivio; k++) { const a = (k + 0.5) / opc.alivio * TAU, rc = (rr + 0.0012) / 2, h = new T.Path(); h.absarc(Math.cos(a) * rc, Math.sin(a) * rc, (rr - 0.0012) * 0.32, 0, TAU, true); sh.holes.push(h); }
      const geo = new T.ExtrudeGeometry(sh, { depth: alt, bevelEnabled: true, bevelThickness: alt * 0.08, bevelSize: MOD * 0.12, bevelSegments: 1, curveSegments: 10 }); geo.rotateX(Math.PI / 2); geo.translate(0, alt / 2, 0);
      const gg = new T.Group(), corpo = new T.Mesh(geo, plastico(cor)); gg.add(corpo);
      gg.add(M.cil(T, Math.min(rr * 0.55, 0.0011), Math.min(rr * 0.55, 0.0011), alt * 1.35, plastico(cor), 0, 0, 0, 20));   /* cubo */
      gg.add(M.caixa(T, MOD * 0.6, alt * 1.36, Math.min(rr * 0.5, 0.0009), M.mat(T, 0x334155), Math.min(rr * 0.3, 0.0005), 0, 0));   /* marca de fase no cubo (mostra o giro) */
      gg.userData.rp = rp; gg.userData.n = n; return gg;
    }
    /** fase de B engrenando em A: A gira θA (rotation.y), φ = ângulo (no plano x,z) do centro de A para o de B; dente de A em φ ↔ vão de B */
    const casar = (thA, nA, nB, fi) => Math.PI / nB - fi - Math.PI - (nA / nB) * (fi + thA);
    const crem = new T.Group(); crem.position.set(0, Y_CREM, 0.0205); carro.add(crem);
    const N_CREM = 60, X0_CREM = -0.0295, Z_FACE = 0.0006;   /* dentes a partir da face (local z = +0,6 mm) */
    { const sh = new T.Shape(), ra = Z_FACE + 2.25 * MOD, pr = Z_FACE + 1.25 * MOD; sh.moveTo(X0_CREM - 0.0008, -0.0009); sh.lineTo(X0_CREM - 0.0008, Z_FACE);
      for (let k = 0; k < N_CREM; k++) { const x = X0_CREM + k * PASSO; sh.lineTo(x - PASSO * 0.36, Z_FACE); sh.lineTo(x - PASSO * 0.16, ra); sh.lineTo(x + PASSO * 0.16, ra); sh.lineTo(x + PASSO * 0.36, Z_FACE); }
      sh.lineTo(X0_CREM + (N_CREM - 1) * PASSO + 0.0008, Z_FACE); sh.lineTo(X0_CREM + (N_CREM - 1) * PASSO + 0.0008, -0.0009); sh.closePath();
      const geo = new T.ExtrudeGeometry(sh, { depth: 0.0024, bevelEnabled: false }); geo.rotateX(Math.PI / 2); geo.translate(0, 0.0012, 0);
      const barra = new T.Mesh(geo, M.mat(T, 0x1f2937, { roughness: 0.9 })); crem.add(barra); crem.userData.pitchZ = pr;
      /* abas de fixação (parafusadas no carrinho) e a mola anti-folga */
      [-0.008, 0.008].forEach((x) => { crem.add(M.caixa(T, 0.003, 0.0006, 0.0028, M.mat(T, 0x1f2937, { roughness: 0.9 }), x, 0.0015, -0.0021)); crem.add(M.cil(T, 0.0006, 0.0006, 0.0007, metal(0xd1d5db), x, 0.0019, -0.0021, 10)); });
      const mola = new T.Mesh(new T.TorusGeometry(0.0005, 0.00012, 6, 12), metal(0xe5e7eb)); mola.scale.set(1, 1, 3.5); mola.position.set(0.012, 0, -0.0012); crem.add(mola); }
    P.rotulo(crem.children[0], 'cremalheira dentada (plástico emborrachado)', 'rgba(156,163,175,.95)');
    /* centros: linha primitiva da cremalheira (mundo) = carro.z + crem.z + pitchZ */
    const Z_LP = 0.0015 + 0.0205 + crem.userData.pitchZ;
    const eSaida = engr(18, 0xf8fafc, 0.0022), rS = eSaida.userData.rp; const cS = [0.04, Z_LP + rS]; eSaida.position.set(cS[0], Y_CREM, cS[1]); g.add(eSaida);
    const eInterP = engr(10, 0xcbd5e1, 0.0024), rIP = eInterP.userData.rp, FI1 = 0.96;   /* direção (x,z) da saída para a dupla: para trás, longe da cremalheira */
    const cI = [cS[0] + Math.cos(FI1) * (rS + rIP), cS[1] + Math.sin(FI1) * (rS + rIP)]; eInterP.position.set(cI[0], Y_CREM, cI[1]); g.add(eInterP);
    const eInterG = engr(32, 0xe5e7eb, 0.0016, { alivio: 5, furo: 0.0005 }), rIG = eInterG.userData.rp; eInterG.position.set(cI[0], Y_COROA, cI[1]); g.add(eInterG);
    g.add(M.cil(T, 0.00045, 0.00045, Y_CREM - Y_COROA + 0.004, metal(0xe5e7eb), cI[0], (Y_CREM + Y_COROA) / 2, cI[1], 10));   /* eixo comum da dupla */
    g.add(M.cil(T, 0.00045, 0.00045, 0.0042, metal(0xe5e7eb), cS[0], Y_CREM - 0.0008, cS[1], 10));   /* eixo da saída */
    const FI2 = 0.0, cM = [cI[0] + Math.cos(FI2) * (rIG + 8 * MOD / 2), cI[1] + Math.sin(FI2) * (rIG + 8 * MOD / 2)];
    const motorC = new T.Group(); motorC.position.set(cM[0], Y_COROA, cM[1]); g.add(motorC);
    { const lata = M.cil(T, 0.0042, 0.0042, 0.0095, metal(0x9ca3af, { roughness: 0.35 }), 0, -0.0082, 0, 28); motorC.add(lata);
      motorC.add(M.cil(T, 0.0043, 0.0043, 0.0012, M.mat(T, 0x1f2937), 0, -0.0135, 0, 28));   /* tampa traseira (escovas) */
      [-1, 1].forEach((k) => motorC.add(M.caixa(T, 0.0008, 0.0022, 0.0003, metal(0xfbbf24), k * 0.0018, -0.0151, 0)));   /* terminais */
      motorC.add(M.cil(T, 0.0016, 0.0016, 0.0009, metal(0xd1d5db), 0, -0.0031, 0, 16));   /* mancal */
      motorC.add(M.cil(T, 0.0003, 0.0003, 0.0032, metal(0xe5e7eb), 0, -0.0012, 0, 8)); }   /* eixo */
    const pinhao = engr(8, 0xd1d5db, 0.0016, { furo: 0.0003 }); motorC.add(pinhao);
    /* suporte das engrenagens (placa de plástico com os pinos) */
    g.add(M.caixa(T, 0.016, 0.0008, 0.011, plastico(0x475569), (cS[0] + cM[0]) / 2, Y_COROA - 0.0014, (cS[1] + cI[1]) / 2 + 0.001));
    P.rotulo(eSaida, 'engrenagem de saída (18 dentes)', 'rgba(226,232,240,.95)'); P.rotulo(eInterG, 'engrenagem dupla (32 → 10, redução)', 'rgba(226,232,240,.95)'); P.rotulo(motorC, 'motor do carrinho (sled) + pinhão de 8', 'rgba(203,213,225,.95)');
    /* ── placa principal e o flat cable ── */
    const placa = new T.Group(); placa.position.set(0.112, -0.021, -0.008); g.add(placa);
    placa.add(M.caixa(T, 0.046, 0.0014, 0.07, M.mat(T, 0x166534, { roughness: 0.7 }), 0, 0, 0));
    const ci = (w, d, x, z, nome) => { const c = M.caixa(T, w, 0.0016, d, M.mat(T, 0x111827), x, 0.0015, z); placa.add(c); const n = Math.round(w / 0.0012); for (let k = 0; k < n; k++) [-1, 1].forEach((sg) => placa.add(M.caixa(T, 0.0003, 0.0004, 0.0012, metal(0xd1d5db), x - w / 2 + (k + 0.5) * w / n, 0.0009, z + sg * (d / 2 + 0.0005)))); P.rotulo(c, nome, 'rgba(187,247,208,.95)'); return c; };
    ci(0.016, 0.016, -0.004, 0.012, 'DSP / decodificador (EFM, CIRC, servos)'); ci(0.01, 0.008, 0.012, 0.012, 'driver dos motores e bobinas'); ci(0.008, 0.006, 0.006, -0.012, 'amplificador de RF');
    const conector = M.caixa(T, 0.003, 0.003, 0.01, M.mat(T, 0xf8fafc), -0.018, 0.0022, -0.012); placa.add(conector);
    const trilhas = []; [[[-0.018, -0.012], [0.002, -0.012], [0.006, -0.012]], [[0.006, -0.012], [0.006, 0.0], [-0.004, 0.004]], [[-0.004, 0.012], [0.012, 0.012]], [[0.012, 0.012], [0.018, 0.026]]].forEach((tr) => { const l = M.linha(T, tr.map(([x, z]) => [x, 0.0009, z]), 0xfbbf24, { transparent: true, opacity: 0.6 }); placa.add(l); trilhas.push(tr); });
    P.rotulo(placa.children[0], 'placa principal', 'rgba(187,247,208,.9)');
    /* flat cable: faixa flexível (largura 8 mm) com a dobra em U; comprimento fixo — a dobra anda metade do caminho do carrinho */
    const NFF = 48, ffPos = new Float32Array(NFF * 2 * 3), ffUv = new Float32Array(NFF * 2 * 2), ffIdx = [];
    for (let k = 0; k < NFF - 1; k++) { const a = k * 2, b = (k + 1) * 2; ffIdx.push(a, b, a + 1, b, b + 1, a + 1); }
    for (let k = 0; k < NFF; k++) { ffUv.set([k / (NFF - 1), 0, k / (NFF - 1), 1], k * 4); }
    const ffGeo = new T.BufferGeometry(); ffGeo.setAttribute('position', new T.BufferAttribute(ffPos, 3)); ffGeo.setAttribute('uv', new T.BufferAttribute(ffUv, 2)); ffGeo.setIndex(ffIdx);
    const cvF = document.createElement('canvas'); cvF.width = 16; cvF.height = 64; { const q = cvF.getContext('2d'); q.fillStyle = '#d97706'; q.fillRect(0, 0, 16, 64); q.fillStyle = '#fde68a'; for (let y = 2; y < 64; y += 5) q.fillRect(0, y, 16, 2); }
    const texF = new T.CanvasTexture(cvF); if (T.SRGBColorSpace) texF.colorSpace = T.SRGBColorSpace;
    const flat = new T.Mesh(ffGeo, new T.MeshStandardMaterial({ map: texF, roughness: 0.6, side: T.DoubleSide })); flat.frustumCulled = false; g.add(flat); P.rotulo(flat, 'flat cable (cabo flexível)', 'rgba(253,230,138,.95)');
    const RU = 0.0028, LFF = 0.12, xCon = 0.112 - 0.018, yCon = -0.019, zFF = -0.012;
    const caminhoFF = (xs) => { const ys = -0.0125, xa = Math.max(xs + 0.004, (LFF - Math.PI * RU + xs + xCon) / 2), pts = []; const n1 = 16, n2 = 16, n3 = NFF - n1 - n2;
      for (let k = 0; k < n1; k++) pts.push([xs + (xa - xs) * k / (n1 - 1), ys]);
      for (let k = 1; k <= n2; k++) { const a = Math.PI / 2 - Math.PI * k / n2; pts.push([xa + Math.cos(a) * RU, ys - RU + Math.sin(a) * RU]); }
      for (let k = 0; k < n3; k++) { const u = (k + 1) / n3; pts.push([xa + (xCon - xa) * u, ys - 2 * RU + (yCon - (ys - 2 * RU)) * u]); }
      return pts; };
    const pulsos = []; for (let k = 0; k < 10; k++) { const b = new T.Mesh(new T.SphereGeometry(0.0006, 8, 6), new T.MeshBasicMaterial({ color: k % 2 ? 0x22d3ee : 0xfacc15 })); g.add(b); pulsos.push(b); }
    const pulsosP = []; for (let k = 0; k < 8; k++) { const b = new T.Mesh(new T.SphereGeometry(0.0005, 8, 6), new T.MeshBasicMaterial({ color: 0xfacc15 })); placa.add(b); pulsosP.push(b); }
    /* osciloscópio: RF (olho), erro de foco, erro de trilha */
    const cvO = document.createElement('canvas'); cvO.width = 360; cvO.height = 200; const gO = cvO.getContext('2d'), texO = new T.CanvasTexture(cvO); if (T.SRGBColorSpace) texO.colorSpace = T.SRGBColorSpace;
    const osc = new T.Mesh(new T.PlaneGeometry(0.036, 0.02), new T.MeshBasicMaterial({ map: texO, side: T.DoubleSide })); osc.position.set(0.112, 0.012, -0.05); osc.rotation.y = -0.3; g.add(osc); P.rotulo(osc, 'sinais: RF, erro de foco, erro de trilha', 'rgba(134,239,172,.95)');
    const hFE = new Float32Array(180); let iFE = 0;
    /* lupa: um pedaço da trilha muito ampliado, com os pits em relevo, correndo sob o ponto */
    const lupa = new T.Group(); lupa.position.set(-0.075, 0.03, 0); g.add(lupa);
    const base = M.caixa(T, 0.06, 0.002, 0.03, new T.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.25 }), 0, 0, 0); lupa.add(base);
    const pits = new T.Group(); lupa.add(pits); const pitGeo = new T.BoxGeometry(1, 0.0012, 1);
    const pool = []; for (let i = 0; i < 260; i++) { const mm = new T.Mesh(pitGeo, new T.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.4 })); mm.visible = false; pits.add(mm); pool.push(mm); }
    const ponto = new T.Mesh(new T.CylinderGeometry(0.0016, 0.0016, 0.0005, 24), new T.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.85 })); ponto.position.y = 0.0016; lupa.add(ponto);
    const feixeL = new T.Mesh(new T.ConeGeometry(0.004, 0.02, 24, 1, true), new T.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false })); feixeL.position.y = 0.012; feixeL.rotation.x = Math.PI; lupa.add(feixeL);
    P.rotulo(base, 'lupa: a trilha ampliada (pits e lands)', 'rgba(250,204,21,.95)'); P.rotulo(ponto, 'ponto do laser', 'rgba(254,202,202,.95)');
    /* corte das camadas */
    const corte = new T.Group(); corte.position.set(0.085, 0.01, 0); g.add(corte);
    const camadasCorte = (mi) => { corte.clear(); P.rotulos = P.rotulos.filter((r) => { if (r.corte) { r.d.remove(); return false; } return true; }); const esp = mi.fam === 'CD' ? [[0.012, 0xdfe6ee, 'policarbonato 1,2 mm'], [0.0008, 0xd1d5db, 'alumínio (reflete)'], [0.0015, 0x93c5fd, 'laca'], [0.0012, 0xfca5a5, 'rótulo']] : mi.fam === 'DVD' ? [[0.006, 0xdfe6ee, 'policarbonato 0,6 mm'], [0.0008, 0xd1d5db, mi.camadas ? 'camada 0 (semirrefletora)' : 'alumínio'], [0.0006, 0xfde68a, 'cola'], [0.006, 0xdfe6ee, 'policarbonato 0,6 mm']] : [[0.001, 0xe0f2fe, 'cobertura 0,1 mm'], [0.0008, 0xd1d5db, 'camada de dados'], [0.011, 0xdfe6ee, 'base 1,1 mm']];
      let y = 0; esp.forEach(([h, c, n]) => { const b = M.caixa(T, 0.03, h, 0.012, M.mat(T, c, { metalness: 0.4, roughness: 0.4 }), 0, y + h / 2, 0); corte.add(b); const r = P.rotulo(b, n, 'rgba(226,232,240,.95)'); r.corte = true; y += h + 0.0004; }); };
    const trilhaAcesa = new T.Mesh(new T.RingGeometry(0.998, 1.002, 160), new T.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false })); trilhaAcesa.rotation.x = -Math.PI / 2; trilhaAcesa.position.y = 0.0006; bal.add(trilhaAcesa);
    let rAtual = 0.03;
    const VISTAS3D = {
      geral: ['⤢ geral', () => [[0.035, -0.006, 0], 0.3, 0.7, 0.5]], disco: ['💿 disco (de cima)', () => [[0, 0, 0], 0.2, 0.0, 1.45]],
      motor: ['⚙️ motor do prato', () => [[0, -0.013, 0], 0.07, 0.4, 0.15]], cabecote: ['🔦 cabeçote (por baixo)', () => [[rAtual - 0.009, -0.009, 0], 0.06, 0.9, -0.4]],
      atuador: ['🧲 atuador e ímãs', () => [[rAtual - 0.009, -0.0055, -0.0015], 0.022, 0.5, 0.25]], lente: ['🔍 lente e feixe', () => [[rAtual - 0.009, -0.002, -0.0015], 0.014, 1.3, 0.1]],
      engrenagens: ['🦷 engrenagens e cremalheira', () => [[cS[0] + 0.004, Y_CREM - 0.001, cS[1] + 0.002], 0.035, 0.3, 0.75]], flat: ['🎗️ flat cable', () => [[0.085, -0.015, -0.012], 0.07, -0.6, 0.25]],
      placa: ['🟩 placa e sinais', () => [[0.112, -0.014, -0.02], 0.09, -0.4, 0.6]], lupa: ['🔬 lupa (pits)', () => [[-0.075, 0.03, 0], 0.07, 0.35, 0.75]], camadas: ['📚 camadas', () => [[0.085, 0.016, 0], 0.06, 0.15, 0.12]],
    };
    const irVista = (k) => { const v = VISTAS3D[k]; if (!v) return; const [alvo, d, yaw, pitch] = v[1](); P.focar(alvo, d); P.orb.yaw = yaw; P.orb.pitch = pitch; };
    /* clicar no disco (sem arrastar) põe o laser naquele raio; Shift+arrastar arrasta o cabeçote */
    let pd = null; const ray = new T.Raycaster(), plano = new T.Plane(new T.Vector3(0, 1, 0), 0), ptmp = new T.Vector3();
    const raioDoClique = (e) => { const r = P.cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), P.cam); return ray.ray.intersectPlane(plano, ptmp) ? Math.hypot(ptmp.x, ptmp.z) * 1000 : null; };
    P.cv.addEventListener('pointerdown', (e) => { pd = { x: e.clientX, y: e.clientY, arrastar: e.shiftKey }; if (e.shiftKey) { e.stopImmediatePropagation(); } }, true);
    P.cv.addEventListener('pointermove', (e) => { if (pd && pd.arrastar) { const r = raioDoClique(e); if (r != null && st._porRaio) st._porRaio(r); e.stopImmediatePropagation(); } }, true);
    P.cv.addEventListener('pointerup', (e) => { const c = pd; pd = null; if (!c || Math.hypot(e.clientX - c.x, e.clientY - c.y) > 4) return; const r = raioDoClique(e); const m = MIDIAS[st.midia] || MIDIAS.cd74; if (r != null && r >= m.r0 - 1 && r <= m.r1 + 1 && st._porRaio) st._porRaio(r); }, true);
    let ultMidia = null, lenteY = 0, ultT = performance.now(), xAnt = null, angSaida = 0, tPulso = 0;
    return {
      P, vistas: Object.entries(VISTAS3D).map(([k, v]) => [k, v[0]]), irVista, batida: () => batida(st),
      atualizar(est, info) {
        const agora = performance.now(), dtR = Math.min(0.1, (agora - ultT) / 1000); ultT = agora;
        rAtual = info.r * 1e-3; trilhaAcesa.scale.set(rAtual, rAtual, 1);
        const mi = m(); if (mi !== ultMidia) { ultMidia = mi; camadasCorte(mi); const c = mi.lambda > 700 ? 0xff3b3b : mi.lambda > 600 ? 0xff2a1a : 0x7c5cff; feixe.material.color.setHex(c); ponto.material.color.setHex(c); feixeL.material.color.setHex(c); linhaIda.material.color.setHex(c); janelaD.material.emissive.setHex(c); }
        const r = rAtual, ang = -(info.s * 1e-6) / Math.max(1e-3, r);
        disco.rotation.y = ang; rotor.rotation.y = ang;
        /* carrinho: a lente fica sob o raio lido */
        const xC = r + 0.009; carro.position.set(xC, 0, 0.0015);
        /* engrenagens: a cremalheira anda com o carrinho → a de saída gira x/r, a dupla na razão dos raios, o pinhão do motor mais depressa */
        /* [328ª] fase travada na posição da cremalheira: o vão mais perto do centro da de saída fica a δ dela; o dente que aponta para a
           cremalheira (−z) cai nesse vão (θ = π/2 − δ/rp); as outras seguem pela razão dos dentes, cada uma com o dente no vão da vizinha */
        { const xg = xC + X0_CREM + PASSO / 2 - cS[0]; let d = xg - Math.round(xg / PASSO) * PASSO; const thS = Math.PI / 2 - d / rS;
          eSaida.rotation.y = thS; const thI = casar(thS, 18, 10, FI1); eInterP.rotation.y = thI; eInterG.rotation.y = thI; pinhao.rotation.y = casar(thI, 32, 8, FI2); void angSaida; void xAnt; }
        /* balanço do disco e o servo de foco */
        const B = balanco(est, r); bal.rotation.set(B.tx * 0.6, 0, B.tz);
        const alvoL = B.h; lenteY += (alvoL - lenteY) * Math.min(1, dtR * 22); bobina.position.y = lenteY; const FE = alvoL - lenteY;
        fios.forEach((f) => { f.rotation.x = -lenteY / 0.009; });
        /* feixe da lente até o ponto na camada (que sobe/desce com o balanço) */
        const yLente = -0.0055 + 0.0021 + lenteY + 0.0006, yDisco = B.h, hF = Math.max(0.0005, yDisco - yLente); feixe.scale.set(1, hF, 1); feixe.position.set(-0.009, yLente + hF / 2, -0.0015); feixe.rotation.x = Math.PI;
        pontoD.position.set(r, yDisco + 0.0005, 0); pontoD.material.opacity = Math.abs(FE) > 0.0004 ? 0.35 : 0.95;
        janelaD.material.emissiveIntensity = est.gravar ? 1.8 + Math.random() * 0.6 : 0.8; feixe.material.opacity = est.gravar ? 0.6 : 0.35;
        /* fotodiodo: os 4 quadrantes acendem pela luz que volta (pit = menos luz); o erro de foco desequilibra A+C × B+D */
        const tcA = trecho(mi, info.s), luz = tcA.pit ? 0.35 : 1, fe = Math.max(-1, Math.min(1, FE / 0.0005));
        quad.forEach((q, k) => { const v = Math.max(0.08, luz * (1 + ((k === 0 || k === 3) ? fe : -fe) * 0.6)); q.material.color.setRGB(0.1 + 0.25 * v, 0.2 + 0.5 * v, 0.4 + 0.6 * v); });
        /* flat cable acompanhando o carrinho + pulsos */
        const pts = caminhoFF(xC + 0.013); for (let k = 0; k < NFF; k++) { const q = pts[k]; ffPos.set([q[0], q[1], zFF - 0.004, q[0], q[1], zFF + 0.004], k * 6); }
        ffGeo.attributes.position.needsUpdate = true; ffGeo.computeVertexNormals(); ffGeo.computeBoundingSphere();
        tPulso += dtR; pulsos.forEach((b, k) => { const u = ((tPulso * 0.6 + k / pulsos.length) % 1), q = pts[Math.min(NFF - 1, Math.floor(u * (NFF - 1)))]; b.position.set(q[0], q[1] + 0.0003, zFF - 0.003 + (k % 4) * 0.002); });
        pulsosP.forEach((b, k) => { const tr = trilhas[k % trilhas.length], u = ((tPulso * 0.8 + k * 0.37) % 1) * (tr.length - 1), i0 = Math.floor(u), f = u - i0, a = tr[i0], c = tr[Math.min(tr.length - 1, i0 + 1)]; b.position.set(a[0] + (c[0] - a[0]) * f, 0.0012, a[1] + (c[1] - a[1]) * f); });
        /* osciloscópio */
        hFE[iFE++ % hFE.length] = FE;
        gO.fillStyle = '#04130a'; gO.fillRect(0, 0, 360, 200); gO.strokeStyle = 'rgba(34,197,94,.22)'; for (let x = 0; x <= 360; x += 30) { gO.beginPath(); gO.moveTo(x, 0); gO.lineTo(x, 200); gO.stroke(); }
        gO.font = '13px system-ui'; gO.fillStyle = '#bbf7d0'; gO.fillText('RF (luz no fotodiodo)', 6, 15); gO.fillText('erro de foco (FE) — o servo zera', 6, 85); gO.fillText('erro de trilha (TE)', 6, 150);
        const T0 = mi.pitMin / mi.T[0]; gO.strokeStyle = '#38bdf8'; gO.beginPath(); for (let x = 0; x <= 360; x++) { const tc = trecho(mi, info.s - 18 * T0 + x / 360 * 36 * T0), y = 60 - (tc.pit ? 0.25 : 1) * 36; x ? gO.lineTo(x, y) : gO.moveTo(x, y); } gO.stroke();
        gO.strokeStyle = '#f97316'; gO.beginPath(); for (let k = 0; k < hFE.length; k++) { const v = hFE[(iFE + k) % hFE.length], y = 115 - Math.max(-1, Math.min(1, v / 0.0006)) * 22; k ? gO.lineTo(k * 2, y) : gO.moveTo(0, y); } gO.stroke();
        gO.strokeStyle = '#a78bfa'; gO.beginPath(); for (let x = 0; x <= 360; x++) { const y = 180 - Math.sin(x / 22 + agora / 300) * 3 * (1 + 6 * B.e); x ? gO.lineTo(x, y) : gO.moveTo(x, y); } gO.stroke(); texO.needsUpdate = true;
        /* lupa: 1 mm da cena = (passo × 6) µm da trilha */
        const escala = 0.006 / (mi.passo * 6); let n = 0;
        for (let j = -2; j <= 2; j++) {
          const sTr = info.s - j * TAU * info.r * 1e3; let p = sTr - 0.03 / escala, guarda = 0;
          while (p < sTr + 0.03 / escala && guarda++ < 200 && n < pool.length) {
            const tc = trecho(mi, p); const gravada = est.tipo === 'rom' || !est.gravar || j > 0 || (j === 0 && tc.fim < info.s);
            if (tc.pit && gravada) { const x0 = (tc.ini - sTr) * escala, x1 = (tc.fim - sTr) * escala, cx = Math.max(-0.03, Math.min(0.03, (x0 + x1) / 2)), w = Math.max(0, Math.min(0.03, x1) - Math.max(-0.03, x0)); if (w > 0) { const b = pool[n++]; b.visible = true; b.position.set(cx, 0.0012, j * mi.passo * escala); b.scale.set(w, 1, mi.larg * escala); b.material.color.setHex(est.tipo === 'rom' ? 0x475569 : est.tipo === 'r' ? 0x4c1d95 : 0x111827); } }
            p = tc.fim + 1e-6;
          }
        }
        for (let i = n; i < pool.length; i++) pool[i].visible = false;
      },
      destruir() { P.destruir(); },
    };
  }

  /* ═══════════════════════════════ 3D: FITA CASSETE (cabeçote funcional) ═══════════════════════════════ */
  function fita3D(palco, st) {
    /* [325ª] "No 3D, a fita deve fazer o contorno sobre a superfícies dos cilindros de verdade e encher e esvaziar os rolos indo pela lateral
       do rolo [...] Torne mais detalhados os campos magnéticos do 3D (ímãs norte e sul). E os dados que estão sendo lidos/gravados de forma
       analógica. A fita deve ter espessura e o enrolar deve ser verdadeiro (otimize esta parte)." — a fita é UMA malha (faixa com espessura,
       com a face de óxido e a da base) que segue caminhoFita(): sai tangente da lateral de cada rolo, contorna os roletes-guia e passa pela
       frente; os vértices são reescritos no lugar a cada quadro (sem recriar geometria). Os rolos têm o enrolamento em espiral, os ímãs gravados
       são barrinhas N (vermelho) / S (azul) ao longo da fita com tamanho pela força do som (analógico), e há o perfil da magnetização e o
       osciloscópio do cabeçote. */
    const MM = window.Mini3D; const P = MM && MM.criar(palco, { fundo: 0x060b16, alvo: [0, 0, 0.01], dist: 0.2, yaw: 0.35, pitch: 0.75, distMin: 0.004 }); if (!P) return null;
    const T = P.T, M = MM.M, g = new T.Group(); P.cena.add(g);
    const mm = 0.001, X = (u) => (u - 50.2) * mm, Z = (v) => (v - 31.9) * mm, H = 3.81 * mm, ESP = 0.16 * mm, yT = 0;   /* espessura exagerada (a real: ~12 µm) */
    const casco = M.caixa(T, 100.4 * mm, 12 * mm, 63.8 * mm, new T.MeshPhysicalMaterial({ color: 0x334155, transparent: true, opacity: 0.16, roughness: 0.3, depthWrite: false }), 0, 0, 0); casco.renderOrder = 5; g.add(casco);
    /* [328ª] "Detalhe os modelos 3D" — o casco por dentro: 5 parafusos com as colunas, as abas de proteção contra gravação (atrás), os pinos de
       registro, a blindagem de µ-metal atrás da almofada com a lâmina-mola, os furos do cabrestante e a janela transparente */
    { const metalF = (c) => M.mat(T, c, { metalness: 0.85, roughness: 0.3 });
      [[4.5, 4.5], [95.9, 4.5], [4.5, 59.3], [95.9, 59.3], [50.2, 8.5]].forEach(([u, v]) => { g.add(M.cil(T, 1.6 * mm, 1.6 * mm, 12 * mm, M.mat(T, 0x334155, { transparent: true, opacity: 0.5 }), X(u), 0, Z(v), 14)); const cab0 = M.cil(T, 1.25 * mm, 1.25 * mm, 0.5 * mm, metalF(0xd1d5db), X(u), 6.2 * mm, Z(v), 14); g.add(cab0); cab0.add(M.caixa(T, 1.9 * mm, 0.2 * mm, 0.35 * mm, M.mat(T, 0x374151), 0, 0.2 * mm, 0)); cab0.add(M.caixa(T, 0.35 * mm, 0.2 * mm, 1.9 * mm, M.mat(T, 0x374151), 0, 0.2 * mm, 0)); });
      [[10, 1.6], [90.4, 1.6]].forEach(([u, v]) => g.add(M.caixa(T, 6 * mm, 3 * mm, 3 * mm, M.mat(T, 0x1f2937), X(u), 1 * mm, Z(v))));   /* abas contra gravação */
      [[34.5, 57.5], [65.9, 57.5]].forEach(([u, v]) => g.add(M.cil(T, 1.5 * mm, 1.5 * mm, 12.2 * mm, M.mat(T, 0x0b1220), X(u), 0, Z(v), 16)));   /* furos dos pinos de registro */
      const blind = M.caixa(T, 7 * mm, 5 * mm, 0.3 * mm, metalF(0xcbd5e1), X(50.2), 0, Z(V_FRENTE) - 2.6 * mm); g.add(blind); P.rotulo(blind, 'blindagem (µ-metal) atrás da almofada', 'rgba(203,213,225,.95)');
      const lam = M.caixa(T, 5.5 * mm, 0.25 * mm, 1.6 * mm, metalF(0xe5e7eb), X(50.2), 1.9 * mm, Z(V_FRENTE) - 1.6 * mm); lam.rotation.x = 0.35; g.add(lam);   /* lâmina-mola que empurra o feltro */
      const jan = M.caixa(T, 40 * mm, 0.4 * mm, 20 * mm, new T.MeshPhysicalMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false }), X(50.2), 6.1 * mm, Z(28)); g.add(jan); }
    /* textura do enrolamento (espiral) para o topo dos rolos */
    /* [328ª] uma textura por rolo: a espiral do de alimentação no sentido oposto à do de recolhimento (ver fita2D) */
    const texEsp = (sp) => { const cvE = document.createElement('canvas'); cvE.width = cvE.height = 256; { const q = cvE.getContext('2d'); q.fillStyle = '#4a2f1c'; q.fillRect(0, 0, 256, 256); q.strokeStyle = 'rgba(20,10,4,.55)'; q.lineWidth = 1; q.beginPath(); for (let i = 0; i <= 1400; i++) { const u = i / 1400, r = 128 * u, a = sp * u * 28 * TAU; const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; i ? q.lineTo(x, y) : q.moveTo(x, y); } q.stroke(); q.strokeStyle = 'rgba(253,230,138,.6)'; q.lineWidth = 3; q.beginPath(); q.moveTo(128, 128); q.lineTo(256, 128); q.stroke(); }
      const t = new T.CanvasTexture(cvE); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t; };
    const rolos3 = [C_E, C_D].map((c, iR) => { const texE = texEsp(iR ? 1 : -1); const grp = new T.Group(); grp.position.set(X(c[0]), 0, Z(c[1])); g.add(grp);
      const pack = M.cil(T, 1, 1, H, M.mat(T, 0x3f2a1d, { roughness: 0.55 }), 0, 0, 0, 64); grp.add(pack);
      const topo = new T.Mesh(new T.CircleGeometry(1, 64), new T.MeshStandardMaterial({ map: texE, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1 })); topo.rotation.x = -Math.PI / 2; topo.position.y = H / 2 + 0.01 * mm; grp.add(topo);
      const cubo = M.cil(T, R_CUBO * mm, R_CUBO * mm, 4.4 * mm, M.mat(T, 0xf3f4f6), 0, 0, 0, 32); grp.add(cubo);
      for (let i = 0; i < 6; i++) grp.add(M.caixa(T, 1.4 * mm, 4.6 * mm, 1.4 * mm, M.mat(T, 0x9ca3af), Math.cos(i / 6 * TAU) * 3.6 * mm, 0, Math.sin(i / 6 * TAU) * 3.6 * mm));
      return { grp, pack, topo }; });
    P.rotulo(rolos3[0].grp, 'rolo de alimentação (espiral de fita)'); P.rotulo(rolos3[1].grp, 'rolo de recolhimento');
    const guias = [G_E, G_D].map((c) => { const r = M.cil(T, GUIA_R * mm, GUIA_R * mm, 5 * mm, M.mat(T, 0xf3f4f6, { roughness: 0.3 }), X(c[0]), 0, Z(c[1]), 24); g.add(r); return r; });
    P.rotulo(guias[0], 'rolete-guia');
    /* a fita: faixa com espessura (4 vértices por ponto do caminho), cores por vértice: óxido (marrom escuro, por fora) e base (clara, por dentro) */
    const N = caminhoFita(20, 20).pts.length, pos = new Float32Array(N * 4 * 3), cor = new Float32Array(N * 4 * 3), idx = [];
    const cOx = new T.Color(0x4a2511), cBa = new T.Color(0xb98a5a);
    for (let i = 0; i < N; i++) [cOx, cOx, cBa, cBa].forEach((c, k) => { cor.set([c.r, c.g, c.b], (i * 4 + k) * 3); });
    for (let i = 0; i < N - 1; i++) { const a = i * 4, b = (i + 1) * 4; [[0, 1], [3, 2], [2, 0], [1, 3]].forEach(([p0, p1]) => { idx.push(a + p0, b + p0, a + p1, b + p0, b + p1, a + p1); }); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(cor, 3)); geo.setIndex(idx);
    const fita = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide })); fita.frustumCulled = false; g.add(fita);
    const normais = (pts) => pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; let nx = dy / L, ny = -dx / L; if ((q[0] - INTERIOR[0]) * nx + (q[1] - INTERIOR[1]) * ny < 0) { nx = -nx; ny = -ny; } return [nx, ny]; });
    /* ímãs gravados: barrinhas N/S (InstancedMesh) na face de óxido; o tamanho e o sentido seguem o som gravado (analógico) */
    const NB = 220, barraG = new T.BoxGeometry(1, 0.6 * H, 0.05 * mm), mN = new T.InstancedMesh(barraG, new T.MeshBasicMaterial({ color: 0xef4444 }), NB), mS = new T.InstancedMesh(barraG, new T.MeshBasicMaterial({ color: 0x3b82f6 }), NB);
    mN.frustumCulled = mS.frustumCulled = false; g.add(mN); g.add(mS); P.rotulo(mN, 'ímãs gravados: N (vermelho) → S (azul)', 'rgba(252,165,165,.95)');
    const O = new T.Object3D();
    /* perfil da magnetização (o "dado analógico") desenhado acima da fita na frente */
    const NP = 160, perfG = new T.BufferGeometry(); perfG.setAttribute('position', new T.BufferAttribute(new Float32Array(NP * 3), 3)); const perfil = new T.Line(perfG, new T.LineBasicMaterial({ color: 0x22c55e })); perfil.frustumCulled = false; g.add(perfil);
    const perfTit = M.texto(T, 'magnetização gravada ao longo da fita (sinal analógico; λ exagerado — 1 kHz = 47,6 µm)', { altura: 1.6 * mm, cor: '#86efac' }); perfTit.position.set(X(50.2), H / 2 + 5.2 * mm, Z(V_FRENTE)); g.add(perfTit);
    /* cabeçotes, cabrestante, rolete, feltro — encostados na fita pela frente (janelas do cassete) */
    const vF = V_FRENTE, zOx = Z(vF) + ESP / 2;
    const cab = new T.Group(); cab.position.set(X(50.2), 0, zOx + 3 * mm); g.add(cab);
    cab.add(M.caixa(T, 9 * mm, 9 * mm, 6 * mm, new T.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.25, transparent: true, opacity: 0.3, depthWrite: false }), 0, 0, 0));
    [-1, 1].forEach((k) => { const meia = new T.Mesh(new T.TorusGeometry(2.2 * mm, 0.7 * mm, 10, 24, Math.PI - 0.08), M.mat(T, 0x9ca3af, { metalness: 0.7 })); meia.rotation.set(Math.PI / 2, 0, k > 0 ? -Math.PI / 2 + 0.04 : Math.PI / 2 + 0.04); meia.position.set(0, 0, -0.8 * mm); cab.add(meia); const bob = M.cil(T, 1.2 * mm, 1.2 * mm, 2.2 * mm, M.mat(T, 0xb45309, { metalness: 0.5 }), k * 2.2 * mm, 0, -0.8 * mm, 16); bob.rotation.x = Math.PI / 2; bob.rotation.z = Math.PI / 2; cab.add(bob); });
    /* linhas de campo saindo do entreferro e entrando na fita (cor pelo sentido, abertura pela força) */
    const campo = new T.Group(); campo.position.set(0, 0, -3 * mm); cab.add(campo);
    const arcos = []; for (let j = 1; j <= 6; j++) { const arc = new T.Mesh(new T.TorusGeometry(j * 0.42 * mm, 0.045 * mm, 6, 32, Math.PI), new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.8 })); arc.rotation.set(-Math.PI / 2, 0, Math.PI); campo.add(arc); arcos.push(arc); }
    const gap = M.caixa(T, 0.08 * mm, H * 0.9, 0.4 * mm, M.basico(T, 0x111827), 0, 0, -2.9 * mm); cab.add(gap);
    P.rotulo(cab, 'cabeçote R/P: núcleo em anel + bobinas', 'rgba(203,213,225,.95)'); P.rotulo(campo, 'entreferro: linhas do campo entrando na fita', 'rgba(250,204,21,.95)');
    const apaga = M.caixa(T, 4 * mm, 6 * mm, 4 * mm, M.mat(T, 0x94a3b8, { metalness: 0.6 }), X(30), 0, zOx + 2 * mm); g.add(apaga); P.rotulo(apaga, 'cabeçote de apagamento', 'rgba(148,163,184,.95)');
    const cabr = M.cil(T, 1.2 * mm, 1.2 * mm, 10 * mm, M.mat(T, 0xe5e7eb, { metalness: 0.9 }), X(72), 0, Z(vF) - ESP / 2 - 1.2 * mm, 16); g.add(cabr); P.rotulo(cabr, 'cabrestante (por dentro)', 'rgba(229,231,235,.95)');
    const rolete = M.cil(T, 5 * mm, 5 * mm, 6 * mm, M.mat(T, 0x111827, { roughness: 0.95 }), X(72), 0, zOx + 5 * mm, 24); g.add(rolete); P.rotulo(rolete, 'rolete de pressão (por fora)', 'rgba(156,163,175,.95)');
    const marcaR = M.caixa(T, 0.6 * mm, 6.2 * mm, 3 * mm, M.mat(T, 0x6b7280), 0, 0, 2.2 * mm); rolete.add(marcaR);
    const feltro = M.caixa(T, 5 * mm, 3 * mm, 1.2 * mm, M.mat(T, 0xa16207), X(50.2), 0, Z(vF) - ESP / 2 - 0.65 * mm); g.add(feltro); P.rotulo(feltro, 'almofada de feltro + mola', 'rgba(253,224,71,.95)');
    /* osciloscópio do cabeçote (tensão lida / corrente gravada) */
    const cvO = document.createElement('canvas'); cvO.width = 320; cvO.height = 120; const gO = cvO.getContext('2d'), texO = new T.CanvasTexture(cvO); if (T.SRGBColorSpace) texO.colorSpace = T.SRGBColorSpace;
    const osc = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texO, side: T.DoubleSide })); osc.scale.set(20 * mm, 7.5 * mm, 1); osc.rotation.x = -0.9; osc.position.set(X(50.2), 2 * mm, Z(vF) + 16 * mm); g.add(osc); P.rotulo(osc, 'osciloscópio no cabeçote', 'rgba(134,239,172,.95)');
    const hist = new Float32Array(160); let hi = 0, angCabr = 0, angGuia = 0, posAnt = st.pos || 0;
    return {
      P,
      atualizar(est) {
        const f = FITAS[est.fita] || FITAS.c60, { rE, rD } = rolos(f, est.pos || 0), dP = (est.pos || 0) - posAnt; posAnt = est.pos || 0;
        rolos3[0].pack.scale.set(rE * mm, 1, rE * mm); rolos3[1].pack.scale.set(rD * mm, 1, rD * mm); rolos3[0].topo.scale.set(rE * mm, rE * mm, 1); rolos3[1].topo.scale.set(rD * mm, rD * mm, 1);
        rolos3[0].grp.rotation.y = -(est.angE || 0); rolos3[1].grp.rotation.y = -(est.angD || 0);
        /* reescreve a faixa da fita no caminho atual */
        const CF = caminhoFita(rE, rD), nr = normais(CF.pts);
        for (let i = 0; i < N; i++) { const q = CF.pts[Math.min(i, CF.pts.length - 1)], n = nr[Math.min(i, nr.length - 1)], x = X(q[0]), z = Z(q[1]), ox = n[0] * ESP / 2, oz = n[1] * ESP / 2; const b = i * 12; pos[b] = x + ox; pos[b + 1] = yT + H / 2; pos[b + 2] = z + oz; pos[b + 3] = x + ox; pos[b + 4] = yT - H / 2; pos[b + 5] = z + oz; pos[b + 6] = x - ox; pos[b + 7] = yT + H / 2; pos[b + 8] = z - oz; pos[b + 9] = x - ox; pos[b + 10] = yT - H / 2; pos[b + 11] = z - oz; }
        geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
        /* ímãs ao longo do caminho; gravando, só depois do cabeçote R/P o sinal existe (antes dele, o apagamento deixou a fita "limpa") */
        const sBase = (est.pos || 0) * 1000, Ltot = CF.s[CF.s.length - 1], passo = Ltot / NB, gravando = est.modo === 'gravar';
        const sCab = (() => { const a = CF.frente[0]; let best = 0, dm = 1e9; CF.pts.forEach((q, i) => { const d = Math.abs(q[0] - 50.2) + (Math.abs(q[1] - V_FRENTE) > 0.5 ? 50 : 0); if (d < dm) { dm = d; best = CF.s[i] + (50.2 - q[0]); } }); void a; return best; })();
        let seg = 0;
        for (let k = 0; k < NB; k++) {
          const sk = (k + 0.5) * passo; while (seg < CF.s.length - 2 && CF.s[seg + 1] < sk) seg++;
          const a = CF.pts[seg], b = CF.pts[seg + 1], u = (sk - CF.s[seg]) / Math.max(1e-6, CF.s[seg + 1] - CF.s[seg]), x = a[0] + (b[0] - a[0]) * u, v = a[1] + (b[1] - a[1]) * u, n = nr[seg], tx = b[0] - a[0], tv = b[1] - a[1], ang = Math.atan2(tv, tx);
          let m = magnetizacao(sBase - sk); if (gravando && sk > sCab) m = 0;   /* gravando: o trecho ainda não gravado (depois do apagamento) */
          const L = Math.max(0.001, Math.abs(m)) * passo * 0.46 * mm, sg = m >= 0 ? 1 : -1, cx = X(x) + n[0] * (ESP / 2 + 0.03 * mm), cz = Z(v) + n[1] * (ESP / 2 + 0.03 * mm), ux = Math.cos(ang), uz = Math.sin(ang);
          O.rotation.set(0, -ang, 0); O.scale.set(L, Math.abs(m) > 0.02 ? 1 : 0.001, 1);
          O.position.set(cx + ux * sg * L / 2, 0, cz + uz * sg * L / 2); O.updateMatrix(); mN.setMatrixAt(k, O.matrix);
          O.position.set(cx - ux * sg * L / 2, 0, cz - uz * sg * L / 2); O.updateMatrix(); mS.setMatrixAt(k, O.matrix);
        }
        mN.instanceMatrix.needsUpdate = true; mS.instanceMatrix.needsUpdate = true;
        /* perfil analógico na frente (entre os roletes-guia) */
        const a0 = CF.frente[0], a1 = CF.frente[1], pa = perfG.attributes.position.array, sA = (() => { const i = CF.pts.indexOf(a0); return i >= 0 ? CF.s[i] : 0; })();
        for (let i = 0; i < NP; i++) { const u = i / (NP - 1), x = a0[0] + (a1[0] - a0[0]) * u, sk = sA + (a1[0] - a0[0]) * u; let m = magnetizacao(sBase - sk); if (gravando && sk > sCab) m = 0; pa[i * 3] = X(x); pa[i * 3 + 1] = H / 2 + 2.6 * mm + m * 2 * mm; pa[i * 3 + 2] = Z(V_FRENTE); }
        perfG.attributes.position.needsUpdate = true;
        /* campo no entreferro: o sinal que passa por ele agora */
        const mg = magnetizacao(sBase - sCab), forte = Math.abs(mg);
        arcos.forEach((c, j) => { c.material.color.setHex(gravando ? (mg >= 0 ? 0xf97316 : 0x38bdf8) : (mg >= 0 ? 0xef4444 : 0x3b82f6)); c.material.opacity = 0.25 + 0.7 * forte * (1 - j / 8); });
        campo.scale.setScalar(0.6 + 0.6 * forte);
        /* osciloscópio: tocando, a tensão na bobina ∝ variação do fluxo (dM/dt); gravando, a corrente = o som */
        if (est.dt) { const v = gravando ? mg : (magnetizacao(sBase - sCab) - magnetizacao(sBase - sCab - 0.3)) * 2.2; hist[hi % hist.length] = est.modo === 'parado' ? 0 : v; hi++; }
        gO.fillStyle = '#04130a'; gO.fillRect(0, 0, 320, 120); gO.strokeStyle = 'rgba(34,197,94,.25)'; for (let x = 0; x <= 320; x += 40) { gO.beginPath(); gO.moveTo(x, 0); gO.lineTo(x, 120); gO.stroke(); } gO.beginPath(); gO.moveTo(0, 60); gO.lineTo(320, 60); gO.stroke();
        gO.strokeStyle = '#4ade80'; gO.lineWidth = 2; gO.beginPath(); for (let i = 0; i < hist.length; i++) { const v = hist[(hi + i) % hist.length], x = i * 2, y = 60 - v * 40; i ? gO.lineTo(x, y) : gO.moveTo(x, y); } gO.stroke(); gO.lineWidth = 1;
        gO.fillStyle = '#bbf7d0'; gO.font = '15px system-ui'; gO.fillText(gravando ? 'corrente de gravação (o som)' : est.modo === 'parado' ? 'parado' : 'tensão lida na bobina (dΦ/dt)', 8, 18); texO.needsUpdate = true;
        /* o que gira: só com a fita andando (no fim, tudo para) */
        /* [328ª] sentidos conferidos com a fita correndo da esquerda para a direita pela frente: os roletes-guia (a fita por fora deles) e o
           cabrestante (a fita do lado da frente dele) giram no anti-horário visto de cima; o rolete de pressão (a fita do lado de trás dele), no horário */
        angCabr += dP * 1000 / 1.2; angGuia += dP * 1000 / GUIA_R; cabr.rotation.y = angCabr; rolete.rotation.y = -angCabr * 1.2 / 5; guias.forEach((r) => { r.rotation.y = angGuia; });
        apaga.material.emissive = apaga.material.emissive || new T.Color(); apaga.material.emissive.setHex(gravando ? 0x7c2d12 : 0x000000);
      },
      destruir() { P.destruir(); },
    };
  }
  /** [324ª] põe o laser no raio r (mm): a trilha é uma espiral — s = π(r² − r₀²)/p; desconta o que o tempo já andou */
  function porRaio(st, rMm) { const m = MIDIAS[st.midia] || MIDIAS.cd74, r = Math.max(m.r0, Math.min(m.r1, rMm)); st.s0 = Math.PI * ((r * 1e3) ** 2 - (m.r0 * 1e3) ** 2) / m.passo - st.t * m.v * 1e6; return r; }
  window.RadioMidias = { batida, balanco, porRaio, MIDIAS, TIPOS, FITAS, TIPOS_FITA, comprimentoKm, cd2D, fita2D, cd3D, fita3D, trecho, rolos, caminhoFita, magnetizacao };
})();
