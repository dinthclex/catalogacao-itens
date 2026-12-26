/* =====================================================================================================================
 * js/objetos/od-museu.js — [234ª rodada, 12/10/2026] MUSEU DA TECNOLOGIA (tipo 'museu-tecnologia', window.ODMuseu).
 *
 * Pedido: "O prédio do Museu deve possuir uma arquitetura predial única e paramétrica de formas orgânicas gerada por curvas bezier complexas.
 * Seu interior abriga exposições de hardware antigo (incluindo o Computador a Relé). ROBÔ GUIA DO MUSEU [...] caminha de forma suave pelas
 * calçadas e corredores do museu (usando o grafo viário interno). Ele para em frente a cada peça exposta e exibe balões de fala [...]
 * Aplique regras rígidas de oclusão por caixas volumétricas: o emulador de relés [...] e as IAs dos robôs guias [...] entram em hibernação
 * profunda e são descarregados da memória da GPU se a câmera do usuário estiver fora dos limites físicos daquelas edificações." Pesquisa: §47.
 *
 * MODELOS
 *   organico       planta definida por 4 curvas de Bézier cúbicas fechadas; paredes em fita com altura paramétrica H(x, z) (ondas), cobertura
 *                  em malha ondulada recortada pela planta, painéis metálicos (tipo titânio), fachada de vidro curva na entrada.
 *   classico       neoclássico: escadaria, pórtico de 8 colunas com frontão, rotunda central com cúpula e duas galerias em enfilada.
 *   contemporaneo  caixa branca com átrio envidraçado em balanço e grelha de lanternins.
 * INTERIOR (só com a câmera dentro; descartado 1 s depois de sair): 10 exposições em percurso circular com pedestais, placas e textos —
 *   Pascalina (1642), Máquina Diferencial (projeto 1822), Tabuladora Hollerith (1890), Telégrafo e telefone (1844/1876), Rádio a válvula
 *   (anos 1920), Computador a relé Z3 (1941, FUNCIONAL — o mesmo emulador e painel do objeto computador-rele), ENIAC (1946, painéis com
 *   válvulas acesas), UNIVAC/fita magnética (1951, carretéis girando), Transistor e circuito integrado (1947/1958) e Microcomputador (1977–81);
 *   ROBÔ GUIA (MuseumGuideAI): E no robô (ou botão do painel) pede o tour — ele anda pelo grafo interno, para diante de cada peça, aponta e
 *   explica com balão e voz; "Ir até…" leva a uma peça só. Cada exposição é uma zona do InteriorCulling (distância de renderização).
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ═════════════════════════════ geometria paramétrica (orgânico) ═════════════════════════════ */
  const BEZ = [[[0, 25], [18, 27], [34, 18], [34, 4]], [[34, 4], [36, -12], [22, -26], [6, -24]], [[6, -24], [-12, -22], [-30, -24], [-33, -8]], [[-33, -8], [-36, 8], [-18, 23], [0, 25]]];
  const bez = (s, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1]]; };
  const _contorno = (() => { const o = []; BEZ.forEach((s) => { for (let i = 0; i < 32; i++) o.push(bez(s, i / 32)); }); return o; })();
  const Hparam = (x, z) => Math.max(9, 13 + 3.5 * Math.sin(0.11 * x + 0.5) + 2.5 * Math.cos(0.16 * z) + 2 * Math.sin(0.07 * (x - z)));
  function dentroPol(pts, x, z) { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  function texTitanio(K) { return K.textura('museuPlaca:titanio', (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#c9ccd1'); gr.addColorStop(0.5, '#e6e8eb'); gr.addColorStop(1, '#b8bcc3'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,75,85,.55)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } for (let r = 0; r < 4; r++) for (let i = 0; i <= 3; i++) { const x = (i + (r % 2) * 0.5) * w / 3; g.beginPath(); g.moveTo(x, r * h / 4); g.lineTo(x, (r + 1) * h / 4); g.stroke(); } }, 256, 256, { metalness: 0.75, roughness: 0.32 }); }
  /** fita de parede ao longo de pts (ou trecho [i0, i1)) com altura topo(x, z); devolve BufferGeometry */
  function fita(T, pts, base, topo, fechar) {
    const pos = [], uv = [], idx = []; let L = 0; const n = pts.length + (fechar ? 1 : 0);
    for (let i = 0; i < n; i++) { const p = pts[i % pts.length]; if (i) L += Math.hypot(p[0] - pts[(i - 1) % pts.length][0], p[1] - pts[(i - 1) % pts.length][1]); const h = topo(p[0], p[1]); pos.push(p[0], base, p[1], p[0], h, p[1]); uv.push(L / 3, base / 3, L / 3, h / 3); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /** malha (grade) recortada pela planta, com altura y(x, z) */
  function malhaRecortada(T, pts, W, D, nx, nz, yf) {
    const pos = [], uv = [], idx = [], id = (i, j) => i * (nz + 1) + j;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = -W / 2 + W * i / nx, z = -D / 2 + D * j / nz; pos.push(x, yf(x, z), z); uv.push(x / 4, z / 4); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const cx = -W / 2 + W * (i + 0.5) / nx, cz = -D / 2 + D * (j + 0.5) / nz; if (!dentroPol(pts, cx, cz)) continue; idx.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  /* ═════════════════════════════ modelos (exterior) ═════════════════════════════ */
  function colunaD(P, x, y, z, h, r, mat) { P.cil(r * 1.3, r * 1.35, r * 0.5, x, y + r * 0.25, z, mat, { seg: 14 }); P.cil(r * 0.86, r, h - r, x, y + r * 0.5 + (h - r) / 2, z, mat, { seg: 16 });   /* [378ª] o fuste chega ao capitel (faltavam 10 cm) */ P.caixa(r * 2.6, r * 0.5, r * 2.6, x, y + h - r * 0.25, z, mat); }
  const DEF = {
    organico: { rot: 'Museu da Tecnologia — orgânico paramétrico (curvas de Bézier)', W: 72, D: 54, H: 22, porta: [0, 25],
      build(P, c) {
        const K = c.K, T = P.T, ti = texTitanio(K), pts = _contorno, vid = K.vidro(0x9ecbe0, 0.35), tiD = ti.clone(); tiD.side = T.DoubleSide;   /* [234ª] cobertura e paredes visíveis também por dentro */
        const parede = [], vidro = []; pts.forEach((p, i) => { const fr = p[1] > 17 && Math.abs(p[0]) < 15; (fr ? vidro : parede).push(i); });
        /* paredes metálicas (fita com altura paramétrica), fachada de vidro curva com vão de entrada */
        const trechos = (lista) => { const out = []; let cur = []; lista.forEach((i, k) => { if (k && i !== lista[k - 1] + 1) { out.push(cur); cur = []; } cur.push(i); }); if (cur.length) out.push(cur); if (out.length > 1 && out[0][0] === 0 && out[out.length - 1][out[out.length - 1].length - 1] === pts.length - 1) { out[0] = out.pop().concat(out[0]); } return out; };
        trechos(parede).forEach((tr) => { const pp = tr.map((i) => pts[i]); const pr = pts[(tr[tr.length - 1] + 1) % pts.length]; pp.push(pr); const g = fita(T, pp, 0.2, Hparam, false); P.add(g, tiD, 0, 0, 0); });
        trechos(vidro).forEach((tr) => { const pp = tr.map((i) => pts[i]).filter((p) => Math.abs(p[0]) > 2.6); const esq = pp.filter((p) => p[0] < 0), dir = pp.filter((p) => p[0] > 0); [esq, dir].forEach((q) => { if (q.length > 1) P.add(fita(T, q, 0.2, Hparam, false), vid, 0, 0, 0); }); const top = tr.map((i) => pts[i]); P.add(fita(T, top, 4.2, Hparam, false), vid, 0, 0, 0); });
        for (let i = 0; i < pts.length; i += 2) { const p = pts[i]; if (p[1] > 17 && Math.abs(p[0]) < 15) P.cil(0.08, 0.08, Hparam(p[0], p[1]) - 0.2, p[0], 0.2 + (Hparam(p[0], p[1]) - 0.2) / 2, p[1], K.metal(0x52525b), { seg: 6 }); }
        /* [367ª] "Certifique-se de que o telhado cobre até para além das paredes." — a cobertura era recortada pelo próprio contorno das paredes
           em células de 1,5 m: na borda ficavam frestas em dente de serra entre o telhado e o topo das fitas. Agora o recorte usa o contorno
           afastado 1,4 m para fora (beiral) numa grade mais fina (0,8 m): o telhado passa das paredes em toda a volta. */
        const ptsBeiral = pts.map(([x, z]) => { const r = Math.hypot(x, z) || 1, k = (r + 1.4) / r; return [x * k, z * k]; });
        P.add(malhaRecortada(T, ptsBeiral, 80, 62, 100, 78, (x, z) => Hparam(x, z)), tiD, 0, 0, 0);                                   /* cobertura ondulada com beiral */
        P.add(malhaRecortada(T, pts, 74, 56, 24, 18, () => 0.2), K.pintado(0xd6d3d1), 0, 0, 0);                               /* piso */
        P.caixa(8, 0.25, 4, 0, 4.4, 26.2, ti); [-3.6, 3.6].forEach((x) => P.cil(0.12, 0.12, 4.2, x, 2.2, 27.8, K.metal(0x52525b), { seg: 8 }));   /* marquise */
        P.caixa(6.5, 0.2, 3, 0, 0.1, 26.6, K.pintado(0x9ca3af)); P.caixa(7.1, 1.0, 0.1, 0, 5.0, 28.13, K.pintado(0x111827), { semArred: true }); P.add(new T.PlaneGeometry(7, 0.9), placa(K, 'MUSEU DA TECNOLOGIA', '#111827'), 0, 5.0, 28.19);   /* [378ª] letreiro apoiado na marquise (pairava 22 cm acima dela e sumia por trás) */
      } },
    classico: { rot: 'Museu da Tecnologia — neoclássico (pórtico, rotunda e galerias)', W: 60, D: 44, H: 22, porta: [0, 20],
      build(P, c) {
        const K = c.K, T = P.T, ped = K.pintado(0xe7dcc4), ped2 = K.pintado(0xd6c7a6), W = 56, D = 38, H = 12;
        P.caixa(W + 2, 0.8, D + 2, 0, 0.4, -2, ped2); for (let k = 0; k < 5; k++) P.caixa(26 - k * 0.6, 0.16, 0.4, 0, 0.08 + k * 0.16, 19.4 - k * 0.4, ped2);
        [-1, 1].forEach((s) => P.caixa(0.6, H, D, s * (W / 2 - 0.3), 0.8 + H / 2, -2, ped)); P.caixa(W, H, 0.6, 0, 0.8 + H / 2, -2 - D / 2 + 0.3, ped);
        const fr = new T.Shape(); fr.moveTo(-W / 2, 0); fr.lineTo(W / 2, 0); fr.lineTo(W / 2, H); fr.lineTo(-W / 2, H); fr.closePath(); const h = new T.Path(); h.moveTo(-2.2, 0); h.lineTo(-2.2, 4.4); h.absarc(0, 4.4, 2.2, Math.PI, 0, true); h.lineTo(2.2, 0); h.closePath(); fr.holes.push(h);
        for (let i = 0; i < 6; i++) { const x = -22 + i * 8.8; if (Math.abs(x) < 4) continue; const w = new T.Path(); w.moveTo(x - 1.2, 3); w.lineTo(x - 1.2, 7.5); w.absarc(x, 7.5, 1.2, Math.PI, 0, true); w.lineTo(x + 1.2, 3); w.closePath(); fr.holes.push(w); }
        P.extrudar(fr, 0.6, 0, 0.8, -2 + D / 2 - 0.3, ped);
        for (let i = 0; i < 8; i++) colunaD(P, -10.5 + i * 3, 0.8, 21.5, 9, 0.5, ped); P.caixa(24, 1.2, 5.5, 0, 10.4, 19.65, ped2); const tri = new T.Shape(); tri.moveTo(-12.4, 0); tri.lineTo(12.4, 0); tri.lineTo(0, 3.4); tri.closePath(); P.extrudar(tri, 5.3, 0, 11, 19.55, ped2);   /* [378ª] o pórtico inteiro chega à fachada (havia 1,4 m de vão atrás dele) */
        P.caixa(W + 0.6, 0.8, D + 0.6, 0, 0.8 + H + 0.4, -2, ped2); P.cil(9.5, 9.5, 3, 0, 0.8 + H + 1.5 + 0.4, -4, ped, { seg: 40 }); P.esfera(9.5, 0, 0.8 + H + 3.4, -4, K.pintado(0x5f9e8f), { seg: 40, segV: 14, thetaL: Math.PI / 2, sy: 0.55 });
        P.add(new T.PlaneGeometry(9, 0.8), placa(K, 'MUSEU DA TECNOLOGIA', '#3f3a33'), 0, 10.4, 22.45);
      } },
    contemporaneo: { rot: 'Museu da Tecnologia — contemporâneo (caixa branca e átrio de vidro)', W: 58, D: 42, H: 16, porta: [0, 20],
      build(P, c) {
        const K = c.K, br = K.pintado(0xf5f5f4), vid = K.vidro(0xa5d8ef, 0.3), W = 56, D = 40, H = 12;
        [-1, 1].forEach((s) => P.caixa(0.5, H, D, s * (W / 2 - 0.25), H / 2, 0, br)); P.caixa(W, H, 0.5, 0, H / 2, -D / 2 + 0.25, br); P.caixa(W, 0.6, D, 0, H, 0, br);
        P.caixa(W - 20, H - 5, 0.5, 10, 5 + (H - 5) / 2, D / 2 - 0.25, br); P.caixa(20, H - 5, 0.12, -18, 5 + (H - 5) / 2, D / 2 - 0.1, vid); P.caixa(W, 5, 0.12, 0, 2.5, D / 2 - 0.1, vid);
        for (let k = 0; k <= 14; k++) P.caixa(0.1, 5, 0.25, -W / 2 + k * 4, 2.5, D / 2 - 0.05, K.metal(0x52525b));
        P.caixa(24, 0.4, 8, -16, H - 1, D / 2 + 3.6, br); P.caixa(24, 7.12, 0.12, -16, H - 4.76, D / 2 + 7.5, vid);
        for (let i = 0; i < 6; i++) P.caixa(1.2, 1.4, 30, -20 + i * 8, H + 0.9, -2, vid);   /* lanternins */
        P.add(new P.T.PlaneGeometry(10, 1), placa(K, 'MUSEU DA TECNOLOGIA', '#0f172a'), 10, 9.5, D / 2 + 0.01);
      } },
  };
  function placa(K, txt, cor) { return K.textura('museuPlaca:' + txt + cor, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.fillStyle = '#f8fafc'; g.font = 'bold ' + (h * 0.5) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2); }, 1024, 128); }

  /* ═════════════════════════════ exposições ═════════════════════════════ */
  const EXPOS = [
    { id: 'pascalina', titulo: 'Pascalina', ano: '1642', texto: 'Esta é uma réplica da Pascalina, a calculadora mecânica que Blaise Pascal construiu aos dezenove anos para ajudar o pai, cobrador de impostos. Rodas dentadas somavam números e o vai-um passava de uma roda para a seguinte.' },
    { id: 'diferencial', titulo: 'Máquina Diferencial', ano: 'projeto de 1822', texto: 'A Máquina Diferencial de Charles Babbage calculava tabelas de polinômios pelo método das diferenças, só com somas, em colunas de engrenagens. Babbage depois imaginou a Máquina Analítica, programável por cartões, e Ada Lovelace escreveu para ela o que se considera o primeiro algoritmo.' },
    { id: 'hollerith', titulo: 'Tabuladora Hollerith', ano: '1890', texto: 'Herman Hollerith usou cartões perfurados e contadores elétricos para apurar o censo americano de 1890 em meses em vez de anos. A agulha que passava pelo furo fechava um circuito e avançava o mostrador. A empresa dele daria origem à IBM.' },
    { id: 'telegrafo', titulo: 'Telégrafo e telefone', ano: '1844 / 1876', texto: 'O telégrafo elétrico de Samuel Morse transmitia pontos e traços por fio; o relé foi inventado justamente para repetir o sinal em linhas longas. Em 1876 veio o telefone de Graham Bell, que transmitia a própria voz.' },
    { id: 'radio', titulo: 'Rádio a válvula', ano: 'anos 1920', texto: 'As válvulas termiônicas amplificam sinais controlando um feixe de elétrons no vácuo. Elas tornaram possível o rádio e, depois, os primeiros computadores eletrônicos, mil vezes mais rápidos que os de relés.' },
    { id: 'z3', titulo: 'Computador a relé Z3 (réplica funcional)', ano: '1941', texto: 'Aqui está uma réplica funcional do Z3 de Konrad Zuse, o primeiro computador programável automático em funcionamento. Tinha cerca de dois mil e seiscentos relés, palavras de vinte e dois bits e lia o programa de um filme perfurado. Use o painel do operador para perfurar uma fita e ouvir os relés trabalhando.', rele: true },
    { id: 'eniac', titulo: 'ENIAC', ano: '1946', texto: 'O ENIAC tinha cerca de dezoito mil válvulas, ocupava uma sala inteira e era programado religando cabos e chaves. Fazia cinco mil somas por segundo. As válvulas acesas que você vê esquentavam tanto que a sala precisava de ventilação forte.' },
    { id: 'univac', titulo: 'UNIVAC e a fita magnética', ano: '1951', texto: 'O UNIVAC I foi o primeiro computador comercial dos Estados Unidos e usava fitas magnéticas, muito mais rápidas que os cartões, para guardar dados. Os carretéis giravam para frente e para trás enquanto o programa lia e gravava registros.' },
    { id: 'transistor', titulo: 'Transistor e circuito integrado', ano: '1947 / 1958', texto: 'O transistor, inventado nos Laboratórios Bell em 1947, substituiu a válvula com muito menos consumo. Em 1958 surgiu o circuito integrado, vários transistores num só pedaço de silício, o caminho para os microprocessadores.' },
    { id: 'micro', titulo: 'Microcomputador pessoal', ano: '1977–1981', texto: 'Com o microprocessador, o computador coube numa mesa: teclado, monitor de tubo e disquetes. Programas de planilha e de texto levaram a computação para escritórios e casas.' },
  ];
  function expoGeo(P, K, id) {
    const mad = K.madeira(0x7c4a24), met = K.metal(0x9ca3af), lat = K.metal(0xb8860b, 0.35), preto = K.pintado(0x111827);
    if (id === 'pascalina') { P.caixa(0.5, 0.12, 0.2, 0, 1.0, 0, lat); for (let i = 0; i < 6; i++) { P.cil(0.03, 0.03, 0.01, -0.2 + i * 0.08, 1.065, 0.03, K.pintado(0x1f2937), { seg: 14 }); P.cil(0.012, 0.012, 0.02, -0.2 + i * 0.08, 1.07, -0.06, K.pintado(0xf5f5f4), { seg: 8 }); } }
    else if (id === 'diferencial') { P.caixa(1.0, 0.06, 0.7, 0, 0.96, 0, met); P.caixa(1.0, 0.06, 0.7, 0, 2.2, 0, met); [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.3], [0.45, 0.3]].forEach(([x, z]) => P.cil(0.025, 0.025, 1.24, x, 1.58, z, met, { seg: 8 })); for (let c2 = 0; c2 < 7; c2++) P.cil(0.014, 0.014, 1.22, -0.36 + c2 * 0.12, 1.58, 0, met, { seg: 8 });   /* [378ª] eixo de cada coluna de rodas */
      for (let c2 = 0; c2 < 7; c2++) for (let k = 0; k < 14; k++) P.cil(0.06, 0.06, 0.03, -0.36 + c2 * 0.12, 1.02 + k * 0.085, 0, lat, { seg: 14 }); }
    else if (id === 'hollerith') { P.caixa(1.2, 0.8, 0.6, 0, 0.4 + 0.6, 0, mad); P.caixa(1.3, 0.9, 0.12, 0, 1.9, -0.25, mad); for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) { P.cil(0.04, 0.04, 0.01, -0.54 + k * 0.12, 1.6 + r * 0.17, -0.186, K.pintado(0xf5f5f4), { rx: Math.PI / 2, seg: 14 }); } P.caixa(0.3, 0.2, 0.3, 0.3, 1.5, 0.1, met); P.caixa(0.08, 0.3, 0.08, 0.3, 1.7, 0.2, preto); }
    else if (id === 'telegrafo') { P.caixa(1.0, 0.09, 0.5, 0, 0.98, 0, mad); P.caixa(0.18, 0.03, 0.08, -0.25, 1.04, 0, lat); P.caixa(0.12, 0.02, 0.03, -0.25, 1.07, 0.02, lat, { rx: -0.15 }); P.caixa(0.2, 0.1, 0.12, 0.05, 1.08, -0.1, lat); P.cil(0.05, 0.08, 0.02, 0.32, 1.035, 0, preto, { seg: 14 }); P.cil(0.012, 0.012, 0.28, 0.32, 1.18, 0, preto, { seg: 8 }); P.cil(0.04, 0.025, 0.06, 0.32, 1.33, 0, preto, { seg: 12 }); }
    else if (id === 'radio') { P.caixa(0.6, 0.55, 0.3, 0, 0.95 + 0.275, 0, mad, { r: 0.05 }); P.caixa(0.36, 0.3, 0.01, -0.06, 1.25, 0.152, K.tecido(0xb59a6a)); for (let k = 0; k < 4; k++) { P.cil(0.03, 0.03, 0.1, 0.45 + (k % 2) * 0.1, 1.0, -0.1 + Math.floor(k / 2) * 0.12, K.vidro(0xfde68a, 0.5), { seg: 10 }); P.esfera(0.03, 0.45 + (k % 2) * 0.1, 1.06, -0.1 + Math.floor(k / 2) * 0.12, K.emissor(0xffb347, 1.2), { seg: 8, segV: 6 }); } }
    else if (id === 'eniac') { for (let k = 0; k < 3; k++) { const a = -0.6 + k * 0.6, x = Math.sin(a) * 1.6, z = -Math.cos(a) * 1.6 + 1.0; P.caixa(1.0, 2.2, 0.4, x, 1.1, z, preto, { ry: -a }); } }
    else if (id === 'univac') { for (let k = 0; k < 3; k++) { const x = -1.0 + k * 1.0; P.caixa(0.8, 1.9, 0.6, x, 0.95, 0, K.pintado(0x9aa3ad)); P.caixa(0.6, 0.5, 0.02, x, 1.45, 0.31, K.vidro(0xcfe8f5, 0.25)); } P.caixa(1.4, 0.8, 0.7, 0, 0.4, 1.3, K.pintado(0x6b7280)); P.caixa(1.3, 0.3, 0.3, 0, 0.95, 1.15, K.pintado(0x1f2937), { rx: -0.5 }); }
    else if (id === 'transistor') { P.caixa(0.9, 0.9, 0.9, 0, 0.45, 0, K.pintado(0xf5f5f4)); P.caixa(0.86, 0.6, 0.86, 0, 1.2, 0, K.vidro(0xd6eef8, 0.2)); P.cil(0.04, 0.04, 0.06, -0.2, 0.95, 0, K.metal(0x52525b), { seg: 12 }); [-0.03, 0, 0.03].forEach((dx) => P.cil(0.004, 0.004, 0.14, -0.2 + dx, 0.86, 0, K.cromo(), { seg: 4 })); P.caixa(0.18, 0.02, 0.1, 0.15, 0.92, 0, preto); for (let k = 0; k < 7; k++) [-1, 1].forEach((s) => P.caixa(0.012, 0.03, 0.012, 0.07 + k * 0.026, 0.9, s * 0.055, K.cromo())); }
    else if (id === 'micro') { P.caixa(1.2, 0.04, 0.7, 0, 0.76, 0, mad); [-0.55, 0.55].forEach((x) => P.caixa(0.04, 0.74, 0.65, x, 0.37, 0, mad)); P.caixa(0.45, 0.14, 0.4, 0, 0.85, -0.05, K.pintado(0xe7e1d0)); P.caixa(0.38, 0.32, 0.36, 0, 1.08, -0.08, K.pintado(0xe7e1d0)); P.caixa(0.28, 0.2, 0.01, 0, 1.1, 0.105, K.tela(0x0a3d1a)); P.caixa(0.45, 0.03, 0.16, 0, 0.79, 0.24, K.pintado(0xd6cfbc)); P.caixa(0.1, 0.015, 0.02, 0.12, 0.865, 0.14, preto); }
  }
  function placaExpo(T, e) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#1c1917'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#fbbf24'; g.font = 'bold 34px Georgia, serif'; g.fillText(e.titulo.slice(0, 28), 20, 54); g.fillStyle = '#e7e5e4'; g.font = '24px system-ui'; g.fillText(e.ano, 20, 92); g.font = '17px system-ui'; const pal = e.texto.split(' '); let l = '', y = 130; pal.forEach((p) => { if (g.measureText(l + p).width > 470) { g.fillText(l, 20, y); y += 22; l = ''; } l += p + ' '; }); if (y < 250) g.fillText(l, 20, y); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t; }

  /* ═════════════════════════════ runtime / interior ═════════════════════════════ */
  const RT = new Map();
  function layoutExpos(mid) {
    const d = DEF[mid], rx = mid === 'organico' ? 20 : d.W * 0.34, rz = mid === 'organico' ? 13 : d.D * 0.3, cz = mid === 'organico' ? -1 : -3, out = [];
    EXPOS.forEach((e, i) => { let a = -Math.PI / 2 + TAU * (i + 0.5) / EXPOS.length + Math.PI; if (e.rele) a = -Math.PI / 2 + Math.PI; const x = Math.cos(a) * rx * (e.rele ? 0 : 1), z = cz + Math.sin(a) * rz * (e.rele ? 1.05 : 1), ry = Math.atan2(-x, -(z - cz)); out.push(Object.assign({ x, z, ry }, e)); });
    return out;
  }
  /* [235ª] Pedido (limitação da 234ª): "interior do museu completo e ornamentado". Tudo numa só coleção de peças (junta por material — poucas
     chamadas de desenho) e montado só com a câmera dentro, como o resto do interior:
       • comum: catenárias de veludo vermelho em volta das peças (pedestais de latão), retratos emoldurados dos pioneiros nas divisórias
         (silhuetas estilizadas com nome e datas — não são retratos reais), linha do tempo embutida no piso da entrada ao centro, totens
         interativos, balcão de recepção, bancos, vasos com plantas e estandartes;
       • neoclássico: piso de mármore xadrez, rodapé + lambri de madeira, pilastras com capitel, cornija (sanca) e forro em caixotões, lustres;
       • contemporâneo: piso de concreto polido, trilhos de spots suspensos e painel gráfico da linha do tempo na parede do fundo;
       • orgânico: anel de LED suspenso e estandartes entre as fitas metálicas. */
  const PIONEIROS = [['Charles Babbage', '1791–1871'], ['Ada Lovelace', '1815–1852'], ['Alan Turing', '1912–1954'], ['Konrad Zuse', '1910–1995'], ['Grace Hopper', '1906–1992'], ['John von Neumann', '1903–1957'], ['Howard Aiken', '1900–1973'], ['Herman Hollerith', '1860–1929']];
  function texRetrato(K, nome, anos, i) {
    return K.textura('museuArte:retrato:' + i, (g, w, h) => {
      const hue = (i * 47) % 360, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'hsl(' + hue + ',28%,34%)'); gr.addColorStop(1, 'hsl(' + hue + ',30%,16%)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(240,230,210,0.85)'; g.beginPath(); g.arc(w / 2, h * 0.36, w * 0.17, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(w / 2, h * 0.78, w * 0.32, h * 0.22, 0, Math.PI, 0); g.fill();
      g.fillStyle = 'rgba(20,16,12,0.78)'; g.fillRect(0, h * 0.82, w, h * 0.18);
      g.fillStyle = '#f5e7c4'; g.textAlign = 'center'; g.font = 'bold ' + Math.round(h * 0.065) + 'px Georgia, serif'; g.fillText(nome, w / 2, h * 0.895); g.font = Math.round(h * 0.05) + 'px Georgia, serif'; g.fillText(anos, w / 2, h * 0.96);
    }, 256, 320, { roughness: 0.7 });
  }
  /** [378ª] altura do teto por dentro, para pendurar luminárias, anel e estandartes nele (as hastes terminavam no ar) */
  const tetoEm = (mid, x, z) => (mid === 'organico' ? Hparam(x, z) : mid === 'classico' ? 12.8 : 11.7);
  function ornamentar(P, T, K, R, d, y0, ex) {
    const latao = K.metal(0xc9a227), veludo = K.tecido(0x8b1a1a), mad = K.madeira(0x6b3f1f), madC = K.madeira(0x8a5a33), dourado = K.metal(0xd4af37), verde = K.pintado(0x2f6b3a), vaso = K.pintado(0xd6cfc2);
    /* catenárias de veludo em volta das peças */
    ex.forEach((e) => {
      if (e.rele) return; const c = Math.cos(e.ry), s = Math.sin(e.ry), L = (lx, lz) => [e.x + lx * c + lz * s, e.z - lx * s + lz * c];
      const cantos = [[-1.3, -1.1], [1.3, -1.1], [1.3, 1.1], [-1.3, 1.1]];
      cantos.forEach(([lx, lz]) => { const [x, z] = L(lx, lz); P.cil(0.025, 0.025, 0.92, x, y0 + 0.46, z, latao, { seg: 8 }); P.cil(0.14, 0.16, 0.03, x, y0 + 0.015, z, latao, { seg: 14 }); P.esfera(0.045, x, y0 + 0.95, z, latao, { seg: 10, segV: 6 }); });
      for (let k = 0; k < 4; k++) { if (k === 2) continue; const [ax, az] = cantos[k], [bx, bz] = cantos[(k + 1) % 4], [x, z] = L((ax + bx) / 2, (az + bz) / 2), len = Math.hypot(bx - ax, bz - az); P.caixa(len, 0.03, 0.03, x, y0 + 0.82, z, veludo, { ry: e.ry + Math.atan2(-(bz - az), bx - ax) }); }   /* lado de quem olha (frente) fica aberto */
    });
    /* retratos dos pioneiros nas divisórias (face voltada para o centro) */
    const div = [[[-10, 6], [-4, 9], [4, 9], [10, 6]], [[-10, -9], [-4, -12], [4, -12], [10, -9]]]; let ip = 0;
    div.forEach((sg, j) => [0.18, 0.39, 0.61, 0.82].forEach((t) => {
      const a = bez(sg, t), b = bez(sg, Math.min(1, t + 0.01)), tx = b[0] - a[0], tz = b[1] - a[1], n = Math.hypot(tx, tz) || 1; let nx = -tz / n, nz = tx / n; if ((j === 0 && nz > 0) || (j === 1 && nz < 0)) { nx = -nx; nz = -nz; }
      const ry = Math.atan2(nx, nz), x = a[0] + nx * 0.05, z = a[1] + nz * 0.05, pi = PIONEIROS[ip % PIONEIROS.length];
      P.caixa(1.12, 1.42, 0.06, x, y0 + 1.75, z, dourado, { ry }); P.add(new T.PlaneGeometry(0.96, 1.26), texRetrato(K, pi[0], pi[1], ip), x + nx * 0.035, y0 + 1.75, z + nz * 0.035, { ry }); ip++;
      P.tubo([[x - nx * 0.05, y0 + 2.54, z - nz * 0.05], [x + nx * 0.02, y0 + 2.62, z + nz * 0.02], [x + nx * 0.12, y0 + 2.58, z + nz * 0.12]], 0.01, latao, { seg: 6 });   /* [378ª] braço da luminária da parede até a cúpula, e quadros encostados na divisória (pairavam 11 cm na frente dela) */ P.cil(0.06, 0.03, 0.08, x + nx * 0.12, y0 + 2.55, z + nz * 0.12, K.emissor(0xfff1c8, 1.2), { seg: 10 });   /* luminária de quadro */
    }));
    /* linha do tempo embutida no piso: da entrada ao centro */
    const porta = d.porta, zc = R.mid === 'organico' ? -1 : -3, comp = Math.max(4, porta[1] - 3 - (zc + 3));
    P.caixa(0.9, 0.012, comp, 0, y0 + 0.008, (porta[1] - 3 + zc + 3) / 2, K.textura('museuArte:linha', (g, w, h) => { g.fillStyle = '#1f2937'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a227'; g.fillRect(w * 0.47, 0, w * 0.06, h); g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; [['1642', 'Pascalina'], ['1834', 'Máq. Analítica'], ['1890', 'Hollerith'], ['1941', 'Zuse Z3'], ['1944', 'Mark I'], ['1946', 'ENIAC'], ['1951', 'UNIVAC'], ['1971', 'Microprocessador'], ['1981', 'PC']].forEach(([a, n], k, arr) => { const y = h * (k + 0.5) / arr.length; g.fillStyle = '#f5e7c4'; g.fillText(a, w / 2, y - 6); g.font = '13px sans-serif'; g.fillText(n, w / 2, y + 12); g.font = 'bold 20px sans-serif'; }); }, 128, 1024));
    /* recepção, totens, bancos, plantas */
    P.caixa(3.2, 1.05, 0.7, -4.5, y0 + 0.525, porta[1] - 4.5, madC, { r: 0.04 }); P.caixa(3.3, 0.05, 0.85, -4.5, y0 + 1.08, porta[1] - 4.5, K.pintado(0x1f2937));
    [-3, 0, 3].forEach((x, k) => { P.caixa(0.5, 1.5, 0.3, 4.5 + x * 0.7, y0 + 0.75, porta[1] - 5.5, K.pintado(0x111827), { r: 0.02 }); P.caixa(0.42, 0.62, 0.012, 4.5 + x * 0.7, y0 + 1.15, porta[1] - 5.34, K.tela([0x38bdf8, 0x22c55e, 0xf59e0b][k])); });
    [[-6, zc + 1], [6, zc + 1], [-3, zc + 6.2], [3, zc + 6.2]].forEach(([x, z]) => { P.caixa(1.8, 0.08, 0.5, x, y0 + 0.45, z, mad); [-0.75, 0.75].forEach((dx) => P.caixa(0.08, 0.41, 0.42, x + dx, y0 + 0.205, z, K.metal(0x374151))); });
    const W2 = R.mid === 'organico' ? 18 : d.W / 2 - 3, D2 = R.mid === 'organico' ? 10 : 14;
    [[-W2, -D2], [W2, -D2], [-W2, D2 - 1], [W2, D2 - 1], [-W2, zc], [W2, zc]].forEach(([x, z]) => { P.cil(0.32, 0.24, 0.62, x, y0 + 0.31, z, vaso, { seg: 16 }); P.esfera(0.62, x, y0 + 1.25, z, verde, { seg: 12, segV: 8 }); P.esfera(0.42, x + 0.2, y0 + 1.75, z - 0.1, K.pintado(0x3f7d4a), { seg: 10, segV: 6 }); });
    /* estandartes */
    const band = K.textura('museuArte:estandarte', (g, w, h) => { g.fillStyle = '#7f1d1d'; g.fillRect(0, 0, w, h); g.fillStyle = '#f5e7c4'; g.textAlign = 'center'; g.font = 'bold 34px Georgia, serif'; g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); g.fillText('MUSEU DA TECNOLOGIA', 0, 12); g.restore(); g.strokeStyle = '#c9a227'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); }, 128, 512);
    [-8, 8].forEach((x) => { P.add(new T.PlaneGeometry(1.1, 4.4), band, x, y0 + 5.6, zc + 4.5, {}); P.cil(0.02, 0.02, 1.3, x, y0 + 7.8, zc + 4.5, latao, { rz: Math.PI / 2, seg: 6 }); [-0.5, 0.5].forEach((dx) => { const t = tetoEm(R.mid, x + dx, zc + 4.5) + 0.05; P.cil(0.01, 0.01, t - y0 - 7.8, x + dx, (t + y0 + 7.8) / 2, zc + 4.5, latao, { seg: 4 }); }); });
    if (R.mid === 'classico') {
      const W = 56, D = 38, zcc = -2, xi = W / 2 - 0.3, zi0 = zcc - D / 2 + 0.3, zi1 = zcc + D / 2 - 0.3, H = 11.6;
      /* piso de mármore xadrez */
      P.caixa(W - 3.2, 0.012, D - 6.4, 0, y0 + 0.03, zcc, K.textura('museuArte:marmore', (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#e8e2d6' : '#3b3a36'; g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } g.globalAlpha = 0.18; g.strokeStyle = '#9a8f7c'; for (let k = 0; k < 30; k++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.bezierCurveTo(Math.random() * w, Math.random() * h, Math.random() * w, Math.random() * h, Math.random() * w, Math.random() * h); g.stroke(); } g.globalAlpha = 1; }, 256, 256));
      /* rodapé, lambri e cornija nas 4 paredes */
      const lados = [[0, zi0, W - 0.6, 0], [0, zi1, W - 0.6, Math.PI], [-xi, zcc, D - 0.6, Math.PI / 2], [xi, zcc, D - 0.6, -Math.PI / 2]];
      lados.forEach(([x, z, L, ry]) => { P.caixa(L, 0.22, 0.04, x, y0 + 0.11, z, mad, { ry }); P.caixa(L, 1.0, 0.03, x, y0 + 0.72, z, madC, { ry }); P.caixa(L, 0.06, 0.06, x, y0 + 1.24, z, mad, { ry }); P.caixa(L, 0.35, 0.22, x, H - 0.2, z, K.pintado(0xefe7d6), { ry }); P.caixa(L, 0.12, 0.32, x, H - 0.42, z, K.pintado(0xe2d7c1), { ry }); });
      /* pilastras com capitel */
      for (let k = -5; k <= 5; k++) [zi0, zi1].forEach((z) => { const x = k * 4.6; if (z === zi1 && Math.abs(x) < 3) return; P.caixa(0.6, H - 1.6, 0.18, x, y0 + (H - 1.6) / 2, z + (z < 0 ? 0.09 : -0.09), K.pintado(0xf1eadb)); P.caixa(0.8, 0.3, 0.26, x, y0 + H - 1.6 + 0.15 - 0.6, z + (z < 0 ? 0.12 : -0.12), K.pintado(0xe2d7c1)); });
      /* forro em caixotões */
      for (let k = 0; k <= 12; k++) P.caixa(0.25, 0.35, D - 0.6, -W / 2 + 0.3 + k * (W - 0.6) / 12, H - 0.15, zcc, K.pintado(0xeee6d4));
      for (let k = 0; k <= 8; k++) P.caixa(W - 0.6, 0.35, 0.25, 0, H - 0.15, zi0 + k * (D - 0.6) / 8, K.pintado(0xeee6d4));
      /* lustres */
      [-12, 0, 12].forEach((x) => { P.cil(0.015, 0.015, 2.6, x, H - 1.3, zcc, latao, { seg: 6 }); P.toro(0.9, 0.04, x, H - 2.7, zcc, dourado, { rx: Math.PI / 2, seg: 32 }); P.toro(0.55, 0.03, x, H - 2.4, zcc, dourado, { rx: Math.PI / 2, seg: 24 }); P.cil(0.02, 0.02, 0.2, x, H - 2.65, zcc, dourado, { seg: 6 }); [[1.8, 2.7], [1.1, 2.4]].forEach(([l, q]) => { P.caixa(l, 0.03, 0.03, x, H - q, zcc, dourado); P.caixa(0.03, 0.03, l, x, H - q, zcc, dourado); });   /* [378ª] braços dos aros */ for (let i = 0; i < 12; i++) { const a = i * Math.PI * 2 / 12; P.esfera(0.07, x + Math.cos(a) * 0.9, H - 2.6, zcc + Math.sin(a) * 0.9, K.emissor(0xfff1c8, 1.8), { seg: 8, segV: 6 }); } });
    } else if (R.mid === 'contemporaneo') {
      const W = 56, D = 40, H = 11.6;
      P.caixa(W - 3, 0.17, D - 6, 0, y0 + 0.016 - 0.085, 0, K.textura('museuArte:concreto', (g, w, h) => { g.fillStyle = '#b8b8b4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const v = 160 + Math.random() * 50 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.25)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(90,90,90,0.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, 256, 256));
      for (let k = -2; k <= 2; k++) { const z = k * 6 - 2; P.caixa(30, 0.06, 0.1, 0, y0 + 7.5, z, K.metal(0x1f2937)); for (let i = 0; i < 8; i++) { const x = -13 + i * 3.7; P.cil(0.06, 0.08, 0.18, x, y0 + 7.385, z, K.metal(0x111827), { seg: 10 }); P.cil(0.05, 0.05, 0.01, x, y0 + 7.292, z, K.emissor(0xffffff, 1.6), { seg: 10 }); } [-12, 12].forEach((x) => P.cil(0.01, 0.01, H - 7.5 - y0, x, (H + y0 + 7.5) / 2, z, K.metal(0x6b7280), { seg: 4 })); }
      P.add(new T.PlaneGeometry(24, 3.2), K.textura('museuArte:painel', (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2e8f0'; g.font = 'bold 34px sans-serif'; g.fillText('LINHA DO TEMPO DA COMPUTAÇÃO', 24, 46); g.strokeStyle = '#38bdf8'; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 110); g.lineTo(w - 20, 110); g.stroke(); [['1642', 'Pascal'], ['1837', 'Babbage'], ['1890', 'Hollerith'], ['1936', 'Turing'], ['1941', 'Z3'], ['1944', 'Mark I'], ['1946', 'ENIAC'], ['1951', 'UNIVAC'], ['1971', '4004'], ['1981', 'IBM PC']].forEach(([a, n], k, arr) => { const x = 40 + k * (w - 80) / (arr.length - 1); g.fillStyle = '#38bdf8'; g.beginPath(); g.arc(x, 110, 8, 0, 7); g.fill(); g.fillStyle = '#f8fafc'; g.font = 'bold 22px sans-serif'; g.fillText(a, x - 24, 150); g.font = '18px sans-serif'; g.fillText(n, x - 24, 174); }); }, 1024, 200), 0, y0 + 4.2, -D / 2 + 0.515, {});   /* [378ª] "faces invisíveis": o painel estava 15 cm para dentro da parede do fundo */
    } else {
      P.toro(9, 0.12, 0, y0 + 9.5, zc, K.emissor(0xdbeafe, 1.3), { rx: Math.PI / 2, seg: 64 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const px = Math.cos(a) * 9, pz = zc + Math.sin(a) * 9, t = tetoEm('organico', px, pz) + 0.05; P.cil(0.01, 0.01, t - y0 - 9.5, px, (t + y0 + 9.5) / 2, pz, K.metal(0x6b7280), { seg: 4 }); }
      [-14, 14].forEach((x) => { P.add(new T.PlaneGeometry(1.1, 4.4), band, x, y0 + 4.6, zc - 6, {}); P.cil(0.02, 0.02, 1.3, x, y0 + 6.8, zc - 6, latao, { rz: Math.PI / 2, seg: 6 }); [-0.5, 0.5].forEach((dx) => { const t = tetoEm('organico', x + dx, zc - 6) + 0.05; P.cil(0.01, 0.01, t - y0 - 6.8, x + dx, (t + y0 + 6.8) / 2, zc - 6, latao, { seg: 4 }); }); });
    }
  }
  function construirInterior(R) {
    const eng = R.eng, T = eng.THREE, K = OD.kit(eng, false), d = DEF[R.mid], g = new T.Group(); g.name = 'museuPlaca:interior'; R.g.add(g); const zonas = [], ex = layoutExpos(R.mid), mats = [];
    const zEst = new T.Group(); zEst.name = 'museuPlaca:zona:estrutura'; g.add(zEst); zonas.push({ nome: 'estrutura', g: zEst }); const Pe = new OD.Pecas(T, K);
    if (R.mid !== 'organico') Pe.caixa(d.W - 3, 0.05, d.D - 6, 0, (R.mid === 'classico' ? 0.82 : 0.03), R.mid === 'classico' ? -2 : 0, K.pintado(0xe7e5e4));
    /* divisórias curvas (Bézier) que formam as galerias, com bancos
       [367ª] "As paredes internas [...] onde estão os quadros, devem aparecer [...] Logo que se entra no museu, olhando a parede por trás, ela fica
       sem aparecer" — a fita das divisórias tinha uma face só (a de dentro da galeria); por trás o descarte de faces escondia a parede inteira.
       Agora o material dela é de DOIS LADOS (com a normal invertida atrás: iluminação certa dos dois lados). */
    const divD = K.pintado(0xf5f5f4).clone(); divD.side = T.DoubleSide; divD.userData = Object.assign({}, divD.userData, { odCompartilhado: false }); mats.push({ dispose: () => divD.dispose() });
    const y0 = R.mid === 'classico' ? 0.8 : 0.2; [[[-10, 6], [-4, 9], [4, 9], [10, 6]], [[-10, -9], [-4, -12], [4, -12], [10, -9]]].forEach((s) => { const pts = []; for (let i = 0; i <= 16; i++) pts.push(bez(s, i / 16)); Pe.add(fita(T, pts, y0, () => y0 + 3.2, false), divD, 0, 0, 0); });
    Pe.caixa(2.4, 0.45, 0.5, 0, y0 + 0.225, -1, K.madeira(0x8a5a33));
    const lum = K.emissor(0xfff4dc, 1.6); ex.forEach((e) => { Pe.cil(0.55, 0.55, 0.05, e.x, y0 + 7.2, e.z, lum, { seg: 18 }); const t = tetoEm(R.mid, e.x, e.z) + 0.05; Pe.cil(0.02, 0.02, t - y0 - 7.2, e.x, (t + y0 + 7.2) / 2, e.z, K.metal(0x52525b), { seg: 4 }); });   /* [234ª] luminárias pendentes sobre cada peça (emissivas, sem luz dinâmica) */
    try { ornamentar(Pe, T, K, R, d, y0, ex); } catch (err) { console.warn('[Museu] ornamentos', err); }   /* [235ª] interior completo e ornamentado */
    Pe.finalizar(zEst);
    const pick = (eng.pickables || []).find((p) => p.id === R.id); R.pickMeshes = [];
    ex.forEach((e) => {
      const gz = new T.Group(); gz.name = 'museuPlaca:zona:' + e.id; gz.position.set(e.x, y0, e.z); gz.rotation.y = e.ry; g.add(gz); zonas.push({ nome: e.id, g: gz });
      if (e.rele && window.ODRele) { R.expoRele = ODRele.montarExposicao(T, eng, gz, { id: R.id + ':z3', modelo: 'zuse_z3', estado: (R.obj.museu && R.obj.museu.rele) || null, gravar: (st) => { const m = Object.assign({}, R.obj.museu || {}, { rele: st }); if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(R.id, { museu: m }); } }); }
      else { const P = new OD.Pecas(T, K); P.caixa(1.6, 0.9, 1.2, 0, 0.45, 0, K.pintado(0xe7e5e4)); P.caixa(1.66, 0.04, 1.26, 0, 0.92, 0, K.pintado(0x1f2937)); expoGeo(P, K, e.id); P.finalizar(gz); }
      { const Pp = new OD.Pecas(T, K), px = e.rele ? 2.6 : 1.15, pz = e.rele ? 1.6 : 0.62, pt = K.metal(0x374151); Pp.cil(0.02, 0.02, 1.06, px, 0.53, pz - 0.03, pt, { seg: 8 }); Pp.cil(0.15, 0.17, 0.025, px, 0.0125, pz - 0.03, pt, { seg: 14 }); Pp.caixa(0.84, 0.44, 0.02, px, 1.0885, pz - 0.0085, pt, { rx: -0.5, semArred: true }); Pp.finalizar(gz); }   /* [378ª] a plaquinha de cada peça pairava ao lado do pedestal: ganhou poste, base e chapa de trás */
      const tx = placaExpo(T, e), mt = new T.MeshBasicMaterial({ map: tx }); mats.push(mt); const pl = new T.Mesh(new (T.PlaneGeometry)(0.8, 0.4), mt); pl.position.set(e.rele ? 2.6 : 1.15, 1.1, e.rele ? 1.6 : 0.62); pl.rotation.x = -0.5; gz.add(pl);
      if (e.id === 'eniac') { const n = 3 * 8 * 14, im = new T.InstancedMesh(new (T.CylinderGeometry)(0.025, 0.025, 0.09, 8), new T.MeshBasicMaterial({ color: 0xffffff }), n), m4 = new T.Matrix4(), cor = new T.Color(); let k = 0; for (let p = 0; p < 3; p++) { const a = -0.6 + p * 0.6, cx = Math.sin(a) * 1.6, cz2 = -Math.cos(a) * 1.6 + 1.0; for (let r = 0; r < 14; r++) for (let j = 0; j < 8; j++) { const lx = -0.42 + j * 0.12, px = cx + Math.cos(a) * lx - Math.sin(a) * 0.22, pz = cz2 + Math.sin(a) * lx + Math.cos(a) * 0.22;   /* [378ª] as válvulas dos painéis laterais seguiam o ângulo espelhado e pairavam longe deles */ m4.makeTranslation(px, 0.3 + r * 0.14, pz); im.setMatrixAt(k, m4); cor.setHSL(0.08, 1, 0.4 + 0.25 * Math.random()); im.setColorAt(k, cor); k++; } } gz.add(im); R.valvulas = im; }
      if (e.id === 'univac') { R.carreteis = []; for (let k2 = 0; k2 < 3; k2++) [-0.15, 0.15].forEach((dy) => { const c2 = new T.Mesh(new (T.CylinderGeometry)(0.13, 0.13, 0.03, 20), new T.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.7, roughness: 0.3 })); c2.rotation.x = Math.PI / 2; c2.position.set(-1.0 + k2 * 1.0 + dy * 1.2, 1.45 + 0.08, 0.3); gz.add(c2); mats.push(c2.material); R.carreteis.push(c2); }); }
    });
    /* grafo interno: entrada → anel de pontos de observação → centro */
    const porta = d.porta, nos = [[porta[0], porta[1] - 2.5], [0, (R.mid === 'organico' ? -1 : -3) + 2]], arestas = [[0, 1]], paradas = [];
    ex.forEach((e, i) => { const dx = Math.sin(e.ry), dz = Math.cos(e.ry), dist = e.rele ? 3.6 : 2.3; nos.push([e.x + dx * dist, e.z + dz * dist]); paradas.push({ no: nos.length - 1, olhar: [e.x, e.z], texto: e.texto, titulo: e.titulo + ' (' + e.ano + ')', id: e.id }); arestas.push([1, nos.length - 1]); if (i) arestas.push([nos.length - 2, nos.length - 1]); });
    arestas.push([2, nos.length - 1]); arestas.push([0, 2]); arestas.push([0, nos.length - 1]);
    R.grafo = { nos, arestas }; R.paradas = paradas;
    /* robô guia */
    const gm = (R.obj.museu && R.obj.museu.guia) || null, Gr = window.MuseumGuideAI;
    if (Gr) { R.guia = new Gr.GuiaRobo({ T, pai: g, grafo: R.grafo, no: gm ? gm.no || 0 : 0, pos: gm ? [gm.x, gm.z] : null, y: y0, cor: 0x1e3a8a, nome: 'Guia do museu', salvarPos: (x, z, no) => { const m = Object.assign({}, R.obj.museu || {}, { guia: { x, z, no } }); if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(R.id, { museu: m }); } });
      if (pick) R.guia.g.traverse((x) => { if (x.isMesh) { x.userData.pick = pick; x.userData.guiaMuseu = R.id; eng._pickMeshes.push(x); R.pickMeshes.push(x); } }); }
    if (pick && R.expoRele) R.expoRele.g.traverse((x) => { if (x.isMesh) { x.userData.pick = pick; eng._pickMeshes.push(x); R.pickMeshes.push(x); } });
    /* colisão: paredes internas (divisórias) */
    const paredes = []; [[[-10, 6], [-4, 9], [4, 9], [10, 6]], [[-10, -9], [-4, -12], [4, -12], [10, -9]]].forEach((s) => { for (let i = 0; i < 16; i++) { const a = bez(s, i / 16), b = bez(s, (i + 1) / 16); paredes.push([a[0], a[1], b[0], b[1], 0, y0 + 3.2, 0.2]); } });
    if (window.Estruturas) Estruturas.extra(R.obj, 'interior', { paredes });
    const cull = window.InteriorCulling ? InteriorCulling.criar(zonas) : null;
    return { g, zonas, cull, mats };
  }
  function descartar(R) {
    if (!R.int) return; const eng = R.eng; if (R.guia) { R.guia.dispose(); R.guia = null; } if (R.pickMeshes && eng._pickMeshes) { const s = new Set(R.pickMeshes); eng._pickMeshes = eng._pickMeshes.filter((m) => !s.has(m)); R.pickMeshes = []; }
    const I = R.int; I.g.parent && I.g.parent.remove(I.g); I.g.traverse((x) => { if (x.userData && x.userData.roboHumanoide) return; if (x.geometry) x.geometry.dispose(); }); I.mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); if (R.valvulas) { R.valvulas.material.dispose(); R.valvulas = null; }
    if (R.expoRele && window.ODRele) { ODRele.liberarGPU(R.expoRele); if (R.expoRele.desliga) R.expoRele.desliga(); ODRele.RT.delete(R.expoRele.id); R.expoRele = null; }
    if (window.Estruturas) Estruturas.extra(R.obj, 'interior', null); R.int = null;
  }
  function camLocal(R, cam) { R.g.updateWorldMatrix(true, false); const inv = (R._inv || (R._inv = new R.T.Matrix4())).copy(R.g.matrixWorld).invert(); return (R._v || (R._v = new R.T.Vector3())).set(cam.x, cam.y, cam.z).applyMatrix4(inv); }
  function dentro(R, p) { const d = DEF[R.mid]; if (R.mid === 'organico') return (dentroPol(_contorno, p.x, p.z) || (Math.abs(p.x) < 6 && p.z > 20 && p.z < 33)) && p.y < 24; return Math.abs(p.x) < d.W / 2 && p.z > -d.D / 2 && p.z < d.D / 2 + 6 && p.y < d.H + 2; }
  function quadro(dt, view) {
    if (!RT.size) return; const agora = performance.now(), dtR = Math.min(0.5, Math.max(0, (agora - (quadro._t || agora)) / 1000)); quadro._t = agora; const cam = view && view._camera; if (!cam) return;
    RT.forEach((R, id) => {
      if (!R.g.parent) { descartar(R); RT.delete(id); return; }
      const p = camLocal(R, cam), d = dentro(R, p);
      if (d) { R.tFora = 0; if (!R.int) R.int = construirInterior(R); } else if (R.int) { R.tFora = (R.tFora || 0) + dtR; if (R.tFora > 1) descartar(R); }
      if (!R.int) return;   /* hibernação profunda: sem interior, sem robô, sem relés */
      if (R.guia) R.guia.passo(dtR, cam);
      if (R.carreteis) R.carreteis.forEach((c, i) => { c.rotation.y += dtR * (i % 2 ? 2.2 : -1.6) * (Math.sin(agora / 1400 + i) > 0 ? 1 : -1); });
      if (R.int.cull) R.int.cull.passo(view);
      if (R.expoRele) R.expoRele.foraForcado = false;
    });
    const eng = view && view._engine; if (eng) { eng._semNeblinaPredios = eng._semNeblinaPredios || {}; eng._semNeblinaPredios.museu = [...RT.values()].some((R) => R.int && R.tFora === 0); }   /* [234ª] sem neblina com a câmera dentro */
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  /* ═════════════════════════════ estruturas (colisão) ═════════════════════════════ */
  function estruturas(o) {
    const mid = OD.modeloDe(o) || 'organico', d = DEF[mid], out = { paredes: [], lajes: [], rampas: [], poligonos: [] };
    if (mid === 'organico') { const pts = _contorno; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (a[1] > 23 && Math.abs(a[0]) < 3 && Math.abs(b[0]) < 3.2) continue; out.paredes.push([a[0], a[1], b[0], b[1], 0, Hparam(a[0], a[1]), 0.3]); } out.poligonos.push({ pts, y: 0.2 }, { pts, y: 0 }); out.poligonos.push({ pts: pts.map(([x, z]) => [x, z]), y: 13 }); }
    else { const W = mid === 'classico' ? 56 : 56, D = mid === 'classico' ? 38 : 40, zc = mid === 'classico' ? -2 : 0, y = mid === 'classico' ? 0.8 : 0.05, H = 12; out.paredes.push([-W / 2, zc - D / 2, W / 2, zc - D / 2, 0, H, 0.5], [-W / 2, zc - D / 2, -W / 2, zc + D / 2, 0, H, 0.5], [W / 2, zc - D / 2, W / 2, zc + D / 2, 0, H, 0.5], [-W / 2, zc + D / 2, -2.2, zc + D / 2, 0, H, 0.5], [2.2, zc + D / 2, W / 2, zc + D / 2, 0, H, 0.5]); out.lajes.push({ x: 0, z: zc, w: W, d: D, y }, { x: 0, z: zc, w: W, d: D, y: H + 0.4 }); if (mid === 'classico') out.rampas.push({ x: 0, z: 19, w: 24, d: 2, y0: 0, y1: 0.8, eixo: 'z', sobe: -1 }); }
    return out;
  }
  if (window.Estruturas) Estruturas.registrar('museu-tecnologia', estruturas);

  /* ═════════════════════════════ registro, painel, tecla E ═════════════════════════════ */
  function pedirTour(id, so) {
    const R = RT.get(id); if (!R || !R.guia) return false; const ps = so ? R.paradas.filter((p) => p.id === so) : R.paradas;
    R.guia.tour(ps, so ? null : 'Olá! Sou o guia do Museu da Tecnologia. Venha comigo: vamos percorrer a história da computação, da calculadora de engrenagens ao computador pessoal.', so ? null : 'Fim do tour. Fique à vontade para operar o computador a relé no painel do operador. Obrigado pela visita!'); return true;
  }
  function painel(obj) { return '<div class="map-panel-section museuPainel"><div class="map-panel-section-title">🏛️ Museu da Tecnologia</div><div style="font-size:12px;margin-bottom:6px">' + EXPOS.length + ' exposições · robô guia · réplica funcional do Z3. Entre no prédio para montar o interior.</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" data-tour>🤖 Pedir tour</button><select data-ir class="input" style="font-size:12px"><option value="">Ir até…</option>' + EXPOS.map((e) => '<option value="' + e.id + '">' + esc(e.titulo) + '</option>').join('') + '</select><button type="button" class="btn btn-sm" data-parar>⏹ Parar</button></div></div>'; }
  function wire(panel, obj) { const q = (s) => panel.querySelector('.museuPainel ' + s); if (!q('[data-tour]')) return; q('[data-tour]').onclick = () => { if (!pedirTour(obj.id)) alertar(); }; q('[data-ir]').onchange = (e) => { if (e.target.value && !pedirTour(obj.id, e.target.value)) alertar(); }; q('[data-parar]').onclick = () => { const R = RT.get(obj.id); if (R && R.guia) R.guia.limpar(); }; }
  function alertar() { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast('Entre no museu (Ver em 3D) para chamar o guia.', 'aviso'); } catch (e) { /* ignora */ } }
  const modelos = {}; Object.keys(DEF).forEach((mid) => { const d = DEF[mid]; modelos[mid] = { rotulo: d.rot, w: d.W, d: d.D + 6, h: d.H, build(P, c) { d.build(P, c); }, depois(g0, c) { if (c.wf) return; const ant = RT.get(c.obj.id); if (ant) descartar(ant); RT.set(c.obj.id, { id: c.obj.id, obj: c.obj, mid, g: g0, eng: c.engine, T: c.T, int: null }); } }; });
  OD.registrar('museu-tecnologia', { rotulo: 'Museu da Tecnologia (orgânico, neoclássico, contemporâneo)', padrao: 'organico', modelos, painelExtra: painel, wireExtra: wire, naoApoio: true, semEmpilhar: true });
  const C = window.ObjCategorias; if (C && C.definir) C.definir('museu-tecnologia', 'cultura');
  function registrarE() { const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true; I.registrar({ id: 'guia-museu', prioridade: 25, alvo(m) { const id = m.malha && m.malha.userData && m.malha.userData.guiaMuseu; if (!id || !RT.get(id)) return null; const R = RT.get(id); return { rotulo: R.guia && R.guia.ocupado() ? 'parar o tour' : 'pedir um tour ao guia', executar: () => { if (R.guia && R.guia.ocupado()) R.guia.limpar(); else pedirTour(id); } }; } }); }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500);
  window.ODMuseu = { RT, DEF, EXPOS, pedirTour, contorno: _contorno, H: Hparam, layoutExpos };
})();
