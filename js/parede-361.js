/* js/parede-361.js — [361ª, lote C] PAREDE: "FACES UMA A UMA" SÓ COM "MATERIAL PRÓPRIO", A|B NA JANELA DO 3D, NOMES NO UNIR/SOLTAR, LINHAS GUIA
 * OPCIONAIS EM TODOS OS OBJETOS QUE AS TÊM E "⊾ ALINHAR" (window.Parede361).
 *
 * Pedidos (verbatim):
 *  • "Verifique a relação que há entre o botão 'Outras faces (topo, base e cabeceiras)' e a seção 'Faces uma a uma (topo, base e cabeceiras)'.
 *    Acredito que a seção 'Faces uma a uma (topo, base e cabeceiras)' só deve ficar habilitada se o botão 'Outras faces (topo, base e cabeceiras)'
 *    estiver com a opção 'Material próprio' selecionada. Senão, a seção [...] deve ficar esmaecida e desativada."
 *  • "O botão para fazer aparecer a face a e a face b deve aparecer na janela de propriedade, quando se está no 'Ver em 3D'."
 *  • "Sobre o unir a parede e soltar da parede, deve aparecer o nome da parede em algum lugar. No unir, deve aparecer a parede em que isso irá
 *    acontecer se clicar no botão. No soltar, deve aparecer o nome da parede em que se está unida atualmente."
 *  • "Todos os objetos que tem as 'linhas guia', deve ser opcional nas propriedades, só controlar se aparecem ou não no objeto que se está
 *    editando. Por padrão, fica habilitada."
 *  • "uma parede com '6,890m' deveria se encaixar perfeitamente no snap de grade do mapa 2D. Na parede de nome 'Parede.016' parece não se
 *    encaixar, nem está alinhada com os desenhos da pasta 'térreo' [...]. Diga-me o que houve." (o que houve está no resumo da rodada; aqui fica
 *    o botão "⊾ Alinhar" que corrige esse tipo de caso)
 *
 * O QUE FAZ
 *  • Faces uma a uma: a seção fica esmaecida e travada (e é ignorada no 3D) quando "Outras faces" não está em "Material próprio". Paredes que já
 *    usavam faces individuais com outro modo passam, uma vez, para "Material próprio" com o MESMO material que essas faces tinham (nada muda na
 *    tela).
 *  • Janela da parede no Ver em 3D: caixa "Mostrar face A e face B no 3D" (a mesma opção das Configurações 3D).
 *  • Porta/janela: "Soltar da parede" mostra de qual parede (nome); "🔗 Unir à parede" mostra a parede que vai receber. Parede: "🔗 Unir vértices"
 *    / "✂ Desunir vértices" mostram com qual(is) parede(s).
 *  • 📐 Linhas guia (Pilar, Viga, Viga-parapeito, Abóbada, Rampa, Peitoril/Pingadeira e Parede): uma caixa na janela liga/desliga as guias SÓ
 *    deste objeto (obj.guias361 = false esconde; padrão: ligadas). Vale no 3D (as marcas desenhadas enquanto se edita) — e entra no Ctrl+Z.
 *  • ⊾ Alinhar (janela da parede): cada ponta encosta na ponta de outra parede a até 2 cm (mesmo andar); sem vizinha, vai para a grade do
 *    snap; e, se a parede estiver a menos de 1° de um eixo, fica exatamente no eixo (a ponta 2 acompanha, com o mesmo comprimento).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView, V3 = () => window.View3D;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'ok', duration: d || 3200 }); } catch (e) { /* ignora */ } };
  const donos = () => [MV(), V3()].filter((M) => M && M._map);
  const nomeParede = (map, id) => { const w = map && (map.walls || []).find((x) => String(x.id) === String(id)); return w ? (w.nome || 'parede sem nome') : null; };

  /* ═════════════ Faces uma a uma × Outras faces ═════════════ */
  const hexDe = (rgb) => (rgb ? '#' + rgb.map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('') : '');
  function migrarFaces(map) {
    if (!map || map.faces361) return; let n = 0;
    (map.walls || []).forEach((w) => {
      const F = w.faces360; if (!F || !Object.keys(F).some((k) => F[k] && F[k].mat)) return;
      const o = Object.assign({ modo: 'a', material: 'concreto', cor: '' }, w.faceOutras329 || {}); if (o.modo === 'proprio') return;
      const fb = w.faceB326 || {};
      w.faceOutras329 = o.modo === 'b' && fb.ativo ? { modo: 'proprio', material: fb.material || 'concreto', cor: fb.cor || '' } : { modo: 'proprio', material: w.material || 'padrao', cor: hexDe(w.colorRGB) };
      n++;
    });
    map.faces361 = true; if (n) { try { DB.saveMap(map); } catch (e) { /* ignora */ } }
  }
  (function ganchoFaces(n) {
    const PF = window.ParedeFaces360; if (!PF || !PF.aplicar) { if (n < 200) setTimeout(() => ganchoFaces(n + 1), 300); return; } if (PF._g361) return; PF._g361 = true;
    const a0 = PF.aplicar; PF.aplicar = function (T, w) { const o = (w && w.faceOutras329) || {}; if (o.modo !== 'proprio') return; return a0.apply(this, arguments); };
  })(0);
  function travarFaces() {
    donos().forEach((M) => {
      const pn = M._wallPanelEl; if (!pn || !pn.isConnected) return;
      const sel = pn.querySelector('#fo329-modo'), d = pn.querySelector('.fi360'); if (!sel || !d) return;
      const on = sel.value === 'proprio';
      if (d.dataset.on361 === String(on)) return; d.dataset.on361 = String(on);
      d.style.opacity = on ? '' : '.45'; d.style.filter = on ? '' : 'grayscale(.6)';
      d.querySelectorAll('select, input').forEach((x) => { const mv = x.dataset.c360 ? ((d.querySelector('[data-m360="' + x.dataset.c360 + '"]') || {}).value || '') : null; x.disabled = !on || (mv !== null && (mv === '' || mv === 'a' || mv === 'b')); });
      const sm = d.querySelector('summary'); if (sm) sm.title = on ? '' : 'Escolha "Material próprio" em "Outras faces" para escolher face por face';
      let av = d.querySelector('.fi361-av'); if (!on && !av) { av = document.createElement('div'); av.className = 'fi361-av'; av.style.cssText = 'font-size:11px;color:#fbbf24;margin:2px 0'; av.textContent = '🔒 Só com "Outras faces" em "Material próprio".'; const s2 = d.querySelector('summary'); if (s2) s2.insertAdjacentElement('afterend', av); } else if (on && av) av.remove();
    });
  }
  setInterval(() => { try { donos().forEach((M) => migrarFaces(M._map)); travarFaces(); } catch (e) { /* ignora */ } }, 500);

  /* ═════════════ A|B na janela da parede no 3D ═════════════ */
  function abNo3D() {
    const V = V3(), pn = V && V._wallPanelEl; if (!pn || !pn.isConnected || pn.querySelector('.fab361-caixa')) return;
    const lig = () => !!(window.MapConfig && MapConfig._cache && MapConfig._cache.facesAB3D359);
    const lb = document.createElement('label'); lb.className = 'fab361-caixa'; lb.style.cssText = 'display:flex;align-items:center;gap:6px;margin:6px 8px 0;font-size:12.5px;cursor:pointer';
    lb.title = 'Mostra no 3D qual lado é a face A (azul-ciano) e qual é a face B (laranja) — faixa no pé e a letra no meio de cada face (a mesma opção das Configurações 3D)';
    lb.innerHTML = '<input type="checkbox"' + (lig() ? ' checked' : '') + '><span>Mostrar <b style="color:#22d3ee">face A</b> e <b style="color:#fb923c">face B</b> no 3D</span>';
    ['pointerdown', 'mousedown', 'click'].forEach((t) => lb.addEventListener(t, (e) => e.stopPropagation()));
    lb.querySelector('input').addEventListener('change', (e) => { try { MapConfig.set({ facesAB3D359: !!e.target.checked }); } catch (er) { /* ignora */ } });
    const cab = pn.firstElementChild; if (cab && cab.nextSibling) pn.insertBefore(lb, cab.nextSibling); else pn.appendChild(lb);
  }
  setInterval(() => { try { abNo3D(); const V = V3(), c = V && V._wallPanelEl && V._wallPanelEl.querySelector('.fab361-caixa input'); if (c && document.activeElement !== c) c.checked = !!(MapConfig._cache && MapConfig._cache.facesAB3D359); } catch (e) { /* ignora */ } }, 500);

  /* ═════════════ nomes no unir/soltar ═════════════ */
  function nomesUnirSoltar() {
    donos().forEach((M) => {
      [['porta', M._doorPanelEl, 'portas'], ['janela', M._windowPanelEl, 'janelas']].forEach(([k, pn, arr]) => {
        if (!pn || !pn.isConnected) return; const d = (M._map[arr] || []).find((x) => String(x.id) === pn.dataset.entityId); if (!d) return;
        const bs = pn.querySelector('#' + k + '-soltar');
        if (bs) { const nm = nomeParede(M._map, d.parentWallId), t = 'Soltar da parede' + (nm ? ' "' + nm + '"' : ''); if (bs.textContent !== t) { bs.textContent = t; bs.title = 'Esta ' + k + ' está presa à parede ' + (nm ? '"' + nm + '"' : '') + '. Soltar: ela fica no mesmo lugar, sem acompanhar a parede.'; } }
        const bu = pn.querySelector('#' + k + '-unir');
        if (bu && M === MV() && M._renderer) { if (!bu._t361 || performance.now() - bu._t361 > 600) { bu._t361 = performance.now(); let nm = null; try { const s = M._renderer.worldToScreen(d.x, d.y), c = M._hitTestWallForAttach(s.x, s.y); nm = c && c.wall ? (c.wall.nome || 'parede sem nome') : null; } catch (e) { /* ignora */ } const t = '🔗 Unir à parede' + (nm ? ' "' + nm + '"' : ''); if (bu.textContent !== t) bu.textContent = t; } }
      });
    });
    /* parede: Unir/Desunir vértices (cabeçalho da grade) */
    const M = MV(), el = document.getElementById('map-toolctx'), U = window.ParedeUniao326;
    if (M && el && U && U.parceiros && window.ParedePontas284) {
      const sel = ParedePontas284.selecionadas(M) || []; if (!sel.length) return;
      const ps = sel.flatMap((w) => U.parceiros(M, w)), nm = (lst) => [...new Set(lst.map((p) => p.o.nome || 'sem nome'))];
      const d = el.querySelector('[data-un326="d"]'), u = el.querySelector('[data-un326="u"]');
      const nd = nm(ps.filter((p) => p.unida)), nu = nm(ps.filter((p) => !p.unida));
      if (d) { const t = '✂ Desunir vértices' + (nd.length ? ' (de ' + nd.slice(0, 3).join(', ') + (nd.length > 3 ? '…' : '') + ')' : ''); if (d.textContent !== t) d.textContent = t; }
      if (u) { const t = '🔗 Unir vértices' + (nu.length ? ' (com ' + nu.slice(0, 3).join(', ') + (nu.length > 3 ? '…' : '') + ')' : ''); if (u.textContent !== t) u.textContent = t; }
    }
  }
  setInterval(() => { try { nomesUnirSoltar(); } catch (e) { /* ignora */ } }, 450);

  /* ═════════════ 📐 linhas guia opcionais ═════════════ */
  const MARCAS = ['pg359Marca', 'ab289Marca', 'reMarca', 'vpMarca', 'ppMarca', 'rp284Marca', 'pa361Marca'];
  const TIPOS_GUIA = new Set(['pilar', 'viga', 'viga-parapeito', 'abobada-berco', 'rampa', 'pingadeira', 'peitoril']);
  function donoDaMarca(g) { if (g.userData && g.userData.pa361Marca) { const V = V3(); const pn = V && V._wallPanelEl; return (window.ParedePerfil361 && document.getElementById('pp361-jan') && document.getElementById('pp361-jan').dataset.w) || (pn && pn.dataset.entityId) || null; } const p = g.parent; if (!p || p.type === 'Scene') return null; let id = null; p.traverse((m) => { if (!id && m.userData && m.userData.pick && m.userData.pick.ref) id = m.userData.pick.ref.id; }); return id; }
  function esconderGuias() {
    const V = V3(), eng = V && V._engine; if (!eng || !eng.scene || !V._map) return;
    const desl = new Set((V._map.objects || []).filter((o) => o.guias361 === false).map((o) => String(o.id))); (V._map.walls || []).forEach((w) => { if (w.guias361 === false) desl.add(String(w.id)); });
    /* só o 1º e o 2º nível (as marcas moram no grupo do objeto ou na cena): percorrer a cena inteira a cada 0,35 s pesaria */
    const cand = []; (eng.scene.children || []).forEach((c) => cand.push(c)); ((eng._group && eng._group.children) || []).forEach((g) => (g.children || []).forEach((c) => cand.push(c)));
    cand.forEach((o) => {
      const ud = o.userData; if (!ud || !MARCAS.some((k) => ud[k])) return;
      if (ud.dono361 === undefined) { ud.dono361 = donoDaMarca(o); const ob = ud.dono361 && (V._map.objects || []).find((x) => String(x.id) === String(ud.dono361)); if (ob && ob.tipo) TIPOS_GUIA.add(ob.tipo); }
      const vis = !(ud.dono361 && desl.has(String(ud.dono361))); if (o.visible !== vis) o.visible = vis;
    });
  }
  function caixaGuias() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (!pn.isConnected || pn.querySelector('.guias361')) return;
      const C = pn._ctxHist || (V3() && V3()._container && V3()._container.contains(pn) ? V3() : MV()), o = C && C._map && (C._map.objects || []).find((x) => String(x.id) === pn.dataset.entityId); if (!o || !TIPOS_GUIA.has(o.tipo)) return;
      const lb = document.createElement('label'); lb.className = 'guias361'; lb.style.cssText = 'display:flex;align-items:center;gap:6px;margin:6px 8px 2px;font-size:12.5px;cursor:pointer';
      lb.title = 'As linhas guia (faces em destaque e cotas) que aparecem no 3D enquanto se edita este objeto. Desligado: só neste objeto.';
      lb.innerHTML = '<input type="checkbox"' + (o.guias361 === false ? '' : ' checked') + '><span>📐 Linhas guia ao editar (só neste objeto)</span>';
      ['pointerdown', 'mousedown'].forEach((t) => lb.addEventListener(t, (e) => e.stopPropagation()));
      lb.querySelector('input').addEventListener('change', (e) => {
        const on = e.target.checked; [MV() && MV()._map, V3() && V3()._map, V3() && V3()._engine && V3()._engine.mapData].forEach((m) => { const x = m && (m.objects || []).find((q) => String(q.id) === String(o.id)); if (x) { if (on) delete x.guias361; else x.guias361 = false; } });
        try { if (C._saveMap) C._saveMap('Linhas guia do objeto'); else DB.saveMap(C._map); } catch (er) { /* ignora */ } esconderGuias();
      });
      const cab = pn.querySelector('.map-panel-head') || pn.firstElementChild; if (cab && cab.nextSibling) pn.insertBefore(lb, cab.nextSibling); else pn.appendChild(lb);
    });
  }
  setInterval(() => { try { caixaGuias(); esconderGuias(); } catch (e) { /* ignora */ } }, 350);

  /* ═════════════ ⊾ Alinhar (pontas nas pontas vizinhas, grade, eixo) ═════════════ */
  function alinhar(M, w) {
    const map = M._map, aP = map.alturaPiso || 2.8, andar = (x) => (x.piso || 0) * aP + (+x.elevacaoBase || 0);
    const outras = (map.walls || []).filter((x) => x !== w && Math.abs((x.piso || 0) - (w.piso || 0)) < 1e-9);
    const passo = (() => { try { return (M._efetivoSnapMetrosMouse && M._efetivoSnapMetrosMouse()) || 0.005; } catch (e) { return 0.005; } })();
    const perto = (x, y) => { let b = null; outras.forEach((o) => [[o.x1, o.y1], [o.x2, o.y2]].forEach(([ox, oy]) => { const d = Math.hypot(ox - x, oy - y); if (d <= 0.02 && (!b || d < b.d)) b = { d, x: ox, y: oy, nome: o.nome }; })); return b; };
    const sn = (v) => Math.round(v / passo) * passo;
    const p1 = perto(w.x1, w.y1), p2 = perto(w.x2, w.y2), L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
    let a = { x: p1 ? p1.x : sn(w.x1), y: p1 ? p1.y : sn(w.y1) }, b = { x: p2 ? p2.x : sn(w.x2), y: p2 ? p2.y : sn(w.y2) };
    let eixo = false;
    if (!p2) { const ang = Math.atan2(b.y - a.y, b.x - a.x), q = Math.round(ang / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(ang - q) < Math.PI / 180) { b = { x: +(a.x + Math.cos(q) * L).toFixed(6), y: +(a.y + Math.sin(q) * L).toFixed(6) }; if (Math.abs(Math.cos(q)) < 1e-9) b.x = a.x; if (Math.abs(Math.sin(q)) < 1e-9) b.y = a.y; eixo = true; } }
    void andar;
    const d1 = Math.hypot(a.x - w.x1, a.y - w.y1), d2 = Math.hypot(b.x - w.x2, b.y - w.y2);
    if (d1 < 1e-7 && d2 < 1e-7) { toast('⊾ A parede já está alinhada.'); return; }
    const antes = { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2 }, depois = { x1: +a.x.toFixed(6), y1: +a.y.toFixed(6), x2: +b.x.toFixed(6), y2: +b.y.toFixed(6) };
    const ap = (v) => { [MV() && MV()._map, V3() && V3()._map, V3() && V3()._engine && V3()._engine.mapData].forEach((m) => { const x = m && (m.walls || []).find((q) => q.id === w.id); if (x) Object.assign(x, v); }); try { Mapping.recalcBounds(M._map); } catch (e) { /* ignora */ } try { M._saveMap('⊾ Alinhar a parede'); } catch (e) { /* ignora */ } M._redrawDirty = true; try { const V = V3(); if (V && V._engine && V._container && V._container.isConnected) V._rebuildScene(); } catch (e) { /* ignora */ } };
    try { History.push({ label: '⊾ Alinhar a parede', undo: () => ap(antes), redo: () => ap(depois) }); } catch (e) { /* ignora */ }
    ap(depois);
    const mm = (v) => (v * 1000).toFixed(1).replace('.', ',') + ' mm';
    toast('⊾ Ponta 1 ' + (p1 ? 'encostou na ponta de "' + (p1.nome || 'parede') + '"' : 'foi para a grade') + ' (' + mm(d1) + '); ponta 2 ' + (p2 ? 'na de "' + (p2.nome || 'parede') + '"' : eixo ? 'no eixo, mesmo comprimento' : 'na grade') + ' (' + mm(d2) + ').', 'ok', 6000);
  }
  function botaoAlinhar() {
    donos().forEach((M) => {
      const pn = M._wallPanelEl; if (!pn || !pn.isConnected) return; const box = pn.querySelector('.pni346'); if (!box || box.querySelector('[data-a361="alinhar"]')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm'; b.dataset.a361 = 'alinhar'; b.style.cssText = 'width:100%;margin-top:4px';
      b.textContent = '⊾ Alinhar (pontas nas vizinhas, grade e eixo)';
      b.title = 'Cada ponta encosta na ponta de outra parede a até 2 cm (mesmo andar); sem vizinha, vai para a grade do snap. Se a parede estiver a menos de 1° de um eixo, fica exatamente nele (mesmo comprimento). Ctrl+Z desfaz.';
      b.addEventListener('click', (e) => { e.stopPropagation(); const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); if (w) alinhar(M, w); });
      box.appendChild(b);
    });
  }
  setInterval(() => { try { botaoAlinhar(); } catch (e) { /* ignora */ } }, 500);

  window.Parede361 = { migrarFaces, travarFaces, alinhar, esconderGuias, TIPOS_GUIA, MARCAS };
})();
