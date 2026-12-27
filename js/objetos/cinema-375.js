/* =====================================================================================================================
 * js/objetos/cinema-375.js — [375ª rodada, lote 5 (E), 23/12/2026] CINEMATÓGRAFO: PROJEÇÃO, FITA, GIROS E TROCA DE ROLO (window.Cinema375)
 *
 * Pedidos (literais): "deve ser possível colocar um rolo com filme neles de modo que seja exibido de verdade. Deve ter a animação do rolo
 *  passando. Dentro da caixa deve ter o rolo sendo passado também com as gravuras na fita. Certifique-se de que a velocidade de giro da
 *  manivela, do rolo e de alguma outra peça de giro estejam certas e girando para o sentido correto. Ao posicionar uma parede na frente do
 *  projetor ou uma superfície, deve ser impresso nela. Faça o esticar de acordo com a posição da superfície de projeção. Isso deve ser uma
 *  opção nas propriedades do objeto. Por padrão, aparece mesmo sem ter superfície de projeção. […] opção […] para bater no anteparo […]. Ao se
 *  trocar o rolo, deve ter a animação de troca do rolo. No campo 'Carregar rolo', ao se ter colocado um rolo do cenário, deve aparecer na lista
 *  de opções. Verifique se para de funcionar, dependendo das configurações aplicadas nas 'configurações 3D'." e "Fiz um teste, porém não
 *  apareceu o filme sendo projetado."
 * CAUSAS (medidas com o mapa de teste do pedido):
 *  1. a parede estava ASSADA (assar automático): a malha dela fica escondida (visible = false) e quem é desenhada é a malha fundida da célula.
 *     A busca da superfície descartava malhas escondidas → nenhuma superfície → a imagem não era mostrada (só o facho aparecia);
 *  2. sem superfície à frente a imagem era escondida de propósito;
 *  3. no Modo leve o aparelho virava caixa (sem lente, sem fita); com "sem texturas" a fita perdia as gravuras;
 *  4. o modo estudo e o cenário dividiam a mesma lista de aparelhos: com o estudo aberto, um apagava a projeção do outro.
 * O QUE FAZ:
 *  • projeção de verdade: uma malha 16 × 12 cujos raios saem da objetiva e param na primeira superfície (parede, tela, porta, canto, chão): a
 *    imagem estica e entorta conforme a posição da superfície; as bordas são refinadas; o que não encontra nada não é desenhado;
 *  • onde a imagem aparece: automático (superfície se houver, senão no ar), só no anteparo, ou sempre no ar a N metros;
 *  • giros calculados do próprio filme: velocidade da fita = quadros/s × 19 mm; carretel = velocidade ÷ raio do rolo naquele instante (acelera
 *    ao esvaziar; o de baixo desacelera ao encher); manivela = 8 quadros por volta; cruz de malta = 90° por quadro, aos trancos; obturador = 1
 *    volta por quadro; garra desce puxando e volta solta;
 *  • troca do rolo animada: o antigo sai do eixo, o novo entra, a fita desce pela caixa e só então o filme começa.
 * [376ª] "O filme deve ir para algum lugar de verdade. Para ver o filme novamente, deve ser rebobinado." e "poder gravar verdadeiramente o que
 *  estiver a frente da câmera": a posição do filme (em quadros) fica no próprio rolo (rolo.pos); ao acabar, fica acabado até rebobinar; no
 *  Lumière o filme cai numa caixa, na câmera e no 35 mm vai para outra bobina; filmando, cada quadro é uma foto tirada pela objetiva. As
 *  engrenagens seguem a tabela Cine376.GIROS (js/objetos/cinematografo-376.js).
 * Cada motor 3D (cenário, modo estudo) tem o próprio estado. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2, PASSO = 0.019, OD = window.ObjDet, X = () => window.Cinematografo, C6 = () => window.Cine376;
  const suave = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2800 }); } catch (e) { /* ignora */ } };
  const CTX = new WeakMap(), MOTORES = new Set();   /* motor → { lista, tLista, PJ, FT, ULT, TR } */
  const ctx = (eng) => { let c = CTX.get(eng); if (!c) { c = { lista: [], tLista: 0, PJ: new Map(), FT: new Map(), ULT: new Map(), TR: new Map(), MO: new Map() }; CTX.set(eng, c); MOTORES.add(eng); } return c; };
  const chaveRolo = (r) => (r && r.virgem ? 'virgem|' + (r.uid || r.mod) + '|' + r.metros : r ? [r.filme || '', r.nome || '', r.metros || 0, (r.quadros || []).length, r.fps || 0].join('|') : '');
  const software = () => { try { return !!(window.App374 && App374.software && App374.software()); } catch (e) { return false; } };
  /** adaptações para desempenho: tamanho da imagem e quantas vezes por segundo ela é trocada (automático: conforme a placa de vídeo) */
  const QUAL = { baixa: { w: 256, h: 192, ups: 12, fila: 36 }, media: { w: 384, h: 288, ups: 24, fila: 48 }, alta: { w: 640, h: 480, ups: 24, fila: 72 } };
  const qualidade = (o) => QUAL[o.cineQualidade375] || (software() ? QUAL.baixa : QUAL.media);
  const conteudo = (m) => { m.userData.semShader293 = true; m.userData.manterPBR = true; m.userData.manterTextura = true; return m; };   /* nenhuma troca de material das Configurações 3D mexe aqui */

  /* ═════════ 1) SUPERFÍCIE: quem pode receber a imagem ═════════ */
  /* [375ª E] malha escondida pelo assador, pelo corte por setor ou pela otimização continua lá (é a cópia fundida que é desenhada): vale como
     anteparo. Só não vale o que a pessoa escondeu (visibility = false), vidro e a própria projeção. */
  function recebe(m, g) {
    if (!m || !m.isMesh || !m.geometry || m.userData.naoPick) return false; const u = m.userData;
    if (m.visible === false && !(u.assadorUiFora || u.assadorUiFolha || u.corte372 || u.oh350Fora)) return false;
    if (u.pick && u.pick.ref && u.pick.ref.visibility === false) return false;
    const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (mt && mt.transparent && (mt.opacity < 0.6 || mt.transmission > 0.3)) return false;
    let p = m; while (p) { if (p === g) return false; p = p.parent; } return true;
  }
  const _v = {};
  function candidatos(T, eng, g, pos, dir, tg) {
    _v.s = _v.s || new T.Sphere(); _v.d = _v.d || new T.Vector3(); const L = [], P = eng._pickMeshes || [];
    for (let i = 0; i < P.length; i++) { const m = P[i]; if (!m || !m.geometry) continue; if (!m.geometry.boundingSphere) { try { m.geometry.computeBoundingSphere(); } catch (e) { continue; } }
      _v.s.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); _v.d.copy(_v.s.center).sub(pos); const z = _v.d.dot(dir), r = _v.s.radius; if (z < -r || z > 25 + r) continue;
      const lat = Math.sqrt(Math.max(0, _v.d.lengthSq() - z * z)); if (lat > (Math.max(0, z) + r) * tg + r) continue; if (recebe(m, g)) L.push(m); }
    return L;
  }
  const assinatura = (L, base) => { let a = base; for (let i = 0; i < L.length; i++) { const e = L[i].matrixWorld.elements; a = (a * 31 + e[0] * 7.1 + e[2] * 3.3 + e[8] * 1.7 + e[12] * 101 + e[13] * 57 + e[14] * 211 + L[i].id) % 1e9; } return Math.round(a * 1000); };

  /** malha da imagem: raios da objetiva; devolve { pos, uv, idx, fora, dist, cantos } no mundo */
  function varrer(T, pos, ex, ey, dir, tx, ty, L, NX, NY) {
    const rc = new T.Raycaster(pos.clone(), dir.clone(), 0.05, 25), d = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
    const raio = (u, v) => { d.copy(dir).addScaledVector(ex, (u - 0.5) * 2 * tx).addScaledVector(ey, (v - 0.5) * 2 * ty); const L0 = d.length(); d.divideScalar(L0); rc.ray.direction.copy(d); const hs = rc.intersectObjects(L, false); let h = null; for (let i = 0; i < hs.length; i++) if (hs[i].face) { h = hs[i]; break; } if (!h) return null;
      n.copy(h.face.normal).applyMatrix3(nm.getNormalMatrix(h.object.matrixWorld)).normalize(); if (n.dot(d) > 0) n.negate(); return { x: h.point.x + n.x * 0.006 - d.x * 0.002, y: h.point.y + n.y * 0.006 - d.y * 0.002, z: h.point.z + n.z * 0.006 - d.z * 0.002, nx: n.x, ny: n.y, nz: n.z, prof: h.distance / L0, cos: Math.abs(n.dot(d)), u, v }; };
    const G = []; let frente = 0; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const h = raio(i / NX, j / NY); if (h && h.cos > 0.17) frente++; G.push(h); }
    const posA = [], uvA = [], idx = [], mapa = new Map(), vert = (h) => { let k = mapa.get(h); if (k == null) { k = posA.length / 3; posA.push(h.x, h.y, h.z); uvA.push(h.u, h.v); mapa.set(h, k); } return k; };
    const junto = (a, b) => { const e = Math.abs((b.x - a.x) * a.nx + (b.y - a.y) * a.ny + (b.z - a.z) * a.nz); return e < 0.02 && a.nx * b.nx + a.ny * b.ny + a.nz * b.nz > 0.9; };
    const quad = (a, b, c, e) => { const A = vert(a), B = vert(b), C = vert(c), E = vert(e); idx.push(A, B, C, B, E, C); };
    const celula = (a, b, c, e, u0, v0, du, dv, prof) => {
      const todos = a && b && c && e; if (todos && junto(a, b) && junto(a, c) && junto(a, e) && junto(b, e)) { quad(a, b, c, e); return; }
      if (!prof) { if (!(a || b || c || e)) return; if (todos) { const m = Math.min(a.prof, b.prof, c.prof, e.prof), M = Math.max(a.prof, b.prof, c.prof, e.prof); if (M - m < m * Math.max(du * tx, dv * ty) * 5) quad(a, b, c, e); } return; }
      if (!(a || b || c || e)) return; const s = 4, H = []; for (let j = 0; j <= s; j++) for (let i = 0; i <= s; i++) H.push(i === 0 && j === 0 ? a : i === s && j === 0 ? b : i === 0 && j === s ? c : i === s && j === s ? e : raio(u0 + du * i / s, v0 + dv * j / s));
      for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) celula(H[j * (s + 1) + i], H[j * (s + 1) + i + 1], H[(j + 1) * (s + 1) + i], H[(j + 1) * (s + 1) + i + 1], u0 + du * i / s, v0 + dv * j / s, du / s, dv / s, 0);
    };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) celula(G[j * (NX + 1) + i], G[j * (NX + 1) + i + 1], G[(j + 1) * (NX + 1) + i], G[(j + 1) * (NX + 1) + i + 1], i / NX, j / NY, 1 / NX, 1 / NY, 1);
    const cantos = [G[0], G[NX], G[NY * (NX + 1) + NX], G[NY * (NX + 1)]], meio = G[(NY >> 1) * (NX + 1) + (NX >> 1)];
    return { pos: posA, uv: uvA, idx, frente: frente / G.length, meio, cantos };
  }

  /* ═════════ 2) PROJEÇÃO ═════════ */
  function novoEstado(T, eng, o) {
    const q = qualidade(o), cv = document.createElement('canvas'); cv.width = q.w; cv.height = q.h; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter;
    const plano = new T.Mesh(new T.BufferGeometry(), conteudo(new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false, fog: false })));
    const cone = new T.Mesh(new T.BufferGeometry(), conteudo(new T.MeshBasicMaterial({ color: 0xfff2d0, vertexColors: true, transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false })));
    plano.name = 'cinema375-imagem'; cone.name = 'cinema375-facho'; plano.renderOrder = 5; cone.renderOrder = 6; [plano, cone].forEach((m) => { m.userData.naoPick = true; m.userData.semAssar = true; m.raycast = () => {}; eng.scene.add(m); });
    const st = { plano, cone, cv, g2: cv.getContext('2d', { willReadFrequently: true }), tex, t: 0, ultQ: -1, img: new Map(), tRay: 0, fim: false, visto: 0, ups: q.ups, tUp: 0, ass: null }; plano.onBeforeRender = () => { st.visto = performance.now(); }; return st;
  }
  function limpar(c, id) { const st = c.PJ.get(id); if (!st) return; [st.plano, st.cone].forEach((m) => { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); }); st.tex.dispose(); c.PJ.delete(id); }
  const quadroPronto = (st, r, i) => { const n = r.quadros.length; for (let k = 0; k < 14; k++) { const url = r.quadros[(i + k) % n]; if (!st.img.has(url)) { const im = new Image(); im.decoding = 'async'; im.src = url; st.img.set(url, im); if (st.img.size > 420) st.img.delete(st.img.keys().next().value); } } const im = st.img.get(r.quadros[i % n]); return !!(im && im.complete && im.naturalWidth); };   /* os próximos quadros são carregados antes da hora (senão a imagem piscava preto na primeira volta) */
  function geometria(T, st, o, eng, g, pos, dir, ex, ey) {
    const razao = +o.cineRazao || 2, tx = 0.5 / razao, ty = tx * 0.75, modo = o.cineAnteparo375 || 'auto', estica = o.cineEsticar375 !== false, dAr = Math.max(0.4, Math.min(25, +o.cineDistAr375 || 4));
    const L = modo === 'ar' ? [] : candidatos(T, eng, g, pos, dir, Math.hypot(tx, ty)), base = Math.round((pos.x * 13 + pos.y * 17 + pos.z * 19 + dir.x * 23 + dir.y * 29 + dir.z * 31 + razao * 37 + dAr * 41) * 1e4) / 1e4 + (estica ? 0.5 : 0) + modo.length, ass = assinatura(L, base);
    if (st.ass === ass) return; const t0 = performance.now(); st.ass = ass;
    let R = L.length ? varrer(T, pos, ex, ey, dir, tx, ty, L, 16, 12) : null; const tem = R && R.idx.length && ((R.meio && R.meio.cos > 0.17) || R.frente > 0.2);   /* o chão visto de raspão não é anteparo: sem nada na frente, a imagem fica no ar */
    let d = dAr, cantos;
    if (tem) {
      d = R.meio ? R.meio.prof : R.cantos.filter(Boolean).reduce((a, h) => Math.max(a, h.prof), 1); st.onde = 'superficie';
      if (!estica && R.meio) {   /* retângulo reto na superfície do centro, sem a deformação do ângulo */
        const m = R.meio, n = new T.Vector3(m.nx, m.ny, m.nz), cx = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), n); if (cx.lengthSq() < 1e-4) cx.copy(ex).negate(); cx.normalize(); if (cx.dot(ex) < 0) cx.negate(); const cy = new T.Vector3().crossVectors(n, cx).normalize(); if (cy.dot(ey) < 0) cy.negate(); const w = d * tx, h = d * ty, p = [];
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { p.push(m.x + cx.x * a * w + cy.x * b * h, m.y + cx.y * a * w + cy.y * b * h, m.z + cx.z * a * w + cy.z * b * h); }); R = { pos: p, uv: [0, 0, 1, 0, 0, 1, 1, 1], idx: [0, 1, 2, 1, 3, 2] };
      }
      cantos = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => { const h = R.cantos && R.cantos[i], k = h ? h.prof : d; return pos.clone().addScaledVector(dir, k).addScaledVector(ex, a * tx * k).addScaledVector(ey, b * ty * k); });
    } else {
      st.onde = modo === 'superficie' ? 'nada' : 'ar'; const cen = pos.clone().addScaledVector(dir, d), p = []; cantos = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cen.clone().addScaledVector(ex, a * tx * d).addScaledVector(ey, b * ty * d)); [0, 1, 3, 2].forEach((i) => p.push(cantos[i].x, cantos[i].y, cantos[i].z)); R = { pos: p, uv: [0, 0, 1, 0, 0, 1, 1, 1], idx: [0, 1, 2, 1, 3, 2] };
    }
    st.dist = d; st.larg = d * tx * 2; st.alt = d * ty * 2; const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(R.pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(R.uv, 2)); geo.setIndex(R.idx); geo.computeBoundingSphere(); st.plano.geometry.dispose(); st.plano.geometry = geo;
    /* facho: pirâmide da objetiva até os quatro cantos da imagem, mais fraca longe */
    { const p = [], c = [], b = 0.012; const ini = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, e]) => pos.clone().addScaledVector(ex, a * b).addScaledVector(ey, e * b * 0.75)); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; [[ini[i], 1], [cantos[i], 0.22], [ini[j], 1], [ini[j], 1], [cantos[i], 0.22], [cantos[j], 0.22]].forEach(([v, k]) => { p.push(v.x, v.y, v.z); c.push(k, k, k); }); } const gf = new T.BufferGeometry(); gf.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gf.setAttribute('color', new T.Float32BufferAttribute(c, 3)); gf.computeBoundingSphere(); st.cone.geometry.dispose(); st.cone.geometry = gf; }
    st.ms = performance.now() - t0; st.espera = Math.max(300, Math.min(4000, st.ms * 30));   /* cena pesada: confere menos vezes */
  }
  function passo(dt, view, eng) {
    if (!eng || !eng.scene || !eng.THREE || !eng._group) { MOTORES.forEach((e) => { if (!e._group || !e.scene) { const c = CTX.get(e); if (c) c.PJ.forEach((_, id) => limpar(c, id)); MOTORES.delete(e); } }); return; }
    const T = eng.THREE, agora = performance.now(), c = ctx(eng), K = X(); if (!K) return;
    if (agora - c.tLista > 500 || c.grupo !== eng._group) { c.tLista = agora; c.grupo = eng._group; c.lista = eng._group.children.filter((g) => g.userData && g.userData.objRef && g.userData.objRef.tipo === 'cinematografo'); const vivos = new Set(c.lista.map((g) => g.userData.objRef.id)); c.PJ.forEach((_, id) => { if (!vivos.has(id)) limpar(c, id); }); c.FT.forEach((_, id) => { if (!vivos.has(id)) tirarFita(c, id); }); }
    if (dt > 0) { const real = c.tRel ? (agora - c.tRel) / 1000 : dt; c.tRel = agora; if (dt >= 0.03 && real > dt && real < 8 && eng === (window.View3D && View3D._engine)) dt = Math.min(0.5, real); }   /* poucos quadros por segundo: o filme segue o relógio (não fica em câmera lenta) */
    c.lista.forEach((g) => {
      const o = g.userData.objRef; if (!o || !g.parent) return; const r = K.roloDe(o.rolo ? o : null), modelo = OD.modeloDe(o);
      trocas(c, g, o, r, T, dt); const M = andar(c, o, r, dt, K), filma = K.modoDe(o) === 'filmar'; if (filma && r && o.ligado && !M.fim && !c.TR.get(o.id)) filmar(T, eng, g, o, r, M, K, c); if (!o.ligado || filma || M.reb) { limpar(c, o.id); return; }
      let st = c.PJ.get(o.id); const chQ = o.cineQualidade375 || 'auto'; if (st && (st.chQ !== chQ || !st.plano.parent)) { limpar(c, o.id); st = null; } if (!st) { st = novoEstado(T, eng, o); st.chQ = chQ; c.PJ.set(o.id, st); }
      const chR = chaveRolo(r); if (st.chR !== chR) { st.chR = chR; st.ultQ = -1; }
      /* objetiva: posição e eixos (a imagem fica de pé: "em cima" do aparelho é "em cima" da imagem) */
      let lente = st.lente; if (!lente || !lente.parent || st.g !== g) { lente = null; g.traverse((x) => { if (!lente && x.userData && x.userData.parte === 'lente') lente = x; }); st.lente = lente; st.g = g; }
      if (agora - st.tRay > (st.espera || 300)) {
        st.tRay = agora; g.updateWorldMatrix(true, false); const pos = new T.Vector3(), q = new T.Quaternion(); if (lente) { lente.updateWorldMatrix(true, false); lente.getWorldPosition(pos); } else { g.getWorldPosition(pos); pos.y += modelo === 'projetor_35mm' ? 1.13 : 0.1; } g.getWorldQuaternion(q);
        const dir = new T.Vector3(0, 0, 1).applyQuaternion(q).normalize(), ey = new T.Vector3(0, 1, 0).applyQuaternion(q).normalize(), ex = new T.Vector3().crossVectors(dir, ey).normalize(); pos.addScaledVector(dir, modelo === 'projetor_35mm' ? 0.15 : 0.065); geometria(T, st, o, eng, g, pos, dir, ex, ey);
      }
      const tr = c.TR.get(o.id), brilho = Math.max(0.2, Math.min(2, +o.cineBrilho375 || 1)), rd = +((eng._config || {}).renderDistance) || 0, cam = eng.camera3, longe = rd > 0 && cam && st.plano.geometry.boundingSphere && st.cone.geometry.boundingSphere && st.cone.geometry.boundingSphere.distanceToPoint(cam.position) > rd * 1.1, mostra = !tr && !longe && st.onde !== 'nada'; st.plano.visible = mostra; st.cone.visible = !tr && !longe && o.cineFacho375 !== false;   /* além da distância de renderização nada disso é desenhado */ if (tr) { st.ultQ = -1; return; }
      const fps = +o.cineFps || (r && r.fps) || 16, M_ = st.plano.material; M_.opacity = st.onde === 'ar' ? 0.97 : 0.93;
      if (!r) { const gx = st.g2; if (st.ultQ !== -2) { st.ultQ = -2; gx.fillStyle = '#f1e9d2'; gx.fillRect(0, 0, st.cv.width, st.cv.height); st.tex.needsUpdate = true; } M_.opacity = 0.7; M_.color.setScalar(brilho * 0.95); return; }   /* sem rolo: só a luz branca */
      if (M.fim) { if (st.ultQ !== -3) { st.ultQ = -3; const gx = st.g2; gx.fillStyle = '#f1ead6'; gx.fillRect(0, 0, st.cv.width, st.cv.height); st.tex.needsUpdate = true; } M_.color.setScalar(brilho); return; }   /* o filme acabou: não há mais nada na janela, só a luz da lâmpada */
      const lenta = fps <= 6, fase = M.q % 1, passa = !lenta || C6().aberto(modelo, fase); if (!passa) { st.plano.visible = false; st.cone.visible = false; }   /* em câmera lenta vê-se o obturador tapar a luz enquanto o filme anda */
      const qn = Math.floor(M.q);
      if (qn !== st.ultQ && (agora - st.visto < 700 || st.ultQ < 0) && agora - st.tUp >= 1000 / st.ups - 6) { if (!(r.quadros && r.quadros.length) || quadroPronto(st, r, qn)) { st.ultQ = qn; st.tUp = agora; K.desenharQuadro(st, r, qn / fps, qn); } }   /* fora da vista (ou acima do limite de trocas) o filme corre, mas a imagem não é redesenhada */
      M_.color.setScalar(brilho * (0.92 + Math.sin(agora * 0.3) * 0.03 + ((Math.sin(qn * 12.9898) * 43758.5453) % 1) * 0.05));   /* cintilação do obturador */
    });
  }

  /* ═════════ 2b) [376ª] ONDE O FILME ESTÁ: andar, acabar, rebobinar ═════════ */
  const segReb = (n) => Math.min(14, 2.5 + n / 260);   /* rebobinar: de 3 a 14 s, conforme o tamanho do rolo */
  function andar(c, o, r, dt, K) {
    let M = c.MO.get(o.id); if (!M) { M = { q: 0, qm: 0, reb: false, ch: null }; c.MO.set(o.id, M); } const ch = chaveRolo(r); if (M.ch !== ch) { M.ch = ch; M.q = r ? Math.max(0, +r.pos || 0) : 0; M.reb = false; M.fim = false; }
    /* [377ª] "quando se está olhando dentro dele, as animações dos movimentos das engrenagens e da manivela acabam parando de funcionar. Os movimentos das
       engrenagens, da alavanca e de todas as outras peças que se movem devem continuar se movendo." CAUSA: o ângulo de todas as peças saía da posição do
       filme. O rolo de 17 m passa em 56 s; quando ele acabava (ou sem rolo), a posição não mudava mais e o mecanismo inteiro congelava com o aparelho
       ligado. Agora a manivela segue girando enquanto estiver ligado: M.extra são os quadros que ela dá sem filme na janela.
       2ª CAUSA (só de perto): por dentro cada quadro da tela demora mais; com 2, 4 ou 8 quadros de filme inteiros entre um desenho e o outro, o came, o
       obturador e a manivela davam voltas inteiras e apareciam sempre na mesma posição, como roda de carroça no cinema. O mecanismo desenhado (M.vis)
       passou a avançar uma fração de volta por desenho, nunca uma volta inteira; quando há quadros de sobra, volta a andar igual ao filme */
    if (M.extra == null) M.extra = 0; const gira = !!o.ligado && !M.reb && !c.TR.get(o.id), livre = gira && (!r || M.fim); if (gira) { const av = (+o.cineFps || (r && r.fps) || 16) * Math.min(0.5, Math.max(0, dt || 0)); if (M.vis == null) M.vis = M.q + M.extra; M.vis += av <= 0.45 ? av : av < 1.4 ? 0.42 : av < 2.4 ? 1.4 : 2.4; if (av <= 0.45) { let f = (M.q + M.extra + av - M.vis) % 1; if (f > 0.5) f -= 1; else if (f < -0.5) f += 1; M.vis += Math.max(-0.06, Math.min(0.06, f)); } } if (livre) M.extra += (+o.cineFps || (r && r.fps) || 16) * Math.min(0.5, Math.max(0, dt || 0)); else if (r && !M.fim && M.extra % 1) M.extra = Math.ceil(M.extra);
    if (!r) { M.fim = false; M.v = 0; return M; } const cap = K.capacidade(r), filma = K.modoDe(o) === 'filmar', fps = +o.cineFps || r.fps || 16, lim = filma ? cap : K.quadrosDo(r), d = Math.min(0.5, Math.max(0, dt || 0)); M.lim = lim; M.cap = cap;
    if (M.reb) { M.v = -Math.max(60, cap / segReb(cap)); M.q += M.v * d; if (M.q <= 0) { M.q = 0; M.reb = false; M.v = 0; r.pos = 0; K.gravarObj(o, { rolo: r }); toast('⏪ "' + K.nomeRolo(r) + '" rebobinado. ' + (filma ? '' : 'E liga e o filme recomeça.')); } r.pos = Math.floor(M.q); M.fim = false; return M; }
    if (filma && r.virgem && r.quadros && M.q < r.quadros.length) M.q = r.quadros.length;   /* o que já foi filmado não é exposto de novo: a filmagem continua do primeiro quadro virgem */
    M.fim = M.q >= lim; if (o.ligado && !M.fim && !c.TR.get(o.id)) { M.v = fps; M.q = Math.min(lim, M.q + fps * d); M.qm += fps * d; if (M.q >= lim) { M.fim = true; M.v = 0; if (filma) parou(c, o, r, K, true); else if (o.cineRepetir375 === true) M.reb = true; else toast('🎞️ Fim do filme "' + K.nomeRolo(r) + '". Para ver de novo: mire o aparelho e aperte E (rebobinar).'); r.pos = Math.floor(M.q); } }
    else { if (o.ligado && !r) M.qm += fps * d; if (M.v > 0 && !o.ligado && filma) parou(c, o, r, K, false); M.v = 0; }
    r.pos = Math.floor(M.q); return M;
  }
  /** manda rebobinar (ou para no meio) */
  function rebobinar(o) { const K = X(), r = K && K.roloDe(o.rolo ? o : null), e = window.View3D && View3D._engine, c = e && CTX.get(e), M = c && c.MO.get(o.id); if (!r || !M) return false; if (M.reb) { M.reb = false; return true; } if (M.q <= 0) return false; if (o.ligado) K.gravarObj(o, { ligado: false }); M.reb = true; M.fim = false; return true; }
  /** terminou de filmar: guarda no aparelho e no rolo do cenário de onde o filme veio */
  function parou(c, o, r, K, acabou) {
    if (!r.virgem || !(r.quadros && r.quadros.length)) return; if (acabou) { const cap = K.capacidade(r); while (r.quadros.length < cap) r.quadros.push(r.quadros[r.quadros.length - 1]); } const n = r.quadros.length; if (!r.nomeado376) { r.nomeado376 = true; r.nome = 'Filmagem de ' + new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } r.pos = n;
    setTimeout(() => { K.gravarObj(o, acabou ? { rolo: r, ligado: false } : { rolo: r }); const V = window.View3D, x = r.origem376 && V && V._map && (V._map.objects || []).find((y) => String(y.id) === String(r.origem376)); if (x) { const cp = JSON.parse(JSON.stringify(r)); delete cp.origem376; cp.pos = 0; K.gravarObj(x, { rolo: cp, nome: 'Rolo — ' + r.nome }); } }, 0);
    toast('🎥 ' + (acabou ? 'Acabou o filme virgem' : 'Filmagem parada') + ': ' + n + ' quadros (' + (n / (r.fps || 16)).toFixed(1).replace('.', ',') + ' s, ' + (n * PASSO).toFixed(2).replace('.', ',') + ' m) guardados no rolo "' + r.nome + '". Rebobine (E) para projetar.');
  }

  /* ═════════ 2c) [376ª] FILMAR DE VERDADE: cada quadro é uma foto da cena vista pela objetiva ═════════ */
  const FOTO = { baixa: [192, 144], media: [256, 192], alta: [384, 288] };
  function foto(T, eng, g, o, w, h, r) {
    const CD = window.CinemaDiretor; if (!CD || !CD.renderMini || eng !== (window.View3D && View3D._engine)) return null; let len = null; g.traverse((x) => { if (!len && x.userData && x.userData.parte === 'lente') len = x; }); if (!len) return null;
    g.updateWorldMatrix(true, true); const p = new T.Vector3(), q = new T.Quaternion(); len.getWorldPosition(p); g.getWorldQuaternion(q); const d = new T.Vector3(0, 0, 1).applyQuaternion(q).normalize(); p.addScaledVector(d, OD.modeloDe(o) === 'projetor_35mm' ? 0.14 : 0.062);
    const mao = window.MaoItens && MaoItens._m && MaoItens._m.ext, esc = [g, mao].filter((x) => x && x.visible); esc.forEach((x) => { x.visible = false; });   /* o próprio aparelho não aparece no filme; o que outro projetor estiver projetando aparece */
    let cv = null; try { cv = CD.renderMini({ x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-d.x, d.z), pitch: -Math.asin(Math.max(-1, Math.min(1, d.y))), fov: 2 * Math.atan(0.375 / (+o.cineRazao || 2)) * 180 / Math.PI }, w, h); } finally { esc.forEach((x) => { x.visible = true; }); }
    if (cv && r && !r.cor) { const gx = cv.getContext('2d'); try { gx.globalCompositeOperation = 'saturation'; gx.fillStyle = '#808080'; gx.fillRect(0, 0, w, h); gx.globalCompositeOperation = 'source-over'; } catch (e) { /* ignora */ } } return cv;
  }
  function filmar(T, eng, g, o, r, M, K, c) {
    if (!r.virgem) { if (!M.avN) { M.avN = 1; toast('🎞️ "' + K.nomeRolo(r) + '" já está revelado: para filmar, ponha um filme virgem.', 'warn'); setTimeout(() => { K.gravarObj(o, { ligado: false }); M.avN = 0; }, 0); } return; }
    if (eng !== (window.View3D && View3D._engine)) return; const Q = r.quadros = r.quadros || [], n = Math.min(M.cap, Math.floor(M.q) + 1), agora = performance.now(); if (Q.length >= n) return; if (!Q.length) r.fps = +o.cineFps || r.fps || 16;
    if (M.msF && agora - M.tF < Math.min(400, M.msF * 2.2) && Q.length && n - Q.length < 12) return;   /* máquina lenta: menos fotos por segundo, repetidas para o filme durar o tempo certo */
    const [w, h] = FOTO[o.cineQualidade375] || (software() ? FOTO.baixa : FOTO.media), cv = foto(T, eng, g, o, w, h, r); M.tF = agora; if (!cv) { if (!M.avF) { M.avF = 1; toast('Não consegui fotografar a cena pela objetiva.', 'error'); } return; }
    const u = cv.toDataURL('image/jpeg', 0.62); while (Q.length < n) Q.push(u); M.msF = performance.now() - agora; const F = c.FT.get(o.id); if (F) F.linhas.clear(); visor(cv, o, r, M, true);
  }
  /** visor no canto da tela: o que a objetiva vê, tempo filmado e quanto filme resta */
  let VIS = null; function visor(cv, o, r, M, rec) {
    const V = window.View3D, cont = V && V._container; if (!cont) return; if (!VIS || !VIS.el.isConnected) { const el = document.createElement('div'); el.className = 'visor376'; el.innerHTML = '<canvas width="256" height="192"></canvas><div><b></b><span></span></div><i><u></u></i>'; cont.appendChild(el); VIS = { el, cv: el.querySelector('canvas'), b: el.querySelector('b'), s: el.querySelector('span'), u: el.querySelector('u') }; if (!document.getElementById('css-visor376')) { const st = document.createElement('style'); st.id = 'css-visor376'; st.textContent = '.visor376{position:absolute;left:14px;top:50%;transform:translateY(-50%);width:208px;background:rgba(2,6,23,.86);border:1px solid #475569;border-radius:10px;padding:6px;color:#e2e8f0;font:12px system-ui;pointer-events:none;z-index:40}.visor376 canvas{display:block;width:100%;border-radius:5px;background:#000}.visor376 div{display:flex;justify-content:space-between;margin-top:5px}.visor376 b.rec{color:#f87171}.visor376 i{display:block;height:4px;background:#334155;border-radius:3px;margin-top:5px;overflow:hidden}.visor376 u{display:block;height:100%;background:#f59e0b}@media(max-width:700px){.visor376{width:136px;top:120px;transform:none;font-size:11px}}'; document.head.appendChild(st); } }
    VIS.t = performance.now(); if (cv) VIS.cv.getContext('2d').drawImage(cv, 0, 0, 256, 192); const n = r && r.virgem ? (r.quadros || []).length : 0, cap = r && r.virgem ? X().capacidade(r) : 0, fps = (n && r.fps) || +o.cineFps || (r && r.fps) || 16; VIS.b.className = rec ? 'rec' : ''; VIS.b.textContent = rec ? '● Filmando ' + (n / fps).toFixed(1).replace('.', ',') + ' s' : r && r.virgem ? 'Visor' : 'Sem filme virgem'; VIS.s.textContent = cap ? 'resta ' + ((cap - n) * PASSO).toFixed(1).replace('.', ',') + ' m' : ''; VIS.u.style.width = (cap ? (cap - n) / cap * 100 : 0) + '%';
  }
  /** perto de um aparelho em modo de filmar, o visor mostra a imagem antes de começar */
  function visores(T, eng, c, K) {
    const agora = performance.now(); if (VIS && VIS.el.isConnected && agora - VIS.t > 1500) VIS.el.remove(); if (eng !== (window.View3D && View3D._engine) || !eng.camera3 || agora - (c.tVis || 0) < Math.max(450, (c.msVis || 0) * 14)) return; let me = null, md = 1.7; const v = _v.w || (_v.w = new T.Vector3());
    c.lista.forEach((g) => { const o = g.userData.objRef; if (!o || K.modoDe(o) !== 'filmar' || o.cineVisorTela376 === false) return; g.getWorldPosition(v); const d = Math.hypot(v.x - eng.camera3.position.x, v.z - eng.camera3.position.z); if (d < md) { md = d; me = g; } }); c.tVis = agora; if (!me) return;
    const o = me.userData.objRef, r = K.roloDe(o.rolo ? o : null), M = c.MO.get(o.id); if (o.ligado && r && r.virgem && M && !M.fim) return; const t = performance.now(), cv = foto(T, eng, me, o, 192, 144, r && r.virgem ? r : { cor: true }); c.msVis = performance.now() - t; if (cv) visor(cv, o, r, M, false);
  }

  /* ═════════ 3) A FITA E AS PEÇAS QUE GIRAM ═════════ */
  /* [376ª] caminho do filme em (z, y): carretel de cima → roletes/garra → janela → carretel de baixo (ou a caixa, no Lumière de projetar) */
  const RA = { projetor_35mm: { cheio: 0.12 }, lumiere: { cheio: 0.032 } }, RI = 0.011;
  const raioDe = (cheio, frac) => Math.sqrt(RI * RI + (cheio * cheio - RI * RI) * Math.max(0, Math.min(1, frac)));   /* a área do filme enrolado é proporcional ao comprimento que resta */
  function caminho(modelo, Ra, Rr) {
    if (modelo === 'projetor_35mm') { const a = 0.06 + Ra, r = 0.24 - Rr, s = 0.1053; return { pts: [[a, 1.6], [a * 0.97 + 0.003, 1.56], [s + (a - s) * 0.52, 1.43], [s + (a - s) * 0.12 + 0.001, 1.31], [0.1065, 1.26], [s, 1.215], [s, 1.2], [0.1065, 1.187], [0.1215, 1.174], [0.1085, 1.16], [0.1042, 1.15], [0.1042, 1.13], [0.1042, 1.108], [s, 1.09], [s, 1.08], [0.1085, 1.067], [0.1225, 1.052], [0.1085, 1.036], [s, 1.024], [s, 1.015], [0.107, 0.99], [0.108, 0.955], [r + (0.108 - r) * 0.55, 0.87], [r, 0.78], [r, 0.74]], gate: [0.1042, 1.13], luz: [-0.16, 0.0955, 0.036, 0.0125, 0.103, 0.158], perf: '4p' }; }
    const camera = modelo === 'lumiere_camera', H0 = camera ? 1.05 : 0, a = 0.05 + Ra, ini = [[a, H0 + 0.25], [(a + 0.074) / 2, H0 + 0.215], [0.073, H0 + 0.182], [0.0695, H0 + 0.15], [0.0685, H0 + 0.115], [0.0685, H0 + 0.1], [0.0685, H0 + 0.075]];
    return { pts: ini.concat(camera ? [[0.066, H0 + 0.048], [0.052, H0 + 0.025], [0.028, H0 + 0.0145], [-0.005, H0 + 0.0125 + (0.032 - Rr) * 0.4], [-0.035, H0 + 0.05 - Rr - 0.0003], [-0.045, H0 + 0.05 - Rr]] : [[0.072, H0 + 0.05], [0.084, H0 + 0.028], [0.1, H0 + 0.018], [0.118, H0 + 0.024], [0.14, H0 + 0.034], [0.158, H0 + 0.028], [0.17, H0 + 0.012 + (1 - 0) * 0.002]]), gate: [0.0685, H0 + 0.1], luz: camera ? null : [-0.128, 0.0635, 0.046, 0.014, 0.0705, 0.105], perf: 'lumiere' };
  }
  function tracar(T, F, Ra, Rr) {
    const cm = caminho(F.modelo, Ra, Rr), curva = new T.CatmullRomCurve3(cm.pts.map(([z, y]) => new T.Vector3(0, y, z)), false, 'centripetal'), n = F.n, pts = curva.getSpacedPoints(n), L = curva.getLength(); let sGate = 0, best = 1e9; pts.forEach((p, i) => { const d = Math.hypot(p.y - cm.gate[1], p.z - cm.gate[0]); if (d < best) { best = d; sGate = i / n * L; } });
    const P = F.geo.attributes.position.array, U = F.geo.attributes.uv.array, larg = 0.0175; pts.forEach((p, i) => { P.set([-larg, p.y, p.z, larg, p.y, p.z], i * 6); const sv = i / n * L / PASSO / F.N; U.set([0, sv, 1, sv], i * 4); });
    F.geo.attributes.position.needsUpdate = F.geo.attributes.uv.needsUpdate = true; F.geo.computeVertexNormals(); F.geo.computeBoundingSphere(); F.comp = L; F.sGate = sGate; F.Ra = Ra; F.Rr = Rr; F.gate = cm.gate; F.perf = cm.perf;
  }
  /** posição de fábrica da peça, guardada uma vez: trocar de rolo com o mecanismo no meio da volta desencontrava os dentes */
  const repouso = (x) => x.userData.base377 || (x.userData.base377 = { x: x.rotation.x, z: x.rotation.z, y: x.position.y, pz: x.position.z, px: x.position.x });
  /** aparelho ligado sem rolo: só as peças da manivela */
  function semRolo(c, g, o) {
    const S = c.SR || (c.SR = new Map()); let F = S.get(o.id); if (!F || F.g !== g) { F = { g, partes: {}, ang: {} }; g.traverse((x) => { const k = x.userData && x.userData.parte; if (k && !F.partes[k]) { F.partes[k] = x; F.ang[k] = repouso(x); } }); S.set(o.id, F); }
    const M = c.MO.get(o.id), modelo = OD.modeloDe(o); if (!M || (!o.ligado && F.q === M.vis)) return; F.q = M.vis; mecanismo(F, modelo, M.vis || 0, false); if (o.ligado && modelo === 'projetor_35mm') poe(F, 'recolhe', 'x', -((M.extra || 0) * PASSO / 0.03) % TAU);
  }
  /** tudo o que a manivela move, na relação dos dentes (Cine376.GIROS) */
  function mecanismo(F, modelo, qm, reb) {
    const tab = C6().GIROS[modelo === 'projetor_35mm' ? modelo : 'lumiere']; for (const k in tab) poe(F, k, tab[k][0], (qm * tab[k][1] % 1) * TAU); poe(F, 'excentrico375', 'x', -(30 / 360 + qm % 1) * TAU); poe(F, 'friccao376', 'x', (qm * 64 / 14 / 8 % 1) * TAU); poe(F, 'cruz316', 'x', ((Math.floor(qm) - 1 + C6().puxaMalta(qm % 1)) % 4) * TAU / 4);
    const ga = F.partes.garra375; if (ga) { const b = F.ang.garra375, fs = qm % 1; ga.position.y = b.y + PASSO * (C6().altGarra(fs) - 0.5); ga.position.z = b.pz + (reb ? 0 : fs < 0.345 ? 0.003 : fs > 0.965 ? 0.003 * (fs - 0.965) / 0.035 : fs < 0.38 ? 0.003 * (0.38 - fs) / 0.035 : 0); }
  }
  function montarFita(T, g, o, r) {
    const modelo = OD.modeloDe(o), R0 = RA[modelo] || RA.lumiere, q = qualidade(o), n = 90; const F = { g, modelo, n, N: modelo === 'projetor_35mm' ? 60 : 30, linhas: new Map(), chave: chaveRolo(r) + modelo + (o.cineQualidade375 || ''), R0, partes: {}, ang: {} };
    F.rh = Math.min(q.fila, Math.floor(4000 / F.N)); F.cw = Math.round(F.rh * 64 / 36); F.cv = document.createElement('canvas'); F.cv.width = F.cw; F.cv.height = F.rh * F.N; F.g2 = F.cv.getContext('2d'); F.tex = new T.CanvasTexture(F.cv); F.tex.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) F.tex.colorSpace = T.SRGBColorSpace; F.tex.anisotropy = 4;
    F.geo = new T.BufferGeometry(); F.geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((n + 1) * 6), 3)); F.geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((n + 1) * 4), 2)); { const idx = []; for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } F.geo.setIndex(idx); }
    tracar(T, F, R0.cheio, RI * 1.2);
    const mesh = new T.Mesh(F.geo, conteudo(new T.MeshBasicMaterial({ map: F.tex, side: T.DoubleSide }))); mesh.name = 'fita316'; mesh.userData.naoPick = true; mesh.raycast = () => {};
    const luz = new T.Mesh(new T.PlaneGeometry(0.03, 0.022), conteudo(new T.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }))); luz.position.set(0, F.gate[1], F.gate[0] - 0.003); luz.raycast = () => {}; luz.userData.naoPick = true;
    F.grp = new T.Group(); F.grp.name = 'fita316-grupo'; F.grp.userData.semAssar = true; mesh.userData.semAssar = luz.userData.semAssar = true; F.mesh = mesh; F.luz = luz; F.grp.add(mesh, luz); g.add(F.grp); const cm = caminho(modelo, R0.cheio, RI);
    if (cm.luz) {   /* [376ª] a luz por dentro: condensador → janela (funil) e, com o obturador aberto, janela → objetiva */
      const y = cm.gate[1], [z0, z1, r0, r1, z2, z3] = cm.luz, funil = (za, zb, ra, rb, op) => { const h = Math.abs(zb - za), gg = new T.CylinderGeometry(rb, ra, h, 20, 1, true); gg.rotateX(Math.PI / 2); gg.translate(0, y, (za + zb) / 2); const m = new T.Mesh(gg, conteudo(new T.MeshBasicMaterial({ color: 0xffedb8, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }))); m.raycast = () => {}; m.userData.naoPick = m.userData.semAssar = true; m.visible = false; F.grp.add(m); return m; }, zo = modelo === 'projetor_35mm' ? -0.035 : z2 + 0.0165;
      F.luzes = modelo === 'projetor_35mm' ? [[funil(z0, zo, r0, r0 + (r1 - r0) * (zo - z0) / (z1 - z0), 0.2), 0], [funil(zo, z1, r0 + (r1 - r0) * (zo - z0) / (z1 - z0), r1, 0.2), 1], [funil(z2, z3, r1, 0.02, 0.24), 1]] : [[funil(z0, z1, r0, r1, 0.2), 0], [funil(z2, zo, r1, 0.0135, 0.26), 0], [funil(zo, z3, 0.0135, 0.0135, 0.26), 1]];
    }
    if (modelo === 'lumiere_projetor' && C6()) { const m = C6().monte(T), cvM = document.createElement('canvas'); cvM.width = 64; cvM.height = 216; F.cvM = cvM; F.texM = new T.CanvasTexture(cvM); F.texM.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) F.texM.colorSpace = T.SRGBColorSpace; F.monte = new T.Mesh(m.geo, conteudo(new T.MeshLambertMaterial({ map: F.texM, side: T.DoubleSide }))); F.nMonte = m.tris; F.monte.position.set(0, 0, 0.198); F.monte.raycast = () => {}; F.monte.userData.naoPick = F.monte.userData.semAssar = true; F.grp.add(F.monte); F.monte.visible = false; }
    g.traverse((x) => { const k = x.userData && x.userData.parte; if (k && !F.partes[k]) { F.partes[k] = x; F.ang[k] = repouso(x); } }); F.aneis = []; g.traverse((x) => { if (x.userData && x.userData.filmeAnel316) F.aneis.push(x); }); return F;
  }
  function encher(F, r, qn, fps) {
    const K = X(), visiveis = Math.ceil(F.comp / PASSO) + 2, qs = K.quadrosDo(r), atras = Math.ceil(F.sGate / PASSO) + 1, frente = visiveis - atras + 1; let mudou = false, novos = 0;
    for (let f = qn - frente; f <= qn + atras; f++) {
      const fila = ((-f % F.N) + F.N) % F.N; if (F.linhas.get(fila) === f) continue; const y = F.cv.height - (fila + 1) * F.rh; let ok = true;
      if (f < 0 || f >= qs) { F.g2.fillStyle = f < 0 ? '#2b2116' : '#1c140c'; F.g2.fillRect(0, y, F.cw, F.rh); F.g2.fillStyle = '#0d0905'; [0.07, 0.93].forEach((fx) => F.g2.fillRect(F.cw * fx - 2, y + F.rh * 0.3, 4, F.rh * 0.4)); }   /* ponta (líder) */
      else { F.g2.save(); F.g2.translate(F.cw, y * 2 + F.rh); F.g2.rotate(Math.PI); ok = K.quadroNaFita(F.g2, 0, y, F.cw, F.rh, r, f, fps, F.perf); F.g2.restore(); }   /* [376ª] na janela o quadro fica de cabeça para baixo: a objetiva inverte a imagem, e na tela ela sai de pé */
      if (ok !== false) F.linhas.set(fila, f); mudou = true; if (++novos > (F.rapido ? 5 : 40) && (qn > 0 || F.rapido)) break;
    }
    if (mudou) F.tex.needsUpdate = true;
  }
  const poe = (F, k, eixo, a) => { const n = F.partes[k]; if (n) n.rotation[eixo] = F.ang[k][eixo] + a; };
  function fitas(dt, eng) {
    const T = eng.THREE, c = ctx(eng), K = X(), agora = performance.now(); if (!K) return; const cam = eng.camera3;
    c.lista.forEach((g) => {
      const o = g.userData.objRef; if (!o || !g.parent) return; const r = K.roloDe(o.rolo ? o : null); let F = c.FT.get(o.id); if (!r) { if (F) tirarFita(c, o.id); if (g.position && (!cam || g.getWorldPosition(_v.p = _v.p || new T.Vector3()).distanceTo(cam.position) < 40)) semRolo(c, g, o); return; }
      const modelo = OD.modeloDe(o); if (F && (F.g !== g || !F.grp.parent || F.chave !== chaveRolo(r) + modelo + (o.cineQualidade375 || ''))) { tirarFita(c, o.id); F = null; } if (!F) { F = montarFita(T, g, o, r); c.FT.set(o.id, F); }
      const M = c.MO.get(o.id) || { q: 0, qm: 0 }, fps = +o.cineFps || r.fps || 16, lig = !!o.ligado, camera = K.modoDe(o) === 'filmar', tr = c.TR.get(o.id), D = Math.min(0.5, dt || 0.016), reb = !!M.reb, corre = lig && !tr && !reb && !M.fim;
      const fq = Math.max(0, M.q), qn = Math.floor(fq), fase = reb ? 1 : M.vis != null && lig && !M.fim ? ((M.vis % 1) + 1) % 1 : fq - qn, puxa = reb ? fq - qn : C6().puxa(modelo, fase); F.rapido = reb;
      if (cam && F.perto !== undefined && agora - F.perto < 400 && F.longe) { /* longe: só os giros */ } else { F.perto = agora; if (cam) { _v.p = _v.p || new T.Vector3(); g.getWorldPosition(_v.p); F.longe = _v.p.distanceTo(cam.position) > 9; } }
      if (!F.longe || !F.linhas.size) encher(F, r, qn, fps);
      F.tex.offset.y = (((-(qn - 1 + puxa) - F.sGate / PASSO + 0.5) / F.N) % 1 + 1) % 1; { const ab = fps > 6 ? 0.62 : C6().aberto(modelo, fase) ? 1 : 0, ac = lig && !camera && !tr && !reb; F.luz.material.opacity = ac ? 0.12 + 0.5 * ab : 0; (F.luzes || []).forEach(([m, dep]) => { m.visible = ac; if (m._op == null) m._op = m.material.opacity; m.material.opacity = m._op * (dep ? ab : 1); }); }
      /* quanto filme há em cada carretel agora (na rebobinagem volta tudo para o de cima) */
      const cap = K.capacidade(r), frac = cap > 0 ? Math.max(0, Math.min(1, M.q / cap)) : 0, cheio = Math.min(F.R0.cheio, Math.sqrt(RI * RI + cap * PASSO * 0.00015 / Math.PI)), Ra = raioDe(cheio, 1 - frac), Rr = raioDe(cheio, frac);   /* filme de 0,15 mm: 17 m enchem 3 cm de raio, 300 m enchem 12 cm */
      F.aneis.forEach((x) => { const a = x.userData.filmeAnel316, R = a.papel === 'rec' ? Rr : Ra; x.scale.set(1, R / a.Re, R / a.Re); }); if (F.partes.rolo && tr == null) { F.aneis.forEach((x) => { x.visible = R0some(x.userData.filmeAnel316.papel !== 'rec' ? 1 - frac : frac); }); }
      if (Math.abs(Ra - F.Ra) > cheio * 0.025 || Math.abs(Rr - F.Rr) > cheio * 0.025) tracar(T, F, Ra, Rr);
      /* giros: o filme anda v = fps × 19 mm por segundo; cada carretel gira v ÷ raio (sentido: a frente do carretel desce, junto com o filme) */
      const vazio = lig && !tr && !reb && M.fim, v = (corre ? fps : reb ? M.v : 0) * PASSO, sr = modelo === 'projetor_35mm' ? -1 : 1; F.aR = ((F.aR || 0) + v / Ra * D) % TAU; F.aC = ((F.aC || 0) + sr * (vazio ? fps * PASSO : v) / Rr * D) % TAU;   /* filme no fim: o carretel de baixo segue rodando com a ponta solta */ poe(F, 'rolo', 'x', F.aR); poe(F, 'recolhe', 'x', F.aC);
      /* [376ª] tudo o que a manivela move, na relação dos dentes (Cine376.GIROS). Ao rebobinar o mecanismo fica solto: só os carretéis giram */
      mecanismo(F, modelo, reb ? F.qmP || 0 : (F.qmP = M.vis != null ? M.vis : fq), reb);
      if (F.monte) { const kp = Math.min(1, cap * PASSO / 17) * frac; F.monte.visible = kp > 0.004; F.monte.geometry.setDrawRange(0, Math.ceil(kp * F.nMonte / 6) * 6); F.monte.position.y = 0; if (!F.temM || (r.quadros && !F.okM && agora - F.temM > 400)) { F.temM = agora; const gm = F.cvM.getContext('2d'); F.okM = true; for (let i = 0; i < 6; i++) if (K.quadroNaFita(gm, 0, i * 36, 64, 36, r, Math.round(cap * 0.2) + (5 - i) * 6, fps, F.perf) === false) F.okM = false; F.texM.needsUpdate = true; } }
      if (tr) { const k = tr.t < tr.tF ? 0 : Math.min(1, (tr.t - tr.tF) / tr.dF); F.geo.setDrawRange(0, Math.ceil(k * F.n) * 6); } else if (M.fim && frac > 0.995) F.geo.setDrawRange(Math.ceil(F.n * 0.86) * 6, Infinity); else F.geo.setDrawRange(0, Infinity);   /* acabou: a ponta já passou pela janela */
    });
    visores(T, eng, c, K);
  }
  const R0some = (f) => f > 0.004;
  function tirarFita(c, id) { const F = c.FT.get(id); if (!F) return; if (F.grp.parent) F.grp.parent.remove(F.grp); F.geo.dispose(); F.mesh.material.dispose(); F.tex.dispose(); F.luz.geometry.dispose(); F.luz.material.dispose(); (F.luzes || []).forEach(([m]) => { m.geometry.dispose(); m.material.dispose(); }); if (F.monte) { F.monte.geometry.dispose(); F.monte.material.dispose(); F.texM.dispose(); } c.FT.delete(id); }

  /* ═════════ 4) TROCA DO ROLO ═════════ */
  function fantasma(T, grande) {
    const g = new T.Group(), R = grande ? 0.1 : 0.03, Rf = grande ? 0.15 : 0.045, f = new T.Mesh(new T.CylinderGeometry(R, R, 0.034, 32), new T.MeshStandardMaterial({ color: 0x3a2a18, roughness: 0.5 })), m = new T.MeshStandardMaterial({ color: grande ? 0x9aa0a6 : 0x7a4b26, roughness: 0.5, metalness: grande ? 0.4 : 0 }); g.add(f); [-1, 1].forEach((s) => { const d = new T.Mesh(new T.CylinderGeometry(Rf, Rf, 0.002, 32), m); d.position.y = s * 0.019; g.add(d); }); g.rotation.z = Math.PI / 2; g.traverse((x) => { x.raycast = () => {}; x.userData.naoPick = x.userData.semAssar = true; }); const w = new T.Group(); w.add(g); return w;
  }
  function trocas(c, g, o, r, T, dt) {
    const ch = chaveRolo(r), ant = c.ULT.get(o.id); let tr = c.TR.get(o.id);
    if (ant === undefined) { c.ULT.set(o.id, ch); return; }   /* acabou de entrar na cena: sem animação */
    if (ant !== ch) { c.ULT.set(o.id, ch); if (tr && tr.velho && tr.velho.parent) tr.velho.parent.remove(tr.velho); const sai = ant ? 0.9 : 0, entra = ch ? 1.0 : 0; tr = { t: 0, sai, entra, tF: sai + entra, dF: ch ? 1.2 : 0.01, total: sai + entra + (ch ? 1.2 : 0), velho: ant ? fantasma(T, OD.modeloDe(o) === 'projetor_35mm') : null }; c.TR.set(o.id, tr); }
    if (!tr) return; let carr = tr.carr; if (!carr || !carr.parent || tr.g !== g) { carr = null; g.traverse((x) => { if (!carr && x.userData && x.userData.parte === 'rolo') carr = x; }); tr.carr = carr; tr.g = g; if (carr && !carr.userData.base375) carr.userData.base375 = carr.position.clone(); if (tr.velho && carr) g.add(tr.velho); }
    tr.t += Math.min(0.5, dt || 0.016); const b = carr && carr.userData.base375, mao = (n, k) => { n.position.set(b.x + suave((k - 0.25) / 0.75) * 0.34, b.y + suave(k / 0.5) * 0.09 - suave((k - 0.6) / 0.4) * 0.05, b.z + suave((k - 0.3) / 0.7) * 0.05); };
    if (carr) { if (tr.velho) { tr.velho.visible = tr.t < tr.sai; if (tr.velho.visible) { mao(tr.velho, tr.t / tr.sai); tr.velho.rotation.x = -tr.t * 2; } } const e = tr.entra ? Math.max(0, Math.min(1, (tr.t - tr.sai) / tr.entra)) : 1; carr.visible = tr.t >= tr.sai || !tr.velho && !tr.entra; if (carr.visible) mao(carr, 1 - e); }
    if (tr.t >= tr.total) { if (carr) { carr.position.copy(b); carr.visible = true; } if (tr.velho) { if (tr.velho.parent) tr.velho.parent.remove(tr.velho); tr.velho.traverse((x) => { if (x.isMesh) { x.geometry.dispose(); x.material.dispose(); } }); } c.TR.delete(o.id); }
  }

  /** medidas da imagem agora (para a janela Propriedades) */
  function medida(id) { const e = window.View3D && View3D._engine, c = e && CTX.get(e), st = c && c.PJ.get(id); return st && st.dist ? { dist: st.dist, larg: st.larg, alt: st.alt, onde: st.onde, ms: st.ms } : null; }
  const encerrar = (eng) => { const c = CTX.get(eng); if (!c) return; [...c.PJ.keys()].forEach((id) => limpar(c, id)); [...c.FT.keys()].forEach((id) => tirarFita(c, id)); c.TR.clear(); c.MO.clear(); CTX.delete(eng); MOTORES.delete(eng); };
  window.addEventListener('od:motor-fechado', (e) => { try { encerrar(e.detail.eng); } catch (x) { MOTORES.delete(e.detail.eng); } });   /* [379ª] sem isto, todo motor que passou por aqui ficava guardado para sempre, com a cena inteira */
  window.Cinema375 = { passo, fitas, limpar: (id) => MOTORES.forEach((e) => { const c = CTX.get(e); if (c) limpar(c, id); }), foto, encerrar, medida, estado: (id, eng) => { const c = CTX.get(eng || (window.View3D && View3D._engine)); return c && { pj: c.PJ.get(id), fita: c.FT.get(id), troca: c.TR.get(id), mov: c.MO.get(id) }; }, rebobinar, chaveRolo, qualidade, QUAL };
  /* [375ª E] ligado, o aparelho nunca é trocado por caixa (a imagem vai muito além dele); desligado, é montado de verdade a até 8 m */
  (window.SEM_CAIXA375 = window.SEM_CAIXA375 || {}).cinematografo = (o) => (o.ligado ? 1e6 : 8); window.SEM_CAIXA375['rolo-filme'] = 5;
  (function gancho() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(gancho, 400); return; } if (E._cine375) return; E._cine375 = true; E.porQuadro.push((dt, view, eng) => { const en = eng || (view && view._engine); if (!en) return; try { passo(dt, view, en); if (en.THREE && en._group) fitas(dt, en); } catch (er) { if (!gancho.av) { gancho.av = 1; console.warn('[375ª cinema]', er); } } }); })();
})();
