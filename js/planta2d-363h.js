/* js/planta2d-363h.js — [363ª, lote H] DESENHO 2D PRÓPRIO DOS OBJETOS NOVOS (vista de cima do próprio modelo 3D) — window.Planta2D363H
 *
 * Pedido (verbatim): "Sobre os objetos novos das últimas rodadas, devem ter um desenho 2D representativo para cada um. Atualmente, est]ão apenas
 * como um quadrado cinza no mapa 2D."
 * Causa: os tipos novos (≈300, registrados pelo ObjDet a partir da 354ª) só têm, no catálogo, um ícone feito de EMOJI dentro de um SVG. O mapa 2D
 * pinta a pegada do objeto na cor do catálogo (cinza) e põe o ícone por cima; o emoji num SVG usado como imagem muitas vezes não é desenhado pelo
 * navegador (e, quando é, fica pequeno no meio) — sobra o quadrado cinza.
 * O que faz: para cada objeto desses visível no mapa (com pelo menos 14 px na tela) o seu PRÓPRIO modelo 3D (com o modelo, as medidas, a cor e
 * as opções gravadas) é fotografado de cima, com câmera ORTOGRÁFICA (sem perspectiva: é planta), fundo transparente e luz de cima, num estúdio 3D
 * à parte (o mesmo da Documentação/Galeria). A imagem fica guardada (memória da página, até 400 vistas) e o 2D desenha-a na escala exata do
 * objeto (1 px da foto = a mesma medida no mapa), girada com o objeto, com o contorno de sempre (seleção/destaque). As fotos saem uma por vez,
 * em segundo plano, só dos objetos que estão na tela; enquanto a foto não fica pronta, o objeto aparece como antes.
 * Liga/desliga: Configurações 2D › 📦 Objeto › "Desenho 2D dos objetos novos pela vista de cima do 3D" (planta2DRender363, ligado por padrão).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MAX_CACHE = 400, PX_MIN = 14, RES = 320;
  const S = { cache: new Map(), fila: new Map(), ocupado: false, est: null, estP: null, lentos: new Set(), falhas: new Set(), tipos: null, sigs: new WeakMap(), soltar: null };
  /* [366ª] só no "Vetorial com desenhos" e só se ligado (padrão desligado: não mistura imagem no vetorial) */
  const ligado = () => { const c = window.MapConfig && MapConfig._cache; return !!(c && c.planta2DRender363 === true && (!c.render2dModo || c.render2dModo === 'canvas')); };

  /* tipos que hoje só têm ícone de emoji (SVG com <text>) e nenhum desenho 2D próprio */
  function elegivel(tipo) {
    if (!S.tipos) S.tipos = new Map();
    if (S.tipos.has(tipo)) return S.tipos.get(tipo);
    let ok = false;
    try {
      const OD = window.ObjDet, def = OD && OD.REG && OD.REG[tipo];
      if (def && window.Icons && Icons.svgForAnyKey) { const svg = Icons.svgForAnyKey(tipo) || ''; ok = !svg || /<text[\s>]/.test(svg); }
    } catch (e) { ok = false; }
    S.tipos.set(tipo, ok); return ok;
  }

  /* chave da foto: o objeto sem posição/ângulo/identificação (assim dois objetos iguais dividem a mesma foto) */
  const FORA = new Set(['id', 'x', 'y', 'angulo', 'elevacao', 'layerId', 'nome', 'descricao', 'piso', 'criadoEm', 'atualizadoEm', 'patrimonio', 'fotos', 'components', 'grupoId', 'ordem', 'z', 'yBase', '_sel']);
  function chave(obj) {
    const agora = performance.now(), c = S.sigs.get(obj);
    if (c && agora - c.t < 1500) return c.k;
    let k = obj.tipo;
    try { const o = {}; Object.keys(obj).sort().forEach((n) => { if (FORA.has(n) || n.charAt(0) === '_') return; const v = obj[n]; if (v == null || typeof v === 'function') return; if (typeof v === 'object' && JSON.stringify(v).length > 400) return; o[n] = v; }); k = JSON.stringify(o); } catch (e) { /* fica só o tipo */ }
    S.sigs.set(obj, { k, t: agora }); return k;
  }

  async function estudio() {
    if (S.est) return S.est;
    if (!S.estP) S.estP = ObjDocs._criarEstudio(RES, RES, { chaoDoMapa: true }).then((e) => { S.est = e; S.estP = null; return e; }, (er) => { S.estP = null; throw er; });
    return S.estP;
  }
  function soltarDepois() {
    clearTimeout(S.soltar);
    S.soltar = setTimeout(() => { if (S.ocupado || S.fila.size || !S.est) return; try { S.est.dispose(); } catch (e) { /* ignora */ } S.est = null; try { if (S.R) S.R.dispose(); } catch (e) { /* ignora */ } S.R = null; }, 9000);
  }

  /** fotografa o objeto de cima. Devolve { img (canvas), x0, z0, x1, z1 } em metros, no referencial do objeto (centro = 0,0; sem giro). */
  async function fotografar(obj) {
    const est = await estudio(), E = est.engine, T = E.THREE;
    const copia = JSON.parse(JSON.stringify(obj, (k, v) => (k === 'components' || k === 'fotos' ? undefined : v)));
    Object.assign(copia, { id: 'planta363h', x: 0, y: 0, angulo: 0, elevacao: 0, layerId: undefined, piso: 0 });
    const mapa = { id: 'planta363h-mapa', nome: 'Planta', bounds: { minX: -4, minY: -4, maxX: 4, maxY: 4 }, objects: [copia], walls: [], portas: [], janelas: [], alturaPiso: 2.8, layers: [] };
    E.setScene(mapa);
    await new Promise((r) => setTimeout(r, 0));
    /* só as malhas do objeto (o chão, o céu e o resto do estúdio somem durante a foto) */
    const meus = []; E.scene.updateMatrixWorld(true);
    (E._group ? E._group.children : []).forEach((g) => { const u = g.userData || {}; if (u.odObjId === copia.id || (u.objRef && u.objRef.id === copia.id) || (u.pick && (u.pick.ref === copia || u.pick.id === copia.id))) meus.push(g); });
    if (!meus.length) E.scene.traverse((n) => { const pk = n.userData && n.userData.pick; if (pk && pk.type === 'object' && (pk.ref === copia || pk.id === copia.id) && n.parent && meus.indexOf(n.parent) < 0) meus.push(n.parent === E.scene ? n : n.parent); });
    const box = new T.Box3(), tmp = new T.Box3();
    meus.forEach((g) => g.traverse((n) => { if ((n.isMesh || n.isInstancedMesh) && n.visible && !(n.userData && n.userData.pick && !n.material.visible)) { tmp.setFromObject(n); if (!tmp.isEmpty()) box.union(tmp); } }));
    if (box.isEmpty()) throw new Error('sem malhas');
    const visiveis = []; E.scene.children.forEach((c) => { visiveis.push([c, c.visible]); if (!c.isLight) c.visible = false; });
    let raiz = E._group; while (raiz && raiz.parent && raiz.parent !== E.scene) raiz = raiz.parent; if (raiz) raiz.visible = true;
    const ocultos = []; if (E._group) E._group.children.forEach((g) => { if (meus.indexOf(g) < 0 && g.visible) { ocultos.push(g); g.visible = false; } });
    const luzes = [new T.HemisphereLight(0xffffff, 0x8a8f99, 1.15), new T.DirectionalLight(0xffffff, 1.5)]; luzes[1].position.set(box.max.x + 2, box.max.y + 8, box.max.z + 4); luzes[1].target.position.copy(box.getCenter(new T.Vector3()));
    luzes.forEach((l) => E.scene.add(l)); E.scene.add(luzes[1].target);
    const fundo = E.scene.background, fog = E.scene.fog; E.scene.background = null; E.scene.fog = null;
    /* renderizador próprio, pequeno, com fundo transparente (o do estúdio é compartilhado e desenha céu/sobreposições) */
    if (!S.R || S.R._T !== T) { try { if (S.R) S.R.dispose(); } catch (e) { /* ignora */ } S.R = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); S.R._T = T; S.R.setPixelRatio(1); S.R.setSize(RES, RES, false); try { S.R.outputColorSpace = E.renderer.outputColorSpace; S.R.toneMapping = E.renderer.toneMapping; S.R.toneMappingExposure = E.renderer.toneMappingExposure; } catch (e) { /* ignora */ } }
    const R = S.R;
    const lx = box.max.x - box.min.x, lz = box.max.z - box.min.z, lado = Math.max(lx, lz) * 1.02 + 1e-3, cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    const cam = new T.OrthographicCamera(-lado / 2, lado / 2, lado / 2, -lado / 2, 0.01, (box.max.y - box.min.y) + 20);
    cam.up.set(0, 0, -1); cam.position.set(cx, box.max.y + 5, cz); cam.lookAt(cx, box.min.y, cz); cam.updateProjectionMatrix();
    let img = null;
    try {
      R.setClearColor(0x000000, 0); R.clear();
      R.render(E.scene, cam);
      img = document.createElement('canvas'); img.width = img.height = RES; img.getContext('2d').drawImage(R.domElement, 0, 0, RES, RES);
    } finally {
      E.scene.background = fundo; E.scene.fog = fog;
      luzes.forEach((l) => E.scene.remove(l)); E.scene.remove(luzes[1].target);
      visiveis.forEach(([c, v]) => { c.visible = v; }); ocultos.forEach((g) => { g.visible = true; });
    }
    /* a foto é um quadrado de "lado" metros centrado em (cx, cz) */
    return { img, x0: cx - lado / 2, z0: cz - lado / 2, x1: cx + lado / 2, z1: cz + lado / 2 };
  }

  async function processar() {
    if (S.ocupado) return; S.ocupado = true;
    try {
      while (S.fila.size) {
        /* rápidos primeiro; os que já demoraram ficam por último */
        let k = null; for (const [kk, o] of S.fila) { if (!S.lentos.has(o.tipo)) { k = kk; break; } } if (k == null) k = S.fila.keys().next().value;
        const obj = S.fila.get(k); S.fila.delete(k);
        if (S.cache.has(k)) continue;
        const t0 = performance.now();
        try { const r = await fotografar(obj); S.cache.set(k, r); if (S.cache.size > MAX_CACHE) S.cache.delete(S.cache.keys().next().value); } catch (e) { S.falhas.add(k); }
        if (performance.now() - t0 > 1500) S.lentos.add(obj.tipo);
        try { if (window.MapView) { MapView._redrawDirty = true; if (MapView._renderer && MapView._renderer.requestRender) MapView._renderer.requestRender(); } } catch (e) { /* ignora */ }
        await new Promise((r) => setTimeout(r, 30));   /* o navegador respira entre uma foto e outra */
      }
    } finally { S.ocupado = false; soltarDepois(); }
  }

  /* ─────────────── ganchos do registro de tipos (ObjectTypes) ─────────────── */
  function desenhar(renderer, ctx, obj, iconBoxPx, strokeColor, strokeW) {
    const k = chave(obj), f = S.cache.get(k); if (!f) return;
    const z = (renderer && renderer.view && renderer.view.zoom) || 1;
    ctx.save();
    /* a pegada já foi pintada na cor do catálogo (cinza): cobre com uma base escura neutra, põe a foto e refaz o contorno (seleção/destaque) */
    const W = Math.max(6, (obj.largura || 0.5) * z), D = Math.max(6, (obj.profundidade || 0.5) * z), ret = obj.forma === 'retangulo';
    const contorno = () => { ctx.beginPath(); if (ret) ctx.rect(-W / 2, -D / 2, W, D); else ctx.ellipse(0, 0, W / 2, D / 2, 0, 0, Math.PI * 2); };
    contorno(); ctx.fillStyle = '#1b2433'; ctx.fill();
    ctx.imageSmoothingEnabled = true; try { ctx.imageSmoothingQuality = 'high'; } catch (e) { /* ignora */ }
    ctx.drawImage(f.img, f.x0 * z, f.z0 * z, (f.x1 - f.x0) * z, (f.z1 - f.z0) * z);
    contorno(); ctx.strokeStyle = strokeColor || 'rgba(226,232,240,.75)'; ctx.lineWidth = strokeW || 1.5; ctx.stroke();
    ctx.restore();
  }
  function instalar() {
    const OT = window.ObjectTypes, OD = window.ObjDet; if (!OT || !OT.get || !OD || !OD.REG) return false;
    let n = 0;
    Object.keys(OD.REG).forEach((tipo) => {
      const def = OT.get(tipo); if (!def || def.draw2D || def._p363h || !elegivel(tipo)) return;
      def._p363h = true; n++;
      def.matchesDraw2D = function (obj) {
        if (!ligado() || !obj || obj.forma === 'imagem') return false;
        const R = window.MapView && MapView._renderer, z = (R && R.view && R.view.zoom) || 0;
        if (Math.max(obj.largura || 0.3, obj.profundidade || 0.3) * z < PX_MIN) return false;   /* pequeno demais na tela: o desenho simples basta */
        const k = chave(obj); if (S.cache.has(k)) return true;
        if (!S.falhas.has(k) && !S.fila.has(k) && window.ObjDocs && ObjDocs._criarEstudio) { S.fila.set(k, obj); setTimeout(processar, 0); }
        return false;
      };
      def.draw2D = desenhar;
    });
    try { if (OT._neg2D) OT._neg2D.clear(); } catch (e) { /* ignora */ }
    return n > 0 || Object.keys(OD.REG).length > 50;
  }
  (function tentar(i) { let ok = false; try { ok = instalar(); } catch (e) { console.warn('[Planta2D363H]', e); } if (!ok && i < 60) setTimeout(() => tentar(i + 1), 500); })(0);
  /* tipos registrados depois (arquivos que carregam mais tarde) */
  window.addEventListener('load', () => setTimeout(() => { try { S.tipos = null; instalar(); } catch (e) { /* ignora */ } }, 1500));

  window.Planta2D363H = { S, instalar, fotografar, elegivel, chave, limpar: () => { S.cache.clear(); S.falhas.clear(); } };
})();
