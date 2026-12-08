/* js/core/PainelHistorico.js — [235ª] Desfazer/Refazer (Ctrl+Z / Ctrl+Y) de QUALQUER alteração feita nas janelas de propriedades.
 *
 * Pedido: "as alterações de propriedades de qualquer objeto devem entrar na sistemática do ctrl+z e ctrl+y (por exemplo, o comprimento da
 * Medida não entrou)". Antes, só algumas ações (excluir, reeditar com o gizmo...) empilhavam no Histórico; os campos gravavam direto no mapa.
 *
 * Como funciona (sem mexer em cada campo de cada painel):
 *  - Ao entrar num painel com `data-panel-type` + `data-entity-id` (focusin / pointerdown), tira uma FOTO (JSON) da entidade.
 *  - Ao confirmar um campo (evento `change`, ou clique num botão/caixa), compara a entidade com a foto; se mudou, empilha UM passo
 *    no Histórico com a foto de antes e a de depois e passa a usar a de depois como nova base.
 *  - Desfazer/refazer restaura a entidade NO LUGAR (mesmo objeto JS: o painel aberto continua apontando para ela), grava o mapa,
 *    redesenha o 2D, reconstrói só aquele objeto no 3D (ou a cena, para paredes/portas/janelas) e atualiza o painel aberto.
 *  - Objeto com o gizmo ativo (reedição: o objeto sai do mapa e vive no rascunho): o campo confirmado conclui a reedição (isso empilha
 *    "Reeditar …" com antes/depois) e reabre o gizmo no mesmo objeto. Antes de qualquer Ctrl+Z, um gizmo com mudanças pendentes é
 *    concluído (vira um passo); sem mudanças, é concluído sem deixar passo vazio.
 */
(function () {
  'use strict';
  const LISTA = { object: 'objects', wall: 'walls', medida2d: 'medidas2d', porta: 'portas', janela: 'janelas', txt: 'textos' };
  const ROTULO = { object: 'objeto', wall: 'parede', medida2d: 'medida', porta: 'porta', janela: 'janela', txt: 'texto' };
  const IGNORAR = { especModificadoEm: 1, atualizadoEm: 1, modificadoEm: 1, _sinc: 1 };
  const json = (o) => JSON.stringify(o, (k, v) => (IGNORAR[k] ? undefined : v));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  const PH = {
    ativo: true,
    passos: 0,   /* contador (diagnóstico/testes) */

    ctxDe(panel) {
      if (panel && panel._ctxHist) return panel._ctxHist;
      const V = window.View3D;
      if (V && V._container && V._container.contains(panel)) return V;
      return window.MapView;
    },
    painelDe(el) {
      const p = el && el.closest && el.closest('[data-panel-type][data-entity-id]');
      return p && LISTA[p.dataset.panelType] ? p : null;
    },
    lista(map, tipo) { return (map && map[LISTA[tipo]]) || []; },
    emReedit(ctx, id) { const d = ctx && ctx._formaDraft; return !!(d && d.reedit && String(d.reedit.id) === String(id)); },
    /** Estado "efetivo" do objeto em reedição (objeto do painel + rascunho do gizmo). */
    jsonReedit(ctx) {
      const d = ctx._formaDraft, r = d.reedit;
      return json({ o: r.ref || r.orig, v: r.vivoEdicao || null, x: d.x, y: d.y, l: d.largura, p: d.profundidade, a: d.angulo || 0, h: d.stamp && d.stamp.altura, c: d.stamp && d.stamp.cor, n: d.stamp && d.stamp.lados, t: d.texto3d || null });
    },
    entidade(ctx, tipo, id) { return this.lista(ctx && ctx._map, tipo).find((x) => String(x.id) === String(id)) || null; },

    capturar(panel) {
      if (!this.ativo || !panel) return;
      const ctx = this.ctxDe(panel); if (!ctx || !ctx._map) return;
      const tipo = panel.dataset.panelType, id = panel.dataset.entityId, mapId = ctx._map.id;
      const f = panel._ph;
      if (f && f.tipo === tipo && f.id === id && f.mapId === mapId && f.ctx === ctx) return;
      if (tipo === 'object' && this.emReedit(ctx, id)) { panel._ph = { tipo, id, mapId, ctx, reedit: true, antes: this.jsonReedit(ctx) }; return; }
      const e = this.entidade(ctx, tipo, id); if (!e) { panel._ph = null; return; }
      panel._ph = { tipo, id, mapId, ctx, antes: json(e), snap: clone(e) };
    },

    agendar(panel, ms) {
      if (!panel || !panel._ph) return;
      clearTimeout(panel._phT);
      panel._phT = setTimeout(() => { this.confirmar(panel).catch((e) => console.warn('[PainelHistorico]', e)); }, ms);
    },

    async confirmar(panel) {
      const f = panel && panel._ph; if (!f || !this.ativo) return false;
      const ctx = f.ctx; if (!ctx || !ctx._map || ctx._map.id !== f.mapId) { panel._ph = null; return false; }
      if (f.tipo === 'object' && this.emReedit(ctx, f.id)) {
        const agora = this.jsonReedit(ctx);
        if (!f.reedit) { f.reedit = true; f.antes = agora; return false; }
        if (agora === f.antes) return false;
        await ctx._finalizeFormaDraft();   /* empilha "Reeditar …" com antes/depois */
        this.passos++;
        const o = this.entidade(ctx, f.tipo, f.id);
        if (o && !ctx._formaDraft && typeof ctx._startFormaReedit === 'function') { try { ctx._startFormaReedit(o); ctx._redrawDirty = true; } catch (e) { /* ignora */ } }
        f.antes = this.emReedit(ctx, f.id) ? this.jsonReedit(ctx) : (o ? json(o) : null);
        if (!this.emReedit(ctx, f.id) && o) { f.reedit = false; f.snap = clone(o); }
        return true;
      }
      const e = this.entidade(ctx, f.tipo, f.id); if (!e) return false;
      const agora = json(e);
      if (f.reedit) { f.reedit = false; f.antes = agora; f.snap = clone(e); return false; }   /* saiu da reedição: nova base */
      if (agora === f.antes) return false;
      const antes = f.snap, depois = clone(e), tipo = f.tipo, id = f.id, mapId = f.mapId;
      f.antes = agora; f.snap = depois;
      this.passos++;
      const nome = e.nome || e.label || e.content || '';
      if (window.History) History.push({
        label: `alterar ${ROTULO[tipo]}${nome ? ' "' + String(nome).slice(0, 24) + '"' : ''} (propriedades)`,
        undo: () => this.aplicar(ctx, mapId, tipo, id, antes),
        redo: () => this.aplicar(ctx, mapId, tipo, id, depois),
      });
      return true;
    },

    /** Restaura a entidade `snap` no lugar (mesmo objeto JS) e atualiza 2D/3D/painel. */
    async aplicar(ctx0, mapId, tipo, id, snap) {
      let ctx = null;
      for (const c of [ctx0, window.MapView, window.View3D]) if (c && c._map && c._map.id === mapId) { ctx = c; break; }
      if (!ctx) {   /* mapa fechado: grava direto no banco */
        const m = await DB.getMap(mapId); if (!m) return;
        const arr = m[LISTA[tipo]] = m[LISTA[tipo]] || [], i = arr.findIndex((x) => String(x.id) === String(id));
        if (i >= 0) arr[i] = clone(snap); else arr.push(clone(snap));
        await DB.saveMap(m); return;
      }
      const map = ctx._map, arr = map[LISTA[tipo]] = map[LISTA[tipo]] || [];
      let e = arr.find((x) => String(x.id) === String(id));
      if (e) { Object.keys(e).forEach((k) => { delete e[k]; }); Object.assign(e, clone(snap)); }
      else { e = clone(snap); arr.push(e); }
      try { Mapping.recalcBounds(map); } catch (err) { /* ignora */ }
      if (typeof ctx._saveMap === 'function') await ctx._saveMap('desfazer/refazer propriedades'); else await DB.saveMap(map);
      ctx._redrawDirty = true;
      if (window.MapView && MapView !== ctx && MapView._map === map) MapView._redrawDirty = true;
      /* 3D: objeto → só ele; o resto → a cena */
      const V = window.View3D;
      const motores = [];
      if (ctx._engine) motores.push(ctx);
      if (V && V !== ctx && V._engine && V._map && V._map.id === mapId) motores.push(V);
      motores.forEach((v) => {
        try {
          if (tipo === 'object') {
            const o3 = (v._map.objects || []).find((x) => String(x.id) === String(id));
            if (o3 && o3 !== e) { Object.keys(o3).forEach((k) => { delete o3[k]; }); Object.assign(o3, clone(snap)); }
            if (o3) v._engine.rebuildObjectIncremental(o3);
          } else if (typeof v._rebuildScene === 'function') v._rebuildScene();
        } catch (err) { console.warn('[PainelHistorico] 3D:', err); }
      });
      if (window.MapView && MapView !== ctx && typeof MapView._agendarSync3D === 'function') { try { MapView._agendarSync3D(); } catch (err) { /* ignora */ } }
      this.atualizarPainel(ctx, tipo, e);
    },

    /** Painel aberto mostrando esta entidade → recarrega os campos (sem mudar de lugar). */
    atualizarPainel(ctx, tipo, e) {
      const visivel = (p) => p && p.isConnected && p.style.display !== 'none' && String(p.dataset.entityId) === String(e.id);
      try {
        if (tipo === 'wall' && visivel(ctx._wallPanelEl) && ctx._wallPanelApi) { ctx._wallPanelApi.refresh(e); this._rebase(ctx._wallPanelEl); return; }
        if (tipo === 'porta' && visivel(ctx._doorPanelEl) && ctx._doorPanelApi) { ctx._doorPanelApi.refresh(e); this._rebase(ctx._doorPanelEl); return; }
        if (tipo === 'janela' && visivel(ctx._windowPanelEl) && ctx._windowPanelApi) { ctx._windowPanelApi.refresh(e); this._rebase(ctx._windowPanelEl); return; }
        if (tipo === 'txt' && visivel(ctx._textPanelEl) && ctx._textPanelApi) { ctx._textPanelApi.refresh(e); this._rebase(ctx._textPanelEl); return; }
        const p = ctx._panelEl;
        if (!visivel(p) || p.dataset.panelType !== tipo) return;
        const top = p.scrollTop, st = { left: p.style.left, top: p.style.top, width: p.style.width, dragged: p.classList.contains('dragged') };
        let r = null;
        if (tipo === 'medida2d' && ctx._openMedidaPanel) r = ctx._openMedidaPanel(e);
        else if (tipo === 'object' && ctx._openObjectPanel) r = ctx._openObjectPanel(e, ctx._engine ? { modoVer3D: true } : undefined);
        Promise.resolve(r).then(() => {
          const n = ctx._panelEl; if (!n) return;
          if (n !== p && st.dragged) { n.classList.add('dragged'); n.style.left = st.left; n.style.top = st.top; if (st.width) n.style.width = st.width; }
          n.scrollTop = top; this._rebase(n);
        }).catch(() => {});
      } catch (err) { console.warn('[PainelHistorico] painel:', err); }
    },
    _rebase(panel) { if (panel) { panel._ph = null; this.capturar(panel); } },

    /** [361ª] Pedido: "As entradas do histórico devem ser sequenciais, sem pular etapas." Uma mudança feita num campo de uma janela de
     *  propriedades só virava passo no `change` + 350 ms (ou nunca, se o campo não perdesse o foco). Se outra ação (excluir, mover, colar…)
     *  empilhasse antes, a ordem invertia. Agora, ao sair da janela (clique ou tecla fora dela), antes de desfazer/refazer e antes das
     *  exclusões, as mudanças pendentes de toda janela aberta viram passo NA HORA. */
    concluirPendentes(exceto) {
      if (!this.ativo || this._concluindo) return; this._concluindo = true;
      try {
        document.querySelectorAll('[data-panel-type][data-entity-id]').forEach((p) => {
          if (p === exceto || !p._ph || !p.isConnected || p._ph.reedit) return;
          clearTimeout(p._phT); this.confirmar(p).catch(() => {});
        });
      } finally { this._concluindo = false; }
    },

    /** Antes de desfazer/refazer: um gizmo de reedição pendente vira passo (ou some sem passo, se nada mudou). */
    async concluirRascunho() {
      const MV = window.MapView, d = MV && MV._formaDraft;
      if (!d || !d.reedit || !MV._map || !window.History) return;
      const r = d.reedit, id = r.id, orig = r.orig, n0 = History._undo.length;
      const K = ['x', 'y', 'largura', 'profundidade', 'angulo', 'altura', 'cor', 'lados', 'raio', 'texto3d'].concat(Object.keys(r.vivoEdicao || {}));
      await MV._finalizeFormaDraft();
      const o = (MV._map.objects || []).find((x) => String(x.id) === String(id));
      const igual = (a, b) => (typeof a === 'number' && typeof b === 'number') ? Math.abs(a - b) < 1e-9 : json(a) === json(b);
      if (o && History._undo.length === n0 + 1 && K.every((k) => igual(o[k], orig[k]))) { History._undo.pop(); History._notify && History._notify(); }
    },

    instalar() {
      if (this._instalado || !window.History) return;
      this._instalado = true;
      const H = window.History, u = H.undo.bind(H), r = H.redo.bind(H);
      H.undo = async (o) => { try { PH.concluirPendentes(); await PH.concluirRascunho(); } catch (e) { console.warn('[PainelHistorico]', e); } return u(o); };
      H.redo = async (o) => { try { PH.concluirPendentes(); await PH.concluirRascunho(); } catch (e) { console.warn('[PainelHistorico]', e); } return r(o); };
      document.addEventListener('focusin', (e) => { const p = PH.painelDe(e.target); if (p) PH.capturar(p); }, true);
      document.addEventListener('pointerdown', (e) => { const p = PH.painelDe(e.target); try { PH.concluirPendentes(p); } catch (er) { /* ignora */ } if (p) PH.capturar(p); }, true);   /* [361ª] clicou fora: o pendente das outras janelas vira passo já */
      document.addEventListener('keydown', (e) => { if (e.repeat) return; const k = e.key || ''; if (k === 'Delete' || k === 'Backspace' || ((e.ctrlKey || e.metaKey) && /^[zyxvc]$/i.test(k))) { try { PH.concluirPendentes(PH.painelDe(e.target)); } catch (er) { /* ignora */ } } }, true);   /* [361ª] */
      document.addEventListener('change', (e) => { const p = PH.painelDe(e.target); if (p) { PH.capturar(p); PH.agendar(p, 350); } }, true);
      document.addEventListener('click', (e) => {
        const p = PH.painelDe(e.target); if (!p) return;
        if (e.target.closest('.map-panel-close')) { PH.confirmar(p).catch(() => {}); return; }
        if (e.target.closest('button, [role="button"], input[type="checkbox"], input[type="radio"], .btn')) PH.agendar(p, 450);
      }, true);
    },
  };
  window.PainelHistorico = PH;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => PH.instalar());
  else PH.instalar();
})();
