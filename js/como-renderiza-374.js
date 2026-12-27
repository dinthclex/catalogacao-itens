/* ============================================================================================================================================
 * js/como-renderiza-374.js — [374ª rodada, lote C] 🎞️ COMO A RENDERIZAÇÃO FUNCIONA (window.ComoRenderiza374)
 *
 * Pedido (verbatim): "Nas 'configurações 3D', na seção '⚡ Desempenho e renderização', além dos dois botões que já tem ali, faça um terceiro botão:
 * 'Como a renderização funciona'. Ao clicar nesse botão, deve ser aberta uma janela. Nela, deve haver explicação de como a renderização funciona
 * com uma animação simples, alguns retângulos representando cada frame e outra representação 3D, com vários quadros sendo construídos
 * (renderizados) e passando como em um carrossel. Faça um cenário de exemplo com objetos nele e um personagem andando pelo cenário. Os quadros
 * vão sendo produzidos e apresentados em uma tela. Deve ter botões de ir para o próximo quadro e voltar para o quadro anterior para ir
 * percorrendo quadro a quadro. Deve ser possível clicar, no carrossel 3D, e arrastar para o lado e ir percorrendo os quadros. Deve ser possível
 * iniciar de novo, definir o tamanho do buffer (quantidade de quadros). Faça em uma resolução baixa. Otimize toda essa interação para essa
 * janela. Uma pequena tevezinha, com tela, vai exibindo o que o quadro atual está desenhado. O controle do personagem pode ser automático
 * (como em um filme) ou pelo teclado (WASD + espaço). Deve haver uma vista top-down, com o FOV, screen e olho destacados (um tronco de
 * pirâmide, só que em 2D, por conta dos cortes near e far). E os objetos desse cenário. Deve ter um controle de velocidade, de modo que possa
 * se ver todo o processo de construção do quadro, desde o fundo, até os traços e pinturas e impressão de cada pixel. Verifique se tem algum
 * modo estudo em que isso se aplica e adicione a ele."
 *
 * Decisão: janela PRÓPRIA (o "📘 Como a otimização funciona" explica o que é cortado ANTES de desenhar; aqui é como cada quadro é desenhado) —
 * com um botão de ida e volta entre as duas. Também aparece no modo estudo da TV de tubo (botão "🎞️ Quadro 3D no computador" no cabeçalho):
 * a TV desenha a imagem linha a linha com o feixe; o computador monta cada quadro pixel a pixel antes de mandar para a tela.
 *
 * Como funciona (tudo em JavaScript puro, num rasterizador de software de 96 × 60 pixels — o mesmo caminho que a placa de vídeo faz, só que
 * devagar e à vista):
 *   1. LÓGICA: o personagem anda (filme automático ou WASD + espaço para pular);
 *   2. CÂMERA: a câmera vai para o olho dele; o tronco de visão (frustum) é recalculado — na vista de cima ele aparece como um trapézio
 *      (corte near = a "tela", corte far = o fundo), com o olho e o FOV destacados;
 *   3. LIMPAR: o fundo (céu e horizonte) é pintado na imagem inteira;
 *   4. VÉRTICES: os cantos de cada objeto dentro do frustum são projetados na tela (traços em arame);
 *   5. PIXELS: cada triângulo é rasterizado — para cada pixel coberto, o teste de profundidade (z-buffer) decide se ele fica na frente e a cor
 *      é calculada (luz × cor do material) e "impressa";
 *   6. APRESENTAR: o quadro pronto aparece na tevezinha e entra no BUFFER de quadros (o carrossel 3D, com os últimos N quadros).
 * A velocidade escolhe quantos pixels são trabalhados por passo da animação (de "instantâneo" até 3 pixels por vez, para ver um a um).
 * Só roda com a janela aberta e o navegador visível; parado (⏸) não gasta nada.
 *
 * [375ª D] Pedido (verbatim): "ao clicar na barra de título para movê-la, a janela acaba indo para trás. (…) aumente a largura do campo 'Buffer',
 * pois não se está dando para ver o número que está ali. O buffer deve ir até 1000 (atualmente, está limitado a 30). Nos retângulos azuis que
 * representam os quadro, logo acima do corrossel, ao clicar em um deles, deve servir para ir para o quadro correspondente. Devem ser
 * atualizados ao arrastar, não somente ao soltar o arraste. (…) Deve ter um controle para o near (…). Percebi que um efeito de neblina é
 * aplicado, deve ser possível controlar isso. Deve ser possível ver os pixels sendo desenhados, sem os traços dos triângulos (…). Deve ter mais
 * cenários para se observar. Um botão para gerar cenários aleatórios deve ter também. (…) Deve ser possível modificar a resolução, a telinha
 * deve se ajustar de acordo. Deve ser possível modificar a taxa de quadros. Por padrão, fica os valores atuais. Deve aparecer a taxa de quadros
 * em algum lugar. (…) além de WASD+espaço, deve ter SHIFT. Deve se ter a opção de ver o conteúdo da tela em tela cheia. Deve encaixar-se no
 * equivalente ao 'Caber', ou seja, sem distorcer os pixels, o restante deve ficar preto. (…) o botão que foi clicado deve trazer a outra para a
 * frente. Deve ser possível 'Exportar página' com essas janelas."
 * Causa da janela ir para trás: o clique chamava WindowManager.focus, que numera as janelas a partir de 961 — abaixo das Configurações 3D
 * (10.000). Agora quem traz para a frente é Janelas351.porCima (sempre acima da janela flutuante mais alta).
 * O carrossel só mantém 17 cartões no documento (reaproveitados) e a tira de quadros é um desenho só: com 1000 quadros continua leve.
 * O programa inteiro fica numa função com nome (moduloComoRenderiza) para a 📤 Exportar página poder levá-lo junto: o texto dela é o próprio
 * código, lido da memória — por isso exporta também em file:///, sem pedir a pasta do app.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function moduloComoRenderiza() {
  'use strict';
  if (window.ComoRenderiza374) return;
  const NOPOOL = 17;   /* cartões do carrossel no documento */
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const n1 = (v, d) => (+v).toLocaleString('pt-BR', { minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d });
  const LUZ = (() => { const v = [0.45, 0.8, -0.35], n = Math.hypot(...v); return v.map((x) => x / n); })();
  const RESOL = [[48, 30], [64, 40], [96, 60], [128, 80], [160, 100], [240, 150], [320, 200], [80, 60], [160, 120], [320, 240], [160, 90], [320, 180], [64, 64], [60, 96]];

  /* ─────────── cenários (metros; y para cima; o chão em y = 0) ─────────── */
  const caixa = (nome, x, z, w, d, h, cor, y0) => ({ nome, x, z, w, d, h, cor, y0: y0 || 0 });
  const arvore = (x, z, k) => [caixa('Árvore (tronco)', x, z, 0.35 * k, 0.35 * k, 1.6 * k, [110, 78, 48]), caixa('Árvore (copa)', x, z, 1.8 * k, 1.8 * k, 1.4 * k, [70, 150, 70], 1.5 * k)];
  const CENARIOS = {
    sala: { nome: 'Sala e quintal', chao: [[92, 128, 84], [104, 140, 94]], lim: [-8, 8, -8, 10], objs: [
      caixa('Parede', 0, 9, 14, 0.3, 2.6, [205, 196, 180]), caixa('Parede', -7, 3, 0.3, 12, 2.6, [190, 182, 168]), caixa('Mesa', 2, 4, 1.6, 0.8, 0.75, [150, 104, 62]),
      caixa('Caixa', -2.5, 5.5, 0.8, 0.8, 0.8, [214, 160, 64]), caixa('Caixa', -2.4, 5.6, 0.6, 0.6, 0.6, [196, 140, 52], 0.8), caixa('Pilar', 4.5, 7, 0.5, 0.5, 2.6, [160, 160, 168]),
      caixa('Armário', 5.5, 1, 0.6, 1.8, 2, [70, 110, 170]), ...arvore(-4.5, -3, 1), caixa('Cubo vermelho', 1, -4, 1, 1, 1, [210, 60, 60])],
      rota: [[0, -6], [4, -3], [4, 3], [1, 6.5], [-3, 7.5], [-5, 2], [-3, -6]] },
    corredor: { nome: 'Corredor com salas', chao: [[176, 168, 156], [164, 156, 144]], lim: [-7, 7, -10, 12], objs: (() => {
      const L = [], P = [214, 208, 196]; [-1, 1].forEach((s) => { for (let k = 0; k < 4; k++) { const z = -8 + k * 5; L.push(caixa('Parede', s * 1.4, z, 0.15, 3.6, 2.7, P)); L.push(caixa('Divisória', s * 4.2, z + 2.5, 5.5, 0.15, 2.7, [196, 190, 178])); L.push(caixa('Mesa', s * 4.2, z, 1.4, 0.7, 0.75, [150, 104, 62])); L.push(caixa('Monitor', s * 4.2, z, 0.5, 0.08, 0.35, [40, 44, 52], 0.85)); L.push(caixa('Porta aberta', s * 1.85, z + 2.05, 0.8, 0.05, 2.1, [120, 82, 48])); } });
      L.push(caixa('Parede do fundo', 0, 11.6, 3, 0.15, 2.7, P)); L.push(caixa('Extintor', 1.25, 9.3, 0.16, 0.16, 0.55, [210, 40, 40], 0.7)); return L; })(),
      rota: [[0, -9.3], [0, 10], [0.4, 10.3], [0.3, -9.2]] },
    rua: { nome: 'Rua com prédios', chao: [[74, 78, 84], [80, 84, 90]], lim: [-14, 14, -14, 16], objs: (() => {
      const L = [], C = [[176, 120, 96], [150, 160, 176], [196, 180, 140], [130, 150, 130], [170, 140, 170]]; [-1, 1].forEach((s) => { for (let k = 0; k < 5; k++) { const h = 4 + ((k * 7 + (s > 0 ? 3 : 0)) % 5) * 1.8, z = -12 + k * 6; L.push(caixa('Prédio', s * 9, z, 6, 5, h, C[(k + (s > 0 ? 2 : 0)) % 5])); L.push(caixa('Marquise', s * 5.6, z, 0.8, 3, 0.15, [90, 96, 110], 2.7)); L.push(caixa('Calçada', s * 5, z, 2.2, 6, 0.12, [140, 140, 136])); } });
      L.push(caixa('Carro (carroceria)', 2.4, -3, 1.7, 3.8, 0.7, [190, 50, 50], 0.25), caixa('Carro (cabine)', 2.4, -2.8, 1.5, 1.8, 0.55, [70, 90, 110], 0.95), caixa('Carro (carroceria)', -2.4, 7, 1.7, 3.8, 0.7, [50, 90, 180], 0.25), caixa('Carro (cabine)', -2.4, 7.2, 1.5, 1.8, 0.55, [70, 90, 110], 0.95));
      for (let k = 0; k < 4; k++) L.push(caixa('Poste', 4.2, -10 + k * 7, 0.14, 0.14, 4, [110, 114, 120])); return L; })(),
      rota: [[0, -13], [0, -4], [-1.8, 1], [0.6, 7], [0, 14], [1.2, 5], [0, -4]] },
    bosque: { nome: 'Bosque', chao: [[70, 110, 62], [78, 120, 68]], lim: [-11, 11, -11, 13], objs: (() => { const L = [], P = [[-8, -7], [-5, -2], [-9, 3], [-6, 8], [-2.5, 3.5], [3, -7], [6, -3], [9, 2], [4, 3], [7, 8], [1.5, 10], [-3, 12], [9, -9], [-3.5, -9]]; P.forEach(([x, z], i) => L.push(...arvore(x, z, 1 + (i % 4) * 0.35))); [[0.5, 1, 0.5], [-7, -5, 0.8], [6.3, 5, 0.6]].forEach(([x, z, h]) => L.push(caixa('Pedra', x, z, h * 1.8, h * 1.4, h, [140, 140, 144]))); return L; })(),
      rota: [[0, -9], [4.6, -5], [6.6, 1], [5.2, 6], [0, 7], [-4.4, 5.6], [-5, 1.2], [-2, -4]] },
    escada: { nome: 'Praça com escadaria', chao: [[190, 180, 160], [178, 168, 148]], lim: [-10, 10, -10, 12], objs: (() => { const L = []; for (let k = 0; k < 9; k++) L.push(caixa('Degrau ' + (k + 1), 0, 4 + k * 0.45, 8, 0.45, 0.17 * (k + 1), [200 - k * 5, 196 - k * 5, 188 - k * 5])); L.push(caixa('Patamar', 0, 9.6, 8, 3, 1.55, [172, 168, 160])); [-3, -1, 1, 3].forEach((x) => L.push(caixa('Coluna', x, 9, 0.5, 0.5, 3, [222, 218, 206], 1.55))); L.push(caixa('Viga', 0, 9, 7.4, 0.7, 0.5, [212, 206, 194], 4.55)); L.push(caixa('Pedestal', 0, -1, 1.6, 1.6, 0.9, [150, 146, 140])); L.push(caixa('Obelisco', 0, -1, 0.6, 0.6, 3.2, [196, 188, 172], 0.9)); [[-6, -4], [6, -4], [-6, 2], [6, 2]].forEach(([x, z]) => { L.push(caixa('Banco', x, z, 0.5, 1.8, 0.45, [130, 90, 56])); L.push(...arvore(x + Math.sign(x) * 2, z, 1.1)); }); return L; })(),
      rota: [[0, -8], [4, -5], [4.4, 1], [2, 2.6], [-2, 2.6], [-4.4, 1], [-4, -5]] },
  };
  const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* cenário aleatório: a mesma semente monta sempre o mesmo lugar; nada fica em cima da rota do filme */
  function cenarioAleatorio(semente) {
    const R = rng(semente), ent = (a, b) => a + (b - a) * R(), T = 8 + Math.floor(R() * 6), lim = [-T, T, -T, T + 2], base = [ent(70, 190), ent(90, 180), ent(60, 160)].map(Math.round), objs = [], rota = [];
    const np = 6 + Math.floor(R() * 3); for (let i = 0; i < np; i++) { const a = i / np * Math.PI * 2 + ent(-0.2, 0.2), r = T * ent(0.35, 0.8); rota.push([+(Math.sin(a + Math.PI) * r).toFixed(2), +(Math.cos(a + Math.PI) * r + 1).toFixed(2)]); }
    const livre = (x, z, r) => rota.every((p, i) => { const q = rota[(i + 1) % np], dx = q[0] - p[0], dz = q[1] - p[1], t = cl(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) > r + 0.6; }) && objs.every((o) => o.y0 > 0 || Math.hypot(o.x - x, o.z - z) > r + Math.hypot(o.w, o.d) / 2);
    const cor = () => [ent(60, 225), ent(60, 215), ent(55, 215)].map(Math.round), n = 14 + Math.floor(R() * 18);
    for (let i = 0; i < n; i++) for (let tt = 0; tt < 12; tt++) {
      const x = ent(lim[0] + 1, lim[1] - 1), z = ent(lim[2] + 1, lim[3] - 1), k = R(); let novos;
      if (k < 0.25) novos = arvore(x, z, ent(0.8, 1.7)); else if (k < 0.5) { const s = ent(0.5, 1.4); novos = [caixa('Caixa', x, z, s, s, s, cor())]; if (R() < 0.4) novos.push(caixa('Caixa de cima', x, z, s * 0.7, s * 0.7, s * 0.7, cor(), s)); }
      else if (k < 0.65) novos = [caixa('Pilar', x, z, 0.5, 0.5, ent(2, 4), cor())]; else if (k < 0.85) novos = R() < 0.5 ? [caixa('Muro', x, z, ent(2, 6), 0.3, ent(1.2, 2.8), cor())] : [caixa('Muro', x, z, 0.3, ent(2, 6), ent(1.2, 2.8), cor())]; else novos = [caixa('Prédio', x, z, ent(2, 4), ent(2, 4), ent(3, 8), cor())];
      if (!livre(x, z, Math.hypot(novos[0].w, novos[0].d) / 2)) continue; objs.push(...novos); break;
    }
    return { nome: 'Aleatório nº ' + semente, chao: [base, base.map((v) => Math.min(255, v + 12))], lim, objs, rota };
  }
  /* triângulos do mundo: chão em ladrilhos + caixas */
  function montarTris(C) {
    const T = [], [x0c, x1c, z0c, z1c] = C.lim, passo = (x1c - x0c) > 20 ? 2 : 1;
    const quad = (a, b, c, d, cor, obj) => { T.push({ v: [a, b, c], cor, obj }); T.push({ v: [a, c, d], cor, obj }); };
    for (let i = x0c, ii = 0; i < x1c; i += passo, ii++) for (let k = z0c, kk = 0; k < z1c; k += passo, kk++) quad([i, 0, k], [i + passo, 0, k], [i + passo, 0, k + passo], [i, 0, k + passo], C.chao[(ii + kk) & 1], null);
    C.objs.forEach((o, oi) => {
      const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, z0 = o.z - o.d / 2, z1 = o.z + o.d / 2, y0 = o.y0 || 0, y1 = y0 + o.h;
      quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], o.cor, oi);   /* topo */
      if (y0 > 0) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], o.cor, oi);   /* embaixo (peça que não encosta no chão) */
      quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], o.cor, oi);   /* frente (z0) */
      quad([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], o.cor, oi);   /* fundo (z1) */
      quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], o.cor, oi);   /* esquerda */
      quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], o.cor, oi);   /* direita */
    });
    T.forEach((t) => { const [a, b, c] = t.v, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const L = Math.hypot(...n) || 1; n = n.map((x) => x / L); t.n = n; const lam = Math.abs(n[0] * LUZ[0] + n[1] * LUZ[1] + n[2] * LUZ[2]); t.luz = 0.38 + 0.62 * lam; });
    return T;
  }

  /* ─────────── estado ─────────── */
  let J = null;
  const PADRAO = { modo: 'auto', fov: 60, near: 0.3, far: 14, buffer: 10, vel: 'media', W: 96, H: 60, fps: 0, neblina: true, nebIni: 55, tracos: true, mira: true, cenario: 'sala', semente: 1 };
  const passoDt = (S) => 1 / (S.fps || 12);   /* sem taxa escolhida: cada quadro avança 1/12 s do filme, como sempre foi */
  function porCenario(S, id) { S.cenario = id; S.C = id === 'aleatorio' ? cenarioAleatorio(S.semente) : (CENARIOS[id] || CENARIOS.sala); S.tris = montarTris(S.C); recomecar(S); }
  function recomecar(S) {
    const r = S.C.rota; Object.assign(S, { pers: { x: r[0][0], z: r[0][1], yaw: Math.atan2(r[1][0] - r[0][0], r[1][1] - r[0][1]), y: 0, vy: 0 }, rotaI: 1, quadros: [], sel: -1, n: 0, ger: null, etapa: '', info: '', proj: [], triAtual: null, pxAtual: -1, cam: null, iniQ: 0, tempos: [] });
    S.cor.fill(0); for (let i = 3; i < S.cor.length; i += 4) S.cor[i] = 255;
  }
  function porResolucao(S, w, h) { S.W = w; S.H = h; S.cor = new Uint8ClampedArray(w * h * 4); S.zb = new Float32Array(w * h); S.ger = null; S.pxAtual = -1; S.triAtual = null; S.proj = []; for (let i = 3; i < S.cor.length; i += 4) S.cor[i] = 255; }
  function novoEstado(op) { const S = Object.assign({ rodando: true, teclas: new Set(), toques: new Set() }, PADRAO, op || {}); porResolucao(S, S.W, S.H); porCenario(S, S.cenario); return S; }
  const VEL = { instantanea: Infinity, rapida: 1800, media: 260, lenta: 40, muito: 4 };

  /* ─────────── 1. lógica do personagem ─────────── */
  function logica(S, dt) {
    const p = S.pers, ROTA = S.C.rota;
    if (S.modo === 'auto') {
      const alvo = ROTA[S.rotaI % ROTA.length], dx = alvo[0] - p.x, dz = alvo[1] - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.4) S.rotaI = (S.rotaI + 1) % ROTA.length;
      const yawAlvo = Math.atan2(dx, dz); let dy = yawAlvo - p.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
      p.yaw += cl(dy, -1.8 * dt, 1.8 * dt); const v = 1.4 * dt * (Math.abs(dy) > 1 ? 0.3 : 1); p.x += Math.sin(p.yaw) * v; p.z += Math.cos(p.yaw) * v;
    } else {
      /* [380ª V4] a lógica roda uma vez por quadro e, na velocidade média, um quadro leva perto de um segundo: um toque rápido, apertado e solto no meio do
         desenho, não valia nada. O que foi tocado desde o quadro anterior conta neste. */
      const k = new Set([...S.teclas, ...S.toques]), corre = k.has('shift') ? 2.4 : 1, v = 2.2 * dt * corre, g = 2.2 * dt;   /* [375ª D] Shift corre */
      if (k.has('a')) p.yaw -= g; if (k.has('d')) p.yaw += g;
      S.toques.clear();
      const f = (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0), L = S.C.lim; p.x = cl(p.x + Math.sin(p.yaw) * v * f, L[0] + 0.5, L[1] - 0.5); p.z = cl(p.z + Math.cos(p.yaw) * v * f, L[2] + 0.5, L[3] - 0.5);
      /* não atravessa os objetos: é empurrado para fora pelo lado mais perto */
      S.C.objs.forEach((o) => { if ((o.y0 || 0) > p.y + 1.7 || (o.y0 || 0) + o.h <= p.y + 0.18) return; const hx = o.w / 2 + 0.35, hz = o.d / 2 + 0.35, ex = p.x - o.x, ez = p.z - o.z; if (Math.abs(ex) >= hx || Math.abs(ez) >= hz) return; if (hx - Math.abs(ex) < hz - Math.abs(ez)) p.x = o.x + (ex < 0 ? -hx : hx); else p.z = o.z + (ez < 0 ? -hz : hz); });
    }
    if (p.y > 0 || p.vy > 0) { p.vy -= 9.8 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (p.y === 0) p.vy = 0; }
  }

  /* ─────────── câmera e projeção ─────────── */
  function camera(S) {
    const p = S.pers, cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), f = 1 / Math.tan(S.fov * Math.PI / 360), asp = S.W / S.H;
    return { ex: p.x, ey: 1.6 + p.y, ez: p.z, cy, sy, f, asp, near: S.near, far: S.far, W: S.W, H: S.H };
  }
  function vista(c, v) { const dx = v[0] - c.ex, dy = v[1] - c.ey, dz = v[2] - c.ez; return [dx * c.cy - dz * c.sy, dy, dx * c.sy + dz * c.cy]; }   /* x direita, y cima, z para a frente */
  function tela(c, q) { return [(q[0] / q[2]) * c.f / c.asp * (c.W / 2) + c.W / 2, c.H / 2 - (q[1] / q[2]) * c.f * (c.H / 2), q[2]]; }
  /* corte no plano near (Sutherland–Hodgman de um triângulo): devolve 0, 1 ou 2 triângulos em coordenadas de vista */
  function cortarNear(c, a, b, d) {
    const P = [a, b, d], dentro = P.map((q) => q[2] >= c.near), n = dentro.filter(Boolean).length; if (n === 3) return [P]; if (!n) return [];
    const out = []; for (let i = 0; i < 3; i++) { const A = P[i], B = P[(i + 1) % 3], ia = dentro[i], ib = dentro[(i + 1) % 3]; if (ia) out.push(A); if (ia !== ib) { const t = (c.near - A[2]) / (B[2] - A[2]); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, c.near]); } }
    return out.length === 3 ? [out] : [[out[0], out[1], out[2]], [out[0], out[2], out[3]]];
  }

  /* ─────────── 3–6. o quadro, passo a passo (gerador: cada "yield" é um passo da animação) ─────────── */
  function* construir(S) {
    const c = camera(S), W = S.W, H = S.H; S.cam = c; S.proj = []; S.triAtual = null; S.pxAtual = -1;
    S.etapa = 'camera'; S.info = 'A câmera vai para o olho do personagem (x ' + n1(c.ex) + ', z ' + n1(c.ez) + ') e o frustum é recalculado: FOV ' + S.fov + '°, near ' + n1(S.near, 2) + ' m, far ' + n1(S.far) + ' m.'; yield 1;
    /* limpar: céu (degradê) em cima, horizonte embaixo — linha a linha */
    S.etapa = 'limpar'; S.info = 'Limpando a imagem: o fundo (céu) é pintado e o z-buffer volta para "infinitamente longe".';
    for (let y = 0; y < H; y++) { const t = y / H, r = Math.round(120 + 80 * t), g = Math.round(170 + 50 * t), b = Math.round(230 - 10 * t); for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; S.cor[i] = r; S.cor[i + 1] = g; S.cor[i + 2] = b; S.cor[i + 3] = 255; S.zb[y * W + x] = Infinity; } S.pxAtual = y * W + W - 1; yield W; }
    /* vértices: projeta tudo o que está dentro do frustum (corte grosseiro por distância e lado de trás) */
    S.etapa = 'vertices'; S.info = 'Projetando os vértices: cada canto de triângulo vai de metros (mundo) para pixels (tela). O que fica atrás da câmera ou além do far é descartado.';
    let k = 0, nDesc = 0;
    for (const t of S.tris) {
      const vs = t.v.map((v) => vista(c, v)); if (vs.every((q) => q[2] < c.near) || vs.every((q) => q[2] > c.far)) { nDesc++; continue; }
      if (vs.every((q) => q[0] > q[2] * c.asp / c.f * 1.05 + 0.2) || vs.every((q) => q[0] < -q[2] * c.asp / c.f * 1.05 - 0.2)) { nDesc++; continue; }
      cortarNear(c, vs[0], vs[1], vs[2]).forEach((tri) => S.proj.push({ p: tri.map((q) => tela(c, q)), t }));
      if (++k % 6 === 0) yield 6;
    }
    S.info += ' (' + S.proj.length + ' triângulos na vista, ' + nDesc + ' descartados)'; yield 1;
    /* pixels: rasterização com z-buffer */
    S.etapa = 'pixels'; S.info = 'Pintando os pixels: para cada triângulo, cada pixel coberto passa pelo teste de profundidade (z-buffer) e recebe a cor (luz × material' + (S.neblina ? ' × neblina' : '') + ').';
    const ini = S.far * S.nebIni / 100, vao = Math.max(0.01, S.far - ini), comFog = S.neblina;
    for (const pr of S.proj) {
      S.triAtual = pr; const [A, B, C] = pr.p, minX = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), maxX = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), minY = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), maxY = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
      const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-6) continue;
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) / area, w1 = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) / area, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const iz = w0 / A[2] + w1 / B[2] + w2 / C[2], z = 1 / iz, j = y * W + x; S.pxAtual = j;
        if (z < S.zb[j] && z <= S.far) {
          S.zb[j] = z; const L = pr.t.luz, cor = pr.t.cor, fg = comFog ? cl((z - ini) / vao, 0, 1) : 0, i = j * 4;
          S.cor[i] = Math.round(cor[0] * L * (1 - fg) + 175 * fg); S.cor[i + 1] = Math.round(cor[1] * L * (1 - fg) + 205 * fg); S.cor[i + 2] = Math.round(cor[2] * L * (1 - fg) + 225 * fg);
        }
        yield 1;
      }
    }
    S.triAtual = null; S.pxAtual = -1;
    S.etapa = 'apresentar'; S.info = 'Quadro pronto: vai para a tela (a tevezinha) e entra no buffer de quadros (o carrossel). Em seguida começa o próximo.'; yield 1;
  }

  /* ─────────── desenho da janela ─────────── */
  function css() {
    if (document.getElementById('cr374-css')) return; const st = document.createElement('style'); st.id = 'cr374-css';
    st.textContent = '.cr374{position:fixed;left:50%;top:56px;transform:translateX(-50%);width:min(1000px,calc(100vw - 16px));max-height:calc(100vh - 70px);overflow:auto;z-index:100040;background:var(--surface,#0f172a);color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.55);font:13px system-ui,sans-serif}'
      + '.cr374.dentro{position:static;transform:none;width:auto;max-height:none;box-shadow:none}.cr374.dentro .cab{cursor:default;position:static}'
      + '.cr374 .cab{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid #334155;cursor:move;position:sticky;top:0;background:inherit;z-index:200;user-select:none}.cr374 .cab b{flex:1;min-width:200px}'
      + '.cr374 .corpo{padding:10px 12px;display:grid;grid-template-columns:minmax(240px,1fr) auto minmax(220px,1fr);gap:10px;align-items:start}.cr374 .corpo>*{min-width:0}'
      + '@media (max-width:760px){.cr374 .corpo{grid-template-columns:1fr}}'
      + '.cr374 .bloco{background:rgba(255,255,255,.04);border:1px solid #273349;border-radius:10px;padding:8px}.cr374 h5{margin:0 0 6px;font-size:12px;opacity:.8}'
      + '.cr374 canvas{display:block;image-rendering:pixelated}.cr374 .tv{padding:12px 12px 18px;background:linear-gradient(#3a3f4b,#23262e);border-radius:16px;box-shadow:inset 0 0 0 3px #111,0 6px 14px rgba(0,0,0,.4);position:relative}'
      + '.cr374 .tela{border-radius:10px;box-shadow:0 0 0 2px #000;overflow:hidden;background:#000}.cr374 .tv:after{content:"";position:absolute;left:50%;bottom:-10px;width:60px;height:10px;transform:translateX(-50%);background:#23262e;border-radius:0 0 6px 6px}'
      + '.cr374 .tela:fullscreen,.cr374 .tela.cheia{background:#000;border-radius:0;box-shadow:none;display:flex;align-items:center;justify-content:center}.cr374 .tela.cheia{position:fixed;inset:0;z-index:2147483000}'
      + '.cr374 .tela .fpsc{display:none}.cr374 .tela:fullscreen .fpsc,.cr374 .tela.cheia .fpsc{display:block;position:absolute;left:10px;top:8px;font:12px system-ui;color:#cbd5e1;background:rgba(0,0,0,.6);padding:2px 8px;border-radius:6px}'
      + '.cr374 .tela{position:relative}.cr374 .tela:focus{outline:none}.cr374 .tela .cmd380{display:none}.cr374 .tela:fullscreen .cmd380,.cr374 .tela.cheia .cmd380{display:flex;position:absolute;left:50%;bottom:14px;transform:translateX(-50%);gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;width:max-content;max-width:94%;font:12.5px system-ui;color:#e2e8f0;background:rgba(2,6,23,.72);border:1px solid rgba(148,163,184,.45);border-radius:10px;padding:6px 10px}'
      + '.cr374 .cmd380 kbd{display:inline-block;min-width:12px;text-align:center;font:600 12px system-ui;padding:2px 6px;margin:0 1px;border:1px solid #64748b;border-bottom-width:2px;border-radius:5px;background:#1e293b;color:#e2e8f0}.cr374 .cmd380 kbd.on{background:#2563eb;border-color:#93c5fd}.cr374 .cmd380 .tc.fora{display:none}'
      + '.cr374 .cmd380 button{font:12.5px system-ui;color:#e2e8f0;background:#1e293b;border:1px solid #64748b;border-radius:7px;padding:4px 9px;cursor:pointer}.cr374 .cmd380 button:hover{background:#334155}.cr374 .tela .ab363,.cr374 .tela #ab363-cab,.cr374 .tela #ab363-rod,.cr374 .tela #sh361-btn{display:none!important}.cr374 .cmd380 label{display:inline-flex;flex-direction:row;gap:5px;align-items:center;margin:0;white-space:nowrap}.cr374 .cmd380 select{font:12.5px system-ui;color:#e2e8f0;background:#1e293b;border:1px solid #64748b;border-radius:7px;padding:3px 5px}'
      + '.cr374 .etapas{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}.cr374 .etapas li{padding:4px 6px;border-radius:6px;border:1px solid transparent;opacity:.6}.cr374 .etapas li.on{opacity:1;border-color:#60a5fa;background:rgba(96,165,250,.14)}'
      + '.cr374 .info{margin-top:6px;font-size:12px;line-height:1.45;min-height:70px;opacity:.9}'
      + '.cr374 .ctl{grid-column:1/-1;display:flex;gap:6px 10px;flex-wrap:wrap;align-items:center}.cr374 .ctl label{display:inline-flex;gap:5px;align-items:center;white-space:nowrap}.cr374 .ctl button,.cr374 .ctl select,.cr374 .ctl input{font-size:12px}.cr374 .ctl select{width:auto!important;min-width:0;padding:2px 4px;height:auto}'
      + '.cr374 .ctl input[type=number]{width:92px!important;min-width:92px;padding:2px 6px;height:auto}.cr374 .ctl input[type=range]{width:96px}.cr374 .ctl output{min-width:44px;font-variant-numeric:tabular-nums;opacity:.85}'
      + '.cr374 .carr{grid-column:1/-1;height:160px;perspective:700px;overflow:hidden;position:relative;cursor:grab;touch-action:none;user-select:none;background:radial-gradient(ellipse at center,#1e293b,#0b1220)}'
      + '.cr374 .anel{position:absolute;left:50%;top:34px;width:0;height:0;transform-style:preserve-3d}'
      + '.cr374 .fr{position:absolute;left:-72px;top:0;width:144px;height:90px;border:2px solid #475569;border-radius:6px;background:#000;transition:transform .25s ease,opacity .25s;will-change:transform;display:flex;align-items:center;justify-content:center}.cr374 .anel.livre .fr{transition:none}.cr374 .fr canvas{width:100%;height:100%;object-fit:contain}.cr374 .fr.sel{border-color:#facc15;box-shadow:0 0 14px rgba(250,204,21,.6)}'
      + '.cr374 .fr span{position:absolute;left:2px;top:1px;font-size:10px;background:rgba(0,0,0,.6);padding:0 3px;border-radius:3px}'
      + '.cr374 .tira{grid-column:1/-1;overflow-x:auto;overflow-y:hidden;cursor:pointer;touch-action:pan-x}.cr374 .tira canvas{image-rendering:auto}'
      + '.cr374 .carimbo{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);background:rgba(250,204,21,.92);color:#111;font:600 11px system-ui;padding:2px 8px;border-radius:999px;pointer-events:none;white-space:nowrap}';
    (document.head || document.documentElement).appendChild(st);
  }
  function abrir(op) {
    op = op && op.dentro ? op : {};
    if (J && J.el.isConnected) { foco(); return J; }
    css(); const S = novoEstado();
    const el = document.createElement('div'); el.className = 'cr374' + (op.dentro ? ' dentro' : ''); el.tabIndex = -1; el.setAttribute('role', op.dentro ? 'region' : 'dialog'); el.setAttribute('aria-label', 'Como a renderização funciona');
    const res = RESOL.map(([w, h]) => '<option value="' + w + 'x' + h + '"' + (w === S.W && h === S.H ? ' selected' : '') + '>' + w + ' × ' + h + (w === 96 && h === 60 ? ' (padrão)' : w * 3 === h * 4 ? ' (4:3)' : w * 9 === h * 16 ? ' (16:9)' : w === h ? ' (quadrada)' : w < h ? ' (em pé)' : '') + '</option>').join('');
    const fpsO = [['0', 'livre (padrão)'], ['1', '1 por segundo'], ['5', '5 por segundo'], ['12', '12 por segundo (desenho animado)'], ['24', '24 por segundo (cinema)'], ['30', '30 por segundo'], ['60', '60 por segundo']].map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('');
    const cen = Object.keys(CENARIOS).map((k) => '<option value="' + k + '">' + CENARIOS[k].nome + '</option>').join('') + '<option value="aleatorio">🎲 Aleatório (pela semente)</option>';
    el.innerHTML = '<div class="cab"' + (op.dentro ? '' : ' title="Arraste por aqui para mover a janela"') + '><b>🎞️ Como a renderização funciona — cada quadro, do fundo ao último pixel</b><button type="button" class="btn sm secondary" data-otim title="A outra explicação: o que é cortado ANTES de desenhar (distância, frustum, blocos, limites). Se já estiver aberta, vem para a frente.">📘 Como a otimização funciona</button><button type="button" class="btn sm secondary" data-exp title="Salva esta explicação (sozinha ou com as outras duas) como uma página web que funciona sem o app">📤 Exportar página</button><button type="button" class="btn sm secondary" data-x title="Fechar (Esc)">✕</button></div>'
      + '<div class="corpo">'
      + '<div class="bloco"><h5>🗺️ Vista de cima: o cenário, o personagem, o olho e o frustum</h5><canvas data-cima width="300" height="230" style="width:100%;max-width:300px;height:auto;image-rendering:auto"></canvas><div style="font-size:11px;opacity:.75;margin-top:4px">O trapézio é o tronco de visão visto de cima: a linha amarela curta é o corte <b>near</b> (a "tela"), a do fundo é o corte <b>far</b>; os lados são o <b>FOV</b>. Objetos fora dele nem são desenhados.</div></div>'
      + '<div class="bloco" style="display:flex;flex-direction:column;align-items:center"><h5>📺 A tela (quadro sendo construído · <span data-restxt></span> pixels)</h5><div class="tv"><div class="tela" data-tela tabindex="-1"><canvas data-tv></canvas><span class="fpsc" data-fpsc></span><div class="cmd380" data-cmd><span class="tc"><kbd data-t="w">W</kbd><kbd data-t="s">S</kbd> anda <kbd data-t="a">A</kbd><kbd data-t="d">D</kbd> vira <kbd data-t="shift">Shift</kbd> corre <kbd data-t=" ">Espaço</kbd> pula</span><button type="button" data-a="quem" title="Quem move o personagem: você, pelo teclado, ou o filme automático"></button><label title="Quanto do quadro é desenhado por vez. Na instantânea os quadros saem inteiros e o personagem anda sem esperar">Velocidade <select data-k="vel2"></select></label><button type="button" data-a="play2" title="Para ou continua o desenho dos quadros"></button><button type="button" data-a="cheia" title="Volta para a janela com todas as etapas (tecla Esc)">✕ Sair da tela cheia (Esc)</button></div></div></div><div data-qtxt style="font-size:11.5px;margin-top:14px;opacity:.85"></div><div data-fpst title="Quadros prontos por segundo, medidos agora, e quanto tempo do filme cada quadro avança" style="font-size:11.5px;margin-top:3px;font-variant-numeric:tabular-nums;color:#93c5fd"></div></div>'
      + '<div class="bloco"><h5>🧭 Etapas de cada quadro</h5><ol class="etapas" data-etapas>'
      + [['logica', '1. Lógica: o personagem anda'], ['camera', '2. Câmera no olho; frustum recalculado'], ['limpar', '3. Limpar: pintar o fundo'], ['vertices', '4. Vértices: projetar os cantos (traços)'], ['pixels', '5. Pixels: profundidade + cor de cada pixel'], ['apresentar', '6. Apresentar e guardar no buffer']].map(([k, t]) => '<li data-e="' + k + '">' + t + '</li>').join('')
      + '</ol><div class="info" data-info></div></div>'
      + '<div class="ctl"><button type="button" class="btn sm" data-a="play" title="Tocar / pausar (Espaço com a janela em foco, fora do modo teclado)">⏸ Pausar</button>'
      + '<button type="button" class="btn sm secondary" data-a="ant" title="Volta um quadro no buffer (mostra na tela)">⏮ Quadro anterior</button><button type="button" class="btn sm secondary" data-a="prox" title="Avança um quadro no buffer; no fim do buffer, constrói o próximo">Próximo quadro ⏭</button>'
      + '<button type="button" class="btn sm secondary" data-a="etapa" title="Avança uma etapa do quadro (parado)">▶| Próxima etapa</button>'
      + '<button type="button" class="btn sm secondary" data-a="reini" title="Volta o personagem ao início e esvazia o buffer">🔄 Recomeçar</button>'
      + '<button type="button" class="btn sm secondary" data-a="cheia" title="Mostra só a telinha em tela cheia, no maior tamanho que cabe sem distorcer os pixels; o resto fica preto. Esc sai.">⛶ Tela cheia</button></div>'
      + '<div class="ctl"><label title="O lugar por onde o personagem anda">Cenário <select data-k="cenario">' + cen + '</select></label>'
      + '<label title="O número que gera o cenário aleatório: a mesma semente monta sempre o mesmo lugar">Semente <input type="number" data-k="semente" min="1" max="999999" step="1" value="' + S.semente + '"></label>'
      + '<button type="button" class="btn sm secondary" data-a="sorteia" title="Sorteia outra semente e monta um cenário novo">🎲 Gerar cenário aleatório</button>'
      + '<label title="Quem move o personagem. No teclado: W/S andam, A/D viram, Shift corre, Espaço pula">Personagem <select data-k="modo"><option value="auto">automático (filme)</option><option value="teclado">teclado (WASD + Shift + espaço)</option></select></label></div>'
      + '<div class="ctl"><label title="Quantos pixels são trabalhados a cada passo da animação">Velocidade <select data-k="vel"><option value="instantanea">instantânea (quadro inteiro)</option><option value="rapida">rápida</option><option value="media" selected>média</option><option value="lenta">lenta</option><option value="muito">muito lenta (pixel a pixel)</option></select></label>'
      + '<label title="Quantos quadros novos começam por segundo, no máximo. Cada quadro avança o filme em 1 ÷ taxa. Livre: um atrás do outro, avançando 1/12 s por quadro.">Taxa de quadros <select data-k="fps">' + fpsO + '</select></label>'
      + '<label title="Quantos pixels a telinha tem: mais pixels = imagem mais nítida e mais trabalho por quadro">Resolução <select data-k="res">' + res + '</select></label>'
      + '<label title="Quantos quadros o buffer (carrossel) guarda, de 3 a 1000">Buffer <input type="number" data-k="buffer" min="3" max="1000" step="1" value="' + S.buffer + '"> quadros</label><span data-mem style="opacity:.7;font-size:11.5px"></span></div>'
      + '<div class="ctl"><label title="Campo de visão vertical">FOV <input type="range" data-k="fov" min="30" max="100" value="' + S.fov + '"><output data-o="fov"></output></label>'
      + '<label title="Corte near (a frente do frustum, a &quot;tela&quot;): o que está mais perto do olho que isto não é desenhado">near <input type="range" data-k="near" min="0.05" max="4" step="0.05" value="' + S.near + '"><output data-o="near"></output></label>'
      + '<label title="Corte far (o fundo do frustum)">far <input type="range" data-k="far" min="4" max="40" value="' + S.far + '"><output data-o="far"></output></label>'
      + '<label title="Mistura a cor do objeto com a do céu conforme a distância, para o corte do far não aparecer de repente"><input type="checkbox" data-k="neblina" checked> neblina</label>'
      + '<label title="A partir de que parte do far a neblina começa (0 % = no olho; 100 % = só no fundo)">começa em <input type="range" data-k="nebIni" min="0" max="100" value="' + S.nebIni + '"><output data-o="nebIni"></output></label>'
      + '<label title="Desmarcado: vê só os pixels sendo pintados, sem os traços dos triângulos por cima"><input type="checkbox" data-k="tracos" checked> traços dos triângulos</label>'
      + '<label title="O quadradinho vermelho em volta do pixel que está sendo pintado agora"><input type="checkbox" data-k="mira" checked> marcar o pixel atual</label></div>'
      + '<div class="tira" data-tira title="Cada retângulo é um quadro: azul = pronto (no buffer), laranja = sendo construído. Clique ou arraste para ir ao quadro."><canvas height="22"></canvas></div>'
      + '<div class="carr" data-carr><div class="anel" data-anel></div><div class="carimbo">🖱️ Clique e arraste para o lado para percorrer os quadros do buffer</div></div>'
      + '<div style="grid-column:1/-1;font-size:12px;line-height:1.5;opacity:.85"><b>Por que isso importa:</b> no Ver em 3D a placa de vídeo faz estas mesmas etapas, com milhões de pixels, de 30 a 60 vezes por segundo — cada quadro tem só 16 a 33 ms. O que pesa: (1) quantos triângulos passam pela etapa 4 (o 🎯 orçamento de triângulos e o LOD cortam isso), (2) quantos pixels são pintados na etapa 5 — a resolução e as vezes que o mesmo pixel é pintado de novo por objetos que ficam atrás (o z-buffer joga fora, mas o trabalho já foi feito), (3) quantas chamadas de desenho levam os triângulos até a placa. Sem placa de vídeo (desenho por software), é o processador que faz tudo isto — por isso fica tão mais lento.</div>'
      + '</div>';
    (op.dentro || document.body).appendChild(el);
    J = { el, S, dentro: !!op.dentro, cima: el.querySelector('[data-cima]').getContext('2d'), tvc: el.querySelector('[data-tv]'), tira: el.querySelector('[data-tira] canvas'), raf: 0, carrPos: null, cartoes: [] };
    J.tv = J.tvc.getContext('2d'); J.tmp = document.createElement('canvas');
    if (op.dentro) { el.querySelector('[data-x]').remove(); el.querySelector('[data-exp]').remove(); if (!window.DocOtimizacao && !document.getElementById('sec-otim')) el.querySelector('[data-otim]').remove(); }
    ligar(el); ajustarTela(); if (!op.dentro) foco(); rotulos(); desenharCarrossel(); desenharTudo(); laco();
    return J;
  }
  /* traz para a frente de todas as janelas flutuantes (inclusive das Configurações 3D) */
  function foco() { if (!J || J.dentro) return; try { if (window.Janelas351 && Janelas351.porCima) Janelas351.porCima(J.el); else J.el.style.zIndex = '100060'; } catch (e) { /* ignora */ } }
  function fechar() { if (!J) return; const j = J; J = null; cancelAnimationFrame(j.raf); window.removeEventListener('resize', j.aoMedir); document.removeEventListener('fullscreenchange', j.aoMedir); if (j.ro) j.ro.disconnect(); j.el.remove(); }
  /* a telinha: o desenho tem a resolução escolhida ampliada um número INTEIRO de vezes (para os traços ficarem finos) e aparece com ~288 px;
     em tela cheia usa o maior tamanho que cabe, na mesma proporção */
  function ajustarTela() {
    const S = J.S, W = S.W, H = S.H, k = J.esc = Math.max(2, Math.ceil(288 / Math.max(W, H * 1.6))), c = J.tvc, box = J.el.querySelector('[data-tela]');
    if (c.width !== W * k || c.height !== H * k) { c.width = W * k; c.height = H * k; }
    const cheia = document.fullscreenElement === box || box.classList.contains('cheia'); let e = Math.min(288 / W, 216 / H);
    if (cheia) { const w = window.innerWidth, h = window.innerHeight; e = Math.min(w / W, h / H); }
    c.style.width = Math.round(W * e) + 'px'; c.style.height = Math.round(H * e) + 'px'; J.tmp.width = W; J.tmp.height = H; J.img = new ImageData(W, H);
    J.el.querySelector('[data-restxt]').textContent = W + ' × ' + H;
  }
  function telaCheia() {
    const box = J.el.querySelector('[data-tela]');
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (box.classList.contains('cheia')) { box.classList.remove('cheia'); ajustarTela(); comandosCheia(); desenharTudo(); J.el.focus({ preventScroll: true }); return; }
    /* [380ª V4] "Ao selecionar 'teclado (WASD + Shift + espaço)' (…) e clicar em Tela cheia, os controles do teclado acabam por não funcionar". Em tela cheia
       o navegador desliga tudo o que está fora do elemento ampliado: o foco pedido para a janela era recusado, ia para a página, e as teclas nunca chegavam aqui.
       Quem recebe o foco agora é a própria telinha, que está dentro da janela; as teclas sobem dela até o ouvinte de sempre. */
    const focar = () => { if (!J) return; comandosCheia(); box.focus({ preventScroll: true }); };
    const reserva = () => { if (!J) return; box.classList.add('cheia'); ajustarTela(); desenharTudo(); focar(); };   /* navegador sem tela cheia: cobre a página */
    try { const p = box.requestFullscreen && box.requestFullscreen(); if (!p) reserva(); else p.then(focar).catch(reserva); } catch (e) { reserva(); }
  }
  /* a barra que aparece só em tela cheia: as teclas (acesas enquanto apertadas), quem move o personagem, pausar e sair */
  function comandosCheia() {
    if (!J) return; const S = J.S, el = J.el, q = el.querySelector('[data-a="quem"]'), p = el.querySelector('[data-a="play2"]'), t = el.querySelector('.cmd380 .tc'); if (!q) return;
    q.textContent = S.modo === 'teclado' ? '🎞️ Deixar no automático' : '⌨️ Usar o teclado'; p.textContent = S.rodando ? '⏸ Pausar' : '▶ Tocar'; t.classList.toggle('fora', S.modo !== 'teclado'); teclasAcesas();
    const v = el.querySelector('[data-k="vel"]'), v2 = el.querySelector('[data-k="vel2"]'); if (v && v2) { if (!v2.options.length) v2.innerHTML = v.innerHTML; v2.value = S.vel; }
  }
  function teclasAcesas() { if (J) J.el.querySelectorAll('.cmd380 kbd').forEach((k) => k.classList.toggle('on', J.S.teclas.has(k.dataset.t))); }
  function rotulos() {
    const S = J.S, o = (k, t) => { const x = J.el.querySelector('[data-o="' + k + '"]'); if (x) x.textContent = t; };
    o('fov', S.fov + '°'); o('near', n1(S.near, 2) + ' m'); o('far', n1(S.far, 0) + ' m'); o('nebIni', S.nebIni + ' %');
    const ni = J.el.querySelector('[data-k="nebIni"]'); ni.disabled = !S.neblina; ni.parentNode.style.opacity = S.neblina ? '' : '.45';
    const se = J.el.querySelector('[data-k="semente"]'); se.disabled = S.cenario !== 'aleatorio'; se.parentNode.style.opacity = se.disabled ? '.45' : '';
    J.el.querySelector('[data-mem]').textContent = '≈ ' + n1(S.buffer * S.W * S.H * 4 / 1048576, S.buffer * S.W * S.H * 4 > 10485760 ? 0 : 1) + ' MB com o buffer cheio';
  }
  function irPara(i) { const S = J.S; if (!S.quadros.length) return; pausar(); S.sel = cl(Math.round(i), 0, S.quadros.length - 1); girarPara(S.sel); desenharTudo(); }
  function ligar(el) {
    const S = J.S;
    ['pointerdown', 'mousedown', 'wheel', 'click', 'dblclick', 'contextmenu'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    el.addEventListener('pointerdown', foco, true);
    const bx = el.querySelector('[data-x]'); if (bx) bx.onclick = fechar;
    const be = el.querySelector('[data-exp]'); if (be) be.onclick = () => { if (window.ExportarExplicacoes375) ExportarExplicacoes375.abrir(['render']); };
    const bo = el.querySelector('[data-otim]'); if (bo) bo.onclick = () => { const s = J.dentro && document.getElementById('sec-otim'); if (s) { s.scrollIntoView({ behavior: 'smooth' }); return; } try { if (window.DocOtimizacao && DocOtimizacao.abrir) DocOtimizacao.abrir(); } catch (e) { /* ignora */ } };
    J.aoMedir = (e) => { if (!J) return; ajustarTela(); desenharTira(); desenharTudo(); comandosCheia(); if (e && e.type === 'fullscreenchange' && !document.fullscreenElement && J.emCheia) J.el.focus({ preventScroll: true }); J.emCheia = document.fullscreenElement === el.querySelector('[data-tela]'); }; window.addEventListener('resize', J.aoMedir); document.addEventListener('fullscreenchange', J.aoMedir);
    /* arrastar a janela */
    if (!J.dentro) { const cab = el.querySelector('.cab'); let o = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); o = { x: e.clientX - r.left, y: e.clientY - r.top }; el.style.transform = 'none'; el.style.left = r.left + 'px'; try { cab.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
      cab.addEventListener('pointermove', (e) => { if (!o) return; el.style.left = cl(e.clientX - o.x, 80 - el.offsetWidth, innerWidth - 80) + 'px'; el.style.top = cl(e.clientY - o.y, 0, innerHeight - 40) + 'px'; }); const fim = () => { o = null; }; cab.addEventListener('pointerup', fim); cab.addEventListener('pointercancel', fim); }
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
      if (k === 'play') { S.rodando = !S.rodando; a.textContent = S.rodando ? '⏸ Pausar' : '▶ Tocar'; if (S.rodando) { S.sel = -1; S.tempos = []; desenharCarrossel(); laco(); } desenharTudo(); comandosCheia(); }
      else if (k === 'play2') { el.querySelector('[data-a="play"]').click(); el.querySelector('[data-tela]').focus({ preventScroll: true }); }
      else if (k === 'quem') { const s = el.querySelector('[data-k="modo"]'); s.value = S.modo === 'teclado' ? 'auto' : 'teclado'; S.modo = s.value; S.teclas.clear(); S.toques.clear(); comandosCheia(); el.querySelector('[data-tela]').focus({ preventScroll: true }); }
      else if (k === 'ant') { if (S.quadros.length) irPara(S.sel < 0 ? S.quadros.length - 1 : S.sel - 1); else pausar(); }
      else if (k === 'prox') { pausar(); if (S.sel >= 0 && S.sel < S.quadros.length - 1) irPara(S.sel + 1); else { S.sel = -1; terminarQuadro(); girarPara(S.quadros.length - 1); desenharTudo(); } }
      else if (k === 'etapa') { pausar(); S.sel = -1; passoEtapa(); desenharTudo(); }
      else if (k === 'reini') { recomecar(S); J.carrPos = null; desenharCarrossel(); desenharTudo(); }
      else if (k === 'cheia') telaCheia();
      else if (k === 'sorteia') { S.semente = 1 + Math.floor(Math.random() * 999999); el.querySelector('[data-k="semente"]').value = S.semente; el.querySelector('[data-k="cenario"]').value = 'aleatorio'; trocarCenario('aleatorio'); }
    });
    const trocarCenario = (id) => { porCenario(S, id); J.carrPos = null; rotulos(); desenharCarrossel(); desenharTudo(); };
    el.addEventListener('change', (e) => {
      const k = e.target.dataset.k; if (!k) return; const v = e.target.value;
      if (k === 'vel') S.vel = v; else if (k === 'vel2') { S.vel = v; el.querySelector('[data-k="vel"]').value = v; el.querySelector('[data-tela]').focus({ preventScroll: true }); return; } else if (k === 'modo') { S.modo = v; S.teclas.clear(); S.toques.clear(); if (v === 'teclado') { el.focus({ preventScroll: true }); toast('⌨️ W/S andam, A/D viram, Shift corre e Espaço pula (com esta janela em foco).'); } }
      else if (k === 'buffer') { S.buffer = Math.round(cl(+v || 10, 3, 1000)); e.target.value = S.buffer; if (S.quadros.length > S.buffer) S.quadros.splice(0, S.quadros.length - S.buffer); S.sel = -1; rotulos(); desenharCarrossel(); desenharTudo(); }
      else if (k === 'cenario') trocarCenario(v);
      else if (k === 'semente') { S.semente = Math.round(cl(+v || 1, 1, 999999)); e.target.value = S.semente; trocarCenario('aleatorio'); }
      else if (k === 'fps') { S.fps = +v || 0; S.tempos = []; desenharTudo(); }
      else if (k === 'res') { const [w, h] = v.split('x').map(Number); porResolucao(S, w, h); S.sel = -1; ajustarTela(); rotulos(); desenharTudo(); }
      else if (k === 'neblina' || k === 'tracos' || k === 'mira') { S[k] = e.target.checked; rotulos(); desenharTudo(); }
      if (e.target.tagName === 'SELECT') el.focus({ preventScroll: true });
    });
    el.addEventListener('input', (e) => { const k = e.target.dataset.k; if (['fov', 'near', 'far', 'nebIni'].indexOf(k) < 0) return; S[k] = +e.target.value; rotulos(); if (!S.rodando) { S.cam = camera(S); desenharTudo(); } });
    /* teclado (só com a janela em foco: não briga com o Ver em 3D) */
    el.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase(); e.stopPropagation(); const campo = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox' && e.target.type !== 'range';
      if (k === 'escape') { const b = el.querySelector('.tela.cheia'); if (b) telaCheia(); else if (!document.fullscreenElement && !J.dentro) fechar(); return; }
      if (campo) return;
      if (S.modo === 'teclado') { if (k.length === 1 && 'wasd'.indexOf(k) >= 0) { S.teclas.add(k); S.toques.add(k); e.preventDefault(); } else if (k === 'shift') S.teclas.add('shift'); if (k === ' ') { if (S.pers.y === 0) S.pers.vy = 4.2; S.teclas.add(' '); e.preventDefault(); } teclasAcesas(); }
      else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); el.querySelector('[data-a="play"]').click(); }
      if (k === 'arrowleft' && e.target.type !== 'range') { irPara((S.sel < 0 ? S.quadros.length - 1 : S.sel) - 1); e.preventDefault(); } else if (k === 'arrowright' && e.target.type !== 'range') { if (S.sel >= 0) irPara(S.sel + 1); e.preventDefault(); }
    });
    el.addEventListener('keyup', (e) => { S.teclas.delete(e.key.toLowerCase()); teclasAcesas(); e.stopPropagation(); });
    el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget)) { S.teclas.clear(); teclasAcesas(); } });
    /* tira de quadros: clicar ou arrastar vai ao quadro */
    { const t = J.tira; let ap = false; const em = (e) => { const r = t.getBoundingClientRect(); irPara(Math.floor((e.clientX - r.left) / J.vao)); };
      t.addEventListener('pointerdown', (e) => { ap = true; try { t.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } em(e); }); t.addEventListener('pointermove', (e) => { if (ap) em(e); }); const f = () => { ap = false; }; t.addEventListener('pointerup', f); t.addEventListener('pointercancel', f); }
    /* carrossel: arrastar */
    const carr = el.querySelector('[data-carr]'), anel = el.querySelector('[data-anel]'); let d = null;
    carr.addEventListener('pointerdown', (e) => { if (!S.quadros.length) return; d = { x: e.clientX, p: J.carrPos == null ? S.quadros.length - 1 : J.carrPos }; anel.classList.add('livre'); carr.style.cursor = 'grabbing'; try { carr.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } const cb = carr.querySelector('.carimbo'); if (cb) cb.remove(); pausar(); });
    carr.addEventListener('pointermove', (e) => { if (!d) return; const n = S.quadros.length; J.carrPos = cl(d.p - (e.clientX - d.x) / 70, 0, n - 1); posicionar(J.carrPos); const i = Math.round(J.carrPos); if (i !== S.sel) { S.sel = i; desenharTira(); desenharTudo(); } });   /* [375ª D] a tira acompanha durante o arraste */
    const solta = () => { if (!d) return; d = null; anel.classList.remove('livre'); carr.style.cursor = ''; if (S.quadros.length) irPara(J.carrPos); };
    carr.addEventListener('pointerup', solta); carr.addEventListener('pointercancel', solta);
    J.ro = window.ResizeObserver ? new ResizeObserver(() => { if (J) desenharTira(); }) : null; if (J.ro) J.ro.observe(el.querySelector('[data-tira]'));
  }
  const toast = (m) => { try { Utils.toast(m, { duration: 3500 }); } catch (e) { /* ignora */ } };
  function pausar() { const S = J.S; if (!S.rodando) return; S.rodando = false; const b = J.el.querySelector('[data-a="play"]'); if (b) b.textContent = '▶ Tocar'; }
  /* avança o gerador por N passos */
  function avancar(n) {
    const S = J.S; let feitos = 0;
    while (feitos < n) {
      if (!S.ger) { S.etapa = 'logica'; S.info = 'O personagem anda (' + (S.modo === 'auto' ? 'filme automático' : 'teclado') + ') — a lógica do quadro roda antes de desenhar.'; logica(S, passoDt(S)); S.ger = construir(S); S.iniQ = performance.now(); feitos++; continue; }
      const r = S.ger.next(); if (r.done) { terminarQuadro(true); return true; } feitos += r.value || 1;
    }
    return false;
  }
  function passoEtapa() { const S = J.S, e0 = S.etapa; let guarda = 0; do { if (avancar(1)) break; } while (S.etapa === e0 && ++guarda < 2000000); }
  function terminarQuadro(jaFeito) {
    const S = J.S;
    if (!jaFeito) { if (!S.ger) avancar(1); while (S.ger) { const r = S.ger.next(); if (r.done) break; } }
    S.ger = null; S.n++; const agora = performance.now(); S.tempos.push(agora); while (S.tempos.length > 60 || (S.tempos.length > 2 && agora - S.tempos[0] > 8000)) S.tempos.shift();
    S.quadros.push({ n: S.n, W: S.W, H: S.H, px: new Uint8ClampedArray(S.cor), t: agora }); if (S.quadros.length > S.buffer) S.quadros.splice(0, S.quadros.length - S.buffer);
    desenharCarrossel();
  }
  /* carrossel em "coverflow": o quadro escolhido de frente, os outros girados para os lados e mais ao fundo. Só os 17 mais perto do escolhido
     existem no documento; os cartões são reaproveitados conforme se anda (com 1000 quadros, continuam 17). */
  function posicionar(cont) {
    const S = J.S, anel = J.el.querySelector('[data-anel]'), n = S.quadros.length, meio = Math.round(cont), m = (NOPOOL - 1) / 2, usados = new Set(), sel = S.sel < 0 ? n - 1 : S.sel;
    for (let i = Math.max(0, meio - m); i <= Math.min(n - 1, meio + m); i++) {
      const q = S.quadros[i], s = q.n % NOPOOL; let c = J.cartoes[s]; usados.add(s);
      if (!c) { const f = document.createElement('div'); f.className = 'fr'; const cv = document.createElement('canvas'), sp = document.createElement('span'); f.append(cv, sp); anel.appendChild(f); c = J.cartoes[s] = { f, cv, sp, q: null }; }
      if (c.q !== q) { c.q = q; if (c.cv.width !== q.W || c.cv.height !== q.H) { c.cv.width = q.W; c.cv.height = q.H; } c.cv.getContext('2d').putImageData(new ImageData(q.px, q.W, q.H), 0, 0); c.sp.textContent = '#' + q.n; }
      const off = i - cont, a = Math.abs(off), sg = Math.sign(off), f = c.f; f.style.display = ''; f.classList.toggle('sel', i === sel);
      f.style.transform = 'translateX(' + (off * 62 + sg * Math.min(a, 1) * 46).toFixed(1) + 'px) translateZ(' + (-Math.min(a, 6) * 70).toFixed(1) + 'px) rotateY(' + (-sg * Math.min(a, 1) * 55).toFixed(1) + 'deg)'; f.style.zIndex = String(100 - Math.round(a * 4)); f.style.opacity = a > 7 ? '0' : '1';
    }
    J.cartoes.forEach((c, s) => { if (c && !usados.has(s)) { c.f.style.display = 'none'; } });
  }
  /* tira: um retângulo por quadro num desenho só; com muitos quadros eles afinam (até 4 px) e depois a tira rola */
  function desenharTira() {
    const S = J.S, box = J.el.querySelector('[data-tira]'), c = J.tira, total = Math.max(S.buffer, S.quadros.length), larg = Math.max(100, box.clientWidth), vao = J.vao = cl(larg / total, 4, 30), w = Math.round(vao * total), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (J.tiraW !== w || J.tiraD !== dpr) { J.tiraW = w; J.tiraD = dpr; c.width = Math.min(16000, w * dpr); c.height = 22 * dpr; c.style.width = w + 'px'; c.style.height = '22px'; }
    const g = c.getContext('2d'), kx = c.width / w, folga = vao > 8 ? 4 : 1; g.setTransform(kx, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, 22);
    const sel = S.sel < 0 ? S.quadros.length - 1 : S.sel, n = S.quadros.length;
    for (let i = 0; i < total; i++) { g.fillStyle = i < n ? '#1d4ed8' : i === n ? '#f59e0b' : '#0b1220'; g.fillRect(i * vao + 1, 3, vao - folga, 16); if (vao > 8) { g.strokeStyle = '#475569'; g.lineWidth = 1; g.strokeRect(i * vao + 1.5, 3.5, vao - folga - 1, 15); } }
    if (sel >= 0 && n) { g.strokeStyle = '#facc15'; g.lineWidth = 2; g.strokeRect(sel * vao + 1, 2, Math.max(2, vao - folga), 18); const x = sel * vao; if (x < box.scrollLeft + 10) box.scrollLeft = Math.max(0, x - 40); else if (x > box.scrollLeft + larg - 20) box.scrollLeft = x - larg + 40; }
  }
  function desenharCarrossel() { const S = J.S, n = S.quadros.length; J.carrPos = S.sel < 0 ? n - 1 : S.sel; if (n) posicionar(J.carrPos); else J.cartoes.forEach((c) => { if (c) { c.f.style.display = 'none'; c.q = null; } }); desenharTira(); }
  function girarPara(i) { J.carrPos = i; posicionar(i); desenharTira(); }

  function medida(S) { const t = S.tempos; return t.length > 1 ? (t.length - 1) * 1000 / Math.max(1, t[t.length - 1] - t[0]) : 0; }
  function desenharTudo() {
    const S = J.S, W = S.W, H = S.H, TV = J.esc;
    J.el.querySelectorAll('[data-etapas] li').forEach((li) => li.classList.toggle('on', li.dataset.e === S.etapa));
    const inf = J.el.querySelector('[data-info]'); if (inf.textContent !== S.info) inf.textContent = S.info;
    /* tela: um quadro do buffer (selecionado) ou o que está sendo construído */
    const g = J.tv, qsel = S.sel >= 0 ? S.quadros[S.sel] : null, cw = J.tvc.width, ch = J.tvc.height;
    g.imageSmoothingEnabled = false;
    if (qsel) { const t = J.tmpQ || (J.tmpQ = document.createElement('canvas')); t.width = qsel.W; t.height = qsel.H; t.getContext('2d').putImageData(new ImageData(qsel.px, qsel.W, qsel.H), 0, 0); const e = Math.min(cw / qsel.W, ch / qsel.H), w = qsel.W * e, h = qsel.H * e; g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch); g.drawImage(t, (cw - w) / 2, (ch - h) / 2, w, h); }
    else { J.img.data.set(S.cor); J.tmp.getContext('2d').putImageData(J.img, 0, 0); g.drawImage(J.tmp, 0, 0, cw, ch);
      const tri = (p) => { const [a, b, c] = p; g.moveTo(a[0] * TV, a[1] * TV); g.lineTo(b[0] * TV, b[1] * TV); g.lineTo(c[0] * TV, c[1] * TV); g.closePath(); };
      if (S.tracos && (S.etapa === 'vertices' || S.etapa === 'pixels')) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); S.proj.forEach((pr) => tri(pr.p)); g.stroke(); }
      if (S.tracos && S.triAtual) { g.strokeStyle = '#facc15'; g.lineWidth = 2; g.beginPath(); tri(S.triAtual.p); g.stroke(); }
      if (S.mira && S.pxAtual >= 0 && (S.etapa === 'pixels' || S.etapa === 'limpar')) { const x = S.pxAtual % W, y = Math.floor(S.pxAtual / W); g.strokeStyle = '#ff2d55'; g.lineWidth = 2; g.strokeRect(x * TV - 1, y * TV - 1, TV + 2, TV + 2); }
    }
    const qt = J.el.querySelector('[data-qtxt]'); qt.textContent = qsel ? 'Mostrando o quadro #' + qsel.n + ' do buffer (' + (S.sel + 1) + ' de ' + S.quadros.length + ')' : 'Construindo o quadro #' + (S.n + 1) + (S.pxAtual >= 0 && S.etapa === 'pixels' ? ' · pixel ' + (S.pxAtual % W) + ', ' + Math.floor(S.pxAtual / W) : '');
    const f = medida(S), ft = S.rodando ? (f ? '⏱️ ' + n1(f, f < 10 ? 2 : 0) + ' quadros por segundo' : '⏱️ medindo os quadros por segundo…') : '⏱️ parado'; J.el.querySelector('[data-fpst]').textContent = ft + ' · cada quadro avança ' + (S.fps ? '1/' + S.fps : '1/12') + ' s do filme'; J.el.querySelector('[data-fpsc]').textContent = ft + ' · ' + W + ' × ' + H + ' · Esc sai';
    desenharCima();
  }
  function desenharCima() {
    const S = J.S, g = J.cima, CW = 300, CH = 230, L = S.C.lim, esc2 = Math.min((CW - 16) / (L[1] - L[0]), (CH - 14) / (L[3] - L[2])), mx = (L[0] + L[1]) / 2, mz = (L[2] + L[3]) / 2;
    const P = (x, z) => [CW / 2 + (x - mx) * esc2, CH / 2 - (z - mz) * esc2], linha = (a, b, c, d) => { const [x0, y0] = P(a, b), [x1, y1] = P(c, d); g.moveTo(x0, y0); g.lineTo(x1, y1); };
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, CW, CH);
    g.strokeStyle = 'rgba(148,163,184,.12)'; g.lineWidth = 1; g.beginPath(); const pg = L[1] - L[0] > 20 ? 2 : 1; for (let i = L[0]; i <= L[1]; i += pg) linha(i, L[2], i, L[3]); for (let k = L[2]; k <= L[3]; k += pg) linha(L[0], k, L[1], k); g.stroke();
    const p = S.pers, hHalf = Math.atan(Math.tan(S.fov * Math.PI / 360) * (S.W / S.H));
    const dir = (ang, dd) => [p.x + Math.sin(p.yaw + ang) * dd / Math.cos(ang), p.z + Math.cos(p.yaw + ang) * dd / Math.cos(ang)];
    /* frustum (tronco em 2D) */
    const a1 = dir(-hHalf, S.near), a2 = dir(hHalf, S.near), f1 = dir(-hHalf, S.far), f2 = dir(hHalf, S.far);
    g.fillStyle = 'rgba(96,165,250,.14)'; g.beginPath(); [a1, f1, f2, a2].forEach((q, i) => { const [x, y] = P(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill();
    if (S.neblina && S.nebIni < 100) { const b1 = dir(-hHalf, S.far * S.nebIni / 100), b2 = dir(hHalf, S.far * S.nebIni / 100); g.fillStyle = 'rgba(175,205,225,.16)'; g.beginPath(); [b1, f1, f2, b2].forEach((q, i) => { const [x, y] = P(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); }
    g.strokeStyle = '#60a5fa'; g.lineWidth = 1.5; g.beginPath(); linha(p.x, p.z, f1[0], f1[1]); linha(p.x, p.z, f2[0], f2[1]); g.stroke();
    g.strokeStyle = '#f87171'; g.lineWidth = 2; g.beginPath(); linha(f1[0], f1[1], f2[0], f2[1]); g.stroke();
    g.strokeStyle = '#facc15'; g.lineWidth = 3; g.beginPath(); linha(a1[0], a1[1], a2[0], a2[1]); g.stroke();
    /* objetos (destaque do que está sendo pintado) */
    const desenhando = S.triAtual && S.triAtual.t.obj != null ? S.triAtual.t.obj : -1;
    S.C.objs.forEach((o, i) => { const [x, y] = P(o.x - o.w / 2, o.z + o.d / 2), w = Math.max(1.5, o.w * esc2), d = Math.max(1.5, o.d * esc2); g.fillStyle = 'rgb(' + o.cor.join(',') + ')'; g.globalAlpha = o.y0 ? 0.45 : 0.9; g.fillRect(x, y, w, d); g.globalAlpha = 1; if (i === desenhando) { g.strokeStyle = '#facc15'; g.lineWidth = 2; g.strokeRect(x - 2, y - 2, w + 4, d + 4); } });
    /* rota do filme */
    if (S.modo === 'auto') { const R = S.C.rota; g.strokeStyle = 'rgba(250,204,21,.25)'; g.setLineDash([3, 4]); g.beginPath(); R.concat([R[0]]).forEach((q, i) => { const [x, y] = P(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); g.setLineDash([]); }
    /* personagem e olho */
    { const [x, y] = P(p.x, p.z); g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(x, y, 6 + p.y * 2, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ef4444'; g.beginPath(); g.arc(x + Math.sin(p.yaw) * 4, y - Math.cos(p.yaw) * 4, 2.6, 0, Math.PI * 2); g.fill(); }
    g.font = '10px system-ui'; g.fillStyle = '#facc15'; { const [x, y] = P(a2[0], a2[1]); g.fillText('tela (near)', cl(x + 4, 2, CW - 54), cl(y, 10, CH - 18)); } g.fillStyle = '#f87171'; { const [x, y] = P(f2[0], f2[1]); g.fillText('far ' + S.far + ' m', cl(x + 4, 2, CW - 48), cl(y, 10, CH - 18)); } g.fillStyle = '#e2e8f0'; { const [x, y] = P(p.x, p.z); g.fillText('olho', x + 8, y + 12); } g.fillStyle = '#93c5fd'; g.fillText('FOV ' + S.fov + '° (vertical) · ' + Math.round(hHalf * 360 / Math.PI) + '° (horizontal)', 6, CH - 6);
  }
  function laco() {
    if (!J) return; cancelAnimationFrame(J.raf);
    J.raf = requestAnimationFrame(function tick() {
      if (!J) return; const S = J.S;
      if (document.hidden || !J.el.isConnected) { J.raf = requestAnimationFrame(tick); return; }
      if (S.rodando) {
        /* taxa escolhida: o próximo quadro só começa na hora dele */
        if (!(S.fps && !S.ger && S.iniQ && performance.now() - S.iniQ < 1000 / S.fps - 4)) { const n = VEL[S.vel] || 260; avancar(n === Infinity ? 1e9 : n); desenharTudo(); }
        J.raf = requestAnimationFrame(tick);
      }
    });
  }
  /* botões de acesso: Configurações 3D (grupo ⚡ Desempenho e renderização) e modo estudo da TV de tubo */
  if (!window.EXPLICACOES375) setInterval(() => {
    try {
      const ot = document.getElementById('mc-doc-otim');
      if (ot && !document.getElementById('mc-render374')) { const b = document.createElement('button'); b.type = 'button'; b.className = ot.className; b.id = 'mc-render374'; b.textContent = '🎞️ Como a renderização funciona'; b.title = 'Uma animação de como cada quadro do 3D é desenhado: lógica, câmera, fundo, vértices, pixels e o buffer de quadros'; b.style.cssText = ot.style.cssText; b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); abrir(); }); (ot.parentNode).insertBefore(b, ot.nextSibling); }
      const crt = document.querySelector('.crtE header'); if (crt && !crt.querySelector('[data-cr374]')) { const b = document.createElement('button'); b.className = 'bt'; b.setAttribute('data-cr374', ''); b.textContent = '🎞️ Quadro 3D no computador'; b.title = 'A TV desenha a imagem linha a linha com o feixe; no computador, cada quadro do 3D é montado pixel a pixel antes de ir para a tela — veja como'; b.addEventListener('click', (e) => { e.stopPropagation(); abrir(); }); const ref = crt.querySelector('[data-a="roteiro"]'); crt.insertBefore(b, ref || null); }
    } catch (e) { /* ignora */ }
  }, 900);
  window.ComoRenderiza374 = { abrir, fechar, estado: () => (J ? J.S : null), irPara: (i) => J && irPara(i), _construir: construir, get W() { return J ? J.S.W : PADRAO.W; }, get H() { return J ? J.S.H : PADRAO.H; }, codigo: () => moduloComoRenderiza.toString() };
})();
