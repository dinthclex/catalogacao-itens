/* js/hidraulica-364f.js — [364ª, lote F] SISTEMA DE TUBULAÇÃO COM ENCAIXES (2D e 3D) E ÁGUA CORRENDO (window.Hidraulica364)
 *
 * Pedido (resumo; verbatim em rodada-364-pedido.md): "sistema de conexão de tubulação (água fria, quente e esgoto) no 2D (vista de cima) e
 * no 3D: snaps, linhas-guia, fantasmas, janela de conexões, minimapa do sistema montado (com render 3D próprio opcional); tubos e conexões
 * devem encaixar sem frestas nem desalinhamento; a água deve correr pelos canos — com a torneira aberta numa pia, a água sai na outra ponta
 * do sistema. Pesquise como os motores fazem isso." + sifão sanfonado móvel com as duas pontas conectáveis, borracha de vedação, luvas e
 * buchas de redução de vários tipos (rosca, encaixe, mistas) com o diâmetro configurável em cada objeto.
 *
 * COMO OS MOTORES FAZEM (pesquisa 231): o Revit MEP põe "conectores" nas famílias — um ponto com posição, DIREÇÃO (a seta aponta para fora,
 * de onde a outra peça encaixa), forma, bitola e classificação de sistema (água fria, quente, esgoto); duas peças ficam ligadas quando os
 * conectores coincidem, apontam um contra o outro e têm a mesma bitola, e o "sistema" é o grafo das peças ligadas. Jogos de construção
 * (Satisfactory, Space Engineers) fazem igual: cada peça tem pontos de encaixe (snap/socket), ao arrastar perto de um ponto livre a peça
 * "pula" para ele (fantasma + linha-guia) e o fluido é simulado por cima do grafo (cada trecho tem volume, a água anda de trecho em trecho;
 * ponta aberta derrama). Aqui é o mesmo modelo:
 *  • CONECTORES (portas): cada peça hidráulica declara portas locais { posição, direção para fora, bitola (DN), ponta (soldável, rosca macho,
 *    rosca fêmea, junta elástica, flexível) }. Peças: o novo tipo "hidraulica364" (tubos, joelhos, tês, luvas, reduções, buchas, tampão,
 *    plugue, borracha de vedação, registro, ponto de água, torneira, ponto de esgoto, SIFÃO SANFONADO), os adaptadores hidráulicos da 360ª, os
 *    tubos de água do prédio (tubo-agua) e a SAÍDA DE ESGOTO DAS PIAS (fim do cano de cada cuba).
 *  • LIGAÇÃO: portas a menos de 1,2 cm, apontando uma contra a outra, bitola e ponta compatíveis (rosca macho ↔ fêmea; soldável ↔ soldável;
 *    o sifão flexível aceita 32 a 50 mm). Bitolas diferentes encostadas = "incompatível" (vaza; a janela sugere a redução certa).
 *  • ENCAIXE (snap): ao mover uma peça (2D ou 3D) para perto (até 10 cm) de uma porta livre, aparece o FANTASMA na posição encaixada e a
 *    LINHA-GUIA entre as portas; ao soltar, a peça gira (em torno do eixo vertical) e anda até a porta coincidir exatamente (sem fresta nem
 *    desalinhamento) — desfaz com Ctrl+Z. O sifão não se move: a PONTA dele estica/dobra até a porta (até 70 cm, como o sifão universal).
 *  • ÁGUA: fontes = ponto de água com o registro aberto (pressão) e as pias com a torneira aberta (descida por gravidade). A água anda pelo
 *    grafo; registro fechado, tampão e plugue param; torneira aberta solta o jato; ponto de esgoto recebe; ponta LIVRE derrama (jato + poça);
 *    junta incompatível vaza; junta do sifão sem borracha de vedação pinga. Canos opacos: a água por dentro aparece no "raio-X" (janela) e no
 *    2D (traço azul animado).
 * [378ª] "Quando for fazer a rede de esgoto e água completos, use todos os elementos que envolvem água e esgoto … todos devem ser funcionais
 *    e ter água dentro, esvaziando e enchendo os compartimentos." CAUSA de não aguentar uma rede completa: a cada 150 ms TODAS as peças eram
 *    relidas (forma, pose, grade com 27 buscas de texto por ponta) e a água redesenhada do zero; e uma peça que não estava na cena (outro andar)
 *    refazia a lista da cena inteira, uma vez por peça. Agora a leitura compara só os números de cada peça e refaz a rede quando algo mudou
 *    (EST.ver378 conta as mudanças). Quem diz QUANTO de água há em cada trecho é js/agua-378.js; aqui fica quem está ligado em quem.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet, V3 = () => window.View3D, MV = () => window.MapView, KIT = () => window.PiaKit363;
  const TAU = Math.PI * 2;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const CFG_K = 'hid364';
  const cfg = (() => { let c = {}; try { c = JSON.parse(localStorage.getItem(CFG_K) || '{}') || {}; } catch (e) { c = {}; } return Object.assign({ snap: true, marcadores: true, raiox: false, guias: true }, c); })();
  const gravarCfg = () => { try { localStorage.setItem(CFG_K, JSON.stringify(cfg)); } catch (e) { /* ignora */ } };

  /* ═════════════ bitolas (diâmetro EXTERNO do tubo) ═════════════ */
  const DN = {
    20: { de: 0.020, rot: 'soldável 20 mm (½")' }, 25: { de: 0.025, rot: 'soldável 25 mm (¾")' }, 32: { de: 0.032, rot: 'soldável 32 mm (1")' },
    40: { de: 0.040, rot: '40 mm (1¼")' }, 50: { de: 0.050, rot: '50 mm (1½")' }, 60: { de: 0.060, rot: '60 mm (2")' }, 75: { de: 0.075, rot: '75 mm (2½")' },
    100: { de: 0.110, rot: 'esgoto DN 100 (110 mm)' },
    r12: { de: 0.021, rot: 'rosca ½" (BSP)', rosca: true }, r34: { de: 0.0267, rot: 'rosca ¾" (BSP)', rosca: true }, r1: { de: 0.0334, rot: 'rosca 1" (BSP)', rosca: true },
    r114: { de: 0.042, rot: 'rosca 1¼" (BSP)', rosca: true }, r112: { de: 0.048, rot: 'rosca 1½" (BSP)', rosca: true },
    m12: { de: 0.016, rot: 'espigão de mangueira ½"' }, cu22: { de: 0.022, rot: 'cobre 22 mm' }, flex: { de: 0.04, rot: 'flexível (sifão: 32 a 50 mm)' },
  };
  const LISTA_DN = ['20', '25', '32', '40', '50', '60', '75', '100', 'r12', 'r34', 'r1', 'r114', 'r112'];
  const de = (k) => (DN[k] || DN[25]).de;
  const rotDN = (k) => (DN[k] ? DN[k].rot : k);
  const esp = (k) => Math.max(0.0016, de(k) * 0.075);            /* parede do tubo */
  const rb = (k) => de(k) / 2 + 0.0035;                          /* raio de fora da bolsa */
  const lb = (k) => Math.max(0.018, Math.min(0.06, de(k) * 0.9)); /* profundidade da bolsa */
  const FLEX_OK = { 32: 1, 40: 1, 50: 1, r114: 1, r112: 1, flex: 1 };
  const LINHAS = { fria: { rot: 'Água fria (PVC soldável marrom)', cor: 0x7a4a2a }, quente: { rot: 'Água quente (CPVC/PPR)', cor: 0xd8c39a }, esgoto: { rot: 'Esgoto (PVC branco)', cor: 0xeeede6 },
    /* [378ª] "Quando for fazer a rede de esgoto e água completos, use todos os elementos que envolvem água e esgoto": faltavam a água de chuva e a rede de hidrantes */
    pluvial: { rot: 'Água de chuva (PVC reforçado cinza)', cor: 0xaab4ba }, incendio: { rot: 'Incêndio (tubo pintado de vermelho)', cor: 0xb8322a } };
  const PONTAS = { auto: 'automática', sold: 'soldável (bolsa)', rosca: 'rosca macho', roscaF: 'rosca fêmea', junta: 'junta elástica (anel de borracha)' };

  /* ═════════════ modelos do tipo "hidraulica364" ═════════════ */
  const MOD = {
    tubo: { rot: 'Tubo reto (comprimento = largura)', dn: '25', fim: 'passa' },
    tubo_vertical: { rot: 'Tubo vertical (comprimento = altura)', dn: '25', fim: 'passa' },
    joelho90: { rot: 'Joelho 90° (curva no plano, vista de cima)', dn: '25' },
    joelho90_sobe: { rot: 'Joelho 90° que sobe (horizontal → vertical)', dn: '25' },
    joelho45: { rot: 'Joelho 45°', dn: '25' },
    te: { rot: 'Tê 90° (ramal no plano)', dn: '25' },
    te_sobe: { rot: 'Tê 90° com ramal para cima', dn: '25' },
    luva: { rot: 'Luva simples (emenda)', dn: '25' },
    luva_red: { rot: 'Luva de redução soldável (ex.: 32 × 25)', dn: '32', dnb: '25', pa: 'sold', pb: 'sold' },
    luva_red_rosca: { rot: 'Luva de redução roscável (fêmea × fêmea, ex.: 1" × ¾")', dn: 'r1', dnb: 'r34', pa: 'roscaF', pb: 'roscaF' },
    luva_mista: { rot: 'Luva soldável e com rosca (LR — soldável × rosca fêmea, ex.: 25 × ¾")', dn: '25', dnb: 'r34', pa: 'sold', pb: 'roscaF' },
    bucha_red: { rot: 'Bucha de redução soldável curta (entra na bolsa, ex.: 32 × 25)', dn: '32', dnb: '25', pa: 'sold', pb: 'sold', bucha: true },
    bucha_red_longa: { rot: 'Bucha de redução soldável longa (ex.: 50 × 32)', dn: '50', dnb: '32', pa: 'sold', pb: 'sold', bucha: true, longa: true },
    bucha_red_rosca: { rot: 'Bucha de redução roscável (macho × fêmea, ex.: 1" × ½")', dn: 'r1', dnb: 'r12', pa: 'rosca', pb: 'roscaF', bucha: true },
    niple_red: { rot: 'Niple de redução (macho × macho, ex.: ¾" × ½")', dn: 'r34', dnb: 'r12', pa: 'rosca', pb: 'rosca' },
    tampao: { rot: 'Tampão / cap (fecha a ponta)', dn: '25', fim: 'fecha' },
    plug: { rot: 'Plugue roscável (bujão macho, fecha uma rosca fêmea)', dn: 'r34', fim: 'fecha' },
    borracha: { rot: 'Borracha de vedação (anel/arruela de borracha entre duas pontas)', dn: '40', fim: 'passa' },
    registro: { rot: 'Registro de esfera (abre/fecha a passagem)', dn: '25' },
    ponto_agua: { rot: 'Ponto de água da rede com registro (fonte com pressão)', dn: '25', fim: 'fonte' },
    torneira: { rot: 'Torneira de parede (entrada rosca ½")', dn: 'r12', fim: 'torneira' },
    saida_esgoto: { rot: 'Ponto de esgoto (tubo saindo da parede — destino)', dn: '40', fim: 'esgoto' },
    /* [376ª] peças que faltavam para montar uma instalação inteira (geometria em js/hidraulica-pecas-376.js) */
    joelho_lr: { rot: 'Joelho 90° LR com bucha de latão (soldável × rosca ½": ponto de chuveiro, torneira e pia)', dn: '25', dnb: 'r12', pa: 'sold', pb: 'roscaF', latao: true },
    te_lr: { rot: 'Tê 90° LR com bucha de latão no ramal (ramal rosca ½")', dn: '25', dnb: 'r12', pa: 'sold', pb: 'roscaF', latao: true },
    curva90: { rot: 'Curva 90° longa (perde menos pressão que o joelho)', dn: '25' },
    cruzeta: { rot: 'Cruzeta (quatro saídas)', dn: '25' },
    uniao: { rot: 'União soldável (desmonta sem cortar o cano)', dn: '25' },
    registro_gaveta: { rot: 'Registro de gaveta com volante (registro geral)', dn: '25' },
    registro_pressao: { rot: 'Registro de pressão com canopla (chuveiro)', dn: '25' },
    retencao: { rot: 'Válvula de retenção (a água só passa no sentido da seta)', dn: '25' },
    hidrometro: { rot: 'Hidrômetro (mede os litros que passam)', dn: 'r34' },
    flange_caixa: { rot: 'Adaptador com flange (furo da caixa d\'água)', dn: '25', dnb: 'r34', pa: 'sold', pb: 'rosca' },
    juncao45: { rot: 'Junção 45° de esgoto (ramal entra inclinado)', dn: '100', dnb: '50' },
    ralo: { rot: 'Caixa sifonada com grelha 10 × 10 cm (ralo do box)', dn: '50', fim: 'ralo' },
    sifao: { rot: 'Sifão sanfonado universal (as duas pontas encaixam e esticam até 70 cm)', dn: 'flex', fim: 'passa' },
  };
  const ehKit = (o) => !!(o && o.tipo === 'hidraulica364');
  const mdl = (o) => (OD() && OD().modeloDe ? OD().modeloDe(o) : o.modelo) || 'tubo';
  const dnA = (o) => (o && DN[o.dn364] ? o.dn364 : MOD[mdl(o)] ? MOD[mdl(o)].dn : '25');
  const dnB = (o) => (o && DN[o.dn364b] ? o.dn364b : (MOD[mdl(o)] && MOD[mdl(o)].dnb) || dnA(o));
  const linha = (o) => (o && LINHAS[o.linha364] ? o.linha364 : mdl(o) === 'saida_esgoto' || mdl(o) === 'sifao' || mdl(o) === 'borracha' || mdl(o) === 'juncao45' || mdl(o) === 'ralo' ? 'esgoto' : 'fria');
  function pontaDe(o, lado, k) {
    const m = MOD[mdl(o)] || {}, v = lado === 'b' ? o.ponta364b : o.ponta364a;
    if (v && v !== 'auto' && PONTAS[v]) return v;
    if (lado === 'b' && m.pb) return m.pb; if (lado !== 'b' && m.pa) return m.pa;
    if (k === 'flex') return 'flex';
    if (DN[k] && DN[k].rosca) return /^(tubo|tubo_vertical|plug|niple_red|hidrometro|torneira)$/.test(mdl(o)) ? 'rosca' : 'roscaF';   /* [378ª] a torneira tem rosca macho: entra no joelho LR (antes era fêmea e não encaixava em nenhum ponto de parede) */
    return linha(o) === 'esgoto' && /^(tubo|tubo_vertical)$/.test(mdl(o)) ? 'junta' : 'sold';
  }

  /** Geometria lógica (local): portas, caminhos da água e medidas. */
  /* [376ª] POSIÇÃO DA PEÇA: qualquer conexão pode ficar deitada, em pé ou com o ramal para baixo/para cima. A forma é calculada deitada e as
     portas, os caminhos da água e as medidas são levados pelo mesmo giro que o 3D usa (r.giro). */
  const POS = { '': 'deitada', v: 'em pé (entrada embaixo)', vi: 'em pé (entrada em cima)', rb: 'ramal para baixo', rc: 'ramal para cima' };
  const SEM_POS = /^(tubo|tubo_vertical|joelho90_sobe|te_sobe|ponto_agua|torneira|saida_esgoto|sifao|ralo)$/;
  function forma(o, W0, H0) {
    const r = formaBase(o, W0, H0), q = o && o.pos364; if (!q || !POS[q] || SEM_POS.test(mdl(o))) return r;
    const yc = r.portas[0].p[1], W = r.W, H = r.H, D = r.D;
    const g = q === 'v' ? { t: [yc, W / 2, 0], rz: Math.PI / 2, f: (x, y, z) => [-y, x, z] } : q === 'vi' ? { t: [-yc, W / 2, 0], rz: -Math.PI / 2, f: (x, y, z) => [y, -x, z] }
      : q === 'rb' ? { t: [0, D / 2, -yc], rx: Math.PI / 2, f: (x, y, z) => [x, -z, y] } : { t: [0, D / 2, yc], rx: -Math.PI / 2, f: (x, y, z) => [x, z, -y] };
    const lv = (p) => g.f(p[0], p[1], p[2]).map((v, i) => v + g.t[i]), s = Object.assign({}, r, { base: r, giro: g, portas: r.portas.map((p) => Object.assign({}, p, { p: lv(p.p), n: g.f(p.n[0], p.n[1], p.n[2]) })), cam: r.cam.map((c) => c.map(lv)) });
    if (r.centro) s.centro = lv(r.centro); if (r.canto) s.canto = lv(r.canto);
    if (q === 'v' || q === 'vi') { s.W = H; s.H = W; } else { s.H = D; s.D = H; }
    return s;
  }
  function formaBase(o, W0, H0) {
    const k = mdl(o), a = dnA(o), b = dnB(o), yA = rb(a), A = lb(a) + de(a) + 0.012, P = (id, p, n, dn, lado) => ({ id, p, n, dn, ponta: pontaDe(o, lado || 'a', dn) });
    const r = { portas: [], cam: [], W: 2 * rb(a), H: 2 * rb(a), D: 2 * rb(a) };
    if (k === 'tubo') { const L = Math.max(0.02, +W0 || +o.largura || 0.5); r.portas = [P('a', [-L / 2, yA, 0], [-1, 0, 0], a), P('b', [L / 2, yA, 0], [1, 0, 0], a)]; r.cam = [[[-L / 2, yA, 0], [L / 2, yA, 0]]]; r.W = L; }
    else if (k === 'tubo_vertical') { const L = Math.max(0.02, +H0 || +o.altura || 0.5); r.portas = [P('a', [0, 0, 0], [0, -1, 0], a), P('b', [0, L, 0], [0, 1, 0], a)]; r.cam = [[[0, 0, 0], [0, L, 0]]]; r.H = L; }
    else if (window.HidPecas376 && HidPecas376.FORMA[k]) HidPecas376.FORMA[k](r, { a, b, yA, A, P, lb, rb, de, o });
    else if (k === 'joelho90') { const c = A / 2 - rb(a); r.portas = [P('a', [-A / 2, yA, -c], [-1, 0, 0], a), P('b', [c, yA, A / 2], [0, 0, 1], a)]; r.canto = [c, yA, -c]; r.cam = [[[-A / 2, yA, -c], [c, yA, -c], [c, yA, A / 2]]]; r.W = r.D = A; }
    else if (k === 'joelho90_sobe') { const c = A / 2 - rb(a), h = A - rb(a); r.portas = [P('a', [-A / 2, yA, 0], [-1, 0, 0], a), P('b', [c, yA + h, 0], [0, 1, 0], a)]; r.canto = [c, yA, 0]; r.cam = [[[-A / 2, yA, 0], [c, yA, 0], [c, yA + h, 0]]]; r.W = A; r.H = yA + h; }
    else if (k === 'joelho45') { const q = Math.SQRT1_2, L2 = A / 2; r.portas = [P('a', [-A / 2, yA, 0], [-1, 0, 0], a), P('b', [L2 * q, yA, L2 * q], [q, 0, q], a)]; r.canto = [0, yA, 0]; r.cam = [[[-A / 2, yA, 0], [0, yA, 0], [L2 * q, yA, L2 * q]]]; r.W = A; r.D = A * 0.75; }
    else if (k === 'te') { const z = -A / 4; r.portas = [P('a', [-A / 2, yA, z], [-1, 0, 0], a), P('b', [A / 2, yA, z], [1, 0, 0], a), P('c', [0, yA, z + A / 2], [0, 0, 1], a)]; r.cam = [[[-A / 2, yA, z], [A / 2, yA, z]], [[0, yA, z], [0, yA, z + A / 2]]]; r.centro = [0, yA, z]; r.W = A; r.D = A * 0.75 + rb(a); }
    else if (k === 'te_sobe') { r.portas = [P('a', [-A / 2, yA, 0], [-1, 0, 0], a), P('b', [A / 2, yA, 0], [1, 0, 0], a), P('c', [0, yA + A / 2, 0], [0, 1, 0], a)]; r.cam = [[[-A / 2, yA, 0], [A / 2, yA, 0]], [[0, yA, 0], [0, yA + A / 2, 0]]]; r.centro = [0, yA, 0]; r.W = A; r.H = yA + A / 2; }
    else if (k === 'tampao' || k === 'plug') { const L = (k === 'plug' ? lb(a) * 0.8 : lb(a)) + 0.008; r.portas = [P('a', [-L / 2, yA, 0], [-1, 0, 0], a)]; r.cam = [[[-L / 2, yA, 0], [L / 2 - 0.004, yA, 0]]]; r.W = L; }
    else if (k === 'borracha') { const L = 0.004; r.portas = [P('a', [-L / 2, yA, 0], [-1, 0, 0], a), P('b', [L / 2, yA, 0], [1, 0, 0], a)]; r.cam = [[[-L / 2, yA, 0], [L / 2, yA, 0]]]; r.W = L; }
    else if (k === 'ponto_agua' || k === 'saida_esgoto') { const D = 0.09; r.portas = [P('a', [0, yA + 0.03, D / 2], [0, 0, 1], a)]; r.cam = [[[0, yA + 0.03, -D / 2], [0, yA + 0.03, D / 2]]]; r.W = 0.12; r.D = D; r.H = 2 * yA + 0.06; r.yP = yA + 0.03; }
    else if (k === 'torneira') { r.portas = [Object.assign(P('a', [0, 0.1, -0.06], [0, 0, -1], a), { uni: true })]; r.boca = [0, 0.1 - 0.094, -0.03 + 0.13 + 0.0]; r.cam = [[[0, 0.1, -0.06], [0, 0.1, 0.0]]]; r.W = 0.08; r.D = 0.12; r.H = 0.14; }
    else if (k === 'sifao') {
      const s = o.sifao364 || {}, v = (x, d) => (Array.isArray(x) && x.length === 3 && x.every(Number.isFinite) ? x : d);
      const pa = v(s.a, [-0.08, 0.3, 0]), na = v(s.na, [0, 1, 0]), pb = v(s.b, [0.15, 0.12, 0]), nb = v(s.nb, [1, 0, 0]);
      r.portas = [P('a', pa, na, 'flex'), P('b', pb, nb, 'flex')]; r.cam = [sifaoPts(pa, na, pb, nb)];
      const xs = r.cam[0].map((q) => q[0]), ys = r.cam[0].map((q) => q[1]), zs = r.cam[0].map((q) => q[2]);
      r.W = Math.max(0.1, 2 * Math.max(...xs.map(Math.abs)) + 0.05); r.H = Math.max(0.1, Math.max(...ys) + 0.02); r.D = Math.max(0.06, 2 * Math.max(...zs.map(Math.abs)) + 0.05);
    } else {   /* luva, reduções, registro */
      const ehBu = MOD[k] && MOD[k].bucha, la = ehBu ? lb(a) * (MOD[k].longa ? 1.4 : 0.9) : lb(a), lbb = lb(b), L = k === 'registro' ? la + lbb + 0.05 : la + lbb + 0.01, y = Math.max(rb(a), rb(b));
      r.portas = [P('a', [-L / 2, y, 0], [-1, 0, 0], a, 'a'), P('b', [L / 2, y, 0], [1, 0, 0], b, 'b')]; r.cam = [[[-L / 2, y, 0], [L / 2, y, 0]]]; r.W = L; r.H = 2 * y + (k === 'registro' ? 0.05 : 0); r.D = 2 * y;
    }
    return r;
  }
  function sifaoPts(pa, na, pb, nb) {
    const a1 = [pa[0] - na[0] * 0.05, pa[1] - na[1] * 0.05, pa[2] - na[2] * 0.05], b1 = [pb[0] - nb[0] * 0.06, pb[1] - nb[1] * 0.06, pb[2] - nb[2] * 0.06];
    const low = Math.min(a1[1], b1[1]) - 0.09, u = [(a1[0] * 0.6 + b1[0] * 0.4), low, (a1[2] + b1[2]) / 2];
    return [pa, a1, u, b1, pb];
  }

  const UTIL = { DN, LINHAS, MOD, de, esp, rb, lb, linha };
  /* ═════════════ 3D das peças ═════════════ */
  function build(P, c, k) {
    const { K, T, obj } = c, kit = KIT(); if (!kit || !T) { P.caixa(c.W, c.H, c.D, 0, c.H / 2, 0, K.plastico(0x7a4a2a), { tinta: true }); return; }
    const f0 = forma(obj, c.W, c.H), a = dnA(obj), lin = linha(obj), corL = LINHAS[lin].cor;
    if (f0.giro) { P.sub(f0.giro.t[0], f0.giro.t[1], f0.giro.t[2], { rx: f0.giro.rx, rz: f0.giro.rz }, (Q) => build(Q, Object.assign({}, c, { W: f0.base.W, H: f0.base.H, D: f0.base.D, emPe380: true, obj: Object.assign({}, obj, { pos364: '' }) }), k)); return; }   /* [376ª] em pé / ramal para baixo */
    const f = f0;
    /* [375ª F] luvas, buchas, niple, tampão, plugue, registro, ponto de água, ponto de esgoto e sifão: peças torneadas (js/hidraulica-pecas-375.js) */
    if (window.HidPecas376 && HidPecas376.montar(P, c, k, f, UTIL)) return;
    if (window.HidPecas375) { if (k === 'sifao') { HidPecas375.sifao(P, c, f); return; } if (HidPecas375.montar(P, c, k, f, UTIL)) return; }
    const mat = (kk) => (DN[kk] && DN[kk].rosca && lin !== 'quente') ? K.plastico(0xf2f2ee, 0.45) : K.plastico(corL, lin === 'esgoto' ? 0.4 : 0.5);
    const V = (p) => new T.Vector3(p[0], p[1], p[2]);
    const oco = (p0, p1, rE, rI, m, opc) => P.add(kit.tuboOco(T, [p0, p1], rE, rI, Object.assign({ radial: 24 }, opc || {})), m, 0, 0, 0, { tinta: true });
    const rosca = (p0, n, L, r, m) => { for (let s = 0.003; s < L - 0.002; s += 0.0025) { const g = new T.TorusGeometry(r, 0.0006, 4, 20); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), V(n))); const q = [p0[0] - n[0] * s, p0[1] - n[1] * s, p0[2] - n[2] * s]; g.translate(q[0], q[1], q[2]); P.add(g, m, 0, 0, 0); } };
    const dentro = (p, n, d) => [p[0] - n[0] * d, p[1] - n[1] * d, p[2] - n[2] * d];
    /* ponta de uma conexão (bolsa fêmea, rosca macho/fêmea) — devolve o ponto interno onde começa o corpo */
    const ponta = (pt, m) => {
      const kk = pt.dn, L = lb(kk), r0 = de(kk) / 2, e = esp(kk), q = dentro(pt.p, pt.n, L);
      if (window.HidPecas376) { HidPecas376.ponta(P, T, K, pt, m, UTIL); return q; }   /* [376ª] boca torneada, com a rosca de verdade (o sextavado antigo era aberto) */
      if (pt.ponta === 'rosca') { oco(q, pt.p, r0, r0 - e, m); rosca(pt.p, pt.n, L * 0.85, r0 + 0.0003, m); return q; }
      oco(q, pt.p, rb(kk), r0, m);   /* bolsa: o tubo entra até o batente; por dentro mede o diâmetro de fora do tubo */
      P.add(kit.anel(T, V(q), V(pt.n), r0 - e, r0 + 0.0005, 24), m, 0, 0, 0);   /* batente (fundo da bolsa) */
      if (pt.ponta === 'roscaF') { const g = new T.CylinderGeometry(rb(kk) + 0.0025, rb(kk) + 0.0025, L * 0.45, 6, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), V(pt.n))); const mm = dentro(pt.p, pt.n, L * 0.3); g.translate(mm[0], mm[1], mm[2]); P.add(g, m, 0, 0, 0); }
      if (pt.ponta === 'junta') P.add(kit.tuboOco(T, [dentro(pt.p, pt.n, 0.006), dentro(pt.p, pt.n, 0.012)], r0 + 0.001, r0 - 0.0005, { radial: 20 }), K.borracha(0x1a1a1a), 0, 0, 0);
      return q;
    };
    const ptA = f.portas[0], ptB = f.portas[1];
    if (k === 'tubo' || k === 'tubo_vertical') {
      const r0 = de(a) / 2, e = esp(a), m = mat(a);
      oco(ptA.p, ptB.p, r0, r0 - e, m, { seg: 2 });
      if (ptA.ponta === 'rosca') { rosca(ptA.p, ptA.n, 0.02, r0 + 0.0003, m); rosca(ptB.p, ptB.n, 0.02, r0 + 0.0003, m); }
      if (lin === 'quente') { const L = Math.hypot(ptB.p[0] - ptA.p[0], ptB.p[1] - ptA.p[1]); for (let s = 0.25; s < L - 0.1; s += 0.5) { const p = [ptA.p[0] - ptA.n[0] * s, ptA.p[1] - ptA.n[1] * s, ptA.p[2]]; P.add(kit.tuboOco(T, [dentro(p, ptA.n, -0.03), dentro(p, ptA.n, 0.03)], r0 + 0.0004, r0 - 0.0002, { radial: 20 }), K.plastico(0xc2410c, 0.5), 0, 0, 0); } }   /* faixa de identificação (quente) */
      return;
    }
    if (k === 'borracha') { const r0 = de(a) / 2; P.add(kit.tuboOco(T, [ptA.p, ptB.p], r0 + 0.0035, r0 - esp(a) - 0.001, { radial: 28 }), K.borracha(0x141414), 0, 0, 0); return; }
    if (k === 'sifao') {
      const pts = f.cam[0], m = kit.matSanfona(T, 0xeeeeea), r0 = 0.019;
      P.add(kit.sanfonado(T, pts, r0, 0.011), m, 0, 0, 0);
      [ptA, ptB].forEach((pt, i) => {   /* porcas de aperto (sobreporca) com a borracha de vedação embutida */
        P.add(kit.tuboOco(T, [dentro(pt.p, pt.n, 0.028), pt.p], r0 + 0.006, r0 + 0.0005, { radial: 24 }), K.plastico(0xe5e5e0, 0.45), 0, 0, 0);
        for (let s = 0.006; s < 0.026; s += 0.005) { const g = new T.TorusGeometry(r0 + 0.0062, 0.0008, 4, 24); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), V(pt.n))); const q = dentro(pt.p, pt.n, s); g.translate(q[0], q[1], q[2]); P.add(g, K.plastico(0xd6d6d0, 0.5), 0, 0, 0); }
        if (obj.vedacao364 !== false) P.add(kit.anel(T, V(dentro(pt.p, pt.n, 0.001)), V(pt.n), r0 - 0.004, r0 + 0.0005, 24), K.borracha(0x141414), 0, 0, 0);
        void i;
      });
      return;
    }
    if (k === 'ponto_agua' || k === 'saida_esgoto') {
      const y = f.yP, m = mat(a), D = f.D, r0 = de(a) / 2;
      P.cil(0.05, 0.05, 0.008, 0, y, -D / 2 + 0.004, K.cromo(), { rx: Math.PI / 2, seg: 24 });   /* canopla (espelho na parede) */
      oco([0, y, -D / 2], [0, y, D / 2 - lb(a)], r0, r0 - esp(a), m);
      ponta(ptA, m);
      if (k === 'ponto_agua') {
        P.cil(0.024, 0.024, 0.05, 0, y, -D / 2 + 0.035, K.metal(0xb08d57, 0.35), { rx: Math.PI / 2, seg: 18 });   /* corpo do registro (bronze) */
        P.sub(0, y + 0.03, -D / 2 + 0.035, { movel: { chave: 'registro364', tipo: 'porta', eixo: 'y', angulo: Math.PI / 2, rotulos: ['abrir o registro (liga a água)', 'fechar o registro'] } }, (Q) => {
          Q.cil(0.004, 0.004, 0.02, 0, 0.0, 0, K.metal(0xb08d57)); Q.caixa(0.07, 0.008, 0.014, 0.03, 0.012, 0, K.pintado(0xb91c1c), { r: 0.003 });
        });
      } else P.caixa(0.11, 0.11, 0.004, 0, y, -D / 2 + 0.002, K.plastico(0xdedcd4, 0.6));
      return;
    }
    if (k === 'torneira') {
      const m = mat(a);
      kit.torneira(P, K, { x: 0, y: 0.1, z: -0.03, tipo: 'parede', dirZ: 1, alcance: 0.13, chave: 'torneira' });   /* [375ª F] o niple da própria torneira já chega à entrada: o tubo que o envolvia ficava rente e tremia */
      void m;
      return;
    }
    if (k === 'tampao' || k === 'plug') {
      const m = mat(a), r0 = de(a) / 2, L = f.W, fim = [L / 2, ptA.p[1], 0];
      if (k === 'plug') {   /* bujão: rosca macho + cabeça sextavada */
        oco(dentro(ptA.p, ptA.n, lb(a) * 0.8), ptA.p, r0, r0 - esp(a), m); rosca(ptA.p, ptA.n, lb(a) * 0.75, r0 + 0.0003, m);
        P.add(new T.CylinderGeometry(rb(a) + 0.003, rb(a) + 0.003, 0.008, 6), m, fim[0] - 0.004, fim[1], 0, { rz: Math.PI / 2 });
        return;
      }
      const q = ponta(ptA, m); const g = new T.CircleGeometry(rb(a), 24); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0))); g.translate(fim[0], fim[1], 0);
      oco(q, fim, rb(a), r0 - esp(a), m); P.add(g, m, 0, 0, 0, { tinta: true });
      return;
    }
    /* conexões com corpo: luvas, reduções, buchas, registro, joelhos, tês */
    const m = mat(a), mB = ptB ? mat(ptB.dn) : m;
    const iA = ponta(ptA, m), iB = ptB ? ponta(ptB, mB) : null, iC = f.portas[2] ? ponta(f.portas[2], m) : null;
    const rC = Math.max(de(a) / 2 + 0.0015, ptB ? de(ptB.dn) / 2 + 0.0015 : 0), rI = Math.min(de(a) / 2 - esp(a), ptB ? de(ptB.dn) / 2 - esp(ptB.dn) : 1);
    if (f.canto) {   /* curva: reta → curva no canto → reta */
      const cv = new T.CurvePath(), C = V(f.canto), nA = V(ptA.n), nB = V(ptB.n), R = Math.min(C.distanceTo(V(iA)), C.distanceTo(V(iB))) * 0.7;
      const pa = C.clone().addScaledVector(nA, R), pb = C.clone().addScaledVector(nB, R);
      cv.add(new T.LineCurve3(V(iA), pa)); cv.add(new T.QuadraticBezierCurve3(pa, C, pb)); cv.add(new T.LineCurve3(pb, V(iB)));
      P.add(kit.tuboOco(T, cv, rC, rI, { seg: 30, radial: 22 }), m, 0, 0, 0, { tinta: true });
      return;
    }
    if (MOD[k] && MOD[k].bucha) {   /* bucha: corpo de fora = ponta macho do diâmetro maior (entra na bolsa do maior), por dentro a bolsa do menor */
      oco(iA, iB, de(a) / 2, rI, m);
      return;
    }
    oco(iA, iB, rC, rI, m);
    if (iC) oco(f.centro.map((v, i) => v + f.portas[2].n[i] * rC * 0.9), iC, de(a) / 2 + 0.0015, de(a) / 2 - esp(a), m);
    if (k === 'registro') {   /* esfera com a alavanca (¼ de volta) */
      const y = ptA.p[1]; P.esfera(rC * 1.5, 0, y, 0, K.metal(0xb08d57, 0.35), { seg: 20, segV: 12 });
      P.cil(0.004, 0.004, rC * 1.5 + 0.01, 0, y + rC * 1.5, 0, K.metal(0xb08d57));
      P.sub(0, y + rC * 1.5 + 0.012, 0, { movel: { chave: 'registro364', tipo: 'porta', eixo: 'y', angulo: Math.PI / 2, legado: true, rotulos: ['abrir o registro', 'fechar o registro'] } }, (Q) => Q.caixa(0.075, 0.006, 0.016, 0.03, 0, 0, K.pintado(0xb91c1c), { r: 0.003 }));
    }
  }

  /* ═════════════ portas no mundo ═════════════ */
  /* adaptadores hidráulicos da 360ª (eixo local x, altura y = max(r1, r2)) */
  const AD = { luva_red: ['32', '25'], bucha_red: ['25', '20'], adapt_rosca: ['25', 'r34'], joelho90: ['25', '25'], te: ['25', '25'], niple: ['r34', 'r34'], engate_mangueira: ['r34', 'm12'], adapt_cobre: ['25', 'cu22'] };
  function portasAdaptador(o) {
    const H = window.Adaptadores360 && Adaptadores360.HID, k = mdl(o), d = H && H[k]; if (!d || !AD[k]) return null;
    const y = Math.max(d.d1, d.d2) / 2, L = d.L, [ka, kb] = AD[k], pt = (id, p, n, dn, ponta) => ({ id, p, n, dn, ponta });
    const pa = /^r/.test(ka) ? (k === 'niple' ? 'rosca' : 'roscaF') : 'sold', pbb = /^r/.test(kb) ? (k === 'niple' || k === 'adapt_rosca' ? 'rosca' : 'roscaF') : 'sold';
    if (d.forma === 'joelho') return { portas: [pt('a', [-L, y, 0], [-1, 0, 0], ka, pa), pt('b', [0, y + L, 0], [0, 1, 0], kb, pbb)], cam: [[[-L, y, 0], [0, y, 0], [0, y + L, 0]]] };
    if (d.forma === 'te') return { portas: [pt('a', [-L / 2, y, 0], [-1, 0, 0], ka, pa), pt('b', [L / 2, y, 0], [1, 0, 0], ka, pa), pt('c', [0, y + L / 2, 0], [0, 1, 0], ka, pa)], cam: [[[-L / 2, y, 0], [L / 2, y, 0]], [[0, y, 0], [0, y + L / 2, 0]]] };
    return { portas: [pt('a', [-L / 2, y, 0], [-1, 0, 0], ka, pa), pt('b', [L / 2, y, 0], [1, 0, 0], kb, pbb)], cam: [[[-L / 2, y, 0], [L / 2, y, 0]]] };
  }
  const TUBO_AGUA = { pvc25: '25', pvc32: '32', pvc50: '50', ppr25: '25', prumada_pvc50: '50', prumada_pvc60: '60', queda_esgoto_100: '100' };
  function portasTuboAgua(o) {
    const k = mdl(o), dn = TUBO_AGUA[k]; if (!dn) return null; const m = OD().REG['tubo-agua'].modelos[k];
    if (/^(prumada|queda)/.test(k)) { const H = +o.altura || m.h; return { portas: [{ id: 'a', p: [0, 0, 0], n: [0, -1, 0], dn, ponta: 'sold' }, { id: 'b', p: [0, H, 0], n: [0, 1, 0], dn, ponta: 'sold' }], cam: [[[0, 0, 0], [0, H, 0]]] }; }
    const W = +o.largura || m.w, h = +o.altura || m.h, y = Math.max(de(dn) / 2, h / 2);
    return { portas: [{ id: 'a', p: [-W / 2, y, 0], n: [-1, 0, 0], dn, ponta: 'sold' }, { id: 'b', p: [W / 2, y, 0], n: [1, 0, 0], dn, ponta: 'sold' }], cam: [[[-W / 2, y, 0], [W / 2, y, 0]]] };
  }
  /** Peça hidráulica? (móvel pelo encaixe) */
  function ehHid(o) { if (!o) return false; if (ehKit(o)) return true; if (o.tipo === 'adaptador') return !!AD[mdl(o)]; if (o.tipo === 'tubo-agua') return !!TUBO_AGUA[mdl(o)]; return false; }
  const EXTERNOS = {};   /* [376ª] outros aparelhos com pontos de água: EXTERNOS[tipo] = (obj) => ({ portas, cam, consumo: true }) */
  function formaDe(o) {
    if (ehKit(o)) return forma(o);
    if (EXTERNOS[o.tipo]) { const x = EXTERNOS[o.tipo](o); if (x && x.pia378) { const p = PIA_LOCAL.get(o.id); return p ? Object.assign({}, p, { portas: x.portas.concat(p.portas) }) : x; } if (x || o.tipo !== 'tanque364') return x; }   /* [378ª] pia: o ponto de água fria (js/agua-378-tipos.js) e a ponta do esgoto medida no 3D */
    if (o.tipo === 'adaptador') return portasAdaptador(o); if (o.tipo === 'tubo-agua') return portasTuboAgua(o); const tq = window.TanquesAgua375 && TanquesAgua375.hidraulica(o); if (tq) { tq.estado = {}; Object.keys(tq.saidas).forEach((id) => { tq.estado[id] = { v: abertoEm(o, tq.saidas[id]) ? 1 : 0 }; }); return tq; } return PIA_LOCAL.get(o.id) || null; }   /* [375ª F] tanques de água e reservatório elevado entram no sistema como fonte */
  /* pias: o fim do cano de esgoto de cada cuba (filete de água 'agua363:…:cano'), guardado no referencial do objeto para o 2D também */
  const PIA_LOCAL = new Map(), TICK = { n: 0 };
  const efet = (o) => (o.elevacao || 0) + (o.semY0 ? 0 : ((typeof OBJECT3D_PROFILES !== 'undefined' && OBJECT3D_PROFILES[o.tipo] && OBJECT3D_PROFILES[o.tipo].y0) || 0));
  /* [378ª] a altura do andar entra na conta (peça em andar alto, em 2D ou fora da cena, ficava medida a partir do térreo) */
  const baseAndar = (o) => (+o.piso ? (+o.piso) * ((EST.mapa && EST.mapa.alturaPiso) || 2.8) : 0);
  function poseFormula(o) { return { x: +o.x || 0, y: efet(o) + baseAndar(o), z: +o.y || 0, ry: window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0) }; }
  function aplicaPose(ps, p) { const c = Math.cos(ps.ry), s = Math.sin(ps.ry); return [ps.x + p[0] * c + p[2] * s, ps.y + p[1], ps.z - p[0] * s + p[2] * c]; }
  function giraDir(ry, n) { const c = Math.cos(ry), s = Math.sin(ry); return [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]; }
  /* grupo 3D de um objeto do ObjDet (userData.odObjId) */
  const GRUPOS = { eng: null, n: -1, mapa: new Map(), tk: -1 };
  function grupoDe(eng, id) {
    if (!eng || !eng._group) return null;
    let g = GRUPOS.eng === eng ? GRUPOS.mapa.get(id) : null;
    if (g) { let p = g; while (p.parent) p = p.parent; if (p.isScene) return g; }
    if (GRUPOS.eng !== eng || (GRUPOS.tk !== TICK.n && (GRUPOS.n !== eng._group.children.length || g || !GRUPOS.mapa.has(id)))) {   /* [378ª] uma vez por leitura: peça de outro andar (fora da cena) refazia a lista a cada busca */
      GRUPOS.tk = TICK.n; GRUPOS.eng = eng; GRUPOS.n = eng._group.children.length; GRUPOS.mapa = new Map();
      eng._group.children.forEach((x) => { const i = x.userData && x.userData.odObjId; if (i != null) GRUPOS.mapa.set(i, x); });
    }
    return GRUPOS.mapa.get(id) || null;
  }
  function poseDe(o, eng) {
    const g = eng ? grupoDe(eng, o.id) : null;
    if (g) { g.updateWorldMatrix(true, false); const e = g.matrixWorld.elements, ry = Math.atan2(e[8], e[0]); return { x: e[12], y: e[13], z: e[14], ry, g }; }
    return poseFormula(o);
  }
  function lerPias(eng, mapa) {
    const PS = KIT() && KIT().PIAS; if (!PS || !eng) return;
    if (!PS.size) return; const ids = idsDe(mapa);
    PS.forEach((S) => {
      const c = S.agua && S.agua.cano, o = S.alav && S.alav.userData.odMovel && S.alav.userData.odMovel.obj; if (!c || !o || !ids.has(o.id)) return;
      const pth = c.geometry && c.geometry.parameters && c.geometry.parameters.path; if (!pth) return;
      /* [378ª] a posição do cano só é medida de novo se a pia saiu do lugar; o que muda sempre é a água */
      const mv0 = S.alav.userData.odMovel, k0 = mv0.k || 0, tp0 = !!(S.plug && (S.plug.userData.odMovel.k || 0) > 0.9), v0 = (S.lam > 0.05 || k0 > 0.03) && !tp0 ? 1 : 0, gp = grupoDe(eng, o.id) || S.g, mk = S._h378, ex = PIA_LOCAL.get(o.id);
      if (mk && ex && mk.g === gp && mk.c === c && (!gp || (mk.x === gp.position.x && mk.y === gp.position.y && mk.z === gp.position.z && mk.r === gp.rotation.y))) { const pr = ex.estado[mk.id]; ex.estado[mk.id] = { v: pr && pr.tk === TICK.n ? Math.max(pr.v, v0) : v0, tk: TICK.n }; return; }
      c.updateWorldMatrix(true, false); const p = pth.getPointAt(1).applyMatrix4(c.matrixWorld), t = pth.getTangentAt(1).transformDirection(c.matrixWorld);
      const ps = poseFormula(o), g = grupoDe(eng, o.id) || S.g; let base = ps;
      if (g) { g.updateWorldMatrix(true, false); const e = g.matrixWorld.elements; base = { x: e[12], y: e[13], z: e[14], ry: Math.atan2(e[8], e[0]) }; }
      const cs = Math.cos(-base.ry), sn = Math.sin(-base.ry), dx = p.x - base.x, dz = p.z - base.z;
      const loc = [dx * cs + dz * sn, p.y - base.y, -dx * sn + dz * cs], nl = giraDir(-base.ry, [t.x, t.y, t.z]);
      const ant = PIA_LOCAL.get(o.id) || { portas: [], cam: [], pia: true, fontes: new Set() };
      const id = 'esgoto' + loc.map((v) => Math.round(v * 100)).join('_');
      if (!ant.portas.some((q) => q.id === id)) ant.portas.push({ id, p: loc, n: nl, dn: '40', ponta: 'sold', pia: true });
      ant.estado = ant.estado || {}; const mv = S.alav.userData.odMovel, k = mv.k || 0, tamp = !!(S.plug && (S.plug.userData.odMovel.k || 0) > 0.9), v = (S.lam > 0.05 || k > 0.03) && !tamp ? 1 : 0, pr = ant.estado[id];
      ant.estado[id] = { v: pr && pr.tk === TICK.n ? Math.max(pr.v, v) : v, tk: TICK.n };
      PIA_LOCAL.set(o.id, ant); S._h378 = { id, c, g: gp, x: gp ? gp.position.x : 0, y: gp ? gp.position.y : 0, z: gp ? gp.position.z : 0, r: gp ? gp.rotation.y : 0 };
    });
  }
  const IDS = { mapa: null, n: -1, t: 0, s: new Set() };
  function idsDe(mapa) { const n = (mapa.objects || []).length, t = performance.now(); if (IDS.mapa !== mapa || IDS.n !== n || t - IDS.t > 5000) { IDS.mapa = mapa; IDS.n = n; IDS.t = t; IDS.s = new Set((mapa.objects || []).map((o) => o.id)); } return IDS.s; }

  /* ═════════════ estado do sistema (grafo) ═════════════ */
  const EST = { ctx: null, mapa: null, eng: null, pecas: [], portas: [], ligs: [], sistemas: [], fluxo: null, movendo: new Map(), poses: new Map(), cand: null, ultimoCalc: 0, ver378: 0, mudadas: [] };
  function contexto() {
    const v = V3(), em3D = document.body.classList.contains('view3d-aberto') && v && v._engine && v._container && v._container.isConnected && v._map;
    if (em3D) return { modo: '3d', mapa: v._map, eng: v._engine };
    const m = MV(); if (m && m._map) return { modo: '2d', mapa: m._map, eng: null };
    return null;
  }
  /* [378ª] peças móveis da cena por objeto (antes cada pergunta "está aberto?" percorria todas as portas e gavetas da cena) */
  const MOVE = { eng: null, n: -1, tk: -9, m: new Map() };
  function movelDe(id, ch) {
    const e = EST.eng, S = e && e._odMoveis; if (!S) return null;
    if (MOVE.eng !== e || MOVE.n !== S.size || TICK.n - MOVE.tk > 12) { MOVE.eng = e; MOVE.n = S.size; MOVE.tk = TICK.n; MOVE.m = new Map(); S.forEach((x) => { const mv = x.userData && x.userData.odMovel; if (mv && mv.obj && /364|^torneira|375|378/.test(mv.chave || '')) MOVE.m.set(mv.obj.id + '|' + mv.chave, mv); }); }
    return MOVE.m.get(id + '|' + ch) || null;
  }
  const abertoEm = (o, ch) => {
    const mv = movelDe(o.id, ch); if (mv) return (mv.k || 0) > 0.5;
    const a = o.abertos; if (a && Object.prototype.hasOwnProperty.call(a, ch)) return !!a[ch];
    return ch === 'registro364' && /^registro/.test(mdl(o));   /* registro em linha nasce aberto; o da parede nasce fechado */
  };
  function compat(p, q) {
    const a = p.dn, b = q.dn;
    if (a === 'flex' || b === 'flex') return !!(FLEX_OK[a === 'flex' ? b : a]);
    if (a !== b) return false;
    const fa = /^rosca/.test(p.ponta) ? 'R' : 'S', fb = /^rosca/.test(q.ponta) ? 'R' : 'S'; if (fa !== fb) return false;
    if (fa === 'R') return p.ponta !== q.ponta || !!(p.uni || q.uni);   /* macho ↔ fêmea (a torneira também aceita um niple: mapas antigos continuam ligados) */
    return true;
  }
  /* ── [378ª] quais objetos do mapa têm pontos de água ou de esgoto (refeita quando o mapa muda) ── */
  const CAND = { mapa: null, n: -1, t: 0, ext: -1, pia: -1, lista: [] }, SIG = new Map();
  function candidatos(mapa) {
    const objs = mapa.objects || [], t = performance.now(), ext = Object.keys(EXTERNOS).length;
    if (CAND.mapa === mapa && CAND.n === objs.length && CAND.ext === ext && CAND.pia === PIA_LOCAL.size && t - CAND.t < 1500) return CAND.lista;
    if (CAND.mapa !== mapa) SIG.clear(); Object.assign(CAND, { mapa, n: objs.length, t, ext, pia: PIA_LOCAL.size });
    const kit = objs.filter(ehHid), tem = kit.length > 0;   /* [376ª] aparelhos (chuveiro…) só entram quando há tubulação no mapa */
    CAND.lista = objs.filter((o) => PIA_LOCAL.has(o.id) || o.tipo === 'tanque364' || ehHid(o) || (tem && EXTERNOS[o.tipo])); return CAND.lista;
  }
  const PROPS = ['x', 'y', 'elevacao', 'angulo', 'largura', 'altura', 'profundidade', 'modelo', 'dn364', 'dn364b', 'pos364', 'linha364', 'ponta364a', 'ponta364b', 'piso', 'sifao364', 'calha', 'tubo', 'chuv376', 'beb369', 'agua378', 'nome'];
  /** a peça mudou de lugar ou de forma desde a última leitura? (só compara números) */
  function mudou(o, eng) {
    let s = SIG.get(o.id), m = false; if (!s) { s = { v: [], g: null }; SIG.set(o.id, s); m = true; }
    for (let i = 0; i < PROPS.length; i++) { const v = o[PROPS[i]]; if (s.v[i] !== v) { s.v[i] = v; m = true; } }
    const g = eng ? grupoDe(eng, o.id) : null; s.g = g;
    if (g) { const p = g.position, r = g.rotation; if (Math.abs((s.x == null ? 1e9 : s.x) - p.x) > 1e-6 || Math.abs(s.y - p.y) > 1e-6 || Math.abs(s.z - p.z) > 1e-6 || Math.abs(s.r - r.y) > 1e-6) { s.x = p.x; s.y = p.y; s.z = p.z; s.r = r.y; if (s.pg) { const q = s.pg; if (Math.abs(q.x - p.x) > 1e-4 || Math.abs(q.y - p.y) > 1e-4 || Math.abs(q.z - p.z) > 1e-4) m = true; } else m = true; } }
    return m;
  }
  let sigPiaAnt = '', tCompleto = 0;
  function recalcular() {
    const c = contexto(); EST.ctx = c; if (!c) { if (EST.pecas.length) EST.ver378++; EST.pecas = []; EST.portas = []; EST.ligs = []; EST.sistemas = []; EST.mapaLido = null; return; }
    EST.mapa = c.mapa; EST.eng = c.eng;
    TICK.n++; if (c.eng) try { lerPias(c.eng, c.mapa); } catch (e) { /* ignora */ }
    const L = candidatos(c.mapa); let sigPia = ''; EST.mudadas = [];
    let refaz = EST.mapaLido !== c.mapa || EST.modoLido !== c.modo || EST.lidos !== L; EST.lidos = L;
    L.forEach((o) => { if (mudou(o, c.eng)) { refaz = true; EST.mudadas.push(o.id); } if (o.tipo !== 'hidraulica364') { const pl = PIA_LOCAL.get(o.id); if (pl) sigPia += pl.portas.length + ';'; } });
    if (sigPia !== sigPiaAnt) { sigPiaAnt = sigPia; refaz = true; }
    const t = performance.now(); if (!refaz && L.length < 400 && t - tCompleto > 4000) refaz = true;   /* rede pequena: relê tudo de vez em quando, para pegar mudança que não passa pelos campos comparados */
    if (refaz) {
      tCompleto = t; EST.mapaLido = c.mapa; EST.modoLido = c.modo; const pecas = [], portas = [];
      L.forEach((o) => {
        const f = formaDe(o); if (!f || !f.portas || !f.portas.length) return;
        const ps = poseDe(o, c.eng), pc = { o, f, ps, portas: [], id: o.id, kit: ehKit(o), pia: !!f.pia, nome: o.nome || (ehKit(o) ? MOD[mdl(o)].rot : o.tipo) }; const sg = SIG.get(o.id); if (sg) sg.pg = ps;
        f.portas.forEach((pt) => { const w = { peca: pc, pt, w: aplicaPose(ps, pt.p), n: giraDir(ps.ry, pt.n), lig: null, inc: null }; pc.portas.push(w); portas.push(w); });
        pc.consumo = !!f.consumo; pecas.push(pc);
      });
      /* ligações (grade de 5 cm, com chave numérica) */
      const grade = new Map(), H1 = 73856093, H2 = 19349663, H3 = 83492791, ch = (x, y, z) => ((x * H1) ^ (y * H2) ^ (z * H3)) | 0;
      portas.forEach((p) => { p.gx = Math.round(p.w[0] / 0.05); p.gy = Math.round(p.w[1] / 0.05); p.gz = Math.round(p.w[2] / 0.05); const k = ch(p.gx, p.gy, p.gz); (grade.get(k) || grade.set(k, []).get(k)).push(p); });
      const ligs = [];
      portas.forEach((p) => {
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const cel = grade.get(ch(p.gx + i, p.gy + j, p.gz + k)); if (!cel) continue; for (const q of cel) {
          if (q === p || q.peca === p.peca || p.lig === q || q.gx !== p.gx + i || q.gy !== p.gy + j || q.gz !== p.gz + k) continue;
          const d = Math.hypot(p.w[0] - q.w[0], p.w[1] - q.w[1], p.w[2] - q.w[2]), dot = p.n[0] * q.n[0] + p.n[1] * q.n[1] + p.n[2] * q.n[2];
          if (d > 0.012 || dot > -0.85) continue;
          if (compat(p.pt, q.pt)) { if (!p.lig && !q.lig) { p.lig = q; q.lig = p; ligs.push([p, q]); } }
          else if (!p.lig) { p.inc = q; q.inc = q.inc || p; }
        } }
      });
      EST.pecas = pecas; EST.portas = portas; EST.ligs = ligs; EST.porId = new Map(pecas.map((p) => [p.id, p]));
      /* sistemas = componentes conexos */
      const sis = [], vis = new Set();
      pecas.forEach((pc) => {
        if (vis.has(pc)) return; const s = { pecas: [], livres: 0, inc: 0 }, pilha = [pc]; vis.add(pc);
        while (pilha.length) { const x = pilha.pop(); s.pecas.push(x); x.portas.forEach((p) => { if (p.lig && !vis.has(p.lig.peca)) { vis.add(p.lig.peca); pilha.push(p.lig.peca); } if (!p.lig && !p.pt.pia && !p.pt.u) s.livres++; if (p.inc) s.inc++; }); }
        if (s.pecas.length > 1 || s.pecas.some((x) => x.kit)) sis.push(s);
      });
      EST.sistemas = sis; EST.mudaveis = pecas.filter((pc) => pc.pia || (pc.kit && /^(ponto_agua|registro|torneira|ralo)/.test(mdl(pc.o))));
      const sig = pecas.length + ':' + ligs.map((l) => l[0].peca.id + l[0].pt.id + l[1].peca.id + l[1].pt.id).join(','); if (sig !== EST.sigLig || EST.mudadas.length) { EST.sigLig = sig; EST.ver378++; }
      EST.sigFluxo = null;
    }
    /* o fluxo só é refeito quando uma torneira, um registro ou uma pia muda */
    let sf = ''; (EST.mudaveis || []).forEach((pc) => { if (pc.o.tipo === 'tanque364' && window.TanquesAgua375) { const f = formaDe(pc.o); if (f && f.estado) pc.f.estado = f.estado; } if (pc.pia) { const e = pc.f.estado; if (e) for (const k in e) sf += e[k].v ? 1 : 0; } else { const m = mdl(pc.o); sf += m === 'ralo' ? (EST.raloMolhado && EST.raloMolhado(pc) ? 1 : 0) : abertoEm(pc.o, m === 'torneira' ? 'torneira' : 'registro364') ? 1 : 0; } });
    if (sf !== EST.sigFluxo) { EST.sigFluxo = sf; EST.fluxo = simularFluxo(EST.pecas); EST.verFluxo = (EST.verFluxo || 0) + 1; }
  }

  /* ═════════════ água ═════════════ */
  function simularFluxo(pecas) {
    const fontes = [], soltas = [];   /* soltas: registro de tanque aberto sem nada ligado → derrama ali mesmo */
    pecas.forEach((pc) => {
      if (pc.kit && mdl(pc.o) === 'ponto_agua' && abertoEm(pc.o, 'registro364')) fontes.push({ porta: pc.portas[0], pressao: true });
      if (pc.pia && pc.f.estado) pc.portas.forEach((p) => { const e = pc.f.estado[p.pt.id]; if (!e || !e.v) return; if (p.lig) fontes.push({ porta: p, pressao: !!pc.f.pressao }); else if (pc.f.pressao) soltas.push(p); });
    });
    const molhadas = new Map(), derrames = [], pingos = [], jatos = [], chegou = [], tampadas = [];
    const consumo = new Map(), medidos = new Set();   /* [376ª] chuveiros que recebem água: id → portas com pressão */
    pecas.forEach((pc) => { if (pc.kit && mdl(pc.o) === 'ralo' && EST.raloMolhado && EST.raloMolhado(pc)) fontes.push({ porta: pc.portas[0], pressao: false }); });
    const passa = (pc) => !(pc.kit && /^registro/.test(mdl(pc.o)) && !abertoEm(pc.o, 'registro364'));
    fontes.forEach((F) => {
      const fila = [[F.porta.peca, F.porta]], vistos = new Set([F.porta.peca]);
      if (F.porta.peca.pia) { /* da pia sai pelo cano: começa na peça ligada */ fila.length = 0; const q = F.porta.lig; if (!q) return; fila.push([q.peca, q]); vistos.add(q.peca); }
      while (fila.length) {
        const [pc, ent] = fila.shift(); const m = pc.kit ? mdl(pc.o) : '';
        molhadas.set(pc, Math.max(molhadas.get(pc) || 0, F.pressao ? 2 : 1));
        if (pc.consumo) { if (F.pressao && ent) { const s = consumo.get(pc.id) || {}; s[ent.pt.id] = true; consumo.set(pc.id, s); } continue; }
        if (m === 'retencao' && ent && ent.pt.id === 'b') continue;
        if (m === 'hidrometro') medidos.add(pc);
        if (!passa(pc)) continue;
        if (m === 'tampao' || m === 'plug') { if (ent && abertoEm(pc.o, 'tampao380')) derrames.push({ porta: Object.assign({}, ent, { n: ent.n.map((v) => -v), lig: null }), pressao: F.pressao, inc: false }); else tampadas.push(pc); continue; }   /* [380ª V8] sem o tampão, a água sai pela boca do cano */
        if (m === 'saida_esgoto' && ent) { chegou.push(pc); continue; }
        if (m === 'torneira') { if (abertoEm(pc.o, 'torneira') && F.pressao) jatos.push(pc); continue; }
        if (pc.pia) { chegou.push(pc); continue; }
        pc.portas.forEach((p) => {
          if (p === ent && !(m === 'ponto_agua' || m === 'ralo')) return;
          if (p.lig) {
            const q = p.lig; if (ehJuntaFlex(p, q) && !vedada(p, q)) pingos.push(p);
            if (!vistos.has(q.peca)) { vistos.add(q.peca); fila.push([q.peca, q]); }
          } else if (p !== ent) derrames.push({ porta: p, pressao: F.pressao, inc: !!p.inc });
        });
      }
    });
    soltas.forEach((p) => derrames.push({ porta: p, pressao: true, inc: false }));
    return { fontes, molhadas, derrames, pingos, jatos, chegou, tampadas, consumo, medidos };
  }
  const ehJuntaFlex = (p, q) => p.pt.dn === 'flex' || q.pt.dn === 'flex';
  const vedada = (p, q) => { const s = p.pt.dn === 'flex' ? p.peca : q.peca; return s.o.vedacao364 !== false || (p.peca.kit && mdl(p.peca.o) === 'borracha') || (q.peca.kit && mdl(q.peca.o) === 'borracha'); };

  /* ═════════════ encaixe (snap) ═════════════ */
  let botaoApertado = false;
  ['pointerdown', 'mousedown'].forEach((ev) => window.addEventListener(ev, () => { botaoApertado = true; }, true));
  ['pointerup', 'mouseup', 'pointercancel', 'blur'].forEach((ev) => window.addEventListener(ev, () => { botaoApertado = false; }, true));
  const sigPose = (o) => [o.x, o.y, o.elevacao, o.angulo, o.largura, o.altura, o.modelo, o.dn364, o.dn364b, o.pos364, JSON.stringify(o.sifao364 || '')].join('|');
  const alpha = (v) => Math.atan2(-v[2], v[0]);
  function melhorEncaixe(pc) {
    let best = null; const sif = pc.kit && mdl(pc.o) === 'sifao', R = sif ? 0.16 : 0.10;
    pc.portas.forEach((p) => {
      if (p.lig) return;
      EST.portas.forEach((q) => {
        if (q.peca === pc || q.lig) return;
        const d = Math.hypot(p.w[0] - q.w[0], p.w[1] - q.w[1], p.w[2] - q.w[2]); if (d > R || (best && d >= best.d)) return;
        if (!compat(p.pt, q.pt)) return;
        const vert = Math.abs(p.n[1]) > 0.9, vq = Math.abs(q.n[1]) > 0.9;
        if (!sif) { if (vert !== vq) return; if (vert && p.n[1] * q.n[1] > 0) return; }
        best = { p, q, d };
      });
    });
    return best;
  }
  /** Pose (x, z, elevação, ângulo) que faz a porta p da peça coincidir com q (apontando contra). */
  function poseEncaixada(c) {
    const pc = c.p.peca, ps = pc.ps, nl = c.p.pt.n, vert = Math.abs(nl[1]) > 0.9;
    const ry = vert ? ps.ry : alpha([-c.q.n[0], 0, -c.q.n[2]]) - alpha(nl), pr = aplicaPose({ x: 0, y: 0, z: 0, ry }, c.p.pt.p);
    return { x: c.q.w[0] - pr[0], y: c.q.w[1] - pr[1], z: c.q.w[2] - pr[2], ry };
  }
  function espelhos(o) { const out = []; [MV() && MV()._map, V3() && V3()._map].forEach((m) => { const x = m && (m.objects || []).find((y) => y.id === o.id); if (x && out.indexOf(x) < 0) out.push(x); }); return out.length ? out : [o]; }
  async function gravar(rotulo, objs) {
    const v = V3(), m = MV();
    objs.forEach((o) => { try { if (v && v._engine && v._map && (v._map.objects || []).includes(o)) v._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } });
    try { if (m && m._map) { m._redrawDirty = true; await m._saveMap(rotulo); } else if (v && v._map && window.DB) await DB.saveMap(v._map); } catch (e) { console.warn('[Hidraulica364] gravar', e); }
    try { if (m && m._renderer) { m._redrawDirty = true; m._renderer.render(); } } catch (e) { /* ignora */ }
  }
  function aplicarEncaixe(c) {
    const pc = c.p.peca, o = pc.o, antes = {}, CAMPOS = ['x', 'y', 'elevacao', 'angulo', 'semY0', 'sifao364'];
    CAMPOS.forEach((k) => { antes[k] = o[k] === undefined ? undefined : JSON.parse(JSON.stringify(o[k])); });
    if (pc.kit && mdl(o) === 'sifao') {   /* sifão: a ponta estica até a porta (o corpo fica onde está) */
      const ps = pc.ps, cs = Math.cos(-ps.ry), sn = Math.sin(-ps.ry), dx = c.q.w[0] - ps.x, dz = c.q.w[2] - ps.z;
      const loc = [dx * cs + dz * sn, c.q.w[1] - ps.y, -dx * sn + dz * cs], nl = giraDir(-ps.ry, c.q.n).map((v) => -v);
      const f = forma(o), s = Object.assign({ a: f.portas[0].p, na: f.portas[0].n, b: f.portas[1].p, nb: f.portas[1].n }, o.sifao364 || {});
      const outra = c.p.pt.id === 'a' ? s.b : s.a; if (Math.hypot(loc[0] - outra[0], loc[1] - outra[1], loc[2] - outra[2]) > 0.7) { toast('↔️ O sifão estica até 70 cm: aproxime o sifão da peça.', 'warn'); return false; }
      if (c.p.pt.id === 'a') { s.a = loc.map((v) => +v.toFixed(4)); s.na = nl.map((v) => +v.toFixed(4)); } else { s.b = loc.map((v) => +v.toFixed(4)); s.nb = nl.map((v) => +v.toFixed(4)); }
      espelhos(o).forEach((x) => { x.sifao364 = JSON.parse(JSON.stringify(s)); });
    } else {
      const np = poseEncaixada(c), dy = np.y - pc.ps.y, ang = -np.ry;   /* objAnguloToRotY(a) = -a */
      const elev = (typeof o.elevacao === 'number' ? o.elevacao : efet(o)) + dy;
      espelhos(o).forEach((x) => { x.x = +np.x.toFixed(5); x.y = +np.z.toFixed(5); x.angulo = +(((ang % TAU) + TAU) % TAU).toFixed(6); x.elevacao = +elev.toFixed(5); x._elevAuto = false; if (typeof o.elevacao !== 'number' && !ehKit(o)) x.semY0 = true; });
    }
    const depois = {}; CAMPOS.forEach((k) => { depois[k] = o[k] === undefined ? undefined : JSON.parse(JSON.stringify(o[k])); });
    EST.poses.set(o.id, sigPose(o));
    const rot = '🔗 Encaixe: ' + (pc.nome || 'peça') + ' em ' + (c.q.peca.nome || 'peça');
    const por = (f) => () => { espelhos(o).forEach((x) => CAMPOS.forEach((k) => { if (f[k] === undefined) delete x[k]; else x[k] = JSON.parse(JSON.stringify(f[k])); })); EST.poses.set(o.id, sigPose(o)); return gravar(rot, espelhos(o)); };
    try { if (window.History && History.push) History.push({ label: rot, undo: por(antes), redo: por(depois) }); } catch (e) { /* ignora */ }
    gravar(rot, espelhos(o));
    toast('🔗 Encaixado: ' + rotDN(c.q.pt.dn) + ' — ' + esc(c.q.peca.nome).slice(0, 60));
    try { if (window.StepRecorder && StepRecorder.ativo && StepRecorder.ativo()) StepRecorder.diag('hidraulica-encaixe', { peca: pc.nome, alvo: c.q.peca.nome, distancia_mm: Math.round(c.d * 1000) }); } catch (e) { /* ignora */ }
    return true;
  }
  function tique() {
    try {
      recalcular(); const agora = performance.now();
      const mid = EST.ctx ? EST.ctx.modo + '|' + (EST.mapa && EST.mapa.id) : '';
      if (mid !== EST.mapaId) { EST.mapaId = mid; EST.poses.clear(); EST.movendo.clear(); EST.iniciado = false; }   /* mapa aberto/trocado: nada "se mexeu" */
      const novos = [], olhar = EST.iniciado ? (EST.mudadas || []).map((id) => EST.porId && EST.porId.get(id)).filter(Boolean) : EST.pecas;   /* [378ª] só as que mudaram nesta leitura */
      olhar.forEach((pc) => {
        if (pc.pia || pc.consumo || pc.f.fixo378) return; const s = sigPose(pc.o), a = EST.poses.get(pc.id);
        if (a === undefined) { EST.poses.set(pc.id, s); novos.push(pc.id); return; }
        if (a !== s) { EST.poses.set(pc.id, s); EST.movendo.set(pc.id, agora); }
      });
      if (EST.iniciado && novos.length <= 2) novos.forEach((id) => EST.movendo.set(id, agora));   /* peça recém-inserida também encaixa */
      EST.iniciado = true;
      let cand = null;
      if (cfg.snap) EST.movendo.forEach((t, id) => {
        if (agora - t > 2500) { EST.movendo.delete(id); return; }
        const pc = EST.porId && EST.porId.get(id); if (!pc) return; const b = melhorEncaixe(pc); if (b && b.d > 0.0006 && (!cand || b.d < cand.d)) cand = Object.assign(b, { t });
      });
      EST.cand = cand;
      if (cand && !botaoApertado && agora - cand.t > 280) { EST.movendo.delete(cand.p.peca.id); EST.cand = null; aplicarEncaixe(cand); }
      desenhar3D(); pedir2D();
      atualizarJanela();
    } catch (e) { console.warn('[Hidraulica364] tique', e); }
  }

  /* ═════════════ 3D: marcadores, guia, fantasma, água ═════════════ */
  const G3 = { eng: null, grupo: null, mats: null, fant: null, fantId: null, agua: new Map(), derr: [], t: 0 };
  function mats(T) {
    if (G3.mats) return G3.mats;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = 'rgba(80,160,255,0.75)'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(230,245,255,' + (0.4 + Math.random() * 0.5) + ')'; g.fillRect(Math.random() * 64, Math.random() * 64, 10 + Math.random() * 18, 1 + Math.random() * 2); }
    const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping;
    const mk = (c) => new T.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.9 });
    G3.mats = { livre: mk(0xf59e0b), lig: mk(0x22c55e), inc: mk(0xef4444), guia: new T.LineDashedMaterial({ color: 0x22d3ee, dashSize: 0.02, gapSize: 0.012, depthTest: false, transparent: true }),
      fant: new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.35, depthWrite: false }), agua: new T.MeshStandardMaterial({ color: 0x9fd4ff, emissive: 0x16466e, map: tx, transparent: true, opacity: 0.7, roughness: 0.05, depthWrite: false }), tx };
    return G3.mats;
  }
  function grupo3D(eng) {
    if (G3.eng !== eng || !G3.grupo || !G3.grupo.parent) { const T = eng.THREE; G3.eng = eng; G3.grupo = new T.Group(); G3.grupo.name = 'hidraulica364'; G3.grupo.userData.semAssar = true; eng.scene.add(G3.grupo); G3.agua = new Map(); G3.fant = null; }
    return G3.grupo;
  }
  function limpar(gr, filtro) { [...gr.children].forEach((x) => { if (filtro && !filtro(x)) return; gr.remove(x); if (x.geometry && !x.userData.geoComp) x.geometry.dispose(); if (x.userData.matProprio && x.material) x.material.dispose(); }); }
  function desenhar3D() {
    const c = EST.ctx; if (!c || c.modo !== '3d') { if (G3.grupo && G3.grupo.parent) G3.grupo.parent.remove(G3.grupo); G3.grupo = null; return; }
    if (!c.eng || !c.eng.THREE) return;   /* [375ª A] o 3D ainda está abrindo */
    if (!EST.pecas.length) { if (G3.grupo && G3.grupo.children.length) limpar(G3.grupo, (x) => x.userData.tmp364); return; }
    const eng = c.eng, T = eng.THREE, gr = grupo3D(eng), M = mats(T), cam = eng.camera, volume = !!(window.Agua378 && Agua378.cfg().ativo !== false);   /* [378ª] com os litros simulados, quem desenha a água é js/agua-378-cena.js */
    const cel = cam ? [cam.position.x, cam.position.y, cam.position.z].map((v) => Math.round(v * 2)).join(',') : '', sg = [EST.ver378, EST.verFluxo, cel, cfg.marcadores, cfg.raiox, cfg.guias, volume, eng.scene.id].join('|'), fl0 = EST.fluxo, correndo = !volume && fl0 && (fl0.derrames.length || fl0.pingos.length || fl0.jatos.length);
    if (sg === G3.sig && !EST.cand && !G3.tinhaCand && !correndo && gr === G3.grSig) return; G3.sig = sg; G3.grSig = gr; G3.tinhaCand = !!EST.cand;   /* nada mudou: não refaz a malha */
    limpar(gr, (x) => x.userData.tmp364);
    /* marcadores (até 4 m da câmera) */
    if (cfg.marcadores && cam) EST.portas.forEach((p) => {
      if ((p.pt.pia || p.pt.u) && !p.lig) return; const d = Math.hypot(p.w[0] - cam.position.x, p.w[1] - cam.position.y, p.w[2] - cam.position.z); if (d > 4) return;
      const r = Math.max(0.006, de(p.pt.dn === 'flex' ? 40 : p.pt.dn) * 0.18), m = new T.Mesh(M.esf || (M.esf = new T.SphereGeometry(1, 10, 8)), p.inc ? M.inc : p.lig ? M.lig : M.livre); m.scale.setScalar(r); m.userData.geoComp = true;
      m.position.set(p.w[0] + p.n[0] * 0.004, p.w[1] + p.n[1] * 0.004, p.w[2] + p.n[2] * 0.004); m.renderOrder = 20; m.userData.tmp364 = true; m.raycast = () => {}; gr.add(m);
    });
    /* guia + fantasma do encaixe que vai acontecer */
    const cd = EST.cand;
    if (cd && cfg.guias) {
      const gL = new T.BufferGeometry().setFromPoints([new T.Vector3(...cd.p.w), new T.Vector3(...cd.q.w)]), L = new T.Line(gL, M.guia); L.computeLineDistances(); L.renderOrder = 21; L.userData.tmp364 = true; gr.add(L);
      const pc = cd.p.peca, g = pc.ps.g;
      if (g && !(pc.kit && mdl(pc.o) === 'sifao')) {
        const np = poseEncaixada(cd), f = new T.Group(); f.userData.tmp364 = true;
        g.traverse((x) => { if (x.isMesh && x.geometry && x.visible !== false && !x.userData.semPick) { x.updateWorldMatrix(true, false); const k = new T.Mesh(x.geometry, M.fant); k.userData.geoComp = true; const inv = new T.Matrix4().copy(g.matrixWorld).invert(); k.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, x.matrixWorld)); k.raycast = () => {}; f.add(k); } });
        f.position.set(np.x, np.y, np.z); f.rotation.y = np.ry; f.traverse((x) => { x.userData.geoComp = true; x.userData.tmp364 = true; }); gr.add(f);
      }
    }
    /* água: núcleo por dentro das peças molhadas (raio-X opcional) + derrames, pingos, jatos */
    const fl = EST.fluxo; if (!fl || volume) return;
    fl.molhadas.forEach((nv, pc) => {
      if (pc.pia) return;
      (pc.f.cam || []).forEach((cm) => {
        const pts = cm.map((p) => new T.Vector3(...aplicaPose(pc.ps, p))); if (pts.length < 2) return;
        const curva = pts.length > 2 ? new T.CatmullRomCurve3(pts, false, 'centripetal') : new T.LineCurve3(pts[0], pts[1]);
        const dnK = pc.portas[0].pt.dn, r = Math.max(0.003, (dnK === 'flex' ? 0.015 : de(dnK) / 2 - esp(dnK)) * 0.85);
        const m = new T.Mesh(new T.TubeGeometry(curva, Math.max(2, pts.length * 8), r, 10, false), M.agua); m.userData.tmp364 = true; m.raycast = () => {};
        if (cfg.raiox) { if (!M.aguaRX) { M.aguaRX = M.agua.clone(); M.aguaRX.depthTest = false; } m.material = M.aguaRX; m.renderOrder = 19; }
        gr.add(m);
      });
    });
    const queda = (p, v0, r) => {   /* parábola da ponta até o chão (y do piso da peça) */
      const y0 = p.peca.ps.y - (typeof p.peca.o.elevacao === 'number' ? p.peca.o.elevacao : efet(p.peca.o)), pts = []; let t = 0;
      for (let i = 0; i < 40; i++) { t = i * 0.02; const x = p.w[0] + p.n[0] * v0 * t, z = p.w[2] + p.n[2] * v0 * t, y = p.w[1] + p.n[1] * v0 * t - 4.9 * t * t; pts.push(new T.Vector3(x, Math.max(y0, y), z)); if (y <= y0) break; }
      if (pts.length < 2) return null;
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 2, r, 8, false), M.agua); m.userData.tmp364 = true; m.raycast = () => {}; gr.add(m);
      const fim = pts[pts.length - 1], po = new T.Mesh(M.circ || (M.circ = new T.CircleGeometry(1, 28)), M.agua); po.userData.geoComp = true; po.rotation.x = -Math.PI / 2; po.position.set(fim.x, y0 + 0.002, fim.z); po.userData.tmp364 = true; po.userData.poca = p.peca.id + p.pt.id; po.raycast = () => {};
      const k = po.userData.poca, a = G3.pocas || (G3.pocas = new Map()); const rr = Math.min(0.45, (a.get(k) || 0.02) + 0.01); a.set(k, rr); po.scale.setScalar(rr); gr.add(po); return m;
    };
    const ativas = new Set();
    fl.derrames.forEach((dd) => { const r = dd.porta.pt.dn === 'flex' ? 0.012 : Math.max(0.004, de(dd.porta.pt.dn) / 2 - esp(dd.porta.pt.dn)) * (dd.pressao ? 0.7 : 0.55); queda(dd.porta, dd.pressao ? 1.6 : 0.35, r); ativas.add(dd.porta.peca.id + dd.porta.pt.id); });
    fl.pingos.forEach((p) => { queda(p, 0.05, 0.0025); ativas.add(p.peca.id + p.pt.id); });
    fl.jatos.forEach((pc) => { const b = aplicaPose(pc.ps, pc.f.boca || [0, 0, 0.1]); queda({ w: b, n: [0, -1, 0], peca: pc, pt: { id: 'boca' } }, 0.6, 0.0045); ativas.add(pc.id + 'boca'); });
    if (G3.pocas) [...G3.pocas.keys()].forEach((k) => { if (!ativas.has(k)) G3.pocas.delete(k); });
  }
  /* animação da textura da água (por quadro) */
  (function porQuadro(n) { const E = window.EnvironmentTimeSystem; if (E && Array.isArray(E.porQuadro)) { E.porQuadro.push((dt) => { if (!G3.mats || !EST.fluxo || !EST.fluxo.molhadas.size) return; G3.t += Math.min(0.25, dt || 0.016); G3.mats.tx.offset.x = -G3.t * 1.6; }); } else if (n < 160) setTimeout(() => porQuadro(n + 1), 250); })(0);

  /* ═════════════ 2D: portas, guia, água ═════════════ */
  let pedido2D = 0;
  function pedir2D() { const m = MV(); if (!m || !m._renderer || (EST.ctx && EST.ctx.modo !== '2d')) return; const ag = !(window.Agua378 && Agua378.cfg().ativo !== false) && EST.fluxo && EST.fluxo.molhadas.size; if (!EST.cand && !ag && !EST.precisa2D) return; EST.precisa2D = !!(EST.cand || ag); const t = performance.now(); if (t - pedido2D < 120) return; pedido2D = t; try { m._redrawDirty = true; m._renderer.render(); } catch (e) { /* ignora */ } }
  function desenhar2D(R) {
    if (!R || !R.ctx || !EST.ctx || EST.ctx.modo !== '2d' || !EST.portas.length) return;
    const ctx = R.ctx, z = (R.view && R.view.zoom) || 50; if (z < 25) return;   /* longe demais: não polui */
    const volume = !!(window.Agua378 && Agua378.cfg().ativo !== false), lgT = R.canvas ? R.canvas.width : 4000, alT = R.canvas ? R.canvas.height : 4000, fora = (pc) => { try { return !!(R._pisoVisible && !R._pisoVisible(pc.o)); } catch (e) { return false; } };   /* [378ª] peças de outro andar não aparecem na planta deste */
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const fl = volume ? null : EST.fluxo, t = performance.now() / 1000;
    if (fl) fl.molhadas.forEach((nv, pc) => (pc.f.cam || []).forEach((cm) => { ctx.beginPath(); cm.forEach((p, i) => { const w = aplicaPose(pc.ps, p), s = R.worldToScreen(w[0], w[2]); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.strokeStyle = 'rgba(56,152,255,.9)'; ctx.lineWidth = Math.max(2, z * 0.012); ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 30; ctx.stroke(); }));
    ctx.setLineDash([]);
    if (fl) fl.derrames.concat(fl.pingos.map((p) => ({ porta: p }))).forEach((dd) => { const s = R.worldToScreen(dd.porta.w[0] + dd.porta.n[0] * 0.08, dd.porta.w[2] + dd.porta.n[2] * 0.08); ctx.fillStyle = 'rgba(56,152,255,.35)'; ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(5, z * 0.12 * (0.8 + 0.2 * Math.sin(t * 6))), 0, TAU); ctx.fill(); ctx.font = '13px system-ui'; ctx.fillText('💧', s.x - 7, s.y + 5); });
    EST.portas.forEach((p) => { if ((p.pt.pia || p.pt.u) && !p.lig) return; if (fora(p.peca)) return; const s = R.worldToScreen(p.w[0], p.w[2]); if (s.x < -20 || s.y < -20 || s.x > lgT + 20 || s.y > alT + 20) return; ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(3, Math.min(7, z * 0.02)), 0, TAU); ctx.fillStyle = p.inc ? '#ef4444' : p.lig ? '#22c55e' : '#f59e0b'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.stroke(); });
    const cd = EST.cand; if (cd) { const a = R.worldToScreen(cd.p.w[0], cd.p.w[2]), b = R.worldToScreen(cd.q.w[0], cd.q.w[2]); ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
      /* fantasma: contorno da peça na pose encaixada */
      const pc = cd.p.peca; if (!(pc.kit && mdl(pc.o) === 'sifao')) { const np = poseEncaixada(cd), f = pc.f; ctx.strokeStyle = 'rgba(34,211,238,.9)'; ctx.lineWidth = Math.max(3, z * 0.02); (f.cam || []).forEach((cm) => { ctx.beginPath(); cm.forEach((p, i) => { const w = aplicaPose(np, p), s = R.worldToScreen(w[0], w[2]); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.globalAlpha = 0.6; ctx.stroke(); ctx.globalAlpha = 1; }); } }
    ctx.restore();
  }
  (function gancho2D(k) { const R2 = window.Map2DRenderer; if (!R2 || !R2.prototype || !R2.prototype._renderFrame) { if (k < 200) setTimeout(() => gancho2D(k + 1), 300); return; } if (R2.prototype._h364) return; R2.prototype._h364 = true; const r0 = R2.prototype._renderFrame; R2.prototype._renderFrame = function () { const r = r0.apply(this, arguments); try { desenhar2D(this); } catch (e) { /* ignora */ } return r; }; })(0);

  /* ═════════════ janela "Ligações hidráulicas" (lista, minimapa e render 3D) ═════════════ */
  const J = { el: null, sel: 0, r3: null, ultimo: '' };
  function abrirJanela() {
    if (J.el && J.el.isConnected) { J.el.style.display = ''; return; }
    const el = document.createElement('div'); el.id = 'hid364-janela';
    el.style.cssText = 'position:fixed;right:14px;top:70px;width:380px;max-height:80vh;overflow:auto;z-index:9000;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:12px/1.45 system-ui,sans-serif;padding:10px';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><b style="font-size:14px;flex:1">🚰 Ligações hidráulicas</b><button data-a="fechar" style="background:none;border:0;color:#94a3b8;font-size:16px;cursor:pointer" title="Fechar">✕</button></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px">' + [['snap', 'Encaixe automático'], ['guias', 'Guias e fantasma'], ['marcadores', 'Pontos de encaixe'], ['raiox', 'Água por dentro (raio-X)']].map(([k, r]) => '<label><input type="checkbox" data-c="' + k + '"' + (cfg[k] ? ' checked' : '') + '> ' + r + '</label>').join('') + '</div>'
      + '<div data-r="lista"></div><canvas data-r="mini" width="356" height="200" style="width:100%;background:#020617;border-radius:6px;margin-top:6px"></canvas>'
      + '<div style="display:flex;gap:6px;align-items:center;margin-top:4px"><label><input type="checkbox" data-r="r3"> 🎥 Render 3D do sistema</label><span style="opacity:.6">(cópia das peças, gira sozinho)</span></div><canvas data-r="tres" width="356" height="220" style="width:100%;display:none;border-radius:6px;margin-top:4px;background:#111827"></canvas>'
      + '<div data-r="leg" style="opacity:.75;margin-top:6px">🟢 ligado · 🟠 livre (derrama se a água chegar) · 🔴 bitola/ponta incompatível (vaza). Mova uma peça perto de um ponto livre: o fantasma mostra o encaixe; solte para encaixar (Ctrl+Z desfaz).</div>';
    document.body.appendChild(el); J.el = el; J.ultimo = '';
    el.addEventListener('click', (e) => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'fechar') { el.style.display = 'none'; pararR3(); } if (a.dataset.a === 'sis') { J.sel = +a.dataset.i; J.ultimo = ''; atualizarJanela(); } });
    el.addEventListener('change', (e) => { const c = e.target.dataset.c; if (c) { cfg[c] = e.target.checked; gravarCfg(); } if (e.target.dataset.r === 'r3') { if (e.target.checked) iniciarR3(); else pararR3(); } });
    atualizarJanela();
  }
  function sugestao(p) { const a = p.pt.dn, b = p.inc.pt.dn; if (a === b) return 'pontas iguais (' + PONTAS[p.pt.ponta] + ' × ' + PONTAS[p.inc.pt.ponta] + '): use um niple ou uma luva'; const ra = DN[a] && DN[a].rosca, rb2 = DN[b] && DN[b].rosca; return ra !== rb2 ? 'soldável × rosca: use uma luva LR / adaptador soldável com rosca' : de(a) > de(b) ? 'use uma luva ou bucha de redução ' + a + ' × ' + b : 'use uma luva ou bucha de redução ' + b + ' × ' + a; }
  function atualizarJanela() {
    if (!J.el || !J.el.isConnected || J.el.style.display === 'none') return;
    const fl = EST.fluxo, S = EST.sistemas, sig = S.map((s) => s.pecas.length + ':' + s.livres + ':' + s.inc).join(',') + '|' + (fl ? [fl.fontes.length, fl.derrames.length, fl.jatos.length, fl.chegou.length, fl.molhadas.size].join(',') : '');
    if (sig !== J.ultimo) {
      J.ultimo = sig; if (J.sel >= S.length) J.sel = 0;
      const lista = J.el.querySelector('[data-r="lista"]');
      lista.innerHTML = !S.length ? '<div style="opacity:.7">Nenhuma peça hidráulica neste mapa. Insira pelo catálogo: Objetos › "Tubulação e conexões (encaixe)".</div>'
        : S.map((s, i) => {
          const fontes = fl ? fl.fontes.filter((f) => s.pecas.includes(f.porta.peca) || (f.porta.lig && s.pecas.includes(f.porta.lig.peca))).length : 0, mol = fl ? s.pecas.filter((p) => fl.molhadas.has(p)).length : 0;
          const der = fl ? fl.derrames.filter((d) => s.pecas.includes(d.porta.peca)).length : 0;
          return '<div data-a="sis" data-i="' + i + '" style="cursor:pointer;padding:5px 6px;border-radius:6px;margin:2px 0;background:' + (i === J.sel ? '#1e293b' : 'transparent') + '"><b>Sistema ' + (i + 1) + '</b> — ' + s.pecas.length + ' peça(s), ' + s.livres + ' ponta(s) livre(s)' + (s.inc ? ', <span style="color:#f87171">' + s.inc + ' incompatível(is)</span>' : '') + '<br>' + (mol ? '💧 água correndo em ' + mol + ' peça(s)' + (der ? ' · <span style="color:#38bdf8">derramando em ' + der + ' ponta(s)</span>' : '') : fontes ? '⏸ fonte ligada, sem fluxo' : '⏸ sem água (abra um registro ou a torneira de uma pia ligada)') + '</div>';
        }).join('');
      const s = S[J.sel]; if (s) { const inc = []; s.pecas.forEach((pc) => pc.portas.forEach((p) => { if (p.inc) inc.push('⚠️ ' + esc(pc.nome).slice(0, 40) + ': ' + rotDN(p.pt.dn) + ' ↔ ' + rotDN(p.inc.pt.dn) + ' — ' + sugestao(p)); })); if (inc.length) lista.insertAdjacentHTML('beforeend', '<div style="color:#fca5a5;margin-top:4px">' + inc.slice(0, 6).join('<br>') + '</div>'); }
    }
    miniMapa();
  }
  function miniMapa() {
    const cv = J.el && J.el.querySelector('[data-r="mini"]'), s = EST.sistemas[J.sel]; if (!cv) return; const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); if (!s) return;
    const pts = []; s.pecas.forEach((pc) => (pc.f.cam || []).forEach((cm) => cm.forEach((p) => pts.push(aplicaPose(pc.ps, p)))));
    if (!pts.length) return; const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const esc2 = Math.min((cv.width - 30) / Math.max(0.05, x1 - x0), (cv.height - 30) / Math.max(0.05, z1 - z0)), P = (w) => [15 + (w[0] - x0) * esc2, 15 + (w[2] - z0) * esc2];
    const fl = EST.fluxo, t = performance.now() / 1000;
    s.pecas.forEach((pc) => (pc.f.cam || []).forEach((cm) => { g.beginPath(); cm.forEach((p, i) => { const q = P(aplicaPose(pc.ps, p)); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.strokeStyle = pc.pia ? '#a78bfa' : ({ esgoto: '#e5e7eb', pluvial: '#aab4ba', incendio: '#d8453a' }[ehKit(pc.o) ? linha(pc.o) : 'fria'] || '#c08a5a'); g.lineWidth = 5; g.setLineDash([]); g.stroke();
      if (fl && fl.molhadas.has(pc)) { g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.setLineDash([5, 4]); g.lineDashOffset = -t * 25; g.stroke(); g.setLineDash([]); } }));
    s.pecas.forEach((pc) => pc.portas.forEach((p) => { if (p.pt.pia && !p.lig) return; const q = P(p.w); g.beginPath(); g.arc(q[0], q[1], 3.5, 0, TAU); g.fillStyle = p.inc ? '#ef4444' : p.lig ? '#22c55e' : '#f59e0b'; g.fill(); }));
    g.fillStyle = '#94a3b8'; g.font = '10px system-ui'; g.fillText('vista de cima · ' + ((x1 - x0) * 100).toFixed(0) + ' × ' + ((z1 - z0) * 100).toFixed(0) + ' cm', 6, cv.height - 5);
  }
  function iniciarR3() {
    const cv = J.el && J.el.querySelector('[data-r="tres"]'), eng = EST.eng; if (!cv) return;
    if (!eng) { toast('🎥 O render 3D do sistema usa as peças do 3D: abra o mapa em 3D.', 'warn'); const ck = J.el.querySelector('[data-r="r3"]'); if (ck) ck.checked = false; return; }
    cv.style.display = ''; const T = eng.THREE; pararR3(true);
    let ren; try { ren = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false }); } catch (e) { toast('🎥 Sem WebGL extra para o render do sistema.', 'warn'); return; }
    const cena = new T.Scene(); cena.background = new T.Color(0x111827); cena.add(new T.HemisphereLight(0xffffff, 0x334155, 1.1)); const dl = new T.DirectionalLight(0xffffff, 0.9); dl.position.set(2, 3, 1); cena.add(dl);
    const camR = new T.PerspectiveCamera(40, cv.width / cv.height, 0.01, 100), raiz = new T.Group(); cena.add(raiz);
    J.r3 = { ren, cena, camR, raiz, ang: 0, sig: '', raf: 0 };
    const passo = () => {
      if (!J.r3) return; const s = EST.sistemas[J.sel], sig = s ? s.pecas.map((p) => p.id + sigPose(p.o)).join('|') + J.sel : '';
      if (sig !== J.r3.sig) {   /* refaz as cópias (mesma geometria/material: não gasta memória) */
        J.r3.sig = sig; [...raiz.children].forEach((x) => raiz.remove(x));
        (s ? s.pecas : []).forEach((pc) => { const g = pc.ps.g || grupoDe(eng, pc.id); if (!g) return; g.traverse((x) => { if (x.isMesh && x.geometry && x.material && !x.userData.semPick) { x.updateWorldMatrix(true, false); const k = new T.Mesh(x.geometry, x.material); k.applyMatrix4(x.matrixWorld); raiz.add(k); } }); });
        const bx = new T.Box3().setFromObject(raiz); J.r3.c = bx.isEmpty() ? new T.Vector3() : bx.getCenter(new T.Vector3()); J.r3.r = bx.isEmpty() ? 1 : Math.max(0.15, bx.getSize(new T.Vector3()).length() * 0.75);
      }
      J.r3.ang += 0.01; const c = J.r3.c || new T.Vector3(), r = J.r3.r || 1; camR.position.set(c.x + Math.cos(J.r3.ang) * r, c.y + r * 0.55, c.z + Math.sin(J.r3.ang) * r); camR.lookAt(c);
      try { ren.render(cena, camR); } catch (e) { /* ignora */ } J.r3.raf = requestAnimationFrame(passo);
    };
    passo();
  }
  function pararR3(manter) { if (J.r3) { cancelAnimationFrame(J.r3.raf); try { J.r3.ren.dispose(); J.r3.ren.forceContextLoss && J.r3.ren.forceContextLoss(); } catch (e) { /* ignora */ } J.r3 = null; } const cv = J.el && J.el.querySelector('[data-r="tres"]'); if (cv && !manter) cv.style.display = 'none'; }
  /* botão flutuante quando o mapa tem peças hidráulicas */
  function botao() {
    let b = document.getElementById('hid364-botao'); const tem = EST.pecas.some((p) => !p.pia);
    if (!tem) { if (b) b.style.display = 'none'; return; }
    if (!b) { b = document.createElement('button'); b.id = 'hid364-botao'; b.textContent = '🚰'; b.title = 'Ligações hidráulicas (encaixes, água, minimapa)'; b.style.cssText = 'position:fixed;left:12px;bottom:84px;z-index:8999;width:40px;height:40px;border-radius:50%;border:1px solid #334155;background:#0f172a;color:#fff;font-size:20px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.35)'; b.addEventListener('click', abrirJanela); document.body.appendChild(b); }
    b.style.display = '';
  }

  /* ═════════════ painel de propriedades (bitolas, pontas, linha) ═════════════ */
  function painelHtml(o) {
    const k = mdl(o), m = MOD[k] || {}, opDN = (v) => LISTA_DN.map((x) => '<option value="' + x + '"' + (x === v ? ' selected' : '') + '>' + esc(rotDN(x)) + '</option>').join('');
    const opP = (v) => Object.keys(PONTAS).map((x) => '<option value="' + x + '"' + (x === (v || 'auto') ? ' selected' : '') + '>' + esc(PONTAS[x]) + '</option>').join('');
    const duplo = !!m.dnb, sif = k === 'sifao';
    let h = '<div class="map-panel-section hid364"><div class="map-panel-section-title">🚰 Tubulação (encaixe)</div>';
    h += '<label class="map-panel-field"><span>Linha</span><select data-h="linha364">' + Object.keys(LINHAS).map((x) => '<option value="' + x + '"' + (x === linha(o) ? ' selected' : '') + '>' + esc(LINHAS[x].rot) + '</option>').join('') + '</select></label>';
    if (!sif) h += '<label class="map-panel-field"><span>' + (duplo ? 'Diâmetro da entrada (A)' : 'Diâmetro (bitola)') + '</span><select data-h="dn364">' + opDN(dnA(o)) + '</select></label>';
    if (duplo) h += '<label class="map-panel-field"><span>Diâmetro da saída (B)</span><select data-h="dn364b">' + opDN(dnB(o)) + '</select></label>';
    if (!sif && !/^(tubo|tubo_vertical|borracha)$/.test(k)) h += '<label class="map-panel-field"><span>Ponta A</span><select data-h="ponta364a">' + opP(o.ponta364a) + '</select></label>' + (duplo ? '<label class="map-panel-field"><span>Ponta B</span><select data-h="ponta364b">' + opP(o.ponta364b) + '</select></label>' : '');
    if (!SEM_POS.test(k)) h += '<label class="map-panel-field"><span>Posição da peça</span><select data-h="pos364">' + Object.keys(POS).filter((x) => !/^r/.test(x) || /^(joelho|te|curva90|cruzeta|juncao45)/.test(k)).map((x) => '<option value="' + x + '"' + (x === (o.pos364 || '') ? ' selected' : '') + '>' + POS[x] + '</option>').join('') + '</select></label>';   /* [376ª] */
    if (sif) h += '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-h="vedacao364"' + (o.vedacao364 === false ? '' : ' checked') + ' style="width:auto"> <span>Borrachas de vedação nas porcas (sem elas, a junta pinga)</span></label><label class="map-panel-field"><span>Modelo 3D</span><select data-h="detalhe375"><option value=""' + (o.detalhe375 === 'detalhado' ? '' : ' selected') + '>Leve (padrão)</option><option value="detalhado"' + (o.detalhe375 === 'detalhado' ? ' selected' : '') + '>Detalhado (todos os anéis da sanfona)</option></select></label><button type="button" data-h="sifreset" class="btn btn-sm">↺ Voltar as pontas do sifão ao formato de fábrica</button>';
    const pe = EST.pecas.find((p) => p.id === o.id);
    if (pe) h += '<div style="font-size:11.5px;margin-top:4px;line-height:1.5">' + pe.portas.map((p) => (p.lig ? '🟢 ' : p.inc ? '🔴 ' : '🟠 ') + 'Ponta ' + p.pt.id.toUpperCase() + ' (' + esc(rotDN(p.pt.dn)) + ', ' + esc(PONTAS[p.pt.ponta] || p.pt.ponta) + '): ' + (p.lig ? 'ligada a ' + esc(p.lig.peca.nome).slice(0, 50) : p.inc ? 'encostada em ' + esc(rotDN(p.inc.pt.dn)) + ' — ' + esc(sugestao(p)) : 'livre')).join('<br>') + '</div>';
    h += '<button type="button" data-h="janela" class="btn btn-sm" style="margin-top:5px">🚰 Janela de ligações (minimapa, água)</button></div>';
    return h;
  }
  function wirePainel(panel, o, ctx, salvar) {
    panel.querySelectorAll('[data-h]').forEach((el) => {
      const k = el.dataset.h;
      if (k === 'janela') { el.addEventListener('click', abrirJanela); return; }
      if (k === 'sifreset') { el.addEventListener('click', () => { salvar({ sifao364: null }); }); return; }
      el.addEventListener('change', () => {
        const patch = {}; patch[k] = el.type === 'checkbox' ? el.checked : el.value;
        const o2 = Object.assign({}, o, patch), f = forma(o2); if (!/^(tubo|tubo_vertical)$/.test(mdl(o))) { patch.largura = +f.W.toFixed(4); patch.profundidade = +f.D.toFixed(4); patch.altura = +f.H.toFixed(4); } else if (mdl(o) === 'tubo') { patch.profundidade = +f.D.toFixed(4); patch.altura = +f.H.toFixed(4); } else { patch.largura = +f.W.toFixed(4); patch.profundidade = +f.D.toFixed(4); }
        salvar(patch);
      });
    });
  }

  /* ═════════════ registro do tipo ═════════════ */
  function reg() {
    if (!OD() || !OD().registrar || !KIT()) return false; if (OD().REG && OD().REG.hidraulica364) return true;
    const mods = {};
    Object.keys(MOD).forEach((k) => {
      const f = forma({ tipo: 'hidraulica364', modelo: k });
      mods[k] = { rotulo: '🚰 ' + MOD[k].rot, w: +f.W.toFixed(4), d: +f.D.toFixed(4), h: +f.H.toFixed(4), y0: k === 'ponto_agua' || k === 'torneira' ? 0.6 : k === 'saida_esgoto' ? 0.45 : 0, info: 'Pontos de encaixe: ' + f.portas.length + ' · ' + rotDN(MOD[k].dn) + (MOD[k].dnb ? ' × ' + rotDN(MOD[k].dnb) : ''), build: (P, c) => build(P, c, k) };
    });
    try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('hidraulica364', { rotulo: 'Tubulação e conexões (encaixe)', categoria: 'copa', especial: false, perfil: { w: 0.5, d: 0.032, h: 0.032, y0: 0, color: 0x7a4a2a }, icone: '<path d="M2 10h9v4H2z"/><path d="M11 9h3v6h-3z"/><path d="M14 10h3a3 3 0 0 1 3 3v8h-4v-7h-2z"/>', build: () => true }); } catch (e) { /* ignora */ }
    OD().registrar('hidraulica364', { rotulo: 'Tubulação e conexões com encaixe (tubos, joelhos, tês, luvas e buchas de redução, tampão, plugue, borracha de vedação, registro, sifão sanfonado)', padrao: 'tubo', icone: '🚰', semEmpilhar: true, modelos: mods, painelExtra: painelHtml, wireExtra: wirePainel });
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('hidraulica364', 'copa'); } catch (e) { /* ignora */ }
    return true;
  }
  (function tentar(n) { if (!reg() && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { tique(); botao(); }, 150);

  window.Hidraulica364 = { externos: EXTERNOS, poseDe: (o) => poseDe(o, EST.eng), rotDN, util: UTIL, DN, MOD, forma, formaDe, ehHid, compat, recalcular, est: EST, cfg, abrirJanela, aplicarEncaixe, espelhos, gravar, marcarPose: (o) => EST.poses.set(o.id, sigPose(o)), melhorEncaixe, poseEncaixada, PIA_LOCAL,
    boca: (pc) => aplicaPose(pc.ps, pc.f.boca || [0, 0, 0.1]), mundo: aplicaPose, gira: giraDir, de, esp, linha: (o) => (ehKit(o) ? linha(o) : 'fria'), linhas: LINHAS, abertoEm, refazer: () => { CAND.t = 0; EST.mapaLido = null; } };
})();
