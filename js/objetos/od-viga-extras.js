/* =====================================================================================================================
 * js/objetos/od-viga-extras.js — PROJEÇÕES E ABERTURAS NA VIGA.
 *
 * Histórico: [252ª] até 2 projeções por face (obj.vigaProj) e uma abertura (obj.vigaAbertura), montadas em partes.
 * [255ª] Pedido: "Sobre o objeto viga, as mesmas opções que tem para o objeto pilar deve ter para o objeto viga. Apenas as referências dos
 * campos devem ser de acordo [...] 'direita' e 'esquerda'." A viga passa a usar o mesmo sólido único do pilar (od-reentrancias.js: corpo −
 * entalhes ∪ projeções − aberturas), as mesmas listas (volumes, aberturas com giro, várias projeções por face) e os mesmos snaps
 * (od-pilar-viga-itens.js), com 'esquerda'/'direita' nos rótulos. Este módulo só acrescenta a seção de projeções ao painel da viga.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.PecaItens) return;
  function instalar() { return !!(window.PilarProjecoes && window.PilarProjecoes.instalarEm && window.PilarProjecoes.instalarEm('viga')); }
  instalar(); document.addEventListener('DOMContentLoaded', instalar); [1200, 3000, 6000].forEach((t) => setTimeout(instalar, t));
  window.VigaExtras = { instalar, cfg: (o) => window.PecaItens.projecoes(o), abCfg: (o) => window.PecaItens.aberturas(o) };
})();
