/* =====================================================================================================================
 * [215ª] BuildingBakingManager — FUSÃO DINÂMICA DE GEOMETRIA DOS PRÉDIOS DE PEÇAS (arranha-céu / prédio modular).
 *
 * Pedido (resumo): o arranha-céu era UM objeto e renderizava fluido; virou um agrupamento de peças individuais (paredes, lajes, pias, PCs…)
 * e o número de draw calls explodiu. Quer a velocidade de "um objeto só" SEM perder clique, exclusão, edição, scripts e os grafos
 * (elétrico, hidráulico, rede, HVAC).
 *
 * COMO FUNCIONA
 *   • CHUNKS: cada prédio é assado por ANDAR e por "classe de visibilidade" do CullingPredial (casca, vizinho, interior, pequeno) —
 *     assim o corte por andar continua valendo (um chunk aparece se QUALQUER peça dele estiver visível) e cada chunk tem bounding sphere
 *     própria para o frustum culling. Um andar só é assado depois de MONTADO (construção sob demanda) e estável por ~0,5 s.
 *   • ESTADO ESTÁTICO (navegação):
 *       – MergedMesh: as folhas estáticas (paredes, lajes, pilares, divisórias, louças…) são FUNDIDAS por chave de material (tipo, texturas,
 *         rugosidade, transparência, lado, sombras…). A COR de cada peça vai para um atributo de vértice (color), o brilho (emissive) para
 *         `aEmis` e o modo do óculos espião para `aSpy` — por isso peças de cores diferentes caem no MESMO draw call.
 *       – InstancedMesh: peças de catálogo repetidas (cadeiras, mesas, luminárias, fan coils…) com o MESMO modelo (geometria, materiais,
 *         cores e posição relativa das partes) têm o modelo fundido UMA vez por material e viram UMA InstancedMesh por (prédio, modelo,
 *         material) para o prédio INTEIRO; cada andar assado só acrescenta instâncias, e as visíveis são compactadas no começo do buffer
 *         (mesh.count = visíveis — andar oculto não custa nem vértice). Brilho extra por instância: atributo `iEmis`.
 *       – Rugosidade/metalicidade também vão por vértice (aRM) — materiais "Standard" que só diferem nisso caem no mesmo draw call.
 *       – Cabos da rede estruturada (patch cords) do andar entram junto no interior do andar.
 *       – As malhas originais NÃO são destruídas: ficam invisíveis (folha.visible = false) e com `geometry.dispose()` (libera os buffers da
 *         GPU; os arrays continuam na CPU para o raycast e para o desmembramento). Tudo que já existia (pickables, painéis, Apagar, scripts,
 *         grafos, CFTV, corte por andar) continua apontando para as MESMAS peças.
 *   • RAYCAST: `intersecoes(eng, ray)` testa uma BVH leve (caixas das peças → triângulos só das candidatas) e devolve a peça original
 *     (instanceId → peça; faceIndex → faixa de triângulos → peça). O pick "pixel perfect" do Engine3D passa a testar só as malhas NÃO
 *     assadas + esta BVH (muito menos malhas por raio).
 *   • DESMEMBRAMENTO (Modo Edição / script / painel / Apagar): a peça sai da malha unificada (faixa de vértices colapsada / matriz zerada
 *     na instância), a malha individual volta a aparecer e pode ser movida, editada, apagada; ao terminar (sai do Modo Edição, ou 2 s sem
 *     mexer), o chunk é ASSADO DE NOVO (reinjeta a geometria nova e descarta a antiga — dispose).
 *   • LÓGICA × VISUAL: os grafos (Eletrica, NetworkManager, HVAC, água) nunca leem a cena — só os dados do mapa. Mudança puramente visual
 *     (brilho de uma lâmpada, cor) usa `definirEmissivo`/`atualizarVisual`: escreve só a faixa de vértices ou a instância na GPU,
 *     sem refazer malha. Um "vigia" confere periodicamente se alguma folha assada se moveu (animação) ou trocou de material — se sim,
 *     ela é desmembrada sozinha (nunca fica uma peça "congelada" errada na tela).
 *   • ÓCULOS ESPIÃO: com o óculos (SpyGlassesDebug) na fase 2/3, os materiais assados ganham translucidez (uniform animada por Tween:
 *     opacidade 1 → 0,2) e o neon pulsante por ramal (água, elétrica, dados, HVAC) direto no shader.
 *   • INDEXEDDB: um manifesto compacto por chunk (ids + matrizes 3×4 em Float32 → base64) em 'od-bake'/'manifestos' — permite saber,
 *     ao reabrir, quais andares mudaram (diagnóstico em `info()`).
 * Desligar: localStorage 'od.bake' = '0'.  JavaScript global puro; sem dependências novas (merge próprio, compatível com a ideia do
 * BufferGeometryUtils.mergeGeometries — usa o do THREE se existir); funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PREF = 'od.bake';
  /* [378ª] "Sobre essas coisas que você está identificando nos testes, já use para aplicar correções no renderizador." — com as superfícies juntas num
     buffer só (superficie-375.js), a fusão por andar fazia o mesmo trabalho outra vez: escondia as peças que já estavam no buffer e desenhava no lugar
     as malhas fundidas dela, sempre com todos os detalhes e fora da conta de perto/longe. Medido na torre de 13 andares do projeto de exemplo: 122 mil
     dos 200 mil triângulos do limite iam para essas malhas, e racks a mais de 10 m saíam da tela para caber. Sem ela: no CPD, 35 → 14,7 ms por quadro;
     na galeria do 8º andar, 18 → 7,7 ms e 70 → 13 chamadas de desenho. O HLOD das peças de longe já saía de cena pelo mesmo motivo (engine3d.js). */
  const bufferUnico = () => { const S = window.Superficie375, C = window.CelulaUnica378; try { return !!((S && S.cfg().modo !== 'padrao') || (C && window.CullingPredial && CullingPredial.naCelula && C.prevista(window.View3D && View3D._engine))); } catch (e) { return false; } };   /* [379ª] ou com a célula única: as peças do prédio vão para as células (js/objetos/od-predio-runtime.js, chaveCelula) */
  const ligado = () => { try { return !bufferUnico() && localStorage.getItem(PREF) !== '0'; } catch (e) { return !bufferUnico(); } };
  const T = () => window.THREE;
  const BANDA = 4, CHECK_MS = 250, ESTAVEL_CHECKS = 2, REASSAR_MS = 2000, MIN_INST = 6, MIN_TRI_INST = 120, VIGIA_POR_TICK = 1500, ORCAMENTO_MS = 6, EMAX = 4;   /* ORCAMENTO_MS: tempo de CPU por quadro para assar (o resto do quadro fica para o jogo) */
  /* peças que se mexem / mudam sozinhas: nunca assadas */
  const PAPEIS_DIN = new Set(['cabine', 'camera', 'cftv', 'maquina', 'comando', 'limitador', 'catraca', 'carro', 'recepcao', 'botoeira']);
  const TIPOS_DIN = /^(elevador-|cftv|camera|robo|maquina-tracao|motor|limitador|monitor_cftv|catraca|relogio|ventilador|porta-automatica|cancela)/;
  const SPY = { transl: 1, agua: 2, eletrica: 3, dados: 4, hvac: 5 };

  // ─────────────────────────── shader (aEmis / aSpy) ───────────────────────────
  const U = { uBkSpy: { value: 0 }, uBkSpyAlpha: { value: 1 }, uBkPulso: { value: 1 } };
  function patchMaterial(m, inst) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uBkSpy = U.uBkSpy; sh.uniforms.uBkSpyAlpha = U.uBkSpyAlpha; sh.uniforms.uBkPulso = U.uBkPulso;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aEmis;\nattribute float aSpy;\nattribute vec2 aRM;\nvarying vec3 vBkEmis;\nvarying float vBkSpy;\nvarying vec2 vBkRM;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBkEmis = aEmis' + (inst ? ' + iEmis' : '') + ';\nvBkSpy = aSpy;\nvBkRM = aRM;');
      if (inst) sh.vertexShader = sh.vertexShader.replace('attribute vec3 aEmis;', 'attribute vec3 aEmis;\nattribute vec3 iEmis;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uBkSpy;\nuniform float uBkSpyAlpha;\nuniform float uBkPulso;\nvarying vec3 vBkEmis;\nvarying float vBkSpy;\nvarying vec2 vBkRM;\nvec3 bkNeon(float m) { return m < 2.5 ? vec3(0.0, 0.72, 1.0) : (m < 3.5 ? vec3(0.22, 1.0, 0.08) : (m < 4.5 ? vec3(1.0, 0.9, 0.0) : vec3(0.69, 0.15, 1.0))); }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vBkRM.x;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vBkRM.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 bkEm = vBkEmis * ' + EMAX.toFixed(1) + ';\n#ifdef USE_EMISSIVEMAP\n  bkEm *= texture2D(emissiveMap, vEmissiveMapUv).rgb;   /* [378ª] letreiro/visor aceso: brilha o desenho */\n#endif\ntotalEmissiveRadiance += bkEm;')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (uBkSpy > 0.5) { if (vBkSpy > 0.5 && vBkSpy < 1.5) gl_FragColor.a *= uBkSpyAlpha; else if (vBkSpy > 1.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, bkNeon(vBkSpy), clamp(0.55 * uBkPulso, 0.0, 0.95)); }');
    };
    m.customProgramCacheKey = () => 'bkCache|' + (inst ? 'i' : 'm');
    m.userData = Object.assign({}, m.userData, { bk: true });
    m.needsUpdate = true;
    return m;
  }

  // ─────────────────────────── elegibilidade e chaves ───────────────────────────
  let OBC0 = null;
  const obcPadrao = () => OBC0 || (OBC0 = T().Material.prototype.onBeforeCompile);
  function matOk(m) {
    if (!m || Array.isArray(m)) return false;
    if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial)) return false;
    if (m.isMeshPhysicalMaterial && (m.transmission > 0)) return false;
    if (m.wireframe || (m.emissiveMap && m.emissiveMap !== m.map) || (m.onBeforeCompile && m.onBeforeCompile !== obcPadrao())) return false;
    if (m.userData && (m.userData.spy || m.userData.neon || m.userData.bk)) return false;
    if (m.map && (m.map.isVideoTexture || m.map.isFramebufferTexture || (m.map.isTexture && m.map.isRenderTargetTexture))) return false;
    return true;
  }
  /** `chaveVelha`: ao REASSAR um chunk, as folhas dele estão escondidas por nós mesmos — contam como visíveis/livres */
  function folhaOk(f, chaveVelha) {
    if (!f.isMesh || f.isInstancedMesh || f.isSkinnedMesh || f.isLine || f.isPoints || f.isSprite) return false;
    const ud = f.userData || {}, nossa = !!chaveVelha && ud._bk === chaveVelha;
    if ((!f.visible && !nossa) || ud._inst || (ud._bk && !nossa)) return false;
    const g = f.geometry; if (!g || !g.attributes || !g.attributes.position) return false;
    if (g.morphAttributes && g.morphAttributes.position && g.morphAttributes.position.length) return false;
    const total = g.index ? g.index.count : g.attributes.position.count; if (g.drawRange && g.drawRange.start > 0) return false; if (g.drawRange && g.drawRange.count !== Infinity && g.drawRange.count < total) return false;
    if (f.onBeforeRender && f.onBeforeRender !== T().Object3D.prototype.onBeforeRender) return false;
    return matOk(matDe(f));
  }
  const r2 = (v) => (v == null ? '' : Math.round(v * 100) / 100);
  const tx = (t) => (t ? t.uuid : '-');
  function chaveMat(m, f, spyCls) {
    return [m.type, m.side, m.transparent ? 1 : 0, r2(m.opacity), m.alphaTest, m.depthWrite ? 1 : 0, m.depthTest ? 1 : 0, m.blending, m.flatShading ? 1 : 0, m.fog ? 1 : 0, m.toneMapped ? 1 : 0, m.vertexColors ? 1 : 0,
      tx(m.map), tx(m.normalMap), tx(m.roughnessMap), tx(m.metalnessMap), tx(m.alphaMap), tx(m.aoMap), tx(m.envMap), tx(m.bumpMap), tx(m.lightMap), tx(m.specularMap), m.emissiveMap ? 'em' : '',
      (m.isMeshStandardMaterial && !m.roughnessMap && !m.metalnessMap) ? 'rm' : r2(m.roughness) + ',' + r2(m.metalness), r2(m.shininess), m.specular ? m.specular.getHex() : '', r2(m.envMapIntensity), m.polygonOffset ? m.polygonOffsetFactor + ',' + m.polygonOffsetUnits : 0, m.colorWrite ? 1 : 0,
      f.castShadow ? 1 : 0, f.receiveShadow ? 1 : 0, f.renderOrder || 0, spyCls, (m.userData && m.userData.chaveAssador) || ''].join('|');   /* [360ª] */
  }
  const _geoHash = new WeakMap();
  function geoHash(g) {
    let h = _geoHash.get(g); if (h) return h;
    const p = g.attributes.position, n = p.count, passo = Math.max(1, Math.floor(n / 24)); let s = 0;
    for (let i = 0; i < n; i += passo) s += Math.round(p.getX(i) * 1e4) * 3 + Math.round(p.getY(i) * 1e4) * 7 + Math.round(p.getZ(i) * 1e4) * 11;
    h = n + ':' + (g.index ? g.index.count : 0) + ':' + s + ':' + (g.attributes.uv ? 1 : 0) + (g.attributes.color ? 1 : 0); _geoHash.set(g, h); return h;
  }
  /** modo do óculos espião desta peça (0 nada, 1 translúcida, 2+ neon por ramal) */
  function modoSpy(pick, map) { const SG = window.SpyGlassesDebug; if (!SG || !SG._modoDe) return 0; let m = null; try { m = SG._modoDe(pick, map); } catch (e) { m = null; } return (m && SPY[m]) || 0; }

  /** Esconder a folha original: folha FILHA → visible=false; folha que É o nó de topo (o Engine3D/CullingPredial mexem no .visible dela todo
   *  quadro para o corte por distância/andar) → material "fantasma" (clone com visible=false: o renderer pula, o raycast continua). */
  const _fantasmas = new WeakMap();
  /* [378ª] a malha com `pick` também recebe o material invisível: o corte por setor/distância do motor grava `visible` nela a cada quadro e a trazia de
     volta, e a peça era desenhada duas vezes (a individual e a da malha unificada). Medido na torre do projeto, andar 11: 1.126 malhas repetidas. */
  function esconder(f, ehNo) {
    if (!ehNo && !(f.userData && f.userData.pick)) { f.visible = false; return; }
    const m = f.material; let fm = _fantasmas.get(m); if (!fm) { fm = m.clone(); fm.visible = false; fm.userData = { bkFantasma: true, orig: m }; _fantasmas.set(m, fm); }
    f.userData._bkMat = m; f.material = fm;
  }
  function mostrar(f) {
    const ud = f.userData || {}; if (ud._spyOrig && ud._spyOrig.userData && ud._spyOrig.userData.bkFantasma) ud._spyOrig = ud._spyOrig.userData.orig;   /* óculos ligado no meio: devolve o original certo */
    if (ud._bkMat) { if (f.material && f.material.userData && f.material.userData.bkFantasma) f.material = ud._bkMat; delete ud._bkMat; } else f.visible = true;
  }
  /** material ORIGINAL da folha (desfaz o fantasma, o clone do óculos espião e o do raio-X) */
  const matDe = (f) => {
    const ud = f.userData || {}; let m = ud._spyOrig || ud._xrayGlobalOrigMaterial || ud._xrayOrigMaterial || f.material;
    if (m && m.userData && m.userData.bkFantasma) m = ud._bkMat || m.userData.orig; return m;
  };

  // ─────────────────────────── merge próprio (compatível com mergeGeometries) ───────────────────────────
  /** partes: [{ g, mw (Matrix4 relativa à raiz), cor:[r,g,b], emis:[r,g,b], rm:[rough,metal], spy, usaCorVert }] → { geo, faixas:[{v0,nv,i0,ni}] }
   *  GERADOR: cede a vez (yield) a cada ~25 mil vértices — o assar de um andar se espalha por vários quadros sem travar a tela.
   *  Contas direto nos arrays (sem Vector3 por vértice). Compatível com a ideia do BufferGeometryUtils.mergeGeometries (que o three r160
   *  deste projeto não traz embutido), mas já grava cor/brilho/rugosidade/modo do óculos por vértice e devolve a faixa de cada peça. */
  function* mesclarGen(partes, comUV) {
    const THREE = T(); let nv = 0, ni = 0;
    partes.forEach((p) => { if (!p.g.attributes.normal) { p.g = p.g.clone(); p.g.computeVertexNormals(); } const c = p.g.attributes.position.count; p._nv = c; p._ni = p.g.index ? p.g.index.count : c; nv += c; ni += p._ni; });
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), col = new Uint8Array(nv * 3), emi = new Uint8Array(nv * 3), spy = new Uint8Array(nv), rm = new Uint8Array(nv * 2), uv = comUV ? new Float32Array(nv * 2) : null;
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const nm = new THREE.Matrix3(), faixas = []; let ov = 0, oi = 0, feito = 0;
    const cl8 = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255));
    for (const p of partes) {
      const g = p.g, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, C = p.usaCorVert ? g.attributes.color : null;
      const e = p.mw.elements; nm.getNormalMatrix(p.mw); const n9 = nm.elements, flip = p.mw.determinant() < 0;
      const pa = (!P.isInterleavedBufferAttribute && P.itemSize === 3 && !P.normalized) ? P.array : null, na = (N && !N.isInterleavedBufferAttribute && N.itemSize === 3 && !N.normalized) ? N.array : null;
      const cr = p.cor[0], cg = p.cor[1], cb = p.cor[2], er = cl8(p.emis[0] / EMAX), eg = cl8(p.emis[1] / EMAX), eb = cl8(p.emis[2] / EMAX), rr = cl8(p.rm ? p.rm[0] : 1), mm = cl8(p.rm ? p.rm[1] : 0), sp = p.spy;
      for (let i = 0; i < p._nv; i++) {
        const o = (ov + i) * 3; let x, y, z;
        if (pa) { x = pa[i * 3]; y = pa[i * 3 + 1]; z = pa[i * 3 + 2]; } else { x = P.getX(i); y = P.getY(i); z = P.getZ(i); }
        pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (na) { x = na[i * 3]; y = na[i * 3 + 1]; z = na[i * 3 + 2]; } else { x = N.getX(i); y = N.getY(i); z = N.getZ(i); }
        let nx = n9[0] * x + n9[3] * y + n9[6] * z, ny = n9[1] * x + n9[4] * y + n9[7] * z, nz = n9[2] * x + n9[5] * y + n9[8] * z; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        nor[o] = Math.round(nx * 127); nor[o + 1] = Math.round(ny * 127); nor[o + 2] = Math.round(nz * 127);
        if (C) { col[o] = cl8(cr * C.getX(i)); col[o + 1] = cl8(cg * C.getY(i)); col[o + 2] = cl8(cb * C.getZ(i)); } else { col[o] = cl8(cr); col[o + 1] = cl8(cg); col[o + 2] = cl8(cb); }
        emi[o] = er; emi[o + 1] = eg; emi[o + 2] = eb; spy[ov + i] = sp; rm[(ov + i) * 2] = rr; rm[(ov + i) * 2 + 1] = mm;
        if (uv && UV) { uv[(ov + i) * 2] = UV.getX(i); uv[(ov + i) * 2 + 1] = UV.getY(i); }
      }
      const I = g.index, ia = I ? I.array : null;
      for (let t = 0; t < p._ni; t += 3) {
        let a = ia ? ia[t] : t, b = ia ? ia[t + 1] : t + 1; const c = ia ? ia[t + 2] : t + 2; if (flip) { const s0 = a; a = b; b = s0; }
        idx[oi + t] = a + ov; idx[oi + t + 1] = b + ov; idx[oi + t + 2] = c + ov;
      }
      faixas.push({ v0: ov, nv: p._nv, i0: oi, ni: p._ni }); ov += p._nv; oi += p._ni;
      feito += p._nv; if (feito > 25000) { feito = 0; yield; }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
    geo.setAttribute('aEmis', new THREE.BufferAttribute(emi, 3, true));
    geo.setAttribute('aSpy', new THREE.BufferAttribute(spy, 1, false));
    geo.setAttribute('aRM', new THREE.BufferAttribute(rm, 2, true));
    if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    return { geo, faixas };
  }
  /** versão síncrona (API/testes) */
  function mesclar(partes, comUV) { const g = mesclarGen(partes, comUV); let r = g.next(); while (!r.done) r = g.next(); return r.value; }

  // ─────────────────────────── BVH leve (caixas das peças) ───────────────────────────
  function bvhMontar(itens) {
    /* itens: [{ box: Box3, ...}] → nó { box, a, b, itens } */
    const THREE = T();
    const rec = (lista) => {
      const box = new THREE.Box3(); lista.forEach((it) => box.union(it.box));
      if (lista.length <= 4) return { box, itens: lista };
      const tam = box.getSize(new THREE.Vector3()), eixo = tam.x >= tam.y && tam.x >= tam.z ? 'x' : (tam.y >= tam.z ? 'y' : 'z');
      const c = (it) => (it.box.min[eixo] + it.box.max[eixo]) / 2; lista.sort((p, q) => c(p) - c(q)); const m = lista.length >> 1;
      return { box, a: rec(lista.slice(0, m)), b: rec(lista.slice(m)) };
    };
    return itens.length ? rec(itens.slice()) : null;
  }
  function bvhCandidatos(no, ray, out) {
    if (!no || !ray.intersectsBox(no.box)) return out;
    if (no.itens) { no.itens.forEach((it) => { if (!it.morto && ray.intersectsBox(it.box)) out.push(it); }); return out; }
    bvhCandidatos(no.a, ray, out); bvhCandidatos(no.b, ray, out); return out;
  }

  // ─────────────────────────── IndexedDB (manifesto compacto) ───────────────────────────
  const Banco = {
    _db: null, _fila: new Map(), _t: null,
    abrir() { if (this._db) return this._db; this._db = new Promise((ok) => { try { if (!window.indexedDB) return ok(null); const r = indexedDB.open('od-bake', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('manifestos'); } catch (e) { /* ignora */ } }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } }); return this._db; },
    agendar(k, v) { this._fila.set(k, v); if (this._t) return; this._t = setTimeout(() => { this._t = null; const lote = [...this._fila]; this._fila.clear(); this.abrir().then((db) => { if (!db) return; try { const tx = db.transaction('manifestos', 'readwrite'), st = tx.objectStore('manifestos'); lote.forEach(([kk, vv]) => st.put(vv, kk)); } catch (e) { /* ignora */ } }); }, 2000); },
    ler(k) { return this.abrir().then((db) => new Promise((ok) => { if (!db) return ok(null); try { const r = db.transaction('manifestos').objectStore('manifestos').get(k); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); } catch (e) { ok(null); } })); },
    listar(prefixo) { return this.abrir().then((db) => new Promise((ok) => { if (!db) return ok([]); try { const out = [], r = db.transaction('manifestos').objectStore('manifestos').openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(out); if (String(c.key).indexOf(prefixo) === 0) out.push({ chave: c.key, valor: c.value }); c.continue(); }; r.onerror = () => ok(out); } catch (e) { ok([]); } })); },
  };
  function b64(f32) { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function deB64(s) { const bin = atob(s), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Float32Array(u8.buffer); }

  // ─────────────────────────── pool de instâncias (prédio inteiro) ───────────────────────────
  /** Uma InstancedMesh por (prédio, modelo, parte do modelo) para o prédio INTEIRO — cada andar assado acrescenta instâncias; as VISÍVEIS
   *  são compactadas no começo do buffer (mesh.count = visíveis), então andares ocultos não custam nem vértice. Slot ≠ instanceId: `ordem[k]`. */
  class PoolInst {
    /** geo = MODELO já fundido (folhas do modelo no espaço do nó, por chave de material — cor/brilho/óculos por vértice); instância = matriz do nó */
    constructor(chave, geo, mat, raiz, faixas) { this.chave = chave; this.geo = geo; this.materialBase = mat; this.raiz = raiz; this.faixas = faixas || []; this.cap = 0; this.n = 0; this.livres = []; this.livre = [];
      this.nos = []; this.refs = []; this.folhas = []; this.picks = []; this.mat = []; this.emis = []; this.vis = []; this.morto = []; this.inv = []; this.ordem = []; this.nVivos = 0; this.mesh = null; this.sujo = true; this._crescer(16); }
    _crescer(cap) {
      const THREE = T(), velho = this.mesh; this.cap = cap;
      if (velho) { try { this.geo.dispose(); } catch (e) { /* ignora */ } }
      this.geo.setAttribute('iEmis', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3));
      const m = new THREE.InstancedMesh(this.geo, this.materialBase, cap); m.name = 'bk:inst'; m.matrixAutoUpdate = false; m.count = 0; m.visible = false; m.userData.bkPool = this; m.userData.bkChunk = 'pool:' + this.chave;
      if (velho) { m.castShadow = velho.castShadow; m.receiveShadow = velho.receiveShadow; if (velho.parent) velho.parent.remove(velho); try { velho.dispose(); } catch (e) { /* ignora */ } }
      this.raiz.add(m); this.mesh = m; this.sujo = true;
    }
    /** d: { no, ref, folhas (do nó, na ordem do modelo), M (matriz do nó relativa à raiz) } */
    adicionar(d) {
      let i; if (this.livres.length) { i = this.livres.pop(); this.livre[i] = false; } else { i = this.n++; if (i >= this.cap) this._crescer(this.cap * 2); }
      this.nos[i] = d.no; this.refs[i] = d.ref; this.folhas[i] = d.folhas; this.picks[i] = d.folhas[0]; this.mat[i] = d.M; this.emis[i] = [0, 0, 0]; this.vis[i] = false; this.morto[i] = false; this.inv[i] = null; this.nVivos++; this.sujo = true; return i;
    }
    liberar(i) { if (this.livre[i]) return; this.livre[i] = true; this.morto[i] = true; this.nos[i] = null; this.refs[i] = null; this.folhas[i] = null; this.picks[i] = null; this.inv[i] = null; this.livres.push(i); this.nVivos--; this.sujo = true; }
    /** folha original atingida: triângulo do modelo → faixa → índice da folha no nó */
    folhaDoTri(i, t3) { const F = this.faixas; for (let k = 0; k < F.length; k++) if (t3 >= F[k].i0 && t3 < F[k].i0 + F[k].ni) return (this.folhas[i] || [])[F[k].li] || this.picks[i]; return this.picks[i]; }
    sincronizar(grp, suspenso) {
      let mudou = this.sujo;
      for (let i = 0; i < this.n; i++) { if (this.morto[i]) continue; const no = this.nos[i], v = !suspenso && !!no && no.visible && !!no.parent; void grp; if (v !== this.vis[i]) { this.vis[i] = v; mudou = true; } }
      if (!mudou) return; this.sujo = false;
      const M = this.mesh, im = M.instanceMatrix.array, E = this.geo.attributes.iEmis.array; let k = 0;
      for (let i = 0; i < this.n; i++) {
        if (this.morto[i] || !this.vis[i]) continue; im.set(this.mat[i].elements, k * 16);
        E[k * 3] = this.emis[i][0]; E[k * 3 + 1] = this.emis[i][1]; E[k * 3 + 2] = this.emis[i][2]; this.ordem[k] = i; k++;
      }
      M.count = k; M.visible = k > 0; M.instanceMatrix.needsUpdate = true; this.geo.attributes.iEmis.needsUpdate = true;
      if (k) M.computeBoundingSphere();
    }
    descartar() { if (this.mesh && this.mesh.parent) this.mesh.parent.remove(this.mesh); try { this.geo.dispose(); } catch (e) { /* ignora */ } try { this.materialBase.dispose(); } catch (e) { /* ignora */ } try { if (this.mesh) this.mesh.dispose(); } catch (e) { /* ignora */ } this.mesh = null; }
  }

  // ─────────────────────────── o gerente ───────────────────────────
  class BuildingBakingManager {
    constructor() { this.ativo = true; this.orcamentoMs = ORCAMENTO_MS; this.estat = { assados: 0, reassados: 0, desmembrados: 0, msTotal: 0, msMax: 0 }; }
    get ligado() { return this.ativo && ligado(); }
    /** setScene / dispose: descarta tudo o que foi assado (dispose de geometrias e materiais próprios). */
    reset(eng, final) {
      const bk = eng && eng._bk;
      if (bk) { bk.chunks.forEach((c) => this._descartar(eng, c, true)); bk.pools.forEach((P) => P.descartar()); if (bk.raiz && bk.raiz.parent) bk.raiz.parent.remove(bk.raiz); }
      if (!eng || final) { if (eng) eng._bk = null; return; }
      eng._bk = { chunks: new Map(), pools: new Map(), modelos: new Map(), porRef: new Map(), editando: new Set(), nunca: new Set(), raiz: null, tCheck: 0, contagens: new Map(), vigia: [], iVigia: 0, suspenso: false, spyFase: 0, tween: null, filtro: null, mapaId: eng.mapData && eng.mapData.id };
    }
    _raiz(eng) {
      const bk = eng._bk; if (bk.raiz && bk.raiz.parent) return bk.raiz;
      const THREE = T(); bk.raiz = new THREE.Group(); bk.raiz.name = 'bk:raiz'; bk.raiz.matrixAutoUpdate = false; (eng.scene || eng._group.parent).add(bk.raiz); return bk.raiz;
    }
    /** quantos chunks estão esperando para ser assados (testes) */
    pendentes(eng) { const bk = eng && eng._bk; if (!bk) return 0; let n = bk.job ? 1 : 0; bk.chunks.forEach((c) => { if (c.assado && c.sujo) n++; }); bk.contagens.forEach((c) => { if (c.n > 0 && !c.espera && !(bk.chunks.get(c.key) && bk.chunks.get(c.key).assado && !bk.chunks.get(c.key).sujo)) n++; }); return n; }

    /** Por quadro (Engine3D.render, depois do CullingPredial): visibilidade dos chunks + pequenas tarefas a cada 250 ms. */
    quadro(eng, camera) {
      if (!eng || !eng._group || !eng.mapData) return;
      if (!this.ligado || eng.mode === 'wireframe') { if (eng._bk && eng._bk.chunks.size) this.reset(eng); return; }
      if (!eng._bk) this.reset(eng);
      const bk = eng._bk, agora = performance.now();
      /* "ver através das paredes" troca materiais das malhas individuais: enquanto ligado, mostra as individuais */
      const susp = !!eng._xrayGlobalActive; if (susp !== bk.suspenso) this._suspender(eng, susp);
      this._spy(eng, agora);
      if (!bk.suspenso && agora - bk.tCheck > CHECK_MS) { bk.tCheck = agora; try { this._verificar(eng, agora); } catch (e) { console.warn('[Baking] verificar', e); } try { this._vigiar(eng); } catch (e) { console.warn('[Baking] vigia', e); } }
      if (bk.job && !bk.suspenso) this._tocarJob(eng, this.orcamentoMs);
      this.sincronizar(eng);
      void camera;
    }
    /** Visibilidade: um chunk aparece se QUALQUER peça dele estiver visível (corte por andar/distância já decidiram por peça). */
    sincronizar(eng) {
      const bk = eng && eng._bk; if (!bk) return; const grp = eng._group;
      if (!bk.suspenso) bk.chunks.forEach((c) => {
        if (!c.assado) return; let vis = false;
        for (let i = 0; i < c.nos.length; i++) { const n = c.nos[i]; if (n.visible && n.parent === c.pais[i] && !c.nosMortos.has(n)) { vis = true; break; } }
        c.malhas.forEach((m) => { m.visible = vis; });
      });
      bk.pools.forEach((P) => P.sincronizar(grp, bk.suspenso));
    }
    _zero() { return this._z || (this._z = new (T().Matrix4)().makeScale(0, 0, 0)); }

    /** A cada 250 ms: quais chunks existem, quais estão prontos (andar montado + estável) e assa UM por vez dentro do orçamento. */
    _verificar(eng, agora) {
      const CP = window.CullingPredial, cp = eng._cp; if (!CP || !cp) return;
      const idx = CP._indexar(eng), bk = eng._bk, grp = eng._group, map = eng.mapData, cont = new Map(), porCel = new Map(); if (CP.porCelula) CP._predios(eng).forEach((P) => { if (CP.porCelula(eng, P)) porCel.set(P.id, P); });
      for (let i = 0; i < idx.length; i++) {
        const e = idx[i]; if (!e.n.parent || !this._noOk(eng, e)) continue;   /* índice do CullingPredial pode ter nó já removido (refeito) */
        const cls = e.casca ? 'c' : e.entrada ? 'p' : e.viz ? 'v' : 'i', PC = cls === 'i' ? porCel.get(e.id) : null, cel = PC ? (e.cel != null ? e.cel : (e.cel = CP.celula(PC, e.ref))) : '', key = e.id + '|' + (cls === 'c' ? 'b' + Math.floor(e.k / BANDA) : e.k) + '|' + cls + (cel ? '|' + cel : '');   /* [378ª] com raio de carga menor que o andar, o interior é fundido por célula de 8 m (entra e sai junto) */   /* casca: faixas de 4 andares; interior (com as peças pequenas) e vizinhos: por andar */
        let c = cont.get(key); if (!c) { c = { key, id: e.id, k: e.k, n: 0, lista: [] }; cont.set(key, c); }
        if (!(e.n.userData && (e.n.userData._bkChunk || e.n.userData._bkVisto === key))) { c.n++; c.lista.push(e); }
      }
      /* cabos da rede estruturada (patch cords) do prédio: entram no interior do andar das pontas (um grupo 'cabos-rede' com um tubo por cabo) */
      if (cp.cabosIdx && cp.cabosIdx.length && eng._cabosGroup) {
        const cab = new Map((map.cabos || []).map((c) => [c.id, c])); let porId = null; const objDe = (id) => { if (!porId) porId = new Map((map.objects || []).map((o) => [o.id, o])); return porId.get(id); };
        cp.cabosIdx.forEach((x) => {
          if (x.ka == null || (x.kb != null && x.kb !== x.ka)) return; const ref = cab.get(x.n.userData && x.n.userData.caboId); if (!ref || bk.editando.has(ref.id) || bk.nunca.has(ref.id)) return;
          const PC = porCel.get(x.id), oc = PC && objDe(ref.de && ref.de.obj), cq = oc ? CP.celula(PC, oc) : '', key = x.id + '|' + x.ka + '|i' + (cq ? '|' + cq : ''); let c = cont.get(key); if (!c) { c = { key, id: x.id, k: x.ka, n: 0, lista: [] }; cont.set(key, c); }
          if (!(x.n.userData._bkChunk || x.n.userData._bkVisto === key)) { c.n++; c.lista.push({ n: x.n, ref, id: x.id, k: x.ka, papel: 'cabo', casca: false, viz: false, peq: false }); }
        });
      }
      /* nós de chunks assados que saíram da cena (apagados por outro caminho) → desmembrar */
      bk.chunks.forEach((ch) => { if (!ch.assado) return; for (let i = 0; i < ch.nos.length; i++) { const n = ch.nos[i]; if (n.parent !== ch.pais[i] && !ch.nosMortos.has(n)) { const ref = ch.refs[i]; if (ref) this.desmembrar(eng, ref.id, 'removido'); else ch.nosMortos.add(n); } } });
      /* ordem: andares mais perto do andar da câmera primeiro (o que se está vendo fica rápido logo) */
      const kc = new Map(); try { CP._predios(eng).forEach((P) => kc.set(P.id, P._kc == null ? 0 : P._kc)); } catch (e) { /* ignora */ }
      const dist = (c) => Math.abs(c.k - (kc.get(c.id) || 0)) * 2 + (c.key.endsWith('|c') ? 0 : 1);
      const ordem = [...cont.values()].filter((c) => c.n > 0).sort((a, b) => dist(a) - dist(b));
      let novo = null;
      for (const c of ordem) {
        if (bk.nuncaChunk && bk.nuncaChunk.has(c.key)) continue;
        const ad = cp.adiados && cp.adiados.get(c.id); if (!c.key.endsWith('|c') && ad && ad.has(c.k) && (!CP.esperando || CP.esperando(eng, c.id, c.k))) { bk.contagens.set(c.key, { key: c.key, n: c.n, est: 0, espera: true }); continue; }   /* andar ainda montando (construção sob demanda) */
        const ant = bk.contagens.get(c.key), est = ant && ant.n === c.n ? ant.est + 1 : 0; bk.contagens.set(c.key, { key: c.key, n: c.n, est });
        const ch = bk.chunks.get(c.key);
        if (ch && ch.assado) { if (!ch.sujo) { ch.sujo = true; ch.tSujo = agora; } ch.novos = c.lista; }   /* peça nova num chunk já assado: reassa depois */
        else if (est >= ESTAVEL_CHECKS && !novo) novo = c;
      }
      /* um trabalho por vez (tocado todo quadro com orçamento de CPU): primeiro andar novo; senão, reassar um chunk sujo */
      if (!bk.job) {
        if (novo) { bk.job = { key: novo.key, gen: this._assarGen(eng, novo.key, novo.lista, map, null) }; }
        else {
          for (const ch of bk.chunks.values()) {
            if (!ch.assado || !ch.sujo || agora - (ch.tSujo || 0) < REASSAR_MS) continue;
            if (ch.refsIds.some((id) => bk.editando.has(id))) continue;
            /* membros vivos do chunk velho (o nó continua na cena, não foi desmembrado) + peças novas */
            const vivos = ch.entradas.filter((e, i) => !ch.nosMortos.has(e.n) && e.n.parent === ch.pais[i] && this._noOk(eng, e));
            bk.job = { key: ch.key, gen: this._assarGen(eng, ch.key, vivos.concat(ch.novos || []), map, ch) }; this.estat.reassados++; ch.sujo = false; break;
          }
        }
      }
      this._limparPools(eng);
      /* saiu do Modo Edição: libera tudo que estava em edição */
      const V = window.View3D; if (bk.editando.size && V && !V._modelarObjetosHabilitado) this.finalizarEdicao(eng);
    }
    _noOk(eng, e) {
      const bk = eng._bk, r = e.ref; if (!r || !r.id) return false;
      if (PAPEIS_DIN.has(e.papel) || TIPOS_DIN.test(r.tipo || '') || bk.nunca.has(r.id) || bk.editando.has(r.id)) return false;
      if (r.visibility === false || (r.componentes && r.componentes.length) || (r.scripts && r.scripts.length)) return false;
      const t = e.n.userData && e.n.userData.pick && e.n.userData.pick.type; if (t && t !== 'object' && t !== 'wall' && t !== 'porta' && t !== 'janela') return false;
      return true;
    }

    /** ASSA um chunk: funde as folhas estáticas por material e instancia os modelos repetidos. */
    /** ASSA um chunk em etapas (gerador): coleta → funde por material (cedendo a vez a cada ~25 mil vértices) → monta os moldes instanciados →
     *  COMMIT num quadro só (esconde as folhas, registra as peças, acrescenta as instâncias nos pools). Se for um reassar, o chunk velho continua
     *  na tela até o commit do novo (sem "piscar" peças individuais). Se alguma peça sair da cena no meio, o trabalho é descartado e refeito. */
    *_assarGen(eng, key, entradas, map, velho) {
      const THREE = T(), bk = eng._bk, raiz = this._raiz(eng), grp = eng._group; let cpu = 0, tq = performance.now();
      const pausa = function* () { cpu += performance.now() - tq; yield; tq = performance.now(); };
      grp.updateMatrixWorld(true);
      try { if (window.MaterialLibrary && MaterialLibrary.aplicarNaCena) MaterialLibrary.aplicarNaCena(eng); } catch (e) { /* ignora */ }   /* alumínio escovado/anodizado já aplicado ANTES de assar */
      const inv = new THREE.Matrix4().copy(grp.matrixWorld).invert();
      const ch = { key, id: key.split('|')[0], assado: true, sujo: false, tSujo: 0, nos: [], pais: [], refs: [], refsIds: [], entradas: [], nosMortos: new Set(), malhas: [], slots: [], partes: [], bvh: null, nTri: 0, nFolhas: 0 };
      /* 1) folhas elegíveis por nó (+ assinatura para instanciar) */
      const porNo = [], vistos = []; let c0 = 0;
      for (const e of entradas) {
        const n = e.n, folhas = []; let todas = true; if (!n.parent) continue;
        n.traverse((f) => { if (!f.isMesh && !f.isLine && !f.isPoints && !f.isSprite) return; let p = f, visivel = true, lod = false; while (p) { if (p.isLOD) lod = true; if (p === n) break; if (p !== f && !p.visible) { visivel = false; break; } p = p.parent; }   /* a própria folha: folhaOk decide (ao reassar ela está escondida por nós) */ if (lod) { todas = false; return; } if (!visivel) return;   /* THREE.LOD troca os níveis a cada quadro: fica de fora */ if (f.isMesh && folhaOk(f, velho ? key : null)) folhas.push(f); else todas = false; });
        if (!folhas.length) { vistos.push(n); continue; }   /* nada assável (tela dinâmica, LOD…): não conta como peça nova */
        const pickNo = (n.userData && n.userData.pick) || null, spy = modoSpy(pickNo, map), spyCls = spy === 1 ? 't' : 'o';
        let sig = null;
        if (todas) { const invN = new THREE.Matrix4().copy(n.matrixWorld).invert(), rel = new THREE.Matrix4(); sig = (e.ref.tipo || '') + '#' + folhas.map((f) => { rel.multiplyMatrices(invN, f.matrixWorld); const m = matDe(f); return geoHash(f.geometry) + '@' + chaveMat(m, f, spyCls) + '@' + (m.color ? m.color.getHex() : '') + (m.emissive ? '/' + m.emissive.getHex() + '*' + r2(m.emissiveIntensity) : '') + '@' + rel.elements.map((x) => Math.round(x * 1000)).join(','); }).join('#'); }
        porNo.push({ e, n, pai: n.parent, folhas, sig, spy, spyCls });
        if (++c0 % 150 === 0) yield* pausa();
      }
      const triDe = (p) => p.folhas.reduce((s0, f) => s0 + (f.geometry.index ? f.geometry.index.count : f.geometry.attributes.position.count) / 3, 0);
      const contaSig = new Map(); porNo.forEach((p) => { if (p.sig && triDe(p) >= MIN_TRI_INST) contaSig.set(p.sig, (contaSig.get(p.sig) || 0) + 1); });
      /* [379ª] "Sobre as coisas que você identificar nos testes, já use para aplicar correções no renderizador." CAUSA de a fachada do quartel, da delegacia e do
         hospital sumir: a parede com janelas é montada em vários pedaços (a do quartel, em 28), todos com o mesmo id, e o registro guardava um pedaço por id: o
         último. Na primeira fusão nada se via; quando o andar era fundido de novo, só o último voltava a existir e os outros ficavam escondidos para sempre,
         sem malha própria e fora da fundida. Agora o registro da peça tem todos os pedaços dela. */
      const grupos = new Map(), inst = new Map(), regs = new Map();
      porNo.forEach((p) => {
        const ref = p.e.ref; ch.nos.push(p.n); ch.pais.push(p.pai); ch.refs.push(ref); ch.refsIds.push(ref.id); ch.entradas.push(p.e);
        let reg = regs.get(ref.id); if (reg) { reg.folhas = reg.folhas.concat(p.folhas); reg.nos.push(p.n); } else regs.set(ref.id, (reg = { chunk: key, ref, folhas: p.folhas, partes: [], inst: [], nos: [p.n] }));
        if (p.sig && ((contaSig.get(p.sig) || 0) >= MIN_INST || (contaSig.get(p.sig) && bk.modelos.has(ch.id + '|' + p.sig)))) { let l = inst.get(p.sig); if (!l) inst.set(p.sig, (l = [])); l.push({ p, reg }); }
        else p.folhas.forEach((f) => {
          const m = matDe(f), k = chaveMat(m, f, p.spyCls) + '|uv' + (m.map || m.normalMap || m.roughnessMap || m.alphaMap || m.aoMap || m.bumpMap ? 1 : 0); let g = grupos.get(k); if (!g) grupos.set(k, (g = []));
          const ei = m.emissive ? (m.emissiveIntensity == null ? 1 : m.emissiveIntensity) : 0;
          g.push({ g: f.geometry, mw: new THREE.Matrix4().multiplyMatrices(inv, f.matrixWorld), cor: m.color ? [m.color.r, m.color.g, m.color.b] : [1, 1, 1], emis: m.emissive ? [m.emissive.r * ei, m.emissive.g * ei, m.emissive.b * ei] : [0, 0, 0], rm: [m.roughness == null ? 1 : m.roughness, m.metalness || 0], spy: p.spy, usaCorVert: !!(m.vertexColors && f.geometry.attributes.color), folha: f, ref, reg });
        });
      });
      yield* pausa();
      /* 2) MergedMesh por chave de material (ainda fora da cena) */
      const novasMalhas = [];
      for (const [k, partes] of grupos) {
        const f0 = partes[0].folha, r = yield* mesclarGen(partes, k.endsWith('uv1')); const geo = r.geo, faixas = r.faixas;
        const mat = patchMaterial(matDe(f0).clone(), false); if (mat.color) mat.color.setRGB(1, 1, 1); if (mat.emissive) mat.emissive.setRGB(0, 0, 0); mat.vertexColors = true;
        mat.userData._bkTransl = k.split('|').slice(-2)[0] === 't';
        const mesh = new THREE.Mesh(geo, mat); mesh.name = 'bk:merged'; mesh.castShadow = f0.castShadow; mesh.receiveShadow = f0.receiveShadow; mesh.renderOrder = f0.renderOrder || 0; mesh.matrixAutoUpdate = false; mesh.visible = false;
        mesh.userData.bkChunk = key; mesh.userData.bkPartes = [];
        partes.forEach((pt, x) => { const fx = faixas[x]; const parte = { mesh, v0: fx.v0, nv: fx.nv, i0: fx.i0, ni: fx.ni, ref: pt.ref, folha: pt.folha, pick: pt.folha, morto: false, box: null }; mesh.userData.bkPartes.push(parte); pt.reg.partes.push(parte); ch.partes.push(parte); });
        novasMalhas.push(mesh); ch.nTri += geo.index.count / 3;
        yield* pausa();
      }
      /* 3) moldes dos modelos repetidos: o modelo (todas as folhas, no espaço do nó) é fundido UMA vez por chave de material e vira uma
            InstancedMesh por (prédio, modelo, material) para o prédio INTEIRO — este andar só acrescenta instâncias (matriz do nó, no commit). */
      const novosPools = [];
      for (const [sig, lista] of inst) {
        const p0 = lista[0].p, chaveModelo = ch.id + '|' + sig; let pks = bk.modelos.get(chaveModelo) || (novosPools.find((x) => x.chave === chaveModelo) || {}).pks;
        if (!pks) {
          const invN = new THREE.Matrix4().copy(p0.n.matrixWorld).invert(), gruposM = new Map();
          p0.folhas.forEach((f, li) => { const m = matDe(f), k = chaveMat(m, f, p0.spyCls) + '|uv' + (m.map || m.normalMap || m.roughnessMap || m.alphaMap || m.aoMap || m.bumpMap ? 1 : 0); let g = gruposM.get(k); if (!g) gruposM.set(k, (g = [])); const ei = m.emissive ? (m.emissiveIntensity == null ? 1 : m.emissiveIntensity) : 0; g.push({ g: f.geometry, mw: new THREE.Matrix4().multiplyMatrices(invN, f.matrixWorld), cor: m.color ? [m.color.r, m.color.g, m.color.b] : [1, 1, 1], emis: m.emissive ? [m.emissive.r * ei, m.emissive.g * ei, m.emissive.b * ei] : [0, 0, 0], rm: [m.roughness == null ? 1 : m.roughness, m.metalness || 0], spy: p0.spy, usaCorVert: !!(m.vertexColors && f.geometry.attributes.color), folha: f, li }); });
          pks = []; let gi = 0; const moldes = [];
          for (const [k, partes] of gruposM) {
            const f0 = partes[0].folha, r = yield* mesclarGen(partes, k.endsWith('uv1')); r.geo.computeBoundingBox();
            const mat = patchMaterial(matDe(f0).clone(), true); if (mat.color) mat.color.setRGB(1, 1, 1); if (mat.emissive) mat.emissive.setRGB(0, 0, 0); mat.vertexColors = true; mat.userData._bkTranslInst = p0.spyCls === 't';
            const pk = chaveModelo + '|' + (gi++); pks.push(pk); moldes.push({ pk, geo: r.geo, mat, faixas: r.faixas.map((fx, x) => ({ i0: fx.i0, ni: fx.ni, li: partes[x].li })), cs: f0.castShadow, rs: f0.receiveShadow });
          }
          novosPools.push({ chave: chaveModelo, pks, moldes });
        }
        yield* pausa();
      }
      cpu += performance.now() - tq;
      /* 4) COMMIT (um quadro): confere se nada saiu da cena no meio do caminho */
      if (porNo.some((p) => p.n.parent !== p.pai)) { novasMalhas.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); novosPools.forEach((np) => np.moldes.forEach((x) => { x.geo.dispose(); x.mat.dispose(); })); return null; }
      const tc = performance.now();
      if (velho) { this._descartar(eng, velho, false); bk.chunks.delete(velho.key); }
      raiz.matrix.copy(grp.matrixWorld); raiz.matrixWorldNeedsUpdate = true; raiz.updateMatrixWorld(true);
      novasMalhas.forEach((m) => { raiz.add(m); ch.malhas.push(m); });
      novosPools.forEach((np) => { np.moldes.forEach((x) => { const P = new PoolInst(x.pk, x.geo, x.mat, raiz, x.faixas); P.mesh.castShadow = x.cs; P.mesh.receiveShadow = x.rs; bk.pools.set(x.pk, P); }); bk.modelos.set(np.chave, np.pks); });
      for (const [sig, lista] of inst) {
        (bk.modelos.get(ch.id + '|' + sig) || []).forEach((pk) => {
          const P = bk.pools.get(pk); if (!P) return;
          lista.forEach(({ p, reg }) => { const i = P.adicionar({ no: p.n, ref: p.e.ref, folhas: p.folhas, M: new THREE.Matrix4().multiplyMatrices(inv, p.n.matrixWorld) }); reg.inst.push({ G: P, i }); ch.slots.push({ G: P, i }); });
          ch.nTri += P.geo.index.count / 3 * lista.length;
        });
      }
      regs.forEach((reg, id) => bk.porRef.set(id, reg));
      const agoraV = performance.now(); vistos.forEach((n) => { n.userData._bkVisto = key; n.userData._bkVistoT = agoraV; });
      /* esconde as folhas originais (continuam clicáveis pelo raycast) e libera os buffers delas na GPU */
      let nf = 0;
      porNo.forEach((p) => {
        p.n.userData._bkChunk = key;
        p.folhas.forEach((f) => {
          esconder(f, f === p.n); f.userData._bk = key; nf++;
          const mo = matDe(f); bk.vigia.push({ f, ref: p.e.ref, chunk: key, mat: mo, cor: mo.color ? mo.color.getHex() : -1, emis: mo.emissive ? mo.emissive.getHex() + ':' + mo.emissiveIntensity : '', op: mo.opacity, m: f.matrixWorld.elements.slice() });
          try { f.geometry.dispose(); } catch (e) { /* ignora */ }
        });
      });
      ch.nFolhas = nf; bk.chunks.set(key, ch); this.sincronizar(eng);
      const msCommit = performance.now() - tc; ch.ms = cpu + msCommit; ch.msCommit = msCommit;
      this.estat.assados++; this.estat.msTotal += ch.ms; if (ch.ms > this.estat.msMax) this.estat.msMax = ch.ms; if (msCommit > (this.estat.msCommitMax || 0)) this.estat.msCommitMax = msCommit;
      this._manifesto(eng, ch);
      return ch;
    }
    /** Toca o trabalho de assar em andamento por até `ms` (chamado todo quadro). */
    _tocarJob(eng, ms) {
      const bk = eng._bk, J = bk.job; if (!J) return; const t0 = performance.now();
      try { while (performance.now() - t0 < ms) { const r = J.gen.next(); if (r.done) { bk.job = null; if (!r.value) bk.contagens.delete(J.key); break; } } }
      catch (e) { console.warn('[Baking] assar ' + J.key, e); bk.job = null; bk.nuncaChunk = bk.nuncaChunk || new Set(); bk.nuncaChunk.add(J.key); }
    }
    /** versão síncrona (testes/API) */
    _assar(eng, key, entradas, map, velho) { const g = this._assarGen(eng, key, entradas, map, velho); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
    /** desfaz um chunk: folhas voltam a aparecer, malhas assadas vão embora (dispose) */
    _descartar(eng, ch, tudo) {
      const bk = eng._bk;
      ch.refsIds.forEach((id) => { const reg = bk && bk.porRef.get(id); if (reg && reg.chunk === ch.key) { reg.folhas.forEach((f) => { if (f.userData._bk === ch.key) { mostrar(f); delete f.userData._bk; } }); reg.nos.forEach((n) => { if (n.userData) delete n.userData._bkChunk; }); bk.porRef.delete(id); } });
      ch.slots.forEach(({ G, i }) => G.liberar(i));   /* pool vazio NÃO é descartado aqui: um reassar logo em seguida reaproveita o molde (ver _limparPools) */
      if (tudo && bk) this._limparPools(eng);
      ch.malhas.forEach((m) => { if (m.parent) m.parent.remove(m); try { m.geometry.dispose(); } catch (e) { /* ignora */ } try { m.material.dispose(); } catch (e) { /* ignora */ } if (m.isInstancedMesh && m.dispose) try { m.dispose(); } catch (e) { /* ignora */ } });
      if (bk) bk.vigia = bk.vigia.filter((v) => v.chunk !== ch.key);
      ch.assado = false; ch.malhas = []; ch.slots = []; ch.partes = []; void tudo;
    }

    /** pools sem nenhuma instância (e sem trabalho de assar em andamento que possa usá-los) vão embora */
    _limparPools(eng) {
      const bk = eng._bk; if (!bk || bk.job) return;
      bk.pools.forEach((P, k) => { if (P.nVivos <= 0) { P.descartar(); bk.pools.delete(k); } });
      bk.modelos.forEach((pks, k) => { if (!pks.some((pk) => bk.pools.has(pk))) bk.modelos.delete(k); });
    }
    /** DESMEMBRA uma peça: sai da malha unificada (faixa colapsada / instância zerada) e a malha individual volta. motivo: 'edicao' | 'script' | 'removido' | 'animado' | 'material' | 'xray' */
    desmembrar(eng, refId, motivo) {
      const bk = eng && eng._bk; if (!bk) return false; const reg = bk.porRef.get(refId); if (!reg) { if (motivo === 'edicao') bk.editando.add(refId); return false; }
      const ch = bk.chunks.get(reg.chunk);
      reg.partes.forEach((pt) => {
        if (pt.morto) return; pt.morto = true; const P = pt.mesh.geometry.attributes.position, a = P.array, x = a[pt.v0 * 3], y = a[pt.v0 * 3 + 1], z = a[pt.v0 * 3 + 2];
        for (let i = pt.v0; i < pt.v0 + pt.nv; i++) { a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; }
        if (P.addUpdateRange) { P.addUpdateRange(pt.v0 * 3, pt.nv * 3); } P.needsUpdate = true;
      });
      reg.inst.forEach(({ G, i }) => { G.morto[i] = true; G.sujo = true; });
      reg.folhas.forEach((f) => { mostrar(f); delete f.userData._bk; });
      reg.nos.forEach((n) => { if (n.userData) delete n.userData._bkChunk; if (ch) ch.nosMortos.add(n); });
      if (ch) { ch.sujo = true; ch.tSujo = performance.now(); }
      bk.porRef.delete(refId); bk.vigia = bk.vigia.filter((v) => v.ref.id !== refId); this.estat.desmembrados++; const mt = this.estat.motivos || (this.estat.motivos = {}); mt[motivo || '?'] = (mt[motivo || '?'] || 0) + 1;
      if (motivo === 'edicao' || motivo === 'xray') bk.editando.add(refId);
      if (motivo === 'animado') bk.nunca.add(refId);
      if (motivo === 'material') { const tm = bk.trocasMat || (bk.trocasMat = new Map()), n = (tm.get(refId) || 0) + 1; tm.set(refId, n); if (n >= 3) bk.nunca.add(refId); }   /* trocou de material: reassa com o novo; se ficar trocando, sai de vez */
      return true;
    }
    /** Fim da edição: as peças liberadas voltam a ser assadas (o chunk reassa em ~2 s). */
    finalizarEdicao(eng, refId) {
      const bk = eng && eng._bk; if (!bk) return; if (refId) bk.editando.delete(refId); else bk.editando.clear();
      bk.chunks.forEach((ch) => { if (ch.sujo) ch.tSujo = Math.min(ch.tSujo || performance.now(), performance.now() - REASSAR_MS + 300); });
    }
    /** [232ª] Descarta os chunks do andar k do prédio (interior/vizinho do andar e a faixa da casca que o contém) — o CullingPredial vai
     *  desmontar as peças desse andar (câmera saiu do prédio); o que sobrar da faixa da casca é reassado depois. */
    /* [378ª] `parte`: null = o andar todo; 'i' = só o interior; Set de células = só o interior dessas células */
    descartarAndar(eng, id, k, parte) {
      const bk = eng && eng._bk; if (!bk) return 0; const banda = 'b' + Math.floor(k / BANDA); let n = 0;
      [...bk.chunks.keys()].forEach((key) => { const p = key.split('|'); if (p[0] !== id) return; if (parte && (p[2] !== 'i' || (parte !== 'i' && p[3] && !parte.has(p[3])))) return; if ((p[2] === 'c' && p[1] === banda) || (p[2] !== 'c' && +p[1] === k)) { const ch = bk.chunks.get(key); this._descartar(eng, ch, false); bk.chunks.delete(key); bk.contagens.delete(key); if (bk.job && bk.job.key === key) bk.job = null; n++; } });
      this._limparPools(eng); return n;
    }
    estaAssado(eng, refId) { return !!(eng && eng._bk && eng._bk.porRef.has(refId)); }

    /** Gatilho visual leve: brilho (emissive) de UMA peça assada, sem refazer malha. hex = 0xRRGGBB, intensidade 0..4. */
    definirEmissivo(eng, refId, hex, intensidade) {
      const bk = eng && eng._bk, reg = bk && bk.porRef.get(refId); const THREE = T(), c = new THREE.Color(hex || 0), k = intensidade == null ? 1 : +intensidade;
      if (!reg) return false;
      reg.partes.forEach((pt) => { if (pt.morto) return; const A = pt.mesh.geometry.attributes.aEmis, a = A.array, r = Math.round(Math.min(1, c.r * k / EMAX) * 255), g = Math.round(Math.min(1, c.g * k / EMAX) * 255), b = Math.round(Math.min(1, c.b * k / EMAX) * 255); for (let i = pt.v0; i < pt.v0 + pt.nv; i++) { a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; } if (A.addUpdateRange) A.addUpdateRange(pt.v0 * 3, pt.nv * 3); A.needsUpdate = true; });
      reg.inst.forEach(({ G, i }) => { G.emis[i] = [c.r * k / EMAX, c.g * k / EMAX, c.b * k / EMAX]; G.sujo = true; });
      return true;
    }
    /** Releitura das cores/brilho das folhas originais de uma peça (material mudou) → só os atributos na GPU. */
    atualizarVisual(eng, refId) {
      const bk = eng && eng._bk, reg = bk && bk.porRef.get(refId); if (!reg) return false;
      reg.partes.forEach((pt) => { if (pt.morto) return; const m = matDe(pt.folha), C = pt.mesh.geometry.attributes.color, a = C.array; const r = Math.round((m.color ? m.color.r : 1) * 255), g = Math.round((m.color ? m.color.g : 1) * 255), b = Math.round((m.color ? m.color.b : 1) * 255); for (let i = pt.v0; i < pt.v0 + pt.nv; i++) { a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; } if (C.addUpdateRange) C.addUpdateRange(pt.v0 * 3, pt.nv * 3); C.needsUpdate = true; });
      if (reg.inst.length) { this.desmembrar(eng, refId, 'material'); return true; }   /* modelo instanciado: a cor está no molde — a peça sai da fusão */
      const ei = (m) => (m.emissive ? m.emissiveIntensity == null ? 1 : m.emissiveIntensity : 0); const f0 = reg.folhas[0], m0 = f0 && matDe(f0); if (m0 && m0.emissive) this.definirEmissivo(eng, refId, m0.emissive.getHex(), ei(m0));
      return true;
    }

    /** VIGIA: folhas assadas que se moveram (animação), trocaram de material ou de cor. Round-robin, ~1.500 por tick. */
    _vigiar(eng) {
      const bk = eng._bk, L = bk.vigia; if (!L.length) return; const n = Math.min(VIGIA_POR_TICK, L.length), acoes = [];
      for (let c = 0; c < n; c++) {
        if (bk.iVigia >= L.length) bk.iVigia = 0; const v = L[bk.iVigia++], f = v.f, ud = f.userData || {};
        if (!f.parent) { acoes.push([v.ref.id, 'removido']); continue; }
        const mat = matDe(f);
        if (mat !== v.mat) { acoes.push([v.ref.id, 'material', (v.ref.tipo || '') + ' troca ' + (mat && mat.type) + '/' + (v.mat && v.mat.type)]); continue; }
        const e = f.matrixWorld.elements, m = v.m; let mexeu = false; for (let k = 0; k < 16; k++) if (Math.abs(e[k] - m[k]) > 1e-4) { mexeu = true; break; }
        if (mexeu) { acoes.push([v.ref.id, 'animado', v.ref.tipo || '']); continue; }
        if (mat.opacity !== v.op) { acoes.push([v.ref.id, 'material', (v.ref.tipo || '') + ' opacidade ' + v.op + '→' + mat.opacity]); continue; }
        const cor = mat.color ? mat.color.getHex() : -1, em = mat.emissive ? mat.emissive.getHex() + ':' + mat.emissiveIntensity : '';
        if (cor !== v.cor || em !== v.emis) { v.cor = cor; v.emis = em; acoes.push([v.ref.id, 'cor']); }
      }
      acoes.forEach(([id, mot, det]) => { if (mot === 'cor') this.atualizarVisual(eng, id); else { this.desmembrar(eng, id, mot); const u = this.estat.ultimos || (this.estat.ultimos = []); u.push(mot + ':' + (det || '')); if (u.length > 12) u.shift(); } });
    }

    /** "Ver através das paredes" (global): mostra as malhas individuais enquanto ligado. */
    _suspender(eng, sim) {
      const bk = eng._bk; bk.suspenso = sim; if (bk.raiz) bk.raiz.visible = !sim;
      bk.porRef.forEach((reg) => reg.folhas.forEach((f) => { if (sim) mostrar(f); else esconder(f, reg.nos.indexOf(f) >= 0); }));
    }

    /** Óculos espião: fase ≥ 2 → translúcido (Tween 1 → 0,2) e neon por ramal no shader; pulso a cada quadro. */
    _spy(eng, agora) {
      const bk = eng._bk, SG = window.SpyGlassesDebug, fase = SG && SG.ativo ? (SG.fase || 0) : 0, on = fase >= 2;
      U.uBkPulso.value = 0.55 + 0.75 * (0.5 + 0.5 * Math.sin(agora / 1000 * Math.PI * 2 * 1.1));
      if (on === (bk.spyFase >= 2)) { bk.spyFase = fase; return; }
      bk.spyFase = fase; const TW = window.TWEEN; if (bk.tween) { try { bk.tween.stop(); } catch (e) { /* ignora */ } bk.tween = null; }
      const mats = []; bk.chunks.forEach((ch) => { ch.malhas.forEach((m) => mats.push(m.material)); }); bk.pools.forEach((P) => mats.push(P.materialBase));
      if (on) {
        U.uBkSpy.value = 1; mats.forEach((m) => { if (m.userData._bkTransl || m.userData._bkTranslInst) { m.userData._bkT0 = [m.transparent, m.depthWrite]; m.transparent = true; m.depthWrite = false; m.needsUpdate = true; } });
        const o = { a: 1 }; if (TW && TW.Tween) { bk.tween = new TW.Tween(o).to({ a: 0.2 }, 600).easing(TW.Easing && TW.Easing.Quadratic ? TW.Easing.Quadratic.Out : (x) => x).onUpdate(() => { U.uBkSpyAlpha.value = o.a; }).start(); } else U.uBkSpyAlpha.value = 0.2;
      } else {
        U.uBkSpy.value = 0; U.uBkSpyAlpha.value = 1; mats.forEach((m) => { if (m.userData._bkT0) { m.transparent = m.userData._bkT0[0]; m.depthWrite = m.userData._bkT0[1]; delete m.userData._bkT0; m.needsUpdate = true; } });
      }
    }

    // ── RAYCAST ──
    /** Interseções do raio (THREE.Ray, espaço do mundo) com as peças ASSADAS → [{ distance, point, object (malha original da peça), ref, instanceId|faceIndex }] */
    intersecoes(eng, ray, near, far) {
      const bk = eng && eng._bk; if (!bk || !bk.chunks.size || bk.suspenso) return [];
      const THREE = T(), out = [], raiz = bk.raiz, invR = new THREE.Matrix4().copy(raiz.matrixWorld).invert(), r = ray.clone().applyMatrix4(invR);
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), lo = near || 0, hi = far == null ? Infinity : far;
      bk.chunks.forEach((ch) => {
        if (!ch.assado) return; if (!ch.bvh) ch.bvh = this._bvh(ch); if (!ch.bvh) return;
        if (ch.malhas && ch.malhas.length ? !ch.malhas.some((m) => m.visible) : !ch.nos.some((n) => n.visible)) return;   /* [216ª] pedaço escondido (corte por andar ou "Limite de objetos por quadro") não é clicável */
        bvhCandidatos(ch.bvh, r, []).forEach((it) => {
          let melhor = null;
          if (it.parte) {
            const pt = it.parte, g = pt.mesh.geometry, P = g.attributes.position, I = g.index.array, lado = matDe(pt.folha).side, cull = lado !== THREE.DoubleSide;
            for (let t = pt.i0; t < pt.i0 + pt.ni; t += 3) {
              a.fromBufferAttribute(P, I[t]); b.fromBufferAttribute(P, I[t + 1]); c.fromBufferAttribute(P, I[t + 2]);
              if (lado === THREE.BackSide ? r.intersectTriangle(c, b, a, true, p) : r.intersectTriangle(a, b, c, cull, p)) { const d = p.distanceTo(r.origin); if (!melhor || d < melhor.d) melhor = { d, pt: p.clone(), fi: t / 3, n: new THREE.Vector3().subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize() }; }
            }
            if (melhor) { const w = melhor.pt.applyMatrix4(raiz.matrixWorld), dist = w.distanceTo(ray.origin); if (dist >= lo && dist <= hi) out.push({ distance: dist, point: w, object: pt.pick, face: this._face(melhor.n, raiz.matrixWorld, pt.pick), faceIndex: melhor.fi, ref: pt.ref, bkMesh: pt.mesh }); }
          } else {
            const G = it.G, i = it.i; if (!G.inv[i]) G.inv[i] = new THREE.Matrix4().copy(G.mat[i]).invert(); const lr = r.clone().applyMatrix4(G.inv[i]), g = G.mesh.geometry, P = g.attributes.position, I = g.index ? g.index.array : null, nt = I ? I.length : P.count, lado = G.materialBase.side, cull = lado !== THREE.DoubleSide;
            for (let t = 0; t < nt; t += 3) {
              a.fromBufferAttribute(P, I ? I[t] : t); b.fromBufferAttribute(P, I ? I[t + 1] : t + 1); c.fromBufferAttribute(P, I ? I[t + 2] : t + 2);
              if (lado === THREE.BackSide ? lr.intersectTriangle(c, b, a, true, p) : lr.intersectTriangle(a, b, c, cull, p)) { const d = p.distanceTo(lr.origin); if (!melhor || d < melhor.d) melhor = { d, pt: p.clone(), fi: t / 3, n: new THREE.Vector3().subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize() }; }
            }
            if (melhor) { const w = melhor.pt.applyMatrix4(G.mat[i]).applyMatrix4(raiz.matrixWorld), dist = w.distanceTo(ray.origin), fo = G.folhaDoTri(i, melhor.fi * 3); if (dist >= lo && dist <= hi) out.push({ distance: dist, point: w, object: fo, face: this._face(melhor.n, new THREE.Matrix4().multiplyMatrices(raiz.matrixWorld, G.mat[i]), fo), instanceId: i, ref: G.refs[i], bkMesh: G.mesh }); }
          }
        });
      });
      return out.sort((x, y) => x.distance - y.distance);
    }
    /** face { normal } no espaço LOCAL da folha original (como o Raycaster do three devolve) */
    _face(nLocal, M, folha) {
      const THREE = T(), n = nLocal.clone().transformDirection(M); if (folha && folha.matrixWorld) { const inv = new THREE.Matrix4().copy(folha.matrixWorld).invert(); n.transformDirection(inv); }
      return { a: 0, b: 0, c: 0, normal: n, materialIndex: 0 };
    }
    _bvh(ch) {
      const THREE = T(), itens = [], v = new THREE.Vector3();
      ch.partes.forEach((pt) => { if (pt.morto) return; const P = pt.mesh.geometry.attributes.position, box = new THREE.Box3(); for (let i = pt.v0; i < pt.v0 + pt.nv; i++) box.expandByPoint(v.fromBufferAttribute(P, i)); itens.push({ box, parte: pt, get morto() { return pt.morto; } }); });
      ch.slots.forEach(({ G, i }) => { const g = G.geo; if (!g.boundingBox) g.computeBoundingBox(); const box = g.boundingBox.clone().applyMatrix4(G.mat[i]); itens.push({ box, G, i, get morto() { return G.morto[i]; } }); });
      return bvhMontar(itens);
    }
    /** Interseção (de raycaster.intersectObject numa malha assada) → peça original. */
    identificar(hit) {
      if (!hit || !hit.object || !hit.object.userData || !hit.object.userData.bkChunk) return null; const o = hit.object;
      if (o.isInstancedMesh && hit.instanceId != null) { const P = o.userData.bkPool; if (!P) return null; const i = P.ordem[hit.instanceId]; return i == null || P.morto[i] ? null : P.refs[i]; }
      const partes = o.userData.bkPartes || [], t = hit.faceIndex * 3; let lo = 0, hi = partes.length - 1;
      while (lo <= hi) { const m = (lo + hi) >> 1, pt = partes[m]; if (t < pt.i0) hi = m - 1; else if (t >= pt.i0 + pt.ni) lo = m + 1; else return pt.morto ? null : pt.ref; }
      return null;
    }

    // ── IndexedDB ──
    _manifesto(eng, ch) {
      const mapaId = eng.mapData && eng.mapData.id; if (!mapaId) return; const n = ch.nos.length, f = new Float32Array(n * 12);
      ch.nos.forEach((no, i) => { const e = no.matrixWorld.elements; f.set([e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]], i * 12); });
      const v = { v: 1, em: Date.now(), ids: ch.refsIds.join(','), m: b64(f), tri: ch.nTri, malhas: ch.malhas.length, inst: ch.slots.length };
      Banco.ler(mapaId + '|' + ch.key).then((ant) => { ch.igualAntes = !!(ant && ant.ids === v.ids && ant.m === v.m); Banco.agendar(mapaId + '|' + ch.key, v); });
    }
    /** Lê os manifestos salvos de um mapa: [{ chave, ids:[], matrizes: Float32Array (12 por peça) }] */
    lerManifestos(mapaId) { return Banco.listar(mapaId + '|').then((l) => l.map((x) => ({ chave: x.chave, ids: String(x.valor.ids || '').split(','), matrizes: deB64(x.valor.m), em: x.valor.em }))); }

    info(eng) {
      const bk = eng && eng._bk; if (!bk) return null; let malhas = 0, inst = 0, inst1 = 0, folhas = 0, tri = 0, iguais = 0, sujos = 0;
      bk.chunks.forEach((c) => { if (!c.assado) return; malhas += c.malhas.length; folhas += c.nFolhas; tri += c.nTri; if (c.igualAntes) iguais++; if (c.sujo) sujos++; }); inst = bk.pools.size; bk.pools.forEach((P) => { inst1 += P.nVivos; });
      return { chunks: [...bk.chunks.values()].filter((c) => c.assado).length, malhasFundidas: malhas, instancedMeshes: inst, instancias: inst1, folhasAssadas: folhas, triangulos: Math.round(tri), pecas: bk.porRef.size, editando: bk.editando.size, nunca: bk.nunca.size, suspenso: bk.suspenso, iguaisAoSalvo: iguais, sujos, estat: Object.assign({}, this.estat) };
    }
  }

  const BBM = new BuildingBakingManager(); BBM.uniforms = U;
  window.BuildingBakingManager = BBM; window.BuildingBakingManagerClass = BuildingBakingManager;
  /** diagnóstico (testes): por que uma folha não é assável */
  function motivoFolha(f) {
    if (!f.isMesh) return 'nao-mesh'; if (f.isInstancedMesh) return 'instanced'; if (!f.visible) return 'invisivel'; if (f.userData && f.userData._inst) return 'pool'; if (f.userData && f.userData._bk) return 'assada';
    const g = f.geometry; if (!g || !g.attributes || !g.attributes.position) return 'sem-geo'; if (g.morphAttributes && g.morphAttributes.position && g.morphAttributes.position.length) return 'morph';
    const total = g.index ? g.index.count : g.attributes.position.count; if (g.drawRange && (g.drawRange.start > 0 || (g.drawRange.count !== Infinity && g.drawRange.count < total))) return 'drawRange';
    if (f.onBeforeRender && f.onBeforeRender !== T().Object3D.prototype.onBeforeRender) return 'onBeforeRender';
    const m = f.material; if (!m || Array.isArray(m)) return 'multi-material'; if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial)) return 'material:' + m.type;
    if (m.wireframe) return 'wireframe'; if (m.emissiveMap && m.emissiveMap !== m.map) return 'emissiveMap'; if (m.onBeforeCompile && m.onBeforeCompile !== obcPadrao()) return 'onBeforeCompile'; if (m.userData && (m.userData.spy || m.userData.neon || m.userData.bk)) return 'spy/bk';
    if (m.map && (m.map.isVideoTexture || m.map.isFramebufferTexture)) return 'textura-dinamica'; return 'ok';
  }
  window.BuildingBakingUtils = { mesclar, bvhMontar, chaveMat, folhaOk, motivoFolha };

  // ─────────────────────────── ganchos ───────────────────────────
  function instalar() {
    const E = window.Engine3D;
    if (E && E.prototype && !E.prototype._bkGancho) { E.prototype._bkGancho = true;
    /* peça refeita (script, painel, gizmo, Apagar…): sai da fusão antes; volta assada depois de ~2 s sem mexer */
    const rb = E.prototype.rebuildObjectIncremental;
    if (typeof rb === 'function') E.prototype.rebuildObjectIncremental = function (obj) { if (obj && obj.id && this._bk) BBM.desmembrar(this, obj.id, 'script'); const r = rb.apply(this, arguments); if (this._cp) this._cp.sujo = true; return r; };
    /* pick pixel perfect: o raycaster testa só as malhas NÃO assadas + a BVH das assadas */
    ['pickFromRay', '_hoverPickPixelPerfect'].forEach((nome) => {
      const f = E.prototype[nome]; if (typeof f !== 'function') return;
      E.prototype[nome] = function () {
        const bk = this._bk, rc = this._raycaster; if (!bk || !bk.porRef.size || bk.suspenso || !rc) return f.apply(this, arguments);
        const io = rc.intersectObjects, eng = this;
        rc.intersectObjects = function (alvos, rec, alvo) {
          const livres = [], assadas = new Set(); for (let i = 0; i < alvos.length; i++) { const m = alvos[i]; if (m.userData && m.userData._bk) assadas.add(m); else livres.push(m); }
          const hits = io.call(rc, livres, rec, alvo);
          if (assadas.size) { const extra = BBM.intersecoes(eng, rc.ray, rc.near, rc.far).filter((h) => assadas.has(h.object)); if (extra.length) { hits.push(...extra); hits.sort((x, y) => x.distance - y.distance); } }
          return hits;
        };
        try { return f.apply(this, arguments); } finally { rc.intersectObjects = io; }
      };
    });
    }
    /* desempate das interseções (Engine3D._ordenarIntersecoes) ignora malhas com visible=false — a folha assada está escondida só porque
       a malha unificada a desenha: para o pick ela continua "visível" */
    const oi = E && E.prototype && E.prototype._ordenarIntersecoes;
    if (typeof oi === 'function' && !E.prototype._bkOrd) {
      E.prototype._bkOrd = true;
      E.prototype._ordenarIntersecoes = function (hits) {
        const mexidas = []; if (hits) for (let i = 0; i < hits.length; i++) { const o = hits[i].object; if (o && o.userData && o.userData._bk && o.visible === false) { o.visible = true; mexidas.push(o); } }
        try { return oi.call(this, hits); } finally { mexidas.forEach((o) => { o.visible = false; }); }
      };
    }
    /* Apagar no 3D (peça de prédio) */
    const CP = window.CullingPredial;
    if (CP && !CP._bkGancho) {
      CP._bkGancho = true; const rm = CP.removerMalhas.bind(CP); CP.removerMalhas = function (eng, ref) { if (ref && ref.id) BBM.desmembrar(eng, ref.id, 'removido'); return rm(eng, ref); };
      const aRT = CP.antesRT.bind(CP), dRT = CP.depoisRT.bind(CP);
      CP.antesRT = function (eng, id) { const l = aRT(eng, id); try { BBM.sincronizar(eng); } catch (e) { /* ignora */ } return l; };
      CP.depoisRT = function (l) { dRT(l); try { const V = window.View3D; if (V && V._engine) BBM.sincronizar(V._engine); } catch (e) { /* ignora */ } };
    }
    /* Modo Edição: selecionar uma peça a desmembra (vira Mesh independente até sair do Modo Edição / selecionar outra) */
    const V = window.View3D;
    if (V && typeof V._tryPick === 'function' && !V._bkGancho) {
      V._bkGancho = true; const tp = V._tryPick;
      V._tryPick = function (hit, opc) {
        try { if (opc && opc.modoEdicao && hit && hit.ref && this._engine && this._engine._bk) { const bk = this._engine._bk; [...bk.editando].forEach((id) => { if (id !== hit.ref.id) BBM.finalizarEdicao(this._engine, id); }); BBM.desmembrar(this._engine, hit.ref.id, 'edicao'); } } catch (e) { console.warn('[Baking] edição', e); }
        return tp.apply(this, arguments);
      };
    }
    /* SDK de scripts: gatilho visual leve */
    const SE = window.ScriptableEntity;
    if (SE && SE.prototype && !SE.prototype.brilho) {
      SE.prototype.brilho = function (hex, intensidade) {
        const eng = window.View3D && View3D._engine; if (eng && BBM.estaAssado(eng, this.id)) { BBM.definirEmissivo(eng, this.id, hex, intensidade); return this; }
        if (eng && eng._group) eng._group.children.forEach((n) => { const r = n.userData && n.userData.pick && n.userData.pick.ref; if (r && r.id === this.id) n.traverse((f) => { if (f.isMesh && f.material && f.material.emissive) { if (!f.userData._bkClone) { f.material = f.material.clone(); f.userData._bkClone = true; } f.material.emissive.setHex(hex || 0); f.material.emissiveIntensity = intensidade == null ? 1 : intensidade; } }); });
        return this;
      };
      SE.prototype.setProperty = function (campo, valor) {
        if (campo === 'power' || campo === 'ligado') { this._ref.ligado = !!valor; return this.brilho(valor ? 0xfff1c1 : 0x000000, valor ? 1.2 : 0); }
        return this.set(campo, valor);
      };
    }
  }
  instalar(); if (document.readyState !== 'complete') window.addEventListener('load', instalar);
})();
