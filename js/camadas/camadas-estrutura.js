/* =====================================================================================================================
 * js/camadas/camadas-estrutura.js — [284ª rodada, 24/10/2026] JANELA "🗂️ Camadas": FOCO, COPIAR/COLAR ESTRUTURA, BLOQUEAR A ABA/PASTA
 * INTEIRA E "MOVER TUDO JUNTO".
 *
 * Pedidos:
 *  • "Ao se clicar em uma camada, pasta ou aba, ela deve assumir o foco de ação no app. O copiar e colar deve funcionar nelas, copiando toda
 *    a estrutura e objetos que têm nelas, assim como configurações aplicadas nelas." → clicar numa linha/aba da janela dá a ela o FOCO
 *    (contorno ciano); Ctrl+C copia a camada (ou a pasta/grupo/aba com tudo o que há dentro: sub-pastas, camadas, ordem, configurações e
 *    TODOS os elementos — paredes, objetos, textos, portas, janelas, medidas, traços…); Ctrl+V cola uma cópia (ids novos) logo abaixo da
 *    original — ou dentro da pasta/aba que estiver com o foco. Clicar no mapa devolve o foco à grade (Ctrl+C/V voltam a copiar objetos).
 *  • "Nas configurações da aba, deve ser possível bloquear a aba toda. Atualmente [...] está bloqueando apenas a camada mais acima." → nas
 *    configurações da aba/pasta/grupo há "🔒 Bloquear tudo": todas as camadas dentro ficam bloqueadas (cada uma guarda o seu estado próprio
 *    e volta a ele ao desbloquear); o "Bloqueada" de baixo é só da sub-camada que está sendo editada (o rótulo agora diz isso).
 *  • "deve ter algum jeito de poder mover todos os objetos que tem em uma aba ou pasta ao mesmo tempo [...] O clicar e arrastar não deve
 *    funcionar para elementos independentes e as setas e o clicar e arrastar devem servir para mover tudo [...] deve haver destaques para esta
 *    opção" → "✥ Mover tudo junto" nas configurações da aba/pasta: com ele ligado, arrastar QUALQUER elemento de lá (ferramenta Selecionar)
 *    move todos os elementos de todas as camadas dela; as setas também (com um elemento dela selecionado ou com ela no foco da janela). Na
 *    lista, a aba/pasta mostra ✥ e contorno laranja tracejado (e 🔒 quando bloqueada inteira).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView, T = window.LayerTree, GLS = window.GroupLayerSettings;
  if (!MV || !T) { console.warn('[Camadas 284] dependências ausentes'); return; }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty) => { try { Utils.toast(t, { type: ty || 'ok' }); } catch (e) { /* ignora */ } };
  const PREF = { walls: 'wall', points: 'pt', objects: 'obj', textos: 'txt', portas: 'porta', janelas: 'janela', medidas2d: 'med', tracos2d: 'traco', cabos: 'cabo' };
  const uid = (p) => (window.Utils && Utils.uid ? Utils.uid(p) : p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  const copia = (o) => JSON.parse(JSON.stringify(o));
  /** campos do mapa que são listas de elementos com layerId */
  const colecoes = (m) => Object.keys(m).filter((k) => Array.isArray(m[k]) && k !== 'layers' && k !== 'camadasNos' && m[k].some((e) => e && typeof e === 'object' && 'layerId' in e));
  /** nós descendentes (inclusive o próprio) */
  const nosDe = (m, id) => { const out = [], fila = [id]; while (fila.length) { const x = fila.shift(); const n = T.no(m, x); if (!n || out.includes(n)) continue; out.push(n); (m.camadasNos || []).forEach((c) => { if (c.pai === x) fila.push(c.id); }); } return out; };

  /* ═════════ BLOQUEIO DA ABA/PASTA INTEIRA ═════════ */
  function definirBloqueioNo(m, id, v) {
    const n = T.no(m, id); if (!n) return; n.bloqueada = !!v;
    T.aplicarBloqueio(m);   /* [313ª] o bloqueio herdado é refeito na árvore inteira (LayerTree.aplicarBloqueio), também quando a árvore muda */
  }
  /** nó com "mover tudo junto" mais próximo acima da camada (ou null) */
  /* [328ª] a própria CAMADA com "✥ Mover tudo junto" vem antes das abas/pastas acima dela (nó de mentira { id, nome, tipo: 'camada' }) */
  const noDaCamada = (l) => ({ id: l.id, nome: l.nome, tipo: 'camada', moverJunto: true, camada328: true });
  MV._moverJuntoNo = function (layerId) { const m = this._map, l = m && T.camada(m, layerId); if (!l) return null; if (l.moverJunto) return noDaCamada(l); return T.ancestrais(m, l.grupoPai).find((n) => n.moverJunto) || null; };
  /** referências (no formato do arraste da ferramenta Selecionar) de todos os elementos das camadas do nó */
  /* [354ª] gargalo do "Mover tudo junto": cada referência procurava o elemento com find() na lista inteira (n × n) — agora com o índice id → elemento */
  MV._moverJuntoRefs = function (no) { if (this._idxRapido279) return this._moverJuntoRefs0(no); this._idxRapido279 = new WeakMap(); try { return this._moverJuntoRefs0(no); } finally { this._idxRapido279 = null; } };
  MV._moverJuntoRefs0 = function (no) {
    const m = this._map, ids = new Set(T.camadasDe(m, no.id).map((l) => l.id)), out = [], chaves = [];
    const add = (kind, arr, comoMedida) => (m[arr] || []).forEach((e) => {
      if (!e || !ids.has(e.layerId)) return; if ((arr === 'portas' || arr === 'janelas') && e.parentWallId) return;   /* porta/janela presa vai com a parede */
      const r = comoMedida ? { kind: 'medida2d', id: e.id, ref: e, startX1: e.x1, startY1: e.y1, startX2: e.x2, startY2: e.y2 } : this._refForKindId(kind, e.id);
      if (r) out.push(r); chaves.push((arr === 'tracos2d' ? 'traco2d' : kind) + ':' + e.id);
    });
    add('wall', 'walls'); add('object', 'objects'); add('text', 'textos'); add('porta', 'portas'); add('janela', 'janelas'); add('medida2d', 'medidas2d'); add('traco2d', 'tracos2d', true);
    return { refs: out, chaves };
  };
  /** elemento (de qualquer tipo do hit-test) → layerId */
  MV._elDoHit = function (hit) {
    const m = this._map; if (!hit || !m) return null;
    const arr = { object: 'objects', wall: 'walls', text: 'textos', porta: 'portas', janela: 'janelas', medida2d: 'medidas2d', traco2d: 'tracos2d' }[hit.kind];
    return arr ? (m[arr] || []).find((e) => e.id === hit.id) || null : null;
  };
  /** chamado pela ferramenta Selecionar antes do arraste normal (mapview.js): elemento de uma aba/pasta com "mover tudo junto" → arrasta tudo */
  /** [307ª] aba/pasta com "mover tudo junto" em que se está trabalhando: a da camada ativa (ou da camada/pasta em foco na janela) */
  MV._moverJuntoAtivo = function () {
    const m = this._map; if (!m) return null;
    const sobe = (id) => { const n = id && T.no(m, id); if (!n) return null; return n.moverJunto ? n : (T.ancestrais(m, n.pai).find((a) => a.moverJunto) || null); };
    const f = this._camadasFoco;
    if (f && f.tipo === 'no') { const r = sobe(f.id); if (r) return r; }
    if (f && f.tipo === 'camada') { const r = this._moverJuntoNo(f.id); if (r) return r; }
    let des = false; try { des = !!(this._camadaDesativadaPelaAba && this._camadaDesativadaPelaAba()); } catch (er) { des = false; }
    if (this._activeLayerId && !des) { const r = this._moverJuntoNo(this._activeLayerId); if (r) return r; }
    /* [308ª] a aba/pasta MOSTRADA na janela Camadas (ou uma acima dela) com "mover tudo junto" também vale — a camada ativa pode ser de fora */
    if (this._layersPanelEl && this._layersPanelEl.isConnected && this._camadasEscopoAtual) { const r = sobe(this._camadasEscopoAtual()); if (r) return r; }
    /* [313ª] a faixa "✥ Mover tudo junto ligado…" (js/mover-tudo-junto.js) vale para o mapa todo: com a opção ligada em alguma aba/pasta,
       arrastar na grade move tudo dela mesmo que a camada ativa seja de fora e a janela Camadas esteja fechada (antes não fazia nada) */
    { const c = (m.layers || []).find((l) => l && l.moverJunto); if (c && !(m.camadasNos || []).some((n) => n && n.moverJunto)) return noDaCamada(c); }   /* [328ª] */
    return (m.camadasNos || []).find((n) => n && n.moverJunto) || null;
  };
  /** [308ª] algum elemento da camada está numa aba/pasta com "mover tudo junto"? (então ele não é editado sozinho: vértices, pontas, gizmo…) */
  MV._moverJuntoTravado = function (layerId) { try { return !!this._moverJuntoNo(layerId); } catch (e) { return false; } };
  /* [307ª] pedido verbatim: "ao marcar a opção 'Mover tudo junto', não apenas as setas devem funcionar para mover todos os objetos de todas as
   * camadas da aba ou pasta em que teve esta opção marcada, mas sim o clicar e arrastar. O clicar e arrastar deve ficar restrito a mover tudo
   * [...] Dependendo de onde se clica, acaba não funcionando, tendo que clicar em algum objeto que funcione a seleção para ativar tudo e, então,
   * conseguir mover tudo. O retângulo de seleção fica com formato desconfigurado. Todos os objetos devem se mover juntos, não devem ser
   * editados, nem mover um e não os outros." — com a camada ativa (ou a camada/pasta em foco) dentro de uma aba/pasta com "mover tudo junto",
   * QUALQUER clique e arraste da ferramenta Selecionar (num elemento, no vazio, numa ponta de parede, num poste…) move todos os elementos de
   * todas as camadas dela; não começa retângulo de seleção nem edita um elemento só. O clique já marca tudo (o clique solto que vem depois não
   * troca a seleção por um elemento só). */
  /* [308ª] pedido verbatim: "ao marcar 'Mover tudo junto', ainda não está funcionando o clicar e arrastar na grade. A edição ainda está
   * funcionando durante a ativação do 'Mover tudo junto', pois está dando para reposicionar os vértices dos pisos, não deveria ser assim. Ao
   * ativar o 'Mover tudo junto', o clicar e arrastar na grade inteira deve funcionar exclusivamente para mover tudo." — agora o arraste é
   * pego na FASE DE CAPTURA da janela (listener lá embaixo), antes de qualquer outro: o 🧭 Modo Navegação (que fazia o arraste na grade só
   * deslocar a vista), as alças dos vértices do Piso (js/piso-custom-edit.js, captura no document), os postes do corrimão, as pontas de
   * parede e o gizmo. Vale com qualquer ferramenta; o botão do meio continua deslocando a vista e a roda continua dando zoom. */
  MV._moverJuntoInicio = function (sx, sy, e, canvas) {
    let hit = null;
    if (this._ptool === 'select' || this._navMode || !this._ptool) { try { hit = this._hitTestDrawable(sx, sy, 16, false); } catch (er) { hit = null; } }
    let no = null;
    if (hit && hit.kind !== 'point') { const el = this._elDoHit(hit); no = el && this._moverJuntoNo(el.layerId); }
    if (!no) no = this._moverJuntoAtivo();
    if (!no) return false;
    if (T.camadasDe(this._map, no.id).some((l) => l.bloqueada)) { toast('🔒 Há camadas bloqueadas em "' + no.nome + '" — desbloqueie para mover tudo junto.', 'warn'); e.stopImmediatePropagation(); this._suppressNextClick = true; return true; }
    const { refs, chaves } = this._moverJuntoRefs(no); if (!refs.length) return false;
    try { if (this._formaDraft && this._finalizeFormaDraft) this._finalizeFormaDraft(); } catch (er) { /* ignora */ }   /* nenhum gizmo de um objeto só */
    this._selectionRegions = []; this._selBase304 = null; this._toolSelection = new Set(chaves); try { this._updateToolCtx(); } catch (er) { /* ignora */ }
    this._moveSelDrag = { startWorld: this._renderer.screenToWorld(sx, sy), items: refs, selAoSoltar: chaves, moverJunto284: no.id };
    this._moveSelDragMoved = false; this._dragStartScreen = { x: sx, y: sy }; this._suppressNextClick = true;
    try { canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ }
    this._redrawDirty = true; e.preventDefault(); e.stopImmediatePropagation(); return true;
  };
  /* [308ª] captura na janela: o primeiro a ver o pointerdown do canvas do mapa 2D */
  window.addEventListener('pointerdown', (e) => {
    try {
      const mv = MV, R = mv._renderer, cv = R && R.canvas, m = mv._map;
      if (e.button !== 0 || e.isPrimary === false || !cv || e.target !== cv || !m || !mv._container || !mv._container.contains(cv)) return;
      if (!(m.camadasNos || []).some((n) => n && n.moverJunto) && !(m.layers || []).some((l) => l && l.moverJunto)) return;   /* nenhuma aba/pasta/camada com a opção: custo zero ([328ª] camada também) */
      if (mv._photoPlacementId || mv._itemPlacementId || mv._fotoPinRotDefining || mv._mapDragRotateAtivo || mv._mapPositionPickerActive) return;
      if ((window.RailingDraw && RailingDraw.sessao && RailingDraw.sessao.ativa) || (window.CableTrayDraw && CableTrayDraw.ativo2D && CableTrayDraw.ativo2D())) return;
      const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * (cv.width / r.width), sy = (e.clientY - r.top) * (cv.height / r.height);
      if (mv._moverJuntoInicio(sx, sy, e, cv) && e.pointerType === 'touch') {
        /* [309ª] o 1º dedo entra na lista de toques do deslocar/zoom do mapa (_attachPanZoom) — sem começar a deslocar a vista — e o estado
           de antes do arraste fica guardado para desfazer se um 2º dedo chegar */
        try { if (mv._toquesPan309) mv._toquesPan309.set(e.pointerId, { x: e.clientX, y: e.clientY }); } catch (er) { /* ignora */ }
        try { const lst = []; ((mv._moveSelDrag && mv._moveSelDrag.selAoSoltar) || []).forEach((k) => { const i = k.indexOf(':'), el = mv._elDoHit({ kind: k.slice(0, i) === 'traco2d' ? 'traco2d' : k.slice(0, i), id: k.slice(i + 1) }); if (el) lst.push([el, JSON.stringify(el)]); }); mv._mj309Snap = lst; } catch (er) { mv._mj309Snap = null; }
      }
    } catch (er) { console.warn('[308ª] mover tudo junto', er); }
  }, true);
  /* [309ª] pedido verbatim: "Sobre a limitação da pinça de dois dedos, deve funcionar para dar zoom. Quando for apenas um dedo, então será o
   * mover." — o 2º dedo cancela o "mover tudo" que o 1º começou (tudo volta para onde estava, sem histórico) e segue para o zoom de pinça
   * de sempre (_attachPanZoom, que já tem o 1º dedo na lista). */
  window.addEventListener('pointerdown', (e) => {
    try {
      const mv = MV, R = mv._renderer, cv = R && R.canvas, d = mv._moveSelDrag;
      if (e.pointerType !== 'touch' || e.isPrimary !== false || !cv || e.target !== cv || !d || !d.moverJunto284) return;
      (mv._mj309Snap || []).forEach(([el, js]) => { const o = JSON.parse(js); Object.keys(el).forEach((k) => { if (!(k in o)) delete el[k]; }); Object.assign(el, o); });
      const objs = (mv._mj309Snap || []).map(([el]) => el).filter((el) => (mv._map.objects || []).includes(el));
      mv._mj309Snap = null; mv._moveSelDrag = null; mv._moveSelDragMoved = false; mv._suppressNextClick = true; mv._redrawDirty = true;
      try { mv._updateToolCtx && mv._updateToolCtx(); } catch (er) { /* ignora */ }
      try { if (objs.length && mv._sync3DLive) mv._sync3DLive(objs); } catch (er) { /* ignora */ }
    } catch (er) { console.warn('[309ª] pinça com mover tudo junto', er); }
  }, true);
  /* setas: com um elemento selecionado de uma aba/pasta "mover tudo junto" (ou ela no foco da janela), seleciona tudo dela e move junto */
  const seta0 = MV._arrowKeyMoveSelected;
  if (typeof seta0 === 'function') MV._arrowKeyMoveSelected = function (key) {
    try {
      const m = this._map; let no = null;
      const f = this._camadasFoco; if (f && f.tipo === 'no') { const n = T.no(m, f.id); no = n && (n.moverJunto ? n : T.ancestrais(m, n.pai).find((a) => a.moverJunto)) || null; }
      if (!no && f && f.tipo === 'camada') no = this._moverJuntoNo(f.id);
      if (!no && this._toolSelection && this._toolSelection.size) { for (const k of this._toolSelection) { const i = k.indexOf(':'), el = this._elDoHit({ kind: k.slice(0, i), id: k.slice(i + 1) }); const n2 = el && this._moverJuntoNo(el.layerId); if (n2) { no = n2; break; } } }
      if (!no && this._selectedObjectId) { const o = (m.objects || []).find((q) => q.id === this._selectedObjectId); no = o ? this._moverJuntoNo(o.layerId) : null; }
      if (no) { if (T.camadasDe(m, no.id).some((l) => l.bloqueada)) { toast('🔒 Há camadas bloqueadas em "' + no.nome + '".', 'warn'); return true; } const { chaves } = this._moverJuntoRefs(no); this._toolSelection = new Set(chaves); }
    } catch (e) { /* ignora */ }
    return seta0.apply(this, arguments);
  };

  /* ═════════ FOCO NA JANELA CAMADAS + COPIAR/COLAR ═════════ */
  document.addEventListener('pointerdown', (e) => {
    const p = MV._layersPanelEl, t = e.target;
    if (p && p.contains(t)) {
      const ab = t.closest('[data-aba]'), no = t.closest('[data-no]'), cam = t.closest('[data-sub]') || t.closest('[data-id]');
      if (ab && ab.dataset.aba) MV._camadasFoco = { tipo: 'no', id: ab.dataset.aba };
      else if (ab) MV._camadasFoco = { tipo: 'todas', id: '' };   /* [367ª] "deve ser possível copiar a aba Todas": a aba Todas também recebe o foco (Ctrl+C copia o mapa inteiro de camadas) */
      else if (cam && T.camada(MV._map, cam.dataset.sub || cam.dataset.id)) MV._camadasFoco = { tipo: 'camada', id: cam.dataset.sub || cam.dataset.id };
      else if (no) MV._camadasFoco = { tipo: 'no', id: no.dataset.no };
      /* [337ª] "Clicar entre as camadas (nenhuma selecionada) deve deixar aquela aba ativa para criar camadas e colar." — clique numa área vazia da janela:
       *  sem foco de estrutura, o destino do Ctrl+V passa a ser o nível mostrado (a aba aberta ou a raiz em "Todas") */
      else if (!t.closest('button, input, select, textarea, label, a, .map-layers-toolbar, .camadas-trilha, .camadas-tr, .map-panel-head, [data-act], .camadas-resize, [class*="resize"]')) { MV._camadasFoco = null; MV._camadasVazioT337 = performance.now(); }
      if (ab) MV._camadasVazioT337 = performance.now();   /* [337ª] clicar numa aba (inclusive "Todas") também escolhe o destino do colar */
      MV._camadasFocoT = performance.now();   /* [295ª] quando o foco foi dado (decide copiar estrutura × objetos selecionados depois) */
      setTimeout(() => { decorar(); try { MV._updateTopbarMapaState && MV._updateTopbarMapaState(); } catch (er) { /* ignora */ } }, 0); return;
    }
    if (t && t.closest && (t.closest('canvas') || t.closest('.map2d-wrap'))) { MV._selT295 = performance.now(); if (MV._camadasFoco) { MV._camadasFoco = null; decorar(); try { MV._updateTopbarMapaState && MV._updateTopbarMapaState(); } catch (er) { /* ignora */ } } }
  }, true);
  function copiarItem(m, foco) {
    /* [367ª] aba "Todas": copia cada item da raiz (abas, pastas e camadas soltas, na ordem mostrada) com tudo o que há dentro */
    if (foco.tipo === 'todas') {
      const partes = T.filhos(m, null).map((f) => copiarItem(m, f.tipo === 'camada' ? { tipo: 'camada', id: f.id } : { tipo: 'no', id: f.id })).filter(Boolean);
      if (!partes.length) return null;
      return { foco: { tipo: 'todas' }, partes, nome: 'Todas', nos: [null].concat(...partes.map((x) => x.nos)), camadas: [].concat(...partes.map((x) => x.camadas)), nEl: partes.reduce((a, x) => a + (x.nEl || 0), 0), mapaId: m.id, el: {}, ordem: {} };
    }
    const cols = colecoes(m), clip = { foco: copia(foco), nos: [], camadas: [], el: {}, ordem: {} };
    let layerIds;
    if (foco.tipo === 'camada') { const l = T.camada(m, foco.id); if (!l) return null; clip.camadas.push(copia(l)); layerIds = new Set([l.id]); clip.nome = l.nome; }
    else { const nos = nosDe(m, foco.id); if (!nos.length) return null; clip.nos = nos.map(copia); clip.nome = nos[0].nome; const ls = T.camadasDe(m, foco.id); clip.camadas = ls.map(copia); layerIds = new Set(ls.map((l) => l.id)); nos.forEach((n) => { const o = m.camadasOrdem && m.camadasOrdem[n.id]; if (Array.isArray(o)) clip.ordem[n.id] = o.slice(); }); }
    let n = 0; cols.forEach((c) => { const xs = (m[c] || []).filter((e) => e && layerIds.has(e.layerId)); if (xs.length) { clip.el[c] = xs.map(copia); n += xs.length; } });
    clip.nEl = n; clip.mapaId = m.id; return clip;
  }
  function colarItem(mv, clip) {
    const m = mv._map, idN = {}, idL = {}, idW = {};
    const foco = mv._camadasFoco, alvoNo = foco && foco.tipo === 'no' ? T.no(m, foco.id) : null;
    const raizClip = clip.foco.tipo === 'no' ? clip.nos[0] : null;
    /* [295ª] ONDE ENTRA — como colar num gerenciador de arquivos: o destino é o que está selecionado agora.
       • aba ou pasta em foco → DENTRO dela (no fim); a própria pasta copiada em foco → cópia logo depois dela (duplicar); uma pasta DENTRO da
         copiada → recusa ("não dá para copiar uma pasta para dentro dela mesma", como o cp/Explorer);
       • camada em foco → logo depois dela, no mesmo pai;
       • sem foco → junto da camada ativa (logo depois dela); se a camada ativa está fora da aba/pasta mostrada, no nível mostrado;
       • aba copiada → sempre na raiz (abas não ficam dentro de pastas), logo depois da aba em foco/da aba mostrada/da original. */
    let pai = null, depoisDe = null;
    const origNo = raizClip && T.no(m, raizClip.id), origL = clip.foco.tipo === 'camada' ? T.camada(m, clip.foco.id) : null;
    /* [337ª] sem seleção na janela (clique numa área vazia ou numa aba): cola no nível mostrado, não junto da camada ativa (que pode estar noutra aba) */
    const semSel337 = (!foco || foco.tipo === 'todas') && ((mv._camadasSemSel && mv._camadasSemSel()) || (mv._camadasVazioT337 || 0) > (mv._selT295 || 0));
    const focoL = foco && foco.tipo === 'camada' ? T.camada(m, foco.id) : null, ativaL = !foco && !semSel337 && mv._activeLayerId ? T.camada(m, mv._activeLayerId) : null;
    const escopo = mv._camadasRaiz ? mv._camadasRaiz() : null;
    if (raizClip && raizClip.tipo === 'aba') {
      pai = null; const ref = (alvoNo && alvoNo.tipo === 'aba') ? alvoNo : (m.camadasAbaAtiva && T.no(m, m.camadasAbaAtiva)) || origNo; if (ref) depoisDe = 'n:' + ref.id;
    } else if (alvoNo) {
      if (raizClip && alvoNo.id === raizClip.id) { pai = alvoNo.pai || null; depoisDe = 'n:' + alvoNo.id; }
      else if (raizClip && T.descendeDe(m, alvoNo.id, raizClip.id)) { toast('Não dá para colar "' + clip.nome + '" dentro dela mesma — escolha outra aba ou pasta.', 'warn'); return null; }
      else pai = alvoNo.id;
    } else if (focoL) { pai = focoL.grupoPai || null; depoisDe = 'c:' + focoL.id; }
    else if (ativaL && !(mv._camadaDesativadaPelaAba && mv._camadaDesativadaPelaAba())) { pai = ativaL.grupoPai || null; depoisDe = 'c:' + ativaL.id; }
    else if (escopo || semSel337) pai = escopo || null;   /* [337ª] em "Todas" sem seleção: na raiz */
    else if (origNo) { pai = origNo.pai || null; depoisDe = 'n:' + origNo.id; }
    else if (origL) { pai = origL.grupoPai || null; depoisDe = 'c:' + origL.id; }
    /* [313ª] pasta/aba colada não entra em "camadas fundidas" (elas guardam só camadas): vai logo depois do grupo fundido */
    if (raizClip) { let pc = T.no(m, pai), g = 0; while (pc && pc.formato === 'compacto' && g++ < 64) { depoisDe = 'n:' + pc.id; pai = pc.pai || null; pc = T.no(m, pai); } }
    /* nomes: só a raiz colada muda de nome, e só se já existir um irmão com o mesmo nome no destino ("(cópia)", "(cópia 2)"…) */
    const irmaos = new Set([...(m.camadasNos || []).filter((x) => (x.pai || null) === (pai || null)).map((x) => x.nome), ...(m.layers || []).filter((x) => (x.grupoPai || null) === (pai || null)).map((x) => x.nome)]);
    const nomeLivre = (n0) => { if (!irmaos.has(n0)) return n0; let k = 1, nn = n0 + ' (cópia)'; while (irmaos.has(nn)) { k++; nn = n0 + ' (cópia ' + k + ')'; } return nn; };
    clip.nos.forEach((n) => { idN[n.id] = uid('no'); });
    clip.camadas.forEach((l) => { idL[l.id] = uid('layer'); });
    clip.nos.forEach((n, i) => { const c = copia(n); c.id = idN[n.id]; c.pai = i === 0 ? pai : (idN[n.pai] || pai); if (i === 0) c.nome = nomeLivre(n.nome || 'Grupo'); delete c.semPos; if (!m.camadasNos) m.camadasNos = []; m.camadasNos.push(c); });
    const L = m.layers || (m.layers = []), refIdx = origL ? L.indexOf(origL) : clip.camadas.length ? L.findIndex((x) => x.id === clip.camadas[0].id) : -1;
    const novas = clip.camadas.map((l) => { const c = copia(l); c.id = idL[l.id]; if (clip.foco.tipo === 'camada') { c.nome = nomeLivre(l.nome || 'Camada'); if (pai) c.grupoPai = pai; else delete c.grupoPai; } else if (l.grupoPai && idN[l.grupoPai]) c.grupoPai = idN[l.grupoPai]; c.criadoEm = (window.DB && DB.nowISO) ? DB.nowISO() : new Date().toISOString(); return c; });
    if (refIdx >= 0) L.splice(refIdx, 0, ...novas); else L.unshift(...novas);
    /* elementos: ids novos, camada nova; paredes primeiro (portas/janelas presas seguem a parede copiada) */
    const ordemCols = Object.keys(clip.el).sort((a, b) => (a === 'walls' ? -1 : b === 'walls' ? 1 : 0)); let n = 0;
    /* [319ª] "copiei a pasta 'L', a cópia ficou 'L (cópia)', porém os pisos não aparecem mesmo estando ativados como visíveis. Verifique este e
       outros problemas semelhantes." — a cópia levava junto marcas que apontam para o ORIGINAL:
       • assado (grupo do 🔥 Assar): as peças copiadas entravam no grupo assado do original — no 3D a peça assada sai do desenho e só aparece
         dentro da malha fundida do grupo, que é refeita pelo grupo de origem (oculto/longe/de outra aba) → a cópia podia sumir. Agora cada grupo
         assado copiado vira um grupo NOVO ("… (cópia)"), e o 3D refaz a fusão;
       • grupoId (🔗 Agrupar): a cópia entrava no grupo do original (selecionar/mover uma movia a outra) → grupo novo, com o nome "… (cópia)";
       • referências entre peças copiadas (ids dentro de campos do objeto — apoio, alvo, ligação…) passam para as cópias, como no Ctrl+V de objetos;
       • nomes de objeto repetidos ("Piso.158" duas vezes) → o próximo nome livre (Piso.159…), como no Ctrl+V de objetos. */
    const idE = {}; ordemCols.forEach((col) => clip.el[col].forEach((e) => { idE[e.id] = (col === 'walls' && idW[e.id]) || uid(PREF[col] || 'el'); if (col === 'walls') idW[e.id] = idE[e.id]; }));
    const remapIds = (v, chave) => { if (typeof v === 'string') return (chave !== 'layerId' && Object.prototype.hasOwnProperty.call(idE, v)) ? idE[v] : v; if (Array.isArray(v)) { for (let k = 0; k < v.length; k++) v[k] = remapIds(v[k]); return v; } if (v && typeof v === 'object') { Object.keys(v).forEach((k) => { if (k !== 'id') v[k] = remapIds(v[k], k); }); return v; } return v; };
    const idAss = {}, idGrp = {};
    const novoAssado = (gid) => { if (idAss[gid]) return idAss[gid]; const gs = Array.isArray(m.assados) ? m.assados : (m.assados = []), o = gs.find((g) => g.id === gid); const g = { id: 'asg_' + Math.random().toString(36).slice(2, 9), nome: String(((o && o.nome) || 'Assado') + ' (cópia)').slice(0, 60), cor: (o && o.cor) || '#f97316', criadoEm: new Date().toISOString() }; gs.push(g); idAss[gid] = g.id; return g.id; };
    const novoGrupo = (gid) => { if (idGrp[gid]) return idGrp[gid]; const id = uid('grp'); idGrp[gid] = id; if (!m.grupos287 || typeof m.grupos287 !== 'object') m.grupos287 = {}; const o = m.grupos287[gid]; if (o) m.grupos287[id] = Object.assign({}, o, { nome: String(o.nome || 'Grupo') + ' (cópia)' }); return id; };
    ordemCols.forEach((col) => { if (!Array.isArray(m[col])) m[col] = []; clip.el[col].forEach((e) => {
      const c = copia(e); remapIds(c); c.id = idE[e.id]; c.layerId = idL[e.layerId] || c.layerId; if (c.parentWallId && idW[c.parentWallId]) c.parentWallId = idW[c.parentWallId];
      if (c.assado) c.assado = novoAssado(c.assado);
      if (c.grupoId) c.grupoId = novoGrupo(c.grupoId);
      if (col === 'objects' && window.Mapping && Mapping._nextObjectName) { try { const base = String(e.nome || '').replace(/\.\d+$/, '').trim() || (Mapping._labelForObjectType ? Mapping._labelForObjectType(e.tipo) : ''); if (base) c.nome = Mapping._nextObjectName(m, base); } catch (er) { /* fica o nome copiado */ } }
      m[col].push(c); n++; }); });
    if (Object.keys(idAss).length) { try { if (window.Assador) Assador.sujo = true; } catch (er) { /* ignora */ } }   /* o 3D refaz a fusão na próxima passada */
    /* ordem interna das pastas copiadas e lugar da raiz na lista do pai */
    const traduz = (k) => (k.startsWith('n:') ? 'n:' + (idN[k.slice(2)] || k.slice(2)) : 'c:' + (idL[k.slice(2)] || k.slice(2)));
    if (!m.camadasOrdem || typeof m.camadasOrdem !== 'object') m.camadasOrdem = {};
    Object.keys(clip.ordem).forEach((k) => { if (idN[k]) m.camadasOrdem[idN[k]] = clip.ordem[k].map(traduz); });
    const kRaiz = raizClip ? 'n:' + idN[raizClip.id] : 'c:' + novas[0].id, lst = T.lista(m, pai).filter((c) => c !== kRaiz), j = depoisDe ? lst.indexOf(depoisDe) : -1;
    lst.splice(j >= 0 ? j + 1 : 0, 0, kRaiz); T.definirLista(m, pai, lst);
    try { if (window.Mapping && Mapping.recalcBounds) Mapping.recalcBounds(m); } catch (e) { /* ignora */ }
    return { n, pai, nome: raizClip ? ((T.no(m, idN[raizClip.id]) || {}).nome || clip.nome) : (novas[0] ? novas[0].nome : clip.nome), raiz: raizClip ? { tipo: 'no', id: idN[raizClip.id] } : { tipo: 'camada', id: novas[0].id } };
  }
  window.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || (e.code !== 'KeyC' && e.code !== 'KeyV')) return;
    const mv = MV, foco = mv._camadasFoco, m = mv._map; if (!m || !mv._layersPanelEl || !mv._layersPanelEl.isConnected) return;
    /* [337ª] "copiei uma camada e selecionei a aba 'Todas'; ao colar, apareceu 'Nada para colar'": sem foco, o Ctrl+V da estrutura vale quando o último clique
     *  foi na janela Camadas (aba ou área vazia) depois do último clique no mapa — o destino é o nível mostrado */
    if (!foco && !(e.code === 'KeyV' && mv._camadasClip && ((mv._camadasVazioT337 || 0) > (mv._selT295 || 0) || (mv._camadasSemSel && mv._camadasSemSel())))) return;
    const a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
    /* [362ª] CORRIGIDO — "Ao copiar um texto das 'configurações 2D' [...] colou [o JSON 'catalogacao-estrutura-324' da camada] em vez do texto
       simples [...] O padrão deve ser colar o texto copiado": com texto selecionado na página (configurações, janelas, documentação), o Ctrl+C
       é do NAVEGADOR — a camada em foco não é copiada e a área de transferência fica com o texto. */
    if (e.code === 'KeyC') { try { const sel = window.getSelection && window.getSelection(); if (sel && !sel.isCollapsed && String(sel).trim()) return; } catch (er) { /* ignora */ } }
    /* [294ª] "Estando em uma camada e copiar um objeto nela, depois, clicar em outra camada e colar (CTRL+V), dá a notificação 'Nada copiado'.
       [...] O simples fato de clicar em outra camada e colar algo deve funcionar direto, sem ter que clicar na grade primeiro." — clicar numa
       camada da janela dá a ela o "foco de estrutura" (Ctrl+C/Ctrl+V copiam a CAMADA inteira); o Ctrl+V caía aqui mesmo sem camada copiada.
       Agora o Ctrl+V só cola a estrutura quando a última cópia foi de estrutura (camada/pasta/aba); se a última cópia foi de OBJETOS (ou não
       há cópia de estrutura), a tecla segue para o colar normal do mapa, que cola na camada ativa — a que acabou de ser clicada. */
    /* [295ª] seleção de objetos feita DEPOIS de dar o foco (ex.: "☑ Selecionar tudo" da pasta) → Ctrl+C copia os OBJETOS selecionados */
    if (e.code === 'KeyC' && mv._toolSelection && mv._toolSelection.size && (mv._selT295 || 0) > (mv._camadasFocoT || 0)) return;
    if (e.code === 'KeyV') {
      const cl = mv._camadasClip, tObj = mv._clipboardT288 || 0;
      let temObj = !!(mv._clipboard && mv._clipboard.length);
      if (!temObj) { try { const p = JSON.parse(localStorage.getItem('clipboardMapa288') || 'null'); temObj = !!(p && p.entradas && p.entradas.length); } catch (er) { /* ignora */ } }
      if (!cl || (temObj && tObj >= (cl.t || 0))) { mv._camadasFoco = null; try { decorar(); } catch (er) { /* ignora */ } return; }
    }
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'KeyC') {
      const clip = copiarItem(m, foco); if (!clip) return; clip.t = Date.now(); mv._camadasClip = clip;
      const qual = foco.tipo === 'todas' ? 'Aba' : foco.tipo === 'camada' ? 'Camada' : ((T.no(m, foco.id) || {}).tipo === 'aba' ? 'Aba' : 'Pasta');   /* [313ª] só Aba e Pasta (não há mais "grupo") */
      toast('📋 ' + qual + ' "' + clip.nome + '" copiada — ' + clip.camadas.length + ' camada(s), ' + clip.nEl + ' elemento(s). Ctrl+V cola uma cópia.');
      return;
    }
    const clip = mv._camadasClip; if (!clip) { toast('Nada copiado na janela Camadas ainda (clique numa camada/pasta/aba e Ctrl+C).', 'warn'); return; }
    colarEstrutura(mv, clip);
  }, true);
  /** [295ª] copiar/colar a estrutura também pelos botões 📋/📄 do cabeçalho da grade */
  function copiarEstrutura(mv) {
    const foco = mv._camadasFoco, m = mv._map; if (!foco || !m) return false;
    const clip = copiarItem(m, foco); if (!clip) return false; clip.t = Date.now(); mv._camadasClip = clip;
    const qual = foco.tipo === 'todas' ? 'Aba' : foco.tipo === 'camada' ? 'Camada' : ((T.no(m, foco.id) || {}).tipo === 'aba' ? 'Aba' : 'Pasta');
    toast('📋 ' + qual + ' "' + clip.nome + '" copiada — ' + clip.camadas.length + ' camada(s), ' + Math.max(0, clip.nos.length - 1) + ' subpasta(s), ' + clip.nEl + ' elemento(s). Escolha o destino (aba, pasta ou camada) e cole.');
    try { mv._updateTopbarMapaState && mv._updateTopbarMapaState(); } catch (er) { /* ignora */ }
    return true;
  }
  function colarEstrutura(mv, clip) {
    let r = null;
    if (clip.foco && clip.foco.tipo === 'todas') {   /* [367ª] cola cada parte da aba "Todas" (abas na raiz; pastas/camadas no nível mostrado) — um passo só no Ctrl+Z */
      let n = 0, k = 0;
      /* [374ª E] CORRIGIDO — "copiei a aba 'Todas' e colei em outro mapa [...] A ordem das pastas acabou ficando invertida." — cada parte entrava
         na MESMA posição (início da lista, ou logo depois da mesma aba de referência), então a última colada ficava em cima. Agora cada parte vai
         logo depois da anterior (no mesmo pai), mantendo a ordem de cima para baixo. */
      mv._camadasAplicar('Colado: "Todas" (cópia)', () => { const f0 = mv._camadasFoco; let ant = null; try { clip.partes.forEach((pt) => { mv._camadasFoco = { tipo: 'todas', id: '' }; mv._camadasVazioT337 = performance.now(); const x = colarItem(mv, pt); if (x) { n += x.n; k++;
        const kx = x.raiz.tipo === 'no' ? 'n:' + x.raiz.id : 'c:' + x.raiz.id;
        if (ant && (ant.pai || null) === (x.pai || null)) { const lst = T.lista(mv._map, x.pai).filter((q) => q !== kx), j = lst.indexOf(ant.k); if (j >= 0) { lst.splice(j + 1, 0, kx); T.definirLista(mv._map, x.pai, lst); } }
        ant = { k: kx, pai: x.pai }; } }); } finally { mv._camadasFoco = f0; } return k > 0; });
      if (k) toast('📋 Colado: "Todas" — ' + k + ' item(ns) da raiz (abas, pastas e camadas) com ' + n + ' elemento(s), nas mesmas posições do mapa. Ctrl+Z desfaz.');
      return;
    }
    mv._camadasAplicar('Colado: "' + clip.nome + '" (cópia)', () => { r = colarItem(mv, clip); return !!r; });
    if (r) { mv._camadasFoco = r.raiz; if (r.raiz.tipo === 'camada') mv._activeLayerId = r.raiz.id; { const pn = r.pai ? (T.no(mv._map, r.pai) || {}).nome : null; toast('📋 Colado: "' + r.nome + '" com ' + r.n + ' elemento(s) — ' + (pn ? 'dentro de "' + pn + '"' : 'na raiz') + ', com os objetos na mesma posição do mapa; use "✥ Mover tudo junto" para levá-los a outra parte do mapa.'); } decorar(); }
  }

  /* ═════════ DESTAQUES NA LISTA ═════════ */
  (function css() { if (document.getElementById('camadas284-css')) return; const s = document.createElement('style'); s.id = 'camadas284-css';
    s.textContent = '.c284-foco{outline:2px solid #22d3ee !important;outline-offset:-2px}.c284-junto{box-shadow:inset 0 0 0 2px #f59e0b;border-radius:4px;background-image:repeating-linear-gradient(135deg,rgba(245,158,11,.10) 0 6px,transparent 6px 12px)}'
      + '.c284-badge{display:inline-block;margin-left:4px;font-size:11px;line-height:1;padding:1px 3px;border-radius:3px;background:rgba(245,158,11,.22);color:#fbbf24;vertical-align:middle}.c284-badge.bloq{background:rgba(148,163,184,.25);color:#e2e8f0}';
    document.head.appendChild(s); })();
  function decorar() {
    const p = MV._layersPanelEl, m = MV._map; if (!p || !m) return;
    p.querySelectorAll('.c284-badge').forEach((b) => b.remove()); p.querySelectorAll('.c284-foco,.c284-junto').forEach((x) => x.classList.remove('c284-foco', 'c284-junto'));
    const marcar = (el, n) => {
      if (!el || !n) return; if (n.moverJunto) { el.classList.add('c284-junto'); const b = document.createElement('span'); b.className = 'c284-badge'; b.textContent = '✥'; b.title = '"Mover tudo junto" ligado: arrastar qualquer elemento daqui (ou as setas) move tudo o que está em "' + n.nome + '"'; (el.querySelector('.map-layer-name,.camadas-no-nome') || el).appendChild(b); }
      if (n.bloqueada) { const b = document.createElement('span'); b.className = 'c284-badge bloq'; b.textContent = '🔒'; b.title = '"' + n.nome + '" bloqueada inteira (todas as camadas dentro)'; (el.querySelector('.map-layer-name,.camadas-no-nome') || el).appendChild(b); }
    };
    p.querySelectorAll('[data-aba]').forEach((el) => { if (el.dataset.aba) marcar(el, T.no(m, el.dataset.aba)); });
    p.querySelectorAll('[data-no]').forEach((el) => marcar(el, T.no(m, el.dataset.no)));
    const f = MV._camadasFoco; if (f) { const sel = f.tipo === 'camada' ? '[data-id="' + CSS.escape(f.id) + '"],[data-sub="' + CSS.escape(f.id) + '"]' : '[data-aba="' + CSS.escape(f.id) + '"],[data-no="' + CSS.escape(f.id) + '"]'; const el = p.querySelector(sel); if (el) el.classList.add('c284-foco'); }
  }
  const r0 = MV._renderLayersPanelImpl;
  if (typeof r0 === 'function') MV._renderLayersPanelImpl = function () { const r = r0.apply(this, arguments); try { decorar(); } catch (e) { /* ignora */ } return r; };

  /* ═════════ [307ª] EXCLUIR A ABA/PASTA INTEIRA ═════════
     Pedido verbatim: "Deve ser possível excluir uma aba ou pasta inteira incluindo as suas subpastas e camadas." — apaga a aba/pasta/grupo, as
     sub-pastas, as camadas e tudo o que há nelas (o mesmo que "remover camada" faz com cada uma: paredes, objetos, textos, portas, janelas,
     medidas, traços…), com confirmação e desfazer (Ctrl+Z). Se não sobrar camada nenhuma no mapa, nasce uma "Camada 1" vazia. */
  MV._camadasExcluirNo = function (noId, semPerguntar) {
    const m = this._map, n = m && T.no(m, noId); if (!n) return false;
    const nos = nosDe(m, noId), camadas = T.camadasDe(m, noId), ids = new Set(camadas.map((l) => l.id)), nosIds = new Set(nos.map((x) => x.id));
    let nEl = 0; ['walls', 'points', 'objects', 'textos', 'portas', 'janelas', 'medidas2d', 'tracos2d'].forEach((c) => (m[c] || []).forEach((e) => { if (e && ids.has(e.layerId)) nEl++; }));
    const fund = n.tipo !== 'aba' && n.formato === 'compacto';   /* [319ª] camadas fundidas não são pasta: "não deve ser 'Excluir pasta inteira', pois não é uma pasta" */
    const qual = n.tipo === 'aba' ? 'a aba' : fund ? 'as camadas fundidas' : 'a pasta';   /* [313ª] "Elimine o 'Grupo'." */
    if (!semPerguntar && !confirm(fund ? 'Excluir as camadas fundidas "' + n.nome + '"?\n\nSerão apagadas: ' + camadas.length + ' camada(s) e ' + nEl + ' elemento(s) (paredes, objetos, textos, portas, janelas, medidas…). Para só separá-las, use 🔓 Desfundir.\n\nDá para desfazer com Ctrl+Z.'
      : 'Excluir ' + qual + ' "' + n.nome + '" inteir' + qual.slice(0, 1) + '?\n\nSerão apagados: ' + (nos.length - 1) + ' sub-pasta(s), ' + camadas.length + ' camada(s) e ' + nEl + ' elemento(s) (paredes, objetos, textos, portas, janelas, medidas…).\n\nDá para desfazer com Ctrl+Z.')) return false;
    let ok = false;
    this._camadasAplicar(n.tipo === 'aba' ? 'Aba "' + n.nome + '" excluída' : fund ? 'Camadas fundidas "' + n.nome + '" excluídas' : 'Pasta "' + n.nome + '" excluída', () => {
      if (camadas.length >= (m.layers || []).length) { const nova = Mapping.addLayer(m, 'Camada 1'); delete nova.grupoPai; }
      camadas.forEach((l) => Mapping.removeLayer(m, l.id));
      m.camadasNos = (m.camadasNos || []).filter((x) => !nosIds.has(x.id));
      if (m.camadasOrdem) nosIds.forEach((id) => { delete m.camadasOrdem[id]; });
      if (m.camadasAbaAtiva && nosIds.has(m.camadasAbaAtiva)) m.camadasAbaAtiva = null;
      if (this._camadasPasta && nosIds.has(this._camadasPasta)) this._camadasPasta = null;
      if (!T.camada(m, this._activeLayerId)) this._activeLayerId = (m.layers[0] || {}).id || null;
      this._camadasFoco = null; this._camadasSel = null;
      try { this._toolSelection = new Set(); this._selectionRegions = []; } catch (e) { /* ignora */ }
      ok = true;
    });
    if (ok) toast('🗑️ ' + qual.charAt(0).toUpperCase() + qual.slice(1) + ' "' + n.nome + '" excluíd' + (fund ? 'as' : qual.slice(0, 1)) + ': ' + camadas.length + ' camada(s), ' + nEl + ' elemento(s). Ctrl+Z desfaz.');
    return ok;
  };

  /* ═════════ CONFIGURAÇÕES DA ABA/PASTA: BLOQUEAR TUDO E MOVER TUDO JUNTO ═════════ */
  if (GLS && typeof GLS.desenhar === 'function') {
    const d0 = GLS.desenhar;
    GLS.desenhar = function () {
      const r = d0.apply(this, arguments);
      try {
        const st = this._st, el = this._el; if (!st || !el) return r; const mv = st.mv, m = mv._map, n = T.no(m, st.id); if (!n) return r;
        const fund = n.tipo !== 'aba' && n.formato === 'compacto', qual = n.tipo === 'aba' ? 'a aba' : fund ? 'as camadas fundidas' : 'a pasta', vis = el.querySelector('#gls-vis'), lab = vis && vis.closest('label');   /* [319ª] camadas fundidas não são pasta */
        const html = '<label class="map-panel-field" title="Bloqueia TODAS as camadas ' + (fund ? 'fundidas' : 'dentro d' + qual + ' (sub-pastas inclusive)') + ': visíveis, mas fora do alcance de edição e de destaque. Cada camada guarda o seu bloqueio próprio e volta a ele ao desbloquear."><span>🔒 Bloquear tudo (' + (fund ? 'todas as camadas fundidas' : qual + ' inteira') + ')</span><input type="checkbox" id="gls284-bloq"' + (n.bloqueada ? ' checked' : '') + '></label>'
          + '<label class="map-panel-field" title="Com isto ligado, clicar e arrastar QUALQUER elemento daqui (ferramenta Selecionar) move TODOS os elementos de todas as camadas ' + (fund ? 'fundidas' : 'd' + qual) + '; as setas do teclado também. Útil para levar uma estrutura copiada (Ctrl+C/Ctrl+V na janela Camadas) para outra parte do mapa."><span>✥ Mover tudo junto</span><input type="checkbox" id="gls284-junto"' + (n.moverJunto ? ' checked' : '') + '></label>';
        if (lab) lab.insertAdjacentHTML('afterend', html);
        const sb = el.querySelector('#gls-c-bloq'); if (sb && sb.closest('label')) { const sp = sb.closest('label').querySelector('span'); if (sp) sp.textContent = 'Bloqueada (só esta sub-camada)'; }
        const b = el.querySelector('#gls284-bloq'); if (b) b.onchange = (e) => this._aplicar(e.target.checked ? '"' + n.nome + '" bloqueada inteira' : '"' + n.nome + '" desbloqueada', () => definirBloqueioNo(m, n.id, e.target.checked));
        /* [313ª] ao marcar, tudo o que está na aba/pasta (subpastas e camadas) fica selecionado NA HORA, e a faixa de aviso aparece no 2D/3D
           (js/mover-tudo-junto.js — o botão "⏹ Desativar" da faixa desmarca esta mesma caixa) */
        const j = el.querySelector('#gls284-junto'); if (j) j.onchange = (e) => { const lig = !!e.target.checked; this._aplicar('"Mover tudo junto" ' + (lig ? 'ligado' : 'desligado') + ' em "' + n.nome + '"', () => { if (lig) n.moverJunto = true; else delete n.moverJunto; }); try { const v = window.View3D, n3 = v && v._map && v._map !== m && T.no(v._map, n.id); if (n3) { if (lig) n3.moverJunto = true; else delete n3.moverJunto; } } catch (er) { /* ignora */ } try { window.MoverTudoJunto && MoverTudoJunto.aoMudar(n.id, lig); } catch (er) { console.warn('[313ª] mover tudo junto', er); } };
        /* [337ª] "girar tudo junto", além do mover: com a opção ligada, a janela de configurações da aba/pasta ganha o giro (o mesmo da faixa ✥) */
        if (j && n.moverJunto && window.MoverTudoJunto && MoverTudoJunto.htmlGiro && !el.querySelector('.gls337-giro')) { const lj = j.closest('label'); if (lj) { lj.insertAdjacentHTML('afterend', '<div class="map-panel-field gls337-giro" style="display:flex;align-items:center;gap:6px">' + MoverTudoJunto.htmlGiro(n.id) + '</div>'); MoverTudoJunto.ligarGiro(el.querySelector('.gls337-giro')); } }
        /* [307ª] 🗑️ excluir a aba/pasta inteira (sub-pastas, camadas e elementos) */
        const dis = el.querySelector('[data-a="dissolver"]');
        if (dis && !el.querySelector('[data-a="excluir307"]')) {
          dis.insertAdjacentHTML('afterend', fund
            ? '<button type="button" class="btn sm" data-a="excluir307" style="background:#b91c1c;color:#fff" title="Exclui as camadas fundidas e TUDO o que há nelas (paredes, objetos, textos, portas, janelas, medidas, traços). Pede confirmação; Ctrl+Z desfaz. Para só separá-las e manter o conteúdo, use 🔓 Desfundir.">🗑️ Excluir camadas fundidas</button>'
            : '<button type="button" class="btn sm" data-a="excluir307" style="background:#b91c1c;color:#fff" title="Exclui ' + qual + ' inteir' + qual.slice(0, 1) + ': as sub-pastas, as camadas e TUDO o que há nelas (paredes, objetos, textos, portas, janelas, medidas, traços). Pede confirmação; Ctrl+Z desfaz. Para tirar só ' + qual + ' e manter o conteúdo, use 📤 Desfazer.">🗑️ Excluir ' + (n.tipo === 'aba' ? 'aba' : 'pasta') + ' inteira</button>');
          el.querySelector('[data-a="excluir307"]').onclick = () => { if (mv._camadasExcluirNo(n.id)) this.fechar(); };
        }
      } catch (e) { console.warn('[Camadas 284] configurações', e); }
      return r;
    };
  }
  /* camada nova dentro de uma aba/pasta bloqueada inteira nasce bloqueada (herda) */
  /* ═════════ [295ª] BOTÕES 📋 / 📄 / ✂️ DO CABEÇALHO DA GRADE ═════════
     Pedido: "Isto deve funcionar para pastas e abas com suas subpastas/subabas e camadas [...] Para os botões do cabeçalho, os titles devem ser de
     acordo também (por exemplo, 'copiar camada', 'copiar aba', 'copiar pasta')." — o que os botões copiam/colam segue a mesma regra das teclas:
     foco numa camada/pasta/aba da janela Camadas dado DEPOIS da última seleção de objetos → copia a ESTRUTURA; senão, os objetos selecionados.
     Colar: a cópia mais recente (estrutura × objetos) decide. */
  const modoEstrutura = (mv) => !!(mv._camadasFoco && mv._map && (!(mv._toolSelection && mv._toolSelection.size) || (mv._camadasFocoT || 0) >= (mv._selT295 || 0)));
  const clipEstruturaMaisNovo = (mv) => !!(mv._camadasClip && (!(mv._clipboard && mv._clipboard.length) || (mv._camadasClip.t || 0) > (mv._clipboardT288 || 0)));
  const nomeFoco = (mv) => { const f = mv._camadasFoco, m = mv._map; if (!f || !m) return null; if (f.tipo === 'todas') return ['aba', 'Todas']; if (f.tipo === 'camada') { const l = T.camada(m, f.id); return l ? ['camada', l.nome] : null; } const n = T.no(m, f.id); return n ? [n.tipo === 'aba' ? 'aba' : 'pasta', n.nome] : null; };
  const cc0 = MV._clipboardCutOrCopy;
  if (typeof cc0 === 'function') MV._clipboardCutOrCopy = async function (mode) {
    if (mode === 'copy' && modoEstrutura(this) && copiarEstrutura(this)) return;
    if (mode === 'cut' && modoEstrutura(this)) { toast('Recortar vale para objetos. Para levar uma camada/pasta/aba a outro lugar, arraste-a na janela Camadas (ou copie, cole e exclua a original).', 'warn'); return; }
    return cc0.apply(this, arguments);
  };
  const cp0 = MV._clipboardPaste;
  if (typeof cp0 === 'function') MV._clipboardPaste = async function () {
    if (clipEstruturaMaisNovo(this) && this._layersPanelEl) { colarEstrutura(this, this._camadasClip); return; }
    return cp0.apply(this, arguments);
  };
  const ut0 = MV._updateTopbarMapaState;
  if (typeof ut0 === 'function') MV._updateTopbarMapaState = function () {
    const r = ut0.apply(this, arguments);
    try {
      const root = this._topbarMapaEl || document, copy = root.querySelector('#tbm-copy'), paste = root.querySelector('#tbm-paste'), cut = root.querySelector('#tbm-cut');
      const nf = modoEstrutura(this) ? nomeFoco(this) : null;
      if (copy) { if (nf) { copy.disabled = false; copy.title = 'Copiar ' + nf[0] + ' "' + nf[1] + '" — com ' + (nf[0] === 'camada' ? 'os objetos e as configurações dela' : 'subpastas, camadas, configurações, nomes e objetos') + ' (Ctrl+C)'; } else copy.title = 'Copiar seleção (Ctrl+C)'; }
      if (cut && nf) cut.title = 'Recortar seleção (Ctrl+X) — vale para objetos; ' + nf[0] + 's se movem arrastando na janela Camadas';
      else if (cut) cut.title = 'Recortar seleção (Ctrl+X)';
      if (paste) {
        if (clipEstruturaMaisNovo(this) && this._layersPanelEl) { const c = this._camadasClip, q = c.foco.tipo === 'camada' ? 'camada' : ((c.nos[0] || {}).tipo === 'aba' ? 'aba' : 'pasta'); paste.disabled = false; paste.title = 'Colar ' + q + ' "' + c.nome + '" (estrutura completa) — dentro da aba/pasta selecionada, ou junto da camada selecionada/ativa (Ctrl+V)'; }
        else paste.title = 'Colar na camada ativa (Ctrl+V)';
      }
    } catch (e) { /* ignora */ }
    return r;
  };
  /* seleção de objetos feita pela janela/configurações ("☑ Selecionar tudo") também conta como "seleção mais recente" */
  (function ganchoSel() { const f = MV.selecionarTudoCamadas287; if (typeof f !== 'function') { setTimeout(ganchoSel, 400); return; } if (f._t295) return; MV.selecionarTudoCamadas287 = function () { const r = f.apply(this, arguments); this._selT295 = performance.now(); try { this._updateTopbarMapaState && this._updateTopbarMapaState(); } catch (e) { /* ignora */ } return r; }; MV.selecionarTudoCamadas287._t295 = true; })();
  window.Camadas284 = { definirBloqueioNo, copiarItem, colarItem, decorar, copiarEstrutura, colarEstrutura, modoEstrutura };
})();
