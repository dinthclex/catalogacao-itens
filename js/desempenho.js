/* =====================================================================================================================
 * js/desempenho.js — [292ª rodada, 26/10/2026] TRAVADAS AO VOLTAR A ANDAR + FPS BAIXO COM POUCOS TRIÂNGULOS — window.Desempenho292.
 *
 * Pedidos (sobre desempenho): "Verifique o que está causando gargalos quando se para por algum tempo e, depois, se movimenta novamente, trava
 * bem nesta hora. Deve ter alguma coisa haver com o processo de montagem do cenário em segundo plano. [...] Fiz os testes nas rampas próximo
 * das coordenadas: x, 57; y, 5; z, -49." e "No mapa de teste ficava a 9fps com 3232 Triângulos [...] Pesquise sobre otimização da threejs no
 * navegador [...] Implemente as alterações de otimização no nosso projeto".
 *
 * O QUE FOI MEDIDO (mapa IF-mapa, configuração 3D do usuário, testes headless com o laço do "Ver em 3D" instrumentado):
 *   • o quadro que travava ao voltar a andar gastava ~350 ms dentro de renderer.render(), quase tudo em gl.getProgramParameter: 4 shaders
 *     (programas) sendo COMPILADOS no 1º desenho de objetos que tinham sido montados (fila do cenário em segundo plano) enquanto a câmera
 *     estava parada, fora da tela. É o "shader hitch" que os motores de jogo resolvem com pré-compilação (Unity: ShaderVariantCollection.
 *     WarmUp; Unreal: PSO precaching — "a draw will block on the PSO compilation"; three.js: renderer.compile/compileAsync);
 *   • a pré-carga dos setores da 290ª chamava renderer.compile(cena INTEIRA) a cada lote de blocos pré-carregados (até 1× a cada 1,5 s ao
 *     girar/andar): só calcular a chave de programa dos ~2.000 materiais custava 35–50 ms por chamada (picos de ~46 ms no "corte por
 *     chunk/distância"), mesmo com tudo já compilado — e era justamente ao voltar a andar que os blocos descarregados voltavam;
 *   • 9 fps com poucos triângulos = gargalo de CPU (chamadas de desenho), não de GPU: das ~1.300 chamadas de desenho do quadro, ~1.100 eram
 *     as 557 medidas da Trena 3D (8 trechos + 2 pontas por medida, cada malha com material próprio, transparentes e sem teste de profundidade),
 *     desenhadas a qualquer distância — inclusive as que estavam a 150 m.
 *
 * O QUE ESTE ARQUIVO FAZ:
 *   1. AQUECEDOR DE GPU (Configurações 3D › Corte por setor/chunk › Pré-carga dos setores › "Aquecer shaders e texturas em segundo plano"):
 *      todo objeto que entra na cena (montagem em lotes, cena refeita, objeto refeito) vai para uma fila; no tempo ocioso do navegador
 *      (requestIdleCallback, ~6 ms por vez) os materiais dele que ainda não têm programa são compilados com renderer.compile(objetos, câmera,
 *      cena) — só ELES, não a cena inteira — e as texturas ainda não enviadas sobem com renderer.initTexture (no máximo 4 por vez). Com
 *      KHR_parallel_shader_compile o link segue em paralelo; sem ele, a compilação acontece fora do quadro do desenho. O 1º desenho não trava.
 *      [378ª] (a) a compilação antecipada passou a usar o mesmo número de luzes do quadro (js/residencia-chunks.js) — antes compilava para 18 luzes e o
 *      quadro desenhava com 13, então tudo recompilava no 1º desenho; (b) PRIMEIRO DESENHO: no desenho por software, com a câmera parada, cada combinação de
 *      programa + formato de vértices + estado que ainda não apareceu é desenhada uma vez num pixel do canto (o código de máquina só é gerado no 1º desenho).
 *   2. A preparação da GPU da pré-carga dos setores (Engine3D._prepararGPU290) passa a usar o aquecedor (prioridade na fila) em vez de
 *      recompilar a cena inteira.
 *   3. MEDIDAS DA TRENA 3D: (a) distância máxima (Configurações 3D › 📏 Medidas no 3D; padrão 30 m, e nunca além da distância de
 *      renderização): medida mais longe que isso some (malhas e rótulo) e nem entra no teste de oclusão; (b) medidas distantes simplificadas
 *      (padrão: a partir de 12 m): os 8 trechos e as pontas viram UMA linha (1 chamada de desenho em vez de 10), com 1 teste de oclusão só.
 *   4. NEBLINA NO LIMITE DA CENA (Configurações 3D › Desempenho 3D › "Neblina marca o limite da cena"): neblina LINEAR que começa a 40 % da
 *      distância de renderização e cobre tudo no fim dela; o plano de corte (far) fica logo depois. Usado pelo cartão "🚀 Prioridade FPS".
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const agora = () => performance.now();
  const TEX_KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'bumpMap', 'alphaMap', 'lightMap', 'specularMap', 'displacementMap', 'clearcoatMap', 'transmissionMap'];
  const D = { estat: { segurados: 0, compilados: 0, lotes: 0, texturas: 0, nos: 0, msTotal: 0, msMax: 0, fila: 0, medidasOcultas: 0, medidasSimples: 0, medidas: 0 } };

  // ───────────────────────────── 1. aquecedor de GPU ─────────────────────────────
  const aquecerLigado = () => cfg().aquecerGPU292 !== false && !(window.ShadersCenario && ShadersCenario.ativo());   /* [293ª] com os shaders simples/mínimos os materiais originais não são desenhados: não há o que aquecer */
  function estado(eng) {
    return eng._aq292 || (eng._aq292 = { vistos: new WeakSet(), fila: [], prio: [], naPrio: new WeakSet(), tScan: 0, agendado: false, seg: [], nCh: -1, jaAbriu: false, frio: [], iFrio: 0, quentes: new Set(), soft: true });
  }
  /** novos nós de topo da cena (filhos de _group) entram na fila (texturas e o que faltar) e são devolvidos para o "segurar até compilar" */
  function escanear(eng, A) {
    const g = eng._group, novos = []; if (!g) return novos;
    const ch = g.children; A.nCh = ch.length;
    for (let i = 0; i < ch.length; i++) { const n = ch[i]; if (!A.vistos.has(n)) { A.vistos.add(n); A.fila.push(n); novos.push(n); } }
    return novos;
  }
  /* ── SEGURAR ATÉ COMPILAR (o "pula o desenho até o PSO ficar pronto" do Unreal) ──
     Objeto que acabou de entrar na cena (setor carregado ao andar, lote do cenário, objeto refeito) e cujos materiais ainda não têm programa:
     os programas são pedidos AGORA (renderer.compile só desses nós) e as malhas ficam fora do desenho (camada 31, que a câmera não vê) até a
     GPU avisar que terminou (KHR_parallel_shader_compile: program.isReady() sem bloquear) — no máximo 1,5 s. Sem a extensão, a compilação
     acontece na hora (como antes) e a malha volta no quadro seguinte. Medido no mapa do IF: era o quadro de ~350 ms ao voltar a andar. */
  const CAMADA_ESPERA = 31;
  function materiaisDe(n) { const ms = []; n.traverse((o) => { const mt = o.material; if (!mt) return; if (Array.isArray(mt)) mt.forEach((m) => { if (m) ms.push(m); }); else ms.push(mt); }); return ms; }
  function segurar(eng, A, nos) {
    const R = eng.renderer; if (!R || !nos.length) return;
    const precisam = nos.filter((n) => n.visible !== false && materiaisDe(n).some((m) => semPrograma(R, m)));
    if (!precisam.length) return;
    compilar(eng, precisam); D.estat.compilados += precisam.length;
    const t = agora();
    /* [295ª] "No 'Ver em 3D', em alguns momentos, os objetos somem ficando um vazio (apenas o fundo) e reaparecem." — tirar a malha do desenho
       até o shader ficar pronto abria BURACOS quando a malha nova SUBSTITUI outra (setor recarregado, célula do HLOD trocando a peça fundida
       pelas originais, cena refeita em lotes): numa placa com compilação em paralelo a espera dura de dezenas a centenas de ms. Agora a malha
       continua no desenho com um material PROVISÓRIO simples (Lambert da mesma cor, programa já existente — as paredes usam o mesmo) e o
       material de verdade volta quando o programa dele fica pronto. Nada some. */
    const ms0 = new Map(); precisam.forEach((n) => ms0.set(n, materiaisDe(n)));
    precisam.forEach((n) => {
      const malhas = []; n.traverse((o) => { if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && !ORIG_SEG.has(o)) { const mt = o.material, lista = Array.isArray(mt) ? mt : [mt]; if (!lista.some((m) => m && semPrograma(R, m))) return; ORIG_SEG.set(o, mt); o.material = Array.isArray(mt) ? mt.map((m) => provisorio(eng, m)) : provisorio(eng, mt); malhas.push(o); } });
      if (malhas.length) { A.seg.push({ n, malhas, t0: t, ms: ms0.get(n) }); D.estat.segurados++; }
    });
  }
  /* material provisório: Lambert da mesma cor/transparência/lado (cache por chave) — nunca em userData (Object3D.copy faz JSON dele) */
  const ORIG_SEG = new WeakMap();
  function provisorio(eng, m) {
    if (!m || m.isShaderMaterial || m.isRawShaderMaterial || m.isLineBasicMaterial || m.isPointsMaterial || m.isSpriteMaterial || m.isMeshBasicMaterial) return m;
    const T = eng.THREE, C = eng._prov295 || (eng._prov295 = new Map()), cor = m.color ? m.color.getHex() : 0xbfbfbf, k = cor + '|' + (m.transparent ? 1 : 0) + '|' + Math.round((m.opacity == null ? 1 : m.opacity) * 10) + '|' + (m.side || 0);
    let p = C.get(k); if (!p) { p = new T.MeshLambertMaterial({ color: cor, transparent: !!m.transparent, opacity: m.opacity == null ? 1 : m.opacity, side: m.side || 0 }); p.userData = { provisorio295: true }; C.set(k, p); }
    return p;
  }
  function soltar(e) { e.malhas.forEach((o) => { if (ORIG_SEG.has(o)) { o.material = ORIG_SEG.get(o); ORIG_SEG.delete(o); } if (o.userData._seg292 != null) { o.layers.mask = o.userData._seg292; delete o.userData._seg292; } }); }
  function conferirSegurados(eng, A) {
    if (!A.seg.length) return;
    const R = eng.renderer, t = agora();
    A.seg = A.seg.filter((e) => {
      let pronto = true;
      if (t - e.t0 < 1500 && e.n.parent) {
        for (let i = 0; i < e.ms.length && pronto; i++) { let pr = null; try { pr = R.properties.get(e.ms[i]).currentProgram; } catch (er) { /* ignora */ } if (pr && pr.isReady && !pr.isReady()) pronto = false; }
      }
      if (pronto) { soltar(e); return false; }
      return true;
    });
  }
  /* ── PROGRAMAS FIXOS ── o three.js destrói um programa quando o último material que o usa é descartado; o próximo material igual
     (rótulo de medida que volta a aparecer, setor recarregado, objeto refeito, malha fundida nova) recompilava tudo de novo — medido: os
     sprites dos rótulos das medidas eram recompilados toda vez que todos saíam de vista. Cada programa ganha +1 uso ("fixo"), então fica
     guardado enquanto o "Ver em 3D" estiver aberto (são dezenas, poucos KB cada). Limite de 400 programas fixos.
     [379ª] Os de ShaderMaterial ficam de fora: o three.js dá um número novo ao texto do shader quando o último material dele sai, então o programa fixado nunca mais era
     achado e o próximo compilava outro. Medido no desenho por software: 3 programas (~20 MB) a mais por cena refeita. */
  function fixarProgramas(eng, A) {
    const R = eng.renderer, L = R && R.info && R.info.programs; if (!L) return;
    for (let i = 0; i < L.length; i++) { const p = L[i]; if (p && !p._fix292 && !/^(Raw)?ShaderMaterial$/.test(p.type || '') && (A.fixos || 0) < 400) { p._fix292 = true; p.usedTimes++; A.fixos = (A.fixos || 0) + 1; } }
    D.estat.programasFixos = A.fixos || 0;
  }
  /** antes de cada desenho: nós novos (só quando o nº de filhos mudou, ou 4×/s) e os segurados que já ficaram prontos */
  function preDesenho(eng) {
    if (!aquecerLigado() || !eng || !eng._group) return;
    const A = estado(eng), t = agora(), g = eng._group;
    conferirSegurados(eng, A);
    if (t - (A.tFix || 0) > 500) { A.tFix = t; fixarProgramas(eng, A); }
    if (g.children.length === A.nCh && t - A.tScan < 250) return;
    A.tScan = t;
    const novos = escanear(eng, A);
    /* a abertura do 3D (milhares de nós de uma vez) segue o caminho normal; ao andar chegam poucos por vez */
    if (novos.length && novos.length <= 300 && A.jaAbriu) segurar(eng, A, novos);
    A.jaAbriu = true;
  }
  /** o material ainda não tem programa (nunca foi desenhado nem compilado)? */
  function semPrograma(R, m) { try { return !R.properties.get(m).currentProgram; } catch (e) { return false; } }
  function texturaPendente(R, t) {
    if (!t || !t.isTexture || !(t.version > 0)) return false;
    const img = t.image; if (!img || (img.complete === false) || (img.width === 0)) return false;
    try { return R.properties.get(t).__version !== t.version; } catch (e) { return false; }
  }
  /** compila os materiais (só os desses nós) com as luzes e a neblina da cena de verdade — sem percorrer a cena inteira para os materiais */
  function compilar(eng, nos) {
    const R = eng.renderer; if (!R || !R.compile || !eng.scene || !eng.camera3 || !nos.length) return;
    const raiz = { traverse(cb) { for (let i = 0; i < nos.length; i++) nos[i].traverse(cb); }, traverseVisible() { /* luzes: as da cena */ } };
    try { R.compile(raiz, eng.camera3, eng.scene); D.estat.lotes++; } catch (e) { /* um material com problema não pode derrubar o resto */ }
  }
  /** [379ª] VAZAMENTO: a fila só olhava se a peça tinha pai. A peça de dentro de um grupo que já foi embora continua com pai (o grupo), então o material dela, já liberado, era
   *  compilado de novo e ficava na placa para sempre: 1.330 materiais em duas cenas refeitas do mapa dos objetos animados. Vale só o que ainda está pendurado na cena. */
  function naCena379(eng, n) { let p = n, k = 0; while (p && k++ < 200) { if (p === eng.scene) return true; p = p.parent; } return false; }
  function processar(eng, prazo) {
    const A = estado(eng), R = eng.renderer; if (!R || !eng.scene || !eng.camera3 || eng._destruido) return;
    const t0 = agora(); let tex = 0; const lote = [];
    while ((A.prio.length || A.fila.length) && agora() - t0 < prazo) {
      const n = A.prio.length ? A.prio.shift() : A.fila.shift(); if (!n) continue;
      if (A.naPrio.has(n)) A.naPrio.delete(n);
      if (!naCena379(eng, n)) continue;   /* já saiu da cena */
      let precisa = false; const frio = A.soft;
      n.traverse((o) => {
        const mt = o.material; if (!mt) return; if (frio && (o.isMesh || o.isPoints || o.isLine) && A.frio.length < 40000) A.frio.push(o);
        const ms = Array.isArray(mt) ? mt : [mt];
        for (let i = 0; i < ms.length; i++) {
          const m = ms[i]; if (!m) continue;
          if (!precisa && semPrograma(R, m)) precisa = true;
          if (tex < 4) for (let k = 0; k < TEX_KEYS.length; k++) { const t = m[TEX_KEYS[k]]; if (tex < 4 && texturaPendente(R, t)) { try { R.initTexture(t); tex++; D.estat.texturas++; } catch (e) { /* segue */ } } }
        }
      });
      D.estat.nos++;
      if (precisa) { lote.push(n); D.estat.compilados++; }
      if (lote.length >= 16) { compilar(eng, lote.splice(0)); }
    }
    if (lote.length) compilar(eng, lote);
    const dt = agora() - t0; D.estat.msTotal += dt; if (dt > D.estat.msMax) D.estat.msMax = dt;
    D.estat.fila = A.fila.length + A.prio.length;
  }
  /* ── [378ª] PRIMEIRO DESENHO ── "travadinhas": compilar o programa não basta. O desenho por software (e, em menor grau, os drivers) só gera o código de
     máquina de cada combinação programa + formato dos vértices + estado (dois lados, transparência, profundidade) no PRIMEIRO desenho com ela. Medido no mapa
     com um de cada objeto: 52 combinações, de 20 a 60 ms cada, quase todas na primeira volta da câmera (quadros de 250 a 650 ms). É o "PSO precaching" do
     Unreal: com a câmera parada e o cenário já assado, cada combinação que ainda não apareceu é desenhada uma vez num pixel do canto, antes de fazer falta. */
  const FMT = new WeakMap();
  function formato(g) {
    let s = FMT.get(g); if (s) return s; s = '';
    for (const k in g.attributes) { const a = g.attributes[k], v = a.array || (a.data && a.data.array); s += k + a.itemSize + (a.normalized ? 'n' : '') + (a.isInterleavedBufferAttribute ? 'i' : '') + (v ? v.BYTES_PER_ELEMENT : ''); }
    s += g.index && g.index.array ? 'x' + g.index.array.BYTES_PER_ELEMENT : ''; FMT.set(g, s); return s;
  }
  /** chave da combinação; null = o programa ainda não está pronto */
  function combinacao(R, o, m) {
    let p = null; try { p = R.properties.get(m).currentProgram; } catch (e) { /* sem programa */ } if (!p || (p.isReady && !p.isReady())) return null;
    return p.id + '|' + m.side + (m.transparent ? 't' + m.blending : '') + (m.depthWrite ? 'w' : '') + (m.depthTest ? 'd' : '') + (m.colorWrite ? '' : 'c') + (m.polygonOffset ? 'p' : '') + (m.wireframe ? 'l' : '') + (o.isPoints ? 'P' : o.isLineSegments ? 'S' : o.isLine ? 'L' : '') + '|' + formato(o.geometry);
  }
  function primeiroDesenho(eng, A, t) {
    if (!A.soft || !A.frio.length || !window.Residencia || !Residencia.comPool || cfg().primeiroDesenho378 === false) return;
    const as = window.Assador && Assador.estat ? Assador.estat.assados : 0; if (as !== A.asN) { A.asN = as; A.tAs = t; } if (!A.tFrio) A.tFrio = t;
    if (t - A.tAs < 1500 && t - A.tFrio < 30000) return;   /* ainda assando: quase tudo o que está solto vai sumir dentro da célula */
    const R = eng.renderer, T = eng.THREE, L = [], lim = agora() + 3;
    while (A.iFrio < A.frio.length && L.length < 2 && agora() < lim) {
      const o = A.frio[A.iFrio++]; if (!naCena379(eng, o) || !o.visible || !(o.layers.mask & 1) || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position || !o.material) continue;
      const ms = Array.isArray(o.material) ? o.material : [o.material]; let novo = false, espera = false;
      for (let i = 0; i < ms.length; i++) { const m = ms[i]; if (!m || m.visible === false) continue; const k = combinacao(R, o, m); if (k === null) { espera = true; continue; } if (!A.quentes.has(k)) { A.quentes.add(k); novo = true; } }
      if (novo) L.push(o); else if (espera && (o.__frio378 = (o.__frio378 || 0) + 1) < 4) A.frio.push(o);
    }
    if (A.iFrio >= A.frio.length) { A.frio.length = 0; A.iFrio = 0; }
    if (!L.length) return;
    Residencia.comPool(eng, () => {
      if (!A.luz || t - A.tLuz > 3000) { A.tLuz = t; A.luz = []; eng.scene.traverseVisible((x) => { if (x.isLight) A.luz.push(x); }); }
      const S = A.mini || (A.mini = new T.Scene()), sc = eng.scene, fc = L.map((o) => o.frustumCulled), vp = A.vp || (A.vp = new T.Vector4()), ac = R.autoClear, sa = R.shadowMap.autoUpdate, sn = R.shadowMap.needsUpdate, rt = R.getRenderTarget();
      S.matrixWorldAutoUpdate = false; S.fog = sc.fog; S.environment = sc.environment; S.children = A.luz.concat(L); L.forEach((o) => { o.frustumCulled = false; }); R.getViewport(vp);
      try { R.setRenderTarget(null); R.autoClear = false; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; R.setViewport(0, 0, 1.01 / R.getPixelRatio(), 1.01 / R.getPixelRatio()); R.render(S, eng.camera3); D.estat.primeirosDesenhos = (D.estat.primeirosDesenhos || 0) + L.length; } catch (e) { /* o quadro de verdade desenha */ }
      finally { S.children = []; L.forEach((o, i) => { o.frustumCulled = fc[i]; }); R.setViewport(vp); R.autoClear = ac; R.shadowMap.autoUpdate = sa; R.shadowMap.needsUpdate = sn; R.setRenderTarget(rt); }
    });
  }
  function agendar(eng) {
    const A = estado(eng); if (A.agendado || (!A.fila.length && !A.prio.length)) return;
    A.agendado = true;
    const roda = (dl) => {
      A.agendado = false;
      if (!window.View3D || View3D._engine !== eng) return;
      const prazo = dl && typeof dl.timeRemaining === 'function' ? (dl.didTimeout ? 3 : Math.max(1, Math.min(8, dl.timeRemaining() - 1))) : 4;
      processar(eng, prazo);
      if (A.fila.length || A.prio.length) agendar(eng);
    };
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(roda, { timeout: 600 }); else setTimeout(roda, 30);
  }
  /** centro aproximado de um nó de topo (memo): a posição do grupo, ou o centro da caixa quando o grupo está na origem (pisos, paredes) */
  const _centro = new WeakMap();
  function centro(eng, n) {
    let c = _centro.get(n); if (c) return c;
    const p = n.position; c = { x: p.x, z: p.z };
    if (Math.abs(p.x) + Math.abs(p.z) < 1e-6 && eng.THREE) { try { const bb = new eng.THREE.Box3().setFromObject(n); if (!bb.isEmpty()) c = { x: (bb.min.x + bb.max.x) / 2, z: (bb.min.z + bb.max.z) / 2 }; } catch (e) { /* segue */ } }
    _centro.set(n, c); return c;
  }
  /** a fila é reordenada (no máx. 1×/s) pela distância à câmera: o que está perto — e vai aparecer primeiro ao andar — é aquecido antes */
  function ordenar(eng, A) {
    const cam = eng.camera3; if (!cam || A.fila.length < 2) return;
    const cx = cam.position.x, cz = cam.position.z;
    const d = new Map(); A.fila.forEach((n) => { const c = centro(eng, n); d.set(n, (c.x - cx) * (c.x - cx) + (c.z - cz) * (c.z - cz)); });
    A.fila.sort((a, b) => d.get(a) - d.get(b));
  }
  /** chamado a cada quadro (dentro de Engine3D.render, DEPOIS do desenho): escaneia os nós novos (4×/s); com a câmera PARADA o aquecimento
   *  roda logo aqui, até 8 ms por quadro (parado, um quadro um pouco mais longo não se percebe — é exatamente o tempo que depois faltava ao
   *  voltar a andar); andando, só no tempo ocioso do navegador */
  function quadroAquecedor(eng) {
    if (!aquecerLigado() || !eng || !eng._group) return;
    const A = estado(eng), t = agora(), cam = eng.camera3;
    if (cam) {
      const p = cam.position, q = cam.quaternion, k = p.x.toFixed(2) + ',' + p.y.toFixed(2) + ',' + p.z.toFixed(2) + ',' + q.x.toFixed(3) + ',' + q.y.toFixed(3);
      if (k !== A.camK) { A.camK = k; A.tMov = t; }
    }
    if (t - (A.tSoft || 0) > 1000) { A.tSoft = t; let s = false; try { s = !!(window.CelulaUnica378 && CelulaUnica378.ativa(eng)); } catch (e) { /* sem célula */ } A.soft = s; if (!s && A.frio.length) { A.frio.length = 0; A.iFrio = 0; } }
    if (!A.fila.length && !A.prio.length) { if (A.tMov && t - A.tMov > 400) primeiroDesenho(eng, A, t); return; }
    if (A.fila.length > 1 && t - (A.tOrd || 0) > 1000) { A.tOrd = t; ordenar(eng, A); }
    if (A.tMov && t - A.tMov > 400) { processar(eng, 8); return; }
    agendar(eng);
  }
  D.aquecerAgora = function (eng, prazo) { eng = eng || (window.View3D && View3D._engine); if (!eng) return; const A = estado(eng); escanear(eng, A); processar(eng, prazo || 1e9); };
  D.segurados = function (eng) { eng = eng || (window.View3D && View3D._engine); return eng && eng._aq292 ? eng._aq292.seg.length : 0; };
  D.pendentes = function (eng) { eng = eng || (window.View3D && View3D._engine); if (!eng) return 0; const A = estado(eng); return A.fila.length + A.prio.length; };

  // ───────────────────────────── 3. medidas da Trena 3D ─────────────────────────────
  function cfgMedidas(tr) {
    const c = cfg(), eng = tr && tr._engine;
    const dm = Number.isFinite(+c.trena3DDistMax292) && c.trena3DDistMax292 !== '' && c.trena3DDistMax292 !== null ? Math.max(0, +c.trena3DDistMax292) : 30;
    const rd = eng && eng._renderDistance ? eng._renderDistance() : Infinity;
    const lim = Math.min(dm > 0 ? dm : Infinity, rd > 0 ? rd : Infinity);
    const lod = Number.isFinite(+c.trena3DLodM292) && c.trena3DLodM292 !== '' && c.trena3DLodM292 !== null ? Math.max(0, +c.trena3DLodM292) : 12;
    return { lim, lod: lod > 0 ? lod : Infinity };
  }
  /** distância da câmera ao segmento p1–p2 (3D) */
  function distSeg(c, p1, p2) {
    const dx = p2.x - p1.x, dy = p2.y - p1.y, dz = p2.z - p1.z, L = dx * dx + dy * dy + dz * dz;
    let t = L > 0 ? ((c.x - p1.x) * dx + (c.y - p1.y) * dy + (c.z - p1.z) * dz) / L : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(c.x - (p1.x + t * dx), c.y - (p1.y + t * dy), c.z - (p1.z + t * dz));
  }
  function lodDe(tr, e) {
    if (e._lod292 !== undefined) return e._lod292;
    e._lod292 = null;
    const s0 = e.segMeshes && e.segMeshes[0] && e.segMeshes[0].mesh; if (!s0 || !e.p1 || !e.p2 || typeof tr._trena3DBuildFatLine !== 'function') return null;
    const cor = s0.material && s0.material.color ? s0.material.color.getHex() : 0xffd166, gp = s0.geometry && s0.geometry.parameters, raio = (gp && gp.radiusTop ? gp.radiusTop : 0.01) * ((s0.scale && s0.scale.x) || 1);   /* [378ª] a geometria da linha agora é uma só, de raio 1, escalada (js/trena3d.js): sem a escala, a medida simplificada de longe virava uma faixa de 1 m */
    const l = tr._trena3DBuildFatLine(e.p1, e.p2, cor, raio); if (!l) return null;
    l.userData.medidaId = e.id; l.userData.lod292 = true; l.visible = false; e.obj3d.add(l); e._lod292 = l;
    return l;
  }
  function partes(e, vis) {
    if (e.segMeshes) e.segMeshes.forEach((s) => { s.mesh.visible = vis; });
    if (e.ponta1) e.ponta1.visible = vis; if (e.ponta2) e.ponta2.visible = vis; if (e.meioMesh) e.meioMesh.visible = vis;
  }
  /** decide o estado de cada medida (0 = fora, 1 = simplificada, 2 = completa) e aplica — roda depois do teste de oclusão de cada quadro */
  function corteMedidas(tr) {
    const ents = tr._trena3DEntries; if (!ents || !ents.length || !tr._camera) return;
    const cam = tr._camera, C = cfgMedidas(tr), semTeste = (tr._trena3DCfg ? tr._trena3DCfg().visibilidade !== 'seVisivel' : true);
    const chave = Math.round(cam.x * 4) + ',' + Math.round(cam.y * 4) + ',' + Math.round(cam.z * 4) + '|' + ents.length + '|' + C.lim + '|' + C.lod;
    const recalc = chave !== tr._m292Chave; tr._m292Chave = chave;
    let ocultas = 0, simples = 0, mudou = false;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i]; if (!e || !e.obj3d) continue;
      if (recalc || e._st292 == null) {
        const d = (e.p1 && e.p2) ? distSeg(cam, e.p1, e.p2) : (e.midpoint ? Math.hypot(cam.x - e.midpoint.x, cam.y - e.midpoint.y, cam.z - e.midpoint.z) : 0);
        const ant = e._st292;   /* folga para não piscar na borda: oculta só volta 1 m para dentro; simplificada só volta a completa 0,5 m para dentro */
        const st = d > C.lim + (ant === 0 ? -1 : 0) ? 0 : (d > C.lod + (ant === 1 ? -0.5 : 0) ? 1 : 2);
        if (st !== ant) { e._st292 = st; mudou = true; if (st === 2 && ant != null) { partes(e, true); if (e._lod292) e._lod292.visible = false; e.obj3d.visible = true; tr._oclVolta = 0; } }
      }
      const st = e._st292;
      if (st === 0) { ocultas++; if (e.obj3d.visible) e.obj3d.visible = false; if (e.labelEl && e.labelEl.dataset.oculto !== '1') { e.labelEl.dataset.oculto = '1'; mudou = true; } }
      else if (st === 1) {
        simples++; e.obj3d.visible = true; partes(e, false);
        const l = lodDe(tr, e); if (l) l.visible = semTeste ? true : e._lodVis292 !== false;
        if (semTeste && e.labelEl && e.labelEl.dataset.oculto === '1') { e.labelEl.dataset.oculto = ''; mudou = true; }
      } else if (e._lod292 && e._lod292.visible) e._lod292.visible = false;
    }
    if (mudou) tr._trena3DLabelsSujos = true;
    D.estat.medidas = ents.length; D.estat.medidasOcultas = ocultas; D.estat.medidasSimples = simples;
  }
  function instalarTrena() {
    const T3 = window.Trena3D; if (!T3 || !T3.prototype || T3.prototype._m292) return !!(T3 && T3.prototype && T3.prototype._m292);
    const P = T3.prototype; P._m292 = true;
    const ocl0 = P._trena3DAtualizarOclusao;
    if (typeof ocl0 === 'function') P._trena3DAtualizarOclusao = function () { const r = ocl0.apply(this, arguments); try { corteMedidas(this); } catch (e) { /* ignora */ } return r; };
    const um0 = P._oclUm;
    if (typeof um0 === 'function') P._oclUm = function (e, origem) {
      if (e && e._st292 === 0) return;   /* longe demais: nem testa (sem raycasts) */
      if (e && e._st292 === 1) {         /* simplificada: 1 teste só, no meio */
        const m = e.midpoint || (e.p1 && e.p2 ? { x: (e.p1.x + e.p2.x) / 2, y: (e.p1.y + e.p2.y) / 2, z: (e.p1.z + e.p2.z) / 2 } : null);
        let bloq = false; try { bloq = !!(m && this._engine && this._engine.isSegmentOccluded(origem, { x: m.x, y: m.y, z: m.z })); } catch (er) { /* ignora */ }
        e._lodVis292 = !bloq; e.obj3d.visible = true; partes(e, false); const l = lodDe(this, e); if (l) l.visible = !bloq;
        if (e.labelEl) e.labelEl.dataset.oculto = bloq ? '1' : '';
        return;
      }
      return um0.apply(this, arguments);
    };
    return true;
  }
  D.corteMedidas = corteMedidas;

  // ───────────────────────────── 4. neblina no limite ─────────────────────────────
  D.neblinaNoLimite = () => { const c = cfg(); return c.neblinaNoLimite292 === true && c.neblina3DAtiva !== false; };

  // ───────────────────────────── instalação no motor ─────────────────────────────
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || E.prototype._d292) return !!(E && E.prototype && E.prototype._d292);
    const P = E.prototype; P._d292 = true;
    const r0 = P.render;
    P.render = function () { const out = r0.apply(this, arguments); try { quadroAquecedor(this); } catch (e) { /* ignora */ } return out; };
    /* [292ª] a preparação da GPU da pré-carga dos setores (290ª) recompilava a cena INTEIRA (35–50 ms por chamada, medidos) — agora os objetos
       dos blocos pré-carregados vão para a frente da fila do aquecedor (compilados só eles, no tempo ocioso). Texturas: idem. */
    const pf0 = P._presentFrame;
    if (typeof pf0 === 'function') P._presentFrame = function () { try { preDesenho(this); } catch (e) { /* ignora */ } return pf0.apply(this, arguments); };
    P._prepararGPU290 = function (blocos) {
      if (!aquecerLigado()) return;
      const A = estado(this), g = this._group; let n = 0;
      for (const b of blocos || []) {
        for (const c of (b.itens || [])) { let t = c.mesh; while (t && t.parent && t.parent !== g) t = t.parent; if (t && t.parent === g && !A.naPrio.has(t)) { A.naPrio.add(t); A.prio.push(t); n++; } }
        for (const nd of (b.nos || [])) { if (nd && nd.parent === g && !A.naPrio.has(nd)) { A.naPrio.add(nd); A.prio.push(nd); n++; } }
      }
      if (n) agendar(this);
    };
    /* neblina no limite: começa a 40 % da distância (ou no ponto escolhido) e cobre tudo no fim */
    const fn0 = P._fogNear;
    /* [378ª] o começo é escolhido (neblinaInicio378, 40 % de fábrica): com 24 m de distância, uma sala de 23 m já ficava meio apagada a partir de 10 m */
    P._fogNear = function (rd) { if (D.neblinaNoLimite()) return Math.max(0.3, rd * Math.max(5, Math.min(95, +cfg().neblinaInicio378 || 40)) / 100); return fn0.call(this, rd); };
    return true;
  }
  function instalar() { const a = instalarMotor(), b = instalarTrena(); return a && b; }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
  document.addEventListener('DOMContentLoaded', instalar);
  window.Desempenho292 = D;
})();
