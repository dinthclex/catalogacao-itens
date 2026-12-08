/* js/portas-duas-folhas.js — [330ª] duplo clique (Ver em 3D, Modo Navegação) na folha certa das portas de duas folhas.
 *
 * Pedido (verbatim): "Sobre o objeto Porta, portas que tem duas folhas, o dois cliques, no 'Modo Navegação', no 'Ver em 3D', deve
 * funcionar na folha que abre/fecha. A não ser que as duas folhas abram ao mesmo tempo."
 *
 * Antes, as duas folhas eram "a porta" para o clique: dois cliques na folha que fica parada abria/fechava a OUTRA. Agora o raio da mira
 * decide qual folha foi acertada:
 *   • Porta 5 (metal amarela de 2 folhas com X): com "Abrir as duas folhas" (padrão) as duas abrem juntas, como antes; desligado, dois
 *     cliques na 2ª folha abre/fecha só ela (anguloFolha2 0 ↔ 90°, animada em tempo real) e na 1ª, só a 1ª.
 *   • Porta 1 de 2 folhas (azul com visor oval, dupla): dois cliques na folha estreita solta/prende o ferrolho e abre/fecha só ela
 *     (folhaSecundariaAberta); na folha do visor, só ela.
 *   • As portas de metal (amarela 1/2 folhas, cadeado, veneziana…) já faziam isso desde a 181ª (js/objecttypes/porta-metal.js).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const mapas = () => { const V = window.View3D; return [V && V._map, V && V._engine && V._engine.mapData, window.MapView && MapView._map].filter(Boolean); };
  function gravar(id, patch) {
    const vistos = new Set();
    mapas().forEach((m) => (m.portas || []).forEach((d) => { if (d.id === id && !vistos.has(d)) { vistos.add(d); Object.assign(d, patch); } }));
    const V = window.View3D; try { if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ }
  }
  const avisar = (msg) => { try { if (window.Utils && Utils.toast) Utils.toast(msg, { duration: 1800 }); } catch (e) { /* ignora */ } };
  const cfgP5 = (el) => Object.assign({ ambasFolhas: true }, el.portaModelo || {});
  function duploClique(view) {
    const eng = view && view._engine; if (!eng || !eng.centerRay || !eng.THREE) return false;
    const T = eng.THREE, ray = eng.centerRay(view._camera), rc = new T.Raycaster(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize(), 0.05, 6);
    const alvos = [];
    /* Porta 5: as duas folhas (só quando NÃO abrem juntas) */
    if (eng._doorRuntime) eng._doorRuntime.forEach((rt, id) => {
      if (!rt.folha2_265 || !rt.leafMesh) return; const el = (eng.mapData.portas || []).find((d) => d.id === id); if (!el) return;
      if (cfgP5(el).ambasFolhas !== false && el.ambasFolhas !== false) return;   /* abrem ao mesmo tempo: o clique normal já serve */
      alvos.push({ el, obj: rt.folha2_265.mesh, folha: 2, p5: true, rt }); alvos.push({ el, obj: rt.leafMesh, folha: 1, p5: true, rt });
    });
    /* Porta dupla com folha estreita (portas-reais): a folha estreita marcada */
    const sec = (eng._pickMeshes || []).filter((o) => o.userData && o.userData.folhaSec330);
    sec.forEach((o) => { const el = (eng.mapData.portas || []).find((d) => d.id === o.userData.folhaSec330); if (el) alvos.push({ el, obj: o, folha: 2, p5: false }); });
    if (!alvos.length) return false;
    let melhor = null; alvos.forEach((a) => { const h = rc.intersectObject(a.obj, true)[0]; if (h && (!melhor || h.distance < melhor.h.distance)) melhor = { h, a }; });
    if (!melhor) return false;
    try { const geral = eng.pickFromRay(ray.origin, ray.dir); if (geral && geral.ref && geral.ref.id !== melhor.a.el.id && geral.t != null && geral.t < melhor.h.distance - 0.05) return false; } catch (e) { /* ignora */ }
    const { el, folha, p5, rt } = melhor.a;
    if (p5) {
      if (folha === 2) { const ang = rt.folha2_265 ? rt.folha2_265.ang : (+el.anguloFolha2 || 0), novo = ang > 45 ? 0 : 90; gravar(el.id, { anguloFolha2: novo }); avisar(novo ? '🚪 2ª folha aberta' : '🚪 2ª folha fechada'); }
      else return false;   /* 1ª folha: o duplo clique de sempre (o script da porta) abre/fecha só ela */
      return true;
    }
    const ab = !el.folhaSecundariaAberta; gravar(el.id, { folhaSecundariaAberta: ab });
    avisar(ab ? '🚪 Folha estreita aberta (ferrolho solto)' : '🚪 Folha estreita fechada (ferrolho preso)');
    try { const V = window.View3D; if (V && V._afterMapMutated) V._afterMapMutated(); else if (V && V._rebuild) V._rebuild(); } catch (e) { /* ignora */ }   /* a folha estreita é estática: refaz a cena */
    return true;
  }
  (function gancho() {
    const V = window.View3D; if (!V || typeof V._dispatchMouseHit3D !== 'function') { setTimeout(gancho, 500); return; } if (V._duasFolhas330) return; V._duasFolhas330 = true;
    const d0 = V._dispatchMouseHit3D;
    V._dispatchMouseHit3D = function (evento) { if (evento === 'DoubleClick') { try { if (duploClique(this)) return; } catch (e) { console.warn('[portas de 2 folhas]', e); } } return d0.apply(this, arguments); };
  })();
  window.PortasDuasFolhas330 = { duploClique };
})();
