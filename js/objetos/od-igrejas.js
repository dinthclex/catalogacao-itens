/* =====================================================================================================================
 * js/objetos/od-igrejas.js — [237ª rodada, 13/10/2026] IGREJAS (window.ODIgrejas).
 *
 * Pedido: "Deve haver a igreja, com vitrais, assentos, capela, chão característico, escadarias, torres e arquitetura características. Sons
 * do ambiente e uma bíblia logo a frente de todos os assentos. De tempos em tempos, ouve-se uma voz dizendo 'Está escrito: ' e, logo em
 * seguida, cita-se um versículo bíblico na versão ARC [...] e na versão NTLH" + prompt-IA: "vitrais coloridos (com materiais transparentes e
 * refrativos que respondem à posição do Sol), assentos em série (bancos), capela e chão de pedra texturizado. [...] À frente de cada assento,
 * insira um objeto Bíblia (BookEntity). A cada intervalo de tempo parametrizável, o sistema de som ambiente da igreja deve disparar um sinal
 * de voz [...] Se a flag de performance bloquear a visão interna ou a câmera estiver longe, congele as citações de voz e descarregue o
 * interior da igreja executando .dispose()." Pesquisa: §50.
 *
 * TIPOS (cada um um objeto à parte):
 *   igreja-romanica   basílica românica (séc. XI–XII): paredes grossas, três naves com arcadas de arco PLENO sobre pilares, abóbada de
 *                     BERÇO, janelas pequenas, abside semicircular com meia cúpula, torre-campanário lateral com janelas geminadas,
 *                     portal com arquivoltas, piso de lajes de pedra.
 *   igreja-gotica     catedral gótica (séc. XII–XV): planta em cruz latina com transepto, nave alta com arcos OGIVAIS, abóbada de NERVURAS,
 *                     clerestório com vitrais altos, ROSÁCEA na fachada, duas torres com flechas, contrafortes e ARCOBOTANTES, abside
 *                     poligonal, piso de mármore em XADREZ.
 *   igreja-barroca    barroca colonial mineira (séc. XVIII): nave única, capela-mor mais estreita, duas torres com coruchéus bulbosos,
 *                     frontão curvo com volutas e portada em pedra-sabão, retábulo-mor em TALHA DOURADA, retábulos laterais, dois púlpitos,
 *                     forro pintado em perspectiva, piso de TABUADO com campas numeradas, adro alto com escadaria e cruzeiro.
 *   igreja-bizantina  ortodoxa/bizantina: planta em CRUZ GREGA, CÚPULA central sobre tambor com janelas e quatro cupulinhas, ICONÓSTASE
 *                     (parede de ícones com as Portas Reais), mosaicos dourados, piso em opus sectile, bancos junto às paredes (stasidia).
 *   igreja-moderna    modernista (anos 1940–60): ABÓBADAS PARABÓLICAS de concreto em sequência, painel de azulejos azul e branco,
 *                     campanário separado em tronco de pirâmide ligado por marquise, vitrais em faixas verticais, piso de granilite.
 *   templo-evangelico templo protestante/evangélico: auditório com PALCO, púlpito, BATISTÉRIO (tanque com água), coral, instrumentos e
 *                     caixas de som; cadeiras estofadas em série; cruz vazia; vitrais geométricos; piso de porcelanato.
 *   capela-rural      capela rural colonial: nave única pequena, frontão triangular, ESPADANA (parede sineira) com sino, piso de ladrilho
 *                     hidráulico, cruzeiro no adro.
 * EM TODAS: escadaria do adro, piso característico, vitrais (CanvasTexture com chumbo; vidro físico com refração quando "Vidros" =
 *   físico) cujo brilho segue o Sol (face voltada para o Sol acende) e que projetam manchas coloridas no chão na direção da luz; bancos ou
 *   cadeiras em série (InstancedMesh) com uma BÍBLIA (BookEntity, InstancedMesh) à frente de cada assento — E perto de uma Bíblia abre o
 *   leitor; E perto de um banco senta; CAPELA lateral (capela do Santíssimo, parecclesion ou sala de oração) com altar próprio; coro alto
 *   com escada e órgão (românica, gótica, barroca); som ambiente (órgão, coro em uníssono ou teclado, com reverberação da nave) e a VOZ
 *   ("Está escrito: …") no intervalo escolhido no painel; sinos do Ângelus às 18 h nas católicas.
 * TEXTOS BÍBLICOS: as traduções ARC e NTLH são da Sociedade Bíblica do Brasil (protegidas por direito autoral) — o app traz só as
 *   referências e paráfrases próprias; a pessoa pode colar/importar os textos das duas versões (painel "📖 Versículos" — gravados nas
 *   configurações, 'igrejaVersiculos') e cada referência tem links para a página da ARC e da NTLH em bibliaonline.com.br (fonte indicada
 *   pelo usuário) e em bible.com. A voz lê o texto colado; sem ele, lê a paráfrase e avisa que é paráfrase.
 * JavaScript global puro (classes ES6); sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.ODCivico) return;
  const OD = window.ObjDet, C = window.ODCivico, TAU = Math.PI * 2, cl = C.cl;

  /* ═════════════════════════════ versículos (referência + paráfrase própria) ═════════════════════════════ */
  const VERS = [
    ['jo', 3, 16, 'João 3:16', 'Por amor ao mundo, Deus deu o seu Filho único; quem crê nele não se perde e recebe a vida eterna.'],
    ['sl', 23, 1, 'Salmos 23:1', 'O Senhor cuida de mim como um pastor; nada me faltará.'],
    ['pv', 3, 5, 'Provérbios 3:5', 'Confie no Senhor de todo o coração e não se apoie só no que você mesmo entende.'],
    ['is', 41, 10, 'Isaías 41:10', 'Não tenha medo, porque Deus está com você; ele o fortalece, ajuda e sustenta.'],
    ['mt', 11, 28, 'Mateus 11:28', 'Jesus convida os cansados e sobrecarregados a virem a ele, e promete descanso.'],
    ['fp', 4, 13, 'Filipenses 4:13', 'Tudo posso enfrentar com a força que Cristo me dá.'],
    ['rm', 8, 28, 'Romanos 8:28', 'Para os que amam a Deus, todas as coisas cooperam para o bem.'],
    ['1co', 13, 4, '1 Coríntios 13:4', 'O amor é paciente e bondoso; não tem inveja, não se vangloria, não se orgulha.'],
    ['sl', 119, 105, 'Salmos 119:105', 'A palavra de Deus é lâmpada para os meus pés e luz para o meu caminho.'],
    ['mt', 5, 9, 'Mateus 5:9', 'Felizes os que promovem a paz, porque serão chamados filhos de Deus.'],
    ['jo', 14, 6, 'João 14:6', 'Jesus diz que ele é o caminho, a verdade e a vida; ninguém chega ao Pai senão por meio dele.'],
    ['js', 1, 9, 'Josué 1:9', 'Seja forte e corajoso; não se apavore, pois o Senhor estará com você por onde for.'],
    ['mt', 6, 33, 'Mateus 6:33', 'Busque em primeiro lugar o Reino de Deus e a sua justiça, e o restante virá por acréscimo.'],
    ['sl', 46, 1, 'Salmos 46:1', 'Deus é o nosso refúgio e a nossa força, socorro sempre presente na angústia.'],
    ['gl', 5, 22, 'Gálatas 5:22', 'O fruto do Espírito é amor, alegria, paz, paciência, amabilidade, bondade, fidelidade, mansidão e domínio próprio.'],
    ['mq', 6, 8, 'Miqueias 6:8', 'O Senhor pede que pratiquemos a justiça, amemos a misericórdia e andemos humildemente com Deus.'],
    ['1jo', 4, 8, '1 João 4:8', 'Quem não ama não conhece a Deus, porque Deus é amor.'],
    ['ec', 3, 1, 'Eclesiastes 3:1', 'Há um tempo certo para cada coisa debaixo do céu.'],
  ];
  const BIBLECOM = { jo: 'JHN', sl: 'PSA', pv: 'PRO', is: 'ISA', mt: 'MAT', fp: 'PHP', rm: 'ROM', '1co': '1CO', js: 'JOS', gl: 'GAL', mq: 'MIC', '1jo': '1JN', ec: 'ECC' };
  const linkBO = (v, ver) => 'https://www.bibliaonline.com.br/' + ver + '/' + v[0] + '/' + v[1] + '/' + v[2];
  const linkBC = (v, ver) => 'https://www.bible.com/pt/bible/' + (ver === 'arc' ? 212 : 211) + '/' + BIBLECOM[v[0]] + '.' + v[1] + '.' + v[2] + '.' + ver.toUpperCase();
  let _textos = {}; (function carregar() { try { if (window.DB && DB.getSetting) DB.getSetting('igrejaVersiculos', {}).then((v) => { _textos = v || {}; }).catch(() => {}); else setTimeout(carregar, 800); } catch (e) { /* ignora */ } })();
  const chaveV = (v) => v[0] + '.' + v[1] + '.' + v[2];
  function salvarTextos() { try { if (window.DB && DB.setSetting) DB.setSetting('igrejaVersiculos', _textos); } catch (e) { /* ignora */ } }

  /* ═════════════════════════════ tipos ═════════════════════════════ */
  const TIPOS = {
    'igreja-romanica': { rot: 'Igreja românica (três naves, abóbada de berço, torre lateral)', W: 30, D: 44, B: 17, naveW: 8, Hn: 13, Ha: 7, naves: 3, ab: 'semi', abD: 4.2, abobada: 'berco', arco: 'pleno', jan: 5, janH: 1.8, janW: 0.8, piso: 'lajes', coro: true, capela: 'esq', torres: 'lateral', y0: 0.6, adroD: 3, cor: 0xc8b89a, cor2: 0x9c8a6c, telha: 0x8b4a2b, vitral: 'ambar', amb: 'orgao', tr: 4.5, sinos: true, assento: 'banco',
      info: 'Paredes grossas com poucas aberturas (o peso da abóbada de berço exige), arcos de meia-volta, abside semicircular voltada para o nascente, torre-campanário separada do corpo.' },
    'igreja-gotica': { rot: 'Catedral gótica (cruz latina, arcos ogivais, abóbada de nervuras, rosácea)', W: 42, D: 66, B: 26, naveW: 11, Hn: 22, Ha: 10, naves: 3, ab: 'poli', abD: 7, transepto: 7, abobada: 'nervuras', arco: 'ogival', jan: 7, janH: 6, janW: 1.8, piso: 'xadrez', coro: true, capela: 'dir', torres: 'gemeas', y0: 0.75, adroD: 4, cor: 0xd9d2c3, cor2: 0xb8ad97, telha: 0x4b5563, vitral: 'gotico', amb: 'orgao', tr: 7, sinos: true, assento: 'banco',
      info: 'O arco ogival e a abóbada de nervuras concentram o empuxo em pontos; os arcobotantes o levam aos contrafortes externos — as paredes viram esqueleto e se abrem em vitrais altos.' },
    'igreja-barroca': { rot: 'Igreja barroca colonial mineira (talha dourada, torres com coruchéus)', W: 22, D: 42, B: 16, naveW: 16, Hn: 11, Ha: 11, naves: 1, ab: 'reta', abD: 9, abobada: 'plano', arco: 'pleno', jan: 3, janH: 2.4, janW: 1.3, piso: 'tabuado', coro: true, capela: 'esq', torres: 'barrocas', y0: 1.2, adroD: 5, cor: 0xf5f1e6, cor2: 0x8d7b5b, telha: 0xa0522d, vitral: 'barroco', amb: 'orgao', tr: 3.2, sinos: true, assento: 'banco',
      info: 'Fachada de cal com cunhais e portada em pedra-sabão, frontão de volutas, torres com coruchéus; por dentro a talha dourada do retábulo-mor e o forro pintado em perspectiva; mortos sepultados sob o tabuado (campas numeradas).' },
    'igreja-bizantina': { rot: 'Igreja bizantina/ortodoxa (cruz grega, cúpula, iconóstase)', W: 26, D: 30, B: 22, naveW: 9, Hn: 12, Ha: 9, naves: 0, ab: 'semi', abD: 3.5, abobada: 'cupula', arco: 'pleno', jan: 3, janH: 2.2, janW: 0.9, piso: 'opus', coro: false, capela: 'esq', torres: 'cupulas', y0: 0.6, adroD: 3, cor: 0xe7d3b0, cor2: 0xb5523b, telha: 0x8a9a5b, vitral: 'bizantino', amb: 'coro', tr: 5, sinos: false, assento: 'stasidia',
      info: 'Planta centralizada em cruz grega sob uma cúpula apoiada em pendentes; a iconóstase separa a nave do santuário (Portas Reais ao centro); tradicionalmente os fiéis ficam de pé, com assentos junto às paredes.' },
    'igreja-moderna': { rot: 'Igreja modernista (abóbadas parabólicas, azulejos, campanário separado)', W: 30, D: 36, B: 18, naveW: 18, Hn: 12, Ha: 12, naves: 1, ab: null, abD: 8.8, abobada: 'parabolica', arco: 'pleno', jan: 4, janH: 7, janW: 0.6, piso: 'granilite', coro: false, capela: 'dir', torres: 'separado', y0: 0.45, adroD: 3, cor: 0xf3f4f6, cor2: 0x1e40af, telha: 0xe5e7eb, vitral: 'moderno', amb: 'orgao', tr: 3.5, sinos: true, assento: 'banco',
      info: 'A casca de concreto em parábola é parede e cobertura ao mesmo tempo; painel de azulejos na fachada posterior; campanário em tronco de pirâmide ligado à nave por uma marquise.' },
    'templo-evangelico': { rot: 'Templo evangélico (auditório, palco, batistério, cadeiras em série)', W: 26, D: 38, B: 24, naveW: 24, Hn: 9, Ha: 9, naves: 1, ab: null, abD: 0, abobada: 'plano', arco: 'reto', jan: 4, janH: 3, janW: 1.4, piso: 'porcelanato', coro: false, capela: 'dir', torres: 'cruz', y0: 0.45, adroD: 3, cor: 0xf8fafc, cor2: 0x334155, telha: 0x9ca3af, vitral: 'geometrico', amb: 'teclado', tr: 1.8, sinos: false, assento: 'cadeira',
      info: 'Espaço de auditório voltado para o púlpito e a pregação; batistério de imersão atrás do palco, coral e instrumentos; sem imagens, com a cruz vazia.' },
    'capela-rural': { rot: 'Capela rural colonial (espadana, frontão triangular, cruzeiro)', W: 11, D: 20, B: 8, naveW: 8, Hn: 6, Ha: 6, naves: 1, ab: 'reta', abD: 3.5, abobada: 'plano', arco: 'pleno', jan: 2, janH: 1.4, janW: 0.8, piso: 'ladrilho', coro: false, capela: null, torres: 'espadana', y0: 0.45, adroD: 3, cor: 0xfbfaf5, cor2: 0x2f6f4f, telha: 0xa0522d, vitral: 'rural', amb: 'orgao', tr: 1.6, sinos: true, assento: 'banco',
      info: 'Nave única com frontão triangular e a espadana (parede sineira) sobre a fachada; cruzeiro de madeira no adro; caiada com barrado e esquadrias coloridas.' },
  };
  /** layout comum: z da fachada (zF), do fundo do corpo (z0), baias, posições das janelas e dos assentos */
  function LAY(tipo, W, D) {
    const t = TIPOS[tipo], esc = Math.min(W / t.W, D / t.D), B = t.B * (W / t.W), Dd = D, zF = Dd / 2 - t.adroD, z0 = -Dd / 2 + (t.abD || 0) + 0.2, nb = t.jan, lb = (zF - z0) / nb;
    const nave = { x0: -t.naveW * (W / t.W) / 2, x1: t.naveW * (W / t.W) / 2 }, corW = t.naves === 3 ? (B - (nave.x1 - nave.x0)) / 2 : 0;
    const presb = { z0, z1: z0 + (t.ab === 'reta' ? 0 : 4) }, zCoro = t.coro ? zF - 4.5 : zF;
    return { t, W, D, B, zF, z0, nb, lb, nave, corW, y0: t.y0, Hn: t.Hn * Math.max(0.6, esc), Ha: t.Ha * Math.max(0.6, esc), presb, zCoro, esc };
  }

  /* ═════════════════════════════ texturas ═════════════════════════════ */
  const PAL = { ambar: ['#b45309', '#d97706', '#facc15', '#65a30d', '#7c2d12'], gotico: ['#1e3a8a', '#b91c1c', '#1d4ed8', '#7e22ce', '#ca8a04', '#15803d'], barroco: ['#fef3c7', '#fde68a', '#e5e7eb', '#bfdbfe'], bizantino: ['#1e40af', '#ca8a04', '#b91c1c', '#0f766e'], moderno: ['#2563eb', '#f59e0b', '#dc2626', '#10b981', '#7c3aed', '#f8fafc'], geometrico: ['#0ea5e9', '#22c55e', '#eab308', '#f97316', '#a855f7'], rural: ['#60a5fa', '#f87171', '#fbbf24', '#86efac'] };
  function texVitral(T, estilo) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d'), p = PAL[estilo] || PAL.gotico; let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    g.fillStyle = '#111'; g.fillRect(0, 0, 128, 256);
    if (estilo === 'moderno' || estilo === 'geometrico') { for (let y = 0; y < 256; y += 32) for (let x = 0; x < 128; x += 32) { g.fillStyle = p[Math.floor(rnd() * p.length)]; g.fillRect(x + 3, y + 3, 26 + (rnd() < 0.3 ? 32 : 0), 26); } }
    else { for (let y = 0; y < 256; y += 22) for (let x = 0; x < 128; x += 22) { g.fillStyle = p[Math.floor(rnd() * p.length)]; g.beginPath(); g.moveTo(x + 11, y + 2); g.lineTo(x + 20, y + 11); g.lineTo(x + 11, y + 20); g.lineTo(x + 2, y + 11); g.fill(); g.fillStyle = p[Math.floor(rnd() * p.length)]; g.fillRect(x + 8, y + 8, 6, 6); }
      g.fillStyle = estilo === 'barroco' ? '#fff7d6' : p[0]; g.beginPath(); g.arc(64, 90, 34, 0, TAU); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 5; g.stroke(); g.fillStyle = estilo === 'barroco' ? '#e5c76b' : '#fef08a'; g.beginPath(); g.arc(64, 90, 14, 0, TAU); g.fill(); }
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; for (let y = 0; y <= 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
    const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; return tx;
  }
  function texRosacea(T) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), c = 128, p = PAL.gotico; g.fillStyle = '#111'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + k * 0.26, r = 30 + k * 32; g.fillStyle = p[(i + k) % p.length]; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 13 + k * 3, 0, TAU); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 3; g.stroke(); }
    g.fillStyle = '#facc15'; g.beginPath(); g.arc(c, c, 20, 0, TAU); g.fill(); const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; return tx;
  }
  const PISO = {
    lajes: (g, w, h) => { g.fillStyle = '#8f877c'; g.fillRect(0, 0, w, h); let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let y = 0; y < h; y += 42) { let x = -r() * 40; while (x < w) { const lw = 30 + r() * 50; g.fillStyle = 'rgb(' + (130 + r() * 30 | 0) + ',' + (122 + r() * 28 | 0) + ',' + (110 + r() * 24 | 0) + ')'; g.fillRect(x + 2, y + 2, lw - 4, 38); x += lw; } } },
    xadrez: (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = ((x + y) / 32) % 2 ? '#1c1917' : '#f5f5f4'; g.fillRect(x, y, 32, 32); } },
    tabuado: (g, w, h) => { g.fillStyle = '#7c4a24'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 21) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 2, h); } for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 2); } g.fillStyle = 'rgba(255,240,200,.75)'; g.font = 'bold 18px Georgia'; for (let k = 0; k < 4; k++) g.fillText(String(k + 1 + Math.floor(Math.random() * 40)), 20 + (k % 2) * 120, 50 + Math.floor(k / 2) * 128); },
    opus: (g, w, h) => { g.fillStyle = '#e7e5e4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = '#7f1d1d'; g.beginPath(); g.arc(x + 32, y + 32, 22, 0, TAU); g.fill(); g.fillStyle = '#14532d'; g.beginPath(); g.moveTo(x + 32, y + 14); g.lineTo(x + 50, y + 32); g.lineTo(x + 32, y + 50); g.lineTo(x + 14, y + 32); g.fill(); g.fillStyle = '#d6b36a'; g.beginPath(); g.arc(x + 32, y + 32, 6, 0, TAU); g.fill(); g.strokeStyle = '#a8a29e'; g.strokeRect(x, y, 64, 64); } },
    granilite: (g, w, h) => { g.fillStyle = '#d6d3d1'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { g.fillStyle = ['#78716c', '#fafaf9', '#57534e', '#a8a29e'][i % 4]; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); } g.fillStyle = '#a16207'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 2); },
    porcelanato: (g, w, h) => { g.fillStyle = '#e7e5e4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } },
    ladrilho: (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = '#f5f5dc'; g.fillRect(x, y, 32, 32); g.fillStyle = '#9a3412'; g.beginPath(); g.moveTo(x + 16, y + 2); g.lineTo(x + 30, y + 16); g.lineTo(x + 16, y + 30); g.lineTo(x + 2, y + 16); g.fill(); g.fillStyle = '#1e3a8a'; g.beginPath(); g.arc(x + 16, y + 16, 5, 0, TAU); g.fill(); } },
  };
  function matPiso(K, tipo, w, d) { const m = K.textura('igr:piso:' + tipo, PISO[tipo] || PISO.lajes, 256, 256, { roughness: tipo === 'xadrez' || tipo === 'granilite' || tipo === 'porcelanato' ? 0.25 : 0.8 }); return m; }
  function planoRep(T, w, h, ru, rv) { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); return g; }

  /* ═════════════════════════════ paredes com vitrais ═════════════════════════════ */
  /** Parede reta de (x1,z1) a (x2,z2), de ya a yb, com aberturas [{ pos, w, peit, h, arco }] — vitral (vidro em arco) + preenchimento do arco. */
  function paredeVitrais(P, K, mat, matV, x1, z1, x2, z2, ya, yb, esp, aberturas, vitrais) {
    const T = P.T, dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, ry = -Math.atan2(dz, dx);
    const peca = (a, b, y0, y1) => { if (b - a < 0.02 || y1 - y0 < 0.02) return; const m = (a + b) / 2; P.caixa(b - a, y1 - y0, esp, x1 + ux * m, (y0 + y1) / 2, z1 + uz * m, mat, { ry }); };
    let s = 0; (aberturas || []).slice().sort((a, b) => a.pos - b.pos).forEach((ab) => {
      const a = ab.pos - ab.w / 2, b = ab.pos + ab.w / 2, y0 = ya + ab.peit, y1 = y0 + ab.h; peca(s, a, ya, yb); peca(a, b, ya, y0); peca(a, b, y1, yb); s = b;
      const cx = x1 + ux * ab.pos, cz = z1 + uz * ab.pos;
      if (ab.porta) return;
      if (ab.arco && ab.arco !== 'reto') { const sh = C.arcoShape(T, ab.w, ab.h, ab.arco), gV = new T.ShapeGeometry(sh, 10); normUV(gV, ab.w, ab.h); const vm = new T.Mesh(gV, matV); vm.position.set(cx, y0, cz); vm.rotation.y = ry; vitrais.push({ m: vm, n: [-uz, ux], w: ab.w, h: ab.h, y: y0 }); const fil = new T.Shape(); fil.moveTo(-ab.w / 2, 0); fil.lineTo(ab.w / 2, 0); fil.lineTo(ab.w / 2, ab.h); fil.lineTo(-ab.w / 2, ab.h); fil.lineTo(-ab.w / 2, 0); fil.holes.push(new T.Path(sh.getPoints(12))); const gF = new T.ExtrudeGeometry(fil, { depth: esp, bevelEnabled: false, curveSegments: 10 }); gF.translate(0, 0, -esp / 2); P.add(gF, mat, cx, y0, cz, { ry }); }
      else { const gV = new T.PlaneGeometry(ab.w, ab.h), vm = new T.Mesh(gV, matV); vm.position.set(cx, y0 + ab.h / 2, cz); vm.rotation.y = ry; vitrais.push({ m: vm, n: [-uz, ux], w: ab.w, h: ab.h, y: y0 }); }
    });
    peca(s, len, ya, yb);
  }
  function normUV(g, w, h) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); uv.needsUpdate = true; }
  function matVitral(T, eng, estilo) {
    const tx = texVitral(T, estilo), fis = eng && eng._config && eng._config.vidroJanela3D === 'fisico';
    const m = fis ? new T.MeshPhysicalMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.15, roughness: 0.15, metalness: 0, transmission: 0.55, ior: 1.52, thickness: 0.01, transparent: true, opacity: 0.92, side: T.DoubleSide })
      : new T.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.15, roughness: 0.3, transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false });
    return m;
  }

  /* ═════════════════════════════ exterior ═════════════════════════════ */
  const _vivos = new Map();   /* id do objeto → materiais/vitrais criados no build (entregues ao runtime no depois) */
  function exterior(P, c, tipo) {
    const K = c.K, T = P.T, Lo = LAY(tipo, c.W, c.D), t = Lo.t, y0 = Lo.y0, B = Lo.B, zF = Lo.zF, z0 = Lo.z0, Hn = Lo.Hn, Ha = Lo.Ha, nv = Lo.nave;
    const m = K.pintado(t.cor), m2 = K.pintado(t.cor2), telha = K.pintado(t.telha), pedra = K.pintado(0x9ca3af), ouro = K.metal(0xd4af37, 0.3), esp = tipo === 'igreja-romanica' ? 1.0 : tipo === 'igreja-gotica' ? 0.8 : 0.5;
    const mv = matVitral(T, c.engine, t.vitral), vit = [], soltos = []; const vsalvo = { mats: [mv], vitrais: vit, sinos: [] };
    /* adro, escadaria e plataforma */
    P.caixa(B + 2, y0, Lo.D - t.adroD + 0.5, 0, y0 / 2, (zF + (-Lo.D / 2)) / 2 + 0.25, m2);
    C.escada(P, pedra, null, 0, zF + t.adroD / 2 + 0.2, Math.min(B, 12), t.adroD - 0.4, 0, y0, 'z', -1, false);
    /* piso interno */
    P.add(planoRep(T, B - 2 * esp, zF - z0, (B - 2 * esp) / 3, (zF - z0) / 3), matPiso(K, t.piso), 0, y0 + 0.01, (zF + z0) / 2, { rx: -Math.PI / 2 });
    const ab = (n, h, w, peit, arco) => Array.from({ length: n }, (_, i) => ({ pos: (i + 0.5) * (zF - z0) / n, w, h, peit, arco }));
    if (t.abobada === 'parabolica') moderna(P, c, Lo, m, m2, mv, vit, soltos, vsalvo);
    else if (t.abobada === 'cupula') bizantina(P, c, Lo, m, m2, mv, vit, vsalvo);
    else {
      /* paredes laterais (com vitrais) */
      const hL = t.naves === 3 ? Ha : Hn, aberL = ab(Lo.nb, t.janH, t.janW, t.naves === 3 ? hL * 0.35 : hL * 0.42, t.arco === 'reto' ? 'reto' : t.arco);
      if (t.capela) { const k = 1, ix = t.capela === 'esq' ? -1 : 1; vsalvo.capela = { lado: ix, z: z0 + (k + 0.5) * Lo.lb, w: Math.min(Lo.lb * 0.8, 6) }; }
      [-1, 1].forEach((sx) => {
        const x = sx * (B / 2 - esp / 2), abs = aberL.slice(); if (vsalvo.capela && vsalvo.capela.lado === sx) { const i = 1; abs[i] = { pos: abs[i].pos, w: vsalvo.capela.w, h: Math.min(hL - 1, 4.5), peit: 0, arco: t.arco === 'ogival' ? 'ogival' : 'pleno', porta: true }; }
        paredeVitrais(P, K, m, mv, x, sx > 0 ? z0 : zF, x, sx > 0 ? zF : z0, y0, y0 + hL, esp, sx > 0 ? abs : abs.map((a) => Object.assign({}, a, { pos: (zF - z0) - a.pos })), vit);
      });
      if (t.naves === 3) {
        /* arcadas e clerestório */
        const nb = Lo.nb; [-1, 1].forEach((sx) => { const x = sx * nv.x1; for (let i = 0; i <= nb; i++) { const z = z0 + i * Lo.lb; P.caixa(tipo === 'igreja-romanica' ? 1.1 : 0.8, Ha, tipo === 'igreja-romanica' ? 1.1 : 0.8, x, y0 + Ha / 2, z, tipo === 'igreja-gotica' ? m2 : m); if (tipo === 'igreja-gotica') [0, 1, 2, 3].forEach((k) => P.cil(0.12, 0.12, Ha, x + Math.cos(k * Math.PI / 2) * 0.42, y0 + Ha / 2, z + Math.sin(k * Math.PI / 2) * 0.42, m2, { seg: 8 })); }
          for (let i = 0; i < nb; i++) { const zc = z0 + (i + 0.5) * Lo.lb, w = Lo.lb - 1.0, s = C.arcoShape(T, w, Ha * 0.95, t.arco), fil = new T.Shape(); fil.moveTo(-w / 2, 0); fil.lineTo(w / 2, 0); fil.lineTo(w / 2, Ha + 0.3); fil.lineTo(-w / 2, Ha + 0.3); fil.lineTo(-w / 2, 0); fil.holes.push(new T.Path(s.getPoints(12))); const g = new T.ExtrudeGeometry(fil, { depth: 0.8, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -0.4); P.add(g, m, x, y0, zc, { ry: Math.PI / 2 }); }
          paredeVitrais(P, K, m, mv, x, sx > 0 ? z0 : zF, x, sx > 0 ? zF : z0, y0 + Ha + 0.3, y0 + Hn, 0.6, ab(nb, Math.min(Hn - Ha - 1.4, t.janH * (tipo === 'igreja-gotica' ? 1.0 : 0.8)), t.janW, 0.5, t.arco).map((a) => (sx > 0 ? a : Object.assign({}, a, { pos: (zF - z0) - a.pos }))), vit); });
        /* telhados das naves laterais (água única) */
        [-1, 1].forEach((sx) => { const w = (B / 2 - nv.x1), g = new T.BoxGeometry(w + 0.6, 0.18, zF - z0 + 0.6); const ang = Math.atan2(1.6, w); P.add(g, telha, sx * (nv.x1 + w / 2), y0 + Ha + 0.9, (zF + z0) / 2, { rz: -sx * ang }); });   /* [378ª] a água caía para dentro: a beirada de fora ficava 1,6 m acima da parede e via-se o céu por cima dela */
        if (tipo === 'igreja-gotica') { for (let i = 0; i <= Lo.nb; i++) [-1, 1].forEach((sx) => { const z = z0 + i * Lo.lb; P.caixa(1.2, Ha + 3, 2.4, sx * (B / 2 + 0.6), y0 + (Ha + 3) / 2, z, m2); C.piramide(P, m2, sx * (B / 2 + 0.6), y0 + Ha + 3, z, 1.2, 2.4); P.tubo([[sx * (B / 2 + 0.6), y0 + Ha + 2.5, z], [sx * (nv.x1 + 1.5), y0 + Hn - 1.5, z], [sx * (nv.x1 + 0.3), y0 + Hn - 2.0, z]], 0.28, m2, { curvo: true }); }); }   /* contrafortes e arcobotantes */
      }
      /* telhado da nave (duas águas) e abóbada interna */
      const wN = t.naves === 3 ? nv.x1 - nv.x0 : B, hT = tipo === 'igreja-gotica' ? wN * 0.65 : wN * 0.32;
      if (t.naves !== 3 && tipo === 'templo-evangelico') { P.caixa(B + 0.4, 0.3, zF - z0 + 0.4, 0, y0 + Hn + 0.15, (zF + z0) / 2, K.pintado(0xd4d4d8)); P.caixa(B + 0.4, 1.0, 0.25, 0, y0 + Hn + 0.6, zF + 0.1, m); }
      else C.duasAguas(P, telha, 0, y0 + Hn, (zF + z0) / 2, wN + 0.2, zF - z0 + 0.4, hT, 'z', 0.5);
      abobada(P, K, Lo, m, m2);
      /* parede do fundo (abertura para a abside / capela-mor) */
      const aW = t.ab ? Math.min(wN - 1, t.ab === 'reta' ? wN * 0.55 : wN - 1) : 0;
      paredeVitrais(P, K, m, mv, -B / 2, z0, B / 2, z0, y0, y0 + (t.naves === 3 ? Ha : Hn), esp, t.ab ? [{ pos: B / 2, w: aW, h: (t.naves === 3 ? Ha : Hn) - 1.2, peit: 0, arco: t.arco === 'reto' ? 'reto' : t.arco, porta: true }] : [{ pos: B / 2, w: 2.2, h: 3.5, peit: 2.5, arco: t.arco }], vit);
      if (t.naves === 3) P.caixa(wN, Hn - Ha, 0.6, 0, y0 + (Ha + Hn) / 2, z0, m);
      abside(P, K, Lo, m, telha, mv, vit, aW);
      /* fachada */
      fachada(P, K, Lo, m, m2, telha, ouro, mv, vit, soltos, vsalvo, esp);
      /* capela lateral */
      if (vsalvo.capela) { const cp = vsalvo.capela, sx = cp.lado, cw = 5, x0 = sx * B / 2, h = Math.min(hL - 1, 5.2); [[x0, cp.z - cp.w / 2 - 0.3, x0 + sx * cw, cp.z - cp.w / 2 - 0.3], [x0 + sx * cw, cp.z - cp.w / 2 - 0.3, x0 + sx * cw, cp.z + cp.w / 2 + 0.3], [x0, cp.z + cp.w / 2 + 0.3, x0 + sx * cw, cp.z + cp.w / 2 + 0.3]].forEach(([a, b, cc, d], i) => paredeVitrais(P, K, m, mv, a, b, cc, d, y0, y0 + h, 0.4, i === 1 ? [{ pos: (cp.w + 0.6) / 2, w: 0.9, h: 1.6, peit: 1.6, arco: t.arco === 'reto' ? 'reto' : 'pleno' }] : [], vit)); P.caixa(cw, 0.15, cp.w + 0.6, x0 + sx * cw / 2, y0 + h + 0.07, cp.z, m2); C.duasAguas(P, telha, x0 + sx * cw / 2, y0 + h + 0.15, cp.z, cw + 0.3, cp.w + 0.8, 1.2, 'x', 0.3); P.add(new T.PlaneGeometry(cw - 0.4, cp.w), matPiso(K, t.piso), x0 + sx * cw / 2, y0 + 0.012, cp.z, { rx: -Math.PI / 2 }); }
    }
    /* cruzeiro no adro (católicas e capela) */
    if (t.sinos && tipo !== 'igreja-moderna') { const mad = tipo === 'igreja-barroca' ? pedra : K.madeira(0x5b3a1f); P.caixa(0.25, 4.2, 0.25, B / 2 - 1.2, 2.1, Lo.D / 2 - 0.8, mad); P.caixa(1.4, 0.25, 0.25, B / 2 - 1.2, 3.4, Lo.D / 2 - 0.8, mad); P.caixa(1.0, 0.5, 1.0, B / 2 - 1.2, 0.25, Lo.D / 2 - 0.8, pedra); }
    /* um material de vitral por orientação da fachada (o brilho segue o Sol face a face) */
    const porFace = new Map(); vit.forEach((v) => { if (!v.m.material || !v.m.material.emissiveMap) return; const k = (v.m.material.uuid) + ':' + Math.round(Math.atan2(v.n[0], v.n[1]) / (Math.PI / 4)); if (!porFace.has(k)) { const mm = v.m.material.clone(); porFace.set(k, mm); vsalvo.mats.push(mm); } v.m.material = porFace.get(k); });
    soltos.forEach((x) => P.soltas.push(x)); vit.forEach((v) => P.soltas.push(v.m));
    _vivos.set(c.obj.id, vsalvo);
    return Lo;
  }
  function abobada(P, K, Lo, m, m2) {
    const T = P.T, t = Lo.t, y0 = Lo.y0, nv = Lo.nave, w = Lo.t.naves === 3 ? nv.x1 - nv.x0 : Lo.B - 1, zc = (Lo.zF + Lo.z0) / 2, L = Lo.zF - Lo.z0, Hn = Lo.Hn;
    if (t.abobada === 'berco') { const r = w / 2, g = new T.CylinderGeometry(r, r, L, 20, 1, true, Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); const mm = K.pintado(0xd6ccb4); mm.side = T.DoubleSide; P.add(g, mm, 0, y0 + Hn - r - 0.1, zc, { rz: 0 }); for (let i = 0; i <= Lo.nb; i++) P.toro(r - 0.05, 0.2, 0, y0 + Hn - r - 0.1, Lo.z0 + i * Lo.lb, m2, { arco: Math.PI, seg: 16 }); }
    else if (t.abobada === 'nervuras') { const r = w / 2, yb = y0 + Hn - r * 0.9; for (let i = 0; i < Lo.nb; i++) { const za = Lo.z0 + i * Lo.lb, zb = za + Lo.lb, zm = (za + zb) / 2; P.tubo([[-r, yb, za], [0, y0 + Hn - 0.3, zm], [r, yb, zb]], 0.12, m2, { curvo: true }); P.tubo([[r, yb, za], [0, y0 + Hn - 0.3, zm], [-r, yb, zb]], 0.12, m2, { curvo: true }); P.tubo([[-r, yb, za], [0, y0 + Hn - 0.4, za], [r, yb, za]], 0.15, m2, { curvo: true }); P.esfera(0.3, 0, y0 + Hn - 0.35, zm, K.metal(0xd4af37, 0.3), { seg: 10 }); } const forro = K.pintado(0xcfc6b2); P.caixa(w, 0.1, L, 0, y0 + Hn - 0.2, zc, forro); }
    else if (t.abobada === 'plano') { const mf = t.piso === 'tabuado' ? K.textura('igr:forro', (g, W2, H2) => { const gr = g.createRadialGradient(W2 / 2, H2 / 2, 10, W2 / 2, H2 / 2, W2 / 2); gr.addColorStop(0, '#fef9c3'); gr.addColorStop(0.45, '#7dd3fc'); gr.addColorStop(1, '#78716c'); g.fillStyle = gr; g.fillRect(0, 0, W2, H2); g.strokeStyle = '#a16207'; g.lineWidth = 10; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(W2 / 2, H2 / 2); g.lineTo(W2 / 2 + Math.cos(a) * W2, H2 / 2 + Math.sin(a) * H2); g.stroke(); } g.fillStyle = '#facc15'; g.beginPath(); g.arc(W2 / 2, H2 / 2, 40, 0, TAU); g.fill(); g.strokeStyle = '#78350f'; g.lineWidth = 16; g.strokeRect(0, 0, W2, H2); }, 512, 512) : K.pintado(0xf5f5f4); P.add(new T.PlaneGeometry(w, L), mf, 0, y0 + Hn - 0.15, zc, { rx: Math.PI / 2 }); }
  }
  function abside(P, K, Lo, m, telha, mv, vit, aW) {
    const T = P.T, t = Lo.t, y0 = Lo.y0, z0 = Lo.z0, Hn = Lo.Hn; if (!t.ab) return; const hA = (t.naves === 3 ? Lo.Ha : Hn) - 0.4;
    if (t.ab === 'reta') { const w = aW + 1, d = t.abD; paredeVitrais(P, K, m, mv, -w / 2, z0 - d, w / 2, z0 - d, y0, y0 + hA, 0.5, [], vit); [-1, 1].forEach((sx) => paredeVitrais(P, K, m, mv, sx * w / 2, z0, sx * w / 2, z0 - d, y0, y0 + hA, 0.5, t.jan > 2 ? [{ pos: d / 2, w: 0.9, h: 1.6, peit: hA * 0.5, arco: 'pleno' }] : [], vit)); C.duasAguas(P, telha, 0, y0 + hA, z0 - d / 2, w + 0.2, d + 0.4, w * 0.3, 'z', 0.3); P.add(planoRep(T, w - 0.6, d, w / 3, d / 3), matPiso(K, t.piso), 0, y0 + 0.012, z0 - d / 2, { rx: -Math.PI / 2 }); return; }
    const r = aW / 2 + 0.4, seg = t.ab === 'poli' ? 5 : 18; for (let i = 0; i < seg; i++) { const a0 = Math.PI + i / seg * Math.PI, a1 = Math.PI + (i + 1) / seg * Math.PI, x1 = Math.cos(a0) * r, z1 = z0 + Math.sin(a0) * r, x2 = Math.cos(a1) * r, z2 = z0 + Math.sin(a1) * r; const jan = t.ab === 'poli' || (i % 4 === 2) ? [{ pos: Math.hypot(x2 - x1, z2 - z1) / 2, w: Math.min(Math.hypot(x2 - x1, z2 - z1) - 0.6, t.janW), h: Math.min(hA * 0.55, t.janH), peit: hA * 0.3, arco: t.arco }] : []; paredeVitrais(P, K, m, mv, x1, z1, x2, z2, y0, y0 + hA, 0.6, jan.filter((j) => j.w > 0.3), vit); }
    const dome = new T.SphereGeometry(r, 18, 8, Math.PI, Math.PI, 0, Math.PI / 2); P.add(dome, telha, 0, y0 + hA, z0, {}); const din = new T.SphereGeometry(r - 0.3, 18, 8, Math.PI, Math.PI, 0, Math.PI / 2), mi = K.textura('igr:absideDentro', (g, w, h) => { g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fde047'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2, 0, TAU); g.fill(); } }, 128, 64, { side: T.BackSide }); P.add(din, mi, 0, y0 + hA, z0, {});
    P.add(planoRep(T, 2 * r, r, r, r / 2), matPiso(K, t.piso), 0, y0 + 0.012, z0 - r / 2, { rx: -Math.PI / 2 });
  }
  function fachada(P, K, Lo, m, m2, telha, ouro, mv, vit, soltos, vsalvo, esp) {
    const T = P.T, t = Lo.t, tipo = Object.keys(TIPOS).find((k) => TIPOS[k] === t), y0 = Lo.y0, B = Lo.B, zF = Lo.zF, Hn = Lo.Hn, wP = tipo === 'capela-rural' ? 1.6 : tipo === 'templo-evangelico' ? 3.6 : 2.6, hP = tipo === 'capela-rural' ? 3 : 4.6;
    const aberturas = [{ pos: B / 2, w: wP, h: hP, peit: 0, arco: t.arco === 'reto' ? 'reto' : t.arco, porta: true }];
    if (tipo === 'igreja-gotica') aberturas.push({ pos: B / 2, w: 5.4, h: 5.4, peit: Hn * 0.48, arco: 'pleno', rosa: true });
    else if (tipo !== 'templo-evangelico') aberturas.push({ pos: B / 2, w: t.janW * 1.4, h: t.janH, peit: hP + 1.2, arco: t.arco === 'reto' ? 'reto' : t.arco });
    else [-1, 1].forEach((s) => aberturas.push({ pos: B / 2 + s * 6, w: 2.4, h: 4, peit: 2, arco: 'reto' }));
    const rosa = aberturas.find((a) => a.rosa); if (rosa) aberturas.splice(aberturas.indexOf(rosa), 1);
    paredeVitrais(P, K, m, mv, -B / 2, zF, B / 2, zF, y0, y0 + Hn, esp, aberturas, vit);
    if (rosa) { const r = rosa.w / 2, yc = y0 + rosa.peit + r, tx = texRosacea(T), mr = new T.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.15, transparent: true, opacity: 0.92, side: T.DoubleSide, depthWrite: false }); vsalvo.mats.push(mr); const rm = new T.Mesh(new (T.CircleGeometry)(r, 32), mr); rm.position.set(0, yc, zF + esp / 2 + 0.02); vit.push({ m: rm, n: [0, 1], w: r * 2, h: r * 2, y: yc - r }); P.toro(r, 0.25, 0, yc, zF + esp / 2 + 0.05, m, { seg: 32 }); }
    /* portal com arquivoltas */
    for (let k = 1; k <= 3; k++) P.toro(wP / 2 + k * 0.25, 0.1, 0, y0 + hP - wP / 2, zF + esp / 2 + 0.05 + k * 0.04, m2, { arco: Math.PI, seg: 16 });
    const pt = new T.Group(); pt.position.set(0, y0, zF); soltos.push(pt); [-1, 1].forEach((s) => { const f = new T.Mesh(new (T.BoxGeometry)(wP / 2 - 0.05, hP - (t.arco === 'reto' ? 0 : wP / 2), 0.08), K.madeira(0x5b3a1f)); f.position.set(s * wP / 4, (hP - (t.arco === 'reto' ? 0 : wP / 2)) / 2, 0); f.rotation.y = -s * 1.1; f.position.x += s * (wP / 4) * 0.55; f.position.z += 0.55; pt.add(f); });   /* folhas da porta abertas */
    /* frontão, torres e cruz */
    const hF = tipo === 'igreja-gotica' ? 6 : B * 0.22, ry0 = y0 + Hn;
    if (tipo === 'igreja-barroca') { const s = new T.Shape(); s.moveTo(-B / 2 + 4, 0); s.bezierCurveTo(-B / 2 + 4, 2.2, -2.6, 1.6, -1.6, 3.4); s.bezierCurveTo(-0.8, 4.6, 0.8, 4.6, 1.6, 3.4); s.bezierCurveTo(2.6, 1.6, B / 2 - 4, 2.2, B / 2 - 4, 0); s.lineTo(-B / 2 + 4, 0); P.extrudar(s, 0.6, 0, ry0, zF - 0.3, m, {}); P.toro(1.0, 0.15, -B / 2 + 4.5, ry0 + 1, zF + 0.35, m2, { arco: Math.PI * 1.5, seg: 12 }); P.toro(1.0, 0.15, B / 2 - 4.5, ry0 + 1, zF + 0.35, m2, { arco: Math.PI * 1.5, seg: 12, ry: Math.PI }); P.caixa(wP + 1.2, hP + 1.0, 0.15, 0, y0 + (hP + 1) / 2, zF + esp / 2 + 0.08, K.pintado(0x8d7b5b)); }
    else if (tipo !== 'templo-evangelico' && tipo !== 'igreja-moderna') { const s = new T.Shape(); s.moveTo(-B / 2, 0); s.lineTo(B / 2, 0); s.lineTo(0, hF); s.lineTo(-B / 2, 0); P.extrudar(s, esp, 0, ry0, zF - esp / 2, m, {}); }
    const cruz = (x, y, z, h, mat) => { P.caixa(0.14, h, 0.14, x, y + h / 2, z, mat); P.caixa(h * 0.55, 0.14, 0.14, x, y + h * 0.68, z, mat); };
    if (t.torres === 'lateral') { const tx = B / 2 + 3.2, tz = zF - 3.2, hT = Hn * 2.0; P.caixa(6, hT - 4.5, 6, tx, y0 + (hT - 4.5) / 2, tz, m); P.caixa(6, 0.5, 6, tx, y0 + hT - 0.25, tz, m); celaSinos(P, K, m, tx, y0 + hT - 4.5, tz, 6, 4, 'pleno', vsalvo);   /* [378ª] "faces invisíveis": a torre era um bloco maciço até o topo e o sino ficava escondido dentro dele, atrás dos arcos */ C.piramide(P, telha, tx, y0 + hT, tz, 6.4, 3.5); cruz(tx, y0 + hT + 3.5, tz, 1.6, ouro); cruz(0, ry0 + hF, zF, 1.8, ouro); }
    else if (t.torres === 'gemeas') { [-1, 1].forEach((s) => { const tx = s * (B / 2 - 3.5), tz = zF - 3.5, hT = Hn * 2.0; P.caixa(7.4, hT - 7, 7.4, tx, y0 + (hT - 7) / 2, tz + 0.2, m); P.caixa(7.4, 1, 7.4, tx, y0 + hT - 0.5, tz + 0.2, m); celaSinos(P, K, m, tx, y0 + hT - 7, tz + 0.2, 7.4, 6, 'ogival', vsalvo); C.piramide(P, telha, tx, y0 + hT, tz + 0.2, 6.6, Hn * 1.1); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => C.piramide(P, m, tx + a * 3.2, y0 + hT, tz + 0.2 + b * 3.2, 1.2, 4)); cruz(tx, y0 + hT + Hn * 1.1, tz + 0.2, 2, ouro); }); }
    else if (t.torres === 'barrocas') { [-1, 1].forEach((s) => { const tx = s * (B / 2 - 2), tz = zF - 2, hT = Hn + 7; P.caixa(4, hT - 3.5, 4, tx, y0 + (hT - 3.5) / 2, tz, m); P.caixa(4, 0.5, 4, tx, y0 + hT - 0.25, tz, m); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => P.caixa(0.45, hT, 0.45, tx + a * 1.9, y0 + hT / 2, tz + b * 1.9, K.pintado(0x8d7b5b))); celaSinos(P, K, m, tx, y0 + hT - 3.5, tz, 4, 3, 'pleno', vsalvo); P.cil(1.82, 1.95, 0.36, tx, y0 + hT + 0.15, tz, K.pintado(0xf5f1e6), { seg: 14 }); P.esfera(1.8, tx, y0 + hT + 0.3, tz, K.pintado(0xf5f1e6), { seg: 14, segV: 8, thetaL: Math.PI / 2 }); P.torno([[0.9, 0], [1.0, 0.4], [0.5, 1.4], [0.15, 2.2], [0.05, 2.8]], tx, y0 + hT + 1.8, tz, K.pintado(0x8d7b5b), { seg: 14 }); cruz(tx, y0 + hT + 4.4, tz, 1.2, ouro); }); cruz(0, ry0 + 4.6, zF, 1.6, K.pintado(0x8d7b5b)); }
    else if (t.torres === 'espadana') { const s = new T.Shape(); s.moveTo(-1.6, 0); s.lineTo(1.6, 0); s.lineTo(1.6, 2.6); s.quadraticCurveTo(0, 3.8, -1.6, 2.6); s.lineTo(-1.6, 0); s.holes.push(new T.Path(C.arcoShape(T, 1.2, 1.9, 'pleno').getPoints(12).map((p) => new T.Vector2(p.x, p.y + 0.4)))); P.extrudar(s, 0.4, 0, ry0 + hF - 0.6, zF - 0.2, m, {}); vsalvo.sinos.push({ x: 0, y: ry0 + hF + 0.4, z: zF, d: 0.7 }); cruz(0, ry0 + hF + 2.56, zF, 1.0, K.madeira(0x5b3a1f)); }
    else if (t.torres === 'cruz') { cruz(0, ry0 + 0.9, zF + 0.2, 4.5, K.metal(0xe5e7eb, 0.3)); P.caixa(B * 0.5, 0.6, 0.1, 0, ry0 - 1.4, zF + esp / 2 + 0.06, K.pintado(0x334155)); }
  }
  function celaSinos(P, K, m, x, y, z, lado, h, arco, vsalvo) {
    const T = P.T; [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([dx, dz]) => { const ry = Math.atan2(dx, dz), s = new T.Shape(); s.moveTo(-lado / 2, 0); s.lineTo(lado / 2, 0); s.lineTo(lado / 2, h); s.lineTo(-lado / 2, h); s.lineTo(-lado / 2, 0); s.holes.push(new T.Path(C.arcoShape(T, lado * 0.5, h * 0.8, arco).getPoints(12).map((p) => new T.Vector2(p.x, p.y + 0.2)))); const g = new T.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -0.17); P.add(g, m, x + dx * (lado / 2 + 0.02), y, z + dz * (lado / 2 + 0.02), { ry }); });
    const d = lado * 0.28; P.torno([[0, d * 0.95], [d * 0.28, d * 0.92], [d * 0.32, d * 0.6], [d * 0.38, d * 0.3], [d * 0.5, 0.0], [d * 0.44, 0.0], [d * 0.3, d * 0.3], [d * 0.26, d * 0.6], [0, d * 0.85]], x, y + h * 0.35, z, K.metal(0x8c6a2e, 0.35), { seg: 16 }); P.caixa(lado * 0.72, 0.15, 0.2, x, y + h * 0.35 + d * 0.95 + 0.06, z, K.madeira(0x4a3018)); [-1, 1].forEach((s) => P.caixa(0.18, 0.2, lado - 0.2, x + s * lado * 0.33, y + h * 0.35 + d * 0.95 - 0.11, z, K.madeira(0x4a3018)));   /* sino na cela — [378ª] o cabeçote apoia em duas vigas que vão de parede a parede */
    vsalvo.sinos.push({ x, y: y + h * 0.6, z, d });
  }
  function moderna(P, c, Lo, m, m2, mv, vit, soltos, vsalvo) {
    const K = c.K, T = P.T, y0 = Lo.y0, zF = Lo.zF, z0 = -Lo.D / 2 + 1, B = Lo.B, Hn = Lo.Hn;
    /* abóbada parabólica principal (casca de 25 cm) + duas menores no fundo */
    const parab = (w, h, comp, x, z) => { const s = new T.Shape(), n = 24; for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n; s.lineTo !== undefined && (i ? s.lineTo(u * w / 2, h * (1 - u * u)) : s.moveTo(u * w / 2, 0)); } for (let i = n; i >= 0; i--) { const u = -1 + 2 * i / n, ww = w / 2 - 0.25, hh = h - 0.25; s.lineTo(u * ww, Math.max(0, hh * (1 - u * u))); } const g = new T.ExtrudeGeometry(s, { depth: comp, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -comp / 2); const mm = K.pintado(0xf3f4f6); P.add(g, mm, x, y0, z, {}); };
    const comp = zF - z0 - 8; parab(B, Hn, comp, 0, z0 + 8 + comp / 2); const fundos = [[-0.27, 0.42, 0.55], [0.27, 0.42, 0.55], [0, 0.36, 0.76]].map(([x, w, h]) => [x * B, w * B, h * Hn]); fundos.forEach(([x, w, h]) => parab(w, h, 8, x, z0 + 4));   /* [378ª] três abóbadas em sequência no fundo, a do meio mais alta */
    { const sh = new T.Shape(); for (let i = 0; i <= 24; i++) { const u = -1 + i / 12; if (!i) sh.moveTo(u * B / 2, 0); else sh.lineTo(u * B / 2, Hn * (1 - u * u)); } const gw = new T.ShapeGeometry(sh, 8); const mw = K.pintado(0xe7e5e4); mw.side = T.DoubleSide; P.add(gw, mw, 0, y0, z0 + 8.05, {}); }   /* parede do fundo da nave (as abóbadas menores são sacristia e capela, por fora) */
    P.add(planoRep(T, B - 1, 8, (B - 1) / 3, 8 / 3), matPiso(K, 'granilite'), 0, y0 + 0.012, z0 + 4, { rx: -Math.PI / 2 });
    /* fachada de vidro com brise e vitrais verticais */
    const vfa = []; for (let i = -3; i <= 3; i++) vfa.push({ pos: B / 2 + i * B * 0.12, w: 0.7, h: Hn * (1 - Math.pow(i * 0.12 * 2, 2)) * 0.8, peit: 0.2, arco: 'reto' }); vfa.push({ pos: B / 2, w: 2.6, h: 3.2, peit: 0, arco: 'reto', porta: true }); const portaI = vfa.length - 1;
    const ssh = new T.Shape(), n = 24; for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n; if (!i) ssh.moveTo(u * B / 2, 0); else ssh.lineTo(u * B / 2, Hn * (1 - u * u)); } const gf = new T.ShapeGeometry(ssh, 8); const fv = new T.Mesh(gf, K.vidro(0xbfdbfe, 0.25)); fv.position.set(0, y0, zF + 0.02); soltos.push(fv); vfa.forEach((a, i) => { if (i === portaI) return; const vm = new T.Mesh(new T.PlaneGeometry(a.w, a.h), mv); vm.position.set(a.pos - B / 2, y0 + a.peit + a.h / 2, zF + 0.05); vit.push({ m: vm, n: [0, 1], w: a.w, h: a.h, y: y0 + a.peit }); });
    /* painel de azulejos no fundo */
    /* [378ª] "partes incoerentes": o painel era um retângulo com os cantos no ar, para fora das abóbadas. Agora tem o contorno delas */
    const topoF = (x) => fundos.reduce((a, [cx, w, h]) => Math.max(a, h * (1 - Math.pow((x - cx) / (w / 2), 2))), 0), xm = B * 0.48, sp = new T.Shape(); sp.moveTo(-xm, 0); for (let i = 1; i < 72; i++) { const x = -xm + 2 * xm * i / 72; sp.lineTo(x, Math.max(0.01, topoF(x))); } sp.lineTo(xm, 0); const gp = new T.ShapeGeometry(sp), up = gp.attributes.uv; for (let i = 0; i < up.count; i++) up.setXY(i, (up.getX(i) + xm) / (2 * xm), up.getY(i) / (Hn * 0.76));
    P.add(gp, K.textura('igr:azulejo', (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = '#f8fafc'; g.fillRect(x, y, 32, 32); g.fillStyle = '#1e40af'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 16, y + 26, x + 32, y); g.lineTo(x + 32, y + 6); g.quadraticCurveTo(x + 16, y + 32, x, y + 6); g.fill(); g.beginPath(); g.arc(x + 16, y + 16, 4, 0, TAU); g.fill(); } }, 256, 128), 0, y0, z0 - 0.02, { ry: Math.PI });
    /* campanário separado (tronco de pirâmide) + marquise */
    const tx = -Lo.W / 2 + 2.5, tz = zF + 1; P.cil(1.0 / Math.SQRT2, 2.4 / Math.SQRT2, 16, tx, 8, tz, m, { seg: 4, ry: Math.PI / 4 }); P.caixa(Math.abs(tx) - B / 2 + 1, 0.2, 2.4, (tx - B / 2) / 2 - 0.2, 3.4, tz, m); vsalvo.sinos.push({ x: tx, y: 14.2, z: tz, d: 0.6 }); P.caixa(1.6, 0.2, 0.2, tx, 15.2, tz, K.metal(0x374151)); P.caixa(0.15, 2.2, 0.15, tx, 17.1, tz, K.metal(0x374151)); P.caixa(1.0, 0.15, 0.15, tx, 17.6, tz, K.metal(0x374151));
    if (Lo.t.capela) vsalvo.capela = null;
  }
  function bizantina(P, c, Lo, m, m2, mv, vit, vsalvo) {
    const K = c.K, T = P.T, y0 = Lo.y0, zF = Lo.zF, z0 = Lo.z0, B = Lo.B, Hn = Lo.Hn, a = Lo.nave.x1, zc = (zF + z0) / 2, L = zF - z0;
    /* cruz grega: braços com abóbada de berço, cantos baixos */
    const hB = Hn, hC = Hn * 0.6;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => { const w = B / 2 - a, d = L / 2 - a; P.caixa(w, hC, d, sx * (a + w / 2), y0 + hC / 2, zc + sz * (a + d / 2), m); P.esfera(Math.min(w, d) * 0.4, sx * (a + w / 2), y0 + hC, zc + sz * (a + d / 2), K.pintado(0x8a9a5b), { seg: 12, segV: 6, thetaL: Math.PI / 2 }); });
    const lados = [[-B / 2, z0 + L / 2 - a, -B / 2, z0 + L / 2 + a], [B / 2, z0 + L / 2 + a, B / 2, z0 + L / 2 - a], [-a, z0, a, z0]];
    lados.forEach(([x1, z1, x2, z2]) => paredeVitrais(P, K, m, mv, x1, z1, x2, z2, y0, y0 + hB, 0.6, [{ pos: Math.hypot(x2 - x1, z2 - z1) / 2, w: Lo.t.janW, h: Lo.t.janH, peit: hB * 0.45, arco: 'pleno' }], vit));
    /* [378ª] "faces invisíveis, partes incoerentes": os braços da cruz não tinham paredes acima das salas dos cantos nem o arco das pontas fechado
       (via-se dentro da igreja), as quatro abóbadas atravessavam o cruzeiro e tapavam a cúpula, e os "pendentes" eram cubos girados. Agora: braços
       fechados, abóbadas que começam no cruzeiro, base quadrada com quatro arcos, pendentes esféricos de verdade, tambor e cúpula em cima. */
    const tel = K.pintado(0x8a9a5b), yB = y0 + hB, yT = yB + a + 0.35, mo = K.textura('igr:mosaico', (g, w, h) => { g.fillStyle = '#b8860b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 800; i++) { g.fillStyle = ['#d4af37', '#f5d76e', '#a67c00', '#1e3a8a'][i % 4]; g.fillRect(Math.random() * w, Math.random() * h, 4, 4); } g.fillStyle = '#1e3a8a'; g.beginPath(); g.arc(w / 2, h * 0.15, 30, 0, TAU); g.fill(); }, 256, 128, { side: T.BackSide, metalness: 0.4, roughness: 0.4 });
    const dentro = (g) => { const q = g.index.array, n = g.attributes.normal; for (let k = 0; k < q.length; k += 3) { const t = q[k]; q[k] = q[k + 1]; q[k + 1] = t; } for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); return g; };
    const meia = new T.Shape(); meia.absarc(0, 0, a, 0, Math.PI, false); meia.closePath();
    const arcoB = new T.Shape(); arcoB.moveTo(-a, 0); arcoB.lineTo(-a - 0.15, 0); arcoB.lineTo(-a - 0.15, a + 0.2); arcoB.lineTo(a + 0.15, a + 0.2); arcoB.lineTo(a + 0.15, 0); arcoB.lineTo(a, 0); arcoB.absarc(0, 0, a, 0, Math.PI, false);
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dz]) => {
      const fim = dx ? B / 2 : L / 2, lat = fim - a, hL = hB - hC + 0.02, ry = dx ? Math.PI / 2 : 0;
      [[a + 0.22, lat + 0.55, 1], [a, lat, 0]].forEach(([r, c2, fora]) => { const g = new T.CylinderGeometry(r, r, c2, 18, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); if (!dx) g.rotateY(Math.PI / 2); P.add(fora ? g : dentro(g), fora ? tel : m, dx * (a + c2 / 2), yB, zc + dz * (a + c2 / 2)); });   /* telha por fora, reboco por dentro */
      if (!(dz > 0)) P.extrudar(meia, 0.6, dx * fim, yB, zc + dz * fim, m, { ry, curva: 9 }); else P.extrudar(meia, 0.6, 0, yB, zF, m, { curva: 9 });
      P.extrudar(arcoB, 0.3, dx * (a - 0.02), yB, zc + dz * (a - 0.02), m, { ry, curva: 9 });   /* arco do cruzeiro (base quadrada do tambor) */
      [-1, 1].forEach((q) => (dx ? P.caixa(lat, hL, 0.5, dx * (a + lat / 2), yB - hL / 2, zc + q * (a + 0.25), m) : P.caixa(0.5, hL, lat - 0.5, q * (a + 0.25), yB - hL / 2, zc + dz * (a + 0.5 + (lat - 0.5) / 2), m)));   /* paredes do braço, sobre as salas dos cantos */
    });
    { const g = new T.BufferGeometry(), V = [], N = [], U = [], I = [], nf = 8, nr = 4, ap = a + 0.03, R = ap * Math.SQRT2; for (let q = 0; q < 4; q++) { const b = V.length / 3; for (let u = 0; u <= nf; u++) { const f = u / nf * Math.PI / 2, rm = ap / Math.max(Math.cos(f), Math.sin(f)), az = q * Math.PI / 2 + f; for (let v = 0; v <= nr; v++) { const ro = rm + (ap - rm) * v / nr, x = Math.cos(az) * ro, z = Math.sin(az) * ro, y = Math.sqrt(Math.max(0, R * R - ro * ro)); V.push(x, y, z); N.push(-x / R, -y / R, -z / R); U.push(az / TAU, y / a * 0.4); } } for (let u = 0; u < nf; u++) for (let v = 0; v < nr; v++) { const k = b + u * (nr + 1) + v; I.push(k, k + nr + 1, k + 1, k + 1, k + nr + 1, k + nr + 2); } }
      g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const mp = K.textura('igr:mosaicoP', (h, w2, h2) => { h.fillStyle = '#b8860b'; h.fillRect(0, 0, w2, h2); for (let i = 0; i < 700; i++) { h.fillStyle = ['#d4af37', '#f5d76e', '#a67c00', '#1e3a8a'][i % 4]; h.fillRect(Math.random() * w2, Math.random() * h2, 4, 4); } }, 256, 128, { metalness: 0.4, roughness: 0.4 }); P.add(g, mp, 0, yB, zc); }   /* pendentes: a esfera que passa pelos quatro arcos e pelo anel do tambor */
    const rT = a - 0.3, hT = 3, laje = new T.Shape(), oco = new T.Path(); laje.moveTo(-a - 0.3, -a - 0.3); laje.lineTo(a + 0.3, -a - 0.3); laje.lineTo(a + 0.3, a + 0.3); laje.lineTo(-a - 0.3, a + 0.3); laje.closePath(); oco.absarc(0, 0, rT - 0.25, 0, TAU, true); laje.holes.push(oco); P.extrudar(laje, 0.16, 0, yT - 0.08, zc, m2, { rx: -Math.PI / 2, curva: 24 });
    /* tambor com janelas + cúpula central (por fora verde-cobre, por dentro mosaico dourado) */
    for (let i = 0; i < 12; i++) { const ang = i / 12 * TAU; P.caixa(0.6, hT, 0.5, Math.sin(ang) * rT, yT + hT / 2, zc + Math.cos(ang) * rT, m, { ry: ang }); const vm = new T.Mesh(new T.PlaneGeometry(rT * 0.42, hT * 0.8), mv), a2 = ang + Math.PI / 12; vm.position.set(Math.sin(a2) * (rT - 0.05), yT + hT / 2, zc + Math.cos(a2) * (rT - 0.05)); vm.rotation.y = a2; vit.push({ m: vm, n: [Math.sin(a2), Math.cos(a2)], w: rT * 0.42, h: hT * 0.8, y: yT }); [0.05, 0.95].forEach((k) => P.caixa(rT * 0.46, hT * 0.1, 0.4, Math.sin(a2) * (rT - 0.05), yT + hT * k, zc + Math.cos(a2) * (rT - 0.05), m, { ry: a2 })); }
    P.esfera(rT + 0.35, 0, yT + hT, zc, K.pintado(0x5f8f6a), { seg: 24, segV: 10, thetaL: Math.PI / 2 }); P.torno([[rT + 0.12, -0.14], [rT + 0.42, -0.14], [rT + 0.42, 0.04], [rT + 0.12, 0.04]], 0, yT + hT, zc, m2, { seg: 24 }); { const yC = yT + hT + rT; P.cil(0.05, 0.05, 1.8, 0, yC + 1.2, zc, K.metal(0xd4af37, 0.3), { seg: 6 }); P.caixa(0.9, 0.08, 0.08, 0, yC + 1.6, zc, K.metal(0xd4af37, 0.3)); P.caixa(0.6, 0.08, 0.08, 0, yC + 1.85, zc, K.metal(0xd4af37, 0.3), { rz: 0.3 }); }
    P.add(new T.SphereGeometry(rT - 0.1, 24, 10, 0, TAU, 0, Math.PI / 2), mo, 0, yT + hT, zc, {});
    /* fachada com portal e piso */
    paredeVitrais(P, K, m, mv, -a, zF, a, zF, y0, y0 + hB, 0.6, [{ pos: a, w: 2.4, h: 4, peit: 0, arco: 'pleno', porta: true }, { pos: a, w: 1.2, h: 2.2, peit: 5.6, arco: 'pleno' }], vit);
    for (let y = y0 + 1; y < y0 + hB; y += 1.1) P.caixa(2 * a + 0.05, 0.3, 0.62, 0, y, zF, m2);   /* faixas de tijolo (alternância de cor) */
    P.add(planoRep(T, B - 1.2, L, (B - 1.2) / 3, L / 3), matPiso(K, 'opus'), 0, y0 + 0.01, zc, { rx: -Math.PI / 2 });
    if (Lo.t.capela) vsalvo.capela = null;
  }

  /* ═════════════════════════════ interior ═════════════════════════════ */
  class BookEntity { constructor(id, igrejaId, x, y, z, ry) { this.id = id; this.igrejaId = igrejaId; this.titulo = 'Bíblia Sagrada'; this.x = x; this.y = y; this.z = z; this.ry = ry; } }
  function montarInterior(R) {
    const T = R.T, K = OD.kit(R.eng, false), Lo = R.L, t = Lo.t, g = new T.Group(); g.name = 'igrejaGrupo:interior'; R.g.add(g); const P = new OD.Pecas(T, K), y0 = Lo.y0, mats = [];
    const madeira = K.madeira(0x5b3a1f), ouro = K.metal(0xd4af37, 0.28), linho = K.tecido(0xf8fafc), B = Lo.B;
    const tipo = R.tipo, zA = (t.ab ? Lo.z0 - (t.ab === 'reta' ? t.abD * 0.55 : 1.6) : Lo.z0 + 3);
    /* presbitério elevado + altar */
    const wP = tipo === 'templo-evangelico' ? B - 2 : Math.min(B - 2, (Lo.nave.x1 - Lo.nave.x0) + 0.5);
    P.caixa(wP, 0.45, 4.5, 0, y0 + 0.22, Lo.z0 + 2.25, K.pintado(t.piso === 'xadrez' ? 0xe7e5e4 : 0xa8a29e)); if (t.ab === 'reta') P.caixa(Math.min(wP, t.naveW * 0.55), 0.45, t.abD - 0.2, 0, y0 + 0.22, Lo.z0 - (t.abD - 0.2) / 2, K.pintado(0xa8a29e));   /* [378ª] o presbitério entra na capela-mor (o altar pairava 45 cm acima do piso dela) */
    if (tipo !== 'templo-evangelico') { P.caixa(2.4, 1.0, 1.0, 0, y0 + 0.45 + 0.5, zA + (t.ab === 'reta' ? 0 : 1.2), K.pintado(0xf5f5f4)); P.caixa(2.5, 0.02, 1.1, 0, y0 + 0.45 + 1.01, zA + (t.ab === 'reta' ? 0 : 1.2), linho); [-0.8, 0.8].forEach((dx) => { P.cil(0.04, 0.05, 0.5, dx, y0 + 1.7, zA + (t.ab === 'reta' ? 0 : 1.2), ouro, { seg: 8 }); P.esfera(0.035, dx, y0 + 1.975, zA + (t.ab === 'reta' ? 0 : 1.2), K.emissor(0xffd27a, 2), { seg: 6 }); }); }
    /* retábulo / altar-mor por tipo */
    if (tipo === 'igreja-barroca') { const zR = Lo.z0 - t.abD + 0.6; P.caixa(6, 8, 0.8, 0, y0 + 4.5, zR, ouro); for (let i = -2; i <= 2; i++) P.torno([[0.22, 0], [0.26, 0.3], [0.18, 1], [0.24, 1.6], [0.16, 2.4], [0.22, 3.0], [0.18, 4.0], [0.26, 4.6]], i * 1.25, y0 + 1.2, zR + 0.55, ouro, { seg: 10 }); P.toro(2.6, 0.18, 0, y0 + 6.8, zR + 0.5, ouro, { arco: Math.PI, seg: 16 }); P.caixa(1.4, 2.2, 0.3, 0, y0 + 4.2, zR + 0.6, K.pintado(0x7c2d12)); [-1, 1].forEach((s) => { P.caixa(3, 5, 0.6, s * (B / 2 - 1.8), y0 + 3, Lo.z0 + 5, ouro, { ry: s * Math.PI / 2 }); P.cil(0.6, 0.4, 0.9, s * (B / 2 - 0.9), y0 + 3.6, Lo.zF - 9, madeira, { seg: 8 }); P.caixa(0.9, 0.1, 0.9, s * (B / 2 - 0.9), y0 + 4.5, Lo.zF - 9, madeira); }); }   /* retábulos e púlpitos */
    else if (tipo === 'igreja-bizantina') { const zI = Lo.z0 + 1.2, w = (Lo.nave.x1 - Lo.nave.x0) + 2, tx = K.textura('igr:icones', (gg, W2, H2) => { gg.fillStyle = '#7c2d12'; gg.fillRect(0, 0, W2, H2); for (let i = 0; i < 8; i++) { const x = 8 + i * 63; gg.fillStyle = '#d4af37'; gg.fillRect(x, 10, 56, 110); gg.fillStyle = '#1e3a8a'; gg.fillRect(x + 6, 18, 44, 94); gg.fillStyle = '#f5d76e'; gg.beginPath(); gg.arc(x + 28, 44, 14, 0, TAU); gg.fill(); gg.fillStyle = '#e7c9a9'; gg.beginPath(); gg.arc(x + 28, 46, 8, 0, TAU); gg.fill(); } }, 512, 128, { metalness: 0.3, roughness: 0.5 });
      [-1, 1].forEach((s) => P.add(new T.PlaneGeometry(w / 2 - 1.2, 3.2), tx, s * (w / 4 + 0.6), y0 + 0.45 + 1.6, zI + 0.06, {})); [-1, 1].forEach((s) => P.caixa(w / 2 - 1.2, 3.4, 0.12, s * (w / 4 + 0.6), y0 + 0.45 + 1.7, zI, K.madeira(0x5b3a1f))); P.caixa(w, 0.4, 0.15, 0, y0 + 0.45 + 3.6, zI, ouro); [-0.6, 0.6].forEach((dx) => P.caixa(0.6, 2.4, 0.05, dx, y0 + 0.45 + 1.2, zI + 0.25, ouro, { ry: dx > 0 ? -0.6 : 0.6 })); }   /* iconóstase com as Portas Reais */
    else if (tipo === 'templo-evangelico') { P.caixa(B - 2, 0.9, 6, 0, y0 + 0.45, Lo.z0 + 3, K.madeira(0x7c4a1e)); P.caixa(0.9, 1.2, 0.5, 0, y0 + 1.5, Lo.z0 + 4.5, K.vidro(0xe0f2fe, 0.5)); P.caixa(5, 1.2, 2.5, 0, y0 + 1.5, Lo.z0 + 1.3, K.pintado(0xbae6fd)); P.add(new T.PlaneGeometry(4.6, 2.1), K.vidro(0x38bdf8, 0.55), 0, y0 + 2.0, Lo.z0 + 1.3, { rx: -Math.PI / 2 }); P.caixa(0.25, 4, 0.25, 0, y0 + 4.5, Lo.z0 + 0.4, K.metal(0xe5e7eb, 0.3)); P.caixa(2.2, 0.25, 0.25, 0, y0 + 5.6, Lo.z0 + 0.4, K.metal(0xe5e7eb, 0.3)); for (let i = 0; i < 3; i++) P.caixa(B * 0.4, 0.3 + i * 0.3, 0.6, B * 0.25, y0 + 0.9 + i * 0.3, Lo.z0 + 4 - i * 0.7, K.pintado(0x475569)); [-1, 1].forEach((s) => { P.caixa(0.6, 1.2, 0.5, s * (B / 2 - 1.2), y0 + 1.5, Lo.z0 + 5.5, K.plastico(0x111827)); P.caixa(0.6, 1.0, 0.5, s * (B / 2 - 1.2), Lo.Hn - 1.0, Lo.z0 + 8, K.plastico(0x111827)); P.caixa(1.0, 0.08, 0.08, s * (B / 2 - 0.7), Lo.Hn - 0.9, Lo.z0 + 8, K.metal(0x374151)); }); P.caixa(1.5, 1.0, 0.6, -B * 0.25, y0 + 1.4, Lo.z0 + 4.2, K.plastico(0x111827)); }   /* palco, púlpito, batistério, cruz vazia, coral, caixas de som e teclado */
    else { const zR = t.ab === 'reta' ? Lo.z0 - t.abD + 0.4 : t.ab ? Lo.z0 - 1.0 : Lo.z0 + 0.2;   /* [378ª] sem abside, o retábulo fica na parede do fundo (na igreja moderna estava atrás dela, invisível) */ P.caixa(2.2, 3.2, 0.3, 0, y0 + 2.6, zR, tipo === 'igreja-gotica' ? ouro : madeira); P.caixa(0.16, 1.6, 0.1, 0, y0 + 3.6, zR + 0.2, ouro); P.caixa(1.0, 0.16, 0.1, 0, y0 + 4.0, zR + 0.2, ouro); P.caixa(0.8, 1.2, 0.8, -wP / 2 + 1, y0 + 1.05, Lo.z0 + 4.2, madeira); }   /* retábulo, cruz e ambão */
    /* pia batismal na entrada */ if (tipo !== 'templo-evangelico') { P.cil(0.45, 0.25, 0.9, -B / 2 + 2.2, y0 + 0.45, Lo.zF - 2.2, K.pintado(0xe7e5e4), { seg: 14 }); P.cil(0.4, 0.4, 0.02, -B / 2 + 2.2, y0 + 0.9, Lo.zF - 2.2, K.vidro(0x93c5fd, 0.6), { seg: 14 }); }
    /* coro alto com escada e órgão */
    if (t.coro) { const zc0 = Lo.zCoro, hc = Math.min(Lo.Hn * 0.45, 5), wC = (t.naves === 3 ? Lo.nave.x1 - Lo.nave.x0 : B - 1); P.caixa(wC, 0.3, Lo.zF - zc0, 0, y0 + hc, (Lo.zF + zc0) / 2, madeira); P.caixa(wC, 1.0, 0.1, 0, y0 + hc + 0.65, zc0, madeira); C.escada(P, madeira, null, wC / 2 - 0.6, zc0 + (Lo.zF - zc0) / 2 - 0.4, 1.0, Lo.zF - zc0 - 1.2, y0, y0 + hc, 'z', -1, false); for (let i = 0; i < 15; i++) { const hP = 1.2 + Math.sin(i / 14 * Math.PI) * 2.2; P.cil(0.08, 0.08, hP, -wC / 2 + 1 + i * 0.32, y0 + hc + 0.42 + hP / 2, Lo.zF - 1.2, K.metal(0xd1d5db, 0.25), { seg: 10 }); } P.caixa(4.9, 0.3, 0.5, -wC / 2 + 3.24, y0 + hc + 0.3, Lo.zF - 1.2, madeira); P.caixa(1.4, 1.0, 0.7, -wC / 2 + 3, y0 + hc + 0.65, Lo.zF - 2.2, madeira); }   /* [378ª] os tubos ficam no someiro e o console no piso do coro (pairavam 15 cm acima dele) */
    /* capela lateral: altar, sacrário, velas, genuflexórios */
    const cp = R.vsalvo && R.vsalvo.capela; if (cp) { const sx = cp.lado, xc = sx * (B / 2 + 2.5); P.caixa(1.4, 1.0, 0.7, sx * (B / 2 + 4.4), y0 + 0.5, cp.z, K.pintado(0xf5f5f4)); P.caixa(0.5, 0.5, 0.4, sx * (B / 2 + 4.4), y0 + 1.25, cp.z, ouro); P.esfera(0.1, sx * (B / 2 + 4.0), y0 + 1.7, cp.z + 0.7, K.emissor(0xef4444, 2), { seg: 8 }); P.cil(0.018, 0.018, 1.62, sx * (B / 2 + 4.0), y0 + 0.81, cp.z + 0.7, ouro, { seg: 8 }); P.cil(0.14, 0.17, 0.04, sx * (B / 2 + 4.0), y0 + 0.02, cp.z + 0.7, ouro, { seg: 12 });   /* lâmpada do sacrário no pedestal ([378ª]: era uma esfera solta) */ for (let i = 0; i < 2; i++) P.caixa(1.6, 0.45, 0.4, xc - sx * 0.6, y0 + 0.22, cp.z - 0.8 + i * 1.6, madeira); }
    /* lustres (emissivos) */ { const cup = t.abobada === 'cupula', rL = cup ? 1.6 : 0.7, hc = cup ? 2 * Lo.nave.x1 + 5.36 : 2.2, yl = y0 + Lo.Hn - 2.3; for (let i = 1; i < (cup ? 2 : Lo.nb); i += 2) { const z = cup ? (Lo.zF + Lo.z0) / 2 : Lo.z0 + i * Lo.lb; P.cil(0.02, 0.02, hc, 0, yl - 0.05 + hc / 2, z, ouro, { seg: 4 });   /* [378ª] na igreja de cúpula o lustre fica no cruzeiro e o cabo sobe até o fecho da cúpula (terminava no ar) */ P.caixa(2 * rL, 0.03, 0.03, 0, yl, z, ouro); P.caixa(0.03, 0.03, 2 * rL, 0, yl, z, ouro);   /* [378ª] braços: o aro e as lâmpadas pairavam em volta da haste */ P.toro(rL, 0.05, 0, yl, z, ouro, { rx: Math.PI / 2, seg: 18 }); const nL = cup ? 12 : 8; for (let k = 0; k < nL; k++) { const a = k / nL * TAU; P.esfera(0.06, Math.cos(a) * rL, yl + 0.1, z + Math.sin(a) * rL, K.emissor(0xffe4a8, 1.8), { seg: 6 }); } } }
    P.finalizar(g);
    /* bancos / cadeiras em série + Bíblias (BookEntity) à frente de cada assento */
    const assentos = [], biblias = [], m4 = (x, y, z, ry) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(1, 1, 1)), mB = [], mBi = [];
    const zI = Lo.z0 + 5.6, zE = (t.coro ? Lo.zCoro : Lo.zF) - 1.4, passo = t.assento === 'cadeira' ? 0.95 : 1.05;
    if (t.assento === 'stasidia') { [-1, 1].forEach((sx) => { for (let z = Lo.z0 + 6; z < Lo.zF - 2; z += 0.65) { const x = sx * (B / 2 - 1.0); mB.push(m4(x, y0, z, sx > 0 ? -Math.PI / 2 : Math.PI / 2)); assentos.push({ x: x - sx * 0.3, z, fx: -sx, fz: 0, alt: 0.45 }); mBi.push(m4(x - sx * 0.05, y0 + 0.48, z, sx > 0 ? -Math.PI / 2 : Math.PI / 2)); biblias.push(new BookEntity(biblias.length, R.id, x - sx * 0.05, y0 + 0.48, z)); } });   /* [378ª] "partes voando": as Bíblias pairavam na frente dos assentos; ficam no assento ou, atrás de um banco, na prateleira dele */ for (let k = 0; k < 3; k++) for (let x = -2.4; x <= 2.4; x += 0.6) { const z = Lo.zF - 4 - k * 1.1; mB.push(m4(x, y0, z, 0)); assentos.push({ x, z, fx: 0, fz: -1, alt: 0.45 }); mBi.push(m4(x, y0 + 0.48, z - 0.05, 0)); biblias.push(new BookEntity(biblias.length, R.id, x, y0 + 0.48, z - 0.05)); } }
    else { const xc = t.naves === 3 ? Lo.nave.x1 - 0.4 : B / 2 - 1.0, larg = Math.max(1.6, xc - 0.9), nLug = Math.max(2, Math.floor(larg / 0.55)); [-1, 1].forEach((sx) => { for (let z = zI; z <= zE; z += passo) { const xm = sx * (0.9 + larg / 2); if (t.assento === 'cadeira') { for (let k = 0; k < nLug; k++) { const x = sx * (0.9 + 0.275 + k * 0.55); mB.push(m4(x, y0, z, 0)); assentos.push({ x, z, fx: 0, fz: -1, alt: 0.45 }); mBi.push(m4(x, y0 + 0.49, z - 0.06, 0)); biblias.push(new BookEntity(biblias.length, R.id, x, y0 + 0.49, z - 0.06)); } } else { mB.push(new T.Matrix4().compose(new T.Vector3(xm, y0, z), new T.Quaternion(), new T.Vector3(larg, 1, 1))); for (let k = 0; k < nLug; k++) { const x = sx * (0.9 + 0.275 + k * 0.55); assentos.push({ x, z, fx: 0, fz: -1, alt: 0.45 }); const yb = y0 + (z === zI ? 0.48 : 0.73), zb = z - (z === zI ? 0.06 : 0.675); mBi.push(m4(x, yb, zb, 0)); biblias.push(new BookEntity(biblias.length, R.id, x, yb, zb)); } } } }); }
    const inst = (montar, lista, nome, ud) => { const Q = new OD.Pecas(T, K); montar(Q); const tmp = new T.Group(); Q.finalizar(tmp); const out = []; tmp.children.forEach((mm) => { const im = new T.InstancedMesh(mm.geometry, mm.material, Math.max(1, lista.length)); lista.forEach((M, i) => im.setMatrixAt(i, M)); if (!lista.length) im.count = 0; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.name = nome; Object.assign(im.userData, ud || {}); g.add(im); out.push(im); }); return out; };
    if (t.assento === 'cadeira') inst((Q) => { Q.caixa(0.5, 0.08, 0.48, 0, 0.45, 0, K.tecido(0x1e3a8a)); Q.caixa(0.5, 0.5, 0.06, 0, 0.75, 0.22, K.tecido(0x1e3a8a)); Q.caixa(0.46, 0.45, 0.04, 0, 0.22, 0, K.metal(0x374151)); Q.caixa(0.36, 0.16, 0.02, 0, 0.62, 0.26, K.pintado(0x1f2937)); }, mB, 'igrejaGrupo:cadeiras');
    else if (t.assento === 'stasidia') inst((Q) => { Q.caixa(0.6, 0.06, 0.45, 0, 0.45, 0, madeira); Q.caixa(0.6, 1.6, 0.06, 0, 0.8, 0.24, madeira); [-0.3, 0.3].forEach((x) => Q.caixa(0.05, 1.0, 0.45, x, 0.5, 0, madeira)); }, mB, 'igrejaGrupo:stasidia');
    else inst((Q) => { Q.caixa(1, 0.06, 0.42, 0, 0.45, 0, madeira); Q.caixa(1, 0.55, 0.05, 0, 0.75, 0.22, madeira); Q.caixa(1, 0.02, 0.26, 0, 0.72, 0.375, madeira); Q.caixa(1, 0.07, 0.015, 0, 0.75, 0.5, madeira); Q.caixa(1, 0.07, 0.18, 0, 0.18, -0.35, madeira); [-0.5, 0.5].forEach((x) => { Q.caixa(0.05, 0.95, 0.5, x, 0.475, 0, madeira); Q.caixa(0.05, 0.215, 0.2, x, 0.1075, -0.34, madeira); }); }   /* [378ª] a prateleira e o genuflexório estão presos ao banco (a prateleira pairava 27 cm atrás dele) */, mB, 'igrejaGrupo:bancos');   /* banco com prateleira (porta-bíblia) no encosto e genuflexório */
    const imB = inst((Q) => { Q.caixa(0.15, 0.04, 0.22, 0, 0.02, 0, K.couro ? K.couro(0x111827) : K.plastico(0x111827, 0.7)); Q.caixa(0.152, 0.03, 0.215, 0, 0.02, 0.002, K.papel(0xfffbeb)); Q.caixa(0.02, 0.041, 0.06, 0.07, 0.02, 0.0, K.metal(0xd4af37, 0.3)); }, mBi, 'igrejaGrupo:biblias', { bibliasIgreja: R.id });
    R.assentos = assentos; R.biblias = biblias; R.imBiblias = imB;
    /* manchas de luz dos vitrais no chão */
    R.manchas = []; const vits = (R.vsalvo && R.vsalvo.vitrais) || [];
    vits.slice(0, 18).forEach((v) => { const mm = new T.MeshBasicMaterial({ map: v.m.material.map, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }); mats.push(mm); const pl = new T.Mesh(new T.PlaneGeometry(v.w, v.h * 0.8), mm); pl.rotation.x = -Math.PI / 2; pl.position.y = y0 + 0.03; pl.visible = false; g.add(pl); R.manchas.push({ v, pl }); });
    /* colisão: presbitério, coro alto (+ escada) e bancos */
    const ext = { lajes: [{ x: 0, z: Lo.z0 + 2.25, w: wP, d: 4.5, y: y0 + 0.45 }], rampas: [], blocos: [] };
    if (t.coro) { const zc0 = Lo.zCoro, hc = Math.min(Lo.Hn * 0.45, 5), wC = (t.naves === 3 ? Lo.nave.x1 - Lo.nave.x0 : B - 1); ext.lajes.push({ x: -0.6, z: (Lo.zF + zc0) / 2, w: wC - 1.2, d: Lo.zF - zc0, y: y0 + hc + 0.15 }); ext.rampas.push({ x: wC / 2 - 0.6, z: zc0 + (Lo.zF - zc0) / 2 - 0.4, w: 1.0, d: Lo.zF - zc0 - 1.2, y0, y1: y0 + hc, eixo: 'z', sobe: -1 }); }
    if (window.Estruturas) Estruturas.extra(R.obj, 'interior', ext);
    return { g, mats };
  }

  /* ═════════════════════════════ voz das Escrituras (class ChurchScriptureVoice) ═════════════════════════════ */
  class ChurchScriptureVoice {
    constructor(R) { this.R = R; this.t = 0; this.falando = false; this.idx = ((R.obj.igreja && R.obj.igreja.ultimo) || 0) % VERS.length; }
    intervalo() { return cl(+((this.R.obj.igreja || {}).intervalo) || 90, 20, 1800); }
    ativa() { return (this.R.obj.igreja || {}).voz !== false; }
    /** passo: dt (s); só conta com a câmera dentro (interior montado) */
    passo(dt) { if (!this.ativa() || this.falando) return; this.t += dt; if (this.t >= this.intervalo()) { this.t = 0; this.citar(); } }
    texto(v) { const tx = _textos[chaveV(v)] || {}; return { arc: tx.arc && String(tx.arc).trim(), ntlh: tx.ntlh && String(tx.ntlh).trim() }; }
    citar(i) {
      const v = VERS[i != null ? i : this.idx]; if (i == null) this.idx = (this.idx + 1) % VERS.length; const tx = this.texto(v), ref = v[3].replace(':', ', versículo ');
      const partes = [];
      if (tx.arc || tx.ntlh) { if (tx.arc) partes.push('Almeida Revista e Corrigida: ' + tx.arc); if (tx.ntlh) partes.push('Na Nova Tradução na Linguagem de Hoje: ' + tx.ntlh); }
      else partes.push('Em paráfrase: ' + v[4]);
      const frase = 'Está escrito: ' + ref + '. ' + partes.join(' ');
      this.falando = true; this.R.ultimaCitacao = { ref: v[3], frase, t: Date.now() };
      const fim = () => { this.falando = false; };
      C.falar(frase, { titulo: '📖 ' + v[3], rate: 0.92, pitch: 0.9, onfim: fim });
      setTimeout(fim, (3 + frase.length * 0.09) * 1000);
      gravar(this.R, { ultimo: this.idx });
      return frase;
    }
    congelar() { if (this.falando) C.calar(); this.falando = false; }
  }

  /* ═════════════════════════════ runtime ═════════════════════════════ */
  const RT = new Map();
  function gravar(R, patch) { const v = Object.assign({}, R.obj.igreja || {}, patch); R.obj.igreja = v; try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(R.id, { igreja: v }); } catch (e) { /* ignora */ } }
  function dentro(R, p) { const Lo = R.L, cp = R.vsalvo && R.vsalvo.capela, B = Lo.B / 2 + (cp ? 5.5 : 0.2); return Math.abs(p.x) < B && p.z < Lo.zF + 0.6 && p.z > Lo.z0 - (Lo.t.abD || 0) - 0.5 && p.y < Lo.y0 + Lo.Hn + 2; }
  function interiorPermitido() { const F = window.PerformanceConfigManager && PerformanceConfigManager.flags; return !(F && F.interiorLODLevel === 0); }
  function sol(R) { const e = R.eng, d = e && e._sunDir; if (!d) return null; const h = C.horaOuRelogio(); const dia = h > 6 && h < 18.2; return dia ? d : null; }
  function quadro(dt0, view) {
    if (!RT.size) return; const agora = performance.now(), dt = Math.min(0.25, Math.max(0, (agora - (quadro._t || agora)) / 1000)); quadro._t = agora; const cam = view && view._camera; C.vistoDeLonge(view);
    const h = C.horaOuRelogio();
    RT.forEach((R, id) => {
      if (!R.g.parent) { descartar(R); RT.delete(id); return; }
      /* sinos do Ângelus (18 h) */
      if (R.L.t.sinos && R.vsalvo && R.vsalvo.sinos.length) { const q = Math.floor(h * 60); if (R._qm != null && q !== R._qm && Math.floor(h * 60) === 18 * 60) angelus(R); R._qm = q; }
      const p = cam ? C.camLocal(R, cam) : null; if (!p) return;
      /* vitrais: brilho conforme o Sol bate na face */
      if (agora - (R._tSol || 0) > 500) { R._tSol = agora; atualizarSol(R); }
      const den = dentro(R, p) && interiorPermitido();
      if (den) { R.tFora = 0; if (!R.int) { R.int = montarInterior(R); ambiente(R, true); } }
      else if (R.int) { R.tFora = (R.tFora || 0) + dt; if (R.tFora > 1.5 || !interiorPermitido()) { R.voz.congelar(); ambiente(R, false); descartarInterior(R); } }
      if (R.int) { R.voz.passo(dt); }
    });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  function atualizarSol(R) {
    const s = sol(R), vits = (R.vsalvo && R.vsalvo.vitrais) || []; R.g.updateWorldMatrix(true, false); const rotY = R.g.rotation.y, ca = Math.cos(-rotY), sa = Math.sin(-rotY);
    const sl = s ? { x: s.x * ca - s.z * sa, y: s.y, z: s.x * sa + s.z * ca } : null;   /* direção do Sol no referencial da igreja */
    vits.forEach((v) => { const k = sl ? Math.max(0, v.n[0] * sl.x + v.n[1] * sl.z) * Math.min(1, sl.y * 2.5) : 0; v.k = k; const mat = v.m.material; if (mat && mat.emissiveIntensity != null) { const alvo = 0.12 + 1.6 * k; if (Math.abs(mat.emissiveIntensity - alvo) > 0.01) mat.emissiveIntensity = Math.max(mat.emissiveIntensity * 0.5 + alvo * 0.5, 0); } });
    if (!R.vsalvo) return; const ems = new Map(); vits.forEach((v) => { const mat = v.m.material; ems.set(mat, Math.max(ems.get(mat) || 0, v.k || 0)); }); ems.forEach((k, mat) => { mat.emissiveIntensity = 0.12 + 1.6 * k; });
    if (R.manchas && sl && sl.y > 0.05) R.manchas.forEach(({ v, pl }) => { const k = v.k || 0; if (k < 0.05) { pl.visible = false; return; } const yc = v.y + v.h / 2 - R.L.y0, tt = yc / sl.y, x = v.m.position.x - sl.x * tt, z = v.m.position.z - sl.z * tt, f = Math.max(v.w, v.h * 0.8) / 2 + 0.3, mx = R.L.t.naves === 1 ? R.L.nave.x1 : R.L.B / 2;
      /* [378ª] com o Sol baixo a mancha caía depois da parede do outro lado e ficava no ar, do lado de fora da igreja */
      if (Math.abs(x) > mx - f || z < R.L.z0 + f || z > R.L.zF - f) { pl.visible = false; return; } pl.visible = true; pl.position.x = x; pl.position.z = z; pl.material.opacity = 0.35 * k; pl.rotation.z = Math.atan2(v.n[0], v.n[1]); });
    else if (R.manchas) R.manchas.forEach(({ pl }) => { pl.visible = false; });
  }
  function ambiente(R, ligar) {
    const A = C.AM(), id = 'igrejaGrupo:' + R.id; if (!ligar) { if (R.som) { try { if (R.som.parar) R.som.parar(); } catch (e) { /* ignora */ } R.som = null; } try { if (A && A.remover) A.remover(id); } catch (e) { /* ignora */ } return; }
    if ((R.obj.igreja || {}).ambiente === false) return; const p = C.mundo(R, 0, R.L.y0 + 3, (R.L.zF + R.L.z0) / 2), est = R.L.t.amb;
    if (A && A.createSpatialSource && A.pronto && A.pronto()) { A.createSpatialSource({ x: p.x, y: p.y, z: p.z }, (ctx, dest) => { const h = C.ambienteIgreja(ctx, dest, est, R.L.t.tr); return { parar: () => h.parar() }; }, { id, cat: 'ambiente', continuo: false, refDistance: Math.max(R.L.B, 10), rolloff: 1.2 }); R.som = { parar: () => { try { A.remover(id); } catch (e) { /* ignora */ } } }; }
    else { const ctx = C.ctxProprio(); if (ctx) { const gg = ctx.createGain(); gg.gain.value = 0.6; gg.connect(ctx.destination); const h = C.ambienteIgreja(ctx, gg, est, R.L.t.tr); R.som = { parar: () => { h.parar(); setTimeout(() => { try { gg.disconnect(); } catch (e) { /* ignora */ } }, 3500); } }; } }
  }
  function angelus(R) { const s = R.vsalvo.sinos[0], p = C.mundo(R, s.x, s.y, s.z), seq = [0, 4, 8, 14, 18, 22, 28, 32, 36]; seq.concat([44, 47, 50, 53, 56, 59, 62, 65, 68]).forEach((t) => setTimeout(() => C.tocarEm(p, (ctx, dest) => C.sino(ctx, C.reverb(ctx, dest, 3, 0.5), 220, 0.8, 5) + 1, { cat: 'ambiente', ref: 30, rolloff: 0.45 }), t * 1000)); R.angelusT = Date.now(); }
  function descartarInterior(R) { if (!R.int) return; C.descartarGrupo(R.int.g, R.int.mats); R.int = null; R.assentos = null; R.biblias = null; R.manchas = null; if (window.Estruturas) Estruturas.extra(R.obj, 'interior', null); }
  function descartar(R) { if (R.voz) R.voz.congelar(); ambiente(R, false); descartarInterior(R); if (R.vsalvo) R.vsalvo.mats.forEach((m) => { try { if (m.map) m.map.dispose(); m.dispose(); } catch (e) { /* ignora */ } }); }

  /* ═════════════════════════════ estruturas (colisão) ═════════════════════════════ */
  function estruturas(o) {
    const t = TIPOS[o.tipo], d = OD.REG[o.tipo] && OD.REG[o.tipo].modelos.padrao, W = +o.largura || d.w, D = +o.profundidade || d.d, Lo = LAY(o.tipo, W, D), out = { paredes: [], lajes: [], rampas: [], blocos: [] }, B = Lo.B, y0 = Lo.y0, H = y0 + Lo.Hn, zF = Lo.zF;
    const z0 = t.abobada === 'parabolica' ? -D / 2 + 1 : Lo.z0 - (t.ab === 'reta' ? t.abD : t.ab ? t.abD * 0.8 : 0), xw = t.abobada === 'cupula' ? B / 2 : B / 2, wP = t.torres === 'espadana' ? 1.6 : t.torres === 'cruz' ? 3.6 : 2.6;
    const temCap = t.capela && t.abobada !== 'parabolica' && t.abobada !== 'cupula', cz = Lo.z0 + 1.5 * Lo.lb, cw = Math.min(Lo.lb * 0.8, 6), lc = t.capela === 'esq' ? -1 : 1;
    [-1, 1].forEach((sx) => { const x = sx * xw; if (temCap && sx === lc) { out.paredes.push([x, z0, x, cz - cw / 2, 0, H, 0.5], [x, cz + cw / 2, x, zF, 0, H, 0.5], [x, cz - cw / 2 - 0.3, x + sx * 5, cz - cw / 2 - 0.3, 0, H, 0.4], [x + sx * 5, cz - cw / 2 - 0.3, x + sx * 5, cz + cw / 2 + 0.3, 0, H, 0.4], [x, cz + cw / 2 + 0.3, x + sx * 5, cz + cw / 2 + 0.3, 0, H, 0.4]); out.lajes.push({ x: x + sx * 2.5, z: cz, w: 5, d: cw + 0.6, y: y0 }); } else out.paredes.push([x, z0, x, zF, 0, H, 0.5]); });
    out.paredes.push([-xw, z0, xw, z0, 0, H, 0.5], [-xw, zF, -wP / 2, zF, 0, H, 0.5], [wP / 2, zF, xw, zF, 0, H, 0.5]);
    if (t.torres === 'lateral') out.blocos.push({ x: B / 2 + 3.2, z: zF - 3.2, w: 6, d: 6, y0: 0, y1: y0 + Lo.Hn * 2 });
    out.lajes.push({ x: 0, z: (zF + z0) / 2, w: 2 * xw, d: zF - z0, y: y0 }); out.lajes.push({ x: 0, z: (zF + (-D / 2)) / 2, w: B + 2, d: zF + D / 2, y: y0 });
    out.rampas.push({ x: 0, z: zF + t.adroD / 2 + 0.2, w: Math.min(B, 12), d: t.adroD - 0.4, y0: 0, y1: y0, eixo: 'z', sobe: -1 });
    return out;
  }
  if (window.Estruturas) Estruturas.registrar(/^(igreja|templo|capela)-/, estruturas);

  /* ═════════════════════════════ assentos, Bíblias, leitor ═════════════════════════════ */
  function maisProximo(view, lista, alcance) {
    const cam = view && view._camera; if (!cam || view._sentado) return null; let melhor = null;
    RT.forEach((R) => { if (!R.int || !R[lista] || !R[lista].length) return; const pc = C.camLocal(R, cam).clone(), ah = C.camLocal(R, { x: cam.x - Math.sin(cam.yaw || 0), y: cam.y, z: cam.z + Math.cos(cam.yaw || 0) }), dx0 = ah.x - pc.x, dz0 = ah.z - pc.z, n0 = Math.hypot(dx0, dz0) || 1;
      R[lista].forEach((a) => { const dx = a.x - pc.x, dz = a.z - pc.z, d = Math.hypot(dx, dz); if (d > alcance || d < 0.05) return; const cos = (dx * dx0 + dz * dz0) / (d * n0); if (cos < 0.5) return; const sc = d - cos * 0.6; if (!melhor || sc < melhor.sc) melhor = { R, a, sc }; }); });
    return melhor;
  }
  function sentar(view, s) {
    const R = s.R, a = s.a, T = R.T; R.g.updateWorldMatrix(true, false); const p = new T.Vector3(a.x, R.L.y0, a.z).applyMatrix4(R.g.matrixWorld), f = new T.Vector3(a.fx, 0, a.fz).transformDirection(R.g.matrixWorld), yOlho = p.y + a.alt + 0.74;
    view._sentado = { o: R.obj, x: p.x, z: p.z, y: yOlho, chao: p.y, fx: f.x, fz: f.z, biblioteca: true }; Object.assign(view._camera, { x: p.x, z: p.z, y: yOlho, yaw: Math.atan2(-f.x, f.z), pitch: -0.05 });
    C.toast('⛪ Sentado. E (ou andar) para levantar.');
  }
  function abrirLeitor(R, livro) {
    fecharLeitor(); const w = document.createElement('div'); w.className = 'civ-modal'; w.id = 'igr-leitor';
    const linhas = VERS.map((v, i) => { const tx = _textos[chaveV(v)] || {}; return '<div class="igr-v"><div><b>' + C.esc(v[3]) + '</b> <a href="' + linkBO(v, 'arc') + '" target="_blank" rel="noopener">ARC ↗</a> · <a href="' + linkBO(v, 'ntlh') + '" target="_blank" rel="noopener">NTLH ↗</a> · <a href="' + linkBC(v, 'arc') + '" target="_blank" rel="noopener">bible.com ↗</a> <button type="button" class="btn btn-sm" data-ouvir="' + i + '">🔊</button></div><div class="igr-par">Paráfrase do app: ' + C.esc(v[4]) + '</div><label>ARC (cole o texto): <textarea data-arc="' + i + '" rows="2">' + C.esc(tx.arc || '') + '</textarea></label><label>NTLH (cole o texto): <textarea data-ntlh="' + i + '" rows="2">' + C.esc(tx.ntlh || '') + '</textarea></label></div>'; }).join('');
    w.innerHTML = '<div class="civ-modal-caixa"><div style="display:flex;justify-content:space-between;align-items:center"><b>📖 ' + C.esc(livro ? livro.titulo : 'Bíblia') + ' — versículos da voz "Está escrito:"</b><button type="button" class="btn btn-sm" data-x>✕</button></div><div style="font-size:12px;opacity:.85;margin:6px 0">As versões Almeida Revista e Corrigida (ARC) e Nova Tradução na Linguagem de Hoje (NTLH) são da Sociedade Bíblica do Brasil e têm direitos autorais: o app traz as referências e paráfrases próprias. Fonte dos textos indicada: <a href="https://www.bibliaonline.com.br/arc" target="_blank" rel="noopener">bibliaonline.com.br</a> (e <a href="https://www.bible.com/pt/bible/212" target="_blank" rel="noopener">bible.com</a>). Cole os textos abaixo para a voz lê-los — ficam gravados nas configurações deste navegador e valem para todas as igrejas.</div>' + linhas + '<div style="margin-top:8px"><button type="button" class="btn btn-primary btn-sm" data-salvar>💾 Gravar textos</button></div></div>';
    document.body.appendChild(w); w.querySelector('[data-x]').onclick = fecharLeitor; w.onclick = (e) => { if (e.target === w) fecharLeitor(); };
    w.querySelector('[data-salvar]').onclick = () => { w.querySelectorAll('textarea').forEach((ta) => { const i = +(ta.dataset.arc != null ? ta.dataset.arc : ta.dataset.ntlh), k = chaveV(VERS[i]), campo = ta.dataset.arc != null ? 'arc' : 'ntlh'; _textos[k] = Object.assign({}, _textos[k] || {}, { [campo]: ta.value.trim() }); }); salvarTextos(); C.toast('📖 Textos gravados.', 'ok'); };
    w.querySelectorAll('[data-ouvir]').forEach((b) => { b.onclick = () => { if (R && R.voz) R.voz.citar(+b.dataset.ouvir); }; });
  }
  function fecharLeitor() { const w = document.getElementById('igr-leitor'); if (w) w.remove(); }

  /* ═════════════════════════════ registro e painel ═════════════════════════════ */
  function painel(obj) {
    const t = TIPOS[obj.tipo], ig = obj.igreja || {}, R = RT.get(obj.id);
    return '<div class="map-panel-section igrejaPainel"><div class="map-panel-section-title">⛪ ' + C.esc(t.rot.split(' (')[0]) + '</div><div style="font-size:12px;line-height:1.45;margin-bottom:6px">' + C.esc(t.info) + '</div>'
      + '<label class="map-panel-field">Intervalo da voz "Está escrito:" (s) <input type="number" class="input" data-int min="20" max="1800" step="10" value="' + (+ig.intervalo || 90) + '" style="width:80px"></label>'
      + '<label class="map-panel-field"><input type="checkbox" data-voz' + (ig.voz !== false ? ' checked' : '') + '> Voz das Escrituras ativa (só com a câmera dentro da igreja)</label>'
      + '<label class="map-panel-field"><input type="checkbox" data-amb' + (ig.ambiente !== false ? ' checked' : '') + '> Som ambiente (' + ({ orgao: 'órgão', coro: 'coro em uníssono', teclado: 'teclado' })[t.amb] + ')</label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn btn-primary btn-sm" data-citar>📖 Citar agora</button><button type="button" class="btn btn-sm" data-leitor>📖 Versículos (ARC/NTLH)</button>' + (t.sinos ? '<button type="button" class="btn btn-sm" data-sinos>🔔 Tocar o Ângelus</button>' : '') + '</div>'
      + (R && R.ultimaCitacao ? '<div style="font-size:11px;opacity:.75;margin-top:4px">Última citação: ' + C.esc(R.ultimaCitacao.ref) + '</div>' : '') + '</div>';
  }
  function wire(panel, obj) {
    const q = (s) => panel.querySelector('.igrejaPainel ' + s); if (!q('[data-citar]')) return; const grav = (p) => { const v = Object.assign({}, obj.igreja || {}, p); obj.igreja = v; if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, { igreja: v }); };
    q('[data-int]').onchange = (e) => grav({ intervalo: cl(+e.target.value || 90, 20, 1800) }); q('[data-voz]').onchange = (e) => grav({ voz: e.target.checked }); q('[data-amb]').onchange = (e) => { grav({ ambiente: e.target.checked }); const R = RT.get(obj.id); if (R && R.int) { ambiente(R, false); if (e.target.checked) ambiente(R, true); } };
    q('[data-citar]').onclick = () => { const R = RT.get(obj.id); if (R && R.voz) R.voz.citar(); else C.toast('Abra o "Ver em 3D" para ouvir a voz.', 'warn'); };
    q('[data-leitor]').onclick = () => abrirLeitor(RT.get(obj.id), null);
    const sb = q('[data-sinos]'); if (sb) sb.onclick = () => { const R = RT.get(obj.id); if (R && R.vsalvo && R.vsalvo.sinos.length) angelus(R); else C.toast('Abra o "Ver em 3D" para ouvir os sinos.', 'warn'); };
  }
  Object.keys(TIPOS).forEach((tipo) => {
    const t = TIPOS[tipo];
    OD.registrar(tipo, { rotulo: t.rot, padrao: 'padrao', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire,
      modelos: { padrao: { rotulo: t.rot + ' — ' + t.W + ' × ' + t.D + ' m', w: t.W, d: t.D, h: t.Hn * 2,
        build(P, c) { exterior(P, c, tipo); },
        depois(g0, c) { if (c.wf) return; const ant = RT.get(c.obj.id); if (ant) descartar(ant); const R = { id: c.obj.id, obj: c.obj, tipo, g: g0, eng: c.engine, T: c.T, L: LAY(tipo, c.W, c.D), int: null, vsalvo: _vivos.get(c.obj.id) || { mats: [], vitrais: [], sinos: [] } }; _vivos.delete(c.obj.id); R.voz = new ChurchScriptureVoice(R); RT.set(c.obj.id, R); } } } });
    C.definirCategoria(tipo);
    C.docs(tipo, { r: t.rot + '. ' + t.info, u: 'No 3D, entre pela porta da fachada (escadaria do adro): o interior monta sozinho. E perto de um banco senta; E perto de uma Bíblia abre o leitor. A voz "Está escrito:" cita um versículo no intervalo do painel. Os vitrais brilham na face voltada para o Sol e projetam manchas coloridas no chão.', m: 'Textos bíblicos: Almeida Revista e Corrigida (ARC) e Nova Tradução na Linguagem de Hoje (NTLH), Sociedade Bíblica do Brasil — fonte indicada para consulta: bibliaonline.com.br (também bible.com/pt/bible/212 e /211). O app traz referências e paráfrases próprias; os textos das versões podem ser colados no painel "📖 Versículos". Pesquisa: assets/pesquisas §50.' });
  });
  function registrarE() {
    const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true;
    const res0 = I.resolver;
    /* olhando para baixo (para a prateleira do banco) → a Bíblia; senão → sentar (e a Bíblia se não houver banco perto) */
    I.resolver = function (view) {
      const r = res0.call(this, view); if (r) return r; const baixo = view && view._camera && (view._camera.pitch || 0) > 0.3;
      const bib = () => { const b = maisProximo(view, 'biblias', 1.3); return b ? { id: 'biblia-igreja', m: null, rotulo: 'abrir a Bíblia', executar: () => abrirLeitor(b.R, b.a) } : null; }, sen = () => { const s = maisProximo(view, 'assentos', 1.6); return s ? { id: 'sentar-igreja', m: null, rotulo: 'sentar no banco', executar: () => sentar(view, s) } : null; };
      return baixo ? (bib() || sen()) : (sen() || bib());
    };
  }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1700);
  window.ODIgrejas = { RT, TIPOS, VERS, LAY, BookEntity, ChurchScriptureVoice, abrirLeitor, fecharLeitor, linkBO, linkBC, estruturas, maisProximo, angelus, textos: () => _textos };
})();
