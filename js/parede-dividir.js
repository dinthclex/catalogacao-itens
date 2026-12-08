/* js/parede-dividir.js — [332ª] "➕ Vértice no meio da parede": articulação ou divisão em duas paredes (window.ParedeDividir332).
 *
 * Pedido (verbatim): "Sobre o objeto parede, certifique que é possível adicionar um vértice em uma parte da parede que não tem. Isso serve
 * para duas coisas: colocar uma articulação ali e dividir a parede em duas, podendo ter vértives de paredes diferentes em posições
 * correspondentes, porém continuam sendo parades distintas, não ligadas por seus vértiecs correspondentes naquele ponto em comum."
 *
 * Seção "➕ Vértice no meio" na janela da Parede: distância a partir da ponta 1 (padrão: o meio) e dois botões —
 *   • "◉ Articulação": a parede vira duas, LIGADAS no novo vértice (arrastar o vértice dobra a parede ali);
 *   • "✂ Dividir": as duas ficam SEPARADAS — o vértice de uma e o da outra ficam no mesmo ponto, mas sem ligação (desligada288 nas
 *     pontas novas), cada uma se move sozinha.
 * Portas e janelas presas passam para o trecho onde estão (com a posição recalculada); camada, andar, altura, espessura, materiais e
 * faces são copiados; com desfazer. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const novoId = () => 'wall_' + Math.random().toString(36).slice(2, 9);
  function dividir(map, w, t, ligado) {
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy); if (!(L > 0.02)) return null;
    t = Math.max(0.01, Math.min(L - 0.01, t)); const px = w.x1 + dx * t / L, py = w.y1 + dy * t / L;
    const w2 = JSON.parse(JSON.stringify(w)); w2.id = novoId(); w2.x1 = px; w2.y1 = py; delete w2.separa326; if (w.nome) w2.nome = w.nome + ' (2)';
    const d0 = Array.isArray(w.desligada288) ? w.desligada288.slice() : [false, false];
    w.x2 = px; w.y2 = py;
    if (!ligado) { w.desligada288 = [!!d0[0], true]; w2.desligada288 = [true, !!d0[1]]; }
    else { w.desligada288 = [!!d0[0], false]; w2.desligada288 = [false, !!d0[1]]; if (!w.desligada288[0] && !w.desligada288[1]) delete w.desligada288; if (!w2.desligada288[0] && !w2.desligada288[1]) delete w2.desligada288; }
    const i = map.walls.indexOf(w); map.walls.splice(i + 1, 0, w2);
    ['portas', 'janelas'].forEach((k) => (map[k] || []).forEach((el) => { if (el.parentWallId !== w.id) return; const pos = +el.posAoLongoDaParede || 0; if (pos > t) { el.parentWallId = w2.id; el.posAoLongoDaParede = +(pos - t).toFixed(6); } }));
    return w2;
  }
  function aplicar(M, wid, t, ligado) {
    const map = M._map; if (!map) return; const w = (map.walls || []).find((x) => x.id === wid); if (!w) return;
    const antes = JSON.parse(JSON.stringify({ walls: map.walls, portas: map.portas || [], janelas: map.janelas || [] }));
    const w2 = dividir(map, w, t, ligado); if (!w2) return;
    const depois = JSON.parse(JSON.stringify({ walls: map.walls, portas: map.portas || [], janelas: map.janelas || [] }));
    const restaurar = (v) => { const m = M._map; if (!m) return; m.walls = JSON.parse(JSON.stringify(v.walls)); m.portas = JSON.parse(JSON.stringify(v.portas)); m.janelas = JSON.parse(JSON.stringify(v.janelas)); M._saveMap && M._saveMap('vértice na parede'); M._redrawDirty = true; };
    M._saveMap && M._saveMap(ligado ? '◉ Articulação na parede' : '✂ Parede dividida'); M._redrawDirty = true;
    if (window.History && History.push) History.push({ label: ligado ? '◉ Articulação na parede' : '✂ Parede dividida', undo: () => restaurar(antes), redo: () => restaurar(depois) });
    try { Utils.toast(ligado ? '◉ Vértice novo: a parede virou duas, ligadas nele (arraste o vértice para dobrar).' : '✂ Parede dividida em duas, separadas (vértices no mesmo ponto, sem ligação).', { duration: 2600 }); } catch (e) { /* ignora */ }
    try { M._closePanel && M._closePanel(); } catch (e) { /* ignora */ }
  }
  const rodar = () => {
    const M = window.MapView; if (!M) return;
    document.querySelectorAll('.map2d-props-panel').forEach((pn) => {
      if (!pn.isConnected || pn.dataset.panelType !== 'wall' || pn.querySelector('.pdv332')) return; if (pn._ctxHist && pn._ctxHist !== M) return;
      const w = ((M._map && M._map.walls) || []).find((x) => x.id === pn.dataset.entityId); if (!w) return;
      const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), meio = +(L / 2).toFixed(3);
      const box = document.createElement('div'); box.className = 'map-panel-section pdv332'; box.style.cssText = 'margin:6px 8px 0;padding:6px 8px;border:1px solid var(--border,#3a4250);border-radius:6px';
      box.innerHTML = '<div class="map-panel-section-title">➕ Vértice no meio da parede</div>'
        + '<label class="map-panel-field" title="Onde fica o vértice novo, medido a partir da ponta 1 (0 a ' + L.toFixed(2).replace('.', ',') + ' m)"><span>Distância da ponta 1 (m)</span><input type="number" step="any" class="pdv332-t" value="' + meio + '" min="0.01" max="' + L.toFixed(3) + '"></label>'
        + '<div style="display:flex;gap:4px"><button type="button" class="btn secondary sm pdv332-art" style="flex:1" title="A parede vira duas, LIGADAS no vértice novo (articulação)">◉ Articulação</button>'
        + '<button type="button" class="btn secondary sm pdv332-div" style="flex:1" title="A parede vira duas SEPARADAS: os vértices ficam no mesmo ponto, sem ligação">✂ Dividir</button></div>';
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      const t = () => { const v = parseFloat(String(box.querySelector('.pdv332-t').value).replace(',', '.')); return Number.isFinite(v) ? v : meio; };
      box.querySelector('.pdv332-art').addEventListener('click', () => aplicar(M, w.id, t(), true));
      box.querySelector('.pdv332-div').addEventListener('click', () => aplicar(M, w.id, t(), false));
      pn.appendChild(box);
    });
  };
  setInterval(rodar, 500); if (window.AoPainel332) AoPainel332(rodar);
  window.ParedeDividir332 = { dividir, aplicar };
})();
