/* js/historico-adicoes-3d.js — [334ª] tudo o que é ADICIONADO ao cenário no "Ver em 3D" entra no histórico (window.HistoricoAdicoes3D334).
 *
 * Pedido (verbatim): "No 'Ver em 3D', adicionei uma janela ao cenário com o botão de rodapé ativo. Depois, pressionei CTRL+Z, porém a janela
 * não foi removida do cenário. A adição de objetos ao cenário 3D por qualquer método deve entrar na lista de histórico para poder desfazer
 * (CTRL+Z) e refazer (CTRL+Y)."
 *
 * Embrulha a colocação do "Ver em 3D" (View3D._placeWithBuildTool — botões do rodapé, "+", colocação contínua): compara as listas do mapa
 * antes e depois (paredes, portas, janelas, objetos, textos, medidas, traços); se algo novo apareceu e a própria colocação não empilhou um
 * passo no histórico, empilha "➕ adicionar no 3D — …" com desfazer (tira as peças novas e refaz a cena) e refazer (devolve as mesmas peças).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const LISTAS = ['walls', 'portas', 'janelas', 'objects', 'textos', 'medidas2d', 'tracos2d'];
  const NOMES = { walls: 'parede', portas: 'porta', janelas: 'janela', objects: 'objeto', textos: 'texto', medidas2d: 'medida', tracos2d: 'traço' };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  async function refazerCena(V) { try { if (window.DB && V._map) await DB.saveMap(V._map); } catch (e) { /* ignora */ } try { if (V._afterMapMutated) await V._afterMapMutated(); else if (V._rebuildScene) V._rebuildScene(); } catch (e) { try { V._rebuildScene && V._rebuildScene(); } catch (er) { /* ignora */ } } }
  function instalar() {
    const V = window.View3D; if (!V || typeof V._placeWithBuildTool !== 'function') return false; if (V._hist334) return true; V._hist334 = true;
    const p0 = V._placeWithBuildTool;
    V._placeWithBuildTool = async function () {
      const m = this._map, H = window.History; if (!m || !H || !H.push) return p0.apply(this, arguments);
      const antes = {}; LISTAS.forEach((k) => { antes[k] = new Set((m[k] || []).map((x) => x && x.id)); });
      const nH = (H._undo || []).length;
      const r = await p0.apply(this, arguments);
      try {
        const m2 = this._map; if (m2 !== m || (H._undo || []).length !== nH) return r;   /* trocou de mapa ou a colocação já empilhou o passo */
        const novos = {}; let total = 0, rot = '';
        LISTAS.forEach((k) => { const l = (m[k] || []).filter((x) => x && !antes[k].has(x.id)); if (l.length) { novos[k] = l.map(clone); total += l.length; if (!rot) rot = (l[0].nome ? l[0].nome : NOMES[k]); } });
        if (!total) return r;
        const ids = {}; Object.keys(novos).forEach((k) => { ids[k] = new Set(novos[k].map((x) => x.id)); });
        const view = this;
        H.push({
          label: '➕ adicionar no 3D — ' + rot + (total > 1 ? ' (+' + (total - 1) + ')' : ''),
          undo: async () => { const mm = view._map || m; Object.keys(ids).forEach((k) => { mm[k] = (mm[k] || []).filter((x) => !(x && ids[k].has(x.id))); }); await refazerCena(view); },
          redo: async () => { const mm = view._map || m; Object.keys(novos).forEach((k) => { const ja = new Set((mm[k] || []).map((x) => x && x.id)); mm[k] = (mm[k] || []).concat(novos[k].filter((x) => !ja.has(x.id)).map(clone)); }); await refazerCena(view); },
        });
      } catch (e) { console.warn('[Histórico 3D]', e); }
      return r;
    };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  window.HistoricoAdicoes3D334 = { instalar };
})();
