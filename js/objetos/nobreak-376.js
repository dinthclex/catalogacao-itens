/* js/objetos/nobreak-376.js — [376ª, lote 2] NO-BREAK TORRE (window.Nobreak376).
 *
 * Pedido (verbatim): "Sobre o objeto 'No-break torre (Interactive)', refaça o modelo, pois há partes voando e deslocadas. Internamente deve ter o
 *   transformador, a placa e os fios, além do modelo dos botões. Implemente com poucos polígonos, embora preservando as características principais
 *   do dispositivo."
 *
 * Causa das partes voando: o modelo usava a régua de tomadas dos aparelhos de RACK (de −170 a +170 mm) num gabinete de 190 mm de largura: 2 das 4
 * tomadas ficavam 75 mm para fora dele. Agora as 4 tomadas (NBR 14136) ficam atrás, como num no-break torre de verdade, e os cabos ligam nelas.
 * Medidas: 19 × 38 × 40 cm. Frente: moldura de plástico, visor, botão liga/desliga e 2 teclas, LEDs e grelha. Atrás: 4 tomadas, entrada IEC C14,
 * porta-fusível, USB e ventoinha de 80 mm. Dentro (tampa lateral retirada pela interação ou nas propriedades): 2 baterias seladas de 12 V 9 Ah
 * (151 × 65 × 94 mm), transformador de núcleo EI, placa com dissipador, relés, capacitores e CI, e os fios de um terminal ao outro.
 * O interior só é montado com a tampa fora (com ela no lugar, não custa nada desenhar).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const W = 0.19, H = 0.38, D = 0.4, E = 0.0016, PE = 0.008, FR = 0.03, X = W / 2, Z = D / 2;
  const tomadas = () => [[-0.034, 0.158], [0.034, 0.158], [-0.034, 0.1], [0.034, 0.1]].map(([x, y], i) => ({ n: i + 1, tipo: 'tomada_energia', x: x * 1000, y: y * 1000, w: 36, h: 36, linha: 'atras', grupo: 1, atras: true }));
  function frente(P, K, T, on) {
    const pl = K.plastico(0x1d2024, 0.55), br = K.plastico(0x0b0d10, 0.18), cz = K.plastico(0x4a5058, 0.45), zf = Z, r = 0.014, s = new T.Shape(), x0 = -X, x1 = X, y0 = PE, y1 = H;
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    P.extrudar(s, FR, 0, 0, Z - FR / 2, pl, { curva: 4 });
    P.caixa(0.14, 0.15, 0.003, 0, 0.275, zf + 0.0015, br);   /* painel brilhante */
    const za = zf + 0.003; P.plano(0.092, 0.052, 0, 0.312, za + 0.0006, K.textura('nb376lcd' + (on ? 1 : 0), (g, w, h) => { g.fillStyle = on ? '#0b2f4a' : '#12181d'; g.fillRect(0, 0, w, h); if (!on) return; g.fillStyle = '#9be7ff'; g.font = '700 46px Arial'; g.textBaseline = 'middle'; g.fillText('127', 18, 44); g.font = '700 20px Arial'; g.fillText('V  60 Hz', 104, 52); g.fillText('REDE', 180, 22); g.strokeStyle = '#9be7ff'; g.lineWidth = 3; g.strokeRect(18, 86, 170, 34); for (let i = 0; i < 5; i++) g.fillRect(24 + i * 33, 92, 27, 22); g.fillRect(188, 96, 6, 14); g.fillText('100%', 200, 104); }, 256, 144, on ? { roughness: 0.3, emissive: 0x6fb8d8, emissiveIntensity: 0.25 } : { roughness: 0.3 }));
    /* botões: liga/desliga (aro, tecla e símbolo) e 2 teclas (teste/silenciar e menu) */
    P.cilDeitado(0.0145, 0.003, 'z', 0, 0.247, za + 0.0015, cz, { seg: 20 }); P.cilDeitado(0.0115, 0.005, 'z', 0, 0.247, za + 0.0045, pl, { seg: 20 });
    const sim = K.emissor(on ? 0x5fe08a : 0x6b737c, on ? 1.1 : 0.15); P.toro(0.0052, 0.0008, 0, 0.247, za + 0.0072, sim, { segT: 4, seg: 14, arco: Math.PI * 1.6, rz: Math.PI * 0.7 }); P.caixa(0.0014, 0.0062, 0.0008, 0, 0.2515, za + 0.0074, sim);
    [-0.042, 0.042].forEach((x, i) => { P.caixa(0.026, 0.013, 0.004, x, 0.247, za + 0.002, cz, { r: 0.0018 }); if (i) [-0.003, 0, 0.003].forEach((d) => P.caixa(0.01, 0.0011, 0.0004, x, 0.247 + d, za + 0.0042, br)); else { P.caixa(0.0045, 0.0045, 0.0004, x - 0.002, 0.247, za + 0.0042, br); [0.003, 0.0052].forEach((d) => P.caixa(0.0009, 0.006, 0.0004, x + d, 0.247, za + 0.0042, br)); } });
    [[-0.03, 0x3ddc6b], [-0.01, 0xffc23d], [0.01, 0xff5a4a], [0.03, 0x59a8ff]].forEach(([x, cor], i) => P.cilDeitado(0.0022, 0.0014, 'z', x, 0.216, za + 0.0007, on && i !== 2 ? K.emissor(cor, i === 0 ? 1.6 : 0.3) : K.plastico(0x32373d, 0.5), { seg: 8 }));
    for (let i = 0; i < 9; i++) P.caixa(0.13, 0.0045, 0.0012, 0, 0.045 + i * 0.0115, zf + 0.0006, br);   /* grelha */
    P.plano(0.06, 0.014, 0, 0.168, zf + 0.0008, K.textura('nb376marca', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#c9d2da'; g.font = '800 36px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VOLTIX 1500', w / 2, h / 2); }, 256, 60, { transparent: true, alphaTest: 0.2 }));
  }
  function casco(P, K, T, aberto) {
    const ch = K.pintado(0x25292e), chI = K.metal(0x8d949b, 0.5), z0 = -Z, z1 = Z - FR, L = z1 - z0, zc = (z0 + z1) / 2, hc = H - PE, yc = PE + hc / 2, pr = K.plastico(0x0b0d10, 0.7);
    P.caixa(E, hc, L, -X + E / 2, yc, zc, ch); if (!aberto) P.caixa(E, hc, L, X - E / 2, yc, zc, ch);
    P.caixa(W - 2 * E, E, L, 0, H - E / 2, zc, ch); P.caixa(W - 2 * E, E, L, 0, PE + E / 2, zc, ch); P.caixa(W - 2 * E, hc - 2 * E, E, 0, yc, z0 + E / 2, chI);
    if (aberto) { P.caixa(0.003, 0.012, L, X - 0.0035, PE + E + 0.006, zc, ch); P.caixa(0.003, 0.012, L, X - 0.0035, H - E - 0.006, zc, ch); }   /* abas onde a tampa encaixa */
    (aberto ? [-1] : [-1, 1]).forEach((s) => { for (let i = 0; i < 7; i++) P.caixa(0.0006, 0.05, 0.006, s * (X + 0.0002), 0.31, -0.13 + i * 0.016, pr); });   /* respiros */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cil(0.011, 0.013, PE, a * (X - 0.022), PE / 2, b * (Z - 0.045), K.borracha(0x17181a), { seg: 10 }));
  }
  function atras(P, K, T) {
    const br = K.plastico(0xe7e8e6, 0.5), pr = K.plastico(0x0c0d0f, 0.6), z = -Z;
    tomadas().forEach((p) => {   /* NBR 14136: hexágono de cantos cortados com 3 furos */
      const x = p.x / 1000, y = p.y / 1000, s = new T.Shape(), a = 0.018, b = 0.0095, k = 0.008; s.moveTo(-a, 0); s.lineTo(-a + k, -b); s.lineTo(a - k, -b); s.lineTo(a, 0); s.lineTo(a - k, b); s.lineTo(-a + k, b); s.lineTo(-a, 0);
      P.caixa(0.05, 0.038, 0.003, x, y, z - 0.0015, pr, { r: 0.0012 }); P.extrudar(s, 0.0016, x, y, z - 0.0038, br, {});
      [[-0.0095, 0], [0.0095, 0], [0, 0.003]].forEach(([dx, dy]) => P.cilDeitado(0.0021, 0.0006, 'z', x + dx, y + dy, z - 0.0049, pr, { seg: 8 }));
    });
    /* entrada IEC C14, porta-fusível, USB, etiqueta */
    P.caixa(0.05, 0.03, 0.003, -0.034, 0.048, z - 0.0015, pr); P.caixa(0.026, 0.018, 0.0008, -0.034, 0.048, z - 0.0034, K.plastico(0x25282c, 0.5)); [[-0.007, 0], [0.007, 0], [0, 0.004]].forEach(([dx, dy]) => P.caixa(0.0022, 0.005, 0.004, -0.034 + dx, 0.048 + dy, z - 0.005, K.metal(0xc9ced3, 0.3)));
    P.cilDeitado(0.0085, 0.01, 'z', 0.02, 0.05, z - 0.005, pr, { seg: 12 }); P.caixa(0.012, 0.0016, 0.0008, 0.02, 0.05, z - 0.0104, K.plastico(0x3a3f45, 0.5));
    P.caixa(0.013, 0.012, 0.002, 0.054, 0.05, z - 0.001, K.metal(0xb9bfc5, 0.35)); P.caixa(0.009, 0.008, 0.0008, 0.054, 0.05, z - 0.0024, K.plastico(0x2563eb, 0.5));
    P.plano(0.07, 0.036, 0, 0.2, z - 0.0005, K.textura('nb376etq', (g, w, h) => { g.fillStyle = '#e9ecee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1f23'; g.font = '700 26px Arial'; g.fillText('VOLTIX NB-T1500', 14, 34); g.font = '16px Arial'; ['Entrada 115/220 V~ 60 Hz', 'Saída 115 V~ 1500 VA 900 W', '2 baterias 12 V 9 Ah'].forEach((t, i) => g.fillText(t, 14, 62 + i * 24)); }, 256, 132), { ry: Math.PI });
    /* ventoinha 80 mm: aro, 4 varetas e pás */
    const y = 0.296, x = 0.03; P.caixa(0.086, 0.086, 0.0012, x, y, z - 0.0006, pr); P.toro(0.038, 0.0016, x, y, z - 0.0026, K.metal(0x9aa2aa, 0.4), { segT: 4, seg: 20 }); P.toro(0.022, 0.0012, x, y, z - 0.0026, K.metal(0x9aa2aa, 0.4), { segT: 4, seg: 16 }); [0, 1].forEach((k) => P.caixa(0.076, 0.0018, 0.0014, x, y, z - 0.003, K.metal(0x9aa2aa, 0.4), { rz: Math.PI / 4 + k * Math.PI / 2 }));
  }
  function dentro(P, K, T) {
    const cobre = K.metal(0xb8672c, 0.4), fe = K.metal(0x6d747b, 0.55), fita = K.plastico(0xd9b13a, 0.55), pcb = K.plastico(0x14613a, 0.55), pr = K.plastico(0x15171a, 0.5), al = K.metal(0xb4bbc2, 0.35), yb = PE + E;
    const vm = K.plastico(0xc62828, 0.45), pt = K.plastico(0x111315, 0.5), az = K.plastico(0x1e56b0, 0.45), am = K.plastico(0xe2b714, 0.45), br = K.plastico(0xe9e9e6, 0.45), vd = K.plastico(0x2e8b3d, 0.45), fio = (pts, m, r) => P.tubo(pts, r || 0.0017, m, { cabo: 1, curvo: true, seg: 6, semTampa: true });
    /* 2 baterias seladas, uma atrás da outra, encostadas na lateral de lá */
    const xb = -X + E + 0.036; [0, 1].forEach((i) => { const zc = 0.085 - i * 0.154; P.caixa(0.065, 0.086, 0.151, xb, yb + 0.043, zc, K.plastico(0x3b4046, 0.6)); P.caixa(0.063, 0.008, 0.149, xb, yb + 0.09, zc, K.plastico(0x2b2f34, 0.6)); P.plano(0.11, 0.045, xb + 0.0328, yb + 0.046, zc, K.textura('nb376bat', (g, w, h) => { g.fillStyle = '#f2f4f5'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4d8f'; g.fillRect(0, 0, w, 34); g.fillStyle = '#fff'; g.font = '800 25px Arial'; g.fillText('SELADA 12 V 9 Ah', 12, 26); g.fillStyle = '#23282d'; g.font = '16px Arial'; g.fillText('Chumbo-ácido, sem manutenção', 12, 58); g.fillText('Recicle: Pb', 12, 84); }, 256, 104), { ry: Math.PI / 2 }); [[-1, vm], [1, pt]].forEach(([s, m]) => { P.caixa(0.01, 0.003, 0.012, xb + s * 0.021, yb + 0.0955, zc + 0.058, m); P.caixa(0.0008, 0.007, 0.0062, xb + s * 0.021, yb + 0.1005, zc + 0.058, al); }); });
    const T0 = (i, s) => [xb + s * 0.021, yb + 0.103, 0.085 - i * 0.154 + 0.058]; fio([T0(0, 1), [xb + 0.02, yb + 0.114, 0.09], [xb - 0.012, yb + 0.114, 0.03], T0(1, -1)], pt, 0.0021);   /* série: 24 V */
    /* transformador EI na metade de cá, parafusado no fundo */
    const xt = 0.043, zt = -0.02, yt = yb + 0.052; P.caixa(0.086, 0.004, 0.13, xt, yb + 0.002, zt, al); P.caixa(0.05, 0.094, 0.112, xt, yt, zt, fe); P.caixa(0.076, 0.054, 0.068, xt, yt, zt, fita); [-1, 1].forEach((s) => P.caixa(0.0745, 0.0525, 0.009, xt, yt, zt + s * 0.0385, cobre)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cilDeitado(0.0034, 0.058, 'x', xt, yt + a * 0.04, zt + b * 0.05, al, { seg: 6 }));
    /* placa na vertical, em espaçadores, com os componentes virados para a abertura */
    const xp = -X + E + 0.012, yp = 0.235, zp = -0.03, xf = xp + 0.0008; P.caixa(0.0016, 0.18, 0.26, xp, yp, zp, pcb); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { P.cilDeitado(0.003, 0.0112, 'x', -X + E + 0.0056, yp + a * 0.082, zp + b * 0.122, al, { seg: 6 }); P.cilDeitado(0.0034, 0.0016, 'x', xf + 0.0008, yp + a * 0.082, zp + b * 0.122, al, { seg: 6 }); });
    const comp = (w, h, d, y, z, m) => P.caixa(w, h, d, xf + w / 2, y, z, m);
    comp(0.004, 0.07, 0.06, 0.285, -0.1, al); for (let i = 0; i < 7; i++) P.caixa(0.026, 0.07, 0.0018, xf + 0.017, 0.285, -0.127 + i * 0.009, al);   /* dissipador */
    [0, 1, 2, 3].forEach((i) => comp(0.005, 0.015, 0.01, 0.236, -0.122 + i * 0.015, pr));   /* transistores */
    [0, 1, 2].forEach((i) => comp(0.016, 0.02, 0.028, 0.3, -0.03 + i * 0.034, K.plastico(0x1f6fb5, 0.5)));   /* relés */
    [[0.255, -0.03], [0.255, 0], [0.226, -0.03]].forEach(([y, z]) => { P.cilDeitado(0.01, 0.034, 'x', xf + 0.017, y, z, K.plastico(0x1a2f6a, 0.45), { seg: 14 }); P.cilDeitado(0.0085, 0.0006, 'x', xf + 0.0343, y, z, al, { seg: 14 }); });   /* capacitores */
    comp(0.004, 0.016, 0.034, 0.235, 0.055, pr); comp(0.003, 0.01, 0.012, 0.205, 0.05, pr); for (let i = 0; i < 8; i++) comp(0.0022, 0.003, 0.007, 0.196, -0.06 + i * 0.011, i % 3 ? K.plastico(0xc9a877, 0.6) : pr);
    const con = (y, z) => { comp(0.01, 0.012, 0.03, y, z, br); return [xf + 0.011, y, z]; }, c1 = con(0.165, 0.06), c2 = con(0.165, -0.02), c3 = con(0.165, -0.1), c4 = con(0.27, 0.082);
    /* fios: cada um sai de um terminal e chega em outro */
    fio([T0(0, -1), [xb - 0.012, yb + 0.125, 0.14], [c1[0] + 0.012, c1[1] - 0.02, 0.09], [c1[0], c1[1], c1[2] + 0.008]], vm, 0.0021); fio([T0(1, 1), [xb + 0.03, yb + 0.125, 0.0], [c1[0] + 0.02, c1[1] - 0.014, 0.03], [c1[0], c1[1], c1[2] - 0.008]], pt, 0.0021);
    [[am, -0.01], [br, -0.0035], [az, 0.0035], [vm, 0.01]].forEach(([m, d], i) => fio([[xt - 0.02 + i * 0.004, yt + 0.027, zt + 0.03 + d * 0.4], [xt - 0.012, yt + 0.062 + i * 0.002, zt + 0.035 + d], [xt - 0.045, c2[1] + 0.004, c2[2] + d * 1.6], [c2[0], c2[1], c2[2] + d]], m));
    tomadas().forEach((p, i) => fio([[c3[0], c3[1], c3[2] - 0.009 + i * 0.006], [c3[0] + 0.03, c3[1] + 0.012 - i * 0.004, -0.15], [p.x / 1000, p.y / 1000 + 0.004, -Z + E + 0.022], [p.x / 1000, p.y / 1000, -Z + E]], i % 2 ? az : br)); [[-0.034, 0.048, pt], [0.02, 0.05, vm]].forEach(([x, y, m], i) => fio([[x, y, -Z + E], [x + 0.01, y + 0.02, -Z + 0.03], [c3[0] + 0.045, 0.14, -0.14], [c3[0], c3[1] - 0.003, c3[2] + 0.009 + i * 0.003]], m));
    tomadas().forEach((p) => P.caixa(0.042, 0.03, 0.018, p.x / 1000, p.y / 1000, -Z + E + 0.009, pr));   /* corpo das tomadas */
    fio([[0.08, yb + 0.004, -0.15], [0.07, yb + 0.03, -0.165], [-0.02, 0.07, -0.17], [-0.034, 0.053, -Z + E]], vd); P.cil(0.004, 0.004, 0.003, 0.08, yb + 0.0015, -0.15, al, { seg: 6 });   /* terra no chassi */
    { const zf = Z - FR; P.caixa(0.11, 0.09, 0.0016, 0, 0.28, zf - 0.006, pcb); P.caixa(0.03, 0.008, 0.008, -0.02, 0.25, zf - 0.0108, br); for (let i = 0; i < 5; i++) fio([[c4[0], c4[1], c4[2] - 0.008 + i * 0.004], [c4[0] + 0.02, c4[1] - 0.004, 0.125], [-0.03 + i * 0.002, 0.255, 0.145], [-0.028 + i * 0.004, 0.25, zf - 0.0148]], [vm, br, br, br, pt][i], 0.0008); }   /* placa dos botões e cabo do painel */
    P.caixa(0.08, 0.08, 0.022, 0.03, 0.296, -Z + E + 0.011, pr); P.cilDeitado(0.0365, 0.0006, 'z', 0.03, 0.296, -Z + E + 0.0224, K.plastico(0x2b3036, 0.5), { seg: 20 }); P.cilDeitado(0.013, 0.002, 'z', 0.03, 0.296, -Z + E + 0.0235, K.plastico(0xd8dbde, 0.5), { seg: 12 }); fio([[0.0, 0.262, -Z + E + 0.022], [-0.02, 0.24, -0.16], [xf + 0.02, 0.21, -0.14], [xf + 0.002, 0.2, -0.135]], pt, 0.0011);   /* ventoinha */
  }
  /** Chamado por RedeEquipView3D (milímetros): monta tudo em metros num grupo com escala 1000. */
  function construir(view) {
    const OD = window.ObjDet, T = view.THREE, eng = view.opt.engine || (window.View3D && View3D._engine); if (!OD || !OD.kit || !OD.Pecas || !eng) return false;
    const K = OD.kit(eng, false, 0xffffff); K.T = K.T || T; const P = new OD.Pecas(T, K), ab = !!view.opt.lateralAberta, g = new T.Group();
    casco(P, K, T, ab); frente(P, K, T, view.opt.ligado !== false); atras(P, K, T); if (ab) dentro(P, K, T);
    P.finalizar(g); g.scale.setScalar(1000); g.traverse((m) => { if (m.isMesh && m.geometry) view._reg(m.geometry); }); view.group.add(g); return true;
  }
  const aberta = (o) => !!(o && o.rede && o.rede.lateralAberta376);
  function alternar(view, o) { window.RedeEquip.garantirRede(o); o.rede.lateralAberta376 = !aberta(o); try { DB.saveMap(view._map || (window.MapView && MapView._map)); } catch (e) { /* ignora */ } if (view._engine && view._engine.rebuildObjectIncremental) view._engine.rebuildObjectIncremental(o); }
  (function ligar(n) {
    const I = window.Interacao; if (!I || !I.registrar) { if (n < 120) setTimeout(() => ligar(n + 1), 500); return; }
    const alvo = (m) => { const o = m && m.obj; return o && o.tipo === 'nobreak_torre' ? o : null; };
    I.registrar({ id: 'nobreak-liga376', prioridade: 6, alvo(m, view) { const o = alvo(m); if (!o) return null; const on = !(o.rede && o.rede.ligado === false); return { rotulo: on ? 'desligar o no-break' : 'ligar o no-break', executar: () => { RedeEquip.garantirRede(o); o.rede.ligado = !on; DB.saveMap(view._map); view._engine.rebuildObjectIncremental(o); } }; } });
    I.registrar({ id: 'nobreak-lateral376', prioridade: 5, alvo(m, view) { const o = alvo(m); return o ? { rotulo: aberta(o) ? 'colocar a tampa lateral' : 'tirar a tampa lateral (ver por dentro)', executar: () => alternar(view, o) } : null; } });
  })(0);
  window.Nobreak376 = { construir, tomadas, aberta, alternar };
})();
