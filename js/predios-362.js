/* js/predios-362.js — [362ª, lote D] PRÉDIOS POR PAÍS VISTOS POR DENTRO E FACHADAS PARA CONSTRUIR PRÉDIOS IGUAIS (window.Predios362).
 *
 * Pedido (verbatim): "Sobre os objetos do grupo prédio por país, olhando por dentro, devem aparecer as faces por dentro. Atualmente estão sem
 * faces internas. Olhando pela parte de baixos dos telhados, fica como se estivesse invisível. Deve ser possível construir prédios como os
 * prédios desse grupo. Paredes, telhados outras formas e texturas."
 *
 * Causa: as peças (caixas de fachada, mansardas, telhados, cúpulas) usam materiais de UM lado só — de dentro (ou de baixo do telhado) o
 * navegador descarta a face e a peça "some".
 * Agora:
 *  • DOIS LADOS: as peças dos prédios por país passam a ter os dois lados desenhados (cópias dos materiais em DoubleSide, guardadas para não
 *    multiplicar materiais).
 *  • CONSTRUIR IGUAL: as fachadas do grupo (haussmanniana, pedra moleira com persianas, anos 70 em fita, brownstone, tenement de tijolo, Art
 *    Déco, pele de vidro, siding de madeira, anos 50 com pastilhas, modernista em fita, predinho com guarda-corpo) entram na Biblioteca de
 *    materiais (família "🏙️ Fachadas") — servem a qualquer objeto (Formas/cubos, telhados, platibandas) — e a Parede ganha o campo
 *    "🏙️ Fachada / material da biblioteca": a parede inteira recebe a fachada (vão de 3 m × andar de 3 m, janelas no lugar).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const FACH = [
    ['hauss', 'Haussmanniana (pedra de cantaria)', { parede: '#d9cbb0', pedra: true, janela: [0.24, 0.12, 0.76, 0.86], vidro: '#2a3442', moldura: '#cbbd9f' }],
    ['meul', 'Pedra moleira com persianas', { parede: '#c9a77a', pedra: true, janela: [0.3, 0.2, 0.7, 0.8], vidro: '#2b3036', moldura: '#f1ede4', persiana: '#3f6b4a' }],
    ['fr70', 'Anos 70 — janelas em fita', { parede: '#b9b7b0', janela: [0.0, 0.32, 1.0, 0.86], vidro: '#3a4a5a', moldura: '#8b8a85', fita: true }],
    ['brown', 'Brownstone (arenito)', { parede: '#6e4b37', pedra: true, janela: [0.24, 0.12, 0.76, 0.88], vidro: '#1d2630', moldura: '#e7dccb', sash: true, frontao: true }],
    ['ten', 'Tenement de tijolo vermelho', { parede: '#8e3b2a', tijolo: true, janela: [0.26, 0.16, 0.74, 0.84], vidro: '#1f2730', moldura: '#efe7d8', sash: true }],
    ['deco', 'Art Déco', { parede: '#d8cdb6', janela: [0.3, 0.1, 0.7, 0.9], vidro: '#2b3644', moldura: '#9c8e74' }],
    ['cw', 'Pele de vidro com montantes', { parede: '#3d5a73', vidro: '#4f7593', moldura: '#9fb3c4', montantes: true }],
    ['siding', 'Siding de madeira com persianas', { parede: '#e9e4d6', janela: [0.28, 0.2, 0.72, 0.8], vidro: '#2b3036', moldura: '#ffffff', persiana: '#1f3a5f', sash: true }],
    ['br50', 'Anos 50 — pastilhas e janela em fita', { parede: '#d7cbb3', pastilha: true, janela: [0.0, 0.3, 1.0, 0.82], vidro: '#2d3b48', moldura: '#6b7280', fita: true }],
    ['mod', 'Modernista — fita contínua', { parede: '#e7e2d6', janela: [0.0, 0.25, 1.0, 0.9], vidro: '#2a3442', moldura: '#9a948a', fita: true }],
    ['pred', 'Predinho com guarda-corpo', { parede: '#e8dcc4', janela: [0.24, 0.2, 0.76, 0.84], vidro: '#2a3846', moldura: '#a8a29e', guarda: '#4b5563' }],
  ];
  /* ── Biblioteca de materiais: família Fachadas ── */
  (function bib(k) {
    const B = window.BibliotecaMateriais, PE = window.PrediosEstilo; if (!B || !B.adicionar || !PE || !PE.modulo) { if (k < 150) setTimeout(() => bib(k + 1), 200); return; }
    if (B.MAT.fach362_hauss) return; B.FAM.fachada = '🏙️ Fachadas (prédios por país)';
    const des = {}; FACH.forEach(([id, , o]) => { des['fach362_' + id] = (g, N) => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 192; PE.modulo(cv.getContext('2d'), 128, 192, o); g.drawImage(cv, 0, 0, N, N); }; });
    B.adicionar(FACH.map(([id, rot]) => ['fach362_' + id, 'Fachada: ' + rot, 'fachada', '#ffffff', 0.8, 0, 'fach362_' + id, 3]), des);
  })(0);
  /* ── dois lados nas peças dos prédios por país ── */
  const dupla = new WeakMap();   /* [379ª] era um Map: guardava para sempre o material de cada peça de cada visita ao 3D */
  function doisLados(T, m) { if (!m || m.side === T.DoubleSide || m.transparent) return m; let d = dupla.get(m); if (!d) { d = m.clone(); d.side = T.DoubleSide; dupla.set(m, d); } return d; }
  /* ── parede com fachada/material da biblioteca ── */
  const fachMat = new Map();
  function aplicar() {
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng.THREE || !V._map || !V._container || !V._container.isConnected) return; const T = eng.THREE, B = window.BibliotecaMateriais;
    /* [378ª] só as malhas novas desde a última volta (e as de parede com fachada/material trocado): antes, as ~20 mil malhas clicáveis a cada 0,5 s */
    const P = eng._pickMeshes || [], A = aplicar._a || (aplicar._a = {}); const sg = (V._map.walls || []).reduce((h, w) => (w.bib362 ? h + '|' + w.id + w.bib362 : h), ''), novo = A.P !== P || A.sg !== sg || !(P.length >= A.n) || A.vez > 40;
    const ini = novo ? 0 : A.n; A.P = P; A.sg = sg; A.n = P.length; A.vez = novo ? 0 : (A.vez || 0) + 1; if (ini >= P.length) return;
    for (let i378 = ini; i378 < P.length; i378++) ((m) => {
      const pk = m.userData && m.userData.pick; if (!pk || !pk.ref) return;
      if (pk.type === 'object' && pk.ref.tipo === 'predio-estilo') { let r = m; while (r.parent && r.parent !== eng._group && r.parent !== eng.scene) r = r.parent; if (r.userData.ds362) return; r.userData.ds362 = true; r.traverse((x) => { if (x.isMesh && x.material) x.material = Array.isArray(x.material) ? x.material.map((q) => doisLados(T, q)) : doisLados(T, x.material); }); return; }
      if (pk.type === 'wall' && B) { const id = pk.ref.bib362, ch = id || ''; if (m.userData.bib362 === ch) return; if (!id) { if (m.userData.bib362orig) { m.material = m.userData.bib362orig; } m.userData.bib362 = ''; return; } const p = B.MAT[id]; if (!p) return;
        if (!m.userData.bib362orig) m.userData.bib362orig = m.material; let mt = fachMat.get(id); if (!mt || mt._eng !== eng) { mt = B.materialDe(eng, p, {}, null); mt._eng = eng; fachMat.set(id, mt); } m.material = mt; m.userData.bib362 = ch; }
    })(P[i378]);
  }
  setInterval(() => { try { aplicar(); } catch (e) { /* ignora */ } }, 500);
  /* ── campo na janela da Parede ── */
  function painel() {
    [window.MapView, window.View3D].forEach((M) => {
      const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !M._map) return; const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); if (!w) return;
      if (pn.querySelector('.bib362')) { const sel = pn.querySelector('.bib362 select'); if (sel && document.activeElement !== sel && sel.value !== (w.bib362 || '')) sel.value = w.bib362 || ''; return; }
      const B = window.BibliotecaMateriais; if (!B) return; const ref = pn.querySelector('#wall-sec-mat'); if (!ref) return;
      const d = document.createElement('label'); d.className = 'map-panel-field bib362'; d.title = 'Cobre a parede com uma fachada dos prédios por país (janelas a cada 3 m, andares de 3 m) ou outro material da Biblioteca. "Nenhum" = o material da parede (campo Material).';
      d.innerHTML = '<span>🏙️ Fachada / material da biblioteca</span><select><option value="">Nenhum (o material da parede)</option>' + Object.keys(B.FAM).map((f) => '<optgroup label="' + B.FAM[f] + '">' + B.L.filter((x) => x[2] === f).map((x) => '<option value="' + x[0] + '"' + (w.bib362 === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</optgroup>').join('') + '</select>';
      ref.appendChild(d); d.addEventListener('pointerdown', (e) => e.stopPropagation());
      d.querySelector('select').addEventListener('change', (e) => { const v = e.target.value, antes = w.bib362 || null; const ap = (x) => { [window.MapView && MapView._map, window.View3D && View3D._map].forEach((mm) => { const ww = mm && (mm.walls || []).find((q) => q.id === w.id); if (ww) { if (x) ww.bib362 = x; else delete ww.bib362; } }); try { M._saveMap('🏙️ Fachada da parede'); } catch (er) { /* ignora */ } };
        try { if (window.History && History.push) History.push({ label: '🏙️ Fachada da parede', undo: () => ap(antes), redo: () => ap(v || null) }); } catch (er) { /* ignora */ } ap(v || null); });
    });
  }
  (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  setInterval(painel, 600);
  window.addEventListener('od:motor-fechado', (e) => { const E = e.detail.eng; fachMat.forEach((mt, id) => { if (mt._eng === E) fachMat.delete(id); }); if (!(window.View3D && View3D._engine && View3D._engine !== E)) aplicar._a = null; });   /* [379ª] a lista de malhas e os materiais eram da cena que fechou */
  window.Predios362 = { FACH, aplicar, doisLados };
})();
