/* js/objetos/objetos-362i.js — [362ª, lote I] LUMINÁRIA PÉTALA PÚBLICA (SHOEBOX) E SISTEMA DE AR CENTRAL COM DUTOS (window.Objetos362I)
 *
 * Pedidos (verbatim, resumidos; texto completo em claude/rodada-362-pedido.md):
 *  • Luminária pétala pública (decorativa retangular, "shoebox"): base de concreto 43 × 43 cm com tronco de pirâmide 22 → 20,3 cm; chapa de base
 *    20,3 × 20,3 × 0,5 cm; tubo Ø 5,8 cm × 307,9 cm; 4 mãos-francesas triangulares (catetos 5 e 8,8 cm) a 90°; 4 chumbadores (2,7 cm acima do
 *    concreto, Ø 1,2 cm) com arruela Ø 3,1 × 0,3 cm e porca sextavada de 1,1 cm de lado × 1 cm, arruelas a 2 cm das bordas da chapa; no alto, o
 *    cilindro oco (3 mm de parede, 21,5 cm, Ø 7,6 cm) com tampa Ø 7,8 cm (1 mm, 1,2 cm de altura, calota de 0,4 cm); 3 parafusos a 120° com porcas
 *    soldadas (9 mm, lado 8 mm) e cabeça sextavada (lado 8 mm, 5,5 mm); haste 6,4 × 10,1 cm com 20,7 cm por fora e chapa soldada 12,2 × 12,2 ×
 *    0,15 cm com 4 parafusos (arruela 1 mm × Ø 1,6 cm a 6 mm das bordas, cabeça 3 mm, Ø menor 1,1 cm, porcas por dentro da caixa); caixa 50 × 35 ×
 *    15,1 cm (chapa de 1,75 mm), fundo da chapa 2,7 cm acima do fundo da caixa; 2 dobradiças de 3 partes (externas 6 mm, 3,2 × 3,8 cm, 1,2 cm
 *    abaixo da caixa; a do meio 9 mm presa à tampa; vãos de 2,5 mm; pino de 3,2 cm, Ø 5 mm, cabeça de 1,75 mm); presilha de pressão na frente com
 *    2 parafusos de fenda a 7,5 cm; tampa de vidro 49,2 × 34,4 × 1,775 cm em "L" (aba de baixo 1,7 cm × 4 mm, laterais 5 mm); moldura interna
 *    (1,5 cm × 3 mm) 2,5 cm acima do fundo com tiras de borracha 1,5 × 4,5 mm; 4 rebites em cada lateral a 9,7 cm; refletor em meio cilindro e 2
 *    semicírculos inclinados (R 13 cm, dobra de 1,5 cm); lâmpada rosqueada na horizontal na ponta oposta ao poste; reator e ligações do lado do
 *    poste. Abrir e fechar a tampa com a presilha, trocar a lâmpada (animação de rosquear), ligar mesmo sem energia, deixar sem lâmpada ou com a
 *    tampa aberta, e passar os fios por dentro do poste. História das luminárias (fogo, candeias, gás, arco, incandescente, descarga).
 *  • Sistema de ar central: dutos, versões antigas e modernas, sistemática de montar (dutos, conexões, caixa do compressor, grelhas), som do
 *    funcionamento e o modo estudo (js/objetos/estudo-362i.js).
 * Montagem dos dutos: cada sistema tem um projeto (lista de peças) que sai do plenum da máquina; o painel e a tecla E encaixam a próxima peça na
 * ponta aberta (duto reto, curva à esquerda/direita, redução, derivação com duto flexível e difusor, registro, difusor ou grelha de ponta). A
 * "etapa de montagem" mostra a obra na ordem em que é feita (◀ ▶), como a desmontagem da TV de tubo.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const OD = () => window.ObjDet;
  const aviso = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, t || 'info'); } catch (e) { /* ignora */ } };
  const DS = new WeakMap(); const ds = (T, m) => { if (!DS.has(m)) { const d = m.clone(); d.side = T.DoubleSide; DS.set(m, d); } return DS.get(m); };
  const hex = (P, lado, esp, x, y, z, mat, opc) => P.cil(lado, lado, esp, x, y, z, mat, Object.assign({ seg: 6 }, opc || {}));   /* prisma sextavado (lado = raio) */

  /* ═════════════ texturas ═════════════ */
  const texConcreto = (K) => K.textura('conc362i', (g, w, h) => { g.fillStyle = '#a9a69f'; g.fillRect(0, 0, w, h); let s = 11; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 700; i++) { const v = 120 + R() * 70 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 6) + ',.55)'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } }, 64, 64, { roughness: 0.95 });
  const texManta = (K) => K.textura('manta362i', (g, w, h) => { g.fillStyle = '#d4d8db'; g.fillRect(0, 0, w, h); let s = 5; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 90; i++) { g.strokeStyle = 'rgba(255,255,255,' + (0.2 + R() * 0.4) + ')'; g.beginPath(); g.moveTo(R() * w, R() * h); g.lineTo(R() * w, R() * h); g.stroke(); } g.strokeStyle = 'rgba(90,100,110,.5)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, 64, 64, { roughness: 0.35, metalness: 0.6 });
  /* [377ª] chapa galvanizada (flor de zinco) e manta com face de alumínio: K.metal ficava quase preto no 3D sem mapa de ambiente */
  const texGalv377 = (K) => K.textura('galv377', (g, w, h) => { g.fillStyle = '#b9c0c5'; g.fillRect(0, 0, w, h); let s = 23; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, t = 3 + R() * 7, v = 168 + R() * 44 | 0; g.fillStyle = 'rgba(' + v + ',' + (v + 6) + ',' + (v + 10) + ',.5)'; g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(x + Math.cos(k * 1.256 + i) * t, y + Math.sin(k * 1.256 + i) * t * 0.7); g.fill(); } }, 128, 128, { roughness: 0.45, metalness: 0.25 });
  const texFSK377 = (K) => K.textura('fsk377', (g, w, h) => { g.fillStyle = '#ccd1d5'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,130,138,.35)'; g.lineWidth = 1; for (let i = -h; i < w; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } let s = 5; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(255,255,255,' + (0.12 + R() * 0.2) + ')'; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 34, y + (R() - 0.5) * 34); g.stroke(); } g.fillStyle = 'rgba(226,231,234,.9)'; g.fillRect(0, h - 10, w, 10); }, 128, 128, { roughness: 0.4, metalness: 0.2 });
  const texFlex = (K) => K.textura('flex362i', (g, w, h) => { g.fillStyle = '#c9ced2'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, 'rgba(60,66,72,.45)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(60,66,72,.45)'); g.fillStyle = gr; g.fillRect(x, 0, 8, h); } }, 64, 64, { roughness: 0.4, metalness: 0.5 });
  const texDutoAntigo = (K) => K.textura('dutoAnt362i', (g, w, h) => { g.fillStyle = '#9da3a6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 10; i++) g.fillRect(0, i * 13, w, 4); g.strokeStyle = '#6c7275'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.stroke(); g.fillStyle = '#5b6164'; for (let x = 6; x < w; x += 16) { g.beginPath(); g.arc(x, 8, 2.2, 0, TAU); g.fill(); } }, 128, 128, { roughness: 0.6, metalness: 0.45 });
  const texPlaca51 = (K) => K.textura('placa51_362i', (g, w, h) => { g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#fff'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('51', w / 2, h / 2 + 2); }, 96, 64, { roughness: 0.5 });
  const texLed = (K) => K.textura('ledE40_362i', (g, w, h) => { g.fillStyle = '#e9edf0'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) { g.fillStyle = '#f7d774'; g.fillRect(x, y, 5, 5); } }, 64, 64, { roughness: 0.4 });

  /* ══════════════════════════ LUMINÁRIA PÉTALA PÚBLICA ══════════════════════════ */
  const LAMP = { vs: { rot: 'Vapor de sódio (alta pressão) 150 W — luz âmbar', cor: 0xffa648, arco: 0xffb35a }, vm: { rot: 'Vapor metálico 150 W — luz branca', cor: 0xf4f2ff, arco: 0xe6ecff }, led: { rot: 'LED "milho" E40 60 W — luz branca quente', cor: 0xfff1dc, arco: 0xfff7e6 }, nenhuma: { rot: 'Sem lâmpada', cor: 0, arco: 0 } };
  const LP_PAD = { lampada: 'vs', tampa: false, fora: false, acesa: false, fios: false, base: 0.25 };
  const lpSt = (o) => { const s = Object.assign({}, LP_PAD, (o && o.lp362) || {}); if (!LAMP[s.lampada]) s.lampada = 'vs'; s.base = cl(num(s.base, 0.25), 0.05, 0.8); return s; };
  /** medidas (m) a partir do eixo do poste (x = 0) e do chão (y = 0) */
  function lpMed(s) {
    const hb = s.base, hf = 0.04, yPl = hb + hf + 0.005, yT = yPl + 3.079, yS0 = yT - 0.21, yS1 = yT + 0.005, yA = (yS0 + yS1) / 2, yB = yA - 0.088, xB0 = 0.038 + 0.207 + 0.0015;
    return { hb, hf, yPl, yT, yS0, yS1, yA, yB, xB0, ox: -(0.215 + xB0 + 0.5) / 2 + 0.215 };
  }
  function luminaria(P, c) {
    const { K, T, obj } = c, s = lpSt(obj), M = lpMed(s), X = (v) => v + M.ox, { hb, hf, yPl, yT, yS0, yS1, yA, yB, xB0 } = M;
    const conc = texConcreto(K), aco = K.pintado(0x7c8389), cinza = K.pintado(0x9aa1a6), galv = K.metal(0xb7bdc2, 0.4), zinc = K.metal(0xa8aeb3, 0.35), refl = ds(T, K.metal(0xeef1f3, 0.12)), borr = K.borracha ? K.borracha(0x1b1b1b) : K.pintado(0x1b1b1b), lat = K.metal(0xb08d57, 0.35), porc = K.plastico(0xf1efe8, 0.3);
    /* base de concreto e tronco de pirâmide */
    P.caixa(0.43, hb, 0.43, X(0), hb / 2, 0, conc, { semArred: true });
    P.add(new T.CylinderGeometry(0.203 / Math.SQRT2, 0.22 / Math.SQRT2, hf, 4, 1), conc, X(0), hb + hf / 2, 0, { ry: Math.PI / 4 });
    /* chapa da base, mãos-francesas e chumbadores */
    P.caixa(0.203, 0.005, 0.203, X(0), hb + hf + 0.0025, 0, aco, { semArred: true });
    const tri = new T.Shape(); tri.moveTo(0.029, 0); tri.lineTo(0.079, 0); tri.lineTo(0.029, 0.088); tri.closePath();
    for (let k = 0; k < 4; k++) P.extrudar(tri, 0.006, X(0), yPl, 0, aco, { ry: k * Math.PI / 2 });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const x = X(a * 0.066), z = b * 0.066, y0 = hb + hf;
      P.cil(0.006, 0.006, 0.032, x, y0 + 0.011, z, zinc, { seg: 10 });   /* chumbador: 2,7 cm acima do concreto */
      P.cil(0.0155, 0.0155, 0.003, x, yPl + 0.0015, z, zinc, { seg: 16 }); hex(P, 0.011, 0.01, x, yPl + 0.008, z, zinc, { ry: 0.3 }); });
    /* poste: inteiro, ou aberto em 1/4 para ver os fios por dentro */
    const hp = yT - yPl;
    if (s.fios) { P.add(new T.CylinderGeometry(0.029, 0.029, hp, 24, 1, true, Math.PI * 0.75, Math.PI * 1.5), ds(T, aco), X(0), yPl + hp / 2, 0);
      const cores = [K.plastico(0x111111), K.plastico(0x1d4ed8), K.plastico(0x15803d)];
      cores.forEach((m, i) => { const dz = (i - 1) * 0.008; P.tubo([[X(0.002), 0.02, dz], [X(0.002), hb, dz], [X(0.004), yT - 0.06, dz], [X(0.03), yA + 0.01, dz], [X(xB0 + 0.03), yA + 0.01, dz], [X(xB0 + 0.03), yB + 0.13, dz]], 0.0032, m, { cabo: 1, curvo: true }); });
      P.cil(0.012, 0.012, 0.06, X(0), 0.03, 0, K.plastico(0x2d2d2d), { seg: 12 });   /* eletroduto que sobe do chão pelo meio da base */
    } else P.cil(0.029, 0.029, hp, X(0), yPl + hp / 2, 0, aco, { seg: 24 });
    /* cilindro oco do alto, tampa com calota e 3 parafusos a 120° */
    P.torno([[0.035, yS0], [0.038, yS0], [0.038, yS1 - 0.001], [0.035, yS1 - 0.001]], X(0), 0, 0, aco, { seg: 32 });
    P.torno([[0.038, yS1 - 0.011], [0.039, yS1 - 0.011], [0.039, yS1], [0, yS1]], X(0), 0, 0, aco, { seg: 32 });
    const Rd = (0.039 * 0.039 + 0.004 * 0.004) / (2 * 0.004), thM = Math.asin(0.039 / Rd); P.add(new T.SphereGeometry(Rd, 32, 4, 0, TAU, 0, thM), aco, X(0), yS1 + 0.004 - Rd, 0);
    [Math.PI / 3, Math.PI, 5 * Math.PI / 3].forEach((a) => { const cx = Math.cos(a), cz = Math.sin(a), y = yS0 + 0.035;
      hex(P, 0.008, 0.009, X(cx * (0.038 + 0.0045)), y, cz * (0.038 + 0.0045), aco, { rz: Math.PI / 2, ry: -a });
      hex(P, 0.008, 0.0055, X(cx * (0.038 + 0.009 + 0.00275)), y, cz * (0.038 + 0.009 + 0.00275), zinc, { rz: Math.PI / 2, ry: -a + 0.25 }); });
    /* haste horizontal 6,4 × 10,1 cm, plaqueta "51" e chapa soldada com 4 parafusos */
    P.caixa(0.207 + 0.03, 0.101, 0.064, X(0.038 + 0.1035 - 0.015), yA, 0, aco, { semArred: true });
    P.add(new T.PlaneGeometry(0.06, 0.04), texPlaca51(K), X(0.16), yA, 0.0325);
    P.caixa(0.0015, 0.122, 0.122, X(0.245 + 0.00075), yA, 0, aco, { semArred: true });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const y = yA + a * 0.047, z = b * 0.047;
      P.cil(0.008, 0.008, 0.001, X(0.245 - 0.0005), y, z, zinc, { seg: 14, rz: Math.PI / 2 }); hex(P, 0.0011 / Math.sqrt(3) * 10, 0.003, X(0.245 - 0.001 - 0.0015), y, z, zinc, { rz: Math.PI / 2 });
      hex(P, 0.0063, 0.005, X(xB0 + 0.00175 + 0.0025), y, z, zinc, { rz: Math.PI / 2 }); });
    /* caixa 50 × 35 × 15,1 cm (chapa 1,75 mm) — aberta embaixo, onde fecha a tampa de vidro */
    const t = 0.00175, Hc = 0.151;
    P.caixa(0.5, t, 0.35, X(xB0 + 0.25), yB + Hc - t / 2, 0, cinza, { semArred: true });
    [-1, 1].forEach((k) => P.caixa(0.5, Hc, t, X(xB0 + 0.25), yB + Hc / 2, k * (0.175 - t / 2), cinza, { semArred: true }));
    [0, 1].forEach((k) => P.caixa(t, Hc, 0.35 - 2 * t, X(xB0 + t / 2 + k * (0.5 - t)), yB + Hc / 2, 0, cinza, { semArred: true }));
    /* rebites: 4 em cada lateral, a 9,7 cm */
    [-1, 1].forEach((k) => [-1.5, -0.5, 0.5, 1.5].forEach((i) => P.esfera(0.0035, X(xB0 + 0.25 + i * 0.097), yB + 0.1, k * 0.175, zinc, { seg: 8, segV: 4, thetaL: Math.PI / 2, rx: k * Math.PI / 2 })));
    /* moldura interna (1,5 cm × 3 mm) 2,5 cm acima do fundo e as tiras de borracha (1,5 × 4,5 mm) */
    const yM = yB + 0.025, wi = 0.5 - 2 * t, di = 0.35 - 2 * t;
    [-1, 1].forEach((k) => { P.caixa(wi, 0.003, 0.015, X(xB0 + 0.25), yM + 0.0015, k * (di / 2 - 0.0075), cinza, { semArred: true }); P.caixa(0.015, 0.003, di - 0.03, X(xB0 + 0.25 + k * (wi / 2 - 0.0075)), yM + 0.0015, 0, cinza, { semArred: true });
      P.caixa(wi - 0.004, 0.0045, 0.0015, X(xB0 + 0.25), yM - 0.00225, k * (di / 2 - 0.0075), borr, { semArred: true }); P.caixa(0.0015, 0.0045, di - 0.03, X(xB0 + 0.25 + k * (wi / 2 - 0.0075)), yM - 0.00225, 0, borr, { semArred: true }); });
    /* refletor: meio cilindro e dois semicírculos inclinados com a dobra de 1,5 cm */
    const Rr = 0.128, yR = yB + 0.021, xr0 = xB0 + 0.15, xr1 = xB0 + 0.49;
    P.add(new T.CylinderGeometry(Rr, Rr, xr1 - xr0, 28, 1, true, 0, Math.PI), refl, X((xr0 + xr1) / 2), yR, 0, { rz: Math.PI / 2 });
    [[xr0 + 0.004, -0.36, -1], [xr1 - 0.004, 0.36, 1]].forEach(([x, a, k]) => { const g = new T.CircleGeometry(Rr, 24, 0, Math.PI); g.rotateY(Math.PI / 2); g.rotateZ(a); P.add(g, refl, X(x), yR, 0);
      P.caixa(0.015, 0.001, 2 * Rr, X(x + k * 0.0075), yR, 0, refl, { semArred: true }); });
    /* parte elétrica do lado do poste: reator, ignitor, capacitor, borne e fios */
    P.caixa(0.11, 0.065, 0.085, X(xB0 + 0.075), yB + 0.112, -0.075, K.pintado(0x2b2f33), { semArred: true });
    P.cil(0.017, 0.017, 0.05, X(xB0 + 0.07), yB + 0.12, 0.07, K.plastico(0x111827), { seg: 14, rx: Math.PI / 2 });
    P.cil(0.02, 0.02, 0.07, X(xB0 + 0.12), yB + 0.115, 0.075, K.plastico(0x9ca3af), { seg: 14, rz: Math.PI / 2 });
    P.caixa(0.045, 0.016, 0.05, X(xB0 + 0.03), yB + 0.137, 0.0, K.plastico(0xe5e7eb), { semArred: true });
    [[0x111111, -0.012], [0x1d4ed8, 0], [0xf8fafc, 0.012]].forEach(([cor, dz]) => P.tubo([[X(xB0 + 0.05), yB + 0.137, dz], [X(xB0 + 0.13), yB + 0.142, dz - 0.03], [X(xB0 + 0.3), yB + 0.143, dz * 0.5], [X(xB0 + 0.465), yB + 0.143, dz * 0.5], [X(xB0 + 0.47), yB + 0.1, dz * 0.5]], 0.0022, K.plastico(cor), { cabo: 1, curvo: true }));
    /* soquete E40 de porcelana preso no topo, na ponta oposta ao poste */
    P.cil(0.026, 0.026, 0.05, X(xB0 + 0.465), yB + 0.07, 0, porc, { seg: 20, rz: Math.PI / 2 }); P.caixa(0.03, 0.054, 0.02, X(xB0 + 0.47), yB + 0.122, 0, zinc, { semArred: true });
    /* dobradiças: partes externas soldadas (6 mm, 3,2 × 3,8 cm, 1,2 cm abaixo da caixa), pino Ø 5 mm de 3,2 cm com cabeça de 1,75 mm */
    const xpv = xB0 - 0.008, ypv = yB - 0.006;
    [-0.12, 0.12].forEach((z0) => { [-1, 1].forEach((k) => P.caixa(0.032, 0.038, 0.006, X(xB0 - 0.004), yB - 0.012 + 0.019, z0 + k * 0.0105, aco, { semArred: true }));
      P.cil(0.0025, 0.0025, 0.0305, X(xpv), ypv, z0 + 0.00075, zinc, { seg: 10, rx: Math.PI / 2 }); P.cil(0.0045, 0.0045, 0.00175, X(xpv), ypv, z0 - 0.0145, zinc, { seg: 12, rx: Math.PI / 2 }); });
    /* presilha de pressão na frente: base com 2 parafusos de fenda a 7,5 cm */
    const xf = xB0 + 0.5; P.caixa(0.003, 0.03, 0.095, X(xf + 0.0015), yB + 0.03, 0, zinc, { semArred: true });
    [-0.0375, 0.0375].forEach((z) => { P.cil(0.0045, 0.0045, 0.002, X(xf + 0.004), yB + 0.022, z, zinc, { seg: 12, rz: Math.PI / 2 }); P.caixa(0.0008, 0.0065, 0.0012, X(xf + 0.005), yB + 0.022, z, K.pintado(0x30363b), { semArred: true }); });
    /* PARTES MÓVEIS (animadas no "depois"): alavanca da presilha, tampa de vidro com a parte do meio das dobradiças e a lâmpada */
    const trava = P.sub(X(xf + 0.005), yB + 0.045, 0, {}, (Q) => { Q.caixa(0.006, 0.048, 0.05, 0.003, -0.024, 0, zinc, { semArred: true }); Q.cil(0.003, 0.003, 0.054, 0, 0, 0, zinc, { seg: 8, rx: Math.PI / 2 });
      Q.tubo([[0.004, -0.02, -0.021], [0.003, -0.052, -0.021], [-0.006, -0.055, -0.021], [-0.006, -0.055, 0.021], [0.003, -0.052, 0.021], [0.004, -0.02, 0.021]], 0.0012, zinc); });
    trava.userData.lp362 = 'trava';
    const tampa = P.sub(X(xpv), ypv, 0, {}, (Q) => { const x0 = xB0 + 0.004 - xpv, y0 = yB + 0.00275 - ypv, L = 0.492, D = 0.344, Hl = 0.01775, xc = x0 + L / 2;
      [-1, 1].forEach((k) => { Q.caixa(L, Hl, 0.005, xc, y0 + Hl / 2, k * (D / 2 - 0.0025), aco, { semArred: true }); Q.caixa(0.005, Hl, D - 0.01, xc + k * (L / 2 - 0.0025), y0 + Hl / 2, 0, aco, { semArred: true });
        Q.caixa(L - 0.01, 0.004, 0.017, xc, y0 + 0.002, k * (D / 2 - 0.005 - 0.0085), aco, { semArred: true }); Q.caixa(0.017, 0.004, D - 0.044, xc + k * (L / 2 - 0.005 - 0.0085), y0 + 0.002, 0, aco, { semArred: true }); });
      Q.caixa(L - 0.012, 0.005, D - 0.012, xc, y0 + 0.004 + 0.0025, 0, K.vidro(0xdfe9ee, 0.35), { semArred: true });
      Q.caixa(0.012, 0.006, 0.03, x0 + L + 0.006, yB - 0.004 - ypv, 0, aco, { semArred: true });   /* aba onde a presilha engata */
      [-0.12, 0.12].forEach((z0) => Q.caixa(0.026, 0.018, 0.009, 0.005, 0.001, z0, aco, { semArred: true }));   /* parte do meio (9 mm) */
      const br = Q.sub(xc, y0 + 0.0005, 0, {}, (R) => R.add(new T.PlaneGeometry(L - 0.03, D - 0.03), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, side: T.DoubleSide }), 0, 0, 0, { rx: Math.PI / 2 }));
      br.userData.lp362 = 'brilho'; });
    tampa.userData.lp362 = 'tampa';
    if (s.lampada !== 'nenhuma') {
      const lp = P.sub(X(xB0 + 0.44), yB + 0.07, 0, {}, (Q) => {
        const rosca = K.metal(0xc9ccce, 0.3); Q.cil(0.0195, 0.0195, 0.045, -0.0225, 0, 0, rosca, { seg: 18, rz: Math.PI / 2 }); for (let i = 0; i < 6; i++) Q.toro(0.0195, 0.0022, -0.004 - i * 0.0068, 0, 0, rosca, { seg: 18, segT: 6, ry: Math.PI / 2 });
        Q.cil(0.004, 0.004, 0.004, 0.002, 0, 0, lat, { seg: 10, rz: Math.PI / 2 });
        if (s.lampada === 'led') { Q.cil(0.034, 0.03, 0.16, -0.125, 0, 0, texLed(K), { seg: 16, rz: Math.PI / 2 }); Q.cil(0.022, 0.034, 0.02, -0.05, 0, 0, K.plastico(0xe5e7eb), { seg: 16, rz: Math.PI / 2 }); }
        else { const vid = K.vidro(0xf6f3ea, 0.25); Q.cil(0.024, 0.016, 0.02, -0.055, 0, 0, vid, { seg: 18, rz: Math.PI / 2 }); Q.cil(0.024, 0.024, 0.15, -0.14, 0, 0, vid, { seg: 18, rz: Math.PI / 2 }); Q.esfera(0.024, -0.215, 0, 0, vid, { seg: 18, segV: 8, thetaL: Math.PI / 2, rz: Math.PI / 2 });
          Q.cil(0.0012, 0.0012, 0.15, -0.14, 0.012, 0, K.metal(0x9aa0a6, 0.3), { seg: 5, rz: Math.PI / 2 }); }
        const ar = Q.sub(s.lampada === 'led' ? -0.125 : -0.14, 0, 0, {}, (R) => R.cil(s.lampada === 'led' ? 0.0345 : 0.0048, s.lampada === 'led' ? 0.0305 : 0.0048, s.lampada === 'led' ? 0.161 : (s.lampada === 'vm' ? 0.05 : 0.09), 0, 0, 0, new T.MeshBasicMaterial({ color: 0x555555, transparent: s.lampada === 'led', opacity: 0.55 }), { seg: 12, rz: Math.PI / 2 }));
        ar.userData.lp362 = 'arco';
      });
      lp.userData.lp362 = 'lampada';
    }
  }

  /* ══════════════════════════ SISTEMA DE AR CENTRAL (DUTOS) ══════════════════════════ */
  const PECAS = {
    reto: 'Duto reto (1,2 m)', reto6: 'Duto reto curto (0,6 m)', curvaE: 'Curva 90° à esquerda', curvaD: 'Curva 90° à direita', reducao: 'Redução (75%)',
    derivE: 'Derivação à esquerda → flexível → difusor', derivD: 'Derivação à direita → flexível → difusor', registro: 'Registro (damper) de regulagem',
    difusor: 'Ponta: difusor de teto 4 vias', grelha: 'Ponta: grelha de insuflamento na parede', tampa: 'Ponta: tampa cega',
  };
  const TERMINAIS = new Set(['difusor', 'grelha', 'tampa']);
  const ACC_PAD = { etapa: null, pecas: null, prox: 'reto', fluxo: true, som: true, isol: true, secao: null };
  const SIS = {
    moderno: { rot: 'Split dutado (moderno, inverter, R-32/R-410A)', cor: 0x3b82f6, ini: [-2.2, 2.72, 0], secao: [0.6, 0.3], forro: 2.4, teto: 3.0,
      pecas: ['reto', 'derivD', 'reto', 'derivE', 'reducao', 'reto', 'derivD', 'curvaE', 'reto6', 'difusor'],
      base: ['Condensadora no suporte (área externa)', 'Evaporadora dutada presa na laje por tirantes', 'Linhas frigorígenas de cobre isoladas e dreno', 'Plenum de insuflamento e lona antivibração'],
      fim: ['Retorno: plenum com filtro e grelha no forro', 'Isolamento térmico dos dutos (manta aluminizada)'] },
    antigo: { rot: 'Central antiga (anos 1930–1950): compressor aberto, condensador a água e dutos rebitados', cor: 0x6b7280, ini: [-2.1, 2.62, 0], secao: [0.7, 0.4], forro: null, teto: 3.0, antigo: true,
      pecas: ['reto', 'reto6', 'derivD', 'reto', 'curvaD', 'reto6', 'grelha'],
      base: ['Compressor aberto com volante, correia e motor', 'Condensador casco-e-tubos (água de torre)', 'Gabinete de tratamento de ar: ventilador centrífugo, serpentina e filtros', 'Tubulação de refrigerante e subida do duto (riser)'],
      fim: ['Grelha de retorno na parede do gabinete'] },
    self: { rot: 'Self-contained (gabinete único no piso) com plenum e dutos', cor: 0x0ea5e9, ini: [-1.75, 2.62, 0], secao: [0.55, 0.3], forro: 2.3, teto: 3.0,
      pecas: ['reto', 'derivE', 'reto', 'derivD', 'reto6', 'difusor'],
      base: ['Gabinete self-contained (compressor, condensador e evaporador no mesmo móvel)', 'Plenum de insuflamento sobre o gabinete', 'Subida do duto até o entreforro'],
      fim: ['Retorno: grelha frontal com filtro no gabinete', 'Isolamento térmico dos dutos (manta aluminizada)'] },
    livre: { rot: 'Montagem livre: só a evaporadora dutada — encaixe as peças você mesmo', cor: 0x10b981, ini: [-2.2, 2.72, 0], secao: [0.6, 0.3], forro: 2.4, teto: 3.0,
      pecas: [], base: ['Evaporadora dutada presa na laje por tirantes', 'Plenum de insuflamento'], fim: ['Isolamento térmico dos dutos (manta aluminizada)'] },
  };
  /* [377ª] "certifique-se de que é possível ir ligando várias partes para se construir uma sistematica em um andar inteior com várias salas e entre
     vários andares": a fila de peças virou uma rede em árvore (js/objetos/dutos-377-nucleo.js). `rede` = só os dutos, para sair da boca de uma
     máquina que já está no mapa (fancoil, chiller, self de outro modelo) ou de um "Duto de ar (HVAC)" avulso. */
  SIS.rede = { rot: 'Só a rede de dutos (sai de uma máquina que já está no mapa)', cor: 0x14b8a6, ini: [0, 2.72, 0], secao: [0.5, 0.3], forro: 2.4, teto: 3.0, pecas: ['reto'], base: [], fim: ['Isolamento térmico dos dutos (manta aluminizada)'] };
  const N377 = () => window.Dutos377N;
  const accSis = (o) => SIS[o && o.modelo] || SIS.moderno;
  function accSt(o) {
    const s = Object.assign({}, ACC_PAD, (o && o.acc362) || {}), S = accSis(o);
    if (!Array.isArray(s.pecas)) s.pecas = S.pecas.slice(); s.pecas = s.pecas.filter((p) => PECAS[p]);
    if (!PECAS[s.prox]) s.prox = 'reto'; s.ligado = !(o && o.ligado === false);
    const sec = Array.isArray(s.secao) && s.secao.length === 2 ? s.secao : S.secao; s.secao = [cl(num(sec[0], S.secao[0]), 0.15, 1.5), cl(num(sec[1], S.secao[1]), 0.1, 0.8)];
    s.rede = N377() ? (Array.isArray(s.rede) ? s.rede.filter((c) => c && N377().PECAS[c.p]) : N377().deAntiga(s.pecas)) : [];   /* [377ª] obra antiga: convertida na leitura */
    s.total = S.base.length + s.rede.length + S.fim.length; s.etapa = s.etapa == null ? s.total : cl(Math.round(num(s.etapa, s.total)), 0, s.total); return s;
  }
  function nomesEtapas(o) { const S = accSis(o), s = accSt(o); return S.base.concat(s.rede.map((c, i) => 'Peça ' + (i + 1) + ': ' + N377().PECAS[c.p].rot + (c.p === 'reto' && c.L ? ' de ' + String(Math.round(c.L * 100) / 100).replace('.', ',') + ' m' : '') + (N377().LADOS[c.lado] ? ' ' + N377().LADOS[c.lado] : '')), S.fim); }
  /** [377ª] Alturas da obra. CAUSA do duto dentro da laje: eixo a 2,72 m e teto a 3,0 m eram fixos, e o andar do mapa costuma ter 2,8 m. Num mapa com
   *  mais de um andar (ou quando se pede no painel) o teto passa a ser o do andar, e o duto desce para caber embaixo dele. */
  function accGeo(o, S, s, map) {
    const H = num(s.H, 0) || num(map && map.alturaPiso, 0) || 2.8; let teto = num(s.teto, 0) || 0;
    if (!teto) { const v = map && (map.walls || []).some((w) => (w.piso || 0) > 0) || (map && (map.objects || []).some((x) => (x.piso || 0) > 0)); teto = v ? Math.min(S.teto, H - 0.12) : S.teto; }
    const h = s.secao[1], y = num(s.yd, 0) || (teto >= S.teto - 0.001 ? S.ini[1] : r2(teto - Math.max(h, 0.3) / 2 - 0.06)), forro = s.forro === false || S.forro == null ? null : (num(s.forro, 0) || (teto >= S.teto - 0.001 && !s.yd ? S.forro : r2(y - Math.max(h, 0.3) / 2 - 0.08)));
    return { H, teto, forro, ini: [S.ini[0], y, S.ini[2]], base: 0 };
  }
  const r2 = (v) => Math.round(v * 100) / 100;
  /** Bocas de onde a rede sai: 0 = insuflamento (plenum), 1 = retorno (costas da evaporadora, só nas máquinas dutadas). */
  function accRaizes(S, s, G) {
    const w = s.secao[0], h = s.secao[1], [x, y, z] = G.ini, a = { p: [x, y, z], t: [1, 0, 0], n: [0, 1, 0], w, h };
    return S === SIS.moderno || S === SIS.livre ? [a, { p: [x - 1.45, y, z], t: [-1, 0, 0], n: [0, 1, 0], w: 0.9, h: 0.3 }] : [a];
  }
  const terminou = (pecas) => pecas.length && TERMINAIS.has(pecas[pecas.length - 1]);

  /** percorre as peças a partir do plenum: cursor (posição, ângulo θ — frente = (cos θ, 0, −sin θ) —, largura e altura da seção) */
  function percorrer(S, s) {
    let x = S.ini[0], y = S.ini[1], z = S.ini[2], th = 0, w = s.secao[0], h = s.secao[1]; const out = [];
    const frente = (L) => { x += Math.cos(th) * L; z -= Math.sin(th) * L; };
    s.pecas.forEach((p, i) => {
      const c = { p, i, x, y, z, th, w, h };
      if (p === 'reto' || p === 'reto6') { c.L = p === 'reto' ? 1.2 : 0.6; frente(c.L); }
      else if (p === 'registro') { c.L = 0.3; frente(c.L); }
      else if (p === 'reducao') { c.L = 0.35; c.f = 0.75; frente(c.L); w *= 0.75; }
      else if (p === 'derivE' || p === 'derivD') { c.L = 0.5; c.lado = p === 'derivE' ? 1 : -1; frente(c.L); }
      else if (p === 'curvaE' || p === 'curvaD') { const k = p === 'curvaE' ? 1 : -1, R = Math.max(w, 0.3); c.R = R; c.k = k; const lx = -Math.sin(th), lz = -Math.cos(th); x += Math.cos(th) * R + k * lx * R; z += -Math.sin(th) * R + k * lz * R; th += k * Math.PI / 2; }
      out.push(c);
    });
    return { pecas: out, fim: { x, y, z, th, w, h } };
  }
  function difusor4(Q, K, x, y, z, yDuto) {   /* difusor quadrado 4 vias de 60 × 60 com plenum, colarinho e duto flexível vindo de cima */
    const br = K.pintado(0xf4f4f2), galv = K.metal(0xb7bdc2, 0.4);
    Q.caixa(0.6, 0.012, 0.6, x, y + 0.006, z, br, { semArred: true }); for (let k = 0; k < 4; k++) Q.caixa(0.48 - 0.1 * k, 0.012, 0.48 - 0.1 * k, x, y - 0.004 - 0.008 * k, z, br, { semArred: true });
    Q.caixa(0.42, 0.16, 0.42, x, y + 0.092, z, galv, { semArred: true }); Q.cil(0.1, 0.1, Math.max(0.02, yDuto - y - 0.17), x, (y + 0.17 + yDuto) / 2, z, galv, { seg: 16 });
  }
  function sistemaAr(P, c) {
    const { K, T, obj } = c, S = accSis(obj), s = accSt(obj), E = s.etapa, nb = S.base.length, galv = K.metal(0xb7bdc2, 0.4), cobre = K.metal(0xb87333, 0.35), preto = K.borracha ? K.borracha(0x202020) : K.pintado(0x202020);
    const iso = s.isol && E >= nb + s.rede.length + S.fim.length && !S.antigo, chapa = S.antigo ? texDutoAntigo(K) : (iso ? texManta(K) : galv), flex = texFlex(K), branco = K.pintado(0xf4f4f2), ferro = K.pintado(0x2f3337);
    const map377 = (c.engine && c.engine.mapData) || (window.View3D && View3D._map) || null, G = accGeo(obj, S, s, map377), teto = G.teto, [x0, y0, z0] = G.ini, w0 = s.secao[0], h0 = s.secao[1], vis = (i) => i < E;
    const tirantes = (Q, xs, w, h, yc) => xs.forEach((xx) => { Q.caixa(0.04, 0.012, w + 0.12, xx, -h / 2 - 0.006, 0, ferro, { semArred: true }); [-1, 1].forEach((k) => Q.cil(0.004, 0.004, teto - yc + h / 2, xx, (teto - yc - h / 2) / 2 + 0.0, k * (w / 2 + 0.045), ferro, { seg: 6 })); });
    /* ── máquinas (etapas de base) ── */
    if (S === SIS.moderno || S === SIS.livre) {
      const livre = S === SIS.livre, iEv = livre ? 0 : 1, iPl = livre ? 1 : 3;
      if (!livre && vis(0)) { const cx = -3.0, cz = -1.75; P.caixa(0.85, 0.62, 0.32, cx, 0.36, cz, K.pintado(0xeef0f2), { semArred: true }); P.caixa(0.9, 0.05, 0.38, cx, 0.025, cz, ferro, { semArred: true });
        const hl = P.sub(cx - 0.12, 0.36, cz + 0.17, { gira: { eixo: 'z', vel: 13 }, parte: 'helice' }, (Q) => { for (let i = 0; i < 3; i++) Q.caixa(0.22, 0.004, 0.06, Math.cos(i * TAU / 3) * 0.1, Math.sin(i * TAU / 3) * 0.1, 0, K.plastico(0x2b2d31), { rz: i * TAU / 3, rx: 0.35, semArred: true }); }); hl.userData.acc362 = 'helice';
        for (let i = -6; i <= 6; i++) P.caixa(0.004, 0.45, 0.004, cx - 0.12 + i * 0.022, 0.36, cz + 0.165, ferro, { semArred: true }); P.caixa(0.22, 0.5, 0.012, cx + 0.3, 0.36, cz + 0.162, K.pintado(0xd9dde1), { semArred: true }); }
      if (vis(iEv)) { const ux = x0 - 0.7; P.caixa(0.7, 0.3, 1.1, ux, y0, z0, K.pintado(0xe6e8ea), { semArred: true }); P.caixa(0.04, 0.26, 1.02, ux - 0.36, y0, z0, K.metal(0x9aa0a6, 0.5), { semArred: true });
        for (let i = 0; i < 18; i++) P.caixa(0.004, 0.24, 0.002, ux - 0.382, y0, z0 - 0.48 + i * 0.056, ferro, { semArred: true });
        [-0.45, 0.45].forEach((dz) => [-0.3, 0.3].forEach((dx) => P.cil(0.005, 0.005, teto - y0 - 0.15, ux + dx, (teto + y0 + 0.15) / 2, z0 + dz * 1.08, ferro, { seg: 6 })));
        P.caixa(0.1, 0.08, 0.12, ux + 0.2, y0 - 0.19, z0 + 0.42, K.plastico(0x9ca3af), { semArred: true }); }
      if (!livre && vis(2)) { const ux = x0 - 0.7; [0.008, 0.0125].forEach((r, i) => P.tubo([[ux + 0.1, y0 - 0.06, z0 + 0.56], [ux + 0.1, y0 - 0.06, z0 - 1.75 + 0.1 + i * 0.06], [-3.0 + 0.3, y0 - 0.06, -1.75 + 0.1 + i * 0.06], [-3.0 + 0.3, 0.45, -1.75 + 0.1 + i * 0.06]], r + 0.006, preto));
        P.tubo([[ux - 0.2, y0 - 0.16, z0 + 0.5], [ux - 0.2, y0 - 0.2, z0 + 0.9], [ux - 0.2, 0.1, z0 + 0.9]], 0.012, K.plastico(0xf1f5f9)); }
      if (vis(iPl)) { P.caixa(0.35, h0 + 0.06, Math.max(w0, 0.9), x0 - 0.175, y0, z0, galv, { semArred: true }); P.caixa(0.06, h0 + 0.02, w0 + 0.02, x0 - 0.33, y0, z0, K.pintado(0x1f2937), { semArred: true }); }
    } else if (S === SIS.antigo) {
      const bx = -3.2, bz = 1.2;
      if (vis(0)) { P.caixa(1.3, 0.2, 0.8, bx, 0.1, bz, texConcreto(K), { semArred: true }); P.caixa(0.3, 0.42, 0.34, bx - 0.25, 0.41, bz, K.pintado(0x37503f), { semArred: true }); P.cil(0.075, 0.075, 0.3, bx - 0.25, 0.75, bz, K.pintado(0x37503f), { seg: 14 });
        const vol = P.sub(bx + 0.05, 0.5, bz + 0.22, { gira: { eixo: 'z', vel: 9 }, parte: 'volante' }, (Q) => { Q.cil(0.26, 0.26, 0.05, 0, 0, 0, K.pintado(0x2f3a33), { seg: 28, rx: Math.PI / 2 }); for (let i = 0; i < 6; i++) Q.caixa(0.46, 0.03, 0.02, 0, 0, 0.0, K.pintado(0x2f3a33), { rz: i * Math.PI / 6, semArred: true }); Q.cil(0.05, 0.05, 0.08, 0, 0, 0, ferro, { seg: 12, rx: Math.PI / 2 }); }); vol.userData.acc362 = 'volante';
        P.cil(0.18, 0.18, 0.3, bx + 0.45, 0.45, bz + 0.05, K.pintado(0x334155), { seg: 18, rz: Math.PI / 2 }); P.tubo([[bx + 0.05, 0.76, bz + 0.25], [bx + 0.45, 0.63, bz + 0.25], [bx + 0.45, 0.27, bz + 0.25], [bx + 0.05, 0.24, bz + 0.25]], 0.012, preto, { curvo: true }); }
      if (vis(1)) { P.cil(0.2, 0.2, 1.3, bx, 1.25, bz - 0.15, K.pintado(0x4b5563), { seg: 20, rz: Math.PI / 2 }); [-1, 1].forEach((k) => { P.cil(0.215, 0.215, 0.05, bx + k * 0.66, 1.25, bz - 0.15, ferro, { seg: 20, rz: Math.PI / 2 }); P.caixa(0.06, 1.05, 0.06, bx + k * 0.5, 0.55, bz - 0.15, ferro, { semArred: true }); });
        P.tubo([[bx + 0.7, 1.3, bz - 0.15], [bx + 1.0, 1.3, bz - 0.15], [bx + 1.0, teto, bz - 0.15]], 0.03, K.pintado(0x1e3a8a)); P.tubo([[bx + 0.7, 1.15, bz - 0.15], [bx + 1.15, 1.15, bz - 0.15], [bx + 1.15, teto, bz - 0.15]], 0.03, K.pintado(0x166534)); }
      if (vis(2)) { const gx = -2.6; P.caixa(1.2, 1.9, 1.1, gx, 0.95, 0, K.pintado(0x5b6b73), { semArred: true }); for (let i = 0; i < 9; i++) P.caixa(0.012, 0.03, 0.9, gx - 0.61, 0.35 + i * 0.05, 0, ferro, { semArred: true, rz: 0.5 });
        P.caixa(0.02, 1.6, 0.012, gx + 0.2, 0.95, 0.556, K.pintado(0x4b5a62), { semArred: true }); P.cil(0.025, 0.025, 0.04, gx + 0.15, 1.0, 0.57, K.metal(0xb08d57, 0.3), { seg: 10, rx: Math.PI / 2 }); }
      if (vis(3)) { P.tubo([[bx + 0.45, 0.62, bz + 0.05], [bx + 0.45, 1.75, bz + 0.05], [-2.6, 1.75, 0.45]], 0.014, cobre); P.caixa(0.5, y0 + h0 / 2 - 1.9, w0, -2.35, (1.9 + y0 + h0 / 2) / 2, z0, chapa, { semArred: true });
        P.caixa(0.04, 0.04, w0 + 0.05, -2.6 + 0.25, 1.92, z0, ferro, { semArred: true }); }
    } else if (S === SIS.self) {
      const gx = -2.3;
      if (vis(0)) { P.caixa(1.6, 1.85, 0.8, gx, 0.925, 0, K.pintado(0xe9ecef), { semArred: true }); P.caixa(1.5, 0.6, 0.012, gx, 0.45, 0.406, K.pintado(0xcfd4d9), { semArred: true }); for (let i = 0; i < 12; i++) P.caixa(1.4, 0.006, 0.01, gx, 0.2 + i * 0.045, 0.414, ferro, { semArred: true });
        P.caixa(0.22, 0.14, 0.012, gx + 0.55, 1.5, 0.406, K.tela ? K.tela(0x0f172a) : ferro, { semArred: true }); }
      if (vis(1)) P.caixa(1.0, 0.45, 0.62, gx + 0.2, 2.075, 0, galv, { semArred: true });
      if (vis(2)) P.caixa(0.62, y0 - 2.3 + h0 / 2, w0, x0 - 0.31 + 0.0, (2.3 + y0 + h0 / 2) / 2, z0, chapa, { semArred: true });
    }
    /* ── rede de dutos (árvore de peças) ── [377ª] */
    const N = N377(), raizes = accRaizes(S, s, G), perc = N.percorrer(raizes, s.rede), nR = s.rede.length, comRet = perc.itens.some((it) => it.f.raiz === 1);
    if (raizes[1] && !comRet) perc.pontas = perc.pontas.filter((p) => p.f.raiz !== 1);   /* sem duto de retorno, a grelha no forro da máquina faz o papel */
    const tudo = E >= nb + nR; if (!tudo) perc.pontas = [];
    if (E > nb || (tudo && nR === 0)) window.Dutos377M.desenhar(P, perc, { K, T, geo: G, vis: (k) => vis(nb + k), antigo: !!S.antigo, paredes: window.Dutos377 ? Dutos377.paredesLocais(obj, map377, G) : [], ret: s.ret, mats: { chapa: S.antigo ? chapa : iso ? texFSK377(K) : texGalv377(K), galv: K.pintado(0xb4bbc0), galvF: S.antigo ? ferro : K.pintado(0x98a1a8), ferro: K.pintado(0x59626a), flex, branco, lona: K.pintado(0x1f2937), vermelho: K.pintado(0xdc2626), aviso: new T.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.55, depthWrite: false }) } });
    /* ── retorno ── */
    const iR = nb + nR;
    if (comRet) { P.caixa(0.4, 0.3, 0.9, x0 - 1.25, y0, z0, chapa, { semArred: true }); }   /* [377ª] retorno dutado: a caixa das costas da máquina vira a primeira boca */
    else if (vis(iR) && S !== SIS.livre && S !== SIS.rede) {
      if (S === SIS.antigo) { const g = P.sub(-2.6 + 0.6, 0.6, 0, {}, (Q) => { Q.caixa(0.02, 0.6, 0.8, 0.01, 0, 0, ferro, { semArred: true }); for (let i = 0; i < 12; i++) Q.caixa(0.03, 0.005, 0.76, 0.02, -0.27 + i * 0.05, 0, K.pintado(0x9ca3af), { rz: 0.5, semArred: true }); const gt = Q.sub(0.03, 0, 0, { ry: Math.PI }, () => {}); gt.userData.acc362term = 'retorno'; }); g.userData.acc362ret = true; }
      else if (S === SIS.self) { const g = P.sub(-2.3, 0.45, 0.42, {}, (Q) => { const gt = Q.sub(0, 0, 0.02, { ry: Math.PI / 2 }, () => {}); gt.userData.acc362term = 'retorno'; }); g.userData.acc362ret = true; }
      else { const rx = x0 - 1.25, yF = G.forro == null ? y0 - 0.32 : G.forro; P.caixa(0.4, y0 + 0.15 - yF, 0.9, rx, (y0 + 0.15 + yF) / 2, z0, chapa, { semArred: true }); P.caixa(0.7, 0.02, 1.0, rx, yF, z0, branco, { semArred: true });
        for (let i = 0; i < 20; i++) P.caixa(0.66, 0.025, 0.004, rx, yF - 0.002, z0 - 0.47 + i * 0.05, branco, { semArred: true });
        const g = P.sub(rx, yF - 0.03, z0, {}, () => {}); g.userData.acc362term = 'retorno'; }
    }
  }

  /* ═════════════ animação: tampa, presilha, lâmpada, luz; fluxo de ar e som do ar central ═════════════ */
  const VIVOS = new Set();
  function depoisLuminaria(g, ctx) {
    /* [363ª, lote J] limitação da 362ª: "luminária não muda de escala se as dimensões forem trocadas" — as peças são montadas com as medidas
       reais do pedido (lpMed); agora, com largura/profundidade/altura diferentes das do modelo no painel, o conjunto inteiro é escalado
       (a tampa, a lâmpada e a luz continuam funcionando dentro do grupo escalado). */
    try { const m = ctx.m, sx = ctx.W / m.w, sy = ctx.H / m.h, sz = ctx.D / m.d;
      if ([sx, sy, sz].every((v) => isFinite(v) && v > 0) && [sx, sy, sz].some((v) => Math.abs(v - 1) > 0.005) && !g.getObjectByName('lp-escala363')) {
        const sub = new ctx.T.Group(); sub.name = 'lp-escala363'; while (g.children.length) sub.add(g.children[0]); sub.scale.set(sx, sy, sz); g.add(sub); } } catch (e) { /* ignora */ }
    if (ctx.wf) return; const T = ctx.T, o = ctx.obj, s = lpSt(o), e = { tipo: 'lp', o, g, u: s.tampa ? 1 : 0, q: s.fora ? 1 : 0, w: 0 };
    g.traverse((x) => { const k = x.userData && x.userData.lp362; if (k) e[k] = x; });
    if (e.brilho) e.brilho.traverse((x) => { if (x.isMesh) { x.userData.semPick = true; x.userData.semAssar = true; x.material.color.setHex(LAMP[s.lampada].cor || 0xffffff); e.brilhoMat = x.material; } });
    if (e.arco) e.arco.traverse((x) => { if (x.isMesh) { e.arcoMat = x.material; } });
    if (e.lampada) { e.l0 = e.lampada.position.clone(); const luz = new T.SpotLight(LAMP[s.lampada].cor || 0xffffff, 0, 18, 1.15, 0.65, 1.5); luz.castShadow = false; luz.position.copy(e.l0); luz.position.y -= 0.03; luz.target.position.set(e.l0.x - 0.1, e.l0.y - 4, e.l0.z); g.add(luz); g.add(luz.target); e.luz = luz; }
    if (e.tampa) e.t0 = e.tampa.rotation.z; if (e.trava) e.v0 = e.trava.rotation.z;
    aplicarLp(e, s, 0); VIVOS.add(e);
  }
  function aplicarLp(e, s, dt) {
    const alvoU = s.tampa ? 1 : 0, alvoQ = (s.fora || s.lampada === 'nenhuma') ? 1 : 0;
    if (dt) { const vu = dt / 1.4, vq = dt / 4.2; e.u += cl(alvoU - e.u, -vu, vu); e.q += cl(alvoQ - e.q, -vq, vq); }
    const lat = cl(e.u / 0.3, 0, 1), ang = cl((e.u - 0.3) / 0.7, 0, 1);
    if (e.trava) e.trava.rotation.z = (e.v0 || 0) + lat * 2.0;
    if (e.tampa) e.tampa.rotation.z = (e.t0 || 0) - ang * 1.75;
    if (e.lampada) { const r = cl(e.q / 0.75, 0, 1), d = cl((e.q - 0.75) / 0.25, 0, 1); e.lampada.rotation.x = -r * 6 * TAU; e.lampada.position.set(e.l0.x - r * 0.032 - d * 0.04, e.l0.y - d * 0.16, e.l0.z); e.lampada.visible = e.q < 0.999; }
    const pode = s.acesa && s.lampada !== 'nenhuma' && e.q < 0.02;
    if (dt) e.w = cl(e.w + (pode ? dt / (s.lampada === 'led' ? 0.3 : 3.5) : -dt / 0.4), 0, 1); else e.w = pode ? 1 : 0;
    const w = s.lampada === 'vs' ? e.w * e.w : e.w;   /* o sódio acende rosado e fraco e vai esquentando */
    if (e.luz) { e.luz.intensity = 80 * w; e.luz.visible = w > 0.01; }
    if (e.brilhoMat) { e.brilhoMat.opacity = 0.75 * w; e.brilho.visible = w > 0.01; }
    if (e.arcoMat) e.arcoMat.color.setHex(w > 0.05 ? (LAMP[s.lampada].arco || 0xffffff) : 0x555555);
  }
  function depoisAr(g, ctx) {
    if (ctx.wf) return; const T = ctx.T, o = ctx.obj, e = { tipo: 'ar', o, g, emis: [], t: 0 };
    g.traverse((x) => { const k = x.userData && x.userData.acc362term; if (!k) return;
      const n = k === 'retorno' ? 26 : 40, geo = new T.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const pts = new T.Points(geo, new T.PointsMaterial({ color: k === 'retorno' ? 0xfdba74 : 0x7dd3fc, size: 0.045, transparent: true, opacity: 0.85, depthWrite: false }));
      pts.userData.semPick = true; pts.userData.semAssar = true; pts.frustumCulled = false; x.add(pts);
      const vida = Array.from({ length: n }, (_, i) => ({ t: (i / n) * 2.2, a: Math.random() * TAU, r: Math.random() })); e.emis.push({ k, pts, vida });
    });
    VIVOS.add(e);
  }
  function movParticula(k, v, P3, i) {
    const t = v.t; let x = 0, y = 0, z = 0;
    if (k === 'difusor') { const dir = Math.floor(v.a / (TAU / 4)) * (TAU / 4), sp = 0.15 + v.r * 0.2; const rr = 0.3 + t * (0.9 - t * 0.12); x = Math.cos(dir + (v.r - 0.5) * 0.6) * rr; z = Math.sin(dir + (v.r - 0.5) * 0.6) * rr; y = -0.02 - sp * t * t * 0.45 - t * 0.05; }
    else if (k === 'grelha') { x = 0.05 + t * 0.9; y = (v.r - 0.5) * 0.25 - t * t * 0.12; z = Math.sin(v.a) * 0.25 * (0.5 + t * 0.3); }
    else { const s = 1 - t / 2.2; x = Math.cos(v.a) * 0.9 * s; z = Math.sin(v.a) * 0.9 * s; y = -1.4 * s * (0.4 + v.r * 0.6); }
    P3[i * 3] = x; P3[i * 3 + 1] = y; P3[i * 3 + 2] = z;
  }
  let AUD = null;
  /* [363ª, lote J] limitação da 362ª: "o som só toca depois de um clique na página (regra dos navegadores)" — a regra continua (Chrome,
     Firefox e Safari só deixam o áudio começar depois de um gesto da pessoa), mas agora QUALQUER gesto (tecla, toque, clique, roda do
     mouse, em qualquer lugar do app) destrava o som na hora, e um aviso discreto diz isso uma vez, em vez de o som ficar mudo sem
     explicação quando o mapa abre sozinho ao recarregar a página. */
  let destrava363 = null;
  function destravarSom363(ctxA) {
    if (destrava363) return; const ev = ['pointerdown', 'keydown', 'touchstart', 'wheel'];
    destrava363 = () => { ctxA.resume().then(() => { if (ctxA.state === 'running') ev.forEach((t) => window.removeEventListener(t, destrava363, true)); }).catch(() => {}); };
    ev.forEach((t) => window.addEventListener(t, destrava363, true));
    setTimeout(() => { if (ctxA.state === 'suspended') try { Utils.toast('🔇 O som do ar central começa no primeiro clique ou tecla (regra do navegador para o áudio).', { type: 'info', duration: 4500 }); } catch (e) { /* ignora */ } }, 600);
  }
  function audio() { if (AUD) return AUD; try { const A = new (window.AudioContext || window.webkitAudioContext)(); const n = A.sampleRate * 2, buf = A.createBuffer(1, n, A.sampleRate), d = buf.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = A.createBufferSource(); src.buffer = buf; src.loop = true; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const gAr = A.createGain(); gAr.gain.value = 0; src.connect(lp); lp.connect(gAr); gAr.connect(A.destination); src.start();
    const os = A.createOscillator(); os.type = 'sawtooth'; os.frequency.value = 120; const lp2 = A.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 260; const gH = A.createGain(); gH.gain.value = 0; const lfo = A.createOscillator(), gl = A.createGain(); lfo.frequency.value = 8; gl.gain.value = 0; lfo.connect(gl); gl.connect(gH.gain); os.connect(lp2); lp2.connect(gH); gH.connect(A.destination); os.start(); lfo.start();
    AUD = { A, gAr, gH, gl }; } catch (e) { AUD = { falhou: true }; } return AUD; }
  function noCenario(x, eng) { let p = x; while (p && p.parent) { if (p === eng._group) return true; p = p.parent; } return p === eng._group; }
  const _v = { x: 0, y: 0, z: 0 };
  const m376 = (e, view) => { const s = accSt(e.o); return !!(window.Acess376 && Acess376.on && view && s.ligado && s.som); };   /* [376ª] ondas do modo Acessibilidade */
  function porQuadro(dt, view, eng) {
    let somAr = 0, somH = 0, bate = 0;
    if (eng && VIVOS.size) VIVOS.forEach((e) => {
      if (!noCenario(e.g, eng)) { VIVOS.delete(e); return; }
      if (e.tipo === 'lp') { aplicarLp(e, lpSt(e.o), Math.min(0.1, dt || 0.016)); return; }
      const s = accSt(e.o), on = s.ligado && s.fluxo; e.t += dt || 0.016;
      const muitas = e.emis.length > 14, cam = muitas && view && view._camera;   /* [377ª] rede de um prédio inteiro: só as bocas perto de quem olha soltam partículas */
      e.emis.forEach((m) => { let on1 = on; if (on && cam) { if (!m.w377) m.w377 = m.pts.getWorldPosition(new (window.THREE.Vector3)()); const w = m.w377; on1 = (w.x - cam.x) ** 2 + (w.z - cam.z) ** 2 + 4 * (w.y - (cam.y || 1.6)) ** 2 < 140; } m.pts.visible = on1; if (!on1) return; const P3 = m.pts.geometry.attributes.position.array; m.vida.forEach((v, i) => { v.t += (dt || 0.016) * (0.7 + v.r * 0.5); if (v.t > 2.2) { v.t -= 2.2; v.a = Math.random() * TAU; v.r = Math.random(); } movParticula(m.k, v, P3, i); }); m.pts.geometry.attributes.position.needsUpdate = true; m.pts.material.opacity = 0.85; const gr = window.Acess376 && Acess376.on && Acess376.prefs.ar ? 1.9 : 1; if (m.gr376 !== gr) { m.pts.material.size *= gr / (m.gr376 || 1); m.gr376 = gr; } });   /* [376ª] modo Acessibilidade: partículas maiores */
      if (m376(e, view)) Acess376.cont('acc:' + e.o.id, e.o, { rotulo: 'ar central funcionando', cat: 'maquinas', forca: 0.6 });
      if (s.ligado && s.som && view && view._camera) { const c = view._camera; const wp = e.g.getWorldPosition ? e.g.getWorldPosition(new (window.THREE.Vector3)()) : _v; const d2 = (wp.x - c.x) ** 2 + (wp.y - (c.y || 1.6)) ** 2 + (wp.z - c.z) ** 2, f = 1 / (1 + d2 / 16);
        const S = accSis(e.o); somAr = Math.max(somAr, 0.16 * f); somH = Math.max(somH, (S.antigo ? 0.11 : 0.035) * f); if (S.antigo) bate = Math.max(bate, 0.06 * f); }
    });
    if (somAr > 0.002 || AUD) { const A = audio(); if (A && !A.falhou) { if (A.A.state === 'suspended' && somAr > 0.002) { A.A.resume().catch(() => {}); destravarSom363(A.A); } const t = A.A.currentTime; A.gAr.gain.setTargetAtTime(somAr, t, 0.3); A.gH.gain.setTargetAtTime(somH, t, 0.3); A.gl.gain.setTargetAtTime(bate, t, 0.3); } }
  }

  /* ═════════════ gravação e ações ═════════════ */
  function copias(id) { const out = new Set(); [window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData, window.MapView && MapView._map].forEach((m) => ((m && m.objects) || []).forEach((o) => { if (o.id === id) out.add(o); })); return [...out]; }
  function gravar(id, patch, refazer) {
    if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(id, patch); else copias(id).forEach((x) => Object.assign(x, JSON.parse(JSON.stringify(patch))));
    if (refazer) { let feito = false; try { if (window.InfraTipos && InfraTipos.refazer) { InfraTipos.refazer(id); feito = true; } } catch (e) { /* ignora */ }
      if (!feito) { try { const E = window.View3D && View3D._engine, oe = E && (E.mapData.objects || []).find((x) => x.id === id); if (oe && E.rebuildObjectIncremental) E.rebuildObjectIncremental(oe); } catch (e) { /* ignora */ } } }
    try { if (window.MapView && MapView._map && window.DB && !(window.View3D && View3D._map)) DB.saveMap(MapView._map); } catch (e) { /* ignora */ }
  }
  function lpAcao(o, k) {
    const s = lpSt(o), p = Object.assign({}, o.lp362 || {});
    if (k === 'tampa') p.tampa = !s.tampa;   /* fecha com ou sem lâmpada */
    else if (k === 'lampada') { if (s.lampada === 'nenhuma') { aviso('Escolha uma lâmpada no painel (está "sem lâmpada").', 'warn'); return false; } if (!s.tampa) { aviso('Abra a tampa primeiro (solte a presilha).', 'warn'); return false; } p.fora = !s.fora; }
    else if (k === 'acesa') p.acesa = !s.acesa;
    gravar(o.id, { lp362: p }); return true;
  }
  function accAcao(o, k, v) {
    if (window.Dutos377 && ['encaixar', 'tirar', 'projeto'].includes(k)) return Dutos377.acao(o, k, v);   /* [377ª] a rede em árvore cuida das peças */
    const s = accSt(o), p = Object.assign({}, o.acc362 || {}); let pecas = s.pecas.slice();
    if (k === 'encaixar') { if (terminou(pecas)) { aviso('A ponta já terminou num difusor/grelha/tampa. Tire a última peça para continuar.', 'warn'); return false; } pecas.push(v || s.prox); p.pecas = pecas; p.etapa = null; }
    else if (k === 'tirar') { if (!pecas.length) return false; pecas.pop(); p.pecas = pecas; p.etapa = null; }
    else if (k === 'projeto') { delete p.pecas; p.etapa = null; }
    else if (k === 'etapa') { p.etapa = cl(s.etapa + v, 0, s.total); if (p.etapa === s.total) p.etapa = null; }
    else if (k === 'etapaAbs') { p.etapa = cl(v, 0, s.total); if (p.etapa === s.total) p.etapa = null; }
    gravar(o.id, { acc362: p }, true); return true;
  }

  /* ═════════════ painéis ═════════════ */
  const chk = (k, on, txt, attr) => '<label style="display:flex;gap:6px;font-size:12px;align-items:center"><input type="checkbox" ' + attr + '="' + k + '"' + (on ? ' checked' : '') + '> ' + txt + '</label>';
  const btn = (attr, v, txt, tit) => '<button type="button" class="btn sm" ' + attr + '="' + v + '"' + (tit ? ' title="' + esc(tit) + '"' : '') + ' style="transition:background .15s,transform .08s">' + txt + '</button>';
  function lpPainel(o) {
    const s = lpSt(o);
    return '<div class="map-panel-section lp362"><div class="map-panel-section-title">💡 Luminária pétala (shoebox)</div>'
      + '<label class="map-panel-field"><span>Lâmpada</span><select data-lp="lampada">' + Object.keys(LAMP).map((k) => '<option value="' + k + '"' + (k === s.lampada ? ' selected' : '') + '>' + esc(LAMP[k].rot) + '</option>').join('') + '</select></label>'
      + chk('acesa', s.acesa, 'Acesa (liga mesmo sem energia elétrica no mapa)', 'data-lp') + chk('tampa', s.tampa, 'Tampa de vidro aberta (presilha solta)', 'data-lp')
      + '<label style="display:flex;gap:6px;font-size:12px;align-items:center' + (s.tampa && s.lampada !== 'nenhuma' ? '' : ';opacity:.5') + '" title="Só com a tampa aberta"><input type="checkbox" data-lp="fora"' + (s.fora ? ' checked' : '') + (s.tampa && s.lampada !== 'nenhuma' ? '' : ' disabled') + '> Lâmpada desrosqueada (fora do soquete)</label>' + chk('fios', s.fios, 'Fios por dentro do poste (poste em corte para ver)', 'data-lp')
      + '<label class="map-panel-field"><span>Base de concreto aparente (cm)</span><input type="number" data-lp="base" min="5" max="80" step="1" value="' + Math.round(s.base * 100) + '" style="width:70px"></label>'
      + '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">' + btn('data-lpa', 'tampa', s.tampa ? '🔒 Fechar a tampa' : '🔓 Abrir a tampa') + btn('data-lpa', 'lampada', s.fora ? '🔩 Rosquear a lâmpada' : '🔩 Desrosquear a lâmpada', 'Só com a tampa aberta') + btn('data-lpa', 'estudo', '🔬 Modo estudo') + '</div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">Ver em 3D: E na luminária abre/fecha a presilha e a tampa, troca a lâmpada e acende.</div></div>';
  }
  function lpWire(panel, o, ctx, salvar) {
    const box = panel.querySelector('.lp362'); if (!box) return; const up = (p) => salvar({ lp362: Object.assign({}, o.lp362 || {}, p) });
    box.addEventListener('change', (e) => { const k = e.target.dataset.lp; if (!k) return; if (k === 'lampada') return up({ lampada: e.target.value, fora: false }); if (k === 'base') return up({ base: cl(num(String(e.target.value).replace(',', '.'), 25), 5, 80) / 100 }); up({ [k]: e.target.checked }); });
    box.querySelectorAll('[data-lpa]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.lpa; if (k === 'estudo') { if (window.Estudo362I) Estudo362I.luminaria(); return; } const s = lpSt(o);
      if (k === 'lampada' && !s.tampa) { aviso('Abra a tampa primeiro (solte a presilha).', 'warn'); return; } up(k === 'tampa' ? { tampa: !s.tampa } : { fora: !s.fora }); }));
  }
  function accPainel(o) {
    const s = accSt(o), S = accSis(o), nm = nomesEtapas(o), at = s.etapa ? nm[s.etapa - 1] : 'nada montado ainda';
    return '<div class="map-panel-section acc362"><div class="map-panel-section-title">🌬️ Ar central — montagem</div>'
      + '<div style="font-size:12px;margin-bottom:3px"><b>Etapa ' + s.etapa + ' de ' + s.total + ':</b> ' + esc(at) + '</div>'
      + '<div style="display:flex;gap:4px;align-items:center">' + btn('data-acca', 'ant', '◀', 'Etapa anterior (desmontar)') + '<input type="range" data-acc="etapa" min="0" max="' + s.total + '" value="' + s.etapa + '" style="flex:1">' + btn('data-acca', 'prox', '▶', 'Próxima etapa (montar)') + '</div>'
      + (window.Dutos377 ? Dutos377.painel(o) : '')   /* [377ª] rede em árvore: construir no 3D, no mapa 2D ou pelo projeto automático */
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><label class="map-panel-field"><span>Duto: largura (cm)</span><input type="number" data-accs="0" value="' + Math.round(s.secao[0] * 100) + '" min="15" max="150"></label><label class="map-panel-field"><span>altura (cm)</span><input type="number" data-accs="1" value="' + Math.round(s.secao[1] * 100) + '" min="10" max="80"></label></div>'
      + chk('fluxo', s.fluxo, 'Mostrar o fluxo de ar (insuflamento azul, retorno laranja)', 'data-acc') + chk('som', s.som, 'Som do funcionamento (perto do sistema)', 'data-acc') + (S.antigo ? '' : chk('isol', s.isol, 'Isolamento térmico dos dutos (última etapa)', 'data-acc'))
      + '<div style="margin-top:4px">' + btn('data-acca', 'estudo', '🔬 Modo estudo: ciclo, ar quente × frio, dutos, montagem 3D e história') + '</div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">Ver em 3D: E no sistema abre o construtor; as pontas abertas ficam marcadas em verde.</div></div>';
  }
  function accWire(panel, o, ctx, salvar) {
    const box = panel.querySelector('.acc362'); if (!box) return; const up = (p) => salvar({ acc362: Object.assign({}, o.acc362 || {}, p) });
    if (window.Dutos377) Dutos377.ligarPainel(box, o, up);
    box.addEventListener('change', (e) => { const k = e.target.dataset.acc, ks = e.target.dataset.accs; const s = accSt(o);
      if (ks != null) { const sec = s.secao.slice(); sec[+ks] = num(String(e.target.value).replace(',', '.'), sec[+ks] * 100) / 100; return up({ secao: sec }); }
      if (k === 'etapa') { const v = +e.target.value; return up({ etapa: v >= s.total ? null : v }); } if (k === 'prox') return up({ prox: e.target.value }); if (k) up({ [k]: e.target.checked }); });
    box.querySelectorAll('[data-acca]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.acca, s = accSt(o), p = Object.assign({}, o.acc362 || {});
      if (k === 'estudo') { if (window.Estudo362I) Estudo362I.arCentral(); return; }
      if (k === 'ant' || k === 'prox') { const v = cl(s.etapa + (k === 'ant' ? -1 : 1), 0, s.total); p.etapa = v >= s.total ? null : v; return salvar({ acc362: p }); }
      const pe = s.pecas.slice();
      if (k === 'encaixar') { if (terminou(pe)) { aviso('A ponta já terminou (difusor, grelha ou tampa). Tire a última peça para continuar.', 'warn'); return; } pe.push(s.prox); p.pecas = pe; p.etapa = null; }
      if (k === 'tirar') { pe.pop(); p.pecas = pe; p.etapa = null; } if (k === 'projeto') { delete p.pecas; p.etapa = null; }
      salvar({ acc362: p }); }));
  }

  /* ═════════════ registro ═════════════ */
  function registrar() {
    const O = OD(); if (!O || !O.registrar) return false; if (O.REG['luminaria-petala362']) return true;
    O.registrar('luminaria-petala362', { rotulo: 'Luminária pública pétala retangular (shoebox) — poste de 3 m, tampa de vidro com presilha, lâmpada rosqueável', padrao: 'foto', icone: '💡', semEmpilhar: true, modelos: {
      foto: { rotulo: 'Luminária pétala — base de concreto 43 × 43 cm, tubo Ø 5,8 × 307,9 cm, caixa 50 × 35 × 15,1 cm (medidas do pedido)', info: 'Tampa de vidro em "L" com 2 dobradiças de 3 partes e presilha de pressão; refletor em meio cilindro; lâmpada E40 horizontal; reator do lado do poste', w: 0.97, d: 0.43, h: 3.38, semProto353: true, build: luminaria, depois: depoisLuminaria },
    }, painelExtra: lpPainel, wireExtra: lpWire });
    const md = {}; Object.keys(SIS).forEach((k) => { md[k] = { rotulo: SIS[k].rot, w: k === 'rede' ? 1.2 : 7.2, d: k === 'rede' ? 0.8 : 4.6, h: 3.0, semProto353: true, build: sistemaAr, depois: depoisAr }; });
    O.registrar('ar-central362', { rotulo: 'Sistema de ar central com dutos (montagem por etapas, fluxo de ar, som e modo estudo)', padrao: 'moderno', icone: '🌬️', ligaDesliga: 'Ligado (ventilação, fluxo e som)', naoApoio: true, modelos: md, painelExtra: accPainel, wireExtra: accWire });
    return true;
  }
  function regE() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._lp362) return true; I._lp362 = true;
    const eLp = (m) => m && m.obj && m.obj.tipo === 'luminaria-petala362' && m.dist < 6;
    I.registrar({ id: 'lp362-tampa', prioridade: 24, alvo(m) { if (!eLp(m)) return null; const s = lpSt(m.obj); return { rotulo: s.tampa ? 'fechar a tampa e travar a presilha' : 'soltar a presilha e abrir a tampa', executar: () => lpAcao(m.obj, 'tampa') }; } });
    I.registrar({ id: 'lp362-lamp', prioridade: 23, alvo(m) { if (!eLp(m)) return null; const s = lpSt(m.obj); if (!s.tampa || s.lampada === 'nenhuma') return null; return { rotulo: s.fora ? 'rosquear a lâmpada' : 'desrosquear a lâmpada', executar: () => lpAcao(m.obj, 'lampada') }; } });
    I.registrar({ id: 'lp362-acender', prioridade: 22, alvo(m) { if (!eLp(m)) return null; const s = lpSt(m.obj); return { rotulo: s.acesa ? 'apagar a luminária' : 'acender a luminária', executar: () => lpAcao(m.obj, 'acesa') }; } });
    const eAr = (m) => m && m.obj && m.obj.tipo === 'ar-central362' && m.dist < 8;
    I.registrar({ id: 'acc362-peca', prioridade: 22, alvo(m) { if (!eAr(m)) return null; const s = accSt(m.obj); if (window.Dutos377) return Dutos377.modo3D() ? null : { rotulo: '🌬️ construir a rede de dutos', executar: () => { Dutos377.abrir3D(m.obj.id); return true; } }; if (terminou(s.pecas)) return null; return { rotulo: 'encaixar: ' + PECAS[s.prox], executar: () => accAcao(m.obj, 'encaixar') }; } });
    I.registrar({ id: 'acc362-liga', prioridade: 21, alvo(m) { if (!eAr(m)) return null; const on = m.obj.ligado !== false; return { rotulo: on ? 'desligar o ar central' : 'ligar o ar central', executar: () => gravar(m.obj.id, { ligado: !on }) }; } });
    return true;
  }
  (function t1(n) { if (!registrar() && n < 160) setTimeout(() => t1(n + 1), 250); })(0);
  (function t2(n) { if (!regE() && n < 160) setTimeout(() => t2(n + 1), 250); })(0);
  (function tq(n) { const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) { if (!E._acc362) { E._acc362 = true; E.porQuadro.push(porQuadro); } } else if (n < 160) setTimeout(() => tq(n + 1), 250); })(0);
  window.Objetos362I = { lpSt, lpMed, lpAcao, accSt, accAcao, percorrer, nomesEtapas, SIS, PECAS, LAMP, VIVOS, som: () => AUD, accSis, accGeo, accRaizes, gravar };
})();
