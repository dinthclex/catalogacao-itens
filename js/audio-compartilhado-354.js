/* js/audio-compartilhado-354.js — [354ª] UM contexto de áudio para o app inteiro (window.AudioCompartilhado354).
 *
 * Pedido (verbatim): "No mapa 2D, ao clicar em um objeto pela primeira vez para selecioná-lo, depois de ter recarregado a página, dá uma
 * travada significativa. Demora uns 12s ou mais para responder. [...] Verifique o que está acontecendo, aplique otimização e informe o que houve."
 *
 * O que o perfil mostrou: no 1º clique depois de recarregar, o navegador libera o som (a política de autoplay só deixa criar/retomar áudio
 * depois de um gesto). Nesse clique o app criava um AudioContext próprio por sistema (motor, TV/monitor CRT, rádios, piano, campainha,
 * trens… são 21 lugares que fazem `new AudioContext()`). No Windows, cada contexto novo abre o dispositivo de som do sistema — com alguns
 * drivers isso leva centenas de milissegundos ou segundos CADA UM, tudo dentro do mesmo clique. O Chrome também avisa a partir de 6 contextos.
 * Agora todos recebem o MESMO contexto (criado uma vez só): `new AudioContext()` devolve o compartilhado e `close()` nele não faz nada (quem
 * "fecha" só para de usar). Nada muda para quem toca som: nós, ganhos e destinos funcionam igual.
 * Precisa carregar ANTES dos outros scripts. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const Orig = window.AudioContext || window.webkitAudioContext; if (!Orig || Orig._compartilhado354) return;
  let unico = null; const estat = { pedidos: 0, criadoEmMs: null };
  function Compartilhado(opc) {
    estat.pedidos++;
    if (unico && unico.state !== 'closed') return unico;
    const t0 = performance.now(); unico = opc ? new Orig(opc) : new Orig(); estat.criadoEmMs = Math.round(performance.now() - t0);
    const fechar0 = unico.close && unico.close.bind(unico);
    unico.close = function () { return Promise.resolve(); };   /* compartilhado: ninguém fecha o dos outros */
    unico._fecharDeVerdade354 = fechar0;
    return unico;
  }
  Compartilhado.prototype = Orig.prototype; Compartilhado._compartilhado354 = true; Compartilhado.Original = Orig;
  try { window.AudioContext = Compartilhado; if (window.webkitAudioContext) window.webkitAudioContext = Compartilhado; } catch (e) { /* ignora */ }
  window.AudioCompartilhado354 = { estat, contexto: () => unico, Original: Orig };
})();
