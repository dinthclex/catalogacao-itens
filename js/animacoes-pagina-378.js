/* =====================================================================================================================
 * js/animacoes-pagina-378.js — [378ª] ANIMAÇÕES SEM FIM DA PÁGINA POR CIMA DO 3D (window.AnimacoesPagina378)
 *
 * Pedido (literal): "tornar fluido (sem travadinhas) a experiência".
 *
 * CAUSA MEDIDA: uma única animação de CSS sem fim à vista (a faixa "Clique para interagir com o cenário 3D" pulsando, o ponto vermelho da
 * gravação de passos…) faz o navegador recompor a página inteira a cada 1/60 s, mesmo que o 3D só tenha um quadro novo 4 vezes por segundo.
 * Sem placa de vídeo essa composição é feita pelo processador, que é o mesmo que desenha o 3D: 333 → 233 ms por quadro só de parar a pulsação.
 *
 * O QUE FAZ: com o Ver em 3D aberto e desenhado por software, uma animação sem fim que já rodou 4 s termina a volta em que está e para (o elemento
 * fica como é). Indicadores de carregamento (barras e rodinhas) não são tocados: eles somem sozinhos.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.AnimacoesPagina378) return;
  const est = { paradas: 0, nomes: {} }, vistas = new WeakMap(), CARGA = /boot|preparo|esq347|spin|gira|slide|varre|import|loading|pbg|desce/i;
  function conferir() {
    if (document.hidden || !window.IndiceCena372 || !IndiceCena372.visivel3D() || !window.CelulaUnica378 || !CelulaUnica378.porSoftware(window.View3D && View3D._engine)) return;
    const ag = performance.now(); let L; try { L = document.getAnimations(); } catch (e) { return; }
    for (const a of L) {
      if (a.playState !== 'running' || !a.effect || !a.effect.getComputedTiming) continue; const t = a.effect.getComputedTiming(), nome = a.animationName || a.id || ''; if (t.iterations !== Infinity || CARGA.test(nome)) continue;
      const t0 = vistas.get(a); if (t0 == null) { vistas.set(a, ag); continue; } if (ag - t0 < 4000) continue;
      try { a.effect.updateTiming({ iterations: Math.max(1, (t.currentIteration || 0) + 1) }); est.paradas++; est.nomes[nome] = (est.nomes[nome] || 0) + 1; } catch (e) { vistas.set(a, ag + 1e9); }
    }
  }
  setInterval(conferir, 2500);
  window.AnimacoesPagina378 = { est, conferir };
})();
