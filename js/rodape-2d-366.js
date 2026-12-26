/* js/rodape-2d-366.js — [366ª rodada, lote 2] RODAPÉ DO MAPA 2D configurável + seção "Cabeçalho e rodapé do mapa 2D" (window.Rodape2D366)
 *
 * Pedidos (resumidos, na ordem da mensagem):
 *  • "O botão das unidades deve poder ter o texto completo ou a abreviação (cm/m, pol, px). O padrão deve ser a abreviação 'cm/m'. Deve ter a
 *    opção somente de cm ou somente de m. O dropup deve conter as opções de acordo, mas [...] permanecer com o texto completo."
 *  • "'X: -- Y: --' deve poder ocultar/mostrar o 'X:' e o 'Y:' [...] ocultar/mostrar as unidades junto aos números, com uma restrição: não deve
 *    poder ocultar as unidades com a opção 'cm/m' automático, só com a opção somente cm ou m. O padrão continua sendo 'X: 3cm Y: -1.56m'.
 *    Os eixos devem ser X e Z."
 *  • Gizmo (XZ vermelho/azul, Y verde): "sempre visível em algum lugar (padrão, logo antes do 'X: -- Z: --'), oculto, ou acompanhando a
 *    informação da seleção".
 *  • "O valor do zoom deve ficar sem o texto 'Zoom:' (padrão sem)."
 *  • Configurações 2D organizadas: uma seção só para o cabeçalho e o rodapé, com "restaurar o padrão de fábrica" por região e de tudo.
 * Guardado neste navegador (localStorage 'rodape366'; a unidade escolhida em 'unidade366'). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Rodape2D366) return;
  const LS = 'rodape366', LSU = 'unidade366';
  const PAD = { unidadeTexto: 'abrev', rotulosXZ: true, unidadeNosNumeros: true, gizmo: 'fixo', zoomTexto: false };
  let cache = null;
  const cfg = () => { if (cache) return cache; try { cache = Object.assign({}, PAD, JSON.parse(localStorage.getItem(LS) || '{}') || {}); } catch (e) { cache = Object.assign({}, PAD); } return cache; };
  const set = (patch) => { const c = Object.assign({}, cfg(), patch); cache = c; try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) { /* ignora */ } aplicar(true); };
  const MV = () => window.MapView;
  const UNID = ['pixels', 'polegadas', 'centimetros_metros', 'centimetros', 'metros'];
  const unidadeSalva = () => { try { const u = localStorage.getItem(LSU); return UNID.indexOf(u) >= 0 ? u : null; } catch (e) { return null; } };
  const lembrarUnidade = (u) => { try { localStorage.setItem(LSU, u); } catch (e) { /* ignora */ } aplicar(true); };
  /* unidade fixa = um número sem unidade continua sem ambiguidade (cm/m automático troca de unidade no 1 m: aí a unidade é obrigatória) */
  const unidadeFixa = (u) => u !== 'centimetros_metros';
  const semUnidade = (M) => { const c = cfg(); return !c.unidadeNosNumeros && unidadeFixa(M._displayUnit); };
  function num(M, m) { let t = M._formatLength ? M._formatLength(m) : m.toFixed(2) + 'm'; if (semUnidade(M)) t = t.replace(/\s*(px|pol|cm|m)$/, ''); return t; }
  function coords(M, w) { const c = cfg(), a = num(M, w.x), b = num(M, w.y); return c.rotulosXZ ? 'X: ' + a + ' Z: ' + b : a + '  ' + b; }
  function vazio() { return cfg().rotulosXZ ? 'X: — Z: —' : '—  —'; }

  /* ── gizmo ── */
  const GIZMO = '<svg width="58" height="20" viewBox="0 0 58 20" aria-hidden="true" style="vertical-align:middle">'
    + '<circle cx="5" cy="5" r="2" fill="#94a3b8"/><path d="M5 5H21" stroke="#ef4444" stroke-width="2"/><path d="M21 1.5L26 5L21 8.5Z" fill="#ef4444"/><text x="27" y="8" font-size="7" fill="#ef4444" font-family="sans-serif">X</text>'
    + '<path d="M5 5V15" stroke="#3b82f6" stroke-width="2"/><path d="M1.5 14L5 19L8.5 14Z" fill="#3b82f6"/><text x="9" y="18" font-size="7" fill="#3b82f6" font-family="sans-serif">Z</text>'
    + '<path d="M44 17V6" stroke="#22c55e" stroke-width="2"/><path d="M40.5 7L44 2L47.5 7Z" fill="#22c55e"/><text x="48" y="10" font-size="7" fill="#22c55e" font-family="sans-serif">Y</text><path d="M39 17.5h10" stroke="#94a3b8" stroke-width="1"/></svg>';
  const css = document.createElement('style'); css.id = 'rod366-css';
  css.textContent = '#bbm-sel-gizmo360{display:none!important}#bbm-gizmo366{display:inline-flex;align-items:center;padding:0 2px;flex:none}'
    + 'body.zoomsemtexto366 .bbm-zoom-rot366{display:none}'
    + '#tbm-dir363 .tbm-cab{border-left:1px solid var(--border,#3a4250);padding-left:6px;margin-left:2px}#tbm-row1 .tbm-toggle-cluster{border-left:1px solid var(--border,#3a4250);padding-left:6px}'
    + '.cr366-grupo{border:1px solid var(--border,#3a4250);border-radius:10px;padding:6px 10px 10px;margin:12px 0}.cr366-grupo>h4{margin:4px 0 6px;font-size:14px}'
    + '.cr366-lin{display:flex;gap:8px;align-items:center;justify-content:space-between;font-size:12.5px;margin:3px 0}.cr366-lin select{max-width:62%}'
    + '.cr366-rest{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}';
  (document.head || document.documentElement).appendChild(css);
  const vis = (el) => !!(el && el.isConnected && !el.classList.contains('hidden') && el.style.display !== 'none');
  function gizmo() {
    const esq = document.getElementById('bbm-row-left'), co = document.getElementById('bbm-coords-readout'); if (!esq || !co) return;
    let g = document.getElementById('bbm-gizmo366');
    if (!g) { g = document.createElement('span'); g.id = 'bbm-gizmo366'; g.className = 'bbm-field'; g.title = 'Eixos do mapa: X → para a direita (vermelho), Z ↓ para baixo na planta (azul), Y ↑ altura (verde) — os mesmos do 3D e dos Δ do "✋ Deslocar seleção". Onde ele aparece: Configurações 2D › Cabeçalho e rodapé › Rodapé.'; g.innerHTML = GIZMO; }
    const m = cfg().gizmo;
    if (m === 'oculto') { if (g.style.display !== 'none') g.style.display = 'none'; if (!g.isConnected) esq.insertBefore(g, co); return; }
    if (m === 'selecao') {
      const sel = document.getElementById('bbm-selection-readout'), dl = document.getElementById('bbm-sel-delta'), intel = document.getElementById('bbm-intel366');
      const ancora = document.body.classList.contains('intel366') && intel ? intel : sel; if (ancora && g.nextElementSibling !== ancora) esq.insertBefore(g, ancora);
      const d = vis(sel) || (dl && !dl.classList.contains('hidden')) || (document.body.classList.contains('intel366') && sel && !sel.classList.contains('hidden')) ? '' : 'none'; if (g.style.display !== d) g.style.display = d; return;
    }
    if (g.nextElementSibling !== co) esq.insertBefore(g, co); if (g.style.display) g.style.display = '';
  }
  /* ── aplicar: textos do rodapé ── */
  let ultSig = '';
  function aplicar(forca) {
    const M = MV(), c = cfg(); document.body.classList.toggle('zoomsemtexto366', !c.zoomTexto);
    try { gizmo(); } catch (e) { /* ignora */ }
    if (!M) return;
    const sig = JSON.stringify(c) + '|' + M._displayUnit;
    if (!forca && sig === ultSig) return; ultSig = sig;
    try { if (M._syncUnitBtn366) M._syncUnitBtn366(); } catch (e) { /* ignora */ }
    try { if (M._updateBottombarMapa) M._updateBottombarMapa(); } catch (e) { /* ignora */ }
    try { const co = document.getElementById('bbm-coords-readout'); if (co && !M._bottombarMouseCss && co.textContent !== vazio()) co.textContent = vazio(); } catch (e) { /* ignora */ }
    secaoSync();
  }
  setInterval(() => aplicar(false), 500);
  document.addEventListener('pointerover', () => { try { gizmo(); } catch (e) { /* ignora */ } }, { passive: true });

  /* ── Configurações 2D: tudo do cabeçalho e do rodapé num lugar só ── */
  const opt = (v, t, a) => '<option value="' + v + '"' + (v === a ? ' selected' : '') + '>' + t + '</option>';
  function htmlRodape() {
    const c = cfg(), M = MV(), u = (M && M._displayUnit) || unidadeSalva() || 'centimetros_metros', pode = unidadeFixa(u);
    return '<h5 class="mc-subtitulo" style="margin-top:6px">📏 Rodapé: unidade, coordenadas, gizmo e zoom</h5>'
      + '<label class="cr366-lin"><span>Unidade</span><select data-r="unidade">' + opt('centimetros_metros', 'centímetros/metros (automático)', u) + opt('centimetros', 'só centímetros', u) + opt('metros', 'só metros', u) + opt('polegadas', 'polegadas', u) + opt('pixels', 'pixels', u) + '</select></label>'
      + '<label class="cr366-lin"><span>Texto do botão da unidade</span><select data-r="unidadeTexto">' + opt('abrev', 'Abreviação: cm/m, cm, m, pol, px (padrão)', c.unidadeTexto) + opt('completo', 'Texto completo: "Unidade: centímetros/metros"', c.unidadeTexto) + '</select></label>'
      + '<label class="cr366-lin"><span>Rótulos "X:" e "Z:" nas coordenadas</span><input type="checkbox" data-r="rotulosXZ"' + (c.rotulosXZ ? ' checked' : '') + '></label>'
      + '<label class="cr366-lin" title="Com centímetros/metros automático a unidade troca no 1 m, então ela não pode sair dos números. Escolha só centímetros, só metros, polegadas ou pixels para poder ocultá-la."><span>Unidade junto dos números' + (pode ? '' : ' <small style="opacity:.7">(só com uma unidade fixa)</small>') + '</span><input type="checkbox" data-r="unidadeNosNumeros"' + (c.unidadeNosNumeros || !pode ? ' checked' : '') + (pode ? '' : ' disabled') + '></label>'
      + '<label class="cr366-lin"><span>Gizmo dos eixos (X, Z, Y)</span><select data-r="gizmo">' + opt('fixo', 'Sempre visível, antes de "X: — Z: —" (padrão)', c.gizmo) + opt('selecao', 'Junto da informação da seleção', c.gizmo) + opt('oculto', 'Oculto', c.gizmo) + '</select></label>'
      + '<label class="cr366-lin"><span>Texto "Zoom:" antes do valor</span><input type="checkbox" data-r="zoomTexto"' + (c.zoomTexto ? ' checked' : '') + '></label>';
  }
  function htmlRestaurar() {
    return '<h5 class="mc-subtitulo" style="margin-top:12px">↺ Arranjo de fábrica dos botões</h5>'
      + '<div style="font-size:12px;opacity:.8">Volta os botões (lugar, ordem, ocultos e espelhos) como vieram no app. Por região ou tudo de uma vez; Ctrl+Z desfaz.</div>'
      + '<div class="cr366-rest"><button type="button" class="btn secondary sm" data-rest="cabecalho">↺ Cabeçalho</button><button type="button" class="btn secondary sm" data-rest="rodape">↺ Rodapé</button><button type="button" class="btn secondary sm" data-rest="lateral">↺ Lateral (gaveta e Ferramentas)</button><button type="button" class="btn secondary sm" data-rest="janelas">↺ Janelas</button><button type="button" class="btn danger sm" data-rest="tudo">↺ Tudo</button></div>';
  }
  function secaoSync() { const g = document.getElementById('cr366-rodape'); if (g && !g.contains(document.activeElement)) { const h = htmlRodape(); if (g._h !== h) { g._h = h; g.innerHTML = h; } } }
  function secao() {
    const be = document.getElementById('be335-sec'); if (!be) return;
    let grupo = document.getElementById('cr366-sec');
    if (!grupo) {
      grupo = document.createElement('div'); grupo.id = 'cr366-sec'; grupo.className = 'cr366-grupo';
      grupo.innerHTML = '<h4>🧩 Cabeçalho e rodapé do mapa 2D</h4><div id="cr366-botoes"></div><div id="cr366-rodape"></div><div id="cr366-linha"></div><div id="cr366-rest">' + htmlRestaurar() + '</div>';
      be.parentNode.insertBefore(grupo, be);
      grupo.addEventListener('change', (e) => {
        const i = e.target, k = i.dataset && i.dataset.r; if (!k) return;
        if (k === 'unidade') { const M = MV(); if (M && M._bottombarMapaEl) { const it = document.querySelector('#bbm-unit-dropdown .bbm-unit-dropdown-item[data-unit="' + i.value + '"]'); if (it) it.click(); else { M._displayUnit = i.value; lembrarUnidade(i.value); } } else lembrarUnidade(i.value); setTimeout(() => { const g = document.getElementById('cr366-rodape'); if (g) { g._h = ''; secaoSync(); } }, 50); return; }
        set({ [k]: i.type === 'checkbox' ? i.checked : i.value });
        const g = document.getElementById('cr366-rodape'); if (g) { g._h = ''; setTimeout(secaoSync, 0); }
      });
      grupo.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-rest]'); if (!b) return; e.preventDefault(); const r = b.dataset.rest;
        if (r === 'tudo' && !window.confirm('Voltar TODOS os botões (cabeçalho, rodapé, lateral, janelas e os soltos na tela) ao arranjo de fábrica?')) return;
        try { if (window.BotoesEspelho362 && BotoesEspelho362.restaurarRegiao) BotoesEspelho362.restaurarRegiao(r); else if (window.BarrasEditor335) BarrasEditor335.restaurarFabrica(); } catch (er) { console.warn('[366] restaurar', er); }
        if (r === 'rodape' || r === 'tudo') { try { localStorage.removeItem(LS); cache = null; aplicar(true); } catch (er) { /* ignora */ } }
        if (r === 'cabecalho' || r === 'tudo') { try { localStorage.removeItem('desc363'); } catch (er) { /* ignora */ } }
      });
    }
    const bt = document.getElementById('cr366-botoes'); if (be.parentElement !== bt) bt.appendChild(be);
    const c3 = document.getElementById('c363-sec'), ln = document.getElementById('cr366-linha'); if (c3 && c3.parentElement !== ln) ln.appendChild(c3);
    const ro = document.getElementById('cr366-rodape'); if (ro && !ro.firstChild) secaoSync();
  }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 700);
  window.Rodape2D366 = { cfg, set, coords, vazio, unidadeSalva, lembrarUnidade, aplicar, PAD };
  try { Object.defineProperty(window, '__rod366', { value: true }); } catch (e) { /* ignora */ }
  /* MapView._coordsVazio366 (lido pelo _updateBottombarMapa quando o cursor sai do mapa) */
  (function ligar(n) { const M = MV(); if (M) { M._coordsVazio366 = vazio; return; } if (n < 200) setTimeout(() => ligar(n + 1), 300); })(0);
})();
