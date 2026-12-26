/* ============================================================================================================================================
 * js/otimizacao-hibrida-350.js — [350ª rodada] OTIMIZAÇÃO HÍBRIDA DE OBJETOS (gabinetes, monitores, teclados, mouses, impressoras)
 * (window.GraphicsOptimizationConfig, window.AssetOptimizationCache, window.RoomBatchController, window.OtimizacaoHibrida350)
 *
 * Pedido literal (arquivo "prompt-IA otimização de objetos.txt"): GraphicsOptimizationConfig com simplifiedObjectTypes, simplificationMode
 * ('auto_mesh' | 'impostor_box'), reductionRatio, enableBufferCompaction e promoteOnInteract; AssetOptimizationCache (SimplifyModifier +
 * "assar" as 6 faces numa textura); RoomBatchController (um InstancedMesh por sala, compactação pelo .count, visualIndexToLogicalId,
 * promote/demote); padrão gabinete, monitor, teclado, mouse, impressora; "clicar num objeto simplificado o torna detalhado". E: "Controle de
 * LOD: barra, SimplifyModifier até uma caixa de 6 faces, textura impostora; acessível pelas propriedades do objeto e pela janela da galeria."
 *
 * Causa: cada PC detalhado tem ~1.000 malhas (≈ 740 chamadas de desenho com o interior; ≈ 430 só por fora). 16 PCs de laboratório = 11.859
 * chamadas. Monitores, teclados e mouses somam mais. Longe, nada disso aparece na tela.
 *
 * O que faz:
 *   • Cada objeto de um tipo simplificado é DETALHADO perto da câmera (até "promover a", padrão 3 m) e SIMPLIFICADO longe:
 *       – impostor_box: uma caixa de 6 faces do tamanho do objeto, com as 6 vistas dele "assadas" numa textura (atlas 4×2) — uma vez por
 *         modelo (mesmo tipo, modelo de gabinete e medidas = mesma textura; AssetOptimizationCache);
 *       – auto_mesh: as malhas do objeto fundidas numa só, com as cores dos materiais nos vértices e a geometria reduzida por agrupamento de
 *         vértices (reductionRatio 0 = igual, 1 = só a caixa) — o SimplifyModifier do three.js não vem nesta versão sem módulos; o
 *         agrupamento de vértices faz o mesmo papel, sem depender de arquivo externo.
 *   • RoomBatchController: as caixas do mesmo modelo numa mesma "sala" (célula de 12 m × andar) viram UM InstancedMesh (1 chamada de desenho).
 *     Promover um objeto tira a instância dele e compacta (a última vai para o buraco; .count diminui; visualIndexToLogicalId acompanha).
 *   • Clique (ou E/mira) num objeto simplificado o promove (fica detalhado enquanto a câmera estiver a até 3× a distância de promoção).
 *   • O objeto detalhado continua existindo (scripts, telas, LEDs, cliques pela caixa orientada); só deixa de ser desenhado enquanto simplificado.
 * Configurações 3D › "🧊 Otimização híbrida e LOD" (abre a janela do controle de LOD; também nas propriedades do objeto e na galeria).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.OtimizacaoHibrida350) return;
  const PADRAO = {
    ativo: true,
    simplifiedObjectTypes: ['gabinete', 'monitor', 'teclado', 'mouse', 'impressora'],
    simplificationMode: 'impostor_box',
    reductionRatio: 0.85,
    enableBufferCompaction: true,
    promoteOnInteract: true,
    promoverM: 3,
    porTipo: {},          // tipo do objeto → 'impostor_box' | 'auto_mesh' | 'detalhado' (vence o modo geral)
  };
  /* grupos de tipos (o mesmo nome do pedido cobre todos os modelos daquele grupo) */
  const GRUPO = [
    ['gabinete', /^(pc_(gabinete|escritorio|casa|casa_preto|antigo|laboratorio|mini)|gabinete\d*|workstation|servidor_torre|pc)$/],
    ['monitor', /^(pc_monitor|monitor\w*|monitor-crt\w*|crt\w*)$/],
    ['teclado', /^(pc_teclado|teclado\w*)$/],
    ['mouse', /^(pc_mouse|mouse\w*)$/],
    ['impressora', /^(impressora(?!3d)\w*|multifuncional\w*)$/],
  ];
  /* [352ª] "No título 'Nível de detalhe dos objetos (LOD)' deve ser possível colocar outros objetos" — tipos a mais (cada um é o próprio grupo) */
  /* [353ª] Modo leve: "todos os tipos" — qualquer objeto que não seja estrutura (piso, parede, viga, pilar, telhado, escada, rampa, terreno,
     vias…), nem coisa que anda ou acende, entra no nível de detalhe (cada tipo é o próprio grupo) */
  const ESTRUTURA353 = /^(piso|parede|viga|pilar|telha|telhado|laje|escada|rampa|terreno|relevo|via|rua|calcada|ferrovia|trilho|canteiro|guarda-corpo|abobada|cupula|cobertura|forro|pingadeira|emenda-calha|texto3d|predio|edificio|arranha|lattice|luz|luminaria|lampada|camera|cftv|robo|carro|onibus|pedestre|humanoide|elevador|porta|janela|fusao|imagem|arvore|planta|grama|agua|lago|rio|ponte|tunel|muro|cerca|portao|tela-projecao|projetor|controle-projetor|pilha)/;
  const grupoDe = (tipo) => { const t = String(tipo || ''); for (const [g, re] of GRUPO) if (re.test(t)) return g; const cb = cfgBruta(), ex = cb.tiposExtras352; if (Array.isArray(ex) && ex.indexOf(t) >= 0) return t; if (cb.todosTipos353 && t && !ESTRUTURA353.test(t) && window.ObjDet && ObjDet.REG && ObjDet.REG[t]) return t; return null; };
  const cfgBruta = () => ((window.MapConfig && MapConfig._cache) || {}).otimHibrida350 || {};
  const GOC = window.GraphicsOptimizationConfig = {
    get() { return Object.assign({}, PADRAO, cfgBruta(), { porTipo: Object.assign({}, PADRAO.porTipo, cfgBruta().porTipo || {}) }); },
    async set(patch) { const n = Object.assign({}, cfgBruta(), patch || {}); if (patch && patch.porTipo) n.porTipo = Object.assign({}, cfgBruta().porTipo || {}, patch.porTipo); try { await MapConfig.set({ otimHibrida350: n }); } catch (e) { /* ignora */ } C.reiniciar(); },
    modoDe(obj) { const c = this.get(), g = grupoDe(obj && obj.tipo); if (!c.ativo || !g || (c.simplifiedObjectTypes.indexOf(g) < 0 && !c.todosTipos353)) return 'detalhado'; return c.porTipo[obj.tipo] || c.porTipo[g] || c.simplificationMode; },
    grupoDe, PADRAO,
  };

  /* ─────────────── AssetOptimizationCache: textura das 6 faces e malha reduzida, uma vez por modelo ─────────────── */
  const ACache = window.AssetOptimizationCache = {
    itens: new Map(),
    chave(obj, modo, caixa) {
      const pc = obj.pc || {}, gab = (pc.pecas && pc.pecas.gabinete) || pc.gabinete || '';
      return [modo, obj.tipo, gab, obj.modelo || '', obj.cor || '', caixa.x.toFixed(3), caixa.y.toFixed(3), caixa.z.toFixed(3), modo === 'auto_mesh' ? GOC.get().reductionRatio.toFixed(2) : ''].join('|');
    },
    /* caixa do grupo no espaço dele (sem a rotação/posição): tamanho e centro */
    caixaLocal(T, g) {
      g.updateMatrixWorld(true);
      const inv = new T.Matrix4().copy(g.matrixWorld).invert(), m4 = new T.Matrix4(), b = new T.Box3(), tot = new T.Box3();
      g.traverse((m) => { if (!m.isMesh || !m.geometry || m.userData._int350) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); m4.multiplyMatrices(inv, m.matrixWorld); b.copy(m.geometry.boundingBox).applyMatrix4(m4); tot.union(b); });
      if (tot.isEmpty()) return null;
      const t = new T.Vector3(), c = new T.Vector3(); tot.getSize(t); tot.getCenter(c);
      return { tam: new T.Vector3(Math.max(t.x, 0.01), Math.max(t.y, 0.01), Math.max(t.z, 0.01)), centro: c };
    },
    /* impostor: renderiza o grupo de 6 lados (câmera ortográfica) num atlas 4×2 e devolve { geo, mat } */
    assar(eng, g, cx, opc) {   /* [375ª C] opc.vazado: fundo transparente (árvores e grades não viram um bloco cheio) */
      /* [375ª C] opc.copia: a foto usa uma CÓPIA leve (mesmas geometrias). Tirar o original da cena e devolver fazia o assado entender que a peça saiu — e os objetos de perto sumiam */
      if (opc && opc.copia) {
        const T0 = eng.THREE, orig = g, raiz = new T0.Group(), inv = new T0.Matrix4(); orig.updateMatrixWorld(true); inv.copy(orig.matrixWorld).invert(); raiz.scale.copy(orig.scale);
        orig.traverse((m) => { if (!m.isMesh || !m.geometry || !m.material) return; const oculto = opc.oculto || ((n) => n.visible === false); for (let n = m; n && n !== orig; n = n.parent) if (oculto(n)) return;
          let c; if (m.isInstancedMesh) { c = new T0.InstancedMesh(m.geometry, m.material, m.count); c.instanceMatrix = m.instanceMatrix; if (m.instanceColor) c.instanceColor = m.instanceColor; } else c = new T0.Mesh(m.geometry, m.material);
          c.matrixAutoUpdate = false; c.matrix.multiplyMatrices(inv, m.matrixWorld); c.frustumCulled = false; raiz.add(c); });
        g = raiz;
      }
      const T = eng.THREE, R = eng.renderer, TL = 128, rt = new T.WebGLRenderTarget(TL * 4, TL * 2, { depthBuffer: true });
      rt.texture.generateMipmaps = true; rt.texture.minFilter = T.LinearMipmapLinearFilter; rt.texture.anisotropy = 2;
      const cena = new T.Scene(); cena.add(new T.AmbientLight(0xffffff, 2.2)); const sol = new T.DirectionalLight(0xffffff, 0.9); sol.position.set(0.4, 1, 0.6); cena.add(sol);
      const pai = g.parent, p0 = g.position.clone(), r0 = g.rotation.clone(), v0 = g.visible, m0 = g.matrixAutoUpdate;
      const s = cx.tam, c = cx.centro, h = new T.Vector3(s.x / 2, s.y / 2, s.z / 2);
      const trocados = [];
      const prev = { rt: R.getRenderTarget(), cor: R.getClearColor(new T.Color()), alfa: R.getClearAlpha(), auto: R.autoClear, sc: R.getScissorTest(), sh: R.shadowMap.autoUpdate };
      try {
        if (pai) pai.remove(g); cena.add(g); g.matrixAutoUpdate = true; g.visible = true; g.position.set(-c.x, -c.y, -c.z); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
        /* [352ª] limitação da 351ª "objetos escuros ficam escuros também no nível Caixa": assa a COR PRÓPRIA de cada peça (albedo: cor e textura
           do material, sem luz) — a caixa depois recebe a luz da cena como o modelo original (antes a luz entrava duas vezes: no assado e na cena) */
        g.traverse((m) => { if (!m.isMesh || !m.material) return; const um = (k) => { const B = new T.MeshBasicMaterial({ color: k.color ? k.color.clone() : 0xffffff, map: k.map || null, vertexColors: !!k.vertexColors, transparent: !!k.transparent, opacity: k.opacity != null ? k.opacity : 1, side: k.side, alphaTest: k.alphaTest || 0 });
            if (k.emissive && (k.emissive.r + k.emissive.g + k.emissive.b) > 0.3) B.color.copy(k.emissive).multiplyScalar(Math.max(0.6, k.emissiveIntensity || 1)); return B; };
          trocados.push([m, m.material]); m.material = Array.isArray(m.material) ? m.material.map(um) : um(m.material); });
        R.setRenderTarget(rt); R.setClearColor(0x6b7280, opc && opc.vazado ? 0 : 1); R.autoClear = false; R.shadowMap.autoUpdate = false; rt.viewport.set(0, 0, TL * 4, TL * 2); rt.scissorTest = false; R.setRenderTarget(rt); R.clear(true, true, true); rt.scissorTest = true;
        /* ordem das faces da BoxGeometry: +x, -x, +y, -y, +z, -z */
        /* [375ª M] no nível Caixa do monitor a coluna e o pé sumiam da foto: a caixa é fina (só a tela) e a câmera cortava tudo o que passava da frente e de
           trás dela. A foto agora alcança o objeto inteiro (fol = quanto ele passa da caixa); o enquadramento é o mesmo. */
        const bo = new T.Box3().setFromObject(g), fol = bo.isEmpty() ? 0 : Math.max(0, bo.max.x - h.x, -h.x - bo.min.x, bo.max.y - h.y, -h.y - bo.min.y, bo.max.z - h.z, -h.z - bo.min.z);
        const F = [[[1, 0, 0], [0, 1, 0], s.z, s.y, h.x], [[-1, 0, 0], [0, 1, 0], s.z, s.y, h.x], [[0, 1, 0], [0, 0, -1], s.x, s.z, h.y], [[0, -1, 0], [0, 0, 1], s.x, s.z, h.y], [[0, 0, 1], [0, 1, 0], s.x, s.y, h.z], [[0, 0, -1], [0, 1, 0], s.x, s.y, h.z]];
        F.forEach(([d, up, w, hh, prof], i) => {
          const cam = new T.OrthographicCamera(-w / 2, w / 2, hh / 2, -hh / 2, 0.001, (prof + fol) * 2 + 0.02);
          cam.position.set(d[0] * (prof + fol + 0.01), d[1] * (prof + fol + 0.01), d[2] * (prof + fol + 0.01)); cam.up.set(up[0], up[1], up[2]); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
          const x = (i % 4) * TL, y = Math.floor(i / 4) * TL; rt.viewport.set(x, y, TL, TL); rt.scissor.set(x, y, TL, TL); R.setRenderTarget(rt); R.render(cena, cam);
          /* [375ª F] "a face norte ok e com a face sul diferente": o recorte de cada foto era pedido ao renderizador (setViewport), que multiplica a posição
             pela resolução da janela (pixelRatio ≠ 1: tela com escala do Windows, resolução dinâmica). As fotos caíam em cima umas das outras e as faces da
             2ª fileira do atlas (norte e sul) saíam trocadas. O recorte agora é o da própria textura, sempre em pixels dela. */
        });
      } finally {
        trocados.forEach(([m, mt]) => { const tmp = m.material; m.material = mt; (Array.isArray(tmp) ? tmp : [tmp]).forEach((x) => { try { x.dispose(); } catch (e) { /* ignora */ } }); });
        cena.remove(g); if (pai) pai.add(g); g.position.copy(p0); g.rotation.copy(r0); g.visible = v0; g.matrixAutoUpdate = m0; g.updateMatrixWorld(true);
        R.setScissorTest(prev.sc); R.setRenderTarget(prev.rt); R.setClearColor(prev.cor, prev.alfa); R.autoClear = prev.auto; R.shadowMap.autoUpdate = prev.sh;
        const sz = R.getSize(new T.Vector2()); R.setViewport(0, 0, sz.x, sz.y); R.setScissor(0, 0, sz.x, sz.y);
      }
      const geo = new T.BoxGeometry(1, 1, 1), uv = geo.attributes.uv;
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, ((f % 4) + uv.getX(i)) / 4, (Math.floor(f / 4) + uv.getY(i)) / 2); }
      uv.needsUpdate = true;
      rt.viewport.set(0, 0, TL * 4, TL * 2); rt.scissorTest = false;
      const mat = new T.MeshLambertMaterial({ map: rt.texture, alphaTest: opc && opc.vazado ? 0.45 : 0 }); mat.userData.oh350 = true;   /* vãos (treliça, grade) ficam vazados, não cinza */
      return { geo, mat, rt, tam: s.clone(), centro: c.clone() };
    },
    /* auto_mesh: funde as malhas (cor do material nos vértices) e reduz por agrupamento de vértices */
    reduzir(eng, g, cx, razao) {
      const T = eng.THREE; g.updateMatrixWorld(true);
      const inv = new T.Matrix4().copy(g.matrixWorld).invert(), m4 = new T.Matrix4(), p = new T.Vector3(), pos = [], cor = [];
      const passo = Math.max(cx.tam.x, cx.tam.y, cx.tam.z) * Math.max(0, Math.min(1, razao)) * 0.12;
      const q = (v) => (passo > 0 ? Math.round(v / passo) * passo : v);
      g.traverse((m) => {
        if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || m.userData._int350) return;
        const mat = Array.isArray(m.material) ? m.material[0] : m.material; const c = (mat && mat.color) ? mat.color : new T.Color(0x888888);
        m4.multiplyMatrices(inv, m.matrixWorld); const ge = m.geometry, P = ge.attributes.position, I = ge.index;
        const n = I ? I.count : P.count;
        for (let t = 0; t + 2 < n; t += 3) {
          const tri = [];
          for (let k = 0; k < 3; k++) { const vi = I ? I.getX(t + k) : t + k; p.fromBufferAttribute(P, vi).applyMatrix4(m4); tri.push(q(p.x), q(p.y), q(p.z)); }
          if ((tri[0] === tri[3] && tri[1] === tri[4] && tri[2] === tri[5]) || (tri[0] === tri[6] && tri[1] === tri[7] && tri[2] === tri[8]) || (tri[3] === tri[6] && tri[4] === tri[7] && tri[5] === tri[8])) continue;
          pos.push(...tri); for (let k = 0; k < 3; k++) cor.push(c.r, c.g, c.b);
        }
      });
      if (!pos.length) return null;
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); geo.computeVertexNormals();
      geo.translate(-cx.centro.x, -cx.centro.y, -cx.centro.z); geo.scale(1 / cx.tam.x, 1 / cx.tam.y, 1 / cx.tam.z);   /* mesma convenção da caixa unitária: a instância aplica tamanho e centro */
      const mat = new T.MeshLambertMaterial({ vertexColors: true }); mat.userData.oh350 = true;
      return { geo, mat, tam: cx.tam.clone(), centro: cx.centro.clone(), tris: pos.length / 9 };
    },
    obter(eng, obj, g, modo) {
      const T = eng.THREE, cx = this.caixaLocal(T, g); if (!cx) return null;
      const k = this.chave(obj, modo, cx.tam); let it = this.itens.get(k);
      if (!it) { it = modo === 'auto_mesh' ? this.reduzir(eng, g, cx, GOC.get().reductionRatio) : this.assar(eng, g, cx, { vazado: true }); if (!it) return null; it.chave = k; it.modo = modo; this.itens.set(k, it); }
      return { it, cx };
    },
    limpar() { this.itens.forEach((it) => { try { it.geo.dispose(); it.mat.dispose(); if (it.rt) it.rt.dispose(); } catch (e) { /* ignora */ } }); this.itens.clear(); },
  };

  /* ─────────────── RoomBatchController: um InstancedMesh por modelo e sala, com compactação ─────────────── */
  const SALA = 12, CAP0 = 16;
  const RB = window.RoomBatchController = {
    lotes: new Map(),     // chaveModelo + '#' + sala → { im, ids:[] (visualIndexToLogicalId), idx: Map(id → índice) }
    salaDe(obj, x, z) { return Math.floor(x / SALA) + ':' + Math.floor(z / SALA) + ':' + (+obj.piso || 0); },
    lote(eng, it, sala) {
      const k = it.chave + '#' + sala; let L = this.lotes.get(k); if (L) return L;
      const T = eng.THREE, im = new T.InstancedMesh(it.geo, it.mat, CAP0); im.count = 0; im.frustumCulled = true; im.userData.oh350 = true; im.name = 'OH350 ' + it.modo;
      L = { k, im, ids: [], idx: new Map(), cap: CAP0, it }; eng._group.add(im); this.lotes.set(k, L); return L;
    },
    crescer(eng, L) {
      const T = eng.THREE, cap = L.cap * 2, im = new T.InstancedMesh(L.it.geo, L.it.mat, cap); im.frustumCulled = true; im.userData.oh350 = true; im.name = L.im.name;
      for (let i = 0; i < L.im.count; i++) { const m = new T.Matrix4(); L.im.getMatrixAt(i, m); im.setMatrixAt(i, m); }
      im.count = L.im.count; eng._group.remove(L.im); L.im.dispose(); eng._group.add(im); L.im = im; L.cap = cap;
    },
    /* demote: entra no lote (instância visível) */
    pôr(eng, L, id, mtx) {
      if (L.idx.has(id)) { L.im.setMatrixAt(L.idx.get(id), mtx); L.im.instanceMatrix.needsUpdate = true; return; }
      if (L.im.count >= L.cap) this.crescer(eng, L);
      const i = L.im.count; L.im.setMatrixAt(i, mtx); L.im.count = i + 1; L.ids[i] = id; L.idx.set(id, i); L.im.instanceMatrix.needsUpdate = true; L.im.computeBoundingSphere();
    },
    /* promote: sai do lote; enableBufferCompaction = a última instância vai para o buraco e o .count diminui */
    tirar(L, id) {
      if (!L.idx.has(id)) return; const i = L.idx.get(id), ult = L.im.count - 1;
      if (GOC.get().enableBufferCompaction !== false) {
        if (i !== ult) { const m = new window.THREE_OH350.Matrix4(); L.im.getMatrixAt(ult, m); L.im.setMatrixAt(i, m); const idU = L.ids[ult]; L.ids[i] = idU; L.idx.set(idU, i); }
        L.ids.length = ult; L.im.count = ult;
      } else { const z = new window.THREE_OH350.Matrix4().makeScale(0, 0, 0); L.im.setMatrixAt(i, z); }
      L.idx.delete(id); L.im.instanceMatrix.needsUpdate = true;
    },
    visualIndexToLogicalId(L, i) { return L.ids[i]; },
    limpar(eng) { this.lotes.forEach((L) => { try { (eng && eng._group ? eng._group : L.im.parent) && L.im.parent && L.im.parent.remove(L.im); L.im.dispose(); } catch (e) { /* ignora */ } }); this.lotes.clear(); },
    contagem() { let inst = 0; this.lotes.forEach((L) => { inst += L.im.count; }); return { lotes: this.lotes.size, instancias: inst }; },
  };

  /* ─────────────── controle: promote/demote por distância e por interação ─────────────── */
  const C = window.OtimizacaoHibrida350 = {
    reg: new Map(),       // id do objeto → { obj, g, modo, L, it, cx, detalhado, fixoAte }
    eng: null, n: 0, ultScan: 0,
    reiniciar() { const e = this.eng; this.reg.forEach((r) => { try { if (r.g) { r.g.visible = true; delete r.g.userData.oh350Fora; } } catch (er) { /* ignora */ } }); this.reg.clear(); RB.limpar(e); ACache.limpar(); this.ultScan = 0; },
    escanear(eng) {
      const vistos = new Set();
      (eng._group ? eng._group.children : []).forEach((g) => {
        const pk = g.userData && g.userData.pick, o = pk && pk.type === 'object' ? pk.ref : null; if (!o || g.userData.oh350) return;
        if (GOC.modoDe(o) === 'detalhado') return;
        let n = 0; g.traverse((m) => { if (m.isMesh) n++; }); if (n < 3) return;   /* objeto de 1–2 malhas não ganha nada */
        vistos.add(o.id); const r = this.reg.get(o.id);
        if (!r || r.g !== g) { if (r) this.soltar(r); this.reg.set(o.id, { obj: o, g, modo: GOC.modoDe(o), L: null, detalhado: true, fixoAte: 0 }); }
      });
      this.reg.forEach((r, id) => { if (!vistos.has(id) || !r.g.parent) { this.soltar(r); this.reg.delete(id); } });
    },
    soltar(r) { if (r.L) RB.tirar(r.L, r.obj.id); r.L = null; if (r.g) { r.g.visible = true; delete r.g.userData.oh350Fora; } r.detalhado = true; },
    promover(id, seg) { const r = this.reg.get(id); if (!r) return false; r.fixoAte = performance.now() + (seg || 20) * 1000; if (!r.detalhado) { if (r.L) RB.tirar(r.L, id); r.g.visible = true; delete r.g.userData.oh350Fora; r.detalhado = true; } return true; },
    rebaixar(eng, r) {
      if (!r.it) { const o = ACache.obter(eng, r.obj, r.g, r.modo); if (!o) return false; r.it = o.it; r.cx = o.cx; }
      const T = eng.THREE, g = r.g; g.updateMatrixWorld(true);
      const c = r.it.centro, s = r.it.tam, mtx = new T.Matrix4().compose(new T.Vector3(), new T.Quaternion(), new T.Vector3(s.x, s.y, s.z));
      mtx.premultiply(new T.Matrix4().makeTranslation(c.x, c.y, c.z)).premultiply(g.matrixWorld);
      if (eng._group.matrixWorld) mtx.premultiply(new T.Matrix4().copy(eng._group.matrixWorld).invert());
      const L = RB.lote(eng, r.it, RB.salaDe(r.obj, r.obj.x, r.obj.y)); RB.pôr(eng, L, r.obj.id, mtx); r.L = L;
      g.visible = false; g.userData.oh350Fora = true; r.detalhado = false; return true;
    },
    passo() {
      const V = window.View3D, eng = V && V._engine;
      if (!eng || !eng._ready || !eng._group || !V._camera || !V._container || !V._container.isConnected) { if (this.reg.size || this.eng) { this.reiniciar(); this.eng = null; this.grupo = null; } return; }   /* fora do 3D: solta tudo (não segura a cena antiga na memória) */
      window.THREE_OH350 = eng.THREE;
      if (this.eng !== eng || this.grupo !== eng._group) { this.reiniciar(); this.eng = eng; this.grupo = eng._group; }
      else { let solto = false; RB.lotes.forEach((L) => { if (L.im.parent !== eng._group) solto = true; }); if (solto) this.reiniciar(); }   /* cena refeita (sair e voltar ao 3D): os lotes e as texturas assadas foram liberados junto */
      const cfg = GOC.get(); if (!cfg.ativo) { if (this.reg.size) this.reiniciar(); return; }
      /* [351ª] os tipos simplificados agora NASCEM leves (js/lod-objetos-351.js: montagem pelo nível de cada tipo) — esta troca depois de montar
         detalhado (que deixava abrir o 3D lento e desenhando aos poucos) fica desligada */
      if (window.LOD351) { if (this.reg.size) this.reiniciar(); return; }
      const agora = performance.now(); if (agora - this.ultScan > 1500) { this.ultScan = agora; this.escanear(eng); }
      const c = V._camera, d0 = Math.max(0.5, +cfg.promoverM || 3); let assou = 0;
      this.reg.forEach((r) => {
        const dx = r.obj.x - c.x, dz = r.obj.y - c.z, dy = ((+r.obj.elevacao || 0) + 0.3) - c.y, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const fixo = agora < r.fixoAte && d < d0 * 3;
        if (r.detalhado) { if (d > d0 + 0.5 && !fixo && assou < 2 && !r.falhou) { try { const n0 = ACache.itens.size; if (!this.rebaixar(eng, r)) r.falhou = 'sem caixa'; if (ACache.itens.size > n0) assou++; } catch (e) { r.falhou = String(e && e.message || e); console.warn('[350ª] otimização híbrida: ' + (r.obj.nome || r.obj.id) + ' fica detalhado —', e); } } }
        else if (d < d0) this.promover(r.obj.id, 0.01);
        else if (!r.g.parent) this.soltar(r);
        else if (r.g.visible) r.g.visible = false;   /* outro sistema reacendeu o detalhado: continua simplificado */
      });
    },
    estado() { let det = 0, simp = 0; this.reg.forEach((r) => { if (r.detalhado) det++; else simp++; }); return Object.assign({ gerenciados: this.reg.size, detalhados: det, simplificados: simp, modelos: ACache.itens.size }, RB.contagem()); },
  };
  setInterval(() => { try { C.passo(); } catch (e) { console.warn('[350ª] otimização híbrida', e); } }, 250);

  /* clique / E num objeto simplificado: promove (promoteOnInteract) */
  function aoInteragir() {
    if (!GOC.get().promoteOnInteract) return;
    const V = window.View3D; if (!V || !V._engine || !window.Interacao || !Interacao.mira) return;
    try { const m = Interacao.mira(V, 60); if (m && m.obj) C.promover(m.obj.id, 30); } catch (e) { /* ignora */ }
  }
  document.addEventListener('pointerdown', (e) => { const V = window.View3D, cv = V && V._engine && (V._engine.canvas || (V._engine.renderer && V._engine.renderer.domElement)); if (cv && e.target === cv) setTimeout(aoInteragir, 0); }, true);
  document.addEventListener('keydown', (e) => { if (e.code === 'KeyE') aoInteragir(); }, true);

  /* ─────────────── janela "Controle de LOD" ─────────────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let jan = null;
  function abrirLOD(tipoFoco) {
    if (jan && jan.isConnected) jan.remove();
    const c = GOC.get(); jan = document.createElement('div'); jan.className = 'lod350';
    jan.style.cssText = 'position:fixed;right:16px;top:90px;z-index:10090;width:min(380px,calc(100vw - 32px));background:var(--surface,#151a22);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px system-ui,sans-serif';
    const tipos = ['gabinete', 'monitor', 'teclado', 'mouse', 'impressora'];
    const g = tipoFoco ? grupoDe(tipoFoco) : null, modoT = tipoFoco ? (c.porTipo[tipoFoco] || '') : '';
    const pct = Math.round((c.reductionRatio || 0) * 100);
    jan.innerHTML = '<div class="cab" style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border,#334155);cursor:move"><b style="flex:1">📉 Controle de LOD (detalhe dos objetos)</b><button type="button" data-x style="background:#dc2626;color:#fff;border:0;border-radius:5px;padding:2px 8px;cursor:pointer" title="Fechar">✕</button></div>'
      + '<div style="padding:10px;display:flex;flex-direction:column;gap:8px">'
      + '<label title="Liga a troca automática: perto da câmera o objeto é desenhado com todos os detalhes; longe vira uma caixa de 6 faces com as vistas dele (ou uma malha reduzida), e os iguais da mesma sala viram uma chamada de desenho só."><input type="checkbox" data-k="ativo"' + (c.ativo ? ' checked' : '') + '> Otimização híbrida ligada</label>'
      + '<div><b style="font-size:12px">Tipos simplificados</b><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:3px">' + tipos.map((t) => '<label><input type="checkbox" data-t="' + t + '"' + (c.simplifiedObjectTypes.indexOf(t) >= 0 ? ' checked' : '') + '> ' + t + '</label>').join('') + '</div></div>'
      + '<label title="Caixa impostora: 6 faces com as vistas do objeto numa textura (o mais leve). Malha reduzida: as peças fundidas numa malha só e simplificadas pela barra abaixo.">Modo <select data-k="simplificationMode"><option value="impostor_box"' + (c.simplificationMode === 'impostor_box' ? ' selected' : '') + '>Caixa impostora (6 faces com textura)</option><option value="auto_mesh"' + (c.simplificationMode === 'auto_mesh' ? ' selected' : '') + '>Malha reduzida (agrupamento de vértices)</option></select></label>'
      + '<label title="Só vale no modo Malha reduzida: 0 % = todas as faces; 100 % = quase só a caixa de 6 faces.">Redução da malha: <b data-pv>' + pct + ' %</b><input type="range" min="0" max="100" step="5" value="' + pct + '" data-k="reductionRatio" style="width:100%"></label>'
      + '<label title="Até esta distância da câmera o objeto fica com todos os detalhes.">Detalhado até <input type="number" min="0.5" max="50" step="0.5" value="' + (c.promoverM || 3) + '" data-k="promoverM" style="width:64px"> m</label>'
      + '<label title="Clicar (ou E) num objeto simplificado o deixa detalhado enquanto você estiver por perto."><input type="checkbox" data-k="promoteOnInteract"' + (c.promoteOnInteract ? ' checked' : '') + '> Clique/E deixa detalhado</label>'
      + '<label title="Ao detalhar um objeto, a última instância do lote ocupa o lugar dele e o número de instâncias desenhadas diminui (sem buracos)."><input type="checkbox" data-k="enableBufferCompaction"' + (c.enableBufferCompaction !== false ? ' checked' : '') + '> Compactar o lote (.count)</label>'
      + (tipoFoco ? '<label title="Só para o tipo ' + esc(tipoFoco) + '; vence o modo geral.">Este tipo (' + esc(tipoFoco) + (g ? ', grupo ' + g : ', fora dos grupos') + '): <select data-pt><option value="">(como o geral)</option><option value="impostor_box"' + (modoT === 'impostor_box' ? ' selected' : '') + '>Caixa impostora</option><option value="auto_mesh"' + (modoT === 'auto_mesh' ? ' selected' : '') + '>Malha reduzida</option><option value="detalhado"' + (modoT === 'detalhado' ? ' selected' : '') + '>Sempre detalhado</option></select></label>' : '')
      + '<div data-est style="font-size:12px;opacity:.8"></div></div>';
    document.body.appendChild(jan); ['pointerdown', 'keydown', 'wheel'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    if (window.JanelaArrastavel) try { JanelaArrastavel.ligar(jan, jan.querySelector('.cab')); } catch (e) { /* ignora */ }
    jan.querySelector('[data-x]').onclick = () => jan.remove();
    const est = () => { const e = C.estado(), el = jan && jan.querySelector('[data-est]'); if (el) el.textContent = 'Agora: ' + e.gerenciados + ' objetos (' + e.detalhados + ' detalhados, ' + e.simplificados + ' simplificados) · ' + e.modelos + ' modelos assados · ' + e.lotes + ' lotes / ' + e.instancias + ' instâncias.'; };
    est(); const iv = setInterval(() => { if (!jan || !jan.isConnected) { clearInterval(iv); return; } est(); }, 1000);
    jan.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k === 'reductionRatio') jan.querySelector('[data-pv]').textContent = e.target.value + ' %'; });
    jan.addEventListener('change', (e) => {
      const el = e.target, k = el.dataset.k;
      if (el.dataset.t) { const L = tipos.filter((t) => jan.querySelector('[data-t="' + t + '"]').checked); GOC.set({ simplifiedObjectTypes: L }); return; }
      if (el.matches('[data-pt]')) { GOC.set({ porTipo: { [tipoFoco]: el.value || undefined } }); return; }
      if (!k) return; const v = el.type === 'checkbox' ? el.checked : k === 'reductionRatio' ? (+el.value || 0) / 100 : k === 'promoverM' ? Math.max(0.5, +el.value || 3) : el.value;
      GOC.set({ [k]: v });
    });
    return jan;
  }
  C.abrirLOD = abrirLOD;

  /* botão na janela da galeria (Acessar modelos); nas propriedades/ficha do objeto o botão 📉 LOD está em js/janelas-objeto.js */
  const BOT = 'data-lod350';
  setInterval(() => {
    try {
      const gal = document.querySelector('.map2d-acessarmodelos-confinado');
      if (gal && !gal.querySelector('[' + BOT + ']')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm'; b.setAttribute(BOT, '1'); b.textContent = '📉 LOD'; b.title = 'Controle de LOD dos objetos (caixa impostora / malha reduzida longe, detalhado perto)'; b.style.cssText = 'position:sticky;top:6px;float:right;margin:6px 8px 0 0;z-index:5'; b.onclick = () => C.abrirLOD(null); gal.prepend(b); }   /* [374ª E] a janela do LOD é a MESMA das Configurações 3D (js/lod-objetos-351.js troca C.abrirLOD): o botão chamava a antiga, com a lista fixa de PCs */
    } catch (e) { /* ignora */ }
  }, 1200);
})();
