/* js/porta-cor-unica.js — [347ª rodada] PORTA: UM CAMPO SÓ PARA A COR DA FOLHA, COM BOTÃO "↺ De fábrica" (window.PortaCorUnica347).
 *
 * Pedido (verbatim): "Sobre o objeto Porta, acabou ficando dois campos que se referem à cor: o campo 'Cor da folha' e 'Cor'. Acaba ficando
 * confuso, pois, mesmo o campo Cor, não surtindo efeito na folha da porta, ainda sim fica ativa e modificável. No campo que define a cor da
 * folha da porta, deve ter um botão para retornar à cor padrão (de fábrica)."
 *
 * Causa: "Cor" (colorRGB, de sempre) e "Cor da folha" (corFolha334, 334ª) conviviam; nas portas com folha de madeira o 3D usa só a Cor da folha,
 * e o botão "Folha com a cor do modelo" só aparecia depois de trocar a cor.
 *
 * O que faz: quando a janela da porta tem "Cor da folha", o campo "Cor" (e o "Cor padrão" de baixo) some; trocar a Cor da folha grava também a
 * cor do desenho 2D (colorRGB), para as duas nunca divergirem; ao lado do campo fica sempre o botão "↺ De fábrica" (volta à cor do modelo, nas
 * duas). Portas sem "Cor da folha" (grade, metal) continuam com o campo "Cor".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const rgb = (h) => { const n = parseInt(String(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => {
      const cf = pn.querySelector('.mg334 input[data-k="corFolha334"]'), cor = pn.querySelector('#porta-cor'), reset = pn.querySelector('#porta-cor-reset');
      if (!cf) { if (cor) cor.closest('label').style.display = ''; if (reset) reset.style.display = ''; return; }
      if (cor) cor.closest('label').style.display = 'none'; if (reset) reset.style.display = 'none';
      const velho = pn.querySelector('.mg334-c0'); if (velho) velho.style.display = 'none';
      if (cf._pcu347) return; cf._pcu347 = true;
      const M = pn.closest('#view3d-root, .view3d-wrap') && window.View3D && View3D._map ? View3D : window.MapView;
      const porta = () => { const map = (window.MapView && MapView._map) || (window.View3D && View3D._map); return map && (map.portas || []).find((x) => String(x.id) === pn.dataset.entityId); };
      cf.addEventListener('change', () => { const d = porta(); if (!d) return; d.colorRGB = rgb(cf.value); try { (window.MapView && MapView._saveMap) ? MapView._saveMap('🎨 Cor da folha') : DB.saveMap(MapView._map); } catch (e) { /* ignora */ } });
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm'; b.textContent = '↺ De fábrica'; b.title = 'Volta a folha (e o desenho 2D) para a cor do modelo da porta';
      b.style.cssText = 'margin-left:6px;padding:1px 6px;font-size:11px';
      b.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation(); const d = porta(); if (!d) return;
        const v = pn.querySelector('.mg334-c0'); delete d.colorRGB;
        if (v) v.click(); else { d.corFolha334 = null; try { MapView._saveMap('🎨 Cor da folha de fábrica'); } catch (er) { /* ignora */ } }
        try { (window.MapView && MapView._doorPanelApi && MapView._doorPanelApi.refresh) && MapView._doorPanelApi.refresh(d); } catch (er) { /* ignora */ }
      });
      cf.parentNode.insertBefore(b, cf.nextSibling); void M;
    });
  }
  setInterval(rodar, 350);
  window.PortaCorUnica347 = { rodar };
})();
