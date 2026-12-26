/* =====================================================================================================================
 * js/instancias-379.js — [379ª] MALHAS COM MUITAS CÓPIAS: SÓ AS CÓPIAS QUE APARECEM, E AS DE LONGE COM MENOS TRIÂNGULOS
 *   (window.Instancias379)
 *
 * Pedido (literal): "Após fazer essa integração, continue com os testes que faltavam e novos testes que possam surgir." + a decisão do projeto:
 * "As peças não podem desaparecer; longe, usar caixas ou imagens simples, com distância configurável."
 *
 * CAUSA MEDIDA (sala de teste com 216 mesas iguais, célula única desligada — é o caso de quem tem placa de vídeo): as cópias iguais viram uma malha
 * só com uma matriz por cópia (InstancedMesh), e essa malha ia INTEIRA para a tela se uma única cópia aparecesse: 2.121.336 triângulos por quadro,
 * dos quais 1.283.644 à vista. Uma única malha dessas (674.784 triângulos) já passava do limite de 500 mil; o corte por limite para no primeiro que
 * não cabe, e 443 de 468 itens saíam do quadro — parede, piso e computador junto. Os níveis de detalhe (js/lod-malhas-372.js) não valiam para elas.
 *
 * O QUE FAZ, a cada quadro em que a câmera ou as cópias mudaram: escolhe cópia por cópia. Fora do campo de visão ou além da distância de
 * renderização: não sai. Perto: a malha original. Mais longe: o nível 1 (~35 % dos triângulos) e depois o 2 (~10 %), pelas mesmas medidas de "tamanho na
 * tela" das malhas pesadas. As escolhidas vão para até 3 malhas auxiliares (uma por nível) com a MESMA geometria e o MESMO material; a original fica
 * de fora só durante o desenho. Clique, seleção, sombra, assar de novo e "tirar uma cópia" continuam na original.
 * Quem está em js/longe-375.js como "longe" (caixa ou impostor) também não sai duas vezes.
 *
 * Configurações 3D › 🔻 LOD automático das malhas pesadas › "Cópias iguais". Chave: MapConfig.lodMalhas372.instancias (padrão: ligado).
 * Não age com a célula única nem com as superfícies juntas num buffer (elas têm os níveis delas). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Instancias379) return;
  const MIN_COPIAS = 6, MIN_TRI = 4000;   /* abaixo disso a malha inteira sai mais barato do que escolher */
  const est = { malhas: 0, copias: 0, desenhadas: 0, porNivel: [0, 0, 0], triInteiro: 0, triQuadro: 0 };
  const REC = new Map();   /* malha com cópias → registro */
  let T = null, F = null, PM = null, M4 = null, V = null, INV = null, dono = null, tProc = 0;
  const PL = new Float32Array(24);

  function vale(E) {
    const LM = window.LodMalhas372; if (!LM || !E || !E.scene || !E.camera3 || E.mode === 'wireframe') return false;
    if ((((window.MapConfig && MapConfig._cache) || {}).lodMalhas372 || {}).instancias === false) return false;
    if (window.Superficie375 && Superficie375.cfg().modo !== 'padrao') return false;
    return !(window.CelulaUnica378 && CelulaUnica378.ativa(E));
  }
  const triDe = (g) => Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3);
  function serve(m) { return m.isInstancedMesh && m.count >= MIN_COPIAS && m.geometry && m.geometry.attributes && m.geometry.attributes.position && triDe(m.geometry) * m.count >= MIN_TRI && !(m.geometry.morphAttributes && Object.keys(m.geometry.morphAttributes).length); }

  function criar(E, m) {
    const n = m.instanceMatrix.count, r = { m, n, C: new Float32Array(n * 4), nv: new Uint8Array(n).fill(9), topos: null, aux: [], g: null, ver: -1, mw: new Float32Array(16), k: '', pv: new Float32Array(16), cont: [0, 0, 0], n0: 0 };
    for (let i = 0; i < 3; i++) {
      const a = new T.InstancedMesh(m.geometry, m.material, 1); a.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(n * 16), 16); a.instanceMatrix.setUsage(T.DynamicDrawUsage);
      if (m.instanceColor) { a.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); a.instanceColor.setUsage(T.DynamicDrawUsage); }
      a.name = 'instancias379'; a.count = 0; a.visible = false; a.matrixAutoUpdate = false; a.castShadow = false; a.boundingSphere = new T.Sphere(); a.raycast = () => { /* o clique é na original */ };
      a.userData = { semPick: true, semOrcamento: true, semLod372: true, inst379: m, d379: 0, p379: 0 }; E.scene.add(a); r.aux.push(a);
    }
    REC.set(m, r); return r;
  }
  function soltar(r) { r.aux.forEach((a) => { if (a.parent) a.parent.remove(a); try { a.dispose(); } catch (e) { /* já solta */ } }); r.aux.length = 0; if (r.m.userData) delete r.m.userData.orcamento373Fora; REC.delete(r.m); }
  function soltarTudo() { REC.forEach(soltar); est.malhas = est.copias = est.desenhadas = est.triInteiro = est.triQuadro = 0; est.porNivel = [0, 0, 0]; dono = null; }

  /** as malhas com cópias do 🔥 Assar e do 🏗️ Compilar que estão na cena agora */
  function procurar(E) {
    const L = new Set(), as = E._as; if (as && as.celulas) as.celulas.forEach((C) => (C.malhas || []).forEach((m) => { if (serve(m)) L.add(m); }));
    const X = LodMalhas372.raizesExtras; if (X && X.size) X.forEach((q) => { if (q.parent) q.traverse((m) => { if (serve(m)) L.add(m); }); });
    REC.forEach((r, m) => { let p = m; while (p.parent) p = p.parent; if (!L.has(m) || p !== E.scene) soltar(r); });
    L.forEach((m) => { if (!REC.has(m)) { let p = m; while (p.parent) p = p.parent; if (p === E.scene) criar(E, m); } });
    est.malhas = REC.size;
  }
  /** centro e raio de cada cópia no mundo; cópia tirada (matriz com escala zero) fica com raio 0 */
  function centros(r) {
    const m = r.m, g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere, A = m.instanceMatrix.array, w = m.matrixWorld.elements, C = r.C;
    for (let i = 0; i < m.count; i++) {
      M4.fromArray(A, i * 16).premultiply(m.matrixWorld); const e = M4.elements, s = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
      V.copy(bs.center).applyMatrix4(M4); C[i * 4] = V.x; C[i * 4 + 1] = V.y; C[i * 4 + 2] = V.z; C[i * 4 + 3] = bs.radius * s;
    }
    r.mw.set(w); r.ver = m.instanceMatrix.version; r.g = g; r.k = '';
    r.escala = Math.max(Math.hypot(w[0], w[1], w[2]), Math.hypot(w[4], w[5], w[6]), Math.hypot(w[8], w[9], w[10])) || 1;
  }
  /** a peça do mapa de cada cópia (para saber quem já virou caixa ou impostor) */
  function topos(E, r) { const t = new Array(r.n).fill(null), f = r.m.userData.inst354; if (f) f.forEach((i, no) => { let p = no; while (p.parent && p.parent !== E._group) p = p.parent; t[i] = p.parent ? p : null; }); r.topos = t; }

  function escolher(E, r, esc, rd, c, longe) {
    const m = r.m, w = m.matrixWorld.elements; let mudou = r.ver !== m.instanceMatrix.version || r.g !== m.geometry; if (!mudou) for (let i = 0; i < 16; i++) if (r.mw[i] !== w[i]) { mudou = true; break; }
    if (mudou) { centros(r); r.nv.fill(9); }
    const LM = LodMalhas372, tri0 = triDe(r.g), G = [r.g, null, null]; if (c.ativo && tri0 >= 60) { G[1] = LM.nivelDe(r.g, 'n1', tri0); G[2] = LM.nivelDe(r.g, 'n2', tri0 * 0.5) || G[1]; } if (!G[1]) G[1] = r.g; if (!G[2]) G[2] = G[1];
    const k = esc.toFixed(2) + '|' + rd + '|' + G[1].uuid + G[2].uuid + '|' + m.count + '|' + (m.instanceColor ? m.instanceColor.version : 0); let igual = r.k === k && r.longe === longe; if (igual) { const e = PM.elements; for (let i = 0; i < 16; i++) if (r.pv[i] !== e[i]) { igual = false; break; } }
    if (!igual) {
      r.k = k; r.longe = longe; r.pv.set(PM.elements); if (longe && !r.topos) topos(E, r);
      const C = r.C, src = m.instanceMatrix.array, cor = m.instanceColor && m.instanceColor.array, a1 = Math.min(c.tela1 / esc, Math.max(c.tela1, 0.25)), a2 = Math.min(c.tela2 / esc, Math.max(c.tela2, 0.1)), cam = E.camera3.position, cx = cam.x, cy = cam.y, cz = cam.z, cont = r.cont, X = r.lim || (r.lim = [0, 0, 0].map(() => new Float32Array(8)));
      cont[0] = cont[1] = cont[2] = 0; for (let q = 0; q < 3; q++) { X[q].set([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, Infinity, 0]); }
      for (let i = 0; i < m.count; i++) {
        const o = i * 4, R = C[o + 3]; if (!(R > 1e-7)) continue; const x = C[o], y = C[o + 1], z = C[o + 2]; let fora = false;
        for (let p = 0; p < 24; p += 4) if (PL[p] * x + PL[p + 1] * y + PL[p + 2] * z + PL[p + 3] < -R) { fora = true; break; } if (fora) continue;
        const d = Math.max(0, Math.hypot(x - cx, y - cy, z - cz) - R); if (d > rd || (longe && r.topos[i] && longe.has(r.topos[i]))) continue;
        const tela = d < 0.01 ? 100 : R / d; let q = tela >= a1 ? 0 : tela >= a2 ? 1 : 2; const ant = r.nv[i]; if (ant === q - 1 && tela >= (q === 2 ? a2 : a1) * 0.9) q = ant;   /* folga de 10 % para não ficar trocando na fronteira */
        r.nv[i] = q; const a = r.aux[q], j = cont[q]++, D = a.instanceMatrix.array, s0 = i * 16, d0 = j * 16; for (let t = 0; t < 16; t++) D[d0 + t] = src[s0 + t]; if (cor && a.instanceColor) { const K = a.instanceColor.array; K[j * 3] = cor[i * 3]; K[j * 3 + 1] = cor[i * 3 + 1]; K[j * 3 + 2] = cor[i * 3 + 2]; }
        const B = X[q]; if (x - R < B[0]) B[0] = x - R; if (y - R < B[1]) B[1] = y - R; if (z - R < B[2]) B[2] = z - R; if (x + R > B[3]) B[3] = x + R; if (y + R > B[4]) B[4] = y + R; if (z + R > B[5]) B[5] = z + R; if (d < B[6]) B[6] = d; if (tela > B[7]) B[7] = tela;
      }
      INV.copy(m.matrixWorld).invert();
      for (let q = 0; q < 3; q++) {
        const a = r.aux[q], n = cont[q]; a.count = n; a.geometry = G[q]; if (!n) continue; const B = X[q];
        a.instanceMatrix.clearUpdateRanges(); a.instanceMatrix.addUpdateRange(0, n * 16); a.instanceMatrix.needsUpdate = true; if (a.instanceColor) { a.instanceColor.clearUpdateRanges(); a.instanceColor.addUpdateRange(0, n * 3); a.instanceColor.needsUpdate = true; }
        a.boundingSphere.center.set((B[0] + B[3]) / 2, (B[1] + B[4]) / 2, (B[2] + B[5]) / 2).applyMatrix4(INV); a.boundingSphere.radius = Math.hypot(B[3] - B[0], B[4] - B[1], B[5] - B[2]) / 2 / r.escala; a.userData.d379 = B[6]; a.userData.p379 = B[7];
        a.matrix.copy(m.matrixWorld); a.matrixWorld.copy(m.matrixWorld); a.matrixWorldNeedsUpdate = true;
      }
    }
    let tri = 0; for (let q = 0; q < 3; q++) { const a = r.aux[q]; a.visible = a.count > 0; if (a.visible) { a.material = m.material; a.receiveShadow = m.receiveShadow; a.renderOrder = m.renderOrder; a.layers.mask = m.layers.mask; tri += triDe(a.geometry) * a.count; est.porNivel[q] += a.count; } }
    est.triQuadro += tri; est.triInteiro += tri0 * m.count; est.copias += m.count; est.desenhadas += r.cont[0] + r.cont[1] + r.cont[2];
  }

  /** antes do desenho principal (chamado por js/orcamento-render-373.js, antes de aplicar os limites) */
  function antes(E) {
    if (!vale(E)) { if (REC.size) soltarTudo(); return null; }
    T = E.THREE || window.THREE; if (!F) { F = new T.Frustum(); PM = new T.Matrix4(); M4 = new T.Matrix4(); V = new T.Vector3(); INV = new T.Matrix4(); }
    if (dono !== E) { if (REC.size) soltarTudo(); dono = E; tProc = 0; }
    const ag = performance.now(); if (ag - tProc > 700) { tProc = ag; procurar(E); } if (!REC.size) return null;
    const cam = E.camera3, R = E.renderer, c = LodMalhas372.cfg(), esc = Math.max(0.05, LodMalhas372.escala || 1), rd = E._renderDistance ? E._renderDistance() : 1e9, LS = window.Longe375 && Longe375.estado(), longe = (LS && LS.setLonge && LS.setLonge.size && LS.setLonge) || null;
    cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(PM); for (let i = 0; i < 6; i++) { const p = F.planes[i]; PL[i * 4] = p.normal.x; PL[i * 4 + 1] = p.normal.y; PL[i * 4 + 2] = p.normal.z; PL[i * 4 + 3] = p.constant; }
    est.copias = est.desenhadas = est.triInteiro = est.triQuadro = 0; est.porNivel[0] = est.porNivel[1] = est.porNivel[2] = 0; const fora = [], sombra = R.shadowMap.enabled && (R.shadowMap.autoUpdate || R.shadowMap.needsUpdate);
    REC.forEach((r) => {
      const m = r.m; let p = m, ve = true; while (p) { if (!p.visible) { ve = false; break; } p = p.parent; } if (!ve || !m.count || !m.instanceMatrix) return;   /* tirada pela oclusão, pela camada ou por outro corte: continua fora */
      m.updateWorldMatrix(true, false); escolher(E, r, esc, rd, c, longe); m.userData.orcamento373Fora = true;
      if (sombra && m.castShadow) { if (!m.boundingSphere) m.computeBoundingSphere(); const n = m.count; m.count = 0; m.onBeforeShadow = () => { m.count = n; }; m.onAfterShadow = () => { m.count = 0; }; fora.push([r, n]); }   /* a sombra continua a da malha inteira: quem está fora da tela também faz sombra */
      else { m.visible = false; fora.push([r, -1]); }
    });
    return fora;
  }
  function depois(fora) {
    if (!fora) return; for (let i = 0; i < fora.length; i++) { const [r, n] = fora[i], m = r.m; if (n >= 0) { m.count = n; delete m.onBeforeShadow; delete m.onAfterShadow; } else m.visible = true; delete m.userData.orcamento373Fora; r.aux.forEach((a) => { a.visible = false; }); }
  }
  window.Instancias379 = { est, antes, depois, soltarTudo, vale, cuida: (m) => REC.has(m) };
  setInterval(() => { try { const W = window.View3D; if (REC.size && (!W || !W._engine || W._engine !== dono)) soltarTudo(); } catch (e) { /* ignora */ } }, 1000);
})();
