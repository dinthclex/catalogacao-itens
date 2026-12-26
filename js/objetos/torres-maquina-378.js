/* js/objetos/torres-maquina-378.js — [378ª] MÁQUINA DOS RELÓGIOS DE TORRE (window.MaquinaTorre378)
 *
 * Pedido (verbatim): "Todas as engrenagens e mecanismos devem funcionar. Se algum mecanismo não girar ou funcionar corretamente, deve ser refinado
 * para que funcione." · "Quando for mexer nos objetos, também, verifique se há faces desnecessárias."
 *
 * CAUSA: as rodas da sala da máquina eram enfeite: raios, posições e velocidades escolhidos em separado (todas giravam para o mesmo lado, os dentes se
 * atravessavam), a roda contadora andava um passo por hora (e não um por batida), a roda de coroa do verge girava no eixo errado e a haste dos
 * ponteiros nascia no ar. Agora tudo sai de um trem de verdade:
 *  • MARCHA: tambor (96 dentes, 1 volta em 8 h) → eixo dos minutos (pinhão 12, 1 volta por hora; dele sai a haste dos ponteiros por um par de rodas
 *    cônicas) → 1 ou 2 eixos intermediários → eixo do escape. As razões fecham com o pêndulo: 60, 40 ou 300 voltas por hora.
 *  • ESCAPE de âncora (30 dentes, palhetas a 7½ dentes, garfo que acompanha o pêndulo), de gravidade (duas estrelas de três pernas que travam nos dois
 *    braços, volante no mesmo eixo) ou de verge e foliot (roda de coroa e duas palhetas). A cada batida a roda anda meio dente (ou 60°).
 *  • HORAS: 8 pinos na roda grande baixam a alavanca do martelo; um pinhão de 8 faz a roda contadora de 78 dentes andar UM dente por batida; o
 *    volante dá 8 voltas por batida e segura a velocidade.
 *  • QUARTOS: tambor com 20 pinos na ordem das cinco mudanças de Westminster (10 grupos por hora = 2 voltas) e quatro alavancas.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, GR = Math.PI / 180, ALT = 1, XM = -0.2, YA = ALT + 0.45, XH = 0.78, XQ = -1.02, SEQ = [[0, 1, 2, 3], [2, 0, 1, 3], [2, 1, 0, 2], [0, 2, 1, 3], [3, 1, 0, 2]];
  /* [dentes da roda, folhas do pinhão que ela move, módulo, x do eixo seguinte] a partir do eixo dos minutos */
  const TRENS = { 300: [[80, 10, 0.0045, -0.06], [60, 8, 0.004, -0.16], [50, 10, 0.004, XM]], 60: [[64, 8, 0.005, -0.1], [60, 8, 0.0045, XM]], 40: [[64, 8, 0.005, -0.1], [40, 8, 0.0065, XM]] };
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));

  function montar(R, meca, K, S) {
    const T = R.T, Lo = R.L, t = Lo.t, G = window.Engrena378, mq = R.mq = { trem: [], pend: null }, M = { ferro: K.metal(0x24282e, 0.45), latao: K.pintado(0xc79a3f), aco: K.pintado(0xa9b1ba), verde: K.pintado(0x2e5339), mad: K.madeira(0x6b4423) };
    const P = new window.ObjDet.Pecas(T, K), { latao, aco, verde } = M; let yB;
    if (t.escape === 'eletrico') yB = eletrico(P, T, K, M, mq, S); else yB = pesos(P, T, K, M, mq, R, Lo, t, G);
    /* haste dos ponteiros: sobe do eixo que dá uma volta por hora até a caixa de ângulo atrás dos mostradores (seção quadrada: dá para ver girar) */
    const yd = Lo.yDial - Lo.yMec - 0.6;
    mq.haste = P.sub(0, yB, 0, {}, (Q) => { Q.add(G.conica(T, 16, 0.045, 0.02), latao, 0, 0, 0, { rx: Math.PI / 2, rz: G.fase(16, -Math.PI / 2, true) }); Q.cil(0.016, 0.016, yd - yB - 0.026, 0, (yd - yB + 0.026) / 2, 0, aco, { seg: 4 }); });
    P.caixa(0.3, 0.3, 0.3, 0, yd, 0, verde); mq.hastesH = [];
    R.faces.forEach((f, i) => {
      if (R.tipo === 'torre-relogio-campanario' && i % 2) return; const l = Lo.lado / 2 - Lo.par - 0.2, dx = Math.sin(f.ry), dz = Math.cos(f.ry);
      mq.hastesH.push(P.sub(dx * 0.15, yd, dz * 0.15, { ry: f.ry }, (Q) => { Q.sub(0, 0, 0, {}, (V) => { V.cilDeitado(0.016, l - 0.15, 'z', 0, 0, (l - 0.15) / 2, aco, { seg: 4 }); }); }).children[0]);
      P.caixa(0.22, 0.22, 0.16, dx * l, yd, dz * l, verde, { ry: f.ry });
    });
    P.finalizar(meca);
    if (mq.pesosX) mq.pesos = mq.pesosX.map((x) => { const g = new T.Group(); g.position.set(x, 0, 0.04); meca.add(g); const peso = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.6, 14), K.pintado(0x3f3f46)); g.add(peso); const cabo = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 1, 4), aco); g.add(cabo); return { g, peso, cabo }; });
  }

  /** relógio elétrico de torre: mestre no armário e catraca de 120 dentes que avança a cada 30 s */
  function eletrico(P, T, K, M, mq, S) {
    const { ferro, latao, aco, verde, mad } = M, G = window.Engrena378, xa = -S * 0.3, za = -S * 0.35, w = 0.7, h = 1.9, d = 0.35, y0 = 1.25, zr = -0.12;
    /* armário do relógio mestre: caixa com porta de vidro (o pêndulo fica dentro) */
    P.caixa(w, h, 0.02, xa, h / 2, za - d / 2 + 0.01, mad); [-1, 1].forEach((s) => P.caixa(0.02, h, d - 0.02, xa + s * (w / 2 - 0.01), h / 2, za + 0.01, mad)); [0.01, h - 0.01].forEach((y) => P.caixa(w - 0.04, 0.02, d - 0.02, xa, y, za + 0.01, mad));
    P.caixa(w - 0.04, h - 0.04, 0.004, xa, h / 2, za + d / 2 - 0.004, K.vidro ? K.vidro(0xffffff, 0.16) : M.aco, { solta: true }); P.cil(0.19, 0.19, 0.02, xa, 1.55, za - 0.04, K.pintado(0xf5f5f4), { rx: Math.PI / 2, seg: 24 }); P.caixa(0.06, 0.06, 0.12, xa, 1.3, za - 0.1, ferro); P.caixa(0.012, 0.13, 0.004, xa, 1.6, za - 0.027, ferro); P.caixa(0.1, 0.012, 0.004, xa + 0.045, 1.55, za - 0.027, ferro);
    mq.pend = { A: 0.06, T: 2, g: P.sub(xa, 1.27, za - 0.01, {}, (Q) => { Q.cil(0.005, 0.005, 0.72, 0, -0.36, 0, latao, { seg: 5 }); Q.cil(0.07, 0.07, 0.02, 0, -0.74, 0, latao, { rx: Math.PI / 2, seg: 16 }); }) };
    /* mecanismo escravo: base, mancais, catraca no eixo de uma volta por hora, eletroímã com a lingueta */
    P.caixa(0.8, 0.9, 0.6, 0, 0.45, 0, verde); P.caixa(0.82, 0.04, 0.62, 0, 0.92, 0, ferro); [-0.22, 0.2].forEach((z) => P.caixa(0.06, 0.36, 0.04, 0, 1.12, z, verde));
    mq.catraca = P.sub(0, y0, 0, {}, (Q) => { Q.add(G.escape(T, 120, 0.28, 0.02), latao, 0, 0, zr); Q.cilDeitado(0.014, 0.46, 'z', 0, 0, -0.01, aco, { seg: 8 }); Q.add(G.conica(T, 16, 0.045, 0.02), latao, 0, 0, 0, { rz: G.fase(16, Math.PI / 2) }); });
    P.caixa(0.05, 0.5, 0.05, 0.46, 1.19, zr, ferro); P.caixa(0.12, 0.03, 0.05, 0.375, 1.22, zr, ferro); P.cil(0.035, 0.035, 0.12, 0.35, 1.295, zr, K.pintado(0xb45309), { seg: 12 });
    mq.lingueta = P.sub(0.46, 1.43, zr, {}, (Q) => { Q.caixa(0.2, 0.014, 0.02, -0.09, -0.025, 0, aco, { rz: 0.26 }); Q.cilDeitado(0.012, 0.06, 'z', 0, 0, 0, aco, { seg: 8 }); });
    P.caixa(0.5, 0.35, 0.3, S * 0.3, 0.175, -S * 0.3, K.pintado(0x374151)); return y0;
  }

  /** relógio de pesos: armação, trem de marcha, escape, trem das horas e trem dos quartos. Devolve a altura do eixo dos minutos */
  function pesos(P, T, K, M, mq, R, Lo, t, G) {
    const { ferro, latao, aco, verde, mad } = M, tres = t.quartos === 'westminster', x0 = tres ? -1.42 : -0.62, x1 = 1.42, cx = (x0 + x1) / 2, L = x1 - x0, zE = 0.45, zP = 0.32, zp = Lo.pend.z, ze = t.escape === 'foliot' ? -0.42 : zp + 0.06;
    [-1, 1].forEach((s) => { P.caixa(L + 0.1, 0.1, 0.08, cx, ALT, s * zE, ferro); P.caixa(L - 0.1, 0.06, 0.05, cx, 0.25, s * zE, ferro); [x0, x1].forEach((x) => P.caixa(0.1, ALT - 0.05, 0.1, x, (ALT - 0.05) / 2, s * zE, verde)); });
    const travessa = (x) => P.caixa(0.07, 0.08, 2 * zE - 0.08, x, ALT, 0, ferro), posto = (x, yt, z) => P.caixa(0.07, yt - ALT - 0.04, 0.04, x, (yt + ALT + 0.04) / 2, z, verde);
    const braco = (x, xb, y) => [-1, 1].forEach((s) => { const w = Math.abs(x - xb) - 0.035 + 0.03; if (w > 0.005) P.caixa(w, 0.045, 0.036, xb + Math.sign(x - xb) * (0.035 + w / 2), y, s * zP, verde); });
    const eixo = (x, y, z0, z1, raz, fn) => { const g = P.sub(x, y, 0, {}, (Q) => { Q.cilDeitado(0.012, z1 - z0, 'z', 0, 0, (z0 + z1) / 2, aco, { seg: 8 }); fn(Q); }); return { g, raz }; };
    const roda = (Q, n, m, z, esp, ang, vao, mat, raios) => Q.add(G.roda(T, n, m, esp, { raios }), mat || latao, 0, 0, z, { rz: G.fase(n, ang, vao) });
    const tambor = (Q) => { Q.cilDeitado(0.13, 0.36, 'z', 0, 0, 0.04, mad, { seg: 18 }); [-0.146, 0.226].forEach((z) => Q.cilDeitado(0.15, 0.012, 'z', 0, 0, z, ferro, { seg: 18 })); };

    /* ─── marcha: posições pela distância entre eixos; razões pelo número de dentes ─── */
    const beat = t.T / 2, porBatida = t.escape === 'gravidade' ? 1 / 6 : t.escape === 'foliot' ? 1 / 30 : 1 / 60, voltasH = Math.round(3600 / beat * porBatida), TR = TRENS[voltasH] || TRENS[60];
    const eixos = [{ x: XM, y: YA }, { x: 0, y: YA + G.subir(G.dist(96, 12, 0.0065), 0.2) }]; TR.forEach(([n, p, m, x]) => { const a = eixos[eixos.length - 1]; eixos.push({ x, y: a.y + G.subir(G.dist(n, p, m), x - a.x) }); });
    const N = eixos.length, E = eixos[N - 1], ang = eixos.map((a, i) => (i < N - 1 ? Math.atan2(eixos[i + 1].y - a.y, eixos[i + 1].x - a.x) : 0)), camadas = [-0.2, -0.12, 0.1, 0.2], rodas = [[96, 12, 0.0065], ...TR];
    const yP = E.y + (t.escape === 'gravidade' ? 0.32 : 0.1414); travessa(XM); posto(XM, t.escape === 'foliot' ? E.y + 0.16 : E.y + 0.12, zP); posto(XM, t.escape === 'foliot' ? E.y + 0.78 : yP + 0.07, -zP); for (let i = 1; i < N - 1; i++) braco(eixos[i].x, XM, eixos[i].y);
    let razao = 1; const razoes = [12 / 96]; razoes.push(-1); TR.forEach(([n, p]) => { razao *= n / p; razoes.push(-razao * (razoes[razoes.length - 1] < 0 ? -1 : 1)); });   /* voltas por hora de cada eixo, com o sentido (vizinhos giram ao contrário) */
    eixos.forEach((a, i) => mq.trem.push(eixo(a.x, a.y, -0.34, 0.34, razoes[i], (Q) => {
      if (i === 0) tambor(Q); if (i < N - 1) roda(Q, rodas[i][0], rodas[i][2], camadas[i], i ? 0.014 : 0.024, ang[i], false, latao, 5);
      if (i > 0) roda(Q, rodas[i - 1][1], rodas[i - 1][2], camadas[i - 1], 0.034, ang[i - 1] + Math.PI, true, aco);
      if (i === 1) Q.add(G.conica(T, 16, 0.045, 0.02), latao, 0, 0, 0, { rz: G.fase(16, Math.PI / 2) });
      if (i !== N - 1) return; const zf = t.escape === 'foliot' ? ze - 0.01 : t.escape === 'ancora' ? ze - 0.02 : ze - 0.036; Q.cilDeitado(0.01, -0.34 - zf, 'z', 0, 0, (zf - 0.34) / 2, aco, { seg: 8 });
      if (t.escape === 'ancora') Q.add(G.escape(T, 30, 0.1, 0.008), latao, 0, 0, ze, { rz: 3 * GR });
      else if (t.escape === 'gravidade') {
        [[90, 0.03], [30, -0.03]].forEach(([b, dz]) => { for (let k = 0; k < 3; k++) { const q = (b + 120 * k) * GR; Q.caixa(0.19, 0.018, 0.01, Math.cos(q) * 0.103, Math.sin(q) * 0.103, ze + dz, aco, { rz: q }); } }); for (let k = 0; k < 3; k++) { const q = (60 + 120 * k) * GR; Q.cilDeitado(0.005, 0.05, 'z', Math.cos(q) * 0.028, Math.sin(q) * 0.028, ze, aco, { seg: 6 }); }
        Q.caixa(0.3, 0.012, 0.012, 0, 0, -0.44, aco); [-1, 1].forEach((s) => Q.caixa(0.17, 0.003, 0.09, s * 0.155, 0.0075, -0.44, latao));   /* volante: as pás batem no ar e amortecem a travada */
      } else {
        Q.cil(0.14, 0.14, 0.02, 0, 0, ze, latao, { rx: Math.PI / 2, seg: 30, aberto: true }); for (let k = 0; k < 4; k++) Q.caixa(0.128, 0.014, 0.01, Math.cos(k * TAU / 4) * 0.075, Math.sin(k * TAU / 4) * 0.075, ze, latao, { rz: k * TAU / 4 }); for (let k = 0; k < 15; k++) { const q = (k * 24 - 6) * GR; Q.cil(0.002, 0.011, 0.045, Math.cos(q) * 0.14, Math.sin(q) * 0.14, ze - 0.0325, latao, { rx: -Math.PI / 2, seg: 4 }); }
      }
    })));
    mq.beat = beat; mq.passoVoltas = porBatida; mq.voltasH = voltasH;
    if (t.escape === 'foliot') {
      const zv = ze - 0.075, ys = E.y; P.caixa(0.05, 0.04, -0.34 - (zv - 0.03), XM, ys + 0.76, (zv - 0.03 - 0.34) / 2, verde); P.caixa(0.05, 0.03, -0.34 - (zv - 0.03), XM, ys - 0.2, (zv - 0.03 - 0.34) / 2, verde); P.cil(0.003, 0.003, 0.1, XM, ys + 0.69, zv, aco, { seg: 4 });
      mq.foliot = P.sub(XM, ys, zv, {}, (Q) => { Q.cil(0.009, 0.009, 0.825, 0, 0.2275, 0, aco, { seg: 8 }); [[0.14, 1], [-0.14, -1]].forEach(([y, s]) => { const q = s * 50 * GR; Q.caixa(0.004, 0.03, 0.036, Math.sin(q) * 0.022, y, Math.cos(q) * 0.022, aco, { ry: q }); }); Q.caixa(0.9, 0.025, 0.025, 0, 0.45, 0, ferro); [-0.38, 0.38].forEach((x) => Q.cil(0.045, 0.045, 0.1, x, 0.3875, 0, ferro, { seg: 12 })); });
    } else {
      /* suporte da suspensão: braço em cima do poste de trás e placa que segura o eixo do escape e o da âncora */
      const zc = zp - 0.06; P.caixa(0.07, 0.05, -zP + 0.02 - zc, XM, yP + 0.095, (zc - zP + 0.02) / 2, verde); P.caixa(0.05, yP + 0.07 - (E.y - 0.05), 0.02, XM, (yP + 0.07 + E.y - 0.05) / 2, ze + 0.06, verde); const Lp = t.Lp, grav = t.escape === 'gravidade', rb = Math.min(0.3, 0.12 + Lp * 0.05);
      mq.pend = { A: grav ? 0.05 : 0.07, T: t.T, g: P.sub(XM, yP, zp, {}, (Q) => { Q.caixa(0.02, 0.07, 0.002, 0, 0.035, 0, aco); Q.cil(0.011, 0.011, Lp, 0, -Lp / 2, 0, aco, { seg: 8 }); if (grav) { Q.cil(rb * 0.5, rb * 0.5, rb * 1.6, 0, -Lp, 0, ferro, { seg: 16 }); Q.caixa(0.14, 0.05, 0.14, 0, -Lp * 0.55, 0, K.pintado(0x52525b)); } else { Q.cil(rb, rb, 0.05, 0, -Lp, 0, latao, { rx: Math.PI / 2, seg: 24 }); [-1, 1].forEach((s) => Q.torno([[0, 0.03], [rb * 0.5, 0.022], [rb * 0.98, 0]], 0, -Lp, s * 0.025, latao, { rx: s * Math.PI / 2, seg: 24 })); } Q.cil(0.025, 0.025, 0.02, 0, -Lp - rb - 0.03, 0, aco, { seg: 6 }); Q.cil(0.006, 0.006, 0.05, 0, -Lp - rb - 0.02, 0, aco, { seg: 6 }); }) };
      if (grav) mq.bracos = [1, -1].map((s) => ({ s, g: P.sub(XM + s * 0.012, yP, ze, {}, (Q) => { Q.tubo([[0, 0, 0], [s * 0.15, -0.222, 0], [s * 0.032, -0.316, 0]], 0.006, aco, { seg: 5, curvo: false }); Q.caixa(0.022, 0.022, 0.034, s * 0.158, -0.222, s * 0.018, aco); Q.cilDeitado(0.01, 0.1, 'z', 0, 0, 0.01, aco, { seg: 8 }); }) }));
      else mq.ancora = P.sub(XM, yP, 0, {}, (Q) => { const F = new T.Shape(); [[-0.013, 0.014], [0.013, 0.014], [0.083, -0.058], [0.079, -0.081], [0.066, -0.071], [0, -0.012], [-0.066, -0.071], [-0.079, -0.081], [-0.083, -0.058]].forEach(([x, y], i) => (i ? F.lineTo(x, y) : F.moveTo(x, y))); F.closePath(); Q.extrudar(F, 0.012, 0, 0, ze, aco); Q.cilDeitado(0.008, ze + 0.07 - (zp + 0.02), 'z', 0, 0, (ze + 0.07 + zp + 0.02) / 2, aco, { seg: 8 }); Q.caixa(0.01, 0.34, 0.008, 0, -0.17, zp + 0.026, aco); [-1, 1].forEach((s) => Q.caixa(0.006, 0.012, 0.045, s * 0.0155, -0.335, zp + 0.006, aco)); Q.caixa(0.037, 0.012, 0.008, 0, -0.335, zp + 0.026, aco); });   /* garfo: abraça a haste do pêndulo */
    }

    /* ─── trem das horas ─── */
    const fio = (x, y, z) => { const yb = Lo.ySino - Lo.yMec + 0.9; P.cil(0.004, 0.004, yb - y, x, (yb + y) / 2, z, aco, { seg: 4 }); };
    const y2 = YA + G.dist(96, 12, 0.0062), y3 = y2 + G.dist(64, 8, 0.0045), CI = Math.PI / 2, cont = t.meia ? 90 : 78, dC = G.dist(8, cont, 0.004), yc = YA - dC; mq.cont = cont; travessa(XH); [zP, -zP].forEach((z) => posto(XH, y3 + 0.08, z));
    const volante = (Q) => { Q.cilDeitado(0.02, 0.1, 'z', 0, 0, 0.42, ferro, { seg: 10 }); [-1, 1].forEach((s) => Q.caixa(0.19, 0.003, 0.1, s * 0.112, 0, 0.42, latao)); };
    mq.horas = [
      eixo(XH, YA, -0.42, 0.34, -1 / 8, (Q) => { tambor(Q); roda(Q, 96, 0.0062, -0.2, 0.024, CI, false, latao, 5); roda(Q, 8, 0.004, -0.4, 0.03, -CI, false, aco); for (let k = 0; k < 8; k++) { const q = (-10 + 45 * k) * GR; Q.cilDeitado(0.007, 0.045, 'z', Math.cos(q) * 0.258, Math.sin(q) * 0.258, -0.166, aco, { seg: 6 }); } }),
      eixo(XH, y2, -0.34, 0.34, 1, (Q) => { roda(Q, 12, 0.0062, -0.2, 0.034, -CI, true, aco); roda(Q, 64, 0.0045, -0.12, 0.014, CI, false, latao, 5); }),
      eixo(XH, y3, -0.34, 0.47, -8, (Q) => { roda(Q, 8, 0.0045, -0.12, 0.03, -CI, true, aco); volante(Q); }),
      { raz: 1 / cont, g: P.sub(XH, yc, 0, {}, (Q) => { roda(Q, cont, 0.004, -0.4, 0.01, CI, true, aco, 4); Q.add(discoEntalhado(T, cont, t.meia), ferro, 0, 0, -0.378); }) }];
    P.cilDeitado(0.01, 0.11, 'z', XH, yc, -0.365, aco, { seg: 8 });
    { const xl = XH + 0.31, yl = yc + 0.17; P.caixa(0.3, 0.03, 0.03, XH + 0.185, yl, -zP, verde); P.cilDeitado(0.008, 0.07, 'z', xl, yl, -0.355, aco, { seg: 6 }); const dx = -0.31 + 0.13 * Math.cos(70 * GR), dy = 0.13 * Math.sin(70 * GR) - 0.17 + 0.012, c = Math.hypot(dx, dy); mq.trava = P.sub(xl, yl, -0.378, {}, (Q) => { Q.caixa(c, 0.012, 0.008, dx / 2, dy / 2, 0, latao, { rz: Math.atan2(-dy, -dx) }); Q.caixa(0.008, 0.026, 0.008, dx, dy - 0.012, 0, latao); }); }   /* alavanca de contagem: cai no entalhe e o trem para */
    travessa(1.36); P.caixa(0.04, YA + 0.03 - ALT - 0.04, 0.04, 1.36, (YA + 0.03 + ALT + 0.04) / 2, -0.11, verde); mq.alavHoras = P.sub(1.36, YA + 0.045, -0.15, {}, (Q) => { Q.caixa(0.36, 0.022, 0.014, -0.165, 0, 0, aco); Q.cilDeitado(0.012, 0.07, 'z', 0, 0, 0.025, aco, { seg: 8 }); });
    mq.fioH = P.sub(1.2, 0, -0.15, {}, (Q) => { const yb = Lo.ySino - Lo.yMec + 0.9; Q.cil(0.004, 0.004, yb - YA - 0.045, 0, (yb + YA + 0.045) / 2, 0, aco, { seg: 4 }); });

    /* ─── trem dos quartos (Westminster) ─── */
    if (tres) {
      const q2 = YA + G.dist(96, 24, 0.0062), q3 = q2 + G.dist(64, 8, 0.0045), xl = XQ + 0.36; travessa(XQ); [zP, -zP].forEach((z) => posto(XQ, q3 + 0.08, z)); travessa(xl); [-0.3, 0.3].forEach((z) => P.caixa(0.04, q2 + 0.02 - ALT - 0.04, 0.03, xl, (q2 + 0.02 + ALT + 0.04) / 2, z, verde)); P.cilDeitado(0.008, 0.62, 'z', xl, q2, 0, aco, { seg: 6 });
      mq.quartos = [
        eixo(XQ, YA, -0.34, 0.34, 1 / 80, (Q) => { tambor(Q); roda(Q, 96, 0.0062, -0.2, 0.024, CI, false, latao, 5); }),
        eixo(XQ, q2, -0.34, 0.34, -1 / 20, (Q) => { roda(Q, 24, 0.0062, -0.2, 0.03, -CI, true, aco); roda(Q, 64, 0.0045, -0.25, 0.014, CI, false, latao, 5); Q.cilDeitado(0.1, 0.42, 'z', 0, 0, 0.07, latao, { seg: 20 }); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, b = SEQ[Math.floor(k / 4)][k % 4]; Q.caixa(0.022, 0.008, 0.012, Math.cos(a) * 0.108, Math.sin(a) * 0.108, -0.08 + 0.1 * b, aco, { rz: a }); } }),
        eixo(XQ, q3, -0.34, 0.47, 8 / 20, (Q) => { roda(Q, 8, 0.0045, -0.25, 0.03, -CI, true, aco); volante(Q); })];
      mq.alavQ = [0, 1, 2, 3].map((b) => P.sub(xl, q2, -0.08 + 0.1 * b, {}, (Q) => { Q.caixa(0.235, 0.012, 0.012, -0.125, 0, 0, aco); Q.cilDeitado(0.014, 0.02, 'z', 0, 0, 0, aco, { seg: 8 }); })); for (let b = 0; b < 4; b++) fio(xl - 0.1, q2 + 0.008, -0.08 + 0.1 * b);
    }
    /* cabos dos pesos: saem do lado do tambor que desce e passam por um furo com colar no piso */
    mq.pesosX = [XM - 0.13, XH + 0.13].concat(tres ? [XQ - 0.13] : []); mq.yTambor = YA; mq.pesosX.forEach((x) => P.torno([[0.05, 0], [0.05, 0.025], [0.02, 0.025], [0.02, 0]], x, 0, 0.04, ferro, { seg: 12 }));
    return eixos[1].y;
  }
  /** roda contadora: um entalhe no fim das batidas de cada hora (1, 1+2, 1+2+3…; com a batida da meia hora, mais um por hora) */
  const acum = (h, meia) => h * (h + 1) / 2 + (meia ? h - 1 : 0);
  function discoEntalhado(T, n, meia) {
    const s = new T.Shape(), R = 0.13, r = 0.112, w = TAU / n * 0.42, cort = []; for (let h = 1; h <= 12; h++) { cort.push(acum(h, meia)); if (meia) cort.push(acum(h, meia) + 1); }
    const angs = cort.map((c) => ((70 * GR - c / n * TAU) % TAU + TAU) % TAU).sort((a, b) => a - b); let ini = true; const pt = (a, q) => { const x = Math.cos(a) * q, y = Math.sin(a) * q; if (ini) { s.moveTo(x, y); ini = false; } else s.lineTo(x, y); };
    angs.forEach((a, i) => { pt(a - w, R); pt(a - w, r); pt(a + w, r); pt(a + w, R); const b = (i + 1 < angs.length ? angs[i + 1] : angs[0] + TAU) - w, m = Math.max(0, Math.floor((b - a - w) / 0.22)); for (let k = 1; k <= m; k++) pt(a + w + (b - a - w) * k / (m + 1), R); });
    s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }); g.translate(0, 0, -0.004); return g;
  }

  const suave = (x) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  /** quantas batidas já foram dadas desde o meio-dia/meia-noite (a roda contadora marca o lugar certo ao abrir a sala) */
  function inicial(R, h) { const t = R.L.t, ha = Math.floor(h) % 12 || 12, q = Math.floor(h * 4) % 4; R._m378 = { nH: acum(ha, t.meia) + (t.meia && h % 1 >= 0.5 ? 1 : 0), nQ: [0, 4, 12, 24][q], bH: R.batidasHora || 0, bQ: (R.batidas || 0) - (R.batidasHora || 0) }; R._m378.vH = R._m378.nH; R._m378.vQ = R._m378.nQ; return R._m378; }
  /** um quadro: h = hora do cenário, hh = hora com os saltos do tique-taque, mov = 'tic_tac' | 'continuous' */
  function passo(R, o) {
    const mq = R.mq, t = R.L.t, { h, hh, mov, dt, agora } = o; if (!mq) return; const S = R._m378 || inicial(R, h), ts = agora / 1000;
    /* o cenário no ritmo normal manda em tudo; parado, o escape segue o tempo de tela; acelerado, só o trem e os ponteiros aceleram */
    if (S.hA != null && dt > 0.001) { const v = (h - S.hA) * 3600 / dt; if (Math.abs(v) < 5000) S.v = S.v == null ? v : S.v * 0.9 + v * 0.1; } S.hA = h; const normal = S.v == null || (S.v > 0.5 && S.v < 1.6), sP = normal ? h * 3600 : ts, sT = S.v != null && S.v < 0.05 ? ts : h * 3600, giro = hh / (t.um ? 24 : 1) * TAU;
    if (mq.pend) mq.pend.g.rotation.z = mq.pend.A * Math.sin(TAU * sP / mq.pend.T);
    if (mq.beat) {
      const b = sT / mq.beat, n = Math.floor(b), x = mov === 'continuous' ? b : n - 1 + suave((b - n) * mq.beat / 0.16), volta = x * mq.passoVoltas / mq.voltasH; mq.trem.forEach((e) => { e.g.rotation.z = (volta * e.raz % 1) * TAU; });
      const an = Math.sin(TAU * sP / t.T); if (mq.ancora) mq.ancora.rotation.z = mq.pend.A * an; if (mq.foliot) mq.foliot.rotation.y = 0.6 * an; if (mq.bracos) mq.bracos.forEach((q) => { q.g.rotation.z = q.s * Math.max(0, mq.pend.A * an * q.s - 0.012); });
    }
    if (mq.catraca) { const p = Math.floor(h * 120), fr = h * 120 - p, puxa = fr * 30 < 0.35 ? Math.sin(Math.min(1, fr * 30 / 0.35) * Math.PI) : 0; mq.catraca.rotation.z = -(p - 1 + suave(fr * 30 / 0.2)) / 120 * TAU; mq.lingueta.rotation.z = 0.09 * puxa; }
    if (mq.haste) mq.haste.rotation.y = mq.beat ? mq.trem[1].g.rotation.z : mq.catraca.rotation.z; if (mq.hastesH) mq.hastesH.forEach((x) => { x.rotation.z = -giro % TAU; });
    /* horas: a máquina parte alguns segundos antes e solta o martelo na hora exata */
    const avanca = (v, n, fila, espera, vel) => { const prox = fila != null ? 1 - cl((fila - agora) / espera, 0, 1) : 0; return v + cl(n + prox - v, -1, dt * vel); };
    if (mq.horas) {
      S.n = S.nH + ((R.batidasHora || 0) - S.bH); const f = R.fila.find((b) => !b.i); S.vH = avanca(S.vH, S.n, f && f.t, 2800, 1.4); mq.horas.forEach((e) => { e.g.rotation.z = (S.vH * e.raz % 1) * TAU; }); const c = S.vH - Math.floor(S.vH + 1e-6); const al = 0.3 * (c > 0.97 ? (1 - c) / 0.03 : suave((c - 0.55) / 0.42)); mq.alavHoras.rotation.z = al; mq.fioH.position.y = -0.16 * Math.sin(al);
      const bate = !!f || agora - (R.ultimaBatida || 0) < 900; S.tr = (S.tr || 0) + cl((bate ? 1 : 0) - (S.tr || 0), -dt * 3, dt * 5); mq.trava.rotation.z = -0.07 * S.tr;
    }
    if (mq.quartos) {
      const nq = S.nQ + ((R.batidas || 0) - (R.batidasHora || 0) - S.bQ), f = R.fila.find((b) => b.i); S.vQ = avanca(S.vQ, nq, f && f.t, 750, 2.6); mq.quartos.forEach((e) => { e.g.rotation.z = (S.vQ * e.raz % 1) * TAU; });
      const k = Math.floor(S.vQ + 1e-6), c = S.vQ - k, b = SEQ[Math.floor((k % 20) / 4)][k % 4]; mq.alavQ.forEach((g, i) => { g.rotation.z = i === b ? 0.12 * suave((c - 0.5) / 0.45) : 0; });
    }
    if (mq.pesos) { const y0 = -(R.L.yMec - 2.5), yT = mq.yTambor; mq.pesos.forEach((w, i) => { const y = -0.9 + (y0 + 1) * cl(o.corda * (1 + i * 0.15), 0, 1); w.peso.position.y = y; const L = yT - y - 0.3; w.cabo.scale.y = L; w.cabo.position.y = yT - L / 2; }); }
  }
  window.MaquinaTorre378 = { montar, passo };
})();
