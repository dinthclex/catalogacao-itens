/* js/core/LargeMapSystem.js — [170ª rodada, 05/10/2026] Mapas extensos (window.MapaExtenso).
 *
 * Pedido (prompt "mapas extensos"): "suportar mapas de tamanho ilimitado (escala do planeta Terra) mantendo a visualização 2D e 3D estável,
 * fluida e sem estourar a memória da GPU ou sofrer com trepidações de vértices (Floating Point Jitter)." Cinco peças, todas neste arquivo:
 *
 * 1. QUADTREE (QuadtreeEspacial + matemática de blocos). O mundo é um quadrado de 2^26 m (≈ 67 000 km — cobre a circunferência da Terra,
 *    40 075 km). No nível N cada bloco (tile) mede L_N = 2^26 / 2^N m e é indexado por (X, Y, N):
 *        X = ⌊(x + 2^25) / L_N⌋,   Y = ⌊(z + 2^25) / L_N⌋        (x, z em metros, z = o "y" do mapa 2D)
 *    Os 4 filhos de (X, Y, N) são (2X + i, 2Y + j, N + 1), i, j ∈ {0, 1}. Os objetos do mapa ficam num quadtree "frouxo": cada item desce até o
 *    nó mais fundo cuja caixa o contém inteiro; um nó com mais de 12 itens se divide. Consulta por retângulo = O(log n + k).
 * 2. LOD DE TERRENO (GerenciadorTiles): "à medida que a câmera se aproxima, o tile pai é destruído e subdividido em 4 filhos com malhas mais densas
 *    e texturas de maior resolução". Regra de divisão (erro em tela): divide se  d(câmera, centro do tile) < k · L_N  (k = 1,6) e N < N_max.
 *    Cada folha visível (teste com THREE.Frustum) vira uma malha PlaneGeometry (8×8 segmentos) com textura em canvas da própria grade do bloco;
 *    folha que sai da vista ou é trocada por filhos/pai é descartada NA HORA: geometry.dispose(), material.dispose() e map.dispose().
 *    Opcional (painel), para mapas abertos/terrenos grandes.
 * 3. ORIGEM FLUTUANTE (OrigemFlutuante). As coordenadas lógicas continuam em metros com precisão dupla (números do JavaScript = 64 bits). Só na
 *    hora de desenhar, se a câmera passou de 2 km da origem, o motor desenha "centrado na câmera":
 *        O = (round(cx / 1024) · 1024, 0, round(cz / 1024) · 1024)       (origem em passos de 1 km — muda pouco)
 *        M_local = T(−O) · M_mundo        (a cena inteira é deslocada por −O e a câmera por −O; a imagem é idêntica)
 *    Assim a GPU (32 bits) só recebe números pequenos (< ~1,5 km) → sem trepidação. Depois do quadro tudo volta às coordenadas de mundo (cliques,
 *    colisão e lógica continuam iguais). Perto da origem (mapas normais) nada muda.
 * 4. MEMÓRIA E HIBERNAÇÃO. (a) Objetos além do "raio de memória" têm as malhas descarregadas da cena e da GPU (dispose de geometria, material e
 *    textura próprias) e são reconstruídos ao voltar — no máximo N por quadro. (b) Blocos fora do "raio lógico" ou fora da vista ficam em
 *    HIBERNAÇÃO: boot de PCs, enxames de insetos, simulação térmica dos cômodos e sons contínuos não rodam nenhuma linha no laço; os dados ficam
 *    parados no mapa (IndexedDB) até a câmera voltar. MapaExtenso.ativoEm(x, z) é o teste que os módulos usam.
 * 5. BLOCOS NO INDEXEDDB (ChunkStore, opcional "Particionar"). O mapa passa a guardar os objetos por bloco de `tamChunk` m (chave mapa:N:X:Y)
 *    no banco "catalogo-chunks". Só os blocos perto da câmera (3D) ou da área visível (2D) ficam carregados no mapa; os outros são lidos de forma
 *    assíncrona quando a vista chega perto e gravados de volta (com as alterações) quando ela se afasta. Objetos ligados entre si (cabos, rack e
 *    equipamentos, ligações elétricas) andam sempre juntos. "Reunir tudo" desfaz a partição.
 *    No 2D (planta macro), os blocos guardados aparecem só como contorno leve com a contagem de objetos; ao aproximar, os objetos carregam.
 *    Transição 2D → 3D: ao abrir o "Ver em 3D" num mapa extenso, a câmera chega voando de cima (flyCameraTo, interpolação suave).
 */
(function () {
  'use strict';
  const RAIZ = Math.pow(2, 26), MEIA = RAIZ / 2;
  const IT = () => window.InfraUI, TI = () => window.InfraTipos;   // InfraUI: painel/toast · InfraTipos: mapas/salvar/debug
  const PADRAO = { ativo: false, origemFlutuante: true, limiteOrigem: 2000, memoria: true, raioMemoria: 250, porQuadro: 12, hibernacao: true, raioLogico: 150, terreno: false, nivelMax: 21, tamChunk: 64, raioDados: 400, particionado: false, transicao: true };

  // ───────────────────────── 1. quadtree e blocos ─────────────────────────
  const Tiles = {
    RAIZ,
    tamanho(nivel) { return RAIZ / Math.pow(2, nivel); },
    /** (x, z, nível) → { tx, ty, nivel, chave, x0, z0, L } */
    tileDe(x, z, nivel) { const L = this.tamanho(nivel), tx = Math.floor((x + MEIA) / L), ty = Math.floor((z + MEIA) / L); return { tx, ty, nivel, chave: nivel + ':' + tx + ':' + ty, x0: tx * L - MEIA, z0: ty * L - MEIA, L }; },
    limites(tx, ty, nivel) { const L = this.tamanho(nivel); return { x0: tx * L - MEIA, z0: ty * L - MEIA, x1: (tx + 1) * L - MEIA, z1: (ty + 1) * L - MEIA, L }; },
    filhos(tx, ty, nivel) { return [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => ({ tx: tx * 2 + i, ty: ty * 2 + j, nivel: nivel + 1 })); },
    /** nível cujo bloco mede ~ `metros` */
    nivelPara(metros) { return Math.max(0, Math.min(30, Math.round(Math.log2(RAIZ / Math.max(1, metros))))); },
  };
  class QuadtreeEspacial {
    constructor(x0, z0, x1, z1, nivel, max) { this.c = { x0, z0, x1, z1 }; this.nivel = nivel || 0; this.max = max || 22; this.itens = []; this.filhos = null; }
    static raiz() { return new QuadtreeEspacial(-MEIA, -MEIA, MEIA, MEIA, 0, 26); }
    _cabe(c, it) { return it.x - it.r >= c.x0 && it.x + it.r <= c.x1 && it.z - it.r >= c.z0 && it.z + it.r <= c.z1; }
    inserir(it) {
      if (this.filhos) { for (const f of this.filhos) if (f._cabe(f.c, it)) return f.inserir(it); this.itens.push(it); return this; }
      this.itens.push(it);
      if (this.itens.length > 12 && this.nivel < this.max) {
        const { x0, z0, x1, z1 } = this.c, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        this.filhos = [[x0, z0, mx, mz], [mx, z0, x1, mz], [x0, mz, mx, z1], [mx, mz, x1, z1]].map((b) => new QuadtreeEspacial(b[0], b[1], b[2], b[3], this.nivel + 1, this.max));
        const vel = this.itens; this.itens = []; vel.forEach((i) => this.inserir(i));
      }
      return this;
    }
    /** itens cuja caixa toca o retângulo (x0, z0)–(x1, z1) */
    consultar(x0, z0, x1, z1, out) {
      out = out || []; const c = this.c; if (x1 < c.x0 || x0 > c.x1 || z1 < c.z0 || z0 > c.z1) return out;
      for (const it of this.itens) if (it.x + it.r >= x0 && it.x - it.r <= x1 && it.z + it.r >= z0 && it.z - it.r <= z1) out.push(it);
      if (this.filhos) for (const f of this.filhos) f.consultar(x0, z0, x1, z1, out);
      return out;
    }
    raio(x, z, r, out) { return this.consultar(x - r, z - r, x + r, z + r, out).filter((it) => Math.hypot(it.x - x, it.z - z) - it.r <= r); }
    contar() { let n = this.itens.length; if (this.filhos) this.filhos.forEach((f) => { n += f.contar(); }); return n; }
    nos(cb, prof) { cb(this); if (this.filhos && (prof == null || this.nivel < prof)) this.filhos.forEach((f) => f.nos(cb, prof)); }
  }
  /** Área vista no 2D: centro e raio (meia diagonal) em metros — direto de view.cx/cy/zoom (sem o snap da grade). */
  function vista2D(R) { R = R || (window.MapView && MapView._renderer); const cv = R && R.canvas; if (!R || !cv || !cv.width || !R.view) return null; const z = R.view.zoom || 32; return { cx: +R.view.cx || 0, cz: +R.view.cy || 0, raio: Math.hypot(cv.width, cv.height) / 2 / z }; }
  const raioObj = (o) => { const pf = (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[o.tipo]) || {}; const w = +o.largura || pf.w || 0.5, d = +o.profundidade || pf.d || 0.5; return Math.max(w, d) / 2; };

  // ───────────────────────── 3. origem flutuante ─────────────────────────
  const OrigemFlutuante = {
    O: { x: 0, z: 0 }, ativa: false,
    /** Escolhe a origem (passos de 1024 m) a partir da posição da câmera; perto do zero, origem = 0. */
    atualizar(cx, cz, limite) { if (!(Math.hypot(cx, cz) >= limite && Number.isFinite(cx + cz))) {   /* [380ª O26] câmera sem posição válida (NaN): a origem ficava NaN, passava para a câmera do desenho, voltava para cá, e o cenário nunca mais aparecia */ this.O.x = 0; this.O.z = 0; this.ativa = false; return; } const nx = Math.round(cx / 1024) * 1024, nz = Math.round(cz / 1024) * 1024; this.O.x = nx; this.O.z = nz; this.ativa = true; },
    mundoParaLocal(x, z) { return { x: x - this.O.x, z: z - this.O.z }; },
    localParaMundo(x, z) { return { x: x + this.O.x, z: z + this.O.z }; },
    matriz() { return new THREE.Matrix4().makeTranslation(-this.O.x, 0, -this.O.z); },
    /** Envolve renderer.render: desloca cena e câmera por −O só durante o desenho e devolve tudo às coordenadas de mundo depois. */
    instalar(eng) {
      const r = eng && eng.renderer; if (!r || r._mxFO) return; r._mxFO = true; const orig = r.render.bind(r), self = this;
      r.render = function (scene, cam) {
        const motor = window.View3D && View3D._engine;
        if (!self.ativa || !motor || scene !== motor.scene || !cam) return orig(scene, cam);
        const ox = self.O.x, oz = self.O.z, sp = scene.position.clone();
        scene.position.set(sp.x - ox, sp.y, sp.z - oz); cam.position.x -= ox; cam.position.z -= oz; cam.updateMatrixWorld(true);
        try { return orig(scene, cam); }
        finally { scene.position.copy(sp); cam.position.x += ox; cam.position.z += oz; cam.updateMatrixWorld(true); scene.updateMatrixWorld(true); }   // volta às coordenadas de mundo (cliques e raios usam matrixWorld)
      };
    },
  };

  // ───────────────────────── 2. LOD de terreno por quadtree ─────────────────────────
  class GerenciadorTiles {
    constructor(eng) { this.eng = eng; this.tiles = new Map(); this.grupo = new THREE.Group(); this.grupo.name = 'mx:terreno'; this.grupo.userData.semPick = true; eng.scene.add(this.grupo); this.k = 1.6; this.criados = 0; this.descartados = 0; }
    /** Folhas desejadas: desce a partir da raiz dividindo enquanto d < k·L (só blocos dentro do frustum). */
    folhas(cam, nivelMax, fr) {
      const out = [], pilha = [{ tx: 0, ty: 0, nivel: 0 }], p = cam.position, caixa = new THREE.Box3();
      while (pilha.length) {
        const t = pilha.pop(), b = Tiles.limites(t.tx, t.ty, t.nivel);
        caixa.min.set(b.x0, -10, b.z0); caixa.max.set(b.x1, 10, b.z1); if (fr && !fr.intersectsBox(caixa)) continue;
        const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, d = Math.hypot(p.x - cx, p.y, p.z - cz);
        if (t.nivel < nivelMax && d < this.k * b.L) Tiles.filhos(t.tx, t.ty, t.nivel).forEach((f) => pilha.push(f)); else out.push(t);
        if (out.length > 400) break;
      }
      return out;
    }
    quadro(cam, nivelMax) {
      cam.updateMatrixWorld(); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const quer = new Map(this.folhas(cam, nivelMax, fr).map((t) => [t.nivel + ':' + t.tx + ':' + t.ty, t]));
      this.tiles.forEach((m, k) => { if (!quer.has(k)) this._descartar(k); });   // saiu da vista ou virou pai/filhos: dispose imediato
      let orc = 8; quer.forEach((t, k) => { if (!this.tiles.has(k) && orc-- > 0) this._criar(k, t); });
    }
    _criar(k, t) {
      const b = Tiles.limites(t.tx, t.ty, t.nivel), seg = 8, res = t.nivel > 14 ? 256 : 128;
      const cv = document.createElement('canvas'); cv.width = cv.height = res; const c = cv.getContext('2d'), tom = 120 + (t.nivel * 37) % 60;
      c.fillStyle = 'rgb(' + (tom - 40) + ',' + (tom - 10) + ',' + (tom - 50) + ')'; c.fillRect(0, 0, res, res);
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1; for (let i = 1; i < 8; i++) { const v = i * res / 8; c.beginPath(); c.moveTo(v, 0); c.lineTo(v, res); c.moveTo(0, v); c.lineTo(res, v); c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.strokeRect(1, 1, res - 2, res - 2);
      c.fillStyle = 'rgba(255,255,255,.75)'; c.font = Math.round(res / 11) + 'px monospace'; c.fillText('N' + t.nivel + ' ' + t.tx + ',' + t.ty, 6, res / 9); c.fillText((b.L >= 1000 ? (b.L / 1000).toFixed(b.L >= 10000 ? 0 : 1) + ' km' : Math.round(b.L) + ' m'), 6, res / 9 * 2);
      const tex = new THREE.CanvasTexture(cv), mat = new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b.L, b.L, seg, seg), mat); m.rotation.x = -Math.PI / 2; m.position.set((b.x0 + b.x1) / 2, -0.06, (b.z0 + b.z1) / 2);
      m.raycast = () => {}; m.userData.semPick = true; m.userData.semTinta = true; m.userData.tile = k; m.receiveShadow = false; this.grupo.add(m); this.tiles.set(k, m); this.criados++;
    }
    _descartar(k) { const m = this.tiles.get(k); if (!m) return; this.grupo.remove(m); m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); this.tiles.delete(k); this.descartados++; }
    dispose() { [...this.tiles.keys()].forEach((k) => this._descartar(k)); if (this.grupo.parent) this.grupo.parent.remove(this.grupo); }
  }

  // ───────────────────────── 5. blocos no IndexedDB ─────────────────────────
  const ChunkStore = {
    _db: null,
    abrir() { if (this._db) return Promise.resolve(this._db); return new Promise((ok) => { try { const r = indexedDB.open('catalogo-chunks', 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('chunks')) r.result.createObjectStore('chunks'); }; r.onsuccess = () => { this._db = r.result; ok(this._db); }; r.onerror = () => ok(null); } catch (e) { ok(null); } }); },
    ler(chave) { return this.abrir().then((db) => new Promise((ok) => { if (!db) return ok(null); const q = db.transaction('chunks', 'readonly').objectStore('chunks').get(chave); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); })); },
    gravar(chave, v) { return this.abrir().then((db) => new Promise((ok) => { if (!db) return ok(false); const tx = db.transaction('chunks', 'readwrite'); if (v) tx.objectStore('chunks').put(v, chave); else tx.objectStore('chunks').delete(chave); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); })); },
  };

  // ───────────────────────── gerenciador principal ─────────────────────────
  const MX = {
    Tiles, QuadtreeEspacial, OrigemFlutuante, GerenciadorTiles, ChunkStore, PADRAO,
    qt: null, _sigQt: '', ativos: null, _t: 0, _tMem: 0, _tDados: 0, desc: new Set(), stats: { descarregados: 0, recarregados: 0, hibernando: 0, blocosAtivos: 0, tiles: 0 },
    cfg(map) { map = map || this.mapa(); if (!map) return Object.assign({}, PADRAO); if (!map.extenso) return Object.assign({}, PADRAO); return Object.assign(map.extenso, Object.assign({}, PADRAO, map.extenso)); },   // mapa comum: nada é gravado nele (só quem liga o modo ganha map.extenso)
    mapa() { return (window.View3D && View3D._running && View3D._map) || (window.MapView && MapView._map) || null; },
    mapas() { return TI() ? TI().mapas() : [this.mapa()].filter(Boolean); },
    definir(patch) { const map = this.mapa(); if (!map) return; const c = this.cfg(map); Object.assign(c, patch || {}); this.mapas().forEach((m) => { if (m.id === map.id) m.extenso = c; }); if (TI()) TI().salvar(map); if (!c.terreno && this._tiles) { this._tiles.dispose(); this._tiles = null; this.stats.tiles = 0; } if (!c.ativo) this._restaurarTudo(); },
    /** Extensão do mapa (para sugerir o modo extenso). */
    extensao(map) { map = map || this.mapa(); if (!map) return 0; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; (map.objects || []).forEach((o) => { x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); z0 = Math.min(z0, o.y); z1 = Math.max(z1, o.y); }); (map.walls || []).forEach((w) => { x0 = Math.min(x0, w.x1, w.x2); x1 = Math.max(x1, w.x1, w.x2); z0 = Math.min(z0, w.y1, w.y2); z1 = Math.max(z1, w.y1, w.y2); }); return isFinite(x0) ? Math.max(x1 - x0, z1 - z0) : 0; },
    /** Quadtree dos objetos residentes (refeito só quando o conjunto muda). */
    indice(map) {
      map = map || this.mapa(); if (!map) return null; const objs = map.objects || [];
      const sig = map.id + ':' + objs.length + ':' + (objs.length ? Math.round(objs[0].x * 10) + ',' + Math.round(objs[objs.length - 1].y * 10) : '');
      if (this.qt && sig === this._sigQt && performance.now() - (this._tQt || 0) < 3000) return this.qt;
      const qt = QuadtreeEspacial.raiz(); objs.forEach((o) => { if (isFinite(o.x) && isFinite(o.y)) qt.inserir({ id: o.id, x: +o.x, z: +o.y, r: raioObj(o), o }); }); this.qt = qt; this._sigQt = sig; this._tQt = performance.now(); return qt;
    },
    // ── hibernação ──
    /** O ponto (x, z) está num bloco ativo? (fora do modo extenso: sempre true) */
    ativoEm(x, z) { const c = this._c; if (!c || !c.ativo || !c.hibernacao || !this.ativos) return true; const t = Tiles.tileDe(x, z, Tiles.nivelPara(c.tamChunk)); return this.ativos.has(t.chave); },
    comodoAtivo(cm) { if (!cm || !cm.pontos || !cm.pontos.length) return true; return cm.pontos.some((p) => this.ativoEm(+p[0], +p[1])) || this.ativoEm(cm.pontos.reduce((a, p) => a + +p[0], 0) / cm.pontos.length, cm.pontos.reduce((a, p) => a + +p[1], 0) / cm.pontos.length); },
    _ativosDoFoco(c, foco) {
      const nivel = Tiles.nivelPara(c.tamChunk), L = Tiles.tamanho(nivel), set = new Set();
      foco.forEach((f) => {
        const r = f.r; for (let x = f.x - r; x <= f.x + r + L; x += L) for (let z = f.z - r; z <= f.z + r + L; z += L) {
          const t = Tiles.tileDe(Math.min(x, f.x + r), Math.min(z, f.z + r), nivel), cx = t.x0 + L / 2, cz = t.z0 + L / 2;
          const dist = Math.hypot(Math.max(0, Math.abs(f.x - cx) - L / 2), Math.max(0, Math.abs(f.z - cz) - L / 2)); if (dist > r) continue;
          if (f.fr && dist > 30) { const b = new THREE.Box3(new THREE.Vector3(t.x0, -5, t.z0), new THREE.Vector3(t.x0 + L, 40, t.z0 + L)); if (!f.fr.intersectsBox(b)) continue; }   // fora da vista e não colado na câmera
          set.add(t.chave);
        }
      });
      return set;
    },
    /** Focos de interesse: câmera do 3D (com frustum) e/ou a área visível do 2D. */
    focos(raio, comFrustum) {
      const out = [], v = window.View3D;
      if (v && v._running && v._engine && v._engine.camera3) { const cam = v._engine.camera3; let fr = null; if (comFrustum) { cam.updateMatrixWorld(); fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); } out.push({ x: cam.position.x, z: cam.position.z, r: raio, fr }); }
      const V = vista2D(); if (V && !(v && v._running)) out.push({ x: V.cx, z: V.cz, r: Math.min(V.raio, raio) });   /* 2D macro: só o miolo (até o raio) carrega; o resto fica como contorno leve */
      return out;
    },
    // ── 4a. memória da GPU: descarrega malhas de objetos distantes e reconstrói ao voltar ──
    _podeDescarregar(o) {
      if (!o || /^(rack|telha|piso|terreno|grama|laje)/.test(o.tipo) || /^ct-/.test(o.tipo) || o.rackId) return false;
      if (window.RedeEquip && RedeEquip.ehEquipRede && RedeEquip.ehEquipRede(o.tipo)) return false;
      return raioObj(o) < 8;   // objetos enormes (pisos, terrenos) ficam sempre
    },
    _descarregarMalha(eng, o) {
      const g = eng._group; if (!g) return false; const eDeste = (n) => n && n.userData && n.userData.pick && n.userData.pick.ref === o;
      const nos = g.children.filter((n) => { if (eDeste(n)) return true; let a = false; n.traverse && n.traverse((x) => { if (eDeste(x)) a = true; }); return a; });
      if (!nos.length) return false;
      nos.forEach((n) => { g.remove(n); n.traverse((m) => { if (m.userData && m.userData._inst) { const pool = eng._instancedPools && eng._instancedPools[m.userData._inst.poolKey]; if (pool) { pool.mesh.setMatrixAt(m.userData._inst.index, new THREE.Matrix4().makeScale(0, 0, 0)); pool.mesh.instanceMatrix.needsUpdate = true; } } if (!m.isMesh && !m.isLine && !m.isPoints) return; if (m.geometry) m.geometry.dispose(); const ms = Array.isArray(m.material) ? m.material : [m.material]; ms.forEach((mt) => { if (!mt || (mt.userData && mt.userData.compartilhado)) return; if (mt.map && mt.map.isTexture && !(mt.map.userData && mt.map.userData.compartilhado)) mt.map.dispose(); mt.dispose(); }); }); });
      eng._pickMeshes = (eng._pickMeshes || []).filter((m) => !eDeste(m)); eng.pickables = (eng.pickables || []).filter((p) => p.ref !== o);
      if (eng._setupCullMeshes && !this._loteCull) eng._setupCullMeshes();
      return true;
    },
    _memoria(eng, map, c) {
      const cam = eng.camera3.position, R = c.raioMemoria, carregados = new Set((eng.pickables || []).map((p) => p && p.ref && p.ref.id).filter(Boolean));
      let orc = c.porQuadro; this._loteCull = true; let mexeu = false;
      // descarrega (com folga de 20 %: evita liga-desliga na borda)
      for (const o of map.objects || []) { if (orc <= 0) break; if (!this._podeDescarregar(o) || this.desc.has(o.id) || !carregados.has(o.id)) continue; if (Math.hypot(o.x - cam.x, o.y - cam.z) > R * 1.2) { if (this._descarregarMalha(eng, o)) { this.desc.add(o.id); this.stats.descarregados++; orc--; mexeu = true; } } }
      this._loteCull = false; if (mexeu && eng._setupCullMeshes) eng._setupCullMeshes();
      // recarrega os que voltaram para dentro do raio (consulta no quadtree)
      const qt = this.indice(map); if (!qt) return; orc = c.porQuadro;
      for (const it of qt.raio(cam.x, cam.z, R)) { if (orc <= 0) break; if (!this.desc.has(it.id)) continue; try { eng.rebuildObjectIncremental(it.o); } catch (e) { /* ignora */ } this.desc.delete(it.id); this.stats.recarregados++; orc--; }
    },
    _restaurarTudo() { const v = window.View3D, eng = v && v._engine, map = v && v._map; if (eng && map && this.desc.size) (map.objects || []).forEach((o) => { if (this.desc.has(o.id)) try { eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }); this.desc.clear(); this.ativos = null; OrigemFlutuante.ativa = false; OrigemFlutuante.O.x = OrigemFlutuante.O.z = 0; },
    // ── por quadro (3D) ──
    quadro(dt, view, eng) {
      const map = view._map; if (!map || !eng || !eng.camera3) return; const c = this._c = this.cfg(map);
      const agora = performance.now(), reaberto = agora - (this._ultQ || 0) > 1500; this._ultQ = agora;
      if (this._eng !== eng) { this._eng = eng; this.desc.clear(); if (this._tiles) { this._tiles.dispose(); this._tiles = null; } OrigemFlutuante.instalar(eng); }
      if (reaberto) { this.desc.clear(); this._voo(view, map, c); }   // 3D aberto agora (a cena foi refeita inteira)
      const cam = eng.camera3.position;
      OrigemFlutuante.atualizar(cam.x, cam.z, c.ativo && c.origemFlutuante ? c.limiteOrigem : Infinity);
      if (c.terreno) { if (!this._tiles) this._tiles = new GerenciadorTiles(eng); if (this._tiles.grupo.parent !== eng.scene) eng.scene.add(this._tiles.grupo); if (performance.now() - this._t > 250) { this._t = performance.now(); this._tiles.quadro(eng.camera3, c.nivelMax); this.stats.tiles = this._tiles.tiles.size; } }
      if (!c.ativo) { if (this.desc.size) this._restaurarTudo(); return; }
      if (performance.now() - this._tMem < 400) return; this._tMem = performance.now();
      if (c.hibernacao) { this.ativos = this._ativosDoFoco(c, this.focos(c.raioLogico, true)); this.stats.blocosAtivos = this.ativos.size; this.stats.hibernando = (map.objects || []).filter((o) => !this.ativoEm(o.x, o.y)).length; } else this.ativos = null;
      if (c.memoria) this._memoria(eng, map, c);
      if (c.particionado && performance.now() - this._tDados > 1500) { this._tDados = performance.now(); this.sincronizarBlocos(); }
    },
    /** Transição 2D → 3D: num mapa extenso, a câmera chega voando de cima até o centro da área vista no 2D. */
    _voo(view, map, c) {
      if (!c.ativo || !c.transicao || !view.flyCameraTo) return; const V = vista2D(); if (!V) return; const x = V.cx, z = V.cz;
      setTimeout(() => { try { view.flyCameraTo(x, z, undefined, { mode: 'decima' }); } catch (e) { /* ignora */ } }, 300);
    },
    // ── 5. blocos no IndexedDB ──
    _nivelDados(c) { return Tiles.nivelPara(c.tamChunk); },
    _chaveObj(map, o, c) { return map.id + ':' + Tiles.tileDe(+o.x, +o.y, this._nivelDados(c)).chave; },
    /** Componentes ligados (cabos, rack, ligações elétricas): andam juntos entre o mapa e o banco. */
    _grupos(map) {
      const pai = new Map(), achar = (a) => { while (pai.get(a) !== a) { pai.set(a, pai.get(pai.get(a))); a = pai.get(a); } return a; }, unir = (a, b) => { if (!pai.has(a) || !pai.has(b)) return; const x = achar(a), y = achar(b); if (x !== y) pai.set(x, y); };
      (map.objects || []).forEach((o) => pai.set(o.id, o.id));
      (map.objects || []).forEach((o) => { if (o.rackId) unir(o.id, o.rackId); if (o.eletrica && o.eletrica.upsId) unir(o.id, o.eletrica.upsId); });
      (map.pcCabos || []).forEach((k) => unir(k.a && k.a.obj, k.b && k.b.obj)); (map.cabos || []).forEach((k) => unir(k.de && k.de.obj, k.para && k.para.obj));
      ((map.eletrica && map.eletrica.ligacoes) || []).forEach((l) => unir(l.de, l.para));
      return achar;
    },
    /** Liga a partição: grava cada bloco no IndexedDB e deixa no mapa só os blocos perto da vista. */
    async particionar() {
      const map = window.MapView && MapView._map; if (!map) return { ok: false, motivo: 'Abra um mapa.' };
      const c = this.cfg(map); c.ativo = true; c.particionado = true; c.carregados = c.carregados || []; this.mapas().forEach((m) => { if (m.id === map.id) m.extenso = c; });
      const r = await this.sincronizarBlocos(true); if (TI()) TI().salvar(map); return Object.assign({ ok: true }, r || {});
    },
    /** Lê os blocos que entraram no raio e devolve ao banco os que saíram (com as alterações). */
    /** Fila única: partição, sincronização e "reunir" nunca rodam ao mesmo tempo (senão um bloco poderia ser gravado depois de lido e apagado). */
    _serial(fn) { const p = (this._fila || Promise.resolve()).then(fn, fn); this._fila = p.catch(() => {}); return p; },
    sincronizarBlocos(forcar) {
      if (this._pend && !forcar) return Promise.resolve(null); this._pend = true;
      return this._serial(() => this._sincronizar()).finally(() => { this._pend = false; });
    },
    async _sincronizar() {
      {
        const map = window.MapView && MapView._map; if (!map) return null; const c = this.cfg(map); if (!c.particionado) return null;
        const quer = this._ativosDoFoco(c, this.focos(c.raioDados, false)); const pref = map.id + ':', querCh = new Set([...quer].map((k) => pref + k));
        c.indice = c.indice || {}; c.carregados = c.carregados || [];
        // (a) descarregar: grupos de objetos residentes cujos membros estão TODOS fora dos blocos desejados
        const achar = this._grupos(map), grupos = new Map(); (map.objects || []).forEach((o) => { const g = achar(o.id); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(o); });
        const sair = new Map(); grupos.forEach((objs) => { if (objs.some((o) => querCh.has(this._chaveObj(map, o, c)))) return; const k = this._chaveObj(map, objs[0], c); if (!sair.has(k)) sair.set(k, []); sair.get(k).push(...objs); });
        let gravados = 0, lidos = 0;
        for (const [k, objs] of sair) {
          const ant = (await ChunkStore.ler(k)) || { objetos: [], cabos: [], pcCabos: [] }, ids = new Set(objs.map((o) => o.id));
          const novo = { chave: k, objetos: ant.objetos.filter((o) => !ids.has(o.id)).concat(objs.map((o) => JSON.parse(JSON.stringify(o)))), cabos: (ant.cabos || []).filter((x) => !ids.has(x.de && x.de.obj)).concat((map.cabos || []).filter((x) => ids.has(x.de && x.de.obj))), pcCabos: (ant.pcCabos || []).filter((x) => !ids.has(x.a && x.a.obj)).concat((map.pcCabos || []).filter((x) => ids.has(x.a && x.a.obj))) };
          await ChunkStore.gravar(k, novo); gravados += objs.length;
          this.mapas().forEach((m) => { if (m.id !== map.id) return; m.objects = (m.objects || []).filter((o) => !ids.has(o.id)); if (m.cabos) m.cabos = m.cabos.filter((x) => !ids.has(x.de && x.de.obj)); if (m.pcCabos) m.pcCabos = m.pcCabos.filter((x) => !ids.has(x.a && x.a.obj)); });
          this._removerDo3D(ids);
          c.indice[k] = { n: novo.objetos.length, chave: k }; c.carregados = c.carregados.filter((x) => x !== k);
        }
        // (b) carregar: blocos desejados que estão no banco e ainda não carregados (o que já está no mapa vence: sem duplicar por id)
        for (const k of querCh) {
          if (c.carregados.indexOf(k) >= 0 || !c.indice[k]) continue;
          const ch = await ChunkStore.ler(k); c.carregados.push(k); if (!ch) continue;
          this.mapas().forEach((m) => { if (m.id !== map.id) return; const tem = new Set((m.objects || []).map((o) => o.id)); const novos = ch.objetos.filter((o) => !tem.has(o.id)).map((o) => JSON.parse(JSON.stringify(o))); m.objects = (m.objects || []).concat(novos); if (ch.cabos && ch.cabos.length) { m.cabos = m.cabos || []; const tc = new Set(m.cabos.map((x) => x.id)); m.cabos.push(...ch.cabos.filter((x) => !tc.has(x.id)).map((x) => JSON.parse(JSON.stringify(x)))); } if (ch.pcCabos && ch.pcCabos.length) { m.pcCabos = m.pcCabos || []; const tp = new Set(m.pcCabos.map((x) => x.id)); m.pcCabos.push(...ch.pcCabos.filter((x) => !tp.has(x.id)).map((x) => JSON.parse(JSON.stringify(x)))); } if (m === (window.View3D && View3D._map)) this._adicionarAo3D(novos); lidos += novos.length; });
        }
        // blocos residentes entram no índice (contagem) para o 2D
        (map.objects || []).forEach((o) => { const k = this._chaveObj(map, o, c); if (querCh.has(k) && c.carregados.indexOf(k) < 0) c.carregados.push(k); });
        this.mapas().forEach((m) => { if (m.id === map.id) m.extenso = c; });
        if (gravados || lidos) { this.qt = null; if (TI()) TI().salvar(map); if (window.MapView) MapView._redrawDirty = true; }
        this.stats.blocosGuardados = Object.keys(c.indice).filter((k) => c.carregados.indexOf(k) < 0).length;
        return { gravados, lidos };
      }
    },
    _removerDo3D(ids) { const v = window.View3D, eng = v && v._engine; if (!eng || !eng._ready || !v._running) return; (eng.pickables || []).filter((p) => p.ref && ids.has(p.ref.id)).map((p) => p.ref).forEach((o) => this._descarregarMalha(eng, o)); ids.forEach((id) => this.desc.delete(id)); },
    _adicionarAo3D(objs) { const v = window.View3D, eng = v && v._engine; if (!eng || !eng._ready || !v._running) return; objs.forEach((o) => { try { eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }); },
    /** Desfaz a partição: lê todos os blocos de volta para o mapa. */
    reunir() { return this._serial(() => this._reunir()); },
    async _reunir() {
      const map = window.MapView && MapView._map; if (!map) return 0; const c = this.cfg(map); let n = 0; c.particionado = false;   // para a sincronização automática já no início
      for (const k of Object.keys(c.indice || {})) { const ch = await ChunkStore.ler(k); if (ch) this.mapas().forEach((m) => { if (m.id !== map.id) return; const tem = new Set((m.objects || []).map((o) => o.id)); const novos = ch.objetos.filter((o) => !tem.has(o.id)).map((o) => JSON.parse(JSON.stringify(o))); m.objects = (m.objects || []).concat(novos); if (ch.cabos) { m.cabos = m.cabos || []; const tc = new Set(m.cabos.map((x) => x.id)); m.cabos.push(...ch.cabos.filter((x) => !tc.has(x.id))); } if (ch.pcCabos) { m.pcCabos = m.pcCabos || []; const tp = new Set(m.pcCabos.map((x) => x.id)); m.pcCabos.push(...ch.pcCabos.filter((x) => !tp.has(x.id))); } if (m === (window.View3D && View3D._map)) this._adicionarAo3D(novos); if (m === map) n += novos.length; }); await ChunkStore.gravar(k, null); }
      c.particionado = false; c.indice = {}; c.carregados = []; this.mapas().forEach((m) => { if (m.id === map.id) m.extenso = c; }); this.qt = null; if (TI()) TI().salvar(map); if (window.MapView) MapView._redrawDirty = true; return n;
    },
    // ── 2D: grade de blocos (vetores leves) e blocos guardados (contorno + contagem) ──
    desenhar2D(ctx, R) {
      const map = R.mapData; if (!map || !map.extenso) return; const c = this.cfg(map); if (!c.ativo) return;
      if (c.particionarAoAbrir && window.MapView && MapView._map === map && !this._partAuto) { this._partAuto = true; delete c.particionarAoAbrir; this.particionar().then((r) => { this._partAuto = false; try { if (window.Utils && Utils.toast) Utils.toast('🧩 Mapa importado grande: guardado em blocos regionais (' + ((r && r.gravados) || 0) + ' objeto(s) fora da vista).', { duration: 4000 }); } catch (e) { /* sem UI */ } }, () => { this._partAuto = false; }); }   /* [172ª] pedido pela importação de mapa em texto (TextMapas.aplicar) */
      const z = (R.view && R.view.zoom) || 32, cv = R.canvas, nivel = Tiles.nivelPara(c.tamChunk), L = Tiles.tamanho(nivel); if (!cv) return;
      const V = vista2D(R), x0 = V.cx - V.raio, x1 = V.cx + V.raio, z0 = V.cz - V.raio, z1 = V.cz + V.raio;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (L * z >= 12 && (x1 - x0) / L < 400) {   // grade dos blocos
        ctx.strokeStyle = 'rgba(56,189,248,0.18)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let x = Math.floor((x0 + MEIA) / L) * L - MEIA; x <= x1; x += L) { const p = R.worldToScreen(x, z0), q = R.worldToScreen(x, z1); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); }
        for (let zz = Math.floor((z0 + MEIA) / L) * L - MEIA; zz <= z1; zz += L) { const p = R.worldToScreen(x0, zz), q = R.worldToScreen(x1, zz); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); }
        ctx.stroke();
      }
      const pref = map.id + ':'; Object.keys(c.indice || {}).forEach((k) => {   // blocos guardados no IndexedDB
        if ((c.carregados || []).indexOf(k) >= 0) return; const [, tx, ty] = k.slice(pref.length).split(':').map(Number); const bl = Tiles.limites(tx, ty, nivel);
        if (bl.x1 < x0 || bl.x0 > x1 || bl.z1 < z0 || bl.z0 > z1) return; const p = R.worldToScreen(bl.x0, bl.z0), q = R.worldToScreen(bl.x1, bl.z1);
        ctx.fillStyle = 'rgba(56,189,248,0.07)'; ctx.strokeStyle = 'rgba(56,189,248,0.55)'; ctx.setLineDash([6, 4]); ctx.fillRect(p.x, p.y, q.x - p.x, q.y - p.y); ctx.strokeRect(p.x, p.y, q.x - p.x, q.y - p.y); ctx.setLineDash([]);
        const lw = Math.abs(q.x - p.x); if (lw > 34) { const n = c.indice[k].n; ctx.fillStyle = 'rgba(186,230,253,0.9)'; ctx.font = '11px system-ui'; ctx.fillText(lw > 120 ? '🗄️ ' + n + (n === 1 ? ' objeto guardado' : ' objetos guardados') : '🗄️ ' + n, Math.min(p.x, q.x) + 4, Math.min(p.y, q.y) + 14); }
      });
      if (TI() && TI().debug && TI().debug() && this.qt) { ctx.strokeStyle = 'rgba(250,204,21,0.35)'; this.qt.nos((n) => { if (!n.itens.length && !n.filhos) return; const p = R.worldToScreen(n.c.x0, n.c.z0), q = R.worldToScreen(n.c.x1, n.c.z1); if (Math.abs(q.x - p.x) < 4 || Math.abs(q.x - p.x) > 20000) return; ctx.strokeRect(p.x, p.y, q.x - p.x, q.y - p.y); }); }
      ctx.restore();
    },
    // ── coordenadas geográficas (opcional): origem lat/lon do mapa → lat/lon da câmera (plano tangente local) ──
    latLon(x, z, map) { const g = (map || this.mapa() || {}).geo; if (!g || g.lat == null) return null; const R = 6378137, lat = g.lat + (-z / R) * 180 / Math.PI, lon = g.lon + (x / (R * Math.cos(g.lat * Math.PI / 180))) * 180 / Math.PI; return { lat, lon }; },
  };

  // ───────────────────────── painel 🗺️ Mapa extenso ─────────────────────────
  const Painel = {
    abrir() { if (!IT()) return; this._p = IT().painel('mx-painel', '🗺️ Mapa extenso', { largura: 430, aoFechar: () => clearInterval(this._t) }); this.render(); clearInterval(this._t); this._t = setInterval(() => this.info(), 700); },
    render() {
      const map = MX.mapa(); const c = MX.cfg(map), ext = MX.extensao(map), q = (s) => this._p.corpo.querySelector(s);
      const ch = (k, r, d) => `<label style="display:flex;gap:8px;align-items:flex-start;margin:5px 0"><input type="checkbox" data-c="${k}" ${c[k] ? 'checked' : ''}><span>${r}${d ? '<br><small style="opacity:.7">' + d + '</small>' : ''}</span></label>`;
      const num = (k, r, min, max, passo) => `<label style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:13px">${r} <input type="number" data-n="${k}" value="${c[k]}" min="${min}" max="${max}" step="${passo}" style="width:90px"></label>`;
      this._p.corpo.innerHTML = `<p style="font-size:12px;opacity:.8;margin:0 0 6px">Extensão atual do mapa: <b>${ext >= 1000 ? (ext / 1000).toFixed(2).replace('.', ',') + ' km' : Math.round(ext) + ' m'}</b> · ${(map && map.objects || []).length} objetos carregados.${ext > 800 && !c.ativo ? ' <b>Recomendado ligar.</b>' : ''}</p>
        ${ch('ativo', '<b>Modo mapa extenso</b>', 'Liga os recursos abaixo para este mapa (fica salvo nele).')}
        ${ch('origemFlutuante', 'Origem flutuante (sem trepidação longe do centro)', 'A partir de ' + c.limiteOrigem + ' m do ponto (0, 0) o 3D é desenhado centrado na câmera.')}
        ${ch('memoria', 'Descarregar da memória os objetos distantes', 'Malhas além do raio de memória saem da GPU (dispose) e voltam ao se aproximar.')}${num('raioMemoria', 'Raio de memória (m)', 50, 5000, 10)}
        ${ch('hibernacao', 'Hibernar o que está fora da vista', 'Boot de PCs, insetos, simulação térmica e sons contínuos param nos blocos fora do raio lógico ou fora da vista.')}${num('raioLogico', 'Raio lógico (m)', 30, 5000, 10)}
        ${ch('terreno', 'Terreno em blocos com nível de detalhe (quadtree)', 'Chão em blocos: perto da câmera os blocos se dividem em 4 (mais detalhe); longe se juntam. Útil em mapas abertos.')}
        ${ch('transicao', 'Transição 2D → 3D chegando de cima', 'Ao abrir o "Ver em 3D", a câmera desce voando até a área vista no 2D.')}
        <div style="border-top:1px solid rgba(127,127,127,.3);margin:8px 0;padding-top:8px"><b>Blocos no banco (IndexedDB)</b><br><small style="opacity:.75">Guarda os objetos por blocos de ${c.tamChunk} m; só os perto da vista ficam carregados (raio ${c.raioDados} m). Objetos ligados (cabos, rack, ligações elétricas) andam juntos. "Reunir tudo" desfaz.</small>
        ${num('tamChunk', 'Tamanho do bloco (m)', 16, 1024, 16)}${num('raioDados', 'Raio de dados (m)', 100, 20000, 50)}
        <div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="btn sm ${c.particionado ? 'secondary' : ''}" id="mx-part">${c.particionado ? '↻ Sincronizar blocos' : '🧩 Particionar este mapa'}</button>${c.particionado ? '<button type="button" class="btn sm secondary" id="mx-reunir">⤺ Reunir tudo</button>' : ''}</div></div>
        <div id="mx-info" style="font-size:12px;opacity:.85;margin-top:8px;font-family:monospace"></div>`;
      this._p.corpo.querySelectorAll('[data-c]').forEach((i) => { i.onchange = () => { MX.definir({ [i.dataset.c]: i.checked }); }; });
      this._p.corpo.querySelectorAll('[data-n]').forEach((i) => { i.onchange = () => { const v = Math.max(+i.min, Math.min(+i.max, +i.value || +i.min)); MX.definir({ [i.dataset.n]: v }); }; });
      q('#mx-part').onclick = async () => { q('#mx-part').disabled = true; const r = c.particionado ? await MX.sincronizarBlocos(true) : await MX.particionar(); IT().toast(r && r.ok === false ? r.motivo : '🧩 Blocos sincronizados: ' + ((r && r.gravados) || 0) + ' objeto(s) guardados, ' + ((r && r.lidos) || 0) + ' lido(s).'); this.render(); };
      const re = q('#mx-reunir'); if (re) re.onclick = async () => { re.disabled = true; const n = await MX.reunir(); IT().toast('⤺ ' + n + ' objeto(s) de volta ao mapa. Partição desfeita.'); this.render(); };
      this.info();
    },
    info() {
      if (!this._p || !this._p.el.isConnected) { clearInterval(this._t); return; } const el = this._p.corpo.querySelector('#mx-info'); if (!el) return;
      const v = window.View3D, cam = v && v._running && v._engine && v._engine.camera3 && v._engine.camera3.position, s = MX.stats, O = OrigemFlutuante.O, ll = cam && MX.latLon(cam.x, cam.z);
      el.innerHTML = (cam ? 'Câmera (mundo, 64 bits): x ' + cam.x.toFixed(2) + ' · z ' + cam.z.toFixed(2) + '<br>Origem flutuante: ' + (OrigemFlutuante.ativa ? '(' + O.x + ', ' + O.z + ') → câmera local (' + (cam.x - O.x).toFixed(2) + ', ' + (cam.z - O.z).toFixed(2) + ')' : 'no zero (perto do centro)') + (ll ? '<br>Lat/lon: ' + ll.lat.toFixed(6) + ', ' + ll.lon.toFixed(6) : '') + '<br>' : 'Abra o "Ver em 3D" para ver a câmera.<br>')
        + 'Blocos ativos: ' + (s.blocosAtivos || 0) + ' · objetos hibernando: ' + (s.hibernando || 0) + '<br>Malhas fora da GPU agora: ' + MX.desc.size + ' (descarregadas ' + s.descarregados + ', recarregadas ' + s.recarregados + ')<br>Tiles de terreno: ' + (s.tiles || 0) + (MX._tiles ? ' (criados ' + MX._tiles.criados + ', descartados ' + MX._tiles.descartados + ')' : '') + (s.blocosGuardados != null ? '<br>Blocos guardados no banco: ' + s.blocosGuardados : '');
    },
  };
  MX.Painel = Painel;
  window.MapaExtenso = MX;

  // ───────────────────────── ligações com os outros módulos (hibernação) ─────────────────────────
  function ganchos() {
    if (window.UnifiedAudioManager && !UnifiedAudioManager.chunkAtivo) UnifiedAudioManager.chunkAtivo = (x, z) => MX.ativoEm(x, z);
    const S = window.PCSim; if (S && S._avancar && !S._mx) { S._mx = true; const av = S._avancar; S._avancar = function (o) { if (o && !MX.ativoEm(+o.x || 0, +o.y || 0)) return; return av.apply(this, arguments); }; }   // boot de PCs hiberna fora da vista
    const I = window.InsectSwarmSystem; if (I && I.passo && !I._mx) { I._mx = true; const ps = I.passo; I.passo = function () {   // lâmpadas em blocos hibernando não ganham enxame
      const c = MX._c, E = window.Eletrica, map = window.View3D && View3D._map; if (!c || !c.ativo || !c.hibernacao || !E || !map) return ps.apply(this, arguments);
      const mud = []; (map.objects || []).forEach((o) => { if (o.visibility !== false && E.classeDe(o.tipo) === 'lampada' && !MX.ativoEm(o.x, o.y)) { mud.push([o, Object.prototype.hasOwnProperty.call(o, 'visibility'), o.visibility]); o.visibility = false; } });
      try { return ps.apply(this, arguments); } finally { mud.forEach(([o, tinha, v]) => { if (tinha) o.visibility = v; else delete o.visibility; }); }
    }; }
  }
  ganchos(); document.addEventListener('DOMContentLoaded', ganchos);
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => { ganchos(); MX.quadro(dt, view, eng); });
  // 2D: sincroniza blocos conforme a área visível também (sem o 3D aberto)
  setInterval(() => { try { const map = window.MapView && MapView._map; if (map && map.extenso && map.extenso.particionado && !(window.View3D && View3D._running)) MX.sincronizarBlocos(); } catch (e) { /* ignora */ } }, 2000);
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-extenso'); if (b) { e.stopPropagation(); Painel.abrir(); } }, true);
  if (window.MapConfigExtras) MapConfigExtras.registrar({
    id: 'extenso170', ordem: 40,
    html: () => `<div class="mapconfig-section"><h4>🗺️ Mapa extenso</h4><span class="d" style="display:block;margin-bottom:6px">Para mapas muito grandes (bairros, cidades, terrenos): origem flutuante, descarregar da memória o que está longe, hibernar o que está fora da vista, terreno em blocos (quadtree) e guardar os objetos por blocos no banco.</span><button type="button" class="btn sm secondary" id="mc-mx">🗺️ Abrir o painel do mapa extenso</button></div>`,
    wire: (modal) => { const b = modal.querySelector('#mc-mx'); if (b) b.onclick = () => Painel.abrir(); },
  });
})();
