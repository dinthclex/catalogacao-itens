/* js/objetos/compressor-ar-377.js — [377ª, lote 3] COMPRESSOR DE AR A PISTÃO refeito (window.CompressorAr377; usado por objetos-362h.js).
 *
 * Pedido (verbatim): "Sobre o objeto 'Compressor a pistão com reservatório horizontal — volante Ø 32 × 3,9 cm com sulco, base de 56,1 cm', está com
 *   z-fighting. Ajuste a posição da roda para que possa girar livremente. Ajuste a posição do cano de metal para que não fique com as extremidades
 *   voando ou mal encaixadas, além do trajeto que o tubo faz. Não deixe peças voando."
 *
 * Causas: o centro do volante ficava 14 cm à frente do bloco, na altura em que ele atravessava a chapa da base e o tanque; os discos do volante e
 *   os raios tinham faces no mesmo plano (z-fighting); o cano saía de dentro do cabeçote, fazia duas quinas no ar e acabava na chapa, sem entrar no
 *   tanque; o dreno e o manômetro não encostavam em nada.
 *
 * Agora: a altura do eixo é calculada para o volante passar livre (folga ≥ 15 mm do tanque e fora da chapa); o cano sai da flange do cabeçote, faz
 *   duas curvas de raio constante e entra na válvula de retenção rosqueada no tanque; pressostato, manômetro, válvula de segurança e saída ficam num
 *   coletor ligado ao tanque; o dreno sai do fundo. Os 4 modelos do tipo usam as mesmas contas.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  /** correia em volta de duas polias (centros no plano x–y, raios R e r), com seção de w × e, em z = 0 */
  function correia(T, x1, y1, R, x2, y2, r, w, e) {
    const d = Math.hypot(x2 - x1, y2 - y1), f = Math.atan2(y2 - y1, x2 - x1), b = Math.acos((R - r) / d), C = [], N1 = 40, N2 = 16;
    for (let i = 0; i <= N1; i++) { const a = f + b + (TAU - 2 * b) * i / N1; C.push([x1, y1, R, a]); } for (let i = 0; i <= N2; i++) { const a = f - b + 2 * b * i / N2; C.push([x2, y2, r, a]); }
    const S = [[0, -w * 0.38], [e, -w / 2], [e, w / 2], [0, w * 0.38]], pos = [], n = C.length, pt = (i, k) => { const [cx, cy, ra, a] = C[i % n], q = S[k % 4]; return [cx + Math.cos(a) * (ra + q[0]), cy + Math.sin(a) * (ra + q[0]), q[1]]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = pt(i, k), b1 = pt(i, k + 1), c = pt(i + 1, k + 1), d1 = pt(i + 1, k); pos.push(...a, ...c, ...b1, ...a, ...d1, ...c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
  }
  /** volante de ferro: aro com o sulco em V da correia, 5 raios e cubo com parafuso (centro na origem, eixo z) */
  function volante(Q, K, T, rV, ev, mat, metal) {
    const h = ev / 2, a = rV - 0.024;
    Q.torno([[a, -h], [rV, -h], [rV, -h * 0.55], [rV - 0.012, -h * 0.16], [rV - 0.012, h * 0.16], [rV, h * 0.55], [rV, h], [a, h], [a, -h]], 0, 0, 0, mat, { rx: Math.PI / 2, seg: 44 });
    Q.torno([[0, -h * 1.15], [0.026, -h * 1.15], [0.028, -h * 0.9], [0.028, h * 0.9], [0.026, h * 1.15], [0, h * 1.15]], 0, 0, 0, mat, { rx: Math.PI / 2, seg: 22 });
    for (let k = 0; k < 5; k++) { const an = k / 5 * TAU, s = new T.Shape(), r0 = 0.022, r1 = a + 0.004; s.moveTo(r0, -0.013); s.lineTo(r1, -0.0085); s.lineTo(r1, 0.0085); s.lineTo(r0, 0.013); s.closePath(); Q.extrudar(s, ev * 0.42, 0, 0, 0, mat, { rz: an }); }
    Q.cilDeitado(0.012, 0.004, 'z', 0, 0, h * 1.15 + 0.002, metal, { seg: 22 }); Q.cilDeitado(0.0085, 0.008, 'z', 0, 0, h * 1.15 + 0.008, metal, { seg: 6 });
  }
  function mostrador(K, nome) {
    return K.textura('mano377' + nome, (g, w, h) => { g.fillStyle = '#fafafa'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.strokeStyle = '#111'; g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + w * 0.1 + 'px Arial'; for (let i = 0; i <= 24; i++) { const a = Math.PI * 0.75 + i / 24 * Math.PI * 1.5, m = i % 4 === 0; g.lineWidth = m ? w * 0.016 : w * 0.007; g.beginPath(); g.moveTo(Math.cos(a) * w * 0.44, Math.sin(a) * w * 0.44); g.lineTo(Math.cos(a) * w * (m ? 0.36 : 0.4), Math.sin(a) * w * (m ? 0.36 : 0.4)); g.stroke(); if (m) g.fillText(String(i / 2), Math.cos(a) * w * 0.28, Math.sin(a) * w * 0.28); } g.font = w * 0.075 + 'px Arial'; g.fillText('bar', 0, w * 0.3); const p = Math.PI * 0.75 + 7.5 / 12 * Math.PI * 1.5; g.strokeStyle = '#c21d1d'; g.lineWidth = w * 0.02; g.beginPath(); g.moveTo(-Math.cos(p) * w * 0.08, -Math.sin(p) * w * 0.08); g.lineTo(Math.cos(p) * w * 0.33, Math.sin(p) * w * 0.33); g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.arc(0, 0, w * 0.035, 0, TAU); g.fill(); }, 256, 256, { roughness: 0.3 });
  }
  function build(P, c, o) {
    const { K, T, W, D, H } = c, tq = K.pintado(o.cor || 0x5b6b6e), ferro = K.pintado(0x6b4a33), preto = K.pintado(0x232425), bor = K.borracha(0x17181a), metal = K.metal(0xa9adb1, 0.4), lat = K.metal(0xc8a24a, 0.35), cobre = K.metal(0xb87333, 0.38);
    const vert = !!o.vertical, e = Math.min(1.12, H / (vert ? 1.65 : 0.95)), rV = o.volante || 0.16, ev = 0.039, bL = o.base || 0.561, nC = o.cilindros || 1, bz = 0.105 * e + 0.012;
    /* ─── reservatório: um só perfil com as duas calotas ─── */
    const rT = vert ? Math.min(W, D) * 0.37 : Math.min(D * 0.44, (H - 0.51 * e) / 2 * 0.98), pe = 0.1, cal = rT * 0.42, L = vert ? H - 0.47 * e - pe : W * 0.86;
    const perf = [[0, 0]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; perf.push([Math.sin(a) * rT, cal - Math.cos(a) * cal]); } for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI / 2; perf.push([Math.cos(a) * rT, L - cal + Math.sin(a) * cal]); } perf.push([0, L]);
    const solda = (x) => [[rT - 0.002, x - 0.004], [rT + 0.0018, x - 0.002], [rT + 0.0018, x + 0.002], [rT - 0.002, x + 0.004], [rT - 0.002, x - 0.004]];
    let yT, yc;
    if (vert) {
      P.torno(perf, 0, pe, 0, tq, { seg: 36 }); [cal, L - cal].forEach((x) => P.torno(solda(x), 0, pe, 0, tq, { seg: 36 })); yT = pe + L; yc = pe + L / 2;
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 2, x = Math.cos(a) * rT * 0.86, z = Math.sin(a) * rT * 0.86; P.caixa(0.012, pe + cal * 0.75, 0.05, x, (pe + cal * 0.75) / 2 + 0.006, z, preto, { ry: -a, semArred: true }); P.caixa(0.06, 0.006, 0.06, x + Math.cos(a) * 0.012, 0.009, z + Math.sin(a) * 0.012, preto, { ry: -a }); P.cil(0.02, 0.022, 0.006, x + Math.cos(a) * 0.012, 0.003, z + Math.sin(a) * 0.012, bor, { seg: 14 }); }
    } else {
      yc = pe + rT; yT = yc + rT; P.torno(perf, -L / 2, yc, 0, tq, { rz: -Math.PI / 2, seg: 36 }); [cal, L - cal].forEach((x) => P.torno(solda(x), -L / 2, yc, 0, tq, { rz: -Math.PI / 2, seg: 36 }));
      const zp = rT * 0.62, yp = yc - Math.sqrt(rT * rT - zp * zp) + 0.014;
      [-1, 1].forEach((k) => [-1, 1].forEach((q) => { const x = k * L * 0.32; P.caixa(0.05, yp - 0.008, 0.012, x, 0.008 + (yp - 0.008) / 2, q * zp, preto, { semArred: true }); P.caixa(0.05, 0.006, 0.05, x, 0.0085, q * (zp + 0.018), preto, { semArred: true }); P.caixa(0.006, yp * 0.8, 0.036, x, 0.0115 + yp * 0.4, q * (zp + 0.0235), preto, { semArred: true }); P.cil(0.018, 0.02, 0.0055, x, 0.00275, q * (zp + 0.018), bor, { seg: 14 }); }));
    }
    /* ─── dreno no fundo do reservatório ─── */
    { const x = vert ? 0.03 : L * 0.12, yF = pe + (vert ? 0.004 : 0.003), y1 = 0.03; P.cil(0.0075, 0.0075, yF - y1, x, (yF + y1) / 2, 0, lat, { seg: 10 }); P.cil(0.011, 0.011, 0.012, x, yF - 0.012, 0, lat, { seg: 6 }); P.cilDeitado(0.0045, 0.03, 'z', x, y1 + 0.02, 0.015, lat, { seg: 8 }); P.caixa(0.026, 0.009, 0.0035, x, y1 + 0.02, 0.0305, lat, { r: 0.001 }); }
    /* ─── chapa da base sobre dois berços que seguem a curva do tanque ─── */
    const xP = vert ? 0 : Math.max(-L * 0.12, -L / 2 + cal + 0.095 + bL / 2), yB0 = yT + 0.03 * e, yPl = yB0 + 0.012; P.caixa(bL, 0.012, bz * 2, xP, yB0 + 0.006, 0, preto, { semArred: true });
    if (vert) P.torno([[rT * 0.62, 0], [rT * 0.66, 0], [rT * 0.66, 0.06 + 0.03 * e], [rT * 0.62, 0.06 + 0.03 * e], [rT * 0.62, 0]], 0, yB0 - 0.0598 - 0.03 * e, 0, preto, { seg: 30 });
    else [-1, 1].forEach((k) => { const s = new T.Shape(), zb = bz * 0.92, a0 = Math.asin(zb / rT); s.moveTo(-zb, yB0 + 0.0002 - yc); s.lineTo(-Math.sin(a0) * (rT - 0.002), Math.cos(a0) * (rT - 0.002)); for (let i = 1; i <= 14; i++) { const a = -a0 + 2 * a0 * i / 14; s.lineTo(Math.sin(a) * (rT - 0.002), Math.cos(a) * (rT - 0.002)); } s.lineTo(zb, yB0 + 0.0002 - yc); s.closePath(); P.extrudar(s, 0.03, xP + k * bL * 0.36, yc, 0, preto, { ry: Math.PI / 2 }); });
    /* ─── bloco: a altura do eixo deixa o volante livre do tanque ─── */
    const zV = bz + 0.014 + ev / 2, zi = zV - ev / 2, ySup = vert ? yT - 0.02 : yc + Math.sqrt(Math.max(0, rT * rT - zi * zi)), yC = Math.max(yPl + 0.085 * e, ySup + rV + 0.015), xB = xP + bL * (o.motor ? 0.2 : 0.1), hC = 0.065 * e, wC = 0.09 * e, dC = 0.078 * e;
    P.caixa(wC * 2.5, 0.014, dC * 2.3, xB, yPl + 0.007, 0, ferro, { r: 0.004 }); P.caixa(wC * 1.5, yC - yPl, dC * 1.6, xB, (yC + yPl) / 2, 0, ferro, { r: 0.004 }); P.caixa(wC * 2, hC * 2 - 0.006, dC * 2, xB, yC, 0, ferro, { r: 0.016 });
    [-1, 1].forEach((k) => [-1, 1].forEach((q) => { P.cil(0.0065, 0.0065, 0.007, xB + k * wC * 1.1, yPl + 0.0175, q * dC * 0.95, metal, { seg: 6 }); }));
    P.torno([[0, 0], [0.042 * e, 0], [0.038 * e, 0.016], [0.022 * e, 0.02], [0.02 * e, 0.03], [0, 0.03]], xB, yC, dC - 0.001, ferro, { rx: Math.PI / 2, seg: 26 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P.cilDeitado(0.004, 0.006, 'z', xB + Math.cos(a) * 0.033 * e, yC + Math.sin(a) * 0.033 * e, dC + 0.0165, metal, { seg: 6 }); }
    P.cilDeitado(0.011, zV + 0.01 - dC, 'z', xB, yC, (zV + 0.01 + dC) / 2 - 0.006, metal, { seg: 16 });   /* ponta do virabrequim, onde o volante é preso */
    P.cilDeitado(0.0135 * e, 0.01, 'x', xB + wC + 0.004, yC - hC * 0.45, 0, K.vidro ? lat : lat, { seg: 16 }); P.cil(0.008, 0.008, 0.024, xB - wC * 0.62, yC + hC + 0.006, dC * 0.5, bor, { seg: 10 });   /* visor e bocal do óleo */
    P.sub(xB, yC, zV, { gira: { eixo: 'z', vel: 9 }, parte: 'volante' }, (Q) => volante(Q, K, T, rV, ev, ferro, metal));
    /* ─── cilindros aletados e cabeçotes (Q: base do cilindro na origem, y para cima) ─── */
    const cab = [], hCil = 0.105 * e, rC = 0.052 * e; for (let i = 0; i < nC; i++) {
      const ang = nC === 2 ? (i ? -0.5 : 0.5) : 0, k = nC === 2 && !i ? 1.12 : 1, ox = -Math.sin(ang) * hC * 0.85, oy = Math.cos(ang) * hC * 0.85, x0 = xB + ox, y0 = yC + oy, pt = (x, y) => [x0 + Math.cos(ang) * x - Math.sin(ang) * y, y0 + Math.sin(ang) * x + Math.cos(ang) * y];
      P.sub(x0, y0, 0, { rz: ang }, (Q) => {
        const p = [[0, 0], [rC * 1.25 * k, 0], [rC * 1.25 * k, 0.012], [rC * k, 0.014]], n = 7, y0f = 0.024 * e, dy = (hCil - 0.03 * e) / (n - 1); for (let j = 0; j < n; j++) { const y = y0f + j * dy; p.push([rC * k, y - 0.0022], [rC * 1.52 * k, y - 0.0014], [rC * 1.52 * k, y + 0.0014], [rC * k, y + 0.0022]); } p.push([rC * k, hCil + 0.004], [0, hCil + 0.004]); Q.torno(p, 0, 0, 0, ferro, { seg: 30 });
        const a = rC * 1.42 * k; Q.caixa(a * 2, 0.022 * e, a * 2, 0, hCil + 0.013 * e, 0, ferro, { r: 0.006 }); for (let j = 0; j < 7; j++) Q.caixa(a * 1.86, 0.016 * e, 0.0035, 0, hCil + 0.031 * e, (j - 3) * a * 0.27, ferro);
        [-1, 1].forEach((s) => [-1, 1].forEach((t) => Q.cil(0.006, 0.006, 0.02 * e, s * a * 0.82, hCil + 0.031 * e, t * a * 0.94, metal, { seg: 6 })));
        [-1, 1].forEach((s) => { Q.cilDeitado(0.014 * e, 0.012, 'x', s * (a + 0.004), hCil + 0.013 * e, 0, metal, { seg: 6 }); });
      }); cab.push({ pt, a: rC * 1.42 * k, y: hCil + 0.013 * e, ang });
    }
    /* filtro de ar na entrada do primeiro cabeçote */
    { const q = cab[0], s = -1, p = q.pt(s * (q.a + 0.028), q.y); P.sub(p[0], p[1], 0, { rz: q.ang }, (Q) => { Q.cilDeitado(0.009, 0.05, 'x', 0.008, 0, 0, metal, { seg: 12 }); Q.torno([[0, -0.021], [0.026, -0.021], [0.028, -0.018], [0.028, 0.018], [0.026, 0.021], [0, 0.021]], -0.035, 0, 0, K.plastico(0x202225, 0.6), { rz: Math.PI / 2, seg: 24 }); for (let i = 0; i < 12; i++) { const an = i / 12 * TAU; Q.caixa(0.03, 0.003, 0.004, -0.035, Math.cos(an) * 0.0282, Math.sin(an) * 0.0282, K.plastico(0x3a3d41, 0.6), { rx: an }); } }); }
    /* ─── cano de descarga: flange do cabeçote → curva → desce por fora da chapa → válvula de retenção rosqueada no tanque ─── */
    const rc = 0.0085, ult = cab[cab.length - 1], sa = ult.pt(ult.a + 0.004, ult.y), sb = ult.pt(ult.a + 0.03, ult.y), xD = Math.max(xP + bL / 2 + 0.035, sb[0] + 0.03);
    if (nC === 2) { const u = cab[0].pt(cab[0].a + 0.004, cab[0].y), v = cab[1].pt(-cab[1].a - 0.004, cab[1].y), ym = Math.max(u[1], v[1]) + 0.1; P.tuboDobrado([[u[0], u[1], 0], [u[0] + 0.02 * Math.cos(cab[0].ang), u[1] + 0.02 * Math.sin(cab[0].ang), 0], [xB, ym, 0], [v[0] - 0.02 * Math.cos(cab[1].ang), v[1] - 0.02 * Math.sin(cab[1].ang), 0], [v[0], v[1], 0]], rc, cobre, { raio: 0.018, seg: 12 }); }   /* 1º → 2º estágio */
    if (vert) {
      const yv = yT - cal - 0.07, xv = rT - 0.003; P.tuboDobrado([[sa[0], sa[1], 0], [xD, sa[1], 0], [xD, yv, 0], [xv + 0.03, yv, 0]], rc, cobre, { raio: 0.03, seg: 12 }); P.cilDeitado(0.0125, 0.05, 'x', xv + 0.022, yv, 0, lat, { seg: 16 }); [0.006, 0.044].forEach((x) => P.cilDeitado(0.016, 0.01, 'x', xv + x, yv, 0, lat, { seg: 6 }));
    } else {
      const yv = yc + rT; P.tuboDobrado([[sa[0], sa[1], 0], [sb[0], sb[1], 0], [xD, sb[1] - (sb[0] < xD ? 0 : 0), 0], [xD, yv + 0.04, 0]], rc, cobre, { raio: 0.03, seg: 12 });
      P.cil(0.0125, 0.0125, 0.062, xD, yv + 0.026, 0, lat, { seg: 16 }); [0.006, 0.05].forEach((y) => P.cil(0.0165, 0.0165, 0.011, xD, yv + y, 0, lat, { seg: 6 }));
      P.torno([[0, -0.004], [0.026, -0.004], [0.024, 0.0015], [0, 0.0015]], xD, yv - 0.0006, 0, tq, { seg: 20 });   /* luva soldada no tanque */
    }
    /* ─── coletor com pressostato, manômetro, válvula de segurança e saída de ar ─── */
    const col = (Q) => {   /* origem = ponto do tanque; y = para fora dele; z = frente */
      Q.torno([[0, -0.006], [0.022, -0.006], [0.02, 0.002], [0, 0.002]], 0, 0, 0, tq, { seg: 20 }); Q.cil(0.01, 0.01, 0.04, 0, 0.018, 0, lat, { seg: 12 }); Q.caixa(0.11, 0.026, 0.026, 0, 0.05, 0, lat, { r: 0.003 });
    };
    const acess = (Q) => {   /* em pé: o coletor em (0,0,0), y para cima */
      const az = K.pintado(0x2f6db0); Q.cil(0.008, 0.008, 0.024, 0.018, 0.022, 0, lat, { seg: 10 }); Q.caixa(0.07, 0.062, 0.05, 0.018, 0.063, 0, az, { r: 0.006 }); Q.cil(0.011, 0.012, 0.014, 0.018, 0.1, 0, K.plastico(0xc62828, 0.4), { seg: 18 }); Q.caixa(0.05, 0.02, 0.001, 0.018, 0.063, 0.0254, K.plastico(0xf2f2f2, 0.5));
      Q.cilDeitado(0.0065, 0.02, 'z', -0.034, 0, 0.021, lat, { seg: 10 }); Q.torno([[0, 0], [0.026, 0], [0.029, 0.003], [0.029, 0.02], [0.0265, 0.022], [0, 0.0205]], -0.034, 0, 0.029, preto, { rx: Math.PI / 2, seg: 28 }); Q.add(new T.CircleGeometry(0.0262, 28), mostrador(K, 'a'), -0.034, 0, 0.0513, {});
      Q.cil(0.0072, 0.0072, 0.02, -0.034, 0.02, 0, lat, { seg: 10 }); Q.cil(0.0095, 0.0085, 0.018, -0.034, 0.036, 0, lat, { seg: 6 }); Q.cil(0.0025, 0.0025, 0.014, -0.034, 0.05, 0, metal, { seg: 8 }); Q.toro(0.0085, 0.0013, -0.034, 0.0645, 0, metal, { seg: 18 });   /* válvula de segurança com a argola */
      Q.cilDeitado(0.008, 0.034, 'x', -0.07, 0, 0, lat, { seg: 10 }); Q.esfera(0.0125, -0.08, 0, 0, lat, { seg: 14, segV: 10 }); Q.cilDeitado(0.0065, 0.026, 'x', -0.098, 0, 0, metal, { seg: 10 }); Q.cil(0.0035, 0.0035, 0.012, -0.08, 0.016, 0, metal, { seg: 8 }); Q.caixa(0.05, 0.004, 0.011, -0.064, 0.022, 0, K.pintado(0xc81e1e), { r: 0.0015 });   /* registro da saída */
    };
    let xq, yq, zq;
    if (vert) { const yv = yT - cal - 0.09; P.sub(0, yv, rT - 0.001, { rx: Math.PI / 2 }, col); P.sub(0, yv, rT + 0.049, {}, acess); xq = 0.018; yq = yv + 0.063; zq = rT + 0.049; }
    else { const xM = xP - bL / 2 - 0.075; P.sub(xM, yT, 0, {}, col); P.sub(xM, yT + 0.05, 0, {}, acess); xq = xM + 0.018; yq = yT + 0.113; zq = 0; }
    /* ─── motor elétrico, polia e correia ─── */
    if (o.motor) {
      const rM = 0.066 * e, LM = 0.17 * e, xm = xP - bL / 2 + rM * 1.25, ym = yPl + rM + 0.014, rp = Math.max(0.026, rV * 0.3), mt = K.pintado(0x2a5a9a);
      const p = [[0, -LM / 2], [rM * 0.7, -LM / 2], [rM * 0.94, -LM / 2 + 0.012], [rM * 0.94, LM / 2 - 0.012], [rM * 0.7, LM / 2], [0, LM / 2]], zm = Math.min(0, zi - 0.03 - LM / 2); P.torno(p, xm, ym, zm, mt, { rx: Math.PI / 2, seg: 28 });
      for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; P.caixa(0.0028, rM * 0.16, LM - 0.034, xm + Math.sin(a) * rM * 0.98, ym + Math.cos(a) * rM * 0.98, zm, mt, { rz: -a }); }
      [-1, 1].forEach((k) => { P.caixa(0.026, ym - rM * 0.7 - yPl, LM * 0.6, xm + k * rM * 0.62, (yPl + ym - rM * 0.7) / 2, zm, mt, { r: 0.002 }); });
      P.caixa(0.05 * e, 0.03 * e, 0.06 * e, xm, ym + rM + 0.012 * e, zm - LM * 0.1, preto, { r: 0.004 });
      P.cilDeitado(0.008, zV - (zm + LM / 2) + ev * 0.3 + 0.004, 'z', xm, ym, (zV + ev * 0.3 + zm + LM / 2) / 2 - 0.002, metal, { seg: 14 });
      P.sub(xm, ym, zV, { gira: { eixo: 'z', vel: 9 * (rV - 0.008) / rp }, parte: 'polia' }, (Q) => { const h = ev * 0.36, g = rp + 0.008; Q.torno([[0, -h], [g, -h], [g, -h * 0.6], [rp, -h * 0.2], [rp, h * 0.2], [g, h * 0.6], [g, h], [g * 0.8, h], [g * 0.76, h * 0.6], [0.013, h * 0.6], [0.013, h * 1.1], [0, h * 1.1]], 0, 0, 0, metal, { rx: Math.PI / 2, seg: 28 }); });
      P.add(correia(T, xB, yC, rV - 0.0095, xm, ym, rp + 0.0025, 0.0125, 0.008), bor, 0, 0, zV, {});
      /* cabo do pressostato até a caixa de ligação do motor */
      const zc = zm - LM * 0.1 - 0.03 * e; if (vert) P.tuboDobrado([[xq - 0.034, yq, zq - 0.01], [xq - 0.075, yq, zq - 0.01], [-bL / 2 - 0.02, yq + 0.06, 0], [-bL / 2 - 0.02, ym + rM, zc - 0.02], [xm - 0.01, ym + rM + 0.012 * e, zc - 0.02], [xm - 0.01, ym + rM + 0.012 * e, zc + 0.004]], 0.004, bor, { cabo: 1, raio: 0.02, seg: 8 });
      else P.tuboDobrado([[xq, yq, zq - 0.024], [xq, yq, zq - 0.06], [xm - rM * 0.2, ym + rM + 0.012 * e, zc - 0.03], [xm - rM * 0.2, ym + rM + 0.012 * e, zc + 0.004]], 0.004, bor, { cabo: 1, raio: 0.02, seg: 8 });
    }
  }
  window.CompressorAr377 = { build, volante, correia, mostrador };
})();
