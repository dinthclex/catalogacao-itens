/* ============================================================================================================================================
 * js/lod-objetos-351.js — [351ª rodada] NÍVEIS DE DETALHE (LOD) POR TIPO DE OBJETO, SIMPLIFICADOS DESDE A MONTAGEM (window.LOD351)
 *
 * Pedidos literais (351ª):
 *  • "Faça uma implementação do SimplifyModifier do three.js ou torne a simplificação polida de modo a preservar as principais características
 *    do formato do objeto [...] se tudo tem o limite de virar uma caixa, nesse limite perde muitas características."
 *  • "Sobre o Controle de LOD [...] além da barra deslizante, coloque uma opção para dar snap em níveis de detalhamento. Inclusive um nível,
 *    antes de tornar-se uma caixa."
 *  • "Busque por outros jeitos [...] pelo formato de objeto [...] um monitor que tem algumas centenas de faces (por conta de cantos
 *    arredondados), pode simplesmente, deixar os arredondamentos."
 *  • "No mapa 'IF-mapa.json' [...] ativando a camada 'gabinetes' [...] fica extremamente lento e demora muito para abrir o 'Ver em 3D', além
 *    de ir imprimindo as coisas por partes [...] Verifique se a otimização [...] já vem ativa por padrão [...] O gabinete recebe detalhe ao
 *    entrar no modo edição dele, ou se estiver dentro dele."
 *  • "A simplificação dos objetos no 3D deve ser de acordo com as suas dimensões. Por exemplo, o objeto monitor deve ter uma caixa mais fina
 *    em profundidade."
 *  • "Nas 'configurações 3D', deve ter uma barra deslizante para cada item adicionado e controla o nível de simplificação de malha para
 *    aquele tipo de objeto."
 *
 * Causa da lentidão: a otimização da 350ª SÓ simplificava DEPOIS de montar cada PC detalhado (≈ 1.000 malhas cada): o motor montava os 16 PCs
 * de laboratório inteiros (a montagem em lotes desenha "aos poucos" — 1 PC a cada ~1,5 s) e só então a caixa entrava no lugar. E a caixa usava
 * o volume TODO do objeto (o pé do monitor deixava a "caixa" funda).
 *
 * O que faz:
 *  • O tipo simplificado NÃO é montado detalhado: ObjectTypes.tryBuildMesh3D (motor principal do Ver em 3D) monta uma MALHA LEVE do modelo
 *    (uma por modelo/medidas/cor, compartilhada por todos os iguais). Para gerá-la, o modelo detalhado é montado UMA vez fora da cena.
 *  • Níveis (barra de 0 a 100 % + "encaixar nos níveis"):
 *      0 % Original · 15 % Leve · 35 % Médio · 60 % Silhueta · 80 % Blocos principais (antes da caixa) · 100 % Caixa.
 *    – Leve/Médio/Silhueta: o SIMPLIFICADOR DO SimplifyModifier do three.js r187 (meshoptimizer — lib/meshopt_simplifier.global.js, sem
 *      módulos) com a malha soldada por posição + cor (as bordas entre cores ficam), "Prune" (some com peças minúsculas) e o alvo de
 *      triângulos da barra. Nos objetos de peças (ObjDet — monitor, teclado, mouse, gabinetes do catálogo…) o modelo é antes REMONTADO PELO
 *      FORMATO: caixas sem cantos arredondados e cilindros/toros/esferas com menos lados (Leve) e sem as peças menores que 6 mm (Médio) —
 *      o monitor fica com a mesma forma e uma fração das faces.
 *    – Blocos principais: as peças viram caixas (uma por peça conexa), as maiores primeiro, até cobrir o volume — o monitor vira tela +
 *      coluna + base (fino como ele é), não um bloco do tamanho do pé.
 *    – Caixa: 6 faces com as vistas do objeto numa textura, do tamanho das partes principais.
 *  • Detalhe quando precisa: perto da câmera (padrão 1,5 m), com a câmera DENTRO do objeto, com as propriedades dele abertas (modo edição),
 *    ao clicar/E nele, no "Acessar o PC" — o objeto é remontado detalhado; ao sair, volta a ser a malha leve.
 *  • Configurações 3D › "📉 Nível de detalhe dos objetos": uma barra por tipo da lista (gabinete, monitor, teclado, mouse, impressora) e o
 *    encaixe nos níveis; a janela 📉 LOD (ficha/galeria) usa o mesmo.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.LOD351) return;
  const NIVEIS = [
    { v: 0, id: 'original', nome: 'Original', d: 'todas as peças, como o modelo detalhado' },
    /* [352ª] "para que continue funcionando a sua sistemática, as peças devem ser simplificadas também [...] o pente de memória ram deve ser
       apenas um modelo com 6 faces, a ventoinha deve ser simplificada" — o objeto DE VERDADE (abre, troca peças, tela viva, cabos), com cada
       peça como uma caixa de 6 faces e as ventoinhas como discos; também é o que aparece no anel entre o "detalhado" e o leve (4 m) */
    { v: 0.08, id: 'pecas', nome: 'Peças simples (funciona)', d: 'o objeto de verdade, que funciona (abrir, trocar peças, tela, cabos), com cada peça como uma caixa de 6 faces e as ventoinhas como discos' },
    { v: 0.15, id: 'leve', nome: 'Leve', d: 'sem cantos arredondados, cilindros com menos lados (≈ 45 % das faces)' },
    { v: 0.35, id: 'medio', nome: 'Médio', d: 'sem as peças menores que 6 mm (≈ 17 % das faces)' },
    { v: 0.6, id: 'silhueta', nome: 'Silhueta', d: 'só o formato geral (≈ 5 % das faces)' },
    { v: 0.8, id: 'blocos', nome: 'Blocos principais', d: 'as peças maiores como caixas — o último antes da caixa' },
    { v: 1, id: 'caixa', nome: 'Caixa', d: '6 faces com as vistas do objeto numa textura' },
  ];
  const PADRAO = { gabinete: 1, monitor: 0.8, teclado: 1, mouse: 0.6, impressora: 0.8 };
  const GOC = () => window.GraphicsOptimizationConfig;
  const cfg = () => (GOC() ? GOC().get() : {});
  const grupoDe = (t) => (GOC() ? GOC().grupoDe(t) : null);
  const snapV = (v) => NIVEIS.reduce((a, n) => (Math.abs(n.v - v) < Math.abs(a.v - v) ? n : a), NIVEIS[0]).v;
  const nomeNivel = (v) => { const n = NIVEIS.reduce((a, x) => (Math.abs(x.v - v) < Math.abs(a.v - v) ? x : a), NIVEIS[0]); return Math.abs(n.v - v) < 0.02 ? n.nome : (v <= 0.7 ? 'malha a ' + Math.round(razaoDe(v) * 100) + ' %' : v < 0.9 ? blocosDe(v) + ' blocos' : 'caixa'); };
  const razaoDe = (v) => Math.pow(0.6, v * 10);   /* fração dos triângulos que fica (0,15 → 46 %, 0,35 → 17 %, 0,6 → 4,7 %) */
  const blocosDe = (v) => Math.max(1, Math.round(10 - (Math.min(0.9, Math.max(0.7, v)) - 0.7) / 0.2 * 8));   /* 0,7 → 10 … 0,8 → 6 … 0,9 → 2 */
  /** nível (0…1) de um objeto pelo tipo/grupo — 0 = detalhado */
  function nivelDe(obj) {
    const c = cfg(); if (!c.ativo || !obj) return 0; const g = grupoDe(obj.tipo); if (!g || ((c.simplifiedObjectTypes || []).indexOf(g) < 0 && !c.todosTipos353)) return 0;   /* [353ª] Modo leve: todos os tipos */
    if ((c.porTipo || {})[obj.tipo] === 'detalhado' || (c.porTipo || {})[g] === 'detalhado') return 0;
    const N = c.niveis351 || {}; let v = N[obj.tipo] != null ? +N[obj.tipo] : N[g] != null ? +N[g] : PADRAO[g] != null ? PADRAO[g] : (c.nivelPadrao353 != null ? +c.nivelPadrao353 : 1);
    v = Math.max(0, Math.min(1, v)); if (c.snap351 !== false) v = snapV(v); return v;
  }

  // ─────────────────────────── 1) objetos de peças (ObjDet) remontados pelo formato ───────────────────────────
  function instalarPecas() {
    const OD = window.ObjDet; if (!OD || !OD.Pecas || OD.Pecas.prototype._lod351) return !!(OD && OD.Pecas);
    const P = OD.Pecas.prototype; P._lod351 = true; const L = () => OD._lod351 || 0, pequeno = (a, b, c) => L() >= 2 && Math.max(a || 0, b || 0, c || 0) < 0.006;
    const c0 = P.caixa; P.caixa = function (w, h, d, x, y, z, mat, opc) { if (L() >= 1) { if (pequeno(w, h, d) && !(opc && opc.solta)) return null; opc = Object.assign({}, opc || {}); delete opc.r; delete opc.raios; delete opc.chanfro; const a0 = this.arred, ch0 = this.chanfroCantos; this.arred = 0; this.chanfroCantos = false; try { return c0.call(this, w, h, d, x, y, z, mat, Object.assign(opc, { semArred: true })); } finally { this.arred = a0; this.chanfroCantos = ch0; } } return c0.apply(this, arguments); };
    const ci0 = P.cil; P.cil = function (rt, rb, h, x, y, z, mat, opc) { if (L() >= 1) { if (pequeno(rt * 2, rb * 2, h) && !(opc && opc.solta)) return null; opc = Object.assign({}, opc || {}, { seg: Math.max(5, Math.min((opc && opc.seg) || 18, L() >= 2 ? 6 : 8)) }); } return ci0.call(this, rt, rb, h, x, y, z, mat, opc); };
    const to0 = P.toro; P.toro = function (r, tubo, x, y, z, mat, opc) { if (L() >= 1) { if (pequeno(r * 2, r * 2, tubo * 2)) return null; opc = Object.assign({}, opc || {}, { segT: 3, seg: Math.max(6, Math.min((opc && opc.seg) || 24, 10)) }); } return to0.call(this, r, tubo, x, y, z, mat, opc); };
    const es0 = P.esfera; P.esfera = function (r, x, y, z, mat, opc) { if (L() >= 1) { if (pequeno(r * 2) && !(opc && opc.sx)) return null; opc = Object.assign({}, opc || {}, { seg: 8, segV: 5 }); } return es0.call(this, r, x, y, z, mat, opc); };
    const tu0 = P.tubo; P.tubo = function (pts, r, mat, opc) { if (L() >= 2 && r < 0.003) return null; if (L() >= 1) opc = Object.assign({}, opc || {}, { seg: 4 }); return tu0.call(this, pts, r, mat, opc); };
    const td0 = P.tuboDobrado; P.tuboDobrado = function (pts, r, mat, opc) { if (L() >= 2 && r < 0.003) return null; if (L() >= 1) opc = Object.assign({}, opc || {}, { seg: 4 }); return td0.call(this, pts, r, mat, opc); };
    const tn0 = P.torno; P.torno = function (perfil, x, y, z, mat, opc) { if (L() >= 1) opc = Object.assign({}, opc || {}, { seg: 8 }); return tn0.call(this, perfil, x, y, z, mat, opc); };
    const ex0 = P.extrudar; P.extrudar = function (shape, prof, x, y, z, mat, opc) { if (L() >= 1) opc = Object.assign({}, opc || {}, { curva: 3, bisel: 0 }); return ex0.call(this, shape, prof, x, y, z, mat, opc); };
    return true;
  }

  // ─────────────────────────── 2) montar o modelo detalhado UMA vez, fora da cena ───────────────────────────
  function motorFalso(eng, raiz) {
    const f = Object.create(eng);
    Object.assign(f, { _group: raiz, pickables: [], _pickMeshes: [], _pcRuntime: new Map(), _pcCabosMeshes: [], _dynamicLights: [], _odMoveis: new Set(), _odGiro: new Set(), _glassMeshesAtivos: [], _lod351Falso: true });
    f._maxLuzesReais = () => 0; return f;
  }
  const rotY = (a) => (window.objAnguloToRotY ? objAnguloToRotY(a || 0) : -(a || 0));
  /** referencial do objeto: x/z do mapa, y = base + elevação, girado pelo ângulo — as malhas leves ficam nele e servem a qualquer igual */
  function referencial(T, obj, baseY) { const m = new T.Matrix4().makeRotationY(rotY(obj.angulo)); m.setPosition(obj.x, (+baseY || 0) + (+obj.elevacao || 0), obj.y); return m; }
  function montarFonte(eng, def, obj, perfil, baseY, nivelOD) {
    const T = eng.THREE, raiz = new T.Group(), F = motorFalso(eng, raiz), OD = window.ObjDet;
    const anterior = OD ? OD._lod351 : 0; if (OD) OD._lod351 = nivelOD || 0;
    try { def.buildMesh3D(F, obj, perfil, baseY, false, 0); try { if (def.aplicarMaterial) def.aplicarMaterial(F, obj, raiz.children.slice()); } catch (e) { /* ignora */ } }
    finally { if (OD) OD._lod351 = anterior; }
    raiz.updateMatrixWorld(true);
    const inv = referencial(T, obj, baseY).invert(), sup = new T.Group(); sup.matrixAutoUpdate = false; sup.matrix.copy(inv); sup.add(raiz);
    const W = new T.Group(); W.add(sup); W.updateMatrixWorld(true);
    return W;   /* W: o modelo no referencial do objeto (origem no pé, frente +z) */
  }

  // ─────────────────────────── 3) peças → malha colorida ───────────────────────────
  const corTex = new Map();
  function corMedia(T, mat) {
    const c = new T.Color(mat && mat.color ? mat.color : 0x888888); const tx = mat && mat.map; if (!tx || !tx.image) return c;
    let m = corTex.get(tx.uuid); if (!m) { try { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d'); g.drawImage(tx.image, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; m = new T.Color(d[0] / 255, d[1] / 255, d[2] / 255); if (tx.colorSpace === 'srgb' || T.SRGBColorSpace === tx.colorSpace) m.convertSRGBToLinear(); } catch (e) { m = new T.Color(1, 1, 1); } corTex.set(tx.uuid, m); }
    return c.multiply(m);
  }
  /** triângulos (no referencial) com a cor de cada malha: { pos: Float32Array, cor: Float32Array } */
  function triangulos(T, W) {
    const pos = [], cor = [], m4 = new T.Matrix4(), mi = new T.Matrix4(), p = new T.Vector3(), invW = new T.Matrix4().copy(W.matrixWorld).invert();
    W.traverse((m) => {
      if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || m.visible === false || m.userData._int350) return;
      const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && mat.visible === false) return;
      if (mat && mat.transparent && (mat.opacity || 1) < 0.35) return;   /* vidros muito transparentes não entram na malha leve */
      const c = corMedia(T, mat), P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, nInst = m.isInstancedMesh ? m.count : 1;
      for (let k = 0; k < nInst; k++) {
        m4.multiplyMatrices(invW, m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(k, mi); m4.multiply(mi); }
        for (let t = 0; t + 2 < n; t += 3) for (let j = 0; j < 3; j++) { const vi = I ? I.getX(t + j) : t + j; p.fromBufferAttribute(P, vi).applyMatrix4(m4); pos.push(p.x, p.y, p.z); cor.push(c.r, c.g, c.b); }
      }
    });
    return { pos: new Float32Array(pos), cor: new Float32Array(cor) };
  }
  /** solda vértices iguais (posição a 0,1 mm + cor) → indexada */
  function soldar(tri) {
    const n = tri.pos.length / 3, mapa = new Map(), idx = new Uint32Array(n), P = [], C = []; const q = (v) => Math.round(v * 10000);
    for (let i = 0; i < n; i++) {
      const k = q(tri.pos[i * 3]) + ',' + q(tri.pos[i * 3 + 1]) + ',' + q(tri.pos[i * 3 + 2]) + '|' + Math.round(tri.cor[i * 3] * 64) + ',' + Math.round(tri.cor[i * 3 + 1] * 64) + ',' + Math.round(tri.cor[i * 3 + 2] * 64);
      let v = mapa.get(k); if (v == null) { v = P.length / 3; mapa.set(k, v); P.push(tri.pos[i * 3], tri.pos[i * 3 + 1], tri.pos[i * 3 + 2]); C.push(tri.cor[i * 3], tri.cor[i * 3 + 1], tri.cor[i * 3 + 2]); }
      idx[i] = v;
    }
    return { idx, pos: new Float32Array(P), cor: new Float32Array(C) };
  }
  function geoDe(T, pos, cor, idx) {
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); if (idx) g.setIndex(new T.BufferAttribute(idx, 1));
    if (idx) g = g.toNonIndexed(); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g;   /* faces planas (visual "low poly" limpo) */
  }
  /** SimplifyModifier (meshoptimizer): mantém `razao` dos triângulos */
  let msPronto = null;
  function meshopt() { const M = window.MeshoptSimplifier; if (!M) return Promise.resolve(null); if (!msPronto) msPronto = M.ready.then(() => M).catch(() => null); return msPronto; }
  async function malhaReduzida(T, tri, razao, v) {
    const M = await meshopt(); if (!M) return null; const s = soldar(tri), alvo = Math.max(12, Math.floor(s.idx.length / 3 * razao)) * 3;
    /* erro máximo (fração do tamanho do objeto) cresce com o nível: a forma principal (o pé do monitor, os pés do gabinete) não some — só o
       que é menor que o erro (parafusos, LEDs, legendas) sai pelo "Prune" */
    const erro = 0.012 + (v || 0) * 0.07;
    let [ix] = M.simplify(s.idx, s.pos, 3, Math.min(s.idx.length, alvo), erro, ['Prune']);
    if (ix.length > alvo * 1.6) { const r2 = M.simplify(s.idx, s.pos, 3, alvo, erro, ['Prune', 'Permissive']); if (r2[0].length < ix.length) ix = r2[0]; }   /* muitas peças soltas: deixa colapsar pelas bordas também */
    return geoDe(T, s.pos, s.cor, ix);
  }
  /** blocos principais: cada peça conexa vira a sua caixa; as maiores (em volume) primeiro, até `n` caixas */
  function blocos(T, tri, n) {
    const s = soldar(tri), nv = s.pos.length / 3, pai = new Int32Array(nv); for (let i = 0; i < nv; i++) pai[i] = i;
    const r = (x) => { while (pai[x] !== x) { pai[x] = pai[pai[x]]; x = pai[x]; } return x; }, un = (a, b) => { a = r(a); b = r(b); if (a !== b) pai[a] = b; };
    /* posição igual (sem a cor) também une: a peça de duas cores continua uma peça */
    const porPos = new Map(); for (let i = 0; i < nv; i++) { const k = Math.round(s.pos[i * 3] * 2000) + ',' + Math.round(s.pos[i * 3 + 1] * 2000) + ',' + Math.round(s.pos[i * 3 + 2] * 2000); const j = porPos.get(k); if (j != null) un(i, j); else porPos.set(k, i); }
    for (let t = 0; t < s.idx.length; t += 3) { un(s.idx[t], s.idx[t + 1]); un(s.idx[t], s.idx[t + 2]); }
    const comp = new Map();
    for (let t = 0; t < s.idx.length; t += 3) {
      const k = r(s.idx[t]); let c = comp.get(k); if (!c) { c = { b: new T.Box3(), area: new Map() }; comp.set(k, c); }
      const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(); a.fromArray(s.pos, s.idx[t] * 3); b.fromArray(s.pos, s.idx[t + 1] * 3); d.fromArray(s.pos, s.idx[t + 2] * 3); c.b.expandByPoint(a).expandByPoint(b).expandByPoint(d);
      const ar = b.clone().sub(a).cross(d.clone().sub(a)).length() / 2, ck = Math.round(s.cor[s.idx[t] * 3] * 32) + ',' + Math.round(s.cor[s.idx[t] * 3 + 1] * 32) + ',' + Math.round(s.cor[s.idx[t] * 3 + 2] * 32); c.area.set(ck, (c.area.get(ck) || 0) + ar);
    }
    const L = [...comp.values()].map((c) => { const t = c.b.getSize(new T.Vector3()), vol = Math.max(t.x, 0.002) * Math.max(t.y, 0.002) * Math.max(t.z, 0.002); let best = null, ba = -1; c.area.forEach((a, k) => { if (a > ba) { ba = a; best = k; } }); const cc = best.split(',').map((x) => +x / 32); return { b: c.b, vol, cor: cc }; }).sort((a, b) => b.vol - a.vol);
    /* caixas contidas em outra já escolhida não contam (peças dentro do gabinete) */
    const esc = []; for (const c of L) { if (esc.length >= n) break; if (esc.some((e) => e.b.containsBox(c.b))) continue; esc.push(c); }
    const pos = [], cor = [];
    esc.forEach((c) => { const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(), t = c.b.getSize(new T.Vector3()), ce = c.b.getCenter(new T.Vector3()); g.scale(Math.max(t.x, 0.002), Math.max(t.y, 0.002), Math.max(t.z, 0.002)); g.translate(ce.x, ce.y, ce.z); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); cor.push(c.cor[0], c.cor[1], c.cor[2]); } });
    return { geo: geoDe(T, new Float32Array(pos), new Float32Array(cor), null), principais: esc };
  }
  /** caixa: as 6 vistas numa textura, do tamanho das partes principais (blocos que somam ≥ 85 % do volume e tocam o chão juntos) */
  function caixa(eng, W, principais) {
    const T = eng.THREE, A = window.AssetOptimizationCache; if (!A) return null;
    let cx = A.caixaLocal(T, W); if (!cx) return null;
    /* [351ª] "o monitor deve ter uma caixa mais fina em profundidade": a caixa tem a largura/profundidade da MAIOR peça (a tela, o corpo do
       gabinete…) e a altura do objeto inteiro — o pé largo do monitor não engorda mais a caixa */
    if (principais && principais.length) { const b0 = principais[0].b, bt = new T.Box3(); principais.forEach((c) => bt.union(c.b)); const bx = new T.Box3(new T.Vector3(b0.min.x, bt.min.y, b0.min.z), new T.Vector3(b0.max.x, bt.max.y, b0.max.z)); const t = bx.getSize(new T.Vector3()); if (t.x > 0.005 && t.z > 0.005) cx = { tam: new T.Vector3(t.x, Math.max(t.y, 0.01), t.z), centro: bx.getCenter(new T.Vector3()) }; }
    let it; try { it = A.assar(eng, W, cx); } catch (e) { return null; }
    const g = it.geo.clone(); g.scale(cx.tam.x, cx.tam.y, cx.tam.z); g.translate(cx.centro.x, cx.centro.y, cx.centro.z); g.computeBoundingBox(); g.computeBoundingSphere();
    it.mat.userData.compartilhado = true; if (it.mat.map) it.mat.map.userData = Object.assign({}, it.mat.map.userData, { compartilhado: true });
    return { geo: g, mat: it.mat, rt: it.rt };
  }

  // ─────────────────────────── 4) cache de malhas leves (uma por modelo) ───────────────────────────
  const CACHE = new Map(); let matCores = null;
  const matVC = (T) => { if (!matCores) { matCores = new T.MeshLambertMaterial({ vertexColors: true }); matCores.userData.compartilhado = true; matCores.userData.lod351 = true; } return matCores; };
  function chave(obj, v) { const pc = obj.pc || {}, p = pc.pecas || {}; return [obj.tipo, obj.modelo || '', p.gabinete || pc.gabinete || '', obj.cor || '', (+obj.largura || 0).toFixed(3), (+obj.profundidade || 0).toFixed(3), (+obj.altura || 0).toFixed(3), obj.semY0 ? 1 : 0, pc.tampaAberta ? 1 : 0, JSON.stringify(obj.abertos || {}), Math.round(v * 20)].join('|'); }
  function gerar(eng, def, obj, perfil, baseY, v) {
    const T = eng.THREE, k = chave(obj, v); let a = CACHE.get(k); if (a && a.eng === eng) return a; if (a) { try { if (a.rt) a.rt.dispose(); } catch (e) { /* ignora */ } CACHE.delete(k); }   /* 3D reaberto: a textura assada era do motor anterior */
    const OD = window.ObjDet, ehOD = !!(OD && OD.REG && OD.REG[obj.tipo]);
    a = { k, v, geo: null, mat: matVC(T), proxies: new Set(), pronto: false, tris: 0, eng }; CACHE.set(k, a);
    const nivelOD = ehOD && v > 0 && v < 0.9 ? (v >= 0.35 ? 2 : 1) : 0;
    let W; try { W = montarFonte(eng, def, obj, perfil, baseY, nivelOD); } catch (e) { console.warn('[LOD 351] montar o modelo', obj.tipo, e); CACHE.delete(k); return null; }
    const tri = triangulos(T, W); a.trisOrig = tri.pos.length / 9;
    const B = blocos(T, tri, v >= 0.9 ? 3 : blocosDe(v));
    if (v >= 0.9) { const c = caixa(eng, W, B.principais); if (c) { a.geo = c.geo; a.mat = c.mat; a.rt = c.rt; a.pronto = true; } else { a.geo = B.geo; a.pronto = true; } }
    else if (v >= 0.7) { a.geo = B.geo; a.pronto = true; }
    else {
      a.geo = B.geo;   /* enquanto o simplificador (assíncrono) trabalha, os blocos ocupam o lugar */
      malhaReduzida(T, tri, razaoDe(v), v).then((g) => { if (!g) { a.pronto = true; return; } a.geo = g; a.pronto = true; a.tris = g.attributes.position.count / 3; a.proxies.forEach((m) => { if (m.parent) { m.geometry = g; } else a.proxies.delete(m); }); }).catch((e) => { console.warn('[LOD 351] simplificar', e); a.pronto = true; });
    }
    a.tris = a.geo ? a.geo.attributes.position.count / 3 : 0;
    a.bb = a.geo.boundingBox ? a.geo.boundingBox.clone() : new T.Box3().setFromBufferAttribute(a.geo.attributes.position);
    return a;
  }

  // ─────────────────────────── 5) montagem pelo motor: o simplificado nasce leve ───────────────────────────
  const DET = new Map();     /* id → { ate (performance.now), motivo } — objetos que o usuário pôs/está usando detalhados */
  const LEVES = new Map();   /* id → { obj, g, a } objetos montados leves agora */
  const ehPrincipal = (eng) => !!(eng && window.View3D && View3D._engine === eng && !eng._lod351Falso);
  function querDetalhe(obj) { const d = DET.get(obj.id); return !!d; }
  function montarLeve(eng, def, obj, perfil, baseY) {
    const v = nivelDe(obj); if (v <= 0.001) return false;
    const a = gerar(eng, def, obj, perfil, baseY, v); if (!a || !a.geo) return false;
    const T = eng.THREE, g = new T.Group(); g.matrixAutoUpdate = true; const m = referencial(T, obj, baseY); g.position.setFromMatrixPosition(m); g.rotation.y = rotY(obj.angulo);
    const mesh = new T.Mesh(a.geo, a.mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.lod351 = a.k; g.add(mesh); a.proxies.add(mesh);
    g.userData.lod351 = { id: obj.id, k: a.k, v }; g.userData.infraTipo = obj.tipo; eng._group.add(g);
    const bb = a.bb, W = Math.max(0.02, bb.max.x - bb.min.x), H = Math.max(0.02, bb.max.y - bb.min.y), D = Math.max(0.02, bb.max.z - bb.min.z);
    if (window.InfraTipos && InfraTipos.pick) InfraTipos.pick(eng, obj, g, W, H, D, g.position.y + (bb.min.y + bb.max.y) / 2);
    else { const pk = { id: obj.id, type: 'object', ref: obj, pos: { x: obj.x, y: g.position.y + H / 2, z: obj.y } }; pk.center = pk.pos; pk.radius = Math.max(W, H, D) * 0.6; eng.pickables.push(pk); g.userData.pick = pk; mesh.userData.pick = pk; eng._pickMeshes.push(mesh); }
    LEVES.set(obj.id, { obj, g, a });
    return true;
  }
  /** [352ª] monta com as peças simples: ObjDet (Pecas sem arredondados/peças minúsculas) e o PC (js/pc/pc-3d.js: caixas e discos) */
  const SIMPLESN = new Map();   /* [352ª] objetos no nível "Peças simples" do tipo (não são leves): também ganham o detalhe perto */
  function comPecasSimples(fn) {
    const OD = window.ObjDet, l0 = OD ? OD._lod351 : 0, p0 = window.PCPecasSimples352;
    if (OD) OD._lod351 = 2; window.PCPecasSimples352 = true;
    try { return fn(); } finally { if (OD) OD._lod351 = l0; window.PCPecasSimples352 = p0; }
  }
  function instalarMotor() {
    const OT = window.ObjectTypes; if (!OT || !OT.tryBuildMesh3D || OT._lod351) return !!(OT && OT._lod351);
    OT._lod351 = true; const t0 = OT.tryBuildMesh3D;
    OT.tryBuildMesh3D = function (engine, obj, perfil, baseY, wf, cw) {
      try {
        /* [352ª] "Peças simples": o objeto de verdade montado com as peças simplificadas (nível 0,08 do tipo, ou o anel 'simples' ao redor) */
        if (!wf && obj && ehPrincipal(engine)) { const d = DET.get(obj.id), v = nivelDe(obj); if ((d && d.motivo === 'simples') || (!d && v > 0.001 && v < 0.12)) { LEVES.delete(obj.id); if (!d) SIMPLESN.set(obj.id, obj); return comPecasSimples(() => t0.apply(this, arguments)); } }
        if (obj) SIMPLESN.delete(obj.id);
        if (!wf && obj && ehPrincipal(engine) && !querDetalhe(obj) && nivelDe(obj) >= 0.12) {
          for (const tipo of this._order) { const def = this._defs[tipo]; if (!def || typeof def.matchesMesh3D !== 'function' || typeof def.buildMesh3D !== 'function') continue; let ok = false; try { ok = !!def.matchesMesh3D(obj, perfil); } catch (e) { ok = false; } if (!ok) continue; if (montarLeve(engine, def, obj, perfil, baseY)) return true; break; }
        }
      } catch (e) { console.warn('[LOD 351] montagem leve de ' + (obj && obj.tipo), e); }
      if (obj) LEVES.delete(obj.id);
      return t0.apply(this, arguments);
    };
    return true;
  }

  // ─────────────────────────── 6) detalhe quando precisa (perto, dentro, editando, clique/E, acessar o PC) ───────────────────────────
  function promover(id, seg, motivo) { DET.set(id, { ate: performance.now() + (seg == null ? 30 : seg) * 1000, motivo: motivo || 'pedido' }); }
  let ultRebuild = 0;
  function passo() {
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng._ready || !V._camera || !V._container || !V._container.isConnected) { if (LEVES.size) LEVES.clear(); return; }
    const c = cfg(), cam = V._camera, d0 = Math.max(0, +(c.promoverM351 != null ? c.promoverM351 : 1.5)), agora = performance.now();
    const painel = document.querySelector('.map2d-props-panel'), idPainel = painel && painel.isConnected ? (V._painelObj351 || null) : null;
    const imersao = window.PCImersao && PCImersao._im && PCImersao._im.fase !== 'voltando' ? PCImersao._im.pcId : null, telaIm = imersao ? PCImersao._im.telaId : null;   /* [352ª] a tela usada no acesso também */
    const d1 = Math.max(0, +(c.promoverSimplesM352 != null ? c.promoverSimplesM352 : 4));   /* [352ª] anel das "Peças simples" (0 = sem) */
    const quer = (o, g, semDET, folga) => {
      if (idPainel && o.id === idPainel) return 'editando'; if (imersao && (o.id === imersao || o.id === telaIm)) return 'acessando';
      if (!semDET) { const d = DET.get(o.id); if (d && agora < d.ate) return d.motivo; }
      const dx = o.x - cam.x, dz = o.y - cam.z, base = g ? g.position.y : (+o.elevacao || 0), dy = (base + 0.25) - cam.y, dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d0 > 0 && dist < d0 + (folga === 'perto' ? 1 : 0)) return 'perto';
      if (d1 > d0 && dist < d1 + (folga === 'simples' ? 1 : 0)) return 'simples';
      if (g && g.userData.lod351) { const bb = (LEVES.get(o.id) || {}).a; if (bb && bb.bb) { if (bb.raio353 == null) bb.raio353 = bb.bb.max.distanceTo(bb.bb.min) / 2 + Math.hypot((bb.bb.max.x + bb.bb.min.x) / 2, (bb.bb.max.y + bb.bb.min.y) / 2, (bb.bb.max.z + bb.bb.min.z) / 2) + 0.6; if (dist > bb.raio353 + 0.5) return null;   /* [353ª] longe da caixa: nem testa (antes criava vetores e caixas para cada leve, a cada 250 ms) */
          const loc = new eng.THREE.Vector3(cam.x, cam.y, cam.z); g.updateMatrixWorld(true); g.worldToLocal(loc); if (bb.bb.clone().expandByScalar(0.05).containsPoint(loc)) return 'dentro'; } }
      return null;
    };
    /* ligou/desligou a otimização com o 3D aberto: refaz os objetos da lista (antes só valia para os que fossem reconstruídos depois) */
    const at = !!c.ativo; if (passo.ativo === undefined || passo.eng !== eng) { passo.ativo = at; passo.eng = eng; } else if (passo.ativo !== at) { passo.ativo = at; if (!at) LEVES.clear(); refazer(); return; }
    let feitos = 0;
    /* [353ª] "aparecem como caixas as cadeiras e vão se transformando em cadeiras aos poucos [...] não deveria ser as cadeiras diretamente?" —
       causa: só UM objeto trocava de nível a cada 250 ms (uma sala com 30 cadeiras levava ~8 s). Com os protótipos (geometria compartilhada)
       montar o objeto de verdade ficou barato: agora troca todos os que precisam, com um orçamento de tempo por passo (c.orcLOD353, padrão 12 ms). */
    const tIni353 = performance.now(), orc353 = Math.max(2, +(c.orcLOD353 || 12)), excedeu353 = () => feitos > 0 && performance.now() - tIni353 > orc353;
    /* leves que precisam de detalhe */
    LEVES.forEach((r, id) => { if (excedeu353()) return; if (!r.g.parent) { LEVES.delete(id); return; } const m = quer(r.obj, r.g); if (m) { const dA = DET.get(id); DET.set(id, { ate: Math.max(agora + 1500, dA ? dA.ate : 0), motivo: m });   /* [352ª] mantém o prazo de um pedido (clique, promover) */ LEVES.delete(id); try { eng.rebuildObjectIncremental(r.obj); } catch (e) { /* ignora */ } feitos++; ultRebuild = agora; } });
    /* detalhados por nós que já não precisam (com folga: 1 m a mais e o tempo do pedido) */
    SIMPLESN.forEach((o, id) => { if (excedeu353()) return; const m = quer(o, null); if (m && m !== 'simples') { const dA = DET.get(id); DET.set(id, { ate: Math.max(agora + 1500, dA ? dA.ate : 0), motivo: m }); SIMPLESN.delete(id); try { eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } feitos++; ultRebuild = agora; } });
    /* [352ª] 3 estados: detalhado (original) ↔ peças simples (anel de 4 m) ↔ leve; com folga de 1 m e o tempo dos pedidos (clique etc.) */
    const refaz = (o) => { try { eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } feitos++; ultRebuild = agora; };
    DET.forEach((d, id) => {
      if (excedeu353()) return; const o = (V._map && (V._map.objects || []).find((x) => x.id === id)); if (!o) { DET.delete(id); return; }
      const m = quer(o, null, true, d.motivo);
      if (d.motivo !== 'simples') {
        if (m && m !== 'simples') { d.ate = Math.max(d.ate, agora + 1500); if (m === 'perto' || m === 'editando' || m === 'acessando') d.motivo = m; return; }
        if (agora < d.ate) return;
        if (m === 'simples') { d.motivo = 'simples'; d.ate = agora + 1500; refaz(o); return; }
        DET.delete(id); if (nivelDe(o) > 0.001) refaz(o); return;
      }
      if (m && m !== 'simples') { d.motivo = m; d.ate = agora + 1500; refaz(o); return; }
      if (m === 'simples') { d.ate = agora + 1500; return; }
      if (agora < d.ate) return; DET.delete(id); if (nivelDe(o) > 0.001) refaz(o);
    });
  }
  setInterval(() => { try { instalarPecas(); instalarMotor(); ganchos(); passo(); } catch (e) { console.warn('[LOD 351]', e); } }, 150);   /* [353ª] 250 → 150 ms */
  function ganchos() {
    const V = window.View3D; if (V && !V._lod351 && typeof V._openObjectProperties3D === 'function') { V._lod351 = true; const o0 = V._openObjectProperties3D; V._openObjectProperties3D = function (ent) { if (ent && ent.id) { V._painelObj351 = ent.id; promover(ent.id, 2, 'editando'); } return o0.apply(this, arguments); }; }
  }
  /* clique / E no objeto leve: detalha (como o "promover ao interagir" da 350ª) */
  function aoInteragir() { const c = cfg(); if (c.promoteOnInteract === false) return; const V = window.View3D; if (!V || !V._engine || !window.Interacao || !Interacao.mira) return; try { const m = Interacao.mira(V, 60); if (m && m.obj && LEVES.has(m.obj.id)) promover(m.obj.id, 30, 'clique'); } catch (e) { /* ignora */ } }
  document.addEventListener('pointerdown', (e) => { const V = window.View3D, cv = V && V._engine && (V._engine.canvas || (V._engine.renderer && V._engine.renderer.domElement)); if (cv && e.target === cv) setTimeout(aoInteragir, 0); }, true);
  document.addEventListener('keydown', (e) => { if (e.code === 'KeyE') aoInteragir(); }, true);

  /** troca o nível (config) e refaz o que está montado leve/ detalhado do tipo */
  async function definirNivel(chaveTipo, v) {
    const c = cfg(), N = Object.assign({}, c.niveis351 || {}); N[chaveTipo] = Math.max(0, Math.min(1, +v || 0));
    if (GOC()) await GOC().set({ niveis351: N }); refazer();
  }
  function refazer() {
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng._ready || !V._map) return;
    const alvo = (V._map.objects || []).filter((o) => grupoDe(o.tipo)); let i = 0;
    const lote = () => { const fim = Math.min(alvo.length, i + 4); for (; i < fim; i++) { try { eng.rebuildObjectIncremental(alvo[i]); } catch (e) { /* ignora */ } } if (i < alvo.length) setTimeout(lote, 30); };
    lote();
  }
  function limparCache() { CACHE.forEach((a) => { try { if (a.rt) a.rt.dispose(); } catch (e) { /* ignora */ } }); CACHE.clear(); }
  function estado() { let tris = 0; LEVES.forEach((r) => { tris += r.a.tris || 0; }); return { leves: LEVES.size, detalhados: DET.size, modelos: CACHE.size, triangulosLeves: tris }; }


  // ─────────────────────────── 7) a janela 📉 LOD e a seção das Configurações 3D ───────────────────────────
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TIPOS = [['gabinete', '🖥️ Gabinetes / PCs'], ['monitor', '🖵 Monitores'], ['teclado', '⌨️ Teclados'], ['mouse', '🖱️ Mouses'], ['impressora', '🖨️ Impressoras']];
  const valor = (g) => { const c = cfg(), N = c.niveis351 || {}; return N[g] != null ? +N[g] : (PADRAO[g] != null ? PADRAO[g] : 0.6); };
  /* [352ª] outros tipos na lista: nome do catálogo e a busca de tipos */
  const rotuloTipo = (t) => { try { const r = window.Icons && Icons.labelForAnyKey ? Icons.labelForAnyKey(t) : ''; return r && r !== t ? r : t; } catch (e) { return t; } };
  function todosTipos() {
    const S = new Set(); try { (window.ObjectTypes && ObjectTypes._order || []).forEach((t) => S.add(t)); } catch (e) { /* ignora */ }
    try { Object.keys(window.OBJECT3D_PROFILES || {}).forEach((t) => S.add(t)); } catch (e) { /* ignora */ }
    try { Object.keys((window.ObjDet && ObjDet.REG) || {}).forEach((t) => S.add(t)); } catch (e) { /* ignora */ }
    try { const V = window.View3D, M = (V && V._map) || (window.MapView && MapView._map); ((M && M.objects) || []).forEach((o) => o && o.tipo && S.add(o.tipo)); } catch (e) { /* ignora */ }
    const rem354 = (cfg().tiposRemovidos354 || []).filter((g) => TIPOS.some(([x]) => x === g));   /* [354ª] tipos de fábrica tirados: voltam pela busca */
    return [...S].filter((t) => t && !grupoDeFixo(t)).concat(rem354).sort((a, b) => rotuloTipo(a).localeCompare(rotuloTipo(b), 'pt-BR'));
  }
  const grupoDeFixo = (t) => { const g = GOC() && GOC().grupoDe ? GOC().grupoDe(t) : null; return !!g && TIPOS.some(([x]) => x === g); };
  /* [354ª] "apenas novos objetos inseridos na lista é que tem o botão de 'X' ('Tirar este objeto da lista'), os demais, que já vêm na lista, devem
     seguir a mesma sistemática, ou seja, também devem poder ser tirados da lista, além de ser recolocados novamente." — os tipos de fábrica também
     ganham o ✕ (tirados ficam em tiposRemovidos354) e voltam pela busca "➕ Pôr outro tipo de objeto na lista". */
  const ehFabrica = (t) => TIPOS.some((x) => x[0] === t);
  const tiposLista = () => TIPOS.filter((x) => (cfg().tiposRemovidos354 || []).indexOf(x[0]) < 0).map((x) => [x[0], x[1], true]).concat((cfg().tiposExtras352 || []).filter((t) => !ehFabrica(t)).map((t) => [t, '🧩 ' + rotuloTipo(t), true]));
  function adicionarHtml() {
    return '<div class="lod352-add" style="display:flex;flex-direction:column;gap:4px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(148,163,184,.3)">'
      + '<b style="font-size:12px">➕ Pôr outro tipo de objeto na lista</b>'
      + '<input type="search" data-lod352-busca placeholder="Buscar um tipo do catálogo (ex.: cadeira, mesa, armário)…" style="width:100%;box-sizing:border-box">'
      + '<div data-lod352-res style="display:flex;flex-direction:column;gap:2px;max-height:180px;overflow:auto"></div></div>';
  }
  function ligarAdicionar(raiz, redesenhar) {
    const inp = raiz.querySelector('[data-lod352-busca]'), res = raiz.querySelector('[data-lod352-res]'); if (!inp || inp._l352) return; inp._l352 = true;
    const mostrar = () => { const q = inp.value.trim().toLowerCase(); if (!q) { res.innerHTML = ''; return; } const L = todosTipos().filter((t) => (t + ' ' + rotuloTipo(t)).toLowerCase().indexOf(q) >= 0).slice(0, 40); res.innerHTML = L.length ? L.map((t) => '<button type="button" data-lod352-add="' + esc(t) + '" style="text-align:left;padding:4px 6px;border-radius:6px;border:1px solid rgba(148,163,184,.35);background:transparent;color:inherit;cursor:pointer" title="' + esc(t) + '">➕ ' + esc(rotuloTipo(t)) + ' <span style="opacity:.6">(' + esc(t) + ')</span></button>').join('') : '<span style="opacity:.7;font-size:12px">Nenhum tipo encontrado.</span>'; };
    inp.addEventListener('input', mostrar);
    raiz.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-lod352-add],[data-lod352-tirar]'); if (!b) return; const c = cfg(), ex = (c.tiposExtras352 || []).slice(), lista = (c.simplifiedObjectTypes || []).slice(), N = Object.assign({}, c.niveis351 || {}), rem = (c.tiposRemovidos354 || []).slice();
      if (b.dataset.lod352Add) { const t = b.dataset.lod352Add; if (ehFabrica(t)) { const k = rem.indexOf(t); if (k >= 0) rem.splice(k, 1); } else if (ex.indexOf(t) < 0) ex.push(t); if (lista.indexOf(t) < 0) lista.push(t); if (N[t] == null && !ehFabrica(t)) N[t] = 0.6; inp.value = ''; res.innerHTML = ''; }
      else { const t = b.dataset.lod352Tirar; const i = ex.indexOf(t); if (i >= 0) ex.splice(i, 1); const j = lista.indexOf(t); if (j >= 0) lista.splice(j, 1); if (ehFabrica(t)) { if (rem.indexOf(t) < 0) rem.push(t); } else delete N[t]; }
      await GOC().set({ tiposExtras352: ex, simplifiedObjectTypes: lista, niveis351: N, tiposRemovidos354: rem }); limparCache(); refazer();
      if (b.dataset.lod352Tirar) { const V = window.View3D, eng = V && V._engine; if (eng && eng._ready && V._map) (V._map.objects || []).filter((o) => o.tipo === b.dataset.lod352Tirar).forEach((o) => { LEVES.delete(o.id); try { eng.rebuildObjectIncremental(o); } catch (er) { /* ignora */ } }); }
      redesenhar && redesenhar();
    });
  }
  function linhasHtml(foco) {
    const c = cfg(), lista = c.simplifiedObjectTypes || [];
    return '<datalist id="lod351-marcas">' + NIVEIS.map((n) => '<option value="' + Math.round(n.v * 100) + '" label="' + esc(n.nome) + '"></option>').join('') + '</datalist>'
      + tiposLista().map(([g, r, extra]) => { const v = valor(g), vv = c.snap351 !== false ? snapV(v) : v; return '<div class="lod351-lin' + (foco === g ? ' foco' : '') + '" data-g="' + g + '" style="display:grid;grid-template-columns:auto 1fr;gap:2px 8px;align-items:center;padding:5px 6px;border-radius:6px;' + (foco === g ? 'background:rgba(37,99,235,.18);' : '') + '">'
        + '<label title="Simplificar este tipo (fora da lista = sempre detalhado)"><input type="checkbox" data-lista="' + g + '"' + (lista.indexOf(g) >= 0 ? ' checked' : '') + '> ' + esc(r) + (extra ? ' <button type="button" data-lod352-tirar="' + esc(g) + '" title="Tirar este tipo da lista" style="border:0;background:transparent;color:#f87171;cursor:pointer;padding:0 4px">✕</button>' : '') + '</label><b data-rot="' + g + '" style="text-align:right;font-size:12px">' + esc(nomeNivel(vv)) + ' · ' + Math.round(vv * 100) + ' %</b>'
        + '<input type="range" min="0" max="100" step="1" list="lod351-marcas" value="' + Math.round(vv * 100) + '" data-nivel="' + g + '" style="grid-column:1/-1;width:100%" title="0 % = Original (todos os detalhes) · 15 % Leve (sem arredondados) · 35 % Médio · 60 % Silhueta · 80 % Blocos principais (antes da caixa) · 100 % Caixa de 6 faces com textura"></div>'; }).join('')
      + '<div style="display:flex;justify-content:space-between;font-size:10.5px;opacity:.7;padding:0 6px">' + NIVEIS.map((n) => '<span title="' + esc(n.d) + '">' + esc(n.nome) + '</span>').join('') + '</div>';
  }
  function cabHtml() {
    const c = cfg();
    return '<label title="Liga o nível de detalhe: os tipos da lista nascem simplificados no Ver em 3D e ficam detalhados perto, dentro, editando ou ao clicar."><input type="checkbox" data-c="ativo"' + (c.ativo ? ' checked' : '') + '> Simplificar os objetos da lista (LOD)</label>'
      + '<label title="A barra pula para o nível mais próximo: Original, Leve, Médio, Silhueta, Blocos principais, Caixa. Desligado: qualquer valor (ajuste fino)."><input type="checkbox" data-c="snap351"' + (c.snap351 !== false ? ' checked' : '') + '> Encaixar nos níveis</label>'
      + '<label title="Até esta distância da câmera o objeto é montado com todos os detalhes (0 = só ao editar, ao entrar nele, ao clicar/E ou no Acessar o PC).">Detalhado a até <input type="number" min="0" max="20" step="0.5" value="' + (c.promoverM351 != null ? c.promoverM351 : 1.5) + '" data-c="promoverM351" style="width:60px"> m da câmera</label>'
      + '<label title="[352ª] Entre o detalhado e o simplificado: até esta distância o objeto é o de verdade (funciona: abrir a tampa, trocar peças, tela viva, cabos), com cada peça como uma caixa de 6 faces e as ventoinhas como discos (0 = sem este anel).">Peças simples (funciona) a até <input type="number" min="0" max="40" step="0.5" value="' + (c.promoverSimplesM352 != null ? c.promoverSimplesM352 : 4) + '" data-c="promoverSimplesM352" style="width:60px"> m</label>';
  }
  function ligar(raiz, aoMudar) {
    raiz.addEventListener('input', (e) => { const g = e.target.dataset.nivel; if (!g) return; let v = (+e.target.value || 0) / 100; if (cfg().snap351 !== false) { v = snapV(v); e.target.value = Math.round(v * 100); } const r = raiz.querySelector('[data-rot="' + g + '"]'); if (r) r.textContent = nomeNivel(v) + ' · ' + Math.round(v * 100) + ' %'; });
    raiz.addEventListener('change', async (e) => {
      const el = e.target, g = el.dataset.nivel, l = el.dataset.lista, k = el.dataset.c; if (!g && !l && !k) return;
      if (g) { let v = (+el.value || 0) / 100; if (cfg().snap351 !== false) v = snapV(v); await definirNivel(g, v); }
      else if (l) { const L = [...raiz.querySelectorAll('[data-lista]')].filter((x) => x.checked).map((x) => x.dataset.lista); await GOC().set({ simplifiedObjectTypes: L }); refazer(); }
      else if (k) { const v = el.type === 'checkbox' ? el.checked : Math.max(0, +el.value || 0); await GOC().set({ [k]: v }); if (k === 'ativo') refazer(); if (k === 'snap351') aoMudar && aoMudar(); }
    });
  }
  let jan = null;
  function abrirLOD(tipoFoco) {
    if (jan && jan.isConnected) jan.remove(); const foco = tipoFoco ? grupoDe(tipoFoco) : null;
    jan = document.createElement('div'); jan.className = 'lod350 lod351';
    jan.style.cssText = 'position:fixed;right:16px;top:90px;z-index:10090;width:min(400px,calc(100vw - 32px));max-height:calc(100vh - 110px);overflow:auto;background:var(--surface,#151a22);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px system-ui,sans-serif';
    const corpo = () => '<div class="cab" style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border,#334155);cursor:move;position:sticky;top:0;background:inherit"><b style="flex:1">📉 Nível de detalhe (LOD)</b><button type="button" data-x style="background:#dc2626;color:#fff;border:0;border-radius:5px;padding:2px 8px;cursor:pointer" title="Fechar">✕</button></div>'
      + '<div style="padding:10px;display:flex;flex-direction:column;gap:8px">' + cabHtml() + '<div data-linhas>' + linhasHtml(foco) + '</div>'
      + (tipoFoco && !foco ? '<div style="font-size:12px;opacity:.8">O tipo “' + esc(tipoFoco) + '” não está nos grupos simplificados (sempre detalhado).</div>' : '')
      + '<div style="font-size:11.5px;opacity:.75;line-height:1.35">Leve/Médio/Silhueta: o simplificador do SimplifyModifier do three.js (meshoptimizer) e, nos objetos de peças, o modelo remontado sem arredondados e sem peças miúdas. Blocos principais: as peças maiores como caixas (o monitor fica fino como ele é). Também nas <b>Configurações 3D › 📉 Nível de detalhe dos objetos</b>.</div><div data-est style="font-size:12px;opacity:.85"></div></div>';
    jan.innerHTML = corpo(); document.body.appendChild(jan); ['pointerdown', 'keydown', 'wheel'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    if (window.JanelaArrastavel) try { JanelaArrastavel.ligar(jan, jan.querySelector('.cab')); } catch (e) { /* ignora */ }
    jan.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) jan.remove(); });
    { const L0 = jan.querySelector('[data-linhas]'); if (L0) L0.insertAdjacentHTML('afterend', adicionarHtml()); }
    ligar(jan, () => { const L = jan.querySelector('[data-linhas]'); if (L) L.innerHTML = linhasHtml(foco); });
    ligarAdicionar(jan, () => { const L = jan.querySelector('[data-linhas]'); if (L) L.innerHTML = linhasHtml(foco); });
    const est = () => { const e = estado(), el = jan && jan.querySelector('[data-est]'); if (el) el.textContent = 'Agora: ' + e.leves + ' objetos simplificados (' + e.triangulosLeves.toLocaleString('pt-BR') + ' triângulos), ' + e.detalhados + ' detalhados por perto/uso · ' + e.modelos + ' modelos gerados.'; };
    est(); const iv = setInterval(() => { if (!jan || !jan.isConnected) { clearInterval(iv); return; } est(); }, 1000);
    return jan;
  }
  function injetarConfig3D() {
    const ref = document.getElementById('mc-precarga290'); if (!ref || document.getElementById('mc-lod351')) return;
    const d = document.createElement('details'); d.id = 'mc-lod351'; d.open = true; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(148,163,184,.35);border-radius:8px';
    d.innerHTML = '<summary title="[351ª] Uma barra por tipo da lista: de Original (todos os detalhes) a Caixa (6 faces). Os simplificados nascem leves no Ver em 3D e ficam detalhados perto, dentro, editando ou ao clicar."><b>📉 Nível de detalhe dos objetos (LOD)</b></summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">' + cabHtml() + '<div data-linhas>' + linhasHtml(null) + '</div></div>';
    ref.parentNode.insertBefore(d, ref); ['pointerdown', 'keydown'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation()));
    { const L0 = d.querySelector('[data-linhas]'); if (L0) L0.insertAdjacentHTML('afterend', adicionarHtml()); }
    ligar(d, () => { const L = d.querySelector('[data-linhas]'); if (L) L.innerHTML = linhasHtml(null); });
    ligarAdicionar(d, () => { const L = d.querySelector('[data-linhas]'); if (L) L.innerHTML = linhasHtml(null); });
  }
  setInterval(() => { try { injetarConfig3D(); if (window.OtimizacaoHibrida350 && OtimizacaoHibrida350.abrirLOD !== abrirLOD) OtimizacaoHibrida350.abrirLOD = abrirLOD; } catch (e) { /* ignora */ } }, 700);

  window.LOD351 = { abrirLOD, injetarConfig3D, NIVEIS, PADRAO, nivelDe, snapV, nomeNivel, razaoDe, blocosDe, definirNivel, refazer, promover, limparCache, estado, gerar, CACHE, LEVES, DET, ativo: () => !!cfg().ativo, malhaReduzida, triangulos, montarFonte };
})();
