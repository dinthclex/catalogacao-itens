/* =====================================================================================================================
 * js/fusao-objetos.js — [225ª] FUNDIR / DESFUNDIR OBJETOS NUMA MALHA SÓ (window.FusaoObjetos).
 *
 * Pedido: "Deve haver algum jeito de poder selecionar diversos objetos e poder fundi-los/desfundi-los em uma única malha, caso sejam do
 * mesmo material, isto otimizará a renderização, pois será uma única draw call. Por exemplo, uma estrutura de um prédio de dois andares,
 * com vigas, pilares, parapeitos, vigas-calha podem ser fundidas em um único objeto."
 *
 * COMO FUNCIONA
 *   • Dados: os objetos continuam existindo no mapa (2D, propriedades, camadas, backup… tudo igual); o que muda é que ganham
 *     `fusaoId`, e o mapa guarda `map.fusoes = [{ id, nome, membros:[ids] }]`. Desfundir = tirar a marca (nada é perdido).
 *   • 3D: depois de montar a cena (Engine3D.setScene) cada fusão junta as malhas de todos os membros AGRUPADAS POR MATERIAL — peças com o
 *     mesmo material viram UMA malha (1 draw call); materiais diferentes viram uma malha por material. As malhas originais saem da cena.
 *     Um objeto da fusão reconstruído (painel, desfazer…) refaz a fusão inteira. Membros nunca ficam para depois no carregamento por
 *     partes (SceneStreamer).
 *   • Mira/seleção no 3D: a malha fundida responde como um objeto só (o 1º membro; o destaque cobre a fusão inteira). Arrastar no 3D fica
 *     bloqueado para fusões (mova no 2D, ou desfunda). Peças animadas (portas, tampa do vaso, gavetas…) param de animar enquanto fundidas.
 *   • 2D: Selecionar vários objetos → botão "🧩 Fundir" na barra da ferramenta; com um membro selecionado, "Desfundir". Ctrl+Z desfaz.
 *     Clicar num membro de uma fusão seleciona a fusão inteira (Alt + clique seleciona só aquele membro).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const uid = () => (window.Utils && Utils.uid ? Utils.uid('fus') : 'fus_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));

  /* ───────── dados ───────── */
  function fusoes(map) { if (!map) return []; if (!Array.isArray(map.fusoes)) map.fusoes = []; return map.fusoes; }
  function fusaoDe(map, objId) { const o = (map && map.objects || []).find((x) => x.id === objId); return o && o.fusaoId ? fusoes(map).find((f) => f.id === o.fusaoId) || null : null; }
  function limparOrfas(map) {
    const objs = new Map((map.objects || []).map((o) => [o.id, o]));
    map.fusoes = fusoes(map).filter((f) => {
      f.membros = (f.membros || []).filter((id) => { const o = objs.get(id); return o && o.fusaoId === f.id; });
      if (f.membros.length < 2) { f.membros.forEach((id) => { const o = objs.get(id); if (o) delete o.fusaoId; }); return false; }
      return true;
    });
    (map.objects || []).forEach((o) => { if (o.fusaoId && !map.fusoes.some((f) => f.id === o.fusaoId)) delete o.fusaoId; });
  }
  /** Funde os objetos `ids` (≥ 2). Membros de outras fusões saem delas. Devolve a fusão, ou null. */
  function fundir(map, ids, nome) {
    const objs = (map.objects || []).filter((o) => ids.indexOf(o.id) >= 0 && !o.reticuloMetrico);
    if (objs.length < 2) return null;
    objs.forEach((o) => { if (o.fusaoId) { const f0 = fusoes(map).find((f) => f.id === o.fusaoId); if (f0) f0.membros = f0.membros.filter((id) => id !== o.id); } });
    const f = { id: uid(), nome: nome || ('Fusão de ' + objs.length + ' objetos'), membros: objs.map((o) => o.id) };
    fusoes(map).push(f); objs.forEach((o) => { o.fusaoId = f.id; });
    limparOrfas(map);
    return f;
  }
  function desfundir(map, fusaoId) {
    const f = fusoes(map).find((x) => x.id === fusaoId); if (!f) return false;
    (map.objects || []).forEach((o) => { if (o.fusaoId === fusaoId) delete o.fusaoId; });
    map.fusoes = fusoes(map).filter((x) => x.id !== fusaoId);
    return true;
  }

  /* ───────── 3D ───────── */
  const ehMembro = (n, ids) => { const p = n && n.userData && n.userData.pick; return !!(p && p.ref && ids.has(p.ref.id)); };
  /** Junta as geometrias (com a matriz de cada malha) num BufferGeometry não indexado: posição, normal, uv (+ cor se o material usar). */
  function juntar(T, itens, comCor) {
    let n = 0; const prep = [];
    itens.forEach(({ geo, m }) => {
      if (!geo || !geo.attributes || !geo.attributes.position) return;
      let g = geo.index ? geo.toNonIndexed() : geo.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(m); n += g.attributes.position.count; prep.push(g);
    });
    if (!n) return null;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), cor = comCor ? new Float32Array(n * 3).fill(1) : null; let o = 0;
    prep.forEach((g) => {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array.subarray(0, c * 3), o * 3); nor.set(g.attributes.normal.array.subarray(0, c * 3), o * 3);
      if (g.attributes.uv && g.attributes.uv.itemSize === 2) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2);
      if (cor && g.attributes.color && g.attributes.color.itemSize >= 3) { const a = g.attributes.color.array, s = g.attributes.color.itemSize; for (let i = 0; i < c; i++) { cor[(o + i) * 3] = a[i * s]; cor[(o + i) * 3 + 1] = a[i * s + 1]; cor[(o + i) * 3 + 2] = a[i * s + 2]; } }
      o += c; g.dispose();
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (cor) out.setAttribute('color', new T.BufferAttribute(cor, 3));
    out.computeBoundingSphere(); out.computeBoundingBox();
    return out;
  }

  /** Remove da cena as malhas fundidas da fusão `fid` (antes de refazê-la). */
  function removerFundidas(eng, fid) {
    const fora = eng._group.children.filter((n) => n.userData && n.userData.fusaoGrupo === fid);
    fora.forEach((n) => { eng._group.remove(n); n.traverse((m) => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); });
    if (fora.length) { const set = new Set(); fora.forEach((n) => n.traverse((m) => set.add(m))); eng._pickMeshes = (eng._pickMeshes || []).filter((m) => !set.has(m)); eng.pickables = (eng.pickables || []).filter((p) => !(p && p.fusaoGrupo === fid)); }
  }

  /** Funde, na cena do motor `eng`, os membros da fusão `f`. */
  function fundirNaCena(eng, f) {
    if (!eng || !eng._group || !eng.mapData || eng.mode === 'wireframe') return 0;
    const T = eng.THREE, ids = new Set(f.membros), objs = (eng.mapData.objects || []).filter((o) => ids.has(o.id));
    if (objs.length < 2) return 0;
    removerFundidas(eng, f.id);
    const nos = eng._group.children.filter((no) => { if (no.userData && no.userData.fusaoGrupo) return false; if (ehMembro(no, ids)) return true; let a = false; no.traverse && no.traverse((n) => { if (!a && ehMembro(n, ids)) a = true; }); return a; });
    if (!nos.length) return 0;
    eng._group.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(eng._group.matrixWorld).invert();
    const porMat = new Map();   /* malhas instanciadas/multimaterial ficam como estão (a fusão só junta o que dá) */
    nos.forEach((no) => no.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || (m.userData && m.userData._inst)) return;
      for (let q = m; q && q !== no.parent; q = q.parent) if (q.visible === false) return;   /* peças escondidas (raio-X etc.) ficam de fora */
      const mats = Array.isArray(m.material) ? null : m.material; if (!mats) return;
      const k = mats.uuid; if (!porMat.has(k)) porMat.set(k, { mat: mats, itens: [], sombra: false, recebe: false, ordem: m.renderOrder || 0 });
      const e = porMat.get(k); e.itens.push({ geo: m.geometry, m: new T.Matrix4().multiplyMatrices(inv, m.matrixWorld) }); e.sombra = e.sombra || m.castShadow; e.recebe = e.recebe || m.receiveShadow;
    }));
    if (!porMat.size) return 0;
    /* pick da fusão: o 1º membro responde pela fusão inteira */
    const caixa = new T.Box3(); nos.forEach((no) => caixa.expandByObject(no));
    const c = caixa.getCenter(new T.Vector3()), tam = caixa.getSize(new T.Vector3());
    const pick = { id: objs[0].id, type: 'object', ref: objs[0], fusaoGrupo: f.id, pos: { x: c.x, y: c.y, z: c.z }, center: { x: c.x, y: c.y, z: c.z }, radius: tam.length() / 2, obb: { half: { x: tam.x / 2, y: tam.y / 2, z: tam.z / 2 }, rotY: 0 } };
    /* [363ª] "no prédio O, numa sala que tem 16 PCs, ao mirar em um PC (gabinete), ele não é destacado. Uma região maior acaba ficando em
       destaque [...] Deve ser possível mirar em cada dispositivo individualmente." — os 16 gabinetes estavam FUNDIDOS numa malha só e a mira
       devolvia a caixa da fusão inteira. Agora cada membro guarda a sua caixa (e as geometrias, para a silhueta): a mira acerta a fusão e
       escolhe o membro que o raio atravessa primeiro (js/ver3d-363.js). A fusão continua sendo 1 chamada de desenho. */
    const membros363 = [];
    nos.forEach((no) => {
      let ref = null; no.traverse((n) => { if (!ref && ehMembro(n, ids)) ref = n.userData.pick.ref; }); if (!ref) return;
      const bx = new T.Box3().setFromObject(no); if (bx.isEmpty()) return; const cc = bx.getCenter(new T.Vector3()), tt = bx.getSize(new T.Vector3());
      const geos = []; no.traverse((m) => { if (m.isMesh && m.geometry && m.visible !== false && !(m.userData && (m.userData.semPick || m.userData.vpMarca))) geos.push({ geo: m.geometry, m: new T.Matrix4().multiplyMatrices(inv, m.matrixWorld) }); });
      membros363.push({ id: ref.id, type: 'object', ref, fusaoGrupo: f.id, membroFusao363: true, pos: { x: cc.x, y: cc.y, z: cc.z }, center: { x: cc.x, y: cc.y, z: cc.z }, radius: tt.length() / 2, obb: { half: { x: Math.max(0.01, tt.x / 2), y: Math.max(0.01, tt.y / 2), z: Math.max(0.01, tt.z / 2) }, rotY: 0 }, geos363: geos });
    });
    pick.membros363 = membros363;
    const grupo = new T.Group(); grupo.userData.fusaoGrupo = f.id; grupo.name = 'fusao:' + f.id;
    let n = 0;
    porMat.forEach((e) => {
      const geo = juntar(T, e.itens, !!e.mat.vertexColors); if (!geo) return;
      const mesh = new T.Mesh(geo, e.mat); mesh.castShadow = e.sombra; mesh.receiveShadow = e.recebe; mesh.renderOrder = e.ordem; mesh.userData.pick = pick; mesh.userData.fusaoGrupo = f.id; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      grupo.add(mesh); (eng._pickMeshes = eng._pickMeshes || []).push(mesh); n++;
    });
    if (!n) return 0;
    /* tira as malhas originais da cena (as que entraram na fusão); nós com peças que não dá para fundir continuam, sem as fundidas */
    const usados = new Set(); porMat.forEach((e) => e.itens.forEach((it) => usados.add(it.geo)));
    nos.forEach((no) => {
      let sobra = false; no.traverse((m) => { if (m.isMesh && !usados.has(m.geometry) && m.visible !== false) sobra = true; });
      if (!sobra) { eng._group.remove(no); no.traverse((m) => { if (m.isMesh && m.geometry && !(m.geometry.userData && m.geometry.userData.compartilhado)) m.geometry.dispose(); }); }   /* [363ª] dispose só libera a GPU: a silhueta de um membro reenvia a geometria se precisar */
      else no.traverse((m) => { if (m.isMesh && usados.has(m.geometry)) m.visible = false; });
    });
    const tirar = new Set(); nos.forEach((no) => no.traverse((m) => { if (m.isMesh && usados.has(m.geometry)) tirar.add(m); }));
    eng._pickMeshes = eng._pickMeshes.filter((m) => !tirar.has(m));
    eng.pickables = (eng.pickables || []).filter((p) => !(p && p.ref && ids.has(p.ref.id))); eng.pickables.push(pick);
    eng._group.add(grupo);
    eng._fusoesInfo = eng._fusoesInfo || {}; eng._fusoesInfo[f.id] = { malhas: n, membros: objs.length };
    return n;
  }
  function aplicarTodas(eng) {
    if (!eng || !eng.mapData) return;
    const fs = Array.isArray(eng.mapData.fusoes) ? eng.mapData.fusoes : [];
    eng._fusoesInfo = {};
    fs.forEach((f) => { try { fundirNaCena(eng, f); } catch (e) { console.warn('[Fusão] ', f.id, e); } });
  }

  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || E.prototype._fusaoPatch) return !!E;
    E.prototype._fusaoPatch = true;
    const s0 = E.prototype.setScene;
    E.prototype.setScene = function () { const r = s0.apply(this, arguments); try { aplicarTodas(this); } catch (e) { console.warn('[Fusão]', e); } return r; };
    const r0 = E.prototype.rebuildObjectIncremental;
    E.prototype.rebuildObjectIncremental = function (obj) {
      if (!obj || !obj.fusaoId || this._refazendoFusao || !this.mapData) {
        const r = r0.apply(this, arguments);
        /* objeto que saiu de uma fusão: a fusão antiga é refeita sem ele */
        if (obj && !obj.fusaoId && this._group && this._group.children.some((n) => n.userData && n.userData.fusaoGrupo)) { try { (this.mapData.fusoes || []).forEach((f) => { if (this._fusoesInfo && this._fusoesInfo[f.id] && (this._fusoesInfo[f.id].membros !== f.membros.length)) refazerFusao(this, f); }); } catch (e) { /* ignora */ } }
        return r;
      }
      const f = (this.mapData.fusoes || []).find((x) => x.id === obj.fusaoId);
      if (!f) return r0.apply(this, arguments);
      return refazerFusao(this, f);
    };
    return true;
  }
  /** Refaz a fusão `f` inteira: tira as malhas fundidas, remonta cada membro e funde de novo. */
  function refazerFusao(eng, f) {
    removerFundidas(eng, f.id);
    eng._refazendoFusao = true;
    try { (eng.mapData.objects || []).forEach((o) => { if (f.membros.indexOf(o.id) >= 0) eng.rebuildObjectIncremental(o); }); }
    finally { eng._refazendoFusao = false; }
    return fundirNaCena(eng, f) > 0;
  }
  /* membros nunca ficam para depois no carregamento por partes */
  function instalarStreamer() {
    const S = window.SceneStreamer; if (!S || S._fusaoPatch) return; S._fusaoPatch = true;
    const a0 = S.adiar.bind(S); S.adiar = function (eng, obj) { if (obj && obj.fusaoId) return false; return a0(eng, obj); };
  }
  if (!instalar()) document.addEventListener('DOMContentLoaded', instalar);
  instalarStreamer(); if (!window.SceneStreamer) document.addEventListener('DOMContentLoaded', instalarStreamer);

  /** Redesenha o 3D aberto depois de fundir/desfundir pelo 2D. */
  function refazer3D(map) {
    const V = window.View3D; if (!V || !V._engine || !V._map || !map || V._map.id !== map.id) return;
    if (V._map !== map) { V._map.fusoes = JSON.parse(JSON.stringify(map.fusoes || [])); (V._map.objects || []).forEach((o) => { const m = (map.objects || []).find((x) => x.id === o.id); if (m) { if (m.fusaoId) o.fusaoId = m.fusaoId; else delete o.fusaoId; } }); }
    try { V._rebuildScene(); } catch (e) { /* ignora */ }
  }

  /* fusões sem membros suficientes (objetos apagados) somem na gravação */
  (function () { const D = window.DB; if (!D || D._fusaoPatch) return; D._fusaoPatch = true; const s0 = D.saveMap; D.saveMap = function (m) { try { if (m && Array.isArray(m.fusoes) && m.fusoes.length) limparOrfas(m); } catch (e) { /* ignora */ } return s0.apply(this, arguments); }; })();

  /* Alt pressionado: clique seleciona só o membro (não a fusão inteira) */
  window.__altDown = false;
  window.addEventListener('keydown', (e) => { if (e.key === 'Alt') window.__altDown = true; }, true);
  window.addEventListener('keyup', (e) => { if (e.key === 'Alt') window.__altDown = false; }, true);
  window.addEventListener('blur', () => { window.__altDown = false; });
  window.addEventListener('pointerdown', (e) => { window.__altDown = !!e.altKey; }, true);

  window.FusaoObjetos = { fundir, desfundir, fusaoDe, fusoes, limparOrfas, fundirNaCena, aplicarTodas, refazerFusao, refazer3D };
})();
