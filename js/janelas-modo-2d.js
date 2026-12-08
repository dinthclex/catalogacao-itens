/* ============================================================================================================================================
 * js/janelas-modo-2d.js — [348ª rodada] JANELAS QUE VOLTAM AO ENTRAR NO "MODO DESENHO" DO 2D (window.JanelasModo2D348)
 *
 * Pedido literal: "No mapa 2D, ao clicar no botão de alternância entre os modos (do 'Modo Navegação' para o 'Modo Desenho'), mesmo a janela
 * 'Camadas' estando fechada, acaba reaparecendo. Se não tiver configuração para isso nas 'configurações 2D' ainda, implemente. Deve ser
 * possível definir se as janelas 'Ferramentas' e 'Histórico' devem voltar."
 *
 * Causa: MapView._toggleNavMode fecha Camadas/Cores/Histórico ao ir para o Modo Navegação e, ao voltar para o Modo Desenho, SEMPRE abria a
 *   janela Camadas (sem lembrar se ela estava fechada).
 * O que faz: ao sair do Modo Desenho guarda quais janelas estavam abertas; ao voltar, cada janela segue a escolha das Configurações 2D ›
 *   "🪟 Janelas ao voltar para o Modo Desenho": "como estavam" (padrão), "sempre abrir" ou "não abrir" — para Camadas, Ferramentas e
 *   Histórico (janelasModo348 = { camadas, ferr, hist }).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.JanelasModo2D348) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const JAN = [['camadas', '🗂️ Camadas'], ['ferr', '🧰 Ferramentas'], ['hist', '🕘 Histórico']];
  const modo = (k) => { const m = (cfg().janelasModo348 || {})[k]; return m === 'sempre' || m === 'nunca' ? m : 'lembrar'; };
  const PADRAO = { camadas: true, ferr: true, hist: false };   /* sem registro (1ª vez): como o app fazia */
  let guardado = null;
  function estado(MV) { return { camadas: !!MV._layersPanelEl, ferr: MV._toolsidebarVisible !== false, hist: !!(window.History && History._panelEl) }; }
  function aplicar(MV) {
    const quer = {}; JAN.forEach(([k]) => { const m = modo(k); quer[k] = m === 'sempre' ? true : m === 'nunca' ? false : (guardado && k in guardado ? guardado[k] : PADRAO[k]); });
    try { if (quer.camadas && !MV._layersPanelEl) MV._openLayersPanel(); else if (!quer.camadas && MV._layersPanelEl) MV._closeLayersPanel(); } catch (e) { /* ignora */ }
    try {
      MV._toolsidebarVisible = !!quer.ferr;
      const tb = MV._container && MV._container.querySelector('#map-toolsidebar'); if (tb) tb.classList.toggle('map2d-toolsidebar-hidden', !quer.ferr);
      const bt = document.getElementById('tbm-toolsidebar'); if (bt) bt.classList.toggle('active', !!quer.ferr);
    } catch (e) { /* ignora */ }
    try { if (window.History) { if (quer.hist && !History._panelEl) History.openPanel(); else if (!quer.hist && History._panelEl) History.closePanel(); } } catch (e) { /* ignora */ }
  }
  function instalar() {
    const MV = window.MapView; if (!MV || typeof MV._toggleNavMode !== 'function') return false; if (MV._toggleNavMode._jm348) return true;
    const t0 = MV._toggleNavMode;
    MV._toggleNavMode = function () {
      const ia = !this._navMode;   /* estava no Modo Desenho → vai para a Navegação */
      if (ia) guardado = estado(this);
      const r = t0.apply(this, arguments);
      if (!this._navMode && !this._fotoPlacementSavedPanelStates) {   /* voltou ao Modo Desenho */
        aplicar(this); setTimeout(() => { if (!this._navMode) aplicar(this); }, 60);   /* a Camadas abre de forma assíncrona: confere de novo */
      }
      return r;
    };
    MV._toggleNavMode._jm348 = true;
    return true;
  }
  let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 300) clearInterval(iv); }, 300);

  /* Configurações 2D › 🪟 Janelas ao voltar para o Modo Desenho */
  setInterval(() => {
    const sh = document.querySelector('.mapconfig-sheet--2d'); if (!sh || sh.querySelector('#mc-janelas348')) return;
    const ref = sh.querySelector('input[name="mc-render2d"]'); const sec0 = ref ? ref.closest('.mapconfig-section') : sh.querySelector('.mapconfig-section'); if (!sec0) return;
    const s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-janelas348';
    const sel = (k) => '<select data-k="' + k + '"><option value="lembrar"' + (modo(k) === 'lembrar' ? ' selected' : '') + '>como estavam</option><option value="sempre"' + (modo(k) === 'sempre' ? ' selected' : '') + '>sempre abrir</option><option value="nunca"' + (modo(k) === 'nunca' ? ' selected' : '') + '>não abrir</option></select>';
    s.innerHTML = '<h4>🪟 Janelas ao voltar para o Modo Desenho</h4><span class="d" style="display:block;margin-bottom:6px">Ao passar do 🧭 Modo Navegação para o ✏️ Modo Desenho, cada janela volta como estava antes (padrão), abre sempre ou não abre.</span>'
      + JAN.map(([k, nome]) => '<label class="field" style="display:flex;gap:8px;align-items:center;margin:3px 0"><span style="min-width:130px">' + nome + '</span>' + sel(k) + '</label>').join('');
    sec0.parentNode.insertBefore(s, sec0.nextSibling);
    s.addEventListener('change', (e) => { const i = e.target.closest('[data-k]'); if (!i) return; const o = Object.assign({}, cfg().janelasModo348 || {}); o[i.dataset.k] = i.value; try { MapConfig.set({ janelasModo348: o }); } catch (er) { /* ignora */ } });
  }, 900);
  /* [348ª] "coloque os quatro botões juntos no cabeçalho da grade do mapa 2D, à direita. Os outros 4 botões que tem ali devem ficar à esquerda."
   * — botões das janelas (🗂️ Camadas, 🧰 Ferramentas, 🕘 Histórico, 🎨 Cores) juntos no fim (direita) do grupo; os demais (Scripts, Console,
   * Novo cubo, Buscar) antes deles, na ordem em que estavam. Um respiro separa os dois grupos. */
  const JANELAS_IDS = ['map-layers', 'tbm-toolsidebar', 'tbm-history', 'map-cores'];
  setInterval(() => {
    const row = document.querySelector('.tbm-toggle-cluster-row'); if (!row) return;
    const bts = JANELAS_IDS.map((id) => row.querySelector(':scope > #' + id)).filter(Boolean); if (!bts.length) return;
    const filhos = [...row.children], fim = filhos.slice(-bts.length);
    if (fim.length === bts.length && fim.every((b, i) => b === bts[i])) return;
    bts.forEach((b) => row.appendChild(b));
    bts.forEach((b, i) => { b.style.marginLeft = i === 0 ? '10px' : ''; });
  }, 600);
  window.JanelasModo2D348 = { instalar, aplicar, estado, modo };
})();
