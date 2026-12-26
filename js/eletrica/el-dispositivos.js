/* js/eletrica/el-dispositivos.js — [153ª rodada, 05/10/2026] Dispositivos elétricos detalhados (window.EletricaDisp).
 *
 * Pedido: "pesquise sobre as peças usadas no sistema elétrico predial/residencial em sites especializados, busque por datasheets [...] As peças
 * devem ter o lado de fora e o lado de dentro, ou seja, onde os fios se ligam de verdade. As emendas nos parafusos internos deve ter também. A
 * simbologia de planta baixa deve acompanhar no mapa 2D (em substituição ou junto opcionalmente). [...] Tomada deve ficar a 30cm do chão, deve
 * ter o desenho 3D da quantidade de conexões [...] O interruptor deve ter os botões e a animação dos seus botões. [...] Ao receber dois cliques,
 * no 'Ver em 3D', no 'Modo Navegação' [...] Implemente isto, por script, também, nos interruptores, as conexões elétricas devem ser scriptáveis."
 *
 * MEDIDAS (pesquisa em catálogos de fabricantes de tomadas, interruptores e conectores, NBR 14136/5410/5444 — ver
 * claude/pesquisa-dispositivos-eletricos.md no projeto):
 *   - placa 4×2 (vertical): 120 × 82,5 × 8 mm; 4×4: 120 × 127,5 mm. Módulo: 45 × 22,5 mm (deitado), até 3 por 4×2 e 6 por 4×4.
 *   - suporte 113 × 71 mm; caixa de embutir 4×2 (PVC amarela): interna ≈100 × 55 × 47 mm, furos a 83,5 mm.
 *   - tomada 2P+T (NBR 14136): poço hexagonal achatado ≈36,5 × 18 mm, 10 mm de fundo; furos F/N a 19 mm entre centros, Ø4,5 (10 A) / Ø5,3 (20 A);
 *     terra no meio, 3 mm acima da linha F-N; 3 bornes de parafuso atrás (F, T, N); 20 A em vermelho.
 *   - interruptor: tecla basculante ≈44 × 21 mm (curso ≈±7°); simples = 2 bornes (L e retorno), paralelo = 3 (comum + 2), intermediário = 4.
 *   - emendas: conector de alavanca (3 vias: 18,7 × 8,4 × 18,8 mm, alavancas laranja, desencapar 11 mm). Cores NBR 5410: neutro azul-claro,
 *     terra verde(-amarelo), fase preta, retorno branco.
 *   - alturas (NBR 5444): tomada baixa 0,30 m, média 1,30 m, alta 2,00 m; interruptor 1,20 m; quadro ≈1,50 m (centro).
 * DADOS: obj.placa = { modulos?: ['tomada10'|'tomada20'|'interruptor'|'paralelo'|'intermediario'|'pulsador'|'rj45'|'cego'], formato: '4x2'|'4x4',
 *        cor: 'branco'|'preto'|'cinza', altura (m, centro), aberto (vista explodida: placa puxada, caixa e fiação à mostra; no quadro = porta aberta) }.
 *        [253ª] + linha: 'moderna' | 'classica' (espelho 117 × 76 mm com parafusos aparentes, tecla em moldura, tomada em aro sextavado).
 * A posição na parede é automática: o dispositivo procura a parede mais próxima (≤ 25 cm) e encosta a placa na face dela, virada para o cômodo.
 */
(function () {
  'use strict';
  const E = () => window.Eletrica;

  // ───────────────────────── módulos (45 × 22,5 mm) ─────────────────────────
  const COR_FIO = { fase: 0x1a1a1a, neutro: 0x6ec6ff, terra: 0x2e9d3a, retorno: 0xf2f2f2, retorno2: 0xf5d020, rede: 0x2f7fd1 };
  const MOD = {
    tomada10: { rotulo: 'Tomada 2P+T 10 A', tomada: true, furo: 0.0045, bornes: [['F', -0.013, 'fase'], ['T', 0, 'terra'], ['N', 0.013, 'neutro']] },
    tomada20: { rotulo: 'Tomada 2P+T 20 A (vermelha)', tomada: true, furo: 0.0053, vermelho: true, bornes: [['F', -0.013, 'fase'], ['T', 0, 'terra'], ['N', 0.013, 'neutro']] },
    interruptor: { rotulo: 'Interruptor simples', tecla: true, bornes: [['L', -0.009, 'fase'], ['R', 0.009, 'retorno']] },
    paralelo: { rotulo: 'Interruptor paralelo (three-way)', tecla: true, bornes: [['C', -0.013, 'fase'], ['R1', 0, 'retorno'], ['R2', 0.013, 'retorno2']] },
    intermediario: { rotulo: 'Interruptor intermediário (four-way)', tecla: true, bornes: [['E1', -0.015, 'retorno'], ['E2', -0.005, 'retorno2'], ['S1', 0.005, 'retorno'], ['S2', 0.015, 'retorno2']] },
    pulsador: { rotulo: 'Pulsador (campainha/minuteria)', tecla: true, mola: true, bornes: [['L', -0.009, 'fase'], ['R', 0.009, 'retorno']] },
    /* [250ª] "pesquise sobre outros tipos de interruptores e implemente [...] com o mesmo nível de detalhamento" (catálogos Pial Plus, Tramontina,
     * Margirius, Key West, Gira, Leviton — ver assets/pesquisas/pesquisa-250-*.md). Todos cabem no módulo de 45 × 22,5 mm, menos o de cartão
     * (ocupa a placa 4×2 inteira). `ui` escolhe a frente; `tecla` = é um comando (símbolo de interruptor na planta). */
    bipolar: { rotulo: 'Interruptor bipolar 25 A (chuveiro/aquecedor)', tecla: true, ui: 'bipolar', sufixo: '2P', bornes: [['L1', -0.015, 'fase'], ['L2', -0.005, 'neutro'], ['C1', 0.005, 'retorno'], ['C2', 0.015, 'retorno2']] },
    luminoso: { rotulo: 'Interruptor simples com luz (localizador / piloto)', tecla: true, ui: 'luminoso', sufixo: 'L', bornes: [['L', -0.012, 'fase'], ['R', 0, 'retorno'], ['N', 0.012, 'neutro']] },
    dimmer: { rotulo: 'Dimmer rotativo (variador de luz, 300 W 127 V / 600 W 220 V)', tecla: true, ui: 'knob', sufixo: 'D', bornes: [['L', -0.009, 'fase'], ['R', 0.009, 'retorno']] },
    ventilador: { rotulo: 'Variador de velocidade de ventilador (3 velocidades)', tecla: true, ui: 'knob', vel: true, sufixo: 'V', bornes: [['L', -0.012, 'fase'], ['R', 0, 'retorno'], ['N', 0.012, 'neutro']] },
    touch: { rotulo: 'Interruptor touch (vidro, capacitivo, LED)', tecla: true, ui: 'touch', sufixo: 'T', bornes: [['L', -0.012, 'fase'], ['R', 0, 'retorno'], ['N', 0.012, 'neutro']] },
    sensor: { rotulo: 'Sensor de presença de parede (120°, 5 m, 25 s a 3 min)', tecla: true, ui: 'sensor', sufixo: 'S', bornes: [['L', -0.012, 'fase'], ['R', 0, 'retorno'], ['N', 0.012, 'neutro']] },
    chave: { rotulo: 'Interruptor com chave (tambor, 2 posições)', tecla: true, ui: 'chave', sufixo: 'K', bornes: [['L', -0.009, 'fase'], ['R', 0.009, 'retorno']] },
    alavanca: { rotulo: 'Interruptor de alavanca (toggle, industrial/aparente)', tecla: true, ui: 'alavanca', sufixo: 'A', bornes: [['L', -0.009, 'fase'], ['R', 0.009, 'retorno']] },
    cartao: { rotulo: 'Interruptor de cartão (hotel, economizador de energia)', tecla: true, ui: 'cartao', inteiro: true, sufixo: 'C', bornes: [['L', -0.012, 'fase'], ['R', 0, 'retorno'], ['N', 0.012, 'neutro']] },
    rj45: { rotulo: 'Tomada de rede RJ45 (keystone)', rede: true, bornes: [] },
    cego: { rotulo: 'Tampa cega', bornes: [] },
  };
  const TIPOS = {
    tomada: { mod: ['tomada10'], altura: 0.30 },
    'tomada-20a': { mod: ['tomada20'], altura: 0.30 },
    'tomada-dupla': { mod: ['tomada10', 'tomada10'], altura: 0.30, novo: 'Tomada dupla 2P+T 10 A (placa 4×2)', classe: 'tomada' },
    'tomada-tripla': { mod: ['tomada10', 'tomada10', 'tomada10'], altura: 1.10, novo: 'Tomada tripla 2P+T 10 A (bancada, 4×2)', classe: 'tomada' },
    'tomada-4x4': { mod: ['tomada10', 'tomada10', 'tomada20', 'tomada20'], altura: 1.10, formato: '4x4', novo: 'Tomadas 4×4 (2× 10 A + 2× 20 A)', classe: 'tomada' },
    interruptor: { mod: ['interruptor'], altura: 1.20 },
    'interruptor-paralelo': { mod: ['paralelo'], altura: 1.20, novo: 'Interruptor paralelo (three-way)', classe: 'interruptor' },
    'interruptor-tomada': { mod: ['interruptor', 'tomada10'], altura: 1.20, novo: 'Conjunto interruptor + tomada 10 A (4×2)', classe: 'interruptor' },
    'interruptor-pulsador': { mod: ['pulsador'], altura: 1.20, novo: 'Pulsador / campainha (4×2)', classe: 'interruptor' },
    'interruptor-bipolar': { mod: ['bipolar'], altura: 1.20, novo: 'Interruptor bipolar 25 A (chuveiro, 4×2)', classe: 'interruptor' },
    'interruptor-luminoso': { mod: ['luminoso'], altura: 1.20, novo: 'Interruptor com luz localizadora/piloto (4×2)', classe: 'interruptor' },
    'interruptor-dimmer': { mod: ['dimmer'], altura: 1.20, novo: 'Dimmer rotativo — variador de luz (4×2)', classe: 'interruptor' },
    'interruptor-ventilador': { mod: ['ventilador'], altura: 1.20, novo: 'Variador de velocidade de ventilador (4×2)', classe: 'interruptor' },
    'interruptor-touch': { mod: ['touch'], altura: 1.20, novo: 'Interruptor touch de vidro (4×2)', classe: 'interruptor' },
    'interruptor-sensor': { mod: ['sensor'], altura: 1.20, novo: 'Sensor de presença de parede (4×2)', classe: 'interruptor' },
    'interruptor-chave': { mod: ['chave'], altura: 1.20, novo: 'Interruptor com chave (4×2)', classe: 'interruptor' },
    'interruptor-alavanca': { mod: ['alavanca'], altura: 1.20, novo: 'Interruptor de alavanca (toggle, 4×2)', classe: 'interruptor' },
    'interruptor-cartao': { mod: ['cartao'], altura: 1.10, novo: 'Interruptor de cartão de hotel (4×2)', classe: 'interruptor' },
    'tomada-rede': { mod: ['rj45'], altura: 0.30, novo: 'Tomada de rede RJ45 (4×2, keystone)', classe: null },
    'tomada-rede-dupla': { mod: ['rj45', 'rj45'], altura: 0.30, novo: 'Tomada de rede dupla RJ45 (4×2)', classe: null },
    /* [253ª] "deve haver um novo modelo de interruptor e suas variações, assim como na pasta 'interruptores'" (fotos: interruptor de tecla em
     * pé numa placa marfim e conjunto tomada 2P+T + interruptor numa placa cinza envelhecida, ambos com os 2 parafusos de fenda À MOSTRA no
     * espelho). LINHA CLÁSSICA (convencional): espelho 4×2 de 117 × 76 mm (catálogo Alumbra Bianco Pro: 11,7 × 7,6 × 4,16 cm), tecla larga
     * (≈ 32 × 13,5 mm) numa moldura preta (≈ 38 × 19 mm) e a tomada num aro sextavado saliente (≈ 42 × 24 mm). ESTIMADO pelas fotos: tecla,
     * moldura, aro e parafusos (cabeça Ø 7 mm, a ±25 mm do centro com 1 módulo e ±35 mm no conjunto). `linha` = frente clássica;
     * `teclaVertical` = padrão do tipo (a pessoa ainda escolhe no painel); `cor` = cor padrão da placa. */
    'interruptor-classico': { mod: ['interruptor'], altura: 1.20, linha: 'classica', cor: 'marfim', teclaVertical: true, novo: 'Interruptor clássico — espelho com parafusos (4×2)', classe: 'interruptor' },
    'interruptor-classico-duplo': { mod: ['interruptor', 'interruptor'], altura: 1.20, linha: 'classica', cor: 'marfim', teclaVertical: true, novo: 'Interruptor clássico duplo (2 teclas, 4×2)', classe: 'interruptor' },
    'interruptor-classico-triplo': { mod: ['interruptor', 'interruptor', 'interruptor'], altura: 1.20, linha: 'classica', cor: 'marfim', teclaVertical: true, novo: 'Interruptor clássico triplo (3 teclas, 4×2)', classe: 'interruptor' },
    'interruptor-classico-paralelo': { mod: ['paralelo'], altura: 1.20, linha: 'classica', cor: 'marfim', teclaVertical: true, novo: 'Interruptor clássico paralelo (three-way, 4×2)', classe: 'interruptor' },
    'interruptor-classico-tomada': { mod: ['tomada10', 'interruptor'], altura: 1.20, linha: 'classica', cor: 'cinza', teclaVertical: false, novo: 'Conjunto clássico tomada 10 A + interruptor (4×2)', classe: 'interruptor' },
    'interruptor-classico-duplo-tomada': { mod: ['tomada10', 'interruptor', 'interruptor'], altura: 1.20, linha: 'classica', cor: 'marfim', teclaVertical: false, novo: 'Conjunto clássico tomada + 2 interruptores (4×2)', classe: 'interruptor' },
    'tomada-classica': { mod: ['tomada10'], altura: 0.30, linha: 'classica', cor: 'marfim', teclaVertical: false, novo: 'Tomada clássica 2P+T 10 A — espelho com parafusos (4×2)', classe: 'tomada' },
  };
  const QUADROS = { disjuntor: true, 'quadro-distribuicao': true };
  const CORES = { branco: 0xf3f3f0, preto: 0x23252a, cinza: 0x9ca3ab, marfim: 0xe8dfc3 };   /* [253ª] marfim (linha clássica) */
  /* [253ª] linha da placa: 'moderna' (padrão de antes: placa lisa, módulos 45 × 22,5 mm rentes) ou 'classica' (parafusos aparentes, tecla em moldura) */
  const linhaDe = (o) => (o && o.placa && o.placa.linha) || ((TIPOS[o && o.tipo] || {}).linha) || 'moderna';
  const classica = (o) => linhaDe(o) === 'classica';
  const corDe = (o) => (o && o.placa && o.placa.cor) || ((TIPOS[o && o.tipo] || {}).cor) || 'branco';
  /** [253ª] Módulo com frente clássica própria (tecla basculante comum ou tomada); os especiais (dimmer, RJ45…) usam a frente moderna. */
  const temFrenteClassica = (k) => { const d = MOD[k]; return !!(d && (d.tomada || (d.tecla && !d.ui))); };
  /** [253ª] Meia-largura × meia-altura (m) da janela de cada módulo clássico, deitado (x = comprimento). */
  const janelaClassica = (k) => { const d = MOD[k]; if (d && d.tomada) return [0.0212, 0.0122]; if (temFrenteClassica(k)) return [0.0193, 0.0098]; return [0.0229, 0.01165]; };
  const temDisp = (o) => !!(o && (TIPOS[o.tipo] || QUADROS[o.tipo]));

  function modulos(o) { const t = TIPOS[o.tipo]; const m = o.placa && Array.isArray(o.placa.modulos) && o.placa.modulos.length ? o.placa.modulos : (t ? t.mod : []); return m.filter((k) => MOD[k]); }
  function formato(o) { const t = TIPOS[o.tipo] || {}; return (o.placa && o.placa.formato) || t.formato || (modulos(o).length > 3 ? '4x4' : '4x2'); }
  function alturaPadrao(o) { if (QUADROS[o.tipo]) return 1.5; return (TIPOS[o.tipo] || {}).altura || 1.2; }
  function altura(o) { const a = o.placa && +o.placa.altura; return a > 0 ? a : alturaPadrao(o); }
  /** Posições (centro) dos módulos no plano da placa (x horizontal, y vertical), em m. 4×2: coluna única empilhada; 4×4: 2 colunas × 3. */
  /** [246ª] "a peça móvel deve ser posicionada verticalmente e girar na horizontal [...] Isto deve ser opcional": com a tecla vertical
   *  (obj.placa.teclaVertical, padrão ligado), cada módulo fica em pé (22,5 × 45 mm) e os módulos ficam lado a lado; a tecla basculante
   *  então gira em torno do eixo vertical (aperta à esquerda/à direita). Desligado: o modelo de antes (módulos deitados, tecla sobe/desce). */
  const teclaVertical = (o) => { if (o && o.placa && typeof o.placa.teclaVertical === 'boolean') return o.placa.teclaVertical; return (TIPOS[o && o.tipo] || {}).teclaVertical !== false; };   /* [253ª] padrão por tipo (o conjunto clássico nasce com os módulos deitados, como na foto) */
  /** [253ª] Linha clássica: os módulos têm tamanhos diferentes (aro da tomada 42 × 24 mm, moldura da tecla 38 × 19 mm), então são empilhados
   *  pelo tamanho real com folga de 11 mm (deitados) ou postos lado a lado com 4 mm (em pé). 4×4: duas colunas/linhas de até 3. */
  function posClassica(o, ms, f) {
    const rot = teclaVertical(o), out = [], grupos = f === '4x4' && ms.length > 3 ? [ms.slice(0, 3), ms.slice(3)] : [ms];
    grupos.forEach((gr, gi) => {
      const off = grupos.length > 1 ? (gi === 0 ? 1 : -1) * 0.03 : 0;
      if (!rot) {   /* deitados: empilhados de cima para baixo */
        const hs = gr.map((k) => janelaClassica(k)[1] * 2), tot = hs.reduce((a, b) => a + b, 0) + 0.011 * (gr.length - 1); let y = tot / 2;
        gr.forEach((k, i) => { out.push({ k, x: -off, y: y - hs[i] / 2, cl: true }); y -= hs[i] + 0.011; });
      } else {   /* em pé: lado a lado, da esquerda para a direita */
        const ws = gr.map((k) => janelaClassica(k)[1] * 2), tot = ws.reduce((a, b) => a + b, 0) + 0.004 * (gr.length - 1); let x = -tot / 2;
        gr.forEach((k, i) => { out.push({ k, rot: true, x: x + ws[i] / 2, y: off, cl: true }); x += ws[i] + 0.004; });
      }
    });
    return out;
  }
  function posModulos(o) {
    const ms = modulos(o), f = formato(o), out = [];
    { const k = ms.find((x) => MOD[x].inteiro); if (k) { out.push({ k, x: 0, y: 0, inteiro: true }); return out; } }   /* [250ª] cartão: ocupa a placa inteira */
    if (classica(o)) return posClassica(o, ms, f);   /* [253ª] */
    if (teclaVertical(o)) {
      if (f === '4x4') ms.forEach((k, i) => { const lin = i < 3 ? 0 : 1, col = i % 3, nl = Math.min(3, ms.length - lin * 3); out.push({ k, rot: true, x: (col - (nl - 1) / 2) * 0.0235, y: ms.length > 3 ? (lin === 0 ? 0.0255 : -0.0255) : 0 }); });
      else { const n = ms.length; ms.forEach((k, i) => out.push({ k, rot: true, x: (i - (n - 1) / 2) * 0.0235, y: 0 })); }
      return out;
    }
    if (f === '4x4') ms.forEach((k, i) => { const col = i < 3 ? 0 : 1, lin = i % 3; out.push({ k, x: col === 0 ? -0.0255 : 0.0255, y: (1 - lin) * 0.0235 * (Math.min(3, ms.length - col * 3) > 1 ? 1 : 0) }); });
    else { const n = ms.length; ms.forEach((k, i) => out.push({ k, x: 0, y: n === 1 ? 0 : n === 2 ? (i === 0 ? 0.0125 : -0.0125) : (1 - i) * 0.0235 })); }
    return out;
  }

  // ───────────────────────── pose: encosta na parede mais próxima ─────────────────────────
  function distSeg(px, py, w) {
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((px - w.x1) * dx + (py - w.y1) * dy) / L2));
    const qx = w.x1 + t * dx, qy = w.y1 + t * dy; return { d: Math.hypot(px - qx, py - qy), qx, qy, dx, dy, t };
  }
  /** { x, y (centro, mundo), z, rotY, parede } — +z local = para fora da parede (para o cômodo). Sem parede perto: usa o ângulo do objeto. */
  /** [378ª] "O objetivo é usar todos os itens do catálogo de objetos para testá-los e verificar se estão funcionando": andar (para achar a parede),
   *  superfície do piso e altura do CENTRO da placa, no mundo. CAUSA: a elevação do objeto era ignorada; nos prédios de peças (piso 0 + elevação
   *  absoluta) as tomadas, os interruptores e os quadros dos andares de cima eram desenhados no térreo, e nenhum cabo de força alcançava o andar.
   *  Preso num móvel, ou no 1º andar do mapa fora de um prédio de peças: a altura da placa vale sozinha. Posto em cima de uma laje (elevação = a da
   *  laje): laje + altura da placa. Gerado junto com o prédio: a elevação já é a do centro. */
  function nivel(o, map) {
    const alt = (map && +map.alturaPiso) || 2.8, base = (o.piso || 0) * alt, el = +o.elevacao || 0, an = o.edificio ? +o.edificio.andar : NaN, ed = Number.isFinite(an);
    if (o.semParede || (!ed && Math.abs(el) < 1.6)) return { k: o.piso || 0, piso: base, y: base + altura(o) };
    const k = ed ? an : Math.floor((el + 0.05) / alt), r = el - k * alt, laje = r > -0.05 && r <= 0.2, sup = laje ? el : k * alt + (ed ? 0.15 : 0), pl = o.placa ? +o.placa.altura : 0;
    return { k: (o.piso || 0) + k, piso: base + sup, y: base + (pl > 0 ? sup + pl : laje ? el + alturaPadrao(o) : el) };
  }
  function pose(o, map) {
    const N = nivel(o, map), yC = N.y;
    let melhor = null;
    /* [265ª] dispositivo preso num móvel (tomadas do app na aba das mesas 25/26): não procura parede — fica onde o móvel o colocou */
    if (!o.semParede) ((map && map.walls) || []).forEach((w) => { if ((w.piso || 0) !== N.k) return; const r = distSeg(+o.x || 0, +o.y || 0, w), esp = +w.espessura || 0.12; if (r.d <= esp / 2 + 0.25 && (!melhor || r.d - esp / 2 < melhor.r.d - melhor.esp / 2)) melhor = { w, r, esp }; });
    if (melhor) {
      const { r, esp } = melhor; let nx = (+o.x || 0) - r.qx, ny = (+o.y || 0) - r.qy, nl = Math.hypot(nx, ny);
      if (nl < 1e-4) { const a = -(o.angulo || 0); nx = Math.sin(a); ny = Math.cos(a); const L = Math.hypot(r.dx, r.dy); const px = -r.dy / L, py = r.dx / L; const s = Math.sign(nx * px + ny * py) || 1; nx = px * s; ny = py * s; nl = 1; }
      nx /= nl; ny /= nl;
      return { x: r.qx + nx * esp / 2, z: r.qy + ny * esp / 2, y: yC, rotY: Math.atan2(nx, ny), parede: true, wallId: melhor.w.id };
    }
    return { x: +o.x || 0, z: +o.y || 0, y: yC, rotY: -(o.angulo || 0), parede: false };
  }
  // [158ª] instalação aparente (caixa de sobrepor na face da parede), tampa (placa) retirada e eletroduto opcional
  const PUXADO = 0.04;   // tampa retirada: suporte + módulos puxados para fora da caixa (como o eletricista faz), presos pelos fios
  const aparente = (o) => !!(o && o.placa && o.placa.instalacao === 'aparente');
  const semTampa = (o) => !!(o && o.placa && o.placa.semTampa);
  const sobreporDe = (o, p) => !p.parede || aparente(o);
  const ELETRODUTOS = {
    corrugado_amarelo: { rotulo: 'Corrugado flexível amarelo (leve) ¾"', r: 0.0125, cor: 0xf2c230, corrugado: true },
    corrugado_laranja: { rotulo: 'Corrugado flexível laranja (reforçado) ¾"', r: 0.0125, cor: 0xf07c1e, corrugado: true },
    pvc_rigido: { rotulo: 'Eletroduto rígido PVC roscável ¾" (preto)', r: 0.0131, cor: 0x26282c, luva: 3 },
    aco: { rotulo: 'Eletroduto de aço galvanizado ¾"', r: 0.0133, cor: 0xa9aeb5, metal: true, luva: 3 },
  };
  const eletrodutoDe = (o) => { const k = o && o.placa && o.placa.eletroduto; return k && ELETRODUTOS[k] ? Object.assign({ k }, ELETRODUTOS[k]) : null; };
  /** Trecho RETO vertical de eletroduto (de y0 a y1, em z), com ondulação no corrugado e luvas a cada barra (rígido). */
  function eletrodutoReto(T, mk, def, y0, y1, z) {
    const g = new T.Group(), L = Math.abs(y1 - y0); if (L < 0.005) return g;
    const segs = def.corrugado ? Math.min(1600, Math.ceil(L / 0.0015)) : 1, geo = new T.CylinderGeometry(def.r, def.r, L, 14, segs, true);
    if (def.corrugado) { const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), k = 1 + 0.085 * Math.cos(2 * Math.PI * (y + L / 2) / 0.006); pa.setX(i, pa.getX(i) * k); pa.setZ(i, pa.getZ(i) * k); } geo.computeVertexNormals(); }
    const m = new T.Mesh(geo, mk(def.cor, def.metal ? { emissive: 0x111111 } : {})); m.position.set(0, (y0 + y1) / 2, z); g.add(m);
    if (def.luva) for (let d = def.luva; d < L - 0.05; d += def.luva) { const lv = new T.Mesh(new T.CylinderGeometry(def.r * 1.18, def.r * 1.18, 0.045, 14), mk(def.cor)); lv.position.set(0, Math.min(y0, y1) + d, z); g.add(lv); }
    const bucha = new T.Mesh(new T.CylinderGeometry(def.r * 1.3, def.r * 1.3, 0.006, 14), mk(def.metal ? 0x8a8f96 : 0x3a3d42)); bucha.position.set(0, y0, z); g.add(bucha);   // bucha/arruela na entrada da caixa
    return g;
  }
  function localParaMundo(p, lx, ly, lz) { const c = Math.cos(p.rotY), s = Math.sin(p.rotY); return { x: p.x + lx * c + lz * s, y: p.y + ly, z: p.z - lx * s + lz * c }; }

  /** Portas de energia/rede de um dispositivo (para os cabos do simulador de PC): tomadas s1..sN e RJ45 rj1..rjN, na face de cada módulo. */
  function portas(o) {
    const out = []; let nt = 0, nr = 0; const zF = 0.009 + (sobreporDe(o, pose(o, mapaDe(o))) ? 0.047 : 0) + (semTampa(o) && !(o.placa && o.placa.aberto) ? PUXADO : 0);   // [158ª] tampa retirada: módulos puxados 4 cm
    posModulos(o).forEach((m) => {
      const d = MOD[m.k];
      if (d.tomada) { nt++; out.push({ id: 's' + nt, tipo: 'ac', rotulo: (d.rotulo + ' ' + (nt > 1 ? nt : '')).trim(), local: [m.x, m.y, zF], normal: [0, 0, 1], ativa: true }); }
      if (d.rede) { nr++; out.push({ id: 'rj' + nr, tipo: 'rj45', rotulo: 'RJ45 ' + nr, local: [m.x, m.y - 0.002, zF], normal: [0, 0, 1], ativa: true }); }
    });
    return out;
  }
  function mapaDe(o) { const ms = [window.MapView && MapView._map, window.View3D && View3D._map]; for (const m of ms) if (m && (m.objects || []).indexOf(o) >= 0) return m; return ms[0] || ms[1] || null; }
  function portaMundo(map, o, portaId) {
    const pt = portas(o).find((p) => p.id === portaId); if (!pt) return null;
    const p = pose(o, map), w = localParaMundo(p, pt.local[0], pt.local[1], pt.local[2]);
    return { x: w.x, y: w.y, z: w.z, nx: Math.sin(p.rotY), ny: 0, nz: Math.cos(p.rotY), porta: pt };
  }

  // ───────────────────────── 3D ─────────────────────────
  function fab(T, wf, cw) { return (cor, ex) => { if (wf) return new T.MeshBasicMaterial({ color: cw, wireframe: true }); const e = Object.assign({ color: cor }, ex || {}); return new T.MeshLambertMaterial(e); }; }
  function retArred(T, w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
  function hexPath(T, P, w, h, cx, cy) { const a = w / 2, b = h / 2, c = b; P.moveTo(cx - a, cy); P.lineTo(cx - a + c, cy + b); P.lineTo(cx + a - c, cy + b); P.lineTo(cx + a, cy); P.lineTo(cx + a - c, cy - b); P.lineTo(cx - a + c, cy - b); P.lineTo(cx - a, cy); return P; }
  const caixa = (T, mk, w, h, d, cor, ex) => new T.Mesh(new T.BoxGeometry(w, h, d), mk(cor, ex));
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };

  /* ───────────── [250ª] frentes especiais dos interruptores (medidas de catálogo; coordenadas do módulo: x = 45 mm, y = 22,5 mm) ───────────── */
  const ANG_DIM = (n) => 2.36 - Math.max(0, Math.min(1, n)) * 4.72;   /* dimmer: de +135° (mínimo) a −135° (máximo), sentido horário */
  const ANG_VEL = [2.3, 0.75, -0.75, -2.3];                              /* variador do ventilador: 0 (desl.), 1, 2, 3 */
  const FRENTES = {
    /** Botão giratório Ø 19 mm com serrilha (18 frisos), anel, linha indicadora e escala na face. */
    knob(T, mk, d, cor, wf, g) {
      g.add(at(caixa(T, mk, 0.045, 0.0225, 0.003, cor), 0, 0, -0.0015));
      const anel = new T.Mesh(new T.TorusGeometry(0.0103, 0.0007, 6, 32), mk(0x8f959c)); anel.position.z = 0.0004; g.add(anel);
      const escala = d.vel ? ANG_VEL.map((a, i) => ({ a, s: i === 0 ? 0.0016 : 0.0009 + i * 0.0003 })) : Array.from({ length: 9 }, (_, i) => ({ a: ANG_DIM(i / 8), s: 0.0006 + i * 0.00012 }));
      escala.forEach(({ a, s }) => { const dz = new T.Mesh(new T.CircleGeometry(s, 10), mk(0x6b7280)); dz.position.set(Math.cos(a + Math.PI / 2) * 0.0118, Math.sin(a + Math.PI / 2) * 0.0098, 0.0002); g.add(dz); });
      const piv = new T.Group(); piv.position.z = 0.0008; g.add(piv);
      const corpo = new T.Mesh(new T.CylinderGeometry(0.0092, 0.0095, 0.011, 28), mk(cor)); corpo.rotation.x = Math.PI / 2; corpo.position.z = 0.0055; piv.add(corpo);
      for (let i = 0; i < 18; i++) { const a = i * Math.PI * 2 / 18, f = caixa(T, mk, 0.0011, 0.0007, 0.009, cor); f.position.set(Math.cos(a) * 0.0094, Math.sin(a) * 0.0094, 0.0055); f.rotation.z = a; piv.add(f); }
      const topo = new T.Mesh(new T.CylinderGeometry(0.0084, 0.0092, 0.0012, 28), mk(cor)); topo.rotation.x = Math.PI / 2; topo.position.z = 0.0114; piv.add(topo);
      const linha = caixa(T, mk, 0.0011, 0.0058, 0.0004, d.vel ? 0x2563eb : 0xf59e0b); linha.position.set(0, 0.0048, 0.0122); piv.add(linha);   /* aponta para o nível */
      return { tipo: 'knob', piv, vel: !!d.vel };
    },
    /** Vidro temperado escuro com o anel de toque (LED azul ligado, vermelho fraco desligado — localizador) e o símbolo "liga". */
    touch(T, mk, d, cor, wf, g) {
      const vidro = new T.Mesh(new T.BoxGeometry(0.045, 0.0225, 0.003), wf ? mk(0) : new T.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.1 })); vidro.position.z = -0.0015; g.add(vidro);
      const brilho = new T.Mesh(new T.PlaneGeometry(0.043, 0.004), wf ? mk(0) : new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08 })); brilho.position.set(0, 0.006, 0.00005); brilho.rotation.z = -0.25; g.add(brilho);
      const led = wf ? mk(0) : new T.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x3b82f6, emissiveIntensity: 1.8 });
      const anel = new T.Mesh(new T.TorusGeometry(0.0052, 0.00045, 6, 36), led); anel.position.z = 0.0002; g.add(anel);
      const arco = new T.Mesh(new T.TorusGeometry(0.0026, 0.0004, 6, 24, Math.PI * 1.5), led); arco.rotation.z = Math.PI * 0.75 - Math.PI / 2 + Math.PI; arco.position.z = 0.0002; g.add(arco);
      const barra = caixa(T, mk, 0.0007, 0.0028, 0.0003, 0); barra.material = led; barra.position.set(0, 0.0016, 0.0002); g.add(barra);
      return { tipo: 'led', mat: led, modo: 'touch' };
    },
    /** Sensor: lente de Fresnel em domo facetado (Ø 19 mm), LED de detecção e os dois trimpots (TEMPO e SENS.) com fenda. */
    sensor(T, mk, d, cor, wf, g) {
      g.add(at(caixa(T, mk, 0.045, 0.0225, 0.003, cor), 0, 0, -0.0015));
      const aro = new T.Mesh(new T.TorusGeometry(0.0098, 0.0008, 6, 24), mk(cor)); aro.position.z = 0.0005; g.add(aro);
      const lente = new T.Mesh(new T.SphereGeometry(0.0093, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), wf ? mk(0) : new T.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, transparent: true, opacity: 0.93, flatShading: true }));
      lente.rotation.x = Math.PI / 2; lente.scale.set(1, 0.75, 1); lente.position.z = 0.0003; g.add(lente);
      [-1, 1].forEach((sx) => { const tp = new T.Mesh(new T.CylinderGeometry(0.0019, 0.0019, 0.0012, 14), mk(0x2563eb)); tp.rotation.x = Math.PI / 2; tp.position.set(sx * 0.0175, 0.003, 0.0006); g.add(tp); const fe = caixa(T, mk, 0.0026, 0.0004, 0.0003, 0xe5e7eb); fe.position.set(sx * 0.0175, 0.003, 0.0013); fe.rotation.z = sx * 0.6; g.add(fe); const et = caixa(T, mk, 0.0045, 0.0009, 0.0002, 0x9ca3af); et.position.set(sx * 0.0175, -0.0012, 0.0001); g.add(et); });
      const led = wf ? mk(0) : new T.MeshStandardMaterial({ color: 0x450a0a, emissive: 0x000000, emissiveIntensity: 2.2 });
      const l = new T.Mesh(new T.SphereGeometry(0.0011, 10, 6), led); l.position.set(0.0175, -0.0065, 0.0004); g.add(l);
      return { tipo: 'led', mat: led, modo: 'sensor' };
    },
    /** Tambor de fechadura cromado (Ø 12 mm) com a chave inserida (palheta + cabeça com furo); gira 90° para ligar. */
    chave(T, mk, d, cor, wf, g) {
      g.add(at(caixa(T, mk, 0.045, 0.0225, 0.003, cor), 0, 0, -0.0015));
      const tambor = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0066, 0.004, 28), mk(0xc0c5cc, { emissive: 0x111111 })); tambor.rotation.x = Math.PI / 2; tambor.position.z = 0.002; g.add(tambor);
      [0, 1].forEach((i) => { const m = caixa(T, mk, 0.0007, 0.0028, 0.0003, 0x374151); m.position.set(i ? -0.0115 : 0, i ? 0 : 0.0098, 0.0001); if (i) m.rotation.z = Math.PI / 2; g.add(m); });   /* marcas 0 e I */
      const piv = new T.Group(); piv.position.z = 0.004; g.add(piv);
      const fenda = caixa(T, mk, 0.0013, 0.0068, 0.0004, 0x111827); fenda.position.z = 0.0002; piv.add(fenda);
      const pal = caixa(T, mk, 0.0011, 0.0062, 0.010, 0xb8a46a); pal.position.z = 0.0055; piv.add(pal);
      const cab = new T.Mesh(new T.CylinderGeometry(0.0085, 0.0085, 0.0022, 24), mk(0xb8a46a)); cab.rotation.z = Math.PI / 2; cab.position.z = 0.0165; piv.add(cab);
      const furo = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.0026, 12), mk(0x1f2937)); furo.rotation.z = Math.PI / 2; furo.position.set(0, 0.0045, 0.0165); piv.add(furo);
      return { tipo: 'chave', piv };
    },
    /** Alavanca (toggle) metálica com porca sextavada e bucha roscada; bascula ±24° em torno do eixo do módulo. */
    alavanca(T, mk, d, cor, wf, g) {
      g.add(at(caixa(T, mk, 0.045, 0.0225, 0.003, cor), 0, 0, -0.0015));
      const porca = new T.Mesh(new T.CylinderGeometry(0.0068, 0.0068, 0.0025, 6), mk(0xb6bcc4, { emissive: 0x0f0f0f })); porca.rotation.x = Math.PI / 2; porca.position.z = 0.0013; g.add(porca);
      const bucha = new T.Mesh(new T.CylinderGeometry(0.0045, 0.0045, 0.004, 18), mk(0xa7adb5)); bucha.rotation.x = Math.PI / 2; bucha.position.z = 0.0045; g.add(bucha);
      [-1, 1].forEach((sy) => { const t = caixa(T, mk, 0.004, 0.0008, 0.0002, 0x374151); t.position.set(0, sy * 0.0098, 0.0001); g.add(t); });   /* ON / OFF */
      const piv = new T.Group(); piv.position.z = 0.0062; g.add(piv);
      const haste = new T.Mesh(new T.CylinderGeometry(0.0017, 0.0026, 0.018, 14), mk(0xd1d5db, { emissive: 0x111111 })); haste.rotation.x = Math.PI / 2; haste.position.z = 0.009; piv.add(haste);
      const bola = new T.Mesh(new T.SphereGeometry(0.0024, 14, 10), mk(0xe5e7eb)); bola.position.z = 0.018; piv.add(bola);
      return { tipo: 'alavanca', piv };
    },
    /** Interruptor de cartão: caixa com a fenda (58 mm), LED-guia e o cartão ISO (85,6 × 54 mm) entrando de frente. */
    cartao(T, mk, d, cor, wf, g) {
      const caixaC = caixa(T, mk, 0.072, 0.034, 0.012, cor); caixaC.position.set(0, 0.012, 0.006); g.add(caixaC);
      const fenda = caixa(T, mk, 0.059, 0.0028, 0.0005, 0x0b0b0c); fenda.position.set(0, 0.012, 0.0122); g.add(fenda);
      const guia = caixa(T, mk, 0.062, 0.006, 0.0006, 0xd1d5db); guia.position.set(0, 0.012, 0.0121); g.add(guia); guia.position.z = 0.01215; fenda.position.z = 0.0123;
      const led = wf ? mk(0) : new T.MeshStandardMaterial({ color: 0x14532d, emissive: 0x000000, emissiveIntensity: 2 });
      const l = new T.Mesh(new T.CircleGeometry(0.0016, 12), led); l.position.set(0, -0.022, 0.0002); g.add(l);
      const ic = caixa(T, mk, 0.012, 0.0016, 0.0002, 0x9ca3af); ic.position.set(0, -0.028, 0.0001); g.add(ic);
      const card = new T.Group(); card.position.set(0, 0.012, 0.0122); g.add(card);
      const cp = new T.Mesh(new T.BoxGeometry(0.054, 0.0008, 0.0856), mk(0xf8fafc)); cp.position.z = 0.0856 / 2 - 0.042; card.add(cp);
      const faixa = caixa(T, mk, 0.054, 0.0009, 0.009, 0x1d4ed8); faixa.position.z = 0.032; card.add(faixa);
      const chip = caixa(T, mk, 0.011, 0.001, 0.009, 0xd4af37); chip.position.set(-0.015, 0, 0.012); card.add(chip);
      return { tipo: 'cartao', card, led };
    },
  };

  /** Frente de um módulo (centro no plano z=0 da face). Devolve { g, tecla } */
  function frenteModulo(T, mk, k, corPlaca, wf) {
    const d = MOD[k], g = new T.Group(); let tecla = null;
    const corMod = d.vermelho ? 0xc0392b : corPlaca;
    if (d.tomada) {
      const s = retArred(T, 0.045, 0.0225, 0.002); s.holes.push(hexPath(T, new T.Path(), 0.0365, 0.018, 0, 0));
      const face = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }), mk(corMod)); face.position.z = -0.002; g.add(face);
      // poço (10 mm) visto por dentro + fundo com os 3 furos
      // poço: 6 paredes (faces internas) + fundo voltado para a frente
      const hx = [[-0.01825, 0], [-0.00925, 0.009], [0.00925, 0.009], [0.01825, 0], [0.00925, -0.009], [-0.00925, -0.009]], corPoco = d.vermelho ? 0x8f241a : 0xc9c9c4;
      for (let i = 0; i < 6; i++) { const [x1, y1] = hx[i], [x2, y2] = hx[(i + 1) % 6], L = Math.hypot(x2 - x1, y2 - y1); const pa = caixa(T, mk, L, 0.0006, 0.0055, corPoco); pa.position.set((x1 + x2) / 2, (y1 + y2) / 2, -0.00475); pa.rotation.z = Math.atan2(y2 - y1, x2 - x1); g.add(pa); }
      const fundo = new T.Mesh(new T.ShapeGeometry(hexPath(T, new T.Shape(), 0.0365, 0.018, 0, 0)), mk(corPoco)); fundo.position.z = -0.0075; g.add(fundo);   // poço raso o bastante para ficar à frente da face da parede (a caixa de embutir não fura a malha da parede)
      [[-0.0095, 0], [0.0095, 0], [0, 0.003]].forEach(([x, y]) => { const f = new T.Mesh(new T.CircleGeometry(d.furo / 2, 14), wf ? mk(0) : new T.MeshBasicMaterial({ color: 0x0a0a0a })); f.position.set(x, y, -0.007); g.add(f); });
    } else if (d.ui && FRENTES[d.ui] && d.ui !== 'bipolar' && d.ui !== 'luminoso') {   /* [250ª] frentes especiais (dimmer, touch, sensor, chave, alavanca, cartão) */
      const r = FRENTES[d.ui](T, mk, d, corPlaca, wf, g); return { g, tecla: null, extra: r };
    } else if (d.tecla) {
      g.add(at(caixa(T, mk, 0.045, 0.0225, 0.003, corPlaca), 0, 0, -0.0015));
      const piv = new T.Group(); piv.position.z = 0.0005; g.add(piv);
      const tc = caixa(T, mk, 0.0435, 0.021, 0.004, corPlaca); tc.position.z = 0.0015; tc.userData.elParte = 'tecla'; piv.add(tc);
      /* [250ª] "aquela saliência que tem na tecla na parte mais comprida do botão, deve ficar na parte menos comprida": o friso agora
       * corre no sentido CURTO da tecla (21 mm), junto a uma das pontas — antes corria ao comprido (12 mm no sentido dos 43,5 mm). */
      let extra = null;
      if (d.ui === 'bipolar') {   /* bipolar: "I" (ligado) numa ponta e "O" (desligado) na outra, gravados na tecla */
        const corG = 0x9aa0a8; const I = caixa(T, mk, 0.006, 0.0012, 0.0004, corG); I.position.set(0.0158, 0, 0.0037); piv.add(I);   /* em pé (tecla vertical, o padrão) o "I" fica na vertical */
        const O = new T.Mesh(new T.TorusGeometry(0.0026, 0.0005, 6, 18), mk(corG)); O.position.set(-0.0165, 0, 0.0036); piv.add(O);
        const sep = caixa(T, mk, 0.0004, 0.017, 0.0003, 0xc7cbd1); sep.position.set(0, 0, 0.00365); piv.add(sep);   /* vinco central do basculante */
      } else {
        const marca = caixa(T, mk, 0.0012, d.mola ? 0.006 : 0.012, 0.0004, k === 'paralelo' ? 0x7a8088 : 0xb9bec6); marca.position.set(d.mola ? 0 : 0.0165, 0, 0.0037); piv.add(marca);
      }
      if (d.ui === 'luminoso') {   /* janelinha de acrílico com o LED (localizador: acende com a luz DESLIGADA; piloto: acende com a carga LIGADA) */
        const lente = new T.Mesh(new T.BoxGeometry(0.0062, 0.0032, 0.0008), wf ? mk(0) : new T.MeshStandardMaterial({ color: 0xd1fae5, emissive: 0x000000, emissiveIntensity: 1.6, roughness: 0.25, transparent: true, opacity: 0.9 }));
        lente.position.set(-0.0158, 0, 0.0037); piv.add(lente); extra = { tipo: 'led', mat: lente.material, modo: 'luminoso' };
      }
      if (d.mola) { const sino = new T.Mesh(new T.TorusGeometry(0.0035, 0.0007, 6, 16), mk(0x9aa0a6)); sino.position.set(0, 0, 0.0037); piv.add(sino); }
      tecla = piv;
      if (extra) return { g, tecla, extra };
    } else if (d.rede) {
      g.add(at(caixa(T, mk, 0.045, 0.0225, 0.003, corPlaca), 0, 0, -0.0015));
      const ks = caixa(T, mk, 0.0145, 0.016, 0.002, 0x101010); ks.position.set(0, -0.002, 0.0002); g.add(ks);
      for (let i = 0; i < 8; i++) { const ct = caixa(T, mk, 0.0006, 0.004, 0.0004, 0xd4af37); ct.position.set(-0.0042 + i * 0.0012, 0.003, 0.0013); g.add(ct); }
    } else g.add(at(caixa(T, mk, 0.045, 0.0225, 0.003, corPlaca), 0, 0, -0.0015));
    return { g, tecla };
  }
  /** [253ª] Frente da LINHA CLÁSSICA (coordenadas do módulo deitado: x = comprimento; z = 0 na face do módulo, 1,7 mm abaixo da face do
   *  espelho). Tomada: aro sextavado saliente (42 × 24 mm, 1,8 mm para fora do espelho) com o poço 2P+T de 10 mm e os 3 furos. Tecla: moldura
   *  preta (38 × 19 mm, vão 33,5 × 14,5 mm), fundo do mecanismo e a tecla basculante larga (32 × 13,5 mm) que sai 3,3 mm do espelho. */
  function frenteClassica(T, mk, k, corPlaca, wf) {
    const d = MOD[k], g = new T.Group();
    const corPeca = (corPlaca === CORES.cinza || corPlaca === CORES.preto) ? CORES.marfim : corPlaca;   /* como na foto: placa cinza, tecla e aro marfim */
    const corMod = d.vermelho ? 0xc0392b : corPeca;
    if (d.tomada) {
      const s = hexPath(T, new T.Shape(), 0.042, 0.024, 0, 0); s.holes.push(hexPath(T, new T.Path(), 0.0365, 0.018, 0, 0));
      const aro = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.0065, bevelEnabled: false }), mk(corMod)); aro.position.z = -0.003; g.add(aro);
      const hx = [[-0.01825, 0], [-0.00925, 0.009], [0.00925, 0.009], [0.01825, 0], [0.00925, -0.009], [-0.00925, -0.009]], corPoco = d.vermelho ? 0x8f241a : 0xd8d0b8;
      for (let i = 0; i < 6; i++) { const [x1, y1] = hx[i], [x2, y2] = hx[(i + 1) % 6], L = Math.hypot(x2 - x1, y2 - y1); const pa = caixa(T, mk, L, 0.0012, 0.005, corPoco); pa.position.set((x1 + x2) / 2, (y1 + y2) / 2, -0.005); pa.rotation.z = Math.atan2(y2 - y1, x2 - x1); g.add(pa); }   /* [253ª] parede do poço com 1,2 mm: a face de dentro fica 0,6 mm da borda do vão do corpo (antes 0,3 mm) */
      const fundo = new T.Mesh(new T.ShapeGeometry(hexPath(T, new T.Shape(), 0.0365, 0.018, 0, 0)), mk(corPoco)); fundo.position.z = -0.007; g.add(fundo);   /* [253ª] 0,5 mm à frente do bastidor (antes coplanar com ele: z-fighting no fundo do poço) */
      [[-0.0095, 0], [0.0095, 0], [0, 0.003]].forEach(([x, y]) => { const f = new T.Mesh(new T.CircleGeometry(d.furo / 2, 14), mk(0x0a0a0a)); f.position.set(x, y, -0.0064); g.add(f); });
      return { g, tecla: null };
    }
    const mold = retArred(T, 0.038, 0.019, 0.0015); mold.holes.push(retArred(T, 0.0335, 0.0145, 0.001));
    const mm = new T.Mesh(new T.ExtrudeGeometry(mold, { depth: 0.005, bevelEnabled: false }), mk(0x16171a)); mm.position.z = -0.0015; g.add(mm);
    g.add(at(caixa(T, mk, 0.035, 0.016, 0.0015, 0x2a2b2f), 0, 0, -0.002));   /* fundo do mecanismo (as bordas entram na moldura) */
    const piv = new T.Group(); piv.position.z = 0; g.add(piv);
    const tc = caixa(T, mk, 0.032, 0.0135, 0.006, corPeca); tc.position.z = 0.002; tc.userData.elParte = 'tecla'; piv.add(tc);
    const marca = caixa(T, mk, 0.0012, d.mola ? 0.005 : 0.008, 0.0006, k === 'paralelo' ? 0x6b7078 : 0xb9b29a); marca.position.set(d.mola ? 0 : 0.0115, 0, 0.0053); piv.add(marca);   /* [253ª] marca saliente 0,6 mm (antes 0,3 mm: z-fighting com a tecla de longe) */
    if (k === 'paralelo') { const m2 = marca.clone(); m2.position.x = -0.0115; piv.add(m2); }   /* paralelo: marca nas duas pontas */
    if (d.mola) { const sino = new T.Mesh(new T.TorusGeometry(0.003, 0.0006, 6, 16), mk(0x9aa0a6)); sino.position.set(0, 0, 0.0052); piv.add(sino); }
    return { g, tecla: piv };
  }
  /** [253ª] Polígono (deitado) do furo do espelho clássico para o módulo m: sextavado na tomada, retângulo nos demais; gira 90° se em pé. */
  function furoClassico(T, m) {
    const d = MOD[m.k], [a, b] = janelaClassica(m.k), c = m.rot ? [0, 1, -1, 0] : [1, 0, 0, 1];
    const pts = d.tomada ? [[-a, 0], [-a + b, b], [a - b, b], [a, 0], [a - b, -b], [-a + b, -b]] : [[-a, -b], [a, -b], [a, b], [-a, b]];
    const P = new T.Path(); pts.forEach(([x, y], i) => { const X = m.x + c[0] * x + c[2] * y, Y = m.y + c[1] * x + c[3] * y; if (i) P.lineTo(X, Y); else P.moveTo(X, Y); }); P.closePath(); return P;
  }
  /** Traseira de um módulo: corpo + bornes de parafuso com a ponta desencapada (cobre) presa ao parafuso. Devolve as posições dos bornes. */
  function trasModulo(T, mk, k, g) {
    const d = MOD[k], bornes = [];
    if (d.tomada) {   /* [253ª] o corpo da tomada tem o vão sextavado do poço na frente (antes o bloco maciço tampava o poço e os furos na vista por dentro e na caixa de sobrepor) */
      const s = retArred(T, 0.042, 0.02, 0.001); s.holes.push(hexPath(T, new T.Path(), 0.0365, 0.018, 0, 0));
      const fr = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.0055, bevelEnabled: false }), mk(0xe7e5df)); fr.position.z = -0.0085; g.add(fr);
      g.add(at(caixa(T, mk, 0.042, 0.02, 0.0225, 0xe7e5df), 0, 0, -0.01975));
    } else g.add(at(caixa(T, mk, 0.042, 0.02, 0.028, 0xe7e5df), 0, 0, -0.017));
    if (d.rede) { const idc = caixa(T, mk, 0.016, 0.016, 0.012, 0x2a2d33); idc.position.set(0, 0, -0.037); g.add(idc); for (let i = 0; i < 8; i++) { const p = { x: -0.0066 + i * 0.0019, y: 0.006, z: -0.04, fio: 'rede', i }; bornes.push(p); } return bornes; }
    d.bornes.forEach(([nome, x, fio]) => {
      const bl = caixa(T, mk, 0.0065, 0.008, 0.007, 0xc9a227); bl.position.set(x, 0, -0.0335); g.add(bl);   // borne de latão
      const par = new T.Mesh(new T.CylinderGeometry(0.0023, 0.0023, 0.0016, 12), mk(0xd8d8d8)); par.rotation.x = Math.PI / 2; par.position.set(x, 0, -0.0378); g.add(par);   // cabeça do parafuso
      const fenda = caixa(T, mk, 0.0034, 0.0006, 0.0004, 0x555555); fenda.position.set(x, 0, -0.0388); g.add(fenda);
      const cobre = new T.Mesh(new T.CylinderGeometry(0.0009, 0.0009, 0.011, 8), mk(0xd9822b)); cobre.position.set(x, 0.0055, -0.0335); g.add(cobre);   // 11 mm desencapados entrando no borne
      bornes.push({ x, y: 0.011, z: -0.0335, fio, nome });
    });
    return bornes;
  }

  function construir(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, mk = fab(T, wf, cw), map = engine.mapData, p = pose(obj, map);
    const g = new T.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = p.rotY;
    const aberto = !!(obj.placa && obj.placa.aberto), sobrepor = sobreporDe(obj, p), tirada = semTampa(obj) && !aberto, eld = eletrodutoDe(obj);
    const corPlaca = CORES[corDe(obj)] || CORES.branco;   /* [253ª] cor padrão por tipo (marfim na linha clássica) */
    const cla = classica(obj), f4 = formato(obj) === '4x4', W = cla ? (f4 ? 0.122 : 0.076) : (f4 ? 0.1275 : 0.0825), H = cla ? 0.117 : 0.12, Tp = 0.008;   /* [253ª] espelho clássico 117 × 76 mm */
    const rt = { obj, grupo: g, teclas: [], extras: [], tipo: 'disp', pose: p };
    // explosão (vista "por dentro"): caixa sai da parede; a placa com os módulos vem mais à frente, inclinada
    const zCaixa = sobrepor ? 0.047 : (aberto ? 0.052 : 0), zFrente = (sobrepor ? 0.047 : 0) + (aberto ? (sobrepor ? 0.1 : 0.15) : 0) + (tirada ? PUXADO : 0), incl = aberto ? -0.42 : 0;
    const frente = new T.Group(); frente.position.set(0, 0, zFrente + 0.0015); frente.rotation.x = incl; g.add(frente);
    const verDentro = aberto || sobrepor || tirada;
    /* [367ª lote 9] caixa de sobrepor FECHADA: a placa tampa a frente e a caixa as laterais — bornes, bastidor, orelhas, conectores e fios lá
       dentro não aparecem de nenhum ângulo, mas eram montados (65 malhas por tomada dupla; 30 tomadas = 1.968 malhas, a maior parte da sala
       de PCs de teste). Agora o miolo só é montado com a vista por dentro (aberto) ou com a tampa retirada. */
    const interno = aberto || tirada;
    // placa (espelho) com as janelas dos módulos
    const ps = posModulos(obj), sh = retArred(T, W, H, 0.006);
    ps.forEach((m) => { if (m.inteiro) return; if (m.cl) { sh.holes.push(furoClassico(T, m)); return; } const hp = new T.Path(); const w = m.rot ? 0.0233 : 0.0458, h = m.rot ? 0.0458 : 0.0233; hp.moveTo(m.x - w / 2, m.y - h / 2); hp.lineTo(m.x + w / 2, m.y - h / 2); hp.lineTo(m.x + w / 2, m.y + h / 2); hp.lineTo(m.x - w / 2, m.y + h / 2); hp.lineTo(m.x - w / 2, m.y - h / 2); sh.holes.push(hp); });
    const placa = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: Tp, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: cla ? 3 : 2 }), mk(corPlaca));
    /* [377ª] parafuso com cabeça, fenda e corpo (eixo z = para fora; a cabeça encosta em z = 0) */
    const parafuso377 = (g0) => { const q = new T.Group(); const cab = new T.Mesh(new T.CylinderGeometry(0.0031, 0.0035, 0.0016, 18), mk(0xb9bcc0, { emissive: 0x111111 })); cab.rotation.x = Math.PI / 2; q.add(cab); const fen = caixa(T, mk, 0.0056, 0.0008, 0.0009, 0x3a3c40); fen.position.z = 0.00085; fen.rotation.z = g0 || 0; q.add(fen); const co = new T.Mesh(new T.CylinderGeometry(0.0014, 0.0011, 0.024, 10), mk(0xc9ccd1)); co.rotation.x = Math.PI / 2; co.position.z = -0.0125; q.add(co); return q; };
    let sy377 = 0.0418;
    if (cla) {   /* [253ª] os 2 parafusos de fenda À MOSTRA no espelho (cabeça Ø 7 mm, levemente abaulada), acima e abaixo dos módulos */
      const ext = ps.reduce((a, m) => { const [ja, jb] = janelaClassica(m.k), hy = m.rot ? ja : jb; return Math.abs(m.x) < 0.012 || ps.length === 1 ? Math.max(a, Math.abs(m.y) + hy) : a; }, 0);
      const sy = Math.min(H / 2 - 0.0055, Math.max(0.025, ext + 0.0055));
      sy377 = sy; if (tirada) [-1, 1].forEach((s) => { const fu = new T.Mesh(new T.CircleGeometry(0.0021, 14), mk(0x141517)); fu.position.set(0, s * sy, Tp + 0.00135); placa.add(fu); });   /* [377ª] sem os parafusos (soltos ao lado), a placa mostra os dois furos */
      else [-1, 1].forEach((s, i) => {
        const pg = new T.Group(); pg.userData.elParte = 'parafuso377:' + i; pg.position.set(0, s * sy, Tp + 0.0015);   /* cabeça de 0,0087 a 0,0103: a face de trás fica dentro do espelho (frente em Tp + 1,2 mm de bisel) */ placa.add(pg);
        const cab = new T.Mesh(new T.CylinderGeometry(0.0031, 0.0035, 0.0016, 18), mk(0xb9bcc0, { emissive: 0x111111 })); cab.rotation.x = Math.PI / 2; pg.add(cab);
        const fen = caixa(T, mk, 0.0056, 0.0008, 0.0009, 0x3a3c40); fen.position.z = 0.00085; fen.rotation.z = i ? 0.5 : -0.35; pg.add(fen);
      });
    }
    if (!tirada) frente.add(placa);
    else {   // [158ª] tampa retirada: a placa fica deitada no chão, em frente ao ponto (os parafusos ao lado)
      const pisoY = nivel(obj, map).piso - p.y;   /* [378ª] o piso do andar em que a placa está */
      placa.rotation.x = -Math.PI / 2; placa.position.set(0.06, pisoY + 0.0005, 0.22); g.add(placa); placa.userData.elParte = 'tampa';
      const pf = [-1, 1].map((s, i) => { const q = parafuso377(i ? 0.5 : -0.35); q.userData.elParte = 'parafuso377:' + i; q.position.set(0.06 + s * 0.012, pisoY + 0.0035, 0.3); q.rotation.set(0, 0.5 + i * 0.7, 0); g.add(q); return q; });
      rt.abre377 = { placa, paraf: pf, frente, z0: zFrente + 0.0015 - PUXADO, sy: sy377, cla, zp: Tp + 0.0015 };   /* [377ª] usado por js/eletrica/placa-abrir-377.js para animar a retirada */
    }
    const bornesTodos = [];
    ps.forEach((m, i) => {
      const { g: fm, tecla, extra } = m.cl && temFrenteClassica(m.k) ? frenteClassica(T, mk, m.k, corPlaca, wf) : frenteModulo(T, mk, m.k, corPlaca, wf);   /* [253ª] */ fm.position.set(m.x, m.y, Tp - 0.0005 + (m.inteiro ? 0.0012 : 0)); if (m.rot) fm.rotation.z = Math.PI / 2; frente.add(fm);   /* [246ª] módulo em pé: a tecla gira no eixo vertical */
      if (tecla) rt.teclas.push({ piv: tecla, mola: !!MOD[m.k].mola, idx: i });
      if (extra) rt.extras.push(Object.assign({ k: m.k }, extra));   /* [250ª] botão giratório, LED, chave, alavanca, cartão */
      if (interno) { const tg = new T.Group(); tg.position.set(m.x, m.y, Tp - 0.0005); if (m.rot) tg.rotation.z = Math.PI / 2; frente.add(tg); trasModulo(T, mk, m.k, tg).forEach((b) => bornesTodos.push({ b, tg })); }
    });
    if (verDentro) {
      // suporte (bastidor) 113 × 71 mm atrás da placa
      if (interno) {
      const sup = retArred(T, f4 ? 0.118 : 0.071, 0.113, 0.003); const jan = new T.Path(); const jw = f4 ? 0.1 : 0.048, jh = 0.075; jan.moveTo(-jw / 2, -jh / 2); jan.lineTo(jw / 2, -jh / 2); jan.lineTo(jw / 2, jh / 2); jan.lineTo(-jw / 2, jh / 2); jan.lineTo(-jw / 2, -jh / 2); sup.holes.push(jan);
      const supM = new T.Mesh(new T.ExtrudeGeometry(sup, { depth: 0.002, bevelEnabled: false }), mk(0x2b2e33)); supM.position.z = -0.002; frente.add(supM);
      }
      // caixa de embutir 4×2 (PVC amarela) ou de sobrepor (cinza), aberta na frente, com orelhas e saída de eletroduto em cima
      const cw = f4 ? 0.1 : 0.055, ch = 0.1, cd = 0.047, e = 0.002, corC = sobrepor ? 0xd8dadd : 0xf2c230;
      const cx = new T.Group(); cx.position.z = zCaixa - cd; g.add(cx);
      const embutidaFechada = tirada && !sobrepor;   // caixa dentro da parede: só a borda e o vão escuro aparecem na face da parede
      if (!embutidaFechada) {
        cx.add(at(caixa(T, mk, cw + 2 * e, ch + 2 * e, e, corC), 0, 0, e / 2));
        [[-1, 0], [1, 0]].forEach(([sx]) => cx.add(at(caixa(T, mk, e, ch + 2 * e, cd, corC), sx * (cw / 2 + e / 2), 0, cd / 2)));
        [[0, -1], [0, 1]].forEach(([, sy]) => cx.add(at(caixa(T, mk, cw, e, cd, corC), 0, sy * (ch / 2 + e / 2), cd / 2)));
      } else {
        [[-1, 0], [1, 0]].forEach(([sx]) => g.add(at(caixa(T, mk, e, ch + 2 * e, 0.002, corC), sx * (cw / 2 + e / 2), 0, 0.001)));
        [[0, -1], [0, 1]].forEach(([, sy]) => g.add(at(caixa(T, mk, cw + 2 * e, e, 0.002, corC), 0, sy * (ch / 2 + e / 2), 0.001)));
        g.add(at(new T.Mesh(new T.PlaneGeometry(cw, ch), wf ? mk(0) : new T.MeshBasicMaterial({ color: 0x0b0b0c })), 0, 0, 0.0008));   // vão da caixa (fundo escuro)
      }
      if (interno) [-1, 1].forEach((sy) => { const or = caixa(T, mk, 0.012, 0.008, 0.006, corC); or.position.set(0, sy * (0.0835 / 2), cd - 0.003); cx.add(or); const fu = new T.Mesh(new T.CylinderGeometry(0.0018, 0.0018, 0.0065, 8), mk(0x333333)); fu.rotation.x = Math.PI / 2; fu.position.set(0, sy * (0.0835 / 2), cd - 0.003); cx.add(fu); });
      // [158ª] eletroduto SÓ quando colocado (painel: Eletroduto) — antes havia sempre um pedaço de cano em cima da caixa
      const topoY = ch / 2 + e, zEl = zCaixa - cd / 2;
      if (eld && aberto && !sobrepor) {   // vista por dentro (caixa puxada da parede): o eletroduto chega pela caixa e volta para dentro da parede
        const elet = new T.CatmullRomCurve3([new T.Vector3(0, topoY, zEl), new T.Vector3(0, topoY + 0.04, zEl), new T.Vector3(0, topoY + 0.07, Math.min(zEl, -0.02)), new T.Vector3(0, topoY + 0.11, -0.05)]);
        g.add(new T.Mesh(new T.TubeGeometry(elet, eld.corrugado ? 60 : 16, eld.r, 12, false), mk(eld.cor)));
      }
      // conector de alavanca (um por condutor) dentro da caixa + fiação: borne → conector → eletroduto
      g.updateMatrixWorld(true); frente.updateMatrixWorld(true);
      if (interno) {
      const tiposFio = [...new Set(bornesTodos.map((x) => x.b.fio))], conectores = {};
      tiposFio.forEach((tf, i) => {
        if (tf === 'rede') return;
        const wy = -0.025 + i * 0.016, wz = zCaixa - cd * 0.45;
        const corpo = caixa(T, mk, 0.0187, 0.0084, 0.0188, 0xe8f0f5, { transparent: true, opacity: 0.55 }); corpo.position.set(0, wy, wz); g.add(corpo);
        for (let v = 0; v < 3; v++) { const al = caixa(T, mk, 0.0045, 0.0035, 0.009, 0xff7a00); al.position.set(-0.0062 + v * 0.0062, wy + 0.0058, wz - 0.004); g.add(al); }
        conectores[tf] = { x: 0, y: wy, z: wz };
        // fio que vem do eletroduto (alimentação) até o conector de alavanca
        const cv = new T.CatmullRomCurve3([new T.Vector3(0.006, topoY + 0.02, zEl), new T.Vector3(0.012, topoY - 0.02, zEl), new T.Vector3(0.012, wy + 0.01, wz), new T.Vector3(0.006, wy, wz + 0.006)]);
        g.add(new T.Mesh((window.Cabos378 ? Cabos378.tubo(T, cv, 14, 0.0014, 6) : new T.TubeGeometry(cv, 14, 0.0014, 6, false)), mk(COR_FIO[tf] || 0x888888)));   /* [378ª] desenho simples dos cabos */
      });
      const v3 = new T.Vector3();
      bornesTodos.forEach(({ b, tg }, k) => {
        const pB = tg.localToWorld(v3.set(b.x, b.y, b.z).clone()), pL = g.worldToLocal(pB.clone());
        const w = conectores[b.fio], fim = w ? new T.Vector3(-0.006, w.y, w.z + 0.006) : new T.Vector3(-0.004 + (b.i || 0) * 0.001, topoY + 0.02, zEl);
        const meio = new T.Vector3((pL.x + fim.x) / 2 + (k % 3 - 1) * 0.008, Math.max(pL.y, fim.y) + 0.02, (pL.z + fim.z) / 2);
        const cv = new T.CatmullRomCurve3([pL, new T.Vector3(pL.x, pL.y + 0.012, pL.z - 0.004), meio, fim]);
        const cor = b.fio === 'rede' ? [0xf0f0f0, 0xff8c1a, 0xf0f0f0, 0x2f6fd8, 0xf0f0f0, 0x2e9d3a, 0xf0f0f0, 0x7b4a24][b.i] : COR_FIO[b.fio];
        g.add(new T.Mesh((window.Cabos378 ? Cabos378.tubo(T, cv, 18, b.fio === 'rede' ? 0.0006 : 0.0014, 6) : new T.TubeGeometry(cv, 18, b.fio === 'rede' ? 0.0006 : 0.0014, 6, false)), mk(cor)));
      });
      }
    }
    if (eld && sobrepor && !aberto) {   // [158ª] instalação aparente: o eletroduto sai da caixa de sobrepor e corre pela face da parede até o teto (ou o piso)
      const alt = (map && map.alturaPiso) || 2.8, base = nivel(obj, map).piso - p.y /* [378ª] */, baixo = obj.placa && obj.placa.sentido === 'baixo';
      const zT = 0.047 - 0.0235, chH = 0.052;
      g.add(eletrodutoReto(T, mk, eld, baixo ? -chH : chH, baixo ? base + 0.002 : base + alt - 0.004, zT));
    }
    engine._group.add(g);
    const hh = H / 2 + 0.005, pos = { x: p.x, y: p.y, z: p.z };
    const pick = { id: obj.id, type: 'object', pos, center: pos, radius: aberto ? 0.2 : 0.09, ref: obj, obb: { half: { x: W / 2 + 0.005, y: hh, z: aberto ? 0.12 : 0.03 }, rotY: p.rotY, shape: 'box', segments: 14 } };
    engine.pickables.push(pick);
    g.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
    if (!engine._elDisp) engine._elDisp = new Map(); engine._elDisp.set(obj.id, rt);
    EletricaDisp._aplicarTeclas(rt, 1, true);
    return rt;
  }

  // ───────────────────────── quadro de distribuição (de sobrepor, porta, trilho DIN, disjuntores) ─────────────────────────
  function circuitosDoQuadro(o, map) { const d = (map && map.eletrica) || {}; return (d.circuitos || []).filter((c) => c.quadroId === o.id); }
  function construirQuadro(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, mk = fab(T, wf, cw), map = engine.mapData, p = pose(obj, map);
    const circs = circuitosDoQuadro(obj, map), polos = (c) => (c.esquema === 'tri' ? 3 : c.esquema === 'bi' ? 2 : 1);
    const mods = 2 + circs.reduce((a, c) => a + polos(c), 0), fil = Math.max(1, Math.ceil(mods / 12));
    /* [252ª] Pedido: "no quadro de disjuntores, quando fechado, os disjuntores devem ficar dentro (as alavancas atravessam a tampa)". A caixa
       tinha 8,5 cm de fundo: o disjuntor (trilho + corpo + frente) chega a 8,7 cm e a alavanca girada a ~10,5 cm — passavam da porta. Agora a caixa
       tem 11 cm (quadros de sobrepor comerciais: 9–12 cm) e o espelho fica onde a frente dos disjuntores atravessa (7,3 cm), com folga até a porta. */
    const W = 0.25, H = 0.2 + fil * 0.125, D = 0.11;
    const g = new T.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = p.rotY;
    const rt = { obj, grupo: g, teclas: [], alavancas: [], tipo: 'quadro', sig: mods + ':' + fil };
    // caixa metálica (sobrepor), fundo e laterais
    const corC = 0xe9ebee;
    g.add(at(caixa(T, mk, W, H, 0.004, corC), 0, 0, 0.002));
    [-1, 1].forEach((s) => { g.add(at(caixa(T, mk, 0.004, H, D, corC), s * (W / 2 - 0.002), 0, D / 2)); g.add(at(caixa(T, mk, W, 0.004, D, corC), 0, s * (H / 2 - 0.002), D / 2)); });
    // espelho (dead front) com a janela de 45 mm por fileira
    const esp = retArred(T, W - 0.01, H - 0.01, 0.004);
    for (let f = 0; f < fil; f++) { const y = H / 2 - 0.1 - f * 0.125, hp = new T.Path(), w = 12 * 0.0177 + 0.006; hp.moveTo(-w / 2, y - 0.0235); hp.lineTo(w / 2, y - 0.0235); hp.lineTo(w / 2, y + 0.0235); hp.lineTo(-w / 2, y + 0.0235); hp.lineTo(-w / 2, y - 0.0235); esp.holes.push(hp); }
    const espM = new T.Mesh(new T.ExtrudeGeometry(esp, { depth: 0.002, bevelEnabled: false }), mk(0xf7f7f5)); espM.position.z = 0.074; g.add(espM);   /* [253ª] frente 1 mm à frente da face dos disjuntores (antes coplanar: z-fighting em volta da janela) */   /* [252ª] espelho na altura da frente dos disjuntores (não mais colado à porta) */
    // trilho DIN 35 mm + disjuntores (1P = 17,7 mm), geral bipolar à esquerda
    const lista = [{ id: 'geral', polos: 2, nome: 'Geral' }].concat(circs.map((c) => ({ id: c.id, polos: polos(c), nome: c.nome })));
    let col = 0, fila = 0;
    lista.forEach((it) => {
      if (col + it.polos > 12) { col = 0; fila++; }
      const y = H / 2 - 0.1 - fila * 0.125, x0 = -6 * 0.0177 + (col + it.polos / 2) * 0.0177;
      if (col === 0) g.add(at(caixa(T, mk, 12 * 0.0177 + 0.02, 0.035, 0.0075, 0xb0b5bb), 0, y, 0.012));
      const corpo = caixa(T, mk, 0.0177 * it.polos - 0.0004, 0.081, 0.06, 0xf5f5f2); corpo.position.set(x0, y, 0.045); g.add(corpo);
      const frenteD = caixa(T, mk, 0.0177 * it.polos - 0.001, 0.045, 0.012, 0xf9f9f7); frenteD.position.set(x0, y, 0.081); g.add(frenteD);
      const piv = new T.Group(); piv.position.set(x0, y, 0.087); g.add(piv);
      const alav = caixa(T, mk, 0.0177 * it.polos * 0.55, 0.012, 0.016, it.id === 'geral' ? 0x2b6cb0 : 0x2f3338); alav.position.set(0, 0, 0.007); piv.add(alav);
      const ind = caixa(T, mk, 0.004, 0.004, 0.0005, 0x777777, { emissive: 0x000000 }); ind.position.set(0, -0.016, 0.0013); g.add(at(ind, x0, y - 0.016, 0.0873));
      rt.alavancas.push({ piv, ind, id: it.id });
      col += it.polos;
    });
    // porta articulada à esquerda (abre com duplo clique — script)
    const dob = new T.Group(); dob.position.set(-W / 2 + 0.004, 0, D + 0.003); g.add(dob);
    const porta = caixa(T, mk, W - 0.006, H - 0.006, 0.006, 0xf3f4f6); porta.position.set((W - 0.006) / 2, 0, 0.003); dob.add(porta);
    const mac = caixa(T, mk, 0.008, 0.04, 0.008, 0x9aa0a6); mac.position.set(W - 0.03, 0, 0.009); dob.add(mac);
    const sinal = caixa(T, mk, 0.04, 0.035, 0.0005, 0xffd400); sinal.position.set((W - 0.006) / 2, H / 2 - 0.05, 0.0063); dob.add(sinal);
    rt.porta = dob;
    engine._group.add(g);
    const pos = { x: p.x + Math.sin(p.rotY) * D / 2, y: p.y, z: p.z + Math.cos(p.rotY) * D / 2 };
    const pick = { id: obj.id, type: 'object', pos, center: pos, radius: Math.max(W, H) * 0.6, ref: obj, obb: { half: { x: W / 2, y: H / 2, z: D / 2 + 0.01 }, rotY: p.rotY, shape: 'box', segments: 14 } };
    engine.pickables.push(pick);
    g.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
    if (!engine._elDisp) engine._elDisp = new Map(); engine._elDisp.set(obj.id, rt);
    EletricaDisp._aplicarTeclas(rt, 1, true);
    return rt;
  }

  // ───────────────────────── scripts de fábrica (duplo clique no Modo Navegação, como a Porta) ─────────────────────────
  const SCRIPT_INTERRUPTOR = [
    '/**',
    ' * INTERRUPTOR — DUPLO CLIQUE (Ver em 3D › Modo Navegação) liga/desliga; a tecla anima. Estado: obj.eletrica.ligado (true = fechado).',
    ' * Funções (chame de outros Scripts):',
    ' *   ligar(), desligar(), alternar(), estaLigado()',
    ' *   lampadas()                 → ids das lâmpadas que este interruptor comanda (fio virtual)',
    ' *   comandar(idLampada)        → cria o fio virtual interruptor → lâmpada (devolve { ok, motivo })',
    ' *   deixarDeComandar(idLampada)',
    ' *   energizado()               → há energia chegando pelo circuito?  circuito() → { nome, disjuntorA, ligado, desarmado }',
    ' *   abrir() / fechar()         → vista "por dentro" (placa puxada, bornes, conectores de emenda, eletroduto)',
    ' */',
    'function Start() {}',
    'function Update() {}',
    'var _debounceAte = 0;',
    '/** Gatilho "Ao Clicar Duas Vezes". */',
    'function aoClicarDuasVezes() {',
    '  var agora = Date.now(); if (agora < _debounceAte) return; _debounceAte = agora + 300;',
    '  alternar();',
    '}',
    'function alternar() { return Eletrica.alternarInterruptor(obj.id); }',
    'function ligar() { if (!estaLigado()) Eletrica.alternarInterruptor(obj.id); }',
    'function desligar() { if (estaLigado()) Eletrica.alternarInterruptor(obj.id); }',
    'function estaLigado() { return Eletrica.eDe(obj).ligado !== false; }',
    'function lampadas() { return (Eletrica.dados().ligacoes || []).filter(function (l) { return l.de === obj.id; }).map(function (l) { return l.para; }); }',
    'function comandar(idLampada) { return Eletrica.ligar(obj.id, idLampada); }',
    'function deixarDeComandar(idLampada) { return EletricaDisp.desligarFio(obj.id, idLampada); }',
    'function energizado() { var st = Eletrica.estado; return !!(st && st.res && st.res.alimentados.has(obj.id)); }',
    'function circuito() { var id = Eletrica.eDe(obj).circuitoId; return (Eletrica.dados().circuitos || []).find(function (c) { return c.id === id; }) || null; }',
    'function abrir() { EletricaDisp.abrir(obj.id, true); }',
    'function fechar() { EletricaDisp.abrir(obj.id, false); }',
    'function tirarTampa() { return EletricaDisp.tampa(obj.id, false); }   // [158ª]',
    'function colocarTampa() { return EletricaDisp.tampa(obj.id, true); }',
    '',
  ].join('\n');
  const SCRIPT_TOMADA = [
    '/**',
    ' * TOMADA — DUPLO CLIQUE (Modo Navegação) liga/desliga o aparelho genérico desta tomada (obj.eletrica.aparelhoLigado).',
    ' * Funções: ligarAparelho(), desligarAparelho(), energizada(), cargaW() (aparelho + PCs/monitores plugados),',
    ' *   plugados() → [{ objeto, porta }] cabos de força ligados aqui, conectarAoQuadro(idQuadro) (fio virtual), abrir()/fechar().',
    ' */',
    'function Start() {}',
    'function Update() {}',
    'var _debounceAte = 0;',
    'function aoClicarDuasVezes() {',
    '  var agora = Date.now(); if (agora < _debounceAte) return; _debounceAte = agora + 300;',
    '  var on = Eletrica.alternarAparelho(obj.id);',
    '  if (typeof Utils !== "undefined" && Utils.toast) Utils.toast((obj.nome || "Tomada") + (on ? ": aparelho ligado" : ": aparelho desligado") + (energizada() ? "" : " (sem energia)"), { duration: 1500 });',
    '}',
    'function ligarAparelho() { if (!Eletrica.eDe(obj).aparelhoLigado) Eletrica.alternarAparelho(obj.id); }',
    'function desligarAparelho() { if (Eletrica.eDe(obj).aparelhoLigado) Eletrica.alternarAparelho(obj.id); }',
    'function energizada() { return window.PCSim ? PCSim.tomadaEnergizada(map, obj.id) : true; }',
    'function cargaW() { var e = Eletrica.eDe(obj); return (e.aparelhoLigado ? (+e.potencia || 0) : 0) + (window.PCSim ? PCSim.cargaNaTomada(map, obj.id) : 0); }',
    'function plugados() { return window.PCSim ? PCSim.cabos(map).filter(function (c) { return c.tipo === "ac" && (c.a.obj === obj.id || c.b.obj === obj.id); }).map(function (c) { var o = c.a.obj === obj.id ? c.b : c.a; return { objeto: o.obj, porta: o.porta }; }) : []; }',
    'function conectarAoQuadro(idQuadro) { return Eletrica.ligar(idQuadro, obj.id); }',
    'function abrir() { EletricaDisp.abrir(obj.id, true); }',
    'function fechar() { EletricaDisp.abrir(obj.id, false); }',
    'function tirarTampa() { return EletricaDisp.tampa(obj.id, false); }   // [158ª]',
    'function colocarTampa() { return EletricaDisp.tampa(obj.id, true); }',
    '',
  ].join('\n');
  const SCRIPT_QUADRO = [
    '/**',
    ' * QUADRO DE DISTRIBUIÇÃO — DUPLO CLIQUE (Modo Navegação) abre/fecha a porta (como a Porta). Clique (Modo Edição) abre o painel de disjuntores.',
    ' * Funções: abrirPorta(), fecharPorta(), circuitos() → [{ id, nome, disjuntorA, ligado, desarmado }],',
    ' *   desligarCircuito(nomeOuId), ligarCircuito(nomeOuId) (religar = rearmar), desligarGeral(), ligarGeral(), painel().',
    ' */',
    'function Start() {}',
    'function Update() {}',
    'var _debounceAte = 0;',
    'function aoClicarDuasVezes() {',
    '  var agora = Date.now(); if (agora < _debounceAte) return; _debounceAte = agora + 300;',
    '  EletricaDisp.abrir(obj.id, !(obj.placa && obj.placa.aberto));',
    '}',
    'function abrirPorta() { EletricaDisp.abrir(obj.id, true); }',
    'function fecharPorta() { EletricaDisp.abrir(obj.id, false); }',
    'function circuitos() { return (Eletrica.dados().circuitos || []).filter(function (c) { return c.quadroId === obj.id; }); }',
    'function _c(x) { return circuitos().find(function (c) { return c.id === x || c.nome === x; }); }',
    'function desligarCircuito(x) { var c = _c(x); if (c) Eletrica.alternarCircuito(c.id, false); }',
    'function ligarCircuito(x) { var c = _c(x); if (c) Eletrica.alternarCircuito(c.id, true); }',
    'function desligarGeral() { Eletrica.alternarGeral(obj.id, false); }',
    'function ligarGeral() { Eletrica.alternarGeral(obj.id, true); }',
    'function painel() { if (Eletrica.UI) Eletrica.UI.abrirPainel(obj.id); }',
    '',
  ].join('\n');
  function scriptDe(o) { if (QUADROS[o.tipo]) return SCRIPT_QUADRO; const cl = E() && E().classeDe(o.tipo); if (cl === 'interruptor') return SCRIPT_INTERRUPTOR; if (cl === 'tomada') return SCRIPT_TOMADA; return null; }
  function componentesPadrao(o, uid) {
    const code = scriptDe(o); if (!code) return null;
    const gerar = uid || ((p) => p + '_' + Math.random().toString(36).slice(2, 10)), sid = gerar('comp'), tid = gerar('comp');
    return [{ id: sid, type: 'Script', enabled: true, code }, { id: tid, type: 'EventTrigger', enabled: true, events: [{ event: 'onDoubleClick', actions: [{ targetComponentId: sid, method: 'aoClicarDuasVezes', args: [] }] }] }];
  }
  function garantirComponentes(o) {
    if (!temDisp(o) || (Array.isArray(o.components) && o.components.length)) return false;
    const c = componentesPadrao(o, window.Utils && Utils.uid ? (p) => Utils.uid(p) : null); if (!c) return false;
    o.components = c; return true;
  }

  // ───────────────────────── fachada ─────────────────────────
  const EletricaDisp = {
    MOD, TIPOS, QUADROS, COR_FIO, tem: temDisp, temDisp, linhaDe, modulos, formato, altura, posModulos, pose, nivel, portas, portaMundo, componentesPadrao, garantirComponentes,
    rtDe(id) { const e = window.View3D && View3D._engine; return e && e._elDisp ? e._elDisp.get(id) : null; },
    /** Vista "por dentro" (tomada/interruptor) ou porta do quadro aberta. Grava em todas as cópias do mapa e refaz a malha. */
    abrir(id, on) {
      const Ev = E(); let alvo = null;
      const fn = (o) => { o.placa = Object.assign({}, o.placa || {}, { aberto: !!on }); alvo = o; };
      if (Ev) Ev.paraTodos(id, fn); else { const o = (window.View3D && View3D._map && View3D._map.objects || []).find((x) => x.id === id); if (o) fn(o); }
      const rt = this.rtDe(id);
      if (rt && rt.tipo === 'quadro') { /* porta animada no tick, sem refazer */ } else this._refazer(id);
      if (Ev) Ev.salvar();
      if (window.MapView) MapView._redrawDirty = true;
      return !!alvo;
    },
    ELETRODUTOS, aparente, semTampa, eletrodutoReto,
    /** [158ª] Tira (colocada = false) ou recoloca a tampa (placa) de uma tomada/interruptor/tomada de rede. Com plugue ligado, não deixa tirar. */
    tampa(id, colocada) {
      const Ev = E(), o0 = (window.PCSim && PCSim.obj(id)) || null;
      if (!colocada && window.PCSim && o0 && PCSim.cabos().some((c) => (c.a.obj === id || c.b.obj === id))) { if (window.Utils && Utils.toast) Utils.toast('Tire os plugues desta tomada antes de tirar a tampa.', { type: 'error', duration: 2600 }); return false; }
      const fn = (o) => { o.placa = Object.assign({}, o.placa || {}, { semTampa: !colocada }); };
      if (Ev) Ev.paraTodos(id, fn); else if (o0) fn(o0);
      this._refazer(id); if (Ev) Ev.salvar(); if (window.PCSim3D) PCSim3D.marcarCabos(); if (window.MapView) MapView._redrawDirty = true;
      return true;
    },
    _refazer(id) { const v = window.View3D, eng = v && v._engine; if (!eng || !eng._ready || !v._map) return; const o = (v._map.objects || []).find((x) => x.id === id); if (o) try { eng.rebuildObjectIncremental(o); } catch (e) { console.warn('[Elétrica] 3D:', e); } },
    desligarFio(de, para) { const d = E().dados(); const n = (d.ligacoes || []).length; d.ligacoes = (d.ligacoes || []).filter((l) => !(l.de === de && l.para === para)); E().atualizar(); return n !== d.ligacoes.length; },
    /** Animação: teclas basculantes (fechado = parte de cima afundada), alavancas dos disjuntores e porta do quadro. */
    _aplicarTeclas(rt, k, inst) {
      const Ev = E(), o = rt.obj; if (!Ev) return;
      const lerp = (a, b) => (inst ? b : a + (b - a) * k);
      if (rt.tipo === 'disp') {
        const on = Ev.classeDe(o.tipo) === 'interruptor' ? Ev.eDe(o).ligado !== false : false;
        rt.teclas.forEach((t) => { const alvo = t.mola ? (t.apertadoAte && performance.now() < t.apertadoAte ? -0.12 : 0) : (on ? -0.12 : 0.12); t.piv.rotation.x = lerp(t.piv.rotation.x, alvo); });
        if (rt.extras && rt.extras.length) { const e = Ev.eDe(o), agora = performance.now(); rt.extras.forEach((x) => EletricaDisp._animarExtra(rt, x, e, on, lerp, agora)); }
      } else if (rt.tipo === 'quadro') {
        const map = window.View3D && View3D._map, d = (map && map.eletrica) || {}, e = Ev.eDe(o);
        rt.alavancas.forEach((a) => {
          let ligado, desarm;
          if (a.id === 'geral') { ligado = e.ligado !== false && !e.geralDesarmado; desarm = !!e.geralDesarmado; } else { const c = (d.circuitos || []).find((x) => x.id === a.id) || {}; ligado = c.ligado !== false && !c.desarmado; desarm = !!c.desarmado; }
          a.piv.rotation.x = lerp(a.piv.rotation.x, desarm ? 0 : ligado ? -0.45 : 0.45);
          if (a.ind.material && a.ind.material.emissive) a.ind.material.emissive.setHex(desarm ? 0xff2020 : ligado ? 0x1fae4a : 0x000000);
        });
        if (rt.porta) rt.porta.rotation.y = lerp(rt.porta.rotation.y, o.placa && o.placa.aberto ? -1.95 : 0);
      }
    },
    /** [250ª] Estado → 3D das frentes especiais (chamado a cada quadro pelo _aplicarTeclas). */
    _animarExtra(rt, x, e, on, lerp, agora) {
      const em = (mat, hex, i) => { if (mat && mat.emissive) { if (mat.userData._ult !== hex) { mat.emissive.setHex(hex); mat.userData._ult = hex; } if (i != null) mat.emissiveIntensity = i; } };
      if (x.tipo === 'knob') { const alvo = x.vel ? ANG_VEL[on ? Math.max(1, Math.min(3, +e.velocidade || 3)) : 0] : (on ? ANG_DIM(e.nivel != null ? +e.nivel : 1) : ANG_DIM(0) + 0.22); x.piv.rotation.z = lerp(x.piv.rotation.z, alvo); }
      else if (x.tipo === 'chave') x.piv.rotation.z = lerp(x.piv.rotation.z, on ? -Math.PI / 2 : 0);
      else if (x.tipo === 'alavanca') x.piv.rotation.x = lerp(x.piv.rotation.x, on ? -0.42 : 0.42);
      else if (x.tipo === 'cartao') { x.card.visible = !!e.cartao; em(x.led, e.cartao ? 0x22c55e : (Math.floor(agora / 700) % 2 ? 0x16a34a : 0x052e16), 2); }
      else if (x.tipo === 'led') {
        if (x.modo === 'touch') em(x.mat, on ? 0x3b82f6 : 0x7f1d1d, on ? 1.8 : 0.9);
        else if (x.modo === 'sensor') em(x.mat, rt.det && Math.floor(agora / 180) % 2 ? 0xff2a2a : 0x000000, 2.2);
        else if (x.modo === 'luminoso') { const piloto = e.ledModo === 'piloto'; em(x.mat, piloto ? (on ? 0xf97316 : 0x000000) : (on ? 0x000000 : 0x34d399), 1.6); }
      }
    },
    /** [250ª] Sensor de presença (câmera dentro do alcance e do cone de 120° à frente da placa) e atraso do cartão. */
    _automaticos(eng, view) {
      const Ev = E(); if (!Ev || !eng._elDisp) return; const agora = performance.now();
      let cam = null; if (eng.camera3) { const v = eng.camera3.getWorldPosition(new eng.THREE.Vector3()); cam = v; }
      eng._elDisp.forEach((rt) => {
        if (rt.tipo !== 'disp' || !rt.extras || !rt.extras.length) return; const o = rt.obj, e = Ev.eDe(o), on = e.ligado !== false;
        if (rt.extras.some((x) => x.k === 'sensor')) {
          const p = rt.pose; let det = false;
          if (cam && p) { const dx = cam.x - p.x, dz = cam.z - p.z, d = Math.hypot(dx, dz), alc = +e.alcanceSensor || 5; if (d <= alc && Math.abs(cam.y - p.y) < 3) det = d < 0.4 || (dx * Math.sin(p.rotY) + dz * Math.cos(p.rotY)) / d >= Math.cos(Math.PI / 3); }
          rt.det = det; const tempo = (+e.tempoSensor || 30) * 1000;
          if (det) { rt.ate = agora + tempo; if (!on && e.sensorManual !== true) EletricaDisp._ligar(o.id, true); }
          else if (on && e.sensorManual !== true) { if (!rt.ate) rt.ate = agora + tempo; else if (agora > rt.ate) { rt.ate = 0; EletricaDisp._ligar(o.id, false); } }   /* sem detecção: conta a temporização a partir de agora */
        }
        if (rt.extras.some((x) => x.k === 'cartao') && !e.cartao && on && rt.desligarEm && agora > rt.desligarEm) { rt.desligarEm = 0; EletricaDisp._ligar(o.id, false); }
      });
    },
    _ligar(id, v) { const Ev = E(); if (!Ev) return; Ev.paraTodos(id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, { ligado: !!v }); }); try { Ev.atualizar(); } catch (e) { /* ignora */ } this._ventiladores(id); },
    _eletrica(id, patch) { const Ev = E(); if (!Ev) return; Ev.paraTodos(id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, patch); }); },
    /** [250ª] Variador de ventilador: comanda os ventiladores do mesmo piso a até 6 m (o mais próximo primeiro) — liga/desliga e velocidade. */
    _ventiladores(id) {
      const Ev = E(), map = window.View3D && View3D._map || (window.MapView && MapView._map); if (!Ev || !map) return; const o = (map.objects || []).find((x) => x.id === id); if (!o || modulos(o).indexOf('ventilador') < 0) return;
      const e = Ev.eDe(o), on = e.ligado !== false, vel = Math.max(1, Math.min(3, +e.velocidade || 3)), fator = [0, 0.45, 0.72, 1][on ? vel : 0];
      (map.objects || []).filter((v) => v.tipo === 'ventilador' && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(v, o) : (v.piso || 0) === (o.piso || 0)) && Math.hypot(v.x - o.x, v.y - o.y) <= 6).forEach((v) => { const fn = (x) => { x.ligado = fator > 0; x.velocidade = fator || 0; }; if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(v.id, fn); else fn(v); });
    },
    /** [250ª] Ação de cada tipo no duplo clique / script (o pulsador continua com o gancho dele). Devolve o novo estado "ligado". */
    acionar(id) {
      const Ev = E(); if (!Ev) return null; const o = Ev._obj(id); if (!o) return null; const ms = modulos(o), e = Ev.eDe(o), on = e.ligado !== false, rt = this.rtDe(id);
      const toast = (t) => { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 1200 }); };
      if (ms.indexOf('dimmer') >= 0) {   /* desligado → liga no último nível; ligado → baixa 25 %; abaixo de 25 % → desliga e volta a 100 % */
        if (!on) { this._ligar(id, true); toast('💡 Dimmer: ' + Math.round((e.nivel != null ? e.nivel : 1) * 100) + ' %'); return true; }
        const n = Math.round(((e.nivel != null ? +e.nivel : 1) - 0.25) * 100) / 100;
        if (n < 0.24) { this._eletrica(id, { nivel: 1 }); this._ligar(id, false); toast('🌑 Dimmer desligado'); return false; }
        this._eletrica(id, { nivel: n }); try { Ev.atualizar(); } catch (er) { /* ignora */ } toast('💡 Dimmer: ' + Math.round(n * 100) + ' %'); return true;
      }
      if (ms.indexOf('ventilador') >= 0) {   /* 0 → 1 → 2 → 3 → 0 */
        const v = on ? (+e.velocidade || 3) : 0, nv = (v + 1) % 4;
        if (nv === 0) { this._ligar(id, false); toast('🌀 Ventilador desligado'); return false; }
        this._eletrica(id, { velocidade: nv }); this._ligar(id, true); toast('🌀 Velocidade ' + nv); return true;
      }
      if (ms.indexOf('cartao') >= 0) {   /* insere / retira o cartão; retirado, desliga depois do atraso */
        const novo = !e.cartao; this._eletrica(id, { cartao: novo });
        if (novo) { if (rt) rt.desligarEm = 0; this._ligar(id, true); toast('💳 Cartão inserido — energia ligada'); return true; }
        const atraso = e.atrasoCartao != null ? +e.atrasoCartao : 10; if (rt && atraso > 0) { rt.desligarEm = performance.now() + atraso * 1000; toast('💳 Cartão retirado — desliga em ' + atraso + ' s'); return true; }
        this._ligar(id, false); toast('💳 Cartão retirado — energia desligada'); return false;
      }
      if (ms.indexOf('sensor') >= 0) {   /* tecla do sensor: liga pelo tempo programado */
        if (rt) rt.ate = performance.now() + (+e.tempoSensor || 30) * 1000; this._ligar(id, true); toast('👁️ Sensor: ligado por ' + (+e.tempoSensor || 30) + ' s'); return true;
      }
      return undefined;   /* comum: o alternarInterruptor original troca o estado */
    },
    tick(t, delta, view) {
      const eng = view && view._engine; if (!eng || !eng._elDisp) return;
      const k = Math.min(1, (delta || 0.016) * 10), map = view._map;
      try { this._automaticos(eng, view); } catch (e) { /* ignora */ }
      eng._elDisp.forEach((rt, id) => {
        if (!rt.grupo.parent) { eng._elDisp.delete(id); return; }
        if (rt.tipo === 'quadro' && map) { const circs = circuitosDoQuadro(rt.obj, map), mods = 2 + circs.reduce((a, c) => a + (c.esquema === 'tri' ? 3 : c.esquema === 'bi' ? 2 : 1), 0), fil = Math.max(1, Math.ceil(mods / 12)); if (mods + ':' + fil !== rt.sig || circs.length + 1 !== rt.alavancas.length) { this._refazer(id); return; } }
        this._aplicarTeclas(rt, k, false);
      });
    },
    /** Pulsador: afunda a tecla por 0,4 s. */
    pulsar(id) { const rt = this.rtDe(id); if (rt) rt.teclas.forEach((t) => { if (t.mola) t.apertadoAte = performance.now() + 400; }); },
  };
  window.EletricaDisp = EletricaDisp;

  // ───────────────────────── registro dos tipos (novos + substituição da malha dos existentes) ─────────────────────────
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const ICONE = {
    'tomada-dupla': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><circle cx="12" cy="8" r="2.6"/><circle cx="12" cy="16" r="2.6"/>'),
    'tomada-tripla': svg('<rect x="6" y="1.5" width="12" height="21" rx="2"/><circle cx="12" cy="6" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="18" r="2.2"/>'),
    'tomada-4x4': svg('<rect x="2.5" y="2.5" width="19" height="19" rx="2"/><circle cx="8" cy="8" r="2.2"/><circle cx="16" cy="8" r="2.2"/><circle cx="8" cy="16" r="2.2"/><circle cx="16" cy="16" r="2.2"/>'),
    'interruptor-paralelo': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><rect x="8.5" y="7" width="7" height="10" rx="1"/><path d="M10 10l2-1.5 2 1.5M10 14l2 1.5 2-1.5"/>'),
    'interruptor-tomada': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><rect x="8.5" y="5" width="7" height="5" rx="1"/><circle cx="12" cy="16" r="2.6"/>'),
    'interruptor-pulsador': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><circle cx="12" cy="12" r="3.2"/><path d="M10.5 12h3"/>'),
    'interruptor-bipolar': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><rect x="8.5" y="6" width="7" height="12" rx="1"/><path d="M12 8v2.5"/><circle cx="12" cy="15" r="1.4"/>'),
    'interruptor-luminoso': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><rect x="8.5" y="6" width="7" height="12" rx="1"/><circle cx="12" cy="15.5" r="1" fill="currentColor"/>'),
    'interruptor-dimmer': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><circle cx="12" cy="12" r="3.6"/><path d="M12 12l2-2.2"/>'),
    'interruptor-ventilador': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><circle cx="12" cy="12" r="3.6"/><path d="M12 8.4v2M9 14.5l1.6-1M15 14.5l-1.6-1"/>'),
    'interruptor-touch': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M12 9.6v2.2"/>'),
    'interruptor-sensor': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M8.5 13a3.5 3.5 0 0 1 7 0z"/><path d="M7.5 9.5q4.5-3 9 0"/>'),
    'interruptor-chave': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><circle cx="12" cy="9.5" r="2.2"/><path d="M12 11.7v6M12 15.5h1.8M12 17.3h1.3"/>'),
    'interruptor-alavanca': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><circle cx="12" cy="14" r="2"/><path d="M12 14l2.5-6"/><circle cx="14.6" cy="7.6" r="1"/>'),
    'interruptor-cartao': svg('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8 9h8"/><rect x="9" y="3" width="6" height="8" rx="0.8"/><circle cx="12" cy="16" r="0.9" fill="currentColor"/>'),
    'tomada-rede': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M9.5 10h5v5h-5zM10.5 10v-1.5h3V10"/>'),
    'tomada-rede-dupla': svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M9.5 5.5h5v4h-5zM9.5 14.5h5v4h-5z"/>'),
    /* [253ª] linha clássica: os 2 parafusos à mostra no espelho */
    'interruptor-classico': svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><rect x="10.3" y="8" width="3.4" height="8" rx="0.6"/><circle cx="12" cy="5.3" r="0.9"/><circle cx="12" cy="18.7" r="0.9"/>'),
    'interruptor-classico-duplo': svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><rect x="8.4" y="8" width="3" height="8" rx="0.6"/><rect x="12.6" y="8" width="3" height="8" rx="0.6"/><circle cx="12" cy="5.3" r="0.9"/><circle cx="12" cy="18.7" r="0.9"/>'),
    'interruptor-classico-triplo': svg('<rect x="5.5" y="2.5" width="13" height="19" rx="2.5"/><rect x="7.4" y="8" width="2.6" height="8" rx="0.5"/><rect x="10.7" y="8" width="2.6" height="8" rx="0.5"/><rect x="14" y="8" width="2.6" height="8" rx="0.5"/><circle cx="12" cy="5.3" r="0.9"/><circle cx="12" cy="18.7" r="0.9"/>'),
    'interruptor-classico-paralelo': svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><rect x="10.3" y="8" width="3.4" height="8" rx="0.6"/><path d="M8.3 10.5l1.2-1 1.2 1M8.3 13.5l1.2 1 1.2-1"/><circle cx="12" cy="5.3" r="0.9"/><circle cx="12" cy="18.7" r="0.9"/>'),
    'interruptor-classico-tomada': svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M8.5 9l1.5-2h4l1.5 2-1.5 2h-4z"/><rect x="8.5" y="13.5" width="7" height="3.2" rx="0.6"/><circle cx="12" cy="4.6" r="0.8"/><circle cx="12" cy="19.2" r="0.8"/>'),
    'interruptor-classico-duplo-tomada': svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M8.5 7.8l1.5-1.8h4l1.5 1.8-1.5 1.8h-4z"/><rect x="8.5" y="11.4" width="7" height="2.6" rx="0.5"/><rect x="8.5" y="15.2" width="7" height="2.6" rx="0.5"/><circle cx="12" cy="4.2" r="0.7"/><circle cx="12" cy="19.8" r="0.7"/>'),
    'tomada-classica': svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M8.3 12l1.6-2.3h4.2l1.6 2.3-1.6 2.3h-4.2z"/><circle cx="12" cy="5.6" r="0.9"/><circle cx="12" cy="18.4" r="0.9"/>'),
  };
  const PERFIL = { shape: 'box', w: 0.083, d: 0.03, h: 0.12, y0: 0, color: 0xf3f3f0 };
  Object.keys(TIPOS).forEach((k) => {
    const t = TIPOS[k];
    if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES[k] = Object.assign({}, PERFIL, { w: formato({ tipo: k }) === '4x4' ? 0.128 : 0.083, y0: t.altura - 0.06 });
    if (t.novo) {
      if (window.Icons && Icons.MAP_OBJECT_EXTRAS) Icons.MAP_OBJECT_EXTRAS[k] = { label: t.novo, svg: ICONE[k] || svg('<rect x="6" y="2.5" width="12" height="19" rx="2"/>') };
      if (window.ObjCategorias) ObjCategorias.definir(k, t.classe === null ? 'redes' : 'eletrica');
    }
    if (t.classe && E()) { E().CLASSE[k] = t.classe; E().PADRAO[k] = Object.assign({}, E().PADRAO[t.classe === 'tomada' ? 'tomada' : 'interruptor'] || {}); }
  });
  if (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES.disjuntor) OBJECT3D_PROFILES.disjuntor = Object.assign({}, OBJECT3D_PROFILES.disjuntor, { w: 0.25, h: 0.33, d: 0.09, y0: 1.33 });
  const OT = window.ObjectTypes;
  if (OT) {
    Object.keys(TIPOS).concat(Object.keys(QUADROS)).forEach((k) => {
      const def = OT.get(k) || {};
      def.malhaPropria = () => true;
      def.matchesMesh3D = (obj) => obj.tipo === k;
      def.buildMesh3D = QUADROS[k] ? construirQuadro : construir;
      // [158ª] cada parte tem cor própria (placa = placa.cor, caixa amarela, fios NBR, eletroduto, latão): a cor única do painel não tinge tudo
      def.aplicarMaterial = () => {};
      // 2D: com "Simbologia elétrica = só símbolos" o ícone some (o símbolo é desenhado por el-ui/desenhar2D)
      def.matchesDraw2D = (obj) => obj.tipo === k && EletricaDisp.modoSimbolo() === 'simbolo';
      def.draw2D = () => {};
      // bloco ⚡ Elétrica nos tipos novos (os antigos já recebem do el-app) + bloco 🔌 Placa e módulos
      const p0 = def.panelHtml, w0 = def.wirePanel;
      if (!def._elDisp) {
        def._elDisp = true;
        const novoEl = TIPOS[k] && TIPOS[k].novo && TIPOS[k].classe;
        def.panelHtml = function (obj, ctx) { let h = ''; try { h = p0 ? (p0.call(this, obj, ctx) || '') : ''; } catch (e) { h = ''; } if (novoEl && E()) h += E().painelObjetoHtml(obj); return h + painelPlaca(obj); };
        def.wirePanel = function (panel, obj, ctx, salvarCampo) { try { if (w0) w0.call(this, panel, obj, ctx, salvarCampo); } catch (e) { console.warn(e); } if (novoEl && E()) E().ligarPainelObjeto(panel, obj, ctx, salvarCampo); ligarPainelPlaca(panel, obj, ctx); };
      }
      if (!OT.get(k)) OT.register(k, def);
    });
  }

  // ───────────────────────── painel de propriedades: 🔌 Placa e módulos ─────────────────────────
  function painelPlaca(o) {
    const q = QUADROS[o.tipo], esc = (s) => String(s).replace(/</g, '&lt;');
    const a = altura(o), ms = modulos(o), opt = (l, sel) => l.map(([v, r]) => `<option value="${v}"${String(v) === String(sel) ? ' selected' : ''}>${esc(r)}</option>`).join('');
    let h = `<div class="map-panel-field el-placa" style="display:block;border:1px solid var(--border,#555);border-radius:6px;padding:6px 8px;margin-top:4px">
      <div style="font-weight:600;margin-bottom:4px" title="Montagem física (medidas de catálogo: placa 4×2 120×82,5 mm, módulos 45×22,5 mm, caixa de embutir 4×2). Encosta sozinho na parede mais próxima, virado para o cômodo.">🔌 ${q ? 'Quadro de distribuição' : 'Placa e módulos'}</div>
      <label class="map-panel-field" title="Altura do CENTRO do dispositivo a partir do piso (NBR 5444: tomada baixa 0,30 m, média 1,30 m, alta 2,00 m; interruptor 1,20 m; bancada 1,10 m). Define também o símbolo da planta (triângulo vazio/meio/cheio)."><span>Altura de instalação</span><select id="el-alt">${opt([[0.3, 'Baixa — 0,30 m'], [1.1, 'Bancada — 1,10 m'], [1.2, 'Interruptor — 1,20 m'], [1.3, 'Média — 1,30 m'], [1.5, 'Quadro — 1,50 m'], [2.0, 'Alta — 2,00 m'], [2.2, 'TUE alta — 2,20 m']], [0.3, 1.1, 1.2, 1.3, 1.5, 2.0, 2.2].indexOf(a) >= 0 ? a : '')}${[0.3, 1.1, 1.2, 1.3, 1.5, 2.0, 2.2].indexOf(a) >= 0 ? '' : `<option value="${a}" selected>${a.toFixed(2)} m</option>`}</select></label>`;
    if (!q) {
      h += `<label class="map-panel-field" title="Moderna: placa lisa, módulos de 45 × 22,5 mm rentes ao espelho. Clássica (convencional): espelho 117 × 76 mm com os 2 parafusos de fenda à mostra, tecla larga numa moldura preta e tomada num aro sextavado saliente."><span>Linha</span><select id="el-linha">${opt([['moderna', 'Moderna (placa lisa)'], ['classica', 'Clássica (parafusos aparentes, tecla em moldura)']], linhaDe(o))}</select></label>
        <label class="map-panel-field" title="Cor da placa e das teclas."><span>Cor</span><select id="el-cor">${opt([['branco', 'Branca'], ['marfim', 'Marfim / bege'], ['preto', 'Preta'], ['cinza', 'Cinza (alumínio)']], corDe(o))}</select></label>
        <label class="map-panel-field" title="4×2 (vertical, até 3 módulos) ou 4×4 (até 6 módulos)."><span>Placa</span><select id="el-fmt">${opt([['4x2', '4×2 (até 3 módulos)'], ['4x4', '4×4 (até 6 módulos)']], formato(o))}</select></label>`;
      h += `<label class="map-panel-field" title="Ligado: cada módulo fica em pé e a tecla do interruptor é vertical, girando na horizontal (aperta à esquerda/direita); os módulos ficam lado a lado. Desligado: módulos deitados, tecla horizontal que sobe/desce."><input type="checkbox" id="el-tvert" style="width:auto"${teclaVertical(o) ? ' checked' : ''}> Tecla vertical (gira na horizontal)</label>`;
      const lim = formato(o) === '4x4' ? 6 : 3;
      for (let i = 0; i < lim; i++) h += `<label class="map-panel-field"><span>Módulo ${i + 1}</span><select data-el-mod="${i}"><option value="">(vazio)</option>${opt(Object.keys(MOD).map((k) => [k, MOD[k].rotulo]), ms[i] || '')}</select></label>`;
    }
    if (!q && E()) {   /* [250ª] ajustes dos interruptores especiais (gravados em obj.eletrica) */
      const e = E().eDe(o), tem = (k) => ms.indexOf(k) >= 0;
      if (tem('dimmer')) h += `<label class="map-panel-field" title="Nível do dimmer (10 a 100 %). Duplo clique no 3D: liga no último nível; ligado, baixa 25 % por clique; abaixo de 25 % desliga. As luminárias comandadas acendem nesse nível."><span>Nível do dimmer: <b id="el-niv-v">${Math.round((e.nivel != null ? e.nivel : 1) * 100)} %</b></span><input type="range" id="el-niv" min="10" max="100" step="5" value="${Math.round((e.nivel != null ? e.nivel : 1) * 100)}"></label>`;
      if (tem('ventilador')) h += `<label class="map-panel-field" title="Velocidade do ventilador (comanda os ventiladores do mesmo piso a até 6 m). Duplo clique: 0 → 1 → 2 → 3 → 0."><span>Velocidade</span><select id="el-vel">${opt([[1, '1 (baixa)'], [2, '2 (média)'], [3, '3 (alta)']], +e.velocidade || 3)}</select></label>`;
      if (tem('sensor')) h += `<label class="map-panel-field" title="Temporização: quanto tempo a carga fica ligada depois da última detecção (25 s a 3 min; de fábrica 30 s)."><span>Temporização</span><select id="el-tsen">${opt([[25, '25 s'], [30, '30 s (fábrica)'], [60, '1 min'], [120, '2 min'], [180, '3 min']], +e.tempoSensor || 30)}</select></label>
        <label class="map-panel-field" title="Alcance da detecção (até 5 m a 25 °C no catálogo; cone de 120° à frente da placa)."><span>Alcance (m)</span><input type="number" id="el-asen" min="1" max="8" step="0.5" value="${+e.alcanceSensor || 5}"></label>
        <label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Manual: o sensor não liga/desliga sozinho (só pela tecla/duplo clique)."><input type="checkbox" id="el-msen" style="width:auto"${e.sensorManual ? ' checked' : ''}> <span>Modo manual (sensor desativado)</span></label>`;
      if (tem('cartao')) h += `<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="el-card" style="width:auto"${e.cartao ? ' checked' : ''}> <span>Cartão inserido</span></label>
        <label class="map-panel-field" title="Retirado o cartão, a energia desliga depois deste atraso (0 = na hora)."><span>Atraso ao retirar (s)</span><input type="number" id="el-atr" min="0" max="60" step="1" value="${e.atrasoCartao != null ? +e.atrasoCartao : 10}"></label>`;
      if (tem('luminoso')) h += `<label class="map-panel-field" title="Localizador: o LED acende com a luz DESLIGADA (achar o interruptor no escuro). Piloto: acende com a carga LIGADA (aquecedor, bomba, luz externa)."><span>LED da tecla</span><select id="el-led">${opt([['localizador', 'Localizador (aceso com a luz desligada)'], ['piloto', 'Piloto (aceso com a carga ligada)']], e.ledModo || 'localizador')}</select></label>`;
    }
    if (!q) {   // [158ª] tampa e eletroduto
      const eS = (o.placa && o.placa.eletroduto) || '';
      h += `<button type="button" class="btn sm secondary" id="el-tampa" style="width:100%;margin-top:4px" title="Tira a placa (espelho): o suporte com os módulos sai um pouco da caixa, presos pelos fios — bornes, parafusos e emendas à mostra. A placa fica no chão, em frente. (Script: tirarTampa() / colocarTampa())">${semTampa(o) ? '🪛 Recolocar a tampa' : '🪛 Tirar a tampa'}</button>
        <label class="map-panel-field" title="Embutida: caixa 4×2 dentro da parede. Aparente: caixa de sobrepor na face da parede (o eletroduto corre por fora)."><span>Instalação</span><select id="el-inst">${opt([['embutida', 'Embutida (caixa na parede)'], ['aparente', 'Aparente (caixa de sobrepor)']], aparente(o) ? 'aparente' : 'embutida')}</select></label>
        <label class="map-panel-field" title="Só aparece quando escolhido. Aparente: corre pela parede até o teto ou o piso. Embutido: dentro da parede (visível na vista por dentro)."><span>Eletroduto</span><select id="el-eld">${opt([['', 'Nenhum']].concat(Object.keys(ELETRODUTOS).map((k) => [k, ELETRODUTOS[k].rotulo])), eS)}</select></label>
        ${eS ? `<label class="map-panel-field"><span>Sentido</span><select id="el-sent">${opt([['cima', 'Sobe até o teto'], ['baixo', 'Desce até o piso']], (o.placa && o.placa.sentido) || 'cima')}</select></label>` : ''}`;
    }
    h += `<button type="button" class="btn sm secondary" id="el-abrir-disp" style="width:100%;margin-top:4px" title="${q ? 'Abre/fecha a porta do quadro (no 3D, Modo Navegação: duplo clique).' : 'Vista por dentro: puxa a placa e mostra o suporte, os bornes com os fios presos nos parafusos, as conectores de emenda dentro da caixa 4×2 e o eletroduto.'}">${o.placa && o.placa.aberto ? (q ? '🚪 Fechar porta' : '🔒 Fechar (montar)') : (q ? '🚪 Abrir porta' : '🔍 Ver por dentro (fiação)')}</button></div>`;
    return h;
  }
  function ligarPainelPlaca(panel, obj, ctx) {
    const q = (s) => panel.querySelector(s); if (!q('.el-placa')) return;
    const grava = (patch) => {
      const Ev = E(), fn = (o) => { o.placa = Object.assign({}, o.placa || {}, patch); };
      if (Ev) Ev.paraTodos(obj.id, fn); else fn(obj);
      EletricaDisp._refazer(obj.id); if (Ev) { Ev.salvar(); try { Ev.atualizar(); } catch (e) { /* ignora */ } }
      if (window.PCSim3D) PCSim3D.marcarCabos();
      if (window.MapView) MapView._redrawDirty = true;
      const atual = (ctx && ctx._map && (ctx._map.objects || []).find((o) => o.id === obj.id)) || obj;
      if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(atual);
    };
    /* [250ª] ajustes dos interruptores especiais */
    const gravaE = (patch) => { const Ev = E(); if (!Ev) return; Ev.paraTodos(obj.id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, patch); }); try { Ev.atualizar(); } catch (er) { /* ignora */ } Ev.salvar(); EletricaDisp._ventiladores(obj.id); };
    q('#el-niv')?.addEventListener('input', (e) => { const v = +e.target.value / 100; const lb = q('#el-niv-v'); if (lb) lb.textContent = Math.round(v * 100) + ' %'; gravaE({ nivel: v }); });
    q('#el-vel')?.addEventListener('change', (e) => gravaE({ velocidade: +e.target.value }));
    q('#el-tsen')?.addEventListener('change', (e) => gravaE({ tempoSensor: +e.target.value }));
    q('#el-asen')?.addEventListener('change', (e) => gravaE({ alcanceSensor: Math.max(1, Math.min(8, +e.target.value || 5)) }));
    q('#el-msen')?.addEventListener('change', (e) => gravaE({ sensorManual: !!e.target.checked }));
    q('#el-card')?.addEventListener('change', (e) => { const Ev = E(), o = Ev && Ev._obj(obj.id); if (o && !!Ev.eDe(o).cartao !== !!e.target.checked) EletricaDisp.acionar(obj.id); });
    q('#el-atr')?.addEventListener('change', (e) => gravaE({ atrasoCartao: Math.max(0, Math.min(60, +e.target.value || 0)) }));
    q('#el-led')?.addEventListener('change', (e) => gravaE({ ledModo: e.target.value }));
    q('#el-alt')?.addEventListener('change', (e) => grava({ altura: +e.target.value }));
    q('#el-cor')?.addEventListener('change', (e) => grava({ cor: e.target.value }));
    q('#el-linha')?.addEventListener('change', (e) => grava({ linha: e.target.value }));   /* [253ª] */
    q('#el-tvert')?.addEventListener('change', (e) => grava({ teclaVertical: !!e.target.checked }));
    q('#el-fmt')?.addEventListener('change', (e) => { const lim = e.target.value === '4x4' ? 6 : 3; grava({ formato: e.target.value, modulos: modulos(obj).slice(0, lim) }); });
    panel.querySelectorAll('[data-el-mod]').forEach((s) => s.addEventListener('change', () => { const i = +s.getAttribute('data-el-mod'), ms = modulos(obj).slice(); ms[i] = s.value || null; grava({ modulos: ms.filter(Boolean) }); }));
    q('#el-tampa')?.addEventListener('click', () => { if (EletricaDisp.tampa(obj.id, semTampa(obj) || semTampa((ctx && ctx._map && (ctx._map.objects || []).find((o) => o.id === obj.id)) || obj))) { const atual = (ctx && ctx._map && (ctx._map.objects || []).find((o) => o.id === obj.id)) || obj; if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(atual); } });
    q('#el-inst')?.addEventListener('change', (e) => grava({ instalacao: e.target.value }));
    q('#el-eld')?.addEventListener('change', (e) => grava({ eletroduto: e.target.value || null }));
    q('#el-sent')?.addEventListener('change', (e) => grava({ sentido: e.target.value }));
    q('#el-abrir-disp')?.addEventListener('click', () => { EletricaDisp.abrir(obj.id, !(obj.placa && obj.placa.aberto)); const atual = (ctx && ctx._map && (ctx._map.objects || []).find((o) => o.id === obj.id)) || obj; if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(atual); });
  }

  // ───────────────────────── simbologia de planta (NBR 5444) no 2D ─────────────────────────
  EletricaDisp.modoSimbolo = function () { const c = (window.MapConfig && MapConfig._cache) || {}; return c.simbologiaEletrica2D || 'ambos'; };
  /** Desenha os símbolos de todos os dispositivos (chamado depois do desenho do sistema elétrico no 2D). */
  EletricaDisp.desenharSimbolos = function (ctx, R) {
    const modo = this.modoSimbolo(); if (modo === 'icone') return;
    const map = R.mapData, Ev = E(); if (!map || !Ev) return;
    const W = (x, z) => R.worldToScreen(x, z), zoom = (R.view && R.view.zoom) || 32; if (zoom < 6) return;
    const px = (m) => Math.max(5, m * zoom), st = Ev.estado && Ev.estado.mapaId === map.id ? Ev.estado : null, d = map.eletrica || {};
    /* [214ª] índices montados 1× por quadro (antes: find/findIndex por dispositivo → O(n²) no arranha-céu com ~2.400 pontos) */
    const _ci = new Map(); (d.circuitos || []).forEach((c, i) => _ci.set(c.id, i)); const _dc = new Map(); ((st && st.M && st.M.dispositivos) || []).forEach((x) => _dc.set(x.id, x.circuitoId));
    const nCirc = (o) => { const id = Ev.eDe(o).circuitoId || _dc.get(o.id); const i = _ci.has(id) ? _ci.get(id) : -1; return i >= 0 ? String(i + 1) : ''; };
    const _RV = R._rectVisivel2D ? R._rectVisivel2D() : null;   /* [214ª] fora da tela não desenha */
    // letras dos comandos: cada interruptor recebe a, b, c…; as lâmpadas comandadas por ele, a mesma letra
    const letras = {}; let li = 0; const ligs = (st && st.M && st.M.ligacoes) || d.ligacoes || [];
    ligs.forEach((l) => { if (letras[l.de] == null) letras[l.de] = String.fromCharCode(97 + (li++ % 26)); if (letras[l.para] == null) letras[l.para] = letras[l.de]; });
    ctx.save(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#e8eef7'; ctx.fillStyle = '#e8eef7'; ctx.textBaseline = 'middle';
    const fonte = (m) => { ctx.font = Math.max(8, Math.min(14, m * zoom)) + 'px sans-serif'; };
    (map.objects || []).forEach((o) => {
      if (o.visibility === false || (R._pisoVisible && !R._pisoVisible(o))) return;
      /* [222ª] o símbolo (círculo com a potência, ex.: '36' das luminárias) segue a CAMADA do objeto: camada oculta → sem símbolo; opacidade da camada vale */
      if (R._layerVisible && !R._layerVisible(o.layerId)) return;
      ctx.globalAlpha = R._layerOpacity ? Math.max(0.05, Math.min(1, (R._layerOpacity(o.layerId) || 255) / 255)) : 1;
      const cl = Ev.classeDe(o.tipo), disp = TIPOS[o.tipo], qd = QUADROS[o.tipo]; if (!cl && !disp && !qd) return;
      if (_RV && R._naTela2D && !R._naTela2D(o, _RV)) return;
      if (cl === 'lampada') {   // ponto de luz no teto: círculo dividido (potência em cima; circuito | comando embaixo)
        const c = W(o.x, o.y), r = px(0.16); ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(c.x - r, c.y); ctx.lineTo(c.x + r, c.y); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y + r); ctx.stroke();
        fonte(0.1); ctx.textAlign = 'center'; ctx.fillText(String(+Ev.eDe(o).potencia || ''), c.x, c.y - r * 0.45); ctx.fillText(nCirc(o), c.x - r * 0.45, c.y + r * 0.5); ctx.fillText(letras[o.id] || '', c.x + r * 0.45, c.y + r * 0.5);
        return;
      }
      if (cl === 'aparelho' && !disp) {   // TUE: triângulo cheio + potência
        const c = W(o.x, o.y), s = px(0.18); ctx.beginPath(); ctx.moveTo(c.x, c.y - s * 0.6); ctx.lineTo(c.x - s * 0.55, c.y + s * 0.4); ctx.lineTo(c.x + s * 0.55, c.y + s * 0.4); ctx.closePath(); ctx.fill();
        fonte(0.09); ctx.textAlign = 'left'; ctx.fillText('TUE ' + (+Ev.eDe(o).potencia || '') + ' W ' + nCirc(o), c.x + s * 0.7, c.y); return;
      }
      if (!disp && !qd) return;
      const p = pose(o, map), nx = Math.sin(p.rotY), nz = Math.cos(p.rotY), tx = nz, tz = -nx;   // n = para fora da parede; t = ao longo dela
      const P = (a, b) => W(p.x + nx * a + tx * b, p.z + nz * a + tz * b);   // a: afastamento da parede, b: ao longo da parede (m)
      if (qd) {   // quadro: retângulo encostado na parede, metade (triângulo) cheia
        const a0 = P(0, -0.22), a1 = P(0, 0.22), b1 = P(0.14, 0.22), b0 = P(0.14, -0.22);
        ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.lineTo(b0.x, b0.y); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(b0.x, b0.y); ctx.closePath(); ctx.fill(); return;
      }
      const ms = modulos(o), a = altura(o), tomadas = ms.filter((k) => MOD[k].tomada), teclas = ms.filter((k) => MOD[k].tecla), rede = ms.filter((k) => MOD[k].rede);
      let b = -(tomadas.length + teclas.length + rede.length - 1) * 0.11;
      tomadas.forEach((k) => {   // tomada: triângulo com o vértice na parede; vazio = baixa, meio = média, cheio = alta
        const v = P(0.02, b), l = P(0.2, b - 0.1), r = P(0.2, b + 0.1);
        ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.closePath(); ctx.stroke();
        if (a >= 1.6) ctx.fill(); else if (a >= 0.6) { const m1 = P(0.11, b - 0.05), m2 = P(0.11, b + 0.05); ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.lineTo(m2.x, m2.y); ctx.closePath(); ctx.fill(); }
        if (k === 'tomada20') { const c2 = P(0.13, b); ctx.beginPath(); ctx.arc(c2.x, c2.y, px(0.02), 0, 7); ctx.fill(); }
        b += 0.22;
      });
      teclas.forEach((k) => {   // interruptor: círculo pequeno junto à parede + letra do comando; paralelo "3W", intermediário "4W"
        const c = P(0.1, b), r = px(0.06); ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fill();
        const t = P(0.26, b); fonte(0.1); ctx.textAlign = 'center'; ctx.fillText((letras[o.id] || '') + (k === 'paralelo' ? ' 3W' : k === 'intermediario' ? ' 4W' : k === 'pulsador' ? ' P' : MOD[k].sufixo ? ' ' + MOD[k].sufixo : ''), t.x, t.y); b += 0.22;
      });
      rede.forEach(() => { const v = P(0.02, b), l = P(0.2, b - 0.1), r = P(0.2, b + 0.1); ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.closePath(); ctx.stroke(); const c = P(0.13, b); fonte(0.08); ctx.textAlign = 'center'; ctx.fillText('R', c.x, c.y); b += 0.22; });
      if (tomadas.length && cl) { const e = Ev.eDe(o), t = P(0.36, 0); fonte(0.085); ctx.textAlign = 'center'; ctx.fillText((e.potencia ? e.potencia + ' VA' : '') + (nCirc(o) ? ' · ' + nCirc(o) : ''), t.x, t.y); }
    });
    ctx.restore();
  };
  // pendura no desenho 2D do sistema elétrico e no posDe (posição real na parede)
  function ganchos() {
    const Ev = E(); if (!Ev || Ev._dispHook) return !!Ev;
    Ev._dispHook = true;
    const UI = Ev.UI; if (UI && UI.desenhar2D) { const d0 = UI.desenhar2D.bind(UI); UI.desenhar2D = function (ctx, R, opts) { d0(ctx, R, opts); try { EletricaDisp.desenharSimbolos(ctx, R); } catch (e) { console.warn('[Elétrica] símbolos 2D:', e); } }; }
    const pd = Ev.posDe.bind(Ev); Ev.posDe = function (o, map) { if (temDisp(o)) { const p = pose(o, map); return [p.x, p.y, p.z]; } return pd(o, map); };
    const mm = Ev.montarModelo.bind(Ev); Ev.montarModelo = function (map) { (map.objects || []).forEach((o) => { if (garantirComponentes(o)) { /* migração: dispositivo antigo ganha o Script de fábrica */ } }); return mm(map); };
    // pulsador: volta sozinho (mola) — o clique só "pulsa"
    const ai = Ev.alternarInterruptor.bind(Ev); Ev.alternarInterruptor = function (id) { { const r = EletricaDisp.acionar(id); if (r !== undefined && r !== null) return r; } const o = Ev._obj(id); if (o && modulos(o).indexOf('pulsador') >= 0) { EletricaDisp.pulsar(id); if (window.Utils && Utils.toast) Utils.toast('🔔 Pulsador acionado', { duration: 900 }); return true; } return ai(id); };
    if (window.Mapping && Mapping.addObject && !Mapping._elDisp) { const ao = Mapping.addObject.bind(Mapping); Mapping.addObject = function (...a) { const ex = a[4] || {}; const o = ao(...a); try { garantirComponentes(o); } catch (e) { /* ignora */ } try { const RE = window.RedeEquip, sp = RE && RE.ehEquipRede(o.tipo) && RE.especificar(o.tipo); if (sp && sp.familia === 'tomada' && !/caixa_piso/.test(o.tipo) && ex.elevacao == null && !(+o.elevacao)) o.elevacao = Math.max(0, 0.3 - (sp.alturaMm || 86) / 2000); } catch (e) { /* ignora */ } return o; }; /* [158ª] tomada de rede (espelho) nova: centro a 0,30 m do piso, como a tomada elétrica */ Mapping._elDisp = true; }
    return true;
  }
  if (!ganchos()) document.addEventListener('DOMContentLoaded', ganchos);
})();
