/* js/ui-366.js — [366ª rodada, lote 1] ajustes gerais de interface (window.UI366). JavaScript global puro; funciona em file:///.
 *
 * Pedidos (literais, mensagem da 366ª):
 *  • Janela 'Ferramentas': "há um pouco de dificuldade de acertar a região para poder redimensioná-la verticalmente. Está muito pequena essa
 *    região. Na janela 'Camadas', já é possível redimensionar verticalmente de modo mais simples" / "Deixe o texto do título da janela na
 *    mesma linha do ícone e do botão de 'Fechar'. Assim como a janela 'Camadas'."
 *    CAUSA: a janela Ferramentas tem overflow:hidden e as alças de redimensionar ficam 12 px PARA FORA da borda (como na Camadas, que não
 *    corta o que passa da borda) — a alça de baixo estava toda cortada; sobrava só o canto. E o título "🧰 Ferramentas" quebrava em 2 linhas
 *    (janela de 147 px).
 *  • Janela de propriedades: "o botão de fechar [...] Deve ficar no canto superior direito. E não deve ficar saltando de posição. [...]
 *    minimizei [...] cliquei e arrastei e soltei algumas vezes e o botão de fechar ficava mudando de posição" / "ao clicar e arrastar a janela
 *    de propriedades para movê-la, uma barra horizontal acabou sendo criada dentro dessa janela. Havia elementos selecionados (textos) no
 *    entorno. [...] não deve ter barra de rolagem horizontal, apenas vertical."
 *    CAUSA: com texto selecionado, arrastar puxa a seleção e o navegador ROLA a janela na horizontal (overflow-x:hidden ainda deixa rolar por
 *    seleção/foco) — o conteúdo inteiro (cabeçalho junto) andava para o lado e o ✕ parecia trocar de lugar. Agora overflow-x:clip (não rola
 *    de jeito nenhum), a seleção de texto é limpa ao pegar o cabeçalho e o cabeçalho deixa os botões presos no canto de cima.
 *  • Ver em 3D: "os botões 'Debug', 'Mochila' e 'Minimapa' [...] devem ficar visíveis apenas no 'Ver em 3D'. Quando se abre a tela das
 *    'configurações do app', apenas o botão 'Mochila' está sendo ocultado" / "Ao se acessar as 'configurações 3D', o botão Debug e minimapa
 *    ficam clicáveis ainda e o botão 'mochila' não. Verifique o que melhor se aplica [...] e defina isso para os demais".
 *    CAUSA: 🐞 e 🗺️ tinham z-index 2147483000 (acima de qualquer janela); a 🎒 tinha 40. Regra única agora: os três ficam na camada do 3D;
 *    com uma janela que cobre a tela (Configurações do app, Configurações 3D centralizada, outras janelas com fundo escuro) eles somem; com
 *    as Configurações 3D soltas (📌, o 3D continua usável atrás) eles continuam visíveis e clicáveis.
 *  • "Ao aparecer uma notificação e clicar nela, o botão do cabeçalho do 'Ver em 3D' acabou recebendo o clique. Deve ter ordem de captura do
 *    clique." — a notificação deixava o clique atravessar (pointer-events:none, de propósito numa rodada antiga). Agora quem está por cima
 *    recebe o clique: a notificação o consome (e o ✕ continua fechando).
 */
(function () {
  'use strict';
  if (window.UI366) return;
  const css = document.createElement('style'); css.id = 'ui366-css';
  css.textContent = [
    /* Ferramentas: título numa linha, alças alcançáveis (como na Camadas) */
    '#map-toolsidebar{overflow:visible!important}',
    '#map-toolsidebar>.map-panel-head,#map-toolsidebar-head{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:4px}',
    '#map-toolsidebar-head>span{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#map-toolsidebar-head>button{flex:0 0 auto}',
    '#map-toolsidebar>.map-panel-resize-handle.dir-s{bottom:-8px!important;height:16px!important;z-index:6}',
    '#map-toolsidebar>.map-panel-resize-handle.dir-n{top:-8px!important;height:12px!important;z-index:6}',
    '#map-toolsidebar>.map-panel-resize-handle.dir-e{right:-8px!important;width:14px!important;z-index:6}',
    '#map-toolsidebar>.map-panel-resize-handle.dir-w{left:-8px!important;width:14px!important;z-index:6}',
    /* janela de propriedades: nunca rola na horizontal; botões do cabeçalho presos no canto de cima à direita */
    '.map2d-props-panel,.v3d-obj-props{overflow-x:clip!important}',
    '.map2d-props-panel>.map-panel-head{flex-wrap:nowrap!important;align-items:center}',
    '.map2d-props-panel>.map-panel-head>button{flex:0 0 auto;align-self:flex-start;margin-top:2px}',
    '.map2d-props-panel>.map-panel-head>.map-panel-close{margin-left:2px}',
    /* notificação recebe o clique */
    '#toast-host{z-index:2147483100!important}#toast-host .toast{pointer-events:auto!important;cursor:default}',
    /* botões do canto do 3D: na camada do 3D; somem atrás de janelas que cobrem a tela */
    '#v3d-trena3d-debug-botao-tela,#v3d-minimapa-botao339,#inv281b{z-index:40!important}',
    'body.sobreposto366 #v3d-trena3d-debug-botao-tela,body.sobreposto366 #v3d-minimapa-botao339,body.sobreposto366 #inv281b{visibility:hidden!important;pointer-events:none!important}',
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  /* notificação: o clique fica nela (não atravessa para o que está por baixo) */
  ['pointerdown', 'mousedown', 'click', 'pointerup'].forEach((n) => document.addEventListener(n, (e) => {
    const t = e.target && e.target.closest && e.target.closest('#toast-host .toast'); if (!t) return;
    /* [369ª lote 2] "nenhum dos botões que aparecem nas notificações está funcionando" — CAUSA: este ouvinte é de CAPTURA no document, e o
       stopPropagation() aqui parava o clique ANTES de ele chegar ao botão (o ✕ e os botões de ação nunca recebiam o clique). Agora o clique
       segue até o botão e só não passa da notificação para o que está por baixo (ouvinte na própria notificação, na volta). */
    if (e.target.closest('.toast-fechar, button, a')) { if (!t.__bolha369) { t.__bolha369 = true; ['pointerdown', 'mousedown', 'click', 'pointerup'].forEach((n2) => t.addEventListener(n2, (ev) => ev.stopPropagation())); } return; }
    e.stopPropagation(); if (n !== 'pointerdown') e.preventDefault();
  }, true));

  /* janela de propriedades: limpa a seleção ao pegar o cabeçalho e desfaz qualquer rolagem horizontal */
  document.addEventListener('pointerdown', (e) => {
    const h = e.target && e.target.closest && e.target.closest('.map2d-props-panel > .map-panel-head, .v3d-obj-props .map-panel-head'); if (!h || e.target.closest('input,textarea,select,button')) return;
    try { const s = window.getSelection(); if (s && s.rangeCount && !s.isCollapsed) s.removeAllRanges(); } catch (er) { /* ignora */ }
  }, true);
  document.addEventListener('scroll', (e) => { const p = e.target; if (p && p.classList && (p.classList.contains('map2d-props-panel') || p.classList.contains('v3d-obj-props')) && p.scrollLeft) p.scrollLeft = 0; }, true);

  /* janelas que cobrem a tela → os botões do canto do 3D somem */
  const vis = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  function sobreposto() {
    const so = document.getElementById('settings-fullscreen-overlay'); if (vis(so)) return true;
    for (const b of document.querySelectorAll('body > .modal-backdrop')) { if (!b.classList.contains('mc365-solto') && !b.querySelector('.mapconfig-sheet') /* [375ª D] com as Configurações 3D abertas eles continuam aparecendo: ficam abaixo do fundo escurecido, como o cabeçalho */ && vis(b) && getComputedStyle(b).pointerEvents !== 'none') return true; }
    return false;
  }
  setInterval(() => { try { const s = sobreposto(); if (document.body.classList.contains('sobreposto366') !== s) document.body.classList.toggle('sobreposto366', s); } catch (e) { /* ignora */ } }, 250);
  window.UI366 = { sobreposto };
})();
