/* =====================================================================================================================
 * js/janelas-livres.js — [243ª rodada, 14/10/2026] JANELAS SOLTAS NO WORKSPACE — window.JanelasLivres.
 *
 * Pedido: "Deve haver um outro subtítulo para definir se estando no modo 'Workspace', as janelas de uma Tela podem sair de dentro da
 * Tela, podendo ser movidas por toda a área de telas divididas do app. Por padrão deve ficar ativada. Assim, a janela não fica presa e
 * sendo cortada pela divisão de telas." (Configurações do app › Mapa, 3D e aparelho › 🧩 Workspace)
 *
 * Por que ficavam presas: cada divisão (.bsp-leaf-body) tem transform: translateZ(0) — truque que confina os overlays de tela cheia do
 * Foto/Organizar — e overflow; com isso o "position: fixed" das janelas passa a ser relativo à divisão e tudo que sai dela é cortado.
 * Tirar o transform quebraria aqueles overlays, então aqui a JANELA é que sai: no primeiro arraste pela barra de título (.map-panel-head)
 * ela é levada para o <body> na mesma posição de tela (os eventos e as referências do código continuam os mesmos — o elemento é o mesmo)
 * e daí pode ir para qualquer lugar do app. Quando a tela de origem é escondida ou fechada, a janela acompanha (some/fecha).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  let ligado = true;
  const J = {
    definir(v) { ligado = v !== false; },
    ligado: () => ligado && !document.body.classList.contains('classic-mode-active'),
  };
  try { if (window.DB && DB.getSetting) DB.getSetting('workspaceJanelasLivres', true).then((v) => { ligado = v !== false; }).catch(() => {}); } catch (e) { /* sem banco ainda */ }

  const ehFixo = (el) => { try { return getComputedStyle(el).position === 'fixed'; } catch (e) { return false; } };
  function soltar(janela, leaf) {
    const r = janela.getBoundingClientRect();
    janela.__origem = leaf;
    document.body.appendChild(janela);
    Object.assign(janela.style, { left: r.left + 'px', top: r.top + 'px', right: 'auto', bottom: 'auto', width: r.width + 'px' });
    janela.classList.add('janela-livre');
    const z = parseInt(getComputedStyle(janela).zIndex, 10); if (!(z >= 900)) janela.style.zIndex = '900';   /* acima das divisões */
  }
  /* captura: roda antes do arraste do próprio painel (que então mede a posição já relativa à janela do navegador) */
  document.addEventListener('pointerdown', (e) => {
    if (!J.ligado()) return;
    const head = e.target && e.target.closest && e.target.closest('.map-panel-head'); if (!head) return;
    if (e.target.closest('.map-panel-close, button, input, select, textarea')) return;
    let janela = head.parentElement; while (janela && janela !== document.body && !ehFixo(janela)) janela = janela.parentElement;
    if (!janela || janela === document.body || janela.parentElement === document.body) return;
    const leaf = janela.closest('.bsp-leaf-body'); if (!leaf) return;
    soltar(janela, leaf);
  }, true);
  /* a janela acompanha a tela de onde saiu: tela escondida → janela escondida; tela fechada → janela fechada */
  setInterval(() => {
    document.querySelectorAll('body > .janela-livre').forEach((j) => {
      const o = j.__origem; if (!o) return;
      if (!o.isConnected) { j.remove(); return; }
      const visivel = o.offsetParent !== null || o.getClientRects().length > 0;
      if (!visivel && !j.dataset.ocultaMestre) { j.dataset.ocultaMestre = j.style.display || '-'; j.style.display = 'none'; }
      else if (visivel && j.dataset.ocultaMestre) { j.style.display = j.dataset.ocultaMestre === '-' ? '' : j.dataset.ocultaMestre; delete j.dataset.ocultaMestre; }
    });
  }, 800);
  window.JanelasLivres = J;
})();
