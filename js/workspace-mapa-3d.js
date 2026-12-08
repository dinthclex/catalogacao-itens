/* js/workspace-mapa-3d.js — [332ª] no Workspace (tela dividida), o "Ver em 3D" acompanha a troca de mapa.
 *
 * Pedido (verbatim): "Ao trocar o mapa, a tela 'Ver em 3D' deve acompanhar a troca. Atualmente, estando a tela dividida (modo Workspace,
 * em que isso é possível), ao trocar de mapa, o 'Ver em 3D' fica exibindo o mapa que estava antes, tendo que trocar a tela e voltar para
 * que atualize."
 * Quando o mapa atual muda (DB.setCurrentMap) e o Ver em 3D está montado num bloco da página mostrando OUTRO mapa, ele é desmontado e
 * montado de novo no mesmo bloco com o mapa novo (o mesmo que trocar de tela e voltar). Fora do Workspace (3D em tela cheia) nada muda.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  let emCurso = false;
  async function acompanhar(id) {
    const V = window.View3D; if (!V || emCurso || !id) return;
    if (!V._running || !(window.App && App.currentView === 'workspace')) return;   /* só no Workspace, com o 3D montado num bloco */
    const c = V._container; if (!c || !c.isConnected || !V._map || V._map.id === id) return;
    emCurso = true;
    try { V.unmount(); await V.mount(c, { ambienteId: id }); } catch (e) { console.warn('[Workspace] 3D acompanhando o mapa:', e); } finally { emCurso = false; }
  }
  (function gancho() {
    const D = window.DB; if (!D || typeof D.setCurrentMap !== 'function') { setTimeout(gancho, 300); return; } if (D._ws332) return; D._ws332 = true;
    const s0 = D.setCurrentMap;
    D.setCurrentMap = async function (id) { const r = await s0.apply(this, arguments); setTimeout(() => acompanhar(id), 0); return r; };
  })();
  window.WorkspaceMapa3D332 = { acompanhar };
})();
