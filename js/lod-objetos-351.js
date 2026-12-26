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
  /** [378ª] a pessoa escolheu um nível para este tipo na lista? (o nível de fábrica dos gabinetes é "caixa", mas eles já têm o próprio modelo leve) */
  function explicito378(obj) { const N = cfg().niveis351 || {}, g = obj && grupoDe(obj.tipo); return !!obj && (N[obj.tipo] != null || (!!g && N[g] != null)); }
  function nivelDe(obj) {
    const c = cfg(); if (!c.ativo || !obj || (window.Longe375 && Longe375.malhaCompleta())) return 0; if (obj.repol375 && obj.repol375.v != null) return 0;   /* [375ª M] nível próprio (Propriedades › 🔻): o objeto fica com todas as peças, só com menos polígonos */
    const g = grupoDe(obj.tipo); if (!g || ((c.simplifiedObjectTypes || []).indexOf(g) < 0 && !c.todosTipos353)) return 0;   /* [353ª] Modo leve: todos os tipos */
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
  /* [378ª] pedido: "Busque por z-fighting, faces invertidas, faces invisíveis, partes voando, partes incoerentes." Teclados e mouses do 2º andar apareciam em
     cima do telhado. Causa: o motor já manda a altura pronta (piso + elevação + laje) e a elevação era somada outra vez aqui; a malha leve, que é uma só por
     modelo, ficava com o desconto da elevação do PRIMEIRO objeto montado, e todos os que estavam noutra altura saíam deslocados pela diferença. */
  function referencial(T, obj, baseY) { const m = new T.Matrix4().makeRotationY(rotY(obj.angulo)); m.setPosition(obj.x, +baseY || 0, obj.y); return m; }
  function montarFonte(eng, def, obj, perfil, baseY, nivelOD) {
    const T = eng.THREE, raiz = new T.Group(), F = motorFalso(eng, raiz), OD = window.ObjDet;
    const anterior = OD ? OD._lod351 : 0; if (OD) OD._lod351 = nivelOD || 0;
    try { def.buildMesh3D(F, obj, perfil, baseY, false, 0); try { if (def.aplicarMaterial) def.aplicarMaterial(F, obj, raiz.children.slice()); else if (F._applyObjMaterialOverride) F._applyObjMaterialOverride(obj, 0);   /* [375ª N] sem gancho próprio, a cor do objeto entra aqui, pelo mesmo passe do motor */ } catch (e) { /* ignora */ } }
    finally { if (OD) OD._lod351 = anterior; }
    raiz.updateMatrixWorld(true);
    const inv = referencial(T, obj, baseY).invert(), sup = new T.Group(); sup.matrixAutoUpdate = false; sup.matrix.copy(inv); sup.add(raiz);
    const W = new T.Group(); W.add(sup); W.updateMatrixWorld(true);
    return W;   /* W: o modelo no referencial do objeto (origem no pé, frente +z) */
  }

  // ─────────────────────────── 3) peças → malha colorida ───────────────────────────
  const corTex = new Map();
  function corMedia(T, mat) {
    const c = new T.Color(mat && mat.color ? mat.color : 0x888888); if (mat && mat.metalness > 0.02 && !mat.envMap) c.multiplyScalar(Math.max(0.04, 1 - mat.metalness));   /* [378ª] metal sem mapa de ambiente é escuro no material original: a versão simplificada saía clara */
    const tx = mat && mat.map; if (!tx || !tx.image) return c;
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
      const c = corMedia(T, mat), P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, nInst = m.isInstancedMesh ? m.count : 1, C = mat && mat.vertexColors ? m.geometry.attributes.color : null;   /* [378ª] peça com a cor gravada nos vértices (gabinetes, figuras) saía branca na versão simplificada */
      for (let k = 0; k < nInst; k++) {
        m4.multiplyMatrices(invW, m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(k, mi); m4.multiply(mi); }
        for (let t = 0; t + 2 < n; t += 3) for (let j = 0; j < 3; j++) { const vi = I ? I.getX(t + j) : t + j; p.fromBufferAttribute(P, vi).applyMatrix4(m4); pos.push(p.x, p.y, p.z); if (C) cor.push(c.r * C.getX(vi), c.g * C.getY(vi), c.b * C.getZ(vi)); else cor.push(c.r, c.g, c.b); }
      }
    });
    return { pos: new Float32Array(pos), cor: new Float32Array(cor) };
  }
  /** solda vértices iguais (posição a 0,1 mm + cor) → indexada */
  function soldar(tri) {
    const n = tri.pos.length / 3, mapa = new Map(), idx = new Uint32Array(n), P = [], C = []; const q = (v) => Math.round(v * 10000);
    for (let i = 0; i < n; i++) {
      const k = q(tri.pos[i * 3]) + ',' + q(tri.pos[i * 3 + 1]) + ',' + q(tri.pos[i * 3 + 2]) + '|' + Math.round(tri.cor[i * 3] * 512) + ',' + Math.round(tri.cor[i * 3 + 1] * 512) + ',' + Math.round(tri.cor[i * 3 + 2] * 512);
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
    const M = await meshopt(); if (!M) return null;
    /* [377ª] até 9 mil triângulos usa o repoligonador fino (uma aresta por vez): não abre buraco onde a malha era fechada */
    const X = window.RepolFino377, N = window.RepolNucleo375, n0 = tri.pos.length / 9; if (X && N && n0 > 12 && n0 <= 9000) try {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(tri.pos, 3)); g.setAttribute('color', new T.BufferAttribute(tri.cor, 3)); g.computeVertexNormals(); const p = N.preparar({ geometry: g, material: { vertexColors: true } });
      if (p) { const i = { p, esc: 1, n: 1, func: false, m: null }, O = { itens: [i], S: p.S, tris: p.tris }, r = X.procurar(O, Math.max(12, Math.floor(p.tris * razao)), 0.012 + (v || 0) * 0.07); let q = X.pronta(T, i, r, O, true); if (q.index) q = q.toNonIndexed(); q.computeVertexNormals(); q.computeBoundingBox(); q.computeBoundingSphere(); if (q.attributes.position.count) return q; }
    } catch (e) { console.warn('[377ª] malha do LOD', e); }
    const s = soldar(tri), alvo = Math.max(12, Math.floor(s.idx.length / 3 * razao)) * 3;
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
      const ar = b.clone().sub(a).cross(d.clone().sub(a)).length() / 2, ck = Math.round(s.cor[s.idx[t] * 3] * 1024) + ',' + Math.round(s.cor[s.idx[t] * 3 + 1] * 1024) + ',' + Math.round(s.cor[s.idx[t] * 3 + 2] * 1024); c.area.set(ck, (c.area.get(ck) || 0) + ar);
    }
    const L = [...comp.values()].map((c) => { const t = c.b.getSize(new T.Vector3()), vol = Math.max(t.x, 0.002) * Math.max(t.y, 0.002) * Math.max(t.z, 0.002); let best = null, ba = -1; c.area.forEach((a, k) => { if (a > ba) { ba = a; best = k; } }); const cc = best.split(',').map((x) => +x / 1024)   /* [375ª N] era 1/32: o cinza-escuro virava azul-marinho */; return { b: c.b, vol, cor: cc }; }).sort((a, b) => b.vol - a.vol);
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
    /* [375ª M] a cadeira virava uma placa: a "maior peça" era o encosto e a caixa ficava com a espessura dele. A caixa fina vale quando uma peça domina
       o objeto (≥ 60 % do volume dos blocos, como a tela do monitor); sem uma peça que domine, a caixa é a do objeto inteiro */
    if (principais && principais.length && principais[0].vol >= 0.6 * principais.reduce((s, c) => s + c.vol, 0)) { const b0 = principais[0].b, bt = new T.Box3(); principais.forEach((c) => bt.union(c.b)); const bx = new T.Box3(new T.Vector3(b0.min.x, bt.min.y, b0.min.z), new T.Vector3(b0.max.x, bt.max.y, b0.max.z)); const t = bx.getSize(new T.Vector3()); if (t.x > 0.005 && t.z > 0.005) cx = { tam: new T.Vector3(t.x, Math.max(t.y, 0.01), t.z), centro: bx.getCenter(new T.Vector3()) }; }
    let it; try { it = A.assar(eng, W, cx, { vazado: true }); } catch (e) { return null; }
    const g = it.geo.clone(); g.scale(cx.tam.x, cx.tam.y, cx.tam.z); g.translate(cx.centro.x, cx.centro.y, cx.centro.z); g.computeBoundingBox(); g.computeBoundingSphere();
    it.mat.userData.compartilhado = true; if (it.mat.map) it.mat.map.userData = Object.assign({}, it.mat.map.userData, { compartilhado: true });
    return { geo: g, mat: it.mat, rt: it.rt };
  }

  // ─────────────────────────── 4) cache de malhas leves (uma por modelo) ───────────────────────────
  const CACHE = new Map(); let matCores = null;
  const matVC = (T) => { if (!matCores) { matCores = new T.MeshLambertMaterial({ vertexColors: true }); matCores.userData.compartilhado = true; matCores.userData.lod351 = true; } return matCores; };
  function chave(obj, v) { const pc = obj.pc || {}, p = pc.pecas || {}; return [obj.tipo, obj.modelo || '', p.gabinete || pc.gabinete || '', obj.cor || '', (+obj.largura || 0).toFixed(3), (+obj.profundidade || 0).toFixed(3), (+obj.altura || 0).toFixed(3), obj.semY0 ? 1 : 0, typeof obj.elevacao === 'number' ? 1 : 0, pc.tampaAberta ? 1 : 0, JSON.stringify(obj.abertos || {}), Math.round(v * 20)].join('|'); }
  function gerar(eng, def, obj, perfil, baseY, v) {
    const T = eng.THREE, k = chave(obj, v); let a = CACHE.get(k); if (a && a.eng === eng) return a; if (a) { try { if (a.rt) a.rt.dispose(); } catch (e) { /* ignora */ } CACHE.delete(k); }   /* 3D reaberto: a textura assada era do motor anterior */
    const OD = window.ObjDet, ehOD = !!(OD && OD.REG && OD.REG[obj.tipo]);
    a = { k, v, geo: null, mat: matVC(T), proxies: new Set(), pronto: false, tris: 0, eng }; CACHE.set(k, a);
    const nivelOD = ehOD && v > 0 && v < 0.9 ? (v >= 0.35 ? 2 : 1) : 0;
    let W; try { W = montarFonte(eng, def, obj, perfil, baseY, nivelOD); } catch (e) { console.warn('[LOD 351] montar o modelo', obj.tipo, e); CACHE.delete(k); return null; }
    const tri = triangulos(T, W); a.trisOrig = tri.pos.length / 9;
    a.func = false; a.so378 = true; try { W.traverse((n) => { const u = n.userData; if (!u || !(u.odMovel || u.parte != null || u.pcParte || u.parte366 != null || u.odGira || u.peca366 != null || u.impParte != null)) return; a.func = true; if (typeof u.parte !== 'string' || u.parte.indexOf('f378:') !== 0) a.so378 = false; }); } catch (e) { /* ignora */ }   /* [377ª] tem peça que se usa? (dica do E) · [379ª] so378: só as do Func378, que pede as peças sozinho */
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
    const mesh = new T.Mesh(a.geo, a.mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.lod351 = a.k; g.add(mesh);
    /* [375ª N] sala de PCs do mapa de exemplo: impressoras brancas, monitores e teclados apareciam PRETOS no nível "Blocos"/"Caixa". Causa: a malha
       leve já traz as cores do modelo nos vértices (ou na textura) e o material é UM só para todos; depois da montagem, o passe de cor do motor
       pintava esse material com a cor do último objeto montado (a do mouse, quase preta) e multiplicava todas as outras por ela. */
    mesh.userData.semTinta = true; a.proxies.add(mesh);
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
  /* [375ª J] "Certifique-se de que (nos 3 submodelos) a sistemática de colocar e tirar peças, ligar/desligar cabos, abrir/fechar e olhar por dentro
     estão funcionando": não estavam com o nível de detalhe "Caixa/Blocos" dos gabinetes. CAUSA: o gabinete ABERTO (e o de modelo Detalhado)
     também era trocado pela malha única do nível de detalhe — sem peças, sem portas e sem encaixes para clicar; só voltava por 30 s depois
     de um clique ou E e então virava bloco de novo com a tampa aberta. Gabinete aberto, em uso ou "Detalhado" fica sempre com as peças. */
  function gabineteEmUso375(o) { const G = window.GabineteSimples365; try { if (G && G.elegivel(o)) return !!G.precisaDetalhe(o); if (o.tipo !== 'pc_mini' && !/^gabinete2?$/.test(o.tipo)) return false; const X = window.GabineteMexer375, m = X && X.ativo, pc = o.pc || {}, ab = o.abertos || {}; return !!(m && m.id === o.id) || !!(pc.tampaAberta || pc.tampaDirAberta || pc.frenteFora) || Object.keys(ab).some((k) => ab[k]); } catch (e) { return false; } }
  /* ───────── [378ª] ANIMAÇÃO EM QUALQUER NÍVEL ─────────
   * Pedido (literal): "As animações devem funcionar independente de nível de detalhe. Claro que um nível acima da caixa, ainda sim conforme o que seja
   * possível."
   * CAUSA: do "Leve" aos "Blocos principais" o objeto virava UMA malha só — sem as peças que giram, abrem ou andam, a animação parava (relógio, ventilador,
   * motor, bicho, porta de armário…). Agora o objeto que tem alguma parte viva é montado com TODAS as peças e o repoligonador (js/repoligonador-375.js)
   * baixa os polígonos de cada uma até o nível pedido: a hierarquia, os eixos e os ossos continuam os mesmos, então tudo o que se mexia se mexe. Só a
   * "Caixa" (6 faces com a foto do objeto) continua parada. O que não tem parte viva segue como malha única. */
  const VIDA378 = new Map(), PECAS378 = new Map();   /* tipo|modelo → tem parte viva? ; id → nível pedido, com as peças */
  const RE_VIDA378 = /^(od(Gira|Movel)|giro282|anim|gira|vida|motor|ossos|esqueleto|parte|pcParte|impParte|peca366|parte366|bone|mixer|tick)/i;
  /* [378ª] "As animações devem funcionar independente de nível de detalhe": medido nos 63 tipos que se mexem sozinhos, 18 paravam no nível Médio (tambores das
     lavadoras industriais, relógio e sinos das torres e igrejas, formigas, tela do painel de depuração, gente da sede). CAUSA: o que os move é um sistema
     próprio, ligado pelo `depois` do modelo ou por uma marca de rodada (formiga361…), e não uma peça com nome de parte viva — e o objeto virava malha única. */
  const NEUTRO378 = /^(od(Tipo|Modelo|ObjId)|infraTipo|pick|tinta|sem|objRef|lod|repol|caixa378|tubo378|_|x0|uv|cor|mat|assad|cel|sombra|casca320|lado320)/i;
  function temSistema378(o) { try { const d = window.ObjDet && ObjDet.REG[o.tipo], md = d && d.modelos && (d.modelos[ObjDet.modeloDe ? ObjDet.modeloDe(o) : o.modelo] || d.modelos[o.modelo] || d.modelos[d.padrao]); return !!(md && md.depois); } catch (e) { return false; } }
  function temVida378(nos) {
    for (const r of nos) { let ok = false; r.traverse((n) => { if (ok) return; if (n.isBone || n.isSkinnedMesh || n.isPoints || (n.morphTargetInfluences && n.morphTargetInfluences.length)) { ok = true; return; } const u = n.userData; if (u) for (const k in u) if ((RE_VIDA378.test(k) || (/\d{3}$/.test(k) && !NEUTRO378.test(k))) && u[k] != null && u[k] !== false) { ok = true; return; } }); if (ok) return true; } return false;
  }
  const chVida378 = (o) => o.tipo + '|' + (o.modelo || '');
  function instalarMotor() {
    const OT = window.ObjectTypes; if (!OT || !OT.tryBuildMesh3D || OT._lod351) return !!(OT && OT._lod351);
    OT._lod351 = true; const t0 = OT.tryBuildMesh3D;
    OT.tryBuildMesh3D = function (engine, obj, perfil, baseY, wf, cw) {
      try {
        /* [352ª] "Peças simples": o objeto de verdade montado com as peças simplificadas (nível 0,08 do tipo, ou o anel 'simples' ao redor) */
        if (!wf && obj && ehPrincipal(engine)) { const d = DET.get(obj.id), v = nivelDe(obj); if ((d && d.motivo === 'simples') || (!d && v > 0.001 && v < 0.12)) { LEVES.delete(obj.id); if (!d) SIMPLESN.set(obj.id, obj); return comPecasSimples(() => t0.apply(this, arguments)); } }
        if (obj) SIMPLESN.delete(obj.id);
        if (obj) PECAS378.delete(obj.id);
        const v378 = !wf && obj && ehPrincipal(engine) && !querDetalhe(obj) ? nivelDe(obj) : 0;
        if (v378 >= 0.12 && v378 < 0.9 && !obj.repol375 && window.Repol375 && VIDA378.get(chVida378(obj)) !== false && !/^(gabinete2?|pc_mini|pc_laboratorio)$/.test(obj.tipo)) {
          const n0 = engine._group ? engine._group.children.length : 0, np = engine.pickables.length, nm = engine._pickMeshes.length, r = t0.apply(this, arguments);
          if (!r) return r; const novos = engine._group.children.slice(n0); let viva = VIDA378.get(chVida378(obj)); if (viva === undefined) { viva = temSistema378(obj) || temVida378(novos); VIDA378.set(chVida378(obj), viva); }
          if (viva) { PECAS378.set(obj.id, { v: v378, o: obj }); LEVES.delete(obj.id); return true; }   /* o repoligonador baixa os polígonos de cada peça logo a seguir (posMontagem) */
          novos.forEach((n) => { engine._group.remove(n); }); engine.pickables.length = np; engine._pickMeshes.length = nm;   /* sem parte viva: vira a malha única, como sempre */
        }
        if (!wf && obj && ehPrincipal(engine) && !querDetalhe(obj) && nivelDe(obj) >= 0.12 && !gabineteEmUso375(obj)) {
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
  /** [377ª] "Os objetos que estiverem na lista devem continuar funcionando (tanto quanto for possível)": o primeiro E só pedia o objeto detalhado, que chegava
   *  150 ms depois, e era preciso apertar E de novo. Agora as peças de verdade entram na hora e o mesmo E já abre, liga ou gira a peça mirada. */
  function promoverJa(id, motivo) {
    const r = LEVES.get(id), V = window.View3D, eng = V && V._engine; promover(id, 30, motivo || 'clique'); if (!r || !eng || !eng._ready) return false;
    LEVES.delete(id); try { eng.rebuildObjectIncremental(r.obj); (eng._group ? eng._group.children : []).slice(-12).forEach((n) => n.updateMatrixWorld(true)); } catch (e) { return false; } return true;
  }
  (function dicaE(n) {
    const I = window.Interacao; if (!I || !I.registrar) { if (n < 200) setTimeout(() => dicaE(n + 1), 300); return; }
    I.registrar({ id: 'lod377', prioridade: -50, alvo(m, view) {
      const o = m && m.obj, r = o && LEVES.get(o.id); if (!r || !r.a || !r.a.func || (r.a.so378 && window.Func378 && Func378.ficha(o))) return null;
      return { rotulo: 'usar (mostrado simplificado pela lista do LOD: as peças aparecem ao usar)', executar: () => { if (!promoverJa(o.id)) return; const L = I.resolverTodos(view).filter((x) => x.id !== 'lod377'); if (L.length === 1) L[0].executar(); else if (L.length && I.abrirEscolha) I.abrirEscolha(view, L); } };
    } });
  })(0);
  const SEM_CAIXA375 = window.SEM_CAIXA375 = window.SEM_CAIXA375 || {};
  /* [375ª N] "um computador podendo se comunicar com o outro": o monitor com imagem e a impressora trabalhando mostram o que está acontecendo, e a
     malha leve não tem tela viva nem folha saindo. Com sinal (ou com trabalho na fila), a até 8 m, são montados de verdade. */
  const comSinal375 = (o) => { const S = window.PCSim, V = window.View3D; try { const e = S && V && V._map && S.estadoDe(V._map, o); return e && e.sinal ? 8 : 0; } catch (e) { return 0; } };
  ['pc_monitor', 'pc_monitor_s16', 'pc_monitor_a16', 'pc_monitor_a20', 'pc_monitor_h17'].forEach((t) => { SEM_CAIXA375[t] = comSinal375; });
  const imprimindo375 = (o) => (o.impressora && (((o.impressora.fila || []).length) || o.impressora.atolada) ? 8 : 0);
  function passo() {
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng._ready || !V._camera || !V._container || !V._container.isConnected) { if (LEVES.size) LEVES.clear(); if (PECAS378.size) PECAS378.clear(); return; }
    /* [363ª] "Nem os objetos com mais detalhes ficarem se transformando em caixa toda hora": com "⛔ Nada muda sozinho" (Configurações 3D ›
       🎯 Campos adaptativos, padrão ligado) os objetos NÃO trocam de nível pela distância da câmera (cada troca remontava o objeto — um PC
       detalhado tem ~1.000 malhas — e travava o andar); só ao clicar/E, editar, entrar no objeto ou acessar o PC. */
    const semTroca363 = !!(window.MapConfig && MapConfig._cache && MapConfig._cache.adaptTudoDesligado363 !== false);
    const c = cfg(), cam = V._camera, d0 = semTroca363 ? 0 : Math.max(0, +(c.promoverM351 != null ? c.promoverM351 : 1.5)), agora = performance.now();
    const painel = document.querySelector('.map2d-props-panel'), idPainel = painel && painel.isConnected ? (V._painelObj351 || null) : null;
    const imersao = window.PCImersao && PCImersao._im && PCImersao._im.fase !== 'voltando' ? PCImersao._im.pcId : null, telaIm = imersao ? PCImersao._im.telaId : null;   /* [352ª] a tela usada no acesso também */
    const d1 = semTroca363 ? 0 : Math.max(0, +(c.promoverSimplesM352 != null ? c.promoverSimplesM352 : 4));   /* [352ª] anel das "Peças simples" (0 = sem) */
    const quer = (o, g, semDET, folga) => {
      if (idPainel && o.id === idPainel) return 'editando'; if (imersao && (o.id === imersao || o.id === telaIm)) return 'acessando';
      /* [379ª] "As animações devem funcionar independente de nível de detalhe": o que está funcionando (Func378) fica com as peças de verdade até parar */
      const F9 = window.Func378; if (F9 && F9.ativos.size && F9.ativos.has(o.id) && Math.abs(o.x - cam.x) < 45 && Math.abs(o.y - cam.z) < 45) return 'usando';
      if (!semDET) { const d = DET.get(o.id); if (d && agora < d.ate) return d.motivo; }
      const dx = o.x - cam.x, dz = o.y - cam.z, base = g ? g.position.y : (+o.elevacao || 0), dy = (base + 0.25) - cam.y, dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      /* [375ª E] "Verifique se para de funcionar, dependendo das configurações aplicadas nas 'configurações 3D'": parava. No Modo leve (e no perfil
         com caixas) o Cinematógrafo e a Bíblia viravam CAIXA e, com "⛔ Nada muda sozinho" ligado (padrão), continuavam caixa mesmo com a câmera
         a 1 m: sem filme e sem texto. Os tipos com conteúdo que se lê ou se assiste registram aqui o raio em que são montados de verdade (número
         em metros, ou função do objeto); a troca é só de ida (caixa → objeto), então nada fica indo e voltando. */
      const sc = SEM_CAIXA375[o.tipo] || (o.impressora ? imprimindo375 : null); if (sc) { if (semTroca363 && folga === 'perto') return 'perto'; const r = typeof sc === 'function' ? +sc(o) || 0 : +sc; if (r > 0 && dist < r + (folga === 'perto' ? 1 : 0)) return 'perto'; }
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
    PECAS378.forEach((q, id) => { if (excedeu353()) return; const m = quer(q.o, null); if (m && m !== 'simples') { const dA = DET.get(id); DET.set(id, { ate: Math.max(agora + 1500, dA ? dA.ate : 0), motivo: m }); PECAS378.delete(id); try { eng.rebuildObjectIncremental(q.o); } catch (e) { /* ignora */ } feitos++; ultRebuild = agora; } });   /* [378ª] com peças simplificadas: editando, usando ou perto, volta ao detalhe cheio */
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
        if (d.motivo === 'clique' && Math.hypot(o.x - cam.x, o.y - cam.z) < 5) { d.ate = agora + 1500; return; }   /* [377ª] usado há pouco e ainda perto: continua com as peças (não vira caixa na frente de quem está usando) */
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
  function aoInteragir(ja) { const c = cfg(); if (c.promoteOnInteract === false) return; const V = window.View3D; if (!V || !V._engine || !window.Interacao || !Interacao.mira) return; try { const m = Interacao.mira(V, 60); if (m && m.obj && LEVES.has(m.obj.id)) { if (ja) promoverJa(m.obj.id, 'clique'); else promover(m.obj.id, 30, 'clique'); } } catch (e) { /* ignora */ } }
  document.addEventListener('pointerdown', (e) => { const V = window.View3D, cv = V && V._engine && (V._engine.canvas || (V._engine.renderer && V._engine.renderer.domElement)); if (cv && e.target === cv) setTimeout(() => aoInteragir(false), 0); }, true);
  document.addEventListener('keydown', (e) => { if (e.code === 'KeyE' && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) aoInteragir(true); }, true);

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
    try { if (window.LodAberturas375) LodAberturas375.refazer(); } catch (e) { /* ignora */ }   /* [375ª C] portas e janelas não estão em map.objects */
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
      + '<div class="lod375-rol">' + tiposLista().map(([g, r, extra]) => { const v = valor(g), vv = c.snap351 !== false ? snapV(v) : v; return '<div class="lod351-lin' + (foco === g ? ' foco' : '') + '" data-g="' + g + '" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;align-items:center;padding:5px 6px;border-radius:6px;' + (foco === g ? 'background:rgba(37,99,235,.18);' : '') + '">'
        + '<label class="lod375-l" title="' + esc(r) + ' — simplificar este tipo (fora da lista = sempre detalhado)"><input type="checkbox" data-lista="' + g + '"' + (lista.indexOf(g) >= 0 ? ' checked' : '') + '> <span class="lod375-n"><span>' + esc(r) + '</span></span>' + (extra ? ' <button type="button" data-lod352-tirar="' + esc(g) + '" title="Tirar este tipo da lista" style="border:0;background:transparent;color:#f87171;cursor:pointer;padding:0 4px">✕</button>' : '') + '</label><b data-rot="' + g + '" style="text-align:right;font-size:12px;white-space:nowrap">' + esc(nomeNivel(vv)) + ' · ' + Math.round(vv * 100) + ' %</b>'
        + '<input type="range" min="0" max="100" step="1" list="lod351-marcas" value="' + Math.round(vv * 100) + '" data-nivel="' + g + '" style="grid-column:1/-1;width:100%" title="0 % = Original (todos os detalhes) · 15 % Leve (sem arredondados) · 35 % Médio · 60 % Silhueta · 80 % Blocos principais (antes da caixa) · 100 % Caixa de 6 faces com textura"></div>'; }).join('') + '</div>'
      + '<div style="display:flex;justify-content:space-between;font-size:10.5px;opacity:.7;padding:0 6px">' + NIVEIS.map((n) => '<span title="' + esc(n.d) + '">' + esc(n.nome) + '</span>').join('') + '</div>';
  }
  /* [375ª D] "faça algum jeito para quando o nome do objeto for muito grande não acabe por expremer o tipo de simplificação no canto [...] A
     animação de ir indo para o lado, depois [parando] e voltando para o início" — a coluna do nome encolhe (minmax(0,1fr)) e a do nível não;
     o nome que não cabe desliza até o fim, para e volta. "controle para controlar quantos itens da lista aparecem sem surgir uma barra de
     rolagem vertical [...] Por padrão, 5" — a altura é medida nas próprias linhas (soma das N primeiras), então cabe exatamente N. */
  function css375() {
    if (document.getElementById('lod375-css')) return; const s = document.createElement('style'); s.id = 'lod375-css';
    s.textContent = '.lod375-l{display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden}.lod375-l>input,.lod375-l>button{flex:0 0 auto}.lod375-n{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap}.lod375-n>span{display:inline-block}'
      + '.lod375-n.longo>span{animation:lod375v var(--t,6s) ease-in-out infinite}.lod375-n.longo:hover>span{animation-play-state:paused}'
      + '@keyframes lod375v{0%,15%{transform:translateX(0)}50%,72%{transform:translateX(var(--d,0))}95%,100%{transform:translateX(0)}}@media (prefers-reduced-motion:reduce){.lod375-n.longo>span{animation:none}.lod375-n{text-overflow:ellipsis}}'
      + '.lod375-rol{overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}';
    document.head.appendChild(s);
  }
  const visiveis375 = () => Math.max(1, Math.min(50, Math.round(+cfg().itensVisiveis375 || 5)));
  function medir375(raiz) {
    const r = raiz && raiz.querySelector('.lod375-rol'); if (!r || !r.offsetWidth) return; css375();
    const ls = r.children, n = visiveis375(); let h = '';
    if (ls.length > n) h = (ls[n].offsetTop - ls[0].offsetTop) + 'px';   /* topo da linha N+1 = altura exata das N primeiras */
    if (r.style.maxHeight !== h) r.style.maxHeight = h;
    const sig = r.clientWidth + '|' + ls.length + '|' + n; if (r._sig375 === sig) return; r._sig375 = sig;
    r.querySelectorAll('.lod375-n').forEach((x) => { const d = x.firstChild.offsetWidth - x.clientWidth, l = d > 1; x.classList.toggle('longo', l); if (l) { x.style.setProperty('--d', -(d + 2) + 'px'); x.style.setProperty('--t', Math.max(5, 4 + d / 25) + 's'); } });
  }
  setInterval(() => { document.querySelectorAll('#mc-lod351, .lod351').forEach(medir375); }, 400);
  function cabHtml() {
    const c = cfg();
    return '<label title="Liga o nível de detalhe: os tipos da lista nascem simplificados no Ver em 3D e ficam detalhados perto, dentro, editando ou ao clicar."><input type="checkbox" data-c="ativo"' + (c.ativo ? ' checked' : '') + '> Simplificar os objetos da lista (LOD)</label>'
      + '<label title="A barra pula para o nível mais próximo: Original, Leve, Médio, Silhueta, Blocos principais, Caixa. Desligado: qualquer valor (ajuste fino)."><input type="checkbox" data-c="snap351"' + (c.snap351 !== false ? ' checked' : '') + '> Encaixar nos níveis</label>'
      + '<label title="Até esta distância da câmera o objeto é montado com todos os detalhes (0 = só ao editar, ao entrar nele, ao clicar/E ou no Acessar o PC).">Detalhado a até <input type="number" min="0" max="20" step="0.5" value="' + (c.promoverM351 != null ? c.promoverM351 : 1.5) + '" data-c="promoverM351" style="width:60px"> m da câmera</label>'
      + '<label title="Entre o detalhado e o simplificado: até esta distância o objeto é o de verdade (funciona: abrir a tampa, trocar peças, tela viva, cabos), com cada peça como uma caixa de 6 faces e as ventoinhas como discos (0 = sem este anel).">Peças simples (funciona) a até <input type="number" min="0" max="40" step="0.5" value="' + (c.promoverSimplesM352 != null ? c.promoverSimplesM352 : 4) + '" data-c="promoverSimplesM352" style="width:60px"> m</label>'
      + '<label title="Quantos objetos da lista aparecem de uma vez. Com mais do que isso, a lista ganha barra de rolagem; a altura é a de exatamente este número de itens.">Itens visíveis na lista <input type="number" min="1" max="50" step="1" value="' + visiveis375() + '" data-c="itensVisiveis375" style="width:60px"></label>';
  }
  function ligar(raiz, aoMudar) {
    raiz.addEventListener('input', (e) => { const g = e.target.dataset.nivel; if (!g) return; let v = (+e.target.value || 0) / 100; if (cfg().snap351 !== false) { v = snapV(v); e.target.value = Math.round(v * 100); } const r = raiz.querySelector('[data-rot="' + g + '"]'); if (r) r.textContent = nomeNivel(v) + ' · ' + Math.round(v * 100) + ' %'; });
    raiz.addEventListener('change', async (e) => {
      const el = e.target, g = el.dataset.nivel, l = el.dataset.lista, k = el.dataset.c; if (!g && !l && !k) return;
      if (g) { let v = (+el.value || 0) / 100; if (cfg().snap351 !== false) v = snapV(v); await definirNivel(g, v); }
      else if (l) { const L = [...raiz.querySelectorAll('[data-lista]')].filter((x) => x.checked).map((x) => x.dataset.lista); await GOC().set({ simplifiedObjectTypes: L }); refazer(); }
      else if (k) { const v = el.type === 'checkbox' ? el.checked : k === 'itensVisiveis375' ? (el.value = Math.max(1, Math.min(50, Math.round(+el.value) || 5))) : Math.max(0, +el.value || 0); await GOC().set({ [k]: v }); if (k === 'ativo') refazer(); if (k === 'snap351') aoMudar && aoMudar(); }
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
    d.innerHTML = '<summary title="Uma barra por tipo da lista: de Original (todos os detalhes) a Caixa (6 faces). Os simplificados nascem leves no Ver em 3D e ficam detalhados perto, dentro, editando ou ao clicar."><b>📉 Nível de detalhe dos objetos (LOD)</b></summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">' + cabHtml() + '<div data-linhas>' + linhasHtml(null) + '</div></div>';
    ref.parentNode.insertBefore(d, ref); ['pointerdown', 'keydown'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation()));
    { const L0 = d.querySelector('[data-linhas]'); if (L0) L0.insertAdjacentHTML('afterend', adicionarHtml()); }
    ligar(d, () => { const L = d.querySelector('[data-linhas]'); if (L) L.innerHTML = linhasHtml(null); });
    ligarAdicionar(d, () => { const L = d.querySelector('[data-linhas]'); if (L) L.innerHTML = linhasHtml(null); });
  }
  setInterval(() => { try { injetarConfig3D(); if (window.OtimizacaoHibrida350 && OtimizacaoHibrida350.abrirLOD !== abrirLOD) OtimizacaoHibrida350.abrirLOD = abrirLOD; } catch (e) { /* ignora */ } }, 700);

  /* [374ª E] "Verifique se a janela exibida por ele está conforme o que os controles de LOD do 'Ver em 3D' oferecem [...] Deve ser espelho, ou
     seja, mexem nas mesmas configurações, só que por acessos (janelas) diferentes." — a janela 📉 LOD (Acessar modelos, propriedades) e a seção
     das Configurações 3D são o mesmo conteúdo; com as duas abertas, o que muda numa aparece na outra (sem refazer o campo que está em uso). */
  const assin374 = () => { const c = cfg(); return JSON.stringify([c.ativo, c.snap351, c.simplifiedObjectTypes, c.niveis351, c.tiposExtras352, c.tiposRemovidos354]); };
  setInterval(() => {
    const cs = [...document.querySelectorAll('#mc-lod351, .lod351')]; if (cs.length < 1) return; const sig = assin374(), c = cfg();
    cs.forEach((box) => {
      if (box.contains(document.activeElement) && document.activeElement !== document.body && /INPUT|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox') return;
      box.querySelectorAll('input[data-c]').forEach((i) => { const k = i.dataset.c; if (i.type === 'checkbox') { const v = k === 'snap351' ? c.snap351 !== false : !!c[k]; if (i.checked !== v) i.checked = v; } else if (c[k] != null && String(i.value) !== String(c[k]) && document.activeElement !== i) i.value = c[k]; });
      if (box._sig374 === undefined) { box._sig374 = sig; return; }
      if (box._sig374 !== sig) { box._sig374 = sig; const L = box.querySelector('[data-linhas]'); if (L) { const foco = (L.querySelector('.lod351-lin.foco') || {}).dataset; L.innerHTML = linhasHtml(foco && foco.g || null); } }
    });
  }, 800);
  window.LOD351 = { nivelPecas378: (o) => { const q = o && PECAS378.get(o.id); return q ? q.v : 0; }, VIDA378, gabineteEmUso375, abrirLOD, injetarConfig3D, NIVEIS, PADRAO, nivelDe, explicito378, snapV, nomeNivel, razaoDe, blocosDe, definirNivel, refazer, promover, promoverJa, limparCache, estado, gerar, CACHE, LEVES, DET, ativo: () => !!cfg().ativo, malhaReduzida, triangulos, montarFonte, blocos, blocosDe, caixa, matVC, todosTipos, rotuloTipo };   /* [375ª C] usados por lod-aberturas-375.js e raio-375.js */
})();
