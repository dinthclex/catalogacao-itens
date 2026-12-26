/* =====================================================================================================================
 * js/objetos/pisos-referencia.js — [263ª rodada, 20/10/2026] TEXTURAS NOVAS DE PISO, procedurais em tempo de execução (window.PisosReferencia).
 *
 * Pedido (verbatim): "-texturas novas (se for possível e mais rápido fazer proceduralmente em tempo de execução, apenas pegue os padrões e
 * faça isto). ####### textura 1 ####### há grupos de 5 filetes, o comprimento do filete é 11,3cm. Na lateral do piso, é 21cm.
 * ####### textura 2 ####### É uma chapa de algum material fino que é colocado por cima do piso de concreto. ####### textura 3 ####### No
 * arquivo 'bebedouro.jpg', a medida é 125,5cm para cada peça de revestimento mais clara no piso. A peça mais escura tem 250cm. As laterais é
 * 16,5cm. Todas elas é para colocar no piso."
 *
 * Os desenhos entram em PisoCustom.PADROES (select "Desenho de referência" do painel do Piso/Teto), então valem para o Piso retangular e para
 * o Piso editado (polígono com furos). Todos são canvas gerados na hora (nada de imagem nova no pacote):
 *   • cesteiro21 / cesteiro21ocre — placa de concreto de 21 × 21 cm "cesteiro": 4 grupos de 5 FILETES de 11,3 cm em cata-vento (11,3 + 9,7 =
 *     21 cm; quadradinho de 1,6 cm no meio), rejunte de 3 mm; cinza ou ocre (faixa de aviso). Com bumpMap (os filetes têm relevo).
 *   • vinilico / vinilicoFaixas — manta vinílica fina azul por cima do contrapiso: emendas das bobinas de 2 m, mesclado fino, brilho leve;
 *     a variante com faixas tem uma FAIXA AZUL-MARINHO de 35 cm junto de todas as bordas do piso.
 *   • granilite — corredor de granilite das fotos (bebedouro): FAIXA LATERAL de 16,5 cm em toda a volta; no miolo, placas claras de 125,5 cm
 *     (2 seguidas) e uma placa escura de 250 cm, em sequência ao longo do lado comprido; juntas plásticas escuras de 4 mm; os grãos (pedrinhas)
 *     vêm de uma 2ª textura repetida a cada 40 cm, multiplicada no shader (onBeforeCompile), para ficarem nítidos em qualquer tamanho de piso.
 *   As texturas do granilite e das faixas são por objeto (o desenho depende do contorno); as outras são compartilhadas (cache por motor).
 * UV do Piso = coordenadas do contorno em metros (js/objecttypes/piso-custom.js) → repeat = 1/tamanho do módulo.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const NOVOS = {
    cesteiro21: 'Placa cesteiro 25,3 × 25,3 cm (concreto, 4 quadrados de 5 filetes — 15 blocos em 3,79 m)',   /* [279ª] */
    cesteiro21ocre: 'Placa cesteiro 25,3 × 25,3 cm ocre (faixa de aviso)',
    vinilico: 'Manta vinílica azul (chapa fina sobre o concreto)',
    vinilicoFaixas: 'Manta vinílica azul + azul-marinho repetidas (125 × 100 / 125 × 25 cm, junta de concreto)',
    granilite: 'Granilite do corredor (125 / 125 / 250 / 250 cm, borda clara de 16,5 cm — configurável)',
    lajota51: 'Lajota de concreto 51 × 51 cm (bordas arredondadas de 1,5 cm) — pátio/corredor externo',   /* [274ª] textura 4 */
    lajota51escura: 'Lajota de concreto 51 × 51 cm escurecida (mais gasta, sulcos fundos)',   /* [360ª] */
    brita: 'Concreto com brita (seixo rolado lavado) — faixas do pátio',   /* [274ª] textura 4 */
    carpete: 'Carpete (cor configurável)',   /* [278ª] */
  };
  const CACHE = new Map(), POR_OBJ = [], MAX_POR_OBJ = 10;
  const KIND = new Map();   /* [270ª] kind por objeto → { pad, caixa, cfg } (desenhos configuráveis) */
  const ehNosso = (k) => typeof k === 'string' && (!!NOVOS[k] || KIND.has(k));
  /* [270ª] CONFIGURAÇÃO DOS DESENHOS (obj.pisoRef = { cesteiro, granilite, manta }) — pedido: "a opção 'Placa cesteiro 21x21 cm' deve ser opcional
   *  colocar em cada uma das bordas uma parte com 21cm de concreto aparente … Deve ter a opção de limo por conta da ação do tempo. Esta medida deve
   *  poder ser ajustada por lado. A opção 'Granilite do corredor' é 125cm (placa clara), 125cm (placa clara), 250cm (placa escura) e 250cm (placa
   *  escura) … O faixa da borda de 16,5cm é do mesmo material que a placa clara e tem comprimento de 125cm. Estes padrões devem poder ser
   *  configurados. A opção 'Manta vinílica azul com faixa azul-marinho de 35cm nas bordas', na verdade, é um padrão que se repete. A manta clara tem
   *  125cm x 1m e a azul-marinho tem 125cm x 25cm. Deve ser possível deixar um espaço entre elas de 0 a 6mm. Neste espaço fica o concreto aparente."
   *  Lados (no referencial do próprio piso): cima = −y, baixo = +y, esq = −x, dir = +x. */
  const CFG0 = {
    cesteiro: { bordas: false, cima: 21, baixo: 21, esq: 21, dir: 21, limo: false, limoInt: 50, inteiras: true },
    granilite: { contarDaBorda: true, meiaJunta: false, seq: '125C 125C 250E 250E', borda: 16.5, bCima: null, bBaixo: null, bEsq: null, bDir: null, largPlaca: 203, compClara: 125, largClara: 203, compEscura: 250, largEscura: 203, adaptar: false, bordaAlinhada: true, bordaSeg: 125, junta: 4, clara: '#d6d0c3', escura: '#8f8a82', colunas: 0 },   /* [277ª] bordas por lado (null = 'borda') e largura das placas (203 cm) */
    manta: { larg: 125, clara: 100, escura: 25, junta: 2, dir: 'x', corClara: '#2f8cbd', corEscura: '#283a74', desloc: 0 },
    carpete: { cor: '#2d4a7c', mescla: 55 },   /* [278ª] */
  };
  function cfgDe(obj, g) {
    const c = Object.assign({}, CFG0[g], (obj && obj.pisoRef && obj.pisoRef[g]) || {});
    /* [355ª] "Granilite: [...] deslocar e inclinar não se aplicam, porque é desenhado placa por placa — implemente algum jeito em que seja
       possível aplicar essas definições em todas as texturas, inclusive na 'Granilite'" — o Ajuste da textura (🧭) chega ao desenho do granilite:
       Deslocar X/Z vira o deslocamento das placas (ao longo da sequência e das colunas) e Inclinar vira juntas inclinadas no miolo (a borda fica reta) */
    const tr = g === 'granilite' && obj && obj.texTransf354;
    if (tr && (+tr.offX || +tr.offY || +tr.skew || tr.mundo || tr.grupo355)) {
      /* "Continuar o desenho entre pisos vizinhos": as juntas ficam em posições do MAPA (canto do piso somado), iguais em todos os pisos com a opção */
      let mx = tr.mundo ? (+obj.x || 0) - (+obj.largura || 0) / 2 : 0, my = tr.mundo ? (+obj.y || 0) - (+obj.profundidade || 0) / 2 : 0;
      /* [356ª] grupo de continuidade: as juntas seguem o 1º piso do grupo (no sistema dele) */
      const G = tr.grupo355 && window.PisosTexturas354 && PisosTexturas354.grupoRef ? PisosTexturas354.grupoRef(obj) : null;
      if (G) { const c0 = Math.cos(-G.a0), s0 = Math.sin(-G.a0), dx = (+obj.x || 0) - G.O.x, dy = (+obj.y || 0) - G.O.y; mx = c0 * dx - s0 * dy - (+obj.largura || 0) / 2 + G.w0 / 2; my = s0 * dx + c0 * dy - (+obj.profundidade || 0) / 2 + G.d0 / 2; }
      c.desl355 = [Math.round(((+tr.offX || 0) / 100 + mx) * 1000) / 1000, Math.round(((+tr.offY || 0) / 100 + my) * 1000) / 1000]; c.incl355 = +tr.skew || 0;
    }
    return c;
  }
  const grupoDe = (pad) => (pad === 'cesteiro21' || pad === 'cesteiro21ocre' ? 'cesteiro' : pad === 'granilite' ? 'granilite' : pad === 'vinilicoFaixas' ? 'manta' : pad === 'carpete' ? 'carpete' : null);
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function textura(T, cv, rep, srgb, repetir) {
    const t = new T.CanvasTexture(cv); if (srgb && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    if (repetir) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    t.anisotropy = 8; t.userData = { compartilhado: true, piso263: true }; t.needsUpdate = true; return t;
  }
  /** mesclado de concreto (ruído fino) */
  /* [375ª A] "Otimize a entrada no 'Ver em 3D'": no mapa grande de teste, 6 dos 9 s da montagem eram estes pontinhos — até 84 mil fillRect por
     piso, um piso de cada vez. Agora o mesmo mesclado (mesma densidade, força e tamanho dos pontos) é desenhado UMA vez num ladrilho de 512 px e
     carimbado como padrão repetido. */
  const LAD375 = new Map();
  function ladrilho375(dens, a) {
    const N = 512, ch = dens.toFixed(4) + '|' + a; let c = LAD375.get(ch); if (c) return c;
    c = canvas(N, N); const g = c.getContext('2d'), r = rnd(281 + Math.round(dens * 1e4)), n = Math.min(60000, Math.round(N * N * dens));
    for (let i = 0; i < n; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(0,0,0,' + (a * r()).toFixed(3) + ')' : 'rgba(255,255,255,' + (a * r()).toFixed(3) + ')'; g.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); }
    LAD375.set(ch, c); return c;
  }
  function ruido(g, w, h, n, a, r) {
    const p = g.createPattern(ladrilho375(Math.min(0.25, n / Math.max(1, w * h)), a), 'repeat'); if (!p) return;
    g.save(); g.fillStyle = p; g.translate(-Math.floor(r() * 512), -Math.floor(r() * 512)); CanvasRenderingContext2D.prototype.fillRect.call(g, 0, 0, w + 512, h + 512); g.restore();
  }

  // ───────────── textura 1: placa cesteiro ─────────────
  /* [279ª] REFEITA pelo pedido: "os 5 filetes que ficam na vertical, quando estão na horizontal, é apenas um giro de 90 graus. Cada conjunto de
     5 filetes encaixa-se na forma de um quadrado [...] alinhados um em relação ao outro. Em cada bloco de 4 deles, o encontro dos sulcos
     horizontais é na mesma linha e o dos verticais também, ficando o desenho de um '+' no meio dos 4 grupos de 5 filetes. Em 379 cm é
     possível colocar 15 blocos." → bloco (placa) de 379/15 = 25,27 cm, com 2 × 2 QUADRADOS de 12,63 cm, cada um com 5 filetes (os quadrados
     em diagonal com a mesma direção: horizontal em cima à esquerda e embaixo à direita, vertical nos outros dois); sulco de 4 mm entre os
     filetes e entre os quadrados (o "+" no meio do bloco atravessa a placa toda). Antes: 21 × 21 cm em cata-vento (11,3 + 9,7). */
  const S1 = 3.79 / 15, GS1 = 0.004;
  /** desenha a placa (cor = 'cor' ou mapa de altura = 'bump') num canvas N × N */
  function desenharCesteiro(N, modo, ocre) {
    const cv = canvas(N, N), g = cv.getContext('2d'), k = N / S1, r = rnd(ocre ? 77 : 21), bump = modo === 'bump', Q = S1 / 2, p = Q / 5;
    const sulco = bump ? '#262626' : ocre ? '#8f7442' : '#73746f', alto = bump ? '#e6e6e6' : ocre ? '#d3b376' : '#a7a8a4', meio = bump ? '#bdbdbd' : ocre ? '#c6a86c' : '#9b9c98', sombra = bump ? '#7a7a7a' : ocre ? '#a88a52' : '#868783';
    g.fillStyle = sulco; g.fillRect(0, 0, N, N);
    const filete = (x, y, w, h, hor) => {   /* filete com o topo abaulado: claro no meio, mais escuro nas bordas */
      const gr = hor ? g.createLinearGradient(0, y * k, 0, (y + h) * k) : g.createLinearGradient(x * k, 0, (x + w) * k, 0);
      gr.addColorStop(0, sombra); gr.addColorStop(0.25, alto); gr.addColorStop(0.6, meio); gr.addColorStop(1, sombra);
      g.fillStyle = gr; g.fillRect(x * k, y * k, w * k, h * k);
    };
    [[0, 0, true], [Q, 0, false], [0, Q, false], [Q, Q, true]].forEach(([qx, qy, hor]) => {
      for (let i = 0; i < 5; i++) {
        const o = i * p + GS1 / 2, l = p - GS1;
        if (hor) filete(qx + GS1 / 2, qy + o, Q - GS1, l, true); else filete(qx + o, qy + GS1 / 2, l, Q - GS1, false);
      }
    });
    if (!bump) ruido(g, N, N, N * 18, 0.12, r);
    /* rejunte de 3 mm na borda da placa (meio de cada lado do módulo) */
    const rj = Math.max(2, 0.0015 * k); g.fillStyle = bump ? '#202020' : ocre ? '#6f5a35' : '#5d5e5b';
    g.fillRect(0, 0, N, rj); g.fillRect(0, N - rj, N, rj); g.fillRect(0, 0, rj, N); g.fillRect(N - rj, 0, rj, N);
    return cv;
  }

  // ───────────── [274ª] textura 4: lajota de concreto 51 × 51 cm e concreto com brita ─────────────
  /* Pedido: "No chão, há blocos de 51cm x 51cm com uma saliência (arredondamento de 1,5cm) nas 4 bordas. Deve ser possível colocar um chão com
     esta textura. […] Há uma parte do chão que é com brita. Deve ter esta textura, também." Fotos (textura 4): lajotas de concreto cinza,
     gastas, com manchas de umidade/limo nas juntas; faixas de concreto com seixos rolados expostos (lavado). Uma lajota por canvas (módulo
     51 cm), com as bordas boleadas de 1,5 cm no mapa de relevo e a junta de ~5 mm; a brita é um módulo de 30 cm de seixos. */
  const S4 = 0.51, R4 = 0.015, J4 = 0.005, S5 = 0.30;
  /* [360ª] "Refaça a textura para que os sulcos entre elas pareçam verdadeiramente sulcos com os efeitos de textura que tem no renderizador.
     Atualmente, em vez de parecer que entram mais a fundo entre uma lajota e outra (como deveria ser), está parecendo que sobe um pouco. Deve ter
     uma versão mais escurecida desta textura." — o PORQUÊ: no desenho de cor, a borda boleada escurecia (sombra) e a junta era um cinza MAIS
     CLARO que essa borda: entre duas faixas escuras, uma linha clara — o olho lê isso como um friso saliente, mesmo com o relevo certo (junta
     baixa). Agora a cor acompanha o relevo: a quina de cima pega luz (um fio claro), o boleado desce escurecendo e a junta é o ponto MAIS escuro
     (fundo do sulco, sombra e sujeira); o relevo ficou mais fundo (a junta de 5 mm bem abaixo e o boleado em curva de quarto de círculo). */
  function desenharLajota(N, modo, escura) {
    const cv = canvas(N, N), g = cv.getContext('2d'), k = N / S4, r = rnd(escura ? 52 : 51), bump = modo === 'bump', jp = J4 / 2 * k, rp = R4 * k;
    if (bump) {
      g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
      for (let i = 0; i <= rp; i++) { const t = i / rp, v = Math.round(20 + 225 * Math.sqrt(1 - (1 - t) * (1 - t))); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(jp + i, jp + i, N - 2 * (jp + i), N - 2 * (jp + i)); }
      for (let i = 0; i < N * 6; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.05)'; g.fillRect(rp + r() * (N - 2 * rp), rp + r() * (N - 2 * rp), 1 + r() * 2, 1 + r() * 2); }
      return cv;
    }
    g.fillStyle = escura ? '#161513' : '#262421'; g.fillRect(0, 0, N, N);   /* junta: o fundo do sulco (o mais escuro) */
    const base = escura ? [112, 110, 104] : [168, 165, 157];
    g.fillStyle = 'rgb(' + base.join(',') + ')'; g.fillRect(jp, jp, N - 2 * jp, N - 2 * jp);
    for (let i = 0; i < 26; i++) { const x = r() * N, y = r() * N, rr = N * (0.08 + r() * 0.3), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() < 0.55 ? 'rgba(80,78,72,' + (escura ? '.24' : '.16') + ')' : 'rgba(215,212,204,' + (escura ? '.08' : '.14') + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    ruido(g, N, N, N * N * 0.04, 0.16, r);
    for (let i = 0; i < N * 0.9; i++) { g.fillStyle = 'rgba(60,58,54,.35)'; g.beginPath(); g.arc(r() * N, r() * N, 0.5 + r() * 0.9, 0, 7); g.fill(); }   /* poros */
    /* boleado de 1,5 cm: fio claro na quina de cima, escurecendo até a junta (sulco) */
    for (let i = 0; i < rp; i++) { const t = i / rp; const a = t > 0.8 ? 0 : 0.55 * Math.pow(1 - t / 0.8, 1.6); g.strokeStyle = 'rgba(20,19,17,' + a.toFixed(3) + ')'; g.lineWidth = 1; g.strokeRect(jp + i + 0.5, jp + i + 0.5, N - 2 * (jp + i) - 1, N - 2 * (jp + i) - 1); }
    g.strokeStyle = 'rgba(235,232,224,' + (escura ? '.16' : '.22') + ')'; g.lineWidth = 1.2; g.strokeRect(jp + rp * 0.85, jp + rp * 0.85, N - 2 * (jp + rp * 0.85), N - 2 * (jp + rp * 0.85));
    /* manchas de umidade/limo junto da junta */
    for (let i = 0; i < (escura ? 30 : 18); i++) { const lado = (r() * 4) | 0, t = r() * N, x = lado === 0 ? t : lado === 1 ? t : lado === 2 ? jp + 2 : N - jp - 2, y = lado === 0 ? jp + 2 : lado === 1 ? N - jp - 2 : t, rr = N * (0.02 + r() * 0.05), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(60,72,44,' + (escura ? '.3' : '.22') + ')'); gr.addColorStop(1, 'rgba(60,72,44,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    return cv;
  }
  /** [278ª] CARPETE ("deve ser possível colocar carpete" no piso, no pilar e na viga): carpete de laço/bouclé mesclado — fundo na cor escolhida,
   *  milhares de fios curtos claros e escuros (heather) e manchinhas de tom; módulo de 50 cm sem costura. modo 'bump': relevo granulado. */
  const S6 = 0.5;
  function desenharCarpete(N, cor, mescla, modo) {
    const cv = canvas(N, N), g = cv.getContext('2d'), r = rnd(4421), M = Math.max(0, Math.min(1, (mescla == null ? 55 : +mescla) / 100));
    const hex = String(cor || '#2d4a7c').replace('#', ''), c0 = [0, 2, 4].map((i) => parseInt(hex.substr(i, 2), 16) || 0);
    const tom = (d) => 'rgb(' + c0.map((v) => Math.max(0, Math.min(255, Math.round(v * (1 + d))))).join(',') + ')';
    g.fillStyle = modo === 'bump' ? 'rgb(128,128,128)' : tom(0); g.fillRect(0, 0, N, N);
    for (let i = 0; i < 40; i++) { const x = r() * N, y = r() * N, rr = N * (0.05 + r() * 0.2), gr = g.createRadialGradient(x, y, 0, x, y, rr), d = (r() - 0.5) * 0.12 * M; gr.addColorStop(0, modo === 'bump' ? 'rgba(128,128,128,0)' : (d > 0 ? 'rgba(255,255,255,' : 'rgba(0,0,0,') + Math.abs(d).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    const n = N * N * 0.9;
    for (let i = 0; i < n; i++) {
      const x = r() * N, y = r() * N, v = r(), a = r() * Math.PI, l = 1 + r() * 2.2;
      g.strokeStyle = modo === 'bump' ? (v < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)') : v < 0.32 ? tom(0.35 * M + 0.05) : v < 0.62 ? tom(-0.35 * M - 0.05) : v < 0.66 ? 'rgba(235,235,235,' + (0.35 * M).toFixed(2) + ')' : tom((r() - 0.5) * 0.2);
      g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    return cv;
  }
  function desenharBrita(N, modo) {
    const cv = canvas(N, N), g = cv.getContext('2d'), k = N / S5, r = rnd(77), bump = modo === 'bump';
    g.fillStyle = bump ? '#3a3a3a' : '#6d6a63'; g.fillRect(0, 0, N, N); if (!bump) ruido(g, N, N, N * N * 0.05, 0.2, r);
    const cores = ['#9b968c', '#b8b1a3', '#7d7a73', '#d8d3c8', '#8c7a66', '#a49a8a', '#5f5c57', '#c9c2b2', '#b39f86'];
    const n = Math.round(S5 * S5 * 5200);
    for (let i = 0; i < n; i++) {
      const x = r() * N, y = r() * N, a = (0.004 + r() * r() * 0.012) * k, b = a * (0.6 + r() * 0.35), rot = r() * Math.PI, cor = cores[(r() * cores.length) | 0];
      const desenha = (dx, dy) => { g.save(); g.translate(x + dx, y + dy); g.rotate(rot);
        if (bump) { const gr = g.createRadialGradient(-a * 0.2, -b * 0.2, 0, 0, 0, a); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#5a5a5a'); g.fillStyle = gr; }
        else g.fillStyle = cor;
        g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, Math.PI * 2); g.fill();
        if (!bump) { g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(-a * 0.3, -b * 0.3, a * 0.35, b * 0.3, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(30,28,25,.45)'; g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, Math.PI * 2); g.stroke(); }
        g.restore(); };
      desenha(0, 0); if (x < a) desenha(N, 0); if (x > N - a) desenha(-N, 0); if (y < a) desenha(0, N); if (y > N - a) desenha(0, -N);   /* sem costura na repetição */
    }
    return cv;
  }

  // ───────────── textura 2: manta vinílica azul ─────────────
  const S2 = 2.0;
  function desenharVinilico(N) {
    const cv = canvas(N, N), g = cv.getContext('2d'), r = rnd(5);
    g.fillStyle = '#3d6fb0'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < N * 22; i++) { const v = r(); g.fillStyle = v < 0.33 ? 'rgba(20,40,90,.16)' : v < 0.66 ? 'rgba(170,200,240,.14)' : 'rgba(255,255,255,.08)'; const s = 1 + r() * 2.2; g.fillRect(r() * N, r() * N, s, s * (0.6 + r())); }
    /* manchas largas (desgaste, cera) */
    for (let i = 0; i < 18; i++) { const x = r() * N, y = r() * N, rr = N * (0.05 + r() * 0.12), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,30,.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    /* emenda da bobina (solda a quente) no meio do módulo de 2 m */
    g.fillStyle = 'rgba(15,30,70,.55)'; g.fillRect(0, N / 2 - 1, N, 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, N / 2 + 1, N, 1);
    return cv;
  }

  // ───────────── textura 3: granilite ─────────────
  const BORDA3 = 0.165, CLARA3 = 1.255, ESCURA3 = 2.5, JUNTA3 = 0.004;
  /** grãos (2ª textura, neutra ≈ 0,5, multiplicada ×2 no shader) — 40 cm */
  function desenharGraos(N) {
    const cv = canvas(N, N), g = cv.getContext('2d'), r = rnd(9), k = N / 0.4;
    g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, N, N);
    const cores = ['rgb(178,176,172)', 'rgb(96,94,92)', 'rgb(150,140,128)', 'rgb(70,70,72)', 'rgb(160,160,160)', 'rgb(118,104,92)'];
    for (let i = 0; i < 5200; i++) {
      const x = r() * N, y = r() * N, t = (0.0012 + r() * r() * 0.007) * k; g.fillStyle = cores[(r() * cores.length) | 0];
      g.beginPath(); const lados = 5 + ((r() * 3) | 0), a0 = r() * 6.3; for (let j = 0; j < lados; j++) { const a = a0 + j / lados * 6.283, rr = t * (0.6 + r() * 0.5); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; j ? g.lineTo(px, py) : g.moveTo(px, py); } g.fill();
    }
    for (let i = 0; i < N * 30; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'; g.fillRect(r() * N, r() * N, 1, 1); }
    return cv;
  }
  /** [270ª] sequência "125C 125C 250E 250E" → [[m, 'C'|'E'], …] (C = clara, E = escura; vírgula decimal aceita) */
  function seqDe(txt, cfg) {
    /* [278ª] a sequência dá a ORDEM (C/E; o número é opcional); o comprimento é o da placa clara/escura (campos próprios) — sem eles, o número da
       sequência (mapas antigos) ou 125/250 cm */
    /* [354ª] "um padrão como '125C 250E 250E 100E 25C' deve poder ser reconhecido no campo 'Ordem das placas'. Atualmente, somente os valores
       125 e 250 são reconhecidos. Torne o controle de padrão de textura mais robusto." — CAUSA: o comprimento fixo da placa clara/escura
       (campos próprios, 125 e 250) passava POR CIMA do número escrito na sequência: 100E virava 250 e 25C virava 125. Agora o número escrito
       manda; sem número, vale o comprimento da clara/escura. Aceita também: "cm" depois do número, "clara"/"escura" por extenso, vírgula
       decimal, separadores (espaço, vírgula, ponto e vírgula, +, /) e minúsculas. */
    const out = []; String(txt || '').replace(/(\d+(?:[.,]\d+)?)?\s*(?:cm)?\s*(clara|escura|[CEce])(?![a-z])/gi, (_, n, c) => { const v = n ? parseFloat(n.replace(',', '.')) / 100 : null; out.push([v, /^e/i.test(c) ? 'E' : 'C']); });
    const base = out.length ? out : [[1.25, 'C'], [1.25, 'C'], [2.5, 'E'], [2.5, 'E']];
    const fixo = (tp) => { const v = cfg ? +(tp === 'E' ? cfg.compEscura : cfg.compClara) : 0; return v > 5 ? v / 100 : null; };
    /* o 125 da clara e o 250 da escura são os números da sequência padrão: para eles continuam valendo os comprimentos dos campos (ex.: 125,5 cm
       medido), como antes; qualquer outro número escrito na sequência é o comprimento daquela placa */
    const padrao = (v, tp) => v != null && Math.abs(v - (tp === 'E' ? 2.5 : 1.25)) < 1e-6;
    return base.map(([v, tp]) => [Math.max(0.05, Math.min(20, (v && !padrao(v, tp) ? v : (fixo(tp) || v)) || (tp === 'E' ? 2.5 : 1.25))), tp]);
  }
  /** layout do granilite para a caixa W × D (m): [270ª] borda da MESMA cor da placa clara (largura e comprimento das peças configuráveis) e
   *  sequência de placas configurável (padrão 125 clara, 125 clara, 250 escura, 250 escura) ao longo do lado comprido */
  function desenharGranilite(W, D, cfg) {
    cfg = Object.assign({}, CFG0.granilite, cfg || {});
    const leve375 = !!(window.App374 && App374.software && App374.software());   /* [375ª A] sem placa de vídeo a textura fica na memória do computador (o mapa grande de teste chegava a 1,26 GB): metade da resolução; as juntas continuam exatas (são do shader) */
    const k = Math.max(leve375 ? 40 : 60, Math.min(leve375 ? 110 : 220, (leve375 ? 1024 : 2048) / Math.max(W, D))), cw = Math.max(8, Math.round(W * k)), ch = Math.max(8, Math.round(D * k));
    const cv = canvas(cw, ch), g = cv.getContext('2d'), r = rnd(Math.round(W * 100 + D * 7));
    const corClara = cfg.clara || '#d6d0c3', corEscura = cfg.escura || '#8f8a82', corJunta = '#2f2d2a', corBorda = corClara;
    /* [359ª] "'225C 225C 225C' [...] não apresentava a junta entre os pisos para destacar [...] Em uma certa distância, pois de perto aparecia [...]
       apenas a primeira junta é que fica mais destacada olhando de longe" · "O campo 'Junta (mm)' parece não estar funcionando" — CAUSA: as juntas
       eram riscos de no mínimo 1,4 px no canvas do piso (até 220 px por metro: 1,4 px ≈ 6,4 mm), então qualquer junta até 6 mm saía igual (o campo
       não mudava nada) e, de longe, o mipmap faz a média de cada risco fino com a placa em volta e ele some (rasante, pior ainda); a que continuava
       aparecendo é a da borda, rente à beirada do piso (o contraste com a lateral ajuda; nas fotos de teste, de longe só ela se via). Agora as juntas retas saem do canvas e são desenhadas no
       shader (js/objetos/pisos-referencia.js › material): largura exata em mm, sem mipmap (fwidth) e com um mínimo de destaque de longe.
       Juntas inclinadas (Inclinar) ou mais de 64 linhas continuam no canvas, como antes. */
    const J359 = [], fr359 = g.fillRect.bind(g); let incl359 = false;
    g.fillRect = function (x, y, w, h) { const tf = g.getTransform && g.getTransform(); const ident = !tf || (tf.a === 1 && tf.b === 0 && tf.c === 0 && tf.d === 1 && tf.e === 0 && tf.f === 0);
      if (String(g.fillStyle).toLowerCase() === corJunta) { if (ident) { J359.push([x, y, w, h]); return; } incl359 = true; } return fr359(x, y, w, h); };
    g.fillStyle = corBorda; g.fillRect(0, 0, cw, ch);
    /* [277ª] "as bordas devem ter controle individual": largura da borda por lado (cima = −y, baixo = +y, esq = −x, dir = +x; vazio = a 'Borda'
       geral); "a placa clara é 125 × 203 cm, a escura 250 × 203 cm, e as medidas de 203 cm são paralelas entre as placas": as placas têm 203 cm
       na largura do corredor (colunas de 203 cm a partir do lado de cima/esquerdo; a última é cortada se não couber inteira) */
    const bLado = (v) => Math.max(0, Math.min(1, (v == null || v === '' ? (+cfg.borda || 0) : +v) / 100));
    const bC = bLado(cfg.bCima), bB = bLado(cfg.bBaixo), bE = bLado(cfg.bEsq), bD = bLado(cfg.bDir), b = Math.max(bC, bB, bE, bD);
    const xi0 = bE, xi1 = W - bD, yi0 = bC, yi1 = D - bB, longoX = W >= D, jp = Math.max(1.4, Math.max(0.001, (+cfg.junta || 4) / 1000) * k);
    const seq = seqDe(cfg.seq, cfg), cortesL = [], cortesC = [];   /* [278ª] [comprimento, 'C'|'E'] (o comprimento vem da medida da clara/escura) */   /* [273ª] juntas do miolo (ao longo / na largura) */
    if (xi1 > xi0 && yi1 > yi0) {
      /* [278ª] "tanto a placa clara quanto a escura devem ter tamanho fixo; se faltar, um recorte de uma placa é colocado na parte que falta. Placa
         clara 125 × 203 cm, escura 250 × 203 cm; deve ser possível definir o tamanho delas nas propriedades; e se vão se adaptando ou não": cada
         placa tem comprimento × largura próprios (clara/escura); "Adaptar ao piso" desligado = medidas fixas e a última placa (e a última coluna)
         recortada; ligado = as placas se esticam/encolhem para fechar inteiras (como era antes). A ordem vem da Sequência (C/E). */
      const ini = longoX ? xi0 : yi0, fim = longoX ? xi1 : yi1, larg = longoX ? yi1 - yi0 : xi1 - xi0, adaptar = !!cfg.adaptar;
      const lp = Math.max(0.2, (+cfg.largPlaca || 203) / 100), larguraDe = (tp) => Math.max(0.2, (+(tp === 'E' ? cfg.largEscura : cfg.largClara) || 0) / 100 || lp);
      /* placas ao longo do comprimento: [comprimento, tipo] — com "adaptar", escala única para fechar sem recorte */
      /* [286ª] "Deve ser possível definir se as medidas das placas na direção '125C 250E 250E 125C' contam a partir da borda, ou seja, se ao definir
         um valor de borda acabará sendo um deslocamento para o início da contagem ou não." — contarDaBorda (padrão, como sempre): a 1ª placa
         começa depois da borda; desligado: a contagem começa na beirada do piso (a borda cobre o começo da 1ª placa e as juntas ficam nas
         mesmas posições com ou sem borda — pisos vizinhos com bordas diferentes continuam alinhados). Com a meia junta, a contagem começa
         depois da meia junta da ponta. */
      const meiaJ = !!cfg.meiaJunta, mj = meiaJ ? Math.max(0.001, (+cfg.junta || 4) / 1000) / 2 : 0;
      const dl355 = cfg.desl355 || [0, 0], tInc = Math.tan(Math.max(-60, Math.min(60, +cfg.incl355 || 0)) * Math.PI / 180), extra = Math.abs(tInc) * larg;
      const fL = longoX ? dl355[0] : dl355[1], fC0 = longoX ? dl355[1] : dl355[0];
      const origem = (cfg.contarDaBorda === false ? mj : ini) - fL - extra;   /* [355ª] deslocamento ao longo da sequência (e folga para a inclinação) */
      g.save(); if (tInc) { g.beginPath(); g.rect(xi0 * k, (D - yi1) * k, (xi1 - xi0) * k, (yi1 - yi0) * k); g.clip(); const yc = (D - (yi0 + yi1) / 2) * k, xc = ((xi0 + xi1) / 2) * k; if (longoX) g.transform(1, 0, tInc, 1, -tInc * yc, 0); else g.transform(1, tInc, 0, 1, 0, -tInc * xc); }
      const pl = []; let tot = 0, i = 0;
      while (tot < (fim + extra - origem) - 1e-4 && i < 2000) { const [comp, tp] = seq[i % seq.length]; pl.push([comp, tp]); tot += comp; i++; }
      if (adaptar && pl.length && !fL && !extra) { const ult = pl[pl.length - 1][0], sobra = tot - (fim - origem); if (sobra > ult / 2 && pl.length > 1) { pl.pop(); tot -= ult; } const esc = (fim - origem) / tot; pl.forEach((q) => { q[0] *= esc; }); }
      let pos = origem, cols0 = null; cortesL.push(ini, fim);
      pl.forEach(([comp, tp], idx) => {
        const fimE = fim + extra, iniE = ini - extra, f = Math.min(fimE, pos + comp), cor = tp === 'E' ? corEscura : corClara; if (f <= pos + 1e-5) return;
        if (f <= iniE + 1e-5) { pos = f; return; }   /* [286ª] placa inteira debaixo da borda (contagem desde a beirada) */
        const p0 = Math.max(pos, iniE);
        if (longoX) { g.fillStyle = cor; g.fillRect(p0 * k, (D - yi1) * k, (f - p0) * k, larg * k); } else { g.fillStyle = cor; g.fillRect(xi0 * k, (D - f) * k, larg * k, (f - p0) * k); }
        /* [281ª] "ao ir variando as dimensões (largura e profundidade), os tons das placas clara e escura ficam variando, deve ter um tom fixo":
           a "manchinha de tom" sorteada por placa usava a semente do tamanho do piso — removida: cada placa tem exatamente a cor clara/escura */
        /* colunas desta placa na largura do corredor (largura própria da clara/escura) */
        const w = larguraDe(tp), nCol = +cfg.colunas > 0 ? Math.round(+cfg.colunas) : adaptar ? Math.max(1, Math.round(larg / w)) : Math.max(1, Math.ceil(larg / w - 0.02)), passoC = (+cfg.colunas > 0 || adaptar) ? larg / nCol : Math.min(w, larg);
        if (!cols0) cols0 = { nCol, passoC };
        g.fillStyle = corJunta;
        const fC = ((fC0 % passoC) + passoC) % passoC;   /* [355ª] deslocamento das colunas */
        for (let c = fC > 1e-6 ? 0 : 1; c < nCol + 1; c++) { const v = (longoX ? yi0 : xi0) + c * passoC + fC; if (v >= (longoX ? yi1 : xi1) - 1e-4) break; if (v <= (longoX ? yi0 : xi0) + 1e-4) continue; if (longoX) g.fillRect(p0 * k, (D - v) * k - jp / 2, (f - p0) * k, jp); else g.fillRect(v * k - jp / 2, (D - f) * k, jp, (f - p0) * k); }
        if (f < fimE - 1e-4) { if (longoX) g.fillRect(f * k - jp / 2, (D - yi1) * k, jp, larg * k); else g.fillRect(xi0 * k, (D - f) * k - jp / 2, larg * k, jp); if (!tInc && f > ini + 1e-4 && f < fim - 1e-4) cortesL.push(f); }
        pos = f; void idx;
      });
      g.restore();
      if (cols0) { const fC = ((fC0 % cols0.passoC) + cols0.passoC) % cols0.passoC; for (let c = fC > 1e-6 ? 0 : 1; c < cols0.nCol + 1; c++) { const v = (longoX ? yi0 : xi0) + c * cols0.passoC + fC; if (v > (longoX ? yi0 : xi0) + 1e-4 && v < (longoX ? yi1 : xi1) - 1e-4) cortesC.push(v); } }
      cortesC.push(longoX ? yi0 : xi0, longoX ? yi1 : xi1);
      /* [286ª] "Deve ser possível, opcionalmente, em ambos os lados (borda baixo e borda cima), colocar metade do valor da junta nas bordas da
         direção '125C 250E 250E 125C' para que seja possível colocar vários pisos em sequência e a junta ficar uniforme." — meia junta na beirada
         das duas pontas da sequência (atravessando a borda também): dois pisos encostados somam uma junta inteira. */
      if (meiaJ) { g.fillStyle = corJunta; const mjp = Math.max(0.7, jp / 2);
        if (longoX) { g.fillRect(0, 0, mjp, ch); g.fillRect(cw - mjp, 0, mjp, ch); } else { g.fillRect(0, 0, cw, mjp); g.fillRect(0, ch - mjp, cw, mjp); } }
      g.fillStyle = corJunta;   /* [277ª] junta em volta do miolo só nos lados que têm borda */
      if (bC > 0) g.fillRect(xi0 * k, (D - yi0) * k - jp / 2, (xi1 - xi0) * k, jp); if (bB > 0) g.fillRect(xi0 * k, (D - yi1) * k - jp / 2, (xi1 - xi0) * k, jp);
      if (bE > 0) g.fillRect(xi0 * k - jp / 2, (D - yi1) * k, jp, (yi1 - yi0) * k); if (bD > 0) g.fillRect(xi1 * k - jp / 2, (D - yi1) * k, jp, (yi1 - yi0) * k);
    }
    /* juntas das peças da borda — [273ª] "as partes laterais de 16,5 cm são alinhadas com as partes de 125 cm e 250 cm": cada peça da borda tem
       o comprimento da placa do miolo ao lado dela (juntas na continuação das juntas do miolo; nas pontas, na continuação das colunas), com os
       quadrados de canto. Desmarcando "Borda alinhada com as placas", volta o comprimento fixo (Peça da borda). */
    const seg = Math.max(0.1, (+cfg.bordaSeg || 125) / 100);
    if (b > 0) { g.fillStyle = corJunta;
      let xs = [], ys = [];
      if (cfg.bordaAlinhada !== false && cortesL.length) { xs = longoX ? cortesL : cortesC; ys = longoX ? cortesC : cortesL; }
      else { for (let x = seg; x < W - 1e-3; x += seg) xs.push(x); for (let y = seg; y < D - 1e-3; y += seg) ys.push(y); }
      xs.forEach((x) => { if (x <= 1e-3 || x >= W - 1e-3) return; if (bB > 0) g.fillRect(x * k - jp / 2, 0, jp, bB * k); if (bC > 0) g.fillRect(x * k - jp / 2, ch - bC * k, jp, bC * k); });
      ys.forEach((y) => { if (y <= 1e-3 || y >= D - 1e-3) return; if (bE > 0) g.fillRect(0, (D - y) * k - jp / 2, bE * k, jp); if (bD > 0) g.fillRect(cw - bD * k, (D - y) * k - jp / 2, bD * k, jp); }); }
    ruido(g, cw, ch, cw * ch * 0.02, 0.06, rnd(281));   /* [281ª] semente fixa (o ruído não muda com o tamanho) */
    g.fillRect = fr359;
    /* [359ª] juntas retas → linhas do shader (em metros, no sistema do canvas: u = x, v = de baixo para cima), juntando as colineares encostadas */
    const jm = Math.max(0.0002, (+cfg.junta || 4) / 1000), Wc = cw / k, Dc = ch / k, L = [];
    J359.forEach(([x, y, w, h]) => { const vert = h >= w, t = vert ? w : h, hw = Math.abs(t - jp) < 1e-6 ? jm / 2 : (cfg.meiaJunta && t < jp) ? jm / 4 : t / k / 2;
      if (vert) L.push({ v: true, c: (x + w / 2) / k, a: (ch - y - h) / k, b: (ch - y) / k, hw }); else L.push({ v: false, c: (ch - y - h / 2) / k, a: x / k, b: (x + w) / k, hw }); });
    L.sort((p, q) => (p.v - q.v) || (p.c - q.c) || (p.a - q.a)); const M = [];
    L.forEach((l) => { const u = M[M.length - 1]; if (u && u.v === l.v && Math.abs(u.c - l.c) < 1e-4 && Math.abs(u.hw - l.hw) < 1e-6 && l.a <= u.b + jp / k * 1.5) { u.b = Math.max(u.b, l.b); return; } M.push(Object.assign({}, l)); });
    if (incl359 || M.length > 64) { g.fillStyle = corJunta; J359.forEach(([x, y, w, h]) => g.fillRect(x, y, w, h)); cv._juntas359 = null; }
    else cv._juntas359 = { linhas: M, W: Wc, D: Dc, cor: corJunta };
    return cv;
  }
  /** [270ª] Manta vinílica em MÓDULO REPETIDO: peça clara larg × clara (125 × 100 cm) + peça azul-marinho larg × escura (125 × 25 cm), com
   *  junta de 0 a 6 mm onde aparece o concreto. dir 'x' = a sequência clara/escura corre ao longo de x. Canvas = 1 módulo (u = x, v = y). */
  function desenharManta(cfg) {
    cfg = Object.assign({}, CFG0.manta, cfg || {});
    const L = Math.max(0.2, +cfg.larg / 100), A = Math.max(0.05, +cfg.clara / 100), B = Math.max(0, +cfg.escura / 100), J = Math.max(0, Math.min(0.006, (+cfg.junta || 0) / 1000));
    const mU = cfg.dir === 'y' ? L : A + B, mV = cfg.dir === 'y' ? A + B : L, k = 1400 / Math.max(mU, mV), cw = Math.max(8, Math.round(mU * k)), ch = Math.max(8, Math.round(mV * k));
    const cv = canvas(cw, ch), g = cv.getContext('2d'), r = rnd(31 + Math.round(J * 1e4));
    g.fillStyle = '#9a9993'; g.fillRect(0, 0, cw, ch); ruido(g, cw, ch, cw * ch * 0.05, 0.18, r);   /* concreto aparente da junta */
    const j2 = J / 2, peca = (a0, a1, cor) => { const x0 = (cfg.dir === 'y' ? j2 : a0 + j2) * k, x1 = (cfg.dir === 'y' ? L - j2 : a1 - j2) * k, y0 = (cfg.dir === 'y' ? a0 + j2 : j2) * k, y1 = (cfg.dir === 'y' ? a1 - j2 : L - j2) * k;
      if (x1 - x0 < 0.5 || y1 - y0 < 0.5) return; g.fillStyle = cor; g.fillRect(x0, ch - y1, x1 - x0, y1 - y0);
      for (let i = 0; i < (x1 - x0) * (y1 - y0) * 0.02; i++) { const v = r(); g.fillStyle = v < 0.33 ? 'rgba(10,25,60,.14)' : v < 0.66 ? 'rgba(190,215,240,.12)' : 'rgba(255,255,255,.07)'; const s = 1 + r() * 2; g.fillRect(x0 + r() * (x1 - x0), ch - y1 + r() * (y1 - y0), s, s * (0.6 + r())); } };
    peca(0, A, cfg.corClara || '#2f8cbd'); if (B > 0) peca(A, A + B, cfg.corEscura || '#283a74');
    if (J <= 0) { g.fillStyle = 'rgba(0,0,0,.35)'; if (cfg.dir === 'y') { g.fillRect(0, ch - A * k - 1, cw, 1); g.fillRect(0, 0, cw, 1); g.fillRect(0, 0, 1, ch); } else { g.fillRect(A * k, 0, 1, ch); g.fillRect(0, 0, 1, ch); g.fillRect(0, 0, cw, 1); } }   /* emenda seca (sem junta) */
    return { cv, mU, mV };
  }
  /** [273ª] faixas de concreto efetivas (m) e a origem das placas: "os padrões de filetes devem partir de depois do contorno, para não ficarem
   *  cortados" — as placas começam logo depois da faixa e, com "Placas inteiras", a sobra (o que não dá uma placa de 21 cm) vai para as faixas,
   *  metade de cada lado (sem faixa naquele eixo, a sobra fica dividida nas duas pontas como uma faixa de concreto mínima). */
  function bordasCesteiro(W, D, cfg) {
    const lado = (v) => Math.max(0, Math.min(2, (+v || 0) / 100));
    let bc = cfg.bordas ? lado(cfg.cima) : 0, bb = cfg.bordas ? lado(cfg.baixo) : 0, be = cfg.bordas ? lado(cfg.esq) : 0, bd = cfg.bordas ? lado(cfg.dir) : 0;
    /* [279ª] "os blocos têm tamanho fixo; com medidas não múltiplas, fica cortada uma parte de um bloco seguinte, ou fica cimento até alcançar
       um número múltiplo — opcional; por padrão, cimento": `inteiras` (padrão) vale também SEM a faixa ligada — a sobra vira cimento, dividida
       entre os dois lados do eixo (ou só nos lados que têm faixa); `inteiras: false` = o bloco seguinte cortado na borda */
    if (cfg.inteiras !== false) {
      const rx = Math.max(0, W - be - bd), ry = Math.max(0, D - bc - bb), sx = rx - Math.floor(rx / S1 + 1e-6) * S1, sy = ry - Math.floor(ry / S1 + 1e-6) * S1;
      /* [277ª] "se tiver 0 em um campo, deve ser 0 de faixa naquele lado": a sobra só vai para os lados que têm faixa (dividida se os dois têm;
         toda num lado se só ele tem); sem faixa nos dois lados do eixo, a última placa daquele eixo fica cortada na borda */
      const reparte = (s, a, b2) => (a > 0 && b2 > 0 ? [s / 2, s / 2] : a > 0 ? [s, 0] : b2 > 0 ? [0, s] : [s / 2, s / 2]);   /* [279ª] sem faixa no eixo: cimento dividido nos dois lados (antes: bloco cortado) */
      if (sx > 1e-4) { const [p1, p2] = reparte(sx, be, bd); be += p1; bd += p2; } if (sy > 1e-4) { const [p1, p2] = reparte(sy, bc, bb); bc += p1; bb += p2; }
    }
    return { bc, bb, be, bd };
  }
  /** [273ª] concreto aparente desenhado de verdade (não a placa cinza): cimento claro mesclado, agregado miúdo, poros, marcas da desempenadeira
   *  e manchas, recortado no retângulo x, y, w, h do canvas (k px/m) */
  function concreto(g, x, y, w, h, k, r) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = '#b9b5ac'; g.fillRect(x, y, w, h);
    for (let i = 0; i < Math.max(20, w * h / (k * k) * 30); i++) { const cx = x + r() * w, cy = y + r() * h, rr = k * (0.05 + r() * 0.25), gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, r() < 0.5 ? 'rgba(120,114,104,.16)' : 'rgba(225,222,214,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(cx - rr, cy - rr, 2 * rr, 2 * rr); }
    const nA = Math.min(400000, w * h * 0.05);
    for (let i = 0; i < nA; i++) { const v = r(), s = Math.max(1, k * (0.001 + r() * r() * 0.004)); g.fillStyle = v < 0.35 ? 'rgba(92,88,82,.55)' : v < 0.6 ? 'rgba(150,140,124,.5)' : v < 0.8 ? 'rgba(232,230,224,.45)' : 'rgba(60,58,56,.6)'; g.fillRect(x + r() * w, y + r() * h, s, s); }
    for (let i = 0; i < nA * 0.08; i++) { g.fillStyle = 'rgba(40,38,36,.55)'; const s = Math.max(1, k * 0.0015); g.beginPath(); g.arc(x + r() * w, y + r() * h, s * (0.5 + r()), 0, 6.283); g.fill(); }   /* poros */
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = Math.max(1, k * 0.01);
    for (let i = 0; i < w * h / (k * k) * 6; i++) { const cx = x + r() * w, cy = y + r() * h, rr = k * (0.15 + r() * 0.3); g.beginPath(); g.arc(cx, cy, rr, r() * 6.283, r() * 6.283 + 1.2); g.stroke(); }   /* desempenadeira */
    g.restore();
  }
  /** [270ª] Camada por objeto da placa cesteiro: FAIXA DE CONCRETO APARENTE em cada borda (cm por lado, 0 = sem) e LIMO (ação do tempo: verde
   *  escuro nas juntas e nas manchas, mais forte junto das bordas e no concreto). Transparente onde fica só a placa. */
  function desenharBordasLimo(W, D, cfg) {
    cfg = Object.assign({}, CFG0.cesteiro, cfg || {});
    const k = Math.max(40, Math.min(180, 2048 / Math.max(W, D))), cw = Math.max(8, Math.round(W * k)), ch = Math.max(8, Math.round(D * k)), cv = canvas(cw, ch), g = cv.getContext('2d'), r = rnd(Math.round(W * 31 + D * 17));
    const { bc, bb, be, bd } = bordasCesteiro(W, D, cfg);   /* [273ª] com a sobra das placas inteiras */
    /* y local: cima = −y (y0) → linha de baixo do canvas (linha = (D − y)·k); baixo = +y → linha 0 */
    const faixas = [[0, ch - bc * k, cw, bc * k], [0, 0, cw, bb * k], [0, 0, be * k, ch], [cw - bd * k, 0, bd * k, ch]].filter((f) => f[2] > 0.5 && f[3] > 0.5);
    /* [273ª] "deve ser concreto, não a própria textura acinzentada": concreto desenhado (e, no shader, sem o relevo dos filetes por baixo) */
    /* [281ª] a faixa não é mais pintada aqui (cada faixa tinha a escala de grão do tamanho do canvas): vai para a MÁSCARA (cvM), e o shader
       aplica nela o mesmo ladrilho de concreto das laterais, em metros */
    const cvM = canvas(cw, ch), gM = cvM.getContext('2d'); gM.fillStyle = '#ffffff'; faixas.forEach(([x, y, w, h]) => gM.fillRect(x, y, w, h)); desenharBordasLimo._mask = cvM;
    if (faixas.length) {
      g.fillStyle = 'rgba(40,38,34,.75)'; const jj = Math.max(1, 0.004 * k);   /* junta de dilatação entre o concreto e as placas */
      if (bc > 0) g.fillRect(be * k, ch - bc * k - jj / 2, cw - (be + bd) * k, jj); if (bb > 0) g.fillRect(be * k, bb * k - jj / 2, cw - (be + bd) * k, jj);
      if (be > 0) g.fillRect(be * k - jj / 2, bb * k, jj, ch - (bb + bc) * k); if (bd > 0) g.fillRect(cw - bd * k - jj / 2, bb * k, jj, ch - (bb + bc) * k); }
    if (cfg.limo) {
      /* [281ª] "Ao colocar 0% de ação do tempo para o limo deve ficar 0%": antes `+limoInt || 50` transformava 0 em 50 % */
      const I = Math.max(0, Math.min(1, (cfg.limoInt === '' || cfg.limoInt == null || !isFinite(+cfg.limoInt) ? 50 : +cfg.limoInt) / 100)), n = I > 0 ? Math.round(W * D * 60 * I + 30 * I) : 0;
      const borda = () => { const sd = (r() * 4) | 0, d = -Math.log(1 - r() * 0.999) * 0.35, t = r(); return sd === 0 ? [t * W, d] : sd === 1 ? [t * W, D - d] : sd === 2 ? [d, t * D] : [W - d, t * D]; };
      for (let i = 0; i < n; i++) {
        const [mx, my] = r() < 0.75 ? borda() : [r() * W, r() * D], x = mx * k, y = (D - my) * k, rr = k * (0.015 + r() * r() * 0.12), gr = g.createRadialGradient(x, y, 0, x, y, rr);
        const c = r() < 0.6 ? '58,82,34' : r() < 0.5 ? '34,52,22' : '86,96,52'; gr.addColorStop(0, 'rgba(' + c + ',' + (0.25 + 0.45 * I * r()).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
      }
      /* limo nas juntas das placas (a cada 21 cm), mais forte perto das bordas */
      const passo = S1 * k; if (passo >= 3) for (let x = be * k; x < cw - bd * k; x += passo) for (let y = bb * k; y < ch - bc * k; y += passo) {
        const dist = Math.min(x, cw - x, y, ch - y) / k, a = I * Math.exp(-dist / 0.6) * (0.4 + 0.6 * r()); if (a < 0.04) continue;
        g.fillStyle = 'rgba(46,66,28,' + Math.min(0.8, a).toFixed(3) + ')'; g.fillRect(x - 1, y, Math.max(1.5, 0.004 * k), passo); g.fillRect(x, y - 1, passo, Math.max(1.5, 0.004 * k));
      }
    }
    return cv;
  }

  // ───────────── caixa do contorno (m) ─────────────
  function caixa(obj) {
    const PC = window.PisoCustom, d = PC && PC.dados ? PC.dados(obj) : null; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    ((d && d.contorno) || []).forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    if (!(x1 > x0 && y1 > y0)) { const w = (obj && obj.largura || 10) / 2, dd = (obj && obj.profundidade || 10) / 2; x0 = -w; x1 = w; y0 = -dd; y1 = dd; }
    return { x0, x1, y0, y1 };
  }
  const f3 = (v) => (+v).toFixed(3);
  function kindDe(pad, obj) {
    if (!NOVOS[pad]) return null;
    const gr = grupoDe(pad); if (!gr) return pad;
    const cfg = cfgDe(obj, gr);
    if (gr === 'cesteiro' && !cfg.bordas && !cfg.limo && cfg.inteiras === false) return pad;   /* sem borda, limo nem alinhamento: textura compartilhada de sempre */
    const b = gr === 'manta' ? (() => { const c = caixa(obj); return { x0: c.x0, y0: c.y0, x1: c.x0, y1: c.y0 }; })() : caixa(obj);
    const kind = pad + '|' + [b.x0, b.y0, b.x1, b.y1].map(f3).join(',') + '|' + JSON.stringify(cfg);
    if (!KIND.has(kind)) KIND.set(kind, { pad, gr, caixa: b, cfg }); return kind;
  }
  function textCaixa(T, cv, b) { const W = Math.max(0.2, b.x1 - b.x0), D = Math.max(0.2, b.y1 - b.y0), t = textura(T, cv, null, true, false); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1 / W, 1 / D); t.offset.set(-b.x0 / W, -b.y0 / D); t.userData.caixa = b; return t; }
  function guardarPorObj(kind) { POR_OBJ.push(kind); while (POR_OBJ.length > MAX_POR_OBJ) { const v = POR_OBJ.shift(), x = CACHE.get(v); if (x) { CACHE.delete(v); KIND.delete(v); try { (x.faixa || x.map).dispose(); } catch (e) { /* ignora */ } } } }   /* o canvas continua; se ainda estiver em uso, o three reenvia */

  /** [277ª] concreto das LATERAIS do piso (a altura da placa): "quando estiver a faixa de concreto aparente ativa, nas laterais (altura do piso)
   *  deve ficar como concreto também" — textura repetida de 50 cm (compartilhada), aplicada no shader às faces verticais */
  /* [281ª] "Suavize a transição nas bordas da textura de concreto, para não ser perceptível que ela acaba/começa no ponto onde ela se repete":
     o ladrilho de concreto (agora de 1 m) é tornado CONTÍNUO — uma cópia deslocada de meio ladrilho (que é contínua na emenda) cobre as bordas
     com uma máscara que vai de opaca nas bordas a transparente no miolo; e a FAIXA de concreto do topo usa o MESMO ladrilho (em metros) que as
     laterais, então as duas ficam com o mesmo aspecto ("a faixa de concreto acaba ficando com um aspecto visual diferente das laterais"). */
  const TL281 = 1.0;
  function tornarContinua(cv) {
    const w = cv.width, h = cv.height, c2 = canvas(w, h), g2 = c2.getContext('2d');
    [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].forEach(([x, y]) => g2.drawImage(cv, x, y));
    const m = canvas(w, h), gm = m.getContext('2d'), id = gm.createImageData(w, h), d = id.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ex = Math.min(x, w - 1 - x) / (w / 2), ey = Math.min(y, h - 1 - y) / (h / 2), e = Math.min(ex, ey), a = 1 - Math.min(1, e / 0.42); const t = a * a * (3 - 2 * a), i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(t * 255); }
    gm.putImageData(id, 0, 0); g2.globalCompositeOperation = 'destination-in'; g2.drawImage(m, 0, 0);
    cv.getContext('2d').drawImage(c2, 0, 0); return cv;
  }
  function concretoLado(T) {
    if (CACHE.has('_concretoLado')) return CACHE.get('_concretoLado');
    const N = 1024, cv = canvas(N, N), g = cv.getContext('2d'); concreto(g, 0, 0, N, N, N / TL281, rnd(277)); tornarContinua(cv);
    const t = textura(T, cv, [1, 1], true, true); CACHE.set('_concretoLado', t); return t;
  }
  /** texturas do desenho: { map, bump?, graos?, faixa?, rough } — 'uvM' = UV em metros (Piso custom) ou 0..1 da caixa (fallback do motor, w × d) */
  function texturas(T, kind) {
    if (CACHE.has(kind)) return CACHE.get(kind);
    let r = null; const info = KIND.get(kind);
    if (kind === 'cesteiro21' || kind === 'cesteiro21ocre') { const oc = kind === 'cesteiro21ocre', rep = [1 / S1, 1 / S1]; r = { map: textura(T, desenharCesteiro(512, 'cor', oc), rep, true, true), bump: textura(T, desenharCesteiro(512, 'bump', oc), rep, false, true), bumpScale: 2.2, mod: S1 }; }
    else if (kind === 'lajota51' || kind === 'lajota51escura') { const esc = kind === 'lajota51escura', rep = [1 / S4, 1 / S4]; r = { map: textura(T, desenharLajota(512, 'cor', esc), rep, true, true), bump: textura(T, desenharLajota(512, 'bump', esc), rep, false, true), bumpScale: 3.2, mod: S4 }; }   /* [360ª] relevo mais fundo e a versão escurecida */   /* [274ª] */
    else if (kind === 'brita') { const rep = [1 / S5, 1 / S5]; r = { map: textura(T, desenharBrita(1024, 'cor'), rep, true, true), bump: textura(T, desenharBrita(1024, 'bump'), rep, false, true), bumpScale: 3.2, mod: S5 }; }   /* [274ª] */
    else if (kind === 'carpete' || (info && info.gr === 'carpete')) {   /* [278ª] textura compartilhada por cor */
      const cf = Object.assign({}, CFG0.carpete, (info && info.cfg) || {}), ck = 'carpete:' + cf.cor + ':' + cf.mescla; let b = CACHE.get(ck);
      if (!b) { b = { map: textura(T, desenharCarpete(512, cf.cor, cf.mescla, 'cor'), [1 / S6, 1 / S6], true, true), bump: textura(T, desenharCarpete(512, cf.cor, cf.mescla, 'bump'), [1 / S6, 1 / S6], false, true), bumpScale: 0.9, mod: S6 }; CACHE.set(ck, b); }
      r = b;
    }
    else if (kind === 'vinilico') { r = { map: textura(T, desenharVinilico(1024), [1 / S2, 1 / S2], true, true), mod: S2, brilho: true }; }
    else if (kind === 'granilite' || kind === 'vinilicoFaixas') return texturas(T, kindDe(kind, null));
    else if (info && info.gr === 'cesteiro') {
      const base = texturas(T, info.pad), b = info.caixa, W = Math.max(0.2, b.x1 - b.x0), D = Math.max(0.2, b.y1 - b.y0);
      /* [273ª] as placas começam logo depois da faixa de concreto (origem do módulo de 21 cm no canto de dentro da faixa) */
      const ef = bordasCesteiro(W, D, info.cfg), x0 = b.x0 + (info.cfg.inteiras !== false ? ef.be : 0), y0 = b.y0 + (info.cfg.inteiras !== false ? ef.bc : 0);
      const des = (t0) => { const t = t0.clone(); t.needsUpdate = true; t.userData = { compartilhado: true, piso263: true }; t.offset.set(-x0 / S1, -y0 / S1); return t; };
      const comFaixa = info.cfg.bordas || info.cfg.limo || (ef.bc + ef.bb + ef.be + ef.bd) > 1e-4;   /* [279ª] a sobra de cimento também desenha a camada */
      const cvF = comFaixa ? desenharBordasLimo(W, D, info.cfg) : null, cvMk = comFaixa ? desenharBordasLimo._mask : null;   /* [281ª] + máscara da faixa */
      r = { map: des(base.map), bump: des(base.bump), bumpScale: base.bumpScale, mod: S1, faixa: cvF ? textCaixa(T, cvF, b) : null, mascara: cvMk ? textCaixa(T, cvMk, b) : null, conc: cvF ? concretoLado(T) : null, lado: info.cfg.bordas ? concretoLado(T) : null }; guardarPorObj(kind);
    } else if (info && info.gr === 'granilite') {
      const b = info.caixa, W = Math.max(0.2, b.x1 - b.x0), D = Math.max(0.2, b.y1 - b.y0);
      if (!CACHE.has('_graos')) CACHE.set('_graos', textura(T, desenharGraos(1024), [1, 1], false, true));
      const cvG = desenharGranilite(W, D, info.cfg);
      r = { map: textCaixa(T, cvG, b), graos: CACHE.get('_graos'), detRep: 1 / 0.4, brilho: true, juntas: cvG._juntas359 || null }; guardarPorObj(kind);   /* [359ª] juntas no shader */
    } else if (info && info.gr === 'manta') {
      const ch = 'manta:' + JSON.stringify(info.cfg); let base = CACHE.get(ch);
      if (!base) { const d = desenharManta(info.cfg); base = { t: textura(T, d.cv, [1 / d.mU, 1 / d.mV], true, true), mU: d.mU, mV: d.mV }; CACHE.set(ch, base); }
      const t = base.t.clone(); t.needsUpdate = true; t.userData = { compartilhado: true, piso263: true };
      const desl = (+info.cfg.desloc || 0) / 100; t.offset.set(-(info.caixa.x0 + (info.cfg.dir === 'y' ? 0 : desl)) / base.mU, -(info.caixa.y0 + (info.cfg.dir === 'y' ? desl : 0)) / base.mV);   /* o módulo começa no canto do piso */
      r = { map: t, brilho: true, mod: Math.max(base.mU, base.mV) }; guardarPorObj(kind);
    }
    if (r) CACHE.set(kind, r); return r;
  }
  /* [359ª] juntas do granilite: cobertura de cada linha pela derivada da tela (fwidth) — nítida de perto na largura exata e, de longe (a linha
     mais fina que 1 pixel), ainda com um mínimo de destaque (uMin359) em vez de sumir na média do mipmap; mesma conta para todas as juntas */
  const JUNTAS359_GLSL = '\n  { vec2 P359 = vMapUv * uTam359; vec2 fw359 = max(fwidth(P359), vec2(1e-5)); float cob359 = 0.0;\n'
    + '    for (int i = 0; i < 64; i++) { if (i >= uNJ359) break; vec4 L = uJ359[i]; bool vt = L.w > 0.0; float hw = abs(L.w);\n'
    + '      float d = vt ? abs(P359.x - L.x) : abs(P359.y - L.x); float s = vt ? P359.y : P359.x; float f = vt ? fw359.x : fw359.y; float fa = vt ? fw359.y : fw359.x;\n'
    + '      if (s < L.y - fa || s > L.z + fa) continue; float he = max(hw, 0.5 * f); float c = clamp((he - d) / f + 0.5, 0.0, 1.0) * clamp(2.0 * hw / f, uMin359, 1.0); cob359 = max(cob359, c); }\n'
    + '    diffuseColor.rgb = mix(diffuseColor.rgb, uCorJ359, cob359); }';
  /** material (novo por chamada — o motor descarta materiais ao reconstruir; as texturas são compartilhadas) */
  function material(T, kind) {
    const tx = texturas(T, kind); if (!tx) return null;
    const m = new T.MeshLambertMaterial({ map: tx.map, color: 0xffffff });
    if (tx.bump) { m.bumpMap = tx.bump; m.bumpScale = tx.bumpScale || 1; }
    if (tx.graos || tx.faixa) {
      const det = tx.graos || tx.faixa, ehG = !!tx.graos, rep = tx.detRep || 1;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.tDet263 = { value: det }; sh.uniforms.detRep263 = { value: rep };
        if (ehG && tx.juntas) {   /* [359ª] juntas do granilite no shader: (centro, início, fim, ±meia-largura) em metros; + = vertical (u), − = horizontal (v) */
          const J = tx.juntas, arr = []; for (let i = 0; i < 64; i++) { const l = J.linhas[i]; arr.push(l ? new T.Vector4(l.c, l.a, l.b, l.v ? l.hw : -l.hw) : new T.Vector4(0, 0, 0, 0)); }
          sh.uniforms.uJ359 = { value: arr }; sh.uniforms.uNJ359 = { value: J.linhas.length }; sh.uniforms.uTam359 = { value: new T.Vector2(J.W, J.D) }; sh.uniforms.uCorJ359 = { value: new T.Color(J.cor) }; sh.uniforms.uMin359 = { value: 0.6 };
          sh.fragmentShader = 'uniform vec4 uJ359[64]; uniform int uNJ359; uniform vec2 uTam359; uniform vec3 uCorJ359; uniform float uMin359;\n' + sh.fragmentShader;
        }
        if (!ehG) { sh.uniforms.faixaM263 = { value: new T.Matrix3() }; det.updateMatrix(); sh.uniforms.faixaM263.value.copy(det.matrix); }
        sh.vertexShader = 'varying vec2 vUvM263;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vUvM263 = uv;');
        /* [277ª] laterais de concreto: posição e normal do mundo para achar as faces verticais */
        if (tx.mascara) { sh.uniforms.tMask281 = { value: tx.mascara }; sh.uniforms.tConc281 = { value: tx.conc }; }
        if (tx.lado) { sh.uniforms.tLado277 = { value: tx.lado }; sh.vertexShader = 'varying vec3 vPw277; varying vec3 vNw277;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPw277 = (modelMatrix * vec4(transformed, 1.0)).xyz; vNw277 = normalize(mat3(modelMatrix) * objectNormal);'); }
        sh.fragmentShader = 'uniform sampler2D tDet263; uniform float detRep263; varying vec2 vUvM263;\n' + (ehG ? '' : 'uniform mat3 faixaM263;\n') + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' +
          (ehG ? '  diffuseColor.rgb *= texture2D(tDet263, vUvM263 * detRep263).rgb * 2.0;' + (tx.juntas ? JUNTAS359_GLSL : '')
               : (tx.mascara ? '  vec2 uvF281 = (faixaM263 * vec3(vUvM263, 1.0)).xy; float mC281 = texture2D(tMask281, uvF281).a; diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tConc281, vUvM263 / ' + TL281.toFixed(2) + ').rgb, mC281);\n  vec4 fx263 = texture2D(tDet263, uvF281); diffuseColor.rgb = mix(diffuseColor.rgb, fx263.rgb, fx263.a); float fxA263 = smoothstep(0.96, 1.0, max(fx263.a, mC281));'
                 : '  vec4 fx263 = texture2D(tDet263, (faixaM263 * vec3(vUvM263, 1.0)).xy); diffuseColor.rgb = mix(diffuseColor.rgb, fx263.rgb, fx263.a); float fxA263 = smoothstep(0.96, 1.0, fx263.a);')
                 + (tx.lado ? '\n  float lado277 = 1.0 - smoothstep(0.35, 0.6, abs(vNw277.y)); vec2 uvL277 = vec2(abs(vNw277.x) > abs(vNw277.z) ? vPw277.z : vPw277.x, vPw277.y) / ' + TL281.toFixed(2) + '; diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tLado277, uvL277).rgb, lado277); fxA263 = max(fxA263, lado277);' : '')));
        if (tx.lado) sh.fragmentShader = 'uniform sampler2D tLado277; varying vec3 vPw277; varying vec3 vNw277;\n' + sh.fragmentShader;
        if (tx.mascara) sh.fragmentShader = 'uniform sampler2D tMask281; uniform sampler2D tConc281;\n' + sh.fragmentShader;
        /* [273ª] na faixa de concreto (opaca) o relevo dos filetes da placa não aparece: a normal volta à do piso */
        if (!ehG && sh.fragmentShader.indexOf('#include <normal_fragment_maps>') >= 0) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', 'vec3 nAntes263 = normal;\n#include <normal_fragment_maps>\n  normal = normalize(mix(normal, nAntes263, fxA263));');
      };
      m.customProgramCacheKey = () => (ehG ? 'piso263g' + (tx.juntas ? 'j359' : '') : (tx.lado ? 'piso277l' : 'piso273f') + (tx.mascara ? 'm281' : ''));
    }
    /* [328ª] relevo pela câmera (Detalhe317/relevo-estruturas): "'Manta vinílica azul + azul marinho' ficam no mesmo nível" — a manta é lisa:
       sem relevo tirado da cor (o azul-marinho, mais escuro, afundava). "'Granilite do corredor', as partes mais escuras [...] são bem menos
       salientes" — o relevo do granilite fica com 1/4 da profundidade. Os que têm mapa de relevo próprio (bumpMap) usam ele. */
    if (tx.graos) m.userData.relevoEscala328 = 0.25; else if (!tx.bump && tx.brilho) m.userData.semRelevo328 = true;
    m.userData.piso263 = kind; return m;
  }

  // ───────────── ganchos em PisoCustom e no motor (fallback do Piso sem contorno) ─────────────
  function ganchoPC() {
    const PC = window.PisoCustom; if (!PC || PC._p263) return !!(PC && PC._p263); PC._p263 = true;
    Object.assign(PC.PADROES, NOVOS);
    const k0 = PC.kindDe, m0 = PC.materialPadrao;
    PC.kindDe = function (pad, obj) { const k = kindDe(pad, obj); return k || k0.apply(this, arguments); };
    PC.materialPadrao = function (engine, obj, THREE, corPadrao, wireframe) {
      if (!wireframe) { const kind = kindDe(this.padraoDe(obj), obj); if (kind) { try { const m = material(THREE, kind); if (m) return m; } catch (e) { console.warn('[PisosReferencia]', e); } } }
      return m0.apply(this, arguments);
    };
    return true;
  }
  function ganchoMotor() {
    const E = window.Engine3D; if (!E || !E.prototype._getProceduralFloorTexture || E.prototype._p263) return !!(E && E.prototype._p263); E.prototype._p263 = true;
    const f0 = E.prototype._getProceduralFloorTexture;
    E.prototype._getProceduralFloorTexture = function (kind, w, d) {
      if (!ehNosso(kind)) return f0.apply(this, arguments);
      /* caminho antigo (caixa com UV 0..1): textura com repeat = tamanho / módulo */
      const tx = texturas(this.THREE, kind); if (!tx) return f0.call(this, 'concreto', w, d);
      if (!tx.mod) return tx.map;
      const ch = kind + '::' + (+w).toFixed(2) + 'x' + (+d).toFixed(2); if (CACHE.has(ch)) return CACHE.get(ch);
      const t = tx.map.clone(); t.needsUpdate = true; t.repeat.set(Math.max(0.1, w || 10) / tx.mod, Math.max(0.1, d || 10) / tx.mod); t.userData = { compartilhado: true, piso263: true }; CACHE.set(ch, t); return t;
    };
    return true;
  }
  const ok = () => ganchoPC() & ganchoMotor();
  if (!ok()) { const t = setInterval(() => { if (ok()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }
  // ───────────── [270ª] painel: configuração do desenho (Piso/Teto › "Desenho de referência") ─────────────
  const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  function painelHtml(obj, atual) {
    const g0 = grupoDe(atual), c = cfgDe(obj, 'cesteiro'), gr = cfgDe(obj, 'granilite'), m = cfgDe(obj, 'manta'), cp = cfgDe(obj, 'carpete');
    const num = (g, k, v, rot, min, max, st, tit) => '<label class="map-panel-field" style="flex:1;min-width:92px" title="' + esc(tit || rot) + '"><span>' + rot + '</span><input type="number" data-pr="' + g + '.' + k + '" min="' + min + '" max="' + max + '" step="' + st + '" value="' + esc(v) + '"></label>';
    const chk = (g, k, v, rot, tit) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + esc(tit || rot) + '"><input type="checkbox" data-pr="' + g + '.' + k + '" style="width:auto"' + (v ? ' checked' : '') + '><span>' + rot + '</span></label>';
    const cor = (g, k, v, rot) => '<label class="map-panel-field" style="flex:1"><span>' + rot + '</span><input type="color" data-pr="' + g + '.' + k + '" value="' + esc(v) + '"></label>';
    const linha = (h) => '<div style="display:flex;gap:6px;flex-wrap:wrap">' + h + '</div>';
    const numV = (g, k, v, rot, tit) => '<label class="map-panel-field" style="flex:1;min-width:92px" title="' + esc(tit || rot) + '"><span>' + rot + '</span><input type="number" data-pr="' + g + '.' + k + '" data-vazio="1" min="0" max="100" step="0.5" placeholder="geral" value="' + (v == null ? '' : esc(v)) + '"></label>';   /* [277ª] vazio = valor geral */
    const sec = (g, h) => '<div data-pr-sec="' + g + '" style="display:' + (g0 === g ? 'grid' : 'none') + ';gap:4px;border-left:3px solid #94a3b8;padding-left:6px;margin:4px 0">' + h + '</div>';
    return '<div id="obj-pisoref-wrap">'
      + sec('cesteiro', chk('cesteiro', 'bordas', c.bordas, 'Faixa de concreto aparente nas bordas', 'Uma faixa de concreto aparente junto da borda (padrão 21 cm por lado; 0 = sem faixa naquele lado — a sobra das placas inteiras não vai para ele) e as laterais do piso (a altura) em concreto')
        + linha(num('cesteiro', 'cima', c.cima, 'Cima (cm)', 0, 200, 0.5, 'Lado −y do piso (em cima no 2D)') + num('cesteiro', 'baixo', c.baixo, 'Baixo (cm)', 0, 200, 0.5, 'Lado +y do piso (embaixo no 2D)') + num('cesteiro', 'esq', c.esq, 'Esquerda (cm)', 0, 200, 0.5, 'Lado −x do piso') + num('cesteiro', 'dir', c.dir, 'Direita (cm)', 0, 200, 0.5, 'Lado +x do piso'))
        + linha(chk('cesteiro', 'inteiras', c.inteiras !== false, 'Apenas blocos inteiros (sobra com cimento)', 'O bloco tem tamanho fixo (25,27 cm — 15 blocos em 3,79 m). Ligado (padrão): o que não dá um bloco inteiro fica de cimento (nas faixas, se houver; senão dividido entre os dois lados). Desligado: a sobra recebe uma parte cortada do bloco seguinte'))
        + linha(chk('cesteiro', 'limo', c.limo, 'Limo (ação do tempo)', 'Manchas verdes de limo nas juntas e junto das bordas') + num('cesteiro', 'limoInt', c.limoInt, 'Intensidade do limo (%)', 0, 100, 5)))
      + sec('granilite', '<label class="map-panel-field" title="Sequência das placas ao longo do lado comprido, repetida: medida em cm + C (clara) ou E (escura). Ex.: 125C 125C 250E 250E. Só a letra, sem número (ex.: C C C ou C E 225C): a placa usa a medida padrão dos campos dela (Clara: comprimento / Escura: comprimento)."><span>Ordem das placas (C = clara, E = escura; só a letra = medida padrão)</span><input type="text" data-pr="granilite.seq" value="' + esc(gr.seq) + '"></label>'
        + linha(num('granilite', 'borda', gr.borda, 'Borda (cm)', 0, 100, 0.5, 'Largura da faixa da borda (mesmo material da placa clara) nos lados sem valor próprio; 0 = sem borda') + num('granilite', 'bordaSeg', gr.bordaSeg, 'Peça da borda (cm)', 10, 1000, 1, 'Comprimento de cada peça da faixa da borda (só com "Borda alinhada com as placas" desmarcado)') + num('granilite', 'junta', gr.junta, 'Junta (mm)', 0, 20, 0.5))
        /* [277ª] bordas por lado e largura das placas */
        + linha(numV('granilite', 'bCima', gr.bCima, 'Borda cima (cm)', 'Lado −y do piso (em cima no 2D); vazio = a Borda geral; 0 = sem borda') + numV('granilite', 'bBaixo', gr.bBaixo, 'Borda baixo (cm)', 'Lado +y do piso') + numV('granilite', 'bEsq', gr.bEsq, 'Borda esquerda (cm)', 'Lado −x do piso') + numV('granilite', 'bDir', gr.bDir, 'Borda direita (cm)', 'Lado +x do piso'))
        /* [278ª] medidas próprias da placa clara e da escura + adaptar ou não */
        + linha(num('granilite', 'compClara', gr.compClara, 'Clara: comprimento (cm)', 5, 2000, 0.5, 'Placa clara (padrão 125 × 203 cm)') + num('granilite', 'largClara', gr.largClara, 'Clara: largura (cm)', 5, 2000, 0.5, 'Medida na largura do corredor (paralela à da escura)'))
        + linha(num('granilite', 'compEscura', gr.compEscura, 'Escura: comprimento (cm)', 5, 2000, 0.5, 'Placa escura (padrão 250 × 203 cm)') + num('granilite', 'largEscura', gr.largEscura, 'Escura: largura (cm)', 5, 2000, 0.5, 'Medida na largura do corredor (paralela à da clara)'))
        + linha(chk('granilite', 'adaptar', gr.adaptar, 'Placas se adaptam ao piso', 'Ligado: as placas esticam/encolhem para fechar inteiras no piso. Desligado: tamanho fixo, e o que faltar recebe o recorte de uma placa') + num('granilite', 'colunas', gr.colunas, 'Colunas (0 = auto)', 0, 20, 1, 'Quantas placas na largura do corredor (0 = pela largura das placas)'))
        + linha(chk('granilite', 'bordaAlinhada', gr.bordaAlinhada !== false, 'Borda alinhada com as placas', 'As peças da borda têm o comprimento da placa do miolo ao lado (125 ou 250 cm), com as juntas na continuação das juntas do miolo'))
        /* [286ª] contagem das placas a partir da borda (ou da beirada do piso) e meia junta nas duas pontas da sequência */
        + linha(chk('granilite', 'contarDaBorda', gr.contarDaBorda !== false, 'Contar as placas depois da borda', 'Ligado (como sempre): a 1ª placa da sequência começa depois da borda — a borda empurra a contagem. Desligado: a contagem começa na beirada do piso; a borda cobre o começo da 1ª placa e as juntas ficam nas mesmas posições com ou sem borda')
          + chk('granilite', 'meiaJunta', !!gr.meiaJunta, 'Meia junta nas pontas da sequência', 'Metade da junta na beirada das duas pontas da sequência (cima e baixo, ou esquerda e direita, conforme o lado comprido): vários pisos em fila ficam com a junta uniforme'))
        + linha(cor('granilite', 'clara', gr.clara, 'Cor clara') + cor('granilite', 'escura', gr.escura, 'Cor escura')))
      + sec('manta', linha(num('manta', 'larg', m.larg, 'Largura das peças (cm)', 20, 400, 0.5) + num('manta', 'clara', m.clara, 'Manta clara (cm)', 5, 400, 0.5, 'Comprimento da peça clara (padrão 1 m)') + num('manta', 'escura', m.escura, 'Azul-marinho (cm)', 0, 400, 0.5, 'Comprimento da peça azul-marinho (padrão 25 cm); 0 = só a clara'))
        + linha(num('manta', 'junta', m.junta, 'Espaço entre as peças (mm, 0–6)', 0, 6, 0.5, 'Fresta entre as peças, onde aparece o concreto') + num('manta', 'desloc', m.desloc, 'Deslocamento (cm)', -400, 400, 1, 'Onde começa a sequência a partir do canto do piso')
          + '<label class="map-panel-field" style="flex:1"><span>Sequência ao longo de</span><select data-pr="manta.dir"><option value="x"' + (m.dir !== 'y' ? ' selected' : '') + '>x (largura)</option><option value="y"' + (m.dir === 'y' ? ' selected' : '') + '>y (profundidade)</option></select></label>')
        + linha(cor('manta', 'corClara', m.corClara, 'Cor da manta clara') + cor('manta', 'corEscura', m.corEscura, 'Cor da azul-marinho')))
      + sec('carpete', linha(cor('carpete', 'cor', cp.cor, 'Cor do carpete') + num('carpete', 'mescla', cp.mescla, 'Mescla dos fios (%)', 0, 100, 5, 'Quanto os fios claros/escuros variam em volta da cor')))   /* [278ª] */
      + '</div>';
  }
  function ligarPainel(panel, obj, salvarCampo) {
    const w = panel && panel.querySelector('#obj-pisoref-wrap'); if (!w) return;
    let estado = JSON.parse(JSON.stringify((obj && obj.pisoRef) || {}));
    panel.querySelector('#obj-padrao')?.addEventListener('change', (e) => { const g = grupoDe(e.target.value); w.querySelectorAll('[data-pr-sec]').forEach((d) => { d.style.display = d.dataset.prSec === g ? 'grid' : 'none'; }); });
    w.querySelectorAll('[data-pr]').forEach((el) => el.addEventListener('change', () => {
      const [g, k] = el.dataset.pr.split('.'); let v;
      if (el.type === 'checkbox') v = el.checked; else if (el.type === 'number') { if (el.dataset.vazio && String(el.value).trim() === '') v = null; else { v = parseFloat(String(el.value).replace(',', '.')); if (!Number.isFinite(v)) return; v = Math.max(+el.min, Math.min(+el.max, v)); } } else v = el.value;   /* [277ª] campo vazio = valor geral */
      estado = Object.assign({}, estado, { [g]: Object.assign({}, CFG0[g], estado[g] || {}, { [k]: v }) }); salvarCampo({ pisoRef: JSON.parse(JSON.stringify(estado)) });
    }));
  }
  window.PisosReferencia = { NOVOS, kindDe, texturas, material, concretoLado, TL281,   /* [284ª] concretoLado: o concreto lavado da borda da placa cesteiro, usado nas laterais do piso e em pilar/viga/teto */ desenharCesteiro, desenharGranilite, desenharVinilico, desenharManta, desenharBordasLimo, desenharLajota, desenharBrita, desenharCarpete, seqDe,   /* [354ª] seqDe exportado para o teste */  caixa, CFG0, cfgDe, grupoDe, painelHtml, ligarPainel, MEDIDAS: { S1, GS1, S2, BORDA3, CLARA3, ESCURA3, JUNTA3 } };
})();
