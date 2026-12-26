/* =====================================================================================================================
 * js/camadas/LayerPanelManager.js — [227ª] JANELA "🗂️ Camadas" COM ABAS, GRUPOS ANINHADOS, LINHA COMPACTA EM GRADE E MODO PASTA.
 *
 * Pedidos desta rodada (resumo):
 *  • Camadas fundidas: um clique só SELECIONA (destaca) a camada; DUPLO clique na divisão abre a configuração dela; clicar e SEGURAR 2 s
 *    alterna a visibilidade. "Desfundir" tira só a camada selecionada (ela fica logo ao lado), até sobrar uma.
 *  • Apresentação alternativa da linha: nome à esquerda, bloco de células no meio (rótulos curtos C/B/V/H…), olho à direita; nela dá
 *    para escolher entre clique direto e segurar 2 s para alternar a visibilidade.
 *  • Arrastar para reordenar (dentro do grupo, entre grupos, para dentro de grupo/aba, para uma célula da grade).
 *  • Sem cadeado ao lado do olho dos grupos; célula bloqueada ganha canto cortado + contorno tracejado. Camada bloqueada não é alvo de
 *    edição nem de destaque (hover), mesmo selecionada (2D: _layerInteractable; 3D: hoverPick/modo edição).
 *  • Tabela com células mescladas (colspan/rowspan) configurada na janela do grupo (GroupLayerSettings.js).
 *  • Formato "diretório": duplo clique entra no nível; abaixo do título, trilha de ícones clicável ("🗂️ › 📁 › 📁") + ⚙️ do nível.
 *  • Abas de escopo no topo (macro-grupos), com transição de deslize; olho da aba oculta tudo dentro (herança estrita).
 * Lógica de árvore em LayerTree.js; grade em GridMatrixParser.js; tudo em memória (o mapa aberto) e gravado pelo _saveMap com espera.
 * O que já existia (barra de ferramentas: excluir, duplicar, mesclar, propriedades, histórico) é reaproveitado: o desenho base de
 * js/mapview-camadas.js roda primeiro e esta camada troca só a lista e os botões que dependem da árvore.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView, T = window.LayerTree, G = window.GridMatrixParser;
  if (!MV || !T || !G || typeof MV._renderLayersPanelImpl !== 'function') { console.error('[LayerPanelManager] dependências ausentes'); return; }
  const esc = (s) => (window.Utils && Utils.escapeHtml ? Utils.escapeHtml(String(s == null ? '' : s)) : String(s));
  const SEGURAR_PADRAO = 1;   /* [228ª] segundos (antes 2 s fixos) — escolhível em ⚙️ da aba/pasta */

  if (Array.isArray(MV._CAMADAS_SNAP_CAMPOS)) ['camadasNos', 'camadasAbaAtiva', 'camadasOrdem'].forEach((c) => { if (MV._CAMADAS_SNAP_CAMPOS.indexOf(c) < 0) MV._CAMADAS_SNAP_CAMPOS.push(c); });   /* [229ª] + ordem exata */

  /* ---------- camada bloqueada: fora do alcance de clique/hover (2D) ---------- */
  const li0 = MV._layerInteractable;
  /* [255ª] camada ativa DESATIVADA pela aba/pasta mostrada (Configurações 2D › Janela Camadas › camadasDesativarForaDaAba): nada dela fica ao
     alcance de hover/seleção/edição — como se nenhuma camada estivesse selecionada (no método "todas as camadas" nada muda). */
  if (typeof li0 === 'function') MV._layerInteractable = function (layerId) { if (layerId && this._elLayerLocked && this._elLayerLocked(layerId)) return false; if (layerId && this._metodoInteracaoCamadas !== 'todas' && this._camadaDesativadaPelaAba()) return false; return li0.call(this, layerId); };
  /* [255ª] criar algo novo com a camada ativa desativada pela aba: avisa e não cria (o mesmo ponto em que a camada bloqueada já barra) */
  const alb0 = MV._activeLayerLocked;
  if (typeof alb0 === 'function') MV._activeLayerLocked = function () {
    if (this._camadaDesativadaPelaAba()) { const l = T.camada(this._map, this._activeLayerId); Utils.toast(`A camada ativa${l ? ' ("' + l.nome + '")' : ''} está em outra aba/pasta e fica desativada enquanto esta aba/pasta é mostrada — clique numa camada daqui (ou volte para "Todas") antes de criar algo novo.`, { type: 'warn' }); return true; }
    return alb0.apply(this, arguments);
  };

  /* ---------- [255ª] camada ativa observável: "ao selecionar outra camada, a verificação dos objetos que estão dentro da área de seleção deve
   * ser refeita". _activeLayerId vira propriedade com get/set (todo lugar do app que troca a camada ativa passa por aqui) e, junto com a troca
   * de aba/pasta, dispara window 'camada-ativa-mudou' {detail:{id, desativada}} e refaz a seleção por área (retângulo/laço/elipse). ---------- */
  {
    const d = Object.getOwnPropertyDescriptor(MV, '_activeLayerId');
    if (!d || !d.get) {
      let val = MV._activeLayerId;
      Object.defineProperty(MV, '_activeLayerId', { configurable: true, enumerable: true, get() { return val; }, set(v) { if (v === val) return; val = v; MV._camadasEscopoCache = null; MV._camadasAvisarAtiva(); } });
    }
  }
  /** Escopo mostrado na janela (pasta em que se entrou > aba ativa) — null = "Todas" na raiz. */
  MV._camadasEscopoAtual = function () { const m = this._map; if (!m) return null; try { return this._camadasRaiz(); } catch (e) { return null; } };
  /** A camada `id` aparece no escopo mostrado (aba/pasta)? */
  MV._camadasNoEscopo = function (id) {
    const m = this._map, l = m && T.camada(m, id); if (!l) return false;
    const raiz = this._camadasEscopoAtual(); if (!raiz) return true;
    return !!l.grupoPai && T.descendeDe(m, l.grupoPai, raiz);
  };
  /** Opção nas Configurações 2D (padrão ligado). */
  MV._camadasOpcaoDesativar = function () { return !(window.MapConfig && MapConfig._cache && MapConfig._cache.camadasDesativarForaDaAba === false); };
  /** A camada ativa está desativada pela aba/pasta mostrada? (só com a janela Camadas aberta — é a aba que se está vendo naquele momento).
   *  Consultada por elemento nos hit-tests: guarda o resultado até mudar camada ativa, aba, pasta, opção ou a árvore. */
  MV._camadaDesativadaPelaAba = function () {
    const m = this._map, id = this._activeLayerId, painel = !!this._layersPanelEl, op = this._camadasOpcaoDesativar();
    if (!m || !id || !painel || !op) return false;
    const c = this._camadasEscopoCache, aba = m.camadasAbaAtiva || null, pasta = this._camadasPasta || null;
    if (c && c.m === m && c.id === id && c.aba === aba && c.pasta === pasta && c.v === (this._camadasVersao || 0)) return c.r;
    const r = !!T.camada(m, id) && !this._camadasNoEscopo(id);
    this._camadasEscopoCache = { m, id, aba, pasta, v: this._camadasVersao || 0, r };
    return r;
  };
  /** Avisa (uma vez por mudança real) que a camada ativa — ou o estado "desativada pela aba" — mudou. */
  MV._camadasAvisarAtiva = function () {
    if (this._camadasAvisoPend) return; this._camadasAvisoPend = true;
    Promise.resolve().then(() => {
      this._camadasAvisoPend = false;
      let des = false; try { des = this._camadaDesativadaPelaAba(); } catch (e) { /* ignora */ }
      const id = this._activeLayerId || null, sig = id + '|' + des + '|' + (this._map ? this._map.id : '');
      if (sig === this._camadasAtivaSig) return; this._camadasAtivaSig = sig;
      try { this._camadasRefazerSelecao(); } catch (e) { console.warn('[Camadas] refazer a seleção:', e); }
      try { window.dispatchEvent(new CustomEvent('camada-ativa-mudou', { detail: { id, desativada: des, mapaId: this._map ? this._map.id : null } })); } catch (e) { /* ignora */ }
    });
  };
  /** Refaz a seleção das ferramentas Selecionar/Laço/Elipse para a camada ativa de agora: com regiões, recalcula quem está dentro delas;
   *  seleção só por clique (sem região) perde o que deixou de estar ao alcance. */
  MV._camadasRefazerSelecao = function () {
    if (!this._map || !this._renderer) return;
    if (Array.isArray(this._selectionRegions) && this._selectionRegions.length && typeof this._recomputeToolSelectionFromRegions === 'function') this._recomputeToolSelectionFromRegions();
    else if (this._toolSelection && this._toolSelection.size && typeof this._forEachSelectableEl === 'function') {
      const ok = new Set(), tipos = new Set(); this._forEachSelectableEl((k, id) => { ok.add(k + ':' + id); tipos.add(k); });
      ['itemPin', 'fotoPin', 'object', 'text', 'wall', 'porta', 'janela', 'medida2d'].forEach((k) => tipos.add(k));
      let mudou = false; [...this._toolSelection].forEach((key) => { const k = String(key).split(':')[0]; if (tipos.has(k) && !ok.has(key)) { this._toolSelection.delete(key); mudou = true; } });
      if (mudou && this._updateToolCtx) this._updateToolCtx();
    }
    this._hoverEl = null; this._redrawDirty = true;
  };
  /* fechar a janela = nenhuma aba "sendo vista": a camada ativa volta a valer */
  const fecha0 = MV._closeLayersPanelImpl;
  if (typeof fecha0 === 'function') MV._closeLayersPanelImpl = function () { const r = fecha0.apply(this, arguments); this._camadasEscopoCache = null; this._camadasAvisarAtiva(); return r; };
  /* mesclar/apagar também mexem nas medidas, traços e fotos: entram no instantâneo do Ctrl+Z */
  if (Array.isArray(MV._CAMADAS_SNAP_CAMPOS)) ['medidas2d', 'tracos2d', 'fotos'].forEach((c) => { if (MV._CAMADAS_SNAP_CAMPOS.indexOf(c) < 0) MV._CAMADAS_SNAP_CAMPOS.push(c); });
  /* estilos próprios desta rodada (sem mexer no css compartilhado) */
  if (!document.getElementById('camadas-estilo-abas')) {
    const s = document.createElement('style'); s.id = 'camadas-estilo-abas';
    s.textContent = '.camadas-aba.camadas-aba-alvo-antes{box-shadow:inset 3px 0 0 #00e5ff}.camadas-aba.camadas-aba-alvo-depois{box-shadow:inset -3px 0 0 #00e5ff}.camadas-aba.camadas-aba-arrastando{opacity:.45}';
    (document.head || document.documentElement).appendChild(s);
  }
  /* ---------- 3D: sem destaque nem seleção em elemento de camada bloqueada ---------- */
  const E3 = window.Engine3D;
  if (E3 && E3.prototype.hoverPick && !E3.prototype._hp) {
    const hp0 = E3.prototype.hoverPick; E3.prototype._hp = true;
    E3.prototype.hoverPick = function () {
      const h = hp0.apply(this, arguments);
      try { const L = (this.mapData && this.mapData.layers) || []; if (h && h.ref && h.ref.layerId && L.some((l) => l.id === h.ref.layerId && l.bloqueada)) return null; } catch (e) { /* ignora */ }
      return h;
    };
  }
  /* ---------- visibilidade herdada: quem mexe na camada pelo caminho de sempre respeita a árvore ---------- */
  if (window.Mapping && Mapping.setLayerVisible && !Mapping._slv) {
    const s0 = Mapping.setLayerVisible; Mapping._slv = true;
    Mapping.setLayerVisible = function (map, id, v) { if (map && Array.isArray(map.camadasNos) && map.camadasNos.length) return T.definirVisivelCamada(map, id, v); return s0.apply(this, arguments); };
  }

  /* ---------- "Subdivisões"/"Disposição" das Propriedades da camada (224ª) agora montam/desmontam o grupo compacto da árvore ---------- */
  const COLS_EL = ['walls', 'points', 'objects', 'textos', 'portas', 'janelas', 'medidas2d', 'tracos2d', 'itens'];
  MV._camadasAplicarSubdivisoes = function (layerId, n, modo, cols) {
    const m = this._map, L = m.layers || [], l = T.camada(m, layerId); if (!l) return;
    n = Math.max(1, Math.min(16, Math.round(+n) || 1));
    let g = T.compactoDe(m, layerId);
    let ms = g ? T.filhos(m, g.id).filter((f) => f.tipo === 'camada').map((f) => f.ref) : [l];
    const base = String((g && g.nome) || ms[0].nome || 'Camada').replace(/ · \d+$/, '');
    if (!g && n > 1) { g = T.criar(m, 'grupo', { nome: base, formato: 'compacto', pai: l.grupoPai || null, grade: G.padrao(n) }); l.grupoPai = g.id; }
    while (ms.length < n) {
      const ult = ms[ms.length - 1], i = L.indexOf(ult);
      const nl = { id: Utils.uid('layer'), nome: `${base} · ${ms.length + 1}`, visivel: true, bloqueada: !!ult.bloqueada, opacidade: ult.opacidade ?? 255, criadoEm: DB.nowISO(), grupoPai: g.id };
      L.splice(i + 1, 0, nl); ms.push(nl);
    }
    if (ms.length > n) {
      const destino = ms[0].id, sai = new Set(ms.slice(n).map((x) => x.id));
      COLS_EL.forEach((c) => (m[c] || []).forEach((el) => { if (el && sai.has(el.layerId)) el.layerId = destino; }));
      for (let i = L.length - 1; i >= 0; i--) if (sai.has(L[i].id)) L.splice(i, 1);
      if (sai.has(this._activeLayerId)) this._activeLayerId = destino;
      ms = ms.slice(0, n);
    }
    if (n === 1) { if (g) T.dissolver(m, g.id); return; }
    const c = modo === 'tabela' ? Math.max(1, Math.min(n, Math.round(+cols) || Math.ceil(Math.sqrt(n)))) : n;
    g.grade = G.padrao(n, c);
    T.normalizar(m); T.aplicarVisibilidade(m);
  };
  const props0 = MV._openLayerPropertiesPanelImpl;
  if (typeof props0 === 'function') MV._openLayerPropertiesPanelImpl = function (layerId) {
    const m = this._map, g = m && T.compactoDe(m, layerId), temp = [];
    if (g) {   // o modal antigo conta as subdivisões por grupoCamada: espelho temporário enquanto ele está aberto
      const ms = T.filhos(m, g.id).filter((f) => f.tipo === 'camada').map((f) => f.ref), gr = g.grade || G.padrao(ms.length);
      const lay = gr.rows === 1 && !(gr.mesclas || []).length ? { modo: 'linha', cols: ms.length } : { modo: 'tabela', cols: gr.cols };
      ms.forEach((x) => { x.grupoCamada = g.id; x.grupoLayout = Object.assign({}, lay); temp.push(x); });
    }
    this._camadasTempSubs = temp;
    const limpar = () => { (temp || []).forEach((x) => { delete x.grupoCamada; delete x.grupoLayout; }); if (this._camadasTempSubs === temp) this._camadasTempSubs = null; };
    try { props0.call(this, layerId); } catch (e) { limpar(); throw e; }
    const bd = this._layerPropsModalEl; if (!bd) { limpar(); return; }
    const obs = new MutationObserver(() => { if (!bd.isConnected) { obs.disconnect(); limpar(); this._renderLayersPanel(); } });
    obs.observe(bd.parentNode || document.body, { childList: true });
  };

  const render0 = MV._renderLayersPanelImpl;
  Object.assign(MV, {
    _renderLayersPanelImpl() {
      const panel = this._layersPanelEl, m = this._map;
      if (!panel || !m) return;
      let mudou = this._camadasTempSubs ? false : T.migrar(m); mudou = T.normalizar(m) || mudou; T.aplicarVisibilidade(m);   // (com as Propriedades abertas, os campos antigos de subdivisão são temporários)
      if (mudou) { try { this._saveMap(); } catch (e) { /* ignora */ } }
      /* [228ª] "ao clicar em uma camada, não deve dar aquela descida e subida repentina": o desenho antigo (sem a barra de abas) animava
         todas as linhas pela diferença de altura da barra. As posições de ANTES são medidas aqui (com a barra), as animações do desenho antigo
         são descartadas e só o que de fato mudou de lugar anima (reordenar). A rolagem da barra de abas também é preservada. */
      const antes = new Map(); panel.querySelectorAll('#map-layers-list .map-layer-row').forEach((r) => antes.set(r.dataset.id, r.getBoundingClientRect()));
      const abasEl = panel.querySelector('.camadas-abas'); if (abasEl) this._camadasAbasScroll = abasEl.scrollLeft;
      /* [255ª] "rolado até a última, ao se clicar em uma camada o scroll acaba se movimentando um pouco para cima sozinho": o desenho base
         (lista plana, sem a barra de abas nem as linhas de grupo) reaplicava a rolagem numa lista mais BAIXA e mais curta — o navegador
         cortava o valor no máximo dela, e era esse valor cortado que voltava. A rolagem agora é lida aqui, antes, na lista de verdade. */
      { const lst0 = panel.querySelector('#map-layers-list'); if (lst0 && this._camadasRolagem == null) this._camadasRolagem = lst0.scrollTop; }
      this._camadasVersao = (this._camadasVersao || 0) + 1; this._camadasEscopoCache = null;
      render0.call(this);
      if (this._layerFlipAnims) this._layerFlipAnims.clear();
      this._camadasMontar(panel);
      panel.querySelectorAll('#map-layers-list .map-layer-row').forEach((r) => { r.style.transform = ''; });
      if (antes.size) this._flipLayerRows(antes);
      /* [235ª] "Os campos nas configurações das camadas devem atualizar imediatamente (ao vivo)": a janela do grupo aberta acompanha cada mudança */
      try { if (window.GroupLayerSettings && GroupLayerSettings._el) GroupLayerSettings.atualizarAoVivo(); } catch (e) { /* ignora */ }
      this._camadasAvisarAtiva();   /* [255ª] trocou de aba/pasta: a camada ativa pode ter sido desativada (ou voltado a valer) */
    },

    /** Escopo mostrado: pasta em que se entrou > aba ativa > raiz. */
    _camadasRaiz() {
      const m = this._map, aba = m.camadasAbaAtiva || null;
      /* [324ª] "Na aba 'Todas', ao definir uma aba como formato 'Pasta (diretório duplo clique entra)', não entra no estilo pasta ao clicar
         no botão '›' [...] A lógica deve ser coerente." — em "Todas" (nenhuma aba ativa), uma ABA mostrada como pasta também pode ser o nível em
         que se entrou (antes era descartada aqui e a lista voltava à raiz); dentro de uma aba, continua valendo só pasta descendente dela */
      const pN = this._camadasPasta && T.no(m, this._camadasPasta);
      if (this._camadasPasta && !(pN && (pN.tipo !== 'aba' ? (!aba || T.descendeDe(m, this._camadasPasta, aba)) : (!aba && this._camadasFormatoVisto(pN) === 'pasta')))) this._camadasPasta = null;   /* [255ª] pasta que virou aba deixa de ser "pasta em que se entrou" */
      return this._camadasPasta || aba;
    },
    _camadasAplicar(rotulo, fn) {
      const antesH = this._camadasAntes();
      const r = fn();
      if (r === false) return false;
      this._camadasVersao = (this._camadasVersao || 0) + 1; this._camadasEscopoCache = null;   /* [255ª] a árvore mudou */
      T.normalizar(this._map); T.aplicarVisibilidade(this._map);
      this._camadasHistPush(rotulo, antesH);
      this._renderer?.setMapData(this._map);
      this._redrawDirty = true;
      this._saveMap(); this._renderLayersPanel();
      try { const V = window.View3D; if (V && V._engine && V._map && V._map.id === this._map.id && V._rebuildScene) { clearTimeout(this._camadasT3); this._camadasT3 = setTimeout(() => V._rebuildScene(), 150); } } catch (e) { /* ignora */ }
      return true;
    },
    _camadasHtml(paiId, nivel) {
      const m = this._map; let h = '';
      T.filhos(m, paiId).forEach((f) => {
        if (f.tipo === 'camada') { h += this._camadasLinhaCamada(f.ref, nivel); return; }
        const n = f.ref, fmt = this._camadasFormatoVisto(n);   /* [235ª] a aba, vista em "Todas", também pode ser Árvore, Uma linha só ou Pasta — [319ª] e a pasta, em qualquer aba */
        if (fmt === 'arvore') { h += this._camadasLinhaGrupo(n, nivel); if (n.expandido !== false) h += this._camadasHtml(n.id, nivel + 1); return; }
        if (fmt === 'pasta') { h += this._camadasLinhaPasta(n, nivel); return; }
        h += this._camadasLinhaCompacta(n, nivel);
        if (n.abertoArvore) h += `<div class="camadas-sub" data-sub-de="${esc(n.id)}">${this._camadasHtml(n.id, nivel + 1)}</div>`;
      });
      return h;
    },
    /** [319ª] "Quando for uma pasta, não está dando para definir o formato de exibição: 'árvore', 'pasta de diretório'. Deve funcionar não apenas
     *  'em todas' (na aba 'Todas'), deve ser possível definir este formato de exibição em pastas e subpastas em outras abas." — a pasta continua
     *  sendo PASTA (formato 'pasta', como pedido na 313ª: só Aba e Pasta); o jeito de MOSTRÁ-LA fica em n.exibicao: 'pasta' (diretório: duplo
     *  clique entra — padrão) ou 'arvore' (o conteúdo aparece logo abaixo, com recuo, e ▾ recolhe). Vale em "Todas", dentro de qualquer aba e
     *  em qualquer nível de subpasta. A aba segue com o formato dela (como aparece dentro de "Todas"). */
    _camadasFormatoVisto(n) {
      if (!n) return 'pasta';
      if (n.tipo === 'aba') return n.formato || 'arvore';
      if (n.formato === 'compacto') return 'compacto';
      return n.exibicao === 'arvore' ? 'arvore' : 'pasta';
    },
    _camadasRecuo(nivel) { return nivel ? `style="margin-left:${nivel * 14}px"` : ''; },
    _camadasOlho(vis, titulo) { return `<button type="button" class="icon-btn sm map-layer-vis" data-act="vis" title="${esc(titulo)}">${vis ? '👁️' : '🚫'}</button>`; },
    _camadasLinhaCamada(l, nivel) {
      const vis = T.visivelProprio(l), herd = vis && l.visivel === false;
      return `<div class="map-layer-row camadas-row ${l.id === this._activeLayerId && !this._camadasSel ? (this._camadasSemSel() ? 'ativaContorno' : 'active') : ''} ${l.bloqueada ? 'camadaBloq' : ''}" data-id="${esc(l.id)}" data-tipo="camada" ${this._camadasRecuo(nivel)} title="${esc(l.nome)} — clique: selecionar · duplo clique: propriedades · arraste: reordenar (solte numa célula de camadas fundidas, numa pasta ou numa aba para mover para lá)">
          <span class="map-layer-name-label" ${herd ? 'style="opacity:.55"' : ''}>${esc(l.nome)}</span>
          ${this._camadasCadeado(l.bloqueada)}
          ${this._camadasOlho(vis, vis ? (herd ? 'Visível, mas oculta pela pasta/aba acima — clique para ocultar' : 'Camada visível — clique pra ocultar') : 'Camada oculta — clique pra mostrar')}
        </div>`;
    },
    _camadasLinhaGrupo(n, nivel) {
      const aba = n.tipo === 'aba', ativo = T.camadasDe(this._map, n.id).some((l) => l.id === this._activeLayerId), qt = T.camadasDe(this._map, n.id).length;
      return `<div class="map-layer-row camadas-row camadas-grupo ${ativo && !this._camadasSel ? 'contemAtiva' : ''} ${this._camadasSel === n.id ? 'selPasta' : ''}" data-id="g:${esc(n.id)}" data-no="${esc(n.id)}" data-tipo="grupo" ${this._camadasRecuo(nivel)} title="${aba ? 'Aba' : 'Pasta'} “${esc(n.nome)}” (${qt} camada(s)) — ▾ recolhe/expande · duplo clique ou ⚙️: configurar · arraste para mover · solte camadas aqui para pôr dentro">
          <button type="button" class="icon-btn sm camadas-exp" data-act="exp" title="${n.expandido !== false ? 'Recolher' : 'Expandir'}">${n.expandido !== false ? '▾' : '▸'}</button>
          <span class="map-layer-name-label">${aba ? '🗂️' : '📂'} ${esc(n.nome)} <small style="opacity:.6">(${qt})</small></span>
          ${this._camadasOlho(n.visivel !== false, n.visivel !== false ? 'Ocultar tudo o que está dentro' : 'Exibir (cada camada volta à sua escolha própria)')}
          <button type="button" class="icon-btn sm camadas-cfg" data-act="cfg" title="Configurar ${aba ? 'a aba' : 'a pasta'} (formato de exibição, sub-camadas)">⚙️</button>
        </div>`;
    },
    _camadasLinhaPasta(n, nivel) {
      const qt = T.camadasDe(this._map, n.id).length, ativo = T.camadasDe(this._map, n.id).some((l) => l.id === this._activeLayerId);
      return `<div class="map-layer-row camadas-row camadas-grupo camadas-pasta ${ativo && !this._camadasSel ? 'contemAtiva' : ''} ${this._camadasSel === n.id ? 'selPasta' : ''}" data-id="g:${esc(n.id)}" data-no="${esc(n.id)}" data-tipo="grupo" ${this._camadasRecuo(nivel)} title="${n.tipo === 'aba' ? 'Aba' : 'Pasta'} “${esc(n.nome)}” — clique: selecionar · duplo clique (ou ›) entra neste nível; ⚙️ configura">
          <span class="map-layer-name-label">${n.tipo === 'aba' ? '🗂️' : '📁'} ${esc(n.nome)} <small style="opacity:.6">(${qt})</small></span>
          <button type="button" class="icon-btn sm" data-act="entrar" title="Entrar na pasta">›</button>
          ${this._camadasOlho(n.visivel !== false, n.visivel !== false ? 'Ocultar a pasta inteira' : 'Exibir a pasta')}
          <button type="button" class="icon-btn sm camadas-cfg" data-act="cfg" title="Configurar ${n.tipo === 'aba' ? 'a aba' : 'a pasta'} (formato de exibição: árvore ou pasta-diretório, sub-camadas)">⚙️</button>
        </div>`;
    },
    _camadasLinhaCompacta(n, nivel) {
      const m = this._map, g = n.grade || G.padrao(1), nome = n.estilo === 'nome';
      const ativo = T.camadasDe(m, n.id).some((l) => l.id === this._activeLayerId), algum = n.visivel !== false;
      const modo = n.alternar === 'clique' ? 'clique: oculta/exibe · botão direito: selecionar' : 'clique: selecionar · segure ' + String((+n.tempoSegurar || SEGURAR_PADRAO)).replace('.', ',') + ' s: ocultar/exibir';
      const cel = G.blocos(g).map((b) => {
        const l = b.layerId && T.camada(m, b.layerId);
        if (!l) return `<div class="map-layer-sub subVazia" data-key="${b.key}" style="${G.estilo(b)}" title="Célula livre — arraste uma camada para cá"></div>`;
        const vis = T.visivelProprio(l);
        return `<div class="map-layer-sub ${vis ? '' : 'oculta'} ${l.visivel === false && vis ? 'subHerdada' : ''} ${l.id === this._activeLayerId && !this._camadasSel ? 'ativa' : ''} ${l.bloqueada ? 'camadaBloq' : ''}" data-sub="${esc(l.id)}" data-key="${b.key}" style="${G.estilo(b)}" title="${esc(l.nome)} — ${vis ? 'visível' : 'oculta'}${l.bloqueada ? ' · bloqueada' : ''}${l.id === this._activeLayerId ? ' · camada ativa' : ''} — ${modo} · duplo clique: propriedades · arraste: mover">${esc(nome ? T.rotuloCurto(l) : l.nome)}</div>`;
      }).join('');
      return `<div class="map-layer-row map-layer-grupo camadas-row camadas-compacto ${nome ? 'camadas-estilo-nome' : ''} ${ativo && !this._camadasSel ? 'active' : ''} ${this._camadasSel === n.id ? 'selPasta' : ''}" data-id="g:${esc(n.id)}" data-no="${esc(n.id)}" data-tipo="grupo" ${this._camadasRecuo(nivel)} title="${n.tipo === 'aba' ? 'Aba' : 'Camadas fundidas'} “${esc(n.nome)}” em uma linha — clique fora das células e dos botões: selecionar ${n.tipo === 'aba' ? 'a aba inteira' : 'as camadas fundidas inteiras'} — ${modo} · duplo clique na célula: propriedades da camada · ⚙️: tabela/mesclas/sub-camadas">
          ${nome ? `<button type="button" class="icon-btn sm camadas-exp" data-act="exp" title="${n.abertoArvore ? 'Recolher a lista' : 'Mostrar as camadas fundidas em lista'}">${n.abertoArvore ? '▾' : '▸'}</button><span class="camadas-gnome">${esc(n.nome)}</span>` : ''}
          <div class="map-layer-subs" style="grid-template-columns:repeat(${g.cols},minmax(0,1fr));grid-template-rows:repeat(${g.rows},minmax(0,1fr))">${cel}</div>
          ${this._camadasOlho(algum, algum ? 'Ocultar todas as camadas fundidas' : 'Exibir as camadas fundidas (cada camada volta à sua escolha própria)')}
          <button type="button" class="icon-btn sm camadas-cfg" data-act="cfg" title="Configurar as camadas fundidas: tabela (mesclar células), apresentação, sub-camadas">⚙️</button>
        </div>`;
    },
    _camadasModoArrasto() { const v = window.MapConfig && MapConfig._cache && MapConfig._cache.camadasArrastarAbas; return v === 'olho' || v === 'rolar' ? v : 'aba'; },
    _camadasAbas() {
      const m = this._map, abas = T.filhos(m, null).filter((f) => f.tipo === 'aba').map((f) => f.ref), at = m.camadasAbaAtiva || '';   /* [228ª] na mesma ordem em que aparecem em "Todas" */
      /* [294ª] "Todas" também muda de lugar entre as abas (m.camadasPosTodas = quantas abas vêm antes dela); data-arrasto-proprio: o arraste
         que começa numa aba REORDENA as abas (o "clicar e arrastar para rolar" da barra fica para o espaço vazio, a roda e a barra de rolagem) */
      const pT = Math.max(0, Math.min(abas.length, Math.round(+m.camadasPosTodas || 0)));
      /* [295ª] Configurações 2D › Janela Camadas › "Clicar e arrastar nas abas": 'aba' (a aba inteira reposiciona — padrão) · 'olho' (só o
         quadradinho do olho, à esquerda, reposiciona; "Todas" ganha um quadradinho ⠿ para isso; o resto rola a fileira) · 'rolar' (não reposiciona) */
      const modoArr = this._camadasModoArrasto(), propAba = modoArr === 'aba' ? ' data-arrasto-proprio="1"' : '', propOlho = modoArr === 'olho' ? ' data-arrasto-proprio="1"' : '';
      const todas = `<button type="button" class="camadas-aba ${!at ? 'ativa' : ''}" data-aba=""${propAba} title="Todas as camadas (todas as abas)${modoArr === 'aba' ? ' — arraste para mudar a posição desta aba' : modoArr === 'olho' ? ' — arraste pelo ⠿ para mudar a posição desta aba' : ''}">${modoArr === 'olho' ? '<span class="camadas-aba-olho camadas-aba-pega" data-pega="1"' + propOlho + ' title="Arraste para mudar a posição da aba">⠿</span>' : ''}Todas</button>`;
      const html = abas.map((a) => `<button type="button"${propAba} class="camadas-aba ${a.id === at ? 'ativa' : ''} ${a.visivel === false ? 'abaOculta' : ''}" data-aba="${esc(a.id)}" title="Aba “${esc(a.nome)}” — clique: mostrar só ela · duplo clique: configurar · arraste pela barra: mudar a posição da aba (muda também a ordem em Todas) · solte camadas/pastas aqui para movê-las para a aba"><span class="camadas-aba-olho" data-act="vis-aba"${propOlho} title="${a.visivel === false ? 'Exibir a aba' : 'Ocultar a aba inteira'}${modoArr === 'olho' ? ' · arraste por aqui para mudar a posição da aba' : ''}">${a.visivel === false ? '🚫' : '👁️'}</span>${esc(a.nome)}</button>`);
      html.splice(pT, 0, todas);
      return `<div class="camadas-abas" role="tablist">
          ${html.join('')}
          <button type="button" class="camadas-aba camadas-aba-nova" data-act="nova-aba" title="Nova aba (macro-grupo, ex.: Edifício, Rua, Rede hidráulica)">＋</button>
        </div>`;
    },
    _camadasTrilha() {
      const m = this._map, p = this._camadasPasta; if (!p) return '';
      const cadeia = [T.no(m, p)].concat(T.ancestrais(m, (T.no(m, p) || {}).pai)).filter(Boolean).reverse();
      const raizAba = m.camadasAbaAtiva ? T.no(m, m.camadasAbaAtiva) : null;
      const itens = cadeia.filter((n) => !raizAba || n.id !== raizAba.id);
      /* [245ª] "O nome de cada pasta deve aparecer também. Isto deve ser opcional nas 'configurações 2D'" — Configurações 2D › Camadas ›
       * "Nome de cada pasta no caminho" (camadasTrilhaNomes, padrão ligado). Desligado: só os ícones 📁 (como antes) e o nome da atual. */
      const nomes = !(window.MapConfig && MapConfig._cache && MapConfig._cache.camadasTrilhaNomes === false);
      return `<div class="camadas-trilha ${nomes ? 'camadas-nomes' : ''}" title="Caminho até este nível — clique num ícone para voltar até ele">
          <button type="button" class="camadas-tr" data-ir="" title="${raizAba ? 'Aba ' + esc(raizAba.nome) : 'Raiz'}">${raizAba ? '🗂️' : '🏠'}</button>
          ${itens.map((n) => `<span class="camadas-tr-sep">›</span><button type="button" class="camadas-tr ${n.id === p ? 'atual' : ''} ${nomes ? 'camadas-com-nome' : ''}" data-ir="${esc(n.id)}" title="${esc(n.nome)}">${n.tipo === 'aba' ? '🗂️' : '📁'}${nomes ? `<span class="camadas-tr-txt">${esc(n.nome)}</span>` : ''}</button>`).join('')}
          ${nomes ? '<span class="camadas-tr-nome"></span>' : `<span class="camadas-tr-nome">${esc((T.no(m, p) || {}).nome || '')}</span>`}
          <button type="button" class="icon-btn sm" data-act="cfg-pasta" title="Configuração deste nível (pasta)">⚙️</button>
        </div>`;
    },

    _camadasMontar(panel) {
      const m = this._map, lista = panel.querySelector('#map-layers-list'); if (!lista) return;
      const raiz = this._camadasRaiz(), st = lista.scrollTop;
      const head = panel.querySelector('#map-layers-head');
      panel.querySelectorAll('.camadas-abas, .camadas-trilha').forEach((x) => x.remove());
      if (head) head.insertAdjacentHTML('afterend', this._camadasAbas() + this._camadasTrilha());
      if (this._camadasSel && !T.no(m, this._camadasSel)) this._camadasSel = null;
      lista.innerHTML = this._camadasHtml(raiz, 0) || '<div class="camadas-vazio">Nada neste nível — arraste camadas para cá (solte na aba ou na trilha acima).</div>';
      lista.scrollTop = this._camadasRolagem != null ? this._camadasRolagem : st; this._camadasRolagem = null;
      { const ab = panel.querySelector('.camadas-abas'); if (ab && this._camadasAbasScroll) ab.scrollLeft = this._camadasAbasScroll; }
      this._camadasLigarAbas(panel); this._camadasLigarLista(lista); this._camadasLigarBarra(panel);
      if (this._camadasDeslize) { const d = this._camadasDeslize; this._camadasDeslize = 0; this._camadasAnimar(lista, d); }
      if (this._camadasAbrindo) { const s = lista.querySelector(`.camadas-sub[data-sub-de="${this._camadasAbrindo}"]`); this._camadasAbrindo = null; if (s) this._camadasExpandir(s); }
    },
    /** Transição de deslize horizontal ao trocar de aba (rAF próprio, sem biblioteca — o app não usa Tween.js; mesma curva ease-out). */
    _camadasAnimar(el, dir) {
      const t0 = performance.now(), D = 200;
      const passo = (t) => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.style.transform = k < 1 ? `translateX(${(1 - e) * 36 * dir}px)` : ''; el.style.opacity = k < 1 ? String(0.25 + 0.75 * e) : ''; if (k < 1) requestAnimationFrame(passo); };
      requestAnimationFrame(passo);
    },
    _camadasExpandir(el) {
      const alvo = el.scrollHeight, t0 = performance.now(), D = 180; el.style.overflow = 'hidden'; el.style.maxHeight = '0px';
      const passo = (t) => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.style.maxHeight = k < 1 ? (alvo * e) + 'px' : ''; if (k >= 1) el.style.overflow = ''; else requestAnimationFrame(passo); };
      requestAnimationFrame(passo);
    },
    _camadasLigarAbas(panel) {
      const m = this._map;
      panel.querySelectorAll('.camadas-aba[data-aba]').forEach((b) => {
        const id = b.dataset.aba || null;
        b.addEventListener('click', this._camadasGuard((e) => {
          if (this._camadasSuprimir) { this._camadasSuprimir = false; return; }
          if (e.target.closest('[data-act="vis-aba"]')) { e.stopPropagation(); const a = T.no(m, id); this._camadasAplicar(`Aba "${a.nome}" ${a.visivel === false ? 'exibida' : 'ocultada'}`, () => T.definirVisivelNo(m, id, a.visivel === false)); return; }
          if ((m.camadasAbaAtiva || null) === id && !this._camadasPasta) return;
          const abas = [...panel.querySelectorAll('.camadas-aba[data-aba]')].map((x) => x.dataset.aba);   /* [255ª] na ordem mostrada (as abas podem ser reordenadas arrastando) — [294ª] com "Todas" onde estiver */
          this._camadasDeslize = abas.indexOf(id || '') >= abas.indexOf(m.camadasAbaAtiva || '') ? 1 : -1;
          /* [235ª] "ao voltar para a aba principal 'Todas', deve continuar no mesmo estado em que estava (pasta aberta, rolagem…)" — cada aba
             guarda a pasta em que se estava, a seleção e a rolagem da lista; ao voltar, tudo é restaurado (expandir/recolher já fica no grupo) */
          const est = this._camadasEstado || (this._camadasEstado = {}), lst = panel.querySelector('#map-layers-list');
          est[m.camadasAbaAtiva || ''] = { pasta: this._camadasPasta || null, scroll: lst ? lst.scrollTop : 0, sel: this._camadasSel || null };
          const volta = est[id || ''] || null;
          m.camadasAbaAtiva = id; this._camadasPasta = volta ? volta.pasta : null; this._camadasSel = volta ? volta.sel : null; this._camadasRolagem = volta ? volta.scroll : 0;
          this._saveMap(); this._renderLayersPanel();
        }, 'trocar de aba'));
        if (id) b.addEventListener('dblclick', this._camadasGuard(() => window.GroupLayerSettings && GroupLayerSettings.abrir(this, id), 'configurar aba'));
        /* [255ª] "Deve ser possível reposicionar as abas, ao clicar e arrastar. Por consequência, acaba mudando a ordem na aba principal 'Todas'." */
        b.addEventListener('pointerdown', this._camadasGuard((e) => {
          if (e.button !== 0) return;
          const md = this._camadasModoArrasto();   /* [295ª] */
          if (md === 'rolar') return;
          if (md === 'olho' && !(e.target.closest && e.target.closest('[data-act="vis-aba"], [data-pega]'))) return;
          this._camadasArrastarAba(e, id || '', b);
        }, 'arrastar aba'));   /* [294ª] + a aba "Todas" */
      });
      { const barra = panel.querySelector('.camadas-abas'); if (barra && !barra._roda294) { barra._roda294 = true; barra.addEventListener('wheel', (e) => { if (barra.scrollWidth <= barra.clientWidth + 1 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; barra.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false }); } }   /* [294ª] roda do mouse rola as abas na horizontal */
      const nova = panel.querySelector('[data-act="nova-aba"]');
      if (nova) nova.onclick = this._camadasGuard(() => {
        const n = (m.camadasNos || []).filter((x) => x.tipo === 'aba').length + 1;
        this._camadasAplicar('Aba criada', () => { const a = T.criar(m, 'aba', { nome: 'Aba ' + n }); m.camadasAbaAtiva = a.id; this._camadasPasta = null; this._camadasDeslize = 1; });
      }, 'nova aba');
      panel.querySelectorAll('.camadas-tr').forEach((b) => b.addEventListener('click', this._camadasGuard(() => { if (this._camadasSuprimir) { this._camadasSuprimir = false; return; } this._camadasPasta = b.dataset.ir || null; this._camadasDeslize = -1; this._renderLayersPanel(); }, 'voltar na trilha')));
      const cp = panel.querySelector('[data-act="cfg-pasta"]');
      if (cp) cp.onclick = this._camadasGuard(() => window.GroupLayerSettings && GroupLayerSettings.abrir(this, this._camadasPasta), 'configurar pasta');
    },
    /** [255ª] Arrastar uma aba pela barra: traço azul antes/depois da aba sob o ponteiro (sobre "Todas" = antes da 1ª; sobre ＋ = depois da
     *  última); soltar reordena a aba na lista da raiz — a mesma ordem em que ela aparece dentro de "Todas". */
    _camadasArrastarAba(e, id, btn) {
      const m = this._map, barra = btn.closest('.camadas-abas'); if (!barra) return;
      const st = { x0: e.clientX, y0: e.clientY, ativo: false, alvo: null, raf: 0, x: e.clientX };
      const limpar = () => barra.querySelectorAll('.camadas-aba-alvo-antes, .camadas-aba-alvo-depois').forEach((x) => x.classList.remove('camadas-aba-alvo-antes', 'camadas-aba-alvo-depois'));
      const alvoEm = (x, y) => {   /* [294ª] qualquer aba é alvo, inclusive "Todas" (data-aba="") */
        const abas = [...barra.querySelectorAll('.camadas-aba[data-aba]')];
        if (abas.length < 2) return null;
        const el = document.elementFromPoint(x, y), sob = el && el.closest && el.closest('.camadas-aba');
        let a = null, modo = 'antes';
        if (sob && sob.dataset.aba != null && sob.hasAttribute('data-aba')) { const r = sob.getBoundingClientRect(); a = sob; modo = x < r.left + r.width / 2 ? 'antes' : 'depois'; }
        else if (sob && sob.dataset.act === 'nova-aba') { a = abas[abas.length - 1]; modo = 'depois'; }
        else {   /* fora de qualquer aba (na própria barra, ou acima/abaixo dela): a aba mais próxima na horizontal */
          const br = barra.getBoundingClientRect(); if (y < br.top - 40 || y > br.bottom + 40) return null;
          let melhor = Infinity; abas.forEach((ab) => { const r = ab.getBoundingClientRect(), d = x < r.left ? r.left - x : x > r.right ? x - r.right : 0; if (d < melhor) { melhor = d; a = ab; modo = x < r.left + r.width / 2 ? 'antes' : 'depois'; } });
        }
        if (!a || a.dataset.aba === id) return null;
        return { id: a.dataset.aba, modo, el: a };
      };
      const rolar = () => {   /* barra de abas com rolagem: perto das pontas, rola sozinha */
        st.raf = 0; if (!st.ativo) return;
        const br = barra.getBoundingClientRect(), v = st.x < br.left + 24 ? -8 : st.x > br.right - 24 ? 8 : 0;
        if (v && barra.scrollWidth > barra.clientWidth) { barra.scrollLeft += v; st.raf = requestAnimationFrame(rolar); }
      };
      const destacada = () => { try { const e2 = SegurarArrastar347._estado(); return !!e2 && e2.fase !== 'contando'; } catch (er) { return false; } };   /* [375ª H] segurada até destacar: quem cuida é o motor dos grupos (região 'camadas-abas', abaixo) */
      const mover = (ev) => {
        if (destacada()) return;
        if (!st.ativo) { if (Math.hypot(ev.clientX - st.x0, ev.clientY - st.y0) < 6) return; st.ativo = true; btn.classList.add('camadas-aba-arrastando'); if (this._layersPanelEl) this._layersPanelEl.style.userSelect = 'none'; }
        st.x = ev.clientX; limpar(); st.alvo = alvoEm(ev.clientX, ev.clientY);
        if (st.alvo) st.alvo.el.classList.add(st.alvo.modo === 'antes' ? 'camadas-aba-alvo-antes' : 'camadas-aba-alvo-depois');
        if (!st.raf) st.raf = requestAnimationFrame(rolar);
      };
      const soltar = this._camadasGuard(() => {
        document.removeEventListener('pointermove', mover); document.removeEventListener('pointerup', soltar); document.removeEventListener('pointercancel', soltar);
        if (st.raf) cancelAnimationFrame(st.raf); limpar(); btn.classList.remove('camadas-aba-arrastando'); if (this._layersPanelEl) this._layersPanelEl.style.userSelect = '';
        if (!st.ativo) return;
        this._camadasSuprimir = true; setTimeout(() => { this._camadasSuprimir = false; }, 0);
        const a = st.alvo; if (!a) return; this._camadasAbaPara(id, a.id, a.modo, barra);
      }, 'soltar aba');
      document.addEventListener('pointermove', mover); document.addEventListener('pointerup', soltar); document.addEventListener('pointercancel', soltar);
    },
    /** põe a aba `id` antes/depois da aba `alvoId` ('' = "Todas") e grava no mapa — usado pelo arraste e pelo botão destacado [375ª H] */
    _camadasAbaPara(id, alvoId, modo, barra) {
        const m = this._map;
        /* [294ª] ordem visual com "Todas" (''): tira a arrastada, põe antes/depois do alvo; daí sai a posição de "Todas" e a ordem das abas */
        const reais = T.filhos(m, null).filter((f) => f.tipo === 'aba').map((f) => f.id), pT = Math.max(0, Math.min(reais.length, Math.round(+m.camadasPosTodas || 0)));
        const vis = reais.slice(); vis.splice(pT, 0, '');
        const semIt = vis.filter((x) => x !== id), j = semIt.indexOf(alvoId); if (j < 0) return;
        semIt.splice(modo === 'antes' ? j : j + 1, 0, id);
        const novaPos = semIt.indexOf(''), novasReais = semIt.filter((x) => x !== '');
        this._camadasAbasScroll = barra.scrollLeft;
        if (!id) { if (novaPos === pT) return; this._camadasAplicar('Aba "Todas" reposicionada', () => { m.camadasPosTodas = novaPos; }); return; }
        const n = T.no(m, id); if (!n) return;
        const k = novasReais.indexOf(id), ref = k < novasReais.length - 1 ? { modo: 'antes', id: novasReais[k + 1] } : { modo: 'depois', id: novasReais[k - 1] };
        this._camadasAplicar(`Aba "${n.nome}" reposicionada`, () => { if (ref.id && novasReais.join() !== reais.join()) T.mover(m, { tipo: 'aba', id }, ref.modo, { tipo: 'aba', id: ref.id }); m.camadasPosTodas = novaPos; });
    },
    _camadasSelecionar(id) { this._activeLayerId = id; this._camadasSel = null; this._camadasNada = false; this._saveMap(); this._renderLayersPanel(); },
    /** [235ª] clicar na área da linha do grupo/aba (fora do olho e da ⚙️) seleciona o grupo inteiro: o destaque das camadas de dentro some e só
     *  o grupo fica destacado (traço azul à esquerda) — o "Desfundir" passa a valer para todas as camadas dele de uma vez. */
    _camadasSelecionarGrupo(id) {
      this._camadasNada = false; if (this._camadasSel === id) return; this._camadasSel = id; const p = this._layersPanelEl; if (!p) return;
      /* só troca as classes (sem redesenhar a lista): assim o duplo clique da mesma linha continua chegando nela (configurar/entrar na pasta) */
      p.querySelectorAll('#map-layers-list .camadas-row').forEach((r) => { r.classList.toggle('selPasta', r.dataset.no === id); r.classList.remove('active', 'contemAtiva'); });
      p.querySelectorAll('#map-layers-list .map-layer-sub.ativa').forEach((c) => c.classList.remove('ativa'));
      this._camadasLigarBarra(p);
    },
    _camadasAlternarCamada(id) {
      const l = T.camada(this._map, id); if (!l) return;
      const v = !T.visivelProprio(l);
      this._camadasAplicar(`Camada "${l.nome}" ${v ? 'exibida' : 'ocultada'}`, () => T.definirVisivelCamada(this._map, id, v));
    },
    _camadasLigarLista(lista) {
      const m = this._map;
      /* [313ª] pedido verbatim: "Deve ser possível deselecioná-la, clicando em uma região, dentre da janela 'Camadas', que não seja a área de
         uma camada. Assim como em sistemas de diretório, existe um destaque que é o contorno e um destaque de seleção que é um preenchimento."
         Clique numa área vazia da janela (fora de linhas, botões, abas e campos): some a SELEÇÃO (preenchimento) — a camada ativa, onde se
         desenha, fica só com o CONTORNO. Sem nada selecionado, os botões do rodapé agem no nível mostrado (ex.: 📁 cria uma pasta vazia no topo). */
      const painel = this._layersPanelEl || lista.closest('.map-layers-panel') || lista.parentElement;
      if (painel && !painel._camadasVazioLigado) {
        painel._camadasVazioLigado = true;
        painel.addEventListener('click', (e) => {
          if (e.target.closest('.camadas-row, button, input, select, textarea, label, a, .map-layers-toolbar, .camadas-abas, .camadas-trilha, .camadas-tr, .map-panel-head, [data-act], .map-layer-sub, .camadas-sub, .camadas-resize, [class*="resize"]')) return;
          if (this._camadasSuprimir) { this._camadasSuprimir = false; return; }
          if (this._camadasSemSel()) return;
          this._camadasSel = null; this._camadasNada = true; this._camadasNadaId = this._activeLayerId; this._renderLayersPanel();
        });
        /* qualquer clique numa linha ou célula volta a ter seleção (antes dos tratadores da linha) */
        painel.addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target.closest('.camadas-row, .map-layer-sub') && !e.target.closest('[data-act="vis"], [data-act="cfg"], [data-act="exp"]')) this._camadasNada = false; }, true);
      }
      lista.querySelectorAll('.camadas-row').forEach((row) => {
        const tipo = row.dataset.tipo, id = tipo === 'camada' ? row.dataset.id : row.dataset.no;
        const vis = row.querySelector(':scope > [data-act="vis"]');
        if (vis) vis.onclick = this._camadasGuard((e) => {
          e.stopPropagation();
          if (tipo === 'camada') this._camadasAlternarCamada(id);
          else { const n = T.no(m, id); this._camadasAplicar(`${n.tipo === 'aba' ? 'Aba' : n.formato === 'compacto' ? 'Camadas fundidas' : 'Pasta'} "${n.nome}" ${n.visivel === false ? 'exibida' : 'ocultada'}`, () => T.definirVisivelNo(m, id, n.visivel === false)); }
        }, 'alternar visibilidade');
        const cfg = row.querySelector(':scope > [data-act="cfg"]');
        if (cfg) cfg.onclick = this._camadasGuard((e) => { e.stopPropagation(); window.GroupLayerSettings && GroupLayerSettings.abrir(this, id); }, 'configurar pasta');
        const exp = row.querySelector(':scope > [data-act="exp"]');
        if (exp) exp.onclick = this._camadasGuard((e) => {
          e.stopPropagation(); const n = T.no(m, id);
          if (n.formato === 'compacto') { n.abertoArvore = !n.abertoArvore; if (n.abertoArvore) this._camadasAbrindo = n.id; } else n.expandido = n.expandido === false;
          this._saveMap(); this._renderLayersPanel();
        }, 'recolher/expandir');
        const ent = row.querySelector(':scope > [data-act="entrar"]');
        if (ent) ent.onclick = this._camadasGuard((e) => { e.stopPropagation(); this._camadasPasta = id; this._camadasDeslize = 1; this._renderLayersPanel(); }, 'entrar na pasta');
        row.addEventListener('pointerdown', this._camadasGuard((e) => {
          if (e.button !== 0 || e.target.closest('button') || e.target.closest('.map-layer-sub')) return;
          e.preventDefault();
          this._camadasIniciarArraste(e, { tipo: tipo === 'camada' ? 'camada' : 'grupo', id }, row);
        }, 'iniciar arraste'));
        row.addEventListener('click', this._camadasGuard((e) => {
          if (e.target.closest('button') || e.target.closest('.map-layer-sub')) return;
          if (this._camadasSuprimir) { this._camadasSuprimir = false; return; }
          if (tipo === 'camada') this._camadasSelecionar(id); else this._camadasSelecionarGrupo(id);
        }, 'selecionar'));
        row.addEventListener('dblclick', this._camadasGuard((e) => {
          if (e.target.closest('button') || e.target.closest('.map-layer-sub')) return;
          if (tipo === 'camada') { this._activeLayerId = id; this._renderLayersPanel(); this._openLayerPropertiesPanel(id); return; }
          const n = T.no(m, id);
          if (this._camadasFormatoVisto(n) === 'pasta') { this._camadasPasta = id; this._camadasDeslize = 1; this._renderLayersPanel(); }   /* [319ª] pasta em árvore: duplo clique configura (como a aba em árvore) */
          else if (window.GroupLayerSettings) GroupLayerSettings.abrir(this, id);
        }, 'duplo clique'));
      });
      lista.querySelectorAll('.camadas-compacto .map-layer-sub').forEach((c) => this._camadasLigarCelula(c));
    },
    /** Célula da linha compacta: selecionar / segurar 2 s / clique direto / duplo clique / arrastar. */
    _camadasLigarCelula(c) {
      const m = this._map, row = c.closest('.camadas-compacto'), gid = row.dataset.no, n = T.no(m, gid), id = c.dataset.sub || null;
      const direto = n && n.alternar === 'clique';
      let segura = null, cliqueT = null;
      const cancelar = () => { if (segura) { clearTimeout(segura.t); c.classList.remove('segurandoAba'); segura = null; } };
      c.addEventListener('pointerdown', this._camadasGuard((e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        if (id) this._camadasIniciarArraste(e, { tipo: 'camada', id }, c, cancelar);
        if (!id || direto) return;
        cancelar();
        c.classList.add('segurandoAba');
        const ms = Math.max(200, Math.min(5000, Math.round(((n && +n.tempoSegurar) || 1) * 1000)));   /* [228ª] tempo escolhido no grupo (padrão 1 s) */
        c.style.setProperty('--segurar', ms + 'ms');
        segura = { feito: false, t: setTimeout(() => { c.classList.remove('segurandoAba'); if (segura) segura.feito = true; this._camadasSegurou = true; document.addEventListener('pointerup', () => setTimeout(() => { this._camadasSegurou = false; }, 0), { once: true }); this._camadasAlternarCamada(id); }, ms) };
      }, 'segurar célula'));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => c.addEventListener(ev, () => { if (segura && !segura.feito) cancelar(); }));
      c.addEventListener('click', this._camadasGuard((e) => {
        e.stopPropagation();
        if (this._camadasSuprimir) { this._camadasSuprimir = false; return; }
        if (this._camadasSegurou) { this._camadasSegurou = false; return; }
        if (!id) return;
        if (direto) { clearTimeout(cliqueT); cliqueT = setTimeout(() => this._camadasAlternarCamada(id), 260); return; }   // espera para não brigar com o duplo clique
        this._camadasSelecionar(id);
      }, 'clicar célula'));
      c.addEventListener('dblclick', this._camadasGuard((e) => { e.stopPropagation(); clearTimeout(cliqueT); if (!id) return; this._activeLayerId = id; this._renderLayersPanel(); this._openLayerPropertiesPanel(id); }, 'propriedades da célula'));
      c.addEventListener('contextmenu', this._camadasGuard((e) => { e.preventDefault(); e.stopPropagation(); if (id) this._camadasSelecionar(id); }, 'selecionar célula'));
    },

    /* ---------- arrastar e soltar (camada, grupo, célula) ---------- */
    _camadasIniciarArraste(e, item, el, aoComecar) {
      const st = { item, x0: e.clientX, y0: e.clientY, ativo: false, fant: null, alvo: null };
      const limpar = () => { (this._layersPanelEl || document).querySelectorAll('.camadas-alvo-antes, .camadas-alvo-depois, .camadas-alvo-dentro, .camadas-alvo').forEach((x) => x.classList.remove('camadas-alvo-antes', 'camadas-alvo-depois', 'camadas-alvo-dentro', 'camadas-alvo')); };
      const mover = (ev) => {
        if (!st.ativo) {
          if (Math.hypot(ev.clientX - st.x0, ev.clientY - st.y0) < 6) return;
          st.ativo = true; if (aoComecar) aoComecar();
          const f = document.createElement('div'); f.className = 'camadas-fantasma';
          f.textContent = item.tipo === 'camada' ? (T.camada(this._map, item.id) || {}).nome || '' : '📂 ' + ((T.no(this._map, item.id) || {}).nome || '');
          document.body.appendChild(f); st.fant = f; if (this._layersPanelEl) { this._layersPanelEl.style.userSelect = 'none'; const ls = this._layersPanelEl.querySelector('#map-layers-list'); if (ls) { st.ovAnt = ls.style.overflowY; st.taAnt = ls.style.touchAction; ls.style.touchAction = 'none'; ls.style.overscrollBehavior = 'contain'; } }   /* [348ª] reposicionando: a lista só rola pelas bordas (sem rolagem nativa junto) */
        }
        st.fant.style.left = (ev.clientX + 12) + 'px'; st.fant.style.top = (ev.clientY + 8) + 'px';
        st.x = ev.clientX; st.y = ev.clientY; mirar();
        if (!st.raf) st.raf = requestAnimationFrame(rolar);
      };
      const mirar = () => { limpar(); st.alvo = this._camadasAlvoEm(st.x, st.y, item); if (st.alvo && st.alvo.el) st.alvo.el.classList.add(st.alvo.cls); };
      /* [255ª] perto da borda de cima/baixo da lista (ou abaixo dela, na barra de botões), a lista rola sozinha — dá para chegar à 1ª e à
         última camada de uma lista longa sem soltar */
      const rolar = () => {
        st.raf = 0; if (!st.ativo || st.fim) return;
        const lst = this._layersPanelEl && this._layersPanelEl.querySelector('#map-layers-list'); if (!lst) return;
        const r = lst.getBoundingClientRect(), y = st.y, dentroX = st.x >= r.left - 30 && st.x <= r.right + 30;
        const agora = performance.now(), dt = Math.min(100, agora - (st.tRol || agora)); st.tRol = agora;   /* velocidade por tempo (px/s), não por quadro */
        let v = 0;
        /* [348ª] "Ao se aproximar das partes de cima ou de baixo em que ainda há mais naquele sentido, então, deve ir 'indo' (rolando) devagarinho"
           — faixa de 36 px nas bordas (e um pouco fora delas); a velocidade cresce com a proximidade da borda: de 40 px/s (entrando na faixa)
           até 600 px/s (fora da lista); só rola se ainda houver mais naquele sentido. */
        const Z = 36, temCima = lst.scrollTop > 0, temBaixo = lst.scrollTop + lst.clientHeight < lst.scrollHeight - 1;
        if (dentroX && temCima && y < r.top + Z && y > r.top - 60) v = -Math.min(600, 40 + Math.pow(Math.max(0, r.top + Z - y) / Z, 2) * 260);
        else if (dentroX && temBaixo && y > r.bottom - Z && y < r.bottom + 80) v = Math.min(600, 40 + Math.pow(Math.max(0, y - (r.bottom - Z)) / Z, 2) * 260);
        if (v) { st.acum = (st.acum || 0) + v * dt / 1000; const passo = Math.trunc(st.acum); if (passo) { st.acum -= passo; const a = lst.scrollTop; lst.scrollTop += passo; if (lst.scrollTop !== a) mirar(); } } else st.acum = 0;
        st.raf = requestAnimationFrame(rolar);
      };
      const soltar = this._camadasGuard(() => {
        document.removeEventListener('pointermove', mover); document.removeEventListener('pointerup', soltar); document.removeEventListener('pointercancel', soltar);
        st.fim = true; if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
        limpar(); if (st.fant) st.fant.remove(); if (this._layersPanelEl) { this._layersPanelEl.style.userSelect = ''; const ls = this._layersPanelEl.querySelector('#map-layers-list'); if (ls && st.taAnt !== undefined) { ls.style.touchAction = st.taAnt; ls.style.overscrollBehavior = ''; } }
        if (!st.ativo) return;
        this._camadasSuprimir = true; setTimeout(() => { this._camadasSuprimir = false; }, 0);
        if (st.alvo) this._camadasSoltar(item, st.alvo);
      }, 'soltar arraste');
      document.addEventListener('pointermove', mover); document.addEventListener('pointerup', soltar); document.addEventListener('pointercancel', soltar);
    },
    /** O que está sob o ponteiro: célula de grupo compacto, linha (antes/depois/dentro), aba ou item da trilha. */
    _camadasAlvoEm(x, y, item) {
      const el = document.elementFromPoint(x, y); if (!el || !this._layersPanelEl || !this._layersPanelEl.contains(el)) return null;
      /* [255ª] "ao arrastar para o extremo final, onde já não tem mais camada alguma, deve continuar a aparecer o traço azul de snap para que a
         camada seja colocada como última naquela aba. Ao arrastar para o topo, deve ter como colocar acima da primeira camada (pasta ou aba
         também)": o espaço vazio abaixo da última linha (ou a barra de botões, com a lista rolada até o fim) = DEPOIS do último item do nível
         mostrado; a faixa de cima da 1ª linha (ou acima dela, dentro da lista) = ANTES do 1º item — mesmo que ele seja uma pasta/aba. */
      const ponta = this._camadasAlvoPontas(x, y, el, item); if (ponta !== undefined) return ponta;
      const cel = el.closest('.camadas-compacto .map-layer-sub');
      if (cel && item.tipo === 'camada') return { tipo: 'celula', gid: cel.closest('.camadas-compacto').dataset.no, key: cel.dataset.key, el: cel, cls: 'camadas-alvo' };
      const aba = el.closest('.camadas-aba[data-aba]');
      if (aba) return { tipo: 'no', id: aba.dataset.aba || null, el: aba, cls: 'camadas-alvo' };
      const tr = el.closest('.camadas-tr');
      if (tr) return { tipo: 'no', id: tr.dataset.ir || (this._map.camadasAbaAtiva || null), el: tr, cls: 'camadas-alvo' };
      const row = el.closest('.camadas-row'); if (!row) return null;
      const r = row.getBoundingClientRect(), k = (y - r.top) / Math.max(1, r.height);
      const alvo = row.dataset.tipo === 'camada' ? { tipo: 'camada', id: row.dataset.id } : { tipo: 'grupo', id: row.dataset.no };
      if (alvo.tipo === item.tipo && alvo.id === item.id) return null;
      if (alvo.tipo === 'grupo' && k > 0.25 && k < 0.75) return { tipo: 'no', id: alvo.id, el: row, cls: 'camadas-alvo-dentro' };
      return { tipo: 'linha', modo: k < 0.5 ? 'antes' : 'depois', alvo, el: row, cls: k < 0.5 ? 'camadas-alvo-antes' : 'camadas-alvo-depois' };
    },
    /** [255ª] Pontas da lista: undefined = não é ponta (segue o teste normal); null = ponta, mas não há o que fazer; senão o alvo. */
    _camadasAlvoPontas(x, y, el, item) {
      const lista = this._layersPanelEl.querySelector('#map-layers-list'); if (!lista) return undefined;
      const rows = [...lista.querySelectorAll('.camadas-row')].filter((r) => r.offsetParent !== null);
      if (!rows.length) return undefined;
      const lr = lista.getBoundingClientRect(); if (x < lr.left - 2 || x > lr.right + 2) return undefined;
      const prim = rows[0], ult = rows[rows.length - 1], pr = prim.getBoundingClientRect(), ur = ult.getBoundingClientRect();
      const naLista = lista.contains(el) && !el.closest('.camadas-row');
      const naBarra = !!el.closest('.map-layers-toolbar') && lista.scrollTop + lista.clientHeight >= lista.scrollHeight - 2;
      const fs = T.filhos(this._map, this._camadasRaiz()); if (!fs.length) return undefined;
      const chave = (f) => ({ tipo: f.tipo === 'camada' ? 'camada' : 'grupo', id: f.id });
      const mesmo = (f) => (f.tipo === 'camada') === (item.tipo === 'camada') && f.id === item.id;
      const comeco = pr.top >= lr.top - 1 && y <= pr.top + Math.min(6, pr.height * 0.2);
      if ((naLista || el.closest('.camadas-row') === prim) && comeco || (naLista && y < pr.top)) {
        const f = fs[0]; if (mesmo(f)) return null;
        return { tipo: 'linha', modo: 'antes', alvo: chave(f), el: prim, cls: 'camadas-alvo-antes' };
      }
      if ((naLista && y >= ur.bottom - 1) || naBarra) {
        const f = fs[fs.length - 1]; if (mesmo(f)) return null;
        return { tipo: 'linha', modo: 'depois', alvo: chave(f), el: ult, cls: 'camadas-alvo-depois' };
      }
      return undefined;
    },
    _camadasSoltar(item, a) {
      const m = this._map, nome = item.tipo === 'camada' ? (T.camada(m, item.id) || {}).nome : (T.no(m, item.id) || {}).nome;
      if (a.tipo === 'celula') {
        this._camadasAplicar(`Camada "${nome}" posta na célula do grupo`, () => {
          const g = T.no(m, a.gid); if (!g) return false;
          const l = T.camada(m, item.id); if (!l) return false;
          if ((l.grupoPai || null) !== g.id) T.mover(m, item, 'dentro', { id: g.id });
          G.atribuir(g.grade, a.key, item.id);
          this._camadasOrdenarPelaGrade(g);
        });
        return;
      }
      if (a.tipo === 'no') { this._camadasAplicar(`"${nome}" movido para dentro de "${(T.no(m, a.id) || { nome: 'raiz' }).nome}"`, () => T.mover(m, item, 'dentro', { id: a.id })); return; }
      this._camadasAplicar(`"${nome}" reordenado`, () => T.mover(m, item, a.modo, a.alvo));
    },
    /** As camadas de um grupo compacto ficam, na pilha de desenho, na ordem de leitura das células (esq.→dir., cima→baixo). */
    _camadasOrdenarPelaGrade(g) {
      const m = this._map, L = m.layers, ms = T.filhos(m, g.id).filter((f) => f.tipo === 'camada').map((f) => f.ref);
      if (ms.length < 2) return;
      const ordem = G.blocos(g.grade).map((b) => b.layerId).filter(Boolean).map((id) => T.camada(m, id)).filter((l) => ms.indexOf(l) >= 0);
      ms.forEach((l) => { if (ordem.indexOf(l) < 0) ordem.push(l); });
      const pos = ms.map((l) => L.indexOf(l)).sort((x, y) => x - y);
      pos.forEach((p, i) => { L[p] = ordem[i]; });
    },

    /* ---------- barra de baixo: botões que dependem da árvore ---------- */
    /* [255ª] "Ao clicar no botão 'Remover camada selecionada', só deve funcionar se a aba ou pasta estiver selecionada [...] Os outros botões
     * devem funcionar de acordo com a aba/pasta selecionada também": todos os botões agem só sobre o que está NO escopo mostrado (aba/pasta).
     * A camada ativa de outra aba/pasta não é alvo de nenhum deles; com uma pasta/grupo/aba selecionado (clique na linha dela), os botões que
     * fazem sentido para ela (mesclar, subir/descer, propriedades, desfundir) agem nela e os de camada ficam desligados. */
    /** Camada sobre a qual os botões agem (ativa, no escopo mostrado, sem pasta/grupo selecionado) — ou null. */
    _camadasAlvoPainel() {
      if (this._camadasSemSel()) return null;   /* [313ª] nada selecionado (clique numa área vazia da janela) */
      if (this._camadasSel && T.no(this._map, this._camadasSel)) return null;
      const id = this._activeLayerId; return id && this._camadasNoEscopo(id) ? id : null;
    },
    /** Item selecionado na janela: {tipo:'camada'|'grupo', id, ref} (pasta/grupo/aba selecionado vence) — ou null. */
    _camadasItemSel() {
      const m = this._map, n = this._camadasSel ? T.no(m, this._camadasSel) : null;
      if (n) return { tipo: 'grupo', id: n.id, ref: n };
      const id = this._camadasAlvoPainel(); return id ? { tipo: 'camada', id, ref: T.camada(m, id) } : null;
    },
    /** [313ª] nada selecionado na janela (vale até selecionar algo ou a camada ativa mudar por fora, ex.: clique num objeto do mapa) */
    _camadasSemSel() { return !!this._camadasNada && !this._camadasSel && this._camadasNadaId === this._activeLayerId; },
    _camadasNomeNo(n) { return n.tipo === 'aba' ? 'aba' : n.formato === 'compacto' ? 'camadas fundidas' : 'pasta'; },   /* [313ª] só aba e pasta */
    /** Por que os botões estão sem alvo (texto para o começo do title) — '' quando há alvo. */
    _camadasMotivoSemAlvo() {
      if (this._camadasSemSel()) return 'Nada selecionado (clique numa camada ou pasta para selecionar). — ';
      const m = this._map, gs = this._camadasSel ? T.no(m, this._camadasSel) : null; if (gs) return '';
      const l = T.camada(m, this._activeLayerId);
      if (l && !this._camadasNoEscopo(l.id)) return `A camada ativa ("${l.nome}") está em outra aba/pasta: aqui ela fica fora do alcance deste botão (${this._camadasOpcaoDesativar() ? 'e desativada para edição/destaque/seleção no mapa, conforme as Configurações 2D' : 'no mapa ela continua ativa, conforme as Configurações 2D'}). Clique numa camada desta aba/pasta para usá-lo. — `;
      return l ? '' : 'Nenhuma camada selecionada. — ';
    },
    _camadasPodeFundir() {
      const m = this._map, l = T.camada(m, this._camadasAlvoPainel()); if (!l) return false;
      const g = T.compactoDe(m, l.id), item = g ? { tipo: 'grupo', id: g.id } : { tipo: 'camada', id: l.id };
      const ir = T.filhos(m, T.paiIdDe(m, item)), i = ir.findIndex((f) => f.id === item.id), p = ir[i + 1];
      return !!p && (p.tipo === 'camada' || p.ref.formato === 'compacto');
    },
    /** [255ª] "A sistemática de 'Mesclar com a camada de baixo' deve funcionar também para as pastas e camadas": o item selecionado (camada ou
     *  pasta/grupo/aba) e o item logo abaixo dele NO MESMO NÍVEL. */
    _camadasParMescla() {
      const m = this._map, de = this._camadasItemSel(); if (!de) return null;
      const ir = T.filhos(m, T.paiIdDe(m, de)), i = ir.findIndex((f) => f.id === de.id && ((f.tipo === 'camada') === (de.tipo === 'camada'))), p = i >= 0 ? ir[i + 1] : null;
      return { de, para: p ? { tipo: p.tipo === 'camada' ? 'camada' : 'grupo', id: p.id, ref: p.ref } : null };
    },
    _camadasTituloMescla(par) {
      if (!par) return this._camadasMotivoSemAlvo() + 'Mesclar com o item de baixo: selecione uma camada ou uma pasta desta aba.';
      const m = this._map, { de, para } = par, nd = de.tipo === 'camada' ? null : this._camadasNomeNo(de.ref);
      if (!para) return `Não há nada logo abaixo de ${nd ? 'est' + (nd === 'grupo' ? 'e grupo' : 'a ' + nd) : 'esta camada'} no mesmo nível para mesclar.`;
      const np = para.tipo === 'camada' ? null : this._camadasNomeNo(para.ref);
      if (!nd && !np) return `Mesclar com a camada de baixo: tudo o que está em "${de.ref.nome}" passa para "${para.ref.nome}" (logo abaixo, no mesmo nível) e "${de.ref.nome}" deixa de existir. Ctrl+Z desfaz.`;
      if (!nd) { const c = T.camadasDe(m, para.id)[0]; return c ? `Mesclar com a camada de baixo: tudo o que está em "${de.ref.nome}" passa para "${c.nome}", a 1ª camada d${np === 'grupo' ? 'o grupo' : 'a ' + np} "${para.ref.nome}" logo abaixo; "${de.ref.nome}" deixa de existir. Ctrl+Z desfaz.` : `Mesclar com ${np === 'grupo' ? 'o grupo' : 'a ' + np} de baixo ("${para.ref.nome}", vazi${np === 'grupo' ? 'o' : 'a'}): a camada "${de.ref.nome}" entra nel${np === 'grupo' ? 'e' : 'a'}.`; }
      const qt = T.camadasDe(m, de.id).length;
      if (!np) return `Mesclar com a camada de baixo: as ${qt} camada(s) d${nd === 'grupo' ? 'o grupo' : 'a ' + nd} "${de.ref.nome}" (com tudo o que está nelas) juntam-se a "${para.ref.nome}", logo abaixo, numa camada só; ${nd === 'grupo' ? 'o grupo' : 'a ' + nd} deixa de existir. Ctrl+Z desfaz.`;
      return `Mesclar com ${np === 'grupo' ? 'o grupo' : 'a ' + np} de baixo: o conteúdo d${nd === 'grupo' ? 'o grupo' : 'a ' + nd} "${de.ref.nome}" (camadas e subpastas, sem juntar camadas) passa para dentro d${np === 'grupo' ? 'o grupo' : 'a ' + np} "${para.ref.nome}", no topo; "${de.ref.nome}" deixa de existir. Ctrl+Z desfaz.`;
    },
    /** Passa tudo o que está na camada `deId` para `paraId` e apaga `deId`. */
    _camadasMesclarConteudo(deId, paraId) {
      const m = this._map, mov = [];
      COLS_EL.concat(['fotos', 'trilha']).forEach((c) => (Array.isArray(m[c]) ? m[c] : []).forEach((el) => { if (el && el.layerId === deId) { el.layerId = paraId; if (c === 'itens') mov.push(el); } }));
      const i = (m.layers || []).findIndex((l) => l.id === deId); if (i >= 0) m.layers.splice(i, 1);
      if (this._activeLayerId === deId) this._activeLayerId = paraId;
      if (mov.length && window.DB && DB.updateItem) (async () => { for (const it of mov) { try { await DB.updateItem(it.id, { mapaLayerId: paraId }); } catch (e) { /* segue */ } } })();
    },
    /** Apaga o nó `id` e os nós de dentro (o que ainda estiver dentro sobe para o pai dele). */
    _camadasRemoverNo(id) {
      const m = this._map, n = T.no(m, id); if (!n) return;
      const ids = new Set((m.camadasNos || []).filter((x) => x.id === id || T.descendeDe(m, x.id, id)).map((x) => x.id));
      (m.layers || []).forEach((l) => { if (l.grupoPai && ids.has(l.grupoPai)) { if (n.pai) l.grupoPai = n.pai; else delete l.grupoPai; } });
      m.camadasNos = m.camadasNos.filter((x) => !ids.has(x.id));
      if (m.camadasOrdem) ids.forEach((k) => delete m.camadasOrdem[k]);
      if (ids.has(m.camadasAbaAtiva)) m.camadasAbaAtiva = null;
      if (ids.has(this._camadasPasta)) this._camadasPasta = null;
      if (ids.has(this._camadasSel)) this._camadasSel = null;
    },
    _camadasMesclar(par) {
      const m = this._map; if (!par || !par.para) return false;
      const { de, para } = par;
      const envolvidas = (de.tipo === 'camada' ? [de.ref] : T.camadasDe(m, de.id)).concat(para.tipo === 'camada' ? [para.ref] : T.camadasDe(m, para.id).slice(0, 1));
      if (envolvidas.some((l) => l && l.bloqueada) && !(de.tipo !== 'camada' && para.tipo !== 'camada')) { Utils.toast('🔒 Há camada bloqueada na mesclagem — desbloqueie em ⚙️ Propriedades antes de mesclar.', { type: 'warn' }); return false; }
      const rot = `"${de.ref.nome}" mesclado com "${para.ref.nome}"`;
      return this._camadasAplicar(rot, () => {
        if (de.tipo === 'camada' && para.tipo === 'camada') { this._camadasMesclarConteudo(de.id, para.id); this._activeLayerId = para.id; return true; }
        if (de.tipo === 'camada') {
          const cs = T.camadasDe(m, para.id);
          if (!cs.length) { const ok = T.mover(m, { tipo: 'camada', id: de.id }, 'dentro', { id: para.id }); this._activeLayerId = de.id; return ok; }
          this._camadasMesclarConteudo(de.id, cs[0].id); this._activeLayerId = cs[0].id; return true;
        }
        if (para.tipo === 'camada') {
          T.camadasDe(m, de.id).forEach((l) => this._camadasMesclarConteudo(l.id, para.id));
          this._camadasRemoverNo(de.id); this._camadasSel = null; this._activeLayerId = para.id; return true;
        }
        /* pasta/grupo sobre pasta/grupo: o conteúdo muda de pasta (nada é juntado) */
        const fs = T.filhos(m, de.id), prim = T.filhos(m, para.id)[0];
        fs.forEach((f) => { const it = { tipo: f.tipo === 'camada' ? 'camada' : 'grupo', id: f.id }; if (prim) T.mover(m, it, 'antes', { tipo: prim.tipo === 'camada' ? 'camada' : 'grupo', id: prim.id }); else T.mover(m, it, 'dentro', { id: para.id }); });
        this._camadasRemoverNo(de.id); this._camadasSel = para.id; return true;
      });
    },
    /** Item vizinho (dir −1 acima, +1 abaixo) do item selecionado no mesmo nível (ou a célula vizinha, no grupo em grade). */
    _camadasVizinho(item, dir) {
      const m = this._map; if (!item) return null;
      if (item.tipo === 'camada') {
        const g = T.compactoDe(m, item.id);
        if (g) { const bl = G.blocos(g.grade).filter((b) => b.layerId), i = bl.findIndex((b) => b.layerId === item.id), j = i + dir; return i >= 0 && j >= 0 && j < bl.length ? { grade: g, i, j, bl } : null; }
      }
      const ir = T.filhos(m, T.paiIdDe(m, item)), i = ir.findIndex((f) => f.id === item.id && ((f.tipo === 'camada') === (item.tipo === 'camada'))), v = i >= 0 ? ir[i + dir] : null;
      return v ? { viz: { tipo: v.tipo === 'camada' ? 'camada' : 'grupo', id: v.id, ref: v.ref } } : null;
    },
    _camadasLigarBarra(panel) {
      const m = this._map, tb = (a) => panel.querySelector(`.map-layers-tbtn[data-act="${a}"]`);
      const fu = tb('fundirCamadas'), de = tb('desfundirCamadas'), up = tb('up'), dn = tb('down'), add = tb('add');
      const del = tb('del'), dup = tb('dup'), mg = tb('merge'), pr = tb('props');
      const alvoId = this._camadasAlvoPainel(), alvo = T.camada(m, alvoId), gs = this._camadasSel ? T.no(m, this._camadasSel) : null;
      const motivo = this._camadasMotivoSemAlvo(), raizV = this._camadasRaiz(), rotEsc = raizV ? `d${this._camadasNomeNo(T.no(m, raizV) || {}) === 'grupo' ? 'o grupo' : 'a ' + this._camadasNomeNo(T.no(m, raizV) || {})} mostrad${this._camadasNomeNo(T.no(m, raizV) || {}) === 'grupo' ? 'o' : 'a'}` : 'da lista';
      const gsTxt = gs ? (gs.tipo !== 'aba' && gs.formato === 'compacto' ? `As camadas fundidas "${gs.nome}" estão selecionadas (não uma camada só). — ` : `${gs.tipo === 'aba' ? 'A aba' : 'A pasta'} "${gs.nome}" está selecionada (não uma camada). — `) : '';   /* [319ª] não há mais "grupo" */
      if (fu) { fu.disabled = !this._camadasPodeFundir(); fu.title = (gs ? gsTxt + 'Para fundir, clique numa camada. ' : motivo) + 'Fundir com o item logo abaixo NUM SÓ retângulo (camadas fundidas): cada camada vira uma célula da linha, com nome e conteúdo próprios'; fu.onclick = this._camadasGuard(() => { const id = this._camadasAlvoPainel(); if (!id) return; this._camadasAplicar('Camadas fundidas', () => !!T.fundirAbaixo(m, id)); }, 'fundir'); }
      if (de) {
        if (gs) {   /* [235ª] grupo/aba selecionado: desfunde TODAS as camadas dele de uma vez */
          const qt = T.filhos(m, gs.id).filter((f) => f.tipo === 'camada').length, quem = gs.tipo === 'aba' ? 'a aba' : 'as camadas fundidas';   /* [313ª] não há mais "grupo" */
          de.disabled = gs.formato !== 'compacto';
          /* [319ª] "Ao ir nas configurações de camadas fundidas, em vez de ser o botão 'desfazer pasta', deve ser 'desfundir', pois se trata de camadas
             fundidas, não de pasta" — desfundir = o inverso de 🔗 Fundir: as camadas voltam a ser linhas separadas NO MESMO LUGAR (sem virar pasta;
             para mantê-las juntas numa pasta há ⚙️ › 📁 Transformar em pasta). Aba em "uma linha só": a aba continua, em árvore. */
          de.title = gs.formato === 'compacto' ? `Desfundir ${quem} "${gs.nome}": as ${qt} camadas saem do retângulo e voltam a ser linhas separadas, no mesmo lugar da lista, todas de uma vez (${gs.tipo === 'aba' ? 'a aba continua, em árvore' : 'para mantê-las juntas numa pasta, use ⚙️ › 📁 Transformar em pasta'}; o conteúdo de cada camada não muda)` : `${gs.tipo === 'aba' ? 'A aba' : 'A pasta'} "${gs.nome}" já está em linhas separadas (só camadas fundidas podem ser desfundidas)`;
          de.onclick = this._camadasGuard(() => this._camadasAplicar(`${gs.tipo === 'aba' ? 'Aba' : 'Camadas fundidas'} "${gs.nome}" desfundida${gs.tipo === 'aba' ? '' : 's'}`, () => { if (gs.formato !== 'compacto') return false; if (gs.tipo === 'aba') { gs.formato = 'arvore'; gs.expandido = true; return true; } this._camadasSel = null; return T.dissolver(m, gs.id); }), 'desfundir');
        } else { de.disabled = !alvoId || !T.compactoDe(m, alvoId); de.title = motivo + 'Desfundir: tira SÓ a camada selecionada do retângulo (ela fica logo abaixo dele); repita até sobrar uma — para desfundir todas de uma vez, clique na área das camadas fundidas (fora do olho e da ⚙️) para selecioná-lo'; de.onclick = this._camadasGuard(() => { const id = this._camadasAlvoPainel(); if (id) this._camadasAplicar('Camada desfundida', () => T.desfundir(m, id)); }, 'desfundir'); }
      }
      /* remover: só a camada selecionada DESTA aba/pasta; a seguinte selecionada também é desta aba/pasta */
      if (del) {
        const base = del._base || del.onclick; del._base = base;
        const poucas = (m.layers || []).length <= 1;
        del.disabled = gs ? false : (poucas || !alvoId);   /* [307ª] com a aba/pasta selecionada: exclui ela inteira */
        del.title = gs ? (gs.formato === 'compacto' && gs.tipo !== 'aba' ? `Excluir as camadas fundidas "${gs.nome}": as camadas e tudo o que há nelas (pede confirmação; Ctrl+Z desfaz). Para só separá-las sem apagar nada, use 🔓 Desfundir.` : `Excluir ${gs.tipo === 'aba' ? 'a aba' : 'a pasta'} "${gs.nome}" inteira: sub-pastas, camadas e tudo o que há nelas (pede confirmação; Ctrl+Z desfaz). Para desfazer ${gs.tipo === 'aba' ? 'a aba' : 'a pasta'} sem apagar nada, use ⚙️ › Desfazer.`) : poucas ? 'Precisa sobrar ao menos 1 camada' : alvoId ? `Remover a camada selecionada ("${alvo.nome}") — exclui tudo que estiver nela (dá pra desfazer com Ctrl+Z)` : motivo + 'Remover camada selecionada: não faz nada aqui — só remove uma camada desta aba/pasta.';
        del.onclick = this._camadasGuard((e) => {
          if (gs && this._camadasExcluirNo) { this._camadasExcluirNo(gs.id); return; }   /* [307ª] aba/pasta inteira */
          const id = this._camadasAlvoPainel(); if (!id || typeof base !== 'function') return;
          const esc0 = T.camadasDe(m, this._camadasRaiz()), lDel = T.camada(m, id), pai0 = lDel ? lDel.grupoPai || null : null;
          const irm0 = esc0.filter((l) => (l.grupoPai || null) === pai0), i = irm0.findIndex((l) => l.id === id), j = esc0.findIndex((l) => l.id === id);
          base.call(del, e);
          if (T.camada(m, id)) return;   /* não removeu */
          /* a seguinte (ou, se era a última, a de cima) do MESMO nível; sem irmã, a vizinha mais próxima da aba/pasta mostrada */
          const irm = irm0.filter((l) => l.id !== id && T.camada(m, l.id)), resto = esc0.filter((l) => l.id !== id && T.camada(m, l.id));
          const prox = irm.length ? irm[Math.min(Math.max(0, i), irm.length - 1)] : resto[Math.min(Math.max(0, j), resto.length - 1)];
          if (prox && prox.id !== this._activeLayerId) { this._activeLayerId = prox.id; this._renderLayersPanel(); }
        }, 'remover camada');
      }
      /* duplicar: a cópia nasce logo acima da original, NA MESMA pasta/aba */
      if (dup) {
        dup.disabled = !alvoId;
        dup.title = gs ? gsTxt + 'Duplicar só vale para uma camada: clique numa camada para selecioná-la.' : alvoId ? `Duplicar a camada selecionada ("${alvo.nome}"): a cópia, com tudo o que há nela, fica logo acima, na mesma pasta/aba` : motivo + 'Duplicar camada selecionada: não faz nada aqui.';
        dup.onclick = this._camadasGuard(() => {
          const id = this._camadasAlvoPainel(), l = T.camada(m, id); if (!l) return;
          let nova = null;
          this._camadasAplicar(`Camada "${l.nome}" duplicada`, () => {
            nova = Mapping.duplicateLayer(m, id); if (!nova) return false;
            if (l.grupoPai) nova.grupoPai = l.grupoPai;
            T.mover(m, { tipo: 'camada', id: nova.id }, 'antes', { tipo: 'camada', id: l.id });
            this._activeLayerId = nova.id; this._camadasSel = null;
          });
          if (nova) Utils.toast(`Camada duplicada: "${nova.nome}".`, { type: 'ok' });
        }, 'duplicar camada');
      }
      if (mg) {
        const par = this._camadasParMescla();
        mg.disabled = !par || !par.para;
        mg.title = this._camadasTituloMescla(par);
        mg.onclick = this._camadasGuard(() => { const p = this._camadasParMescla(); if (p && p.para && this._camadasMesclar(p)) Utils.toast('Mesclado.', { type: 'ok' }); }, 'mesclar');
      }
      if (pr) {
        pr.disabled = !alvoId && !gs;
        pr.title = gs ? `Configurar ${gs.tipo === 'aba' ? 'a aba selecionada' : gs.formato === 'compacto' ? 'as camadas fundidas selecionadas' : 'a pasta selecionada'} ("${gs.nome}") — o mesmo da ⚙️ da linha` : alvoId ? `Propriedades da camada selecionada ("${alvo.nome}")` : motivo + 'Propriedades da camada selecionada: não abre nada aqui.';
        pr.onclick = this._camadasGuard(() => { const g2 = this._camadasSel ? T.no(m, this._camadasSel) : null; if (g2) { if (window.GroupLayerSettings) GroupLayerSettings.abrir(this, g2.id); return; } const id = this._camadasAlvoPainel(); if (id) this._openLayerPropertiesPanel(id); }, 'propriedades');
      }
      /* subir/descer: a camada OU a pasta/grupo/aba selecionado, um passo no mesmo nível */
      const itemSel = this._camadasItemSel();
      const passo = (dir) => this._camadasGuard(() => {
        const it = this._camadasItemSel(), v = this._camadasVizinho(it, dir); if (!it || !v) return;
        const nome = it.ref.nome;
        this._camadasAplicar(`"${nome}" movid${it.tipo === 'camada' ? 'a' : 'o'} para ${dir < 0 ? 'cima' : 'baixo'}`, () => {
          if (v.grade) { const g = v.grade; g.grade.celulas[v.bl[v.i].key] = v.bl[v.j].layerId; g.grade.celulas[v.bl[v.j].key] = it.id; this._camadasOrdenarPelaGrade(g); return true; }
          return T.mover(m, { tipo: it.tipo, id: it.id }, dir < 0 ? 'antes' : 'depois', { tipo: v.viz.tipo, id: v.viz.id });
        });
      }, 'mover item');
      const titPasso = (dir) => {
        const s = dir < 0 ? 'Para cima' : 'Para baixo', d = dir < 0 ? 'sobe' : 'desce';
        if (!itemSel) return motivo + `${s}: não faz nada aqui — só move a camada/pasta selecionada nesta aba/pasta.`;
        const quem = itemSel.tipo === 'camada' ? `a camada "${itemSel.ref.nome}"` : `${this._camadasNomeNo(itemSel.ref) === 'grupo' ? 'o grupo' : 'a ' + this._camadasNomeNo(itemSel.ref)} "${itemSel.ref.nome}" (com tudo dentro)`;
        return `${s}: ${d} ${quem} uma posição no mesmo nível ${rotEsc} (só organização da lista — não muda o que é desenhado por cima)`;
      };
      if (up) { up.disabled = !this._camadasVizinho(itemSel, -1); up.title = titPasso(-1); up.onclick = passo(-1); }
      if (dn) { dn.disabled = !this._camadasVizinho(itemSel, 1); dn.title = titPasso(1); dn.onclick = passo(1); }
      if (add) {
        add.title = motivo ? `Adicionar nova camada: nasce nesta aba/pasta (no fim dela) — a camada ativa de outra aba/pasta não é usada como referência — e passa a ser a camada ativa` : 'Adicionar nova camada (logo acima da selecionada, na mesma pasta/aba) — ela passa a ser a camada ativa';
        add.onclick = this._camadasGuard(() => {
          this._camadasAplicar('Camada adicionada', () => {
            /* [284ª] "Quando uma pasta estiver selecionada dentro de uma aba [...] ao se clicar em 'Adicionar nova camada', deve criar a nova camada
               dentro da pasta selecionada (no topo, ficando como primeira de cima para baixo)": com uma pasta/grupo selecionado (não a aba), a nova
               camada entra DENTRO dele, como a primeira da lista */
            const gSel = this._camadasSel ? T.no(m, this._camadasSel) : null;
            if (gSel && gSel.tipo !== 'aba') {
              const l = Mapping.addLayer(m); T.mover(m, { tipo: 'camada', id: l.id }, 'dentro', { id: gSel.id });
              const k = 'c:' + l.id, lst = T.lista(m, gSel.id).filter((c) => c !== k); T.definirLista(m, gSel.id, [k].concat(lst));
              if (gSel.formato === 'compacto' && gSel.grade) G.distribuir(gSel.grade, T.filhos(m, gSel.id).filter((f) => f.tipo === 'camada').map((f) => f.id));
              T.normalizar(m); this._activeLayerId = l.id; this._camadasSel = null; return true;
            }
            /* [228ª] "Ao se selecionar uma aba e clicar no botão 'Adicionar nova camada', deve criar uma camada naquela aba": se a camada ativa não
               está no escopo mostrado (aba/pasta), a nova nasce no escopo, no fim dele */
            const raiz2 = this._camadasRaiz(); let ref = T.camada(m, this._camadasAlvoPainel() || (this._camadasSel || this._camadasSemSel() ? null : this._activeLayerId));   /* [337ª] nada selecionado (área vazia): a nova camada nasce no nível mostrado */
            if (ref && raiz2 && !(ref.grupoPai && T.descendeDe(m, ref.grupoPai, raiz2))) ref = null;
            if (!ref && raiz2) { const cs = T.camadasDe(m, raiz2); ref = cs[cs.length - 1] || null; if (ref && !((ref.grupoPai || null) === raiz2)) ref = null; }
            const pai = ref ? ref.grupoPai || null : raiz2;
            const l = Mapping.addLayer(m, undefined, ref ? ref.id : undefined);
            if (pai) l.grupoPai = pai;
            this._activeLayerId = l.id; this._camadasSel = null;
            const g = T.no(m, pai); if (g && g.formato === 'compacto' && g.grade) G.distribuir(g.grade, T.filhos(m, g.id).filter((f) => f.tipo === 'camada').map((f) => f.id));
          });
        }, 'adicionar camada');
      }
      if (!tb('criarGrupo')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'map-layers-tbtn'; b.dataset.act = 'criarGrupo'; b.textContent = '📁';   /* [313ª] = nova pasta */
        (tb('up') || panel.querySelector('.map-layers-toolbar').lastChild).insertAdjacentElement('beforebegin', b);
      }
      tb('criarGrupo').title = alvoId ? `Nova pasta com a camada selecionada ("${alvo.nome}") dentro (para criar uma pasta vazia, clique antes numa área vazia da janela)` : motivo + 'Nova pasta, vazia, no topo desta aba/pasta';   /* [313ª] só pastas */
      tb('criarGrupo').onclick = this._camadasGuard(() => {
        const l = T.camada(m, this._camadasAlvoPainel());
        const nGr = (m.camadasNos || []).filter((x) => x.tipo !== 'aba' && x.formato !== 'compacto').length + 1;   /* [313ª] conta só as pastas */
        let nova = null;
        const ok = this._camadasAplicar('Pasta criada', () => {
          /* [313ª] pedido verbatim: "ao não ter aba ou pasta ou camada selecionada, estando em uma aba e criar uma nova pasta pelo botão no
             rodapé da janela 'Camadas', criar-se-á uma pasta vazia acima de todas as camadas/pastas daquela aba." */
          if (!l) { const raiz = this._camadasRaiz(); nova = T.criar(m, 'grupo', { nome: 'Pasta ' + nGr, pai: raiz, formato: 'pasta' }); delete nova.semPos; const lst = T.lista(m, raiz).filter((c) => c !== 'n:' + nova.id); T.definirLista(m, raiz, ['n:' + nova.id].concat(lst)); return true; }
          const gc = T.compactoDe(m, l.id), item = gc ? { tipo: 'grupo', id: gc.id } : { tipo: 'camada', id: l.id };
          nova = T.criar(m, 'grupo', { nome: 'Pasta ' + nGr, pai: T.paiIdDe(m, item), formato: 'pasta' });
          return T.mover(m, item, 'dentro', { id: nova.id });
        });
        if (ok && nova) { this._camadasSel = nova.id; this._camadasNada = false; this._renderLayersPanel(); }
      }, 'nova pasta');
    },
  });
})();
