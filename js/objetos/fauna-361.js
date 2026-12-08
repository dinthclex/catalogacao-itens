/* js/objetos/fauna-361.js — [361ª, lote G] FAUNA E FLORA: ANIMAIS (FILHOTE E ADULTO, COM VIDA PRÓPRIA), AVES, INSETOS, ARANHAS E TEIAS, FLORES
 * (window.Fauna361).
 *
 * Pedido (verbatim, trechos): "as aves [...] Devem voar, ir próximo de janelas, árvores, ter rotina própria simples. Pombo, águia, rolinha,
 * garça, ganso, coruja, morcego e outros pássaros." · "os insetos [...] Devem ter sistemática de rotina própria." · "aracnídeos [...] aranhas
 * com teias. Deve haver um objeto teia no catálogo de objetos. Deve-se poder definir alguns formatos de teia e os pontos onde vai se fixar na
 * estrutura em que for colocada." · "fauna e flora [...] Avestruz, leão, lhama, búfalo, cavalo, zebra, girafa, ovelha, cabrito, hipopótamo,
 * tigre, jamanta, rato, hamster, cachorro, gato, cobra, escorpião, flores [...] modelos simples que preservem as características de cada um.
 * Cada um deve ser um objeto individual no catálogo com sistemática e configurações próprias [...] versão filhote e adulto de cada ser vivo.
 * Os animais devem ter vida própria em seu habitat, poder andar, correr, brincar com borboletas. Tendo vários filhotes, devem brincar entre
 * eles. Entre os adultos, também."
 *
 * COMO É FEITO
 *  • Modelos procedurais "low poly" (sem arquivos externos — o app é offline): corpo, pescoço, cabeça, pernas, cauda e detalhes de cada
 *    espécie (juba, listras, manchas, chifres, ossicones, tromba, lã, crina…) em primitivas do ObjDet; ~1–4 mil triângulos por animal.
 *    Filhote: proporções de filhote (cabeça maior; nos herbívoros, pernas proporcionalmente longas) — um modelo "filhote" e um "adulto"
 *    para cada espécie no catálogo.
 *  • VIDA PRÓPRIA (comportamentos de direção à la Reynolds: vagar, perseguir, fugir): cada animal tem uma "casa" (onde foi posto) e um raio
 *    de habitat; alterna parado (pastando, olhando em volta), andando, correndo; filhotes brincam de pega-pega entre si e saltitam; adultos
 *    às vezes andam juntos; o modo "brincar com borboletas" solta borboletas em volta e o animal corre atrás delas. Pernas, cauda e pescoço
 *    animados. Só os animais a ≤ 60 m da câmera se mexem; a ≤ 25 m, pernas e cauda.
 *  • AVES: voam entre poleiros reais do mapa — peitoris das JANELAS e copas das ÁRVORES (qualquer objeto de árvore) num raio de 40 m —,
 *    pousam, bicam o chão, planam; coruja e morcego só à noite (de dia ficam pousados); ganso, garça e galinha andam mais do que voam;
 *    filhotes ficam no chão perto do lugar.
 *  • INSETOS (em grupo, campo Quantidade): borboletas, abelhas (vão às FLORES do mapa e voltam), libélulas, moscas, joaninhas, besouros,
 *    grilos, louva-a-deus, formigas (trilha no chão) e vaga-lumes (piscam à noite). Filhote = lagarta / ninfa / larva.
 *  • ARANHAS e TEIA: teia orbicular, de funil, em lençol, triangular e irregular, presa a PONTOS DE FIXAÇÃO editáveis (lista no painel e
 *    "📌 Prender nas superfícies" no 3D, que procura paredes/objetos em volta); a aranha posta perto de uma teia vai ao centro dela.
 *  • FLORES: girassol, rosa, margarida, tulipa, orquídea, lírio, hibisco, lavanda e canteiro misto — balançam com a brisa.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, D2R = Math.PI / 180, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const OD = () => window.ObjDet, hexCss = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const semente = (id) => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; };

  /* ══════════════ QUADRÚPEDES ══════════════
     [id, nome, corpo L, altura da cernelha Hs, cor, cor 2, pescoço [comprimento, ângulo°], raio da cabeça, focinho, cauda, orelhas, meia-altura do corpo (× Hs), filhote (escala), herbívoro, extras] */
  const QUA = [
    ['leao', 'Leão', 1.9, 1.0, 0xc8a165, 0xe8d3a8, [0.35, 30], 0.2, 0.14, 0.9, 'redonda', 0.25, 0.35, false, { juba: 0x6b4a2a, tufo: 0x3a2a1a }],
    ['tigre', 'Tigre', 2.0, 1.0, 0xd9822b, 0xf5f0e6, [0.3, 25], 0.19, 0.13, 0.95, 'redonda', 0.24, 0.35, false, { listras: 0x1a1410 }],
    ['cavalo', 'Cavalo', 1.8, 1.55, 0x7a4a2a, 0x5a3520, [0.8, 55], 0.15, 0.42, 0.7, 'pontuda', 0.2, 0.55, true, { crina: 0x2a1a10 }],
    ['zebra', 'Zebra', 1.6, 1.35, 0xf0f0ea, 0x111111, [0.7, 55], 0.14, 0.38, 0.5, 'pontuda', 0.21, 0.55, true, { listras: 0x111111, crina: 0x111111 }],
    ['girafa', 'Girafa', 1.9, 3.0, 0xe3b66b, 0x8a5524, [2.0, 68], 0.15, 0.38, 0.9, 'pontuda', 0.12, 0.4, true, { manchas: 0x8a5524, ossicones: 1 }],
    ['lhama', 'Lhama', 1.3, 1.1, 0xe8dcc6, 0xc8b49a, [0.75, 80], 0.11, 0.17, 0.25, 'longa', 0.27, 0.45, true, { la: 0xefe5d0 }],
    ['bufalo', 'Búfalo', 2.6, 1.5, 0x2a2522, 0x3a3430, [0.35, 15], 0.28, 0.25, 0.6, 'caida', 0.3, 0.35, true, { chifres: 'bufalo' }],
    ['hipopotamo', 'Hipopótamo', 3.2, 1.4, 0x7a6a72, 0xd8a6a0, [0.25, 10], 0.42, 0.32, 0.35, 'pequena', 0.42, 0.2, true, {}],
    ['ovelha', 'Ovelha', 1.1, 0.75, 0xf2efe6, 0x2a2522, [0.25, 40], 0.11, 0.12, 0.12, 'caida', 0.33, 0.4, true, { la: 0xf4f1e8, caraEscura: 1 }],
    ['cabrito', 'Cabrito (cabra)', 1.0, 0.7, 0xd8c8b0, 0x6b4a2a, [0.3, 50], 0.1, 0.14, 0.12, 'caida', 0.26, 0.4, true, { chifres: 'cabra', barbicha: 1 }],
    ['cachorro', 'Cachorro', 0.75, 0.55, 0xb07a45, 0xeedcc0, [0.2, 40], 0.1, 0.11, 0.35, 'caida', 0.27, 0.35, false, {}],
    ['gato', 'Gato', 0.45, 0.26, 0x8a8a8a, 0xeeeeee, [0.08, 30], 0.07, 0.035, 0.32, 'pontuda', 0.3, 0.3, false, { listras: 0x4a4a4a }],
    ['rato', 'Rato', 0.18, 0.05, 0x8a8078, 0xd8d0c8, [0.02, 10], 0.028, 0.03, 0.18, 'grande', 0.55, 0.3, false, {}],
    ['hamster', 'Hamster', 0.12, 0.055, 0xd8a060, 0xf6efe0, [0.01, 10], 0.038, 0.012, 0, 'redonda', 0.7, 0.3, false, {}],
    ['coelho', 'Coelho', 0.4, 0.25, 0xa08a70, 0xf0e8dc, [0.04, 40], 0.065, 0.035, 0.05, 'coelho', 0.42, 0.3, true, {}],
    ['vaca', 'Vaca', 2.2, 1.4, 0xf4f4f0, 0x1a1a1a, [0.4, 20], 0.21, 0.25, 0.8, 'caida', 0.28, 0.35, true, { manchas: 0x1a1a1a, chifres: 'curto' }],
    ['elefante', 'Elefante', 3.2, 2.8, 0x8a8a8a, 0x7a7a7a, [0.15, 5], 0.55, 0, 0.9, 'elefante', 0.3, 0.33, true, { tromba: 1, presas: 1 }],
  ];
  const QV = {}; QUA.forEach((a) => { QV[a[0]] = { id: a[0], nome: a[1], L: a[2], Hs: a[3], cor: a[4], cor2: a[5], pesc: a[6], cab: a[7], foc: a[8], cauda: a[9], orelha: a[10], ry: a[11], fil: a[12], herb: a[13], ex: a[14] }; });
  function texPelagem(c, s) {
    const ex = s.ex; if (!ex.listras && !ex.manchas) return null;
    return c.K.textura('pel361' + s.id, (g, w, h) => { const r = rnd(semente(s.id)); g.fillStyle = hexCss(s.cor); g.fillRect(0, 0, w, h);
      if (s.id === 'tigre') { g.fillStyle = hexCss(s.cor2); g.fillRect(0, h * 0.62, w, h * 0.38); }
      if (ex.listras) { const n = s.id === 'zebra' ? 34 : s.id === 'tigre' ? 26 : 20; g.fillStyle = hexCss(ex.listras); for (let i = 0; i < n; i++) { const x0 = i / n * w + r() * 4; g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= h * (s.id === 'zebra' ? 1 : 0.7); y += 8) g.lineTo(x0 + Math.sin(y * 0.05 + i) * 4, y); for (let y = h * (s.id === 'zebra' ? 1 : 0.7); y >= 0; y -= 8) g.lineTo(x0 + Math.sin(y * 0.05 + i) * 4 + (s.id === 'zebra' ? w / n * 0.45 : w / n * 0.25) * (0.5 + 0.5 * Math.sin(y / h * 3)), y); g.fill(); } }
      if (ex.manchas) { const girafa = s.id === 'girafa'; if (girafa) { g.fillStyle = hexCss(s.cor); g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 22) for (let x = (y / 22 % 2) * 11; x < w; x += 22) { g.fillStyle = hexCss(ex.manchas); g.beginPath(); const n = 6, rr = 9 + r() * 2; for (let k = 0; k < n; k++) { const a = k / n * TAU + r() * 0.3; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } }
        else for (let i = 0; i < 9; i++) { g.fillStyle = hexCss(ex.manchas); g.beginPath(); g.ellipse(r() * w, r() * h * 0.8, 12 + r() * 22, 10 + r() * 16, r() * 3, 0, TAU); g.fill(); } }
    }, 256, 128, { roughness: 0.85 });
  }
  function quadrupede(P, c, s, fil) {
    const { K, T, W, H } = c, f = W / (s.L * 1.25 + s.cab * 2.2 + Math.max(0, Math.cos(s.pesc[1] * D2R)) * s.pesc[0]) || 1;   /* escala pela largura da Forma */
    const L = s.L * f, Hs = (fil ? H / (1 + s.pesc[0] / s.Hs * Math.sin(s.pesc[1] * D2R) * 0.9 + 0.25) : H / (1 + s.pesc[0] / s.Hs * Math.sin(s.pesc[1] * D2R) * 0.9 + 0.25)), ry = Hs * s.ry * (fil ? 1.05 : 1), rz = ry * 0.85;
    const cab = s.cab * f * (fil ? 1.35 : 1), foc = s.foc * f * (fil ? 0.85 : 1), pernaR = Math.max(0.006, Hs * (s.id === 'elefante' || s.id === 'hipopotamo' ? 0.1 : s.id === 'girafa' ? 0.025 : 0.045));
    const m = texPelagem(c, s) || K.plastico(s.cor, 0.85), m2 = K.plastico(s.cor2, 0.85), olho = K.plastico(0x111111, 0.2), casco = K.plastico(0x2a2420, 0.6);
    const by = Hs - ry * 0.35, xc = 0;
    if (s.ex.la) { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; P.esfera(1, xc + Math.cos(a) * L * 0.32, by + Math.sin(a * 2) * ry * 0.3, Math.sin(a) * rz * 0.55, K.plastico(s.ex.la, 0.95), { seg: 8, segV: 6, sx: ry * 0.65, sy: ry * 0.75, sz: ry * 0.65 }); } }
    P.esfera(1, xc, by, 0, m, { seg: 20, segV: 12, sx: L / 2, sy: ry, sz: rz });
    if (s.ex.manchas && s.id === 'vaca') P.esfera(1, -L * 0.05, by - ry * 0.85, 0, K.plastico(0xf2b8b8), { seg: 10, segV: 6, sx: L * 0.1, sy: ry * 0.25, sz: rz * 0.35 });   /* úbere */
    /* pernas: articulam no quadril/ombro (eixo z) */
    const hy = by - ry * 0.55, pl = hy;
    [[1, 1, 0], [1, -1, Math.PI], [-1, 1, Math.PI], [-1, -1, 0]].forEach(([sx, sz, fase]) => {
      const g = P.sub(sx * L * 0.33, hy, sz * rz * 0.55, {}, (Q) => { Q.cil(pernaR * 1.15, pernaR, pl * 0.55, 0, -pl * 0.275, 0, sx > 0 ? m : m, { seg: 8 }); Q.cil(pernaR, pernaR * 0.8, pl * 0.47, 0, -pl * 0.765, 0, s.ex.listras && s.id === 'zebra' ? K.plastico(0xdddddd) : m, { seg: 8 }); Q.cil(pernaR * 1.05, pernaR * 1.15, pl * 0.06, 0, -pl * 0.97, s.herb ? 0 : 0, s.herb ? casco : m, { seg: 8 }); });
      g.userData.perna361 = { fase };
    });
    /* pescoço + cabeça (gira no ombro: pastar) */
    const nb = [L * 0.4, by + ry * 0.35], na = s.pesc[1] * D2R, nl = s.pesc[0] * f * (fil ? 0.85 : 1);
    const pesc = P.sub(nb[0], nb[1], 0, {}, (Q) => {
      const hx = Math.cos(na) * nl, hy2 = Math.sin(na) * nl;
      if (nl > 0.02) Q.tubo([[0, 0, 0], [hx * 0.5, hy2 * 0.5, 0], [hx, hy2, 0]], Math.max(cab * 0.55, ry * 0.4) * (s.id === 'girafa' ? 0.5 : 1), m, { seg: 10 });
      Q.esfera(cab, hx, hy2, 0, m, { seg: 14, segV: 10, sx: 1.15, sy: 1, sz: 0.95 });
      if (foc > 0) Q.esfera(1, hx + cab * 0.8 + foc * 0.45, hy2 - cab * (s.herb ? 0.25 : 0.15), 0, s.ex.caraEscura ? K.plastico(0x2a2522) : (s.id === 'leao' || s.id === 'tigre' ? m2 : m), { seg: 10, segV: 8, sx: foc * 0.7, sy: cab * 0.55, sz: cab * 0.6 });
      Q.esfera(1, hx + cab * 0.8 + foc * 1.05, hy2 - cab * 0.2, 0, K.plastico(0x2a2020), { seg: 8, segV: 6, sx: cab * 0.12, sy: cab * 0.12, sz: cab * 0.22 });   /* nariz */
      [-1, 1].forEach((k) => { Q.esfera(cab * 0.13, hx + cab * 0.55, hy2 + cab * 0.3, k * cab * 0.62, olho, { seg: 8, segV: 6 });
        const o = s.orelha, ex = hx - cab * 0.1, ey = hy2 + cab * 0.85;
        if (o === 'pontuda') Q.cil(0, cab * 0.22, cab * 0.55, ex, ey, k * cab * 0.45, m, { seg: 6, rx: k * 0.3 });
        else if (o === 'redonda' || o === 'pequena') Q.esfera(cab * (o === 'pequena' ? 0.15 : 0.25), ex, ey - cab * 0.1, k * cab * 0.6, m, { seg: 8, segV: 6, sx: 0.5 });
        else if (o === 'caida') Q.esfera(1, ex, hy2 + cab * 0.2, k * cab * 1.0, m, { seg: 8, segV: 6, sx: cab * 0.15, sy: cab * 0.45, sz: cab * 0.25, rx: k * 0.5 });
        else if (o === 'longa') Q.cil(cab * 0.05, cab * 0.16, cab * 1.0, ex, ey + cab * 0.25, k * cab * 0.4, m, { seg: 6, rx: k * 0.15 });
        else if (o === 'coelho') Q.esfera(1, ex - cab * 0.2, ey + cab * 0.8, k * cab * 0.3, m, { seg: 8, segV: 6, sx: cab * 0.2, sy: cab * 1.1, sz: cab * 0.12, rx: k * 0.1 });
        else if (o === 'grande') Q.esfera(cab * 0.5, ex, ey, k * cab * 0.7, m2, { seg: 10, segV: 6, sx: 0.25 });
        else if (o === 'elefante') Q.esfera(1, hx - cab * 0.3, hy2 + cab * 0.05, k * cab * 0.95, m, { seg: 12, segV: 8, sx: cab * 0.1, sy: cab * 0.85, sz: cab * 0.7 }); });
      if (s.ex.juba && !fil) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; Q.esfera(cab * 0.45, hx - cab * 0.35, hy2 + Math.sin(a) * cab * 0.95, Math.cos(a) * cab * 0.95, K.plastico(s.ex.juba, 0.95), { seg: 7, segV: 5 }); }
      if (s.ex.crina && nl > 0.05) for (let i = 0; i < 8; i++) { const u = i / 8; Q.caixa(cab * 0.25, cab * (s.id === 'zebra' ? 0.55 : 0.4), cab * 0.12, hx * u - Math.sin(na) * cab * 0.45, hy2 * u + Math.cos(na) * cab * 0.45, 0, K.plastico(s.ex.crina), { rz: na - Math.PI / 2 }); }
      if (s.ex.ossicones) [-1, 1].forEach((k) => { Q.cil(cab * 0.08, cab * 0.08, cab * 0.6, hx - cab * 0.2, hy2 + cab * 1.1, k * cab * 0.3, m2, { seg: 6 }); Q.esfera(cab * 0.12, hx - cab * 0.2, hy2 + cab * 1.42, k * cab * 0.3, K.plastico(0x2a2020), { seg: 6, segV: 4 }); });
      if (s.ex.chifres && !fil) [-1, 1].forEach((k) => { const ch = K.plastico(0x3a3530, 0.5);
        if (s.ex.chifres === 'bufalo') Q.tubo([[hx - cab * 0.1, hy2 + cab * 0.7, k * cab * 0.3], [hx - cab * 0.2, hy2 + cab * 0.6, k * cab * 1.3], [hx + cab * 0.1, hy2 + cab * 1.2, k * cab * 1.6]], cab * 0.12, ch, { curvo: true, seg: 6 });
        else if (s.ex.chifres === 'cabra') Q.tubo([[hx, hy2 + cab * 0.8, k * cab * 0.25], [hx - cab * 0.6, hy2 + cab * 1.5, k * cab * 0.35], [hx - cab * 1.3, hy2 + cab * 1.3, k * cab * 0.4]], cab * 0.1, ch, { curvo: true, seg: 6 });
        else Q.cil(cab * 0.04, cab * 0.1, cab * 0.4, hx - cab * 0.1, hy2 + cab * 0.85, k * cab * 0.55, K.plastico(0xe8e0d0), { rx: k * 0.6, seg: 6 }); });
      if (s.ex.barbicha) Q.cil(cab * 0.02, cab * 0.1, cab * 0.4, hx + cab * 0.9, hy2 - cab * 0.75, 0, K.plastico(0xe8e0d0), { seg: 6 });
      if (s.ex.tromba) Q.tubo([[hx + cab * 0.8, hy2, 0], [hx + cab * 1.2, hy2 - cab * 0.8, 0], [hx + cab * 1.25, hy2 - cab * 1.9, 0], [hx + cab * 1.4, hy2 - cab * 2.3, 0]], cab * 0.2, m, { curvo: true, seg: 8 });
      if (s.ex.presas && !fil) [-1, 1].forEach((k) => Q.tubo([[hx + cab * 0.7, hy2 - cab * 0.4, k * cab * 0.35], [hx + cab * 1.2, hy2 - cab * 0.9, k * cab * 0.4], [hx + cab * 1.6, hy2 - cab * 0.7, k * cab * 0.35]], cab * 0.06, K.plastico(0xf2ecd8), { curvo: true, seg: 6 }));
    });
    pesc.userData.pescoco361 = { herb: !!s.herb };
    if (s.cauda > 0) { const cl0 = s.cauda * f * (fil ? 0.7 : 1); const cauda = P.sub(-L * 0.48, by + ry * 0.4, 0, {}, (Q) => { Q.tubo([[0, 0, 0], [-cl0 * 0.4, -cl0 * 0.3, 0], [-cl0 * 0.7, -cl0 * 0.7, 0]], Math.max(0.003, cab * (s.ex.crina ? 0.18 : 0.12)), s.ex.crina ? K.plastico(s.ex.crina) : m, { curvo: true, seg: 6 }); if (s.ex.tufo) Q.esfera(cab * 0.22, -cl0 * 0.72, -cl0 * 0.72, 0, K.plastico(s.ex.tufo), { seg: 7, segV: 5 }); });
      cauda.userData.cauda361 = 1; }
    void T;
  }
  /* bípede: avestruz */
  function avestruz(P, c, fil) {
    const { K, H, W } = c, k = H / 2.4, pl = 1.1 * k, by = pl + 0.25 * k, preto = K.plastico(fil ? 0x9a8a70 : 0x1a1a1a, 0.9), pele = K.plastico(0xd8a8a0, 0.7);
    P.esfera(1, 0, by, 0, preto, { seg: 16, segV: 10, sx: 0.6 * k, sy: 0.32 * k, sz: 0.34 * k }); if (!fil) P.esfera(1, -0.45 * k, by + 0.1 * k, 0, K.plastico(0xf4f4f0, 0.9), { seg: 10, segV: 6, sx: 0.22 * k, sy: 0.18 * k, sz: 0.3 * k });
    [[1, 0], [-1, Math.PI]].forEach(([sz, fase]) => { const g = P.sub(0.05 * k, by - 0.2 * k, sz * 0.15 * k, {}, (Q) => { Q.cil(0.07 * k, 0.05 * k, pl * 0.5, 0, -pl * 0.25, 0, pele, { seg: 8 }); Q.cil(0.04 * k, 0.035 * k, pl * 0.5, 0, -pl * 0.75, 0, pele, { seg: 8 }); Q.caixa(0.16 * k, 0.04 * k, 0.08 * k, 0.05 * k, -pl + 0.02 * k, 0, pele); }); g.userData.perna361 = { fase }; });
    const pesc = P.sub(0.4 * k, by + 0.2 * k, 0, {}, (Q) => { Q.tubo([[0, 0, 0], [0.12 * k, 0.45 * k, 0], [0.1 * k, 0.9 * k, 0]], 0.045 * k, pele, { curvo: true, seg: 8 }); Q.esfera(0.08 * k, 0.12 * k, 0.95 * k, 0, pele, { seg: 10, segV: 8 }); Q.cil(0.02 * k, 0.035 * k, 0.12 * k, 0.24 * k, 0.93 * k, 0, K.plastico(0xb08a60), { rz: -Math.PI / 2, seg: 6 }); [-1, 1].forEach((z) => Q.esfera(0.025 * k, 0.16 * k, 0.98 * k, z * 0.06 * k, K.plastico(0x111111), { seg: 6, segV: 4 })); });
    pesc.userData.pescoco361 = { herb: true }; void W;
  }
  function cobra(P, c, s) {
    const { K, W, H } = c, n = 18, r = Math.max(0.006, H / 2), m = K.textura('cobra361' + s.cor, (g, w, h) => { g.fillStyle = hexCss(s.cor); g.fillRect(0, 0, w, h); g.fillStyle = hexCss(s.cor2); for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 8, h / 2); g.lineTo(x, h); g.lineTo(x + 4, h / 2); g.fill(); } }, 128, 64, { roughness: 0.4 });
    for (let i = 0; i < n; i++) { const u = i / (n - 1), x = W / 2 - u * W, rr = r * (i === 0 ? 0.95 : 1 - Math.pow(u, 3) * 0.85); const g = P.sub(x, rr, 0, {}, (Q) => { Q.esfera(1, 0, 0, 0, m, { seg: 10, segV: 6, sx: W / n * 0.8, sy: rr, sz: rr * (i === 0 ? 1.3 : 1) }); if (i === 0) [-1, 1].forEach((k) => Q.esfera(rr * 0.18, rr * 0.5, rr * 0.4, k * rr * 0.75, K.plastico(0x111111), { seg: 6, segV: 4 })); }); g.userData.seg361 = { i, n, x }; }
  }
  function escorpiao(P, c, fil) {
    const { K, W } = c, k = W / 0.14, m = K.plastico(fil ? 0xd8c8a0 : 0x2a2018, 0.4);
    P.esfera(1, 0.01 * k, 0.012 * k, 0, m, { seg: 10, segV: 6, sx: 0.035 * k, sy: 0.008 * k, sz: 0.018 * k });
    for (let i = 0; i < 4; i++) [-1, 1].forEach((z) => { const g = P.sub(0.02 * k - i * 0.012 * k, 0.012 * k, z * 0.014 * k, {}, (Q) => Q.tubo([[0, 0, 0], [0, 0.006 * k, z * 0.015 * k], [-0.004 * k, -0.012 * k, z * 0.025 * k]], 0.0012 * k, m, { seg: 4 })); g.userData.perna361 = { fase: i % 2 ? Math.PI : 0, z: true }; });
    [-1, 1].forEach((z) => { P.tubo([[0.04 * k, 0.012 * k, z * 0.01 * k], [0.06 * k, 0.012 * k, z * 0.025 * k], [0.075 * k, 0.012 * k, z * 0.018 * k]], 0.0022 * k, m, { seg: 5 }); const p = P.sub(0.078 * k, 0.012 * k, z * 0.018 * k, {}, (Q) => { Q.esfera(1, 0.006 * k, 0, 0, m, { seg: 8, segV: 5, sx: 0.01 * k, sy: 0.004 * k, sz: 0.005 * k }); }); p.userData.pinca361 = { z }; });
    const pts = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 1.1; pts.push([-0.025 * k - Math.sin(a) * 0.02 * k, 0.012 * k + (1 - Math.cos(a)) * 0.022 * k, 0]); }
    const cauda = P.sub(0, 0, 0, {}, (Q) => { Q.tubo(pts, 0.003 * k, m, { curvo: true, seg: 6 }); const e = pts[pts.length - 1]; Q.cil(0, 0.003 * k, 0.008 * k, e[0] + 0.004 * k, e[1] - 0.002 * k, 0, K.plastico(0xb03020), { rz: -2, seg: 6 }); }); cauda.userData.cauda361 = 1;
  }
  function jamanta(P, c, fil) {
    const { K, T, W } = c, sp = W, m = K.plastico(fil ? 0x3a4a5a : 0x1f2a36, 0.5), b = K.plastico(0xf2f2ee, 0.6);
    P.esfera(1, 0, 0.25 * sp * 0.15, 0, m, { seg: 14, segV: 8, sx: sp * 0.22, sy: sp * 0.06, sz: sp * 0.16 });
    [-1, 1].forEach((k) => { const sh = new T.Shape(); sh.moveTo(sp * 0.18, 0); sh.quadraticCurveTo(sp * 0.05, sp * 0.3, -sp * 0.12, sp * 0.5); sh.quadraticCurveTo(-sp * 0.1, sp * 0.25, -sp * 0.2, 0); sh.closePath();
      const asa = P.sub(0, 0.25 * sp * 0.15, k * sp * 0.08, {}, (Q) => { Q.extrudar(sh, sp * 0.02, 0, 0, 0, k > 0 ? m : m, { rx: k * Math.PI / 2 }); Q.extrudar(sh, sp * 0.004, 0, -sp * 0.012, 0, b, { rx: k * Math.PI / 2 }); }); asa.userData.asa361 = { lado: k }; });
    [-1, 1].forEach((k) => P.cil(sp * 0.012, sp * 0.008, sp * 0.09, sp * 0.24, 0.25 * sp * 0.15, k * sp * 0.07, m, { rz: -Math.PI / 2, seg: 6 }));   /* lobos cefálicos */
    P.cil(sp * 0.004, sp * 0.001, sp * 0.4, -sp * 0.4, 0.25 * sp * 0.15, 0, m, { rz: Math.PI / 2, seg: 5 });
  }

  /* ══════════════ AVES ══════════════ [id, nome, corpo, envergadura, cor, asa, cabeça, bico, comprimento do bico, pescoço, pernas, voa, noturna, extra] */
  const AVE = [
    ['pombo', 'Pombo', 0.32, 0.65, 0x8a8f9a, 0x6b7080, 0x5a6a7a, 0x333333, 0.02, 0.04, 0.04, true, false, {}],
    ['aguia', 'Águia', 0.85, 2.0, 0x4a3520, 0x3a2a18, 0x5a4530, 0xe0b020, 0.06, 0.06, 0.1, true, false, { plana: 1 }],
    ['rolinha', 'Rolinha', 0.17, 0.27, 0xb08a70, 0x9a7a62, 0xa88a72, 0x333333, 0.012, 0.02, 0.025, true, false, {}],
    ['garca', 'Garça', 0.9, 1.5, 0xf8f8f8, 0xf0f0f0, 0xf8f8f8, 0xe6b800, 0.12, 0.45, 0.5, true, false, { anda: 1 }],
    ['ganso', 'Ganso', 0.85, 1.6, 0xf4f4f0, 0xe8e8e4, 0xf4f4f0, 0xf08a20, 0.07, 0.35, 0.12, true, false, { anda: 1 }],
    ['coruja', 'Coruja', 0.35, 0.95, 0xa8865a, 0x8a6a48, 0xb8966a, 0x333333, 0.02, 0.02, 0.05, true, true, { coruja: 1 }],
    ['morcego', 'Morcego', 0.08, 0.3, 0x2a2420, 0x3a302a, 0x2a2420, 0x2a2420, 0.005, 0.01, 0.01, true, true, { morcego: 1 }],
    ['beija-flor', 'Beija-flor', 0.09, 0.12, 0x2e8b57, 0x1f6f43, 0x2e8b57, 0x222222, 0.025, 0.01, 0.01, true, false, { paira: 1 }],
    ['arara', 'Arara', 0.85, 1.0, 0xd62828, 0x1d4ed8, 0xd62828, 0xeeeeee, 0.05, 0.04, 0.05, true, false, { cauda: 0x1d4ed8 }],
    ['pardal', 'Pardal', 0.15, 0.23, 0x8a6a48, 0x6b4a2a, 0x7a7a7a, 0x444444, 0.012, 0.015, 0.02, true, false, {}],
    ['bem-te-vi', 'Bem-te-vi', 0.22, 0.35, 0xf2c400, 0x6b5a40, 0x1a1a1a, 0x222222, 0.025, 0.02, 0.025, true, false, {}],
    ['galinha', 'Galinha', 0.45, 0.7, 0xc8743a, 0xa85a2a, 0xc8743a, 0xe0b020, 0.025, 0.08, 0.1, false, false, { crista: 1, anda: 1 }],
  ];
  const AV = {}; AVE.forEach((a) => { AV[a[0]] = { id: a[0], nome: a[1], L: a[2], env: a[3], cor: a[4], asa: a[5], cab: a[6], bico: a[7], bl: a[8], pesc: a[9], pern: a[10], voa: a[11], noite: a[12], ex: a[13] }; });
  function ave(P, c, s, fil) {
    const { K, T, W } = c, k = W / (s.L * 1.1), L = s.L * k, cor = fil && (s.id === 'ganso' || s.id === 'galinha') ? 0xf2d34a : s.cor, m = K.plastico(cor, 0.8), ma = K.plastico(fil ? cor : s.asa, 0.8), mc = K.plastico(fil ? cor : s.cab, 0.8);
    const yb = s.pern * k + L * 0.18, rb = L * 0.2;
    P.esfera(1, 0, yb, 0, m, { seg: 14, segV: 10, sx: L * 0.42, sy: rb * (fil ? 1.2 : 1), sz: rb * 0.9 });
    if (s.id === 'bem-te-vi') P.esfera(1, 0.02 * k, yb - rb * 0.1, 0, K.plastico(0xf2c400), { seg: 10, segV: 6, sx: L * 0.38, sy: rb * 0.9, sz: rb * 0.85 });
    const hx = L * 0.38 + s.pesc * k * 0.5, hy = yb + rb * 0.6 + s.pesc * k * 0.85, hr = L * (s.ex.coruja ? 0.2 : 0.13) * (fil ? 1.3 : 1);
    const pesc = P.sub(L * 0.3, yb + rb * 0.4, 0, {}, (Q) => { const dx = hx - L * 0.3, dy = hy - yb - rb * 0.4;
      if (s.pesc > 0.1) Q.tubo([[0, 0, 0], [dx * 0.2, dy * 0.6, 0], [dx, dy, 0]], hr * 0.45, m, { curvo: true, seg: 8 });
      Q.esfera(hr, dx, dy, 0, mc, { seg: 12, segV: 8 }); Q.cil(0, hr * 0.28, s.bl * k * (fil ? 0.6 : 1), dx + hr + s.bl * k * 0.45, dy - hr * 0.1, 0, K.plastico(s.bico, 0.4), { rz: -Math.PI / 2, seg: 6 });
      [-1, 1].forEach((z) => Q.esfera(hr * (s.ex.coruja ? 0.32 : 0.16), dx + hr * (s.ex.coruja ? 0.75 : 0.5), dy + hr * 0.25, z * hr * (s.ex.coruja ? 0.4 : 0.7), K.plastico(s.ex.coruja ? 0xf2c400 : 0x111111, 0.2), { seg: 8, segV: 6 }));
      if (s.ex.crista && !fil) for (let i = 0; i < 4; i++) Q.esfera(hr * 0.25, dx - hr * 0.2 + i * hr * 0.25, dy + hr * 1.05, 0, K.plastico(0xd62828), { seg: 6, segV: 4 });
      if (s.ex.morcego) [-1, 1].forEach((z) => Q.cil(0, hr * 0.4, hr * 1.2, dx, dy + hr * 1.1, z * hr * 0.5, mc, { seg: 4 })); });
    pesc.userData.pescoco361 = { ave: 1 };
    const ev = s.env * k / 2;
    [-1, 1].forEach((z) => { const sh = new T.Shape(); sh.moveTo(L * 0.2, 0); sh.lineTo(-L * 0.1, ev); sh.lineTo(-L * (s.ex.morcego ? 0.15 : 0.35), ev * 0.85); sh.lineTo(-L * 0.3, 0); sh.closePath();
      const a = P.sub(0, yb + rb * 0.3, z * rb * 0.5, {}, (Q) => Q.extrudar(sh, Math.max(0.002, L * 0.02), 0, 0, 0, ma, { rx: z * Math.PI / 2 })); a.userData.asa361 = { lado: z }; });
    P.cil(L * 0.02, L * 0.16, L * (s.ex.cauda ? 0.6 : 0.3), -L * (s.ex.cauda ? 0.6 : 0.45), yb + rb * 0.1, 0, K.plastico(s.ex.cauda || s.asa, 0.8), { rz: Math.PI / 2 - 0.15, seg: 4, sz: 0.25 });
    [-1, 1].forEach((z) => { P.cil(L * 0.015, L * 0.015, s.pern * k, 0, s.pern * k / 2, z * rb * 0.35, K.plastico(s.id === 'pombo' ? 0xc84040 : s.id === 'garca' ? 0x222222 : 0xe0b020), { seg: 5 }); P.caixa(L * 0.12, L * 0.01, L * 0.05, L * 0.03, 0.002, z * rb * 0.35, K.plastico(0x555555)); });
  }

  /* ══════════════ INSETOS (grupo) ══════════════ [id, nome, tamanho (m), cor, cor das asas, quantidade padrão, tipo de movimento, filhote] */
  const INS = [
    ['borboleta', 'Borboleta-monarca', 0.09, 0x1a1a1a, 0xf28c28, 4, 'voa-lento', 'lagarta'], ['borboleta-azul', 'Borboleta-azul (morfo)', 0.12, 0x1a1a1a, 0x1e90ff, 3, 'voa-lento', 'lagarta'],
    ['abelha', 'Abelha', 0.013, 0xe0a020, 0xdde8f0, 8, 'flores', 'larva'], ['libelula', 'Libélula', 0.08, 0x1f6f9a, 0xdde8f0, 2, 'voa-rapido', 'ninfa'],
    ['mosca', 'Mosca', 0.008, 0x2a2a2a, 0xdde8f0, 6, 'voa-rapido', 'larva'], ['joaninha', 'Joaninha', 0.008, 0xd62828, 0xdde8f0, 3, 'anda', 'larva'],
    ['besouro', 'Besouro', 0.03, 0x1f3a2a, 0x2a2a2a, 2, 'anda', 'larva'], ['grilo', 'Grilo', 0.025, 0x3a2a1a, 0x3a2a1a, 3, 'salta', 'ninfa'],
    ['louva-a-deus', 'Louva-a-deus', 0.07, 0x5a9a3a, 0x7ab85a, 1, 'parado', 'ninfa'], ['formiga', 'Formiga', 0.008, 0x3a1a10, 0x3a1a10, 20, 'trilha', 'larva'],
    ['vaga-lume', 'Vaga-lume', 0.012, 0x3a3020, 0xdde8f0, 12, 'brilha', 'larva'],
  ];
  const IV = {}; INS.forEach((a) => { IV[a[0]] = { id: a[0], nome: a[1], t: a[2], cor: a[3], asa: a[4], qtd: a[5], mov: a[6], fil: a[7] }; });
  function inseto1(Q, c, s, fil, T) {
    const { K } = c, t = s.t, m = K.plastico(s.cor, 0.5);
    if (fil) { const lc = s.fil === 'lagarta' ? 0xe8d040 : 0xf0ead8; for (let i = 0; i < 7; i++) Q.esfera(t * 0.09, -i * t * 0.12, t * 0.08, 0, K.plastico(i % 2 && s.fil === 'lagarta' ? 0x1a1a1a : lc, 0.6), { seg: 6, segV: 4 }); return; }
    const corpo = s.id === 'libelula' ? [t * 0.5, t * 0.04] : s.id.indexOf('borboleta') === 0 ? [t * 0.25, t * 0.05] : s.id === 'louva-a-deus' ? [t * 0.5, t * 0.06] : [t * 0.5, t * 0.3];
    Q.esfera(1, 0, t * 0.15, 0, m, { seg: 8, segV: 5, sx: corpo[0], sy: corpo[1], sz: corpo[1] });
    if (s.id === 'abelha') for (let i = 0; i < 3; i++) Q.toro(t * 0.28, t * 0.04, -t * 0.1 - i * t * 0.12, t * 0.15, 0, K.plastico(0x111111), { ry: Math.PI / 2, seg: 10, segT: 4 });
    if (s.id === 'joaninha') for (let i = 0; i < 5; i++) Q.esfera(t * 0.08, -t * 0.2 + (i % 3) * t * 0.15, t * 0.3, (i % 2 ? 1 : -1) * t * 0.12, K.plastico(0x111111), { seg: 5, segV: 3 });
    Q.esfera(corpo[1] * 0.9 + t * 0.03, corpo[0] + t * 0.05, t * 0.15, 0, K.plastico(s.id === 'vaga-lume' ? 0xd04020 : 0x1a1a1a, 0.5), { seg: 6, segV: 4 });
    if (s.mov === 'anda' || s.mov === 'trilha' || s.mov === 'salta' || s.mov === 'parado') for (let i = -1; i <= 1; i++) [-1, 1].forEach((z) => Q.tubo([[i * t * 0.2, t * 0.12, 0], [i * t * 0.25, t * 0.15, z * t * 0.35], [i * t * 0.3, 0, z * t * 0.5]], Math.max(0.0003, t * 0.025), m, { seg: 3 }));
    if (s.id === 'vaga-lume') { const g = Q.esfera(t * 0.25, -t * 0.4, t * 0.15, 0, mat(c, 'luz361', () => new T.MeshBasicMaterial({ color: 0xd8ff40 })), { seg: 6, segV: 4, solta: true }); if (g) g.userData.brilho361 = 1; }
    if (s.mov !== 'anda' && s.mov !== 'trilha' && s.mov !== 'parado' || s.id === 'joaninha' || s.id === 'besouro') {
      const borb = s.id.indexOf('borboleta') === 0, ma = borb ? c.K.textura('asa361' + s.id, (g, w, h) => { g.fillStyle = hexCss(s.asa); g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, i / 5 * h); g.stroke(); } g.fillStyle = '#111'; g.fillRect(0, 0, w, 6); g.fillRect(w - 8, 0, 8, h); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) g.fillRect(w - 6, i * h / 6 + 4, 3, 3); }, 64, 64, { side: T.DoubleSide, roughness: 0.6 })
        : mat(c, 'asaV361' + s.asa, () => new T.MeshStandardMaterial({ color: s.asa, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false, roughness: 0.2 }));
      const env = borb ? t * 0.5 : s.id === 'libelula' ? t * 0.55 : t * 0.45;
      [-1, 1].forEach((z) => { const a = Q.sub(0, t * 0.2, 0, {}, (A) => { A.add(new T.PlaneGeometry(borb ? t * 0.45 : t * 0.25, env), ma, 0, 0, z * env / 2, { rx: -Math.PI / 2 }); if (s.id === 'libelula') A.add(new T.PlaneGeometry(t * 0.2, env * 0.9), ma, -t * 0.18, 0, z * env * 0.45, { rx: -Math.PI / 2 }); }); a.userData.asa361 = { lado: z, inseto: 1 }; });
    }
  }
  function insetos(P, c, s, fil) {
    const n = cl(Math.round(num(c.obj && c.obj.qtd361, s.qtd)), 1, 40), r = rnd(semente(s.id + n));
    for (let i = 0; i < n; i++) { const g = P.sub((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3, {}, (Q) => inseto1(Q, c, s, fil, c.T)); g.userData.ind361 = { i, n, f: r() * TAU, a: 0.5 + r(), b: 0.5 + r() }; }
  }
  /* materiais próprios (cache) */
  const _m = new Map(); function mat(c, k, f) { const kk = k + (c.T.REVISION || ''); if (!_m.has(kk)) { const m = f(); m.userData = Object.assign({}, m.userData, { odCompartilhado: true }); _m.set(kk, m); } return _m.get(kk); }

  /* ══════════════ ARANHAS E TEIAS ══════════════ */
  const ARA = { jardim: ['Aranha-de-jardim (Argiope) — 2,5 cm', 0.025, 0xf2c400, 0x1a1a1a, 0.06], armadeira: ['Armadeira — 4 cm (15 cm com as pernas)', 0.04, 0x6b5a40, 0x3a2a1a, 0.15], caranguejeira: ['Caranguejeira — 8 cm', 0.08, 0x2a2018, 0x4a3a2a, 0.18],
    'viuva-negra': ['Viúva-negra — 1,2 cm', 0.012, 0x111111, 0xd62828, 0.04], marrom: ['Aranha-marrom — 1 cm', 0.01, 0x8a6a48, 0x6b4a2a, 0.035], saltadora: ['Aranha-saltadora — 0,8 cm', 0.008, 0x2a2a2a, 0xf4f4f0, 0.02] };
  function aranha(P, c, k, fil) {
    const { K, W } = c, [, t0, cor, cor2, env] = ARA[k], s = W / env, t = t0 * s * (fil ? 1 : 1), m = K.plastico(cor, 0.5), m2 = K.plastico(cor2, 0.5), pl = env * s * 0.5;
    P.esfera(1, -t * 0.35, t * 0.45, 0, m, { seg: 10, segV: 8, sx: t * 0.45, sy: t * 0.38, sz: t * 0.38 }); P.esfera(1, t * 0.2, t * 0.4, 0, m2, { seg: 8, segV: 6, sx: t * 0.25, sy: t * 0.2, sz: t * 0.22 });
    if (k === 'viuva-negra') P.esfera(1, -t * 0.35, t * 0.1, 0, K.plastico(0xd62828), { seg: 6, segV: 4, sx: t * 0.12, sy: t * 0.05, sz: t * 0.08 });
    if (k === 'jardim') for (let i = 0; i < 3; i++) P.caixa(t * 0.06, t * 0.02, t * 0.6, -t * 0.55 + i * t * 0.2, t * 0.78, 0, m2);
    for (let i = 0; i < 4; i++) [-1, 1].forEach((z) => { const ax = t * 0.3 - i * t * 0.15, g = P.sub(ax, t * 0.42, z * t * 0.15, {}, (Q) => Q.tubo([[0, 0, 0], [(1.5 - i) * pl * 0.25, pl * 0.35, z * pl * 0.45], [(1.5 - i) * pl * 0.5, -t * 0.42, z * pl * 0.75]], Math.max(0.0004, t * (k === 'caranguejeira' ? 0.07 : 0.035)), k === 'jardim' ? m2 : m, { curvo: true, seg: 4 })); g.userData.perna361 = { fase: (i + (z > 0 ? 1 : 0)) % 2 ? Math.PI : 0, z: true }; });
  }
  const TEIAS = { orbicular: 'Orbicular (aranha-de-jardim)', funil: 'De funil', lencol: 'Em lençol (horizontal)', triangular: 'Triangular', irregular: 'Irregular (viúva-negra / teia de canto)' };
  const ancorasPadrao = (forma, W, H) => { const R = Math.min(W, H) / 2; if (forma === 'triangular') return [[-W / 2, H, 0], [W / 2, H, 0], [0, 0, 0]]; if (forma === 'lencol') return [[-W / 2, H, -W / 2], [W / 2, H, -W / 2], [W / 2, H, W / 2], [-W / 2, H, W / 2], [0, 0, 0]];
    if (forma === 'funil') return [[-W / 2, H, 0], [W / 2, H, 0], [W / 2, 0, 0], [-W / 2, 0, 0]]; if (forma === 'irregular') return [[-W / 2, H, -W / 4], [W / 2, H, W / 4], [0, H, W / 2], [-W / 2, 0, 0], [W / 2, 0, -W / 4]];
    const out = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; out.push([Math.cos(a) * R * 1.1, H / 2 + Math.sin(a) * R * 1.1, 0]); } return out; };
  function teia(P, c) {
    const { T, W, H, obj } = c, forma = (obj && obj.forma361) || 'orbicular', A = Array.isArray(obj && obj.ancoras361) && obj.ancoras361.length >= 3 ? obj.ancoras361 : ancorasPadrao(forma, W, H);
    const pos = [], seg = (a, b) => pos.push(a[0], a[1], a[2], b[0], b[1], b[2]), lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    const cen = A.reduce((s, p) => [s[0] + p[0] / A.length, s[1] + p[1] / A.length, s[2] + p[2] / A.length], [0, 0, 0]), r = rnd(semente(forma + A.length));
    if (forma === 'orbicular' || forma === 'triangular' || forma === 'funil') {
      const quadro = A.map((p) => lerp(cen, p, 0.85)); quadro.forEach((p, i) => { seg(p, quadro[(i + 1) % quadro.length]); seg(p, A[i]); });   /* fios de quadro e de ancoragem */
      const nR = forma === 'triangular' ? 6 : 24, raios = []; for (let i = 0; i < nR; i++) { const u = i / nR * quadro.length, i0 = Math.floor(u), f = u - i0; raios.push(lerp(quadro[i0], quadro[(i0 + 1) % quadro.length], f)); }
      raios.forEach((p) => seg(cen, p)); const voltas = forma === 'triangular' ? 6 : 26;
      for (let v = 1; v <= voltas; v++) { const k = 0.12 + 0.86 * v / voltas; for (let i = 0; i < raios.length; i++) seg(lerp(cen, raios[i], k), lerp(cen, raios[(i + 1) % raios.length], k)); }
    } else { const pts = []; for (let i = 0; i < 26; i++) pts.push([cen[0] + (r() - 0.5) * W * 0.8, cen[1] * (0.3 + r() * 0.9), cen[2] + (r() - 0.5) * W * 0.8]); A.forEach((a) => { for (let i = 0; i < 4; i++) seg(a, pts[(r() * pts.length) | 0]); }); for (let i = 0; i < 60; i++) seg(pts[(r() * pts.length) | 0], pts[(r() * pts.length) | 0]); }
    const g = P.sub(0, 0, 0, {}, () => {}); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const lm = mat(c, 'teia361', () => new T.LineBasicMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0.75 })); const ls = new T.LineSegments(geo, lm); ls.userData.teia361 = 1; g.add(ls);
    if (forma === 'funil' || forma === 'lencol') { const sm = mat(c, 'teiaS361', () => new T.MeshBasicMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false }));
      if (forma === 'funil') { P.add(new T.CylinderGeometry(W * 0.3, 0.02, W * 0.4, 16, 1, true), sm, 0, cen[1], -W * 0.15, { rx: Math.PI / 2 }); }
      else { const pg = new T.SphereGeometry(W * 0.45, 16, 6, 0, TAU, 0, Math.PI / 3); P.add(pg, sm, 0, H * 0.35, 0, { sy: 0.35 }); } }
    g.userData.centro361 = cen;
  }

  /* ══════════════ FLORES ══════════════ */
  const FLO = { girassol: ['Girassol — 1,8 m', 0.4, 1.8], rosa: ['Roseira com rosas — 0,8 m', 0.5, 0.8], margarida: ['Margaridas — 0,4 m', 0.35, 0.4], tulipa: ['Tulipas — 0,45 m', 0.3, 0.45], orquidea: ['Orquídea no vaso — 0,5 m', 0.25, 0.5], lirio: ['Lírio — 0,7 m', 0.3, 0.7], hibisco: ['Hibisco (arbusto) — 1,5 m', 1.0, 1.5], lavanda: ['Lavanda — 0,6 m', 0.6, 0.6], canteiro: ['Canteiro de flores misto — 1,2 × 0,6 m', 1.2, 0.5] };
  function flor(P, c, k) {
    const { K, W, H, D } = c, verde = K.plastico(0x3f7a2a, 0.8), r = rnd(semente(k));
    const cabeca = (Q, x, y, z, tipo, s) => { const pet = { girassol: 0xf2c400, rosa: 0xd62850, margarida: 0xf8f8f4, tulipa: [0xe03030, 0xf2c400, 0xd060a0][(r() * 3) | 0], orquidea: 0xc070d0, lirio: 0xf4f0e8, hibisco: 0xe03040, lavanda: 0x8a6ad8 }[tipo] || 0xe060a0, pm = K.plastico(pet, 0.6);
      if (tipo === 'lavanda') { for (let i = 0; i < 6; i++) Q.esfera(s * 0.12, x, y + i * s * 0.12, z, pm, { seg: 5, segV: 4 }); return; }
      if (tipo === 'tulipa') { Q.esfera(1, x, y + s * 0.25, z, pm, { seg: 8, segV: 6, sx: s * 0.3, sy: s * 0.45, sz: s * 0.3, thetaL: Math.PI * 0.8 }); return; }
      if (tipo === 'rosa') { for (let i = 0; i < 5; i++) Q.esfera(s * (0.32 - i * 0.05), x, y + i * s * 0.04, z, pm, { seg: 8, segV: 6, sy: 0.7 }); return; }
      const n = tipo === 'girassol' ? 18 : tipo === 'margarida' ? 14 : 6, pr = s * (tipo === 'girassol' ? 0.55 : 0.5);
      for (let i = 0; i < n; i++) { const a = i / n * TAU; Q.esfera(1, x + Math.cos(a) * pr * 0.55, y, z + Math.sin(a) * pr * 0.55, pm, { seg: 6, segV: 4, sx: pr * 0.45, sy: s * 0.03, sz: pr * 0.13, ry: -a }); }
      Q.cil(pr * (tipo === 'girassol' ? 0.45 : 0.22), pr * (tipo === 'girassol' ? 0.45 : 0.22), s * 0.06, x, y + s * 0.02, z, K.plastico(tipo === 'girassol' ? 0x5a3a1a : 0xf2c400), { seg: 14 }); };
    const haste = (x, z, h, tipo, s, inc) => { const g = P.sub(x, 0, z, {}, (Q) => { Q.cil(Math.max(0.002, s * 0.03), Math.max(0.003, s * 0.04), h, 0, h / 2, 0, verde, { seg: 5 }); for (let i = 0; i < 2; i++) Q.esfera(1, (i ? 1 : -1) * s * 0.15, h * (0.3 + i * 0.25), 0, verde, { seg: 6, segV: 4, sx: s * 0.2, sy: s * 0.03, sz: s * 0.08, rz: (i ? -1 : 1) * 0.4 }); cabeca(Q, 0, h, 0, tipo, s); }); g.rotation.z = inc || 0; g.userData.balanco361 = { f: r() * TAU, base: inc || 0 }; };
    if (k === 'girassol') { haste(0, 0, H * 0.92, 'girassol', H * 0.18, 0.05); return; }
    if (k === 'hibisco' || k === 'rosa') { for (let i = 0; i < 10; i++) P.esfera(1, (r() - 0.5) * W * 0.6, H * (0.3 + r() * 0.45), (r() - 0.5) * W * 0.6, verde, { seg: 7, segV: 5, sx: W * 0.25, sy: H * 0.2, sz: W * 0.25 }); for (let i = 0; i < 7; i++) { const g = P.sub((r() - 0.5) * W * 0.7, H * (0.55 + r() * 0.35), (r() - 0.5) * W * 0.7, {}, (Q) => cabeca(Q, 0, 0, 0, k, H * 0.12)); g.userData.balanco361 = { f: r() * TAU, base: 0 }; } return; }
    if (k === 'orquidea') { P.torno([[0, 0], [0.07, 0], [0.09, 0.14], [0.085, 0.14], [0, 0.13]], 0, 0, 0, K.plastico(0xf4f4f0), { seg: 20 }); haste(0, 0, H * 0.85, 'orquidea', 0.06, 0.1); return; }
    const tipos = k === 'canteiro' ? ['tulipa', 'margarida', 'lavanda', 'rosa'] : [k], n = k === 'canteiro' ? 22 : 7;
    if (k === 'canteiro') P.caixa(W, 0.08, D, 0, 0.04, 0, K.plastico(0x5a3a22, 0.95));
    for (let i = 0; i < n; i++) { const tp = tipos[i % tipos.length]; haste((r() - 0.5) * W * 0.85, (r() - 0.5) * (k === 'canteiro' ? D : W) * 0.85, H * (0.7 + r() * 0.3), tp, tp === 'lavanda' ? 0.05 : 0.07, (r() - 0.5) * 0.25); }
  }

  /* ══════════════ RUNTIME: vida própria ══════════════ */
  const ST = { ent: [], ult: 0, t: 0, est: {}, borbs: new WeakMap() };
  const mapa = () => { const V = window.View3D; return (V && V._map) || (window.MapView && MapView._map) || null; };
  const hora = () => { try { return window.TimeManager && TimeManager.hora ? TimeManager.hora() : 12; } catch (e) { return 12; } };
  const noite = () => { const h = hora(); return h < 6 || h >= 18.5; };
  function poleiros(o) {   /* peitoris de janela e copas de árvore num raio de 40 m (coordenadas do mundo, y = altura) */
    const m = mapa(); if (!m) return []; const out = [], ox = num(o.x, 0), oz = num(o.y, 0);
    (m.janelas || []).forEach((j) => { const w = (m.walls || []).find((x) => x.id === j.parentWallId); if (!w) return; const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, t = cl(num(j.posAoLongoDaParede, L / 2) / L, 0, 1), nx = -(w.y2 - w.y1) / L, nz = (w.x2 - w.x1) / L, s = Math.random() < 0.5 ? 1 : -1, e = num(w.espessura, 0.15) / 2 + 0.08;
      const x = w.x1 + (w.x2 - w.x1) * t + nx * e * s, z = w.y1 + (w.y2 - w.y1) * t + nz * e * s; if (Math.hypot(x - ox, z - oz) < 40) out.push({ x, y: num(j.alturaPeitoril, 1) + 0.02, z, tipo: 'janela' }); });
    (m.objects || []).forEach((a) => { if (!/arvore|tree|palmeira|ipe-|pinheiro/.test(a.tipo || '')) return; const x = num(a.x, 0), z = num(a.y, 0); if (Math.hypot(x - ox, z - oz) > 40) return; const h = num(a.altura, 6) + num(a.elevacao, 0), rr = num(a.largura, 4) * 0.3, an = Math.random() * TAU; out.push({ x: x + Math.cos(an) * rr, y: h * 0.82, z: z + Math.sin(an) * rr, tipo: 'arvore' }); });
    return out;
  }
  const flores = (o) => { const m = mapa(); if (!m) return []; const ox = num(o.x, 0), oz = num(o.y, 0); return (m.objects || []).filter((a) => a.tipo === 'flor361' && Math.hypot(num(a.x, 0) - ox, num(a.y, 0) - oz) < 25).map((a) => ({ x: num(a.x, 0), y: num(a.elevacao, 0) + num(a.altura, 0.5) * 0.9, z: num(a.y, 0) })); };
  const TIPOS = { animal361: 'animal', ave361: 'ave', inseto361: 'inseto', aranha361: 'aranha', teia361: 'teia', flor361: 'flor' };
  function scan(eng) {
    const m = mapa(); ST.ent = []; if (!m || !eng || !eng._group) return; const porId = new Map((m.objects || []).map((o) => [o.id, o]));
    eng._group.children.forEach((r) => { const id = r.userData && r.userData.odObjId, o = id && porId.get(id); if (!o || !TIPOS[o.tipo]) return;
      const e = { root: r, obj: o, k: TIPOS[o.tipo], pernas: [], asas: [], segs: [], inds: [], bal: [], brilho: [], pinca: [], cauda: null, pesc: null };
      r.traverse((x) => { const u = x.userData || {}; if (u.perna361) e.pernas.push(x); if (u.asa361) e.asas.push(x); if (u.seg361) e.segs.push(x); if (u.ind361) e.inds.push(x); if (u.balanco361) e.bal.push(x); if (u.brilho361) e.brilho.push(x); if (u.pinca361) e.pinca.push(x); if (u.cauda361) e.cauda = x; if (u.pescoco361) e.pesc = x; });
      if (!r.userData.base361) r.userData.base361 = { x: r.position.x, y: r.position.y, z: r.position.z, ry: r.rotation.y };
      ST.ent.push(e); });
  }
  const estado = (e) => { const id = e.obj.id; let s = ST.est[id]; if (!s) { s = ST.est[id] = { ox: 0, oz: 0, oy: 0, h: e.root.rotation.y, v: 0, alvo: null, modo: 'parado', t: 1 + Math.random() * 2, fase: 0, graze: 0 }; } return s; };
  const especie = (o) => { const md = OD() && OD().modeloDe(o) || ''; return { fil: /-filhote$/.test(md), id: md.replace(/-filhote$/, '') }; };
  function vagar(e, s, dt, perto) {   /* animais terrestres */
    const o = e.obj, sp = especie(o), q = QV[sp.id] || { Hs: 1, herb: false }, raio = num(o.raio361, Math.max(1, q.Hs * 6)), vAnda = 0.4 + 0.7 * Math.sqrt(q.Hs) * (sp.fil ? 0.8 : 1), vCorre = vAnda * (q.herb ? 4 : 3.2);
    const comp = o.comport361 || 'livre';
    s.t -= dt;
    if (s.t <= 0 || (s.alvo && Math.hypot(s.alvo[0] - s.ox, s.alvo[1] - s.oz) < 0.15 * Math.max(0.3, q.Hs))) {
      const r = Math.random(), pares = ST.ent.filter((x) => x !== e && x.k === 'animal' && especie(x.obj).id === sp.id && Math.hypot(x.root.position.x - e.root.position.x, x.root.position.z - e.root.position.z) < raio * 1.2);
      const filhosPerto = pares.filter((x) => especie(x.obj).fil === sp.fil);
      if (comp === 'parado') { s.modo = 'parado'; s.alvo = null; s.t = 3; }
      else if ((comp === 'borboletas' || (sp.fil && r < 0.25)) && comp !== 'andar') { s.modo = 'borboleta'; s.t = 6 + Math.random() * 6; }
      else if (filhosPerto.length && (sp.fil ? r < 0.6 : r < 0.18) && comp !== 'andar') { const p = filhosPerto[(Math.random() * filhosPerto.length) | 0]; s.modo = 'brincar'; s.par = p.obj.id; s.pega = Math.random() < 0.5; s.t = 4 + Math.random() * 4; }
      else if (r < (q.herb ? 0.45 : 0.55)) { s.modo = 'parado'; s.alvo = null; s.t = 2 + Math.random() * 5; }
      else { const a = Math.random() * TAU, d = Math.random() * raio; s.alvo = [Math.cos(a) * d, Math.sin(a) * d]; s.modo = Math.random() < (sp.fil ? 0.35 : 0.15) ? 'correr' : 'andar'; s.t = 8 + Math.random() * 6; }
    }
    let vAlvo = 0, alvo = s.alvo;
    if (s.modo === 'brincar') { const p = ST.ent.find((x) => x.obj.id === s.par); if (p) { const ps = ST.est[p.obj.id] || { ox: 0, oz: 0 }, bp = p.root.userData.base361, b = e.root.userData.base361; const px = bp.x + ps.ox - b.x, pz = bp.z + ps.oz - b.z;
        if (s.pega) alvo = [px, pz]; else { const dx = s.ox - px, dz = s.oz - pz, d = Math.hypot(dx, dz) || 1; alvo = [s.ox + dx / d * 2, s.oz + dz / d * 2]; } if (Math.hypot(alvo[0], alvo[1]) > raio) alvo = [alvo[0] * 0.5, alvo[1] * 0.5]; vAlvo = vCorre * 0.75; if (Math.hypot(px - s.ox, pz - s.oz) < q.Hs * 0.6) s.pega = !s.pega; } else s.modo = 'parado'; }
    else if (s.modo === 'borboleta') { const b = borboletaDe(e, s, dt); if (b) { alvo = [b[0], b[1]]; vAlvo = vCorre * 0.55; } }
    else if (s.modo === 'andar' || s.modo === 'correr') vAlvo = s.modo === 'correr' ? vCorre : vAnda;
    if (alvo && vAlvo) { const dx = alvo[0] - s.ox, dz = alvo[1] - s.oz, d = Math.hypot(dx, dz); if (d > 0.02) { const hd = Math.atan2(-dz, dx); let dh = hd - s.h; while (dh > Math.PI) dh -= TAU; while (dh < -Math.PI) dh += TAU; s.h += dh * Math.min(1, dt * 3); } else vAlvo = 0; }
    s.v += (vAlvo - s.v) * Math.min(1, dt * 2.5); s.ox += Math.cos(s.h) * s.v * dt; s.oz += -Math.sin(s.h) * s.v * dt;
    const dd = Math.hypot(s.ox, s.oz); if (dd > raio * 1.3) { s.ox *= raio * 1.3 / dd; s.oz *= raio * 1.3 / dd; }
    s.oy = (s.modo === 'brincar' || s.modo === 'borboleta') && sp.fil ? Math.abs(Math.sin(ST.t * 7 + e.obj.id.length)) * q.Hs * 0.15 * Math.min(1, s.v / vAnda) : 0;
    const b = e.root.userData.base361; e.root.position.set(b.x + s.ox, b.y + s.oy, b.z + s.oz); e.root.rotation.y = s.h;
    if (!perto) return;
    s.fase += s.v * dt / Math.max(0.05, q.Hs * 0.55) * 2.2; const amp = Math.min(0.6, s.v / vAnda * 0.35);
    e.pernas.forEach((g) => { const u = g.userData.perna361; if (u.z) g.rotation.y = Math.sin(s.fase * 2 + u.fase) * 0.3 * Math.min(1, s.v * 20); else g.rotation.z = Math.sin(s.fase + u.fase) * amp; });
    if (e.cauda) e.cauda.rotation.y = Math.sin(ST.t * (sp.fil ? 5 : 2)) * 0.35;
    if (e.pesc && e.pesc.userData.pescoco361.herb) { const alvoG = s.modo === 'parado' && s.v < 0.05 && !sp.fil ? -0.55 : 0; s.graze += (alvoG - s.graze) * Math.min(1, dt * 1.5); e.pesc.rotation.z = s.graze + Math.sin(ST.t * 0.7) * 0.05; }
    else if (e.pesc) e.pesc.rotation.y = Math.sin(ST.t * 0.5 + e.obj.id.length) * 0.35 * (s.v < 0.05 ? 1 : 0.2);
  }
  function borboletaDe(e, s, dt) {   /* borboleta "de brincadeira" em volta do animal (só no runtime, filha do próprio animal) */
    let b = ST.borbs.get(e.root); const T = window.THREE;
    if (!b && T) { const g = new T.Group(); const mt = new T.MeshBasicMaterial({ color: 0xf28c28, side: T.DoubleSide }); [-1, 1].forEach((z) => { const w = new T.Mesh(new T.PlaneGeometry(0.05, 0.05), mt); w.position.z = z * 0.025; w.rotation.x = -Math.PI / 2; w.userData.lado = z; g.add(w); }); g.userData.semPick = true; g.userData.borb361 = 1; e.root.parent.add(g); b = { g, t: Math.random() * 10 }; ST.borbs.set(e.root, b); }
    if (!b) return null; b.t += dt; const base = e.root.userData.base361, q = QV[especie(e.obj).id] || { Hs: 0.5 }, R = Math.max(0.6, q.Hs * 2.5);
    const bx = s.ox + Math.cos(b.t * 0.9) * R * 0.6 + Math.sin(b.t * 2.3) * 0.3, bz = s.oz + Math.sin(b.t * 0.7) * R * 0.6;
    b.g.position.set(base.x + bx, base.y + q.Hs * (0.8 + 0.5 * Math.sin(b.t * 1.7)), base.z + bz); b.g.children.forEach((w) => { w.rotation.x = -Math.PI / 2 + w.userData.lado * Math.sin(b.t * 18) * 0.9; }); b.g.visible = true;
    return [bx, bz];
  }
  function voar(e, s, dt, perto) {
    const o = e.obj, sp = especie(o), a = AV[sp.id] || AV.pombo, b = e.root.userData.base361, ativo = a.noite ? noite() : !noite(), vel = cl(a.env * 5, 3, 12);
    s.t -= dt; if (!s.pos) s.pos = [b.x, b.y, b.z];
    if (s.t <= 0) {
      if (!ativo || sp.fil || !a.voa || o.comport361 === 'parado') { s.modo = 'pousado'; s.t = 4 + Math.random() * 6; s.alvo = null; if (sp.fil || (a.ex.anda && ativo)) { const an = Math.random() * TAU; s.modo = 'andar'; s.alvo = [b.x + Math.cos(an) * 1.5, b.y, b.z + Math.sin(an) * 1.5]; } }
      else if (s.modo === 'voar') { s.modo = 'pousado'; s.t = 3 + Math.random() * 8; }
      else { const P = poleiros(o); const r = Math.random(); let alvo;
        if (a.ex.anda && r < 0.6) { const an = Math.random() * TAU; alvo = [s.pos[0] + Math.cos(an) * 3, b.y, s.pos[2] + Math.sin(an) * 3]; s.modo = 'andar'; s.t = 6; }
        else if (P.length && r < 0.75) { const p = P[(Math.random() * P.length) | 0]; alvo = [p.x, p.y, p.z]; s.modo = 'voar'; s.t = 30; }
        else if (r < 0.9) { alvo = [b.x, b.y, b.z]; s.modo = 'voar'; s.t = 30; }
        else { const an = Math.random() * TAU; alvo = [s.pos[0] + Math.cos(an) * 1, b.y, s.pos[2] + Math.sin(an) * 1]; s.modo = 'andar'; s.t = 4; }
        s.alvo = alvo; s.ini = s.pos.slice(); s.u = 0; }
    }
    let bater = 0;
    if (s.modo === 'voar' && s.alvo) { const d = Math.hypot(s.alvo[0] - s.ini[0], s.alvo[2] - s.ini[2]) + 0.5; s.u = Math.min(1, s.u + dt * vel / d); const u = s.u, alt = Math.max(s.ini[1], s.alvo[1]) + Math.min(6, d * 0.25) + (a.ex.plana ? 6 : 1);
      s.pos = [s.ini[0] + (s.alvo[0] - s.ini[0]) * u, s.ini[1] + (s.alvo[1] - s.ini[1]) * u + Math.sin(u * Math.PI) * (alt - Math.max(s.ini[1], s.alvo[1])), s.ini[2] + (s.alvo[2] - s.ini[2]) * u];
      s.h = Math.atan2(-(s.alvo[2] - s.ini[2]), s.alvo[0] - s.ini[0]); bater = a.ex.plana && u > 0.15 && u < 0.85 ? 0.15 : 1; if (a.ex.morcego) s.pos[1] += Math.sin(ST.t * 9) * 0.15; if (u >= 1) { s.modo = 'pousado'; s.t = 3 + Math.random() * 8; } }
    else if (s.modo === 'andar' && s.alvo) { const dx = s.alvo[0] - s.pos[0], dz = s.alvo[2] - s.pos[2], d = Math.hypot(dx, dz); if (d > 0.05) { const v = Math.max(0.1, a.L * 0.8); s.pos[0] += dx / d * v * dt; s.pos[2] += dz / d * v * dt; s.h = Math.atan2(-dz, dx); s.pos[1] = s.alvo[1] + (sp.fil ? Math.abs(Math.sin(ST.t * 8)) * a.L * 0.2 : 0); } else s.modo = 'pousado'; }
    e.root.position.set(s.pos[0], s.pos[1], s.pos[2]); e.root.rotation.y = s.h; if (!perto) return;
    const f = a.ex.paira ? 40 : a.L < 0.3 ? 14 : a.L < 0.6 ? 7 : 4;
    e.asas.forEach((g) => { const z = g.userData.asa361.lado, voa = s.modo === 'voar' || a.ex.paira && s.modo !== 'pousado'; g.rotation.x = voa ? z * Math.sin(ST.t * f) * 0.9 * bater + z * (bater < 1 ? 0.05 : 0) : z * 0.25; g.rotation.y = voa ? 0 : -z * 1.35; });   /* pousada: asa dobrada para trás, junto ao corpo */
    if (e.pesc) e.pesc.rotation.z = s.modo !== 'voar' && Math.sin(ST.t * 1.3 + e.obj.id.length) > 0.6 ? -0.7 : 0;   /* bica o chão */
  }
  function enxame(e, dt, perto) {
    const o = e.obj, sp = especie(o), s0 = IV[sp.id] || IV.abelha, R = num(o.raio361, s0.mov === 'trilha' ? 0.6 : 1.5), t = ST.t, fl = s0.mov === 'flores' ? (e._fl || (e._fl = flores(o))) : null, b = e.root.userData.base361, noi = noite();
    e.inds.forEach((g) => { const u = g.userData.ind361; let x, y, z, x2, z2;
      if (sp.fil || s0.mov === 'parado') { x = Math.cos(u.f) * R * 0.3; z = Math.sin(u.f) * R * 0.3; y = 0; x2 = x + Math.cos(u.f + t * 0.1); z2 = z; }
      else if (s0.mov === 'trilha' || s0.mov === 'anda') { const a = u.f + t * (s0.mov === 'trilha' ? 0.25 : 0.08) * u.a; x = Math.cos(a) * R * (0.5 + 0.5 * Math.sin(u.b + a * 2)); z = Math.sin(a) * R * 0.6; y = 0; x2 = Math.cos(a + 0.05) * R; z2 = Math.sin(a + 0.05) * R * 0.6; }
      else if (s0.mov === 'salta') { const ph = (t * 0.6 * u.a + u.f) % 3; x = Math.cos(u.f + Math.floor(t * 0.2 * u.a)) * R * 0.6; z = Math.sin(u.f * 2 + Math.floor(t * 0.2 * u.a)) * R * 0.6; y = ph < 0.4 ? Math.sin(ph / 0.4 * Math.PI) * 0.15 : 0; x2 = x + 1; z2 = z; }
      else if (fl && fl.length) { const ff = fl[(u.i) % fl.length], cyc = ((t * 0.12 * u.a + u.f) % 2), k = cyc < 1 ? cyc : 2 - cyc, kk = k * k * (3 - 2 * k); const fx = ff.x - b.x, fz = ff.z - b.z, fy = ff.y - b.y; x = fx * kk + Math.sin(t * 3 + u.f) * 0.06; z = fz * kk + Math.cos(t * 2.7 + u.f) * 0.06; y = 0.3 + (fy - 0.3) * kk + Math.sin(kk * Math.PI) * 0.6; x2 = fx * (cyc < 1 ? 1 : -1) * 0.1 + x; z2 = fz * (cyc < 1 ? 1 : -1) * 0.1 + z; }
      else { const lento = s0.mov === 'voa-lento' || s0.mov === 'brilha', w = lento ? 0.35 : 1.2; x = Math.sin(t * 0.7 * u.a * w + u.f) * R + Math.sin(t * 2.1 * w + u.f * 3) * R * 0.2; z = Math.cos(t * 0.5 * u.b * w + u.f * 2) * R; y = 0.5 + Math.sin(t * 0.9 * w + u.f) * 0.35 + (s0.mov === 'brilha' ? 0.4 : 0) + (lento ? Math.abs(Math.sin(t * 6 + u.f)) * 0.05 : 0);
        x2 = Math.sin((t + 0.05) * 0.7 * u.a * w + u.f) * R + Math.sin((t + 0.05) * 2.1 * w + u.f * 3) * R * 0.2; z2 = Math.cos((t + 0.05) * 0.5 * u.b * w + u.f * 2) * R; }
      g.position.set(x, y, z); g.rotation.y = Math.atan2(-(z2 - z), x2 - x) - e.root.rotation.y;
      if (perto) g.children.forEach((ch) => { const a = ch.userData && ch.userData.asa361; if (a) ch.rotation.x = a.lado * Math.sin(t * (s0.mov === 'voa-lento' ? 9 : 60) + u.f) * (s0.mov === 'voa-lento' ? 0.9 : 0.5); });
    });
    e.brilho.forEach((m) => { m.visible = noi && Math.sin(ST.t * 2 + m.id) > 0.2; });
  }
  function balancar(e, dt) { e.bal.forEach((g) => { const u = g.userData.balanco361; g.rotation.z = u.base + Math.sin(ST.t * 1.3 + u.f) * 0.05 + Math.sin(ST.t * 2.9 + u.f * 2) * 0.02; }); }
  function aranhaVive(e, s, dt, perto) {
    const b = e.root.userData.base361; if (s.teia === undefined) { s.teia = null; const m = mapa(); const t = m && (m.objects || []).find((x) => x.tipo === 'teia361' && Math.hypot(num(x.x, 0) - num(e.obj.x, 0), num(x.y, 0) - num(e.obj.y, 0)) < 0.8); if (t) { const r = ST.ent.find((x) => x.obj.id === t.id); let cen = null; if (r) r.root.traverse((x) => { if (x.userData && x.userData.centro361) cen = x.userData.centro361; }); if (cen && r) { const v = new window.THREE.Vector3(cen[0], cen[1], cen[2]); r.root.localToWorld(v); s.teia = [v.x, v.y, v.z]; } } }
    if (s.teia) { e.root.position.set(s.teia[0], s.teia[1] - 0.01, s.teia[2]); e.root.rotation.z = Math.PI / 2; if (perto) e.pernas.forEach((g) => { g.rotation.y = Math.sin(ST.t * 0.5 + g.id) * 0.05; }); return; }
    vagar(e, s, dt, perto);
  }
  let _ult = 0;
  function quadro(dt, view, eng) {
    if (!eng || !eng._group) return; dt = Math.min(dt || 0.016, 0.1); ST.t += dt;
    if (ST.t - ST.ult > 0.6 || !ST.ult) { ST.ult = ST.t; scan(eng); }
    if (!ST.ent.length) return; const cam = eng.camera3 || eng.camera, cp = cam && cam.position; void _ult;
    ST.ent.forEach((e) => {
      if (!e.root.parent) return; const b = e.root.userData.base361, d = cp ? Math.hypot(cp.x - b.x, cp.z - b.z) : 0; if (d > 60 && e.k !== 'ave') return; const perto = d < 25;
      try { const s = estado(e);
        if (e.k === 'animal') { const sp = especie(e.obj); if (sp.id === 'cobra') { vagar(e, s, dt, false); if (perto) e.segs.forEach((g) => { const u = g.userData.seg361; g.position.z = Math.sin(u.i * 0.7 - ST.t * 4 * Math.min(1, s.v * 4 + 0.15)) * 0.06 * (u.i / u.n + 0.2) * (e.obj.largura || 1.5); }); }
          else if (sp.id === 'jamanta') { vagar(e, s, dt, false); e.root.position.y = b.y + Math.sin(ST.t * 0.6) * 0.2; e.asas.forEach((g) => { g.rotation.x = g.userData.asa361.lado * Math.sin(ST.t * 1.6) * 0.45; }); }
          else { vagar(e, s, dt, perto); if (sp.id === 'escorpiao' && perto) e.pinca.forEach((g) => { g.rotation.y = g.userData.pinca361.z * (0.2 + 0.2 * Math.sin(ST.t * 1.3)); }); } }
        else if (e.k === 'ave') voar(e, s, dt, perto);
        else if (e.k === 'inseto') enxame(e, dt, perto);
        else if (e.k === 'flor') { if (perto) balancar(e, dt); }
        else if (e.k === 'aranha') aranhaVive(e, s, dt, perto);
      } catch (er) { if (!ST.erro) { ST.erro = true; console.warn('[Fauna361]', er); } }
    });
  }
  (function gancho(k) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (E._fa361) return; E._fa361 = true; E.porQuadro.push((dt, view, eng) => { try { quadro(dt, view, eng); } catch (e) { /* ignora */ } }); })(0);

  /* ══════════════ painéis e registro ══════════════ */
  const linha = (rot, html, tit) => '<label class="map-panel-field"' + (tit ? ' title="' + esc(tit) + '"' : '') + '><span>' + rot + '</span>' + html + '</label>';
  const selCompor = (obj, ops) => linha('Comportamento', '<select class="fa361-comp">' + ops.map(([v, r]) => '<option value="' + v + '"' + ((obj.comport361 || 'livre') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select>');
  const ligarComum = (panel, obj, salvar) => { const c = panel.querySelector('.fa361-comp'), r = panel.querySelector('.fa361-raio'), q = panel.querySelector('.fa361-qtd');
    if (c) c.addEventListener('change', () => { salvar({ comport361: c.value }); delete ST.est[obj.id]; }); if (r) r.addEventListener('change', () => salvar({ raio361: +r.value })); if (q) q.addEventListener('change', () => salvar({ qtd361: +q.value })); };
  (function registrar(n) {
    const O = OD(); if (!O || !O.registrar) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (O.REG.animal361) return;
    const modA = {};
    QUA.forEach((a) => { const s = QV[a[0]], comp = s.L * 1.25 + s.cab * 2.2 + Math.max(0, Math.cos(s.pesc[1] * D2R)) * s.pesc[0], alt = s.Hs * (1 + s.pesc[0] / s.Hs * Math.sin(s.pesc[1] * D2R) * 0.9 + 0.25);
      modA[s.id] = { rotulo: s.nome + ' — adulto (≈ ' + (Math.round(comp * 100) / 100).toString().replace('.', ',') + ' m)', w: comp, d: s.Hs * s.ry * 2.2 + (s.ex.chifres === 'bufalo' ? s.cab * 3 : 0), h: alt, build: (P, c) => quadrupede(P, c, s, false) };
      modA[s.id + '-filhote'] = { rotulo: s.nome + ' — filhote', w: comp * s.fil, d: (s.Hs * s.ry * 2.2) * s.fil, h: alt * s.fil * (s.herb ? 1.1 : 1), build: (P, c) => quadrupede(P, c, s, true) }; });
    modA.avestruz = { rotulo: 'Avestruz — adulto (2,4 m)', w: 1.2, d: 0.9, h: 2.4, build: (P, c) => avestruz(P, c, false) }; modA['avestruz-filhote'] = { rotulo: 'Avestruz — filhote', w: 0.4, d: 0.3, h: 0.8, build: (P, c) => avestruz(P, c, true) };
    modA.cobra = { rotulo: 'Cobra — adulta (1,5 m)', w: 1.5, d: 0.08, h: 0.06, build: (P, c) => cobra(P, c, { cor: 0x6b5a2a, cor2: 0x3a2a10 }) }; modA['cobra-filhote'] = { rotulo: 'Cobra — filhote', w: 0.35, d: 0.03, h: 0.02, build: (P, c) => cobra(P, c, { cor: 0x8a7a3a, cor2: 0x4a3a1a }) };
    modA.escorpiao = { rotulo: 'Escorpião — adulto (≈ 7 cm)', w: 0.14, d: 0.08, h: 0.06, build: (P, c) => escorpiao(P, c, false) }; modA['escorpiao-filhote'] = { rotulo: 'Escorpião — filhote', w: 0.04, d: 0.025, h: 0.02, build: (P, c) => escorpiao(P, c, true) };
    modA.jamanta = { rotulo: 'Jamanta (raia-manta) — adulta (4 m de envergadura)', w: 4, d: 4, h: 0.6, build: (P, c) => jamanta(P, c, false) }; modA['jamanta-filhote'] = { rotulo: 'Jamanta — filhote (1,5 m)', w: 1.5, d: 1.5, h: 0.25, build: (P, c) => jamanta(P, c, true) };
    O.registrar('animal361', { rotulo: 'Animal (leão, cavalo, girafa, gato… — filhote e adulto, com vida própria)', padrao: 'cavalo', icone: '🦁', modelos: modA,
      painelExtra: (obj) => '<div class="map-panel-section fa361">' + selCompor(obj, [['livre', 'Vida própria (anda, corre, para, brinca)'], ['andar', 'Só andar pelo habitat'], ['borboletas', 'Brincar com borboletas'], ['parado', 'Parado']]) + linha('Raio do habitat (m)', '<input type="number" class="fa361-raio" min="0.3" max="80" step="0.5" value="' + num(obj.raio361, '') + '" placeholder="automático">') + '<div style="font-size:11px;opacity:.75">Filhotes da mesma espécie por perto brincam de pega-pega; adultos às vezes também.</div></div>',
      wireExtra: (panel, obj, ctx, salvar) => ligarComum(panel, obj, salvar) });
    const modB = {}; AVE.forEach((a) => { const s = AV[a[0]]; modB[s.id] = { rotulo: s.nome + ' — adulto' + (s.noite ? ' (noturno)' : ''), w: s.L * 1.1, d: s.env * 0.6, h: s.pern + s.L * 0.6 + s.pesc, build: (P, c) => ave(P, c, s, false) }; modB[s.id + '-filhote'] = { rotulo: s.nome + ' — filhote', w: s.L * 0.5, d: s.env * 0.2, h: (s.pern + s.L * 0.6 + s.pesc) * 0.45, build: (P, c) => ave(P, c, s, true) }; });
    O.registrar('ave361', { rotulo: 'Ave (pombo, águia, garça, coruja, morcego…) — voa entre janelas e árvores', padrao: 'pombo', icone: '🕊️', modelos: modB,
      painelExtra: (obj) => '<div class="map-panel-section fa361">' + selCompor(obj, [['livre', 'Rotina própria (voa, pousa, bica)'], ['parado', 'Pousada']]) + '<div style="font-size:11px;opacity:.75">Poleiros: peitoris das janelas e copas das árvores num raio de 40 m. Coruja e morcego saem à noite.</div></div>',
      wireExtra: (panel, obj, ctx, salvar) => ligarComum(panel, obj, salvar) });
    const modI = {}; INS.forEach((a) => { const s = IV[a[0]]; modI[s.id] = { rotulo: s.nome + ' — grupo de ' + s.qtd, w: 0.6, d: 0.6, h: 0.6, build: (P, c) => insetos(P, c, s, false) }; modI[s.id + '-filhote'] = { rotulo: s.nome + ' — ' + s.fil, w: 0.3, d: 0.3, h: 0.05, build: (P, c) => insetos(P, c, s, true) }; });
    O.registrar('inseto361', { rotulo: 'Insetos (borboleta, abelha, libélula, vaga-lume…) — em grupo, com rotina', padrao: 'borboleta', icone: '🦋', modelos: modI,
      painelExtra: (obj) => '<div class="map-panel-section fa361">' + linha('Quantidade', '<input type="number" class="fa361-qtd" min="1" max="40" step="1" value="' + num(obj.qtd361, (IV[OD().modeloDe(obj).replace(/-filhote$/, '')] || { qtd: 4 }).qtd) + '">') + linha('Raio da área (m)', '<input type="number" class="fa361-raio" min="0.2" max="20" step="0.1" value="' + num(obj.raio361, '') + '" placeholder="automático">') + '<div style="font-size:11px;opacity:.75">As abelhas vão às flores do mapa (objeto Flor) e voltam. Vaga-lumes piscam à noite.</div></div>',
      wireExtra: (panel, obj, ctx, salvar) => ligarComum(panel, obj, salvar) });
    const modS = {}; Object.keys(ARA).forEach((k) => { const a = ARA[k]; modS[k] = { rotulo: a[0], w: a[4], d: a[4], h: a[1] * 0.9, build: (P, c) => aranha(P, c, k, false) }; modS[k + '-filhote'] = { rotulo: a[0].split(' —')[0] + ' — filhote', w: a[4] * 0.3, d: a[4] * 0.3, h: a[1] * 0.3, build: (P, c) => aranha(P, c, k, true) }; });
    O.registrar('aranha361', { rotulo: 'Aranha (de jardim, armadeira, caranguejeira, viúva-negra…)', padrao: 'jardim', icone: '🕷️', modelos: modS, painelExtra: (obj) => '<div class="map-panel-section fa361" style="font-size:11px;opacity:.8">Posta a menos de 80 cm de uma Teia, fica no centro dela; senão, anda pelo lugar.</div>' });
    const modT = {}; Object.keys(TEIAS).forEach((k) => { modT[k] = { rotulo: 'Teia ' + TEIAS[k].toLowerCase(), w: 0.5, d: k === 'lencol' ? 0.5 : 0.1, h: 0.5, semProto353: true, build: (P, c) => teia(P, Object.assign({}, c, { obj: Object.assign({}, c.obj, { forma361: k }) })) }; });
    O.registrar('teia361', { rotulo: 'Teia de aranha (formatos e pontos de fixação)', padrao: 'orbicular', icone: '🕸️', modelos: modT,
      painelExtra: (obj) => { const k = OD().modeloDe(obj), m = OD().REG.teia361.modelos[k], A = Array.isArray(obj.ancoras361) && obj.ancoras361.length >= 3 ? obj.ancoras361 : ancorasPadrao(k, obj.largura || m.w, obj.altura || m.h);
        return '<div class="map-panel-section fa361"><div style="font-weight:600;font-size:12px">📍 Pontos de fixação (cm, a partir do centro da base)</div>' + A.map((p, i) => '<div style="display:flex;gap:3px;align-items:center;font-size:11px">' + (i + 1) + ' ' + ['x', 'y', 'z'].map((ax, j) => '<input type="number" step="1" class="fa361-anc" data-i="' + i + '" data-j="' + j + '" value="' + Math.round(p[j] * 100) + '" style="width:58px" title="' + ax + '">').join('') + '</div>').join('')
          + '<div style="display:flex;gap:4px;margin-top:4px;flex-wrap:wrap"><button type="button" class="fa361-mais">➕ Ponto</button><button type="button" class="fa361-menos">➖ Ponto</button><button type="button" class="fa361-reset">↺ Padrão</button><button type="button" class="fa361-prender" title="No 3D: procura paredes e objetos em volta e prende os pontos neles">📌 Prender nas superfícies</button></div></div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { const k = OD().modeloDe(obj), m = OD().REG.teia361.modelos[k], atual = () => (Array.isArray(obj.ancoras361) && obj.ancoras361.length >= 3 ? obj.ancoras361 : ancorasPadrao(k, obj.largura || m.w, obj.altura || m.h)).map((p) => p.slice());
        panel.querySelectorAll('.fa361-anc').forEach((inp) => inp.addEventListener('change', () => { const A = atual(); A[+inp.dataset.i][+inp.dataset.j] = (+inp.value || 0) / 100; salvar({ ancoras361: A }); }));
        const bt = (s, f) => { const b = panel.querySelector(s); if (b) b.onclick = f; };
        bt('.fa361-mais', () => { const A = atual(); const p = A[A.length - 1]; A.push([p[0] * -0.8, p[1], p[2] * -0.8 + 0.05]); salvar({ ancoras361: A }); });
        bt('.fa361-menos', () => { const A = atual(); if (A.length > 3) A.pop(); salvar({ ancoras361: A }); });
        bt('.fa361-reset', () => salvar({ ancoras361: undefined }));
        bt('.fa361-prender', () => { const A = prenderTeia(obj, atual()); if (A) salvar({ ancoras361: A }); }); } });
    const modF = {}; Object.keys(FLO).forEach((k) => { const [rot, w, h] = FLO[k]; modF[k] = { rotulo: rot, w, d: k === 'canteiro' ? 0.6 : w, h, build: (P, c) => flor(P, c, k) }; modF[k + '-filhote'] = { rotulo: rot.split(' —')[0] + ' — muda', w: w * 0.4, d: (k === 'canteiro' ? 0.6 : w) * 0.4, h: h * 0.35, build: (P, c) => flor(P, c, k) }; });
    O.registrar('flor361', { rotulo: 'Flor (girassol, rosa, margarida, tulipa, orquídea, lírio, hibisco, lavanda, canteiro)', padrao: 'margarida', icone: '🌼', modelos: modF });
  })(0);
  /* "📌 Prender nas superfícies": raios do centro da teia na direção de cada ponto; o 1º obstáculo (parede/objeto, menos a própria teia) a ≤ 2 m vira o ponto */
  function prenderTeia(obj, A) {
    const V = window.View3D, eng = V && V._engine, T = window.THREE; if (!eng || !eng._ready || !T) { try { Utils.toast('Abra o "Ver em 3D" para prender a teia nas superfícies.', { type: 'error' }); } catch (e) { /* ignora */ } return null; }
    let raiz = null; eng._group.children.forEach((r) => { if (r.userData && r.userData.odObjId === obj.id) raiz = r; }); if (!raiz) return null;
    const alvos = []; eng._group.traverse((x) => { if (x.isMesh && x.visible && !x.userData.semPick) { let p = x; while (p && p !== raiz) p = p.parent; if (p !== raiz) alvos.push(x); } });
    const cen = A.reduce((s, p) => [s[0] + p[0] / A.length, s[1] + p[1] / A.length, s[2] + p[2] / A.length], [0, 0, 0]), o = raiz.localToWorld(new T.Vector3(cen[0], cen[1], cen[2])), rc = new T.Raycaster(); let n = 0;
    const out = A.map((p) => { const w = raiz.localToWorld(new T.Vector3(p[0], p[1], p[2])), dir = w.clone().sub(o).normalize(); rc.set(o, dir); rc.far = 2; const h = rc.intersectObjects(alvos, false)[0]; if (!h) return p; n++; const l = raiz.worldToLocal(h.point.clone()); return [l.x, l.y, l.z]; });
    try { Utils.toast(n ? '📌 ' + n + ' ponto(s) presos nas superfícies em volta.' : 'Nenhuma superfície a menos de 2 m na direção dos pontos.', { type: n ? 'info' : 'error' }); } catch (e) { /* ignora */ }
    return n ? out : null;
  }
  window.Fauna361 = { QV, AV, IV, ARA, TEIAS, FLO, ST, quadro, scan, poleiros, flores, ancorasPadrao, prenderTeia, noite };
})();
