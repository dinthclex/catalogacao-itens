/* js/objetos/solar-363h.js — [363ª, lote H] PLACA SOLAR (fotovoltaica) e AQUECEDORES SOLARES "2 em 1", com montagem e MODO ESTUDO
 * (window.Solar363H)
 *
 * Pedido (verbatim): "Sobre um novo objeto, placa solar. Pesquise os tipos, tamanhos e a história (as descobertas, os cientistas, os problemas
 * e as soluções). Faça o modo estudo. Faça a instalação em telhados e no chão com a estrutura e apontada para o sol. Vários tamanhos e potências.
 * Faça também as placas 2 em 1 que aquecem a água: BOILER, HÍBRIDA PVT e HIDROPAINEL."
 *  • 'placa-solar-363': 9 módulos reais (144 meias-células 550 W, 60 células 370 W, 72 células policristalino 330 W, bifacial 550 W,
 *    100 W, 20 W, 10 W, filme fino, flexível). Camadas: moldura de alumínio, vidro temperado, EVA, células com barramentos, fundo (backsheet),
 *    caixa de junção com diodos de desvio e cabos com conectores. "Ver as camadas" afasta as camadas (vista explodida).
 *    Montagem: telhado (trecho de telhado com ganchos e trilhos, placa paralela ao telhado), solo (estrutura com pés de concreto e
 *    inclinação ajustável), RASTREADOR (poste com cabeça que gira e aponta para o SOL da cena a cada quadro) ou sem estrutura;
 *    arranjo de fileiras × colunas. E = medir: potência estimada agora (ângulo do sol × irradiância × temperatura).
 *  • 'aquecedor-solar-363': BOILER termossifão com coletor plano, boiler de TUBOS A VÁCUO, HÍBRIDA PVT (módulo fotovoltaico com trocador
 *    de calor atrás) e HIDROPAINEL (água do ar: ventiladores movidos pela placa, material higroscópico, condensação, mineralização,
 *    reservatório e torneira). A água anda nos canos quando há sol; E mostra temperatura/água do dia.
 *  • 🔬 Modo estudo: História, Célula (junção p-n), Curva I-V e temperatura, Inclinação e latitude, Termossifão, PVT e hidropainel.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, DEG = Math.PI / 180, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d), f1 = (v, n) => String((Math.round(v * Math.pow(10, n || 0)) / Math.pow(10, n || 0))).replace('.', ',');
  const OD = () => window.ObjDet, V3 = () => window.View3D;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2600 }); } catch (e) { /* ignora */ } };
  const grupoDe = (o) => { const v = V3(), eng = v && v._engine; if (!eng || !eng._group) return null; const gs = eng._group.children.filter((r) => r.userData && r.userData.odObjId === o.id); return gs.find((r) => r.visible) || gs[gs.length - 1] || null; };
  const parteDe = (g, nome) => { let a = null; g.traverse((x) => { if (!a && x.userData && x.userData.parte === nome) a = x; }); return a; };

  /* ═════════════ módulos (w = lado menor, l = lado maior, em m; e = espessura) ═════════════ */
  const MOD = {
    mono_144_550: { rot: '550 W — 144 meias-células monocristalinas (2,28 × 1,13 m, 28 kg)', w: 1.134, l: 2.278, e: 0.035, wp: 550, cx: 6, cy: 24, tipo: 'mono', meia: true },
    mono_60_370: { rot: '370 W — 60 células monocristalinas, residencial (1,65 × 0,99 m)', w: 0.992, l: 1.65, e: 0.035, wp: 370, cx: 6, cy: 10, tipo: 'mono' },
    poli_72_330: { rot: '330 W — 72 células policristalinas (1,96 × 0,99 m)', w: 0.992, l: 1.956, e: 0.04, wp: 330, cx: 6, cy: 12, tipo: 'poli' },
    bifacial_550: { rot: '550 W — bifacial vidro-vidro (gera também pela luz refletida atrás)', w: 1.134, l: 2.278, e: 0.03, wp: 550, cx: 6, cy: 24, tipo: 'mono', meia: true, bifacial: true },
    p100: { rot: '100 W — pequena (1,0 × 0,67 m), portão, sítio, bateria 12 V', w: 0.67, l: 1.0, e: 0.03, wp: 100, cx: 4, cy: 9, tipo: 'mono' },
    p20: { rot: '20 W — pequena (0,5 × 0,35 m), cerca elétrica, câmera', w: 0.35, l: 0.5, e: 0.025, wp: 20, cx: 3, cy: 6, tipo: 'poli' },
    p10: { rot: '10 W — mini (0,35 × 0,25 m), lanterna, luminária de jardim', w: 0.25, l: 0.35, e: 0.02, wp: 10, cx: 3, cy: 4, tipo: 'poli' },
    filme_fino: { rot: '120 W — filme fino (telureto de cádmio) 1,2 × 0,6 m, sem moldura', w: 0.6, l: 1.2, e: 0.007, wp: 120, cx: 0, cy: 0, tipo: 'fino' },
    flexivel: { rot: '100 W — flexível (barco, motorhome), 1,1 × 0,54 m, 3 mm', w: 0.54, l: 1.1, e: 0.003, wp: 100, cx: 4, cy: 8, tipo: 'mono', flex: true },
  };
  const MONT = { nenhuma: 'Sem estrutura (apoiada)', telhado: 'Telhado: ganchos + trilhos, paralela às telhas', solo: 'Solo: estrutura com pés de concreto e inclinação', rastreador: 'Rastreador: poste que segue o sol' };

  /* ═════════════ texturas ═════════════ */
  function txCelulas(s) {
    return (g, W, H) => {
      if (s.tipo === 'fino') { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1a1f2b'); gr.addColorStop(1, '#232a38'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(120,140,170,.25)'; for (let x = 0; x < W; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } return; }
      g.fillStyle = s.bifacial ? '#d8dde3' : '#e9edf1'; g.fillRect(0, 0, W, H);   /* fundo branco entre as células */
      const nx = s.cx, ny = s.cy, gx = W / nx, gy = H / ny, m = 2;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = i * gx + m, y = j * gy + m, w = gx - 2 * m, h = gy - 2 * m;
        if (s.tipo === 'poli') { g.fillStyle = '#20407a'; g.fillRect(x, y, w, h); for (let k = 0; k < 18; k++) { g.fillStyle = 'rgba(' + (60 + Math.random() * 60) + ',' + (90 + Math.random() * 60) + ',' + (170 + Math.random() * 60) + ',.35)'; g.beginPath(); g.moveTo(x + Math.random() * w, y + Math.random() * h); g.lineTo(x + Math.random() * w, y + Math.random() * h); g.lineTo(x + Math.random() * w, y + Math.random() * h); g.fill(); } }
        else { g.fillStyle = '#10141c'; g.fillRect(x, y, w, h); const c = Math.min(w, h) * 0.12; g.fillStyle = '#e9edf1'; [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, c, 0, TAU); g.fill(); }); }   /* mono: quinas cortadas (pseudo-quadrada) */
        g.fillStyle = 'rgba(200,205,212,.85)'; for (let k = 1; k <= 5; k++) g.fillRect(x + w * k / 6 - 0.6, y, 1.2, h);   /* barramentos (busbars) */
        g.fillStyle = 'rgba(200,205,212,.18)'; for (let k = 0; k < h; k += 3) g.fillRect(x, y + k, w, 0.5);   /* dedos finos */
      }
      if (s.meia) { g.fillStyle = '#e9edf1'; g.fillRect(0, H / 2 - 2, W, 4); }   /* meias-células: duas metades com a fita no meio */
    };
  }
  const txFundo = (g, W, H) => { g.fillStyle = '#f2f3f4'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9ced4'; g.fillRect(W * 0.35, H * 0.05, W * 0.3, H * 0.12); g.fillStyle = '#334155'; g.font = 'bold ' + Math.round(H * 0.035) + 'px sans-serif'; g.fillText('Pmax  Voc  Isc', W * 0.37, H * 0.12); };
  const txTelha = (g, W, H) => { g.fillStyle = '#9a3412'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < W; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, '#7c2d12'); gr.addColorStop(0.5, '#c2410c'); gr.addColorStop(1, '#7c2d12'); g.fillStyle = gr; g.fillRect(x, y, 30, 30); } };
  const txAbsorvedor = (g, W, H) => { g.fillStyle = '#0b1020'; g.fillRect(0, 0, W, H); g.fillStyle = '#7c4a1e'; for (let x = W / 10; x < W; x += W / 10) g.fillRect(x - 2, 0, 4, H); g.fillRect(0, 4, W, 6); g.fillRect(0, H - 10, W, 6); };

  /* ═════════════ módulo fotovoltaico (deitado no plano xz, frente para +y; l no eixo z) ═════════════ */
  function modulo(Q, c, s, explodir) {
    const { K } = c, e = s.e, w = s.w, l = s.l, dx = explodir ? 0.06 : 0;
    const cel = K.textura('celPV_' + s.tipo + s.cx + 'x' + s.cy + (s.meia ? 'm' : '') + (s.bifacial ? 'b' : ''), txCelulas(s), 256, Math.round(256 * Math.min(4, s.cy / Math.max(1, s.cx))) || 256);
    if (s.flex) { Q.caixa(w, e, l, 0, e / 2, 0, K.plastico(0x111827, 0.35)); Q.plano(w * 0.96, l * 0.96, 0, e + 0.0012, 0, cel, { rx: -Math.PI / 2, parte: 'celulas' }); [-1, 1].forEach((k) => [-1, 1].forEach((m) => Q.toro(0.006, 0.0015, k * w * 0.45, e, m * l * 0.47, K.cromo(), { rx: Math.PI / 2, seg: 10 }))); return; }
    if (s.tipo !== 'fino') {   /* moldura de alumínio anodizado */
      const mf = K.metal(s.bifacial ? 0x9aa0a6 : 0xb8bec4, 0.35), fh = e;
      [-1, 1].forEach((k) => { Q.caixa(0.03, fh, l, k * (w / 2 - 0.015), fh / 2, 0, mf); Q.caixa(w, fh, 0.03, 0, fh / 2, k * (l / 2 - 0.015), mf); });
    }
    const yv = e - 0.002;
    Q.caixa(w - 0.04, 0.0012, l - 0.04, 0, yv - 0.004 - dx * 2, 0, K.pintado(0xf3f4f6), { parte: 'backsheet' });   /* fundo (backsheet) ou 2º vidro */
    if (explodir) Q.caixa(w - 0.04, 0.0006, l - 0.04, 0, yv - 0.0028 - dx * 1.5, 0, K.vidro(0xf8fafc, 0.35));   /* EVA de baixo — [365ª] só na vista explodida: montado ele é transparente e ficava a 0,5 mm das células (z-fighting) */
    Q.plano(w - 0.05, l - 0.05, 0, yv - 0.002 - dx, 0, cel, { rx: -Math.PI / 2, parte: 'celulas' });   /* células */
    if (explodir) Q.caixa(w - 0.04, 0.0006, l - 0.04, 0, yv - 0.0012 - dx * 0.5, 0, K.vidro(0xf8fafc, 0.3));   /* EVA de cima (só na vista explodida: no módulo montado é transparente) */
    Q.plano(w - (s.tipo !== 'fino' ? 0.06 : 0.03), l - (s.tipo !== 'fino' ? 0.06 : 0.03), 0, yv + 0.0016, 0, K.vidro(0xdbeafe, 0.08), { rx: -Math.PI / 2, parte: 'vidro' });   /* vidro temperado de 3,2 mm (antirreflexo) */   /* vidro temperado de 3,2 mm */
    if (s.bifacial) Q.plano(w - 0.05, l - 0.05, 0, yv - 0.0055 - dx * 2, 0, cel, { rx: Math.PI / 2 });
    /* caixa de junção atrás (diodos de desvio) + cabos com conectores */
    const jb = Math.min(0.12, w * 0.2), yj = -0.008 - dx * 3;
    Q.caixa(jb, 0.018, jb * 0.7, 0, yj, l * 0.38, K.plastico(0x111111, 0.5), { parte: 'caixa_juncao' });
    if (explodir) for (let i = 0; i < 3; i++) Q.cil(0.004, 0.004, 0.01, -jb * 0.3 + i * jb * 0.3, yj + 0.012, l * 0.38, K.plastico(0x0f0f0f, 0.4), { seg: 8, parte: 'diodo' });
    if (w > 0.4) [-1, 1].forEach((k) => { Q.tubo([[k * jb * 0.3, yj - 0.008, l * 0.38], [k * w * 0.3, yj - 0.03, l * 0.3], [k * w * 0.38, yj - 0.02, l * 0.15]], 0.003, K.borracha(0x111111), { cabo: 1, curvo: true }); Q.cil(0.008, 0.008, 0.05, k * w * 0.38, yj - 0.02, l * 0.12, k > 0 ? K.plastico(0x1f2937, 0.4) : K.plastico(0x111111, 0.4), { rx: Math.PI / 2, seg: 10 }); });
  }

  /* ═════════════ estrutura + arranjo ═════════════ */
  function dimArranjo(obj) {
    const s = MOD[OD().modeloDe(obj)] || MOD.mono_60_370, nf = cl(Math.round(num(obj.fileiras363, 1)), 1, 6), nc = cl(Math.round(num(obj.colunas363, 1)), 1, 12), gap = 0.02;
    return { s, nf, nc, gap, larg: nc * s.w + (nc - 1) * gap, comp: nf * s.l + (nf - 1) * gap };
  }
  function placa(P, c) {
    const { K, obj } = c, A = dimArranjo(obj || {}), s = A.s, mont = (obj && obj.montagem363) || 'solo', inc = cl(num(obj && obj.inclinacao363, 20), 0, 60) * DEG, expl = !!(obj && obj.porDentro363);
    const arranjo = (Q) => { for (let f = 0; f < A.nf; f++) for (let k = 0; k < A.nc; k++) { const x = -A.larg / 2 + s.w / 2 + k * (s.w + A.gap), z = -A.comp / 2 + s.l / 2 + f * (s.l + A.gap); Q.sub(x, 0, z, {}, (R) => modulo(R, c, s, expl)); } };
    const trilhos = (Q, y) => { const mt = K.metal(0xc7ccd2, 0.3); for (let f = 0; f < A.nf; f++) { const z0 = -A.comp / 2 + s.l / 2 + f * (s.l + A.gap); [-0.28, 0.28].forEach((t) => Q.caixa(A.larg + 0.1, 0.04, 0.04, 0, y, z0 + t * s.l, mt)); } for (let k = 0; k <= A.nc; k++) { const x = -A.larg / 2 + k * (s.w + A.gap) - (k ? A.gap / 2 : -0.01); [-1, 1].forEach((m) => Q.caixa(0.04, 0.012, 0.03, x, y + 0.026, m * (A.comp / 2 - 0.15), K.metal(0x9aa0a6, 0.3))); } };   /* trilhos e grampos (intermediários/finais) */
    if (mont === 'nenhuma') { P.sub(0, 0.005, 0, {}, (Q) => arranjo(Q)); return; }
    if (mont === 'telhado') {
      /* trecho de telhado (caimento para +z), ganchos parafusados nos caibros, trilhos e a placa paralela às telhas */
      const W = A.larg + 0.8, L = A.comp + 0.8, h0 = 0.25;
      P.sub(0, h0 + Math.sin(inc) * L / 2, 0, { rx: inc }, (Q) => {
        Q.caixa(W, 0.03, L, 0, -0.015, 0, K.textura('telha363', txTelha, 256, 256), { parte: 'telhado' });
        for (let i = -1; i <= 1; i++) Q.caixa(0.06, 0.1, L, i * W * 0.38, -0.08, 0, K.madeira(0x8a5a33));   /* caibros */
        for (let f = 0; f < A.nf; f++) { const z0 = -A.comp / 2 + s.l / 2 + f * (s.l + A.gap); [-0.28, 0.28].forEach((t) => [-0.4, 0, 0.4].forEach((u) => { if (Math.abs(u) * W > A.larg * 0.55 + 0.2) return; Q.tubo([[u * A.larg, -0.05, z0 + t * s.l - 0.05], [u * A.larg, 0.01, z0 + t * s.l - 0.05], [u * A.larg, 0.06, z0 + t * s.l]], 0.008, K.metal(0x9aa0a6, 0.3)); })); }   /* ganchos de telhado */
        trilhos(Q, 0.08); Q.sub(0, 0.1, 0, {}, (R) => arranjo(R));
      });
      return;
    }
    if (mont === 'solo') {
      /* estrutura de solo: pés de concreto, pilares dianteiros baixos e traseiros altos, longarinas inclinadas, contraventamento */
      const yF = 0.5, yT = yF + Math.sin(inc) * A.comp, zF = Math.cos(inc) * A.comp / 2, mt = K.metal(0xb8bec4, 0.35), conc = K.pintado(0xb5b5b0);
      const xs = []; const np = Math.max(2, Math.ceil(A.larg / 2.5) + 1); for (let i = 0; i < np; i++) xs.push(-A.larg / 2 + 0.1 + i * (A.larg - 0.2) / (np - 1));
      xs.forEach((x) => { P.caixa(0.3, 0.2, 0.3, x, 0.1, zF, conc); P.caixa(0.3, 0.2, 0.3, x, 0.1, -zF, conc); P.caixa(0.05, yF - 0.2, 0.05, x, 0.2 + (yF - 0.2) / 2, zF, mt); P.caixa(0.05, yT - 0.2, 0.05, x, 0.2 + (yT - 0.2) / 2, -zF, mt); P.tubo([[x, 0.2, zF], [x, (yT + 0.2) / 2, -zF]], 0.012, mt); });
      P.sub(0, (yF + yT) / 2, 0, { rx: inc }, (Q) => { xs.forEach((x) => Q.caixa(0.05, 0.06, A.comp + 0.2, x, -0.05, 0, mt)); trilhos(Q, 0.0); Q.sub(0, 0.02, 0, {}, (R) => arranjo(R)); });
      return;
    }
    /* rastreador de 2 eixos: poste, cabeça que gira (azimute) e o quadro que inclina (elevação) — orientados a cada quadro para o sol */
    const hP = Math.max(1.6, A.comp * 0.55 + 0.5);
    P.cil(0.25, 0.3, 0.3, 0, 0.15, 0, K.pintado(0xb5b5b0), { seg: 16 }); P.cil(0.08, 0.08, hP, 0, hP / 2 + 0.3, 0, K.metal(0xb8bec4, 0.35), { seg: 16 });
    P.sub(0, hP + 0.3, 0, { parte: 'azim363' }, (Q) => {
      Q.caixa(0.22, 0.18, 0.22, 0, 0.05, 0, K.pintado(0x475569)); Q.cilDeitado(0.05, 0.3, 'x', 0, 0.15, 0, K.metal(0x64748b, 0.3));   /* motor redutor + eixo */
      Q.sub(0, 0.15, 0, { parte: 'elev363' }, (R) => { [-1, 1].forEach((k) => R.caixa(0.06, 0.08, A.comp, k * A.larg * 0.3, 0.02, 0, K.metal(0xb8bec4, 0.35))); trilhos(R, 0.08); R.sub(0, 0.1, 0, {}, (S) => arranjo(S)); });
    });
  }

  /* ═════════════ aquecedores 2 em 1 ═════════════ */
  const AQ = {
    boiler_placa: { rot: 'Boiler termossifão + coletor plano 2 × 1 m (200 L) — sem bomba: a água quente sobe sozinha', w: 1.3, d: 1.6, h: 1.8 },
    tubos_vacuo: { rot: 'Boiler de tubos a vácuo (15 tubos, 150 L) — perde pouco calor no frio', w: 1.4, d: 1.9, h: 1.7 },
    pvt: { rot: 'Híbrida PVT 1,7 × 1 m — luz vira eletricidade e o calor das células aquece a água (e esfria a placa)', w: 1.05, d: 1.7, h: 0.1 },
    hidropainel: { rot: 'Hidropainel 2,4 × 1,2 m — tira água potável do ar com o sol (até ~5 L por dia)', w: 1.3, d: 2.5, h: 1.4 },
  };
  const AGUAS = [];
  function matAgua(K, T, quente) { const m = K.textura('fluxo363' + (quente ? 'q' : 'f'), (g, W, H) => { for (let y = 0; y < H; y++) { const t = (Math.sin(y / H * TAU * 3) + 1) / 2; g.fillStyle = quente ? 'rgb(' + Math.round(200 + 55 * t) + ',' + Math.round(60 + 60 * t) + ',40)' : 'rgb(40,' + Math.round(110 + 60 * t) + ',' + Math.round(200 + 55 * t) + ')'; g.fillRect(0, y, W, 1); } }, 8, 64); try { if (m.map) { m.map.wrapS = m.map.wrapT = T.RepeatWrapping; m.map.repeat.set(1, 6); m.map.needsUpdate = true; } } catch (e) { /* ignora */ } if (!AGUAS.includes(m)) AGUAS.push(m); return m; }
  function aquecedor(P, c) {
    const { K, T, obj } = c, mid = OD().modeloDe(obj), dentro = !!(obj && obj.porDentro363);
    const inox = dentro ? K.vidro(0xd1d5db, 0.25) : K.metal(0xd7dbe0, 0.22), mt = K.metal(0xb8bec4, 0.35), qq = matAgua(K, T, true), ff = matAgua(K, T, false);
    if (mid === 'boiler_placa' || mid === 'tubos_vacuo') {
      const inc = 35 * DEG, L = mid === 'tubos_vacuo' ? 1.8 : 2.0, W = 1.0, yB = 0.25 + Math.sin(inc) * L + 0.35;
      [-1, 1].forEach((k) => { P.tubo([[k * 0.55, 0, 0.75], [k * 0.55, 0.25, 0.75], [k * 0.55, yB - 0.25, -0.6]], 0.015, mt); P.caixa(0.04, yB, 0.04, k * 0.55, yB / 2, -0.75, mt); });   /* suporte */
      P.sub(0, 0.25 + Math.sin(inc) * L / 2, Math.cos(inc) * L / 2 - 0.75 + 0.0, { rx: inc }, (Q) => {
        /* coletor no plano xz local depois do giro: frente para +y */
        if (mid === 'boiler_placa') {
          /* [365ª] "está com z-fighting": a placa absorvedora ficava no MESMO plano do topo da caixa de alumínio (y = 0) e o vidro flutuava sem
             borda. Agora a caixa é uma bandeja: fundo + 4 bordas que sobem até o vidro; a placa fica 3 mm acima do fundo e o vidro encaixa entre
             as bordas (1 mm de folga de cada lado) */
          const mCx = K.metal(0x9aa0a6, 0.35);
          Q.caixa(W + 0.06, 0.08, L + 0.06, 0, -0.04, 0, mCx);
          [-1, 1].forEach((k) => { Q.caixa(0.03, 0.03, L + 0.06, k * (W / 2 + 0.015), 0.015, 0, mCx, { semArred: true }); Q.caixa(W, 0.03, 0.03, 0, 0.015, k * (L / 2 + 0.015), mCx, { semArred: true }); });
          Q.plano(W - 0.002, L - 0.002, 0, 0.003, 0, K.textura('absorvedor363', txAbsorvedor, 256, 256), { rx: -Math.PI / 2, parte: 'absorvedor' });   /* placa absorvedora preta com os tubos de cobre (flauta) */
          if (dentro) for (let i = 1; i < 10; i++) Q.cil(0.006, 0.006, L - 0.1, -W / 2 + i * W / 10, 0.008, 0, qq, { rx: Math.PI / 2, seg: 8 });
          Q.caixa(W - 0.002, 0.004, L - 0.002, 0, 0.025, 0, K.vidro(0xe0f2fe, dentro ? 0.15 : 0.3), { parte: 'vidro' });
          if (dentro) Q.caixa(W - 0.01, 0.04, L - 0.01, 0, -0.04, 0, K.pintado(0xfde68a), { parte: 'isolante' });   /* lã de rocha */
        } else {
          for (let i = 0; i < 15; i++) { const x = -W / 2 + 0.035 + i * (W - 0.07) / 14; Q.cil(0.029, 0.029, L - 0.1, x, 0.03, 0.03, K.vidro(0xc7d2fe, 0.35), { rx: Math.PI / 2, seg: 14, parte: 'tubo_vacuo' }); Q.cil(0.022, 0.022, L - 0.14, x, 0.03, 0.03, K.plastico(0x111827, 0.25), { rx: Math.PI / 2, seg: 12 }); }   /* tubo duplo: vidro externo + absorvedor seletivo interno, vácuo entre eles */
          Q.caixa(W + 0.04, 0.04, 0.05, 0, 0.0, L / 2 - 0.05, mt);
        }
      });
      /* boiler horizontal ACIMA do coletor (termossifão) */
      P.cilDeitado(0.26, 1.25, 'x', 0, yB, -0.7, inox, { seg: 28, parte: 'boiler' }); [-1, 1].forEach((k) => P.esfera(0.26, k * 0.625, yB, -0.7, inox, { seg: 20 }));
      if (dentro) { P.cilDeitado(0.22, 1.2, 'x', 0, yB, -0.7, K.vidro(0x60a5fa, 0.4), { seg: 20 }); P.cilDeitado(0.215, 1.18, 'x', 0, yB + 0.09, -0.7, K.vidro(0xef4444, 0.35), { seg: 20 }); P.cil(0.012, 0.012, 0.35, 0.4, yB - 0.03, -0.7, K.metal(0xd97706, 0.3), { rz: Math.PI / 2, seg: 8, parte: 'resistencia' }); }   /* água fria embaixo, quente em cima; resistência de apoio */
      const yTopo = 0.25 + Math.sin(inc) * L, zTopo = -0.75 + 0.02;
      P.tubo([[-0.45, 0.28, 0.72], [-0.6, 0.3, 0.75], [-0.62, yB - 0.15, -0.7]], 0.014, ff, { curvo: true }); P.tubo([[0.45, yTopo - 0.02, zTopo + 0.05], [0.5, yB - 0.05, -0.55], [0.4, yB - 0.18, -0.7]], 0.014, qq, { curvo: true });   /* fria desce ao pé do coletor; quente sobe ao boiler */
      P.tubo([[0.62, yB, -0.7], [0.75, yB, -0.7], [0.75, 0.05, -0.7]], 0.012, qq); P.tubo([[-0.62, yB + 0.15, -0.7], [-0.75, yB + 0.15, -0.7], [-0.75, 0.05, -0.7]], 0.012, ff);   /* saída para a casa / entrada da caixa d'água */
      return;
    }
    if (mid === 'pvt') {
      const s = MOD.mono_60_370;
      P.sub(0, 0.06, 0, {}, (Q) => {
        modulo(Q, c, Object.assign({}, s, { w: 1.0, l: 1.65 }), false);
        const yb = -0.02; let pts = [], n = 8; for (let i = 0; i <= n; i++) { const x = -0.42 + i * 0.84 / n; pts.push([x, yb, i % 2 ? 0.7 : -0.7]); if (i < n) pts.push([x + 0.105 * 0.5, yb, i % 2 ? 0.75 : -0.75]); }
        Q.caixa(0.9, 0.003, 1.55, 0, yb + 0.008, 0, K.metal(0xd1d5db, 0.25), { parte: 'trocador' });   /* chapa de alumínio colada atrás das células */
        Q.tubo(pts, 0.008, qq, { curvo: true, parte: 'serpentina' });   /* serpentina de cobre */
        if (!dentro) Q.caixa(0.96, 0.035, 1.6, 0, yb - 0.03, 0, K.pintado(0x1f2937), { parte: 'isolante' });
        Q.tubo([[-0.42, yb, -0.7], [-0.42, yb - 0.05, -0.9]], 0.01, ff); Q.tubo([[0.42, yb, 0.7], [0.42, yb - 0.05, 0.9]], 0.01, qq);
      });
      return;
    }
    /* hidropainel */
    const inc = 30 * DEG, W = 1.2, L = 2.4;
    P.caixa(1.25, 0.5, 0.7, 0, 0.25, 0.6, K.pintado(0xe5e7eb)); P.caixa(1.25, 0.5, 0.7, 0, 0.25, -0.6, K.pintado(0xe5e7eb));   /* bases */
    P.sub(0, 0.5 + Math.sin(inc) * L / 2 * 0.5, 0, { rx: inc }, (Q) => {
      Q.caixa(W, 0.32, L, 0, 0, 0, dentro ? K.vidro(0x94a3b8, 0.2) : K.pintado(0x334155));
      Q.sub(-W * 0.25, 0.17, -L * 0.1, {}, (R) => modulo(R, c, { w: W * 0.45, l: L * 0.75, e: 0.02, wp: 60, cx: 4, cy: 10, tipo: 'mono' }, false));   /* placa FV que move os ventiladores */
      Q.caixa(W * 0.48, 0.004, L * 0.75, W * 0.25, 0.165, -L * 0.1, K.vidro(0xe0f2fe, 0.35));   /* janela do coletor de calor */
      for (let i = 0; i < 4; i++) Q.sub(-W * 0.3 + (i % 2) * W * 0.6, 0.0, L * 0.38 + Math.floor(i / 2) * 0.0 - (i > 1 ? 0.28 : 0), { parte: 'vent363', gira: { eixo: 'y', vel: 9 } }, (R) => { for (let p = 0; p < 5; p++) R.caixa(0.11, 0.004, 0.03, 0.06 * Math.cos(p / 5 * TAU), 0, 0.06 * Math.sin(p / 5 * TAU), K.plastico(0x111827, 0.4), { ry: -p / 5 * TAU }); });   /* ventiladores de admissão de ar */
      if (dentro) { for (let i = 0; i < 6; i++) Q.caixa(W * 0.9, 0.06, 0.12, 0, -0.02, -L * 0.4 + i * 0.18, K.textura('higro363', (g, w, h) => { g.fillStyle = '#e2e8f0'; g.fillRect(0, 0, w, h); for (let k = 0; k < 400; k++) { g.fillStyle = 'rgba(56,189,248,.45)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 64, 64), { parte: 'higroscopico' });   /* material higroscópico (adsorve o vapor de noite) */
        Q.caixa(W * 0.85, 0.03, L * 0.25, 0, -0.12, L * 0.3, K.metal(0x94a3b8, 0.2), { parte: 'condensador' }); }
    });
    P.caixa(0.5, 0.3, 0.3, 0.3, 0.65, 1.0, dentro ? K.vidro(0x38bdf8, 0.4) : K.plastico(0x0ea5e9, 0.45), { parte: 'reservatorio' });   /* reservatório de 30 L com o cartucho de minerais (cálcio e magnésio) */
    P.cil(0.025, 0.025, 0.296, 0.45, 0.65, 1.0, K.plastico(0xf8fafc, 0.4), { seg: 12, parte: 'mineralizador' });
    P.tubo([[0.3, 0.5, 1.15], [0.3, 0.45, 1.3], [0.3, 0.4, 1.3]], 0.012, K.cromo()); P.caixa(0.05, 0.04, 0.05, 0.3, 0.38, 1.3, K.cromo());   /* torneira */
  }

  /* ═════════════ sol da cena, potência, quadro ═════════════ */
  function solLocal(g) {
    const v = V3(), E = v && v._engine; if (!E) return null; const T = E.THREE; const s = (E._sunDir && E._sunDir.clone()) || (E._dirLight ? E._dirLight.position.clone().normalize() : new T.Vector3(0.3, 0.8, 0.2));
    if (g) s.applyQuaternion(g.getWorldQuaternion(new T.Quaternion()).invert()); return s.normalize();
  }
  function potencia(o) {
    const A = dimArranjo(o), g = grupoDe(o), s = solLocal(g); if (!s) return null;
    const mont = o.montagem363 || 'solo', inc = cl(num(o.inclinacao363, 20), 0, 60) * DEG;
    let n; if (mont === 'rastreador') n = s.clone(); else if (mont === 'nenhuma') n = { x: 0, y: 1, z: 0 }; else n = { x: 0, y: Math.cos(inc), z: Math.sin(inc) };   /* telhado/solo: o lado baixo fica na frente (+z local) e a placa olha para +z */
    const cosI = Math.max(0, n.x * s.x + n.y * s.y + n.z * s.z), dia = s.y > 0.02, G = dia ? 1000 * Math.pow(cl(s.y * 1.3, 0, 1), 0.3) : 0;   /* irradiância ~1000 W/m² com o sol alto */
    const Tc = 25 + G / 800 * 25, kT = 1 - 0.0035 * (Tc - 25);   /* célula esquenta ~25 °C acima do ar ao sol; perde ~0,35 %/°C */
    const W = A.s.wp * A.nf * A.nc * (G / 1000) * cosI * kT;
    return { W, Wp: A.s.wp * A.nf * A.nc, cosI, G, Tc, dia, ang: Math.acos(cl(cosI, -1, 1)) / DEG };
  }
  function medir(o) {
    if (o.tipo === 'aquecedor-solar-363') { const mid = OD().modeloDe(o), s = solLocal(grupoDe(o)), sol = s && s.y > 0.02; const T0 = Math.round(num(o.temp363, 25)); toast(mid === 'hidropainel' ? ('💧 Hidropainel: ' + (sol ? 'ventiladores girando (placa FV), ar passando pelo material higroscópico' : 'noite: o material adsorve a umidade do ar') + ' — hoje ~' + f1(num(o.agua363, 0), 1) + ' L no reservatório.') : ('🌡 Água no ' + (mid === 'pvt' ? 'trocador PVT' : 'boiler') + ': ~' + T0 + ' °C ' + (sol ? '(sol aquecendo, a água circula sozinha)' : '(sem sol: a água para de circular)')), 3600); return; }
    const p = potencia(o); if (!p) return;
    toast(p.dia ? ('⚡ Gerando ~' + Math.round(p.W) + ' W de ' + p.Wp + ' Wp (sol a ' + Math.round(p.ang) + '° da perpendicular, células a ~' + Math.round(p.Tc) + ' °C)') : ('🌙 Sem sol: 0 W (' + p.Wp + ' Wp instalados)'), 3600);
  }
  function quadro(dt) {
    const v = V3(); if (!v || !v._map || !v._engine) return; dt = Math.min(0.1, dt || 0.016); if (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(v._map, /solar-363$/)) return;
    let sol = null; AGUAS.forEach((m) => { if (m.map) m.map.offset.y -= dt * 0.25; });
    (v._map.objects || []).forEach((o) => {
      if (o.tipo === 'placa-solar-363' && o.montagem363 === 'rastreador') {
        const g = grupoDe(o); if (!g) return; const s = solLocal(g); if (!s) return; const az = parteDe(g, 'azim363'), el = parteDe(g, 'elev363'); if (!az || !el) return;
        const alvoAz = s.y > 0.02 ? Math.atan2(s.x, s.z) : 0, alvoEl = s.y > 0.02 ? (Math.PI / 2 - Math.asin(cl(s.y, 0, 1))) : 0;   /* à noite volta à posição horizontal (contra o vento) */
        const k = 1 - Math.exp(-dt * 0.8); let d = alvoAz - az.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); az.rotation.y += d * k; el.rotation.x += (alvoEl - el.rotation.x) * k;
      } else if (o.tipo === 'aquecedor-solar-363') {
        if (sol == null) { const s0 = solLocal(null); sol = s0 ? s0.y : 0; }
        const mid = OD().modeloDe(o), alvo = sol > 0.02 ? (mid === 'tubos_vacuo' ? 65 : mid === 'pvt' ? 40 : 55) * cl(sol * 1.4, 0.3, 1) : 22;
        o.temp363 = num(o.temp363, 25) + (alvo - num(o.temp363, 25)) * (1 - Math.exp(-dt * 0.02));
        if (mid === 'hidropainel') { o.agua363 = Math.min(30, num(o.agua363, 0) + (sol > 0.02 ? dt * 0.0006 : 0)); const g = grupoDe(o); if (g) g.traverse((x) => { if (x.userData && x.userData.parte === 'vent363') x.visible = true; }); }
      }
    });
  }

  /* ═════════════ MODO ESTUDO ═════════════ */
  const HIST = [
    { ano: 1839, t: 'Becquerel: o efeito fotovoltaico', i: 'Edmond Becquerel, com 19 anos, ilumina eletrodos numa solução e mede uma corrente.', p: 'Era uma curiosidade de laboratório: corrente minúscula, sem aplicação.', s: 'Ficou o nome: efeito FOTOVOLTAICO (luz → tensão).' },
    { ano: 1873, t: 'Selênio sensível à luz', i: 'Willoughby Smith percebe que o selênio conduz mais eletricidade quando iluminado (fotocondutividade).', p: 'Ninguém sabia POR QUE a luz fazia isso.', s: 'Adams e Day (1876) mostram que o selênio gera corrente sozinho, sem calor nem peças móveis.' },
    { ano: 1883, t: 'A primeira "placa" solar', i: 'Charles Fritts cobre selênio com uma camada finíssima de ouro e instala painéis num telhado de Nova York.', p: 'Eficiência ~1 %: caríssima e fraca demais para competir com o carvão.', s: 'Provou que dava para fazer módulos planos; a explicação só viria com a física quântica.' },
    { ano: 1905, t: 'Einstein explica a luz em pacotes', i: 'A luz chega em "quanta" (fótons); cada um entrega uma energia fixa a um elétron.', p: 'A teoria das ondas não explicava o efeito.', s: 'Prêmio Nobel de 1921 pelo efeito fotoelétrico — a base teórica da célula solar.' },
    { ano: 1940, t: 'A junção p-n', i: 'Russell Ohl (Bell Labs) acha, num bastão de silício rachado, uma região que gera tensão ao ser iluminada.', p: 'Silício impuro e sem controle.', s: 'Entender e controlar a junção p-n (dopagem com fósforo e boro) abriu caminho para transistores e células.' },
    { ano: 1954, t: 'Bell Labs: a "bateria solar" de silício', i: 'Chapin, Fuller e Pearson difundem boro/fósforo em silício e criam uma junção rasa perto da superfície.', p: 'As primeiras tentativas davam menos de 1 %; o lítio migrava e estragava as células.', s: 'Trocando o dopante chegaram a 6 % — 6 vezes melhor que o selênio; ligaram um rádio e uma roda-gigante de brinquedo.' },
    { ano: 1958, t: 'No espaço', i: 'O satélite Vanguard I leva células solares.', p: 'No espaço não há como trocar baterias químicas.', s: 'O satélite transmitiu por anos com energia do sol: o espaço pagou o alto custo e desenvolveu a tecnologia.' },
    { ano: 1973, t: 'Crise do petróleo', i: 'Usar o sol em terra: faróis, plataformas, telecomunicações, casas isoladas.', p: 'O preço por watt era altíssimo.', s: 'Silício mais barato, células policristalinas e produção em massa; nos anos 1980 surgem os primeiros parques.' },
    { ano: 2000, t: 'Ligadas à rede', i: 'Inversor "grid-tie": a placa injeta o excedente na rede (medição líquida).', p: 'Baterias caras.', s: 'Leis de incentivo e a rede como "bateria" espalham as placas pelos telhados.' },
    { ano: 2015, t: 'Mono PERC, meias-células e bifaciais', i: 'Células com camada traseira que reflete a luz de volta, cortadas ao meio (menos perda resistiva) e que captam pelos dois lados.', p: 'Perdas por resistência e sombra parcial.', s: 'Módulos de 144 meias-células passam de 500 W; eficiências comerciais de ~20–22 %.' },
    { ano: 2020, t: 'Calor e água também', i: 'Aquecer a água com o mesmo telhado (PVT) e até tirar água do ar (hidropainel).', p: 'A célula perde eficiência quando esquenta; regiões sem água encanada.', s: 'PVT esfria as células com água; hidropainéis condensam o vapor do ar usando ventiladores movidos pela própria placa.' },
  ];
  function quebra(g, txt, x, y, w, lh) { const ps = String(txt).split(' '); let l = ''; for (const p of ps) { const t = l ? l + ' ' + p : p; if (g.measureText(t).width > w && l) { g.fillText(l, x, y); y += lh; l = p; } else l = t; } if (l) g.fillText(l, x, y); }
  function desenharHist(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    const x0 = 40, x1 = W - 40, yL = H * 0.22, a0 = 1830, a1 = 2030, X = (a) => x0 + (a - a0) / (a1 - a0) * (x1 - x0);
    g.strokeStyle = '#475569'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, yL); g.lineTo(x1, yL); g.stroke(); st._hits = [];
    HIST.forEach((h, i) => { const x = X(h.ano), y = yL + (i % 2 ? 26 : -26), sel = i === st.sel; g.fillStyle = sel ? '#fde047' : '#fbbf24'; g.beginPath(); g.arc(x, yL, sel ? 8 : 5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(148,163,184,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, yL); g.lineTo(x, y); g.stroke(); g.fillStyle = sel ? '#fde047' : '#cbd5e1'; g.font = (sel ? 'bold ' : '') + '11px system-ui'; g.textAlign = 'center'; g.fillText(String(h.ano), x, y + (i % 2 ? 12 : -4)); st._hits.push([x - 12, yL - 40, x + 12, yL + 40, i]); });
    const h = HIST[st.sel || 0]; g.textAlign = 'left';
    const caixa = (yy, cor, tit, txt) => { g.fillStyle = 'rgba(15,23,42,.9)'; g.strokeStyle = cor; g.lineWidth = 1.5; g.fillRect(40, yy, W - 80, 62); g.strokeRect(40, yy, W - 80, 62); g.fillStyle = cor; g.font = 'bold 12px system-ui'; g.fillText(tit, 52, yy + 18); g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; quebra(g, txt, 52, yy + 36, W - 104, 15); };
    g.fillStyle = '#f8fafc'; g.font = 'bold 16px system-ui'; g.fillText(h.ano + ' — ' + h.t, 40, H * 0.36);
    caixa(H * 0.41, '#38bdf8', '💡 Descoberta / ideia', h.i); caixa(H * 0.41 + 72, '#f87171', '⚠️ Problema', h.p); caixa(H * 0.41 + 144, '#4ade80', '✅ Solução', h.s);
    g.fillStyle = '#94a3b8'; g.font = '11px system-ui'; g.fillText('Clique num ano da linha do tempo.', 40, H - 12);
  }
  function desenharCelula(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    const x0 = W * 0.12, w = W * 0.5, yN = H * 0.3, hN = H * 0.12, yP = yN + hN, hP = H * 0.32;
    g.fillStyle = '#1e3a8a'; g.fillRect(x0, yN, w, hN); g.fillStyle = '#7f1d1d'; g.fillRect(x0, yP, w, hP); g.fillStyle = 'rgba(253,224,71,.25)'; g.fillRect(x0, yP - 6, w, 12);
    g.fillStyle = '#cbd5e1'; for (let k = 0; k < 5; k++) g.fillRect(x0 + w * (k + 0.5) / 5 - 3, yN - 6, 6, 6); g.fillRect(x0, yP + hP, w, 8);
    g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; g.fillText('silício tipo N (fósforo: elétrons sobrando)', x0 + w + 12, yN + hN / 2 + 4); g.fillText('junção p-n (campo elétrico)', x0 + w + 12, yP + 4); g.fillText('silício tipo P (boro: lacunas)', x0 + w + 12, yP + hP / 2); g.fillText('contato traseiro (+)', x0 + w + 12, yP + hP + 6); g.fillText('dedos/barramentos (−)', x0 + w + 12, yN - 4);
    /* fótons chegando e pares elétron-lacuna separados pelo campo */
    const n = Math.round(st.luz * 10); st.part = st.part || [];
    if (Math.random() < st.luz * 0.6) st.part.push({ x: x0 + Math.random() * w, y: yN - 60, f: 0, k: 0 });
    st.part.forEach((p) => { p.f += 0.016; if (p.k === 0) { p.y += 4; g.strokeStyle = '#fde047'; g.beginPath(); g.moveTo(p.x - 3, p.y - 8); g.lineTo(p.x + 3, p.y - 4); g.lineTo(p.x - 3, p.y); g.stroke(); if (p.y > yP - 4 + Math.random() * 30) { p.k = 1; p.ye = p.y; p.yl = p.y; } } else { p.ye -= 2.2; p.yl += 1.6; g.fillStyle = '#60a5fa'; g.beginPath(); g.arc(p.x, Math.max(yN - 4, p.ye), 3, 0, TAU); g.fill(); g.strokeStyle = '#f87171'; g.beginPath(); g.arc(p.x, Math.min(yP + hP, p.yl), 3, 0, TAU); g.stroke(); } });
    st.part = st.part.filter((p) => p.k === 0 || p.ye > yN - 10).slice(-120);
    /* circuito externo com a lâmpada */
    const brilho = cl(st.luz, 0, 1); g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + w * 0.9, yN - 6); g.lineTo(x0 + w * 0.9, H * 0.12); g.lineTo(x0 - 40, H * 0.12); g.lineTo(x0 - 40, yP + hP + 4); g.lineTo(x0, yP + hP + 4); g.stroke();
    g.fillStyle = 'rgba(253,224,71,' + (0.15 + brilho * 0.85) + ')'; g.beginPath(); g.arc(x0 - 40, H * 0.4, 14, 0, TAU); g.fill(); g.fillStyle = '#e2e8f0'; g.fillText('lâmpada', x0 - 64, H * 0.4 + 28);
    g.fillText('≈ ' + f1(0.6 * (0.9 + 0.1 * brilho), 2) + ' V por célula; ' + n + ' fótons "úteis" por instante', 20, H - 14);
  }
  function iv(V, G, Tc, s) { const Isc = 13.9 * G / 1000 * (1 + 0.0005 * (Tc - 25)), Voc = 49.6 * (1 - 0.0028 * (Tc - 25)) + 0.026 * 72 * Math.log(Math.max(1e-3, G / 1000)), Vt = 0.026 * 72 * (Tc + 273) / 298 * 1.2; if (G <= 0) return 0; return Math.max(0, Isc * (1 - Math.exp((V - Voc) / Vt))); }
  function pmax(G, Tc) { let b = 0; for (let v = 0; v <= 55; v += 0.25) b = Math.max(b, v * iv(v, G, Tc)); return b; }
  function desenharIV(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    const gx = 60, gy = 30, gw = W - 100, gh = H - 90, Vmax = 55, Imax = 15, Pmax = 700;
    g.strokeStyle = '#334155'; g.strokeRect(gx, gy, gw, gh); g.fillStyle = '#94a3b8'; g.font = '11px system-ui'; g.fillText('tensão (V) →', gx + gw - 70, gy + gh + 28); g.fillText('corrente (A)', gx - 50, gy - 8); g.fillText('potência (W)', gx + gw - 70, gy - 8);
    for (let v = 0; v <= Vmax; v += 10) { const x = gx + v / Vmax * gw; g.fillText(String(v), x - 5, gy + gh + 14); }
    let best = { P: 0, V: 0, I: 0 };
    [[st.G, st.Tc, '#38bdf8', '#fbbf24', true], [1000, 25, 'rgba(56,189,248,.3)', 'rgba(251,191,36,.3)', false]].forEach(([G, Tc, cI, cP, prin]) => {
      g.lineWidth = prin ? 2.5 : 1.5; g.strokeStyle = cI; g.beginPath(); for (let v = 0; v <= Vmax; v += 0.25) { const i = iv(v, G, Tc), x = gx + v / Vmax * gw, y = gy + gh - i / Imax * gh; if (v) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
      g.strokeStyle = cP; g.beginPath(); for (let v = 0; v <= Vmax; v += 0.25) { const i = iv(v, G, Tc), p = v * i, x = gx + v / Vmax * gw, y = gy + gh - p / Pmax * gh; if (prin && p > best.P) best = { P: p, V: v, I: i }; if (v) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    });
    const mx = gx + best.V / Vmax * gw, my = gy + gh - best.P / Pmax * gh; g.fillStyle = '#f472b6'; g.beginPath(); g.arc(mx, my, 6, 0, TAU); g.fill(); g.fillStyle = '#f8fafc'; g.font = 'bold 12px system-ui'; g.fillText('ponto de máxima potência: ' + Math.round(best.P) + ' W (' + f1(best.V, 1) + ' V × ' + f1(best.I, 1) + ' A)', gx + 10, gy + 18);
    g.fillStyle = '#94a3b8'; g.font = '11px system-ui'; g.fillText('curvas claras = condição padrão de teste (1000 W/m², 25 °C)', gx + 10, gy + 34); st._P = best.P;
  }
  function desenharIncl(g, W, H, st) {
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const lat = st.lat, dec = st.dec, alt = 90 - Math.abs(lat - dec), cx = W * 0.35, cy = H * 0.75, R = Math.min(W, H) * 0.5;
    g.fillStyle = '#14532d'; g.fillRect(0, cy, W, H - cy);
    const a = alt * DEG; g.strokeStyle = 'rgba(253,224,71,.4)'; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#fde047'; g.beginPath(); g.arc(cx + Math.cos(a) * R, cy - Math.sin(a) * R, 16, 0, TAU); g.fill();
    const t = st.inc * DEG, L = 140; g.save(); g.translate(cx, cy - 4); g.rotate(-t); g.fillStyle = '#1e3a8a'; g.fillRect(-L, -6, L, 8); g.restore();
    const nAng = Math.PI / 2 - t, normal = [Math.cos(Math.PI - nAng), Math.sin(nAng)]; g.strokeStyle = '#a78bfa'; g.beginPath(); g.moveTo(cx - L / 2 * Math.cos(t), cy - 4 - L / 2 * Math.sin(t)); g.lineTo(cx - L / 2 * Math.cos(t) + normal[0] * -60, cy - 4 - L / 2 * Math.sin(t) - normal[1] * 60); g.stroke();
    const ang = Math.abs((90 - st.inc) - (180 - alt)), cosI = Math.max(0, Math.cos(((180 - alt) - (90 + st.inc)) * DEG));
    g.fillStyle = '#e2e8f0'; g.font = '13px system-ui'; g.fillText('Sol ao meio-dia: ' + Math.round(alt) + '° acima do horizonte (latitude ' + Math.abs(lat) + '°' + (lat < 0 ? 'S' : 'N') + ')', 20, 24);
    g.fillText('Placa a ' + Math.round(st.inc) + '° voltada para o ' + (lat < 0 ? 'NORTE' : 'SUL') + ' → aproveita ' + Math.round(cosI * 100) + ' % da luz direta', 20, 44);
    g.fillStyle = '#94a3b8'; g.font = '11px system-ui'; g.fillText('Regra prática: inclinação ≈ latitude (mínimo ~10° para a chuva lavar a placa).', 20, 64); st._cos = cosI; void ang;
  }
  function desenharTermo(g, W, H, st, dt) {
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H); st.fase = (st.fase || 0) + (dt || 0.016) * (st.sol ? 0.5 : 0);
    const c = [W * 0.15, H * 0.85], t = [W * 0.45, H * 0.45], bx = W * 0.62, by = H * 0.2, bw = W * 0.3, bh = H * 0.18;
    g.fillStyle = '#111827'; g.save(); g.translate(c[0], c[1]); g.rotate(Math.atan2(t[1] - c[1], t[0] - c[0])); const Lc = Math.hypot(t[0] - c[0], t[1] - c[1]); g.fillRect(0, -18, Lc, 36); g.fillStyle = '#7c4a1e'; for (let i = 0; i < 6; i++) g.fillRect(0, -14 + i * 6, Lc, 2); g.restore();
    const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#ef4444'); gr.addColorStop(1, '#3b82f6'); g.fillStyle = gr; g.beginPath(); g.ellipse(bx + bw / 2, by + bh / 2, bw / 2, bh / 2, 0, 0, TAU); g.fill();
    const tubo = (pts, cor) => { g.strokeStyle = cor; g.lineWidth = 6; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); return pts; };
    const q = tubo([t, [t[0] + 40, t[1] - 40], [bx + 20, by + bh * 0.3]], '#ef4444'), f = tubo([[bx + 20, by + bh * 0.85], [W * 0.1, by + bh * 0.85], [W * 0.08, c[1] + 10], c], '#3b82f6');
    const bolinhas = (pts, cor) => { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push([pts[i - 1], pts[i], L, d]); L += d; } for (let k = 0; k < 8; k++) { const s = ((st.fase * 60 + k * L / 8) % L); const sg = seg.find((x) => s >= x[2] && s <= x[2] + x[3]); if (!sg) continue; const u = (s - sg[2]) / sg[3]; g.fillStyle = cor; g.beginPath(); g.arc(sg[0][0] + (sg[1][0] - sg[0][0]) * u, sg[0][1] + (sg[1][1] - sg[0][1]) * u, 4, 0, TAU); g.fill(); } };
    if (st.sol) { bolinhas(q, '#fecaca'); bolinhas(f, '#bfdbfe'); g.fillStyle = '#fde047'; g.beginPath(); g.arc(W * 0.12, H * 0.15, 24, 0, TAU); g.fill(); }
    g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; quebra(g, st.sol ? 'Com sol: a água no coletor esquenta, fica MENOS DENSA e sobe para o alto do boiler; a fria (mais pesada) desce pelo cano até o pé do coletor. Circula sozinha — termossifão, sem bomba. Por isso o boiler fica ACIMA do coletor.' : 'Sem sol a circulação para. Se o boiler ficasse abaixo do coletor, à noite a água quente voltaria e esfriaria no coletor (circulação reversa).', W * 0.5, H * 0.6, W * 0.46, 16);
  }
  function desenharPVT(g, W, H, st) {
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H); const Tc = st.pvtAgua ? 38 : 62, ef = 0.21 * (1 - 0.0035 * (Tc - 25));
    g.fillStyle = '#e2e8f0'; g.font = 'bold 14px system-ui'; g.fillText(st.modo === 'hidro' ? 'Hidropainel: água do ar' : 'Híbrida PVT: eletricidade + água quente', 20, 26); g.font = '12px system-ui';
    if (st.modo === 'hidro') { const passos = ['1. A placa fotovoltaica move ventiladores que puxam o ar para dentro.', '2. O vapor d\'água do ar fica preso num material HIGROSCÓPICO (que "adora" água).', '3. O calor do sol na janela coletora solta o vapor desse material.', '4. O vapor se CONDENSA numa superfície mais fria e pinga.', '5. A água recebe cálcio e magnésio (mineralização) e vai ao reservatório de ~30 L.', 'Rende de 2 a 5 litros por dia por painel, conforme o sol e a umidade do ar.']; passos.forEach((p, i) => { g.fillStyle = i === Math.floor(st.t / 2) % 5 ? '#fde047' : '#e2e8f0'; g.fillText(p, 20, 60 + i * 24); }); return; }
    const barra = (y, rot, v, max, cor) => { g.fillStyle = '#1f2937'; g.fillRect(200, y, W - 260, 18); g.fillStyle = cor; g.fillRect(200, y, (W - 260) * v / max, 18); g.fillStyle = '#e2e8f0'; g.fillText(rot, 20, y + 14); };
    barra(60, 'temperatura da célula', Tc, 80, Tc > 50 ? '#ef4444' : '#f59e0b'); barra(92, 'eficiência elétrica', ef * 100, 25, '#38bdf8'); barra(124, 'calor aproveitado', st.pvtAgua ? 50 : 0, 60, '#f97316');
    g.fillStyle = '#e2e8f0'; g.fillText(st.pvtAgua ? 'Com a água passando atrás: célula a ~' + Tc + ' °C, ' + f1(ef * 100, 1) + ' % elétrico + ~50 % térmico.' : 'Sem água: a célula esquenta a ~' + Tc + ' °C e perde potência (' + f1(ef * 100, 1) + ' %); o calor se perde.', 20, 176);
  }
  function abrirEstudo(obj) {
    if (!window.EstudoLab357) { toast('Modo estudo indisponível.'); return; }
    const hist = { k: 'hist', rot: '📜 História', desenhar: desenharHist, texto: textoHist, entrar: (st) => { setTimeout(() => { const cv = document.querySelector('.eL357 .palco canvas'); if (cv && !cv._s363) { cv._s363 = true; cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = (st._hits || []).find((a) => x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3]); if (h) { st.sel = h[4]; const t = document.querySelector('.eL357 .txt'); if (t) t.innerHTML = textoHist(st); } }); } }, 50); } };
    EstudoLab357.abrir({
      titulo: 'Energia solar — placas fotovoltaicas e aquecedores', icone: '☀️',
      st: { sel: 5, luz: 0.7, G: 1000, Tc: 25, lat: -23, dec: 0, inc: 23, sol: true, pvtAgua: true, modo: obj && OD().modeloDe(obj) === 'hidropainel' ? 'hidro' : 'pvt', t: 0 },
      abas: [
        hist,
        { k: 'celula', rot: '⚛️ Célula p-n', ctl: [{ k: 'luz', rot: 'Luz', tipo: 'range', min: 0, max: 1, step: 0.05, fmt: (v) => Math.round(v * 100) + ' %' }], desenhar: desenharCelula, texto: () => '<h4>Como a célula gera eletricidade</h4><p>Silício dopado com <b>fósforo</b> (tipo N, sobra elétron) sobre silício com <b>boro</b> (tipo P, falta elétron = lacuna). Na fronteira forma-se um <b>campo elétrico</b>. Um fóton com energia suficiente solta um elétron; o campo empurra o elétron para o lado N e a lacuna para o lado P — surge ~0,6 V. Ligando os contatos (os fios prateados da frente e o alumínio de trás) a corrente passa pela lâmpada. Uma placa liga 60, 72 ou 144 células em série para chegar a 30–50 V.</p>' },
        { k: 'iv', rot: '📈 Curva I-V e calor', ctl: [{ k: 'G', rot: 'Irradiância', tipo: 'range', min: 100, max: 1100, step: 50, fmt: (v) => Math.round(v) + ' W/m²' }, { k: 'Tc', rot: 'Temperatura da célula', tipo: 'range', min: -10, max: 75, step: 1, fmt: (v) => Math.round(v) + ' °C' }], desenhar: desenharIV, texto: (st) => '<h4>Corrente × tensão</h4><p>Pouca luz → menos <b>corrente</b>. Calor → menos <b>tensão</b>: o silício perde ~0,3 a 0,5 % da potência por grau acima de 25 °C, por isso a placa rende mais num dia frio e claro do que num dia quente. O <b>inversor</b> procura sozinho o ponto rosa (MPPT). Agora: ~' + Math.round(pmax(st.G, st.Tc)) + ' W num módulo de 550 Wp.</p>' },
        { k: 'incl', rot: '📐 Inclinação e latitude', ctl: [{ k: 'lat', rot: 'Latitude', tipo: 'range', min: -35, max: 5, step: 1, fmt: (v) => Math.abs(v) + '°' + (v < 0 ? 'S' : 'N') }, { k: 'dec', rot: 'Época do ano', tipo: 'select', ops: [[0, 'equinócio (mar/set)'], [-23.4, 'verão no sul (dez)'], [23.4, 'inverno no sul (jun)']] }, { k: 'inc', rot: 'Inclinação da placa', tipo: 'range', min: 0, max: 60, step: 1, fmt: (v) => Math.round(v) + '°' }], desenhar: desenharIncl, texto: () => '<h4>Para onde apontar</h4><p>No hemisfério sul, a placa olha para o <b>norte</b>, inclinada mais ou menos o valor da <b>latitude</b> (São Paulo ~23°, Porto Alegre ~30°). No 3D, o modelo com <b>rastreador</b> gira a cada quadro para ficar de frente para o sol da cena (ganha mais pela manhã e à tarde); E numa placa mostra quanto ela gera agora.</p>' },
        { k: 'termo', rot: '🌡 Boiler (termossifão)', ctl: [{ k: 'sol', rot: 'sol', tipo: 'check' }], desenhar: desenharTermo, texto: () => '<h4>Aquecedor solar de água</h4><p><b>Coletor plano</b>: placa preta com tubos de cobre sob um vidro, isolada atrás. <b>Tubos a vácuo</b>: dois tubos de vidro com vácuo entre eles, como uma garrafa térmica — perdem pouco calor no frio e com vento. O <b>boiler</b> (reservatório isolado de inox) guarda a água quente para a noite e tem resistência elétrica de apoio para dias nublados.</p>' },
        { k: 'pvt', rot: '💧 PVT e hidropainel', ctl: [{ k: 'modo', rot: 'Ver', tipo: 'select', ops: [['pvt', 'Híbrida PVT'], ['hidro', 'Hidropainel']] }, { k: 'pvtAgua', rot: 'água circulando (PVT)', tipo: 'check' }], desenhar: (g, W, H, st, dt) => { st.t += dt || 0.016; desenharPVT(g, W, H, st); }, texto: () => '<h4>Placas "2 em 1"</h4><p><b>PVT</b>: um módulo fotovoltaico com um trocador de calor colado atrás; a água tira o calor das células (que rendem mais frias) e sai aquecida. <b>Hidropainel</b>: não gera energia para a casa — usa a placa só para mover os ventiladores e retira água potável do vapor do ar.</p>' },
      ],
      roteiro: [
        { aba: 'hist', txt: 'De Becquerel (1839) aos 6 % do Bell Labs (1954): 115 anos até a célula útil.', st: { sel: 0 } },
        { aba: 'celula', txt: 'O fóton solta o elétron; o campo da junção p-n o empurra para fora.' },
        { aba: 'iv', txt: 'Calor reduz a tensão; pouca luz reduz a corrente.', st: { Tc: 60 } },
        { aba: 'incl', txt: 'No sul, a placa olha para o norte, inclinada como a latitude.' },
        { aba: 'termo', txt: 'A água quente sobe sozinha ao boiler: termossifão.' },
        { aba: 'pvt', txt: 'A PVT esfria as células com água; o hidropainel tira água do ar.' },
      ],
    }, { aba: obj && obj.tipo === 'aquecedor-solar-363' ? 'termo' : 'hist' });
  }
  function textoHist(st) { const h = HIST[st.sel || 0]; return '<h4>' + h.ano + ' — ' + h.t + '</h4><p><b>Descoberta/ideia:</b> ' + h.i + '</p><p><b>Problema:</b> ' + h.p + '</p><p><b>Solução:</b> ' + h.s + '</p>'; }

  /* ═════════════ registro ═════════════ */
  function registrar() {
    const R = window.CatalogoCasa; if (!OD() || !OD().REG || !R || !R.reg || !window.Interacao || !Interacao.registrar) return false;
    if (OD().REG['placa-solar-363']) return true;
    const modelos = {}; Object.keys(MOD).forEach((k) => { const s = MOD[k]; modelos[k] = { rotulo: s.rot, w: s.w, d: s.l, h: 0.6, build: placa,
      medidasPara: (obj) => { if (!obj || obj.tipo !== 'placa-solar-363') return null; const A = dimArranjo(Object.assign({}, obj, { modelo: k })), m = obj.montagem363 || 'solo', inc = cl(num(obj.inclinacao363, 20), 0, 60) * DEG; return { w: A.larg + (m === 'telhado' ? 0.8 : 0.1), d: m === 'rastreador' ? A.comp : Math.cos(inc) * A.comp + (m === 'telhado' ? 0.8 : 0.3), h: m === 'nenhuma' ? s.e + 0.03 : m === 'rastreador' ? 2.2 + A.comp * 0.5 : 0.5 + Math.sin(inc) * A.comp + 0.1 }; } }; });
    const painel = (obj) => { const A = dimArranjo(obj), m = obj.montagem363 || 'solo'; return '<div class="map-panel-section solar363"><label class="map-panel-field">Montagem<select class="sol363-mont">' + Object.keys(MONT).map((k) => '<option value="' + k + '"' + (k === m ? ' selected' : '') + '>' + MONT[k] + '</option>').join('') + '</select></label>' + (m === 'solo' || m === 'telhado' ? '<label class="map-panel-field">Inclinação (°)<input type="number" class="sol363-inc" min="0" max="60" step="1" value="' + Math.round(num(obj.inclinacao363, 20)) + '"></label>' : '') + '<div style="display:flex;gap:6px"><label class="map-panel-field">Fileiras<input type="number" class="sol363-nf" min="1" max="6" value="' + A.nf + '"></label><label class="map-panel-field">Colunas<input type="number" class="sol363-nc" min="1" max="12" value="' + A.nc + '"></label></div><div style="font-size:11px;opacity:.8">' + (A.nf * A.nc) + ' módulo(s) = ' + f1(A.s.wp * A.nf * A.nc / 1000, 2) + ' kWp · ' + f1(A.larg, 2) + ' × ' + f1(A.comp, 2) + ' m</div><label class="map-panel-field" style="display:flex;gap:6px;align-items:center;flex-direction:row"><input type="checkbox" class="sol363-dentro"' + (obj.porDentro363 ? ' checked' : '') + '> Ver as camadas (vidro, EVA, células, fundo, diodos)</label><button type="button" class="btn secondary sm sol363-medir" style="width:100%">⚡ Quanto gera agora? (E)</button><button type="button" class="btn secondary sm sol363-estudo" style="width:100%;margin-top:4px">🔬 Modo estudo</button></div>'; };
    const wire = (panel, obj, ctx, salvar) => { const q = (s) => panel.querySelector(s), dims = (patch) => { const o2 = Object.assign({}, obj, patch), md = modelos[OD().modeloDe(o2)], m = md && md.medidasPara(o2); if (m) Object.assign(patch, { largura: m.w, profundidade: m.d, altura: m.h }); return patch; };
      const mo = q('.sol363-mont'); if (mo) mo.addEventListener('change', () => salvar(dims({ montagem363: mo.value })));
      [['.sol363-inc', 'inclinacao363'], ['.sol363-nf', 'fileiras363'], ['.sol363-nc', 'colunas363']].forEach(([s, k]) => { const el = q(s); if (el) el.addEventListener('change', () => salvar(dims({ [k]: +el.value }))); });
      const d = q('.sol363-dentro'); if (d) d.addEventListener('change', () => salvar({ porDentro363: d.checked })); const b = q('.sol363-medir'); if (b) b.addEventListener('click', () => medir(obj)); const e = q('.sol363-estudo'); if (e) e.addEventListener('click', () => abrirEstudo(obj)); };
    R.reg('placa-solar-363', { rotulo: 'Placa solar fotovoltaica (vários tamanhos e potências) — telhado, solo ou rastreador', icone: '🔆', cat: 'eletrica', padrao: 'mono_60_370', semProto353: true, modelos, painelExtra: painel, wireExtra: wire });
    const mAq = {}; Object.keys(AQ).forEach((k) => { const a = AQ[k]; mAq[k] = { rotulo: a.rot, w: a.w, d: a.d, h: a.h, build: aquecedor }; });
    R.reg('aquecedor-solar-363', { rotulo: 'Aquecedor solar "2 em 1" — boiler, tubos a vácuo, híbrida PVT, hidropainel', icone: '♨️', cat: 'eletrica', padrao: 'boiler_placa', semProto353: true, modelos: mAq,
      painelExtra: (obj) => '<div class="map-panel-section solar363"><label class="map-panel-field" style="display:flex;gap:6px;align-items:center;flex-direction:row"><input type="checkbox" class="sol363-dentro"' + (obj.porDentro363 ? ' checked' : '') + '> Ver por dentro</label><div style="font-size:11px;opacity:.8">' + (OD().modeloDe(obj) === 'hidropainel' ? 'Água no reservatório: ' + f1(num(obj.agua363, 0), 1) + ' L' : 'Água: ~' + Math.round(num(obj.temp363, 25)) + ' °C') + '</div><button type="button" class="btn secondary sm sol363-medir" style="width:100%">🌡 Como está agora? (E)</button><button type="button" class="btn secondary sm sol363-estudo" style="width:100%;margin-top:4px">🔬 Modo estudo</button></div>',
      wireExtra: (panel, obj, ctx, salvar) => { const d = panel.querySelector('.sol363-dentro'); if (d) d.addEventListener('change', () => salvar({ porDentro363: d.checked })); const b = panel.querySelector('.sol363-medir'); if (b) b.addEventListener('click', () => medir(obj)); const e = panel.querySelector('.sol363-estudo'); if (e) e.addEventListener('click', () => abrirEstudo(obj)); } });
    Interacao.registrar({ id: 'solar363', prioridade: 15, alvo(m) { const o = m && m.obj; if (!o || (o.tipo !== 'placa-solar-363' && o.tipo !== 'aquecedor-solar-363') || m.movel) return null; return { rotulo: o.tipo === 'placa-solar-363' ? 'medir a geração' : 'ver a água', executar: () => medir(o) }; } });
    if (window.EstudoLab357 && EstudoLab357.registrar) { EstudoLab357.registrar('placa-solar-363', 'Energia solar: história, célula, curva I-V, inclinação', () => abrirEstudo(null)); EstudoLab357.registrar('aquecedor-solar-363', 'Aquecedor solar: termossifão, tubos a vácuo, PVT, hidropainel', () => abrirEstudo({ tipo: 'aquecedor-solar-363' })); }
    const ET = window.EnvironmentTimeSystem; if (ET && ET.porQuadro) ET.porQuadro.push((dt) => { try { quadro(dt); } catch (e) { /* ignora */ } });
    else { const iv2 = setInterval(() => { const E2 = window.EnvironmentTimeSystem; if (E2 && E2.porQuadro) { clearInterval(iv2); E2.porQuadro.push((dt) => { try { quadro(dt); } catch (e) { /* ignora */ } }); } }, 500); }
    return true;
  }
  (function tentar(n) { let ok = false; try { ok = registrar(); } catch (e) { console.warn('[Solar363H]', e); } if (!ok && n < 80) setTimeout(() => tentar(n + 1), 400); })(0);
  window.Solar363H = { MOD, AQ, HIST, potencia, medir, abrirEstudo, dimArranjo };
})();
