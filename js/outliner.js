/* =====================================================================================================================
 * js/outliner.js — [244ª rodada, 14/10/2026] OUTLINER DA CENA (estilo Blender) + PROPRIEDADES (lil-gui) — window.Outliner.
 *
 * Pedido: "Deve ser possível ver a árvore de objetos da cena, saber quais objetos estão vinculados a cada chunk. [...] uma janela/painel assim
 * como a tela 'Outliner' do Blender, com recursos do 'lil-gui'. Deste modo será possível editar cada objeto e identificá-lo hierarquicamente e
 * ter uma visão geral do projeto quanto ao que está em cena. Poder ver a árvore de organização dos setores se estão ativos ou não, poder tornar
 * cada objeto visível/invisível clicando em um botão de olho, ou o chunk todo. Também, tornar um objeto clicável/não clicável clicando em um
 * botão de cursor." (prompt "prompt-IA outliner.txt": Mundo → Setores → Chunks 3D → Estruturas / Detalhes → malhas; chunks inativos apagados;
 * olho e cursor herdados pelos filhos; lil-gui com posição, rotação, escala, material e debug — passou no frustum, distância à câmera;
 * sincronização sem refazer o DOM inteiro.)
 *
 * • Árvore: 🌍 Mundo → 🗺️ Setores (zonas do mapa, ativas ou não, com os objetos de cada uma) · 🧊 Chunks (cada bloco do corte por setor/chunk,
 *   com estado ativo / distante / fora do frustum) → 🧱 Estruturas e 🪑 Detalhes → objetos, paredes, portas, janelas e cabos · 🚗 Móveis ·
 *   ✳️ Fora dos chunks (chão, luzes, HLOD, peças assadas, gizmos). Os filhos só são montados quando o nó é aberto (até 300 por vez).
 * • 👁 olho: esconde o objeto / o chunk / a categoria inteira (Engine3D._olOcultos / _olOcultosNos — aplicado só no desenho do quadro,
 *   então nenhum corte o "desfaz"); vale nesta sessão do 3D. ↖ cursor: o objeto deixa de ser alvo da mira e do clique (_olSemClique, lido
 *   por Engine3D._isPickExcluded).
 * • Clicar no nome seleciona e abre as propriedades (lil-gui): posição X/Y/Z e rotação Y gravadas no mapa; rotação X/Z e escala só na vista;
 *   material (cor, opacidade, transparência, rugosidade, metalicidade — numa cópia do material, só nesta sessão); debug ao vivo.
 * • A cada 0,5 s só as classes/ícones das linhas montadas são atualizados (nada de refazer o DOM a cada quadro); a árvore é refeita quando a
 *   grade de chunks muda (no máximo a cada 2 s), mantendo o que estava aberto.
 * JavaScript global puro; sem dependências (usa window.lil — js/lil-gui-compat.js); funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rotTipo = (t) => { try { return (window.Icons && Icons.labelForAnyKey && Icons.labelForAnyKey(t)) || t; } catch (e) { return t; } };
  const O = { el: null, gui: null, sel: null, abertos: new Set(['mundo', 'chunks']), G: null, tRe: 0, t: 0, nos: new Map(), eng: null, dbg: {}, mostrar: new Map(), busca: '' };
  const eng = () => (window.View3D && View3D._engine) || null;
  const conjuntos = (E) => { if (!E._olOcultos) E._olOcultos = new Set(); if (!E._olOcultosNos) E._olOcultosNos = new Set(); if (!E._olSemClique) E._olSemClique = new Set(); return E; };

  // ─────────────────────────── modelo da árvore ───────────────────────────
  function nomeDeRef(r, tipoPick) { if (!r) return tipoPick || 'nó'; return r.nome || (tipoPick === 'wall' ? 'Parede' : tipoPick === 'porta' ? 'Porta' : tipoPick === 'janela' ? 'Janela' : rotTipo(r.tipo || tipoPick || 'objeto')); }
  function itemObj(c) { const pk = c.mesh.userData && c.mesh.userData.pick, r = pk && pk.ref; return { rid: 'o:' + (r && r.id != null ? r.id : c.mesh.uuid), tipo: 'obj', nome: nomeDeRef(r, pk && pk.type), sub: r && r.tipo ? rotTipo(r.tipo) : '', obj: r, node: c.mesh, ids: () => (r && r.id != null ? [r.id] : []), nos: () => (r && r.id != null ? [] : [c.mesh]) }; }
  function itensDeNos(lista, rotulo) {
    const porId = new Map(), soltos = [];
    lista.forEach((n) => { const pk = n.userData && n.userData.pick, r = pk && pk.ref; if (r && r.id != null) { let e = porId.get(r.id); if (!e) { e = { r, tp: pk.type, nos: [] }; porId.set(r.id, e); } e.nos.push(n); } else soltos.push(n); });
    const out = [];
    porId.forEach((e, id) => out.push({ rid: 'w:' + id, tipo: 'obj', nome: nomeDeRef(e.r, e.tp), sub: e.nos.length > 1 ? e.nos.length + ' trechos' : (e.tp === 'wall' ? 'parede' : e.tp || ''), obj: e.r, node: e.nos[0], nodes: e.nos, ids: () => [id], nos: () => [] }));
    soltos.forEach((n) => out.push({ rid: 'n:' + n.uuid, tipo: 'no', nome: (n.userData && n.userData.caboId != null ? 'Cabo ' + n.userData.caboId : n.name || rotulo || n.type), sub: n.type, node: n, ids: () => [], nos: () => [n] }));
    return out;
  }
  function nomeLivre(n) {
    const u = n.userData || {}, pk = u.pick;
    if (pk && pk.type === 'floor') return '🟫 Chão';
    if (u.hlodRaiz) return '🧩 HLOD (malha fundida ao longe)'; if (u.assadorRaiz) return '🍞 Peças assadas'; if (u.refGrid) return '▦ Grade de referência';
    if (u.bkChunk || u.bkPool) return '🏢 Andar fundido'; if (n.isLight) return '💡 ' + (n.type || 'Luz');
    if (pk && pk.ref) return nomeDeRef(pk.ref, pk.type);
    return (n.name || n.type || 'nó') + (n.children && n.children.length ? ' (' + n.children.length + ')' : '');
  }
  function agrupar(rid, nome, filhos, extra) { return Object.assign({ rid, tipo: 'grupo', nome, filhos, ids: () => juntar(filhos(), 'ids'), nos: () => juntar(filhos(), 'nos') }, extra || {}); }
  function juntar(lista, k) { const out = []; lista.forEach((m) => { const v = m[k] ? m[k]() : []; for (let i = 0; i < v.length; i++) out.push(v[i]); }); return out; }
  function raiz(E) {
    const G = E._corteBlocos, SV = window.SpatialOcclusionVolumeEngine, chunk = E._config && E._config.objetoRenderModo === 'chunk' && G;
    const filhos = [];
    if (SV && SV.zonas && SV.zonas.size) filhos.push(agrupar('setores', '🗺️ Setores (' + SV.zonas.size + ')', () => [...SV.zonas.entries()].map(([nome, z]) => agrupar('z:' + nome, nome, () => [...(z.membros || [])].map((o) => ({ rid: 'zo:' + o.id, tipo: 'obj', nome: nomeDeRef(o), sub: rotTipo(o.tipo), obj: o, ids: () => [o.id], nos: () => [] })), { zona: z, contagem: z.membros ? z.membros.size : 0 }))));
    if (chunk) {
      filhos.push(agrupar('chunks', '🧊 Chunks (' + G.blocos.length + ')', () => G.blocos.slice().sort((a, b) => a.k.localeCompare(b.k, undefined, { numeric: true })).map((b) => agrupar('c:' + b.k, 'Chunk [' + b.k + ']', () => [
        agrupar('ce:' + b.k, '🧱 Estruturas', () => b.grandes.map(itemObj).concat(itensDeNos(b.nos.filter((n) => b.nosPeq.indexOf(n) < 0), 'nó'))),
        agrupar('cd:' + b.k, '🪑 Detalhes', () => b.pequenos.map(itemObj).concat(itensDeNos(b.nosPeq.concat(b.nosCabo), 'cabo'))),
      ], { tipo: 'chunk', bloco: b, contagem: b.itens.length + b.nos.length + b.nosCabo.length }))));
      if (G.moveis && G.moveis.length) filhos.push(agrupar('moveis', '🚗 Móveis (' + G.moveis.length + ')', () => G.moveis.map(itemObj)));
    } else filhos.push({ rid: 'aviso', tipo: 'aviso', nome: 'Ative "Corte por setor/chunk" nas Configurações 3D para ver os chunks', ids: () => [], nos: () => [] });
    const livres = E._arvoreBase ? E._arvoreBase().livres : [];
    filhos.push(agrupar('livres', '✳️ Fora dos chunks (' + livres.length + ')', () => livres.map((n) => ({ rid: 'l:' + n.uuid, tipo: 'no', nome: nomeLivre(n), sub: n.type, node: n, obj: n.userData && n.userData.pick && n.userData.pick.ref && n.userData.pick.ref.id != null ? n.userData.pick.ref : null, ids: () => { const r = n.userData && n.userData.pick && n.userData.pick.ref; return r && r.id != null ? [r.id] : []; }, nos: () => { const r = n.userData && n.userData.pick && n.userData.pick.ref; return r && r.id != null ? [] : [n]; } }))));
    return agrupar('mundo', '🌍 Mundo — ' + esc((window.View3D && View3D._map && View3D._map.nome) || 'cena'), () => filhos);
  }

  // ─────────────────────────── estados (olho / cursor / ativo) ───────────────────────────
  function estadoOlho(E, m) {
    const ids = m.ids(), nos = m.nos(); if (!ids.length && !nos.length) return 'nada';
    let esc0 = 0; ids.forEach((id) => { if (E._olOcultos.has(id)) esc0++; }); nos.forEach((n) => { if (E._olOcultosNos.has(n)) esc0++; });
    return esc0 === 0 ? 'on' : esc0 === ids.length + nos.length ? 'off' : 'parcial';
  }
  function estadoClique(E, m) { const ids = m.ids(); if (!ids.length) return 'nada'; let k = 0; ids.forEach((id) => { if (E._olSemClique.has(id)) k++; }); return k === 0 ? 'on' : k === ids.length ? 'off' : 'parcial'; }
  function alternarOlho(E, m) { const st = estadoOlho(E, m), esconder = st !== 'off'; m.ids().forEach((id) => { if (esconder) E._olOcultos.add(id); else E._olOcultos.delete(id); }); m.nos().forEach((n) => { if (esconder) E._olOcultosNos.add(n); else E._olOcultosNos.delete(n); }); }
  function alternarClique(E, m) { const st = estadoClique(E, m), tirar = st !== 'off'; m.ids().forEach((id) => { if (tirar) E._olSemClique.add(id); else E._olSemClique.delete(id); }); }
  function classeAtivo(m) {
    if (m.bloco) return m.bloco.modo === 2 ? 'ol-ativo' : m.bloco.modo === 1 ? 'ol-longe' : 'ol-inativo';
    if (m.zona) return m.zona.ativo ? 'ol-ativo' : 'ol-inativo';
    return '';
  }

  // ─────────────────────────── DOM ───────────────────────────
  function linha(E, m, prof) {
    O.nos.set(m.rid, m);
    const temFilhos = typeof m.filhos === 'function', aberto = O.abertos.has(m.rid), so = estadoOlho(E, m), sc = estadoClique(E, m);
    const cont = m.contagem != null ? m.contagem : '';
    return '<div class="ol-row ' + classeAtivo(m) + (O.sel === m.rid ? ' ol-sel' : '') + (so === 'off' ? ' ol-oculto' : '') + '" data-rid="' + esc(m.rid) + '" style="padding-left:' + (4 + prof * 13) + 'px">'
      + '<span class="ol-tw">' + (temFilhos ? (aberto ? '▾' : '▸') : '') + '</span>'
      + '<span class="ol-nome" title="' + esc(m.nome + (m.sub ? ' — ' + m.sub : '')) + '">' + esc(m.nome) + (m.sub ? ' <i>' + esc(m.sub) + '</i>' : '') + '</span>'
      + (cont !== '' ? '<span class="ol-n">' + cont + '</span>' : '')
      + (so === 'nada' ? '<span class="ol-b"></span>' : '<button type="button" class="ol-b ol-olho ' + so + '" data-a="olho" title="Visível / oculto (nesta sessão do 3D)">' + (so === 'off' ? '◌' : '👁') + '</button>')
      + (sc === 'nada' ? '<span class="ol-b"></span>' : '<button type="button" class="ol-b ol-clique ' + sc + '" data-a="clique" title="Clicável / não clicável pela mira">' + (sc === 'off' ? '⊘' : '↖') + '</button>')
      + '</div>' + (temFilhos && aberto ? '<div class="ol-filhos" data-pai="' + esc(m.rid) + '">' + filhosHtml(E, m, prof + 1) + '</div>' : '');
  }
  function filhosHtml(E, m, prof) {
    let fs = m.filhos(); if (O.busca) fs = fs.filter((f) => f.tipo !== 'obj' && f.tipo !== 'no' || (f.nome + ' ' + (f.sub || '')).toLowerCase().includes(O.busca));
    const lim = O.mostrar.get(m.rid) || 300, html = fs.slice(0, lim).map((f) => linha(E, f, prof)).join('');
    return html + (fs.length > lim ? '<div class="ol-mais" data-mais="' + esc(m.rid) + '" style="padding-left:' + (4 + prof * 13) + 'px">… mostrar mais ' + Math.min(300, fs.length - lim) + ' de ' + (fs.length - lim) + '</div>' : '');
  }
  function montar() {
    const E = eng(); if (!E || !O.el) return; conjuntos(E); O.eng = E; O.G = E._corteBlocos; O.tRe = performance.now(); O.nos.clear();
    const arv = O.el.querySelector('.ol-arvore'), top = arv.scrollTop;
    arv.innerHTML = linha(E, raiz(E), 0); arv.scrollTop = top;
  }
  function refazerLinha(rid) {
    const E = eng(), m = O.nos.get(rid); if (!E || !m) return; const row = O.el.querySelector('.ol-row[data-rid="' + CSS.escape(rid) + '"]'); if (!row) return;
    const prof = Math.round((parseFloat(row.style.paddingLeft) - 4) / 13), sib = row.nextElementSibling, temBloco = sib && sib.classList.contains('ol-filhos') && sib.dataset.pai === rid;
    const tmp = document.createElement('div'); tmp.innerHTML = linha(E, m, prof);
    if (temBloco) sib.remove(); row.replaceWith(...tmp.childNodes);
  }
  /* atualização cirúrgica: só classes e ícones das linhas montadas */
  function atualizar() {
    const E = eng(); if (!O.el) return;
    if (!E || !View3D._container || !View3D._container.isConnected) { fechar(); return; }
    if (E !== O.eng) { montar(); return; }
    if (E._corteBlocos !== O.G && performance.now() - O.tRe > 2000) { montar(); return; }
    conjuntos(E);
    O.el.querySelectorAll('.ol-row').forEach((row) => {
      const m = O.nos.get(row.dataset.rid); if (!m) return;
      const ca = classeAtivo(m); row.classList.toggle('ol-ativo', ca === 'ol-ativo'); row.classList.toggle('ol-longe', ca === 'ol-longe'); row.classList.toggle('ol-inativo', ca === 'ol-inativo');
      const bo = row.querySelector('.ol-olho'); if (bo) { const so = estadoOlho(E, m); bo.className = 'ol-b ol-olho ' + so; bo.textContent = so === 'off' ? '◌' : '👁'; row.classList.toggle('ol-oculto', so === 'off'); }
      const bc = row.querySelector('.ol-clique'); if (bc) { const sc = estadoClique(E, m); bc.className = 'ol-b ol-clique ' + sc; bc.textContent = sc === 'off' ? '⊘' : '↖'; }
    });
    const st = O.el.querySelector('.ol-status'), cs = E._corteBlocosInfo;
    if (st) st.textContent = (cs ? cs.dentro + '/' + cs.blocos + ' chunks no frustum · ' + cs.ativos + ' ativos · ' : '') + E._olOcultos.size + ' ocultos · ' + E._olSemClique.size + ' sem clique';
    depurar();
  }

  // ─────────────────────────── propriedades (lil-gui) ───────────────────────────
  function nosDoModelo(m) { if (m.nodes) return m.nodes; if (m.node) return [m.node]; const E = eng(); if (m.obj && E && E._indiceIds) return E._indiceIds().get(m.obj.id) || []; return []; }
  function caixa(m) { const E = eng(), T = E && E.THREE; if (!T) return null; const b = new T.Box3(); nosDoModelo(m).forEach((n) => { n.updateMatrixWorld(true); b.expandByObject(n); }); if (m.bloco) b.copy(m.bloco.box); return b.isEmpty() ? null : b; }
  function depurar() {
    const m = O.sel && O.nos.get(O.sel), E = eng(); if (!m || !E || !E.camera3) return;
    const T = E.THREE, cam = E.camera3, b = caixa(m), d = O.dbg; if (!b) { d.frustum = '—'; return; }
    const fr = O._fr || (O._fr = new T.Frustum()), pm = O._pm || (O._pm = new T.Matrix4()); cam.updateMatrixWorld(); pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    const dentro = fr.intersectsBox(b), inteira = dentro && E._caixaInteira && E._caixaInteira(fr, b);
    d.frustum = dentro ? (inteira ? 'sim (inteiro)' : 'sim (em parte)') : 'não';
    d.distancia = +b.distanceToPoint(cam.position).toFixed(2);
    const nos = nosDoModelo(m); d.desenhado = nos.some((n) => { let a = n; while (a && a !== E._group) { if (!a.visible) return false; a = a.parent; } return !!a; });
    d.chamadas = nos.reduce((s, n) => s + (E._dcPeso ? E._dcPeso(n) : 0), 0);
    if (m.bloco) { const bl = m.bloco; d.estado = bl.modo === 2 ? 'ativo (tudo desenhado)' : bl.modo === 1 ? 'distante (estruturas + HLOD)' : 'fora (frustum/distância)'; d.objetos = bl.itens.length; d.estruturas = bl.grandes.length; d.detalhes = bl.pequenos.length; }
    if (m.zona) d.estado = m.zona.ativo ? 'ativo' : 'inativo';
  }
  function selecionar(rid) {
    const m = O.nos.get(rid); if (!m) return; O.sel = rid;
    O.el.querySelectorAll('.ol-row.ol-sel').forEach((r) => r.classList.remove('ol-sel')); const row = O.el.querySelector('.ol-row[data-rid="' + CSS.escape(rid) + '"]'); if (row) row.classList.add('ol-sel');
    abrirPropriedades(m);
  }
  function abrirPropriedades(m) {
    const caixaGui = O.el.querySelector('.ol-props'); if (O.gui) { O.gui.destroy(); O.gui = null; }
    if (!window.lil || !lil.GUI) { caixaGui.textContent = 'lil-gui não carregou.'; return; }
    const E = eng(), T = E && E.THREE, gui = new lil.GUI({ container: caixaGui, title: m.nome, autoPlace: false }); O.gui = gui; O.dbg = {}; depurar();
    const V = window.View3D, mapa = V && V._map, obj = m.obj && mapa && (mapa.objects || []).includes(m.obj) ? m.obj : null, nos = nosDoModelo(m), no = nos[0];
    if (obj) {
      const fo = gui.addFolder('Objeto'); fo.add(obj, 'nome').name('Nome').onFinishChange(() => { try { V._saveMap && V._saveMap(); } catch (e) { /* ignora */ } montarDepois(); });
      fo.add({ t: rotTipo(obj.tipo) + ' (' + obj.tipo + ')' }, 't').name('Tipo').disable();
      const ft = gui.addFolder('Transformação'); let pend = null, raf = 0;
      const gravar = (patch) => { pend = Object.assign(pend || {}, patch); if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const p = pend; pend = null; try { const alvo = window.Mapping && Mapping.updateObject ? Mapping.updateObject(mapa, obj.id, p) : Object.assign(obj, p); V._saveMap && V._saveMap(); E.rebuildObjectIncremental(alvo || obj); } catch (e) { console.warn('[Outliner]', e); } }); };
      const tr = { x: +obj.x || 0, y: +obj.elevacao || 0, z: +obj.y || 0, ry: Math.round(((obj.angulo || 0) * 180 / Math.PI) * 100) / 100 };
      ft.add(tr, 'x').name('Posição X (m)').onChange((v) => gravar({ x: v }));
      ft.add(tr, 'y').name('Posição Y — elevação (m)').onChange((v) => gravar({ elevacao: v }));
      ft.add(tr, 'z').name('Posição Z (m)').onChange((v) => gravar({ y: v }));
      ft.add(tr, 'ry', -360, 360, 1).name('Rotação Y (°)').onChange((v) => gravar({ angulo: v * Math.PI / 180 }));
      if (no) transformVista(ft, nos, true);
      gui.add({ f: () => { try { V._openObjectProperties3D(obj); } catch (e) { /* ignora */ } } }, 'f').name('📐 Abrir propriedades do objeto');
    } else if (no) { const ft = gui.addFolder('Transformação (nó da cena)'); transformVista(ft, nos, false); }
    if (no) materialGui(gui, nos);
    const fd = gui.addFolder('Debug técnico');
    fd.add(O.dbg, 'frustum').name('Passou no frustum').disable().listen();
    fd.add(O.dbg, 'distancia').name('Distância à câmera (m)').disable().listen();
    if (!m.bloco && !m.zona) { fd.add(O.dbg, 'desenhado').name('Desenhado neste quadro').disable().listen(); fd.add(O.dbg, 'chamadas').name('Chamadas estimadas').disable().listen(); }
    if (m.bloco) { ['estado', 'objetos', 'estruturas', 'detalhes'].forEach((k) => fd.add(O.dbg, k).name({ estado: 'Estado', objetos: 'Objetos', estruturas: 'Estruturas', detalhes: 'Detalhes' }[k]).disable().listen()); }
    if (m.zona) fd.add(O.dbg, 'estado').name('Setor').disable().listen();
    const b0 = caixa(m); if (b0 && T) gui.add({ ir: () => { const c = b0.getCenter(new T.Vector3()), r = Math.max(2, b0.getSize(new T.Vector3()).length() * 0.6), cm = V._camera; if (cm) { cm.x = c.x + r * 0.7; cm.z = c.z + r * 0.7; } } }, 'ir').name('🎯 Ir até');
  }
  function transformVista(f, nos, soParte) {
    const n = nos[0], q = { rx: +(n.rotation.x * 180 / Math.PI).toFixed(2), rz: +(n.rotation.z * 180 / Math.PI).toFixed(2), sx: n.scale.x, sy: n.scale.y, sz: n.scale.z, px: n.position.x, py: n.position.y, pz: n.position.z, ry: +(n.rotation.y * 180 / Math.PI).toFixed(2) };
    const ap = () => nos.forEach((x) => { x.rotation.x = q.rx * Math.PI / 180; x.rotation.z = q.rz * Math.PI / 180; x.scale.set(q.sx, q.sy, q.sz); if (!soParte) { x.position.set(q.px, q.py, q.pz); x.rotation.y = q.ry * Math.PI / 180; } x.matrixWorldAutoUpdate = true; x.updateMatrixWorld(true); });
    if (!soParte) { f.add(q, 'px').name('Posição X').onChange(ap); f.add(q, 'py').name('Posição Y').onChange(ap); f.add(q, 'pz').name('Posição Z').onChange(ap); f.add(q, 'ry', -360, 360, 1).name('Rotação Y (°)').onChange(ap); }
    f.add(q, 'rx', -180, 180, 1).name('Rotação X (°)' + (soParte ? ' — só na vista' : '')).onChange(ap);
    f.add(q, 'rz', -180, 180, 1).name('Rotação Z (°)' + (soParte ? ' — só na vista' : '')).onChange(ap);
    ['sx', 'sy', 'sz'].forEach((k, i) => f.add(q, k, 0.05, 5, 0.01).name('Escala ' + 'XYZ'[i] + (soParte ? ' — só na vista' : '')).onChange(ap));
  }
  function materialGui(gui, nos) {
    const malhas = []; nos.forEach((n) => n.traverse((x) => { if (x.isMesh && x.material && !Array.isArray(x.material)) malhas.push(x); }));
    if (!malhas.length) return; const m0 = malhas[0].material, fm = gui.addFolder('Material (' + m0.type + ', nesta sessão)');
    const clonar = () => { if (O._clonado === m0.uuid) return; const novo = m0.clone(); malhas.forEach((x) => { if (x.material === m0) x.material = novo; }); O._matAtivo = novo; O._clonado = m0.uuid; };
    const alvo = () => O._matAtivo && O._clonado === m0.uuid ? O._matAtivo : m0;
    const p = { cor: m0.color ? '#' + m0.color.getHexString() : '#ffffff', opacidade: m0.opacity != null ? m0.opacity : 1, transparente: !!m0.transparent, rugosidade: m0.roughness != null ? m0.roughness : 0.5, metalicidade: m0.metalness != null ? m0.metalness : 0 };
    O._matAtivo = null; O._clonado = null;
    if (m0.color) fm.addColor(p, 'cor').name('Cor').onChange((v) => { clonar(); alvo().color.set(v); });
    fm.add(p, 'opacidade', 0, 1, 0.01).name('Opacidade').onChange((v) => { clonar(); const a = alvo(); a.opacity = v; if (v < 1) { a.transparent = true; p.transparente = true; } a.needsUpdate = true; });
    fm.add(p, 'transparente').name('transparent').listen().onChange((v) => { clonar(); const a = alvo(); a.transparent = v; a.needsUpdate = true; });
    if (m0.roughness != null) fm.add(p, 'rugosidade', 0, 1, 0.01).name('Roughness').onChange((v) => { clonar(); alvo().roughness = v; });
    if (m0.metalness != null) fm.add(p, 'metalicidade', 0, 1, 0.01).name('Metalness').onChange((v) => { clonar(); alvo().metalness = v; });
  }
  let tMont = 0; function montarDepois() { clearTimeout(tMont); tMont = setTimeout(montar, 300); }

  // ─────────────────────────── janela ───────────────────────────
  function estilo() {
    if (document.getElementById('outlinerUi-css')) return; const st = document.createElement('style'); st.id = 'outlinerUi-css';
    st.textContent = '#outlinerUi{position:fixed;top:72px;right:14px;width:360px;height:72vh;min-width:260px;min-height:220px;z-index:960;display:flex;flex-direction:column;background:#1d1d1d;color:#d6d6d6;border:1px solid #3a3a3a;border-radius:6px;box-shadow:0 8px 28px rgba(0,0,0,.45);font:12px/1.3 -apple-system,"Segoe UI",system-ui,sans-serif;resize:both;overflow:hidden}'
      + '#outlinerUi .ol-cab{display:flex;align-items:center;gap:6px;padding:5px 8px;background:#2b2b2b;cursor:move;border-bottom:1px solid #111;font-weight:600}#outlinerUi .ol-cab b{flex:1}#outlinerUi .ol-cab button{background:#3d3d3d;color:#ddd;border:0;border-radius:3px;padding:2px 7px;cursor:pointer}'
      + '#outlinerUi .ol-barra{display:flex;gap:6px;padding:5px 6px;background:#242424;border-bottom:1px solid #111}#outlinerUi .ol-barra input{flex:1;background:#151515;color:#ddd;border:1px solid #333;border-radius:3px;padding:3px 6px;font:inherit}'
      + '#outlinerUi .ol-arvore{flex:1 1 55%;overflow:auto;padding:2px 0}#outlinerUi .ol-row{display:flex;align-items:center;gap:3px;height:20px;white-space:nowrap;cursor:default}#outlinerUi .ol-row:nth-child(odd){background:rgba(255,255,255,.018)}#outlinerUi .ol-row:hover{background:#2f3a48}'
      + '#outlinerUi .ol-row.ol-sel{background:#33485f;color:#fff}#outlinerUi .ol-tw{width:12px;text-align:center;cursor:pointer;opacity:.75;flex:none}#outlinerUi .ol-nome{flex:1;overflow:hidden;text-overflow:ellipsis;cursor:pointer}#outlinerUi .ol-nome i{opacity:.5;font-style:normal;font-size:11px}'
      + '#outlinerUi .ol-n{font-size:10.5px;opacity:.55;padding:0 4px}#outlinerUi .ol-b{width:20px;height:18px;flex:none;border:0;background:transparent;color:#ccc;cursor:pointer;font-size:12px;padding:0;border-radius:3px}#outlinerUi button.ol-b:hover{background:#444}'
      + '#outlinerUi .ol-b.off{color:#777}#outlinerUi .ol-b.parcial{color:#d9b25a}#outlinerUi .ol-row.ol-inativo>.ol-nome,#outlinerUi .ol-row.ol-inativo>.ol-n{opacity:.38}#outlinerUi .ol-row.ol-longe>.ol-nome{color:#9cc3ff}#outlinerUi .ol-row.ol-ativo>.ol-nome{color:#9ff0b8}'
      + '#outlinerUi .ol-row.ol-oculto>.ol-nome{opacity:.4;text-decoration:line-through}#outlinerUi .ol-mais{color:#8ab4f8;cursor:pointer;height:18px;font-size:11px}#outlinerUi .ol-props{flex:0 1 45%;overflow:auto;border-top:2px solid #111;background:#1f1f1f}'
      + '#outlinerUi .ol-status{font-size:10.5px;opacity:.7;padding:3px 8px;border-top:1px solid #111;background:#242424}#outlinerUi.minimizado{height:auto!important;resize:none}#outlinerUi.minimizado>:not(.ol-cab){display:none}';
    document.head.appendChild(st);
  }
  function abrir() {
    const E = eng(); if (!E) { try { Utils.toast('Abra o "Ver em 3D" para usar o Outliner.', { type: 'warn' }); } catch (e) { /* ignora */ } return null; }
    if (O.el && O.el.isConnected) { O.el.style.display = ''; montar(); return O.el; }
    estilo();
    const el = document.createElement('div'); el.id = 'outlinerUi';
    el.innerHTML = '<div class="ol-cab"><b>🌳 Outliner da cena</b><button type="button" data-a="refazer" title="Refazer a árvore">⟳</button><button type="button" data-a="min" title="Minimizar">–</button><button type="button" data-a="fechar" title="Fechar">✕</button></div>'
      + '<div class="ol-barra"><input type="search" placeholder="Filtrar objetos (nos nós abertos)…"></div><div class="ol-arvore"></div><div class="ol-props"><div style="padding:8px;opacity:.6">Clique no nome de um objeto ou chunk para ver as propriedades.</div></div><div class="ol-status"></div>';
    document.body.appendChild(el); O.el = el;
    ['pointerdown', 'mousedown', 'click', 'dblclick', 'wheel', 'keydown', 'keyup', 'contextmenu'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    /* arrastar pela barra de título */
    const cab = el.querySelector('.ol-cab'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; const mv = (ev) => { el.style.left = Math.max(0, ev.clientX - dx) + 'px'; el.style.top = Math.max(0, ev.clientY - dy) + 'px'; el.style.right = 'auto'; }; const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); }; document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); });
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]'), E2 = eng();
      if (a && a.dataset.a === 'fechar') { fechar(); return; } if (a && a.dataset.a === 'min') { el.classList.toggle('minimizado'); return; } if (a && a.dataset.a === 'refazer') { montar(); return; }
      const mais = e.target.closest('[data-mais]'); if (mais) { const rid = mais.dataset.mais; O.mostrar.set(rid, (O.mostrar.get(rid) || 300) + 300); refazerLinha(rid); return; }
      const row = e.target.closest('.ol-row'); if (!row || !E2) return; const rid = row.dataset.rid, m = O.nos.get(rid); if (!m) return;
      if (a && a.dataset.a === 'olho') { alternarOlho(conjuntos(E2), m); atualizar(); return; }
      if (a && a.dataset.a === 'clique') { alternarClique(conjuntos(E2), m); atualizar(); return; }
      if (e.target.closest('.ol-tw') || (typeof m.filhos === 'function' && !e.target.closest('.ol-nome'))) { if (O.abertos.has(rid)) O.abertos.delete(rid); else O.abertos.add(rid); refazerLinha(rid); return; }
      if (e.target.closest('.ol-nome')) { if (typeof m.filhos === 'function' && e.detail === 2) { if (O.abertos.has(rid)) O.abertos.delete(rid); else O.abertos.add(rid); refazerLinha(rid); } selecionar(rid); }
    });
    el.querySelector('.ol-barra input').addEventListener('input', (e) => { O.busca = e.target.value.trim().toLowerCase(); clearTimeout(O._tb); O._tb = setTimeout(montar, 250); });
    montar(); clearInterval(O.t); O.t = setInterval(atualizar, 500); atualizar();
    return el;
  }
  function fechar() { clearInterval(O.t); O.t = 0; if (O.gui) { O.gui.destroy(); O.gui = null; } if (O.el) O.el.remove(); O.el = null; O.sel = null; }

  /* botão no cabeçalho do 3D (ao lado do 📊 Rodapé) */
  function instalar() {
    const V = window.View3D; if (!V || V._outlinerUi) return !!V; V._outlinerUi = true;
    if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-outliner')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-outliner');
    const mount = V.mount;
    V.mount = async function () {
      const r = await mount.apply(this, arguments);
      try { const ref = document.getElementById('v3d-hud') || document.getElementById('v3d-subsolo'); if (ref && !document.getElementById('v3d-outliner')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-outliner'; b.title = 'Outliner da cena: árvore de setores, chunks, estruturas e detalhes, com olho (visível) e cursor (clicável)'; b.textContent = '🌳'; ref.after(b); } } catch (e) { /* ignora */ }
      return r;
    };
    const unmount = V.unmount; V.unmount = function () { fechar(); return unmount.apply(this, arguments); };
    document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-outliner'); if (!b) return; e.stopPropagation(); if (O.el) fechar(); else abrir(); }, true);
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }
  window.Outliner = { abrir, fechar, atualizar, montar, O, raiz };
})();
