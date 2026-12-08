/* js/teclas-presas.js — [347ª rodada] NENHUMA TECLA "PRESA" NO VER EM 3D (window.TeclasPresas347).
 *
 * Pedido (verbatim): "Ao acessar o 'Modo simples' e depois sair, no 'Ver em 3D', o botão 'S' (que move o personagem para trás) ficou 'preso'.
 * verifique a sistemática de retorno e previna que algum botão fique 'preso' (como se estivesse apertado)."
 *
 * Causa: o Ver em 3D guarda as teclas apertadas (View3D._keys) pelo keydown/keyup da página. O Modo simples é uma página dentro de um iframe:
 * a tecla foi apertada no 3D e SOLTA dentro do iframe (ou o foco foi para o iframe com ela apertada) — o keyup nunca chegou ao 3D, e o S
 * continuou "apertado" ao voltar. O mesmo acontece ao trocar de janela (Alt+Tab) com uma tecla apertada.
 *
 * O que faz: esquece todas as teclas (e zera a velocidade de andar) quando a página perde o foco, quando a aba fica oculta, quando o foco vai
 * para um iframe (Modo simples, visualizador, computador simulado), quando o iframe fecha e quando o ponteiro do mouse é solto (Esc).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  function limpar() {
    const V = window.View3D; if (!V || !V._keys) return;
    if (!Object.keys(V._keys).some((k) => V._keys[k])) return;
    V._keys = {}; if (V._vel) { V._vel.x = 0; V._vel.z = 0; }
  }
  window.addEventListener('blur', limpar);
  window.addEventListener('focus', limpar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) limpar(); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) limpar(); });
  let iframesAntes = 0;
  setInterval(() => {
    const a = document.activeElement; if (a && a.tagName === 'IFRAME') limpar();
    const n = document.querySelectorAll('iframe').length; if (n !== iframesAntes) { iframesAntes = n; limpar(); }
  }, 200);
  window.TeclasPresas347 = { limpar };
})();
