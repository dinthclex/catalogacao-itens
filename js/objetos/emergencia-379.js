/* ============================================================================================================================================
 * js/objetos/emergencia-379.js — [379ª rodada] TORRE DE TREINAMENTO, TORRE DE RÁDIO E HELIPONTO (tipos 'torre-treino379', 'torre-radio379' e
 * 'heliponto379') — window.Emergencia379
 *
 * Pedidos (verbatim): "continue com os testes que faltavam e novos testes que possam surgir." e "Sobre as coisas que você identificar nos testes, já use
 * para aplicar correções".
 *
 * CAUSA de existirem: o quartel dos bombeiros, a delegacia e o hospital do catálogo nascem como prédio de peças (paredes, portas, móveis de verdade). Nessa
 * troca eles perdiam o que só existia no prédio inteiro: a torre onde os bombeiros treinam, a torre de rádio da polícia e o heliponto do hospital. Agora
 * as três são objetos do catálogo, e o prédio de peças ganha a dele (js/objetos/od-edificio-modular.js).
 *
 * MEDIDAS: torre de treinamento de 4 × 4 m, cinco pavimentos de 3 m, escada por dentro (dois lances por pavimento), vãos de janela sem vidro, escada de marinheiro
 * por fora com guarda-corpo circular e lança de içamento no alto; torre de rádio treliçada de 14 m, em faixas vermelhas e brancas, com antena vertical, duas parabólicas e luz de topo; heliponto elevado
 * de 13 m, sobre estrutura metálica, com a letra H, luzes verdes na borda, tela de proteção de 1,5 m e biruta. São os mesmos tamanhos do prédio inteiro.
 *
 * A TECLA E: iça e desce o manequim de resgate; gira a parabólica; vira a biruta. JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.ObjDet.registrar || window.Emergencia379) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, VERM = 0xb91c1c, CONC = 0xd6d3d1, ACO = 0x9aa0a6;

  /* ═════════════ torre de treinamento ═════════════
   * Por dentro sobe-se a pé: em cada pavimento, um lance encostado numa parede, um patamar no canto a meia altura e outro lance na parede seguinte; o pavimento
   * de cima usa as outras duas paredes (o desenho gira 180°). A laje tem o vão em L por cima da escada, com guarda-corpo. */
  const TT = { e: 0.16, pl: 0.36, rec: 0.1, b: 0.8, nd: 8 };   /* parede, pilar, recuo da parede, início da faixa da escada, degraus por lance */
  const andaresTT = (H) => Math.max(2, Math.round(H / 3));
  function torreTreino(P, c) {
    const { K, W, D, H } = c, n = andaresTT(H), pe = H / n, hw = W / 2, hd = D / 2, { e, pl, rec, b, nd } = TT, conc = K.pintado(CONC), verm = K.pintado(VERM), aco = K.metal(ACO), am = K.pintado(0xf2c230), vao = W - 2 * pl - 0.7, iX = hw - e - rec, iZ = hd - e - rec, lj = 0.12;
    P.caixa(W + 0.5, 0.12, D + 0.5, 0, 0.06, 0, K.pintado(0xb8b5b0), { semArred: true });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => P.caixa(pl, H, pl, x * (hw - pl / 2), H / 2 + 0.12, z * (hd - pl / 2), conc, { semArred: true, tinta: true }));
    for (let i = 0; i < n; i++) {
      const y = 0.12 + i * pe, topo = y + pe, s = i % 2 ? -1 : 1;
      /* laje do pavimento de cima: tudo menos o vão em L (faixa de trás e faixa da direita, até o canto de chegada) */
      const laje = (x0, x1, z0, z1) => P.caixa(x1 - x0, lj, z1 - z0, s * (x0 + x1) / 2, topo - lj / 2, s * (z0 + z1) / 2, conc, { semArred: true });
      laje(-iX, b, -b, iZ); laje(b, iX, b, iZ); laje(-iX, -b, -iZ, -b);
      /* dois lances de degraus de aço e o patamar */
      const h2 = pe / 2, dh = h2 / nd, dp = 2 * b / nd, lx = (b + iX) / 2 - 0.01, lz = (b + iZ) / 2 - 0.01, lw = iZ - b - 0.06;
      for (let k = 1; k <= nd; k++) { const q = -b + (k - 0.5) * dp; if (k < nd) P.caixa(dp + 0.03, 0.03, lw, s * q, y + k * dh - 0.015, -s * lz, aco, { semArred: true }); if (k < nd) P.caixa(lw, 0.03, dp + 0.03, s * lx, y + h2 + k * dh - 0.015, s * q, aco, { semArred: true }); }
      P.caixa(iX - b + dp, 0.05, iZ - b, s * (b - dp + iX) / 2, y + h2 - 0.025, -s * (b + iZ) / 2, aco, { semArred: true }); P.caixa(iX - b, 0.05, dp, s * (b + iX) / 2, topo - 0.025, s * (b - dp / 2), aco, { semArred: true });
      [-1, 1].forEach((t) => { const w = t * (lw / 2 + 0.015); P.tubo([[-s * b, y + 0.03, -s * lz + w], [s * (b - dp), y + h2 - 0.06, -s * lz + w]], 0.03, aco, { seg: 6 }); P.tubo([[s * lx + w, y + h2 + 0.03, -s * b], [s * lx + w, topo - 0.07, s * (b - dp)]], 0.03, aco, { seg: 6 }); });
      /* corrimão do lado aberto dos lances e do patamar */
      { const z = -s * (b + 0.04), x = s * (b + 0.04), cz = -s * b, hc = 0.92; P.tubo([[-s * b, y + dh + hc, z], [s * (b - dp), y + h2 + hc, z], [x, y + h2 + hc, z], [x, y + h2 + hc + dh, cz], [x, topo + hc, s * (b - dp)]], 0.02, am, { seg: 6 }); [[-s * b, y + dh, z], [0, y + h2 / 2 + dh / 2, z], [x, y + h2, z], [x, y + h2 * 1.5 + dh / 2, 0]].forEach(([px, py, pz]) => P.cil(0.016, 0.016, hc, px, py + hc / 2, pz, am, { seg: 6 })); }
      /* guarda-corpo do vão, no pavimento de cima */
      { const z = -s * (b - 0.04), x = s * (b - 0.04), pts = [[-s * (b + 0.04), z], [x, z], [x, s * (b - dp)]]; [0.5, 1].forEach((h) => P.tubo(pts.map(([px, pz]) => [px, topo + h, pz]), 0.018, am, { seg: 6 })); pts.concat([[0, z], [x, 0]]).forEach(([px, pz]) => P.cil(0.018, 0.018, 1, px, topo + 0.5, pz, am, { seg: 6 })); }
      /* as quatro faces: peitoril, verga e pilaretes em volta do vão (sem vidro); a porta fica na frente, no térreo */
      [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]].forEach(([sx, sz, ry], f) => {
        const lar = (f < 2 ? W : D) - 2 * pl, X = sx * (hw - e / 2 - rec), Z = sz * (hd - e / 2 - rec), por = f === 0 && !i, vL = por ? 1.1 : f < 2 ? vao : vao * 0.55, vH = por ? 2.15 : 1.3, y0 = por ? 0 : 1.05, lat = (lar - vL) / 2, op = { ry, semArred: true, tinta: true };
        const poe = (w, h, u, yc) => P.caixa(w, h, e, X + Math.cos(ry) * u, y + yc, Z - Math.sin(ry) * u, conc, op);
        if (y0 > 0) poe(lar, y0, 0, y0 / 2); poe(lar, pe - lj - y0 - vH, 0, y0 + vH + (pe - lj - y0 - vH) / 2); poe(lat, vH, -(vL + lat) / 2, y0 + vH / 2); poe(lat, vH, (vL + lat) / 2, y0 + vH / 2);
      });
      [1, -1].forEach((t) => { P.caixa(W + 0.04, 0.22, 0.05, 0, topo - 0.11, t * hd, verm, { semArred: true }); P.caixa(0.05, 0.22, D - 0.02, t * hw, topo - 0.11, 0, verm, { semArred: true }); });   /* faixa de cada laje */
      [1, -1].forEach((t) => { P.caixa(W - 2 * pl, lj, e + rec, 0, topo - lj / 2, t * (hd - (e + rec) / 2), conc, { semArred: true }); P.caixa(e + rec, lj, D - 2 * pl, t * (hw - (e + rec) / 2), topo - lj / 2, 0, conc, { semArred: true }); });   /* a laje por cima das paredes */
    }
    const T0 = 0.12 + H;
    /* cobertura: guarda-corpo de 1,10 m e lança com roldana */
    [0.55, 1.1].forEach((h) => { [-1, 1].forEach((s) => { P.caixa(W - 0.1, 0.045, 0.045, 0, T0 + h, s * (hd - 0.06), aco, { semArred: true }); P.caixa(0.045, 0.045, D - 0.1, s * (hw - 0.06), T0 + h, 0, aco, { semArred: true }); }); });
    [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0]].forEach(([x, z]) => P.caixa(0.05, 1.1, 0.05, x * (hw - 0.06), T0 + 0.55, z * (hd - 0.06), aco, { semArred: true }));
    const bx = -1.05, bz = hd + 0.75; P.caixa(0.14, 0.14, hd + 1.5, bx, T0 + 1.32, (hd + 1.5) / 2 - 0.55, verm, { semArred: true }); [0.35, -0.5].forEach((z) => P.caixa(0.12, 1.3, 0.12, bx, T0 + 0.65, z, verm, { semArred: true })); P.tubo([[bx, T0 + 0.35, 0.4], [bx, T0 + 1.25, hd + 0.5]], 0.04, verm, { seg: 6 });
    P.cilDeitado(0.11, 0.07, 'x', bx, T0 + 1.13, bz, aco, { seg: 18 }); [-1, 1].forEach((s) => P.caixa(0.03, 0.24, 0.05, bx + s * 0.055, T0 + 1.2, bz, aco, { semArred: true }));
    const corda = K.fosco ? K.fosco(0xe8e2cf) : K.plastico(0xe8e2cf, 0.9); [-0.1, 0.1].forEach((s) => P.cil(0.012, 0.012, T0 + 1.1, bx, (T0 + 1.13) / 2, bz + s, corda, { seg: 6 }));   /* corda em circuito: sobe de um lado, desce do outro */
    P.cilDeitado(0.09, 0.05, 'x', bx, 0.09, bz, aco, { seg: 14 });
    /* manequim de resgate, preso à corda da frente */
    P.sub(bx, 0.12, bz + 0.1, { parte: 'manequim de resgate', movel: { chave: 'manequim379', tipo: 'deslizar', curso: [0, Math.min(H - 1.2, 10.6), 0], dur: 5, suave: true, rotulos: ['içar o manequim de resgate', 'descer o manequim de resgate'] } }, (Q) => {
      const r = K.plastico(0xf97316, 0.85), p = K.plastico(0x1f2937, 0.8); Q.cil(0.17, 0.15, 0.6, 0, 1.12, 0.17, r, { seg: 14 }); Q.esfera(0.115, 0, 1.62, 0.17, r, { seg: 14 }); Q.cil(0.06, 0.07, 0.1, 0, 1.47, 0.17, r, { seg: 10 });
      [-1, 1].forEach((s) => { Q.cil(0.075, 0.06, 0.74, s * 0.085, 0.46, 0.17, r, { seg: 10 }); Q.caixa(0.1, 0.08, 0.22, s * 0.085, 0.05, 0.21, p, { r: 0.02 }); Q.cil(0.05, 0.045, 0.62, s * 0.225, 1.08, 0.17, r, { seg: 10, rz: s * 0.1 }); });
      Q.caixa(0.36, 0.05, 0.34, 0, 0.9, 0.17, p, { r: 0.015 }); [-0.1, 0.1].forEach((x) => Q.caixa(0.05, 0.62, 0.02, x, 1.15, 0.345, p, { semArred: true })); Q.tubo([[0, 1.36, 0.02], [0, 1.6, 0], [0, 1.85, 0]], 0.014, p, { seg: 6 }); Q.caixa(0.05, 0.12, 0.05, 0, 1.88, 0, K.metal(0xd4af37), { semArred: true });
    });
    /* escada de marinheiro, por fora, do lado direito, com o guarda-corpo circular a partir de 2,5 m */
    const ex = hw + 0.24; [-1, 1].forEach((s) => { P.caixa(0.05, H + 1.1, 0.05, ex, 0.12 + (H + 1.1) / 2, s * 0.23, aco, { semArred: true }); for (let y = 1.2; y < H; y += 3) P.caixa(0.24, 0.04, 0.04, ex - 0.12, y, s * 0.23, aco, { semArred: true }); });
    for (let y = 0.42; y < H + 0.2; y += 0.3) P.caixa(0.03, 0.03, 0.46, ex, y, 0, aco, { semArred: true });
    const arco = (y) => { const pts = []; for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + Math.PI * k / 8; pts.push([ex + Math.cos(a) * 0.68, y, Math.sin(a) * 0.38]); } P.tubo([[ex, y, -0.23]].concat(pts, [[ex, y, 0.23]]), 0.014, aco, { seg: 5 }); }; for (let y = 2.6; y < H + 1.1; y += 1.2) arco(y);
    [-0.8, 0, 0.8].forEach((a) => P.caixa(0.03, H - 1.5, 0.012, ex + Math.cos(a) * 0.68, 2.6 + (H - 1.5) / 2, Math.sin(a) * 0.38, aco, { semArred: true, ry: -a }));
  }
  /** em que se pisa na torre, no ponto (x, z): o piso de cada pavimento, os degraus e os patamares */
  function pisosTorre(o, x, z) {
    const W = +o.largura || 4, D = +o.profundidade || 4, H = +o.altura || 15, n = andaresTT(H), pe = H / n, iX = W / 2 - TT.e - TT.rec, iZ = D / 2 - TT.e - TT.rec, b = TT.b, out = [0]; if (Math.abs(x) <= W / 2 + 0.25 && Math.abs(z) <= D / 2 + 0.25) out.push(0.12);
    if (Math.abs(x) > W / 2 || Math.abs(z) > D / 2) return out; const dentro = Math.abs(x) <= iX && Math.abs(z) <= iZ;
    for (let i = 0; i < n; i++) { const s = i % 2 ? -1 : 1, u = s * x, v = s * z, y = 0.12 + i * pe, A = v < -b && u > -b, B = u > b && v < b; if (!dentro) { if (i === n - 1) out.push(y + pe); continue; } if (!A && !B) { out.push(y + pe); continue; } const dp = 2 * b / TT.nd, dh = pe / 2 / TT.nd; if (A && u < b) out.push(y + Math.min(TT.nd, Math.floor((u + b) / dp) + 1) * dh); else if (A) out.push(y + pe / 2); else out.push(y + pe / 2 + Math.min(TT.nd, Math.floor((v + b) / dp) + 1) * dh); }
    return out;
  }

  /* ═════════════ torre de rádio (treliçada, três pernas) ═════════════ */
  function torreRadio(P, c) {
    const { K, H } = c, alt = H - 2.6, n = Math.max(4, Math.round(alt / 1.4)), r0 = c.W * 0.42, r1 = 0.12, R = (y) => r0 + (r1 - r0) * y / alt, A = [0, 1, 2].map((k) => k / 3 * TAU + Math.PI / 2), verm = K.pintado(0xdc2626), bra = K.pintado(0xf4f4f0), aco = K.metal(ACO), pt = (k, y) => [Math.cos(A[k % 3]) * R(y), y + 0.12, Math.sin(A[k % 3]) * R(y)];
    A.forEach((a) => { P.caixa(0.34, 0.12, 0.34, Math.cos(a) * r0, 0.06, Math.sin(a) * r0, K.pintado(0xb8b5b0), { ry: -a, semArred: true }); });
    for (let i = 0; i < n; i++) { const y0 = i * alt / n, y1 = (i + 1) * alt / n, m = i % 2 ? bra : verm; for (let k = 0; k < 3; k++) { P.tubo([pt(k, y0), pt(k, y1)], 0.028, m, { seg: 6 }); P.tubo([pt(k, y1), pt(k + 1, y1)], 0.014, m, { seg: 4 }); P.tubo([pt(k, y0), pt(k + 1, y1)], 0.012, m, { seg: 4 }); if (i < n - 2) P.tubo([pt(k + 1, y0), pt(k, y1)], 0.012, m, { seg: 4 }); } }
    const T0 = alt + 0.12; P.cil(0.16, 0.16, 0.05, 0, T0 + 0.025, 0, aco, { seg: 14 }); P.cil(0.022, 0.03, 2.2, 0, T0 + 1.15, 0, K.plastico(0xf4f4f0, 0.5), { seg: 8 }); P.cil(0.035, 0.05, 0.28, 0, T0 + 0.19, 0, aco, { seg: 10 });
    P.cil(0.05, 0.06, 0.08, 0.12, T0 + 0.09, 0, aco, { seg: 10 }); P.cil(0.055, 0.055, 0.12, 0.12, T0 + 0.19, 0, K.emissor(0xff2a2a, 1.5), { seg: 12 });   /* luz de topo: acesa, sem piscar */
    /* duas parabólicas; a de baixo gira */
    const prato = (Q, r) => { Q.torno([[0.02, 0], [r * 0.5, r * 0.07], [r * 0.8, r * 0.19], [r, r * 0.31], [r * 1.02, r * 0.31], [r * 0.82, r * 0.17], [r * 0.5, r * 0.045], [0.02, -0.02]], 0, 0, 0.2, K.pintado(0xf1f5f9), { seg: 26, rx: Math.PI / 2 }); Q.cilDeitado(0.05, 0.2, 'z', 0, 0, 0.1, aco, { seg: 10 }); [0, 1, 2].forEach((k) => { const a = k / 3 * TAU; Q.tubo([[Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, 0.2 + r * 0.19], [0, 0, 0.2 + r * 0.85]], 0.008, aco, { seg: 4 }); }); Q.cilDeitado(0.045, 0.1, 'z', 0, 0, 0.2 + r * 0.85, K.plastico(0x374151, 0.6), { seg: 10 }); };
    const y1 = 0.12 + alt * 0.52, y2 = 0.12 + alt * 0.74; P.sub(0, y1, 0, { parte: 'parabólica', movel: { chave: 'prato379', tipo: 'porta', eixo: 'y', angulo: 1.9, dur: 3, suave: true, rotulos: ['girar a parabólica', 'voltar a parabólica'] } }, (Q) => { const d = R(alt * 0.52); Q.toro ? Q.toro(d + 0.03, 0.02, 0, 0, 0, aco, { rx: Math.PI / 2, seg: 6 }) : 0; Q.sub ? Q.sub(0, 0, d, {}, (S) => prato(S, 0.5)) : prato(Q, 0.5); });
    P.sub(0, y2, 0, {}, (Q) => { Q.sub ? Q.sub(-R(alt * 0.74) - 0.02, 0, 0, {}, (S) => { S.cilDeitado(0.03, 0.2, 'x', -0.1, 0, 0, aco, { seg: 8 }); S.torno([[0.01, 0], [0.16, 0.03], [0.3, 0.1], [0.31, 0.1], [0.17, 0.015], [0.01, -0.015]], -0.2, 0, 0, K.pintado(0xf1f5f9), { seg: 22, rz: Math.PI / 2 }); S.cilDeitado(0.03, 0.06, 'x', -0.44, 0, 0, K.plastico(0x374151, 0.6), { seg: 8 }); S.tubo([[-0.24, 0.1, 0], [-0.44, 0, 0]], 0.007, aco, { seg: 4 }); S.tubo([[-0.24, -0.1, 0], [-0.44, 0, 0]], 0.007, aco, { seg: 4 }); }) : 0; });
    P.caixa(0.5, 0.6, 0.28, Math.cos(A[0]) * r0 * 0.2, 0.42, Math.sin(A[0]) * r0 + 0.02, K.pintado(0xcbd5e1), { r: 0.01 }); P.tubo([[Math.cos(A[0]) * r0 * 0.2, 0.7, Math.sin(A[0]) * r0], [Math.cos(A[0]) * R(alt * 0.5), alt * 0.5, Math.sin(A[0]) * R(alt * 0.5) - 0.03], [0.05, alt, 0]], 0.016, K.borracha ? K.borracha(0x1c1d1f) : K.plastico(0x1c1d1f, 0.9), { seg: 6 });   /* armário dos rádios e o cabo que sobe */
  }

  /* ═════════════ heliponto elevado ═════════════ */
  const desH = (g, w, h) => { g.fillStyle = '#4b5563'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f8fafc'; g.lineWidth = w * 0.022; g.beginPath(); g.arc(w / 2, h / 2, w * 0.452, 0, TAU); g.stroke(); g.strokeStyle = '#facc15'; g.lineWidth = w * 0.03; g.beginPath(); g.arc(w / 2, h / 2, w * 0.35, 0, TAU); g.stroke(); g.fillStyle = '#f8fafc'; g.fillRect(w * 0.21, h * 0.37, w * 0.58, h * 0.26); g.fillRect(w * 0.37, h * 0.21, w * 0.26, h * 0.58); g.fillStyle = '#dc2626'; [0.415, 0.545].forEach((x) => g.fillRect(w * x, h * 0.37, w * 0.04, h * 0.26)); g.fillRect(w * 0.415, h * 0.48, w * 0.17, h * 0.04); };
  function heliponto(P, c) {
    const { K, T, W, H } = c, R = W / 2 - 1.55, yT = Math.max(0.35, H - 3), aco = K.metal(0x8b929a), verde = K.emissor(0x22c55e, 1.4), n = 12, alto = yT > 0.8, vao = alto ? 0.13 : 0;
    /* deque: lado, tampo pintado e fundo são três peças sem face repetida */
    P.cil(R, R, 0.26, 0, yT - 0.13, 0, K.pintado(0x6b7280), { seg: 48, aberto: true, umLado: true }); P.add(new T.CircleGeometry(R, 48), K.textura('heli379', desH, 512, 512), 0, yT, 0, { rx: -Math.PI / 2 }); P.add(new T.CircleGeometry(R, 48), K.pintado(0x4b5563), 0, yT - 0.26, 0, { rx: Math.PI / 2 });
    if (alto) {
      const viga = (r) => { for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, b = (k + 1.5) / 8 * TAU; P.tubo([[Math.cos(a) * r, yT - 0.34, Math.sin(a) * r], [Math.cos(b) * r, yT - 0.34, Math.sin(b) * r]], 0.07, aco, { seg: 6 }); } }; viga(R * 0.62); viga(R * 0.97);
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, r = R * 0.8, cx = Math.cos(a), cz = Math.sin(a); P.caixa(0.36, 0.05, 0.36, cx * r, 0.025, cz * r, aco, { ry: -a, semArred: true }); P.cil(0.1, 0.1, yT - 0.4, cx * r, 0.05 + (yT - 0.4) / 2, cz * r, aco, { seg: 12 }); P.tubo([[cx * R * 0.6, yT - 0.34, cz * R * 0.6], [cx * R * 0.98, yT - 0.34, cz * R * 0.98]], 0.07, aco, { seg: 6 }); }
      /* escada inclinada de acesso, com corrimão; a tela de proteção para antes dela */
      const deg = Math.max(3, Math.round(yT / 0.24)), piso = 0.13, xe = -R - 0.12; for (let k = 1; k < deg; k++) P.caixa(0.2, 0.03, 0.8, xe - (deg - k) * piso, k * yT / deg - 0.015, 0, aco, { semArred: true });
      [-1, 1].forEach((s) => { const z = s * 0.43, a = [xe - deg * piso, 0.05, z], b = [xe + 0.04, yT - 0.05, z], am = K.pintado(0xf2c230); P.tubo([a, b], 0.04, aco, { seg: 6 }); P.tubo([[a[0], 0.95, z], [b[0], yT + 0.95, z], [b[0] + 0.5, yT + 0.95, z], [b[0] + 0.5, yT, z]], 0.02, am, { seg: 6 }); [0.02, 0.5, 0.98].forEach((t) => P.cil(0.016, 0.016, 0.9, a[0] + (b[0] - a[0]) * t, 0.5 + (yT - 0.1) * t, z, am, { seg: 6 })); });
    }
    /* tela de proteção em volta (1,5 m), presa por braços */
    const tela = K.textura('heli379_tela', (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#a3aab2'; g.lineWidth = 2; for (let i = 0; i <= w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, 64, 64, { transparent: true, alphaTest: 0.4, side: T.DoubleSide }), an = new T.RingGeometry(R + 0.06, R + 1.5, 48, 1, Math.PI + vao, TAU - 2 * vao); { const u = an.attributes.uv, p = an.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * 1.6, p.getY(i) * 1.6); }
    P.add(an, tela, 0, yT - 0.1, 0, { rx: -Math.PI / 2 }); for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU; P.tubo([[Math.cos(a) * R, yT - 0.16, Math.sin(a) * R], [Math.cos(a) * (R + 1.5), yT - 0.09, Math.sin(a) * (R + 1.5)]], 0.025, aco, { seg: 5 }); }
    { const pts = []; for (let k = 0; k <= 48; k++) { const a = Math.PI + vao + (TAU - 2 * vao) * k / 48; pts.push([Math.cos(a) * (R + 1.5), yT - 0.09, Math.sin(a) * (R + 1.5)]); } if (alto) { pts.unshift([Math.cos(Math.PI + vao) * R, yT - 0.12, Math.sin(Math.PI + vao) * R]); pts.push([Math.cos(Math.PI - vao) * R, yT - 0.12, Math.sin(Math.PI - vao) * R]); } P.tubo(pts, 0.025, aco, { seg: 5 }); }
    for (let k = 0; k < n; k++) { const a = (alto ? k + 0.5 : k) / n * TAU, x = Math.cos(a) * (R - 0.14), z = Math.sin(a) * (R - 0.14); P.cil(0.075, 0.09, 0.05, x, yT + 0.025, z, K.metal(0x4b5563), { seg: 12 }); P.cil(0.05, 0.06, 0.05, x, yT + 0.075, z, verde, { seg: 12 }); }   /* luzes verdes da borda */
    /* biruta */
    const bx = Math.cos(-0.75) * (R + 0.7), bz = Math.sin(-0.75) * (R + 0.7); P.cil(0.03, 0.04, 2.7, bx, yT + 1.2, bz, K.pintado(0xf4f4f0), { seg: 10 });
    P.sub(bx, yT + 2.5, bz, { parte: 'biruta', movel: { chave: 'biruta379', tipo: 'porta', eixo: 'y', angulo: 2.3, dur: 2.6, suave: true, rotulos: ['virar a biruta (o vento muda)', 'voltar a biruta'] } }, (Q) => { Q.toro ? Q.toro(0.2, 0.012, 0.06, 0, 0, aco, { ry: Math.PI / 2, seg: 5 }) : 0; for (let k = 0; k < 5; k++) { const a0 = 0.2 - k * 0.024, a1 = 0.2 - (k + 1) * 0.024; Q.cil(a1, a0, 0.3, 0.21 + k * 0.3, -k * 0.035, 0, K.plastico(k % 2 ? 0xf8fafc : 0xf97316, 0.9), { rz: -Math.PI / 2, seg: 16, aberto: true }); } });
  }

  /** em que se pisa no heliponto: a pista, os degraus da escada e o chão embaixo dela */
  const pistaDe = (o) => ({ R: (+o.largura || 16) / 2 - 1.55, yT: Math.max(0.35, (+o.altura || 5.4) - 3) });
  function pisosHeliponto(o, x, z) {
    const { R, yT } = pistaDe(o), out = [0]; if (Math.hypot(x, z) <= R) out.push(yT); else if (yT > 0.8 && Math.abs(z) <= 0.45) { const deg = Math.max(3, Math.round(yT / 0.24)), k = Math.floor((x + R + 0.12 + 0.1) / 0.13) + deg; if (k >= 1 && x < -R + 0.1) out.push(Math.min(deg, k) * yT / deg); }
    return out;
  }
  /* sem isto o topo do objeto era a caixa dele inteira: quem caía sobre o heliponto parava na altura da biruta, 3 m acima da pista */
  (function andaveis(n) { const S = window.Superficies317; if (!S || !S.registrar) { if (n < 60) setTimeout(() => andaveis(n + 1), 300); return; } S.registrar('heliponto379', pisosHeliponto); S.registrar('torre-treino379', pisosTorre); S.registrar('torre-radio379', () => [0]); })(0);

  /* ═════════════ registro ═════════════ */
  const IC = (s) => '<path d="' + s + '"/>';
  const reg = (tipo, rotulo, cor, icone, emoji, modelos, mais) => { const m0 = modelos[Object.keys(modelos)[0]]; try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'cidade', especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: cor }, icone, build: () => true }); } catch (e) { /* ignora */ } if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'cidade'); OD.registrar(tipo, Object.assign({ rotulo, padrao: Object.keys(modelos)[0], icone: emoji, modelos }, mais || {})); };
  const pista = (o) => { const { R, yT } = pistaDe(o); return [{ k: 'pista', rotulo: 'Pista de pouso', y: yT, x0: -R, x1: R, z0: -R, z1: R }]; };   /* helicóptero posto em cima pousa na pista, não na altura da biruta */
  reg('torre-treino379', 'Torre de treinamento dos bombeiros', VERM, IC('M7 21V4h10v17z M7 8h10 M7 12h10 M7 16h10 M17 6h3v4'), '🧗', {
    cinco: { rotulo: 'Torre de 5 pavimentos (4 × 4 × 15 m)', w: 4, d: 4, h: 15, info: 'Escada por dentro até a cobertura, vãos sem vidro e manequim de resgate na corda; E iça e desce', build: torreTreino, apoios: (o) => [{ k: 'cobertura', rotulo: 'Cobertura', y: 0.12 + (+o.altura || 15), x0: -1.7, x1: 0.7, z0: -0.7, z1: 1.7 }] },
    tres: { rotulo: 'Torre de 3 pavimentos (4 × 4 × 9 m)', w: 4, d: 4, h: 9, info: 'A mesma torre, para quartel pequeno', build: torreTreino, apoios: (o) => [{ k: 'cobertura', rotulo: 'Cobertura', y: 0.12 + (+o.altura || 9), x0: -1.7, x1: 0.7, z0: -0.7, z1: 1.7 }] } });
  reg('torre-radio379', 'Torre de rádio treliçada', 0xdc2626, IC('M12 3L6 21 M12 3l6 18 M9 12h6 M7.5 17h9 M5 6a8 8 0 0 1 3-3 M19 6a8 8 0 0 0-3-3'), '📡', {
    telhado_14: { rotulo: 'Torre de 14 m para cobertura', w: 1.5, d: 1.5, h: 14, info: 'Faixas vermelhas e brancas, antena vertical, duas parabólicas e luz de topo; E gira a parabólica', build: torreRadio },
    chao_20: { rotulo: 'Torre de 20 m, no chão', w: 2.4, d: 2.4, h: 20, info: 'A mesma treliça, com base maior', build: torreRadio } });
  reg('heliponto379', 'Heliponto elevado', 0x4b5563, IC('M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M9 8v8 M15 8v8 M9 12h6'), '🚁', {
    elevado_13: { rotulo: 'Heliponto elevado de 13 m, sobre estrutura metálica', w: 16, d: 16, h: 5.4, info: 'Letra H, luzes verdes na borda, tela de proteção e biruta; E vira a biruta', build: heliponto, apoios: pista },
    chao_13: { rotulo: 'Heliponto de 13 m, no chão', w: 16, d: 16, h: 3.35, info: 'Laje de 35 cm, sem escada', build: heliponto, apoios: pista } });

  /* planta 2D: a torre com os dois lances da escada e a corda, a treliça com as antenas e o heliponto redondo com o H */
  function planta(R, ctx, o, box, cor, gr) {
    const z = (R && R.view && R.view.zoom) || 1, W = (o.largura || 4) * z, D = (o.profundidade || 4) * z, cl = cor || '#dbeafe', br = '#f8fafc'; ctx.save(); ctx.lineWidth = gr || 1.3; ctx.strokeStyle = cl;
    if (o.tipo === 'heliponto379') {
      const { R: rm, yT } = pistaDe(o), q = rm * z, r = Math.min(W, D) / 2, H = (k) => q * k; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = 'rgba(148,163,184,.22)'; ctx.fill(); ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(0, 0, q, 0, TAU); ctx.fillStyle = '#4b5563'; ctx.fill(); ctx.stroke();
      if (yT > 0.8) { const x0 = -q - (0.12 + 1.3) * z, w = 0.45 * z; ctx.fillStyle = '#334155'; ctx.fillRect(x0, -w, 1.42 * z, 2 * w); ctx.beginPath(); for (let k = 0; k <= 6; k++) { ctx.moveTo(x0 + k * 0.22 * z, -w); ctx.lineTo(x0 + k * 0.22 * z, w); } ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, H(0.7), 0, TAU); ctx.strokeStyle = '#facc15'; ctx.lineWidth = Math.max(1, H(0.05)); ctx.stroke(); ctx.fillStyle = br; ctx.fillRect(-H(0.58), -H(0.26), H(1.16), H(0.52)); ctx.fillRect(-H(0.26), -H(0.58), H(0.52), H(1.16)); ctx.fillStyle = '#dc2626'; [-0.17, 0.09].forEach((x) => ctx.fillRect(H(x), -H(0.26), H(0.08), H(0.52))); ctx.fillRect(-H(0.17), -H(0.04), H(0.34), H(0.08));
    } else if (o.tipo === 'torre-radio379') {
      const r = Math.min(W, D) * 0.46, p = (k, f) => { const a = k / 3 * TAU + Math.PI / 2; return [Math.cos(a) * r * f, Math.sin(a) * r * f]; }; ctx.beginPath(); for (let k = 0; k < 3; k++) ctx[k ? 'lineTo' : 'moveTo'](...p(k, 1)); ctx.closePath(); ctx.fillStyle = 'rgba(220,38,38,.28)'; ctx.fill(); ctx.stroke(); ctx.strokeStyle = br; ctx.beginPath(); for (let k = 0; k < 3; k++) { ctx.moveTo(0, 0); ctx.lineTo(...p(k, 1)); } ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, Math.max(1.5, r * 0.14), 0, TAU); ctx.fillStyle = '#ef4444'; ctx.fill(); [0.75, 1.05].forEach((f) => [0, Math.PI].forEach((a) => { ctx.beginPath(); ctx.arc(0, 0, r * f, a - 0.5, a + 0.5); ctx.stroke(); }));
    } else {
      const m = (v) => v * z, hw = W / 2, hd = D / 2, i = hw - m(0.26), j = hd - m(0.26), b = m(TT.b), n = TT.nd; ctx.beginPath(); ctx.rect(-hw, -hd, W, D); ctx.fillStyle = '#57534e'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#292524'; ctx.fillRect(-i, -j, 2 * i, 2 * j); ctx.fillStyle = '#292524'; ctx.fillRect(-m(0.55), hd - m(0.3), m(1.1), m(0.32));
      ctx.strokeStyle = br; ctx.lineWidth = Math.max(0.6, (gr || 1.3) * 0.6); ctx.beginPath(); for (let k = 0; k <= n; k++) { const q = -b + k * 2 * b / n; ctx.moveTo(q, -j); ctx.lineTo(q, -b); ctx.moveTo(b, q); ctx.lineTo(i, q); } ctx.moveTo(-b, -b); ctx.lineTo(b, -b); ctx.lineTo(b, b); ctx.moveTo(-b, -(b + j) / 2); ctx.lineTo((b + i) / 2, -(b + j) / 2); ctx.lineTo((b + i) / 2, b); ctx.lineTo((b + i) / 2 - m(0.12), b - m(0.2)); ctx.moveTo((b + i) / 2, b); ctx.lineTo((b + i) / 2 + m(0.12), b - m(0.2)); ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = Math.max(1.2, m(0.1)); ctx.beginPath(); ctx.moveTo(-m(1.05), -m(0.55)); ctx.lineTo(-m(1.05), hd + m(0.95)); ctx.stroke(); ctx.beginPath(); ctx.arc(-m(1.05), hd + m(0.75), Math.max(1.8, m(0.14)), 0, TAU); ctx.fillStyle = '#f97316'; ctx.fill(); ctx.strokeStyle = cl; ctx.lineWidth = gr || 1.3; ctx.strokeRect(hw, -m(0.23), m(0.3), m(0.46));
    }
    ctx.restore();
  }
  (function no2D(n) { const OT = window.ObjectTypes; if (!OT || !OT.get) { if (n < 60) setTimeout(() => no2D(n + 1), 500); return; } ['torre-treino379', 'torre-radio379', 'heliponto379'].forEach((t) => { const d = OT.get(t); if (d) { d.matchesDraw2D = (o) => !!o && o.tipo === t && o.forma !== 'imagem'; d.draw2D = planta; d.semCaixa2D = true; } }); try { if (OT._neg2D) OT._neg2D.clear(); } catch (e) { /* ignora */ } })(0);

  const docs = () => { const G = window.ObjDocsDados && ObjDocsDados.D; if (!G) return false;
    G['torre-treino379'] = { r: 'Torre onde os bombeiros treinam subida, descida por corda e resgate em altura.', u: 'Fica no pátio do quartel. Entre pela porta e suba a escada até a cobertura. No Ver em 3D, mire no manequim laranja e aperte E: ele sobe pela corda até o último pavimento; E de novo desce.', m: 'Planta de 4 × 4 m, pavimentos de 3 m (15 m com cinco, 9 m com três); por dentro, dois lances de 8 degraus de 18,75 × 20 cm por pavimento; por fora, escada de marinheiro com guarda-corpo circular a partir de 2,5 m.', faz: 'Iça e desce o manequim de resgate.', teclas: 'E' };
    G['torre-radio379'] = { r: 'Torre treliçada de rádio, com antena vertical, duas parabólicas e luz vermelha de topo.', u: 'Vai na cobertura da delegacia ou no chão. E gira a parabólica de baixo.', m: '14 m para cobertura (base de 1,5 m) e 20 m no chão (base de 2,4 m).', faz: 'Gira a parabólica.', teclas: 'E' };
    G['heliponto379'] = { r: 'Área de pouso de helicóptero, elevada (na cobertura do hospital) ou no chão.', u: 'Ponha um helicóptero em cima dela para pousar e decolar. E vira a biruta.', m: 'Área de pouso de 12,9 m de diâmetro, tela de proteção de 1,5 m em volta; a elevada fica a 2,4 m da laje, com escada.', faz: 'A biruta mostra o vento.', teclas: 'E' };
    return true; };
  if (!docs()) { setTimeout(docs, 1500); document.addEventListener('DOMContentLoaded', () => setTimeout(docs, 500)); }

  /** o que cada prédio do catálogo tinha quando era inteiro: { origem, sala (largura e fundo do prédio), N, põe(papel, tipo, u, v, dy, extra, andar) } */
  function doPredio(origem, L, D, N) {
    const t = origem && origem.tipo, m = (origem && origem.modelo) || '';
    if (t === 'quartel-bombeiros') return [['torre-treino', 'torre-treino379', -L / 2 + 2.6, -D / 2 - 3.4, Math.PI, { modelo: 'cinco', largura: 4, profundidade: 4, altura: 15, nome: 'Torre de treinamento' }, 0]];
    if (t === 'delegacia-policia') return [['torre-radio', 'torre-radio379', L / 2 - 2.4, -D / 2 + 2.4, 0, { modelo: 'telhado_14', largura: 1.5, profundidade: 1.5, altura: 14, nome: 'Torre de rádio' }, N]];
    if (t === 'hospital' && (m === 'geral' || !m) && L >= 34 && D >= 17) return [['heliponto', 'heliponto379', L / 2 - 8.6, 0, 0, { modelo: 'elevado_13', largura: 16, profundidade: 16, altura: 5.4, nome: 'Heliponto' }, N]];
    return [];
  }
  window.Emergencia379 = { doPredio };
})();
