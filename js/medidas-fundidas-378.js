/* =====================================================================================================================
 * js/medidas-fundidas-378.js — [378ª] AS MEDIDAS DO 3D (📏 Trena) NUMA MALHA SÓ (window.MedidasFundidas378)
 *
 * Pedido (literal): "Pesquise sobre as melhores técnicas para otimizar e tornar fluido (sem travadinhas) a experiência. [...] A meta é deixar
 * em torno de 10 a 15 fps."
 *
 * CAUSA MEDIDA (mapa com 3.688 medidas, tudo ligado): perto da câmera cada medida são 8 pedaços de linha + 2 pontas + o ponto do meio, cada um
 * com a sua malha e o seu material: 253 das 433 chamadas de desenho do quadro eram medidas (≈ 25 ms por quadro no desenho por software).
 *
 * O QUE FAZ: os pedaços visíveis das medidas viram UMA malha (cor por vértice), por tipo de desenho (por cima de tudo ou não). A regra de cada
 * pedaço (some atrás de parede, some longe, vira linha simples a partir de X m) continua sendo a de sempre: aqui só se copia para a malha o que
 * está visível, quando algo muda (no máximo ~7×/s). Clicar numa medida continua achando o pedaço original.
 * No desenho por software o 3D monta no máximo 80 medidas a até 15 m (js/medidas-3d-372.js) — mais longe que isso o número não é legível.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.MedidasFundidas378) return;
  const est = { pedacos: 0, visiveis: 0, malhas: 0, refeitas: 0 }, BIT = 1 << 30, dados = new WeakMap(); let S = null;
  const simples = (m) => m && m.isMeshBasicMaterial && !m.map && !m.wireframe && m.visible !== false;
  function chave(n) { const m = n.material; return (m.depthTest === false ? 'c' : 'p') + (m.transparent ? 't' + Math.round((m.opacity == null ? 1 : m.opacity) * 20) : '') + '|' + (n.renderOrder || 0) + '|' + (m.depthWrite === false ? 0 : 1); }
  /** a bolinha do meio (192 triângulos) e as pontas têm 1 a 3 cm: uma vez por geometria, reduzidas a ~20 triângulos (80 medidas: 15,6 → 4 mil triângulos) */
  const LEVE = new WeakMap(); function leve(g) {
    if (LEVE.has(g)) return LEVE.get(g); const P = g.attributes.position, nv = P.count, ix = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: nv }, (_, i) => i), MS = window.MeshoptSimplifier; let r = g.index ? g.index.array : null; if (!MS || !MS.supported || !MedidasFundidas378.pronto) return r;
    if (ix.length > 60) try { const pos = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); } const q = MS.simplify(ix, pos, 3, 60, 0.35, ['Permissive'])[0]; if (q.length >= 12) r = q; } catch (e) { /* fica a original */ }
    LEVE.set(g, r); return r;
  }
  function copiaDe(T, n) {
    let d = dados.get(n); if (d && d.g === n.geometry && d.cor === n.material.color.getHex()) return d; n.updateWorldMatrix(true, false); const P = n.geometry.attributes.position, nv = P.count, e = n.matrixWorld.elements, pos = new Float32Array(nv * 3), ix = leve(n.geometry), ni = ix ? ix.length : nv, c = n.material.color;
    for (let i = 0; i < nv; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); pos[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    d = { g: n.geometry, cor: c.getHex(), pos, nv, ni, ix, r: c.r, gg: c.g, b: c.b }; dados.set(n, d); return d;
  }
  function visivel(n, g) { let p = n; while (p && p !== g) { if (p.visible === false) return false; p = p.parent; } return true; }
  function quadro(T3) {
    const eng = T3 && T3._engine, g = T3 && T3._trena3DGroup, T = eng && eng.THREE; if (!g || !T || !eng.scene) { if (S) soltar(); return; } if (S && S.g !== g) soltar(); if (!S && window.CelulaUnica378) CelulaUnica378.prepararRaio(T); if (!S) S = { g, eng, folhas: [], sig: '', t: 0, tC: 0, malhas: new Map() };
    const ag = performance.now(); if (ag - S.t < 140) return; S.t = ag;
    if (g.children.length !== S.nF || ag - S.tC > 1000 || (T3._trena3DEntries || null) !== S.ent) { S.nF = g.children.length; S.ent = T3._trena3DEntries || null; S.tC = ag; const L = []; g.traverse((n) => { if (n.isMesh && !n.isInstancedMesh && n.geometry && n.geometry.attributes.position && simples(n.material)) { L.push(n); if (n.userData.med378 == null) { n.userData.med378 = n.layers.mask; n.layers.mask = BIT; } } }); S.folhas = L; }
    let sig = g.visible === false ? 'oculto' : '', nVis = 0; const vis = []; if (g.visible !== false) for (let i = 0; i < S.folhas.length; i++) { const n = S.folhas[i]; if (!n.parent || !visivel(n, g)) continue; vis.push(n); nVis++; sig += n.id + ','; }
    est.pedacos = S.folhas.length; est.visiveis = nVis; if (sig === S.sig) return; S.sig = sig; est.refeitas++;
    const G = new Map(); vis.forEach((n) => { const k = chave(n); let L = G.get(k); if (!L) { L = []; G.set(k, L); } L.push(n); }); S.malhas.forEach((m, k) => { if (!G.has(k)) m.visible = false; });
    G.forEach((L, k) => {
      let nv = 0, ni = 0; const D = L.map((n) => { const d = copiaDe(T, n); nv += d.nv; ni += d.ni; return d; }); const pos = new Float32Array(nv * 3), cor = new Float32Array(nv * 3), ind = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let ov = 0, oi = 0;
      for (const d of D) { pos.set(d.pos, ov * 3); for (let i = 0; i < d.nv; i++) { const o = (ov + i) * 3; cor[o] = d.r; cor[o + 1] = d.gg; cor[o + 2] = d.b; } if (d.ix) for (let i = 0; i < d.ni; i++) ind[oi + i] = d.ix[i] + ov; else for (let i = 0; i < d.ni; i++) ind[oi + i] = ov + i; ov += d.nv; oi += d.ni; }
      let m = S.malhas.get(k); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(cor, 3)); geo.setIndex(new T.BufferAttribute(ind, 1)); geo.boundingSphere = new T.Sphere(new T.Vector3(), 1e7);
      if (!m) { const m0 = L[0].material, mt = m0.clone(); mt.color.setRGB(1, 1, 1); mt.vertexColors = true; mt.userData = { compartilhado: true }; m = new T.Mesh(geo, mt); m.name = 'medidas378'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = L[0].renderOrder; m.raycast = () => { /* o clique é nos pedaços originais */ }; Object.assign(m.userData, { semPick: true, skip2D: true, semOrcamento: true, semLod372: true, semOclusao: true }); eng.scene.add(m); S.malhas.set(k, m); }
      else { m.geometry.dispose(); m.geometry = geo; } m.visible = true; if (!m.parent) eng.scene.add(m);
    });
    est.malhas = G.size;
  }
  function soltar() { if (!S) return; S.malhas.forEach((m) => { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); }); S.folhas.forEach((n) => { if (n.userData.med378 != null) { n.layers.mask = n.userData.med378; delete n.userData.med378; } }); S = null; }
  let n = 0; const iv = setInterval(() => {
    const T3 = window.Trena3D; if (T3 && T3.prototype && T3.prototype._trena3DUpdateLabels && !T3.prototype._f378) {
      const P = T3.prototype; P._f378 = true; const f0 = P._trena3DUpdateLabels; P._trena3DUpdateLabels = function () { const r = f0.apply(this, arguments); try { if (((window.MapConfig && MapConfig._cache) || {}).medidasFundidas378 !== false) quadro(this); else if (S) soltar(); } catch (e) { if (!est.erro) { est.erro = String(e && e.message || e); console.warn('[378ª] medidas fundidas', e); } } return r; };
      clearInterval(iv);
    } else if (++n > 400) clearInterval(iv);
  }, 150);
  window.MedidasFundidas378 = { est, soltar, pronto: false }; try { if (window.MeshoptSimplifier) MeshoptSimplifier.ready.then(() => { MedidasFundidas378.pronto = true; }).catch(() => { /* sem wasm: geometria original */ }); } catch (e) { /* ignora */ }
})();
