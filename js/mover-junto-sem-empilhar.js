/* js/mover-junto-sem-empilhar.js — [347ª rodada] "MOVER TUDO JUNTO" SEM EMPILHAR OBJETOS: nem durante, nem logo depois de desligar
 * (window.MoverJuntoSemEmpilhar347).
 *
 * Pedido (verbatim): "Para evitar que os pisos fiquem em alturas mais elevadas, ao usar o recurso de 'Mover tudo junto' das pastas e abas, os
 * snaps de um objeto ficar em cima do outro devem ficar desligados enquanto se movimenta todos os objetos e logo quando se desligada o recurso
 * de 'Mover tudo junto'. Pois, logo que desligar, pode acabar fazendo a elevação indesejada dos objetos, por exemplo, os objetos piso."
 *
 * Causa: durante o modo, Mapping.recalcularElevacao já não empilhava (321ª). Mas o 2D e o 3D guardam a "última posição vista" de cada objeto
 * (MapView._elevPos e a linha de base do motor) e, ao desligar o modo, a 1ª checagem via todos os objetos "mudados de lugar" e recalculava o
 * apoio de cada um — um piso encontrava outro piso da própria pasta embaixo e subia para o topo dele.
 *
 * O que faz: com o modo ligado e por 3 s depois de desligar, o empilhamento automático (snap de um objeto em cima do outro) fica desligado; ao
 * desligar, a "última posição vista" do 2D é refeita com as posições novas (o que foi movido junto não conta como "mudou de lugar").
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  let ativo = false, ate = 0;
  const ligadoAgora = () => { try { const mv = window.MapView; if (mv && mv._moverJuntoAtivo && mv._moverJuntoAtivo()) return true; } catch (e) { /* ignora */ } return !!document.querySelector('.mtjPainel3D, .mtjFaixa'); };
  function rebase() {
    try { const mv = window.MapView; if (mv && mv._map) { mv._elevPos = new WeakMap(); (mv._map.objects || []).forEach((o) => mv._elevPos.set(o, { x: o.x, y: o.y })); } } catch (e) { /* ignora */ }
  }
  setInterval(() => {
    const a = ligadoAgora();
    if (a) { ativo = true; ate = performance.now() + 3000; return; }
    if (ativo) { ativo = false; ate = performance.now() + 3000; rebase(); }
  }, 120);
  const bloqueado = () => ativo || performance.now() < ate || ligadoAgora();
  function instalar() {
    const M = window.Mapping; if (!M || !M.recalcularElevacao) return false; if (M._mjse347) return true; M._mjse347 = true;
    const r0 = M.recalcularElevacao; M.recalcularElevacao = function () { if (bloqueado()) return false; return r0.apply(this, arguments); };
    return true;
  }
  window.MoverJuntoSemEmpilhar347 = { bloqueado, rebase };
  let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 200) clearInterval(iv); }, 200);
})();
