/* =====================================================================================================================
 * js/camadas-selecao.js — [287ª rodada, 25/10/2026] JANELA CAMADAS: SELECIONAR TODOS OS OBJETOS DA ABA / PASTA / CAMADA.
 *
 * Pedido: "Ao se selecionar uma aba ou pasta, deve ser possível selecionar todos os objetos nela. Acredito que deve ser uma sistemática muito
 * semelhante ao 'Mover tudo junto' […]. Deste modo, todos os objetos das camadas contidas dentro da aba ou pasta ficam selecionados, os botões
 * que aparecem quando se seleciona vários objetos também aparecem no cabeçalho da grade do mapa 2D e é possível clicar neles ('Fundir' e
 * 'Agrupar')."
 *   • Botão "☑" na barra de baixo da janela Camadas e "☑ Selecionar tudo" nas configurações da aba/pasta: seleciona todos os elementos (objetos,
 *     paredes, portas e janelas soltas, textos, medidas e traços) de todas as camadas da aba/pasta em foco — ou da camada em foco/ativa.
 *   • A ferramenta Selecionar é ligada (sai do Modo Navegação, se preciso) e a barra da ferramenta mostra os botões de seleção múltipla
 *     ("Fundir", "🔗 Agrupar"…). Camadas bloqueadas ficam de fora (avisa).
 *   • Atalho: Ctrl+A com o foco numa aba/pasta/camada da janela Camadas.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  const T = () => window.LayerTree;

  /** chaves "kind:id" de todos os elementos das camadas do alvo (nó = aba/pasta, ou uma camada) */
  function chavesDe(M, alvo) {
    const m = M._map; if (!m || !alvo) return { chaves: [], nome: '', bloq: 0 };
    let camadas = [];
    if (alvo.tipo === 'no' && T() && T().camadasDe) camadas = T().camadasDe(m, alvo.id);
    else camadas = (m.layers || []).filter((l) => l.id === alvo.id);
    const livres = camadas.filter((l) => !l.bloqueada), ids = new Set(livres.map((l) => l.id)), bloq = camadas.length - livres.length;
    const chaves = [], add = (arr, kind) => (m[arr] || []).forEach((e) => { if (e && ids.has(e.layerId) && e.visibility !== false && !((arr === 'portas' || arr === 'janelas') && e.parentWallId)) chaves.push(kind + ':' + e.id); });
    add('objects', 'object'); add('walls', 'wall'); add('portas', 'porta'); add('janelas', 'janela'); add('textos', 'text'); add('medidas2d', 'medida2d'); add('tracos2d', 'traco2d');
    const no = alvo.tipo === 'no' && T() && T().no ? T().no(m, alvo.id) : null, cam = !no ? (m.layers || []).find((l) => l.id === alvo.id) : null;
    return { chaves, nome: (no && no.nome) || (cam && cam.nome) || '', bloq };
  }
  function alvoAtual(M) {
    const f = M._camadasFoco; if (f && f.id) return f;
    return M._activeLayerId ? { tipo: 'camada', id: M._activeLayerId } : null;
  }
  MV.selecionarTudoCamadas287 = function (alvo) {
    alvo = alvo || alvoAtual(this); if (!alvo) { toast('Escolha uma aba, pasta ou camada na janela Camadas.', 'warn'); return 0; }
    const { chaves, nome, bloq } = chavesDe(this, alvo);
    if (!chaves.length) { toast('Nada para selecionar em "' + (nome || 'camada') + '"' + (bloq ? ' (camadas bloqueadas)' : '') + '.', 'warn'); return 0; }
    try { if (this._navMode && this._toggleNavMode) this._toggleNavMode(); } catch (e) { /* ignora */ }
    try { if (!/^(select|lasso|ellipse)$/.test(this._ptool || '') && this._ativarBotaoFerramenta) this._ativarBotaoFerramenta('select'); } catch (e) { /* ignora */ }
    this._toolSelection = new Set(chaves); this._redrawDirty = true;
    try { this._updateToolCtx && this._updateToolCtx(); } catch (e) { /* ignora */ }
    toast('☑ ' + chaves.length + ' elemento(s) de "' + (nome || 'camada') + '" selecionado(s)' + (bloq ? ' — ' + bloq + ' camada(s) bloqueada(s) ficaram de fora' : '') + '. Use Fundir / 🔗 Agrupar na barra da ferramenta.');
    return chaves.length;
  };

  /* [343ª] "O botão, bem à esquerda, para selecionar todos os objetos, deve ficar dentro da janela de propriedades de cada camada, assim como é
   * em uma pasta ou aba.": o ☑ saiu da barra de baixo da janela Camadas (287ª) e virou a linha "☑ Selecionar todos os objetos desta camada"
   * em ⚙️ Propriedades da camada (na aba/pasta ele já ficava nas configurações, logo abaixo). O atalho Ctrl+A na janela Camadas continua. */
  function instalarProps() {
    if (typeof MV._openLayerPropertiesPanelImpl !== 'function') return false;
    if (MV._openLayerPropertiesPanelImpl._sel343) return true;
    const orig = MV._openLayerPropertiesPanelImpl;
    MV._openLayerPropertiesPanelImpl = function (layerId) {
      const r = orig.apply(this, arguments);
      try {
        const m = this._layerPropsModalEl, ok = m && m.querySelector('#layerprops-ok'); if (!m || !ok || m.querySelector('#layerprops-sel343')) return r;
        const linha = document.createElement('div'); linha.className = 'map-panel-field'; linha.id = 'layerprops-sel343'; linha.style.cssText = 'display:flex;align-items:center;gap:8px;margin:8px 0';
        linha.innerHTML = '<span style="flex:1">☑ Selecionar todos os objetos desta camada</span><button type="button" class="btn sm secondary" title="Seleciona todos os elementos desta camada (objetos, paredes, portas e janelas soltas, textos, medidas e traços) e fecha esta janela; a barra da ferramenta mostra Fundir e 🔗 Agrupar">Selecionar tudo</button>';
        const onde = ok.closest('.map-panel-actions, .modal-actions, .form-actions') || ok.parentElement; onde.parentElement.insertBefore(linha, onde);
        linha.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); try { ok.click(); } catch (x) { /* fecha como der */ } this.selecionarTudoCamadas287({ tipo: 'camada', id: layerId }); });
      } catch (e) { console.warn('[Camadas 343]', e); }
      return r;
    };
    MV._openLayerPropertiesPanelImpl._sel343 = true; return true;
  }
  if (!instalarProps()) { const tp = setInterval(() => { if (instalarProps()) clearInterval(tp); }, 300); setTimeout(() => clearInterval(tp), 30000); }
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || (e.key || '').toLowerCase() !== 'a') return;
    const p = MV._layersPanelEl, ae = document.activeElement; if (!p || !p.isConnected || !MV._camadasFoco) return;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
    if (!(p.contains(ae) || p.matches(':hover'))) return;
    e.preventDefault(); e.stopPropagation(); MV.selecionarTudoCamadas287();
  }, true);

  /* configurações da aba/pasta: "☑ Selecionar tudo" junto do "Mover tudo junto" */
  function instalarGLS() {
    const G = window.GroupLayerSettings; if (!G || typeof G.desenhar !== 'function' || G.desenhar._sel287) return !!(G && G.desenhar && G.desenhar._sel287);
    const d0 = G.desenhar;
    G.desenhar = function () {
      const r = d0.apply(this, arguments);
      try {
        const st = this._st, el = this._el; if (!st || !el || el.querySelector('#gls287-sel')) return r;
        const ref = el.querySelector('#gls284-junto'); const lab = ref && ref.closest('label'); if (!lab) return r;
        lab.insertAdjacentHTML('afterend', '<div class="map-panel-field" id="gls287-sel"><span>☑ Selecionar todos os objetos daqui</span><button type="button" class="btn sm secondary" title="Seleciona todos os elementos de todas as camadas desta aba/pasta (as bloqueadas ficam de fora); a barra da ferramenta mostra Fundir e 🔗 Agrupar">Selecionar tudo</button></div>');
        el.querySelector('#gls287-sel button').addEventListener('click', () => st.mv.selecionarTudoCamadas287({ tipo: 'no', id: st.id }));
      } catch (e) { console.warn('[Camadas 287]', e); }
      return r;
    };
    G.desenhar._sel287 = true; return true;
  }
  if (!instalarGLS()) { const t = setInterval(() => { if (instalarGLS()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
  window.CamadasSelecao287 = { chavesDe };
})();
