/* js/portas-copias-soltas.js — [336ª] PORTAS/JANELAS DUPLICADAS (uma no lugar certo e outra igual, no mesmo lugar, girada 90°)
 * (window.PortasCopiasSoltas).
 *
 * Pedido (verbatim): "Por algum motivo, salvei um mapa e depois importei no app. Algumas portas ficaram duplicadas, uma delas com a posição
 * normal (a que deveria) e outra (a duplicada) com a mesma posição girada 90 graus. Veja o que está acontecendo. O mapa é 'IF-mapa.json'."
 *
 * O QUE ACONTECEU (analisando o IF-mapa.json): a aba "O" foi feita copiando a aba "L" (07/11, 21:44 — 20 camadas com o mesmo horário).
 * Na cópia, 17 portas da camada "paredes (piso 2, baixo)" da aba O ficaram SOLTAS (sem parede: parentWallId vazio), exatamente no lugar
 * das portas da aba L. Uma porta presa à parede guarda a posição pela parede (posAoLongoDaParede) e o seu "ângulo próprio" fica 0; quando
 * ela perde a parede, o app passa a usar esse ângulo 0 — e, numa parede vertical, isso é a porta girada 90° em cima da original. As
 * paredes da aba O foram refeitas depois (19 paredes novas, noutro lugar), por isso as portas não tinham mais onde se prender.
 *
 * O QUE FOI FEITO:
 *   1. CAUSA: toda porta/janela presa a uma parede passa a ter a posição e o ângulo de verdade copiados para x/y/ângulo (a cada abertura do
 *      mapa e a cada 2 s com ele aberto). Se um dia ela perder a parede — por qualquer caminho: copiar só a porta, apagar a parede por uma
 *      ferramenta que não a "solta", importar sem a parede — ela fica no lugar e no ângulo certos, sem girar. O "Colar no 3D" (seleção do
 *      Ver em 3D) também passa a soltar a porta com a pose da parede quando a parede não vai junto.
 *   2. CONSERTO: ao abrir um mapa (e depois de importar), o app procura portas/janelas SOLTAS que estão no mesmo lugar (até 3 cm) de outra
 *      porta/janela PRESA à parede, do mesmo tipo e largura, noutra camada — as cópias que sobraram. Aparece um aviso com "Ver" (seleciona
 *      e mostra uma delas) e "Remover as N cópias soltas" (com Desfazer). Nada é apagado sem o clique.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TOL = 0.03;
  const M = () => window.MapView, MP = () => window.Mapping;
  /* ── 1. pose de verdade guardada nas presas à parede ── */
  const poseAntiga = new WeakMap();   /* x/y que estava gravado antes de corrigir (as cópias antigas têm esse x/y) */
  function sincronizarPoses(map) {
    if (!map || !MP() || !MP().resolveDoorWindowPos) return 0;
    const walls = new Map((map.walls || []).map((w) => [w.id, w])); let n = 0;
    [...(map.portas || []), ...(map.janelas || [])].forEach((el) => {
      if (!el || !el.parentWallId || !walls.has(el.parentWallId)) return;
      let p; try { p = MP().resolveDoorWindowPos(map, el); } catch (e) { return; } if (!p || !p.wall) return;
      const r6 = (x) => Math.round(x * 1e6) / 1e6, x = r6(p.x), y = r6(p.y), a = r6(p.angulo);
      if (el.x !== x || el.y !== y || el.angulo !== a) { if (!poseAntiga.has(el)) poseAntiga.set(el, [+el.x || 0, +el.y || 0]); el.x = x; el.y = y; el.angulo = a; n++; }
    });
    return n;
  }
  setInterval(() => { try { const mv = M(); if (mv && mv._map) sincronizarPoses(mv._map); const V = window.View3D; if (V && V._map && V._map !== (mv && mv._map)) sincronizarPoses(V._map); } catch (e) { /* ignora */ } }, 2000);

  /* ── 2. cópias soltas em cima das originais ── */
  function acharCopias(map) {
    if (!map || !MP()) return [];
    const out = [];
    [['portas', 'porta'], ['janelas', 'janela']].forEach(([col, kind]) => {
      const L = map[col] || [], presas = [];
      L.forEach((el) => { if (el && el.parentWallId && (map.walls || []).some((w) => w.id === el.parentWallId)) { let p = null; try { p = MP().resolveDoorWindowPos(map, el); } catch (e) { p = null; } if (p) presas.push({ el, p }); } });
      L.forEach((el) => {
        if (!el || el.parentWallId) return;
        const o = presas.find(({ el: e2, p }) => e2.layerId !== el.layerId && (e2.tipo || 'padrao') === (el.tipo || 'padrao') && Math.abs((+e2.largura || 0) - (+el.largura || 0)) < 0.011
          && (Math.hypot(p.x - (+el.x || 0), p.y - (+el.y || 0)) <= TOL || Math.hypot((+e2.x || 0) - (+el.x || 0), (+e2.y || 0) - (+el.y || 0)) <= 0.001
            || (poseAntiga.has(e2) && Math.hypot(poseAntiga.get(e2)[0] - (+el.x || 0), poseAntiga.get(e2)[1] - (+el.y || 0)) <= 0.001)
            || (e2.nome && e2.nome === el.nome && +el.posAoLongoDaParede > 0 && Math.abs((+e2.posAoLongoDaParede || 0) - (+el.posAoLongoDaParede || 0)) < 0.001 && Math.hypot(p.x - (+el.x || 0), p.y - (+el.y || 0)) <= 2.5)) && (+e2.piso || 0) === (+el.piso || 0));
        if (o) out.push({ kind, col, el, original: o.el, giro: Math.round(Math.abs(((((+el.angulo || 0) - o.p.angulo) * 180 / Math.PI) % 360 + 540) % 360 - 180)) });
      });
    });
    return out;
  }
  const nomeCamada = (map, id) => { const l = (map.layers || []).find((x) => x.id === id); return l ? (l.nome || l.id) : '(sem camada)'; };
  const vistos = new Set();
  function avisar(map, lista, origem) {
    if (!lista.length || document.getElementById('pcs336')) return;
    const camadas = [...new Set(lista.map((c) => nomeCamada(map, c.el.layerId)))], giradas = lista.filter((c) => c.giro >= 5).length;
    const box = document.createElement('div'); box.id = 'pcs336';
    box.style.cssText = 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);z-index:100050;max-width:min(640px,94vw);background:var(--bg-elev,#1b2230);color:var(--text,#e2e8f0);border:1px solid #f59e0b;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.55);padding:10px 12px;font:13px system-ui';
    const um = lista.length === 1;
    box.innerHTML = '<div style="font-weight:700;margin-bottom:4px">⚠️ ' + (um ? '1 porta/janela solta em cima de outra igual' : lista.length + ' portas/janelas soltas em cima de outras iguais') + (origem ? ' (' + origem + ')' : '') + '</div>'
      + '<div style="font-size:12.5px;opacity:.9;line-height:1.45">São cópias que perderam a parede (ficaram no lugar das originais' + (giradas ? ', ' + giradas + ' delas giradas — por isso aparecem "duplicadas e giradas 90°"' : '') + '). Camada das cópias: ' + camadas.map((c) => '<b>' + c.replace(/</g, '&lt;') + '</b>').join(', ') + '. As originais, presas às paredes, ficam como estão.</div>'
      + '<div style="display:flex;gap:6px;justify-content:flex-end;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn secondary sm" data-a="ver">👁 Ver</button><button type="button" class="btn secondary sm" data-a="ignorar">Manter</button><button type="button" class="btn sm" data-a="remover">🗑 Remover as ' + lista.length + ' cópias soltas</button></div>';
    document.body.appendChild(box);
    let iVer = 0;
    box.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'ignorar') { box.remove(); return; }
      if (a.dataset.a === 'ver') { const c = lista[iVer++ % lista.length], mv = M(); try { if (mv && mv._renderer) { mv._renderer.view.cx = +c.el.x || 0; mv._renderer.view.cy = +c.el.y || 0; mv._redrawDirty = true; } if (mv && mv._toolSelection) { mv._toolSelection = new Set(lista.map((x) => x.kind + ':' + x.el.id)); mv._redrawDirty = true; } } catch (er) { /* ignora */ } return; }
      if (a.dataset.a === 'remover') { box.remove(); await remover(map, lista); }
    });
  }
  async function remover(map, lista) {
    const mv = M(), ids = new Set(lista.map((c) => c.el.id)), snaps = lista.map((c) => ({ col: c.col, data: JSON.parse(JSON.stringify(c.el)) })), mapId = map.id;
    ['portas', 'janelas'].forEach((k) => { map[k] = (map[k] || []).filter((x) => !ids.has(x.id)); });
    try { if (mv && mv._map === map) { mv._toolSelection && mv._toolSelection.clear && mv._toolSelection.clear(); await mv._saveMap('🗑 Cópias soltas de portas/janelas'); mv._redrawDirty = true; } else if (window.DB) await DB.saveMap(map); } catch (e) { console.warn('[336] remover cópias', e); }
    try { const V = window.View3D; if (V && V._engine && V._map && V._map.id === mapId && V._engine.setScene) { /* o 3D refaz ao voltar */ } } catch (e) { /* ignora */ }
    try { Utils.toast('🗑 ' + snaps.length + ' cópia(s) solta(s) removida(s) — Ctrl+Z desfaz.', { type: 'ok', duration: 3000 }); } catch (e) { /* ignora */ }
    try {
      if (window.History && History.push) History.push({ label: 'Remover cópias soltas de portas/janelas',
        undo: async () => { const m = await DB.getMap(mapId); if (!m) return; snaps.forEach((s) => { (m[s.col] || (m[s.col] = [])).push(Object.assign({}, s.data)); }); await DB.saveMap(m); if (mv && mv._reloadMapIfShowing) await mv._reloadMapIfShowing(mapId); },
        redo: async () => { const m = await DB.getMap(mapId); if (!m) return; ['portas', 'janelas'].forEach((k) => { m[k] = (m[k] || []).filter((x) => !ids.has(x.id)); }); await DB.saveMap(m); if (mv && mv._reloadMapIfShowing) await mv._reloadMapIfShowing(mapId); } });
    } catch (e) { /* ignora */ }
  }
  /* confere cada mapa aberto no 2D uma vez por sessão (e de novo depois de uma importação) */
  let reconferir = false;
  setInterval(() => {
    try {
      const mv = M(), m = mv && mv._map; if (!m || !mv._renderer) return; const cv = mv._renderer.canvas || mv._canvas; if (!cv || !cv.isConnected || !cv.offsetParent) return;   /* só com a Planta baixa à vista */
      if (vistos.has(m.id) && !reconferir) return; vistos.add(m.id); const imp = reconferir; reconferir = false;
      const l = acharCopias(m); if (l.length) avisar(m, l, imp ? 'depois de importar' : '');
    } catch (e) { /* ignora */ }
  }, 2500);
  (function ganchoImport(n) {
    const SV = window.SettingsView; if (!SV || !SV._importarArquivos) { if (n < 120) setTimeout(() => ganchoImport(n + 1), 300); return; }
    if (SV._importarArquivos._pcs336) return; const f0 = SV._importarArquivos;
    SV._importarArquivos = async function () { const r = await f0.apply(this, arguments); vistos.clear(); reconferir = true; return r; };
    SV._importarArquivos._pcs336 = true;
  })(0);
  window.PortasCopiasSoltas = { sincronizarPoses, acharCopias, remover };
})();
