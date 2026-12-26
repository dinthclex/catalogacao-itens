/* js/mapa2d-360.js — [360ª, lote A] MAPA 2D: SOBREPOSTOS POR TECLADO E BOTÕES, ATALHOS CONFIGURÁVEIS, CAMPOS NUMÉRICOS COM SETAS, GIZMO DOS
 * DELTAS, ESCAVAÇÕES/BLOCOS NO 2D, FACES A/B DE TODAS AS PAREDES, A|B E ⇆ NO CABEÇALHO, TRENA (MANUAL AZUL, SUBBANDEIRAS) E FOTOS (window.Mapa2D360).
 *
 * Pedidos (verbatim, trechos):
 *  • "Quando há dois ou mais objetos ocupando a mesma área na mesma camada, aparece uma opção para poder alternar entre os objetos. A opção
 *    aparece com a combinação de ALT + roda do mouse. Deve ser possível, também, ser a combinação ALT + setas do teclado. Ao se selecionar as
 *    ferramentas de seleção [...] deve aparecer, no cabeçalho da grade do mapa 2D, botões para esta sistemática [...] ativando algum botão de
 *    seleção múltipla e poder alternar entre vários objetos na mesma região na mesma camada. Deve ter uma região nas 'configurações 2D', para
 *    todas as combinações de atalhos pelo teclado. Podendo definir outras combinações."
 *  • "Na janela de propriedades do objeto, quando é um campo do tipo número, ao usar as setas para aumentar e diminuir, acaba por perder o foco
 *    e rola a barra de rolagem [...] na seção '🧭 Ajuste da textura'"
 *  • "No rodapé [...] 'ΔX: 0.00cm ΔZ: 0.00cm ΔY: 0.00cm', ao lado direito, deve aparecer o desenho de um pequeno gizmo indicando o xz e uma
 *    outro desenho indicando o eixo Y usando as mesmas cores e setas da janela 'Deslocar seleção'."
 *  • "ao clicar e arrastar um objeto Peitoril no mapa, apareceu 'deltaY: -1.5260m' [...] Se não houve variação no eixo, então, deve indicar 0"
 *  • "Sobre o desenho feito para identificar que foi feita uma escavação e blocos no cenário, deve haver modos de exibição [...] um desenho mais
 *    simples sem os riscos diagonais [...] controle de opacidade [...] ativar/desativar a representação."
 *  • "Assim como há um controle global para mostrar as faces A e B de todas as paredes do cenário nas 'configurações 3D', deve haver um
 *    controle global para o mapa 2D, nas 'configurações 2D'."
 *  • "o botão 'A|B' [...] não deve aparecer no cabeçalho da grade do mapa 2D, no 'Modo Navegação'. Deve aparecer, no 'Modo Desenho' apenas.
 *    E acabou ficando duplicado" · "estando a ferramenta 'Selecionar' ativada e clicando em um objeto parede [...] deve aparecer o botão 'A|B'
 *    [...] Ainda para o objeto parade, um outro recurso bastante útil é o '⇆'"
 *  • Trena: "ao ativar a opção 'Manual' [...] deve ter uma cor diferente. Deve ser a mesma cor (um azul) usada em 'Mapa'->'Fotos'" e a
 *    "Medida de compensação [...] para manter a simetria com o lado oposto" (linha tracejada + selo, subbandeira nas propriedades, 3 cores).
 *  • Fotos: "Quando o 'Reposicionar pontas' estiver ativo, ao posicionar o cursor do mouse em cima de uma media ou 'traço guia' deve ter algum
 *    destaque visual (como hover)."
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (o) => { try { return MapConfig.set(o); } catch (e) { return null; } };
  const editando = () => { const a = document.activeElement; return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)); };
  const ferramentaSel = (M) => M && !M._navMode && ['select', 'lasso', 'ellipse', 'move-selected'].indexOf(M._ptool) >= 0;

  /* ═════════════ 1. ATALHOS (lista + redefinir) ═════════════ */
  const ACOES = [
    { id: 'sobreProx', rot: 'Sobrepostos: indicar o de baixo', pad: 'Alt+ArrowDown', livre: true },
    { id: 'sobreAnt', rot: 'Sobrepostos: indicar o de cima', pad: 'Alt+ArrowUp', livre: true },
    { id: 'sobreSel', rot: 'Sobrepostos: selecionar o indicado', pad: 'Alt+Enter', livre: true },
    { id: 'sobreLista', rot: 'Sobrepostos: abrir a lista (seleção múltipla) no ponto do mouse', pad: 'Alt+L', livre: true },
    { id: 'ferrMover', rot: 'Ferramenta Mover selecionados', pad: 'M', livre: true },
    { id: 'ferrSel', rot: 'Ferramentas de seleção (Selecionar → Laço → Elipse)', pad: 'S', livre: true },
    { id: 'copiar', rot: 'Copiar', pad: 'Ctrl+C', livre: true },
    { id: 'recortar', rot: 'Recortar', pad: 'Ctrl+X', livre: true },
    { id: 'colar', rot: 'Colar', pad: 'Ctrl+V', livre: true },
    { id: 'tudo', rot: 'Selecionar tudo da camada ativa', pad: 'Ctrl+A', livre: true },
    { id: 'desfazer', rot: 'Desfazer', pad: 'Ctrl+Z', livre: true },
    { id: 'refazer', rot: 'Refazer', pad: 'Ctrl+Y', livre: true },
    { id: 'subir', rot: 'Subir a seleção (altura Y)', pad: 'PageUp', livre: true },
    { id: 'descer', rot: 'Descer a seleção (altura Y)', pad: 'PageDown', livre: true },
    { id: 'apagar', rot: 'Apagar a seleção', pad: 'Delete', livre: true },
    { id: 'cancelar', rot: 'Cancelar / sair da ferramenta', pad: 'Escape', livre: true },
    { fixo: true, rot: 'Setas: mover a seleção pelo passo do snap (Shift = 10×)', pad: '←↑→↓' },
    { fixo: true, rot: 'Alt + roda do mouse: trocar o indicado entre os sobrepostos', pad: 'Alt+roda' },
    { fixo: true, rot: 'Alt + clique: escolher o de baixo entre os sobrepostos', pad: 'Alt+clique' },
    { fixo: true, rot: 'Shift ao desenhar: trava o ângulo em 15°', pad: 'Shift' },
    { fixo: true, rot: 'Ctrl na Trena/Traço guia: cruzamento perpendicular (Ctrl+↑/↓ troca o cruzamento)', pad: 'Ctrl' },
    { fixo: true, rot: 'Modo Navegação: andar com o personagem', pad: 'W A S D / setas' },
  ];
  const mapaAtalhos = () => Object.assign({}, cfg().atalhos2D360 || {});
  function comboDe(e) {
    const k = e.key === ' ' ? 'Space' : (e.key && e.key.length === 1 ? e.key.toUpperCase() : e.key);
    if (['Control', 'Shift', 'Alt', 'Meta'].indexOf(k) >= 0) return '';
    return (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + k;
  }
  function eventoDe(combo) {
    const p = String(combo).split('+'), k = p.pop(), o = { bubbles: true, cancelable: true, ctrlKey: p.indexOf('Ctrl') >= 0, altKey: p.indexOf('Alt') >= 0, shiftKey: p.indexOf('Shift') >= 0 };
    o.key = k.length === 1 ? k.toLowerCase() : k; o.code = k.length === 1 ? 'Key' + k.toUpperCase() : k; return new KeyboardEvent('keydown', o);
  }
  const atual = (a) => { const v = a && mapaAtalhos()[a.id]; return v && v !== 'undefined' && v !== 'null' ? v : ((a && a.pad) || '—'); };   /* [363ª] nunca 'undefined' no título */
  function acaoPropria(id, M) {
    const C = window.Correcoes354b && Correcoes354b.CIC;
    if (id === 'sobreProx' || id === 'sobreAnt') { if (!C || C.lista.length < 2) return false; const n = C.lista.length; C.i = (C.i + (id === 'sobreProx' ? 1 : n - 1)) % n; C.t = performance.now(); M._hoverEl = null; M._redrawDirty = true; mostrarIndicado(M); return true; }
    if (id === 'sobreSel') { if (!C || !C.lista.length) return false; selecionar(M, [C.lista[C.i]], false); return true; }
    if (id === 'sobreLista') { if (!C || C.lista.length < 2) return false; abrirLista(M, C.lista, ultimoMouse.x, ultimoMouse.y); return true; }
    return false;
  }
  let ultimoMouse = { x: 200, y: 200 };
  document.addEventListener('mousemove', (e) => { ultimoMouse = { x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener('keydown', (e) => {
    const M = MV(); if (!M || e.__atalho360 || editando() || !M._container || !M._container.isConnected || M._container.getClientRects().length === 0) return;
    const c = comboDe(e); if (!c) return; const custom = mapaAtalhos();
    for (const a of ACOES) {
      if (a.fixo) continue; const cb = custom[a.id] || a.pad;
      if (cb === c) {
        if (a.id.indexOf('sobre') === 0) { if (!ferramentaSel(M)) return; if (acaoPropria(a.id, M)) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
        if (custom[a.id] && custom[a.id] !== a.pad) { e.preventDefault(); e.stopImmediatePropagation(); const ev = eventoDe(a.pad); ev.__atalho360 = true; document.dispatchEvent(ev); }
        return;
      }
      /* padrão desligado: alguém redefiniu e marcou "só o novo" */
      if (custom[a.id] && custom[a.id] !== a.pad && a.pad === c && (cfg().atalhos2DSoNovo360 || {})[a.id]) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    }
  }, true);
  function secaoAtalhos() {
    const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-atalhos360';
    const custom = mapaAtalhos(), so = cfg().atalhos2DSoNovo360 || {};
    d.innerHTML = '<h4>⌨️ Atalhos do teclado (mapa 2D)</h4><span class="d" style="display:block;margin-bottom:6px">Clique em "Definir" e aperte a nova combinação (Esc cancela). A original continua valendo, a não ser que marque "só a nova". As fixas são do próprio desenho (mouse + tecla) e aparecem para consulta.</span>'
      + '<table style="width:100%;border-collapse:collapse;font-size:12px">' + ACOES.map((a) => '<tr style="border-top:1px solid rgba(148,163,184,.18)"><td style="padding:3px 4px">' + a.rot + '</td><td style="padding:3px 4px;white-space:nowrap"><kbd data-kbd360="' + (a.id || '') + '">' + (a.fixo ? a.pad : (custom[a.id] || a.pad)) + '</kbd>' + (!a.fixo && custom[a.id] && custom[a.id] !== a.pad ? ' <span style="opacity:.6">(era ' + a.pad + ')</span>' : '') + '</td><td style="padding:3px 4px;white-space:nowrap">'
        + (a.fixo ? '<span style="opacity:.55">fixo</span>' : '<button type="button" class="btn secondary sm" data-def360="' + a.id + '">Definir</button> <button type="button" class="btn secondary sm" data-pad360="' + a.id + '" title="Volta ao padrão (' + a.pad + ')">↺</button> <label style="font-size:11px"><input type="checkbox" data-so360="' + a.id + '"' + (so[a.id] ? ' checked' : '') + '> só a nova</label>') + '</td></tr>').join('') + '</table>';
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-def360],[data-pad360]'); if (!b) return;
      if (b.dataset.pad360) { const m = mapaAtalhos(); delete m[b.dataset.pad360]; setCfg({ atalhos2D360: m }).then?.(() => refazer(d)); setTimeout(() => refazer(d), 80); return; }
      const id = b.dataset.def360; b.textContent = 'aperte…';
      const ouvir = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); if (ev.key === 'Escape') { document.removeEventListener('keydown', ouvir, true); refazer(d); return; } const c = comboDe(ev); if (!c) return; document.removeEventListener('keydown', ouvir, true); const m = mapaAtalhos(); m[id] = c; setCfg({ atalhos2D360: m }); setTimeout(() => refazer(d), 80); };
      document.addEventListener('keydown', ouvir, true);
    });
    d.addEventListener('change', (e) => { const c = e.target.closest('[data-so360]'); if (!c) return; const s = Object.assign({}, cfg().atalhos2DSoNovo360 || {}); s[c.dataset.so360] = c.checked; setCfg({ atalhos2DSoNovo360: s }); });
    return d;
  }
  function refazer(d) { const n = secaoAtalhos(); d.replaceWith(n); }

  /* ═════════════ 2. SOBREPOSTOS: botões no cabeçalho, indicado, lista de seleção múltipla ═════════════ */
  const ARR = { point: 'points', porta: 'portas', janela: 'janelas', wall: 'walls', object: 'objects', medida2d: 'medidas2d', traco2d: 'tracos2d', text: 'textos' };
  function rotulo(M, h) { const el = (M._map && (M._map[ARR[h.kind]] || []).find((x) => x && x.id === h.id)) || {}; let t = { wall: 'Parede', porta: 'Porta', janela: 'Janela', medida2d: 'Medida', traco2d: 'Traço guia', text: 'Texto', point: 'Ponto' }[h.kind]; if (h.kind === 'object') { try { t = (window.ObjDet && ObjDet.REG[el.tipo] && ObjDet.REG[el.tipo].rotulo) || (Icons.labelForAnyKey && Icons.labelForAnyKey(el.tipo)) || el.tipo; } catch (e) { t = el.tipo || 'Objeto'; } t = String(t).split(' (')[0].split(' — ')[0]; } return (t || 'Elemento') + (el.nome ? ' · ' + String(el.nome).slice(0, 24) : ''); }
  function selecionar(M, lista, somar) {
    const keys = lista.map((h) => h.kind + ':' + h.id); const S = somar ? new Set(M._toolSelection || []) : new Set(); keys.forEach((k) => S.add(k));
    M._toolSelection = S; M._redrawDirty = true; try { M._updateToolCtx(); } catch (e) { /* ignora */ }
    try { if (keys.length === 1 && window.Mapa2DRodapeDelta) Mapa2DRodapeDelta.base = null; } catch (e) { /* ignora */ }
  }
  function mostrarIndicado(M) { const el = document.querySelector('#map-toolctx .sob360-info'), C = window.Correcoes354b && Correcoes354b.CIC; if (el && C && C.lista.length) el.textContent = (C.i + 1) + '/' + C.lista.length + ' · ' + rotulo(M, C.lista[C.i]); }
  let modoLista = false, pop = null;
  function abrirLista(M, lista, cx, cy) {
    if (pop) pop.remove(); pop = document.createElement('div'); pop.className = 'sob360-pop';
    pop.style.cssText = 'position:fixed;z-index:99995;left:' + Math.min(innerWidth - 300, cx + 12) + 'px;top:' + Math.min(innerHeight - 260, cy + 12) + 'px;min-width:240px;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid #475569;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.45);padding:6px;font:12.5px system-ui,sans-serif';
    pop.innerHTML = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px"><b style="flex:1">🔀 ' + lista.length + ' elementos aqui</b><button type="button" class="btn secondary sm" data-x>✕</button></div>'
      + lista.map((h, i) => '<label style="display:flex;gap:6px;align-items:center;padding:2px 4px;border-radius:6px;cursor:pointer" data-i="' + i + '"><input type="checkbox" data-c="' + i + '"' + ((M._toolSelection || new Set()).has(h.kind + ':' + h.id) ? ' checked' : '') + '><span>' + (i + 1) + '. ' + rotulo(M, h).replace(/</g, '&lt;') + '</span></label>').join('')
      + '<div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="btn sm" data-ok style="flex:1">Selecionar marcados</button><button type="button" class="btn secondary sm" data-todos>Todos</button></div>';
    document.body.appendChild(pop); ['pointerdown', 'wheel', 'keydown'].forEach((t) => pop.addEventListener(t, (e) => e.stopPropagation()));
    pop.querySelector('[data-x]').onclick = () => { pop.remove(); pop = null; };
    pop.querySelector('[data-todos]').onclick = () => pop.querySelectorAll('[data-c]').forEach((c) => { c.checked = true; });
    pop.querySelector('[data-ok]').onclick = () => { const L = [...pop.querySelectorAll('[data-c]')].filter((c) => c.checked).map((c) => lista[+c.dataset.c]); selecionar(M, L, false); pop.remove(); pop = null; };
    pop.querySelectorAll('label[data-i] span').forEach((sp) => sp.addEventListener('dblclick', () => { selecionar(M, [lista[+sp.parentNode.dataset.i]], false); pop.remove(); pop = null; }));
  }
  function telaDe(M, e) { const cv = M._renderer.canvas, q = cv.getBoundingClientRect(), k = cv.width / q.width; return { sx: (e.clientX - q.left) * k, sy: (e.clientY - q.top) * k }; }
  document.addEventListener('pointerdown', (e) => {
    const M = MV(); if (!modoLista || !M || !M._renderer || e.target !== M._renderer.canvas || e.button !== 0 || !ferramentaSel(M) || !window.Correcoes354b) return;
    const { sx, sy } = telaDe(M, e), L = Correcoes354b.sob(M, sx, sy, 12); if (L.length < 2) return;
    e.preventDefault(); e.stopImmediatePropagation(); abrirLista(M, L, e.clientX, e.clientY);
  }, true);

  /* ═════════════ 3. contexto da seleção no cabeçalho: sobrepostos + A|B e ⇆ da parede ═════════════ */
  function paredesSel(M) { const S = new Set(); (M._toolSelection || new Set()).forEach((k) => { if (typeof k === 'string' && k.indexOf('wall:') === 0) S.add(k.slice(5)); }); const R = M._renderer; if (R && R.selectedWallId) S.add(R.selectedWallId); return [...S].map((id) => (M._map.walls || []).find((w) => w.id === id)).filter(Boolean); }
  function ctxSelecao() {
    const M = MV(), el = document.getElementById('map-toolctx'); if (!M || !el || M._navMode) return;
    el.querySelectorAll('.sob360').forEach((x) => x.remove());
    if (!ferramentaSel(M)) return;
    const F = window.ParedeFacesAB330, ws = paredesSel(M), box = document.createElement('span'); box.className = 'sob360'; box.style.cssText = 'display:inline-flex;gap:4px;align-items:center;margin-left:6px;padding-left:6px;border-left:1px solid rgba(148,163,184,.3)';
    box.innerHTML = '<span title="Objetos um em cima do outro no ponto do mouse (mesma camada)" style="font-size:12px;opacity:.85">🔀</span>'
      + '<button type="button" class="icon-btn sm" data-s360="ant" title="Indicar e selecionar o de cima (atalho: ' + atual(ACOES[1]) + ')">◀</button>'
      + '<span class="sob360-info" style="font-size:11.5px;min-width:60px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.85">passe o mouse</span>'
      + '<button type="button" class="icon-btn sm" data-s360="prox" title="Indicar e selecionar o de baixo (atalho: ' + atual(ACOES[0]) + ')">▶</button>'
      + '<button type="button" class="icon-btn sm' + (modoLista ? ' active' : '') + '" data-s360="lista" title="Seleção múltipla dos sobrepostos: ligado, um clique onde há 2 ou mais elementos abre a lista para marcar quais selecionar (atalho: ' + atual(ACOES[3]) + ')">☰</button>'
      + (ws.length && F ? '<span style="margin-left:6px;opacity:.7;font-size:11.5px">🧱 ' + ws.length + '</span><button type="button" class="icon-btn sm fab360-btn' + (F.ligado() ? ' active' : '') + '" data-s360="ab" style="font-weight:700;font-size:11px;min-width:34px" title="Mostrar/ocultar a face A (azul-ciano) e a face B (laranja) da parede selecionada">A|B</button><button type="button" class="icon-btn sm" data-s360="inv" title="Inverter a(s) parede(s) selecionada(s): a face A vira a B (troca o 1º vértice pelo 2º; portas e janelas acompanham)">⇆</button><button type="button" class="icon-btn sm" data-s360="cad" title="Selecionar também as paredes unidas a esta (a cadeia inteira). O clique simples seleciona só a parede clicada; Alt + clique seleciona a cadeia.">⛓</button>' : '');
    el.appendChild(box);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-s360]'); if (!b) return; e.stopPropagation(); const k = b.dataset.s360, C = window.Correcoes354b && Correcoes354b.CIC;
      if (k === 'lista') { modoLista = !modoLista; b.classList.toggle('active', modoLista); try { Utils.toast(modoLista ? '☰ Clique onde há objetos sobrepostos para escolher quais selecionar.' : '☰ Seleção dos sobrepostos desligada.', { type: 'info' }); } catch (er) { /* ignora */ } return; }
      if (k === 'ab' && F) { F.definir(!F.ligado()); setTimeout(ctxSelecao, 60); return; }
      if (k === 'inv') { const I = window.ParedeNomeInverter346; paredesSel(M).forEach((w) => { if (I && I.gravar) I.gravar(M, w, '⇆ Inverter a parede', () => I.inverter(M._map, w)); else if (I) I.inverter(M._map, w); }); M._redrawDirty = true; try { M._saveMap('⇆ Inverter'); } catch (er) { /* ignora */ } return; }
      if (k === 'cad') { const S = new Set(); paredesSel(M).forEach((w) => (M._connectedWallIds(w.id) || []).forEach((id) => S.add('wall:' + id))); M._applySelSetOp('add', S, true); M._redrawDirty = true; M._updateToolCtx(); return; }
      if (!C || C.lista.length < 2) { try { Utils.toast('Passe o mouse sobre um ponto com 2 ou mais elementos (mesma camada).', { type: 'info' }); } catch (er) { /* ignora */ } return; }
      const n = C.lista.length; C.i = (C.i + (k === 'prox' ? 1 : n - 1)) % n; C.t = performance.now(); selecionar(M, [C.lista[C.i]], false); setTimeout(() => mostrarIndicado(M), 30);
    });
    mostrarIndicado(M);
  }
  function ganchoToolCtx() { const M = MV(); if (!M || typeof M._updateToolCtx !== 'function') return false; if (M._tc360) return true; M._tc360 = true; const u0 = M._updateToolCtx; M._updateToolCtx = function () { const r = u0.apply(this, arguments); try { ctxSelecao(); } catch (e) { /* ignora */ } return r; }; return true; }

  /* ═════════════ 4. A|B do cabeçalho: só no Modo Desenho e sem duplicata ═════════════ */
  function abCabecalho() {
    const M = MV(); const b = document.querySelector('#tbm-row0 .fab354-btn'); if (!b || !M) return;
    const dup = M._ptool === 'parede' || !!document.querySelector('#map-toolctx .fab360-btn');
    const esconder = !!M._navMode || dup; b.style.display = esconder ? 'none' : ''; b.dataset.oculto360 = esconder ? (M._navMode ? 'navegacao' : 'duplicado') : '';
  }

  /* ═════════════ 5. campos numéricos: setas sem perder o foco ═════════════ */
  /* a janela de propriedades refaz seções inteiras quando o objeto muda (a seta do campo numérico já grava): o campo some e a rolagem pula.
     Aqui: guarda qual campo estava em foco (pelo id/data-*) e, se ele for trocado por um igual logo depois, devolve o foco, o cursor e a rolagem */
  let guarda = null;
  function chaveCampo(el) { if (!el) return null; if (el.id) return '#' + CSS.escape(el.id); for (const a of el.attributes) if (a.name.indexOf('data-') === 0) return '[' + a.name + '="' + CSS.escape(a.value) + '"]'; return null; }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; const el = e.target; if (!el || el.tagName !== 'INPUT') return;
    const pn = el.closest('.map2d-props-panel, .map-panel, .v3d-obj-props'); if (!pn) return; const k = chaveCampo(el); if (!k) return;
    const rol = el.closest('.map2d-props-panel-body, .map-panel-body') || pn;
    guarda = { k, pn, rol, top: rol.scrollTop, t: performance.now() };
  }, true);
  setInterval(() => {
    if (!guarda || performance.now() - guarda.t > 1500) { guarda = null; return; }
    const a = document.activeElement; if (a && a !== document.body && a.isConnected) return;
    const n = guarda.pn.querySelector(guarda.k); if (!n) return; try { n.focus({ preventScroll: true }); if (n.setSelectionRange && /text|search/.test(n.type || 'text')) { const L = String(n.value).length; n.setSelectionRange(L, L); } guarda.rol.scrollTop = guarda.top; } catch (e) { /* ignora */ } guarda.t = performance.now();
  }, 60);

  /* ═════════════ 6. rodapé: gizmo dos deltas + ΔY que não muda sem mover ═════════════ */
  const GIZMO = '<svg width="58" height="20" viewBox="0 0 58 20" aria-hidden="true" style="vertical-align:middle;margin-left:6px">'
    + '<circle cx="5" cy="5" r="2" fill="#94a3b8"/><path d="M5 5H21" stroke="#ef4444" stroke-width="2"/><path d="M21 1.5L26 5L21 8.5Z" fill="#ef4444"/><text x="27" y="8" font-size="7" fill="#ef4444" font-family="sans-serif">X</text>'
    + '<path d="M5 5V15" stroke="#3b82f6" stroke-width="2"/><path d="M1.5 14L5 19L8.5 14Z" fill="#3b82f6"/><text x="9" y="18" font-size="7" fill="#3b82f6" font-family="sans-serif">Z</text>'
    + '<path d="M44 17V6" stroke="#22c55e" stroke-width="2"/><path d="M40.5 7L44 2L47.5 7Z" fill="#22c55e"/><text x="48" y="10" font-size="7" fill="#22c55e" font-family="sans-serif">Y</text><path d="M39 17.5h10" stroke="#94a3b8" stroke-width="1"/></svg>';
  function gizmoDeltas() {
    const el = document.getElementById('bbm-sel-delta'); if (!el) return; let g = document.getElementById('bbm-sel-gizmo360');
    if (!g) { g = document.createElement('span'); g.id = 'bbm-sel-gizmo360'; g.className = 'bbm-field'; g.title = 'Eixos dos Δ (as cores e setas da janela "✋ Deslocar seleção"): X → para a direita (vermelho), Z ↓ para baixo na planta (azul), Y ↑ altura (verde)'; g.innerHTML = GIZMO; el.after(g); }
    g.style.display = el.classList.contains('hidden') ? 'none' : '';
  }
  function ganchoDelta() {
    const RD = window.Mapa2DRodapeDelta; if (!RD || !RD.fixarBase) return false; if (RD._f360) return true; RD._f360 = true;
    /* CAUSA do "ΔY: −1,5260 m sem mover": o arraste guarda o centro de ANTES (x, y) sem a altura — a base da altura virava 0 e o ΔY mostrava
       a altura inteira do objeto (o peitoril a −1,526 m). Sem a altura, a base fica com a altura atual na 1ª leitura (Δ = 0 se nada subiu). */
    const f0 = RD.fixarBase; RD.fixarBase = function (keys, centro) { f0.apply(this, arguments); try { if (this.base && (!centro || centro.h == null)) { const M = MV(), c = M && this.centro ? this.centro(M, [...keys]) : null; this.base.h = c && Number.isFinite(+c.h) ? +c.h : null; } } catch (e) { /* ignora */ } };
    return true;
  }

  /* ═════════════ 7. escavações e blocos no 2D: modos, opacidade, ligar/desligar ═════════════ */
  function desenharSimples(R, ctx, map) {
    const S = window.Subsolo, s = S.conj(map); if (!s || !s.size) return; const t = S.tam(map), col = new Map();
    s.forEach((k) => { const p = k.split(','), i = +p[0], j = +p[1], kk = +p[2], c = col.get(i + ',' + kk) || { i, k: kk, min: 0, aberta: false }; c.min = Math.min(c.min, j); if (j === -1) c.aberta = true; col.set(i + ',' + kk, c); });
    ctx.save(); ctx.lineWidth = 1.2;
    col.forEach((c) => { const p0 = R.worldToScreen(c.i * t, c.k * t), p1 = R.worldToScreen((c.i + 1) * t, (c.k + 1) * t), x = Math.min(p0.x, p1.x), y = Math.min(p0.y, p1.y), w = Math.abs(p1.x - p0.x), h = Math.abs(p1.y - p0.y);
      const prof = Math.min(1, (-c.min) / 8); ctx.fillStyle = c.aberta ? 'rgba(92,62,34,' + (0.25 + 0.35 * prof).toFixed(2) + ')' : 'rgba(150,110,70,0.14)'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = c.aberta ? 'rgba(74,46,22,0.9)' : 'rgba(122,82,44,0.6)'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); });
    ctx.restore();
  }
  function desenharBlocos(R, ctx, map) {
    const L = (map.tijolos || []).filter((b) => b && b.bloco346 && !b.bloco346.temp); if (!L.length) return;
    ctx.save(); L.forEach((b) => { const s = +b.sx || 1, d = +b.sz || s, p0 = R.worldToScreen((+b.x || 0) - s / 2, (+b.z || 0) - d / 2), p1 = R.worldToScreen((+b.x || 0) + s / 2, (+b.z || 0) + d / 2), x = Math.min(p0.x, p1.x), y = Math.min(p0.y, p1.y), w = Math.abs(p1.x - p0.x), h = Math.abs(p1.y - p0.y);
      ctx.globalAlpha = 0.55; ctx.fillStyle = b.cor || '#7b5b3d'; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 0.95; ctx.strokeStyle = 'rgba(20,20,20,.8)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      if (w > 18) { ctx.fillStyle = '#fff'; ctx.font = '10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String((b.bloco346 && b.bloco346.j) >= 0 ? '+' + (b.bloco346.j + 1) : '▦'), x + w / 2, y + h / 2); } });
    ctx.restore();
  }
  function ganchoSubsolo() {
    const S = window.Subsolo; if (!S || !S.desenhar2D) return false; if (S._d360) return true; S._d360 = true;
    const d0 = S.desenhar2D;
    S.desenhar2D = function (R, ctx) {
      const c = cfg(); if (c.subsolo2DMostrar360 === false) return; const op = Math.max(0, Math.min(100, c.subsolo2DOpac360 != null ? +c.subsolo2DOpac360 : 100)) / 100; if (op <= 0) return;
      ctx.save(); ctx.globalAlpha *= op; try { if ((c.subsolo2DModo360 || 'hachura') === 'simples') desenharSimples(R, ctx, R.mapData); else d0.apply(this, arguments); } finally { ctx.restore(); }
    };
    /* blocos acima do chão: também na planta (antes não apareciam) — com a mesma chave e opacidade */
    const R2 = window.Map2DRenderer; if (R2 && R2.prototype && !R2.prototype._blocos360) { R2.prototype._blocos360 = true; const r0 = R2.prototype._renderFrame; R2.prototype._renderFrame = function (opts) { const r = r0.apply(this, arguments); try { const c = cfg(); if (c.subsolo2DMostrar360 !== false && c.blocos2D360 !== false && this.mapData && this.ctx) { const op = Math.max(0, Math.min(100, c.subsolo2DOpac360 != null ? +c.subsolo2DOpac360 : 100)) / 100; if (op > 0) { this.ctx.save(); this.ctx.globalAlpha = op; desenharBlocos(this, this.ctx, this.mapData); this.ctx.restore(); } } faceTodas(this); } catch (e) { /* ignora */ } return r; }; }
    return true;
  }
  /* faces A/B de TODAS as paredes no 2D */
  function faceTodas(R) {
    if (!cfg().facesAB2DTodas360 || !window.ParedeFacesAB330 || !R.mapData || !R.ctx) return; const ctx = R.ctx, vis = R._rectVisivel2D ? R._rectVisivel2D() : null; let n = 0;
    (R.mapData.walls || []).forEach((w) => { if (n > 1500 || !w || (R._layerVisible && !R._layerVisible(w.layerId))) return; if (vis && (Math.max(w.x1, w.x2) < vis.minX - 1 || Math.min(w.x1, w.x2) > vis.maxX + 1 || Math.max(w.y1, w.y2) < vis.minY - 1 || Math.min(w.y1, w.y2) > vis.maxY + 1)) return; n++; try { ParedeFacesAB330.desenharFaces(R, ctx, w.x1, w.y1, w.x2, w.y2, w.espessura, false); } catch (e) { /* ignora */ } });
  }
  function secao2D() {
    const c = cfg(), d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-subsolo360';
    const modo = c.subsolo2DModo360 || 'hachura', op = c.subsolo2DOpac360 != null ? +c.subsolo2DOpac360 : 100;
    d.innerHTML = '<h4>⛏️ Escavações e blocos na planta</h4>'
      + '<label class="radio-opt"><input type="checkbox" data-c360="subsolo2DMostrar360"' + (c.subsolo2DMostrar360 !== false ? ' checked' : '') + '><span><span class="t">Mostrar escavações e blocos</span><span class="d">Colunas escavadas (marrom) e os blocos de construção acima do chão.</span></span></label>'
      + '<label class="radio-opt"><input type="radio" name="sub360" value="hachura"' + (modo !== 'simples' ? ' checked' : '') + '><span><span class="t">Hachurado</span><span class="d">Riscos diagonais, túneis pontilhados, profundidade e setas das rampas.</span></span></label>'
      + '<label class="radio-opt"><input type="radio" name="sub360" value="simples"' + (modo === 'simples' ? ' checked' : '') + '><span><span class="t">Simples</span><span class="d">Só o preenchimento (mais escuro = mais fundo) e o contorno, sem riscos nem textos.</span></span></label>'
      + '<label class="map-panel-field" style="margin:4px 0"><span>Opacidade: <b data-op360>' + op + '%</b></span><input type="range" min="0" max="100" step="5" value="' + op + '" data-c360="subsolo2DOpac360"></label>'
      + '<label class="radio-opt"><input type="checkbox" data-c360="blocos2D360"' + (c.blocos2D360 !== false ? ' checked' : '') + '><span><span class="t">Blocos acima do chão na planta</span><span class="d">Quadrado na cor do material, com o nível (+1, +2…).</span></span></label>'
      /* [362ª] "Na seção '⛏️ Escavações e blocos na planta' [...] deve ter uma opção para habilitar/desabilitar aparecer os controles (barra de
         opacidade e o olho [...]) na janela 'Camadas'" — a mesma opção de Configurações 2D › 🗂️ (camadasEscavacoes361), aqui também */
      + '<label class="radio-opt"><input type="checkbox" data-c360="camadasEscavacoes361"' + (c.camadasEscavacoes361 === true ? ' checked' : '') + '><span><span class="t">Controles na janela Camadas (opacidade e 👁)</span><span class="d">A faixa "⛏️ Escavações e blocos" no topo da lista de camadas. Desligado: a janela mostra só as camadas, abas e pastas.</span></span></label>'
      + '<h4 style="margin-top:10px">🅰️🅱️ Faces das paredes</h4><label class="radio-opt"><input type="checkbox" data-c360="facesAB2DTodas360"' + (c.facesAB2DTodas360 ? ' checked' : '') + '><span><span class="t">Mostrar face A e face B de TODAS as paredes</span><span class="d">Como a opção global das Configurações 3D: faixa azul-ciano (A) e laranja (B) em todas as paredes da tela, não só na selecionada.</span></span></label>';
    d.addEventListener('input', (e) => { if (e.target.dataset.c360 === 'subsolo2DOpac360') { d.querySelector('[data-op360]').textContent = e.target.value + '%'; setCfg({ subsolo2DOpac360: +e.target.value }); redesenhar(); } });
    d.addEventListener('change', (e) => { const k = e.target.dataset.c360; if (k && e.target.type === 'checkbox') { setCfg({ [k]: e.target.checked }); redesenhar(); } if (e.target.name === 'sub360') { setCfg({ subsolo2DModo360: e.target.value }); redesenhar(); } });
    return d;
  }
  const redesenhar = () => { try { const M = MV(); if (M) M._redrawDirty = true; } catch (e) { /* ignora */ } };
  function opcoes() {
    const s2 = document.querySelector('.mapconfig-sheet--2d'); if (!s2) return; const secs = s2.querySelectorAll('.mapconfig-section'); const ref = secs[secs.length - 1]; if (!ref) return;
    if (!s2.querySelector('#mc-subsolo360')) ref.parentNode.insertBefore(secao2D(), ref.nextSibling);
    if (!s2.querySelector('#mc-atalhos360')) { const r2 = s2.querySelector('#mc-subsolo360'); r2.parentNode.insertBefore(secaoAtalhos(), r2.nextSibling); }
  }

  /* ═════════════ 8. Trena: botão "Manual" azul (a cor das medidas das Fotos) e subbandeiras ═════════════ */
  const CSS360 = document.createElement('style'); CSS360.id = 'mapa2d-360';
  CSS360.textContent = '#toolctx-medida-modo-manual.active{background:#00e5ff !important;color:#04212a !important;border-color:#00e5ff !important}#toolctx-medida-modo-grade.active{background:#ffcc4d !important;color:#2a1f04 !important;border-color:#ffcc4d !important}';
  (document.head || document.documentElement).appendChild(CSS360);
  const SUB = {
    '': { rot: 'Nenhuma', antes: '', depois: '' },
    simetria: { rot: '◫ Compensação de simetria (tracejada)', antes: '◫ ', depois: '', tr: true, dica: 'Medida acrescentada para manter a simetria com o lado oposto (a mesma distância do outro lado do eixo). Linha tracejada e o selo ◫ — a cor continua a da bandeira (em loco, estimada ou referência).' },
    igual: { rot: '≡ Igual (EQ) — vãos iguais', antes: '', depois: ' EQ', dica: 'Divisão em partes iguais: como "EQ" nas plantas — vale o mesmo para os vãos marcados com EQ na mesma linha.' },
    tipica: { rot: 'TÍP. — típica (vale para as repetições)', antes: '', depois: ' TÍP.', dica: 'Cota típica: a mesma medida vale para os elementos repetidos iguais (como "TYP." nas plantas).' },
  };
  window.MedidaSubflag360 = { SUB, de(m) { const s = SUB[m && m.subflag360]; return s && m.subflag360 ? s : null; }, tracejada(m) { const s = SUB[m && m.subflag360]; return !!(s && s.tr); } };
  function painelMedida() {
    const M = MV(); if (!M) return;
    document.querySelectorAll('#md-bandeira-dica').forEach((dica) => {
      const pn = dica.closest('.map2d-props-panel'); if (!pn || pn.querySelector('.sf360')) return;
      const id = pn.dataset.entityId, m = ((M._map && M._map.medidas2d) || []).find((x) => String(x.id) === String(id)); if (!m) return;
      const w = document.createElement('label'); w.className = 'map-panel-field sf360'; w.title = 'Subbandeira: um traço e um selo na etiqueta, sem cor nova (as 3 cores continuam: amarela em loco, vermelha estimada, lilás referência)';
      w.innerHTML = '<span>Subbandeira (simetria, EQ, típica)</span><select>' + Object.keys(SUB).map((k) => '<option value="' + k + '"' + ((m.subflag360 || '') === k ? ' selected' : '') + '>' + SUB[k].rot + '</option>').join('') + '</select><span class="sf360-d" style="font-size:11px;opacity:.75">' + ((SUB[m.subflag360 || ''] || {}).dica || '') + '</span>';
      dica.after(w);
      w.querySelector('select').addEventListener('change', (e) => { const v = e.target.value, antes = m.subflag360 || ''; const ap = (x) => { if (x) m.subflag360 = x; else delete m.subflag360; M._redrawDirty = true; try { M._saveMap('Medida: subbandeira'); } catch (er) { /* ignora */ } };
        try { if (window.History && History.push) History.push({ label: 'Subbandeira da medida', undo: () => ap(antes), redo: () => ap(v) }); } catch (er) { /* ignora */ } ap(v); w.querySelector('.sf360-d').textContent = (SUB[v] || {}).dica || ''; });
    });
  }

  /* ═════════════ 9. Fotos: destaque da medida/traço sob o mouse com "Reposicionar pontas" ═════════════ */
  function ganchoFotos() {
    const A = window.AmbientePhotos; if (!A || !A._drawMedida || !A._drawTraco) return false; if (A._h360) return true; A._h360 = true;
    const halo = (self, ob, tipo) => { if (!self._hov360 || self._hov360.id !== ob.id || self._hov360.tipo !== tipo || !ob.a || !ob.b) return; const ctx = self._ctx, a = self.worldToScreen(ob.a.xNorm * self._imgW, ob.a.yNorm * self._imgH), b = self.worldToScreen(ob.b.xNorm * self._imgW, ob.b.yNorm * self._imgH);
      ctx.save(); ctx.setLineDash([4, 3]); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore(); };
    const m0 = A._drawMedida, t0 = A._drawTraco;
    A._drawMedida = function (m, o) { if (!(o && o.draft)) halo(this, m, 'medida'); return m0.apply(this, arguments); };
    A._drawTraco = function (t, o) { if (!(o && o.draft)) halo(this, t, 'traco'); return t0.apply(this, arguments); };
    document.addEventListener('pointermove', (e) => {
      const cv = A._canvas; if (!cv || e.target !== cv || e.buttons) return; const ativo = A._medidaReposicionarExtremidadesAtivo || A._tracoReposicionarExtremidadesAtivo;
      let h = null;
      if (ativo) { const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * (cv.width / r.width), sy = (e.clientY - r.top) * (cv.height / r.height);
        try { if (A._medidaReposicionarExtremidadesAtivo && A._hitTestMedidaLine) { const m = A._hitTestMedidaLine(sx, sy, 12); if (m) h = { tipo: 'medida', id: (m.medida || m).id || m.medidaId }; }
          if (!h && A._tracoReposicionarExtremidadesAtivo && A._hitTestTracoLine) { const t = A._hitTestTracoLine(sx, sy, 12); if (t) h = { tipo: 'traco', id: (t.traco || t).id || t.tracoId }; } } catch (er) { /* ignora */ } }
      const ant = A._hov360; if ((ant && ant.id) !== (h && h.id)) { A._hov360 = h; cv.style.cursor = h ? 'move' : ''; try { A.render(); } catch (er) { /* ignora */ } }
    }, true);
    return true;
  }

  /* ═════════════ laço ═════════════ */
  (function tentar(n) { const a = ganchoToolCtx(), b = ganchoDelta(), c = ganchoSubsolo(), d = ganchoFotos(); if (!(a && b && c && d) && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { abCabecalho(); gizmoDeltas(); opcoes(); painelMedida(); } catch (e) { /* ignora */ } }, 400);
  window.Mapa2D360 = { ACOES, comboDe, ctxSelecao, abrirLista, selecionar, desenharSimples, desenharBlocos, faceTodas, abCabecalho, get modoLista() { return modoLista; }, set modoLista(v) { modoLista = !!v; } };
})();
