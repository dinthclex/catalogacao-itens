/* =====================================================================================================================
 * js/editor-edificio-if.js — [337ª] EDITOR DE PRÉDIOS (o do IF-mapa e outros de exemplo) (window.EditorEdificioIF337).
 *
 * Pedido (verbatim, 337ª): "Analise o arquivo 'IF-mapa.json' e veja o padrão de construção, os objetos usados, a organização em pastas e
 * camadas e os nomes delas. Faça um editor para gerar este prédio com toda a organização de pastas/camadas e nomes. Mobiliar por tipo de sala
 * (gabinete, escritório, sala de reunião) por andar. Número de pilares (e espaçamento; o comprimento do prédio sai do número de pilares).
 * Entrada à esquerda ou à direita (as duas entradas, controle independente); corredor central. Número de estruturas internas que funcionam
 * como pilares. Prévia 2D e 3D. Faça de forma independente se for diferente dos geradores que já existem. Escolher a aba/pasta onde a
 * construção é inserida."
 * Pedido (verbatim, 338ª): "Sobre o 'Editor de prédio', a 'prévia em 3D' está com o arrastar para esquerda/direita invertido. Deve haver um
 * controle maior do prédio. Sobre o corredor, ele pode ser bem no meio do prédio mais para um lado ou mais para o outro. Sobre a posição da
 * entrada, um salão (assim como no mapa que te enviei, no prédio da aba 'L') antes da saída/entrada. O controle deve ser por andar. Deve ter
 * um controle de camada para poder ir habilitando desabilitando para ver no 2D e 3D, controlar a árvore de camadas formada em uma das seções
 * da janela do editor. Deve haver mais prédios, este deve ser só mais um dentre vários de exemplo."
 *
 * Pedido (verbatim, 339ª): "Sobre as limitações da última rodada, o editor deve poder gerar escadas e banheiros. Sobre os banheiros, deve ter
 * vários tipos de configurações e todo o sistema de água e esgoto deve poder ser controlável. Deve ser possível definir se é banheiro feminino
 * o masculino, com pequeno cartaz na parede do lado da entrada ou na porta. Deve ser possível definir se vai ter box com chuveiro em vez de
 * vaso sanitário naquela parte, se vai ter armários e bancos (centrais ou encostados na parede) para que as pessoas aguardem. Sobre as escadas,
 * deve ter vários tipos de configurações. Alguma delas deve ser como na aba 'escadas' e na aba 'rampa' do mapa que te enviei. Deve ser
 * possível definir a quantidade de lances. No mapa que te enviei, tem dois lances (um para cada lado)."
 *   → tipos de sala "🪜 Escada", "🚺 Banheiro feminino" e "🚹 Banheiro masculino" (por vão e por andar) e as seções 🪜 Escadas e rampas,
 *     🚻 Banheiros e 💧 Água e esgoto; a geometria está em js/editor-edificio-escadas-banheiros.js (window.EdificioEB339) e os modelos das abas
 *     "escadas" e "rampa" do IF em js/editor-edificio-modelos-if.js. Pastas aninhadas na árvore (ex.: escadas › patamar › vigas, como no IF).
 *
 * O PADRÃO ACHADO NO IF-mapa.json (abas "L", "O", "N", "M", "43 136"):
 *   aba do prédio → "descrição" (Texto 3D a 10 m, alinhado à esquerda), "medidas" (Trena) e uma PASTA por nível, de cima para baixo:
 *     telhado: medidas · viga (quebra-sol) · viga-calha · emendas · vigas (telhado, cima) · junta de dilatação · vigas (telhado, baixo) · forro
 *     piso N : medidas · mobília · paredes (piso N, cima) · portas · vigas (andar N) · paredes (piso N, baixo) · piso · pilares (piso N) · vigas (piso)
 *     térreo : medidas · mobília · portas (térreo) · paredes (térreo, cima) · paredes (térreo, meio) · peitoril · paredes (térreo, baixo) ·
 *              viga-parapeito · vigas (andar térreo) · pilares (térreo)
 *   Módulo de 7,5 m entre pilares (6 vãos = 45 m), largura 17,3 m entre fachadas, piso a piso de 3,66 m com laje de 13 cm, paredes de 19 cm
 *   (tijolo laminado por fora, drywall por dentro), portas azuis com visor oval (0,98 m; dupla de 1,48 m), portas de metal amarela nas pontas do
 *   corredor, telhado de viga-calha em "V" (gomos de 1,25 m) com emendas.
 *   Na aba "L" o corredor muda de lugar de um andar para o outro (térreo: a 8,72 m da fachada, 2,54 m de largura; piso 2: a 5,22 m) e o
 *   térreo tem um SALÃO de ~19,8 m junto da entrada (sem corredor nem salas), fechado por uma parede de lado a lado.
 * O EDITOR (botão 🏢 na janela 🧰 Ferramentas do mapa 2D [343ª: antes na janela Camadas]; também EditorEdificioIF337.abrir()):
 *   • Prédios de exemplo (o do IF, bloco L e bloco O, e outros: escola, escritórios, laboratórios, prédio pequeno) — escolher um preenche tudo.
 *   • Por ANDAR: onde fica o corredor (no meio, mais para um lado ou para o outro) e a largura dele, entradas esquerda/direita, salão junto de
 *     cada entrada (comprimento em metros) e o tipo de cada sala por vão (gabinete, escritório, sala de reunião, sala de aula, laboratório, vazia).
 *   • Detalhes: janela da fachada, peitoril e altura da janela, porta das salas, telhado, quebra-sóis, viga-parapeito, peitoris, forro, mobília.
 *   • Árvore de camadas: a mesma árvore que será criada, com ligar/desligar (vale para as prévias 2D e 3D e a camada nasce oculta) e renomear.
 *   • Prévia 2D (planta por andar) e 3D (órbita — arrastar para a direita gira para a direita); "Gerar" cria a aba (ou a pasta dentro da
 *     aba/pasta escolhida) com todas as pastas, camadas, nomes e peças — e entra no Ctrl+Z.
 * Independente dos geradores de objeto único (Edifício modular, Campus IF): aqui o prédio vira paredes, portas, janelas e objetos de verdade,
 * editáveis um a um, como no IF-mapa. Medidas reais, em metros; marcas fictícias.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = () => window.MapView, T = () => window.LayerTree;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty, d) => { try { Utils.toast(t, { type: ty || 'ok', duration: d || 3000 }); } catch (e) { /* ignora */ } };
  const num = (v, p) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : p; };
  const r6 = (v) => +(+v).toFixed(6);
  const fm = (v) => String(+(+v).toFixed(2)).replace('.', ',');
  let seq = 0; const uid = (p) => p + '_' + Date.now().toString(36).slice(-4) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

  const TIPOS_SALA = [['gabinete', '🧑‍💼 Gabinete'], ['escritorio', '🖥️ Escritório'], ['reuniao', '🤝 Sala de reunião'], ['aula', '🎓 Sala de aula'], ['laboratorio', '🔬 Laboratório'], ['banheiro_f', '🚺 Banheiro feminino'], ['banheiro_m', '🚹 Banheiro masculino'], ['escada', '🪜 Escada'], ['vazia', '▫️ Vazia']];
  const EB = () => window.EdificioEB339;   /* [339ª] escadas, banheiros e água/esgoto */
  const rotSala = (t) => (TIPOS_SALA.find((x) => x[0] === t) || [, t])[1].replace(/^\S+\s/, '');
  const JANELAS = [['aluminio_correr3', 'Alumínio — correr 3 folhas'], ['vidro_correr', 'Vidro de correr'], ['aluminio_basculante', 'Alumínio — basculante alta'], ['madeira_aba', 'Madeira — basculante'], ['maximar_2', 'Maxim-ar — 2 lado a lado']];
  const PORTAS_SALA = [['azul_visor_oval', 'Azul com visor oval'], ['azul_visor_ret', 'Azul com visor retangular'], ['azul_lisa', 'Azul lisa'], ['madeira', 'Madeira']];
  const nomeNivel = (k) => (k === 0 ? 'térreo' : 'piso ' + (k + 1));

  /* ═════════ estado padrão e prédios de exemplo ═════════ */
  const DET = { janela: 'aluminio_correr3', peitoril: 1.0, hJanela: 1.2, portaSala: 'azul_visor_oval', telhado: true, quebraSol: true, parapeito: true, peitoris: true, forro: true, mobilia: true };
  const BASE = { nome: 'P', exemplo: 'if_o', pilares: 7, vao: 7.5, largura: 17.4, andares: 2, peDireito: 3.66, laje: 0.13, esp: 0.19, internas: 2, orientacao: 'horizontal', x0: null, y0: null, destino: '', det: null, and: null, vis: {}, nomes: {}, esc: null, banh: null, hid: null };
  const andarPadrao = (o) => Object.assign({ corrA: 5.4, corrL: 2.4, entEsq: true, entDir: true, salaoEsq: 0, salaoDir: 0, salaA: 'gabinete', salaB: 'escritorio', salas: null }, o || {});
  const EXEMPLOS = [
    { id: 'if_o', nome: '🏫 Bloco de salas — corredor lateral, entradas nas duas pontas', desc: '6 vãos de 7,5 m, 2 andares, corredor de 2,4 m a 5,4 m da fachada A, entradas nas duas pontas.',
      p: { pilares: 7, vao: 7.5, largura: 17.4, andares: 2 }, and: [andarPadrao({ salaB: 'escritorio' }), andarPadrao({ salaA: 'gabinete', salaB: 'reuniao', entEsq: true })], esc: { tipo: 'if', externa: 'esquerda' } },
    { id: 'if_l', nome: '🏫 Bloco com salão de entrada — o corredor muda de lugar no 2º andar', desc: 'Térreo com salão de 19,8 m na entrada da esquerda e corredor a 8,72 m da fachada A; piso 2 com o corredor a 5,22 m.',
      p: { pilares: 7, vao: 7.5, largura: 17.31, andares: 2 }, and: [andarPadrao({ corrA: 8.72, corrL: 2.54, salaoEsq: 19.77, salaA: 'escritorio', salaB: 'gabinete' }), andarPadrao({ corrA: 5.22, corrL: 2.54, salaA: 'gabinete', salaB: 'escritorio', entDir: true })], esc: { tipo: 'rampa_if', externa: 'direita' } },
    { id: 'escola', nome: '🎓 Escola — 3 andares de salas de aula', desc: '8 vãos de 7,2 m, corredor de 2,8 m no meio, salão de entrada à esquerda no térreo.',
      p: { pilares: 9, vao: 7.2, largura: 16.8, andares: 3, peDireito: 3.4 }, and: [andarPadrao({ corrA: 7, corrL: 2.8, salaoEsq: 7.2, entDir: false, salaA: 'aula', salaB: 'aula' }), andarPadrao({ corrA: 7, corrL: 2.8, entEsq: false, entDir: false, salaA: 'aula', salaB: 'aula' }), andarPadrao({ corrA: 7, corrL: 2.8, entEsq: false, entDir: false, salaA: 'aula', salaB: 'laboratorio' })] },
    { id: 'escritorios', nome: '🏢 Escritórios — 4 andares', desc: '5 vãos de 8 m, corredor de 2 m deslocado para a fachada A (salas pequenas de um lado, escritórios abertos do outro), salão de entrada à direita.',
      p: { pilares: 6, vao: 8, largura: 18, andares: 4, peDireito: 3.5, internas: 2 }, and: [andarPadrao({ corrA: 4.5, corrL: 2, salaoDir: 8, entEsq: false, salaA: 'gabinete', salaB: 'escritorio' })].concat([1, 2, 3].map((k) => andarPadrao({ corrA: 4.5, corrL: 2, entEsq: false, entDir: false, salaA: k === 3 ? 'reuniao' : 'gabinete', salaB: 'escritorio' }))) },
    { id: 'banheiros', nome: '🚻 Bloco com banheiros, vestiários e escada', desc: '5 vãos de 7,2 m, 2 andares: banheiros feminino e masculino com chuveiros, armários e bancos; escada vai e volta num vão; água e esgoto até a rede pública.',
      p: { pilares: 6, vao: 7.2, largura: 16, andares: 2, peDireito: 3.5 }, esc: { tipo: 'u', lances: 2 }, banh: { chuveiros: 2, armarios: 'central', bancos: 'parede', placa: 'ambas' },
      and: [andarPadrao({ corrA: 6.6, corrL: 2.4, salas: { A: ['banheiro_f', 'gabinete', 'escada', 'escritorio', 'reuniao'], B: ['banheiro_m', 'escritorio', 'escritorio', 'escritorio', 'reuniao'] } }), andarPadrao({ corrA: 6.6, corrL: 2.4, entEsq: false, entDir: false, salas: { A: ['banheiro_f', 'aula', 'escada', 'aula', 'laboratorio'], B: ['banheiro_m', 'aula', 'aula', 'aula', 'aula'] } })] },
    { id: 'labs', nome: '🔬 Laboratórios — 1 andar', desc: '4 vãos de 7,5 m, 20 m de largura, corredor de 2,8 m no meio, laboratórios dos dois lados.',
      p: { pilares: 5, vao: 7.5, largura: 20, andares: 1, peDireito: 4 }, and: [andarPadrao({ corrA: 8.6, corrL: 2.8, salaA: 'laboratorio', salaB: 'laboratorio' })] },
    /* [362ª] "os exemplos 'IF - bloco O (como no IF-mapa)' e 'IF - bloco L' devem ter seus nomes alterados de forma que sejam mais
       generalistas. Coloque mais exemplos de edificações com outros tipos de arquitetura" */
    { id: 'clinica', nome: '🏥 Clínica térrea — recepção e consultórios', desc: '5 vãos de 6 m, 14 m de largura, 1 andar de pé-direito 3 m: recepção (salão) na entrada, consultórios dos dois lados de um corredor de 2 m, janelas de vidro de correr, sem brises.',
      p: { pilares: 6, vao: 6, largura: 14, andares: 1, peDireito: 3 }, det: { janela: 'vidro_correr', quebraSol: false, peitoril: 1.1, hJanela: 1.1 }, and: [andarPadrao({ corrA: 6, corrL: 2, salaoEsq: 6, entDir: false, salaA: 'gabinete', salaB: 'gabinete' })] },
    { id: 'alojamento', nome: '🛏️ Alojamento / hotel — 5 andares de quartos', desc: '10 vãos de 4 m (um quarto por vão), 13 m de largura, corredor central estreito de 1,8 m, janelas maxim-ar, térreo com recepção à direita.',
      p: { pilares: 11, vao: 4, largura: 13, andares: 5, peDireito: 2.9, internas: 2 }, det: { janela: 'maximar_2', quebraSol: false, peitoril: 1.1, hJanela: 1 }, and: [andarPadrao({ corrA: 5.6, corrL: 1.8, salaoDir: 8, entEsq: false, salaA: 'escritorio', salaB: 'escritorio' })].concat([1, 2, 3, 4].map(() => andarPadrao({ corrA: 5.6, corrL: 1.8, entEsq: false, entDir: false, salaA: 'gabinete', salaB: 'gabinete' }))) },
    { id: 'pavilhao', nome: '🏛️ Pavilhão de pé-direito alto — biblioteca / exposição', desc: '4 vãos de 9 m, 24 m de largura, 1 andar com 6 m de pé-direito, sem paredes internas (um salão só), janelas altas basculantes e brises.',
      p: { pilares: 5, vao: 9, largura: 24, andares: 1, peDireito: 6, internas: 0 }, det: { janela: 'aluminio_basculante', peitoril: 2.6, hJanela: 2.4, quebraSol: true }, and: [andarPadrao({ corrA: 10.8, corrL: 2.4, salaA: 'vazia', salaB: 'vazia' })] },
    { id: 'galpao', nome: '🏭 Galpão / oficina — vãos largos', desc: '3 vãos de 10 m, 20 m de largura, 1 andar com 7 m de pé-direito, sem divisões, janelas basculantes no alto, telhado aparente, sem forro nem brises.',
      p: { pilares: 4, vao: 10, largura: 20, andares: 1, peDireito: 7, internas: 0 }, det: { janela: 'aluminio_basculante', peitoril: 4.5, hJanela: 1.5, quebraSol: false, forro: false, mobilia: false }, and: [andarPadrao({ corrA: 8.8, corrL: 2.4, salaA: 'vazia', salaB: 'vazia' })] },
    { id: 'misto', nome: '🏬 Uso misto — lojas no térreo, salas em cima', desc: '6 vãos de 5 m, 12 m de largura, 3 andares: térreo com lojas abertas para a fachada A (salões), andares de cima com salas e corredor de 1,6 m junto à fachada B.',
      p: { pilares: 7, vao: 5, largura: 12, andares: 3, peDireito: 3.2 }, det: { janela: 'aluminio_correr3', quebraSol: false }, and: [andarPadrao({ corrA: 9, corrL: 1.6, salaoEsq: 15, salaoDir: 15, salaA: 'vazia', salaB: 'vazia' })].concat([1, 2].map(() => andarPadrao({ corrA: 9.4, corrL: 1.6, entEsq: false, entDir: false, salaA: 'escritorio', salaB: 'vazia' }))) },
    { id: 'pequeno', nome: '🏠 Prédio pequeno — 2 vãos', desc: '2 vãos de 6 m, 12 m de largura, 1 andar, corredor de 2 m no meio, entrada só à esquerda.',
      p: { pilares: 3, vao: 6, largura: 12, andares: 1, internas: 0 }, and: [andarPadrao({ corrA: 5, corrL: 2, entDir: false, salaA: 'gabinete', salaB: 'reuniao' })] },
  ];
  function deExemplo(id, manter) {
    const ex = EXEMPLOS.find((e) => e.id === id) || EXEMPLOS[0];
    const s = Object.assign({}, BASE, ex.p, { exemplo: ex.id, det: Object.assign({}, DET, ex.det || {}), and: ex.and.map((a) => Object.assign({}, a, a.salas ? { salas: { A: a.salas.A.slice(), B: a.salas.B.slice() } } : {})), vis: {}, nomes: {}, esc: Object.assign({}, ex.esc || {}), banh: Object.assign({}, ex.banh || {}), hid: Object.assign({}, ex.hid || {}) });
    if (manter) Object.assign(s, { nome: manter.nome || s.nome, destino: manter.destino || '', orientacao: manter.orientacao || s.orientacao });
    ajustar(s); return s;
  }
  /** completa os andares e as listas de salas por vão (mudou o número de pilares ou de andares) */
  function ajustar(s) {
    const nV = Math.max(1, Math.round(s.pilares) - 1); s.and = s.and || [];
    for (let k = 0; k < s.andares; k++) { if (!s.and[k]) s.and[k] = andarPadrao(Object.assign({}, s.and[k - 1] || {}, { salas: null, salaoEsq: 0, salaoDir: 0, entEsq: k === 0 ? true : false, entDir: k === 0 ? true : false })); }
    s.and.length = s.andares;
    s.and.forEach((a) => { const o = a.salas || {}; a.salas = { A: Array.from({ length: nV }, (_, i) => (o.A && o.A[i]) || a.salaA || 'gabinete'), B: Array.from({ length: nV }, (_, i) => (o.B && o.B[i]) || a.salaB || 'escritorio') }; a.corrA = Math.max(0.5, Math.min(s.largura - a.corrL - 0.5, a.corrA)); });
    s.det = Object.assign({}, DET, s.det || {});
    if (window.EdificioEletrica341) s.ele = Object.assign({}, EdificioEletrica341.ELE_PADRAO, s.ele || {});   /* [341ª] elétrica por andar */
    if (EB()) { s.esc = Object.assign({}, EB().ESC_PADRAO, s.esc || {}); s.banh = Object.assign({}, EB().BANH_PADRAO, s.banh || {}); s.hid = Object.assign({}, EB().HID_PADRAO, s.hid || {}); }
    return s;
  }

  /* ═════════ geometria (coordenadas locais: u ao longo do comprimento, v na largura; v = 0 na fachada A) ═════════ */
  function gerar(p) {
    p = ajustar(Object.assign({}, p, { and: (p.and || []).map((a) => Object.assign({}, a, { salas: a.salas ? { A: a.salas.A.slice(), B: a.salas.B.slice() } : null })) }));
    const nV = Math.max(1, Math.round(p.pilares) - 1), vao = Math.max(2, p.vao), L = nV * vao, W = Math.max(4, p.largura), d = p.det;
    const H = Math.max(2.4, p.peDireito), laje = Math.max(0.05, p.laje), esp = Math.max(0.08, p.esp), nA = Math.max(1, Math.min(12, Math.round(p.andares)));
    const vert = p.orientacao === 'vertical', x0 = p.x0 || 0, y0 = p.y0 || 0;
    const P = (u, v) => (vert ? [r6(x0 - v), r6(y0 + u)] : [r6(x0 + u), r6(y0 + v)]), A = (a) => (vert ? a + Math.PI / 2 : a);
    const out = { walls: [], portas: [], janelas: [], objects: [], medidas2d: [], camadas: {}, ordemGrupos: [], L, W, nV, nA, H, avisos: [] };
    /* [339ª] grupo pode ser um caminho ("escadas/patamar"): a pasta fica dentro da outra; esconder a de cima esconde as de dentro */
    const pastaOk = (grupo) => { if (!grupo) return true; const ps = grupo.split('/'); for (let i = 1; i <= ps.length; i++) if (p.vis && p.vis['@' + ps.slice(0, i).join('/')] === false) return false; return true; };
    const cam = (grupo, nome) => {
      const k = grupo + '|' + nome;
      if (grupo) { const ps = grupo.split('/'); for (let i = 1; i <= ps.length; i++) { const gp = ps.slice(0, i).join('/'); if (out.ordemGrupos.indexOf(gp) < 0) out.ordemGrupos.push(gp); } }
      if (!out.camadas[k]) out.camadas[k] = { chave: k, grupo, nomeOrig: nome, nome: (p.nomes && p.nomes[k]) || nome, id: uid('layer'), visivel: !(p.vis && p.vis[k] === false), pastaVisivel: pastaOk(grupo) };
      return out.camadas[k].id;
    };
    const parede = (lay, u1, v1, u2, v2, base, alt, mat, nome) => { const a = P(u1, v1), b = P(u2, v2), w = { id: uid('wall'), x1: a[0], y1: a[1], x2: b[0], y2: b[1], height: r6(alt), espessura: esp, piso: 0, tipo: 'padrao', material: mat || 'drywall', elevacaoBase: r6(base), layerId: lay, nome: nome || 'Parede', components: [] }; if (mat === 'tijolo_laminado') w.faceB326 = { ativo: true, material: 'drywall', cor: '' }; out.walls.push(w); return w; };
    const naParede = (col, lay, w, pos, extra) => { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, c = Math.hypot(dx, dy) || 1, el = Object.assign({ id: uid(col === 'portas' ? 'porta' : 'janela'), x: r6(w.x1 + dx / c * pos), y: r6(w.y1 + dy / c * pos), angulo: 0, parentWallId: w.id, posAoLongoDaParede: r6(pos), piso: 0, elevacaoBase: 0, layerId: lay }, extra); out[col].push(el); return el; };
    const obj = (lay, tipo, u, v, larg, prof, alt, elev, ang, extra) => { const q = P(u, v), o = Object.assign({ id: uid('obj'), tipo, x: q[0], y: q[1], piso: 0, angulo: r6(A(ang || 0)), forma: 'retangulo', largura: r6(larg), profundidade: r6(prof), altura: r6(alt), elevacao: r6(elev), semY0: true, _elevAuto: false, layerId: lay, nome: (extra && extra.nome) || tipo, itemIds: [], components: [] }, extra || {}); out.objects.push(o); return o; };
    mobiliar._obj = obj;   /* a mobília usa o mesmo construtor (e a mesma transformação local → mapa) */
    const medida = (lay, u1, v1, u2, v2, nome) => { const a = P(u1, v1), b = P(u2, v2); out.medidas2d.push({ id: uid('med'), x1: a[0], y1: a[1], x2: b[0], y2: b[1], modo: 'grade', passo: 0.005, layerId: lay, nome: nome || 'Trena' }); };
    const parap = { espPlaca: 0.08, perna: true, pernaComp: 0.4, pernaEsp: 0.16, pernaPos: 1.22, pernaLarg: null, versaoPlaca: true };
    /* [339ª] contexto das escadas, banheiros e água/esgoto (js/editor-edificio-escadas-banheiros.js) */
    const Pinv = (x, y) => (vert ? [r6(y - y0), r6(x0 - x)] : [r6(x - x0), r6(y - y0)]);
    const ctx = EB() ? { p, obj, parede, cam, P, Pinv, A, uid, out, H, laje, esp, L, W, nA, nomeNivel, hid: { banhs: [] }, avisos: out.avisos } : null;
    const extEsq = ctx && nA > 1 && (p.esc.externa === 'esquerda' || p.esc.externa === 'ambas'), extDir = ctx && nA > 1 && (p.esc.externa === 'direita' || p.esc.externa === 'ambas');
    const ehEsc = (k, ld, i) => !!(p.and[k] && p.and[k].salas[ld][i] === 'escada');
    const retBaia = (a, ld, i) => { const u1 = Math.max(i * vao, Math.max(0, Math.min(L - 1, +a.salaoEsq || 0))), u2 = Math.min((i + 1) * vao, L - Math.max(0, Math.min(L - 1, +a.salaoDir || 0))); const va = ld === 'A' ? 0 : a.corrA + a.corrL, vb = ld === 'A' ? a.corrA : W; return u2 - u1 < 1.2 ? null : { u0: u1 + esp / 2, u1: u2 - esp / 2, v0: va + esp / 2, v1: vb - esp / 2 }; };
    const menos = (r, h) => { if (h.u0 >= r.u1 || h.u1 <= r.u0 || h.v0 >= r.v1 || h.v1 <= r.v0) return [r]; const o2 = [], a = Math.max(r.u0, h.u0), b = Math.min(r.u1, h.u1); if (h.u0 > r.u0) o2.push({ u0: r.u0, u1: h.u0, v0: r.v0, v1: r.v1 }); if (h.u1 < r.u1) o2.push({ u0: h.u1, u1: r.u1, v0: r.v0, v1: r.v1 }); if (h.v0 > r.v0) o2.push({ u0: a, u1: b, v0: r.v0, v1: h.v0 }); if (h.v1 < r.v1) o2.push({ u0: a, u1: b, v0: h.v1, v1: r.v1 }); return o2; };

    /* topo da aba: descrição e medidas gerais */
    const linhas = []; for (let k = nA - 1; k >= 0; k--) { const a = p.and[k], cont = {}; ['A', 'B'].forEach((ld) => a.salas[ld].forEach((t) => { cont[t] = (cont[t] || 0) + 1; })); linhas.push(nomeNivel(k) + ': ' + (Object.keys(cont).filter((t) => t !== 'vazia').map((t) => cont[t] + ' ' + rotSala(t).toLowerCase()).join(', ') || 'livre') + (a.salaoEsq || a.salaoDir ? ' + salão' : '')); }
    obj(cam('', 'descrição'), 'texto3d', 0, -3, 24, 4, 0.06, 10, 0, { nome: 'Descrição', cor: '#e6e9ee', texto3d: { texto: 'prédio ' + p.nome + '\n' + p.pilares + ' pilares por fachada, vão de ' + fm(vao) + ' m (' + fm(L) + ' × ' + fm(W) + ' m)\n' + linhas.join('\n'), alignH: 'left', escalaX: 10.226 } });
    const lm = cam('', 'medidas'); medida(lm, 0, -1.2, L, -1.2, 'Comprimento'); medida(lm, -1.2, 0, -1.2, W, 'Largura'); medida(lm, 0, W + 1.2, vao, W + 1.2, 'Vão entre pilares');
    if (d.telhado) out.ordemGrupos.push('telhado');
    for (let k = nA - 1; k >= 0; k--) out.ordemGrupos.push(nomeNivel(k));

    for (let k = 0; k < nA; k++) {
      const a = p.and[k], g = nomeNivel(k), z = k * H, zt = z + H - laje, ehT = k === 0;
      const vC0 = a.corrA, vC1 = a.corrA + a.corrL, wC = a.corrL, sE = Math.max(0, Math.min(L - 1, +a.salaoEsq || 0)), sD = Math.max(0, Math.min(L - sE - 1, +a.salaoDir || 0)), uR0 = sE, uR1 = L - sD;
      /* mesma ordem e mesmos nomes de camada do IF-mapa (ver o cabeçalho) */
      const lMed = cam(g, 'medidas'), lMob = d.mobilia ? cam(g, 'mobília') : null;
      let lPortas, lCima, lMeio, lPeit = null, lBaixo, lParap = null, lVigasA, lPiso = null, lPil, lVigasP = null;
      if (ehT) { lPortas = cam(g, 'portas (térreo)'); lCima = cam(g, 'paredes (térreo, cima)'); lMeio = cam(g, 'paredes (térreo, meio)'); lPeit = d.peitoris ? cam(g, 'peitoril') : null; lBaixo = cam(g, 'paredes (térreo, baixo)'); lParap = d.parapeito ? cam(g, 'viga-parapeito') : null; lVigasA = cam(g, 'vigas (andar térreo)'); lPil = cam(g, 'pilares (térreo)'); }
      else { lCima = cam(g, 'paredes (' + g + ', cima)'); lMeio = lCima; lPortas = cam(g, 'portas'); lVigasA = cam(g, 'vigas (andar ' + (k + 1) + ')'); lBaixo = cam(g, 'paredes (' + g + ', baixo)'); lPiso = cam(g, 'piso'); lPil = cam(g, 'pilares (' + g + ')'); lVigasP = cam(g, 'vigas (piso)'); }
      medida(lMed, uR0, vC0 + wC / 2, uR1, vC0 + wC / 2, 'Corredor (' + g + ')');
      if (sE) medida(lMed, 0, vC0 + wC / 2 + 0.6, sE, vC0 + wC / 2 + 0.6, 'Salão da esquerda (' + g + ')');
      if (sD) medida(lMed, L - sD, vC0 + wC / 2 + 0.6, L, vC0 + wC / 2 + 0.6, 'Salão da direita (' + g + ')');
      if (ctx) (ctx.andares341 || (ctx.andares341 = []))[k] = { vC0, vC1, uR0, uR1, z };   /* [341ª] para a elétrica do andar */
      const peit = Math.max(0.3, d.peitoril), hJan = Math.max(0.4, Math.min(H - laje - peit - 0.2, d.hJanela)), topoJan = peit + hJan;
      /* fachadas A (v = 0) e B (v = W): por vão, faixa de baixo, faixa da janela (com a janela) e faixa de cima */
      [0, W].forEach((vF, iF) => {
        for (let i = 0; i < nV; i++) {
          const u1 = i * vao, u2 = u1 + vao;
          parede(lBaixo, u1, vF, u2, vF, z, peit, 'tijolo_laminado', 'Parede (fachada ' + (iF ? 'B' : 'A') + ', baixo)');
          const wj = parede(lMeio, u1, vF, u2, vF, z + peit, hJan, 'tijolo_laminado', 'Parede (fachada ' + (iF ? 'B' : 'A') + ', janela)');
          parede(lCima, u1, vF, u2, vF, z + topoJan, Math.max(0.1, H - laje - topoJan), 'tijolo_laminado', 'Parede (fachada ' + (iF ? 'B' : 'A') + ', cima)');
          naParede('janelas', lMeio, wj, vao / 2, { tipo: d.janela, largura: r6(Math.min(3.41, vao - 1.0)), altura: r6(hJan - 0.04), alturaPeitoril: r6(z + peit + 0.02), nome: 'Janela' });
          if (lPeit) obj(lPeit, 'pingadeira', (u1 + u2) / 2, vF + (iF ? 0.11 : -0.11), vao, 0.26, 0.05, z + peit - 0.05, iF ? Math.PI : 0, { nome: 'Peitoril', cor: '#a7a9a8', modelo: 'granito', pingadeira: { espParede: 0.15, projFrente: 0.05, projTras: 0.02, espessura: 0.06, inclinacao: 0.012, friso: false, acabamento: 'granito', alturaCima: null } });
          if (lParap) obj(lParap, 'viga-parapeito', (u1 + u2) / 2, vF + (iF ? 0.95 : -0.95), vao, 0.08, 2.15, z + 2.39, iF ? Math.PI : 0, { nome: 'Viga-parapeito', cor: '#a7a9a8', parapeito: parap });
        }
      });
      /* pontas (esquerda u = 0, direita u = L): parede inteira; na frente do corredor, a entrada (porta de metal) ou uma janela */
      [[0, a.entEsq || extEsq, 'esquerda'], [L, a.entDir || extDir, 'direita']].forEach(([uE, entrada, lado]) => {
        parede(lBaixo, uE, 0, uE, vC0, z, H - laje, 'tijolo_laminado', 'Parede (ponta ' + lado + ')');
        parede(lBaixo, uE, vC1, uE, W, z, H - laje, 'tijolo_laminado', 'Parede (ponta ' + lado + ')');
        const wc = parede(lBaixo, uE, vC0, uE, vC1, z, H - laje, 'tijolo_laminado', 'Parede (corredor, ponta ' + lado + ')');
        if (entrada) naParede('portas', lPortas, wc, wC / 2, ehT ? { tipo: 'metal_amarela_x', largura: r6(Math.min(1.8, wC - 0.3)), altura: 2.723, alturaPeitoril: 0, abertura: 'direita', nome: 'Entrada (' + lado + ')' } : { tipo: 'metal_amarela_2f', largura: r6(Math.min(1.8, wC - 0.3)), altura: r6(Math.min(2.654, H - laje - 0.05)), alturaPeitoril: r6(z), abertura: 'direita', nome: 'Saída (' + lado + ', ' + g + ')' });
        else naParede('janelas', lCima, wc, wC / 2, { tipo: 'aluminio_maximar', largura: r6(Math.min(1.765, wC - 0.4)), altura: r6(Math.min(2.745, H - laje - 0.3)), alturaPeitoril: r6(z + 0.1), nome: 'Janela (ponta ' + lado + ')' });
      });
      /* salão junto da entrada (como no bloco L): sem corredor nem salas; uma parede de lado a lado o separa do resto, com porta dupla no corredor */
      [[sE, 'esquerda'], [L - sD, 'direita']].forEach(([uS, lado]) => {
        if (!(lado === 'esquerda' ? sE : sD)) return;
        parede(lBaixo, uS, 0, uS, vC0, z, H - laje, 'drywall', 'Parede do salão (' + lado + ')');
        parede(lBaixo, uS, vC1, uS, W, z, H - laje, 'drywall', 'Parede do salão (' + lado + ')');
        const ws = parede(lBaixo, uS, vC0, uS, vC1, z, H - laje, 'drywall', 'Parede do salão (' + lado + ', corredor)');
        naParede('portas', lBaixo, ws, wC / 2, { tipo: 'azul_visor_oval_dupla', largura: r6(Math.min(1.48, wC - 0.2)), altura: 2.145, alturaPeitoril: r6(z), abertura: 'esquerda', nome: 'Porta do salão (' + lado + ')' });
      });
      /* corredor e salas: só entre os salões; uma parede de corredor por vão (a porta da sala fica nela) */
      [[vC0, 'A', 0, vC0], [vC1, 'B', vC1, W]].forEach(([vP, ld, va, vb]) => {
        for (let i = 0; i < nV; i++) {
          const u1 = Math.max(i * vao, uR0), u2 = Math.min((i + 1) * vao, uR1); if (u2 - u1 < 1.2) continue;
          let tipo = a.salas[ld][i] || 'vazia'; if (!ctx && (tipo === 'escada' || /^banheiro/.test(tipo))) tipo = 'vazia';
          const w = parede(lBaixo, u1, vP, u2, vP, z, H - laje, 'drywall', 'Parede (corredor ' + ld + ')');
          const dupla = tipo === 'reuniao' || tipo === 'aula' || tipo === 'laboratorio' || tipo === 'escada', lp = dupla ? 1.48 : 0.98, dl = u2 - u1, R = tipo === 'escada' ? retBaia(a, ld, i) : null;
          /* [339ª] a porta da escada cai na zona de saída do lance deste andar; a do banheiro, perto da ponta (como as salas pequenas) */
          const pos0 = R ? EB().portaEscadaU(ctx, R, k) - u1 : dupla ? dl / 2 : dl * 0.8, pos = Math.max(lp / 2 + 0.15, Math.min(dl - lp / 2 - 0.15, pos0));
          if (ctx && tipo !== 'vazia') (ctx.salas341 || (ctx.salas341 = [])).push({ k, z, ld, i, tipo, rot: rotSala(tipo), u1, u2, va, vb, portaU: u1 + pos, portaL: lp });   /* [341ª] salas para a elétrica */
          naParede('portas', lBaixo, w, pos, { tipo: dupla ? 'azul_visor_oval_dupla' : d.portaSala, largura: lp, altura: 2.145, alturaPeitoril: r6(z), abertura: ld === 'A' ? 'esquerda' : 'direita', nome: 'Porta (' + rotSala(tipo) + ')' });
          if (tipo === 'escada') { if (R && ehEsc(k + 1, ld, i)) EB().escadaInterna(ctx, R, k); }
          else if (/^banheiro/.test(tipo)) EB().banheiro(ctx, { sexo: tipo === 'banheiro_f' ? 'f' : 'm', k, z, u1: u1 + esp / 2, u2: u2 - esp / 2, vF: ld === 'A' ? esp / 2 : W - esp / 2, vC: ld === 'A' ? vP - esp / 2 : vP + esp / 2, vPar: vP, sgn: ld === 'A' ? 1 : -1, portaU: u1 + pos, portaL: lp });
          else if (lMob) mobiliar(tipo, lMob, u1 + esp / 2, va + esp / 2, u2 - esp / 2, vb - esp / 2, z, ld === 'A');
        }
        for (let i = 1; i < nV; i++) { const u = i * vao; if (u > uR0 + 0.5 && u < uR1 - 0.5) parede(lBaixo, u, va, u, vb, z, H - laje, 'drywall', 'Divisória ' + ld); }
      });
      /* pilares nas fachadas (todo eixo) e estruturas internas */
      const nI = Math.max(0, Math.round(p.internas)), vsI = nI === 2 ? [vC0, vC1] : nI === 1 ? [vC0 + wC / 2] : Array.from({ length: nI }, (_, j) => W * (j + 1) / (nI + 1));
      for (let i = 0; i <= nV; i++) {
        const u = i * vao;
        [0, W].forEach((vF) => obj(lPil, 'pilar', u, vF, 0.4, 0.65, H - laje, z, 0, { nome: 'Pilar', cor: '#9aa4b2' }));
        vsI.forEach((vI) => obj(lPil, 'pilar', u, vI, 0.3, 0.3, H - laje, z, 0, { nome: 'Pilar (estrutura interna)', cor: '#9aa4b2' }));
        if (lVigasP) [[0, W / 2], [W / 2, W]].forEach(([x, y]) => obj(lVigasP, 'viga', u, (x + y) / 2, 0.4, y - x, 0.75, z - laje - 0.75, 0, { nome: 'Viga (piso)', cor: '#9aa4b2' }));
      }
      /* vigas do andar: ao longo do corredor, em cima das paredes dele */
      for (let i = 0; i < nV; i++) [vC0, vC1].forEach((vP) => obj(lVigasA, 'viga', i * vao + vao / 2, vP, vao, 0.185, 0.4, zt - 0.4, 0, { nome: 'Viga (andar ' + g + ')', cor: '#9aa4b2' }));
      /* laje (pisos acima do térreo): 3 placas por vão — salas A, corredor, salas B — seguindo o corredor DESTE andar */
      /* [339ª] onde a escada do andar de baixo chega, a laje é recortada no vão (o patamar de chegada da escada fecha o resto) */
      const furos = []; if (lPiso && ctx && k > 0) ['A', 'B'].forEach((ld) => { for (let i = 0; i < nV; i++) if (ehEsc(k - 1, ld, i) && ehEsc(k, ld, i)) { const R = retBaia(p.and[k - 1], ld, i); if (R) furos.push(R); } });
      if (lPiso) for (let i = 0; i < nV; i++) [[0, vC0], [vC0, vC1], [vC1, W]].forEach(([x, y]) => {
        if (y - x <= 0.05) return; let pcs = [{ u0: i * vao, u1: (i + 1) * vao, v0: x, v1: y }]; furos.forEach((h) => { pcs = [].concat(...pcs.map((r) => menos(r, h))); });
        pcs.forEach((r) => { if (r.u1 - r.u0 > 0.05 && r.v1 - r.v0 > 0.05) obj(lPiso, 'piso', (r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2, r.u1 - r.u0, r.v1 - r.v0, laje, z - laje, 0, { nome: pcs.length > 1 ? 'Piso (recorte da escada)' : 'Piso', cor: '#b0b0b0', acabamento: 'liso' }); });
      });
    }
    /* telhado */
    if (d.telhado) {
      const zr = nA * H, gT = 'telhado', aT = p.and[nA - 1];
      cam(gT, 'medidas');
      const lQS = d.quebraSol ? cam(gT, 'viga (quebra-sol)') : null, lCal = cam(gT, 'viga-calha'), lEm = cam(gT, 'emendas'), lVc = cam(gT, 'vigas (telhado, cima)'), lJd = cam(gT, 'junta de dilatação'), lVb = cam(gT, 'vigas (telhado, baixo)'), lFo = d.forro ? cam(gT, 'forro') : null;
      if (lQS) for (let i = 0; i < nV; i++) [0, W].forEach((vF, iF) => obj(lQS, 'viga-parapeito', i * vao + vao / 2, vF + (iF ? 0.6 : -0.6), vao, 0.08, 2.15, zr - 0.86, iF ? Math.PI : 0, { nome: 'Viga (quebra-sol)', cor: '#a7a9a8', parapeito: parap }));
      for (let i = 0; i <= nV; i++) obj(lVc, 'viga', i * vao, W / 2, 0.4, W, 0.6, zr - 0.6, 0, { nome: 'Viga (telhado, cima)', cor: '#9aa4b2' });
      [0, L].forEach((u) => { obj(lVb, 'viga', u, W / 2, 0.375, W, 0.375, zr - 0.975, 0, { nome: 'Viga (telhado, baixo)', cor: '#9aa4b2' }); obj(lJd, 'viga', u, W / 2, 0.355, W, 0.025, zr - 0.005, 0, { nome: 'Junta de dilatação', cor: '#7a7f86' }); });
      const nCol = Math.max(1, Math.ceil(W / 6.64)), wCol = W / nCol, nLin = Math.max(1, Math.round(L / 1.25)), pLin = L / nLin;
      for (let c = 0; c < nCol; c++) for (let j = 0; j < nLin; j++) {
        obj(lCal, 'viga-calha', j * pLin + pLin / 2, c * wCol + wCol / 2, wCol, pLin, 0.54, zr + 0.6, Math.PI / 2, { nome: 'Viga-calha', cor: '#a7a9a8', modelo: 'v_6m', vigaCalha: { tipo: 'V', espessura: 0.1, fundo: 0.245, gomoDist: 1.25, gomoEsp: 0.12, gomoSaliencia: 0.04, gomos: false, projecao: 0.04, projEsp: 0.09 } });
        if (j > 0) obj(lEm, 'emenda-calha', j * pLin, c * wCol + wCol / 2, wCol, 0.08, 0.03, zr + 1.02, Math.PI / 2, { nome: 'Emenda', cor: '#ffffff', emenda: { lado: 'entre', abertura: 'baixo', espChapa: 0.003, rejunte: false, abasTopo: true, parafusos: false, fileiras: 2, acabamento: 'galvanizado', tipo: 'V', fundo: 0.245, espessura: 0.08, projecao: 0.08, projEsp: 0.08 } });
      }
      if (lFo) [[0, aT.corrA], [aT.corrA + aT.corrL, W]].forEach(([x, y]) => { if (y - x > 0.5) obj(lFo, 'forro-modular', L / 2, (x + y) / 2, L - esp, y - x - esp, 1, zr - laje - 1.03, 0, { nome: 'Forro', cor: '#f1efe8', modelo: 'isopor_120x49', forro: { removidas: [], entreforro: true, girado: true } }); });
    }
    if (ctx) { try { EB().escadaExterna(ctx); } catch (e) { console.warn('[EditorEdificio] escada externa', e); out.avisos.push('escada externa: ' + e.message); } try { EB().hidraulica(ctx); } catch (e) { console.warn('[EditorEdificio] hidráulica', e); out.avisos.push('água/esgoto: ' + e.message); } if (window.EdificioEletrica341) { try { EdificioEletrica341.gerar(ctx); } catch (e) { console.warn('[EditorEdificio] elétrica', e); out.avisos.push('elétrica: ' + e.message); } } }
    return out;
  }
  /* largura/profundidade no sentido do mapa: 'largura' segue u (eixo do comprimento) com ângulo 0 */
  function mobiliar(tipo, lay, u1, v1, u2, v2, z, ladoA) {
    if (tipo === 'vazia' || !lay) return;
    const add = (t, u, v, l, pf, h, ang, extra) => mobiliar._obj(lay, t, u, v, l, pf, h, z, ang, extra);
    const du = u2 - u1, dv = v2 - v1, uc = (u1 + u2) / 2, vm = (v1 + v2) / 2, vFach = ladoA ? v1 + 0.6 : v2 - 0.6, sgn = ladoA ? 1 : -1;
    const mesa = (u, v, ang, l, pf) => add('mesa', u, v, l || 1.2, pf || 0.6, 0.737, ang, { modelo: 'real_mesa2', cor: '#8a6a4a', nome: 'Mesa' });
    const cad = (u, v, ang) => add('cadeira', u, v, 0.45, 0.45, 0.9, ang, { nome: 'Cadeira' });
    const arm = (u, v, ang) => add('armario', u, v, 0.801, 0.451, 1.509, ang, { modelo: 'real_madeira1', material284: 'bib:mogno', nome: 'Armário', abertos: { 'porta:0': false, 'porta:1': false } });
    const quadro = (u, v, ang) => add('quadro', u, v, 1.2, 0.048, 1.17, ang, { modelo: 'real_madeira_120', cor: '#e8ecf2', nome: 'Quadro', elevacao: z + 1.04 });
    const fA = ladoA ? 0 : Math.PI;   /* virado para o corredor */
    if (tipo === 'gabinete') {
      mesa(uc, vFach + sgn * 0.6, fA); cad(uc, vFach, fA); cad(uc, vFach + sgn * 1.35, fA + Math.PI);
      arm(u1 + 0.25, v1 + dv * 0.35, Math.PI / 2); arm(u1 + 0.25, v1 + dv * 0.65, Math.PI / 2);
    } else if (tipo === 'escritorio') {
      const nu = Math.max(1, Math.floor((du - 1.2) / 1.9)), nv = Math.max(1, Math.floor((dv - 1.6) / 2.1));
      for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const u = u1 + 0.9 + (a + 0.5) * ((du - 1.8) / nu), v = (ladoA ? v1 + 0.9 : v2 - 0.9) + sgn * (b + 0.3) * ((dv - 1.6) / nv); mesa(u, v + sgn * 0.35, fA); cad(u, v - sgn * 0.15, fA); }
      for (let a = 0; a < Math.min(4, Math.floor(dv / 1.0)); a++) arm(u2 - 0.25, v1 + 0.6 + a * 0.85, -Math.PI / 2);
    } else if (tipo === 'reuniao') {
      const nM = Math.max(1, Math.min(4, Math.floor((du - 2.6) / 1.55)));
      for (let a = 0; a < nM; a++) mesa(uc + (a - (nM - 1) / 2) * 1.55, vm, 0, 1.55, 0.75);
      for (let a = 0; a < nM * 2; a++) { const u = uc + (a - (nM * 2 - 1) / 2) * 0.775; cad(u, vm - 0.75, 0); cad(u, vm + 0.75, Math.PI); }
      cad(uc - nM * 0.775 - 0.45, vm, -Math.PI / 2); cad(uc + nM * 0.775 + 0.45, vm, Math.PI / 2);
      quadro(u1 + 0.05, vm, Math.PI / 2);
    } else if (tipo === 'aula') {
      /* quadro e mesa do professor na parede da esquerda do vão; carteiras (mesa + cadeira) em fileiras viradas para o quadro */
      quadro(u1 + 0.05, vm, Math.PI / 2); mesa(u1 + 1.1, vm, Math.PI / 2); cad(u1 + 0.6, vm, Math.PI / 2);
      const nCol = Math.max(1, Math.floor((dv - 1.0) / 1.0)), nFil = Math.max(1, Math.floor((du - 2.6) / 1.1));
      for (let f = 0; f < nFil; f++) for (let c = 0; c < nCol; c++) { const u = u1 + 2.4 + f * 1.1, v = v1 + 0.5 + (c + 0.5) * ((dv - 1.0) / nCol); add('mesa', u, v, 0.45, 0.6, 0.72, Math.PI / 2, { modelo: 'real_mesa2', cor: '#8a6a4a', nome: 'Carteira' }); cad(u + 0.45, v, -Math.PI / 2); }
    } else if (tipo === 'laboratorio') {
      /* bancadas nas paredes do fundo e da fachada e uma ilha no meio */
      const nb = Math.max(1, Math.floor((du - 1.0) / 1.55));
      for (let a = 0; a < nb; a++) { const u = u1 + 0.5 + (a + 0.5) * ((du - 1.0) / nb); add('mesa', u, ladoA ? v1 + 0.45 : v2 - 0.45, 1.55, 0.75, 0.9, fA, { modelo: 'real_mesa2', cor: '#c9ccd1', nome: 'Bancada' }); cad(u, ladoA ? v1 + 1.1 : v2 - 1.1, fA + Math.PI); }
      if (dv > 4.2) for (let a = 0; a < Math.max(1, nb - 1); a++) { const u = uc + (a - (Math.max(1, nb - 1) - 1) / 2) * 1.55; add('mesa', u, vm, 1.55, 0.9, 0.9, 0, { modelo: 'real_mesa2', cor: '#c9ccd1', nome: 'Bancada (ilha)' }); }
      arm(u2 - 0.25, v1 + dv * 0.5, -Math.PI / 2);
    }
  }

  /* ═════════ inserir no mapa (aba nova ou pasta dentro da aba/pasta escolhida) ═════════ */
  function inserir(p) {
    const mv = MV(), m = mv && mv._map, TT = T(); if (!m || !TT) { toast('Abra um mapa na Planta baixa para gerar o prédio.', 'warn'); return null; }
    p = Object.assign({}, p);
    if (p.x0 == null || p.y0 == null) { const b = m.bounds || {}; p.x0 = Number.isFinite(b.maxX) ? Math.ceil(b.maxX + 10) : 0; p.y0 = Number.isFinite(b.minY) ? Math.floor(b.minY) : 0; }
    const g = gerar(p); let r = null;
    const aplicar = () => {
      const destino = p.destino && TT.no(m, p.destino) ? p.destino : null;
      const raiz = { id: uid(destino ? 'lgrp' : 'laba'), tipo: destino ? 'grupo' : 'aba', nome: 'prédio ' + p.nome, pai: destino, visivel: true, formato: destino ? 'pasta' : 'arvore', estilo: 'grade', alternar: 'segurar', expandido: false, criadoEm: Date.now() };
      if (!Array.isArray(m.camadasNos)) m.camadasNos = []; m.camadasNos.push(raiz);
      /* [339ª] pastas aninhadas: "escadas/patamar" fica dentro de "escadas" (o nome da pasta é a última parte do caminho) */
      const grupos = {}, paiDe = (nm) => { const i = nm.lastIndexOf('/'); return i < 0 ? raiz.id : grupos[nm.slice(0, i)].id; }, folha = (nm) => nm.slice(nm.lastIndexOf('/') + 1);
      g.ordemGrupos.forEach((nm) => { const n = { id: uid('lgrp'), tipo: 'grupo', nome: (p.nomes && p.nomes['@' + nm]) || folha(nm), pai: paiDe(nm), visivel: !(p.vis && p.vis['@' + nm] === false), formato: 'pasta', estilo: 'grade', alternar: 'segurar', expandido: false, criadoEm: Date.now() }; m.camadasNos.push(n); grupos[nm] = n; });
      if (!Array.isArray(m.layers)) m.layers = [];
      const ordem = {}; Object.values(g.camadas).forEach((c) => { const pai = c.grupo ? grupos[c.grupo].id : raiz.id; m.layers.push({ id: c.id, nome: c.nome, visivel: c.visivel, opacidade: 255, criadoEm: Date.now(), grupoPai: pai }); (ordem[pai] || (ordem[pai] = [])).push('c:' + c.id); });
      if (!m.camadasOrdem || typeof m.camadasOrdem !== 'object') m.camadasOrdem = {};
      m.camadasOrdem[raiz.id] = (ordem[raiz.id] || []).concat(g.ordemGrupos.filter((nm) => nm.indexOf('/') < 0).map((nm) => 'n:' + grupos[nm].id));
      g.ordemGrupos.forEach((nm) => { m.camadasOrdem[grupos[nm].id] = (ordem[grupos[nm].id] || []).concat(g.ordemGrupos.filter((x) => x.lastIndexOf('/') > 0 && x.slice(0, x.lastIndexOf('/')) === nm).map((x) => 'n:' + grupos[x].id)); });
      const lst = TT.lista(m, destino).filter((c) => c !== 'n:' + raiz.id); lst.push('n:' + raiz.id); TT.definirLista(m, destino, lst);
      ['walls', 'portas', 'janelas', 'objects', 'medidas2d'].forEach((k) => { if (!Array.isArray(m[k])) m[k] = []; g[k].forEach((e) => m[k].push(e)); });
      try { TT.normalizar && TT.normalizar(m); } catch (e) { /* ignora */ }
      try { Mapping.recalcBounds(m); } catch (e) { /* ignora */ }
      r = { raiz, n: g.walls.length + g.portas.length + g.janelas.length + g.objects.length + g.medidas2d.length, camadas: Object.keys(g.camadas).length };
      return true;
    };
    if (mv._camadasAplicar) mv._camadasAplicar('🏢 Prédio "' + p.nome + '" gerado', aplicar); else { aplicar(); mv._saveMap && mv._saveMap('prédio gerado'); }
    if (r) { toast('🏢 Prédio "' + p.nome + '" gerado: ' + r.camadas + ' camadas, ' + r.n + ' peças — ' + fm(g.L) + ' × ' + fm(g.W) + ' m, ' + g.nA + ' andar(es). Ctrl+Z desfaz.' + (g.avisos.length ? ' Avisos: ' + g.avisos.slice(0, 3).join(' · ') : ''), g.avisos.length ? 'warn' : 'ok', g.avisos.length ? 9000 : 5000); try { mv._renderer && (mv._renderer.view.cx = p.x0 + (p.orientacao === 'vertical' ? -g.W / 2 : g.L / 2), mv._renderer.view.cy = p.y0 + (p.orientacao === 'vertical' ? g.L / 2 : g.W / 2)); mv._redrawDirty = true; } catch (e) { /* ignora */ } }
    return r;
  }

  /* ═════════ janela do editor ═════════ */
  let jan = null, st = null, est = null, raf = 0, orb = { ang: -0.8, alt: 0.55, dist: 1 }, abaPrev = '2d', andarPrev = 0, sujo3D = true, ultG = null;
  function opcoesDestino() {
    const m = MV() && MV()._map, TT = T(); if (!m || !TT) return '<option value="">Nova aba (na raiz)</option>';
    const linhas = ['<option value="">Nova aba (na raiz)</option>'];
    const andar = (pai, nivel) => TT.lista(m, pai).forEach((k) => { if (!k.startsWith('n:')) return; const n = TT.no(m, k.slice(2)); if (!n) return; linhas.push('<option value="' + esc(n.id) + '"' + (st.destino === n.id ? ' selected' : '') + '>' + '  '.repeat(nivel) + (n.tipo === 'aba' ? '🗂️ aba ' : '📁 pasta ') + esc(n.nome) + ' (dentro, como pasta)</option>'); if (nivel < 4) andar(n.id, nivel + 1); });
    try { andar(null, 0); } catch (e) { /* ignora */ }
    return linhas.join('');
  }
  function abrir() {
    if (jan && jan.isConnected) { jan.remove(); jan = null; parar3D(); return; }
    st = st ? ajustar(st) : deExemplo('if_o');
    css();
    jan = document.createElement('div'); jan.className = 'eif337'; jan.setAttribute('role', 'dialog');
    jan.innerHTML = '<div class="eCab"><b>🏢 Editor de prédios</b><span class="eSub">blocos de salas, clínica, alojamento, pavilhão, galpão, uso misto…</span><span style="flex:1"></span><button type="button" class="icon-btn sm" data-a="fechar" title="Fechar">✕</button></div>'
      + '<div class="eCorpo"><div class="eForm"></div><div class="ePrev"><div class="eAbas"><button type="button" data-p="2d">🗺️ Prévia 2D</button><button type="button" data-p="3d">🧊 Prévia 3D</button><select data-andar title="Andar mostrado na prévia 2D"></select><span class="eDica" data-dica3d style="margin-left:auto">arraste para girar · roda do mouse aproxima</span></div><div class="eTela"><canvas class="e2d"></canvas><div class="e3d"></div></div><div class="eInfo"></div></div></div>'
      + '<div class="eRod"><span class="eResumo"></span><button type="button" class="btn sm" data-a="gerar">🏗️ Gerar no mapa</button></div>';
    document.body.appendChild(jan);
    ['pointerdown', 'mousedown', 'click', 'wheel', 'keydown', 'keyup'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(jan, jan.querySelector('.eCab'), {}); } catch (e) { /* ignora */ }
    try { if (window.Utils && Utils.bringToFront) Utils.bringToFront(jan); } catch (e) { /* ignora */ }
    jan.querySelector('[data-a="fechar"]').onclick = () => { jan.remove(); jan = null; parar3D(); };
    jan.querySelector('[data-a="gerar"]').onclick = () => { if (inserir(st)) { st.x0 = null; st.y0 = null; } };
    jan.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { abaPrev = b.dataset.p; prev(); }; });
    jan.querySelector('[data-andar]').onchange = (e) => { andarPrev = +e.target.value; prev(); };
    form(); prev();
  }
  /** seções recolhíveis (o estado aberto/fechado fica guardado entre as redesenhadas) */
  const abertas = { ex: true, onde: true, est: true, andares: true, esc: false, banh: false, hid: false, det: false, cam: false };
  const secao = (id, titulo, corpo) => '<details class="eGrupo" data-sec="' + id + '"' + (abertas[id] ? ' open' : '') + '><summary>' + titulo + '</summary>' + corpo + '</details>';
  function form() {
    const f = jan.querySelector('.eForm'), sc = f.scrollTop;
    const c = (id, rot, val, tit) => '<label class="eCampo" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="text" inputmode="decimal" data-k="' + id + '" value="' + esc(String(val).replace('.', ',')) + '"></label>';
    const selO = (lista, v) => lista.map(([k, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
    let h = secao('ex', '🏙️ Prédios de exemplo', '<div class="eExs">' + EXEMPLOS.map((e) => '<button type="button" class="eEx' + (st.exemplo === e.id ? ' on' : '') + '" data-ex="' + e.id + '" title="' + esc(e.desc) + '"><b>' + esc(e.nome) + '</b><small>' + esc(e.desc) + '</small></button>').join('') + '</div><div class="eDica">Escolher um exemplo preenche tudo (estrutura, andares, salas e detalhes); depois é só ajustar.</div>');
    h += secao('onde', '📍 Onde e nome', '<label class="eCampo" title="Onde a construção entra: uma aba nova na raiz, ou uma pasta dentro da aba/pasta escolhida"><span>Inserir em</span><select data-k="destino">' + opcoesDestino() + '</select></label>'
      + '<label class="eCampo" title="Nome do prédio: vira o nome da aba/pasta (&quot;prédio …&quot;) e entra na descrição"><span>Nome</span><input type="text" data-k="nome" value="' + esc(st.nome) + '"></label>'
      + '<label class="eCampo" title="Horizontal: o comprimento corre da esquerda para a direita na planta (as entradas ficam nas pontas esquerda e direita). Vertical: de cima para baixo."><span>Comprimento</span><select data-k="orientacao"><option value="horizontal"' + (st.orientacao !== 'vertical' ? ' selected' : '') + '>Horizontal (←→)</option><option value="vertical"' + (st.orientacao === 'vertical' ? ' selected' : '') + '>Vertical (↑↓)</option></select></label>'
      + '<div class="eDica">O canto do prédio fica logo à direita do que já está no mapa (dá para mover depois com "✥ Mover tudo junto" na aba/pasta).</div>');
    h += secao('est', '🏗️ Estrutura', c('pilares', 'Pilares por fachada', st.pilares, 'Pilares em cada fachada. O comprimento = (pilares − 1) × espaçamento') + c('vao', 'Espaçamento (m)', st.vao, 'Distância entre eixos de pilares (IF: 7,5 m)')
      + '<div class="eDica">Comprimento: ' + fm((Math.round(st.pilares) - 1) * st.vao) + ' m (' + (Math.round(st.pilares) - 1) + ' vãos)</div>' + c('largura', 'Largura entre fachadas (m)', st.largura, 'Distância entre as fachadas A e B (IF: 17,3 m)')
      + c('internas', 'Estruturas internas por eixo', st.internas, 'Pilares de dentro em cada eixo (2 = nas paredes do corredor, como no IF; 1 = no meio do corredor; 0 = nenhum; mais = espalhados na largura)')
      + c('andares', 'Andares', st.andares, 'Térreo + andares de cima (IF: 2)') + c('peDireito', 'Piso a piso (m)', st.peDireito, 'Altura de um andar, do piso ao piso de cima (IF: 3,66 m)') + c('laje', 'Laje (m)', st.laje, 'Espessura da laje (IF: 0,13 m)') + c('esp', 'Paredes (m)', st.esp, 'Espessura das paredes (IF: 0,19 m)'));
    /* andares: corredor, entradas, salões e salas por vão */
    const nV = Math.max(1, Math.round(st.pilares) - 1);
    let ha = '<div class="eDica">Cada andar tem o seu corredor (no meio ou mais para um lado), as suas entradas e um salão opcional junto de cada entrada (como no térreo do bloco L).</div>';
    for (let k = st.andares - 1; k >= 0; k--) {
      const a = st.and[k], meio = (st.largura - a.corrL) / 2, pos = a.corrA <= meio - 0.3 ? 'lado A' : a.corrA >= meio + 0.3 ? 'lado B' : 'meio';
      ha += '<div class="eAndar"><div class="eAndarCab">' + nomeNivel(k) + (k > 0 ? ' <button type="button" class="eMini" data-copiar="' + k + '" title="Copia tudo do andar de baixo para este">⇧ igual ao de baixo</button>' : '') + '</div>'
        + '<label class="eCampo" title="Onde fica o corredor: arraste para o lado A ou B (no meio = ' + fm(meio) + ' m da fachada A)"><span>Corredor (' + pos + ')</span><input type="range" data-a="' + k + '|corrA" min="0.5" max="' + fm(st.largura - a.corrL - 0.5).replace(',', '.') + '" step="0.01" value="' + a.corrA + '" style="width:110px"><input type="text" inputmode="decimal" data-a="' + k + '|corrA" value="' + fm(a.corrA) + '" style="width:58px" title="Distância da fachada A até o corredor (m)"></label>'
        + '<div class="eLinha"><button type="button" class="eMini" data-corr="' + k + '|A">◧ lado A</button><button type="button" class="eMini" data-corr="' + k + '|M">▣ meio</button><button type="button" class="eMini" data-corr="' + k + '|B">◨ lado B</button>' + '<label class="eCampo" style="margin-left:auto"><span>largura</span><input type="text" inputmode="decimal" data-a="' + k + '|corrL" value="' + fm(a.corrL) + '" style="width:52px"></label></div>'
        + '<div class="eLinha"><label class="eChk"><input type="checkbox" data-a="' + k + '|entEsq"' + (a.entEsq ? ' checked' : '') + '> entrada à esquerda</label><label class="eChk"><input type="checkbox" data-a="' + k + '|entDir"' + (a.entDir ? ' checked' : '') + '> entrada à direita</label></div>'
        + '<div class="eLinha"><label class="eCampo" title="Salão junto da ponta esquerda: sem corredor nem salas, fechado por uma parede de lado a lado com porta dupla (0 = sem salão)"><span>salão à esquerda (m)</span><input type="text" inputmode="decimal" data-a="' + k + '|salaoEsq" value="' + fm(a.salaoEsq) + '" style="width:52px"></label><label class="eCampo" title="Salão junto da ponta direita (0 = sem salão)"><span>à direita (m)</span><input type="text" inputmode="decimal" data-a="' + k + '|salaoDir" value="' + fm(a.salaoDir) + '" style="width:52px"></label></div>'
        + '<div class="eLinha"><span class="eDica">todas as salas:</span><select data-todas="' + k + '|A" title="Muda todas as salas do lado A deste andar"><option value="">lado A…</option>' + selO(TIPOS_SALA, '') + '</select><select data-todas="' + k + '|B" title="Muda todas as salas do lado B deste andar"><option value="">lado B…</option>' + selO(TIPOS_SALA, '') + '</select></div>'
        + '<div class="eSalas"><table><tr><th></th>' + Array.from({ length: nV }, (_, i) => { const u1 = i * st.vao, u2 = u1 + st.vao, sal = u2 <= (+a.salaoEsq || 0) + 1.2 || u1 >= nV * st.vao - (+a.salaoDir || 0) - 1.2; return '<th' + (sal ? ' class="eSal" title="vão dentro do salão"' : '') + '>vão ' + (i + 1) + '</th>'; }).join('') + '</tr>';
      ['A', 'B'].forEach((ld) => { ha += '<tr><td>' + ld + '</td>' + Array.from({ length: nV }, (_, i) => '<td><select data-sala="' + k + '|' + ld + '|' + i + '">' + selO(TIPOS_SALA, a.salas[ld][i]) + '</select></td>').join('') + '</tr>'; });
      ha += '</table></div></div>';
    }
    h += secao('andares', '🏬 Andares (corredor, entradas, salões e salas)', ha);
    /* [339ª] escadas e rampas, banheiros, água e esgoto */
    if (EB()) {
      const E = st.esc, Bh = st.banh, Hd = st.hid, nc = (grp, k, rot, val, tit) => '<label class="eCampo" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="text" inputmode="decimal" data-' + grp + '="' + k + '" value="' + esc(String(val).replace('.', ',')) + '"></label>';
      const sl = (grp, k, rot, lista, val, tit) => '<label class="eCampo" title="' + esc(tit || '') + '"><span>' + rot + '</span><select data-' + grp + '="' + k + '">' + selO(lista, val) + '</select></label>';
      const cb = (grp, k, rot, val, tit) => '<label class="eChk" title="' + esc(tit || '') + '"><input type="checkbox" data-' + grp + '="' + k + '"' + (val ? ' checked' : '') + '> ' + rot + '</label>';
      const nEsc = st.and.reduce((n, a) => n + ['A', 'B'].reduce((m, ld) => m + a.salas[ld].filter((t) => t === 'escada').length, 0), 0), nBan = st.and.reduce((n, a) => n + ['A', 'B'].reduce((m, ld) => m + a.salas[ld].filter((t) => /^banheiro/.test(t)).length, 0), 0);
      const tif = E.tipo === 'if' || E.tipo === 'rampa_if', rp = E.tipo === 'rampa' || E.tipo === 'rampa_if';
      h += secao('esc', '🪜 Escadas e rampas', '<div class="eDica">Dentro do prédio: marque <b>🪜 Escada</b> no mesmo vão em dois andares seguidos (o de baixo sobe, o de cima recebe a chegada e a laje do vão é recortada) — ' + nEsc + ' vão(s) marcados. Fora: um bloco junto da ponta, na linha do corredor (a porta da ponta vira saída em todos os andares).</div>'
        + sl('esc', 'tipo', 'Tipo', EB().ESC_TIPOS, E.tipo, 'Os tipos "como no IF" usam as peças das abas escadas e rampa do IF-mapa (2 lances, um para cada lado); dentro de um vão eles viram "vai e volta" com o mesmo estilo')
        + sl('esc', 'externa', 'Bloco externo', [['nenhuma', 'Nenhum'], ['esquerda', 'Na ponta esquerda'], ['direita', 'Na ponta direita'], ['ambas', 'Nas duas pontas']], E.externa, 'Escada/rampa do lado de fora, encostada na ponta do prédio')
        + (tif ? '<div class="eDica">Como no IF: 2 lances fixos (1,87 + 1,79 m num andar de 3,66 m — as alturas acompanham o piso a piso).</div>' : nc('esc', 'lances', 'Lances por andar', E.lances, 'Quantos lances de um andar para o outro (no IF são 2: um para cada lado)'))
        + (tif ? '' : nc('esc', 'largura', 'Largura do lance (m)', E.largura, 'NBR 9077: 1,10 m ou mais em saídas de emergência; IF: 1,55 m') + nc('esc', 'patamar', 'Patamar (m)', E.patamar, 'Profundidade do patamar (≥ largura do lance; NBR 9050: ≥ 1,20 m)')
          + (rp ? nc('esc', 'inclinacao', 'Inclinação da rampa (%)', E.inclinacao, 'NBR 9050: até 8,33 % (1:12)') : nc('esc', 'espelho', 'Espelho máximo (m)', E.espelho, 'Altura máxima de cada degrau (16–18 cm)') + nc('esc', 'pisada', 'Pisada (m)', E.pisada, 'Profundidade do degrau (28–32 cm; IF: 30 cm). Fórmula de Blondel: 2 espelhos + 1 pisada ≈ 63–64 cm')))
        + '<div class="eLinha">' + cb('esc', 'corrimao', 'Guarda-corpo/corrimão', E.corrimao) + (tif || rp ? '' : cb('esc', 'bocel', 'Bocel nos degraus', E.bocel)) + '</div>');
      h += secao('banh', '🚻 Banheiros', '<div class="eDica">Marque <b>🚺 Banheiro feminino</b> ou <b>🚹 Banheiro masculino</b> nos vãos (' + nBan + ' marcados). Estas opções valem para todos os banheiros do prédio.</div>'
        + sl('banh', 'layout', 'Disposição', [['fachada', 'Cabines na fachada; pias e mictórios no corredor'], ['lateral', 'Cabines na parede do fundo; pias na fachada'], ['dois_lados', 'Cabines dos dois lados; pias na parede da porta']], Bh.layout)
        + nc('banh', 'cabines', 'Cabines (0 = cabe quantas)', Bh.cabines, 'Quantidade de cabines (vaso ou box) por banheiro')
        + nc('banh', 'chuveiros', 'Box com chuveiro no lugar do vaso', Bh.chuveiros, 'Quantas cabines viram box com chuveiro (−1 = todas)')
        + sl('banh', 'chuvLado', 'Onde ficam os chuveiros', [['fundo', 'No fundo (longe da porta)'], ['entrada', 'Perto da entrada']], Bh.chuvLado)
        + sl('banh', 'chuvTipo', 'Box', [['ts_chuveiro', 'Divisória TS com porta'], ['vidro_correr', 'Vidro temperado de correr'], ['cortina', 'Cortina com varão']], Bh.chuvTipo)
        + sl('banh', 'vaso', 'Vaso', [['vaso_valvula', 'Com válvula de descarga (comercial)'], ['vaso_caixa_acoplada', 'Caixa acoplada'], ['vaso_caixa_elevada', 'Caixa elevada (cordinha)'], ['vaso_caixa_externa', 'Caixa externa com desvio']], Bh.vaso)
        + sl('banh', 'mictorios', 'Mictórios (masculino)', [['louca', 'Individuais de louça (com divisória)'], ['coletivo', 'Coletivo de inox'], ['nenhum', 'Nenhum']], Bh.mictorios)
        + sl('banh', 'lavatorio', 'Pias', [['bancada', 'Bancada de granito com cubas'], ['suspenso', 'Lavatórios suspensos']], Bh.lavatorio)
        + sl('banh', 'armarios', 'Armários (roupeiros)', [['nenhum', 'Nenhum'], ['parede', 'Encostados na parede'], ['central', 'No meio (costas com costas)']], Bh.armarios)
        + sl('banh', 'bancos', 'Bancos para aguardar', [['nenhum', 'Nenhum'], ['parede', 'Encostados na parede'], ['central', 'No meio']], Bh.bancos)
        + sl('banh', 'placa', 'Placa (feminino/masculino)', [['parede', 'Na parede, ao lado da entrada'], ['porta', 'Na porta'], ['ambas', 'Na parede e na porta'], ['nenhuma', 'Sem placa']], Bh.placa)
        + sl('banh', 'acionamento', 'Acionamento', [['manual', 'Manual'], ['sensor', 'Sensor']], Bh.acionamento)
        + '<div class="eLinha">' + cb('banh', 'pcd', 'Cabine PCD', Bh.pcd, 'Cabine acessível de 1,60 × 1,70 m com barra de apoio, perto da entrada') + cb('banh', 'acessorios', 'Acessórios', Bh.acessorios, 'Espelho, saboneteiras, papel toalha, lixeira e papel higiênico') + cb('banh', 'piso', 'Piso lajotado', Bh.piso) + '</div>');
      h += secao('hid', '💧 Água e esgoto', '<div class="eDica">Gerados para os banheiros: ramais de cada peça, coletor DN 100, tubo de queda no canto do banheiro, caixas de inspeção do lado de fora e o destino; água do reservatório na cobertura pelas prumadas e ramais junto do teto. Tudo na pasta "hidráulica".</div>'
        + '<div class="eLinha">' + cb('hid', 'esgoto', 'Esgoto', Hd.esgoto) + cb('hid', 'ventilacao', 'Ventilação acima do telhado', Hd.ventilacao) + cb('hid', 'agua', 'Água fria', Hd.agua) + '</div>'
        + sl('hid', 'destino', 'Destino do esgoto', [['rede_publica', 'Rede pública (poço de visita)'], ['fossa_filtro', 'Fossa séptica + filtro anaeróbio'], ['biodigestor', 'Biodigestor']], Hd.destino)
        + sl('hid', 'material', 'Tubos de esgoto', [['pvc', 'PVC série normal'], ['pvc_reforcado', 'PVC série reforçada']], Hd.material)
        + sl('hid', 'reservatorio', 'Reservatório', [['polietileno_1000', "Caixa d'água 1000 L"], ['polietileno_5000', "Caixa d'água 5000 L"], ['concreto_superior', 'Reservatório de concreto']], Hd.reservatorio)
        + sl('hid', 'ramal', 'Ramais de água', [['pvc25', 'PVC soldável DN 25'], ['pvc32', 'PVC soldável DN 32'], ['ppr25', 'PPR DN 25']], Hd.ramal));
    }
    if (window.EdificioEletrica341) h += EdificioEletrica341.secaoHtml(st, { secao, esc, selO, nomeNivel });   /* [341ª] ⚡ Elétrica (por andar) */
    const dt = st.det, ck = (k, rot, tit) => '<label class="eChk" title="' + esc(tit || '') + '"><input type="checkbox" data-d="' + k + '"' + (dt[k] ? ' checked' : '') + '> ' + rot + '</label>';
    h += secao('det', '🧱 Detalhes', '<label class="eCampo"><span>Janela das fachadas</span><select data-d="janela">' + selO(JANELAS, dt.janela) + '</select></label>'
      + '<label class="eCampo" title="Altura do peitoril (do piso até a janela)"><span>Peitoril (m)</span><input type="text" inputmode="decimal" data-d="peitoril" value="' + fm(dt.peitoril) + '"></label>'
      + '<label class="eCampo"><span>Altura da janela (m)</span><input type="text" inputmode="decimal" data-d="hJanela" value="' + fm(dt.hJanela) + '"></label>'
      + '<label class="eCampo" title="Porta das salas pequenas (as de reunião, aula e laboratório usam a dupla)"><span>Porta das salas</span><select data-d="portaSala">' + selO(PORTAS_SALA, dt.portaSala) + '</select></label>'
      + '<div class="eCols">' + ck('telhado', 'Telhado (viga-calha)') + ck('quebraSol', 'Quebra-sóis no telhado') + ck('parapeito', 'Viga-parapeito no térreo') + ck('peitoris', 'Peitoris (pingadeiras)') + ck('forro', 'Forro no último andar') + ck('mobilia', 'Mobília das salas') + '</div>');
    h += secao('cam', '🗂️ Árvore de camadas (ver nas prévias e nomes)', '<div class="eDica">É a árvore que será criada. Desmarcar esconde nas prévias 2D e 3D e a camada (ou pasta) nasce oculta no mapa; o nome pode ser trocado aqui.</div><div class="eArv" data-arv></div>');
    f.innerHTML = h; f.scrollTop = sc;
    f.querySelectorAll('details[data-sec]').forEach((dd) => dd.addEventListener('toggle', () => { abertas[dd.dataset.sec] = dd.open; }));
    f.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => { st = deExemplo(b.dataset.ex, { nome: st.nome, destino: st.destino, orientacao: st.orientacao }); form(); mudou(); }));
    f.querySelectorAll('[data-k]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.k;
      if (['destino', 'nome', 'orientacao'].includes(k)) st[k] = el.value;
      else { const lim = { pilares: [2, 40], vao: [2, 20], largura: [4, 60], internas: [0, 6], andares: [1, 12], peDireito: [2.4, 8], laje: [0.05, 0.5], esp: [0.08, 0.5] }[k] || [0, 1e6]; let v = num(el.value, st[k]); v = Math.max(lim[0], Math.min(lim[1], v)); if (k === 'pilares' || k === 'andares' || k === 'internas') v = Math.round(v); st[k] = v; }
      ajustar(st); if (['pilares', 'andares', 'vao', 'largura'].includes(k)) form(); mudou();
    }));
    f.querySelectorAll('[data-a]').forEach((el) => el.addEventListener(el.type === 'range' ? 'input' : 'change', () => {
      const [ks, campo] = el.dataset.a.split('|'), a = st.and[+ks];
      if (el.type === 'checkbox') a[campo] = el.checked;
      else { let v = num(el.value, a[campo]); if (campo === 'corrL') v = Math.max(0.9, Math.min(st.largura - 1, v)); if (campo === 'salaoEsq' || campo === 'salaoDir') v = Math.max(0, Math.min((Math.round(st.pilares) - 1) * st.vao - 1, v)); a[campo] = v; }
      ajustar(st);
      if (el.type === 'range') { const t = f.querySelector('input[type="text"][data-a="' + ks + '|corrA"]'); if (t) t.value = fm(a.corrA); mudou(true); }
      else { form(); mudou(); }
    }));
    f.querySelectorAll('input[type="range"][data-a]').forEach((el) => el.addEventListener('change', () => { form(); mudou(); }));
    f.querySelectorAll('[data-corr]').forEach((b) => b.addEventListener('click', () => { const [ks, q] = b.dataset.corr.split('|'), a = st.and[+ks]; a.corrA = q === 'A' ? Math.min(5.4, st.largura / 3) : q === 'B' ? st.largura - a.corrL - Math.min(5.4, st.largura / 3) : (st.largura - a.corrL) / 2; ajustar(st); form(); mudou(); }));
    f.querySelectorAll('[data-copiar]').forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.copiar, de = st.and[k - 1]; st.and[k] = Object.assign({}, de, { salas: { A: de.salas.A.slice(), B: de.salas.B.slice() }, entEsq: st.and[k].entEsq, entDir: st.and[k].entDir }); form(); mudou(); }));
    f.querySelectorAll('[data-sala]').forEach((el) => el.addEventListener('change', () => {
      const [k, ld, i] = el.dataset.sala.split('|'); st.and[+k].salas[ld][+i] = el.value;
      /* [339ª] escada: o mesmo vão do andar de cima recebe a chegada (marcado junto, se ainda não estiver) */
      if (el.value === 'escada' && st.and[+k + 1] && st.and[+k + 1].salas[ld][+i] !== 'escada') { st.and[+k + 1].salas[ld][+i] = 'escada'; form(); toast('🪜 O mesmo vão do ' + nomeNivel(+k + 1) + ' também virou escada (é onde ela chega).', 'ok', 3500); }
      mudou();
    }));
    [['esc', 'esc'], ['banh', 'banh'], ['hid', 'hid']].forEach(([attr, chave]) => f.querySelectorAll('[data-' + attr + ']').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset[attr], o = st[chave], LIM = { lances: [1, 8, 1], largura: [0.8, 3], patamar: [0.9, 4], inclinacao: [2, 20], espelho: [0.12, 0.2], pisada: [0.24, 0.36], cabines: [0, 30, 1], chuveiros: [-1, 30, 1] };
      if (el.type === 'checkbox') o[k] = el.checked;
      else if (LIM[k]) { let v = num(el.value, o[k]); v = Math.max(LIM[k][0], Math.min(LIM[k][1], v)); if (LIM[k][2]) v = Math.round(v); o[k] = v; }
      else o[k] = el.value;
      form(); mudou();
    })));
    /* [341ª] ⚡ Elétrica */
    f.querySelectorAll('[data-ele]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.ele, o = st.ele || (st.ele = {}), LIM = { espLum: [1, 6], espTom: [1, 8] };
      if (el.type === 'checkbox') o[k] = el.checked; else if (LIM[k]) o[k] = Math.max(LIM[k][0], Math.min(LIM[k][1], num(el.value, o[k]))); else o[k] = k === 'tensao' ? +el.value : el.value;
      form(); mudou();
    }));
    f.querySelectorAll('[data-ele-andar]').forEach((el) => el.addEventListener('change', () => { const o = st.ele || (st.ele = {}), k = +el.dataset.eleAndar, set = new Set((o.andaresSem || []).map(Number)); if (el.checked) set.delete(k); else set.add(k); o.andaresSem = [...set]; mudou(); }));
    f.querySelectorAll('[data-todas]').forEach((el) => el.addEventListener('change', () => { if (!el.value) return; const [k, ld] = el.dataset.todas.split('|'); st.and[+k].salas[ld].fill(el.value); st.and[+k]['sala' + ld] = el.value; form(); mudou(); }));
    f.querySelectorAll('[data-d]').forEach((el) => el.addEventListener('change', () => { const k = el.dataset.d; st.det[k] = el.type === 'checkbox' ? el.checked : (['peitoril', 'hJanela'].includes(k) ? Math.max(0.2, Math.min(4, num(el.value, st.det[k]))) : el.value); form(); mudou(); }));
    arvore();
  }
  /** árvore de camadas (a mesma que será criada): ligar/desligar e renomear */
  function arvore() {
    const box = jan && jan.querySelector('[data-arv]'); if (!box) return;
    const g = ultG || gerar(Object.assign({}, st, { x0: 0, y0: 0 })), cams = Object.values(g.camadas);
    const conta = (id) => ['walls', 'portas', 'janelas', 'objects', 'medidas2d'].reduce((s, col) => s + g[col].filter((e) => e.layerId === id).length, 0);
    const linha = (c) => '<div class="eNo eCam"><input type="checkbox" data-vis="' + esc(c.chave) + '"' + (st.vis[c.chave] === false ? '' : ' checked') + ' title="Mostrar nas prévias (desmarcada: nasce oculta)"><input type="text" class="eNome" data-nome="' + esc(c.chave) + '" value="' + esc(c.nome) + '" title="Nome da camada (original: ' + esc(c.nomeOrig) + ')"><small>' + conta(c.id) + '</small></div>';
    let h = '<div class="eNo eRaiz">🗂️ prédio ' + esc(st.nome) + '</div>' + cams.filter((c) => !c.grupo).map(linha).join('');
    g.ordemGrupos.forEach((gr) => {
      const prof = gr.split('/').length - 1, ml = 'margin-left:' + (prof * 18) + 'px', off = gr.split('/').some((_, i, a) => st.vis['@' + a.slice(0, i + 1).join('/')] === false);
      h += '<div class="eNo eGr" style="' + ml + '"><input type="checkbox" data-vis="@' + esc(gr) + '"' + (st.vis['@' + gr] === false ? '' : ' checked') + ' title="Mostrar a pasta inteira nas prévias">📁 <input type="text" class="eNome" data-nome="@' + esc(gr) + '" value="' + esc((st.nomes && st.nomes['@' + gr]) || gr.slice(gr.lastIndexOf('/') + 1)) + '" title="Nome da pasta"></div>'
        + '<div class="eFilhos' + (off ? ' eOff' : '') + '" style="margin-left:' + (prof * 18 + 18) + 'px">' + cams.filter((c) => c.grupo === gr).map(linha).join('') + '</div>';
    });
    h += '<div class="eLinha" style="margin-top:6px"><button type="button" class="eMini" data-tudo="1">☑ mostrar tudo</button><button type="button" class="eMini" data-tudo="0">☐ esconder tudo</button><button type="button" class="eMini" data-nomes0>↺ nomes do IF</button></div>';
    box.innerHTML = h;
    box.querySelectorAll('[data-vis]').forEach((cb) => cb.addEventListener('change', () => { if (cb.checked) delete st.vis[cb.dataset.vis]; else st.vis[cb.dataset.vis] = false; arvore(); mudou(); }));
    box.querySelectorAll('[data-nome]').forEach((ip) => ip.addEventListener('change', () => { const v = ip.value.trim(); if (v) st.nomes[ip.dataset.nome] = v; else delete st.nomes[ip.dataset.nome]; mudou(); }));
    box.querySelectorAll('[data-tudo]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.tudo === '1') st.vis = {}; else { cams.forEach((c) => { st.vis[c.chave] = false; }); g.ordemGrupos.forEach((gr) => { st.vis['@' + gr] = false; }); } arvore(); mudou(); }));
    const n0 = box.querySelector('[data-nomes0]'); if (n0) n0.addEventListener('click', () => { st.nomes = {}; arvore(); mudou(); });
  }
  let tMudou = 0;
  function mudou(leve) { sujo3D = true; clearTimeout(tMudou); tMudou = setTimeout(() => { prev(); if (!leve) arvore(); }, leve ? 60 : 0); }
  function prev() {
    if (!jan) return;
    const g = ultG = gerar(Object.assign({}, st, { x0: 0, y0: 0 }));
    jan.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('on', b.dataset.p === abaPrev));
    if (andarPrev >= g.nA) andarPrev = 0;
    const sa = jan.querySelector('[data-andar]'); sa.innerHTML = Array.from({ length: g.nA }, (_, k) => '<option value="' + k + '"' + (k === andarPrev ? ' selected' : '') + '>' + nomeNivel(k) + '</option>').join('') + '<option value="-1"' + (andarPrev === -1 ? ' selected' : '') + '>telhado</option>';
    sa.style.display = abaPrev === '2d' ? '' : 'none'; jan.querySelector('[data-dica3d]').style.display = abaPrev === '3d' ? '' : 'none';
    jan.querySelector('.e2d').style.display = abaPrev === '2d' ? 'block' : 'none'; jan.querySelector('.e3d').style.display = abaPrev === '3d' ? 'block' : 'none';
    const nCam = Object.keys(g.camadas).length, ocultas = Object.values(g.camadas).filter((c) => !c.visivel || !c.pastaVisivel).length, n = g.walls.length + g.portas.length + g.janelas.length + g.objects.length;
    jan.querySelector('.eInfo').textContent = (g.avisos.length ? '⚠️ ' + g.avisos.slice(0, 2).join(' · ') + ' — ' : '') + fm(g.L) + ' × ' + fm(g.W) + ' m · ' + g.nA + ' andar(es) · ' + g.nV + ' vãos · ' + nCam + ' camadas em ' + g.ordemGrupos.length + ' pastas' + (ocultas ? ' (' + ocultas + ' ocultas)' : '') + ' · ' + n + ' peças (' + g.walls.length + ' paredes, ' + g.portas.length + ' portas, ' + g.janelas.length + ' janelas, ' + g.objects.length + ' objetos)';
    { const re = jan.querySelector('[data-ele-resumo]'); if (re && window.EdificioEletrica341) re.innerHTML = EdificioEletrica341.resumoHtml(g.eletrica341, esc); }   /* [341ª] quadro de cargas de cada andar */
    jan.querySelector('.eResumo').textContent = 'Entra em: ' + (st.destino ? 'pasta dentro de "' + (((T() && MV() && MV()._map && T().no(MV()._map, st.destino)) || {}).nome || '?') + '"' : 'aba nova "prédio ' + st.nome + '"');
    if (abaPrev === '2d') { parar3D(); desenhar2D(g); } else iniciar3D(g);
  }
  /** só o que está nas camadas ligadas (prévias) */
  function visiveis(g) {
    const ok = new Set(Object.values(g.camadas).filter((c) => c.visivel && c.pastaVisivel).map((c) => c.id)), f = (e) => ok.has(e.layerId);
    const walls = g.walls.filter(f), ids = new Set(walls.map((w) => w.id));
    return { walls, objects: g.objects.filter(f), portas: g.portas.filter((e) => f(e) && ids.has(e.parentWallId)), janelas: g.janelas.filter((e) => f(e) && ids.has(e.parentWallId)), todasParedes: g.walls };
  }
  function desenhar2D(g) {
    const cv = jan.querySelector('.e2d'), box = jan.querySelector('.eTela'), W = box.clientWidth || 560, H = box.clientHeight || 380, dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#0f141c'; c.fillRect(0, 0, W, H);
    const v = visiveis(g), k = andarPrev, z0 = k < 0 ? g.nA * g.H - 0.01 : k * g.H, z1 = k < 0 ? 1e9 : z0 + g.H - 0.01;
    const noAndar = (base) => base >= z0 - 1e-6 && base < z1;
    let mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity; v.todasParedes.forEach((w) => { mnx = Math.min(mnx, w.x1, w.x2); mxx = Math.max(mxx, w.x1, w.x2); mny = Math.min(mny, w.y1, w.y2); mxy = Math.max(mxy, w.y1, w.y2); });
    const pad = 3, s = Math.min(W / (mxx - mnx + 2 * pad), H / (mxy - mny + 2 * pad)), ox = (W - (mxx - mnx) * s) / 2 - mnx * s, oy = (H - (mxy - mny) * s) / 2 - mny * s, X = (x) => ox + x * s, Y = (y) => oy + y * s;
    const ret = (o, cor) => { c.save(); c.translate(X(o.x), Y(o.y)); c.rotate(o.angulo || 0); c.fillStyle = cor; c.fillRect(-o.largura * s / 2, -o.profundidade * s / 2, o.largura * s, o.profundidade * s); c.restore(); };
    const cores = { luminaria: '#fde047', interruptor: '#fb923c', tomada: '#4ade80', disjuntor: '#ef4444', eletroduto: 'rgba(192,132,252,.85)', escada: '#8a92a3', rampa: '#9c9d98', 'guarda-corpo': '#f2c200', 'cabine-sanitaria': 'rgba(45,95,168,.55)', 'banco-vestiario': '#b8875a', 'placa-sanitario': '#f472b6', piso_lajotado: 'rgba(196,200,204,.22)', vaso_valvula: '#f4f5f6', vaso_caixa_acoplada: '#f4f5f6', vaso_caixa_elevada: '#f4f5f6', vaso_caixa_externa: '#f4f5f6', mictorio_louca: '#f4f5f6', mictorio_coletivo: '#c8ccd1', bancada_cubas: '#3a3d40', lavatorio_suspenso: '#f4f5f6', ralo_sifonado: '#64748b', 'chuveiro-eletrico': '#e2e8f0', caixa_inspecao: '#9fa0a0', rede_publica: '#7d7b76', fossa_septica: '#8e8d88', filtro_anaerobio: '#8a8f96', biodigestor: '#2f5f9e', 'reservatorio-agua': '#2563eb', piso: 'rgba(148,163,184,.18)', 'forro-modular': 'rgba(241,239,232,.15)', 'viga-calha': 'rgba(167,169,168,.35)', viga: 'rgba(120,130,150,.5)', pilar: '#9aa4b2', mesa: '#a07a52', cadeira: '#5a5f6b', armario: '#7b4a2a', quadro: '#e8ecf2', pingadeira: '#cfd3d6', 'viga-parapeito': '#a7a9a8', 'emenda-calha': '#fff' };
    const TUBO = (o) => o.tipo === 'esgoto_tubo' || o.tipo === 'tubo-agua';
    v.objects.filter((o) => o.tipo !== 'texto3d' && !TUBO(o) && noAndar(o.elevacao + (o.tipo === 'piso' || o.tipo === 'viga' || o.tipo === 'piso_lajotado' ? 0.2 : 0) + (/^(caixa_inspecao|rede_publica|fossa_septica|filtro_anaerobio|biodigestor)$/.test(o.tipo) ? 0.01 : 0))).sort((a, b) => (/^piso/.test(a.tipo) ? -1 : 0) - (/^piso/.test(b.tipo) ? -1 : 0)).forEach((o) => ret(o, cores[o.tipo] || '#7dd3fc'));
    /* [339ª] tubos: esgoto (marrom, tracejado) pelos pontos; água (azul); tubos de queda e prumadas como bolinhas */
    v.objects.filter(TUBO).forEach((o) => {
      if (o.tipo === 'esgoto_tubo') { const pts = (o.esgoto && o.esgoto.pontos) || [], yM = pts.length ? Math.max(...pts.map((q) => q[1])) : 0; if (k < 0 || !(k === 0 ? yM < 0.5 : yM >= z0 - 0.6 && yM < z0 + 2)) return; c.strokeStyle = '#c2410c'; c.lineWidth = 2; c.setLineDash([5, 3]); c.beginPath(); pts.forEach((q, i) => { const X0 = X(o.x + q[0]), Y0 = Y(o.y + q[2]); if (i) c.lineTo(X0, Y0); else c.moveTo(X0, Y0); }); c.stroke(); c.setLineDash([]); return; }
      if (!(o.elevacao < z1 && o.elevacao + o.altura > z0)) return;
      if (o.largura < 0.2 && o.profundidade < 0.2) { c.fillStyle = /queda|ventila/i.test(o.nome || '') ? '#c2410c' : '#38bdf8'; c.beginPath(); c.arc(X(o.x), Y(o.y), 4, 0, 7); c.fill(); }
      else ret(o, '#38bdf8');
    });
    c.lineCap = 'butt';
    v.walls.filter((w) => noAndar(w.elevacaoBase)).forEach((w) => { c.strokeStyle = w.material === 'tijolo_laminado' ? '#d97757' : '#e5e7eb'; c.lineWidth = Math.max(1.5, w.espessura * s); c.beginPath(); c.moveTo(X(w.x1), Y(w.y1)); c.lineTo(X(w.x2), Y(w.y2)); c.stroke(); });
    const paredeDe = (id) => v.walls.find((w) => w.id === id);
    [['portas', '#60a5fa'], ['janelas', '#7dd3fc']].forEach(([col, cor]) => v[col].forEach((e) => { const w = paredeDe(e.parentWallId); if (!w || !noAndar(w.elevacaoBase)) return; const dx = w.x2 - w.x1, dy = w.y2 - w.y1, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, a = e.posAoLongoDaParede - e.largura / 2, b = e.posAoLongoDaParede + e.largura / 2; c.strokeStyle = cor; c.lineWidth = Math.max(3, w.espessura * s + 2); c.beginPath(); c.moveTo(X(w.x1 + ux * a), Y(w.y1 + uy * a)); c.lineTo(X(w.x1 + ux * b), Y(w.y1 + uy * b)); c.stroke(); }));
    c.fillStyle = '#cbd5e1'; c.font = '12px system-ui,sans-serif'; c.fillText((k < 0 ? 'telhado' : nomeNivel(k)) + ' · tijolo (laranja) · drywall (cinza) · portas (azul) · janelas (azul-claro) · escadas (cinza) · esgoto (marrom) · água (azul)' + (window.EdificioEletrica341 ? ' · luminárias (amarelo) · tomadas (verde) · interruptores (laranja) · quadro (vermelho) · fios (lilás)' : ''), 8, H - 8);
  }
  /* prévia 3D: estúdio próprio (o mesmo das fotos da Galeria) com o prédio num mapa de mentira; arrastar gira, roda aproxima */
  async function iniciar3D(g) {
    const box = jan.querySelector('.e3d'), W = jan.querySelector('.eTela').clientWidth || 560, H = jan.querySelector('.eTela').clientHeight || 380;
    if (!est) {
      try { est = await ObjDocs._criarEstudio(W, H, { chaoDoMapa: true }); } catch (e) { box.textContent = '(prévia 3D indisponível: ' + e.message + ')'; return; }
      if (!jan) { est.dispose(); est = null; return; }
      est.wrap.style.cssText = 'position:relative;width:100%;height:100%;pointer-events:auto;overflow:hidden;cursor:grab'; est.canvas.style.cssText = 'display:block;width:100%;height:100%';
      box.appendChild(est.wrap); sujo3D = true;
      let arr = null; est.wrap.addEventListener('pointerdown', (e) => { arr = { x: e.clientX, y: e.clientY, a: orb.ang, h: orb.alt }; est.wrap.setPointerCapture(e.pointerId); est.wrap.style.cursor = 'grabbing'; });
      /* [338ª] "a prévia em 3D está com o arrastar para esquerda/direita invertido" — arrastar para a direita gira o prédio para a direita (a câmera vai para a esquerda) */
      est.wrap.addEventListener('pointermove', (e) => { if (!arr) return; orb.ang = arr.a + (e.clientX - arr.x) * 0.01; orb.alt = Math.max(0.05, Math.min(1.45, arr.h + (e.clientY - arr.y) * 0.008)); });
      est.wrap.addEventListener('pointerup', () => { arr = null; est.wrap.style.cursor = 'grab'; });
      est.wrap.addEventListener('wheel', (e) => { e.preventDefault(); orb.dist = Math.max(0.3, Math.min(3, orb.dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
    }
    if (sujo3D) {
      sujo3D = false; const v = visiveis(g);
      const mapa = { id: 'eif337-previa', nome: 'Prévia do prédio', alturaPiso: 2.8, objects: v.objects.filter((o) => o.tipo !== 'texto3d'), walls: v.walls, portas: v.portas, janelas: v.janelas, layers: [], bounds: { minX: -5, minY: -5, maxX: g.L + 5, maxY: g.W + 5 } };
      try { est.engine.setScene(JSON.parse(JSON.stringify(mapa))); if (est.engine.scene.fog) { est.engine.scene.fog.near = 1e6; est.engine.scene.fog.far = 1e7; } } catch (e) { console.warn('[EditorEdificio] prévia 3D', e); }
      est._g = g;
    }
    if (!raf) { const passo = () => { raf = requestAnimationFrame(passo); quadro3D(); }; raf = requestAnimationFrame(passo); }
  }
  function quadro3D() {
    if (!est || !est.engine || !est.engine.camera3 || !jan) return;
    const E = est.engine, g = est._g, cam = E.camera3, vert = st.orientacao === 'vertical';
    const cx = vert ? -g.W / 2 : g.L / 2, cz = vert ? g.L / 2 : g.W / 2, cy = g.nA * g.H / 2, R = Math.hypot(g.L, g.W, g.nA * g.H) * 0.95 * orb.dist;
    const W = est.wrap.clientWidth, H = est.wrap.clientHeight; if (W && H && (est._w !== W || est._h !== H)) { est._w = W; est._h = H; try { E.renderer.setSize(W, H, false); } catch (e) { /* ignora */ } }
    cam.fov = 40; cam.aspect = (W || 4) / (H || 3); cam.near = 0.1; cam.far = R * 20; cam.updateProjectionMatrix();
    cam.position.set(cx + Math.cos(orb.ang) * Math.cos(orb.alt) * R, cy + Math.sin(orb.alt) * R, cz + Math.sin(orb.ang) * Math.cos(orb.alt) * R); cam.lookAt(cx, cy, cz);
    try { E._presentFrame(); } catch (e) { /* ignora */ }
  }
  function parar3D() { if (raf) cancelAnimationFrame(raf); raf = 0; if (!jan && est) { try { est.dispose(); } catch (e) { /* ignora */ } est = null; } }
  function css() {
    if (document.getElementById('eif337-css')) return; const s = document.createElement('style'); s.id = 'eif337-css';
    s.textContent = '.eif337{position:fixed;z-index:100015;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1240px,calc(100vw - 24px));height:min(800px,calc(100vh - 24px));display:flex;flex-direction:column;background:var(--bg-elev,#1b1f27);color:var(--text,#e8eaed);border:1px solid var(--border,#3a4250);border-radius:12px;box-shadow:0 14px 48px rgba(0,0,0,.55);font:13px/1.35 system-ui,sans-serif}'
      + '.eif337 .eCab{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move}.eif337 .eSub{font-size:12px;color:var(--text-dim,#9aa4b2)}'
      + '.eif337 .eCorpo{flex:1;display:flex;min-height:0}.eif337 .eForm{width:440px;flex:none;overflow:auto;padding:8px 12px;border-right:1px solid var(--border,#3a4250)}'
      + '.eif337 .ePrev{flex:1;display:flex;flex-direction:column;min-width:0;padding:8px}.eif337 .eAbas{display:flex;gap:6px;align-items:center;margin-bottom:6px}.eif337 .eAbas button{border:1px solid var(--border,#3a4250);background:transparent;color:inherit;border-radius:6px;padding:4px 10px;cursor:pointer}.eif337 .eAbas button.on{background:var(--accent,#4f8cff);color:#fff;border-color:transparent}'
      + '.eif337 .eTela{flex:1;min-height:0;position:relative;border-radius:8px;overflow:hidden;background:#0f141c}.eif337 .e2d,.eif337 .e3d{position:absolute;inset:0;width:100%;height:100%}.eif337 .eInfo{font-size:12px;color:var(--text-dim,#9aa4b2);padding-top:6px}'
      + '.eif337 .eGrupo{border:1px solid rgba(148,163,184,.25);border-radius:8px;padding:6px 8px;margin-bottom:8px}.eif337 .eGrupo>summary{cursor:pointer;font-size:12.5px;font-weight:700;color:var(--accent,#4f8cff);margin-bottom:4px}'
      + '.eif337 .eCampo{display:flex;align-items:center;gap:6px;margin:3px 0}.eif337 .eCampo span{flex:1}.eif337 .eCampo input[type=text]{width:90px;text-align:right}.eif337 .eCampo select{max-width:230px}.eif337 .eChk{display:inline-flex;gap:4px;align-items:center;margin:3px 10px 3px 0}.eif337 .eDica{font-size:11.5px;color:var(--text-dim,#9aa4b2);margin:2px 0}'
      + '.eif337 .eLinha{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.eif337 .eLinha .eCampo span{flex:none}.eif337 .eMini{border:1px solid var(--border,#3a4250);background:transparent;color:inherit;border-radius:5px;padding:1px 7px;font-size:11.5px;cursor:pointer}.eif337 .eMini:hover{border-color:var(--accent,#4f8cff)}'
      + '.eif337 .eExs{display:grid;grid-template-columns:1fr 1fr;gap:6px}.eif337 .eEx{text-align:left;border:1px solid var(--border,#3a4250);background:transparent;color:inherit;border-radius:7px;padding:6px 8px;cursor:pointer}.eif337 .eEx small{display:block;color:var(--text-dim,#9aa4b2);font-size:11px;margin-top:2px}.eif337 .eEx.on{border-color:var(--accent,#4f8cff);background:rgba(79,140,255,.12)}'
      + '.eif337 .eSalas{overflow-x:auto}.eif337 .eAndar{margin:4px 0 10px;padding-top:6px;border-top:1px dashed rgba(148,163,184,.25)}.eif337 .eAndarCab{font-weight:700;margin-bottom:2px;display:flex;gap:8px;align-items:center}.eif337 table{border-collapse:collapse;font-size:11.5px}.eif337 td,.eif337 th{padding:1px 2px;text-align:center}.eif337 th.eSal{color:#fbbf24}.eif337 td select{font-size:11.5px;max-width:118px}'
      + '.eif337 .eCols{display:grid;grid-template-columns:1fr 1fr}'
      + '.eif337 .eArv{font-size:12px}.eif337 .eNo{display:flex;align-items:center;gap:5px;margin:2px 0}.eif337 .eNo small{color:var(--text-dim,#9aa4b2);min-width:28px;text-align:right}.eif337 .eNome{flex:1;min-width:0;background:transparent;color:inherit;border:1px solid transparent;border-radius:4px;padding:1px 4px}.eif337 .eNome:hover,.eif337 .eNome:focus{border-color:var(--border,#3a4250)}.eif337 .eGr{font-weight:700;margin-top:5px}.eif337 .eFilhos{margin-left:18px}.eif337 .eFilhos.eOff{opacity:.45}.eif337 .eRaiz{font-weight:700}'
      + '.eif337 .eRod{display:flex;align-items:center;gap:8px;padding:8px 12px;border-top:1px solid var(--border,#3a4250)}.eif337 .eResumo{flex:1;font-size:12px;color:var(--text-dim,#9aa4b2)}';
    document.head.appendChild(s);
  }
  /* botão 🏢 na janela 🧰 Ferramentas */
  setInterval(() => {
    /* [343ª] "No mapa 2D, na janela 'Camadas', os botões 'Editor de prédios' e 'Mapa simples' devem ir para a janela 'Ferramentas'." */
    const cont = MV() && MV()._container, tb = cont && cont.querySelector('#map-toolsidebar .map2d-toolsidebar-grid'); if (!tb || tb.querySelector('[data-act="edificio337"]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn map2d-ptool-btn'; b.dataset.act = 'edificio337'; b.innerHTML = '🏢<span>Editor de prédios</span>';
    b.title = '🏢 Editor de prédios (blocos de salas, escola, escritórios, clínica, alojamento, pavilhão, galpão, uso misto…): gera um prédio inteiro — pastas por andar, camadas com os nomes do IF, paredes, portas, janelas, pilares, vigas, lajes, telhado e mobília por tipo de sala — numa aba nova ou dentro da aba/pasta escolhida';
    b.addEventListener('click', (e) => { e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault(); abrir(); }, true);
    tb.appendChild(b);
  }, 800);

  const comExemplo = (p) => Object.assign(deExemplo((p && p.exemplo) || 'if_o'), p || {});
  window.EditorEdificioIF337 = { abrir, gerar: (p) => gerar(ajustar(comExemplo(p))), inserir: (p) => inserir(ajustar(comExemplo(p))), EXEMPLOS, TIPOS_SALA, deExemplo, _st: () => st };
})();
