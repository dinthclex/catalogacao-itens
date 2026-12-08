/* js/objetos/lab-mecanica-357.js — [357ª, lote C3] DÍNAMO DIDÁTICO À MANIVELA, PLACA DE LÂMPADAS, MÁQUINA DE WIMSHURST, GERADOR DE VAN DE GRAAFF
 * E PÊNDULO SIMPLES — funcionais e com o modo estudo (window.LabMecanica357).
 *
 * Pedido (verbatim, trechos):
 *  • "o dínamo didático à manivela (ou gerador elétrico manual histórico, muito semelhante aos modelos clássicos de anel de Gramme ...). Dimensões
 *    da placa: 69,9cm (largura) x 22cm (profundidade) x 2,7cm (altura). Distancia-se do chão 3,9cm. A roda maior tem 41,7cm de diâmetro e 2,3cm de
 *    espessura. Uma fita de borracha de 2,3cm de largura circunda as partes externas a roda maior e a roda menor para transmissão do movimento. Há
 *    uma manivela de madeira na roda maior. Deve ser funcional, acender uma lâmpada, por exemplo, para demonstração. Deve ter um objeto com lâmpadas
 *    incadescentes em uma placa com a mesma sistemática de ensino de física. O pé tem o diÂmetro maior de 4cm, seu formato é de 'pé bola torneada',
 *    com Base arredondada (bola achatada) e Pescoço ou gargalo com anel (friso)."
 *  • "Máquina de Wimshurst. O diâmetro da roda é de 30cm e com 3,5mm de espessura. Há duas rodas, distantes 5mm uma da outra. A placa, em baixo,
 *    tem 35,1cm (largura) x 20,1cm (profundidade) x 1,9cm (altura). Distancia-se do chão 3mm."
 *  • "Sobre esses objetos para ensino de física, pesquise por outros e implemente no nosso projeto. Todos funcionais." → gerador de Van de Graaff e
 *    pêndulo simples (além dos instrumentos dos lotes C1 e C2).
 * Funcionamento: E ou 2 cliques na manivela/interruptor liga e desliga; no painel, a rotação e os ajustes. O dínamo é uma SAÍDA de sinal (CC pelo
 * comutador, ou CA) que acende a lâmpada de prova e a placa de lâmpadas ligada nele (e pode ir ao osciloscópio e aos medidores).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet, CC = () => window.CatalogoCasa, LF = () => window.LabFisica357, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const objPorId = (id) => ((mapa() || {}).objects || []).find((o) => o.id === id);
  const fmt = (v, u, c) => (LF() ? LF().fmtSI(v, u, c) : v + ' ' + u);
  const aberto = (o, chave, padrao) => { const a = o && o.abertos; return a && Object.prototype.hasOwnProperty.call(a, chave) ? !!a[chave] : !!padrao; };
  const vivo = (o) => objPorId(o && o.id) || o;

  /* ═══════════════════════ DÍNAMO ═══════════════════════ */
  const R_RODA = 0.2085, R_POLIA = 0.025, RAZAO = R_RODA / R_POLIA;
  const cfgDin = (o) => Object.assign({ rps: 1, tipo: 'cc', prova: true }, (o && o.din357) || {});
  /** tensão do dínamo: E = k·n (n = voltas por segundo do induzido); com a lâmpada ligada a tensão cai um pouco (resistência interna) */
  function tensaoDinamo(o) { const c = cfgDin(o); if (!aberto(o, 'manivela', false)) return 0; return 0.9 * cl(num(c.rps, 1), 0, 4) * RAZAO; }
  function peBola(P, K, x, z, y0, mad) { P.torno([[0, 0], [0.012, 0.001], [0.018, 0.004], [0.02, 0.01], [0.019, 0.018], [0.014, 0.025], [0.011, 0.028], [0.0125, 0.03], [0.0125, 0.032], [0.011, 0.034], [0.012, 0.039], [0, 0.039]], x, y0, z, mad, { seg: 20 }); }
  function dinamo(P, c) {
    const { K, T, W, D, obj } = c, o = obj || {}, cf = cfgDin(o), mad = K.madeira(c.cor || 0x5a2a17), ferro = K.pintado(0x17191b), latao = K.metal(0xc9a54a, 0.3), yP = 0.039, eB = 0.027, yT = yP + eB;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => peBola(P, K, a * (W / 2 - 0.05), b * (D / 2 - 0.035), 0, mad));
    P.caixa(W, eB, D, 0, yP + eB / 2, 0, mad, { r: 0.003 });
    /* coluna de ferro fundido com o mancal da roda grande */
    const xr = W / 2 - 0.18, yA = yT + R_RODA + 0.035, zr = 0.03;
    P.caixa(0.09, 0.012, 0.07, xr, yT + 0.006, -0.02, ferro); P.torno([[0.022, 0], [0.016, 0.03], [0.013, 0.1], [0.015, 0.16], [0.012, 0.2], [0.016, yA - yT - 0.03], [0, yA - yT - 0.03]], xr, yT + 0.012, -0.02, ferro, { seg: 16 });
    P.caixa(0.05, 0.04, 0.05, xr, yA, -0.02, ferro); P.cilDeitado(0.01, 0.08, 'z', xr, yA, 0.01, K.metal(0x9ea3a8, 0.3));
    P.torno([[0, 0], [0.009, 0.004], [0.01, 0.012], [0.006, 0.02], [0, 0.026]], xr + 0.035, yA + 0.02, -0.02, latao, { seg: 14 });   /* acabamento de latão (bolota) */
    /* roda grande (Ø 41,7 × 2,3 cm) com 5 raios curvos, cubo e a manivela de madeira — gira (parte 'roda357') */
    P.sub(xr, yA, zr + 0.012, { parte: 'roda357' }, (Q) => {
      const s = new T.Shape(); s.absarc(0, 0, R_RODA, 0, TAU, false); const h = new T.Path(); h.absarc(0, 0, R_RODA - 0.018, 0, TAU, true); s.holes.push(h); Q.extrudar(s, 0.023, 0, 0, 0, ferro, { curva: 48 });
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5, p = (r, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r, 0]; Q.tubo([p(0.03, 0), p(0.09, 0.35), p(0.15, 0.3), p(R_RODA - 0.012, 0.05)], 0.0075, ferro, { curvo: true }); }
      Q.cilDeitado(0.032, 0.04, 'z', 0, 0, 0, ferro, { seg: 20 }); Q.cilDeitado(0.012, 0.05, 'z', 0, 0, 0.01, K.metal(0x9ea3a8, 0.3));
      const rm = R_RODA - 0.06; Q.cilDeitado(0.007, 0.035, 'z', rm, 0, 0.025, K.metal(0x9ea3a8, 0.3)); Q.torno([[0, 0], [0.012, 0.005], [0.016, 0.03], [0.014, 0.07], [0.009, 0.095], [0, 0.1]], rm, 0, 0.04, K.madeira(0x7a4a22), { seg: 16, rx: Math.PI / 2 });   /* manivela de madeira torneada */
    });
    /* gerador (ferro fundido): base com 4 parafusos, 2 bobinas de campo, culatra, induzido entre as sapatas polares, polia de latão e bornes */
    const xg = -W / 2 + 0.16, zg = -0.01;
    P.caixa(0.13, 0.014, 0.11, xg, yT + 0.007, zg, ferro, { r: 0.004 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cil(0.006, 0.006, 0.006, xg + a * 0.055, yT + 0.017, zg + b * 0.045, K.metal(0x9ea3a8, 0.3), { seg: 6 }));
    [-1, 1].forEach((s) => { P.cil(0.03, 0.03, 0.085, xg + s * 0.033, yT + 0.014 + 0.0425, zg, ferro, { seg: 20 }); P.cil(0.032, 0.032, 0.006, xg + s * 0.033, yT + 0.1, zg, ferro, { seg: 20 }); });
    const yG = yT + 0.135; P.caixa(0.12, 0.03, 0.05, xg, yT + 0.112, zg, ferro, { r: 0.006 }); P.caixa(0.03, 0.05, 0.06, xg - 0.065, yG, zg, ferro); P.caixa(0.03, 0.05, 0.06, xg + 0.065, yG, zg, ferro);
    P.sub(xg, yG + 0.01, zg, { parte: 'induzido357' }, (Q) => { Q.cilDeitado(0.04, 0.05, 'z', 0, 0, 0, K.metal(0x5b4a36, 0.5), { seg: 18 }); for (let i = 0; i < 12; i++) Q.caixa(0.006, 0.084, 0.052, 0, 0, 0, K.metal(0xb87333, 0.4), { rz: i * Math.PI / 12 }); });
    P.sub(xg, yG + 0.01, zr + 0.023, { parte: 'polia357' }, (Q) => { Q.cilDeitado(R_POLIA, 0.023, 'z', 0, 0, 0, latao, { seg: 24 }); Q.cilDeitado(R_POLIA + 0.004, 0.003, 'z', 0, 0, -0.012, latao, { seg: 24 }); Q.cilDeitado(R_POLIA + 0.004, 0.003, 'z', 0, 0, 0.012, latao, { seg: 24 }); Q.cil(0.003, 0.003, 0.03, 0.015, 0, 0.015, K.metal(0x9ea3a8, 0.3), { seg: 6, rx: Math.PI / 2 }); });
    P.cilDeitado(0.006, 0.07, 'z', xg, yG + 0.01, zr - 0.01, K.metal(0x9ea3a8, 0.3));
    [[-0.03, 0xc62828], [0.03, 0x111111]].forEach(([dx, cor]) => { P.torno([[0.005, 0], [0.012, 0.004], [0.013, 0.02], [0.011, 0.024], [0, 0.024]], xg + dx, yT + 0.17, zg - 0.01, latao, { seg: 16 }); P.caixa(0.012, 0.008, 0.02, xg + dx, yT + 0.2, zg - 0.01, K.plastico(cor, 0.4)); });   /* bornes (copinhos de latão) e jacarés */
    /* correia (fita de borracha de 2,3 cm) aberta, em volta da roda e da polia */
    { const c1 = [xr, yA], c2 = [xg, yG + 0.01], dx = c1[0] - c2[0], dy = c1[1] - c2[1], d = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx), b = Math.acos((R_RODA - R_POLIA) / d), pts = [], N = 28;
      for (let i = 0; i <= N; i++) { const a = a0 - b + (2 * b) * i / N; pts.push([c1[0] + Math.cos(a) * (R_RODA + 0.002), c1[1] + Math.sin(a) * (R_RODA + 0.002)]); }
      for (let i = 0; i <= 10; i++) { const a = a0 + b + (TAU - 2 * b) * i / 10; pts.push([c2[0] + Math.cos(a) * (R_POLIA + 0.002), c2[1] + Math.sin(a) * (R_POLIA + 0.002)]); }
      pts.push(pts[0]); const bor = K.borracha(0x111111);
      for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], L = Math.hypot(x2 - x1, y2 - y1); if (L < 1e-5) continue; P.caixa(L + 0.001, 0.003, 0.023, (x1 + x2) / 2, (y1 + y2) / 2, zr + 0.023, bor, { rz: Math.atan2(y2 - y1, x2 - x1) }); } }
    /* lâmpada de prova numa haste de madeira, atrás (opcional) */
    if (cf.prova !== false) { const xs = 0.02, zs = -D / 2 + 0.03; P.caixa(0.016, 0.32, 0.016, xs, yT + 0.16, zs, K.madeira(0x6b3a1c)); P.cil(0.008, 0.008, 0.02, xs, yT + 0.33, zs, K.plastico(0xf2f2ee, 0.5), { seg: 14 }); P.add(new T.SphereGeometry(0.011, 14, 10), K.vidro(0xfff6d8, 0.45), xs, yT + 0.351, zs, { solta: true, parte: 'lampada357' });
      P.tubo([[xg + 0.03, yT + 0.2, zg - 0.01], [xs - 0.05, yT + 0.25, zs + 0.03], [xs, yT + 0.3, zs + 0.005]], 0.0015, K.plastico(0x0f7b4b, 0.5), { curvo: true }); P.tubo([[xg - 0.03, yT + 0.2, zg - 0.01], [xs - 0.08, yT + 0.22, zs + 0.02], [xs + 0.004, yT + 0.31, zs - 0.006]], 0.0015, K.plastico(0xf5f5f5, 0.5), { curvo: true }); }
    /* "manivela" como parte móvel (E liga/desliga o girar) */
    P.sub(xr + R_RODA - 0.06, yA, zr + 0.09, { movel: { chave: 'manivela', tipo: 'gaveta', curso: [0, 0, 0.0001], rotulos: ['girar a manivela', 'parar de girar'] } }, (Q) => Q.caixa(0.02, 0.02, 0.02, 0, 0, 0, K.vidro(0xffffff, 0.01)));
  }
  /* ═══════════════════════ PLACA DE LÂMPADAS ═══════════════════════ */
  const cfgLamp = (o) => Object.assign({ n: 3, vn: 6, ligacao: 'paralelo' }, (o && o.lamp357) || {});
  function brilhoLampadas(o) { const s = LF() && LF().sinalDa(o && o.liga1_357), c = cfgLamp(o); if (!s) return 0; const m = LF().medidas(s), v = s.f ? m.vrms : Math.abs(m.vmed), vl = c.ligacao === 'serie' ? v / c.n : v; return cl(Math.pow(vl / c.vn, 2), 0, 1.6); }
  function placaLampadas(P, c) {
    const { K, T, W, H, D, obj } = c, cf = cfgLamp(obj), mad = K.madeira(c.cor || 0x8a5a33), n = cl(Math.round(cf.n), 1, 5);
    P.caixa(W, 0.02, D, 0, 0.01, 0, mad, { r: 0.002 }); [[-1, 0xc62828], [1, 0x111111]].forEach(([s, cor]) => { P.cil(0.0065, 0.0065, 0.012, s * (W / 2 - 0.025), 0.026, D / 2 - 0.025, K.plastico(cor, 0.4), { seg: 14 }); P.cil(0.0022, 0.0022, 0.013, s * (W / 2 - 0.025), 0.027, D / 2 - 0.025, K.plastico(0x0a0a0a, 0.6), { seg: 8 }); });
    for (let i = 0; i < n; i++) { const x = -W / 2 + W * (i + 0.5) / n; P.cil(0.013, 0.015, 0.025, x, 0.0325, -0.005, K.plastico(0x1a1a1a, 0.5), { seg: 18 }); P.cil(0.008, 0.008, 0.01, x, 0.05, -0.005, K.metal(0xb8a26a, 0.35), { seg: 14 }); P.add(new T.SphereGeometry(0.015, 16, 12), K.vidro(0xfff6d8, 0.45), x, 0.068, -0.005, { solta: true, parte: 'lampada357' }); P.cil(0.0008, 0.0008, 0.012, x, 0.066, -0.005, K.metal(0x444444, 0.5), { seg: 4, rz: Math.PI / 2 }); }
    P.plano(W * 0.6, 0.02, 0, 0.0202, D / 2 - 0.02, K.textura('lamp357r' + n + cf.ligacao, (g, w, h) => { g.fillStyle = '#f4ead0'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = '700 ' + Math.round(h * 0.55) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n + ' × ' + cf.vn + ' V / 0,3 A — ' + cf.ligacao, w / 2, h / 2); }, 256, 32), { rx: -Math.PI / 2 }); void H;
  }
  BORNES(); function BORNES() { const set = () => { const F = LF(); if (!F) { setTimeout(set, 300); return; }
    F.SAIDAS['dinamo-357'] = (o) => { const c = cfgDin(o), v = tensaoDinamo(vivo(o)), fg = cl(num(c.rps, 1), 0, 4) * RAZAO; return [{ id: 'saida', rot: 'Bornes do gerador (' + (c.tipo === 'ca' ? 'CA, anéis' : 'CC, comutador') + ')', sinal: !v ? { dc: 0 } : c.tipo === 'ca' ? { forma: 'seno', f: fg, A: v, off: 0 } : { dc: v } }]; };
    F.BORNES['dinamo-357'] = (o) => { const W = o.largura || 0.699, xg = -W / 2 + 0.16; return [{ id: '+', rot: 'borne vermelho', local: [xg - 0.03, 0.066 + 0.2, -0.02] }, { id: '-', rot: 'borne preto', local: [xg + 0.03, 0.066 + 0.2, -0.02] }]; };
    F.BORNES['placa-lampadas-357'] = (o) => { const W = o.largura || 0.3, D = o.profundidade || 0.12; return [{ id: '+', rot: 'borne vermelho', local: [-(W / 2 - 0.025), 0.03, D / 2 - 0.025] }, { id: '-', rot: 'borne preto', local: [W / 2 - 0.025, 0.03, D / 2 - 0.025] }]; }; }; set(); }

  /* ═══════════════════════ MÁQUINA DE WIMSHURST ═══════════════════════ */
  const cfgWim = (o) => Object.assign({ gap: 20, garrafas: true, rps: 2 }, (o && o.wim357) || {});
  function wimshurst(P, c) {
    const { K, T, W, D, obj } = c, cf = cfgWim(obj), azul = K.pintado(c.cor || 0x2a5aa0), escuro = K.pintado(0x243447), cromo = K.cromo(), acr = K.vidro(0xe8f4f8, 0.28), alu = K.pintado(0xc9cdd2)   /* (alumínio fosco: o metal sem reflexo ficaria preto) */, yb = 0.003, eb = 0.019, yT = yb + eb;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.02, yb, 0.02, a * (W / 2 - 0.02), yb / 2, b * (D / 2 - 0.02), K.borracha(0x222222)));
    P.caixa(W, eb, D, 0, yb + eb / 2, 0, azul, { r: 0.002 });
    const yE = yT + 0.17;   /* eixo dos discos (Ø 30 cm: a borda de baixo fica 2 cm acima da base) */
    [-1, 1].forEach((s) => { P.caixa(0.03, yE + 0.02 - yT, 0.028, 0, yT + (yE + 0.02 - yT) / 2, s * 0.06, escuro); });   /* montantes */
    P.cilDeitado(0.004, 0.14, 'z', 0, yE, 0, K.metal(0x9ea3a8, 0.3));
    [[1, 'discoA357'], [-1, 'discoB357']].forEach(([s, nome]) => P.sub(0, yE, s * 0.00425, { parte: nome }, (Q) => {
      Q.cilDeitado(0.15, 0.0035, 'z', 0, 0, 0, acr, { seg: 64 });
      for (let i = 0; i < 24; i++) { const a = i * TAU / 24, r = 0.11; Q.caixa(0.05, 0.011, 0.0004, Math.cos(a) * r, Math.sin(a) * r, s * 0.002, alu, { rz: a }); }   /* setores de alumínio na face de fora */
      Q.torno([[0.008, 0], [0.02, 0.004], [0.012, 0.025], [0.005, 0.03], [0, 0.03]], 0, 0, s * 0.002, alu, { seg: 20, rx: s * Math.PI / 2 });   /* cubo em cone */
      const ang = s > 0 ? Math.PI / 4 : -Math.PI / 4; void ang;
    }));
    /* barras neutralizadoras (diagonais, cruzadas a 90°) com escovas, uma de cada lado */
    [[1, Math.PI / 4], [-1, -Math.PI / 4]].forEach(([s, a]) => { const z = s * 0.024, L = 0.27; P.caixa(L, 0.004, 0.004, 0, yE, z, cromo, { rz: a }); [-1, 1].forEach((k) => { const x = Math.cos(a) * L / 2 * k, y = yE + Math.sin(a) * L / 2 * k; P.caixa(0.004, 0.004, 0.018, x, y, s * 0.014, cromo); P.cil(0.006, 0.006, 0.008, x, y, s * 0.007, K.metal(0x8a8f94, 0.6), { seg: 8, rx: Math.PI / 2 }); }); });
    /* pentes coletores em "U" dos dois lados e os condutores até o centelhador */
    [-1, 1].forEach((s) => { const x = s * 0.155; P.tubo([[x, yE, 0.03], [x, yE, 0.012], [x, yE - 0.01, 0.012], [x, yE - 0.01, -0.012], [x, yE, -0.012], [x, yE, -0.03]], 0.0035, cromo); P.cil(0.007, 0.007, 0.1, x, yE - 0.06, 0.03, K.plastico(0x15171a, 0.4), { seg: 12 }); });
    P.caixa(0.36, 0.022, 0.022, 0, yE + 0.07, -0.045, azul);   /* barra isolante azul atrás */
    const gap = cl(num(cf.gap, 20), 2, 80) / 1000, rb = 0.012, yS = yE + 0.13, xbA = -gap / 2 - rb, xbB = gap / 2 + rb;
    [[-1, xbA], [1, xbB]].forEach(([s, xb]) => { P.tubo([[s * 0.155, yE, -0.03], [s * 0.155, yE + 0.07, -0.045], [s * 0.06, yS - 0.02, -0.02], [xb + s * 0.01, yS, 0.0]], 0.003, cromo, { curvo: true }); P.esfera(rb, xb, yS, 0, cromo, { seg: 18 }); P.cil(0.006, 0.006, 0.12, xb + s * 0.07, yS - 0.03, 0.03, K.plastico(0x0b0b0b, 0.4), { seg: 10, rz: s * 0.9 }); });
    /* garrafas de Leyden (opcional) */
    if (cf.garrafas !== false) [-1, 1].forEach((s) => { const x = s * 0.12, z = D / 2 - 0.04; P.cil(0.022, 0.022, 0.12, x, yT + 0.06, z, K.vidro(0xeef6f8, 0.3), { seg: 20 }); P.cil(0.0225, 0.0225, 0.07, x, yT + 0.04, z, K.metal(0xc0c4c8, 0.35), { seg: 20 }); [0.077, 0.03].forEach((yy) => P.cil(0.023, 0.023, 0.006, x, yT + yy, z, K.plastico(0x9b1c1c, 0.5), { seg: 20 })); P.cil(0.0015, 0.0015, 0.14, x, yT + 0.13, z, cromo, { seg: 6 }); });
    /* manivela (montante da frente) com polias e correias (uma cruzada) — E gira/para */
    P.cilDeitado(0.02, 0.008, 'z', 0, yT + 0.05, 0.08, alu, { seg: 20 }); P.tubo([[0, yT + 0.05, 0.085], [0, yT + 0.05, 0.11], [0.07, yT + 0.05, 0.11], [0.07, yT + 0.05, 0.135]], 0.004, cromo); P.cil(0.008, 0.008, 0.045, 0.07, yT + 0.05, 0.155, K.plastico(0x111111, 0.4), { seg: 12, rx: Math.PI / 2 });
    [[1, false], [-1, true]].forEach(([s, cruz]) => { const z = s * 0.03; P.tubo(cruz ? [[0.02, yT + 0.05, 0.08], [0, yE - 0.02, z], [-0.02, yT + 0.05, 0.08]] : [[0.02, yT + 0.05, 0.08], [0.01, yE - 0.03, z], [-0.02, yE - 0.03, z], [-0.02, yT + 0.05, 0.08]], 0.0018, K.plastico(0xf0f0f0, 0.6)); });
    P.sub(0.07, yT + 0.05, 0.175, { movel: { chave: 'manivela', tipo: 'gaveta', curso: [0, 0, 0.0001], rotulos: ['girar a manivela', 'parar de girar'] } }, (Q) => Q.caixa(0.03, 0.03, 0.03, 0, 0, 0, K.vidro(0xffffff, 0.01)));
    c.wim357 = { yS, xbA: xbA + rb, xbB: xbB - rb };
  }
  /* ═══════════════════════ VAN DE GRAAFF ═══════════════════════ */
  const cfgVdg = (o) => Object.assign({ dist: 6 }, (o && o.vdg357) || {});
  function vanDeGraaff(P, c) {
    const { K, T, obj } = c, cf = cfgVdg(obj), base = K.pintado(c.cor || 0x2f3338), cromo = K.cromo(), R = 0.125, yC = 0.05 + 0.45;
    P.caixa(0.22, 0.05, 0.2, 0, 0.025, 0, base, { r: 0.006 }); P.cil(0.03, 0.03, 0.45, 0, 0.05 + 0.225, 0, K.vidro(0xeaf4f8, 0.35), { seg: 20 }); P.caixa(0.03, 0.44, 0.002, 0, 0.05 + 0.225, 0, K.borracha(0xb9a074));   /* correia de borracha dentro da coluna */
    P.esfera(R, 0, yC + R * 0.85, 0, K.pintado(0xc4c9ce), { seg: 28 });   /* cúpula de alumínio polido (pintado claro: sem mapa de reflexo o metal fica escuro) */
    const d = cl(num(cf.dist, 6), 1, 30) / 100, xd = R + d + 0.04; P.caixa(0.1, 0.02, 0.1, xd + 0.02, 0.01, 0, base); P.cil(0.006, 0.006, yC + R * 0.85 - 0.02, xd + 0.02, (yC + R * 0.85) / 2, 0, K.plastico(0x111111, 0.4), { seg: 10 }); P.esfera(0.04, xd, yC + R * 0.85, 0, cromo, { seg: 20 });
    P.sub(-0.08, 0.035, 0.1, { movel: { chave: 'liga', tipo: 'gaveta', curso: [0, 0, -0.003], rotulos: ['ligar o motor', 'desligar o motor'] } }, (Q) => Q.caixa(0.02, 0.012, 0.008, 0, 0, 0.004, K.plastico(0xc62828, 0.4)));
    c.vdg357 = { y: yC + R * 0.85, xa: R, xb: xd - 0.04 }; void T;
  }
  /* ═══════════════════════ PÊNDULO SIMPLES ═══════════════════════ */
  const cfgPend = (o) => Object.assign({ L: 0.5, amp: 15, g: 9.81 }, (o && o.pend357) || {});
  function pendulo(P, c) {
    const { K, obj } = c, cf = cfgPend(obj), L = cl(num(cf.L, 0.5), 0.1, 0.9), ac = K.metal(0x9ea3a8, 0.35), yTop = L + 0.12;
    P.caixa(0.25, 0.02, 0.15, 0, 0.01, 0, K.pintado(0x2b2d31)); P.cil(0.006, 0.006, yTop, -0.1, yTop / 2 + 0.02, 0, ac, { seg: 10 }); P.cilDeitado(0.005, 0.12, 'x', -0.05, yTop, 0, ac);
    P.caixa(0.02, 0.025, 0.02, -0.1, yTop, 0, K.plastico(0x111111, 0.5)); P.caixa(0.02, 0.01, 0.01, 0, yTop - 0.005, 0, K.plastico(0x111111, 0.5));
    P.sub(0, yTop - 0.01, 0, { parte: 'pend357' }, (Q) => { Q.cil(0.0006, 0.0006, L, 0, -L / 2, 0, K.plastico(0xf5f5f5, 0.5), { seg: 4 }); Q.esfera(0.02, 0, -L - 0.02, 0, K.metal(0xc9a54a, 0.3), { seg: 18 }); });
    for (let i = -3; i <= 3; i++) P.caixa(0.002, 0.004, 0.02, Math.sin(i * 5 * RAD) * (L + 0.02), yTop - 0.01 - Math.cos(i * 5 * RAD) * (L + 0.02) - 0.03, -0.03, K.plastico(0xffffff, 0.5));   /* escala de ângulo */
    P.sub(0.1, 0.02, 0.075, { movel: { chave: 'solta', tipo: 'gaveta', curso: [0, 0, 0.0001], rotulos: ['soltar o pêndulo', 'parar o pêndulo'] } }, (Q) => Q.caixa(0.02, 0.01, 0.02, 0, 0.005, 0, K.plastico(0x1d4ed8, 0.4)));
    c.pend357 = { L };
  }

  /* ═══════════════════════ animação (um gancho por quadro para todos) ═══════════════════════ */
  const VIVOS = new Set();
  function depois(g, ctx) {
    const o = ctx && ctx.obj; if (!o) return; const T = (ctx && ctx.T) || window.THREE; const P = {}; g.traverse((x) => { const u = x.userData || {}; if (u.parte) { if (/^(roda|polia|induzido|discoA|discoB|pend)357$/.test(u.parte)) P[u.parte] = x; if (u.parte === 'lampada357' && x.isMesh) { x.material = x.material.clone(); (P.lamps = P.lamps || []).push(x); } } if (u.odMovel && /^(manivela|liga|solta)$/.test(u.odMovel.chave)) P.mov = x; });
    const R = { g, obj: o, P, t: 0, V: 0, faisca: 0, ang: 0, w: 0, extra: ctx.wim357 || ctx.vdg357 || ctx.pend357 || null };
    if ((o.tipo === 'wimshurst-357' || o.tipo === 'van-de-graaff-357') && T) { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(16 * 3), 3)); const ln = new T.Line(geo, new T.LineBasicMaterial({ color: 0xe9e3ff, transparent: true, depthWrite: false })); ln.frustumCulled = false; ln.visible = false; ln.userData.semColisao = true; g.add(ln); R.linha = ln; }
    VIVOS.add(R); gancho();
  }
  let _g = false;
  function gancho() {
    const E = window.EnvironmentTimeSystem; if (_g) return; if (!E || !E.porQuadro) { setTimeout(gancho, 500); return; } _g = true;
    E.porQuadro.push((dt) => {
      if (!VIVOS.size) return; dt = Math.min(dt || 0.016, 0.05);
      VIVOS.forEach((R) => {
        let p = R.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { VIVOS.delete(R); return; }
        const o = vivo(R.obj), mv = R.P.mov && R.P.mov.userData.odMovel, on = mv ? (mv.k || 0) > 0.5 : false, t = o.tipo;
        if (t === 'dinamo-357') { const c = cfgDin(o), alvo = on ? cl(num(c.rps, 1), 0, 4) : 0; R.w += (alvo - R.w) * Math.min(1, dt * 2); const a = R.w * TAU * dt; if (R.P.roda357) R.P.roda357.rotation.z -= a; if (R.P.polia357) R.P.polia357.rotation.z -= a * RAZAO; if (R.P.induzido357) R.P.induzido357.rotation.z -= a * RAZAO; const v = 0.9 * R.w * RAZAO, b = cl(Math.pow(v / 6, 2), 0, 1.5); luz(R, b); }
        else if (t === 'placa-lampadas-357') { R.t += dt; if (R.t > 0.15) { R.t = 0; luz(R, brilhoLampadas(o)); } }
        else if (t === 'wimshurst-357') { const c = cfgWim(o), alvo = on ? cl(num(c.rps, 2), 0, 5) : 0; R.w += (alvo - R.w) * Math.min(1, dt * 2); const a = R.w * TAU * dt; if (R.P.discoA357) R.P.discoA357.rotation.z += a; if (R.P.discoB357) R.P.discoB357.rotation.z -= a;
          const Vb = 30 * cl(num(c.gap, 20), 2, 80) / 10, tau = c.garrafas !== false ? 2.2 : 0.6; R.V += (R.w * 55 - R.V) * dt / tau * (R.w > 0 ? 1 : 0.3); if (R.V >= Vb && R.w > 0) { R.V = 0; R.faisca = c.garrafas !== false ? 0.12 : 0.06; } faisca(R, dt, c.garrafas !== false ? 2 : 1); }
        else if (t === 'van-de-graaff-357') { const c = cfgVdg(o); R.V += ((on ? 200 : 0) - R.V) * dt / 3; const Vb = 30 * cl(num(c.dist, 6), 1, 30) * 0.9; if (R.V >= Vb && on) { R.V *= 0.2; R.faisca = 0.08; } faisca(R, dt, 1.5); }
        else if (t === 'pendulo-357') { const c = cfgPend(o), L = cl(num(c.L, 0.5), 0.1, 0.9) + 0.02, gg = cl(num(c.g, 9.81), 0.5, 30); if (on) { if (!R.solto) { R.solto = true; R.ang = cl(num(c.amp, 15), 1, 60) * RAD; R.w = 0; } const steps = 4; for (let i = 0; i < steps; i++) { const h = dt / steps; R.w += -gg / L * Math.sin(R.ang) * h - 0.02 * R.w * h; R.ang += R.w * h; } } else { R.solto = false; R.ang *= 0.9; } if (R.P.pend357) R.P.pend357.rotation.z = R.ang; }
      });
    });
  }
  let _texBrilho = null;
  function texBrilho(T) { if (_texBrilho) return _texBrilho; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,248,220,1)'); rg.addColorStop(0.25, 'rgba(255,214,120,0.75)'); rg.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); _texBrilho = new T.CanvasTexture(cv); return _texBrilho; }
  /** acende as lâmpadas: emissão quente no bulbo (mais opaco) e um halo aditivo do tamanho do brilho */
  function luz(R, b) { const T = window.THREE || (window.View3D && View3D._engine && View3D._engine.THREE); (R.P.lamps || []).forEach((m) => { const mt = m.material; if (!mt.emissive) return; const k = cl(b, 0, 1.4); mt.emissive.setRGB(k, 0.75 * k, 0.3 * cl(b * b, 0, 1.4)); mt.opacity = 0.45 + 0.5 * cl(b, 0, 1);
    if (!m.userData.halo357 && T && T.Sprite) { const sp = new T.Sprite(new T.SpriteMaterial({ map: texBrilho(T), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sp.userData.semColisao = true; sp.position.copy(m.position); sp.raycast = () => {}; m.parent.add(sp); m.userData.halo357 = sp; }
    const h = m.userData.halo357; if (h) { h.visible = b > 0.03; const r = (m.geometry && m.geometry.parameters && m.geometry.parameters.radius) || 0.012; h.scale.setScalar(r * (2 + 5 * cl(b, 0, 1.4))); h.material.opacity = cl(b, 0, 1); } }); }
  function faisca(R, dt, grossa) {
    const L = R.linha, e = R.extra; if (!L || !e) return; if (R.faisca <= 0) { L.visible = false; return; } R.faisca -= dt; L.visible = true; const pos = L.geometry.attributes.position, n = pos.count;
    const xa = e.xbA != null ? e.xbA : e.xa, xb = e.xbB != null ? e.xbB : e.xb, y = e.yS || e.y; for (let i = 0; i < n; i++) { const u = i / (n - 1); pos.setXYZ(i, xa + (xb - xa) * u, y + (i && i < n - 1 ? (Math.random() - 0.5) * 0.012 * grossa : 0), (i && i < n - 1 ? (Math.random() - 0.5) * 0.01 : 0)); } pos.needsUpdate = true;
  }

  /* ═══════════════════════ painéis ═══════════════════════ */
  const sec = (t, h) => '<div class="map-panel-section lmc357"><div class="map-panel-section-title">' + t + '</div>' + h + '</div>';
  const campo = (rot, html) => '<label class="map-panel-field"><span>' + rot + '</span>' + html + '</label>';
  const inum = (k, v, a, b, st) => '<input type="number" data-lmc="' + k + '" value="' + v + '" min="' + a + '" max="' + b + '" step="' + (st || 'any') + '">';
  const sel = (k, ops, v) => '<select data-lmc="' + k + '">' + ops.map(([a, b]) => '<option value="' + esc(a) + '"' + (String(a) === String(v) ? ' selected' : '') + '>' + esc(b) + '</option>').join('') + '</select>';
  const bt = (k) => '<button type="button" class="btn secondary sm" data-estudo357="' + k + '" style="width:100%;margin-top:6px">🔬 Modo estudo</button>';
  const E_ = '<div style="font-size:11.5px;opacity:.75">No Ver em 3D: E ou 2 cliques na manivela (ou no interruptor) liga e desliga.</div>';
  function painel(o) {
    if (o.tipo === 'dinamo-357') { const c = cfgDin(o), v = 0.9 * cl(num(c.rps, 1), 0, 4) * RAZAO; return sec('⚙️ Dínamo', campo('Manivela (voltas por segundo)', inum('din.rps', c.rps, 0.2, 4, 0.1)) + campo('Saída', sel('din.tipo', [['cc', 'CC (comutador — anel de Gramme)'], ['ca', 'CA (anéis coletores)']], c.tipo)) + campo('Lâmpada de prova na haste', sel('din.prova', [['1', 'Sim'], ['0', 'Não']], c.prova === false ? '0' : '1')) + '<div style="font-size:11.5px">Girando: induzido a ' + (Math.round(c.rps * RAZAO * 60)) + ' rpm (polia ' + RAZAO.toFixed(1).replace('.', ',') + '× menor) → <b>' + fmt(v, 'V') + '</b></div>' + E_ + bt('dinamo-357')); }
    if (o.tipo === 'placa-lampadas-357') { const c = cfgLamp(o), opts = [['', '— nada —']]; ((mapa() || {}).objects || []).forEach((x) => (LF() ? LF().saidasDe(x) : []).forEach((s) => opts.push([x.id + '|' + s.id, (x.nome || x.tipo) + ' › ' + s.rot]))); return sec('💡 Placa de lâmpadas', campo('Ligada em', '<select data-lmc="liga">' + opts.map(([a, b]) => '<option value="' + esc(a) + '"' + (a === (o.liga1_357 ? o.liga1_357.obj + '|' + o.liga1_357.saida : '') ? ' selected' : '') + '>' + esc(b) + '</option>').join('') + '</select>') + campo('Lâmpadas', sel('lamp.n', [1, 2, 3, 4, 5].map((n) => [n, n]), c.n)) + campo('Ligação', sel('lamp.ligacao', [['paralelo', 'Paralelo (cada uma com a tensão toda)'], ['serie', 'Série (a tensão se divide)']], c.ligacao)) + '<div style="font-size:11.5px">Brilho agora: ' + Math.round(brilhoLampadas(o) * 100) + ' %</div>' + bt('dinamo-357')); }
    if (o.tipo === 'wimshurst-357') { const c = cfgWim(o); return sec('⚡ Máquina de Wimshurst', campo('Distância entre as esferas (mm)', inum('wim.gap', c.gap, 2, 80, 1)) + campo('Garrafas de Leyden', sel('wim.garrafas', [['1', 'Ligadas (faíscas maiores, mais espaçadas)'], ['0', 'Desligadas']], c.garrafas === false ? '0' : '1')) + campo('Manivela (voltas/s)', inum('wim.rps', c.rps, 0.5, 5, 0.5)) + '<div style="font-size:11.5px">Faísca quando a tensão passa de ~' + Math.round(30 * c.gap / 10) + ' kV (3 kV por mm de ar).</div>' + E_ + bt('wimshurst-357')); }
    if (o.tipo === 'van-de-graaff-357') { const c = cfgVdg(o); return sec('⚡ Gerador de Van de Graaff', campo('Distância da esfera de descarga (cm)', inum('vdg.dist', c.dist, 1, 30, 0.5)) + E_ + bt('van-de-graaff-357')); }
    if (o.tipo === 'pendulo-357') { const c = cfgPend(o), L = cl(num(c.L, 0.5), 0.1, 0.9) + 0.02; return sec('🕰️ Pêndulo simples', campo('Comprimento do fio (m)', inum('pend.L', c.L, 0.1, 0.9, 0.01)) + campo('Ângulo de soltura (°)', inum('pend.amp', c.amp, 1, 60, 1)) + campo('Gravidade', sel('pend.g', [[9.81, 'Terra (9,81 m/s²)'], [1.62, 'Lua (1,62)'], [3.71, 'Marte (3,71)'], [24.79, 'Júpiter (24,79)']], c.g)) + '<div style="font-size:11.5px">Período T = 2π√(L/g) = <b>' + (TAU * Math.sqrt(L / c.g)).toFixed(2).replace('.', ',') + ' s</b> (pequenas oscilações).</div>' + E_ + bt('pendulo-357')); }
    return '';
  }
  function ligar(panel, obj, ctx, salvar) {
    panel.querySelectorAll('.lmc357 [data-lmc]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.lmc; if (k === 'liga') { const v = el.value, i = v.indexOf('|'); salvar({ liga1_357: v ? { obj: v.slice(0, i), saida: v.slice(i + 1) } : undefined }); return; }
      const [grp, campo2] = k.split('.'), ch = grp + '357', cur = Object.assign({}, obj[ch] || {}); let v = el.value; if (campo2 === 'prova' || campo2 === 'garrafas') v = v === '1'; else if (campo2 !== 'tipo' && campo2 !== 'ligacao') v = num(v, 0); cur[campo2] = v; salvar({ [ch]: cur });
    }));
  }

  /* ═══════════════════════ MODO ESTUDO ═══════════════════════ */
  const ES = window.LabEstudos357 = window.LabEstudos357 || {};
  ES['dinamo-357'] = function () {
    const E = window.EstudoLab357, D = E.D;
    E.abrir({ titulo: 'Dínamo (gerador à manivela) e lâmpadas', icone: '⚙️', st: { rps: 1, ca: false, carga: true },
      abas: [
        { k: 'espira', rot: '🧲 Espira girando no ímã', ctl: [{ k: 'rps', rot: 'Rotação (voltas/s)', tipo: 'range', min: 0, max: 2, step: 0.05 }, { k: 'ca', rot: 'anéis (CA) em vez de comutador', tipo: 'check' }],
          desenhar(g, W, H, st) { const cx = W * 0.3, cy = H * 0.45, R = Math.min(W, H) * 0.22; st.fase = (st.fase || 0) + st.rps * TAU * 0.016 * (st.vel || 1); const a = st.t * st.rps * TAU;
            g.fillStyle = '#b91c1c'; g.fillRect(cx - R * 1.9, cy - R * 0.8, R * 0.5, R * 1.6); g.fillStyle = '#1d4ed8'; g.fillRect(cx + R * 1.4, cy - R * 0.8, R * 0.5, R * 1.6); D.texto(g, 'N', cx - R * 1.65, cy, '#fff', 18, 'center'); D.texto(g, 'S', cx + R * 1.65, cy, '#fff', 18, 'center');
            for (let k = -2; k <= 2; k++) D.seta(g, cx - R * 1.35, cy + k * R * 0.3, cx + R * 1.35, cy + k * R * 0.3, 'rgba(148,163,184,.4)', 1);
            const w2 = Math.abs(Math.cos(a)) * R; g.strokeStyle = '#f59e0b'; g.lineWidth = 6; g.strokeRect(cx - w2, cy - R * 0.7, 2 * w2, R * 1.4);
            const x = W * 0.58, w = W * 0.38, y = H * 0.2, h = H * 0.5; D.grade(g, x, y, w, h, 8, 4); D.curva(g, x, y, w, h, (u) => { const v = Math.sin(TAU * (u * 2) - a + TAU * 2); return st.ca ? 0.8 * v : 0.8 * Math.abs(v); }, '#4ade80', 2.2); D.texto(g, st.ca ? 'CA (anéis coletores)' : 'CC pulsante (comutador)', x + w / 2, y - 10, '#4ade80', 12, 'center'); },
          texto: (st) => '<h4>Gerar eletricidade girando</h4><p>Uma espira (bobina) girando entre os polos de um ímã tem o <b>fluxo magnético</b> que a atravessa mudando o tempo todo: máximo quando ela está de frente para os polos, zero quando está de lado. Pela lei de <b>Faraday</b>, essa variação induz uma tensão: <b>ε = N·B·A·ω·sen(ωt)</b> — uma senoide, maior quanto mais rápido gira.</p><p>' + (st.ca ? 'Ligada em <b>anéis coletores</b>, a tensão sai alternada (CA), como num alternador.' : 'Com o <b>comutador</b> (um anel partido em lâminas, com escovas), a ligação é invertida a cada meia volta: a tensão sai sempre do mesmo lado — <b>corrente contínua</b> pulsante. Com muitas bobinas (o <b>anel de Gramme</b>, 1871), as pulsações se somam e a CC fica quase lisa.') + '</p><p>No dínamo da sala: a <b>roda grande</b> (Ø 41,7 cm) puxa a <b>polia</b> (Ø 5 cm) pela correia: o induzido gira <b>' + RAZAO.toFixed(1).replace('.', ',') + ' vezes</b> mais rápido que a manivela. Agora: ' + st.rps.toFixed(2).replace('.', ',') + ' volta/s na manivela = ' + Math.round(st.rps * RAZAO * 60) + ' rpm no induzido.</p>' },
        { k: 'energia', rot: '💡 Da manivela à lâmpada', ctl: [{ k: 'rps', rot: 'Rotação (voltas/s)', tipo: 'range', min: 0, max: 2, step: 0.05, texto: true }, { k: 'carga', rot: 'lâmpada ligada', tipo: 'check', }],
          desenhar(g, W, H, st) { const v = 0.9 * st.rps * RAZAO, P = st.carga ? v * v / 20 : 0, b = cl(P / 1.8, 0, 1.5), cx = W * 0.7, cy = H * 0.45, gr = g.createRadialGradient(cx, cy, 4, cx, cy, 90); gr.addColorStop(0, 'rgba(255,240,180,' + cl(b, 0, 1) + ')'); gr.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 90, 0, TAU); g.fill(); g.strokeStyle = '#fbbf24'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 26, 0, TAU); g.stroke();
            const a = st.t * st.rps * TAU, x0 = W * 0.25; g.strokeStyle = '#64748b'; g.lineWidth = 5; g.beginPath(); g.arc(x0, cy, 70, 0, TAU); g.stroke(); g.strokeStyle = '#a16207'; g.lineWidth = 8; g.beginPath(); g.moveTo(x0, cy); g.lineTo(x0 + Math.cos(a) * 60, cy + Math.sin(a) * 60); g.stroke();
            D.texto(g, 'tensão ' + fmt(v, 'V') + ' · potência na lâmpada ' + fmt(P, 'W'), W / 2, H - 50, '#fde68a', 14, 'center'); D.texto(g, st.carga ? 'com a lâmpada ligada, a manivela fica mais PESADA (Lenz)' : 'sem carga, a manivela gira leve', W / 2, H - 25, '#94a3b8', 13, 'center'); },
          texto: () => '<h4>Energia: do braço para a luz</h4><p>A lâmpada só acende se alguém fizer força: a energia elétrica vem do <b>trabalho</b> na manivela. Quando a lâmpada está ligada, passa corrente pelas bobinas do induzido; essa corrente, dentro do campo, sofre uma força que se <b>opõe</b> ao giro (lei de <b>Lenz</b>) — por isso a manivela fica mais pesada. Sem lâmpada (circuito aberto), não há corrente e a manivela gira leve.</p><p>A <b>placa de lâmpadas</b> ligada no dínamo mostra isso: girando mais rápido, a tensão sobe e o brilho cresce com o quadrado da tensão (P = V²/R). Em <b>série</b>, as lâmpadas dividem a tensão e brilham menos.</p>' },
      ],
      roteiro: [{ aba: 'espira', txt: 'A espira girando no campo do ímã tem o fluxo variando: aparece uma tensão senoidal.', st: { ca: true } }, { aba: 'espira', txt: 'O comutador inverte a ligação a cada meia volta: a tensão sai sempre positiva — corrente contínua.', st: { ca: false } }, { aba: 'energia', txt: 'Mais rápido, mais tensão e mais luz; mas a manivela fica pesada: a energia vem do seu braço.', st: { rps: 1.5 } }] });
  };
  ES['wimshurst-357'] = function () {
    const E = window.EstudoLab357, D = E.D;
    E.abrir({ titulo: 'Máquina de Wimshurst', icone: '⚡', st: { gap: 20, jarras: true },
      abas: [
        { k: 'disco', rot: '⚡ Discos, setores e escovas', desenhar(g, W, H, st) { const cx = W * 0.4, cy = H / 2, R = Math.min(W, H) * 0.38, a = st.t * 1.2;
            [[1, '#38bdf8', 0], [-1, '#f472b6', 6]].forEach(([s, cor, off]) => { for (let i = 0; i < 24; i++) { const an = s * a + i * TAU / 24, x = cx + off + Math.cos(an) * R * 0.75, y = cy + Math.sin(an) * R * 0.75, q = Math.sin(an + (s > 0 ? 0.8 : -0.8)) > 0 ? '+' : '−'; g.fillStyle = cor; g.globalAlpha = 0.7; g.fillRect(x - 6, y - 3, 12, 6); g.globalAlpha = 1; D.texto(g, q, x, y - 10, q === '+' ? '#f87171' : '#60a5fa', 11, 'center'); } });
            g.strokeStyle = '#cbd5e1'; g.lineWidth = 3; [Math.PI / 4, -Math.PI / 4].forEach((an) => { g.beginPath(); g.moveTo(cx + Math.cos(an) * R, cy + Math.sin(an) * R); g.lineTo(cx - Math.cos(an) * R, cy - Math.sin(an) * R); g.stroke(); });
            D.caixa(g, cx - R - 30, cy - 20, 18, 40, '#e2e8f0', null, '', '#111'); D.caixa(g, cx + R + 12, cy - 20, 18, 40, '#e2e8f0', null, '', '#111'); D.texto(g, '− coletor', cx - R - 22, cy + 34, '#60a5fa', 12, 'center'); D.texto(g, '+ coletor', cx + R + 20, cy + 34, '#f87171', 12, 'center'); },
          texto: () => '<h4>Uma "máquina de influência"</h4><p>Dois discos de acrílico giram em sentidos <b>opostos</b>, cada um com setores de alumínio. Uma pequena carga num setor de um disco <b>induz</b> carga oposta no setor que passa na frente, no outro disco; nesse momento, a <b>barra neutralizadora</b> (com as escovas) liga dois setores opostos do mesmo disco e deixa a carga induzida ficar. Cada volta reforça a anterior: a carga cresce como uma bola de neve (nem é preciso esfregar nada — começa com uma carga mínima do ambiente).</p><p>Nos lados, os <b>pentes coletores</b> recolhem as cargas: um lado fica <b>positivo</b> e o outro <b>negativo</b>, até dezenas de milhares de volts.</p>' },
        { k: 'faisca', rot: '🌩 Garrafa de Leyden e faísca', ctl: [{ k: 'gap', rot: 'Distância (mm)', tipo: 'range', min: 2, max: 60, step: 1, texto: true }, { k: 'jarras', rot: 'garrafas de Leyden', tipo: 'check', texto: true }],
          desenhar(g, W, H, st) { const Vb = 3 * st.gap, tau = st.jarras ? 2.2 : 0.6, per = -tau * Math.log(1 - Math.min(0.97, Vb / 50 / 1.0)) || 1, ph = (st.t % Math.max(0.3, per)) / Math.max(0.3, per), V = Vb * ph;
            const x = 40, y = 30, w = W * 0.5, h = H - 80; D.grade(g, x, y, w, h, 6, 5); g.strokeStyle = '#facc15'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 200; i++) { const u = i / 200, tt = (st.t - (1 - u) * 3), p2 = ((tt % per) + per) % per / per; const yy = y + h - p2 * h * 0.9; if (i) g.lineTo(x + u * w, yy); else g.moveTo(x + u * w, yy); } g.stroke(); D.texto(g, 'tensão nas esferas (rompe em ' + Vb + ' kV)', x + w / 2, y - 12, '#facc15', 12, 'center');
            const cx = W * 0.78, cy = H * 0.45, gp = st.gap * 2; g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(cx - gp / 2 - 22, cy, 22, 0, TAU); g.fill(); g.beginPath(); g.arc(cx + gp / 2 + 22, cy, 22, 0, TAU); g.fill();
            if (ph > 0.93) { g.strokeStyle = '#ede9fe'; g.shadowColor = '#a78bfa'; g.shadowBlur = 20; g.lineWidth = st.jarras ? 4 : 2; g.beginPath(); for (let i = 0; i <= 10; i++) { const xx = cx - gp / 2 + gp * i / 10, yy = cy + (i % 10 ? (Math.random() - 0.5) * 18 : 0); if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke(); g.shadowBlur = 0; } D.texto(g, 'V = ' + Math.round(V) + ' kV', cx, cy + 60, '#e2e8f0', 13, 'center'); },
          texto: (st) => '<h4>Guardar a carga e soltar de uma vez</h4><p>As <b>garrafas de Leyden</b> (1745) são os primeiros <b>capacitores</b>: um vidro com metal por dentro e por fora. Ligadas aos coletores, guardam muito mais carga na mesma tensão: a máquina demora mais para chegar à tensão de ruptura, e a faísca, quando sai, é <b>mais grossa e barulhenta</b>. ' + (st.jarras ? 'Agora ligadas.' : 'Agora desligadas: faíscas finas e frequentes.') + '</p><p>O ar é isolante até uns <b>3 kV por milímetro</b> (rigidez dielétrica). Com ' + st.gap + ' mm entre as esferas, a faísca salta em ~<b>' + 3 * st.gap + ' kV</b>: o ar ioniza, vira plasma, conduz por um instante, aquece e se expande — o estalo é um trovão em miniatura. A luz é de nitrogênio e oxigênio excitados.</p>' },
      ],
      roteiro: [{ aba: 'disco', txt: 'Os discos giram em sentidos opostos; a carga de um setor induz carga oposta no outro disco, e as escovas deixam essa carga ficar.' }, { aba: 'faisca', txt: 'A tensão sobe até o ar entre as esferas romper: a faísca.', st: { gap: 20 } }, { aba: 'faisca', txt: 'Com as garrafas de Leyden a carga guardada é maior: a faísca demora mais e sai mais forte.', st: { jarras: true } }] });
  };
  ES['van-de-graaff-357'] = function () {
    const E = window.EstudoLab357, D = E.D;
    E.abrir({ titulo: 'Gerador de Van de Graaff', icone: '⚡', st: {},
      abas: [{ k: 'correia', rot: '⚡ A correia leva a carga', desenhar(g, W, H, st) { const cx = W * 0.4, top = H * 0.2, bot = H * 0.85, R = 70; g.fillStyle = '#94a3b8'; g.beginPath(); g.arc(cx, top, R, 0, TAU); g.fill(); g.strokeStyle = '#b9a074'; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - 12, top); g.lineTo(cx - 12, bot); g.moveTo(cx + 12, top); g.lineTo(cx + 12, bot); g.stroke();
            for (let i = 0; i < 8; i++) { const u = ((i / 8 + st.t * 0.3) % 1); D.texto(g, '+', cx - 12, bot - u * (bot - top), '#f87171', 14, 'center'); }
            const q = Math.min(40, Math.floor(st.t * 4) % 60); for (let i = 0; i < q; i++) { const a = i / 40 * TAU; D.texto(g, '+', cx + Math.cos(a) * (R + 8), top + Math.sin(a) * (R + 8), '#f87171', 12, 'center'); } D.texto(g, 'a carga fica na SUPERFÍCIE de fora da esfera', cx + R + 20, top - R - 10, '#fde68a', 12); },
        texto: () => '<h4>Uma escada rolante de cargas</h4><p>Embaixo, a correia de borracha esfrega num rolete (ou passa por um pente ligado a uma fonte) e ganha carga; o motor a leva para cima, dentro da coluna isolante. Lá em cima, um <b>pente</b> retira a carga da correia e ela vai para a <b>esfera</b> de metal. Como cargas iguais se repelem, elas se espalham pela <b>superfície de fora</b> da esfera — e por isso dá para continuar trazendo carga mesmo com a esfera já cheia (o campo dentro de um condutor é zero, a gaiola de Faraday).</p><p>A tensão chega a centenas de milhares de volts, mas a corrente é minúscula. Aproximando a <b>esfera de descarga</b> (ligada à terra), salta uma faísca quando o campo passa de ~3 kV/mm.</p>' }] });
  };
  ES['pendulo-357'] = function () {
    const E = window.EstudoLab357, D = E.D;
    E.abrir({ titulo: 'Pêndulo simples', icone: '🕰️', st: { L: 0.5, g: 9.81, amp: 15 },
      abas: [{ k: 'periodo', rot: '🕰 Período', ctl: [{ k: 'L', rot: 'L (m)', tipo: 'range', min: 0.1, max: 2, step: 0.05, texto: true }, { k: 'g', rot: 'g', tipo: 'select', ops: [[9.81, 'Terra'], [1.62, 'Lua'], [3.71, 'Marte'], [24.79, 'Júpiter']], texto: true }, { k: 'amp', rot: 'Amplitude (°)', tipo: 'range', min: 2, max: 60, step: 1, texto: true }],
          desenhar(g, W, H, st) { const T0 = TAU * Math.sqrt(st.L / st.g), a = st.amp * RAD * Math.cos(TAU * st.t / T0), cx = W * 0.3, cy = 40, Lp = Math.min(H - 100, 120 + st.L * 140); g.strokeStyle = '#e2e8f0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * Lp, cy + Math.cos(a) * Lp); g.stroke(); g.fillStyle = '#c9a54a'; g.beginPath(); g.arc(cx + Math.sin(a) * Lp, cy + Math.cos(a) * Lp, 14, 0, TAU); g.fill();
            const x = W * 0.55, w = W * 0.4, y = 40, h = H * 0.4; D.grade(g, x, y, w, h, 8, 4); D.curva(g, x, y, w, h, (u) => st.amp / 60 * Math.cos(TAU * (st.t - (1 - u) * 3 * T0) / T0), '#38bdf8', 2); D.texto(g, 'θ(t)', x, y - 10, '#38bdf8', 12); D.texto(g, 'T = ' + T0.toFixed(2).replace('.', ',') + ' s', x + w / 2, y + h + 24, '#fde68a', 18, 'center'); },
          texto: (st) => '<h4>T = 2π√(L/g)</h4><p>Para ângulos pequenos, o período do pêndulo <b>não depende da massa</b> nem da amplitude — só do comprimento do fio e da gravidade (Galileu, observando um lustre balançando). Agora: L = ' + st.L.toFixed(2).replace('.', ',') + ' m, g = ' + String(st.g).replace('.', ',') + ' m/s² → <b>T = ' + (TAU * Math.sqrt(st.L / st.g)).toFixed(2).replace('.', ',') + ' s</b>. Com o fio 4 vezes maior, o período dobra.</p><p>Para amplitudes grandes o período cresce um pouco (a 60°, ~7 % a mais). Medindo T com um cronômetro (10 oscilações e divide por 10) dá para <b>medir g</b>: g = 4π²L/T². A energia troca entre potencial (no alto) e cinética (embaixo); o atrito com o ar vai diminuindo a amplitude.</p>' }] });
  };
  ES['mini-pc-357'] = function () {
    const E = window.EstudoLab357, D = E.D;
    E.abrir({ titulo: 'Mini PC "Tiny" por dentro', icone: '🖥️', st: {},
      abas: [{ k: 'dentro', rot: '🔧 Por dentro', desenhar(g, W, H, st) { const x = W * 0.08, y = H * 0.12, w = W * 0.84, h = H * 0.72; g.fillStyle = '#0e3b2c'; g.fillRect(x, y, w, h); const it = [[0.08, 0.1, 0.25, 0.3, '#2b2d31', 'processador + dissipador de cobre'], [0.5, 0.05, 0.35, 0.35, '#1b1c1f', 'ventoinha radial (de notebook)'], [0.36, 0.12, 0.16, 0.06, '#b87333', 'tubo de calor'], [0.86, 0.05, 0.12, 0.35, '#94a3b8', 'aletas → grade de trás'], [0.05, 0.62, 0.45, 0.16, '#0f5132', 'pente SO-DIMM (RAM de notebook)'], [0.55, 0.65, 0.4, 0.1, '#0b3a2a', 'SSD M.2 NVMe'], [0.0, 0.0, 1, 0.03, '#334155', 'traseira: DC · DP · USB · DP · USB · USB · USB · RJ45 (+ VGA em cima)']];
            it.forEach(([a, b, c2, d, cor, t]) => { D.caixa(g, x + a * w, y + b * h, c2 * w, d * h, cor, '#94a3b8'); D.texto(g, t, x + (a + c2 / 2) * w, y + (b + d / 2) * h, '#e2e8f0', 11, 'center'); }); const an = st.t * 8; g.strokeStyle = '#64748b'; for (let i = 0; i < 12; i++) { const a = an + i * TAU / 12, cx = x + 0.675 * w, cy = y + 0.225 * h; g.beginPath(); g.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10); g.lineTo(cx + Math.cos(a + 0.4) * 40, cy + Math.sin(a + 0.4) * 40); g.stroke(); }
            D.seta(g, x + 0.86 * w, y + 0.2 * h, x + w + 20, y + 0.2 * h, '#f87171', 2); D.texto(g, 'ar quente', x + w + 10, y + 0.2 * h - 14, '#f87171', 11, 'center'); },
        texto: () => '<h4>Um PC inteiro em 1 litro</h4><p>O mini PC usa peças de <b>notebook</b>: processador de baixo consumo soldado ou em soquete, <b>memória SO-DIMM</b> (o pente curto), <b>SSD M.2</b> (sem cabos) e uma <b>ventoinha radial</b> que puxa ar e sopra por <b>aletas</b> ligadas ao processador por um <b>tubo de calor</b> (cobre com um fluido que evapora no quente e condensa no frio). O ar sai pela grade de trás.</p><p>A <b>fonte é externa</b> (o "tijolo" de 65 W): por isso não há fonte dentro. Para abrir: tira o <b>parafuso</b> de trás e desliza a tampa — o "U" de cima sai junto com o painel da frente.</p><p>Na traseira: entrada DC, 2 DisplayPort, VGA, 4 USB e rede RJ45; na frente: liga/desliga, microfone, fone e 2 USB 3.0. No app ele é um PC completo: liga, dá boot e vai ao monitor pelo cabo.</p>' }] });
  };
  [['dinamo-357', '⚙️ Dínamo e lâmpadas'], ['placa-lampadas-357', '⚙️ Dínamo e lâmpadas'], ['wimshurst-357', '⚡ Máquina de Wimshurst'], ['van-de-graaff-357', '⚡ Van de Graaff'], ['pendulo-357', '🕰️ Pêndulo simples'], ['pc_mini', '🖥️ Mini PC por dentro']].forEach(([t, r]) => { const k = t === 'placa-lampadas-357' ? 'dinamo-357' : t === 'pc_mini' ? 'mini-pc-357' : t; const reg = () => { if (window.EstudoLab357) EstudoLab357.registrar(t, r, () => ES[k]()); else setTimeout(reg, 300); }; reg(); });

  /* ═══════════════════════ registro ═══════════════════════ */
  function registrar() {
    const R = CC(); if (!OD() || !OD().REG || !R || !R.reg) return false; if (OD().REG['dinamo-357']) return true;
    const base = { painelExtra: painel, wireExtra: ligar, cat: 'fisica' };
    R.reg('dinamo-357', Object.assign({ rotulo: 'Dínamo didático à manivela (gerador histórico, anel de Gramme) — acende lâmpadas', icone: '⚙️', modelos: {
      gramme: { rotulo: 'Dínamo à manivela — base 69,9 × 22 × 2,7 cm a 3,9 cm do chão, roda Ø 41,7 cm, correia de 2,3 cm, pés de bola torneada', w: 0.699, d: 0.22, h: 0.55, build: dinamo, cor: 0x5a2a17, depois } } }, base));
    R.reg('placa-lampadas-357', Object.assign({ rotulo: 'Placa de lâmpadas incandescentes (bornes, 1 a 5 lâmpadas de 6 V)', icone: '💡', modelos: {
      tres: { rotulo: 'Placa de madeira com 3 lâmpadas de 6 V / 0,3 A em soquetes e 2 bornes — 30 × 12 cm', w: 0.3, d: 0.12, h: 0.085, build: placaLampadas, cor: 0x8a5a33, depois } } }, base));
    R.reg('wimshurst-357', Object.assign({ rotulo: 'Máquina de Wimshurst (gerador eletrostático, discos de Ø 30 cm, faíscas)', icone: '⚡', modelos: {
      classica: { rotulo: 'Máquina de Wimshurst — 2 discos de Ø 30 cm × 3,5 mm a 5 mm um do outro, base 35,1 × 20,1 × 1,9 cm a 3 mm do chão, garrafas de Leyden', w: 0.351, d: 0.201, h: 0.38, build: wimshurst, cor: 0x2a5aa0, depois } } }, base));
    R.reg('van-de-graaff-357', Object.assign({ rotulo: 'Gerador de Van de Graaff (esfera, correia, esfera de descarga)', icone: '⚡', modelos: {
      escolar: { rotulo: 'Gerador de Van de Graaff escolar — esfera de Ø 25 cm, coluna de acrílico, motor', w: 0.45, d: 0.25, h: 0.72, build: vanDeGraaff, cor: 0x2f3338, depois } } }, base));
    R.reg('pendulo-357', Object.assign({ rotulo: 'Pêndulo simples (suporte, fio e massa) — período T = 2π√(L/g)', icone: '🕰️', modelos: {
      suporte: { rotulo: 'Pêndulo simples em suporte de laboratório — fio ajustável até 90 cm', w: 0.25, d: 0.15, h: 0.65, build: pendulo, cor: 0x2b2d31, depois } } }, base));
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 60) setTimeout(() => tentar(n + 1), 500); })(0);
  window.LabMecanica357 = { registrar, tensaoDinamo, brilhoLampadas, cfgDin, cfgWim, cfgVdg, cfgPend, VIVOS, RAZAO };
})();
