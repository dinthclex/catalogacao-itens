/**
 * map2d-depth-renderer.js
 * --------------------------------------------------------------------------
 * Mapa 2D como PROJEÇÃO ORTOGRÁFICA DIRETA do modelo 3D (planta "cortada"),
 * com a oclusão resolvida pelo Z-buffer (Depth Test) da GPU.
 *
 * POR QUE ISTO RESOLVE OS 3 CENÁRIOS SEM NENHUMA REGRA DE ORDENAÇÃO
 * ---------------------------------------------------------------
 * Numa câmera ortográfica olhando para -Y, todos os raios são paralelos ao
 * eixo Y. Para cada pixel da tela o "z" de profundidade guardado no depth
 * buffer é, portanto, simplesmente (camY - y_mundo) normalizado entre
 * near e far: quanto MAIOR o Y de um ponto da superfície, MENOR a sua
 * profundidade, e o depth test (LESS_EQUAL) deixa vencer o fragmento mais
 * próximo da câmera = o mais alto. Isso é feito POR PIXEL, não por objeto:
 *
 *  1) gabinete EMBAIXO da mesa  -> o tampo da mesa tem Y maior que o topo do
 *     gabinete naquele pixel, logo cobre o gabinete (só a mesa aparece).
 *  2) gabinete EM CIMA da mesa  -> o topo do gabinete tem Y maior que o
 *     tampo, logo vence o depth test e aparece sobre a mesa.
 *  3) corrimão sobre a escada   -> cada trecho do tubo está acima da
 *     superfície do degrau que está sob ele (o tubo vai em y = degrau + 0,86 m),
 *     então vence o depth test em todo o percurso, mesmo subindo vários
 *     níveis. Um objeto "inclinado" não é problema: a comparação é por pixel,
 *     não por um único valor de Y/zIndex do objeto inteiro (que é a causa do
 *     corrimão ser cortado quando se ordena por objeto).
 *
 * Como o resultado é só "o que o 3D tem", qualquer mudança física (arrastar o
 * gabinete para cima da mesa, mudar a altura do corrimão) aparece idêntica no
 * 2D no próximo render — não há lista de camadas nem regra de empilhamento.
 *
 * CORTE DE PLANTA (planta baixa de verdade)
 * -----------------------------------------
 * Tetos/telhados taparam tudo vistos de cima. Em planta baixa arquitetônica
 * "corta-se" o prédio a ~1,5 m. Fazemos isso com o próprio plano `near` da
 * câmera: câmera em y = camY, near = camY - cutY. Tudo acima de cutY fica
 * ATRÁS do plano near e é recortado pelo clipping do pipeline (custo zero).
 *
 * Convenção do projeto: mapa (x, y) em metros -> mundo three (x, z); Y é a altura.
 * Requer: THREE (global ou injetado). ES6, sem dependências além do three.
 */

class Map2DDepthRenderer {
  /**
   * @param {object}  THREE                 namespace do three.js
   * @param {THREE.WebGLRenderer} renderer  renderer já existente (reaproveitado)
   * @param {THREE.Scene} scene             a MESMA cena do 3D (fonte única da verdade)
   * @param {object}  [opts]
   * @param {number}  [opts.cutHeight=1.6]  altura do corte da planta (m)
   * @param {number}  [opts.camHeight=50]   altura da câmera (m): acima de tudo
   * @param {number}  [opts.far=1000]
   * @param {string}  [opts.background='#ffffff']
   * @param {'blueprint'|'realistic'} [opts.style='blueprint']
   * @param {number}  [opts.pixelRatio=1]
   */
  constructor(THREE, renderer, scene, opts = {}) {
    this.THREE = THREE;
    this.renderer = renderer;
    this.scene = scene;
    this.cutHeight = opts.cutHeight ?? 1.6;
    this.camHeight = opts.camHeight ?? 50;
    this.far = opts.far ?? 1000;
    this.style = opts.style ?? 'blueprint';
    this.background = new THREE.Color(opts.background ?? '#ffffff');
    this.pixelRatio = opts.pixelRatio ?? 1;
    this.transparent = !!opts.transparent;      // fundo transparente (a grade/paredes do 2D aparecem por baixo)
    this.showSky = !!opts.showSky;             // true: mantém a cor de fundo/céu da cena 3D
    this.filter = opts.filter || null;         // (mesh) => boolean — quais malhas entram na planta

    // Visão atual (centro e zoom em metros). O editor 2D controla estes valores.
    this.view = { cx: 0, cz: 0, metersWide: 20, rot: 0 };

    // Câmera ortográfica dedicada (a do 3D não é tocada).
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, this.far);
    this.camera.up.set(0, 0, -1);            // "para cima" na tela = -Z do mundo (norte do mapa)
    this._layerCamera = 0;

    // Alvo intermediário: renderizamos nele e copiamos para o canvas do editor.
    // DepthTexture/depthBuffer garantem Z-buffer de 24 bits+ no alvo.
    this.target = new THREE.WebGLRenderTarget(2, 2, {
      depthBuffer: true,
      samples: 4,                             // MSAA: bordas limpas no traço
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    });
    if (this.target.texture && THREE.SRGBColorSpace) this.target.texture.colorSpace = THREE.SRGBColorSpace;   // saída codificada em sRGB (senão fica escuro)
    this._pixels = null; this._imageData = null;

    // Estilo blueprint: cache de materiais chapados e arestas.
    this._flatCache = new Map();              // cor -> MeshBasicMaterial
    this._edgeMat = new THREE.LineBasicMaterial({ color: 0x1b2a41 });
    this._edgeCache = new WeakMap();          // geometry -> EdgesGeometry
  }

  /** Define a janela do mapa: centro (x,z) e largura visível em metros. */
  setView(cx, cz, metersWide, rot = 0) { Object.assign(this.view, { cx, cz, metersWide, rot }); }

  // ---------------------------------------------------------------------
  // Câmera
  // ---------------------------------------------------------------------
  _updateCamera(w, h) {
    const { cx, cz, metersWide, rot } = this.view, c = this.camera;
    c.up.set(-Math.sin(rot || 0), 0, -Math.cos(rot || 0));   // giro da grade 2D: o 'cima' da tela gira junto
    const halfW = metersWide / 2, halfH = halfW * (h / w);
    c.left = -halfW; c.right = halfW; c.top = halfH; c.bottom = -halfH;
    // [123ª] SEM corte de altura: a câmera sobe acima do ponto mais alto do que está visível (this._top) e o far alcança o mais baixo —
    // é uma "foto de cima": piso, teto e tudo do cenário aparecem; o que estiver por cima tapa o que está embaixo (Z-buffer).
    const top = Number.isFinite(this._top) ? this._top : 10, bot = Number.isFinite(this._bot) ? this._bot : 0;
    this._camY = top + 5;
    c.near = 0.1;
    c.far = (this._camY - Math.min(bot, 0)) + 5;
    c.position.set(cx, this._camY, cz);
    c.lookAt(cx, 0, cz);                      // olhando exatamente para -Y
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
  }

  // ---------------------------------------------------------------------
  // Estilo "planta baixa": material substituto por mesh (preserva a cor do
  // objeto, ao contrário de scene.overrideMaterial, que achataria tudo numa
  // cor só) + arestas. O depth test continua valendo para os dois.
  // ---------------------------------------------------------------------
  _flatFor(mat) {
    const THREE = this.THREE, color = mat && mat.color ? mat.color : new THREE.Color(0xcccccc);
    const key = color.getHexString() + (mat && mat.transparent ? 't' : '');
    let m = this._flatCache.get(key);
    if (!m) {
      m = new THREE.MeshBasicMaterial({
        color, side: THREE.DoubleSide,
        // polygonOffset empurra a FACE um pouco para trás: as arestas (linhas)
        // no mesmo Y não brigam com a face (z-fighting) e continuam ocluídas
        // corretamente pelo que está acima.
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      });
      this._flatCache.set(key, m);
    }
    return m;
  }

  /** Aplica o estilo; devolve função que desfaz tudo (nada fica alterado na cena). */
  _applyStyle() {
    if (this.style !== 'blueprint') return () => {};
    const THREE = this.THREE, swapped = [], lines = [], hidden = [];
    this.scene.updateMatrixWorld(true);
    if (this.filter) this.scene.traverse((o) => {   // fora do filtro (paredes, piso, céu, selos...) não entra na planta
      if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.visible && !this.filter(o)) { o.visible = false; hidden.push(o); }
    });
    this._top = -Infinity; this._bot = Infinity; const box = new THREE.Box3();
    this.scene.traverse((o) => { if (o.isMesh && o.visible) { box.setFromObject(o); if (!box.isEmpty()) { if (box.max.y > this._top) this._top = box.max.y; if (box.min.y < this._bot) this._bot = box.min.y; } } });
    this.scene.traverse((o) => {
      // Ignora ajudantes/gizmos/pisos-grade marcados e luzes; objetos invisíveis já não renderizam.
      if (o.userData && o.userData.skip2D && o.visible) { o.visible = false; hidden.push(o); return; }
      if (!o.isMesh || !o.visible || o.isInstancedMesh || o.isSkinnedMesh) return;
      swapped.push([o, o.material]);
      o.material = Array.isArray(o.material) ? o.material.map((m) => this._flatFor(m)) : this._flatFor(o.material);
      let eg = this._edgeCache.get(o.geometry);
      if (!eg) { eg = new THREE.EdgesGeometry(o.geometry, 35); this._edgeCache.set(o.geometry, eg); }
      const l = new THREE.LineSegments(eg, this._edgeMat);
      l.matrixAutoUpdate = false; l.matrix.copy(o.matrixWorld); l.matrixWorld.copy(o.matrixWorld);
      l.frustumCulled = false; l.layers.mask = o.layers.mask;
      this.scene.add(l); lines.push(l);
    });
    return () => {
      swapped.forEach(([o, m]) => { o.material = m; });
      lines.forEach((l) => this.scene.remove(l));
      hidden.forEach((o) => { o.visible = true; });
    };
  }

  // ---------------------------------------------------------------------
  // API pública
  // ---------------------------------------------------------------------
  /**
   * Renderiza o mapa 2D dentro de `targetCanvas` (um <canvas> 2D comum do editor).
   * Uma passada: cena -> WebGLRenderTarget (depth test nativo) -> readPixels -> canvas.
   * Chame a cada frame (ou quando o 3D / a visão mudar: é barato, é uma passada só).
   */
  render2D(targetCanvas, wPx, hPx) {
    const w = Math.max(2, Math.round(wPx || targetCanvas.clientWidth * this.pixelRatio || targetCanvas.width));
    const h = Math.max(2, Math.round(hPx || targetCanvas.clientHeight * this.pixelRatio || targetCanvas.height));
    if (this.target.width !== w || this.target.height !== h) {
      this.target.setSize(w, h); this._pixels = new Uint8Array(w * h * 4); this._imageData = new ImageData(w, h);
    }
    if (targetCanvas.width !== w) targetCanvas.width = w;
    if (targetCanvas.height !== h) targetCanvas.height = h;

    const r = this.renderer, prev = {
      target: r.getRenderTarget(), color: r.getClearColor(new this.THREE.Color()), alpha: r.getClearAlpha(),
      bg: this.scene.background, fog: this.scene.fog, ovr: this.scene.overrideMaterial,
    };
    const undo = this._applyStyle();
    this._updateCamera(w, h);
    try {
      this.scene.background = this.showSky ? prev.bg : (this.transparent ? null : this.background); this.scene.fog = null;
      r.setRenderTarget(this.target);
      r.setClearColor(this.background, this.transparent ? 0 : 1);
      r.clear(true, true, true);              // limpa COR e DEPTH (o Z-buffer recomeça "infinito")
      r.render(this.scene, this.camera);      // <- o Depth Test da GPU decide quem fica por cima
      r.readRenderTargetPixels(this.target, 0, 0, w, h, this._pixels);
    } finally {
      undo();
      this.scene.background = prev.bg; this.scene.fog = prev.fog; this.scene.overrideMaterial = prev.ovr;
      r.setClearColor(prev.color, prev.alpha); r.setRenderTarget(prev.target);
    }

    // readPixels devolve de baixo p/ cima: inverte as linhas ao copiar para o ImageData.
    const src = this._pixels, dst = this._imageData.data, row = w * 4;
    for (let y = 0; y < h; y++) dst.set(src.subarray((h - 1 - y) * row, (h - y) * row), y * row);
    targetCanvas.getContext('2d').putImageData(this._imageData, 0, 0);
  }

  /** Alternativa sem readback: devolve a textura do alvo (para um quad/painel WebGL do editor). */
  renderToTexture() {
    const r = this.renderer, prev = r.getRenderTarget(), undo = this._applyStyle(), bg = this.scene.background;
    this._updateCamera(this.target.width, this.target.height);
    try { this.scene.background = this.background; r.setRenderTarget(this.target); r.clear(true, true, true); r.render(this.scene, this.camera); }
    finally { undo(); this.scene.background = bg; r.setRenderTarget(prev); }
    return this.target.texture;
  }

  /** Pixel de tela -> metros de mundo (x, z). Útil p/ cliques no mapa. */
  screenToWorld(px, py, w, h) {
    const { cx, cz, metersWide } = this.view, m = metersWide / w;
    return { x: cx + (px - w / 2) * m, z: cz + (py - h / 2) * m };
  }

  dispose() {
    this.target.dispose(); this._edgeMat.dispose();
    this._flatCache.forEach((m) => m.dispose()); this._flatCache.clear();
  }
}

/* ------------------------- Exemplo de uso ---------------------------------
 *   import * as THREE from 'three';
 *   const map2d = new Map2DDepthRenderer(THREE, engine.renderer, engine.scene, { cutHeight: 1.6 });
 *   // marque o que não deve aparecer na planta (piso-grade, gizmos, rótulos):
 *   engine.gridHelper.userData.skip2D = true;
 *   map2d.setView(centroX, centroZ, 24);            // 24 m de largura visível
 *   function loop() { map2d.render2D(document.getElementById('map-canvas')); requestAnimationFrame(loop); }
 *
 * Notas de precisão/performance
 *  - Profundidade: near = camHeight - cutHeight (≈48) e far = 1000 dão ~1 mm de
 *    resolução em Y com depth de 24 bits — suficiente p/ degrau (≥ 1 cm) e tubos.
 *    Se aproximar câmera/near do modelo (ex.: camHeight = 20), a precisão melhora ainda mais.
 *  - Objetos coplanares (ex.: tapete no chão) disputam o pixel: use polygonOffset
 *    ou eleve 1–2 mm; o mapa herda exatamente o que o 3D faria.
 *  - Para reduzir o custo no estilo blueprint em cenas grandes, cacheie as arestas
 *    por geometria (já feito) e use InstancedMesh no 3D (as arestas seguem a instância).
 * ------------------------------------------------------------------------- */

window.Map2DDepthRenderer = Map2DDepthRenderer;
