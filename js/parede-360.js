/* js/parede-360.js — [360ª, lote B] PAREDE: UNIÃO PELOS VÉRTICES SÓ QUANDO DEFINIDA, FACES UMA A UMA (TOPO, BASE, CABECEIRAS) E A PAREDE
 * LIGADA ÀS OUTRAS EDITADA SOZINHA (window.ParedeFaces360, window.ParedeUniao360).
 *
 * Pedidos (verbatim):
 *  • "Sobre as paredes se unirem pelos vértices, elas não devem se conectar expontaneamente, nem ao carregar o mapa, nem no copiar colar. Faça
 *    testes múltiplos com várias situações [...] Só deve haver união pelos vértices, caso se defina isso."
 *  • "A opção 'Outras faces (topo, base e cabeceiras)' deve se transformar em um controle individual das faces."
 *  • "certifique-se que, mesmo várias paredes estando conectadas pelos vértices, é possível clicar em cima de uma (que está ligada às outras) e
 *    editar as suas propriedades independentemente." (conferido no teste: o painel abre a parede clicada e só ela muda)
 *
 * UNIÃO — CAUSA: duas pontas no mesmo lugar (mesma camada, andar e altura) eram tratadas como UNIDAS sem nada gravado: a união era deduzida a
 * cada leitura. O "Não unir" gravava uma separação com os ids das paredes; quando uma delas ganhava outro id (colar, refazer a parede), a
 * separação deixava de valer e as paredes voltavam a se unir sozinhas. AGORA (map.uniaoExplicita360): só une o que está GRAVADO (w.uniao326).
 *  • 1ª abertura de cada mapa: as uniões que valiam até aqui são gravadas (nada muda na tela) e o mapa passa a ser "só união gravada".
 *  • Grava a união: "🔗 Unir vértices", "Unir" na janela da pergunta, e a CONTINUAÇÃO do traço (Parede, Retângulo, no 2D e no Ver em 3D —
 *    a nova parede que começa onde a anterior, criada há pouco, terminou).
 *  • Colar: as uniões entre as paredes coladas vão junto (ids trocados); em cima de outras paredes, a janela pergunta (não une sozinho).
 * FACES (w.faces360 = { topo, base, cab1, cab2 } → { mat: 'a' | 'b' | material, cor }): seção recolhível "🧱 Faces uma a uma" dentro de Material
 *   e cor. Vazio = segue "Outras faces" (como antes). Cabeceira 1 = a da ponta 1 de cada trecho (também a lateral do vão do lado da ponta 1),
 *   cabeceira 2 = a da ponta 2. Cada face ganha o seu material sem mexer nas UVs das outras.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView;
  const K = (x, y) => (+x).toFixed(4) + ',' + (+y).toFixed(4);

  /* ═════════════ UNIÃO GRAVADA ═════════════ */
  function addUniao(a, ka, b, kb) {
    const add = (w, k, id) => { const o = Object.assign({}, w.uniao326 || {}); const l = (o[k] || []).filter((x) => x !== id); l.push(id); o[k] = l; w.uniao326 = o; };
    const tira = (w, k, id) => { if (!w.separa326 || !w.separa326[k]) return; const o = Object.assign({}, w.separa326); o[k] = o[k].filter((x) => x !== id); if (!o[k].length) delete o[k]; if (Object.keys(o).length) w.separa326 = o; else delete w.separa326; };
    add(a, ka, b.id); add(b, kb, a.id); tira(a, ka, b.id); tira(b, kb, a.id);
  }
  /** 1ª abertura: grava as uniões que valiam (implícitas) e liga o modo "só união gravada" */
  function migrar(map) {
    if (!map || map.uniaoExplicita360 || !window.ParedeUniao326) return false;
    const walls = map.walls || [], U = ParedeUniao326, aP = +map.alturaPiso || 2.8, byPoint = new Map(); let n = 0;
    walls.forEach((w) => [[w.x1, w.y1], [w.x2, w.y2]].forEach(([x, y], k) => { const kk = K(x, y); if (!byPoint.has(kk)) byPoint.set(kk, []); byPoint.get(kk).push({ w, k }); }));
    byPoint.forEach((L) => { for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = L[i], B = L[j]; if (A.w === B.w) continue; try { if (U.unidas(A.w, A.k, B.w, B.k, aP)) { const ja = (A.w.uniao326 && A.w.uniao326[A.k] || []).includes(B.w.id); if (!ja) { addUniao(A.w, A.k, B.w, B.k); n++; } } } catch (e) { /* ignora */ } } });
    map.uniaoExplicita360 = true; map.uniaoMigradas360 = n;
    try { if (window.DB && DB.saveMap) DB.saveMap(map); } catch (e) { /* ignora */ }
    return true;
  }
  /* continuação do traço: a parede nova que começa onde a anterior (criada há pouco, mesma camada) terminou fica unida a ela */
  const recentes = [];
  function ganchoAddWall() {
    const Mp = window.Mapping; if (!Mp || typeof Mp.addWall !== 'function') return false; if (Mp._w360) return true; Mp._w360 = true;
    const a0 = Mp.addWall;
    Mp.addWall = function (map) {
      const w = a0.apply(this, arguments);
      try {
        if (w && map && map.uniaoExplicita360 && !(arguments[5] && arguments[5].id)) {   /* colar e refazer trazem o id (e as ligações já remapeadas): não é traço novo */
          const ag = performance.now(); while (recentes.length && ag - recentes[0].t > 60000) recentes.shift();
          recentes.filter((r) => r.map === map && r.w !== w && (r.w.layerId || null) === (w.layerId || null) && (map.walls || []).includes(r.w)).forEach((r) => {
            [[0, w.x1, w.y1], [1, w.x2, w.y2]].forEach(([k, x, y]) => [[0, r.w.x1, r.w.y1], [1, r.w.x2, r.w.y2]].forEach(([ko, ox, oy]) => { if (K(x, y) === K(ox, oy) && ag - r.t < (k === 0 && ko === 1 ? 60000 : 20000)) addUniao(w, k, r.w, ko); }));
          });
          recentes.push({ map, w, t: ag }); if (recentes.length > 40) recentes.shift();
        }
      } catch (e) { /* ignora */ }
      return w;
    };
    return true;
  }
  /* "clicar em cima de uma (que está ligada às outras) e editar as suas propriedades independentemente": o clique simples com Selecionar
     seleciona SÓ a parede clicada (antes: a cadeia inteira de paredes unidas). Alt + clique, ou ⛓ no cabeçalho, seleciona a cadeia. */
  let ultimoHit = null, alt = false, tUp = -1e9;
  function ganchoClique() {
    const M = MV(); if (!M || typeof M._hitTestDrawable !== 'function' || typeof M._applySelSetOp !== 'function') return false; if (M._clq360) return true; M._clq360 = true;
    const h0 = M._hitTestDrawable; M._hitTestDrawable = function () { const r = h0.apply(this, arguments); ultimoHit = r && r.kind === 'wall' ? { id: r.id, t: performance.now() } : null; return r; };
    const a0 = M._applySelSetOp; M._applySelSetOp = function (modo, set, interno) {
      try { if (!interno && !alt && ultimoHit && performance.now() - ultimoHit.t < 80 && set && set.size > 1 && set.has('wall:' + ultimoHit.id) && [...set].every((k) => String(k).indexOf('wall:') === 0) && performance.now() - tUp < 200) { const cad = this._connectedWallIds(ultimoHit.id) || []; if (cad.length !== set.size || !cad.every((id) => set.has('wall:' + id))) return a0.apply(this, arguments); set = new Set(['wall:' + ultimoHit.id]); arguments[1] = set; } } catch (e) { /* ignora */ }
      return a0.apply(this, arguments);
    };
    ['pointerdown', 'mousedown', 'click', 'pointerup'].forEach((ev) => window.addEventListener(ev, (e) => { alt = !!e.altKey; if (ev === 'pointerup' || ev === 'click') tUp = performance.now(); }, true));
    return true;
  }
  function vigiarMapas() { [MV() && MV()._map, window.View3D && View3D._map].forEach((m) => { if (m && !m.uniaoExplicita360) migrar(m); }); }

  /* ═════════════ FACES UMA A UMA ═════════════ */
  const FACES = [['topo', 'Topo', 2], ['base', 'Base (embaixo)', 3], ['cab1', 'Cabeceira da ponta 1', 4], ['cab2', 'Cabeceira da ponta 2', 5]];
  const facesDe = (w) => (w && w.faces360 && typeof w.faces360 === 'object' ? w.faces360 : {});
  function vertsDoGrupo(geo, g) { const out = new Set(), ix = geo.index; if (!ix) { for (let i = g.start; i < g.start + g.count; i++) out.add(i); return out; } for (let i = g.start; i < g.start + g.count; i++) out.add(ix.getX(i)); return out; }
  function aplicar(T, w, mesh, geo, segLen, segH, t0, y0, matA) {
    const F = facesDe(w), PF = window.ParedeFaces326; if (!PF || !Object.keys(F).some((k) => F[k] && F[k].mat)) return;
    const arr = Array.isArray(mesh.material) ? mesh.material.slice() : [matA, matA, matA, matA, matA, matA];
    FACES.forEach(([k, , gi]) => {
      const f = F[k]; if (!f || !f.mat) return; const grp = geo.groups.find((g) => g.materialIndex === gi) || geo.groups[gi]; if (!grp) return;
      let m = null;
      if (f.mat === 'a') m = matA;
      else if (f.mat === 'b') { const gc = geo.clone(); m = PF.materialFaceB(T, w, gc, segLen, segH, t0, y0, matA) || matA; copiarUV(geo, gc, grp); gc.dispose(); }
      else { const gc = geo.clone(); m = PF.materialFace329(T, w, gc, segLen, segH, t0, y0, matA, f.mat, f.cor || '', 'outras'); copiarUV(geo, gc, grp); gc.dispose(); }
      if (m) { if (matA && matA.transparent && m !== matA) { m.transparent = true; m.opacity = matA.opacity; } arr[gi] = m; }
    });
    mesh.material = arr;
  }
  function copiarUV(geo, gc, grp) { const uv = geo.attributes.uv, uc = gc.attributes.uv; if (!uv || !uc) return; vertsDoGrupo(geo, grp).forEach((i) => uv.setXY(i, uc.getX(i), uc.getY(i))); uv.needsUpdate = true; }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function painel() {
    [MV(), window.View3D].forEach((M) => {
      const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !M._map) return; const box = pn.querySelector('#faceb326'); if (!box || box.querySelector('.fi360')) return;
      const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); if (!w) return; const PF = window.ParedeFaces326; if (!PF) return;
      const F = facesDe(w), usadas = FACES.filter(([k]) => F[k] && F[k].mat).length;
      const opts = (v) => '<option value="">Segue "Outras faces"</option><option value="a"' + (v === 'a' ? ' selected' : '') + '>Igual à face A</option><option value="b"' + (v === 'b' ? ' selected' : '') + '>Igual à face B</option>' + PF.MATS.map(([k, r]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
      const d = document.createElement('details'); d.className = 'fi360'; d.style.cssText = 'margin-top:6px;border:1px solid rgba(148,163,184,.25);border-radius:6px;padding:3px 6px';
      if (usadas) d.open = true;
      d.innerHTML = '<summary style="cursor:pointer;font-size:12.5px;font-weight:600">🧱 Faces uma a uma (topo, base, cabeceiras)' + (usadas ? ' · ' + usadas + ' própria(s)' : '') + '</summary>'
        + '<div style="font-size:11px;opacity:.75;margin:3px 0">Cada face com o seu material. Vazio = segue "Outras faces" acima. As cabeceiras valem também para as laterais dos vãos (o lado da ponta 1 ou o da ponta 2).</div>'
        + FACES.map(([k, rot]) => { const f = F[k] || {}; return '<div style="display:grid;grid-template-columns:1fr 1.5fr auto;gap:4px;align-items:center;margin:2px 0" data-f360="' + k + '"><span style="font-size:12px">' + rot + '</span><select data-m360="' + k + '">' + opts(f.mat || '') + '</select><input type="color" data-c360="' + k + '" value="' + (f.cor || '#bfbfbf') + '" title="Cor (vazio = a do material)"' + (f.mat && f.mat !== 'a' && f.mat !== 'b' ? '' : ' disabled') + '></div>'; }).join('');
      const ref = box.querySelector('#fo329-modo'); const lb = ref && ref.closest('label'); (lb && lb.parentNode ? lb.parentNode : box).appendChild(d);
      d.addEventListener('pointerdown', (e) => e.stopPropagation());
      d.addEventListener('change', (e) => {
        const k = e.target.dataset.m360 || e.target.dataset.c360; if (!k) return; const antes = w.faces360 ? JSON.parse(JSON.stringify(w.faces360)) : null, nv = Object.assign({}, facesDe(w));
        const f = Object.assign({}, nv[k] || {}); if (e.target.dataset.m360) { f.mat = e.target.value; if (!f.mat) delete f.mat; } else f.cor = e.target.value;
        if (f.mat) nv[k] = f; else delete nv[k]; const depois = Object.keys(nv).length ? nv : null;
        const ap = (v) => { if (v) w.faces360 = JSON.parse(JSON.stringify(v)); else delete w.faces360; espelhar(w); try { M._saveMap('🧱 Faces da parede'); } catch (er) { /* ignora */ } if (M === MV()) M._redrawDirty = true; refazer3D(); const b2 = pn.querySelector('.fi360'); if (b2) b2.remove(); setTimeout(painel, 30); };
        try { if (window.History && History.push) History.push({ label: 'Faces da parede', undo: () => ap(antes), redo: () => ap(depois) }); } catch (er) { /* ignora */ }
        ap(depois);
      });
    });
  }
  function espelhar(w) { [MV() && MV()._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const x = m && (m.walls || []).find((q) => q.id === w.id); if (x && x !== w) { if (w.faces360) x.faces360 = JSON.parse(JSON.stringify(w.faces360)); else delete x.faces360; } }); }
  function refazer3D() { try { const V = window.View3D; if (V && V._engine && V._container && V._container.isConnected && V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ } }

  (function tentar(n) { const a = ganchoAddWall(), b = ganchoClique(); if (!(a && b) && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { vigiarMapas(); painel(); } catch (e) { /* ignora */ } }, 600);
  window.ParedeFaces360 = { FACES, aplicar, facesDe };
  window.ParedeUniao360 = { migrar, addUniao };
})();
