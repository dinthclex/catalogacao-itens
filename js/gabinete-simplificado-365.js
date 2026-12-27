/* ============================================================================================================================================
 * js/gabinete-simplificado-365.js — [365ª rodada, lote 3] MODELO SIMPLIFICADO (PADRÃO) DOS GABINETES E PCs (window.GabineteSimples365)
 *
 * Pedido (resumo): "Para todos os Gabinete e PC com mais de 2000 faces, adicione na janela de propriedades uma opção para controlar esse nível
 * de detalhe do seu modelo. Faça um modelo mais simplista, substituindo a grelha de furos da parte de trás e nas laterais por uma textura com
 * as partes dos furos transparentes, remova cantos arredondados [...] Use mergeGeometries nas partes estáticas do gabinete. Por padrão deve
 * ficar ativo esse segundo modelo de cada tipo [...] com menos de 1000 faces, até menos. [...] Com exceção do Gabinete 9.4 (Mini PC)."
 * E: "PC de laboratório [...] ao olhar para o pc de laboratório, 576 draw calls (só o pc contribui com 573)".
 *
 * Como fica o modelo simplificado (um por modelo/cor/peças, compartilhado por todos os iguais):
 *  • O modelo detalhado é montado UMA vez fora da cena e "fotografado" de cada um dos 6 lados por uma câmera ortográfica que só enxerga uma
 *    FATIA rasa a partir daquele lado (2 a 5 cm: a chapa, a frente, as grades, os conectores). O que fica atrás da fatia — o interior — não
 *    entra; por isso os furos das grades (traseira, laterais, frente em malha) saem TRANSPARENTES na textura (alfa = 0).
 *  • Malha: a caixa externa (12 triângulos) com essas 6 vistas num atlas + uma caixa interna escura do tamanho do chassi (12 triângulos),
 *    vista só através dos furos — 24 triângulos no total, UMA geometria e UM material (1 chamada de desenho por gabinete; o de laboratório
 *    detalhado eram ~573). Sem cantos arredondados, sem cilindros, sem parafusos: tudo isso vira pixels do atlas.
 *  • Fica no lugar do detalhado em todo o "Ver em 3D". O detalhado volta sozinho quando precisa: tampa ou lateral aberta, frente tirada,
 *    "Acessar o PC", partes abertas (gabinetes de peças) — e volta a ser simples quando fecha.
 *  • Janela de propriedades: "🧊 Modelo 3D" — Simplificado (padrão) ou Detalhado (a escolha fica no objeto: obj.detalhe365).
 *  • Numeração dos gabinetes: o tipo "gabinete2" era o MESMO catálogo de modelos do "gabinete" (por isso apareciam 9.x e 10.x iguais):
 *    sai da lista e da família (mapas antigos com ele continuam abrindo); os 4 modelos do "gabinete" viram Gabinete 9, 10, 11 e 12
 *    (js/familias-objetos-350.js).
 *
 * [367ª rodada, lote 5] "Os Gabinetes, mesmo com o modelo mais simples, devem continuar podendo abrir e trocar componentes internos. Nisso, não
 * deve acessar o modelo mais pesado [...] faça um modelo simples com um pouco mais de detalhes de modo que isso seja possível, esse deve ser o
 * padrão. Ficará, então, 3 modelos (um elaborado e dois simples)." — agora são 3 (obj.detalhe365):
 *  • 🧩 INTERMEDIÁRIO (padrão, campo ausente): o modelo de verdade com as peças grandes mantidas e cada peça pesada/miúda (chapa traseira
 *    recortada, conectores, grades, parafusos) trocada pela sua caixa — juntado por material (poucas chamadas de desenho), guardado e
 *    reaproveitado por todos os iguais. ABERTO (tampa, frente, acessar o PC, gabinete de peças): o simulador monta com as PEÇAS SIMPLES (cada
 *    componente uma caixa, js/pc/pc-3d.js › PCPecasSimples352) e a mesma troca das peças pesadas — dá para tirar/pôr/trocar tudo, ligar,
 *    desligar e ligar cabos, sem montar o modelo pesado.
 *  • 🧊 SIMPLIFICADO ('leve'): o atlas das 6 vistas (24 triângulos); ao abrir, vira o intermediário aberto (não o detalhado).
 *  • 🔬 DETALHADO ('detalhado'): todas as peças, como antes.
 * [378ª rodada] o intermediário mostrava a traseira como um retângulo preto (a chapa recortada virava a caixa dela) e o vidro lateral como uma placa
 * cinza. Agora as faces com peça pesada levam a FOTO do modelo detalhado (fotografar378: 2 triângulos por face, guardada por modelo e cor), a caixa
 * escura de dentro fecha as grades e o que não aparece com o gabinete fechado não é desenhado: de 1.500 a 9.500 triângulos por gabinete para 300 a 1.550.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.GabineteSimples365) return;

  const TIPOS_PC = ['pc_gabinete', 'pc_escritorio', 'pc_casa', 'pc_casa_preto', 'pc_antigo', 'pc_laboratorio', 'pc_laboratorio_atx', 'workstation'];   /* o pc_mini (Gabinete 13) tem 1.688 triângulos: fica como está */
  const TIPOS_OD = ['gabinete', 'gabinete2'];
  const EXCECOES = { mini_pc: 1 };   /* Gabinete 12 (antigo 9.4) — Mini PC: já é leve e fica como está */
  const ehPC = (t) => TIPOS_PC.indexOf(t) >= 0;
  function modeloDe(o) { if (o.modelo) return o.modelo; try { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo]; return (R && R.padrao) || ''; } catch (e) { return ''; } }
  function elegivel(o) { if (!o) return false; if (ehPC(o.tipo)) return true; return TIPOS_OD.indexOf(o.tipo) >= 0 && !EXCECOES[modeloDe(o)]; }
  const querDetalhado = (o) => o.detalhe365 === 'detalhado';
  const querLeve = (o) => o.detalhe365 === 'leve';   /* [367ª] o atlas (o padrão agora é o intermediário) */
  function precisaDetalhe(o) {
    if (querDetalhado(o)) return 'escolhido';
    const pc = o.pc || {}; if (pc.tampaAberta || pc.tampaDirAberta || pc.frenteFora) return 'aberto';
    if (o.abertos && Object.keys(o.abertos).some((k) => o.abertos[k])) return 'aberto';
    try { const im = window.PCImersao && PCImersao._im; if (im && im.fase !== 'voltando' && im.pcId === o.id) return 'acessando'; } catch (e) { /* ignora */ }
    { const X = window.GabineteMexer375, m = X && X.ativo; if (m && m.id === o.id) return 'mexendo'; }   /* [375ª J] clicando nas peças */
    if (MAO366.has(o.id)) return 'peca-na-mao';   /* [366ª] tirar/colocar peças com o simplificado */
    return null;
  }
  /* [366ª] "o gabinete simplificado deve permitir tirar e colocar peças": com uma peça na mão (Bancada › 🖐 ou peça avulsa), os PCs por perto
     voltam ao detalhado NA HORA (os encaixes verdes ficam nas peças de verdade) e voltam a ser simples quando a mão esvazia. */
  const MAO366 = new Set();
  function ganchoMao366() {
    const P3 = window.PCSim3D; if (!P3 || !P3.segurar || P3._gs366) return; P3._gs366 = true;
    const s0 = P3.segurar;
    P3.segurar = function (view, pcId) {
      try {
        const eng = view && view._engine, map = view && view._map, cam = view && view._camera;
        if (eng && map && eng._pcRuntime && eng.rebuildObjectIncremental) [...eng._pcRuntime.values()].forEach((rt) => {
          if (!rt._leve365 || !rt.obj) return; const perto = rt.obj.id === pcId || !cam || Math.hypot((rt.obj.x || 0) - cam.x, (rt.obj.y || 0) - cam.z) < 5; if (!perto) return;
          const o = (map.objects || []).find((x) => x.id === rt.obj.id); if (!o) return; MAO366.add(o.id); try { eng.rebuildObjectIncremental(o); ESTADO.set(o.id, 'det'); } catch (e) { /* ignora */ }
        });
      } catch (e) { /* ignora */ }
      return s0.apply(this, arguments);
    };
  }

  // ─────────────────────────── atlas das 6 vistas (fatias rasas) ───────────────────────────
  const POR_RENDER = new WeakMap();   /* renderer → Map(chave → entrada) */
  const STATS = {};                   /* tipo|modelo → { orig, leve } — mostrado na janela de propriedades */
  const rotY = (a) => (window.objAnguloToRotY ? objAnguloToRotY(a || 0) : -(a || 0));
  function referencial(T, obj, baseY) { const m = new T.Matrix4().makeRotationY(rotY(obj.angulo)); m.setPosition(obj.x, +baseY || 0, obj.y); return m; }   /* [378ª] baseY já vem com a elevação (ver js/lod-objetos-351.js) */
  function chave(o) { const pc = o.pc || {}; return [o.tipo, modeloDe(o), o.cor || '', JSON.stringify(pc.pecas || {}), Object.keys(o.pecasFora375 || {}).sort().join(','), pc.gabinete || '', (+o.largura || 0).toFixed(3), (+o.profundidade || 0).toFixed(3), (+o.altura || 0).toFixed(3), JSON.stringify(o.especificacoes && o.especificacoes.cor || '')].join('|'); }
  const chaveAlt = (o) => chave(o) + '|' + (o.semY0 ? 1 : 0) + (typeof o.elevacao === 'number' ? 1 : 0);   /* a altura de fábrica do tipo (y0) entra ou não na geometria */
  const SLAB = [0.022, 0.022, 0.024, 0.04, 0.055, 0.035];   /* +x, -x, +y, -y, +z (frente), -z (traseira) */

  function contarTris(W) { let n = 0; W.traverse((m) => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || m.visible === false) return; const g = m.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); }); return Math.round(n); }

  function gerar(eng, def, obj, perfil, baseY) {
    const T = eng.THREE, R = eng.renderer; if (!T || !R || !window.LOD351 || !LOD351.montarFonte || !window.AssetOptimizationCache) return null;
    let C = POR_RENDER.get(R); if (!C) { C = new Map(); POR_RENDER.set(R, C); }
    /* [366ª] a geometria fica no referencial do objeto: sem isso, um PC em cima da mesa reaproveitava o modelo gerado para um PC no chão (ou o contrário)
       e aparecia ABAIXO do piso / flutuando ("Gabinete 6 na mesa, Y 0,750, abaixo do chão").
       [378ª] com a elevação contada uma vez só, a geometria não depende mais da altura: um modelo guardado serve a todos os andares */
    const k = chaveAlt(obj); if (C.has(k)) return C.get(k);
    const W = LOD351.montarFonte(eng, def, obj, perfil, baseY, 0);
    W.traverse((m) => { if (m.userData && m.userData._int350) m.visible = false; if (m.isLight) m.visible = false; });
    const orig = contarTris(W);
    const cx = AssetOptimizationCache.caixaLocal(T, W); if (!cx) return null;
    /* [366ª] "as faces do simplificado ficam deslocadas para fora — devem encostar": a caixa era a do modelo INTEIRO (botões, pés, parafusos,
       conectores saltados ~0,5–1 cm) e as 6 faces ficavam afastadas da chapa. Agora a caixa é a do CHASSI (as chapas grandes: 2 das 3 medidas
       ≥ 90 % do total); o que salta até 1 cm (botões, pés, conectores) continua aparecendo, desenhado na textura da face. */
    { W.updateMatrixWorld(true); const inv = new T.Matrix4().copy(W.matrixWorld).invert(), m4 = new T.Matrix4(), bx = new T.Box3(), nucleo = new T.Box3(), tt = new T.Vector3(), S0 = cx.tam;
      W.traverse((m) => { if (!m.isMesh || !m.geometry || m.userData._int350 || m.visible === false) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); m4.multiplyMatrices(inv, m.matrixWorld); bx.copy(m.geometry.boundingBox).applyMatrix4(m4); bx.getSize(tt);
        const g = (tt.x >= S0.x * 0.9 ? 1 : 0) + (tt.y >= S0.y * 0.9 ? 1 : 0) + (tt.z >= S0.z * 0.9 ? 1 : 0); if (g >= 2) nucleo.union(bx); });
      if (!nucleo.isEmpty()) { nucleo.getSize(tt);
        if (tt.x > S0.x * 0.8 && tt.y > S0.y * 0.8 && tt.z > S0.z * 0.8) { cx.tam = tt.clone(); cx.centro = nucleo.getCenter(new T.Vector3()); } } }
    const s = cx.tam, c = cx.centro, h = new T.Vector3(s.x / 2, s.y / 2, s.z / 2);
    /* chassi (caixa interna escura): a faixa de altura das chapas horizontais grandes (teto/fundo) — sem os pés */
    let y0 = Infinity, y1 = -Infinity; const b = new T.Box3(), t = new T.Vector3(); W.updateMatrixWorld(true);
    W.traverse((m) => { if (!m.isMesh || !m.geometry || m.visible === false) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); b.getSize(t); if (t.x >= s.x * 0.6 && t.z >= s.z * 0.6 && t.y < s.y * 0.25) { y0 = Math.min(y0, b.min.y); y1 = Math.max(y1, b.max.y); } });
    if (!(y1 - y0 > s.y * 0.4)) { y0 = c.y - h.y; y1 = c.y + h.y; }
    /* atlas: linha 0 = ±x, +z, -z (altura s.y); linha 1 = ±y e a amostra escura */
    const kpx = Math.min(1500, 2000 / (2 * s.x + 2 * s.z), 2000 / (s.y + s.z));
    const px = (v) => Math.max(4, Math.round(v * kpx));
    const DIM = [[s.z, s.y], [s.z, s.y], [s.x, s.z], [s.x, s.z], [s.x, s.y], [s.x, s.y]];
    const rects = []; let x = 0; [0, 1, 4, 5].forEach((f) => { rects[f] = [x, 0, px(DIM[f][0]), px(DIM[f][1])]; x += px(DIM[f][0]) + 2; });
    const lin1 = px(s.y) + 2; let x1 = 0; [2, 3].forEach((f) => { rects[f] = [x1, lin1, px(DIM[f][0]), px(DIM[f][1])]; x1 += px(DIM[f][0]) + 2; });
    const escuro = [x1 + 2, lin1 + 2, 8, 8];
    const LW = Math.max(x, x1 + 14), LH = lin1 + Math.max(px(s.z), 12);
    const rt = new T.WebGLRenderTarget(LW, LH, { depthBuffer: true });
    rt.texture.generateMipmaps = true; rt.texture.minFilter = T.LinearMipmapLinearFilter; rt.texture.magFilter = T.LinearFilter; rt.texture.anisotropy = 4;
    const cena = new T.Scene(), trocados = [];
    const prev = { rt: R.getRenderTarget(), cor: R.getClearColor(new T.Color()), alfa: R.getClearAlpha(), auto: R.autoClear, sc: R.getScissorTest(), sh: R.shadowMap.autoUpdate };
    const sup = new T.Group(); sup.position.set(-c.x, -c.y, -c.z); sup.add(W); cena.add(sup); cena.updateMatrixWorld(true);
    try {
      /* albedo de cada peça (cor + textura, sem luz): a caixa recebe a luz da cena depois, como o modelo original */
      W.traverse((m) => { if (!m.isMesh || !m.material) return; const um = (q) => { const B = new T.MeshBasicMaterial({ color: q.color ? q.color.clone() : 0xffffff, map: q.map || null, vertexColors: !!q.vertexColors, transparent: !!q.transparent, opacity: q.opacity != null ? q.opacity : 1, side: T.DoubleSide, alphaTest: q.alphaTest || 0 });
          if (q.emissive && (q.emissive.r + q.emissive.g + q.emissive.b) > 0.3) B.color.copy(q.emissive).multiplyScalar(Math.max(0.6, q.emissiveIntensity || 1)); return B; };
        trocados.push([m, m.material]); m.material = Array.isArray(m.material) ? m.material.map(um) : um(m.material); });
      R.setRenderTarget(rt); R.autoClear = false; R.shadowMap.autoUpdate = false; R.setClearColor(0x000000, 0); R.setScissorTest(false); R.clear(true, true, true);
      R.setScissorTest(true);
      R.setViewport(escuro[0], escuro[1], escuro[2], escuro[3]); R.setScissor(escuro[0], escuro[1], escuro[2], escuro[3]); R.setClearColor(0x16171a, 1); R.clear(true, false, false); R.setClearColor(0x000000, 0);
      const F = [[[1, 0, 0], [0, 1, 0], h.x], [[-1, 0, 0], [0, 1, 0], h.x], [[0, 1, 0], [0, 0, -1], h.y], [[0, -1, 0], [0, 0, 1], h.y], [[0, 0, 1], [0, 1, 0], h.z], [[0, 0, -1], [0, 1, 0], h.z]];
      F.forEach(([d, up, prof], i) => {
        const w = DIM[i][0], hh = DIM[i][1];
        const cam = new T.OrthographicCamera(-w / 2, w / 2, hh / 2, -hh / 2, 0.001, 0.01 + Math.min(SLAB[i], prof * 2));
        cam.position.set(d[0] * (prof + 0.01), d[1] * (prof + 0.01), d[2] * (prof + 0.01)); cam.up.set(up[0], up[1], up[2]); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
        const r = rects[i]; R.setViewport(r[0], r[1], r[2], r[3]); R.setScissor(r[0], r[1], r[2], r[3]); R.render(cena, cam);
      });
    } finally {
      trocados.forEach(([m, mt]) => { const tmp = m.material; m.material = mt; (Array.isArray(tmp) ? tmp : [tmp]).forEach((q) => { try { q.dispose(); } catch (e) { /* ignora */ } }); });
      sup.remove(W);
      R.setScissorTest(prev.sc); R.setRenderTarget(prev.rt); R.setClearColor(prev.cor, prev.alfa); R.autoClear = prev.auto; R.shadowMap.autoUpdate = prev.sh;
      const sz = R.getSize(new T.Vector2()); R.setViewport(0, 0, sz.x, sz.y); R.setScissor(0, 0, sz.x, sz.y);
    }
    /* geometria: caixa externa (atlas) + caixa interna (amostra escura), uma só malha */
    const ext = new T.BoxGeometry(s.x, s.y, s.z).toNonIndexed(); ext.translate(c.x, c.y, c.z);
    const uv = ext.attributes.uv;
    for (let f = 0; f < 6; f++) { const r = rects[f]; for (let v = 0; v < 6; v++) { const i = f * 6 + v; uv.setXY(i, (r[0] + uv.getX(i) * r[2]) / LW, (r[1] + uv.getY(i) * r[3]) / LH); } }
    const ins = 0.006, iw = Math.max(0.01, s.x - ins * 2), id = Math.max(0.01, s.z - ins * 2), ih = Math.max(0.01, (y1 - y0) - ins * 2);
    const int = new T.BoxGeometry(iw, ih, id).toNonIndexed(); int.translate(c.x, (y0 + y1) / 2, c.z);
    const uvi = int.attributes.uv; for (let i = 0; i < uvi.count; i++) uvi.setXY(i, (escuro[0] + 4) / LW, (escuro[1] + 4) / LH);
    const juntar = (nome, n) => { const a = ext.attributes[nome].array, bb = int.attributes[nome].array, o = new Float32Array(a.length + bb.length); o.set(a, 0); o.set(bb, a.length); return new T.BufferAttribute(o, n); };
    const geo = new T.BufferGeometry(); geo.setAttribute('position', juntar('position', 3)); geo.setAttribute('normal', juntar('normal', 3)); geo.setAttribute('uv', juntar('uv', 2));
    geo.computeBoundingBox(); geo.computeBoundingSphere(); ext.dispose(); int.dispose();
    const mat = new T.MeshLambertMaterial({ map: rt.texture, alphaTest: 0.5, side: T.DoubleSide });
    mat.userData.compartilhado = true; mat.userData.gs365 = true; mat.userData.manterTextura = true;   /* o atlas É o modelo: fica mesmo com "Texturas dos objetos: desligadas" */ rt.texture.userData = Object.assign({}, rt.texture.userData, { compartilhado: true });
    const leve = geo.attributes.position.count / 3;
    const e = { k, geo, mat, rt, bb: geo.boundingBox.clone(), orig, leve };
    C.set(k, e); STATS[obj.tipo + '|' + modeloDe(obj)] = { orig, leve };
    return e;
  }

  // ─────────────────────────── [367ª] modelo INTERMEDIÁRIO ───────────────────────────
  const LIM367 = 220;   /* malha com mais triângulos que isto vira a sua caixa */
  /* [375ª J] "olhar por dentro [...] funcionando nos 3 submodelos": nos Gabinetes 9 a 12 cada malha já vem com TODAS as peças do mesmo material juntas;
     trocar uma dessas pela "sua caixa" punha uma chapa do tamanho do gabinete na frente do interior. Caixa só para peça pequena. */
  function pecaSo(g, ref) { if (!ref) return true; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, a = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], r = [ref.max.x - ref.min.x, ref.max.y - ref.min.y, ref.max.z - ref.min.z]; return a.filter((v, i) => v > r[i] * 0.4).length < 2; }
  const triDe = (g) => (g && g.attributes && g.attributes.position ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0);
  /** caixa (no referencial de `ref`) de tudo que está embaixo de `no` */
  function caixaEm(T, no, inv) { const bb = new T.Box3(), b = new T.Box3(), M = new T.Matrix4(); no.traverse((m) => { if (!m.isMesh || !m.geometry) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); M.multiplyMatrices(inv, m.matrixWorld); b.copy(m.geometry.boundingBox).applyMatrix4(M); bb.union(b); }); return bb; }
  const ehMiudo = (T, no) => { const ud = no.userData || {}; if (typeof ud.pcParte === 'string' && ud.pcParte.indexOf('porta:') === 0) return true; return false; };
  /** troca, no lugar, as malhas pesadas de um grupo montado por caixas (mantém a hierarquia, os userData e a interação) */
  function aliviar(T, g, ref) {
    if (!g || !g.traverse) return; g.updateMatrixWorld(true);
    const trocar = (m, bbLocal) => { const s = bbLocal.getSize(new T.Vector3()), c = bbLocal.getCenter(new T.Vector3()); const nb = new T.BoxGeometry(Math.max(s.x, 0.0006), Math.max(s.y, 0.0006), Math.max(s.z, 0.0006)); nb.translate(c.x, c.y, c.z); m.geometry = nb; if (Array.isArray(m.material)) m.material = m.material[0]; };
    const lista = []; g.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && m.geometry && triDe(m.geometry) > (ref ? 1500 : LIM367) /* [378ª] nos modelos 9 a 12 a malha pequena e pesada são as portas todas juntas: ficam como são */ && pecaSo(m.geometry, ref) && !(m.userData && (m.userData.pcTela || m.userData.tela || m.userData.pcLed))) lista.push(m); });
    lista.forEach((m) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); trocar(m, m.geometry.boundingBox.clone()); });
    /* conectores (grupos 'porta:…'): uma caixa só, no primeiro filho; os outros somem */
    const grupos = []; g.traverse((n) => { if (!n.isMesh && ehMiudo(T, n)) grupos.push(n); });
    grupos.forEach((n) => { const inv = new T.Matrix4().copy(n.matrixWorld).invert(), bb = caixaEm(T, n, inv); if (bb.isEmpty()) return; const ms = []; n.traverse((m) => { if (m.isMesh) ms.push(m); }); if (ms.length < 2 && triDe(ms[0] && ms[0].geometry) <= 24) return;
      const mat = ms[0].material, nb = new T.Mesh(new T.BoxGeometry(1, 1, 1), Array.isArray(mat) ? mat[0] : mat); Object.assign(nb.userData, ms[0].userData || {}); const s = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3()); nb.geometry.dispose(); nb.geometry = new T.BoxGeometry(Math.max(s.x, 0.0006), Math.max(s.y, 0.0006), Math.max(s.z, 0.0006)); nb.position.copy(c);
      ms.forEach((m) => { m.visible = false; }); n.add(nb); });
  }
  /* [378ª] "faces invisíveis", "partes incoerentes": no intermediário (o padrão) cada peça pesada virava a caixa dela. A chapa de trás recortada virava um
     retângulo preto que tapava portas, ventoinha e slots, e só se viam riscos das peças que atravessavam a caixa; a moldura do vidro lateral virava uma
     placa cinza; a grade do lado, uma tarja. Agora a face que tem peça assim é FOTOGRAFADA do modelo detalhado (uma vez por modelo e cor, só o albedo) e
     entra num quadro de 2 triângulos no lugar delas; no lado de vidro, a foto inclui o interior. O que fica dentro do gabinete fechado não é desenhado. */
  const LADOS378 = [{ d: [0, 0, -1], u: [0, 1, 0], sl: 0.035, sempre: true }, { d: [0, 0, 1], u: [0, 1, 0], sl: 0.055 }, { d: [1, 0, 0], u: [0, 1, 0], sl: 0.022 }, { d: [-1, 0, 0], u: [0, 1, 0], sl: 0.022 }, { d: [0, 1, 0], u: [0, 0, -1], sl: 0.024 }];
  const FOTOS378 = new WeakMap();   /* renderer → Map(modelo|cor|peças → { lado: material }): a mesma foto serve para o PC no chão, na mesa e em cada andar */
  function fotografar378(T, R, W, inv, refOD, ch) {
    let GF = FOTOS378.get(R); if (!GF) FOTOS378.set(R, GF = new Map()); let ja = GF.get(ch); if (!ja) GF.set(ch, ja = {});
    const M = new T.Matrix4(), v = new T.Vector3(), t = new T.Vector3(), itens = [], tudo = new T.Box3();
    const vis = (m) => { for (let p = m; p; p = p.parent) if (p.visible === false) return false; return true; };
    W.traverse((m) => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || (m.userData && m.userData._int350) || !vis(m)) return; const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (!mt || mt.visible === false) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
      const poe = (mat4, tri) => { const bb = g.boundingBox.clone().applyMatrix4(mat4); itens.push({ bb, tri, m, pes: tri > LIM367 && pecaSo(g, refOD), vid: (mt.transparent && mt.opacity < 0.95 && !mt.map) || mt.transmission > 0 }); tudo.union(bb); };
      if (m.isInstancedMesh) { const im = new T.Matrix4(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, im); poe(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld).multiply(im), triDe(g)); } } else poe(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld), triDe(g)); });
    if (tudo.isEmpty()) return null; const S0 = tudo.getSize(new T.Vector3()), nu = new T.Box3();
    itens.forEach(({ bb }) => { bb.getSize(t); if ((t.x >= S0.x * 0.88 ? 1 : 0) + (t.y >= S0.y * 0.88 ? 1 : 0) + (t.z >= S0.z * 0.88 ? 1 : 0) >= 2) nu.union(bb); });
    if (nu.isEmpty()) return null; const s = nu.getSize(new T.Vector3()), c = nu.getCenter(new T.Vector3()); if (s.x < S0.x * 0.7 || s.y < S0.y * 0.7 || s.z < S0.z * 0.7) return null;
    const eixo = (d) => (d[0] ? 0 : d[1] ? 1 : 2), cmp = (q, k) => q.getComponent(k), E = 0.004;
    const prontos = LADOS378.map((L, iL) => { const a = eixo(L.d), sg = L.d[a], tg = [0, 1, 2].filter((k) => k !== a), p0 = cmp(c, a) * sg + cmp(s, a) / 2;
      /* a tira do teto (ou da lateral) que passa junto da traseira é do teto: fica */
      const deOutra = (bb) => tg.some((k) => cmp(bb.max, k) - cmp(bb.min, k) < 0.003 && (cmp(bb.max, k) >= cmp(nu.max, k) - 0.002 || cmp(bb.min, k) <= cmp(nu.min, k) + 0.002));
      const dentro = (bb) => !deOutra(bb) && tg.every((k) => cmp(bb.min, k) >= cmp(nu.min, k) - E && cmp(bb.max, k) <= cmp(nu.max, k) + E) && (sg > 0 ? cmp(bb.max, a) : -cmp(bb.min, a)) <= p0 + 0.02 && (sg > 0 ? cmp(bb.min, a) : -cmp(bb.max, a)) >= p0 - L.sl;
      const area = (bb) => (cmp(bb.max, tg[0]) - cmp(bb.min, tg[0])) * (cmp(bb.max, tg[1]) - cmp(bb.min, tg[1])), grande = (bb) => tg.every((k) => cmp(bb.max, k) - cmp(bb.min, k) >= cmp(s, k) * 0.55);
      return { L, iL, a, sg, tg, p0, dentro, grande, vidro: itens.some((q) => q.vid && dentro(q.bb) && grande(q.bb)), precisa: !!L.sempre || itens.some((q) => (q.pes && dentro(q.bb) && area(q.bb) > 4e-4) || (q.vid && dentro(q.bb) && grande(q.bb))) }; }).filter((f) => f.precisa);
    /* com o gabinete ABERTO as portas continuam no lugar: o quadro de trás fica logo à frente do que salta até 5 mm da chapa (bocas dos conectores) */
    prontos.forEach((f) => { f.pl = f.p0; }); const vistos = new Set(); itens.forEach(({ m }) => { if (vistos.has(m) || m.isInstancedMesh) return; vistos.add(m); const p = m.geometry.attributes.position; M.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); for (const f of prontos) { const q = cmp(v, f.a) * f.sg; if (q > f.pl && q < f.p0 + 0.005 && f.tg.every((k) => cmp(v, k) > cmp(nu.min, k) - E && cmp(v, k) < cmp(nu.max, k) + E)) f.pl = q; } } });
    const cena = new T.Scene(), sup = new T.Group(), pai = W.parent, trocados = [], acesos = [], falta = prontos.some((f) => !ja[f.iL]); sup.add(W); cena.add(sup);
    const prev = { rt: R.getRenderTarget(), cor: R.getClearColor(new T.Color()), alfa: R.getClearAlpha(), auto: R.autoClear, sc: R.getScissorTest(), sh: R.shadowMap.autoUpdate, vp: R.getViewport(new T.Vector4()), sci: R.getScissor(new T.Vector4()) }, quadros = [];
    try {
      const um = (q) => { const B = new T.MeshBasicMaterial({ color: q.color ? q.color.clone() : 0xffffff, map: q.map || null, vertexColors: !!q.vertexColors, transparent: !!q.transparent, opacity: q.opacity != null ? (q.transmission > 0.05 ? Math.min(q.opacity, 0.25) : q.opacity) : 1, side: T.DoubleSide, alphaTest: q.alphaTest || 0, depthWrite: q.depthWrite !== false });
        if (q.emissive && (q.emissive.r + q.emissive.g + q.emissive.b) > 0.3) B.color.copy(q.emissive).multiplyScalar(Math.max(0.6, q.emissiveIntensity || 1));
        const lm = (0.018 + 0.07 * (q.metalness || 0)).toFixed(3); B.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor = sRGBTransferOETF(vec4(gl_FragColor.rgb + ' + lm + ' * (1.0 - gl_FragColor.rgb), gl_FragColor.a));'); }; B.customProgramCacheKey = () => 'foto378:' + lm; return B; };   /* o alvo de desenho guarda 8 bits: já sai em sRGB, senão a chapa preta vira faixas; o metal ganha o que o ambiente reflete nele */
      if (falta) W.traverse((m) => { if (m.userData && m.userData._int350 && m.visible === false) { m.visible = true; acesos.push(m); } if (!m.isMesh || !m.material) return; trocados.push([m, m.material]); m.material = Array.isArray(m.material) ? m.material.map(um) : um(m.material); });
      acesos.forEach((m) => { m.visible = false; }); R.autoClear = false; R.shadowMap.autoUpdate = false; R.setScissorTest(false);
      prontos.forEach((f) => { const { L, a, sg } = f, d = new T.Vector3(...L.d), u = new T.Vector3(...L.u), r = new T.Vector3().crossVectors(u, d), w = Math.abs(r.dot(s)), hh = Math.abs(u.dot(s)), kp = Math.min(1100, (f.iL ? 420 : 512) / Math.max(w, hh)), PW = Math.max(8, Math.round(w * kp)), PH = Math.max(8, Math.round(hh * kp));
        const ce = c.clone(); ce.setComponent(a, 0); let mat = ja[f.iL]; if (!mat) { if (f.vidro) acesos.forEach((m) => { m.visible = true; }); cena.updateMatrixWorld(true);
        const rt = new T.WebGLRenderTarget(PW, PH, { depthBuffer: true }), cam = new T.OrthographicCamera(-w / 2, w / 2, hh / 2, -hh / 2, 0.001, 0.021 + (f.vidro ? cmp(s, a) : L.sl)); cam.position.copy(ce).addScaledVector(d, f.p0 + 0.02); cam.up.copy(u); cam.lookAt(cam.position.clone().sub(d)); cam.updateMatrixWorld(true);
        R.setRenderTarget(rt); R.setViewport(0, 0, PW, PH); R.setClearColor(0x000000, 0); R.clear(true, true, true); R.render(cena, cam); const px = new Uint8Array(PW * PH * 4); R.readRenderTargetPixels(rt, 0, 0, PW, PH, px); rt.dispose(); if (f.vidro) acesos.forEach((m) => { m.visible = false; });
        const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const g2 = cv.getContext('2d'), im = g2.createImageData(PW, PH), FD = [11, 12, 14]; for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const o = ((PH - 1 - y) * PW + x) * 4, q = (y * PW + x) * 4, al = px[o + 3] / 255; for (let k = 0; k < 3; k++) im.data[q + k] = Math.min(255, px[o + k] + FD[k] * (1 - al)); im.data[q + 3] = 255; } g2.putImageData(im, 0, 0);
        const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; tx.userData = Object.assign({}, tx.userData, { compartilhado: true }); mat = ja[f.iL] = new T.MeshStandardMaterial({ map: tx, roughness: f.vidro ? 0.25 : 0.6, metalness: 0.05, side: T.DoubleSide }); mat.userData.manterTextura = true; }
        const quadro = (pl) => { const P = (U, V) => ce.clone().addScaledVector(d, pl + 0.0004).addScaledVector(r, (U - 0.5) * w).addScaledVector(u, (V - 0.5) * hh).toArray(), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([].concat(P(0, 0), P(1, 0), P(1, 1), P(0, 0), P(1, 1), P(0, 1)), 3)); geo.setAttribute('normal', new T.Float32BufferAttribute([].concat(...Array(6).fill(L.d)), 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); return geo; }; quadros.push({ geo: quadro(f.p0), mat, lado: f.iL, saliente: f.iL ? null : quadro(f.pl) }); void sg; });
    } finally {
      trocados.forEach(([m, mt]) => { const tmp = m.material; m.material = mt; (Array.isArray(tmp) ? tmp : [tmp]).forEach((q) => { try { q.dispose(); } catch (e) { /* ignora */ } }); }); acesos.forEach((m) => { m.visible = false; });
      /* [379ª] VAZAMENTO: para tirar a foto, as ~600 peças do gabinete detalhado iam para a placa de vídeo e ficavam lá para sempre (2.700 malhas em seis andares da
         torre), porque o modelo é jogado fora sem ter estado na cena. Sai só a cópia da placa: os vértices continuam aqui para montar a versão intermediária */
      if (falta) W.traverse((m) => { const g = m.geometry; if (g && g.dispose && !(g.userData && g.userData.compartilhada)) g.dispose(); });
      sup.remove(W); if (pai) pai.add(W); W.updateMatrixWorld(true); R.setScissorTest(prev.sc); R.setRenderTarget(prev.rt); R.setClearColor(prev.cor, prev.alfa); R.autoClear = prev.auto; R.shadowMap.autoUpdate = prev.sh; R.setViewport(prev.vp); R.setScissor(prev.sci);
    }
    /* caixa interna escura: por uma grade ou fresta não se vê através do gabinete; o que cabe inteiro dentro dela não é desenhado */
    const ins = [0.018, 0.012, 0.02], ci = nu.clone(); ci.min.add(v.set(...ins)); ci.max.sub(v.set(...ins)); const gi = new T.BoxGeometry(ci.max.x - ci.min.x, ci.max.y - ci.min.y, ci.max.z - ci.min.z).toNonIndexed(); gi.translate(c.x, c.y, c.z); quadros.push({ geo: gi, mat: new T.MeshStandardMaterial({ color: 0x101114, roughness: 0.9, metalness: 0 }) });
    const folga = 0.003, cm = ci.clone().expandByScalar(folga), some = (bb) => cm.containsBox(bb) || prontos.some((f) => f.dentro(bb) && !f.grande(bb)), tb = new T.Box3(), e1 = new T.Vector3(), e2 = new T.Vector3(), ct = new T.Vector3();   /* a moldura da frente (peça grande) segue para o corte por triângulo: a face vai embora, a borda de plástico em volta fica */
    const sai = () => { if (cm.containsBox(tb)) return true; return prontos.some((f) => { if (!f.dentro(tb)) return false; if (Math.abs(cmp(e1, f.a)) > 0.5) return true; tb.getCenter(ct); return !f.tg.some((k) => Math.abs(cmp(e1, k)) > 0.5 && Math.min(cmp(nu.max, k) - cmp(ct, k), cmp(ct, k) - cmp(nu.min, k)) < 0.012); }); };
    /* malha que junta peças do gabinete todo (os modelos 9 a 12 já vêm assim): sai triângulo por triângulo */
    const apara = (g) => { const A = g.attributes, p = A.position, fica = []; for (let i = 0; i + 2 < p.count; i += 3) { tb.makeEmpty(); for (let k = 0; k < 3; k++) tb.expandByPoint(v.fromBufferAttribute(p, i + k)); v.fromBufferAttribute(p, i); e1.fromBufferAttribute(p, i + 1).sub(v); e2.fromBufferAttribute(p, i + 2).sub(v); e1.cross(e2).normalize(); if (!sai()) fica.push(i); } if (fica.length * 3 === p.count) return g; if (!fica.length) return null; const n = new T.BufferGeometry(); Object.keys(A).forEach((nm) => { const a = A[nm], z = a.itemSize, o = new Float32Array(fica.length * 3 * z); fica.forEach((i, j) => { for (let k = 0; k < 3; k++) for (let q = 0; q < z; q++) o[(j * 3 + k) * z + q] = a.getComponent(i + k, q); }); n.setAttribute(nm, new T.BufferAttribute(o, z)); }); n.userData = g.userData; g.dispose(); return n; };
    return { quadros, some, apara };
  }
  const POR_RENDER_M = new WeakMap();
  const brilho367 = (sh) => { sh.vertexShader = 'attribute vec3 emi367;\nvarying vec3 vEmi367;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEmi367 = emi367;'); sh.fragmentShader = 'varying vec3 vEmi367;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vEmi367;\n#include <emissivemap_fragment>'); }, chave367 = () => 'emi367';
  function gerarMedio(eng, def, obj, perfil, baseY) {
    const T = eng.THREE, R = eng.renderer; if (!T || !R || !window.LOD351 || !LOD351.montarFonte) return null;
    let C = POR_RENDER_M.get(R); if (!C) { C = new Map(); POR_RENDER_M.set(R, C); }
    const k = 'm|' + chaveAlt(obj); if (C.has(k)) return C.get(k);
    const W = LOD351.montarFonte(eng, def, obj, perfil, baseY, 0); W.updateMatrixWorld(true);
    const refOD = ehPC(obj.tipo) ? null : new T.Box3().setFromObject(W), orig = contarTris(W), inv = new T.Matrix4().copy(W.matrixWorld).invert(), porMat = new Map(), M = new T.Matrix4();
    const sigMat = (m) => [m.type, m.color ? m.color.getHexString() : '', m.map ? m.map.uuid : '', m.emissive ? m.emissive.getHexString() : '', m.transparent ? 1 : 0, (m.opacity || 1).toFixed(2), (m.metalness || 0).toFixed(1), (m.roughness || 0).toFixed(1), m.side, m.alphaTest || 0, m.vertexColors ? 1 : 0].join('|');
    /* [367ª lote 9] cores por vértice: as peças sem textura que só diferem na COR vão para a mesma malha (a cor de cada peça fica gravada nos
       vértices). Medido na sala de PCs de teste: 57 chamadas de desenho por gabinete (uma por cor) → poucas. É o que as engines fazem para
       juntar peças (batching): menos materiais diferentes = menos chamadas. */
    const semCor = (m) => !m.map && !m.vertexColors && !!m.color;
    const sigMat2 = (m) => semCor(m) ? ['vc', m.type, m.transparent ? 1 : 0, (m.opacity || 1).toFixed(2), (m.metalness || 0).toFixed(1), (m.roughness || 0).toFixed(1), m.side, m.alphaTest || 0, m.flatShading ? 1 : 0].join('|') : sigMat(m);
    const empurra = (mat, geo) => { if (!mat) return; const sk = sigMat2(mat); let e = porMat.get(sk); if (!e) { e = { mat, geos: [], vc: semCor(mat) }; porMat.set(sk, e); } if (e.vc) { geo.userData.cor367 = mat.color; geo.userData.emi367 = mat.emissive ? mat.emissive.clone().multiplyScalar(mat.emissiveIntensity != null ? mat.emissiveIntensity : 1) : null; } e.geos.push(geo); };
    const visivel = (m) => { for (let p = m; p; p = p.parent) if (p.visible === false) return false; return true; };
    const feitos = new Set(); let F378 = null; try { F378 = fotografar378(T, R, W, inv, refOD, chave(obj)); } catch (e) { console.warn('[378] foto das faces do gabinete', obj.tipo, e); } const some378 = (bb) => !!(F378 && F378.some(bb)); if (F378) F378.quadros.forEach((q) => empurra(q.mat, q.geo)); const qT = F378 && F378.quadros.find((q) => q.lado === 0), tras378 = qT ? { geo: qT.saliente, mat: Object.assign(qT.mat.clone(), { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) } : null;   /* a chapa de trás do modelo aberto já vem adiantada (anti z-fighting): a foto fica à frente dela */
    W.traverse((n) => {
      if (feitos.has(n)) return;
      if (n.userData && n.userData._int350) { n.traverse((x) => feitos.add(x)); return; }   /* o interior não aparece com o gabinete fechado */
      if (!n.isMesh && ehMiudo(T, n)) { n.traverse((x) => feitos.add(x)); if (!visivel(n)) return; const bb = caixaEm(T, n, inv); if (bb.isEmpty() || some378(bb)) return; let mat = null; n.traverse((x) => { if (!mat && x.isMesh) mat = Array.isArray(x.material) ? x.material[0] : x.material; }); const s = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3()); const gb = new T.BoxGeometry(Math.max(s.x, 0.0006), Math.max(s.y, 0.0006), Math.max(s.z, 0.0006)).toNonIndexed(); gb.translate(c.x, c.y, c.z); empurra(mat, gb); return; }
      if (!n.isMesh || !n.geometry || !n.geometry.attributes.position || n.isLight || n.isPoints || n.isLine || !visivel(n)) return;
      const g = n.geometry, mat = Array.isArray(n.material) ? n.material[0] : n.material; if (!mat || mat.visible === false) return;
      if (n.isInstancedMesh) { const one = g.index ? g.toNonIndexed() : g.clone(), im = new T.Matrix4(); for (let i = 0; i < n.count; i++) { n.getMatrixAt(i, im); M.multiplyMatrices(inv, n.matrixWorld).multiply(im); if (F378) { if (!g.boundingBox) g.computeBoundingBox(); if (some378(g.boundingBox.clone().applyMatrix4(M))) continue; } const c2 = triDe(one) > LIM367 ? null : one.clone(); if (c2) { c2.applyMatrix4(M); empurra(mat, c2); } } return; }
      M.multiplyMatrices(inv, n.matrixWorld); if (F378) { if (!g.boundingBox) g.computeBoundingBox(); if (some378(g.boundingBox.clone().applyMatrix4(M))) return; } let geo;
      if (triDe(g) > LIM367 && pecaSo(g, refOD)) { if (!g.boundingBox) g.computeBoundingBox(); const s = g.boundingBox.getSize(new T.Vector3()), c = g.boundingBox.getCenter(new T.Vector3()); geo = new T.BoxGeometry(Math.max(s.x, 0.0006), Math.max(s.y, 0.0006), Math.max(s.z, 0.0006)).toNonIndexed(); geo.translate(c.x, c.y, c.z); const C = mat.vertexColors && g.attributes.color; if (C) { const m = [0, 0, 0]; for (let i = 0; i < C.count; i++) { m[0] += C.getX(i); m[1] += C.getY(i); m[2] += C.getZ(i); } geo.userData.med378 = m.map((v) => v / C.count); } }
      else geo = g.index ? g.toNonIndexed() : g.clone();
      geo.applyMatrix4(M); if (F378) { geo = F378.apara(geo); if (!geo) return; } empurra(mat, geo);
    });
    const malhas = []; let leve = 0;
    porMat.forEach(({ mat, geos, vc }) => {
      let n = 0; geos.forEach((q) => { n += q.attributes.position.count; }); if (!n) return;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), VC = vc ? new Float32Array(n * 3) : null; let o = 0;
      const EM = VC && mat.emissive ? new Float32Array(n * 3) : null;
      /* [378ª] peça que já vinha com cor por vértice perdia as cores aqui: a lateral do gabinete saía preta de perto e branca no nível de detalhe médio */
      const CV = !VC && mat.vertexColors && geos.some((q) => q.attributes.color || q.userData.med378) ? new Float32Array(n * 3) : null;
      if (VC) { let o2 = 0; geos.forEach((q) => { const c = q.attributes.position.count, cr = q.userData.cor367 || { r: 1, g: 1, b: 1 }, em = q.userData.emi367 || { r: 0, g: 0, b: 0 }; for (let i = 0; i < c; i++) { const j = (o2 + i) * 3; VC[j] = cr.r; VC[j + 1] = cr.g; VC[j + 2] = cr.b; if (EM) { EM[j] = em.r; EM[j + 1] = em.g; EM[j + 2] = em.b; } } o2 += c; }); }
      geos.forEach((q) => { const c = q.attributes.position.count; if (!q.attributes.normal) q.computeVertexNormals(); P.set(q.attributes.position.array.subarray(0, c * 3), o * 3); N.set(q.attributes.normal.array.subarray(0, c * 3), o * 3); if (q.attributes.uv) U.set(q.attributes.uv.array.subarray(0, c * 2), o * 2); if (CV) { const a = q.attributes.color, m = q.userData.med378 || [1, 1, 1]; for (let i = 0; i < c; i++) { const j = (o + i) * 3; CV[j] = a ? a.getX(i) : m[0]; CV[j + 1] = a ? a.getY(i) : m[1]; CV[j + 2] = a ? a.getZ(i) : m[2]; } } o += c; q.dispose(); });
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('uv', new T.BufferAttribute(U, 2)); geo.computeBoundingBox(); geo.computeBoundingSphere();
      if (VC || CV) geo.setAttribute('color', new T.BufferAttribute(VC || CV, 3));
      const m2 = mat.clone(); m2.userData = Object.assign({}, mat.userData, { compartilhado: true }); if (VC) { m2.color.setRGB(1, 1, 1); m2.vertexColors = true; m2.needsUpdate = true; }
      if (EM) {   /* a cor de emissão de cada peça também vai nos vértices (a peça mantém o mesmo brilho próprio de antes) */
        geo.setAttribute('emi367', new T.BufferAttribute(EM, 3)); m2.emissive.setRGB(0, 0, 0);
        m2.onBeforeCompile = brilho367;   /* [379ª] função do módulo: criada aqui dentro, ela guardava junto o gabinete completo de onde este saiu (milhares de malhas por modelo, para sempre) */
        m2.customProgramCacheKey = chave367;
      } malhas.push({ geo, mat: m2 }); leve += n / 3;
    });
    if (!malhas.length) return null;
    const bb = new T.Box3(); malhas.forEach((x) => bb.union(x.geo.boundingBox));
    const e = { k, malhas, bb, orig, leve: Math.round(leve), tras378 }; C.set(k, e); STATS367[obj.tipo + '|' + modeloDe(obj)] = { orig, leve: e.leve, dc: malhas.length };
    return e;
  }
  const STATS367 = {};
  function montarMedio(engine, def, obj, perfil, baseY) {
    const e = gerarMedio(engine, def, obj, perfil, baseY); if (!e) return false;
    const T = engine.THREE, g = new T.Group(); g.position.setFromMatrixPosition(referencial(T, obj, baseY)); g.rotation.y = rotY(obj.angulo);
    let m0 = null; e.malhas.forEach(({ geo, mat }) => { const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.userData.gs365 = true; m.userData.gs367 = true; g.add(m); if (!m0) m0 = m; });
    g.userData.gs365 = { id: obj.id, k: e.k, medio: true }; g.userData.infraTipo = obj.tipo; engine._group.add(g);
    const bb = e.bb, W = Math.max(0.02, bb.max.x - bb.min.x), H = Math.max(0.02, bb.max.y - bb.min.y), D = Math.max(0.02, bb.max.z - bb.min.z);
    if (window.InfraTipos && InfraTipos.pick) InfraTipos.pick(engine, obj, g, W, H, D, g.position.y + (bb.min.y + bb.max.y) / 2);
    else { const pk = { id: obj.id, type: 'object', ref: obj, pos: { x: obj.x, y: g.position.y + H / 2, z: obj.y } }; pk.center = pk.pos; pk.radius = Math.max(W, H, D) * 0.6; engine.pickables.push(pk); g.userData.pick = pk; g.children.forEach((m) => { m.userData.pick = pk; engine._pickMeshes.push(m); }); }
    if (ehPC(obj.tipo)) { try { const rt = { tipo: 'desktop', obj, grupo: g, fans: [], leds: [], snaps: [], partes: [], tela: null, luz: null, vel: 0, engine, _leve365: true }; if (!engine._pcRuntime) engine._pcRuntime = new Map(); engine._pcRuntime.set(obj.id, rt); if (window.PCSim3D && PCSim3D._aplicarVisual) PCSim3D._aplicarVisual(rt, true); } catch (er) { /* ignora */ } }
    void m0; return true;
  }

  // ─────────────────────────── montagem no motor ───────────────────────────
  const ESTADO = new Map();   /* id → 'leve' | 'det' (como foi montado agora no Ver em 3D) */
  function montar(engine, def, obj, perfil, baseY) {
    const e = gerar(engine, def, obj, perfil, baseY); if (!e) return false;
    const T = engine.THREE, g = new T.Group(); g.position.setFromMatrixPosition(referencial(T, obj, baseY)); g.rotation.y = rotY(obj.angulo);
    const mesh = new T.Mesh(e.geo, e.mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.gs365 = true; g.add(mesh);
    g.userData.gs365 = { id: obj.id, k: e.k }; g.userData.infraTipo = obj.tipo; engine._group.add(g);
    const bb = e.bb, W = Math.max(0.02, bb.max.x - bb.min.x), H = Math.max(0.02, bb.max.y - bb.min.y), D = Math.max(0.02, bb.max.z - bb.min.z);
    if (window.InfraTipos && InfraTipos.pick) InfraTipos.pick(engine, obj, g, W, H, D, g.position.y + (bb.min.y + bb.max.y) / 2);
    else { const pk = { id: obj.id, type: 'object', ref: obj, pos: { x: obj.x, y: g.position.y + H / 2, z: obj.y } }; pk.center = pk.pos; pk.radius = Math.max(W, H, D) * 0.6; engine.pickables.push(pk); g.userData.pick = pk; mesh.userData.pick = pk; engine._pickMeshes.push(mesh); }
    /* PC simulado: continua um PC (liga/desliga pelo E, cabos nas portas) — só sem as peças desenhadas */
    if (ehPC(obj.tipo)) { try { const rt = { tipo: 'desktop', obj, grupo: g, fans: [], leds: [], snaps: [], partes: [], tela: null, luz: null, vel: 0, engine, _leve365: true }; if (!engine._pcRuntime) engine._pcRuntime = new Map(); engine._pcRuntime.set(obj.id, rt); if (window.PCSim3D && PCSim3D._aplicarVisual) PCSim3D._aplicarVisual(rt, true); } catch (er) { /* ignora */ } }
    return true;
  }
  const ehFalso = (eng) => !eng || eng._lod351Falso;
  let meu = null;
  function instalar() {
    const OT = window.ObjectTypes; if (!OT || !OT.tryBuildMesh3D || OT.tryBuildMesh3D === meu) return;
    if (!OT._lod351 && !(instalar.n = (instalar.n || 0) + 1, instalar.n > 20)) return;   /* espera o LOD 351 se instalar (fica por fora dele) */
    const t0 = OT.tryBuildMesh3D;
    meu = function (engine, obj, perfil, baseY, wf, cw) {
      if (obj && !wf && !ehFalso(engine) && elegivel(obj)) {
        const principal = !!(window.View3D && View3D._engine === engine);
        const pd = precisaDetalhe(obj);
        if (!pd) {
          for (const tipo of this._order) { const def = this._defs[tipo]; if (!def || typeof def.matchesMesh3D !== 'function' || typeof def.buildMesh3D !== 'function') continue; let ok = false; try { ok = !!def.matchesMesh3D(obj, perfil); } catch (e) { ok = false; } if (!ok) continue;
            try { if (querLeve(obj) ? montar(engine, def, obj, perfil, baseY) : montarMedio(engine, def, obj, perfil, baseY)) { if (principal) ESTADO.set(obj.id, 'leve'); return true; } } catch (e) { console.warn('[365] gabinete simplificado', obj.tipo, e); }
            break; }
        } else if (pd !== 'escolhido') {   /* [367ª] aberto/acessando: peças simples + troca das peças pesadas (não o detalhado) */
          if (principal) ESTADO.set(obj.id, 'det');
          const antes = engine._group ? engine._group.children.length : 0, f0 = window.PCPecasSimples352; window.PCPecasSimples352 = true;
          let r; try { r = t0.apply(this, arguments); } finally { window.PCPecasSimples352 = f0; }
          try { if (engine._group) engine._group.children.slice(antes).forEach((g) => aliviar(engine.THREE, g, ehPC(obj.tipo) ? null : new engine.THREE.Box3().setFromObject(g))); } catch (e) { console.warn('[367] intermediário aberto', e); }
          /* [378ª] aberto, a traseira também é a foto (a chapa pesada continua como caixa escura atrás dela) */
          try { const g0 = engine._group && engine._group.children[antes], fechado = Object.assign({}, obj, { abertos: null, pc: Object.assign({}, obj.pc, { tampaAberta: false, tampaDirAberta: false, frenteFora: false }) }), def = this._order.map((t) => this._defs[t]).find((q) => { try { return q && typeof q.matchesMesh3D === 'function' && typeof q.buildMesh3D === 'function' && q.matchesMesh3D(obj, perfil); } catch (er) { return false; } }), e = def && ehPC(obj.tipo) && g0 && gerarMedio(engine, def, fechado, perfil, baseY); if (e && e.tras378) { const T = engine.THREE, m = new T.Mesh(e.tras378.geo, e.tras378.mat); m.userData.gs365 = true; m.userData.semColisao = true; g0.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.matrix.copy(g0.matrixWorld).invert().multiply(referencial(T, obj, baseY)); g0.add(m); } } catch (e) { console.warn('[378] traseira do gabinete aberto', e); }
          return r;
        }
        if (principal) ESTADO.set(obj.id, 'det');
      }
      return t0.apply(this, arguments);
    };
    OT.tryBuildMesh3D = meu;
  }

  /* troca sozinho: abriu a tampa / acessou o PC → detalhado; fechou → simplificado de novo */
  function passo() {
    instalar(); ganchoMao366();
    if (MAO366.size && !(window.PCSim3D && PCSim3D._mao)) MAO366.clear();
    const V = window.View3D, eng = V && V._engine, map = V && V._map; if (!eng || !eng._ready || !map || !eng.rebuildObjectIncremental) { if (ESTADO.size && !(eng && eng._ready)) ESTADO.clear(); return; }
    let n = 0;
    ESTADO.forEach((st, id) => {
      if (n >= 3) return; const o = (map.objects || []).find((x) => x.id === id); if (!o) { ESTADO.delete(id); return; }
      const quer = (elegivel(o) && !precisaDetalhe(o)) ? 'leve' : 'det';
      if (quer !== st) { n++; try { eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } if (ESTADO.get(id) === st) ESTADO.set(id, quer); }
    });
  }
  setInterval(() => { try { passo(); } catch (e) { console.warn('[365] gabinete simplificado', e); } }, 400);

  // ─────────────────────────── janela de propriedades: "🧊 Modelo 3D" ───────────────────────────
  const fmt = (n) => Number(n || 0).toLocaleString('pt-BR');
  const donoDe = (pn) => pn._ctxHist || ((window.View3D && View3D._container && View3D._container.contains(pn)) ? View3D : window.MapView);
  const objDe = (pn) => { const d = donoDe(pn), m = d && d._map; return m && (m.objects || []).find((o) => String(o.id) === pn.dataset.entityId); };
  function textoOpcoes(o) {
    const st = STATS[o.tipo + '|' + modeloDe(o)];
    const sm = STATS367[o.tipo + '|' + modeloDe(o)];
    return [['medio', '🧩 Intermediário (padrão) — ' + (sm ? fmt(sm.leve) + ' triângulos, ' + sm.dc + ' chamadas; abre e troca peças' : 'poucas faces; abre e troca peças')], ['simplificado', '🧊 Simplificado — ' + (st ? fmt(st.leve) + ' triângulos, 1 chamada de desenho' : 'menos de 1.000 faces')], ['detalhado', '🔬 Detalhado — ' + (st ? fmt(st.orig) + ' triângulos' : 'modelo completo, com todas as peças')]];
  }
  function definir(pn, o, v) {
    const dono = donoDe(pn), map = dono && dono._map; if (!map) return;
    const antes = o.detalhe365 || 'medio'; const aplicar = (x) => { if (x === 'detalhado') o.detalhe365 = 'detalhado'; else if (x === 'simplificado' || x === 'leve') o.detalhe365 = 'leve'; else delete o.detalhe365; try { dono._saveMap ? dono._saveMap() : DB.saveMap(map); } catch (e) { /* ignora */ }
      try { const V = window.View3D; if (V && V._map === map && V._engine && V._engine.rebuildObjectIncremental) V._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } };
    aplicar(v);
    try { History.push({ label: '🧊 modelo 3D ' + v, undo: () => aplicar(antes), redo: () => aplicar(v) }); } catch (e) { /* ignora */ }
    try { Utils.toast(v === 'detalhado' ? '🔬 Modelo detalhado neste objeto (todas as peças).' : v === 'simplificado' ? '🧊 Modelo simplificado: 24 triângulos e 1 chamada de desenho (ao abrir, vira o intermediário).' : '🧩 Modelo intermediário (padrão): leve, abre e troca as peças.', { type: 'ok' }); } catch (e) { /* ignora */ }
  }
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (!pn.isConnected || !pn.dataset.entityId) return; const o = objDe(pn); const lin0 = pn.querySelector(':scope .gs365-linha');
      if (!o || !elegivel(o)) { if (lin0) lin0.remove(); return; }
      const val = querDetalhado(o) ? 'detalhado' : querLeve(o) ? 'simplificado' : 'medio';
      if (lin0) { const s = lin0.querySelector('select'); if (s && document.activeElement !== s) { const ops = textoOpcoes(o); [...s.options].forEach((op, i) => { if (op.textContent !== ops[i][1]) op.textContent = ops[i][1]; }); if (s.value !== val) s.value = val; } return; }
      const lin = document.createElement('div'); lin.className = 'gs365-linha'; lin.style.cssText = 'display:flex;gap:6px;align-items:center;margin:4px 8px 0;font-size:12px;';
      lin.title = 'Nível de detalhe do modelo 3D deste gabinete/PC. Intermediário (padrão): fechado, as faces com peças pesadas são a foto do modelo detalhado (portas, grades, vidro com o interior); aberto, mostra as peças, com as pesadas trocadas por caixas. Leve, abre e troca as peças. Simplificado: as 6 vistas do modelo numa textura, com os furos das grades transparentes — menos de 1.000 faces e 1 chamada de desenho. Detalhado: todas as peças (o detalhado volta sozinho ao abrir a tampa ou acessar o PC).';
      lin.innerHTML = '<span style="white-space:nowrap">🧊 Modelo 3D:</span><select class="gs365-sel" style="flex:1;min-width:0"></select>';
      const s = lin.querySelector('select'); textoOpcoes(o).forEach(([v, t]) => { const op = document.createElement('option'); op.value = v; op.textContent = t; s.appendChild(op); }); s.value = val;
      ['pointerdown', 'mousedown', 'keydown'].forEach((t) => lin.addEventListener(t, (e) => e.stopPropagation()));
      s.addEventListener('change', () => definir(pn, o, s.value));
      const ref = pn.querySelector(':scope > .cc365-linha') || pn.querySelector(':scope > .pp329-copiar') || pn.firstElementChild;
      if (ref && ref.nextSibling) pn.insertBefore(lin, ref.nextSibling); else pn.appendChild(lin);
    });
  }
  setInterval(rodar, 450); if (window.AoPainel332) { try { AoPainel332(rodar); } catch (e) { /* ignora */ } }

  // ─────────────────────────── catálogo sem a duplicata (gabinete2 = mesmos modelos do gabinete) ───────────────────────────
  const DUPLICADOS = new Set(['gabinete2']);
  function filtrarCatalogo() {
    const I = window.Icons; if (!I || typeof I.mapObjectCatalog !== 'function' || I.mapObjectCatalog._gs365) return;
    const f0 = I.mapObjectCatalog; const f = function () { const r = f0.apply(this, arguments); return Array.isArray(r) ? r.filter((o) => !DUPLICADOS.has(o && o.key)) : r; }; f._gs365 = true; I.mapObjectCatalog = f;
  }
  filtrarCatalogo(); setTimeout(filtrarCatalogo, 0);

  window.GabineteSimples365 = { aliviar, gerarMedio, montarMedio, STATS367, querLeve, elegivel, precisaDetalhe, gerar, montar, ESTADO, STATS, POR_RENDER, TIPOS_PC, TIPOS_OD, DUPLICADOS };
})();
