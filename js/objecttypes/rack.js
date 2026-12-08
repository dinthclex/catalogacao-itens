/* js/objecttypes/rack.js
 * Primeiro tipo migrado pro registro de `js/objecttypes/object-type-
 * registry.js` (ver comentário grande lá pro contrato completo) -- molde
 * pros próximos tipos a migrar.
 *
 * Malha 3D: reaproveita `Engine3D.prototype._buildRackMesh` (já isolado em
 * `js/engine3d-rede-mesh.js`, RODADA de modularização anterior) -- este
 * arquivo só MOVE O PONTO DE DECISÃO ("é um Rack? então usa este builder")
 * do `if` fixo que existia dentro de `engine3d.js` (`_buildOneObjectMeshCore`)
 * pra um registro independente. `matchesMesh3D` é uma cópia EXATA da
 * condição que estava no `if` original, pra preservar 100% o
 * comportamento (inclusive o fallback pra caixa genérica quando
 * `window.RackModular`/`RackModularView3D` não carregaram).
 *
 * Desenho 2D e hit-test do Rack usam o caminho GENÉRICO por forma
 * (`_drawFormaShape`, `forma:'retangulo'`) -- não têm código dedicado hoje,
 * por isso `matchesDraw2D`/`hitTest2D` não são registrados aqui. Quando
 * um comportamento 2D específico do Rack for adicionado no futuro, entra
 * neste mesmo arquivo (é o único lugar que precisa mudar).
 */
class RackObjectType {
  matchesMesh3D(obj, perfil) {
    return obj.tipo === 'rack' && perfil.shape === 'box' && !!window.RackModular && !!window.RackModularView3D;
  }

  buildMesh3D(engine, obj, perfil, baseY, wireframe, colWireframe) {
    engine._buildRackMesh(obj, perfil, baseY, wireframe, colWireframe);
  }

  /* [352ª] "Sobre o rack, deve ser possível alterar a cor (o padrão é preto), mantendo o aspecto metálico." — atalhos de cor (o campo Cor geral
   *  do painel continua valendo para qualquer cor); a malha usa material metálico (js/engine3d-rede-mesh.js). */
  panelHtml(obj) {
    const C = [['', 'Preto (padrão)', '#1c1e22'], ['#8d939b', 'Cinza', '#8d939b'], ['#e6e7e3', 'Branco', '#e6e7e3'], ['#cdbf9f', 'Bege', '#cdbf9f'], ['#2f4f7a', 'Azul', '#2f4f7a']];
    return '<div class="map-panel-section rack352"><div class="map-panel-section-title">🎨 Cor do rack (metálica)</div><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + C.map(([v, t, h]) => '<button type="button" class="btn sm rack352-cor" data-cor="' + v + '" title="' + t + '" style="display:flex;align-items:center;gap:4px"><span style="width:14px;height:14px;border-radius:3px;border:1px solid #888;background:' + h + '"></span>' + t + '</button>').join('')
      + '</div><div style="font-size:11px;opacity:.75">Chapas, armadura e portas seguem a cor, com acabamento de aço pintado. Outra cor: campo "Cor" do objeto.</div></div>';
  }

  wirePanel(panel, obj, ctx, salvar) {
    panel.querySelectorAll('.rack352-cor').forEach((b) => b.addEventListener('click', () => {
      const v = b.dataset.cor || undefined;
      if (typeof salvar === 'function') salvar({ cor: v }); else { obj.cor = v; try { if (window.MapView && MapView._saveMap) MapView._saveMap('cor do rack'); } catch (e) { /* ignora */ } }
      try { const V = window.View3D, o = V && V._map && (V._map.objects || []).find((x) => x.id === obj.id); if (o) { o.cor = v; V._engine.rebuildObjectIncremental(o); } } catch (e) { /* ignora */ }
    }));
  }
}

window.ObjectTypes.register('rack', new RackObjectType());
