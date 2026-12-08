/**
 * history.js — Desfazer/Refazer (Ctrl+Z / Ctrl+Y) globais para as mutações
 * mais "perigosas" do app: remover orb, excluir foto de ambiente, editar
 * item, excluir item (um ou em lote) e importar itens de um backup.
 *
 * Padrão "command": cada ação empurra um comando { label, undo, redo } —
 * ambos os lados são funções assíncronas que operam DIRETO no banco (por
 * id), sem depender de qual tela está aberta no momento. Isso permite
 * desfazer uma ação mesmo depois de trocar de tela, e também permite
 * refazer (redo) depois de desfazer.
 *
 * Cada comando aqui é "self-contained": ele mesmo sabe como reverter e
 * reaplicar a mutação exata que representa — quem cria o comando (em
 * ambientephotos.js, app.js, table.js, settings.js) é responsável por capturar
 * o estado "antes" ANTES de mutar, e empurrar o comando DEPOIS de já ter
 * aplicado a ação (o comando descreve uma ação já feita).
 */
const History = {
  _undo: [],
  _redo: [],
  _listeners: [],
  _alwaysShow: false,
  _widgetEl: null,
  /* [279ª] "não deve ficar limitado a um número, deve registrar todas as alterações, enquanto a página não for recarregada" — sem limite por
     padrão (Infinity); o limite (e guardar ao recarregar) vem das "configurações 2D" (MapConfig.historicoLimite / historicoGuardarRecarga) */
  MAX: Infinity,

  async init() {
    this._alwaysShow = !!(await DB.getSetting('historySempreVisivel', false));
    try { await this._persistInit(); } catch (e) { console.warn('[279ª] histórico guardado', e); }
    this._ensureWidget();
    this._updateWidget();
    document.addEventListener('keydown', (e) => {
      const el = document.activeElement;
      const editando = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (editando) return; // deixa o desfazer/refazer NATIVO do campo de texto funcionar
      const z = e.key === 'z' || e.key === 'Z';
      const y = e.key === 'y' || e.key === 'Y';
      if ((e.ctrlKey || e.metaKey) && z && !e.shiftKey) { e.preventDefault(); this.undo(); }
      else if ((e.ctrlKey || e.metaKey) && ((z && e.shiftKey) || y)) { e.preventDefault(); this.redo(); }
    });
  },

  _nextId: 1, // id único crescente de cada comando empilhado — usado pela janela de histórico (ver getTimeline/jumpTo) pra identificar cada item da lista

  /** Chamado por quem já aplicou uma mutação — empilha o comando e limpa a
   *  pilha de "refazer" (uma ação nova invalida o que dava pra refazer,
   *  mesma ideia de pilha — ver getTimeline/jumpTo abaixo). */
  push(cmd) {
    cmd.id = this._nextId++;
    try { this._persistCapturar(cmd); } catch (e) { /* o histórico em memória segue funcionando */ }
    this._undo.push(cmd);
    const lim = this._limite();
    while (this._undo.length > lim) this._undo.shift();
    this._redo = [];
    this._notify();
    this._renderPanelSeAberto();   /* [279ª] a janela do Histórico aberta não mostrava os passos novos (ex.: os da ferramenta Apagar) até ser reaberta */
  },
  /** [279ª] limite de entradas (configurações 2D › Histórico; 0 = sem limite) */
  _limite() { const c = (typeof MapConfig !== 'undefined' && MapConfig._cache) || {}; const n = Math.floor(+c.historicoLimite || 0); return n > 0 ? n : this.MAX; },
  _renderPanelSeAberto() { if (!this._panelEl) return; clearTimeout(this._rpT); this._rpT = setTimeout(() => { try { this._renderPanel(); } catch (e) { /* ignora */ } }, 60); },

  // ---------- [279ª] Histórico guardado entre recarregamentos (opcional) ----------
  /* "Deve haver uma opção nas 'configurações 2D' para o histórico ficar guardado ao recarregar a página e ser possível estabelecer um limite de
     entradas. Por padrão, não fica guardado e é sem limite." Os comandos do histórico são funções (não dá para gravá-las), então, com a opção
     ligada, cada passo que muda o MAPA também guarda a diferença do mapa (antes → depois e depois → antes, só as entidades que mudaram) em
     DB 'historicoGuardado'; ao recarregar, os passos voltam como comandos que aplicam essas diferenças ao mapa (desfazer/refazer continuam
     funcionando, na mesma ordem). Passos que não mexem no mapa (itens, fotos…) só valem na sessão. */
  _persistLigado() { const c = (typeof MapConfig !== 'undefined' && MapConfig._cache) || {}; return c.historicoGuardarRecarga === true; },
  _mapaAtual() { const V = window.View3D, M = window.MapView; return (V && V._container && V._map) || (M && M._map) || null; },
  _clone(o) { return JSON.parse(JSON.stringify(o)); },
  /* referência "antes" de cada mapa: fotos ESTÁVEIS do mapa tiradas ~350 ms depois de cada gravação (DB.saveMap) e ao abrir o mapa — no
     momento de um passo novo (que costuma ser empilhado logo depois de gravar a mudança), a foto estável ainda é a de ANTES da mudança;
     se ela já incluir a mudança (passo empilhado bem depois), usa-se a anterior. */
  _snaps: {},
  _fotoEstavel(mapId, obj) { const s = this._snaps[mapId] || (this._snaps[mapId] = {}); s.anterior = s.atual || null; s.atual = { t: Date.now(), obj }; },
  _baseAtualizar() { if (!this._persistLigado()) { this._snaps = {}; return; } const m = this._mapaAtual(); if (m && m.id) { clearTimeout(this._snapT); this._fotoEstavel(m.id, this._clone(m)); } },
  _ganchoSave() {
    if (this._ganchoSaveFeito || !window.DB || !DB.saveMap) return; this._ganchoSaveFeito = true;
    const orig = DB.saveMap.bind(DB), self = this;
    DB.saveMap = function (map) {
      const r = orig.apply(DB, arguments);
      try { if (self._persistLigado() && map && map.id) { clearTimeout(self._snapT); self._snapT = setTimeout(() => { const m = self._mapaAtual(); const vivo = m && m.id === map.id ? m : map; self._fotoEstavel(map.id, self._clone(vivo)); }, 350); } } catch (e) { /* ignora */ }
      return r;
    };
  },
  _persistCapturar(cmd) {
    if (!this._persistLigado() || cmd._pers) return;
    const m = this._mapaAtual(); if (!m || !m.id) return;
    const depois = this._clone(m), s = this._snaps[m.id];
    clearTimeout(this._snapT);
    if (s && s.atual) {
      let antes = s.atual.obj, fwd = History._diff(antes, depois);
      if (History._vazio(fwd) && s.anterior) { antes = s.anterior.obj; fwd = History._diff(antes, depois); }
      if (!History._vazio(fwd)) cmd._pers = { mapId: m.id, label: cmd.label, fwd, back: History._diff(depois, antes) };
    }
    this._fotoEstavel(m.id, depois);
    this._persistSalvarDepois();
  },
  _idArr(x) { return Array.isArray(x) && x.every((e) => e && typeof e === 'object' && e.id != null); },
  _vazio(p) { return !p || (!Object.keys(p.set).length && !p.del.length && !Object.keys(p.arr).length); },
  /** diferença a → b (aplicada em a, dá b): chaves trocadas inteiras; listas de entidades com id: só as que mudaram, as removidas e a ordem */
  _diff(a, b) {
    const p = { set: {}, del: [], arr: {} }, ks = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
    ks.forEach((k) => {
      const va = a ? a[k] : undefined, vb = b ? b[k] : undefined;
      if (!(k in (b || {}))) return;   /* chave que só existe de um lado (estrutura acrescentada depois, ex.: camadas): nunca é apagada */
      if (this._idArr(va) && this._idArr(vb)) {
        const ma = new Map(va.map((e) => [String(e.id), JSON.stringify(e)])), up = [], del = [];
        const idsB = new Set(vb.map((e) => String(e.id)));
        vb.forEach((e) => { const j = JSON.stringify(e); if (ma.get(String(e.id)) !== j) up.push(JSON.parse(j)); });
        va.forEach((e) => { if (!idsB.has(String(e.id))) del.push(String(e.id)); });
        const esperado = va.map((e) => String(e.id)).filter((id) => idsB.has(id)); vb.forEach((e) => { if (!ma.has(String(e.id))) esperado.push(String(e.id)); });
        const ordemB = vb.map((e) => String(e.id)), mesmaOrdem = esperado.length === ordemB.length && esperado.every((id, i) => id === ordemB[i]);
        if (up.length || del.length || !mesmaOrdem) p.arr[k] = { up, del, ordem: mesmaOrdem ? null : ordemB };
        return;
      }
      if (JSON.stringify(va) !== JSON.stringify(vb)) p.set[k] = vb === undefined ? null : JSON.parse(JSON.stringify(vb));
    });
    return p;
  },
  _aplicar(m, p) {
    Object.keys(p.set).forEach((k) => { m[k] = this._clone(p.set[k]); });
    p.del.forEach((k) => { delete m[k]; });
    Object.keys(p.arr).forEach((k) => {
      const d = p.arr[k], del = new Set(d.del), lista = (Array.isArray(m[k]) ? m[k] : []).filter((e) => !del.has(String(e.id))), pos = new Map(lista.map((e, i) => [String(e.id), i]));
      d.up.forEach((e) => { const i = pos.get(String(e.id)); if (i != null) lista[i] = this._clone(e); else { pos.set(String(e.id), lista.length); lista.push(this._clone(e)); } });
      if (d.ordem) { const por = new Map(lista.map((e) => [String(e.id), e])); m[k] = d.ordem.map((id) => por.get(id)).filter(Boolean).concat(lista.filter((e) => d.ordem.indexOf(String(e.id)) < 0)); } else m[k] = lista;
    });
    return m;
  },
  async _aplicarNoMapa(mapId, patch) {
    const M = window.MapView, atual = M && M._map && M._map.id === mapId ? M._map : null;
    const base = atual ? this._clone(atual) : await DB.getMap(mapId); if (!base) throw new Error('mapa não encontrado');
    const novo = this._aplicar(base, patch);
    await DB.saveMap(novo);
    if (M && M._reloadMapIfShowing) await M._reloadMapIfShowing(mapId);
    const V = window.View3D; if (V && V._container && V._map && V._map.id === mapId && V._rebuildScene) { try { Object.assign(V._map, this._clone(novo)); V._rebuildScene(); } catch (e) { /* ignora */ } }
  },
  _cmdDe(e) {
    const self = this;
    return { label: e.label, _pers: e, undo: async () => { await self._aplicarNoMapa(e.mapId, e.back); }, redo: async () => { await self._aplicarNoMapa(e.mapId, e.fwd); } };
  },
  _persistSalvarDepois() {
    if (!this._persistLigado()) return;
    clearTimeout(this._psT);
    this._psT = setTimeout(() => {
      const pass = this._undo.filter((c) => c._pers).map((c) => Object.assign({}, c._pers, { aplicado: true })), fut = [...this._redo].reverse().filter((c) => c._pers).map((c) => Object.assign({}, c._pers, { aplicado: false }));
      DB.setSetting('historicoGuardado', { versao: 1, guardadoEm: new Date().toISOString(), passos: pass.concat(fut) }).catch((e) => console.warn('[279ª] histórico guardado', e));
    }, 500);
  },
  async _persistInit() {
    if (typeof MapConfig !== 'undefined' && MapConfig.get) { try { await MapConfig.get(); } catch (e) { /* segue */ } }
    if (typeof MapConfig !== 'undefined' && MapConfig.onChange) MapConfig.onChange((c) => {
      const lig = !!(c && c.historicoGuardarRecarga === true);
      if (lig) { this._ganchoSave(); const m = this._mapaAtual(); if (m && m.id && !this._snaps[m.id]) this._baseAtualizar(); }
      if (!lig && this._persistEra) { this._snaps = {}; DB.setSetting('historicoGuardado', null).catch(() => {}); }
      this._persistEra = lig;
      const lim = this._limite(); while (this._undo.length > lim) this._undo.shift();
      this._notify(); this._renderPanelSeAberto();
    });
    this._persistEra = this._persistLigado();
    /* com a opção ligada, a referência ("antes") do mapa aberto é tirada quando ele abre (verificação leve, a cada 1,5 s) */
    if (this._persistLigado()) this._ganchoSave();
    setInterval(() => { if (!this._persistLigado()) return; const m = this._mapaAtual(); if (m && m.id && !this._snaps[m.id]) this._baseAtualizar(); }, 1500);
    if (!this._persistLigado()) return;
    const g = await DB.getSetting('historicoGuardado', null); if (!g || !Array.isArray(g.passos)) return;
    g.passos.forEach((e) => { const c = this._cmdDe(e); c.id = this._nextId++; if (e.aplicado) this._undo.push(c); else this._redo.unshift(c); });
    const lim = this._limite(); while (this._undo.length > lim) this._undo.shift();
  },

  canUndo() { return this._undo.length > 0; },
  canRedo() { return this._redo.length > 0; },

  /** `{silent}` evita o toast individual — usado por jumpTo (ver abaixo)
   *  pra não empilhar um toast por passo ao pular vários de uma vez.
   *  Retorna true/false (sucesso) em vez de nada, também pro jumpTo saber
   *  quando parar. */
  /** Aviso "aplicando…" enquanto um desfazer/refazer demorado roda; devolve a função que o remove. */
  _busy(texto) {
    const el = document.createElement('div');
    el.className = 'history-busy';
    el.textContent = texto;
    el.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);padding:8px 16px;border-radius:20px;background:rgba(20,26,40,.94);color:#fff;font:600 13px system-ui,sans-serif;border:1px solid #4a5573;box-shadow:0 4px 18px rgba(0,0,0,.45);z-index:2147483640;pointer-events:none';
    document.body.appendChild(el);
    return () => el.remove();
  },

  async undo({ silent = false } = {}) {
    const cmd = this._undo.pop();
    if (!cmd) return false;
    const fimBusy = silent ? null : this._busy(`⏳ Aplicando desfazer: ${cmd.label}…`);
    if (fimBusy) await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); // deixa o aviso aparecer antes do trabalho pesado
    try {
      await cmd.undo();
      this._redo.push(cmd);
      /* [286ª] "Ao excluir um objeto e, depois apertar CTRL+Z, deve aparecer x item recuperado." — o comando da exclusão leva `recuperados` (quantos voltam) */
      if (!silent) { const n = +cmd.recuperados || 0; Utils.toast(n > 0 ? `♻️ ${n} ${n === 1 ? 'item recuperado' : 'itens recuperados'} (↶ Desfeito: ${cmd.label})` : `↶ Desfeito: ${cmd.label}`, { type: 'ok' }); }
    } catch (err) {
      console.error('Falha ao desfazer:', err);
      Utils.toast('Não foi possível desfazer essa ação — veja o console.', { type: 'danger' });
      this._undo.push(cmd); // não perde o comando por causa de uma falha
      if (fimBusy) fimBusy();
      await this._afterChange();
      return false;
    }
    if (fimBusy) fimBusy();
    await this._afterChange();
    return true;
  },

  async redo({ silent = false } = {}) {
    const cmd = this._redo.pop();
    if (!cmd) return false;
    const fimBusy = silent ? null : this._busy(`⏳ Aplicando refazer: ${cmd.label}…`);
    if (fimBusy) await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    try {
      await cmd.redo();
      this._undo.push(cmd);
      if (!silent) Utils.toast(`↷ Refeito: ${cmd.label}`, { type: 'ok' });
    } catch (err) {
      console.error('Falha ao refazer:', err);
      Utils.toast('Não foi possível refazer essa ação — veja o console.', { type: 'danger' });
      this._redo.push(cmd);
      if (fimBusy) fimBusy();
      await this._afterChange();
      return false;
    }
    if (fimBusy) fimBusy();
    await this._afterChange();
    return true;
  },

  /** Lista ÚNICA e SEQUENCIAL de todas as ações (aplicadas + as que dava pra
   *  refazer), na ordem em que aconteceram — usada pela janela de histórico
   *  (ver openPanel). `applied:false` marca as que estão "no futuro" agora
   *  (a pilha de refazer, ver _redo) — aparecem esmaecidas na lista. */
  getTimeline() {
    const past = this._undo.map((cmd) => ({ id: cmd.id, label: cmd.label, applied: true }));
    const future = [...this._redo].reverse().map((cmd) => ({ id: cmd.id, label: cmd.label, applied: false }));
    return [...past, ...future];
  },

  /** Clica num item da lista de histórico: aplica/desfaz em SEQUÊNCIA (é um
   *  histórico de ações, não dá pra "pular" — ver comentário do usuário)
   *  até esse item ficar como o ÚLTIMO aplicado. Pra trás (item mais antigo
   *  que o ponto atual): desfaz um por um. Pra frente (item mais novo,
   *  hoje esmaecido): refaz um por um. Pára na 1ª falha, sem quebrar o
   *  resto — o comando problemático fica onde estava. */
  async jumpTo(id) {
    const timeline = this.getTimeline();
    const idx = timeline.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const alvo = idx + 1; // quantos itens (desde o início) devem ficar "aplicados" depois do salto
    let passos = 0;
    while (this._undo.length > alvo) { if (!await this.undo({ silent: true })) break; passos++; }
    while (this._undo.length < alvo) { if (!await this.redo({ silent: true })) break; passos++; }
    if (passos) Utils.toast(`Histórico: ${passos} passo${passos === 1 ? '' : 's'} aplicado${passos === 1 ? '' : 's'}.`, { type: 'ok' });
    this._renderPanel();
  },

  async _afterChange() {
    await App._refreshCurrentView?.();
    await window.AmbientePhotos?.refreshIfOpen?.();
    try { this._baseAtualizar(); this._persistSalvarDepois(); } catch (e) { /* ignora */ }   /* [279ª] */
    this._notify();
    this._renderPanel();
  },

  /** Ajusta a configuração "sempre mostrar" (chamado pela tela de Configurações). */
  async setAlwaysShow(on) {
    this._alwaysShow = !!on;
    this._ensureWidget();
    this._updateWidget();   // [26/09/2026] MUDADO -- aplica ANTES de gravar no banco (ativação imediata)
    await DB.setSetting('historySempreVisivel', this._alwaysShow);
  },

  /** [26/09/2026] NOVO -- pedido verbatim: "o botão 'Sempre mostrar os botões ↶/↷ na tela' (em '↶ Desfazer/Refazer')
   *  devem ter a sua ativação imediata e ficar mais a frente de tudo [...] acaba ficando atrás da tela das
   *  'configurações do app'." -- o widget (z-index 940 / faixa do WindowManager) ficava ATRÁS da tela cheia de
   *  Configurações (970). Enquanto ela está aberta, a classe .na-frente-de-tudo o coloca acima de tudo (ver css). */
  trazerParaFrente(on) {
    this._ensureWidget();
    if (!this._widgetEl) return;
    if (on && this._widgetEl.parentElement !== document.body) document.body.appendChild(this._widgetEl);
    this._widgetEl.classList.toggle('na-frente-de-tudo', !!on);
  },

  onChange(fn) { this._listeners.push(fn); },
  _notify() { this._listeners.forEach((fn) => { try { fn(); } catch (e) { /* ignora */ } }); this._updateWidget(); },

  // ---------- Widget flutuante (desfazer/refazer visível na tela) ----------
  _ensureWidget() {
    if (this._widgetEl) return;
    const el = document.createElement('div');
    el.id = 'history-widget';
    el.className = 'history-widget hidden';
    el.innerHTML = `
      <button type="button" id="history-undo" title="Desfazer (Ctrl+Z)">↶</button>
      <button type="button" id="history-redo" title="Refazer (Ctrl+Y)">↷</button>
    `;
    document.body.appendChild(el);
    el.querySelector('#history-undo').onclick = () => this.undo();
    el.querySelector('#history-redo').onclick = () => this.redo();
    this._widgetEl = el;
    // z-index gerenciado pelo WindowManager (acima das telas cheias/3D e dos painéis cadastrados).
    try { window.WindowManager?.register?.('history-widget', { el, kind: 'panel', label: 'Desfazer/Refazer' }); } catch (e) { /* segue com o z-index do CSS */ }
  },

  _updateWidget() {
    if (!this._widgetEl) return;
    const undoBtn = this._widgetEl.querySelector('#history-undo');
    const redoBtn = this._widgetEl.querySelector('#history-redo');
    const podeUndo = this.canUndo(), podeRedo = this.canRedo();
    undoBtn.disabled = !podeUndo;
    redoBtn.disabled = !podeRedo;
    undoBtn.title = podeUndo ? `Desfazer: ${this._undo[this._undo.length - 1].label} (Ctrl+Z)` : 'Nada para desfazer';
    redoBtn.title = podeRedo ? `Refazer: ${this._redo[this._redo.length - 1].label} (Ctrl+Y)` : 'Nada para refazer';
    /* [361ª] "Os botões de id='history-undo' e id='history-redo' estão aparecendo, mesmo sem a opção 'Sempre mostrar os botões ↶/↷ na tela' estar
       habilitada. Por exemplo, ao se clicar, no botão 'Caixa' ou no botão 'Buscar'": fora do Mapa e do 3D (que têm os seus ↶/↷ no cabeçalho) os
       botões apareciam sozinhos sempre que havia algo para desfazer. Agora só aparecem com a opção ligada (Ctrl+Z / Ctrl+Y e a janela Histórico
       continuam valendo em qualquer tela). */
    const mostrar = !!this._alwaysShow;
    this._widgetEl.classList.toggle('hidden', !mostrar);
    this._widgetEl.classList.toggle('always', !!this._alwaysShow); // 'Sempre mostrar': aparece até na tela Mapa
  },

  // ---------- Janela de histórico (lista clicável, estilo pilha) ----------
  // Botão de acesso fica na linha 1 do cabeçalho do Mapa (ver mapview.js
  // _mountTopbarMapa) — mas o histórico em si é GLOBAL (ações de qualquer
  // tela, ver comentário no topo do arquivo), por isso a janela mora aqui,
  // não em mapview.js, e funciona de qualquer lugar que a abra.

  _panelEl: null,
  // Posição lembrada entre fechar/abrir (pedido do usuário: o painel de
  // Histórico deve preservar onde foi deixado, não voltar sempre pro canto
  // padrão) — só em memória (dura a sessão, como o resto do estado da UI),
  // atualizada a cada arraste (ver _makeHistoryPanelDraggable) e reaplicada
  // em openPanel(). Tamanho (redimensionamento pelas alças) não faz parte
  // do pedido — continua voltando ao padrão a cada abertura, como sempre.
  _panelPos: null, // {left, top} em px — null = ainda não foi arrastado, usa o padrão

  togglePanel() { this._panelEl ? this.closePanel() : this.openPanel(); },

  openPanel() {
    if (this._panelEl) { this._renderPanel(); Utils.bringToFront(this._panelEl); return; }
    const panel = document.createElement('div');
    panel.className = 'history-panel';
    const pos = this._panelPos;
    panel.style.left = (pos ? pos.left : 10) + 'px';
    panel.style.top = (pos ? pos.top : 64) + 'px';
    panel.style.width = '300px';
    panel.style.height = '320px';
    document.body.appendChild(panel);
    this._panelEl = panel;
    // Qualquer interação (não só arrastar) conta como "selecionar" este
    // painel — deve ficar na frente de Ferramentas/Camadas (pedido do
    // usuário, ver Utils.bringToFront). Anexado no painel em si (não no
    // conteúdo interno, que é substituído por inteiro a cada _renderPanel),
    // então sobrevive a redesenhos.
    panel.addEventListener('pointerdown', () => Utils.bringToFront(panel), true);
    this._renderPanel();
    // Se a posição lembrada deixou (parte d)a janela fora da tela agora —
    // ex: a tela foi redimensionada/girada desde a última vez — só ajusta o
    // necessário pra ela aparecer inteiramente visível de novo (pedido do
    // usuário), sem descartar a posição lembrada além disso.
    if (pos) this._clampPanelIntoView(panel);
    // Abrir (inclusive reaparecer depois de oculto) conta como "selecionar"
    // este painel — deve ficar na frente de Ferramentas/Camadas (ver
    // Utils.bringToFront, pedido do usuário).
    Utils.bringToFront(panel);
  },

  /** Ajusta left/top pra o painel caber inteiro na tela (chamado ao reabrir
   *  numa posição lembrada — ver openPanel acima) — mesma ideia usada em
   *  mapview.js _makePanelDraggable durante o arraste, só que aqui é um
   *  ajuste pontual ao reabrir, não contínuo. */
  _clampPanelIntoView(panel) {
    const r = panel.getBoundingClientRect();
    // [327ª] "apenas se o cabeçalho dela ficar fora da tela é que ela deve ser reposicionada" — só o título precisa ficar à vista
    const { left, top } = Utils.posCabecalhoNaTela327 ? Utils.posCabecalhoNaTela327(panel, r.left, r.top) : { left: Utils.clamp(r.left, 0, Math.max(0, window.innerWidth - r.width)), top: Utils.clamp(r.top, 0, Math.max(0, window.innerHeight - r.height)) };
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
    this._panelPos = { ...(this._panelPos || {}), left, top };
  },

  closePanel() {
    if (!this._panelEl) return;
    this._panelEl.remove();
    this._panelEl = null;
  },

  /** Redesenha a lista inteira (chamado sempre que algo muda — push/undo/
   *  redo/jumpTo, ver _afterChange) — reconstrói o innerHTML por inteiro,
   *  então cabeçalho arrastável e alças de redimensionar são reanexados no
   *  final (mesmo padrão do painel de camadas em mapview.js). */
  _renderPanel() {
    const panel = this._panelEl;
    if (!panel) return;
    const timeline = this.getTimeline();
    const currentIdx = this._undo.length - 1; // último aplicado = "agora" (-1 se nada aplicado ainda)
    panel.innerHTML = `
      <div class="map-panel-clip">
        <div class="map-panel-head"><b>🕐 Histórico</b><button type="button" class="icon-btn sm map-panel-close" id="hp-close" title="Fechar">✕</button></div>
        <div class="history-panel-list" id="hp-list">
          ${timeline.length ? timeline.map((t, i) => `
            <div class="history-panel-item ${t.applied ? '' : 'future'} ${i === currentIdx ? 'current' : ''}" data-id="${t.id}" title="${Utils.escapeHtml(t.label)}">
              <span class="history-panel-item-n">${i + 1}</span>
              <span class="history-panel-item-label">${Utils.escapeHtml(t.label)}</span>
            </div>
          `).join('') : '<p class="history-panel-empty">Nenhuma ação ainda.</p>'}
        </div>
        <div class="history-panel-toolbar">
          <button type="button" class="map-layers-tbtn" id="hp-undo" title="Desfazer (Ctrl+Z)" ${this.canUndo() ? '' : 'disabled'}>↶</button>
          <button type="button" class="map-layers-tbtn" id="hp-redo" title="Refazer (Ctrl+Y)" ${this.canRedo() ? '' : 'disabled'}>↷</button>
        </div>
      </div>
    `;
    panel.querySelector('#hp-close').onclick = () => this.closePanel();
    panel.querySelector('#hp-undo').onclick = () => this.undo();
    panel.querySelector('#hp-redo').onclick = () => this.redo();
    // Clique num item: aplica em sequência até ali (ver jumpTo — é uma
    // pilha, não dá pra "pular" sem passar pelos intermediários).
    panel.querySelectorAll('.history-panel-item').forEach((row) => {
      row.addEventListener('click', () => this.jumpTo(Number(row.dataset.id)));
    });
    // Rola pra mostrar sempre o "agora" (fronteira entre aplicado/futuro).
    const list = panel.querySelector('#hp-list');
    const marco = panel.querySelector('.history-panel-item.future') || panel.querySelector('.history-panel-item:last-child');
    if (list && marco) marco.scrollIntoView({ block: 'nearest' });
    this._makeHistoryPanelDraggable(panel);
    this._makeHistoryPanelResizable(panel);
  },

  _makeHistoryPanelDraggable(panel) {
    const head = panel.querySelector('.map-panel-head');
    if (!head) return;
    let dragging = false, startX = 0, startY = 0, startLeft = 0, startTop = 0, startWidth = 0, foW = window.innerWidth, foH = window.innerHeight;
    head.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.map-panel-close, button')) return;
      const r = panel.getBoundingClientRect();
      const fo = Utils.fixedOrigin(panel);   // [01/10/2026] CORRIGIDO (44ª rodada) — salto no Workspace, ver Utils.fixedOrigin
      foW = fo.w; foH = fo.h;
      startLeft = r.left - fo.x; startTop = r.top - fo.y; startWidth = r.width;
      startX = e.clientX; startY = e.clientY;
      dragging = true;
      head.setPointerCapture(e.pointerId);
      e.preventDefault();
      // Começar a arrastar também conta como "selecionar" este painel —
      // ver Utils.bringToFront (pedido do usuário).
      Utils.bringToFront(panel);
    });
    head.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      // Limite ESQUERDO permissivo (pode ir além da borda esquerda da
      // tela, deixando só uma faixa de 60px visível) — mesmo padrão já
      // usado nos painéis de mapview.js (_makePanelDraggable). Antes o
      // limite era travado em 0, impedindo arrastar a janela do Histórico
      // além da borda esquerda (bug relatado pelo usuário).
      const left = Utils.clamp(startLeft + (e.clientX - startX), -startWidth + 60, foW - 60);
      const top = Utils.clamp(startTop + (e.clientY - startY), 0, foH - 44);
      panel.style.left = left + 'px';
      panel.style.top = top + 'px';
      // Lembra a posição pra reaplicar da próxima vez que o painel for
      // reaberto (ver openPanel/_panelPos acima).
      this._panelPos = { ...(this._panelPos || {}), left, top };
    });
    const stop = (e) => { dragging = false; try { head.releasePointerCapture(e.pointerId); } catch { /* já liberado */ } };
    head.addEventListener('pointerup', stop);
    head.addEventListener('pointercancel', stop);
  },

  /** 8 alças (bordas + cantos), mesmo padrão do painel de camadas
   *  (mapview.js _makePanelResizable) — reaproveita as mesmas classes CSS
   *  (.map-panel-resize-handle, com o ícone de 3 quadrados na diagonal). */
  _makeHistoryPanelResizable(panel) {
    const minWidth = 240, minHeight = 200, maxWidth = 560, maxHeight = 680;
    panel.querySelectorAll('.map-panel-resize-handle').forEach((h) => h.remove());
    const DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    let resizing = false, dir = null, startX = 0, startY = 0, startW = 0, startH = 0, startLeft = 0, startTop = 0;
    const onMove = (e) => {
      if (!resizing) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      let w = startW, h = startH, left = startLeft, top = startTop;
      if (dir.includes('e')) w = Utils.clamp(startW + dx, minWidth, maxWidth);
      if (dir.includes('s')) h = Utils.clamp(startH + dy, minHeight, maxHeight);
      if (dir.includes('w')) { w = Utils.clamp(startW - dx, minWidth, maxWidth); left = startLeft + (startW - w); }
      if (dir.includes('n')) { h = Utils.clamp(startH - dy, minHeight, maxHeight); top = startTop + (startH - h); }
      panel.style.width = w + 'px'; panel.style.height = h + 'px';
      panel.style.left = left + 'px'; panel.style.top = top + 'px';
      // Redimensionar por uma borda/canto de CIMA ou ESQUERDA também desloca
      // left/top (pra manter o lado oposto fixo) — só a posição resultante é
      // lembrada (ver openPanel/_panelPos acima); tamanho não faz parte do
      // pedido do usuário, continua voltando ao padrão a cada abertura.
      this._panelPos = { left, top };
    };
    const onUp = (e, handle) => { resizing = false; dir = null; try { handle.releasePointerCapture(e.pointerId); } catch { /* já liberado */ } };
    DIRS.forEach((d) => {
      const handle = document.createElement('div');
      handle.className = `map-panel-resize-handle dir-${d}`;
      handle.title = 'Arraste para redimensionar';
      handle.addEventListener('pointerdown', (e) => {
        const r = panel.getBoundingClientRect();
        const fo = Utils.fixedOrigin(panel);   // [44ª] ver Utils.fixedOrigin
        startW = r.width; startH = r.height; startLeft = r.left - fo.x; startTop = r.top - fo.y;
        panel.style.left = startLeft + 'px'; panel.style.top = startTop + 'px';
        panel.style.width = startW + 'px'; panel.style.height = startH + 'px';
        startX = e.clientX; startY = e.clientY;
        resizing = true; dir = d;
        handle.setPointerCapture(e.pointerId);
        e.preventDefault(); e.stopPropagation();
      });
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', (e) => onUp(e, handle));
      handle.addEventListener('pointercancel', (e) => onUp(e, handle));
      // As alças de borda (dir-e/dir-w) ficam por CIMA (z-index) de uma
      // faixa de ~10px nas bordas esquerda/direita do painel — cobrindo boa
      // parte da altura de #hp-list, que não tem margem lateral própria.
      // Isso não afeta o arrasto (pointerdown/move/up, tratados acima), mas
      // SEM isto o scroll do mouse parava de funcionar sempre que o cursor
      // caía nessa faixa — a roda do mouse "vira" um evento na alça, que
      // não é ancestral da lista, então o navegador não sabe que precisa
      // rolar ela. Repassa a rolagem manualmente pro primeiro elemento
      // rolável de verdade (scrollHeight > clientHeight) dentro do painel.
      handle.addEventListener('wheel', (e) => {
        const scrollable = [...panel.querySelectorAll('*')].find((el) => {
          const cs = getComputedStyle(el);
          return (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight;
        });
        if (!scrollable) return;
        scrollable.scrollTop += e.deltaY;
        e.preventDefault();
      }, { passive: false });
      panel.appendChild(handle);
    });
  },
};

window.History = History;
