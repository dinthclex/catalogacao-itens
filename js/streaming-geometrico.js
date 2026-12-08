/* [318ª] "Sobre as limitações, pesquise sobre o funcionamento do nanite da Unreal Engine e implemente uma versão semelhante no renderizador."
   + prompt-IA "nanite" (StreamingGeometricoVirtual: aglomerados, erro em pixels na tela, culling por pedaço, streaming assíncrono, descarte de
   memória, prioridade no voo TWEEN e transição por pontilhado).

   window.StreamingGeometricoVirtual (classe) e window.NaniteWeb (instância global do Ver em 3D).

   COMO O NANITE FUNCIONA (Karis, SIGGRAPH 2021) → O QUE FAZEMOS NA WEB (WebGL 2, sem compute shader, sem dependências):
   1. Aglomerados de 128 triângulos agrupados e simplificados pela metade com as bordas do grupo travadas, formando um DAG; o erro de cada nível
      é projetado na tela e um aglomerado é desenhado quando o SEU erro é ≤ ~1 pixel e o do PAI é maior.
      → Aqui: a malha do monumento/estádio é quebrada numa OCTREE em pedaços (chunks) de até ~6 mil triângulos (o custo na web é a chamada
        de desenho, então pedaços maiores que os 128 do Nanite). Cada pedaço tem níveis simplificados por AGRUPAMENTO DE VÉRTICES numa grade
        GLOBAL (o mesmo vértice cai na mesma célula em todos os pedaços → sem rachaduras entre pedaços do mesmo nível): células de 0,3 m, 1 m e
        3,5 m. Erro do nível = meia diagonal da célula; erros crescem a cada nível (monótono, como o DAG). Seleção: o nível mais simples cujo
        erro projetado (Screen Space Error) fica abaixo do limiar em pixels (padrão 2 px).
   2. Culling hierárquico (frustum + oclusão em 2 passos com HZB) → aqui: frustum por pedaço (esfera × pirâmide da câmera); o pedaço fora da
      vista sai do desenho na hora (visible = false). Oclusão por HZB precisa de compute shader e fica de fora.
   3. Streaming de páginas sob demanda + descarte → aqui: os níveis simplificados são gerados numa FILA assíncrona (orçamento de 3 ms por
      quadro, prioridade pelo erro projetado e pelo destino do voo); o nível mais simples de cada pedaço fica sempre residente (como as
      raízes do Nanite); níveis sem uso há 20 s saem (geometry.dispose) e o nível nativo sai da memória de vídeo (volta sozinho quando for
      desenhado de novo).
   4. Trocas binárias sem "pulo" visível → aqui: pontilhado ordenado (Bayer 4 × 4) cruzando os dois níveis em 0,3 s.
   5. Rasterização por software e visibility buffer: fora do alcance do WebGL — o equivalente é desenhar menos triângulos (níveis) e menos
      pedaços (culling). */
(function () {
  'use strict';
  const cfg = () => { try { return (window.MapConfig && MapConfig._cache) || {}; } catch (e) { return {}; } };
  const PADRAO = { nanite318: true, nanErroPx318: 2, nanCluster318: 6000, nanFade318: true, nanVer318: false, nanMemoria318: true };
  const opt = (k) => { const v = cfg()[k]; return v == null ? PADRAO[k] : v; };
  const CELULAS = [0.3, 1.0, 3.5];   /* tamanho da célula (m) dos níveis 1, 2 e 3 */
  const BAYER = 'float bayer318(vec2 p) { int x = int(mod(p.x, 4.0)); int y = int(mod(p.y, 4.0)); int i = x + y * 4; float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0); return (m[i] + 0.5) / 16.0; }';

  /* ───────────── material: pontilhado da troca de nível ─────────────
     O three.js só reenvia os uniformes de um material embutido quando o material muda entre dois desenhos; por isso a troca usa CLONES
     temporários ("entrando" e "saindo") com o uniforme próprio — o programa da placa é o mesmo do original (mesma chave), sem recompilar. */
  const _comDither = new WeakSet();
  function prepararMaterial(m) {
    if (!m || _comDither.has(m) || m.isShaderMaterial) return; _comDither.add(m);
    const U = { value: 0 }; m.userData.nanU318 = U;
    const ant = m.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) {
      if (ant) ant.call(this, sh, r);
      sh.uniforms.uNan318 = U;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uNan318;\n' + BAYER + '\nvoid main() {\n  if (uNan318 != 0.0) { float b318 = bayer318(gl_FragCoord.xy); if (uNan318 > 0.0 ? b318 >= uNan318 : b318 < -uNan318) discard; }');
    };
    const ck = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
    m.customProgramCacheKey = () => 'nan318|' + ck(); m.needsUpdate = true;
  }
  function cloneTransicao(base) {
    const cl = base.clone(), U = { value: 0 }; cl.userData = Object.assign({}, base.userData, { nanU318: U, transicao318: true });
    const f = base.onBeforeCompile; cl.onBeforeCompile = function (sh, r) { if (f) f.call(base, sh, r); sh.uniforms.uNan318 = U; };
    if (base.customProgramCacheKey) cl.customProgramCacheKey = base.customProgramCacheKey.bind(base);
    return cl;
  }
  function iniciarFade(malhas, sinal) { malhas.forEach((m) => { if (m.userData.base318) return; m.userData.base318 = m.material; if (!_comDither.has(m.material) && !(m.material.userData && m.material.userData.nanU318)) return; m.material = cloneTransicao(m.material); m.material.userData.sinal318 = sinal; }); }
  function fadeValor(malhas, v) { malhas.forEach((m) => { const U = m.material.userData && m.material.userData.transicao318 && m.material.userData.nanU318; if (U) U.value = v; }); }
  function fimFade(malhas) { malhas.forEach((m) => { const b = m.userData.base318; if (!b) return; if (m.material !== b && m.material.userData && m.material.userData.transicao318) m.material.dispose(); m.material = b; delete m.userData.base318; }); }

  /* ───────────── simplificação por agrupamento de vértices numa grade global ───────────── */
  function simplificar(T, base, s) {
    const p = base.attributes.position.array, n = base.attributes.normal ? base.attributes.normal.array : null, uv = base.attributes.uv ? base.attributes.uv.array : null;
    const nt = p.length / 9, P = [], N = [], UV = [], q = (v) => Math.floor(v / s), c = (k) => (k + 0.5) * s;
    for (let t = 0; t < nt; t++) {
      const i = t * 9, k = [];
      for (let v = 0; v < 3; v++) { const j = i + v * 3; k.push(q(p[j]), q(p[j + 1]), q(p[j + 2])); }
      if ((k[0] === k[3] && k[1] === k[4] && k[2] === k[5]) || (k[0] === k[6] && k[1] === k[7] && k[2] === k[8]) || (k[3] === k[6] && k[4] === k[7] && k[5] === k[8])) continue;   /* triângulo colapsou */
      for (let v = 0; v < 3; v++) { P.push(c(k[v * 3]), c(k[v * 3 + 1]), c(k[v * 3 + 2])); if (n) N.push(n[i + v * 3], n[i + v * 3 + 1], n[i + v * 3 + 2]); if (uv) { const u = (t * 3 + v) * 2; UV.push(uv[u], uv[u + 1]); } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (n) g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
    g.computeBoundingSphere(); return g;
  }

  /* ───────────── a classe ───────────── */
  class StreamingGeometricoVirtual {
    constructor() { this.inst = new Map(); this.fila = []; this.prio = null; this.estat = { pedacos: 0, visiveis: 0, porNivel: [0, 0, 0, 0], triangulos: 0, fila: 0, construidos: 0, descartados: 0 }; this._frustum = null; this._m = null; }
    static get CELULAS() { return CELULAS; }

    /** Quebra o grupo de detalhe (parte 'lod0' ou o grupo inteiro) de um objeto em pedaços com níveis. Chamar no `depois` do modelo, ANTES do
     *  prepararLOD (que clona os materiais dos pedaços para o pontilhado do LOD do objeto inteiro). */
    preparar(g, c, opc) {
      if (!g || !c || c.wf || (c.engine && c.engine._estudio3d) || opt('nanite318') === false) return null;
      const T = c.T || (c.engine && c.engine.THREE); if (!T) return null;
      let alvo = null; g.traverse((x) => { if (!alvo && x !== g && x.userData && x.userData.parte === 'lod0') alvo = x; }); if (!alvo) alvo = g;
      /* 1. triângulos estáticos, por material, no espaço do alvo */
      const porMat = new Map(), remover = [], meshPick = []; let total = 0;
      const dinamico = (x) => { for (let p = x; p && p !== alvo; p = p.parent) { const u = p.userData || {}; if (u.odMovel || u.odGira || u.giro282 || u.dinamico || (u.parte && p !== x && u.parte !== 'lod0') || u.nan318) return true; } return false; };
      alvo.updateMatrixWorld(true);
      const inv = new T.Matrix4().copy(alvo.matrixWorld).invert(), M = new T.Matrix4(), NM = new T.Matrix3();
      alvo.traverse((x) => {
        if (!x.isMesh || x.isInstancedMesh || x.isSkinnedMesh || Array.isArray(x.material) || !x.geometry || !x.geometry.attributes.position || dinamico(x) || (x.userData && x.userData.parte)) return;
        let geo = x.geometry.index ? x.geometry.toNonIndexed() : x.geometry;
        M.multiplyMatrices(inv, x.matrixWorld); NM.getNormalMatrix(M);
        const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv, cnt = pa.count;
        let L = porMat.get(x.material); if (!L) { L = { mat: x.material, p: [], n: [], uv: [], sombra: x.castShadow, rec: x.receiveShadow, ro: x.renderOrder }; porMat.set(x.material, L); }
        const v = new T.Vector3(), w = new T.Vector3();
        for (let i = 0; i < cnt; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(M); L.p.push(v.x, v.y, v.z); if (na) { w.fromBufferAttribute(na, i).applyMatrix3(NM).normalize(); L.n.push(w.x, w.y, w.z); } else L.n.push(0, 1, 0); if (ua) L.uv.push(ua.getX(i), ua.getY(i)); else L.uv.push(0, 0); }
        total += cnt / 3; remover.push(x); if (x.userData && x.userData.pick) meshPick.push(x.userData.pick);
        if (geo !== x.geometry) geo.dispose();
      });
      if (total < 2000) return null;   /* objeto pequeno: não vale a pena */
      /* 2. octree pelos centroides dos triângulos (todos os materiais juntos) */
      const tris = []; let mi = 0; const mats = [...porMat.values()];
      mats.forEach((L, k) => { const nt = L.p.length / 9; for (let t = 0; t < nt; t++) { const i = t * 9; tris.push(k, t, (L.p[i] + L.p[i + 3] + L.p[i + 6]) / 3, (L.p[i + 1] + L.p[i + 4] + L.p[i + 7]) / 3, (L.p[i + 2] + L.p[i + 5] + L.p[i + 8]) / 3); } mi += nt; });
      const nTri = tris.length / 5, maxTri = Math.max(1500, +opt('nanCluster318') || 6000), folhas = [];
      const dividir = (lista, min, max, prof) => {
        if (lista.length <= maxTri || prof > 9 || Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) < 12) { folhas.push(lista); return; }   /* pedaço de no mínimo ~12 m: na web o custo é a chamada de desenho */
        const cx = (min[0] + max[0]) / 2, cy = (min[1] + max[1]) / 2, cz = (min[2] + max[2]) / 2, F = [[], [], [], [], [], [], [], []];
        for (const t of lista) { const b = t * 5; F[(tris[b + 2] > cx ? 1 : 0) | (tris[b + 3] > cy ? 2 : 0) | (tris[b + 4] > cz ? 4 : 0)].push(t); }
        F.forEach((f, k) => { if (!f.length) return; dividir(f, [k & 1 ? cx : min[0], k & 2 ? cy : min[1], k & 4 ? cz : min[2]], [k & 1 ? max[0] : cx, k & 2 ? max[1] : cy, k & 4 ? max[2] : cz], prof + 1); });
      };
      const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      for (let t = 0; t < nTri; t++) for (let a = 0; a < 3; a++) { const v = tris[t * 5 + 2 + a]; if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; }
      dividir(Array.from({ length: nTri }, (_, i) => i), mn, mx, 0);
      /* 3. pedaços: um grupo com uma malha por material (nível 0 = nativo) */
      const raiz = new T.Group(); raiz.name = 'nanite318'; raiz.userData.nan318 = true; alvo.add(raiz);
      const pick = meshPick[0] || null, pedacos = [];
      folhas.forEach((lista, idx) => {
        const grp = new T.Group(); grp.userData.nan318 = true; raiz.add(grp);
        const porM = new Map(); for (const t of lista) { const b = t * 5, k = tris[b]; let a = porM.get(k); if (!a) { a = []; porM.set(k, a); } a.push(tris[b + 1]); }
        const base = []; const bb = new T.Box3();
        porM.forEach((ts, k) => {
          const L = mats[k], P = new Float32Array(ts.length * 9), N = new Float32Array(ts.length * 9), UV = new Float32Array(ts.length * 6);
          ts.forEach((t, j) => { P.set(L.p.slice(t * 9, t * 9 + 9), j * 9); N.set(L.n.slice(t * 9, t * 9 + 9), j * 9); UV.set(L.uv.slice(t * 6, t * 6 + 6), j * 6); });
          const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('uv', new T.BufferAttribute(UV, 2)); geo.computeBoundingBox(); geo.computeBoundingSphere(); bb.union(geo.boundingBox);
          prepararMaterial(L.mat);
          const m = new T.Mesh(geo, L.mat); m.castShadow = L.sombra; m.receiveShadow = L.rec; m.renderOrder = L.ro || 0; if (pick) m.userData.pick = pick; m.userData.nanNivel = 0; grp.add(m);
          base.push({ k, geo, mesh: m });
        });
        const esf = bb.getBoundingSphere(new T.Sphere());
        pedacos.push({ idx, grp, base, centro: esf.center.clone(), raio: esf.radius, niveis: [{ malhas: base.map((b) => b.mesh), err: 0, pronto: true, tris: lista.length }], atual: 0, novo: -1, fade: 0, uso: [performance.now()], gpu0: true, construindo: {} });
      });
      /* 4. tira as malhas originais (as geometrias eram só deste objeto) */
      remover.forEach((x) => { if (x.parent) x.parent.remove(x); if (!(x.geometry.userData && (x.geometry.userData.compartilhado || x.geometry.userData.odCompartilhado))) x.geometry.dispose(); });
      const I = { id: (c.obj && c.obj.id) || g.uuid, g, alvo, raiz, pedacos, T, eng: c.engine, tris: nTri, mats: mats.map((L) => L.mat) };
      this.inst.set(I.id, I); g.userData.nanite318 = I;
      /* o nível mais simples de cada pedaço já entra na fila (fica sempre residente, como as raízes do Nanite) */
      pedacos.forEach((p) => this._pedir(I, p, CELULAS.length, 0));
      return I;
    }
    /** Pedido de construção do nível `nv` de um pedaço (fila com prioridade) */
    _pedir(I, p, nv, prio) { if (p.niveis[nv] || p.construindo[nv]) return; p.construindo[nv] = true; this.fila.push({ I, p, nv, prio: prio || 0 }); }
    _construir(job) {
      const { I, p, nv } = job, T = I.T, s = CELULAS[nv - 1]; if (!p.grp.parent) return;
      const malhas = []; let tris = 0;
      p.base.forEach((b) => { const geo = simplificar(T, b.geo, s), n = geo.attributes.position.count / 3; if (!n) { geo.dispose(); return; } tris += n; const m = new T.Mesh(geo, b.mesh.material); m.castShadow = b.mesh.castShadow; m.receiveShadow = b.mesh.receiveShadow; m.renderOrder = b.mesh.renderOrder; if (b.mesh.userData.pick) m.userData.pick = b.mesh.userData.pick; m.userData.nanNivel = nv; m.visible = false; p.grp.add(m); malhas.push(m); });
      /* nível que quase não simplifica: não vale a memória — aponta para o anterior mais fino */
      const ant = p.niveis.slice(0, nv).reverse().find((x) => x && x.pronto);
      if (ant && ant.tris && tris > ant.tris * 0.85 && nv !== CELULAS.length) { malhas.forEach((m) => { p.grp.remove(m); m.geometry.dispose(); }); p.niveis[nv] = { malhas: ant.malhas, err: s * 0.866, pronto: true, tris: ant.tris, alias: true }; }
      else p.niveis[nv] = { malhas, err: s * 0.866, pronto: true, tris };
      p.uso[nv] = performance.now(); delete p.construindo[nv]; this.estat.construidos++;
    }
    /** O destino de um voo de câmera (TWEEN): os pedaços perto dele são preparados antes da chegada */
    prioridade(ponto, ms) { this.prio = { x: ponto.x, y: ponto.y, z: ponto.z, ate: performance.now() + (ms || 3000) + 1500 }; }

    /** Seleção por quadro: frustum, erro projetado, troca com pontilhado, fila e descarte */
    quadro(dt, view) {
      if (!this.inst.size) return;
      const eng = view && view._engine, cam = eng && (eng.camera3 || eng.camera), T = eng && eng.THREE; if (!cam || !T) return;
      if (!this._frustum) { this._frustum = new T.Frustum(); this._m = new T.Matrix4(); this._v = new T.Vector3(); this._s = new T.Sphere(); }
      cam.updateMatrixWorld(); this._m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this._frustum.setFromProjectionMatrix(this._m);
      const cvV = view._container && view._container.querySelector('#v3d-canvas'), H = (cvV && cvV.clientHeight) || (eng.renderer && eng.renderer.domElement && eng.renderer.domElement.clientHeight) || 800,   /* o canvas do motor fica fora da página: a altura que vale é a do #v3d-canvas */ K = H / (2 * Math.tan((cam.fov || 60) * Math.PI / 360));
      const lim = Math.max(0.5, +opt('nanErroPx318') || 2), fadeOn = opt('nanFade318') !== false, agora = performance.now(), pr = this.prio && this.prio.ate > agora ? this.prio : null;
      const E = this.estat; E.pedacos = 0; E.visiveis = 0; E.porNivel = [0, 0, 0, 0]; E.triangulos = 0;
      this.inst.forEach((I, id) => {
        if (!I.raiz.parent || !I.g.parent) { this._descartar(I); this.inst.delete(id); return; }
        let vis = true; for (let p = I.alvo; p; p = p.parent) if (p.visible === false) { vis = false; break; }
        I.alvo.updateMatrixWorld();
        const esc = I.alvo.matrixWorld.getMaxScaleOnAxis();
        I.pedacos.forEach((p) => {
          E.pedacos++;
          if (!vis) return;
          const c = this._v.copy(p.centro).applyMatrix4(I.alvo.matrixWorld), r = p.raio * esc;
          this._s.center.copy(c); this._s.radius = r;
          const dentro = this._frustum.intersectsSphere(this._s);
          p.grp.visible = dentro; if (!dentro) return;
          E.visiveis++;
          let d = Math.max(0.05, c.distanceTo(cam.position) - r);
          if (pr) { const dp = Math.hypot(c.x - pr.x, c.y - pr.y, c.z - pr.z) - r; if (dp < 60) d = Math.min(d, Math.max(0.05, dp)); }
          /* nível desejado: o mais simples com erro projetado ≤ limiar (histerese de 20 % para não ficar trocando) */
          let des = 0; for (let nv = 1; nv <= CELULAS.length; nv++) { const e = CELULAS[nv - 1] * 0.866 * esc * K / d; if (e <= lim * (nv > p.atual ? 0.8 : 1)) des = nv; else break; }
          if (!p.niveis[des] || !p.niveis[des].pronto) { this._pedir(I, p, des, -d); let alt = des; while (alt > 0 && !(p.niveis[alt] && p.niveis[alt].pronto)) alt--; des = alt; }
          if (des !== p.atual && p.novo < 0) {
            p.novo = des; p.fade = fadeOn ? 0 : 1; const nN = p.niveis[des].malhas, nA = p.niveis[p.atual].malhas;
            nN.forEach((m) => { m.visible = true; }); if (fadeOn && nN !== nA) { iniciarFade(nN, 1); iniciarFade(nA, -1); }
          }
          if (p.novo >= 0) {
            p.fade = Math.min(1, p.fade + (dt || 0.016) / 0.3);
            const nN = p.niveis[p.novo].malhas, nA = p.niveis[p.atual].malhas, mesmo = nN === nA;
            if (p.fade >= 1 || mesmo) { if (!mesmo) { fimFade(nA); nA.forEach((m) => { m.visible = false; }); } fimFade(nN); nN.forEach((m) => { m.visible = true; }); p.atual = p.novo; p.novo = -1; }
            else { fadeValor(nN, Math.max(0.001, p.fade)); fadeValor(nA, -Math.max(0.001, p.fade)); }   /* entrando: aparece onde bayer < fade; saindo: some onde bayer < fade */
          }
          p.uso[p.atual] = agora; if (p.novo >= 0) p.uso[p.novo] = agora;
          E.porNivel[p.atual]++; E.triangulos += p.niveis[p.atual].tris || 0;
        });
      });
      /* fila de streaming: os pedidos mais próximos (prioridade = −distância) primeiro, até 3 ms por quadro */
      if (this.fila.length) {
        this.fila.sort((a, b) => b.prio - a.prio); const t0 = performance.now();
        while (this.fila.length && performance.now() - t0 < 3) { try { this._construir(this.fila.shift()); } catch (e) { console.warn('[318ª] nanite', e); } }
      }
      E.fila = this.fila.length;
      /* memória: níveis intermediários sem uso há 20 s saem; o nativo sai da memória de vídeo (volta sozinho ao ser desenhado) */
      if (opt('nanMemoria318') !== false && agora - (this._tMem || 0) > 2000) {
        this._tMem = agora;
        this.inst.forEach((I) => I.pedacos.forEach((p) => {
          for (let nv = 1; nv < CELULAS.length; nv++) { const N = p.niveis[nv]; if (!N || N.alias || nv === p.atual || nv === p.novo || agora - (p.uso[nv] || 0) < 20000) continue; N.malhas.forEach((m) => { if (m.parent) m.parent.remove(m); m.geometry.dispose(); }); p.niveis[nv] = null; E.descartados++; }
          if (p.atual !== 0 && p.novo !== 0 && p.gpu0 && agora - (p.uso[0] || 0) > 30000) { p.niveis[0].malhas.forEach((m) => m.geometry.dispose()); p.gpu0 = false; }
          if (p.atual === 0) p.gpu0 = true;
        }));
      }
    }
    _descartar(I) { I.pedacos.forEach((p) => p.niveis.forEach((N, nv) => { if (!N || N.alias || nv === 0) return; N.malhas.forEach((m) => m.geometry.dispose()); })); this.fila = this.fila.filter((j) => j.I !== I); }
    /** cores por pedaço/nível (como a visualização de aglomerados do Nanite) */
    visualizar(on) {
      this._ver = !!on;
      this.inst.forEach((I) => I.pedacos.forEach((p, k) => p.niveis.forEach((N, nv) => { if (!N) return; N.malhas.forEach((m) => {
        if (on) { if (!m.userData.matOrig318) m.userData.matOrig318 = m.material; const h = ((k * 0.618034) % 1), cor = new I.T.Color().setHSL(h, 0.75, 0.35 + nv * 0.12); m.material = new I.T.MeshLambertMaterial({ color: cor }); }
        else if (m.userData.matOrig318) { m.material.dispose(); m.material = m.userData.matOrig318; delete m.userData.matOrig318; }
      }); })));
    }
    /** triângulos nativos de um pedaço (para a colisão e o gancho), no espaço do alvo */
    trianglesNativos(p) { const out = []; p.base.forEach((b) => out.push(b.geo.attributes.position.array)); return out; }
  }
  const NaniteWeb = new StreamingGeometricoVirtual();
  window.StreamingGeometricoVirtual = StreamingGeometricoVirtual; window.NaniteWeb = NaniteWeb; NaniteWeb.PADRAO = PADRAO; NaniteWeb.opt = opt;
  (function ligar() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ligar, 500); return; } if (E._nan318) return; E._nan318 = true;
    E.porQuadro.push((dt, view) => { try { NaniteWeb.quadro(dt, view); if (!!opt('nanVer318') !== !!NaniteWeb._ver) NaniteWeb.visualizar(!!opt('nanVer318')); } catch (e) { /* nunca derruba o laço */ } });
  })();
})();
