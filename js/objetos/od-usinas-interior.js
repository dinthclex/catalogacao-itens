/* =====================================================================================================================
 * js/objetos/od-usinas-interior.js — [232ª rodada, 12/10/2026] INTERIOR DAS USINAS + TURBINAS FUNCIONAIS (window.UsinasInterior).
 *
 * Pedido: "A hidrelétrica e as demais devem ter turbinas funcionais e estruturas internas também, com corredores, salas de operação, centrais
 * de controle, banheiros, toda a infraestrutura. Os modelos que você fez estão muito simples, sem muitos detalhes e estruturas do prédio internas."
 *
 * PRÉDIOS (cada usina declara os seus em layout().predios — coordenadas locais da usina):
 *   • 'controle'  — prédio de controle/administração: hall de entrada com recepção, CORREDOR central e salas dos dois lados, escolhidas
 *                   pela área disponível (programa de necessidades): SALA DE CONTROLE (consoles em U, cadeiras, videowall AO VIVO com o
 *                   diagrama unifilar e a geração de cada unidade), sala técnica (racks/SCADA, nobreak, ar de precisão), sala de painéis
 *                   e baterias (125 Vcc), oficina, banheiros masculino/feminino (boxes, vasos, mictórios, bancada com cubas e espelho),
 *                   sanitário PCD (barras de apoio), vestiário (armários, bancos, chuveiros), copa/refeitório, escritório de engenharia,
 *                   sala de reunião, enfermaria e almoxarifado. Forro com luminárias, placas nas portas, extintores, saída de emergência.
 *   • 'salao'     — casa de força / sala de máquinas com as TURBINAS FUNCIONAIS:
 *                     francis (hidrelétrica): poço de cada unidade sob o gerador — eixo, roda Francis (13 pás) girando com a geração,
 *                       PALHETAS DO DISTRIBUIDOR abrindo/fechando conforme a carga (0 % = fechadas), anel de regulação, caixa espiral,
 *                       tubo de sucção; guarda-corpos e escada de marinheiro;
 *                     gt (ciclo combinado): turbina a gás em corte — compressor de 14 estágios, câmaras de combustão, turbina de 4 estágios,
 *                       difusor de escape, filtro de ar, gerador e excitatriz; turbinas a vapor no mesmo salão;
 *                     st (carvão, nuclear, biomassa, geotérmica, heliotérmica): turbina a vapor AP/MP/BP sobre a mesa de concreto, carcaça
 *                       de BP aberta mostrando os estágios girando, tubulação de interligação, mancais, gerador e excitatriz.
 *                   Em todos: painéis de regulação/excitação por unidade, sala de comando local envidraçada, passarela no mezanino,
 *                   tubulações coloridas (água, óleo, ar), eletrocalhas, faixas de circulação, luminárias e extintores.
 *   • 'galeria'   — galeria das turbinas bulbo dentro da barragem maremotriz (bulbo em corte, gerador, rotor Kaplan de 4 pás girando no
 *                   sentido da maré, poço de acesso).
 *   • 'contencao' — prédio do reator (PWR): vaso de pressão com a tampa e os acionadores das barras de controle, geradores de vapor,
 *                   pressurizador, bombas de refrigeração (volantes girando), pernas quente/fria, piscina de recarga com o brilho azul
 *                   (Cherenkov), ponte rolante polar.
 *   • 'torre'     — base da torre do aerogerador: conversores, cubículo de média tensão, painel de controle AO VIVO (vento, rpm, kW),
 *                   escada com trava-quedas e elevador de serviço, cabos descendo em laço, plataformas nas flanges.
 * SOB DEMANDA: só o prédio onde a câmera ESTÁ é montado (OD.Pecas → 1 malha por material); ao sair, dispose. Fora, nada disso existe.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.Usinas) return;
  const OD = window.ObjDet, US = window.Usinas, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ───────────────────────────────── "quadro de referência": peças com origem/giro de um móvel ───────────────────────────────── */
  /** F(P, ox, oz, ry): mesma API básica de OD.Pecas, em coordenadas LOCAIS do móvel (x→direita, z→frente), girado ry em torno de y. */
  function F(P, ox, oz, ry) {
    const c = Math.cos(ry || 0), s = Math.sin(ry || 0), X = (x, z) => ox + x * c + z * s, Z = (x, z) => oz - x * s + z * c;
    const o = (opc) => Object.assign({}, opc || {}, { ry: (opc && opc.ry || 0) + (ry || 0) });
    return {
      P, K: P.K, T: P.T,
      caixa: (w, h, d, x, y, z, m, opc) => P.caixa(w, h, d, X(x, z), y, Z(x, z), m, o(opc)),
      cil: (rt, rb, h, x, y, z, m, opc) => P.cil(rt, rb, h, X(x, z), y, Z(x, z), m, o(opc)),
      deitX: (r, comp, x, y, z, m, opc) => P.cil(r, r, comp, X(x, z), y, Z(x, z), m, Object.assign(o(opc), { rz: Math.PI / 2 })),
      deitZ: (r, comp, x, y, z, m, opc) => P.cil(r, r, comp, X(x, z), y, Z(x, z), m, Object.assign({}, opc || {}, { rz: Math.PI / 2, ry: (ry || 0) + Math.PI / 2 })),
      esfera: (r, x, y, z, m, opc) => P.esfera(r, X(x, z), y, Z(x, z), m, o(opc)),
      plano: (w, h, x, y, z, m, opc) => P.add(new P.T.PlaneGeometry(w, h), m, X(x, z), y, Z(x, z), o(opc)),
      X, Z,
    };
  }
  const placaTex = (K, txt, fundo, cor) => K.textura('pl_' + txt + (fundo || ''), (g, W, H) => { g.fillStyle = fundo || '#1e3a5f'; g.fillRect(0, 0, W, H); g.fillStyle = cor || '#fff'; g.font = 'bold ' + Math.round(H * 0.46) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H / 2 + 2, W * 0.94); }, 512, 96);
  const ladrilho = (K, chave, c1, c2, n) => K.textura('lad_' + chave, (g, W, H) => { g.fillStyle = c1; g.fillRect(0, 0, W, H); g.strokeStyle = c2; g.lineWidth = 2; const p = W / (n || 8); for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * p, 0); g.lineTo(i * p, H); g.moveTo(0, i * p); g.lineTo(W, i * p); g.stroke(); } }, 256, 256);
  const texSCADA = (K, k) => K.textura('scada_' + k, (g, W, H) => {
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1f3a5a'; g.lineWidth = 1; for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const cores = ['#22c55e', '#38bdf8', '#f59e0b', '#f472b6']; for (let c = 0; c < 3; c++) { g.strokeStyle = cores[(c + k) % 4]; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 6) { const y = H * (0.3 + 0.18 * c) + Math.sin(x * 0.03 * (c + 1) + k) * 18 + Math.sin(x * 0.11 + c) * 6; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    g.fillStyle = '#e2e8f0'; g.font = '14px monospace'; g.fillText(['TENDÊNCIAS', 'ALARMES', 'UNIFILAR', 'MANCAIS'][k % 4], 8, 18);
    if (k % 4 === 1) { for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 ? '#e2e8f0' : '#f87171'; g.fillText('12:0' + i + '  UG' + (i % 4 + 1) + '  ' + ['TEMP. MANCAL OK', 'NÍVEL ÓLEO OK', 'VIBRAÇÃO ALTA', 'DISJ. FECHADO'][i % 4], 8, 44 + i * 18); } }
  }, 256, 160, { emissive: 0xffffff, emissiveIntensity: 0.0 });
  const telaMat = (K, k) => { const m = texSCADA(K, k); if (m.emissiveMap == null && m.map) { m.emissiveMap = m.map; m.emissive = new (window.THREE).Color(0xffffff); m.emissiveIntensity = 0.85; m.needsUpdate = true; } return m; };

  /* ───────────────────────────────── móveis e equipamentos ───────────────────────────────── */
  const MOV = {
    cadeira(f, x, z, cor) { const K = f.K, est = K.tecido(cor || 0x1f2937), pr = K.metal(0x374151, 0.4); f.caixa(0.5, 0.08, 0.48, x, 0.47, z, est); f.caixa(0.48, 0.55, 0.07, x, 0.82, z - 0.24, est); f.cil(0.03, 0.03, 0.4, x, 0.25, z, pr, { seg: 6 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; f.caixa(0.32, 0.03, 0.04, x + Math.cos(a) * 0.15, 0.05, z + Math.sin(a) * 0.15, pr, { ry: -a }); } },
    mesa(f, x, z, w, d, h, cor) { const K = f.K, tam = K.madeira(cor || 0xc7a27a, 'mdf'), pe = K.metal(0x4b5563, 0.4); f.caixa(w, 0.04, d, x, h, z, tam); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.caixa(0.05, h, 0.05, x + a * (w / 2 - 0.06), h / 2, z + b * (d / 2 - 0.06), pe)); },
    monitor(f, x, z, y, k, w) { const K = f.K; w = w || 0.56; f.caixa(w + 0.03, w * 0.6 + 0.03, 0.03, x, y, z, K.plastico ? K.plastico(0x111827) : K.pintado(0x111827)); f.plano(w, w * 0.6, x, y, z + 0.017, telaMat(K, k)); f.caixa(0.05, 0.2, 0.05, x, y - w * 0.3 - 0.1, z - 0.03, K.pintado(0x1f2937)); f.caixa(0.22, 0.015, 0.16, x, y - w * 0.3 - 0.2, z - 0.03, K.pintado(0x1f2937)); },
    estacao(f, x, z, k) { MOV.mesa(f, x, z, 1.4, 0.7, 0.74); MOV.monitor(f, x - 0.32, z - 0.2, 1.06, k); MOV.monitor(f, x + 0.32, z - 0.2, 1.06, k + 1); f.caixa(0.45, 0.02, 0.15, x, 0.77, z + 0.1, f.K.pintado(0x111827)); MOV.cadeira(f, x, z + 0.75); },
    console(f, x, z, n, k) {   /* console de operação: tampo inclinado + monitores em 2 alturas */
      const K = f.K, cz = K.pintado(0x334155), tp = K.pintado(0x1e293b), w = n * 0.75 + 0.4;
      f.caixa(w, 0.72, 0.6, x, 0.36, z, cz); f.caixa(w, 0.05, 0.9, x, 0.75, z + 0.05, tp); f.caixa(w, 0.5, 0.25, x, 1.0, z - 0.3, cz);
      for (let i = 0; i < n; i++) { const mx = x - w / 2 + 0.55 + i * 0.75; MOV.monitor(f, mx, z - 0.25, 1.14, k + i, 0.6); MOV.monitor(f, mx, z - 0.33, 1.58, k + i + 2, 0.6); f.caixa(0.42, 0.02, 0.14, mx, 0.79, z + 0.2, K.pintado(0x111827)); }
      f.caixa(0.09, 0.06, 0.09, x + w / 2 - 0.2, 0.81, z + 0.25, K.emissor(0xef4444, 1.2));   /* botão de emergência */
      for (let i = 0; i < Math.max(1, Math.round(n / 2)); i++) MOV.cadeira(f, x - w / 4 + i * (w / 2), z + 0.9, 0x111827);
    },
    armario(f, x, z, w, h, d, cor, led) {   /* painel elétrico / regulador: porta com instrumentos e LEDs */
      const K = f.K; f.caixa(w, h, d, x, h / 2, z, K.pintado(cor || 0xd1d5db)); f.caixa(w * 0.88, h * 0.82, 0.02, x, h * 0.5, z + d / 2 + 0.005, K.pintado(0xc4c8cc));
      f.plano(w * 0.5, w * 0.3, x, h * 0.72, z + d / 2 + 0.02, telaMat(K, 2)); for (let i = 0; i < 4; i++) f.caixa(0.04, 0.04, 0.02, x - w * 0.3 + i * w * 0.2, h * 0.52, z + d / 2 + 0.02, K.led(i === 3 ? 0xef4444 : i === 2 ? 0xfacc15 : 0x22c55e));
      if (led !== false) f.caixa(0.12, 0.12, 0.03, x + w * 0.3, h * 0.35, z + d / 2 + 0.02, K.pintado(0x111827));
    },
    rack(f, x, z) { const K = f.K, cx = K.pintado(0x111827); f.caixa(0.6, 2.0, 1.0, x, 1.0, z, cx); const leds = K.textura('rackled', (g, W, H) => { g.fillStyle = '#0b0f14'; g.fillRect(0, 0, W, H); for (let y = 6; y < H; y += 10) { g.fillStyle = '#1f2937'; g.fillRect(6, y, W - 12, 7); for (let x = 12; x < W - 12; x += 9) { g.fillStyle = Math.random() < 0.5 ? '#22c55e' : Math.random() < 0.5 ? '#38bdf8' : '#1f2937'; g.fillRect(x, y + 2, 3, 3); } } }, 64, 256, { emissive: 0x335533, emissiveIntensity: 0.6 }); f.plano(0.52, 1.85, x, 1.0, z + 0.505, leds); },
    bateria(f, x, z, w) { const K = f.K; f.caixa(w, 1.5, 0.7, x, 0.75, z, K.metal(0x6b7280, 0.5)); for (let r = 0; r < 3; r++) for (let i = 0; i < Math.floor(w / 0.32); i++) { f.caixa(0.26, 0.32, 0.5, x - w / 2 + 0.2 + i * 0.32, 0.25 + r * 0.48, z, K.pintado(0x1f2937)); f.caixa(0.05, 0.03, 0.05, x - w / 2 + 0.14 + i * 0.32, 0.43 + r * 0.48, z, K.pintado(0xdc2626)); } },
    vaso(f, x, z) { const K = f.K, lo = K.pintado(0xf8fafc); f.cil(0.19, 0.15, 0.4, x, 0.2, z + 0.05, lo, { seg: 14 }); f.caixa(0.4, 0.06, 0.48, x, 0.42, z + 0.04, lo); f.caixa(0.38, 0.36, 0.17, x, 0.62, z - 0.2, lo); },
    mictorio(f, x, z) { const K = f.K; f.caixa(0.36, 0.6, 0.3, x, 0.95, z, K.pintado(0xf8fafc)); f.caixa(0.03, 0.03, 0.3, x, 1.3, z, K.cromo()); },
    bancadaPia(f, x, z, w, n) { const K = f.K; f.caixa(w, 0.05, 0.55, x, 0.85, z, K.pintado(0x334155)); f.caixa(w, 0.15, 0.03, x, 0.75, z + 0.27, K.pintado(0x334155)); for (let i = 0; i < n; i++) { const cx = x - w / 2 + (i + 0.5) * w / n; f.cil(0.18, 0.15, 0.06, cx, 0.86, z + 0.02, K.pintado(0xf1f5f9), { seg: 16 }); f.cil(0.015, 0.015, 0.22, cx, 0.97, z - 0.2, K.cromo(), { seg: 6 }); f.caixa(0.02, 0.02, 0.14, cx, 1.07, z - 0.14, K.cromo()); } f.caixa(w, 0.9, 0.02, x, 1.6, z - 0.27, K.cromo()); },
    box(f, x, z, w, d) { const K = f.K, dv = K.pintado(0x94a3b8); f.caixa(0.03, 1.9, d, x - w / 2, 1.1, z, dv); f.caixa(0.03, 1.9, d, x + w / 2, 1.1, z, dv); f.caixa(w * 0.7, 1.9, 0.03, x - w * 0.15, 1.1, z + d / 2, dv); MOV.vaso(f, x, z - d * 0.25); },
    armarios(f, x, z, n) { const K = f.K, lk = K.textura('locker', (g, W, H) => { g.fillStyle = '#64748b'; g.fillRect(0, 0, W, H); g.strokeStyle = '#334155'; g.lineWidth = 3; g.strokeRect(2, 2, W - 4, H - 4); for (let y = 20; y < 60; y += 6) { g.beginPath(); g.moveTo(W * 0.3, y); g.lineTo(W * 0.7, y); g.stroke(); } g.fillStyle = '#cbd5e1'; g.fillRect(W * 0.75, H * 0.5, 6, 18); }, 64, 256); for (let i = 0; i < n; i++) { f.caixa(0.4, 1.9, 0.5, x - (n - 1) * 0.2 + i * 0.4, 0.95, z, K.pintado(0x64748b)); f.plano(0.38, 1.86, x - (n - 1) * 0.2 + i * 0.4, 0.95, z + 0.255, lk); } },
    banco(f, x, z, w) { const K = f.K; f.caixa(w, 0.05, 0.35, x, 0.45, z, K.madeira(0xb08960)); f.caixa(0.05, 0.43, 0.3, x - w / 2 + 0.2, 0.22, z, K.metal(0x6b7280)); f.caixa(0.05, 0.43, 0.3, x + w / 2 - 0.2, 0.22, z, K.metal(0x6b7280)); },
    chuveiro(f, x, z) { const K = f.K; f.caixa(0.9, 0.05, 0.9, x, 0.03, z, K.pintado(0xe2e8f0)); f.caixa(0.02, 2.0, 0.9, x + 0.45, 1.0, z, K.vidro(0xbfdbfe, 0.3)); f.cil(0.015, 0.015, 0.4, x, 2.05, z - 0.25, K.cromo(), { seg: 6 }); f.cil(0.09, 0.09, 0.02, x, 2.0, z - 0.1, K.cromo(), { seg: 12 }); },
    geladeira(f, x, z) { const K = f.K; f.caixa(0.7, 1.8, 0.7, x, 0.9, z, K.pintado(0xe5e7eb)); f.caixa(0.03, 0.6, 0.03, x + 0.28, 1.2, z + 0.36, K.cromo()); f.caixa(0.69, 0.01, 0.01, x, 1.2, z + 0.355, K.pintado(0x9ca3af)); },
    bancadaCopa(f, x, z, w) { const K = f.K; f.caixa(w, 0.9, 0.6, x, 0.45, z, K.madeira(0xe7e5e4, 'mdf')); f.caixa(w, 0.04, 0.62, x, 0.92, z, K.pintado(0x1f2937)); f.cil(0.22, 0.18, 0.04, x - w * 0.25, 0.93, z, K.cromo(), { seg: 16 }); f.caixa(0.5, 0.3, 0.38, x + w * 0.2, 1.1, z - 0.05, K.pintado(0x111827)); f.caixa(0.25, 0.35, 0.3, x + w * 0.42, 1.12, z - 0.05, K.pintado(0x7f1d1d)); f.caixa(w, 0.6, 0.35, x, 1.9, z - 0.12, K.madeira(0xe7e5e4, 'mdf')); },
    mesaRefeicao(f, x, z) { MOV.mesa(f, x, z, 1.2, 0.8, 0.75, 0xf1f5f9); [[-0.35, 0.6], [0.35, 0.6]].forEach(([dx, dz]) => { MOV.cadeiraFixa(f, x + dx, z + dz, 0); MOV.cadeiraFixa(f, x + dx, z - dz, Math.PI); }); },
    cadeiraFixa(f, x, z, ry) { const K = f.K, g = F(f.P, f.X(x, z), f.Z(x, z), ry), c = K.pintado(0xdc2626), p = K.metal(0x4b5563); g.caixa(0.42, 0.04, 0.42, 0, 0.45, 0, c); g.caixa(0.42, 0.4, 0.04, 0, 0.68, 0.2, c); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.caixa(0.03, 0.45, 0.03, a * 0.18, 0.22, b * 0.18, p)); },
    prateleira(f, x, z, w) { const K = f.K, aco = K.pintado(0x1d4ed8), cx = K.pintado(0xc8a874); [-w / 2, w / 2].forEach((dx) => f.caixa(0.06, 2.2, 0.6, x + dx, 1.1, z, aco)); for (let k = 0; k < 4; k++) { f.caixa(w, 0.04, 0.6, x, 0.3 + k * 0.6, z, K.pintado(0xf97316)); for (let i = 0; i < Math.floor(w / 0.45); i++) f.caixa(0.38, 0.3, 0.42, x - w / 2 + 0.3 + i * 0.45, 0.47 + k * 0.6, z, cx); } },
    oficina(f, x, z) { const K = f.K; f.caixa(2.2, 0.06, 0.8, x, 0.9, z, K.madeira(0x8a5a33)); f.caixa(2.2, 0.85, 0.75, x, 0.43, z, K.pintado(0x475569)); f.caixa(0.25, 0.2, 0.15, x + 0.8, 1.0, z, K.pintado(0x1f2937)); f.caixa(2.2, 1.0, 0.03, x, 1.6, z - 0.4, K.textura('ferram', (g, W, H) => { g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, W, H); g.fillStyle = '#6b7280'; for (let i = 0; i < 40; i++) g.fillRect((i * 37) % W, (i * 53) % H, 4, 3); g.fillStyle = '#334155'; for (let i = 0; i < 14; i++) g.fillRect(14 + i * 34, 30 + (i % 3) * 30, 8, 40); }, 512, 256)); f.caixa(0.6, 1.2, 0.5, x - 1.6, 0.6, z, K.pintado(0xdc2626)); },
    maca(f, x, z) { const K = f.K; f.caixa(0.7, 0.1, 1.9, x, 0.7, z, K.pintado(0xe2e8f0)); f.caixa(0.7, 0.04, 1.9, x, 0.77, z, K.tecido(0x60a5fa)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.caixa(0.04, 0.65, 0.04, x + a * 0.3, 0.33, z + b * 0.85, K.cromo())); },
    extintor(f, x, z) { const K = f.K; f.cil(0.08, 0.08, 0.5, x, 0.55, z, K.pintado(0xdc2626), { seg: 10 }); f.cil(0.03, 0.03, 0.08, x, 0.84, z, K.pintado(0x111827), { seg: 6 }); f.plano(0.25, 0.3, x, 1.4, z + 0.005, placaTex(K, '🧯 EXTINTOR', '#b91c1c')); },
    planta(f, x, z) { const K = f.K; f.cil(0.22, 0.17, 0.4, x, 0.2, z, K.pintado(0x78716c), { seg: 12 }); f.esfera(0.38, x, 0.75, z, K.planta(0x2f7d32), { seg: 10, segV: 8 }); },
    luminaria(f, x, z, y) { f.caixa(0.6, 0.03, 0.6, x, y - 0.015, z, f.K.emissor(0xfffbea, 1.0)); },
    sofa(f, x, z, w) { const K = f.K, t = K.tecido(0x334155); f.caixa(w, 0.42, 0.8, x, 0.21, z, t); f.caixa(w, 0.45, 0.18, x, 0.6, z - 0.31, t); f.caixa(0.16, 0.25, 0.8, x - w / 2 + 0.08, 0.55, z, t); f.caixa(0.16, 0.25, 0.8, x + w / 2 - 0.08, 0.55, z, t); },
  };

  /* ───────────────────────────────── paredes internas ───────────────────────────────── */
  /** parede reta axial com 1 porta (centro da porta, largura) — devolve nada; espessura 0,12 m, altura h. */
  function divisoria(P, mat, eixo, a, b, fixo, h, porta, vidro) {
    if (_col) { const y = _col.y, add = (c0, c1) => { if (c1 - c0 > 0.05) _col.paredes.push(eixo === 'x' ? [c0, fixo, c1, fixo, y, y + h, 0.12] : [fixo, c0, fixo, c1, y, y + h, 0.12]); }, l0 = Math.min(a, b), l1 = Math.max(a, b); if (porta) { add(l0, porta.c - porta.w / 2); add(porta.c + porta.w / 2, l1); } else add(l0, l1); }   /* [233ª] colisão */
    const lo = Math.min(a, b), hi = Math.max(a, b), seg = (c0, c1, y0, hh, m) => { if (c1 - c0 < 0.02 || hh < 0.02) return; if (eixo === 'x') P.caixa(c1 - c0, hh, 0.12, (c0 + c1) / 2, y0 + hh / 2, fixo, m); else P.caixa(0.12, hh, c1 - c0, fixo, y0 + hh / 2, (c0 + c1) / 2, m); };
    if (!porta) { if (vidro) { seg(lo, hi, 0, 1.0, mat); seg(lo, hi, 1.0, h - 1.4, vidro); seg(lo, hi, h - 0.4, 0.4, mat); } else seg(lo, hi, 0, h, mat); return; }
    const p0 = porta.c - porta.w / 2, p1 = porta.c + porta.w / 2;
    if (vidro) { seg(lo, p0, 0, 1.0, mat); seg(lo, p0, 1.0, h - 1.4, vidro); seg(lo, p0, h - 0.4, 0.4, mat); seg(p1, hi, 0, 1.0, mat); seg(p1, hi, 1.0, h - 1.4, vidro); seg(p1, hi, h - 0.4, 0.4, mat); }
    else { seg(lo, p0, 0, h, mat); seg(p1, hi, 0, h, mat); }
    seg(p0, p1, 2.15, h - 2.15, mat);
  }

  /* ═════════════════════════════════ PRÉDIO DE CONTROLE ═════════════════════════════════ */
  const ROT = { controle: 'SALA DE CONTROLE', tecnica: 'SALA TÉCNICA / SCADA', paineis: 'PAINÉIS E BATERIAS', oficina: 'OFICINA', banM: 'SANITÁRIO MASC.', banF: 'SANITÁRIO FEM.', pcd: 'SANITÁRIO PCD', vest: 'VESTIÁRIO', copa: 'COPA / REFEITÓRIO', escr: 'ENGENHARIA', reun: 'REUNIÃO', enf: 'ENFERMARIA', almox: 'ALMOXARIFADO' };
  const MIN = { controle: 9, tecnica: 3.6, paineis: 4, oficina: 5, banM: 3, banF: 3, pcd: 1.9, vest: 3.6, copa: 4.2, escr: 4.2, reun: 4, enf: 3, almox: 3 };
  /** Programa de necessidades que cabe no comprimento disponível de cada lado (prioridade + mínimos), depois espalha a sobra. */
  const FILA_N = ['controle', 'tecnica', 'paineis', 'oficina'], FILA_S = ['banM', 'banF', 'copa', 'escr', 'vest', 'pcd', 'reun', 'enf', 'almox'];
  const encaixar = (fila, Lr) => { const out = []; let soma = 0; for (let i = 0; i < fila.length;) { const k = fila[i]; if (soma + MIN[k] <= Lr) { out.push(k); soma += MIN[k]; fila.splice(i, 1); } else i++; } return out; };
  const espalhar = (ks, Lr) => { if (!ks.length) return []; const soma = ks.reduce((a, k) => a + MIN[k], 0), ex = (Lr - soma) / ks.length, rs = ks.map((k) => ({ k, w: MIN[k] + ex * (k === 'controle' ? 3 : 1) })), t = rs.reduce((a, r) => a + r.w, 0); return rs.map((r) => ({ k: r.k, w: r.w * Lr / t })); };
  function programa(Lr) { return { norte: espalhar(encaixar(FILA_N.slice(), Lr), Lr), sul: espalhar(encaixar(FILA_S.slice(), Lr), Lr) }; }
  /** [233ª] Programa distribuído em N pavimentos: térreo primeiro (sala de controle, sanitários, copa…), o que não coube sobe; pavimento sem sala
   *  de um lado recebe escritório. */
  function programaAndares(Lr, n) {
    const fn = FILA_N.slice(), fs = FILA_S.slice(), out = [];
    for (let f = 0; f < n; f++) { let a = encaixar(fn, Lr), b = encaixar(fs, Lr); if (!a.length) a = encaixar(['escr', 'reun'], Lr); if (!b.length) b = encaixar(f % 2 ? ['banM', 'banF', 'escr'] : ['escr', 'almox'], Lr); out.push({ norte: espalhar(a, Lr), sul: espalhar(b, Lr) }); }
    return out;
  }
  let _col = null;   /* coletor das paredes internas (colisão) do pavimento em montagem: { paredes, y } */
  function construirControle(R, z0, ctx) {
    const T = R.T, K = R.K, { x, z, w, d } = z0, nF = z0.andares || 1, PE = 4.0, h = 3.2, xo = x - w / 2 + 0.13, xl = x + w / 2 - 0.13, zN = z + d / 2 - 0.13, zS = z - d / 2 + 0.13, cw = 2.2, lobby = Math.min(6, w * 0.22);
    const xe = x + w / 2 - 4.4, alv = K.pintado(0xf1efe9), vid = K.vidro(0xa5c8dc, 0.32), xr0 = xo + lobby, Lr = Math.max(4, xe - xr0), progs = programaAndares(Lr, nF);
    const g = new T.Group(), paredes = [];
    for (let f = 0; f < nF; f++) {
      const P = new OD.Pecas(T, K), prog = progs[f]; _col = { paredes, y: f * PE };
      /* piso (laje nos pavimentos de cima, com o vão da escada), forro com luminárias */
      if (f === 0) P.add(new T.PlaneGeometry(w - 0.26, d - 0.26).rotateX(-Math.PI / 2), ladrilho(K, 'gran', '#d6d3d1', '#a8a29e', 6), x, 0.06, z);
      else { P.caixa(xe - xo + 0.13, 0.2, d - 0.26, (xo - 0.13 + xe) / 2, -0.04, z, K.pintado(0xa8a29e)); P.add(new T.PlaneGeometry(xe - xo, d - 0.26).rotateX(-Math.PI / 2), ladrilho(K, 'gran', '#d6d3d1', '#a8a29e', 6), (xo + xe) / 2, 0.065, z); [zN - 0.75, zS + 0.75].forEach((zz) => P.caixa(4.4, 0.2, 1.5, xe + 2.2, -0.04, zz, K.pintado(0xa8a29e))); }
      P.add(new T.PlaneGeometry(xe - xo, d - 0.26).rotateX(Math.PI / 2), ladrilho(K, 'forro', '#f8fafc', '#cbd5e1', 10), (xo + xe) / 2, h, z);
      for (let xx = xo + 1.2; xx < xe - 0.6; xx += 3) MOV.luminaria(F(P, 0, 0, 0), xx, z, h);
      const lado = (lista, sul) => {
        let cur = xr0; const z1 = sul ? z - cw / 2 : z + cw / 2, z2 = sul ? zS : zN, zm = (z1 + z2) / 2, dd = Math.abs(z2 - z1);
        lista.forEach((r, i) => {
          const a = cur, b = cur + r.w; cur = b; const pc = { c: Math.min(b - 0.7, a + 1.1), w: 0.9 };
          divisoria(P, alv, 'x', a, b, z1, h, pc, r.k === 'controle' ? vid : null);
          divisoria(P, alv, 'z', z1, z2, b, h);
          P.caixa(0.04, 2.1, 0.88, pc.c - 0.45 + 0.02, 1.05, z1 + (sul ? -0.46 : 0.46), K.madeira(0x9a6b45));
          P.add(new T.PlaneGeometry(1.5, 0.28), placaTex(K, ROT[r.k], '#1e3a5f'), pc.c, 2.42, z1 + (sul ? 0.07 : -0.07), { ry: sul ? 0 : Math.PI });
          mobiliar(P, K, r.k, a, b, z1, z2, zm, dd, sul, R, ctx);
        });
      };
      lado(prog.norte, false); lado(prog.sul, true);
      divisoria(P, alv, 'z', z + cw / 2, zN, xr0, h); divisoria(P, alv, 'z', zS, z - cw / 2, xr0, h);
      /* caixa da escada (fim leste): parede com a porta do corredor, lances retos alternados, patamares e corrimãos */
      divisoria(P, alv, 'z', zS, zN, xe, PE - 0.05, { c: z, w: 1.2 });
      if (f < nF - 1) { const lx = f % 2 === 0 ? xl - 3.2 + 0.13 : xl - 1.2 + 0.13, z0s = f % 2 === 0 ? zS + 1.5 : zN - 1.5, z1s = f % 2 === 0 ? zN - 1.5 : zS + 1.5, n = 22; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, zz = z0s + (z1s - z0s) * t; P.caixa(1.3, 0.06, Math.abs(z1s - z0s) / n + 0.02, lx, (k + 1) * PE / n - 0.03, zz, K.pintado(0x9ca3af)); P.caixa(1.3, (k + 1) * PE / n, 0.04, lx, (k + 1) * PE / n / 2, zz + (z1s - z0s) / n / 2, K.pintado(0x6b7280)); } [-0.68, 0.68].forEach((dx) => P.tubo([[lx + dx, 0.95, z0s], [lx + dx, PE + 0.95, z1s]], 0.025, K.metal(0xcbd5e1, 0.3), { seg: 6 })); }
      P.add(new T.PlaneGeometry(1.1, 0.28), placaTex(K, '🪜 ESCADA — ' + (f === 0 ? 'TÉRREO' : f + 'º PAV.'), '#334155'), xe - 0.08, 2.45, z + 1.2, { ry: -Math.PI / 2 });
      if (f === 0) {
        const f0 = F(P, 0, 0, 0); f0.caixa(1.8, 1.05, 0.6, xo + lobby * 0.5, 0.52, zN - 1.0, K.madeira(0x7c5a3a)); f0.caixa(1.9, 0.04, 0.7, xo + lobby * 0.5, 1.07, zN - 1.0, K.pintado(0xe7e5e4)); MOV.monitor(f0, xo + lobby * 0.5, zN - 0.85, 1.32, 1);
        MOV.sofa(F(P, xo + lobby * 0.45, zS + 0.6, 0), 0, 0, 2.0); MOV.planta(f0, xo + 0.5, zS + 0.5); MOV.planta(f0, xr0 - 0.5, zN - 0.4);
        P.add(new T.PlaneGeometry(1.6, 1.0), K.textura('avisosTex', (gg, W, H) => { gg.fillStyle = '#7c2d12'; gg.fillRect(0, 0, W, H); gg.fillStyle = '#fef3c7'; gg.fillRect(8, 8, W - 16, H - 16); gg.fillStyle = '#111'; gg.font = 'bold 22px sans-serif'; gg.fillText('SEGURANÇA EM 1º LUGAR', 20, 40); gg.font = '16px sans-serif'; ['Dias sem acidentes: 412', 'Uso obrigatório de EPI', 'Permissão de trabalho (PT)', 'Bloqueio e etiquetagem (LOTO)'].forEach((t, i) => gg.fillText('• ' + t, 24, 80 + i * 28)); }, 384, 240), xr0 - 0.08, 1.6, z + 0.2, { ry: -Math.PI / 2 });
      } else { MOV.sofa(F(P, xo + lobby * 0.45, zS + 0.6, 0), 0, 0, 2.0); MOV.planta(F(P, 0, 0, 0), xo + 0.5, zN - 0.5); MOV.estacao(F(P, xo + lobby * 0.5, zN - 1.2, Math.PI), 0, 0, f); }
      for (let xx = xr0 + 4; xx < xe - 1; xx += 9) MOV.extintor(F(P, xx, z - cw / 2 + 0.12, 0), 0, 0);
      P.add(new T.PlaneGeometry(0.9, 0.3), placaTex(K, '🚪 SAÍDA', '#047857'), xe - 0.08, 2.45, z - 1.2, { ry: -Math.PI / 2 });
      P.caixa(0.4, 1.0, 0.35, xe - 0.3, 0.5, z + cw / 2 - 0.3, K.metal(0xd1d5db, 0.3));
      const gf = new T.Group(); P.finalizar(gf); gf.position.y = f * PE; g.add(gf);
    }
    _col = null;
    return { g, paredes };
  }
  /** Mobília de cada sala (a, b: limites em x; z1 = parede do corredor; z2 = parede externa). */
  function mobiliar(P, K, k, a, b, z1, z2, zm, dd, sul, R, ctx) {
    const s = sul ? -1 : 1, cx = (a + b) / 2, w = b - a, fz = (t) => z1 + s * t, ry = sul ? 0 : Math.PI, f = F(P, 0, 0, 0);   /* frente dos móveis voltada para o corredor */
    const piso = (tex) => P.add(new (T_().PlaneGeometry)(w - 0.12, dd - 0.12).rotateX(-Math.PI / 2), tex, cx, 0.065, zm);
    if (k === 'controle') {
      piso(ladrilho(K, 'elev', '#9ca3af', '#6b7280', 4));   /* piso elevado */
      /* videowall na parede lateral (b) + consoles em 2 fileiras voltados para ele + mesa do supervisor */
      const vw = Math.min(dd - 1.2, 5.6), vh = vw * 0.42; P.caixa(0.15, vh + 0.2, vw + 0.2, b - 0.14, 1.0 + vh / 2, zm, K.pintado(0x111827));
      P.add(new (T_().PlaneGeometry)(vw, vh), ctx.telaMat, b - 0.24, 1.0 + vh / 2, zm, { ry: -Math.PI / 2 });
      const nC = Math.max(2, Math.min(4, Math.floor((dd - 1) / 1.9)));
      [w * 0.55, w * 0.3].forEach((dx, fil) => { if (dx < 2) return; for (let i = 0; i < Math.max(1, Math.floor(dd / 3.4)); i++) { const zz = z1 + s * (1.5 + i * 3.1); if (Math.abs(zz - z1) > dd - 0.8) continue; MOV.console(F(P, b - dx, zz, -Math.PI / 2), 0, 0, Math.min(nC, 3), fil * 3 + i); } });
      if (w > 7) MOV.estacao(F(P, a + 1.2, zm, Math.PI / 2), 0, 0, 3);
      P.add(new (T_().PlaneGeometry)(0.5, 0.5), K.textura('relogioTex', (g, W, H) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 2, 0, TAU); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 4; g.stroke(); for (let i = 0; i < 12; i++) { const a2 = i / 12 * TAU; g.fillRect(W / 2 + Math.cos(a2) * 50 - 2, H / 2 + Math.sin(a2) * 50 - 2, 4, 4); } g.lineWidth = 5; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2, 24); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + 34, H / 2); g.stroke(); }, 128, 128), b - 0.22, 2.75, zm + vw / 2 + 0.6, { ry: -Math.PI / 2 });
    } else if (k === 'tecnica') {
      piso(ladrilho(K, 'elev', '#9ca3af', '#6b7280', 4)); const n = Math.max(1, Math.floor((w - 1.2) / 0.62));
      for (let i = 0; i < n; i++) MOV.rack(F(P, a + 0.7 + i * 0.62, fz(dd * 0.45), ry), 0, 0);
      MOV.armario(F(P, b - 0.6, fz(dd - 0.45), ry), 0, 0, 0.9, 1.9, 0.8, 0x334155); f.caixa(0.8, 1.9, 0.6, a + 0.5, 0.95, fz(dd - 0.4), K.pintado(0xe5e7eb));   /* nobreak + ar de precisão */
    } else if (k === 'paineis') {
      piso(ladrilho(K, 'epoxi', '#a3a3a3', '#8b8b8b', 2)); const n = Math.max(1, Math.floor((w - 0.8) / 0.82));
      for (let i = 0; i < n; i++) MOV.armario(F(P, a + 0.6 + i * 0.82, fz(dd * 0.35), ry), 0, 0, 0.8, 2.2, 0.6, 0xd1d5db);
      MOV.bateria(F(P, cx, fz(dd - 0.6), ry), 0, 0, Math.min(w - 1, 4));
    } else if (k === 'oficina') { piso(ladrilho(K, 'epoxi', '#a3a3a3', '#8b8b8b', 2)); MOV.oficina(F(P, cx, fz(dd - 0.6), ry), 0, 0); MOV.prateleira(F(P, a + 1.0, fz(dd * 0.4), ry + Math.PI / 2), 0, 0, 1.6); }
    else if (k === 'banM' || k === 'banF') {
      piso(ladrilho(K, 'cer', '#e2e8f0', '#94a3b8', 8)); const nb = Math.max(1, Math.floor((w - 0.3) / 1.0));
      for (let i = 0; i < nb; i++) MOV.box(F(P, a + 0.55 + i * 1.0, fz(dd - 0.85), ry), 0, 0, 1.0, 1.6);
      MOV.bancadaPia(F(P, cx, fz(0.55), ry + Math.PI), 0, 0, Math.min(w - 1.4, 2.4), 2);
      if (k === 'banM') for (let i = 0; i < 2; i++) MOV.mictorio(F(P, a + 0.14, fz(1.9 + i * 0.7), ry + Math.PI / 2 * s), 0, 0);
    } else if (k === 'pcd') { piso(ladrilho(K, 'cer', '#e2e8f0', '#94a3b8', 8)); MOV.vaso(F(P, cx, fz(dd - 0.5), ry), 0, 0); f.caixa(0.8, 0.04, 0.04, cx + 0.5, 0.75, fz(dd - 0.4), K.cromo()); f.caixa(0.04, 0.04, 0.8, b - 0.2, 0.75, fz(dd - 0.8), K.cromo()); MOV.bancadaPia(F(P, cx, fz(0.5), ry + Math.PI), 0, 0, 0.8, 1); P.add(new (T_().PlaneGeometry)(0.3, 0.3), placaTex(K, '♿', '#1d4ed8'), cx, 1.6, fz(dd - 0.08), { ry: sul ? 0 : Math.PI }); }
    else if (k === 'vest') { piso(ladrilho(K, 'cer', '#e2e8f0', '#94a3b8', 8)); MOV.armarios(F(P, cx, fz(dd - 0.3), ry), 0, 0, Math.max(2, Math.floor((w - 0.4) / 0.4))); MOV.banco(F(P, cx, fz(dd * 0.55), ry), 0, 0, Math.min(w - 1, 2.4)); MOV.chuveiro(F(P, a + 0.6, fz(0.9), ry), 0, 0); if (w > 3) MOV.chuveiro(F(P, a + 1.6, fz(0.9), ry), 0, 0); }
    else if (k === 'copa') { piso(ladrilho(K, 'cer2', '#f5f5f4', '#d6d3d1', 6)); MOV.bancadaCopa(F(P, cx, fz(dd - 0.35), ry), 0, 0, Math.min(w - 1.2, 3)); MOV.geladeira(F(P, b - 0.5, fz(dd - 0.4), ry), 0, 0); const nm = Math.max(1, Math.floor((w - 0.6) / 2.2)); for (let i = 0; i < nm; i++) MOV.mesaRefeicao(F(P, a + 1.2 + i * 2.2, fz(dd * 0.45), 0), 0, 0); }
    else if (k === 'escr') { piso(K.tecido(0x475569)); const nm = Math.max(1, Math.floor((w - 0.6) / 1.8)); for (let i = 0; i < nm; i++) MOV.estacao(F(P, a + 1.0 + i * 1.8, fz(dd * 0.55), ry), 0, 0, i); MOV.prateleira(F(P, b - 0.4, fz(dd - 0.5), ry - Math.PI / 2 * s), 0, 0, 0.9); }
    else if (k === 'reun') { piso(K.tecido(0x334155)); MOV.mesa(f, cx, zm, Math.min(w - 1.6, 3.2), 1.1, 0.75, 0x6b4f35); const n = Math.max(2, Math.floor(Math.min(w - 1.6, 3.2) / 0.8)); for (let i = 0; i < n; i++) { const xx = cx - (n - 1) * 0.4 + i * 0.8; MOV.cadeira(F(P, xx, zm - 0.85, 0), 0, 0); MOV.cadeira(F(P, xx, zm + 0.85, Math.PI), 0, 0); } f.caixa(1.6, 0.92, 0.05, cx, 1.6, fz(dd - 0.1), K.pintado(0x111827)); f.caixa(1.5, 0.84, 0.01, cx, 1.6, fz(dd - 0.13), K.pintado(0xf8fafc)); }
    else if (k === 'enf') { piso(ladrilho(K, 'cer', '#e2e8f0', '#94a3b8', 8)); MOV.maca(F(P, a + 0.7, fz(dd * 0.55), 0), 0, 0); MOV.armario(F(P, b - 0.5, fz(dd - 0.35), ry), 0, 0, 0.8, 1.8, 0.4, 0xf8fafc, false); MOV.estacao(F(P, cx + 0.3, fz(1.0), ry + Math.PI), 0, 0, 2); }
    else if (k === 'almox') { piso(ladrilho(K, 'epoxi', '#a3a3a3', '#8b8b8b', 2)); const n = Math.max(1, Math.floor((dd - 1) / 1.4)); for (let i = 0; i < n; i++) MOV.prateleira(F(P, cx, fz(1.0 + i * 1.4), ry), 0, 0, Math.min(w - 0.8, 2.6)); }
    for (let xx = a + 1.2; xx < b - 0.6; xx += 2.4) for (let zz = 1.2; zz < dd - 0.4; zz += 2.4) MOV.luminaria(f, xx, fz(zz), 3.2);
  }
  const T_ = () => window.THREE;

  /* ═════════════════════════════════ CASA DE FORÇA / SALA DE MÁQUINAS ═════════════════════════════════ */
  function comumSalao(P, K, z0, R) {
    const T = R.T, { x, z, w, d, h } = z0, xo = x - w / 2, xl = x + w / 2, zt = z - d / 2, zf = z + d / 2, f = F(P, 0, 0, 0);
    /* faixas de circulação (amarelas) */
    const fx = K.pintado(0xfacc15); [z - d * 0.32, z + d * 0.32].forEach((zz) => P.caixa(w - 2, 0.01, 0.12, x, 0.215, zz, fx));
    /* painéis ao longo do fundo (regulador, excitação, UCB) e eletrocalhas */
    const n = Math.max(3, Math.floor((w - 12) / 3));
    for (let i = 0; i < n; i++) { const xx = xo + 4 + i * (w - 12) / n; ['REGULADOR', 'EXCITAÇÃO', 'UCB'].forEach((nm, k) => MOV.armario(F(P, xx + k * 0.85, zt + 0.75, 0), 0, 0, 0.8, 2.2, 0.6, [0xd1d5db, 0xbfdbfe, 0xe5e7eb][k])); if (i % 2 === 0) P.add(new T.PlaneGeometry(2.4, 0.28), placaTex(K, 'UG-' + (i / 2 + 1) + ' PAINÉIS', '#334155'), xx + 0.85, 2.34, zt + 0.46); }
    P.caixa(w - 2, 0.1, 0.5, x, 3.2, zt + 0.5, K.metal(0x9aa0a6, 0.4)); P.caixa(w - 2, 0.1, 0.5, x, 3.6, zt + 0.5, K.metal(0x9aa0a6, 0.4));
    /* tubulações coloridas (água de resfriamento verde, óleo marrom, ar comprimido azul) */
    [[0x16a34a, 4.4, 0.18], [0x92400e, 4.9, 0.12], [0x2563eb, 5.3, 0.09]].forEach(([c, y, r]) => P.cil(r, r, w - 2, x, y, zt + 0.35, K.pintado(c), { rz: Math.PI / 2, seg: 10 }));
    /* mezanino com passarela de grade e escada */
    const yM = Math.min(7, h * 0.35); P.caixa(w - 4, 0.12, 1.6, x, yM, zt + 1.0, K.textura('grade-piso', (g, W, H) => { g.fillStyle = '#4b5563'; g.fillRect(0, 0, W, H); g.fillStyle = '#9ca3af'; for (let i = 0; i < W; i += 8) g.fillRect(i, 0, 2, H); for (let j = 0; j < H; j += 16) g.fillRect(0, j, W, 2); }, 128, 128));
    P.caixa(w - 4, 1.0, 0.04, x, yM + 0.55, zt + 1.8, K.pintado(0xfacc15)); for (let xx = xo + 2; xx <= xl - 2; xx += 2) P.caixa(0.05, 1.0, 0.05, xx, yM + 0.5, zt + 1.8, K.pintado(0xfacc15));
    /* [378ª] escada até o mezanino: os degraus tinham 28 cm de largura e estavam soltos no ar; agora têm 1 m, dois banzos e corrimão */
    { const run = 17 * 0.27, sob = yM * 17 / 18, L = Math.hypot(run, sob) + 0.3, ang = -Math.atan2(sob, run), xm = xl - 3 - run / 2, ym = (yM + yM / 18) / 2, me = K.metal(0x6b7280, 0.5); for (let k = 0; k < 18; k++) P.caixa(0.28, 0.05, 1.0, xl - 3 - k * 0.27, (k + 1) * yM / 18, zt + 2.35, me); [1.84, 2.86].forEach((dz) => P.caixa(L, 0.26, 0.05, xm, ym - 0.02, zt + dz, me, { rz: ang })); P.caixa(L, 0.05, 0.05, xm, ym + 0.95, zt + 2.86, K.pintado(0xfacc15), { rz: ang }); for (let k = 0; k < 18; k += 4) P.caixa(0.04, 0.95, 0.04, xl - 3 - k * 0.27, (k + 1) * yM / 18 + 0.47, zt + 2.86, K.pintado(0xfacc15), { semArred: true }); }
    /* sala de comando local envidraçada (canto leste/frente) */
    const bx = xl - 4.2, bz = zf - 3.2; P.caixa(6, 0.1, 4, bx, 3.05, bz, K.pintado(0x9ca3af)); [[-3, 0, 0.1, 4], [3, 0, 0.1, 4], [0, -2, 6, 0.1]].forEach(([dx, dz, ww, dd]) => { P.caixa(ww, 1.0, dd, bx + dx, 0.7, bz + dz, K.pintado(0xe5e7eb)); P.caixa(ww, 1.8, dd, bx + dx, 2.1, bz + dz, K.vidro(0xbfdbfe, 0.3)); });
    MOV.console(F(P, bx, bz + 0.6, Math.PI), 0, 0, 2, 4); P.add(new T.PlaneGeometry(2.6, 0.32), placaTex(K, 'COMANDO LOCAL', '#047857'), bx, 2.85, bz - 2.06, { ry: Math.PI });
    /* luminárias de alto pé-direito, extintores nos pilares, placas de EPI */
    for (let xx = xo + 4; xx < xl - 2; xx += 8) [z - d * 0.25, z + d * 0.25].forEach((zz) => { P.cil(0.35, 0.5, 0.4, xx, h - 3.4, zz, K.pintado(0x374151), { seg: 12 }); P.cil(0.45, 0.45, 0.03, xx, h - 3.61, zz, K.emissor(0xfff7d6, 1.4), { seg: 12 }); P.caixa(0.04, 3.25, 0.04, xx, h - 1.6, zz, K.metal(0x6b7280), { semArred: true }); });   /* [378ª] haste até a cobertura (as luminárias pairavam 3 m abaixo dela) */
    for (let xx = xo + 2; xx < xl - 2; xx += 12) MOV.extintor(F(P, xx, zf - 0.35, Math.PI), 0, 0);
    P.add(new T.PlaneGeometry(2.8, 1.0), K.textura('epi', (g, W, H) => { g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('USO OBRIGATÓRIO DE EPI', W / 2, 44); g.font = '24px sans-serif'; g.fillText('⛑️ capacete   🥽 óculos   🎧 protetor   🥾 botina', W / 2, 96); }, 512, 160), xo + 0.22, 2.4, z, { ry: Math.PI / 2 });
    void f;
  }
  /** Hidrelétrica: poço de cada unidade (eixo, roda Francis, palhetas do distribuidor, caixa espiral, tubo de sucção). */
  function unidadeFrancis(P, K, u, R, partes) {
    const T = R.T, s = u.s, r = u.rg * 0.5, yR = -10.5, conc = new T.MeshStandardMaterial({ color: 0x9d988d, roughness: 0.9, side: T.DoubleSide });
    P.cil(s * 1.05, s * 1.05, 14, u.x, -7, u.z, conc, { seg: 28, aberto: true });   /* parede do poço */
    P.cil(s * 1.05, s * 1.05, 0.2, u.x, -14, u.z, conc, { seg: 28 });
    /* caixa espiral (toro de seção crescente, aproximada) + anel de pré-distribuidor (palhetas fixas) */
    P.toro(r * 1.9, r * 0.55, u.x, yR, u.z, K.pintado(0x1e3a8a), { rx: Math.PI / 2, segT: 10, seg: 30 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P.caixa(0.15, 1.6, r * 0.45, u.x + Math.cos(a) * r * 1.45, yR, u.z + Math.sin(a) * r * 1.45, K.pintado(0x334155), { ry: -a }); }
    /* tubo de sucção e o "anel de regulação" com os servomotores */
    P.torno([[r * 0.95, 0], [r * 1.1, -1.6], [r * 1.5, -3.4]], u.x, yR - 0.8, u.z, K.metal(0x6b7280, 0.5), { seg: 24 });
    P.toro(r * 1.25, 0.12, u.x, yR + 1.0, u.z, K.pintado(0xf59e0b), { rx: Math.PI / 2, segT: 6, seg: 28 }); [-1, 1].forEach((sg) => P.cil(0.18, 0.18, r * 1.4, u.x + sg * r * 1.0, yR + 1.0, u.z + r * 1.0, K.pintado(0xf59e0b), { rx: Math.PI / 2, seg: 8 }));
    /* palhetas do distribuidor: 20 peças móveis (abrem com a carga) */
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; const g = P.sub(u.x + Math.cos(a) * r * 1.18, yR, u.z + Math.sin(a) * r * 1.18, { ry: -a }, (Q) => Q.caixa(0.08, 1.4, r * 0.32, 0, 0, 0, K.pintado(0x94a3b8))); g.userData.parte = 'palheta'; g.userData.a0 = -a; partes.palhetas.push(g); }
    /* roda Francis + eixo (giram) */
    const roda = P.sub(u.x, yR, u.z, {}, (Q) => {
      Q.cil(r * 0.9, r * 0.9, 0.25, 0, 0.6, 0, K.metal(0xb45309, 0.35), { seg: 24 });   /* coroa */
      Q.toro(r * 0.72, 0.12, 0, -0.55, 0, K.metal(0xb45309, 0.35), { rx: Math.PI / 2, segT: 6, seg: 24 });   /* cinta */
      for (let b = 0; b < 13; b++) { const a = b / 13 * TAU; Q.caixa(0.06, 1.1, r * 0.55, Math.cos(a) * r * 0.55, 0, Math.sin(a) * r * 0.55, K.metal(0xd97706, 0.3), { ry: -a + 0.6, rz: 0.35 }); }
      Q.cil(0.25, r * 0.3, 0.9, 0, -0.6, 0, K.metal(0x92400e, 0.4), { seg: 12 });   /* ogiva */
      Q.cil(0.55, 0.55, 10.4, 0, 5.8, 0, K.metal(0xd1d5db, 0.25), { seg: 16 });     /* eixo até o gerador */
      Q.toro(0.6, 0.05, 0, 3.0, 0, K.pintado(0xef4444), { rx: Math.PI / 2, segT: 4, seg: 16 }); Q.caixa(0.25, 0.25, 0.25, 0.62, 3.0, 0, K.pintado(0xef4444));   /* marca para ver o giro */
    });
    partes.giros.push({ g: roda, eixo: 'y', vel: 2.6 });
    /* mancal-guia da turbina, escada de marinheiro e luz do poço */
    P.cil(0.9, 0.9, 0.6, u.x, yR + 2.6, u.z, K.pintado(0x1f2937), { seg: 16 }); [-0.7, 0.7].forEach((dx) => P.caixa(0.6, 0.6, 0.6, u.x + dx * 1.6, yR + 2.6, u.z, K.pintado(0x1f2937)));
    for (let k = 0; k < 40; k++) P.caixa(0.5, 0.03, 0.03, u.x + s * 0.98, -0.3 - k * 0.33, u.z, K.metal(0x9ca3af)); [-0.25, 0.25].forEach((dz) => P.caixa(0.04, 13.4, 0.04, u.x + s * 0.98, -6.9, u.z + dz, K.metal(0x9ca3af)));
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; P.caixa(0.5, 0.08, 0.2, u.x + Math.cos(a) * s * 0.98, -2.5, u.z + Math.sin(a) * s * 0.98, K.emissor(0xfff7d6, 1.2), { ry: -a }); }
    /* guarda-corpo em volta do vão no piso */
    const gc = K.pintado(0xfacc15); [[0, s + 0.1, 2 * s + 0.2, 0.05], [0, -s - 0.1, 2 * s + 0.2, 0.05], [s + 0.1, 0, 0.05, 2 * s + 0.2], [-s - 0.1, 0, 0.05, 2 * s + 0.2]].forEach(([dx, dz, ww, dd]) => { P.caixa(ww, 0.05, dd, u.x + dx, 1.3, u.z + dz, gc); P.caixa(ww, 0.05, dd, u.x + dx, 0.75, u.z + dz, gc); });
    for (let k = 0; k < 4; k++) for (let j = -1; j <= 1; j++) { const ang = k * Math.PI / 2, cx = Math.cos(ang), sz = Math.sin(ang); P.caixa(0.05, 1.1, 0.05, u.x + cx * (s + 0.1) - sz * j * s, 0.75, u.z + sz * (s + 0.1) + cx * j * s, gc); }
  }
  /** Turbina a gás em corte, ao longo de z (gerador → compressor → combustores → turbina → difusor). */
  function turbinaGas(P, K, u, R, partes) {
    const T = R.T, x = u.x, y = 3.0, half = (r, L, zc, cor) => P.add(new T.CylinderGeometry(r, r, L, 24, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: cor, roughness: 0.5, metalness: 0.6, side: T.DoubleSide }), x, y, zc);
    P.caixa(5.5, 1.4, 34, x, 0.7, u.z, K.pintado(0x52525b));   /* base (skid) */
    P.cil(1.7, 1.7, 7, x, y, u.z - 12.5, K.pintado(0x1e3a8a), { rx: Math.PI / 2, seg: 24 }); P.cil(0.8, 0.8, 1.6, x, y, u.z - 16.6, K.pintado(0x334155), { rx: Math.PI / 2, seg: 16 });   /* gerador + excitatriz */
    P.caixa(6, 5, 3, x, y + 3.0, u.z - 8.4, K.pintado(0x9ca3af)); P.caixa(3.5, 10, 3.5, x, y + 10, u.z - 8.4, K.pintado(0x9ca3af));   /* casa de filtros / duto de admissão (sai pelo telhado) */
    half(1.55, 7.5, u.z - 4.5, 0x64748b); half(1.7, 3.0, u.z + 1.3, 0x7c2d12); half(1.8, 3.2, u.z + 4.4, 0x64748b);   /* carcaças inferiores (corte: metade de cima removida) */
    P.torno([[1.8, 0], [2.2, 4], [2.7, 11]], x, y, u.z + 6, K.metal(0x9ca3af, 0.4), { seg: 24, rx: Math.PI / 2 });   /* difusor de escape → caldeira de recuperação */
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.cil(0.22, 0.22, 2.4, x + Math.cos(a) * 1.25, y + Math.sin(a) * 1.25, u.z + 1.3, K.metal(0xea580c, 0.4), { rx: Math.PI / 2 - 0.25, seg: 8 }); }   /* câmaras de combustão */
    [0.5, 2.1].forEach((dz) => P.toro(1.3, 0.07, x, y, u.z + dz, K.metal(0x6b7280, 0.4), { seg: 24, segT: 6 })); [-1, 1].forEach((s) => P.caixa(0.5, 0.12, 2.2, x + s * 1.5, y - 0.06, u.z + 1.3, K.metal(0x6b7280, 0.4), { semArred: true }));   /* [378ª] anéis que seguram as câmaras na carcaça (as de cima pairavam) */
    const rotor = P.sub(x, y, u.z, {}, (Q) => {
      Q.cil(0.35, 0.35, 26, 0, 0, -5, K.metal(0xd1d5db, 0.25), { rx: Math.PI / 2, seg: 12 });
      for (let k = 0; k < 14; k++) { const zz = -8 + k * 0.5, rr = 1.35 - k * 0.035; Q.cil(rr * 0.55, rr * 0.55, 0.12, 0, 0, zz, K.metal(0x9ca3af, 0.3), { rx: Math.PI / 2, seg: 16 }); for (let b = 0; b < 20; b++) { const a = b / 20 * TAU; Q.caixa(0.04, rr * 0.45, 0.16, Math.cos(a) * rr * 0.77, Math.sin(a) * rr * 0.77, zz, K.metal(0xcbd5e1, 0.25), { rz: a - Math.PI / 2 }); } }
      for (let k = 0; k < 4; k++) { const zz = 3.2 + k * 0.7, rr = 1.55 + k * 0.06; Q.cil(rr * 0.5, rr * 0.5, 0.18, 0, 0, zz, K.metal(0x78716c, 0.3), { rx: Math.PI / 2, seg: 16 }); for (let b = 0; b < 16; b++) { const a = b / 16 * TAU; Q.caixa(0.06, rr * 0.5, 0.25, Math.cos(a) * rr * 0.75, Math.sin(a) * rr * 0.75, zz, K.metal(0xf59e0b, 0.25), { rz: a - Math.PI / 2 }); } }
      Q.caixa(0.2, 0.2, 0.2, 0, 0.45, -12.5 + 3.6, K.pintado(0xef4444));
    });
    partes.giros.push({ g: rotor, eixo: 'z', vel: 6 });
    P.caixa(2.4, 1.6, 4, x + 3.8, 0.8, u.z - 10, K.pintado(0x92400e)); P.add(new T.PlaneGeometry(2.2, 0.3), placaTex(K, 'TURBINA A GÁS', '#7c2d12'), x + 2.762, 0.95, u.z - 4, { ry: Math.PI / 2 });
  }
  /** Turbina a vapor AP-MP-BP + gerador ao longo de x, sobre a mesa de concreto; BP aberta (estágios girando). */
  function turbinaVapor(P, K, t, R, partes) {
    const T = R.T, L = t.comp || 30, x0 = t.x - L / 2, y = 3.2, z = t.z, seg = [['AP', 0.16, 1.0, 0x64748b], ['MP', 0.17, 1.3, 0x64748b], ['BP', 0.3, 2.2, 0x475569], ['GER', 0.26, 1.75, 0x1e3a8a], ['EXC', 0.08, 0.8, 0x334155]];
    P.caixa(L + 2, 1.9, 6, t.x, 0.95, z, K.pintado(0xa8a29e));   /* mesa de concreto */
    let cur = x0; const pos = {};
    seg.forEach(([nm, fr, r, cor]) => {
      const l = L * fr, cx = cur + l / 2; pos[nm] = { cx, l, r };
      if (nm === 'BP') { P.add(new T.CylinderGeometry(r, r, l, 28, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: cor, roughness: 0.5, metalness: 0.6, side: T.DoubleSide }), cx, y, z); P.caixa(l, r * 0.8, r * 2.4, cx, y - r * 0.9, z, K.pintado(0x52525b)); }   /* carcaça inferior + condensador */
      else P.cil(r, r * 0.92, l, cx, y, z, K.pintado(cor), { rz: Math.PI / 2, seg: 24 });
      P.caixa(0.7, 1.4, r * 2.2, cur, y - 0.6, z, K.pintado(0x1f2937));   /* mancal */
      { /* [378ª] plaquetas presas na máquina (pairavam sobre ela): na BP, na frente do condensador; nas outras, em dois pés sobre a carcaça */
        const lp = Math.min(l * 0.9, 3), bp = nm === 'BP', px = nm === 'MP' ? cx - l * 0.28 : cx, wp = nm === 'MP' ? Math.min(lp, l * 0.42) : lp, yp = bp ? y - r * 0.9 : y + r * 0.97 + 0.3, zp = bp ? z + r * 1.2 + 0.02 : z; P.caixa(wp + 0.06, 0.36, 0.04, px, yp, zp - 0.012, K.pintado(0x1f2937), { semArred: true }); P.add(new T.PlaneGeometry(wp, 0.3), placaTex(K, { AP: 'ALTA PRESSÃO', MP: 'MÉDIA PRESSÃO', BP: 'BAIXA PRESSÃO', GER: 'GERADOR', EXC: 'EXC.' }[nm], '#1f2937'), px, yp, zp + 0.012); if (!bp) [-0.36, 0.36].forEach((f) => P.caixa(0.05, 0.34, 0.05, px + f * wp, y + r * 0.97 + 0.02, zp - 0.02, K.pintado(0x1f2937), { semArred: true })); }
      cur += l;
    });
    P.tubo([[pos.MP.cx, y + 1.3, z], [pos.MP.cx, y + 3.6, z], [pos.BP.cx, y + 3.6, z], [pos.BP.cx, y + 2.2, z]], 0.55, K.pintado(0x9ca3af), { seg: 12 });   /* tubo de interligação MP→BP */
    P.tubo([[pos.AP.cx, y + 1.0, z - 0.6], [pos.AP.cx - 2, y + 4, z - 2.4], [pos.AP.cx - 5, y + 4, z - 2.4]], 0.35, K.pintado(0xb91c1c), { seg: 10 });   /* vapor principal */
    const rotor = P.sub(t.x, y, z, {}, (Q) => {
      Q.cil(0.32, 0.32, L, 0, 0, 0, K.metal(0xd1d5db, 0.25), { rz: Math.PI / 2, seg: 12 });
      const bp = pos.BP; for (let k = 0; k < 7; k++) { [-1, 1].forEach((sg) => { const xx = bp.cx - t.x + sg * (0.3 + k * bp.l / 16), rr = 0.8 + k * 0.18; Q.cil(rr * 0.5, rr * 0.5, 0.1, xx, 0, 0, K.metal(0x9ca3af, 0.3), { rz: Math.PI / 2, seg: 16 }); for (let b = 0; b < 18; b++) { const a = b / 18 * TAU; Q.caixa(0.12, rr * 0.55, 0.03, xx, Math.cos(a) * rr * 0.75, Math.sin(a) * rr * 0.75, K.metal(0xcbd5e1, 0.25), { rx: a }); } }); }
      Q.caixa(0.25, 0.25, 0.25, pos.EXC.cx - t.x, 0.85, 0, K.pintado(0xef4444));
    });
    partes.giros.push({ g: rotor, eixo: 'x', vel: 6 });
  }
  function construirSalao(R, z0, ctx) {
    const T = R.T, K = R.K, P = new OD.Pecas(T, K), partes = { giros: [], palhetas: [] };
    comumSalao(P, K, z0, R);
    if (z0.maq === 'francis') (z0.unid || []).forEach((u) => unidadeFrancis(P, K, u, R, partes));
    if (z0.maq === 'gt') { (z0.unid || []).forEach((u) => turbinaGas(P, K, u, R, partes)); (z0.st || []).forEach((u) => turbinaVapor(P, K, { x: u.x, z: u.z, comp: 16 }, R, partes)); }
    if (z0.maq === 'st') (z0.trens || []).forEach((t) => turbinaVapor(P, K, t, R, partes));
    /* videowall pequeno na empena (mesmos números da sala de controle) */
    P.add(new T.PlaneGeometry(4.2, 1.8), ctx.telaMat, z0.x - z0.w / 2 + 0.25, 4.6, z0.z - z0.d * 0.2, { ry: Math.PI / 2 });
    const g = new T.Group(); P.finalizar(g); return { g, partes, ocultar: z0.maq === 'francis' ? [] : ['eixo'] };
  }

  /* ═════════════════════════════════ GALERIA (MAREMOTRIZ) ═════════════════════════════════ */
  function construirGaleria(R, z0, ctx) {
    const T = R.T, K = R.K, P = new OD.Pecas(T, K), partes = { giros: [], palhetas: [] }, { x, w, h } = z0;
    for (let xx = x - w / 2 + 3; xx < x + w / 2 - 2; xx += 6) { P.cil(0.3, 0.4, 0.3, xx, h - 0.14, 0, K.pintado(0x374151), { seg: 10 }); P.cil(0.35, 0.35, 0.03, xx, h - 0.3, 0, K.emissor(0xfff7d6, 1.3), { seg: 10 }); }
    P.caixa(w - 4, 0.1, 0.5, x, 3.2, -9.2, K.metal(0x9aa0a6, 0.4)); [[0x16a34a, 4.0, 0.15], [0x92400e, 4.5, 0.1]].forEach(([c, y, r]) => P.cil(r, r, w - 4, x, y, -9.4, K.pintado(c), { rz: Math.PI / 2, seg: 8 }));
    { const np = Math.max(2, Math.round((w - 6) / 18)), mt = K.metal(0x6b7280, 0.5); for (let q = 0; q <= np; q++) { const xx = x - w / 2 + 3 + (w - 6) * q / np; P.caixa(0.1, 1.7, 0.1, xx, 3.85, -9.96, mt, { semArred: true }); [[3.12, 1.05], [3.82, 0.8], [4.37, 0.75]].forEach(([y, c]) => P.caixa(0.08, 0.06, c, xx, y, -10 + c / 2, mt, { semArred: true })); } }   /* [378ª] suportes das tubulações e da eletrocalha na parede */
    const fx = K.pintado(0xfacc15); P.caixa(w - 4, 0.01, 0.12, x, 0.41, 7.5, fx);
    (z0.unid || []).forEach((u, i) => {
      const half = (r, L, zc, cor) => P.add(new T.CylinderGeometry(r, r, L, 24, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: cor, roughness: 0.5, metalness: 0.5, side: T.DoubleSide }), u.x, 4, zc);
      half(2.4, 7, -1.5, 0x1e3a8a); P.esfera(2.4, u.x, 4, -5, K.pintado(0x1e3a8a), { seg: 18, segV: 10, theta0: 0, thetaL: Math.PI, rx: -Math.PI / 2 });   /* bulbo em corte (nariz) */
      P.cil(1.6, 1.6, 4, u.x, 4, -1.5, K.pintado(0xb45309), { rx: Math.PI / 2, seg: 20 });   /* gerador dentro do bulbo */
      P.caixa(0.8, 4, 1.2, u.x, 2, -1.5, K.pintado(0x334155)); P.cil(0.9, 0.9, h - 6.4, u.x, 6.4 + (h - 6.4) / 2, -1.5, K.metal(0x9ca3af, 0.4), { seg: 14, aberto: true });   /* coluna de apoio + poço de acesso */
      const rot = P.sub(u.x, 4, 0, {}, (Q) => { Q.cil(0.4, 0.4, 7, 0, 0, 0, K.metal(0xd1d5db, 0.25), { rx: Math.PI / 2, seg: 12 }); Q.cil(0.9, 0.5, 1.4, 0, 0, 3.6, K.metal(0x92400e, 0.4), { rx: Math.PI / 2, seg: 14 }); for (let b = 0; b < 4; b++) Q.caixa(0.15, 3.0, 1.1, 0, 0, 3.6, K.metal(0xf59e0b, 0.3), { rz: b * Math.PI / 2 }); Q.caixa(0.25, 0.25, 0.25, 0, 0.5, -1, K.pintado(0xef4444)); });
      partes.giros.push({ g: rot, eixo: 'z', vel: 4, mare: true });
      MOV.armario(F(P, u.x + 4.5, 7.2, Math.PI), 0, 0, 0.8, 2.2, 0.6, 0xd1d5db); P.add(new T.PlaneGeometry(1.6, 0.28), placaTex(K, 'UG-' + (i + 1), '#334155'), u.x, 7.2, 9.97, { ry: Math.PI });
    });
    P.add(new T.PlaneGeometry(4.2, 1.8), ctx.telaMat, x + w / 2 - 0.03, 3.4, 4, { ry: -Math.PI / 2 });
    const g = new T.Group(); P.finalizar(g); return { g, partes, ocultar: ['rotor'] };
  }

  /* ═════════════════════════════════ PRÉDIO DO REATOR (PWR) ═════════════════════════════════ */
  function construirContencao(R, z0, ctx) {
    const T = R.T, K = R.K, P = new OD.Pecas(T, K), partes = { giros: [], palhetas: [] }, { x, z, r, h } = z0, aco = K.metal(0xcbd5e1, 0.3);
    P.cil(r - 0.6, r - 0.6, 0.3, x, 0.15, z, ladrilho(K, 'epoxi2', '#9ca3af', '#6b7280', 3), { seg: 30 });   /* piso de operação */
    /* vaso do reator (topo no piso) com tampa e acionadores das barras de controle */
    P.cil(2.4, 2.4, 0.4, x, 0.5, z, K.pintado(0x1f2937), { seg: 24 }); P.esfera(2.3, x, 0.6, z, K.metal(0x9ca3af, 0.3), { seg: 20, segV: 8, thetaL: Math.PI / 2 });
    for (let i = 0; i < 37; i++) { const a = i * 2.399, rr = Math.sqrt(i / 37) * 1.8; P.cil(0.09, 0.09, 3.2, x + Math.cos(a) * rr, 2.4 + 1.6, z + Math.sin(a) * rr, aco, { seg: 6 }); }
    P.caixa(5, 0.4, 5, x, 6.0, z, K.pintado(0x334155));   /* estrutura dos acionadores */
    /* geradores de vapor (4), pressurizador, bombas de refrigeração (volantes girando), pernas quente/fria */
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU + Math.PI / 4, gx = x + Math.cos(a) * 11.5, gz = z + Math.sin(a) * 11.5;
      P.cil(1.7, 2.2, 14, gx, 7, gz, K.pintado(0xe5e7eb), { seg: 20 }); P.cil(2.2, 2.2, 6, gx, 17, gz, K.pintado(0xe5e7eb), { seg: 20 }); P.esfera(2.2, gx, 20, gz, K.pintado(0xe5e7eb), { seg: 20, segV: 8, thetaL: Math.PI / 2 });
      P.tubo([[x + Math.cos(a) * 2.4, 1.0, z + Math.sin(a) * 2.4], [gx - Math.cos(a) * 1.8, 1.0, gz - Math.sin(a) * 1.8]], 0.45, K.metal(0xef4444, 0.4), { seg: 12 });   /* perna quente */
      const px = x + Math.cos(a + 0.45) * 8, pz = z + Math.sin(a + 0.45) * 8; P.cil(0.9, 1.0, 3, px, 1.5, pz, K.pintado(0x1e40af), { seg: 16 }); P.cil(0.7, 0.7, 2.4, px, 4.2, pz, K.pintado(0x334155), { seg: 16 });
      P.tubo([[gx, 0.8, gz], [px, 0.8, pz], [x + Math.cos(a + 0.2) * 2.4, 0.8, z + Math.sin(a + 0.2) * 2.4]], 0.4, K.metal(0x3b82f6, 0.4), { seg: 10 });   /* perna fria */
      const vol = P.sub(px, 5.6, pz, {}, (Q) => { Q.cil(0.9, 0.9, 0.3, 0, 0, 0, K.pintado(0x111827), { seg: 16 }); Q.caixa(1.6, 0.32, 0.25, 0, 0, 0, K.pintado(0xf59e0b)); });
      partes.giros.push({ g: vol, eixo: 'y', vel: 3 });
    }
    P.cil(1.2, 1.2, 13, x - 6, 6.5, z + 6.5, K.pintado(0xf1f5f9), { seg: 18 }); P.esfera(1.2, x - 6, 13, z + 6.5, K.pintado(0xf1f5f9), { seg: 16, segV: 6, thetaL: Math.PI / 2 });   /* pressurizador */
    /* piscina de recarga com o brilho azul (Cherenkov) */
    P.caixa(6.4, 0.6, 10.4, x + 7.5, 0.3, z - 7.5, K.pintado(0xe5e7eb)); P.add(new T.PlaneGeometry(6, 10).rotateX(-Math.PI / 2), K.emissor(0x38bdf8, 1.6), x + 7.5, 0.62, z - 7.5); P.add(new T.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), K.emissor(0x60a5fa, 2.6), x + 7.5, 0.63, z - 7.5);
    /* ponte rolante polar (viga anelar + ponte + carro) */
    P.toro(r - 1.2, 0.5, x, h - 3, z, K.pintado(0xf59e0b), { rx: Math.PI / 2, segT: 6, seg: 40 }); P.caixa((r - 1.2) * 2, 1.4, 1.6, x, h - 2.6, z, K.pintado(0xf59e0b)); P.caixa(3, 1.2, 3, x + 4, h - 4.0, z, K.pintado(0x334155));
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; P.caixa(0.6, 0.08, 0.3, x + Math.cos(a) * (r - 0.9), h - 6, z + Math.sin(a) * (r - 0.9), K.emissor(0xfff7d6, 1.4), { ry: -a }); }
    P.add(new T.PlaneGeometry(4, 0.5), placaTex(K, '☢ ÁREA CONTROLADA', '#facc15', '#111'), x, 3, z + r - 0.7, { ry: Math.PI });
    const g = new T.Group(); P.finalizar(g); return { g, partes, ocultar: [] };
  }

  /* ═════════════════════════════════ BASE DA TORRE (AEROGERADOR) ═════════════════════════════════ */
  function construirTorre(R, z0, ctx) {
    const T = R.T, K = R.K, P = new OD.Pecas(T, K), partes = { giros: [], palhetas: [] }, { x, z, r, h } = z0, ri = r - 0.08;
    P.cil(ri, ri * 0.55 + 0.6, h - 1, x, (h - 1) / 2 + 0.3, z, new T.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.6, side: T.BackSide }), { seg: 20, aberto: true });   /* parede interna do fuste */
    P.cil(ri, ri, 0.1, x, 0.15, z, K.textura('grade-piso', (g, W, H) => { g.fillStyle = '#4b5563'; g.fillRect(0, 0, W, H); g.fillStyle = '#9ca3af'; for (let i = 0; i < W; i += 8) g.fillRect(i, 0, 2, H); for (let j = 0; j < H; j += 16) g.fillRect(0, j, W, 2); }, 128, 128), { seg: 20 });
    /* conversores e cubículo de média tensão em arco junto à parede; painel de controle com a tela ao vivo */
    for (let k = 0; k < 3; k++) { const a = Math.PI * 0.85 + k * 0.42, cx = x + Math.cos(a) * (ri - 0.5), cz = z + Math.sin(a) * (ri - 0.5); MOV.armario(F(P, cx, cz, -a - Math.PI / 2), 0, 0, 0.9, 2.1, 0.6, k === 2 ? 0xfca5a5 : 0xd1d5db); }
    const ap = -Math.PI * 0.15, px = x + Math.cos(ap) * (ri - 0.4), pz = z + Math.sin(ap) * (ri - 0.4); P.caixa(0.8, 1.6, 0.4, px, 1.1, pz, K.pintado(0x334155), { ry: -ap - Math.PI / 2 }); P.add(new T.PlaneGeometry(0.7, 0.45), ctx.telaMat, px - Math.cos(ap) * 0.21, 1.4, pz - Math.sin(ap) * 0.21, { ry: -ap - Math.PI / 2 });
    /* escada com trava-quedas até a nacele, elevador de serviço, cabos em laço, plataformas nas flanges, luzes */
    const ex = x + Math.cos(Math.PI * 0.5) * (ri - 0.35), ez = z + Math.sin(Math.PI * 0.5) * (ri - 0.35);
    [-0.22, 0.22].forEach((dx) => P.caixa(0.04, h - 1.5, 0.04, ex + dx, (h - 1.5) / 2 + 0.3, ez, K.metal(0x9ca3af)));
    for (let y = 0.6; y < h - 1; y += 0.3) P.caixa(0.44, 0.025, 0.025, ex, y, ez, K.metal(0x9ca3af));
    P.cil(0.012, 0.012, h - 1.5, ex, (h - 1.5) / 2 + 0.3, ez - 0.05, K.pintado(0xf59e0b), { seg: 4 });
    const lx = x - 0.6, lz = z + ri * 0.35; [-0.45, 0.45].forEach((dx) => P.caixa(0.05, h - 1.5, 0.05, lx + dx, (h - 1.5) / 2 + 0.3, lz, K.metal(0x6b7280))); P.caixa(0.9, 2.1, 0.9, lx, 1.25, lz - 0.5, K.pintado(0xf59e0b)); P.caixa(0.7, 1.4, 0.02, lx, 1.4, lz - 0.05, K.vidro(0xbfdbfe, 0.4));
    P.tubo([[x + 0.3, h - 2, z - 0.2], [x + 0.3, 6, z - 0.2], [x + 0.9, 3.0, z - 0.5], [x + 1.2, 1.0, z - 0.4]], 0.09, K.pintado(0x111827), { curvo: true, seg: 6 }); P.tubo([[x + 0.5, h - 2, z], [x + 0.5, 6, z], [x + 1.1, 3.2, z - 0.3], [x + 1.4, 1.0, z - 0.2]], 0.09, K.pintado(0x111827), { curvo: true, seg: 6 });
    [0.33, 0.66].forEach((fr) => { const yy = h * fr, rr = ri - (ri - (ri * 0.55 + 0.6)) * fr; P.toro(rr - 0.3, 0.05, x, yy, z, K.pintado(0xfacc15), { rx: Math.PI / 2, segT: 4, seg: 20 }); P.cil(rr - 0.05, rr - 0.05, 0.06, x, yy - 0.1, z, K.metal(0x6b7280, 0.5), { seg: 20 }); });
    for (let y = 3; y < h - 2; y += 8) P.caixa(0.2, 0.06, 0.06, ex + 0.35, y, ez, K.emissor(0xfff7d6, 1.5));
    const g = new T.Group(); P.finalizar(g); g.position.y = 1.2; return { g, partes, ocultar: [] };   /* [233ª] piso interno no nível da porta (topo da fundação) */
  }

  /* ═════════════════════════════════ tela ao vivo (videowall / painéis) ═════════════════════════════════ */
  function criarTela(R) {
    const T = R.T, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 440; const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.4 });
    return { cv, tx, mat, t: 0 };
  }
  function desenharTela(R, tela, amb) {
    const g = tela.cv.getContext('2d'), W = tela.cv.width, H = tela.cv.height, o = R.obj, d = US.DEF[o.tipo], c = R.cfg || US.cfgDe(o), mw = R.mw || 0, cap = +c.mw || 1, f = mw / cap;
    g.fillStyle = '#071019'; g.fillRect(0, 0, W, H); g.fillStyle = '#0ea5e9'; g.fillRect(0, 0, W, 46);
    g.fillStyle = '#fff'; g.font = 'bold 26px system-ui,sans-serif'; g.fillText((o.nome || d.rotulo).slice(0, 56), 14, 32);
    const hh = amb ? amb.hora : 12, hs = String(Math.floor(hh)).padStart(2, '0') + ':' + String(Math.floor((hh % 1) * 60)).padStart(2, '0'); g.textAlign = 'right'; g.fillText(hs, W - 14, 32); g.textAlign = 'left';
    g.fillStyle = '#e2e8f0'; g.font = 'bold 64px monospace'; g.fillText(mw.toFixed(1) + ' MW', 20, 130); g.font = '22px monospace'; g.fillStyle = '#94a3b8'; g.fillText('de ' + cap + ' MW  (' + Math.round(f * 100) + ' %)', 24, 164);
    const fr = 60 + (Math.sin(performance.now() / 3000) * 0.012); g.fillStyle = Math.abs(fr - 60) < 0.05 ? '#22c55e' : '#f59e0b'; g.fillText('f = ' + fr.toFixed(3) + ' Hz', 24, 198);
    const GPE = window.GlobalPowerGridEngine; if (GPE && GPE.balanco) { const b = GPE.balanco; g.fillStyle = '#cbd5e1'; g.fillText('Rede: ' + (b.geracao || 0).toFixed(0) + ' MW gerados / ' + (b.consumo || 0).toFixed(0) + ' MW de carga', 24, 232); }
    const extra = { 'usina-hidreletrica': () => 'Queda ' + c.queda + ' m · vazão turbinável ' + (c.mw * 1e6 / (1000 * 9.81 * c.queda * 0.9)).toFixed(0) + ' m³/s', 'usina-eolica': () => 'Vento ' + ((amb ? amb.ventoMs : 0) * (c.fatorVento || 1)).toFixed(1) + ' m/s', 'usina-solar': () => 'Irradiância ' + Math.round((amb ? amb.inten : 0) * 1000) + ' W/m²', 'usina-heliotermica': () => 'Irradiância ' + Math.round((amb ? amb.inten : 0) * 1000) + ' W/m² · sal a 565 °C', 'usina-nuclear': () => 'Reator ' + c.despacho + ' % · primário 15,5 MPa · 325 °C', 'usina-maremotriz': () => 'Maré ' + ((US.DEF['usina-maremotriz'].nivel(c, amb ? amb.tHoras : 0)) >= 0 ? '+' : '') + US.DEF['usina-maremotriz'].nivel(c, amb ? amb.tHoras : 0).toFixed(2) + ' m' }[o.tipo];
    if (extra) { g.fillStyle = '#fde68a'; g.fillText(extra(), 24, 266); }
    /* unifilar: barramento + unidades (verde = gerando) */
    const n = Math.max(1, Math.min(12, c.unidades || c.turbinas || c.aerogeradores || c.reatores || c.caldeiras || 4)), x0 = 520, y0 = 70, wb = W - x0 - 30;
    g.strokeStyle = '#38bdf8'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0 + 270); g.lineTo(x0 + wb, y0 + 270); g.stroke();
    for (let i = 0; i < n; i++) { const xx = x0 + (i + 0.5) * wb / n, on = f > 0.02 && (i / n) < f + 0.5 / n; g.strokeStyle = on ? '#22c55e' : '#64748b'; g.lineWidth = 3; g.beginPath(); g.arc(xx, y0 + 40, 16, 0, TAU); g.stroke(); g.fillStyle = on ? '#22c55e' : '#64748b'; g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillText('G' + (i + 1), xx, y0 + 45); g.beginPath(); g.moveTo(xx, y0 + 56); g.lineTo(xx, y0 + 270); g.stroke(); g.fillRect(xx - 7, y0 + 140, 14, 14); g.fillText(on ? (mw / n).toFixed(0) : '0', xx, y0 + 120); g.textAlign = 'left'; }
    g.fillStyle = '#94a3b8'; g.font = '16px monospace'; g.fillText('BARRA ' + (cap > 300 ? '500' : '230') + ' kV  →  SAÍDA DE LINHA', x0, y0 + 300);
    tela.tx.needsUpdate = true;
  }

  /* ═════════════════════════════════ runtime: qual prédio contém a câmera? ═════════════════════════════════ */
  const CONSTR = { controle: construirControle, salao: construirSalao, galeria: construirGaleria, contencao: construirContencao, torre: construirTorre };
  function zonaDaCamera(R, L, cp) {
    const v = R.g.worldToLocal(cp.clone()), lista = L.predios || [];
    for (const z of lista) {
      if (z.tipo === 'torre') { if (Math.hypot(v.x - z.x, v.z - z.z) < z.r - 0.15 && v.y < z.h && v.y > -1) return z; continue; }
      if (z.tipo === 'contencao') { if (Math.hypot(v.x - z.x, v.z - z.z) < z.r - 0.4 && v.y < z.h + z.r && v.y > -1) return z; continue; }
      const m = 0.15, yMin = z.maq === 'francis' ? -15 : -1; if (Math.abs(v.x - z.x) < z.w / 2 - m && Math.abs(v.z - z.z) < z.d / 2 - m && v.y < (z.h || 4.4) && v.y > yMin) return z;
    }
    return null;
  }
  function liberar(R) {
    const I = R._int; if (!I) return; if (I.g && I.g.parent) I.g.parent.remove(I.g);
    if (I.g) I.g.traverse((x) => { if (x.geometry) x.geometry.dispose(); const ms = Array.isArray(x.material) ? x.material : [x.material]; ms.forEach((m) => { if (m && !(m.userData && m.userData.odCompartilhado) && m !== (R._tela && R._tela.mat)) { try { m.dispose(); } catch (e) { /* ignora */ } } }); });
    (I.ocultos || []).forEach((p) => { p.visible = true; }); R._int = null; if (window.Estruturas) Estruturas.extra(R.obj, 'interior', null);
  }
  /** Por quadro (chamado pelo PowerPlant.quadro). */
  function atualizar(R, dt, amb, longe) {
    if (longe || !R.g || !R.eng || !R.eng.camera3) { liberar(R); return; }
    R._tInt = (R._tInt || 0) - dt;
    if (R._tInt <= 0) {
      R._tInt = 0.2; const L = US.layoutDe(R.obj), cp = R.eng.camera3.getWorldPosition(new R.T.Vector3()), z = zonaDaCamera(R, L, cp), id = z ? z.id : null;
      if ((R._int && R._int.id) !== id) {
        liberar(R);
        if (z && CONSTR[z.tipo]) {
          if (!R._tela) R._tela = criarTela(R);
          const t0 = performance.now(); let res = null; if (R._falhou !== id) { try { res = CONSTR[z.tipo](R, z, { telaMat: R._tela.mat }); } catch (e) { R._falhou = id; console.warn('[Usinas] interior ' + z.tipo, e); } }
          if (res) {
            R.g.add(res.g); res.id = id; res.zona = z; res.ms = Math.round(performance.now() - t0); res.ocultos = [];
            (res.ocultar || []).forEach((nm) => (R.partes[nm] || []).forEach((p) => { if (p.visible) { p.visible = false; res.ocultos.push(p); } }));
            R._int = res; desenharTela(R, R._tela, amb);
            if (res.paredes && window.Estruturas) Estruturas.extra(R.obj, 'interior', { paredes: res.paredes });   /* [233ª] paredes internas barram o personagem */
          }
        }
      }
    }
    const I = R._int; if (!I) return;
    const f = R.capacidadeMW > 0 ? R.mw / R.capacidadeMW : 0, lig = R.cfg.ligada !== false;
    if (!R._wInt) R._wInt = 0; R._wInt += ((lig ? f : 0) - R._wInt) * Math.min(1, dt * 0.5);   /* inércia do grupo turbina-gerador */
    let sentido = 1; if (R.obj.tipo === 'usina-maremotriz' && amb) { const MR = US.DEF['usina-maremotriz'], c = R.cfg; sentido = Math.sign(MR.nivel(c, amb.tHoras) - MR.nivel(c, amb.tHoras - 2.5)) || 1; }
    (I.partes && I.partes.giros || []).forEach((gi) => { gi.g.rotation[gi.eixo] += gi.vel * R._wInt * dt * (gi.mare ? sentido : 1); });
    /* palhetas do distribuidor: abertura proporcional à carga (0 % fechadas, 100 % ≈ 32°) */
    (I.partes && I.partes.palhetas || []).forEach((p) => { p.rotation.y = p.userData.a0 + 0.08 + 0.48 * R._wInt; });
    R._tela.t -= dt; if (R._tela.t <= 0) { R._tela.t = 1; desenharTela(R, R._tela, amb); }
  }

  /* ── gancho no PowerPlant (quadro/descartar) ── */
  const PP = US.PowerPlant && US.PowerPlant.prototype;
  if (PP && !PP._intPatch) {
    PP._intPatch = true; const q0 = PP.quadro, d0 = PP.descartar;
    PP.quadro = function (dt, amb, longe) { q0.call(this, dt, amb, longe); try { atualizar(this, dt, amb, longe); } catch (e) { if (!this._avInt) { this._avInt = true; console.warn('[Usinas] interior', e); } } };
    PP.descartar = function () { try { liberar(this); if (this._tela) { this._tela.tx.dispose(); this._tela.mat.dispose(); this._tela = null; } } catch (e) { /* ignora */ } return d0.apply(this, arguments); };
  }
  window.UsinasInterior = { construir: CONSTR, programa, zonaDaCamera, atualizar, liberar, desenharTela, MOV };
})();
