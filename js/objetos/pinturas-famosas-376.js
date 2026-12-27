/* =====================================================================================================================
 * js/objetos/pinturas-famosas-376.js — [376ª] PINTURAS FAMOSAS EM DOMÍNIO PÚBLICO — window.PinturasFamosas376.
 *
 * Pedido: "Sobre novos objetos, quadros. Quadros de domínio público. Quadros que são considerados pinturas famosas. Implemente as molduras e o
 * tipo de pintura aplicada ao tipo de tecido ou anteparo de pintura que foi usado de acordo com o quadro."
 *
 * Cada obra tem a medida real, o suporte real e a técnica: tela em chassi (com cunhas, tachas e o avesso do linho), painel de álamo, nogueira ou
 * carvalho (com travessas atrás), cartão, papel japonês com vidro e passe-partout, reboco (as duas pinturas murais) e o escudo convexo da Medusa.
 * O relevo da superfície muda com o suporte: trama, pinceladas grossas, craquelado, fibra do papel, reboco. As molduras são peças em
 * meia-esquadria com perfil próprio e entalhe em relevo; o painel deixa trocar ou tirar a moldura.
 * As imagens ficam em assets/pinturas/<obra>.js (base64: em file:/// o 3D não pode usar imagem solta do disco) e só carregam quando a obra aparece.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /* chave: título | autor | ano | técnica e suporte (texto) | museu | superfície | suporte | largura cm | altura cm | moldura | aba da moldura cm | sobre a moldura */
  const L = {
    monalisa: 'Mona Lisa (La Gioconda)|Leonardo da Vinci|c. 1503 a 1519|Óleo sobre painel de álamo|Museu do Louvre, Paris|craquele|alamo|53|77|cassetta|15|Renascentista entalhada e dourada, no tipo da que o Louvre usa. O painel tem travessas atrás e uma rachadura presa por encaixe de nogueira.',
    ceia: 'A Última Ceia|Leonardo da Vinci|c. 1495 a 1498|Têmpera e óleo sobre reboco seco (não é afresco)|Santa Maria delle Grazie, Milão|reboco|mural|880|460|nenhuma|0|Pintada direto na parede do refeitório: não tem moldura.',
    arminho: 'Dama com arminho|Leonardo da Vinci|c. 1489 a 1491|Óleo sobre painel de nogueira|Museu Czartoryski, Cracóvia|craquele|nogueira|39.3|54|cassetta|9|Renascentista dourada, tipo da época.',
    venus: 'O nascimento de Vênus|Sandro Botticelli|c. 1485|Têmpera sobre tela|Galeria Uffizi, Florença|telafina|tela|278.5|172.5|cassetta|14|Renascentista dourada, tipo da época.',
    primavera: 'A Primavera|Sandro Botticelli|c. 1480|Têmpera gorda sobre painel de álamo|Galeria Uffizi, Florença|craquele|alamo|319|207|cassetta|14|Renascentista dourada, tipo da época.',
    arnolfini: 'O casal Arnolfini|Jan van Eyck|1434|Óleo sobre painel de carvalho|National Gallery, Londres|craquele|carvalho|60|82.2|flamenga|8|Flamenga de carvalho com chanfro e filete dourado, tipo da época (a original se perdeu).',
    bosch: 'O jardim das delícias terrenas|Hieronymus Bosch|c. 1490 a 1510|Óleo sobre painéis de carvalho|Museu do Prado, Madri|craquele|carvalho|390|220|flamenga|8|Tríptico: as duas abas fecham com o E e mostram a criação do mundo em tons de cinza-esverdeado no lado de fora.',
    adao: 'A criação de Adão|Michelangelo|c. 1511|Afresco (pigmento sobre reboco úmido)|Capela Sistina, Vaticano|reboco|mural|570|280|nenhuma|0|Pintada no teto da capela: não tem moldura.',
    doni: 'Tondo Doni (Sagrada Família)|Michelangelo|c. 1505 a 1506|Têmpera gorda sobre madeira, redondo|Galeria Uffizi, Florença|craquele|alamo|120|120|tondo|22|A moldura original, talhada por Francesco del Tasso, com cinco cabeças (Cristo e quatro profetas) entre grotescos e folhagens.',
    sistina: 'Madona Sistina|Rafael|1512 a 1513|Óleo sobre tela|Gemäldegalerie, Dresden|tela|tela|196|265|cassetta|16|Renascentista dourada, no tipo da que o museu usa.',
    babel: 'A torre de Babel|Pieter Bruegel, o Velho|1563|Óleo sobre painel de carvalho|Museu de História da Arte, Viena|craquele|carvalho|155|114|flamenga|10|Flamenga com filete dourado, tipo da época.',
    neve: 'Os caçadores na neve|Pieter Bruegel, o Velho|1565|Óleo sobre painel de carvalho|Museu de História da Arte, Viena|craquele|carvalho|162|117|flamenga|10|Flamenga com filete dourado, tipo da época.',
    mateus: 'A vocação de São Mateus|Caravaggio|1599 a 1600|Óleo sobre tela|Igreja de São Luís dos Franceses, Roma|tela|tela|340|322|lisa|10|Na capela ela fica encaixada na arquitetura; aqui, um filete dourado simples.',
    medusa: 'Medusa|Caravaggio|c. 1597|Óleo sobre tela colada em escudo convexo de álamo|Galeria Uffizi, Florença|telafina|escudo|55|60|nenhuma|0|É um escudo de desfile: a tela cobre a madeira curva, com aro, e atrás ficam as correias do braço.',
    meninas: 'As meninas|Diego Velázquez|1656|Óleo sobre tela|Museu do Prado, Madri|tela|tela|281.5|320.5|espanhola|14|Preta com filetes dourados, do gosto espanhol do século XVII.',
    ronda: 'A ronda noturna|Rembrandt|1642|Óleo sobre tela|Rijksmuseum, Amsterdã|tela|tela|453.5|379.5|ebano|16|Holandesa de madeira escurecida com frisos ondulados, tipo da época.',
    anatomia: 'A lição de anatomia do Dr. Tulp|Rembrandt|1632|Óleo sobre tela|Mauritshuis, Haia|tela|tela|216.5|169.5|ebano|13|Holandesa de madeira escurecida com frisos ondulados, tipo da época.',
    brinco: 'Moça com brinco de pérola|Johannes Vermeer|c. 1665|Óleo sobre tela|Mauritshuis, Haia|telafina|tela|39|44.5|barroca|9|Entalhada e dourada, provavelmente do século XVII, comprada para o quadro em 1954.',
    goya: 'O 3 de maio de 1808 em Madri|Francisco de Goya|1814|Óleo sobre tela|Museu do Prado, Madri|tela|tela|347|268|imperio|13|Neoclássica dourada com palmetas nos cantos, tipo da época.',
    liberdade: 'A liberdade guiando o povo|Eugène Delacroix|1830|Óleo sobre tela|Museu do Louvre, Paris|tela|tela|325|260|imperio|14|Neoclássica dourada com palmetas nos cantos, tipo da época.',
    onda: 'A grande onda de Kanagawa|Katsushika Hokusai|c. 1831|Xilogravura colorida, tinta sobre papel japonês|Museu Metropolitano, Nova York, e outros|papel|papel|37.9|25.7|passe|2|Papel solto, guardado hoje com passe-partout, moldura fina de madeira e vidro.',
    temerario: 'O Temerário|William Turner|1839|Óleo sobre tela|National Gallery, Londres|empasto|tela|121.6|90.7|barroca|14|Dourada e entalhada, tipo da época.',
    delaware: 'Washington atravessando o Delaware|Emanuel Leutze|1851|Óleo sobre tela|Museu Metropolitano, Nova York|tela|tela|647.7|378.5|imperio|26|Dourada larga; a do museu refaz a de 1864, com águia e troféus no alto, que aqui não foram feitos.',
    bar: 'Um bar no Folies-Bergère|Édouard Manet|1882|Óleo sobre tela|Courtauld Gallery, Londres|empasto|tela|130|96|barroca|13|Francesa dourada, tipo usado pelos marchands da época.',
    impressao: 'Impressão, nascer do sol|Claude Monet|1872|Óleo sobre tela|Museu Marmottan Monet, Paris|empasto|tela|63|48|barroca|11|No estilo Luís XIV, entalhada e dourada, como a do museu.',
    ninfeias: 'Nenúfares|Claude Monet|1916|Óleo sobre tela|Museu Nacional de Arte Ocidental, Tóquio|empasto|tela|201|200.5|filete|3|Filete fino. No ateliê de Monet as telas ficavam sem moldura.',
    moulin: 'Baile no Moulin de la Galette|Pierre-Auguste Renoir|1876|Óleo sobre tela|Museu d’Orsay, Paris|empasto|tela|175|131|barroca|14|Francesa dourada, tipo usado pelos marchands da época.',
    asnieres: 'Um banho em Asnières|Georges Seurat|1884|Óleo sobre tela|National Gallery, Londres|empasto|tela|300|201|branca|12|Branca, lisa e larga, como as que Seurat preferia.',
    noite: 'A noite estrelada|Vincent van Gogh|1889|Óleo sobre tela|Museu de Arte Moderna, Nova York|grosso|tela|92.1|73.7|natural|5|Madeira simples sem dourado, como Van Gogh pedia nas cartas.',
    girassois: 'Girassóis|Vincent van Gogh|1888|Óleo sobre tela|National Gallery, Londres|grosso|tela|73|92.1|italiana|8|Italiana simples do século XVII, com marcas de cupim, no tipo da que o museu usa.',
    quarto: 'O quarto em Arles|Vincent van Gogh|1888|Óleo sobre tela|Museu Van Gogh, Amsterdã|grosso|tela|91.3|72.4|natural|5|Madeira simples sem dourado, como Van Gogh pedia nas cartas.',
    grito: 'O grito|Edvard Munch|1893|Óleo, têmpera e pastel sobre cartão|Museu Nacional, Oslo|cartao|cartao|73.5|91|lisa|6|Lisa. O cartão cru aparece entre as pinceladas.',
    cezanne: 'Os jogadores de cartas|Paul Cézanne|c. 1892 a 1896|Óleo sobre tela|Museu d’Orsay, Paris|empasto|tela|57|47.5|barroca|9|Francesa dourada, tipo usado pelos marchands da época.',
    cigana: 'A cigana adormecida|Henri Rousseau|1897|Óleo sobre tela|Museu de Arte Moderna, Nova York|tela|tela|200.7|129.5|lisa|7|Lisa, dourada.' };
  const LISTA = Object.keys(L).map((k) => { const v = L[k].split('|'); return { k, t: v[0], autor: v[1], ano: v[2], tec: v[3], museu: v[4], sup: v[5], base: v[6], w: +v[7] / 100, h: +v[8] / 100, mold: v[9], b: +v[10] / 100, nota: v[11] }; }), POR = Object.fromEntries(LISTA.map((a) => [a.k, a]));
  const MOLD = { cassetta: 'Renascentista entalhada e dourada', flamenga: 'Flamenga escura com filete dourado', ebano: 'Holandesa preta de frisos ondulados', espanhola: 'Espanhola preta e dourada', barroca: 'Barroca dourada (Luís XIV)', imperio: 'Neoclássica dourada', italiana: 'Italiana simples', natural: 'Madeira simples', branca: 'Branca e lisa', lisa: 'Dourada lisa', filete: 'Filete fino', nenhuma: 'Sem moldura' };
  /* perfil: [posição na aba (0 = fora, 1 = junto da pintura), altura (0 = parede, 1 = ponto mais alto), material do trecho que COMEÇA no ponto] */
  const PERF = {
    cassetta: [[0, 0, 'o'], [0, 0.72, 'o'], [0.05, 0.86, 'folhas'], [0.2, 1, 'o'], [0.25, 0.94, 'o'], [0.27, 0.74, 'acanto'], [0.74, 0.74, 'o'], [0.76, 0.84, 'ovas'], [0.92, 0.72, 'o'], [1, 0.58, 'o']],
    flamenga: [[0, 0, 'e'], [0, 0.9, 'e'], [0.06, 1, 'e'], [0.46, 1, 'e'], [0.52, 0.93, 'o'], [0.6, 0.93, 'e'], [0.9, 0.62, 'o'], [1, 0.58, 'o']],
    ebano: [[0, 0, 'p'], [0, 0.5, 'p'], [0.06, 0.56, 'onda'], [0.2, 0.6, 'p'], [0.24, 0.72, 'p'], [0.5, 0.98, 'onda'], [0.66, 1, 'p'], [0.7, 0.86, 'p'], [0.88, 0.68, 'onda'], [0.97, 0.6, 'p'], [1, 0.58, 'p']],
    espanhola: [[0, 0, 'p'], [0, 0.8, 'o'], [0.06, 0.92, 'o'], [0.14, 0.92, 'p'], [0.2, 0.78, 'p'], [0.72, 0.78, 'folhas'], [0.86, 0.94, 'o'], [0.94, 0.7, 'o'], [1, 0.58, 'o']],
    barroca: [[0, 0, 'o'], [0, 0.4, 'o'], [0.05, 0.62, 'folhas'], [0.18, 0.86, 'acanto'], [0.42, 1, 'o'], [0.48, 0.94, 'o'], [0.6, 0.76, 'acanto'], [0.8, 0.72, 'o'], [0.83, 0.8, 'ovas'], [0.95, 0.68, 'o'], [1, 0.58, 'o']],
    imperio: [[0, 0, 'o'], [0, 0.84, 'o'], [0.05, 0.98, 'o'], [0.14, 1, 'o'], [0.2, 0.9, 'o'], [0.45, 0.74, 'o'], [0.68, 0.7, 'folhas'], [0.82, 0.74, 'o'], [0.88, 0.66, 'ovas'], [0.97, 0.62, 'o'], [1, 0.58, 'o']],
    italiana: [[0, 0, 'v'], [0, 0.7, 'v'], [0.1, 0.92, 'v'], [0.26, 0.98, 'v'], [0.34, 0.82, 'v'], [0.72, 0.8, 'o'], [0.8, 0.9, 'o'], [0.92, 0.7, 'o'], [1, 0.58, 'o']],
    natural: [[0, 0, 'n'], [0, 0.94, 'n'], [0.06, 1, 'n'], [0.86, 1, 'n'], [0.92, 0.94, 'n'], [1, 0.58, 'n']],
    branca: [[0, 0, 'b'], [0, 0.96, 'b'], [0.02, 1, 'b'], [0.86, 1, 'b'], [0.88, 0.9, 'b'], [0.98, 0.9, 'b'], [1, 0.58, 'b']],
    lisa: [[0, 0, 'o'], [0, 0.8, 'o'], [0.14, 0.98, 'o'], [0.3, 1, 'o'], [0.42, 0.86, 'o'], [0.85, 0.7, 'o'], [1, 0.58, 'o']],
    filete: [[0, 0, 'n'], [0, 0.96, 'n'], [0.08, 1, 'n'], [0.92, 1, 'n'], [1, 0.58, 'n']],
    passe: [[0, 0, 'n'], [0, 0.94, 'n'], [0.1, 1, 'n'], [0.9, 1, 'n'], [1, 0.8, 'n']],
    tondo: [[0, 0, 'o'], [0, 0.5, 'o'], [0.04, 0.7, 'folhas'], [0.16, 0.82, 'o'], [0.19, 0.66, 'acanto'], [0.74, 0.62, 'o'], [0.77, 0.8, 'ovas'], [0.9, 0.7, 'o'], [1, 0.58, 'o']] };

  /* ─────────────── imagens ─────────────── */
  const packs = new Map(), imgs = new Map(), arq = (k) => (k.indexOf('bosch') === 0 ? 'bosch' : k);
  function pacote(k) {
    const p = arq(k);
    if (!packs.has(p)) packs.set(p, new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/pinturas/' + p + '.js'; s.onload = () => ok(); s.onerror = () => { packs.delete(p); no(new Error('imagem da pintura não encontrada')); }; document.head.appendChild(s); })); return packs.get(p);
  }
  function imagem(k) {
    if (imgs.has(k)) return imgs.get(k);
    const r = pacote(k).then(() => { const im = new Image(); im.src = 'data:image/jpeg;base64,' + window.PinturasDados376[k]; return im.decode().then(() => im); }); r.catch(() => imgs.delete(k)); imgs.set(k, r); return r;
  }
  const quadroNovo = () => { const V = window.View3D; try { if (V && V._engine && V._engine.pedirQuadro) V._engine.pedirQuadro(); } catch (e) { /* ignora */ } };
  const srgb = (T, t) => { if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t; };
  const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const marcar = (m, n) => { m.userData.odCompartilhado = true; m.userData.manterTextura = true; m.name = n; return m; };
  const memo = new Map(), uma = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  function lona(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
  const tile = (T, c) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };

  /* ─────────────── relevo de cada superfície: ladrilho de 16 cm ─────────────── */
  const TIL = 0.16;
  const relevo = (T, sup) => uma('rel|' + sup, () => tile(T, lona(512, 512, (g, w, h) => {
    const r = rnd(sup.length * 977 + 3); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    const volta = (f) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { g.save(); g.translate(i * w, j * h); f(); g.restore(); } };
    const trama = (p, f) => { for (let y = 0; y < h; y += p) for (let x = 0; x < w; x += p) { const a = ((x + y) / p) % 2 === 0; g.fillStyle = a ? 'rgba(255,255,255,' + f * (0.7 + r() * 0.6) + ')' : 'rgba(0,0,0,' + f * (0.7 + r() * 0.6) + ')'; g.fillRect(x, y, a ? p : p - 1, a ? p - 1 : p); } };
    const racha = (n, comp, vert, esc) => { g.strokeStyle = 'rgba(0,0,0,' + esc + ')'; g.lineWidth = 1; for (let i = 0; i < n; i++) { const P = [[r() * w, r() * h]]; let a = vert ? Math.PI / 2 + (r() - 0.5) * 0.5 : r() * 6.28; for (let k = 0; k < 7; k++) { const u = P[P.length - 1]; a += (r() - 0.5) * 0.7; P.push([u[0] + Math.cos(a) * comp, u[1] + Math.sin(a) * comp]); } volta(() => { g.beginPath(); P.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }); } };
    const golpes = (n, lg, cp, f) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = r() * 6.28, l = cp * (0.6 + r()), c = (r() - 0.5) * l, dx = Math.cos(a), dy = Math.sin(a), e = lg * (0.7 + r() * 0.6); volta(() => { for (let k = -1; k <= 1; k++) { g.strokeStyle = k === 0 ? 'rgba(255,255,255,' + f + ')' : 'rgba(0,0,0,' + f * 0.7 + ')'; g.lineWidth = e / 3; const ox = -dy * k * e / 3, oy = dx * k * e / 3; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + dx * l / 2 - dy * c + ox, y + dy * l / 2 + dx * c + oy, x + dx * l + ox, y + dy * l + oy); g.stroke(); } }); } };
    if (sup === 'tela') { trama(4, 0.2); racha(38, 16, false, 0.3); } else if (sup === 'telafina') { trama(2, 0.14); racha(46, 12, false, 0.34); } else if (sup === 'empasto') { trama(4, 0.14); golpes(420, 9, 42, 0.32); } else if (sup === 'grosso') golpes(560, 17, 70, 0.55);
    else if (sup === 'craquele') { racha(150, 15, true, 0.42); racha(120, 11, false, 0.34); } else if (sup === 'cartao') { for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)'; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1); } golpes(120, 7, 80, 0.16); }
    else if (sup === 'reboco') { for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * h, q = 2 + r() * 10, v = r() < 0.5; volta(() => { g.fillStyle = v ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.09)'; g.beginPath(); g.arc(x, y, q, 0, 6.3); g.fill(); }); } racha(16, 40, false, 0.45); } else for (let i = 0; i < 2600; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.1)'; g.beginPath(); const x = r() * w, y = r() * h, a = r() * 6.3; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke(); }
  })));
  const FORCA = { tela: 1.4, telafina: 1, empasto: 1.6, grosso: 2.4, craquele: 1.6, cartao: 1.2, reboco: 5, papel: 0.7 }, RUG = { tela: 0.42, telafina: 0.5, empasto: 0.5, grosso: 0.55, craquele: 0.4, cartao: 0.88, reboco: 0.95, papel: 0.92 };
  function matPintura(T, k, a, w, h, zoom) {   /* a imagem cobre a medida real da obra (corta a sobra, não estica) */
    return uma('pin|' + k, () => {
      const pr = w / h, W = pr >= 1 ? 1024 : Math.round(1024 * pr), H = pr >= 1 ? Math.round(1024 / pr) : 1024, cv = lona(W, H, (g) => { g.fillStyle = '#6d604c'; g.fillRect(0, 0, W, H); }), tx = srgb(T, new T.CanvasTexture(cv)); tx.anisotropy = 8;
      const bp = relevo(T, a.sup).clone(); bp.repeat.set(w / TIL, h / TIL); bp.needsUpdate = true;
      const m = marcar(new T.MeshStandardMaterial({ map: tx, bumpMap: bp, bumpScale: FORCA[a.sup] || 1, roughness: RUG[a.sup] || 0.5, metalness: 0 }), 'pintura376');
      const TS = window.TexturasSoltas379;   /* [379ª] só para desenhar aqui: aberta fora do depósito do navegador e fechada em seguida */
      m.userData.pronto376 = (TS && TS.foto && !imgs.has(k) ? pacote(k).then(() => TS.foto(window.PinturasDados376[k])) : imagem(k)).then((im) => { const z = zoom || 1, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, e = Math.max(W / iw, H / ih) * z; cv.getContext('2d').drawImage(im, (W - iw * e) / 2, (H - ih * e) / 2, iw * e, ih * e); if (im.close) im.close(); tx.needsUpdate = true; quadroNovo(); }).catch(() => {}); return m; });
  }

  /* ─────────────── materiais da moldura ─────────────── */
  const DUR = [226, 178, 88], SOMB = [104, 68, 26];
  const DES = {   /* desenho em alturas (claro = alto) que se repete ao longo da régua */
    acanto: (g, w, h) => { g.lineCap = 'round'; [[20, '#666'], [12, '#aaa'], [5, '#eee']].forEach(([lw, c]) => { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); for (let x = -10; x <= w + 10; x += 6) { const y = h / 2 - Math.cos(x / w * 12.566) * -h * 0.34 * (Math.abs(Math.sin(x / w * 12.566)) * 0.4 + 0.6); x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }); const f = (x, s) => { g.save(); g.translate(x, h / 2); g.scale(1, s); [[26, '#777'], [16, '#bbb'], [7, '#fff']].forEach(([lw, c]) => { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(-w / 4, h * 0.3); g.bezierCurveTo(-w * 0.12, h * 0.42, w * 0.05, h * 0.25, w * 0.06, -h * 0.05); g.bezierCurveTo(w * 0.06, -h * 0.3, -w * 0.09, -h * 0.32, -w * 0.09, -h * 0.08); g.bezierCurveTo(-w * 0.09, h * 0.06, -w * 0.01, h * 0.05, -w * 0.02, -h * 0.05); g.stroke(); }); for (let i = 0; i < 4; i++) { const px = -w * 0.2 + i * w * 0.075, py = h * (0.33 - i * 0.03); [[15, '#999'], [8, '#eee']].forEach(([lw, c]) => { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + w * 0.03, py - h * 0.18, px - w * 0.025, py - h * 0.33); g.stroke(); }); } g.restore(); }; [-w / 4, w / 4, w * 0.75, w * 1.25].forEach((x, i) => f(x, i % 2 ? 1 : -1)); },
    folhas: (g, w, h) => { const n = 8, p = w / n; for (let i = 0; i <= n; i++) { [[1, '#888'], [0.72, '#ccc'], [0.35, '#fff']].forEach(([e, c]) => { g.fillStyle = c; g.beginPath(); g.moveTo(i * p, h); g.quadraticCurveTo(i * p - p * 0.62 * e, h * 0.45, i * p, h * (0.5 - 0.44 * e)); g.quadraticCurveTo(i * p + p * 0.62 * e, h * 0.45, i * p, h); g.fill(); }); g.fillStyle = '#222'; g.fillRect(i * p - 1, h * 0.25, 2, h * 0.75); } },
    ovas: (g, w, h) => { const n = 8, p = w / n; for (let i = 0; i <= n; i++) { const d = g.createRadialGradient(i * p, h / 2, 1, i * p, h / 2, p * 0.42); d.addColorStop(0, '#fff'); d.addColorStop(0.7, '#bbb'); d.addColorStop(1, '#555'); g.fillStyle = d; g.beginPath(); g.ellipse(i * p, h / 2, p * 0.33, h * 0.4, 0, 0, 6.3); g.fill(); g.fillStyle = '#ddd'; g.beginPath(); g.moveTo((i + 0.5) * p - 3, h * 0.12); g.lineTo((i + 0.5) * p + 3, h * 0.12); g.lineTo((i + 0.5) * p, h * 0.9); g.fill(); } },
    onda: (g, w, h) => { const n = 32; for (let x = 0; x < w; x++) { const v = Math.round(128 + 120 * Math.sin(x / w * n * 6.2832)); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x, 0, 1, h); } } };
  function matMoldura(T, id) {
    return uma('mol|' + id, () => {
      if (DES[id]) {
        const alt = lona(512, 128, (g, w, h) => { g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, w, h); DES[id](g, w, h); }), cor = lona(512, 128, (g, w, h) => { const d = alt.getContext('2d').getImageData(0, 0, w, h), r = rnd(71), a = id === 'onda' ? [22, 18, 16] : SOMB, b = id === 'onda' ? [62, 52, 46] : DUR; for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i] / 255, q = Math.min(1, 0.25 + v * 0.85) + (r() - 0.5) * 0.06; for (let j = 0; j < 3; j++) d.data[i + j] = a[j] + (b[j] - a[j]) * q; } g.putImageData(d, 0, 0); });
        return marcar(new T.MeshStandardMaterial({ map: srgb(T, tile(T, cor)), bumpMap: tile(T, alt), bumpScale: 3.5, roughness: id === 'onda' ? 0.36 : 0.46, metalness: id === 'onda' ? 0 : 0.22 }), 'moldura376-' + id); }
      const C = { o: [0xd6a850, 0.42, 0.25], e: [0x2f1f15, 0.5, 0], p: [0x1a1614, 0.34, 0], v: [0x5d3b20, 0.55, 0], n: [0xa67c4c, 0.66, 0], b: [0xeceae2, 0.62, 0] }[id];
      const veio = lona(256, 256, (g, w, h) => { const c = [C[0] >> 16, (C[0] >> 8) & 255, C[0] & 255], r = rnd(C[0] % 9973 + 7); g.fillStyle = 'rgb(' + c.join(',') + ')'; g.fillRect(0, 0, w, h); const f = id === 'n' || id === 'v' ? 0.2 : id === 'e' ? 0.25 : 0.07; for (let i = 0; i < 90; i++) { g.fillStyle = (r() < 0.55 ? 'rgba(0,0,0,' : 'rgba(255,235,200,') + r() * f + ')'; g.fillRect(0, r() * h, w, 1 + r() * 3); } if (id === 'v') for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(20,10,4,.8)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r(), 0, 6.3); g.fill(); } });
      return marcar(new T.MeshStandardMaterial({ map: srgb(T, tile(T, veio)), roughness: C[1], metalness: C[2] }), 'moldura376-' + id); });
  }
  const matPlano = (T, id) => uma('pla|' + id, () => {
    const C = { linho: 0xb7a17c, chassi: 0xc3a273, alamo: 0xa9845a, nogueira: 0x6f4d32, carvalho: 0x8d6a42, cartao: 0xa08c6c, reboco: 0xcbbfa6, couro: 0x5a3621, passe: 0xefeadd, ferro: 0x4a4744, fundo: 0x8a7350 }[id], c = [C >> 16, (C >> 8) & 255, C & 255];
    const t = lona(256, 256, (g, w, h) => { const r = rnd(id.length * 331 + 5); g.fillStyle = 'rgb(' + c.join(',') + ')'; g.fillRect(0, 0, w, h); if (id === 'linho') { for (let i = 0; i < w; i += 4) { g.fillStyle = 'rgba(60,40,15,' + (0.08 + r() * 0.14) + ')'; g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); } } else if (/alamo|nogueira|carvalho|chassi|fundo/.test(id)) { for (let i = 0; i < 110; i++) { g.fillStyle = (r() < 0.6 ? 'rgba(40,20,5,' : 'rgba(255,230,190,') + r() * 0.17 + ')'; g.fillRect(r() * w, 0, 1 + r() * 3, h); } if (id === 'alamo') for (let i = 0; i < 22; i++) { g.fillStyle = 'rgba(35,18,6,.85)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 0.8, 0, 6.3); g.fill(); } } else if (id !== 'passe') for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)'; g.fillRect(r() * w, r() * h, 2, 2); } });
    return marcar(new T.MeshStandardMaterial({ map: srgb(T, tile(T, t)), roughness: id === 'ferro' ? 0.5 : 0.86, metalness: 0 }), 'suporte376-' + id); });

  /* ─────────────── geometria ─────────────── */
  function geo(T, pos, uv) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); const ix = []; for (let i = 0; i < pos.length / 3; i += 4) ix.push(i, i + 1, i + 2, i, i + 2, i + 3); g.setIndex(ix); g.computeVertexNormals(); return g; }
  /** moldura em meia-esquadria (ret) ou redonda: o perfil corre pelas quatro réguas; cada trecho vai para o seu material */
  function moldura(P, T, id, W, H, b, D, cx, cy, z0, redonda, fd) {
    const perf = [[1, 0.55, fd || 'fundo'], [1, 0, fd || 'fundo']].concat(PERF[id]), N = redonda ? 64 : 4, por = {};
    const pt = (u, j) => { const e = u * b; if (redonda) { const a = -Math.PI / 2 + j / N * Math.PI * 2; return [Math.cos(a) * (W / 2 - e), Math.sin(a) * (H / 2 - e)]; } const x = W / 2 - e, y = H / 2 - e; return [[-x, -y], [x, -y], [x, y], [-x, y]][j % 4]; };
    for (let i = 0; i < perf.length - 1; i++) { const [u0, h0, m] = perf[i], [u1, h1] = perf[i + 1]; const S = por[m] || (por[m] = { p: [], u: [] }), til = DES[m] ? Math.max(0.02, Math.hypot((u1 - u0) * b, (h1 - h0) * D)) * 4 : 0.25;
      for (let j = 0; j < N; j++) { const A = pt(u0, j), B = pt(u0, j + 1), C = pt(u1, j + 1), E = pt(u1, j), z = z0 + h0 * D, zz = z0 + h1 * D; S.p.push(cx + A[0], cy + A[1], z, cx + B[0], cy + B[1], z, cx + C[0], cy + C[1], zz, cx + E[0], cy + E[1], zz);
        const ho = j % 2 === 0, s = j < 2 ? 1 : -1, co = (q) => (redonda ? 0 : (ho ? q[0] : q[1]) * s / til), nT = Math.max(1, Math.round(Math.PI * W / til)) / N; if (redonda) S.u.push(j * nT, 0, (j + 1) * nT, 0, (j + 1) * nT, 1, j * nT, 1); else { const v0 = DES[m] ? 0 : u0 * b / til, v1 = DES[m] ? 1 : u1 * b / til + Math.abs(h1 - h0) * D / til; S.u.push(co(A), v0, co(B), v0, co(C), v1, co(E), v1); } } }
    Object.keys(por).forEach((m) => P.add(geo(T, por[m].p, por[m].u), m === 'fundo' ? matPlano(T, 'fundo') : matMoldura(T, m), 0, 0, 0));
  }
  function disco(T, rx, ry, seg, z, anelZ) {   /* disco ou calota (anelZ = altura no centro) com UV plana */
    const an = anelZ ? 6 : 1, pos = [0, 0, z + (anelZ || 0)], uv = [0.5, 0.5], ix = []; for (let a = 1; a <= an; a++) for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, q = a / an; pos.push(Math.cos(t) * rx * q, Math.sin(t) * ry * q, z + (anelZ || 0) * (1 - q * q)); uv.push(0.5 + Math.cos(t) * q / 2, 0.5 + Math.sin(t) * q / 2); }
    const id = (a, i) => 1 + (a - 1) * (seg + 1) + i; for (let i = 0; i < seg; i++) { ix.push(0, id(1, i), id(1, i + 1)); for (let a = 1; a < an; a++) ix.push(id(a, i), id(a + 1, i), id(a + 1, i + 1), id(a, i), id(a + 1, i + 1), id(a, i + 1)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  /** ripa do chassi: mais larga junto ao pano; nenhuma face olha para a frente (de frente, uma lateral vista de quina atravessava a pintura em riscos) */
  function ripa(T, w, h, d) {
    const q = Math.min(d * 0.35, w * 0.2, h * 0.2), x = w / 2, y = h / 2, u = x - q, v = y - q, f = d / 2, pos = [], uv = [], deita = w > h; const face = (...ps) => ps.forEach((p) => { pos.push(p[0], p[1], p[2]); uv.push((deita ? p[1] : p[0]) / 0.25, (deita ? p[0] : p[1]) / 0.25); });
    face([u, -v, -f], [-u, -v, -f], [-u, v, -f], [u, v, -f]); face([x, -y, f], [-x, -y, f], [-u, -v, -f], [u, -v, -f]); face([-x, y, f], [x, y, f], [u, v, -f], [-u, v, -f]); face([-x, -y, f], [-x, y, f], [-u, v, -f], [-u, -v, -f]); face([x, y, f], [x, -y, f], [u, -v, -f], [u, v, -f]); return geo(T, pos, uv);
  }
  const uvEsc = (g, w, h, q) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / (q || 0.4), u.getY(i) * h / (q || 0.4)); return g; };
  /** o anteparo da pintura (tela em chassi, painel, cartão), com a frente em zp e o avesso visível por trás */
  function anteparo(P, T, a, w, h, cx, cy, z0, zp, solto) {
    const b = a.base;
    if (b === 'tela') {
      const li = matPlano(T, 'linho'), ch = matPlano(T, 'chassi'), esp = 0.002 + Math.min(0.012, Math.max(w, h) * 0.003), t = Math.min(0.06, w * 0.1), pf = Math.min(0.02, zp - z0 - esp - 0.002), zc = zp - esp - pf / 2;
      P.add(uvEsc(new T.PlaneGeometry(w - 0.002, h - 0.002), w, h), li, cx, cy, zp - esp, { ry: Math.PI });
      const bx = (ww, hh, x, y) => P.add(ripa(T, ww, hh, pf), ch, x, y, zc);
      [-1, 1].forEach((s) => { bx(w - 0.004, t, cx, cy + s * (h / 2 - t / 2 - 0.002)); bx(t, h - 2 * t - 0.004, cx + s * (w / 2 - t / 2 - 0.002), cy); });
      const nv = Math.floor(w / 1.1), nh = Math.floor(h / 1.4); for (let i = 1; i <= nv; i++) bx(t, h - 2 * t - 0.004, cx - w / 2 + w * i / (nv + 1), cy); if (!nv) for (let i = 1; i <= nh; i++) bx(w - 2 * t - 0.004, t, cx, cy - h / 2 + h * i / (nh + 1));
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => P.add(new T.BoxGeometry(t * 0.5, t * 0.16, 0.003), matPlano(T, 'carvalho'), cx + sx * (w / 2 - t * 1.22), cy + sy * (h / 2 - t * 1.1), zc - pf / 2 - 0.001, { rz: sx * sy * 0.5 }));   /* cunhas dos cantos */
      /* borda do pano dobrada sobre o chassi, com as tachas (aparece sem a moldura) */
      const bd = (ww, hh, x, y) => P.add(new T.BoxGeometry(ww, hh, pf + esp - 0.0006), li, x, y, zp - (pf + esp) / 2 - 0.0004); [-1, 1].forEach((s) => { bd(w, 0.002, cx, cy + s * (h / 2 - 0.001)); bd(0.002, h - 0.004, cx + s * (w / 2 - 0.001), cy); });
      if (solto) { const fe = matPlano(T, 'ferro'), n = Math.min(14, Math.max(3, Math.round(h / 0.12))); for (let i = 0; i < n; i++) [-1, 1].forEach((s) => P.add(new T.CylinderGeometry(0.004, 0.004, 0.0016, 6), fe, cx + s * (w / 2 + 0.0006), cy - h / 2 + h * (i + 0.5) / n, zp - pf / 2, { rz: Math.PI / 2 })); }
      return;
    }
    if (b === 'cartao' || b === 'papel') { P.add(new T.BoxGeometry(w - 0.001, h - 0.001, 0.005), matPlano(T, 'cartao'), cx, cy, zp - 0.003); return; }
    const md = matPlano(T, b), e = Math.min(0.02, zp - z0 - 0.012); P.add(uvEsc(new T.BoxGeometry(w - 0.001, h - 0.001, e), w, h, 0.5), md, cx, cy, zp - e / 2 - 0.0005);
    const n = h > 1.6 ? 5 : 4, tr = Math.min(0.06, h * 0.07); for (let i = 0; i < n; i++) P.add(new T.BoxGeometry(w * 0.94, tr, 0.008), matPlano(T, 'carvalho'), cx, cy - h / 2 + h * (i + 0.5) / n, zp - e - 0.0045);   /* travessas do avesso */
    if (a.k === 'monalisa') P.add(new T.BoxGeometry(0.03, 0.05, 0.003), matPlano(T, 'nogueira'), cx + 0.02, cy + h * 0.36, zp - e - 0.002);
  }
  const PLANO = (T, w, h) => new T.PlaneGeometry(w, h);
  function build(P, c, a) {
    const { K, T, W, H, D } = c, o = c.obj || {}, m = moldDe(o, a), z0 = -D / 2, esc = Math.min(W / dim(a, 0), H / dim(a, 1)), cy = H / 2;
    if (a.base === 'escudo') return escudo(P, c, a); if (a.k === 'bosch') return triptico(P, c, a);
    if (a.base === 'mural') {   /* o pedaço de reboco com a borda irregular onde a pintura termina */
      const r = rnd(a.k.length * 91), S = new T.Shape(), pts = [], n = 18, f = 0.05 * esc, w = W - 2 * f, h = H - 2 * f; const lado = (x0, y0, x1, y1, nx, ny) => { for (let i = 0; i < n; i++) { const t = i / n, q = f * (0.25 + 0.75 * r()); pts.push([x0 + (x1 - x0) * t + nx * q, y0 + (y1 - y0) * t + ny * q]); } }; lado(-w / 2, -h / 2, w / 2, -h / 2, 0, -1); lado(w / 2, -h / 2, w / 2, h / 2, 1, 0); lado(w / 2, h / 2, -w / 2, h / 2, 0, 1); lado(-w / 2, h / 2, -w / 2, -h / 2, -1, 0);
      pts.forEach((p, i) => (i ? S.lineTo(p[0], p[1]) : S.moveTo(p[0], p[1]))); P.add(new T.ExtrudeGeometry(S, { depth: D - 0.003, bevelEnabled: false }), matPlano(T, 'reboco'), 0, cy, z0); P.add(PLANO(T, w, h), matPintura(T, a.k, a, a.w, a.h), 0, cy, D / 2 - 0.0015); return; }
    const b0 = a.base === 'papel' ? a.b + 0.055 : PERF[a.mold] ? a.b : 0, b = m === 'nenhuma' ? 0 : b0 * esc || 0.06 * esc, w = W - 2 * b0 * esc, h = H - 2 * b0 * esc, pap = a.base === 'papel', red = m === 'tondo';
    if (red) {
      const zp = z0 + D * 0.56, R = w / 2; moldura(P, T, 'tondo', W, H, b, D, 0, cy, z0, true); P.add(disco(T, R + 0.004, R + 0.004, 64, 0), matPintura(T, a.k, a, a.w, a.h, 1.035), 0, cy, zp); P.add(new T.CylinderGeometry(R, R, 0.02, 48), matPlano(T, 'alamo'), 0, cy, zp - 0.011, { rx: Math.PI / 2 }); [-0.28, 0.28].forEach((y) => P.add(new T.BoxGeometry(W * 0.62, 0.06, 0.012), matPlano(T, 'carvalho'), 0, cy + y * w, zp - 0.026));
      const ou = matMoldura(T, 'o'); for (let i = 0; i < 5; i++) { const t = Math.PI / 2 + i / 5 * Math.PI * 2, q = W / 2 - b * 0.46, x = Math.cos(t) * q, y = cy + Math.sin(t) * q, z = z0 + D * 0.66; P.add(new T.SphereGeometry(b * 0.17, 12, 9), ou, x, y, z, { sy: 1.25, sz: 0.62 }); P.add(new T.TorusGeometry(b * 0.17, b * 0.05, 6, 16), ou, x, y + b * 0.03, z, { sy: 1.12 }); P.add(new T.ConeGeometry(b * 0.11, b * 0.2, 8), ou, x, y - b * 0.24, z + D * 0.02, { rz: Math.PI, sz: 0.5 }); P.add(new T.SphereGeometry(b * 0.035, 6, 5), ou, x, y - b * 0.02, z + b * 0.1); [-1, 1].forEach((s) => P.add(new T.SphereGeometry(b * 0.16, 8, 6), ou, x + s * b * 0.25, y - b * 0.2, z - D * 0.05, { sx: 1.1, sy: 0.55, sz: 0.4, rz: s * 0.6 })); } return; }
    if (a.mold === 'tondo') { const R = w / 2, zp = D / 2 - 0.004; P.add(disco(T, R, R, 64, 0), matPintura(T, a.k, a, a.w, a.h, 1.035), 0, cy, zp); P.add(new T.CylinderGeometry(R, R, 0.022, 48), matPlano(T, 'alamo'), 0, cy, zp - 0.0117, { rx: Math.PI / 2 }); return; }
    const zp = m === 'nenhuma' ? Math.min(D / 2 - 0.002, z0 + 0.03) : z0 + D * 0.56; let fw = w, fh = h;
    if (pap && m !== 'nenhuma') { const mg = 0.055 * esc; P.add(PLANO(T, w + 2 * mg, h + 2 * mg), matPlano(T, 'passe'), 0, cy, zp - 0.0005); fw = w; fh = h; const bi = K.plastico(0xfffdf6, 0.9); [-1, 1].forEach((s) => { P.add(new T.BoxGeometry(w + 0.008, 0.003, 0.0012), bi, 0, cy + s * (h / 2 + 0.0025), zp + 0.0004); P.add(new T.BoxGeometry(0.003, h + 0.002, 0.0012), bi, s * (w / 2 + 0.0025), cy, zp + 0.0004); }); if (K.vidro) P.add(PLANO(T, w + 2 * mg, h + 2 * mg), K.vidro(0xffffff, 0.1), 0, cy, z0 + D * 0.82); P.add(new T.BoxGeometry(w + 2 * mg, h + 2 * mg, 0.004), matPlano(T, 'cartao'), 0, cy, zp - 0.004); moldura(P, T, m === a.mold ? 'passe' : m, W, H, W / 2 - w / 2 - mg, D, 0, cy, z0); P.add(PLANO(T, fw, fh), matPintura(T, a.k, a, a.w, a.h), 0, cy, zp + 0.0004); return; }
    P.add(PLANO(T, fw, fh), matPintura(T, a.k, a, a.w, a.h), 0, cy, zp); anteparo(P, T, a, w, h, 0, cy, z0, zp, m === 'nenhuma');
    if (m === 'nenhuma') return; moldura(P, T, m, w + 2 * b, h + 2 * b, b, D, 0, cy, z0); const ou = matMoldura(T, 'o');
    if (m === 'barroca' || m === 'imperio') [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {   /* concha virada para a quina e, na barroca, folhas que descem pelas duas réguas */
      const x = sx * (w / 2 + b * 0.52), y = cy + sy * (h / 2 + b * 0.52), z = z0 + D * 0.8, t0 = Math.atan2(sy, sx), bar = m === 'barroca', l = b * (bar ? 0.25 : 0.19); for (let i = -3; i <= 3; i++) { const t = t0 + i * 0.42; P.add(new T.SphereGeometry(1, 8, 6), ou, x + Math.cos(t) * l, y + Math.sin(t) * l, z, { rz: t, sx: l, sy: b * (bar ? 0.06 : 0.045), sz: D * 0.2 }); } P.add(new T.SphereGeometry(b * 0.1, 10, 8), ou, x, y, z + D * 0.04, { sz: 0.8 });
      if (bar) [[-sx, 0], [0, -sy]].forEach(([dx, dy]) => [[0.34, 0.2, 0.13, 0.25], [0.62, 0.2, 0.1, -0.25], [0.88, 0.17, 0.075, 0.2]].forEach(([q, c1, c2, g1]) => P.add(new T.SphereGeometry(1, 8, 6), ou, x + dx * b * q, y + dy * b * q, z - D * 0.02, { rz: Math.atan2(dy, dx) + g1, sx: b * c1, sy: b * c2, sz: D * 0.17 }))); });
  }
  function escudo(P, c, a) {
    const { T, W, H, D } = c, cy = H / 2, z = -D / 2 + 0.012, co = matPlano(T, 'couro'), al = matPlano(T, 'alamo'); P.add(disco(T, W / 2 - 0.004, H / 2 - 0.004, 48, z, D - 0.018), matPintura(T, 'medusa', a, a.w, a.h, 1.09), 0, cy, 0); const av = disco(T, W / 2 - 0.006, H / 2 - 0.006, 48, 0, D - 0.026).scale(-1, 1, 1); av.computeVertexNormals(); P.add(av, al, 0, cy, z - 0.004);
    P.add(new T.TorusGeometry(W / 2 - 0.006, 0.006, 8, 48), matMoldura(T, 'e'), 0, cy, z, { sy: (H - 0.012) / (W - 0.012) });
    [-0.09, 0.09].forEach((x) => { P.tubo([[x, cy + 0.085, z + 0.05], [x, cy + 0.055, z + 0.012], [x, cy - 0.055, z + 0.012], [x, cy - 0.085, z + 0.05]], 0.006, co, { curvo: true, seg: 6 }); });
  }
  function triptico(P, c, a) {   /* abas com dobradiça no plano da frente: fechadas, uma encosta na outra e mostram o lado de fora */
    const { K, T, W, H, D } = c, e = H / dim(a, 1), b = a.b * e, wc = W / 2, cy = H / 2, d = D / 2, zp = -d + d * 0.58, m = 'flamenga';
    P.add(PLANO(T, wc - 2 * b, H - 2 * b), matPintura(T, 'boschC', a, 1.95, 2.2), 0, cy, zp); anteparo(P, T, a, wc - 2 * b, H - 2 * b, 0, cy, -d, zp); moldura(P, T, m, wc, H, b, d, 0, cy, -d);
    [-1, 1].forEach((s) => { const ab = wc / 2 - 0.002, x = s * (ab / 2 + 0.002), k = s < 0 ? 'E' : 'D'; P.sub(s * wc / 2, 0, 0, { parte: 'aba' + k, movel: { chave: 'aba' + k, tipo: 'porta', eixo: 'y', angulo: -s * Math.PI * 0.999, rotulos: ['fechar a aba ' + (s < 0 ? 'esquerda' : 'direita') + ' do tríptico', 'abrir a aba ' + (s < 0 ? 'esquerda' : 'direita') + ' do tríptico'] } }, (Q) => {
      const iw = ab - 2 * b, ih = H - 2 * b; moldura(Q, T, m, ab, H, b, d - 0.002, x, cy, -d, false, 'e'); Q.add(PLANO(T, iw, ih), matPintura(T, 'bosch' + k, a, 0.975, 2.2), x, cy, zp); Q.add(new T.BoxGeometry(iw, ih, 0.012), matPlano(T, 'carvalho'), x, cy, zp - 0.0066); const zf = -d - 0.0006; Q.add(new T.BoxGeometry(iw + b * 0.5, ih + b * 0.5, 0.006), matPlano(T, 'carvalho'), x, cy, -d + 0.0036); Q.add(PLANO(T, iw, ih), matPintura(T, s < 0 ? 'boschF1' : 'boschF2', a, 0.975, 2.2), x, cy, zf, { ry: Math.PI });
      [0.2, 0.8].forEach((f) => Q.cil(0.006, 0.006, 0.09, 0, H * f, 0.002, K.metal(0x5a5048, 0.5), { seg: 8 })); }); });
  }
  const dim = (a, i) => (a.k === 'bosch' ? [(1.95 + 2 * a.b) * 2, 2.2 + 2 * a.b][i] : a.base === 'mural' ? [a.w + 0.1, a.h + 0.1][i] : a.base === 'papel' ? [a.w, a.h][i] + 2 * (0.055 + a.b) : [a.w, a.h][i] + 2 * (PERF[a.mold] ? a.b : 0));
  const trocavel = (a) => a.base !== 'mural' && a.base !== 'escudo' && a.k !== 'bosch' && a.mold !== 'tondo';
  const moldDe = (o, a) => { const m = o && o.moldura376; return m === 'nenhuma' && a.base !== 'mural' && a.k !== 'bosch' && a.base !== 'escudo' ? m : m && MOLD[m] && trocavel(a) ? m : a.mold; };
  const deObj = (o) => POR[window.ObjDet ? ObjDet.modeloDe(o) : o.modelo] || LISTA[0];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), cm = (v) => String(+(v * 100).toFixed(1)).replace('.', ',');
  const ficha = (a) => '<b>' + esc(a.t) + '</b><br>' + esc(a.autor) + ', ' + esc(a.ano) + '<br>' + esc(a.tec) + '<br>' + cm(a.h) + ' × ' + cm(a.w) + ' cm (altura × largura)<br>' + esc(a.museu);

  /* ─────────────── ver de perto ─────────────── */
  function verDePerto(a) {
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ }
    const ks = a.k === 'bosch' ? ['boschE', 'boschC', 'boschD'] : [a.k], d = document.createElement('div'); d.className = 'pinf376'; d.tabIndex = -1; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', a.t);
    d.innerHTML = '<style>.pinf376{position:fixed;inset:0;z-index:100080;background:#14110e;color:#efe7d8;display:flex;flex-direction:column;outline:0;font:15px/1.5 Georgia,serif}.pinf376 .im{flex:1;min-height:0;display:flex;gap:6px;align-items:center;justify-content:center;overflow:hidden;padding:18px;cursor:zoom-in;touch-action:none}.pinf376 .im div{display:flex;gap:6px;max-width:100%;max-height:100%;transform-origin:0 0}.pinf376 img{display:block;max-height:calc(100vh - 190px);max-width:100%;min-width:0;object-fit:contain;box-shadow:0 6px 30px #000}.pinf376 .fi{padding:12px 20px 16px;background:#1e1a15;display:flex;gap:28px;flex-wrap:wrap}.pinf376 .fi>div{flex:1 1 280px}.pinf376 .x{position:absolute;right:14px;top:12px;width:40px;height:40px;border-radius:50%;border:1px solid #7d6c50;background:#221c15;color:#efe7d8;font-size:20px;cursor:pointer;z-index:2}</style><button class="x" type="button" title="Fechar (Esc)" aria-label="Fechar">×</button><div class="im"><div></div></div><div class="fi"><div>' + ficha(a) + '</div><div style="opacity:.85">' + esc(a.nota) + '<br><span style="font-size:12px;opacity:.75">Roda do mouse aproxima; arraste para mover; Esc fecha.</span></div></div>';
    document.body.appendChild(d); const cx = d.querySelector('.im'), ar = cx.firstChild; let z = 1, px = 0, py = 0, at = null; const pose = () => { ar.style.transform = 'translate(' + px + 'px,' + py + 'px) scale(' + z + ')'; cx.style.cursor = z > 1 ? 'grab' : 'zoom-in'; };
    ks.forEach((k) => imagem(k).then((im) => { const i = new Image(); i.src = im.src; i.alt = a.t; i.style.order = ks.indexOf(k); if (ks.length > 1) i.style.maxWidth = k === 'boschC' ? '46vw' : '22vw'; ar.appendChild(i); }).catch(() => { ar.textContent = 'A imagem não foi encontrada em assets/pinturas.'; }));
    cx.addEventListener('wheel', (e) => { e.preventDefault(); const r = ar.getBoundingClientRect(), n = Math.min(8, Math.max(1, z * (e.deltaY < 0 ? 1.2 : 1 / 1.2))), x = (e.clientX - r.left) / z, y = (e.clientY - r.top) / z; px += x * (z - n); py += y * (z - n); z = n; if (z === 1) px = py = 0; pose(); }, { passive: false });
    cx.addEventListener('pointerdown', (e) => { if (z > 1) { at = [e.clientX - px, e.clientY - py]; cx.setPointerCapture(e.pointerId); } }); cx.addEventListener('pointermove', (e) => { if (at) { px = e.clientX - at[0]; py = e.clientY - at[1]; pose(); } }); cx.addEventListener('pointerup', () => { at = null; });
    const tecla = (e) => { if (!d.isConnected) { window.removeEventListener('keydown', tecla, true); return; } if (e.key === 'Escape') { e.preventDefault(); fechar(); } e.stopPropagation(); }, fechar = () => { window.removeEventListener('keydown', tecla, true); d.remove(); }; window.addEventListener('keydown', tecla, true); d.querySelector('.x').onclick = fechar; d.focus();
  }

  /* ─────────────── catálogo ─────────────── */
  (function registrar(n) {
    const CC = window.CatalogoCasa, OC = window.ObjCategorias; if (!CC || !CC.reg || !window.ObjDet || !OC) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (ObjDet.REG['pintura-famosa376']) return;
    const l = OC.CATEGORIAS; if (l && !l.some((c) => c.id === 'pinturas')) { const i = l.findIndex((c) => c.id === 'cultura'); l.splice(i >= 0 ? i + 1 : l.length, 0, { id: 'pinturas', label: 'Pinturas famosas', cor: '#bd9142', icone: '🖼️' }); }
    const modelos = {}; LISTA.forEach((a) => { const w = +dim(a, 0).toFixed(4), h = +dim(a, 1).toFixed(4), d = a.k === 'bosch' ? 0.1 : a.base === 'mural' ? 0.03 : a.base === 'escudo' ? 0.085 : a.base === 'papel' ? 0.022 : a.k === 'doni' ? 0.11 : +Math.min(0.12, Math.max(0.05, a.b * 0.42 + 0.018)).toFixed(3); modelos[a.k] = { rotulo: a.t + ', de ' + a.autor, info: a.tec + '; ' + cm(a.h) + ' × ' + cm(a.w) + ' cm sem a moldura', w, d, h, y0: +Math.max(0.12, 1.55 - h / 2).toFixed(2), semProto353: true, build: (P, c) => build(P, c, a) }; });
    CC.reg('pintura-famosa376', { rotulo: 'Pintura famosa (' + LISTA.length + ' obras em domínio público)', icone: '🖼️', cat: 'pinturas', modelos,
      painelExtra: (o) => { const a = deObj(o), t = trocavel(a), so = t || a.mold === 'tondo'; return '<div class="map-panel-section"><div class="map-panel-section-title">🖼️ Sobre a obra</div><div style="font-size:12px;line-height:1.5;margin-bottom:6px">' + ficha(a) + '<br><span style="opacity:.8">' + esc(a.nota) + '</span></div><label class="map-panel-field"' + (so ? '' : ' style="opacity:.5" title="Esta obra não usa moldura trocável"') + '><span>Moldura</span><select data-mold376' + (so ? '' : ' disabled') + '><option value="">' + (a.mold === 'nenhuma' ? 'Não tem' : 'A da obra') + '</option>' + Object.keys(MOLD).filter((k) => k !== a.mold && (t || k === 'nenhuma')).map((k) => '<option value="' + k + '"' + (o.moldura376 === k ? ' selected' : '') + '>' + MOLD[k] + '</option>').join('') + '</select></label><button type="button" class="btn secondary sm" data-perto376>🔍 Ver de perto</button><div style="font-size:11px;opacity:.75;margin-top:5px">Obra em domínio público; reprodução reduzida.</div></div>'; },
      wireExtra: (pn, o, ctx, salvar) => { const s = pn.querySelector('[data-mold376]'), b = pn.querySelector('[data-perto376]'); if (s) s.onchange = () => { o.moldura376 = s.value; salvar({ moldura376: s.value }); }; if (b) b.onclick = () => verDePerto(deObj(o)); } });
  })(0);
  (function interacao() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 700); return; } I.registrar({ id: 'pintura376', prioridade: 12, alvo(m) { const o = m && m.obj; if (!o || o.tipo !== 'pintura-famosa376' || m.dist > 8) return null; const a = deObj(o); return { rotulo: 'ver de perto: ' + a.t, executar: () => verDePerto(a) }; } }); })();
  (window.Preparo376 = window.Preparo376 || {})['pintura-famosa376'] = (modelo) => { const a = POR[modelo] || LISTA[0]; return Promise.all((a.k === 'bosch' ? ['boschE', 'boschC', 'boschD', 'boschF1', 'boschF2'] : [a.k]).map(imagem)).catch(() => {}); };
  window.PinturasFamosas376 = { LISTA, MOLD, imagem, verDePerto };
})();
