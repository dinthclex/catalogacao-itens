/* =====================================================================================================================
 * [213ª] EQUIPAMENTOS PREDIAIS que faltavam no catálogo para o arranha-céu feito de peças (od-arranha-ceu.js) — também avulsos, pela
 * janela "Objetos" (Ferramentas → Objetos).
 *
 * Pedido verbatim: "Se algum objetos preciso para ser colocado no cenário não tiver no catálogo de objetos do nosso projeto, faça uma busca
 * em sites que falam a respeito, pesquise por medidas, documentação, marcas, modelos, tipos. Depois, implemente no nosso projeto."
 *
 *   'maquina-tracao'          máquina de tração do elevador (casa de máquinas): motor síncrono sem engrenagem (gearless) com polia de
 *                             tração e 5 cabos de aço, ou motor + redutor coroa/sem-fim. A POLIA GIRA quando a cabine anda (ω = v / r).
 *   'quadro-comando-elevador' quadro de comando com inversor (VVVF): mostra o andar e o sentido da cabine no visor, LEDs de estado.
 *   'limitador-velocidade'    limitador de velocidade (governor) com polia e cabo até a cabine — aciona o freio de segurança.
 *   'elevador-teclado'        terminal de DESPACHO POR DESTINO do hall: a pessoa digita o andar e o visor indica a cabine (A, B, C…).
 *   'rampa-veicular'          rampa de garagem de 20 % (laje inclinada com ranhuras antiderrapantes, guias e faixa zebrada) — quem anda
 *                             e os carros sobem/descem por ela (altura da superfície pela inclinação real).
 *   'balcao-recepcao'         balcão de recepção em arco: tampo de atendimento a 1,10 m, área de trabalho a 0,75 m, trecho rebaixado
 *                             acessível a 0,90 m (NBR 9050).
 *   'placa-saida'             sinalização de saída de emergência (NBR 13434): fotoluminescente ou bloco autônomo de LED, "SAÍDA" verde.
 * Medidas e fontes: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 26). Frente = +z local; base em y = 0; x = largura.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, { registrar, canvasTex } = OD, TAU = Math.PI * 2;

  // ─────────────────────────── MÁQUINA DE TRAÇÃO ───────────────────────────
  /** Gearless (motor síncrono de ímãs permanentes, polia Ø 640 mm direto no eixo) — o mais usado hoje em prédios comerciais: base de
   *  perfis U sobre amortecedores de borracha, carcaça do motor, polia de tração com 5 gornes (cabos de aço Ø 10 mm), freio a disco/sapata
   *  duplo, encoder no eixo traseiro. Os cabos descem pelo furo da laje até a cabine (lado da cabine) e o contrapeso (polia de desvio). */
  function maquina(P, c, s) {
    const { K, W, H, D } = c, aco = K.pintado(0x2f3a45), verde = K.pintado(s.cor || 0x1f6f5c), cabo = K.metal(0x8b9097, 0.35), borr = K.borracha();
    P.caixa(W, 0.14, 0.12, 0, 0.07, D / 2 - 0.06, aco); P.caixa(W, 0.14, 0.12, 0, 0.07, -D / 2 + 0.06, aco);   /* base: 2 perfis U */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cil(0.06, 0.06, 0.05, a * (W / 2 - 0.1), 0.165, b * (D / 2 - 0.06), borr, { seg: 10 }));   /* coxins */
    P.caixa(W * 0.9, 0.03, D * 0.85, 0, 0.205, 0, aco);
    const r = Math.min(0.34, H * 0.3), yE = 0.22 + r + 0.08;   /* eixo */
    if (s.redutor) {   /* motor de indução + redutor coroa/sem-fim (máquinas antigas) */
      P.cilDeitado(0.2, W * 0.42, 'x', W * 0.25, 0.42, 0, verde, { seg: 18, tinta: true });
      P.caixa(W * 0.32, 0.46, D * 0.6, -W * 0.08, 0.45, 0, K.pintado(0x4b5563), { r: 0.03 });
    } else {
      P.cilDeitado(r * 1.05, W * 0.38, 'x', W * 0.22, yE, 0, verde, { seg: 24, tinta: true });   /* motor síncrono (carcaça) */
      for (let i = 0; i < 7; i++) P.cilDeitado(r * 1.1, 0.012, 'x', W * 0.06 + i * W * 0.055, yE, 0, K.pintado(0x17544a), { seg: 24 });   /* aletas */
      P.cilDeitado(0.07, 0.08, 'x', W * 0.43, yE, 0, K.metal(0x111827, 0.4), { seg: 12 });   /* encoder */
      P.caixa(0.14, 0.12, 0.12, W * 0.22, yE + r + 0.06, 0, K.pintado(0x111827));   /* caixa de ligação */
    }
    /* [378ª] freio de sapatas de verdade: tambor no eixo entre a polia e o motor, 2 sapatas encostadas nele, braços apoiados na base e a mola em cima */
    P.cilDeitado(0.045, W * 0.34, 'x', -W * 0.1, yE, 0, K.metal(0x9ca3af, 0.3), { seg: 14 }); P.cilDeitado(r * 0.72, 0.09, 'x', -W * 0.045, yE, 0, K.metal(0x7c838b, 0.35), { seg: 28 });
    [-1, 1].forEach((k) => { P.caixa(0.07, r * 0.8, 0.05, -W * 0.045, yE, k * (r * 0.72 + 0.02), K.pintado(0xb91c1c)); P.caixa(0.05, yE + r * 0.85 - 0.2, 0.05, -W * 0.045, (yE + r * 0.85 + 0.2) / 2, k * (r * 0.72 + 0.065), K.pintado(0xb91c1c)); });
    P.cilDeitado(0.014, r * 1.44 + 0.2, 'z', -W * 0.045, yE + r * 0.8, 0, K.metal(0xb9bec4, 0.3), { seg: 10 });
    P.caixa(0.08, yE - 0.2, 0.3, -W * 0.36, (yE + 0.2) / 2, 0, aco);   /* mancal do lado da polia */
    /* POLIA DE TRAÇÃO (gira): sub-grupo com raio r e 5 gornes */
    P.sub(-W * 0.24, yE, 0, { parte: 'polia' }, (Q0) => Q0.sub(0, 0, 0, { parte: 'f378:polia' }, (Q) => {   /* [378ª] 'polia' é do controlador do prédio; a de dentro gira pelo E (casa de máquinas sem prédio) */
      Q.cilDeitado(r, 0.2, 'x', 0, 0, 0, Q.K.metal(0x6b7280, 0.3), { seg: 28 });
      for (let i = 0; i < 5; i++) Q.toro(r * 0.985, 0.006, -0.08 + i * 0.04, 0, 0, Q.K.metal(0x2b2f35, 0.5), { ry: Math.PI / 2, seg: 28, segT: 4 });
      for (let i = 0; i < 6; i++) Q.caixa(0.21, 0.03, r * 0.5, 0, Math.cos(i * TAU / 6) * r * 0.55, Math.sin(i * TAU / 6) * r * 0.55, Q.K.metal(0x9ca3af, 0.3), { rx: i * TAU / 6 });   /* raios (para ver o giro) */
    }));
    /* cabos de aço: descem da polia pelo furo da laje (lado da cabine na frente, contrapeso atrás) */
    for (let i = 0; i < 5; i++) { const x = -W * 0.24 - 0.08 + i * 0.04; P.cil(0.005, 0.005, yE + 0.6, x, (yE - 0.6) / 2, r, cabo, { seg: 5 }); P.cil(0.005, 0.005, yE + 0.6, x, (yE - 0.6) / 2, -r, cabo, { seg: 5 }); }
    P.caixa(0.18, 0.06, 0.004, W * 0.22, s.redutor ? 0.42 : yE - r * 0.2, s.redutor ? 0.201 : r * 1.06, K.textura(s.redutor ? 'maq_placa_red' : 'maq_placa', (g, w, h) => { g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 18px monospace'; g.fillText(s.redutor ? 'REDUTOR 1000 kg' : 'GEARLESS 1000 kg', 6, 26); g.font = '14px monospace'; g.fillText('2,5 m/s  380 V  22 kW', 6, 50); }, 256, 64));
  }
  // ─────────────────────────── QUADRO DE COMANDO ───────────────────────────
  /** Armário de chapa com porta frontal: inversor de frequência (VVVF), placa de comando, contatores; visor de 7 segmentos com o andar e o
   *  sentido (atualizado pelo controlador do prédio — ver od-arranha-ceu.js, gancho dos elevadores). */
  function quadroComando(P, c) {
    const { K, W, H, D } = c, ch = K.pintado(0xd6d9dd);
    /* [378ª] o quadro era uma caixa maciça: agora é um gabinete com a porta que abre (E) e, dentro, inversor, contatores, disjuntores, bornes e canaletas */
    const e = 0.012; P.caixa(W, H, e, 0, H / 2, -D / 2 + e / 2, ch, { tinta: true }); [-1, 1].forEach((k) => { P.caixa(e, H, D - e, k * (W / 2 - e / 2), H / 2, e / 2, ch, { tinta: true }); P.caixa(W - 2 * e, e, D - e, 0, k > 0 ? H - e / 2 : e / 2, e / 2, ch, { tinta: true }); });
    P.caixa(W - 0.08, H - 0.12, 0.004, 0, H / 2, -D / 2 + 0.03, K.metal(0xd8dbde, 0.5));   /* placa de montagem */ P.caixa(0.05, H - 0.2, 0.012, 0, H / 2, -D / 2 + 0.02, K.metal(0x9ca3af, 0.5));
    const zi = -D / 2 + 0.032, can = K.plastico(0x9ca3af, 0.7), pre = K.plastico(0x1f2937, 0.5);
    P.caixa(W * 0.5, H * 0.24, 0.16, -W * 0.12, H * 0.78, zi + 0.08, pre); P.caixa(W * 0.2, 0.05, 0.004, -W * 0.12, H * 0.84, zi + 0.162, K.emissor(0x38bdf8, 0.7));   /* inversor de frequência e o visor dele */
    [0.62, 0.42, 0.22].forEach((f) => P.caixa(W - 0.12, 0.035, 0.05, 0, H * f, zi + 0.025, can)); [-1, 1].forEach((k) => P.caixa(0.03, H - 0.2, 0.05, k * (W / 2 - 0.055), H / 2, zi + 0.025, can));   /* canaletas */
    for (let i = 0; i < 5; i++) P.caixa(0.05, 0.085, 0.08, -W * 0.32 + i * 0.075, H * 0.52, zi + 0.04, i % 2 ? pre : K.plastico(0xe5e7eb, 0.5));   /* contatores e relés */
    for (let i = 0; i < 7; i++) { P.caixa(0.02, 0.08, 0.06, -W * 0.3 + i * 0.024, H * 0.32, zi + 0.03, K.plastico(0xf3f4f6, 0.5)); P.caixa(0.008, 0.018, 0.01, -W * 0.3 + i * 0.024, H * 0.325, zi + 0.063, pre); }   /* disjuntores */
    P.caixa(W * 0.62, 0.04, 0.045, 0, H * 0.12, zi + 0.0225, K.plastico(0x86a36b, 0.6));   /* régua de bornes */
    P.sub(-W / 2 + 0.006, 0, D / 2 + 0.005, { movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.9, rotulos: ['abrir a porta do quadro', 'fechar a porta do quadro'] } }, (Q) => { const x0 = W / 2 - 0.006;
      Q.caixa(W * 0.97, H * 0.97, 0.01, x0, H / 2, 0, K.pintado(0xc9cdd2)); Q.caixa(0.02, 0.12, 0.03, x0 + W / 2 - 0.06, H * 0.55, 0.015, K.plastico(0x111111)); Q.caixa(W * 0.5, 0.08, 0.004, x0, H * 0.88, 0.007, K.pintado(0xfacc15));   /* porta, fecho e advertência */
      [0x22c55e, 0xf59e0b, 0xef4444].forEach((cor, i) => Q.cil(0.012, 0.012, 0.01, x0 - W * 0.25 + i * 0.06, H * 0.62, 0.01, K.emissor(cor, 1.4), { rx: Math.PI / 2, seg: 10 })); });
    P.caixa(0.04, 0.4, 0.02, -W / 2 - 0.02, H - 0.25, 0, K.pintado(0x6b7280));   /* entrada de cabos */
  }
  /** Visor (canvas próprio por objeto, atualizado por quem controla o elevador): devolve { cv, tex, escrever(texto) }. */
  function depoisQuadro(g, c) {
    if (c.wf) return; const T = c.T, cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const tex = new T.CanvasTexture(cv);
    const m = new T.Mesh(new T.PlaneGeometry(0.16, 0.08), new T.MeshBasicMaterial({ map: tex })); m.position.set(0, c.H * 0.72, c.D / 2 + 0.013); m.userData.parte = 'visor'; m.userData.semPick = true; g.add(m);
    const v = { cv, tex, txt: '', escrever(t) { if (t === this.txt) return; this.txt = t; const x = cv.getContext('2d'); x.fillStyle = '#060b10'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#ff3b30'; x.font = 'bold 40px monospace'; x.textAlign = 'center'; x.fillText(t, 64, 47); tex.needsUpdate = true; } };
    v.escrever('--'); g.userData.visorQuadro = v; c.obj._visorQuadroVivo = true;
    const eng = c.engine; if (!eng._odVisores) eng._odVisores = new Map(); eng._odVisores.set(c.obj.id, v);
  }
  // ─────────────────────────── LIMITADOR DE VELOCIDADE ───────────────────────────
  function limitador(P, c) {
    const { K, W, H, D } = c, aco = K.pintado(0x3b4652), cabo = K.metal(0x8b9097, 0.35);
    P.caixa(W, 0.04, D, 0, 0.02, 0, aco);
    P.caixa(0.04, H * 0.7, D * 0.5, -W / 2 + 0.04, H * 0.35, 0, aco); P.caixa(0.04, H * 0.7, D * 0.5, W / 2 - 0.04, H * 0.35, 0, aco);
    const r = Math.min(0.15, H * 0.3);
    P.sub(0, H * 0.62, 0, { parte: 'polia' }, (Q0) => Q0.sub(0, 0, 0, { parte: 'f378:polia' }, (Q) => { Q.cilDeitado(r, 0.05, 'x', 0, 0, 0, Q.K.metal(0x9ca3af, 0.3), { seg: 22 }); for (let i = 0; i < 4; i++) Q.caixa(0.06, 0.02, r * 1.6, 0, 0, 0, Q.K.pintado(0xb91c1c), { rx: i * Math.PI / 4 }); }));
    P.caixa(0.08, 0.06, 0.06, W * 0.25, H * 0.62, 0, K.pintado(0xb91c1c));   /* trava/contato elétrico */
    [-1, 1].forEach((k) => P.cil(0.0035, 0.0035, H * 0.62 + 0.6, 0, (H * 0.62 - 0.6) / 2, k * r, cabo, { seg: 5 }));
  }
  // ─────────────────────────── TERMINAL DE DESPACHO POR DESTINO ───────────────────────────
  const texTeclado = (g, w, h) => {
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0b1220'; g.fillRect(10, 8, w - 20, 84); g.fillStyle = '#38bdf8'; g.font = 'bold 18px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('DIGITE O ANDAR', w / 2, 40); g.font = '14px system-ui,sans-serif'; g.fillStyle = '#94a3b8'; g.fillText('de destino', w / 2, 64);
    const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '−', '0', '⌫'];
    teclas.forEach((t, i) => { const x = 18 + (i % 3) * 52, y = 104 + Math.floor(i / 3) * 44; g.fillStyle = '#cbd5e1'; g.fillRect(x, y, 44, 36); g.fillStyle = '#0f172a'; g.font = 'bold 20px system-ui,sans-serif'; g.fillText(t, x + 22, y + 26); });
    g.fillStyle = '#16a34a'; g.fillRect(18, 284, w - 36, 22); g.fillStyle = '#fff'; g.font = 'bold 14px system-ui,sans-serif'; g.fillText('♿  ◉ braile', w / 2, 300);
  };
  function teclado(P, c, s) {
    const { K, W, H, D } = c;
    if (s.pedestal) { P.caixa(0.08, H - 0.32, 0.06, 0, (H - 0.32) / 2, -0.02, K.metal(0xb8bec4, 0.25)); P.caixa(0.28, 0.02, 0.22, 0, 0.01, -0.02, K.metal(0xb8bec4, 0.25)); }
    const y0 = s.pedestal ? H - 0.34 : 0, h = s.pedestal ? 0.34 : H;
    P.caixa(W, h, D, 0, y0 + h / 2, 0, K.metal(0xc7ccd1, 0.2), { r: 0.008, tinta: true });
    P.plano(W * 0.86, h * 0.9, 0, y0 + h / 2, D / 2 + 0.001, K.textura('elev_teclado', texTeclado, 160, 320));
  }
  // ─────────────────────────── RAMPA VEICULAR ───────────────────────────
  /** Laje inclinada: W = largura, D = comprimento horizontal (percurso), H = desnível (sobe para +z local). Inclinação = H / D (20 % é o
   *  máximo para garagens — Código de Obras de São Paulo). Ranhuras transversais a cada 10 cm (antiderrapante), guias laterais de 15 cm
   *  e faixa zebrada amarela/preta nas bordas de topo e de pé. */
  function rampa(P, c) {
    const { K, W, H, D } = c, L = Math.hypot(D, H), ang = Math.atan2(H, D), esp = 0.2;
    const conc = K.textura('rampa_ranhura', (g, w, h) => { g.fillStyle = '#8e9296'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,44,48,0.55)'; g.lineWidth = 2; for (let y = 4; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let i = 0; i < 400; i++) { const v = 110 + Math.random() * 60 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.25)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 128, 128, { roughness: 0.92 });
    /* laje: centro no meio do percurso, girada em torno de x (sobe para +z) */
    P.caixa(W, esp, L, 0, H / 2 - esp / 2 * Math.cos(ang), 0, conc, { rx: -ang });
    [-1, 1].forEach((k) => P.caixa(0.15, 0.15, L, k * (W / 2 - 0.075), H / 2 + 0.075 / Math.cos(ang), 0, K.pintado(0xd4d4d8), { rx: -ang }));   /* guias */
    const zeb = K.textura('rampa_zebra', (g, w, h) => { g.fillStyle = '#facc15'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let a = -h; a < w; a += 24) { g.beginPath(); g.moveTo(a, h); g.lineTo(a + 12, h); g.lineTo(a + 12 + h, 0); g.lineTo(a + h, 0); g.fill(); } }, 128, 16);
    P.caixa(W - 0.3, 0.012, 0.25, 0, H + 0.006, D / 2 - 0.125, zeb); P.caixa(W - 0.3, 0.012, 0.25, 0, 0.006, -D / 2 + 0.125, zeb);
  }
  // ─────────────────────────── BALCÃO DE RECEPÇÃO ───────────────────────────
  function balcao(P, c) {
    const { K, W, H, D } = c, painel = K.madeira(0xcfb38a), tampo = K.pintado(0xf1f2f4), base = K.pintado(0x1f2937);
    const n = 7, R = W * 0.75, arco = 2 * Math.asin(Math.min(0.99, W / 2 / R)), seg = arco / n;
    for (let i = 0; i < n; i++) {   /* frente em arco (painéis) + tampo alto */
      const a = -arco / 2 + (i + 0.5) * seg, x = Math.sin(a) * R, z = Math.cos(a) * R - R + D / 2, lw = 2 * R * Math.sin(seg / 2) + 0.01, rebaixo = i === n - 1;
      const hh = rebaixo ? 0.9 : H;   /* trecho acessível a 0,90 m (NBR 9050) */
      P.caixa(lw, hh - 0.08, 0.05, x, (hh - 0.08) / 2 + 0.08, z, painel, { ry: a, tinta: true });
      P.caixa(lw, 0.04, 0.35, x, hh + 0.02, z - 0.12, tampo, { ry: a });
      P.caixa(lw, 0.08, 0.05, x, 0.04, z - 0.03, base, { ry: a });
    }
    P.caixa(W * 0.9, 0.035, 0.6, 0, 0.75, -D / 2 + 0.35, tampo);   /* área de trabalho (0,75 m) */
    P.caixa(W * 0.86, 0.73, 0.03, 0, 0.375, -D / 2 + 0.05, base);
    P.caixa(W * 0.3, 0.14, 0.01, 0, H - 0.3, D / 2 + 0.03, K.emissor(0x38bdf8, 0.8));   /* faixa de LED / logotipo */
  }
  // ─────────────────────────── PLACA DE SAÍDA ───────────────────────────
  const texSaida = (g, w, h) => {
    g.fillStyle = '#0a8f3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    g.beginPath(); g.arc(40, 22, 9, 0, TAU); g.fill();   /* pictograma: pessoa correndo + porta (NBR 13434-2, código S12) */
    g.lineWidth = 8; g.strokeStyle = '#fff'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(36, 36); g.lineTo(30, 62); g.lineTo(18, 74); g.moveTo(30, 62); g.lineTo(44, 74); g.moveTo(34, 42); g.lineTo(50, 52); g.moveTo(34, 42); g.lineTo(20, 48); g.stroke();
    g.fillRect(62, 14, 4, 64); g.font = 'bold 34px system-ui,sans-serif'; g.textAlign = 'left'; g.fillText('SAÍDA', 76, 60);
  };
  function placa(P, c, s) {
    const { K, W, H, D } = c;
    if (s.led) P.caixa(W, H, D, 0, H / 2, 0, K.plastico(0xf4f5f6), { r: 0.006 });
    else P.caixa(W, H, 0.003, 0, H / 2, 0, K.plastico(0xf2f6ec));
    P.plano(W * 0.92, H * 0.84, 0, H / 2, (s.led ? D / 2 : 0.0015) + 0.001, s.led ? K.emissor(0xffffff, 0.2) : K.textura('placa_saida_fl', texSaida, 192, 96, { emissive: 0x0a5a24, emissiveIntensity: 0.35 }));
    if (s.led) P.plano(W * 0.92, H * 0.84, 0, H / 2, D / 2 + 0.002, K.textura('placa_saida_led', texSaida, 192, 96, { emissive: 0xffffff, emissiveIntensity: 0.55 }));
  }

  // ─────────────────────────── registro ───────────────────────────
  const reg = (tipo, rotulo, cat, cor, svg, def) => {
    const m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: cat, especial: !!def.especial, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: cor }, icone: svg, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, cat);
    registrar(tipo, Object.assign({ rotulo }, def));
  };
  reg('maquina-tracao', 'Máquina de tração de elevador', 'estrutura', 0x1f6f5c, '<rect x="3" y="14" width="18" height="5"/><circle cx="8" cy="10" r="4"/><rect x="13" y="7" width="7" height="7"/>', { padrao: 'gearless', especial: true, modelos: {
    gearless: { rotulo: 'Máquina de tração gearless (motor síncrono de ímãs permanentes, polia Ø 640 mm, 5 cabos Ø 10 mm)', info: 'Para casa de máquinas na cobertura; 1000 kg, até 2,5 m/s', w: 1.3, d: 0.9, h: 1.05, depois: depoisMaquina, build: (P, c) => maquina(P, c, {}) },
    com_redutor: { rotulo: 'Máquina de tração com redutor coroa/sem-fim (motor de indução)', info: 'Elevadores antigos (até 1,75 m/s)', w: 1.5, d: 0.8, h: 1.0, depois: depoisMaquina, build: (P, c) => maquina(P, c, { redutor: true, cor: 0x2b4f7a }) },
  } });
  reg('quadro-comando-elevador', 'Quadro de comando do elevador (VVVF)', 'estrutura', 0xd6d9dd, '<rect x="6" y="3" width="12" height="18" rx="1"/><rect x="9" y="6" width="6" height="3"/><path d="M9 13h6M9 16h6"/>', { padrao: 'vvvf', especial: true, modelos: {
    vvvf: { rotulo: 'Quadro de comando com inversor de frequência (600 × 350 × 1800 mm)', info: 'Visor do andar e sentido da cabine', w: 0.6, d: 0.35, h: 1.8, depois: depoisQuadro, build: (P, c) => quadroComando(P, c) },
  } });
  reg('limitador-velocidade', 'Limitador de velocidade do elevador', 'estrutura', 0x3b4652, '<circle cx="12" cy="9" r="5"/><path d="M12 14v8M6 21h12"/>', { padrao: 'polia300', modelos: {
    polia300: { rotulo: 'Limitador de velocidade com polia Ø 300 mm e cabo Ø 6 mm', w: 0.42, d: 0.3, h: 0.55, depois: depoisMaquina, build: (P, c) => limitador(P, c) },
  } });
  reg('elevador-teclado', 'Teclado de despacho por destino (hall do elevador)', 'estrutura', 0xc7ccd1, '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M9 11h0M12 11h0M15 11h0M9 14h0M12 14h0M15 14h0M9 17h0M12 17h0M15 17h0"/><rect x="8" y="4" width="8" height="4"/>', { padrao: 'parede', semEmpilhar: true, modelos: {
    parede: { rotulo: 'Terminal de parede com visor e teclado numérico (centro a 1,10 m)', info: 'Digite o andar de destino: o visor mostra a cabine (A, B, C…)', w: 0.18, d: 0.04, h: 0.36, y0: 0.92, build: (P, c) => teclado(P, c, {}) },
    pedestal: { rotulo: 'Terminal em pedestal (totem) no hall', w: 0.22, d: 0.12, h: 1.3, y0: 0, build: (P, c) => teclado(P, c, { pedestal: true }) },
  } });
  reg('rampa-veicular', 'Rampa de garagem (veículos)', 'estrutura', 0x8e9296, '<path d="M3 19L21 7v12z"/><path d="M6 19l3-2M11 19l3-4M16 19l3-6"/>', { padrao: 'reta20', naoApoio: false, modelos: {
    reta20: { rotulo: 'Rampa reta de 20 % — 4,0 m de largura, 18 m de percurso, 3,6 m de desnível', info: 'Inclinação máxima de garagens: 20 %; mão única ≥ 3,0 m + 0,25 m de cada lado', w: 4.0, d: 18, h: 3.6, build: (P, c) => rampa(P, c) },
    reta12: { rotulo: 'Rampa reta de 12,5 % — 3,5 × 16 m, 2 m de desnível', w: 3.5, d: 16, h: 2, build: (P, c) => rampa(P, c) },
  } });
  reg('balcao-recepcao', 'Balcão de recepção', 'mobiliario', 0xcfb38a, '<path d="M3 18c4-6 14-6 18 0"/><path d="M3 18h18"/>', { padrao: 'arco300', modelos: {
    arco300: { rotulo: 'Balcão de recepção em arco 3,0 m (atendimento a 1,10 m, trecho acessível a 0,90 m)', info: 'NBR 9050: balcão acessível entre 0,75 e 0,90 m', w: 3.0, d: 1.0, h: 1.1, build: (P, c) => balcao(P, c) },
    arco200: { rotulo: 'Balcão de recepção em arco 2,0 m', w: 2.0, d: 0.9, h: 1.1, build: (P, c) => balcao(P, c) },
  } });
  reg('placa-saida', 'Placa de saída de emergência', 'estrutura', 0x0a8f3c, '<rect x="2" y="7" width="20" height="10" rx="1"/><path d="M6 15l2-6 3 3M14 9v6"/>', { padrao: 'fotoluminescente', semEmpilhar: true, modelos: {
    fotoluminescente: { rotulo: 'Placa fotoluminescente "SAÍDA" 30 × 15 cm (NBR 13434, código S12)', w: 0.3, d: 0.004, h: 0.15, y0: 2.15, build: (P, c) => placa(P, c, {}) },
    led: { rotulo: 'Bloco autônomo de LED "SAÍDA" (luz de emergência, 2 h de autonomia)', w: 0.34, d: 0.05, h: 0.18, y0: 2.2, build: (P, c) => placa(P, c, { led: true }) },
  } });

  /** Polias (máquina de tração e limitador): o controlador do prédio gira o sub-grupo 'polia' a ω = v / r (ver od-arranha-ceu.js). */
  function depoisMaquina(g, c) {
    if (c.wf) return; let polia = null; g.traverse((x) => { if (!polia && x.userData && x.userData.parte === 'polia') polia = x; });
    const eng = c.engine; if (!eng._odPolias) eng._odPolias = new Map(); if (polia) eng._odPolias.set(c.obj.id, { polia, g, obj: c.obj, raio: c.obj.tipo === 'limitador-velocidade' ? 0.15 : 0.32 });
  }

  /** Superfície da rampa para quem anda/dirige: altura = elevação + desnível × fração do percurso (sobe para +z local do objeto). */
  function ganchoRampa() {
    const M = window.Mapping; if (!M || !M.objectTopHeightAt || M._odRampa) return; M._odRampa = true;
    const orig = M.objectTopHeightAt.bind(M);
    M.objectTopHeightAt = function (o, x, y, alturaPiso, map) {
      if (!o || o.tipo !== 'rampa-veicular') return orig(o, x, y, alturaPiso, map);
      const D = Math.max(0.1, +o.profundidade || 18), Hh = +o.altura || 3.6, a = o.angulo || 0, cs = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = y - o.y;
      const ly = dx * sn + dy * cs; return (o.elevacao || 0) + Hh * Math.max(0, Math.min(1, (ly + D / 2) / D));
    };
  }
  ganchoRampa(); document.addEventListener('DOMContentLoaded', ganchoRampa);
  window.ODPredialEquip = { texTeclado, texSaida };
})();
