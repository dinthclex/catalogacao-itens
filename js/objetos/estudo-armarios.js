/* =====================================================================================================================
 * js/objetos/estudo-armarios.js — [339ª] MODO ESTUDO DO OBJETO ARMÁRIO (window.EstudoArmarios339): história, utilidade ao longo das épocas,
 * métodos de construção, furação/fixadores dos armários de metal e os armários de metal em 3D.
 *
 * Pedido (verbatim, 339ª): "Esses renders devem ficar no modo estudo do objeto armário na parte dos armários de metal. Faça uma pesquisa sobre
 * a história, métodos de construção. Deve ter esquemáticos 2D e 3D e interação. Além da história e utilidade dos armários ao longo das épocas."
 *
 * Abas (todas com a base comum window.Estudo320 — janela, 2D com laço de quadros, 3D com o MESMO motor do cenário):
 *   📜 História        linha do tempo clicável (arca egípcia → armarium → aumbry/almário → armário gótico → cupboard/court cupboard → kast e
 *                       press → guarda-roupa → armário de escritório de aço → roupeiro → cantoneira perfurada (Dexion, 1947) → sistema 32 mm →
 *                       estante industrial/porta-paletes) com o desenho esquemático de cada peça.
 *   🧭 Utilidade        quadro épocas × usos (grãos e alimentos, livros e documentos, objetos litúrgicos, louça e prata, roupas, ferramentas,
 *                       segurança/cadeado, estoque): passar o mouse explica o uso naquela época.
 *   🔧 Construção       esquemas animados (deslizador "montagem"): tábuas pregadas, quadro e painel (espiga e encaixe), rabo de andorinha,
 *                       chapa de MDF no sistema 32 mm, chapa de aço dobrada com solda a ponto e pintura eletrostática, cantoneira perfurada.
 *   🔩 Furação          a haste vertical de verdade do app (EstanteAco339): forma do furo, passo de 5 cm, arrastar estantes e pontas de
 *                       diagonal de furo em furo, escolher o parafuso/rebite — mostra a regra "topo da estante = furo + meia aba".
 *   🧊 Metal em 3D      os armários de metal do catálogo (estantes de aço 1, 2 e 3; armário de aço 2 portas, baixo e roupeiro) montados pelo
 *                       motor do cenário, com furos, parafusos/rebites, forma do furo, diagonais, prateleiras e "ver um furo de perto".
 *   ▶ Roteiro          a linha do tempo narrada, um marco por vez.
 * Fontes: Britannica (cupboard, armoire), Wikipedia (Armaria, Slotted angle, Demetrius Comino, 32 mm cabinetmaking system), Fine Woodworking
 * ("A Short History of Cupboards"), Architect Magazine (armazenamento de escritório), Lyon Workspace (lockers de aço desde 1901), Dexion.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const E3 = () => window.Estudo320, EA = () => window.EstanteAco339;

  /* ─────────────────────────── linha do tempo ─────────────────────────── */
  const MARCOS = [
    { ano: -1350, rot: '≈ 1350 a.C.', nome: 'Arcas e caixas egípcias', des: 'arca', txt: 'Antes dos armários havia ARCAS: caixas de tábuas com tampa, pés curtos e, nas mais ricas, marchetaria e pintura (como as do túmulo de Tutancâmon). Guardavam roupas de linho, joias e oferendas.', uso: 'guardar roupas, objetos de valor e oferendas' },
    { ano: 100, rot: 'séc. I–II', nome: 'Armarium romano', des: 'armarium', txt: 'O ARMARIUM era um armário fechado, com portas e prateleiras, para rolos e códices e para as imagens dos antepassados. Daí vêm "armário", "armoire" e "almário". Bibliotecas antigas guardavam os livros em armaria com etiquetas.', uso: 'guardar livros (rolos e códices) e imagens da família' },
    { ano: 800, rot: 'séc. VIII–XII', nome: 'Armarium do claustro', des: 'nicho', txt: 'Nos mosteiros o armarium era um NICHO na parede do claustro com ranhuras para as prateleiras; com o renascimento carolíngio virou uma salinha de livros entre a igreja e a sala do capítulo. O chantre tinha a chave e o mantinha fechado nas horas de trabalho e de refeição.', uso: 'guardar os livros da liturgia e da leitura dos monges' },
    { ano: 1200, rot: '≈ 1200', nome: 'Armário de igreja pintado', des: 'gotico', txt: 'O armário solto de tábuas começou nas IGREJAS. Um dos mais antigos que sobreviveram, de cerca de 1200, com santos pintados, está na catedral de Halberstadt (Alemanha). Nas casas ele só fica comum no século XIV.', uso: 'guardar paramentos, cálices e documentos da igreja' },
    { ano: 1480, rot: 'fim do séc. XV', nome: 'Aumbry / livery cupboard', des: 'ventilado', txt: 'O "aumbry" (almário) guardava a comida que sobrava para dar aos pobres; o livery cupboard inglês tinha FUROS DE VENTILAÇÃO entalhados em rendilhado gótico nas portas — o ar circulava e a comida não mofava.', uso: 'guardar alimentos (com ventilação) e esmolas' },
    { ano: 1580, rot: 'séc. XVI', nome: 'Court cupboard e quadro e painel', des: 'court', txt: 'No Renascimento o armário ganha QUADRO E PAINEL (painéis soltos dentro de um quadro de espiga e encaixe, que deixam a madeira trabalhar), entalhe e marchetaria (intarsia, em que a Itália era mestre). O "cup-board" era a tábua para expor copos e pratarias; o court cupboard, um aparador de dois andares.', uso: 'expor e guardar louça e prataria' },
    { ano: 1680, rot: 'séc. XVII', nome: 'Kast holandês e press', des: 'kast', txt: 'No século XVII o armário substitui a ARCA como principal móvel de guardar. Nos Países Baixos o KAST — painéis em relevo, colunas torcidas, cornija pesada e pés de bola; na Alemanha do norte, era o móvel mais importante da casa. O "press" guardava roupa de cama, cortinas e roupas.', uso: 'guardar roupas de cama, cortinas e enxoval' },
    { ano: 1720, rot: 'séc. XVIII', nome: 'Guarda-roupa (armoire)', des: 'armoire', txt: 'A ARMOIRE vira quase sinônimo de guarda-roupa: alta, com cabideiro para pendurar roupas. Na Inglaterra surge o press com gavetas embaixo e portas em cima, e o armário embutido na boiserie (o painel de madeira das paredes).', uso: 'pendurar e guardar roupas' },
    { ano: 1892, rot: '1892–1916', nome: 'Móvel de escritório de aço', des: 'aco', txt: 'Os papéis dos escritórios (pastas e escaninhos de madeira) queimavam. Fabricantes dos EUA passam a fazer móveis e arquivos de CHAPA DE AÇO: o Office Specialty (Rochester, 1892) com cofre embutido "sem pó"; o Allsteel da General Fireproofing (1916), à prova de fogo, até pintado imitando carvalho e mogno. O arquivo de gavetas aparece por volta de 1900.', uso: 'guardar documentos protegidos do fogo e do pó' },
    { ano: 1901, rot: '1901', nome: 'Roupeiro de aço (locker)', des: 'locker', txt: 'Fábricas, clubes e escolas passam a ter ROUPEIROS de aço com porta-cadeado e respiros estampados: cada um guarda as suas coisas trancadas. A Lyon (EUA), fundada em 1901, foi uma das primeiras a trabalhar só com aço; escolas dos anos 1950 ainda usam esses armários.', uso: 'guardar pertences pessoais com cadeado (vestiário)' },
    { ano: 1947, rot: '1947', nome: 'Cantoneira perfurada (Dexion)', des: 'cantoneira', txt: 'O engenheiro Demetrius Comino, de Londres, queria trocar as prateleiras de madeira da sua gráfica: criou uma tira de aço dobrada em L com FUROS OBLONGOS a intervalos iguais, montada com porca e parafuso. A Dexion começou a produzir em 1947 — é a estante de aço "monte você mesmo" e a mãe das estantes deste app.', uso: 'estantes ajustáveis de estoque e oficina' },
    { ano: 1960, rot: 'anos 1950–60', nome: 'Sistema 32 mm (chapas)', des: 'sist32', txt: 'Depois da guerra, para reconstruir depressa, a Europa padroniza o móvel de CHAPA (aglomerado/MDF) sem quadro: fileiras de furos de 5 mm a cada 32 mm, a 37 mm da borda, para pinos de prateleira, dobradiças e corrediças. 32 mm era o menor passo possível entre as brocas das furadeiras múltiplas da época.', uso: 'cozinhas, guarda-roupas e móveis de montar' },
    { ano: 1975, rot: 'anos 1970 →', nome: 'Estante industrial e porta-paletes', des: 'porta', txt: 'Com o terreno caro, armazéns crescem PARA CIMA: estantes de aço de vários níveis, porta-paletes e estantes deslizantes (que recuperam até metade do espaço). A ideia é a mesma da cantoneira: colunas furadas e peças que se encaixam ou se parafusam em qualquer altura.', uso: 'estoque vertical em armazéns e arquivos' },
  ];
  /* desenhos esquemáticos (vista de frente) — x, y = canto de baixo à esquerda; w, h em px */
  function desenhar(g, tipo, x, y, w, h, t) {
    const L = (c, lw) => { g.strokeStyle = c || '#e2e8f0'; g.lineWidth = lw || 1.5; }, R = (a, b, c, d, f) => { if (f) { g.fillStyle = f; g.fillRect(a, b, c, d); } g.strokeRect(a, b, c, d); };
    const mad = '#8a5a33', madC = '#b07a46', aco = '#94a3b8', acoE = '#64748b'; g.save(); L();
    if (tipo === 'arca') { R(x, y - h * 0.55, w, h * 0.5, mad); R(x - 3, y - h * 0.62, w + 6, h * 0.08, madC); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + w * i / 4, y - h * 0.55); g.lineTo(x + w * i / 4, y - h * 0.05); g.stroke(); } R(x + 2, y - h * 0.05, w * 0.1, h * 0.05, mad); R(x + w * 0.88, y - h * 0.05, w * 0.1, h * 0.05, mad); }
    else if (tipo === 'armarium' || tipo === 'nicho') {
      if (tipo === 'nicho') { g.fillStyle = '#57534e'; g.fillRect(x - 10, y - h, w + 20, h); }
      R(x, y - h * 0.9, w, h * 0.9, tipo === 'nicho' ? '#292524' : mad); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x, y - h * 0.9 * i / 4); g.lineTo(x + w, y - h * 0.9 * i / 4); g.stroke(); }
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { g.fillStyle = '#e7d8b0'; g.beginPath(); g.ellipse(x + w * (0.15 + k * 0.23), y - h * 0.9 * (i + 0.5) / 4, 5, 5, 0, 0, 7); g.fill(); }
      if (tipo === 'armarium') { const a = 0.5 + 0.5 * Math.sin(t); g.fillStyle = 'rgba(176,122,70,.85)'; g.fillRect(x, y - h * 0.9, w / 2 * (1 - a * 0.8), h * 0.9); g.fillRect(x + w - w / 2 * (1 - a * 0.8), y - h * 0.9, w / 2 * (1 - a * 0.8), h * 0.9); }
    }
    else if (tipo === 'gotico' || tipo === 'ventilado') {
      R(x, y - h, w, h, mad); R(x + w * 0.08, y - h * 0.92, w * 0.4, h * 0.8, madC); R(x + w * 0.52, y - h * 0.92, w * 0.4, h * 0.8, madC);
      if (tipo === 'gotico') { ['#b91c1c', '#1d4ed8'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x + w * (0.28 + i * 0.44), y - h * 0.62, w * 0.09, 0, 7); g.fill(); g.fillRect(x + w * (0.22 + i * 0.44), y - h * 0.55, w * 0.12, h * 0.3); }); }
      else for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { g.fillStyle = '#1c1917'; g.beginPath(); g.arc(x + w * (0.28 + i * 0.44), y - h * (0.75 - k * 0.12), 4, Math.PI, 0); g.lineTo(x + w * (0.28 + i * 0.44) + 4, y - h * (0.75 - k * 0.12) + 8); g.lineTo(x + w * (0.28 + i * 0.44) - 4, y - h * (0.75 - k * 0.12) + 8); g.fill(); }
    }
    else if (tipo === 'court') { R(x, y - h, w, h * 0.45, mad); R(x, y - h * 0.5, w, h * 0.06, madC); R(x + w * 0.06, y - h * 0.44, w * 0.88, h * 0.4, null); [0.1, 0.9].forEach((f) => R(x + w * f - 4, y - h * 0.44, 8, h * 0.44, madC)); for (let i = 0; i < 3; i++) { g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(x + w * (0.25 + i * 0.25), y - h * 0.58, 6, 0, 7); g.fill(); } }
    else if (tipo === 'kast' || tipo === 'armoire') {
      R(x, y - h * 0.95, w, h * 0.88, mad); R(x - 5, y - h, w + 10, h * 0.07, madC);
      [0.06, 0.52].forEach((f) => { R(x + w * f, y - h * 0.88, w * 0.42, h * 0.74, madC); R(x + w * (f + 0.06), y - h * 0.82, w * 0.3, h * 0.28, null); R(x + w * (f + 0.06), y - h * 0.48, w * 0.3, h * 0.28, null); });
      if (tipo === 'kast') { [0.08, 0.92].forEach((f) => { g.beginPath(); g.arc(x + w * f, y - 3, 6, 0, 7); g.fillStyle = mad; g.fill(); g.stroke(); }); }
      else { g.beginPath(); g.moveTo(x + w * 0.1, y - h * 0.86); g.lineTo(x + w * 0.9, y - h * 0.86); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + w * (0.2 + i * 0.2), y - h * 0.86); g.lineTo(x + w * (0.2 + i * 0.2), y - h * 0.5); g.strokeStyle = '#fca5a5'; g.stroke(); } }
    }
    else if (tipo === 'aco' || tipo === 'locker') {
      L('#cbd5e1'); const n = tipo === 'aco' ? 1 : 3;
      for (let i = 0; i < n; i++) { const xx = x + i * w / n; R(xx, y - h, w / n, h * 0.97, aco); if (tipo === 'aco') { for (let k = 0; k < 4; k++) { R(xx + 8, y - h + 8 + k * (h * 0.97 - 16) / 4, w / n - 16, (h * 0.97 - 16) / 4 - 6, acoE); g.fillStyle = '#e2e8f0'; g.fillRect(xx + w / n / 2 - 8, y - h + 8 + k * (h * 0.97 - 16) / 4 + 10, 16, 4); } } else { for (let k = 0; k < 4; k++) { g.fillStyle = '#334155'; g.fillRect(xx + 8, y - h + 10 + k * 5, w / n - 16, 2); } g.fillStyle = '#e2e8f0'; g.fillRect(xx + w / n - 12, y - h * 0.55, 5, 12); } }
    }
    else if (tipo === 'cantoneira' || tipo === 'porta') {
      L('#cbd5e1'); const cols = tipo === 'porta' ? [x, x + w / 2, x + w] : [x, x + w];
      cols.forEach((xx) => { g.fillStyle = tipo === 'porta' ? '#1d4ed8' : aco; g.fillRect(xx - 4, y - h, 8, h); g.fillStyle = '#0f172a'; for (let yy = y - h + 6; yy < y - 4; yy += 9) g.fillRect(xx - 1.5, yy, 3, 5); });
      const nv = tipo === 'porta' ? 3 : 5; for (let i = 0; i < nv; i++) { const yy = y - 6 - i * (h - 10) / (nv - 1); g.fillStyle = tipo === 'porta' ? '#f97316' : '#cbd5e1'; g.fillRect(x, yy - 3, w, 5); if (tipo === 'porta' && i < nv - 1) { g.fillStyle = '#a16207'; g.fillRect(x + 8, yy - 3 - h / (nv) * 0.6, w / 2 - 16, h / nv * 0.6); g.fillRect(x + w / 2 + 8, yy - 3 - h / nv * 0.6, w / 2 - 16, h / nv * 0.6); } }
    }
    else if (tipo === 'sist32') {
      g.fillStyle = '#d6c4a6'; g.fillRect(x, y - h, w * 0.18, h); g.fillRect(x + w * 0.82, y - h, w * 0.18, h); g.fillStyle = '#c9b48f'; g.fillRect(x + w * 0.18, y - h, w * 0.64, h * 0.05); g.fillRect(x + w * 0.18, y - h * 0.05, w * 0.64, h * 0.05);
      g.fillStyle = '#1c1917'; for (let yy = y - h + 10; yy < y - 8; yy += 8) { g.beginPath(); g.arc(x + w * 0.09, yy, 1.8, 0, 7); g.fill(); g.beginPath(); g.arc(x + w * 0.91, yy, 1.8, 0, 7); g.fill(); }
      g.fillStyle = '#e7d8b0'; g.fillRect(x + w * 0.18, y - h * 0.55, w * 0.64, 5);
    }
    g.restore();
  }

  /* ─────────────────────────── utilidade (épocas × usos) ─────────────────────────── */
  const USOS = [['graos', '🌾 alimentos'], ['livros', '📚 livros e documentos'], ['culto', '⛪ objetos de culto'], ['louca', '🍽️ louça e prata'], ['roupa', '👕 roupas'], ['valor', '🔐 segurança e valores'], ['oficio', '🧰 ferramentas e ofício'], ['estoque', '📦 estoque']];
  const USO_ERA = [   /* [índice do marco, uso, intensidade 1–3, texto] */
    [0, 'roupa', 3, 'arcas de linho no Egito'], [0, 'valor', 2, 'joias e oferendas'], [0, 'graos', 2, 'cestos e arcas de grãos'],
    [1, 'livros', 3, 'rolos e códices nas bibliotecas'], [1, 'culto', 2, 'imagens dos antepassados (lararium)'],
    [2, 'livros', 3, 'nicho de livros do claustro'], [2, 'culto', 2, 'livros da liturgia'],
    [3, 'culto', 3, 'paramentos e cálices'], [3, 'valor', 2, 'documentos e relíquias trancados'],
    [4, 'graos', 3, 'comida guardada com ventilação'], [4, 'valor', 1, 'esmolas'],
    [5, 'louca', 3, 'expor copos e prataria'], [5, 'graos', 1, 'aparador de comida'],
    [6, 'roupa', 3, 'roupa de cama e enxoval'], [6, 'louca', 2, 'louça de Delft em cima do kast'],
    [7, 'roupa', 3, 'roupas penduradas'], [7, 'valor', 1, 'gavetas com chave'],
    [8, 'livros', 3, 'arquivos e pastas à prova de fogo'], [8, 'valor', 3, 'cofre embutido'],
    [9, 'roupa', 2, 'roupa de trabalho no vestiário'], [9, 'valor', 3, 'porta-cadeado'],
    [10, 'oficio', 3, 'estantes de gráfica e oficina'], [10, 'estoque', 2, 'estoque montado com parafusos'],
    [11, 'louca', 2, 'armários de cozinha'], [11, 'roupa', 2, 'guarda-roupa de chapa'], [11, 'graos', 2, 'despensa da cozinha planejada'],
    [12, 'estoque', 3, 'porta-paletes e estantes de vários níveis'], [12, 'livros', 2, 'arquivos deslizantes'],
  ];

  /* ─────────────────────────── métodos de construção ─────────────────────────── */
  const METODOS = {
    tabuas: { nome: 'Tábuas pregadas (arca e armário de tábuas)', txt: 'O jeito mais antigo: tábuas largas pregadas ou cavilhadas umas nas outras, com ferragens de ferro reforçando os cantos. Simples, mas a madeira maciça incha e encolhe com a umidade e racha onde está presa.' },
    quadro: { nome: 'Quadro e painel (espiga e encaixe)', txt: 'Um QUADRO de réguas unidas por espiga e encaixe (a espiga de uma entra no furo da outra) segura PAINÉIS soltos num canal: o painel pode inchar e encolher sem rachar. Foi a grande técnica dos marceneiros do século XV ao XIX.' },
    rabo: { nome: 'Rabo de andorinha (gavetas e caixas)', txt: 'Os dentes em leque de uma peça se encaixam nos rasgos da outra: não soltam quando se puxa a gaveta, mesmo sem cola. Usado nas gavetas e nos cantos das caixas e arcas.' },
    sist32: { nome: 'Chapa no sistema 32 mm (MDF/aglomerado)', txt: 'Sem quadro: as laterais de chapa têm fileiras de furos de 5 mm a cada 32 mm, a 37 mm da borda. Cavilhas e minifix (o "came" que puxa um parafuso) unem as chapas; os mesmos furos recebem pinos de prateleira, dobradiças e corrediças. É o móvel de montar.' },
    chapa: { nome: 'Chapa de aço dobrada, solda a ponto e pintura', txt: 'A chapa (0,5 a 1,2 mm) é cortada, PUNCIONADA (furos, respiros), DOBRADA na dobradeira para criar abas que dão rigidez, unida por SOLDA A PONTO (dois eletrodos derretem um ponto pequeno) ou rebites e pintada a pó (pintura eletrostática curada no forno). As prateleiras apoiam em cremalheiras furadas.' },
    cantoneira: { nome: 'Cantoneira perfurada com parafusos', txt: 'As colunas são cantoneiras em L com furos a cada 5 cm (no app); as estantes de chapa dobrada são parafusadas no furo desejado, e diagonais (fitas) travam o conjunto contra o balanço. É a ideia da Dexion (1947): tudo se monta em qualquer altura com porca e parafuso.' },
  };
  function desenharMetodo(g, k, W, H, m, t) {
    const D = E3().D, cx = W / 2, cy = H / 2 + 10, sep = (1 - m) * 60;
    g.save(); g.lineWidth = 1.5; g.strokeStyle = '#e2e8f0';
    const madeira = (x, y, w, h, c) => { g.fillStyle = c || '#a16207'; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 6; i < h; i += 7) { g.beginPath(); g.moveTo(x + 2, y + i); g.bezierCurveTo(x + w * 0.3, y + i - 2, x + w * 0.6, y + i + 2, x + w - 2, y + i); g.stroke(); } g.strokeStyle = '#e2e8f0'; };
    if (k === 'tabuas') {
      for (let i = 0; i < 4; i++) madeira(cx - 160 + i * (60 + sep * 0.4), cy - 90, 58, 150);
      g.fillStyle = '#334155'; for (let i = 0; i < 4; i++) [cy - 80, cy + 50].forEach((y) => { g.beginPath(); g.arc(cx - 131 + i * (60 + sep * 0.4), y, 3, 0, 7); g.fill(); });
      g.fillStyle = '#57534e'; g.fillRect(cx - 168 - sep * 0.2, cy - 70, 340 + sep, 12); g.fillRect(cx - 168 - sep * 0.2, cy + 30, 340 + sep, 12);
      D.rot(g, 'tábuas lado a lado + travessas pregadas', cx, cy + 90, { cor: '#cbd5e1' });
    } else if (k === 'quadro') {
      const x0 = cx - 120, y0 = cy - 110;
      madeira(x0 - sep, y0, 30, 220, '#92400e'); madeira(x0 + 210 + sep, y0, 30, 220, '#92400e');
      madeira(x0 + 30, y0 - sep, 180, 28, '#b45309'); madeira(x0 + 30, y0 + 192 + sep, 180, 28, '#b45309');
      g.fillStyle = '#facc15'; [[x0 + 30 - sep * 0.5, y0 + 8 - sep * 0.5], [x0 + 196 + sep * 0.5, y0 + 8 - sep * 0.5], [x0 + 30 - sep * 0.5, y0 + 198 + sep * 0.5], [x0 + 196 + sep * 0.5, y0 + 198 + sep * 0.5]].forEach(([x, y]) => g.fillRect(x, y, 14, 12));
      madeira(x0 + 36, y0 + 34, 168, 152, '#d97706'); g.strokeStyle = '#78350f'; g.strokeRect(x0 + 52, y0 + 50, 136, 120); g.strokeStyle = '#e2e8f0';
      const ex = Math.sin(t * 1.5) * 4; D.seta(g, x0 + 120 - 84 - ex, y0 + 110, x0 + 120 - 100 - ex, y0 + 110, '#38bdf8'); D.seta(g, x0 + 120 + 84 + ex, y0 + 110, x0 + 120 + 100 + ex, y0 + 110, '#38bdf8');
      D.rot(g, 'espigas (amarelo) entram nos encaixes · o painel "respira" no canal (setas)', cx, cy + 130, { cor: '#cbd5e1' });
    } else if (k === 'rabo') {
      const y = cy - 60, n = 4, a = 22;
      g.fillStyle = '#b45309'; g.beginPath(); g.moveTo(cx - 150, y); for (let i = 0; i < n; i++) { const xx = cx - 150 + i * 70; g.lineTo(xx + 10, y); g.lineTo(xx + 10 - 8, y + a); g.lineTo(xx + 50 + 8, y + a); g.lineTo(xx + 50, y); } g.lineTo(cx + 140, y); g.lineTo(cx + 140, y - 70); g.lineTo(cx - 150, y - 70); g.closePath(); g.fill(); g.stroke();
      const yy = y + a + 6 + sep; g.fillStyle = '#d97706'; g.beginPath(); g.moveTo(cx - 150, yy + 70); g.lineTo(cx - 150, yy); for (let i = 0; i < n; i++) { const xx = cx - 150 + i * 70; g.lineTo(xx + 10 - 8 + 0, yy); g.lineTo(xx + 10, yy - a); g.lineTo(xx + 50, yy - a); g.lineTo(xx + 50 + 8, yy); } g.lineTo(cx + 140, yy); g.lineTo(cx + 140, yy + 70); g.closePath(); g.fill(); g.stroke();
      D.rot(g, 'os dentes em leque não deixam a gaveta abrir quando se puxa a frente', cx, cy + 130, { cor: '#cbd5e1' });
    } else if (k === 'sist32') {
      const x0 = cx - 170, y0 = cy - 120; g.fillStyle = '#d6c4a6'; g.fillRect(x0, y0, 120, 240); g.strokeRect(x0, y0, 120, 240);
      g.fillStyle = '#1c1917'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(x0 + 22, y0 + 12 + i * 16, 2.5, 0, 7); g.fill(); g.beginPath(); g.arc(x0 + 98, y0 + 12 + i * 16, 2.5, 0, 7); g.fill(); }
      D.regua(g, x0 + 30, y0 + 12, x0 + 30, y0 + 28, '32 mm', '#facc15'); D.regua(g, x0, y0 + 250, x0 + 22, y0 + 250, '37 mm', '#facc15');
      const yp = y0 + 12 + 8 * 16; g.fillStyle = '#e7d8b0'; g.fillRect(x0 + 130 + sep, yp - 10, 150, 10); g.strokeRect(x0 + 130 + sep, yp - 10, 150, 10);
      g.fillStyle = '#cbd5e1'; g.fillRect(x0 + 22 + sep * 0.6, yp - 2, 16, 4); g.fillRect(x0 + 98 + sep * 0.6, yp - 2, 16, 4);
      g.fillStyle = '#94a3b8'; g.beginPath(); g.arc(x0 + 200, y0 + 40, 14, 0, 7); g.fill(); g.strokeStyle = '#0f172a'; g.beginPath(); g.moveTo(x0 + 190, y0 + 40); g.lineTo(x0 + 210, y0 + 40); g.stroke(); g.strokeStyle = '#e2e8f0';
      D.rot(g, 'minifix', x0 + 200, y0 + 66, { cor: '#cbd5e1', tam: 11 }); D.rot(g, 'pinos de prateleira de 5 mm nos furos (32 mm de passo, 37 mm da borda)', cx, cy + 140, { cor: '#cbd5e1' });
    } else if (k === 'chapa') {
      /* perfil (corte) da chapa sendo dobrada: começa reta e vira um "U" com abas (a aba é que dá rigidez) */
      const L = Math.min(460, W * 0.6), fl = 70, th = Math.min(1, m * 1.5) * Math.PI / 2, x0 = cx - L / 2, y0 = cy + 10;
      const pts = [[x0 - Math.cos(th) * fl, y0 - Math.sin(th) * fl], [x0, y0], [x0 + L, y0], [x0 + L + Math.cos(th) * fl, y0 - Math.sin(th) * fl]];
      g.strokeStyle = '#94a3b8'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = '#e2e8f0';
      g.fillStyle = '#020617'; for (let i = 0; i < 7; i++) g.fillRect(x0 + 40 + i * (L - 80) / 6 - 9, y0 - 2, 18, 4);   /* respiros puncionados */
      if (th < Math.PI / 2 - 0.01) { [[x0, y0], [x0 + L, y0]].forEach(([x, y]) => { g.fillStyle = '#475569'; g.beginPath(); g.moveTo(x - 16, y + 40); g.lineTo(x + 16, y + 40); g.lineTo(x, y + 6); g.closePath(); g.fill(); }); D.rot(g, 'dobradeira (punção e matriz)', cx, y0 + 60, { cor: '#94a3b8', tam: 11 }); }
      if (m > 0.66) { const k2 = (m - 0.66) / 0.34, xs = x0 + L + 4; g.fillStyle = '#64748b'; g.fillRect(xs, y0 - fl, 8, fl); for (let i = 0; i < Math.ceil(k2 * 5); i++) { const yy = y0 - 10 - i * 13; g.fillStyle = '#f97316'; g.beginPath(); g.arc(xs + 2, yy, 4 + Math.sin(t * 25 + i) * 1.2, 0, 7); g.fill(); } D.rot(g, 'solda a ponto na peça vizinha', xs + 40, y0 - fl - 14, { cor: '#fdba74', al: 'left' }); }
      D.rot(g, m < 0.66 ? 'chapa cortada e puncionada (respiros), depois DOBRADA: as abas dão rigidez' : 'peças unidas por solda a ponto (ou rebites); depois, pintura a pó curada no forno', cx, cy + 120, { cor: '#cbd5e1' });
    } else {
      const x0 = cx - 140, y0 = cy - 130, hP = 250; g.fillStyle = '#94a3b8'; [x0, x0 + 260].forEach((x) => { g.fillRect(x, y0, 16, hP); g.fillStyle = '#0f172a'; for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(x + 8, y0 + 6 + i * 12.5, 2.4, 0, 7); g.fill(); } g.fillStyle = '#94a3b8'; });
      const yS = y0 + 6 + 12 * 12.5; g.fillStyle = '#cbd5e1'; g.fillRect(x0 + 16, yS - 4 - sep, 244, 8);
      g.fillStyle = '#facc15'; [x0 + 8, x0 + 268].forEach((x) => { g.beginPath(); g.arc(x, yS - sep * 0.3, 4, 0, 7); g.fill(); });
      g.strokeStyle = '#cbd5e1'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 + 8, y0 + 6 + 2 * 12.5); g.lineTo(x0 + 268, y0 + 6 + 10 * 12.5); g.stroke();
      D.rot(g, 'estante parafusada num furo · diagonal de furo a furo trava o balanço', cx, cy + 140, { cor: '#cbd5e1' });
    }
    g.restore();
  }

  /* ─────────────────────────── abrir ─────────────────────────── */
  const ABAS = [{ id: 'historia', rotulo: '📜 História' }, { id: 'usos', rotulo: '🧭 Utilidade nas épocas' }, { id: 'construcao', rotulo: '🔧 Métodos de construção' }, { id: 'furacao', rotulo: '🔩 Furação e fixadores' }, { id: 'metal3d', rotulo: '🧊 Armários de metal em 3D' }, { id: 'roteiro', rotulo: '▶ Roteiro' }];
  function abrir(opc) {
    const B = E3(); if (!B) { try { Utils.toast('Modo estudo indisponível nesta versão.'); } catch (e) { /* ignora */ } return null; }
    const o = opc || {};
    return B.janela({ titulo: '🔬 Armários — história, construção e os armários de metal', abas: ABAS, aba: o.aba || 'historia', voz: !!o.voz, velGlobal: true, aoTrocar: (id, api) => ({ historia: abaHistoria, usos: abaUsos, construcao: abaConstrucao, furacao: abaFuracao, metal3d: abaMetal3D, roteiro: abaRoteiro })[id](api, o) });
  }
  function abaHistoria(api, o, roteiro) {
    const B = E3(), D = B.D; let sel = o.marco || 0, hover = -1;
    const texto = () => { const m = MARCOS[sel]; api.texto('<b>' + m.rot + ' — ' + m.nome + '.</b> ' + m.txt + ' <i>Uso: ' + m.uso + '.</i>', m.nome + '. ' + m.txt); };
    const xs = (W) => MARCOS.map((_, i) => 40 + i * (W - 80) / (MARCOS.length - 1));
    B.tela2D(api, (g, W, H, t, dt, st) => {
      g.fillStyle = '#020617'; g.fillRect(0, 0, W, H); const X = xs(W), yL = H - 46; hover = st.mouse ? X.findIndex((xx) => Math.abs(xx - st.mouse[0]) < 14 && Math.abs(st.mouse[1] - yL) < 30) : -1;
      g.strokeStyle = '#475569'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, yL); g.lineTo(W - 20, yL); g.stroke();
      MARCOS.forEach((m, i) => { const on = i === sel, hv = i === hover; g.fillStyle = on ? '#facc15' : hv ? '#38bdf8' : '#94a3b8'; g.beginPath(); g.arc(X[i], yL, on ? 7 : 5, 0, 7); g.fill(); D.rot(g, m.rot, X[i], yL + (i % 2 ? 26 : 16), { tam: 10, cor: on ? '#facc15' : '#94a3b8' }); });
      const m = MARCOS[sel], ww = Math.min(260, W * 0.3), hh = Math.min(240, H - 120);
      desenhar(g, m.des, W * 0.28 - ww / 2, yL - 40, ww, hh, t);
      D.rot(g, m.nome, W * 0.28, 22, { tam: 16, peso: 'bold', cor: '#f8fafc' });
      D.quebrar(g, m.txt, W * 0.52, 44, W * 0.44, 19, { tam: 13, cor: '#cbd5e1' }); D.quebrar(g, 'Uso: ' + m.uso + '.', W * 0.52, H - 110, W * 0.44, 18, { tam: 12, cor: '#facc15' });
      D.rot(g, 'clique num marco · ← → trocam', W - 110, yL - 18, { tam: 10, cor: '#64748b' });
    }, { aoClicar: (x, y, st) => { const W = st.cv.clientWidth, X = xs(W); let b = -1, bd = 24; X.forEach((xx, i) => { if (Math.abs(xx - x) < bd) { bd = Math.abs(xx - x); b = i; } }); if (b >= 0) { sel = b; texto(); } }, aoArrastar: (x, y, st) => { const X = xs(st.cv.clientWidth); hover = X.findIndex((xx) => Math.abs(xx - x) < 14); } });
    const tecla = (e) => { if (e.key === 'ArrowRight') { sel = Math.min(MARCOS.length - 1, sel + 1); texto(); } else if (e.key === 'ArrowLeft') { sel = Math.max(0, sel - 1); texto(); } };
    api.el.addEventListener('keydown', tecla); api.limpezas.push(() => api.el.removeEventListener('keydown', tecla));
    if (!roteiro) B.controles(api, [['botao', '⏮', () => { sel = Math.max(0, sel - 1); texto(); }], ['botao', '⏭', () => { sel = Math.min(MARCOS.length - 1, sel + 1); texto(); }], ['botao', '🧊 ver os armários de metal em 3D', () => api.trocar('metal3d')]]);
    texto();
    return { ir: (i) => { sel = i; texto(); } };
  }
  function abaUsos(api) {
    const B = E3(), D = B.D; let hv = null;
    const geo = (W, H) => { const x0 = 170, y0 = 50, cw = (W - x0 - 20) / MARCOS.length, ch = (H - y0 - 30) / USOS.length; return { x0, y0, cw, ch }; };
    B.tela2D(api, (g, W, H, t, dt, st) => {
      g.fillStyle = '#020617'; g.fillRect(0, 0, W, H); const { x0, y0, cw, ch } = geo(W, H);
      if (st.mouse) { const i = Math.floor((st.mouse[0] - x0) / cw), j = Math.floor((st.mouse[1] - y0) / ch); hv = i >= 0 && i < MARCOS.length && j >= 0 && j < USOS.length ? [i, USOS[j][0]] : null; }
      USOS.forEach(([k, r], j) => { D.rot(g, r, x0 - 8, y0 + j * ch + ch / 2, { al: 'right', tam: 12, cor: '#cbd5e1' }); g.strokeStyle = '#1e293b'; g.beginPath(); g.moveTo(x0, y0 + j * ch); g.lineTo(W - 20, y0 + j * ch); g.stroke(); });
      MARCOS.forEach((m, i) => { g.save(); g.translate(x0 + i * cw + cw / 2, y0 - 6); g.rotate(-0.6); D.rot(g, m.rot, 0, 0, { al: 'left', tam: 10, cor: '#94a3b8' }); g.restore(); });
      USO_ERA.forEach(([i, k, n]) => { const j = USOS.findIndex((u) => u[0] === k), cx = x0 + i * cw + cw / 2, cy = y0 + j * ch + ch / 2, on = hv && hv[0] === i && hv[1] === k; g.fillStyle = on ? '#facc15' : ['', '#334155', '#0ea5e9', '#38bdf8'][n]; g.beginPath(); g.arc(cx, cy, 4 + n * 3, 0, 7); g.fill(); });
      if (hv) { const e = USO_ERA.find((x) => x[0] === hv[0] && x[1] === hv[1]); if (e) D.rot(g, MARCOS[e[0]].rot + ' · ' + USOS.find((u) => u[0] === e[1])[1] + ': ' + e[3], W / 2, H - 14, { tam: 13, cor: '#facc15', fundo: 'rgba(15,23,42,.9)' }); }
    }, { aoArrastar: (x, y, st) => { const { x0, y0, cw, ch } = geo(st.cv.clientWidth, st.cv.clientHeight), i = Math.floor((x - x0) / cw), j = Math.floor((y - y0) / ch); hv = i >= 0 && j >= 0 && j < USOS.length ? [i, USOS[j][0]] : null; } });
    api.texto('<b>O mesmo móvel, usos diferentes.</b> Passe o mouse nas bolinhas (maior = uso principal daquela época). O armário começou guardando livros e coisas sagradas, foi para a cozinha (comida com ventilação), virou vitrine de louça, depois guarda-roupa; com o aço passou a proteger documentos do fogo, trancar pertences (roupeiro) e organizar estoque em altura.');
  }
  function abaConstrucao(api, o) {
    const B = E3(); let k = o.metodo || 'chapa', m = 1, auto = true;
    const texto = () => api.texto('<b>' + METODOS[k].nome + '.</b> ' + METODOS[k].txt, METODOS[k].nome + '. ' + METODOS[k].txt);
    B.tela2D(api, (g, W, H, t) => { g.fillStyle = '#020617'; g.fillRect(0, 0, W, H); if (auto) m = (Math.sin(t * 0.8) + 1) / 2; desenharMetodo(g, k, W, H, m, t); B.D.rot(g, METODOS[k].nome, W / 2, 20, { tam: 15, peso: 'bold', cor: '#f8fafc' }); });
    const ct = B.controles(api, [['select', 'método', Object.keys(METODOS).map((x) => [x, METODOS[x].nome]), k, (v) => { k = v; texto(); }], ['range', 'montagem', 0, 1, 0.01, 1, (v) => { auto = false; m = +v; }], ['check', 'animar', true, (v) => { auto = v; }]]);
    void ct; texto();
  }
  function abaFuracao(api) {
    const B = E3(), D = B.D, E = EA(); if (!E) { api.texto('A furação do app não está nesta versão.'); return; }
    const sp = E.spec('real_metal2'), st0 = { furosQtd339: 49, estantesFuro339: [4, 18, 32, 48], furoForma339: 'circular', fixacao339: 'sextavado', diag: [{ fb: 5, tt: 17 }, { fb: 19, tt: 31 }, { fb: 33, tt: 47 }] };
    let arr = null;
    const layout = () => E.layoutAco(sp, st0);
    const geo = (W, H) => { const L = layout(), esc = (H - 60) / (L.N * E.PASSO_FURO), xF = W * 0.32, xT = W * 0.32 - Math.min(W * 0.24, sp.d * esc * 1.0), yB = H - 30; return { L, esc, xF, xT, yB, Y: (y) => yB - y * esc }; };
    B.tela2D(api, (g, W, H) => {
      g.fillStyle = '#020617'; g.fillRect(0, 0, W, H); const { L, esc, xF, xT, Y } = geo(W, H), F = E.FORMAS_FURO[st0.furoForma339], aba = 0.04 * esc;
      [xT, xF].forEach((x) => { g.fillStyle = '#94a3b8'; g.fillRect(x - aba / 2, Y(L.h), aba, L.h * esc); g.fillStyle = '#020617'; for (let n = 0; n < L.N; n++) { const y = Y(L.furoY(n)), fw = Math.max(1.5, F.w * esc / 2), fh = Math.max(1.5, F.h * esc / 2); g.beginPath(); if (st0.furoForma339 === 'quadrado' || st0.furoForma339 === 'retangular') g.rect(x - fw, y - fh, 2 * fw, 2 * fh); else g.ellipse(x, y, fw, fh, 0, 0, 7); g.fill(); } });
      L.prateleiras.forEach((yT, i) => { g.fillStyle = '#cbd5e1'; g.fillRect(xT, Y(yT), xF - xT, sp.esp * esc); g.fillStyle = '#facc15'; [xT, xF].forEach((x) => { g.beginPath(); g.arc(x, Y(L.furoY(L.furos[i])), 4, 0, 7); g.fill(); }); D.rot(g, (i + 1) + 'ª · furo ' + (L.furos[i] + 1), xF + 34, Y(yT) + 6, { tam: 11, al: 'left', cor: '#cbd5e1' }); });
      st0.diag.forEach((d) => { g.strokeStyle = '#38bdf8'; g.lineWidth = 3; g.beginPath(); g.moveTo(xF, Y(L.furoY(d.fb))); g.lineTo(xT, Y(L.furoY(d.tt))); g.stroke(); g.fillStyle = '#38bdf8'; [[xF, d.fb], [xT, d.tt]].forEach(([x, n]) => { g.beginPath(); g.arc(x, Y(L.furoY(n)), 5, 0, 7); g.fill(); }); });
      D.regua(g, xF + 18, Y(L.furoY(0)), xF + 18, Y(L.furoY(1)), '5 cm', '#facc15');
      /* zoom de um furo com o fixador */
      const zx = W * 0.72, zy = H * 0.42, zs = 2000, n0 = L.furos[1];
      g.fillStyle = '#0b1220'; g.fillRect(zx - 150, zy - 150, 300, 300); g.strokeStyle = '#334155'; g.strokeRect(zx - 150, zy - 150, 300, 300);
      g.fillStyle = '#94a3b8'; g.fillRect(zx - 0.04 * zs / 2, zy - 150, 0.04 * zs, 300);
      for (let dn = -1; dn <= 1; dn++) { const y = zy + dn * E.PASSO_FURO * zs, fw = F.w * zs / 2, fh = F.h * zs / 2; g.fillStyle = '#020617'; g.beginPath(); if (st0.furoForma339 === 'quadrado' || st0.furoForma339 === 'retangular') g.rect(zx - fw, y - fh, 2 * fw, 2 * fh); else if (st0.furoForma339 === 'oval') { g.moveTo(zx - fw, y - fh + fw); g.arc(zx, y - fh + fw, fw, Math.PI, 0); g.lineTo(zx + fw, y + fh - fw); g.arc(zx, y + fh - fw, fw, 0, Math.PI); g.closePath(); } else g.ellipse(zx, y, fw, fh, 0, 0, 7); g.fill(); }
      const fx = st0.fixacao339; g.save(); g.translate(zx, zy); g.fillStyle = 'rgba(2,6,23,.55)'; g.beginPath(); g.arc(2, 3, 27, 0, 7); g.fill();
      if (fx === 'sextavado' || fx === 'borboleta') { g.fillStyle = '#e2e8f0'; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; g.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); } g.closePath(); g.fill(); if (fx === 'borboleta') { g.fillRect(-48, -9, 26, 18); g.fillRect(22, -9, 26, 18); } }
      else { g.fillStyle = fx === 'rebite_pop' ? '#f8fafc' : '#e2e8f0'; g.beginPath(); g.arc(0, 0, fx === 'rebite_macico' ? 16 : 24, 0, 7); g.fill(); g.fillStyle = '#111827'; if (fx === 'philips') { g.fillRect(-12, -2, 24, 4); g.fillRect(-2, -12, 4, 24); } else if (fx === 'allen') { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); } g.fill(); } else if (fx === 'rebite_pop') { g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); } else if (fx === 'pino') { g.fillStyle = '#e2e8f0'; g.fillRect(-20, -6, 40, 6); } }
      g.restore(); g.strokeStyle = '#facc15'; g.lineWidth = 1; g.strokeRect(zx - 30, zy - 30, 60, 60); D.rot(g, 'furo ' + (n0 + 1) + ' com o fixador (amarelo) e os furos vizinhos (escala 2 px/mm)', zx, zy + 166, { tam: 11, cor: '#94a3b8' });
      D.rot(g, 'lado do armário: frente à direita, fundo à esquerda — arraste as bolinhas amarelas (estantes) e azuis (diagonais)', W / 2, 16, { tam: 12, cor: '#cbd5e1' });
    }, {
      aoArrastar: (x, y, st, ini) => {
        const { L, xF, xT, Y } = geo(st.cv.clientWidth, st.cv.clientHeight), furoDe = (yy) => Math.max(0, Math.min(L.N - 1, Math.round(((st.cv.clientHeight - 30 - yy) / ((st.cv.clientHeight - 60) / (L.N * E.PASSO_FURO))) / E.PASSO_FURO - 0.5)));
        if (ini) { arr = null; L.furos.forEach((n, i) => { [xT, xF].forEach((xx) => { if (Math.hypot(x - xx, y - Y(L.furoY(n))) < 9) arr = { k: 'e', i }; }); }); st0.diag.forEach((d, i) => { if (Math.hypot(x - xF, y - Y(L.furoY(d.fb))) < 9) arr = { k: 'fb', i }; if (Math.hypot(x - xT, y - Y(L.furoY(d.tt))) < 9) arr = { k: 'tt', i }; }); return; }
        if (!arr) return; const n = furoDe(y);
        if (arr.k === 'e') { const f = L.furos.slice(); f[arr.i] = n; st0.estantesFuro339 = f; } else st0.diag[arr.i][arr.k] = n;
        texto();
      },
    });
    const texto = () => { const L = layout(); api.texto('<b>Tudo fica num furo.</b> As hastes verticais têm ' + L.N + ' furos (um a cada 5 cm, o 1º a 2,5 cm do chão) = ' + String(Math.round(L.h * 100)).replace('.', ',') + ' cm de altura. O parafuso fica no meio da aba da estante, dentro do furo: <b>topo da estante = altura do furo + meia aba</b> (' + String(sp.esp * 50).replace('.', ',') + ' cm). Cada ponta de diagonal fica em outro furo; estante e diagonal no mesmo furo dividem um parafuso só. Furo: ' + E.FORMAS_FURO[st0.furoForma339].rot + ' · fixador: ' + E.FIXADORES[st0.fixacao339] + '.'); };
    B.controles(api, [['select', 'furo', Object.keys(E.FORMAS_FURO).map((k) => [k, E.FORMAS_FURO[k].rot]), st0.furoForma339, (v) => { st0.furoForma339 = v; texto(); }], ['select', 'fixador', Object.keys(E.FIXADORES).map((k) => [k, E.FIXADORES[k]]), st0.fixacao339, (v) => { st0.fixacao339 = v; texto(); }], ['range', 'furos por haste', 20, 60, 1, st0.furosQtd339, (v) => { st0.furosQtd339 = +v; st0.estantesFuro339 = st0.estantesFuro339.map((f) => Math.min(+v - 1, f)); texto(); }], ['botao', '🧊 ver em 3D', () => api.trocar('metal3d')]]);
    texto();
  }
  const MODELOS_METAL = [['real_metal2', 'Estante de aço 2 (barras cruzadas, 244 cm)'], ['real_metal1', 'Estante de aço 1 (6 estantes)'], ['real_metal3', 'Estante de aço 3 (5 estantes)'], ['aco2p', 'Armário de aço 2 portas'], ['aco_baixo', 'Armário baixo de aço'], ['vestiario8', 'Roupeiro de aço 8 portas']];
  async function abaMetal3D(api, o) {
    const B = E3(), E = EA(); let modelo = o.modelo || 'real_metal2';
    const campos = { furos335: true, parafusos335: true, furoForma339: 'circular', fixacao339: 'sextavado', diagonaisFundo335: false, abertos: { 'porta:0': true, 'porta:1': true, 'porta:4': true, 'porta:5': true } };
    const st = await B.cena3D(api, { tipo: 'armario', modelo, campos, afastar: 1.1, nomesOn: false });
    if (!api.vivo || !st || !st.montar) return;
    const fechado = () => !!(E && E.FECHADOS && E.FECHADOS[modelo]);
    const refazer = () => { st.orb.alvo = null; st.montar(campos, modelo); texto(); };
    const furoDePerto = () => {
      if (!st.raiz) return; const T = st.T, bx = new T.Box3().setFromObject(st.raiz), sz = bx.getSize(new T.Vector3());
      if (fechado()) { st.alvoTo = new T.Vector3(bx.min.x + 0.03, bx.min.y + sz.y * 0.55, bx.max.z - 0.08); st.dTo = 0.32; return; }
      const sp = E.spec(modelo), L = E.layoutAco(sp, campos), y = bx.min.y + L.furoY(L.furos[1]) * (sz.y / L.h);
      st.alvoTo = new T.Vector3(bx.max.x - 0.01, y, bx.max.z - 0.01); st.dTo = 0.22;
    };
    const texto = () => api.texto(fechado()
      ? '<b>' + MODELOS_METAL.find((m) => m[0] === modelo)[1] + '.</b> Chapa de aço dobrada; por dentro, 4 cremalheiras por vão com um furo a cada 5 cm: as prateleiras apoiam em pinos (ou parafusos/rebites) no furo escolhido — como no sistema 32 mm das chapas de madeira, mas em aço. Portas abertas para ver o interior.'
      : '<b>' + MODELOS_METAL.find((m) => m[0] === modelo)[1] + '.</b> Colunas de cantoneira com furos a cada 5 cm (vazados de verdade: dá para ver através), estantes de chapa dobrada parafusadas num furo e diagonais de furo a furo — a descendente direta da cantoneira perfurada de 1947. Use "ver um furo de perto" e troque a forma do furo e o fixador.');
    B.controles(api, [
      ['select', 'armário', MODELOS_METAL, modelo, (v) => { modelo = v; refazer(); }],
      ['select', 'furo', Object.keys(E.FORMAS_FURO).map((k) => [k, E.FORMAS_FURO[k].rot]), campos.furoForma339, (v) => { campos.furoForma339 = v; refazer(); }],
      ['select', 'fixador', Object.keys(E.FIXADORES).map((k) => [k, E.FIXADORES[k]]), campos.fixacao339, (v) => { campos.fixacao339 = v; refazer(); }],
      ['check', 'furos', true, (v) => { campos.furos335 = v ? true : false; refazer(); }],
      ['check', 'parafusos', true, (v) => { campos.parafusos335 = v ? true : false; refazer(); }],
      ['select', 'diagonais', [['', 'do modelo'], ['x', 'em X em todos os vãos'], ['sobe', '╱ em todos'], ['nenhuma', 'nenhuma']], '', (v) => { campos.diagonais335 = v ? [v, v, v, v, v, v] : undefined; if (!v) delete campos.diagonais335; refazer(); }],
      ['botao', '🔍 ver um furo de perto', furoDePerto], ['botao', '⤢ visão geral', () => st.geral()],
      ['botao', '🎞️ fixadores um a um', () => { const ks = Object.keys(E.FIXADORES); let i = 0; const passo = () => { if (!api.vivo || api.aba !== 'metal3d' || i >= ks.length) return; campos.fixacao339 = ks[i++]; st.montar(campos, modelo); furoDePerto(); api.texto('<b>' + E.FIXADORES[campos.fixacao339] + '</b>'); setTimeout(passo, 2200); }; passo(); }],
    ]);
    B.controles3D(api, st, {});
    texto(); setTimeout(furoDePerto, 900);
  }
  function abaRoteiro(api, o) {
    const h = abaHistoria(api, Object.assign({}, o, { marco: 0 }), true); let i = 0;   /* [375ª I] roteiro que pausa e continua (js/roteiro-pausavel-375.js) */
    const barra = Roteiro375.barraEm(api.el, api, () => api.trocar('metal3d'));
    const passo = () => { if (!api.vivo || api.aba !== 'roteiro') return; h.ir(i); const m = MARCOS[i]; const dur = E3().falar(m.nome + '. ' + m.txt, { voz: api.voz() }).dur; i++; barra.dizer(i, MARCOS.length, m.nome); const ms = Math.max(6000, dur * 1000 + 600);
      Roteiro375.agendar(api, i < MARCOS.length ? passo : () => { if (api.vivo && api.aba === 'roteiro') api.trocar('metal3d'); }, ms); };
    api.limpezas.push(() => barra.tirar()); E3().controles(api, [['span', 'Roteiro: ' + MARCOS.length + ' marcos, da arca ao porta-paletes; no fim abre os armários de metal em 3D.']]);
    passo();
  }

  /* documentação: itens do modo estudo do armário */
  function docs() {
    if (!window.Estudo320) return false;
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    window.ObjDocsEstudos.armario = [
      { rotulo: '📜 História dos armários', abrir: () => abrir({ aba: 'historia' }) },
      { rotulo: '🧭 Utilidade ao longo das épocas', abrir: () => abrir({ aba: 'usos' }) },
      { rotulo: '🔧 Métodos de construção', abrir: () => abrir({ aba: 'construcao' }) },
      { rotulo: '🔩 Furação e fixadores (armários de metal)', abrir: () => abrir({ aba: 'furacao' }) },
      { rotulo: '🧊 Armários de metal em 3D', abrir: () => abrir({ aba: 'metal3d' }) },
      { rotulo: '▶ Roteiro guiado', roteiro: true, titulo: 'Da arca ao porta-paletes', abrir: (o2) => abrir({ aba: 'roteiro', voz: !!(o2 && o2.voz) }) },
    ];
    return true;
  }
  if (!docs()) { const t = setInterval(() => { if (docs()) clearInterval(t); }, 600); setTimeout(() => clearInterval(t), 20000); }
  window.EstudoArmarios339 = { abrir, MARCOS, USOS, USO_ERA, METODOS };
})();
