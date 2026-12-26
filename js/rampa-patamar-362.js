/* js/rampa-patamar-362.js — [362ª, lote C] RAMPA E PATAMAR: 4 PAREDES EMBAIXO (PAREDES DE VERDADE), MATERIAL DE CADA FACE E LINHAS GUIA
 * (window.RampaPatamar362).
 *
 * Pedidos (verbatim):
 *  • Rampa: "Ao se selecionar a opção 'Maciço' no campo 'Embaixo da rampa', deve ser possível colocar todas as texturas de paredes nas 5 faces.
 *    Inclusive, deve ser possível colocar quatro paredes em baixo da rampa, tendo todos os controles que tem no objeto Parede para cada uma das
 *    4 paredes. [...] Deve ser possível controlar as texturas de todas as faces da rampa também. Construa um jeito de que seja simples e não
 *    polua de botões na janela de propriedades." + "Deve ter as linhas guia assim como o objeto Pilar, se ainda não tem."
 *  • Patamar: "deve ser possível colocar 4 paredes em baixo deve além dos pilares. Cada uma parede com todos os recursos do objeto Parede. Deve
 *    ter as linhas guia assim como o objeto Pilar [...]. Deve ser possível colocar texturas diferentes em todas as faces."
 *
 * Como funciona (uma seção recolhível "🧱 Paredes embaixo · 🎨 Faces · 📐 Guias" na janela da Rampa e do Patamar):
 *  • PAREDES EMBAIXO: 4 caixas (Frente, Trás, Esquerda, Direita). Marcar cria uma PAREDE de verdade no mapa (a mesma camada e andar), por
 *    dentro da borda do objeto e com o topo encostado no fundo da laje — na rampa, as laterais têm o topo inclinado (seguindo cada lance e
 *    patamar: uma parede por trecho) e a de trás tem a altura do topo; a da frente (no pé) não existe (altura 0). Cada parede é uma Parede
 *    completa: "✎" abre a janela dela (faces A/B, espessura, materiais e todas as texturas de parede, aberturas…). Com "Maciço" elas
 *    revestem as faces do corpo. Mover/girar/redimensionar o objeto leva as paredes junto (as propriedades delas ficam). Desmarcar apaga a
 *    parede. Tudo com Ctrl+Z.
 *  • 🎨 FACES: escolha a face (Topo, Embaixo, Esquerda, Direita, Frente, Trás) e o material da Biblioteca de materiais (madeiras, metais,
 *    pedras, cerâmicas, tintas…) — vale para o concreto do corpo/laje daquela face; "Do objeto" volta ao original.
 *  • 📐 LINHAS GUIA (padrão ligadas): com a janela aberta, cotas de Largura, Profundidade e Altura em volta do objeto no 3D; a do campo em
 *    edição fica amarela e mais grossa (como no Pilar).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView, V3 = () => window.View3D;
  const num = (v, d) => (v != null && v !== '' && Number.isFinite(+v) ? +v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  const uid = (p) => (window.Utils && Utils.uid ? Utils.uid(p) : p + '_' + Math.random().toString(36).slice(2, 9));
  const TIPOS = /^(rampa|patamar)$/;
  const LADOS = [['frente', 'Frente'], ['tras', 'Trás'], ['esq', 'Esquerda'], ['dir', 'Direita']];
  const FACES = [['topo', 'Topo'], ['fundo', 'Embaixo'], ['esq', 'Esquerda'], ['dir', 'Direita'], ['frente', 'Frente'], ['tras', 'Trás']];
  const mapaDe = (o) => { const M = MV(), V = V3(); if (M && M._map && (M._map.objects || []).indexOf(o) >= 0) return M._map; if (V && V._map && (V._map.objects || []).indexOf(o) >= 0) return V._map; return (M && M._map) || (V && V._map); };

  /* ═════════ geometria: segmentos de parede de cada lado (coordenadas locais do objeto: x = largura, z = profundidade, y = altura) ═════════ */
  function perfil(o) {   /* fundo da laje ao longo de z (de −D/2 a +D/2): [[z, y], …] */
    const W = num(o.largura, 1.2), D = num(o.profundidade, 3), H = num(o.altura, 0.5);
    if (o.tipo === 'patamar') { const s = Object.assign({ espessura: 0.12, cheio: false }, o.patamar282 || {}); const t = Math.max(0.03, num(s.espessura, 0.12)); return { W, D, pts: [[-D / 2, Math.max(0.01, H - t)], [D / 2, Math.max(0.01, H - t)]] }; }
    /* rampa reta: o mesmo perfil do construtor (o "top" do trecho, menos a espessura da laje) */
    try {
      const RC = window.ODRampaCanteiro, L = RC && RC.layout362 ? RC.layout362(o) : null;
      if (L && L.Lay && L.Lay.f === 'reto' && L.Lay.trechos[0] && Array.isArray(L.Lay.trechos[0].top)) { const t = Math.max(0.04, num(L.s.espessura, 0.12)), macico = L.s.preench === 'macico'; return { W: L.W, D: L.D, pts: L.Lay.trechos[0].top.map(([u, y]) => [u - L.D / 2, Math.max(0.001, macico ? y - 0.02 : y - t)]), reto: true }; }
      if (L && L.Lay && L.Lay.f !== 'reto') return { W, D, pts: [], reto: false };
    } catch (e) { /* ignora */ }
    return { W, D, pts: [[-D / 2, 0.001], [D / 2, Math.max(0.01, H - 0.12)]] };
  }
  function segmentos(o, lado, esp) {
    const P = perfil(o); if (!P.pts || P.pts.length < 2) return []; const hw = P.W / 2 - esp / 2, hd = P.D / 2 - esp / 2, pts = P.pts.map(([z, y]) => [Math.max(-hd, Math.min(hd, z)), y]);
    const yEm = (z) => { for (let i = 0; i + 1 < P.pts.length; i++) { const [z0, y0] = P.pts[i], [z1, y1] = P.pts[i + 1]; if (z >= z0 - 1e-6 && z <= z1 + 1e-6) return z1 - z0 < 1e-9 ? y1 : y0 + (y1 - y0) * (z - z0) / (z1 - z0); } return z < P.pts[0][0] ? P.pts[0][1] : P.pts[P.pts.length - 1][1]; };
    if (lado === 'esq' || lado === 'dir') { const x = lado === 'esq' ? -hw : hw, out = []; for (let i = 0; i + 1 < pts.length; i++) { const [z0, y0] = pts[i], [z1, y1] = pts[i + 1]; if (z1 - z0 < 0.02) continue; out.push({ a: [x, z0], b: [x, z1], h0: y0, h1: y1 }); } return out; }
    const z = lado === 'frente' ? hd : -hd, h = yEm(z); if (h < 0.02) return [];
    return [{ a: [-hw, z], b: [hw, z], h0: h, h1: h }];
  }
  const paraMapa = (o, x, z) => { const a = num(o.angulo, 0), c = Math.cos(a), s = Math.sin(a); return [+(o.x + x * c - z * s).toFixed(5), +(o.y + x * s + z * c).toFixed(5)]; };
  function geomParede(o, sg) {
    const [x1, y1] = paraMapa(o, sg.a[0], sg.a[1]), [x2, y2] = paraMapa(o, sg.b[0], sg.b[1]);
    const g = { x1, y1, x2, y2, height: Math.max(0.001, +sg.h0.toFixed(4)), piso: o.piso || 0, elevacaoBase: num(o.elevacao, 0) };
    g.alturaFim359 = Math.abs(sg.h1 - sg.h0) > 1e-4 ? +sg.h1.toFixed(4) : null; return g;
  }
  const COMUNS = ['material', 'colorRGB', 'espessura', 'faceB326', 'faces360', 'texFaces360', 'revestimento', 'rodape', 'tinta360', 'faceOutras329'];
  function paredesDe(m, o, lado) { return (m.walls || []).filter((w) => w && w.sob362 && w.sob362.obj === o.id && w.sob362.lado === lado).sort((a, b) => (a.sob362.i || 0) - (b.sob362.i || 0)); }
  function criarLado(m, o, lado) {
    const esp = 0.12, sgs = segmentos(o, lado, esp); if (!sgs.length) return 0;
    sgs.forEach((sg, i) => { const w = Object.assign({ id: uid('wall'), espessura: esp, layerId: o.layerId, criadoEm: new Date().toISOString(), nome: (o.nome || (o.tipo === 'rampa' ? 'Rampa' : 'Patamar')) + ' — parede ' + (LADOS.find((x) => x[0] === lado) || [0, lado])[1].toLowerCase() + (sgs.length > 1 ? ' ' + (i + 1) : ''), sob362: { obj: o.id, lado, i } }, geomParede(o, sg)); if (w.alturaFim359 == null) delete w.alturaFim359; m.walls.push(w); });
    return sgs.length;
  }
  /** segue o objeto: reposiciona (e refaz a quantidade de trechos) mantendo as propriedades de cada parede */
  function sincronizar(m) {
    if (!m || !Array.isArray(m.walls)) return false; let mudou = false;
    const objs = new Map((m.objects || []).filter((o) => o && TIPOS.test(o.tipo)).map((o) => [o.id, o]));
    const grupos = new Map(); m.walls.forEach((w) => { if (!w || !w.sob362) return; const k = w.sob362.obj + '|' + w.sob362.lado; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(w); });
    grupos.forEach((ws, k) => {
      const [oid, lado] = k.split('|'), o = objs.get(oid); ws.sort((a, b) => (a.sob362.i || 0) - (b.sob362.i || 0));
      if (!o) { m.walls = m.walls.filter((w) => ws.indexOf(w) < 0); mudou = true; return; }
      const base = ws[0], esp = num(base.espessura, 0.12), sgs = segmentos(o, lado, esp);
      while (ws.length > sgs.length) { const x = ws.pop(); m.walls = m.walls.filter((w) => w !== x); mudou = true; }
      sgs.forEach((sg, i) => {
        let w = ws[i]; if (!w) { w = JSON.parse(JSON.stringify(base)); w.id = uid('wall'); w.sob362 = { obj: o.id, lado, i }; m.walls.push(w); ws.push(w); mudou = true; }
        const g = geomParede(o, sg); ['x1', 'y1', 'x2', 'y2', 'height', 'piso', 'elevacaoBase'].forEach((c) => { if (Math.abs(num(w[c], 0) - g[c]) > 1e-5) { w[c] = g[c]; mudou = true; } });
        if (g.alturaFim359 == null) { if (w.alturaFim359 != null) { delete w.alturaFim359; mudou = true; } } else if (Math.abs(num(w.alturaFim359, -1) - g.alturaFim359) > 1e-5) { w.alturaFim359 = g.alturaFim359; mudou = true; }
        if (w.layerId !== o.layerId && o.layerId) { w.layerId = o.layerId; mudou = true; }
        if (i > 0) COMUNS.forEach((c) => { const a = JSON.stringify(base[c]), b = JSON.stringify(w[c]); if (a !== b) { if (base[c] === undefined) delete w[c]; else w[c] = JSON.parse(a); mudou = true; } });
      });
    });
    return mudou;
  }
  async function salvar(m, rot) { const M = MV(), V = V3(); try { if (M && M._map === m) { M._redrawDirty = true; await M._saveMap(rot); } else await DB.saveMap(m); } catch (e) { /* ignora */ } try { if (V && V._map === m && V._afterMapMutated) await V._afterMapMutated(); else if (V && V._map && V._map.id === m.id && V._afterMapMutated) await V._afterMapMutated(); } catch (e) { /* ignora */ } }
  function comHistorico(m, rot, fn) {
    const antes = JSON.stringify(m.walls || []); fn(); const depois = JSON.stringify(m.walls || []); if (antes === depois) return;
    const ap = (txt) => { const mm = (MV() && MV()._map && MV()._map.id === m.id) ? MV()._map : m; mm.walls = JSON.parse(txt); salvar(mm, rot); };
    try { if (window.History && History.push) History.push({ label: rot, undo: () => ap(antes), redo: () => ap(depois) }); } catch (e) { /* ignora */ }
    salvar(m, rot);
  }
  function alternarLado(o, lado, on) {
    const m = mapaDe(o); if (!m) return;
    comHistorico(m, on ? '🧱 Parede embaixo' : '🧱 Tirar parede de baixo', () => { m.walls = m.walls || []; if (on) { if (!paredesDe(m, o, lado).length && !criarLado(m, o, lado)) toast('Desse lado não cabe parede (altura 0 no pé da rampa).', 'warn'); } else m.walls = m.walls.filter((w) => !(w.sob362 && w.sob362.obj === o.id && w.sob362.lado === lado)); });
  }
  function abrirParede(o, lado) {
    const m = mapaDe(o), w = m && paredesDe(m, o, lado)[0]; if (!w) return;
    const V = V3(); try { if (V && V._container && V._container.isConnected && V._container.getClientRects().length && V._abrirPropsParede3D) { V._abrirPropsParede3D(w); return; } } catch (e) { /* ignora */ }
    try { MV()._openWallPanel(w); } catch (e) { console.warn('[362] abrir parede', e); }
  }

  /* ═════════ 🎨 material por face ═════════ */
  function classe(nx, ny, nz) { if (ny > 0.5) return 'topo'; if (ny < -0.5) return 'fundo'; if (Math.abs(nx) >= Math.abs(nz)) return nx < 0 ? 'esq' : 'dir'; return nz > 0 ? 'frente' : 'tras'; }
  function aplicarFaces(eng, o) {
    const F = o.faces362 || {}, chave = JSON.stringify(F); const B = window.BibliotecaMateriais; if (!eng || !eng.THREE || !B) return;
    const T = eng.THREE, raizes = new Set();
    (window.Desempenho && Desempenho.malhasDoId ? Desempenho.malhasDoId(eng, o.id) : (eng._pickMeshes || [])).forEach((m) => { const pk = m && m.userData && m.userData.pick; if (!pk || !pk.ref || String(pk.ref.id) !== String(o.id)) return; let r = m; while (r.parent && r.parent !== eng._group && r.parent !== eng.scene) r = r.parent; raizes.add(r); });
    raizes.forEach((r) => {
      if (r.userData.f362 === chave) return; r.userData.f362 = chave; r.updateMatrixWorld(true); const inv = new T.Matrix4().copy(r.matrixWorld).invert();
      const mats = {}; Object.keys(F).forEach((k) => { const T5 = window.Texturas375; if (F[k] && T5 && T5.emMetros(F[k])) { const m5 = T5.material(eng, F[k]); if (m5) mats[k] = m5; return; } const p = F[k] && B.MAT[F[k]]; if (p) { try { mats[k] = B.materialDe(eng, p, {}, null); } catch (e) { /* ignora */ } } });   /* [375ª] + texturas do Piso e da Parede */
      r.traverse((mesh) => {
        if (!mesh.isMesh || !mesh.geometry || !mesh.geometry.attributes.position) return;
        const orig = mesh.userData.f362orig || (Array.isArray(mesh.material) ? null : mesh.material); if (!orig || !(orig.userData && orig.userData.f362)) return;
        mesh.userData.f362orig = orig;
        if (!Object.keys(mats).length) { if (mesh.userData.f362geo) { mesh.geometry = mesh.userData.f362geo; } mesh.material = orig; return; }
        const g0 = mesh.userData.f362geo || mesh.geometry; mesh.userData.f362geo = g0; const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.clearGroups();
        const P = g.attributes.position, mw = new T.Matrix4().multiplyMatrices(inv, mesh.matrixWorld), nm = new T.Matrix3().getNormalMatrix(mw), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
        const lista = ['_'].concat(Object.keys(mats)), idx = (k) => { const i = lista.indexOf(k); return i < 0 ? 0 : i; };
        let ini = 0, atual = -1;
        for (let i = 0; i < P.count; i += 3) {
          a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); n.subVectors(c, b).cross(new T.Vector3().subVectors(a, b)).applyMatrix3(nm).normalize();
          const k = idx(classe(n.x, n.y, n.z)); if (k !== atual) { if (atual >= 0) g.addGroup(ini, i - ini, atual); ini = i; atual = k; }
        }
        if (atual >= 0) g.addGroup(ini, P.count - ini, atual);
        if (window.Texturas375) g.groups.forEach((gr) => { const k = lista[gr.materialIndex]; if (k !== '_' && Texturas375.emMetros(F[k])) Texturas375.uv(T, g, gr.start, gr.count); });   /* [375ª] assentamento em metros, na superfície da face */
        mesh.geometry = g; mesh.material = lista.map((k) => (k === '_' ? orig : mats[k]));
      });
    });
  }

  /* ═════════ 📐 linhas guia (cotas) ═════════ */
  const G = { campo: null };
  function limparGuias(eng) { if (!eng || !eng._group) return; const IC = window.IndiceCena372; const fora = IC ? IC.comMarca(eng._group, 'g362').slice() : []; if (!IC) eng._group.traverse((x) => { if (x.userData && x.userData.g362) fora.push(x); }); if (!fora.length) return;   /* [372ª] índice da cena */ fora.forEach((x) => { if (x.parent) x.parent.remove(x); x.traverse((y) => { if (y.geometry) y.geometry.dispose(); }); }); }
  function guias(eng, o, campo) {
    const T = eng.THREE; let raiz = null; (window.Desempenho && Desempenho.malhasDoId ? Desempenho.malhasDoId(eng, o.id) : (eng._pickMeshes || [])).some((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.ref && String(pk.ref.id) === String(o.id)) { raiz = m; while (raiz.parent && raiz.parent !== eng._group && raiz.parent !== eng.scene) raiz = raiz.parent; return true; } return false; });
    if (!raiz) return;
    const chave = [o.id, campo, o.largura, o.profundidade, o.altura, o.x, o.y, o.angulo].join('|'); if (raiz.userData.g362k === chave && raiz.children.some((x) => x.userData && x.userData.g362)) return; limparGuias(eng); raiz.userData.g362k = chave;
    const W = num(o.largura, 1), D = num(o.profundidade, 1), H = num(o.altura, 0.5), grp = new T.Group(); grp.userData = { g362: true, semPick: true };
    const lm = (on) => new T.LineBasicMaterial({ color: on ? 0xffd166 : 0x22d3ee, depthTest: false, transparent: true, opacity: on ? 1 : 0.85 });
    const linha = (A, B, on) => { const l = new T.Line(new T.BufferGeometry().setFromPoints([A, B]), lm(on)); l.renderOrder = 1000; grp.add(l); if (on) { [0.006, -0.006].forEach((d) => { const l2 = new T.Line(new T.BufferGeometry().setFromPoints([A.clone().addScalar(d), B.clone().addScalar(d)]), lm(true)); l2.renderOrder = 1000; grp.add(l2); }); } };
    const V = (x, y, z) => new T.Vector3(x, y, z), tick = (P0, d, on) => linha(P0.clone().sub(d), P0.clone().add(d), on);
    const k = (c) => campo && c.test(campo), cL = k(/larg|lance|^rp-w|largura/i), cP = k(/prof|comp|run|^rp-lp|profundidade/i), cH = k(/alt|desn|^rp-h|esp|^pt-esp|altura/i);
    const off = 0.12;
    linha(V(-W / 2, 0.01, D / 2 + off), V(W / 2, 0.01, D / 2 + off), cL); tick(V(-W / 2, 0.01, D / 2 + off), V(0, 0, 0.05), cL); tick(V(W / 2, 0.01, D / 2 + off), V(0, 0, 0.05), cL);
    linha(V(W / 2 + off, 0.01, -D / 2), V(W / 2 + off, 0.01, D / 2), cP); tick(V(W / 2 + off, 0.01, -D / 2), V(0.05, 0, 0), cP); tick(V(W / 2 + off, 0.01, D / 2), V(0.05, 0, 0), cP);
    linha(V(W / 2 + off, 0, D / 2 + off), V(W / 2 + off, H, D / 2 + off), cH); tick(V(W / 2 + off, 0, D / 2 + off), V(0.05, 0, 0), cH); tick(V(W / 2 + off, H, D / 2 + off), V(0.05, 0, 0), cH);
    /* contorno da pegada */ [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(([a, b, c2, d]) => linha(V(a * W / 2, 0.005, b * D / 2), V(c2 * W / 2, 0.005, d * D / 2), false));
    grp.traverse((x) => { x.raycast = () => {}; x.frustumCulled = false; });
    raiz.add(grp);
  }

  /* ═════════ seção na janela ═════════ */
  function painel() {
    [MV(), V3()].forEach((M) => {
      const pn = M && (M._panelEl && M._panelEl.isConnected ? M._panelEl : null); if (!pn || !M._map) return;
      const o = (M._map.objects || []).find((x) => String(x.id) === String(pn.dataset.entityId)); if (!o || !TIPOS.test(o.tipo)) return;
      let d = pn.querySelector('.rp362'); const m = M._map;
      const estado = LADOS.map(([k]) => paredesDe(m, o, k).length).join(',') + '|' + JSON.stringify(o.faces362 || {}) + '|' + (o.guias362 === false);
      if (d && d.dataset.id === String(o.id) && d.dataset.e === estado) return;
      const aberto = d ? d.open : false; if (d) d.remove();
      d = document.createElement('details'); d.className = 'map-panel-section rp362'; d.dataset.id = String(o.id); d.dataset.e = estado; d.open = aberto;
      const B = window.BibliotecaMateriais, F = o.faces362 || {};
      const optMat = (sel) => (window.Texturas375 ? Texturas375.opcoes(sel, 'Do objeto (concreto)') : '<option value="">Do objeto (concreto)</option>') + (window.Texturas375 ? '' : B ? Object.keys(B.FAM).map((f) => '<optgroup label="' + esc(B.FAM[f]) + '">' + B.L.filter((x) => x[2] === f).map((x) => '<option value="' + x[0] + '"' + (sel === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</optgroup>').join('') : '');
      const pre = o.tipo === 'rampa' && (((o.rampa || {}).preench) === 'macico'), retoOk = o.tipo === 'patamar' || !((o.rampa || {}).formato) || (o.rampa || {}).formato === 'reto';
      d.innerHTML = '<summary class="map-panel-section-title" style="cursor:pointer">🧱 Paredes embaixo · 🎨 Faces · 📐 Guias</summary>'
        + '<div style="font-size:11.5px;opacity:.8;margin:2px 0 4px">' + (pre ? 'Maciço: as paredes revestem as faces do corpo — cada uma com todas as texturas e controles da Parede.' : 'Cada parede é uma Parede completa (faces A/B, espessura, materiais, texturas, aberturas). O topo encosta no fundo da laje.') + '</div>'
        + (retoOk ? '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:3px 8px">' + LADOS.map(([k, r]) => { const n = paredesDe(m, o, k).length; return '<span style="display:flex;gap:4px;align-items:center"><label style="display:flex;gap:4px;align-items:center;flex:1"><input type="checkbox" data-ps="' + k + '"' + (n ? ' checked' : '') + ' style="width:auto"> ' + r + (n > 1 ? ' <small>(' + n + ' trechos)</small>' : '') + '</label>' + (n ? '<button type="button" class="icon-btn sm" data-pe="' + k + '" title="Abrir a janela desta parede">✎</button>' : '') + '</span>'; }).join('') + '</div>' : '<div style="font-size:11.5px;opacity:.8">Paredes embaixo: só na rampa reta (no L e no U ainda não).</div>')
        + '<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:6px"><span>🎨 Face</span><select data-fc362>' + FACES.map(([k, r]) => '<option value="' + k + '">' + r + (F[k] ? ' ●' : '') + '</option>').join('') + '</select><select data-fm362 style="max-width:170px">' + optMat(F.topo) + '</select></div>'
        + '<label style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-g362' + (o.guias362 === false ? '' : ' checked') + ' style="width:auto"> 📐 Linhas guia no 3D (Largura, Profundidade, Altura; a do campo em edição fica amarela)</label>';
      const ref = pn.querySelector('.map-panel-actions'); if (ref && ref.parentNode) ref.parentNode.insertBefore(d, ref); else pn.appendChild(d);
      d.addEventListener('pointerdown', (e) => e.stopPropagation());
      d.querySelectorAll('[data-ps]').forEach((c) => c.addEventListener('change', () => alternarLado(o, c.dataset.ps, c.checked)));
      d.querySelectorAll('[data-pe]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); abrirParede(o, b.dataset.pe); }));
      const fc = d.querySelector('[data-fc362]'), fm = d.querySelector('[data-fm362]');
      fc.addEventListener('change', () => { fm.innerHTML = optMat((o.faces362 || {})[fc.value]); });
      fm.addEventListener('change', () => { const f = Object.assign({}, o.faces362 || {}); if (fm.value) f[fc.value] = fm.value; else delete f[fc.value]; gravarObj(o, Object.keys(f).length ? { faces362: f } : { faces362: null }, '🎨 Material da face'); });
      d.querySelector('[data-g362]').addEventListener('change', (e) => gravarObj(o, { guias362: e.target.checked ? null : false }, '📐 Linhas guia'));
    });
  }
  function gravarObj(o, patch, rot) {
    const antes = {}; Object.keys(patch).forEach((k) => { antes[k] = o[k] === undefined ? null : JSON.parse(JSON.stringify(o[k])); });
    const ap = (p) => { Object.keys(p).forEach((k) => { if (p[k] == null) delete o[k]; else o[k] = JSON.parse(JSON.stringify(p[k])); }); const m = mapaDe(o); if (m) salvar(m, rot); };
    try { if (window.History && History.push) History.push({ label: rot, undo: () => ap(antes), redo: () => ap(patch) }); } catch (e) { /* ignora */ }
    ap(patch);
  }
  document.addEventListener('focusin', (e) => { const el = e.target; if (el && el.closest && el.closest('.map2d-props-panel') && /^(INPUT|SELECT)$/.test(el.tagName)) G.campo = el.id || el.name || ''; }, true);
  (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);

  /* ═════════ laço: sincronia das paredes, faces e guias ═════════ */
  let ultSync = '';
  setInterval(() => {
    try { painel(); } catch (e) { /* ignora */ }
    /* paredes acompanham o objeto (só quando algo mudou) */
    [MV() && MV()._map, V3() && V3()._map].forEach((m) => {
      if (!m || !(m.walls || []).some((w) => w && w.sob362)) return;
      const ass = (m.objects || []).filter((o) => o && TIPOS.test(o.tipo)).map((o) => [o.id, o.x, o.y, o.angulo, o.largura, o.profundidade, o.altura, o.piso, o.elevacao, o.layerId, JSON.stringify(o.rampa || o.patamar282 || {})].join(',')).join(';') + '#' + (m.walls || []).filter((w) => w && w.sob362).map((w) => w.id + COMUNS.map((c) => JSON.stringify(w[c] || '')).join('')).join(',');
      if (ass === ultSync) return; ultSync = ass;
      if (sincronizar(m)) salvar(m, '🧱 Paredes embaixo acompanham o objeto');
    });
    const V = V3(), eng = V && V._engine; if (!eng || !V._map || !V._container || !V._container.isConnected) return;
    (V._map.objects || []).forEach((o) => { if (o && TIPOS.test(o.tipo) && (o.faces362 || (eng._group && eng._group.children.length))) { try { aplicarFaces(eng, o); } catch (e) { /* ignora */ } } });
    /* guias: janela de um destes objetos aberta no 3D (ou no 2D, com o 3D aberto) */
    const pn = document.querySelector('.map2d-props-panel[data-panel-type="object"]'); const o = pn && (V._map.objects || []).find((x) => String(x.id) === String(pn.dataset.entityId));
    if (!window.Guias375 && o && TIPOS.test(o.tipo) && o.guias362 !== false && pn.getClientRects().length) guias(eng, o, G.campo); else limparGuias(eng);
  }, 400);

  window.RampaPatamar362 = { perfil, segmentos, criarLado, sincronizar, alternarLado, paredesDe, aplicarFaces, guias, painel, abrirParede };
})();
