/* js/medidas-profundidade.js — [347ª rodada] MEDIDAS DA TRENA 3D ESCONDIDAS ATRÁS DE PAREDES E PISOS PELO PRÓPRIO DESENHO (profundidade da GPU)
 * (window.MedidasProfundidade347).
 *
 * Pedido (verbatim): "No 'Ver em 3D', deixando as medidas ativadas, mesmo elas estando debaixo dos pisos, acabam aparecendo, fica uns
 * pontilhados. Fica mais evidente quando a resolução está mais baixa, por exemplo, 500 x 300. [...] É uns pontilhados no meio da tela."
 *
 * Causa: as peças das medidas (trechos da linha, pontas e ponto médio) são desenhadas sem teste de profundidade (depthTest:false, para não
 * sumirem dentro da superfície em que estão encostadas) e a ocultação "Visibilidade: só se visível" é feita com raios contra as malhas de mira —
 * por partes (até ~48 raios por quadro), só contra o que é clicável e não contra as malhas assadas/fundidas (pisos e lajes assados ficam de
 * fora). Os trechos de trás dos pisos/paredes que o raio não pegou continuavam aparecendo como pontinhos.
 *
 * O que faz: com "Visibilidade: só se visível", as peças das medidas passam a usar o teste de profundidade da própria GPU (exato por pixel,
 * contra TUDO o que foi desenhado: pisos, lajes, paredes, malhas assadas), com um deslocamento de profundidade (polygonOffset) que as puxa um
 * pouquinho para a frente — encostadas numa superfície continuam aparecendo, atrás dela somem. Os rótulos de texto seguem o teste por raios.
 * Com "Visibilidade: sempre", fica como antes (através de tudo).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const seVisivel = () => (cfg().trena3DVisibilidade || 'seVisivel') === 'seVisivel';
  let ultN = -1, ultModo = null;
  function aplicar() {
    const V = window.View3D, T3 = V && V._trena3D, g = T3 && T3._trena3DGroup; if (!g) return;
    /* [372ª] contava os nós das medidas (2 varreduras do grupo inteiro a cada 0,4 s — 44 mil nós no IF-mapa); agora usa a versão do índice da cena */
    const modo = seVisivel(), IC = window.IndiceCena372; let n = 0; if (IC) n = IC.versaoDe(g) + ':' + g.children.length; else g.traverse(() => { n++; });
    if (n === ultN && modo === ultModo) return; ultN = n; ultModo = modo;
    g.traverse((o) => {
      if (!o.isMesh || !o.material) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach((m) => {
        if (m.userData.dt347 == null) { if (m.depthTest !== false) return; m.userData.dt347 = true; }
        const quer = modo; if (m.depthTest === quer && m.polygonOffset === quer) return;
        m.depthTest = quer; m.polygonOffset = quer; m.polygonOffsetFactor = quer ? -2 : 0; m.polygonOffsetUnits = quer ? -8 : 0; m.needsUpdate = true;
      });
      if (modo) o.renderOrder = Math.max(o.renderOrder || 0, 5);
    });
  }
  setInterval(() => { try { aplicar(); } catch (e) { /* ignora */ } }, 400);
  window.MedidasProfundidade347 = { aplicar };
})();
