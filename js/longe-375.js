/* =====================================================================================================================
 * js/longe-375.js — [375ª C] ELEMENTOS LONGE DA CÂMERA: MALHA REDUZIDA, CAIXAS, IMPOSTORES OU MALHA COMPLETA (window.Longe375)
 *   + PRIORIDADE (fluidez × coerência) (window.Prioridade375) + PERFIL GRÁFICO (window.PerfilGrafico375)
 *
 * Pedido (verbatim): "Sobre os elementos a certa distância da câmera, sobre o que fazer com eles, deve-se colocar impostores ou caixas simples, além
 * de poder definir essa distância. [...] Deve ser possível, por exemplo, fazer com que a partir de alguns metros já comece a aplicar essa
 * sistemática. Deve ter a opção de desligar também. Estando desligado, os objetos são desenhados conforme a sua malha, sem simplificações."
 * e "Nas 'configurações 3D', coloque uma opção global para priorizar fluidez ou priorizar coerência. Por exemplo, se estiver marcado para priorizar
 * flidez, então, objetos podem srugir na tela do nada, mesmo próximos da câmera. Ou se estiver marcado para priorizar coerência, apenas objetos
 * distantes é que vão surgindo do nada. Intergre isso âs escolhas de melhor desempenho ou maior fps."
 *
 * LONGE — modos:
 *   'auto' (padrão): as malhas pesadas trocam para níveis reduzidos pelo tamanho na tela (LodMalhas372). [379ª] Se mesmo assim um limite por quadro
 *     (objetos, chamadas ou triângulos) não deixar desenhar tudo, o que está mais longe vira caixa em vez de sumir: a distância começa longe, chega
 *     mais perto até caber (nunca a menos de 8 m) e volta quando sobra (js/orcamento-render-373.js mede; `caixasNoLimite` desliga). E quem o limite tirar
 *     do quadro mesmo assim (perto, ou grande demais para virar caixa pela distância) aparece como caixa enquanto não couber: ver cortados().
 *   'caixas': além de `dist` metros cada objeto vira uma caixa da cor média dele — todas num buffer só, UMA chamada de desenho.
 *   'impostores': idem, e a caixa recebe as 6 vistas do objeto (uma foto por modelo num atlas único) — também uma chamada.
 *   'desligado': malha completa a qualquer distância (sem LodMalhas372 e sem a lista do LOD).
 *   Paredes, pisos, telhados, escadas, vias e o que passa de 12 m continuam com a malha (uma caixa do tamanho de um telhado taparia tudo).
 *   Zonas de 8 m; nas malhas do 🔥 Assar só os trechos dos objetos distantes saem (o resto da célula continua igual).
 * PRIORIDADE — fluidez: monta aos poucos (4 ms por quadro) e o corte por limite olha só o tamanho na tela; coerência: tudo a até 15 m é montado na
 *   hora e, sob limite, passa na frente do que está longe; equilibrada: 6 m.
 * PERFIL — conjuntos prontos (Alto, Equilibrado, Compatibilidade sem placa de vídeo, Automático) com "voltar ao que era".
 * Chaves: MapConfig.longe375 { modo, dist } · prioridade375 · perfilGrafico375 { id, antes }.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Longe375) return;
  const C0 = () => (window.MapConfig && MapConfig._cache) || {};
  const PADRAO = { modo: 'auto', dist: 40, caixasNoLimite: true };
  const cfg = () => { const c = Object.assign({}, PADRAO, C0().longe375 || {}); c.dist = Math.max(2, Math.min(2000, +c.dist || 40)); return c; };
  const ZONA = 8, est = { objetos: 0, longe: 0, zonas: 0, modelos: 0, celulasParciais: 0 };
  const ESTRUTURA = /^(piso|parede|viga|pilar|telha|telhado|laje|escada|rampa|terreno|relevo|via|rua|estrada|avenida|calcada|ferrovia|trilho|canteiro|guarda-corpo|abobada|cupula|cobertura|forro|pingadeira|emenda-calha|texto|predio|edificio|arranha|lattice|elevador|fusao|imagem|grama|agua|lago|rio|ponte|tunel|muro|cerca|portao|tesoura|trelica|patamar|calha|eletrocalha|perfilado|canaleta|luz$)/;
  let T = null, S = null;
  /* [379ª] QUEM NÃO CABE NO LIMITE VIRA CAIXA, NÃO SOME. CAUSA (medida em dois mapas de teste, com o limite de 500 mil triângulos): no modo automático a única
     saída do corte por limite era tirar a peça do quadro — 1.861 malhas a menos olhando o mapa de um-objeto-de-cada, contra o combinado de que "as peças não
     podem desaparecer; longe, usar caixas ou imagens simples". `aperto` = quanto do limite a cena pediria (1 = cabe justo). */
  const MIN_AUTO = 8; let autoD = null, tAuto = 0, tSobra = 0;
  function limite379(corte, aperto, rd) {
    const c = cfg(); if (c.modo !== 'auto' || c.caixasNoLimite === false || !(rd > MIN_AUTO) || (window.Superficie375 && Superficie375.cfg().modo !== 'padrao') || (window.CelulaUnica378 && CelulaUnica378.ativa())) { autoD = null; return null; }   /* com as malhas juntas numa só (célula única, superfícies juntas) os níveis são os delas */
    const ag = performance.now(); if (ag - tAuto < 350) return autoD;
    if (corte) { tAuto = tSobra = ag; const d0 = autoD == null ? Math.min(rd, 120) : autoD; autoD = Math.max(MIN_AUTO, Math.round(d0 * Math.max(0.6, Math.min(0.93, 1 / Math.sqrt(Math.max(1, aperto)))) * 2) / 2); }
    else if (autoD != null && aperto > 0 && aperto < 0.72 && ag - tSobra > 2500) { tAuto = tSobra = ag; autoD = Math.round(autoD * Math.max(1.05, Math.min(1.6, Math.sqrt(0.85 / aperto))) * 2) / 2; if (autoD >= rd) autoD = null; }
    return autoD;
  }
  /** o que vale agora: a escolha da pessoa ou, no automático com o limite apertado, caixas a partir de autoD */
  const cfgEf = () => { const c = cfg(); if (c.modo === 'auto' && autoD != null) { c.modo = 'caixas'; c.dist = autoD; } return c; };
  const ativo = () => { const m = cfgEf().modo; return m === 'caixas' || m === 'impostores'; };

  /* ───────── caixa de cada objeto ───────── */
  const CX = new WeakMap();   /* topo → { obj, m (matriz da caixa unitária), cor, chave, tam, ct } | null */
  function corDe(g) { let r = 0, gg = 0, b = 0, a = 0, lz = 0; const LP = window.Superficie375 && Superficie375.luzPropria; g.traverse((m) => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return; const k = Array.isArray(m.material) ? m.material[0] : m.material; if (!k || k.visible === false || k.colorWrite === false || !k.color || (k.transparent && k.opacity < 0.3)) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const w = Math.pow(m.geometry.boundingSphere.radius || 0.01, 2), md = k.map && window.Superficie375 && Superficie375.corMedia ? Superficie375.corMedia(k.map, T) : null; r += k.color.r * (md ? md[0] : 1) * w; gg += k.color.g * (md ? md[1] : 1) * w; b += k.color.b * (md ? md[2] : 1) * w; a += w; if (LP) { const f = LP(k); if (f > 0) { lz += f * w; if (k.emissive) { const q = Math.min(1, k.emissiveIntensity == null ? 1 : k.emissiveIntensity) * w; r += k.emissive.r * q; gg += k.emissive.g * q; b += k.emissive.b * q; } } } }); return a ? [r / a, gg / a, b / a, lz / a] : null; }   /* [378ª] 4º número: quanto da cor é luz própria (luminária acesa vista de longe) */
  function caixaDe(g) {
    if (CX.has(g)) return CX.get(g); let out = null; const u = g.userData || {};
    let pk = u.pick; if (!pk) g.traverse((n) => { if (!pk && n.userData && n.userData.pick) pk = n.userData.pick; });
    const o = pk && pk.type === 'object' ? pk.ref : null;
    if (o && !ESTRUTURA.test(String(o.tipo || '')) && !u.assadorRaiz && window.AssetOptimizationCache) {
      const cx = AssetOptimizationCache.caixaLocal(T, g);
      if (cx) { const e = g.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]), mx = Math.max(cx.tam.x, cx.tam.y, cx.tam.z) * s; if (mx > 0.02 && mx < 400) { const m = new T.Matrix4().makeScale(cx.tam.x, cx.tam.y, cx.tam.z); m.setPosition(cx.centro.x, cx.centro.y, cx.centro.z); m.premultiply(g.matrixWorld); const cr = corDe(g);   /* [379ª] só vidro ou só fios (teia de aranha): a caixa saía cinza e cheia, no lugar de uma coisa quase transparente. Pela distância, continua a própria peça */
        out = { obj: o, m, semSolido: !cr, cor: cr || [0.5, 0.5, 0.5, 0], tam: cx.tam, ct: cx.centro, topo: g, grande: mx >= 12, fatiar: mx >= 3, x: m.elements[12], y: m.elements[13], z: m.elements[14], chave: AssetOptimizationCache.chave(o, 'imp375', cx.tam) + '|' + JSON.stringify(o.pc ? (o.pc.pecas || o.pc.gabinete || '') : (o.variante || o.modeloId || o.sub || '')) }; } }
    }
    CX.set(g, out); return out;
  }
  /** [379ª] objeto de 3 m ou mais: uma caixa por fatia ao longo do lado mais comprido (~2,5 m cada; ~5 m a partir de 12 m). Com uma caixa só, um duto ou uma passarela no alto virava um bloco do chão ao
   *  teto e tapava a cena; em fatias, a torre afina, a árvore tem tronco e copa, e o duto continua um duto. Cada fatia leva a cor média do que está nela. Triângulo comprido
   *  é cortado nas divisas (senão sobravam buracos entre as fatias das pontas). */
  function fatias(it) {
    if (it.partes) return it.partes; const g = it.topo, inv = new T.Matrix4().copy(g.matrixWorld).invert(), t = [it.tam.x, it.tam.y, it.tam.z], ct = [it.ct.x, it.ct.y, it.ct.z], ax = t[0] >= t[1] && t[0] >= t[2] ? 0 : t[1] >= t[2] ? 1 : 2;
    const e = g.matrixWorld.elements, N = Math.max(3, Math.min(14, Math.ceil(t[ax] * (Math.hypot(e[0], e[1], e[2]) || 1) / (it.grande ? 5 : 2.5)))), a0 = ct[ax] - t[ax] / 2, h = t[ax] / N, B = Array.from({ length: N }, () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, 0, 0, 0, 0, 0]);
    const por = (k, p) => { const b = B[k]; for (let j = 0; j < 3; j++) { if (p[j] < b[j]) b[j] = p[j]; if (p[j] > b[j + 3]) b[j + 3] = p[j]; } }, faixa = (v) => Math.max(0, Math.min(N - 1, Math.floor((v - a0) / h))), v = new T.Vector3(), M = new T.Matrix4(), Mi = new T.Matrix4(), Q = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], x = [0, 0, 0];
    g.traverse((m) => {
      const G = m.isMesh && m.geometry, pos = G && G.attributes.position; if (!pos || m.userData._int350) return; const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (!mt || mt.visible === false || (mt.transparent && mt.opacity < 0.3)) return;
      const I = G.index, nt = Math.floor((I ? I.count : pos.count) / 3), ni = m.isInstancedMesh ? Math.min(m.count, 400) : 1, passo = Math.max(1, Math.ceil(nt * ni / (it.grande ? 30000 : 9000))), c = corDe(m); if (!c) return;
      for (let i = 0; i < ni; i++) {
        M.multiplyMatrices(inv, m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(i, Mi); M.multiply(Mi); }
        for (let f = 0; f < nt; f += passo) {
          for (let j = 0; j < 3; j++) { v.fromBufferAttribute(pos, I ? I.getX(f * 3 + j) : f * 3 + j).applyMatrix4(M); Q[j][0] = v.x; Q[j][1] = v.y; Q[j][2] = v.z; }
          let k0 = N, k1 = 0; for (let j = 0; j < 3; j++) { const p = Q[j], q = Q[(j + 1) % 3], a = faixa(p[ax]), b = faixa(q[ax]); por(a, p); if (a < k0) k0 = a; if (a > k1) k1 = a; const lo = Math.min(a, b), hi = Math.max(a, b); for (let d = lo + 1; d <= hi; d++) { const s = (a0 + d * h - p[ax]) / (q[ax] - p[ax]); for (let w = 0; w < 3; w++) x[w] = p[w] + (q[w] - p[w]) * s; por(d - 1, x); por(d, x); } }
          const ux = Q[1][0] - Q[0][0], uy = Q[1][1] - Q[0][1], uz = Q[1][2] - Q[0][2], wx = Q[2][0] - Q[0][0], wy = Q[2][1] - Q[0][1], wz = Q[2][2] - Q[0][2], ar = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / (k1 - k0 + 1); for (let d = k0; d <= k1; d++) { const b = B[d]; b[6] += c[0] * ar; b[7] += c[1] * ar; b[8] += c[2] * ar; b[9] += (c[3] || 0) * ar; b[10] += ar; }
        }
      }
    });
    const L = B.filter((b) => b[10] > 0 && b[3] >= b[0]).map((b) => { const m = new T.Matrix4().makeScale(Math.max(0.02, b[3] - b[0]), Math.max(0.02, b[4] - b[1]), Math.max(0.02, b[5] - b[2])); m.setPosition((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); m.premultiply(g.matrixWorld); return { m, cor: [b[6] / b[10], b[7] / b[10], b[8] / b[10], b[9] / b[10]] }; });
    return (it.partes = L.length ? L : [it]);
  }
  /** a caixa de quem pode virar caixa pela distância (até 12 m; os maiores só viram quando o limite por quadro os tira: ver cortados()) */
  const ehObjeto = (topo) => { T = T || window.THREE; try { const it = caixaDe(topo); return it && !it.grande && !it.semSolido ? it : null; } catch (e) { return null; } };

  /* ───────── atlas dos impostores: 4096 × 2048, cada modelo 4 × 2 vistas de 64 px ───────── */
  const AW = 4096, AH = 2048, MW = 256, MH = 128, NC = AW / MW, NM = NC * (AH / MH);
  function atlas(R) { if (S.rt) return S.rt; const rt = new T.WebGLRenderTarget(AW, AH, { depthBuffer: false }); rt.texture.generateMipmaps = false; rt.texture.minFilter = T.LinearFilter; const cor = R.getClearColor(new T.Color()), al = R.getClearAlpha(), a = R.getRenderTarget(); R.setRenderTarget(rt); R.setClearColor(0xffffff, 1); R.clear(true, false, false); R.setRenderTarget(a); R.setClearColor(cor, al); S.mapa = new Map(); return (S.rt = rt); }
  function fotografar(eng, it) {
    const R = eng.renderer, rt = atlas(R); if (S.mapa.size >= NM) return false; const i = S.mapa.size; S.mapa.set(it.chave, i);
    const ant = R.getRenderTarget(), au = R.autoClear, vp = R.getViewport(new T.Vector4()), sc = R.getScissor(new T.Vector4()), st = R.getScissorTest(), sh = R.shadowMap.autoUpdate, sn = R.shadowMap.needsUpdate;   /* antes: assar() mexe no recorte e na janela de desenho */
    const f = AssetOptimizationCache.assar(eng, it.topo, { tam: it.tam, centro: it.ct }, { vazado: true, copia: true, oculto: (n) => n.visible === false && !(n.userData && (n.userData.assadorUiFolha || n.userData.assadorUiFora)) }); if (!f) return true;
    const q = S.quad || (S.quad = (() => { const sc = new T.Scene(), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: T.NoBlending })); sc.add(m); return { sc, m, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; })());
    f.rt.texture.generateMipmaps = false; q.m.material.map = f.rt.texture; q.m.material.needsUpdate = true; const x = (i % NC) * MW, y = Math.floor(i / NC) * MH;
    rt.viewport.set(x, y, MW, MH); rt.scissor.set(x, y, MW, MH); rt.scissorTest = true; R.autoClear = false; R.setRenderTarget(rt); R.render(q.sc, q.cam); rt.viewport.set(0, 0, AW, AH); rt.scissorTest = false; R.setRenderTarget(ant); R.autoClear = au; R.setViewport(vp); R.setScissor(sc); R.setScissorTest(st); R.shadowMap.autoUpdate = sh; R.shadowMap.needsUpdate = sn;
    try { f.geo.dispose(); f.mat.dispose(); f.rt.dispose(); } catch (e) { /* ignora */ } est.modelos = S.mapa.size; return true;
  }

  /* ───────── o buffer das caixas (por zona) ───────── */
  const FACES = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  /** escreve a caixa `it` em P/N/K/(U)/I a partir do vértice v e índice i */
  function escreverCaixa(it, P, N, K, U, I, v, i, raizCor, im) {
    const e = it.m.elements, c = it.cor, luz = window.Superficie375 && Superficie375.alfaLuz ? Superficie375.alfaLuz(c[3] || 0) : 255;
    FACES.forEach(([n, r, u], f) => {
      let nx = e[0] * n[0] + e[4] * n[1] + e[8] * n[2], ny = e[1] * n[0] + e[5] * n[1] + e[9] * n[2], nz = e[2] * n[0] + e[6] * n[1] + e[10] * n[2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let k = 0; k < 4; k++) {
        const a = (k & 1) ? 0.5 : -0.5, b = (k & 2) ? 0.5 : -0.5, x = n[0] * 0.5 + r[0] * a + u[0] * b, y = n[1] * 0.5 + r[1] * a + u[1] * b, z = n[2] * 0.5 + r[2] * a + u[2] * b, o = v + f * 4 + k;
        P[o * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        N[o * 4] = nx * 127; N[o * 4 + 1] = ny * 127; N[o * 4 + 2] = nz * 127; const g = (q) => 255 * (raizCor ? Math.sqrt(Math.min(1, q)) : Math.min(1, q));
        if (im >= 0) { K[o * 4] = K[o * 4 + 1] = K[o * 4 + 2] = 255; } else { K[o * 4] = g(c[0]); K[o * 4 + 1] = g(c[1]); K[o * 4 + 2] = g(c[2]); } K[o * 4 + 3] = im >= 0 ? 255 : luz;
        if (U) { if (im >= 0) { const mx = (im % NC) * MW + (f % 4) * 64, my = Math.floor(im / NC) * MH + Math.floor(f / 4) * 64; U[o * 2] = (mx + 0.75 + (a + 0.5) * 62.5) / AW; U[o * 2 + 1] = (my + 0.75 + (b + 0.5) * 62.5) / AH; } else { U[o * 2] = -1; U[o * 2 + 1] = -1; } }
      }
      const q = v + f * 4, w = i + f * 6; I[w] = q; I[w + 1] = q + 1; I[w + 2] = q + 3; I[w + 3] = q; I[w + 4] = q + 3; I[w + 5] = q + 2;
    });
  }
  function montarBuffer() {
    const L = S.itens, z = new Map(); let nG = 0; L.forEach((it) => { const k = it.grande ? 'G' + (nG++) : Math.floor(it.x / ZONA) + ',' + Math.floor(it.y / 4) + ',' + Math.floor(it.z / ZONA); it.zk = k; let q = z.get(k); if (!q) { q = { k, itens: [], esf: null, longe: false, grande: !!it.grande, cort: null }; z.set(k, q); } q.itens.push(it); });
    let n = 0; const foto = (it) => (S.modo === 'impostores' && !it.grande && S.mapa && S.mapa.has(it.chave) ? S.mapa.get(it.chave) : -1), partes = (it, im) => (im < 0 && it.partes ? it.partes : [it]); L.forEach((it) => { n += partes(it, foto(it)).length; }); const P = new Float32Array(n * 72), N = new Int8Array(n * 96), K = new Uint8Array(n * 96), U = new Float32Array(n * 48), I = new Uint32Array(n * 36); let v = 0, i = 0;
    z.forEach((q) => { q.i0 = i; const b = new T.Box3(); q.itens.forEach((it) => { const im = foto(it); it.i0 = i; partes(it, im).forEach((q9) => { escreverCaixa(q9, P, N, K, U, I, v, i, false, im); for (let a = 0; a < 24; a++) b.expandByPoint(S.v.set(P[(v + a) * 3], P[(v + a) * 3 + 1], P[(v + a) * 3 + 2])); v += 24; i += 36; }); it.ni = i - it.i0; }); q.ni = i - q.i0; q.esf = b.getBoundingSphere(new T.Sphere()); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('color', new T.BufferAttribute(K, 4, true)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e7);
    if (!S.malha) {
      const mat = new T.MeshLambertMaterial({ vertexColors: true }); if (S.modo === 'impostores') mat.map = atlas(S.eng.renderer).texture; mat.userData = { semShader293: true, compartilhado: true };
      mat.onBeforeCompile = (sh) => { if (window.Superficie375 && Superficie375.comBrilho) Superficie375.comBrilho(sh); sh.vertexShader = '#undef USE_BATCHING\n' + sh.vertexShader; sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n  if (vMapUv.x >= 0.0) { vec4 tx = texture2D(map, vMapUv); if (tx.a < 0.5) discard; diffuseColor.rgb *= tx.rgb / tx.a; }\n#endif'); }; mat.customProgramCacheKey = () => 'longe375b';
      const m = S.malha = new T.Mesh(g, mat); m.name = 'longe375'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.isBatchedMesh = true; m.raycast = () => { /* clique nas peças */ }; m.visible = false; Object.assign(m.userData, { semPick: true, orcamento373Fora: true, semLod372: true, superficie375: true, semOrcamento: true }); S.eng.scene.add(m);
    } else { S.malha.geometry.dispose(); S.malha.geometry = g; }
    S.malha._multiDrawStarts = new Int32Array(Math.max(1, n)); S.malha._multiDrawCounts = new Int32Array(Math.max(1, n)); S.cRef = 0; S.malha._multiDrawCount = 0; S.zonas = z; est.objetos = L.length; est.zonas = z.size; S.camK = '';
  }

  /* ───────── coleta aos poucos ───────── */
  function coletar(ms) {
    const fs = S.eng._group.children, fim = performance.now() + ms; if (S.i == null) { S.i = 0; S.novos = []; }
    for (; S.i < fs.length; S.i++) { if (performance.now() > fim) return; const g = fs[S.i], u = g.userData; if (!u || u.assadorRaiz || u.superficie375) continue; const it = caixaDe(g); if (it && !it.semSolido) { if (it.fatiar && !it.partes) fatias(it); const e = g.matrixWorld.elements, s = e[12] + e[13] * 3 + e[14] * 7 + e[0] * 11 + e[2] * 13; if (it.s0 == null) it.s0 = s; else if (Math.abs(it.s0 - s) > 1e-4) { CX.delete(g); it.vivo = (it.vivo || 0) + 1; const n = caixaDe(g); if (n) { if (n.fatiar) fatias(n); n.vivo = it.vivo; n.s0 = s; if (n.vivo > 3) continue; S.novos.push(n); } S.mexeu = true; continue; } if (it.vivo > 3) continue; S.novos.push(it); } }
    const L = S.novos; S.i = null; S.tCol = performance.now(); const igual = S.itens && L.length === S.itens.length && !S.mexeu && L.every((x, k) => x === S.itens[k]); S.mexeu = false; if (!igual) { S.itens = L; montarBuffer(); }
  }
  function fotos() {
    if (S.modo !== 'impostores' || !S.itens || performance.now() - (S.tFoto || 0) < 60) return; S.tFoto = performance.now(); if (!S.fila || S.fila.ref !== S.itens) { const c = S.eng.camera3.position, v = new Map(); S.itens.forEach((it) => { if (!v.has(it.chave) && !(S.mapa && S.mapa.has(it.chave))) v.set(it.chave, it); }); S.fila = [...v.values()].sort((a, b) => (a.x - c.x) ** 2 + (a.z - c.z) ** 2 - (b.x - c.x) ** 2 - (b.z - c.z) ** 2); S.fila.ref = S.itens; }
    /* várias fotos por vez, dentro de uma fatia de tempo: com uma por quadro, no desenho por software a fila levava minutos */
    const fim = performance.now() + Math.max(6, qms() * 0.35); let fez = 0;
    while (S.fila.length && (fez === 0 || performance.now() < fim)) {
      const it = S.fila.shift(); if (!it.topo.parent) continue; fez++;
      try { fotografar(S.eng, it); S.trocar = true; } catch (e) { if (S.mapa && S.mapa.get(it.chave) == null) S.mapa.set(it.chave, -1); if (!est.erro) { est.erro = String(e && e.message || e); console.warn('[375ª] impostor', e); } }
    }
    est.fila = S.fila.length;
    if (S.trocar && (!S.fila.length || performance.now() - (S.tTroca || 0) > 1500)) { S.trocar = false; S.tTroca = performance.now(); montarBuffer(); }
  }

  /* ───────── cada quadro ───────── */
  const topoDe = new WeakMap();
  function topo(n) { let t = topoDe.get(n); if (t) return t; t = n; while (t.parent && t.parent !== S.grupo) t = t.parent; if (t.parent) topoDe.set(n, t); return t; }
  /** malha do assado com objetos longe: devolve null (tudo perto), 'fora' (tudo longe) ou uma geometria só com os trechos de perto */
  function recorte(m) {
    const g0 = m.geometry._orig372 || m.geometry, fx = g0.userData && g0.userData.faixas354; if (!fx || !fx.size || !g0.index) return null;
    let per = [], nL = 0; const cob = []; fx.forEach((a, n) => { const t = topo(n), longe = S.setLonge.has(t); for (let i = 0; i + 1 < a.length; i += 2) { cob.push(a[i], a[i + 1]); if (longe) nL++; else per.push([a[i], a[i + 1]]); } });
    if (!nL) return null; if (!per.length) return 'fora'; per.sort((a, b) => a[0] - b[0]); let n = 0; per.forEach((p) => { n += p[1]; });
    const A = g0.index.array, B = new A.constructor(n); let o = 0; per.forEach(([s, c]) => { B.set(A.subarray(s, s + c), o); o += c; });
    const g = new T.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(new T.BufferAttribute(B, 1)); g.boundingSphere = g0.boundingSphere; g.boundingBox = g0.boundingBox; g.userData = { longe375: true }; return g;
  }
  function decidir(E) {
    const p = E.camera3.position, k = Math.round(p.x) + ',' + Math.round(p.y) + ',' + Math.round(p.z) + '|' + S.dist + '|' + (S.eng._as && S.eng._as.celulas ? [...S.eng._as.celulas.values()].reduce((a, c) => a + c.malhas.length, 0) : 0); if (k === S.camK) return; S.camK = k;
    let mudou = false; const D = S.dist; S.zonas.forEach((z) => { if (z.grande) return; const d = Math.hypot(z.esf.center.x - p.x, z.esf.center.y - p.y, z.esf.center.z - p.z) - Math.min(z.esf.radius, ZONA); const L = d > (z.longe ? D - 0.75 : D); if (L !== z.longe) { z.longe = L; mudou = true; S.cRef = 0; } });
    const sig = k.split('|')[2]; if (!mudou && S.setLonge && S.sigA === sig) return; S.sigA = sig;
    S.setLonge = new Set(); S.zonas.forEach((z) => { if (z.longe) z.itens.forEach((it) => S.setLonge.add(it.topo)); }); est.longe = S.setLonge.size;
    S.trocas.forEach((t) => { if (t.g) t.g.dispose(); }); S.trocas = []; S.esconde = [...S.setLonge]; est.celulasParciais = 0;
    if (S.eng._as && S.eng._as.celulas) S.eng._as.celulas.forEach((C) => C.malhas.forEach((m) => { if (window.Instancias379 && Instancias379.cuida(m)) return;   /* [379ª] escolhe cópia por cópia (e deixa de fora as que viraram caixa) */ if (m.isInstancedMesh) { const f = m.userData.inst354 || m.userData.nos354; if (f && f.size && [...f.keys()].every((n) => S.setLonge.has(topo(n)))) S.esconde.push(m); return; } const r = recorte(m); if (r === 'fora') S.esconde.push(m); else if (r) { S.trocas.push({ m, g: r }); est.celulasParciais++; } }));
  }
  const qms = () => Math.min(1500, (window.RenderBudget373 && RenderBudget373.st.frameMs) || 16);   /* quadros lentos (desenho por software): o trabalho de fundo ganha uma fatia maior, senão nunca termina */
  let FR = null, PM = null;
  /* [379ª] QUEM O LIMITE TIROU DO QUADRO APARECE COMO CAIXA, na distância e no tamanho que for. CAUSA (limite de 120 chamadas no mapa de teste): os objetos de mais de 12 m não
     viram caixa pela distância (uma caixa do tamanho de um galpão taparia quem está dentro), e as torres, cortadas pelo limite, sumiam. A caixa só é desenhada com a câmera
     do lado de fora dela, e deixa de ser no quadro em que o objeto volta a caber. */
  function cortados() {
    const st = window.RenderBudget373 && RenderBudget373.st, o = st && st.cortadas ? st.ocultosSet : null; if (o === S.cRef) return; S.cRef = o; const tops = new Set();
    if (o) o.forEach((m) => { const g = m.geometry && (m.geometry._orig372 || m.geometry), f = (g && g.userData && g.userData.faixas354) || m.userData.inst354 || m.userData.nos354; if (f && f.size) f.forEach((v, n) => tops.add(topo(n))); else tops.add(topo(m)); });
    est.cortados = 0; S.zonas.forEach((z) => { let R = null; if (tops.size && !z.longe) z.itens.forEach((it) => { if (!tops.has(it.topo)) return; est.cortados++; R = R || []; const u = R[R.length - 1]; if (u && !it.grande && u[0] + u[1] === it.i0) u[1] += it.ni; else R.push([it.i0, it.ni, it.grande ? it : null]); }); z.cort = R; });
  }
  const dentroDaCaixa = (it, p) => (it.partes || [it]).some((q) => { const e = q.m.elements; return Math.abs(p.x - e[12]) < (Math.abs(e[0]) + Math.abs(e[4]) + Math.abs(e[8])) / 2 + 0.6 && Math.abs(p.y - e[13]) < (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) / 2 + 0.6 && Math.abs(p.z - e[14]) < (Math.abs(e[2]) + Math.abs(e[6]) + Math.abs(e[10])) / 2 + 0.6; });
  function antes(E) {
    decidir(E); if (cfg().caixasNoLimite !== false) cortados(); else if (S.cRef) { S.cRef = null; S.zonas.forEach((z) => { z.cort = null; }); } const cam = E.camera3; cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM); const rd = E._renderDistance ? E._renderDistance() : 1e9, p = cam.position, M = S.malha; let n = 0;
    S.zonas.forEach((z) => { if (!(z.longe || z.cort) || !FR.intersectsSphere(z.esf) || z.esf.center.distanceTo(p) - z.esf.radius > rd) return; if (z.longe) { M._multiDrawStarts[n] = z.i0 * 4; M._multiDrawCounts[n] = z.ni; n++; return; } for (const c of z.cort) { if (c[2] && dentroDaCaixa(c[2], p)) continue; M._multiDrawStarts[n] = c[0] * 4; M._multiDrawCounts[n] = c[1]; n++; } });
    M._multiDrawCount = n; M.visible = n > 0; const V = []; S.esconde.forEach((o) => { if (o.visible) { o.visible = false; V.push(o); } }); const G = []; S.trocas.forEach((t) => { G.push([t.m, t.m.geometry]); t.m.geometry = t.g; }); return { V, G };
  }
  function depois(r) { r.V.forEach((o) => { o.visible = true; }); r.G.forEach(([m, g]) => { m.geometry = g; }); if (S && S.malha) S.malha.visible = false; }
  function soltar() { if (!S) return; try { if (S.malha) { if (S.malha.parent) S.malha.parent.remove(S.malha); S.malha.geometry.dispose(); S.malha.material.dispose(); } if (S.rt) S.rt.dispose(); S.trocas.forEach((t) => t.g && t.g.dispose()); } catch (e) { /* ignora */ } S = null; Object.assign(est, { objetos: 0, longe: 0, zonas: 0, modelos: 0, celulasParciais: 0 }); }
  function preparar(E) {
    T = E.THREE || window.THREE; const c = cfgEf(), sup = window.Superficie375 && Superficie375.cfg().modo !== 'padrao'; const cel = window.CelulaUnica378 && CelulaUnica378.ativa(E);   /* [379ª] a célula única cuida do que está longe (ver escolher() em js/celula-unica-378.js) */ if (!T || !ativo() || sup || cel || E.mode === 'wireframe') { if (S) soltar(); return false; }
    if (S && (S.eng !== E || S.grupo !== E._group || S.modo !== c.modo)) soltar();
    if (!S) { FR = new T.Frustum(); PM = new T.Matrix4(); S = { eng: E, grupo: E._group, modo: c.modo, dist: c.dist, v: new T.Vector3(), trocas: [], esconde: [], tCol: 0, camK: '' }; } S.dist = c.dist; return true;
  }
  function instalar() {
    const V = window.View3D, E = V && V._engine, R = E && E.renderer; if (!R || !R.__rb373 || R.__longe375) return; R.__longe375 = true; const r0 = R.render; let dentro = false;
    R.render = function (scene, camera) {
      const Ev = window.View3D && View3D._engine; if (dentro || !Ev || scene !== Ev.scene || camera !== Ev.camera3 || scene.overrideMaterial) return r0.apply(this, arguments);
      let r = null; dentro = true; try { if (preparar(Ev) && Ev._group) { if (S.i != null || performance.now() - S.tCol > 1200) coletar(Math.max(S.itens ? 3 : 10, qms() * 0.2)); if (S.modo === 'impostores' && !S.tm) { const S0 = S; S.tm = setTimeout(() => { S0.tm = 0; if (S === S0 && Ev._ready) { try { fotos(); } catch (e) { /* ignora */ } } }, 0); } if (S && S.malha) r = antes(Ev); } } catch (e) { if (!est.erro) { est.erro = String(e && e.message || e); console.warn('[375ª] longe', e); } } finally { dentro = false; }
      try { return r0.apply(this, arguments); } finally { if (r) depois(r); }
    };
  }
  setInterval(() => { try { instalar(); const V = window.View3D; if (S && (!V || V._engine !== S.eng)) soltar(); } catch (e) { /* ignora */ } }, 400);
  window.Longe375 = { cfg, est, ativo, limite379, _fatias: fatias, distAuto: () => autoD, ehEstrutura: (tipo) => ESTRUTURA.test(String(tipo || '')), ehObjeto, escreverCaixa, malhaCompleta: () => cfg().modo === 'desligado', estado: () => S, soltar };

  /* ═════════ PRIORIDADE ═════════ */
  const PRI = {
    fluidez: { nome: '🏃 Fluidez', d: 'O quadro nunca espera: objetos podem surgir na tela do nada, até perto da câmera.', proteger: 0, set: { montagemOrcamento3D: 4, montagemOrcamentoMax3D: 12, montagemAoEntrar3D: 'lotes', montagemMapaMuda3D: 'lotes', hlodOrcamento3D: 2, precargaTrocas290: 4, precargaRaio290: 12 } },
    equilibrada: { nome: '⚖️ Equilibrada (padrão)', d: 'Monta aos poucos; o que está a até 6 m da câmera tem preferência.', proteger: 6, set: { montagemOrcamento3D: 8, montagemOrcamentoMax3D: 40, montagemAoEntrar3D: 'lotes', montagemMapaMuda3D: 'lotes', hlodOrcamento3D: 4, precargaTrocas290: 8, precargaRaio290: 24 } },
    coerencia: { nome: '🧭 Coerência', d: 'O que está perto (15 m) nunca aparece do nada: é montado antes e nunca é cortado antes do que está longe. Só o distante vai surgindo. O quadro pode demorar mais.', proteger: 15, set: { montagemOrcamento3D: 16, montagemOrcamentoMax3D: 90, montagemAoEntrar3D: 'lotes', montagemMapaMuda3D: 'raio', hlodOrcamento3D: 8, precargaTrocas290: 24, precargaRaio290: 48 } },
  };
  const pri = () => (PRI[C0().prioridade375] ? C0().prioridade375 : 'equilibrada');
  window.Prioridade375 = { PRI, atual: pri, protegerM: () => PRI[pri()].proteger, async aplicar(id) { if (!PRI[id]) return; await MapConfig.set(Object.assign({ prioridade375: id }, PRI[id].set)); } };

  /* ═════════ PERFIL GRÁFICO ═════════ */
  const software = () => { try { const p = window.RenderBudget373 && RenderBudget373.placa(); return !!(p && p.software) || !!(window.App374 && App374.software && App374.software()) || !!(window.CelulaUnica378 && CelulaUnica378.porSoftware(window.View3D && View3D._engine)); } catch (e) { return false; } };   /* [379ª] a última pergunta responde mesmo sem o Ver em 3D ter sido aberto: antes disso, o perfil automático escolhia "Equilibrado" num computador sem placa de vídeo */
  const PERF = {
    alto: { nome: '✨ Alto', d: 'Material de cada objeto, sombras, malhas completas de perto.', pri: 'coerencia', set: { ritmo375: { scripts: 0, info: 250, filtro: '4' }, shadersCenario: 'completo', sombras3D: 'media', antialiasing3D: true, superficie375: { modo: 'padrao' }, longe375: { modo: 'auto', dist: 60 }, raioDist377: 0, renderDistance: 150, cameraZFar: 300 } },
    equilibrado: { nome: '⚖️ Equilibrado', d: 'Lambert, sem sombras, impostores a partir de 40 m.', pri: 'equilibrada', set: { ritmo375: { scripts: 0, info: 250, filtro: '2' }, shadersCenario: 'simples', sombras3D: 'desligadas', antialiasing3D: true, superficie375: { modo: 'padrao' }, longe375: { modo: 'impostores', dist: 40 }, raioDist377: 50, renderDistance: 100, cameraZFar: 150 } },
    compat: { nome: '🧱 Compatibilidade (sem placa de vídeo)', d: 'Célula única (as malhas paradas juntas, com níveis de detalhe e sem desenhar o que está escondido), sem sombras, luminárias só na cor, scripts 10 vezes por segundo, mira até 15 m, Fim em 60 m.', pri: 'fluidez', set: { ritmo375: { scripts: 10, info: 500, filtro: 'rapido' }, shadersCenario: 'simples', sombras3D: 'desligadas', antialiasing3D: false, superficie375: { modo: 'padrao' }, celula378: { modo: 'ligada' }, longe375: { modo: 'auto', dist: 20 }, raioDist377: 15, modoLuminarias3D: 'leve', renderDistance: 60, cameraZFar: 60 } },
  };
  /* [379ª] quem aplicou este perfil antes ficou com "Somente cores" + caixas, que hoje perde da célula única (no mapa de trabalho grande, 20 contra 34 quadros por segundo no navegador sem placa de
     vídeo): o perfil passa para a combinação nova uma vez, só se essas opções ainda estiverem como ele as deixou */
  (function perfilNovo(n) {
    const M = window.MapConfig, c = M && M._cache, a = c && c.perfilGrafico375; if (!c || !window.CelulaUnica378) { if (n < 60) setTimeout(() => perfilNovo(n + 1), 500); return; } const s = c.superficie375, l = c.longe375;
    if (!a || a.real !== 'compat' || a.receita === 2 || !s || s.modo !== 'cores' || s.chamada !== 'juntas' || !l || l.modo !== 'caixas' || l.dist !== 20) return; const antes = Object.assign({}, a.antes); if (!('celula378' in antes)) antes.celula378 = c.celula378 === undefined ? null : c.celula378;
    M.set({ superficie375: { modo: 'padrao' }, celula378: Object.assign({}, c.celula378, { modo: 'ligada' }), longe375: Object.assign({}, l, { modo: 'auto' }), perfilGrafico375: Object.assign({}, a, { receita: 2, antes }) });
  })(0);
  window.PerfilGrafico375 = { PERF, software, atual: () => (C0().perfilGrafico375 || {}).id || 'nenhum',
    async aplicar(id) {
      const real = id === 'auto' ? (software() ? 'compat' : 'equilibrado') : id, p = PERF[real]; if (!p) return null; const a = C0().perfilGrafico375, set = Object.assign({}, PRI[p.pri].set, { prioridade375: p.pri }, p.set), antes = (a && a.antes) || {}; if (set.celula378) set.celula378 = Object.assign({}, C0().celula378, set.celula378);
      Object.keys(set).forEach((k) => { if (!(k in antes)) antes[k] = C0()[k] === undefined ? null : C0()[k]; });
      await MapConfig.set(Object.assign({}, set, { perfilGrafico375: { id, real, antes, receita: 2 } })); return real;
    },
    async voltar() { const a = C0().perfilGrafico375; if (!a || !a.antes) return false; await MapConfig.set(Object.assign({}, a.antes, { perfilGrafico375: { id: 'nenhum' } })); return true; } };
})();
