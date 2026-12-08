/* =====================================================================================================================
 * js/mapa2d-reedicao-segura.js — [294ª rodada, 26/10/2026] O OBJETO EM REEDIÇÃO (GIZMO) NUNCA SAI DO MAPA GRAVADO
 *
 * Pedido (verbatim): "Ao trocar a bandeira de uma medida de amarela (em loco) para roxa (de referência), um objeto piso, que estava em outra
 * camada, desapareceu."
 *
 * Causa (reproduzida): clicar num piso (também teto, telha, retículo, imagem…) abre o gizmo de reedição — o objeto SAI de map.objects e vive
 * no rascunho (_formaDraft.reedit) até a edição terminar. Abrir a janela de uma medida não terminava a reedição; trocar a bandeira grava o
 * mapa (DB.saveMap) — sem o piso — e avisa o 3D (que refaz a cena sem ele). O piso "sumia" do 3D e do banco: bastava recarregar.
 * Correções:
 *   1. qualquer gravação do mapa aberto no 2D durante uma reedição leva junto o objeto em reedição (na posição/forma de antes do gizmo
 *      — a nova entra quando a edição for concluída);
 *   2. abrir a janela de OUTRO elemento (medida, parede, porta, janela, texto, pino de item ou outro objeto) conclui antes a reedição em
 *      andamento — como já acontecia ao clicar fora.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  function instalar() {
    const MV = window.MapView, DB = window.DB; if (!MV || !DB || typeof DB.saveMap !== 'function') return false; if (DB._reedicaoSegura) return true; DB._reedicaoSegura = true;
    /* 1. gravação com o objeto em reedição */
    const s0 = DB.saveMap;
    DB.saveMap = function (mapObj, opts) {
      try {
        const fd = MV._formaDraft, re = fd && fd.reedit;
        if (re && mapObj && MV._map && mapObj.id === MV._map.id) {
          const obj = re.ref && re.ref.id === re.id ? re.ref : re.orig, lista = mapObj.objects || [];
          if (obj && !lista.some((o) => o && o.id === re.id)) {
            /* o objeto do painel (ref) pode estar com campos já mudados; a geometria fica a de antes do gizmo (orig) até concluir */
            const grava = Object.assign({}, obj, re.orig ? { x: re.orig.x, y: re.orig.y, largura: re.orig.largura, profundidade: re.orig.profundidade, angulo: re.orig.angulo, pisoPoligono: re.orig.pisoPoligono } : {});
            if (grava.pisoPoligono === undefined) delete grava.pisoPoligono;
            arguments[0] = Object.assign({}, mapObj, { objects: lista.concat([grava]) });
          }
        }
      } catch (e) { console.warn('[2D] gravação durante a reedição', e); }
      return s0.apply(this, arguments);
    };
    /* 2. abrir a janela de outro elemento conclui a reedição */
    const concluir = (mv, idAlvo) => { const fd = mv._formaDraft; if (fd && fd.reedit && fd.reedit.id !== idAlvo) { try { return mv._finalizeFormaDraft(); } catch (e) { /* ignora */ } } return null; };
    ['_openMedidaPanel', '_openWallPanel', '_openDoorPanel', '_openWindowPanel', '_openTextPanel', '_openItemPinPanel'].forEach((k) => {
      const f = MV[k]; if (typeof f !== 'function' || f._reedicao294) return;
      MV[k] = function () { const p = concluir(this, null); if (p && typeof p.then === 'function') { const args = arguments; return p.then(() => f.apply(this, args), () => f.apply(this, args)); } return f.apply(this, arguments); };
      MV[k]._reedicao294 = true;
    });
    const o0 = MV._openObjectPanel;
    if (typeof o0 === 'function' && !o0._reedicao294) {
      MV._openObjectPanel = async function (obj) { const p = concluir(this, obj && obj.id); if (p && typeof p.then === 'function') { try { await p; } catch (e) { /* ignora */ } } return o0.apply(this, arguments); };
      MV._openObjectPanel._reedicao294 = true;
    }
    return true;
  }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500); }
})();
