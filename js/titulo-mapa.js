/* =====================================================================================================================
 * js/titulo-mapa.js — [285ª rodada, 24/10/2026] NOME DO MAPA ATIVO no cabeçalho da "Visualização 3D".
 *
 * Pedido: "Estando o cabeçalho da tela aparente (onde fica o texto 'Visualização 3D'), deve aparecer ao lado direito o nome do mapa ativo. Assim
 * como ficou em 'Mapa'->'Fotos'." → etiqueta pequena e translúcida logo depois do título (#view-title), só enquanto o título é o do 3D; some
 * junto com o cabeçalho (ESC) porque mora dentro dele. Atualiza ao trocar de mapa.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const ID = 'view-title-mapa285';
  const css = document.createElement('style');
  css.textContent = '#' + ID + '{margin-left:8px;font-size:12px;font-weight:500;color:var(--text-dim,#a8b0bd);background:rgba(127,127,127,.12);border:1px solid var(--border,#3a4250);border-radius:999px;padding:2px 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34vw;align-self:center;flex:0 1 auto}';
  document.head.appendChild(css);
  function nomeMapa() {
    try { const m = (window.View3D && View3D._map) || (window.MapView && MapView._map); return (m && (m.nome || m.name)) || ''; } catch (e) { return ''; }
  }
  function atualizar() {
    const t = document.getElementById('view-title'); if (!t) return;
    let el = document.getElementById(ID);
    const no3D = /Visualização 3D/.test(t.textContent || '') && !!(document.querySelector('.view3d-wrap') || (window.App && App.currentView === 'ver3d'));
    const nome = no3D ? nomeMapa() : '';
    if (!nome) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('span'); el.id = ID; }
    if (el.previousElementSibling !== t) t.insertAdjacentElement('afterend', el);
    const txt = '🗺️ ' + nome; if (el.textContent !== txt) { el.textContent = txt; el.title = 'Mapa ativo: ' + nome; }
  }
  setInterval(atualizar, 800);
  document.addEventListener('DOMContentLoaded', atualizar);
  window.TituloMapa285 = { atualizar };
})();
