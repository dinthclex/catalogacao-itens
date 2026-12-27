/* ============================================================================================================================================
 * js/config-projeto-378.js — [378ª rodada, lote 8] CONFIGURAÇÕES 3D PRÓPRIAS DE UM PROJETO (window.ConfigProjeto378)
 *
 * Pedido (verbatim): "Faça um projeto com todas as otimizações possíveis, deixando até a resolução mínimo configurada nas 'configurações 3D', com
 * sistema de ar central, sistema de água e esgoto, sistema de rede."
 *
 * CAUSA de precisar disto: as Configurações 3D eram uma só para o app inteiro. Um projeto que pedisse a imagem mínima, sem sombras e com tudo o que
 * alivia ligado mudaria também todos os outros mapas da pessoa, e ela teria de desfazer opção por opção.
 *
 * O QUE FAZ
 *  • O mapa pode levar as próprias opções: map.config3d378 = { ativo, nome, valores }. Vão junto na exportação e na cópia do mapa.
 *  • Ao abrir esse mapa no Ver em 3D, as opções dele entram por cima das da pessoa; ao sair, voltam as dela. O que está gravado como configuração da
 *    pessoa não muda: a gravação de 'mapa3dConfig' sempre recebe os valores dela para as opções que o projeto cobre.
 *  • Mudar uma dessas opções em Configurações 3D com o projeto aberto muda a do projeto; mudar qualquer outra muda a da pessoa.
 *  • Resolução "mínima": o valor não é fixo. Segue o campo "Resolução mínima ao baixar sozinha" das Configurações 3D da pessoa (500 × 300 se ela
 *    não mexeu); mudou lá, muda no projeto.
 *  • Ao entrar, uma notificação diz que as opções são do projeto e tem o botão de usar as da pessoa. Em Configurações 3D › 🏢 Configurações deste
 *    projeto dá para ligar, desligar, gravar as de agora no mapa, pôr todas as otimizações e tirar do mapa.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.ConfigProjeto378) return;
  const MC = () => window.MapConfig, V3 = () => window.View3D, MV = () => window.MapView;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const copia = (v) => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
  const de = (m) => (m && m.config3d378 && m.config3d378.valores && typeof m.config3d378.valores === 'object' ? m.config3d378 : null);
  /* o que é da pessoa ou da máquina, nunca do projeto */
  const FORA = /^(_|presets3D|leve353$|desempenhoAuto352$|perfilGrafico375$|avisoGraficos375$|historico|pc4antes377$|gl377$|resMin[WH]363$)/;

  /** todas as otimizações do app ligadas de uma vez. `resolucaoCustom3D.min` = segue a resolução mínima das Configurações 3D da pessoa */
  const TUDO = {
    /* imagem */
    resolucao3D: 'custom', resolucaoCustom3D: { min: true, fit: 'caber' }, pixelRatio350: 1, resolucaoAdaptativa3D: false, antialiasing3D: false, fpsLimite: 30, fpsSemFoco3D: '15',
    /* até onde se vê e o que é montado */
    renderDistance: 24, cameraZFar: 26, neblina3DAtiva: true, neblinaNoLimite292: true, neblinaInicio378: 75, neblinaHorizonte: 'cobrir', distanciaManda299: true,
    cargaPorDistancia: true, descarregarLonge: true, descarregarEstruturas372: true, cargaPerto375: { ativo: true, m: 26 }, montagemFolga353: 2, montagemEstruturasNaHora3D: false, montagemAoEntrar3D: 'lotes', montagemMapaMuda3D: 'lotes',
    objetoRenderModo: 'chunk', chunksAtivos: true, raioChunksAtivos: 26, chunk3D: true, hlodPortasJanelas: true, hlodDentroDistancia341: true,
    /* menos chamadas de desenho. [379ª] a célula única (js/celula-unica-378.js) no lugar de "Somente cores": junta do mesmo jeito, mas com níveis de detalhe, sem desenhar o que está escondido e com as
       texturas. Medido nas 8 abas do projeto do catálogo (quadros por segundo, parada): torre 18 → 28, pátio 29 → 51, estação das águas 50 → 60, cidade 21 → 33, grandes obras 27 → 40,
       energia 44 → 46, transportes 39 → 52, prédios de peças 27 → 40 */
    limiteObjeto378: { ativo: true, tri: 12000 }, superficie375: { modo: 'padrao' }, celula378: { modo: 'ligada' }, assarAuto341: true, assarInstancias: true, otimizadorFps: true, prototipos353: true, nanite318: true, atualizacaoIncremental3D: true, aquecerGPU292: true,
    oclusaoParedes: true, oclusaoGPU: false, objetoLimitePorFrameAtivo: true, objetoLimitePorFrame: 600, limiteChamadasAtivo: true, limiteChamadas: 400, orcamento373: { triAtivo: true, triMax: 200000 },
    longe375: { modo: 'auto', dist: 14 }, lodObjetosPequenos3D: 15, prioridade375: 'fluidez',
    /* materiais, luz e sombra */
    shadersCenario: 'simples', materiaisSimples353: true, semTexturas3D: true, semTexturasTexto378: true, anisotropia3D: 1, lowPoly3D: true, sombras3D: 'desligadas', sombra377: { modo: 'sem', filtro: 'simples' }, modoLuminarias3D: 'leve',
    espelho3D: 'painel', aluminio3D: 'basico', vidroJanela3D: 'atual', refracaoVidros3D: false, tipoChao3D: 'xadrez', quadriculadoChao3D: false, semCantosArredondados: true, guardaCorpoSuavizarCantos: false,
    calhaLowpoly3D: true, calhaMateriaisBaratos3D: true, calhaSemFuros3D: true, calhaSemEmendas3D: true,
    monPom316: false, monPomQualidade316: 'baixa', detRelevo317: false, monVariacao317: false, monSolo317: false, monOrm317: false, chuva3D345: false,
    /* lógica por quadro */
    logicaChunksAtivos: true, raioLogica: 14, orcamentoLogica: 4, scriptsModo353: 'perto', scriptsRaio353: 14, ritmo375: { scripts: 10, info: 500, filtro: 'rapido' }, ritmoLogica340: 'auto', miraIntervaloMs340: 'auto', raioDist377: 15,
    /* a mira continua exata (raycastPrecision fica como a pessoa deixou): com a caixa de colisão o E pegaria o objeto inteiro, e não a porta, a gaveta ou a tomada dele */
    raycastHighlightStyle: 'outline2d',
  };

  /** [379ª] mapa que levou a lista de opções de antes e não mexeu nela: passa para a célula única uma vez (c.receita = 2). Quem escolher "Somente cores" de novo fica com ela. */
  function receitaNova(c) {
    const v = c.valores, s = v.superficie375, l = v.longe375; if (c.receita === 2 || !s || s.modo !== 'cores' || s.chamada !== 'juntas' || v.celula378 !== undefined || !l || l.modo !== 'caixas') return false;
    v.superficie375 = { modo: 'padrao' }; v.celula378 = { modo: 'ligada' }; v.longe375 = Object.assign({}, l, { modo: 'auto' }); c.receita = 2; return true;
  }
  let at = null;   /* projeto em uso: { id, mapa, vals, pess, chaves:Set } */
  const minima = (c) => ({ w: Math.max(64, Math.round(+c.resMinW363) || 500), h: Math.max(64, Math.round(+c.resMinH363) || 300) });
  const resolver = (k, v, c) => (k === 'resolucaoCustom3D' && v && v.min ? Object.assign(minima(c), { fit: v.fit || 'caber' }) : copia(v));
  /** O motor recebe a configuração antes dos ouvintes, e enquanto eles são avisados ninguém remonta a cena: quem chamou monta uma vez só, no fim. Sem
   *  isto, a opção de low poly (e a comparação das opções no Ver em 3D) montava a cena uma vez a mais ao entrar. */
  function avisar() {
    const M = MC(), V = V3(), c = M._cache, r0 = V && V._rebuildScene;
    try { if (V && V._engine && V._engine.setConfig) V._engine.setConfig(Object.assign({}, c)); } catch (e) { console.warn('[Projeto 378] motor:', e); }
    if (typeof r0 === 'function') V._rebuildScene = () => Promise.resolve();
    try { (M._listeners || []).slice().forEach((f) => { try { f(M._cache); } catch (e) { console.warn('[Projeto 378] ouvinte:', e); } }); } finally { if (typeof r0 === 'function') V._rebuildScene = r0; }
  }

  /** entra com as opções do mapa (chamado pelo Ver em 3D logo depois de carregar o mapa e antes de montar a cena) */
  function entrar(map) {
    if (at) sair(); const c = de(map), M = MC(); if (!c || c.ativo === false || !M || !M._cache) return false; receitaNova(c);
    const cur = M._cache, vals = {}, pess = {}; Object.keys(c.valores).forEach((k) => { if (FORA.test(k)) return; vals[k] = resolver(k, c.valores[k], cur); if (k in cur) pess[k] = cur[k]; });
    at = { id: map.id, mapa: map, vals, pess, chaves: new Set(Object.keys(vals)) }; M._cache = Object.assign({}, cur, vals); avisar(); return true;
  }
  function sair() {
    const M = MC(), a = at; if (!a || !M) return false; at = null; const n = Object.assign({}, M._cache); a.chaves.forEach((k) => { if (k in a.pess) n[k] = a.pess[k]; else delete n[k]; }); M._cache = n; avisar(); return true;
  }
  /** os valores da pessoa, sem o que é do projeto (é isto que vai para o banco) */
  const daPessoa = (v) => { const n = Object.assign({}, v); at.chaves.forEach((k) => { if (k in at.pess) n[k] = at.pess[k]; else delete n[k]; }); return n; };
  const mapaVivo = () => { const V = V3(), M = MV(), id = at && at.id; if (V && V._map && (!id || V._map.id === id)) return V._map; if (M && M._map && (!id || M._map.id === id)) return M._map; return at ? at.mapa : null; };
  let tG = 0; const gravarMapa = () => { clearTimeout(tG); tG = setTimeout(() => { const m = mapaVivo(); try { if (m && window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { console.warn('[Projeto 378] gravar:', e); } }, 500); };
  /** separa o que muda: opção do projeto fica no projeto */
  function anotar(patch, previa) {
    if (!at || !patch) return patch; const m = mapaVivo(), c = de(m); let mudou = false, p = patch;
    Object.keys(patch).forEach((k) => { if (!at.chaves.has(k)) return; at.vals[k] = patch[k]; if (previa) return; if (c) { c.valores[k] = copia(patch[k]); mudou = true; } });
    if (c && ('resMinW363' in patch || 'resMinH363' in patch) && c.valores.resolucaoCustom3D && c.valores.resolucaoCustom3D.min) { const r = resolver('resolucaoCustom3D', c.valores.resolucaoCustom3D, Object.assign({}, MC()._cache, patch)); at.vals.resolucaoCustom3D = r; p = Object.assign({}, patch, { resolucaoCustom3D: r }); }
    if (mudou) gravarMapa(); return p;
  }
  function ganchos() {
    const M = MC(), D = window.DB; if (!M || !D || typeof D.setSetting !== 'function' || M._cp378) return !!(M && M._cp378); M._cp378 = true;
    ['set', 'setSilencioso'].forEach((n) => { const o = M[n]; if (typeof o === 'function') M[n] = function (patch) { return o.call(this, anotar(patch)); }; });
    const p0 = M.previewSet; if (typeof p0 === 'function') M.previewSet = function (patch) { return p0.call(this, anotar(patch, true)); };
    const s0 = D.setSetting; D.setSetting = function (k, v) { if (at && k === 'mapa3dConfig' && v && typeof v === 'object') return s0.call(this, k, daPessoa(v)); return s0.apply(this, arguments); };
    return true;
  }

  // ─────────────── aviso ao entrar ───────────────
  const resTxt = () => { const c = (MC() && MC()._cache) || {}, r = c.resolucaoCustom3D; return r && r.w ? r.w + ' × ' + r.h : 'automática'; };
  async function refazer() { const V = V3(); try { if (V && V._engine && V._map && V._rebuildScene) await V._rebuildScene({ completo: true }); } catch (e) { console.warn('[Projeto 378]', e); } }
  /** liga ou desliga as opções do projeto no mapa aberto (vale na hora no Ver em 3D) */
  async function definir(ligar) { const m = mapaVivo() || atual(), c = de(m); if (!c) return false; c.ativo = !!ligar; const V = V3(); if (V && V._map === m && V._engine) { if (ligar) entrar(m); else sair(); await refazer(); } gravarMapa2(m); atualizar(); return true; }
  const gravarMapa2 = (m) => { try { if (m && window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { /* ignora */ } };
  const atual = () => { const V = V3(), M = MV(); return (V && V._map) || (M && M._map) || null; };
  let avisado = null;
  function notificar(map) {
    const A = window.App369; if (!A || !A.toastBotoes || avisado === map.id) return; avisado = map.id; let ja = false;
    A.toastBotoes('🏢 Este projeto abre com as configurações 3D dele: todas as otimizações e a imagem na resolução mínima (' + resTxt() + '). As suas não mudam e voltam ao sair.', [
      ['Usar as minhas', async (b, en) => { if (ja) return; ja = true; const f = en && en.el && en.el.querySelector('.toast-fechar'); if (f) f.click(); await definir(false); try { Utils.toast('As suas configurações 3D valem neste mapa. Para voltar às do projeto: Configurações 3D › 🏢 Configurações deste projeto.', { type: 'ok' }); } catch (e) { /* ignora */ } }, 'Imagem, texturas, sombras e distância como você configurou. O projeto continua com as dele guardadas'],
      ['⚙️ Ver quais são', () => abrirSecao(), 'Abre as Configurações 3D na parte do projeto'],
    ], 14000);
  }
  async function abrirSecao() { if (window.App369 && App369.abrirEm) return App369.abrirEm('#mc-projeto378'); }   /* [380ª, A9] funciona sempre: na notificação, no histórico do sininho, com a janela aberta ou fechada */

  // ─────────────── Configurações 3D › 🏢 Configurações deste projeto ───────────────
  function resumo(c, base) {
    const v = c.valores, r = v.resolucaoCustom3D ? resolver('resolucaoCustom3D', v.resolucaoCustom3D, base) : null, p = [];
    if (r) p.push('imagem ' + r.w + ' × ' + r.h + (v.resolucaoCustom3D.min ? ' (a mínima)' : '')); if (v.renderDistance) p.push('até ' + v.renderDistance + ' m'); if (v.semTexturas3D) p.push(v.semTexturasTexto378 ? 'texturas só no que tem texto ou desenho' : 'sem texturas'); if (v.sombras3D === 'desligadas') p.push('sem sombras'); if (v.superficie375 && v.superficie375.modo !== 'padrao') p.push('malhas juntas'); if (v.longe375 && v.longe375.modo === 'caixas') p.push('caixas a partir de ' + v.longe375.dist + ' m'); if (v.limiteChamadasAtivo) p.push('até ' + v.limiteChamadas + ' chamadas por quadro');
    return p.join(', ') + ' e mais ' + Math.max(0, Object.keys(v).length - p.length) + ' opções';
  }
  function corpo() {
    const m = atual(), c = de(m), M = MC(), base = (M && M._cache) || {}, b = (id, t, tit, dis) => '<button type="button" class="btn sm secondary' + (dis ? ' mc-desabilitado' : '') + '"' + (dis ? ' disabled' : '') + ' data-p378="' + id + '" title="' + esc(tit) + '">' + t + '</button>';
    return '<h4 title="Um mapa pode levar as próprias opções do 3D. Ao abri-lo, elas valem no lugar das suas; ao sair, as suas voltam. As suas não são alteradas.">🏢 Configurações deste projeto</h4>'
      + '<div style="font-size:12.5px;margin-bottom:6px" title="' + esc(c ? Object.keys(c.valores).map((k) => k + ': ' + JSON.stringify(c.valores[k])).join('\n') : '') + '">' + (!m ? 'Abra um mapa para ver ou guardar as opções dele.' : !c ? 'Este mapa segue as suas configurações 3D.' : (c.ativo === false ? 'Este mapa tem opções guardadas, mas está usando as suas. Guardadas: ' : 'Em uso no Ver em 3D deste mapa: ') + esc(resumo(c, base)) + '.') + '</div>'
      + '<label class="radio-opt' + (c ? '' : ' mc-desabilitado') + '"><input type="checkbox" data-p378="ativo"' + (c && c.ativo !== false ? ' checked' : '') + (c ? '' : ' disabled') + '><span><span class="t">Usar as opções do projeto neste mapa</span></span></label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + b('tudo', '⚡ Pôr todas as otimizações', 'Guarda neste mapa todas as opções que aliviam o 3D, com a imagem na resolução mínima das suas configurações. Só vale neste mapa.', !m) + b('agora', '💾 Guardar as de agora', 'Guarda neste mapa as opções de desempenho como estão neste momento.', !m) + b('tirar', '🗑️ Tirar deste mapa', 'O mapa volta a seguir as suas configurações 3D.', !c) + '</div>';
  }
  function atualizar() { const d = document.getElementById('mc-projeto378'); if (d) d.innerHTML = corpo(); }
  /** opções de desempenho como estão agora (as mesmas chaves de TUDO) */
  const deAgora = () => { const c = (MC() && MC()._cache) || {}, v = {}; Object.keys(TUDO).forEach((k) => { if (c[k] !== undefined) v[k] = copia(c[k]); }); return v; };
  async function guardar(valores, nome) { const m = atual(); if (!m) return false; m.config3d378 = { ativo: true, nome: nome || (de(m) || {}).nome || '', valores: copia(valores) }; gravarMapa2(m); const V = V3(); if (V && V._map === m && V._engine) { entrar(m); await refazer(); } atualizar(); return true; }
  async function tirar() { const m = atual(); if (!m || !de(m)) return false; const era = at && at.id === m.id; if (era) sair(); delete m.config3d378; gravarMapa2(m); if (era) await refazer(); atualizar(); return true; }
  function registrar() {
    if (!window.MapConfigExtras) { setTimeout(registrar, 300); return; }
    MapConfigExtras.registrar({ id: 'projeto378', ordem: 3, html: () => '<div class="mapconfig-section" id="mc-projeto378">' + corpo() + '</div>', wire(modal) {
      const d = modal.querySelector('#mc-projeto378'); if (!d) return;
      d.addEventListener('change', (e) => { if (e.target.dataset.p378 === 'ativo') definir(e.target.checked); });
      d.addEventListener('click', async (e) => { const b = e.target.closest('button[data-p378]'); if (!b || b.disabled) return; e.preventDefault(); const a = b.dataset.p378; if (a === 'tudo') await guardar(TUDO); else if (a === 'agora') await guardar(deAgora()); else if (a === 'tirar') await tirar(); });
    } });
  }
  registrar();
  (function ligar(n) { if (!ganchos() && n < 200) setTimeout(() => ligar(n + 1), 50); })(0);

  window.ConfigProjeto378 = { TUDO, de, entrar, sair, definir, guardar, tirar, notificar, resumo, get ativo() { return !!at; }, get valores() { return at ? Object.assign({}, at.vals) : null; }, daPessoa: () => (at ? daPessoa(MC()._cache) : Object.assign({}, MC()._cache)) };
})();
