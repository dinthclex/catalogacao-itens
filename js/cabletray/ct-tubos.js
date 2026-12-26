/* js/cabletray/ct-tubos.js — [149ª rodada] ELETRODUTOS (rígidos e flexíveis corrugados) e TUBULAÇÕES HIDRÁULICAS (água fria e água quente), integrados à
 * mesma arquitetura de rotas do CableTraySystem (catálogo → construtores de peças → rota reativa → registro no app → desenho 2D/3D).
 *
 *   window.CTTubos          — catálogo dos tubos (estende o CTCatalog), construtores das peças, materiais, desenho 2D, painel e relações entre rotas.
 *   class TuboRoute         — base das rotas de tubo (extends InfrastructureRoute): barras comerciais, nós, conexões, abraçadeiras, pegada 2D.
 *   class ConduitRoute      — ELETRODUTO.  Rígido: trechos retos cilíndricos + "Curva 90°/45° para eletroduto" + LUVAS nas emendas das barras (3 m);
 *                             caixas de passagem/conduletes onde a curva não serve. Flexível corrugado: curva contínua (THREE.CatmullRomCurve3) e malha
 *                             THREE.TubeGeometry com mapa de normais "sanfonado" — NUNCA conexões secas de 90°.
 *   class HydraulicRoute    — HIDRÁULICA (window.HydraulicSystem): barras de 6 m (PVC) / 3 m (PPR, CPVC), joelhos 90°/45°, luvas, TÊS nas derivações,
 *                             BUCHA DE REDUÇÃO automática quando a bitola muda no meio do traçado, abraçadeiras a cada 1,2 m e "barriga" opcional.
 *
 * ESCALA: 1 unidade do Three.js = 1 METRO (a mesma do resto do app: paredes, pisos, Engine3D). As bitolas do catálogo estão em MILÍMETROS (diâmetro
 * EXTERNO, DE) e viram metros na resolução (DE/1000): um tubo de 25 mm tem raio 0,0125 na cena. Bitolas em polegada (rosca) guardam o DE real da norma.
 *
 * Pesquisa de mercado (149ª rodada): eletroduto roscável/soldável PVC, corrugado amarelo/laranja 20–40 mm, água fria soldável marrom
 * 20–110 mm, roscável branco ½"–4", CPVC 15–114 mm, barras de 3/6 m), PPR verde ( 20–110 mm, termofusão), NBR 5598/13057
 * (eletroduto de aço galvanizado a fogo/eletrolítico: DE 21,3 a 114,3 mm), equivalência rosca × DN (½"=20, ¾"=25, 1"=32, 1¼"=40, 1½"=50, 2"=60,
 * 2½"=75, 3"=85, 4"=110), conduletes (C, E, B, L, LB, LL, LR, T, TB, X) e caixas d'água de polietileno (310–5000 L: altura × Ø tampa × Ø base).
 */
(function (raiz) {
  'use strict';
  const K = raiz.CTKernel, V = K.V, Fr = K.Frames, CAT = raiz.CTCatalog, RT = raiz.CTRoute, P = raiz.CTPieces;
  const UP = [0, 1, 0], GRAUS = 180 / Math.PI, MM = 0.001;
  const angEntre = (a, b) => Math.acos(Math.max(-1, Math.min(1, V.dot(a, b))));

  // ═════════════════════════════════════════════ 1) CATÁLOGO (dados — mm) ═════════════════════════════════════════════
  const POL = { '1/2': '½"', '3/4': '¾"', '1': '1"', '1-1/4': '1.¼"', '1-1/2': '1.½"', '2': '2"', '2-1/2': '2.½"', '3': '3"', '4': '4"' };
  /** bitola → { de, e } (mm). Valores do DE pela norma/fabricante; espessuras aproximadas (classe comum de mercado). */
  const TAB = {
    // eletroduto PVC roscável (NBR 15465 — rosca BSP): DE real
    pvcRosca: { '1/2': [21.1, 2.5], '3/4': [26.2, 2.6], '1': [33.2, 3.2], '1-1/4': [42.2, 3.6], '1-1/2': [47.8, 4.0], '2': [59.4, 4.6], '2-1/2': [75.1, 5.5], '3': [88.0, 6.2], '4': [113.0, 7.2] },
    // eletroduto PVC soldável: DN = DE (½"=20 … 4"=110)
    pvcSolda: { '1/2': [20, 1.6], '3/4': [25, 1.7], '1': [32, 2.1], '1-1/4': [40, 2.4], '1-1/2': [50, 3.0], '2': [60, 3.3], '2-1/2': [75, 4.2], '3': [85, 4.7], '4': [110, 6.1] },
    // aço galvanizado (NBR 5598 a fogo "pesado" e NBR 13057 eletrolítico "leve"): mesmo DE, paredes diferentes
    acoFogo: { '1/2': [21.3, 2.25], '3/4': [26.9, 2.25], '1': [33.7, 2.65], '1-1/4': [42.4, 2.65], '1-1/2': [48.3, 3.0], '2': [60.3, 3.0], '2-1/2': [76.1, 3.35], '3': [88.9, 3.35], '4': [114.3, 3.75] },
    acoEletro: { '1/2': [21.3, 1.2], '3/4': [26.9, 1.2], '1': [33.7, 1.5], '1-1/4': [42.4, 1.5], '1-1/2': [48.3, 1.5], '2': [60.3, 1.5], '2-1/2': [76.1, 2.0], '3': [88.9, 2.0], '4': [114.3, 2.25] },
    // corrugado: DE nominal; parede fina sanfonada
    flex: { '20': [20, 0.9], '25': [25, 1.0], '32': [32, 1.2], '40': [40, 1.4] },
    // água fria PVC marrom soldável (barras de 6 m)
    afSolda: { '20': [20, 1.5], '25': [25, 1.7], '32': [32, 2.1], '40': [40, 2.4], '50': [50, 3.0], '60': [60, 3.3], '75': [75, 4.2], '85': [85, 4.7], '110': [110, 6.1] },
    // água fria PVC branco roscável (rosca BSP) — DE real
    afRosca: { '1/2': [21, 2.5], '3/4': [26, 2.6], '1': [33, 3.2], '1-1/4': [42, 3.6], '1-1/2': [48, 4.0], '2': [60, 4.6], '2-1/2': [75, 5.5], '3': [88, 6.2], '4': [113, 7.2] },
    // água quente PPR (PN 25 — termofusão)
    ppr: { '20': [20, 3.4], '25': [25, 4.2], '32': [32, 5.4], '40': [40, 6.7], '50': [50, 8.3], '63': [63, 10.5], '75': [75, 12.5], '90': [90, 15.0], '110': [110, 18.3] },
    // água quente CPVC (bitolas próprias do sistema, cola especial)
    cpvc: { '15': [15, 1.6], '22': [22, 2.0], '28': [28, 2.4], '35': [35, 2.9], '42': [42, 3.4], '54': [54, 4.4], '73': [73, 5.9], '89': [89, 7.2], '114': [114, 9.2] },
  };
  const rotPol = (k, de) => `${POL[k] || k} (DE ${String(de).replace('.', ',')} mm)`;
  const rotMm = (k, de) => `${de} mm`;

  const FAMILIAS_TUBO = {
    eletroduto: {
      id: 'eletroduto', prefixo: 'ed', rotulo: 'Eletroduto', icone: '➰', barraM: 3.0, tubo: true, eletrico: true, raioInternoMm: 0,
      subtipos: {
        'flex-leve': { rotulo: 'Flexível corrugado leve (amarelo — paredes)', flexivel: true, tab: 'flex', cor: 0xf2c514, material: 'pvc', rot: rotMm },
        'flex-reforcado': { rotulo: 'Flexível corrugado reforçado (laranja — lajes e pisos)', flexivel: true, tab: 'flex', cor: 0xf08a24, material: 'pvc', rot: rotMm },
        'pvc-roscavel': { rotulo: 'Rígido PVC roscável (preto)', tab: 'pvcRosca', cor: 0x2b2d31, material: 'pvc', rot: rotPol, kR: 3.2 },
        'pvc-soldavel': { rotulo: 'Rígido PVC soldável (cinza)', tab: 'pvcSolda', cor: 0x8f949b, material: 'pvc', rot: rotPol, kR: 3.2 },
        'aco-eletrolitico': { rotulo: 'Rígido aço galvanizado eletrolítico (leve, NBR 13057)', tab: 'acoEletro', cor: 0xc3c9cf, material: 'metal', rot: rotPol, kR: 4.5 },
        'aco-fogo': { rotulo: 'Rígido aço galvanizado a fogo (pesado, NBR 5598)', tab: 'acoFogo', cor: 0xa6adb4, material: 'metal', rot: rotPol, kR: 4.5 },
      },
      medidas: null,   // preenchido abaixo a partir de TAB
      padrao: { subtipo: 'pvc-roscavel', medida: '3/4' },
      cor: 0x2b2d31,
    },
    'agua-fria': {
      id: 'agua-fria', prefixo: 'af', rotulo: 'Água fria', icone: '🚰', barraM: 6.0, tubo: true, hidraulico: true, raioInternoMm: 0,
      subtipos: {
        'pvc-soldavel': { rotulo: 'PVC marrom soldável (água fria)', tab: 'afSolda', cor: 0x8a5a2b, material: 'pvc', rot: rotMm },
        'pvc-roscavel': { rotulo: 'PVC branco roscável (água fria)', tab: 'afRosca', cor: 0xeeeeea, material: 'pvc', rot: rotPol },
      },
      medidas: null, padrao: { subtipo: 'pvc-soldavel', medida: '25' }, cor: 0x8a5a2b,
    },
    'agua-quente': {
      id: 'agua-quente', prefixo: 'aq', rotulo: 'Água quente', icone: '♨️', barraM: 3.0, tubo: true, hidraulico: true, raioInternoMm: 0,
      subtipos: {
        ppr: { rotulo: 'PPR verde (termofusão — água quente / ar comprimido)', tab: 'ppr', cor: 0x2e9e4f, material: 'ppr', rot: rotMm },
        cpvc: { rotulo: 'CPVC bege (cola especial)', tab: 'cpvc', cor: 0xd9c9a0, material: 'cpvc', rot: rotMm },
      },
      medidas: null, padrao: { subtipo: 'ppr', medida: '25' }, cor: 0x2e9e4f,
    },
    hidraulica: {
      id: 'hidraulica', prefixo: 'ha', rotulo: 'Hidráulica — reservatórios, registros e pontos', icone: '💧', barraM: 6.0, tubo: true, hidraulico: true, soAvulsa: true, raioInternoMm: 0,
      subtipos: { padrao: { rotulo: 'Acessórios (modelos do catálogo)', tab: 'afSolda', cor: 0x2a63c7, material: 'pvc', rot: rotMm } },
      medidas: null, padrao: { subtipo: 'padrao', medida: '25' }, cor: 0x2a63c7,
    },
  };
  Object.values(FAMILIAS_TUBO).forEach((F) => { F.medidas = {}; Object.keys(F.subtipos).forEach((k) => { F.medidas[k] = Object.keys(TAB[F.subtipos[k].tab]); }); });

  /** Caixas d'água redondas de polietileno (manual técnico de fabricante): litros → [altura com tampa, Ø tampa, Ø base] (m). */
  const CAIXAS_DAGUA = { 310: [0.69, 1.04, 0.75], 500: [0.72, 1.24, 0.95], 1000: [0.97, 1.52, 1.16], 1500: [1.05, 1.77, 1.43], 2000: [1.12, 2.0, 1.66], 5000: [2.0, 2.45, 1.85] };

  const PECAS_TUBO = {
    eletroduto: [
      { id: 'rota', kind: 'rota', rotulo: 'Eletroduto — rota automática (polilinha 3D)', d: 'Rígido: barras de 3 m, curvas 90°/45°, luvas, caixas/conduletes e abraçadeiras automáticas. Flexível corrugado: curva contínua sanfonada.' },
      { id: 'reta', kind: 'tbReta', rotulo: 'Eletroduto — barra (3 m)', p: { L: 3 } },
      { id: 'curva-90', kind: 'tbCurva', rotulo: 'Curva 90° para eletroduto', p: { ang: 90 } },
      { id: 'curva-45', kind: 'tbCurva', rotulo: 'Curva 45° para eletroduto', p: { ang: 45 } },
      { id: 'luva', kind: 'tbLuva', rotulo: 'Luva para eletroduto', p: {} },
      { id: 'bucha-arruela', kind: 'tbBuchaArruela', rotulo: 'Bucha e arruela (entrada em caixa)', p: {} },
      { id: 'caixa-4x2', kind: 'tbCaixa', rotulo: 'Caixa de passagem 4×2" (parede)', p: { forma: '4x2' } },
      { id: 'caixa-4x4', kind: 'tbCaixa', rotulo: 'Caixa de passagem 4×4" (parede)', p: { forma: '4x4' } },
      { id: 'caixa-octogonal', kind: 'tbCaixa', rotulo: 'Caixa octogonal 4×4" (teto/laje — luminária)', p: { forma: 'oct' } },
      { id: 'condulete-c', kind: 'tbCondulete', rotulo: 'Condulete tipo C (passagem reta)', p: { tipo: 'C' } },
      { id: 'condulete-e', kind: 'tbCondulete', rotulo: 'Condulete tipo E (terminal)', p: { tipo: 'E' } },
      { id: 'condulete-l', kind: 'tbCondulete', rotulo: 'Condulete tipo L (90°)', p: { tipo: 'L' } },
      { id: 'condulete-lb', kind: 'tbCondulete', rotulo: 'Condulete tipo LB (90°, saída traseira)', p: { tipo: 'LB' } },
      { id: 'condulete-ll', kind: 'tbCondulete', rotulo: 'Condulete tipo LL (90° à esquerda)', p: { tipo: 'LL' } },
      { id: 'condulete-lr', kind: 'tbCondulete', rotulo: 'Condulete tipo LR (90° à direita)', p: { tipo: 'LR' } },
      { id: 'condulete-t', kind: 'tbCondulete', rotulo: 'Condulete tipo T (3 vias)', p: { tipo: 'T' } },
      { id: 'condulete-tb', kind: 'tbCondulete', rotulo: 'Condulete tipo TB (3 vias, uma traseira)', p: { tipo: 'TB' } },
      { id: 'condulete-x', kind: 'tbCondulete', rotulo: 'Condulete tipo X (4 vias)', p: { tipo: 'X' } },
      { id: 'abracadeira-cunha', kind: 'tbAbracadeira', rotulo: 'Abraçadeira tipo cunha', p: { tipo: 'cunha' } },
      { id: 'abracadeira-d', kind: 'tbAbracadeira', rotulo: 'Abraçadeira tipo D com parafuso', p: { tipo: 'D' } },
      { id: 'abracadeira-u', kind: 'tbAbracadeira', rotulo: 'Abraçadeira tipo U (vergalhão)', p: { tipo: 'U' } },
    ],
    'agua-fria': [
      { id: 'rota', kind: 'rota', rotulo: 'Água fria — rota automática (polilinha 3D)', d: 'Barras de 6 m, joelhos 90°/45°, luvas, tês, buchas de redução automáticas (troque a bitola no meio do desenho) e abraçadeiras a cada 1,2 m.' },
      { id: 'reta', kind: 'tbReta', rotulo: 'Tubo PVC (barra 6 m)', p: { L: 6 } },
      { id: 'joelho-90', kind: 'tbJoelho', rotulo: 'Joelho 90° soldável', p: { ang: 90 } },
      { id: 'joelho-45', kind: 'tbJoelho', rotulo: 'Joelho 45° soldável', p: { ang: 45 } },
      { id: 'te', kind: 'tbTe', rotulo: 'Tê 90° soldável', p: {} },
      { id: 'luva', kind: 'tbLuva', rotulo: 'Luva soldável', p: {} },
      { id: 'bucha-reducao', kind: 'tbReducao', rotulo: 'Bucha de redução soldável (curta)', p: {} },
      { id: 'cap', kind: 'tbCap', rotulo: 'Cap (tampão) soldável', p: {} },
      { id: 'abracadeira-d', kind: 'tbAbracadeira', rotulo: 'Abraçadeira tipo D (tubos)', p: { tipo: 'D' } },
      { id: 'abracadeira-u', kind: 'tbAbracadeira', rotulo: 'Abraçadeira tipo U (tubos)', p: { tipo: 'U' } },
    ],
    'agua-quente': [
      { id: 'rota', kind: 'rota', rotulo: 'Água quente — rota automática (polilinha 3D)', d: 'PPR (termofusão) ou CPVC: barras de 3 m, joelhos, luvas, tês, reduções automáticas e abraçadeiras a cada 1,2 m.' },
      { id: 'reta', kind: 'tbReta', rotulo: 'Tubo (barra 3 m)', p: { L: 3 } },
      { id: 'joelho-90', kind: 'tbJoelho', rotulo: 'Joelho / cotovelo 90°', p: { ang: 90 } },
      { id: 'joelho-45', kind: 'tbJoelho', rotulo: 'Joelho / cotovelo 45°', p: { ang: 45 } },
      { id: 'te', kind: 'tbTe', rotulo: 'Tê 90°', p: {} },
      { id: 'luva', kind: 'tbLuva', rotulo: 'Luva', p: {} },
      { id: 'bucha-reducao', kind: 'tbReducao', rotulo: 'Bucha / luva de redução', p: {} },
      { id: 'cap', kind: 'tbCap', rotulo: 'Cap (tampão)', p: {} },
    ],
    hidraulica: [
      ...Object.keys(CAIXAS_DAGUA).map((l) => ({ id: 'caixa-dagua-' + l, kind: 'tbCaixaDagua', rotulo: `Caixa d'água ${Number(l).toLocaleString('pt-BR')} L (polietileno, redonda)`, p: { litros: +l } })),
      { id: 'registro-gaveta', kind: 'tbRegistro', rotulo: 'Registro de gaveta (bronze)', p: { tipo: 'gaveta' } },
      { id: 'registro-esfera', kind: 'tbRegistro', rotulo: 'Registro de esfera (alavanca)', p: { tipo: 'esfera' } },
      { id: 'valvula-retencao', kind: 'tbRegistro', rotulo: 'Válvula de retenção (horizontal)', p: { tipo: 'retencao' } },
      { id: 'valvula-descarga', kind: 'tbDescarga', rotulo: 'Válvula de descarga / fluxo (acabamento na parede)', p: {} },
      { id: 'joelho-azul-20x12', kind: 'tbJoelhoAzul', rotulo: 'Joelho azul 90° com bucha de latão 20 mm × ½"', p: { de: 20, rosca: '1/2' } },
      { id: 'joelho-azul-25x12', kind: 'tbJoelhoAzul', rotulo: 'Joelho azul 90° com bucha de latão 25 mm × ½"', p: { de: 25, rosca: '1/2' } },
      { id: 'joelho-azul-25x34', kind: 'tbJoelhoAzul', rotulo: 'Joelho azul 90° com bucha de latão 25 mm × ¾"', p: { de: 25, rosca: '3/4' } },
      { id: 'luva-azul-25x12', kind: 'tbLuvaAzul', rotulo: 'Luva azul com bucha de latão 25 mm × ½"', p: { de: 25, rosca: '1/2' } },
      { id: 'te-azul-25x12', kind: 'tbTeAzul', rotulo: 'Tê azul com bucha de latão 25 mm × ½"', p: { de: 25, rosca: '1/2' } },
    ],
  };

  // estende o catálogo (antes de qualquer porChave — o registro no app é feito depois, em ct-types.js)
  Object.assign(CAT.FAMILIAS, FAMILIAS_TUBO);
  Object.assign(CAT.PECAS, PECAS_TUBO);
  const ehTubo = (fam) => !!(FAMILIAS_TUBO[fam]);
  const resolverOriginal = CAT.resolver;
  /** Resolução de um tubo: DE (m) vira W = H = D (assim o resto do sistema — caixa do objeto, mira do 3D, ghost — funciona sem saber que é um tubo). */
  function resolverTubo(calha) {
    const c = Object.assign({}, calha || {}), F = FAMILIAS_TUBO[c.familia];
    if (!F.subtipos[c.subtipo]) c.subtipo = F.padrao.subtipo;
    const st = F.subtipos[c.subtipo], tab = TAB[st.tab], lista = Object.keys(tab);
    if (lista.indexOf(c.medida) < 0) c.medida = lista.indexOf(F.padrao.medida) >= 0 ? F.padrao.medida : lista[Math.min(1, lista.length - 1)];
    const [de, e] = tab[c.medida], D = de * MM;
    return {
      familia: F.id, subtipo: c.subtipo, medida: c.medida, rotuloFamilia: F.rotulo, rotuloSubtipo: st.rotulo, rotuloBitola: st.rot(c.medida, de),
      tubo: true, flexivel: !!st.flexivel, eletrico: !!F.eletrico, hidraulico: !!F.hidraulico, material: st.material,
      D, e: e * MM, Di: Math.max(0.002, D - 2 * e * MM), W: D, H: D, t: e * MM, Wmm: de, Hmm: de,
      barra: +c.barraM > 0.2 ? +c.barraM : F.barraM, cor: c.cor != null ? c.cor : st.cor, kR: st.kR || 3.2,
      tampa: false, divisor: false, chanfro: false, curvas: 'raio', raioInterno: 0, lowpoly: !!c.lowpoly, suporte: c.suporte || 'auto',
      bitolaDe: (k) => (tab[k] ? { D: tab[k][0] * MM, e: tab[k][1] * MM, rot: st.rot(k, tab[k][0]) } : null), bitolas: lista,
      F, st,
    };
  }
  CAT.resolver = function (calha) { return calha && FAMILIAS_TUBO[calha.familia] ? resolverTubo(calha) : resolverOriginal(calha); };

  // ═════════════════════════════════════════════ 2) GEOMETRIA (pura — CTKernel.MeshBuilder) ═════════════════════════════════════════════
  const base = (ax) => { const a = V.perp(Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], ax); return [a, V.cross(ax, a)]; };
  const SEG = (c) => (c && c.lowpoly ? 8 : 16);
  /** Anel plano (coroa) em p, perpendicular a ax, entre r0 e r1. */
  function anel(mb, mat, p, ax, r0, r1, segs) {
    const [a, b] = base(V.norm(ax));
    for (let i = 0; i < segs; i++) {
      const g0 = i / segs * Math.PI * 2, g1 = (i + 1) / segs * Math.PI * 2, d0 = V.add(V.mul(a, Math.cos(g0)), V.mul(b, Math.sin(g0))), d1 = V.add(V.mul(a, Math.cos(g1)), V.mul(b, Math.sin(g1)));
      mb.quad(mat, V.add(p, V.mul(d0, r0)), V.add(p, V.mul(d1, r0)), V.add(p, V.mul(d1, r1)), V.add(p, V.mul(d0, r1)), null);
    }
  }
  /** Tubo (oco se rIn > 0) de p0 a p1: casca externa + interna + coroas nas pontas. */
  function tubo(mb, mat, p0, p1, rOut, rIn, segs, opc = {}) {
    if (V.dist(p0, p1) < 1e-5) return;
    mb.cilindro(mat, p0, p1, rOut, segs, !(rIn > 0));
    if (rIn > 0) {
      mb.cilindro(opc.matIn || mat, p0, p1, rIn, segs, false);
      const ax = V.norm(V.sub(p1, p0)); anel(mb, mat, p0, ax, rIn, rOut, segs); anel(mb, mat, p1, ax, rIn, rOut, segs);
    }
  }
  /** Varre um CÍRCULO de raio r ao longo de quadros {p, t, n} (curvas de eletroduto, joelhos, tubo com "barriga"). UV: U = comprimento (m), V = volta (0..1). */
  function varrerCirculo(mb, mat, quadros, r, segs, opc = {}) {
    if (!quadros || quadros.length < 2) return;
    const B = mb._balde(mat), rings = [];
    let acc = 0;
    quadros.forEach((f, k) => {
      if (k) acc += V.dist(quadros[k - 1].p, f.p);
      const s = V.norm(V.cross(f.t, f.n)), n = V.perp(f.n, f.t), ring = [];
      for (let j = 0; j <= segs; j++) { const g = j / segs * Math.PI * 2, d = V.add(V.mul(n, Math.cos(g)), V.mul(s, Math.sin(g))); ring.push({ p: V.add(f.p, V.mul(d, r)), d, u: acc, v: j / segs }); }
      rings.push(ring);
    });
    for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < segs; j++) {
      const a = rings[k][j], b = rings[k][j + 1], c2 = rings[k + 1][j + 1], d = rings[k + 1][j];
      mb.quad(mat, a.p, b.p, c2.p, d.p, [[a.u, a.v], [b.u, b.v], [c2.u, c2.v], [d.u, d.v]], [a.d, b.d, c2.d, d.d]);   // anti-horário visto de FORA (normal para fora)
    }
    if (opc.tampas) { const f0 = quadros[0], fN = quadros[quadros.length - 1]; anel(mb, mat, f0.p, f0.t, opc.rIn || 0, r, segs); anel(mb, mat, fN.p, fN.t, opc.rIn || 0, r, segs); }
    rings.forEach((rg) => mb._pegada(rg.map((x) => x.p)));
    void B;
  }
  /** Sólido de REVOLUÇÃO em torno do eixo vertical que passa por `c`: perfil [[raio, y], …] (caixa d'água, volante do registro, etc.). */
  function revolucao(mb, mat, c, perfil, segs, eixo) {
    const ax = eixo || UP, [a, b] = base(ax);
    for (let k = 0; k < perfil.length - 1; k++) {
      const [r0, y0] = perfil[k], [r1, y1] = perfil[k + 1];
      for (let j = 0; j < segs; j++) {
        const g0 = j / segs * Math.PI * 2, g1 = (j + 1) / segs * Math.PI * 2;
        const d0 = V.add(V.mul(a, Math.cos(g0)), V.mul(b, Math.sin(g0))), d1 = V.add(V.mul(a, Math.cos(g1)), V.mul(b, Math.sin(g1)));
        const P0 = (d, r, y) => V.add(V.add(c, V.mul(ax, y)), V.mul(d, r));
        if (r0 < 1e-6 && r1 < 1e-6) continue;
        // normal suave (de revolução): N = d·Δy − eixo·Δr — sem facetas na caixa d'água / volantes
        const nr = (d) => V.norm(V.sub(V.mul(d, y1 - y0), V.mul(ax, r1 - r0)));
        mb.quad(mat, P0(d0, r0, y0), P0(d1, r0, y0), P0(d1, r1, y1), P0(d0, r1, y1), null, [nr(d0), nr(d1), nr(d1), nr(d0)]);
      }
    }
    const ext = Math.max(...perfil.map((q) => q[0])), ys = perfil.map((q) => q[1]);
    const ring = []; for (let j = 0; j < 12; j++) { const g = j / 12 * Math.PI * 2; ring.push(V.add(V.add(c, V.add(V.mul(a, Math.cos(g) * ext), V.mul(b, Math.sin(g) * ext))), V.mul(ax, Math.min(...ys)))); }
    mb._pegada(ring);
  }
  /** Faixa (cinta) em arco em volta de um eixo: centro c, eixo ax, começa na direção dir0, raio r, espessura esp, largura larg (ao longo do eixo). */
  function cinta(mb, mat, c, ax, dir0, r, esp, larg, ang, segs) {
    ax = V.norm(ax); dir0 = V.norm(V.perp(dir0, ax)); const b = V.cross(ax, dir0), N = Math.max(2, segs), h = V.mul(ax, larg / 2), pts = [];
    for (let i = 0; i <= N; i++) { const g = ang * i / N, d = V.add(V.mul(dir0, Math.cos(g)), V.mul(b, Math.sin(g))); pts.push({ i: V.add(c, V.mul(d, r)), o: V.add(c, V.mul(d, r + esp)), d }); }
    for (let i = 0; i < N; i++) {
      const A = pts[i], Bq = pts[i + 1];
      mb.quad(mat, V.sub(A.o, h), V.sub(Bq.o, h), V.add(Bq.o, h), V.add(A.o, h), null, [A.d, Bq.d, Bq.d, A.d]);
      mb.quad(mat, V.add(A.i, h), V.add(Bq.i, h), V.sub(Bq.i, h), V.sub(A.i, h), null);
      mb.quad(mat, V.sub(A.i, h), V.sub(Bq.i, h), V.sub(Bq.o, h), V.sub(A.o, h), null);
      mb.quad(mat, V.add(A.o, h), V.add(Bq.o, h), V.add(Bq.i, h), V.add(A.i, h), null);
    }
    mb._pegada(pts.map((q) => q.o));
  }
  /** Caixa orientada por eixos (ex, ey, ez) e meias-medidas, aberta numa face (opcional: 'frente' = +ez). */
  function caixaAberta(mb, mat, c, ex, ey, ez, hx, hy, hz, esp) {
    const P = (x, y, z) => V.add(c, V.add(V.mul(ex, x), V.add(V.mul(ey, y), V.mul(ez, z))));
    mb.caixa(mat, P(0, 0, -hz + esp / 2), ex, ey, ez, hx, hy, esp / 2);                  // fundo
    mb.caixa(mat, P(-hx + esp / 2, 0, 0), ex, ey, ez, esp / 2, hy, hz);                   // laterais
    mb.caixa(mat, P(hx - esp / 2, 0, 0), ex, ey, ez, esp / 2, hy, hz);
    mb.caixa(mat, P(0, -hy + esp / 2, 0), ex, ey, ez, hx, esp / 2, hz);
    mb.caixa(mat, P(0, hy - esp / 2, 0), ex, ey, ez, hx, esp / 2, hz);
  }

  // ─── medidas das conexões (m) ───
  /** Hidráulica: comprimento da bolsa (encaixe do tubo) e raio externo da conexão. */
  const bolsa = (c, D) => { D = D || c.D; return { Lb: 0.55 * D + 0.012, rb: D / 2 + Math.max(0.0022, (c.e || 0.002) * 1.15), rc: 0.62 * D }; };
  /** Eletroduto rígido: luva (comprimento, raio externo) e raio da curva pré-fabricada. */
  const luvaEd = (c) => ({ L: Math.max(0.035, 1.5 * c.D), r: c.D / 2 + Math.max(0.0018, c.e * 0.9) });
  const raioCurvaEd = (c) => c.kR * c.D;

  // ─── peças ───
  function pecaLuva(mb, c, p, d, D) {
    D = D || c.D; const s = SEG(c);
    if (c.hidraulico) { const b = bolsa(c, D); tubo(mb, 'tb:conexao', V.sub(p, V.mul(d, b.Lb)), V.add(p, V.mul(d, b.Lb)), b.rb, D / 2, s); return b.Lb; }
    const l = luvaEd(c); tubo(mb, 'tb:luva', V.sub(p, V.mul(d, l.L / 2)), V.add(p, V.mul(d, l.L / 2)), l.r, c.D / 2, s); return l.L / 2;
  }
  /** Curva de eletroduto pré-fabricada (raio longo) com luvas nas duas pontas. pA = início (tangente din), eixo = din × dout. */
  function pecaCurvaEd(mb, c, pA, din, eixo, R, th) {
    const n0 = V.perp(eixo, din), q = Fr.arco(pA, din, n0, eixo, R, th, c.lowpoly ? 6 : Math.max(8, Math.ceil(th * GRAUS / 7.5)));
    varrerCirculo(mb, 'tb:corpo', q, c.D / 2, SEG(c), { tampas: true, rIn: c.Di / 2 });
    varrerCirculo(mb, 'tb:corpo', q, c.Di / 2, SEG(c));
    const f0 = q[0], fN = q[q.length - 1];
    pecaLuva(mb, c, f0.p, f0.t); pecaLuva(mb, c, fN.p, fN.t);
    return q;
  }
  /** Joelho hidráulico (bolsas soldáveis + corpo curto) no nó P entre din e dout. Devolve o recuo dos tubos (até o fundo da bolsa). */
  function pecaJoelho(mb, c, P0, din, dout, Din, Dout, opc = {}) {
    const th = angEntre(din, dout), Dm = Math.max(Din, Dout), b = bolsa(c, Dm), T = b.rc * Math.tan(th / 2), mat = opc.mat || 'tb:conexao', s = SEG(c);
    const eixo = V.norm(V.cross(din, dout)), n0 = V.perp(eixo, din), pA = V.sub(P0, V.mul(din, T));
    if (th > 1e-3) { const q = Fr.arco(pA, din, n0, eixo, b.rc, th, 8); varrerCirculo(mb, mat, q, b.rb * 0.97, s); }
    const bin = bolsa(c, Din), bout = bolsa(c, Dout);
    tubo(mb, mat, V.sub(P0, V.mul(din, T + bin.Lb)), V.sub(P0, V.mul(din, T)), bin.rb, Din / 2, s);
    tubo(mb, opc.matSaida || mat, V.add(P0, V.mul(dout, T)), V.add(P0, V.mul(dout, T + bout.Lb)), bout.rb, Dout / 2, s);
    if (opc.latao) {   // bucha de latão (rosca fêmea) dentro da saída — joelho azul / ponto de consumo
      const pr = V.add(P0, V.mul(dout, T + bout.Lb)); tubo(mb, 'tb:latao', V.sub(pr, V.mul(dout, bout.Lb * 0.85)), V.add(pr, V.mul(dout, 0.002)), Dout / 2 - 0.0005, Dout * 0.32, s);
      // sextavado de reforço na boca
      tubo(mb, mat, V.add(pr, V.mul(dout, -0.004)), V.add(pr, V.mul(dout, 0.003)), bout.rb * 1.12, Dout * 0.32, 6);   // anel (a boca de latão fica à vista)
    }
    return { recIn: T + bin.Lb * 0.1, recOut: T + bout.Lb * 0.1, alcanceIn: T + bin.Lb, alcanceOut: T + bout.Lb };
  }
  /** Bucha de redução (nó colinear): bolsa do diâmetro maior + bolsa do menor. */
  function pecaReducao(mb, c, P0, d, Din, Dout) {
    const bi = bolsa(c, Din), bo = bolsa(c, Dout), s = SEG(c);
    tubo(mb, 'tb:conexao', V.sub(P0, V.mul(d, bi.Lb)), P0, bi.rb, Din / 2, s);
    tubo(mb, 'tb:conexao', P0, V.add(P0, V.mul(d, bo.Lb)), bo.rb, Dout / 2, s);
    anel(mb, 'tb:conexao', P0, d, Math.min(bi.rb, bo.rb), Math.max(bi.rb, bo.rb), s);
    return { recIn: bi.Lb * 0.9, recOut: bo.Lb * 0.9 };
  }
  /** Tê / cruzeta hidráulica: bolsas nas direções `dirs` (unitárias, saindo do nó). */
  function pecaTe(mb, c, P0, dirs, Ds) {
    const s = SEG(c), Dm = Math.max(...Ds), bm = bolsa(c, Dm), nucleo = Dm * 0.55;
    dirs.forEach((d, i) => { const b = bolsa(c, Ds[i]); tubo(mb, 'tb:conexao', V.add(P0, V.mul(d, Math.max(0.002, nucleo - b.Lb * 0.2))), V.add(P0, V.mul(d, nucleo + b.Lb)), b.rb, Ds[i] / 2, s); });
    dirs.forEach((d) => mb.cilindro('tb:conexao', P0, V.add(P0, V.mul(d, nucleo)), bm.rb * 0.98, s, true));   // corpo: um cilindro por via (sem cubo)
    return dirs.map((d, i) => nucleo + bolsa(c, Ds[i]).Lb * 0.1);
  }
  function pecaCap(mb, c, p, d) {
    const b = bolsa(c), s = SEG(c);
    tubo(mb, 'tb:conexao', V.sub(p, V.mul(d, b.Lb * 0.1)), V.add(p, V.mul(d, b.Lb * 0.9)), b.rb, c.D / 2, s);
    mb.cilindro('tb:conexao', V.add(p, V.mul(d, b.Lb * 0.9)), V.add(p, V.mul(d, b.Lb * 0.9 + 0.004)), b.rb, s, true);
  }
  /** Bucha + arruela (entrada de eletroduto rígido numa caixa). */
  function pecaBuchaArruela(mb, c, p, d) {
    const s = SEG(c), r = c.D / 2;
    tubo(mb, 'tb:metal', V.sub(p, V.mul(d, 0.004)), p, r + 0.005, c.Di / 2, s);
    mb.cilindro('tb:metal', V.add(p, V.mul(d, 0.0015)), V.add(p, V.mul(d, 0.004)), r + 0.006, 8, true);
  }

  /** CAIXA DE PASSAGEM: '4x2' (101,6 × 50,8 mm), '4x4' (101,6 × 101,6) ou 'oct' (octogonal 4×4). Frente aberta voltada para m (para fora da parede / para
   *  baixo no teto); eixo longo da 4×2 na vertical (caixa de tomada/interruptor). Devolve a função de "alcance" (distância do centro à face, por direção). */
  function pecaCaixa(mb, c, P0, m, forma, opc = {}) {
    m = V.norm(m); const ver = Math.abs(m[1]) < 0.7 ? UP : V.perp([0, 0, 1], m), lat = V.norm(V.cross(ver, m));
    const hz = 0.025, e = 0.002, mat = c.material === 'metal' || opc.metal ? 'tb:caixaMetal' : 'tb:caixa';
    if (forma === 'oct') {
      const R = 0.0508, segs = 8, aro = [];
      for (let i = 0; i < segs; i++) { const g = (i + 0.5) / segs * Math.PI * 2; aro.push(V.add(V.mul(lat, Math.cos(g) * R), V.mul(ver, Math.sin(g) * R))); }
      for (let i = 0; i < segs; i++) {   // paredes do octógono
        const a = aro[i], b = aro[(i + 1) % segs], mid = V.mul(V.add(a, b), 0.5), ex = V.norm(V.sub(b, a)), ey = V.norm(mid), len = V.dist(a, b);
        mb.caixa(mat, V.add(P0, mid), ex, ey, m, len / 2, e / 2, hz);
      }
      P.placa(mb, mat, aro.map((q) => V.add(V.add(P0, q), V.mul(m, -hz))), m, e);   // fundo
      return (d) => Math.abs(V.dot(d, m)) * hz + Math.sqrt(Math.max(0, 1 - V.dot(d, m) ** 2)) * R;
    }
    const hx = forma === '4x4' ? 0.0508 : 0.0254, hy = 0.0508;
    caixaAberta(mb, mat, P0, lat, ver, m, hx, hy, hz, e);
    // orelhas de fixação (parafusos da placa)
    [-1, 1].forEach((k) => mb.caixa(mat, V.add(P0, V.add(V.mul(ver, k * (hy - 0.006)), V.mul(m, hz - 0.004))), lat, ver, m, Math.min(hx, 0.012), 0.004, 0.003));
    return (d) => Math.abs(V.dot(d, lat)) * hx + Math.abs(V.dot(d, ver)) * hy + Math.abs(V.dot(d, m)) * hz;
  }

  /** Tipo de CONDULETE pelas direções do nó (unitárias, saindo do nó), com a TAMPA voltada para m:
   *    1 via → E (terminal);  2 vias opostas → C;  2 vias a 90°: uma pela traseira (−m) → LB; à esquerda/direita da tampa → LL/LR (sem superfície: L);
   *    3 vias → T (uma traseira → TB);  4 vias → X.  O corpo fica alinhado com a 1ª via. */
  function tipoCondulete(dirs, m) {
    if (dirs.length <= 1) return 'E';
    if (dirs.length >= 4) return 'X';
    const a = dirs[0], tras = dirs.slice(1).some((d) => m && V.dot(d, m) < -0.7);
    if (dirs.length === 3) return tras ? 'TB' : 'T';
    const d = dirs[1];
    if (V.dot(a, d) < -0.7) return 'C';
    if (tras) return 'LB';
    if (!m) return 'L';
    const lado = V.dot(d, V.cross(m, V.mul(a, -1)));   // olhando a tampa de frente, com a 1ª via chegando: + = esquerda
    return lado > 0 ? 'LL' : 'LR';
  }
  /** Chapa retangular (centro C da face de FORA, eixos u e v, normal n para fora, meias-medidas hu × hv) com um furo redondo de raio r a `dv` do centro
   *  no eixo v: as duas faces, a borda do furo e nada mais (as bordas de fora encostam nas chapas vizinhas). r = 0 → sem furo. */
  function chapaFuro(mb, mat, C, u, v, n, hu, hv, esp, r, dv, segs) {
    const at = (x, y, z) => V.add(C, V.add(V.add(V.mul(u, x), V.mul(v, y)), V.mul(n, -z))), face = (a, b, c, d) => { mb.quad(mat, at(a[0], a[1], 0), at(b[0], b[1], 0), at(c[0], c[1], 0), at(d[0], d[1], 0)); mb.quad(mat, at(d[0], d[1], esp), at(c[0], c[1], esp), at(b[0], b[1], esp), at(a[0], a[1], esp)); };
    if (!(r > 0)) { face([-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]); return; }
    const N = Math.max(16, segs || 20), ang = []; for (let i = 0; i < N; i++) ang.push(i / N * Math.PI * 2 - Math.PI);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => ang.push(Math.atan2(b * hv - dv, a * hu))); ang.sort((a, b) => a - b);
    const bor = (g) => { const c = Math.cos(g), s = Math.sin(g), kx = Math.abs(c) < 1e-9 ? 1e9 : hu / Math.abs(c), ky = Math.abs(s) < 1e-9 ? 1e9 : ((s > 0 ? hv - dv : hv + dv) / Math.abs(s)), k = Math.min(kx, ky); return [c * k, dv + s * k]; };
    for (let i = 0; i < ang.length; i++) {
      const g0 = ang[i], g1 = i + 1 < ang.length ? ang[i + 1] : ang[0] + Math.PI * 2; if (g1 - g0 < 1e-6) continue;
      const a = [Math.cos(g0) * r, dv + Math.sin(g0) * r], b = [Math.cos(g1) * r, dv + Math.sin(g1) * r]; face(a, bor(g0), bor(g1), b);
      mb.quad(mat, at(a[0], a[1], 0), at(b[0], b[1], 0), at(b[0], b[1], esp), at(a[0], a[1], esp));   // borda do furo
    }
    mb._pegada([at(-hu, -hv, 0), at(hu, -hv, 0), at(hu, hv, 0), at(-hu, hv, 0)]);
  }
  /** Contorno de retângulo com os cantos arredondados (hx × hy, raio r), anti-horário; n pontos por canto. */
  function contornoArred(hx, hy, r, n) { const o = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([a, b, q]) => { for (let i = 0; i <= n; i++) { const g = (q + i / n) * Math.PI / 2; o.push([a * (hx - r) + Math.cos(g) * r, b * (hy - r) + Math.sin(g) * r]); } }); return o; }

  /** CONDULETE (alumínio injetado ou PVC). Devolve o alcance (centro → ponta da boca) por direção.
   *  [377ª] "deve ser possível tirar a tampa (desparafusando e parafusando os parafusos), deve ter um interior e aberturas verdadeiras" — o corpo era um
   *  bloco maciço com as bocas encostadas por fora. Agora é uma caixa oca (paredes de 2,8 mm) com um furo de verdade em cada via, e a tampa e os 2
   *  parafusos são partes soltas (mb.partes377), que js/objetos/condulete-tampa-377.js move (E no Ver em 3D). */
  function pecaCondulete(mb, c, P0, dirs, m) {
    const D = c.D, a = dirs.length ? dirs[0] : [1, 0, 0];
    m = V.norm(V.perp(m || UP, a, V.perp([0, 1, 0], a, [0, 0, 1])));
    const s = V.norm(V.cross(m, a)), hl = Math.max(0.045, 1.1 * D + 0.025), hw = D / 2 + 0.014, hb = D / 2 + 0.008, ht = D / 2 + 0.012, mat = c.material === 'metal' ? 'tb:condMetal' : 'tb:condPvc';
    const ep = 0.0028, rc = 0.011, N = 5, cz = (ht - hb) / 2, hz = (ht + hb) / 2, at = (x, y, z) => V.add(P0, V.add(V.add(V.mul(a, x), V.mul(s, y)), V.mul(m, z))), via = (d) => dirs.some((q) => V.dot(q, d) > 0.7), rF = D / 2, nm = V.mul(m, -1);
    [[a, s, hl, hw], [V.mul(a, -1), V.mul(s, -1), hl, hw], [s, V.mul(a, -1), hw, hl], [V.mul(s, -1), a, hw, hl]].forEach(([n, u, dist, larg]) => chapaFuro(mb, mat, V.add(P0, V.add(V.mul(n, dist), V.mul(m, cz))), u, m, n, larg - rc, hz, ep, via(n) ? rF : 0, -cz, SEG(c)));   // 4 paredes
    const ce = contornoArred(hl, hw, rc, N), ci = contornoArred(hl - ep, hw - ep, rc - ep, N), nq = ce.length;
    for (let q = 0; q < 4; q++) for (let i = 0; i < N; i++) {   // 4 cantos arredondados, por fora e por dentro
      const k = q * (N + 1) + i, A = ce[k], B = ce[k + 1], E = ci[k], F = ci[k + 1], g0 = (q + i / N) * Math.PI / 2, g1 = (q + (i + 1) / N) * Math.PI / 2, n0 = V.add(V.mul(a, Math.cos(g0)), V.mul(s, Math.sin(g0))), n1 = V.add(V.mul(a, Math.cos(g1)), V.mul(s, Math.sin(g1)));
      mb.quad(mat, at(A[0], A[1], -hb), at(B[0], B[1], -hb), at(B[0], B[1], ht), at(A[0], A[1], ht), null, [n0, n1, n1, n0]);
      mb.quad(mat, at(F[0], F[1], -hb), at(E[0], E[1], -hb), at(E[0], E[1], ht), at(F[0], F[1], ht), null, [V.mul(n1, -1), V.mul(n0, -1), V.mul(n0, -1), V.mul(n1, -1)]);
    }
    for (let i = 0; i < nq; i++) { const A = ce[i], B = ce[(i + 1) % nq], E = ci[i], F = ci[(i + 1) % nq]; mb.quad(mat, at(A[0], A[1], ht), at(B[0], B[1], ht), at(F[0], F[1], ht), at(E[0], E[1], ht)); }   // borda de cima
    chapaFuro(mb, mat, at(0, 0, -hb), s, a, nm, hw, hl - rc, ep, via(nm) ? rF : 0, 0, SEG(c));   // fundo: miolo (com a via traseira, quando há) + as duas pontas arredondadas
    [1, -1].forEach((k) => { const L = ce.filter((p) => p[0] * k > hl - rc - 1e-9); for (let i = 1; i < L.length - 1; i++) { mb.tri(mat, at(L[0][0], L[0][1], -hb), at(L[i + 1][0], L[i + 1][1], -hb), at(L[i][0], L[i][1], -hb)); mb.tri(mat, at(L[0][0], L[0][1], ep - hb), at(L[i][0], L[i][1], ep - hb), at(L[i + 1][0], L[i + 1][1], ep - hb)); } });
    // as duas torres roscadas onde os parafusos entram (acima da passagem dos fios)
    const xf = hl - 0.0085, zt = D / 2 + 0.0012; [-1, 1].forEach((k) => { mb.caixa(mat, at(k * (xf + 0.0018), 0, (zt + ht - 0.0006) / 2), a, s, m, 0.0062, 0.0058, (ht - 0.0006 - zt) / 2); mb.cilindro('tb:furo', at(k * xf, 0, ht - 0.0007), at(k * xf, 0, ht - 0.0004), 0.0017, 10, true); });
    const alc = (d) => (Math.abs(V.dot(d, a)) > 0.7 ? hl : Math.abs(V.dot(d, s)) > 0.7 ? hw : hb) + 0.018;
    dirs.forEach((d) => { const r0 = alc(d) - 0.018; tubo(mb, mat, V.add(P0, V.mul(d, r0 - 0.0004)), V.add(P0, V.mul(d, r0 + 0.018)), D / 2 + 0.006, D / 2, SEG(c)); [0.007, 0.0135].forEach((q) => tubo(mb, mat, V.add(P0, V.mul(d, r0 + q)), V.add(P0, V.mul(d, r0 + q + 0.003)), D / 2 + 0.0068, D / 2 + 0.005, SEG(c))); });
    (mb.partes377 = mb.partes377 || []).push({ tipo: 'condulete', p: P0.slice(), a, s, m, hl, hw, ht, xf, rc }); if (mb._expande) mb._expande(at(0, 0, ht + 0.0055));
    return { alcance: alc, tipo: tipoCondulete(dirs, m) };
  }
  /** Tampa e parafusos de um condulete (coordenadas próprias: x = comprimento, y = largura, z = para fora). */
  function tampaCondulete(q) {
    const K = window.CTKernel, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], t = new K.MeshBuilder(), hx = q.hl + 0.0012, hy = q.hw + 0.0012, r = q.rc + 0.001, f = (hx1, hy1, r1, z0, z1, mat) => { const c = contornoArred(hx1, hy1, r1, 5); t.placa(mat, c.map((p) => [p[0], p[1], z0]), Z, z1 - z0); };
    f(hx, hy, r, 0, 0.0026, 'tb:tampa'); f(q.xf - 0.012, hy - 0.006, Math.max(0.002, r - 0.006), 0.0026, 0.0036, 'tb:tampa'); f(hx - 0.0045, hy - 0.0045, r - 0.0045, -0.0012, 0, 'tb:junta');
    [-1, 1].forEach((k) => { for (let i = 0; i < 1; i++) t.cilindro('tb:furo', [k * q.xf, 0, 0.0026], [k * q.xf, 0, 0.00275], 0.0024, 12, true); });
    const pf = () => { const b = new K.MeshBuilder(); b.cilindro('tb:paraf', [0, 0, -0.0115], [0, 0, 0.0002], 0.0014, 8, true); b.cilindro('tb:paraf', [0, 0, 0], [0, 0, 0.0021], 0.0036, 14, true); b.caixa('tb:furo', [0, 0, 0.00212], X, Y, Z, 0.0031, 0.0005, 0.00012); return b; };
    return { tampa: t, parafusos: [pf(), pf()] };
  }

  /** ABRAÇADEIRA no ponto p do eixo do tubo (direção t), fixada na superfície na direção `para` (unitária) a `dist` do eixo.
   *  'D' (chapa em D + 1 parafuso), 'U' (vergalhão em U + porcas numa chapa/perfilado), 'cunha' (base em cunha + cinta). */
  function pecaAbracadeira(mb, c, p, t, para, dist, tipo) {
    const r = c.D / 2, M = 'tb:abrac', larg = tipo === 'U' ? 0.006 : 0.016, esp = 0.0015;
    para = V.norm(V.perp(para, t)); const lado = V.norm(V.cross(t, para));
    const sup = V.add(p, V.mul(para, dist));   // ponto na superfície
    if (tipo === 'U') {
      cinta(mb, M, p, t, V.mul(para, -1), r + 0.001, 0.004, 0.005, Math.PI, 10);   // a volta do U por fora (lado oposto à superfície)
      [-1, 1].forEach((k) => mb.cilindro(M, V.add(p, V.mul(lado, k * (r + 0.003))), V.add(sup, V.mul(lado, k * (r + 0.003))), 0.0025, 6, true));
      mb.caixa(M, V.sub(sup, V.mul(para, 0.0015)), t, lado, para, 0.012, r + 0.012, 0.0015);
      [-1, 1].forEach((k) => mb.cilindro('tb:paraf', V.add(V.sub(sup, V.mul(para, 0.004)), V.mul(lado, k * (r + 0.003))), V.add(V.sub(sup, V.mul(para, 0.008)), V.mul(lado, k * (r + 0.003))), 0.0045, 6, true));
      return;
    }
    // cinta em volta do tubo (meia volta + abas)
    cinta(mb, M, p, t, lado, r + 0.0005, esp, larg, Math.PI, 12);
    const vaoS = Math.max(0.001, dist - r - (tipo === 'cunha' ? 0.008 : 0));
    if (tipo === 'cunha') {   // base em cunha entre o tubo e a superfície
      mb.caixa(M, V.add(p, V.mul(para, r + vaoS / 2 + 0.004)), t, lado, para, larg / 2, r * 0.7, (vaoS + 0.008) / 2);
    }
    [-1, 1].forEach((k) => {   // pernas até a superfície + aba de fixação
      const a0 = V.add(p, V.mul(lado, k * (r + esp / 2))), a1 = V.add(V.add(p, V.mul(lado, k * (r + esp / 2))), V.mul(para, dist));
      if (V.dist(a0, a1) > 0.001) mb.caixa(M, V.lerp(a0, a1, 0.5), t, lado, para, larg / 2, esp / 2, V.dist(a0, a1) / 2);
      if (tipo === 'D' && k < 0) return;   // tipo D: uma aba só (parafuso único)
      const ab = V.add(V.add(sup, V.mul(lado, k * (r + 0.011))), V.mul(para, -esp / 2));
      mb.caixa(M, ab, t, lado, para, larg / 2, 0.0095, esp / 2);
      mb.cilindro('tb:paraf', V.sub(ab, V.mul(para, esp / 2)), V.sub(ab, V.mul(para, esp / 2 + 0.003)), 0.0035, 6, true);
    });
  }

  // ─── acessórios hidráulicos (modelos estáticos) ───
  /* [378ª] "caixa de água, todos devem ser funcionais e ter água dentro, esvaziando e enchendo": a caixa era uma casca fechada, sem lado de dentro nem
     entrada. Agora tem parede de 1,2 cm com a face de dentro, tampa que abre (fica encostada na caixa), entrada da boia, saída, ladrão e limpeza. */
  function pecaCaixaDagua(mb, litros, aberta) {
    const d = CAIXAS_DAGUA[litros] || CAIXAS_DAGUA[1000], [H, dT, dB] = d, hc = H * 0.82, e = 0.012, rE = dB / 2 + (dT / 2 - dB / 2) * 0.95, yE = hc * 0.95, rS = litros >= 1500 ? 0.025 : 0.016;
    revolucao(mb, 'tb:reserv', [0, 0, 0], [[0, 0], [dB / 2, 0], [dB / 2 + 0.01, 0.03], [dT / 2 - 0.02, hc - 0.03], [dT / 2, hc]], 32);
    revolucao(mb, 'tb:reserv', [0, 0, 0], [[dT / 2, hc], [dT / 2 - e, hc], [dB / 2 + 0.01 - e, 0.03], [dB / 2 - e, e], [0, e]], 32);
    const perf = [[dT / 2 + 0.01, hc - 0.01], [dT / 2 + 0.01, hc + 0.03], [dT * 0.42, H - 0.05], [dT * 0.2, H - 0.01], [0, H]];
    if (!aberta) revolucao(mb, 'tb:reservTampa', [0, 0, 0], perf, 32);
    else {   // tampa fora: em pé, encostada na lateral da caixa
      const t = new K.MeshBuilder(), R = dT / 2 + 0.01, a = 78 / GRAUS, ca = Math.cos(a), sa = Math.sin(a);
      revolucao(t, 'tb:reservTampa', [0, 0, 0], perf.map(([r, y]) => [r, y - hc + 0.01]), 32);
      t.transformar([ca, sa, 0], [-sa, ca, 0], [0, 0, 1], [dT / 2 + 0.1 + R * ca, R * sa, 0]); mb.juntar(t);
    }
    // saída (flange/adaptador) na lateral de baixo, entrada da boia, ladrão e limpeza
    mb.cilindro('tb:conexao', [dB / 2 - 0.03, 0.09, 0], [dB / 2 + 0.06, 0.09, 0], rS, 12, true);
    mb.cilindro('tb:conexao', [-rE + 0.03, yE, 0], [-rE - 0.05, yE, 0], 0.0125, 12, true);
    mb.cilindro('tb:conexao', [0, yE, -rE + 0.03], [0, yE, -rE - 0.05], 0.016, 12, true);
    mb.cilindro('tb:conexao', [0, 0.05, dB / 2 - 0.02], [0, 0.05, dB / 2 + 0.05], 0.016, 12, true);
    mb.cilindro('tb:metal', [-rE + 0.03, yE, 0], [-rE + 0.16, yE - 0.03, 0], 0.004, 6, true);   // haste da boia
    mb.portas378 = [{ id: 'saida', p: [dB / 2 + 0.06, 0.09, 0], n: [1, 0, 0] }, { id: 'entrada', p: [-rE - 0.05, yE, 0], n: [-1, 0, 0] }, { id: 'limpeza', p: [0, 0.05, dB / 2 + 0.05], n: [0, 0, 1] }, { id: 'ladrao', p: [0, yE, -rE - 0.05], n: [0, 0, -1] }];
  }
  function pecaRegistro(mb, c, tipo, fechado) {
    const D = c.D, r = D / 2 + 0.008, L = Math.max(0.06, 2.4 * D), M = tipo === 'retencao' ? 'tb:bronze' : 'tb:bronze';
    mb.cilindro(M, [-L / 2, 0, 0], [L / 2, 0, 0], r, 16, true);
    [-1, 1].forEach((k) => mb.cilindro(M, [k * (L / 2 - 0.006), 0, 0], [k * (L / 2 + 0.002), 0, 0], r * 1.18, 6, true));   // sextavados das roscas
    if (tipo === 'gaveta') {
      mb.cilindro(M, [0, 0, 0], [0, r + 0.035, 0], r * 0.75, 12, true);                   // castelo
      const yv = r + (fechado ? 0.046 : 0.056);   // [378ª] fechado, a haste desce e o volante gira
      mb.cilindro('tb:metal', [0, r + 0.035, 0], [0, yv, 0], 0.004, 8, true);      // haste
      cinta(mb, 'tb:volante', [0, yv, 0], UP, [1, 0, 0], 0.028, 0.004, 0.006, Math.PI * 2, 24);   // volante
      [0, Math.PI / 2].map((g) => g + (fechado ? 0.6 : 0)).forEach((g) => mb.caixa('tb:volante', [0, yv, 0], [Math.cos(g), 0, Math.sin(g)], UP, [-Math.sin(g), 0, Math.cos(g)], 0.028, 0.003, 0.002));
    } else if (tipo === 'esfera') {
      mb.cilindro(M, [0, 0, 0], [0, r + 0.012, 0], 0.006, 8, true);
      if (fechado) mb.caixa('tb:alavanca', [0, r + 0.016, 0.045], [0, 0, 1], UP, [1, 0, 0], 0.05, 0.004, 0.009);   // [378ª] fechado: a alavanca fica atravessada
      else mb.caixa('tb:alavanca', [0.045, r + 0.016, 0], [1, 0, 0], UP, [0, 0, 1], 0.05, 0.004, 0.009);
    } else {   // retenção: corpo com tampa roscada e seta de fluxo
      mb.cilindro(M, [0, 0, 0], [0, r + 0.02, 0], r * 0.9, 6, true);
      mb.caixa('tb:alavanca', [0, r + 0.021, 0], [1, 0, 0], UP, [0, 0, 1], 0.014, 0.0008, 0.003);
    }
    return L / 2;
  }
  function pecaDescarga(mb) {
    // corpo embutido (atrás do plano z = 0) + acabamento quadrado cromado com botão
    mb.cilindro('tb:bronze', [0, 0, -0.09], [0, 0, 0], 0.03, 16, true);
    mb.caixa('tb:cromo', [0, 0, 0.004], [1, 0, 0], UP, [0, 0, 1], 0.065, 0.065, 0.004);
    mb.cilindro('tb:cromo', [0, 0, 0.008], [0, 0, 0.016], 0.026, 24, true);
  }

  /** [150ª] Eletroduto FLEXÍVEL como peça solta (roteamento desligado): a mesma curva suavizada da rota (amostras da Catmull-Rom centrípeta), varrida
   *  com o material sanfonado (U = comprimento em metros → o mapa de normais repete a cada passo do corrugado). Quadros por transporte paralelo. */
  function flexivel(mb, c, amostras) {
    if (!amostras || amostras.length < 2) return;
    const q = []; let n = null;
    amostras.forEach((p, i) => {
      const t = V.norm(V.sub(amostras[Math.min(i + 1, amostras.length - 1)], amostras[Math.max(0, i - 1)]));
      n = n ? V.perp(n, t, V.perp([0, 1, 0], t, [1, 0, 0])) : V.perp(Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], t);
      q.push({ p, t, n });
    });
    varrerCirculo(mb, 'tb:corrugado', q, c.D / 2, SEG(c), { tampas: true, rIn: c.Di / 2 });
    varrerCirculo(mb, 'tb:corrugado', q, c.Di / 2, SEG(c));
  }
  // [150ª rodada] construtores chamados pelas ROTAS de tubo: gravados para "Desligar roteamento" (ver CTPieces.gravar/reproduzir)
  if (P.gravavel) {
    tubo = P.gravavel('tb.tubo', tubo); varrerCirculo = P.gravavel('tb.varrerCirculo', varrerCirculo); pecaLuva = P.gravavel('tb.luva', pecaLuva);
    pecaCurvaEd = P.gravavel('tb.curvaEd', pecaCurvaEd); pecaJoelho = P.gravavel('tb.joelho', pecaJoelho); pecaReducao = P.gravavel('tb.reducao', pecaReducao);
    pecaTe = P.gravavel('tb.te', pecaTe); pecaCap = P.gravavel('tb.cap', pecaCap); pecaBuchaArruela = P.gravavel('tb.buchaArruela', pecaBuchaArruela);
    pecaCaixa = P.gravavel('tb.caixa', pecaCaixa); pecaCondulete = P.gravavel('tb.condulete', pecaCondulete); pecaAbracadeira = P.gravavel('tb.abracadeira', pecaAbracadeira);
    flexivel = P.gravavel('tb.flexivel', flexivel);
  }

  /** Peças AVULSAS (modo isolado): mesmo construtor da rota, num quadro na origem (eixo +X), centradas e apoiadas em y = 0. */
  const KINDS = new Set(['tbReta', 'tbCurva', 'tbLuva', 'tbBuchaArruela', 'tbCaixa', 'tbCondulete', 'tbAbracadeira', 'tbJoelho', 'tbTe', 'tbReducao', 'tbCap', 'tbCaixaDagua', 'tbRegistro', 'tbDescarga', 'tbJoelhoAzul', 'tbLuvaAzul', 'tbTeAzul']);
  function construirAvulsa(kind, c, p = {}) {
    const mb = new K.MeshBuilder(), X = [1, 0, 0], Z = [0, 0, 1], O = [0, 0, 0], s = SEG(c);
    const cAzul = (de) => Object.assign({}, c, { D: de * MM, e: 0.0018, Di: de * MM - 0.0036, hidraulico: true });
    switch (kind) {
      case 'tbReta': {
        const L = p.L || c.barra;
        if (c.flexivel) { const q = Fr.reta([0, 0, 0], X, UP, Math.min(L, 1)); varrerCirculo(mb, 'tb:corrugado', q, c.D / 2, s, { tampas: true, rIn: c.Di / 2 }); }
        else tubo(mb, 'tb:corpo', O, [L, 0, 0], c.D / 2, c.Di / 2, s);
        break;
      }
      case 'tbCurva': { const th = (p.ang || 90) / GRAUS; pecaCurvaEd(mb, c, O, X, [0, 1, 0], raioCurvaEd(c), th); break; }
      case 'tbLuva': pecaLuva(mb, c, O, X); break;
      case 'tbBuchaArruela': pecaBuchaArruela(mb, c, O, X); break;
      case 'tbCaixa': pecaCaixa(mb, c, O, p.forma === 'oct' ? [0, -1, 0] : Z, p.forma); break;
      case 'tbCondulete': {
        const t = p.tipo || 'C', m = Z, a = X, d = { E: [a], C: [a, V.mul(a, -1)], L: [a, [0, 1, 0]], LB: [a, V.mul(m, -1)], LL: [a, V.cross(m, V.mul(a, -1))], LR: [a, V.mul(V.cross(m, V.mul(a, -1)), -1)], T: [a, V.mul(a, -1), [0, 1, 0]], TB: [a, V.mul(a, -1), V.mul(m, -1)], X: [a, V.mul(a, -1), [0, 1, 0], [0, -1, 0]] }[t] || [a];
        pecaCondulete(mb, c, O, d, m); break;
      }
      case 'tbAbracadeira': { tubo(mb, 'tb:corpo', [-0.04, 0, 0], [0.04, 0, 0], c.D / 2, c.Di / 2, s); pecaAbracadeira(mb, c, O, X, [0, -1, 0], c.D / 2 + 0.004, p.tipo || 'D'); break; }
      case 'tbJoelho': { const th = (p.ang || 90) / GRAUS; pecaJoelho(mb, c, O, X, [Math.cos(th), Math.sin(th), 0], c.D, c.D); break; }
      case 'tbTe': pecaTe(mb, c, O, [X, V.mul(X, -1), [0, 1, 0]], [c.D, c.D, c.D]); break;
      case 'tbReducao': { const lst = c.bitolas || [], i = Math.max(0, lst.indexOf(c.medida)), menor = c.bitolaDe ? c.bitolaDe(lst[Math.max(0, i - 1)]) : null; pecaReducao(mb, c, O, X, c.D, menor ? menor.D : c.D * 0.8); break; }
      case 'tbCap': pecaCap(mb, c, O, X); break;
      case 'tbCaixaDagua': pecaCaixaDagua(mb, p.litros || 1000, !!p.tampaAberta); break;
      case 'tbRegistro': pecaRegistro(mb, c, p.tipo || 'gaveta', !!p.fechado); break;
      case 'tbDescarga': pecaDescarga(mb); break;
      case 'tbJoelhoAzul': { const ca = cAzul(p.de || 25); pecaJoelho(mb, ca, O, X, [0, 1, 0], ca.D, ca.D, { mat: 'tb:azul', latao: true }); break; }
      case 'tbLuvaAzul': { const ca = cAzul(p.de || 25), b = bolsa(ca); tubo(mb, 'tb:azul', [-b.Lb, 0, 0], [b.Lb, 0, 0], b.rb, ca.D / 2, s); tubo(mb, 'tb:latao', [0.001, 0, 0], [b.Lb, 0, 0], ca.D / 2 - 0.0005, ca.D * 0.32, s); break; }
      case 'tbTeAzul': { const ca = cAzul(p.de || 25); pecaTe(mb, Object.assign({}, ca), O, [X, V.mul(X, -1), [0, 1, 0]], [ca.D, ca.D, ca.D]); const b = bolsa(ca); tubo(mb, 'tb:latao', [0, ca.D * 0.55, 0], [0, ca.D * 0.55 + b.Lb, 0], ca.D / 2 - 0.0005, ca.D * 0.32, s); recolorir(mb, 'tb:conexao', 'tb:azul'); break; }
      default: tubo(mb, 'tb:corpo', O, [1, 0, 0], c.D / 2, c.Di / 2, s);
    }
    /* [378ª] bocas de cada peça (por onde os canos se ligam e a água passa): o fundo da bolsa, onde a ponta do tubo encosta */
    { const Dm = c.D, L = (n, q) => ({ id: n, p: q[0], n: q[1], de: Math.round((q[2] || Dm) * 1000), rosca: q[3] || null }), th = (p.ang || 90) / GRAUS, b = bolsa(c), T = b.rc * Math.tan(th / 2) + b.Lb * 0.1, nT = Dm * 0.55 + b.Lb * 0.1, NX = [-1, 0, 0], Y = [0, 1, 0]; let Q = null;
      if (kind === 'tbReta') { const Lr = c.flexivel ? Math.min(p.L || c.barra, 1) : p.L || c.barra; Q = [L('a', [O, NX]), L('b', [[Lr, 0, 0], X])]; }
      else if (kind === 'tbJoelho') { const d2 = [Math.cos(th), Math.sin(th), 0]; Q = [L('a', [[-T, 0, 0], NX]), L('b', [V.mul(d2, T), d2])]; }
      else if (kind === 'tbTe') Q = [L('a', [[-nT, 0, 0], NX]), L('b', [[nT, 0, 0], X]), L('c', [[0, nT, 0], Y])];
      else if (kind === 'tbLuva') Q = [L('a', [[-b.Lb * 0.5, 0, 0], NX]), L('b', [[b.Lb * 0.5, 0, 0], X])];
      else if (kind === 'tbReducao') { const lst = c.bitolas || [], i = Math.max(0, lst.indexOf(c.medida)), menor = c.bitolaDe ? c.bitolaDe(lst[Math.max(0, i - 1)]) : null, D2 = menor ? menor.D : c.D * 0.8; Q = [L('a', [[-b.Lb * 0.5, 0, 0], NX]), L('b', [[bolsa(c, D2).Lb * 0.5, 0, 0], X, D2])]; }
      else if (kind === 'tbCap') Q = [L('a', [O, NX])];
      else if (kind === 'tbAbracadeira') Q = [L('a', [[-0.04, 0, 0], NX]), L('b', [[0.04, 0, 0], X])];
      else if (kind === 'tbRegistro') { const m = Math.max(0.06, 2.4 * Dm) / 2; Q = [L('a', [[-m, 0, 0], NX]), L('b', [[m, 0, 0], X])]; }
      else if (kind === 'tbDescarga') Q = [L('a', [[0, 0.03, -0.045], Y, 0.05]), L('b', [[0, -0.03, -0.045], [0, -1, 0], 0.05])];
      else if (/Azul$/.test(kind)) { const ca = cAzul(p.de || 25), ba = bolsa(ca), Ta = ba.rc * Math.tan(Math.PI / 4), n2 = ca.D * 0.55, r = p.rosca || '1/2';
        Q = kind === 'tbJoelhoAzul' ? [L('a', [[-(Ta + ba.Lb * 0.1), 0, 0], NX, ca.D]), L('b', [[0, Ta + ba.Lb, 0], Y, ca.D, r])] : kind === 'tbLuvaAzul' ? [L('a', [[-ba.Lb * 0.5, 0, 0], NX, ca.D]), L('b', [[ba.Lb, 0, 0], X, ca.D, r])] : [L('a', [[-(n2 + ba.Lb * 0.1), 0, 0], NX, ca.D]), L('b', [[n2 + ba.Lb * 0.1, 0, 0], X, ca.D]), L('c', [[0, n2 + ba.Lb, 0], Y, ca.D, r])]; }
      if (Q) mb.portas378 = Q; }
    const cx = kind === 'tbCaixaDagua' ? 0 : (mb.min[0] + mb.max[0]) / 2, cz = kind === 'tbCaixaDagua' ? 0 : (mb.min[2] + mb.max[2]) / 2, y0 = mb.min[1];   // [378ª] a caixa d'água fica centrada no corpo (com a entrada, a saída e a tampa aberta, o meio da caixa envolvente sairia do lugar)
    if (isFinite(cx)) { mb.transformar([1, 0, 0], [0, 1, 0], [0, 0, 1], [-cx, -y0, -cz]); mb._desloc = [-cx, -y0, -cz]; }
    return mb;
  }
  function recolorir(mb, de, para) { if (!mb.baldes[de]) return; const A = mb._balde(para), B = mb.baldes[de], off = A.pos.length / 3; A.pos.push(...B.pos); A.nor.push(...B.nor); A.uv.push(...B.uv); B.idx.forEach((i) => A.idx.push(i + off)); delete mb.baldes[de]; }

  // ═════════════════════════════════════════════ 3) MATERIAIS (THREE) ═════════════════════════════════════════════
  let _texCorrug = null;
  /** Mapa de NORMAIS do corrugado (anéis): canvas 64×4 com a derivada de uma senoide ao longo de U — o relevo "sanfonado" sem custar triângulos. */
  function texCorrugado(THREE) {
    if (_texCorrug) return _texCorrug;
    if (typeof document === 'undefined') return null;
    const w = 64, h = 4, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), img = g.createImageData(w, h);
    for (let x = 0; x < w; x++) {
      const dz = Math.cos(x / w * Math.PI * 2) * 0.85, nx = -dz, nz = 1, l = Math.hypot(nx, nz), r = Math.round((nx / l * 0.5 + 0.5) * 255), b = Math.round((nz / l * 0.5 + 0.5) * 255);
      for (let y = 0; y < h; y++) { const i = (y * w + x) * 4; img.data[i] = r; img.data[i + 1] = 128; img.data[i + 2] = b; img.data[i + 3] = 255; }
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData = { compartilhado: true };
    if ('colorSpace' in t && THREE.NoColorSpace) t.colorSpace = THREE.NoColorSpace;
    _texCorrug = t; return t;
  }
  const PASSO_CORRUG = 0.006;   // passo dos anéis do corrugado (m)
  function materiais(THREE, c, opc = {}) {
    const Base = opc.barato ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
    const mk = (cor, pbr, extra) => { const o = Object.assign({ color: cor, side: THREE.DoubleSide }, opc.barato ? {} : pbr, extra || {}); return new Base(o); };
    const plast = (cor, extra) => mk(cor, { metalness: 0.0, roughness: 0.55 }, extra), met = (cor, extra) => mk(cor, { metalness: 0.6, roughness: 0.38 }, extra);
    const M = {}, cor = c.cor != null ? c.cor : 0x8a8f96, ehMetal = c.material === 'metal';
    M['tb:corpo'] = ehMetal ? met(cor) : plast(cor, { roughness: c.material === 'ppr' ? 0.45 : 0.6 });
    M['tb:luva'] = ehMetal ? met(new THREE.Color(cor).multiplyScalar(0.92)) : plast(new THREE.Color(cor).multiplyScalar(0.85));
    M['tb:conexao'] = plast(new THREE.Color(cor).multiplyScalar(c.material === 'pvc' && c.hidraulico ? 1.08 : 0.9));
    const tc = opc.semFuros ? null : texCorrugado(THREE);
    M['tb:corrugado'] = plast(cor, tc ? { normalMap: tc, normalScale: new THREE.Vector2(1, 1) } : {});
    if (M['tb:corrugado'].normalMap) { M['tb:corrugado'].normalMap = tc.clone(); M['tb:corrugado'].normalMap.repeat.set(1 / PASSO_CORRUG, 1); M['tb:corrugado'].normalMap.needsUpdate = true; M['tb:corrugado'].normalMap.userData = {}; }
    ['tb:corpo', 'tb:luva', 'tb:conexao', 'tb:corrugado'].forEach((k) => { M[k].userData = Object.assign({}, M[k].userData, { ctCorpo: true }); });   // [150ª] corpo
    M['tb:caixa'] = plast(c.subtipo === 'flex-reforcado' ? 0xf08a24 : 0xf2c514);
    M['tb:caixaMetal'] = met(0xb9c0c7);
    M['tb:condMetal'] = met(0xb8bfc6, { roughness: 0.55 }); M['tb:condPvc'] = plast(0x8d939a); M['tb:tampa'] = c.material === 'metal' ? met(0xc5ccd2) : plast(0x9aa0a7);
    M['tb:abrac'] = met(0xa8afb6, { roughness: 0.5 }); M['tb:paraf'] = met(0x8d949b, { roughness: 0.3 }); M['tb:furo'] = plast(0x16181a); M['tb:junta'] = plast(0x232527, { roughness: 0.9 }); M['tb:metal'] = met(0x9aa1a9);
    M['tb:latao'] = met(0xc8a24a, { roughness: 0.3 }); M['tb:bronze'] = met(0xb08d57, { roughness: 0.4 }); M['tb:volante'] = plast(0xb3261e); M['tb:alavanca'] = plast(0xd23b2a);
    M['tb:azul'] = plast(0x2a63c7); M['tb:cromo'] = met(0xe3e6ea, { roughness: 0.15 });
    M['tb:reserv'] = plast(0x2667c9, { roughness: 0.5 }); M['tb:reservTampa'] = plast(0x3c7fe0, { roughness: 0.5 });
    // suportes reaproveitados do sistema de eletrocalhas (vergalhão/chumbador "no ar")
    const base = P.materiaisBase ? P.materiaisBase(THREE, opc) : {}; Object.assign(M, base);
    if (opc.wireframe) Object.values(M).forEach((m) => { m.wireframe = true; if (opc.corWire != null && m.color) m.color.setHex(opc.corWire); });
    return M;
  }

  // ═════════════════════════════════════════════ 4) ROTAS ═════════════════════════════════════════════
  /* ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
   * TuboRoute — BASE comum (eletroduto rígido e hidráulica). Reaproveita da InfrastructureRoute: pontos, updateRoute() (limpeza de GPU com traverse +
   * dispose de geometria e material de TUDO — tubos, conexões, caixas e abraçadeiras), refazerSuportes(), dispose(). Troca: gerarGeometria() e
   * gerarSuportes(). A análise 2D (sem malha) roda os MESMOS construtores com o MeshBuilderNulo.
   *   Pontos: [x, y, z] locais (eixo do tubo). Bitola por trecho: opc.bitolas[i] = bitola do trecho que CHEGA ao ponto i (hidráulica).
   * ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
  class TuboRoute extends RT.InfrastructureRoute {
    constructor(THREE, opc = {}) { super(THREE, opc); if (!(+this.opc.espacamento > 0)) this.opc.espacamento = this.cfg.hidraulico ? 1.2 : 1.0; }

    /** Polilinha limpa + bitola de cada trecho + nós fixos (derivações). */
    _polilinha() {
      const c = this.cfg, bits = this.opc.bitolas || [], fixos = (this.opc.derivacoes || []).map((d) => d.p);
      let pts = this.pontos.map((p, i) => ({ p: p.slice(0, 3), bit: bits[i] || null }));
      // derivações no MEIO de um trecho viram nós fixos (tê/caixa ali)
      fixos.forEach((q) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i].p, b = pts[i + 1].p, d = V.sub(b, a), L = V.len(d); if (L < 1e-6) continue;
          const u = V.mul(d, 1 / L), x = V.dot(V.sub(q, a), u); if (x < 0.03 || x > L - 0.03) continue;
          if (V.dist(V.add(a, V.mul(u, x)), q) > Math.max(0.03, c.D)) continue;
          pts.splice(i + 1, 0, { p: V.add(a, V.mul(u, x)), bit: pts[i + 1].bit, fixo: true }); break;
        }
      });
      pts = pts.filter((q, i) => i === 0 || V.dist(q.p, pts[i - 1].p) > 0.002);
      for (let i = 1; i < pts.length - 1;) {
        const a = V.norm(V.sub(pts[i].p, pts[i - 1].p)), b = V.norm(V.sub(pts[i + 1].p, pts[i].p));
        const mesmaBitola = (pts[i].bit || c.medida) === (pts[i + 1].bit || c.medida);
        if (angEntre(a, b) < 0.5 / GRAUS && mesmaBitola && !pts[i].fixo && !fixos.some((q) => V.dist(q, pts[i].p) < 0.03)) pts.splice(i, 1); else i++;
      }
      const seg = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const k = pts[i + 1].bit || c.medida, bt = c.bitolaDe(k) || { D: c.D, e: c.e, rot: c.rotuloBitola };
        const d = V.norm(V.sub(pts[i + 1].p, pts[i].p));
        seg.push({ i, a: pts[i].p, b: pts[i + 1].p, d, L: V.dist(pts[i].p, pts[i + 1].p), vertical: Math.abs(d[1]) > 0.985, D: bt.D, e: bt.e, bit: k, rotBit: bt.rot, recIni: 0, recFim: 0 });
      }
      return { pts: pts.map((q) => q.p), seg };
    }
    /** Normal da SUPERFÍCIE perto do ponto (dica vinda das paredes do mapa / da mira do 3D), ou null. */
    _normalEm(p) { let m = null, md = 0.25; (this.opc.normaisNos || []).forEach((h) => { const d = Math.hypot(h.p[0] - p[0], h.p[2] - p[2]) + Math.abs((h.p[1] || p[1]) - p[1]) * 0.2; if (d < md) { md = d; m = h.n; } }); return m; }
    /** Modo de cada ponta (pedido 149ª: ponta inicial e final independentes — ex.: saída da caixa d'água livre e ponto de consumo no fim). */
    _pontaModo(fim, padrao) { const o = this.opc; return (fim ? o.pontaFim : o.pontaInicio) || o.pontas || padrao; }
    _extrasEm(p) { const out = []; (this.opc.derivacoes || []).forEach((d) => { if (V.dist(d.p, p) < 0.05) out.push(...d.dirs); }); return out; }

    /** Trechos retos → barras comerciais + emendas (luvas) + abraçadeiras (posições). `desenhar(a, b, D, e)` faz o tubo de cada barra. */
    _barras(mb, s, ini, fim, rel, trechos, desenhar) {
      const c = this.cfg, L = s.L - ini - fim; if (L <= 1e-4) return;
      const p0 = V.add(s.a, V.mul(s.d, ini)), nb = Math.max(1, Math.ceil(L / c.barra - 1e-6));
      for (let b = 0; b < nb; b++) {
        const x0 = b * c.barra, Lb = Math.min(c.barra, L - x0), a = V.add(p0, V.mul(s.d, x0));
        desenhar(a, V.add(a, V.mul(s.d, Lb)), s);
        rel.barras.push({ L: Lb, cortada: Lb < c.barra - 1e-3, bit: s.rotBit });
        if (b > 0) { pecaLuva(mb, Object.assign({}, c, { D: s.D, e: s.e }), a, s.d, s.D); rel.emendas++; this._p2d.push({ k: 'luva', a: V.sub(a, V.mul(s.d, 0.02)), b: V.add(a, V.mul(s.d, 0.02)), D: s.D * 1.25 }); }
      }
      rel.comprimento += L;
      trechos.push({ p: p0, t: s.d, n: s.vertical ? V.perp([1, 0, 0], s.d) : UP, L, vertical: s.vertical, seg: s.i, D: s.D, familia: c.familia });
    }

    gerarSuportes(ambiente) {
      const mb = new K.MeshBuilder(), lista = [], c = this.cfg, o = this.opc;
      if (o.suportes !== false && o.fixacao !== 'nenhuma' && o.instalacao !== 'embutido' && this._trechos) {
        RT.SupportPlanner.posicoes(this._trechos, { espacamento: +o.espacamento || (c.hidraulico ? 1.2 : 1.0), margem: 0.15 }).forEach((sp) => {
          const esc = this._escolherApoio(sp, ambiente || o.ambiente);
          this._construirApoio(mb, sp, esc);
          lista.push({ p: sp.p, t: sp.t, vertical: sp.vertical, ...esc });
        });
      }
      this.suportes = lista; this.mbSuportes = mb;
      if (this.relatorio) { const cont = {}; lista.forEach((x) => { cont[x.tipo] = (cont[x.tipo] || 0) + 1; }); this.relatorio.suportes = cont; }
      return mb;
    }
    /** Abraçadeira na superfície mais próxima (≤ 8 cm da parede do tubo); senão suspensa no teto/viga (vergalhão); senão "no ar". */
    _escolherApoio(sp, amb) {
      const D = sp.trecho && sp.trecho.D ? sp.trecho.D : this.cfg.D, o = this.opc, pref = o.abracadeira || (this.cfg.eletrico ? 'cunha' : 'D');
      const dirs = sp.vertical ? [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] : [[0, 1, 0], [0, -1, 0], V.perp([sp.t[2], 0, -sp.t[0]], sp.t), V.perp([-sp.t[2], 0, sp.t[0]], sp.t)];
      let melhor = null;
      if (o.fixacao !== 'andar' && amb && amb.raycast) dirs.forEach((d) => {
        const h = amb.raycast(V.sub(sp.p, V.mul(d, 0.01)), d, D / 2 + 0.09, ['parede', 'pilar', 'viga', 'teto', 'laje', 'piso']);
        if (h && (!melhor || h.dist < melhor.dist)) melhor = { dist: Math.max(D / 2 + 0.001, h.dist - 0.01), dir: d, sup: h.tipo };
      });
      if (melhor) return { tipo: 'abracadeira', forma: pref, para: melhor.dir, dist: melhor.dist, sup: melhor.sup };
      if (!sp.vertical) {
        if (o.fixacao === 'andar' || !amb || !amb.raycast) { const a = amb && amb.andar ? amb.andar(sp.p[1]) : null; if (a && a.tetoY > sp.p[1] + D) return { tipo: 'suspensao', alvoY: a.tetoY, sup: 'andar', forma: pref }; return { tipo: 'noAr' }; }
        const h = amb.raycast(sp.p, UP, 8, ['teto', 'viga', 'laje']);
        if (h) return { tipo: 'suspensao', alvoY: h.ponto[1], sup: h.tipo, forma: pref };
      }
      return { tipo: 'noAr' };
    }
    _construirApoio(mb, sp, esc) {
      const c = Object.assign({}, this.cfg, { D: sp.trecho && sp.trecho.D ? sp.trecho.D : this.cfg.D });
      if (esc.tipo === 'abracadeira') { pecaAbracadeira(mb, c, sp.p, sp.t, esc.para, esc.dist, esc.forma === 'U' || esc.forma === 'cunha' ? esc.forma : 'D'); return; }
      if (esc.tipo === 'suspensao') {   // vergalhão do teto até uma abraçadeira tipo D (tirante)
        const topo = V.add(sp.p, [0, c.D / 2 + 0.012, 0]);
        P.vergalhao(mb, topo, [sp.p[0], esc.alvoY, sp.p[2]], 0.0032, [V.add(topo, [0, 0.01, 0])]);
        P.chumbador(mb, [sp.p[0], esc.alvoY, sp.p[2]], [0, 1, 0], false);
        pecaAbracadeira(mb, c, sp.p, sp.t, UP, c.D / 2 + 0.012, 'D');
        return;
      }
      // "no ar": abraçadeira sem ancoragem + marcador âmbar
      pecaAbracadeira(mb, c, sp.p, sp.t, UP, c.D / 2 + 0.01, 'D');
      P.chumbador(mb, V.add(sp.p, [0, c.D / 2 + 0.012, 0]), [0, 1, 0], true);
    }
  }

  /* ───────────────────────────────────────────────── ELETRODUTO ─────────────────────────────────────────────────
   * RÍGIDO (conexões secas):
   *   • cada nó lê a mudança VETORIAL de direção θ = acos(d_in·d_out). θ ≈ 90° ou ≈ 45° (± 8°) e trechos com espaço para a curva → "Curva 90°/45° para
   *     eletroduto" pré-fabricada (raio longo R = k·DE; tangentes T = R·tan(θ/2)) com LUVA em cada ponta;
   *   • qualquer outro ângulo, trecho curto demais, derivação de outra rota ou a opção "caixas" → CAIXA DE PASSAGEM (embutido: 4×2/4×4 na parede,
   *     octogonal no teto) ou CONDULETE (aparente: C, E, L, LB, LL, LR, T, TB, X pelo nº/direção das vias);
   *   • barras de 3 m com LUVA em cada emenda; pontas em caixa/condulete (opção).
   * FLEXÍVEL CORRUGADO (sem conexões de 90°): os pontos clicados são SUAVIZADOS por uma Catmull-Rom centrípeta (THREE.CatmullRomCurve3 no 3D; a mesma
   *   fórmula em JS puro para o 2D e os apoios) e a malha é uma THREE.TubeGeometry com o mapa de normais sanfonado. Caixas nas pontas (opção).
   * ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
  class ConduitRoute extends TuboRoute {
    gerarGeometria() {
      const c = this.cfg, mb = this.opc.semMalha ? new K.MeshBuilderNulo() : new K.MeshBuilder(), rel = { barras: [], conexoes: [], emendas: 0, terminais: 0, avisos: [], comprimento: 0, caixas: [] };
      this._p2d = []; this._trechos = []; this.mbCalha = mb; this.relatorio = rel; this._curva = null;
      const { pts, seg } = this._polilinha(); this._analise = { pts, segmentos: seg, nos: [] };
      if (!seg.length) return mb;
      const tetoY = this.opc.tetoY != null ? this.opc.tetoY : 2.4;
      // superfície (normal da tampa/frente) de cada nó: dica do mapa/mira; perto do teto → para baixo; senão para cima (aparente) / horizontal (embutido)
      const normalNo = (p, dirs) => this._normalEm(p) || (p[1] > tetoY - 0.35 ? [0, -1, 0] : (this.opc.instalacao === 'embutido' ? V.norm(V.perp([1, 0, 0.3], dirs[0] || [1, 0, 0])) : UP));
      const caixaNo = (p, dirs) => {
        const m = normalNo(p, dirs);
        if (this.opc.instalacao === 'embutido') {
          const forma = m[1] < -0.7 || p[1] > tetoY - 0.35 ? 'oct' : (dirs.length > 2 || c.D > 0.027 ? '4x4' : '4x2');
          const alc = pecaCaixa(mb, c, p, m, forma); rel.caixas.push(forma === 'oct' ? 'Caixa octogonal 4×4"' : 'Caixa ' + forma.replace('x', '×') + '"');
          rel.conexoes.push({ rotulo: rel.caixas[rel.caixas.length - 1], ponto: p, tipo: 'caixa' });
          this._p2d.push({ k: 'caixa', p, forma, m });
          dirs.forEach((d) => { const r = alc(d); pecaBuchaArruela(mb, c, V.add(p, V.mul(d, r)), d); });
          return (d) => alc(d) + 0.004;
        }
        const cd = pecaCondulete(mb, c, p, dirs, m); rel.caixas.push('Condulete tipo ' + cd.tipo); rel.conexoes.push({ rotulo: 'Condulete tipo ' + cd.tipo, ponto: p, tipo: 'condulete' });
        this._p2d.push({ k: 'condulete', p, dirs, tipo: cd.tipo, D: c.D });
        return cd.alcance;
      };

      if (c.flexivel) return this._gerarFlexivel(mb, pts, seg, rel, caixaNo);

      // nós
      const nos = [];
      for (let i = 1; i < pts.length - 1; i++) {
        const din = seg[i - 1].d, dout = seg[i].d, th = angEntre(din, dout), g = th * GRAUS, extras = this._extrasEm(pts[i]);
        const padrao = Math.abs(g - 90) < 8 ? 90 : Math.abs(g - 45) < 8 ? 45 : null;
        const R = raioCurvaEd(c), T = R * Math.tan(th / 2);
        const cabe = seg[i - 1].L - (i > 1 ? (nos[i - 2] && nos[i - 2].recOut) || 0 : 0) > T + 0.05 && seg[i].L > T + 0.05;
        const modo = this.opc.mudancas || 'auto';
        if (!extras.length && th > 0.5 / GRAUS && modo !== 'caixas' && padrao && cabe) nos.push({ tipo: 'curva', i, p: pts[i], din, dout, th, R: R, T, recIn: T, recOut: T, rotulo: 'Curva ' + padrao + '° para eletroduto' + (Math.abs(g - padrao) > 1 ? ' (≈' + g.toFixed(0) + '°)' : '') });
        else nos.push({ tipo: 'caixa', i, p: pts[i], din, dout, th, extras, rotulo: '' });
      }
      // geometria
      this._analise.nos = nos;
      const desenhar = (a, b, s) => { tubo(mb, 'tb:corpo', a, b, s.D / 2, (s.D - 2 * s.e) / 2, SEG(c)); this._p2d.push({ k: 'tubo', a, b, D: s.D }); };
      const alcancePonta = [];
      // caixas (nós e pontas) primeiro: definem os recuos
      nos.forEach((no) => {
        if (no.tipo !== 'caixa') return;
        const dirs = [V.mul(no.din, -1), no.dout].concat(no.extras || []), alc = caixaNo(no.p, dirs);
        no.recIn = alc(V.mul(no.din, -1)); no.recOut = alc(no.dout); no.rotulo = rel.caixas[rel.caixas.length - 1];
      });
      [[0, seg[0].d, 'inicio'], [pts.length - 1, V.mul(seg[seg.length - 1].d, -1), 'fim']].forEach(([i, dIn, q]) => {
        const ligado = q === 'inicio' ? this.opc.inicioLigado : this.opc.fimLigado;
        if (ligado || this._pontaModo(q === 'fim', 'caixa') !== 'caixa') { alcancePonta.push(0); return; }
        const alc = caixaNo(pts[i], [dIn].concat(this._extrasEm(pts[i]))); alcancePonta.push(alc(dIn)); rel.terminais++;
      });
      seg.forEach((s, j) => {
        let ini = j > 0 ? nos[j - 1].recOut : alcancePonta[0] + (+this.opc.recuoInicio || 0), fim = j < nos.length ? nos[j].recIn : alcancePonta[1] + (+this.opc.recuoFim || 0);
        if (s.L - ini - fim < 0.01) { rel.avisos.push(`Trecho ${j + 1} curto (${s.L.toFixed(2)} m) para as conexões.`); const f = Math.max(0, s.L - 0.01) / Math.max(1e-6, ini + fim); ini *= f; fim *= f; }
        this._barras(mb, s, ini, fim, rel, this._trechos, desenhar);
        if (j < nos.length && nos[j].tipo === 'curva') {
          const no = nos[j], pA = V.sub(no.p, V.mul(no.din, no.T)), eixo = V.norm(V.cross(no.din, no.dout));
          const q = pecaCurvaEd(mb, c, pA, no.din, eixo, no.R, no.th);
          this._p2d.push({ k: 'curva', pts: q.map((f) => f.p), D: c.D }); rel.emendas += 2;
        }
        if (j < nos.length && nos[j].tipo === 'curva') rel.conexoes.push({ rotulo: nos[j].rotulo, ponto: nos[j].p, tipo: 'curva' });   // caixas/conduletes já entraram em caixaNo
      });
      return mb;
    }

    /** FLEXÍVEL CORRUGADO: suavização contínua (Catmull-Rom centrípeta) — sem conexões secas. */
    _gerarFlexivel(mb, pts, seg, rel, caixaNo) {
      const c = this.cfg, P2 = pts.map((p) => p.slice());
      // pontas em caixa: a curva começa/termina na face da caixa
      [[0, 1, 'inicio'], [P2.length - 1, P2.length - 2, 'fim']].forEach(([i, j, q]) => {
        const d = V.norm(V.sub(P2[j], P2[i])), ligado = q === 'inicio' ? this.opc.inicioLigado : this.opc.fimLigado;
        let rec = +(q === 'inicio' ? this.opc.recuoInicio : this.opc.recuoFim) || 0;
        if (!ligado && this._pontaModo(q === 'fim', 'caixa') === 'caixa') { const alc = caixaNo(pts[i], [d]); rec += alc(d); rel.terminais++; }
        if (rec > 0) P2[i] = V.add(P2[i], V.mul(d, Math.min(rec, V.dist(P2[i], P2[j]) * 0.45)));
      });
      // nós com derivação de outra rota: caixa no ponto (a curva passa por ela)
      pts.forEach((p, i) => { const ex = this._extrasEm(p); if (ex.length && i > 0 && i < pts.length - 1) caixaNo(p, [V.norm(V.sub(pts[i - 1], p)), V.norm(V.sub(pts[i + 1], p))].concat(ex)); });
      const curva = catmullRomCentripeta(P2, 10);
      this._curva = { pontos: P2, amostras: curva };
      if (P._grav && P._grav.lista && P._grav.prof === 0) P._grav.lista.push({ f: 'tb.flexivel', a: [c, curva] });
      let L = 0; for (let i = 1; i < curva.length; i++) L += V.dist(curva[i - 1], curva[i]);
      rel.comprimento = L; rel.barras.push({ L, cortada: false, bit: c.rotuloBitola, rolo: true });
      this._p2d.push({ k: 'curva', pts: curva, D: c.D, flex: true });
      // trechos para as abraçadeiras (se aparente): a curva amostrada vira trechos retos curtos
      for (let i = 0; i < curva.length - 1; i++) { const a = curva[i], b = curva[i + 1], d = V.sub(b, a), l = V.len(d); if (l < 1e-5) continue; const t = V.mul(d, 1 / l); this._trechos.push({ p: a, t, n: Math.abs(t[1]) > 0.985 ? [1, 0, 0] : UP, L: l, vertical: Math.abs(t[1]) > 0.985, seg: i, D: c.D, familia: c.familia }); }
      // emenda dos trechos curtos para os apoios: junta trechos quase colineares (as posições ficam a cada ~espaçamento ao longo da curva)
      this._trechos = juntarTrechos(this._trechos);
      return mb;
    }
    _montar() {
      super._montar();
      if (!this._curva || !this.THREE || this.opc.semMalha) return;
      // THREE.CatmullRomCurve3 (centrípeta) + THREE.TubeGeometry: o corrugado é contínuo; o relevo vem do mapa de normais (repetido pelo comprimento)
      const THREE = this.THREE, c = this.cfg, pts = this._curva.pontos.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      if (pts.length < 2) return;
      const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = curva.getLength();
      const geo = new THREE.TubeGeometry(curva, Math.max(8, Math.ceil(L / (c.lowpoly ? 0.08 : 0.03))), c.D / 2, c.lowpoly ? 8 : 14, false);
      const base = this._materiais()['tb:corrugado'], mat = base.clone();
      if (base.normalMap) { mat.normalMap = base.normalMap.clone(); mat.normalMap.repeat.set(L / PASSO_CORRUG, 1); mat.normalMap.needsUpdate = true; mat.normalMap.userData = { daRota: true }; }
      mat.userData = Object.assign({}, mat.userData, { daRota: true });
      const mesh = new THREE.Mesh(geo, mat); mesh.name = 'ct:corrugado'; mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.ctRota = true;
      this.group.add(mesh);
    }
    _limparGPU() {
      // a textura de normais clonada por rota (repetição = comprimento) também sai da GPU
      // (e o material clonado do corrugado é sempre da rota — mesmo quando os demais são compartilhados, como no fantasma)
      if (this.group) this.group.traverse((o) => {
        if (!o.isMesh || !o.material || !o.material.userData || !o.material.userData.daRota) return;
        if (o.material.normalMap && o.material.normalMap.userData && o.material.normalMap.userData.daRota) o.material.normalMap.dispose();
        o.material.dispose();
      });
      super._limparGPU();
    }
  }

  /* ───────────────────────────────────────────────── HIDRÁULICA ─────────────────────────────────────────────────
   * HydraulicRoute: em cada nó a mudança vetorial de direção decide a conexão REAL do material ativo:
   *   θ ≈ 90° → "Joelho 90°";  θ ≈ 45° → "Joelho 45°";  outro ângulo → joelho com aviso (fora do padrão);
   *   θ ≈ 0 com BITOLA DIFERENTE → "Bucha de redução" (curta se as bitolas são vizinhas, longa se não) — a bitola ativa do cabeçalho é gravada em cada
   *   ponto clicado, então trocar a bitola no meio do desenho (ex.: prumada de 50 mm → ramal de 25 mm) cria a redução sozinha;
   *   curva + troca de bitola → joelho da bitola maior + bucha na boca menor.  Derivação de outra rota → TÊ (bolsas nas 3/4 direções).
   * Orientação das conexões: a rotação de cada peça vem dos próprios vetores (base ortonormal t, k = t_in × t_out) — o equivalente ao THREE.Quaternion
   *   setFromUnitVectors(Y, eixo) usado num modelo pronto, só que aplicado direto aos vértices gerados (sem matriz extra por peça).
   * BARRIGA (opcional): entre dois apoios o tubo horizontal desce f = k·L² no meio (parábola) — L = vão entre abraçadeiras; k pelo nível escolhido.
   * ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
  const BARRIGA = { 0: 0, leve: 0.004, media: 0.012, acentuada: 0.03 };
  class HydraulicRoute extends TuboRoute {
    gerarGeometria() {
      const c = this.cfg, mb = this.opc.semMalha ? new K.MeshBuilderNulo() : new K.MeshBuilder(), rel = { barras: [], conexoes: [], emendas: 0, terminais: 0, avisos: [], comprimento: 0, caixas: [] };
      this._p2d = []; this._trechos = []; this.mbCalha = mb; this.relatorio = rel;
      const { pts, seg } = this._polilinha(); this._analise = { pts, segmentos: seg, nos: [] };
      if (!seg.length) return mb;
      const nos = [], cB = (s) => Object.assign({}, c, { D: s.D, e: s.e });
      for (let i = 1; i < pts.length - 1; i++) {
        const sIn = seg[i - 1], sOut = seg[i], th = angEntre(sIn.d, sOut.d), g = th * GRAUS, extras = this._extrasEm(pts[i]);
        if (extras.length) {
          const dirs = [V.mul(sIn.d, -1), sOut.d].concat(extras), Ds = [sIn.D, sOut.D].concat(extras.map(() => (this.opc.derivacoes.find((d) => V.dist(d.p, pts[i]) < 0.05) || {}).Db || sOut.D));
          const rec = pecaTe(mb, cB(sIn), pts[i], dirs, Ds);
          const Dmin = Math.min(...Ds.slice(2)), reduz = Dmin < Math.max(sIn.D, sOut.D) - 1e-4, bitDe = (D) => (c.bitolas.find((k) => Math.abs(c.bitolaDe(k).D - D) < 1e-4) || '');
          nos.push({ tipo: 'te', recIn: rec[0], recOut: rec[1], rotulo: (dirs.length > 3 ? 'Cruzeta' : reduz ? 'Tê de redução 90°' : 'Tê 90°') + ' ' + sIn.bit + (sOut.bit !== sIn.bit ? '×' + sOut.bit : '') + (reduz ? ' × ' + bitDe(Dmin) : '') });
          this._p2d.push({ k: 'no', p: pts[i], r: bolsa(c, Math.max(...Ds)).rb, dirs, alc: rec });
          continue;
        }
        if (g < 2) {   // colinear: só a redução
          const r = pecaReducao(mb, cB(sIn), pts[i], sOut.d, sIn.D, sOut.D), bi = c.bitolas.indexOf(sIn.bit), bo = c.bitolas.indexOf(sOut.bit);
          nos.push({ tipo: 'reducao', recIn: r.recIn, recOut: r.recOut, rotulo: 'Bucha de redução ' + (Math.abs(bi - bo) > 1 ? 'longa ' : 'curta ') + sIn.bit + ' × ' + sOut.bit + (c.F.id === 'agua-fria' ? ' mm' : '') });
          this._p2d.push({ k: 'luva', a: V.sub(pts[i], V.mul(sIn.d, 0.025)), b: V.add(pts[i], V.mul(sOut.d, 0.025)), D: Math.max(sIn.D, sOut.D) * 1.25 });
          continue;
        }
        const padrao = Math.abs(g - 90) < 6 ? 90 : Math.abs(g - 45) < 6 ? 45 : null;
        if (!padrao) rel.avisos.push(`Nó ${i + 1}: ângulo de ${g.toFixed(0)}° — joelhos comerciais são de 90° e 45°.`);
        const j = pecaJoelho(mb, cB(sIn), pts[i], sIn.d, sOut.d, sIn.D, sOut.D);
        nos.push({ tipo: 'joelho', recIn: j.recIn, recOut: j.recOut, rotulo: 'Joelho ' + (padrao || g.toFixed(0)) + '° ' + sIn.bit + (sOut.bit !== sIn.bit ? ' + bucha ' + sIn.bit + '×' + sOut.bit : '') + (padrao ? '' : ' — sob medida') });
        this._p2d.push({ k: 'joelho', p: pts[i], din: sIn.d, dout: sOut.d, r: bolsa(c, Math.max(sIn.D, sOut.D)).rb, alcIn: j.alcanceIn, alcOut: j.alcanceOut });
      }
      this._analise.nos = nos;
      // pontas: cap, ponto de consumo (joelho azul com bucha de latão) ou livre
      const alcP = [0, 0];
      [[0, V.mul(seg[0].d, -1), 0], [pts.length - 1, seg[seg.length - 1].d, 1]].forEach(([i, dOut, q]) => {
        const ligado = q ? this.opc.fimLigado : this.opc.inicioLigado, s = q ? seg[seg.length - 1] : seg[0];
        const pontaModo = this._pontaModo(!!q, 'cap');
        if (ligado || pontaModo === 'livre') return;
        if (pontaModo === 'consumo' && s.D > 0.0255) rel.avisos.push(`Ponta ${q ? 'final' : 'inicial'} (${s.bit}): conexão azul com bucha de latão só existe em 20 e 25 mm — usado cap.`);
        if (pontaModo === 'consumo' && s.D <= 0.0255) {
          const m = this._normalEm(pts[i]) || UP, saida = V.norm(Math.abs(V.dot(m, dOut)) > 0.9 ? V.perp(UP, dOut, [0, 0, 1]) : V.perp(m, dOut));
          const ca = Object.assign({}, cB(s), { e: 0.0018 }), j = pecaJoelho(mb, ca, pts[i], dOut, saida, s.D, s.D, { mat: 'tb:azul', latao: true });
          alcP[q] = j.recIn; rel.conexoes.push({ rotulo: 'Joelho azul 90° com bucha de latão ' + s.bit + ' × ' + (s.D <= 0.0255 ? '½"' : '¾"') + ' (ponto de consumo)', ponto: pts[i], tipo: 'consumo' });
          this._p2d.push({ k: 'joelho', p: pts[i], din: dOut, dout: saida, r: bolsa(c, s.D).rb, alcIn: j.alcanceIn, alcOut: j.alcanceOut, azul: true });
        } else {
          pecaCap(mb, cB(s), V.sub(pts[i], V.mul(dOut, bolsa(c, s.D).Lb * 0.1)), dOut); alcP[q] = bolsa(c, s.D).Lb * 0.1;
          rel.conexoes.push({ rotulo: 'Cap ' + s.bit, ponto: pts[i], tipo: 'cap' });
          this._p2d.push({ k: 'luva', a: pts[i], b: V.add(pts[i], V.mul(dOut, bolsa(c, s.D).Lb)), D: s.D * 1.25 });
        }
        rel.terminais++;
      });
      // tubos: barras + luvas; com "barriga", cada vão entre apoios horizontal desce em parábola
      const k = BARRIGA[this.opc.barriga] || 0;
      seg.forEach((s, j) => {
        const ini = (j > 0 ? nos[j - 1].recOut : alcP[0] + (+this.opc.recuoInicio || 0)), fim = (j < nos.length ? nos[j].recIn : alcP[1] + (+this.opc.recuoFim || 0));
        const desenhar = (a, b, sg) => {
          const rIn = (sg.D - 2 * sg.e) / 2;
          if (!k || sg.vertical || Math.abs(sg.d[1]) > 0.2) { tubo(mb, 'tb:corpo', a, b, sg.D / 2, rIn, SEG(c)); this._p2d.push({ k: 'tubo', a, b, D: sg.D }); return; }
          // vãos entre apoios dentro desta barra: as posições dos apoios saem do mesmo SupportPlanner (o apoio fica no ponto sem flecha)
          const quadros = flechaEntre(a, b, sg, this._apoiosNoTrecho(sg, j), k);
          varrerCirculo(mb, 'tb:corpo', quadros, sg.D / 2, SEG(c), { tampas: true, rIn });
          varrerCirculo(mb, 'tb:corpo', quadros, rIn, SEG(c));
          this._p2d.push({ k: 'tubo', a, b, D: sg.D });
        };
        this._barras(mb, s, ini, fim, rel, this._trechos, desenhar);
      });
      nos.forEach((no) => rel.conexoes.push({ rotulo: no.rotulo, tipo: no.tipo }));
      return mb;
    }
    /** Posições (ao longo do eixo do segmento j, a partir de s.a) dos apoios — as mesmas que gerarSuportes vai usar. */
    _apoiosNoTrecho(s, j) {
      if (!this._apoiosCache) this._apoiosCache = {};
      return this._apoiosCache[j] || [];
    }
  }
  /** Barriga: amostra a barra [a, b] em pedaços e desce cada vão entre apoios (x = posições ao longo de s.d) numa parábola f = k·L². */
  function flechaEntre(a, b, s, apoios, k) {
    const L = V.dist(a, b), x0 = V.dot(V.sub(a, s.a), s.d), cortes = [x0].concat(apoios.filter((x) => x > x0 + 0.01 && x < x0 + L - 0.01)).concat([x0 + L]);
    const fora = (x) => { for (let i = 0; i < cortes.length - 1; i++) if (x >= cortes[i] - 1e-6 && x <= cortes[i + 1] + 1e-6) { const vao = cortes[i + 1] - cortes[i], u = (x - cortes[i]) / Math.max(1e-6, vao); return -4 * k * vao * vao * u * (1 - u); } return 0; };
    const N = Math.max(4, Math.ceil(L / 0.08)), out = [];
    for (let i = 0; i <= N; i++) {
      const x = x0 + L * i / N, p = V.add(V.add(s.a, V.mul(s.d, x)), [0, fora(x), 0]), x2 = x + 0.01, p2 = V.add(V.add(s.a, V.mul(s.d, x2)), [0, fora(x2), 0]);
      const t = V.norm(V.sub(p2, p)); out.push({ p, t, n: V.perp(UP, t) });
    }
    return out;
  }
  function juntarTrechos(trs) {
    const out = [];
    trs.forEach((t) => { const u = out[out.length - 1]; if (u && V.dot(u.t, t.t) > 0.995 && V.dist(V.add(u.p, V.mul(u.t, u.L)), t.p) < 1e-3) { const fim = V.add(t.p, V.mul(t.t, t.L)); u.L = V.dist(u.p, fim); u.t = V.norm(V.sub(fim, u.p)); } else out.push(Object.assign({}, t)); });
    return out;
  }
  /** Catmull-Rom CENTRÍPETA (α = 0,5) — a mesma de THREE.CatmullRomCurve3(…, 'centripetal'), em JS puro (2D, apoios, análise). */
  function catmullRomCentripeta(P0, porTrecho) {
    if (P0.length < 2) return P0.slice();
    const P = [V.sub(V.mul(P0[0], 2), P0[1])].concat(P0, [V.sub(V.mul(P0[P0.length - 1], 2), P0[P0.length - 2])]), out = [];
    const tj = (ti, a, b) => ti + Math.pow(Math.max(1e-9, V.dist(a, b)), 0.5);
    for (let i = 1; i < P.length - 2; i++) {
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 2 - 1 + 0], p3 = P[i + 2];
      const t0 = 0, t1 = tj(t0, p0, p1), t2 = tj(t1, p1, p2), t3 = tj(t2, p2, p3), N = Math.max(2, Math.ceil(porTrecho * Math.min(4, V.dist(p1, p2) / 0.3 + 1)));
      for (let k = (i === 1 ? 0 : 1); k <= N; k++) {
        const t = t1 + (t2 - t1) * k / N;
        const A1 = V.add(V.mul(p0, (t1 - t) / (t1 - t0)), V.mul(p1, (t - t0) / (t1 - t0))), A2 = V.add(V.mul(p1, (t2 - t) / (t2 - t1)), V.mul(p2, (t - t1) / (t2 - t1))), A3 = V.add(V.mul(p2, (t3 - t) / (t3 - t2)), V.mul(p3, (t - t2) / (t3 - t2)));
        const B1 = V.add(V.mul(A1, (t2 - t) / (t2 - t0)), V.mul(A2, (t - t0) / (t2 - t0))), B2 = V.add(V.mul(A2, (t3 - t) / (t3 - t1)), V.mul(A3, (t - t1) / (t3 - t1)));
        out.push(V.add(V.mul(B1, (t2 - t) / (t2 - t1)), V.mul(B2, (t - t1) / (t2 - t1))));
      }
    }
    return out;
  }

  // HydraulicRoute: os apoios precisam existir ANTES da geometria (a barriga é zero em cima de cada abraçadeira) → pré-cálculo das posições
  const _gerarHid = HydraulicRoute.prototype.gerarGeometria;
  HydraulicRoute.prototype.gerarGeometria = function () {
    this._apoiosCache = {};
    if (BARRIGA[this.opc.barriga]) {
      // 1ª passada SEM malha só para conhecer os trechos retos → posições dos apoios por segmento
      const semMalha = this.opc.semMalha; this.opc.semMalha = true; const bar = this.opc.barriga; this.opc.barriga = 0;
      _gerarHid.call(this);
      this.opc.semMalha = semMalha; this.opc.barriga = bar;
      const pos = RT.SupportPlanner.posicoes(this._trechos, { espacamento: +this.opc.espacamento || 1.2, margem: 0.15 });
      const segs = this._analise.segmentos;
      pos.forEach((sp) => { const s = segs.find((q) => q.i === sp.trecho.seg); if (!s) return; const j = segs.indexOf(s); (this._apoiosCache[j] = this._apoiosCache[j] || []).push(V.dot(V.sub(sp.p, s.a), s.d)); });
      const cache = this._apoiosCache; const r = _gerarHid.call(this); this._apoiosCache = cache; return r;
    }
    return _gerarHid.call(this);
  };

  /** Fábrica: a classe certa pela família (usada por ct-types e pelo fantasma de ct-draw). */
  function criarRota(THREE, opc) {
    const fam = opc && opc.calha && opc.calha.familia;
    if (fam === 'eletroduto') return new ConduitRoute(THREE, opc);
    if (fam === 'agua-fria' || fam === 'agua-quente') return new HydraulicRoute(THREE, opc);
    return new RT.InfrastructureRoute(THREE, opc);
  }

  // ═════════════════════════════════════════════ 5) 2D ═════════════════════════════════════════════
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  function escurece(n, f) { const r = ((n >> 16) & 255) * f, g = ((n >> 8) & 255) * f, b = (n & 255) * f; return `rgb(${r | 0},${g | 0},${b | 0})`; }
  /** Desenho 2D da rota de tubo (ctx no centro do objeto, girado; z = px/m): os tubos são TRAÇOS com a largura real (DE), conexões mais grossas. */
  function desenharRota2D(ctx, A, z, opc = {}) {
    const c = A.cfg, S = (p) => [p[0] * z, p[2] * z], cor = opc.stroke ? null : c.cor, borda = opc.stroke || escurece(c.cor, 0.55), corpo = opc.fill || hex(c.cor);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // [150ª rodada] PROPORCIONAL ao zoom (pedido: "ao afastar o zoom, seus desenhos acabam por não ficar proporcionais ao restante do cenário"):
    //   a largura do traço é o DIÂMETRO real × zoom (sem mínimo de 1–1,6 px que os deixava gordos de longe); a borda é ~18% mais larga.
    const traco = (pts, D, cor1, cor2) => { if (pts.length < 2) return; const w = D * z; ctx.beginPath(); pts.forEach((p, i) => { const q = S(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); if (w >= 1.2) { ctx.strokeStyle = cor2; ctx.lineWidth = w * 1.18 + 0.4; ctx.stroke(); } ctx.strokeStyle = w >= 1.2 ? cor1 : cor2; ctx.lineWidth = Math.max(0.25, w); ctx.stroke(); };
    (A.p2d || []).forEach((q) => {
      if (q.k === 'tubo') traco([q.a, q.b], q.D, corpo, borda);
      else if (q.k === 'curva') traco(q.pts, q.D, corpo, borda);
    });
    (A.p2d || []).forEach((q) => {
      if (q.k === 'luva') traco([q.a, q.b], q.D, escurece(c.cor, 0.8), borda);
      else if (q.k === 'joelho') { traco([V.sub(q.p, V.mul(q.din, q.alcIn)), q.p, V.add(q.p, V.mul(q.dout, q.alcOut))], q.r * 2, q.azul ? '#2a63c7' : escurece(c.cor, 0.85), borda); }
      else if (q.k === 'no') { q.dirs.forEach((d, i) => traco([q.p, V.add(q.p, V.mul(d, q.alc[i] || 0.03))], q.r * 2, escurece(c.cor, 0.85), borda)); }
      else if (q.k === 'caixa' || q.k === 'condulete') {
        const p = S(q.p), h = q.k === 'caixa' ? (q.forma === '4x2' ? [0.0254, 0.0508] : [0.0508, 0.0508]) : [Math.max(0.045, 1.1 * q.D + 0.025), q.D / 2 + 0.014];
        ctx.save(); ctx.translate(p[0], p[1]);
        if (q.k === 'condulete' && q.dirs && q.dirs[0]) ctx.rotate(Math.atan2(q.dirs[0][2], q.dirs[0][0]));
        ctx.beginPath();
        if (q.forma === 'oct') { for (let i = 0; i < 8; i++) { const g = (i + 0.5) / 8 * Math.PI * 2; const x = Math.cos(g) * 0.0508 * z, y = Math.sin(g) * 0.0508 * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); }
        else ctx.rect(-h[0] * z, -h[1] * z, h[0] * 2 * z, h[1] * 2 * z);
        ctx.fillStyle = q.k === 'caixa' ? (c.subtipo === 'flex-reforcado' ? '#f08a24' : c.material === 'metal' ? '#b9c0c7' : '#f2c514') : (c.material === 'metal' ? '#b8bfc6' : '#8d939a');
        ctx.fill(); ctx.strokeStyle = '#30353c'; ctx.lineWidth = Math.min(1, z * 0.01); ctx.stroke();
        ctx.restore();
        // rótulo do condulete (C, E, L, LB, LL, LR, T, TB, X) sempre de pé — fora da rotação do corpo
        if (z > 40 && q.tipo) { ctx.save(); ctx.translate(p[0], p[1]); ctx.fillStyle = '#10141a'; ctx.font = `bold ${Math.max(8, Math.min(12, z * 0.03))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(q.tipo, 0, 0); ctx.restore(); }
      }
    });
    // apoios (abraçadeiras)
    if (!opc.semSuportes && z > 40 && A.sup) {   // [150ª] abraçadeiras só com zoom de perto, no tamanho real (~3 cm)
      const r = Math.max(1, Math.min(5, z * 0.016)), cores = { abracadeira: '#2bb3a3', suspensao: '#3d8bfd', noAr: '#ffb300' };
      A.sup.forEach((sp, i) => { const q = S(sp.p), t = (opc.tipos3d && opc.tipos3d[i]) || '_'; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, Math.PI * 2); ctx.fillStyle = cores[t] || '#9aa3ad'; ctx.fill(); ctx.strokeStyle = '#1b1f24'; ctx.lineWidth = 1; ctx.stroke(); });
    }
    // eixo tracejado + rótulo da bitola
    const pts = A.an.pts || [];
    // [150ª] eixo tracejado só de perto (de longe ficava mais grosso que o próprio tubo)
    if (pts.length > 1 && z > 60 && !opc.semEixo) { ctx.beginPath(); pts.forEach((p, i) => { const q = S(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(30,60,110,0.5)'; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]); }
    if (z > 45 && !opc.semRotulo) {
      const s = (A.an.segmentos || []).filter((x) => !x.vertical).sort((a, b) => b.L - a.L)[0];
      if (s) { const m = S(V.add(s.a, V.mul(s.d, s.L / 2))), ang = Math.atan2(s.d[2], s.d[0]); ctx.save(); ctx.translate(m[0], m[1]); ctx.rotate(Math.abs(ang) > Math.PI / 2 ? ang + Math.PI : ang); ctx.font = `${Math.max(9, Math.min(11, z * 0.035))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; const txt = s.rotBit; ctx.fillStyle = 'rgba(255,255,255,0.85)'; const w = ctx.measureText(txt).width + 6; ctx.fillRect(-w / 2, -s.D * z / 2 - 15, w, 13); ctx.fillStyle = '#1b1f24'; ctx.fillText(txt, 0, -s.D * z / 2 - 3); ctx.restore(); }
    }
    ctx.restore();
  }

  /** [150ª] Polígonos 2D (metros, [x, z] locais) do desenho de uma rota de tubo — os mesmos traços do desenhar (tubos com o diâmetro real, luvas,
   *  joelhos, tês, caixas e conduletes): usados no clique/hover e no contorno de destaque PELO DESENHO. Cache na análise. */
  function poligonos2D(A) {
    if (A._polis2D) return A._polis2D;
    const out = [], ret = (a, b, D) => { const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), r = D / 2; if (L < 1e-6) { out.push([[a[0] - r, a[2] - r], [a[0] + r, a[2] - r], [a[0] + r, a[2] + r], [a[0] - r, a[2] + r]]); return; } const nx = -dz / L * r, nz = dx / L * r; out.push([[a[0] + nx, a[2] + nz], [b[0] + nx, b[2] + nz], [b[0] - nx, b[2] - nz], [a[0] - nx, a[2] - nz]]); };
    const lin = (pts, D) => { for (let i = 0; i < pts.length - 1; i++) ret(pts[i], pts[i + 1], D); };
    (A.p2d || []).forEach((q) => {
      if (q.k === 'tubo' || q.k === 'luva') ret(q.a, q.b, q.D);
      else if (q.k === 'curva') lin(q.pts, q.D);
      else if (q.k === 'joelho') lin([V.sub(q.p, V.mul(q.din, q.alcIn)), q.p, V.add(q.p, V.mul(q.dout, q.alcOut))], q.r * 2);
      else if (q.k === 'no') q.dirs.forEach((d, i) => ret(q.p, V.add(q.p, V.mul(d, q.alc[i] || 0.03)), q.r * 2));
      else if (q.k === 'caixa' || q.k === 'condulete') {
        const h = q.k === 'caixa' ? (q.forma === '4x2' ? [0.0254, 0.0508] : [0.0508, 0.0508]) : [Math.max(0.045, 1.1 * q.D + 0.025), q.D / 2 + 0.014];
        const ang = q.k === 'condulete' && q.dirs && q.dirs[0] ? Math.atan2(q.dirs[0][2], q.dirs[0][0]) : 0, co = Math.cos(ang), si = Math.sin(ang);
        out.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [q.p[0] + u * h[0] * co - v * h[1] * si, q.p[2] + u * h[0] * si + v * h[1] * co]));
      }
    });
    // trecho vertical (prumada): o tubo visto de cima é um círculo do diâmetro (quadrado no teste)
    ((A.an && A.an.segmentos) || []).forEach((sg) => { if (sg.vertical) ret(sg.a, sg.a, sg.D); });
    A._polis2D = out;
    return out;
  }

  // ═════════════════════════════════════════════ 6) RELAÇÕES ENTRE ROTAS DE TUBO (tês/caixas automáticos) ═════════════════════════════════════════════
  /** Ponta de uma rota B sobre um PONTO ou TRECHO de outra rota A (mesma família, mesmo andar, mesma altura) → A ganha uma via a mais ali (tê na
   *  hidráulica; caixa/condulete no eletroduto) e B perde a ponta (sem cap/caixa), recuando até a boca da peça de A. Ponta com ponta → ligadas. */
  function relacoes(info) {
    const res = new Map();
    info.forEach((I) => res.set(I.o.id, { derivacoes: [], recuoInicio: 0, recuoFim: 0, inicioLigado: false, fimLigado: false }));
    info.forEach((B) => {
      const n = B.W.length; if (n < 2) return;
      [[0, 1, 'Inicio'], [n - 1, n - 2, 'Fim']].forEach(([iE, iN, q]) => {
        const E = B.W[iE], N = B.W[iN], dB = V.norm([N.x - E.x, N.y - E.y, N.z - E.z]), rB = res.get(B.o.id);
        info.forEach((A) => {
          if (A === B || A.fam !== B.fam || A.piso !== B.piso || rB['ponta' + q]) return;
          const tolY = Math.max(A.R.D, B.R.D);
          [A.W[0], A.W[A.W.length - 1]].forEach((Q) => { if (!rB['ponta' + q] && Math.hypot(Q.x - E.x, Q.z - E.z) < 0.05 && Math.abs(Q.y - E.y) < tolY) { rB[q === 'Inicio' ? 'inicioLigado' : 'fimLigado'] = true; rB['ponta' + q] = true; } });
          if (rB['ponta' + q]) return;
          for (let i = 0; i < A.W.length - 1 && !rB['ponta' + q]; i++) {
            const a = A.W[i], b = A.W[i + 1], d = [b.x - a.x, b.y - a.y, b.z - a.z], L = V.len(d); if (L < 0.05) continue;
            const u = V.mul(d, 1 / L), e = [E.x - a.x, E.y - a.y, E.z - a.z], x = V.dot(e, u), per = V.len(V.sub(e, V.mul(u, x)));
            if (x < -0.02 || x > L + 0.02 || per > Math.max(0.04, A.R.D)) continue;
            if ((x < 0.02 || x > L - 0.02) && (i === 0 && x < 0.02 || i === A.W.length - 2 && x > L - 0.02)) continue;   // ponta com ponta já tratada
            const X = { x: a.x + u[0] * x, y: a.y + u[1] * x, z: a.z + u[2] * x }, alc = A.R.hidraulico ? (A.R.D * 0.55 + 0.55 * B.R.D + 0.012) : (A.R.flexivel || (B.instalacao === 'embutido') ? 0.03 : B.R.D / 2 + 0.032);
            res.get(A.o.id).derivacoes.push({ mundo: X, dirMundo: dB, Db: B.R.D });
            rB['recuo' + q] = Math.max(0, alc - V.dot([E.x - X.x, E.y - X.y, E.z - X.z], dB)); rB[q === 'Inicio' ? 'inicioLigado' : 'fimLigado'] = true; rB['ponta' + q] = true;
          }
        });
      });
    });
    return res;
  }

  // ═════════════════════════════════════════════ 7) CABEÇALHO (desenho) e PAINEL ═════════════════════════════════════════════
  const ABRAC = [['cunha', 'Abraçadeira tipo cunha'], ['D', 'Abraçadeira tipo D com parafuso'], ['U', 'Abraçadeira tipo U (vergalhão)']];
  const optHtml = (lista, sel) => lista.map(([v, r, t]) => `<option value="${v}"${v === sel ? ' selected' : ''}${t ? ` title="${t}"` : ''}>${r}</option>`).join('');
  const TIT_BITOLA = 'Bitola comercial do tubo. O número é o DIÂMETRO EXTERNO (DE, mm) ou a rosca em polegadas (com o DE real entre parênteses). A EXTENSÃO (comprimento) vem do trajeto desenhado, montado com barras comerciais (3 m eletroduto/PPR/CPVC, 6 m PVC de água fria).';
  function bitolasOpt(fam, subtipo) { const R = resolverTubo({ familia: fam, subtipo }); return R.bitolas.map((k) => { const b = R.bitolaDe(k); return [k, b.rot, `Diâmetro externo ${(b.D * 1000).toFixed(1).replace('.', ',')} mm; parede ≈ ${(b.e * 1000).toFixed(1).replace('.', ',')} mm`]; }); }
  /** Campos do cabeçalho (2D/3D) para as famílias de tubo — chamados por CableTrayDraw.cabecalhoHtml/ligarCabecalho. */
  function cabecalhoHtml(fam, E, ehRota, pre, sessao, alturaPadrao) {
    const F = FAMILIAS_TUBO[fam], cur = E[fam], R = resolverTubo(cur), sub = Object.keys(F.subtipos).map((k) => [k, F.subtipos[k].rotulo]);
    let h = `<span class="ct-header" style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap">
      <select id="${pre}-sub" title="Tipo/material (vale para as próximas peças/rotas)." style="max-width:230px">${optHtml(sub, R.subtipo)}</select>
      <select id="${pre}-med" title="${TIT_BITOLA}${F.hidraulico && ehRota ? ' Trocar a bitola NO MEIO do desenho cria a bucha de redução automática no ponto.' : ''}">${optHtml(bitolasOpt(fam, R.subtipo), R.medida)}</select>`;
    if (ehRota) {
      const alt = sessao && sessao.ativa ? sessao.altura : alturaPadrao;
      h += `<label title="Altura do EIXO do tubo acima do piso (2D). Durante o desenho: + / − mudam 10 cm (Shift: 50 cm); V ou clicar no mesmo ponto = subida/descida (prumada)." style="display:inline-flex;gap:4px;align-items:center;font-size:12px">Altura <input type="number" step="0.05" min="0" id="${pre}-alt" value="${alt.toFixed(2)}" style="width:62px"> m</label>`;
      if (F.eletrico) h += `<select id="${pre}-inst" title="Aparente: tubo à vista, com abraçadeiras e conduletes. Embutido: dentro da parede/laje, com caixas 4×2/4×4/octogonais e sem abraçadeiras.">${optHtml([['aparente', 'Aparente'], ['embutido', 'Embutido']], E.rota.instalacao || (R.flexivel ? 'embutido' : 'aparente'))}</select>`;
      h += `<select id="${pre}-abr" title="Abraçadeira usada nos trechos (a cada ${F.hidraulico ? '1,2' : '1,0'} m, fixada na superfície mais próxima).">${optHtml(F.hidraulico ? ABRAC.slice(1) : ABRAC, E.rota.abracadeira || (F.hidraulico ? 'D' : 'cunha'))}</select>`;
      h += `<span class="map2d-toolctx-info" style="font-size:11px">✏️ ${sessao && sessao.ativa ? (sessao.pts.length ? sessao.pts.length + ' ponto(s) · ' : '') + 'clique ponto a ponto · + / − altura · V prumada · Enter/Esc/duplo clique finalizam · Backspace desfaz' : 'clique na grade para começar'}${F.hidraulico ? ' · troque a bitola durante o desenho para criar redução' : ''}</span>`;
    } else h += `<span class="map2d-toolctx-info" style="font-size:11px">clique para colocar a peça avulsa</span>`;
    return h + '</span>';
  }
  function ligarCabecalho(raiz2, fam, E, pre, aoMudar, sessao) {
    const q = (s) => raiz2.querySelector('#' + pre + '-' + s), para = (el) => ['click', 'mousedown', 'keydown', 'pointerdown'].forEach((ev) => el && el.addEventListener(ev, (e) => e.stopPropagation()));
    ['sub', 'med', 'alt', 'inst', 'abr'].forEach((k) => para(q(k)));
    q('sub')?.addEventListener('change', (e) => { const R = resolverTubo({ familia: fam, subtipo: e.target.value }); E[fam].subtipo = e.target.value; if (R.bitolas.indexOf(E[fam].medida) < 0) E[fam].medida = R.medida; if (aoMudar) aoMudar('sub'); });
    q('med')?.addEventListener('change', (e) => { E[fam].medida = e.target.value; if (aoMudar) aoMudar('med'); });
    q('alt')?.addEventListener('change', (e) => { const v = parseFloat(e.target.value); if (!Number.isFinite(v)) return; E.rota.altura[fam] = Math.max(0, v); if (sessao && sessao.ativa) sessao.altura = Math.max(0, v); if (aoMudar) aoMudar('alt'); });
    q('inst')?.addEventListener('change', (e) => { E.rota.instalacao = e.target.value; if (aoMudar) aoMudar('inst'); });
    q('abr')?.addEventListener('change', (e) => { E.rota.abracadeira = e.target.value; if (aoMudar) aoMudar('abr'); });
  }
  /** Painel de propriedades de um objeto de tubo (rota ou peça avulsa). */
  function panelHtml(obj, c, R, e, ehRota, A, sup3) {
    const F = FAMILIAS_TUBO[R.familia], sub = Object.keys(F.subtipos).map((k) => [k, F.subtipos[k].rotulo]);
    let h = `<div class="map-panel-field" style="font-size:12px;color:var(--text-dim)">${F.icone} ${e.peca.rotulo}${e.peca.d ? ' — ' + e.peca.d : ''}</div>`;
    if (!F.soAvulsa) h += `
      <label class="map-panel-field" title="Tipo/material comercial."><span>Tipo</span><select id="obj-tb-subtipo">${optHtml(sub, R.subtipo)}</select></label>
      <label class="map-panel-field" title="${TIT_BITOLA}"><span>Bitola${ehRota && (c.bitolas || []).some(Boolean) ? ' (toda a rota)' : ''}</span><select id="obj-tb-medida" title="${R.rotuloBitola}">${optHtml(bitolasOpt(R.familia, R.subtipo), R.medida)}</select></label>`;
    if (!ehRota) return h + `<label class="map-panel-field" title="Gira a peça avulsa para ficar em pé."><span>Peça em pé</span><input type="checkbox" id="obj-ct-empe" ${c.emPe ? 'checked' : ''}></label>`;
    if (F.eletrico) {
      h += `<label class="map-panel-field" title="Aparente: abraçadeiras e conduletes. Embutido: caixas 4×2/4×4 (parede) e octogonais (teto), sem abraçadeiras."><span>Instalação</span><select id="obj-tb-inst">${optHtml([['aparente', 'Aparente'], ['embutido', 'Embutido']], c.instalacao || (R.flexivel ? 'embutido' : 'aparente'))}</select></label>`;
      if (!R.flexivel) h += `<label class="map-panel-field" title="Nas mudanças de direção: Automático = curva 90°/45° pré-fabricada quando o ângulo e o espaço permitem, senão caixa/condulete; Sempre caixas = caixa de passagem ou condulete em cada canto."><span>Mudanças de direção</span><select id="obj-tb-mud">${optHtml([['auto', 'Automático (curvas 90°/45°)'], ['caixas', 'Sempre caixa/condulete']], c.mudancas || 'auto')}</select></label>`;
      const OP = [['caixa', 'Caixa / condulete'], ['livre', 'Livre (sem caixa)']];
      h += `<label class="map-panel-field" title="O que vai na ponta INICIAL (1º ponto desenhado), se ela estiver livre."><span>Ponta inicial</span><select id="obj-tb-ponta-ini">${optHtml(OP, c.pontaInicio || c.pontas || 'caixa')}</select></label>
      <label class="map-panel-field" title="O que vai na ponta FINAL (último ponto desenhado), se ela estiver livre."><span>Ponta final</span><select id="obj-tb-ponta-fim">${optHtml(OP, c.pontaFim || c.pontas || 'caixa')}</select></label>`;
    } else {
      const OP = [['cap', 'Cap (tampão)'], ['consumo', 'Ponto de consumo (joelho azul c/ bucha de latão)', 'Joelho azul 90° com bucha de latão (só 20 e 25 mm) para torneira, chuveiro ou engate flexível.'], ['livre', 'Livre (ex.: saída da caixa d\'água, registro)']];
      h += `<label class="map-panel-field" title="Ponta INICIAL (1º ponto desenhado), se livre: cap (tampão), ponto de consumo ou livre."><span>Ponta inicial</span><select id="obj-tb-ponta-ini">${optHtml(OP, c.pontaInicio || c.pontas || 'cap')}</select></label>
      <label class="map-panel-field" title="Ponta FINAL (último ponto desenhado), se livre: cap (tampão), ponto de consumo ou livre."><span>Ponta final</span><select id="obj-tb-ponta-fim">${optHtml(OP, c.pontaFim || c.pontas || 'cap')}</select></label>
      <label class="map-panel-field" title="Abaulamento ('barriga') característico do tubo de PVC entre os apoios: a flecha no meio do vão cresce com o quadrado da distância entre abraçadeiras. Só visual (opcional)."><span>Barriga entre apoios</span><select id="obj-tb-barriga">${optHtml([['0', 'Desligada'], ['leve', 'Leve'], ['media', 'Média'], ['acentuada', 'Acentuada']], String(c.barriga || '0'))}</select></label>`;
    }
    h += `<label class="map-panel-field" title="Abraçadeira dos trechos aparentes (fixada na superfície mais próxima; sem superfície: suspensa no teto ou 'no ar')."><span>Abraçadeira</span><select id="obj-tb-abr">${optHtml(F.hidraulico ? ABRAC.slice(1) : ABRAC, c.abracadeira || (F.hidraulico ? 'D' : 'cunha'))}</select></label>
      <label class="map-panel-field" title="Distância máxima entre abraçadeiras (eletroduto: 1,0 m; tubos de água: 1,2 m)."><span>Espaçamento das abraçadeiras (m)</span><input type="number" step="0.1" min="0.3" max="3" id="obj-ct-esp" value="${+(c.espacamento || (F.hidraulico ? 1.2 : 1.0))}"></label>
      <label class="map-panel-field" title="Raycaster: procura parede, teto, viga, pilar e piso perto de cada abraçadeira. Altura do andar: suspensão até o teto do andar."><span>Fixação</span><select id="obj-ct-fix">${optHtml([['raycast', 'Raycaster (superfícies próximas)'], ['andar', 'Altura do andar'], ['nenhuma', 'Sem abraçadeiras']], c.fixacao || 'raycast')}</select></label>`;
    const rl = (A && A.rel) || {}, cont = {}; (sup3 || []).forEach((t) => { cont[t] = (cont[t] || 0) + 1; });
    const conex = {}; (rl.conexoes || []).forEach((x) => { if (x.rotulo) conex[x.rotulo] = (conex[x.rotulo] || 0) + 1; });   // caixas, conduletes, curvas, joelhos, tês, reduções, caps
    const barras = rl.barras || [], rolo = barras.some((b) => b.rolo);
    h += `<div class="map-panel-field" style="display:block;font-size:12px;line-height:1.45;padding:6px 8px;border:1px solid var(--border,#555);border-radius:6px">
      <b>Lista de peças da rota</b><br>
      Comprimento: ${(rl.comprimento || 0).toFixed(2)} m${rolo ? ' (rolo)' : ` · Barras de ${R.barra} m: ${barras.filter((b) => !b.cortada).length}${barras.some((b) => b.cortada) ? ' + ' + barras.filter((b) => b.cortada).length + ' cortada(s)' : ''}`}<br>
      ${Object.keys(conex).map((k) => conex[k] + '× ' + k).join('<br>') || 'Sem conexões'}<br>
      Luvas/emendas: ${rl.emendas || 0} · Pontas: ${rl.terminais || 0}<br>
      Abraçadeiras: ${(sup3 || []).length ? Object.keys(cont).map((k) => cont[k] + '× ' + (k === 'abracadeira' ? 'abraçadeira' : k === 'suspensao' ? 'suspensa no teto' : 'sem superfície ("no ar")')).join('; ') : ((A && A.sup) || []).length + ' posições (o tipo é escolhido ao abrir o "Ver em 3D")'}
      ${(rl.avisos || []).length ? '<br><span style="color:#ffb300">⚠ ' + rl.avisos.join('<br>⚠ ') + '</span>' : ''}
    </div>`;
    return h;
  }
  function wirePanel(panel, gravar, fam) {
    panel.querySelector('#obj-tb-subtipo')?.addEventListener('change', (e) => { const R = resolverTubo({ familia: fam, subtipo: e.target.value }); gravar({ subtipo: e.target.value, medida: R.medida, bitolas: null }, true); });
    panel.querySelector('#obj-tb-medida')?.addEventListener('change', (e) => gravar({ medida: e.target.value, bitolas: null }, true));
    panel.querySelector('#obj-tb-inst')?.addEventListener('change', (e) => gravar({ instalacao: e.target.value }, true));
    panel.querySelector('#obj-tb-mud')?.addEventListener('change', (e) => gravar({ mudancas: e.target.value }, true));
    panel.querySelector('#obj-tb-ponta-ini')?.addEventListener('change', (e) => gravar({ pontaInicio: e.target.value }, true));
    panel.querySelector('#obj-tb-ponta-fim')?.addEventListener('change', (e) => gravar({ pontaFim: e.target.value }, true));
    panel.querySelector('#obj-tb-barriga')?.addEventListener('change', (e) => gravar({ barriga: e.target.value === '0' ? 0 : e.target.value }, true));
    panel.querySelector('#obj-tb-abr')?.addEventListener('change', (e) => gravar({ abracadeira: e.target.value }, true));
  }

  // ─── ícones do catálogo de Objetos ───
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  function icone(fam, kind, p) {
    switch (kind) {
      case 'rota': return fam === 'eletroduto' ? svg('<path d="M3 18c4 0 4-7 9-7s5-6 9-6" stroke-width="3.4" opacity=".35"/><path d="M3 18c4 0 4-7 9-7s5-6 9-6"/>') : svg('<path d="M3 18h7v-8h11" stroke-width="3.6" opacity=".35"/><path d="M3 18h7v-8h11"/><circle cx="10" cy="10" r="1.6"/>');
      case 'tbReta': return svg('<path d="M3 10h18M3 14h18M3 10v4M21 10v4"/>');
      case 'tbCurva': case 'tbJoelho': return (p && p.ang === 45) ? svg('<path d="M3 15h8l6-6M3 11h6l6-6"/>') : svg('<path d="M3 9h7a5 5 0 0 1 5 5v7M3 14h6a1 1 0 0 1 1 1v6"/>');
      case 'tbLuva': case 'tbLuvaAzul': return svg('<path d="M2 10h20M2 14h20"/><rect x="8" y="8" width="8" height="8" rx="1"/>');
      case 'tbBuchaArruela': return svg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3.5"/>');
      case 'tbCaixa': return p && p.forma === 'oct' ? svg('<path d="M9 3h6l6 6v6l-6 6H9l-6-6V9z"/><circle cx="12" cy="12" r="2"/>') : svg(`<rect x="${p && p.forma === '4x4' ? 4 : 8}" y="4" width="${p && p.forma === '4x4' ? 16 : 8}" height="16" rx="1"/><path d="M12 8v8"/>`);
      case 'tbCondulete': return svg(`<rect x="7" y="8" width="10" height="8" rx="1.5"/><text x="12" y="14.2" font-size="5.5" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif">${(p && p.tipo) || 'C'}</text><path d="M2 12h5M17 12h5"/>`);
      case 'tbAbracadeira': return svg('<circle cx="12" cy="11" r="5"/><path d="M5 18h14M7 11v7M17 11v7"/>');
      case 'tbTe': case 'tbTeAzul': return svg('<path d="M3 9h18M3 15h7v6M21 15h-7v6"/>');
      case 'tbReducao': return svg('<path d="M3 7h7l3 3h8M3 17h7l3-3h8"/>');
      case 'tbCap': return svg('<path d="M3 9h12v6H3M15 8h3v8h-3"/>');
      case 'tbCaixaDagua': return svg('<path d="M5 9h14l-2 11H7z"/><path d="M4 9c2-4 14-4 16 0"/>');
      case 'tbRegistro': return p && p.tipo === 'esfera' ? svg('<path d="M3 14h18M8 11h8v6H8zM12 11V8h7"/>') : p && p.tipo === 'retencao' ? svg('<path d="M3 14h18M8 11h8v6H8zM10 14h4l-1.5-1.5M14 14l-1.5 1.5"/>') : svg('<path d="M3 15h18M8 12h8v6H8zM12 12V7M8 5h8"/>');
      case 'tbDescarga': return svg('<rect x="6" y="6" width="12" height="12" rx="1"/><circle cx="12" cy="12" r="3.5"/>');
      case 'tbJoelhoAzul': return svg('<path d="M3 9h7a5 5 0 0 1 5 5v7M3 14h6a1 1 0 0 1 1 1v6" stroke="#2a63c7"/><path d="M11 18h5" stroke="#c8a24a" stroke-width="2.4"/>');
      default: return svg('<path d="M3 10h18M3 14h18"/>');
    }
  }

  const CORES2D = { eletroduto: ['rgba(60,62,66,0.85)', '#1f2125'], 'agua-fria': ['rgba(138,90,43,0.85)', '#4a2f15'], 'agua-quente': ['rgba(46,158,79,0.85)', '#17532a'], hidraulica: ['rgba(42,99,199,0.85)', '#15326a'] };
  const ESTADO_TUBOS = {
    eletroduto: { familia: 'eletroduto', subtipo: 'pvc-roscavel', medida: '3/4' },
    'agua-fria': { familia: 'agua-fria', subtipo: 'pvc-soldavel', medida: '25' },
    'agua-quente': { familia: 'agua-quente', subtipo: 'ppr', medida: '25' },
    hidraulica: { familia: 'hidraulica', subtipo: 'padrao', medida: '25' },
  };
  const ALTURAS = { eletroduto: 2.5, 'agua-fria': 2.2, 'agua-quente': 2.0 };
  const CATEGORIAS = [
    { id: 'ct-eletrodutos', label: 'Eletrodutos (rotas, caixas e conduletes)', cor: '#5b6470', icone: '➰', fam: 'eletroduto' },
    { id: 'ct-agua-fria', label: 'Hidráulica — água fria (PVC)', cor: '#8a5a2b', icone: '🚰', fam: 'agua-fria' },
    { id: 'ct-agua-quente', label: 'Hidráulica — água quente (PPR/CPVC)', cor: '#2e9e4f', icone: '♨️', fam: 'agua-quente' },
    { id: 'ct-hidraulica', label: "Hidráulica — caixas d'água, registros e pontos", cor: '#2a63c7', icone: '💧', fam: 'hidraulica' },
  ];

  const API = {
    FAMILIAS: FAMILIAS_TUBO, PECAS: PECAS_TUBO, TAB, CAIXAS_DAGUA, ESTADO: ESTADO_TUBOS, ALTURAS, CATEGORIAS, CORES2D,
    ehTubo, trata: (kind) => KINDS.has(kind), construirAvulsa, materiais, criarRota, desenharRota2D, poligonos2D, relacoes, cabecalhoHtml, ligarCabecalho, panelHtml, wirePanel, icone,
    tipoCondulete, tampaCondulete, catmullRomCentripeta, resolverTubo,
    TuboRoute, ConduitRoute, HydraulicRoute,
  };
  raiz.CTTubos = API;
  raiz.ConduitRoute = ConduitRoute;
  raiz.HydraulicRoute = HydraulicRoute;
  /** Fachada pedida: HydraulicSystem (catálogo + classe da rota). */
  raiz.HydraulicSystem = { FAMILIAS: { aguaFria: FAMILIAS_TUBO['agua-fria'], aguaQuente: FAMILIAS_TUBO['agua-quente'], acessorios: FAMILIAS_TUBO.hidraulica }, PECAS: { aguaFria: PECAS_TUBO['agua-fria'], aguaQuente: PECAS_TUBO['agua-quente'], acessorios: PECAS_TUBO.hidraulica }, TAB, CAIXAS_DAGUA, HydraulicRoute, criarRota };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
