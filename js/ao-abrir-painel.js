/* js/ao-abrir-painel.js — [332ª] window.AoPainel332(fn): roda fn NA HORA em que uma janela de propriedades (.map2d-props-panel) aparece.
 *
 * Pedido (verbatim): "Ao acessar a janela de propriedades do objeto Parede, os botões bem no topo acabam surgindo depois. Faça com que
 * surjam ao mesmo tempo."
 * Os acréscimos das janelas de propriedades (📋 Copiar, 🚩 Não verificado, faces A/B, ⇄ trocar faces / outras faces, 🚪 Marco e folha)
 * eram feitos por uma checagem periódica (0,4–0,5 s): a janela abria e eles entravam um instante depois. Agora um MutationObserver chama
 * os mesmos acréscimos no mesmo quadro em que a janela (ou o conteúdo dela) é posto na página — antes de o navegador pintar; a checagem
 * periódica continua como rede de segurança. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const fns = []; let agendado = false;
  const rodar = () => { agendado = false; fns.forEach((f) => { try { f(); } catch (e) { /* ignora */ } }); };
  const toca = (n) => n && n.nodeType === 1 && (n.classList.contains('map2d-props-panel') || (n.querySelector && n.querySelector('.map2d-props-panel')) || (n.closest && n.closest('.map2d-props-panel')));
  function ligar() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', ligar); return; }
    new MutationObserver((lista) => {
      if (agendado) return;
      for (const m of lista) { for (const n of m.addedNodes) { if (toca(n)) { agendado = true; queueMicrotask(rodar); return; } } }
    }).observe(document.body, { childList: true, subtree: true });
  }
  ligar();
  window.AoPainel332 = (f) => { if (typeof f === 'function') fns.push(f); };
})();
