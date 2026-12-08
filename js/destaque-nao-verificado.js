/* js/destaque-nao-verificado.js — [330ª] caixa "🚩 Não verificado" nas propriedades dos objetos, paredes, portas e janelas (mapa 2D).
 *
 * Pedido (verbatim): "Apenas no primeiro modo ('Ícones e formas (padrão)'), deve ter a possibilidade de fazer um objeto, em vez de ser
 * cinza (como é a cor dos objetos), deve ser possível deixar vermelho no mesmo tom (um vermelho claro com contorno). para destacar o
 * objetos de algum jeito. Verifique algum jeito para poder usar este destaque nos três modos sem prejudicar a velocidade, pois nos outros
 * dois é uma cor única, então por padrão deve ficar desligado. Deve ficar desligado por padrão. Este destaque é como as bandeiras das
 * medidas (com a ferramenta 'Trena' na janela 'Ferramentas'). O objetivo é destacar um objeto que foi colocado no projeto, porém não foi
 * verificado."
 *
 *   • Cada elemento ganha a caixa "🚩 Não verificado (destacar em vermelho)", logo abaixo do "📋 Copiar este elemento" — desligada por
 *     padrão. Marcada, grava `naoVerificado330 = true` (com desfazer); desmarcada, apaga o campo (mapas antigos ficam iguais).
 *   • Ícones e formas: o elemento aparece com um véu vermelho claro e contorno vermelho por cima (MapView._destaqueNV330 / _retAp330).
 *   • Retângulos / ⚡ Ultrarrápido: só com "🚩 Destacar os não verificados também nos modos de retângulos" ligado nas Configurações 2D
 *     (desligado por padrão). No Ultrarrápido os marcados vão para um SEGUNDO caminho único (um preenchimento a mais por quadro, não um
 *     por objeto) — a velocidade continua a mesma.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const LISTA = { object: 'objects', wall: 'walls', porta: 'portas', janela: 'janelas' };
  const NOMES = { object: 'objeto', wall: 'parede', porta: 'porta', janela: 'janela' };
  function aplicar(M, tipo, id, v) {
    const m = M && M._map; if (!m) return false; const el = (m[LISTA[tipo]] || []).find((x) => x && x.id === id); if (!el) return false;
    if (v) el.naoVerificado330 = true; else delete el.naoVerificado330;
    try { M._saveMap && M._saveMap(v ? '🚩 Marcar como não verificado' : '🚩 Marcar como verificado'); } catch (e) { /* ignora */ }
    M._redrawDirty = true; try { M._requestRender && M._requestRender(); } catch (e) { /* ignora */ }
    document.querySelectorAll('.map2d-props-panel .nv330-caixa input').forEach((i) => { const pn = i.closest('.map2d-props-panel'); if (pn && pn.dataset.entityId === id) i.checked = v; });
    return true;
  }
  { const rodar332 = () => {
    const M = window.MapView; if (!M) return;
    document.querySelectorAll('.map2d-props-panel').forEach((pn) => {
      const tipo = pn.dataset.panelType, id = pn.dataset.entityId;
      if (!pn.isConnected || !LISTA[tipo] || !id || pn.querySelector(':scope > .nv330-caixa')) return;
      if (pn._ctxHist && pn._ctxHist !== M) return;   /* só no mapa 2D */
      const el = ((M._map && M._map[LISTA[tipo]]) || []).find((x) => x && x.id === id); if (!el) return;
      const lb = document.createElement('label'); lb.className = 'nv330-caixa';
      lb.style.cssText = 'display:flex;align-items:center;gap:6px;margin:6px 8px 0;padding:4px 8px;border-radius:6px;border:1px solid rgba(220,38,38,.45);background:rgba(248,113,113,.08);font-size:12.5px;cursor:pointer';
      lb.title = 'Marca este ' + NOMES[tipo] + ' como colocado no projeto mas ainda NÃO VERIFICADO (como a bandeira "Estimada" das medidas da Trena): no mapa 2D ele fica em vermelho claro com contorno. Nos modos Retângulos/Ultrarrápido, só com a opção das Configurações 2D ligada.';
      lb.innerHTML = '<input type="checkbox"' + (el.naoVerificado330 === true ? ' checked' : '') + '><span>🚩 Não verificado <span style="opacity:.7">(destacar em vermelho)</span></span>';
      lb.addEventListener('pointerdown', (e) => e.stopPropagation());
      lb.querySelector('input').addEventListener('change', (e) => {
        const v = e.target.checked, antes = el.naoVerificado330 === true; if (v === antes) return;
        aplicar(M, tipo, id, v);
        if (window.History && History.push) History.push({ label: '🚩 Não verificado', undo: () => aplicar(M, tipo, id, antes), redo: () => aplicar(M, tipo, id, v) });
      });
      const ref = pn.querySelector(':scope > .pp329-copiar'), cab = pn.firstElementChild;
      if (ref && ref.nextSibling) pn.insertBefore(lb, ref.nextSibling); else if (cab && cab.nextSibling) pn.insertBefore(lb, cab.nextSibling); else pn.appendChild(lb);
    });
  }; setInterval(rodar332, 450); if (window.AoPainel332) AoPainel332(rodar332); }   /* [332ª] também na hora em que a janela aparece */
  window.DestaqueNaoVerificado330 = { aplicar };
})();
