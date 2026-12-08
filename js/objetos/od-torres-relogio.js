/* =====================================================================================================================
 * js/objetos/od-torres-relogio.js — [237ª rodada, 13/10/2026] TORRES DO RELÓGIO (window.ODTorresRelogio).
 *
 * Pedido: "Deve ter uma torre do relógio que é possível subir nela por escadarias internas e ver os mecanismos do relógio funcionando,
 * ponteiros se movendo, badaladas e toque a cada hora atingida." + "pesquise sobre todos os tipos que há [...] Implemente cada um como um
 * objeto à parte, com suas características e peculiaridades." Pesquisa: §50.
 *
 * TIPOS (cada um um objeto à parte):
 *   torre-relogio-vitoriana   neogótica (como a Elizabeth Tower, 1859): fuste de calcário com painéis, 4 mostradores de vidro opalino
 *                             iluminados à noite, campanário com arcos ogivais e flecha de ferro fundido com pináculos. Máquina de TRÊS
 *                             trens (marcha, horas e quartos) com ESCAPE DE GRAVIDADE DE TRÊS PERNAS DUPLO (Denison, 1854) e pêndulo de
 *                             3,9 m (uma batida a cada 2 s); sino das horas + 4 sinos dos quartos: Carrilhão de Westminster.
 *   torre-relogio-campanario  campanile medieval italiano: fuste de tijolos esbelto com lesenas e arcadas cegas, cela sineira com arcos
 *                             plenos, coroamento com merlões guelfos e ameias. Mostrador de 24 HORAS com UM SÓ PONTEIRO (como os relógios
 *                             italianos dos séculos XIV–XV) e escape de VERGE E FOLIOT (barra horizontal com pesos reguladores que
 *                             oscila — antes do pêndulo). Um sino, batidas das horas.
 *   torre-relogio-estacao     torre de estação ferroviária inglesa (como a da Estação da Luz, 1901): tijolo aparente vermelho com faixas
 *                             e cunhais de pedra, 4 mostradores em molduras de pedra, telhado em pirâmide de ardósia com lanternim e
 *                             cata-vento. Escape de ÂNCORA (recuo) com pêndulo de 2,24 m (1,5 s por batida). Um sino.
 *   torre-relogio-praca       torre art déco de praça (Brasil, anos 1930–50): concreto com aletas verticais e recuos escalonados,
 *                             mostradores de traços geométricos sem algarismos. Relógio ELÉTRICO MESTRE–ESCRAVO: o relógio mestre manda
 *                             um impulso a cada 30 s e os ponteiros avançam em SALTOS (catraca de 120 dentes). Carrilhão eletrônico
 *                             (Westminster) por alto-falantes cornetas no topo.
 *   torre-relogio-mourisca    neomourisca/otomana (como a de Esmirna, 1901): planta OCTOGONAL, quatro andares com arcos em ferradura e
 *                             faixas alternadas, cúpula e fonte na base. Escape de âncora com pêndulo de 1 m; bate as horas e uma
 *                             batida na meia hora.
 * EM TODAS: escada interna em lances retos junto às paredes, com patamares nos cantos, até a SALA DA MÁQUINA (máquina funcionando: pêndulo,
 *   escape, trens de engrenagens, volante de aletas, roda contadora, hastes de transmissão até os mostradores, pesos com cabos) e daí ao
 *   CAMPANÁRIO (sinos com martelos). Ponteiros pela hora do cenário (TimeManager.horaExata). A cada hora cheia: badaladas (N batidas); nos
 *   tipos com carrilhão, os quartos também. Colisão: paredes, lances, patamares e guarda-corpos (Estruturas). Painel: badalar agora,
 *   silenciar, subir à sala da máquina / ao campanário. Tecla E na torre: tocar as badaladas da hora.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.ODCivico) return;
  const OD = window.ObjDet, C = window.ODCivico, TAU = Math.PI * 2, cl = C.cl;

  /* ═════════════════════════════ tipos ═════════════════════════════ */
  const WEST = [[415.3, 370, 329.6, 246.9]];   /* sol#4, fá#4, mi4, si3 */
  const SEQ = [[0, 1, 2, 3], [2, 0, 1, 3], [2, 1, 0, 2], [0, 2, 1, 3], [3, 1, 0, 2]];
  const TIPOS = {
    'torre-relogio-vitoriana': { rot: 'Torre do relógio vitoriana (neogótica, escape de gravidade, carrilhão de Westminster)', W: 10, D: 10, H: 56, par: 0.6, oct: false, fMec: 0.6, fDial: 0.7, fSino: 0.78, escape: 'gravidade', T: 4.0, Lp: 3.9, sinoF: 165, quartos: 'westminster', meia: false, um: false, h24: false,
      cor: 0xd6c7a1, cor2: 0xb9a77d, ouro: 0xc8a24a, teto: 0x3a3f47, info: 'Máquina de três trens com escape de gravidade de três pernas duplo (Denison, 1854): o pêndulo recebe o mesmo impulso dos braços de gravidade, qualquer que seja a força que chega pelo trem de engrenagens — vento e gelo nos ponteiros não alteram a marcha.' },
    'torre-relogio-campanario': { rot: 'Campanário medieval italiano (24 horas, um ponteiro, verge e foliot)', W: 7, D: 7, H: 42, par: 0.8, oct: false, fMec: 0.58, fDial: 0.66, fSino: 0.76, escape: 'foliot', T: 6.0, Lp: 0, sinoF: 233, quartos: null, meia: false, um: true, h24: true,
      cor: 0x9b4a32, cor2: 0x7f3a26, ouro: 0xd9b45a, teto: 0x6b3b2a, info: 'Escape de verge e foliot (séc. XIV): a roda de coroa empurra as paletas do eixo vertical (verge) e a barra horizontal (foliot) oscila; os pesos na barra regulam a marcha. Mostrador de 24 horas com um só ponteiro, como nos relógios italianos medievais.' },
    'torre-relogio-estacao': { rot: 'Torre do relógio de estação ferroviária (tijolo inglês, escape de âncora)', W: 8, D: 8, H: 36, par: 0.5, oct: false, fMec: 0.6, fDial: 0.7, fSino: 0.8, escape: 'ancora', T: 3.0, Lp: 2.24, sinoF: 262, quartos: null, meia: false, um: false, h24: false,
      cor: 0x9c3d2a, cor2: 0xece2cf, ouro: 0xd4af37, teto: 0x3b4252, info: 'Escape de âncora (recuo): as duas paletas da âncora entram e saem dos dentes da roda de escape a cada oscilação do pêndulo de 2,24 m (1,5 s por batida) — o tique-taque característico.' },
    'torre-relogio-praca': { rot: 'Torre do relógio art déco de praça (relógio elétrico mestre–escravo, carrilhão eletrônico)', W: 4.6, D: 4.6, H: 22, par: 0.3, oct: false, fMec: 0.55, fDial: 0.72, fSino: 0.82, escape: 'eletrico', T: 2.0, Lp: 0, sinoF: 330, quartos: 'westminster', meia: false, um: false, h24: false,
      cor: 0xd8d3c8, cor2: 0xb8b0a2, ouro: 0xc9a227, teto: 0x6b7280, info: 'Relógio elétrico mestre–escravo: o relógio mestre (pêndulo de 1 s, no armário) fecha um contato a cada 30 s; o eletroímã do relógio escravo avança a catraca de 120 dentes e os ponteiros andam em saltos de meio minuto.' },
    'torre-relogio-mourisca': { rot: 'Torre do relógio neomourisca (octogonal, arcos em ferradura, fonte)', W: 7.5, D: 7.5, H: 26, par: 0.5, oct: true, fMec: 0.5, fDial: 0.72, fSino: 0.8, escape: 'ancora', T: 2.0, Lp: 1.0, sinoF: 294, quartos: null, meia: true, um: false, h24: false,
      cor: 0xe8dcc4, cor2: 0xb5523b, ouro: 0xc8a24a, teto: 0x7c8b8a, info: 'Planta octogonal com quatro andares de arcos em ferradura; escape de âncora com pêndulo de 1 m (1 s por batida). Bate as horas e uma batida na meia hora.' },
  };

  /* ═════════════════════════════ layout (escada em espiral quadrada) ═════════════════════════════ */
  function LAY(tipo, W, D, H) {
    const t = TIPOS[tipo], lado = Math.min(W, D), par = t.par;
    const Li = (lado - 2 * par) * (t.oct ? 0.9 : 1), a = Li / 2, ws = cl(Li * 0.24, 0.7, 1.15);
    const yMec = H * t.fMec, yDial = H * t.fDial, ySino = H * t.fSino, L = 2 * a - 2 * ws, rMax = cl(L * 0.62, 1.0, 3.8);
    const cant = [[-a + ws / 2, -a + ws / 2], [a - ws / 2, -a + ws / 2], [a - ws / 2, a - ws / 2], [-a + ws / 2, a - ws / 2]];
    const lances = [], patamares = [], planos = [], plataformas = [], seq = []; let y = 0, s = 0;
    [yMec, ySino].forEach((alvo, k) => {
      const nF = Math.max(1, Math.ceil((alvo - y) / rMax - 1e-6)), r = (alvo - y) / nF;
      for (let i = 0; i < nF; i++) { lances.push({ s, y0: y, y1: y + r }); seq.push({ tipo: 'lance', s, y0: y, y1: y + r }); y += r; s = (s + 1) % 4; patamares.push({ c: s, y }); }
      planos.push({ s, y }); seq.push({ tipo: 'plano', s, y, k }); s = (s + 1) % 4; patamares.push({ c: s, y }); plataformas.push({ y, k });
    });
    return { t, lado, par, Li, a, ws, L, yMec, yDial, ySino, H, cant, lances, patamares, planos, plataformas, seq, dDial: Math.min(lado * 0.78, t.oct ? lado * 0.42 : lado * 0.78) * (tipo === 'torre-relogio-praca' ? 0.82 : 1), pend: { x: 0, z: -Math.min(0.9, (L) / 2 - 0.4) } };
  }
  /** geometria de um lance no lado s: centro, eixo e sentido */
  function lanceGeo(Lo, s) {
    const a = Lo.a, ws = Lo.ws; if (s === 0) return { x: 0, z: -a + ws / 2, eixo: 'x', sobe: 1 }; if (s === 1) return { x: a - ws / 2, z: 0, eixo: 'z', sobe: 1 };
    if (s === 2) return { x: 0, z: a - ws / 2, eixo: 'x', sobe: -1 }; return { x: -a + ws / 2, z: 0, eixo: 'z', sobe: -1 };
  }
  /** [237ª] Grafo de navegação dos robôs pela escada: nós [x, z, y] (locais da torre). Porta → térreo → um nó em cada canto/patamar,
   *  seguindo os lances (o robô interpola a altura junto com o passo, como numa rampa) → sala da máquina → campanário. */
  function grafoTorre(Lo) {
    const c = Lo.cant, nos = [[0, Lo.lado / 2 + 1.3, 0], [0, Lo.a - 0.6, 0.62], [c[0][0], c[0][1], 0.62]], ar = [[0, 1], [1, 2]], out = { nos, arestas: ar, mec: 2, sino: 2 }; let u = 2;
    Lo.seq.forEach((st) => {
      if (st.tipo === 'lance') { const k = (st.s + 1) % 4; nos.push([c[k][0], c[k][1], st.y1 + 0.62]); ar.push([u, nos.length - 1]); u = nos.length - 1; return; }
      const G = lanceGeo(Lo, st.s), k = (st.s + 1) % 4; nos.push([G.x, G.z, st.y + 0.62]); const meio = nos.length - 1; ar.push([u, meio]);
      nos.push([G.x * 0.35, G.z * 0.35, st.y + 0.62]); ar.push([meio, nos.length - 1]); if (st.k === 0) out.mec = nos.length - 1; else out.sino = nos.length - 1;
      nos.push([c[k][0], c[k][1], st.y + 0.62]); ar.push([meio, nos.length - 1]); u = nos.length - 1;
    });
    return out;
  }
  /** borda interna do lance (guarda-corpo) */
  function bordaInterna(Lo, s) { const a = Lo.a, ws = Lo.ws, e = a - ws, i = -a + ws; if (s === 0) return [i, i, e, i]; if (s === 1) return [e, i, e, e]; if (s === 2) return [e, e, i, e]; return [i, e, i, i]; }

  /* ═════════════════════════════ geometrias ═════════════════════════════ */
  const _geo = new Map();
  /** Engrenagem (dentes trapezoidais) no plano XY, eixo em Z, espessura esp. */
  function engrenagem(T, r, n, esp, raios) {
    const k = 'eng' + r.toFixed(3) + '_' + n + '_' + esp.toFixed(3) + '_' + (raios || 0); if (_geo.has(k)) return _geo.get(k);
    const s = new T.Shape(), h = Math.min(r * 0.12, 0.03 + r * 0.04), ri = r - h;
    for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 0.25) / n * TAU, a2 = (i + 0.5) / n * TAU, a3 = (i + 0.75) / n * TAU; const P = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr]; const p0 = P(a0, ri), p1 = P(a1, r), p2 = P(a2, r), p3 = P(a3, ri); if (!i) s.moveTo(...p0); else s.lineTo(...p0); s.lineTo(...p1); s.lineTo(...p2); s.lineTo(...p3); }
    s.closePath();
    if (raios && r > 0.12) { const rr = ri * 0.78, nr = raios; for (let i = 0; i < nr; i++) { const a = i / nr * TAU + Math.PI / nr, w = TAU / nr * 0.32, hole = new T.Path(); hole.absarc(0, 0, rr, a - w, a + w, false); hole.absarc(0, 0, r * 0.22, a + w * 1.6, a - w * 1.6, true); hole.closePath(); s.holes.push(hole); } }
    const g = new T.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -esp / 2); _geo.set(k, g); return g;
  }
  /** Sino (perfil de um sino de igreja: lábio grosso, ombro e cabeça). d = diâmetro da boca. */
  function sinoGeo(T, d) {
    const k = 'sino' + d.toFixed(2); if (_geo.has(k)) return _geo.get(k); const r = d / 2;
    const p = [[0, d * 0.92], [r * 0.52, d * 0.9], [r * 0.6, d * 0.8], [r * 0.62, d * 0.55], [r * 0.72, d * 0.3], [r * 0.95, d * 0.08], [r, 0], [r * 0.9, 0.0], [r * 0.82, d * 0.06], [r * 0.6, d * 0.3], [r * 0.52, d * 0.55], [r * 0.5, d * 0.8], [0, d * 0.82]];
    const g = new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(x, y)), 28); _geo.set(k, g); return g;
  }
  /** Textura do mostrador: algarismos romanos (12 h), 24 h com algarismos romanos, ou traços art déco. */
  function texMostrador(T, estilo, cor) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), c = 256;
    g.fillStyle = estilo === 'deco' ? '#f4efe2' : '#f5f1e6'; g.beginPath(); g.arc(c, c, 252, 0, TAU); g.fill();
    g.strokeStyle = cor || '#1c1917'; g.fillStyle = cor || '#1c1917'; g.lineWidth = 6; g.beginPath(); g.arc(c, c, 244, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(c, c, 200, 0, TAU); g.stroke();
    const n = estilo === '24' ? 24 : 12, rom = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV'];
    for (let i = 0; i < 60; i++) { if (estilo === '24') break; const a = i / 60 * TAU, r0 = i % 5 ? 232 : 218; g.lineWidth = i % 5 ? 3 : 7; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * 242, c - Math.cos(a) * 242); g.stroke(); }
    for (let i = 1; i <= n; i++) {
      const a = i / n * TAU;
      if (estilo === 'deco') { const x = c + Math.sin(a) * 170, y = c - Math.cos(a) * 170; g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-7, -32, 14, i % 3 ? 40 : 64); g.restore(); continue; }
      g.save(); g.translate(c + Math.sin(a) * 160, c - Math.cos(a) * 160); g.rotate(a); g.font = 'bold ' + (n === 24 ? 26 : 50) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(rom[i - 1], 0, 0); g.restore();
    }
    if (estilo === '24') { for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; g.lineWidth = i % 4 ? 2 : 5; g.beginPath(); g.moveTo(c + Math.sin(a) * (i % 4 ? 232 : 220), c - Math.cos(a) * (i % 4 ? 232 : 220)); g.lineTo(c + Math.sin(a) * 242, c - Math.cos(a) * 242); g.stroke(); } g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.fillText('☀', c, c - 70); }
    g.beginPath(); g.arc(c, c, 14, 0, TAU); g.fill();
    const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; return tx;
  }

  /* ═════════════════════════════ exterior ═════════════════════════════ */
  function faces(Lo) { const h = Lo.lado / 2; return Lo.t.oct ? [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z]) => ({ x: x * h * 0.96, z: z * h * 0.96, ry: Math.atan2(x, z) })) : [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z]) => ({ x: x * h, z: z * h, ry: Math.atan2(x, z) })); }
  /** paredes do fuste de y0 a y1 (com porta na frente quando y0 = 0) */
  function fuste(P, Lo, mat, y0, y1, porta) {
    const h = Lo.lado / 2, p = Lo.par, hh = y1 - y0;
    if (Lo.t.oct) { const rf = h / Math.cos(Math.PI / 8), lf = 2 * h * Math.tan(Math.PI / 8); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, cx = Math.sin(a) * (h - p / 2), cz = Math.cos(a) * (h - p / 2); if (porta && i === 0) { const lv = 1.4, ls = (lf - lv) / 2; [-1, 1].forEach((sx) => P.caixa(ls, hh, p, cx + sx * (lv / 2 + ls / 2), y0 + hh / 2, cz, mat, { ry: a })); P.caixa(lv, hh - 2.6, p, cx, y0 + 2.6 + (hh - 2.6) / 2, cz, mat, { ry: a }); } else P.caixa(lf + 0.02, hh, p, cx, y0 + hh / 2, cz, mat, { ry: a }); } return rf; }
    P.caixa(Lo.lado, hh, p, 0, y0 + hh / 2, -h + p / 2, mat); P.caixa(p, hh, Lo.lado - 2 * p, -h + p / 2, y0 + hh / 2, 0, mat); P.caixa(p, hh, Lo.lado - 2 * p, h - p / 2, y0 + hh / 2, 0, mat);
    if (porta) { const lv = 1.4, ls = (Lo.lado - lv) / 2; [-1, 1].forEach((sx) => P.caixa(ls, hh, p, sx * (lv / 2 + ls / 2), y0 + hh / 2, h - p / 2, mat)); P.caixa(lv, hh - 2.6, p, 0, y0 + 2.6 + (hh - 2.6) / 2, h - p / 2, mat); }
    else P.caixa(Lo.lado, hh, p, 0, y0 + hh / 2, h - p / 2, mat);
    return h;
  }
  /** campanário vazado: pilares nos cantos + arcos */
  function celaSineira(P, Lo, mat, matArco, y0, y1, tipoArco) {
    const h = Lo.lado / 2, p = Lo.par, pil = Math.max(p * 1.4, Lo.lado * 0.16), hh = y1 - y0;
    if (Lo.t.oct) { for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, rr = h / Math.cos(Math.PI / 8) - pil / 2; P.caixa(pil * 0.8, hh, pil * 0.8, Math.sin(a) * rr, y0 + hh / 2, Math.cos(a) * rr, mat, { ry: a }); } P.cil(h / Math.cos(Math.PI / 8), h / Math.cos(Math.PI / 8), hh * 0.18, 0, y1 - hh * 0.09, 0, mat, { seg: 8, ry: Math.PI / 8 }); return; }
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => P.caixa(pil, hh, pil, sx * (h - pil / 2), y0 + hh / 2, sz * (h - pil / 2), mat));
    const vao = Lo.lado - 2 * pil, ha = hh * 0.22; faces(Lo).forEach((f) => {
      const dx = Math.sin(f.ry), dz = Math.cos(f.ry), cx = dx * (h - p / 2), cz = dz * (h - p / 2);
      P.caixa(vao, ha, p, cx, y1 - ha / 2, cz, mat, { ry: f.ry }); P.caixa(vao, 0.9, p, cx, y0 + 0.45, cz, mat, { ry: f.ry });   /* lintel e peitoril */
      const T = P.T, s = C.arcoShape(T, vao * 0.94, hh - ha - 0.9 + 0.02, tipoArco), furo = C.arcoShape(T, vao * 0.84, hh - ha - 0.9 - 0.1, tipoArco); s.holes.push(new T.Path(furo.getPoints(16)));
      const g = new T.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -0.06); P.add(g, matArco, cx + dx * 0.02, y0 + 0.9, cz + dz * 0.02, { ry: f.ry });
    });
  }
  /* [246ª] "Refaça as torres dos relógios, de modo que não haja planos cortando no interior e dê para ver todas as escadarias por dentro":
   * cornijas, frisos e faixas eram CAIXAS/CILINDROS MACIÇOS do tamanho da torre inteira — de dentro, cortavam a escada como lajes. Agora são
   * ANÉIS: só a faixa que sai da parede para fora (e a espessura da parede), com o miolo vazio. */
  function anelQ(P, L, hh, y, w, mat, Lo) {   /* anel quadrado: lado externo L, faixa de largura w para dentro (até a face interna da parede) */
    const inner = Math.max(0.2, Lo.lado - 2 * Lo.par + 0.02), ww = Math.max(0.02, (L - inner) / 2);
    P.caixa(L, hh, ww, 0, y, -(L - ww) / 2, mat); P.caixa(L, hh, ww, 0, y, (L - ww) / 2, mat);
    P.caixa(ww, hh, L - 2 * ww, -(L - ww) / 2, y, 0, mat); P.caixa(ww, hh, L - 2 * ww, (L - ww) / 2, y, 0, mat); void w;
  }
  function anelO(P, r, hh, y, mat, Lo) {   /* anel octogonal: raio externo r (circunscrito), miolo até a face interna da parede */
    const T = P.T, h = Lo.lado / 2, ri = Math.max(0.1, (h - Lo.par) / Math.cos(Math.PI / 8) + 0.01);
    const g = new T.LatheGeometry([new T.Vector2(ri, -hh / 2), new T.Vector2(r, -hh / 2), new T.Vector2(r, hh / 2), new T.Vector2(ri, hh / 2), new T.Vector2(ri, -hh / 2)], 8);
    P.add(g, mat, 0, y, 0, { ry: Math.PI / 8 });
  }
  function exterior(P, c, Lo, tipo) {
    const K = c.K, T = P.T, t = Lo.t, m = K.pintado(t.cor), m2 = K.pintado(t.cor2), ouro = K.metal(t.ouro, 0.3), teto = K.metal(t.teto, 0.55), H = Lo.H, h = Lo.lado / 2, yS = Lo.ySino, hS = (H - yS) * (tipo === 'torre-relogio-vitoriana' ? 0.42 : tipo === 'torre-relogio-mourisca' ? 0.45 : 0.55), yTopo = yS + hS + 1;
    /* base */
    if (t.oct) P.cil(h * 1.18, h * 1.22, 0.6, 0, 0.3, 0, m2, { seg: 8, ry: Math.PI / 8 }); else P.caixa(Lo.lado + 0.6, 0.6, Lo.lado + 0.6, 0, 0.3, 0, m2);
    fuste(P, Lo, m, 0.6, yS, true);
    /* porta (madeira) e degraus */
    P.caixa(1.3, 2.5, 0.08, 0, 0.6 + 1.25, h - Lo.par * 0.3, K.madeira(0x5a3a1e)); P.caixa(1.8, 0.3, 0.6, 0, 0.15, h + 0.55, m2);
    /* frisos / cornijas */
    [0.6, Lo.yMec - 0.5, Lo.yDial - Lo.dDial * 0.62, Lo.yDial + Lo.dDial * 0.62, yS].forEach((y) => { if (t.oct) anelO(P, h * 1.1, 0.3, y, m2, Lo); else anelQ(P, Lo.lado + 0.3, 0.3, y, 0, m2, Lo); });   /* [246ª] anéis (miolo vazio) */
    /* janelas estreitas (seteiras) ao longo da escada */
    for (let y = 4; y < Lo.yMec - 1; y += 3.6) faces(Lo).forEach((f, i) => { if (i === 0 && y < 4.5) return; P.caixa(0.22, 1.1, 0.06, Math.sin(f.ry) * (h + 0.005) + Math.cos(f.ry) * ((i % 2) - 0.5) * 0.6, y, Math.cos(f.ry) * (h + 0.005) - Math.sin(f.ry) * ((i % 2) - 0.5) * 0.6, K.pintado(0x1c1917), { ry: f.ry }); });
    if (tipo === 'torre-relogio-vitoriana') {
      /* painéis góticos (pilastras em cada canto e nervuras verticais) */
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => P.caixa(0.5, yS - 0.6, 0.5, sx * (h + 0.05), 0.6 + (yS - 0.6) / 2, sz * (h + 0.05), m2));
      faces(Lo).forEach((f) => { for (let k = -2; k <= 2; k++) { const dx = Math.sin(f.ry), dz = Math.cos(f.ry), ox = Math.cos(f.ry) * k * Lo.lado * 0.18, oz = -Math.sin(f.ry) * k * Lo.lado * 0.18; P.caixa(0.14, Lo.yMec - 3, 0.12, dx * (h + 0.04) + ox, 2 + (Lo.yMec - 3) / 2, dz * (h + 0.04) + oz, m2, { ry: f.ry }); } });
      celaSineira(P, Lo, m, ouro, yS, yS + hS, 'ogival');
      /* flecha de ferro fundido + pináculos */
      P.caixa(Lo.lado + 0.4, 0.5, Lo.lado + 0.4, 0, yS + hS + 0.25, 0, m2);
      C.piramide(P, teto, 0, yS + hS + 0.5, 0, Lo.lado * 0.9, H - (yS + hS + 0.5));
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => { P.cil(0.25, 0.25, 2.2, sx * (h - 0.3), yS + hS + 1.6, sz * (h - 0.3), m2, { seg: 8 }); C.piramide(P, ouro, sx * (h - 0.3), yS + hS + 2.7, sz * (h - 0.3), 0.5, 2.2); });
      P.cil(0.05, 0.05, 2.5, 0, H + 1.2, 0, ouro, { seg: 6 }); P.esfera(0.32, 0, H + 0.6, 0, ouro, { seg: 12 }); P.caixa(0.8, 0.08, 0.08, 0, H + 1.8, 0, ouro);
      faces(Lo).forEach((f) => { const dx = Math.sin(f.ry), dz = Math.cos(f.ry); P.caixa(Lo.dDial * 1.18, Lo.dDial * 1.18, 0.18, dx * (h + 0.08), Lo.yDial, dz * (h + 0.08), ouro, { ry: f.ry }); });
    } else if (tipo === 'torre-relogio-campanario') {
      /* lesenas e arcadas cegas */
      faces(Lo).forEach((f) => { const dx = Math.sin(f.ry), dz = Math.cos(f.ry); [-1, 1].forEach((k) => P.caixa(0.35, yS - 0.6, 0.1, dx * (h + 0.04) + Math.cos(f.ry) * k * (h - 0.2), 0.6 + (yS - 0.6) / 2, dz * (h + 0.04) - Math.sin(f.ry) * k * (h - 0.2), m2, { ry: f.ry })); for (let y = 8; y < yS - 2; y += 9) for (let k = -2; k <= 2; k++) P.toro(Lo.lado * 0.08, 0.06, dx * (h + 0.05) + Math.cos(f.ry) * k * Lo.lado * 0.17, y, dz * (h + 0.05) - Math.sin(f.ry) * k * Lo.lado * 0.17, m2, { ry: f.ry, arco: Math.PI, seg: 10 }); });
      celaSineira(P, Lo, m, m2, yS, yS + hS, 'pleno');
      /* coroamento: mísulas (machicólis) + merlões guelfos */
      P.caixa(Lo.lado + 0.9, 0.7, Lo.lado + 0.9, 0, yS + hS + 0.35, 0, m2); for (let i = 0; i < 6; i++) faces(Lo).forEach((f) => { const k = -0.5 + (i + 0.5) / 6, dx = Math.sin(f.ry), dz = Math.cos(f.ry); P.caixa(Lo.lado * 0.09, 1.0, 0.4, dx * (h + 0.25) + Math.cos(f.ry) * k * (Lo.lado + 0.6), yS + hS + 1.2, dz * (h + 0.25) - Math.sin(f.ry) * k * (Lo.lado + 0.6), m, { ry: f.ry }); });
      P.caixa(Lo.lado * 0.55, H - (yS + hS) - 1.2, Lo.lado * 0.55, 0, (H + yS + hS + 1.2) / 2 - 0.2, 0, m); C.piramide(P, teto, 0, H - 1.2, 0, Lo.lado * 0.62, 2.6); P.cil(0.04, 0.04, 1.6, 0, H + 1.9, 0, ouro, { seg: 6 });
      faces(Lo).forEach((f, i) => { if (i % 2) return; const dx = Math.sin(f.ry), dz = Math.cos(f.ry); P.caixa(Lo.dDial * 1.12, Lo.dDial * 1.12, 0.12, dx * (h + 0.05), Lo.yDial, dz * (h + 0.05), m2, { ry: f.ry }); });
    } else if (tipo === 'torre-relogio-estacao') {
      /* cunhais e faixas de pedra no tijolo */
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => { for (let y = 1; y < yS; y += 0.9) P.caixa(0.52, 0.38, 0.52, sx * (h - 0.2), y, sz * (h - 0.2), m2); });
      for (let y = 4; y < yS; y += 5) anelQ(P, Lo.lado + 0.12, 0.25, y, 0, m2, Lo);
      celaSineira(P, Lo, m, m2, yS, yS + hS, 'pleno');
      P.caixa(Lo.lado + 0.6, 0.35, Lo.lado + 0.6, 0, yS + hS + 0.17, 0, m2);
      C.piramide(P, teto, 0, yS + hS + 0.35, 0, Lo.lado * 1.15, (H - (yS + hS)) * 0.62);
      const yl = yS + hS + 0.35 + (H - (yS + hS)) * 0.5; P.cil(0.5, 0.5, 1.2, 0, yl + 0.6, 0, K.pintado(0xe5e7eb), { seg: 8 }); C.piramide(P, teto, 0, yl + 1.2, 0, 1.3, 1.2); P.cil(0.03, 0.03, 1.4, 0, yl + 3, 0, ouro, { seg: 6 }); P.caixa(0.9, 0.03, 0.25, 0.2, yl + 3.4, 0, ouro);   /* lanternim e cata-vento */
      faces(Lo).forEach((f) => { const dx = Math.sin(f.ry), dz = Math.cos(f.ry); P.caixa(Lo.dDial * 1.2, Lo.dDial * 1.25, 0.16, dx * (h + 0.07), Lo.yDial, dz * (h + 0.07), m2, { ry: f.ry }); });
    } else if (tipo === 'torre-relogio-praca') {
      /* aletas verticais e recuos escalonados (art déco) */
      faces(Lo).forEach((f) => { const dx = Math.sin(f.ry), dz = Math.cos(f.ry); for (let k = -2; k <= 2; k++) P.caixa(0.12, yS - 1.5, 0.22, dx * (h + 0.1) + Math.cos(f.ry) * k * Lo.lado * 0.2, 0.6 + (yS - 1.5) / 2, dz * (h + 0.1) - Math.sin(f.ry) * k * Lo.lado * 0.2, m2, { ry: f.ry }); });
      [0, 1, 2].forEach((k) => { const l = Lo.lado * (1 - k * 0.16), hh = (H - yS) / 3, Lk = Object.assign({}, Lo, { lado: l }); anelQ(P, l, hh, yS + hh * (k + 0.5), 0, k === 1 ? m2 : m, Lk); if (k < 2) anelQ(P, l, 0.2, yS + hh * (k + 1) - 0.1, 0, m2, Object.assign({}, Lo, { lado: l * 0.84 })); if (k === 2) P.caixa(l, 0.2, l, 0, H - 0.1, 0, m2); });   /* [246ª] recuos art déco ocos (o campanário de dentro fica visível) */
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; P.cil(0.08, 0.32, 0.6, Math.sin(a) * Lo.lado * 0.3, H - 0.3, Math.cos(a) * Lo.lado * 0.3, K.pintado(0x374151), { seg: 10, rx: Math.cos(a) * 1.2, rz: -Math.sin(a) * 1.2 }); }   /* cornetas do carrilhão */
      P.cil(0.03, 0.03, 4, 0, H + 2, 0, K.metal(0x9ca3af), { seg: 6 }); P.esfera(0.12, 0, H + 4, 0, K.emissor(0xef4444, 1.4), { seg: 8 });
      faces(Lo).forEach((f) => { const dx = Math.sin(f.ry), dz = Math.cos(f.ry); P.caixa(Lo.dDial * 1.14, Lo.dDial * 1.14, 0.1, dx * (h + 0.08), Lo.yDial, dz * (h + 0.08), ouro, { ry: f.ry }); });
    } else {
      /* mourisca: faixas alternadas, andares com arcos em ferradura, cúpula, fonte */
      const rf = h / Math.cos(Math.PI / 8); for (let y = 1.2; y < yS; y += 0.9) anelO(P, rf + 0.02, 0.3, y, m2, Lo);
      const and = [yS * 0.25, yS * 0.5, yS * 0.75]; and.forEach((y) => { anelO(P, rf * 1.12, 0.35, y, m, Lo); for (let i = 0; i < 8; i++) { if (i % 2 === 0 && y > yS * 0.7) continue; const a = i / 8 * TAU, s = C.arcoShape(T, 1.0, 2.2, 'ferradura'), g = new T.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false, curveSegments: 10 }); P.add(g, K.pintado(0x3f2a1d), Math.sin(a) * (h + 0.03), y + 0.4, Math.cos(a) * (h + 0.03), { ry: a }); } });
      celaSineira(P, Lo, m, m2, yS, yS + hS, 'ferradura');
      P.esfera(h * 0.95, 0, yS + hS, 0, teto, { seg: 16, segV: 8, thetaL: Math.PI / 2 }); P.cil(0.05, 0.05, 1.4, 0, yS + hS + h * 0.95 + 0.6, 0, ouro, { seg: 6 }); P.esfera(0.16, 0, yS + hS + h * 0.95 + 1.3, 0, ouro, { seg: 10 });
      [0, 2, 4, 6].forEach((i) => { const a = i / 8 * TAU + Math.PI / 8; P.caixa(1.2, 0.5, 0.6, Math.sin(a) * (h + 0.6), 0.85, Math.cos(a) * (h + 0.6), m2, { ry: a }); P.cil(0.03, 0.03, 0.2, Math.sin(a) * (h + 0.35), 1.3, Math.cos(a) * (h + 0.35), K.metal(0xb8860b), { seg: 6, rx: Math.cos(a) * 1.5, rz: -Math.sin(a) * 1.5 }); });   /* fonte com 4 bicas */
      faces(Lo).forEach((f) => { const dx = Math.sin(f.ry), dz = Math.cos(f.ry), gd = new T.CylinderGeometry(Lo.dDial * 0.62, Lo.dDial * 0.62, 0.12, 24); gd.rotateX(Math.PI / 2); P.add(gd, m2, dx * (h + 0.05), Lo.yDial, dz * (h + 0.05), { ry: f.ry }); });
    }
    return { yTopo };
  }

  /* ═════════════════════════════ partes vivas (mostradores, ponteiros, sinos) ═════════════════════════════ */
  function montarVivo(R) {
    const T = R.T, Lo = R.L, t = Lo.t, K = OD.kit(R.eng, false), g = new T.Group(); g.name = 'torreGrupo:vivo'; R.g.add(g); const mats = [], h = Lo.lado / 2;
    const estilo = t.h24 ? '24' : R.tipo === 'torre-relogio-praca' ? 'deco' : 'romano', tx = texMostrador(T, estilo, R.tipo === 'torre-relogio-vitoriana' ? '#111827' : '#1c1917');
    const md = new T.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: 0xfff3cf, emissiveMap: tx, emissiveIntensity: 0 }); mats.push(md); R.matDial = md;
    const pont = K.metal(R.tipo === 'torre-relogio-vitoriana' ? 0x1f2937 : 0x111111, 0.45), dD = Lo.dDial; R.ponteiros = [];
    faces(Lo).forEach((f, i) => {
      if (R.tipo === 'torre-relogio-campanario' && i % 2) return;
      const fg = new T.Group(); fg.position.set(f.x, Lo.yDial, f.z); fg.rotation.y = f.ry; g.add(fg);
      const disco = new T.Mesh(new (T.CircleGeometry)(dD / 2, 48), md); disco.position.z = (t.oct ? 0.12 : 0.18) + 0.01; fg.add(disco);
      const mk = (comp, larg, z, forma) => { const gr = new T.Group(); gr.position.z = z; const s = new T.Shape(); if (forma === 'sol') { s.moveTo(-larg / 2, -comp * 0.12); s.lineTo(larg / 2, -comp * 0.12); s.lineTo(0, comp); } else { s.moveTo(-larg / 2, -comp * 0.18); s.lineTo(larg / 2, -comp * 0.18); s.lineTo(larg * 0.25, comp); s.lineTo(-larg * 0.25, comp); } const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), pont); gr.add(m); if (forma === 'sol') { const est = new T.Mesh(new (T.CircleGeometry)(larg * 0.9, 12), K.metal(0xd4af37, 0.3)); est.position.set(0, comp * 0.92, 0.035); gr.add(est); } fg.add(gr); return gr; };
      const z0 = (t.oct ? 0.12 : 0.18) + 0.03;
      const P = { hora: t.um ? mk(dD * 0.44, dD * 0.06, z0, 'sol') : mk(dD * 0.3, dD * 0.055, z0), minuto: t.um ? null : mk(dD * 0.44, dD * 0.03, z0 + 0.04) };
      R.ponteiros.push(P);
    });
    /* sinos e martelos */
    const yS = Lo.ySino, hS = (Lo.H - yS) * 0.5, bronze = K.metal(0x8c6a2e, 0.35), madeira = K.madeira(0x4a3018), ferro = K.metal(0x2a2d31, 0.5), S = 2 * Lo.a - 2 * Lo.ws;
    const dB = cl(S * 0.55, 0.6, 2.4); R.sinos = []; R.martelos = [];
    const pos = t.quartos === 'westminster' ? [[0, 0, dB], [-S * 0.33, -S * 0.33, dB * 0.55], [S * 0.33, -S * 0.33, dB * 0.5], [S * 0.33, S * 0.33, dB * 0.45], [-S * 0.33, S * 0.33, dB * 0.42]] : t.meia ? [[0, 0, dB * 0.8]] : [[0, 0, dB]];
    const gS = new T.Group(); gS.position.y = yS + 0.2; g.add(gS);
    if (R.tipo === 'torre-relogio-praca') { pos.length = 1; pos[0][2] = 0.5; }
    pos.forEach(([x, z, d], i) => {
      const sg = new T.Group(); sg.position.set(x, Math.min(hS * 0.75, d * 1.25 + 0.6), z); gS.add(sg);
      const b = new T.Mesh(sinoGeo(T, d), bronze); b.position.y = -d * 0.92; sg.add(b); const bm = new T.Mesh(new (T.BoxGeometry)(d * 1.3, 0.12, 0.16), madeira); bm.position.y = 0.06; sg.add(bm);
      [-1, 1].forEach((s) => { const pe = new T.Mesh(new (T.BoxGeometry)(0.14, sg.position.y + 0.1, 0.14), madeira); pe.position.set(s * d * 0.6, -sg.position.y / 2, 0); sg.add(pe); });
      const mt = new T.Group(); mt.position.set(d * 0.62 + 0.18, -d * 0.7, 0); sg.add(mt); const cabo = new T.Mesh(new (T.BoxGeometry)(0.05, 0.05, d * 0.5 + 0.25), ferro); cabo.position.set(0, 0, 0); const cab = new T.Mesh(new (T.BoxGeometry)(0.14, 0.16, 0.14), ferro); cab.position.set(-0.1, 0, d * 0.25 + 0.1); mt.add(cabo); mt.add(cab); mt.rotation.y = -Math.PI / 2;
      R.sinos.push(b); R.martelos.push({ g: mt, k: 0 });
    });
    R.vivo = { g, mats };
  }

  /* ═════════════════════════════ interior: escada, sala da máquina, máquina ═════════════════════════════ */
  function montarInterior(R) {
    const T = R.T, Lo = R.L, t = Lo.t, K = OD.kit(R.eng, false), g = new T.Group(); g.name = 'torreGrupo:interior'; R.g.add(g); const mats = [];
    const P = new OD.Pecas(T, K), pedra = K.pintado(R.tipo === 'torre-relogio-campanario' || R.tipo === 'torre-relogio-estacao' ? 0x8b8178 : 0x9a948a), mad = K.madeira(0x6b4423), ferro = K.metal(0x2b2f36, 0.5), azul = K.pintado(0x1f3b5c), verde = K.pintado(0x2f5d3a);
    const a = Lo.a, ws = Lo.ws, S = 2 * a - 2 * ws;
    P.caixa(2 * a, 0.05, 2 * a, 0, 0.62, 0, pedra);   /* piso térreo */
    Lo.lances.forEach((l) => { const G = lanceGeo(Lo, l.s); C.escada(P, mad, null, G.x, G.z, ws, Lo.L, l.y0 + 0.6, l.y1 + 0.6, G.eixo, G.sobe, false); const b = bordaInterna(Lo, l.s); const dx = b[2] - b[0], dz = b[3] - b[1], cmp = Math.hypot(dx, dz), ang = Math.atan2(dz, dx); P.tubo([[b[0], l.y0 + 1.6, b[1]], [b[2], l.y1 + 1.6, b[3]]], 0.025, ferro); for (let k = 0; k <= 4; k++) { const f = k / 4; P.cil(0.015, 0.015, 1.0, b[0] + dx * f, (l.y0 + (l.y1 - l.y0) * f) + 1.1, b[1] + dz * f, ferro, { seg: 5 }); } void cmp; void ang; });
    Lo.patamares.forEach((p) => { const c = Lo.cant[p.c]; P.caixa(ws, 0.12, ws, c[0], p.y + 0.6 - 0.06, c[1], mad); });
    Lo.planos.forEach((p) => { const G = lanceGeo(Lo, p.s); P.caixa(G.eixo === 'x' ? Lo.L : ws, 0.12, G.eixo === 'x' ? ws : Lo.L, G.x, p.y + 0.6 - 0.06, G.z, mad); });
    /* plataformas (sala da máquina com rasgo para o pêndulo; campanário) */
    Lo.plataformas.forEach((pl) => {
      const y = pl.y + 0.6 - 0.1, cor = pl.k ? mad : K.madeira(0x8a6a44);
      if (!pl.k && Lo.t.Lp > 0) { const px = Lo.pend.x, pz = Lo.pend.z, f = 0.35; P.caixa(S, 0.2, (pz - f) - (-S / 2), 0, y, (-S / 2 + pz - f) / 2, cor); P.caixa(S, 0.2, S / 2 - (pz + f), 0, y, (S / 2 + pz + f) / 2, cor); P.caixa(S / 2 - f + px, 0.2, 2 * f, (-S / 2 + px - f) / 2, y, pz, cor); P.caixa(S / 2 - f - px, 0.2, 2 * f, (S / 2 + px + f) / 2, y, pz, cor); }
      else P.caixa(S, 0.2, S, 0, y, 0, cor);
    });
    /* sala da máquina: caixilho de madeira e placas */
    const yM = Lo.yMec + 0.6;
    const meca = new T.Group(); meca.name = 'torreGrupo:maquina'; meca.position.y = yM; g.add(meca);
    P.finalizar(g);
    montarMaquina(R, meca, K, mats, S);
    const placas = [['Sala da máquina', t.rot.split(' (')[0]], [({ gravidade: 'Escape de gravidade de três pernas duplo', foliot: 'Escape de verge e foliot', ancora: 'Escape de âncora (recuo)', eletrico: 'Relógio mestre–escravo (impulso a cada 30 s)' })[t.escape], t.Lp ? 'Pêndulo de ' + String(t.Lp).replace('.', ',') + ' m — ' + String(t.T / 2).replace('.', ',') + ' s por batida' : (t.escape === 'foliot' ? 'Foliot: oscilação regulada pelos pesos' : 'Catraca de 120 dentes')], ['Trem das horas', 'roda contadora · volante de aletas · martelo'], t.quartos ? ['Trem dos quartos', 'Carrilhão de Westminster'] : ['Badaladas', t.meia ? 'horas e meia hora' : 'uma batida por hora']];
    placas.forEach(([l1, l2], i) => { const mt = C.placaMat(T, [[l1, 34, '#fde68a'], [l2, 24, '#e5e7eb']], { w: 512, h: 160, fundo: '#292524', borda: '#a16207' }); mats.push(mt); const pl = new T.Mesh(new (T.PlaneGeometry)(1.1, 0.34), mt); const ang = i / placas.length * TAU + Math.PI / 4, rr = Math.min(S * 0.47, 2.4); pl.position.set(Math.sin(ang) * rr, 1.5, Math.cos(ang) * rr); pl.lookAt(new T.Vector3(0, 1.5, 0)); pl.rotateY(Math.PI); meca.add(pl); });
    /* luz da sala da máquina (lâmpada emissiva — sem luz dinâmica para não recompilar shaders) */
    const lamp = new T.Mesh(new (T.SphereGeometry)(0.12, 10, 8), K.emissor(0xffe6a8, 1.6)); lamp.position.set(0, 2.4, 0); meca.add(lamp);
    /* relojoeiro (robô humanoide): anda pelo grafo da escada até a máquina e o campanário */
    R.grafo = grafoTorre(Lo); const MG = window.MuseumGuideAI;
    if (MG) { const pr = (R.obj.torre && R.obj.torre.relojoeiro) || null; R.rel = new MG.GuiaRobo({ T, pai: g, grafo: R.grafo, no: 1, pos: pr ? [pr.x, pr.z, pr.y] : null, y: 0, cor: 0x4b3621, nome: 'Relojoeiro', salvarPos: (x, z, no, y) => gravar(R, { relojoeiro: { x, z, y } }) }); }
    const cull = window.InteriorCulling ? InteriorCulling.criar([{ nome: 'escada', g }]) : null;
    return { g, mats, cull };
  }
  /** Máquina do relógio: armação (cama), trens, escape, pêndulo, volantes, hastes, pesos. Partes animadas guardadas em R.mq. */
  function montarMaquina(R, meca, K, mats, S) {
    const T = R.T, Lo = R.L, t = Lo.t, ferro = K.metal(0x24282e, 0.45), latao = K.metal(0xb8913a, 0.3), aco = K.metal(0x9aa3ad, 0.25), verde = K.pintado(0x2e5339), mq = R.mq = { rodas: [], pend: null };
    const P = new OD.Pecas(T, K), comp = Math.min(S * 0.78, t.quartos === 'westminster' ? 3.4 : 2.4), larg = 0.9, alt = 1.0;
    if (t.escape === 'eletrico') {
      /* relógio mestre no armário + mecanismo escravo com catraca */
      P.caixa(0.7, 1.9, 0.35, -S * 0.3, 0.95, -S * 0.35, K.madeira(0x5a3a1e)); P.caixa(0.5, 0.5, 0.02, -S * 0.3, 1.5, -S * 0.35 + 0.18, K.pintado(0xf5f5f4));
      P.caixa(0.8, 0.9, 0.6, 0, 0.45, 0, verde); P.caixa(0.82, 0.04, 0.62, 0, 0.92, 0, ferro);
      P.finalizar(meca);
      const pm = new T.Group(); pm.position.set(-S * 0.3, 1.3, -S * 0.35 + 0.19); meca.add(pm); const hb = new T.Mesh(new (T.CylinderGeometry)(0.006, 0.006, 0.7, 5), latao); hb.position.y = -0.35; pm.add(hb); const lent = new T.Mesh(new (T.CylinderGeometry)(0.07, 0.07, 0.02, 16), latao); lent.rotation.x = Math.PI / 2; lent.position.y = -0.72; pm.add(lent); mq.pend = { g: pm, A: 0.06, T: 2 };
      const cat = new T.Mesh(engrenagem(T, 0.28, 120, 0.02), latao); cat.position.set(0, 1.25, 0); meca.add(cat); mq.catraca = cat;
      const bob = new T.Group(); bob.position.set(0.32, 1.25, 0); meca.add(bob); const nucleo = new T.Mesh(new (T.CylinderGeometry)(0.06, 0.06, 0.16, 12), K.pintado(0xb45309)); nucleo.rotation.z = Math.PI / 2; bob.add(nucleo); mq.bobina = nucleo;
      const arm = new T.Mesh(new (T.BoxGeometry)(0.3, 0.02, 0.02), aco); arm.position.set(0.15, 1.42, 0); meca.add(arm); mq.lingueta = arm;
      const amp = new T.Mesh(new (T.BoxGeometry)(0.5, 0.35, 0.3), K.pintado(0x374151)); amp.position.set(S * 0.3, 0.18, -S * 0.3); meca.add(amp);
    } else {
      /* armação tipo cama (flatbed) sobre pés */
      [-1, 1].forEach((sz) => { P.caixa(comp, 0.1, 0.08, 0, alt, sz * larg / 2, ferro); P.caixa(comp, 0.06, 0.06, 0, 0.25, sz * larg / 2, ferro); });
      [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => P.caixa(0.1, alt, 0.1, sx * comp / 2, alt / 2, sz * larg / 2, verde)));
      for (let i = 0; i <= 3; i++) { const x = -comp / 2 + comp * i / 3; P.caixa(0.06, 0.08, larg, x, alt + 0.06, 0, ferro); }
      /* mancais verticais de cada trem */
      const trens = t.quartos === 'westminster' ? [-comp / 3, 0, comp / 3] : [-comp / 4, comp / 4];
      trens.forEach((x) => [-1, 1].forEach((sz) => P.caixa(0.1, 0.9, 0.06, x, alt + 0.5, sz * 0.32, verde)));
      P.finalizar(meca);
      /* rodas (eixos ao longo de z) */
      const roda = (r, n, x, y, z, vel, esp, mat) => { const m = new T.Mesh(engrenagem(T, r, n, esp || 0.03, r > 0.15 ? 6 : 0), mat || latao); m.position.set(x, y, z); meca.add(m); const ei = new T.Mesh(new (T.CylinderGeometry)(0.015, 0.015, 0.7, 6), aco); ei.rotation.x = Math.PI / 2; ei.position.set(x, y, 0); meca.add(ei); mq.rodas.push({ m, vel, base: vel }); return m; };
      const xm = t.quartos === 'westminster' ? 0 : comp / 4, xh = t.quartos === 'westminster' ? -comp / 3 : -comp / 4, xq = comp / 3;
      /* trem de marcha */
      roda(0.32, 96, xm, alt + 0.45, -0.05, 0.02); roda(0.12, 40, xm + 0.28, alt + 0.7, 0.05, 0.08); roda(0.09, 30, xm - 0.2, alt + 0.85, 0.02, 0.3);
      /* tambor do peso de marcha */
      const tb = new T.Mesh(new (T.CylinderGeometry)(0.13, 0.13, 0.36, 16), K.madeira(0x6b4423)); tb.rotation.x = Math.PI / 2; tb.position.set(xm, alt + 0.2, 0); meca.add(tb); mq.rodas.push({ m: tb, vel: 0.004, base: 0.004, eixo: 'z' });
      /* escape */
      const ex = xm - 0.1, ey = alt + 1.1, ez = Lo.pend.z + 0.05;
      if (t.escape === 'gravidade') {
        const est = new T.Group(); est.position.set(ex, ey, ez); meca.add(est); [-0.03, 0.03].forEach((dz) => { for (let k = 0; k < 3; k++) { const b = new T.Mesh(new (T.BoxGeometry)(0.2, 0.018, 0.012), aco); b.position.set(Math.cos(k / 3 * TAU + (dz > 0 ? Math.PI / 3 : 0)) * 0.1, Math.sin(k / 3 * TAU + (dz > 0 ? Math.PI / 3 : 0)) * 0.1, dz); b.rotation.z = k / 3 * TAU + (dz > 0 ? Math.PI / 3 : 0); est.add(b); } }); mq.escape = { g: est, passo: TAU / 6 };
        mq.bracos = [-1, 1].map((s) => { const b = new T.Group(); b.position.set(ex, ey + 0.32, ez); meca.add(b); const haste = new T.Mesh(new (T.BoxGeometry)(0.012, 0.32, 0.012), aco); haste.position.set(s * 0.04, -0.16, 0); b.add(haste); return { g: b, s }; });
        const vol = new T.Group(); vol.position.set(ex + 0.18, ey, ez + 0.12); meca.add(vol); [0, Math.PI / 2].forEach((r) => { const pa = new T.Mesh(new (T.BoxGeometry)(0.18, 0.06, 0.004), latao); pa.rotation.x = r; vol.add(pa); }); mq.volMarcha = vol;
      } else if (t.escape === 'ancora') {
        const re = new T.Mesh(engrenagem(T, 0.1, 30, 0.012), aco); re.position.set(ex, ey, ez); meca.add(re); mq.escape = { g: re, passo: TAU / 60 };
        const anc = new T.Group(); anc.position.set(ex, ey + 0.16, ez + 0.012); meca.add(anc); const s = new T.Shape(); s.moveTo(-0.11, -0.1); s.lineTo(-0.02, 0.02); s.lineTo(0.02, 0.02); s.lineTo(0.11, -0.1); s.lineTo(0.09, -0.11); s.lineTo(0, -0.01); s.lineTo(-0.09, -0.11); s.closePath(); const am = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }), aco); anc.add(am); mq.ancora = anc;
      } else {
        /* verge e foliot: roda de coroa (dentes para cima), eixo vertical com paletas e barra horizontal com pesos */
        const cor = new T.Group(); cor.position.set(ex, ey - 0.05, 0); meca.add(cor); const anel = new T.Mesh(new (T.CylinderGeometry)(0.14, 0.14, 0.03, 30, 1, true), latao); cor.add(anel); for (let k = 0; k < 15; k++) { const a = k / 15 * TAU, d = new T.Mesh(new (T.ConeGeometry)(0.012, 0.05, 4), latao); d.position.set(Math.cos(a) * 0.14, 0.04, Math.sin(a) * 0.14); cor.add(d); } cor.rotation.x = Math.PI / 2; mq.escape = { g: cor, passo: TAU / 30, eixo: 'y' };
        const verge = new T.Group(); verge.position.set(ex, ey + 0.1, 0); meca.add(verge); const vh = new T.Mesh(new (T.CylinderGeometry)(0.01, 0.01, 0.9, 6), aco); vh.position.y = 0.3; verge.add(vh); const bar = new T.Mesh(new (T.BoxGeometry)(1.1, 0.03, 0.03), ferro); bar.position.y = 0.72; verge.add(bar); [-1, 1].forEach((s) => { const pe = new T.Mesh(new (T.CylinderGeometry)(0.05, 0.05, 0.12, 10), ferro); pe.position.set(s * 0.45, 0.72, 0); verge.add(pe); }); mq.foliot = verge;
      }
      /* pêndulo (passa pelo rasgo do piso) */
      if (t.Lp > 0) {
        const pg = new T.Group(); pg.position.set(Lo.pend.x, alt + 1.25, Lo.pend.z); meca.add(pg); const L = t.Lp;
        const vara = new T.Mesh(new (T.CylinderGeometry)(0.012, 0.012, L, 6), aco); vara.position.y = -L / 2; pg.add(vara);
        const rb = Math.min(0.32, 0.12 + L * 0.05), lent = new T.Mesh(new (T.CylinderGeometry)(rb, rb, rb * 0.5, 18), K.metal(0x3f3f46, 0.4)); lent.position.y = -L; pg.add(lent);
        if (t.escape === 'gravidade') { const cx = new T.Mesh(new (T.BoxGeometry)(0.16, 0.16, 0.16), K.pintado(0x52525b)); cx.position.y = -L * 0.55; pg.add(cx); }   /* caixa de moedas de ajuste */
        mq.pend = { g: pg, A: t.escape === 'gravidade' ? 0.05 : 0.07, T: t.T };
      }
      /* trem das horas: roda contadora, roda de cames, volante de aletas, alavanca do martelo */
      roda(0.26, 72, xh, alt + 0.45, -0.05, 0, 0.03); const cont = new T.Mesh(engrenagem(T, 0.2, 78, 0.02), aco); cont.position.set(xh, alt + 0.45, -0.38); meca.add(cont); mq.contadora = cont;
      const vh = new T.Group(); vh.position.set(xh, alt + 1.15, 0); meca.add(vh); [0, Math.PI / 2].forEach((r) => { const pa = new T.Mesh(new (T.BoxGeometry)(0.06, 0.4, 0.18), K.pintado(0x52525b)); pa.rotation.y = r; vh.add(pa); }); const ve = new T.Mesh(new (T.CylinderGeometry)(0.012, 0.012, 0.5, 6), aco); vh.add(ve); mq.volHoras = vh;
      const alav = new T.Group(); alav.position.set(xh - 0.25, alt + 0.9, 0.45); meca.add(alav); const al = new T.Mesh(new (T.BoxGeometry)(0.5, 0.04, 0.04), ferro); al.position.x = -0.25; alav.add(al); mq.alavHoras = alav;
      if (t.quartos === 'westminster') {
        roda(0.24, 64, xq, alt + 0.45, -0.05, 0, 0.03); const tam = new T.Group(); tam.position.set(xq, alt + 0.72, 0); meca.add(tam); const cil = new T.Mesh(new (T.CylinderGeometry)(0.16, 0.16, 0.5, 18), latao); cil.rotation.x = Math.PI / 2; tam.add(cil); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, pin = new T.Mesh(new (T.CylinderGeometry)(0.01, 0.01, 0.05, 5), aco); pin.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, -0.2 + (k % 4) * 0.13); pin.rotation.z = a + Math.PI / 2; tam.add(pin); } mq.tambor = tam;
        const vq = new T.Group(); vq.position.set(xq, alt + 1.15, 0); meca.add(vq); [0, Math.PI / 2].forEach((r) => { const pa = new T.Mesh(new (T.BoxGeometry)(0.06, 0.36, 0.16), K.pintado(0x52525b)); pa.rotation.y = r; vq.add(pa); }); mq.volQuartos = vq;
      }
      /* pesos com cabos (descem ao longo da semana; corda automática) */
      mq.pesos = [xm, xh].concat(t.quartos === 'westminster' ? [xq] : []).map((x, i) => { const pg = new T.Group(); pg.position.set(x, 0, 0.3 + i * 0.05); meca.add(pg); const peso = new T.Mesh(new (T.BoxGeometry)(0.3, 0.6, 0.3), K.pintado(0x3f3f46)); pg.add(peso); const cabo = new T.Mesh(new (T.CylinderGeometry)(0.006, 0.006, 1, 4), aco); pg.add(cabo); return { g: pg, peso, cabo, x }; });
    }
    /* hastes de transmissão: vertical até os mostradores e 4 horizontais com caixas de engrenagens cônicas */
    const yd = Lo.yDial - Lo.yMec, haste = new T.Mesh(new (T.CylinderGeometry)(0.018, 0.018, yd - 1.0, 6), aco); haste.position.set(0, 1.0 + (yd - 1.0) / 2, 0.15); meca.add(haste); mq.haste = haste;
    const cxe = new T.Mesh(new (T.BoxGeometry)(0.3, 0.3, 0.3), K.pintado(0x2e5339)); cxe.position.set(0, yd, 0.15); meca.add(cxe); mq.hastesH = [];
    faces(Lo).forEach((f, i) => { if (R.tipo === 'torre-relogio-campanario' && i % 2) return; const dx = Math.sin(f.ry), dz = Math.cos(f.ry), l = Lo.lado / 2 - Lo.par - 0.2; const hh = new T.Mesh(new (T.CylinderGeometry)(0.016, 0.016, l, 6), aco); hh.rotation.x = Math.PI / 2; const gg = new T.Group(); gg.position.set(0, yd, 0.15); gg.rotation.y = f.ry; meca.add(gg); hh.position.z = l / 2; gg.add(hh); const cx2 = new T.Mesh(new (T.BoxGeometry)(0.22, 0.22, 0.16), K.pintado(0x2e5339)); cx2.position.z = l; gg.add(cx2); mq.hastesH.push(hh); void dx; void dz; });
    /* fios dos martelos (do trem das horas até o campanário) */
    const yb = Lo.ySino - Lo.yMec + 0.6, fio = new T.Mesh(new (T.CylinderGeometry)(0.006, 0.006, yb - 1.1, 4), aco); fio.position.set(-0.6, 1.1 + (yb - 1.1) / 2, 0.5); meca.add(fio);
  }

  /* ═════════════════════════════ badaladas ═════════════════════════════ */
  function posSino(R) { const L = R.L; return C.mundo(R, 0, L.ySino + 2, 0); }
  /** [237ª] Golpe: o martelo é levantado e cai sobre o sino com Tween.js (TWEEN, js/lib/tweenengine.js); o som (THREE.PositionalAudio pelo
   *  UnifiedAudioManager) sai no instante do impacto — parciais senoidais amortecidas do sino + reverberação. */
  function tocarSino(R, i, f, vel) {
    const p = posSino(R), mud = R.obj.torre && R.obj.torre.mudo, mt = R.martelos && R.martelos[Math.min(i, R.martelos.length - 1)];
    R.ultimaBatida = performance.now(); R.batidas = (R.batidas || 0) + 1; if (!i) R.batidasHora = (R.batidasHora || 0) + 1;
    const som = () => {
      if (mud) return; const sust = R.tipo === 'torre-relogio-praca' ? 2.6 : i === 0 ? 7 : 4.5;
      C.tocarEm(p, (ctx, dest) => { const ent = C.reverb(ctx, dest, R.tipo === 'torre-relogio-praca' ? 1.6 : 3.4, 0.55); let d = ent; if (R.tipo === 'torre-relogio-praca') { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 0.7; bp.connect(ent); d = bp; } return C.sino(ctx, d, f, vel, sust) + 2; }, { cat: 'ambiente', ref: 30, rolloff: 0.45, vol: 1 });
    };
    const TW = window.TWEEN;
    if (mt && TW && TW.Tween && TW.Easing) {
      const r = mt.g.rotation; mt.tween = true;
      new TW.Tween(r).to({ z: -0.55 }, 320).easing(TW.Easing.Quadratic.Out).onComplete(() => {
        new TW.Tween(r).to({ z: 0.04 }, 110).easing(TW.Easing.Quadratic.In).onComplete(() => { mt.golpes = (mt.golpes || 0) + 1; som(); new TW.Tween(r).to({ z: 0 }, 260).easing(TW.Easing.Sinusoidal.Out).start(); }).start();
      }).start();
    } else { if (mt) mt.k = 1; som(); }
  }
  /** agenda: lista de [atraso_s, índice do sino, frequência] */
  function agendar(R, seq) { const t0 = performance.now(); seq.forEach(([dt, i, f]) => R.fila.push({ t: t0 + dt * 1000, i, f })); R.fila.sort((a, b) => a.t - b.t); }
  function badalar(R, hora, quarto) {
    const t = R.L.t, seq = []; let dt = 0; const f0 = t.sinoF;
    if (t.quartos === 'westminster' && quarto) {
      const grupos = quarto === 1 ? [0] : quarto === 2 ? [1, 2] : quarto === 3 ? [3, 4, 0] : [1, 2, 3, 4];
      const notas = t === TIPOS['torre-relogio-praca'] ? WEST[0].map((f) => f) : WEST[0];
      grupos.forEach((gq) => { SEQ[gq].forEach((n) => { seq.push([dt, 1 + n, notas[n]]); dt += 0.8; }); dt += 1.2; });
      dt += 1.5;
    }
    if (quarto === 4 || quarto == null) { const n = t.h24 ? (((Math.floor(hora) % 12) || 12)) : ((Math.floor(hora) % 12) || 12); for (let k = 0; k < n; k++) { seq.push([dt, 0, f0]); dt += t.T >= 4 ? 4.0 : 3.0; } }
    else if (quarto === 2 && t.meia) seq.push([dt, 0, f0]);
    agendar(R, seq); R.batendo = dt;
  }
  function verificarHora(R) {
    const h = C.horaOuRelogio(), q = Math.floor(h * 4); if (R.ultimoQ == null) { R.ultimoQ = q; return; }
    if (q === R.ultimoQ) return; const salto = ((q - R.ultimoQ) % 96 + 96) % 96; R.ultimoQ = q; if (salto > 2) return;   /* mudança brusca da hora: ressincroniza sem badalar */
    const quarto = ((q % 4) + 4) % 4 || 4, hora = Math.floor(h);
    const t = R.L.t; if (quarto === 4) badalar(R, hora, t.quartos ? 4 : null); else if (t.quartos || (t.meia && quarto === 2)) badalar(R, hora, quarto);
  }

  /* ═════════════════════════════ estado gravado (activeState → IndexedDB em lote) ═════════════════════════════ */
  const movimento = (R) => (R.obj.torre && R.obj.torre.movimento) || 'tic_tac';
  const agoraCenario = () => { const T = window.TimeManager; let d = 1; try { d = T && T.diaDoAno ? T.diaDoAno() : 1; } catch (e) { /* ignora */ } return d * 24 + C.horaOuRelogio(); };
  const cordaDe = (R) => { const st = (R.obj.torre && R.obj.torre.estado) || {}; return st.corda != null ? st.corda : agoraCenario() - 24; };
  const estadoDe = (R) => Object.assign({}, (R.obj.torre && R.obj.torre.estado) || {}, { trem: +((R.angTrem || 0) % 1e6).toFixed(2), batidas: (((R.obj.torre && R.obj.torre.estado && R.obj.torre.estado.batidas) || 0) + (R.batidas || 0) - (R._batGrav || 0)), t: Date.now() });
  /** grava no objeto (todas as cópias do mapa em RAM — activeState) e o PersistenceStateManager regrava em lote no IndexedDB */
  function gravar(R, patch) {
    if (patch.estado) R._batGrav = R.batidas || 0;
    const v = Object.assign({}, R.obj.torre || {}, patch); R.obj.torre = v;
    try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(R.id, { torre: v }); } catch (e) { /* ignora */ }
  }
  function darCorda(R) { gravar(R, { estado: Object.assign(estadoDe(R), { corda: agoraCenario() }) }); C.toast('🔑 Relojoeiro: corda dada — os pesos voltaram ao alto.'); }
  function chamarRelojoeiro(id) {
    const R = RT.get(id); if (!R || !R.rel) { C.toast('Entre na torre (Ver em 3D) para chamar o relojoeiro.', 'warn'); return false; }
    const G = R.rel, gr = R.grafo; G.limpar();
    G.tarefa({ tipo: 'falar', texto: 'Vou subir até a máquina para inspecionar o escape e dar corda.' }).tarefa({ tipo: 'ir', no: gr.mec }).tarefa({ tipo: 'olhar', alvo: [0, 0] }).tarefa({ tipo: 'gesto', nome: 'trabalhar' }).tarefa({ tipo: 'esperar', dur: 3 })
      .tarefa({ tipo: 'fn', fn: () => darCorda(R) }).tarefa({ tipo: 'falar', texto: 'Corda dada: os pesos estão no alto. Pêndulo e escape em ordem.' }).tarefa({ tipo: 'ir', no: gr.sino }).tarefa({ tipo: 'olhar', alvo: [0, 0] }).tarefa({ tipo: 'falar', texto: 'Martelos e sinos conferidos. Descendo.' }).tarefa({ tipo: 'ir', no: 1 });
    return true;
  }

  /* ═════════════════════════════ quadro ═════════════════════════════ */
  const RT = new Map();
  function dentro(R, p, m) { const h = R.L.lado / 2 + (m || 0); return Math.abs(p.x) < h && Math.abs(p.z) < h && p.y < R.L.H + 4; }
  function quadro(dt0, view) {
    if (!RT.size) return; const agora = performance.now(), dt = Math.min(0.25, Math.max(0, (agora - (quadro._t || agora)) / 1000)); quadro._t = agora; const cam = view && view._camera; C.vistoDeLonge(view);
    const h = C.horaOuRelogio(), noite = h < 6 || h >= 18.2;
    RT.forEach((R, id) => {
      if (!R.g.parent) { descartar(R, true); RT.delete(id); return; }
      const t = R.L.t;
      verificarHora(R);
      while (R.fila.length && R.fila[0].t <= agora) { const b = R.fila.shift(); tocarSino(R, b.i, b.f, b.i ? 0.7 : 0.9); }
      const p = cam ? C.camLocal(R, cam) : null, perto = p && Math.hypot(p.x, p.z) < 260;
      if (!perto) return;
      if (!R.vivo) montarVivo(R);
      const vis = !R.casca.length || R.casca.some((m) => m.visible); if (R.vivo.g.visible !== vis) R.vivo.g.visible = vis;   /* acompanha o corte por distância do corpo da torre */
      /* ponteiros */
      const mov = movimento(R), beat = t.escape === 'eletrico' ? 30 : t.T / 2, hh = mov === 'tic_tac' ? Math.floor(h * 3600 / beat + 1e-6) * beat / 3600 : h;   /* [237ª] movementType: 'tic_tac' (saltos a cada batida) | 'continuous' (varredura) */
      R.ponteiros.forEach((P) => { if (t.um) P.hora.rotation.z = -(hh % 24) / 24 * TAU + (t.h24 ? 0 : 0); else { P.hora.rotation.z = -(hh % 12) / 12 * TAU; P.minuto.rotation.z = -(hh % 1) * TAU; } });
      if (R.matDial) R.matDial.emissiveIntensity = noite ? 0.85 : 0;
      R.martelos.forEach((m) => { if (m.tween) return; m.k = Math.max(0, m.k - dt * 3); m.g.rotation.z = -0.5 * (m.k > 0.8 ? (1 - m.k) * 5 : m.k); });
      /* interior */
      const d = dentro(R, p, 2.5);
      if (d) { R.tFora = 0; if (!R.int) R.int = montarInterior(R); } else if (R.int) { R.tFora = (R.tFora || 0) + dt; if (R.tFora > 1.5) descartar(R); }
      if (!R.int || !R.mq) return;
      const mq = R.mq, ts = agora / 1000, batendo = R.fila.length > 0 || (R.ultimaBatida && agora - R.ultimaBatida < 1500);
      if (mq.pend) { const ang = mq.pend.A * Math.sin(TAU * ts / mq.pend.T); mq.pend.g.rotation.z = ang; }
      const batida = Math.floor(ts / (t.T / 2));
      if (mq.escape) { const base = batida * mq.escape.passo, fr = (ts / (t.T / 2)) % 1, recuo = t.escape === 'ancora' ? (fr < 0.08 ? -0.15 * mq.escape.passo * (1 - fr / 0.08) : 0) : 0; const ang = base + Math.min(1, fr * 12) * mq.escape.passo * 0 + recuo; if (mq.escape.eixo === 'y') mq.escape.g.rotation.z = ang; else mq.escape.g.rotation.z = -ang; }
      if (mq.ancora) mq.ancora.rotation.z = 0.12 * Math.sin(TAU * ts / t.T);
      if (mq.foliot) mq.foliot.rotation.y = 0.6 * Math.sin(TAU * ts / t.T);
      if (mq.bracos) mq.bracos.forEach((b) => { const fase = Math.sin(TAU * ts / t.T) * b.s; b.g.rotation.z = b.s * (0.12 + Math.max(0, fase) * 0.1); });
      if (mq.volMarcha) mq.volMarcha.rotation.z = (batida % 2 ? 1 : 0) * 0.4 + ((ts / (t.T / 2)) % 1 < 0.15 ? ((ts / (t.T / 2)) % 1) * 20 : 3);
      /* trens de engrenagens pelo delta do quadro: contínuo soma a cada quadro; tique-taque acumula e libera a cada batida */
      R.acc = (R.acc || 0) + dt; let passo = 0; if (mov === 'continuous') { passo = R.acc; R.acc = 0; } else if (R.acc >= beat) { passo = Math.floor(R.acc / beat) * beat; R.acc -= passo; }
      /* [246ª] "Os mecanismos devem ser funcionais e os ponteiros devem se mover de verdade": os trens de engrenagens agora giram pela HORA do
         relógio (a mesma que move os ponteiros), não pelo tempo de tela: cada roda tem a sua razão (r.base, rad por segundo de relógio), então
         a roda de escape, o trem de marcha, a haste de transmissão e os ponteiros andam juntos — e aceleram juntos se o cenário acelerar. */
      void passo; R.angTrem = hh * 3600; mq.rodas.forEach((r) => { if (r.base) r.m.rotation.z = -R.angTrem * r.base; else if (batendo) r.m.rotation.z += 0.6 * dt; });
      if (agora - (R._tGrav || 0) > 60000) { R._tGrav = agora; gravar(R, { estado: estadoDe(R) }); }
      if (mq.volHoras) mq.volHoras.rotation.y += (batendo ? 14 : 0) * dt;
      if (mq.volQuartos) mq.volQuartos.rotation.y += (batendo && R.L.t.quartos ? 12 : 0) * dt;
      if (mq.tambor) mq.tambor.rotation.z += (batendo ? 0.5 : 0) * dt;
      if (mq.contadora) mq.contadora.rotation.z = -((Math.floor(h) % 12) / 78) * TAU;
      if (mq.alavHoras) { const k = R.martelos[0] ? R.martelos[0].k : 0; mq.alavHoras.rotation.z = -0.35 * k; }
      if (mq.haste) mq.haste.rotation.y = (hh % 1) * TAU; mq.hastesH && mq.hastesH.forEach((x) => { x.rotation.y = (hh % 1) * TAU; });
      if (mq.pesos) { const fr = cl((agoraCenario() - cordaDe(R)) / (8 * 24), 0, 1), y0 = -(R.L.yMec - 2.5); mq.pesos.forEach((w, i) => { const y = -0.5 + (y0 + 1) * cl(fr * (1 + i * 0.15), 0, 1); w.peso.position.y = y; w.cabo.scale.y = Math.max(0.05, -y - 0.2); w.cabo.position.y = y / 2 + 0.2; }); }   /* pesos descem em 8 dias desde a última corda */
      if (R.rel) R.rel.passo(dt, cam);
      if (mq.catraca) { const passo = Math.floor(h * 120); if (R._pc !== passo) { R._pc = passo; R._tc = agora; } const kk = Math.max(0, 1 - (agora - (R._tc || 0)) / 300); mq.catraca.rotation.z = -passo / 120 * TAU; if (mq.lingueta) mq.lingueta.rotation.z = -0.25 * kk; }
      if (R.int.cull) R.int.cull.passo(view);
    });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  function descartar(R, tudo) {
    if (R.int) { gravar(R, { estado: estadoDe(R) }); if (R.rel) { R.rel.dispose(); R.rel = null; } C.descartarGrupo(R.int.g, R.int.mats); R.int = null; R.mq = null; if (window.Estruturas) Estruturas.extra(R.obj, 'interior', null); }
    if (tudo && R.vivo) { C.descartarGrupo(R.vivo.g, R.vivo.mats); R.vivo = null; }
  }

  /* ═════════════════════════════ estruturas (colisão) ═════════════════════════════ */
  function estruturas(o) {
    const t = TIPOS[o.tipo], d = OD.REG[o.tipo] && OD.REG[o.tipo].modelos.padrao, W = +o.largura || d.w, D = +o.profundidade || d.d, H = +o.altura || d.h, Lo = LAY(o.tipo, W, D, H), out = { paredes: [], lajes: [], rampas: [], blocos: [], cilindros: [] }, h = Lo.lado / 2, p = Lo.par, y1 = Lo.ySino;
    if (t.oct) { const rf = h / Math.cos(Math.PI / 8); for (let i = 0; i < 8; i++) { const a0 = (i - 0.5) / 8 * TAU, a1 = (i + 0.5) / 8 * TAU, A = [Math.sin(a0) * rf, Math.cos(a0) * rf], B = [Math.sin(a1) * rf, Math.cos(a1) * rf]; if (i === 0) { const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; out.paredes.push([A[0], A[1], m[0] - 0.7, m[1], 0, y1, p], [m[0] + 0.7, m[1], B[0], B[1], 0, y1, p], [m[0] - 0.7, m[1], m[0] + 0.7, m[1], 3.2, y1, p]); } else out.paredes.push([A[0], A[1], B[0], B[1], 0, y1, p]); } }
    else { const e = h - p / 2; out.paredes.push([-e, -e, e, -e, 0, y1, p], [e, -e, e, e, 0, y1, p], [-e, -e, -e, e, 0, y1, p], [-e, e, -0.7, e, 0, y1, p], [0.7, e, e, e, 0, y1, p], [-0.7, e, 0.7, e, 3.2, y1, p]); }
    out.lajes.push({ x: 0, z: 0, w: 2 * Lo.a, d: 2 * Lo.a, y: 0.62 }); out.rampas.push({ x: 0, z: h + 0.55, w: 1.8, d: 0.6, y0: 0, y1: 0.62, eixo: 'z', sobe: -1 });
    Lo.lances.forEach((l) => { const G = lanceGeo(Lo, l.s); out.rampas.push({ x: G.x, z: G.z, w: G.eixo === 'z' ? Lo.ws : Lo.L, d: G.eixo === 'z' ? Lo.L : Lo.ws, y0: l.y0 + 0.6, y1: l.y1 + 0.6, eixo: G.eixo, sobe: G.sobe }); const b = bordaInterna(Lo, l.s); out.paredes.push([b[0], b[1], b[2], b[3], l.y0 + 0.4, l.y1 + 1.6, 0.06]); });
    Lo.patamares.forEach((pt) => { const c = Lo.cant[pt.c]; out.lajes.push({ x: c[0], z: c[1], w: Lo.ws, d: Lo.ws, y: pt.y + 0.6 }); });
    Lo.planos.forEach((pl) => { const G = lanceGeo(Lo, pl.s); out.lajes.push({ x: G.x, z: G.z, w: G.eixo === 'x' ? Lo.L : Lo.ws, d: G.eixo === 'x' ? Lo.ws : Lo.L, y: pl.y + 0.6 }); });
    const S = 2 * Lo.a - 2 * Lo.ws; Lo.plataformas.forEach((pl) => out.lajes.push({ x: 0, z: 0, w: S, d: S, y: pl.y + 0.6 }));
    if (o.tipo === 'torre-relogio-mourisca') [0, 2, 4, 6].forEach((i) => { const a = i / 8 * TAU + Math.PI / 8; out.blocos.push({ x: Math.sin(a) * (h + 0.6), z: Math.cos(a) * (h + 0.6), w: 1.2, d: 1.2, y0: 0, y1: 1.1 }); });
    return out;
  }
  if (window.Estruturas) Estruturas.registrar(/^torre-relogio-/, estruturas);

  /* ═════════════════════════════ registro, painel, tecla E ═════════════════════════════ */
  function subir(id, onde) {
    const R = RT.get(id), V = window.View3D; if (!R || !V || !V._camera) { C.toast('Abra o "Ver em 3D" para subir na torre.', 'warn'); return; }
    const Lo = R.L, pl = onde === 'sino' ? Lo.planos[1] : Lo.planos[0], G = lanceGeo(Lo, pl.s), p = C.mundo(R, G.x, pl.y + 0.6, G.z), alvo = C.mundo(R, 0, pl.y + 0.6, 0);
    Object.assign(V._camera, { x: p.x, y: p.y + (V.EYE_HEIGHT || 1.65), z: p.z, yaw: Math.atan2(-(alvo.x - p.x), alvo.z - p.z), pitch: -0.2 });
    C.toast(onde === 'sino' ? '🔔 Campanário.' : '⚙️ Sala da máquina — a máquina está funcionando.');
  }
  function painel(obj) {
    const t = TIPOS[obj.tipo], st = obj.torre || {};
    return '<div class="map-panel-section torreRelogio"><div class="map-panel-section-title">🕰️ ' + C.esc(t.rot.split(' (')[0]) + '</div><div style="font-size:12px;line-height:1.45;margin-bottom:6px">' + C.esc(t.info) + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" data-bater>🔔 Badalar agora</button><button type="button" class="btn btn-sm" data-subir="mec">⚙️ Ir à sala da máquina</button><button type="button" class="btn btn-sm" data-subir="sino">🔔 Ir ao campanário</button></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn btn-sm" data-relojoeiro>🧑‍🔧 Chamar o relojoeiro (sobe, inspeciona e dá corda)</button></div>'
      + '<label class="map-panel-field" style="margin-top:6px">Movimento dos ponteiros e engrenagens <select data-mov class="input" style="font-size:12px"><option value="tic_tac"' + ((st.movimento || 'tic_tac') === 'tic_tac' ? ' selected' : '') + '>tique-taque (salta a cada batida)</option><option value="continuous"' + (st.movimento === 'continuous' ? ' selected' : '') + '>contínuo (varredura)</option></select></label>'
      + '<label class="map-panel-field" style="margin-top:6px"><input type="checkbox" data-mudo' + (st.mudo ? ' checked' : '') + '> Silenciar os sinos (a máquina continua andando)</label>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">Badaladas registradas: ' + (((st.estado && st.estado.batidas) || 0)) + (st.estado && st.estado.corda != null ? ' · última corda no dia ' + Math.floor(st.estado.corda / 24) : '') + '</div></div>';
  }
  function wire(panel, obj) {
    const q = (s) => panel.querySelector('.torreRelogio ' + s); if (!q('[data-bater]')) return;
    q('[data-bater]').onclick = () => { const R = RT.get(obj.id); if (!R) { C.toast('Abra o "Ver em 3D" para ouvir os sinos.', 'warn'); return; } const h = C.horaOuRelogio(); badalar(R, h, R.L.t.quartos ? 4 : null); };
    panel.querySelectorAll('.torreRelogio [data-subir]').forEach((b) => { b.onclick = () => subir(obj.id, b.dataset.subir); });
    const grav = (patch) => { const v = Object.assign({}, obj.torre || {}, patch); obj.torre = v; if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, { torre: v }); };
    q('[data-mudo]').onchange = (e) => grav({ mudo: e.target.checked });
    q('[data-mov]').onchange = (e) => grav({ movimento: e.target.value });
    q('[data-relojoeiro]').onclick = () => chamarRelojoeiro(obj.id);
  }
  Object.keys(TIPOS).forEach((tipo) => {
    const t = TIPOS[tipo];
    OD.registrar(tipo, { rotulo: t.rot, padrao: 'padrao', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire,
      modelos: { padrao: { rotulo: t.rot + ' — ' + t.W + ' × ' + t.D + ' m, ' + t.H + ' m de altura', w: t.W, d: t.D, h: t.H,
        build(P, c) { const Lo = LAY(tipo, c.W, c.D, c.H); exterior(P, c, Lo, tipo); },
        depois(g0, c, malhas) { if (c.wf) return; const ant = RT.get(c.obj.id); if (ant) descartar(ant, true); RT.set(c.obj.id, { id: c.obj.id, obj: c.obj, tipo, g: g0, eng: c.engine, T: c.T, L: LAY(tipo, c.W, c.D, c.H), int: null, vivo: null, fila: [], ultimoQ: null, casca: malhas || [], angTrem: +((c.obj.torre && c.obj.torre.estado && c.obj.torre.estado.trem) || 0) }); } } } });
    C.definirCategoria(tipo);
    C.docs(tipo, { r: t.rot + '. ' + t.info, u: 'No 3D, entre pela porta e suba a escada interna (lances junto às paredes) até a sala da máquina e o campanário — ou use os botões do painel. Os ponteiros seguem a hora do cenário (tique-taque ou contínuo); a cada hora cheia o martelo bate no sino (e os quartos, nos tipos com carrilhão). "Chamar o relojoeiro": o robô sobe pela escada, inspeciona e dá corda.', m: 'Máquinas de torre: trens de marcha, horas e quartos; escape de gravidade (Denison, 1854), de âncora e verge e foliot; relógio elétrico mestre–escravo. Pesquisa: assets/pesquisas §50.' });
  });
  function registrarE() { const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true; I.registrar({ id: 'torre-relogio', prioridade: 13, alvo(m) { if (!m.obj || !/^torre-relogio-/.test(m.obj.tipo)) return null; return { rotulo: 'tocar as badaladas da hora', executar: () => { const R = RT.get(m.obj.id); if (R) badalar(R, C.horaOuRelogio(), R.L.t.quartos ? 4 : null); } }; } }); }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500);
  window.ODTorresRelogio = { RT, TIPOS, LAY, badalar, subir, estruturas, verificarHora, grafoTorre, chamarRelojoeiro, darCorda, tocarSino };
})();
