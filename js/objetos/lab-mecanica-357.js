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
      const rm = R_RODA - 0.06; Q.caixa(0.075, 0.022, 0.006, rm + 0.022, 0, 0.0065, K.metal(0x9ea3a8, 0.3), { semArred: true }); Q.cilDeitado(0.007, 0.035, 'z', rm, 0, 0.025, K.metal(0x9ea3a8, 0.3)); Q.torno([[0, 0], [0.012, 0.005], [0.016, 0.03], [0.014, 0.07], [0.009, 0.095], [0, 0.1]], rm, 0, 0.04, K.madeira(0x7a4a22), { seg: 16, rx: Math.PI / 2 });   /* manivela de madeira torneada */
    });
    /* gerador (ferro fundido): base com 4 parafusos, 2 bobinas de campo, culatra, induzido entre as sapatas polares, polia de latão e bornes */
    const xg = -W / 2 + 0.16, zg = -0.01;
    P.caixa(0.13, 0.014, 0.11, xg, yT + 0.007, zg, ferro, { r: 0.004 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cil(0.006, 0.006, 0.006, xg + a * 0.055, yT + 0.017, zg + b * 0.045, K.metal(0x9ea3a8, 0.3), { seg: 6 }));
    [-1, 1].forEach((s) => { P.cil(0.03, 0.03, 0.085, xg + s * 0.033, yT + 0.014 + 0.0425, zg, ferro, { seg: 20 }); P.cil(0.032, 0.032, 0.006, xg + s * 0.033, yT + 0.1, zg, ferro, { seg: 20 }); });
    const yG = yT + 0.135; P.caixa(0.12, 0.03, 0.05, xg, yT + 0.112, zg, ferro, { r: 0.006 }); P.caixa(0.03, 0.05, 0.06, xg - 0.065, yG, zg, ferro); P.caixa(0.03, 0.05, 0.06, xg + 0.065, yG, zg, ferro);
    P.sub(xg, yG + 0.01, zg, { parte: 'induzido357' }, (Q) => { Q.cilDeitado(0.04, 0.05, 'z', 0, 0, 0, K.metal(0x5b4a36, 0.5), { seg: 18 }); for (let i = 0; i < 12; i++) Q.caixa(0.006, 0.084, 0.052, 0, 0, 0, K.metal(0xb87333, 0.4), { rz: i * Math.PI / 12 }); });
    P.sub(xg, yG + 0.01, zr + 0.012, { parte: 'polia357' }, (Q) => { Q.cilDeitado(R_POLIA, 0.023, 'z', 0, 0, 0, latao, { seg: 24 }); Q.cilDeitado(R_POLIA + 0.004, 0.003, 'z', 0, 0, -0.012, latao, { seg: 24 }); Q.cilDeitado(R_POLIA + 0.004, 0.003, 'z', 0, 0, 0.012, latao, { seg: 24 }); Q.cil(0.003, 0.003, 0.03, 0.015, 0, 0.015, K.metal(0x9ea3a8, 0.3), { seg: 6, rx: Math.PI / 2 }); });
    P.cilDeitado(0.006, 0.07, 'z', xg, yG + 0.01, zr - 0.01, K.metal(0x9ea3a8, 0.3));   /* eixo do induzido (vai até a polia) */
    [[-0.03, 0xc62828], [0.03, 0x111111]].forEach(([dx, cor]) => { P.torno([[0.005, 0], [0.012, 0.004], [0.013, 0.02], [0.011, 0.024], [0, 0.024]], xg + dx, yT + 0.17, zg - 0.01, latao, { seg: 16 }); P.caixa(0.012, 0.008, 0.02, xg + dx, yT + 0.2, zg - 0.01, K.plastico(cor, 0.4)); });   /* bornes (copinhos de latão) e jacarés */
    /* correia (fita de borracha de 2,3 cm) aberta, em volta da roda e da polia */
    /* [365ª] CORRIGIDO — "a correia deve envolver a roda grande e a polia pequena; as duas giram no mesmo sentido": os arcos estavam trocados
       (a correia abraçava só 2φ da roda grande e quase a polia inteira, cruzando a roda). Correia ABERTA: tangentes externas em a0+π±φ
       (cos φ = (R−r)/d); a roda grande é abraçada em 2(π−φ) (o lado de fora, longe da polia) e a polia em 2φ. Mesmo plano da roda (z do aro). */
    { const c1 = [xr, yA], c2 = [xg, yG + 0.01], dx = c1[0] - c2[0], dy = c1[1] - c2[1], d = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx), b = Math.acos((R_RODA - R_POLIA) / d), pts = [], N = 40;
      for (let i = 0; i <= N; i++) { const a = a0 - (Math.PI - b) + (2 * (Math.PI - b)) * i / N; pts.push([c1[0] + Math.cos(a) * (R_RODA + 0.002), c1[1] + Math.sin(a) * (R_RODA + 0.002)]); }
      for (let i = 0; i <= 12; i++) { const a = a0 + Math.PI - b + (2 * b) * i / 12; pts.push([c2[0] + Math.cos(a) * (R_POLIA + 0.002), c2[1] + Math.sin(a) * (R_POLIA + 0.002)]); }
      pts.push(pts[0]); const bor = K.borracha(0x111111);
      for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], L = Math.hypot(x2 - x1, y2 - y1); if (L < 1e-5) continue; P.caixa(L + 0.001, 0.003, 0.021, (x1 + x2) / 2, (y1 + y2) / 2, zr + 0.012, bor, { rz: Math.atan2(y2 - y1, x2 - x1) }); } }
    /* lâmpada de prova numa haste de madeira, atrás (opcional) */
    if (cf.prova !== false) { const xs = 0.02, zs = -D / 2 + 0.03; P.caixa(0.016, 0.32, 0.016, xs, yT + 0.16, zs, K.madeira(0x6b3a1c)); P.cil(0.008, 0.008, 0.02, xs, yT + 0.33, zs, K.plastico(0xf2f2ee, 0.5), { seg: 14 }); P.add(new T.SphereGeometry(0.011, 14, 10), K.vidro(0xfff6d8, 0.45), xs, yT + 0.351, zs, { solta: true, parte: 'lampada357' });
      P.tubo([[xg + 0.03, yT + 0.2, zg - 0.01], [xs - 0.05, yT + 0.25, zs + 0.03], [xs, yT + 0.3, zs + 0.005]], 0.0015, K.plastico(0x0f7b4b, 0.5), { cabo: 1, curvo: true }); P.tubo([[xg - 0.03, yT + 0.2, zg - 0.01], [xs - 0.08, yT + 0.22, zs + 0.02], [xs + 0.004, yT + 0.31, zs - 0.006]], 0.0015, K.plastico(0xf5f5f5, 0.5), { cabo: 1, curvo: true }); }
    /* "manivela" como parte móvel (E liga/desliga o girar) */
    P.sub(xr + R_RODA - 0.06, yA, zr + 0.09, { movel: { chave: 'manivela', tipo: 'gaveta', curso: [0, 0, 0.0001], rotulos: ['girar a manivela', 'parar de girar'] } }, (Q) => Q.caixa(0.02, 0.02, 0.02, 0, 0, 0, K.vidro(0xffffff, 0.01)));
  }
  /* ═══════════════════════ PLACA DE LÂMPADAS ═══════════════════════ */
  const cfgLamp = (o) => Object.assign({ n: 3, vn: 6, ligacao: 'paralelo' }, (o && o.lamp357) || {});
  function brilhoLampadas(o) { const s = LF() && LF().sinalDa(o && o.liga1_357), c = cfgLamp(o); if (!s) return 0; const m = LF().medidas(s), v = s.f ? m.vrms : Math.abs(m.vmed), vl = c.ligacao === 'serie' ? v / c.n : v; return cl(Math.pow(vl / c.vn, 2), 0, 1.6); }
  function placaLampadas(P, c) {
    const { K, T, W, H, D, obj } = c, cf = cfgLamp(obj), mad = K.madeira(c.cor || 0x8a5a33), n = cl(Math.round(cf.n), 1, 5);
    P.caixa(W, 0.02, D, 0, 0.01, 0, mad, { r: 0.002 }); [[-1, 0xc62828], [1, 0x111111]].forEach(([s, cor]) => { P.cil(0.0065, 0.0065, 0.012, s * (W / 2 - 0.025), 0.026, D / 2 - 0.025, K.plastico(cor, 0.4), { seg: 14 }); P.cil(0.0022, 0.0022, 0.013, s * (W / 2 - 0.025), 0.027, D / 2 - 0.025, K.plastico(0x0a0a0a, 0.6), { seg: 8 }); });
    for (let i = 0; i < n; i++) { const x = -W / 2 + W * (i + 0.5) / n; P.cil(0.013, 0.015, 0.025, x, 0.0325, -0.005, K.plastico(0x1a1a1a, 0.5), { seg: 18 }); P.cil(0.008, 0.008, 0.01, x, 0.05, -0.005, K.metal(0xb8a26a, 0.35), { seg: 14 }); P.add(new T.SphereGeometry(0.015, 16, 12), K.vidro(0xfff6d8, 0.45), x, 0.068, -0.005, { solta: true, parte: 'lampada357' }); P.cil(0.0008, 0.0008, 0.012, x, 0.066, -0.005, K.metal(0x444444, 0.5), { seg: 4, rz: Math.PI / 2 }); [-1, 1].forEach((k) => P.cil(0.0004, 0.0004, 0.0135, x + k * 0.0052, 0.0602, -0.005, K.metal(0x8a8f96, 0.4), { seg: 4 })); }   /* [378ª] hastes que seguram o filamento */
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
      Q.cilDeitado(0.012, 0.006, 'z', 0, 0, s * (0.034 - 0.00425), escuro, { seg: 20 }); Q.toro(0.0125, 0.0015, 0, 0, s * (0.034 - 0.00425), alu, { seg: 20 });   /* [365ª] polia pequena do disco (a correia passa nela) */
      const ang = s > 0 ? Math.PI / 4 : -Math.PI / 4; void ang;
    }));
    /* barras neutralizadoras (diagonais, cruzadas a 90°) com escovas, uma de cada lado */
    [[1, Math.PI / 4], [-1, -Math.PI / 4]].forEach(([s, a]) => { const z = s * 0.024, L = 0.27; P.caixa(L, 0.004, 0.004, 0, yE, z, cromo, { rz: a }); [-1, 1].forEach((k) => { const x = Math.cos(a) * L / 2 * k, y = yE + Math.sin(a) * L / 2 * k; P.caixa(0.004, 0.004, 0.018, x, y, s * 0.014, cromo); P.cil(0.006, 0.006, 0.008, x, y, s * 0.007, K.metal(0x8a8f94, 0.6), { seg: 8, rx: Math.PI / 2 }); }); });
    /* pentes coletores em "U" dos dois lados e os condutores até o centelhador */
    [-1, 1].forEach((s) => { const x = s * 0.155; P.tubo([[x, yE, 0.03], [x, yE, 0.012], [x, yE - 0.01, 0.012], [x, yE - 0.01, -0.012], [x, yE, -0.012], [x, yE, -0.03]], 0.0035, cromo); P.cil(0.007, 0.007, yE - yT, x, (yE + yT) / 2, 0.03, K.plastico(0x15171a, 0.4), { seg: 12 }); });   /* [378ª] a coluna isolante vai da base ao pente (flutuava) */
    P.caixa(0.36, 0.022, 0.022, 0, yE + 0.07, -0.045, azul);   /* barra isolante azul atrás */
    const gap = cl(num(cf.gap, 20), 2, 80) / 1000, rb = 0.012, yS = yE + 0.13, xbA = -gap / 2 - rb, xbB = gap / 2 + rb;
    [[-1, xbA], [1, xbB]].forEach(([s, xb]) => { P.tubo([[s * 0.155, yE, -0.03], [s * 0.155, yE + 0.07, -0.045], [s * 0.06, yS - 0.02, -0.02], [xb + s * 0.01, yS, 0.0]], 0.003, cromo, { curvo: true }); P.esfera(rb, xb, yS, 0, cromo, { seg: 18 }); P.cil(0.005, 0.005, 0.1, s * 0.1, yS + 0.01, -0.02, K.plastico(0x0b0b0b, 0.4), { seg: 10, rz: -s * 0.927 }); });   /* [378ª] o cabo isolante sai da haste do centelhador */
    /* garrafas de Leyden (opcional) */
    if (cf.garrafas !== false) [-1, 1].forEach((s) => { const x = s * 0.12, z = D / 2 - 0.04; P.cil(0.022, 0.022, 0.12, x, yT + 0.06, z, K.vidro(0xeef6f8, 0.3), { seg: 20 }); P.cil(0.0225, 0.0225, 0.07, x, yT + 0.04, z, K.metal(0xc0c4c8, 0.35), { seg: 20 }); [0.077, 0.03].forEach((yy) => P.cil(0.023, 0.023, 0.006, x, yT + yy, z, K.plastico(0x9b1c1c, 0.5), { seg: 20 })); P.cil(0.0015, 0.0015, 0.14, x, yT + 0.13, z, cromo, { seg: 6 }); });
    /* [365ª] REFEITO — "a manivela deve girar; as correias nas posições certas": como nas máquinas de verdade, o EIXO DA MANIVELA corre paralelo
       ao eixo dos discos, embaixo, apoiado nos dois montantes; leva duas polias grandes (Ø 7 cm) e cada uma puxa, por uma correia redonda, a
       polia pequena (Ø 2,4 cm) do cubo de um disco — a da frente ABERTA (o disco da frente gira no sentido da manivela) e a de trás CRUZADA
       (o disco de trás gira ao contrário). A manivela, as polias e o braço giram juntos (parte 'manivela357'); os discos giram 2,9× mais rápido. */
    const yC = yT + 0.05, rG = 0.035, rP = 0.012, zP = 0.034;
    P.sub(0, yC, 0, { parte: 'manivela357' }, (Q) => {
      Q.cilDeitado(0.004, 0.2, 'z', 0, 0, 0.025, K.metal(0x9ea3a8, 0.3));   /* eixo da manivela (passa pelos dois montantes) */
      [-1, 1].forEach((s) => { Q.cilDeitado(rG, 0.006, 'z', 0, 0, s * zP, alu, { seg: 28 }); Q.toro(rG - 0.001, 0.0018, 0, 0, s * zP, escuro, { seg: 28 }); for (let i = 0; i < 4; i++) Q.caixa(rG * 1.6, 0.004, 0.0065, 0, 0, s * zP, escuro, { rz: i * Math.PI / 4 }); });
      Q.caixa(0.08, 0.012, 0.008, 0.035, 0, 0.11, cromo, { r: 0.003 }); Q.cilDeitado(0.006, 0.02, 'z', 0.07, 0, 0.12, cromo); Q.cil(0.008, 0.008, 0.04, 0.07, 0, 0.145, K.plastico(0x111111, 0.4), { seg: 12, rx: Math.PI / 2 });   /* braço e pegador */
    });
    /* correias redondas: frente ABERTA (tangentes externas, cos β = (R−r)/d), trás CRUZADA (tangentes internas, cos β = (R+r)/d) */
    const correia = (c1, r1, c2, r2, cruz, z) => {
      const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx), b = Math.acos(cl((cruz ? r1 + r2 : r1 - r2) / d, -1, 1)), pts = [];
      for (let i = 0; i <= 18; i++) { const a = a0 + b + (TAU - 2 * b) * i / 18; pts.push([c1[0] + Math.cos(a) * r1, c1[1] + Math.sin(a) * r1, z]); }
      if (!cruz) for (let i = 0; i <= 8; i++) { const a = a0 - b + 2 * b * i / 8; pts.push([c2[0] + Math.cos(a) * r2, c2[1] + Math.sin(a) * r2, z]); }
      else for (let i = 0; i <= 12; i++) { const a = a0 + Math.PI - b - (TAU - 2 * b) * i / 12; pts.push([c2[0] + Math.cos(a) * r2, c2[1] + Math.sin(a) * r2, z + (i === 0 ? 0.002 : i === 12 ? -0.002 : 0)]); }
      pts.push(pts[0]); return pts;
    };
    const borr = K.borracha(0x2a2a2a);
    P.tubo(correia([0, yC], rG + 0.0015, [0, yE], rP + 0.0015, false, zP), 0.0016, borr, { seg: 6 });
    P.tubo(correia([0, yC], rG + 0.0015, [0, yE], rP + 0.0015, true, -zP), 0.0016, borr, { seg: 6 });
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
    /* [378ª] escala de ângulo: os traços flutuavam; agora estão numa chapa em arco presa à haste, logo abaixo da bola */
    const rE = L + 0.052, yEs = yTop - 0.01, aH = Math.asin(Math.min(0.95, 0.1 / rE)); { const ar = new c.T.RingGeometry(rE - 0.011, rE + 0.011, 18, 1, -Math.PI / 2 - Math.max(0.3, aH + 0.03), Math.max(0.3, aH + 0.03) + 0.3); P.add(ar, K.plastico(0xf8fafc, 0.5), 0, yEs, -0.0072, {}); P.add(ar.clone(), K.plastico(0xf8fafc, 0.5), 0, yEs, -0.0074, { sx: -1, ry: Math.PI }); }
    P.caixa(0.022, 0.022, 0.018, -0.1, yEs - Math.cos(aH) * rE, 0.0015, K.plastico(0x111111, 0.5)); for (let i = -3; i <= 3; i++) P.caixa(0.0016, i % 3 ? 0.01 : 0.016, 0.0006, Math.sin(i * 5 * RAD) * rE, yEs - Math.cos(i * 5 * RAD) * rE, -0.0069, K.plastico(0x111111, 0.5), { rz: i * 5 * RAD });
    P.sub(0.1, 0.02, 0.075, { movel: { chave: 'solta', tipo: 'gaveta', curso: [0, 0, 0.0001], rotulos: ['soltar o pêndulo', 'parar o pêndulo'] } }, (Q) => Q.caixa(0.02, 0.01, 0.02, 0, 0.005, 0, K.plastico(0x1d4ed8, 0.4)));
    c.pend357 = { L };
  }

  /* ═══════════════════════ animação (um gancho por quadro para todos) ═══════════════════════ */
  const VIVOS = new Set();
  function depois(g, ctx) {
    const o = ctx && ctx.obj; if (!o) return; const T = (ctx && ctx.T) || window.THREE; const P = {}; g.traverse((x) => { const u = x.userData || {}; if (u.parte) { if (/^(roda|polia|induzido|discoA|discoB|pend|manivela)357$/.test(u.parte)) P[u.parte] = x; if (u.parte === 'lampada357' && x.isMesh) { x.material = x.material.clone(); (P.lamps = P.lamps || []).push(x); } } if (u.odMovel && /^(manivela|liga|solta)$/.test(u.odMovel.chave)) P.mov = x; });
    const R = { g, obj: o, P, t: 0, V: 0, faisca: 0, ang: 0, w: 0, extra: ctx.wim357 || ctx.vdg357 || ctx.pend357 || null };
    if ((o.tipo === 'wimshurst-357' || o.tipo === 'van-de-graaff-357') && T) { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(16 * 3), 3)); const ln = new T.Line(geo, new T.LineBasicMaterial({ color: 0xe9e3ff, transparent: true, depthWrite: false })); ln.frustumCulled = false; ln.visible = false; ln.userData.semColisao = true; g.add(ln); R.linha = ln; }
    VIVOS.forEach((r0) => { if (r0.obj && r0.obj.id === o.id && r0.g !== g) { r0.morto = true; VIVOS.delete(r0); } });
    VIVOS.add(R); gancho();
  }
  let _g = false;
  function gancho() {
    const E = window.EnvironmentTimeSystem; if (_g) return; if (!E || !E.porQuadro) { setTimeout(gancho, 500); return; } _g = true;
    E.porQuadro.push((dt) => {
      if (!VIVOS.size) return; dt = Math.min(dt || 0.016, 0.1);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
      VIVOS.forEach((R) => {
        /* [365ª] CORRIGIDO — "as rodas param de girar mesmo ligada": o grupo fora da cena (setor/chunk desmontado, célula assada) era
           apagado da lista para sempre — ao voltar à vista, nada mais girava. Agora só sai da lista se o objeto saiu do mapa ou foi refeito
           (um registro novo do mesmo objeto substitui o antigo, em depois()); fora da cena, só pula o quadro. */
        if (R.morto || (mapa() && !objPorId(R.obj.id))) { VIVOS.delete(R); return; }
        let p = R.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) return;
        const o = vivo(R.obj), mv = R.P.mov && R.P.mov.userData.odMovel, on = mv ? (mv.k || 0) > 0.5 : false, t = o.tipo;
        if (t === 'dinamo-357') { const c = cfgDin(o), alvo = on ? cl(num(c.rps, 1), 0, 4) : 0; R.w += (alvo - R.w) * Math.min(1, dt * 2); const a = Math.min(R.w * TAU * dt, 0.45); /* [369ª lote 8] "a manivela e a roda grande devem girar no mesmo sentido": com poucos quadros por segundo a roda de 5 raios andava mais de meia divisão (36°) por quadro e o olho via os raios girando AO CONTRÁRIO da manivela (efeito estroboscópico, como a roda de carroça no cinema) — o passo por quadro agora fica abaixo de 26° */ if (R.P.roda357) R.P.roda357.rotation.z -= a; if (R.P.polia357) R.P.polia357.rotation.z -= a * RAZAO; if (R.P.induzido357) R.P.induzido357.rotation.z -= a * RAZAO; const v = 0.9 * R.w * RAZAO, b = cl(Math.pow(v / 6, 2), 0, 1.5); luz(R, b); }
        else if (t === 'placa-lampadas-357') { R.t += dt; if (R.t > 0.15) { R.t = 0; luz(R, brilhoLampadas(o)); } }
        else if (t === 'wimshurst-357') { const c = cfgWim(o), alvo = on ? cl(num(c.rps, 2), 0, 5) : 0; R.w += (alvo - R.w) * Math.min(1, dt * 2); const a = R.w * TAU * dt; if (R.P.discoA357) R.P.discoA357.rotation.z += a; if (R.P.discoB357) R.P.discoB357.rotation.z -= a; if (R.P.manivela357) R.P.manivela357.rotation.z += a * 0.012 / 0.035;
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
  /* [378ª] "Sobre os PCs (Gabinete, Monitor, Mouse, Switch etc), será uma oportunidade para ver se tudo funciona": o desenho antigo não estava em escala
     (o processador do lado errado, o ar saindo de lado) e os nomes ficavam uns por cima dos outros. Agora as medidas são as do modelo 3D, em mm,
     visto de cima com a frente embaixo, e cada nome fica fora da placa, ligado à peça por uma linha. */
  ES['mini-pc-357'] = function () {
    const E = window.EstudoLab357, D = E.D;
    const PECAS = [   /* id, x, z, largura, fundo (mm, do canto de trás à esquerda; centro do PC = 0,0), cor, nome, lado do nome (-1 esq, 1 dir) */
      ['ram2', -83.8, -68, 35.3, 73, '#0f5132', 'Slot SO-DIMM 2 (livre)', -1, 'Dois encaixes de memória <b>SO-DIMM</b>, o pente curto de 7 cm dos notebooks. O pente entra deitado: encaixa inclinado e baixa até as duas travas de metal prenderem. O pente comprido de PC de mesa (13 cm) não entra.'],
      ['ram1', -83.8, 3.3, 35.3, 73, '#15803d', 'Memória SO-DIMM 1', -1, 'O pente de <b>16 GB DDR5</b> que vem instalado. Com dois pentes iguais, a memória trabalha em dois canais e o vídeo do processador ganha desempenho, porque ele usa a mesma memória.'],
      ['wifi', -46.5, -51.5, 22, 34, '#94a3b8', 'Wi-Fi (placa M.2 2230)', -1, 'Placa de <b>Wi-Fi</b> pequena, de 22 × 30 mm. Os dois fios finos são as antenas: seguem até a frente, que é de plástico, porque o aço da carcaça bloqueia o sinal.'],
      ['cpu', -25, -60, 50, 50, '#b87333', 'Processador, sob a chapa de cobre', 1, 'O <b>processador</b> fica embaixo da chapa de cobre: para trocar, sai primeiro o cooler. Aqui entram os modelos de baixo consumo (35 W); um de 125 W esquentaria mais do que este cooler consegue tirar.'],
      ['blower', 27, -66, 56, 56, '#26282d', 'Ventoinha radial', 1, 'A <b>ventoinha radial</b> puxa o ar pela boca redonda de cima e sopra por um lado só, a 90°. É a mesma ideia do notebook: cabe em 13 mm de altura, onde uma ventoinha comum não caberia.'],
      ['aletas', 40, -88.3, 44.5, 17.2, '#b4b9c0', 'Aletas, junto da grade de trás', 1, '18 <b>aletas</b> de alumínio soldadas no tubo de calor. O ar da ventoinha passa entre elas, leva o calor e sai pela grade no alto da traseira.'],
      ['m2a', -32, 18.5, 84, 23, '#1e3a5f', 'SSD M.2 (slot 1)', 1, 'O <b>SSD M.2 2280</b> (22 × 80 mm) encaixa direto na placa e prende com um parafuso na ponta: não usa cabo de dados nem de força.'],
      ['m2b', -32, 46.5, 84, 23, '#14283f', 'Slot M.2 2 (livre)', 1, 'Um segundo encaixe <b>M.2</b>, para somar espaço ou espelhar o disco (RAID 1).'],
      ['bateria', 58, 19, 22, 22, '#c9ccd1', 'Bateria da BIOS (CR2032)', 1, 'A <b>bateria de 3 V</b> mantém o relógio e as configurações da BIOS com o PC fora da tomada. Relógio errado a cada partida é sinal de bateria gasta.'],
      ['chip', 59, 50, 20, 20, '#3b3f46', 'Chipset com dissipador', 1, 'O <b>chipset</b> liga ao processador as USB, a rede e os discos SATA.']];
    const TUBO = [[-13.5, -35], [6, -36], [16.5, -48], [21.5, -64], [30.5, -77.5], [45, -79.5], [82.5, -79.5]];
    const TRAS = [[72, 'DC'], [52, 'DP'], [34, 'USB'], [16, 'DP'], [-2, 'USB'], [-20, 'USB'], [-38, 'USB'], [-58, 'RJ45']], FRENTE = [[-78, '⏻'], [-45, 'mic'], [-33, 'fone'], [-17, 'USB'], [2, 'USB']];
    /* escala e posição: sobra uma faixa de cada lado para os nomes */
    const base = (W, H) => { const k = Math.min(W * 0.5 / 179, (H - 90) / 200), ox = W / 2, oy = H / 2; return { k, x: (v) => ox + v * k, y: (v) => oy + v * k }; };
    const linha = (g, pts, cor, lw) => { g.strokeStyle = cor; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); };
    const noTubo = (u) => { const n = TUBO.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i; return [TUBO[i][0] + (TUBO[i + 1][0] - TUBO[i][0]) * f, TUBO[i][1] + (TUBO[i + 1][1] - TUBO[i][1]) * f]; };
    function planta(g, B, st, apagado) {
      const { x, y, k } = B; g.globalAlpha = 1; D.caixa(g, x(-89.5), y(-91), 179 * k, 170 * k, '#1f2227', '#475569'); D.caixa(g, x(-89.5), y(79), 179 * k, 12 * k, '#121315', '#475569'); D.caixa(g, x(-85), y(-83), 170 * k, 158 * k, '#10261d', '#1f5a43');
      PECAS.forEach((p) => { const sel = st.peca === p[0]; g.globalAlpha = apagado ? 0.45 : 1; D.caixa(g, x(p[1]), y(p[2]), p[3] * k, p[4] * k, p[5], sel ? '#fde047' : '#64748b'); if (sel) { g.lineWidth = 3; g.strokeRect(x(p[1]) - 1.5, y(p[2]) - 1.5, p[3] * k + 3, p[4] * k + 3); } });
      g.globalAlpha = 1; for (let i = 0; i < 18; i++) linha(g, [[x(40.5 + i * 2.55), y(-87.5)], [x(40.5 + i * 2.55), y(-72)]], '#7c828a', 1);
      linha(g, TUBO.map(([a, b]) => [x(a), y(b)]), '#d08a4a', Math.max(3, 5.2 * k));
      const an = st.t * 9; g.strokeStyle = '#94a3b8'; g.lineWidth = 1.5; for (let i = 0; i < 18; i++) { const a = an + i * TAU / 18; g.beginPath(); g.moveTo(x(55) + Math.cos(a) * 10 * k, y(-38) + Math.sin(a) * 10 * k); g.lineTo(x(55) + Math.cos(a + 0.5) * 19 * k, y(-38) + Math.sin(a + 0.5) * 19 * k); g.stroke(); }
      g.strokeStyle = '#cbd5e1'; g.beginPath(); g.arc(x(55), y(-38), 19.5 * k, 0, TAU); g.stroke();
      TRAS.forEach(([a, t]) => { D.caixa(g, x(a) - 5.5 * k, y(-93), 11 * k, 6 * k, '#94a3b8'); D.texto(g, t, x(a), y(-93) - 9, '#94a3b8', 10, 'center'); }); D.texto(g, 'TRASEIRA', x(0), y(-93) - 24, '#e2e8f0', 12, 'center');
      FRENTE.forEach(([a, t]) => { D.caixa(g, x(a) - 3 * k, y(85), 6 * k, 5 * k, '#94a3b8'); D.texto(g, t, x(a), y(91) + 9, '#94a3b8', 10, 'center'); }); D.texto(g, 'FRENTE', x(0), y(91) + 24, '#e2e8f0', 12, 'center');
    }
    /* nomes fora do desenho, na ordem das peças, sem encostar uns nos outros */
    function nomes(g, B, W, H, st) {
      [-1, 1].forEach((lado) => { const L = PECAS.filter((p) => p[7] === lado).map((p) => ({ p, y: B.y(p[2] + p[4] / 2) })).sort((a, b) => a.y - b.y), passo = 34; for (let i = 1; i < L.length; i++) L[i].y = Math.max(L[i].y, L[i - 1].y + passo); for (let i = L.length - 1; i >= 0; i--) { const max = H - 30 - (L.length - 1 - i) * passo; L[i].y = Math.min(L[i].y, max); }
        L.forEach(({ p, y }) => { const xp = B.x(lado < 0 ? p[1] : p[1] + p[3]), yp = B.y(p[2] + p[4] / 2), xb = B.x(lado * 89.5) + lado * 14, sel = st.peca === p[0]; linha(g, [[xp, yp], [xb - lado * 6, y], [xb, y]], sel ? '#fde047' : '#475569', sel ? 2 : 1); g.fillStyle = sel ? '#fde047' : '#e2e8f0'; g.font = (sel ? '700 ' : '') + '12px system-ui,sans-serif'; g.textAlign = lado < 0 ? 'right' : 'left'; g.textBaseline = 'middle';
          const larg = Math.max(60, lado < 0 ? xb - 8 : W - xb - 8), ps = p[6].split(' '), ls = ['']; ps.forEach((t) => { const n = ls[ls.length - 1] + (ls[ls.length - 1] ? ' ' : '') + t; if (g.measureText(n).width > larg && ls[ls.length - 1]) ls.push(t); else ls[ls.length - 1] = n; }); ls.forEach((t, i) => g.fillText(t, xb + lado * 4, y + (i - (ls.length - 1) / 2) * 13)); }); });
    }
    const PASSOS = ['Fechado: 17,9 × 18,2 × 3,4 cm, 1,1 litro.', 'Desligue, solte o cabo da fonte externa e tire o parafuso único de trás.', 'Deslize a tampa para a frente: o "U" de cima sai junto com o painel.', 'Aberto: memória, SSD e cooler ficam à mão. Troque a peça e volte a tampa pelo mesmo caminho.'];
    E.abrir({ titulo: 'Mini PC "Tiny" por dentro', icone: '🖥️', st: { peca: 'ram1', carga: 0.4, abre: 0 },
      abas: [
        { k: 'dentro', rot: '🔧 Por dentro', ctl: [{ k: 'peca', rot: 'Peça', tipo: 'select', ops: PECAS.map((p) => [p[0], p[6]]) }],
          desenhar(g, W, H, st) { const B = base(W, H); planta(g, B, st); nomes(g, B, W, H, st); },
          texto: (st) => { const p = PECAS.find((q) => q[0] === st.peca) || PECAS[0]; return '<h4>' + p[6] + '</h4><p>' + p[8] + '</p><h4>Um PC inteiro em 1 litro</h4><p>O mini PC usa peças de <b>notebook</b>: memória SO-DIMM, SSD M.2 sem cabos e uma ventoinha radial. O processador continua em soquete e pode ser trocado. A <b>fonte é externa</b> (o "tijolo" de 65 W no meio do cabo), por isso não há fonte nem ventoinha de fonte aqui dentro.</p><p>Na traseira: entrada DC, 2 DisplayPort, 4 USB, VGA (em cima) e rede RJ45. Na frente: liga/desliga, microfone, fone e 2 USB 3.0.</p>'; } },
        { k: 'ar', rot: '💨 Caminho do ar', ctl: [{ k: 'carga', rot: 'Uso do processador', tipo: 'range', min: 0.05, max: 1, step: 0.05, texto: true, fmt: (v) => Math.round(v * 100) + ' %' }],
          desenhar(g, W, H, st) { const B = base(W, H), { x, y, k } = B, c = st.carga; planta(g, B, { t: st.t * (0.5 + c * 1.6) }, true);
            /* o fluido do tubo: vapor vai (quente), líquido volta (frio) */
            for (let i = 0; i < 9; i++) { const u = (i / 9 + st.t * 0.35 * (0.4 + c)) % 1, a = noTubo(u), b = noTubo(1 - u); D.pontos(g, [[x(a[0]), y(a[1]) - 2.2 * k]], '#fca5a5', 2.4); D.pontos(g, [[x(b[0]), y(b[1]) + 2.2 * k]], '#7dd3fc', 2); }
            /* ar: entra pelos furos da frente, passa por cima dos SSD até a boca da ventoinha, vira 90° e sai pelas aletas */
            for (let i = 0; i < 46; i++) { const u = (i / 46 + st.t * 0.22 * (0.4 + c)) % 1, x0 = 26 + (i * 37 % 60); let px, py, q = 0; if (u < 0.55) { const f = u / 0.55; px = x0 + (55 - x0) * f * f; py = 91 + (-38 - 91) * f; } else if (u < 0.72) { const f = (u - 0.55) / 0.17, a = f * TAU * 0.75 + i; px = 55 + Math.cos(a) * (4 + 14 * f); py = -38 + Math.sin(a) * (4 + 14 * f); q = f * 0.4; } else { const f = (u - 0.72) / 0.28; px = 42 + (i * 17 % 41); py = -66 - 42 * f; q = Math.min(1, 0.4 + f); } D.pontos(g, [[x(px), y(py)]], 'rgb(' + Math.round(96 + 152 * q * (0.4 + 0.6 * c)) + ',' + Math.round(165 - 52 * q) + ',' + Math.round(250 - 137 * q) + ')', 2.6); }
            D.seta(g, x(100), y(60), x(88), y(48), '#60a5fa', 2); D.texto(g, 'ar frio entra', x(101), y(64), '#93c5fd', 12, 'left'); D.seta(g, x(62), y(-104), x(62), y(-118), '#f87171', 2); D.texto(g, 'ar quente sai', x(68), y(-114), '#fca5a5', 12, 'left'); },
          texto: (st) => { const c = st.carga, w = Math.round(6 + 29 * c), t = Math.round(24 + 6 + w * 1.55); return '<h4>Do processador até a grade de trás</h4><p>Com ' + Math.round(c * 100) + ' % de uso o processador gasta cerca de <b>' + w + ' W</b>, e tudo isso vira calor. A chapa de <b>cobre</b> recolhe esse calor e o <b>tubo de calor</b> o leva até as aletas: dentro dele há um pouco de líquido em baixa pressão que <b>evapora</b> no lado quente (pontos vermelhos), corre para o lado frio, <b>condensa</b> e volta pela parede porosa (pontos azuis). Não há bomba nem peça móvel.</p><p>O ar entra pelos furos da <b>frente</b>, passa por cima dos SSD e dos pentes, é puxado pela boca da ventoinha e sai pelas <b>aletas</b> na grade de trás. O processador fica perto de <b>' + t + ' °C</b> com o ambiente a 24 °C (conta aproximada, de 1,55 °C por watt).</p><p>Por isso não se deve encostar a traseira na parede nem tampar a frente: sem ar o processador esquenta e reduz a velocidade para se proteger.</p>'; } },
        { k: 'abrir', rot: '🪛 Abrir e trocar', ctl: [{ k: 'abre', rot: 'Abrir', tipo: 'range', min: 0, max: 3, step: 0.02, texto: true, fmt: (v) => 'passo ' + (Math.round(v) + 1) + ' de 4' }],
          desenhar(g, W, H, st) { const k = Math.min(W * 0.6 / 182, H * 0.5 / 60), ox = W * 0.48, oy = H * 0.62, X = (z) => ox + z * k, Y = (h) => oy - h * k, a = st.abre || 0, par = Math.min(1, a), des = Math.max(0, Math.min(1, a - 1)), sobe = Math.max(0, Math.min(1, a - 2));
            /* corte de lado: traseira à esquerda, frente à direita; "U" de baixo, placa, peças e a tampa */
            D.caixa(g, X(-91), Y(3.8), 170 * k, 0.8 * k, '#64748b'); D.caixa(g, X(-91), Y(33), 1.4 * k, 29 * k, '#64748b'); D.caixa(g, X(-83), Y(6.4), 158 * k, 1.6 * k, '#15803d'); [-70, 60].forEach((z) => D.caixa(g, X(z) - 8 * k, Y(3), 16 * k, 3 * k, '#0a0a0a', '#475569'));
            D.caixa(g, X(-88), Y(30.5), 17 * k, 14 * k, '#b4b9c0'); D.caixa(g, X(-66), Y(30), 56 * k, 12.5 * k, '#26282d', '#64748b'); D.caixa(g, X(-60), Y(13), 50 * k, 4 * k, '#b87333'); D.caixa(g, X(18), Y(9.6), 23 * k, 2.4 * k, '#1e3a5f', '#64748b'); D.caixa(g, X(46), Y(9.6), 23 * k, 2.4 * k, '#14283f', '#64748b');
            const ty = sobe * 34 * k, tx = des * 34 * k; g.save(); g.translate(tx, -ty); D.caixa(g, X(-91), Y(34), 170 * k, 1.2 * k, '#94a3b8'); D.caixa(g, X(79), Y(34), 12 * k, 31 * k, '#334155', '#94a3b8'); g.fillStyle = 'rgba(148,163,184,.16)'; g.fillRect(X(-91), Y(34), 170 * k, 11 * k); g.restore();
            const px = Math.max(34, X(-93) - par * 18 * k); D.caixa(g, px - 5 * k, Y(27.8), 5 * k, 3.6 * k, '#0f172a', '#cbd5e1'); D.texto(g, 'parafuso', px - 3 * k, Y(27.8) - 12, '#cbd5e1', 12, 'center'); if (a > 1.02 && a < 2.98) D.seta(g, X(30) + tx, Y(42) - ty, X(58) + tx, Y(42) - ty, '#fde047', 3);
            D.texto(g, 'traseira', X(-91), Y(-9), '#94a3b8', 12, 'left'); D.texto(g, 'frente', X(91), Y(-9), '#94a3b8', 12, 'right'); D.texto(g, PASSOS[Math.min(3, Math.round(a))], W / 2, 26, '#fde68a', Math.max(11, Math.min(15, W / 52)), 'center'); },
          texto: (st) => '<h4>Passo ' + (Math.min(3, Math.round(st.abre || 0)) + 1) + ' de 4</h4><p>' + PASSOS[Math.min(3, Math.round(st.abre || 0))] + '</p><h4>No cenário 3D</h4><p>Mire o mini PC e use <b>Mexer nas peças</b> (ou a janela <b>Peças do PC</b>): clique na tampa para tirá-la e em cada peça para ela vir para a mão; o encaixe certo fica verde. A tampa sai inteira, com o painel da frente e o botão, e fica apoiada ao lado do PC.</p><p>Antes de mexer: PC desligado, cabo da fonte solto e uma mão na carcaça metálica, para descarregar a eletricidade estática do corpo.</p><p>O cooler sai antes do processador, e a pasta térmica velha precisa ser limpa e trocada na volta.</p>' },
      ],
      roteiro: [
        { aba: 'dentro', st: { peca: 'cpu' }, txt: 'O processador fica debaixo da chapa de cobre. É de baixo consumo: 35 watts, contra 65 a 125 de um PC de mesa comum.' },
        { aba: 'ar', st: { carga: 0.8 }, txt: 'O tubo de calor leva o calor do processador até as aletas, e a ventoinha radial sopra o ar entre elas, para fora, pela grade de trás.' },
        { aba: 'dentro', st: { peca: 'ram1' }, txt: 'A memória é a de notebook, SO-DIMM, com 7 centímetros. Com dois pentes iguais o computador fica mais rápido, principalmente no vídeo.' },
        { aba: 'dentro', st: { peca: 'm2a' }, txt: 'O SSD M.2 encaixa direto na placa, sem cabo de dados e sem cabo de força.' },
        { aba: 'abrir', st: { abre: 1 }, txt: 'Para abrir: PC desligado, cabo da fonte solto e o parafuso único de trás para fora.' },
        { aba: 'abrir', st: { abre: 2 }, txt: 'A tampa desliza para a frente e sai junto com o painel.' },
        { aba: 'abrir', st: { abre: 3 }, txt: 'Agora memória, SSD e cooler estão à mão. Para fechar, faça o caminho de volta.' }] });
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
