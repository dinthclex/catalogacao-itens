/* ============================================================================================================================================
 * js/objetos/bombas-378.js — [378ª rodada, lote 8] BOMBA D'ÁGUA, BOIA E CISTERNA (tipos 'bomba-agua378', 'boia-caixa378' e 'cisterna378')
 *
 * Pedido (verbatim): "Quando for fazer a rede de esgoto e água completos, use todos os elementos que envolvem água e esgoto, deste conexões,
 * tubos, vaso sanitário, caixa de água, todos devem ser funcionais e ter água dentro, esvaziando e enchendo os compartimentos."
 *
 * CAUSA de existirem: num prédio, a água da rua não tem pressão para chegar à cobertura; ela para na cisterna do subsolo e sobe pela bomba de
 * recalque. O catálogo tinha caixa d'água, canos, registros e aparelhos, mas nenhuma bomba, nenhuma boia e nenhuma cisterna.
 *
 * MEDIDAS (nota assets/pesquisas/rede-de-agua-e-esgoto-287.md): bomba centrífuga de ½ cv com bocas de 1", rotor de 104 mm, até 5,6 m³/h e 20 m de
 * altura; torneira de boia de ½" e ¾" com 395 mm de ponta a ponta, boia de 127 × 89 mm e 6,6 a 21,6 L/min; cisterna de 5.000 L com 2,24 m de
 * diâmetro e 1,84 m de altura; 60 % da reserva embaixo e 40 % em cima (NBR 5626); limpeza e extravasor em todo reservatório.
 *
 * FUNCIONA com js/agua-378.js: a bomba puxa pela sucção e empurra pela descarga (ou pela ligação embutida, sem canos), liga sozinha quando a caixa de
 * cima baixa de 70 % e desliga cheia; a boia abre a entrada da caixa onde está; a cisterna enche da rua e tem tampa, visor de nível, limpeza e
 * extravasor. JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.ObjDet.registrar || window.Bombas378) return;
  const OD = window.ObjDet, A = window.Agua378, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const MARROM = 0x7a4a2a, INOX = 0xc3c9cf;
  /* ═════════════ peças comuns ═════════════ */
  /** ponta do adaptador soldável onde o cano encaixa (n = eixo para fora) */
  function bocal(P, K, p, n, de, cor) {
    const ei = Math.abs(n[1]) > 0.5 ? 'y' : Math.abs(n[0]) > 0.5 ? 'x' : 'z', L = 0.03, r = de / 2 + 0.004, c = [p[0] - n[0] * L / 2, p[1] - n[1] * L / 2, p[2] - n[2] * L / 2], m = K.plastico(cor == null ? MARROM : cor, 0.5), rot = ei === 'x' ? { rz: Math.PI / 2 } : ei === 'z' ? { rx: Math.PI / 2 } : {};
    P.torno([[de / 2, -L / 2], [r, -L / 2], [r, L / 2], [de / 2, L / 2], [de / 2, -L / 2]], c[0], c[1], c[2], m, Object.assign({ seg: 16 }, rot)); P.cil(de / 2, de / 2, 0.002, c[0] - n[0] * (L / 2 - 0.004), c[1] - n[1] * (L / 2 - 0.004), c[2] - n[2] * (L / 2 - 0.004), K.plastico(0x20262d, 0.8), Object.assign({ seg: 14 }, rot));
  }
  /** motobomba monobloco deitada no eixo X: voluta em x = 0,1·s, motor para −x; devolve { suc, desc } */
  function motobomba(P, K, o) {
    const s = o.s || 1, x = o.x || 0, y = (o.y || 0) + 0.105 * s, z = o.z || 0, ferro = K.pintado(o.cor), mot = K.pintado(o.corM || 0x2b5c9e), esc = K.pintado(0x20262d), xv = x + 0.1 * s;
    P.cilDeitado(0.084 * s, 0.056 * s, 'x', xv, y, z, ferro, { seg: 26 }); P.cilDeitado(0.06 * s, 0.018 * s, 'x', xv + 0.037 * s, y, z, ferro, { seg: 20 });
    P.cilDeitado(0.027 * s, 0.054 * s, 'x', xv + 0.071 * s, y, z, ferro, { seg: 16 }); P.cil(0.027 * s, 0.031 * s, 0.075 * s, xv, y + 0.105 * s, z, ferro, { seg: 16 });
    P.cil(0.008 * s, 0.008 * s, 0.014 * s, xv, y + 0.062 * s, z + 0.06 * s, K.pintado(0xd8b54a), { seg: 6, rx: Math.PI / 4 });   /* bujão de escorva */
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26; P.cilDeitado(0.0055 * s, 0.01 * s, 'x', xv + 0.032 * s, y + Math.cos(a) * 0.072 * s, z + Math.sin(a) * 0.072 * s, K.pintado(0xaab2bb), { seg: 6 }); }
    P.cilDeitado(0.05 * s, 0.03 * s, 'x', x + 0.058 * s, y, z, ferro, { seg: 18 }); P.cilDeitado(0.062 * s, 0.185 * s, 'x', x - 0.048 * s, y, z, mot, { seg: 22 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; if (Math.cos(a) > 0.86) continue; P.caixa(0.16 * s, 0.011 * s, 0.0035 * s, x - 0.045 * s, y + Math.cos(a) * 0.067 * s, z + Math.sin(a) * 0.067 * s, mot, { rx: a, semArred: true }); }
    P.torno([[0.066 * s, -0.024 * s], [0.071 * s, -0.024 * s], [0.071 * s, 0.022 * s], [0.02 * s, 0.03 * s], [0.02 * s, 0.026 * s], [0.066 * s, 0.018 * s], [0.066 * s, -0.024 * s]], x - 0.164 * s, y, z, esc, { seg: 20, rz: Math.PI / 2 });   /* tampa da ventoinha, vazada no centro */
    P.sub(x - 0.166 * s, y, z, { parte: 'ventoinha378' + (o.i || '') }, (Q) => { Q.cilDeitado(0.012 * s, 0.024 * s, 'x', 0, 0, 0, K.plastico(0xe5e7eb, 0.5), { seg: 10 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; Q.caixa(0.016 * s, 0.045 * s, 0.003 * s, 0, Math.cos(a) * 0.034 * s, Math.sin(a) * 0.034 * s, K.plastico(0xe5e7eb, 0.5), { rx: a, semArred: true }); } });
    P.caixa(0.095 * s, 0.045 * s, 0.07 * s, x - 0.03 * s, y + 0.083 * s, z, mot, { r: 0.006 * s }); P.cil(0.007 * s, 0.007 * s, 0.03 * s, x - 0.03 * s, y + 0.083 * s, z + 0.045 * s, K.borracha(0x1c1d1f), { rx: Math.PI / 2, seg: 8 });   /* caixa de ligação e prensa-cabo */
    [[-0.09, 0], [0.075, 0]].forEach(([dx]) => P.caixa(0.026 * s, 0.05 * s, 0.13 * s, x + dx * s, y - 0.08 * s, z, ferro, { r: 0.004 }));
    return { suc: [xv + 0.1 * s, y, z], desc: [xv, y + 0.145 * s, z] };
  }
  function manometro(P, K, x, y, z, ry, i) {
    P.cil(0.0045, 0.0045, 0.03, x, y - 0.035, z, K.pintado(0xd8b54a), { seg: 8 });
    P.sub(x, y, z, { ry }, (Q) => { Q.cil(0.026, 0.026, 0.018, 0, 0, 0, K.pintado(0x1f2937), { rx: Math.PI / 2, seg: 20 }); Q.cil(0.0235, 0.0235, 0.001, 0, 0, 0.0098, K.plastico(0xf8fafc, 0.4), { rx: Math.PI / 2, seg: 20 }); for (let k = 0; k < 7; k++) { const a = -2.2 + k * 0.733; Q.caixa(0.0012, 0.004, 0.0004, Math.sin(a) * 0.0195, Math.cos(a) * 0.0195, 0.0106, K.plastico(k > 4 ? 0xdc2626 : 0x111827, 0.6), { rz: -a, semArred: true }); } });
    P.sub(x + Math.sin(ry || 0) * 0.0112, y, z + Math.cos(ry || 0) * 0.0112, { ry }, (Q) => { Q.sub(0, 0, 0, { rz: 2.2, parte: 'ponteiro378' + (i || '') }, (R) => { R.caixa(0.0016, 0.019, 0.0006, 0, 0.0075, 0, K.plastico(0xdc2626, 0.5), { semArred: true }); }); });
  }
  const DE = { r12: 0.021, r34: 0.0264, 25: 0.025, 32: 0.032, 40: 0.04, 50: 0.05, 60: 0.06, 75: 0.075, 100: 0.1 };
  /* ═════════════ bombas ═════════════ */
  /* bocas de cada modelo: as mesmas coordenadas valem para o desenho e para o encaixe */
  const BOCAS = {
    centrifuga: { s: [[0.21, 0.105, 0], [1, 0, 0], '32'], d: [[0.1, 0.26, 0], [0, 1, 0], '32'] },
    pressurizador: { s: [[0.21, 0.457, 0], [1, 0, 0], '32'], d: [[0.1, 0.66, 0], [0, 1, 0], '32'] },
    submersa: { d: [[0, 0.4, 0], [0, 1, 0], '32'] },
    conjunto_duplo: { s: [[0.42, 0.155, 0.38], [0, 0, 1], '60'], d: [[0.1, 0.62, 0.38], [0, 0, 1], '50'] },
    incendio: { s: [[0.36, 0.228, 0], [1, 0, 0], '75'], d: [[0.17, 0.52, 0], [0, 1, 0], '60'] },
  };
  const VAZAO = { centrifuga: 1.2, pressurizador: 0.7, submersa: 1.4, conjunto_duplo: 4.5, incendio: 6 }, CORPO = { centrifuga: 0.9, pressurizador: 0.9, submersa: 1.6, conjunto_duplo: 6, incendio: 3.2 };
  const ponta = (P, K, b, cor) => bocal(P, K, b[0], b[1], DE[b[2]], cor);
  const BMOD = {
    centrifuga: { rotulo: 'Bomba centrífuga de ½ cv (bocas de 1", até 5,6 m³/h e 20 m de altura)', w: 0.42, d: 0.17, h: 0.26, info: 'Puxa pela boca da frente (sucção) e empurra pela de cima (descarga)', build(P, c) { const K = c.K, m = motobomba(P, K, { x: 0, cor: 0x3a7d5a }), b = BOCAS.centrifuga; void m; ponta(P, K, b.s); ponta(P, K, b.d); } },
    pressurizador: { rotulo: 'Pressurizador com vaso de 24 L e pressostato (liga ao abrir a torneira)', w: 0.46, d: 0.3, h: 0.66, info: 'Mantém a pressão da rede: liga sozinho quando alguém abre a água', build(P, c) {
      const K = c.K, b = BOCAS.pressurizador, az = K.pintado(0x1f6fb5); P.torno([[0, -0.21], [0.06, -0.206], [0.11, -0.185], [0.135, -0.14], [0.135, 0.14], [0.11, 0.185], [0.06, 0.206], [0, 0.21]], 0, 0.185, 0, az, { rz: Math.PI / 2, seg: 26 }); [-0.12, 0.12].forEach((x) => P.caixa(0.03, 0.09, 0.2, x, 0.045, 0, az, { r: 0.004 })); P.caixa(0.26, 0.012, 0.15, 0, 0.326, 0, az, { r: 0.003 }); [-0.08, 0.08].forEach((x) => P.caixa(0.02, 0.03, 0.12, x, 0.31, 0, az, { semArred: true }));
      P.torno([[0.012, 0], [0.03, 0], [0.03, 0.012], [0.012, 0.014], [0.012, 0]], 0.212, 0.185, 0, K.metal(INOX, 0.3), { rz: -Math.PI / 2, seg: 14 }); motobomba(P, K, { x: 0, y: 0.332, cor: 0x3d4652, corM: 0x1f6fb5 });
      P.cil(0.02, 0.02, 0.05, 0.1, 0.607, 0, K.metal(0xd6b25a, 0.35), { seg: 14 }); P.cilDeitado(0.009, 0.05, 'z', 0.1, 0.61, 0.035, K.metal(0xd6b25a, 0.35), { seg: 10 }); P.caixa(0.05, 0.06, 0.045, 0.1, 0.62, 0.08, K.plastico(0x1f2937, 0.5), { r: 0.005 }); P.cil(0.004, 0.004, 0.24, 0.17, 0.3, 0.03, K.cromo(), { seg: 8 }); manometro(P, K, 0.055, 0.64, 0.03, 0); ponta(P, K, b.s); ponta(P, K, b.d); } },
    submersa: { rotulo: 'Bomba submersa (dentro da cisterna, do poço ou da caixa)', w: 0.18, d: 0.18, h: 0.4, info: 'Fica dentro da água: puxa pela grade de baixo; não precisa de cano de sucção', build(P, c) {
      const K = c.K, ix = K.metal(INOX, 0.32), b = BOCAS.submersa; P.cil(0.072, 0.072, 0.2, 0, 0.2, 0, ix, { seg: 24 }); P.cil(0.075, 0.075, 0.02, 0, 0.012, 0, K.plastico(0x111827, 0.6), { seg: 24 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P.caixa(0.006, 0.075, 0.01, Math.cos(a) * 0.068, 0.0605, Math.sin(a) * 0.068, K.plastico(0x111827, 0.6), { ry: -a, semArred: true }); }
      P.cil(0.05, 0.05, 0.075, 0, 0.0605, 0, K.plastico(0x334155, 0.7), { seg: 14 }); P.cil(0.074, 0.074, 0.035, 0, 0.3175, 0, K.plastico(0x111827, 0.6), { seg: 24 }); P.cil(0.02, 0.026, 0.045, 0, 0.3575, 0, K.plastico(0x111827, 0.6), { seg: 14 }); P.tubo([[-0.05, 0.335, 0], [-0.05, 0.385, 0], [0.05, 0.385, 0], [0.05, 0.335, 0]].map((p) => [p[0], p[1], 0.035]), 0.005, K.plastico(0x111827, 0.6), { seg: 6 });
      P.tubo([[0.05, 0.33, -0.03], [0.07, 0.36, -0.05], [0.085, 0.34, -0.06], [0.085, 0.27, -0.07]], 0.004, K.borracha(0x1c1d1f), { cabo: 1, curvo: true, seg: 6 }); P.sub(0.085, 0.27, -0.07, { parte: 'pera378' }, (Q) => { Q.esfera(0.026, 0, -0.03, 0, K.plastico(0xf59e0b, 0.5), { seg: 12, segV: 8, sy: 1.4 }); }); ponta(P, K, b.d); } },
    conjunto_duplo: { rotulo: 'Conjunto de recalque: 2 bombas, registros, retenção e quadro (uma trabalha, a outra descansa)', w: 1.1, d: 0.78, h: 1.3, info: 'Leva a água da cisterna para a caixa de cima; as bombas se revezam a cada partida', build(P, c) {
      const K = c.K, pv = K.plastico(MARROM, 0.5), b = BOCAS.conjunto_duplo, cz = K.pintado(0x59636f), lat = K.metal(0xd6b25a, 0.35); P.caixa(1.08, 0.05, 0.76, 0, 0.025, 0, K.pintado(0xb8b8b2), { r: 0.006 });
      [-0.17, 0.17].forEach((z, i) => {
        motobomba(P, K, { x: 0, y: 0.05, z, i: i ? 'B' : 'A', cor: 0x3a7d5a, corM: 0x2b5c9e }); P.cilDeitado(0.02, 0.2, 'x', 0.32, 0.155, z, pv, { seg: 14 }); P.cilDeitado(0.027, 0.05, 'x', 0.27, 0.155, z, lat, { seg: 14 });
        P.cil(0.02, 0.02, 0.33, 0.1, 0.455, z, pv, { seg: 14 }); P.cil(0.03, 0.03, 0.06, 0.1, 0.4, z, lat, { seg: 16 }); P.cil(0.027, 0.027, 0.05, 0.1, 0.51, z, lat, { seg: 14 }); [[0.27, 0.155 + 0.034], [0.1 + 0.034, 0.51]].forEach(([x, y], q) => P.caixa(q ? 0.012 : 0.08, q ? 0.08 : 0.012, 0.018, x + (q ? 0.004 : 0.02), y + (q ? 0.02 : 0.002), z, K.pintado(0xc0342e), { r: 0.003 }));
      });
      P.cilDeitado(0.03, 0.73, 'z', 0.42, 0.155, 0, pv, { seg: 16 }); P.cilDeitado(0.025, 0.73, 'z', 0.1, 0.62, 0, pv, { seg: 16 }); [[0.42, 0.155, 0.034], [0.1, 0.62, 0.029]].forEach(([x, y, r]) => P.cilDeitado(r, 0.02, 'z', x, y, -0.36, pv, { seg: 16 })); [[0.42, 0.1], [0.1, 0.57]].forEach(([x, y]) => [-0.3, 0.3].forEach((z) => P.caixa(0.025, y - 0.05, 0.03, x + (y > 0.3 ? 0.07 : 0), 0.05 + (y - 0.05) / 2, z, cz, { semArred: true })));
      [-0.3, 0.3].forEach((z) => P.caixa(0.1, 0.02, 0.03, 0.135, 0.58, z, cz, { semArred: true })); manometro(P, K, 0.1, 0.695, 0, Math.PI / 2);
      /* quadro de comando no poste */
      P.caixa(0.04, 0.8, 0.04, -0.46, 0.45, 0, cz, { semArred: true }); P.caixa(0.16, 0.42, 0.34, -0.44, 1.06, 0, K.pintado(0xd9dde2), { r: 0.006 }); [[0.08, 0x16a34a, 'A'], [0, 0xf59e0b, 'S'], [-0.08, 0x16a34a, 'B']].forEach(([z, cor, q]) => { P.add(new P.T.CylinderGeometry(0.011, 0.011, 0.01, 12), new P.T.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.05, roughness: 0.4 }), -0.3595, 1.2, z, { solta: true, rz: Math.PI / 2, parte: 'led378' + q }); });
      P.cil(0.02, 0.02, 0.012, -0.359, 1.08, 0, K.plastico(0x111827, 0.5), { rz: Math.PI / 2, seg: 16 }); P.caixa(0.006, 0.03, 0.008, -0.351, 1.085, 0, K.plastico(0xf8fafc, 0.5), { semArred: true }); P.caixa(0.002, 0.05, 0.22, -0.3592, 0.94, 0, K.plastico(0x1d4ed8, 0.5), { semArred: true }); P.tubo([[-0.46, 0.85, 0.05], [-0.42, 0.2, 0.1], [-0.2, 0.09, 0.12], [-0.05, 0.27, 0.2]], 0.006, K.borracha(0x1c1d1f), { cabo: 1, curvo: true, seg: 6 }); ponta(P, K, b.s); ponta(P, K, b.d); } },
    incendio: { rotulo: 'Bomba de incêndio de 5 cv (liga quando o hidrante abre)', w: 0.72, d: 0.3, h: 0.52, info: 'Fluxostato: parte sozinha quando corre água na rede de hidrantes', build(P, c) { const K = c.K, b = BOCAS.incendio; P.caixa(0.62, 0.05, 0.27, -0.02, 0.025, 0, K.pintado(0x8b8f94), { r: 0.005 }); motobomba(P, K, { s: 1.7, x: 0, y: 0.05, cor: 0xc22f2a, corM: 0xc22f2a }); ponta(P, K, b.s, 0xb91c1c); ponta(P, K, b.d, 0xb91c1c); manometro(P, K, 0.24, 0.5, 0.05, 0); } },
  };
  /* ═════════════ boias ═════════════ */
  const boiaMec = (r) => (P, c) => {
    const K = c.K, lat = K.plastico(0xf3f4f1, 0.45); P.cilDeitado(r, 0.03, 'x', -0.205, 0, 0, K.plastico(0xf3f4f1, 0.5), { seg: 14 }); P.cilDeitado(r + 0.008, 0.006, 'x', -0.187, 0, 0, lat, { seg: 6 }); P.caixa(0.05, 0.034, 0.028, -0.16, 0, 0, lat, { r: 0.005 }); P.cil(0.01, 0.012, 0.03, -0.158, -0.03, 0, lat, { seg: 12 });
    P.sub(-0.143, 0.018, 0, { parte: 'haste378' }, (Q) => { Q.cilDeitado(0.0032, 0.29, 'x', 0.15, 0, 0, K.metal(0xd2d5d8, 0.35), { seg: 8 }); Q.caixa(0.03, 0.012, 0.02, 0.004, -0.004, 0, lat, { r: 0.003 }); Q.esfera(0.0635, 0.2865, -0.012, 0, K.plastico(0xf8faf7, 0.4), { seg: 18, segV: 12, sy: 0.7 }); Q.cil(0.008, 0.008, 0.016, 0.2865, 0.034, 0, K.metal(0xd2d5d8, 0.35), { seg: 8 }); });
  };
  const FMOD = {
    mecanica_12: { rotulo: 'Torneira de boia de ½" (6,6 a 19 L/min)', w: 0.44, d: 0.13, h: 0.09, info: 'Dentro da caixa: abre quando o nível baixa e fecha quando chega no lugar', build: boiaMec(0.0105) },
    mecanica_34: { rotulo: 'Torneira de boia de ¾" (6,6 a 21,6 L/min)', w: 0.44, d: 0.13, h: 0.09, info: 'Dentro da caixa: abre quando o nível baixa e fecha quando chega no lugar', build: boiaMec(0.0132) },
    eletrica: { rotulo: 'Boia elétrica (chave de nível da bomba)', w: 0.1, d: 0.1, h: 0.42, info: 'Pendurada na caixa: vira com o nível e manda a bomba ligar ou desligar', build(P, c) { const K = c.K; P.caixa(0.05, 0.04, 0.04, 0, 0.4, 0, K.plastico(0x111827, 0.5), { r: 0.005 }); P.cil(0.0045, 0.0045, 0.2, 0, 0.28, 0, K.borracha(0x1c1d1f), { seg: 8 }); P.cil(0.014, 0.014, 0.03, 0, 0.24, 0, K.pintado(0x7c8590), { seg: 12 }); P.sub(0, 0.18, 0, { parte: 'pera378' }, (Q) => { Q.cil(0.0045, 0.0045, 0.06, 0, -0.03, 0, K.borracha(0x1c1d1f), { seg: 8 }); Q.torno([[0, -0.17], [0.028, -0.155], [0.042, -0.115], [0.03, -0.07], [0.008, -0.055], [0, -0.055]], 0, 0, 0, K.plastico(0xf97316, 0.5), { seg: 16 }); }); } },
  };
  /* ═════════════ cisternas ═════════════ */
  /* perfil da cisterna redonda (raio, altura a partir do fundo) */
  const PERF = [[0.98, 0], [1.1, 0.1], [1.12, 0.3], [1.09, 0.42], [1.12, 0.54], [1.12, 0.72], [1.09, 0.84], [1.12, 0.96], [1.1, 1.2], [0.98, 1.42], [0.62, 1.6], [0.34, 1.66], [0.34, 1.8]];
  const CIS = { superficie_5000: { L: 5000, r: 1.12, H: 1.84, dy: 0 }, enterrada_5000: { L: 5000, r: 1.12, H: 1.84, dy: -1.8 }, concreto_12000: { L: 12000, W: 3.4, D: 2.4, H: 1.9, dy: 0 }, chuva_1000: { L: 1000, W: 1.24, D: 0.52, H: 1.95, dy: 0 } };
  function bocasCis(k) {
    const g = CIS[k], y = g.dy; if (g.r) return [['entrada', [-1.17, y + 1.12, 0], [-1, 0, 0], '50', 'entra'], ['saida', [1.17, y + 0.12, 0], [1, 0, 0], '60', 'sai'], ['limpeza', [0, y + 0.08, 1.15], [0, 0, 1], '50', 'limpeza'], ['ladrao', [0, y + 1.16, -1.17], [0, 0, -1], '75', 'dreno']];
    const X = g.W / 2, Z = g.D / 2; if (k === 'chuva_1000') return [['entrada', [-X + 0.16, g.H + 0.03, 0], [0, 1, 0], '100', 'recebe'], ['saida', [X + 0.05, 0.12, 0], [1, 0, 0], '32', 'sai'], ['limpeza', [X - 0.2, 0.06, Z + 0.05], [0, 0, 1], '32', 'limpeza'], ['ladrao', [-X - 0.05, g.H - 0.16, 0], [-1, 0, 0], '75', 'dreno']];
    /* as duas saídas ficam na altura da sucção do conjunto de recalque e da bomba de incêndio: o cano vai reto, sem desnível */
    return [['entrada', [-X - 0.05, g.H - 0.28, 0], [-1, 0, 0], '50', 'entra'], ['saida', [X + 0.05, 0.155, 0.4], [1, 0, 0], '60', 'sai'], ['saidaB', [X + 0.05, 0.228, -0.4], [1, 0, 0], '75', 'sai'], ['limpeza', [X - 0.5, 0.2, Z + 0.05], [0, 0, 1], '50', 'limpeza'], ['ladrao', [-X + 0.5, g.H - 0.24, -Z - 0.05], [0, 0, -1], '75', 'dreno']];
  }
  /** flange e bocal em cada furo */
  function flange(P, K, p, n, dn, cor) { const de = DE[dn], r = Math.abs(n[1]) > 0.5 ? {} : Math.abs(n[0]) > 0.5 ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 }; P.cil(de / 2 + 0.018, de / 2 + 0.018, 0.012, p[0] - n[0] * 0.034, p[1] - n[1] * 0.034, p[2] - n[2] * 0.034, K.plastico(0x1f2937, 0.6), Object.assign({ seg: 18 }, r)); P.cil(de / 2 + 0.002, de / 2 + 0.002, 0.06, p[0] - n[0] * 0.055, p[1] - n[1] * 0.055, p[2] - n[2] * 0.055, K.plastico(cor || MARROM, 0.5), Object.assign({ seg: 16 }, r)); bocal(P, K, p, n, de, dn === '75' || dn === '100' ? 0xeeede6 : cor); }
  const flanges = (P, K, k, cor) => bocasCis(k).forEach(([, p, n, dn]) => flange(P, K, p, n, dn, cor));
  /** bocas do 'reservatorio-agua' (desenho em js/objetos/od-instalacoes.js, água em js/agua-378-tipos.js): encostadas na parede de fora */
  function bocasReserva(k, W, H, D) {
    if (k === 'concreto_superior') return [['saida', [-W / 4, -0.02, 0], [0, -1, 0], '50', 'sai'], ['saidaB', [W / 4, -0.02, 0], [0, -1, 0], '50', 'sai'], ['entrada', [-W / 2 - 0.04, H - 0.3, 0], [-1, 0, 0], '50', 'entra'], ['ladrao', [W / 2 + 0.04, H - 0.25, 0], [1, 0, 0], '50', 'dreno']];
    const r = Math.min(W, D) / 2, f = (y) => r * (0.9 + 0.1 * (y - 0.04) / (0.82 * H - 0.04)) + 0.04;
    return [['saida', [f(0.12), 0.12, 0], [1, 0, 0], '50', 'sai'], ['entrada', [-f(H * 0.72), H * 0.72, 0], [-1, 0, 0], '25', 'entra'], ['limpeza', [0, 0.08, f(0.08)], [0, 0, 1], '32', 'limpeza'], ['ladrao', [0, H * 0.76, -f(H * 0.76)], [0, 0, -1], '32', 'dreno']];
  }
  const tampaMovel = (P, x, y, z, fn) => P.sub(x, y, z, { movel: { chave: 'tampa378', tipo: 'porta', eixo: 'z', angulo: 1.75, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, fn);
  const redonda = (k) => (P, c) => {
    const K = c.K, dy = CIS[k].dy, m = K.plastico(k === 'enterrada_5000' ? 0x1f5fa8 : 0x2563a8, 0.5), e = 0.012, ext = PERF.map(([r, y]) => [r, y + dy]), inn = PERF.slice().reverse().map(([r, y]) => [r - e, Math.max(e, y) + dy]);
    P.torno([[0, dy]].concat(ext, inn, [[0, e + dy]]), 0, 0, 0, m, { seg: 40, tinta: true });
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; P.caixa(0.05, 0.36, 0.05, Math.cos(a) * 0.9, 1.4 + dy, Math.sin(a) * 0.9, m, { ry: -a, rz: 0.75, r: 0.01, tinta: true }); }
    tampaMovel(P, -0.36, 1.805 + dy, 0, (Q) => { Q.torno([[0, 0.034], [0.3, 0.03], [0.375, 0.012], [0.375, -0.04], [0.362, -0.04], [0.362, 0], [0, 0.012], [0, 0.034]], 0.36, 0, 0, K.plastico(0x1b4f8d, 0.5), { seg: 30 }); Q.caixa(0.2, 0.02, 0.03, 0.36, 0.044, 0, K.plastico(0x163f70, 0.5), { r: 0.006 }); });
    flanges(P, K, k);
    if (!dy) { P.cilDeitado(0.012, 0.05, 'z', 0.42, 0.14, 1.09, K.plastico(0xeeede6, 0.5), { seg: 10 }); P.cil(0.011, 0.011, 1.1, 0.42, 0.68, 1.115, K.vidro(0xdfeef5, 0.25), { seg: 12, aberto: true }); [0.14, 1.23].forEach((y) => P.cil(0.014, 0.014, 0.03, 0.42, y, 1.115, K.metal(0xd6b25a, 0.35), { seg: 12 })); [0.25, 0.5, 0.75, 1].forEach((f) => P.caixa(0.03, 0.004, 0.002, 0.455, 0.14 + f * 1.06, 1.12, K.plastico(0xf8fafc, 0.5), { semArred: true })); }
  };
  const CMOD = {
    superficie_5000: { rotulo: 'Cisterna de polietileno 5.000 L (Ø 2,24 × 1,84 m), sobre o piso', w: 2.36, d: 2.36, h: 1.84, info: 'Reservatório de baixo do prédio: enche da rua, a bomba leva para cima; visor de nível na frente', build: redonda('superficie_5000') },
    enterrada_5000: { rotulo: 'Cisterna de polietileno 5.000 L enterrada (só a tampa aparece)', w: 2.36, d: 2.36, h: 0.06, info: 'Fica debaixo do chão; abra a tampa para ver a água', build: redonda('enterrada_5000') },
    concreto_12000: { rotulo: 'Cisterna de concreto 12.000 L com visor de nível e escada', w: 3.6, d: 2.6, h: 1.95, info: '60 % da reserva do prédio fica embaixo (NBR 5626); duas saídas: consumo e incêndio', build(P, c) {
      const K = c.K, g = CIS.concreto_12000, W = g.W, D = g.D, H = g.H, e = 0.12, m = K.pintado(0xa9acab), az = K.pintado(0x3d7fae), X = -W / 2 + 0.6, v = 0.6; P.caixa(W, e, D, 0, e / 2, 0, m, { tinta: true, semArred: true }); [-1, 1].forEach((s) => { P.caixa(W, H - 2 * e, e, 0, H / 2, s * (D / 2 - e / 2), m, { tinta: true, semArred: true }); P.caixa(e, H - 2 * e, D - 2 * e, s * (W / 2 - e / 2), H / 2, 0, m, { tinta: true, semArred: true }); });
      /* tampo com o vão da visita */
      const xa = X - v / 2, xb = X + v / 2; P.caixa(xa + W / 2, e, D, (xa - W / 2) / 2, H - e / 2, 0, m, { tinta: true, semArred: true }); P.caixa(W / 2 - xb, e, D, (xb + W / 2) / 2, H - e / 2, 0, m, { tinta: true, semArred: true }); [-1, 1].forEach((s) => P.caixa(v, e, (D - v) / 2, X, H - e / 2, s * (v / 2 + (D - v) / 4), m, { tinta: true, semArred: true }));
      [-1, 1].forEach((s) => { P.caixa(W - 2 * e, 0.9, 0.004, 0, 0.12 + 0.45, s * (D / 2 - e - 0.002), az, { semArred: true }); }); P.caixa(W - 2 * e, 0.004, D - 2 * e - 0.01, 0, e + 0.002, 0, az, { semArred: true });
      tampaMovel(P, X - v / 2 - 0.02, H + 0.012, 0, (Q) => { Q.caixa(v + 0.04, 0.02, v + 0.04, v / 2 + 0.02, 0.01, 0, K.pintado(0x59636f), { r: 0.003 }); Q.caixa(0.03, 0.03, 0.14, v - 0.03, 0.035, 0, K.metal(0x9ca3af), { r: 0.004 }); });
      for (let y = 0.3; y < H; y += 0.3) P.caixa(0.4, 0.02, 0.02, X, y, D / 2 + 0.12, K.metal(0x9ca3af)); [-1, 1].forEach((s) => { P.caixa(0.03, H + 0.7, 0.03, X + s * 0.2, (H + 0.7) / 2, D / 2 + 0.12, K.metal(0x9ca3af)); P.caixa(0.03, 0.03, 0.12, X + s * 0.2, H - 0.2, D / 2 + 0.06, K.metal(0x9ca3af)); });
      P.cil(0.012, 0.012, H - 0.5, 0.5, H / 2 + 0.03, D / 2 + 0.035, K.vidro(0xdfeef5, 0.25), { seg: 12, aberto: true }); [0.27, H - 0.21].forEach((y) => { P.cil(0.016, 0.016, 0.03, 0.5, y, D / 2 + 0.035, K.metal(0xd6b25a, 0.35), { seg: 12 }); P.cilDeitado(0.008, 0.04, 'z', 0.5, y, D / 2 + 0.018, K.metal(0xd6b25a, 0.35), { seg: 10 }); }); [0.25, 0.5, 0.75, 1].forEach((f) => P.caixa(0.05, 0.005, 0.002, 0.56, 0.14 + f * (H - 0.45), D / 2 + 0.002, K.plastico(0xf8fafc, 0.5), { semArred: true })); flanges(P, K, 'concreto_12000'); } },
    chuva_1000: { rotulo: 'Cisterna vertical de 1.000 L para água de chuva (encosta na parede, embaixo da calha)', w: 1.3, d: 0.58, h: 1.98, info: 'Recebe a calha; a água serve para jardim e lavagem', build(P, c) {
      const K = c.K, g = CIS.chuva_1000, m = K.plastico(0x3b7a57, 0.55), W = g.W, D = g.D, H = g.H, e = 0.014; [-1, 1].forEach((s) => { P.caixa(W, H, e, 0, H / 2, s * (D / 2 - e / 2), m, { tinta: true, semArred: true }); P.caixa(e, H, D - 2 * e, s * (W / 2 - e / 2), H / 2, 0, m, { tinta: true, semArred: true }); }); P.caixa(W - 2 * e, e, D - 2 * e, 0, e / 2, 0, m, { tinta: true, semArred: true });
      const X = 0.25, v = 0.36, xa = X - v / 2, xb = X + v / 2; P.caixa(xa + W / 2 - e, e, D - 2 * e, (xa - W / 2 + e) / 2, H - e / 2, 0, m, { tinta: true, semArred: true }); P.caixa(W / 2 - xb - e, e, D - 2 * e, (xb + W / 2 - e) / 2, H - e / 2, 0, m, { tinta: true, semArred: true }); [-1, 1].forEach((s) => P.caixa(v, e, (D - 2 * e - v) / 2, X, H - e / 2, s * (v / 2 + (D - 2 * e - v) / 4), m, { tinta: true, semArred: true }));
      for (let i = 0; i < 5; i++) P.caixa(0.035, H - 0.2, 0.012, -W / 2 + 0.15 + i * 0.235, H / 2, D / 2 + 0.006, m, { r: 0.004, tinta: true }); tampaMovel(P, X - v / 2 - 0.02, H + 0.004, 0, (Q) => { Q.cil(v / 2 + 0.03, v / 2 + 0.03, 0.025, v / 2 + 0.02, 0.0125, 0, K.plastico(0x2c5c41, 0.5), { seg: 24 }); Q.caixa(0.16, 0.014, 0.024, v / 2 + 0.02, 0.031, 0, K.plastico(0x234a34, 0.5), { r: 0.004 }); }); flanges(P, K, 'chuva_1000'); } },
  };
  /* ═════════════ registro no catálogo ═════════════ */
  const ENT = new Map(), modelo = (o) => (OD.modeloDe ? OD.modeloDe(o) : o.modelo);
  const guardaPartes = (g, c) => { if (c.wf || !c.engine || c.engine._estudio3d || !c.obj || !c.obj.id) return; const p = {}; g.traverse((x) => { const n = x.userData && x.userData.parte; if (n && /378/.test(n)) p[n] = x; }); ENT.set(c.obj.id, { g, eng: c.engine, p, a: null }); };
  [BMOD, FMOD, CMOD].forEach((M) => Object.keys(M).forEach((k) => { M[k].depois = guardaPartes; }));
  const IC = (s) => '<path d="' + s + '"/>';
  function reg(tipo, rotulo, cor, icone, emoji, modelos, painelExtra, wireExtra, mais) {
    const m0 = modelos[Object.keys(modelos)[0]]; try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'copa', especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: cor }, icone, build: () => true }); } catch (e) { /* ignora */ }
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'copa'); OD.registrar(tipo, Object.assign({ rotulo, padrao: Object.keys(modelos)[0], icone: emoji, modelos, painelExtra, wireExtra }, mais || {}));
  }
  const MODOS = { auto: 'Automático (pelo nível da caixa)', ligada: 'Sempre ligada', desligada: 'Desligada' };
  const nivelTxt = (o, c) => { const v = window.Agua378 && Agua378.nivel(o, c); return v == null ? '' : Math.round(v * 100) + ' %'; };
  const painelBomba = (o) => { const ap = window.Agua378 && Agua378.ap(o), m = o.bomba378 || 'auto', e = ap && ap.est, v = e && e.vazao || 0; return '<div class="map-panel-section bb378"><div class="map-panel-section-title">💧 Bomba</div><label class="map-panel-field"><span>Funcionamento</span><select data-b>' + Object.keys(MODOS).map((k) => '<option value="' + k + '"' + (k === m ? ' selected' : '') + '>' + MODOS[k] + '</option>').join('') + '</select></label><div style="font-size:12px;line-height:1.5">' + (ap ? (e.ligada ? '🟢 Ligada, ' + (v > 0.001 ? v.toFixed(1).replace('.', ',') + ' L/s' : 'sem água passando agora') : '⚪ Parada') + (e.dest ? '<br>Abastece: ' + (e.dest.o.nome || 'caixa d\'água de cima') + ' (' + Math.round(100 * e.dest.lista[0].q / e.dest.lista[0].V) + ' %)' : '') : 'Abra o mapa ou o 3D para ver a água.') + '</div></div>'; };
  const wireBomba = (pn, o, ctx, salvar) => { const s = pn.querySelector('.bb378 [data-b]'); if (s) s.addEventListener('change', () => { o.bomba378 = s.value; try { if (typeof salvar === 'function') salvar(); } catch (e) { /* ignora */ } if (window.Agua378) Agua378.acordar(); }); };
  reg('bomba-agua378', "Bomba d'água (recalque, pressurizador, submersa, incêndio)", 0x3a7d5a, IC('M4 15a5 5 0 0 1 10 0v2H4z M14 12h6v5h-6 M9 10V5h4'), '💧', BMOD, painelBomba, wireBomba);
  reg('boia-caixa378', "Boia da caixa d'água (torneira de boia e boia elétrica)", 0xf3f4f1, IC('M3 9h4v4H3z M7 11h9 M20 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'), '🎈', FMOD, null, null, { semEmpilhar: true });
  reg('cisterna378', 'Cisterna (de polietileno, enterrada, de concreto e de água de chuva)', 0x2563a8, IC('M5 7h14v13H5z M9 4h6v3H9z M5 13c2-2 4 2 7 0s5 2 7 0'), '🛢️', CMOD, (o) => { const t = nivelTxt(o, 'agua'); return t ? '<div class="map-panel-section"><div class="map-panel-section-title">💧 Nível</div><div style="font-size:12.5px">' + t + ' de ' + CIS[modelo(o)].L.toLocaleString('pt-BR') + ' L</div></div>' : ''; }, null);
  /* planta 2D: símbolo de bomba (círculo com o triângulo do sentido), cisterna com a lâmina de água e boia com a haste */
  function planta(R, ctx, o, box, cor, gr) {
    const z = (R && R.view && R.view.zoom) || 1, W = (o.largura || 0.4) * z, D = (o.profundidade || 0.3) * z, k = modelo(o); ctx.save(); ctx.lineWidth = gr || 1.3; ctx.strokeStyle = cor || '#dbeafe';
    if (o.tipo === 'cisterna378') { const c = CIS[k], nv = window.Agua378 ? Agua378.nivel(o, 'agua') : null; ctx.beginPath(); if (c && c.r) ctx.ellipse(0, 0, W / 2, D / 2, 0, 0, TAU); else ctx.rect(-W / 2, -D / 2, W, D); ctx.fillStyle = '#12263d'; ctx.fill(); if (k === 'enterrada_5000') ctx.setLineDash([Math.max(3, 0.1 * z), Math.max(2, 0.07 * z)]); ctx.save(); ctx.clip(); const f = nv == null ? 0.8 : nv; ctx.fillStyle = 'rgba(56,150,230,.55)'; ctx.fillRect(-W / 2, D / 2 - D * f, W, D * f); ctx.restore(); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); const rT = Math.min(W, D) * 0.16; ctx.arc(c && !c.r ? W * -0.3 : 0, 0, rT, 0, TAU); ctx.stroke(); }
    else if (o.tipo === 'boia-caixa378') { ctx.fillStyle = '#f3f4f1'; ctx.beginPath(); ctx.arc(k === 'eletrica' ? 0 : W * 0.33, 0, Math.max(2, D * 0.42), 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-W / 2, 0); ctx.lineTo(W * 0.2, 0); ctx.stroke(); }
    else { ctx.beginPath(); ctx.rect(-W / 2, -D / 2, W, D); ctx.fillStyle = '#16241d'; ctx.fill(); ctx.stroke(); const n = k === 'conjunto_duplo' ? 2 : 1, r = Math.min(W * 0.36, D * (n > 1 ? 0.2 : 0.4)); for (let i = 0; i < n; i++) { const y = n > 1 ? (i ? 1 : -1) * D * 0.22 : 0, ap = window.Agua378 && Agua378.ap(o), on = ap && ap.est.ligada && ap.est.vazao > 0.001; ctx.beginPath(); ctx.arc(0, y, r, 0, TAU); ctx.fillStyle = on ? '#2f9e6b' : '#2b3b52'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-r * 0.5, y - r * 0.72); ctx.lineTo(r * 0.86, y); ctx.lineTo(-r * 0.5, y + r * 0.72); ctx.closePath(); ctx.stroke(); } }
    ctx.restore();
  }
  (function no2D(n) { const OT = window.ObjectTypes; if (!OT || !OT.get) { if (n < 60) setTimeout(() => no2D(n + 1), 500); return; } ['bomba-agua378', 'boia-caixa378', 'cisterna378'].forEach((t) => { const d = OT.get(t); if (d) { d.matchesDraw2D = (o) => !!o && o.tipo === t && o.forma !== 'imagem'; d.draw2D = planta; } }); try { if (OT._neg2D) OT._neg2D.clear(); } catch (e) { /* ignora */ } })(0);

  /* ═════════════ como cada uma mexe na água ═════════════ */
  if (A && A.formas) {
    const { cil, cx, dei } = A.formas, num = A.API.num, pt = (id, p, n, dn, u) => ({ id, p, n, dn, ponta: 'sold', u });
    const tanqueTopo = (ap, dist) => { const R = A.rede(), pr = ap.o.edificioId; return R.aps.filter((t) => t !== ap && t.def.tanque && t.def.serve !== false && t.y > ap.y + 0.8 && (pr && t.o.edificioId === pr || Math.hypot(t.x - ap.x, t.z - ap.z) < dist)).sort((a, b) => b.y - a.y)[0] || null; };
    const comp = (t) => t.comps[t.def.tanque] || t.lista[0];
    /** caixa ou cisterna em volta deste ponto */
    const emVolta = (ap) => A.rede().aps.filter((t) => t !== ap && t.def.tanque && t.lista[0].s.formas && Math.hypot(t.x - ap.x, t.z - ap.z) < Math.max(t.d.W, t.d.D) / 2 * 1.05 && ap.y > t.y + (t.lista[0].s.y0 || 0) - 0.3 && ap.y < t.y + (t.lista[0].s.y1 || t.d.H) + 0.6).sort((a, b) => Math.hypot(a.x - ap.x, a.z - ap.z) - Math.hypot(b.x - ap.x, b.z - ap.z))[0] || null;
    const cisPerto = (ap) => A.rede().aps.filter((t) => t.o.tipo === 'cisterna378' && Math.hypot(t.x - ap.x, t.z - ap.z) < 15 && Math.abs(t.y - ap.y) < 3.5).sort((a, b) => Math.hypot(a.x - ap.x, a.z - ap.z) - Math.hypot(b.x - ap.x, b.z - ap.z))[0] || null;
    /** caixas que esta bomba abastece pelos canos: todas as que a descarga alcança (pela entrada ou pela boia pendurada dentro) */
    const pelosCanos = (ap) => {
      const R = A.rede(), d = ap.pc && ap.pc.portas.find((p) => A.uDe(p.pt) === 'descarga' && p.lig), L = new Set(); if (!d) return [];
      const fila = [d.lig], visto = new Set([ap.id]); while (fila.length) { const q = fila.pop(), id = q.peca.id, t = R.ap.get(id); if (t) { const u = A.uDe(q.pt), c = t.o.tipo === 'boia-caixa378' ? emVolta(t) : t.def.tanque && u === 'entra' ? t : null; if (c) L.add(c); continue; } if (visto.has(id) || !R.canos.has(id)) continue; visto.add(id); q.peca.portas.forEach((p) => { if (p !== q && p.lig) fila.push(p.lig); }); }
      return [...L];
    };
    const ligadaEm = (ap, u) => !!(ap.pc && ap.pc.portas.some((p) => A.uDe(p.pt) === u && p.lig));
    A.registrar('bomba-agua378', {
      comps: (o, k) => { const L = [{ id: 'corpo', rot: 'corpo da bomba (escorva)', V: CORPO[k] || 1, ini: 1, linha: k === 'incendio' ? 'incendio' : 'fria', formas: k === 'submersa' ? [cil(0, 0, 0.03, 0.33, 0.066)] : k === 'conjunto_duplo' ? [-0.17, 0.17].map((z) => dei(0.1, 0.155, z, 0.078, 0.05, 'x')) : k === 'incendio' ? [dei(0.17, 0.2285, 0, 0.134, 0.086, 'x')] : [dei(0.1, k === 'pressurizador' ? 0.437 : 0.105, 0, 0.078, 0.05, 'x')] }]; if (k === 'pressurizador') L.push({ id: 'vaso', rot: 'vaso de pressão', V: 24, ini: 0.4, linha: 'fria', formas: [dei(0, 0.185, 0, 0.128, 0.38, 'x')] }); return L; },
      bomba: (ap) => VAZAO[ap.k] || 1,
      /** a submersa não tem cano de sucção: puxa da caixa onde está */
      succaoDe(ap) { if (ap.k !== 'submersa') return null; const t = ap.est.dentro; if (!t) return null; const n = comp(t), y0 = n.s.y0 || 0, y1 = n.s.y1 || 1, morto = cl((ap.y + 0.05 - t.y - y0) / Math.max(0.1, y1 - y0), 0.01, 0.9) * n.V, disp = n.q - morto; return disp > 1e-6 ? { q: disp, y: ap.y, tira: (v) => { n.q -= v; n.vaz -= v; } } : null; },
      passo(ap, dt, api) {
        const e = ap.est, R = A.rede(), m = ap.o.bomba378 || 'auto', pres = ap.k === 'pressurizador' || ap.k === 'incendio'; if (e.rv !== R || e.rh !== R.verH) { e.rv = R; e.rh = R.verH; e.caixas = pres ? [] : pelosCanos(ap); e.dest = pres ? null : e.caixas[0] || tanqueTopo(ap, 45); if (!e.caixas.length && e.dest) e.caixas = [e.dest]; e.dentro = ap.k === 'submersa' ? emVolta(ap) : null; e.cis = cisPerto(ap); }
        const antes = !!e.ligada; if (m === 'ligada' || (m === 'auto' && pres)) e.ligada = true; else if (m === 'desligada') e.ligada = false; else if (e.caixas.length) { /* liga quando qualquer caixa que ela abastece baixa de 70 %; para quando todas estão cheias */ const F = e.caixas.map((t) => { const n = comp(t); return [n.q / n.V, (n.s.nivel || 0.95) - 0.012]; }); if (F.some((f) => f[0] < 0.7)) e.ligada = true; else if (F.every((f) => f[0] >= f[1])) e.ligada = false; } else e.ligada = false;
        if (ap.o.semEnergia) e.ligada = false; if (e.ligada && !antes && ap.k === 'conjunto_duplo') e.qual = e.qual === 'A' ? 'B' : 'A';
        let mv = 0; if (ap.comps.vaso) { const v = ap.comps.vaso, c = ap.comps.corpo; if (e.ligada && v.q < v.V * 0.6) mv += api.move(c, v, Math.min(0.12 * dt, c.q * 0.5)); }
        /* sem canos: puxa da cisterna perto e entrega na caixa de cima (ligação embutida) */
        if (!pres && !ligadaEm(ap, 'descarga') && e.dest) { const o = ap.k === 'submersa' ? e.dentro : e.cis; if (e.ligada && o && o !== e.dest) { const a = comp(o), b = comp(e.dest), v = api.move(a, b, Math.min(VAZAO[ap.k] * dt, Math.max(0, a.q - a.V * 0.03), Math.max(0, b.V * (b.s.nivel || 0.95) - b.q))); a.vaz -= v; b.vaz += v; e.vazaoE = v / dt; mv += v; } else e.vazaoE = 0; } else e.vazaoE = 0;
        return mv;
      },
      sinal: (ap) => ({ auto: 1, ligada: 2, desligada: 3 }[ap.o.bomba378 || 'auto'] + (ap.o.semEnergia ? 7 : 0)),
      acoes: (ap) => { const m = ap.o.bomba378 || 'auto', on = ap.est.ligada; return [{ rot: on ? 'desligar a bomba' : 'ligar a bomba', ex: () => A.gravarObj(ap.o, { bomba378: on ? 'desligada' : 'ligada' }) }].concat(m === 'auto' ? [] : [{ rot: 'deixar a bomba no automático', ex: () => A.gravarObj(ap.o, { bomba378: 'auto' }) }]); },
    });
    A.portas('bomba-agua378', (o, k) => { const b = BOCAS[k]; if (!b) return null; const L = []; if (b.s) L.push(pt('succao', b.s[0], b.s[1], b.s[2], 'succao')); L.push(pt('descarga', b.d[0], b.d[1], b.d[2], 'descarga')); return L; });
    A.registrar('boia-caixa378', {
      vale: () => true, comps: (o, k) => (k === 'eletrica' ? [] : [{ id: 'corpo', rot: 'corpo da torneira de boia', V: 0.04, ini: 1, nivel: 1, linha: 'fria' }]),
      passo(ap, dt, api) { const e = ap.est, R = A.rede(); if (e.rv !== R) { e.rv = R; e.dentro = emVolta(ap); } const t = e.dentro, n = t && comp(t); e.f = n ? n.q / n.V : 0; if (ap.k === 'eletrica' || !n) return 0; const nm = n.s.nivel || 0.95, y0 = t.y + (n.s.y0 || 0), y1 = t.y + (n.s.y1 || t.d.H), alvo = y1 > y0 ? Math.min(nm, Math.max(0.08, (ap.y - 0.02 - y0) / (y1 - y0))) : nm; /* a torneira de boia fecha quando a água chega na altura em que ela foi montada: mais baixa na caixa, a caixa para mais baixa */ e.alvo = alvo; const falta = n.V * alvo - n.q, Q = ap.k === 'mecanica_34' ? 0.21 : 0.18; if (falta > n.V * 1e-5) api.pede(ap, 'fria', Math.min(falta / dt, Q * cl(falta / (n.V * 0.06), 0.08, 1)), (L) => { n.q += L; n.vaz += L; e.jato = L / dt; }, dt); else e.jato = 0; return 0; },
      acoes: (ap) => (ap.k === 'eletrica' ? [{ rot: 'conferir a boia elétrica', ex: () => { try { Utils.toast(ap.est.dentro ? (ap.est.f < 0.7 ? '🎈 Nível baixo (' : '🎈 Nível bom (') + Math.round(ap.est.f * 100) + ' %): a bomba ' + (ap.est.f < 0.7 ? 'liga' : 'fica parada') : '🎈 Pendure a boia dentro de uma caixa'); } catch (e) { /* ignora */ } } }] : []),
    });
    A.portas('boia-caixa378', (o, k) => (k === 'eletrica' ? null : [{ id: 'agua', p: [-0.22, 0, 0], n: [-1, 0, 0], dn: k === 'mecanica_34' ? 'r34' : 'r12', ponta: 'rosca', u: 'fria' }]));
    A.registrar('cisterna378', {
      tanque: 'agua', serve: false, recebe(ap, L) { ap.ent = (ap.ent || 0) + L; return true; },
      comps(o, k) {
        const g = CIS[k] || CIS.superficie_5000, dy = g.dy; if (g.r) { const y0 = dy + 0.012, y1 = dy + 1.2, ps = PERF.filter((p) => p[1] <= 1.2).map(([r, y]) => [r - 0.014, y + dy]); ps[0][1] = y0; return [{ id: 'agua', rot: 'cisterna', V: g.L, ini: 0.9, nivel: 0.95, saida: 0.06, y0, y1, linha: 'fria', formas: [A.formas.tor(0, 0, ps)].concat(dy ? [] : [Object.assign(cil(0.42, 1.115, 0.15, 1.21, 0.0095), { visor: true })]) }]; }
        const e = k === 'chuva_1000' ? 0.014 : 0.126, y0 = e, y1 = g.H - (k === 'chuva_1000' ? 0.14 : 0.24); return [{ id: 'agua', rot: k === 'chuva_1000' ? 'água de chuva' : 'cisterna', V: g.L, ini: k === 'chuva_1000' ? 0.45 : 0.9, nivel: 0.95, saida: 0.05, y0, y1, linha: k === 'chuva_1000' ? 'pluvial' : 'fria', formas: [cx(0, 0, y0, y1, g.W - 2 * e, g.D - 2 * e)].concat(k === 'chuva_1000' ? [] : [Object.assign(cil(0.5, g.D / 2 + 0.035, 0.15, y1, 0.0105), { visor: true })]) }];
      },
      passo(ap, dt, api) { const n = ap.comps.agua, e = ap.ent || 0; ap.ent = 0; let m = 0; if (e) { n.q += e; n.vaz += e; m = e; } if (ap.k !== 'chuva_1000' && api.aberto(ap.o, 'boia378', true)) { const falta = n.V * 0.95 - n.q; if (falta > n.V * 1e-5) api.pede(ap, 'entra', Math.min(falta / dt, 1.6 * cl(falta / (n.V * 0.05), 0.08, 1)), (L) => { n.q += L; n.vaz += L; }, dt); } if (n.q > n.V) { const s = n.q - n.V; n.q = n.V; api.drena(ap, s, 'pluvial'); m += s; } return m + A.limpeza(ap, 'agua', dt); },
      acoes: (ap) => { const k = ap.k, L = []; if (k !== 'chuva_1000') { const ab = A.API.aberto(ap.o, 'boia378', true); L.push({ rot: ab ? 'fechar a entrada da rua' : 'abrir a entrada da rua', ex: () => A.alterna(ap.o, 'boia378', true) }); } const li = A.API.aberto(ap.o, 'limpeza378'); L.push({ rot: li ? 'fechar o registro de limpeza' : 'abrir o registro de limpeza (esvazia)', ex: () => A.alterna(ap.o, 'limpeza378') }); return L; },
    });
    A.portas('cisterna378', (o, k) => (CIS[k] ? bocasCis(k).map(([id, p, n, dn, u]) => pt(id, p, n, dn, u)) : null));
    void num;
  }
  /** partes que se mexem: ventoinha, ponteiro da pressão, luzes, boias (chamado por js/agua-378-cena.js, só com o objeto perto) */
  function animar(ap, dt) {
    const E = ENT.get(ap.id); if (!E || !E.g.parent) return; const e = ap.est, p = E.p, girar = (n, v) => { const m = p['ventoinha378' + n]; if (m && v) m.rotation.x += v * dt; }, q = (e.vazao || 0) + (e.vazaoE || 0), on = e.ligada && (q > 0.001 || !/pressurizador|incendio/.test(ap.k));
    if (ap.o.tipo === 'bomba-agua378') {
      if (ap.k === 'conjunto_duplo') { girar('A', on && e.qual !== 'B' ? 26 : 0); girar('B', on && e.qual === 'B' ? 26 : 0); [['A', on && e.qual !== 'B'], ['B', on && e.qual === 'B'], ['S', !!(e.ligada && q < 0.001)]].forEach(([k, v]) => { const m = p['led378' + k]; if (m && m.material) m.material.emissiveIntensity = v ? 1.6 : 0.05; }); } else girar('', on ? 26 : 0);
      const po = p.ponteiro378; if (po) { const alvo = 2.2 - (e.ligada ? (q > 0.001 ? 1.7 : 2.6) : 0.4); po.rotation.z += (alvo - po.rotation.z) * Math.min(1, dt * 3); }
      if (p.pera378 && e.dentro) p.pera378.rotation.x = cl((e.dentro.lista[0].q / e.dentro.lista[0].V - 0.3) * 4, -0.2, 2.2);
    } else if (ap.o.tipo === 'boia-caixa378') {
      const t = e.dentro, n = t && comp2(t); if (p.haste378) { let a = -0.9; if (n) { const y = t.y + (n.s.y0 || 0) + ((n.s.y1 || 1) - (n.s.y0 || 0)) * (n.q / n.V); a = Math.asin(cl((y - ap.y) / 0.2865, -0.95, 0.35)); } E.a = E.a == null ? a : E.a + (a - E.a) * Math.min(1, dt * 4); p.haste378.rotation.z = E.a; }
      if (p.pera378) { const a = n ? cl((n.q / n.V - 0.6) * 9, 0, 2.3) : 0; E.a = E.a == null ? a : E.a + (a - E.a) * Math.min(1, dt * 3); p.pera378.rotation.x = E.a; }
    }
  }
  const comp2 = (t) => t.comps[t.def.tanque] || t.lista[0];
  window.Bombas378 = { BMOD, FMOD, CMOD, BOCAS, CIS, VAZAO, bocasCis, bocasReserva, flange, animar, ENT };
})();
