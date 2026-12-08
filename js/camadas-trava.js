/* =====================================================================================================================
 * js/camadas-trava.js — [224ª] CAMADA BLOQUEADA NÃO ACEITA NENHUMA ALTERAÇÃO (window.CamadasTrava).
 *
 * Pedido: "Ao marcar a opção 'Bloqueada' das propriedades da camada, ainda é possível modificar a camada. Se a camada estiver bloqueada,
 * não deve aceitar quaisquer alterações."
 * Antes só alguns caminhos do 2D checavam o cadeado (arrastar, apagar com Delete, editar forma/texto…); a janela de propriedades, o
 * 3D (arrastar, excluir, painel), o desfazer de ações antigas e várias ferramentas gravavam direto. Agora há uma guarda ÚNICA na porta
 * de gravação (DB.saveMap): ao travar uma camada tira-se uma "foto" (JSON) de cada elemento dela; em toda gravação, qualquer elemento
 * dessa camada que tenha mudado, sumido ou saído da camada volta ao estado da foto — no próprio objeto em memória (mesma referência,
 * o 2D/3D redesenham já certos) — e um aviso curto explica. Elementos novos que aparecem numa camada bloqueada também são retirados.
 * Importação/backup (saveMap com `immediate`) refaz a foto em vez de reverter. A foto é por mapa, em memória.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const COLS = ['objects', 'walls', 'portas', 'janelas', 'textos', 'points', 'medidas2d', 'tracos2d'];
  const fotos = new Map();   // mapId -> { layers:Set, el: Map('col|id' -> json) }

  const travadas = (m) => new Set((m && m.layers || []).filter((l) => l && l.bloqueada).map((l) => l.id));
  const chave = (c, el) => c + '|' + el.id;
  /* campos com "_" na frente são caches/estado de execução (ex.: _elevAuto) — ficam fora da comparação */
  const sem_ = (k, v) => (k && k.charCodeAt(0) === 95 ? undefined : v);
  const js = (e) => JSON.stringify(e, sem_);

  function fotografar(m) {
    const L = travadas(m); if (!L.size) { fotos.delete(m.id); return null; }
    const el = new Map();
    COLS.forEach((c) => (m[c] || []).forEach((e) => { if (e && e.id && L.has(e.layerId)) el.set(chave(c, e), { j: js(e), l: e.layerId }); }));
    const f = { layers: L, el }; fotos.set(m.id, f); return f;
  }

  function restaurarEm(alvo, json) { const v = JSON.parse(json); Object.keys(alvo).forEach((k) => { if (k.charCodeAt(0) !== 95) delete alvo[k]; }); Object.assign(alvo, v); }

  /** Camada destrancada para onde vai um elemento que tentou ENTRAR numa camada bloqueada (não se apaga nada do usuário). */
  function camadaLivre(m) {
    const ativa = window.MapView && MapView._map === m ? MapView._activeLayerId : null;
    const ls = (m.layers || []).filter((l) => !l.bloqueada);
    return (ls.find((l) => l.id === ativa) || ls[0] || {}).id || null;
  }

  /** Confere `m` contra a foto; devolve o nº de elementos revertidos. Atualiza a foto (camadas recém travadas/destravadas). */
  function guardar(m) {
    if (!m || !m.id) return 0;
    const L = travadas(m), f = fotos.get(m.id);
    if (!L.size) { fotos.delete(m.id); return 0; }
    if (!f) { fotografar(m); return 0; }
    let n = 0;
    const vistos = new Set();
    COLS.forEach((c) => {
      const arr = m[c]; if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const e = arr[i]; if (!e || !e.id) continue;
        const k = chave(c, e), rec = f.el.get(k);
        if (rec && L.has(rec.l)) { vistos.add(k); if (js(e) !== rec.j) { restaurarEm(e, rec.j); n++; } }
        else if (!rec && L.has(e.layerId) && f.layers.has(e.layerId)) { const lv = camadaLivre(m); if (lv) { e.layerId = lv; n++; } }
      }
    });
    f.el.forEach((rec, k) => {   // sumiu (apagado) — volta
      if (vistos.has(k) || !L.has(rec.l)) return;
      const c = k.slice(0, k.indexOf('|')); if (!Array.isArray(m[c])) m[c] = [];
      m[c].push(JSON.parse(rec.j)); n++;
    });
    if (L.size !== f.layers.size || [...L].some((id) => !f.layers.has(id)) || n) fotografar(m);
    return n;
  }

  let ultimoAviso = 0, timerRebuild = null;
  function avisar(m, n) {
    const t = Date.now();
    if (t - ultimoAviso > 1500) { ultimoAviso = t; try { Utils.toast('🔒 Camada bloqueada: ' + (n === 1 ? 'a alteração foi desfeita' : n + ' alterações foram desfeitas') + '. Desbloqueie a camada para editar.', { type: 'warn' }); } catch (e) { /* ignora */ } }
    try { if (window.MapView && MapView._map && MapView._map.id === m.id) { MapView._redrawDirty = true; MapView._needsRender = true; } } catch (e) { /* ignora */ }
    clearTimeout(timerRebuild);
    timerRebuild = setTimeout(() => { try { const V = window.View3D; if (V && V._engine && V._map && V._map.id === m.id && V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ } }, 120);
  }

  /** Elemento numa camada bloqueada? (usado pelo 3D antes de arrastar/excluir) */
  function bloqueado(m, el) { return !!(m && el && el.layerId && (m.layers || []).some((l) => l.id === el.layerId && l.bloqueada)); }

  const D = window.DB;
  if (D && D.saveMap && !D._travaGravar) {
    D._travaGravar = true;
    const s0 = D.saveMap, g0 = D.getMap;
    D.saveMap = function (mapObj, opts) {
      try {
        if (mapObj && mapObj.id) {
          if (opts && (opts.immediate || opts.preservarCarimbo)) fotografar(mapObj);
          else { const n = guardar(mapObj); if (n) avisar(mapObj, n); }
        }
      } catch (e) { console.warn('[CamadasTrava]', e); }
      return s0.apply(this, arguments);
    };
    if (g0) D.getMap = async function () { const m = await g0.apply(this, arguments); try { if (m && m.id && !fotos.has(m.id)) fotografar(m); } catch (e) { /* ignora */ } return m; };
  }
  /* Janela de propriedades de um elemento numa camada bloqueada: campos desabilitados + faixa explicativa (2D e 3D usam as mesmas). */
  function travarPainel(panel, el) {
    if (!panel || !el) return;
    panel.querySelectorAll('.cadeadoTrava-faixa').forEach((x) => x.remove());
    panel.querySelectorAll('[data-cadeado-trava]').forEach((x) => { x.disabled = false; x.removeAttribute('data-cadeado-trava'); });
    const m = window.MapView && MapView._map;
    if (!bloqueado(m, el)) return;
    panel.querySelectorAll('input, select, textarea, button').forEach((x) => {
      const t = (x.className || '') + ' ' + (x.dataset.act || '') + ' ' + (x.title || '');
      if (/fechar|close|minimiz|map-panel-x|✕/i.test(t) || /^[✕×]$/.test((x.textContent || '').trim())) return;
      if (x.closest('.bdoc314')) return;   /* [314ª] 📖 Documentação só lê — continua ativo com a camada bloqueada */
      if (!x.disabled) { x.disabled = true; x.setAttribute('data-cadeado-trava', '1'); }
    });
    const f = document.createElement('div'); f.className = 'cadeadoTrava-faixa';
    f.textContent = '🔒 Camada bloqueada — este elemento não pode ser alterado. Desbloqueie a camada em 🗂️ Camadas para editar.';
    const corpo = panel.querySelector('.map-panel-body, .opc-body, .card-body') || panel;
    corpo.insertBefore(f, corpo.firstChild);
  }
  function instalarPaineis() {
    const MV = window.MapView; if (!MV || MV._travaGravar) return; MV._travaGravar = true;
    const mapa = { _openObjectPanel: 'objects', _openWallPanel: 'walls', _openDoorPanel: 'portas', _openWindowPanel: 'janelas', _openTextPanel: 'textos', _openMedidaPanel: 'medidas2d' };
    Object.keys(mapa).forEach((nome) => {
      const f0 = MV[nome]; if (typeof f0 !== 'function') return;
      MV[nome] = function (el) {
        const r = f0.apply(this, arguments);
        const depois = () => { try { travarPainel(this._panelEl, el); } catch (e) { /* ignora */ } };
        if (r && typeof r.then === 'function') r.then(depois, () => {}); else depois();
        setTimeout(depois, 60);   // painéis que montam o corpo em seguida
        return r;
      };
    });
  }
  instalarPaineis();
  window.CamadasTrava = { guardar, fotografar, bloqueado, travarPainel, _fotos: fotos };
})();
