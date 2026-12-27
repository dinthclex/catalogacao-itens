/* =====================================================================================================================
 * [195ª] PRÉDIO COMERCIAL ESPELHADO CONFIGURÁVEL — tipo 'predio-comercial' (categoria "🏙️ Objetos da cidade", tipologia COMMERCIAL).
 *
 * Pedido verbatim: "Prédios com 80 andares espelhados por fora, configurável, e toda a sistemática de prédio comercial como estacionamento
 * subterrânea, elevadores, salas e escritórios, sala de reunião, terraço, janelas, portas, corredores, sistemas de ar, elétrica, rede de
 * computadores, sala dos servidores de rede, sala de rede estruturada por andar, sala de disjuntores de iluminação e outros sistema
 * elétricos por andar, copas, banheiras, sistea de esgoto predial, robôs de limpeza e atendimento, dentre outros." + prompt 3
 * (PerformanceConfigManager, renderização através das janelas, fachadas espelhadas com Reflector ≤ 512, SkyscraperGenerator, andares como
 * "chunks" de texto no IndexedDB, elevador que descarrega o andar anterior e carrega só o de destino).
 *
 * COMO FUNCIONA (resumo didático):
 *   • CASCA (sempre na cena, juntada por material): lajes de todos os andares, muros de arrimo dos subsolos, prumadas verticais (busway,
 *     telecom, tubos de queda de esgoto, água gelada), venezianas dos andares técnicos, cobertura (terraço, casa de máquinas, torres de
 *     resfriamento, heliponto, BMU, para-raios/balizamento), entrada com porta giratória e marquise, rampa da garagem com cancela + LPR +
 *     guarita + laço indutivo, caixas de inspeção do esgoto.
 *   • FACHADA (por prédio, fora da junção): 4 faces cortadas em FAIXAS horizontais. Faixa opaca = vidro espelhado (textura de céu estática)
 *     + grade de caixilhos (de noite com escritórios acesos). Faixa "vidro" = vidro transparente só nos andares carregados.
 *   • INTERIOR: cada andar é uma PLANTA EM TEXTO (ASCII, 1 caractere = módulo de 1,5 m da fachada), gerada pelos parâmetros ou editada no
 *     painel, guardada como chunk no IndexedDB ('od-predios'). Só vira malha quando é visitado (câmera dentro → LOD "detalhe") ou visto pelas
 *     janelas (câmera perto, de fora → LOD "leve", até 3 andares que passam no teste de frustum). Andar que deixa de ser necessário é
 *     DESCARTADO (geometry.dispose) após 1,5 s; no máximo 1 andar é montado por quadro.
 *   • ELEVADOR (8 cabines desenhadas por andar, a 1ª pilotável): só se move no eixo Y, perfil trapezoidal (aceleração 1 m/s², velocidade
 *     1,75/4/6 m/s conforme a altura). Com a câmera dentro da cabine, durante a viagem nenhum andar fica carregado (o de origem é
 *     descartado) e o de destino é montado na chegada. PageUp/PageDown/Home/End dentro do prédio chamam/movem a cabine.
 *   • ESPELHO EM TEMPO REAL (opcional, PerformanceConfigManager.realtimeBuildingMirrors): Reflector plano do CustomMirrorSystem a 512 px,
 *     só no prédio mais próximo, só nas faces que estão de frente para a câmera (produto escalar) e alternando uma face por quadro.
 *   • O jogador anda em qualquer andar: Mapping.alturaDoPiso passa a enxergar as lajes (e a cabine em movimento).
 * Medidas e fontes: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 10). JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, { registrar, canvasTex } = OD, TAU = Math.PI * 2, CEL = 1.5;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const ehMovel = () => /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');

  // ─────────────────────────── PerformanceConfigManager (prompt 3) ───────────────────────────
  /** Flags reativas de hardware para TODOS os prédios: renderThroughWindows (ver o interior pelas janelas), realtimeBuildingMirrors (Reflector
   *  em tempo real na fachada) e interiorLODLevel (0 = nunca monta interior; 1 = só o andar onde a câmera está; 2 = também os andares vistos
   *  pelas janelas). Guardado no navegador (preferência da máquina, não do mapa). */
  const PerformanceConfigManager = {
    PADRAO: { renderThroughWindows: true, realtimeBuildingMirrors: !ehMovel(), interiorLODLevel: ehMovel() ? 1 : 2, distanciaJanelas: 60, distanciaEspelhos: 600, distanciaCidade: ehMovel() ? 400 : 900, /* [232ª] usinas, torres e megatorre: neblina/corte até longe (parque eólico tem km) */ distanciaEnergia: ehMovel() ? 2500 : 5000 },
    _v: null, _ouvintes: [],
    get flags() { if (!this._v) { let s = null; try { s = JSON.parse(localStorage.getItem('od.perf.predios') || 'null'); } catch (e) { s = null; } this._v = Object.assign({}, this.PADRAO, s || {}); } return this._v; },
    get(k) { return this.flags[k]; },
    set(patch) { Object.assign(this.flags, patch || {}); try { localStorage.setItem('od.perf.predios', JSON.stringify(this._v)); } catch (e) { /* ignora */ } this._ouvintes.forEach((f) => { try { f(this._v, patch); } catch (e) { /* ignora */ } }); },
    on(fn) { this._ouvintes.push(fn); return () => { this._ouvintes = this._ouvintes.filter((f) => f !== fn); }; },
  };
  window.PerformanceConfigManager = PerformanceConfigManager;

  // ─────────────────────────── chunks de planta no IndexedDB ───────────────────────────
  const PlantasDB = {
    _abrindo: null,
    abrir() {
      if (this._abrindo) return this._abrindo;
      this._abrindo = new Promise((ok) => { try { if (!window.indexedDB) return ok(null); const r = indexedDB.open('od-predios', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('plantas'); } catch (e) { /* ignora */ } }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
      return this._abrindo;
    },
    gravarLote(pares) { return this.abrir().then((db) => new Promise((ok) => { if (!db || !pares.length) return ok(0); try { const tx = db.transaction('plantas', 'readwrite'), st = tx.objectStore('plantas'); pares.forEach(([k, v]) => st.put(v, k)); tx.oncomplete = () => ok(pares.length); tx.onerror = () => ok(0); } catch (e) { ok(0); } })); },
    ler(k) { return this.abrir().then((db) => new Promise((ok) => { if (!db) return ok(null); try { const r = db.transaction('plantas').objectStore('plantas').get(k); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); } catch (e) { ok(null); } })); },
  };

  // ─────────────────────────── parâmetros ───────────────────────────
  const VIDROS = {
    azul: { rotulo: 'Azul espelhado (refletivo)', ceu: ['#dcebf8', '#9cc0e0', '#4f7aa3', '#1d3550'], tinta: 0x86aed2, mont: '#27313b' },
    prata: { rotulo: 'Prata espelhado', ceu: ['#f2f5f8', '#c9d2da', '#82909c', '#48535d'], tinta: 0xb7c2cc, mont: '#59616a' },
    bronze: { rotulo: 'Bronze refletivo', ceu: ['#f3dfc6', '#cda57c', '#7a5a3c', '#3f2e20'], tinta: 0xb38d66, mont: '#33281f' },
    verde: { rotulo: 'Verde refletivo', ceu: ['#dbf0e7', '#96c9b4', '#3e7a66', '#1f4237'], tinta: 0x84baa5, mont: '#22302b' },
    fume: { rotulo: 'Fumê (cinza escuro)', ceu: ['#bcc3ca', '#737c84', '#373d43', '#191c1f'], tinta: 0x646c74, mont: '#141619' },
  };
  const BASE = { andares: 80, pe: 4.0, terreo: 6.0, subsolos: 3, peSub: 3.0, vidro: 'azul', tecnicoCada: 20, heliponto: true, robos: true };
  function normalizar(b) {
    b = Object.assign({}, BASE, b);
    b.andares = Math.round(cl(+b.andares || 1, 1, 120)); b.pe = cl(+b.pe || 4, 2.8, 6); b.terreo = cl(+b.terreo || b.pe * 1.5, b.pe, 9);
    b.subsolos = Math.round(cl(+b.subsolos || 0, 0, 6)); b.peSub = cl(+b.peSub || 3, 2.6, 4.5); b.tecnicoCada = Math.round(cl(+b.tecnicoCada || 0, 0, 60));
    if (!VIDROS[b.vidro]) b.vidro = 'azul'; b.heliponto = b.heliponto !== false; b.robos = b.robos !== false;
    b.topo = nivel(b, b.andares); b.alturaTotal = b.topo + 1.2;
    b.vElev = b.topo > 150 ? 6 : b.topo > 60 ? 4 : 1.75;   /* m/s: até 60 m 1,75; até 150 m 4 (classe KONE MiniSpace); acima, 6 */
    return b;
  }
  /** Parâmetros do objeto: os do modelo + os editados no painel (só valem para o MESMO modelo: trocar de modelo volta ao de fábrica). */
  function params(obj) {
    const d = OD.REG['predio-comercial'], mid = d && (d.modelos[obj.modelo] ? obj.modelo : d.padrao), m = d && d.modelos[mid];
    const cust = obj.predio && obj.predio._modelo === mid ? obj.predio : {};
    return normalizar(Object.assign({}, (m && m.cfg) || {}, cust));
  }
  /** Topo da laje do andar k (coordenada local do prédio). k < 0 = subsolos; 0 = térreo; p.andares = cobertura. */
  function nivel(p, k) { return k <= 0 ? k * p.peSub : p.terreo + (k - 1) * p.pe; }
  function andarEm(p, y) { if (y < 0) return Math.max(-p.subsolos, Math.floor(y / p.peSub)); if (y < p.terreo) return 0; return Math.min(p.andares, 1 + Math.floor((y - p.terreo) / p.pe)); }
  const altAndar = (p, k) => (k < 0 ? p.peSub : k === 0 ? p.terreo : p.pe);
  /** Altura do forro: laje a laje − entreforro (dutos, esgoto, eletrocalhas) − piso elevado. */
  const forroDe = (p, k) => (k < 0 ? p.peSub - 0.05 : k === 0 ? Math.min(p.terreo - 1.2, 4.8) : cl(p.pe - 1.25, 2.3, 2.75));
  const rotAndar = (k) => (k < 0 ? 'S' + -k : k === 0 ? 'Térreo' : k + 'º');
  /** Malha da planta: 1 célula = 1,5 m (módulo da fachada); núcleo de 16 × 13 células no centro. */
  function grade(W, D) { const nc = Math.max(22, Math.floor(W / CEL + 1e-6)), nr = Math.max(19, Math.floor(D / CEL + 1e-6)); return { nc, nr, cx: W / nc, cz: D / nr, i0: Math.floor((nc - 16) / 2), j0: Math.floor((nr - 13) / 2) }; }

  // ─────────────────────────── plantas ASCII ───────────────────────────
  /* Núcleo (core) de concreto: escadas pressurizadas, 2 baterias de 4 elevadores frente a frente com o hall no meio, sala elétrica (quadros e
     disjuntores do andar + prumada de busway), sala de rede estruturada (racks + prumada de telecom), sanitários feminino e masculino, copa,
     fan coil e shafts de esgoto. */
  const NUCLEO = [
    '################',
    '#SS#EEEEEEEE#QQ#',
    '#SS#EEEEEEEE#QB#',
    '#+##........##+#',
    '+..............+',
    '#+##........##+#',
    '#SS#EEEEEEEE#RR#',
    '#SS#EEEEEEEE#RT#',
    '################',
    '#V.V.o#cc..#UUo#',
    '#....o#..F.#..V#',
    '#PPP.o#cc..#PP.#',
    '####+###++###+##',
  ];
  const LEGENDA = [
    ['#', 'parede de alvenaria/concreto'], ['|', 'divisória de vidro'], ['+', 'porta / vão'], ['.', 'piso livre (circulação)'],
    ['S', 'escada pressurizada'], ['E', 'poço de elevador (2 × 2)'], ['Q', 'quadro de distribuição / disjuntores (QDL, QDF, QDAC, QDE)'], ['B', 'busway (prumada + caixa de derivação)'],
    ['R', 'rack 44U (sala de rede / servidores)'], ['T', 'prumada de telecom (backbone de fibra)'], ['V', 'vaso sanitário (box)'], ['U', 'mictório'], ['P', 'lavatório com bancada'],
    ['o', 'tubo de queda de esgoto (shaft)'], ['c', 'bancada da copa'], ['F', 'fan coil (casa de máquinas)'], ['D', 'estação de trabalho'], ['M', 'mesa de reunião'],
    ['L', 'balcão da recepção'], ['G', 'catraca'], ['r', 'robô de atendimento'], ['k', 'sofá'], ['p', 'vaso de planta'], ['I', 'pilar'], ['v', 'vaga de garagem (2,5 × 5 m)'],
    ['K', 'cancela + câmera LPR + laço indutivo'], ['Z', 'chiller (central de água gelada)'], ['b', 'bomba'], ['Y', 'reservatório / cisterna'], ['W', 'elevatória de esgoto'],
    ['J', 'grupo gerador'], ['t', 'transformador'], ['u', 'nobreak (UPS)'], ['H', 'UTA / ar de precisão (CRAC)'], ['y', 'cilindros de gás de incêndio (FM-200)'], ['X', 'caixa de gordura'],
  ];
  function tipoAndar(p, k) {
    if (k < 0) return k === -p.subsolos ? 'central' : 'garagem';
    if (k === 0) return 'terreo';
    if (k === 2 && p.andares > 5) return 'datacenter';
    if (p.tecnicoCada && k % p.tecnicoCada === 0 && k < p.andares - 1) return 'tecnico';
    if (k === p.andares - 1 && p.andares > 3) return 'diretoria';
    return k % 3 === 0 ? 'salas' : 'escritorio';
  }
  const ROT_TIPO = { central: 'Subsolo técnico (chillers, geradores, cisterna, elevatória) + vagas', garagem: 'Garagem', terreo: 'Térreo / lobby', datacenter: 'Sala dos servidores (data center) + escritórios', tecnico: 'Andar técnico (UTAs, reservatório intermediário, bombas)', diretoria: 'Diretoria (salas fechadas + sala de reunião)', salas: 'Escritórios com salas fechadas', escritorio: 'Escritório aberto (open space)' };
  /** Gera a planta (texto) do andar k. Determinística: mesmos parâmetros → mesma planta. */
  function gerarPlanta(p, G, k, W, D) {
    const { nc, nr, i0, j0 } = G, t = tipoAndar(p, k), L = [];
    for (let j = 0; j < nr; j++) L.push(new Array(nc).fill('.'));
    const set = (i, j, c) => { if (i >= 0 && j >= 0 && i < nc && j < nr) L[j][i] = c; };
    const get = (i, j) => (L[j] && L[j][i]) || '';
    const livre = (i, j) => i < i0 - 1 || i > i0 + 16 || j < j0 - 1 || j > j0 + 13;
    NUCLEO.forEach((lin, dj) => { for (let di = 0; di < 16; di++) set(i0 + di, j0 + dj, lin[di]); });
    const sala = (ia, ja, ib, jb, porta, mesa) => {   /* sala de vidro (lado da fachada fica sem divisória) */
      for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) {
        const borda = (i === ia && ia > 0) || (i === ib && ib < nc - 1) || (j === ja && ja > 0) || (j === jb && jb < nr - 1);
        set(i, j, borda ? '|' : '.');
      }
      if (mesa) { const jm = Math.round((ja + jb) / 2); for (let i = ia + 2; i <= ib - 2; i++) set(i, jm, 'M'); }
      set(porta[0], porta[1], '+');
    };
    const cabe = (ia, ja, ib, jb) => { for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) if (!livre(i, j) || i < 0 || j < 0 || i >= nc || j >= nr) return false; return true; };
    const escritorio = () => { for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) if (livre(i, j)) { const borda = i === 0 || j === 0 || i === nc - 1 || j === nr - 1; set(i, j, !borda && j % 3 !== 0 && i % 4 !== 0 ? 'D' : '.'); } };
    const reunioes = (ne) => {
      if (ne !== false && cabe(nc - 7, 0, nc - 1, 5)) sala(nc - 7, 0, nc - 1, 5, [nc - 4, 5], true);
      if (cabe(0, nr - 6, 6, nr - 1)) sala(0, nr - 6, 6, nr - 1, [3, nr - 6], true);
    };
    const salasFechadas = (n) => {   /* salas de 3 módulos ao longo das fachadas norte e sul */
      [[0, 3, 3], [nr - 4, nr - 1, nr - 4]].forEach(([ja, jb, jp]) => {
        for (let i = 1; i + 3 < nc - 1 && i < 1 + n * 4; i += 4) { if (!cabe(i, ja, i + 4, jb)) continue; sala(i, ja, i + 4, jb, [i + 2, jp], false); set(i + 2, jp === 3 ? 1 : nr - 2, 'D'); }
      });
    };
    const vagas = (comRampa) => {
      for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) if (livre(i, j)) { const m = j % 10; set(i, j, m <= 2 || m >= 7 ? 'v' : '.'); if ((m === 1 || m === 8) && i % 5 === 0 && i > 0) set(i, j, 'I'); }
      for (let i = 0; i < nc; i++) { set(i, nr - 1, get(i, nr - 1) === 'I' ? 'I' : '.'); }
      if (comRampa) { const zc = D / 2 + 3 - p.peSub / 0.2 - 2, je = cl(Math.floor((zc + D / 2) / G.cz), 2, nr - 3); for (let j = je - 3; j <= je + 3; j++) for (let i = nc - 4; i < nc; i++) set(i, j, '.'); for (let j = je - 1; j <= je + 1; j++) set(nc - 3, j, 'K'); }
    };
    if (t === 'escritorio' || t === 'datacenter') { escritorio(); reunioes(t !== 'datacenter'); }
    if (t === 'salas' || t === 'diretoria') { escritorio(); salasFechadas(t === 'diretoria' ? 3 : 9); if (t === 'diretoria') reunioes(); }
    if (t === 'datacenter') {
      const jw = j0 - 2;
      if (jw >= 3) {
        for (let j = 0; j <= jw; j++) for (let i = 0; i < nc; i++) set(i, j, j === jw && i > 0 && i < nc - 1 ? '#' : '.');
        for (let j = 1; j < jw; j++) { if (j % 2 === 0) for (let i = 3; i < nc - 4; i++) set(i, j, i % 7 === 6 ? '.' : 'R'); if (j % 2 === 1) set(1, j, 'H'); }
        set(nc - 2, 1, 'u'); set(nc - 2, 2, 'u'); if (jw > 4) set(nc - 2, jw - 1, 'y'); set(Math.floor(nc / 2), jw, '+');
      }
    }
    if (t === 'tecnico') { for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) if (livre(i, j)) { const b = i === 0 || j === 0 || i === nc - 1 || j === nr - 1; set(i, j, b ? '.' : (j % 4 === 1 && i % 6 >= 1 && i % 6 <= 3) ? 'H' : (i <= 2 && j % 3 === 2) ? 'Y' : (j % 4 === 3 && i % 5 === 2) ? 'b' : '.'); } }
    if (t === 'terreo') {
      for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) if (livre(i, j)) set(i, j, '.');
      const jl = j0 + 15; if (jl < nr - 1) { for (let i = i0 + 5; i <= i0 + 10; i++) set(i, jl, 'L'); set(i0 + 4, jl, 'r'); }
      set(i0 - 1, j0 + 4, 'G'); set(i0 + 16, j0 + 4, 'G');
      [[2, nr - 4], [3, nr - 4], [nc - 4, nr - 4], [nc - 3, nr - 4]].forEach(([i, j]) => set(i, j, 'k'));
      [[1, 1], [nc - 2, 1], [1, nr - 2], [nc - 2, nr - 2], [i0 - 2, j0 + 2], [i0 + 17, j0 + 2]].forEach(([i, j]) => set(i, j, 'p'));
    }
    if (t === 'garagem') { vagas(k === -1); if (k === -1) set(i0 + 8, j0 + 14, 'X'); }
    if (t === 'central') {
      vagas(k === -1);
      const jn = j0 - 2;
      for (let j = 0; j < Math.max(0, jn); j++) for (let i = 0; i < nc; i++) set(i, j, '.');
      if (jn >= 3) { for (let i = 2; i < nc - 2; i++) set(i, 1, i % 5 === 1 ? '.' : 'Z'); for (let i = 3; i < nc - 3; i += 2) set(i, jn - 1, 'b'); }
      for (let j = j0; j <= j0 + 6 && j < nr; j++) for (let i = 0; i <= 2; i++) set(i, j, i === 1 ? 'Y' : '.');
      set(1, j0 + 8, 'W'); set(2, j0 + 8, '.');
      const js = nr - 3; if (js > j0 + 14) { for (let i = 2; i <= 6; i++) set(i, js, 'J'); set(nc - 4, js, 't'); set(nc - 6, js, 'Q'); set(nc - 7, js, 'Q'); }
    }
    return L.map((r) => r.join('')).join('\n');
  }
  const _plantas = new Map();   /* cache em memória: chave da planta → texto */
  const assinatura = (p, G) => [p.andares, p.subsolos, p.tecnicoCada, G.nc, G.nr].join('x');
  function plantaDe(obj, p, G, k, W, D) {
    const ed = obj.predio && obj.predio.plantas && obj.predio.plantas[k]; if (typeof ed === 'string' && ed.trim()) return ed;
    const ch = obj.id + ':' + assinatura(p, G) + ':' + k; if (!_plantas.has(ch)) _plantas.set(ch, gerarPlanta(p, G, k, W, D));
    return _plantas.get(ch);
  }
  /** Indexa todos os andares como chunks de texto no IndexedDB (em segundo plano). */
  function indexar(R) {
    const sig = assinatura(R.p, R.G), chave = R.obj.id + ':' + sig; if (indexar._feito && indexar._feito.has(chave)) return; (indexar._feito = indexar._feito || new Set()).add(chave);
    setTimeout(() => { const pares = []; for (let k = -R.p.subsolos; k < R.p.andares; k++) pares.push([chave + ':' + k, plantaDe(R.obj, R.p, R.G, k, R.W, R.D)]); PlantasDB.gravarLote(pares).then((n) => { R.indexados = n; }); }, 50);
  }

  // ─────────────────────────── utilidades de malha ───────────────────────────
  function quad(T, w, y0, y1, u0, u1, v0, v1) {
    const g = new T.BufferGeometry(), x0 = -w / 2, x1 = w / 2;
    g.setAttribute('position', new T.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], 3));
    g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.computeBoundingSphere(); return g;
  }
  /** Material com textura repetida (piso, forro…), com mapa emissivo opcional na mesma repetição. Cache no motor. */
  function matRep(engine, chave, w, h, des, rx, ry, ex, desEm) {
    const T = engine.THREE, C = engine._odMats = engine._odMats || new Map(); rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
    const k = 'pr_' + chave + '_' + rx + '_' + ry; if (C.has(k)) return C.get(k);
    const rep = (t) => { t = t.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };
    const o = Object.assign({ map: rep(canvasTex(T, 'pr_' + chave, w, h, des)), roughness: 0.7, metalness: 0.02 }, ex || {});
    if (desEm) { o.emissiveMap = rep(canvasTex(T, 'pr_' + chave + '_em', w, h, desEm)); o.emissive = new T.Color(0xffffff); o.emissiveIntensity = o.emissiveIntensity || 0.9; }
    const m = new T.MeshStandardMaterial(o); m.userData.odCompartilhado = true; C.set(k, m); return m;
  }
  /** Peça "encostada": transforma coordenadas locais (frente = +z local) para a planta, girando só em Y. */
  function fixo(P, x0, y0, z0, ry) {
    const c = Math.cos(ry), s = Math.sin(ry), pos = (lx, lz) => [x0 + lx * c + lz * s, z0 - lx * s + lz * c];
    return {
      caixa(w, h, d, lx, ly, lz, mat, opc) { const [x, z] = pos(lx, lz); return P.caixa(w, h, d, x, y0 + ly, z, mat, Object.assign({}, opc || {}, { ry: ry + ((opc && opc.ry) || 0) })); },
      cil(rt, rb, h, lx, ly, lz, mat, opc) { const [x, z] = pos(lx, lz); return P.cil(rt, rb, h, x, y0 + ly, z, mat, opc); },
      esfera(r, lx, ly, lz, mat, opc) { const [x, z] = pos(lx, lz); return P.esfera(r, x, y0 + ly, z, mat, opc); },
    };
  }
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // ─────────────────────────── texturas ───────────────────────────
  const T_ = {
    carpete: (g, w, h) => { g.fillStyle = '#5b6470'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 80 + Math.random() * 40 | 0; g.fillStyle = 'rgba(' + v + ',' + (v + 8) + ',' + (v + 18) + ',0.5)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } g.strokeStyle = 'rgba(0,0,0,0.18)'; g.strokeRect(0.5, 0.5, w - 1, h - 1); },
    porcelanato: (g, w, h) => { g.fillStyle = '#d9d6d0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(150,140,130,0.12)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } g.strokeStyle = '#b8b3ab'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); },
    granito: (g, w, h) => { g.fillStyle = '#3a3a3d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2400; i++) { const v = Math.random() < 0.5 ? 20 : 120 + Math.random() * 90 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.55)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(0,0,0,0.5)'; g.strokeRect(0.5, 0.5, w - 1, h - 1); },
    epoxi: (g, w, h) => { g.fillStyle = '#8e9499'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = 120 + Math.random() * 40 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.3)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } },
    forro: (g, w, h) => { g.fillStyle = '#eceef0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c3c7cc'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } g.fillStyle = '#ffffff'; g.fillRect(w / 4 + 4, h / 4 + 4, w / 4 - 8, h / 2 - 8); g.fillStyle = '#d5d9de'; g.fillRect(w * 0.625 - 10, h * 0.625 - 10, 20, 20); },
    forroEm: (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fffaf0'; g.fillRect(w / 4 + 4, h / 4 + 4, w / 4 - 8, h / 2 - 8); },   /* luminária de embutir 625 × 1250 mm a cada 2,5 m */
    pedra: (g, w, h) => { g.fillStyle = '#cfc6b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(120,105,90,0.12)'; g.fillRect(Math.random() * w, Math.random() * h, 4, 1); } g.strokeStyle = '#b3a998'; g.strokeRect(0.5, 0.5, w - 1, h - 1); },
    veneziana: (g, w, h) => { g.fillStyle = '#4b5563'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = '#9ca3af'; g.fillRect(0, y, w, 4); g.fillStyle = '#1f2937'; g.fillRect(0, y + 4, w, 1); } g.fillStyle = '#374151'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h); },
    zebra: (g, w, h) => { g.fillStyle = '#facc15'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let x = -h; x < w; x += 24) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 12, h); g.lineTo(x + 12 + h, 0); g.lineTo(x + h, 0); g.fill(); } },
    rack: (g, w, h) => { g.fillStyle = '#111418'; g.fillRect(0, 0, w, h); for (let u = 0; u < 40; u++) { const y = 8 + u * (h - 16) / 40, t = u % 6; g.fillStyle = t === 0 ? '#2b3036' : t < 3 ? '#1b1f24' : '#23272d'; g.fillRect(8, y, w - 16, (h - 16) / 40 - 2); if (t < 3) for (let x = 14; x < w - 14; x += 6) { g.fillStyle = Math.random() < 0.6 ? '#22c55e' : '#f59e0b'; g.fillRect(x, y + 2, 2, 2); } } },
    grelha: (g, w, h) => { g.fillStyle = '#d1d5db'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b7280'; for (let y = 4; y < h; y += 6) g.fillRect(4, y, w - 8, 3); },
  };
  function texQuadro(K, rot, desc) {
    return K.textura('pr_qd_' + rot, (g, w, h) => { g.fillStyle = '#d9dce0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2937'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText(rot, w / 2, 28); g.font = '11px Arial'; g.fillText(desc, w / 2, 44); g.fillStyle = '#f59e0b'; g.beginPath(); g.moveTo(w / 2, 52); g.lineTo(w / 2 - 9, 68); g.lineTo(w / 2 + 9, 68); g.fill(); for (let r = 0; r < 6; r++) { g.fillStyle = '#9ca3af'; g.fillRect(14, 82 + r * 26, w - 28, 18); for (let c = 0; c < 8; c++) { g.fillStyle = '#111827'; g.fillRect(18 + c * ((w - 36) / 8), 84 + r * 26, (w - 36) / 8 - 3, 14); g.fillStyle = '#e5e7eb'; g.fillRect(21 + c * ((w - 36) / 8), 88 + r * 26, 4, 6); } } }, 128, 256);
  }
  const QUADROS = [['QDL', 'iluminação'], ['QDF', 'tomadas de uso geral'], ['QDAC', 'ar-condicionado'], ['QDE', 'estabilizada / nobreak']];

  // ─────────────────────────── CASCA (sempre carregada) ───────────────────────────
  function casca(P, c) {
    const { K, W, D, obj } = c, p = params(obj), G = grade(W, D), V = VIDROS[p.vidro];
    const X = (i) => -W / 2 + (i + 0.5) * G.cx, Z = (j) => -D / 2 + (j + 0.5) * G.cz;
    const conc = K.pintado(0x8f9396), borda = K.pintado(0x2f353b);
    /* lajes acima do solo (são o piso onde se anda e a "silhueta" do prédio vista pelos vidros) */
    for (let k = 0; k <= p.andares; k++) P.caixa(W - 0.12, 0.25, D - 0.12, 0, nivel(p, k) - 0.125, 0, k === p.andares ? K.pintado(0x6b7075) : conc);
    const yb = nivel(p, -p.subsolos), yt = p.topo, i0 = G.i0, j0 = G.j0;
    /* prumadas verticais no núcleo: busway, leito de telecom, tubos de queda Ø 100 + ventilação, água gelada (ida/retorno, isolada) */
    const prumadas = (Q, y0, y1) => { const hh = y1 - y0, ym = (y0 + y1) / 2; if (hh < 0.05) return;
      Q.caixa(0.2, hh, 0.13, X(i0 + 14) + 0.35, ym, Z(j0 + 2) - 0.35, K.pintado(0x6b7280)); Q.caixa(0.45, hh, 0.06, X(i0 + 14) + 0.3, ym, Z(j0 + 7) + 0.5, K.metal(0x9aa0a6));
      [[i0 + 5, j0 + 10], [i0 + 14, j0 + 9]].forEach(([i, j]) => Q.cil(0.055, 0.055, hh, X(i), ym, Z(j), K.plastico(0xe8e6e1), { seg: 10 })); Q.cil(0.05, 0.05, hh, X(i0 + 5) + 0.3, ym, Z(j0 + 10), K.plastico(0xe8e6e1), { seg: 8 });
      [-0.18, 0.18].forEach((dx) => Q.cil(0.1, 0.1, hh, X(i0 + 9) + dx, ym, Z(j0 + 10) - 0.55, K.plastico(0x1f2937), { seg: 10 })); };
    prumadas(P, 0, yt);
    /* SUBSOLO num grupo à parte: só aparece com a câmera abaixo do chão (de cima, o chão não esconde o que está enterrado) */
    if (p.subsolos) P.sub(0, 0, 0, { parte: 'subsolo' }, (Q) => {
      for (let k = -p.subsolos; k < 0; k++) Q.caixa(W - 0.12, 0.25, D - 0.12, 0, nivel(p, k) - 0.125, 0, conc);
      prumadas(Q, yb, 0);
      const hs = p.subsolos * p.peSub, ym = -hs / 2, zr = D / 2 + 3 - p.peSub / 0.2 - 2;   /* muros de arrimo (abertura da rampa no muro leste do 1º subsolo) */
      Q.caixa(W, hs, 0.3, 0, ym, D / 2 - 0.15, conc); Q.caixa(W, hs, 0.3, 0, ym, -D / 2 + 0.15, conc); Q.caixa(0.3, hs, D, -W / 2 + 0.15, ym, 0, conc);
      const zo0 = cl(zr - 2.2, -D / 2, D / 2), zo1 = cl(zr + 2.2, -D / 2, D / 2);
      if (hs > p.peSub) Q.caixa(0.3, hs - p.peSub, D, W / 2 - 0.15, -p.peSub - (hs - p.peSub) / 2, 0, conc);
      Q.caixa(0.3, p.peSub, zo0 + D / 2, W / 2 - 0.15, -p.peSub / 2, (-D / 2 + zo0) / 2, conc); Q.caixa(0.3, p.peSub, D / 2 - zo1, W / 2 - 0.15, -p.peSub / 2, (zo1 + D / 2) / 2, conc);
      Q.caixa(0.3, 0.4, zo1 - zo0, W / 2 - 0.15, -0.2, (zo0 + zo1) / 2, conc);
      Q.caixa(1.0, 0.25, zo1 - zo0, W / 2 + 0.3, -p.peSub - 0.12, (zo0 + zo1) / 2, conc);   /* [203ª] laje da passagem rampa → garagem */
    });
    /* [203ª] RAMPA num grupo sempre visível (o chão do mundo ganha um "furo" ali — ver mascaraRampa): laje inclinada de 20 %, patamar e
     * muros só com a face voltada para dentro do canal (de fora, nada enterrado aparece através do chão); o muro interno tem a abertura da garagem. */
    if (p.subsolos) P.sub(0, 0, 0, { parte: 'rampa' }, (Q) => {
      const xr = W / 2 + 2.7, z0 = D / 2 + 3, Ls = p.peSub / 0.2, zl = z0 - Ls, ze = zl - 4, zr = zl - 2, zo0 = cl(zr - 2.2, -D / 2, D / 2), zo1 = cl(zr + 2.2, -D / 2, D / 2);
      const piso = c.K.wf ? conc : matRep(c.engine, 'epoxi', 128, 128, T_.epoxi, 4 / 3, Ls / 3), muro = K.pintado(0xa3a6a8), h = p.peSub, ym = -h / 2 + 0.5;
      Q.caixa(4, 0.25, Math.hypot(Ls, h), xr, -h / 2 - 0.12, z0 - Ls / 2, piso, { rx: -Math.atan2(h, Ls) }); Q.caixa(4, 0.25, 4, xr, -h - 0.12, zl - 2, piso);
      Q.plano(z0 - ze, h + 1, xr + 2.0, ym, (z0 + ze) / 2, muro, { ry: -Math.PI / 2 });
      Q.plano(zo0 - ze, h + 1, xr - 2.0, ym, (zo0 + ze) / 2, muro, { ry: Math.PI / 2 }); Q.plano(z0 - zo1, h + 1, xr - 2.0, ym, (z0 + zo1) / 2, muro, { ry: Math.PI / 2 });
      Q.plano(zo1 - zo0, 1.0 + 0.4, xr - 2.0, 0.3, (zo0 + zo1) / 2, muro, { ry: Math.PI / 2 });   /* verga da abertura (acima do teto do S1) */
      Q.plano(4.0, h + 1, xr, ym, ze, muro);
      for (let z = z0 - 1; z > zl; z -= 2.5) Q.caixa(1.2, 0.03, 0.12, xr, -h * (z0 - z) / Ls + 0.02, z, K.pintado(0xfacc15), { rx: -Math.atan2(h, Ls) });   /* faixas de piso antiderrapante */
    });
    /* andares técnicos: venezianas no lugar do vidro */
    if (p.tecnicoCada) {
      const vz = c.K.wf ? K.plastico() : matRep(c.engine, 'veneziana', 64, 64, T_.veneziana, W / 1.5, 1);
      const vx = c.K.wf ? K.plastico() : matRep(c.engine, 'veneziana', 64, 64, T_.veneziana, D / 1.5, 1);
      for (let k = p.tecnicoCada; k < p.andares - 1; k += p.tecnicoCada) { const y = nivel(p, k) + p.pe / 2; P.plano(W, p.pe, 0, y, D / 2 + 0.06, vz); P.plano(W, p.pe, 0, y, -D / 2 - 0.06, vz, { ry: Math.PI }); P.plano(D, p.pe, W / 2 + 0.06, y, 0, vx, { ry: Math.PI / 2 }); P.plano(D, p.pe, -W / 2 - 0.06, y, 0, vx, { ry: -Math.PI / 2 }); }
    }
    cobertura(P, c, p, G, X, Z);
    terreoExterno(P, c, p, G, V);
  }
  function cobertura(P, c, p, G, X, Z) {
    const { K, W, D } = c, y = p.topo, i0 = G.i0, j0 = G.j0;
    /* rufo metálico do guarda-corpo de vidro (a fachada sobe 1,2 m acima da cobertura) */
    P.caixa(W + 0.1, 0.08, 0.12, 0, y + 1.24, D / 2, K.metal(0xb6bcc3)); P.caixa(W + 0.1, 0.08, 0.12, 0, y + 1.24, -D / 2, K.metal(0xb6bcc3)); P.caixa(0.12, 0.08, D, W / 2, y + 1.24, 0, K.metal(0xb6bcc3)); P.caixa(0.12, 0.08, D, -W / 2, y + 1.24, 0, K.metal(0xb6bcc3));
    /* casa de máquinas dos elevadores (sobre o núcleo) */
    const mx = (X(i0) + X(i0 + 15)) / 2, mz = (Z(j0) + Z(j0 + 8)) / 2, mw = 15 * G.cx, md = 8 * G.cz, mh = 4.5;
    P.caixa(mw, mh, md, mx, y + mh / 2, mz, K.pintado(0xd6d3d1));
    P.caixa(mw + 0.3, 0.25, md + 0.3, mx, y + mh + 0.12, mz, K.pintado(0x9ca3af));
    P.caixa(1.0, 2.1, 0.05, mx + mw / 2 - 2, y + 1.05, mz + md / 2 + 0.02, K.pintado(0x4b5563));
    if (!K.wf) P.caixa(mw * 0.6, 1.0, 0.03, mx - mw * 0.15, y + 3, mz + md / 2 + 0.02, matRep(c.engine, 'veneziana', 64, 64, T_.veneziana, mw * 0.6 / 1.5, 1));
    /* terraço (deck de madeira, floreiras, bancos, pérgola) ao sul do núcleo */
    const zt0 = Z(j0 + 13) + 1, zt1 = D / 2 - 1.2;
    if (zt1 - zt0 > 3) {
      P.caixa(W - 2.4, 0.08, zt1 - zt0, 0, y + 0.04, (zt0 + zt1) / 2, K.madeira(0x9b6a3f));
      for (let x = -W / 2 + 3; x < W / 2 - 3; x += 6) { P.caixa(2.4, 0.6, 0.7, x, y + 0.38, zt1 - 0.5, K.pintado(0x57534e)); P.esfera(0.55, x - 0.6, y + 0.9, zt1 - 0.5, K.planta(0x2f7d32)); P.esfera(0.5, x + 0.6, y + 0.88, zt1 - 0.5, K.planta(0x3f8f3f)); }
      for (let x = -W / 4; x <= W / 4; x += W / 4) { P.caixa(1.8, 0.08, 0.5, x, y + 0.45, (zt0 + zt1) / 2, K.madeira(0x7c4a24)); P.caixa(0.08, 0.4, 0.4, x - 0.8, y + 0.22, (zt0 + zt1) / 2, K.metal(0x374151)); P.caixa(0.08, 0.4, 0.4, x + 0.8, y + 0.22, (zt0 + zt1) / 2, K.metal(0x374151)); }
      const pw = Math.min(10, W * 0.3), pz = (zt0 + zt1) / 2; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.15, 2.8, 0.15, -W / 4 + a * pw / 2, y + 1.4, pz + b * 1.5, K.metal(0x374151)));
      for (let x = -pw / 2; x <= pw / 2 + 1e-6; x += 0.5) P.caixa(0.06, 0.18, 3.4, -W / 4 + x, y + 2.85, pz, K.madeira(0x7c4a24));
    }
    /* torres de resfriamento (condensação dos chillers) com ventilador girando */
    const zn = -D / 2 + 3.2;
    for (let n = 0; n < 3; n++) {
      const x = -W / 2 + 4 + n * 5; if (x > mx - mw / 2 - 2) break;
      P.caixa(4, 3.6, 4, x, y + 1.8, zn, K.pintado(0x9ca3af)); P.cil(1.5, 1.5, 0.9, x, y + 4.05, zn, K.pintado(0x6b7280), { aberto: true, seg: 24 });
      P.sub(x, y + 4.2, zn, { gira: { eixo: 'y', vel: 2.2 } }, (Q) => { for (let a = 0; a < 6; a++) Q.caixa(1.35, 0.03, 0.3, Math.cos(a * TAU / 6) * 0.68, 0, Math.sin(a * TAU / 6) * 0.68, Q.K.pintado(0x1f2937), { ry: -a * TAU / 6 }); Q.cil(0.18, 0.18, 0.2, 0, 0, 0, Q.K.pintado(0x111827)); });
    }
    /* reservatório superior (caixas d'água) */
    [W / 2 - 3.5, W / 2 - 8].forEach((x) => { if (x < mx + mw / 2 + 2.5) return; P.cil(1.8, 1.8, 3.6, x, y + 1.8, zn + 0.6, K.pintado(0xcbd5e1), { seg: 24 }); P.cil(1.85, 1.85, 0.12, x, y + 3.66, zn + 0.6, K.pintado(0x94a3b8), { seg: 24 }); });
    /* heliponto sobre a casa de máquinas (sinalização de heliponto elevado) */
    if (p.heliponto) {
      const R = Math.min(mw, md) * 0.48, hy = y + mh + 0.6;
      P.cil(R, R, 0.3, mx, hy, mz, K.pintado(0x4b5563), { seg: 40 });
      if (!K.wf) P.plano(R * 1.6, R * 1.6, mx, hy + 0.16, mz, K.textura('pr_heliponto', (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#facc15'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w * 0.44, 0, TAU); g.stroke(); g.fillStyle = '#f8fafc'; g.font = 'bold ' + (h * 0.5 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', w / 2, h / 2 + 6); }, 512, 512, { transparent: true }), { rx: -Math.PI / 2 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.cil(0.07, 0.07, 0.1, mx + Math.cos(a) * (R - 0.15), hy + 0.2, mz + Math.sin(a) * (R - 0.15), K.emissor(0xfacc15, 1.4), { seg: 6 }); }
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.25, 0.45, 0.25, mx + a * R * 0.5, y + mh + 0.25 + 0.2, mz + b * R * 0.5, K.metal(0x374151)));
      P.cil(0.04, 0.04, 2.2, mx + R + 0.5, hy + 1.1, mz, K.metal(0x9aa0a6), { seg: 6 }); P.cil(0.1, 0.4, 0.8, mx + R + 0.5, hy + 2.1, mz, K.pintado(0xf97316), { rz: Math.PI / 2, seg: 10 });
    }
    /* BMU (máquina de limpeza de fachada): trilho no perímetro + grua com lança */
    P.caixa(W - 1.6, 0.12, 0.2, 0, y + 0.06, D / 2 - 0.8, K.metal(0x6b7280)); P.caixa(W - 1.6, 0.12, 0.2, 0, y + 0.06, -D / 2 + 0.8, K.metal(0x6b7280));
    P.caixa(1.6, 1.4, 1.6, -W / 2 + 2, y + 0.8, D / 2 - 2.4, K.pintado(0xe5e7eb)); P.caixa(0.35, 3.2, 0.35, -W / 2 + 2, y + 3.0, D / 2 - 2.4, K.pintado(0xe5e7eb)); P.caixa(0.3, 0.3, 6, -W / 2 + 2, y + 4.4, D / 2 - 0.2, K.pintado(0xe5e7eb));
    /* mastro com para-raios e luz de balizamento aeronáutico */
    P.cil(0.08, 0.12, 9, mx - mw / 2 + 0.8, y + mh + 4.5, mz - md / 2 + 0.8, K.metal(0x9aa0a6), { seg: 8 }); P.esfera(0.22, mx - mw / 2 + 0.8, y + mh + 9.1, mz - md / 2 + 0.8, K.emissor(0xff2a2a, 2.2), { seg: 10, segV: 8 });
  }
  function terreoExterno(P, c, p, G, V) {
    const { K, W, D } = c, vid = K.vidro(0xcfe3ee, 0.25), alu = K.metal(0xb6bcc3, 0.3);
    /* entrada: marquise, porta giratória (gira devagar), portas laterais, letreiro */
    const mw = Math.min(W * 0.45, 18);
    P.caixa(mw, 0.35, 5, 0, 4.6, D / 2 + 2.5, K.metal(0xd1d5db)); [-1, 1].forEach((s) => P.cil(0.15, 0.15, 4.45, s * mw * 0.42, 2.22, D / 2 + 4.6, K.metal(0x9aa0a6), { seg: 12 }));
    if (!K.wf) P.caixa(mw * 0.8, 0.55, 0.06, 0, 5.12, D / 2 + 5, (window.ODCidade && ODCidade.placa) ? ODCidade.placa(c, 'predio_corp', 'EDIFÍCIO CORPORATIVO', '#0f172a', '#e2e8f0') : K.pintado(0x0f172a));
    P.cil(1.62, 1.62, 2.6, 0, 1.3, D / 2, vid, { aberto: true, seg: 28 }); P.cil(1.7, 1.7, 0.3, 0, 2.75, D / 2, alu, { seg: 28 }); P.cil(1.66, 1.66, 0.02, 0, 0.01, D / 2, K.metal(0x52525b), { seg: 28 });
    P.sub(0, 0, D / 2, { gira: { eixo: 'y', vel: 0.45 }, parte: 'porta_giratoria' }, (Q) => { Q.caixa(3.1, 2.4, 0.03, 0, 1.3, 0, Q.K.vidro(0xcfe3ee, 0.3)); Q.caixa(0.03, 2.4, 3.1, 0, 1.3, 0, Q.K.vidro(0xcfe3ee, 0.3)); Q.cil(0.06, 0.06, 2.5, 0, 1.3, 0, Q.K.metal(0xb6bcc3)); });
    [-1, 1].forEach((s) => { P.caixa(1.8, 2.6, 0.04, s * 2.8, 1.3, D / 2 + 0.03, vid); P.caixa(1.9, 0.08, 0.08, s * 2.8, 2.62, D / 2 + 0.04, alu); P.caixa(0.04, 0.9, 0.05, s * 2.2, 1.05, D / 2 + 0.08, K.cromo()); });
    /* calçada da praça e floreiras */
    if (!K.wf) {   /* [203ª] a calçada não cobre mais o início da rampa */
      const gr = (w) => matRep(c.engine, 'granito', 128, 128, T_.granito, w / 1.2, 7 / 1.2), xa = -W / 2 - 2, xb = W / 2 + 6;
      if (p.subsolos) { const x1 = W / 2 + 0.6, x2 = W / 2 + 4.8; P.caixa(x1 - xa, 0.05, 7, (xa + x1) / 2, 0.025, D / 2 + 3.5, gr(x1 - xa)); P.caixa(xb - x2, 0.05, 7, (x2 + xb) / 2, 0.025, D / 2 + 3.5, gr(xb - x2)); P.caixa(x2 - x1, 0.05, 4, (x1 + x2) / 2, 0.025, D / 2 + 5, gr(x2 - x1)); }
      else P.caixa(xb - xa, 0.05, 7, (xa + xb) / 2, 0.025, D / 2 + 3.5, gr(xb - xa));
    }
    [-1, 1].forEach((s) => { P.caixa(3, 0.6, 1.2, s * (mw / 2 + 2.5), 0.3, D / 2 + 2, K.pintado(0x57534e)); P.esfera(0.7, s * (mw / 2 + 2.5), 1.0, D / 2 + 2, K.planta(0x2f7d32)); });
    /* esgoto: caixas de inspeção e poço de visita da rede pública */
    [[-W / 2 + 2, D / 2 + 1.5], [-W / 2 + 2, D / 2 + 4.5]].forEach(([x, z]) => { P.caixa(0.7, 0.06, 0.7, x, 0.03, z, K.pintado(0x4b5563)); P.caixa(0.5, 0.01, 0.06, x, 0.065, z, K.pintado(0x111827)); });
    P.cil(0.35, 0.35, 0.05, -W / 2 + 2, 0.03, D / 2 + 6.6, K.metal(0x3f3f46), { seg: 20 });
    /* rampa da garagem (20 %) a leste, com muros-guarda, gabarito de altura, cancela + câmera LPR + laço indutivo e guarita */
    if (p.subsolos) {
      const xr = W / 2 + 2.7, z0 = D / 2 + 3, Ls = p.peSub / 0.2, zl = z0 - Ls, conc = K.pintado(0x9a9ea3);
      [-1, 1].forEach((s) => P.caixa(0.2, 1, Ls + 4, xr + s * 2.1, 0.5, z0 - (Ls + 4) / 2, conc));   /* muros-guarda acima do chão (a rampa enterrada fica no grupo do subsolo) */
      void zl;
      P.caixa(4.4, 0.25, 0.25, xr, 2.3, z0 + 0.4, K.textura('pr_zebra', T_.zebra, 128, 32)); [-1, 1].forEach((s) => P.caixa(0.15, 2.3, 0.15, xr + s * 2.2, 1.15, z0 + 0.4, K.pintado(0x111827)));
      if (!K.wf) P.caixa(2.6, 0.32, 0.04, xr, 2.62, z0 + 0.45, K.textura('pr_gabarito', (g, w, h) => { g.fillStyle = '#facc15'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold ' + (h * 0.62 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALTURA MÁX. 2,10 m', w / 2, h / 2 + 1); }, 512, 64));
      /* cancela (gabinete + haste listrada) */
      const xc = xr + 2.45, zc = z0 + 1.6; P.caixa(0.32, 1.05, 0.32, xc, 0.52, zc, K.pintado(0xf59e0b)); const hc = P.sub(xc, 0.92, zc, { parte: 'cancela' }, (Q) => Q.caixa(4.0, 0.08, 0.06, -2.15, 0, 0, K.textura('pr_haste', (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#dc2626' : '#f8fafc'; g.fillRect(x, 0, 32, h); } }, 256, 16))); hc.userData.cancela = { eixo: 'z', s: -1, rua: true };   /* [204ª] haste articulada */
      P.cil(0.05, 0.05, 2.6, xc + 0.5, 1.3, zc + 0.6, K.metal(0x6b7280), { seg: 8 }); P.caixa(0.16, 0.14, 0.34, xc + 0.5, 2.55, zc + 0.85, K.pintado(0xe5e7eb)); P.caixa(0.08, 0.08, 0.01, xc + 0.5, 2.55, zc + 1.03, K.tela());   /* câmera LPR (leitura de placa) */
      P.caixa(3.2, 0.012, 1.6, xr, 0.006, zc + 1.6, K.plastico(0x111827)); P.caixa(2.9, 0.014, 1.3, xr, 0.007, zc + 1.6, K.pintado(0x6b7280));   /* laço indutivo (corte no piso) */
      /* guarita */
      const xg = xr + 4.6, zg = z0 - 0.5; P.caixa(1.8, 1.0, 1.8, xg, 0.5, zg, K.pintado(0xe5e7eb)); P.caixa(1.8, 1.3, 1.8, xg, 1.65, zg, K.vidro(0x8fb3c8, 0.45)); P.caixa(2.3, 0.18, 2.3, xg, 2.4, zg, K.pintado(0x374151)); P.caixa(0.05, 2.0, 0.8, xg + 0.92, 1.0, zg + 0.3, K.pintado(0x4b5563));
      [-1, 1].forEach((s) => P.caixa(0.6, 0.012, 2.5, xr + s * 0.9, 0.006, z0 + 3, K.pintado(0xf4f4f0)));
    }
  }
  function colPredio(W, D, H) {
    const out = [[0, 0, W, D, H], [0, D / 2 + 0.8, 3.6, 1.8, 2.8]], xr = W / 2 + 2.7;
    out.push([xr - 2.1, D / 2 - 7, 0.3, 20, 1], [xr + 2.1, D / 2 - 7, 0.3, 20, 1], [xr + 4.6, D / 2 + 2.5, 2.2, 2.2, 2.6]);
    return out;
  }

  // ─────────────────────────── FACHADA (faixas opacas / transparentes) ───────────────────────────
  const fu = (p, y) => (y <= p.terreo ? y / p.terreo : 1 + (y - p.terreo) / p.pe);   /* "unidades de andar" (térreo mais alto) */
  function texGrade(T, vidro, noite) {
    const V = VIDROS[vidro];
    return canvasTex(T, 'pr_grade_' + vidro + (noite ? '_n' : ''), 512, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h); const c = 64;
      for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
        const x = a * c, y = b * c;
        if (noite && hash(a + 3, b + 11) < 0.38) { g.fillStyle = hash(a, b) < 0.5 ? 'rgba(255,236,190,0.92)' : 'rgba(225,240,255,0.9)'; g.fillRect(x + 3, y + 3, c - 6, c - 14); }
        g.fillStyle = V.mont; g.fillRect(x, y, 3, c); g.fillRect(x, y + c - 10, c, 10);   /* montante vertical e faixa da laje (spandrel) */
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 3, y + c - 11, c - 3, 1);
      }
    });
  }
  function texCeu(T, vidro) {
    const V = VIDROS[vidro];
    return canvasTex(T, 'pr_ceu_' + vidro, 64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); V.ceu.forEach((cc, i) => gr.addColorStop(i / (V.ceu.length - 1), cc)); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.04 + hash(i, 7) * 0.09).toFixed(3) + ')'; g.fillRect(0, hash(i, 3) * h * 0.6, w, 2 + hash(i, 5) * 10); } });
  }
  function criarFachada(R) {
    const { T, p, W, D } = R, V = VIDROS[p.vidro], ceu = texCeu(T, p.vidro);
    R.mat = {
      espelho: new T.MeshStandardMaterial({ map: ceu, emissiveMap: ceu, emissive: 0xffffff, emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.12 }),
      vidro: new T.MeshStandardMaterial({ color: V.tinta, transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0.3, depthWrite: false, side: T.DoubleSide }),
      grade: new T.MeshStandardMaterial({ map: texGrade(T, p.vidro, false), alphaTest: 0.5, metalness: 0.5, roughness: 0.35, side: T.DoubleSide }),
      gradeNoite: new T.MeshBasicMaterial({ map: texGrade(T, p.vidro, true), alphaTest: 0.5 }),
    };
    R.faces = [{ ry: 0, w: W, c: [0, D / 2] }, { ry: Math.PI, w: W, c: [0, -D / 2] }, { ry: Math.PI / 2, w: D, c: [W / 2, 0] }, { ry: -Math.PI / 2, w: D, c: [-W / 2, 0] }]
      .map((f) => { const g = new T.Group(); g.position.set(f.c[0], 0, f.c[1]); g.rotation.y = f.ry; g.userData.parte = 'fachada'; R.g.add(g); return Object.assign(f, { grupo: g, meshes: [], refl: null, n: new T.Vector3(Math.sin(f.ry), 0, Math.cos(f.ry)) }); });
    R.bandaK = null; montarFaces(R, null);
  }
  /** Refaz as faixas das 4 faces: opaca (espelho) fora da banda; vidro transparente dentro da banda [y0, y1] (andares carregados). */
  function montarFaces(R, banda) {
    const k = banda ? banda[0].toFixed(2) + '_' + banda[1].toFixed(2) : '-'; if (R.bandaK === k) return; R.bandaK = k; R.banda = banda;
    const { T, p } = R, topo = p.alturaTotal, cortes = [0, p.terreo, topo]; if (banda) cortes.push(banda[0], banda[1]);
    const ys = [...new Set(cortes.map((v) => +cl(v, 0, topo).toFixed(4)))].sort((a, b) => a - b);
    R.faces.forEach((f) => {
      f.meshes.forEach((m) => { m.geometry.dispose(); f.grupo.remove(m); }); f.meshes = [];
      for (let i = 0; i < ys.length - 1; i++) {
        const y0 = ys[i], y1 = ys[i + 1]; if (y1 - y0 < 0.01) continue;
        const vid = !!banda && y0 >= banda[0] - 1e-3 && y1 <= banda[1] + 1e-3;
        const mm = new T.Mesh(quad(T, f.w, y0, y1, 0, 1, y0 / topo, y1 / topo), vid ? R.mat.vidro : R.mat.espelho); mm.userData.parte = vid ? 'vidro' : 'espelho';
        const gm = new T.Mesh(quad(T, f.w, y0, y1, 0, f.w / CEL / 8, fu(p, y0) / 8, fu(p, y1) / 8), vid || !R.noite ? R.mat.grade : R.mat.gradeNoite); gm.position.z = 0.03; gm.userData.parte = 'caixilho'; gm.userData.opaca = !vid;
        [mm, gm].forEach((m) => { m.castShadow = false; m.receiveShadow = false; m.renderOrder = vid ? 2 : 0; f.grupo.add(m); f.meshes.push(m); });
      }
    });
  }
  function noiteAgora() { const tm = window.TimeManager; return !!(tm && tm.estado && tm.estado.noite); }
  function aplicarNoite(R, noite) {
    if (R.noite === noite) return; R.noite = noite; R.mat.espelho.emissiveIntensity = noite ? 0.05 : 0.45;
    R.faces.forEach((f) => f.meshes.forEach((m) => { if (m.userData.parte === 'caixilho' && m.userData.opaca) m.material = noite ? R.mat.gradeNoite : R.mat.grade; }));
  }
  /** Reflector plano (CustomMirrorSystem) para uma face — criado só quando preciso. [379ª] A passada do reflexo é a dos espelhos (js/core/CustomMirrorSystem.js, antesDoQuadro): só o
   *  pedaço da tela em que a fachada aparece, no ritmo que o computador aguenta, uma face por vez quando pesa. */
  function refletorFace(R, f) {
    if (f.refl || !window.CustomMirrorSystem || !CustomMirrorSystem.criarRefletor) return f.refl;
    const { T, p } = R, r = CustomMirrorSystem.criarRefletor(T, f.w, p.alturaTotal, { tam: 512, cor: VIDROS[p.vidro].tinta });
    r.mesh.position.set(0, p.alturaTotal / 2, 0.012); r.mesh.userData.parte = 'reflexo';
    f.grupo.add(r.mesh); f.refl = r; return r;
  }
  function espelhos(R, ligado, cp, dir) {
    const ativas = [];
    R.faces.forEach((f) => {
      if (!ligado) { if (f.refl) { if (!PerformanceConfigManager.flags.realtimeBuildingMirrors) { f.grupo.remove(f.refl.mesh); f.refl.dispose(); f.refl = null; } else { f.refl.mesh.visible = false; f.refl.congelado = true; } } return; }
      const c = new R.T.Vector3(f.c[0], R.p.alturaTotal / 2, f.c[1]); R.g.localToWorld(c); const n = f.n.clone().transformDirection(R.g.matrixWorld);
      const naFrente = cp.clone().sub(c).dot(n) > 0, olhando = dir.dot(n) < 0.2;
      if (naFrente && olhando) { const r = refletorFace(R, f); if (r) { r.mesh.visible = true; r.longe = false; ativas.push(r); } } else if (f.refl) { f.refl.mesh.visible = false; f.refl.congelado = true; }
    });
    ativas.forEach((r) => { r.congelado = false; });
  }

  // ─────────────────────────── INTERIOR de um andar ───────────────────────────
  function subREG(P, tipo, x, y, z, ry, engine) {
    const d = OD.REG[tipo]; if (!d) return null; const m = d.modelos[d.padrao];
    return P.sub(x, y, z, { ry }, (Q) => { try { m.build(Q, { T: Q.T, K: Q.K, W: m.w, H: m.h, D: m.d, obj: { tipo, modelo: d.padrao, id: 'pr_' + tipo }, m, cor: null, wf: false, engine, g: null, TAU }); } catch (e) { Q.cil(0.2, 0.2, 0.5, 0, 0.25, 0, Q.K.plastico(0xdddddd)); } });
  }
  function construirAndar(R, k, lod) {
    const { T, engine, p, G, W, D } = R, K = OD.kit(engine, false, 0), P = new OD.Pecas(T, K), det = lod === 'detalhe';
    const tipo = tipoAndar(p, k), h = altAndar(p, k), forro = forroDe(p, k), L = plantaDe(R.obj, p, G, k, W, D).split('\n'), sub = k < 0;
    const X = (i) => -W / 2 + (i + 0.5) * G.cx, Z = (j) => -D / 2 + (j + 0.5) * G.cz, ch = (i, j) => (L[j] && L[j][i]) || ' ';
    const ehP = (c) => c === '#' || c === '|' || c === '+';
    const M = { parede: sub ? K.pintado(0xa3a6a8) : K.pintado(0xeceae6), vidro: K.vidro(0xcfe3ee, 0.22), alu: K.metal(0xb9bec4, 0.35), inox: K.metal(0xc9cdd2, 0.25), mesa: K.madeira(0xe7e2d8, 'mdf'), preto: K.plastico(0x1d2125), tecido: K.tecido(0x3b4a5c), louca: K.brilho(0xf4f5f4), granito: K.brilho(0x2a2a2c), conc: K.pintado(0x9a9ea3), pvc: K.plastico(0xe8e6e1) };
    const ext = { nc: G.nc, nr: G.nr };
    /* piso e forro */
    const pisoMat = sub ? matRep(engine, 'epoxi', 128, 128, T_.epoxi, W / 3, D / 3) : k === 0 ? matRep(engine, 'granito', 128, 128, T_.granito, W / 1.2, D / 1.2, { roughness: 0.25, metalness: 0.1 }) : matRep(engine, 'carpete', 128, 128, T_.carpete, W / 2, D / 2, { roughness: 0.95 });
    P.plano(W - 0.25, D - 0.25, 0, 0.005, 0, pisoMat, { rx: -Math.PI / 2 });
    if (!sub) { P.plano(W - 0.25, D - 0.25, 0, forro, 0, matRep(engine, 'forro', 256, 256, T_.forro, W / 2.5, D / 2.5, { roughness: 0.9, emissiveIntensity: 0.85 }, T_.forroEm), { rx: Math.PI / 2 }); P.plano(16 * G.cx - 0.3, 13 * G.cz - 0.3, (X(G.i0) + X(G.i0 + 15)) / 2, 0.01, (Z(G.j0) + Z(G.j0 + 12)) / 2, matRep(engine, 'porcelanato', 128, 128, T_.porcelanato, 16 * G.cx / 0.9, 13 * G.cz / 0.9, { roughness: 0.4 }), { rx: -Math.PI / 2 }); }
    /* paredes: corridas horizontais e verticais de células '#'/'|' (parede no eixo das células, 20 cm; vidro 3 cm + perfis) */
    const segs = [], caixas = [];   /* [203ª] colisão do andar: segmentos (paredes, divisórias, portas de elevador) e caixas (pilares, equipamentos, carros) */
    const parede = (a, b, fixoC, eixo, c) => {
      const len = b - a, mid = (a + b) / 2; if (len < 0.05) return;
      segs.push(eixo === 'x' ? [a, fixoC, b, fixoC, c === '#' ? 0.1 : 0.03] : [fixoC, a, fixoC, b, c === '#' ? 0.1 : 0.03]);
      const dim = (t, hgt) => (eixo === 'x' ? [len, hgt, t] : [t, hgt, len]), pos = (y) => (eixo === 'x' ? [mid, y, fixoC] : [fixoC, y, mid]);
      if (c === '#') { const [w, hh, d] = dim(0.2, forro); const [x, y, z] = pos(forro / 2); P.caixa(w, hh, d, x, y, z, M.parede); return; }
      const [w, hh, d] = dim(0.03, forro - 0.1); const [x, y, z] = pos(forro / 2); P.caixa(w, hh, d, x, y, z, M.vidro);
      [0.04, forro - 0.04].forEach((yy) => { const [w2, h2, d2] = dim(0.06, 0.06); const [x2, y2, z2] = pos(yy); P.caixa(w2, h2, d2, x2, y2, z2, M.alu); });
      if (det) for (let s = a + 1.2; s < b - 0.3; s += 1.2) { const [w3, h3, d3] = eixo === 'x' ? [0.04, forro, 0.06] : [0.06, forro, 0.04]; const [x3, , z3] = eixo === 'x' ? [s, 0, fixoC] : [fixoC, 0, s]; P.caixa(w3, h3, d3, x3, forro / 2, z3, M.alu); }
    };
    for (let j = 0; j < ext.nr; j++) { let i = 0; while (i < ext.nc) { const c = ch(i, j); if (c !== '#' && c !== '|') { i++; continue; } let b = i; while (b + 1 < ext.nc && ch(b + 1, j) === c) b++; const e0 = ehP(ch(i - 1, j)) ? G.cx / 2 : 0, e1 = ehP(ch(b + 1, j)) ? G.cx / 2 : 0; if (b > i || e0 || e1) parede(X(i) - e0, X(b) + e1, Z(j), 'x', c); i = b + 1; } }
    for (let i = 0; i < ext.nc; i++) { let j = 0; while (j < ext.nr) { const c = ch(i, j); if (c !== '#' && c !== '|') { j++; continue; } let b = j; while (b + 1 < ext.nr && ch(i, b + 1) === c) b++; const e0 = ehP(ch(i, j - 1)) ? G.cz / 2 : 0, e1 = ehP(ch(i, b + 1)) ? G.cz / 2 : 0; if (b > j || e0 || e1) parede(Z(j) - e0, Z(b) + e1, X(i), 'z', c); j = b + 1; } }
    /* fixo encostado na parede de alvenaria mais próxima */
    const costas = (i, j) => { for (const [dx, dz, ry] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) if (ch(i + dx, j + dz) === '#') return { dx, dz, ry }; return { dx: 0, dz: -1, ry: 0 }; };
    const enc = (i, j, prof) => { const c = costas(i, j), o = (c.dx ? G.cx : G.cz) / 2 - prof / 2 - 0.1; return fixo(P, X(i) + c.dx * o, 0, Z(j) + c.dz * o, c.ry); };
    const cadeira = (x, z, ry) => { const f = fixo(P, x, 0, z, ry); f.caixa(0.5, 0.08, 0.48, 0, 0.47, 0, M.tecido); f.caixa(0.48, 0.55, 0.06, 0, 0.8, -0.24, M.tecido); f.cil(0.025, 0.025, 0.4, 0, 0.25, 0, M.inox, { seg: 6 }); f.cil(0.3, 0.3, 0.03, 0, 0.05, 0, M.preto, { seg: 10 }); };
    const ralos = [], tubos = [];   /* aparelhos sanitários → tubos de queda (ramais de esgoto no entreforro do andar de baixo) */
    let nElev = 0, nQ = 0; const portas = new Array(NCAB).fill(null), cancelas = [], vagasLivres = [];
    for (let j = 0; j < ext.nr; j++) for (let i = 0; i < ext.nc; i++) {
      const c = ch(i, j), x = X(i), z = Z(j);
      switch (c) {
        case '+': {
          const hor = ehP(ch(i - 1, j)) || ehP(ch(i + 1, j)), vidroV = ch(i - 1, j) === '|' || ch(i + 1, j) === '|' || ch(i, j - 1) === '|' || ch(i, j + 1) === '|', lw = hor ? G.cx : G.cz;
          if (forro > 2.25) P.caixa(hor ? lw : 0.2, forro - 2.2, hor ? 0.2 : lw, x, (forro + 2.2) / 2, z, vidroV ? M.alu : M.parede);
          if (det) [-1, 1].forEach((s) => P.caixa(hor ? 0.05 : 0.22, 2.2, hor ? 0.22 : 0.05, x + (hor ? s * (lw / 2 - 0.03) : 0), 1.1, z + (hor ? 0 : s * (lw / 2 - 0.03)), vidroV ? M.alu : K.madeira(0x6b4a2b)));
          break;
        }
        case 'S': {
          if (ch(i - 1, j) === 'S' || ch(i, j - 1) === 'S' || !det) break;   /* bloco 2 × 2: lances em "U" com patamar */
          const xa = x - G.cx / 2 + 0.15, xb = x + G.cx * 1.5 - 0.15, za = z - G.cz / 2 + 0.15, zb = z + G.cz * 1.5 - 0.15, zm = (za + zb) / 2, n = Math.max(6, Math.round(h / 2 / 0.175)), rise = h / 2 / n, run = (xb - xa - 1.0) / n;
          for (let s = 0; s < n; s++) { P.caixa(run, rise * (s + 1), zm - za - 0.05, xa + run * (s + 0.5), rise * (s + 1) / 2, (za + zm) / 2, M.conc); P.caixa(run, rise, zb - zm - 0.05, xb - 1.0 - run * (s + 0.5), h / 2 + rise * (s + 0.5), (zm + zb) / 2, M.conc); }
          P.caixa(1.0, 0.2, zb - za, xb - 0.5, h / 2 - 0.1, zm, M.conc); P.caixa(xb - xa - 1.0, 1.0, 0.1, xa + (xb - xa - 1.0) / 2, h / 2 + 0.5, zm, M.parede);
          P.tubo([[xa, 0.9, za + 0.05], [xb - 1.0, h / 2 + 0.9, za + 0.05]], 0.02, M.inox, { seg: 6 });
          break;
        }
        case 'E': {
          let a = i; while (ch(a - 1, j) === 'E') a--; if ((i - a) % 2 || ch(i, j - 1) === 'E') break;
          const idx = nElev++, bx = (X(i) + X(i + 1)) / 2, fz = ch(i, j + 2) === '.' || ch(i, j + 2) === '+' ? 1 : -1, zf = fz > 0 ? Z(j + 1) + G.cz / 2 : Z(j) - G.cz / 2, bw = 2 * G.cx, wl = (bw - 1.1) / 2;
          const pedra = matRep(engine, 'pedra', 128, 128, T_.pedra, 2, 2), serve = atende(p, idx, k), zw = zf - fz * 0.1;
          P.caixa(wl, forro, 0.2, bx - 0.55 - wl / 2, forro / 2, zw, pedra); P.caixa(wl, forro, 0.2, bx + 0.55 + wl / 2, forro / 2, zw, pedra); P.caixa(1.1, forro - 2.2, 0.2, bx, (forro + 2.2) / 2, zw, pedra);
          segs.push([bx - bw / 2, zw, bx - 0.55, zw, 0.1], [bx + 0.55, zw, bx + bw / 2, zw, 0.1], [bx - 0.55, zw, bx + 0.55, zw, 0.05, serve ? idx : -1]);
          /* [203ª] as 8 cabines têm portas de pavimento animadas; andar fora da zona da cabine = "parada cega" (pano de pedra, sem botoeira) */
          if (!serve) { P.caixa(1.1, 2.2, 0.2, bx, 1.1, zw, pedra); portas[idx] = null; break; }
          portas[idx] = [-1, 1].map((s) => P.sub(bx + s * 0.275, 0, zf - fz * 0.23, { parte: 'porta_elevador' }, (Q) => Q.caixa(0.56, 2.18, 0.03, 0, 1.09, 0, Q.K.metal(0xc9cdd2, 0.25))));
          P.caixa(1.24, 0.06, 0.05, bx, 2.23, zf + fz * 0.01, M.inox); [-1, 1].forEach((s) => P.caixa(0.06, 2.2, 0.05, bx + s * 0.6, 1.1, zf + fz * 0.01, M.inox));
          if (det) { P.caixa(0.12, 0.22, 0.02, bx + 0.85, 1.15, zf + fz * 0.01, M.inox); P.caixa(0.05, 0.05, 0.01, bx + 0.85, 1.2, zf + fz * 0.025, K.emissor(0xf8fafc, 0.8)); P.caixa(0.05, 0.05, 0.01, bx + 0.85, 1.1, zf + fz * 0.025, K.emissor(0xf8fafc, 0.8)); P.caixa(0.5, 0.08, 0.02, bx, 2.4, zf + fz * 0.01, K.emissor(idx % 2 ? 0x22c55e : 0xef4444, 0.9)); }
          break;
        }
        case 'Q': { const f = enc(i, j, 0.25), q = QUADROS[nQ++ % QUADROS.length]; f.caixa(0.8, 1.8, 0.25, 0, 1.1, 0, K.pintado(0xbfc4c9)); if (det) f.caixa(0.76, 1.74, 0.012, 0, 1.1, 0.131, texQuadro(K, q[0], q[1])); if (det) f.cil(0.03, 0.03, forro - 2.0, 0.25, (forro + 2.0) / 2, 0, M.inox, { seg: 6 }); break; }
        case 'B': { if (!det) break; const f = enc(i, j, 0.25); f.caixa(0.42, 0.55, 0.25, 0, 1.6, 0, K.pintado(0x6b7280)); f.caixa(0.3, 0.07, 0.01, 0, 1.78, 0.13, K.pintado(0xf97316)); f.cil(0.025, 0.025, forro - 1.9, 0.12, (forro + 1.9) / 2, 0, M.inox, { seg: 6 }); break; }
        case 'R': { const f = enc(i, j, 1.0); f.caixa(0.6, 2.0, 1.0, 0, 1.0, 0, M.preto); if (det) f.caixa(0.56, 1.92, 0.01, 0, 1.0, 0.505, K.textura('pr_rack', T_.rack, 128, 384, { emissive: 0xffffff, emissiveIntensity: 0.25 })); break; }
        case 'T': { if (!det) break; const f = enc(i, j, 0.12); f.caixa(0.45, 0.32, 0.12, 0, 1.6, 0, K.pintado(0xe5e7eb)); f.caixa(0.36, 0.05, 0.01, 0, 1.68, 0.061, K.pintado(0xfacc15)); break; }
        case 'V': { const f = enc(i, j, 0.6); f.caixa(0.38, 0.4, 0.55, 0, 0.2, 0.02, M.louca, { r: 0.12 }); if (det) { f.caixa(0.38, 0.03, 0.45, 0, 0.415, 0.06, K.plastico(0xf5f5f5)); f.caixa(0.12, 0.18, 0.03, 0, 1.0, -0.27, M.inox); [-1, 1].forEach((s) => f.caixa(0.03, 1.9, 1.25, s * 0.68, 1.05, 0.34, K.pintado(0x5b7c99))); } ralos.push([x, z]); break; }
        case 'U': { const f = enc(i, j, 0.35); f.caixa(0.36, 0.62, 0.32, 0, 0.88, 0, M.louca, { r: 0.1 }); if (det) { f.caixa(0.08, 0.12, 0.03, 0, 1.32, -0.15, M.inox); f.caixa(0.03, 0.8, 0.45, 0.45, 1.05, 0.08, K.pintado(0x5b7c99)); } ralos.push([x, z]); break; }
        case 'P': { const f = enc(i, j, 0.55); f.caixa(G.cx - 0.04, 0.04, 0.55, 0, 0.86, 0, M.granito); f.cil(0.2, 0.17, 0.12, 0, 0.8, 0.02, M.louca, { seg: 16 }); if (det) { f.cil(0.015, 0.015, 0.2, 0, 0.98, -0.18, M.inox, { seg: 6 }); f.caixa(0.02, 0.02, 0.12, 0, 1.07, -0.13, M.inox); f.caixa(G.cx - 0.12, 1.0, 0.01, 0, 1.55, -0.27, K.cromo()); } ralos.push([x, z]); break; }
        case 'c': { const f = enc(i, j, 0.6), mdf = K.madeira(0xdcd6cc, 'mdf'); f.caixa(G.cx, 0.86, 0.6, 0, 0.43, 0, mdf); f.caixa(G.cx + 0.01, 0.03, 0.62, 0, 0.875, 0.01, M.granito); if (det) { if (i % 2 === 0) { f.caixa(0.5, 0.02, 0.4, 0, 0.885, 0.02, M.inox); f.cil(0.015, 0.015, 0.3, 0, 1.03, -0.2, M.inox, { seg: 6 }); ralos.push([x, z]); } else { f.caixa(0.5, 0.3, 0.38, 0, 1.05, 0, K.pintado(0x1f2937)); f.caixa(0.32, 0.2, 0.005, -0.06, 1.05, 0.192, K.tela()); } f.caixa(G.cx, 0.7, 0.35, 0, 1.85, -0.125, mdf); } break; }
        case 'F': { const f = enc(i, j, 0.55); f.caixa(1.0, 1.9, 0.55, 0, 0.95, 0, K.pintado(0xe5e7eb)); if (det) { f.caixa(0.8, 0.6, 0.01, 0, 1.4, 0.28, K.textura('pr_grelha', T_.grelha, 64, 64)); [-0.3, 0.3].forEach((dx) => f.cil(0.045, 0.045, forro - 1.9, dx, (forro + 1.9) / 2, -0.1, M.preto, { seg: 8 })); } break; }
        case 'D': {
          const fr = j % 3 === 1 ? Math.PI : 0, f = fixo(P, x, 0, z, fr);
          f.caixa(1.4, 0.03, 0.7, 0, 0.74, -0.3, M.mesa); f.caixa(1.4, 0.4, 0.03, 0, 0.95, -0.66, M.tecido); f.caixa(0.55, 0.33, 0.03, 0, 1.08, -0.5, K.tela());
          if (det) { [-0.68, 0.68].forEach((dx) => f.caixa(0.03, 0.72, 0.62, dx, 0.37, -0.3, M.inox)); f.cil(0.02, 0.02, 0.18, 0, 0.84, -0.53, M.preto, { seg: 6 }); f.caixa(0.44, 0.02, 0.14, 0, 0.765, -0.15, M.preto); cadeira(x + Math.sin(fr) * 0.35, z + Math.cos(fr) * 0.35, fr + Math.PI); }
          break;
        }
        case 'M': { P.caixa(G.cx + 0.01, 0.04, 1.2, x, 0.74, z, K.madeira(0x5a3a22)); if (ch(i - 1, j) !== 'M') P.caixa(0.12, 0.72, 0.6, x + 0.3, 0.36, z, M.inox); if (det) { cadeira(x, z - 0.85, 0); cadeira(x, z + 0.85, Math.PI); } break; }
        case 'L': { P.caixa(G.cx, 1.1, 0.75, x, 0.55, z, K.madeira(0x7c4a24)); P.caixa(G.cx + 0.01, 0.04, 0.8, x, 1.12, z, M.granito); break; }
        case 'G': { [-0.45, 0.45].forEach((dz) => P.caixa(1.2, 1.0, 0.22, x, 0.5, z + dz, M.inox)); if (det) { P.caixa(0.02, 0.8, 0.4, x, 0.9, z - 0.22, M.vidro); P.caixa(0.02, 0.8, 0.4, x, 0.9, z + 0.22, M.vidro); } break; }
        case 'r': { if (det && p.robos) subREG(P, 'robo-recepcionista', x, 0, z, Math.PI, engine); break; }
        case 'k': { P.caixa(1.4, 0.42, 0.8, x, 0.21, z, K.tecido(0x374151)); P.caixa(1.4, 0.45, 0.18, x, 0.62, z - 0.31, K.tecido(0x374151)); break; }
        case 'p': { P.cil(0.28, 0.22, 0.55, x, 0.275, z, K.pintado(0x57534e), { seg: 12 }); P.esfera(0.5, x, 1.05, z, K.planta(0x2f7d32), { seg: 10, segV: 8 }); break; }
        case 'I': { P.caixa(0.6, h, 0.6, x, h / 2, z, M.conc); P.caixa(0.62, 0.9, 0.62, x, 0.45, z, K.textura('pr_zebra', T_.zebra, 128, 32)); break; }
        case 'K': { if (ch(i, j - 1) === 'K' || ch(i - 1, j) === 'K') break; const vert = ch(i, j + 1) === 'K'; let n = 1; while (ch(i + (vert ? 0 : n), j + (vert ? n : 0)) === 'K') n++; const len = n * (vert ? G.cz : G.cx);
          P.caixa(0.32, 1.05, 0.32, x, 0.52, z - (vert ? G.cz / 2 : 0), K.pintado(0xf59e0b)); /* [204ª] haste articulada (abre para os carros que entram e saem) */
          const hk = P.sub(x - (vert ? 0 : G.cx / 2), 0.92, z - (vert ? G.cz / 2 : 0), { parte: 'cancela' }, (Q) => Q.caixa(vert ? 0.06 : len - 0.4, 0.08, vert ? len - 0.4 : 0.06, vert ? 0 : len / 2, 0, vert ? len / 2 : 0, K.textura('pr_haste', (g, w, hh) => { for (let a = 0; a < w; a += 32) { g.fillStyle = (a / 32) % 2 ? '#dc2626' : '#f8fafc'; g.fillRect(a, 0, 32, hh); } }, 256, 16)));
          hk.userData.cancela = { eixo: vert ? 'x' : 'z', s: vert ? -1 : 1 }; cancelas.push(hk);
          P.cil(0.05, 0.05, 2.3, x + 0.5, 1.15, z - (vert ? G.cz / 2 : 0) - 0.4, M.inox, { seg: 8 }); P.caixa(0.16, 0.14, 0.32, x + 0.5, 2.3, z - (vert ? G.cz / 2 : 0) - 0.4, K.pintado(0xe5e7eb));
          P.caixa(vert ? 1.6 : len, 0.012, vert ? len : 1.6, x + (vert ? 1.2 : len / 2 - G.cx / 2), 0.012, z + (vert ? len / 2 - G.cz / 2 : 1.2), K.plastico(0x111827)); break; }
        case 'X': { P.caixa(0.7, 0.45, 0.7, x, 0.225, z, M.conc); P.caixa(0.6, 0.03, 0.6, x, 0.46, z, K.pintado(0x4b5563)); P.cil(0.05, 0.05, h - 0.5, x + 0.4, h / 2 + 0.2, z, M.pvc, { seg: 8 }); break; }
        case 'Z': { P.caixa(G.cx, 0.3, 1.8, x, 0.15, z, K.pintado(0x374151)); [-0.45, 0.45].forEach((dz) => P.cilDeitado(0.38, G.cx, 'x', x, 0.75, z + dz, K.pintado(0x1e5aa8), { seg: 14 })); P.caixa(G.cx * 0.6, 0.7, 0.8, x, 1.55, z, K.pintado(0x1e5aa8)); if (ch(i - 1, j) !== 'Z') { P.caixa(0.5, 1.6, 0.3, x - 0.4, 0.8, z + 0.95, K.pintado(0xe5e7eb)); P.cil(0.15, 0.15, h - 1.2, x, h / 2 + 0.6, z - 0.45, K.plastico(0x1f2937), { seg: 10 }); } break; }
        case 'b': { P.caixa(1.0, 0.2, 0.5, x, 0.1, z, M.conc); P.cilDeitado(0.16, 0.5, 'x', x - 0.15, 0.4, z, K.pintado(0x2563eb)); P.cil(0.2, 0.2, 0.18, x + 0.25, 0.4, z, K.pintado(0x2563eb)); P.cil(0.07, 0.07, h - 0.55, x + 0.25, (h + 0.5) / 2, z, K.pintado(0x1e3a8a), { seg: 8 }); break; }
        case 'Y': { P.cil(0.68, 0.68, Math.min(2.4, h - 0.3), x, Math.min(2.4, h - 0.3) / 2, z, K.pintado(0x93c5fd), { seg: 18 }); break; }
        case 'W': { P.caixa(1.4, 0.04, 1.4, x, 0.02, z, K.textura('pr_grelha', T_.grelha, 64, 64)); P.caixa(0.6, 0.9, 0.25, x + 0.9, 1.2, z - 0.6, K.pintado(0xe5e7eb)); P.cil(0.06, 0.06, h - 0.1, x - 0.3, h / 2, z, M.pvc, { seg: 8 }); break; }
        case 'J': { P.caixa(G.cx, 1.6, 1.2, x, 0.8, z, K.pintado(0xeab308)); if (ch(i - 1, j) !== 'J') P.cil(0.1, 0.1, h - 1.6, x, 1.6 + (h - 1.6) / 2, z - 0.4, K.metal(0x6b7280), { seg: 8 }); break; }
        case 't': { P.caixa(1.2, 1.6, 1.0, x, 0.8, z, K.pintado(0x6b7280)); for (let a = -2; a <= 2; a++) P.caixa(0.02, 1.2, 0.3, x + a * 0.22, 0.8, z + 0.65, K.pintado(0x6b7280)); break; }
        case 'u': { P.caixa(0.6, 1.9, 0.9, x, 0.95, z, M.preto); P.caixa(0.2, 0.12, 0.01, x, 1.6, z + 0.456, K.emissor(0x22c55e, 0.8)); break; }
        case 'H': { P.caixa(G.cx - 0.1, 1.9, 0.9, x, 0.95, z, K.pintado(0xd1d5db)); if (det) P.caixa(G.cx - 0.3, 0.8, 0.01, x, 1.3, z + 0.456, K.textura('pr_grelha', T_.grelha, 64, 64)); break; }
        case 'y': { [-0.2, 0.2].forEach((dx) => P.cil(0.15, 0.15, 1.4, x + dx, 0.7, z, K.pintado(0xdc2626), { seg: 12 })); break; }
        default: break;
      }
      if (c === 'o') tubos.push([x, z]);
      const ob = { I: [0.3, 0.3], Y: [0.62, 0.62], Z: [G.cx / 2, 0.9], J: [G.cx / 2, 0.6], t: [0.6, 0.5], u: [0.3, 0.45], L: [G.cx / 2, 0.4] }[c];   /* [203ª] obstáculos sólidos */
      if (ob) caixas.push([x, z, ob[0], ob[1]]);
    }
    /* vagas: linhas a cada 2,5 m em cada bloco de 3 fileiras 'v' e alguns carros estacionados */
    if (sub) {
      const linha = K.pintado(0xf4f4f0);
      for (let j = 0; j < ext.nr; j++) { let i = 0; while (i < ext.nc) { if (ch(i, j) !== 'v' && ch(i, j) !== 'I' || ch(i, j - 1) === 'v' || ch(i, j - 1) === 'I') { i++; continue; } let b = i; while (ch(b + 1, j) === 'v' || ch(b + 1, j) === 'I') b++; let dep = 1; while (ch(i, j + dep) === 'v' || ch(i, j + dep) === 'I') dep++;
        const xa = X(i) - G.cx / 2, xb = X(b) + G.cx / 2, d0 = Z(j) - G.cz / 2, dl = dep * G.cz;
        if (dep >= 2) { for (let xx = xa; xx <= xb + 1e-6; xx += 2.5) P.caixa(0.1, 0.01, dl, xx, 0.012, d0 + dl / 2, linha); for (let xx = xa; xx + 2.5 <= xb + 1e-6; xx += 2.5) { const s = hash(Math.round(xx * 10) + k * 97, j); const acima = ch(i, j - 1) === '.' || ch(i, j - 1) === 'K', abaixo = ch(i, j + dep) === '.' || ch(i, j + dep) === 'K';
          if (s >= 0.42 && (acima || abaixo) && xx + 2.5 <= xb - 0.2) vagasLivres.push({ x: xx + 1.25, z: d0 + dl / 2, fz: acima ? 1 : -1, za: acima ? d0 - G.cz : d0 + dl + G.cz, i: Math.round((xx + 1.25 + W / 2) / G.cx - 0.5) });   /* [204ª] vaga livre: centro, sentido de entrada e ponto no corredor */
          if (s < 0.42) { const cor = [0xe5e7eb, 0x111827, 0x9ca3af, 0x7f1d1d, 0x1e3a8a, 0xd1d5db][Math.floor(s * 14) % 6], cx2 = xx + 1.25, cz2 = d0 + dl / 2; P.caixa(1.75, 0.72, 4.1, cx2, 0.56, cz2, K.pintado(cor)); caixas.push([cx2, cz2, 0.9, 2.08]); P.caixa(1.5, 0.5, 2.0, cx2, 1.16, cz2 + (j % 10 < 3 ? -0.2 : 0.2), K.vidro(0x1f2937, 0.75)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, bb]) => P.cil(0.31, 0.31, 0.2, cx2 + a * 0.8, 0.31, cz2 + bb * 1.35, M.preto, { rz: Math.PI / 2, seg: 12 })); } } }
        i = b + 1; } }
      for (let j = 0; j < ext.nr; j++) for (let i = 0; i < ext.nc; i++) if (ch(i, j) === '.' && i % 4 === 0 && j % 10 === 4) P.caixa(1.2, 0.05, 0.12, X(i), h - 0.4, Z(j), K.emissor(0xf8fafc, 1.1));   /* calhas de LED da garagem */
    }
    /* sistemas no entreforro: fan coils tipo cassete (detalhe), ramais de esgoto até o tubo de queda mais próximo */
    if (det && !sub) for (let j = 1; j < ext.nr - 1; j += 4) for (let i = 1; i < ext.nc - 1; i += 4) { const c = ch(i, j); if (c === 'D' || c === '.' || c === 'M') { P.caixa(0.84, 0.05, 0.84, X(i), forro - 0.02, Z(j), K.textura('pr_cassete', (g, w, hh) => { g.fillStyle = '#f3f4f6'; g.fillRect(0, 0, w, hh); g.fillStyle = '#9ca3af'; [[0, 0, w, 10], [0, hh - 10, w, 10], [0, 0, 10, hh], [w - 10, 0, 10, hh]].forEach((r) => g.fillRect(...r)); g.strokeStyle = '#d1d5db'; g.strokeRect(20, 20, w - 40, hh - 40); }, 64, 64)); } }
    if (det && tubos.length) ralos.forEach(([x, z]) => { let best = null, bd = 1e9; tubos.forEach(([tx, tz]) => { const d2 = Math.abs(tx - x) + Math.abs(tz - z); if (d2 < bd) { bd = d2; best = [tx, tz]; } }); if (best && bd < 10) P.tubo([[x, -0.05, z], [x, -0.42, z], [best[0], -0.42, z], [best[0], -0.42, best[1]]], 0.05, M.pvc, { seg: 6 }); });
    /* robô de limpeza circulando no corredor em volta do núcleo */
    let robo = null;
    if (det && p.robos && !sub && OD.REG['robo-limpeza']) robo = { g: subREG(P, 'robo-limpeza', X(G.i0 - 1), 0, Z(G.j0 - 1), 0, engine), x0: X(G.i0 - 1), x1: X(G.i0 + 16), z0: Z(G.j0 - 1), z1: Z(G.j0 + 13), s: hash(k, 5) * 100 };
    const grp = new T.Group(); grp.position.y = nivel(p, k); grp.userData.parte = 'andar_' + k; P.finalizar(grp);
    grp.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = det; } });
    grp.userData.andar = { k, lod, tipo, portas, robo, forro, cancelas };
    (R.colis || (R.colis = new Map())).set(k, { segs, caixas, vagas: vagasLivres });   /* [203ª] a colisão do andar fica guardada mesmo depois de liberar a malha */
    return grp;
  }

  // ─────────────────────────── [203ª] ELEVADORES: 8 cabines pilotáveis, zoneamento e despacho ───────────────────────────
  /* Núcleo com 2 bancos de 4 cabines frente a frente (hall entre eles). Até 20 andares todas atendem todos os andares; acima disso o
   * prédio é zoneado como nas torres reais: cabines 1–4 = zona baixa (subsolos → andar do meio) e 5–8 = expressas (térreo + meio → último),
   * com o andar do meio servindo de transferência. A chamada no hall vai para a cabine que chega antes (estimativa pelo perfil de velocidade). */
  const NCAB = 8;
  const ESTADO = new Map();   /* id do prédio → { andares: [andar de cada cabine] } (sobrevive a refazer o objeto) */
  function zonaDe(p, c) {
    if (p.andares <= 20) return { nome: 'todos', de: -p.subsolos, ate: p.andares - 1 };
    const meio = Math.ceil(p.andares / 2);
    return c < 4 ? { nome: 'baixa', de: -p.subsolos, ate: meio, meio } : { nome: 'alta', de: meio, ate: p.andares - 1, meio };
  }
  function atende(p, c, k) {
    if (k < -p.subsolos || k > p.andares - 1) return false;
    const z = zonaDe(p, c); return (k >= z.de && k <= z.ate) || (z.nome === 'alta' && k === 0);
  }
  /** Andar atendido pela cabine c mais próximo de 'alvo'. */
  function andarAtendido(p, c, alvo) { if (atende(p, c, alvo)) return alvo; let best = 0, bd = 1e9; for (let k = -p.subsolos; k < p.andares; k++) if (atende(p, c, k) && Math.abs(k - alvo) < bd) { bd = Math.abs(k - alvo); best = k; } return best; }
  function proximoAtendido(p, c, base, dir) { for (let k = base + dir; k >= -p.subsolos && k <= p.andares - 1; k += dir) if (atende(p, c, k)) return k; return base; }
  /** Posição (local do prédio) da cabine c: banco norte (1–4, porta para +z) e banco sul (5–8, porta para −z). */
  function posCabine(R, c) {
    const { G, W, D } = R, X = (i) => -W / 2 + (i + 0.5) * G.cx, Z = (j) => -D / 2 + (j + 0.5) * G.cz, ci = c % 4, sul = c >= 4;
    const cx = (X(G.i0 + 4 + 2 * ci) + X(G.i0 + 5 + 2 * ci)) / 2, fz = sul ? -1 : 1, frente = sul ? Z(G.j0 + 6) - G.cz / 2 : Z(G.j0 + 2) + G.cz / 2;
    return { cx, fz, frente, cz: frente - fz * 0.95 };
  }
  /* [379ª] CAUSA MEDIDA na cidade com metrô (189 prédios): as 8 cabines de cada prédio eram construídas junto com a casca, mesmo a 1 km dali — 38 mil dos 53 mil nós da
     cena, percorridos várias vezes por quadro. E cada cabine tem um mostrador com textura própria: 270 das 288 vagas da pilha de texturas da malha única iam para
     mostradores que ninguém vê, e 2.660 peças da cidade ficavam de fora, uma chamada de desenho cada. Agora a conta das cabines (andar, viagem, portas) anda sempre, e a
     malha só existe com um andar à mostra ou com a câmera dentro do prédio. */
  function criarElevadores(R) {
    const { p } = R, est = ESTADO.get(R.obj.id) || {};
    R.elevs = [];
    for (let c = 0; c < NCAB; c++) {
      const pos = posCabine(R, c), ini = est.andares && est.andares[c] != null ? est.andares[c] : c === 0 && est.andar != null ? est.andar : 0, andar = andarAtendido(p, c, Math.round(cl(ini, -p.subsolos, p.andares - 1)));
      R.elevs.push({ c, cab: null, folhas: null, disp: null, visto: 0, cx: pos.cx, cz: pos.cz, fz: pos.fz, w: 2.1, d: 1.6, y: nivel(p, andar), andar, alvo: andar, fase: 'parado', portas: 1, levando: false, t: 0, fila: null });
    }
    R.elev = R.elevs[0];   /* compatibilidade: R.elev = cabine 1 */
  }
  function montarCabine(R, E) {
    const { T, engine } = R, K = OD.kit(engine, false, 0), c = E.c, P = new OD.Pecas(T, K);
    {
      const inox = K.metal(0xc9cdd2, 0.28), w = E.w, d = E.d, h = 2.5;
      P.caixa(w, 0.08, d, 0, 0.04, 0, K.pintado(0x3f3f46)); P.caixa(w, 0.06, d, 0, h, 0, K.pintado(0xe5e7eb)); P.caixa(w - 0.4, 0.02, d - 0.4, 0, h - 0.035, 0, K.emissor(0xfff7e6, 1.2));
      P.caixa(w, h, 0.04, 0, h / 2, -d / 2, inox); P.caixa(w - 0.4, 1.1, 0.01, 0, 1.45, -d / 2 + 0.03, K.cromo());
      [-1, 1].forEach((s) => { P.caixa(0.04, h, d, s * w / 2, h / 2, 0, inox); P.caixa(0.03, 0.04, d - 0.3, s * (w / 2 - 0.06), 0.9, 0, K.cromo()); });
      const lado = (w - 1.1) / 2; P.caixa(lado, h, 0.05, -(1.1 / 2 + lado / 2), h / 2, d / 2, inox); P.caixa(lado, h, 0.05, 1.1 / 2 + lado / 2, h / 2, d / 2, inox); P.caixa(1.1, h - 2.2, 0.05, 0, (h + 2.2) / 2, d / 2, inox);
      /* painel de comando (COP) com mostrador do andar e número da cabine */
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
      const disp = new T.Mesh(new T.PlaneGeometry(0.22, 0.11), new T.MeshBasicMaterial({ map: tex })); disp.position.set(0.85, 1.75, d / 2 - 0.035); disp.rotation.y = Math.PI;
      P.caixa(0.3, 0.9, 0.02, 0.85, 1.25, d / 2 - 0.03, K.metal(0x9ca3af, 0.25)); for (let b = 0; b < 6; b++) P.cil(0.018, 0.018, 0.01, 0.8 + (b % 2) * 0.1, 1.05 + Math.floor(b / 2) * 0.1, d / 2 - 0.042, K.emissor(0xfef3c7, 0.6), { rx: Math.PI / 2, seg: 10 });
      P.caixa(w + 0.2, 0.12, 0.12, 0, h + 0.4, 0, K.pintado(0x111827)); [-0.12, 0, 0.12].forEach((dx) => P.cil(0.008, 0.008, 8, dx, h + 4.4, 0, K.metal(0x6b7280), { seg: 4 }));   /* armação e cabos de tração */
      const folhas = [-1, 1].map((s) => P.sub(s * 0.275, 0, d / 2 + 0.04, { parte: 'porta_cabine' }, (Q) => Q.caixa(0.56, 2.15, 0.03, 0, 1.155, 0, Q.K.metal(0xc9cdd2, 0.25))));
      const cab = new T.Group(); P.finalizar(cab); cab.add(disp); cab.position.set(E.cx, E.y, E.cz); cab.rotation.y = E.fz > 0 ? 0 : Math.PI;
      cab.userData.parte = 'cabine_elevador'; cab.userData.cabine = c + 1; cab.traverse((m) => { m.userData.semAssar = true; if (m.isMesh) m.castShadow = false; }); R.g.add(cab);   /* anda: fora da malha única */
      E.cab = cab; E.folhas = folhas; E.disp = { cv, tex, mat: disp.material, txt: '' }; posarCabine(E); mostrador(R, E);
    }
  }
  function posarCabine(E) { if (!E.cab) return; E.cab.position.y = E.y; E.folhas.forEach((f, i) => { f.position.x = (i ? 1 : -1) * (0.275 + E.portas * 0.5); }); }
  function largarCabine(E) { if (!E.cab) return; if (E.cab.parent) E.cab.parent.remove(E.cab); E.cab.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); if (E.disp) { E.disp.tex.dispose(); E.disp.mat.dispose(); } E.cab = E.folhas = E.disp = null; }
  /** monta as cabines uma por quadro (a mais perto da câmera primeiro); 10 s sem andar à mostra, elas saem */
  function cuidarCabines(R, quer) {
    const ag = performance.now(); if (quer) { let m = null, md = Infinity; R.elevs.forEach((E) => { E.visto = ag; if (E.cab) return; const d = Math.hypot(R.loc.x - E.cx, R.loc.z - E.cz) + Math.abs(R.loc.y - E.y) * 0.5; if (d < md) { md = d; m = E; } }); if (m) montarCabine(R, m); return; }
    R.elevs.forEach((E) => { if (E.cab && ag - E.visto > 10000) largarCabine(E); });
  }
  function mostrador(R, E) {
    if (!E.disp) return;
    const a = E.fase === 'viajando' ? andarEm(R.p, E.y + 0.5) : E.andar, seta = E.fase === 'viajando' || E.fase === 'fechando' ? (E.alvo > E.andar ? '▲' : '▼') : '', txt = seta + ' ' + (a < 0 ? 'S' + -a : a === 0 ? 'T' : a);
    if (E.disp.txt === txt) return; E.disp.txt = txt; const g = E.disp.cv.getContext('2d'); g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#64748b'; g.font = 'bold 14px monospace'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(String(E.c + 1), 4, 3);
    g.fillStyle = '#fbbf24'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt.trim(), 68, 36); E.disp.tex.needsUpdate = true;
  }
  /** Perfil trapezoidal de velocidade (aceleração a, velocidade de cruzeiro v): distância percorrida até o instante t. */
  function perfil(t, d, v, a) {
    const ta = v / a;
    if (d < v * ta) { const tp = Math.sqrt(d / a); if (t < tp) return 0.5 * a * t * t; if (t < 2 * tp) return d - 0.5 * a * (2 * tp - t) * (2 * tp - t); return d; }
    const da = 0.5 * a * ta * ta, tc = (d - 2 * da) / v; if (t < ta) return 0.5 * a * t * t; if (t < ta + tc) return da + v * (t - ta); if (t < 2 * ta + tc) return d - 0.5 * a * (2 * ta + tc - t) * (2 * ta + tc - t); return d;
  }
  /** Tempo de viagem (s) de uma distância d com o perfil trapezoidal. */
  function tempoViagem(d, v, a) { if (d <= 0) return 0; const ta = v / a; return d < v * ta ? 2 * Math.sqrt(d / a) : 2 * ta + (d - v * ta) / v; }
  function camLocal(R) { const v = window.View3D, c = v && v._camera; if (!c) return null; return R.g.worldToLocal(new R.T.Vector3(c.x, c.y, c.z)); }
  function dentroDaCabine(R, E, l) { const eye = (window.View3D && View3D.EYE_HEIGHT) || 1.65; return Math.abs(l.x - E.cx) < E.w / 2 && Math.abs(l.z - E.cz) < E.d / 2 + 0.05 && Math.abs(l.y - eye - E.y) < 1.2; }
  /** Índice da cabine onde a câmera está (−1 = fora de todas). */
  function cabineDaCamera(R) { const l = camLocal(R); if (!l || !R.elevs) return -1; for (const E of R.elevs) if (dentroDaCabine(R, E, l)) return E.c; return -1; }
  /** Compatível com a 195ª: sem 'c', diz se a câmera está em alguma cabine. */
  function cameraNaCabine(R, c) { if (c == null) return cabineDaCamera(R) >= 0; const E = R.elevs && R.elevs[c], l = camLocal(R); return !!(E && l && dentroDaCabine(R, E, l)); }
  /** Manda a cabine ao andar 'alvo'. opc.cab: índice da cabine (padrão: a da câmera, senão a 1); opc.levarCamera: põe a câmera dentro antes de partir. */
  function irPara(R, alvo, opc) {
    opc = opc || {}; const p = R.p; if (!R.elevs) return false;
    let c = opc.cab; if (c == null) { const dc = cabineDaCamera(R); c = dc >= 0 ? dc : 0; }
    const E = R.elevs[c]; if (!E) return false; alvo = andarAtendido(p, c, Math.round(cl(+alvo || 0, -p.subsolos, p.andares - 1)));
    if (opc.levarCamera) entrarCabine(R, c);
    if (E.fase === 'viajando' || E.fase === 'fechando') { if (alvo !== E.alvo) E.fila = alvo; return true; }
    const st = ESTADO.get(R.obj.id) || {}; st.andares = R.elevs.map((e) => (e === E ? alvo : e.alvo)); ESTADO.set(R.obj.id, st);
    if (alvo === E.andar) { E.fase = 'abrindo'; return true; }
    E.alvo = alvo; E.y0 = E.y; E.y1 = nivel(p, alvo); E.dist = Math.abs(E.y1 - E.y0); E.fase = 'fechando'; E.t = 0; E.levando = cameraNaCabine(R, c);
    return true;
  }
  /** Custo (s) para a cabine c chegar ao andar k: parada no andar = imediato; parada = viagem + fechar portas; em viagem = termina a corrida e volta. */
  function custoChamada(R, c, k) {
    const p = R.p, E = R.elevs[c], a = 1.0; if (!atende(p, c, k)) return Infinity;
    if (E.andar === k && (E.fase === 'parado' || E.fase === 'abrindo')) return 0;
    if (E.fase === 'parado') return 1.2 + tempoViagem(Math.abs(nivel(p, k) - E.y), p.vElev, a);
    if (E.fila != null && E.fila !== k) return 1e6;
    if (E.alvo === k) return tempoViagem(Math.abs(E.y1 - E.y), p.vElev, a);
    return tempoViagem(Math.abs(nivel(p, E.alvo) - E.y), p.vElev, a) + 2.4 + 3 + 1.2 + tempoViagem(Math.abs(nivel(p, k) - nivel(p, E.alvo)), p.vElev, a);
  }
  /** Melhor cabine para atender o andar k (−1 se nenhuma atende). */
  function escolherCabine(R, k) { let best = -1, bc = Infinity; (R.elevs || []).forEach((E) => { const v = custoChamada(R, E.c, k); if (v < bc) { bc = v; best = E.c; } }); return best; }
  /** Chamada de pavimento (botão do hall): despacha a cabine que chega antes. Devolve o índice da cabine (−1 = nenhuma). */
  function chamar(R, k) {
    const c = escolherCabine(R, k); if (c < 0) return -1;
    const E = R.elevs[c]; R.chamada = { k, c, t: performance.now() };
    if (E.fase === 'viajando' || E.fase === 'fechando') { if (E.alvo !== k) E.fila = k; } else irPara(R, k, { cab: c });
    return c;
  }
  function entrarCabine(R, c) {
    const v = window.View3D, E = R.elevs && R.elevs[c || 0]; if (!v || !v._camera || !E) return;
    const w = R.g.localToWorld(new R.T.Vector3(E.cx, E.y + (v.EYE_HEIGHT || 1.65), E.cz - E.fz * 0.2)); v._camera.x = w.x; v._camera.y = w.y; v._camera.z = w.z;
    if (v._vel) v._vel.y = 0; v._grounded = true; E.levando = true;
  }
  function atualizarElevador(R, E, dt) {
    const p = R.p; if (E.fase === 'parado' && !E.levando) { if (E.cab) { posarCabine(E); mostrador(R, E); } return; }   /* [379ª] parada: nada a contar */
    if (E.fase === 'fechando') { E.portas = Math.max(0, E.portas - dt / 1.2); if (E.portas <= 0) { E.fase = 'viajando'; E.t = 0; E.levando = E.levando || cameraNaCabine(R, E.c); } }
    else if (E.fase === 'viajando') { E.t += dt; const s = perfil(E.t, E.dist, p.vElev, 1.0); E.y = E.y0 + Math.sign(E.y1 - E.y0) * s; if (s >= E.dist - 1e-4) { E.y = E.y1; E.andar = E.alvo; E.fase = 'abrindo'; } }
    else if (E.fase === 'abrindo') { E.portas = Math.min(1, E.portas + dt / 1.2); if (E.portas >= 1) { E.fase = 'parado'; if (E.fila != null && E.fila !== E.andar) { const f = E.fila; E.fila = null; irPara(R, f, { cab: E.c }); } else E.fila = null; } }
    posarCabine(E);
    const v = window.View3D;
    if (E.levando && v && v._camera) {
      const l = camLocal(R); const eye = v.EYE_HEIGHT || 1.65;
      if (!l || Math.abs(l.x - E.cx) > E.w / 2 + 0.3 || Math.abs(l.z - E.cz) > E.d / 2 + 0.6) E.levando = false;
      else if (E.fase !== 'parado') { const w = R.g.localToWorld(new R.T.Vector3(l.x, E.y + eye, l.z)); v._camera.y = w.y; if (v._vel) v._vel.y = 0; v._grounded = true; }
      if (E.fase === 'parado' && l && Math.abs(l.z - E.cz) > E.d / 2) E.levando = false;
    }
    mostrador(R, E);
  }

  // ─────────────────────────── [203ª] COLISÃO: paredes internas, fachada, portas de elevador, cabines e rampa ───────────────────────────
  /* View3D._resolveCollision só conhecia as paredes do mapa (dava para atravessar a fachada e as paredes dos andares). Agora, perto de uma
   * torre, o ponto é levado ao sistema local do prédio e empurrado (raio do jogador + meia espessura) para fora de: segmentos das paredes
   * '#' e divisórias '|' do andar (as portas '+' são vãos), fachada (vão da porta giratória no térreo; abertura da rampa no 1º subsolo),
   * portas de pavimento (abertas só com a cabine no andar e as folhas > 60 %), paredes da cabine e muros da rampa; e de caixas (pilares,
   * chillers, geradores, carros estacionados). Os segmentos de cada andar são gravados ao montar o andar e ficam em R.colis. */
  function geoRampa(R) {
    const { p, W, D } = R, xr = W / 2 + 2.7, z0 = D / 2 + 3, Ls = p.peSub / 0.2, zl = z0 - Ls, ze = zl - 4, zr = zl - 2;
    return { xr, z0, Ls, zl, ze, zr, zo0: cl(zr - 2.2, -D / 2, D / 2), zo1: cl(zr + 2.2, -D / 2, D / 2) };
  }
  /** Altura (local) do piso da rampa e da passagem até o 1º subsolo; null fora dela. */
  function rampaY(R, lx, lz) {
    const p = R.p; if (!p.subsolos) return null; const r = geoRampa(R);
    if (Math.abs(lx - r.xr) < 2.0 && lz <= r.z0 && lz >= r.ze) return lz >= r.zl ? -p.peSub * (r.z0 - lz) / r.Ls : -p.peSub;
    if (lx >= R.W / 2 - 0.2 && lx <= r.xr - 1.9 && lz > r.zo0 && lz < r.zo1) return -p.peSub;
    return null;
  }
  function segsFachada(R, k) {
    const { p, W, D } = R, w = W / 2, d = D / 2, out = [];
    if (k === 0) out.push([-w, d, -1.5, d, 0.05], [1.5, d, w, d, 0.05]); else out.push([-w, d, w, d, 0.05]);
    out.push([-w, -d, w, -d, 0.05], [-w, -d, -w, d, 0.05]);
    if (k === -1) { const r = geoRampa(R); out.push([w, -d, w, r.zo0, 0.15], [w, r.zo1, w, d, 0.15]); } else out.push([w, -d, w, d, k < 0 ? 0.15 : 0.05]);
    return out;
  }
  function empurrarSeg(pt, ax, az, bx, bz, r) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9; let t = ((pt.x - ax) * dx + (pt.z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = pt.x - (ax + t * dx), ez = pt.z - (az + t * dz), dd = Math.hypot(ex, ez);
    if (dd < r && dd > 1e-6) { pt.x += ex / dd * (r - dd); pt.z += ez / dd * (r - dd); return true; } return false;
  }
  function empurrarCaixa(pt, cx, cz, hx, hz, r) {
    const qx = cl(pt.x, cx - hx, cx + hx), qz = cl(pt.z, cz - hz, cz + hz), ex = pt.x - qx, ez = pt.z - qz, dd = Math.hypot(ex, ez);
    if (dd > 1e-6) { if (dd < r) { pt.x += ex / dd * (r - dd); pt.z += ez / dd * (r - dd); } return; }
    const px = hx + r - Math.abs(pt.x - cx), pz = hz + r - Math.abs(pt.z - cz); if (px < pz) pt.x += Math.sign(pt.x - cx || 1) * px; else pt.z += Math.sign(pt.z - cz || 1) * pz;
  }
  /** Resolve a colisão do ponto (mundo) contra o prédio R, com os pés em feetY (mundo). Modifica pt. */
  /** Os segmentos AB e CD se cruzam (interior)? */
  function cruza(ax, az, bx, bz, cx, cz, dx, dz) {
    const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
    const d1 = o(cx, cz, dx, dz, ax, az), d2 = o(cx, cz, dx, dz, bx, bz), d3 = o(ax, az, bx, bz, cx, cz), d4 = o(ax, az, bx, bz, dx, dz);
    return d1 * d2 < 0 && d3 * d4 < 0;
  }
  function colidirPredio(R, pt, feetY, raio, eye, prev) {
    if (R.obj._colapsando || (R.obj.estrutura && R.obj.estrutura.estado === 'DESTROYED')) return;
    const g = R.g, p = R.p, ry = g.rotation.y, c = Math.cos(ry), s = Math.sin(ry), wx = pt.x - g.position.x, wz = pt.z - g.position.z;
    const l = { x: wx * c - wz * s, z: wx * s + wz * c }; if (Math.abs(l.x) > R.W / 2 + 7 || Math.abs(l.z) > R.D / 2 + 7) return;
    const fy = feetY - g.position.y; if (fy >= p.topo - 0.05 || fy + eye <= nivel(p, -p.subsolos)) return;
    const x0 = l.x, z0 = l.z;
    const k0 = Math.max(-p.subsolos, andarEm(p, fy + 0.05)), k1 = Math.min(p.andares - 1, andarEm(p, fy + eye - 0.05));
    const segs = [], caixas = [];
    for (let k = k0; k <= k1; k++) {
      const top = nivel(p, k + 1); if (fy >= top - 1e-3) continue;
      segsFachada(R, k).forEach((sg) => segs.push(sg));
      const cc = R.colis && R.colis.get(k), dentro = Math.abs(l.x) < R.W / 2 && Math.abs(l.z) < R.D / 2;
      if (cc && dentro) {
        cc.segs.forEach((sg) => { if (sg[5] != null) { const E = sg[5] >= 0 && R.elevs && R.elevs[sg[5]]; if (E && E.andar === k && E.fase !== 'viajando' && E.portas > 0.6) return; } segs.push(sg); });
        cc.caixas.forEach((b) => caixas.push(b));
      }
    }
    /* paredes da cabine (acompanham a cabine) — a frente tem o vão da porta só com as folhas abertas */
    (R.elevs || []).forEach((E) => {
      if (fy + eye <= E.y || fy >= E.y + 2.5) return; const hw = E.w / 2, hd = E.d / 2, zb = E.cz - E.fz * hd, zf = E.cz + E.fz * hd;
      segs.push([E.cx - hw, zb, E.cx + hw, zb, 0.03], [E.cx - hw, E.cz - hd, E.cx - hw, E.cz + hd, 0.03], [E.cx + hw, E.cz - hd, E.cx + hw, E.cz + hd, 0.03]);
      if (E.portas > 0.6 && E.fase !== 'viajando') segs.push([E.cx - hw, zf, E.cx - 0.55, zf, 0.03], [E.cx + 0.55, zf, E.cx + hw, zf, 0.03]); else segs.push([E.cx - hw, zf, E.cx + hw, zf, 0.03]);
    });
    /* rampa: muros (com a abertura para a garagem no muro interno), parede do fim e as laterais da passagem até o prédio */
    if (p.subsolos && fy < 1.0 - 1e-3 && fy + eye > -p.peSub) {
      const r = geoRampa(R), xi = r.xr - 2.1, xo = r.xr + 2.1;
      segs.push([xi, r.ze, xi, r.zo0, 0.1], [xi, r.zo1, xi, r.z0, 0.1], [xo, r.ze, xo, r.z0, 0.1], [xi, r.ze, xo, r.ze, 0.1]);
      if (fy < -0.5) segs.push([R.W / 2, r.zo0, xi, r.zo0, 0.1], [R.W / 2, r.zo1, xi, r.zo1, 0.1]);
    }
    if (!segs.length && !caixas.length) return;
    /* passo grande (quadro lento) que atravessaria uma parede: o movimento é cancelado e só então vêm os empurrões */
    if (prev) { const px = prev.x - g.position.x, pz = prev.z - g.position.z, lpx = px * c - pz * s, lpz = px * s + pz * c; if (segs.some((sg) => cruza(lpx, lpz, l.x, l.z, sg[0], sg[1], sg[2], sg[3]))) { l.x = lpx; l.z = lpz; } }
    for (let it = 0; it < 3; it++) { segs.forEach((sg) => empurrarSeg(l, sg[0], sg[1], sg[2], sg[3], raio + sg[4])); caixas.forEach((b) => empurrarCaixa(l, b[0], b[1], b[2], b[3], raio)); }
    if (l.x === x0 && l.z === z0) return;
    pt.x = g.position.x + l.x * c + l.z * s; pt.z = g.position.z - l.x * s + l.z * c;
  }
  function ganchoColisao() {
    const V = window.View3D; if (!V || typeof V._resolveCollision !== 'function' || V._odPredioCol) return; V._odPredioCol = true; const orig = V._resolveCollision;
    V._resolveCollision = function (nx, nz, feetY) {
      const r = orig.apply(this, arguments), eng = this._engine; if (!eng || !eng._odPredios || !eng._odPredios.size || !r) return r;
      const raio = this.PLAYER_RADIUS || 0.32, eye = this.EYE_HEIGHT || 1.65, fy = feetY == null ? 0 : feetY;
      const prev = this._camera ? { x: this._camera.x, z: this._camera.z } : null;
      eng._odPredios.forEach((R) => { try { colidirPredio(R, r, fy, raio, eye, prev); } catch (e) { /* ignora */ } });
      return r;
    };
  }
  // ─────────────────────────── [204ª] GARAGEM para veículos: colisão e piso da rampa/1º subsolo ───────────────────────────
  /** Colisão/vagas do andar k mesmo sem a malha montada (monta em modo leve, guarda os dados e descarta a geometria). */
  function colisDe(R, k) {
    let c = R.colis && R.colis.get(k); if (c) return c;
    const g = construirAndar(R, k, 'leve'); g.traverse((x) => { if (x.geometry) x.geometry.dispose(); });
    return R.colis.get(k);
  }
  function runtimePorId(id) { const eng = window.View3D && View3D._engine; let R = null; if (eng && eng._odPredios) eng._odPredios.forEach((Q) => { if (Q.obj.id === id) R = Q; }); return R; }
  const paraLocal = (R, x, z) => { const g = R.g, ry = g.rotation.y, c = Math.cos(ry), s = Math.sin(ry), wx = x - g.position.x, wz = z - g.position.z; return { x: wx * c - wz * s, z: wx * s + wz * c }; };
  const paraMundo = (R, x, z) => { const g = R.g, ry = g.rotation.y, c = Math.cos(ry), s = Math.sin(ry); return { x: g.position.x + x * c + z * s, z: g.position.z - x * s + z * c }; };
  /** Segmentos e caixas que barram um veículo abaixo do térreo (garagem do 1º subsolo + rampa). */
  function obstaculosGaragem(R) {
    if (R._obsGar) return R._obsGar; const r = geoRampa(R), c = colisDe(R, -1), xi = r.xr - 2.1, xo = r.xr + 2.1;
    const segs = segsFachada(R, -1).concat(c ? c.segs.filter((sg) => sg[5] == null) : [], [[xi, r.ze, xi, r.zo0, 0.1], [xi, r.zo1, xi, r.z0, 0.1], [xo, r.ze, xo, r.z0, 0.1], [xi, r.ze, xo, r.ze, 0.1], [R.W / 2, r.zo0, xi, r.zo0, 0.1], [R.W / 2, r.zo1, xi, r.zo1, 0.1]]);
    return (R._obsGar = { segs, caixas: c ? c.caixas : [] });
  }
  /** O segmento AB (já no referencial do carro) toca o retângulo |x| ≤ hx, |z| ≤ hz? (Liang–Barsky) */
  function segNoRet(ax, az, bx, bz, hx, hz) {
    let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
    const clip = (p, q) => { if (Math.abs(p) < 1e-12) return q >= 0; const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
    return clip(-dx, ax + hx) && clip(dx, hx - ax) && clip(-dz, az + hz) && clip(dz, hz - az) && t0 <= t1;
  }
  /** Colisão de um veículo com a torre 'r'. pose = { x, z, ang, L, W } (mundo). 'normal' = use os colisores da casca (veículo no nível
   *  da rua); true/false = bateu/livre. O carro é um retângulo (não só pontos): um passo rápido não "pula" a parede. Também barra a
   *  cancela da rua fechada. */
  function colisaoCarro(r, pts, base, pose) {
    const R = runtimePorId(r.id); if (!R || !R.p.subsolos || R.obj._colapsando) return 'normal';
    const lb = base - R.g.position.y, rg = geoRampa(R), zc = rg.z0 + 1.6;
    if (!pose) { const c0 = pts.reduce((a, q) => ({ x: a.x + q[0] / pts.length, z: a.z + q[1] / pts.length }), { x: 0, z: 0 }); pose = { x: c0.x, z: c0.z, ang: 0, L: 4.2, W: 1.8 }; }
    const l = paraLocal(R, pose.x, pose.z), aL = pose.ang + R.g.rotation.y, ca = Math.cos(aL), sa = Math.sin(aL), hx = pose.L / 2, hz = pose.W / 2;
    const noCarro = (x, z) => { const dx = x - l.x, dz = z - l.z; return [dx * ca + dz * sa, -dx * sa + dz * ca]; };
    const bateSeg = (sg) => { const a = noCarro(sg[0], sg[1]), b = noCarro(sg[2], sg[3]), e = sg[4] + 0.05; return segNoRet(a[0], a[1], b[0], b[1], hx + e, hz + e); };
    if ((R.cancelaAb || 0) < 0.6 && lb > -1.2 && lb < 1.5 && bateSeg([rg.xr - 1.7, zc, rg.xr + 2.3, zc, 0.05])) return true;   /* haste da cancela abaixada */
    if (lb > -0.3) return 'normal';
    const O = obstaculosGaragem(R);
    for (const sg of O.segs) if (bateSeg(sg)) return true;
    for (const b of O.caixas) {   /* SAT: retângulo do carro × caixa alinhada */
      const cx = [b[0] - b[2], b[0] + b[2]], cz = [b[1] - b[3], b[1] + b[3]], cs = [[cx[0], cz[0]], [cx[1], cz[0]], [cx[1], cz[1]], [cx[0], cz[1]]].map(([x, z]) => noCarro(x, z));
      if (Math.min(...cs.map((q) => q[0])) > hx || Math.max(...cs.map((q) => q[0])) < -hx || Math.min(...cs.map((q) => q[1])) > hz || Math.max(...cs.map((q) => q[1])) < -hz) continue;
      const cc = [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]].map(([u, v]) => [l.x + u * ca - v * sa, l.z + u * sa + v * ca]);
      if (Math.min(...cc.map((q) => q[0])) > cx[1] || Math.max(...cc.map((q) => q[0])) < cx[0] || Math.min(...cc.map((q) => q[1])) > cz[1] || Math.max(...cc.map((q) => q[1])) < cz[0]) continue;
      return true;
    }
    return false;
  }
  /** Piso (y do mundo) e arfagem de um veículo na rampa ou na garagem do 1º subsolo; null fora delas. elev = elevação atual do veículo. */
  function pisoCarro(x, z, elev, ang, L) {
    const eng = window.View3D && View3D._engine; if (!eng || !eng._odPredios) return null; let out = null;
    eng._odPredios.forEach((R) => {
      if (out || !R.p.subsolos || R.obj._colapsando) return;
      const yEm = (wx, wz) => { const l = paraLocal(R, wx, wz), yr = rampaY(R, l.x, l.z); if (yr != null) return yr; if (Math.abs(l.x) < R.W / 2 && Math.abs(l.z) < R.D / 2 && elev - R.g.position.y < -0.5) return -R.p.peSub; return null; };
      const yc = yEm(x, z); if (yc == null) return;
      const cs = Math.cos(ang || 0), sn = Math.sin(ang || 0), h = (L || 4.2) / 2, yf = yEm(x + cs * h, z + sn * h), yt = yEm(x - cs * h, z - sn * h);
      out = { y: R.g.position.y + yc, pitch: yf != null && yt != null ? Math.atan2(yf - yt, 2 * h) : 0, R };
    });
    return out;
  }

  // ─────────────────────────── por quadro: LOD dos andares, fachada, espelhos, elevador, robôs ───────────────────────────
  let _quadro = 0;
  const naCena = (o, cena) => { let x = o; while (x) { if (x === cena) return true; x = x.parent; } return false; };
  function garantirAndar(R, k, lod) {
    const ch = k + '|' + lod; let e = R.andares.get(ch);
    if (!e) { if (R._montados >= 1) return null; R._montados++; const t0 = performance.now(), g = construirAndar(R, k, lod); R.g.add(g); e = { g, k, lod, ms: Math.round(performance.now() - t0) }; R.andares.set(ch, e); R.ultimoMs = e.ms; }
    e.ultimo = performance.now(); return e;
  }
  function liberarAndar(R, ch) { const e = R.andares.get(ch); if (!e) return; R.g.remove(e.g); e.g.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); R.andares.delete(ch); }
  function andarVisivel(R, k, fr) { const b = new R.T.Box3(new R.T.Vector3(-R.W / 2, nivel(R.p, k), -R.D / 2), new R.T.Vector3(R.W / 2, nivel(R.p, k + 1), R.D / 2)); b.applyMatrix4(R.g.matrixWorld); return fr.intersectsBox(b); }
  function descartar(R) {
    [...R.andares.keys()].forEach((ch) => liberarAndar(R, ch));
    R.faces.forEach((f) => { f.meshes.forEach((m) => m.geometry.dispose()); if (f.refl) f.refl.dispose(); });
    Object.values(R.mat || {}).forEach((m) => m.dispose());
    (R.elevs || []).forEach(largarCabine);
    (R.luzes || []).forEach((l) => { if (l.parent) l.parent.remove(l); });
    if (R.mascara) { R.mascara.geometry.dispose(); R.mascara.material.dispose(); }
  }
  function quadroPredios(dt, view, eng) {
    if (!eng || !eng._odPredios || !eng._odPredios.size) { hud(null); return; }
    _quadro++; dt = Math.min(dt || 0.016, 0.1); const cam = eng.camera3, T = eng.THREE; if (!cam) return;
    const F = PerformanceConfigManager.flags, cp = new T.Vector3(), dir = new T.Vector3(); cam.getWorldPosition(cp); cam.getWorldDirection(dir);
    const fr = new T.Frustum(); fr.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const vivos = []; eng._odPredios.forEach((R) => { if (!naCena(R.g, eng.scene)) { descartar(R); eng._odPredios.delete(R); } else vivos.push(R); });
    let perto = null, noite = noiteAgora(), dentroDe = null; const alcSub = Math.max(60, eng._renderDistance ? +eng._renderDistance() || 150 : 150);
    vivos.forEach((R) => {
      const l = R.g.worldToLocal(cp.clone()); R.loc = l; const p = R.p;   /* [379ª] aqui eram refeitas as matrizes de TODAS as peças de todos os prédios, a cada quadro (15 ms na cidade com metrô); ver o fim do laço */
      const dx = Math.max(0, Math.abs(l.x) - R.W / 2), dz = Math.max(0, Math.abs(l.z) - R.D / 2), dy = l.y > p.alturaTotal ? l.y - p.alturaTotal : 0;
      R.dist = Math.hypot(dx, dz, dy); R.dentro = dx === 0 && dz === 0 && l.y > nivel(p, -p.subsolos) - 0.3 && l.y < p.topo + 0.2;
      if (!perto || R.dist < perto.dist) perto = R; if (R.dentro) dentroDe = R;
    });
    vivos.forEach((R) => {
      if (R.obj._colapsando) { [...R.andares.keys()].forEach((ch) => liberarAndar(R, ch)); montarFaces(R, null); espelhos(R, false, cp, dir); R.g.updateMatrixWorld(true); return; }   /* [197ª] desabando: só a casca anima (DestructionEngine) */
      const p = R.p; R._montados = 0; R.elevs.forEach((E2) => atualizarElevador(R, E2, dt));
      const E = R.elevs.find((E2) => E2.levando) || null, viajandoComCamera = E && (E.fase === 'viajando' || E.fase === 'fechando' && E.portas < 0.2);
      if (R.subsolo) R.subsolo.visible = (R.loc.y < 0.3 && R.dist < alcSub) || (R.dentro && R.loc.y < 2) || !!(E && E.y < 0);   /* [379ª] debaixo do chão, só o dos prédios dentro da distância de desenho (no metrô eram os 189 da cidade) */
      const desejo = new Map(); let banda = null; R.ativo = null;
      if (F.interiorLODLevel >= 1 && !viajandoComCamera) {
        if (R.dentro) { const k = Math.round(cl(andarEm(p, R.loc.y - 1.0), -p.subsolos, p.andares - 1)); desejo.set(k, 'detalhe'); R.ativo = k; if (k >= 0) banda = [nivel(p, k), nivel(p, k + 1)]; }
        else if (F.renderThroughWindows && F.interiorLODLevel >= 2 && R.dist < F.distanciaJanelas) {
          const kc = Math.round(cl(andarEm(p, R.loc.y), 0, p.andares - 1)), ks = [];
          for (let k = kc - 1; k <= kc + 1; k++) if (k >= 0 && k < p.andares && andarVisivel(R, k, fr)) ks.push(k);
          ks.forEach((k) => desejo.set(k, 'leve')); if (ks.length) banda = [nivel(p, Math.min(...ks)), nivel(p, Math.max(...ks) + 1)];
        }
      }
      desejo.forEach((lod, k) => garantirAndar(R, k, lod)); cuidarCabines(R, desejo.size > 0 || R.dentro || !!E);
      const agora = performance.now();
      R.andares.forEach((e, ch) => { const quer = desejo.get(e.k); if (quer === e.lod) return; if (quer && R.andares.has(e.k + '|' + quer)) { liberarAndar(R, ch); return; } if (!quer && (viajandoComCamera || agora - e.ultimo > 1500)) liberarAndar(R, ch); });
      const carregada = banda && [...desejo.entries()].every(([k, lod]) => R.andares.has(k + '|' + lod));
      montarFaces(R, carregada ? banda : (R.banda && banda ? R.banda : null));
      aplicarNoite(R, noite);
      espelhos(R, R === perto && F.realtimeBuildingMirrors && !R.banda && R.dist < F.distanciaEspelhos, cp, dir);
      /* [203ª] portas de pavimento das 8 cabines (abrem só no andar onde a cabine está) e robô de limpeza */
      R.andares.forEach((e) => {
        const a = e.g.userData.andar; if (!a) return;
        if (a.portas) a.portas.forEach((par, c) => { if (!par) return; const Ec = R.elevs[c], ab = Ec && Ec.andar === e.k && Ec.fase !== 'viajando' ? Ec.portas : 0; par.forEach((f, i) => { if (f.userData.x0 == null) f.userData.x0 = f.position.x; f.position.x = f.userData.x0 + (i ? 1 : -1) * ab * 0.5; }); });
        if (a.robo && a.robo.g) { const r = a.robo, w = r.x1 - r.x0, d = r.z1 - r.z0, per = 2 * (w + d); r.s = (r.s + dt * 0.35) % per; let s = r.s, x, z, ang; if (s < w) { x = r.x0 + s; z = r.z0; ang = Math.PI / 2; } else if ((s -= w) < d) { x = r.x1; z = r.z0 + s; ang = 0; } else if ((s -= d) < w) { x = r.x1 - s; z = r.z1; ang = -Math.PI / 2; } else { s -= w; x = r.x0; z = r.z1 - s; ang = Math.PI; } r.g.position.x = x; r.g.position.z = z; r.g.rotation.y = ang; }
      });
      /* 2 luzes de preenchimento no andar visitado (criadas uma vez por prédio: nº de luzes constante, sem recompilar shaders) */
      if (R.ativo != null && R.andares.has(R.ativo + '|detalhe')) {
        if (!R.luzes) { R.luzes = [-1, 1].map(() => { const l = new T.PointLight(0xfff4e5, 0, 30, 1.2); l.userData.semPick = true; R.g.add(l); return l; }); }
        const y = nivel(p, R.ativo) + forroDe(p, R.ativo) - 0.3; R.luzes.forEach((l, i) => { l.position.set((i ? 1 : -1) * R.W / 4, y, 0); l.intensity = noite ? 2.2 : 1.4; });
      } else if (R.luzes) R.luzes.forEach((l) => { l.intensity = 0; });
      /* [379ª] o corte por bloco congela o prédio que está longe ou fora da vista (o three.js não desce nele): só nesse caso, e só se algo entrou, saiu ou se mexe
         nele, as matrizes são refeitas aqui (senão a peça nova apareceria na origem do mapa) */
      if (!R.g.matrixWorldAutoUpdate && (R.g.__v372 !== R._v379 || R.andares.size || E)) R.g.updateMatrixWorld(true); R._v379 = R.g.__v372;
    });
    if (dentroDe && view && view._running !== false) {
      const R = dentroDe, k = R.ativo, ci = cabineDaCamera(R), E = ci >= 0 ? R.elevs[ci] : (R.chamada && performance.now() - R.chamada.t < 60000 ? R.elevs[R.chamada.c] : null);
      const zona = (c) => { const z = zonaDe(R.p, c); return z.nome === 'todos' ? '' : z.nome === 'baixa' ? ' (zona baixa ' + rotAndar(z.de) + '–' + rotAndar(z.ate) + ')' : ' (expressa T, ' + rotAndar(z.de) + '–' + rotAndar(z.ate) + ')'; };
      const pos = (E2) => rotAndar(E2.fase === 'viajando' ? andarEm(R.p, E2.y + 0.5) : E2.andar) + (E2.fase === 'viajando' ? ' → ' + rotAndar(E2.alvo) : '');
      const el = E ? (ci >= 0 ? ' · 🛗 na cabine ' + (ci + 1) + zona(ci) + ': ' + pos(E) : ' · 🛎️ chamada → cabine ' + (E.c + 1) + ': ' + pos(E)) : ' · 🛗 8 cabines';
      hud('🏢 ' + (R.obj.nome || 'Prédio') + ' · ' + (k == null ? 'no elevador' : rotAndar(k) + ' — ' + ROT_TIPO[tipoAndar(R.p, k)]) + el + ' · PageUp/PageDown/Home/End');
    }
    else hud(null);
  }
  let _hud = null;
  function hud(txt) {
    if (!txt) { if (_hud) _hud.style.display = 'none'; return; }
    if (!_hud) { _hud = document.createElement('div'); _hud.id = 'od-predio-hud'; _hud.style.cssText = 'position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:9000;background:rgba(15,23,42,.84);color:#e2e8f0;font:12px system-ui,Arial;padding:6px 12px;border-radius:8px;pointer-events:none;max-width:90vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'; document.body.appendChild(_hud); }
    _hud.style.display = 'block'; if (_hud.textContent !== txt) _hud.textContent = txt;
  }
  /* teclado: dentro do prédio, PageUp/PageDown sobem/descem 1 andar (dentro da cabine) ou chamam a cabine (no hall); Home = térreo; End = último */
  window.addEventListener('keydown', (e) => {
    if (!['PageUp', 'PageDown', 'Home', 'End'].includes(e.code)) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    const eng = window.View3D && View3D._engine; if (!eng || !eng._odPredios) return;
    let R = null; eng._odPredios.forEach((Q) => { if (Q.dentro) R = Q; }); if (!R || !R.elevs) return;
    e.preventDefault(); const c = cabineDaCamera(R);
    if (c < 0) { if (R.ativo != null) chamar(R, R.ativo); return; }   /* [203ª] no hall: chamada de pavimento com despacho */
    const E = R.elevs[c], base = E.fase === 'parado' || E.fase === 'abrindo' ? E.andar : E.alvo;
    irPara(R, e.code === 'PageUp' ? proximoAtendido(R.p, c, base, 1) : e.code === 'PageDown' ? proximoAtendido(R.p, c, base, -1) : e.code === 'Home' ? 0 : zonaDe(R.p, c).ate, { cab: c });
  }, true);
  /* o jogador anda sobre as lajes (e sobre a cabine que leva a câmera) */
  function pisoPredio(R, x, z, lim) {
    const g = R.g, ry = g.rotation.y, c = Math.cos(ry), s = Math.sin(ry), wx = x - g.position.x, wz = z - g.position.z;
    const lx = wx * c - wz * s, lz = wx * s + wz * c; if (Math.abs(lx) > R.W / 2 || Math.abs(lz) > R.D / 2) return null;
    const p = R.p, y0 = g.position.y; if (lim == null) return y0 + p.topo; const ll = lim - y0;
    if (ll < nivel(p, -p.subsolos) - 0.01) return null;
    const E = (R.elevs || []).find((E2) => E2.levando && Math.abs(lx - E2.cx) < E2.w / 2 + 0.05 && Math.abs(lz - E2.cz) < E2.d / 2 + 0.05); if (E) return y0 + E.y;
    let k = andarEm(p, ll); while (k > -p.subsolos && nivel(p, k) > ll + 1e-6) k--; return y0 + nivel(p, k);
  }
  function pisoRampa(R, x, z) {
    if (R.obj._colapsando) return null; const g = R.g, ry = g.rotation.y, c = Math.cos(ry), s = Math.sin(ry), wx = x - g.position.x, wz = z - g.position.z;
    const y = rampaY(R, wx * c - wz * s, wx * s + wz * c); return y == null ? null : g.position.y + y;
  }
  function ganchoPiso() {
    const M = window.Mapping; if (!M || !M.alturaDoPiso || M._odPredioPiso) return; M._odPredioPiso = true; const orig = M.alturaDoPiso;
    M.alturaDoPiso = function (map, x, z, opc) {
      const r = orig.apply(this, arguments), eng = window.View3D && View3D._engine; if (!eng || !eng._odPredios || !eng._odPredios.size) return r;
      const lim = opc && opc.limite; let melhor = null, rampa = null;
      eng._odPredios.forEach((R) => { const v = pisoPredio(R, x, z, lim); if (v != null && (melhor == null || v > melhor)) melhor = v; const rv = pisoRampa(R, x, z); if (rv != null) rampa = rv; });
      if (rampa != null && (lim == null || rampa <= lim + 0.05)) return rampa;   /* [203ª] na rampa da garagem o piso é a rampa (o chão do mundo tem um "furo" ali) */
      if (melhor == null) return r; return lim != null && r > lim ? melhor : Math.max(r, melhor);
    };
  }

  /** [203ª] "Furo" no chão do mundo sobre a rampa: o chão do app é desenhado primeiro e não grava profundidade, então tudo o que está
   *  enterrado apareceria através dele. Uma moldura invisível (só profundidade, colorWrite = false) cobre ±30 m em volta do canal da rampa
   *  (fora a projeção do prédio): o que está abaixo dela some, e só pelo canal aberto se vê a rampa descendo. */
  function mascaraRampa(R) {
    const { T, p, W, D } = R; if (!p.subsolos) return; const r = geoRampa(R), M = 30;
    const xs = [-W / 2 - M, -W / 2, W / 2, r.xr - 2.1, r.xr + 2.1, r.xr + 2.1 + M], zs = [r.ze - M, -D / 2, r.ze, D / 2, r.z0, r.z0 + M].sort((a, b) => a - b);
    const pos = [];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const xa = xs[i], xb = xs[i + 1], za = zs[j], zb = zs[j + 1], mx = (xa + xb) / 2, mz = (za + zb) / 2; if (xb - xa < 1e-3 || zb - za < 1e-3) continue;
      if (Math.abs(mx) < W / 2 && Math.abs(mz) < D / 2) continue;                                  /* prédio */
      if (Math.abs(mx - r.xr) < 2.1 && mz > r.ze && mz < r.z0) continue;                           /* canal da rampa */
      pos.push(xa, 0, za, xa, 0, zb, xb, 0, zb, xa, 0, za, xb, 0, zb, xb, 0, za);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: true })); m.position.y = 0.004; m.renderOrder = -1500; m.raycast = () => {};
    m.userData.parte = 'mascara_rampa'; m.userData.semPick = true; m.castShadow = false; m.receiveShadow = false; R.g.add(m); R.mascara = m;
  }
  // ─────────────────────────── depois de montar a casca: runtime do prédio ───────────────────────────
  function depois(g, c) {
    const eng = c.engine; if (c.wf) return; eng._odPredios = eng._odPredios || new Set();
    eng._odPredios.forEach((Q) => { if (Q.obj.id === c.obj.id || Q.g === g) { descartar(Q); eng._odPredios.delete(Q); } });
    const p = params(c.obj), R = { obj: c.obj, g, T: c.T, engine: eng, p, G: grade(c.W, c.D), W: c.W, D: c.D, andares: new Map(), faces: [], ativo: null, noite: null };
    R.subsolo = g.children.find((x) => x.userData && x.userData.parte === 'subsolo') || null; if (R.subsolo) R.subsolo.visible = false;
    /* [379ª] o subsolo aparece e some com a câmera e a cancela se mexe: fora da malha única (descer ao metrô e voltar tirava e punha o subsolo de 189 prédios nas
       células, e elas passavam 3 minutos sendo refeitas) */
    if (R.subsolo) R.subsolo.traverse((x) => { x.userData.semAssar = true; });
    R.cancelas = []; g.traverse((x) => { if (x.userData && x.userData.cancela) R.cancelas.push(x); }); R.cancelas.forEach((h) => h.traverse((x) => { x.userData.semAssar = true; }));   /* [204ª] cancela da rua (articulada) */
    criarFachada(R); criarElevadores(R); mascaraRampa(R); eng._odPredios.add(R); indexar(R); ganchoPiso(); ganchoColisao();
    /* com prédio na cena a neblina e o plano de corte vão até a "distância da cidade" (skyline visível de longe) */
    instalarDistanciaCidade(eng);
  }

  /** [197ª] Com edificações da cidade no mapa (torres — de pé ou desabadas —, hospital, quartel, ruas…), a neblina e o plano de corte vão até a
   *  "distância da cidade": antes só valia com torre de pé, e a cidade inteira sumia além de ~100 m quando a última torre desabava. */
  const TIPOS_CIDADE = new Set(['predio-comercial', 'hospital', 'quartel-bombeiros', 'delegacia-policia', 'posto-combustivel', 'via-urbana', 'ferrovia', 'estacao-ferroviaria', /* [206ª] */ 'predio-residencial', 'galpao-industrial', 'terreno', 'ete', /* [238ª] arranha-céus (peças e objeto único) vistos de longe */ 'edificio-modular', 'arranha-ceu-compacto']);
  const TIPOS_ENERGIA = /^(usina-.*|torre-transmissao|subestacao|megatorre)$/;   /* [232ª] */
  function instalarDistanciaCidade(eng) {
    if (!eng || eng._rdCidade) return;
    let cache = { t: 0, n: 0 };
    eng._rdCidade = () => { const agora = performance.now(); if (agora - cache.t > 1000) { const m = window.View3D && View3D._map, ob = (m && m.objects) || []; cache = { t: agora, n: (eng._odPredios ? eng._odPredios.size : 0) + ob.filter((o) => TIPOS_CIDADE.has(o.tipo) || /^(teatro|opera|torre-relogio|escola|igreja|templo|capela|cemiterio)-/.test(o.tipo || '')).length,   /* [233ª] teatros e ópera são vistos de longe; [237ª] torres do relógio, escolas, igrejas e cemitérios também */ e: ob.some((o) => TIPOS_ENERGIA.test(o.tipo || '')) }; } const F = PerformanceConfigManager.flags; return Math.max(cache.n ? +F.distanciaCidade || 0 : 0, cache.e ? +F.distanciaEnergia || 0 : 0); };
    setTimeout(() => { try { if (eng.setConfig && eng._config) eng.setConfig({}); } catch (e) { /* ignora */ } }, 0);
  }
  // ─────────────────────────── painel ───────────────────────────
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function runtimeDe(obj) { const eng = window.View3D && View3D._engine; let R = null; if (eng && eng._odPredios) eng._odPredios.forEach((Q) => { if (Q.obj.id === obj.id) R = Q; }); return R; }
  /** Estimativas de pré-projeto (ordem de grandeza) mostradas no painel. */
  function resumo(obj, p) {
    const W = +obj.largura || 45, D = +obj.profundidade || 45, A = W * D, bruta = A * p.andares, util = bruta * 0.72, pop = Math.round(util / 7), tr = Math.round(util / 25), kva = Math.round(bruta * 0.09), amp = Math.round(kva * 1000 / (Math.sqrt(3) * 380));
    const vagas = Math.round(A * 0.6 / 25) * p.subsolos, elev = Math.max(2, Math.round(bruta / 3000));
    return { A, bruta, pop, tr, chillers: Math.max(1, Math.ceil(tr / 1000)) + 1, kva, amp, busways: Math.max(1, Math.ceil(amp / 4000)), vagas, elev, altura: p.alturaTotal };
  }
  function painelExtra(obj) {
    const p = params(obj), r = resumo(obj, p), F = PerformanceConfigManager.flags, n = (v) => Math.round(v).toLocaleString('pt-BR');
    const tip = window.TipologiasUrbanas && TipologiasUrbanas.info(obj);
    const inp = (id, rot, v, ex) => '<label class="map-panel-field"><span>' + rot + '</span><input id="' + id + '" type="number" value="' + v + '" ' + (ex || '') + '></label>';
    const vidros = Object.keys(VIDROS).map((k) => '<option value="' + k + '"' + (k === p.vidro ? ' selected' : '') + '>' + VIDROS[k].rotulo + '</option>').join('');
    return '<div class="map-panel-section"><div class="map-panel-section-title">🏢 Prédio comercial (configurável)</div>'
      + (tip ? '<div style="font-size:11px;margin-bottom:4px"><b style="color:' + tip.cor + '">COMMERCIAL</b> — ' + esc(tip.rotulo) + ' · ' + esc(tip.energia) + '</div>' : '')
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' + inp('obj-pr-andares', 'Andares (com o térreo)', p.andares, 'min="1" max="120" step="1"') + inp('obj-pr-pe', 'Laje a laje (m)', p.pe, 'min="2.8" max="6" step="0.1"')
      + inp('obj-pr-terreo', 'Térreo / lobby (m)', p.terreo, 'min="2.8" max="9" step="0.1"') + inp('obj-pr-sub', 'Subsolos', p.subsolos, 'min="0" max="6" step="1"')
      + inp('obj-pr-tec', 'Andar técnico a cada', p.tecnicoCada, 'min="0" max="60" step="1"') + '<label class="map-panel-field"><span>Vidro</span><select id="obj-pr-vidro">' + vidros + '</select></label></div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-pr-heli"' + (p.heliponto ? ' checked' : '') + ' style="width:auto"> <span>Heliponto na cobertura</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-pr-robos"' + (p.robos ? ' checked' : '') + ' style="width:auto"> <span>Robôs de limpeza e de atendimento</span></label>'
      + '<button type="button" class="btn btn-primary btn-sm" id="obj-pr-aplicar">Aplicar</button>'
      + '<div style="font-size:11px;opacity:.8;margin-top:4px">Altura ' + r.altura.toFixed(1) + ' m · laje ' + n(r.A) + ' m² · área bruta ' + n(r.bruta) + ' m² · ~' + n(r.pop) + ' pessoas · ~' + n(r.tr) + ' TR (' + r.chillers + ' chillers de 1.000 TR com reserva) · ~' + n(r.kva) + ' kVA (' + r.busways + ' prumada(s) de busway de 4.000 A) · ~' + n(r.vagas) + ' vagas · ~' + r.elev + ' elevadores recomendados (8 cabines pilotáveis' + (p.andares > 20 ? ': 1–4 zona baixa até o ' + Math.ceil(p.andares / 2) + 'º, 5–8 expressas do térreo ao ' + Math.ceil(p.andares / 2) + 'º e acima' : '') + ') · velocidade ' + p.vElev + ' m/s. Estimativas de pré-projeto.</div></div>'
      + '<div class="map-panel-section"><div class="map-panel-section-title">🛗 Elevadores (8 cabines)</div><div style="display:flex;gap:4px;align-items:end">' + inp('obj-pr-alvo', 'Ir para o andar (S = negativo)', 1, 'min="' + -p.subsolos + '" max="' + (p.andares - 1) + '" step="1"')
      + '<label class="map-panel-field"><span>Cabine</span><select id="obj-pr-cab"><option value="">Automática (despacho)</option>' + [1, 2, 3, 4, 5, 6, 7, 8].map((n) => '<option value="' + (n - 1) + '">' + n + '</option>').join('') + '</select></label>'
      + '<button type="button" class="btn btn-sm" id="obj-pr-ir">Chamar</button><button type="button" class="btn btn-sm" id="obj-pr-ir-cam">Entrar e ir</button></div><div id="obj-pr-elev-st" style="font-size:11px;opacity:.75">No 3D, dentro do prédio: PageUp/PageDown = 1 andar, Home = térreo, End = último. Fora da cabine, chamam ao seu andar a cabine que chega antes.</div></div>'
      + '<div class="map-panel-section"><div class="map-panel-section-title">🗺️ Planta do andar (texto ASCII)</div><div style="display:flex;gap:4px;align-items:end">' + inp('obj-pr-pl-andar', 'Andar', 1, 'min="' + -p.subsolos + '" max="' + (p.andares - 1) + '" step="1"') + '<button type="button" class="btn btn-sm" id="obj-pr-pl-ler">Carregar</button></div>'
      + '<div id="obj-pr-pl-tipo" style="font-size:11px;opacity:.75"></div><textarea id="obj-pr-pl" rows="12" spellcheck="false" style="width:100%;font-family:monospace;font-size:9px;line-height:1.05;white-space:pre;overflow:auto"></textarea>'
      + '<div style="display:flex;gap:4px"><button type="button" class="btn btn-sm" id="obj-pr-pl-ok">Aplicar planta</button><button type="button" class="btn btn-sm" id="obj-pr-pl-pad">Restaurar padrão</button></div>'
      + '<details style="font-size:11px"><summary>Legenda</summary>' + LEGENDA.map(([c, d]) => '<code>' + esc(c) + '</code> ' + esc(d)).join(' · ') + '</details></div>'
      + '<div class="map-panel-section"><div class="map-panel-section-title">⚙️ Desempenho dos prédios (todos)</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-pr-janelas"' + (F.renderThroughWindows ? ' checked' : '') + ' style="width:auto"> <span>Ver o interior pelas janelas (até 3 andares perto da câmera)</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-pr-espelho"' + (F.realtimeBuildingMirrors ? ' checked' : '') + ' style="width:auto"> <span>Fachada espelhada em tempo real (Reflector 512 px, prédio mais próximo)</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-pr-fisica"' + (F.isPhysicsEnabled !== false ? ' checked' : '') + ' style="width:auto"> <span>Física ligada em todo o cenário (objetos soltos, suspensão, entulho, batidas entre carros)</span></label>'
      + '<label class="map-panel-field"><span>Interior</span><select id="obj-pr-lod"><option value="0"' + (F.interiorLODLevel === 0 ? ' selected' : '') + '>Nunca montar (só a casca)</option><option value="1"' + (F.interiorLODLevel === 1 ? ' selected' : '') + '>Só o andar onde estou</option><option value="2"' + (F.interiorLODLevel === 2 ? ' selected' : '') + '>Andar onde estou + vistos pelas janelas</option></select></label></div>';
  }
  function wireExtra(panel, obj, ctx, salvarCampo) {
    const q = (s) => panel.querySelector(s), mid = () => { const d = OD.REG['predio-comercial']; return d.modelos[obj.modelo] ? obj.modelo : d.padrao; };
    const ap = q('#obj-pr-aplicar');
    if (ap) ap.addEventListener('click', () => {
      const pr = Object.assign({}, obj.predio || {}, { _modelo: mid(), andares: +q('#obj-pr-andares').value, pe: +q('#obj-pr-pe').value, terreo: +q('#obj-pr-terreo').value, subsolos: +q('#obj-pr-sub').value, tecnicoCada: +q('#obj-pr-tec').value, vidro: q('#obj-pr-vidro').value, heliponto: q('#obj-pr-heli').checked, robos: q('#obj-pr-robos').checked });
      if (pr.plantas && (pr.andares !== params(obj).andares || pr.subsolos !== params(obj).subsolos)) delete pr.plantas;   /* plantas editadas valem para a malha antiga */
      salvarCampo({ predio: pr, altura: +normalizar(pr).alturaTotal.toFixed(2) });
    });
    const st = q('#obj-pr-elev-st'), ir = (cam) => { const R = runtimeDe(obj); if (!R) { if (st) st.textContent = 'Abra o 3D para usar o elevador.'; return; } const alvo = +q('#obj-pr-alvo').value, sel = q('#obj-pr-cab'), cab = sel && sel.value !== '' ? +sel.value : escolherCabine(R, Math.round(alvo));
      if (cab < 0) { if (st) st.textContent = 'Nenhuma cabine atende esse andar.'; return; }
      irPara(R, alvo, { levarCamera: cam, cab }); if (st) st.textContent = 'Cabine ' + (cab + 1) + ' indo para ' + rotAndar(R.elevs[cab].fase === 'parado' ? R.elevs[cab].andar : R.elevs[cab].alvo) + ' (' + R.p.vElev + ' m/s).'; };
    const b1 = q('#obj-pr-ir'), b2 = q('#obj-pr-ir-cam'); if (b1) b1.addEventListener('click', () => ir(false)); if (b2) b2.addEventListener('click', () => ir(true));
    const ta = q('#obj-pr-pl'), an = q('#obj-pr-pl-andar'), tp = q('#obj-pr-pl-tipo');
    const ler = () => { const p = params(obj), G = grade(+obj.largura || 45, +obj.profundidade || 45), k = Math.round(cl(+an.value || 0, -p.subsolos, p.andares - 1)); an.value = k; ta.value = plantaDe(obj, p, G, k, +obj.largura || 45, +obj.profundidade || 45); if (tp) tp.textContent = rotAndar(k) + ' — ' + ROT_TIPO[tipoAndar(p, k)] + ' · ' + G.nc + ' × ' + G.nr + ' células de ' + G.cx.toFixed(2) + ' × ' + G.cz.toFixed(2) + ' m' + (obj.predio && obj.predio.plantas && obj.predio.plantas[k] ? ' · (editada)' : ''); };
    if (ta && an) { ler(); const bl = q('#obj-pr-pl-ler'); if (bl) bl.addEventListener('click', ler); }
    const salvarPl = (txt) => { const k = Math.round(+an.value || 0), pl = Object.assign({}, (obj.predio && obj.predio.plantas) || {}); if (txt == null) delete pl[k]; else pl[k] = txt.replace(/\r/g, ''); const pr = Object.assign({}, obj.predio || {}, { plantas: pl }); if (!pr._modelo) { const P0 = params(obj); Object.assign(pr, { _modelo: mid(), andares: P0.andares, pe: P0.pe, terreo: P0.terreo, subsolos: P0.subsolos, tecnicoCada: P0.tecnicoCada, vidro: P0.vidro, heliponto: P0.heliponto, robos: P0.robos }); } salvarCampo({ predio: pr }); };
    const ok = q('#obj-pr-pl-ok'), pad = q('#obj-pr-pl-pad'); if (ok) ok.addEventListener('click', () => salvarPl(ta.value)); if (pad) pad.addEventListener('click', () => salvarPl(null));
    const j = q('#obj-pr-janelas'), e = q('#obj-pr-espelho'), l = q('#obj-pr-lod');
    if (j) j.addEventListener('change', () => PerformanceConfigManager.set({ renderThroughWindows: j.checked }));
    if (e) e.addEventListener('change', () => PerformanceConfigManager.set({ realtimeBuildingMirrors: e.checked }));
    if (l) l.addEventListener('change', () => PerformanceConfigManager.set({ interiorLODLevel: +l.value }));
    const fz = q('#obj-pr-fisica'); if (fz) fz.addEventListener('change', () => PerformanceConfigManager.set({ isPhysicsEnabled: fz.checked }));   /* [207ª] */
  }

  // ─────────────────────────── SkyscraperGenerator (prompt 3) ───────────────────────────
  /** new SkyscraperGenerator({ floors: 80, heightPerFloor: 2.8, typology: 'corporate_mirrored', undergroundFloors: 3 }).adicionar(mapa, x, y) */
  class SkyscraperGenerator {
    constructor(o) {
      o = o || {};
      this.cfg = normalizar({ andares: o.floors, pe: o.heightPerFloor, terreo: o.groundHeight || Math.max(o.heightPerFloor || 4, 4.5), subsolos: o.undergroundFloors != null ? o.undergroundFloors : 3, vidro: o.glass || (o.typology === 'corporate_bronze' ? 'bronze' : 'azul'), tecnicoCada: o.technicalEvery != null ? o.technicalEvery : 20, heliponto: o.helipad !== false, robos: o.robots !== false });
      this.largura = o.width || 45; this.profundidade = o.depth || 45; this.tipologia = 'COMMERCIAL'; this.typology = o.typology || 'corporate_mirrored';
    }
    /** Dados do objeto (para Mapping.addObject ou importação). */
    objeto(extra) { const c = this.cfg; return Object.assign({ modelo: 'espelhado_80', largura: this.largura, profundidade: this.profundidade, altura: +c.alturaTotal.toFixed(2), tipologia: this.tipologia, predio: { _modelo: 'espelhado_80', andares: c.andares, pe: c.pe, terreo: c.terreo, subsolos: c.subsolos, tecnicoCada: c.tecnicoCada, vidro: c.vidro, heliponto: c.heliponto, robos: c.robos } }, extra || {}); }
    adicionar(mapa, x, y, extra) { const d = this.objeto(extra); if (window.Mapping && Mapping.addObject) return Mapping.addObject(mapa, x, y, 'predio-comercial', d); const o = Object.assign({ id: 'obj_' + Date.now().toString(36), tipo: 'predio-comercial', x, y, piso: 0, angulo: 0 }, d); (mapa.objects = mapa.objects || []).push(o); return o; }
    /** Planta (texto) do andar k, sem precisar do 3D. */
    planta(k) { const G = grade(this.largura, this.profundidade); return gerarPlanta(this.cfg, G, k, this.largura, this.profundidade); }
    /** Indexa os andares como chunks no IndexedDB (devolve a Promise com a quantidade gravada). */
    indexar(id) { const G = grade(this.largura, this.profundidade), sig = assinatura(this.cfg, G), pares = []; for (let k = -this.cfg.subsolos; k < this.cfg.andares; k++) pares.push([(id || 'gerador') + ':' + sig + ':' + k, this.planta(k)]); return PlantasDB.gravarLote(pares); }
  }
  window.SkyscraperGenerator = SkyscraperGenerator;

  // ─────────────────────────── registro ───────────────────────────
  const MODELOS = {
    espelhado_80: { rotulo: 'Torre corporativa espelhada — 80 andares (45 × 45 m, laje a laje 4,0 m, 3 subsolos, heliponto)', w: 45, d: 45, cfg: { andares: 80, pe: 4.0, terreo: 6, subsolos: 3, vidro: 'azul', tecnicoCada: 20, heliponto: true } },
    bronze_60: { rotulo: 'Torre bronze — 60 andares (42 × 42 m, 4,0 m, 4 subsolos)', w: 42, d: 42, cfg: { andares: 60, pe: 4.0, terreo: 6, subsolos: 4, vidro: 'bronze', tecnicoCada: 20, heliponto: true } },
    espelhado_40: { rotulo: 'Torre prata — 40 andares (39 × 39 m, 3,8 m, 2 subsolos)', w: 39, d: 39, cfg: { andares: 40, pe: 3.8, terreo: 5.5, subsolos: 2, vidro: 'prata', tecnicoCada: 20, heliponto: false } },
    verde_20: { rotulo: 'Edifício verde — 20 andares (36 × 30 m, 3,6 m, 2 subsolos)', w: 36, d: 30, cfg: { andares: 20, pe: 3.6, terreo: 5, subsolos: 2, vidro: 'verde', tecnicoCada: 0, heliponto: false } },
    fume_12: { rotulo: 'Edifício de escritórios fumê — 12 andares (33 × 30 m, 3,6 m, 1 subsolo)', w: 33, d: 30, cfg: { andares: 12, pe: 3.6, terreo: 4.5, subsolos: 1, vidro: 'fume', tecnicoCada: 0, heliponto: false } },
  };
  Object.values(MODELOS).forEach((m) => { const p = normalizar(m.cfg); m.h = +p.alturaTotal.toFixed(2); m.info = p.andares + ' andares, ' + p.subsolos + ' subsolo(s), altura ' + m.h + ' m; plantas por andar em texto (IndexedDB)'; m.build = casca; m.depois = depois; m.colisores = colPredio; });
  const ICONE = '<rect x="6" y="2" width="12" height="20" rx="1"/><path d="M9 6h2M13 6h2M9 10h2M13 10h2M9 14h2M13 14h2M11 22v-4h2v4"/>';
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((c) => c.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((c) => c.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  garantirCategoria();
  const m0 = MODELOS.espelhado_80;
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('predio-comercial', { rotulo: 'Prédio comercial espelhado (configurável)', categoria: 'cidade', especial: true, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: 0x3b82f6 }, icone: ICONE, build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('predio-comercial', 'cidade');
  registrar('predio-comercial', { rotulo: 'Prédio comercial espelhado', padrao: 'espelhado_80', modelos: MODELOS, painelExtra, wireExtra, naoApoio: true });
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroPredios);
  PerformanceConfigManager.on(() => { const eng = window.View3D && View3D._engine; if (eng && eng._odPredios) eng._odPredios.forEach((R) => { [...R.andares.keys()].forEach((ch) => liberarAndar(R, ch)); R.bandaK = null; }); });
  window.ODPredio = { instalarDistanciaCidade, params, nivel, andarEm, grade, gerarPlanta, plantaDe, tipoAndar, irPara, entrarCabine, cameraNaCabine, construirAndar, PlantasDB, LEGENDA, VIDROS, runtimeDe, quadroPredios,
    /* [203ª] */ NCAB, zonaDe, atende, chamar, escolherCabine, custoChamada, cabineDaCamera, colidirPredio, rampaY, geoRampa,
    /* [204ª] */ colisDe, colisaoCarro, pisoCarro, obstaculosGaragem, paraLocal, paraMundo, runtimePorId };
})();
