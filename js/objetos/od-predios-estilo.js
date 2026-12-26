/* =====================================================================================================================
 * js/objetos/od-predios-estilo.js — [269ª rodada, 21/10/2026] PRÉDIOS POR PAÍS — França, EUA e Brasil (tipo 'predio-estilo',
 * categoria "🏙️ Objetos da cidade"; window.PrediosEstilo).
 *
 * Pedido: "Quanto aos estilos das cidades da França, EUA e Brasil deve haver diversos modelos de construções."
 *   • FRANÇA: prédio haussmanniano (pedra de cantaria, térreo com lojas e portão de cocheira, varandas corridas de ferro no 2º e no 5º
 *     andar, cornija e telhado de MANSARDA de zinco com lucarnas e chaminés nas empenas), haussmanniano de ESQUINA (pan coupé — a quina
 *     chanfrada — com cúpula), prédio de faubourg (reboco colorido, persianas), pavilhão de subúrbio (pedra moleira, telhado de telha
 *     cerâmica) e torre dos anos 1970 (janelas em fita).
 *   • EUA: brownstone (casa geminada de arenito com "stoop", a escada até o andar nobre), tenement (tijolo vermelho, lojas no térreo,
 *     ESCADA DE INCÊNDIO na fachada e cornija com mísulas), loft de ferro fundido (SoHo), arranha-céu Art Déco com recuos escalonados e
 *     coroa, torre de vidro (pele de vidro com montantes) e casa de subúrbio de madeira com varanda.
 *   • BRASIL: edifício comercial dos anos 50 (marquise sobre a calçada, janelas em fita, pastilhas), torre comercial, residencial com
 *     VARANDAS envidraçadas, pastilhas, pilotis, guarita e grade, lâmina MODERNISTA sobre pilotis com brise-soleil e cobogó, sobrados
 *     geminados coloridos (platibanda, janelas com bandeira), "predinho" de 4 andares sem elevador e casa térrea com muro e portão.
 *   • NA CIDADE: o Mundo procedural ganhou a opção "Arquitetura" (EUA, França, Brasil ou misto); o gerador da cidade metropolitana usa a
 *     do país do estilo do metrô. Quadras francesas viram ÎLOTS (prédios contíguos em todo o perímetro, pátio no miolo); americanas,
 *     fileiras de brownstones/tenements e torres no centro; brasileiras, torres com recuo e grade no centro/residencial e sobrados no bairro.
 * OTIMIZAÇÃO: fachadas são TEXTURAS por módulo (um vão × um andar, repetidas pelas UVs em metros) sobre poucas caixas; os detalhes que
 * dão a silhueta (varandas, cornijas, mansardas, escadas de incêndio, marquises, brises) são peças juntadas por material (ObjDet).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2;

  // ─────────────────────────── fachadas (texturas por módulo) ───────────────────────────
  /** Módulo de fachada: 1 vão × 1 andar (128 × 192 px). o: { parede, pedra (juntas), janela: [x0,y0,x1,y1] em 0..1, vidro, moldura,
   *  persiana, guarda (grade de varanda), frontao, tijolo, fita (janela corrida), pastilha, montantes } */
  function modulo(g, w, h, o) {
    g.fillStyle = o.parede; g.fillRect(0, 0, w, h);
    if (o.tijolo) { g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 8) { g.fillRect(0, y, w, 1); for (let x = (y / 8) % 2 ? 0 : 8; x < w; x += 16) g.fillRect(x, y, 1, 8); } }
    if (o.pastilha) { g.fillStyle = 'rgba(255,255,255,.18)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1, h); }
    if (o.pedra) { g.fillStyle = 'rgba(80,60,40,.18)'; for (let y = 0; y < h; y += 24) g.fillRect(0, y, w, 2); for (let y = 0; y < h; y += 24) for (let x = (y / 24) % 2 ? 0 : 32; x < w; x += 64) g.fillRect(x, y, 2, 24); }
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.06 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    if (o.montantes) { g.fillStyle = o.vidro; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, w * 0.4, h); g.fillStyle = o.moldura; g.fillRect(0, 0, 5, h); g.fillRect(0, h - 10, w, 10); return; }
    const [a, b, c, d] = o.janela || [0.22, 0.2, 0.78, 0.82], x0 = a * w, y0 = b * h, x1 = c * w, y1 = d * h;
    if (o.frontao) { g.fillStyle = o.moldura; g.beginPath(); g.moveTo(x0 - 8, y0 - 4); g.lineTo((x0 + x1) / 2, y0 - 22); g.lineTo(x1 + 8, y0 - 4); g.fill(); }
    g.fillStyle = o.moldura; g.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10);
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, o.vidro); gr.addColorStop(1, '#0b1018'); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = 'rgba(200,220,240,.18)'; g.fillRect(x0 + 3, y0 + 3, (x1 - x0) * 0.3, y1 - y0 - 6);
    g.fillStyle = o.moldura; if (!o.fita) { g.fillRect((x0 + x1) / 2 - 2, y0, 4, y1 - y0); g.fillRect(x0, y0 + (y1 - y0) * (o.sash ? 0.5 : 0.35), x1 - x0, 3); }
    if (o.persiana) { g.fillStyle = o.persiana; g.fillRect(x0 - 26, y0 - 3, 22, y1 - y0 + 6); g.fillRect(x1 + 4, y0 - 3, 22, y1 - y0 + 6); g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = y0; y < y1; y += 6) { g.fillRect(x0 - 26, y, 22, 1); g.fillRect(x1 + 4, y, 22, 1); } }
    if (o.guarda) { g.strokeStyle = o.guarda; g.lineWidth = 2; const yg = y1 - (y1 - y0) * 0.28; g.strokeRect(x0 - 4, yg, x1 - x0 + 8, y1 - yg); for (let x = x0; x < x1; x += 7) { g.beginPath(); g.moveTo(x, yg); g.lineTo(x, y1); g.stroke(); } g.beginPath(); for (let x = x0; x < x1; x += 14) { g.arc(x + 7, yg + (y1 - yg) / 2, 4, 0, TAU); } g.stroke(); }
  }
  /** Material de fachada (em cache por chave). */
  const fach = (K, chave, o) => K.textura('pe_' + chave, (g, w, h) => modulo(g, w, h, o), 128, 192, { roughness: 0.75 });
  /** Caixa com UV em módulos: largura do vão bx e altura do andar fy (as 4 faces laterais), topo/fundo pequenos. */
  function caixaMod(T, w, h, d, bxM, fy) {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w * 0.05, d * 0.05], [w * 0.05, d * 0.05], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) { const ru = f === 2 || f === 3 ? dims[f][0] : Math.max(1, Math.round(dims[f][0] / bxM)), rv = f === 2 || f === 3 ? dims[f][1] : Math.max(1, Math.round(dims[f][1] / fy));   /* número INTEIRO de vãos e andares: nenhuma janela cortada na quina */
      /* [361ª] "confira se as texturas dos tetos estão como deveriam e não tem uma janela gigante [...] em vez do topo do prédio" — o topo e o fundo
         pegavam um pedaço da fachada (com janela) esticado; agora pegam só o canto liso do módulo (a cor da parede, sem janela) */
      if (f === 2 || f === 3) { for (let i = 0; i < 4; i++) uv.setXY(f * 4 + i, 0.01 + (i % 2) * 0.01, 0.01 + (i > 1 ? 0.01 : 0)); continue; }
      for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * ru, uv.getY(k) * rv); } }
    uv.needsUpdate = true; return g;
  }
  const bloco = (P, w, h, d, x, y, z, mat, bxM, fy, opc) => P.add(caixaMod(P.T, w, h, d, bxM || 3, fy || 3), mat, x, y + h / 2, z, opc);
  /** Telhado de mansarda (tronco de pirâmide): base w × d, topo recuado r, altura h, sobre y. */
  function mansarda(P, w, d, h, r, y, mat, ox, oz) {   /* [361ª] ox/oz: centro (o corpo de alguns modelos não fica no centro do lote) */
    const T = P.T, a = w / 2, b = d / 2, a2 = Math.max(0.5, a - r), b2 = Math.max(0.5, b - r), v = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [-a2, h, -b2], [a2, h, -b2], [a2, h, b2], [-a2, h, b2]], f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], pos = [], uv = [];
    f.forEach((q) => { const [p0, p1, p2, p3] = q.map((i) => v[i]); pos.push(...p0, ...p2, ...p1, ...p0, ...p3, ...p2); uv.push(0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); P.add(g, mat, ox || 0, y, oz || 0); P.caixa(w, 0.1, d, ox || 0, y - 0.05, oz || 0, mat, { semArred: true });   /* [378ª] forro do beiral: por baixo o telhado era invisível */
  }
  /** Telhado de duas águas ao longo de x (cumeeira em x), largura d (beiral e), altura h, sobre y. */
  function duasAguas(P, w, d, h, y, mat, e, oz) {   /* [361ª] oz: centro em z (o corpo da casa US fica deslocado para trás) */
    e = e || 0.4; oz = oz || 0; const L = Math.hypot(d / 2 + e, h), ang = Math.atan2(h, d / 2 + e); [-1, 1].forEach((s) => P.caixa(w + 2 * e, 0.12, L, 0, y + h / 2, oz + s * (d / 4 + e / 2), mat, { rx: s * ang }));
    const T = P.T, sh = new T.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, h); sh.lineTo(-d / 2, 0); [-1, 1].forEach((s) => P.extrudar(sh, 0.1, s * (w / 2 - 0.05), y, oz, P._paredeEmpena || mat, { ry: Math.PI / 2 }));
  }

  // ─────────────────────────── FRANÇA ───────────────────────────
  const PEDRA = '#e3d6bd', ZINCO = 0x7a8a96;
  function haussmann(P, c, esquina) {
    const { K, W, D } = c, terreo = 4.2, pe = 3.2, n = 5, hCorpo = terreo + n * pe, bay = esquina ? 2.9 : 3.2;
    const mPedra = fach(K, 'hauss', { parede: PEDRA, pedra: true, janela: [0.24, 0.12, 0.76, 0.86], vidro: '#2a3442', moldura: '#cbbd9f' });
    const mNobre = fach(K, 'haussN', { parede: PEDRA, pedra: true, janela: [0.22, 0.08, 0.78, 0.88], vidro: '#2a3442', moldura: '#c8b896', frontao: true });
    const mLoja = fach(K, 'haussL', { parede: '#d6c7a8', pedra: true, janela: [0.08, 0.12, 0.92, 0.92], vidro: '#1f2a36', moldura: '#2f3b2f' });
    const ferro = K.pintado(0x1f1f1f), cornija = K.pintado(0xd9cbae), zinco = K.metal ? K.metal(ZINCO, 0.5) : K.pintado(ZINCO);
    const cw = esquina ? 3.2 : 0, fw = W - cw, fd = D - cw;
    /* corpo (no esquina: o canto +x/+z é chanfrado) */
    bloco(P, fw, terreo, D, -cw / 2, 0, 0, mLoja, bay * 1.4, terreo); bloco(P, fw, pe, D, -cw / 2, terreo, 0, mNobre, bay, pe); bloco(P, fw, pe * (n - 1), D, -cw / 2, terreo + pe, 0, mPedra, bay, pe);
    if (esquina) { bloco(P, cw, hCorpo, fd, W / 2 - cw / 2, 0, -cw / 2, mPedra, bay, pe); const L = Math.hypot(cw, cw); P.add(caixaMod(P.T, L, hCorpo, 0.3, bay, pe), mPedra, W / 2 - cw / 2, hCorpo / 2, D / 2 - cw / 2, { ry: Math.PI / 4 }); }
    /* varandas corridas de ferro no 2º e no 5º andar (balcão de pedra + guarda) */
    [terreo + pe, terreo + 4 * pe].forEach((y) => { P.caixa(fw + 0.2, 0.18, 0.7, -cw / 2, y + 0.09, D / 2 + 0.35, cornija); P.caixa(fw + 0.2, 0.9, 0.04, -cw / 2, y + 0.63, D / 2 + 0.68, ferro); if (esquina) { P.caixa(0.7, 0.18, fd + 0.2, W / 2 + 0.35, y + 0.09, -cw / 2, cornija); P.caixa(0.04, 0.9, fd + 0.2, W / 2 + 0.68, y + 0.63, -cw / 2, ferro); } });
    /* frisos e cornija */
    P.caixa(W + 0.3, 0.3, D + 0.3, 0, terreo, 0, cornija); P.caixa(W + 0.6, 0.45, D + 0.6, 0, hCorpo + 0.22, 0, cornija);
    /* mansarda de zinco com lucarnas e chaminés nas empenas */
    mansarda(P, W, D, 3.3, 1.6, hCorpo + 0.45, zinco); P.caixa(W - 3.4, 0.3, D - 3.4, 0, hCorpo + 3.9, 0, zinco);
    const nL = Math.max(2, Math.floor(fw / bay)); for (let i = 0; i < nL; i++) { const x = -W / 2 + (i + 0.5) * fw / nL; P.caixa(1.1, 1.6, 0.9, x, hCorpo + 1.6, D / 2 - 0.6, K.pintado(0xe8dfcc)); P.caixa(0.7, 1.0, 0.05, x, hCorpo + 1.6, D / 2 - 0.13, K.pintado(0x26303a)); P.caixa(1.3, 0.12, 1.1, x, hCorpo + 2.45, D / 2 - 0.6, zinco, { rx: 0.25 }); }
    /* [361ª] "estão com as chaminés voando. Ligue-as as estruturas." — saem da água da mansarda (a 40 cm da empena a superfície está a
       3,3 × 0,4 / 1,6 m acima da base) e passam 90 cm do topo */
    { const yb = hCorpo + 0.45 + 3.3 * 0.4 / 1.6 - 0.15, yt = hCorpo + 0.45 + 3.3 + 0.9; [-1, 1].forEach((s) => { for (let k = 0; k < 3; k++) P.caixa(0.5, yt - yb, 0.5, s * (W / 2 - 0.4), (yb + yt) / 2, -D / 2 + 2 + k * (D - 4) / 2, K.pintado(0xc9a98b)); }); }
    if (esquina) { P.esfera(2.2, W / 2 - 1.6, hCorpo + 3.4, D / 2 - 1.6, zinco, { segV: 8, thetaL: Math.PI / 2 }); P.cil(0.08, 0.08, 1.6, W / 2 - 1.6, hCorpo + 6.2, D / 2 - 1.6, ferro, { seg: 6 }); }
    /* portão de cocheira e toldos */
    P.caixa(2.6, 3.6, 0.1, -W / 4, 1.8, D / 2 + 0.03, K.madeira ? K.madeira(0x3b2414) : ferro);
    P.caixa(fw * 0.4, 0.08, 1.4, fw * 0.15 - cw / 2, 3.3, D / 2 + 0.7, K.pintado(0x7f1d1d), { rx: -0.25 });
  }
  function faubourg(P, c) {
    const { K, W, D, obj } = c, cores = ['#e8d3a5', '#e7b8a4', '#d9c7a7', '#c9d1c0', '#e5cfa0'], cor = cores[((obj && obj.id ? obj.id.length : 3) + Math.round(W)) % cores.length];
    const terreo = 3.6, pe = 3.0, n = 3, h = terreo + n * pe;
    bloco(P, W, terreo, D, 0, 0, 0, fach(K, 'faubL' + cor, { parede: cor, janela: [0.1, 0.15, 0.9, 0.95], vidro: '#2a2f36', moldura: '#41463a' }), 4, terreo);
    bloco(P, W, n * pe, D, 0, terreo, 0, fach(K, 'faub' + cor, { parede: cor, janela: [0.3, 0.14, 0.7, 0.84], vidro: '#26303a', moldura: '#f3efe6', persiana: '#5b7a8c', guarda: '#222' }), 2.8, pe);
    P.caixa(W + 0.3, 0.25, D + 0.3, 0, h + 0.12, 0, K.pintado(0xf3efe6)); mansarda(P, W, D, 2.4, 1.3, h + 0.25, K.pintado(0xa2533d));
    { const yb = h + 0.25 + 2.4 * 0.4 / 1.3 - 0.15, yt = h + 0.25 + 2.4 + 0.8; [-1, 1].forEach((s) => P.caixa(0.45, yt - yb, 0.45, s * (W / 2 - 0.4), (yb + yt) / 2, 0, K.pintado(0xb08968))); }   /* [361ª] chaminés presas na mansarda */
  }
  function pavillon(P, c) {
    const { K, W, D } = c, h = 6.0;
    bloco(P, W * 0.8, h, D * 0.7, 0, 0, -D * 0.1, fach(K, 'meul', { parede: '#c9a77a', pedra: true, janela: [0.3, 0.2, 0.7, 0.8], vidro: '#2b3036', moldura: '#f1ede4', persiana: '#3f6b4a' }), 2.6, 3.0);
    mansarda(P, W * 0.8 + 0.6, D * 0.7 + 0.6, 2.4, 2.0, h, K.pintado(0xa0452e), 0, -D * 0.1);   /* [361ª] "com o telhado deslocado para o lado" — o telhado ficava no centro do lote; o corpo está 1 m para trás */ P.caixa(0.6, 1.4, 0.6, W * 0.25, h + 2.2, -D * 0.1, K.pintado(0x8c6e55));
    P.caixa(W, 1.4, 0.25, 0, 0.7, D / 2 - 0.15, K.pintado(0xd8c8a8)); P.caixa(W * 0.2, 1.6, 0.05, 0, 0.8, D / 2 - 0.1, K.pintado(0x1f2937));   /* muro e portão */
    P.caixa(W, 0.05, D * 0.3, 0, 0.02, D * 0.33, K.pintado(0x4d7c3a));
  }
  function torre70(P, c) {
    const { K, W, D, H } = c, mF = fach(K, 'fr70', { parede: '#b9b7b0', janela: [0.0, 0.32, 1.0, 0.86], vidro: '#3a4a5a', moldura: '#8b8a85', fita: true });
    bloco(P, W, 6, D, 0, 0, 0, K.vidro ? K.vidro(0x6b8aa0, 0.6) : K.pintado(0x6b8aa0), 6, 6); bloco(P, W, H - 8, D, 0, 6, 0, mF, 4, 3.2); P.caixa(W * 0.4, 2, D * 0.4, 0, H - 1, 0, K.pintado(0x6b6a66));
    [-1, 1].forEach((s) => P.caixa(0.6, H - 6, 0.6, s * (W / 2 - 0.3), 3 + (H - 6) / 2, D / 2, K.pintado(0x8b8a85)));
  }

  // ─────────────────────────── EUA ───────────────────────────
  function brownstone(P, c) {
    const { K, W, D } = c, pe = 3.2, base = 1.8, h = base + 3 * pe + 0.5;
    const mF = fach(K, 'brown', { parede: '#6e4b37', pedra: true, janela: [0.24, 0.12, 0.76, 0.88], vidro: '#1d2630', moldura: '#e7dccb', sash: true, frontao: true });
    bloco(P, W, base, D, 0, 0, 0, fach(K, 'brownB', { parede: '#5c3d2c', pedra: true, janela: [0.3, 0.3, 0.7, 0.8], vidro: '#1d2630', moldura: '#3a2a20' }), 2.5, base);
    bloco(P, W, 3 * pe, D, 0, base, 0, mF, 2.0, pe); P.caixa(W + 0.1, 0.6, 0.6, 0, h - 0.2, D / 2 + 0.25, K.pintado(0x3b2a20));   /* cornija */
    /* stoop: escada até a porta do andar nobre, com guarda-corpo de ferro */
    const sx = -W / 2 + 1.2, n = 9; for (let i = 0; i < n; i++) P.caixa(1.6, base * (i + 1) / n, 0.32, sx, base * (i + 1) / n / 2, D / 2 + 0.3 * (n - i) + 0.1, K.pintado(0x5c3d2c));
    [-0.85, 0.85].forEach((o) => P.tubo([[sx + o, base + 0.9, D / 2 + 0.1], [sx + o, 0.9, D / 2 + 0.3 * n + 0.2]], 0.03, K.pintado(0x111111)));
    [-0.85, 0.85].forEach((o) => [0, 4, 8].forEach((i) => { const zr = 0.3 * (n - i) + 0.1, yr = base + 0.9 - base * (zr - 0.1) / (0.3 * n + 0.1); P.cil(0.02, 0.02, yr, sx + o, yr / 2, D / 2 + zr, K.pintado(0x111111), { seg: 6 }); }));   /* [378ª] balaústres do corrimão (ele pairava ao lado da escada) */
    P.caixa(1.3, 2.6, 0.06, sx, base + 1.3, D / 2 + 0.03, K.madeira ? K.madeira(0x3f2618) : K.pintado(0x3f2618));
  }
  function tenement(P, c) {
    const { K, W, D } = c, terreo = 3.8, pe = 3.0, n = 5, h = terreo + n * pe;
    bloco(P, W, terreo, D, 0, 0, 0, fach(K, 'tenL', { parede: '#3a3a3a', janela: [0.06, 0.1, 0.94, 0.88], vidro: '#25313d', moldura: '#1f2937' }), 3.8, terreo);
    bloco(P, W, n * pe, D, 0, terreo, 0, fach(K, 'ten', { parede: '#8e3b2a', tijolo: true, janela: [0.26, 0.16, 0.74, 0.84], vidro: '#1f2730', moldura: '#efe7d8', sash: true }), 1.9, pe);
    P.caixa(W + 0.2, 0.9, 0.9, 0, h + 0.2, D / 2 + 0.25, K.pintado(0x4b4b4b)); for (let x = -W / 2 + 0.4; x <= W / 2 - 0.4; x += 1.2) P.caixa(0.15, 0.6, 0.6, x, h - 0.2, D / 2 + 0.3, K.pintado(0x4b4b4b));
    /* escada de incêndio: patamares de grade em cada andar, guarda-corpo e escadas inclinadas alternadas */
    const ferro = K.pintado(0x1c1c1c), wf = W * 0.62, xf = W * 0.12;
    for (let i = 0; i < n; i++) { const y = terreo + i * pe + 0.1; P.caixa(wf, 0.06, 1.1, xf, y, D / 2 + 0.55, ferro); P.caixa(wf, 0.9, 0.03, xf, y + 0.45, D / 2 + 1.1, ferro); [-1, 1].forEach((s) => P.caixa(0.03, 0.9, 1.1, xf + s * wf / 2, y + 0.45, D / 2 + 0.55, ferro));
      if (i < n - 1) { const L = Math.hypot(wf * 0.6, pe), ang = Math.atan2(pe, wf * 0.6) * (i % 2 ? 1 : -1); P.caixa(L, 0.05, 0.6, xf, y + pe / 2, D / 2 + 0.55, ferro, { rz: ang }); } }
  }
  function castIron(P, c) {
    const { K, W, D } = c, pe = 4.0, n = 5, h = n * pe + 0.6;
    bloco(P, W, n * pe, D, 0, 0, 0, fach(K, 'castI', { parede: '#e6dfcf', janela: [0.12, 0.08, 0.88, 0.9], vidro: '#22303c', moldura: '#cfc4ad', sash: true }), 3.0, pe);
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 3.0) P.cil(0.18, 0.2, n * pe, x, n * pe / 2, D / 2 + 0.15, K.pintado(0xded5bf), { seg: 10 });
    for (let i = 1; i <= n; i++) P.caixa(W + 0.3, 0.25, 0.5, 0, i * pe, D / 2 + 0.2, K.pintado(0xcfc4ad));
    P.caixa(W + 0.6, 0.6, 1.0, 0, h - 0.2, D / 2 + 0.2, K.pintado(0xbfb39a));   /* [378ª] cornija apoiada na fachada (pairava 17 cm acima dela) */
  }
  function artDeco(P, c) {
    const { K, W, D, H } = c, mF = fach(K, 'deco', { parede: '#d8cdb6', janela: [0.3, 0.1, 0.7, 0.9], vidro: '#2b3644', moldura: '#9c8e74' }), cobre = K.pintado(0x5f8f7a);
    const est = [[1, 0.42], [0.76, 0.34], [0.52, 0.18]]; let y = 0;
    est.forEach(([f, fh]) => { const w = W * f, d = D * f, h = H * fh; bloco(P, w, h, d, 0, y, 0, mF, 2.2, 3.6); [-1, 1].forEach((s) => { for (let x = -w / 2; x <= w / 2 + 0.01; x += 4.4) P.caixa(0.5, h, 0.4, x, y + h / 2, s * (d / 2 + 0.15), K.pintado(0xe6dcc6)); }); P.caixa(w + 0.6, 0.6, d + 0.6, 0, y + h, 0, K.pintado(0xbfb196)); y += h; });
    P.cil(W * 0.12, W * 0.2, H * 0.04, 0, y + H * 0.02, 0, cobre, { seg: 8 }); P.cil(0.15, 0.6, H * 0.06, 0, y + H * 0.04 + H * 0.03, 0, K.metal ? K.metal(0xb8c0c8, 0.3) : cobre, { seg: 8 });
  }
  function vidroTorre(P, c) {
    const { K, W, D, H } = c, mV = fach(K, 'cw', { parede: '#3d5a73', vidro: '#4f7593', moldura: '#9fb3c4', montantes: true });
    bloco(P, W, 8, D, 0, 0, 0, K.vidro ? K.vidro(0x7aa1bd, 0.45) : mV, 3, 8); bloco(P, W, H - 10, D, 0, 8, 0, mV, 1.5, 4.0);
    P.caixa(W * 0.9, 2, D * 0.9, 0, H - 1, 0, K.pintado(0x6b7280)); P.caixa(W + 0.4, 0.4, D + 0.4, 0, 8, 0, K.pintado(0x9fb3c4));
  }
  function casaUS(P, c) {
    const { K, W, D } = c, h = 5.6, cor = '#e9e4d8';
    P._paredeEmpena = K.pintado(cor);
    bloco(P, W * 0.8, h, D * 0.6, 0, 0, -D * 0.1, fach(K, 'siding', { parede: cor, janela: [0.28, 0.2, 0.72, 0.8], vidro: '#2b3036', moldura: '#ffffff', persiana: '#1f3a5f', sash: true }), 2.4, 2.8);
    duasAguas(P, W * 0.8, D * 0.6, 2.4, h, K.pintado(0x4b4f55), 0.4, -D * 0.1); P._paredeEmpena = null;   /* [361ª] telhado centrado no corpo (estava 1,4 m à frente) */
    P.caixa(W * 0.8, 0.2, 2.2, 0, 0.6, D * 0.2 + 1.1, K.madeira ? K.madeira(0x9b7653) : K.pintado(0x9b7653)); for (let x = -W * 0.38; x <= W * 0.38; x += W * 0.19) P.cil(0.08, 0.08, 2.6, x, 1.9, D * 0.2 + 2.0, K.pintado(0xffffff), { seg: 8 }); P.caixa(W * 0.82, 0.15, 2.4, 0, 3.25, D * 0.2 + 1.1, K.pintado(0x4b4f55));
    P.caixa(W, 0.04, D * 0.25, 0, 0.02, D * 0.38, K.pintado(0x4d7c3a)); P.caixa(1.2, 0.06, D * 0.25, -W * 0.3, 0.05, D * 0.38, K.pintado(0x9ca3af));
  }

  // ─────────────────────────── BRASIL ───────────────────────────
  function comercial50(P, c) {
    const { K, W, D, H } = c, mF = fach(K, 'br50', { parede: '#d7cbb3', pastilha: true, janela: [0.0, 0.3, 1.0, 0.82], vidro: '#2d3b48', moldura: '#6b7280', fita: true });
    bloco(P, W, 4.2, D, 0, 0, 0, fach(K, 'br50L', { parede: '#3f3f46', janela: [0.05, 0.1, 0.95, 0.95], vidro: '#22303c', moldura: '#1f2937' }), 4, 4.2);
    bloco(P, W, H - 5.4, D, 0, 4.2, 0, mF, 4, 3.0); P.caixa(W + 0.4, 0.5, D + 0.4, 0, H - 1.0, 0, K.pintado(0xbcae94));
    /* marquise sobre a calçada (frente e lateral) */
    P.caixa(W + 3, 0.25, 3, 0, 3.9, D / 2 + 1.5, K.pintado(0xe5e1d8)); P.caixa(3, 0.25, D, W / 2 + 1.5, 3.9, 0, K.pintado(0xe5e1d8));
    P.caixa(W * 0.3, 1.2, D * 0.3, -W * 0.2, H - 0.2, -D * 0.2, K.pintado(0x9aa0a6));   /* casa de máquinas / caixa d'água */
  }
  function torreBR(P, c) {
    const { K, W, D, H } = c, mF = fach(K, 'brT', { parede: '#8fa3b5', vidro: '#4b6a82', moldura: '#d1d9e0', montantes: true });
    bloco(P, W, 6, D, 0, 0, 0, K.vidro ? K.vidro(0x8fb2c8, 0.45) : mF, 6, 6); bloco(P, W, H - 8, D, 0, 6, 0, mF, 1.6, 3.6);
    P.caixa(W * 0.7, 0.4, D * 0.7, 0, H - 1.8, 0, K.pintado(0x52525b)); P.cil(W * 0.25, W * 0.25, 0.1, 0, H - 1.55, 0, K.pintado(0x16a34a), { seg: 24 });   /* [378ª] apoiado na cobertura (pairava 20 cm acima dela) */
    P.add(new P.T.PlaneGeometry(W * 0.3, W * 0.3), K.pintado(0xffffff), 0, H - 1.49, 0, { rx: -Math.PI / 2 });   /* heliponto "H" (fundo) */
  }
  function residencialBR(P, c) {
    const { K, W, D, H, obj } = c, cores = ['#c96b4b', '#7a8fa6', '#b6a37a', '#8c6f9a'], cor = cores[((obj && obj.id ? obj.id.length : 1) + Math.round(H)) % cores.length], pe = 2.9, pil = 4.0, n = Math.max(4, Math.round((H - pil - 4) / pe));
    const mF = fach(K, 'brRes' + cor, { parede: '#ece6da', pastilha: true, janela: [0.12, 0.22, 0.88, 0.86], vidro: '#2a3846', moldura: '#9ca3af' });
    /* pilotis com guarita e grade na frente do lote */
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) P.caixa(0.6, pil, 0.6, -W / 2 + 1 + i * (W - 2) / 2, pil / 2, -D / 2 + 1 + j * (D - 2) / 2, K.pintado(0xd6d3d1));
    bloco(P, W * 0.4, pil, D * 0.3, -W * 0.15, 0, -D * 0.1, K.vidro ? K.vidro(0x9ec5d8, 0.5) : mF, 3, pil);
    bloco(P, W, n * pe, D, 0, pil, 0, mF, 3.0, pe);
    for (let i = 0; i < n; i++) { const y = pil + i * pe; P.caixa(W * 0.55, 0.15, 1.6, -W * 0.18, y, D / 2 + 0.8, K.pintado(0xe7e5e4)); P.caixa(W * 0.55, 1.05, 0.03, -W * 0.18, y + 0.6, D / 2 + 1.6, K.vidro ? K.vidro(0xa5c8d8, 0.4) : mF); P.caixa(0.25, pe, 1.6, -W * 0.18 + W * 0.275, y + pe / 2, D / 2 + 0.8, K.pintado(cor)); }
    [-1, 1].forEach((s) => P.caixa(0.4, n * pe, 0.4, s * W / 2, pil + n * pe / 2, D / 2, K.pintado(cor)));
    P.caixa(W * 0.35, 3, D * 0.35, 0, pil + n * pe + 1.5, 0, K.pintado(0xd6d3d1));   /* caixa d'água e casa de máquinas */
    /* grade e guarita */
    P.caixa(W + 4, 2.2, 0.06, 0, 1.1, D / 2 + 3.5, K.pintado(0x1f2937)); for (let x = -W / 2 - 2; x <= W / 2 + 2; x += 0.15) P.caixa(0.02, 2.2, 0.02, x, 1.1, D / 2 + 3.5, K.pintado(0x111827));
    P.caixa(2.4, 2.6, 2.0, W / 2 - 1.2, 1.3, D / 2 + 2.3, K.pintado(0xe5e7eb)); P.caixa(2.2, 1.0, 0.04, W / 2 - 1.2, 1.7, D / 2 + 3.32, K.vidro ? K.vidro(0x5a7a8a, 0.6) : mF);
  }
  function modernista(P, c) {
    const { K, W, D, H } = c, pil = 4.5, pe = 3.0, n = Math.max(3, Math.round((H - pil - 2) / pe)), concreto = K.pintado(0xcfccc4);
    for (let i = 0; i <= 6; i++) [-1, 1].forEach((s) => P.cil(0.35, 0.25, pil, -W / 2 + 1.5 + i * (W - 3) / 6, pil / 2, s * (D / 2 - 2), concreto, { seg: 10 }));   /* pilotis */
    bloco(P, W, n * pe, D, 0, pil, 0, fach(K, 'mod', { parede: '#e7e2d6', janela: [0.0, 0.25, 1.0, 0.9], vidro: '#2a3442', moldura: '#9a948a', fita: true }), 3, pe);
    /* brise-soleil (lâminas verticais) na fachada e cobogó na empena */
    for (let x = -W / 2 + 0.6; x <= W / 2 - 0.6; x += 1.2) P.caixa(0.12, n * pe, 0.8, x, pil + n * pe / 2, D / 2 + 0.45, concreto);
    const cobogo = K.textura('pe_cobogo', (g, w, h) => { g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a5650'; for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.beginPath(); g.arc(x + 16, y + 16, 9, 0, TAU); g.fill(); } }, 128, 128, { roughness: 0.9 });
    [-1, 1].forEach((s) => P.add(caixaMod(P.T, 0.2, n * pe, D, 1, 1), cobogo, s * (W / 2 + 0.1), pil + n * pe / 2, 0));
    P.caixa(W * 0.3, 2.2, D * 0.6, W * 0.25, pil + n * pe + 1.1, 0, concreto);
  }
  function sobradoBR(P, c) {
    const { K, W, D, obj } = c, cores = ['#3b82c4', '#f2c230', '#e98aa6', '#34a36b', '#ef8a3a', '#9b7bd4'], cor = cores[((obj && Math.round(Math.abs(+obj.x || 0) * 7)) || 0) % cores.length], h = 6.4;
    bloco(P, W, h, D, 0, 0, 0, fach(K, 'sob' + cor, { parede: cor, janela: [0.24, 0.12, 0.76, 0.86], vidro: '#2a2f36', moldura: '#ffffff', persiana: '#ffffff' }), 2.0, 3.2);
    P.caixa(W + 0.1, 0.9, 0.25, 0, h + 0.45, D / 2 - 0.1, K.pintado(0xffffff));   /* platibanda */
    mansarda(P, W + 0.2, D + 0.3, 1.4, 1.0, h, K.pintado(0xb45a3c), 0, -0.15);   /* [361ª] "telhado menor e deslocado": cobre o corpo todo (beiral de 10 cm nos lados e 30 cm atrás), atrás da platibanda */ P.caixa(W * 0.35, 2.4, 0.06, -W * 0.25, 1.2, D / 2 + 0.03, K.madeira ? K.madeira(0x5a3a22) : K.pintado(0x5a3a22));
  }
  function predinho(P, c) {
    const { K, W, D } = c, pe = 2.9, n = 4, h = n * pe;
    bloco(P, W, h, D, 0, 0, 0, fach(K, 'pred', { parede: '#e8dcc4', janela: [0.24, 0.2, 0.76, 0.84], vidro: '#2a3846', moldura: '#a8a29e', guarda: '#4b5563' }), 2.8, pe);
    for (let i = 1; i < n; i++) P.caixa(W * 0.3, 0.12, 1.0, W * 0.2, i * pe, D / 2 + 0.5, K.pintado(0xd6d3d1));
    P.caixa(W + 0.3, 0.6, D + 0.3, 0, h + 0.3, 0, K.pintado(0xc8bba3)); P.caixa(2.2, 2.0, 2.2, -W * 0.3, h + 1.6, 0, K.pintado(0x9aa0a6));
    P.caixa(W + 2, 1.8, 0.06, 0, 0.9, D / 2 + 2.5, K.pintado(0x374151)); for (let x = -W / 2 - 1; x <= W / 2 + 1; x += 0.15) P.caixa(0.02, 1.8, 0.02, x, 0.9, D / 2 + 2.5, K.pintado(0x111827));
  }
  function casaBR(P, c) {
    const { K, W, D } = c, cores = ['#f5f0e6', '#f2d16b', '#9fd3c7', '#f4b6a6'], cor = cores[Math.round(Math.abs(W * 13 + D)) % cores.length], h = 3.1;
    bloco(P, W * 0.75, h, D * 0.6, 0, 0, -D * 0.1, fach(K, 'casa' + cor, { parede: cor, janela: [0.2, 0.25, 0.8, 0.75], vidro: '#2a3036', moldura: '#d6d3d1', guarda: '#4b5563' }), 2.4, h);
    P.caixa(W * 0.75 + 0.3, 0.6, D * 0.6 + 0.3, 0, h + 0.3, -D * 0.1, K.pintado(0xe7e5e4)); P.caixa(1.2, 1.2, 1.2, W * 0.2, h + 1.2, -D * 0.2, K.pintado(0x60a5fa));   /* platibanda e caixa d'água */
    P.caixa(W, 2.0, 0.2, 0, 1.0, D / 2 - 0.1, K.pintado(0xd6d3d1)); P.caixa(W * 0.3, 1.9, 0.05, W * 0.25, 1.0, D / 2 + 0.03, K.pintado(0x4b5563));   /* muro e portão */
  }

  // ─────────────────────────── registro ───────────────────────────
  const col = (W, D, H) => [[0, 0, W * 0.96, D * 0.96, H]];
  const MODELOS = {
    fr_haussmann: { pais: 'franca', rotulo: '🇫🇷 Prédio haussmanniano — 6 andares, mansarda de zinco, varandas de ferro (16 × 14 m)', w: 16, d: 14, h: 24.6, build: (P, c) => haussmann(P, c, false) },
    fr_esquina: { pais: 'franca', rotulo: '🇫🇷 Haussmanniano de esquina — pan coupé (quina chanfrada) e cúpula (16 × 16 m)', w: 16, d: 16, h: 27.0, build: (P, c) => haussmann(P, c, true) },
    fr_faubourg: { pais: 'franca', rotulo: '🇫🇷 Prédio de faubourg — reboco colorido e persianas (10 × 12 m)', w: 10, d: 12, h: 15.5, build: faubourg },
    fr_pavillon: { pais: 'franca', rotulo: '🇫🇷 Pavilhão de subúrbio — pedra moleira e telha (10 × 10 m)', w: 10, d: 10, h: 9.0, build: pavillon },
    fr_moderno: { pais: 'franca', rotulo: '🇫🇷 Torre dos anos 1970 — janelas em fita (30 × 22 m)', w: 30, d: 22, h: 66, build: torre70 },
    us_brownstone: { pais: 'eua', rotulo: '🇺🇸 Brownstone — casa geminada de arenito com stoop (6,1 × 15 m)', w: 6.1, d: 15, h: 12.3, build: brownstone },
    us_tenement: { pais: 'eua', rotulo: '🇺🇸 Tenement — tijolo, lojas e escada de incêndio (7,6 × 18 m)', w: 7.6, d: 18, h: 19.6, build: tenement },
    us_castiron: { pais: 'eua', rotulo: '🇺🇸 Loft de ferro fundido (SoHo) — 5 andares (15 × 25 m)', w: 15, d: 25, h: 20.8, build: castIron },
    us_artdeco: { pais: 'eua', rotulo: '🇺🇸 Arranha-céu Art Déco — recuos escalonados e coroa (34 × 34 m)', w: 34, d: 34, h: 120, build: artDeco },
    us_vidro: { pais: 'eua', rotulo: '🇺🇸 Torre de vidro — pele de vidro (30 × 30 m)', w: 30, d: 30, h: 150, build: vidroTorre },
    us_casa: { pais: 'eua', rotulo: '🇺🇸 Casa de subúrbio de madeira com varanda (12 × 14 m)', w: 12, d: 14, h: 8.0, build: casaUS },
    br_comercial50: { pais: 'brasil', rotulo: '🇧🇷 Edifício comercial dos anos 50 — marquise e pastilhas (22 × 22 m)', w: 22, d: 22, h: 36, build: comercial50 },
    br_torre: { pais: 'brasil', rotulo: '🇧🇷 Torre comercial com heliponto (24 × 24 m)', w: 24, d: 24, h: 80, build: torreBR },
    br_residencial: { pais: 'brasil', rotulo: '🇧🇷 Residencial com varandas, pilotis, guarita e grade (20 × 18 m)', w: 20, d: 18, h: 54, build: residencialBR },
    br_modernista: { pais: 'brasil', rotulo: '🇧🇷 Lâmina modernista sobre pilotis — brise-soleil e cobogó (36 × 12 m)', w: 36, d: 12, h: 28, build: modernista },
    br_sobrado: { pais: 'brasil', rotulo: '🇧🇷 Sobrado geminado colorido — platibanda (6 × 12 m)', w: 6, d: 12, h: 8.2, build: sobradoBR },
    br_predinho: { pais: 'brasil', rotulo: '🇧🇷 "Predinho" de 4 andares sem elevador, com grade (14 × 18 m)', w: 14, d: 18, h: 14, build: predinho },
    br_casa: { pais: 'brasil', rotulo: '🇧🇷 Casa térrea com laje, muro e portão (10 × 12 m)', w: 10, d: 12, h: 4.6, build: casaBR },
  };
  Object.keys(MODELOS).forEach((k) => { MODELOS[k].colisores = col; });
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  garantirCategoria();
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('predio-estilo', { rotulo: 'Prédio por país (França, EUA, Brasil)', categoria: 'cidade', especial: true, perfil: { w: 16, d: 14, h: 24.6, y0: 0, color: 0xc2a878 }, icone: '<rect x="4" y="6" width="16" height="15"/><path d="M4 6l2-3h12l2 3M7 10h2M11 10h2M15 10h2M7 14h2M11 14h2M15 14h2"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('predio-estilo', 'cidade');
  OD.registrar('predio-estilo', { rotulo: 'Prédio por país', padrao: 'fr_haussmann', naoApoio: true, semEmpilhar: true, modelos: MODELOS });

  // ─────────────────────────── quadras por país (Mundo procedural) ───────────────────────────
  const PAIS = ['eua', 'franca', 'brasil'];
  /** Distribui prédios ao longo dos 4 lados da quadra (frente para a rua): larguras sorteadas da lista de modelos; cantos com 'esquina'. */
  function perimetro(add, R, x0, x1, y0, y1, lista, esquina, recuo, buraco) {
    recuo = recuo || 0; const md = (k) => MODELOS[k];
    const lados = [{ ang: Math.PI, fixo: y0 + recuo, eixo: 'x', a: x0, b: x1, sinal: 1 }, { ang: 0, fixo: y1 - recuo, eixo: 'x', a: x0, b: x1, sinal: -1 }, { ang: Math.PI / 2, fixo: x0 + recuo, eixo: 'y', a: y0, b: y1, sinal: 1 }, { ang: -Math.PI / 2, fixo: x1 - recuo, eixo: 'y', a: y0, b: y1, sinal: -1 }];
    const cant = esquina ? md(esquina).w : 0;
    if (esquina) [[x0, y0, Math.PI], [x1, y0, -Math.PI / 2], [x1, y1, 0], [x0, y1, Math.PI / 2]].forEach(([x, y, ang]) => { const m = md(esquina), sx = x === x0 ? 1 : -1, sy = y === y0 ? 1 : -1; add('predio-estilo', x + sx * (m.w / 2 + recuo), y + sy * (m.d / 2 + recuo), { modelo: esquina, angulo: ang });   /* frente e lado direito (onde fica o pan coupé) para as duas ruas */ });
    lados.forEach((L, li) => {
      const prof = Math.max(...lista.map((k) => md(k).d)) + recuo + 0.5, ini = L.a + (esquina ? cant + recuo : (li >= 2 ? prof : 0)), fim = L.b - (esquina ? cant + recuo : (li >= 2 ? prof : 0)); let p = ini;
      while (p < fim - 4) { const k = lista[Math.floor(R() * lista.length)], m = md(k); if (p + m.w > fim) break; if (buraco && R() < buraco) { p += m.w; continue; } const c = p + m.w / 2, o = L.fixo + L.sinal * m.d / 2;
        if (L.eixo === 'x') add('predio-estilo', c, o, { modelo: k, angulo: L.ang }); else add('predio-estilo', o, c, { modelo: k, angulo: L.ang }); p += m.w + 0.02; }
    });
  }
  /** Conteúdo da quadra no estilo do país (devolve true se tratou). */
  function quadra(c, add, R, zk, x0, x1, y0, y1, k, l, aux) {
    let pais = c.arquitetura; if (!pais) return false;
    if (pais === 'misto') pais = PAIS[Math.floor(((Math.sin(k * 12.9898 + l * 78.233) * 43758.5453) % 1 + 1) % 1 * 3)];
    const W = x1 - x0, D = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, urb = /centro|residencial|bairro|periferia/.test(zk); if (!urb) return false;
    if (pais === 'franca') {
      if (zk === 'centro' && R() < 0.12) { add('predio-estilo', cx, cy, { modelo: 'fr_moderno', angulo: 0 }); return true; }
      if (zk === 'centro' || zk === 'residencial') { perimetro(add, R, x0, x1, y0, y1, ['fr_haussmann', 'fr_haussmann', 'fr_faubourg'], 'fr_esquina', 0); if (c.arvores !== false) add('arvore-urbana', cx, cy, { modelo: 'sibipiruna' });   /* árvore no pátio do îlot */ return true; }
      if (zk === 'bairro') { perimetro(add, R, x0, x1, y0, y1, ['fr_faubourg', 'fr_faubourg', 'fr_pavillon'], null, 2, 0.15); return true; }
      perimetro(add, R, x0, x1, y0, y1, ['fr_pavillon'], null, 4, 0.4); return true;
    }
    if (pais === 'eua') {
      if (zk === 'centro') { if (R() < 0.45) { add('predio-estilo', cx, cy, { modelo: R() < 0.5 ? 'us_artdeco' : 'us_vidro', angulo: 0 }); return true; } perimetro(add, R, x0, x1, y0, y1, ['us_castiron', 'us_tenement'], null, 0); return true; }
      if (zk === 'residencial') { perimetro(add, R, x0, x1, y0, y1, ['us_tenement', 'us_tenement', 'us_brownstone'], null, 0); return true; }
      if (zk === 'bairro') { perimetro(add, R, x0, x1, y0, y1, ['us_brownstone'], null, 2.5); return true; }
      perimetro(add, R, x0, x1, y0, y1, ['us_casa'], null, 6, 0.3); return true;
    }
    if (pais === 'brasil') {
      if (zk === 'centro') { const lot = aux && aux.lotes; if (lot) lot.forEach((L) => { const op = R(); if (op < 0.35) aux.noLote(L, 'predio-estilo', 'br_comercial50', 1); else if (op < 0.65) aux.noLote(L, 'predio-estilo', 'br_torre', 4); else aux.noLote(L, 'predio-estilo', 'br_residencial', 5); }); return true; }
      if (zk === 'residencial') { if (R() < 0.2) { add('predio-estilo', cx, cy, { modelo: 'br_modernista', angulo: R() < 0.5 ? 0 : Math.PI }); return true; } const lot = aux && aux.lotes; if (lot) lot.forEach((L) => aux.noLote(L, 'predio-estilo', R() < 0.6 ? 'br_residencial' : 'br_predinho', 5)); return true; }
      if (zk === 'bairro') { perimetro(add, R, x0, x1, y0, y1, ['br_sobrado', 'br_sobrado', 'br_predinho'], null, 1, 0.1); return true; }
      perimetro(add, R, x0, x1, y0, y1, ['br_casa'], null, 3, 0.25); return true;
    }
    return false;
  }
  window.PrediosEstilo = { MODELOS, quadra, perimetro, PAIS, modulo };   /* [362ª] modulo: as fachadas também na Biblioteca de materiais (js/predios-362.js) */
})();
