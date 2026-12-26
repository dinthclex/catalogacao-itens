/* js/objetos/lab-eletro-357.js — [357ª, lote C2] BOBINAS, NÚCLEOS DE FERRO, TRANSFORMADOR MONTÁVEL E PLACA DIDÁTICA DE CIRCUITOS, FUNCIONAIS,
 * COM O MODO ESTUDO (window.LabEletro357).
 *
 * Pedido (verbatim, trechos):
 *  • "bobina de um transformador desmontável para ensino de física. Deve ser funcional e os bornes devem ser encaixáveis. Dimensões: 8,8cm x
 *    11,1cm. A espessura do metal pintado de preto é de 4mm. Pesquise sobre esa bobina de 1000 espiras da fabricante alemã Leybold."
 *  • "núcleo de ferro para encaixar na bobina. Pesquise sobre formatos, medidas e tipos ... Faça o modo estudo desses objetos, esplicando o
 *    funcionamento, o efeito magnético, a passagem da corrente e a geração dos campos. Também, como a tensão se modifica ... A barra reta em 'I'
 *    tem as dimensões 15cm x 4cm x 3,8cm (as lâminas são empinhadas nessa dimensão). Há 4 entradas para bornes. Deve ser funcional."
 *  • "placa didática de circuitos elétricos ... Deve ser funcional, montável, desmontável, os bornes devem encaixar, deve ser possível colocar,
 *    tirar e reposicinar os fios fazendo ligações ... ligar na energia, ligar uma lâmpada ... As peças laranja em formato de trapézio tem 3,8cm na
 *    base de cima, uma das laterais é perpendicular a placa e tem 1,9cm, a base de baixo tem 5,7cm e a espessura da peça é de 1,25cm ... a colocação
 *    dos adesivos indicando as conexões e identificação dos fios, o encaixe dos bornes, também as peças pretas que tem bornes ... e um elemento
 *    eletrônico (um resistor ou capacitor). Dimensões da placa: 40cm (largura) x 25,8cm (profundidade) x 1,8cm (altura)."
 * Pesquisa (nota assets/pesquisas/transformador-placa-circuitos-357.md): o transformador desmontável didático clássico (ex.: Leybold 562 11 —
 * núcleo em U com culatra, seção de 4 × 4 cm, ferro laminado — e as bobinas de 250, 500, 1000 e 10 000 espiras com tomadas de segurança). Aqui
 * com a marca fictícia DIDAKTRON.
 * O que faz:
 *  • Bobinas (250, 500, 1000, 10 000 espiras; tomadas A, M (meio) e E): deitada (como na mesa) ou em pé; "Encaixar no núcleo" (perna esquerda ou
 *    direita de um núcleo em U) e "Ligada em" (a primária recebe a fonte CA ou o gerador). A secundária vira uma SAÍDA de sinal: V2 = V1·N2/N1
 *    (× acoplamento: 0,95 com o núcleo fechado pela barra, 0,30 aberto; em CC, nada) — dá para medir com o osciloscópio e os medidores.
 *  • Núcleos: barra "I" 15 × 4 × 3,8 cm (lâminas empilhadas, 4 furos com ilhós), núcleo em "U" 15 × 13 cm (seção 4 × 4) e "U + barra".
 *  • Placa didática 40 × 25,8 × 1,8 cm: blocos de bornes em trapézio (laranja ou verde), trilhas de fio, adesivos numerados (nós 1–6); 5 encaixes
 *    para as peças pretas de 2 pinos (lâmpada, resistor, capacitor, chave, LED, pilhas, amperímetro, ponte) e fios avulsos entre os nós; energia
 *    pelas pilhas ou por uma fonte de alimentação; o circuito é RESOLVIDO (análise nodal) e as lâmpadas/LEDs acendem com a potência certa.
 *  • Modo estudo do transformador e da placa (EstudoLab357).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet, CC = () => window.CatalogoCasa, LF = () => window.LabFisica357, TAU = Math.PI * 2;
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const objs = () => ((mapa() || {}).objects || []);
  const objPorId = (id) => objs().find((o) => o.id === id);
  const fmt = (v, u, c) => (LF() ? LF().fmtSI(v, u, c) : v + ' ' + u);
  function reabrir(panel, obj, ctx) { setTimeout(() => { try { const vivo = ((ctx._map && ctx._map.objects) || []).find((x) => x.id === obj.id) || obj, st = panel.scrollTop; Promise.resolve(ctx._openObjectPanel(vivo, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {}); } catch (e) { /* ignora */ } }, 40); }
  const salvarOutro = (o, patch, rotulo) => { Object.assign(o, patch); Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete o[k]; }); try { const M = window.MapView; if (M && M._saveMap) M._saveMap(rotulo || 'Encaixar'); M._redrawDirty = true; } catch (e) { /* ignora */ } try { const V = window.View3D; if (V && V._engine && V._engine.rebuildObjectIncremental) V._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } };

  /* ═══════════════════════ BOBINAS ═══════════════════════ */
  const BOB = { n250: { n: 250, I: 5, R: 0.6, fio: 'cobre 1,5 mm' }, n500: { n: 500, I: 2.5, R: 2.5, fio: 'cobre 1,0 mm' }, n1000: { n: 1000, I: 1.25, R: 9.5, fio: 'cobre 0,7 mm' }, n10000: { n: 10000, I: 0.1, R: 1350, fio: 'cobre 0,2 mm' } };
  const bobDe = (o) => BOB[(o && o.modelo) || 'n1000'] || BOB.n1000;
  const PW = 0.088, PH = 0.111, PE = 0.004, LC = 0.07, YH = 0.04, FURO = 0.042;   /* placa 8,8 × 11,1 × 0,4 cm; comprimento da bobina 7 cm; centro do furo a 4 cm da base */
  function placaFrente(P, K, z, frente, b) {
    const preto = K.pintado(0x141414), s = new K.T.Shape(); s.moveTo(-PW / 2 + 0.006, 0); s.lineTo(PW / 2 - 0.006, 0); s.quadraticCurveTo(PW / 2, 0, PW / 2, 0.006); s.lineTo(PW / 2, PH - 0.006); s.quadraticCurveTo(PW / 2, PH, PW / 2 - 0.006, PH); s.lineTo(-PW / 2 + 0.006, PH); s.quadraticCurveTo(-PW / 2, PH, -PW / 2, PH - 0.006); s.lineTo(-PW / 2, 0.006); s.quadraticCurveTo(-PW / 2, 0, -PW / 2 + 0.006, 0);
    const h = new K.T.Path(), f = FURO / 2; h.moveTo(-f, YH - f); h.lineTo(f, YH - f); h.lineTo(f, YH + f); h.lineTo(-f, YH + f); h.lineTo(-f, YH - f); s.holes.push(h);
    P.extrudar(s, PE, 0, 0, z, preto);
    if (!frente) return;
    const zf = z + PE / 2, adesivo = (m) => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; };   /* [376ª] adesivos: nunca disputam a profundidade com a placa */
    P.plano(PW * 0.9, 0.034, 0, PH - 0.021, zf + 0.0004, adesivo(K.textura('bob357r' + b.n, (g, w, hh) => { g.clearRect(0, 0, w, hh); g.fillStyle = '#e8dcc0'; g.font = '700 ' + Math.round(hh * 0.22) + 'px Arial'; g.textAlign = 'center'; [['A', 0.18], ['M', 0.5], ['E', 0.82]].forEach(([t, x]) => g.fillText(t, w * x, hh * 0.18)); g.font = '600 ' + Math.round(hh * 0.17) + 'px Arial'; g.fillText(b.n.toLocaleString('pt-BR') + ' esp.', w * 0.18, hh * 0.82); g.fillText(String(b.I).replace('.', ',') + ' A', w * 0.5, hh * 0.82); g.fillText('ca. ' + String(b.R).replace('.', ',') + ' Ω', w * 0.82, hh * 0.82); }, 256, 100, { transparent: true, alphaTest: 0.1 })));
    P.plano(0.036, 0.011, 0, 0.011, zf + 0.0004, adesivo(K.textura('bob357marca', (g, w, hh) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#ddd'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, hh - 6); g.fillStyle = '#eee'; g.font = '800 ' + Math.round(hh * 0.5) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DIDAKTRON', w / 2, hh / 2); }, 256, 76)));
    [-0.026, 0, 0.026].forEach((x) => { P.cilDeitado(0.0042, 0.003, 'z', x, PH - 0.016, zf + 0.0015, K.metal(0xc9a54a, 0.3), { seg: 14 }); P.cilDeitado(0.002, 0.0032, 'z', x, PH - 0.016, zf + 0.0016, K.plastico(0x0a0a0a, 0.6), { seg: 10 }); });   /* tomadas de segurança 4 mm */
  }
  function bobinaGeo(P, K, b) {
    placaFrente(P, K, LC / 2 + PE / 2, true, b); placaFrente(P, K, -LC / 2 - PE / 2, false, b);
    /* enrolamento (cobre) em volta do carretel de seção quadrada */
    const cobre = K.metal(0xc06a2b, b.n === 1000 ? 0.24 : 0.42), ext = b.n >= 10000 ? 0.074 : 0.07, s = new K.T.Shape(), r = 0.012, a = ext / 2;
    s.moveTo(-a + r, YH - a); s.lineTo(a - r, YH - a); s.quadraticCurveTo(a, YH - a, a, YH - a + r); s.lineTo(a, YH + a - r); s.quadraticCurveTo(a, YH + a, a - r, YH + a); s.lineTo(-a + r, YH + a); s.quadraticCurveTo(-a, YH + a, -a, YH + a - r); s.lineTo(-a, YH - a + r); s.quadraticCurveTo(-a, YH - a, -a + r, YH - a);
    const f = FURO / 2 + 0.002, h = new K.T.Path(); h.moveTo(-f, YH - f); h.lineTo(f, YH - f); h.lineTo(f, YH + f); h.lineTo(-f, YH + f); h.lineTo(-f, YH - f); s.holes.push(h);
    P.extrudar(s, LC, 0, 0, 0, cobre);   /* [376ª] o filme transparente da de 1000 espiras era uma 2ª casca igual por cima da 1ª (faces no mesmo plano piscando); agora é o próprio cobre mais liso */
  }
  function bobina(P, c) {
    const { K, obj } = c, o = obj || {}, b = bobDe(o);
    if (o.pe357) P.sub(0, LC / 2 + PE, YH, { rx: -Math.PI / 2 }, (Q) => bobinaGeo(Q, K, b)); else bobinaGeo(P, K, b);
  }
  /** posição (local do objeto) das 3 tomadas */
  BORNES357(); function BORNES357() { const set = () => { const F = LF(); if (!F) { setTimeout(set, 300); return; } F.BORNES['bobina-357'] = (o) => [-0.026, 0, 0.026].map((x, i) => { const l = [x, PH - 0.016, LC / 2 + PE + 0.003]; return { id: 'AME'[i], rot: 'tomada ' + 'AME'[i], local: o.pe357 ? [x, LC / 2 + PE + l[2], YH - l[1]] : l }; }); F.SAIDAS['bobina-357'] = saidasBobina; }; set(); }

  /* ═══════════════════════ NÚCLEOS ═══════════════════════ */
  const ferro = (K) => K.textura('ferro357lam', (g, w, h) => { g.fillStyle = '#4c5b5a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = y % 6 ? 'rgba(40,48,48,.6)' : 'rgba(110,130,125,.5)'; g.fillRect(0, y, w, 1); } for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(' + (90 + Math.random() * 80 | 0) + ',' + (150 + Math.random() * 60 | 0) + ',' + (120 + Math.random() * 50 | 0) + ',.35)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); } }, 256, 128, { roughness: 0.55, metalness: 0.5 });
  const verdeSup = (K) => K.textura('ferro357topo', (g, w, h) => { g.fillStyle = '#3f6b55'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(160,210,180,.45)' : 'rgba(20,40,30,.5)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); g.fill(); } }, 256, 128, { roughness: 0.45, metalness: 0.4 });
  /* [360ª] "Sobre o objeto 'Núcleo de ferro laminado', deve ter furos de verdade para que sejam encaixados os bornes." — antes os 4 furos eram
     só um disco preto pintado em cima da barra maciça. Agora a barra é montada em volta de 4 FUROS PASSANTES de 5,2 mm (o pino do borne
     banana de 4 mm entra com folga): trechos inteiros entre os furos e, em cada furo, as duas faixas da frente e de trás; ilhó de latão em
     volta da boca (anel aberto no meio) e o tubo escuro por dentro (dá para ver a profundidade). */
  function barraI(P, K, x, y, z, comprido) {   /* 15 × 4 (altura) × 3,8 (profundidade, lâminas empilhadas nessa direção); 4 furos passantes com ilhós de latão */
    const L = 0.15, H = 0.04, D = 0.038, hw = 0.0052, FX = [-0.05, -0.017, 0.017, 0.05], fe = ferro(K), vs = verdeSup(K), lat = K.metal(0xc9a54a, 0.3);
    let x0 = -L / 2; const pedaco = (a, b) => { if (b - a > 1e-4) { P.caixa(b - a, H, D, x + (a + b) / 2, y + H / 2, z, fe); P.caixa(b - a, 0.0008, D, x + (a + b) / 2, y + H + 0.0004, z, vs); } };
    FX.forEach((dx) => { pedaco(x0, dx - hw / 2); const fz = (D - hw) / 2; [-1, 1].forEach((k) => { P.caixa(hw, H, fz, x + dx, y + H / 2, z + k * (hw / 2 + fz / 2), fe); P.caixa(hw, 0.0008, fz, x + dx, y + H + 0.0004, z + k * (hw / 2 + fz / 2), vs); }); x0 = dx + hw / 2;
      P.cil(hw / 2 - 0.0002, hw / 2 - 0.0002, H - 0.001, x + dx, y + H / 2, z, K.plastico(0x0d0d0d, 0.8), { seg: 14, aberto: true });   /* parede do furo */
      P.toro(0.0036, 0.0011, x + dx, y + H + 0.0011, z, lat, { rx: Math.PI / 2, seg: 18 }); });   /* ilhó (anel) */
    pedaco(x0, L / 2);
    void comprido;
  }
  function nucleoU(P, K, x0, y0) {   /* U de 15 × 13 cm, seção 4 × 4 cm, pernas para cima */
    const W = 0.15, H = 0.13, s = 0.04, fe = ferro(K); P.caixa(W, s, s, x0, y0 + s / 2, 0, fe); [-1, 1].forEach((k) => P.caixa(s, H - s, s, x0 + k * (W / 2 - s / 2), y0 + s + (H - s) / 2, 0, fe));
    P.caixa(W, 0.002, s + 0.001, x0, y0 + s / 2, 0, K.metal(0x8f9a9c, 0.4)); P.cilDeitado(0.006, s + 0.012, 'z', x0, y0 + s / 2, 0, K.metal(0x9ea3a8, 0.3), { seg: 6 });   /* parafuso de fixação */
  }
  function nucleo(P, c) {
    const { K, obj } = c, md = (obj && obj.modelo) || 'barra_i';
    if (md === 'barra_i') barraI(P, K, 0, 0, 0); else if (md === 'u') nucleoU(P, K, 0, 0); else { nucleoU(P, K, 0, 0); barraI(P, K, 0, 0.13, 0); }
  }
  BORNES357b(); function BORNES357b() { const set = () => { const F = LF(); if (!F) { setTimeout(set, 300); return; } F.BORNES['nucleo-ferro-357'] = (o) => (o.modelo || 'barra_i') === 'barra_i' ? [-0.05, -0.017, 0.017, 0.05].map((dx, i) => ({ id: 'f' + (i + 1), rot: 'furo ' + (i + 1), local: [dx, 0.041, 0] })) : []; }; set(); }

  /* ═══════════════════════ TRANSFORMADOR (encaixes e a tensão induzida) ═══════════════════════ */
  const pernaX = (perna) => (perna === 'esq' ? -1 : 1) * (0.15 / 2 - 0.02);
  function encaixar(o, nucleoId, perna) {
    const n = objPorId(nucleoId); if (!n || !LF()) return false;
    if (o.tipo === 'bobina-357') { const w = LF().mundo(n, [pernaX(perna), 0, 0]); salvarOutro(o, { x: w[0], y: w[2], elevacao: (n.elevacao || 0) + 0.04, angulo: n.angulo || 0, pe357: true, enc357: { nucleo: nucleoId, perna }, semY0: true }, 'Encaixar a bobina no núcleo'); return true; }
    if (o.tipo === 'nucleo-ferro-357') { salvarOutro(o, { x: n.x, y: n.y, elevacao: (n.elevacao || 0) + 0.13, angulo: n.angulo || 0, enc357: { nucleo: nucleoId }, semY0: true }, 'Fechar o núcleo com a barra'); return true; }
    return false;
  }
  /** estado do núcleo em U: bobinas nas pernas e a barra em cima */
  function estadoNucleo(id) {
    const bob = objs().filter((x) => x.tipo === 'bobina-357' && x.enc357 && x.enc357.nucleo === id), barra = objs().some((x) => x.tipo === 'nucleo-ferro-357' && x.enc357 && x.enc357.nucleo === id), n = objPorId(id);
    return { bobinas: bob, fechado: barra || (n && n.modelo === 'u_barra'), k: barra || (n && n.modelo === 'u_barra') ? 0.95 : 0.3 };
  }
  /** a primária do núcleo: a bobina que está ligada numa fonte (o sinal que chega nela) */
  function primariaDe(nucleoId, exceto) { const e = estadoNucleo(nucleoId); for (const b of e.bobinas) { if (exceto && b.id === exceto) continue; const s = LF() && LF().sinalDa(b.liga1_357); if (s) return { b, s }; } return null; }
  function saidasBobina(o) {
    const b = bobDe(o), base = [{ id: 'AE', rot: 'A–E (' + b.n + ' esp.)', f: 1 }, { id: 'AM', rot: 'A–M (' + b.n / 2 + ' esp.)', f: 0.5 }];
    if (!o.enc357 || !o.enc357.nucleo || !LF()) return base.map((x) => ({ id: x.id, rot: x.rot + ' — fora do núcleo', sinal: { dc: 0 } }));
    const pr = primariaDe(o.enc357.nucleo, o.id), e = estadoNucleo(o.enc357.nucleo);
    return base.map((x) => {
      if (!pr) return { id: x.id, rot: x.rot + ' — sem primária ligada', sinal: { dc: 0 } };
      const s = pr.s, n1 = bobDe(pr.b).n, n2 = b.n * x.f, r = (n2 / n1) * e.k;
      if (!s.f) return { id: x.id, rot: x.rot + ' — primária em CC: não induz', sinal: { dc: 0 } };
      return { id: x.id, rot: x.rot + ' — secundária (×' + (Math.round(r * 1000) / 1000).toString().replace('.', ',') + ')', sinal: { forma: s.forma, f: s.f, A: (s.A || 0) * r, off: 0, duty: s.duty, fase: 0.5 } };
    });
  }

  /* ═══════════════════════ PLACA DIDÁTICA DE CIRCUITOS ═══════════════════════ */
  /* blocos (nó, centro x/z em m, eixo do comprimento 'x'|'z', lado do chanfro ±1) e encaixes (2 blocos lado a lado) — como na foto */
  const BLOCOS = [
    { id: 'L3', no: 3, x: -0.135, z: -0.024, eixo: 'x', ch: -1 }, { id: 'L4', no: 4, x: -0.135, z: 0, eixo: 'x', ch: -1 }, { id: 'L5', no: 5, x: -0.135, z: 0.024, eixo: 'x', ch: -1 },
    { id: 'T3', no: 3, x: -0.012, z: -0.078, eixo: 'z', ch: -1 }, { id: 'T2', no: 2, x: 0.012, z: -0.078, eixo: 'z', ch: -1 },
    { id: 'R2', no: 2, x: 0.135, z: -0.012, eixo: 'x', ch: 1 }, { id: 'R1', no: 1, x: 0.135, z: 0.012, eixo: 'x', ch: 1 },
    { id: 'B6', no: 6, x: -0.012, z: 0.075, eixo: 'z', ch: 1 }, { id: 'B1', no: 1, x: 0.012, z: 0.075, eixo: 'z', ch: 1 },
  ];
  const ENCAIXES = [{ id: 's32', a: 'T3', b: 'T2', rot: 'em cima (nós 3–2)' }, { id: 's21', a: 'R2', b: 'R1', rot: 'à direita (nós 2–1)' }, { id: 's61', a: 'B6', b: 'B1', rot: 'embaixo (nós 6–1)' }, { id: 's34', a: 'L3', b: 'L4', rot: 'à esquerda (nós 3–4)' }, { id: 's45', a: 'L4', b: 'L5', rot: 'à esquerda (nós 4–5)' }];
  const TRILHAS = [[[-0.135 + 0.0285, -0.024], [-0.085, -0.024], [-0.085, -0.105], [-0.012, -0.105], [-0.012, -0.078 - 0.0285]], [[0.012, -0.078 - 0.0285], [0.012, -0.105], [0.105, -0.105], [0.105, -0.012], [0.135 - 0.0285, -0.012]], [[0.135 - 0.0285, 0.012], [0.105, 0.012], [0.105, 0.105], [0.012, 0.105], [0.012, 0.075 + 0.0285]]];
  const PECAS = [['vazio', '— vazio —'], ['lampada', '💡 Lâmpada (6 V · 0,3 A)'], ['resistor', '▭ Resistor'], ['capacitor', '🔋 Capacitor'], ['chave', '⏻ Chave (interruptor)'], ['led', '🔴 LED'], ['pilhas', '🔋 Pilhas (fonte)'], ['amperimetro', '🅰 Amperímetro'], ['ponte', '— Ponte (fio curto)']];
  function cfgPlaca(o) {
    const c = o && o.circ357;
    if (c) return c;
    return { slots: { s61: { tipo: 'pilhas', v: 6 }, s32: { tipo: 'lampada', v: 6 }, s21: { tipo: 'chave', fechada: true }, s34: { tipo: 'resistor', r: 47 } }, fios: [{ a: 3, b: 6, cor: '#d32f2f' }, { a: 4, b: 3, cor: '#111111', solto: false }].slice(0, 1), externa: null, corBloco: 'verde' };
  }
  const bloco = (id) => BLOCOS.find((b) => b.id === id);
  /** análise nodal (CC): nós 1–6 (terra = 1); resistores, fontes de tensão com resistência interna, LEDs (iterado) */
  function resolver(o) {
    const c = cfgPlaca(o), N = 6, E = [];
    const R = (a, b, r, k, info) => E.push({ t: 'R', a, b, r: Math.max(1e-3, r), k, info });
    Object.keys(c.slots || {}).forEach((sid) => { const s = c.slots[sid], en = ENCAIXES.find((x) => x.id === sid); if (!s || !en || s.tipo === 'vazio') return; const a = bloco(en.a).no, b = bloco(en.b).no;
      if (s.tipo === 'lampada') { const v = num(s.v, 6), p = num(s.p, 1.8); R(a, b, v * v / p, sid, { tipo: 'lampada', vn: v, pn: p }); }
      else if (s.tipo === 'resistor') R(a, b, num(s.r, 100), sid, { tipo: 'resistor' });
      else if (s.tipo === 'capacitor') R(a, b, 1e12, sid, { tipo: 'capacitor' });
      else if (s.tipo === 'chave') R(a, b, s.fechada === false ? 1e12 : 0.01, sid, { tipo: 'chave' });
      else if (s.tipo === 'ponte' || s.tipo === 'amperimetro') R(a, b, 0.01, sid, { tipo: s.tipo });
      else if (s.tipo === 'led') E.push({ t: 'D', a, b, k: sid, cor: s.cor || '#ff2a2a' });
      else if (s.tipo === 'pilhas') E.push({ t: 'V', a, b, v: num(s.v, 6), r: 0.4, k: sid });   /* a = +, b = − */
    });
    (c.fios || []).forEach((f, i) => { if (f && f.a && f.b && f.a !== f.b) R(+f.a, +f.b, 0.02, 'fio' + i, { tipo: 'fio' }); });
    if (c.externa && c.externa.liga && LF()) { const s = LF().sinalDa(c.externa.liga); const v = s ? (s.f ? (s.A || 0) * Math.SQRT1_2 : (s.dc || 0)) : 0; if (s) E.push({ t: 'V', a: +c.externa.mais || 3, b: +c.externa.menos || 1, v, r: 0.2, k: 'ext', ac: !!s.f }); }
    /* LEDs: modelo por partes (aberto abaixo de 1,8 V; 1,8 V + 15 Ω acima), algumas passadas */
    const est = {}; E.filter((e) => e.t === 'D').forEach((e) => { est[e.k] = false; });
    let sol = null;
    for (let it = 0; it < 6; it++) {
      const els = E.map((e) => e.t === 'D' ? (est[e.k] ? { t: 'V', a: e.a, b: e.b, v: 1.8, r: 15, k: e.k, diodo: true } : { t: 'R', a: e.a, b: e.b, r: 1e12, k: e.k, diodo: true }) : e);
      sol = mna(N, els);
      let mudou = false; E.filter((e) => e.t === 'D').forEach((e) => { const vd = (sol.v[e.a] || 0) - (sol.v[e.b] || 0), on = est[e.k] ? -(sol.i[e.k] || 0) > 0 : vd > 1.8;   /* ligado, o LED é uma "fonte" de 1,8 V que CONSOME: corrente de a para b = −i */ if (on !== est[e.k]) { est[e.k] = on; mudou = true; } });
      if (!mudou) break;
    }
    /* resultados por encaixe */
    const out = { v: sol.v, el: {} };
    E.forEach((e) => { const i = (e.t === 'D' ? -1 : 1) * (sol.i[e.k] || 0), vab = (sol.v[e.a] || 0) - (sol.v[e.b] || 0); const r = { i, v: vab, tipo: e.info ? e.info.tipo : e.t === 'D' ? 'led' : 'pilhas' };
      if (e.info && e.info.tipo === 'lampada') r.brilho = cl(Math.abs(vab * i) / e.info.pn, 0, 1.6); if (e.t === 'D') r.brilho = est[e.k] ? cl(Math.abs(i) / 0.02, 0, 1.5) : 0; out.el[e.k] = r; });
    return out;
  }
  function mna(N, els) {
    /* incógnitas: tensões dos nós 2..N (nó 1 = terra) + corrente de cada fonte */
    const fontes = els.filter((e) => e.t === 'V'), n = (N - 1) + fontes.length, A = []; for (let i = 0; i < n; i++) A.push(new Float64Array(n + 1));
    const ix = (no) => (no <= 1 ? -1 : no - 2), G = (a, b, g) => { const i = ix(a), j = ix(b); if (i >= 0) A[i][i] += g; if (j >= 0) A[j][j] += g; if (i >= 0 && j >= 0) { A[i][j] -= g; A[j][i] -= g; } };
    for (let k = 0; k < N - 1; k++) A[k][k] += 1e-9;
    els.forEach((e) => { if (e.t === 'R') G(e.a, e.b, 1 / e.r); });
    fontes.forEach((e, f) => { const r = N - 1 + f, i = ix(e.a), j = ix(e.b); if (i >= 0) { A[i][r] += 1; A[r][i] += 1; } if (j >= 0) { A[j][r] -= 1; A[r][j] -= 1; } A[r][r] -= e.r || 0; A[r][n] = e.v; });
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; const t = A[c]; A[c] = A[p]; A[p] = t; const d = A[c][c] || 1e-12; for (let k = c; k <= n; k++) A[c][k] /= d; for (let r = 0; r < n; r++) if (r !== c && A[r][c]) { const f2 = A[r][c]; for (let k = c; k <= n; k++) A[r][k] -= f2 * A[c][k]; } }
    const v = { 1: 0 }; for (let no = 2; no <= N; no++) v[no] = A[no - 2][n];
    const i = {}; els.forEach((e) => { if (e.t === 'R') i[e.k] = ((v[e.a] || 0) - (v[e.b] || 0)) / e.r; }); fontes.forEach((e, f) => { i[e.k] = -A[N - 1 + f][n]; });
    return { v, i };
  }
  /* blocos em trapézio: base 5,7, topo 3,8, lateral reta 1,9, espessura 1,25 cm; furos em cima e no chanfro */
  function blocoTrap(P, K, B, cor, yb) {
    const s = new K.T.Shape(); s.moveTo(-0.0285, 0); s.lineTo(0.0285, 0); s.lineTo(0.0285, 0.019); s.lineTo(-0.0095, 0.019); s.lineTo(-0.0285, 0);   /* lateral reta no +, chanfro no − */
    const m = K.plastico(cor, 0.45), furo = K.plastico(0x0a0a0a, 0.7), ry = (B.eixo === 'x' ? 0 : -Math.PI / 2) + (B.ch > 0 ? Math.PI : 0);
    P.extrudar(s, 0.0125, B.x, yb, B.z, m, { ry });
    const ax = B.eixo === 'x' ? [1, 0] : [0, 1], sg = B.ch > 0 ? -1 : 1, emX = (d) => B.x + ax[0] * d * sg, emZ = (d) => B.z + ax[1] * d * sg;
    [-0.004, 0.009, 0.022].forEach((d) => P.cil(0.0022, 0.0022, 0.001, emX(d), yb + 0.0192, emZ(d), furo, { seg: 10 }));   /* furos de 4 mm em cima */
    [-0.019].forEach((d) => P.cil(0.0022, 0.0022, 0.001, emX(d), yb + 0.0095, emZ(d), furo, { seg: 10, rz: ax[0] ? Math.PI / 4 * sg : 0, rx: ax[1] ? -Math.PI / 4 * sg : 0 }));
  }
  function peca(P, K, sid, s, xa, za, xb, zb, yb, res) {
    if (!s || s.tipo === 'vazio') return;
    const xm = (xa + xb) / 2, zm = (za + zb) / 2, ang = Math.atan2(xb - xa, zb - za), y = yb + 0.0195, preto = K.plastico(0x161616, 0.45), o = { ry: ang }, met = K.metal(0xc9ced3, 0.25);
    [[xa, za], [xb, zb]].forEach(([x, z]) => { P.cil(0.002, 0.002, 0.014, x, y + 0.005, z, met, { seg: 8 }); P.cil(0.0045, 0.0045, 0.006, x, y + 0.015, z, preto, { seg: 12 }); });   /* pinos banana nos furos de cima */
    P.caixa(0.012, 0.012, Math.hypot(xb - xa, zb - za) + 0.012, xm, y + 0.024, zm, preto, Object.assign({ r: 0.002 }, o));
    const yt = y + 0.03, br = res && res.el[sid] ? res.el[sid].brilho || 0 : 0;
    if (s.tipo === 'lampada') { P.cil(0.006, 0.006, 0.012, xm, yt + 0.006, zm, K.metal(0xb8a26a, 0.35), { seg: 14 }); P.add(new K.T.SphereGeometry(0.0085, 14, 10), K.vidro(0xfff6d8, 0.45), xm, yt + 0.019, zm, { solta: true, parte: 'lamp357:' + sid }); P.cil(0.0006, 0.0006, 0.008, xm, yt + 0.016, zm, K.metal(0x555555, 0.5), { seg: 4, rz: Math.PI / 2 }); }
    else if (s.tipo === 'resistor') { const r = Math.max(1, num(s.r, 100)), d = String(Math.round(r)).padEnd(2, '0'), e = Math.max(0, String(Math.round(r)).length - 2), CORES = [0x111111, 0x7a3e1d, 0xd32f2f, 0xf57c00, 0xfbc02d, 0x388e3c, 0x1976d2, 0x7b1fa2, 0x9e9e9e, 0xffffff];
      P.add(new K.T.CylinderGeometry(0.0035, 0.0035, 0.014, 12), K.plastico(0xd8c49a, 0.5), xm, yt + 0.004, zm, { rx: Math.PI / 2, ry: ang }); [+d[0], +d[1], e].forEach((k, i) => P.add(new K.T.CylinderGeometry(0.0037, 0.0037, 0.0015, 12), K.plastico(CORES[k] || 0x111111, 0.5), xm + Math.sin(ang) * (-0.004 + i * 0.0035), yt + 0.004, zm + Math.cos(ang) * (-0.004 + i * 0.0035), { rx: Math.PI / 2, ry: ang })); }
    else if (s.tipo === 'capacitor') P.cil(0.005, 0.005, 0.012, xm, yt + 0.006, zm, K.plastico(0x1d4ed8, 0.4), { seg: 14 });
    else if (s.tipo === 'chave') { P.caixa(0.01, 0.006, 0.016, xm, yt + 0.003, zm, K.plastico(0x222222, 0.4), o); P.caixa(0.003, 0.012, 0.003, xm + Math.sin(ang) * (s.fechada === false ? -0.003 : 0.003), yt + 0.011, zm + Math.cos(ang) * (s.fechada === false ? -0.003 : 0.003), K.cromo(), { rx: s.fechada === false ? -0.5 : 0.5, ry: ang }); }
    else if (s.tipo === 'led') { P.cil(0.0028, 0.0028, 0.006, xm, yt + 0.003, zm, K.plastico(0x333333, 0.5), { seg: 10 }); P.add(new K.T.SphereGeometry(0.003, 10, 8, 0, TAU, 0, Math.PI / 2), K.vidro(s.cor ? parseInt(String(s.cor).slice(1), 16) : 0xff2a2a, 0.7), xm, yt + 0.006, zm, { solta: true, parte: 'led357:' + sid }); }
    else if (s.tipo === 'pilhas') { [-1, 1].forEach((k) => P.cilDeitado(0.0072, 0.05, 'z', xm + Math.cos(ang) * k * 0.008, yt + 0.008, zm - Math.sin(ang) * k * 0.008, K.plastico(k > 0 ? 0x1b1b1b : 0xc62828, 0.4), { seg: 14, ry: ang })); }
    else if (s.tipo === 'amperimetro') { P.caixa(0.024, 0.014, 0.02, xm, yt + 0.007, zm, K.plastico(0xf2f2f2, 0.5), o); P.plano(0.018, 0.012, xm, yt + 0.0145, zm, K.textura('amp357', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h, h * 0.8, -2.6, -0.5); g.stroke(); g.font = '700 30px Arial'; g.fillStyle = '#111'; g.textAlign = 'center'; g.fillText('A', w / 2, h * 0.6); }, 128, 96), { rx: -Math.PI / 2, rz: -ang }); }
    else if (s.tipo === 'ponte') P.caixa(0.004, 0.004, Math.hypot(xb - xa, zb - za), xm, yt + 0.001, zm, K.metal(0xc9a54a, 0.3), o);
  }
  function placa(P, c) {
    const { K, W, D, H, obj } = c, o = obj || {}, cf = cfgPlaca(o), corB = cf.corBloco === 'laranja' ? 0xf26b1d : 0x1f9d55, yb = H, sx = W / 0.4, sz = D / 0.258;
    P.caixa(W, H, D, 0, H / 2, 0, K.plastico(0xf6f6f2, 0.7), { r: 0.002 }); P.caixa(W - 0.002, 0.0006, D - 0.002, 0, H - 0.001, 0, K.madeira(0xd9cfb8, 'mdf'));
    P.caixa(W + 0.0004, H * 0.4, D + 0.0004, 0, H * 0.2, 0, K.madeira(0xe6dcc6, 'mdf'));   /* borda do compensado */
    const B2 = BLOCOS.map((b) => Object.assign({}, b, { x: b.x * sx, z: b.z * sz }));
    B2.forEach((b) => blocoTrap(P, K, b, corB, yb));
    TRILHAS.forEach((t) => P.tubo(t.map(([x, z]) => [x * sx, yb + 0.002, z * sz]), 0.0018, K.plastico(0x1f9d55, 0.35)));
    /* adesivos (filme transparente com o número de cada bloco) */
    const ades = (txt, x, z, w, h) => { P.plano(w, h, x, yb + 0.0003, z, K.textura('ad357' + txt.replace(/\s/g, '_'), (g, ww, hh) => { g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, 0, ww, hh); g.strokeStyle = 'rgba(180,180,180,.7)'; g.lineWidth = 2; g.strokeRect(1, 1, ww - 2, hh - 2); g.fillStyle = '#111'; g.font = '700 ' + Math.round(hh * (txt.length > 3 ? 0.22 : 0.4)) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; const ls = txt.split(' '); ls.forEach((l, i) => g.fillText(l, ww / 2, hh * (i + 0.5) / ls.length)); }, 128, 128, { transparent: true }), { rx: -Math.PI / 2 }); };
    ades('3 4 5', -0.085 * sx, 0, 0.035, 0.07); ades('3 2', 0, -0.05 * sz, 0.04, 0.025); ades('2 1', 0.085 * sx, 0, 0.03, 0.04); ades('6 1', 0, 0.045 * sz, 0.04, 0.025);
    const res = resolver(o);
    ENCAIXES.forEach((en) => { const a = B2.find((b) => b.id === en.a), b = B2.find((b2) => b2.id === en.b), s = (cf.slots || {})[en.id]; const off = (bl) => { const ax = bl.eixo === 'x' ? [1, 0] : [0, 1], sg = bl.ch > 0 ? -1 : 1; return [bl.x + ax[0] * 0.009 * sg, bl.z + ax[1] * 0.009 * sg]; }; const pa = off(a), pb = off(b); peca(P, K, en.id, s, pa[0], pa[1], pb[0], pb[1], yb, res); });
    /* fios avulsos (banana–banana) entre os nós: do furo de cima de um bloco do nó A até o de um bloco do nó B */
    (cf.fios || []).forEach((f, i) => { const ba = B2.find((b) => b.no === +f.a), bb = B2.filter((b) => b.no === +f.b).sort((p, q) => Math.hypot(p.x - (ba ? ba.x : 0), p.z - (ba ? ba.z : 0)) - Math.hypot(q.x - (ba ? ba.x : 0), q.z - (ba ? ba.z : 0)))[0]; if (!ba || !bb) return;
      const ofs = (bl) => { const ax = bl.eixo === 'x' ? [1, 0] : [0, 1], sg = bl.ch > 0 ? -1 : 1; return [bl.x + ax[0] * 0.022 * sg, bl.z + ax[1] * 0.022 * sg]; }, pa = ofs(ba), pb = ofs(bb), d = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), alt = 0.02 + d * 0.25, cor = f.cor ? parseInt(String(f.cor).slice(1), 16) : 0xd32f2f;
      const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push([pa[0] + (pb[0] - pa[0]) * u, yb + 0.04 + Math.sin(Math.PI * u) * alt, pa[1] + (pb[1] - pa[1]) * u]); }
      P.tubo(pts, 0.0018, K.plastico(cor, 0.4), { cabo: 1, curvo: true }); [pa, pb].forEach(([x, z]) => { P.cil(0.0045, 0.0045, 0.022, x, yb + 0.03, z, K.plastico(cor, 0.4), { seg: 12 }); P.cil(0.002, 0.002, 0.012, x, yb + 0.016, z, K.metal(0xc9ced3, 0.25), { seg: 8 }); }); });
  }
  const PLACAS = new Set();
  function depoisPlaca(g, ctx) { const luzes = []; g.traverse((x) => { const p = x.userData && x.userData.parte; if (x.isMesh && typeof p === 'string' && /^(lamp|led)357:/.test(p)) { x.material = x.material.clone(); luzes.push({ m: x, k: p.split(':')[1], led: /^led/.test(p) }); } }); PLACAS.add({ g, obj: ctx && ctx.obj, luzes, t: 0 }); gancho(); atualizarPlaca([...PLACAS].pop()); }
  function atualizarPlaca(P) { const o = objPorId(P.obj && P.obj.id) || P.obj; let r; try { r = resolver(o); } catch (e) { return; } P.luzes.forEach((L) => { const b = r.el[L.k] ? r.el[L.k].brilho || 0 : 0, mt = L.m.material; if (L.led) { mt.emissive = mt.emissive || new (mt.color.constructor)(); mt.emissive.copy(mt.color).multiplyScalar(cl(b, 0, 1.2)); } else { mt.emissive = mt.emissive || new (mt.color.constructor)(); mt.emissive.setRGB(1 * cl(b, 0, 1.4), 0.78 * cl(b, 0, 1.4), 0.35 * cl(b * b, 0, 1.4)); mt.opacity = 0.45 + 0.5 * cl(b, 0, 1); } mt.needsUpdate = true; }); }
  let _g = false;
  function gancho() { const E = window.EnvironmentTimeSystem; if (_g) return; if (!E || !E.porQuadro) { setTimeout(gancho, 500); return; } _g = true; E.porQuadro.push((dt) => { PLACAS.forEach((P) => { let p = P.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { PLACAS.delete(P); return; } P.t += dt || 0.016; if (P.t > 0.4) { P.t = 0; atualizarPlaca(P); } }); }); }

  /* ═══════════════════════ painéis ═══════════════════════ */
  const sec = (t, h) => '<div class="map-panel-section le357"><div class="map-panel-section-title">' + t + '</div>' + h + '</div>';
  const campo = (rot, html) => '<label class="map-panel-field"><span>' + rot + '</span>' + html + '</label>';
  const opts = (L, v) => L.map(([a, b]) => '<option value="' + esc(a) + '"' + (String(a) === String(v) ? ' selected' : '') + '>' + esc(b) + '</option>').join('');
  const nucleosU = () => objs().filter((x) => x.tipo === 'nucleo-ferro-357' && (x.modelo === 'u' || x.modelo === 'u_barra'));
  function painel(o) {
    const bt = (k) => '<button type="button" class="btn secondary sm" data-estudo357="' + k + '" style="width:100%;margin-top:6px">🔬 Modo estudo</button>';
    if (o.tipo === 'bobina-357') {
      const b = bobDe(o), e = o.enc357 || {}, liga = o.liga1_357 ? o.liga1_357.obj + '|' + o.liga1_357.saida : '', F = LF();
      const fontes = [['', '— nada (secundária) —']]; objs().forEach((x) => { if (x.id === o.id || x.tipo === 'bobina-357') return; (F ? F.saidasDe(x) : []).forEach((s) => fontes.push([x.id + '|' + s.id, (x.nome || x.tipo) + ' › ' + s.rot])); });
      const sa = saidasBobina(o).map((s) => '<div style="font-size:11.5px">• ' + esc(s.rot) + (s.sinal.f ? ': <b>' + fmt(s.sinal.A * Math.SQRT1_2, 'V', 2) + ' RMS</b>' : '') + '</div>').join('');
      return sec('🧲 Bobina de ' + b.n.toLocaleString('pt-BR') + ' espiras', '<div style="font-size:11.5px;opacity:.8">' + b.fio + ' · até ' + String(b.I).replace('.', ',') + ' A · ' + String(b.R).replace('.', ',') + ' Ω · tomadas A, M (meio) e E</div>'
        + campo('Posição', '<select data-le="pe"><option value="">Deitada (na mesa)</option><option value="1"' + (o.pe357 ? ' selected' : '') + '>Em pé (eixo na vertical)</option></select>')
        + campo('Encaixar no núcleo', '<select data-le="enc">' + opts([['', '— fora do núcleo —']].concat(nucleosU().flatMap((n) => [[n.id + '|esq', (n.nome || 'Núcleo em U') + ' › perna esquerda'], [n.id + '|dir', (n.nome || 'Núcleo em U') + ' › perna direita']])), e.nucleo ? e.nucleo + '|' + e.perna : '') + '</select>')
        + campo('Ligada em (primária)', '<select data-le="liga">' + opts(fontes, liga) + '</select>') + '<div style="margin-top:4px">' + sa + '</div>' + bt('transformador-357'));
    }
    if (o.tipo === 'nucleo-ferro-357') {
      const md = o.modelo || 'barra_i'; let h = '<div style="font-size:11.5px;opacity:.8">Ferro-silício laminado (as lâminas isoladas cortam as correntes parasitas); seção de 4 × 4 cm.</div>';
      if (md === 'barra_i') h += campo('Fechar o núcleo', '<select data-le="encB">' + opts([['', '— solta —']].concat(nucleosU().filter((n) => n.modelo === 'u').map((n) => [n.id, 'em cima de ' + (n.nome || 'Núcleo em U')])), (o.enc357 || {}).nucleo || '') + '</select>');
      else { const e = estadoNucleo(o.id); h += '<div style="font-size:12px;margin-top:4px">Bobinas encaixadas: <b>' + e.bobinas.length + '</b> · núcleo <b>' + (e.fechado ? 'fechado (acoplamento ~95 %)' : 'aberto (acoplamento ~30 %)') + '</b></div>'; }
      return sec('🧱 Núcleo de ferro', h + bt('transformador-357'));
    }
    if (o.tipo === 'placa-circuitos-357') {
      const c = cfgPlaca(o), r = resolver(o), F = LF();
      let h = campo('Cor dos blocos', '<select data-le="cor">' + opts([['verde', 'Verde'], ['laranja', 'Laranja']], c.corBloco || 'verde') + '</select>');
      ENCAIXES.forEach((en) => { const s = (c.slots || {})[en.id] || { tipo: 'vazio' }, el = r.el[en.id];
        h += '<div style="border-top:1px solid rgba(148,163,184,.25);margin-top:6px;padding-top:4px"><div style="font-size:12px"><b>Encaixe ' + esc(en.rot) + '</b>' + (el ? ' — ' + fmt(Math.abs(el.v), 'V') + ', ' + fmt(Math.abs(el.i), 'A') + (el.brilho != null ? ', brilho ' + Math.round(el.brilho * 100) + ' %' : '') : '') + '</div>'
          + campo('Peça', '<select data-le="slot" data-s="' + en.id + '">' + opts(PECAS, s.tipo) + '</select>');
        if (s.tipo === 'resistor') h += campo('Resistência (Ω)', '<input type="number" data-le="sv" data-s="' + en.id + '" data-k="r" value="' + num(s.r, 100) + '" min="1">');
        if (s.tipo === 'pilhas') h += campo('Tensão (V) — + no nó ' + bloco(en.a).no, '<input type="number" data-le="sv" data-s="' + en.id + '" data-k="v" value="' + num(s.v, 6) + '" min="0" max="24" step="0.5">');
        if (s.tipo === 'chave') h += campo('Chave', '<select data-le="sv" data-s="' + en.id + '" data-k="fechada">' + opts([['1', 'Fechada (passa corrente)'], ['0', 'Aberta']], s.fechada === false ? '0' : '1') + '</select>');
        if (s.tipo === 'led') h += campo('Cor do LED', '<input type="color" data-le="sv" data-s="' + en.id + '" data-k="cor" value="' + (s.cor || '#ff2a2a') + '">');
        h += '</div>'; });
      h += '<div style="border-top:1px solid rgba(148,163,184,.25);margin-top:6px;padding-top:4px"><b style="font-size:12px">Fios avulsos (banana–banana)</b>';
      (c.fios || []).forEach((f, i) => { h += '<div style="display:flex;gap:4px;align-items:center;margin-top:3px">nó <select data-le="fa" data-i="' + i + '">' + opts([1, 2, 3, 4, 5, 6].map((n) => [n, n]), f.a) + '</select> → nó <select data-le="fb" data-i="' + i + '">' + opts([1, 2, 3, 4, 5, 6].map((n) => [n, n]), f.b) + '</select><input type="color" data-le="fc" data-i="' + i + '" value="' + (f.cor || '#d32f2f') + '" style="width:34px"><button type="button" class="btn secondary sm" data-le="frm" data-i="' + i + '">✕</button></div>'; });
      h += '<button type="button" class="btn secondary sm" data-le="fadd" style="width:100%;margin-top:4px">＋ Pôr um fio</button></div>';
      const fx = [['', '— nenhuma —']]; objs().forEach((x) => (F ? F.saidasDe(x) : []).forEach((s) => { if (x.tipo !== 'placa-circuitos-357') fx.push([x.id + '|' + s.id, (x.nome || x.tipo) + ' › ' + s.rot]); }));
      const ex = c.externa || {}; h += '<div style="border-top:1px solid rgba(148,163,184,.25);margin-top:6px;padding-top:4px">' + campo('Energia externa (fonte)', '<select data-le="ext">' + opts(fx, ex.liga ? ex.liga.obj + '|' + ex.liga.saida : '') + '</select>') + campo('+ no nó', '<select data-le="extm">' + opts([1, 2, 3, 4, 5, 6].map((n) => [n, n]), ex.mais || 3) + '</select>') + campo('− no nó', '<select data-le="extn">' + opts([1, 2, 3, 4, 5, 6].map((n) => [n, n]), ex.menos || 1) + '</select>') + '</div>';
      h += '<div style="font-size:11.5px;opacity:.8;margin-top:4px">Tensões dos nós (nó 1 = 0 V): ' + [2, 3, 4, 5, 6].map((n) => n + ': ' + fmt(r.v[n] || 0, 'V', 2)).join(' · ') + '</div>';
      return sec('🔌 Placa de circuitos', h + bt('placa-circuitos-357'));
    }
    return '';
  }
  function ligar(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelectorAll('.le357 ' + s);
    const c0 = () => JSON.parse(JSON.stringify(cfgPlaca(obj))), grava = (c, re) => { salvar({ circ357: c }); if (re) reabrir(panel, obj, ctx); };
    q('[data-le]').forEach((el) => {
      const k = el.dataset.le, ev = el.tagName === 'BUTTON' ? 'click' : 'change';
      el.addEventListener(ev, () => {
        if (k === 'pe') { salvar({ pe357: el.value === '1' ? true : undefined }); return; }
        if (k === 'enc') { if (!el.value) { salvar({ enc357: undefined }); reabrir(panel, obj, ctx); return; } const [id, perna] = el.value.split('|'); encaixar(obj, id, perna); reabrir(panel, obj, ctx); return; }
        if (k === 'encB') { if (!el.value) { salvar({ enc357: undefined }); reabrir(panel, obj, ctx); return; } encaixar(obj, el.value); reabrir(panel, obj, ctx); return; }
        if (k === 'liga') { const v = el.value, i = v.indexOf('|'); salvar({ liga1_357: v ? { obj: v.slice(0, i), saida: v.slice(i + 1) } : undefined }); reabrir(panel, obj, ctx); return; }
        const c = c0(); c.slots = c.slots || {}; c.fios = c.fios || [];
        if (k === 'cor') { c.corBloco = el.value; grava(c); }
        else if (k === 'slot') { c.slots[el.dataset.s] = { tipo: el.value }; grava(c, true); }
        else if (k === 'sv') { const s = c.slots[el.dataset.s] = c.slots[el.dataset.s] || {}; const kk = el.dataset.k; s[kk] = kk === 'fechada' ? el.value === '1' : kk === 'cor' ? el.value : num(el.value, 0); grava(c, true); }
        else if (k === 'fa' || k === 'fb') { c.fios[+el.dataset.i][k === 'fa' ? 'a' : 'b'] = +el.value; grava(c, true); }
        else if (k === 'fc') { c.fios[+el.dataset.i].cor = el.value; grava(c); }
        else if (k === 'frm') { c.fios.splice(+el.dataset.i, 1); grava(c, true); }
        else if (k === 'fadd') { c.fios.push({ a: 3, b: 6, cor: '#111111' }); grava(c, true); }
        else if (k === 'ext') { const v = el.value, i = v.indexOf('|'); c.externa = v ? Object.assign({ mais: 3, menos: 1 }, c.externa || {}, { liga: { obj: v.slice(0, i), saida: v.slice(i + 1) } }) : null; grava(c, true); }
        else if (k === 'extm' || k === 'extn') { c.externa = Object.assign({ mais: 3, menos: 1 }, c.externa || {}); c.externa[k === 'extm' ? 'mais' : 'menos'] = +el.value; grava(c, true); }
      });
    });
  }

  /* ═══════════════════════ MODO ESTUDO ═══════════════════════ */
  const ES = window.LabEstudos357 = window.LabEstudos357 || {};
  ES['transformador-357'] = function () {
    const E = window.EstudoLab357, D = E.D;
    E.abrir({ titulo: 'Bobinas, núcleo de ferro e transformador', icone: '🧲', st: { n1: 500, n2: 250, v1: 12, fechado: true, cc: false, lam: true, carga: 0.5, I: 1 },
      abas: [
        { k: 'campo', rot: '🧲 Campo da bobina', ctl: [{ k: 'cc', rot: 'corrente contínua', tipo: 'check' }],
          desenhar(g, W, H, st) { const cx = W / 2, cy = H / 2, L = Math.min(W * 0.5, 320), R = 60, i = st.cc ? 1 : Math.sin(st.t * 2);
            for (let k = 0; k < 14; k++) { const x = cx - L / 2 + k * L / 13; g.strokeStyle = '#c06a2b'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, cy, 9, R, 0, 0, TAU); g.stroke(); const fase = (st.t * 3 * Math.sign(i || 1) + k * 0.3) % 1; D.pontos(g, [[x + 6, cy - R + 2 * R * ((fase + 1) % 1)]], '#fde047', 2.5); }
            const n = 7; for (let k = 0; k < n; k++) { const dy = (k - (n - 1) / 2) * 22; g.strokeStyle = 'rgba(56,189,248,' + (0.25 + 0.6 * Math.abs(i)) + ')'; g.lineWidth = 1.6; g.beginPath(); if (Math.abs(dy) < R - 5) { g.moveTo(cx - L / 2 - 40, cy + dy); g.lineTo(cx + L / 2 + 40, cy + dy); g.stroke(); D.seta(g, cx - 10 * Math.sign(i || 1), cy + dy, cx + 10 * Math.sign(i || 1), cy + dy, '#38bdf8', 1.6); } else { g.ellipse(cx, cy, L / 2 + 60 + Math.abs(dy) * 0.6, Math.abs(dy) + 30, 0, 0, TAU); g.stroke(); } }
            D.texto(g, i >= 0 ? 'N →' : '← N', cx + L / 2 + 70, cy, '#f87171', 16, 'center'); D.texto(g, 'corrente: ' + (st.cc ? 'contínua' : 'alternada (o campo inverte junto)'), cx, H - 20, '#fde047', 13, 'center'); },
          texto: () => '<h4>A corrente cria o campo</h4><p>Cada espira com corrente cria um campo magnético em volta do fio (Ørsted, 1820). Enroladas em bobina, as espiras somam os campos: <b>dentro</b> da bobina o campo é forte e quase uniforme, e por fora ele volta de uma ponta à outra — a bobina vira um <b>ímã</b> com polo norte e sul (regra da mão direita: os dedos na corrente, o polegar aponta o norte).</p><p>O campo cresce com o número de <b>espiras</b> e com a <b>corrente</b> (B = µ·N·I/ℓ). Em corrente <b>alternada</b> o campo também alterna: os polos trocam 120 vezes por segundo na rede de 60 Hz.</p>' },
        { k: 'nucleo', rot: '🧱 Núcleo de ferro', ctl: [{ k: 'fechado', rot: 'barra em cima (núcleo fechado)', tipo: 'check' }, { k: 'lam', rot: 'núcleo laminado', tipo: 'check' }],
          desenhar(g, W, H, st) { const cx = W / 2, cy = H / 2 + 20, a = Math.min(W * 0.32, 200), b = Math.min(H * 0.33, 140), s = 34, i = Math.sin(st.t * 2);
            g.fillStyle = '#4c5b5a'; g.fillRect(cx - a, cy - b, s, 2 * b); g.fillRect(cx + a - s, cy - b, s, 2 * b); g.fillRect(cx - a, cy + b - s, 2 * a, s); if (st.fechado) g.fillRect(cx - a, cy - b, 2 * a, s);
            if (st.lam) { g.strokeStyle = 'rgba(20,30,30,.8)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(cx - a + k * s / 6, cy - b); g.lineTo(cx - a + k * s / 6, cy + b); g.stroke(); } }
            [[cx - a + s / 2, '#c06a2b', 'primária'], [cx + a - s / 2, '#c06a2b', 'secundária']].forEach(([x, cor, r]) => { for (let k = 0; k < 8; k++) { g.strokeStyle = cor; g.lineWidth = 4; g.beginPath(); g.ellipse(x, cy - b * 0.5 + k * b * 0.13, s * 0.9, 6, 0, 0, TAU); g.stroke(); } D.texto(g, r, x, cy - b - 18, '#fde68a', 12, 'center'); });
            const nP = st.fechado ? 10 : 4, per = 2 * (2 * a - s) + 2 * (2 * b - s); for (let k = 0; k < nP; k++) { let u = ((k / nP + st.t * 0.3 * Math.sign(i)) % 1 + 1) % 1, d = u * per, x, y; const w = 2 * a - s, h = 2 * b - s; const x0 = cx - a + s / 2, y0 = cy - b + s / 2;
              if (d < h) { x = x0; y = y0 + d; } else if (d < h + w) { x = x0 + d - h; y = y0 + h; } else if (d < 2 * h + w) { x = x0 + w; y = y0 + h - (d - h - w); } else { x = x0 + w - (d - 2 * h - w); y = y0; }
              if (!st.fechado && y < y0 + 10 && d > 2 * h + w) continue; D.pontos(g, [[x, y]], 'rgba(56,189,248,' + (0.4 + 0.6 * Math.abs(i)) + ')', 4); }
            if (!st.fechado) { g.strokeStyle = 'rgba(56,189,248,.35)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(cx - a + s / 2, cy - b - 10, 30 + k * 15, 25 + k * 12, 0, Math.PI, TAU); g.stroke(); } D.texto(g, 'fluxo escapando pelo ar (dispersão)', cx, cy - b - 60, '#7dd3fc', 12, 'center'); }
            if (!st.lam) { for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(248,113,113,.7)'; g.beginPath(); g.ellipse(cx + a - s / 2, cy + b * 0.2 * k, s * 0.35, 14, 0, 0, TAU); g.stroke(); } D.texto(g, 'correntes parasitas aquecem o ferro', cx + a + 10, cy + 40, '#f87171', 12); } },
          texto: (st) => '<h4>O ferro conduz o campo</h4><p>O ferro é <b>ferromagnético</b>: os seus domínios se alinham com o campo e o reforçam milhares de vezes (µr ≈ 2000 no núcleo didático). Por isso o núcleo "guia" o <b>fluxo magnético</b> (Φ) da primária até a secundária, como um cano guia a água.</p><p>' + (st.fechado ? 'Com a <b>barra em cima</b>, o caminho do fluxo fica todo em ferro: quase todo o fluxo da primária passa pela secundária (acoplamento ~95 %).' : 'Sem a barra, o fluxo precisa atravessar o ar no alto: boa parte se perde (dispersão) e a secundária recebe bem menos (acoplamento ~30 %).') + '</p><p>' + (st.lam ? 'O núcleo é <b>laminado</b>: lâminas finas isoladas umas das outras (na barra de 15 × 4 × 3,8 cm, empilhadas nos 3,8 cm).' : 'Num núcleo <b>maciço</b>, o fluxo que varia induz correntes em círculos dentro do próprio ferro (<b>correntes parasitas</b> de Foucault), que esquentam e desperdiçam energia.') + ' As lâminas cortam esses círculos.</p>' },
        { k: 'inducao', rot: '⚡ Indução (Faraday)', ctl: [{ k: 'cc', rot: 'primária em CC', tipo: 'check' }],
          desenhar(g, W, H, st) { const x = 40, w = W - 70, h = (H - 90) / 3, t = st.t; const f1 = (u) => st.cc ? 0.8 : 0.8 * Math.sin(TAU * (u * 2 - t * 0.3)), fl = (u) => st.cc ? 0.8 : -0.8 * Math.cos(TAU * (u * 2 - t * 0.3)), f2 = (u) => st.cc ? 0 : 0.6 * Math.sin(TAU * (u * 2 - t * 0.3));
            [['V1 (primária)', f1, '#facc15'], ['Φ (fluxo no núcleo)', fl, '#38bdf8'], ['V2 (secundária) = −N2·dΦ/dt', f2, '#4ade80']].forEach(([r, f, c], i) => { const y = 20 + i * (h + 25); D.grade(g, x, y, w, h, 8, 2); D.curva(g, x, y, w, h, f, c, 2.2); D.texto(g, r, x, y - 8, c, 12); }); },
          texto: (st) => '<h4>Só a VARIAÇÃO do fluxo induz tensão</h4><p>Faraday (1831): uma espira atravessada por um fluxo magnético que <b>varia</b> ganha uma tensão induzida: <b>ε = −N·dΦ/dt</b>. A primária, em CA, faz o fluxo no núcleo subir e descer 60 vezes por segundo; a secundária, abraçada pelo mesmo fluxo, recebe uma tensão alternada da mesma frequência. O sinal "−" (Lenz) diz que a tensão induzida se opõe à variação.</p><p>' + (st.cc ? '<b>Em corrente contínua</b>, depois de ligada, o fluxo fica parado: dΦ/dt = 0 → <b>nada</b> na secundária (só um pulso ao ligar e ao desligar). Por isso transformador não funciona em CC.' : 'Repare que V2 acompanha a <b>inclinação</b> de Φ, não o valor dele.') + '</p>' },
        { k: 'relacao', rot: '🔢 Relação de espiras', ctl: [{ k: 'n1', rot: 'N1', tipo: 'select', ops: [[250, '250'], [500, '500'], [1000, '1000'], [10000, '10 000']], texto: true }, { k: 'n2', rot: 'N2', tipo: 'select', ops: [[250, '250'], [500, '500'], [1000, '1000'], [10000, '10 000']], texto: true }, { k: 'v1', rot: 'V1 (V RMS)', tipo: 'range', min: 2, max: 12, step: 1, texto: true }, { k: 'fechado', rot: 'núcleo fechado', tipo: 'check' }],
          desenhar(g, W, H, st) { const k = st.fechado ? 0.95 : 0.3, v2 = st.v1 * st.n2 / st.n1 * k, x = 40, w = W - 80;
            D.caixa(g, x, 40, w * 0.4, 60, 'rgba(250,204,21,.15)', '#facc15', 'primária: ' + st.n1 + ' esp. · ' + st.v1 + ' V', '#fde68a'); D.caixa(g, x + w * 0.6, 40, w * 0.4, 60, 'rgba(74,222,128,.15)', '#4ade80', 'secundária: ' + st.n2 + ' esp. · ' + (Math.round(v2 * 100) / 100).toString().replace('.', ',') + ' V', '#bbf7d0'); D.seta(g, x + w * 0.4, 70, x + w * 0.6, 70, '#38bdf8', 2);
            const y = 150, h = H - 190; D.grade(g, x, y, w, h, 10, 4); D.curva(g, x, y, w, h, (u) => cl(st.v1 * 1.414 / 20 * Math.sin(TAU * (u * 3 - st.t * 0.4)), -1, 1), '#facc15', 2); D.curva(g, x, y, w, h, (u) => cl(v2 * 1.414 / 20 * Math.sin(TAU * (u * 3 - st.t * 0.4)), -1, 1), '#4ade80', 2); D.texto(g, 'escala: 20 V de pico = topo', x + w, y - 8, '#94a3b8', 11, 'right'); },
          texto: (st) => { const k = st.fechado ? 0.95 : 0.3, v2 = st.v1 * st.n2 / st.n1 * k; return '<h4>V2 / V1 = N2 / N1</h4><p>As duas bobinas abraçam (quase) o mesmo fluxo, e cada espira recebe a mesma tensão: a tensão total é proporcional ao número de espiras. <b>N2 > N1</b> = transformador <b>elevador</b>; <b>N2 < N1</b> = <b>abaixador</b>. Agora: ' + st.v1 + ' V × ' + st.n2 + '/' + st.n1 + (st.fechado ? ' × 0,95' : ' × 0,30 (núcleo aberto)') + ' = <b>' + (Math.round(v2 * 100) / 100).toString().replace('.', ',') + ' V</b>.</p><p>A <b>potência</b> (quase) se conserva: V1·I1 ≈ V2·I2. Se a tensão sobe 10 vezes, a corrente que a secundária pode dar cai 10 vezes — por isso a bobina de 10 000 espiras tem fio fino (0,1 A) e a de 250 tem fio grosso (5 A). É assim que a rede elétrica transmite em alta tensão (menos corrente → menos perda nos fios) e abaixa perto das casas.</p><p><b>Atenção</b>: com 10 000 espiras na secundária, poucos volts na primária viram centenas de volts — perigoso.</p>'; } },
      ],
      roteiro: [{ aba: 'campo', txt: 'A corrente na bobina cria um campo magnético; em corrente alternada o campo inverte junto.' }, { aba: 'nucleo', txt: 'O núcleo de ferro guia o fluxo de uma bobina até a outra. Fechado com a barra, quase nada se perde.', st: { fechado: true } }, { aba: 'nucleo', txt: 'Sem a barra, o fluxo escapa pelo ar e a secundária recebe bem menos.', st: { fechado: false } }, { aba: 'inducao', txt: 'Só a variação do fluxo induz tensão: em corrente contínua, a secundária não recebe nada.', st: { cc: false } }, { aba: 'relacao', txt: 'A tensão muda na proporção das espiras: com metade das espiras, metade da tensão.', st: { n1: 500, n2: 250, fechado: true } }] });
  };
  ES['placa-circuitos-357'] = function (obj) {
    const E = window.EstudoLab357, D = E.D, o0 = obj && obj.tipo === 'placa-circuitos-357' ? obj : null;
    E.abrir({ titulo: 'Placa didática de circuitos', icone: '🔌', st: { V: 6, R1: 20, R2: 20, modo: 'serie', lamp: true },
      abas: [
        { k: 'vivo', rot: '🔁 O circuito da placa', desenhar(g, W, H, st) {
            const o = o0 ? (objPorId(o0.id) || o0) : null, r = resolver(o || { circ357: null }), c = cfgPlaca(o || {});
            const pos = { 1: [W * 0.78, H * 0.72], 2: [W * 0.78, H * 0.25], 3: [W * 0.22, H * 0.25], 4: [W * 0.14, H * 0.48], 5: [W * 0.22, H * 0.72], 6: [W * 0.5, H * 0.8] };
            const lig = (a, b, cor, txt, i) => { const [x0, y0] = pos[a], [x1, y1] = pos[b]; g.strokeStyle = cor; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); if (txt) D.texto(g, txt, (x0 + x1) / 2, (y0 + y1) / 2 - 12, cor, 12, 'center'); if (i && Math.abs(i) > 1e-4) { const n = 5; for (let k = 0; k < n; k++) { const u = ((k / n + st.t * 0.4 * Math.sign(i) * Math.min(3, Math.abs(i) * 5)) % 1 + 1) % 1; D.pontos(g, [[x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]], '#fde047', 3); } } };
            ENCAIXES.forEach((en) => { const s = (c.slots || {})[en.id]; if (!s || s.tipo === 'vazio') return; const el = r.el[en.id] || {}; const a = bloco(en.a).no, b = bloco(en.b).no; const nm = (PECAS.find((p) => p[0] === s.tipo) || ['', s.tipo])[1]; lig(a, b, s.tipo === 'lampada' ? '#fbbf24' : s.tipo === 'pilhas' ? '#f87171' : '#94a3b8', nm.replace(/\(.*\)/, '') + (el.i != null ? ' ' + fmt(Math.abs(el.i), 'A') : ''), el.i); });
            (c.fios || []).forEach((f, i) => lig(+f.a, +f.b, f.cor || '#d32f2f', 'fio', (r.el['fio' + i] || {}).i));
            Object.keys(pos).forEach((n) => { D.pontos(g, [pos[n]], '#22c55e', 9); D.texto(g, n, pos[n][0], pos[n][1], '#052e16', 12, 'center'); D.texto(g, fmt(r.v[n] || 0, 'V', 2), pos[n][0], pos[n][1] + 20, '#86efac', 11, 'center'); });
            if (!o0) D.texto(g, '(abra pelo painel de uma placa para ver o circuito dela)', W / 2, 18, '#94a3b8', 12, 'center'); },
          texto: () => '<h4>Como a placa funciona</h4><p>Os <b>blocos</b> em trapézio são conectores: todos os furos de um bloco são o mesmo ponto elétrico, e os blocos com o <b>mesmo número</b> (adesivo) estão ligados pelas <b>trilhas</b> de fio verde — formam um <b>nó</b>. As <b>peças pretas</b> têm 2 pinos banana: encaixadas entre dois blocos vizinhos, ligam o componente entre os dois nós. Os <b>fios avulsos</b> ligam quaisquer nós.</p><p>O app resolve o circuito como um engenheiro: <b>análise nodal</b> (leis de Kirchhoff — em cada nó, a corrente que entra é igual à que sai — e lei de Ohm em cada peça). As bolinhas amarelas mostram o sentido convencional da corrente (do + para o −); a velocidade cresce com a intensidade. Os números verdes são as tensões dos nós em relação ao nó 1.</p>' },
        { k: 'ohm', rot: 'Ω Lei de Ohm', ctl: [{ k: 'V', rot: 'Tensão (V)', tipo: 'range', min: 0, max: 12, step: 0.5, texto: true }, { k: 'R1', rot: 'Resistência (Ω)', tipo: 'range', min: 5, max: 100, step: 1, texto: true }],
          desenhar(g, W, H, st) { const i = st.V / st.R1, x = 60, y = 60, w = W - 140, h = H - 140; g.strokeStyle = '#94a3b8'; g.lineWidth = 3; g.strokeRect(x, y, w, h); D.caixa(g, x - 14, y + h / 2 - 30, 28, 60, '#f87171', null, '+', '#111'); D.caixa(g, x + w / 2 - 40, y - 12, 80, 24, '#d8c49a', null, fmt(st.R1, 'Ω', 0), '#111');
            const n = 10; for (let k = 0; k < n; k++) { const u = ((k / n + st.t * i * 0.8) % 1), d = u * 2 * (w + h); let px, py; if (d < w) { px = x + d; py = y; } else if (d < w + h) { px = x + w; py = y + d - w; } else if (d < 2 * w + h) { px = x + w - (d - w - h); py = y + h; } else { px = x; py = y + h - (d - 2 * w - h); } D.pontos(g, [[px, py]], '#fde047', 4); }
            D.texto(g, 'I = V / R = ' + fmt(i, 'A'), W / 2, H / 2, '#fde047', 20, 'center'); },
          texto: (st) => '<h4>V = R · I</h4><p>A <b>tensão</b> (V, em volts) é o "empurrão" que a fonte dá nas cargas; a <b>resistência</b> (R, em ohms) é a dificuldade que a peça oferece; a <b>corrente</b> (I, em ampères) é quanta carga passa por segundo. Ohm: <b>I = V/R</b>. Agora: ' + st.V + ' V / ' + st.R1 + ' Ω = <b>' + fmt(st.V / st.R1, 'A') + '</b>. Potência dissipada: P = V·I = <b>' + fmt(st.V * st.V / st.R1, 'W') + '</b> (vira calor — e luz, na lâmpada).</p>' },
        { k: 'sp', rot: '⫼ Série e paralelo', ctl: [{ k: 'modo', rot: 'Ligação', tipo: 'select', ops: [['serie', 'Série'], ['paralelo', 'Paralelo']], texto: true }, { k: 'V', rot: 'Tensão (V)', tipo: 'range', min: 0, max: 12, step: 0.5, texto: true }],
          desenhar(g, W, H, st) { const R = 20, Req = st.modo === 'serie' ? 2 * R : R / 2, It = st.V / Req, Il = st.modo === 'serie' ? It : It / 2, P = Il * Il * R, br = cl(P / 1.8, 0, 1.5);
            const lamp = (x, y) => { const gr = g.createRadialGradient(x, y, 2, x, y, 40); gr.addColorStop(0, 'rgba(255,240,180,' + cl(br, 0, 1) + ')'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 40, 0, TAU); g.fill(); g.strokeStyle = '#fbbf24'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.stroke(); };
            const cx = W / 2, cy = H / 2; g.strokeStyle = '#94a3b8'; g.lineWidth = 3; g.strokeRect(cx - 160, cy - 90, 320, 180);
            if (st.modo === 'serie') { lamp(cx - 50, cy - 90); lamp(cx + 50, cy - 90); } else { g.beginPath(); g.moveTo(cx - 80, cy - 90); g.lineTo(cx - 80, cy + 30); g.moveTo(cx + 80, cy - 90); g.lineTo(cx + 80, cy + 30); g.moveTo(cx - 80, cy + 30); g.lineTo(cx + 80, cy + 30); g.stroke(); lamp(cx, cy - 90); lamp(cx, cy + 30); }
            D.caixa(g, cx - 174, cy - 30, 28, 60, '#f87171', null, '+', '#111'); D.texto(g, 'cada lâmpada: ' + fmt(Il, 'A') + ' · ' + fmt(P, 'W') + ' · brilho ' + Math.round(br * 100) + ' %', cx, cy + 130, '#fde68a', 14, 'center'); },
          texto: (st) => '<h4>' + (st.modo === 'serie' ? 'Em série' : 'Em paralelo') + '</h4><p>' + (st.modo === 'serie' ? 'Em <b>série</b> a corrente passa por uma lâmpada e depois pela outra: é a <b>mesma corrente</b> nas duas, e a tensão da fonte se <b>divide</b> entre elas (R total = R1 + R2). Cada lâmpada brilha menos; se uma queima, a outra apaga.' : 'Em <b>paralelo</b> cada lâmpada fica ligada direto na fonte: as duas recebem a <b>tensão inteira</b> e a corrente se divide (1/R = 1/R1 + 1/R2). Cada uma brilha como se estivesse sozinha; se uma queima, a outra continua — é assim nas tomadas e lâmpadas de casa.') + '</p><p>Na placa: lâmpadas em encaixes seguidos do mesmo caminho ficam em série; um fio avulso pulando de um nó a outro pode pôr peças em paralelo.</p>' },
      ],
      roteiro: [{ aba: 'vivo', txt: 'Na placa, os blocos com o mesmo número são o mesmo ponto elétrico; as peças pretas ligam dois blocos vizinhos.' }, { aba: 'ohm', txt: 'A corrente é a tensão dividida pela resistência.' }, { aba: 'sp', txt: 'Em série a corrente é a mesma e a tensão se divide; em paralelo a tensão é a mesma e a corrente se divide.', st: { modo: 'paralelo' } }] });
  };
  ES['bobina-357'] = ES['transformador-357']; ES['nucleo-ferro-357'] = ES['transformador-357'];
  [['bobina-357', '🧲 Transformador (bobinas e núcleo)'], ['nucleo-ferro-357', '🧲 Transformador (bobinas e núcleo)'], ['placa-circuitos-357', '🔌 Placa de circuitos']].forEach(([t, r]) => { const reg = () => { if (window.EstudoLab357) EstudoLab357.registrar(t, r, () => ES[t]()); else setTimeout(reg, 300); }; reg(); });

  /* ═══════════════════════ registro ═══════════════════════ */
  function registrar() {
    const R = CC(); if (!OD() || !OD().REG || !R || !R.reg) return false; if (OD().REG['bobina-357']) return true;
    const base = { painelExtra: painel, wireExtra: ligar, cat: 'fisica' };
    R.reg('bobina-357', Object.assign({ rotulo: 'Bobina de transformador desmontável (250, 500, 1000 ou 10 000 espiras) — encaixa no núcleo', icone: '🧲', mao: true, padrao: 'n1000', modelos: {
      n250: { rotulo: 'Bobina de 250 espiras (5 A, 0,6 Ω) — DIDAKTRON (marca fictícia)', w: 0.088, d: 0.078, h: 0.111, build: bobina },
      n500: { rotulo: 'Bobina de 500 espiras (2,5 A, 2,5 Ω)', w: 0.088, d: 0.078, h: 0.111, build: bobina },
      n1000: { rotulo: 'Bobina de 1000 espiras (1,25 A, ca. 9,5 Ω) — placas de 8,8 × 11,1 cm, 4 mm', w: 0.088, d: 0.078, h: 0.111, build: bobina },
      n10000: { rotulo: 'Bobina de 10 000 espiras (0,1 A, ca. 1350 Ω) — alta tensão', w: 0.088, d: 0.078, h: 0.111, build: bobina } } }, base));
    R.reg('nucleo-ferro-357', Object.assign({ rotulo: 'Núcleo de ferro laminado (barra "I", "U", "U" com barra)', icone: '🧱', mao: true, padrao: 'barra_i', modelos: {
      barra_i: { rotulo: 'Barra "I" (culatra) 15 × 4 × 3,8 cm, lâminas empilhadas, 4 furos', w: 0.15, d: 0.038, h: 0.041, build: nucleo },
      u: { rotulo: 'Núcleo em "U" 15 × 13 cm, seção 4 × 4 cm (pernas para cima)', w: 0.15, d: 0.04, h: 0.13, build: nucleo },
      u_barra: { rotulo: 'Núcleo em "U" fechado com a barra — 15 × 17 cm', w: 0.15, d: 0.04, h: 0.17, build: nucleo } } }, base));
    R.reg('placa-circuitos-357', Object.assign({ rotulo: 'Placa didática de circuitos elétricos (blocos de bornes, trilhas, peças de 2 pinos, fios)', icone: '🔌', modelos: {
      painel: { rotulo: 'Placa de circuitos 40 × 25,8 × 1,8 cm — 9 blocos em trapézio, 5 encaixes, nós 1 a 6', w: 0.4, d: 0.258, h: 0.018, build: placa, depois: depoisPlaca } } }, base));
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 60) setTimeout(() => tentar(n + 1), 500); })(0);
  window.LabEletro357 = { registrar, BOB, encaixar, estadoNucleo, saidasBobina, resolver, cfgPlaca, BLOCOS, ENCAIXES, PLACAS };
})();
