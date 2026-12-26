/* js/camadas-estilo-361.js — [361ª, lote A] JANELA CAMADAS: ESTILO DE CADA CAMADA/PASTA/ABA e o CONTROLE DAS ESCAVAÇÕES (window.CamadasEstilo361)
 *
 * Pedidos (verbatim):
 *  • "Na janela 'Camadas', para cada camada, pasta ou aba deve ter opções de estilo apresentadas em uma janela à parte por meio de um botão.
 *    Opções como altura da camada, fonte, cor da fonte, cor de fundo (deve ter algumas cores suaves pré-definidas próximas da cor escura de
 *    fundo que já tem)."
 *  • "Sobre a representação as escavações e blocos de materiais inseridos no cenário, deve ter uma opção, nas 'configurações 2D', para que
 *    apareça na janela 'Camadas' um controle para isso, por padrão habilitada."
 *
 * Como funciona:
 *  • Cada linha da lista (camada, pasta, aba, camadas fundidas) ganha o botão 🎨 (ao lado do 👁). Ele abre a janela "🎨 Estilo": altura da
 *    linha, fonte (padrão, sem serifa, com serifa, monoespaçada, condensada), tamanho, negrito/itálico, cor da fonte e cor de fundo — com 10
 *    tons suaves perto do fundo escuro da janela —, "aplicar também ao que está dentro" (pastas/abas) e "↺ Padrão". O estilo vai junto no mapa
 *    (camada.estilo361 / nó.estilo361) e vale também para a aba na barra de abas.
 *  • Linha "⛏️ Escavações e blocos" no topo da lista (Configurações 2D › "Controle das escavações e blocos na janela Camadas", ligado por padrão):
 *    👁 mostra/oculta a representação na planta e o controle deslizante muda a opacidade (os mesmos valores das Configurações 2D).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView, T = () => window.LayerTree;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FONTES = [['', 'Padrão do app'], ['system-ui,sans-serif', 'Sem serifa'], ['Georgia,serif', 'Com serifa'], ['ui-monospace,Consolas,monospace', 'Monoespaçada'], ['"Arial Narrow",Roboto Condensed,sans-serif', 'Condensada']];
  const FUNDOS = ['#1e2a3a', '#1f2d24', '#2d2520', '#2a2233', '#332626', '#2d2d1f', '#1f2e2e', '#262626', '#2b2f3a', '#3a2a1e'];
  const CORES = ['#e2e8f0', '#93c5fd', '#86efac', '#fde68a', '#fca5a5', '#c4b5fd', '#f9a8d4', '#fdba74', '#94a3b8', '#ffffff'];
  const alvoDe = (row) => { const m = MV() && MV()._map; if (!m) return null; if (row.dataset.tipo === 'camada') return (m.layers || []).find((l) => l.id === row.dataset.id) || null; const id = row.dataset.no || String(row.dataset.id || '').replace(/^g:/, ''); return T() ? T().no(m, id) : null; };
  function aplicarEm(el, s) {
    if (!el) return; const lab = el.querySelector('.map-layer-name-label') || el;
    /* [363ª] "mesmo diminuindo a altura da linha para abaixo de 38px a altura da linha não é alterada" — só o min-height mudava (o conteúdo
       segurava 38 px): agora a altura é exata (o conteúdo se ajusta e, abaixo de 38 px, perde o respiro de cima/baixo) */
    const h = s && s.altura ? +s.altura : 0; el.style.minHeight = h ? h + 'px' : ''; el.style.height = h ? h + 'px' : ''; el.style.maxHeight = h ? h + 'px' : ''; el.style.boxSizing = h ? 'border-box' : ''; el.style.overflow = h ? 'hidden' : ''; el.style.paddingTop = el.style.paddingBottom = h && h < 38 ? '0px' : '';
    el.style.background = s && s.fundo ? s.fundo : '';
    lab.style.fontFamily = s && s.fonte ? s.fonte : ''; lab.style.fontSize = s && s.tam ? s.tam + 'px' : ''; lab.style.color = s && s.cor ? s.cor : ''; lab.style.fontWeight = s && s.negrito ? '700' : ''; lab.style.fontStyle = s && s.italico ? 'italic' : '';
  }
  function decorar() {
    const lista = document.querySelector('#map-layers-list'); const m = MV() && MV()._map; if (!lista || !m) return;
    /* [362ª] "o botão 'Estilo desta linha' deve ficar na janela de configurações de cada camada, aba ou pasta" — sai das linhas (ficava ao lado
       do 👁) e vai para as janelas de configurações (ver o laço "botão nas janelas de configurações", abaixo). Com a janela de estilo aberta, a
       linha editada mostra a PRÉVIA (antes, a cada 1,5 s a linha voltava ao estilo gravado). */
    lista.querySelectorAll('.camadas-row').forEach((row) => {
      const a = alvoDe(row); if (!a) return;
      if (J && J._alvo === a) aplicarEm(row, J._s); else aplicarEm(row, a.estilo361);
      const velho = row.querySelector(':scope > [data-act="estilo361"]'); if (velho) velho.remove();
    });
    document.querySelectorAll('.camadas-aba[data-aba]').forEach((ab) => { const id = ab.dataset.aba; if (!id) return; const n = T() && T().no(m, id); const s = n && n.estilo361; ab.style.background = s && s.fundo ? s.fundo : ''; ab.style.color = s && s.cor ? s.cor : ''; ab.style.fontFamily = s && s.fonte ? s.fonte : ''; ab.style.fontWeight = s && s.negrito ? '700' : ''; });
    linhaEscavacoes(lista);
  }
  function salvar(rot) { const M = MV(); try { M._saveMap(rot || 'Estilo da camada'); } catch (e) { /* ignora */ } }
  /* ── janela de estilo ── */
  let J = null;
  /** [362ª] altura padrão da linha (o que o app usa sem estilo): medida numa linha sem estilo, ou 28 px */
  function alturaPadrao() { const r = [...document.querySelectorAll('#map-layers-list .camadas-row')].find((x) => !x.style.minHeight); const h = r ? Math.round(r.getBoundingClientRect().height) : 0; return h > 10 ? h : 28; }
  function linhaDe(tipo, id) { const l = document.querySelector('#map-layers-list'); if (!l) return null; return [...l.querySelectorAll('.camadas-row')].find((r) => (tipo === 'camada' ? r.dataset.tipo === 'camada' && r.dataset.id === id : r.dataset.tipo !== 'camada' && (r.dataset.no || String(r.dataset.id || '').replace(/^g:/, '')) === id)) || null; }
  function janelaDe(tipo, id, origem) {
    const m = MV() && MV()._map; if (!m) return; const a = tipo === 'camada' ? (m.layers || []).find((l) => l.id === id) : (T() ? T().no(m, id) : null); if (!a) return;
    const row = linhaDe(tipo, id) || { dataset: { tipo, id, no: id }, getBoundingClientRect: () => (origem ? origem.getBoundingClientRect() : { right: 300, top: 120 }) };
    janela(row, a);
  }
  function janela(row, alvo) {
    if (J) fecharJ(); const a = alvo || alvoDe(row); if (!a) return; const s = Object.assign({}, a.estilo361 || {}), grupo = row.dataset.tipo !== 'camada';
    J = document.createElement('div'); J.className = 'cest361';
    J.style.cssText = 'position:fixed;z-index:2147482500;width:300px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;padding:10px;font:13px system-ui,sans-serif;box-shadow:0 14px 32px rgba(0,0,0,.55)';
    const sw = (lst, k) => '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:3px 0">' + lst.map((c) => '<button type="button" data-cor="' + k + '" data-v="' + c + '" title="' + c + '" style="width:20px;height:20px;border-radius:5px;border:2px solid ' + (s[k] === c ? '#22d3ee' : '#334155') + ';background:' + c + ';cursor:pointer"></button>').join('') + '<input type="color" data-k="' + k + '" value="' + (s[k] || (k === 'fundo' ? '#1b1f27' : '#e2e8f0')) + '" style="width:26px;height:22px;padding:0;border:0;background:none"></div>';
    J.innerHTML = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><b style="flex:1">🎨 Estilo — ' + esc(a.nome || '') + '</b><button type="button" class="icon-btn sm" data-a="x">✕</button></div>'
      + '<label style="display:flex;gap:6px;align-items:center;margin:4px 0">Altura da linha <input type="range" data-k="altura" min="18" max="64" step="1" value="' + (s.altura || alturaPadrao()) + '" style="flex:1"><span data-v-alt>' + (s.altura ? s.altura + ' px' : 'padrão') + '</span></label>'
      + '<div style="display:flex;gap:6px;align-items:center;font-size:12px;opacity:.85;margin:-2px 0 4px"><span style="flex:1">Padrão do app: <b data-pad>' + alturaPadrao() + ' px</b></span><button type="button" class="btn sm secondary" data-a="altpad" title="Volta a altura da linha ao padrão do app (só a altura)">↺ Altura padrão</button></div>'
      + '<label style="display:flex;gap:6px;align-items:center;margin:4px 0">Fonte <select data-k="fonte" style="flex:1;background:#111827;color:#e2e8f0;border:1px solid #334155;border-radius:6px">' + FONTES.map(([v, r]) => '<option value="' + esc(v) + '"' + ((s.fonte || '') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      + '<label style="display:flex;gap:6px;align-items:center;margin:4px 0">Tamanho <input type="number" data-k="tam" min="9" max="24" step="1" value="' + (s.tam || '') + '" placeholder="padrão" style="width:70px;background:#111827;color:#e2e8f0;border:1px solid #334155;border-radius:6px"> px <label style="margin-left:6px"><input type="checkbox" data-k="negrito"' + (s.negrito ? ' checked' : '') + '> negrito</label><label><input type="checkbox" data-k="italico"' + (s.italico ? ' checked' : '') + '> itálico</label></label>'
      + '<div style="margin-top:6px">Cor da fonte</div>' + sw(CORES, 'cor') + '<div style="margin-top:6px">Cor de fundo (tons suaves perto do fundo escuro)</div>' + sw(FUNDOS, 'fundo')
      + (grupo ? '<label style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-heranca> aplicar também às camadas de dentro</label>' : '')
      + '<div style="display:flex;gap:6px;margin-top:8px"><button type="button" class="btn sm" data-a="ok">✓ Aplicar</button><button type="button" class="btn sm secondary" data-a="padrao">↺ Padrão</button></div>';
    J._alvo = a; J._s = s; J._row = row;
    document.body.appendChild(J); const r = row.getBoundingClientRect(); J.style.left = Math.max(6, Math.min(window.innerWidth - 310, r.right + 8)) + 'px'; J.style.top = Math.max(6, Math.min(window.innerHeight - J.offsetHeight - 6, r.top)) + 'px';
    J.addEventListener('pointerdown', (e) => e.stopPropagation()); J.addEventListener('keydown', (e) => e.stopPropagation());
    const previa = () => { const rr = linhaDe(row.dataset.tipo, a.id) || (row.isConnected ? row : null); if (rr) aplicarEm(rr, s); };
    /* [362ª] arrastar a janela pelo título */
    { const cab = J.firstElementChild; cab.style.cursor = 'move'; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const q = J.getBoundingClientRect(), ox = e.clientX - q.left, oy = e.clientY - q.top; const mv = (ev) => { J.style.left = Math.max(0, Math.min(window.innerWidth - 60, ev.clientX - ox)) + 'px'; J.style.top = Math.max(0, Math.min(window.innerHeight - 30, ev.clientY - oy)) + 'px'; }; const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); }; document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); }); }
    J._fab375 = { alt: () => s.altura == null, tudo: () => !a.estilo361 && !Object.keys(s).length };   /* [375ª B] */
    J.addEventListener('input', (e) => { const k = e.target.dataset.k; if (!k) return; if (k === 'altura') { s.altura = +e.target.value; J.querySelector('[data-v-alt]').textContent = s.altura + ' px'; } else if (k === 'tam') s.tam = +e.target.value || null; else if (k === 'cor' || k === 'fundo') s[k] = e.target.value; previa(); });
    J.addEventListener('change', (e) => { const k = e.target.dataset.k; if (k === 'fonte') s.fonte = e.target.value; else if (k === 'negrito' || k === 'italico') s[k] = e.target.checked; previa(); });
    J.addEventListener('click', (e) => { const c = e.target.closest('[data-cor]'); if (c) { s[c.dataset.cor] = c.dataset.v; J.querySelectorAll('[data-cor="' + c.dataset.cor + '"]').forEach((x) => { x.style.borderColor = x === c ? '#22d3ee' : '#334155'; }); previa(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a;
      if (k === 'x') { fecharJ(); return; }   /* [362ª] fechar sem "Aplicar": a prévia sai, volta o estilo gravado */
      if (k === 'altpad') { delete s.altura; const rg = J.querySelector('[data-k="altura"]'); if (rg) rg.value = alturaPadrao(); J.querySelector('[data-v-alt]').textContent = 'padrão'; previa(); return; }
      const m = MV()._map, antes = JSON.stringify(a.estilo361 || null), novo = k === 'padrao' ? null : Object.keys(s).length ? Object.assign({}, s) : null;
      const alvos = [a]; if (grupo && J.querySelector('[data-heranca]') && J.querySelector('[data-heranca]').checked && T()) T().camadasDe(m, a.id).forEach((l) => alvos.push(l));
      const ant = alvos.map((x) => [x, x.estilo361 ? Object.assign({}, x.estilo361) : null]);
      const ap = (v) => { alvos.forEach((x, i) => { const val = v === 'antes' ? ant[i][1] : novo; if (val) x.estilo361 = Object.assign({}, val); else delete x.estilo361; }); salvar('Estilo da camada'); decorar(); };
      try { if (window.History && History.push) History.push({ label: '🎨 Estilo — ' + (a.nome || ''), undo: () => ap('antes'), redo: () => ap('novo') }); } catch (er) { /* ignora */ }
      ap('novo'); void antes; J.remove(); J = null; decorar();
    });
  }
  function fecharJ() { if (J) J.remove(); J = null; decorar(); }
  /* ── [362ª] botão "🎨 Estilo desta linha" nas janelas de configurações da camada (propriedades) e da aba/pasta ── */
  function botaoNasJanelas() {
    const M = MV(); if (!M) return;
    const lp = document.querySelector('.map-layerprops-modal'); const lid = M._layerPropsId362;
    if (lp && lid && !lp.querySelector('[data-est362]')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm'; b.dataset.est362 = '1'; b.style.cssText = 'width:100%;margin:6px 0'; b.textContent = '🎨 Estilo desta linha (altura, fonte, cores)'; b.addEventListener('click', (e) => { e.stopPropagation(); janelaDe('camada', lid, b); }); const h = lp.querySelector('h3, .map-panel-title, .map-panel-header') ; if (h && h.parentNode) h.parentNode.insertBefore(b, h.nextSibling); else lp.insertBefore(b, lp.firstChild); }
    const G = window.GroupLayerSettings, ge = G && G._el, st = G && G._st;
    if (ge && st && !ge.querySelector('[data-est362]')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm'; b.dataset.est362 = '1'; b.style.cssText = 'width:100%;margin:6px 0'; b.textContent = '🎨 Estilo desta linha (altura, fonte, cores)'; b.addEventListener('click', (e) => { e.stopPropagation(); janelaDe('no', st.id, b); }); const h = ge.querySelector('h3, .map-panel-title, .map-panel-header'); if (h && h.parentNode) h.parentNode.insertBefore(b, h.nextSibling); else ge.insertBefore(b, ge.firstChild); }
  }
  (function gancho(k) { const M = MV(); if (!M || !M._openLayerPropertiesPanel) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (M._lp362) return; M._lp362 = true; const f0 = M._openLayerPropertiesPanel; M._openLayerPropertiesPanel = function (id) { this._layerPropsId362 = id; const r = f0.apply(this, arguments); setTimeout(botaoNasJanelas, 0); return r; }; })(0);
  setInterval(botaoNasJanelas, 600);
  /* ── linha das escavações ── */
  function linhaEscavacoes(lista) {
    const on = cfg().camadasEscavacoes361 === true;   /* [363ª] padrão: desligada */ let el = lista.parentElement && lista.parentElement.querySelector(':scope > .cesc361');
    if (!on) { if (el) el.remove(); return; }
    const m = MV() && MV()._map; const tem = !!(m && ((m.subsolo && m.subsolo.celulas && m.subsolo.celulas.length) || (m.tijolos && m.tijolos.length)));
    const vis = cfg().subsolo2DMostrar360 !== false, op = cfg().subsolo2DOpac360 != null ? +cfg().subsolo2DOpac360 : 100;
    if (!el) {
      el = document.createElement('div'); el.className = 'cesc361';   /* [367ª] sem 'map-layer-row': não é uma camada (a janela Camadas ligava cliques em todas as linhas e quebrava) */ el.style.cssText = 'display:flex;gap:6px;align-items:center;padding:3px 8px;border-bottom:1px dashed rgba(148,163,184,.3)';
      el.innerHTML = '<span class="map-layer-name-label" style="flex:1">⛏️ Escavações e blocos <small data-n style="opacity:.6"></small></span><input type="range" min="0" max="100" step="5" data-op style="width:70px" title="Opacidade na planta"><button type="button" class="icon-btn sm" data-vis title="Mostrar/ocultar na planta"></button>';
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
      el.querySelector('[data-vis]').addEventListener('click', (e) => { e.stopPropagation(); try { MapConfig.set({ subsolo2DMostrar360: !(cfg().subsolo2DMostrar360 !== false) }); } catch (er) { /* ignora */ } MV()._redrawDirty = true; setTimeout(decorar, 60); });
      el.querySelector('[data-op]').addEventListener('input', (e) => { try { MapConfig.set({ subsolo2DOpac360: +e.target.value }); } catch (er) { /* ignora */ } MV()._redrawDirty = true; });
      lista.parentElement.insertBefore(el, lista);
    }
    const setTx = (q, t) => { const x = el.querySelector(q); if (x && x.textContent !== t) x.textContent = t; }; setTx('[data-vis]', vis ? '👁️' : '🚫'); const r = el.querySelector('[data-op]'); if (document.activeElement !== r) r.value = op;
    setTx('[data-n]', tem ? '' : '(nenhuma no mapa)'); el.style.opacity = tem ? '1' : '.6';
  }
  /* [362ª] "A janela 'Camadas', ao dar dois cliques [...] fica toda hora atualizando e a seção 'Escavações e blocos' fica desaparecendo e
     reaparecendo. A lista [...] deve ficar intacta. A janela não precisa ficar sendo reconstruída a todo momento." — o observador olhava a
     página INTEIRA (qualquer mudança em qualquer lugar refazia a decoração da janela). Agora só reage a mudanças DENTRO da lista e não
     reage às próprias mudanças (estilos e a linha das escavações). */
  const mo = new MutationObserver((l) => { if (!l.some((x) => [...x.addedNodes, ...x.removedNodes].some((n) => n.nodeType === 1 && !(n.classList && n.classList.contains('cesc361'))))) return; decorar(); });   /* [363ª] na hora (antes de a tela ser pintada): a linha com altura própria não pisca mais para a altura padrão */
  let alvoMo = null;
  setInterval(() => { const l = document.querySelector('#map-layers-list'), p = l && l.parentElement; if (p && p !== alvoMo) { mo.disconnect(); alvoMo = p; mo.observe(p, { childList: true, subtree: true }); decorar(); } }, 500);
  setInterval(decorar, 1500);
  /* [375ª B] já está de fábrica? → o botão ↺ fica esmaecido (js/fabrica-375.js) */
  (window.FABRICA375 = window.FABRICA375 || []).push(['.cest361 [data-a="altpad"]', () => !!J && J._fab375.alt()], ['.cest361 [data-a="padrao"]', () => !!J && J._fab375.tudo()]);
  window.CamadasEstilo361 = { janelaDe, fecharJ, alturaPadrao, decorar, janela, FUNDOS };
})();
