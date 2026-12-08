/* =====================================================================================================================
 * js/core/ChunkCulling.js — [236ª rodada, 13/10/2026] CORTE POR BLOCOS ("chunks") DAS MALHAS MESCLADAS (window.ChunkCulling).
 *
 * Pedido: "faça o teatro rodar a pelo menos 30 fps [...] maneiras de restringir o processamento a apenas uma parte no meio de milhões de
 * objetos/superfícies no cenário."
 *
 * Os interiores (teatros/ópera, museu, biblioteca) mesclam as peças de cada zona POR MATERIAL (ObjDet.Pecas.finalizar) — ótimo para o
 * número de draw calls, mas uma malha mesclada é UMA coisa só para o frustum culling do three.js: se um canto dela aparece, a GPU recebe
 * todos os triângulos dela. A técnica usada em motores de voxel/terreno (os "chunks" do Minecraft, os "clusters" do Unreal/Nanite, as
 * "cells" do Unity) é cortar a geometria em blocos espaciais, cada um com a sua esfera envolvente, e deixar o frustum culling descartar
 * os blocos fora da tela. Aqui:
 *   • cada malha mesclada grande (mais de minTri triângulos e maior que um bloco) é dividida numa grade de cel × cel × cel metros pelo
 *     centro de cada triângulo;
 *   • os blocos COMPARTILHAM os mesmos BufferAttributes da malha original (posição/normal/uv vão para a GPU uma vez só) — cada bloco tem só
 *     o seu índice e a sua esfera/caixa envolvente;
 *   • blocos pequenos demais (menos de minTriBloco triângulos) são juntados ao vizinho mais próximo para não multiplicar draw calls.
 * Resultado: olhando para o palco, a plateia atrás não vai para a GPU; com a distância de renderização curta, os blocos além dela também
 * não (camera.far + InteriorCulling).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CC = {
    estat: { malhas: 0, blocos: 0, ms: 0 },
    /** Divide as malhas grandes dentro de raiz (Object3D). opc: { cel: 8, minTri: 1500, minTriBloco: 250 }. Devolve nº de blocos criados. */
    particionar(raiz, opc) {
      const T = window.THREE || (window.View3D && View3D._engine && View3D._engine.THREE); if (!T || !raiz) return 0;
      const cel = (opc && opc.cel) || 8, minTri = (opc && opc.minTri) || 1500, minTriBloco = (opc && opc.minTriBloco) || 250;
      const t0 = performance.now(), alvos = [];
      raiz.updateWorldMatrix(true, true);
      raiz.traverse((m) => {
        if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.userData.chunkBloco || m.userData.semChunk) return;
        const g = m.geometry; if (!g || !g.attributes || !g.attributes.position || Array.isArray(m.material) || (g.groups && g.groups.length > 1) || g.morphAttributes && Object.keys(g.morphAttributes).length) return;
        const nTri = (g.index ? g.index.count : g.attributes.position.count) / 3; if (nTri < minTri) return;
        if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingSphere || g.boundingSphere.radius < cel * 0.75) return;
        alvos.push(m);
      });
      let criados = 0;
      alvos.forEach((m) => { const n = CC._dividir(T, m, cel, minTriBloco); if (n > 1) { criados += n; CC.estat.malhas++; } });
      CC.estat.blocos += criados; CC.estat.ms += performance.now() - t0;
      return criados;
    },
    _dividir(T, m, cel, minTriBloco) {
      const g = m.geometry, pos = g.attributes.position, idx = g.index ? g.index.array : null, nTri = (idx ? idx.length : pos.count) / 3;
      const vi = (t, k) => (idx ? idx[t * 3 + k] : t * 3 + k);
      const blocos = new Map();
      for (let t = 0; t < nTri; t++) {
        const a = vi(t, 0), b = vi(t, 1), c = vi(t, 2);
        const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
        const k = Math.floor(cx / cel) + ',' + Math.floor(cy / cel) + ',' + Math.floor(cz / cel);
        let B = blocos.get(k); if (!B) { B = { tris: [], cx: Math.floor(cx / cel), cy: Math.floor(cy / cel), cz: Math.floor(cz / cel) }; blocos.set(k, B); }
        B.tris.push(t);
      }
      if (blocos.size < 2) return 1;
      /* junta os blocos pequenos ao maior vizinho mais próximo */
      const lista = [...blocos.values()].sort((p, q) => q.tris.length - p.tris.length), grandes = lista.filter((B) => B.tris.length >= minTriBloco);
      if (grandes.length < 2) return 1;
      lista.forEach((B) => {
        if (B.tris.length >= minTriBloco) return; let melhor = grandes[0], dm = Infinity;
        grandes.forEach((G) => { const d = (G.cx - B.cx) ** 2 + (G.cy - B.cy) ** 2 + (G.cz - B.cz) ** 2; if (d < dm) { dm = d; melhor = G; } });
        for (let i = 0; i < B.tris.length; i++) melhor.tris.push(B.tris[i]);
      });
      const pai = m.parent; if (!pai) return 1;
      const grupo = new T.Group(); grupo.name = (m.name || 'malha') + ':blocosChunk'; grupo.position.copy(m.position); grupo.quaternion.copy(m.quaternion); grupo.scale.copy(m.scale);
      grupo.visible = m.visible; grupo.userData = Object.assign({}, m.userData, { chunksN: grandes.length });
      const Uint = pos.count > 65535 ? Uint32Array : Uint16Array, v = new T.Vector3();
      grandes.forEach((B, n) => {
        const ia = new Uint(B.tris.length * 3); let o = 0;
        const bb = new T.Box3();
        for (let i = 0; i < B.tris.length; i++) { const t = B.tris[i]; for (let k = 0; k < 3; k++) { const x = vi(t, k); ia[o++] = x; v.fromBufferAttribute(pos, x); bb.expandByPoint(v); } }
        const ng = new T.BufferGeometry();
        Object.keys(g.attributes).forEach((nome) => ng.setAttribute(nome, g.attributes[nome]));   /* mesmos buffers na GPU */
        ng.setIndex(new T.BufferAttribute(ia, 1));
        ng.boundingBox = bb; ng.boundingSphere = bb.getBoundingSphere(new T.Sphere());
        const mm = new T.Mesh(ng, m.material); mm.name = (m.name || 'malha') + ':bloco' + n;
        mm.castShadow = m.castShadow; mm.receiveShadow = m.receiveShadow; mm.renderOrder = m.renderOrder; mm.layers.mask = m.layers.mask; mm.frustumCulled = true;
        mm.userData = Object.assign({}, m.userData, { chunkBloco: true }); grupo.add(mm);
      });
      const i = pai.children.indexOf(m); pai.remove(m); pai.add(grupo);
      if (i >= 0) { pai.children.splice(pai.children.indexOf(grupo), 1); pai.children.splice(i, 0, grupo); }
      grupo.updateMatrixWorld(true);
      /* a geometria original não é descartada: os blocos usam os mesmos atributos (só o índice antigo some com ela) */
      if (g.index) g.setIndex(null);
      return grandes.length;
    },
  };
  window.ChunkCulling = CC;
})();
