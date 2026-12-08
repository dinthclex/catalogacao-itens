/* js/cabletray/ct-catalog.js — [147ª rodada] CATÁLOGO COMERCIAL do sistema de Eletrocalhas, Perfilados e Canaletas (CableTraySystem).
 *
 * Fontes (pesquisa desta rodada): catálogos MOPA (Eletrofort/Perfort — linhas U/C, R=152 nas curvas, códigos 121-xx/139-xx, espaçamento de suportes 1,5–2,0 m,
 * vergalhão duplo acima de 200 mm), Calhas Kennedy (perfilados 38×38 / 19×38 / 38×76, furos oblongos 10×13, emendas I/L/T/X, caixas de derivação, saídas,
 * ganchos, sapatas, mãos francesas), Tuboaços (eletrocalhas 50/50 a 1000/100, chapas #24 a #16, furos oblongos 25×7, curvas H/V, tês, cruzetas, reduções,
 * desvios, junções 45°, flange, saídas), catálogos de chapas #26 a #12, canaletas e acessórios (canaleta lisa aparente:
 * 20×10, 20×12,5, 32×12,5, 32×20, 50×20, 110×20 — cotovelo, ângulos interno/externo, derivação T, tampa de extremidade, luva, acoplador, divisória)
 * e Dutoplast/Hellermann (canaletas de painel lisa / recorte aberto / recorte fechado: 15×15 a 80×80, barras de 2 m).
 *
 * Tudo aqui é DADO (sem geometria). Medidas em mm no catálogo; o resto do sistema trabalha em metros.
 * Chave de cada peça no catálogo de Objetos do app:  'ct-' + prefixo da família + '-' + id da peça   (ex.: 'ct-ec-curva-h90', 'ct-pf-emenda-x', 'ct-cn-rota').
 */
(function (raiz) {
  'use strict';

  /** Espessura de chapa (mm) recomendada pela largura (tabelas de fabricantes): até 100 → #22 (0,80); até 200 → #20 (0,95); até 400 → #18 (1,25); acima → #16 (1,55). */
  const chapaPorLargura = (Wmm) => (Wmm <= 100 ? 0.8 : Wmm <= 200 ? 0.95 : Wmm <= 400 ? 1.25 : 1.55);
  const BITOLAS = { 0.65: '#24 (0,65 mm)', 0.8: '#22 (0,80 mm)', 0.95: '#20 (0,95 mm)', 1.25: '#18 (1,25 mm)', 1.55: '#16 (1,55 mm)' };

  const FAMILIAS = {
    eletrocalha: {
      id: 'eletrocalha', prefixo: 'ec', rotulo: 'Eletrocalha', icone: '🟫', barraM: 3.0,
      raioInternoMm: 152,               // raio interno padrão das curvas (MOPA: R = 152)
      subtipos: {
        'perf-c': { rotulo: 'Perfurada tipo C (com abas)', perfurada: true, aba: 'C' },
        'perf-u': { rotulo: 'Perfurada tipo U (sem abas)', perfurada: true, aba: 'U' },
        'lisa-c': { rotulo: 'Lisa tipo C (com abas)', perfurada: false, aba: 'C' },
        'lisa-u': { rotulo: 'Lisa tipo U (sem abas)', perfurada: false, aba: 'U' },
      },
      medidas: { _todas: ['50x50', '75x50', '75x75', '100x50', '100x75', '100x100', '150x50', '150x75', '150x100', '200x50', '200x75', '200x100', '250x100', '300x50', '300x75', '300x100', '400x100', '500x100', '600x100', '700x100', '800x100', '1000x100'] },
      padrao: { subtipo: 'perf-c', medida: '100x50', tampa: false },
      abaMm: 12,                         // virola/aba interna do tipo C
      perfuracao: { furoMm: [25, 7], passoMm: [50, 30] },   // furos oblongos 25×7 (comprido no sentido da barra), passo 50 mm × 30 mm
      cor: 0xb7bec6,
    },
    perfilado: {
      id: 'perfilado', prefixo: 'pf', rotulo: 'Perfilado', icone: '🔩', barraM: 3.0,
      raioInternoMm: 75,
      subtipos: {
        perf: { rotulo: 'Perfurado (furos oblongos 10×13)', perfurada: true },
        liso: { rotulo: 'Liso (2 furos nas pontas)', perfurada: false },
      },
      // 38×38 (padrão, perfurado ou liso), 38×19 = "19×38" liso de luminária, 38×76 alto, 76×38 conjugado (dois 38×38)
      medidas: { _todas: ['38x38', '38x19', '38x76', '76x38'] },
      padrao: { subtipo: 'perf', medida: '38x38', tampa: false },
      labioMm: 9, retornoMm: 6, chapaMm: 1.25,
      perfuracao: { furoMm: [13, 10], passoMm: [50, 0] },   // 10×13 com o lado de 13 mm no sentido da barra, uma fileira centrada
      cor: 0xb3bac2,
    },
    canaleta: {
      id: 'canaleta', prefixo: 'cn', rotulo: 'Canaleta', icone: '▭', barraM: 2.0,
      raioInternoMm: 8,                  // canaletas fecham os cantos quase em esquadria (cotovelo/ângulo de raio mínimo)
      subtipos: {
        lisa: { rotulo: 'Lisa (aparente, PVC branco, Sistema X)', recorte: null, cor: 0xf1f1ec },
        aberto: { rotulo: 'Recorte aberto (painel, PVC cinza)', recorte: 'aberto', cor: 0x9097a0 },
        fechado: { rotulo: 'Recorte fechado (painel, PVC cinza)', recorte: 'fechado', cor: 0x9097a0 },
      },
      medidas: {
        lisa: ['20x10', '20x12.5', '32x12.5', '32x20', '50x20', '110x20'],
        aberto: ['15x15', '20x20', '22x22', '30x30', '30x50', '30x80', '50x50', '50x80', '80x50', '80x80', '100x45'],
        fechado: ['15x15', '20x20', '22x22', '30x30', '30x50', '30x80', '50x50', '50x80', '80x50', '80x80', '100x45'],
      },
      padrao: { subtipo: 'lisa', medida: '50x20', tampa: true },
      paredeMm: 1.8, ranhuraMm: 6, dedoMm: 6.5, fundoRanhuraMm: 9, ponteFechadoMm: 3,
      cor: 0xf1f1ec,
    },
  };

  /** PEÇAS por família. kind = construtor em ct-pieces.js; p = parâmetros padrão; d = descrição curta (dica/documentação). */
  const PECAS = {
    eletrocalha: [
      { id: 'rota', kind: 'rota', rotulo: 'Eletrocalha — rota automática (polilinha 3D)', d: 'Desenhe o trajeto ponto a ponto: barras de 3 m, curvas, tês/cruzetas, reduções, emendas e suportes são escolhidos e posicionados sozinhos.' },
      { id: 'reta', kind: 'reta', rotulo: 'Eletrocalha — trecho reto (barra 3 m)', p: { L: 3 } },
      { id: 'curva-h90', kind: 'curvaH', rotulo: 'Curva horizontal 90°', p: { ang: 90 } },
      { id: 'curva-h45', kind: 'curvaH', rotulo: 'Curva horizontal 45°', p: { ang: 45 } },
      { id: 'curva-vi90', kind: 'curvaV', rotulo: 'Curva vertical interna 90° (subida)', p: { ang: 90, tipo: 'interna' } },
      { id: 'curva-vi45', kind: 'curvaV', rotulo: 'Curva vertical interna 45°', p: { ang: 45, tipo: 'interna' } },
      { id: 'curva-ve90', kind: 'curvaV', rotulo: 'Curva vertical externa 90° (descida)', p: { ang: 90, tipo: 'externa' } },
      { id: 'curva-ve45', kind: 'curvaV', rotulo: 'Curva vertical externa 45°', p: { ang: 45, tipo: 'externa' } },
      { id: 'curva-inversao', kind: 'inversao', rotulo: 'Curva de inversão 90° (desce e muda de direção, sem torção)', p: { ang: 90 } },
      { id: 'te-h', kind: 'teH', rotulo: 'Tê horizontal 90°', p: {} },
      { id: 'te-vs', kind: 'teV', rotulo: 'Tê vertical de subida', p: { tipo: 'subida' } },
      { id: 'te-vd', kind: 'teV', rotulo: 'Tê vertical de descida', p: { tipo: 'descida' } },
      { id: 'cruzeta', kind: 'cruzeta', rotulo: 'Cruzeta horizontal 90°', p: {} },
      { id: 'reducao-c', kind: 'reducao', rotulo: 'Redução concêntrica', p: { lado: 'c' } },
      { id: 'reducao-d', kind: 'reducao', rotulo: 'Redução à direita', p: { lado: 'd' } },
      { id: 'reducao-e', kind: 'reducao', rotulo: 'Redução à esquerda', p: { lado: 'e' } },
      { id: 'desvio-d', kind: 'desvio', rotulo: 'Desvio à direita 45°', p: { lado: 'd' } },
      { id: 'desvio-e', kind: 'desvio', rotulo: 'Desvio à esquerda 45°', p: { lado: 'e' } },
      { id: 'juncao-d', kind: 'juncao', rotulo: 'Junção à direita 45°', p: { lado: 'd' } },
      { id: 'juncao-e', kind: 'juncao', rotulo: 'Junção à esquerda 45°', p: { lado: 'e' } },
      { id: 'terminal', kind: 'terminal', rotulo: 'Terminal (tampa final)', p: {} },
      { id: 'emenda', kind: 'emenda', rotulo: 'Emenda / tala de junção (par)', p: {} },
      { id: 'saida-h', kind: 'saida', rotulo: 'Saída horizontal para eletroduto', p: { onde: 'final', diamPol: 0.75 } },
      { id: 'saida-l', kind: 'saida', rotulo: 'Saída lateral para eletroduto', p: { onde: 'lateral', diamPol: 0.75 } },
      { id: 'flange', kind: 'flange', rotulo: 'Flange de ligação (parede/painel)', p: {} },
      { id: 'tampa', kind: 'tampa', rotulo: 'Tampa de encaixe (3 m)', p: { L: 3 } },
      { id: 'divisor', kind: 'divisor', rotulo: 'Divisor / septo "L" (3 m)', p: { L: 3 } },
    ],
    perfilado: [
      { id: 'rota', kind: 'rota', rotulo: 'Perfilado — rota automática (polilinha 3D)', d: 'Barras de 3 m com emendas "I", curvas e suportes automáticos.' },
      { id: 'reta', kind: 'reta', rotulo: 'Perfilado — barra (3 m)', p: { L: 3 } },
      { id: 'curva-h', kind: 'curvaH', rotulo: 'Curva horizontal 90° (perfilado)', p: { ang: 90 } },
      { id: 'curva-vi', kind: 'curvaV', rotulo: 'Curva vertical interna 90° (perfilado)', p: { ang: 90, tipo: 'interna' } },
      { id: 'curva-ve', kind: 'curvaV', rotulo: 'Curva vertical externa 90° (perfilado)', p: { ang: 90, tipo: 'externa' } },
      { id: 'curva-inversao', kind: 'inversao', rotulo: 'Curva de inversão (perfilado)', p: { ang: 90 } },
      { id: 'desvio', kind: 'desvio', rotulo: 'Desvio (perfilado)', p: { lado: 'd' } },
      { id: 'desnivel', kind: 'desnivel', rotulo: 'Desnível (perfilado)', p: {} },
      { id: 'emenda-i', kind: 'emendaI', rotulo: 'Emenda externa "I" (perfilado)', p: {} },
      { id: 'emenda-l', kind: 'emendaPlana', rotulo: 'Emenda interna "L" 90°', p: { forma: 'L' } },
      { id: 'emenda-t', kind: 'emendaPlana', rotulo: 'Emenda interna "T"', p: { forma: 'T' } },
      { id: 'emenda-x', kind: 'emendaPlana', rotulo: 'Emenda interna "X"', p: { forma: 'X' } },
      { id: 'caixa-i', kind: 'caixa', rotulo: 'Caixa de derivação "I"', p: { forma: 'I' } },
      { id: 'caixa-l', kind: 'caixa', rotulo: 'Caixa de derivação "L"', p: { forma: 'L' } },
      { id: 'caixa-t', kind: 'caixa', rotulo: 'Caixa de derivação "T"', p: { forma: 'T' } },
      { id: 'caixa-x', kind: 'caixa', rotulo: 'Caixa de derivação "X"', p: { forma: 'X' } },
      { id: 'saida-final', kind: 'saida', rotulo: 'Saída final para eletroduto', p: { onde: 'final', diamPol: 0.75 } },
      { id: 'saida-lateral', kind: 'saida', rotulo: 'Saída lateral simples', p: { onde: 'lateral', diamPol: 0.75 } },
      { id: 'saida-superior', kind: 'saida', rotulo: 'Saída superior', p: { onde: 'superior', diamPol: 0.75 } },
      { id: 'reducao', kind: 'reducao', rotulo: 'Redução 38 → 76 mm', p: { lado: 'c' } },
      { id: 'terminal', kind: 'terminal', rotulo: 'Terminal (tampa final)', p: {} },
      { id: 'tampa', kind: 'tampa', rotulo: 'Tampa de encaixe (3 m)', p: { L: 3 } },
      { id: 'sapata', kind: 'sapata', rotulo: 'Sapata (base de fixação)', p: {} },
      { id: 'gancho', kind: 'gancho', rotulo: 'Gancho para perfilado / luminária', p: {} },
    ],
    canaleta: [
      { id: 'rota', kind: 'rota', rotulo: 'Canaleta — rota automática (polilinha 3D)', d: 'Barras de 2 m, ângulos (plano/interno/externo), derivações e fixação.' },
      { id: 'reta', kind: 'reta', rotulo: 'Canaleta — barra (2 m)', p: { L: 2 } },
      { id: 'angulo-plano', kind: 'curvaH', rotulo: 'Ângulo plano / cotovelo 90°', p: { ang: 90 } },
      { id: 'angulo-interno', kind: 'curvaV', rotulo: 'Ângulo interno 90°', p: { ang: 90, tipo: 'interna' } },
      { id: 'angulo-externo', kind: 'curvaV', rotulo: 'Ângulo externo 90°', p: { ang: 90, tipo: 'externa' } },
      { id: 'derivacao-t', kind: 'teH', rotulo: 'Derivação em T', p: {} },
      { id: 'terminal', kind: 'terminal', rotulo: 'Tampa de extremidade (terminal)', p: {} },
      { id: 'luva', kind: 'luva', rotulo: 'Luva / emenda', p: {} },
      { id: 'acoplador', kind: 'reducao', rotulo: 'Acoplador (redução de medida)', p: { lado: 'c' } },
      { id: 'caixa', kind: 'caixaTomada', rotulo: 'Caixa de sobrepor 4×2 (tomada/interruptor)', p: {} },
      { id: 'divisoria', kind: 'divisor', rotulo: 'Divisória interna (2 m)', p: { L: 2 } },
    ],
    fixacao: [
      { id: 'suspensao-simples', kind: 'supSuspensao', rotulo: 'Suspensão simples (vergalhão + suporte "C")', p: { haste: 0.6 } },
      { id: 'suspensao-dupla', kind: 'supTrapezio', rotulo: 'Suspensão dupla / trapézio (2 vergalhões + perfilado)', p: { haste: 0.6 } },
      { id: 'mao-francesa', kind: 'supMaoFrancesa', rotulo: 'Mão francesa de parede', p: { dist: 0.05 } },
      { id: 'balanco', kind: 'supBalanco', rotulo: 'Suporte balanço (braço em balanço na parede/pilar)', p: { dist: 0.05 } },   // [148ª]
      { id: 'omega', kind: 'supOmega', rotulo: 'Suporte ômega (fixação direta)', p: { lado: 'piso' } },
      { id: 'suporte-vertical', kind: 'supVertical', rotulo: 'Suporte vertical de parede', p: { dist: 0.03 } },
      { id: 'pedestal', kind: 'supPedestal', rotulo: 'Pedestal de piso (perfilado + sapata)', p: { alt: 0.4 } },
      { id: 'vergalhao', kind: 'vergalhao', rotulo: 'Vergalhão rosca total 1/4" (1 m)', p: { L: 1 } },
      { id: 'chumbador', kind: 'chumbador', rotulo: 'Chumbador CB 1/4" (com porca e arruela)', p: {} },
    ],
  };
  const PREFIXO_FIXACAO = 'sp';

  /** Tipos de SUPORTE escolhidos automaticamente pelo roteador (ver ct-route.js SupportPlanner). */
  const SUPORTES = {
    suspensao: { rotulo: 'Suspensão por vergalhão (tirante) ancorado no teto/laje/viga' },
    trapezio: { rotulo: 'Suspensão dupla (2 vergalhões + travessa de perfilado)' },
    maoFrancesa: { rotulo: 'Mão francesa de parede/pilar' },
    balanco: { rotulo: 'Suporte balanço (braço em balanço na parede/pilar)' },   // [148ª]
    omegaTeto: { rotulo: 'Suporte ômega (eletrocalha encostada no teto)' },
    omegaPiso: { rotulo: 'Suporte ômega (eletrocalha apoiada no piso)' },
    pedestal: { rotulo: 'Pedestal de piso (perfilado + sapata)' },
    vertical: { rotulo: 'Suporte vertical de parede (trecho vertical)' },
    noAr: { rotulo: 'Sem superfície próxima: suspensão com valores padrão ("no ar")' },
    direta: { rotulo: 'Canaleta parafusada direto na superfície (bucha + parafuso)' },   // [147ª]
    noArC: { rotulo: 'Canaleta sem superfície encostada (fixação "no ar")' },
    noArV: { rotulo: 'Trecho vertical sem parede próxima ("no ar")' },
  };

  /** [148ª rodada] Fixação PREFERIDA da rota (painel/cabeçalho). 'auto' = o roteador decide pela superfície; as demais são usadas quando a superfície
   *  necessária existe (teto para suspensão, parede/pilar para mão francesa/balanço, piso para pedestal) — senão volta à escolha automática. */
  const PREFERENCIAS_SUPORTE = [['auto', 'Automático (pela superfície)'], ['suspensao', 'Suspensão por vergalhão'], ['trapezio', 'Suspensão dupla (trapézio)'], ['maoFrancesa', 'Mão francesa'], ['balanco', 'Suporte balanço'], ['omega', 'Ômega (encostada)'], ['pedestal', 'Pedestal de piso']];

  const MEDIDA = (s) => { const [w, h] = String(s).split('x').map(Number); return { Wmm: w || 100, Hmm: h || 50 }; };

  function medidasDe(familia, subtipo) {
    const F = FAMILIAS[familia]; if (!F) return [];
    return F.medidas[subtipo] || F.medidas._todas || [];
  }

  /** Configuração RESOLVIDA (metros) de uma peça/rota a partir do JSON salvo no objeto (`obj.calha`). Tudo que falta vem do padrão da família. */
  function resolver(calha) {
    const c = Object.assign({}, calha || {});
    const F = FAMILIAS[c.familia] || FAMILIAS.eletrocalha;
    c.familia = F.id;
    if (!F.subtipos[c.subtipo]) c.subtipo = F.padrao.subtipo;
    const lista = medidasDe(F.id, c.subtipo);
    if (lista.indexOf(c.medida) < 0) c.medida = lista.indexOf(F.padrao.medida) >= 0 ? F.padrao.medida : lista[0];
    const { Wmm, Hmm } = MEDIDA(c.medida), st = F.subtipos[c.subtipo];
    const r = {
      familia: F.id, subtipo: c.subtipo, medida: c.medida, rotuloFamilia: F.rotulo, rotuloSubtipo: st.rotulo,
      W: Wmm / 1000, H: Hmm / 1000, Wmm, Hmm,
      t: (F.id === 'eletrocalha' ? (+c.chapaMm || chapaPorLargura(Wmm)) : F.id === 'perfilado' ? F.chapaMm : F.paredeMm) / 1000,
      aba: F.id === 'eletrocalha' ? st.aba : null, abaM: (F.abaMm || 0) / 1000,
      perfurada: !!st.perfurada, recorte: st.recorte || null,
      tampa: c.tampa == null ? !!F.padrao.tampa : !!c.tampa,
      divisor: !!c.divisor,
      raioInterno: (c.raioInternoMm != null ? +c.raioInternoMm : F.raioInternoMm) / 1000,
      barra: +c.barraM > 0.2 ? +c.barraM : F.barraM,
      cor: c.cor != null ? c.cor : (st.cor != null ? st.cor : F.cor),
      // [148ª rodada] curvas das ELETROCALHAS com recortes a 45° (trechos retos em meia-esquadria) — o padrão; 'raio' = curva lisa (arco)
      curvas: F.id === 'eletrocalha' ? (c.curvas === 'raio' ? 'raio' : 'chanfro') : 'raio',
      chanfro: F.id === 'eletrocalha' && c.curvas !== 'raio',
      // [148ª rodada] fixação preferida da rota ('auto' = o roteador escolhe) e otimização de malha ("extra lowpoly" das configurações 3D)
      suporte: c.suporte || 'auto',
      lowpoly: !!c.lowpoly,
      F, st,
    };
    return r;
  }

  /** Lista plana de todas as peças do catálogo de Objetos: [{ key, familia, peca }]. */
  function todas() {
    const out = [];
    Object.keys(PECAS).forEach((fam) => {
      const pre = fam === 'fixacao' ? PREFIXO_FIXACAO : FAMILIAS[fam].prefixo;
      PECAS[fam].forEach((p) => out.push({ key: 'ct-' + pre + '-' + p.id, familia: fam, peca: p }));
    });
    return out;
  }
  let _porChave = null;
  function porChave(key) {
    if (!_porChave) { _porChave = {}; todas().forEach((e) => { _porChave[e.key] = e; }); }
    return _porChave[key] || null;
  }

  const API = { FAMILIAS, PECAS, SUPORTES, PREFERENCIAS_SUPORTE, BITOLAS, PREFIXO_FIXACAO, chapaPorLargura, MEDIDA, medidasDe, resolver, todas, porChave };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CTCatalog = API;
})(typeof window !== 'undefined' ? window : globalThis);
