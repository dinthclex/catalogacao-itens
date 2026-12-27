/* js/pc/pc-3d.js — [152ª rodada, 04/10/2026] Parte 3D do simulador de PC (window.PCSim3D).
 *
 * - Malhas: gabinete (com vidro lateral, placa-mãe, CPU, cooler, RAM, GPU, fonte, discos, ventoinhas, LEDs, painel traseiro com as portas),
 *   workstation (mesmo construtor, gabinete Full Tower), monitor (tela com CanvasTexture + LED de energia) e notebook.
 * - SnapPoint (extends THREE.Object3D): typeAccepted, isOccupied, attachedMesh. Segurando uma peça, ela "gruda" no encaixe compatível quando
 *   chega a menos de 5 cm (pedido do prompt 1_pc.txt); clique instala.
 * - Cabos externos: THREE.CatmullRomCurve3 + THREE.TubeGeometry; cada ponto intermediário faz um raycast para BAIXO (-Y) contra os móveis
 *   e "deita" na superfície (mesa) + raio do cabo, caindo para o chão ao passar da borda (prompt 5_pc.txt). [165ª] Serpenteia como cabo solto e cai
 *   por cima da borda em curva (não precisa descer rente à lateral; só não pode entrar no tampo). Mover uma ponta refaz o cabo e
 *   descarta (dispose) a geometria antiga.
 * - Reatividade: ventoinhas aceleram/desaceleram (interpolação até a velocidade alvo), LEDs (emissive) e luz interna (PointLight), LED do
 *   monitor (âmbar = standby/sem sinal, azul = com imagem), tela com POST → logo → dual boot → área de trabalho.
 * Coordenadas LOCAIS de cada aparelho: origem no centro da base, frente = +z, traseira = -z (as mesmas de PCSim.portas()).
 */
(function () {
  'use strict';
  const S = () => window.PCSim, C = () => window.PCCatalogo;
  /** [378ª] o aviso diz qual tampa tirar: só quem tem vidro tem "vidro" para clicar; no mini PC a tampa é a de cima */
  function tampa378(o) { const g = C().get('gabinete', S().dadosPC(o).pecas.gabinete) || {}; return o.tipo === 'pc_mini' ? 'Tire a tampa de cima primeiro (clique nela)' : 'Tire a tampa lateral primeiro (clique ' + (g.tampaSolida ? 'nela' : 'no vidro') + ')'; }
  let _SnapPoint = null;
  /** SnapPoint (pedido: "SnapPoint extends THREE.Object3D com typeAccepted, isOccupied, attachedMesh"). Criada na 1ª vez que há THREE. */
  function SnapPointDe(T) {
    if (_SnapPoint) return _SnapPoint;
    _SnapPoint = class SnapPoint extends T.Object3D {
      constructor(typeAccepted, slot, rotulo) { super(); this.isSnapPoint = true; this.typeAccepted = typeAccepted; this.slot = slot || 0; this.rotulo = rotulo || typeAccepted; this.isOccupied = false; this.attachedMesh = null; }
      /** distância (m) entre este encaixe e um ponto de MUNDO */
      distanciaA(pMundo) { const w = new T.Vector3(); this.getWorldPosition(w); return w.distanceTo(pMundo); }
    };
    return _SnapPoint;
  }

  // ───────────────────────── materiais ─────────────────────────
  function fabricaMat(T, wireframe, colWire) {
    // Lambert (mesmo modelo de luz dos demais objetos do catálogo — Standard com metalness fica escuro sem mapa de ambiente); roughness/metalness são ignorados
    /* [340ª] "Os PCs [...] inclusive os seus modelos 3D devem ser mais detalhados": com a tampa aberta o interior ficava quase preto (só a luz do Sol, de fora, chegava nas peças) e os detalhes não se viam. Cada material ganha um pouco de luz própria (34 % da sua cor, levemente clareada), como a luz que rebate dentro do gabinete; LEDs e telas (que já definem `emissive`) ficam como estavam. */
    const mk = (cor, extra) => { if (wireframe) return new T.MeshBasicMaterial({ color: colWire, wireframe: true }); const e = Object.assign({ color: cor }, extra || {}); delete e.roughness; delete e.metalness; if (e.emissive === undefined && !e.map && typeof cor === 'number') { const r = cor >> 16 & 255, gg = cor >> 8 & 255, bb = cor & 255, cl = (v) => Math.round(v * 0.75 + 128 * 0.25); e.emissive = (cl(r) << 16) | (cl(gg) << 8) | cl(bb); e.emissiveIntensity = 0.34; } return new T.MeshLambertMaterial(e); };
    mk.arame = !!wireframe; return mk;
  }
  const caixa = (T, mk, w, h, d, cor, extra) => new T.Mesh(new T.BoxGeometry(w, h, d), mk(cor, extra));
  const cil = (T, mk, rt, rb, h, seg, cor, extra) => new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 16), mk(cor, extra));
  const pos = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  /** [378ª] solta geometrias e materiais de um grupo que saiu da cena. A placa-mãe com serigrafia tem um material por face (uma lista): chamar
   *  dispose() na lista parava tudo com erro ao pôr a placa de volta. Material compartilhado com outros objetos fica. */
  const descartar378 = (no) => no.traverse((x) => { if (!x.isMesh) return; if (x.geometry && x.geometry.dispose) x.geometry.dispose(); (Array.isArray(x.material) ? x.material : [x.material]).forEach((k) => { if (k && k.dispose && !(k.userData && (k.userData.compartilhado || k.userData.odCompartilhado))) k.dispose(); }); });
  /* [378ª] cabo que faz parte do aparelho: respeita o desenho simples dos cabos (js/cabos-simples-378.js) */
  const tuboCabo378 = (T, curva, seg, r, lados) => (window.Cabos378 ? Cabos378.tubo(T, curva, seg, r, lados) : new T.TubeGeometry(curva, seg, r, lados, false));

  /** Ventoinha (aro + 7 pás + cubo) virada para o eixo `eixo` ('x'|'y'|'z'); devolve { g, rotor } — o rotor gira no tick. */
  function ventoinha(T, mk, diam, eixo, rgb, quadro) {
    const g = new T.Group(), rotor = new T.Group(), r = diam / 2;
    /* [352ª] peças simples (nível de detalhe "Peças simples", js/lod-objetos-351.js): a ventoinha é um disco de 8 lados no rotor (continua
       girando) + a moldura como uma caixa fina — em vez de pás, cubo, hastes e aro */
    if (window.PCPecasSimples352) {
      const d = new T.Mesh(new T.CylinderGeometry(r * 0.92, r * 0.92, r * 0.22, 8), mk(0x2a2a2e)); d.rotation.x = Math.PI / 2; rotor.add(d); g.add(rotor);
      if (quadro) { const q = new T.Mesh(new T.BoxGeometry(diam, diam, r * 0.18), mk(0x1a1a1d)); q.position.z = -r * 0.22; g.add(q); }
      if (eixo === 'x') g.rotation.y = Math.PI / 2; else if (eixo === 'y') g.rotation.x = Math.PI / 2;
      return { g, rotor };
    }
    /* [340ª] "modelos 3D [...] mais detalhados: [...] ventoinhas": 9 pás curvas com passo, cubo com adesivo, hastes e (nas de gabinete) a moldura quadrada com os 4 furos — tudo em 2 malhas + adesivo, no lugar de 14 malhas (js/pc/pc-placa-mae-detalhada.js). Sem o arquivo, vale o desenho antigo, abaixo. */
    if (window.PCPlacaMae340) { let ok = false; try { ok = PCPlacaMae340.ventoinha(T, mk, g, rotor, r, !!quadro); } catch (e) { console.warn('[340ª] ventoinha', e); ok = false; }
      if (ok) { if (rgb) { const anel = new T.Mesh(new T.TorusGeometry(r * 0.945, r * 0.018, 6, 28), mk(0x222222, { emissive: 0x000000 })); anel.position.z = r * 0.045; anel.userData.pcLed = 'rgb'; g.add(anel); } g.add(rotor); /* [377ª] o anel de LED ficava no raio das pás (0,88 r) e era atravessado por elas ao girar: agora vai na frente do aro */ if (eixo === 'x') g.rotation.y = Math.PI / 2; else if (eixo === 'y') g.rotation.x = Math.PI / 2; return { g, rotor }; }
      while (g.children.length) g.remove(g.children[0]); while (rotor.children.length) rotor.remove(rotor.children[0]); }
    const aro = new T.Mesh(new T.TorusGeometry(r * 0.96, r * 0.05, 6, 28), mk(0x1a1a1d));
    g.add(aro);
    if (rgb) { const anel = new T.Mesh(new T.TorusGeometry(r * 0.9, r * 0.025, 6, 28), mk(0x222222, { emissive: 0x000000 })); anel.userData.pcLed = 'rgb'; g.add(anel); }
    const cubo = new T.Mesh(new T.CylinderGeometry(r * 0.28, r * 0.28, r * 0.25, 16), mk(0x2a2a2e)); cubo.rotation.x = Math.PI / 2; rotor.add(cubo);
    // [154ª] CORRIGIDO ("as pás ficam dançando"): cada pá fica num pivô girado em torno do EIXO da ventoinha (z) e é inclinada em torno do
    // próprio raio (x local do pivô) — antes a inclinação era aplicada no eixo X do rotor, o que deixava cada pá com um ângulo diferente e o
    // conjunto parecia oscilar ao girar. Agora as 7 pás são idênticas e presas ao cubo; o rotor gira rígido em torno do eixo.
    for (let i = 0; i < 7; i++) {
      const piv = new T.Group(); piv.rotation.z = (i / 7) * Math.PI * 2;
      const pa = new T.Mesh(new T.BoxGeometry(r * 0.66, r * 0.24, r * 0.025), mk(0x303036));
      pa.position.set(r * 0.6, 0, 0); pa.rotation.x = 0.42; piv.add(pa); rotor.add(piv);
    }
    const eixo0 = new T.Mesh(new T.CylinderGeometry(r * 0.06, r * 0.06, r * 0.5, 8), mk(0x9aa0a6)); eixo0.rotation.x = Math.PI / 2; rotor.add(eixo0);
    for (let i = 0; i < 4; i++) { const h = new T.Mesh(new T.BoxGeometry(r * 0.72, r * 0.05, r * 0.04), mk(0x1a1a1d)); const pv = new T.Group(); pv.rotation.z = Math.PI / 4 + i * Math.PI / 2; h.position.set(r * 0.62, 0, -r * 0.16); pv.add(h); g.add(pv); }   // hastes fixas do suporte do motor
    g.add(rotor);
    if (eixo === 'x') g.rotation.y = Math.PI / 2; else if (eixo === 'y') g.rotation.x = Math.PI / 2;
    return { g, rotor };
  }

  /** [157ª] Caminho de cabo: retas entre os pontos e cantos arredondados (raio ≤ metade do trecho) — fica sempre dentro do "polígono" dos pontos. */
  function caminhoCantos(T, pts, raio) {
    const V = pts.map((q) => new T.Vector3(q[0], q[1], q[2])), path = new T.CurvePath(); let prev = V[0];
    for (let i = 1; i < V.length - 1; i++) {
      const a = V[i - 1], b = V[i], c = V[i + 1], ab = a.distanceTo(b), bc = b.distanceTo(c); if (ab < 1e-6 || bc < 1e-6) continue;
      const p1 = b.clone().addScaledVector(a.clone().sub(b).normalize(), Math.min(raio, ab / 2)), p2 = b.clone().addScaledVector(c.clone().sub(b).normalize(), Math.min(raio, bc / 2));
      if (prev.distanceTo(p1) > 1e-6) path.add(new T.LineCurve3(prev.clone(), p1));
      path.add(new T.QuadraticBezierCurve3(p1, b.clone(), p2)); prev = p2;
    }
    if (prev.distanceTo(V[V.length - 1]) > 1e-6) path.add(new T.LineCurve3(prev.clone(), V[V.length - 1]));
    return path;
  }

  // ───────────────────────── peças (malha por família, origem = ponto de montagem) ─────────────────────────
  /** Malha da peça `id` da `familia` em coordenadas do encaixe (o SnapPoint define posição/rotação). Usada instalada e "na mão". */
  /* [352ª] pedido: "Quanto a simplificação dos pcs, na parte de dentro, para que continue funcionando a sua sistemática, as peças devem ser
     simplificadas também. Por exemplo, o pente de memória ram deve ser apenas um modelo com 6 faces, a ventoinha deve ser simplificada nesse
     nível, os demais componentes também." — com window.PCPecasSimples352 (nível "Peças simples" do LOD), cada peça vira UMA caixa de 6 faces
     na medida e na cor principal da peça detalhada (medidas guardadas por modelo: a peça detalhada só é montada 1 vez); as ventoinhas
     continuam como discos que giram. A peça continua no mesmo encaixe (SnapPoint), com as mesmas marcações (pcParte, ejetar…): tirar,
     pôr e trocar peças funcionam igual. */
  /* [378ª] "Testes abrir, trocar peças": uma caixa só por peça escondia as outras. A da placa de rede sem fio ia da placa até a ponta da antena
     (que fica fora do gabinete) e cobria a placa-mãe e as portas de trás; a da placa-mãe tinha a altura do conector mais alto e cobria memórias,
     processador e SSD; a do leitor de DVD inteira valia como o botão de abrir a gaveta (não dava para tirar o leitor). Agora a peça detalhada é
     separada nos pedaços que a formam (partes ligadas de cada malha), os vizinhos que quase não deixam espaço vazio entre si se juntam, e ficam as
     maiores caixas de cada família, cada uma com a sua cor: 12 triângulos por caixa. Memória, processador, SSD, disco e fonte continuam com 1. */
  const SIMPLES352 = new Map();
  const CAIXAS378 = { placaMae: 18, cooler: 4, gpu: 5, nic: 5, optico: 12, espelho: 2 };
  const MARCAS378 = ['pcEjetar', 'pcBandeja', 'pcAntena', 'pcAntenaBase', 'pcAntenaConector', 'pcParteExtra'];
  /** cor média de uma textura desenhada (serigrafia da placa, etiqueta…), em 0–1 linear; null se não der para ler */
  function corDoMapa378(T, tx) {
    if (!tx || !tx.image) return null; if (tx.userData && tx.userData.media378 !== undefined) return tx.userData.media378; let r = null;
    try { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(tx.image, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let a = 0, R = 0, G = 0, B = 0; for (let i = 0; i < d.length; i += 4) { const w = d[i + 3] / 255; a += w; R += d[i] * w; G += d[i + 1] * w; B += d[i + 2] * w; } if (a > 1) r = new T.Color().setRGB(R / a / 255, G / a / 255, B / a / 255, T.SRGBColorSpace); } catch (e) { r = null; }
    tx.userData = Object.assign({}, tx.userData, { media378: r }); return r;
  }
  /** caixas de uma peça montada em `raiz`: [{ ud, gaveta, cx: [{ c, t, cor }] }] — uma lista por marca de interação (botão de ejetar, antena, gaveta…) */
  function caixasDaPeca378(T, raiz, nos, max) {
    raiz.updateMatrixWorld(true); const inv = raiz.matrixWorld.clone().invert(), M = new T.Matrix4(), im = new T.Matrix4(), v = new T.Vector3(), grupos = new Map();
    const caixaDe = (b, cor) => ({ a: [b.min.x, b.min.y, b.min.z], b: [b.max.x, b.max.y, b.max.z], cor, peso: 0 });
    const vol = (q) => Math.max(0.002, q.b[0] - q.a[0]) * Math.max(0.002, q.b[1] - q.a[1]) * Math.max(0.002, q.b[2] - q.a[2]);
    const area = (q) => { const x = q.b[0] - q.a[0], y = q.b[1] - q.a[1], z = q.b[2] - q.a[2]; return x * y + y * z + x * z; };
    const une = (p, q) => ({ a: p.a.map((x, i) => Math.min(x, q.a[i])), b: p.b.map((x, i) => Math.max(x, q.b[i])), cor: p.peso >= q.peso ? p.cor : q.cor, peso: Math.max(p.peso, q.peso) });
    nos.forEach((no) => no.traverse((m) => {
      if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return; for (let q = m; q && q !== raiz; q = q.parent) if (q.visible === false) return;
      let ud = null, gav = null; for (let q = m; q && q !== raiz; q = q.parent) { if (!ud && q.userData && MARCAS378.some((k) => q.userData[k] != null)) { ud = {}; MARCAS378.forEach((k) => { if (q.userData[k] != null) ud[k] = q.userData[k]; }); } if (q.userData && q.userData.pcGaveta) gav = q; }
      const chave = JSON.stringify(ud) + '|' + (gav ? gav.id : ''); let e = grupos.get(chave); if (!e) { e = { ud, gav, cx: [] }; grupos.set(chave, e); }
      M.multiplyMatrices(gav ? gav.matrixWorld.clone().invert() : inv, m.matrixWorld);
      const mats = Array.isArray(m.material) ? m.material : [m.material], mat = mats.find((k) => k && k.map) || mats[0]; if (!mat || mat.visible === false) return;
      const cor = mat.color ? mat.color.clone() : new T.Color(0x777777), cm = corDoMapa378(T, mat.map); if (cm) cor.multiply(cm);
      const g = m.geometry, P = g.attributes.position, VC = mat.vertexColors ? g.attributes.color : null;
      if (m.isInstancedMesh) { if (!g.boundingBox) g.computeBoundingBox(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, im); e.cx.push(caixaDe(g.boundingBox.clone().applyMatrix4(im).applyMatrix4(M), cor)); } return; }
      /* partes ligadas da malha: pontos na mesma posição (0,1 mm) e os 3 pontos de cada triângulo são do mesmo pedaço */
      const n = P.count, pai = new Int32Array(n), pos378 = new Map(); for (let i = 0; i < n; i++) pai[i] = i;
      const topo = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; }, liga = (x, y) => { x = topo(x); y = topo(y); if (x !== y) pai[y] = x; };
      for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4), j = pos378.get(k); if (j === undefined) pos378.set(k, i); else liga(j, i); }
      const ix = g.index, nt = ix ? ix.count : n; for (let i = 0; i + 2 < nt; i += 3) { const x = ix ? ix.getX(i) : i; liga(x, ix ? ix.getX(i + 1) : i + 1); liga(x, ix ? ix.getX(i + 2) : i + 2); }
      const partes = new Map(); for (let i = 0; i < n; i++) { const r = topo(i); let q = partes.get(r); if (!q) { q = { b: new T.Box3(), c: new T.Color(0, 0, 0), n: 0 }; partes.set(r, q); } q.b.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(M)); if (VC) { q.c.r += VC.getX(i); q.c.g += VC.getY(i); q.c.b += VC.getZ(i); } q.n++; }
      partes.forEach((q) => { if (q.n < 3) return; e.cx.push(caixaDe(q.b, VC ? new T.Color(cor.r * q.c.r / q.n, cor.g * q.c.g / q.n, cor.b * q.c.b / q.n) : cor)); });
    }));
    const saida = [], poseEm = (o) => { const p = new T.Vector3(), q = new T.Quaternion(); M.multiplyMatrices(inv, o.matrixWorld).decompose(p, q, v); return { p: p.toArray(), q: q.toArray(), ud: Object.assign({}, o.userData) }; };
    grupos.forEach((e) => {
      const lim = e.ud || e.gav ? 2 : max; let L = e.cx; L.forEach((q) => { q.peso = area(q); }); if (!L.length) return;
      if (lim === 1) L = [L.reduce((p, q) => une(p, q))];
      else {
        const tam = (q) => Math.max(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]), grandes = L.filter((q) => tam(q) > 0.006); if (grandes.length) L = grandes; L.sort((p, q) => q.peso - p.peso); L = L.slice(0, 90);
        for (let mudou = true; mudou;) { mudou = false; for (let i = 0; i < L.length && !mudou; i++) for (let k = i + 1; k < L.length; k++) { const u = une(L[i], L[k]); if (vol(u) <= 1.35 * (vol(L[i]) + vol(L[k]))) { L[i] = u; L.splice(k, 1); mudou = true; break; } } }
        L.sort((p, q) => area(q) - area(p)); L = L.slice(0, lim);
      }
      saida.push({ ud: e.ud, gaveta: e.gav ? poseEm(e.gav) : null, cx: L.map((q) => ({ c: q.a.map((x, i) => (x + q.b[i]) / 2), t: q.a.map((x, i) => Math.max(0.0008, q.b[i] - x)), cor: q.cor.getHex() })) });
    });
    return saida;
  }
  /** uma malha por cor com todas as caixas da lista */
  function malhasDeCaixas378(T, mk, dono, cx, ud) {
    const porCor = new Map(); cx.forEach((b) => { if (!porCor.has(b.cor)) porCor.set(b.cor, []); porCor.get(b.cor).push(b); });
    porCor.forEach((L, cor) => {
      const u = new T.BoxGeometry(1, 1, 1), n = u.attributes.position.count, ni = u.index.count, P = new Float32Array(L.length * n * 3), N = new Float32Array(P.length), U = new Float32Array(L.length * n * 2), I = [];
      L.forEach((b, k) => { for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) P[(k * n + i) * 3 + a] = u.attributes.position.array[i * 3 + a] * b.t[a] + b.c[a]; N.set(u.attributes.normal.array, k * n * 3); U.set(u.attributes.uv.array, k * n * 2); for (let i = 0; i < ni; i++) I.push(u.index.getX(i) + k * n); }); u.dispose();
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('uv', new T.BufferAttribute(U, 2)); geo.setIndex(I);
      const m = new T.Mesh(geo, mk(cor)); m.userData.simples352 = true; Object.assign(m.userData, ud || {}); dono.add(m);
    });
  }
  function malhaPecaSimples352(T, mk, familia, id, ctx) {
    const k = familia + '|' + id + '|' + JSON.stringify(ctx || {}) + (mk.arame ? '|arame' : ''), g = new T.Group(); let inf = SIMPLES352.get(k);
    const montar = () => inf.partes.forEach((q) => { let dono = g; if (q.gaveta) { dono = new T.Group(); dono.position.fromArray(q.gaveta.p); dono.quaternion.fromArray(q.gaveta.q); Object.assign(dono.userData, q.gaveta.ud); g.add(dono); } malhasDeCaixas378(T, mk, dono, q.cx, q.ud); });
    if (inf && inf.semFan) { montar(); return { g, fans: [] }; }   /* já medida e sem ventoinha: nem monta a detalhada */
    const r = malhaPeca(T, mk, familia, id, Object.assign({}, ctx || {}, { _simples352: true })), temFan = (o) => { let t = false; o.traverse((x) => { if (r.fans.indexOf(x) >= 0) t = true; }); return t; };
    const comFan = r.g.children.filter((c) => temFan(c)), fixos = r.g.children.filter((c) => comFan.indexOf(c) < 0);
    if (!inf) { inf = { partes: caixasDaPeca378(T, r.g, fixos, CAIXAS378[familia] || 1), semFan: !comFan.length }; SIMPLES352.set(k, inf); }
    montar(); comFan.forEach((c) => g.add(c));
    r.g.traverse((x) => { if (x.isMesh && x.geometry) { try { x.geometry.dispose(); } catch (e) { /* ignora */ } } });   /* as ventoinhas já saíram de r.g */
    return { g, fans: r.fans.slice() };
  }
  function malhaPeca(T, mk, familia, id, ctx) {
    if (window.PCPecasSimples352 && !(ctx && ctx._simples352) && familia !== 'gabinete') return malhaPecaSimples352(T, mk, familia, id, ctx);
    const cat = C(), g = new T.Group(), fans = [];
    const fam = familia === 'm2' || familia === 'sata' ? 'armaz' : familia, it = cat.get(fam, id); if (!it) return { g, fans };
    if ((it.mini || it.externa) && window.MiniPC357 && MiniPC357.peca(T, mk, familia, it, ctx, g, fans)) return { g, fans };   /* [378ª] placa, cooler e fonte do mini PC */
    // [192ª] peças detalhadas por marca/linha (RAM, SSD, HD com discos e tampa que abre, GPU, fonte, placas PCIe) — js/pc/pc-pecas-detalhe.js
    const _H = { caixa, cil, pos, ventoinha, plugue };
    if (familia === 'optico') { if (window.PCOptico) PCOptico.malha(T, mk, it, g, ctx || {}, _H); return { g, fans }; }   /* [273ª] unidade óptica (js/pc/pc-optico.js) */
    if (window.PCPecasDet) { try { if (PCPecasDet.construir(T, mk, familia, it, ctx || {}, g, fans, _H)) return { g, fans }; } catch (e) { console.warn('[192ª] peça detalhada', familia, id, e); } }
    // Orientação comum: a placa-mãe fica no plano YZ (de pé), os componentes saem dela para -x.
    if (familia === 'cpu') {
      const lado = it.marca === 'Ícone' ? 0.0375 : 0.04;
      g.add(pos(caixa(T, mk, 0.004, lado, it.marca === 'Ícone' ? 0.045 : 0.04, 0xc9ccd1, { metalness: 0.8, roughness: 0.3 }), -0.002, 0, 0));
    } else if (familia === 'cooler') {
      if (it.tipo === 'box') {
        g.add(pos(cil(T, mk, 0.045, 0.045, 0.04, 24, 0x2b2b30), -0.02, 0, 0)); g.children[0].rotation.z = Math.PI / 2;
        const v = ventoinha(T, mk, 0.075, 'x', false); v.g.position.set(-0.042, 0, 0); g.add(v.g); fans.push(v.rotor);
      } else if (it.tipo === 'aio') {
        const bomba = cil(T, mk, 0.032, 0.032, 0.03, 24, 0x18181b); bomba.rotation.z = Math.PI / 2; bomba.position.set(-0.015, 0, 0); g.add(bomba);
        const tampa = cil(T, mk, 0.026, 0.026, 0.004, 24, 0x111111, { emissive: 0x000000 }); tampa.rotation.z = Math.PI / 2; tampa.position.set(-0.032, 0, 0); tampa.userData.pcLed = 'rgb'; g.add(tampa);
      } else if (window.PCPecasDet && PCPecasDet.coolerTorre) {
        PCPecasDet.coolerTorre(T, mk, it, g, fans, _H);   /* [377ª] base, tubos em U e folhas de alumínio com textura, sem faces no mesmo plano */
      } else {
        const n = it.tipo === 'torre2' ? 2 : 1, hz = it.alturaMm / 1000;
        for (let k = 0; k < n; k++) {
          const z0 = (k - (n - 1) / 2) * 0.055;
          const aletas = caixa(T, mk, hz - 0.01, 0.12, 0.045, 0xb9bec6, { metalness: 0.75, roughness: 0.35 }); aletas.position.set(-hz / 2, 0, z0); g.add(aletas);
          for (let t = -2; t <= 2; t++) { const tb = cil(T, mk, 0.003, 0.003, hz - 0.01, 8, 0xb87333, { metalness: 0.9, roughness: 0.3 }); tb.rotation.z = Math.PI / 2; tb.position.set(-hz / 2, t * 0.018, z0); g.add(tb); }
        }
        for (let k = 0; k < n; k++) { const v = ventoinha(T, mk, 0.12, 'z', true); v.g.position.set(-hz / 2, 0, (n === 2 ? (k === 0 ? 0.09 : -0.01) : 0.035)); g.add(v.g); fans.push(v.rotor); }
      }
    } else if (familia === 'ram' && window.PCMemorias) {
      /* [297ª] "Detalhe mais as RAM [...] os múltiplos contatos e rasgo no meio da placa característico das versões, as células de memória
         soldadas em cada placa, lado única e lado duplo etc." — placa recortada, contatos um a um, chips por geração (js/pc/pc-memorias-detalhadas.js) */
      PCMemorias.construir(T, mk, it, g, _H);
    } else if (familia === 'ram') {
      const h = 0.032, rgb = !!it.rgb;
      g.add(pos(caixa(T, mk, h, 0.133, 0.006, it.tipo === 'DDR5' ? 0x1d2433 : 0x1f2a1f), -h / 2, 0, 0));
      const dis = caixa(T, mk, h * 0.8, 0.128, 0.0075, 0x3a3f4a, { metalness: 0.6 }); dis.position.set(-h * 0.45, 0, 0); g.add(dis);
      if (rgb) { const barra = caixa(T, mk, 0.004, 0.125, 0.0065, 0x222222, { emissive: 0x000000 }); barra.position.set(-h - 0.002, 0, 0); barra.userData.pcLed = 'rgb'; g.add(barra); }
    } else if (familia === 'gpu') {
      const L = it.comprimentoMm / 1000, esp = Math.max(0.035, it.slots * 0.02), alt = 0.115;
      // origem no conector do slot PCIe; o cartão vai para -x (altura do cartão), +z (comprimento, para a frente) e -y (espessura, para baixo)
      const corpo = caixa(T, mk, alt, esp, L, 0x26282d, { metalness: 0.4 }); corpo.position.set(-alt / 2 - 0.005, -esp / 2 + 0.008, L / 2 - 0.01); g.add(corpo);
      const pcb = caixa(T, mk, alt, 0.0016, L * 0.95, 0x0f3d1f); pcb.position.set(-alt / 2 - 0.005, 0.009, L / 2 - 0.01); g.add(pcb);
      const faixa = caixa(T, mk, 0.004, 0.006, L * 0.6, 0x222222, { emissive: 0x000000 }); faixa.position.set(-alt - 0.006, -esp / 2 + 0.008, L / 2); faixa.userData.pcLed = 'rgb'; g.add(faixa);
      const sup = caixa(T, mk, 0.12, esp + 0.004, 0.002, 0x9aa0a6, { metalness: 0.8 }); sup.position.set(-alt / 2, -esp / 2 + 0.008, -0.025); g.add(sup);   // suporte (bracket) traseiro
      const nF = it.fans || 2;
      for (let k = 0; k < nF; k++) { const d = Math.min(0.095, (L - 0.04) / nF - 0.006); const v = ventoinha(T, mk, d, 'y', false); v.g.position.set(-alt / 2 - 0.005, -esp + 0.006, 0.02 + (k + 0.5) * ((L - 0.03) / nF)); g.add(v.g); fans.push(v.rotor); }
    } else if (familia === 'nic') {
      // [154ª] placa de rede PCIe x1 (perfil baixo): mesma orientação da GPU — origem no slot, cartão para -x, comprimento para +z
      const pcb = caixa(T, mk, 0.068, 0.0016, 0.12, 0x0d4a2a); pcb.position.set(-0.039, 0.004, 0.05); g.add(pcb);
      const chip = caixa(T, mk, 0.012, 0.004, 0.012, 0x22252a); chip.position.set(-0.03, 0.007, 0.06); g.add(chip);
      const sup = caixa(T, mk, 0.12, 0.018, 0.002, 0x9aa0a6, { metalness: 0.8 }); sup.position.set(-0.06, 0.004, -0.025); g.add(sup);
      if (it.porta) { const jack = caixa(T, mk, 0.016, 0.014, 0.022, 0xb0b4ba); jack.position.set(-0.04, 0.012, -0.012); g.add(jack); }
      if (it.wifi) [-0.05, -0.085].forEach((x) => { const an = new T.Mesh(new T.CylinderGeometry(0.005, 0.006, 0.11, 10), mk(0x1a1a1a)); an.position.set(x, 0.004, -0.085); an.rotation.x = Math.PI / 2; g.add(an); });
    } else if (familia === 'espelho') {
      // [154ª] espelho do I/O: chapa 159 × 44 mm com os recortes das portas
      /* [276ª] do tamanho da abertura da traseira (159 × 44,5 mm), com a moldura dobrada por dentro (aba de 1,5 mm que prende na chapa) e os
         dedos de aterramento; as portas da placa atravessam o espelho */
      const cx = -0.022, cy = -0.0795, w = 0.0445, h = 0.159, ch = 0xb8bdc4;
      g.add(pos(caixa(T, mk, w, h, 0.0008, ch, { metalness: 0.8 }), cx, cy, 0));
      [[0, h / 2 + 0.0008, w + 0.003, 0.0016], [0, -h / 2 - 0.0008, w + 0.003, 0.0016], [w / 2 + 0.0008, 0, 0.0016, h], [-w / 2 - 0.0008, 0, 0.0016, h]].forEach(([dx, dy, ww, hh]) => g.add(pos(caixa(T, mk, ww, hh, 0.0006, ch, { metalness: 0.8 }), cx + dx, cy + dy, 0.0036)));   /* moldura (por dentro da chapa) */
      [[w / 2 - 0.0008, 0], [-w / 2 + 0.0008, 0]].forEach(([dx]) => { for (let k = 0; k < 7; k++) g.add(pos(caixa(T, mk, 0.0012, 0.006, 0.003, 0xc9cdd3, { metalness: 0.8 }), cx + dx, cy - h / 2 + 0.012 + k * 0.022, 0.0018)); });   /* dedos de aterramento */
    } else if (familia === 'psu') {
      const corpo = caixa(T, mk, 0.15, 0.086, 0.14, 0x1c1c1f, { metalness: 0.3 }); g.add(corpo);
      // [157ª] cabo de força que saiu JUNTO com a fonte: continua plugado na entrada C14 (traseira) e pende com o plugue NBR 14136 na ponta
      if (ctx && ctx.caboAc) {
        const cv = new T.CatmullRomCurve3([new T.Vector3(-0.035, 0, -0.07), new T.Vector3(-0.035, -0.005, -0.11), new T.Vector3(-0.02, -0.03, -0.17), new T.Vector3(0.02, -0.04, -0.24), new T.Vector3(0.06, -0.042, -0.27)]);
        g.add(new T.Mesh(tuboCabo378(T, cv, 24, 0.0035, 6), mk(0x1b1b1b)));
        g.add(pos(caixa(T, mk, 0.024, 0.02, 0.03, 0x1b1b1b), -0.035, 0, -0.082));
        const pl = plugue(T, 'ac', true); pl.position.set(0.06, -0.042, -0.27); pl.rotation.y = Math.PI / 2; g.add(pl);
      }
      // [154ª] "fonte com cabos e fios": chicotes saindo da fonte (24 pinos, EPS, PCIe, SATA) com os conectores nas pontas.
      // [157ª] só na fonte AVULSA / na mão — instalada, os cabos são roteados até os conectores (ver construirDesktop), sem chicote voando.
      if (ctx && ctx.avulsa) [[0.03, 0x111111, 0.006, 0.2], [0.0, 0x111111, 0.004, 0.16], [-0.03, 0x111111, 0.004, 0.18], [-0.055, 0x111111, 0.003, 0.14]].forEach(([x, cor, r, comp], i) => {
        if (i < 2) { const mk299 = new T.Object3D(); mk299.position.set(x, 0.03, 0.07); mk299.userData.saidaChicote299 = i === 0 ? 24 : 8; g.add(mk299); }   /* [299ª] saída do chicote (o testador liga o cabo dali) */
        if (ctx.semChicote24 && i < 2) return;   /* [297ª] ligados ao testador de fonte */
        /* [297ª] os chicotes descem e deitam na superfície (antes terminavam no ar, 10 cm acima da fonte) */
        const yB = -0.043 + r, cv = new T.CatmullRomCurve3([new T.Vector3(x, 0.03, 0.07), new T.Vector3(x, 0.03, 0.095), new T.Vector3(x + 0.008, yB + 0.012, 0.07 + comp * 0.45), new T.Vector3(x + 0.004, yB, 0.07 + comp * 0.75), new T.Vector3(x, yB, 0.07 + comp)]);
        g.add(new T.Mesh(tuboCabo378(T, cv, 16, r, 6), mk(cor)));
        const con = caixa(T, mk, i === 0 ? 0.052 : 0.02, 0.012, 0.016, i === 3 ? 0x111111 : 0xf2f2f2); con.position.set(x, -0.043 + 0.006, 0.07 + comp + 0.008); g.add(con);
      });
      const v = ventoinha(T, mk, 0.12, 'y', false); v.g.position.set(0, -0.044, 0); g.add(v.g); fans.push(v.rotor);
      const et = caixa(T, mk, 0.1, 0.001, 0.06, 0xe5e7eb); et.position.set(0, 0.0435, 0.02); g.add(et);
    } else if (familia === 'placaMae') {
      const [hv, wu] = (cat.FORMATO_MM[it.formato] || [305, 244]).map((v) => v / 1000);
      const pcb = caixa(T, mk, 0.0016, hv, wu, 0x1f2b24); pcb.position.set(0, -hv / 2, wu / 2); g.add(pcb);
      const vrm = caixa(T, mk, 0.016, 0.02, 0.07, 0x3b3f46, { metalness: 0.6 }); vrm.position.set(-0.009, -0.03, 0.05); g.add(vrm);
      const vrm2 = caixa(T, mk, 0.016, 0.07, 0.02, 0x3b3f46, { metalness: 0.6 }); vrm2.position.set(-0.009, -0.09, 0.025); g.add(vrm2);
      const chip = caixa(T, mk, 0.008, 0.05, 0.05, 0x30343a, { metalness: 0.5 }); chip.position.set(-0.005, -Math.min(hv - 0.05, 0.22), Math.min(wu - 0.04, 0.17)); g.add(chip);
      const io = caixa(T, mk, 0.03, 0.16, 0.012, 0x4a4f57, { metalness: 0.6 }); io.position.set(-0.015, -0.085, 0.006); g.add(io);   // tampa do I/O
      const sk = caixa(T, mk, 0.004, 0.055, 0.055, 0x6b7280, { metalness: 0.7 }); sk.position.set(-0.002, -0.085, Math.min(0.115, wu * 0.5)); g.add(sk);   // socket
      const nR = it.slotsRam, uR = Math.min(0.115, wu * 0.5) + 0.06;
      const itx = it.formato === 'ITX', vR = itx ? 0.075 : 0.085;
      for (let i = 0; i < nR; i++) { const s = caixa(T, mk, 0.006, 0.14, 0.006, it.ram === 'DDR5' ? 0x2b2b2b : 0x2f3e2f); s.position.set(-0.003, -vR, uR + i * 0.0095); g.add(s); }
      const vS = itx ? hv - 0.02 : Math.min(0.175, hv - 0.035), sl = caixa(T, mk, 0.008, 0.007, 0.089, 0x2e2e2e); sl.position.set(-0.004, -vS, U_SLOT + 0.0445); g.add(sl);
      /* [276ª] slots PCIe x1 no passo de 20,32 mm (slots 1, 3 e 4 a partir do x16) */
      [1, 3, 4].filter((k) => vS + k * 0.02032 < hv - 0.008).slice(0, it.pciex1 || 0).forEach((k) => g.add(pos(caixa(T, mk, 0.008, 0.007, 0.025, 0x2e2e2e), -0.004, -vS - k * 0.02032, U_SLOT + 0.0125)));
      const b24 = caixa(T, mk, 0.014, 0.05, 0.012, 0xeeeeee); b24.position.set(-0.007, -0.12, wu - 0.012); g.add(b24);
      if (window.PCPecasDet) try { PCPecasDet.extra(T, mk, familia, it, g, _H); } catch (e) { console.warn('[192ª] placa-mãe', e); }   // [192ª] marca/linha
      /* [340ª] "os seus modelos 3D devem ser mais detalhados: conectores, peças dentro do gabinete [...] conexões USB, conexão de rede, todas da placa mãe": serigrafia, EPS, SATA, M.2, conectores internos de pinos (F_PANEL, USB 2.0/3.x/C, áudio, ventoinhas, RGB, TPM), bateria, chips, rede sem fio M.2 com os cabos das antenas — js/pc/pc-placa-mae-detalhada.js (uma malha só) */
      if (window.PCPlacaMae340 && !(ctx && ctx.semDetalhe340)) try { PCPlacaMae340.placa(T, mk, it, g); } catch (e) { console.warn('[340ª] placa-mãe detalhada', e); }
    } else if (fam === 'armaz') {
      if (it.tipo === 'nvme') { g.add(pos(caixa(T, mk, 0.0024, 0.022, 0.08, 0x0f2a40), -0.0012, 0, 0.04)); const dis = caixa(T, mk, 0.003, 0.02, 0.07, 0x2f3540, { metalness: 0.6 }); dis.position.set(-0.004, 0, 0.04); g.add(dis); }
      else if (it.tipo === 'sata25') g.add(pos(caixa(T, mk, 0.07, 0.007, 0.1, 0x3a3f47, { metalness: 0.5 }), 0, 0, 0));
      else g.add(pos(caixa(T, mk, 0.102, 0.026, 0.147, 0x8b9099, { metalness: 0.7 }), 0, 0, 0));
    }
    return { g, fans };
  }

  // ───────────────────────── gabinete (desktop / workstation) ─────────────────────────
  /** Encaixes (SnapPoints) e posições internas, a partir das peças/gabinete atuais. Coordenadas locais do gabinete. */
  /* [276ª] distância do slot de expansão (início do conector) à borda de trás da placa: com zR a 1,2 cm da traseira, o suporte (bracket) das
     placas — 2,5 cm atrás do conector — fica encostado por dentro da chapa traseira */
  const U_SLOT = 0.0176;
  function layoutDesktop(p) {
    if (window.MiniPC357 && (C().get('gabinete', p.gabinete) || {}).tiny) return MiniPC357.layout(p);   /* [378ª] mini PC: placa deitada, slots SO-DIMM e M.2 (js/pc/mini-pc-357.js) */
    const G = S().geomDesktop(p), { gab, mb, L, A, P, xB, zR, yT, hv, wu, vR, vS } = G;
    const B = (u, v, n) => [xB - (n || 0), yT - v, zR + u];   // placa (u: de trás p/ frente, v: de cima p/ baixo, n: saindo da placa)
    const sock = { u: Math.min(0.115, wu * 0.5), v: 0.085 }, uR = sock.u + 0.06;
    const enc = [];
    enc.push({ familia: 'placaMae', slot: 0, rotulo: 'Bandeja da placa-mãe', p: [xB, yT, zR] });
    enc.push({ familia: 'psu', slot: 0, rotulo: gab.psuTopo ? 'Fonte (em cima, atrás)' : 'Fonte (embaixo, atrás)', p: [0, G.yPsu, -P / 2 + (gab.gaiola ? 0.0715 : 0.085)] });   // [263ª] gabinete das fotos: fonte rente à traseira (a grade de arame da ventoinha de 80 mm aparece por fora)   // [167ª] fonte em cima nos gabinetes de casa
    if (mb) {
      enc.push({ familia: 'cpu', slot: 0, rotulo: 'Socket ' + mb.socket, p: B(sock.u, sock.v, 0.004) });
      enc.push({ familia: 'cooler', slot: 0, rotulo: 'Cooler sobre a CPU', p: B(sock.u, sock.v, 0.008) });
      for (let i = 0; i < mb.slotsRam; i++) enc.push({ familia: 'ram', slot: i, rotulo: 'Slot de memória ' + (i + 1) + ' (' + mb.ram + ')', p: B(uR + i * 0.0095, vR, 0.006) });
      enc.push({ familia: 'gpu', slot: 0, rotulo: 'Slot PCIe x16 (' + mb.pcieGpu + ')', p: B(U_SLOT, vS, 0.008) });   /* [276ª] U_SLOT: o suporte da placa encosta na traseira */
      for (let i = 0; i < mb.m2; i++) enc.push({ familia: 'm2', slot: i, rotulo: 'Slot M.2 ' + (i + 1), p: B(0.05, Math.min(hv - 0.02, vS - 0.03 + i * 0.07), 0.003) });
      (G.vX1 || []).forEach((v, i) => enc.push({ familia: 'nic', slot: i, rotulo: 'Slot PCIe x1 ' + (i + 1) + ' (placa de expansão)', p: B(U_SLOT, v, 0.008) }));   // [154ª]
    }
    /* [280ª] o espelho do I/O é do GABINETE (abertura da traseira): continua com encaixe mesmo sem placa-mãe */
    enc.push({ familia: 'espelho', slot: 0, rotulo: 'Espelho do I/O (painel traseiro)', p: [xB - 0.002, yT + 0.002, -P / 2 + 0.0008] });   // [154ª] — [276ª] em todas as placas (colocável/removível pela traseira)
    /* [273ª] unidades ópticas: uma por baia de 5,25" (centro do corpo do drive; a frente do drive fica rente à frente do gabinete) */
    /* [297ª] "Verifique o z-fighting do driver de CD/DVD com o chassi, as peças devem se encaixar no chassi": no gabinete das fotos o painel da
       frente é uma casca oca com a abertura da baia — o drive avança até ficar rente à frente do painel (antes ficava 7,5 mm para dentro, dentro
       do corpo maciço do painel, e as faces brigavam) */
    const zOpt297 = gab.estilo === 'galvanizado' ? P / 2 + 0.0004 - 0.085 : P / 2 - 0.0075 - 0.085;
    for (let i = 0; i < (gab.baias525 || 0); i++) enc.push({ familia: 'optico', slot: i, rotulo: 'Baia 5,25" ' + (i + 1) + ' (unidade de CD/DVD)', p: [-0.002, A - 0.014 - i * 0.043 - 0.0205, zOpt297] });
    const nSata = gab.baias25 + gab.baias35;
    /* [263ª] gaiola de baias na frente (gabinete das fotos): todas as baias de disco ficam na gaiola, logo abaixo das de 5,25"; a de 2,5" usa um
       adaptador numa baia de 3,5" (o SSD das fotos). Ordem: 2,5" primeiro (no alto), depois os 3,5". */
    const yG0 = A - 0.014 - (gab.baias525 || 0) * 0.043 - 0.024;
    for (let i = 0; i < nSata; i++) { const e35 = i >= gab.baias25; enc.push({ familia: 'sata', slot: i, rotulo: (e35 ? 'Baia 3,5"' : (gab.gaiola ? 'Baia 3,5" com adaptador 2,5"' : 'Baia 2,5"')) + ' ' + (i + 1), p: gab.gaiola ? [-0.004, yG0 - i * 0.03, P / 2 - 0.024 - 0.0735] : e35 ? [0, 0.025 + (i - gab.baias25) * 0.03, P / 2 - 0.1] : [-L / 2 + 0.06, 0.12 + i * 0.012, P / 2 - 0.12] }); }
    return { gab, mb, L, A, P, xB, zR, yT, hv, wu, B, sock, enc, vS, yPsu: G.yPsu, yFrente: G.yFrente, vX1: G.vX1 || [], idxX1: G.idxX1 || [], PASSO: G.PASSO || 0.02032 };
  }

  function construirDesktop(engine, obj, perfil, baseY, wireframe, colWire) {
    const T = engine.THREE, mk = fabricaMat(T, wireframe, colWire), SP = SnapPointDe(T);
    const d = S().dadosPC(obj), p = d.pecas, lay = layoutDesktop(p), { L, A, P, gab } = lay;
    const g = new T.Group(); g.position.set(obj.x, baseY + (obj.semY0 ? 0 : (perfil.y0 || 0)), obj.y); g.rotation.y = objAnguloToRotY(obj.angulo);
    const rt = { tipo: 'desktop', obj, grupo: g, fans: [], leds: [], snaps: [], partes: [], tela: null, luz: null, vel: 0 };
    const add = (m, parte) => { if (parte) m.userData.pcParte = parte; g.add(m); return m; };
    // [154ª] cor: a do modelo de gabinete, a não ser que o usuário tenha escolhido outra cor no painel (diferente da cor padrão do perfil)
    const corPadraoPerfil = '#1d1f23', corUsuario = typeof obj.cor === 'string' && ['#1d1f23', '#15171a', '#16171a', '#141517', '#0d0e10'].indexOf(obj.cor.toLowerCase()) < 0;   // [167ª] + cores padrão dos PCs de escritório/casa
    const chapa = corUsuario ? perfil.color : (gab.cor != null ? gab.cor : 0x1d1f23), esp = 0.004;
    rt._corChapa = chapa;
    // carcaça: lado direito (bandeja), topo, fundo, frente (tela de malha), traseira
    /* [297ª] "Deve ser possível retirar a outra tampa do gabinete": a lateral direita (atrás da bandeja) é a parte 'tampaDir' — E tira (vai para a
       mão; js/pc/pc-gabinete-pecas-removiveis.js); sem ela aparece a bandeja com os recortes, furos, dobras e nervuras (PCGabPecas.bandeja) */
    const tampaDirFora297 = !!(obj.pc && obj.pc.tampaDirAberta), frenteFora297 = !!(obj.pc && obj.pc.frenteFora);
    if (!tampaDirFora297) add(pos(caixa(T, mk, esp, A, P, chapa, { metalness: 0.5, roughness: 0.45 }), L / 2 - esp / 2, A / 2, 0), 'tampaDir');
    add(pos(caixa(T, mk, L, esp, P, chapa, { metalness: 0.5 }), 0, A - esp / 2, 0), 'carcaca');
    add(pos(caixa(T, mk, L, esp, P, chapa, { metalness: 0.5 }), 0, esp / 2, 0), 'carcaca');
    // frente conforme o estilo do gabinete: malha (airflow, textura perfurada), vidro (fans à mostra) ou chapa sólida
    /* [297ª] "Deve ser possível retirar o painel da frente": sem o painel (obj.pc.frenteFora) fica a parede da frente do chassi */
    if (frenteFora297) { if (gab.estilo !== 'galvanizado' && !wireframe && window.PCGabPecas) PCGabPecas.paredeFrontal({ T, add, gab, lay, chapa }); }
    else if (gab.estilo === 'vidro' && !wireframe) { const vf = new T.Mesh(new T.BoxGeometry(L - 0.004, A - 0.006, 0.003), new T.MeshLambertMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.18, depthWrite: false })); vf.position.set(0, A / 2, P / 2 - 0.0015); vf.renderOrder = 2; add(vf, 'frente'); [-1, 1].forEach((sx) => add(pos(caixa(T, mk, 0.012, A, esp, chapa), sx * (L / 2 - 0.006), A / 2, P / 2 - esp / 2), 'carcaca')); }
    else if ((gab.estilo === 'escovado' || gab.estilo === 'oem') && !wireframe) frenteEscovada(T, mk, add, gab, lay, chapa, rt, p);   // [167ª] escovada (casa) ou OEM (marcas)
    else if (gab.estilo === 'brilho' && !wireframe && window.PCGabPreto) PCGabPreto.frente({ T, mk, add, caixa, cil, pos, gab, lay, chapa, rt, obj, p });   // [263ª] frente brilhante com leitor de cartões (js/pc/pc-gabinete-preto.js)
    else if (gab.estilo === 'galvanizado' && !wireframe && window.PCGabGalv) PCGabGalv.frente({ T, mk, add, caixa, cil, pos, gab, lay, chapa, rt, obj, p });   // [296ª] minitorre de laboratório das fotos (js/pc/pc-gabinete-galvanizado.js)
    else add(pos(caixa(T, mk, L, A, esp, gab.estilo === 'malha' ? 0xffffff : (chapa === 0x1d1f23 ? 0x111214 : chapa), gab.estilo === 'malha' && !wireframe ? { map: texMalha(T) } : {}), 0, A / 2, P / 2 - esp / 2), 'frente');
    { /* [270ª] "ao tirar a fonte, deve ficar uma abertura atrás do pc, pois a fonte é que tapa aquela abertura": a chapa traseira tem o RECORTE
         padrão ATX da fonte (150 × 86 mm) — com a fonte, a traseira dela fecha o vão; sem a fonte, fica o buraco (dá para ver o interior) */
      /* [273ª] na minitorre preta (fonte em cima, rente ao teto) o vão é limitado a 2 mm da borda da chapa (em cima fica a chapa do teto) */
      /* [276ª] "na parte de trás do gabinete, não deve ser apenas uma textura — tudo que estiver ali deve ter uma funcionalidade" e "os furos da
         parte de trás devem poder ser vistos pela parte de dentro (furos reais)": a chapa traseira de TODOS os desktops é recortada de verdade —
         vão da fonte, abertura do espelho do I/O (159 × 44,5 mm, onde o espelho encaixa), aberturas dos slots de expansão (passo de 20,32 mm;
         cada uma é fechada por uma tampa removível ou pelo suporte da placa instalada) e a ventilação (furos redondos Ø 5 mm, passo 7 mm, com os
         4 furos de fixação da ventoinha de 120 mm). */
      const corTr = gab.corChassi != null ? gab.corChassi : chapa, wF = 0.15, hF = 0.086, yF = lay.yPsu - A / 2, PASSO = lay.PASSO;
      const rets = [], circs = [], ret = (x0, x1, y0, y1) => rets.push([x0, x1, y0 - A / 2, y1 - A / 2]);
      const yA = Math.max(-A / 2 + 0.002, yF - hF / 2), yB = Math.min(A / 2 - 0.002, yF + hF / 2);
      if (Number.isFinite(yF) && yB - yA > 0.04 && wF < L - 0.01) rets.push([-wF / 2, wF / 2, yA, yB]);
      const io = { w: 0.0445, h: 0.159, x: lay.xB - 0.024, y: lay.yT - 0.0775 }; rt._io = io;
      ret(io.x - io.w / 2, io.x + io.w / 2, io.y - io.h / 2, io.y + io.h / 2);
      const yMinSl = gab.psuTopo ? 0.008 : lay.yPsu + 0.043 + 0.002; rt._slotsY = [];
      for (let k = 0; k < (gab.slotsExp || 7); k++) { const yk = lay.yT - lay.vS - k * PASSO - 0.001; if (yk - 0.0092 < yMinSl) break; rt._slotsY.push(yk); ret(lay.xB - 0.115, lay.xB - 0.012, yk - 0.0062, yk + 0.0062); }
      if (gab.grelhaTraseira || gab.fanTraseira) {
        const red = gab.grelhaTraseira === 'redonda', cx = red ? -0.022 : -0.01, cy = lay.yT - (red ? 0.078 : 0.07) - A / 2, r = red ? 0.0025 : 0.0021, pa = red ? 0.007 : 0.006, lim = 0.053;
        for (let j = 0, y = -lim; y <= lim; y += pa * 0.866, j++) for (let x = -lim + (j % 2) * pa / 2; x <= lim; x += pa) if (Math.hypot(x, y) <= lim - r) circs.push([cx + x, cy + y, r]);
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => circs.push([cx + a * 0.0525, cy + b * 0.0525, 0.0022]));   /* fixação da ventoinha (105 mm) */
      }
      const livre = (c) => Math.abs(c[0]) + c[2] < L / 2 - 0.004 && Math.abs(c[1]) + c[2] < A / 2 - 0.004 && rets.every((q) => c[0] + c[2] + 0.0025 < q[0] || c[0] - c[2] - 0.0025 > q[1] || c[1] + c[2] + 0.0025 < q[2] || c[1] - c[2] - 0.0025 > q[3]);
      const sh = new T.Shape(); sh.moveTo(-L / 2, -A / 2); sh.lineTo(L / 2, -A / 2); sh.lineTo(L / 2, A / 2); sh.lineTo(-L / 2, A / 2); sh.closePath();
      rets.forEach(([x0, x1, y0, y1]) => { const fu = new T.Path(); fu.moveTo(x0, y0); fu.lineTo(x0, y1); fu.lineTo(x1, y1); fu.lineTo(x1, y0); fu.closePath(); sh.holes.push(fu); });
      rt._nFuros = 0; circs.filter(livre).forEach(([x, y, r]) => { const fu = new T.Path(); fu.absarc(x, y, r, 0, Math.PI * 2, true); sh.holes.push(fu); rt._nFuros++; });
      const ge = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 8 }); ge.translate(0, 0, -esp / 2);
      add(pos(new T.Mesh(ge, mk(corTr, { metalness: 0.5, side: T.DoubleSide })), 0, A / 2, -P / 2 + esp / 2), gab.corChassi != null ? 'traseira' : 'carcaca');   /* [263ª] corChassi: traseira de aço galvanizado */
    }
    // pés
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(pos(cil(T, mk, 0.012, 0.014, 0.01, 10, 0x0c0c0c), sx * (L / 2 - 0.02), -0.004, sz * (P / 2 - 0.03)), 'carcaca'));
    // vidro lateral esquerdo (-x): "tampa" (abre/fecha). Aberto = sai da cena (encostado ao lado, visível como chapa no chão seria ruído).
    if (!d.tampaAberta) {
      if (gab.tampaSolida) tampaLateral(T, mk, add, gab, lay, chapa);   // [167ª] lateral de chapa com grade sobre o processador (gabinetes de escritório e de casa)
      else {
      const vidro = new T.Mesh(new T.BoxGeometry(0.003, A - 0.01, P - 0.01), wireframe ? mk(0) : new T.MeshLambertMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.16, depthWrite: false }));
      vidro.position.set(-L / 2 + 0.0015, A / 2, 0); vidro.renderOrder = 2; add(vidro, 'tampa');
      /* [340ª] "o próprio gabinete (detalhes do chassi), tampas laterais": faixa serigrafada e 4 parafusos de dedo na tampa de vidro (js/pc/pc-placa-mae-detalhada.js) */
      if (!wireframe && window.PCPlacaMae340) { try { PCPlacaMae340.tampaVidro({ T, mk, add, lay }); } catch (e) { console.warn('[340ª] tampa de vidro', e); } }
      }
    }
    // cobertura da fonte (shroud)
    // [157ª] clicar na cobertura (com a tampa lateral aberta) tira a FONTE — a cobertura esconde a fonte pelo lado do vidro
    if (!gab.psuTopo) {   // [167ª] fonte em cima: sem cobertura embaixo
    add(pos(caixa(T, mk, L - 0.01, 0.003, P - 0.01, chapa), 0, 0.11, 0), 'shroud');
    add(pos(caixa(T, mk, 0.003, 0.11, P - 0.01, chapa), -L / 2 + 0.03, 0.055, 0), 'shroud');
    }
    // painel frontal: botão POWER + anel de LED, USB/P2 frontais
    const naFrente = !!(gab.frontal && gab.frontal.linha) || gab.estilo === 'oem' || !!gab.powerPos;   // [167ª] POWER na frente (linha de botões / gabinetes de marca)
    const linha = !!(gab.frontal && gab.frontal.linha), xPw = gab.powerPos ? gab.powerPos[0] : naFrente ? L / 2 - 0.028 : -0.045, yPw = gab.powerPos ? A * gab.powerPos[1] : naFrente ? (linha ? lay.yFrente : A - 0.048) : A + 0.002,   /* [263ª] powerPos [x, fração da altura] */   /* OEM: POWER abaixo da fileira de USB */ zPw = naFrente ? P / 2 + 0.003 : P / 2 - 0.035;
    const bt = cil(T, mk, 0.009, 0.009, 0.006, 20, 0x2a2a2a, { metalness: 0.6 }); bt.position.set(xPw, yPw, zPw); if (naFrente) bt.rotation.x = Math.PI / 2; if (frenteFora297 && naFrente) bt.visible = false; add(bt, 'power');   /* [297ª] sem o painel da frente o botão (que é do painel) some — ligue pelo painel do PC */
    const anelP = new T.Mesh(new T.TorusGeometry(0.0105, 0.0016, 6, 24), mk(0x222222, { emissive: 0x000000 })); if (!naFrente) anelP.rotation.x = Math.PI / 2; anelP.position.set(xPw, naFrente ? yPw : A + 0.003, naFrente ? zPw + 0.001 : zPw); anelP.userData.pcLed = 'power'; if (frenteFora297 && naFrente) anelP.visible = false; add(anelP, 'power');
    const hddLed = caixa(T, mk, 0.004, naFrente ? 0.004 : 0.002, naFrente ? 0.002 : 0.004, 0x222222, { emissive: 0x000000 }); hddLed.position.set(naFrente ? xPw - 0.022 : -0.02, naFrente ? yPw : A + 0.001, naFrente ? P / 2 + 0.002 : P / 2 - 0.035); hddLed.userData.pcLed = 'hdd'; if (frenteFora297 && naFrente) hddLed.visible = false; add(hddLed);
    // ventoinhas do gabinete: frente (3/2) e traseira
    const yF0 = 0.11 + 0.075;
    const dF = gab.fan140 ? 0.14 : 0.12;
    for (let i = 0; i < gab.fansFrente; i++) { const v = ventoinha(T, mk, dF, 'z', true, true); v.g.position.set(0, yF0 + (dF - 0.12) / 2 + i * (dF + 0.005), P / 2 - 0.03); if (v.g.position.y + dF / 2 < A - 0.01) { add(v.g); rt.fans.push(v.rotor); } }
    for (let i = 0; i < (gab.fansTopo || 0); i++) { const v = ventoinha(T, mk, 0.12, 'y', true, true); v.g.position.set(-0.025, A - 0.03, P / 2 - 0.09 - i * 0.125); if (v.g.position.z - 0.06 > -P / 2) { add(v.g); rt.fans.push(v.rotor); } }
    for (let i = 0; i < (gab.fansLado || 0); i++) { const v = ventoinha(T, mk, 0.12, 'y', true, true); v.g.position.set(-0.03, 0.125, P / 2 - 0.08 - i * 0.125); if (v.g.position.z - 0.06 > -P / 2 + 0.16) { add(v.g); rt.fans.push(v.rotor); } }
    if (gab.grelhaTraseira === 'redonda' && !wireframe && window.PCGabPreto) PCGabPreto.traseira({ T, mk, add, caixa, cil, pos, gab, lay, chapa, rt, obj });   // [263ª] grade de furos redondos no lugar da ventoinha de 120 mm
    /* [276ª] a grade colmeia (textura) saiu: os furos agora são reais, na própria chapa traseira */
    if (gab.fanTraseira) { const v = ventoinha(T, mk, 0.12, 'z', true, true); v.g.position.set(-0.01, lay.yT - 0.07, -P / 2 + 0.03); add(v.g); rt.fans.push(v.rotor); }
    // fita de LED interna (topo)
    const fita = caixa(T, mk, 0.004, 0.003, P * 0.8, 0x222222, { emissive: 0x000000 }); fita.position.set(-L / 2 + 0.02, A - 0.008, 0); fita.userData.pcLed = 'rgb'; add(fita);

    // ── encaixes (SnapPoints) + peças instaladas ──
    const monta = (familia, slot, id, enc) => {
      const sp = new SP(familia, slot, enc.rotulo); sp.position.set(enc.p[0], enc.p[1], enc.p[2]); g.add(sp); rt.snaps.push(sp);
      if (!id) return null;
      /* [273ª] estado da peça: gaveta/disco da unidade óptica, pose da antena da placa Wi-Fi */
      const ctxP = familia === 'optico' && window.PCOptico ? Object.assign({}, PCOptico.estado(obj, slot)) : familia === 'nic' ? { antena: (((obj.pc && obj.pc.antenas) || {})[slot]) || 0, semAntena: !!((obj.pc && obj.pc.antenasFora) || {})[slot], zTras: -P / 2 - 0.0002 - enc.p[2], zSup: -P / 2 + esp + 0.0005 - enc.p[2] } : familia === 'gpu' ? { zSup: -P / 2 + esp + 0.0005 - enc.p[2] } : undefined;   /* [276ª] zSup: suporte encostado por dentro da traseira; semAntena: antena desrosqueada */   /* zTras: a antena rosqueia por fora da traseira */
      const { g: mp, fans } = malhaPeca(T, mk, familia, id, ctxP);
      if (familia === 'psu') mp.position.set(0, 0, 0);
      sp.add(mp); sp.isOccupied = true; sp.attachedMesh = mp; mp.traverse((m) => { if (m.isMesh) m.userData.pcParte = 'peca:' + familia + ':' + slot; if (m.userData.pcEjetar === true || m.userData.pcEjetar === 'x') m.userData.pcEjetar = slot; if (m.userData.pcBandeja === true) m.userData.pcBandeja = slot; if (m.userData.pcAntena === true) m.userData.pcAntena = slot; if (m.userData.pcAntenaBase === true) m.userData.pcAntenaBase = slot; if (m.userData.pcAntenaConector === true) m.userData.pcAntenaConector = slot; });
      if (familia === 'optico') mp.traverse((m) => { if (m.userData && m.userData.pcGaveta) (rt.gavetas = rt.gavetas || []).push({ g: m, slot, k: PCOptico.estado(obj, slot).aberta ? 1 : 0 }); });
      fans.forEach((f) => rt.fans.push(f));
      return mp;
    };
    const P_ = p, porSlot = (f, s) => (Array.isArray(P_[f]) ? P_[f][s] : P_[f]);
    lay.enc.forEach((e) => monta(e.familia, e.slot, porSlot(e.familia, e.slot), e));
    // radiador do AIO na frente (com as próprias ventoinhas) + mangueiras até a bomba
    const cl = C().get('cooler', p.cooler);
    if (cl && cl.tipo === 'aio' && p.cpu) {
      const nR = cl.fans, hR = nR * 0.12 + 0.03, rad = caixa(T, mk, 0.12, hR, 0.027, 0x202124, { metalness: 0.5 }); rad.position.set(0, yF0 - 0.06 + hR / 2, P / 2 - 0.065); add(rad, 'peca:cooler:0');
      for (let i = 0; i < nR; i++) { const v = ventoinha(T, mk, 0.12, 'z', false, true); v.g.position.set(0, yF0 + i * 0.12, P / 2 - 0.09); add(v.g); rt.fans.push(v.rotor); }
      const bomba = lay.B(lay.sock.u, lay.sock.v, 0.03), fim = [0, yF0 + hR - 0.1, P / 2 - 0.08];
      [-0.02, 0.02].forEach((dy) => { const cv = new T.CatmullRomCurve3([new T.Vector3(bomba[0], bomba[1] + dy, bomba[2]), new T.Vector3(bomba[0] - 0.06, bomba[1] + dy + 0.03, bomba[2] + 0.06), new T.Vector3(fim[0], fim[1] + dy, fim[2] - 0.05), new T.Vector3(fim[0], fim[1] + dy, fim[2])]); add(new T.Mesh(new T.TubeGeometry(cv, 24, 0.0055, 8, false), mk(0x151515)), 'peca:cooler:0'); });
    }
    // ── cabos internos da fonte — [157ª] REFEITOS: rota calculada a partir do gabinete e das peças atuais (trocar o gabinete/placa/GPU refaz tudo).
    // Pedido: "Ao mudar o gabinete, os cabos internos devem se ajustar ao novo gabinete. As ligações de conectores, dentro do gabinete, não devem
    // ficar voando." Cada cabo sai da FRENTE DA FONTE (sob a cobertura), passa pelo vão ATRÁS da bandeja da placa-mãe (cable management, entre a
    // bandeja e a tampa direita), atravessa por um passa-cabo (grommet) rente à borda da placa e termina num PLUGUE encaixado no conector. ──
    const ci = d.cabosInternos, esp2 = 0.004;
    /* [375ª J] "poder ir clicando nas peças do PC diretamente, laterais, peças internas e conexões": os cabos internos da fonte só se ligavam e
       desligavam por caixinhas na janela. Agora cada um é uma parte ('cabo:atx24'…): clicar solta; o cabo solto fica pendurado no passa-cabo,
       com o plugue à vista, e clicar nele encaixa de novo. */
    let fio375 = null;
    // trechos retos com cantos arredondados (Bézier quadrática no canto): o cabo nunca "estoura" para fora do canal (spline passava da tampa direita)
    const tubo = (pts, r, cor) => { const cv = caminhoCantos(T, pts, 0.012); return add(new T.Mesh(tuboCabo378(T, cv, Math.max(32, pts.length * 14), r, 6), mk(cor, { roughness: 0.85 })), fio375); };
    const plugue = (c, w, h, dd, cor, parte) => { const m = caixa(T, mk, w, h, dd, cor || 0x141414); m.position.set(c[0], c[1], c[2]); return add(m, parte || fio375); };
    const xC = Math.min(L / 2 - esp2 - 0.008, lay.xB + 0.012);                 // canal atrás da bandeja
    /* [299ª] onde está, já montado na baia, o receptáculo SATA ('dados' | 'energia') do disco/drive — o cabo termina num plugue encaixado ali */
    const recep299 = (fam, slot, tipo) => { if (!window.PCSata) return null; const sp = rt.snaps.find((s) => s.typeAccepted === fam && s.slot === slot); return sp && sp.attachedMesh ? PCSata.posicaoEm(T, g, sp.attachedMesh, tipo) : null; };
    /* plugue no receptáculo (face de encaixe 0,2 mm antes da dele) + cabo: pontos de antes → recuo reto de 4 cm atrás do plugue → saída do plugue */
    const plugar299 = (rp, tipo, antes, raio, cor, parte, corPlugue) => { const pg = PCSata.plugue(T, tipo, { cor: corPlugue }); pg.position.set(rp[0], rp[1], rp[2] - 0.0002); add(pg, parte); pg.traverse((m) => { if (m.isMesh) m.userData.pcParte = parte; }); const s = pg.userData.saida, zs = rp[2] - 0.0002 + s[2];
      tubo(antes.concat([[rp[0], rp[1], zs - 0.04], [rp[0], rp[1], zs]]), raio, cor); return pg; };
    const energia299 = (rp, antes, parte) => plugar299(rp, 'energia', antes, 0.0028, 0x101010, parte);
    const zFonte = -P / 2 + 0.085 + 0.07 + 0.004, yFonte = gab.psuTopo ? lay.yPsu - 0.03 : 0.09, cima = !!gab.psuTopo;   // [167ª] fonte em cima: os cabos descem              // frente da fonte (saída dos cabos modulares)
    const zG = Math.min(P / 2 - 0.05, lay.zR + lay.wu + 0.022);               // passa-cabo da frente da placa
    const grom = (y, z) => add(pos(caixa(T, mk, 0.003, 0.03, 0.014, 0x0b0b0b), lay.xB + 0.0015, y, z));   // borracha do passa-cabo
    if (p.psu && p.placaMae) {
      const solto375 = (k, y, w, h) => { fio375 = 'cabo:' + k; const yy = Math.max(0.13, y), xF = lay.xB - 0.04;
        tubo([[0.03, yFonte, zFonte], [xC, yFonte + 0.005, zFonte + 0.02], [xC, yy, zG], [xF, yy, zG], [xF, yy - 0.035, zG]], k === 'atx24' ? 0.0065 : 0.004, 0x101010);
        plugue([xF, yy - 0.042, zG], w, 0.014, h, 0x2b2b2b); grom(yy, zG); fio375 = null; };
      if (!ci.atx24) solto375('atx24', lay.yT - 0.12, 0.012, 0.05);
      if (!ci.eps) solto375('eps', lay.yT - 0.05, 0.01, 0.022);
      if (!ci.pcie && C().get('gpu', p.gpu)) solto375('pcie', lay.yT - 0.2, 0.012, 0.024);
      if (ci.sata === false && (p.sata.some(Boolean) || [].concat(p.optico || []).some(Boolean))) solto375('sata', lay.yT - 0.26, 0.006, 0.016);
      fio375 = 'cabo:atx24';
      if (ci.atx24) {   // 24 pinos: conector na borda da frente da placa (u ≈ wu − 12 mm)
        const zc = lay.zR + lay.wu - 0.012, yc = lay.yT - 0.12;
        tubo([[0.05, yFonte, zFonte], [xC, yFonte + 0.005, zFonte + 0.02], [xC, cima ? Math.max(yc, yFonte - 0.02) : 0.14, zG], [xC, yc, zG], [lay.xB - 0.03, yc, zG], [lay.xB - 0.03, yc, zc + 0.012], [lay.xB - 0.026, yc, zc]], 0.0065, 0x101010);
        plugue([lay.xB - 0.02, yc, zc], 0.012, 0.052, 0.015, 0x141414); grom(yc, zG);
      }
      fio375 = 'cabo:eps';
      if (ci.eps) {     // EPS 8 pinos: canto de cima, atrás (perto da tampa de I/O); passa por cima da placa
        const zc = lay.zR + 0.02, yc = lay.yT - 0.012, yTopo = Math.min(lay.A - esp2 - 0.008, lay.yT + 0.014);
        tubo([[0.04, yFonte, zFonte - 0.02], [xC, yFonte + 0.004, -P / 2 + 0.06], [xC, yTopo, -P / 2 + 0.06], [lay.xB - 0.016, yTopo, zc], [lay.xB - 0.016, yc + 0.01, zc]], 0.004, 0x101010);
        plugue([lay.xB - 0.016, yc, zc], 0.01, 0.014, 0.022, 0x141414);
      }
      const gpu = C().get('gpu', p.gpu);
      fio375 = 'cabo:pcie';
      if (ci.pcie && gpu) {   // PCIe / 12V-2x6: na borda de cima da placa de vídeo (a mais longe da placa-mãe), a ~60 % do comprimento
        const Lg = gpu.comprimentoMm / 1000, espG = Math.max(0.035, gpu.slots * 0.02), xTopo = lay.xB - 0.008 - 0.115 - 0.005, yc = lay.yT - lay.vS - espG / 2 + 0.008, zc = lay.zR + U_SLOT + Math.min(Lg - 0.03, Lg * 0.62);   /* [276ª] U_SLOT */
        tubo([[-0.01, yFonte, zFonte], [xTopo - 0.03, cima ? yFonte - 0.02 : 0.106, Math.min(zc, zFonte + 0.05)], [xTopo - 0.03, cima ? yc + 0.02 : 0.115, zc], [xTopo - 0.03, yc, zc], [xTopo - 0.012, yc, zc]], 0.0045, 0x101010);
        plugue([xTopo - 0.006, yc, zc], 0.012, 0.014, 0.024, 0x141414);
      }
      fio375 = 'cabo:sata';
      if (ci.sata) p.sata.forEach((k, i) => {   // SATA: chega por trás do disco
        if (!k) return; const e = lay.enc.find((x) => x.familia === 'sata' && x.slot === i); if (!e) return;
        const rp = recep299('sata', i, 'energia');
        if (rp) { energia299(rp, [[0.0, yFonte - 0.01, zFonte], [rp[0], cima ? yFonte - 0.02 : Math.min(rp[1], 0.1), Math.min(rp[2] - 0.06, zFonte + 0.04)]], 'cabo:sata'); return; }   /* [299ª] plugue SATA de verdade, encaixado no receptáculo do disco */
        const e35 = i >= gab.baias25, zc = e.p[2] - (e35 ? 0.0735 : 0.05) - 0.004, xc = e.p[0] + (e35 ? 0.03 : 0.02);
        tubo([[0.0, yFonte - 0.01, zFonte], [xc, cima ? yFonte - 0.02 : Math.min(e.p[1], 0.1), Math.min(zc - 0.02, zFonte + 0.04)], [xc, e.p[1], zc - 0.012], [xc, e.p[1], zc]], 0.0025, 0x101010);
        plugue([xc, e.p[1], zc], 0.016, 0.006, 0.006, 0x141414);
      });
      /* [299ª] a unidade de CD/DVD também recebe energia: cabo SATA de energia da fonte até a traseira do drive */
      if (ci.sata !== false) (Array.isArray(p.optico) ? p.optico : [p.optico]).forEach((k, i) => { if (!k) return; const rp = recep299('optico', i, 'energia'); if (!rp) return;
        energia299(rp, [[0.02, yFonte - 0.01, zFonte], [rp[0], cima ? Math.max(rp[1] - 0.02, yFonte - 0.03) : Math.min(rp[1], 0.12), Math.min(rp[2] - 0.07, zFonte + 0.03)]], 'cabo:sata'); });
      fio375 = null;
    }
    // [154ª/157ª] cabo do painel frontal (F_PANEL + USB 3.0 + HD Audio): do pé da placa-mãe, por trás da bandeja, até o painel frontal; removível
    if (p.placaMae && ci.painelFrontal !== false) {
      const s0 = lay.B(lay.wu - 0.03, lay.hv - 0.004, 0.006), yB = Math.max(0.12, s0[1] - 0.014);
      [[0x111111, 0], [0x2156c9, 0.004], [0xc0392b, -0.004]].forEach(([cor, dz]) => tubo([[s0[0] - 0.004, s0[1], s0[2] + dz], [lay.xB - 0.006, yB, s0[2] + dz], [xC, yB, s0[2] + dz], [xC, lay.A - 0.04, Math.min(P / 2 - 0.06, s0[2] + 0.04) + dz], [0.0, lay.A - 0.022, P / 2 - 0.035 + dz]], 0.0022, cor));
      const con = caixa(T, mk, 0.008, 0.012, 0.02, 0x111111); con.position.set(s0[0] - 0.004, s0[1], s0[2]); add(con, 'peca:painelFrontal:0');
      grom(yB, s0[2]);
    } else if (p.placaMae) {   /* [375ª J] cabo do painel frontal solto: o conector pendurado ao lado da placa */
      const s0 = lay.B(lay.wu - 0.03, lay.hv - 0.004, 0.006); fio375 = 'cabo:painelFrontal';
      tubo([[xC, s0[1] + 0.02, s0[2] + 0.02], [lay.xB - 0.02, s0[1] + 0.02, s0[2] + 0.03], [lay.xB - 0.035, s0[1] + 0.005, s0[2] + 0.03]], 0.003, 0x2156c9); plugue([lay.xB - 0.037, s0[1], s0[2] + 0.03], 0.008, 0.012, 0.02, 0x111111); fio375 = null;
    }
    if (gab.gaiola && gab.estilo !== 'galvanizado' && !wireframe && window.PCGabPreto) PCGabPreto.interior({ T, mk, add, caixa, cil, pos, gab, lay, chapa, rt, obj, p, d, tubo, plugue, recep: recep299, plugar: plugar299 });
    else if (gab.estilo === 'galvanizado' && !wireframe && window.PCGabGalv) PCGabGalv.interior({ T, mk, add, caixa, cil, pos, gab, lay, chapa, rt, obj, p, d, tubo, plugue, recep: recep299, plugar: plugar299 });   /* [299ª] + receptáculos/plugues SATA */   // [296ª] chassi galvanizado das fotos   // [263ª] gaiola de baias, DVD, adaptador do SSD, cabos SATA vermelhos, tomada de ar, fundo
    // ── painel traseiro: portas (cores do padrão de mercado) ──
    const corPorta = { usb: 0x1d4ed8, rj45: 0xb0b4ba, hdmi: 0x111111, dp: 0x111111, vga: 0x1d3f8a, p2: 0x3fa34d, ac: 0x0a0a0a, usbc: 0x777777 };
    const tamPorta = { usb: [0.013, 0.006], rj45: [0.016, 0.014], hdmi: [0.015, 0.006], dp: [0.016, 0.007], vga: [0.03, 0.012], p2: [0.007, 0.007], ac: [0.028, 0.022], usbc: [0.009, 0.0035] };
    /* [276ª] "ao tirar a fonte, ainda fica uma parte preta que é a da tomada": a porta só aparece se a peça que a tem estiver no PC (entrada C14
       → fonte; USB/RJ45/vídeo/áudio de trás → placa-mãe; saídas de vídeo → placa de vídeo). As portas de trás agora têm profundidade de
       verdade: vão da peça (placa-mãe, suporte da placa ou traseira da fonte) até a face de fora da traseira, passando pelo espelho/abertura. */
    const gpuIt = C().get('gpu', p.gpu), temPeca = (pt) => (frenteFora297 && pt.normal[2] > 0 ? false : pt.id === 'ac' ? !!p.psu : /_gpu\d+$/.test(pt.id) ? !!gpuIt : /_nic\d+$/.test(pt.id) ? true : pt.normal[2] < 0 ? !!lay.mb : true);
    S().portas(obj).forEach((pt) => {
      if (!temPeca(pt)) return;
      const [w, h] = tamPorta[pt.tipo] || [0.01, 0.006];
      let cor = corPorta[pt.tipo] || 0x222222; if (pt.id === 'p2_mic') cor = 0xd9468f;
      const tras = pt.normal[2] < 0, prof = !tras ? 0.006 : pt.id === 'ac' ? 0.003 : /_gpu|_nic/.test(pt.id) ? 0.0055 : 0.0135, zFora = -P / 2 - 0.0008;
      /* [280ª] conector com o formato de verdade (USB, HDMI, DP, VGA, RJ45, P2, C14…) — js/pc/pc-conectores.js; sem ele, a caixa antiga */
      if (window.PCConectores) {
        const gc = PCConectores.criar(T, mk, pt.tipo, { ativa: pt.ativa, prof, cor: pt.tipo === 'p2' ? (pt.id === 'p2_mic' ? 0xd9468f : 0x84cc16) : pt.tipo === 'usb' ? (/^fusb/.test(pt.id) ? 0x111111 : 0x1d4ed8) : undefined });
        if (tras) gc.position.set(pt.local[0], pt.local[1], pt.id === 'ac' ? zFora - 0.0032 : zFora); else {   /* [299ª] a C14 fica à frente da chapa da fonte: o rebaixo e as 3 lâminas aparecem (antes a caixa da fonte tampava o fundo) */ gc.rotation.y = Math.PI; gc.position.set(pt.local[0], pt.local[1], pt.local[2] + 0.0005); }
        if (pt.tipo === 'paralela') gc.rotation.z = Math.PI / 2;   /* [281ª] a paralela fica de pé no espelho (placa vertical) */
        gc.traverse((q) => { if (q.isMesh) q.userData.pcParte = 'porta:' + pt.id; }); add(gc, 'porta:' + pt.id); return;
      }
      const m = caixa(T, mk, w, h, prof, pt.ativa ? cor : 0x3a3a3a, { metalness: 0.5 });
      m.position.set(pt.local[0], pt.local[1], tras ? zFora + prof / 2 : pt.local[2] - 0.002); add(m, 'porta:' + pt.id);
    });
    /* [280ª] conectores legados (só visuais) das placas antigas: PS/2 teclado (roxo) e mouse (verde), serial DB-9 e entrada de linha (azul) */
    if (window.PCConectores && lay.mb) {
      const mbIt = C().get('placaMae', p.placaMae), zF = -P / 2 - 0.0008, xIO = lay.xB - 0.024, yIO = lay.yT - 0.012;
      const leg = (tipo, x, y, op) => { const gc = PCConectores.criar(T, mk, tipo, Object.assign({ prof: 0.01 }, op || {})); gc.position.set(x, y, zF); gc.traverse((q) => { if (q.isMesh) q.userData.pcParte = 'legado:' + tipo; }); g.add(gc); };
      if (mbIt && mbIt.ps2) { leg('ps2', xIO - 0.0075, yIO + 0.0035, { cor: 0x6b21a8 }); leg('ps2', xIO + 0.0075, yIO + 0.0035, { cor: 0x16a34a }); }
      const pts2 = S().portas(obj).filter((q) => q.tipo === 'p2' && /^p2_/.test(q.id)); if (pts2.length) { const y = pts2[0].local[1]; leg('p2', xIO, y, { cor: 0x2563eb }); }   /* entrada de linha (azul) entre a saída e o microfone */
      if (mbIt && mbIt.ps2) { const yv = Math.min(...S().portas(obj).filter((q) => q.normal[2] < 0 && /_mb$|^p2_/.test(q.id)).map((q) => q.local[1])); if (isFinite(yv)) { if (mbIt.paralela) { const gs = PCConectores.criar(T, mk, 'serial', { prof: 0.01 }); gs.rotation.z = Math.PI / 2; gs.position.set(xIO + 0.009, yv - 0.034, zF); gs.traverse((q) => { if (q.isMesh) q.userData.pcParte = 'legado:serial'; }); g.add(gs); } else leg('serial', xIO, yv - 0.02, {}); } }   /* [281ª] com a paralela, a serial fica de pé ao lado */
    }
    /* [276ª] espelho do I/O: é PEÇA (família 'espelho', encaixe na abertura de 159 × 44,5 mm da traseira) em todas as placas — clique/E nele (pela
       traseira, com a tampa fechada) tira; com o espelho na mão, o encaixe verde na abertura o recoloca. Sem ele, a abertura fica vazada. */
    /* [276ª] slots de expansão: cada abertura da traseira é fechada pela TAMPA do slot (removível: clique/E na tampa tira; no vão vazio, recoloca)
       ou pelo suporte (bracket) da placa instalada naquele slot — x16 (e o slot de baixo, se a placa de vídeo ocupa 2) e os PCIe x1 1, 3 e 4. */
    const ocupado = new Set(); if (gpuIt) for (let k = 0; k < Math.ceil(gpuIt.slots || 1); k++) ocupado.add(k);
    (p.nic || []).forEach((k, i) => { if (k && lay.idxX1[i] != null) ocupado.add(lay.idxX1[i]); });
    const semTampa = (obj.pc && Array.isArray(obj.pc.semTampaSlot)) ? obj.pc.semTampaSlot : [], zIn = -P / 2 + esp + 0.0005;
    (rt._slotsY || []).forEach((yk, k) => {
      if (ocupado.has(k)) return;
      if (semTampa.indexOf(k) >= 0) { const v = caixa(T, mk, 0.103, 0.0124, 0.004, 0x000000); v.material.visible = false; v.position.set(lay.xB - 0.0635, yk, -P / 2 + esp / 2); add(v, 'vaoSlot:' + k); return; }   /* área de clique (invisível) do vão */
      const tp = new T.Group(); tp.position.set(lay.xB - 0.065, yk, zIn);
      tp.add(pos(caixa(T, mk, 0.12, 0.0184, 0.0008, k % 2 ? 0x9da2a8 : 0xa4a9af, { metalness: 0.6 }), 0, 0, 0));
      if (gab.tampaSolida) [[-0.03, 1], [0, 0], [0.03, 1]].forEach(([x, cruz]) => { tp.add(pos(caixa(T, mk, 0.008, 0.0016, 0.0009, 0x1a1b1d), x, 0, -0.0001)); if (cruz) tp.add(pos(caixa(T, mk, 0.0016, 0.008, 0.0009, 0x1a1b1d), x, 0, -0.0001)); });   /* [296ª] vazado "+ − +" das tampas de chapa (fotos) */
      else for (let f = 0; f < 4; f++) tp.add(pos(caixa(T, mk, 0.012, 0.0032, 0.0009, 0x1a1b1d), -0.035 + f * 0.022, 0, -0.0001));   /* rasgos de ventilação */
      tp.add(pos(caixa(T, mk, 0.0008, 0.0184, 0.011, 0xa4a9af, { metalness: 0.6 }), -0.0596, 0, 0.0055));   /* aba dobrada (ponta longe da placa-mãe, parafusada por dentro) */
      add(tp, 'tampaSlot:' + k); tp.traverse((m) => { if (m.isMesh) m.userData.pcParte = 'tampaSlot:' + k; });
    });
    if (p.psu && !(gab.gaiola && (C().get('psu', p.psu) || {}).fanTraseira)) {
      /* [299ª] "Detalhe mais os conectores e conexões do pc": a traseira da fonte era uma placa cheia NA FRENTE da entrada de força — a C14
         (rebaixo, 3 lâminas) ficava escondida atrás dela (via-se só um quadrado preto). Agora a placa tem o recorte da entrada. */
      const ptAc = S().portas(obj).find((q) => q.id === 'ac'), sh = new T.Shape(); sh.moveTo(-0.075, -0.043); sh.lineTo(0.075, -0.043); sh.lineTo(0.075, 0.043); sh.lineTo(-0.075, 0.043); sh.closePath();
      if (ptAc) { const x = ptAc.local[0], y = ptAc.local[1] - lay.yPsu, w = 0.0245, h = 0.0165, c = 0.0034; if (Math.abs(x) + w / 2 < 0.074 && Math.abs(y) + h / 2 < 0.042) { const f = new T.Path(); f.moveTo(x - w / 2, y - h / 2); f.lineTo(x - w / 2, y + h / 2 - c); f.lineTo(x - w / 2 + c, y + h / 2); f.lineTo(x + w / 2 - c, y + h / 2); f.lineTo(x + w / 2, y + h / 2 - c); f.lineTo(x + w / 2, y - h / 2); f.closePath(); sh.holes.push(f); } }
      const pl = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.001, bevelEnabled: false }), mk(0x26282c)); pl.position.set(0, lay.yPsu, -P / 2 - 0.001); add(pl, 'traseira');
    }   /* [270ª] traseira da fonte (só com a fonte; sem ela fica o vão) */
    // chave I/O da fonte (ao lado da entrada C14)
    const chave = caixa(T, mk, 0.008, 0.012, 0.006, d.chavePsu ? 0xc0392b : 0x5a1a14); const ac = S().portas(obj).find((q) => q.id === 'ac');
    if (ac && p.psu) { if ((C().get('psu', p.psu) || {}).fanTraseira) chave.position.set(ac.local[0], ac.local[1] + 0.025, ac.local[2] - 0.0015); else chave.position.set(ac.local[0] + 0.03, ac.local[1], ac.local[2]); add(chave, 'chavePsu'); }   // [263ª] fonte das fotos: tecla acima da C14
    // luz interna (só se houver orçamento de luzes reais; nasce apagada e só muda de intensidade — não recompila shaders ao ligar/desligar)
    if (!wireframe && engine._config && engine._config.modoLuminarias3D !== 'leve' && (engine._dynamicLights ? engine._dynamicLights.length : 0) < (engine._maxLuzesReais ? engine._maxLuzesReais() : 4)) {
      const luz = new T.PointLight(0x7aa2ff, 0, 0.6, 2); luz.position.set(-0.02, A * 0.6, 0); g.add(luz); rt.luz = luz;
    }
    /* [296ª] detalhes de chapa de todos os gabinetes (parafusos 6-32, fundo prensado, laterais, espelho do I/O recortado) — js/pc/pc-gabinete-galvanizado.js */
    if (!wireframe && window.PCGabGalv) { try { PCGabGalv.depois({ T, mk, add, caixa, cil, pos, gab, lay, chapa, rt, obj, p, d, g }); } catch (e) { console.warn('[296ª] detalhes do gabinete', e); } }
    if (!wireframe && tampaDirFora297 && window.PCGabPecas) { try { PCGabPecas.bandeja({ T, mk, add, caixa, cil, pos, gab, lay, chapa, rt, obj, p, d, g }); } catch (e) { console.warn('[297ª] bandeja', e); } }   /* [297ª] */
    if (!wireframe && gab.etiquetaLateral350 && !tampaDirFora297) { try { etiquetaLateral350(T, add, gab, L, A, P); } catch (e) { console.warn('[350ª] etiqueta lateral', e); } }
    try { rt._zf350 = semZFighting350(T, g); } catch (e) { console.warn('[350ª] z-fighting do gabinete', e); }
    try { marcarInterior350(T, g, rt, L, A, P, esp); } catch (e) { console.warn('[350ª] interior do gabinete', e); }
    return finalizar(engine, obj, g, rt, { w: L, h: A, d: P, y: g.position.y });
  }

  /* [350ª] pedido verbatim: "Com 16 PCs de laboratório na sala, as chamadas de desenho foram de 500 para 9000. Não deve renderizar o interior
     quando a tampa estiver fechada." Medido: 16 Pc_laboratorio = 11.859 chamadas (≈ 740 por PC, 987 malhas cada — placa-mãe, CPU, memórias,
     cabos, fonte, discos… tudo desenhado mesmo com o gabinete fechado). Agora, ao montar o gabinete, as malhas que ficam INTEIRAMENTE dentro
     da caixa interna do chassi (descontada a chapa; 2,5 cm livres na frente e atrás, onde ventoinhas e grades aparecem pelos furos) são
     marcadas como "interior" e ficam invisíveis enquanto as duas tampas e a frente estão no lugar e a lateral não é de vidro. Abrir uma tampa
     (com ou sem reconstrução) mostra tudo de novo no mesmo quadro (ver aplicarInterior350, chamado no tick). Configurações 3D: pcInteriorSempre350
     = true desliga a economia. */
  /* [350ª] etiqueta de patrimônio na lateral (fotos da pasta pc): papel branco com faixa vermelha vertical e a marca (fictícia) escrita de
     lado, colada perto do canto de cima, junto da traseira — como nos PCs do laboratório. */
  const _etq350 = {};
  function etiquetaLateral350(T, add, gab, L, A, P) {
    const cfg = gab.etiquetaLateral350, k = (cfg.marca || '') + (cfg.cor || '');
    if (!_etq350[k]) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 384; const x = c.getContext('2d');
      x.fillStyle = '#f7f6f2'; x.fillRect(0, 0, 256, 384); x.fillStyle = cfg.cor || '#c62828'; x.fillRect(196, 0, 60, 384); x.fillRect(0, 0, 256, 10); x.fillRect(0, 374, 256, 10);
      x.save(); x.translate(236, 360); x.rotate(-Math.PI / 2); x.fillStyle = '#fff'; x.font = 'bold 34px Arial'; x.fillText(String(cfg.marca || ''), 0, 0); x.restore();
      x.fillStyle = '#333'; x.font = '15px Arial'; ['Patrimônio:', '______________', 'Garantia:', 'Lote:', 'Modelo:', 'Nº de série:', '', 'NÃO REMOVA', 'ESTE SELO'].forEach((t, i) => x.fillText(t, 14, 40 + i * 34));
      for (let i = 0; i < 40; i++) { x.fillStyle = i % 3 ? '#111' : '#f7f6f2'; x.fillRect(16 + i * 4, 330, (i % 4) + 1, 30); }
      const tx = new T.CanvasTexture(c); tx.anisotropy = 4; _etq350[k] = tx;
    }
    const w = 0.09, h = 0.135, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: _etq350[k] }));
    m.rotation.y = Math.PI / 2; m.position.set(L / 2 + 0.0009, A - 0.03 - h / 2, -P / 2 + 0.03 + w / 2); add(m, 'tampaDir');
  }

  /* [350ª] pedido (gabinetes): "verificar o z-fighting" — etiquetas, grades, furos e selos são PLANOS colados nas chapas; dois planos no mesmo
     plano e sobrepostos (ex.: selo sobre a grade, etiqueta sobre o rebaixo) piscam. Ao montar o gabinete, os planos são agrupados pelo plano
     (normal e distância arredondadas a 0,2 mm); dentro de cada grupo, os que se sobrepõem são afastados 0,35 mm a mais cada um, na direção da
     normal (o de cima fica por cima). Devolve quantos foram afastados (rt._zf350). */
  function semZFighting350(T, g) {
    g.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(g.matrixWorld).invert(), grupos = new Map(), m4 = new T.Matrix4(), n = new T.Vector3(), p0 = new T.Vector3(), b = new T.Box3();
    g.traverse((m) => {
      if (!m.isMesh || !m.geometry || m.geometry.type !== 'PlaneGeometry') return;
      m4.multiplyMatrices(inv, m.matrixWorld); n.set(0, 0, 1).transformDirection(m4); p0.set(0, 0, 0).applyMatrix4(m4);
      const d = n.dot(p0), k = [Math.round(n.x * 50), Math.round(n.y * 50), Math.round(n.z * 50), Math.round(d / 0.0002)].join(',');
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.copy(m.geometry.boundingBox).applyMatrix4(m4);
      (grupos.get(k) || grupos.set(k, []).get(k)).push({ m, n: n.clone(), b: b.clone() });
    });
    let mov = 0;
    grupos.forEach((L) => { if (L.length < 2) return; for (let i = 1; i < L.length; i++) { let k = 0; for (let j = 0; j < i; j++) if (L[i].b.intersectsBox(L[j].b)) k++; if (!k) continue; const dl = L[i].n.clone().multiplyScalar(0.00035 * k); const pm = L[i].m.parent; if (pm && pm !== g) { const q = new T.Matrix4().copy(pm.matrixWorld).invert().multiply(g.matrixWorld); dl.transformDirection(q).multiplyScalar(0.00035 * k); } L[i].m.position.add(dl); mov++; } });
    return mov;
  }

  function marcarInterior350(T, g, rt, L, A, P, esp) {
    g.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(g.matrixWorld).invert(), mtx = new T.Matrix4(), box = new T.Box3();
    const mx = L / 2 - esp - 0.0008, y0 = esp + 0.0008, y1 = A - esp - 0.0008, mz = P / 2 - 0.025;
    rt._interior350 = []; rt._vidro350 = false;
    g.traverse((m) => {
      if (!m.isMesh || !m.geometry) return;
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      if (/^tampa$/.test(m.userData.pcParte || '') && mat && ((mat.transparent && mat.opacity < 0.95) || mat.transmission > 0)) rt._vidro350 = true;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      mtx.multiplyMatrices(inv, m.matrixWorld); box.copy(m.geometry.boundingBox).applyMatrix4(mtx);
      if (box.min.x > -mx && box.max.x < mx && box.min.y > y0 && box.max.y < y1 && box.min.z > -mz && box.max.z < mz) rt._interior350.push(m);
    });
    rt._intChave350 = null; aplicarInterior350(rt);
  }
  function aplicarInterior350(rt) {
    if (!rt || !rt._interior350 || !rt._interior350.length) return;
    const o = rt.obj || {}, pc = o.pc || {}, cfg = (window.MapConfig && MapConfig._cache) || {};
    let aberto = false; try { aberto = !!S().dadosPC(o).tampaAberta; } catch (e) { aberto = !!pc.tampaAberta; }
    const fechado = !aberto && !pc.tampaDirAberta && !pc.frenteFora && !rt._vidro350 && cfg.pcInteriorSempre350 !== true && !rt._naMao350;
    if (rt._intChave350 === fechado) return; rt._intChave350 = fechado;
    rt._interior350.forEach((m) => { if (fechado) { if (m.visible) { m.visible = false; m.userData._int350 = true; } } else if (m.userData._int350) { m.visible = true; delete m.userData._int350; } });
  }

  // ───────────────────────── monitor ─────────────────────────
  function construirMonitor(engine, obj, perfil, baseY, wireframe, colWire) {
    const T = engine.THREE, mk = fabricaMat(T, wireframe, colWire), cat = C();
    const m = S().monitorDe ? S().monitorDe(obj) : cat.get('monitor', S().dadosMonitor(obj).modelo), gm = S().geomMonitor(m);
    const g = new T.Group(); g.position.set(obj.x, baseY + (obj.semY0 ? 0 : (perfil.y0 || 0)), obj.y); g.rotation.y = objAnguloToRotY(obj.angulo);
    const rt = { tipo: 'monitor', obj, grupo: g, fans: [], leds: [], snaps: [], partes: [], tela: null };
    const add = (mm, parte) => { if (parte) mm.userData.pcParte = parte; g.add(mm); return mm; };
    const corC = perfil.color != null ? perfil.color : 0x16181c, b = gm.bezel, W = gm.wTela + 2 * b, H = gm.hTela + 2 * b, yC = gm.yTela + gm.hTela / 2;
    add(pos(caixa(T, mk, gm.base, 0.012, 0.18, corC, { metalness: 0.4 }), 0, 0.006, -0.02), 'carcaca');
    add(pos(caixa(T, mk, 0.045, yC - 0.01, 0.022, corC, { metalness: 0.4 }), 0, (yC - 0.01) / 2 + 0.01, -0.05), 'carcaca');
    add(pos(caixa(T, mk, W, H, 0.018, corC), 0, yC, -0.009), 'carcaca');
    add(pos(caixa(T, mk, W * 0.6, H * 0.55, 0.02, corC), 0, yC, -0.028), 'carcaca');
    // tela: CanvasTexture desenhada por PCSim3D.pintarTela (Basic: brilha sozinha, não depende da luz da cena)
    const tela = telaDe(T, obj.id, m.res[0] / m.res[1]);
    const mt = wireframe ? mk(0) : new T.MeshBasicMaterial({ map: tela.tex, toneMapped: false });
    const plano = new T.Mesh(new T.PlaneGeometry(gm.wTela, gm.hTela), mt); plano.position.set(0, yC, 0.0005); add(plano, 'tela'); rt.tela = tela; rt.telaMesh = plano;
    // LED de energia + botão (canto inferior direito da moldura)
    const led = caixa(T, mk, 0.004, 0.0025, 0.002, 0x222222, { emissive: 0x000000 }); led.position.set(gm.wTela / 2 - 0.015, gm.yTela - b / 2, 0.0005); led.userData.pcLed = 'monitor'; add(led, 'botaoMonitor'); rt.ledMonitor = led;
    const bt = caixa(T, mk, 0.01, 0.003, 0.006, 0x2a2a2a); bt.position.set(gm.wTela / 2 - 0.035, gm.yTela - b / 2 - 0.002, 0.004); add(bt, 'botaoMonitor');
    S().portas(obj).forEach((pt) => { const dc = pt.tipo === 'ac' && m.fonte === 'externa'; const mm = dc ? cil(T, mk, 0.0045, 0.0045, 0.008, 12, 0x0a0a0a) : caixa(T, mk, pt.tipo === 'ac' ? 0.026 : 0.016, pt.tipo === 'ac' ? 0.02 : 0.007, 0.006, pt.tipo === 'ac' ? 0x0a0a0a : 0x111111); if (dc) mm.rotation.x = Math.PI / 2; mm.position.set(pt.local[0], pt.local[1], pt.local[2] + 0.002); add(mm, 'porta:' + pt.id); });
    /* [350ª] monitor de fonte externa: o adaptador de mesa (tijolinho preto com o LED verde) fica atrás do pé, com o fio até a entrada DC */
    if (m.fonte === 'externa' && !wireframe) {
      const ad = caixa(T, mk, 0.105, 0.032, 0.048, 0x111214, { roughness: 0.6 }); ad.position.set(-0.06, 0.016, -0.17); add(ad, 'fonteExterna');
      const ledA = caixa(T, mk, 0.004, 0.002, 0.004, 0x1f7a3a, { emissive: 0x0a3a1a }); ledA.position.set(-0.02, 0.0325, -0.16); add(ledA, 'fonteExterna');
      const ac = S().portas(obj).find((q) => q.id === 'ac');
      if (ac) { const a0 = new T.Vector3(-0.06, 0.02, -0.146), a1 = new T.Vector3(ac.local[0], ac.local[1], ac.local[2] - 0.004), mid = new T.Vector3((a0.x + a1.x) / 2, 0.01, (a0.z + a1.z) / 2 - 0.03); const cv = new T.QuadraticBezierCurve3(a0, mid, a1); add(new T.Mesh(tuboCabo378(T, cv, 16, 0.0016, 6), mk(0x0d0d0d)), 'fonteExterna'); }
    }
    return finalizar(engine, obj, g, rt, { w: W, h: yC + H / 2, d: 0.2, y: g.position.y });
  }

  // ───────────────────────── notebook ─────────────────────────
  let _texTeclado = null;
  function texTeclado(T) {
    if (_texTeclado) return _texTeclado;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const c = cv.getContext('2d');
    c.fillStyle = '#1b1d21'; c.fillRect(0, 0, 512, 192);
    const lin = [14, 14, 13, 12, 11]; let y = 8;
    lin.forEach((n, li) => { const w = 496 / 15, x0 = 8 + li * 6; for (let i = 0; i < n; i++) { c.fillStyle = '#2c2f36'; c.fillRect(x0 + i * w, y, w - 4, 28); } y += 34; });
    c.fillStyle = '#2c2f36'; c.fillRect(150, y - 2, 200, 16);
    _texTeclado = new T.CanvasTexture(cv); _texTeclado.userData = { compartilhado: true };
    return _texTeclado;
  }
  function construirNotebook(engine, obj, perfil, baseY, wireframe, colWire) {
    const T = engine.THREE, mk = fabricaMat(T, wireframe, colWire);
    const g = new T.Group(); g.position.set(obj.x, baseY + (obj.semY0 ? 0 : (perfil.y0 || 0)), obj.y); g.rotation.y = objAnguloToRotY(obj.angulo);
    const rt = { tipo: 'notebook', obj, grupo: g, fans: [], leds: [], snaps: [], partes: [], tela: null };
    const add = (mm, parte) => { if (parte) mm.userData.pcParte = parte; g.add(mm); return mm; };
    const cor = perfil.color != null ? perfil.color : 0x3a3e44, W = 0.36, D = 0.25, Hb = 0.018;
    add(pos(caixa(T, mk, W, Hb, D, cor, { metalness: 0.55, roughness: 0.4 }), 0, Hb / 2, 0), 'carcaca');
    const tecl = new T.Mesh(new T.PlaneGeometry(0.3, 0.11), wireframe ? mk(0) : new T.MeshLambertMaterial({ map: texTeclado(T) })); tecl.rotation.x = -Math.PI / 2; tecl.position.set(0, Hb + 0.0005, -0.035); add(tecl, 'carcaca');
    add(pos(caixa(T, mk, 0.11, 0.001, 0.065, 0x2e3238), 0, Hb + 0.0005, 0.075), 'carcaca');
    const bt = caixa(T, mk, 0.012, 0.002, 0.006, 0x222222, { emissive: 0x000000 }); bt.position.set(0.15, Hb + 0.001, -0.105); bt.userData.pcLed = 'power'; add(bt, 'power');
    // tampa com a tela (aberta ~105°), dobradiça na traseira
    const tampa = new T.Group(); tampa.position.set(0, Hb, -D / 2 + 0.004); tampa.rotation.x = -0.26; g.add(tampa);
    const Ht = 0.235; const lid = caixa(T, mk, W, Ht, 0.006, cor, { metalness: 0.55 }); lid.position.set(0, Ht / 2, -0.003); lid.userData.pcParte = 'carcaca'; tampa.add(lid);
    const tela = telaDe(T, obj.id, 16 / 10);
    const plano = new T.Mesh(new T.PlaneGeometry(W - 0.025, Ht - 0.03), wireframe ? mk(0) : new T.MeshBasicMaterial({ map: tela.tex, toneMapped: false })); plano.position.set(0, Ht / 2 + 0.004, 0.0002); plano.userData.pcParte = 'tela'; tampa.add(plano);
    rt.tela = tela; rt.telaMesh = plano;
    S().portas(obj).forEach((pt) => { const mm = caixa(T, mk, 0.006, 0.006, pt.tipo === 'rj45' ? 0.016 : 0.012, pt.tipo === 'usb' ? 0x1d4ed8 : 0x111111); mm.position.set(pt.local[0] + (pt.normal[0] > 0 ? 0.002 : -0.002), pt.local[1], pt.local[2]); add(mm, 'porta:' + pt.id); });
    return finalizar(engine, obj, g, rt, { w: W, h: 0.24, d: D, y: g.position.y });
  }

  /** Registra o grupo na cena (pick/OBB/_pickMeshes) e o runtime do aparelho. */
  function finalizar(engine, obj, g, rt, dim) {
    engine._group.add(g);
    const rotY = g.rotation.y, centro = { x: obj.x, y: dim.y + dim.h / 2, z: obj.y };
    const pick = { id: obj.id, type: 'object', pos: centro, center: centro, radius: Math.max(dim.w, dim.d, dim.h) * 0.6, ref: obj, obb: { half: { x: dim.w / 2, y: dim.h / 2, z: dim.d / 2 }, rotY, shape: 'box', segments: 14 } };
    engine.pickables.push(pick);
    g.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); if (m.userData.pcLed) rt.leds.push(m); } });
    g.userData.pick = pick;
    if (rt.luz) { rt.luz.userData.ownerObjId = obj.id; }
    if (!engine._pcRuntime) engine._pcRuntime = new Map();
    engine._pcRuntime.set(obj.id, rt);
    rt.engine = engine;
    PCSim3D._aplicarVisual(rt, true);
    return rt;
  }

  // ───────────────────────── telas (CanvasTexture) ─────────────────────────
  const _telas = {};
  function telaDe(T, id, ar) {
    let t = _telas[id];
    const W = 1024, H = Math.round(1024 / ar);   // [166ª] 640 → 1024 px (tela mais nítida no 3D)
    if (!t || t.cv.height !== H) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; t = _telas[id] = { cv, ctx: cv.getContext('2d'), sig: '' }; }
    t.tex = new T.CanvasTexture(t.cv); t.sig = ''; // textura nova a cada construção (a antiga é descartada pela engine junto com a malha)
    if (T.SRGBColorSpace) t.tex.colorSpace = T.SRGBColorSpace;
    return t;
  }
  const MARCA = 'ÓRBITA';
  const SO = { win: { nome: 'Vitral OS', cor1: '#0b3d91', cor2: '#3aa0ff' }, unix: { nome: 'Raiz OS', cor1: '#2c001e', cor2: '#e95420' }, mac: { nome: 'Pomar OS', cor1: '#5b7cfa', cor2: '#f6a5c0' } };
  /** Desenha a tela conforme a fase do boot do PC que alimenta o vídeo. `info` = { modo:'off'|'semSinal'|'pc', pc, fase, so, t, entrada } */
  function pintarTela(t, info) {
    const c = t.ctx, W = t.cv.width, H = t.cv.height, k = H / 360;
    c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const txt = (s, x, y, tam, cor, al, fonte) => { c.font = Math.round(tam * k) + 'px ' + (fonte === 'mono' ? 'monospace' : 'system-ui, sans-serif'); c.fillStyle = cor; c.textAlign = al || 'left'; c.fillText(s, x, y); };
    if (info.modo === 'off') { c.restore(); return; }
    if (info.modo === 'semSinal') {
      const bw = W * 0.42, bh = H * 0.2, x = (W - bw) / 2 + Math.sin(info.t / 2400) * W * 0.12, y = (H - bh) / 2 + Math.cos(info.t / 3100) * H * 0.15;
      c.fillStyle = '#1b2a4a'; c.fillRect(x, y, bw, bh); c.strokeStyle = '#5c7bd9'; c.lineWidth = 2; c.strokeRect(x, y, bw, bh);
      txt('Sem Sinal', x + bw / 2, y + bh * 0.48, 26, '#fff', 'center'); txt(info.entrada || 'HDMI 1', x + bw / 2, y + bh * 0.8, 14, '#a8b8e8', 'center');
      c.restore(); return;
    }
    const pc = info.pc, f = info.fase, dt = info.dt || 0;
    if (window.BiosPC377 && BiosPC377.pintar3D(c, W, H, info)) { c.restore(); return; }   /* [377ª] testes, logotipo e BIOS: a mesma tela do "Acessar o PC" */
    if (f === 'post' || f === 'erroPost' || f === 'semDisco' || f === 'superaquecido') {
      const linhas = posLinhas(pc, info);
      const n = f === 'post' ? Math.min(linhas.length, Math.floor(dt / 260) + 1) : linhas.length;
      txt(MARCA + ' BIOS v2.14 — Copyright (C) 2026 ' + MARCA + ' Sistemas', 14 * k, 26 * k, 13, '#c8c8c8', 'left', 'mono');
      linhas.slice(0, n).forEach((l, i) => txt(l.t, 14 * k, (52 + i * 19) * k, 13, l.cor || '#d0d0d0', 'left', 'mono'));
      if (f === 'post') txt('Pressione DEL para configurar · F11 menu de boot', 14 * k, H - 16 * k, 12, '#8a8a8a', 'left', 'mono');
      c.restore(); return;
    }
    if (f === 'travado') {   // [154ª] o sistema travou (peça retirada com o PC ligado) — tela de erro genérica do sistema escolhido
      const so = info.so || 'win', cod = (info.rt && info.rt.motivo) || 'ERRO', txtE = (info.rt && info.rt.motivoTxt) || '';
      if (so === 'unix') { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); ['Kernel panic - not syncing: ' + cod, txtE, '---[ end Kernel panic ]---', 'Desligue e ligue o computador (ou aperte o RESET).'].forEach((l, i) => txt(l, 12 * k, (30 + i * 20) * k, 12, i === 0 ? '#ff5555' : '#d0d0d0', 'left', 'mono')); }
      else if (so === 'mac') { c.fillStyle = '#2b2b2b'; c.fillRect(0, 0, W, H); txt('⏻', W / 2, H * 0.35, 40, '#ddd', 'center'); txt('O computador foi reiniciado por causa de um problema.', W / 2, H * 0.55, 14, '#eee', 'center'); txt(cod + ' — ' + txtE, W / 2, H * 0.65, 10, '#aaa', 'center'); }
      else { c.fillStyle = '#0a4fb3'; c.fillRect(0, 0, W, H); txt(':(', 40 * k, 80 * k, 60, '#fff'); txt('O computador encontrou um problema e precisa ser reiniciado.', 40 * k, 140 * k, 15, '#fff'); txt('Código de parada: ' + cod, 40 * k, 175 * k, 12, '#dbe8ff'); txt(txtE, 40 * k, 196 * k, 11, '#dbe8ff'); }
      c.restore(); return;
    }
    if (f === 'logo') {
      const gr = c.createLinearGradient(W * 0.3, 0, W * 0.7, 0); gr.addColorStop(0, '#6ad1ff'); gr.addColorStop(1, '#a86bff');
      c.beginPath(); c.arc(W / 2, H * 0.42, 34 * k, 0, Math.PI * 2); c.strokeStyle = gr; c.lineWidth = 5 * k; c.stroke();
      c.beginPath(); c.ellipse(W / 2, H * 0.42, 56 * k, 16 * k, -0.35, 0, Math.PI * 2); c.lineWidth = 2 * k; c.stroke();
      txt(MARCA, W / 2, H * 0.66, 34, '#fff', 'center'); txt('marca fictícia do simulador', W / 2, H * 0.74, 11, '#777', 'center');
      for (let i = 0; i < 8; i++) { const a = info.t / 140 + i * Math.PI / 4; c.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.85 * ((i + 1) / 8)) + ')'; c.beginPath(); c.arc(W / 2 + Math.cos(a) * 14 * k, H * 0.86 + Math.sin(a) * 14 * k, 2.5 * k, 0, 7); c.fill(); }
      c.restore(); return;
    }
    if (f === 'menu') {
      c.fillStyle = '#10141c'; c.fillRect(0, 0, W, H);
      txt('Gerenciador de inicialização ' + MARCA, W / 2, 40 * k, 18, '#e5e7eb', 'center');
      const sis = window.PCSessao && info.pc ? PCSessao.instalados(info.pc) : null, ops = sis ? sis.map((x) => x.base) : ['win', 'unix', 'mac'], nm = (so) => (window.PCSessao && info.pc ? PCSessao.nomeSO(info.pc, so) : SO[so].nome), r0 = info.rt || (window.PCSim && info.pc ? PCSim.rt[info.pc.id] : null) || {}, sel = r0._sel || info.so || ops[0] || 'win';   // [166ª] nomes trocados pelo usuário e só os sistemas instalados
      ops.forEach((so, i) => { const y = (100 + i * 54) * k, on = so === sel; c.fillStyle = on ? '#2563eb' : '#1f2937'; c.fillRect(W * 0.2, y - 30 * k, W * 0.6, 42 * k); txt(nm(so), W * 0.24, y - 4 * k, 17, '#fff'); txt(so === 'win' ? 'área de trabalho com barra de tarefas embaixo' : so === 'unix' ? 'barra superior e terminal' : 'barra de menus em cima e dock embaixo', W * 0.24, y + 10 * k, 10, on ? '#dbeafe' : '#9ca3af'); });
      const rest = Math.max(0, Math.ceil(((info.durMenu || 5000) - dt) / 1000));
      if (!ops.length) txt('Nenhum sistema operacional instalado.', W / 2, 110 * k, 16, '#fca5a5', 'center'); else txt((r0.menuPausado ? 'Escolha o sistema' : 'Iniciando ' + nm(sel) + ' em ' + rest + ' s') + ' — "Acessar o PC" para escolher ou gerenciar', W / 2, H - 22 * k, 11, '#9ca3af', 'center');
      c.restore(); return;
    }
    const so = SO[info.so] ? info.so : 'win';
    if (f === 'carregando') {
      c.fillStyle = so === 'win' ? '#0b1730' : so === 'unix' ? '#1d0a17' : '#000'; c.fillRect(0, 0, W, H);
      txt(window.PCSessao && info.pc ? PCSessao.nomeSO(info.pc, so) : SO[so].nome, W / 2, H * 0.45, 28, '#fff', 'center');
      const pr = Math.min(1, dt / 2200); c.fillStyle = '#333'; c.fillRect(W * 0.35, H * 0.6, W * 0.3, 5 * k); c.fillStyle = SO[so].cor2; c.fillRect(W * 0.35, H * 0.6, W * 0.3 * pr, 5 * k);
      c.restore(); return;
    }
    // [166ª] área de trabalho: FOTO da tela viva do sistema daquele PC (a mesma do "Acessar o PC"); sem foto ainda, o resumo antigo
    if (info.foto) { c.drawImage(info.foto, 0, 0, W, H); c.restore(); return; }
    // área de trabalho (resumo em textura; a interação completa abre o sistema na própria tela — 153ª rodada)
    const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, SO[so].cor1); gr.addColorStop(1, SO[so].cor2); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const hora = new Date(), hh = String(hora.getHours()).padStart(2, '0') + ':' + String(hora.getMinutes()).padStart(2, '0');
    const icones = ['Computador', 'Terminal', 'Rede', 'App Central', 'Lixeira'];
    if (so === 'win') {
      icones.forEach((n, i) => { c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(18 * k, (16 + i * 56) * k, 26 * k, 26 * k); txt(n, 31 * k, (56 + i * 56) * k, 9, '#fff', 'center'); });
      c.fillStyle = 'rgba(20,24,32,0.85)'; c.fillRect(0, H - 30 * k, W, 30 * k);
      [-2, -1, 0, 1, 2].forEach((i) => { c.fillStyle = i === -2 ? '#3aa0ff' : '#9aa4b2'; c.fillRect(W / 2 + i * 26 * k - 8 * k, H - 23 * k, 16 * k, 16 * k); });
      txt(hh, W - 12 * k, H - 11 * k, 11, '#fff', 'right');
    } else if (so === 'unix') {
      c.fillStyle = 'rgba(0,0,0,0.85)'; c.fillRect(0, 0, W, 20 * k); txt('Atividades', 10 * k, 14 * k, 10, '#fff'); txt(hh, W / 2, 14 * k, 10, '#fff', 'center');
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, 20 * k, 40 * k, H - 20 * k);
      icones.forEach((n, i) => { c.fillStyle = ['#e95420', '#333', '#2f7fd1', '#7c3aed', '#555'][i]; c.fillRect(8 * k, (30 + i * 40) * k, 24 * k, 24 * k); });
      c.fillStyle = 'rgba(30,30,30,0.92)'; c.fillRect(W * 0.3, H * 0.28, W * 0.45, H * 0.4); txt('usuario@' + ((info.hostname) || 'pc') + ':~$ _', W * 0.32, H * 0.36, 11, '#7fff7f', 'left', 'mono');
    } else {
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, 0, W, 18 * k); txt('◉  Arquivo  Editar  Visualizar  Janela  Ajuda', 10 * k, 13 * k, 10, '#111'); txt(hh, W - 10 * k, 13 * k, 10, '#111', 'right');
      const dw = 240 * k; c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect((W - dw) / 2, H - 40 * k, dw, 34 * k);
      icones.forEach((n, i) => { c.fillStyle = ['#60a5fa', '#111', '#34d399', '#f59e0b', '#9ca3af'][i]; c.fillRect((W - dw) / 2 + (14 + i * 46) * k, H - 35 * k, 24 * k, 24 * k); });
    }
    c.restore();
  }
  function posLinhas(pc, info) {
    const cat = C(), out = [];
    if (!pc) return out;
    if (S().classeDe(pc.tipo) === 'notebook') { out.push({ t: 'Notebook — firmware UEFI ' + MARCA }); out.push({ t: 'Memória: 16384 MB OK' }); return out; }
    const p = S().dadosPC(pc).pecas, cpu = cat.get('cpu', p.cpu), mb = cat.get('placaMae', p.placaMae), gpu = cat.get('gpu', p.gpu);
    out.push({ t: 'Placa-mãe: ' + (mb ? mb.chipset + ' ' + mb.socket + ' (' + mb.formato + ')' : '???') });
    out.push({ t: 'CPU: ' + (cpu ? cpu.rotulo : 'NÃO DETECTADA'), cor: cpu ? null : '#ff5555' });
    const rams = p.ram.filter(Boolean).map((k) => cat.get('ram', k)), tot = rams.reduce((a, r) => a + r.gb, 0);
    out.push({ t: 'Memória: ' + tot * 1024 + ' MB ' + (rams[0] ? rams[0].tipo + ' ' + Math.min(...rams.map((r) => r.mts)) + ' MT/s' : '') + (rams.length ? '  OK' : '  ERRO'), cor: rams.length ? null : '#ff5555' });
    out.push({ t: 'Vídeo: ' + (gpu ? gpu.rotulo + ' (' + gpu.vram + ' GB)' : cpu && cpu.igpu ? cpu.igpu + ' (integrado)' : 'nenhum') });
    p.m2.concat(p.sata).forEach((k, i) => { if (k) out.push({ t: 'Disco ' + (i + 1) + ': ' + cat.get('armaz', k).rotulo }); });
    out.push({ t: 'Ventoinhas: CPU_FAN ' + (p.cooler ? '1450 RPM' : '0 RPM  ← ATENÇÃO'), cor: p.cooler ? null : '#ffb300' });
    if (info.fase === 'erroPost') (info.motivos || []).slice(0, 4).forEach((m) => out.push({ t: 'ERRO: ' + m, cor: '#ff5555' }));
    if (info.fase === 'superaquecido') out.push({ t: 'CPU Over Temperature Error! Desligando para proteger o processador...', cor: '#ff5555' });
    if (info.fase === 'semDisco') { out.push({ t: 'Nenhum dispositivo de inicialização encontrado.', cor: '#ffb300' }); out.push({ t: 'Instale um SSD/HD com sistema e reinicie.', cor: '#ffb300' }); }
    return out;
  }

  // ───────────────────────── cabos externos (tubos que deitam na mesa) ─────────────────────────
  const _rc = { ray: null };
  function superficieAbaixo(engine, x, z, yTopo, yChao, ignorar) {
    const T = engine.THREE; if (!_rc.ray) _rc.ray = new T.Raycaster();
    const rc = _rc.ray; rc.set(new T.Vector3(x, yTopo, z), new T.Vector3(0, -1, 0)); rc.near = 0; rc.far = yTopo - yChao + 0.001;
    const alvo = candidatos(engine, x, z).filter((m) => m.visible !== false && !ignorar.has(m) && m.userData && !m.userData.pcCabo);   /* [213ª] grade espacial */
    const hits = rc.intersectObjects(alvo, false);
    for (const h of hits) { if (h.face && h.face.normal) { const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.y < 0.3) continue; } return h.point.y; }
    return yChao;
  }
  /** [213ª] Grade espacial (2 m) das malhas clicáveis com o centro/raio no mundo — antes cada amostra do cabo (≈ 90 por cabo) testava
   *  TODAS as malhas (no arranha-céu, ~5 mil malhas × 487 cabos ≈ 30 s no 1º quadro). Vale por 400 ms ou até mudar o nº de malhas. */
  function candidatos(engine, x, z) {
    const L = engine._pickMeshes || []; let G = _rc.grade;
    if (!G || G.eng !== engine || G.lista !== L) G = _rc.grade = { eng: engine, lista: L, n: 0, cel: new Map(), vistos: new WeakSet(), T: 2, grandes: [] };
    if (G.n !== L.length) {   /* incremental: só as malhas novas entram (as removidas saem na consulta, por m.parent) */
      const T = G.T; L.forEach((m) => {
        if (G.vistos.has(m)) return; G.vistos.add(m); const g = m.geometry; if (!g) return; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere; if (!bs) return;
        m.updateWorldMatrix(true, false); const c = bs.center.clone().applyMatrix4(m.matrixWorld), r = bs.radius * Math.max(m.matrixWorld.getMaxScaleOnAxis ? m.matrixWorld.getMaxScaleOnAxis() : 1, 1) + 0.05;
        /* [v1249] malha GRANDE (chão de 900 m ou mais, que cresce com o mapa; terreno; ponte de km): antes entrava em TODAS as células de 2 m que
           cobre — um chão de 2 km vira ~1 milhão de células, cada uma com sua lista, e com cabos de PC no mapa o navegador esgotava a memória e
           travava. Agora ela fica numa lista à parte, testada em toda consulta (são poucas). */
        if (r > 24 || !isFinite(r)) { if (isFinite(r)) G.grandes.push({ m, x: c.x, z: c.z, r }); return; }
        for (let i = Math.floor((c.x - r) / T); i <= Math.floor((c.x + r) / T); i++) for (let j = Math.floor((c.z - r) / T); j <= Math.floor((c.z + r) / T); j++) { const k = i + ',' + j; if (!G.cel.has(k)) G.cel.set(k, []); G.cel.get(k).push({ m, x: c.x, z: c.z, r }); }
      });
      G.n = L.length;
    }
    const perto = (e) => e.m.parent && Math.abs(e.x - x) < e.r && Math.abs(e.z - z) < e.r;
    const L1 = (G.cel.get(Math.floor(x / G.T) + ',' + Math.floor(z / G.T)) || []).filter(perto).map((e) => e.m);
    if (G.grandes.length) { if (G.grandes.some((e) => !e.m.parent)) G.grandes = G.grandes.filter((e) => e.m.parent); G.grandes.forEach((e) => { if (perto(e)) L1.push(e.m); }); }
    return L1;
  }
  function perto(m, x, z) {
    const g = m.geometry; if (!g) return false; if (!g.boundingSphere) g.computeBoundingSphere();
    const bs = g.boundingSphere; if (!bs) return false;
    const c = bs.center.clone().applyMatrix4(m.matrixWorld), r = bs.radius * Math.max(m.matrixWorld.getMaxScaleOnAxis ? m.matrixWorld.getMaxScaleOnAxis() : 1, 1);
    return Math.abs(c.x - x) < r + 0.05 && Math.abs(c.z - z) < r + 0.05;
  }
  /** Superfície (y) e malha logo abaixo de (x, z), procurando de yTopo para baixo. */
  function superficieHit(engine, x, z, yTopo, yChao, ignorar) {
    const T = engine.THREE; if (!_rc.ray) _rc.ray = new T.Raycaster();
    const rc = _rc.ray; rc.set(new T.Vector3(x, yTopo, z), new T.Vector3(0, -1, 0)); rc.near = 0; rc.far = Math.max(0.001, yTopo - yChao + 0.001);
    const alvo = candidatos(engine, x, z).filter((m) => m.visible !== false && !ignorar.has(m) && m.userData && !m.userData.pcCabo);   /* [213ª] grade espacial */
    const hits = rc.intersectObjects(alvo, false);
    for (const h of hits) { if (h.face && h.face.normal) { const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.y < 0.3) continue; } return { y: h.point.y, m: h.object }; }
    return { y: yChao, m: null };
  }
  /** Trajeto do cabo: sai da porta pela normal, deita nas superfícies (raycast -Y por ponto) e chega na outra porta.
   *  [159ª] pedido: "No posicionamento dos cabos, eles não devem entrar na superfície da mesa, mas sim costear a lateral." Agora:
   *   - onde a superfície muda de altura (borda da mesa), a borda é achada por bisseção e o cabo DESCE/SOBE na vertical rente à lateral,
   *     do lado de fora (raio + 8 mm), em vez de cortar o tampo na diagonal;
   *   - ponta que fica DEBAIXO de uma superfície (ex.: tomada a 30 cm atrás/abaixo da mesa) sai pelo chão até a borda mais próxima dessa
   *     superfície e só então sobe pela lateral;
   *   - trechos retos com cantos arredondados (sem "barriga" de spline atravessando o tampo). */
  /* [366ª] "os cabos não devem atravessar os aparelhos (o HDMI do monitor girado 90° passava por baixo da tela para trás) nem flutuar":
     os aparelhos do simulador (gabinete, monitor, impressora, notebook, rede) viram OBSTÁCULOS no plano (o retângulo do objeto + folga); o
     trecho no tampo contorna esses retângulos pelo caminho mais curto entre os cantos (grafo de visibilidade, Dijkstra) — antes era uma reta
     com ondulação, que passava por baixo da tela/por dentro do gabinete e, quando o raio descia em cima do aparelho, subia nele (flutuava). */
  function retDe366(o, folga) {
    const ang = +o.angulo || 0, c = Math.cos(ang), s = Math.sin(ang), hw = Math.max(0.01, (+o.largura || 0.2) / 2 + folga), hd = Math.max(0.01, (+o.profundidade || 0.2) / 2 + folga);
    /* referencial do mapa: x = obj.x, z = obj.y; eixo local "largura" gira com o ângulo (mesmo giro usado nos cantos do 2D) */
    return { cx: +o.x || 0, cz: +o.y || 0, c, s, hw, hd, id: o.id };
  }
  const locR366 = (R, x, z) => { const dx = x - R.cx, dz = z - R.cz; return { u: dx * R.c + dz * R.s, v: -dx * R.s + dz * R.c }; };
  const dentroR366 = (R, x, z, e) => { const q = locR366(R, x, z); return Math.abs(q.u) < R.hw - (e || 0) && Math.abs(q.v) < R.hd - (e || 0); };
  /* [379ª] defeito conhecido da 378ª: "tampa solta do mini PC atravessada por cabo". A tampa (ou o painel da frente) deixada na mesa não contava como
     obstáculo, e o cabo não era refeito quando ela saía ou voltava. Agora o cabo contorna as que estão no mesmo apoio de uma das pontas. */
  const soltas379 = (map) => (map.objects || []).filter((o) => (o.tipo === 'pc-tampa-lateral' || o.tipo === 'pc-painel-frontal') && o.visibility !== false);
  const base379 = (map, o) => ((map && map.alturaPiso) || 2.8) * (o.piso || 0) + (+o.elevacao || 0);
  const perto379 = (map, L, A, B) => (L.length ? L.filter((o) => { const y = base379(map, o), r = Math.hypot(A.x - B.x, A.z - B.z) / 2 + 0.6; return Math.min(Math.abs(A.y - y), Math.abs(B.y - y)) < 0.45 && Math.hypot(o.x - (A.x + B.x) / 2, o.y - (A.z + B.z) / 2) < r; }) : L);
  function cortaR366(R, x0, z0, x1, z1) {   /* o segmento passa pelo INTERIOR do retângulo? (Liang–Barsky, com 2 mm de tolerância) */
    const a = locR366(R, x0, z0), b = locR366(R, x1, z1), du = b.u - a.u, dv = b.v - a.v, hw = R.hw - 0.002, hd = R.hd - 0.002; let t0 = 0, t1 = 1;
    const cl = (p, q) => { if (Math.abs(p) < 1e-12) return q > 0; const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
    return cl(-du, a.u + hw) && cl(du, hw - a.u) && cl(-dv, a.v + hd) && cl(dv, hd - a.v) && t1 - t0 > 1e-4;
  }
  function foraR366(R, p) {   /* ponta dentro do retângulo do aparelho (porta atrás da tela, sobre a base): sai pelo lado mais perto */
    const q = locR366(R, p.x, p.z), du = R.hw - Math.abs(q.u), dv = R.hd - Math.abs(q.v); let u = q.u, v = q.v;
    if (du < dv) u = Math.sign(q.u || 1) * (R.hw + 0.006); else v = Math.sign(q.v || 1) * (R.hd + 0.006);
    return { x: R.cx + u * R.c - v * R.s, z: R.cz + u * R.s + v * R.c };
  }
  function desvio366(S0, E0, obst) {
    if (!obst || !obst.length) return null;
    let S = { x: S0.x, z: S0.z }, E = { x: E0.x, z: E0.z }; const pre = [], pos = [];
    obst.forEach((R) => { if (dentroR366(R, S.x, S.z, 0.001)) { pre.push({ x: S.x, z: S.z }); S = foraR366(R, S); } if (dentroR366(R, E.x, E.z, 0.001)) { pos.unshift({ x: E.x, z: E.z }); E = foraR366(R, E); } });
    const rel = obst.filter((R) => !dentroR366(R, S.x, S.z, 0.001) && !dentroR366(R, E.x, E.z, 0.001));
    if (!rel.some((R) => cortaR366(R, S.x, S.z, E.x, E.z))) return pre.length || pos.length ? pre.concat([S, E], pos) : null;
    const nos = [{ x: S.x, z: S.z }, { x: E.x, z: E.z }];
    rel.forEach((R) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([a, b]) => { const u = a * (R.hw + 0.004), v = b * (R.hd + 0.004); const x = R.cx + u * R.c - v * R.s, z = R.cz + u * R.s + v * R.c; if (!rel.some((Q) => dentroR366(Q, x, z))) nos.push({ x, z }); }));
    const livre = (p, q) => !rel.some((R) => cortaR366(R, p.x, p.z, q.x, q.z)), N = nos.length, dist = new Array(N).fill(Infinity), ant = new Array(N).fill(-1), feito = new Array(N).fill(false); dist[0] = 0;
    for (let it = 0; it < N; it++) { let u = -1; for (let i = 0; i < N; i++) if (!feito[i] && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0 || dist[u] === Infinity) break; feito[u] = true; if (u === 1) break;
      for (let v = 0; v < N; v++) { if (feito[v] || v === u) continue; const d = Math.hypot(nos[u].x - nos[v].x, nos[u].z - nos[v].z); if (dist[u] + d < dist[v] && livre(nos[u], nos[v])) { dist[v] = dist[u] + d; ant[v] = u; } } }
    if (ant[1] < 0) return pre.length || pos.length ? pre.concat([S, E], pos) : null; const cam = []; for (let i = 1; i >= 0; i = ant[i]) { cam.unshift(nos[i]); if (i === 0) break; }
    const tudo = pre.concat(cam, pos); return tudo.length > 2 ? tudo : null;
  }
  function trajeto(engine, map, A, B, raio, ignorar, obst) {
    const T = engine.THREE, V = T.Vector3, alt = (map && map.alturaPiso) || 2.8;
    const a1 = new V(A.x + A.nx * 0.04, A.y + A.ny * 0.04 - 0.01, A.z + A.nz * 0.04), b1 = new V(B.x + B.nx * 0.04, B.y + B.ny * 0.04 - 0.01, B.z + B.nz * 0.04);
    const chao = Math.floor(Math.min(A.y, B.y) / alt + 1e-6) * alt, topo = Math.max(A.y, B.y) + 0.05, off = raio + 0.008;
    const sup = (x, z, yT) => superficieHit(engine, x, z, yT == null ? topo : yT, chao, ignorar);
    const saida = (p) => {
      const h = sup(p.x, p.z); if (!h.m || p.y >= h.y - 0.03) return null;
      const bb = new T.Box3().setFromObject(h.m), dl = p.x - bb.min.x, dr = bb.max.x - p.x, db = p.z - bb.min.z, df = bb.max.z - p.z, mn = Math.min(dl, dr, db, df);
      let ex = p.x, ez = p.z; if (mn === dl) ex = bb.min.x - off; else if (mn === dr) ex = bb.max.x + off; else if (mn === db) ez = bb.min.z - off; else ez = bb.max.z + off;
      return [new V(p.x, sup(p.x, p.z, p.y).y + raio, p.z), new V(ex, sup(ex, ez, p.y).y + raio, ez)];
    };
    const sa = saida(a1), sb = saida(b1), S = sa ? sa[1] : a1, E = sb ? sb[1] : b1;
    const pts = [new V(A.x, A.y, A.z), a1].concat(sa || []);
    // [165ª] pedido: "não é obrigatório os cabos descerem pelo canto da mesa, apenas não devem entrar na superfície dela. Não precisa ser reto
    //   também, pode ser como um cabo solto em cima de uma mesa". Agora o cabo:
    //   - serpenteia de leve no plano (folga natural, amplitude ≤ 7 cm, fase pelo próprio cabo → cada cabo tem o seu jeito, e não muda a cada quadro);
    //   - deita em TODA superfície que estiver por baixo (raycast −Y a cada ~4 cm, + raio) — nunca atravessa o tampo;
    //   - na borda, CAI por cima dela em curva (sai alguns centímetros para fora e pousa mais à frente no chão), como um cabo largado, em vez de
    //     descer colado na lateral; subindo, faz o caminho inverso.
    const dx = E.x - S.x, dz = E.z - S.z; let Lxz = Math.hypot(dx, dz) || 1e-6;
    const poli = desvio366(S, E, obst); let poliL = null; if (poli) { poliL = [0]; for (let i = 1; i < poli.length; i++) poliL.push(poliL[i - 1] + Math.hypot(poli[i].x - poli[i - 1].x, poli[i].z - poli[i - 1].z)); Lxz = poliL[poliL.length - 1] || Lxz; }
    const n = Math.max(3, Math.min(120, Math.round(Lxz / 0.04)));
    let sem = 0; [A.x, A.z, B.x, B.z].forEach((v, i) => { sem = (sem * 31 + Math.round(v * 1000) * (i + 7)) >>> 0; });
    const fase = (sem % 628) / 100, ondas = Math.max(1, Math.min(3, Math.round(Lxz / 0.7))), amp = Math.min(0.07, Lxz * 0.09) * (sem % 2 ? 1 : -1);
    const px = -dz / Lxz, pz = dx / Lxz;   // perpendicular no plano
    const xz = (t) => {
      if (poli) { const d = t * Lxz; let i = 1; while (i < poliL.length - 1 && poliL[i] < d) i++; const a = poli[i - 1], b = poli[i], L = (poliL[i] - poliL[i - 1]) || 1e-9, f = Math.max(0, Math.min(1, (d - poliL[i - 1]) / L)); return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }; }   /* [366ª] contorna os aparelhos */
      const o = amp * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * ondas * t * 0.5 + fase * 0.3 + Math.PI * 0.5 * (ondas % 2)); return { x: S.x + dx * t + px * o, z: S.z + dz * t + pz * o }; };
    const amostra = (t) => { const q = xz(t); return { t, x: q.x, z: q.z, y: sup(q.x, q.z).y + raio }; };
    let ant = amostra(0), pular = null;
    for (let i = 1; i <= n; i++) {
      const cur = amostra(i / n);
      if (pular) { const d = (cur.x - pular.x) * pular.ux + (cur.z - pular.z) * pular.uz; if (d < pular.L) { ant = cur; continue; } pular = null; }
      if (Math.abs(cur.y - ant.y) > 0.03) {   // borda: bisseção do ponto onde a altura muda
        let lo = ant.t, hi = cur.t; for (let k = 0; k < 10; k++) { const mid = (lo + hi) / 2, ym = amostra(mid).y; if (Math.abs(ym - ant.y) < 0.015) lo = mid; else hi = mid; }
        const e0 = xz(lo), e1 = xz(hi), bx = (e0.x + e1.x) / 2, bz = (e0.z + e1.z) / 2; let ux = cur.x - ant.x, uz = cur.z - ant.z; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
        const alto = Math.max(ant.y, cur.y), baixo = Math.min(ant.y, cur.y), queda = alto - baixo, alcance = Math.min(0.22, 0.05 + queda * 0.18);
        const curva = [];   // pontos da "barriga" do cabo pendurado: sai um pouco para fora da borda e desce em arco
        for (let j = 0; j <= 5; j++) { const t = j / 5, d = off + 0.004 + alcance * Math.pow(t, 0.55), y = alto - queda * Math.pow(t, 1.7); curva.push([d, j === 5 ? baixo : y]); }
        if (cur.y < ant.y) {   // descendo: borda → curva para fora → pousa adiante
          pts.push(new V(bx - ux * 0.012, alto, bz - uz * 0.012));
          curva.forEach(([d, y], j) => { const q = new V(bx + ux * d, y, bz + uz * d); if (j === 5) q.y = sup(q.x, q.z, alto - 0.01).y + raio; pts.push(q); });
          pular = { x: bx, z: bz, ux, uz, L: off + 0.004 + alcance + 0.02 };
          ant = cur; continue;
        } else {               // subindo: tira os pontos que já estavam na faixa da curva e faz o caminho inverso
          const lim = off + 0.004 + alcance + 0.01; while (pts.length > 2) { const q = pts[pts.length - 1], d = (q.x - bx) * ux + (q.z - bz) * uz; if (d > -lim && q.y < alto - 0.02) pts.pop(); else break; }
          curva.slice().reverse().forEach(([d, y], j) => { const q = new V(bx - ux * d, y, bz - uz * d); if (j === 0) q.y = sup(q.x, q.z, alto - 0.01).y + raio; pts.push(q); });
          pts.push(new V(bx + ux * 0.012, alto, bz + uz * 0.012));
        }
      }
      pts.push(new V(cur.x, cur.y, cur.z)); ant = cur;
    }
    if (sb) pts.push(sb[1], sb[0]);
    pts.push(b1, new V(B.x, B.y, B.z));
    // tira pontos repetidos/colados (< 3 mm) e pontos colineares no meio dos trechos retos
    const lim = []; pts.forEach((q) => { if (!lim.length || lim[lim.length - 1].distanceTo(q) > 0.003) lim.push(q); });
    return lim;
  }

  // ───────────────────────── [167ª] frentes "escovada" (casa) e "OEM" (marcas), tampa lateral de chapa ─────────────────────────
  let _texEscovado = null;
  function texEscovado(T) {   // alumínio/chapa escovada: riscos horizontais finos (multiplica a cor da chapa)
    if (_texEscovado) return _texEscovado;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d');
    c.fillStyle = '#d9d9d9'; c.fillRect(0, 0, 256, 256); let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 900; i++) { const y = rnd() * 256, v = 175 + Math.floor(rnd() * 80); c.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; c.globalAlpha = 0.5; c.lineWidth = 0.6 + rnd(); const x = rnd() * 256, w = 40 + rnd() * 200; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); }
    _texEscovado = new T.CanvasTexture(cv); _texEscovado.wrapS = _texEscovado.wrapT = T.RepeatWrapping; _texEscovado.repeat.set(1, 2); _texEscovado.userData = { compartilhado: true };
    return _texEscovado;
  }
  function frenteEscovada(T, mk, add, gab, lay, chapa, rt, p) {
    const { L, A, P } = lay, z = P / 2, clara = (c, k) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, f = (x) => Math.min(255, Math.round(x * k)); return (f(r) << 16) | (f(g) << 8) | f(b); };
    const lum = ((chapa >> 16) & 255) + ((chapa >> 8) & 255) + (chapa & 255), corF = gab.estilo === 'escovado' ? clara(chapa, lum < 150 ? 2.1 : 1.06) : clara(chapa, 0.9);   // escovado escuro: um pouco mais claro que a chapa, para o risco aparecer
    add(pos(caixa(T, mk, L, A, 0.006, corF, gab.estilo === 'escovado' ? { map: texEscovado(T), metalness: 0.12, roughness: 0.5 } : { roughness: 0.7 }), 0, A / 2, z - 0.003), 'frente');
    // tampas das baias de 5,25" (e gaveta de DVD)
    /* [273ª] a unidade óptica agora é PEÇA (js/pc/pc-optico.js): com o drive na baia, a frente dele (bezel, gaveta, ⏏) é do próprio drive;
       sem o drive, fica a tampa plástica da baia */
    for (let i = 0; i < (gab.baias525 || 0); i++) {
      if (p && (p.optico || [])[i]) continue;
      const y = A - 0.014 - i * 0.043 - 0.0205; add(pos(caixa(T, mk, L - 0.03, 0.041, 0.004, clara(corF, 0.8), { metalness: 0.1, roughness: 0.6 }), 0, y, z + 0.002), 'frente');
    }
    // faixa colorida (vermelha nas fotos) logo abaixo da linha de botões, com "POWER" gravado
    if (gab.faixa != null) {
      const yF = lay.yFrente - 0.02; add(pos(caixa(T, mk, L - 0.004, 0.006, 0.002, gab.faixa, { metalness: 0.3, roughness: 0.5 }), 0, yF, z + 0.001), 'frente');
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32; const c = cv.getContext('2d'); c.fillStyle = '#c9cbcf'; c.font = 'bold 20px Arial,sans-serif'; c.textAlign = 'center'; c.fillText('POWER', 64, 23);
      const tx = new T.CanvasTexture(cv), et = new T.Mesh(new T.PlaneGeometry(0.03, 0.0075), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); et.position.set(L / 2 - 0.028, yF - 0.009, z + 0.0012); add(et, 'frente');
    }
    if (gab.faixaLed) { const f = caixa(T, mk, 0.004, A * 0.7, 0.002, 0x222222, { emissive: 0x000000 }); f.position.set(-L / 2 + 0.012, A * 0.45, z + 0.001); f.userData.pcLed = 'rgb'; add(f, 'frente'); }
    // OEM: faixa perfurada (entrada de ar) conforme a marca
    if (gab.estilo === 'oem') {
      const tm = texMalha(T), m = (w, h, x, y) => add(pos(caixa(T, mk, w, h, 0.002, 0x8a8c90, { map: tm }), x, y, z + 0.0005), 'frente');
      if (gab.ventFrente === 'faixa') m(L * 0.5, A * 0.62, 0, A * 0.38);
      else if (gab.ventFrente === 'baixo') m(L - 0.03, A * 0.3, 0, A * 0.2);
      else if (gab.ventFrente === 'lados') { m(0.012, A * 0.8, -L / 2 + 0.012, A * 0.45); m(0.012, A * 0.8, L / 2 - 0.012, A * 0.45); }
      add(pos(caixa(T, mk, L * 0.36, 0.006, 0.001, clara(corF, 1.8)), -L * 0.12, A - 0.045, z + 0.0006), 'frente');   // plaqueta do modelo (sem logotipo)
    }
  }
  /** Lateral de chapa (abre/fecha como a de vidro) com o rebaixo prensado e a grade colmeia sobre o cooler do processador (como nas fotos). */
  function tampaLateral(T, mk, add, gab, lay, chapa) {
    const { L, A, P } = lay, x = -L / 2 + 0.0015;
    add(pos(caixa(T, mk, 0.003, A - 0.006, P - 0.006, chapa, { metalness: 0.45, roughness: 0.55 }), x, A / 2, 0), 'tampa');
    add(pos(caixa(T, mk, 0.0015, A * 0.78, P * 0.8, chapa, { metalness: 0.45, roughness: 0.5 }), x - 0.002, A * 0.5, 0.004), 'tampa');   // rebaixo prensado
    if (gab.grelhaLateral === 'ret') { add(pos(caixa(T, mk, 0.0015, A * 0.4, P * 0.27, 0xffffff, { map: texFuros(T, A * 0.4, P * 0.27) }), x - 0.0032, A * 0.33, -P / 2 + P * 0.45), 'tampa'); return; }   /* [263ª] grade retangular de furos redondos sobre as placas de expansão (fotos) */
    const s = lay.B(lay.sock.u, lay.sock.v, 0); add(pos(caixa(T, mk, 0.0015, 0.09, 0.09, 0xffffff, { map: texMalha(T) }), x - 0.0032, s[1], s[2]), 'tampa');
  }

  /** [263ª] chapa preta perfurada com furos redondos em quincôncio (furo Ø 4 mm, passo 6 mm), escala certa para o tamanho w × h (m) */
  const _texFuros = {};
  function texFuros(T, w, h) {
    const k = w.toFixed(3) + 'x' + h.toFixed(3); if (_texFuros[k]) return _texFuros[k];
    const pxm = 1200, cw = Math.max(16, Math.round(h * pxm)), ch = Math.max(16, Math.round(w * pxm)), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
    c.fillStyle = '#18191c'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#020203'; const pa = 0.006 * pxm, r = 0.002 * pxm;
    for (let j = 0, y = pa / 2; y < ch - r; y += pa * 0.866, j++) for (let x = pa / 2 + (j % 2) * pa / 2; x < cw - r; x += pa) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    const t = new T.CanvasTexture(cv); t.userData = { compartilhado: true }; _texFuros[k] = t; return t;
  }
  // ───────────────────────── [154ª] frente em malha (textura perfurada compartilhada) ─────────────────────────
  let _texMalha = null;
  function texMalha(T) {
    if (_texMalha) return _texMalha;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const c = cv.getContext('2d');
    c.fillStyle = '#1b1d21'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#050506';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { c.beginPath(); c.arc(x * 8 + (y % 2 ? 4 : 0), y * 8 + 4, 2.6, 0, 7); c.fill(); }
    _texMalha = new T.CanvasTexture(cv); _texMalha.wrapS = _texMalha.wrapT = T.RepeatWrapping; _texMalha.repeat.set(5, 10); _texMalha.userData = { compartilhado: true };
    return _texMalha;
  }

  // ───────────────────────── [154ª] terminais (plugues) nas pontas dos cabos ─────────────────────────
  /** Plugue do conector `tipo`, com o eixo em +z (a ponta que entra na porta fica em z=0; o corpo vai para +z, para fora da porta).
   *  `ladoTomada` = ponta do cabo de força que vai na tomada (plugue NBR 14136 hexagonal); a outra ponta é o conector IEC C13 da fonte/monitor. */
  const PLUGUE = { dvi: [0.04, 0.016, 0.03, 0xe8e8e2, 0.037, 0.0095], paralela: [0.056, 0.017, 0.032, 0x5a5f66, 0.052, 0.0095],   /* [281ª] DVI (com 2 parafusos) e paralela DB-25 */
    ac: [0.03, 0.022, 0.034, 0x161616], hdmi: [0.021, 0.009, 0.024, 0x1b1b1b, 0.014, 0.0045], dp: [0.022, 0.01, 0.026, 0x1b1b1b, 0.016, 0.005], vga: [0.034, 0.014, 0.026, 0x23408a, 0.03, 0.008], usbc: [0.012, 0.007, 0.022, 0xd8d8d8, 0.0084, 0.0026], usb: [0.016, 0.0085, 0.026, 0x141414, 0.012, 0.0045], dcmini: [0.0135, 0.009, 0.026, 0x141414, 0.0104, 0.0042] /* [378ª] ponta retangular amarela da fonte do mini PC */, p2: [0.0075, 0.0075, 0.024, 0x2e7d32, 0.0035, 0.0035], rj45: [0.013, 0.015, 0.026, 0x2f7fd1, 0.0118, 0.0145] };
  function plugue(T, tipo, ladoTomada) {
    if (window.PCPlugues && !ladoTomada) { const gd = PCPlugues.criar(T, tipo); if (gd) return gd; }   /* [296ª] plugues detalhados (VGA, DVI, PS/2, USB-B) — js/pc/pc-plugues-detalhados.js */
    const g = new T.Group(), [w, h, comp, cor, mw, mh] = PLUGUE[tipo] || PLUGUE.usb, mat = (c, ex) => new T.MeshLambertMaterial(Object.assign({ color: c }, ex || {}));
    if (tipo === 'ac' && ladoTomada) {   // plugue NBR 14136: corpo + "focinho" hexagonal achatado (35,5 × 17 mm) que entra no poço da tomada
      const sh = new T.Shape(), a = 0.0175, b = 0.0085; sh.moveTo(-a, 0); sh.lineTo(-a + b, b); sh.lineTo(a - b, b); sh.lineTo(a, 0); sh.lineTo(a - b, -b); sh.lineTo(-a + b, -b); sh.lineTo(-a, 0);
      const fo = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false }), mat(0x1c1c1c)); g.add(fo);
      const corpo = new T.Mesh(new T.CylinderGeometry(0.014, 0.012, 0.03, 16), mat(0x1c1c1c)); corpo.rotation.x = Math.PI / 2; corpo.position.z = 0.023; g.add(corpo);
    } else if (tipo === 'p2') {
      const pino = new T.Mesh(new T.CylinderGeometry(0.00175, 0.00175, 0.014, 10), mat(0xc9c9c9)); pino.rotation.x = Math.PI / 2; pino.position.z = -0.006; g.add(pino);
      const corpo = new T.Mesh(new T.CylinderGeometry(0.0038, 0.003, comp, 12), mat(cor)); corpo.rotation.x = Math.PI / 2; corpo.position.z = comp / 2 + 0.001; g.add(corpo);
    } else {
      if (mw) { const met = new T.Mesh(new T.BoxGeometry(mw, mh, 0.009), mat(tipo === 'rj45' ? 0xe8f0f5 : tipo === 'dcmini' ? 0xf2c200 : 0xbfc3c8, tipo === 'rj45' ? { transparent: true, opacity: 0.75 } : {})); met.position.z = -0.002; g.add(met); }
      const corpo = new T.Mesh(new T.BoxGeometry(w, h, comp), mat(cor)); corpo.position.z = comp / 2 + 0.002; g.add(corpo);
      if (tipo === 'vga') [-1, 1].forEach((sx) => { const p = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, 0.012, 10), mat(0xc0c0c0)); p.rotation.x = Math.PI / 2; p.position.set(sx * 0.0195, 0, 0.004); g.add(p); });
      if (tipo === 'ac') { const al = new T.Mesh(new T.BoxGeometry(w * 0.7, h * 0.6, 0.01), mat(0x0e0e0e)); al.position.z = comp + 0.006; g.add(al); }
    }
    const alivio = new T.Mesh(new T.CylinderGeometry(0.0045, 0.0035, 0.018, 10), mat(0x161616)); alivio.rotation.x = Math.PI / 2; alivio.position.z = (tipo === 'ac' && ladoTomada ? 0.038 : comp + 0.011); g.add(alivio);   // alívio de tensão (capa do cabo)
    g.userData.compPlugue = (tipo === 'ac' && ladoTomada ? 0.047 : comp + 0.02);
    return g;
  }

  // ───────────────────────── [154ª] peças avulsas no cenário (Objetos › Hardware) ─────────────────────────
  const PECAS_OBJ = {
    pc_peca_mb: { familia: 'placaMae', id: 'mb_ib3m_ddr5', label: 'Placa-mãe (peça avulsa)', w: 0.25, d: 0.25, h: 0.04 },
    pc_peca_cpu: { familia: 'cpu', id: 'cpu_v5_440', label: 'Processador (peça avulsa)', w: 0.05, d: 0.05, h: 0.01 },
    pc_peca_cooler: { familia: 'cooler', id: 'cl_torre_120', label: 'Cooler do processador (peça avulsa)', w: 0.13, d: 0.08, h: 0.16 },
    pc_peca_ram: { familia: 'ram', id: 'ddr5_16_5600', label: 'Pente de memória RAM (peça avulsa)', w: 0.14, d: 0.04, h: 0.01 },
    pc_peca_gpu: { familia: 'gpu', id: 'gpu_vx46', label: 'Placa de vídeo (peça avulsa)', w: 0.25, d: 0.13, h: 0.045 },
    pc_peca_psu: { familia: 'psu', id: 'psu_650_bronze', label: 'Fonte de alimentação com cabos (peça avulsa)', w: 0.15, d: 0.35, h: 0.1 },
    pc_peca_m2: { familia: 'm2', id: 'nvme_g4_1t', label: 'SSD NVMe M.2 (peça avulsa)', w: 0.08, d: 0.025, h: 0.008 },
    pc_peca_ssd: { familia: 'sata', id: 'ssd_sata_480', label: 'SSD SATA 2,5" (peça avulsa)', w: 0.1, d: 0.07, h: 0.007 },
    pc_peca_hd: { familia: 'sata', id: 'hdd_1t_7200', label: 'HD 3,5" / 2,5" (peça avulsa — abre a tampa)', w: 0.147, d: 0.102, h: 0.026 },
    pc_peca_nic: { familia: 'nic', id: 'nic_1g', label: 'Placa PCIe — rede, Wi-Fi, som, captura (peça avulsa)', w: 0.13, d: 0.07, h: 0.02 },
    pc_peca_espelho: { familia: 'espelho', id: 'espelho_io', label: 'Espelho do I/O da placa-mãe (peça avulsa)', w: 0.05, d: 0.165, h: 0.005 },   /* [276ª] */
    pc_peca_optico: { familia: 'optico', id: 'dvd_rw_sata', label: 'Unidade de CD/DVD (peça avulsa — gaveta e tampa abrem)', w: 0.149, d: 0.18, h: 0.042 },   /* [273ª] */
  };
  const TIPO_DA_FAMILIA = {
    placaMae: () => 'pc_peca_mb', cpu: () => 'pc_peca_cpu', cooler: () => 'pc_peca_cooler', ram: () => 'pc_peca_ram', gpu: () => 'pc_peca_gpu', psu: () => 'pc_peca_psu', nic: () => 'pc_peca_nic', optico: () => 'pc_peca_optico', m2: () => 'pc_peca_m2',
    sata: (id) => ({ hdd35: 1, hdd25: 1 }[(C().get('armaz', id) || {}).tipo] ? 'pc_peca_hd' : 'pc_peca_ssd'), espelho: () => 'pc_peca_espelho',   // [192ª] HD 2,5" também é HD — [276ª] o espelho também pode ficar no cenário
  };
  /** [281ª] Peças guardadas NA placa-mãe (fora do PC): monta CPU, cooler, RAM, M.2, placa de vídeo e PCIe x1 nas posições dos encaixes da
   *  própria placa (mesmo layout de dentro do gabinete, relativo ao encaixe da placa), cada uma com a parte 'sub:<família>:<slot>' (E tira). */
  function montarSub(T, mk, g, mbId, sub) {
    if (!sub || !C().get('placaMae', mbId)) return;
    const mini = !!C().get('placaMae', mbId).mini && !!window.MiniPC357;   /* [378ª] na placa do mini PC os pentes e os SSD ficam deitados */
    const pp = C().normalizar({ gabinete: mini ? 'gab_tiny_orvento' : 'gab_full_eatx', placaMae: mbId }), lay = layoutDesktop(pp), e0 = lay.enc.find((e) => e.familia === 'placaMae'); if (!e0) return;
    const inv = mini ? MiniPC357.matriz(T, e0).invert() : null;
    lay.enc.forEach((e) => {
      if (['cpu', 'cooler', 'ram', 'm2', 'gpu', 'nic'].indexOf(e.familia) < 0) return;
      const id = Array.isArray(sub[e.familia]) ? sub[e.familia][e.slot] : (e.slot === 0 ? sub[e.familia] : null); if (!id) return;
      const ctxP = e.familia === 'nic' ? { antena: 0, semAntena: true } : undefined;
      let { g: mp } = malhaPeca(T, mk, e.familia, id, ctxP); if (mini) { const q = new T.Group(); q.add(mp); mp = q; inv.clone().multiply(MiniPC357.matriz(T, e)).decompose(mp.position, mp.quaternion, mp.scale); } else mp.position.set(e.p[0] - e0.p[0], e.p[1] - e0.p[1], e.p[2] - e0.p[2]);
      mp.traverse((m) => { if (m.isMesh) m.userData.pcSub = e.familia + ':' + e.slot; }); g.add(mp);
    });
  }
  /** Peça avulsa deitada sobre a superfície (mesa/chão): as peças de placa (que nascem de pé, saindo para -x) são deitadas; a base fica em y=0. */
  function construirPecaAvulsa(engine, obj, perfil, baseY, wireframe, colWire) {
    const T = engine.THREE, mk = fabricaMat(T, wireframe, colWire), def = PECAS_OBJ[obj.tipo] || {};
    const pc = obj.peca || {}, familia = pc.familia || def.familia, id = (pc.id && C().get(familia === 'm2' || familia === 'sata' ? 'armaz' : familia, pc.id)) ? pc.id : def.id;
    const { g: peca } = malhaPeca(T, mk, familia, id, familia === 'optico' ? { avulsa: true, aberta: !!pc.aberto, semTampa: !!pc.semTampa, disco: pc.disco || null } : { avulsa: true, caboAc: !!pc.caboFonte, aberto: !!pc.aberto, semChicote24: familia === 'psu' && !!(window.TestadorFonte && TestadorFonte.fonteEmUso(obj.id)) });   /* [297ª] fonte ligada a um testador: os chicotes de 24 e 8 pinos vão até ele */   /* [273ª] drive avulso: gaveta aberta / sem a tampa de cima */   // [192ª] HD com a tampa aberta
    if (familia === 'placaMae' && pc.sub) montarSub(T, mk, peca, id, pc.sub);   /* [281ª] a placa avulsa mostra as peças que estão nela */
    if (familia === 'espelho' && Array.isArray(pc.recortes) && window.PCGabGalv && PCGabGalv.aplicarRecortes && !wireframe) try { PCGabGalv.aplicarRecortes(T, peca, pc.recortes); } catch (e) { /* ignora */ }   /* [297ª] */
    const g = new T.Group(); g.position.set(obj.x, baseY, obj.y); g.rotation.y = objAnguloToRotY(obj.angulo);
    const deita = ['ram', 'placaMae', 'gpu', 'nic', 'cpu', 'm2', 'cooler'].indexOf(familia) >= 0;
    if (deita) peca.rotation.z = -Math.PI / 2;
    if (familia === 'espelho') peca.rotation.x = -Math.PI / 2;   /* [276ª] espelho deitado */
    const piv = new T.Group(); piv.add(peca); g.add(piv);
    piv.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(piv), c = bb.getCenter(new T.Vector3());
    peca.position.sub(new T.Vector3(c.x, bb.min.y, c.z));
    const rt = { tipo: 'peca', obj, grupo: g, fans: [], leds: [], snaps: [], partes: [] };
    piv.updateMatrixWorld(true); const bb2 = new T.Box3().setFromObject(piv), sz = bb2.getSize(new T.Vector3());
    g.traverse((m) => { if (m.isMesh) m.userData.pcParte = m.userData.pcSub ? 'sub:' + m.userData.pcSub : 'avulsa'; });   /* [281ª] peças na placa avulsa: 'sub:<família>:<slot>' */
    return finalizar(engine, obj, g, rt, { w: Math.max(0.02, sz.x), h: Math.max(0.01, sz.y), d: Math.max(0.02, sz.z), y: g.position.y });
  }

  /** [378ª] medidas do plugue `tipo` para o desenho simples: a caixa da maior peça dele (largura, altura, comprimento a partir da porta), a cor
   *  dela e onde o cabo sai. Medido uma vez no plugue detalhado. */
  const _plugSimples378 = new Map();
  function plugueSimples378(T, tipo, tomada) {
    const ch = tipo + (tomada ? '|t' : ''); let q = _plugSimples378.get(ch); if (q) return q; const pl = plugue(T, tipo, tomada), saida = pl.userData.compPlugue || 0.03, b = new T.Box3(), t = new T.Vector3(); let maior = null, vm = 0; pl.updateMatrixWorld(true);
    pl.traverse((x) => { if (!x.isMesh) return; const v = b.setFromObject(x).getSize(t).x * t.y * t.z; if (v > vm) { vm = v; const mt = Array.isArray(x.material) ? x.material[0] : x.material; maior = { w: t.x, h: t.y, fim: b.max.z, cor: mt && mt.color ? mt.color.getHex() : 0x1b1b1b }; } });
    pl.traverse((x) => { if (x.isMesh) { x.geometry.dispose(); (Array.isArray(x.material) ? x.material : [x.material]).forEach((mt) => { if (!(mt.userData && mt.userData.compartilhado)) mt.dispose(); }); } });
    q = maior ? { w: maior.w, h: maior.h, comp: Math.max(0.006, Math.min(saida, maior.fim)), cor: maior.cor, saida } : { w: 0.014, h: 0.008, comp: 0.024, cor: 0x1b1b1b, saida }; _plugSimples378.set(ch, q); return q;
  }
  /** [378ª] caminho de um cabo moldado à mão: sai reto do plugue, passa pelos nós gravados (`pontosExtras`: [{x,y,z,reto}]) e entra reto no outro */
  function rotaManual378(engine, c, A, B) {
    const N = c.pontosExtras; if (!Array.isArray(N) || !N.length || typeof engine._curvaDeRotaCabo !== 'function') return null; const alt = (engine.mapData && engine.mapData.alturaPiso) || 2.8, chao = Math.floor(Math.min(A.y, B.y) / alt + 1e-6) * alt + 0.002, sai = (P) => ({ x: P.x + (P.nx || 0) * 0.025, y: P.y + (P.ny || 0) * 0.025, z: P.z + (P.nz || 0) * 0.025 });
    return semAfundar378(engine._curvaDeRotaCabo([{ x: A.x, y: A.y, z: A.z }, sai(A)].concat(N.map((p) => ({ x: +p.x, y: +p.y, z: +p.z, reto: !!p.reto })), [sai(B), { x: B.x, y: B.y, z: B.z }]), 0), false, chao);
  }

  /** [378ª] entre dois pontos deitados na mesma superfície a curva suave descia 2 a 3 mm abaixo deles, e esse pedaço do cabo sumia dentro do chão ou da
   *  mesa: a altura fica presa à do ponto mais baixo do trecho (`todos`) ou, no cabo moldado à mão, à do trecho deitado e à do chão */
  function semAfundar378(cv, todos, chao) {
    (cv.curves || [cv]).forEach((q) => { const L = q.points; if (!L || L.length < 2) return; const g = q.getPoint; q.getPoint = function (t, alvo) { const r = g.call(this, t, alvo), n = L.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(n * t))), a = L[i].y, b = L[i + 1].y, y = todos || Math.abs(a - b) < 0.02 ? Math.min(a, b) : chao; if (r.y < y) r.y = y; return r; }; }); return cv;
  }
  /** [378ª] fonte externa do mini PC ("tijolo" de 11,5 × 5 × 3 cm) no cabo de força: no trecho reto e deitado mais perto do meio. { p: começo, n: direção } */
  function tijolo378(T, pts, raio) {
    const S_ = [0]; for (let i = 1; i < pts.length; i++) S_.push(S_[i - 1] + pts[i].distanceTo(pts[i - 1])); const L = S_[pts.length - 1], C_ = 0.115; if (!(L > 0.22)) return null;
    const em = (s) => { let i = 1; while (i < pts.length - 1 && S_[i] < s) i++; const t = (s - S_[i - 1]) / Math.max(1e-6, S_[i] - S_[i - 1]); return pts[i - 1].clone().lerp(pts[i], Math.max(0, Math.min(1, t))); };
    let m = null; for (let s = 0.09; s < L - 0.09; s += 0.02) { const a = em(s - C_ / 2), b = em(s + C_ / 2), reto = a.distanceTo(b) / C_, nota = (1 - reto) * 20 + Math.abs(a.y - b.y) * 40 + Math.abs(s / L - 0.5); if (!m || nota < m.nota) m = { nota, a, b }; }
    if (!m) return null; const n = m.b.clone().sub(m.a).normalize(), c = m.a.clone().add(m.b).multiplyScalar(0.5); c.y += 0.015 - raio; return { p: c.addScaledVector(n, -C_ / 2), n };
  }

  /** [378ª] pontos de uma curva moldada à mão: 10 por trecho curvo, 1 por trecho reto */
  function amostra378(cv) { const L = []; (cv.curves || [cv]).forEach((q) => { q.getPoints(q.points ? Math.min(200, (q.points.length - 1) * 10) : 1).forEach((v) => { const u = L[L.length - 1]; if (!u || u.distanceToSquared(v) > 1e-10) L.push(v); }); }); return L; }

  // ───────────────────────── fachada ─────────────────────────
  const PCSim3D = {
    rotaManual378, amostra378, SnapPointDe, malhaPeca, layoutDesktop, pintarTela, _telas, plugue, PECAS_OBJ, TIPO_DA_FAMILIA, _posLinhas: (pc, info) => posLinhas(pc, info),
    _cabosSujo: true, _sigCabos: '',
    rtDe(id) { const v = window.View3D, e = v && v._engine; return e && e._pcRuntime ? e._pcRuntime.get(id) : null; },
    marcarCabos() { this._cabosSujo = true; },
    estadoMudou() { const e = window.View3D && View3D._engine; if (e && e._pcRuntime) e._pcRuntime.forEach((rt) => { rt._sigVisual = ''; }); },

    /** Refaz os tubos dos cabos externos (dispose dos antigos). */
    reconstruirCabos(engine, map) {
      if (!engine || !engine._group || !map) return;
      const T = engine.THREE;
      /* [213ª] INCREMENTAL: o cabo cujas pontas não mudaram (mesma posição/rotação dos dois objetos e mesma porta) mantém a malha; só os
         novos/alterados são roteados de novo (no arranha-céu são ~500 patch cords — refazer todos a cada andar montado custava segundos). */
      const velhos = new Map(); (engine._pcCabosMeshes || []).forEach((m) => { if (m.parent === engine._group && m.userData.pcSig) velhos.set(m.userData.pcCabo, m); else { engine._group.remove(m); descartar378(m); } });
      engine._pcCabosMeshes = [];
      /* [378ª] desenho simples (js/cabos-simples-378.js): cada cabo era um grupo com o tubo e 6 a 14 malhas de plugue, todas com chamada de
         desenho própria (30 postos passavam de mil). Agora a fita dele entra na malha da região; o trajeto só é recalculado quando a ponta muda. */
      const C378 = window.Cabos378, simp378 = !!(C378 && C378.simples()), regs378 = C378 ? C378.regs(engine, 'pc') : new Map(), vivos378 = new Set(), info378 = engine._pcCabosInfo = new Map();
      const L379 = soltas379(map); let obst366 = null; const ignorar = new Set(), sigO = (o) => [o.x, o.y, o.elevacao, o.angulo, o.piso, o.largura, o.profundidade, o.altura].join(',');
      S().cabos(map).forEach((c) => {
        const oa = S().obj(c.a.obj, map), ob = S().obj(c.b.obj, map); if (!oa || !ob) return;
        if (oa.visibility === false || ob.visibility === false) return;
        if (window.CullingPredial && (CullingPredial.adiado(engine, oa) || CullingPredial.adiado(engine, ob))) return;   /* [213ª] andar do prédio ainda não montado */
        if (window.SpatialOcclusionVolumeEngine && SpatialOcclusionVolumeEngine.bloqueado && (SpatialOcclusionVolumeEngine.bloqueado(engine, oa) || SpatialOcclusionVolumeEngine.bloqueado(engine, ob))) return;   /* [240ª] ponta num setor de renderização com a câmera fora */
        const p379 = L379.length && !c.direto ? (() => { const a = S().posPorta(map, oa, c.a.porta), b = S().posPorta(map, ob, c.b.porta); return a && b ? perto379(map, L379, a, b) : []; })() : L379;
        const sigC = (p379.length ? 'T' + p379.map(sigO).join(';') + '|' : '') + c.tipo + '|' + c.a.porta + '|' + c.b.porta + '|' + sigO(oa) + '|' + sigO(ob) + '|' + (c.direto ? 1 : 0) + (c.pontosExtras && c.pontosExtras.length ? '|' + JSON.stringify(c.pontosExtras) : ''), velho = velhos.get(c.id);
        const fita378 = simp378 && !C378.inteiro('pc', c.id), reg378 = fita378 && regs378.get(c.id);
        if (reg378 && reg378.sig === sigC) { vivos378.add(c.id); info378.set(c.id, reg378.info); return; }
        if (!fita378 && velho && velho.userData.pcSig === sigC) { velhos.delete(c.id); engine._pcCabosMeshes.push(velho); if (velho.userData.info378) info378.set(c.id, velho.userData.info378); return; }
        const A = S().posPorta(map, oa, c.a.porta), B = S().posPorta(map, ob, c.b.porta); if (!A || !B) return;
        const k = S().CONECTORES[c.tipo] || S().CONECTORES.usb;
        // [154ª] terminais: o plugue entra na porta (eixo = normal da porta) e o cabo sai da traseira do plugue
        const m = new T.Group(); m.userData.pcCabo = c.id; m.userData.pcSig = sigC; if (oa.edificioId) m.userData._cpRef = oa;   /* [213ª] o corte por andar do prédio esconde o cabo com o andar */
        if (c.direto) return;   // [155ª] pendrive espetado direto na porta: desenhado pelo próprio objeto
        const caixas378 = [], ini378 = [], dc378 = c.tipo === 'ac' && (oa.tipo === 'pc_mini' || ob.tipo === 'pc_mini');   /* [378ª] o mini PC tem fonte externa: o cabo dele leva o tijolo e termina na ponta amarela */
        const ponta = (P, oPonta) => { if (P.porta && P.porta.fixo) { ini378.push(null); return P; } const tomada = c.tipo === 'ac' && (S().ehSaidaAc ? S().ehSaidaAc(oPonta, P.porta) : S().classeDe(oPonta.tipo) === 'tomada');   /* [222ª] tomada de régua (bancada) também recebe o plugue */
          const tp = dc378 && oPonta.tipo === 'pc_mini' ? 'dcmini' : c.tipo;
          if (fita378) { const q = plugueSimples378(T, tp, tomada), n = new T.Vector3(P.nx, P.ny, P.nz).normalize(), L = q.saida; caixas378.push(C378.caixaPlugue(T, P, n, q.w, q.h, q.comp, q.cor)); ini378.push({ x: P.x + n.x * q.comp, y: P.y + n.y * q.comp, z: P.z + n.z * q.comp }); return { x: P.x + n.x * L, y: P.y + n.y * L, z: P.z + n.z * L, nx: n.x, ny: n.y, nz: n.z }; }
          const pl = plugue(T, tp, tomada), n = new T.Vector3(P.nx, P.ny, P.nz).normalize(); pl.position.set(P.x, P.y, P.z); pl.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n); m.add(pl); const L = pl.userData.compPlugue; return { x: P.x + n.x * L, y: P.y + n.y * L, z: P.z + n.z * L, nx: n.x, ny: n.y, nz: n.z }; };
        const A2 = ponta(A, oa), B2 = ponta(B, ob);
        const curva378 = rotaManual378(engine, c, A2, B2);   /* [378ª] cabo moldado pelos orbs (js/cabos-orbes-378.js): passa pelos nós gravados */
        if (!curva378 && !obst366) { const CL = { desktop: 1, monitor: 1, impressora: 1, notebook: 1, rede: 1 }; obst366 = (map.objects || []).filter((o) => CL[S().classeDe(o.tipo)] && o.visibility !== false).map((o) => Object.assign(retDe366(o, k.raio + 0.012), { piso: o.piso || 0 })); }
        const pts = curva378 ? null : trajeto(engine, map, A2, B2, k.raio, ignorar, obst366.filter((R) => R.piso === (oa.piso || 0) && Math.hypot(R.cx - (A.x + B.x) / 2, R.cz - (A.z + B.z) / 2) < Math.hypot(A.x - B.x, A.z - B.z) / 2 + 1.2).concat(p379.map((o) => retDe366(o, k.raio + 0.008))));
        const curva = curva378 || semAfundar378(new T.CatmullRomCurve3(pts, false, 'centripetal'), true, 0);   // [165ª] cabo solto: curva suave pelos pontos deitados nas superfícies (centrípeta = sem "laçadas" nem atravessar o tampo)
        const comp = curva.getLength(), info = { pts: curva378 ? amostra378(curva) : curva.getPoints(Math.max(16, Math.min(160, pts.length * 3))), raio: k.raio, comprimentoM: comp, A: A2, B: B2 }; info378.set(c.id, info);
        const tj378 = dc378 ? tijolo378(T, info.pts, k.raio) : null;
        if (tj378 && fita378) caixas378.push(C378.caixaPlugue(T, tj378.p, tj378.n, 0.05, 0.03, 0.115, 0x141414));
        else if (tj378) { const tj = new T.Mesh(new T.BoxGeometry(0.05, 0.03, 0.115), new T.MeshLambertMaterial({ color: 0x141414 })); tj.position.set(tj378.p.x + tj378.n.x * 0.0575, tj378.p.y + tj378.n.y * 0.0575, tj378.p.z + tj378.n.z * 0.0575); tj.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), tj378.n); m.add(tj); }
        if (fita378) {
          const P = info.pts.slice(); if (ini378[0]) P.unshift(ini378[0]); if (ini378[1]) P.push(ini378[1]);
          C378.por(engine, 'pc', c.id, { sig: sigC, itens: [{ p: C378.pontosDe(P, k.raio), r: k.raio, cor: k.cor }], caixas: caixas378, predio: C378.predioDe(oa, ob), info }); vivos378.add(c.id); c._comprimento = Math.round(comp * 100) / 100; return;
        }
        m.userData.info378 = info;
        m.add(new T.Mesh(new T.TubeGeometry(curva, Math.max(16, Math.min(160, Math.round(comp * 60))), k.raio, 6, false), new T.MeshLambertMaterial({ color: k.cor })));
        m.userData.comprimento = comp; c._comprimento = Math.round(comp * 100) / 100;
        engine._group.add(m); engine._pcCabosMeshes.push(m);
      });
      velhos.forEach((m) => { engine._group.remove(m); descartar378(m); });   /* cabos que saíram */
      if (C378) { [...C378.regs(engine, 'pc').keys()].forEach((id) => { if (!vivos378.has(id)) C378.tirar(engine, 'pc', id); }); C378.fechar(engine); }   /* [378ª] */
      this._cabosSujo = false;
    },
    _sigCabosDe(map) {
      /* [242ª] assinatura numérica (antes: um texto com as coordenadas das pontas dos ~4 mil cabos do campus montado a cada 300 ms) */
      const L = S().cabos(map), SV = window.SpatialOcclusionVolumeEngine;
      let h = L.length * 1009 + 17; const vistos = new Set(); const mix = (v) => { h = (Math.imul(h, 31) + (v | 0)) | 0; }, num = (v) => mix(Math.round((+v || 0) * 1000));
      if (SV && SV.zonas) { let i = 0; SV.zonas.forEach((z) => { i++; if (z.ativo) mix(i); }); }   /* [240ª] entrou/saiu de setor = refaz */
      for (let i = 0; i < L.length; i++) {
        const c = L[i]; if (!c) continue; const id = String(c.id); for (let j = 0; j < id.length; j++) mix(id.charCodeAt(j));
        [c.a && c.a.obj, c.b && c.b.obj].forEach((oid) => { if (oid == null || vistos.has(oid)) return; vistos.add(oid); const o = S().obj(oid, map); if (!o) { mix(-1); return; } num(o.x); num(o.y); num(o.elevacao); num(o.angulo); mix(o.piso || 0); mix(o.visibility === false ? 1 : 0); });
      }
      if (L.length) soltas379(map).forEach((o) => { num(o.x); num(o.y); num(o.elevacao); num(o.angulo); mix(o.piso || 0); });   /* [379ª] tampa posta, movida ou recolhida */
      return String(h);
    },

    /** Aplica fase/energia nos LEDs, tela e luz do aparelho. `forcar` = recém-construído. */
    _aplicarVisual(rt, forcar) {
      const map = (window.View3D && View3D._map) || S().mapaAtivo(); if (!map) return;
      if (!S().estado || S().estado.mapaId !== map.id) S().atualizar(map, { retomar: true });
      const est = S().estadoDe(map, rt.obj) || {};
      rt.est = est;
      if (forcar) rt._sigVisual = '';
    },

    /** Por quadro (view3d._loop): avança o boot, gira as ventoinhas, pisca LEDs, repinta telas, cabos, peça/cabo na mão. */
    tick(t, delta, view) {
      const eng = view && view._engine; if (!eng || !eng._ready) return;
      try { S().tick(); } catch (e) { console.warn('[PC] tick:', e); }
      const map = view._map; if (!map) return;
      if (eng._pcRuntime) eng._pcRuntime.forEach((rt, id) => {
        if (!rt.grupo.parent) { eng._pcRuntime.delete(id); return; }
        const est = S().estadoDe(map, rt.obj) || {};
        rt.est = est;
        if (rt._interior350) aplicarInterior350(rt);   /* [350ª] interior escondido com o gabinete fechado */
        // ventoinhas: interpola a velocidade até o alvo (gira enquanto o PC estiver energizado e rodando)
        const alvo = est.ventoinhas ? 16 : 0; rt.vel += (alvo - rt.vel) * Math.min(1, delta * 1.4);
        if (rt.vel > 0.01) rt.fans.forEach((f) => { f.rotation.z += rt.vel * delta; });
        if (rt.gavetas && window.PCOptico) PCOptico.tick(rt, delta);   /* [273ª] gaveta do drive óptico desliza; disco gira */
        this._leds(rt, est, t);
        this._tela(rt, est, t, map);
      });
      // cabos: refaz quando algo mudou (lista ou posição das pontas)
      /* [241ª] a assinatura dos 4.000 cabos de PC do campus era montada A CADA QUADRO: agora no máximo a cada 300 ms (ou na hora, se sujo) */
      const agoraSC = performance.now(), sig = (this._cabosSujo || !this._tSigCabos || agoraSC - this._tSigCabos > 1000)   /* [242ª] 1×/s */ ? (this._tSigCabos = agoraSC, this._sigCabosDe(map)) : this._sigCabos;
      if (this._cabosSujo || sig !== this._sigCabos || (eng._pcCabosMeshes && eng._pcCabosMeshes.some((m) => !m.parent))) { this._sigCabos = sig; this.reconstruirCabos(eng, map); }
      if (this._mao) this._atualizarMao(view);
      // [155ª] periféricos (LEDs), impressoras (LEDs/visor/folha), pendrives acompanham o PC movido e janela do monitor/imersão
      try { if (window.PCPerifericos) { PCPerifericos.tick(view); this._pendrivesSeguem(view, map, t); } } catch (e) { console.warn('[PC] periféricos:', e); }
      try { if (window.PrinterUI) PrinterUI.tick(view); } catch (e) { console.warn('[PC] impressoras:', e); }
      try { if (window.PCImersao) PCImersao.tick(view, t); } catch (e) { console.warn('[PC] imersão:', e); }
    },
    /** [155ª] Pendrive plugado: se o PC foi movido (> 1 cm), o pendrive vai junto para a porta (só grava quando mudou, sem laço de reconstrução). */
    _pendrivesSeguem(view, map, t) {
      if (t - (this._tPd || 0) < 500) return; this._tPd = t;
      (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'pc_pendrive') : (map.objects || [])).forEach((pd) => {
        const pl = pd.tipo === 'pc_pendrive' && pd.pc && pd.pc.plugadoEm; if (!pl) return;
        const host = S().obj(pl.obj, map);
        if (!host) { S().paraTodos(pd.id, (o) => { o.pc = Object.assign({}, o.pc, { plugadoEm: null }); }); return; }
        const w = S().posPorta(map, host, pl.porta); if (!w) return;
        const alt = map.alturaPiso || 2.8, el = Math.max(0, w.y - (pd.piso || 0) * alt);
        if (Math.hypot(w.x - pd.x, w.z - pd.y) < 0.01 && Math.abs(el - (+pd.elevacao || 0)) < 0.01) return;
        S().paraTodos(pd.id, (o) => { o.x = w.x; o.y = w.z; o.elevacao = el; o.semY0 = true; });
        S().reconstruir3D(pd.id);
      });
    },
    _leds(rt, est, t) {
      const cl = rt.tipo, rodando = !!(est.fase && est.fase !== 'desligado'), hue = (t / 4000) % 1;
      rt.leds.forEach((m) => {
        const mt = m.material; if (!mt || !mt.emissive) return; const k = m.userData.pcLed;
        if (k === 'power') mt.emissive.setHex(rodando ? (cl === 'notebook' ? 0xffffff : 0x22d3ee) : est.hasPower ? 0x000000 : 0x000000);
        else if (k === 'hdd') mt.emissive.setHex(rodando && est.fase !== 'desktop' && ((t / 90) | 0) % 3 === 0 ? 0xff3b30 : rodando && est.fase === 'desktop' && Math.random() < 0.04 ? 0xff3b30 : 0x000000);
        else if (k === 'rgb') { if (rodando && est.placaEnergizada) mt.emissive.setHSL((hue + (m.id % 7) * 0.05) % 1, 0.9, 0.45); else mt.emissive.setHex(0x000000); }
        else if (k === 'monitor') {
          // LED do monitor: âmbar = energizado sem imagem (standby/sem sinal); azul = com imagem; apagado = sem energia/desligado. Transição suave (tween de cor).
          const alvo = est.led === 'ativo' ? [0.15, 0.45, 1] : est.led === 'standby' ? [1, 0.55, 0.05] : [0, 0, 0];
          const e = mt.emissive; e.r += (alvo[0] - e.r) * 0.12; e.g += (alvo[1] - e.g) * 0.12; e.b += (alvo[2] - e.b) * 0.12;
        }
      });
      if (rt.luz) { const alvo = rodando && est.placaEnergizada ? 0.5 : 0; rt.luz.intensity += (alvo - rt.luz.intensity) * 0.08; if (rodando) rt.luz.color.setHSL(hue, 0.7, 0.6); }
    },
    _tela(rt, est, t, map) {
      if (!rt.tela) return;
      let info;
      if (rt.tipo === 'monitor') {
        if (!est.energizado) info = { modo: 'off' };
        else if (!est.sinal) info = { modo: 'semSinal', t, entrada: (S().videoDoMonitor(map, rt.obj)[0] || {}).cabo ? ('Entrada ' + (S().videoDoMonitor(map, rt.obj)[0].cabo.tipo || '').toUpperCase()) : 'HDMI 1' };
        else { const pc = S().obj(est.sinal.pcId, map), r = S().rt[est.sinal.pcId] || {}, epc = S().estadoDe(map, pc) || {}; info = { modo: 'pc', pc, fase: r.fase, so: r.so, dt: performance.now() - r.t0, t, motivos: epc.motivos, durMenu: S().DUR.menu, hostname: pc && pc.pc && pc.pc.rede && pc.pc.rede.hostname, rt: r }; }
      } else {
        const r = S().rt[rt.obj.id] || {};
        info = !r.fase || r.fase === 'desligado' ? { modo: 'off' } : { modo: 'pc', pc: rt.obj, fase: r.fase, so: r.so, dt: performance.now() - r.t0, t, motivos: est.motivos, durMenu: S().DUR.menu, rt: r };
      }
      // [166ª] área de trabalho: foto da tela viva (só para telas perto da câmera; longe fica o resumo e nenhum sistema é montado)
      if (info.modo === 'pc' && info.fase === 'desktop' && window.PCSessao && info.pc) {
        const v = window.View3D, cam = v && v._camera, o = rt.obj, perto = !cam || Math.hypot(cam.x - o.x, cam.z - o.y) < 14 || (window.PCImersao && PCImersao._im && PCImersao._im.pcId === info.pc.id);
        if (perto) { info.foto = PCSessao.foto(info.pc.id); info.fotoVer = PCSessao.versaoFoto(info.pc.id); }
      }
      // repinta só quando muda (fases animadas: ~6×/s)
      const anim = info.modo === 'semSinal' || (info.modo === 'pc' && info.fase !== 'desktop') ? Math.floor(t / 160) : info.modo === 'pc' ? Math.floor(Date.now() / 30000) : 0;
      const sig = info.modo + '|' + (info.fase || '') + '|' + (info.so || '') + '|' + anim + '|' + (info.fotoVer || 0) + '|' + (info.fase === 'menu' && info.pc && window.PCSim ? JSON.stringify([(PCSim.rt[info.pc.id] || {})._sel, (PCSim.rt[info.pc.id] || {}).menuPausado, window.PCSessao ? PCSessao.sistemas(info.pc) : 0]) : '');
      if (sig === rt.tela.sig) return;
      rt.tela.sig = sig; pintarTela(rt.tela, info); rt.tela.tex.needsUpdate = true;
    },

    // ───────────────────────── interação: qual parte do aparelho está sob o raio ─────────────────────────
    raioDaView(view) {
      const e = view._engine;
      if (!document.pointerLockElement && this._ndc && e.rayFromScreenPoint) { const r = e.rayFromScreenPoint(this._ndc.x, this._ndc.y); if (r) return r; }
      return e.centerRay(view._camera);
    },
    parteSob(rt, raio) {
      const T = rt.engine.THREE, rc = new T.Raycaster(new T.Vector3(raio.origin.x, raio.origin.y, raio.origin.z), new T.Vector3(raio.dir.x, raio.dir.y, raio.dir.z));
      const hits = rc.intersectObject(rt.grupo, true).filter((h) => h.object.visible !== false && !(h.object.material && h.object.material.opacity < 0.2 && h.object.userData.pcParte !== 'tampa'));
      // vidro fechado: o clique numa peça interna ATRAVÉS do vidro conta como clique no vidro (precisa abrir a tampa para mexer)
      for (const h of hits) {
        /* [273ª] botão/porta da gaveta e disco da unidade óptica, antena da placa Wi-Fi: funcionam com a tampa lateral fechada */
        const ud = h.object.userData || {};
        if (typeof ud.pcEjetar === 'number') return { parte: 'optico:ejetar:' + ud.pcEjetar, ponto: h.point };
        if (typeof ud.pcBandeja === 'number') return { parte: 'optico:bandeja:' + ud.pcBandeja, ponto: h.point };
        if (typeof ud.pcAntenaBase === 'number') return { parte: 'antenaTirar:' + ud.pcAntenaBase, ponto: h.point };   /* [276ª] base recartilhada: desrosqueia */
        if (typeof ud.pcAntenaConector === 'number') return { parte: 'antenaPor:' + ud.pcAntenaConector, ponto: h.point };   /* [276ª] conector sem antena: rosqueia */
        if (typeof ud.pcAntena === 'number') return { parte: 'antena:' + ud.pcAntena, ponto: h.point };
        { let q = h.object; while (q && !(q.userData && q.userData.pcParte) && q !== rt.grupo) q = q.parent; const pq = q && q.userData.pcParte; if (pq && /^(tampaSlot|vaoSlot):/.test(pq)) return { parte: pq, ponto: h.point }; }   /* [276ª] tampas dos slots (com a tampa lateral fechada) */
        let o = h.object; while (o && !o.userData.pcParte && o !== rt.grupo) o = o.parent;
        const parte = o && o.userData.pcParte; if (!parte || parte === 'carcaca' || parte === 'traseira' || parte === 'frente') {
          // perto de uma porta? (portas são pequenas: tolerância de 1,5 cm no ponto de impacto)
          const pp = this._portaPerto(rt, h.point, 0.015); if (pp) return { parte: 'porta:' + pp, ponto: h.point };
          if (parte) return { parte, ponto: h.point }; continue;
        }
        return { parte, ponto: h.point };
      }
      return null;
    },
    _portaPerto(rt, p, tol) {
      const map = (window.View3D && View3D._map); if (!map) return null; let best = null;
      S().portas(rt.obj).forEach((pt) => { const w = S().posPorta(map, rt.obj, pt.id); const d = Math.hypot(w.x - p.x, w.y - p.y, w.z - p.z); if (d < tol && (!best || d < best.d)) best = { id: pt.id, d }; });
      return best && best.id;
    },
    /** Clique no 3D sobre um aparelho do sistema (embrulha ObjectAssets.dispatchClick3D). true = tratado. */
    trataClique3D(chave, entity, ctx) {
      if (PECAS_OBJ[chave] && entity) { const view = (ctx && ctx.view3d) || window.View3D; if (this._mao) return true; return this.pegarAvulsa(view, entity); }   // [154ª] peça avulsa: clique (ou E) pega
      const cl = S().classeDe(chave); if (!cl || cl === 'tomada' || cl === 'rede' || cl === 'infra' || !entity) return false;   // [162ª] 'infra': clique tratado pelo próprio tipo (InfraTipos)
      if (cl === 'impressora') return !!(window.PrinterUI && PrinterUI.clique3D(entity, ctx));   // [155ª] impressora: ver pc-impressora.js
      if (cl === 'teclado' || cl === 'mouse' || cl === 'som' || cl === 'pendrive') {   // [155ª] periférico: o clique pega/solta o cabo (pendrive: conecta direto)
        const view = (ctx && ctx.view3d) || window.View3D; if (!view || this._mao) return true;
        const direto375 = cl === 'pendrive' && entity.tipo === 'pc_pendrive';   /* [375ª J] HD/SSD externo pega o cabo, como o teclado */
        if (direto375 && ctx && ctx.tecla === 'E' && view._engine) { this.segurarPendrive(view, entity); return true; }   // [157ª] E: pendrive vira fantasma na mira
        if (direto375 && window.PCPerifericos) { PCPerifericos.alternarPendrive(view, entity); return true; }
        /* [378ª] mirando uma das portas (≤ 3 cm do raio), é ela que vale (as caixas de som têm USB e P2); senão, a 1ª livre */
        const ps = S().portas(entity), rr = this.raioDaView(view), aoRaio = (q) => { const w = S().posPorta(view._map, entity, q.id); if (!w) return 9; const x = w.x - rr.origin.x, y = w.y - rr.origin.y, z = w.z - rr.origin.z, n = Math.hypot(rr.dir.x, rr.dir.y, rr.dir.z) || 1, t = (x * rr.dir.x + y * rr.dir.y + z * rr.dir.z) / n; return Math.hypot(x - rr.dir.x / n * t, y - rr.dir.y / n * t, z - rr.dir.z / n * t); };
        const perto = ps.map((q) => [aoRaio(q), q]).sort((a, b) => a[0] - b[0])[0], livre = (perto && perto[0] < 0.03 && perto[1]) || ps.find((q) => !S().caboNaPorta(view._map, entity.id, q.id)) || ps[0];
        if (livre) this.iniciarCabo(view, entity.id, livre.id); return true;
      }
      const view = (ctx && ctx.view3d) || window.View3D; if (!view || !view._engine) return false;
      if (this._mao) return true;   // a peça/cabo na mão consome o clique (ver _cliqueMao)
      const rt = view._engine._pcRuntime && view._engine._pcRuntime.get(entity.id);
      const hit = rt ? this.parteSob(rt, this.raioDaView(view)) : null; let parte = hit && hit.parte;
      const toast = (m, ty) => { if (window.Utils && Utils.toast) Utils.toast(m, { type: ty || 'ok', duration: 1600 }); };
      if (parte === 'power') { const on = S().alternarEnergia(entity.id); const st = S().checkSystemFunctionality(view._map, entity); toast(on ? (st.hasPower ? '⏻ Ligando…' : '⏻ Botão pressionado, mas sem energia: ' + (st.motivos[0] || '')) : '⏻ Desligado.', on && !st.hasPower ? 'error' : 'ok'); return true; }
      if (parte === 'botaoMonitor') { const on = S().alternarEnergia(entity.id); toast(on ? 'Monitor ligado.' : 'Monitor desligado.'); return true; }
      if (parte === 'chavePsu') { const d = S().dadosPC(entity); S().gravarPC(entity.id, { chavePsu: !d.chavePsu }); toast('Chave da fonte: ' + (!d.chavePsu ? 'I (ligada)' : 'O (desligada)')); return true; }
      /* [273ª] unidade óptica: ⏏ abre/fecha a gaveta; com ela aberta, clique na gaveta troca o disco. Antena Wi-Fi: em pé → 45° → deitada */
      if (parte && parte.indexOf('optico:') === 0 && window.PCOptico) { const [, acao, sl] = parte.split(':'); if (acao === 'ejetar') PCOptico.alternarGaveta(view, entity, +sl); else PCOptico.trocarDisco(view, entity, +sl); return true; }
      if (parte && parte.indexOf('antena:') === 0) { const sl = +parte.split(':')[1], an = Object.assign({}, (entity.pc && entity.pc.antenas) || {}), nv = ((an[sl] || 0) + 1) % 3; an[sl] = nv; S().gravarPC(entity.id, { antenas: an }); toast('📶 Antena ' + ['em pé', 'inclinada (45°)', 'deitada para trás'][nv] + ' — a articulação gira no pino da base.'); return true; }
      /* [276ª] antena: desrosquear (base) / rosquear (conector); tampas dos slots de expansão: tirar / recolocar */
      if (parte && (parte.indexOf('antenaTirar:') === 0 || parte.indexOf('antenaPor:') === 0)) { const sl = +parte.split(':')[1], fo = Object.assign({}, (entity.pc && entity.pc.antenasFora) || {}), tirar = parte.indexOf('antenaTirar:') === 0; if (tirar) fo[sl] = true; else delete fo[sl]; S().gravarPC(entity.id, { antenasFora: fo }); if (tirar && window.PCExtras281) { PCExtras281.antenaParaMao(view, entity, sl); return true; }   /* [281ª] a antena vai para a mão (não some) */ toast(tirar ? '📶 Antena desrosqueada do conector RP-SMA (clique no conector dourado para rosquear de novo).' : '📶 Antena rosqueada no conector RP-SMA.'); return true; }
      if (parte && (parte.indexOf('tampaSlot:') === 0 || parte.indexOf('vaoSlot:') === 0)) { const k = +parte.split(':')[1], st = ((entity.pc && entity.pc.semTampaSlot) || []).filter((x) => x !== k), tirar = parte.indexOf('tampaSlot:') === 0; if (tirar) st.push(k); S().gravarPC(entity.id, { semTampaSlot: st.sort((a, b) => a - b) }); toast(tirar ? '🔩 Tampa do slot ' + (k + 1) + ' retirada (a abertura fica livre para uma placa).' : '🔩 Tampa do slot ' + (k + 1) + ' recolocada.'); return true; }
      if (window.PCGabPecas && PCGabPecas.acionar(view, entity, parte, hit, ctx)) return true;   /* [297ª] tampas e painel da frente viram peças (vão para a mão) */
      if (parte === 'tampa') { const ab = S().alternarTampa(entity.id); toast(ab ? 'Tampa lateral retirada — peças acessíveis.' : 'Tampa lateral recolocada.'); return true; }
      if (parte && parte.indexOf('porta:') === 0) { this.iniciarCabo(view, entity.id, parte.slice(6)); return true; }
      if (parte === 'shroud') { if (S().dadosPC(entity).tampaAberta && S().dadosPC(entity).pecas.psu) parte = 'peca:psu:0'; else if (!S().dadosPC(entity).tampaAberta) { toast(tampa378(entity) + ' para tirar a fonte.', 'error'); return true; } else parte = null; }   // [157ª]
      /* [278ª] "na Mid Tower ATX não está sendo possível retirar a fonte com o E, apenas pelo painel do PC": mirando a fonte PELA TRASEIRA (a
         chapa de trás da fonte, parte 'traseira', ou a própria fonte perto da traseira) o E caía no painel do PC. Agora tira a fonte por trás
         (como se faz de verdade: os parafusos da fonte ficam na traseira), com ou sem a tampa lateral. */
      let psuPorTras = false;
      if ((parte === 'traseira' || parte === 'peca:psu:0') && S().dadosPC(entity).pecas.psu && hit && hit.ponto && rt) {
        try { const lp = rt.grupo.worldToLocal(hit.ponto.clone()), P0 = layoutDesktop(S().dadosPC(entity).pecas).P; if (parte === 'traseira' || lp.z < -P0 / 2 + 0.03) { parte = 'peca:psu:0'; psuPorTras = true; } } catch (e) { /* ignora */ }
      }
      if (parte && parte.indexOf('cabo:') === 0) {   /* [375ª J] cabos internos: clicar solta / encaixa */
        if (!S().dadosPC(entity).tampaAberta) { toast(tampa378(entity) + '.', 'error'); return true; }
        const k = parte.slice(5), liga = S().dadosPC(entity).cabosInternos[k] === false, mot = S().alternarCaboInterno(entity.id, k), n = { atx24: 'ATX de 24 pinos (placa-mãe)', eps: 'EPS de 8 pinos (processador)', pcie: 'PCIe (placa de vídeo)', sata: 'de força SATA (discos)', painelFrontal: 'do painel frontal' }[k] || k;
        if (mot) toast(mot, 'error'); else toast('🔌 Cabo ' + n + (liga ? ' encaixado.' : ' solto (fica pendurado: clique nele para encaixar de novo).')); return true;
      }
      if (parte === 'peca:painelFrontal:0' && S().dadosPC(entity).tampaAberta) { S().alternarCaboInterno(entity.id, 'painelFrontal'); toast('Cabo do painel frontal (F_PANEL/USB/áudio) desconectado da placa-mãe.'); return true; }
      if (parte && parte.indexOf('peca:') === 0 && (S().dadosPC(entity).tampaAberta || parte.indexOf('peca:espelho') === 0 || psuPorTras)) {
        const [, fam, slot] = parte.split(':'), d = S().dadosPC(entity), id = Array.isArray(d.pecas[fam]) ? d.pecas[fam][+slot] : d.pecas[fam];
        const r = S().remover(entity.id, fam, +slot);
        if (typeof r === 'string' && !C().get(fam === 'm2' || fam === 'sata' ? 'armaz' : fam, r)) { toast(r, 'error'); return true; }
        if (id) this.segurar(view, entity.id, fam, id, { tipo: 'pc', pcId: entity.id, familia: fam, slot: +slot, sub: fam === 'placaMae' ? S()._subRetirada : null });   /* [281ª] a placa sai com as peças */
        return true;
      }
      if (parte && parte.indexOf('peca:') === 0 && ctx && ctx.tecla === 'E') { toast(tampa378(entity) + '.', 'error'); return true; }
      if (parte === 'tela') {
        const alvo = cl === 'monitor' ? (S().estadoDe(view._map, entity) || {}).sinal : { pcId: entity.id };
        const r = alvo && S().rt[alvo.pcId];
        if (r && r.fase === 'menu') { const ord = ['win', 'unix', 'mac']; const i = (ord.indexOf(r.so) + 1) % 3; if (hit.ponto) { /* clique escolhe pela altura relativa da tela */ const local = rt.telaMesh.worldToLocal(hit.ponto.clone()), gm = rt.telaMesh.geometry.parameters, fr = 0.5 - local.y / gm.height; /* faixas das 3 opções desenhadas por pintarTela (y 70–112, 124–166, 178–220 de 360) */ const op = fr < 0.325 ? 'win' : fr < 0.475 ? 'unix' : fr < 0.64 ? 'mac' : ord[i]; S().escolherSO(alvo.pcId, op); } else S().escolherSO(alvo.pcId, ord[i]); return true; }
        if (window.PCSimUI && PCSimUI.focarTela && alvo && r && r.fase === 'desktop') { PCSimUI.focarTela(view, alvo.pcId); return true; }
      }
      if (window.PCSimUI) { PCSimUI.abrirBancada(entity.id, view); return true; }
      return false;
    },

    // ───────────────────────── "na mão": peça (encaixe por SnapPoint) ou ponta de cabo ─────────────────────────
    // ───────────────────────── "na mão" (154ª): peça avulsa/retirada ou ponta de cabo — clique ou E confirma; Esc, X, Q, Backspace ou ✖ cancelam ─────────────────────────
    /** Segura uma peça. `origem` = { tipo: 'pc', pcId, familia, slot } (retirada de um PC) | { tipo: 'objeto', dados } (peça avulsa do cenário) | null (nova, da bancada).
     *  Marca os encaixes compatíveis de TODOS os PCs por perto (verde = cabe, vermelho = não cabe). */
    segurar(view, pcId, familia, id, origem) {
      this.soltar(true);
      const eng = view._engine, T = eng.THREE, mk = fabricaMat(T, false, 0);
      const cfPrev = familia === 'psu' && origem ? (origem.tipo === 'pc' ? ((S().obj(origem.pcId) || {}).pc || {}).caboFonte : (origem.tipo === 'objeto' && origem.dados && origem.dados.peca ? origem.dados.peca.caboFonte : null)) : null;
      const { g } = malhaPeca(T, mk, familia, id, { avulsa: true, caboAc: !!cfPrev });
      const sub281 = familia === 'placaMae' && origem ? (origem.sub || (origem.dados && origem.dados.peca && origem.dados.peca.sub) || null) : null;   /* [281ª] */
      if (sub281) montarSub(T, mk, g, id, sub281);
      /* [297ª] espelho do I/O: leva os recortes da placa-mãe de onde saiu (ou os que já tinha no cenário) */
      let recortes297 = null;
      if (familia === 'espelho' && origem) { if (origem.tipo === 'pc') { const rtO = eng._pcRuntime && eng._pcRuntime.get(origem.pcId); recortes297 = rtO && rtO._recortesEspelho || null; } else if (origem.tipo === 'objeto' && origem.dados && origem.dados.peca) recortes297 = origem.dados.peca.recortes || null; }
      if (recortes297 && window.PCGabGalv && PCGabGalv.aplicarRecortes) try { PCGabGalv.aplicarRecortes(T, g, recortes297); } catch (e) { /* ignora */ }
      g.traverse((m) => { if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach((k) => { if (k && !(k.userData && (k.userData.compartilhado || k.userData.odCompartilhado))) { k.transparent = true; k.opacity = 0.85; } }); });
      /* [276ª] "ao se pegar uma peça com o E, ela deve ficar na mesma orientação que estava ao pressionar o E para deixá-la em um novo lugar":
         a peça na mão fica num grupo externo com a ORIENTAÇÃO DO MUNDO de quando foi pega (a da peça avulsa — obj.angulo — ou a do PC de onde
         saiu) e já deitada como fica no cenário (mesma pose da peça avulsa); ao soltar com E, o objeto recriado recebe essa mesma orientação.
         Encostada num encaixe verde, ela assume a pose do encaixe (como antes). */
      const ext = new T.Group(); ext.add(g); eng._group.add(ext);
      const caixa = this._caixaNoEncaixe(T, g, familia), livre = this._poseLivre(T, g, familia);
      let yaw = null;
      if (origem && origem.tipo === 'objeto' && origem.dados) yaw = objAnguloToRotY(origem.dados.angulo || 0);
      else if (origem && origem.tipo === 'pc') { const rtO = eng._pcRuntime && eng._pcRuntime.get(origem.pcId); if (rtO) yaw = rtO.grupo.rotation.y; }
      this._mao = { tipo: 'peca', pcId, familia, id, malha: ext, peca: g, livre, caixa, yaw, view, marcadores: [], origem: origem || null, sub: sub281, recortes: recortes297 };
      // [157ª] fonte: o cabo de força "vai junto" — sai do PC de origem (obj.pc.caboFonte) ou da peça avulsa (peca.caboFonte) e vai para a mão
      if (familia === 'psu' && origem) {
        if (origem.tipo === 'pc') { const op = S().obj(origem.pcId); if (op && op.pc && op.pc.caboFonte) { this._mao.caboFonte = op.pc.caboFonte; S().paraTodos(op.id, (x) => { if (x.pc) delete x.pc.caboFonte; }); } }
        else if (origem.tipo === 'objeto' && origem.dados && origem.dados.peca && origem.dados.peca.caboFonte) this._mao.caboFonte = origem.dados.peca.caboFonte;
      }
      this._ligarEntrada(view);
      const cam = view._camera, perto = (rt) => !cam || Math.hypot(rt.grupo.position.x - cam.x, rt.grupo.position.z - cam.z) < 5 || rt.obj.id === pcId;
      if (eng._pcRuntime) eng._pcRuntime.forEach((rt) => {
        if (rt.tipo !== 'desktop' || !perto(rt)) return;
        rt.snaps.filter((s) => s.typeAccepted === familia && !s.isOccupied).forEach((s) => {
          const ok = !C().podeEncaixar(S().dadosPC(rt.obj).pecas, familia, id, s.slot);
          const mk2 = new T.Mesh(new T.SphereGeometry(0.008, 12, 8), new T.MeshBasicMaterial({ color: ok ? 0x22c55e : 0xef4444, transparent: true, opacity: 0.8, depthTest: false }));
          mk2.renderOrder = 10; s.add(mk2); Object.assign(mk2.userData, { snap: s, ok, pcId: rt.obj.id }); this._mao.marcadores.push(mk2);
        });
      });
      this._hud('🖐 ' + ((C().get(familia === 'm2' || familia === 'sata' ? 'armaz' : familia, id) || {}).rotulo || 'Peça') + ' na mão', 'aponte para o lugar dela (ponto verde) e clique ou aperte E · E fora de um encaixe solta a peça no cenário');
    },
    iniciarCabo(view, objId, portaId) {
      this.soltar(true);
      const map = view._map, o = S().obj(objId, map), pt = S().portas(o).find((p) => p.id === portaId); if (!pt) return;
      const exist = S().caboNaPorta(map, objId, portaId);
      if (exist) { S().desconectar(exist.id); if (window.Utils && Utils.toast) Utils.toast('🔌 Cabo ' + S().CONECTORES[exist.tipo].rotulo + ' desconectado de "' + pt.rotulo + '".', { duration: 1800 }); return; }
      this._mao = { tipo: 'cabo', de: { obj: objId, porta: portaId }, conector: pt.tipo, view, malha: null, alvo: null };
      this._ligarEntrada(view);
      this._hud('🔌 Cabo ' + S().CONECTORES[pt.tipo].rotulo + ' na mão (de "' + pt.rotulo + '")', 'mire numa porta compatível (fica verde a ≤ 5 cm) e clique ou aperte E');
    },
    /** Larga o que está na mão. `cancelar` = devolve a peça para onde estava (PC de origem ou objeto avulso). */
    soltar(cancelar) {
      const m = this._mao; if (!m) return; this._mao = null;
      if (m.malha && m.malha.parent) { m.malha.parent.remove(m.malha); descartar378(m.malha); }
      (m.marcadores || []).forEach((k) => { if (k.parent) k.parent.remove(k); k.geometry.dispose(); k.material.dispose(); });
      if (m.bolinha && m.bolinha.parent) { m.bolinha.parent.remove(m.bolinha); m.bolinha.geometry.dispose(); m.bolinha.material.dispose(); }
      this._desligarEntrada(); this._hud(null);
      if (m.tipo === 'pendrive') { if (cancelar) this._devolverPendrive(m); return; }
      if (cancelar && m.tipo === 'peca' && m.origem) {
        if (m.origem.tipo === 'pc' && m.caboFonte) S().paraTodos(m.origem.pcId, (x) => { x.pc = Object.assign({}, x.pc || {}, { caboFonte: m.caboFonte }); });
        if (m.origem.tipo === 'pc') { const r = S().instalar(m.origem.pcId, m.familia, m.id, m.origem.slot, m.sub ? { sub: m.sub } : undefined); if (r && window.Utils) Utils.toast('Não deu para devolver a peça: ' + r, { type: 'error' }); else this._largarSobras(m.view, m.origem.pcId); }
        else if (m.origem.tipo === 'placaAvulsa') this._devolverNaPlaca(m.view, m.origem, m.familia, m.id);   /* [281ª] volta para a placa-mãe avulsa de onde saiu */
        else if (m.origem.tipo === 'objeto') this._recriarObjeto(m.view, m.origem.dados);
        else if (m.origem.tipo === 'externo' && m.origem.desfazer) { try { m.origem.desfazer(); } catch (e) { /* ignora */ } }   /* [297ª] ex.: disco tirado do painel do case de HD */
        if (window.Utils && Utils.toast) Utils.toast('↩ Peça devolvida ao lugar de origem.', { duration: 1500 });
      } else if (cancelar && window.Utils && Utils.toast) Utils.toast(m.tipo === 'cabo' ? '✖ Ligação do cabo cancelada.' : '✖ Cancelado.', { duration: 1400 });
    },
    cancelar() { this.soltar(true); },
    /** [157ª] Pedido: "Ao teclar E, o pendrive deve ser pego e ficar como ghost para onde o raycaster estiver apontando. Ao apontar para próximo de
     *  uma conexão usb do pc, então, deve dar snap, ainda com o ghost. Se teclar E, estando na posição de snap, então, fica conectado ali." */
    segurarPendrive(view, pd) {
      this.soltar(true);
      const map = view._map, eng = view._engine, T = eng.THREE;
      const cabo = S().cabos(map).find((k) => k.direto && (k.a.obj === pd.id || k.b.obj === pd.id));
      if (cabo) { const l = S().cabos(map); l.splice(l.indexOf(cabo), 1); }
      const dados = JSON.parse(JSON.stringify(pd)); this.removerObjeto(view, pd);
      if (cabo) S().atualizar(map, { forcar: true });
      const g = new T.Group(), mat = (cor) => { const m = new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.55, depthTest: false }); return m; };
      const corpo = new T.Mesh(new T.BoxGeometry(0.018, 0.008, 0.045), mat(0xc0392b)); corpo.position.set(0, 0, 0.0105); corpo.userData = { fantasma: true, cor: 0xc0392b };
      const con = new T.Mesh(new T.BoxGeometry(0.012, 0.0045, 0.012), mat(0xc9ccd1)); con.position.set(0, 0, -0.006); con.userData = { fantasma: true, cor: 0xc9ccd1 };
      g.add(corpo, con); g.renderOrder = 12; corpo.renderOrder = 12; con.renderOrder = 12; eng._group.add(g);
      this._mao = { tipo: 'pendrive', view, malha: g, dados, cabo, alvo: null, yaw: objAnguloToRotY(dados.angulo || 0) };   /* [276ª] orientação de quando foi pego */
      this._ligarEntrada(view);
      this._hud('💾 ' + (pd.nome || 'Pendrive') + ' na mão' + (cabo ? ' (desconectado da USB)' : ''), 'aponte para uma porta USB livre (snap a ≤ 5 cm) e aperte E');
      return true;
    },
    _hudDica(t) { const el = document.getElementById('pc-mao-hud'), sp = el && el.querySelector('span'); if (sp && sp.dataset.t !== t) { sp.dataset.t = t; sp.innerHTML = t + ' · <b>Esc / X / Q / botão direito</b> cancelam'; } },
    _largarPendrive(m) {
      const view = m.view, map = view._map, alt = map.alturaPiso || 2.8, d = Object.assign({}, m.dados);
      d.pc = Object.assign({}, d.pc || {}, { plugadoEm: null });
      if (m.alvo) {
        this.soltar(false);
        const nv = this._recriarObjeto(view, Object.assign(d, { x: m.alvo.w.x, y: m.alvo.w.z, elevacao: Math.max(0, m.alvo.w.y - (d.piso || 0) * alt), semY0: true }));
        if (nv && window.PCPerifericos) PCPerifericos.plugarEm(view, nv, m.alvo.o, m.alvo.q, m.alvo.w);
        return;
      }
      const P = m.chao || m.malha.position, piso = Math.max(0, Math.floor((P.y + 0.01) / alt));
      this.soltar(false);
      this._recriarObjeto(view, Object.assign(d, { x: P.x, y: P.z, piso, elevacao: Math.max(0, P.y - piso * alt), semY0: true, angulo: m.yaw != null ? -m.yaw : (view._camera ? -view._camera.yaw : (d.angulo || 0)) }));   /* [276ª] a mesma orientação de quando foi pego */
      if (window.Utils && Utils.toast) Utils.toast('💾 Pendrive deixado onde a mira estava (E para pegar de novo).', { duration: 1600 });
    },
    _devolverPendrive(m) {
      const view = m.view, map = view._map, nv = this._recriarObjeto(view, Object.assign({}, m.dados, { pc: Object.assign({}, m.dados.pc || {}, { plugadoEm: null }) }));
      if (nv && m.cabo && m.dados.pc && m.dados.pc.plugadoEm) { const pl = m.dados.pc.plugadoEm, o = S().obj(pl.obj, map), q = o && S().portas(o).find((x) => x.id === pl.porta); if (q && !S().caboNaPorta(map, o.id, q.id)) PCPerifericos.plugarEm(view, nv, o, q); }
      if (window.Utils && Utils.toast) Utils.toast('↩ Pendrive devolvido.', { duration: 1400 });
    },
    /** Faixa no alto da tela com o que está na mão + botão ✖ Cancelar (clicável quando o ponteiro está solto — Esc solta o ponteiro). */
    _hud(titulo, dica) {
      const v = window.View3D, ct = v && v._container; let el = document.getElementById('pc-mao-hud');
      if (!titulo) { if (el) el.remove(); return; }
      if (!ct) return;
      if (!el) { el = document.createElement('div'); el.id = 'pc-mao-hud'; el.style.cssText = 'position:absolute;left:50%;top:58px;transform:translateX(-50%);z-index:60;display:flex;gap:10px;align-items:center;background:rgba(15,20,28,.92);color:#e8ecf2;border:1px solid #3d7bd9;border-radius:10px;padding:6px 8px 6px 12px;font:13px system-ui,sans-serif;max-width:94vw;box-shadow:0 6px 18px rgba(0,0,0,.4);pointer-events:none'; ct.appendChild(el); }
      /* [378ª] o aviso ficava em cima do alto do gabinete e engolia o clique (fonte e unidade de CD não voltavam ao lugar): só o botão recebe clique, e no "Mexer nas peças" ele vai para o canto */
      if (window.GabineteMexer375 && GabineteMexer375.ativo && ct.clientWidth > 860) Object.assign(el.style, { left: '12px', transform: 'none', maxWidth: '270px' });
      el.innerHTML = `<div><b>${titulo}</b><br><span style="color:#aab4c3;font-size:12px">${dica} · <b>Esc / X / Q / botão direito</b> cancelam</span></div><button type="button" class="btn sm" id="pc-mao-cancelar" style="pointer-events:auto;background:#b42318;color:#fff;border:0;border-radius:7px;padding:5px 10px;cursor:pointer" title="Cancelar a operação (a peça volta para onde estava)">✖ Cancelar</button>`;
      el.querySelector('#pc-mao-cancelar').onclick = (e) => { e.stopPropagation(); this.cancelar(); };
    },
    _ligarEntrada(view) {
      this._desligarEntrada();
      const cv = view._engine && view._engine.renderer && view._engine.renderer.domElement; if (!cv) return;
      // O "Ver em 3D" mira pelo CENTRO da tela com o ponteiro travado (pointer lock) e age no evento 'click' do canvas: com algo na mão, o 'click'
      // (fase de captura) é nosso; sem o ponteiro travado, o clique fica com o 3D (ele trava o ponteiro de novo). Esc solta o ponteiro E cancela.
      const travado = () => document.pointerLockElement === cv;
      const mv = (e) => { const r = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329()) || cv.getBoundingClientRect()); /* [375ª J] com resolução personalizada + "Caber" a imagem não ocupa o canvas inteiro: a peça na mão ficava longe do ponteiro */ this._ndc = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1) }; };
      const md = (e) => { if (!this._mao) return; if (e.button === 2) { e.preventDefault(); e.stopImmediatePropagation(); this.cancelar(); return; } if (e.button === 0 && travado()) { e.stopImmediatePropagation(); } };
      const ck = (e) => { if (!this._mao || !travado()) return; e.preventDefault(); e.stopImmediatePropagation(); this._cliqueMao(); };
      const kd = (e) => { if (!this._mao) return; if (['Escape', 'Backspace', 'KeyX', 'KeyQ'].indexOf(e.code) >= 0 && !(e.target && /input|textarea|select/i.test(e.target.tagName))) { e.preventDefault(); e.stopImmediatePropagation(); this.cancelar(); } else if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this._cliqueMao(true); } };
      const cm = (e) => { if (this._mao) { e.preventDefault(); e.stopImmediatePropagation(); } };
      cv.addEventListener('mousemove', mv, true); cv.addEventListener('mousedown', md, true); cv.addEventListener('click', ck, true); window.addEventListener('keydown', kd, true); cv.addEventListener('contextmenu', cm, true);
      this._entrada = { cv, mv, md, ck, kd, cm };
    },
    _desligarEntrada() { const e = this._entrada; if (!e) return; e.cv.removeEventListener('mousemove', e.mv, true); e.cv.removeEventListener('mousedown', e.md, true); e.cv.removeEventListener('click', e.ck, true); window.removeEventListener('keydown', e.kd, true); e.cv.removeEventListener('contextmenu', e.cm, true); this._entrada = null; },
    _atualizarMao(view) {
      const m = this._mao, eng = view._engine, T = eng.THREE, r = this.raioDaView(view);
      const O = new T.Vector3(r.origin.x, r.origin.y, r.origin.z), D = new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize();
      const pontoNoRaio = (P) => { const t = Math.max(0.05, P.clone().sub(O).dot(D)); return O.clone().addScaledVector(D, t); };
      if (m.tipo === 'peca') {
        let melhor = null;
        if (!m.raio0) m.raio0 = { O: O.clone(), D: D.clone() }; const parada = O.distanceTo(m.raio0.O) < 0.01 && D.dot(m.raio0.D) > 0.99998;   /* mira ainda onde a peça foi pega (≈ 4 pixels) */
        /* [378ª] "Testes abrir, trocar peças": o ponto do encaixe da placa-mãe fica num canto dela, e só valia a menos de 5 cm dele — quem tirava a
           placa clicando no meio não conseguia pôr de volta no mesmo lugar. Agora o encaixe pega quando a mira passa pelo espaço que a peça ocupa
           encaixada (até 2 cm dele e a 3 m da câmera), ou a 5 cm do ponto. Com vários na mira (slots de memória lado a lado), vale o que ela
           atravessa primeiro; empatando (placas de vídeo em slots vizinhos), o de ponto mais perto. */
        const raio = new T.Ray(), inv = new T.Matrix4(), meio = new T.Vector3(), a1 = new T.Vector3(), b1 = new T.Vector3();
        const noLugar = (s) => { if (!m.caixa) return null; inv.copy(s.matrixWorld).invert(); raio.set(O, D).applyMatrix4(inv); if (raio.intersectBox(m.caixa, a1)) return { db: 0, t: a1.distanceTo(raio.origin) }; m.caixa.getCenter(meio); b1.copy(meio); for (let i = 0; i < 4; i++) { raio.closestPointToPoint(b1, a1); m.caixa.clampPoint(a1, b1); } return { db: a1.distanceTo(b1), t: a1.distanceTo(raio.origin) }; };
        const antes = (p, q) => (Math.abs(p.db - q.db) > 0.002 ? p.db < q.db : Math.abs(p.t - q.t) > 0.002 ? p.t < q.t : p.d < q.d);
        (m.marcadores || []).forEach((k) => {
          if (!k.userData.ok) return; k.material.color.setHex(0x22c55e); k.scale.setScalar(1); const w = new T.Vector3(); k.userData.snap.getWorldPosition(w); const d = pontoNoRaio(w).distanceTo(w), l = noLugar(k.userData.snap) || { db: d, t: w.distanceTo(O) };
          const deLa = !!(m.origem && m.origem.tipo === 'pc' && m.origem.pcId === k.userData.pcId && m.origem.slot === k.userData.snap.slot); if (!(deLa && parada) && d >= 0.05 && !(l.db < 0.02 && l.t < 3)) return; const c = { s: k.userData.snap, d, w, db: l.db, t: l.t, pcId: k.userData.pcId };
          if (deLa) c.db = parada ? -1 : Math.max(0, c.db - 0.005);   /* tirar e clicar de novo sem mexer o mouse devolve ao mesmo slot; mexendo, o de onde ela saiu ainda puxa um pouco */
          if (!melhor || antes(c, melhor)) melhor = c;
        });
        if (melhor) {
          m.ext297 = null;
          // ≤ 5 cm de um encaixe compatível: a peça "gruda" (mesma pose do encaixe) e o marcador cresce
          melhor.s.updateMatrixWorld(true); melhor.s.matrixWorld.decompose(m.malha.position, m.malha.quaternion, m.malha.scale); m.snap = melhor.s; m.snapPc = melhor.pcId;
          if (m.peca) { m.peca.rotation.set(0, 0, 0); m.peca.position.set(0, 0, 0); }   /* [276ª] no encaixe: pose do encaixe */
          const mk = (m.marcadores || []).find((k) => k.userData.snap === melhor.s); if (mk) { mk.material.color.setHex(0xa3ff7a); mk.scale.setScalar(1.8); }
        } else {
          /* [297ª] encaixes externos (PCSim3D.encaixesExternos: fn(m, view) → [{ w, q, rotulo, aplicar() }]) — a ≤ 4 cm do raio */
          m.ext297 = null;
          (this.encaixesExternos || []).forEach((fn) => { let lst = []; try { lst = fn(m, view) || []; } catch (e) { lst = []; } lst.forEach((a) => { const d = pontoNoRaio(a.w).distanceTo(a.w); if ((d < 0.04 || (a.dentro && a.dentro(O, D))) && (!m.ext297 || d < m.ext297.d)) m.ext297 = Object.assign({ d }, a); }); });   /* [378ª] dentro(O, D): a mira passa pelo lugar da peça */
          if (m.ext297) { m.malha.position.copy(m.ext297.w); if (m.ext297.q) m.malha.quaternion.copy(m.ext297.q); m.malha.scale.set(1, 1, 1); if (m.peca && m.livre) { m.peca.rotation.copy(m.livre.rot); m.peca.position.set(0, 0, 0); } this._hudDica('🟢 ' + m.ext297.rotulo + ' — aperte E (ou clique) para encaixar'); return; }
          m.snap = null; m.snapPc = null; const rt = eng._pcRuntime && eng._pcRuntime.get(m.pcId);
          const dist = rt ? Math.min(0.9, Math.max(0.3, O.distanceTo(rt.grupo.position) * 0.8)) : 0.55;
          if (m.yaw == null) m.yaw = Math.atan2(-D.x, -D.z);   /* [276ª] peça nova (da bancada): orientação de quando apareceu na mão, fixa daí em diante */
          m.malha.position.copy(O).addScaledVector(D, dist); m.malha.rotation.set(0, m.yaw, 0); m.malha.scale.set(1, 1, 1);
          if (m.peca && m.livre) { m.peca.rotation.copy(m.livre.rot); m.peca.position.copy(m.livre.pos); }
          if (window.Interacao && Interacao.limiteParede) { const d9 = Interacao.limiteParede(eng, O, D, dist, Interacao.meiaDe(T, m.malha, m.yaw)); if (d9 < dist) m.malha.position.copy(O).addScaledVector(D, d9); }   /* [379ª] não entra na parede */
        }
      } else if (m.tipo === 'pendrive') {
        // [157ª] fantasma onde a mira bate (mesa, chão…); perto (≤ 5 cm do raio) de uma USB livre de um computador: snap na porta (verde)
        const map = view._map; let alvo = null;
        (map.objects || []).forEach((o) => { if (!S().HOSTS[S().classeDe(o.tipo)]) return; S().portas(o).forEach((q) => {
          if (q.tipo !== 'usb' || q.ativa === false || S().caboNaPorta(map, o.id, q.id)) return; const w = S().posPorta(map, o, q.id); if (!w) return;
          const W = new T.Vector3(w.x, w.y, w.z), d = pontoNoRaio(W).distanceTo(W); if (d < 0.05 && W.distanceTo(O) < 3 && (!alvo || d < alvo.d)) alvo = { o, q, w, d };
        }); });
        m.alvo = alvo;
        if (alvo) { m.malha.position.set(alvo.w.x, alvo.w.y, alvo.w.z); m.malha.rotation.set(0, Math.atan2(alvo.w.nx, alvo.w.nz), 0); }
        else {
          const rc = new T.Raycaster(O, D, 0, 4), hit = rc.intersectObjects((eng._pickMeshes || []).filter((x) => x.visible !== false), false)[0];
          m.chao = hit ? hit.point.clone() : O.clone().addScaledVector(D, 0.6);
          m.malha.position.copy(m.chao).add(new T.Vector3(0, hit ? 0.005 : 0, 0)); m.malha.rotation.set(0, m.yaw != null ? m.yaw : Math.atan2(-D.x, -D.z), 0);   /* [276ª] */
        }
        m.malha.traverse((x) => { if (x.isMesh && x.userData.fantasma) x.material.color.setHex(alvo ? 0x22c55e : x.userData.cor); });
        this._hudDica(alvo ? '🟢 Encaixe em "' + alvo.q.rotulo + '" de ' + (alvo.o.nome || 'computador') + ' — aperte E (ou clique) para conectar' : 'aponte para uma porta USB livre de um computador (snap a ≤ 5 cm) · E fora de uma porta deixa o pendrive onde a mira está');
      } else if (m.tipo === 'cabo') {
        const map = view._map, A = S().posPorta(map, S().obj(m.de.obj, map), m.de.porta);
        let alvo = null;
        (map.objects || []).forEach((o) => { if (!(S().classeObj ? S().classeObj(o) : S().classeDe(o.tipo))) return; S().portas(o).forEach((pt) => {
          if (pt.tipo !== m.conector || (o.id === m.de.obj)) return; const w = S().posPorta(map, o, pt.id); if (!w) return; const W = new T.Vector3(w.x, w.y, w.z), d = pontoNoRaio(W).distanceTo(W);
          if (d < 0.05 && (!alvo || d < alvo.d)) alvo = { obj: o.id, porta: pt.id, d, W, motivo: S().validarCabo(map, m.de, { obj: o.id, porta: pt.id }) };
        }); });
        m.alvo = alvo;
        let dF = Math.max(0.35, Math.min(1.5, O.distanceTo(new T.Vector3(A.x, A.y, A.z)))); if (!alvo && window.Interacao && Interacao.limiteParede) dF = Interacao.limiteParede(eng, O, D, dF, null);   /* [379ª] a ponta solta do cabo também para na parede */
        const fim = alvo ? alvo.W.clone() : O.clone().addScaledVector(D, dF);
        const pts = [new T.Vector3(A.x, A.y, A.z), new T.Vector3(A.x + A.nx * 0.05, A.y - 0.02, A.z + A.nz * 0.05), new T.Vector3((A.x + fim.x) / 2, Math.min(A.y, fim.y) - 0.08, (A.z + fim.z) / 2), fim];
        const k = S().CONECTORES[m.conector];
        if (m.malha) { eng._group.remove(m.malha); descartar378(m.malha); }
        const gc = new T.Group(); gc.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 32, k.raio, 6, false), new T.MeshLambertMaterial({ color: k.cor })));
        const pl = plugue(T, m.conector, false), dir = fim.clone().sub(pts[2]).normalize(); pl.position.copy(fim); pl.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir.negate()); gc.add(pl);   // o terminal vai na ponta solta
        m.malha = gc; eng._group.add(gc);
        if (!m.bolinha) { m.bolinha = new T.Mesh(new T.SphereGeometry(0.009, 12, 8), new T.MeshBasicMaterial({ color: 0x22c55e, depthTest: false, transparent: true, opacity: 0.9 })); m.bolinha.renderOrder = 10; eng._group.add(m.bolinha); }
        m.bolinha.visible = !!alvo; if (alvo) { m.bolinha.position.copy(alvo.W); m.bolinha.material.color.setHex(alvo.motivo ? 0xef4444 : 0x22c55e); }
      }
    },
    /** Clique (ou E) com algo na mão. Peça: encaixa no SnapPoint verde; com E e longe de um encaixe, solta a peça no cenário (vira objeto avulso). */
    _cliqueMao(porTeclaE) {
      const m = this._mao; if (!m) return;
      const toast = (s, ty) => { if (window.Utils && Utils.toast) Utils.toast(s, { type: ty || 'ok', duration: 2400 }); };
      if (m.tipo === 'peca') {
        if (!m.snap && m.ext297) { const a = m.ext297; m.origem = null; this.soltar(false); try { a.aplicar(); } catch (e) { console.warn('[297ª] encaixe externo', e); } return; }   /* [297ª] encaixes de outros módulos (ex.: SATA do painel do case de HD) */
        if (!m.snap) { if (porTeclaE) { if (this._porNaPlacaAvulsa(m)) return; this._largarNoCenario(m); return; } toast('Aponte para o lugar da peça (ponto verde) para encaixar — ou aperte E para soltá-la no cenário.', 'error'); return; }
        const pcId = m.snapPc || m.pcId, o = S().obj(pcId);
        if (o && !S().dadosPC(o).tampaAberta && m.familia !== 'sata' && m.familia !== 'espelho') S().gravarPC(pcId, { tampaAberta: true }, { rebuild: false });
        if (m.familia === 'psu' && m.caboFonte && o) S().paraTodos(pcId, (x) => { x.pc = Object.assign({}, x.pc || {}, { caboFonte: m.caboFonte }); });   // [157ª] religa o cabo que veio junto
        const motivo = S().instalar(pcId, m.familia, m.id, m.snap.slot, m.sub ? { sub: m.sub } : undefined);
        if (!motivo) this._largarSobras(m.view, pcId);   /* [281ª] peças da placa que não couberam neste PC voltam ao cenário */
        if (motivo) { if (m.familia === 'psu' && o) S().paraTodos(pcId, (x) => { if (x.pc) delete x.pc.caboFonte; }); toast(motivo, 'error'); return; }
        const rot = m.snap.rotulo; this._mao.origem = null; this.soltar(false); toast('✔ Encaixado: ' + rot);
      } else if (m.tipo === 'pendrive') {
        this._largarPendrive(m);
      } else if (m.tipo === 'cabo') {
        if (!m.alvo) { toast('Mire numa porta compatível (≤ 5 cm) para conectar.', 'error'); return; }
        if (m.alvo.motivo) { toast(m.alvo.motivo, 'error'); return; }
        const r = S().conectar(m.de, { obj: m.alvo.obj, porta: m.alvo.porta }); if (!r.ok) { toast(r.motivo, 'error'); return; }
        this.soltar(false);
      }
    },
    /** [276ª] Pose da peça "livre" na mão = a da peça avulsa no cenário (deitada, base em y = 0, centrada) — a mesma conta de construirPecaAvulsa. */
    /** [378ª] caixa da peça na pose do encaixe (nas coordenadas do próprio encaixe): serve para o encaixe pegar em qualquer ponto do lugar dela */
    _caixaNoEncaixe(T, g, familia) {
      if (familia === 'psu') return new T.Box3(new T.Vector3(-0.075, -0.043, -0.07), new T.Vector3(0.075, 0.043, 0.07));   /* só o corpo: na mão ela leva os chicotes pendurados */
      const p0 = g.position.clone(), r0 = g.rotation.clone(), b = new T.Box3(), q = new T.Box3(), M = new T.Matrix4(), inv = new T.Matrix4();
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
      g.traverse((m) => { if (!m.isMesh || !m.geometry) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(q.copy(m.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld))); });
      g.position.copy(p0); g.rotation.copy(r0); g.updateMatrixWorld(true);
      return b.isEmpty() ? null : b;
    },
    _poseLivre(T, g, familia) {
      const rot = new T.Euler(['ram', 'placaMae', 'gpu', 'nic', 'cpu', 'm2', 'cooler'].indexOf(familia) >= 0 ? 0 : familia === 'espelho' ? -Math.PI / 2 : 0, 0, ['ram', 'placaMae', 'gpu', 'nic', 'cpu', 'm2', 'cooler'].indexOf(familia) >= 0 ? -Math.PI / 2 : 0);
      const piv = new T.Group(), r0 = g.rotation.clone(), p0 = g.position.clone(), pai = g.parent; piv.add(g); g.rotation.copy(rot); g.position.set(0, 0, 0); piv.updateMatrixWorld(true);
      const bb = new T.Box3().setFromObject(piv), c = bb.getCenter(new T.Vector3()), pos = new T.Vector3(-c.x, -bb.min.y, -c.z);
      piv.remove(g); g.rotation.copy(r0); g.position.copy(p0); if (pai) pai.add(g);
      return { rot, pos };
    },
    /** Solta a peça na superfície mirada (mesa, chão…) como objeto avulso do cenário (tipo pc_peca_*). */
    _largarNoCenario(m) {
      const view = m.view, eng = view._engine, T = eng.THREE, r = this.raioDaView(view), map = view._map;
      const rc = new T.Raycaster(new T.Vector3(r.origin.x, r.origin.y, r.origin.z), new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize(), 0, 4);
      const hit = rc.intersectObjects((eng._pickMeshes || []).filter((x) => x.visible !== false), false).find((h) => h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.5);
      const alt = (map.alturaPiso || 2.8), cam = view._camera;
      let px, pz, py;
      if (hit) { px = hit.point.x; pz = hit.point.z; py = hit.point.y; }
      else { const d = 0.8; px = r.origin.x + r.dir.x * d; pz = r.origin.z + r.dir.z * d; py = Math.floor(((cam && cam.y) || 1.6) / alt) * alt; }
      const piso = Math.max(0, Math.floor((py + 0.01) / alt)), tipo = TIPO_DA_FAMILIA[m.familia] && TIPO_DA_FAMILIA[m.familia](m.id);
      if (!tipo) { this.soltar(true); return; }
      m.origem = null; this.soltar(false);
      this._recriarObjeto(view, { tipo, x: px, y: pz, piso, elevacao: Math.max(0, py - piso * alt), semY0: true, angulo: m.yaw != null ? -m.yaw : (cam ? -cam.yaw : 0), peca: Object.assign({ familia: m.familia, id: m.id }, m.caboFonte ? { caboFonte: m.caboFonte } : {}, m.sub ? { sub: m.sub } : {}, m.recortes ? { recortes: m.recortes } : {}),   /* [297ª] o espelho guarda os recortes */ nome: (C().get(m.familia === 'm2' || m.familia === 'sata' ? 'armaz' : m.familia, m.id) || {}).rotulo });   /* [281ª] a placa leva as peças */
      if (window.Utils && Utils.toast) Utils.toast('📦 Peça deixada no cenário (pegue de novo com E).', { duration: 1800 });
    },
    /** [281ª] Peças da placa que não couberam no PC (motivo em PCSim._sobrasInstalacao) → deixadas no chão ao lado do PC (não somem). */
    _largarSobras(view, pcId) {
      const sb = S()._sobrasInstalacao; S()._sobrasInstalacao = null; if (!sb || !sb.itens.length || !view) return;
      const o = S().obj(pcId); if (!o) return;
      sb.itens.forEach((it, i) => { const tipo = TIPO_DA_FAMILIA[it.familia] && TIPO_DA_FAMILIA[it.familia](it.id); if (!tipo) return; this._recriarObjeto(view, { tipo, x: (o.x || 0) + 0.35 + i * 0.12, y: (o.y || 0), piso: o.piso || 0, elevacao: +o.elevacao || 0, semY0: true, angulo: o.angulo || 0, peca: { familia: it.familia, id: it.id }, nome: (C().get(it.familia === 'm2' ? 'armaz' : it.familia, it.id) || {}).rotulo }); });
      if (window.Utils && Utils.toast) Utils.toast('📦 ' + sb.itens.length + ' peça(s) da placa não couberam neste PC (' + sb.itens.map((x) => x.motivo).join('; ') + ') e ficaram ao lado dele.', { type: 'error', duration: 4200 });
    },
    /** [281ª] placa-mãe AVULSA (fora do PC): E numa peça dela tira a peça para a mão; com uma peça na mão, E mirando a placa a encaixa. */
    _placaAvulsaMirada(view) {
      const eng = view._engine, T = eng.THREE, r = this.raioDaView(view), rc = new T.Raycaster(new T.Vector3(r.origin.x, r.origin.y, r.origin.z), new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize(), 0, 3);
      let melhor = null; (eng._pcRuntime || new Map()).forEach((rt) => { if (rt.tipo !== 'peca' || !rt.obj || rt.obj.tipo !== 'pc_peca_mb') return; const h = rc.intersectObject(rt.grupo, true)[0]; if (h && (!melhor || h.distance < melhor.h.distance)) melhor = { rt, h }; });
      return melhor;
    },
    tirarDaPlacaAvulsa(view) {
      const alvo = this._placaAvulsaMirada(view); if (!alvo) return false;
      const pt = alvo.h.object.userData && alvo.h.object.userData.pcParte; if (!pt || pt.indexOf('sub:') !== 0) return false;
      const [, fam, sl] = pt.split(':'), o = alvo.rt.obj, sub = JSON.parse(JSON.stringify((o.peca && o.peca.sub) || {})), slot = +sl;
      const id = Array.isArray(sub[fam]) ? sub[fam][slot] : sub[fam]; if (!id) return false;
      if (fam === 'cpu' && sub.cooler) { if (window.Utils) Utils.toast('Tire o cooler antes do processador.', { type: 'error' }); return true; }
      if (Array.isArray(sub[fam])) sub[fam][slot] = null; else sub[fam] = null;
      this._gravarSubAvulsa(view, o, sub);
      this.segurar(view, null, fam, id, { tipo: 'placaAvulsa', objId: o.id, familia: fam, slot });
      return true;
    },
    _gravarSubAvulsa(view, o, sub) {
      o.peca = Object.assign({}, o.peca || {}, { sub }); S().mapas().forEach((mp) => { const x = (mp.objects || []).find((q) => q.id === o.id); if (x) x.peca = o.peca; });
      try { if (view._engine && view._engine.rebuildObjectIncremental) view._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ }
      if (window.DB) DB.saveMap(view._map);
    },
    _devolverNaPlaca(view, origem, fam, id) {
      const o = (view._map.objects || []).find((q) => q.id === origem.objId); if (!o) return;
      const sub = JSON.parse(JSON.stringify((o.peca && o.peca.sub) || {})); if (Array.isArray(sub[fam]) || ['ram', 'm2', 'nic'].indexOf(fam) >= 0) { sub[fam] = Array.isArray(sub[fam]) ? sub[fam] : []; sub[fam][origem.slot] = id; } else sub[fam] = id;
      this._gravarSubAvulsa(view, o, sub);
    },
    _porNaPlacaAvulsa(m) {
      if (['cpu', 'cooler', 'ram', 'm2', 'gpu', 'nic'].indexOf(m.familia) < 0) return false;
      const view = m.view, alvo = this._placaAvulsaMirada(view); if (!alvo) return false;
      const o = alvo.rt.obj, mbId = o.peca && o.peca.id; if (!C().get('placaMae', mbId)) return false;
      const sub = JSON.parse(JSON.stringify((o.peca && o.peca.sub) || {})), p = C().normalizar(Object.assign({ gabinete: 'gab_full_eatx', placaMae: mbId }, sub));
      const arr = Array.isArray(p[m.familia]), slot = arr ? p[m.familia].indexOf(null) : 0;
      if (arr && slot < 0) { if (window.Utils) Utils.toast('Sem slot livre para ' + m.familia + ' nesta placa.', { type: 'error' }); return true; }
      if (!arr && p[m.familia]) { if (window.Utils) Utils.toast('Esta placa já tem ' + m.familia + '.', { type: 'error' }); return true; }
      const mot = C().podeEncaixar(p, m.familia, m.id, slot); if (mot) { if (window.Utils) Utils.toast(mot, { type: 'error' }); return true; }
      if (arr) { p[m.familia][slot] = m.id; sub[m.familia] = p[m.familia]; } else sub[m.familia] = m.id;
      m.origem = null; this.soltar(false); this._gravarSubAvulsa(view, o, sub);
      if (window.Utils) Utils.toast('✔ Encaixado na placa-mãe (fora do PC).', { duration: 1600 });
      return true;
    },
    /** Cria (ou recria) um objeto do mapa a partir de `dados` e o monta no 3D sem reconstruir a cena. */
    _recriarObjeto(view, dados) {
      if (!view || !view._map || !window.Mapping) return null;
      const { tipo, x, y, ...ex } = dados; delete ex.id;
      const o = Mapping.addObject(view._map, x, y, tipo, ex); Object.assign(o, { elevacao: dados.elevacao, semY0: true, piso: dados.piso || 0, angulo: dados.angulo || 0 });
      if (view._afterObjectAddedIncremental) view._afterObjectAddedIncremental(o); else if (window.DB) DB.saveMap(view._map);
      try { if (window.MapView && MapView._externoMudou) MapView._externoMudou(); } catch (e) { /* ignora */ }
      return o;
    },
    /** Tira um objeto do mapa (2D e 3D) e da cena 3D, com dispose — usado ao pegar uma peça avulsa. */
    removerObjeto(view, obj) {
      const eng = view._engine;
      if (eng && eng._group) {
        const eDeste = (n) => n && n.userData && n.userData.pick && n.userData.pick.ref === obj;
        eng._group.children.filter((n) => { let a = eDeste(n); if (!a && n.traverse) n.traverse((x) => { if (eDeste(x)) a = true; }); return a; }).forEach((n) => { eng._group.remove(n); descartar378(n); });
        eng._pickMeshes = (eng._pickMeshes || []).filter((x) => !eDeste(x)); eng.pickables = (eng.pickables || []).filter((p) => p.ref !== obj);
      }
      S().mapas().forEach((mp) => { const i = (mp.objects || []).findIndex((x) => x.id === obj.id); if (i >= 0) mp.objects.splice(i, 1); });
      if (window.DB) DB.saveMap(view._map);
      try { if (window.MapView && MapView._externoMudou) MapView._externoMudou(); } catch (e) { /* ignora */ }
    },
    /** Pega a peça avulsa `obj` (pc_peca_*) do cenário para a mão. */
    pegarAvulsa(view, obj) {
      const pc = obj.peca || PECAS_OBJ[obj.tipo] || {}, familia = pc.familia || (PECAS_OBJ[obj.tipo] || {}).familia, id = pc.id || (PECAS_OBJ[obj.tipo] || {}).id; if (!familia || !id) return false;
      const dados = JSON.parse(JSON.stringify(obj)); this.removerObjeto(view, obj);
      this.segurar(view, null, familia, id, { tipo: 'objeto', dados });
      return true;
    },
    /** Tecla E (gancho no teclado do 3D, antes da sistemática de rede): pega peça avulsa mirada, retira peça de um PC aberto, ou pega o cabo da porta mirada. */
    teclaE(view) {
      if (this._mao || !view._engine || !view._camera) return false;
      if (window.GabineteMexer375 && GabineteMexer375.cuidaDoE(view)) return false;   /* [375ª J] gabinetes: a lista do E (js/pc/gabinete-mexer-375.js) */
      /* [378ª] pedido: "fazer ligações". O E usava a caixa de cada aparelho (pickFromRay): mirando a porta do teclado por cima das caixas de som, ele
         pegava o cabo DELAS, e uma parede no caminho não segurava a mira. Agora vale a mesma mira por malha que escreve a dica na tela
         (Interacao.mira); a caixa só entra quando a mira não toca em nenhum objeto, e nunca através do que está na frente. */
      const eng = view._engine, ray = eng.centerRay(view._camera), mi = window.Interacao && Interacao.mira ? Interacao.mira(view, 3.2) : null; let o = mi && mi.obj;
      if (!o) {
        const hit = eng.pickFromRay(ray.origin, ray.dir); if (!hit || hit.type !== 'object' || !hit.ref || !hit.pos) return false;
        const d = Math.hypot(hit.pos.x - ray.origin.x, (hit.pos.y || 0) - ray.origin.y, hit.pos.z - ray.origin.z); if (d > 3.2 || (mi && d > mi.dist + 0.4)) return false; o = hit.ref;
      }
      if (o.tipo === 'pc_peca_mb' && o.peca && o.peca.sub && this.tirarDaPlacaAvulsa(view)) return true;   /* [281ª] E numa peça da placa avulsa: tira só a peça */
      if (PECAS_OBJ[o.tipo]) return this.pegarAvulsa(view, o);
      if (S().classeDe(o.tipo) && S().classeDe(o.tipo) !== 'tomada') return this.trataClique3D(o.tipo, o, { view3d: view, map: view._map, tecla: 'E' });
      if (S().classeDe(o.tipo) === 'tomada' || (S().reguaDe && S().reguaDe(o)) || (window.EletricaDisp && EletricaDisp.tem(o))) {   /* [222ª] régua (bancada): E inicia o cabo na tomada/entrada mirada */
        const ps = S().portas(o); if (!ps.length) return false;
        let melhor = null; ps.forEach((pt) => { const w = S().posPorta(view._map, o, pt.id); if (!w) return; const vx = w.x - ray.origin.x, vy = w.y - ray.origin.y, vz = w.z - ray.origin.z, t = vx * ray.dir.x + vy * ray.dir.y + vz * ray.dir.z, d = Math.hypot(vx - ray.dir.x * t, vy - ray.dir.y * t, vz - ray.dir.z * t); if (!melhor || d < melhor.d) melhor = { pt, d }; });
        if (melhor && S().reguaDe && S().reguaDe(o) && melhor.d > 0.08) return false;   /* [222ª] bancada: só mirando perto de uma tomada/entrada (senão o E fica para as gavetas e botões) */
        if (melhor) { this.iniciarCabo(view, o.id, melhor.pt.id); return true; }
      }
      return false;
    },
  };
  PCSim3D._aplicarInterior350 = aplicarInterior350;
  PCSim3D._fabricaMat378 = fabricaMat;
  PCSim3D._finalizar357 = (engine, obj, g, rt, dim) => finalizar(engine, obj, g, rt, dim);   /* [357ª] o mini PC monta o próprio grupo e registra por aqui */
  window.PCSim3D = PCSim3D;

  // ───────────────────────── registro dos tipos ─────────────────────────
  const reg = (tipo, fn) => window.ObjectTypes && ObjectTypes.register(tipo, {
    malhaPropria: () => true,
    matchesMesh3D: (obj) => obj.tipo === tipo,
    buildMesh3D(engine, obj, perfil, baseY, wf, cw) { fn(engine, obj, perfil, baseY, wf, cw); },
    // a COR do objeto (painel de propriedades) pinta só a carcaça — portas, ventoinhas, peças, LEDs e tela mantêm as cores próprias
    aplicarMaterial(engine, obj, nodes) {
      if (typeof obj.cor !== 'string' || !/^#[0-9a-fA-F]{3,8}$/.test(obj.cor)) return;
      if (['#1d1f23', '#15171a', '#16171a', '#141517', '#0d0e10'].indexOf(obj.cor.toLowerCase()) >= 0 && (obj.tipo === 'pc_gabinete' || obj.tipo === 'workstation' || obj.tipo === 'pc_escritorio' || obj.tipo === 'pc_casa' || obj.tipo === 'pc_casa_preto')) return;   // [154ª] cor padrão do perfil: vale a cor do modelo de gabinete
      if (PECAS_OBJ[obj.tipo]) return;
      (nodes || []).forEach((n) => n && n.traverse && n.traverse((m) => { if (m.isMesh && (m.userData.pcParte === 'carcaca' || m.userData.pcParte === 'shroud') && m.material && m.material.color && !m.material.map && !m.material.transparent) m.material.color.set(obj.cor); }));
    },
  });
  Object.keys(PECAS_OBJ).forEach((k) => reg(k, construirPecaAvulsa));   // [154ª] peças avulsas
  reg('pc_gabinete', construirDesktop); reg('workstation', construirDesktop); reg('pc_escritorio', construirDesktop); reg('pc_casa', construirDesktop); reg('pc_casa_preto', construirDesktop); reg('pc_antigo', construirDesktop); reg('pc_laboratorio', construirDesktop); reg('pc_laboratorio_atx', construirDesktop);; reg('pc_mini', (...a) => ((window.MiniPC357 && MiniPC357.construir) || construirDesktop)(...a));   /* [357ª] mini PC */ ['pc_monitor_s16', 'pc_monitor_a16', 'pc_monitor_a20', 'pc_monitor_h17'].forEach((t) => reg(t, construirMonitor));   /* [350ª] */   /* [296ª] */   /* [281ª] */   /* [167ª] [263ª] */ reg('pc_monitor', construirMonitor); reg('notebook', construirNotebook);

  // ganchos na engine: cena (re)montada → cabos refeitos; clique 3D → PC decide primeiro
  if (window.Engine3D && Engine3D.prototype && !Engine3D.prototype._pcHook) {
    Engine3D.prototype._pcHook = true;
    const ss = Engine3D.prototype.setScene;
    if (typeof ss === 'function') Engine3D.prototype.setScene = function (...a) { if (this._pcRuntime) this._pcRuntime.clear(); this._pcCabosMeshes = []; PCSim3D.marcarCabos(); return ss.apply(this, a); };
    const ro = Engine3D.prototype.rebuildObjectIncremental;
    if (typeof ro === 'function') Engine3D.prototype.rebuildObjectIncremental = function (o, ...a) { const r = ro.call(this, o, ...a); if (o && S() && S().classeDe(o.tipo)) PCSim3D.marcarCabos(); return r; };
  }
  // [154ª] tecla E — MESMA sistemática do rack/switch ("Redes de Computadores"): E pega a peça avulsa mirada (ou retira a peça mirada de um PC
  // aberto, ou pega o cabo da porta mirada); com algo na mão, E encaixa/conecta (ou solta a peça no cenário). Só depois cai na tecla E da rede.
  function ganchoTeclaE() {
    const V = window.View3D; if (!V || typeof V._redeTeclas !== 'function' || V._pcTeclaE) return !!V;
    const orig = V._redeTeclas; V._pcTeclaE = true;
    V._redeTeclas = function (e) {
      try { if (e.code === 'KeyE' && !e.repeat && document.pointerLockElement && !PCSim3D._mao && !this._redeCargaSt && !this._caboLigSt && !this._buildTool && PCSim3D.teclaE(this)) { e.preventDefault(); return true; } } catch (err) { console.warn('[PC] tecla E:', err); }
      return orig.call(this, e);
    };
    return true;
  }
  if (!ganchoTeclaE()) document.addEventListener('DOMContentLoaded', ganchoTeclaE);
  if (window.ObjectAssets && ObjectAssets.dispatchClick3D && !ObjectAssets._pcSim) {
    const orig = ObjectAssets.dispatchClick3D.bind(ObjectAssets);
    ObjectAssets.dispatchClick3D = function (chave, entity, ctx) { try { if (PCSim3D.trataClique3D(chave, entity, ctx)) return true; } catch (e) { console.warn('[PC] clique 3D:', e); } return orig(chave, entity, ctx); };
    ObjectAssets._pcSim = true;
  }
})();
