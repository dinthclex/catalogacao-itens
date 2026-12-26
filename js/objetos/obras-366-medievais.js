/* js/objetos/obras-366-medievais.js — [366ª, lote 9] Santa Sofia (Istambul), Catedral de Notre-Dame (Paris) e Santa Maria del Fiore com a
 * cúpula de Brunelleschi (Florença). 3 níveis de detalhe cada (js/objetos/obras-366-base.js). Medidas: nota de pesquisa 245. */
(function () {
  'use strict';
  const O = window.Obras366; if (!O) return;
  const TAU = Math.PI * 2;

  /* ═════════════ SANTA SOFIA (HAGIA SOPHIA) ═════════════
     Leste = +x (abside). Quadrado central de 31,2 m entre 4 pilares; 4 grandes arcos (pé a 25 m, topo a 40,6 m); PENDENTES (triângulos
     esféricos de raio s·√2) passam do quadrado ao círculo; cúpula de ~31 m que sobe até 55,6 m com 40 janelas na base; semicúpulas leste e
     oeste com êxedras; tímpanos norte e sul com arcadas (térreo e galeria a 12 m) e janelas; naves laterais de dois andares; nártex duplo
     a oeste; contrafortes; 4 minaretes otomanos, medalhões caligráficos, mihrab e minbar (modelo "mesquita"). */
  function hagia(Q, c, nv, mesquita) {
    const { T, K } = c, s = 15.6, yA = 25, yR = 40.6, reb = O.M(c, 'reboco'), chumbo = O.M(c, 'chumbo'), ouro = O.M(c, 'mosaicoOuro'), mar = O.pedra(c, 'marmore', nv), mCin = O.pedra(c, 'marmoreCinza', nv), seg = nv === 0 ? 48 : nv === 1 ? 24 : 12;
    const X0 = -41, X1 = 37, Z = 36.5;
    if (nv === 2) {
      Q.caixa(X1 - X0, 24, 2 * Z, (X0 + X1) / 2, 12, 0, reb, { semArred: true }); Q.cil(s + 1, s + 1, 6, 0, yR - 3, 0, reb, { seg: 12 }); O.cupula(Q, chumbo, 0, yR, 0, s + 0.8, 15, 'hemi', 12);
      [-1, 1].forEach((k) => { const g = new T.SphereGeometry(s, 8, 4, 0, Math.PI, 0, Math.PI / 2); Q.add(g, chumbo, k * s, yA, 0, { ry: k * Math.PI / 2 }); });
      if (mesquita) [[-44, -40], [-44, 40], [40, -40], [40, 40]].forEach(([x, z]) => Q.cil(1.6, 2.2, 60, x, 30, z, reb, { seg: 6 }));
      return;
    }
    /* pilares e grandes arcos */
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => Q.caixa(6.5, yA, 6.5, a * (s + 3.25), yA / 2, b * (s + 3.25), reb, { semArred: true }));
    const arco = (r0, r1, prof) => { const sh = new T.Shape(); sh.absarc(0, 0, r1, 0, Math.PI, false); sh.lineTo(-r0, 0); sh.absarc(0, 0, r0, Math.PI, 0, true); sh.lineTo(r1, 0); const g = new T.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: false, curveSegments: nv === 0 ? 24 : 12 }); g.translate(0, 0, -prof / 2); return g; };
    [-1, 1].forEach((k) => { Q.add(arco(s, s + 2.2, 6.5), reb, 0, yA, k * (s + 3.25)); Q.add(arco(s, s + 2.2, 6.5), reb, k * (s + 3.25), yA, 0, { ry: Math.PI / 2 }); });
    /* pendentes: esfera de raio s√2 recortada pelo quadrado, fora do círculo da cúpula */
    const Rp = s * Math.SQRT2, yc = yR - s, n = nv === 0 ? 28 : 14, L = [];
    for (let i = 0; i <= n; i++) { const lin = []; for (let j = 0; j <= n; j++) { const x = -s + 2 * s * i / n, z = -s + 2 * s * j / n, rr = Math.max(1e-4, Math.hypot(x, z)), k = rr < s ? s / rr : 1, xx = x * k, zz = z * k; lin.push([xx, yc + Math.sqrt(Math.max(0, Rp * Rp - xx * xx - zz * zz)), zz]); } L.push(lin); }
    Q.add(O.grade(T, L, false, () => [0, -1, 0]), nv === 0 && !mesquita ? ouro : reb, 0, 0, 0);
    /* [378ª] cobertura dos quatro cantos entre os arcos e o tambor: por cima, os pendentes eram invisíveis e via-se o salão */
    O.prisma(Q, chumbo, [[-s, -s], [-s, s], [s, s], [s, -s]], yR - 0.35, yR, [Array.from({ length: seg }, (_, i) => [Math.cos(i / seg * TAU) * (s - 0.03), Math.sin(i / seg * TAU) * (s - 0.03)])]);
    /* cúpula: tambor baixo com 40 janelas, casca interna dourada (ou reboco) e casca de chumbo por fora */
    O.anel(Q, reb, 0, yR, 0, s + 1.6, s, 2.6, seg);
    const din = new T.LatheGeometry(O.perfilCupula('hemi', s, 15, 16).map((p) => new T.Vector2(p[0], p[1])), seg); O.inverter(din); Q.add(din, mesquita ? reb : ouro, 0, yR + 2.6, 0);
    O.cupula(Q, chumbo, 0, yR + 2.6, 0, s + 1.4, 15.8, 'hemi', seg);
    if (nv === 0) for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; Q.caixa(1.1, 1.8, 0.12, Math.cos(a) * (s + 1.62), yR + 1.3, Math.sin(a) * (s + 1.62), K.vidro(0x9fb8c8, 0.5), { ry: -a + Math.PI / 2, semArred: true }); Q.caixa(1.0, 2.6, 1.0, Math.cos(a + 0.0785) * (s + 2.0), yR + 1.3, Math.sin(a + 0.0785) * (s + 2.0), reb, { ry: -a, semArred: true }); }
    if (nv === 0 && mesquita) { const cal = K.textura('hagiaCentro366', (g, w, h) => { g.fillStyle = '#d9cfb8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f3a5f'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, w * 0.45, 0, TAU); g.stroke(); g.fillStyle = '#1f3a5f'; g.font = 'bold 40px serif'; g.textAlign = 'center'; for (let i = 0; i < 8; i++) { g.save(); g.translate(w / 2, h / 2); g.rotate(i / 8 * TAU); g.fillText('ﷲ', 0, -h * 0.3); g.restore(); } g.fillStyle = '#b08d3a'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.12, 0, TAU); g.fill(); }, 512, 512); Q.add(new T.CircleGeometry(7, 32).rotateX(Math.PI / 2), cal, 0, yR + 2.6 + 15 - 0.2, 0); }
    /* semicúpulas leste e oeste (por dentro e por fora) com êxedras.
       [378ª] "partes incoerentes, faces invisíveis": as semicúpulas, as das êxedras e a da abside estavam giradas 90° — metade ficava dentro do salão e a outra
       metade era um vão a céu aberto. Agora abrem para o eixo, e a parede curva debaixo delas existe por dentro e por fora, com os arcos das êxedras e o da
       abside (a leste) ou da porta (a oeste); as paredes das êxedras e da abside também têm o lado de dentro */
    const dE = s * 0.93, aE = 0.95, dA = s + 0.5, meiaEsf = (r, w, h) => new T.SphereGeometry(r, w, h, 0, Math.PI, 0, Math.PI / 2);
    const paredeSemi = (k, r, rE, rA, fora) => {   /* cilindro de raio r do chão (ou da curva do vão) até yA */
      const vaos = [[aE, dE, rE], [-aE, dE, rE], [0, dA, rA]].map(([a, d, q]) => [a, d, q, Math.acos((r * r + d * d - q * q) / (2 * r * d))]), ang = []; const nT = nv === 0 ? 48 : 24;
      for (let i = 0; i <= nT; i++) ang.push(-Math.PI / 2 + Math.PI * i / nT); vaos.forEach(([a, , , m]) => [-m - 2e-4, -m + 2e-4, m - 2e-4, m + 2e-4].forEach((e) => ang.push(a + e))); ang.sort((p, q) => p - q);
      const L = ang.map((t) => { let yb = 0; vaos.forEach(([a, d, q]) => { const d2 = r * r + d * d - 2 * r * d * Math.cos(t - a); if (d2 < q * q) yb = Math.max(yb, 17 + Math.sqrt(q * q - d2)); }); const x = k * (s + r * Math.cos(t)), z = r * Math.sin(t); return [[x, Math.min(yb, yA - 0.05), z], [x, yA, z]]; });
      return O.grade(T, L, false, (p) => { const q = fora ? 1 : -1; return [q * (p[0] - k * s), 0, q * p[2]]; });
    };
    [-1, 1].forEach((k) => {
      const gi = meiaEsf(s, seg / 2, 10); O.inverter(gi); Q.add(gi, nv === 0 && !mesquita ? ouro : reb, k * s, yA, 0, { ry: k * Math.PI / 2 });
      Q.add(meiaEsf(s + 1.2, seg / 2, 10), chumbo, k * s, yA, 0, { ry: k * Math.PI / 2 });
      Q.add(paredeSemi(k, s, 5.8, 6.5, false), reb, 0, 0, 0); Q.add(paredeSemi(k, s + 1.2, 6.4, 7.2, true), reb, 0, 0, 0);
      [-1, 1].forEach((j) => { const a = j * aE, cx = k * (s + Math.cos(a) * dE), cz = Math.sin(a) * dE, rumo = Math.atan2(cx - k * s, cz);
        const ge = meiaEsf(5.8, 12, 6); O.inverter(ge); Q.add(ge, reb, cx, 17, cz, { ry: rumo }); Q.add(meiaEsf(6.4, 12, 6), chumbo, cx, 17, cz, { ry: rumo });
        Q.add(new T.CylinderGeometry(6.4, 6.4, 17, 12, 1, true, 0, Math.PI), reb, cx, 8.5, cz, { ry: rumo - Math.PI / 2 }); const gd = new T.CylinderGeometry(5.8, 5.8, 17, 12, 1, true, 0, Math.PI); O.inverter(gd); Q.add(gd, reb, cx, 8.5, cz, { ry: rumo - Math.PI / 2 }); });
      /* passagem entre a parede curva e a abside (leste) ou a parede da porta imperial (oeste): arco e ombreiras */
      Q.add(arco(6.5, 7.2, 2.8), reb, k * (2 * s - 0.7), 17, 0, { ry: Math.PI / 2 }); [-1, 1].forEach((j) => Q.caixa(2.8, 17, 0.7, k * (2 * s - 0.7), 8.5, j * 6.85, reb, { semArred: true }));
    });
    /* abside leste */
    const ga = meiaEsf(6.5, 12, 6); O.inverter(ga); Q.add(ga, nv === 0 && !mesquita ? ouro : reb, 2 * s + 0.5, 17, 0, { ry: Math.PI / 2 });
    Q.add(new T.CylinderGeometry(7.2, 7.2, 17, 14, 1, true, 0, Math.PI), reb, 2 * s + 0.5, 8.5, 0); { const gd = new T.CylinderGeometry(6.5, 6.5, 17, 14, 1, true, 0, Math.PI); O.inverter(gd); Q.add(gd, reb, 2 * s + 0.5, 8.5, 0); } Q.add(meiaEsf(7.2, 12, 6), chumbo, 2 * s + 0.5, 17, 0, { ry: Math.PI / 2 });
    /* tímpanos norte e sul: arcadas do térreo (5) e da galeria (7) e janelas (2 fileiras) */
    [-1, 1].forEach((k) => {
      const pts = [[-s, 0], [s, 0]]; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; pts.push([Math.cos(a) * s, yA + Math.sin(a) * s]); } pts.push([-s, 0]);
      const furos = []; for (let i = 0; i < 5; i++) furos.push(O.arcoPts(4.6, 7.2, 'redondo', 8).map(([u, v]) => [-s + 3.1 + i * (2 * s - 6.2) / 4 + u, v]));
      for (let i = 0; i < 7; i++) furos.push(O.arcoPts(3.0, 5.2, 'redondo', 8).map(([u, v]) => [-s + 2.6 + i * (2 * s - 5.2) / 6 + u, 13.2 + v]));
      for (let i = 0; i < 7; i++) furos.push(O.arcoPts(2.0, 3.0, 'redondo', 6).map(([u, v]) => [-s + 3 + i * (2 * s - 6) / 6 + u, 23 + v]));
      for (let i = 0; i < 5; i++) furos.push(O.arcoPts(1.8, 2.6, 'redondo', 6).map(([u, v]) => [-9 + i * 4.5 + u, 31 + v]));
      O.face(Q, reb, [k > 0 ? s : -s, 0, k * (s + 0.4)], [k > 0 ? -1 : 1, 0, 0], [0, 1, 0], pts.map(([u, v]) => [k > 0 ? s - u : u + s, v]).map(([u, v]) => [u, v]), furos.map((f) => f.map(([u, v]) => [k > 0 ? s - u : u + s, v])), true);
      if (nv === 0) { for (let i = 0; i < 4; i++) O.coluna(Q, K.plastico(0x2f5d4a, 0.35), -s + 3.1 + (i + 0.5) * (2 * s - 6.2) / 4, 0, k * (s + 0.4), 0.6, 6.6, { nivel: 1, matCap: mar }); for (let i = 0; i < 6; i++) O.coluna(Q, K.plastico(0x2f5d4a, 0.35), -s + 2.6 + (i + 0.5) * (2 * s - 5.2) / 6, 12.6, k * (s + 0.4), 0.4, 4.8, { nivel: 1, matCap: mar }); }
    });
    /* naves laterais (térreo + galeria), paredes externas com janelas, telhados */
    [-1, 1].forEach((k) => {
      const z0 = k * (s + 0.8), z1 = k * Z, zm = (z0 + z1) / 2, dz = Math.abs(z1 - z0);
      const furo = nv === 0 ? [[[-30, -k * 26], [-8, -k * 26], [-8, -k * 35], [-30, -k * 35]].map(([x, z]) => [x, -z * 1])] : null;
      O.prisma(Q, mCin, [[X0 + 10, z0], [X1 - 4, z0], [X1 - 4, z1], [X0 + 10, z1]].map(([x, z]) => [x, z]), 12, 12.6, furo ? furo.map((f) => f.map(([x, z]) => [x, k * Math.abs(z)])) : null);
      for (let a = 0; a < 2; a++) O.paredeVaos(Q, reb, (X0 + 10 + X1 - 4) / 2, a * 12.6, z1 - k * 0.6, 0, X1 - X0 - 14, 12, 1.2, Array.from({ length: 9 }, (_, i) => [-31 + i * 7.75, 4, 2.2, 3.2, 'redondo']));
      [[X0 + 10, 0], [X1 - 4, 0]].forEach(([x]) => Q.caixa(1.2, 24.6, dz, x, 12.3, zm, reb, { semArred: true }));
      Q.caixa(X1 - X0 - 14, 0.5, dz + 1, (X0 + 10 + X1 - 4) / 2, 25, zm, chumbo, { rx: -k * 0.18, semArred: true });
      /* contrafortes do norte e do sul, na linha dos pilares */
      [-1, 1].forEach((j) => Q.caixa(7, 30, 6, j * (s + 3.25), 15, k * (Z + 3), reb, { semArred: true }));
      if (nv === 0) { O.rampa(Q, mCin, [-30, 0, k * 33], [-12, 6, k * 33], 3, 0.4); Q.caixa(5, 0.4, 7, -9.5, 5.8, k * 30.5, mCin, { semArred: true }); O.rampa(Q, mCin, [-12, 6, k * 28], [-30, 12.3, k * 28], 3, 0.4); }
    });
    Q.caixa(X1 - X0, 0.3, 2 * Z, (X0 + X1) / 2, 0.15, 0, mar, { semArred: true });
    /* parede oeste (porta imperial) e nártex duplo com galeria em cima */
    O.paredeVaos(Q, reb, -2 * s, 0, 0, Math.PI / 2, 2 * s, yA, 1.4, [[0, 0, 4.2, 7.5, 'redondo'], [-8, 0, 2.6, 5.5, 'redondo'], [8, 0, 2.6, 5.5, 'redondo'], [0, 15, 3.2, 5, 'redondo'], [-6, 15, 2.4, 4, 'redondo'], [6, 15, 2.4, 4, 'redondo']]);
    [-2 * s - 6, -2 * s - 11].forEach((x, i) => O.paredeVaos(Q, reb, x, 0, 0, Math.PI / 2, 2 * Z - 2, 12, 1.2, Array.from({ length: 9 }, (_, j) => [-28 + j * 7, 0, i ? 3.2 : 2.6, 5, 'redondo'])));
    Q.caixa(11, 0.6, 2 * Z - 2, -2 * s - 5.5, 12.3, 0, mCin, { semArred: true }); Q.caixa(6, 12, 2 * Z - 2, -2 * s - 3, 18.3, 0, reb, { semArred: true }); Q.caixa(12, 0.5, 2 * Z, -2 * s - 5.5, 24.5, 0, chumbo, { semArred: true });
    if (!mesquita) return;
    /* minaretes otomanos (o de tijolo vermelho no sudeste, de Mehmed II), medalhões, mihrab, minbar, lustres */
    const mm = { fuste: reb, varanda: mar, topo: chumbo, ouro: K.metal(0xd4af37, 0.3) };
    [[-46, -40, 2], [-46, 40, 2], [42, -40, 1], [42, 40, 2]].forEach(([x, z, nvar], i) => O.minarete(Q, i === 3 ? Object.assign({}, mm, { fuste: O.M(c, 'tijolo') }) : mm, x, 0, z, 60, 1.9, nvar === 2 ? [0.55, 0.78] : [0.7], 'lapis', nv));
    if (nv === 0) {
      const med = K.textura('hagiaMedalhao366', (g, w, h) => { g.fillStyle = '#2e5e43'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, TAU); g.fill(); g.strokeStyle = '#d4af37'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 8, 0, TAU); g.stroke(); g.fillStyle = '#e8c96a'; for (let i = 0; i < 14; i++) { g.save(); g.translate(w / 2, h / 2); g.rotate(-0.6 + i * 0.09); g.fillRect(-4, -h * 0.28, 8, h * 0.4 * (0.4 + (i % 3) * 0.25)); g.restore(); } }, 256, 256, { transparent: true, alphaTest: 0.3 });
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => { const x = a * (s - 0.1), z = b * (s + 3.25); Q.add(new T.CircleGeometry(3.7, 32), med, x, 17, z, { ry: a > 0 ? -Math.PI / 2 : Math.PI / 2 }); });
      Q.caixa(0.8, 6, 3, 2 * s + 6.6, 3, 1.5, K.plastico(0xb79a63, 0.5), { semArred: true }); O.escada(Q, mar, 2 * s - 2, 0, 6, Math.PI / 2, 1.2, 14, 0.4, 0.45);
      Q.caixa(X1 - X0 - 20, 0.04, 2 * s, -2, 0.32, 0, O.M(c, 'tapete'), { semArred: true });
      Q.toro(10, 0.08, 0, 4.5, 0, K.metal(0x2b2b2b), { seg: 48, rx: Math.PI / 2 }); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; Q.esfera(0.18, Math.cos(a) * 10, 4.3, Math.sin(a) * 10, K.emissor(0xffe2a6, 1.2), { seg: 6, segV: 4 }); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; O.cabo(Q, K.metal(0x2b2b2b), [Math.cos(a) * 10, 4.5, Math.sin(a) * 10], [Math.cos(a) * 3, yR + 10, Math.sin(a) * 3], 0.03, 4); }
    }
  }
  O.obra('hagia-sophia366', { rotulo: 'Santa Sofia (Istambul, 537) — cúpula de 31 m a 55,6 m sobre pendentes, semicúpulas e galerias', icone: '🕌', estudo: 'hagia',
    docs: { r: 'Hagia Sophia (Justiniano; Antêmio de Trales e Isidoro de Mileto), 532–537; cúpula refeita em 562; mesquita a partir de 1453.', u: 'Entre pela porta imperial (oeste): a cúpula parece flutuar sobre a coroa de 40 janelas; os pendentes passam do quadrado ao círculo. Suba às galerias pelas rampas do canto oeste das naves laterais. Modelos: "bizantina" (mosaicos dourados) e "mesquita" (minaretes, medalhões, mihrab, minbar, tapete e lustres).' },
    modelos: {
      mesquita: { rotulo: 'Hoje — mesquita: 4 minaretes otomanos, medalhões, mihrab e minbar', w: 98, d: 92, h: 62, raio: 55, gerar: (Q, c, n) => hagia(Q, c, n, true), visitas: [['Sob a cúpula', [-22, 1.7, 0], [0, 40, 0]], ['Galeria sul', [-5, 13.9, 25], [0, 25, 0]], ['Por fora (minaretes)', [-110, 40, 70], [0, 30, 0]]] },
      bizantina: { rotulo: 'Bizantina (562) — mosaicos dourados, sem minaretes', w: 80, d: 86, h: 59, raio: 50, gerar: (Q, c, n) => hagia(Q, c, n, false), visitas: [['Sob a cúpula', [-22, 1.7, 0], [0, 40, 0]], ['Pendentes', [0, 18, 0], [12, 34, 12]]] },
    } });

  /* ═════════════ NOTRE-DAME DE PARIS ═════════════
     Oeste = −x (fachada). 128 m de comprimento, 48 de largura; nave de 12 m com abóbada a 33 m e cumeeira a 43; naves laterais duplas
     (térreo e tribunas); transepto com rosáceas de 13 m; fachada de 41 m com 3 portais, Galeria dos Reis, rosácea oeste (9,6 m), galeria
     das quimeras e 2 torres de 69 m; flecha de 96 m no cruzeiro; arcobotantes de um só lance (~15 m) na nave e na abside. Modelos:
     "restaurada" (reaberta em dezembro de 2024) e "incendio2019" (sem telhado da nave, sem flecha, abóbada furada no cruzeiro). */
  function notre(Q, c, nv, fogo) {
    const { T, K } = c, pd = O.M(c, 'pedraParis'), chumbo = O.M(c, 'chumbo'), vit = O.M(c, 'vitral'), xF = -64, xA = 50, xT = -14, hV = 33, hR = 43;
    const vaos = []; for (let x = -52; x <= 44; x += 6) if (Math.abs(x - xT) > 6) vaos.push(x);
    if (nv === 2) { Q.caixa(xA - xF + 6, 22, 40, (xF + xA) / 2, 11, 0, pd, { semArred: true }); Q.caixa(xA - xF, 18, 12, (xF + xA) / 2 + 3, 30, 0, pd, { semArred: true }); [-1, 1].forEach((k) => Q.caixa(12.5, 69, 12.5, xF + 6, 34.5, k * 14.3, pd, { semArred: true })); if (!fogo) Q.cil(0.1, 2.5, 50, xT, 43 + 25, 0, chumbo, { seg: 6 }); return; }
    /* nave central: paredes da clerestória com janelas (vitrais), arcadas, abóbada */
    [-1, 1].forEach((k) => {
      O.paredeVaos(Q, pd, (xF + 6 + xA) / 2, 0, k * 6.6, 0, xA - xF - 6, hV, 1.2, nv === 0 ? vaos.flatMap((x) => [[x - (xF + 6 + xA) / 2, 0, 4.2, 7.5, 'ogival'], [x - (xF + 6 + xA) / 2, 11.5, 3.2, 5.0, 'ogival'], [x - (xF + 6 + xA) / 2, 21, 3.4, 6.5, 'ogival']]).concat([[xT - (xF + 6 + xA) / 2, 0, 11, 30, 'ogival']])   /* [378ª] arco do cruzeiro: a nave não se abria para o transepto */  : vaos.map((x) => [x - (xF + 6 + xA) / 2, 21, 3.4, 6.5, 'ogival']));
      if (nv === 0) vaos.forEach((x) => Q.caixa(3.4, 8.4, 0.08, x, 25, k * 6.1, vit, { semArred: true }));
      Q.caixa(xA - xF - 6, 22, 0.2, (xF + 6 + xA) / 2, 11, k * 24.2, pd, { semArred: true });
      if (nv === 0) vaos.forEach((x) => { O.coluna(Q, pd, x - 3, 0, k * 6.6, 0.75, 7.2, { nivel: 1 }); O.coluna(Q, pd, x - 3, 0, k * 15.3, 0.6, 7.6, { nivel: 1 }); });
      /* naves laterais: piso da tribuna, telhados baixos, contrafortes com pináculos e arcobotantes */
      [[xF + 6, xT - 6.6], [xT + 6.6, xA]].forEach(([a, b]) => { Q.caixa(b - a, 0.5, 8.4, (a + b) / 2, 10.5, k * 11.2, pd, { semArred: true }); Q.caixa(b - a, 0.5, 19, (a + b) / 2, 21.5, k * 15.6, chumbo, { rx: k * 0.25, semArred: true }); });   /* [378ª] interrompidos no transepto (atravessavam os braços dele) */
      vaos.forEach((x) => {
        Q.caixa(2.0, 30, 3.2, x, 15, k * 25.6, pd, { semArred: true }); Q.cil(0.05, 1.1, 5, x, 32.5, k * 25.6, pd, { seg: 4 });
        const sh = new T.Shape(); sh.moveTo(0, 28.5); sh.lineTo(17.6, 31.2); sh.lineTo(17.6, 29.0); sh.quadraticCurveTo(9, 27.4, 0.9, 22.5); sh.lineTo(0, 22.5); sh.lineTo(0, 28.5);
        const g = new T.ExtrudeGeometry(sh, { depth: 1.0, bevelEnabled: false, curveSegments: nv === 0 ? 10 : 4 }); g.translate(0, 0, -0.5); g.rotateY(-Math.PI / 2);
        Q.add(g, pd, x, 0, k * 24.8, { ry: k > 0 ? Math.PI : 0 });
      });
    });
    /* abóbada (arco ogival extrudado, vista por dentro) e nervuras */
    /* [378ª] a abóbada nascia 5 m alta demais e furava o telhado (a cumeeira fica a 43 m): agora nasce a 28 m */
    const shV = new T.Shape(O.arcoPts(12, 4, 'ogival', 12).map(([u, v]) => new T.Vector2(u, v + 24)).filter((p) => p.y > 24.01).concat([new T.Vector2(-6, 24)]).reverse());
    if (!fogo || nv > 0) { const gV = new T.ExtrudeGeometry(shV, { depth: xA - xF - 6, bevelEnabled: false, curveSegments: 8 }); gV.translate(0, 0, -(xA - xF - 6) / 2); gV.rotateY(Math.PI / 2); O.inverter(gV); Q.add(gV, pd, (xF + 6 + xA) / 2, 0, 0); }
    else { [[xF + 6, xT - 6], [xT + 6, xA]].forEach(([a, b]) => { const gV = new T.ExtrudeGeometry(shV, { depth: b - a, bevelEnabled: false, curveSegments: 8 }); gV.translate(0, 0, -(b - a) / 2); gV.rotateY(Math.PI / 2); O.inverter(gV); Q.add(gV, pd, (a + b) / 2, 0, 0); }); }
    if (fogo && nv <= 1) { const fora = new T.Shape(O.arcoPts(13, 4.2, 'ogival', 12).map(([u, v]) => new T.Vector2(u, v + 24))); [[xF + 6, xT - 6], [xT + 6, xA]].forEach(([a, b]) => { const g = new T.ExtrudeGeometry(fora, { depth: b - a, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -(b - a) / 2); g.rotateY(Math.PI / 2); Q.add(g, pd, (a + b) / 2, 0, 0); });
      [-1, 1].forEach((k) => { const g = new T.ExtrudeGeometry(fora, { depth: 17, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -8.5); Q.add(g, pd, xT, 0, k * 15.6); }); }   /* [378ª] extradorso: sem o telhado, a abóbada vista de cima era invisível */
    if (nv === 0) vaos.forEach((x) => { const pts = O.arcoPts(12, 4, 'ogival', 10).filter((p) => p[1] > 0.01).map(([u, v]) => [x, v + 24, u]); for (let i = 0; i < pts.length - 1; i++) O.barra(Q, pd, pts[i], pts[i + 1], 0.45, 0.45); });
    /* telhado de chumbo da nave (inclinação ~55°) */
    if (!fogo) [-1, 1].forEach((k) => Q.caixa(xA - xF - 6, 0.5, Math.hypot(7, hR - hV), (xF + 6 + xA) / 2, (hV + hR) / 2, k * 3.4, chumbo, { rx: k * Math.atan2(hR - hV, 7), semArred: true }));
    else if (nv === 0) for (let i = 0; i < 40; i++) { const x = xT - 4 + (i % 8) * 1.2, y = hV + Math.floor(i / 8) * 2.4; O.barra(Q, K.metal(0x8a8f96), [x, hV, -8], [x, y + 10, -8], 0.08); O.barra(Q, K.metal(0x8a8f96), [x, y, -9], [x, y, 9], 0.08); }
    /* transepto (rosáceas norte e sul) */
    [-1, 1].forEach((k) => {
      Q.caixa(12, hV, 0.3, xT, hV / 2, k * 24.5, pd, { semArred: true });
      O.paredeVaos(Q, pd, xT, 0, k * 24.8, 0, 14, hV + 3, 1.6, [[0, 0, 4.2, 8.5, 'ogival'], [0, 24.8, 12.4, 0, 'circulo']]);   /* [378ª] a rosácea aparecia só como uma "lente": o furo era um semicírculo fora de centro */
      Q.caixa(4.2, 11.5, 0.08, xT, 5.75, k * 24.7, K.madeira(0x4a3018), { semArred: true });
      Q.add(new T.CircleGeometry(6.3, nv === 0 ? 32 : 12), vit, xT, 24.8, k * 24.7, { ry: k > 0 ? 0 : Math.PI });
      Q.add(new T.CircleGeometry(6.3, nv === 0 ? 32 : 12), vit, xT, 24.8, k * 24.33, { ry: k > 0 ? Math.PI : 0 });
      /* [378ª] o telhado do transepto estava com as medidas trocadas (12,2 m de comprido em vez de 24,4 m): pairava entre a nave e a rosácea. Agora encontra a nave
         nas duas águas furtadas, tem as empenas e as paredes laterais, com os arcos das naves laterais, e a abóbada dos braços */
      if (!fogo) { [-1, 1].forEach((j) => Q.caixa(Math.hypot(7, 10) + 0.4, 0.5, 24.5, xT + j * 3.45, hV + 5, k * 12.25, chumbo, { rz: -j * Math.atan2(10, 7), semArred: true }));
        const em = new T.Shape(); em.moveTo(-6.9, 0); em.lineTo(6.9, 0); em.lineTo(0, 9.9); em.lineTo(-6.9, 0); const gE = new T.ExtrudeGeometry(em, { depth: 0.7, bevelEnabled: false }); gE.translate(0, 0, -0.35); Q.add(gE, pd, xT, hV, k * 24.6); }
      [-1, 1].forEach((j) => O.paredeVaos(Q, pd, xT + j * 6.6, 0, k * 15.6, Math.PI / 2, 16.8, hV, 1.2, nv === 0 ? [[-4.1, 0, 5, 8, 'ogival'], [4.1, 0, 5, 8, 'ogival'], [k * 4.1, 11.5, 3.2, 5, 'ogival'], [0, 24.5, 3.4, 5.5, 'ogival']] : []));
      if (nv === 0) { const gT = new T.ExtrudeGeometry(shV, { depth: 17.4, bevelEnabled: false, curveSegments: 8 }); gT.translate(0, 0, -8.7); O.inverter(gT); Q.add(gT, pd, xT, 0, k * 15.6); }
    });
    /* abside (semicírculo) com arcobotantes radiantes */
    /* [378ª] a parede e o telhado da abside estavam girados 90° (a cabeceira ficava aberta); agora fecham o leste, por fora e por dentro */
    Q.add(new T.CylinderGeometry(6.6, 6.6, hV, 12, 1, true, 0, Math.PI), pd, xA, hV / 2, 0, {}); { const gi = new T.CylinderGeometry(6.2, 6.2, hV - 6, 12, 1, true, 0, Math.PI); O.inverter(gi); Q.add(gi, pd, xA, (hV - 6) / 2, 0, {}); }
    const gA = new T.SphereGeometry(6.3, 10, 6, 0, Math.PI, 0, Math.PI / 2); O.inverter(gA); Q.add(gA, pd, xA, hV - 6, 0, { ry: Math.PI / 2 });
    if (!fogo) Q.add(new T.ConeGeometry(7.2, 10, 12, 1, true, 0, Math.PI), chumbo, xA, hV + 5, 0, {});
    /* [378ª] deambulatório com as capelas: os 5 contrafortes da abside estavam isolados no pátio */
    { const sg = nv === 0 ? 20 : 10, meia = (r1, r2, h, y, mat, dentro) => { const g = new T.CylinderGeometry(r1, r2, h, sg, 1, true, 0, Math.PI); if (dentro) O.inverter(g); Q.add(g, mat, xA, y, 0, { ry: 0 }); };
      meia(22, 22, 13, 6.5, pd); meia(6.7, 22.6, 8.5, 17.1, chumbo); if (nv === 0) { meia(21.4, 21.4, 13, 6.5, pd, true); meia(6.7, 22, 8.2, 16.9, pd, true); } }
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i + 0.5) / 5 * Math.PI, px = xA + Math.cos(a) * 22, pz = Math.sin(a) * 22; Q.caixa(2.0, 28, 3, px, 14, pz, pd, { ry: -a, semArred: true }); O.barra(Q, pd, [px - Math.cos(a) * 1, 27, pz - Math.sin(a) * 1], [xA + Math.cos(a) * 7, 31, Math.sin(a) * 7], 0.9, 1.2); }
    Q.caixa(xA - xF + 6, 0.3, 48, (xF + xA) / 2 + 3, 0.15, 0, O.M(c, 'calcarioLiso'), { semArred: true });
    /* fachada oeste: portais, Galeria dos Reis, rosácea, galeria das quimeras, torres */
    const xf = xF + 3, P = (z, y, w, h, t) => [z, y, w, h, t];
    O.paredeVaos(Q, pd, xf, 0, 0, Math.PI / 2, 41, 45, 6, [P(0, 0, 7.2, 8.5, 'ogival'), P(-13.6, 0, 6.4, 7.5, 'ogival'), P(13.6, 0, 6.4, 7.5, 'ogival'), P(-13.6, 24, 4.4, 9, 'ogival'), P(13.6, 24, 4.4, 9, 'ogival')]);
    Q.add(new T.CircleGeometry(4.8, nv === 0 ? 32 : 12), vit, xF - 0.02, 28.5, 0, { ry: -Math.PI / 2 }); Q.add(new T.CircleGeometry(4.8, 24), vit, xF + 6.02, 28.5, 0, { ry: Math.PI / 2 });
    Q.add(new T.RingGeometry(4.8, 5.6, nv === 0 ? 32 : 12), pd, xF - 0.04, 28.5, 0, { ry: -Math.PI / 2 });
    if (nv === 0) {
      for (let i = 0; i < 28; i++) { const z = -19 + i * 38 / 27; Q.caixa(0.6, 3.2, 0.9, xF - 0.4, 19.4, z, K.plastico(0xb9ad94, 0.8), { semArred: true }); Q.esfera(0.38, xF - 0.4, 21.3, z, K.plastico(0xb9ad94, 0.8), { seg: 8 }); }
      Q.caixa(1.2, 0.5, 41, xF - 0.4, 17.6, 0, pd, { semArred: true }); Q.caixa(1.2, 0.5, 41, xF - 0.4, 22.0, 0, pd, { semArred: true });
      [-1, 1].forEach((k) => [0, 1, 2].forEach((j) => { const zc = k * (j === 0 ? 0 : 13.6) * (j === 2 ? 1 : 1); if (j === 2 && k > 0) return; for (let a = 0; a < 3; a++) Q.toro(3.6 + a * 0.6 - (zc ? 0.4 : 0), 0.22, xF - 0.12, 8.5 + (zc ? -1 : 0), zc, pd, { seg: 16, arco: Math.PI, ry: Math.PI / 2 }); }));
      /* [378ª] "faces invisíveis": as colunas da galeria das quimeras estavam dentro da parede; agora a galeria é aberta na frente dela, com piso e cornija */
      for (let i = 0; i < 20; i++) O.coluna(Q, pd, xF - 0.55, 36, -19 + i * 2, 0.22, 6.4, { nivel: 1 });
      Q.caixa(1.2, 0.5, 41, xF - 0.4, 35.77, 0, pd, { semArred: true }); Q.caixa(1.2, 0.6, 41, xF - 0.4, 42.84, 0, pd, { semArred: true });
    }
    [-1, 1].forEach((k) => { const zc = k * 14.3;
      O.paredeVaos(Q, pd, xF + 0.6, 45, zc, Math.PI / 2, 12.5, 24, 1.2, nv === 0 ? [[-2.6, 3, 2.2, 13, 'ogival'], [2.6, 3, 2.2, 13, 'ogival']] : []); O.paredeVaos(Q, pd, xF + 11.9, 45, zc, Math.PI / 2, 12.5, 24, 1.2, nv === 0 ? [[-2.6, 3, 2.2, 13, 'ogival'], [2.6, 3, 2.2, 13, 'ogival']] : []);
      [-1, 1].forEach((j) => O.paredeVaos(Q, pd, xF + 6.25, 45, zc + j * 5.65, 0, 11.3, 24, 1.2, nv === 0 ? [[-2.4, 3, 2.0, 13, 'ogival'], [2.4, 3, 2.0, 13, 'ogival']] : []));
      Q.caixa(12.5, 0.6, 12.5, xF + 6.25, 69 - 0.3, zc, pd, { semArred: true }); if (nv === 0) for (let i = 0; i < 4; i++) Q.cil(0.06, 0.4, 2.0, xF + 0.6 + (i % 2) * 11.3, 70, zc + (i < 2 ? -5.6 : 5.6), pd, { seg: 4 });
      if (nv === 0) Q.add(new T.BoxGeometry(11, 0.08, 11), K.plastico(0x5a5a5a), xF + 6.25, 66, zc);
    });
    /* flecha de Viollet-le-Duc (refeita em 2024) */
    if (!fogo) { Q.cil(3.4, 3.8, 12, xT, hR + 4, 0, chumbo, { seg: 8 }); Q.cil(0.12, 3.0, 41, xT, hR + 10 + 20.5, 0, chumbo, { seg: 8 }); if (nv === 0) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; Q.cil(0.05, 0.5, 8, xT + Math.cos(a) * 3.6, hR + 12, Math.sin(a) * 3.6, chumbo, { seg: 4 }); } Q.cil(0.05, 0.09, 2.6, xT, 95.1, 0, chumbo, { seg: 6 }); Q.caixa(1.2, 0.1, 0.1, xT, 95.2, 0, chumbo, { semArred: true }); Q.esfera(0.32, xT, 96.5, 0, K.metal(0xb07a3a, 0.4), { seg: 8, sx: 1.5 }); } }   /* haste, cruz e galo ([378ª]: o galo pairava 2 m acima da ponta) */
  }
  O.obra('notre-dame366', { rotulo: 'Catedral de Notre-Dame de Paris — 128 m, abóbada a 33 m, torres de 69 m, arcobotantes e flecha', icone: '⛪', estudo: 'notre',
    docs: { r: 'Notre-Dame de Paris (1163–1345): abóbadas de nervuras, arcobotantes, rosáceas. Incêndio em 15/04/2019; reaberta em dezembro de 2024.', u: 'Entre pelo portal central (oeste): nave com abóbada ogival a 33 m, vitrais da clerestória e as rosáceas do transepto. Por fora, os arcobotantes de um só lance. Modelos: restaurada (2024) e o incêndio de 2019.' },
    modelos: {
      restaurada: { rotulo: 'Restaurada (reaberta em dezembro de 2024) — telhado e flecha refeitos', w: 128, d: 54, h: 97, raio: 70, gerar: (Q, c, n) => notre(Q, c, n, false), visitas: [['Nave (para o altar)', [-52, 1.7, 0], [30, 14, 0]], ['Rosácea norte', [-14, 12, 8], [-14, 24, 24.5]], ['Fachada oeste', [-130, 25, 0], [-64, 35, 0]], ['Arcobotantes', [0, 30, 60], [0, 25, 20]]] },
      incendio2019: { rotulo: 'Depois do incêndio de 2019 — sem telhado da nave e sem flecha, andaimes', w: 128, d: 54, h: 70, raio: 70, gerar: (Q, c, n) => notre(Q, c, n, true), visitas: [['Cruzeiro (abóbada furada)', [-30, 1.7, 0], [-14, 34, 0]], ['De cima', [-40, 80, 50], [0, 30, 0]]] },
    } });

  /* ═════════════ SANTA MARIA DEL FIORE E A CÚPULA DE BRUNELLESCHI ═════════════
     Cúpula octogonal de "quinto agudo" (vão de ~45,5 m nos cantos por dentro, 54 m por fora), casca DUPLA, 8 nervuras de mármore branco,
     telhas vermelhas; tambor com 8 óculos a 42–55 m; lanterna até 114,5 m (bola e cruz); nave de 3 vãos com mármore policromo (branco de
     Carrara, verde de Prato, rosa da Maremma); 3 tribunas com meias-cúpulas; campanário de Giotto (84,7 m, 14,45 m de lado); batistério
     octogonal à frente. Dentro: o Juízo Final (Vasari e Zuccari) na casca interna e a galeria do tambor. Leste = +x (cúpula em x = 0). */
  function cupulaOct(T, Rc, y0, rho, rTopo, n) {
    const L = [], dy = Math.sqrt(rho * rho - (rTopo + rho - Rc) ** 2);
    for (let j = 0; j <= n; j++) { const y = dy * j / n, xr = Math.sqrt(Math.max(0, rho * rho - y * y)) - (rho - Rc), lin = []; for (let k = 0; k < 8; k++) { const a0 = (k + 0.5) / 8 * TAU, a1 = (k + 1.5) / 8 * TAU; for (let m = 0; m < 4; m++) { const t = m / 4, x = Math.cos(a0) * (1 - t) + Math.cos(a1) * t, z = Math.sin(a0) * (1 - t) + Math.sin(a1) * t; lin.push([x * xr, y0 + y, z * xr]); } } L.push(lin); }
    return { L, topo: y0 + dy };
  }
  function florenca(Q, c, nv) {
    const { T, K } = c, poli = O.M(c, 'marmorePolicromo'), telha = O.M(c, 'telhaVermelha'), mar = O.pedra(c, 'marmore', nv), fre = O.M(c, 'afresco'), yD = 55, n = nv === 0 ? 18 : nv === 1 ? 9 : 5;
    /* tambor octogonal com óculos */
    const oct = (r) => O.poligono(8, r / Math.cos(Math.PI / 8), Math.PI / 8 * 0 + Math.PI / 8);
    O.prisma(Q, poli, oct(25), 0, yD, [oct(20.75)]);
    for (let k = 0; k < 8; k++) { const a = (k + 1) / 8 * TAU, cx = Math.cos(a) * 25.05, cz = Math.sin(a) * 25.05; Q.add(new T.CircleGeometry(2.3, 16), K.vidro(0x2b3640, 0.9), cx, 48.5, cz, { ry: -a + Math.PI / 2 }); Q.add(new T.RingGeometry(2.3, 3.0, 16), mar, cx * 1.001, 48.5, cz * 1.001, { ry: -a + Math.PI / 2 }); }
    /* casca externa (telhas) e interna (afresco do Juízo Final) */
    const ext = cupulaOct(T, 27, yD, 0.75 * 54, 3.2, n), int = cupulaOct(T, 22.75, yD, 0.75 * 45.5, 3.0, n);
    Q.add(O.grade(T, ext.L, true, (p) => [p[0], 0.4, p[2]]), telha, 0, 0, 0);
    if (nv <= 1) Q.add(O.grade(T, int.L, true, (p) => [-p[0], -0.4, -p[2]]), fre, 0, 0, 0);
    if (nv <= 1) for (let k = 0; k < 8; k++) { const pts = ext.L.map((lin) => { const p = lin[k * 4]; return [p[0] * 1.012, p[1] + 0.25, p[2] * 1.012]; }); for (let i = 0; i < pts.length - 1; i++) O.barra(Q, mar, pts[i], pts[i + 1], nv === 0 ? 1.6 : 1.2, 0.8); }
    if (nv === 0) { /* galeria interna no pé da cúpula e o anel do óculo */ O.anel(Q, mar, 0, yD - 0.3, 0, 21.6, 19.6, 0.4, 48); Q.torno([[19.6, 0], [19.6, 1.1]], 0, yD + 0.1, 0, K.metal(0x2b2b2b), { seg: 48 }); }
    /* lanterna */
    const yL = ext.topo; O.prisma(Q, mar, O.poligono(8, 5.4, Math.PI / 8), yL, yL + 1.2); O.prisma(Q, mar, O.poligono(8, 3.9, Math.PI / 8), yL + 1.2, yL + 11);
    if (nv <= 1) for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; Q.caixa(1.0, 9.8, 2.4, Math.cos(a) * 4.9, yL + 6.1, Math.sin(a) * 4.9, mar, { ry: -a, semArred: true }); }
    Q.cil(0.25, 3.6, 7.5, 0, yL + 11 + 3.75, 0, mar, { seg: 8 }); Q.esfera(1.2, 0, yL + 19.5, 0, K.metal(0xc9a23a, 0.3), { seg: 12 }); Q.caixa(0.25, 2.6, 0.25, 0, yL + 21.9, 0, K.metal(0xc9a23a, 0.3), { semArred: true }); Q.caixa(1.4, 0.25, 0.25, 0, yL + 22.6, 0, K.metal(0xc9a23a, 0.3), { semArred: true });
    if (nv === 0) { O.anel(Q, mar, 0, yL, 0, 7.4, 5.4, 0.3, 24); Q.torno([[7.4, 0], [7.4, 1.0]], 0, yL + 0.3, 0, K.metal(0x2b2b2b), { seg: 24 }); }
    /* tribunas (N, S, L) com meias-cúpulas */
    [[0, -1], [0, 1], [1, 0]].forEach(([dx, dz]) => { const cx = dx * 33, cz = dz * 33, ry = Math.atan2(dx, dz); O.prisma(Q, poli, O.poligono(10, 12, 0).map(([x, z]) => [cx + x, cz + z]), 0, 30); const g = new T.SphereGeometry(12.6, nv === 0 ? 16 : 8, 6, 0, TAU, 0, Math.PI / 2); g.scale(1, 0.55, 1); Q.add(g, telha, cx, 30, cz); void ry; });
    /* nave e fachada */
    const xN0 = -104, xN1 = -21;
    Q.caixa(xN1 - xN0, 44, 20, (xN0 + xN1) / 2, 22, 0, poli, { semArred: true }); [-1, 1].forEach((k) => Q.caixa(xN1 - xN0, 24, 9.5, (xN0 + xN1) / 2, 12, k * 14.6, poli, { semArred: true }));
    [-1, 1].forEach((k) => { Q.caixa(xN1 - xN0, 0.5, Math.hypot(10, 6), (xN0 + xN1) / 2, 47, k * 5, telha, { rx: k * Math.atan2(6, 10), semArred: true }); Q.caixa(xN1 - xN0, 0.4, 10.5, (xN0 + xN1) / 2, 24.8, k * 14.8, telha, { rx: k * 0.25, semArred: true }); });
    Q.caixa(3, 52, 40, xN0 - 1.5, 26, 0, poli, { semArred: true });
    Q.add(new T.CircleGeometry(3.6, 24), O.M(c, 'vitral'), xN0 - 3.02, 36, 0, { ry: -Math.PI / 2 }); [0, -11, 11].forEach((z, i) => Q.caixa(0.4, i ? 6.5 : 9, i ? 3.2 : 4.6, xN0 - 3.1, i ? 3.25 : 4.5, z, K.madeira(0x5a3a1e), { semArred: true }));
    O.face(Q, poli, [xN0 - 3.01, 52, 20], [0, 0, -1], [0, 1, 0], [[0, 0], [40, 0], [20, 7]]);
    if (nv === 0) { const pisoN = O.M(c, 'pisoMarmore'); Q.caixa(xN1 - xN0, 0.3, 38, (xN0 + xN1) / 2, 0.15, 0, pisoN, { semArred: true }); Q.cil(20.6, 20.6, 0.3, 0, 0.15, 0, pisoN, { seg: 8 }); }
    /* campanário de Giotto */
    const cx = -92, cz = -28, la = 14.45, H = 84.7;
    if (nv === 0) { Q.caixa(la, 55, la, cx, 27.5, cz, poli, { semArred: true }); [0, 1].forEach((i) => { const y0 = 55 + i * 15; [[0, la / 2, 0], [0, -la / 2, 0], [la / 2, 0, Math.PI / 2], [-la / 2, 0, Math.PI / 2]].forEach(([u, v, r]) => O.paredeVaos(Q, poli, cx + u, y0, cz + v, r, la, 15, 1.2, i ? [[0, 1.5, 6.0, 9.5, 'ogival']] : [[-3.1, 2, 2.2, 8, 'ogival'], [3.1, 2, 2.2, 8, 'ogival']])); }); Q.caixa(la + 1.6, 1.2, la + 1.6, cx, H - 0.6, cz, poli, { semArred: true }); Q.caixa(la - 1.16, 0.4, la - 1.16, cx, 70, cz, mar, { semArred: true }); }   /* [378ª] o piso do último andar vai de parede a parede (sobravam 84 cm de vão em volta) */
    else Q.caixa(la, H, la, cx, H / 2, cz, poli, { semArred: true });
    /* batistério octogonal */
    O.prisma(Q, poli, O.poligono(8, 13.9, Math.PI / 8).map(([x, z]) => [x - 140, z]), 0, 27); Q.add(new T.ConeGeometry(14.2, 7, 8, 1, false, Math.PI / 8), O.M(c, 'chumbo'), -140, 30.5, 0); Q.cil(1.2, 1.6, 4, -140, 36, 0, mar, { seg: 8 });
  }
  O.obra('duomo-florenca366', { rotulo: 'Santa Maria del Fiore (Florença) — cúpula de Brunelleschi (1420–1436), lanterna a 114,5 m, campanário e batistério', icone: '⛪', estudo: 'florenca',
    docs: { r: 'Catedral de Florença e a cúpula octogonal de Filippo Brunelleschi, construída sem cimbre (tijolos em espinha de peixe, casca dupla, anéis).', u: 'Entre pela fachada (oeste) e olhe para cima no cruzeiro: o Juízo Final na casca interna. 🎥 no painel: galeria no pé da cúpula e o terraço da lanterna.' },
    modelos: { atual: { rotulo: 'Catedral com a cúpula, o campanário de Giotto e o batistério', w: 196, d: 92, h: 115, raio: 100, gerar: florenca,
      visitas: [['Sob a cúpula', [-14, 1.7, 0], [0, 80, 0]], ['Galeria da cúpula', [-20.3, 56.7, 0], [10, 70, 0]], ['Terraço da lanterna', [-6.7, 93.9, 0.5], [-90, 60, -28]], ['Vista da praça', [-185, 30, 50], [-40, 50, 0]]] } } });

  window.ObrasMedievais366 = { cupulaOct };
})();
