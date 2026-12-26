/* js/dom-sem-churn-366.js — [366ª] "Os botões devem ficar nas suas posições, sem precisar ficar 'reconstruindo a tela' a todo momento.
 * Causando essas piscadas ou trocas rápidas de posição." (Mapa › Fotos, Galeria e "verifique se isso está acontecendo nas outras telas")
 *
 * Pelo padrão do DOM, classList.add() de uma classe que JÁ está no elemento e classList.remove() de uma que NÃO está regravam o atributo
 * class mesmo assim: o navegador registra uma mudança, recalcula o estilo daquele pedaço da página e os observadores de mudança acordam.
 * Dezenas de laços do app (botões do canto, rodapé, cabeçalho, fileiras das fotos…) fazem isso várias vezes por segundo por segurança —
 * a medição desta rodada achou ~10 "remontagens" por segundo com a tela parada. Aqui o add/remove só mexe quando muda alguma coisa.
 * Comportamento idêntico para quem chama (mesmo resultado final); carregado antes de todos os outros scripts. JavaScript puro, file:///.
 */
(function () {
  'use strict';
  const P = window.DOMTokenList && DOMTokenList.prototype; if (!P || P._semChurn366) return;
  const add0 = P.add, rem0 = P.remove;
  P.add = function () { for (let i = 0; i < arguments.length; i++) { const t = arguments[i]; if (typeof t !== 'string' || !t || /\s/.test(t) || !this.contains(t)) return add0.apply(this, arguments); } };
  P.remove = function () { for (let i = 0; i < arguments.length; i++) { const t = arguments[i]; if (typeof t !== 'string' || !t || /\s/.test(t) || this.contains(t)) return rem0.apply(this, arguments); } };
  P._semChurn366 = true;
})();
