/* js/cabletray/ct-types.js — [147ª rodada] INTEGRAÇÃO do CableTraySystem com o app (catálogo de Objetos, Mapa 2D, Ver em 3D, painel de propriedades).
 *
 *   • Cada peça de CTCatalog.todas() vira um TIPO de objeto ('ct-ec-curva-h90', 'ct-pf-emenda-x', 'ct-sp-mao-francesa', …) — aparece no catálogo
 *     "Ferramentas › Objetos" (2D) e na lista de objetos do 3D, nas categorias novas "Eletrocalhas", "Perfilados", "Canaletas" e "Suportes e fixação".
 *   • 'ct-ec-rota' / 'ct-pf-rota' / 'ct-cn-rota' = ROTA AUTOMÁTICA (InfrastructureRoute) desenhada ponto a ponto (ver ct-draw.js).
 *
 * JSON do objeto (só o que difere de um objeto comum):  obj.calha = { familia, subtipo, medida, tampa, divisor, chapaMm, raioInternoMm, emPe (peça avulsa em pé),
 *   e — nas rotas — pontos: [[dx, dz, dy], …] (m, relativos ao centro x/y do objeto e à elevação), espacamento, fixacao ('raycast'|'andar'|'nenhuma'),
 *   terminais, emendas, orientacao ('teto'|'parede') }.  A caixa do objeto (largura × profundidade × altura) é recalculada da geometria — as medidas
 *   vêm da medida COMERCIAL (ex.: 200×100), não do gizmo.
 *
 * 2D e 3D usam os MESMOS dados: o 2D desenha a pegada da própria geometria (peças) ou da análise da rota (barras, curvas, subidas, suportes); o 3D monta a malha.
 */
(function () {
  'use strict';
  const CAT = window.CTCatalog, K = window.CTKernel, P = window.CTPieces, RT = window.CTRoute, V = K.V;
  const ehCT = (t) => typeof t === 'string' && t.indexOf('ct-') === 0;
  const ehRota = (t) => /^ct-(ec|pf|cn|ed|af|aq)-rota$/.test(t || '');
  const ehPecaFixa = (t) => /^ct-(ec|pf|cn|ed|af|aq)-peca$/.test(t || '');   // [150ª] peça que veio de uma rota com o roteamento desligado   // [149ª] + eletroduto (ed), água fria (af), água quente (aq)
  const FAM_DE_PREFIXO = { ec: 'eletrocalha', pf: 'perfilado', cn: 'canaleta', sp: 'fixacao', ed: 'eletroduto', af: 'agua-fria', aq: 'agua-quente', ha: 'hidraulica' };
  const TB = window.CTTubos;   // [149ª rodada] eletrodutos e tubulações (ct-tubos.js)
  const ehTuboFam = (fam) => !!(TB && TB.ehTubo(fam));
  const prefixoDe = (tipo) => (String(tipo).split('-')[1] || 'ec');
  const familiaDe = (tipo) => FAM_DE_PREFIXO[prefixoDe(tipo)] || 'eletrocalha';
  const r3 = (n) => Math.round(n * 1000) / 1000;
  /** [148ª rodada] titles explicativos (pedido: "coloque sempre titles explicativos [...] o title pode dizer que é 150mm x 100mm. Também, informar o que é
   *  largura e o que é extensão"). */
  const TITULO_MEDIDA_GERAL = 'Medida comercial = LARGURA × ALTURA da seção, em mm. Largura: distância entre as duas paredes laterais (o fundo onde os cabos deitam). Altura: altura das paredes/abas. A EXTENSÃO (comprimento) não faz parte da medida: na peça avulsa é o comprimento da própria peça; na rota é o trajeto desenhado, montado com barras comerciais (3 m eletrocalha/perfilado, 2 m canaleta).';
  const TITULO_MEDIDA = (m) => { const [w, h] = String(m).split('x'); return `${w} mm de largura × ${h} mm de altura (a extensão é o comprimento ao longo do trajeto)`; };
  const TITULO_SUBTIPO = (fam, k) => ({
    'perf-c': 'Chapa perfurada (furos de ventilação/fixação na base), abas viradas para DENTRO (tipo C).', 'perf-u': 'Chapa perfurada, bordas viradas para FORA (tipo U, sem abas internas).',
    'lisa-c': 'Chapa lisa (sem furos), abas viradas para DENTRO (tipo C).', 'lisa-u': 'Chapa lisa, bordas viradas para FORA (tipo U).',
    perf: 'Perfilado perfurado (furos oblongos na base e nas laterais, para fixar acessórios).', liso: 'Perfilado liso (sem furos).',
    lisa: 'Canaleta lisa de PVC, com tampa de encaixe (instalação aparente).', aberto: 'Canaleta de recorte ABERTO (dedos sem ponte — painéis elétricos).', fechado: 'Canaleta de recorte FECHADO (dedos com ponte no topo — painéis elétricos).',
  }[k] || '');

  /** Configuração "atual" por família (escolhida no cabeçalho 2D/3D) — vale para as próximas peças/rotas colocadas, até recarregar a página. */
  const ESTADO = {
    eletrocalha: { familia: 'eletrocalha', subtipo: 'perf-c', medida: '200x100', tampa: false, curvas: 'chanfro' },
    perfilado: { familia: 'perfilado', subtipo: 'perf', medida: '38x38', tampa: false },
    canaleta: { familia: 'canaleta', subtipo: 'lisa', medida: '50x20', tampa: true },
    rota: { altura: { eletrocalha: 2.4, perfilado: 2.6, canaleta: 0.3 }, espacamento: 1.5, fixacao: 'raycast', terminais: true, emendas: true, suporte: 'auto', instalacao: undefined, abracadeira: undefined },
  };
  // [149ª] estado das famílias de tubo (cabeçalho) e alturas padrão do EIXO do tubo
  if (TB) { Object.keys(TB.ESTADO).forEach((k) => { ESTADO[k] = Object.assign({}, TB.ESTADO[k]); }); Object.assign(ESTADO.rota.altura, TB.ALTURAS); }

  // ─────────────────────────── geometria de uma PEÇA avulsa (cache por assinatura) ───────────────────────────
  const _cacheMB = new Map();
  function cfgDe(obj) {
    const fam = familiaDe(obj.tipo), c = Object.assign({}, fam === 'fixacao' ? { familia: 'eletrocalha', subtipo: 'perf-c', medida: '100x50' } : ESTADO[fam], obj.calha || {});
    if (fam !== 'fixacao') c.familia = fam;
    // [150ª rodada] COR = MATERIAL do corpo (calha/perfilado/canaleta/tubo): `obj.cor` (painel › Preenchimento) vira a cor do material do corpo —
    //   suportes, caixas, conduletes, abraçadeiras e conexões de metal mantêm os seus. Sem `obj.cor`: cor comercial do tipo escolhido.
    if (fam !== 'fixacao' && typeof obj.cor === 'string' && /^#[0-9a-fA-F]{6}$/.test(obj.cor)) c.cor = parseInt(obj.cor.slice(1), 16);
    return c;
  }
  /** [150ª] Material "de fábrica" do objeto (para o painel mostrar a cor/rugosidade/metálico REAIS quando o usuário ainda não mudou nada). */
  function materialPadrao(obj) {
    const fam = familiaDe(obj.tipo), base = Object.assign({}, obj, { cor: undefined }), R = CAT.resolver(cfgDe(base)), hex = (n) => '#' + ((n >>> 0) & 0xffffff).toString(16).padStart(6, '0');
    if (fam === 'fixacao') return { cor: '#a3aab2', rugosidade: 0.5, metalico: 0.28, titleCor: 'Cor do MATERIAL da peça de fixação (aço galvanizado = #a3aab2). Trocar a cor aplica um material novo com essa cor em toda a peça.' };
    const metal = R.tubo ? R.material === 'metal' : fam !== 'canaleta';
    return { cor: hex(R.cor), rugosidade: metal ? (R.tubo ? 0.38 : 0.5) : (R.material === 'ppr' ? 0.45 : 0.6), metalico: metal ? (R.tubo ? 0.6 : 0.28) : 0,
      titleCor: `Cor do MATERIAL do corpo (${R.tubo ? 'tubo e suas conexões' : (CAT.FAMILIAS[fam] || {}).rotulo || 'peça'}): trocar a cor aplica um material novo com essa cor. A cor que já vem marcada é a do tipo comercial escolhido (${R.rotuloSubtipo || ''}: ${hex(R.cor)}). Suportes, caixas, conduletes, abraçadeiras e registros mantêm os seus materiais. Rugosidade, metálico, opacidade e textura (🧪 Material 3D) também valem só para o corpo.` };
  }
  /** [150ª] Gancho do Engine3D (_applyObjMaterialOverride): aplica cor/rugosidade/metálico/opacidade/textura só aos materiais do CORPO (userData.ctCorpo). */
  const _texCache = new Map();
  function aplicarMaterial(engine, obj, nos) {
    const fixa = familiaDe(obj.tipo) === 'fixacao', temCor = typeof obj.cor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.cor);
    if (!temCor && obj.rugosidade == null && obj.metalico == null && obj.opacidade == null && !obj.texturaUrl) return;
    const THREE = engine.THREE, cl = (v) => Math.max(0, Math.min(1, +v));
    let tex = null;
    if (obj.texturaUrl) { tex = _texCache.get(obj.texturaUrl); if (!tex) { tex = new THREE.TextureLoader().load(obj.texturaUrl); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.userData = { compartilhado: true }; _texCache.set(obj.texturaUrl, tex); if (_texCache.size > 30) _texCache.delete(_texCache.keys().next().value); } }
    (nos || []).forEach((no) => no && no.traverse && no.traverse((n) => {
      if (!n.isMesh || !n.material) return;
      (Array.isArray(n.material) ? n.material : [n.material]).forEach((m) => {
        if (!m || !(fixa || (m.userData && m.userData.ctCorpo))) return;
        if (temCor && fixa && m.color) m.color.set(obj.cor);   // fixação avulsa: a peça inteira é o "corpo"
        if (obj.rugosidade != null && 'roughness' in m) m.roughness = cl(obj.rugosidade);
        if (obj.metalico != null && 'metalness' in m) m.metalness = cl(obj.metalico);
        if (obj.opacidade != null) { const op = cl(obj.opacidade); m.transparent = op < 1; m.opacity = op; m.depthWrite = op >= 1; }
        if (tex && !m.alphaMap) { m.map = tex; m.needsUpdate = true; }
      });
    }));
  }
  /** [380ª V8] tampão tirado com o E: vai para o lado do cano, preso pela cordinha (as bocas da peça continuam onde estavam) */
  function tirarTampao380(mb) {
    const Q = mb.portas378, q = Q && Q[0]; if (!q) return; const n = q.n, pe = Math.abs(n[1]) > 0.7, l = pe ? [1, 0, 0] : [-n[2], 0, n[0]], mat = Object.keys(mb.baldes)[0], r = Math.max(0.012, (+q.de || 25) / 2000), k = 2 * r + 0.016, d = [n[0] * 0.03 + l[0] * k, n[1] * 0.03, n[2] * 0.03 + l[2] * k];
    mb.transformar([1, 0, 0], [0, 1, 0], [0, 0, 1], d); mb.portas378 = Q; const a = [q.p[0] + n[0] * 0.03, q.p[1] + n[1] * 0.03, q.p[2] + n[2] * 0.03], p0 = [a[0] + l[0] * r * 0.9, a[1], a[2] + l[2] * r * 0.9], p1 = [a[0] + l[0] * (k - r * 0.9), a[1], a[2] + l[2] * (k - r * 0.9)]; if (mat) mb.cilindro(mat, p0, p1, 0.0014, 6, false);
  }
  function mbPeca(obj) {
    if (ehPecaFixa(obj.tipo)) return mbPecaFixa(obj);   // [150ª] peça de rota "solta" (roteamento desligado)
    const e = CAT.porChave(obj.tipo); if (!e) return null;
    const ab378 = obj.abertos || {}, vivo378 = {}; if (ab378.tampa378) vivo378.tampaAberta = true; if (ab378.registro364 === false) vivo378.fechado = true; const solto380 = !!ab378.tampao380 && /cap$/.test(obj.tipo);   // [378ª] tampa da caixa d'água e alavanca/volante do registro mudam com o E
    const calha = cfgDe(obj), sig = obj.tipo + '|' + JSON.stringify(calha) + (vivo378.tampaAberta ? '|t' : '') + (vivo378.fechado ? '|f' : '') + (solto380 ? '|s' : '');
    let mb = _cacheMB.get(sig);
    if (!mb) {
      mb = P.construirAvulsa(e.peca.kind, CAT.resolver(calha), Object.assign({}, e.peca.p || {}, (obj.calha && obj.calha.p) || {}, vivo378));
      if (calha.emPe) {   // peça avulsa "em pé": o eixo X da peça vira o Y (ex.: trecho reto vertical, curva de subida virada)
        mb.transformar([0, 1, 0], [-1, 0, 0], [0, 0, 1], [0, 0, 0]);
        const cx = (mb.min[0] + mb.max[0]) / 2, cz = (mb.min[2] + mb.max[2]) / 2; mb.transformar([1, 0, 0], [0, 1, 0], [0, 0, 1], [-cx, -mb.min[1], -cz]);
      }
      if (solto380) tirarTampao380(mb);
      if (_cacheMB.size > 300) _cacheMB.clear();
      _cacheMB.set(sig, mb);
    }
    return mb;
  }

  // ─────────────────────────── [150ª rodada] DESLIGAR / RELIGAR ROTEAMENTO ───────────────────────────
  /* "Pra todos os sistemas de roteamento implementados, deve haver uma opção para que deixe de ser um sistema roteado [...] ficam como peças postas do
   * cenário (como se tivessem sido colocadas uma a uma)." A rota é montada uma última vez GRAVANDO cada peça que ela constrói (CTPieces.gravar: barras,
   * curvas, emendas, terminais, tês, suportes, vergalhões, chumbadores; nos tubos: barras, luvas, curvas, joelhos, reduções, tês, caps, caixas,
   * conduletes, abraçadeiras, o flexível inteiro). Cada receita vira UM objeto do mapa ('ct-<família>-peca') com a peça exata, no mesmo lugar, que se
   * move/gira/apaga sozinho como qualquer objeto. As peças ficam num GRUPO (🔗) e guardam a rota de origem — "Religar roteamento" volta a rota. */
  const ROTULO_PECA = { reta: 'Barra reta', varrerSecao: 'Curva', torcao: 'Curva de inversão', inversao: 'Curva de inversão', juncaoV: 'Junção vertical (curva de inversão sem torção)', teH: 'Tê horizontal',
    teV: 'Tê vertical', reducao: 'Redução', desvio: 'Desvio', juncao: 'Junção', terminal: 'Terminal', emenda: 'Emenda (tala)', emendaI: 'Emenda I / luva', emendaPlana: 'Emenda plana', caixa: 'Caixa',
    saida: 'Saída', flange: 'Flange', tampa: 'Tampa', divisor: 'Divisor', vergalhao: 'Vergalhão (tirante)', chumbador: 'Chumbador', supSuspensao: 'Suporte suspensão', supTrapezio: 'Suporte trapézio',
    supMaoFrancesa: 'Mão francesa', supBalanco: 'Suporte balanço', supOmega: 'Suporte ômega', supVertical: 'Suporte vertical', supPedestal: 'Pedestal', placa: 'Chapa',
    'tb.tubo': 'Tubo (barra)', 'tb.varrerCirculo': 'Tubo (trecho com barriga)', 'tb.luva': 'Luva', 'tb.curvaEd': 'Curva para eletroduto', 'tb.joelho': 'Joelho', 'tb.reducao': 'Bucha de redução',
    'tb.te': 'Tê', 'tb.cap': 'Cap', 'tb.buchaArruela': 'Bucha e arruela', 'tb.caixa': 'Caixa de passagem', 'tb.condulete': 'Condulete', 'tb.abracadeira': 'Abraçadeira', 'tb.flexivel': 'Eletroduto flexível' };
  const pareceC = (v) => !!(v && typeof v === 'object' && !Array.isArray(v) && typeof v.familia === 'string' && 'W' in v && 'H' in v);
  const r6 = (n) => Math.round(n * 1e6) / 1e6;
  /** Argumentos vivos → JSON: números arredondados, funções fora, a configuração da peça (c) vira { $c: só o que difere da base resolvida }. */
  function serArgs(v, base) {
    if (typeof v === 'number') return r6(v);
    if (typeof v === 'function' || v === undefined) return undefined;
    if (Array.isArray(v)) return v.map((x) => { const y = serArgs(x, base); return y === undefined ? null : y; });
    if (v && typeof v === 'object') {
      if (pareceC(v)) { const d = {}; Object.keys(v).forEach((k) => { if (k === 'F' || k === 'st' || typeof v[k] === 'function') return; const a = JSON.stringify(v[k]), b = JSON.stringify(base[k]); if (a !== b) d[k] = serArgs(v[k], base); }); return { $c: d }; }
      const o = {}; Object.keys(v).forEach((k) => { const y = serArgs(v[k], base); if (y !== undefined) o[k] = y; }); return o;
    }
    return v;
  }
  function desArgs(v, base) {
    if (Array.isArray(v)) return v.map((x) => desArgs(x, base));
    if (v && typeof v === 'object') { if (v.$c) return Object.assign({}, base, v.$c); const o = {}; Object.keys(v).forEach((k) => { o[k] = desArgs(v[k], base); }); return o; }
    return v;
  }
  const CAMPOS_ROTA = ['pontos', 'nv', 'nn', 'bitolas', 'receita', 'rotaOrigem', 'contornar', 'bocas', 'mont'];
  function calhaBaseDe(calha) { const c = Object.assign({}, calha || {}); CAMPOS_ROTA.forEach((k) => delete c[k]); return c; }
  /** Malha (centrada, chão em y = 0) de uma peça fixa — reprodução exata da receita gravada. */
  function mbPecaFixa(obj) {
    const cal = obj.calha || {}, rc = cal.receita; if (!rc) return null;
    const sig = obj.tipo + '|' + JSON.stringify(cfgDe(obj));
    let mb = _cacheMB.get(sig);
    if (!mb) {
      const base = CAT.resolver(cfgDe(Object.assign({}, obj, { calha: calhaBaseDe(cal) })));
      mb = new K.MeshBuilder();
      [rc].concat(rc.mais || []).forEach((x) => { try { P.reproduzir(mb, x.f, desArgs(x.a || [], base)); } catch (e) { console.warn('[CableTray] peça fixa:', e); } });   // [377ª] rc.mais = o que vem junto da peça montada (pontas retas de encaixe e tala)
      const t = rc.t || [0, 0, 0]; if (isFinite(mb.min[0])) mb.transformar([1, 0, 0], [0, 1, 0], [0, 0, 1], t);
      if (_cacheMB.size > 300) _cacheMB.clear();
      _cacheMB.set(sig, mb);
    }
    return mb;
  }
  function rotuloReceita(f, args, c) {
    let r = ROTULO_PECA[f] || f;
    try {
      if (f === 'reta' && typeof args[2] === 'number') r += ' ' + args[2].toFixed(2).replace('.', ',') + ' m';
      if (f === 'tb.tubo' && Array.isArray(args[1]) && Array.isArray(args[2])) r += ' ' + V.dist(args[1], args[2]).toFixed(2).replace('.', ',') + ' m';
      if (f === 'tb.condulete' && TB) r = 'Condulete tipo ' + TB.tipoCondulete(args[2] || [], args[3]);
      if (f === 'tb.caixa') r = args[3] === 'oct' ? 'Caixa octogonal 4×4"' : 'Caixa ' + String(args[3] || '4x2').replace('x', '×') + '"';
      if (f === 'tb.abracadeira') r = 'Abraçadeira tipo ' + (args[5] || 'D');
      if (f === 'tb.joelho' && args[6] && args[6].latao) r = 'Joelho azul 90° com bucha de latão (ponto de consumo)';
      if (c && c.tubo && /^tb\.(tubo|luva|joelho|te|cap|curvaEd)$/.test(f)) {   // bitola pelo diâmetro da própria peça (redução muda a bitola no meio da rota)
        const k = (c.bitolas || []).find((b) => { const d = c.bitolaDe && c.bitolaDe(b); return d && Math.abs(d.D - c.D) < 1e-4; });
        r += ' — ' + (k ? c.bitolaDe(k).rot : (c.rotuloBitola || c.medida));
      }
      else if (c && !c.tubo && /^(reta|varrerSecao|terminal|emenda|emendaI|teH|juncaoV)$/.test(f)) r += ' — ' + String(c.medida).replace('x', '×') + ' mm';
    } catch (_) { /* rótulo simples */ }
    return r;
  }
  /** Ambiente para os suportes ao "congelar" a rota: o raycaster do Ver em 3D aberto (mesmas superfícies do 3D) ou a altura do andar. */
  function ambienteParaCongelar(obj, map) {
    try {
      const v = window.View3D, eng = v && v._engine;
      if (eng && eng._group && v._map && map && v._map.id === map.id) {
        const g = eng._group.children.find((n) => n.userData && n.userData.ctRotaObj && n.userData.pick && n.userData.pick.ref && n.userData.pick.ref.id === obj.id);
        if (g) return ambienteDoMotor(eng, obj, g);
      }
    } catch (_) { /* sem 3D */ }
    const alt = (map && map.alturaPiso) || 2.8, e = obj.elevacao || 0;
    return { andar() { return { pisoY: -e, tetoY: alt - e }; } };
  }
  /** Gera as peças soltas de uma rota (objetos prontos para entrar no mapa). Não mexe no mapa. */
  function pecasDaRota(obj, map) {
    const o = opcRota(obj), pre = prefixoDe(obj.tipo), tipo = 'ct-' + pre + '-peca';
    const r = novaRota(null, Object.assign(o, { semMalha: false, suportes: o.suportes !== false }));
    const amb = ambienteParaCongelar(obj, map);
    const receitas = P.gravar(() => { r.gerarGeometria(); if (r.opc.suportes !== false) r.gerarSuportes(amb); });
    const base = r.cfg, calhaBase = calhaBaseDe(obj.calha), a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), e = obj.elevacao || 0;
    const grupoId = obj.grupoId || ('grp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
    const origem = JSON.parse(JSON.stringify(obj));
    const out = [];
    receitas.forEach((rc, i) => {
      const args = serArgs(rc.a, base);
      const mb = new K.MeshBuilder();
      try { P.reproduzir(mb, rc.f, desArgs(args, base)); } catch (err) { console.warn('[CableTray] receita', rc.f, err); return; }
      if (!isFinite(mb.min[0])) return;   // peça vazia (ex.: trecho curto demais)
      const cx = (mb.min[0] + mb.max[0]) / 2, cz = (mb.min[2] + mb.max[2]) / 2, y0 = mb.min[1];
      const c0 = args[0] && args[0].$c ? Object.assign({}, base, args[0].$c) : base;
      out.push({
        tipo, x: r3(obj.x + cx * co - cz * si), y: r3(obj.y + cx * si + cz * co), elevacao: r3(e + y0), angulo: a,
        largura: r3(mb.max[0] - mb.min[0]), profundidade: r3(mb.max[2] - mb.min[2]), altura: r3(mb.max[1] - mb.min[1]),
        forma: 'retangulo', semY0: true, piso: obj.piso || 0, layerId: obj.layerId, grupoId,
        nome: rotuloReceita(rc.f, rc.a, c0) + ' (' + (i + 1) + ')',
        calha: Object.assign({}, calhaBase, { receita: { f: rc.f, a: args, t: [r6(-cx), r6(-y0), r6(-cz)] }, rotaOrigem: origem }),
        ...(obj.cor ? { cor: obj.cor } : {}), ...(obj.rugosidade != null ? { rugosidade: obj.rugosidade } : {}), ...(obj.metalico != null ? { metalico: obj.metalico } : {}),
      });
    });
    return out;
  }
  /** Avisa o 2D/3D abertos que o mapa mudou (objetos entraram/saíram). */
  async function mapaMudou(ctx) {
    try {
      if (ctx && typeof ctx._afterMapMutated === 'function') await ctx._afterMapMutated({});
      else if (ctx && typeof ctx._saveMap === 'function') { await ctx._saveMap('ct-roteamento'); ctx._redrawDirty = true; }
    } catch (e) { console.warn('[CableTray] salvar:', e); }
  }
  /** "Desligar roteamento": troca a rota pelas peças soltas (com desfazer). */
  async function desligarRoteamento(ctx, obj) {
    const map = ctx && ctx._map; if (!map || !ehRota(obj.tipo)) return 0;
    const idx = map.objects.findIndex((o) => o.id === obj.id); if (idx < 0) return 0;
    const pecas = pecasDaRota(map.objects[idx], map); if (!pecas.length) return 0;
    const rota = map.objects[idx], novos = pecas.map((p) => { const { tipo, x, y, ...ex } = p; const o = window.Mapping.addObject(map, x, y, tipo, ex); Object.assign(o, { elevacao: p.elevacao, largura: p.largura, profundidade: p.profundidade, altura: p.altura, grupoId: p.grupoId, piso: p.piso }); return o; });
    // as peças entram no lugar da rota (mesma posição na lista de desenho)
    map.objects = map.objects.filter((o) => o !== rota && novos.indexOf(o) < 0); map.objects.splice(idx, 0, ...novos);
    _cache2D.delete(rota.id); _suportes3D.delete(rota.id);
    if (ctx._closePanel) try { ctx._closePanel(); } catch (_) { /* ignora */ }
    await mapaMudou(ctx);
    if (window.History) window.History.push({
      label: 'Desligar roteamento (' + novos.length + ' peças)',
      undo: async () => { map.objects = map.objects.filter((o) => novos.indexOf(o) < 0); map.objects.splice(Math.min(idx, map.objects.length), 0, rota); await mapaMudou(ctx); },
      redo: async () => { map.objects = map.objects.filter((o) => o !== rota); map.objects.splice(Math.min(idx, map.objects.length), 0, ...novos); await mapaMudou(ctx); },
    });
    if (window.Utils && Utils.toast) Utils.toast('Roteamento desligado: ' + novos.length + ' peças soltas no lugar da rota (grupo 🔗). Ctrl+Z desfaz.', { type: 'ok', duration: 3200 });
    return novos.length;
  }
  /** "Religar roteamento" (a partir de uma peça): apaga as peças do mesmo grupo vindas da mesma rota e devolve a rota original. */
  async function religarRoteamento(ctx, obj) {
    const map = ctx && ctx._map, org = obj && obj.calha && obj.calha.rotaOrigem; if (!map || !org) return false;
    const irmas = map.objects.filter((o) => ehPecaFixa(o.tipo) && o.calha && o.calha.rotaOrigem && o.calha.rotaOrigem.id === org.id && o.grupoId === obj.grupoId);
    const idx = Math.max(0, map.objects.indexOf(irmas[0]));
    const rota = JSON.parse(JSON.stringify(org));
    if (map.objects.some((o) => o.id === rota.id)) rota.id = (window.Utils && Utils.uid) ? Utils.uid('obj') : rota.id + '_r';
    map.objects = map.objects.filter((o) => irmas.indexOf(o) < 0); map.objects.splice(Math.min(idx, map.objects.length), 0, rota);
    if (ctx._closePanel) try { ctx._closePanel(); } catch (_) { /* ignora */ }
    await mapaMudou(ctx);
    if (window.History) window.History.push({
      label: 'Religar roteamento',
      undo: async () => { map.objects = map.objects.filter((o) => o !== rota); map.objects.splice(Math.min(idx, map.objects.length), 0, ...irmas); await mapaMudou(ctx); },
      redo: async () => { map.objects = map.objects.filter((o) => irmas.indexOf(o) < 0); map.objects.splice(Math.min(idx, map.objects.length), 0, rota); await mapaMudou(ctx); },
    });
    if (window.Utils && Utils.toast) Utils.toast('Roteamento religado: a rota voltou (' + irmas.length + ' peças soltas removidas). Ctrl+Z desfaz.', { type: 'ok', duration: 3000 });
    return true;
  }

  // ─────────────────────────── ROTA: pontos (mundo) ⇄ objeto ───────────────────────────
  /** Pontos da rota em coordenadas LOCAIS do objeto [x, y, z] (sem o ângulo — o ângulo vai na transformação do grupo/contexto 2D). */
  function pontosLocais(obj) { return ((obj.calha && obj.calha.pontos) || []).map((p) => [+p[0] || 0, +p[2] || 0, +p[1] || 0]); }
  /** Pontos no MUNDO {x, z, y} (y absoluto, sem o andar). */
  function pontosMundo(obj) {
    const a = obj.angulo || 0, c = Math.cos(a), s = Math.sin(a), e = obj.elevacao || 0;
    return pontosLocais(obj).map((p) => ({ x: obj.x + p[0] * c - p[2] * s, z: obj.y + p[0] * s + p[2] * c, y: e + p[1] }));
  }
  /** [147ª] Hit-test 2D da ROTA (como a parede/guarda-corpo livre): só a FAIXA da calha conta, não a caixa envolvente.
   *  (wx, wz) = ponto do mundo; tolM = folga em metros. Devolve true/false. */
  function acerta2D(obj, wx, wz, tolM) {
    const pts = pontosMundo(obj), R = CAT.resolver(cfgDe(obj)), meio = R.W / 2 + (tolM || 0);
    if (pts.length === 1) return Math.hypot(wx - pts[0].x, wz - pts[0].z) <= meio;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
      const t = L2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((wx - a.x) * dx + (wz - a.z) * dz) / L2));
      if (Math.hypot(wx - (a.x + dx * t), wz - (a.z + dz * t)) <= meio) return true;
    }
    return false;
  }
  /** Campos do objeto a partir de pontos do mundo {x, z, y}: centro, caixa, elevação e `calha.pontos` relativos. */
  function specDeRota(pts, calha, W, H) {
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), ys = pts.map((p) => p.y || 0);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs), elev = Math.min(...ys), maxY = Math.max(...ys);
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    return {
      x: r3(cx), y: r3(cz),
      extra: { forma: 'retangulo', angulo: 0, largura: r3(Math.max(0.1, maxX - minX + W)), profundidade: r3(Math.max(0.1, maxZ - minZ + W)), altura: r3(Math.max(0.05, maxY - elev + H)), elevacao: r3(elev), semY0: true,
        calha: Object.assign({}, calha, { pontos: pts.map((p) => [r3(p.x - cx), r3(p.z - cz), r3((p.y || 0) - elev)]) }) },
    };
  }
  /** [148ª] Mapa que contém o objeto (2D aberto, 3D aberto ou o do motor). */
  /* [378ª] "meça gargalos": numa planta com 330 rotas e 8.000 objetos, cada quadro do mapa 2D procurava cada rota na lista inteira (6 vezes por
   *  rota) e refazia a assinatura de TODAS as rotas para cada uma: 0,4 s por quadro. Agora a posição do objeto na lista fica guardada e as relações são
   *  calculadas uma vez por quadro (quadro2D, no fim deste arquivo). */
  const _onde = new WeakMap(); let _q2d = null;
  function mapaDe(obj) {
    const cands = [window.MapView && window.MapView._map, window.View3D && window.View3D._map, window.View3D && window.View3D._engine && window.View3D._engine.mapData];
    const g = obj && typeof obj === 'object' ? _onde.get(obj) : null; if (g && cands.indexOf(g[0]) >= 0 && g[0].objects && g[0].objects[g[1]] === obj) return g[0];
    for (const m of cands) if (m && Array.isArray(m.objects)) { const i = m.objects.indexOf(obj); if (i >= 0) { _onde.set(obj, [m, i]); return m; } if (m.objects.some((o) => o && obj && o.id === obj.id)) return m; }
    return null;
  }
  /** [148ª rodada] DICAS de abertura dos trechos VERTICAIS — pedido: "a parte aberta [...] deve ficar voltada para outro lado para poder abrir/fechar a
   *  tampa e a abertura/tampa não ficar voltada para a parede". Para cada subida/descida: (1) a normal da parede mirada no 3D (calha.nv, gravada na
   *  criação) ou (2) a parede/pilar mais próximo no mapa (≤ 60 cm da face): abertura PARA FORA dela (a base encosta na parede). Coordenadas LOCAIS. */
  function dicasVerticais(obj) {
    const out = [], c = obj.calha || {}, a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a);
    (Array.isArray(c.nv) ? c.nv : []).forEach((h) => { if (Array.isArray(h) && h.length >= 4) out.push({ p: [+h[0], 0, +h[1]], n: [+h[2], 0, +h[3]] }); });
    const map = mapaDe(obj); if (!map) return out;
    const W = pontosMundo(obj), pl = pontosLocais(obj), piso = (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(obj) : (obj.piso || 0));   /* [378ª] andar de verdade: nos prédios de peças o objeto tem piso 0 e a parede tem o número do andar */
    for (let i = 0; i < W.length - 1; i++) {
      const A = W[i], B = W[i + 1];
      if (Math.hypot(A.x - B.x, A.z - B.z) > 0.03 || Math.abs(A.y - B.y) < 0.05) continue;
      if (out.some((h) => Math.hypot(h.p[0] - pl[i][0], h.p[2] - pl[i][2]) < 0.12)) continue;   // já tem dica explícita
      let melhor = null;
      (map.walls || []).forEach((w) => {
        if ((w.piso || 0) !== piso) return;
        const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L2 = dx * dx + dz * dz; if (L2 < 1e-9) return;
        const t = Math.max(0, Math.min(1, ((A.x - w.x1) * dx + (A.z - w.y1) * dz) / L2)), qx = w.x1 + dx * t, qz = w.y1 + dz * t, d = Math.hypot(A.x - qx, A.z - qz) - (w.espessura || 0.12) / 2;
        if (d <= 0.6 && d > -0.05 && (!melhor || d < melhor.d)) { const l = Math.hypot(A.x - qx, A.z - qz) || 1; melhor = { d, n: [(A.x - qx) / l, (A.z - qz) / l] }; }
      });
      (map.objects || []).forEach((o) => {
        if (!/^(pilar|coluna)$/.test(o.tipo || '') || (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o.piso || 0)) !== piso) return;
        const ca = Math.cos(o.angulo || 0), sa = Math.sin(o.angulo || 0), lx = (A.x - o.x) * ca + (A.z - o.y) * sa, lz = -(A.x - o.x) * sa + (A.z - o.y) * ca;
        const hx = (o.largura || o.raio * 2 || 0.3) / 2, hz = (o.profundidade || o.raio * 2 || 0.3) / 2, cx = Math.max(-hx, Math.min(hx, lx)), cz = Math.max(-hz, Math.min(hz, lz));
        const ddx = lx - cx, ddz = lz - cz, d = Math.hypot(ddx, ddz); if (d > 0.6 || d < 1e-6) return;
        if (!melhor || d < melhor.d) melhor = { d, n: [(ddx * ca - ddz * sa) / d, (ddx * sa + ddz * ca) / d] };
      });
      if (melhor) out.push({ p: pl[i], n: [melhor.n[0] * co + melhor.n[1] * si, 0, -melhor.n[0] * si + melhor.n[1] * co] });
    }
    return out;
  }
  // ─────────────────────────── [148ª rodada] RELAÇÕES ENTRE ROTAS (tês, cruzetas, contorno) ───────────────────────────
  /* Pedido: "Tês e cruzetas entre duas rotas diferentes devem ser criados automaticamente, também. Ao cruzarem-se no mesmo plano ZX, deve ser opcional
   * algum método para contornar e não passar por dentro."  Calculado para o MAPA inteiro de uma vez (cache pela assinatura de todas as rotas), em
   * coordenadas do MUNDO, e entregue a cada rota em coordenadas LOCAIS:
   *   • PONTA de uma rota B sobre um trecho reto de outra rota A (mesma família, mesma altura, ±15° de 90°) → A monta um TÊ ali; B recua até a boca da
   *     derivação e perde o terminal daquela ponta.
   *   • PONTAS coincidentes (mesma altura) → as duas pontas ficam "ligadas" (sem terminal; uma emenda as une).
   *   • CRUZAMENTO no mesmo plano (trechos retos, mesma altura, ±15° de 90°) → a rota de id menor monta uma CRUZETA; a outra deixa um vão.
   *     Com "Contornar cruzamentos" ligado numa delas, ESSA rota passa POR CIMA da outra: ganha 4 pontos (sobe a 45°, passa, desce a 45°) — sem cruzeta.
   */
  const _rel = new WeakMap();
  const MARGEM_TE = 0.3;   // distância mínima de um tê/cruzeta até as pontas do trecho (espaço das curvas)
  function relacoesDoMapa(map) {
    if (_q2d) { const r = _q2d.get(map); if (r) return r; const v = calcularRelacoes(map); _q2d.set(map, v); return v; }
    return calcularRelacoes(map);
  }
  function calcularRelacoes(map) {
    const rotas = (map.objects || []).filter((o) => ehRota(o.tipo));
    const MN = window.CTMontarN, montadas = MN ? (map.objects || []).filter((o) => o.calha && o.calha.bocas && ehPecaFixa(o.tipo)) : [];   // [377ª] peças montadas uma a uma: a rota que começa ou termina numa boca delas fica ligada (sem terminal)
    const sig = JSON.stringify(rotas.map((o) => [o.id, o.x, o.y, o.elevacao, o.angulo, o.piso, o.calha]).concat(montadas.map((o) => [o.id, o.x, o.y, o.elevacao, o.angulo, o.piso])));
    const c0 = _rel.get(map); if (c0 && c0.sig === sig) return c0.res;
    const res = new Map();
    const info = rotas.map((o) => { const c = cfgDe(o), R = CAT.resolver(c); return { o, R, fam: R.familia, piso: o.piso || 0, contornar: !R.tubo && !!(o.calha || {}).contornar, W: pontosMundo(o), tubo: !!R.tubo, instalacao: c.instalacao || (R.flexivel ? 'embutido' : 'aparente') }; });
    info.forEach((I) => res.set(I.o.id, { derivacoes: [], lacunas: [], recuoInicio: 0, recuoFim: 0, inicioLigado: false, fimLigado: false, pontosMundo: null }));
    const segsH = (W) => { const out = []; for (let i = 0; i < W.length - 1; i++) { const a = W[i], b = W[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L < 0.2 || Math.abs(b.y - a.y) > 0.01) continue; out.push({ i, a, b, L, ux: dx / L, uz: dz / L }); } return out; };
    const sen15 = Math.sin(15 * Math.PI / 180);
    // 1) CONTORNO: a rota com "contornar" sobe por cima de cada rota que cruza no mesmo plano
    info.forEach((C) => {
      if (!C.contornar) return;
      const novos = [C.W[0]];
      for (let i = 0; i < C.W.length - 1; i++) {
        const a = C.W[i], b = C.W[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), cruz = [];
        if (L > 0.2 && Math.abs(b.y - a.y) < 0.01) {
          const ux = dx / L, uz = dz / L;
          info.forEach((D) => {
            if (D === C || D.piso !== C.piso || (D.contornar && D.o.id > C.o.id)) return;   // as duas contornam: só a de id menor sobe
            segsH(D.W).forEach((sd) => {
              const den = ux * sd.uz - uz * sd.ux; if (Math.abs(den) < 0.2) return;
              const ex = sd.a.x - a.x, ez = sd.a.z - a.z, t = (ex * sd.uz - ez * sd.ux) / den, u = (ex * uz - ez * ux) / den;
              const folgaD = D.R.H + (D.R.tampa ? D.R.t : 0) + 0.04, dy = sd.a.y - a.y;
              if (dy > C.R.H + 0.02 || -dy > folgaD) return;                              // alturas não colidem
              const r = D.R.W / 2 / Math.abs(den) + 0.12, sobe = (sd.a.y + folgaD) - a.y;
              if (t - r - sobe < 0.15 || t + r + sobe > L - 0.15 || u < 0 || u > sd.L) return;
              cruz.push({ t, r, sobe });
            });
          });
        }
        cruz.sort((p, q) => p.t - q.t).forEach((k) => {
          const P = (tt, dyy) => ({ x: a.x + (b.x - a.x) * tt / L, z: a.z + (b.z - a.z) * tt / L, y: a.y + dyy });
          novos.push(P(k.t - k.r - k.sobe, 0), P(k.t - k.r, k.sobe), P(k.t + k.r, k.sobe), P(k.t + k.r + k.sobe, 0));
        });
        novos.push(b);
      }
      if (novos.length !== C.W.length) { C.W = novos; res.get(C.o.id).pontosMundo = novos; }
    });
    // 2) PONTAS: ligadas a outra ponta (sem terminal) ou a um trecho reto de outra rota (tê)
    info.forEach((B) => {
      const n = B.W.length; if (n < 2) return;
      [[0, 1, 'Inicio'], [n - 1, n - 2, 'Fim']].forEach(([iE, iN, qual]) => {
        const E = B.W[iE], N = B.W[iN], dL = Math.hypot(N.x - E.x, N.z - E.z); if (dL < 0.05 || Math.abs(N.y - E.y) > 0.01) return;
        const dBx = (N.x - E.x) / dL, dBz = (N.z - E.z) / dL;
        info.forEach((A) => {
          if (A === B || A.fam !== B.fam || A.piso !== B.piso || A.tubo || B.tubo) return;   // [149ª] tubos: relações próprias (CTTubos.relacoes)
          const rB = res.get(B.o.id);
          if (rB['ponta' + qual]) return;
          // ponta com ponta
          [A.W[0], A.W[A.W.length - 1]].forEach((Q) => { if (!rB['ponta' + qual] && Math.hypot(Q.x - E.x, Q.z - E.z) < 0.05 && Math.abs(Q.y - E.y) < 0.03) { rB[qual === 'Inicio' ? 'inicioLigado' : 'fimLigado'] = true; rB['ponta' + qual] = true; } });
          if (rB['ponta' + qual]) return;
          segsH(A.W).forEach((sa) => {
            if (rB['ponta' + qual] || Math.abs(sa.a.y - E.y) > 0.03) return;
            const ex = E.x - sa.a.x, ez = E.z - sa.a.z, x = ex * sa.ux + ez * sa.uz, per = ex * sa.uz - ez * sa.ux;
            if (Math.abs(per) > A.R.W / 2 + 0.03 || Math.abs(dBx * sa.ux + dBz * sa.uz) > sen15) return;
            const M = P.teHMedidas(A.R, B.R.W);
            if (x < M.Lm / 2 + MARGEM_TE || x > sa.L - M.Lm / 2 - MARGEM_TE) return;
            const sx = -sa.uz, sz = sa.ux, lado = (dBx * sx + dBz * sz) > 0 ? 1 : -1;   // s = t × n (n = para cima) → (−uz, 0, ux)
            const X = { x: sa.a.x + sa.ux * x, z: sa.a.z + sa.uz * x, y: sa.a.y }, off = (E.x - X.x) * dBx + (E.z - X.z) * dBz;
            res.get(A.o.id).derivacoes.push({ tipo: 'te', mundo: X, lado, Wb: B.R.W });
            rB['recuo' + qual] = Math.max(0, M.alcance - off); rB[qual === 'Inicio' ? 'inicioLigado' : 'fimLigado'] = true; rB['ponta' + qual] = true;
          });
        });
      });
    });
    // 2b) [377ª] PONTA numa boca aberta de peça montada (mesmo ponto, de frente) → ligada
    if (montadas.length) {
      const bocas = []; montadas.forEach((o) => MN.bocasDe(o, map).forEach((b) => bocas.push({ b, fam: familiaDe(o.tipo) })));
      info.forEach((B) => {
        const n = B.W.length; if (B.tubo || n < 2) return; const y0 = B.piso * MN.altDe(map), rB = res.get(B.o.id);
        [[0, 1, 'Inicio'], [n - 1, n - 2, 'Fim']].forEach(([iE, iN, qual]) => {
          if (rB['ponta' + qual]) return; const E = B.W[iE], M = B.W[iN], d = V.norm([E.x - M.x, E.y - M.y, E.z - M.z]);
          if (bocas.some((q) => q.fam === B.fam && V.dist(q.b.p, [E.x, E.y + y0, E.z]) < 0.03 && V.dot(q.b.t, d) < -0.95)) { rB[qual === 'Inicio' ? 'inicioLigado' : 'fimLigado'] = true; rB['ponta' + qual] = true; }
        });
      });
    }
    // 3) CRUZAMENTOS no mesmo plano (sem contorno): cruzeta na rota de id menor, vão na outra
    for (let i = 0; i < info.length; i++) for (let k = i + 1; k < info.length; k++) {
      const A0 = info[i], B0 = info[k]; if (A0.fam !== B0.fam || A0.piso !== B0.piso || A0.tubo || B0.tubo) continue;
      const [A, B] = String(A0.o.id) < String(B0.o.id) ? [A0, B0] : [B0, A0];
      segsH(A.W).forEach((sa) => segsH(B.W).forEach((sb) => {
        if (Math.abs(sa.a.y - sb.a.y) > 0.03) return;
        const den = sa.ux * sb.uz - sa.uz * sb.ux; if (Math.abs(den) < Math.cos(15 * Math.PI / 180)) return;
        const ex = sb.a.x - sa.a.x, ez = sb.a.z - sa.a.z, t = (ex * sb.uz - ez * sb.ux) / den, u = (ex * sa.uz - ez * sa.ux) / den;
        const MA = P.teHMedidas(A.R, B.R.W), MB = P.teHMedidas(B.R, A.R.W);
        if (t < MA.Lm / 2 + MARGEM_TE || t > sa.L - MA.Lm / 2 - MARGEM_TE || u < MB.alcance + MARGEM_TE || u > sb.L - MB.alcance - MARGEM_TE) return;
        const X = { x: sa.a.x + sa.ux * t, z: sa.a.z + sa.uz * t, y: sa.a.y };
        res.get(A.o.id).derivacoes.push({ tipo: 'cruzeta', mundo: X, Wb: B.R.W });
        res.get(B.o.id).lacunas.push({ mundo: { x: X.x, z: X.z, y: sb.a.y }, meio: MA.alcance });
      }));
    }
    // 4) [149ª rodada] TUBOS (eletroduto/hidráulica): ponta sobre trecho de outra rota da mesma família → tê (hidráulica) ou caixa/condulete
    //    (eletroduto) na rota de passagem; ponta com ponta → ligadas (sem cap/caixa).
    const tubos = info.filter((I) => I.tubo);
    if (TB && tubos.length > 1) TB.relacoes(tubos).forEach((r, id) => { const alvo = res.get(id); if (!alvo) return; alvo.derivacoes.push(...r.derivacoes.map((d) => Object.assign({ tubo: true }, d))); ['recuoInicio', 'recuoFim'].forEach((k) => { alvo[k] = Math.max(alvo[k] || 0, r[k] || 0); }); alvo.inicioLigado = alvo.inicioLigado || r.inicioLigado; alvo.fimLigado = alvo.fimLigado || r.fimLigado; });
    _rel.set(map, { sig, res });
    return res;
  }
  /** Mundo → direção LOCAL do objeto (sem translação). */
  function dirLocal(obj, d) { const a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a); return [d[0] * co + d[2] * si, d[1], -d[0] * si + d[2] * co]; }
  /** Mundo → coordenadas LOCAIS [x, y, z] do objeto (y relativo à elevação). */
  function paraLocal(obj, p) { const a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), dx = p.x - obj.x, dz = p.z - obj.y; return [dx * co + dz * si, p.y - (obj.elevacao || 0), -dx * si + dz * co]; }
  /** Opções da rota vindas das relações com as outras rotas do mapa (locais). */
  function relacoesDe(obj) {
    const map = mapaDe(obj); if (!map) return null;
    const r = relacoesDoMapa(map).get(obj.id); if (!r) return null;
    return {
      derivacoes: r.derivacoes.map((d) => Object.assign({}, d, { p: paraLocal(obj, d.mundo) }, d.tubo ? { dirs: [dirLocal(obj, d.dirMundo)] } : {})),
      lacunas: r.lacunas.map((l) => ({ p: paraLocal(obj, l.mundo), meio: l.meio })),
      recuoInicio: r.recuoInicio || 0, recuoFim: r.recuoFim || 0, inicioLigado: !!r.inicioLigado, fimLigado: !!r.fimLigado,
      pontos: r.pontosMundo ? r.pontosMundo.map((p) => paraLocal(obj, p)) : null,
    };
  }
  /** [149ª] Normal da SUPERFÍCIE em cada ponto do tubo (frente da caixa/tampa do condulete, lado das abraçadeiras): (1) gravada na criação pela mira do
   *  3D (calha.nn[i] = [nx, ny, nz] no mundo); (2) parede/pilar do mapa a ≤ 35 cm do ponto → para fora dela. Coordenadas LOCAIS. */
  function normaisDosNos(obj) {
    const c = obj.calha || {}, W = pontosMundo(obj), pl = pontosLocais(obj), out = [], map = mapaDe(obj), piso = (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(obj) : (obj.piso || 0));
    W.forEach((A, i) => {
      const nn = Array.isArray(c.nn) ? c.nn[i] : null;
      if (Array.isArray(nn) && nn.length >= 3) { out.push({ p: pl[i], n: dirLocal(obj, nn) }); return; }
      if (!map) return;
      let melhor = null;
      (map.walls || []).forEach((w) => {
        if ((w.piso || 0) !== piso) return;
        const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L2 = dx * dx + dz * dz; if (L2 < 1e-9) return;
        const t = Math.max(0, Math.min(1, ((A.x - w.x1) * dx + (A.z - w.y1) * dz) / L2)), qx = w.x1 + dx * t, qz = w.y1 + dz * t, dc = Math.hypot(A.x - qx, A.z - qz), d = dc - (w.espessura || 0.12) / 2;
        if (d <= 0.35 && d > -0.08 && dc > 1e-6 && (!melhor || d < melhor.d)) melhor = { d, n: [(A.x - qx) / dc, 0, (A.z - qz) / dc] };
      });
      if (melhor) out.push({ p: pl[i], n: dirLocal(obj, melhor.n) });
    });
    return out;
  }
  function opcTubo(obj, rl) {
    const c = obj.calha || {}, R = CAT.resolver(cfgDe(obj)), map = mapaDe(obj), alt = (map && map.alturaPiso) || 2.8;
    const base = { calha: cfgDe(obj), pontos: pontosLocais(obj), bitolas: Array.isArray(c.bitolas) ? c.bitolas : null,
      espacamento: +c.espacamento > 0.2 ? +c.espacamento : (R.hidraulico ? 1.2 : 1.0), fixacao: c.fixacao || ESTADO.rota.fixacao, suportes: (c.fixacao || ESTADO.rota.fixacao) !== 'nenhuma',
      instalacao: R.eletrico ? (c.instalacao || (R.flexivel ? 'embutido' : 'aparente')) : 'aparente', mudancas: c.mudancas || 'auto', pontas: c.pontas || (R.hidraulico ? 'cap' : 'caixa'), pontaInicio: c.pontaInicio || null, pontaFim: c.pontaFim || null,
      barriga: c.barriga || 0, abracadeira: c.abracadeira || (R.hidraulico ? 'D' : 'cunha'), normaisNos: normaisDosNos(obj), tetoY: r3(alt - (obj.elevacao || 0)) };
    if (rl) Object.assign(base, { derivacoes: rl.derivacoes, recuoInicio: rl.recuoInicio, recuoFim: rl.recuoFim, inicioLigado: rl.inicioLigado, fimLigado: rl.fimLigado });
    return base;
  }
  /** Rota certa pela família: eletroduto → ConduitRoute; água fria/quente → HydraulicRoute; calhas → InfrastructureRoute. */
  function novaRota(THREE, o) { return TB && o && o.calha && ehTuboFam(o.calha.familia) ? TB.criarRota(THREE, o) : new RT.InfrastructureRoute(THREE, o); }
  function opcRota(obj) {
    if (ehTuboFam(familiaDe(obj.tipo))) return opcTubo(obj, relacoesDe(obj));
    const c = obj.calha || {}, rl = relacoesDe(obj);
    const base = { calha: cfgDe(obj), pontos: (rl && rl.pontos) || pontosLocais(obj), espacamento: +c.espacamento > 0.2 ? +c.espacamento : ESTADO.rota.espacamento, fixacao: c.fixacao || ESTADO.rota.fixacao,
      suportes: (c.fixacao || ESTADO.rota.fixacao) !== 'nenhuma', terminais: c.terminais !== false, emendas: c.emendas !== false, orientacao: c.orientacao || 'teto', ladoParede: c.ladoParede || 1,
      hintsV: dicasVerticais(obj), suporte: c.suporte || 'auto' };
    if (rl) Object.assign(base, { derivacoes: rl.derivacoes, lacunas: rl.lacunas, recuoInicio: rl.recuoInicio, recuoFim: rl.recuoFim, inicioLigado: rl.inicioLigado, fimLigado: rl.fimLigado });
    return base;
  }

  // ─────────────────────────── 2D ───────────────────────────
  const COR2D = { eletrocalha: ['rgba(183,190,198,0.88)', '#5d6773'], perfilado: ['rgba(170,180,190,0.9)', '#4f5965'], canaleta: ['rgba(240,240,235,0.92)', '#8a8f96'], fixacao: ['rgba(150,160,170,0.9)', '#474f59'] };
  const _cache2D = new Map();
  /** Análise (sem THREE) da rota para o 2D: trechos retos, curvas (quadros), subidas — cache por assinatura. */
  function analise2D(obj) {
    const o = opcRota(obj), tubo = ehTuboFam(o.calha.familia), sig = tubo ? JSON.stringify(o) : JSON.stringify([o.calha, o.pontos, o.orientacao, o.hintsV, o.derivacoes, o.lacunas, o.recuoInicio, o.recuoFim, o.inicioLigado, o.fimLigado]);
    const c0 = _cache2D.get(obj.id); if (c0 && c0.sig === sig) return c0;
    if (tubo) {   // [149ª] eletroduto/hidráulica: a mesma classe do 3D, sem malha; p2d = traços (tubos, curvas, conexões, caixas) para o desenho
      const r = TB.criarRota(null, Object.assign(o, { semMalha: true })); r.gerarGeometria();
      const semApoio = o.fixacao === 'nenhuma' || o.instalacao === 'embutido';
      const out = { sig, tubo: true, cfg: r.cfg, an: r._analise, trechos: r._trechos, rel: r.relatorio, p2d: r._p2d, sup: semApoio ? [] : RT.SupportPlanner.posicoes(r._trechos || [], { espacamento: r.opc.espacamento, margem: 0.15 }), extras: [] };
      _cache2D.set(obj.id, out); if (_cache2D.size > 400) _cache2D.delete(_cache2D.keys().next().value);
      return out;
    }
    const r = new RT.InfrastructureRoute(null, Object.assign(o, { semMalha: true })); r.gerarGeometria();   // [148ª] só a análise (sem malha)
    const out = { sig, cfg: r.cfg, an: r._analise, trechos: r._trechos, rel: r.relatorio, sup: RT.SupportPlanner.posicoes(r._trechos || [], o), extras: r._faixasExtras || [] };
    _cache2D.set(obj.id, out); if (_cache2D.size > 400) _cache2D.delete(_cache2D.keys().next().value);
    return out;
  }
  /** Tipos de suporte calculados no 3D (raycast) — o 2D mostra o mesmo símbolo. */
  const _suportes3D = new Map();

  function simboloSuporte(ctx, x, y, tipo, r) {
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 1.3; ctx.strokeStyle = '#1b1f24';
    const cores = { suspensao: '#3d8bfd', trapezio: '#2f6fd1', maoFrancesa: '#2bb3a3', balanco: '#1f8f84', omegaTeto: '#8e6cf0', omegaPiso: '#b58bff', pedestal: '#e08a2c', vertical: '#2bb3a3', noAr: '#ffb300', noArV: '#ffb300', noArC: '#ffb300', direta: '#6b7785' };
    ctx.fillStyle = cores[tipo] || '#9aa3ad';
    ctx.beginPath();
    if (tipo === 'trapezio') ctx.rect(-r, -r * 0.6, r * 2, r * 1.2);
    else if (tipo === 'maoFrancesa' || tipo === 'vertical' || tipo === 'balanco') { ctx.moveTo(-r, r); ctx.lineTo(r, r); ctx.lineTo(-r, -r); ctx.closePath(); }
    else if (tipo === 'omegaTeto' || tipo === 'omegaPiso') { ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath(); }
    else if (tipo === 'pedestal') { ctx.moveTo(-r, -r); ctx.lineTo(r, -r); ctx.lineTo(0, r); ctx.closePath(); }
    else ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke(); ctx.restore();
  }

  /** Desenha a rota em coordenadas locais (ctx no centro do objeto, já girado). z = px por metro. */
  function desenharRota2D(ctx, obj, z, opc = {}) {
    const A = analise2D(obj), c = A.cfg, cores = COR2D[c.familia] || COR2D.eletrocalha;
    if (A.tubo) return TB.desenharRota2D(ctx, A, z, Object.assign({}, opc, { tipos3d: _suportes3D.get(obj.id) }));   // [149ª]
    const S = (p) => [p[0] * z, p[2] * z];
    const G = geomRota2D(A), polis = G.polis.map((pl) => pl.map((q) => [q[0] * z, q[1] * z])), riser = G.riser;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    polis.forEach((pl) => { ctx.beginPath(); pl.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = opc.fill || cores[0]; ctx.fill(); ctx.strokeStyle = opc.stroke || cores[1]; ctx.lineWidth = Math.max(1, Math.min(2, z * 0.01)); ctx.stroke(); });
    // subidas/descidas (trechos verticais): retângulo da projeção com "X" — convenção de desenho técnico para subida de eletrocalha
    riser.forEach((tr) => {
      const s = V.norm(V.cross(tr.t, tr.n)), a = S(V.add(tr.p, V.mul(s, -c.W / 2))), b = S(V.add(tr.p, V.mul(s, c.W / 2))), cc = S(V.add(V.add(tr.p, V.mul(s, c.W / 2)), V.mul(tr.n, c.H))), d = S(V.add(V.add(tr.p, V.mul(s, -c.W / 2)), V.mul(tr.n, c.H)));
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(cc[0], cc[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fillStyle = cores[0]; ctx.fill(); ctx.strokeStyle = cores[1]; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(cc[0], cc[1]); ctx.moveTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
      const sobe = tr.t[1] > 0, m = S(tr.p); ctx.fillStyle = '#1b1f24'; ctx.font = `bold ${Math.max(9, Math.min(13, z * 0.05))}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(sobe ? '↑' : '↓', m[0], m[1] - 4);
    });
    // emendas (juntas entre barras): traço transversal
    if (z > 18) (A.trechos || []).forEach((tr) => {
      if (tr.vertical) return;
      const nb = Math.ceil(tr.L / c.barra - 1e-6), s = V.norm(V.cross(tr.t, tr.n));
      for (let b = 1; b < nb; b++) { const p = V.add(tr.p, V.mul(tr.t, b * c.barra)), a = S(V.add(p, V.mul(s, -c.W / 2 - 0.02))), bb = S(V.add(p, V.mul(s, c.W / 2 + 0.02))); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(bb[0], bb[1]); ctx.strokeStyle = cores[1]; ctx.lineWidth = 1.2; ctx.stroke(); }
    });
    // eixo tracejado
    const pts = A.an.pts || [];
    if (pts.length > 1 && z > 10) { ctx.beginPath(); pts.forEach((p, i) => { const q = S(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(30,60,110,0.55)'; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]); }
    // suportes (símbolo pelo tipo escolhido no 3D; antes do 3D: círculo cinza)
    if (!opc.semSuportes && z > 8 && (obj.calha || {}).fixacao !== 'nenhuma') {
      const tipos3d = _suportes3D.get(obj.id), r = Math.max(2.5, Math.min(6, z * 0.035));
      A.sup.forEach((sp, i) => { const q = S(sp.p); simboloSuporte(ctx, q[0], q[1], tipos3d && tipos3d[i] ? tipos3d[i] : (sp.vertical ? 'vertical' : '_'), r); });
    }
    // etiqueta da medida no meio do trecho mais longo
    if (z > 22 && !opc.semRotulo) {
      const tr = (A.trechos || []).filter((t) => !t.vertical).sort((a, b) => b.L - a.L)[0];
      if (tr) { const m = S(V.add(tr.p, V.mul(tr.t, tr.L / 2))), ang = Math.atan2(tr.t[2], tr.t[0]); ctx.save(); ctx.translate(m[0], m[1]); ctx.rotate(Math.abs(ang) > Math.PI / 2 ? ang + Math.PI : ang); ctx.font = `${Math.max(9, Math.min(12, z * 0.04))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const txt = c.medida.replace('x', '×') + (c.familia === 'canaleta' ? '' : ' mm'); ctx.fillStyle = 'rgba(255,255,255,0.85)'; const w = ctx.measureText(txt).width + 6; ctx.fillRect(-w / 2, -7, w, 14); ctx.fillStyle = '#1b1f24'; ctx.fillText(txt, 0, 0); ctx.restore(); }
    }
    ctx.restore();
  }

  /** [150ª] Geometria 2D (metros, coordenadas LOCAIS [x, z]) da faixa de uma rota de CALHA: trechos retos, curvas, junções/tês e subidas.
   *  Usada no desenho, no teste de clique/hover e no contorno de destaque (tudo pelo DESENHO, não pela caixa). Cache no próprio resultado da análise. */
  function geomRota2D(A) {
    if (A._geom2D) return A._geom2D;
    const c = A.cfg, P2 = (p) => [p[0], p[2]];
    // [148ª] faixa = PEGADA real da seção vista de cima: os 4 cantos da seção (u = ±W/2, v = 0..H) projetados na horizontal perpendicular ao trecho —
    //   serve para calha de pé (abertura para cima), de lado (canaleta na parede: a faixa tem a ALTURA da calha) ou invertida; nos cantos de meia-esquadria
    //   (recortes a 45°) usa os vetores esticados su/nv.
    const faixa = (q) => {
      const esq = [], dir = [];
      q.forEach((f) => {
        const s = f.su || V.cross(f.t, f.n), nn = f.nv || f.n, tH = [f.t[0], 0, f.t[2]], lt = Math.hypot(tH[0], tH[2]);
        const h = lt > 1e-6 ? [-tH[2] / lt, 0, tH[0] / lt] : [s[0], 0, s[2]];
        let mn = Infinity, mx = -Infinity;
        const Wf = f.W || c.W;
        [[-Wf / 2, 0], [Wf / 2, 0], [-Wf / 2, c.H], [Wf / 2, c.H]].forEach(([u, v]) => { const d = (s[0] * u + nn[0] * v) * h[0] + (s[2] * u + nn[2] * v) * h[2]; mn = Math.min(mn, d); mx = Math.max(mx, d); });
        esq.push(P2(V.add(f.p, V.mul(h, mn)))); dir.push(P2(V.add(f.p, V.mul(h, mx))));
      });
      return esq.concat(dir.reverse());
    };
    const polis = [], riser = [], quadsRiser = [];
    (A.trechos || []).forEach((tr) => {
      if (tr.vertical) { riser.push(tr); const s = V.norm(V.cross(tr.t, tr.n)); quadsRiser.push([V.add(tr.p, V.mul(s, -c.W / 2)), V.add(tr.p, V.mul(s, c.W / 2)), V.add(V.add(tr.p, V.mul(s, c.W / 2)), V.mul(tr.n, c.H)), V.add(V.add(tr.p, V.mul(s, -c.W / 2)), V.mul(tr.n, c.H))].map(P2)); return; }
      polis.push(faixa(K.Frames.reta(tr.p, tr.t, tr.n, tr.L)));
    });
    (A.extras || []).forEach((q) => polis.push(faixa(q)));   // [148ª] junções verticais (curva de inversão sem torção), tês e cruzetas entre rotas
    (A.an.nos || []).forEach((no) => {
      if (no.tipo === 'juncaoV') return;
      const pA = V.sub(no.ponto, V.mul(no.din, no.T)), q = K.Frames.arco(pA, no.din, no.nIn, no.eixo, no.R, no.th, 10, c.chanfro);
      if (Math.abs(no.din[1]) > 0.985 && Math.abs(no.dout[1]) > 0.985) return;
      polis.push(faixa(q));
    });
    A._geom2D = { polis, riser, todos: polis.concat(quadsRiser) };
    return A._geom2D;
  }
  /** [150ª] Polígonos 2D (metros, LOCAIS [x, z], já relativos ao centro do objeto) do DESENHO do objeto CT: rota de calha (faixa), rota de tubo
   *  (traços com o diâmetro real, conexões, caixas) ou peça avulsa (pegada da malha). */
  function poligonos2D(obj) {
    try {
      if (ehRota(obj.tipo)) { const A = analise2D(obj); return A.tubo ? TB.poligonos2D(A) : geomRota2D(A).todos; }
      const mb = mbPeca(obj); return mb ? mb.pegada : [];
    } catch (e) { return []; }
  }
  const dentroPoli = (x, z, pl) => { let d = false; for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) { const a = pl[i], b = pl[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1] + 1e-12) + a[0]) d = !d; } return d; };
  const distSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, t = L2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  /** [150ª] Teste de clique/hover 2D PELO DESENHO (pedido: "hover e teste pelo seu formato, não por caixa delimitadora"): (wx, wz) = ponto do mundo;
   *  tolM = folga (m). Verdadeiro se cair dentro de algum polígono do desenho ou a menos de tolM de uma borda dele. */
  function contem2D(obj, wx, wz, tolM) {
    const a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), dx = wx - obj.x, dz = wz - obj.y, x = dx * co + dz * si, z = -dx * si + dz * co, tol = Math.max(0, tolM || 0);
    const polys = poligonos2D(obj);
    for (const pl of polys) {
      if (!pl || pl.length < 2) continue;
      if (pl.length > 2 && dentroPoli(x, z, pl)) return true;
      if (tol > 0) for (let i = 0; i < pl.length; i++) if (distSeg(x, z, pl[i], pl[(i + 1) % pl.length]) <= tol) return true;
    }
    return false;
  }

  /** Pegada de uma peça avulsa (polígonos da própria geometria 3D, vista de cima). */
  function desenharPeca2D(ctx, obj, z) {
    const mb = mbPeca(obj); if (!mb) return false;
    const fam = familiaDe(obj.tipo) === 'fixacao' ? 'fixacao' : cfgDe(obj).familia, cores = COR2D[fam] || COR2D.eletrocalha;
    ctx.save(); ctx.lineJoin = 'round';
    ctx.fillStyle = cores[0]; ctx.strokeStyle = cores[1]; ctx.lineWidth = 0.8;
    mb.pegada.forEach((pl) => { ctx.beginPath(); pl.forEach((p, i) => (i ? ctx.lineTo(p[0] * z, p[1] * z) : ctx.moveTo(p[0] * z, p[1] * z))); ctx.closePath(); ctx.fill(); });
    ctx.globalAlpha = 0.55; mb.pegada.forEach((pl) => { ctx.beginPath(); pl.forEach((p, i) => (i ? ctx.lineTo(p[0] * z, p[1] * z) : ctx.moveTo(p[0] * z, p[1] * z))); ctx.closePath(); ctx.stroke(); });
    ctx.restore();
    return true;
  }

  /** Mantém a caixa do objeto (largura/profundidade/altura) igual à da geometria comercial. */
  function sincronizarCaixa(obj) {
    if (ehRota(obj.tipo)) {
      const A = analise2D(obj), pts = A.an.pts || [], c = A.cfg; if (!pts.length) return;
      const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[2]), ys = pts.map((p) => p[1]);
      const l = r3(Math.max(...xs) - Math.min(...xs) + c.W), d = r3(Math.max(...zs) - Math.min(...zs) + c.W), h = r3(Math.max(...ys) - Math.min(...ys) + c.H);
      if (Math.abs((obj.largura || 0) - l) > 0.002 || Math.abs((obj.profundidade || 0) - d) > 0.002 || Math.abs((obj.altura || 0) - h) > 0.002) { obj.largura = l; obj.profundidade = d; obj.altura = h; }
      return;
    }
    const mb = mbPeca(obj); if (!mb) return;
    const l = r3(mb.max[0] - mb.min[0]), d = r3(mb.max[2] - mb.min[2]), h = r3(mb.max[1] - mb.min[1]);
    if (Math.abs((obj.largura || 0) - l) > 0.002 || Math.abs((obj.profundidade || 0) - d) > 0.002 || Math.abs((obj.altura || 0) - h) > 0.002) { obj.largura = l; obj.profundidade = d; obj.altura = h; }
  }

  function draw2D(renderer, ctx, obj, iconBoxPx) {
    sincronizarCaixa(obj);
    // [150ª rodada] CORRIGIDO — "ao afastar o zoom, seus desenhos acabam por não ficar proporcionais ao restante do cenário" (eletroduto, água quente,
    //   água fria). CAUSA RAIZ: a escala vinha da caixa do ícone (iconBoxPx.w / largura), que o mapa limita a no MÍNIMO 6 px; uma rota estreita
    //   (ex.: tubo correndo ao longo de Z: largura = diâmetro) ganhava um zoom inflado — de longe ficava várias vezes maior. Agora a escala é a do
    //   próprio mapa (px por metro), igual à do resto do cenário; o valor antigo fica só de reserva.
    const zv = renderer && renderer.view && +renderer.view.zoom;
    const z = zv > 0 ? zv : iconBoxPx.w / Math.max(0.01, obj.largura || 1);
    if (ehRota(obj.tipo)) {
      // os pontos locais são relativos ao CENTRO do objeto (o ctx já está nele e girado pelo ângulo)
      desenharRota2D(ctx, obj, z);
    } else desenharPeca2D(ctx, obj, z);
  }

  // ─────────────────────────── 3D ───────────────────────────
  /** "Ambiente" de raycast do Engine3D para o SupportPlanner: superfícies reais da cena (paredes, pilares, vigas, tetos, lajes, piso). */
  function ambienteDoMotor(engine, obj, grupo) {
    const THREE = engine.THREE, ray = new THREE.Raycaster(), mats = new THREE.Matrix4(), inv = new THREE.Matrix4();
    grupo.updateMatrixWorld(true); mats.copy(grupo.matrixWorld); inv.copy(mats).invert();
    const alvos = (engine._pickMeshes || []).filter((m) => { const k = m.userData && m.userData.pick; if (!k) return false; if (k.type === 'object' && k.ref && (ehCT(k.ref.tipo) || k.ref === obj)) return false; return k.type === 'wall' || k.type === 'floor' || k.type === 'object' || k.type === 'tijolo'; });
    const classe = (hit, dirY) => {
      const k = hit.object.userData.pick; if (!k) return null;
      if (k.type === 'wall') return 'parede';
      if (k.type === 'floor') return dirY > 0.5 ? 'laje' : 'piso';   // [377ª] visto de baixo, o piso do andar de cima é a laje: antes o raio passava e a eletrocalha do térreo de um prédio ficava com suporte "no ar"
      const t = (k.ref && k.ref.tipo) || '';
      if (/^(pilar|coluna)$/.test(t)) return 'pilar';
      if (t === 'viga') return 'viga';
      if (/^teto/.test(t) || t === 'telha') return 'teto';
      if (t === 'piso' || t === 'laje') return dirY > 0.5 ? 'laje' : 'piso';
      if (t === 'escada') return 'piso';
      if (k.type === 'tijolo') return dirY > 0.5 ? 'teto' : (dirY < -0.5 ? 'piso' : 'parede');
      return null;   // móveis/equipamentos: o raio passa por eles (não servem de ancoragem)
    };
    const andarAlt = (engine.mapData && engine.mapData.alturaPiso) || 2.8, baseAndar = (obj.piso || 0) * andarAlt;
    let pronto = false;
    return {
      raycast(oLoc, dLoc, max, tipos) {
        if (!pronto) { (engine._group || engine.scene).updateMatrixWorld(true); pronto = true; }
        const o = new THREE.Vector3(...oLoc).applyMatrix4(mats), d = new THREE.Vector3(...dLoc).transformDirection(mats);
        ray.set(o, d); ray.far = max; ray.near = 0;
        const hits = ray.intersectObjects(alvos, false);
        for (const h of hits) { const c = classe(h, d.y); if (c && tipos.indexOf(c) >= 0) { const pl = h.point.clone().applyMatrix4(inv), nf = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null; return { dist: h.distance, tipo: c, ponto: [pl.x, pl.y, pl.z], frente: nf ? Math.abs(nf.dot(d)) : 1 }; } }   // [377ª] frente: 1 = o raio bate de frente na superfície
        return null;
      },
      andar(yLoc) { const yW = new THREE.Vector3(0, yLoc, 0).applyMatrix4(mats).y, idx = Math.floor((yW + 1e-6) / andarAlt); const topoW = (idx + 1) * andarAlt; return { pisoY: idx * andarAlt - (mats.elements[13] || 0), tetoY: topoW - (mats.elements[13] || 0) }; },
      _baseAndar: baseAndar,
    };
  }

  /** Suportes pendentes: calculados DEPOIS que a cena inteira foi montada (o raycast precisa ver todas as superfícies). */
  const _pend = new Set();
  let _agendado = false;
  function agendarSuportes(engine, rota, obj, grupo) {
    _pend.add({ engine, rota, obj, grupo });
    if (_agendado) return; _agendado = true;
    Promise.resolve().then(() => {
      _agendado = false;
      const lista = Array.from(_pend); _pend.clear();
      lista.forEach(({ engine: eng, rota: r, obj: o, grupo: g }) => {
        if (!g.parent) return;   // a cena já foi refeita
        try {
          r.refazerSuportes(ambienteDoMotor(eng, o, g));
          _suportes3D.set(o.id, r.suportes.map((s) => s.tipo));
          g.traverse((m) => { if (m.isMesh && !m.userData.pick) { m.userData.pick = g.userData.pick; if (eng._pickMeshes.indexOf(m) < 0) eng._pickMeshes.push(m); } });
          if (eng._sombrasAtivas && eng._sombrasAtivas()) g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
          window.MapView && window.MapView._redrawDirty !== undefined && (window.MapView._redrawDirty = true);
        } catch (err) { console.warn('[CableTray] suportes:', err); }
      });
    });
  }

  /** [148ª] Uma rota mudou (moveu, ganhou/perdeu ponto) → as VIZINHAS cujos tês/cruzetas/recuos dependem dela são refeitas (uma vez, depois da montagem). */
  let _vizAgendado = false;
  function agendarVizinhos(engine) {
    if (_vizAgendado) return; _vizAgendado = true;
    Promise.resolve().then(() => {
      _vizAgendado = false;
      if (!engine || !engine._group || !engine.mapData) return;
      (engine.mapData.objects || []).forEach((o) => {
        if (!ehRota(o.tipo)) return;
        const g = engine._group.children.find((n) => n.userData && n.userData.ctRotaObj && n.userData.pick && n.userData.pick.ref === o); if (!g) return;
        const op = opcRota(o), sg = JSON.stringify([op.derivacoes, op.lacunas, op.recuoInicio, op.recuoFim, op.inicioLigado, op.fimLigado, op.pontos]);
        if (sg !== g.userData.ctRelSig) { try { engine.rebuildObjectIncremental(o); } catch (err) { console.warn('[CableTray] vizinha:', err); } }
      });
    });
  }

  function registrarPick(engine, obj, g) {
    const THREE = engine.THREE;
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g), ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    const pos = { x: ctr.x, y: ctr.y, z: ctr.z }, hx = Math.max(0.03, sz.x / 2), hy = Math.max(0.03, sz.y / 2), hz = Math.max(0.03, sz.z / 2);
    const pick = { id: obj.id, type: 'object', ref: obj, pos, center: pos, radius: Math.max(hx, hz) * 1.1, obb: { half: { x: hx, y: hy, z: hz }, rotY: 0, shape: 'box', segments: 14 }, pickPorMalha: true };   // [150ª] clique/hover pelas malhas (trajeto), não pela caixa
    engine.pickables.push(pick); g.userData.pick = pick;
    g.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
  }

  function buildMesh3D(engine, obj, perfil, baseY, wireframe, colWireframe) {
    const THREE = engine.THREE;
    sincronizarCaixa(obj);
    let g;
    // [148ª rodada] otimizações das Configurações 3D (seção 📦 Objetos › Eletrocalhas/Perfilados/Canaletas) — todas desligadas por padrão
    const cf = engine._config || {}, otm = { lowpoly: !!cf.calhaLowpoly3D, barato: !!cf.calhaMateriaisBaratos3D, semFuros: !!cf.calhaSemFuros3D, semEmendas: !!cf.calhaSemEmendas3D };
    if (ehRota(obj.tipo)) {
      const o = opcRota(obj);
      if (otm.lowpoly) o.calha = Object.assign({}, o.calha, { lowpoly: true });
      Object.assign(o, { barato: otm.barato, semFuros: otm.semFuros, semEmendas: otm.semEmendas });
      const querSuportes = o.suportes !== false;
      // 1º passo SEM suportes (calha + conexões + emendas + terminais); os suportes dependem do raycast contra a cena INTEIRA,
      // que ainda está sendo montada → agendarSuportes() os gera logo depois (microtarefa), sem malha provisória jogada fora.
      const rota = novaRota(THREE, Object.assign(o, { wireframe, corWire: colWireframe, suportes: false }));   // [149ª] classe pela família
      rota.updateRoute(null, null);
      rota.opc.suportes = querSuportes;
      g = rota.group; g.userData.ctRotaObj = rota;
      g.userData.ctRelSig = JSON.stringify([o.derivacoes, o.lacunas, o.recuoInicio, o.recuoFim, o.inicioLigado, o.fimLigado, o.pontos]);
      agendarVizinhos(engine);
      g.position.set(obj.x, baseY, obj.y); g.rotation.y = -(obj.angulo || 0);
      engine._group.add(g);
      registrarPick(engine, obj, g);
      if (querSuportes) agendarSuportes(engine, rota, obj, g);
    } else {
      const mb = mbPeca(obj); if (!mb) return;
      const mats = P.materiais(THREE, CAT.resolver(cfgDe(obj)), { wireframe, corWire: colWireframe, barato: otm.barato, semFuros: otm.semFuros });
      g = mb.toThree(THREE, mats); g.name = 'ct:peca';
      g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      g.position.set(obj.x, baseY, obj.y); g.rotation.y = -(obj.angulo || 0);
      engine._group.add(g);
      registrarPick(engine, obj, g);
    }
  }

  // ─────────────────────────── criação (Mapping.addObject) ───────────────────────────
  /** Completa o `extra` de uma peça nova: configuração atual da família (cabeçalho) + caixa comercial. */
  function prepararNovo(tipo, extra) {
    const fam = familiaDe(tipo), out = Object.assign({}, extra || {});
    if (!out.calha) out.calha = fam === 'fixacao' ? {} : Object.assign({}, ESTADO[fam]);
    out.forma = out.forma || 'retangulo'; out.semY0 = true;
    if (!ehRota(tipo)) {
      const tmp = { tipo, calha: out.calha }; const mb = mbPeca(tmp);
      if (mb) { out.largura = r3(mb.max[0] - mb.min[0]); out.profundidade = r3(mb.max[2] - mb.min[2]); out.altura = r3(mb.max[1] - mb.min[1]); }
    }
    // [149ª] tubos: SEM cor padrão no objeto — `obj.cor` tinge TODAS as malhas no 3D (Engine3D._applyObjMaterialOverride) e o tubo tem peças de cores
    //   próprias (caixa amarela, condulete de alumínio, abraçadeira, latão, registro de bronze); a cor do tubo vem do material comercial escolhido.
    // [150ª] nenhum CT ganha cor padrão no objeto: sem `obj.cor` vale a cor comercial do tipo (o painel mostra essa cor já marcada).
    return out;
  }
  function instalarHookMapping() {
    const M = window.Mapping; if (!M || M._ctHook) return;
    const orig = M.addObject;
    M.addObject = function (map, x, y, tipo, extra) {
      if (ehCT(tipo)) {
        extra = prepararNovo(tipo, extra);
        // [148ª] peça avulsa sem elevação: empilha sobre móveis/piso elevado como os outros objetos, mas NUNCA "em cima" do forro/teto/telha
        if (typeof extra.elevacao !== 'number' && map && Array.isArray(map.objects) && M._findTopObjectAt) {
          try { const base = M._findTopObjectAt(Object.assign({}, map, { objects: map.objects.filter((o) => !/^(teto|telha)/.test(o.tipo || '') && !ehRota(o.tipo)) }), x, y, null, null); extra.elevacao = base ? M.objectTopHeight(base) : 0; } catch (e) { /* segue o padrão */ }
        }
      }
      return orig.call(this, map, x, y, tipo, extra);
    };
    M._ctHook = true;
  }

  // ─────────────────────────── painel de propriedades ───────────────────────────
  /** [150ª] Painel: + "Desligar roteamento" (rotas) / "Religar roteamento" (peças soltas que vieram de uma rota). */
  function panelHtml(obj) {
    const botoesMontar = window.CTMontar377 ? `<div style="display:flex;gap:6px;margin:2px 0 6px"><button type="button" class="btn secondary sm" id="obj-ct-mont3d" style="flex:1" title="Escolher as peças numa barra e encaixar uma na outra a partir das bocas desta">🧩 Montar no 3D</button><button type="button" class="btn secondary sm" id="obj-ct-mont2d" style="flex:1" title="O mesmo, clicando no mapa">🧩 Montar no mapa 2D</button></div>` : '';   // [377ª]
    if (ehPecaFixa(obj.tipo)) {
      const rc = (obj.calha || {}).receita || {}, org = (obj.calha || {}).rotaOrigem, R = CAT.resolver(cfgDe(obj)), F = CAT.FAMILIAS[familiaDe(obj.tipo)] || {};
      // [377ª] peça da montagem "peça por peça": tampa e continuar a montagem daqui
      if ((obj.calha || {}).mont) return `<div class="map-panel-field" style="font-size:12px;color:var(--text-dim)">${F.icone || '🔩'} ${window.Utils && Utils.escapeHtml ? Utils.escapeHtml(obj.nome || '') : (ROTULO_PECA[rc.f] || 'Peça')}. Faz parte de uma montagem peça por peça: move, gira e apaga sozinha; as outras estão no mesmo grupo 🔗.</div>
        ${obj.calha.sup ? '' : `<label class="map-panel-field" title="Tampa de encaixe nesta peça"><span>Tampa</span><input type="checkbox" id="obj-ct-mtampa" ${R.tampa ? 'checked' : ''}></label>`}${botoesMontar}`;
      return `<div class="map-panel-field" style="font-size:12px;color:var(--text-dim)">${F.icone || '🔩'} ${ROTULO_PECA[rc.f] || 'Peça'} — peça SOLTA (veio de uma rota de ${(F.rotulo || '').toLowerCase()} ${R.rotuloBitola || String(R.medida || '').replace('x', '×')} com o roteamento desligado). Move, gira e apaga como qualquer objeto; as outras peças da rota estão no mesmo grupo 🔗.</div>
        ${org ? `<button type="button" class="btn secondary sm" id="obj-ct-religar" style="width:100%;margin:2px 0 6px" title="Apaga as peças soltas desta rota (as do mesmo grupo que vieram da mesma rota) e devolve a ROTA automática original, com curvas, conexões e suportes recalculados. Ctrl+Z desfaz.">🔗 Religar roteamento (voltar à rota automática)</button>` : ''}${ehTuboFam(familiaDe(obj.tipo)) ? '' : botoesMontar}`;
    }
    const h = panelHtmlBase(obj);
    if (!ehRota(obj.tipo) || !h) return h && !ehTuboFam(familiaDe(obj.tipo)) && familiaDe(obj.tipo) !== 'fixacao' ? h + botoesMontar : h;
    return (ehTuboFam(familiaDe(obj.tipo)) ? '' : botoesMontar) + `<button type="button" class="btn secondary sm" id="obj-ct-desligar" style="width:100%;margin:2px 0 6px" title="Deixa de ser um sistema ROTEADO: a rota é trocada pelas suas peças (barras, curvas, conexões, emendas, caixas, suportes, abraçadeiras), cada uma como um objeto solto do cenário, no mesmo lugar — como se tivessem sido colocadas uma a uma. Elas ficam num grupo 🔗 e podem ser movidas/apagadas individualmente; mudar a rota depois não mexe mais nelas. 'Religar roteamento' (no painel de uma peça) ou Ctrl+Z desfazem.">⛓️ Desligar roteamento (virar peças soltas)</button>` + h;
  }
  function panelHtmlBase(obj) {
    const fam = familiaDe(obj.tipo), e = CAT.porChave(obj.tipo); if (!e) return '';
    const opt = (lista, sel) => lista.map(([v, r, t]) => `<option value="${v}" ${v === sel ? 'selected' : ''}${t ? ` title="${t}"` : ''}>${r}</option>`).join('');
    if (fam === 'fixacao') return `<div class="map-panel-field" style="font-size:12px;color:var(--text-dim)">🔩 ${e.peca.rotulo} — peça de fixação avulsa (aço galvanizado). Nas rotas automáticas os suportes são escolhidos e posicionados sozinhos.</div>`;
    const c = cfgDe(obj), R = CAT.resolver(c), F = CAT.FAMILIAS[fam];
    if (ehTuboFam(fam)) { const rota = ehRota(obj.tipo), A = rota ? analise2D(obj) : null; return TB.panelHtml(obj, c, R, e, rota, A, rota ? (_suportes3D.get(obj.id) || []) : []); }   // [149ª]
    const subs = Object.keys(F.subtipos).map((k) => [k, F.subtipos[k].rotulo, TITULO_SUBTIPO(fam, k)]), meds = CAT.medidasDe(fam, R.subtipo).map((m) => [m, m.replace('x', ' × ') + ' mm', TITULO_MEDIDA(m)]);
    // [148ª] TAMPA: botão grande de pôr/tirar (pedido: "Deve ser simples colocar e tirar as tampas") + titles explicando medida, largura e extensão
    let h = `
      <div class="map-panel-field" style="font-size:12px;color:var(--text-dim)">${F.icone} ${e.peca.rotulo}${e.peca.d ? ' — ' + e.peca.d : ''}</div>
      <button type="button" class="btn ${R.tampa ? 'secondary' : 'primary'} sm" id="obj-ct-tampa-btn" style="width:100%;margin:2px 0 6px" title="${R.tampa ? 'Tira a tampa desta ' + F.rotulo.toLowerCase() + ' (no 2D e no 3D, na hora).' : 'Coloca a tampa de encaixe nesta ' + F.rotulo.toLowerCase() + ' (no 2D e no 3D, na hora).'}">${R.tampa ? '🔓 Tirar a tampa' : '🔒 Colocar a tampa'}</button>
      <label class="map-panel-field" title="Tipo comercial (${F.rotulo}). Passe o mouse sobre cada opção para ver a descrição."><span>Tipo</span><select id="obj-ct-subtipo">${opt(subs, R.subtipo)}</select></label>
      <label class="map-panel-field" title="${TITULO_MEDIDA_GERAL}"><span>Medida (largura × altura)</span><select id="obj-ct-medida" title="${TITULO_MEDIDA(R.medida)}">${opt(meds, R.medida)}</select></label>
      <label class="map-panel-field" title="Tampa de encaixe sobre a ${F.rotulo.toLowerCase()} (o mesmo que o botão acima)."><span>Tampa</span><input type="checkbox" id="obj-ct-tampa" ${R.tampa ? 'checked' : ''}></label>
      <label class="map-panel-field" title="Divisor/septo interno (separa energia de dados)."><span>Divisor interno</span><input type="checkbox" id="obj-ct-divisor" ${R.divisor ? 'checked' : ''}></label>`;
    if (fam === 'eletrocalha') h += `<label class="map-panel-field" title="Como as CURVAS são feitas: com recortes a 45° (trechos retos em meia-esquadria — o padrão das eletrocalhas) ou lisas, em arco (raio)."><span>Curvas</span><select id="obj-ct-curvas">${opt([['chanfro', 'Recortes a 45° (padrão)', 'Trechos retos unidos em meia-esquadria: 90° = 2 recortes de 45°.'], ['raio', 'Lisas (em arco)', 'Curva contínua de raio constante.']], R.curvas)}</select></label>`;
    if (fam === 'eletrocalha') h += `<label class="map-panel-field" title="Espessura da chapa (padrão pela largura: até 100 mm #22, até 200 mm #20, até 400 mm #18, acima #16)."><span>Chapa</span><select id="obj-ct-chapa">${opt(Object.keys(CAT.BITOLAS).map((k) => [k, CAT.BITOLAS[k]]), String(R.t * 1000))}</select></label>`;
    if (!ehRota(obj.tipo)) h += `<label class="map-panel-field" title="Gira a peça avulsa para ficar em pé (o comprimento passa a ser a altura)."><span>Peça em pé</span><input type="checkbox" id="obj-ct-empe" ${c.emPe ? 'checked' : ''}></label>`;
    else {
      const A = analise2D(obj), rl = A.rel || {}, sup3 = _suportes3D.get(obj.id) || [], cont = {};
      sup3.forEach((t) => { cont[t] = (cont[t] || 0) + 1; });
      const conex = {}; (rl.conexoes || []).forEach((x) => { conex[x.rotulo] = (conex[x.rotulo] || 0) + 1; });
      const cheias = (rl.barras || []).filter((b) => !b.cortada).length, cortadas = (rl.barras || []).filter((b) => b.cortada);
      h += `
      ${fam === 'canaleta' ? '' : `<label class="map-panel-field" title="Suporte usado nos trechos retos. 'Automático' escolhe pela superfície encontrada (teto → suspensão, parede/pilar → mão francesa, piso → pedestal, encostada → ômega). Os demais são usados sempre que a superfície que exigem existe perto; senão volta ao automático."><span>Suporte</span><select id="obj-ct-suporte">${opt(CAT.PREFERENCIAS_SUPORTE, c.suporte || 'auto')}</select></label>`}
      <label class="map-panel-field" title="Distância máxima entre suportes nos trechos retos (MOPA/NBR 5410: 1,5–2,0 m)."><span>Espaçamento dos suportes (m)</span><input type="number" step="0.1" min="0.5" max="3" id="obj-ct-esp" value="${+(c.espacamento || ESTADO.rota.espacamento)}"></label>
      <label class="map-panel-field" title="Raycaster: procura teto/laje/viga, parede/pilar e piso reais perto de cada suporte (sem nada perto: 'no ar', com valores padrão). Altura do andar: suspensão até o teto do andar."><span>Fixação</span><select id="obj-ct-fix">${opt([['raycast', 'Raycaster (superfícies próximas)'], ['andar', 'Altura do andar'], ['nenhuma', 'Sem suportes']], c.fixacao || ESTADO.rota.fixacao)}</select></label>
      <label class="map-panel-field" title="Onde esta rota CRUZA outra no mesmo plano: desligado = as duas se encontram numa CRUZETA (automática); ligado = esta rota sobe a 45° e passa POR CIMA da outra (sem entrar nela), descendo depois. Pontas que terminam sobre outra rota sempre viram um TÊ."><span>Contornar cruzamentos (passar por cima)</span><input type="checkbox" id="obj-ct-contornar" ${c.contornar ? 'checked' : ''}></label>
      <label class="map-panel-field" title="Terminal (tampa final) nas pontas livres."><span>Terminais nas pontas</span><input type="checkbox" id="obj-ct-term" ${c.terminais !== false ? 'checked' : ''}></label>
      <label class="map-panel-field" title="Emendas/talas (eletrocalha), emendas I (perfilado) ou luvas (canaleta lisa) entre barras e conexões."><span>Emendas</span><input type="checkbox" id="obj-ct-emendas" ${c.emendas !== false ? 'checked' : ''}></label>
      <label class="map-panel-field" title="Teto: abertura para cima (padrão). Parede: abertura voltada para o lado (canaleta aparente em parede)."><span>Montagem</span><select id="obj-ct-orient">${opt([['teto', 'Abertura para cima'], ['invertida', 'Abertura para baixo (fixada sob o teto/laje)'], ['parede', 'Abertura de lado (base encostada na parede)']], c.orientacao || 'teto')}</select></label>
      ${(c.orientacao || 'teto') === 'parede' ? `<label class="map-panel-field" title="Montada de lado: troca o lado para o qual a abertura fica voltada (a base encosta na parede do outro lado)."><span>Inverter lado da abertura</span><input type="checkbox" id="obj-ct-lado" ${c.ladoParede === -1 ? 'checked' : ''}></label>` : ''}
      <div class="map-panel-field" style="display:block;font-size:12px;line-height:1.45;padding:6px 8px;border:1px solid var(--border,#555);border-radius:6px">
        <b>Lista de peças da rota</b><br>
        Comprimento: ${(rl.comprimento || 0).toFixed(2)} m · Barras de ${R.barra} m: ${cheias}${cortadas.length ? ' + ' + cortadas.length + ' cortada(s) (' + cortadas.map((b) => b.L.toFixed(2)).join(', ') + ' m)' : ''}<br>
        ${Object.keys(conex).map((k) => conex[k] + '× ' + k).join('<br>') || 'Sem conexões (trecho reto)'}<br>
        Emendas: ${rl.emendas || 0} · Terminais: ${rl.terminais || 0}<br>
        Suportes: ${sup3.length ? Object.keys(cont).map((k) => cont[k] + '× ' + ((CAT.SUPORTES[k] || {}).rotulo || k)).join('; ') : (A.sup.length + ' posições (o tipo é escolhido ao abrir o "Ver em 3D")')}
        ${(rl.avisos || []).length ? '<br><span style="color:#ffb300">⚠ ' + rl.avisos.join('<br>⚠ ') + '</span>' : ''}
      </div>`;
    }
    return h;
  }
  function wirePanel(panel, obj, ctx, salvarCampo) {
    panel.querySelector('#obj-ct-mont3d')?.addEventListener('click', () => { if (CTMontar377.abrir3D(obj.id) && ctx._closePanel) ctx._closePanel(); });   // [377ª]
    panel.querySelector('#obj-ct-mont2d')?.addEventListener('click', () => CTMontar377.abrir2D(obj.id));
    panel.querySelector('#obj-ct-mtampa')?.addEventListener('change', (e) => { const o = (ctx._map.objects || []).find((x) => x.id === obj.id) || obj, calha = Object.assign({}, o.calha, { tampa: e.target.checked }); o.calha = calha; salvarCampo({ calha }); });
    panel.querySelector('#obj-ct-desligar')?.addEventListener('click', () => { const o = (ctx._map.objects || []).find((x) => x.id === obj.id) || obj; desligarRoteamento(ctx, o); });   // [150ª]
    panel.querySelector('#obj-ct-religar')?.addEventListener('click', () => { const o = (ctx._map.objects || []).find((x) => x.id === obj.id) || obj; religarRoteamento(ctx, o); });
    if (!panel.querySelector('#obj-ct-medida') && !panel.querySelector('#obj-ct-fix') && !panel.querySelector('#obj-tb-medida') && !panel.querySelector('#obj-ct-empe')) return;
    const atual = () => (ctx._map.objects || []).find((o) => o.id === obj.id) || obj;
    const gravar = (patch, reabrir) => { const o = atual(), calha = Object.assign({}, o.calha || {}, patch); const novo = { calha }; o.calha = calha; sincronizarCaixa(o); novo.largura = o.largura; novo.profundidade = o.profundidade; novo.altura = o.altura; salvarCampo(novo); if (reabrir && ctx._openObjectPanel) ctx._openObjectPanel(atual()); };
    const fam = familiaDe(obj.tipo);
    if (ehTuboFam(fam)) TB.wirePanel(panel, gravar, fam);   // [149ª] tipo, bitola, instalação, mudanças, pontas, barriga, abraçadeira
    panel.querySelector('#obj-ct-subtipo')?.addEventListener('change', (e) => { const lista = CAT.medidasDe(fam, e.target.value), m = (atual().calha || {}).medida; gravar({ subtipo: e.target.value, medida: lista.indexOf(m) >= 0 ? m : lista[0] }, true); });
    panel.querySelector('#obj-ct-medida')?.addEventListener('change', (e) => gravar({ medida: e.target.value, chapaMm: undefined }, true));
    panel.querySelector('#obj-ct-tampa')?.addEventListener('change', (e) => gravar({ tampa: e.target.checked }, true));
    panel.querySelector('#obj-ct-tampa-btn')?.addEventListener('click', () => gravar({ tampa: !CAT.resolver(cfgDe(atual())).tampa }, true));   // [148ª] pôr/tirar a tampa
    panel.querySelector('#obj-ct-curvas')?.addEventListener('change', (e) => gravar({ curvas: e.target.value }, true));
    panel.querySelector('#obj-ct-suporte')?.addEventListener('change', (e) => gravar({ suporte: e.target.value }, true));
    panel.querySelector('#obj-ct-contornar')?.addEventListener('change', (e) => gravar({ contornar: e.target.checked }, true));
    panel.querySelector('#obj-ct-divisor')?.addEventListener('change', (e) => gravar({ divisor: e.target.checked }));
    panel.querySelector('#obj-ct-chapa')?.addEventListener('change', (e) => gravar({ chapaMm: +e.target.value }));
    panel.querySelector('#obj-ct-empe')?.addEventListener('change', (e) => gravar({ emPe: e.target.checked }));
    panel.querySelector('#obj-ct-esp')?.addEventListener('change', (e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) gravar({ espacamento: Math.max(ehTuboFam(fam) ? 0.3 : 0.5, Math.min(3, v)) }, true); });
    panel.querySelector('#obj-ct-fix')?.addEventListener('change', (e) => gravar({ fixacao: e.target.value }, true));
    panel.querySelector('#obj-ct-term')?.addEventListener('change', (e) => gravar({ terminais: e.target.checked }, true));
    panel.querySelector('#obj-ct-emendas')?.addEventListener('change', (e) => gravar({ emendas: e.target.checked }, true));
    panel.querySelector('#obj-ct-orient')?.addEventListener('change', (e) => gravar({ orientacao: e.target.value }, true));
    panel.querySelector('#obj-ct-lado')?.addEventListener('change', (e) => gravar({ ladoParede: e.target.checked ? -1 : 1 }));
  }

  // ─────────────────────────── ícones e catálogo ───────────────────────────
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  /** Ícone por TIPO de peça (desenho esquemático, igual para as 3 famílias; a família muda o detalhe de furação/recorte). */
  function iconePara(fam, kind, p) {
    if (ehTuboFam(fam)) return TB.icone(fam, kind, p);   // [149ª]
    const furos = fam === 'eletrocalha' ? '<path d="M8 12h1.5M11.5 12h1.5M15 12h1.5" stroke-width="1.2"/>' : fam === 'perfilado' ? '<circle cx="9" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="15" cy="12" r=".8"/>' : fam === 'canaleta' ? '<path d="M7 9v2M9 9v2M11 9v2M13 9v2M15 9v2M17 9v2" stroke-width="1"/>' : '';
    switch (kind) {
      case 'rota': return svg('<path d="M3 18h6v-7h6v-5h6" stroke-width="3.2" opacity=".35"/><path d="M3 18h6v-7h6v-5h6"/><circle cx="3" cy="18" r="1.4"/><circle cx="9" cy="11" r="1.4"/><circle cx="15" cy="6" r="1.4"/><path d="M19 4l2 2-2 2" />');
      case 'reta': return svg('<path d="M3 9h18M3 15h18M3 9v6M21 9v6"/>' + furos);
      case 'curvaH': return (p && p.ang === 45) ? svg('<path d="M3 15h7l6-6 3 3M3 9h5l6-6"/><path d="M14 3l5 5"/>') : svg('<path d="M3 9h5a7 7 0 0 1 7 7v5M3 15h5a1 1 0 0 1 1 1v5M15 21h-6"/>');
      case 'curvaV': return (p && p.tipo === 'externa') ? svg('<path d="M3 7h7a8 8 0 0 1 8 8v6M3 11h7a4 4 0 0 1 4 4v6"/><path d="M21 18l-3 3-3-3" stroke-width="1.2"/>') : svg('<path d="M3 17h7a8 8 0 0 0 8-8V3M3 13h7a4 4 0 0 0 4-4V3"/><path d="M15 6l3-3 3 3" stroke-width="1.2"/>');
      case 'inversao': return svg('<path d="M3 9h6c3 0 3 6 6 6h6M3 15h6c3 0 3-6 6-6h6"/>');
      case 'teH': return svg('<path d="M3 8h18M3 13h6v8M21 13h-6v8"/>');
      case 'cruzeta': return svg('<path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6"/>');
      case 'teV': return svg('<path d="M3 14h18M3 19h18"/><path d="M9 14v-3a4 4 0 0 1 4-4h0v-4M15 14v-3"/>');
      case 'reducao': return svg('<path d="M3 6h6l6 4h6M3 18h6l6-4h6M3 6v12M21 10v4"/>');
      case 'desvio': case 'desnivel': return svg('<path d="M3 15h5l5-6h8M3 21h5l5-6h8"/>');
      case 'juncao': return svg('<path d="M3 15h18M3 21h18M8 15l6-9h4l-5 9"/>');
      case 'terminal': return svg('<path d="M3 8h12M3 16h12M15 6v12" stroke-width="1.6"/><path d="M15 6h2v12h-2" stroke-width="2.4"/>');
      case 'emenda': case 'emendaI': case 'luva': return svg('<path d="M2 9h20M2 15h20"/><rect x="8" y="7" width="8" height="10" rx="1"/><circle cx="10" cy="12" r=".7"/><circle cx="14" cy="12" r=".7"/>');
      case 'emendaPlana': return p && p.forma === 'X' ? svg('<path d="M12 3v18M3 12h18" stroke-width="3"/>') : p && p.forma === 'T' ? svg('<path d="M3 8h18M12 8v13" stroke-width="3"/>') : svg('<path d="M5 3v16h16" stroke-width="3"/>');
      case 'caixa': return svg('<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M3 12h4M17 12h4' + (p && /[LTX]/.test(p.forma) ? 'M12 17v4' : '') + (p && p.forma === 'X' ? 'M12 3v4' : '') + '"/>');
      case 'saida': return svg('<path d="M3 8h10M3 16h10M13 8v8"/><path d="M13 11h8M13 13h8"/>');
      case 'flange': return svg('<path d="M3 9h12M3 15h12"/><rect x="15" y="5" width="3" height="14"/>');
      case 'tampa': return svg('<path d="M3 10h18M3 10v3M21 10v3"/>');
      case 'divisor': return svg('<path d="M3 8h18M3 16h18M3 12h18" stroke-dasharray="2 1.5"/>');
      case 'caixaTomada': return svg('<path d="M2 10h20M2 14h20"/><rect x="7" y="6" width="10" height="12" rx="1.5"/><path d="M10 11v2M14 11v2"/>');
      case 'sapata': return svg('<path d="M4 20h16M10 20V6h4v14"/>');
      case 'gancho': return svg('<path d="M12 3v12a3 3 0 1 1-3-3"/>');
      case 'supSuspensao': return svg('<path d="M12 2v8M7 10h10v5H7z"/><circle cx="12" cy="2.5" r="1"/>');
      case 'supTrapezio': return svg('<path d="M6 2v16M18 2v16M4 17h16M7 11h10v5H7z"/>');
      case 'supMaoFrancesa': return svg('<path d="M4 3v18M4 8h16M4 18l10-10"/>');
      case 'supBalanco': return svg('<path d="M4 3v18M4 9h16v3H4M7 14v-2"/>');
      case 'supOmega': return svg('<path d="M3 18h4v-8a5 5 0 0 1 10 0v8h4"/>');
      case 'supVertical': return svg('<path d="M4 3v18M10 3v18h6V3h-6M4 8h6M4 16h6"/>');
      case 'supPedestal': return svg('<path d="M5 21h14M12 21V9M6 9h12M8 9V6h8v3"/>');
      case 'vergalhao': return svg('<path d="M12 2v20M10 4h4M10 20h4" /><path d="M11 7l2-1M11 10l2-1M11 13l2-1M11 16l2-1" stroke-width="1"/>');
      case 'chumbador': return svg('<path d="M12 3v14M9 3h6M10 17l2 4 2-4"/>');
      default: return svg('<rect x="4" y="8" width="16" height="8"/>');
    }
  }

  const CATEGORIAS = [
    { id: 'ct-eletrocalhas', label: 'Eletrocalhas (rotas e peças)', cor: '#7f8c99', icone: '🟫', fam: 'eletrocalha' },
    { id: 'ct-perfilados', label: 'Perfilados 38×38 (rotas e peças)', cor: '#6f8aa3', icone: '🔩', fam: 'perfilado' },
    { id: 'ct-canaletas', label: 'Canaletas (rotas e peças)', cor: '#b9b2a5', icone: '▭', fam: 'canaleta' },
    { id: 'ct-fixacao', label: 'Suportes e fixação (eletrocalhas/perfilados)', cor: '#8a7f99', icone: '🔧', fam: 'fixacao' },
  ].concat(TB ? TB.CATEGORIAS : []);   // [149ª] eletrodutos, água fria, água quente, reservatórios/registros
  if (TB) Object.assign(COR2D, TB.CORES2D);

  function registrarCatalogo() {
    const I = window.Icons, OC = window.ObjCategorias;
    if (OC && OC.CATEGORIAS) {
      const faltam = CATEGORIAS.filter((k) => !OC.CATEGORIAS.some((c) => c.id === k.id));
      const idxOutros = OC.CATEGORIAS.findIndex((c) => c.id === 'outros');
      if (faltam.length) OC.CATEGORIAS.splice(idxOutros < 0 ? OC.CATEGORIAS.length : idxOutros, 0, ...faltam.map(({ id, label, cor, icone }) => ({ id, label, cor, icone })));
    }
    CAT.todas().forEach((e) => {
      const fam = e.familia;
      if (I && I.MAP_OBJECT_EXTRAS && !I.MAP_OBJECT_EXTRAS[e.key]) I.MAP_OBJECT_EXTRAS[e.key] = { label: (fam !== 'fixacao' && e.peca.kind !== 'rota' && !/^(Eletrocalha|Perfilado|Canaleta)/.test(e.peca.rotulo) && (!ehTuboFam(fam) || fam === 'agua-fria' || fam === 'agua-quente') ? CAT.FAMILIAS[fam].rotulo + ' — ' : '') + e.peca.rotulo, svg: iconePara(fam, e.peca.kind, e.peca.p) };
      if (OC && OC.definir) OC.definir(e.key, (CATEGORIAS.find((c) => c.fam === fam) || CATEGORIAS[0]).id);
      if (window.OBJECT3D_PROFILES && !window.OBJECT3D_PROFILES[e.key]) {
        // perfil (caixa) usado pelo GHOST genérico do 3D e pelo carimbo do 2D: tamanho REAL da peça avulsa na medida padrão da família
        // (calculado só no 1º acesso — getter preguiçoso: montar as ~66 peças na carga custaria ~70 ms à toa)
        const calcular = () => {
          let w = 0.3, d = 0.3, h = 0.1;
          if (e.peca.kind !== 'rota') { try { const mb = mbPeca({ tipo: e.key, calha: fam === 'fixacao' ? {} : Object.assign({}, ESTADO[fam]) }); if (mb && isFinite(mb.min[0])) { w = r3(mb.max[0] - mb.min[0]) || w; d = r3(mb.max[2] - mb.min[2]) || d; h = r3(mb.max[1] - mb.min[1]) || h; } } catch (_) { /* fica a caixa padrão */ } }
          return { shape: 'box', w, d, h, y0: 0, color: 0xb7bec6 };
        };
        Object.defineProperty(window.OBJECT3D_PROFILES, e.key, { configurable: true, enumerable: true, get() { const v = calcular(); Object.defineProperty(window.OBJECT3D_PROFILES, e.key, { value: v, writable: true, configurable: true, enumerable: true }); return v; }, set(v) { Object.defineProperty(window.OBJECT3D_PROFILES, e.key, { value: v, writable: true, configurable: true, enumerable: true }); } });
      }
      window.ObjectTypes.register(e.key, {
        matchesMesh3D(obj) { return !!(obj && obj.tipo === e.key); },
        malhaPropria(obj) { return !!(obj && obj.tipo === e.key); },
        buildMesh3D,
        matchesDraw2D(obj) { return !!(obj && obj.tipo === e.key); },
        draw2D,
        panelHtml, wirePanel, materialPadrao, aplicarMaterial,   // [150ª] cor = material do corpo; painel mostra o material de fábrica
        semCaixa2D: true,   // [147ª] o mapview não pinta a caixa cinza do objeto: o desenho (faixa da rota / pegada da peça) é todo do draw2D
      });
    });
  }

  registrarCatalogo();
  // [150ª] peças soltas de rotas com o roteamento desligado (não aparecem no catálogo: só nascem de uma rota)
  ['ec', 'pf', 'cn', 'ed', 'af', 'aq'].forEach((pre) => {
    const key = 'ct-' + pre + '-peca';
    // [377ª] nome de gente no painel, na dica do mapa e nas listas (aparecia "ct-ec-peca"); não enumerável: continua fora do catálogo
    if (window.Icons && Icons.MAP_OBJECT_EXTRAS && !Icons.MAP_OBJECT_EXTRAS[key]) Object.defineProperty(Icons.MAP_OBJECT_EXTRAS, key, { configurable: true, enumerable: false, value: { label: { ec: 'Peça de eletrocalha', pf: 'Peça de perfilado', cn: 'Peça de canaleta', ed: 'Peça de eletroduto', af: 'Peça de água fria', aq: 'Peça de água quente' }[pre], svg: iconePara(FAM_DE_PREFIXO[pre] || 'eletrocalha', 'reta', {}) } });
    if (window.OBJECT3D_PROFILES && !window.OBJECT3D_PROFILES[key]) window.OBJECT3D_PROFILES[key] = { shape: 'box', w: 0.2, d: 0.2, h: 0.1, y0: 0, color: 0xb7bec6 };
    window.ObjectTypes.register(key, {
      matchesMesh3D(obj) { return !!(obj && obj.tipo === key); }, malhaPropria(obj) { return !!(obj && obj.tipo === key); },
      buildMesh3D, matchesDraw2D(obj) { return !!(obj && obj.tipo === key); }, draw2D, panelHtml, wirePanel, materialPadrao, aplicarMaterial, semCaixa2D: true,
    });
  });
  instalarHookMapping();

  window.CableTraySystem = {
    TITULOS: { geral: TITULO_MEDIDA_GERAL, medida: TITULO_MEDIDA, subtipo: TITULO_SUBTIPO },
    serArgs, desArgs, calhaBaseDe, mapaMudou,   // [377ª] montagem peça por peça
    ESTADO, CATEGORIAS, ehCT, ehRota, ehPecaFixa, pecasDaRota, desligarRoteamento, religarRoteamento, ehTuboFam, novaRota, familiaDe, prefixoDe, cfgDe, mbPeca, opcRota, pontosLocais, pontosMundo, specDeRota, analise2D, desenharRota2D, desenharPeca2D,
    sincronizarCaixa, prepararNovo, ambienteDoMotor, acerta2D, poligonos2D, contem2D, geomRota2D, iconePara, simboloSuporte, suportes3D: _suportes3D, panelHtml, wirePanel,
    /** Esquece caches de um objeto (removido/editado). */
    esquecer(id) { _cache2D.delete(id); _suportes3D.delete(id); },
  };
  /* [378ª] durante um quadro do mapa 2D nada muda no mapa: as relações calculadas para a primeira rota servem para todas */
  (function quadro2D(n) { const R = window.Map2DRenderer; if (!R || !R.prototype || !R.prototype._renderFrame) { if (n < 200) setTimeout(() => quadro2D(n + 1), 300); return; } if (R.prototype._ct378) return; R.prototype._ct378 = true; const r0 = R.prototype._renderFrame; R.prototype._renderFrame = function () { const a = _q2d; _q2d = a || new Map(); try { return r0.apply(this, arguments); } finally { _q2d = a; } }; })(0);
})();
