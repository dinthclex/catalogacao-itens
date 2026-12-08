/* =====================================================================================================================
 * js/silhueta.js — [285ª rodada, 24/10/2026] DESTAQUE POR SILHUETA PONTILHADA (pós-processamento na GPU) + escolha composer × renderer.
 *
 * Pedidos:
 *   • "Na seção 'Raycasting (mira do 3D)', 'Estilo do destaque': 'Contorno pontilhado na projeção da tela' deve ser o 'simples'. Deve haver
 *     outro que destaque a silhueta do objeto quando já está renderizado na tela, mesmo que tenha uma forma mais detalhada."
 *   • prompt-IA "contorno pontilhado de silhueta": OutlinePass com textura de padrão (traços/pontos), linha nítida sem brilho, espessura
 *     controlável, raio que sobe a hierarquia até o GRUPO interativo (o objeto inteiro, não a pecinha), cores por estado — azul #00aaff
 *     (interativo comum), verde #00ff66 (cabe na mochila/inventário), vermelho #ff3333 (danificado) —, liga/desliga nas Configurações 3D e,
 *     desligado, o laço desenha direto com renderer.render().
 *   • "Opção nas Configurações 3D para escolher composer.render() ou renderer.render(); ao ativar um ou outro, campos que não podem ficar ativos
 *     são desativados e os seus estados guardados, para voltarem ao trocar de novo; titles explicando o desempenho de cada um."
 *
 * Como funciona (sem dependências novas — o mesmo efeito do EffectComposer + RenderPass + OutlinePass, escrito com o three.js que o app já tem):
 *   1) RenderPass = o quadro normal (Engine3D._presentFrame0, inalterado).
 *   2) Máscara: as malhas do objeto mirado (o grupo inteiro) são desenhadas em branco num render target à parte (cena auxiliar com clones na
 *      pose atual) — a forma detalhada vira uma silhueta sólida, sem linhas internas, parafusos ou subdivisões.
 *   3) OutlinePass: um quad de tela cheia acha a BORDA EXTERNA da máscara (dilatação de N px menos o miolo), aplica o padrão tracejado
 *      (gl_FragCoord, como a textura de padrão do OutlinePass) e a cor do estado, e é composto por cima do quadro na própria GPU — sem
 *      readPixels (o contorno Sobel antigo lia a imagem para a CPU a cada quadro).
 *   raycastHighlightStyle = 'silhueta'; render3DPipeline285 = 'composer' (padrão: os passes extras rodam quando há algo mirado com este
 *   estilo) | 'renderer' (só renderer.render(): nenhum passe extra; a silhueta fica desativada e o estilo volta ao contorno simples — o
 *   estilo escolhido fica guardado e volta ao trocar para composer). raycastSilEspessura285 (px), raycastSilTracejado285, raycastSilCores285.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const E = window.Engine3D; if (!E || !E.prototype) return;
  const CORES = { comum: 0x00aaff, coletavel: 0x00ff66, danificado: 0xff3333 };
  /* [288ª] "não se sabe o que significa cada cor, nem selecioná-las" — cores escolhidas nas Configurações 3D (raycastSilCor288 = {comum, coletavel, danificado}) */
  const corDe = (cfg, est) => { const c = cfg.raycastSilCor288 && cfg.raycastSilCor288[est]; return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? parseInt(c.slice(1), 16) : CORES[est]; };
  const cfgDe = (eng) => Object.assign({}, (window.MapConfig && MapConfig._cache) || {}, (eng && eng._config) || {});
  const pipeline = (eng) => (cfgDe(eng).render3DPipeline285 === 'renderer' ? 'renderer' : 'composer');

  /** estado do objeto → cor do contorno */
  function estadoDe(ref) {
    if (!ref) return 'comum';
    try {
      const dano = Math.max(+((ref.veiculo && ref.veiculo.dano) || 0), +(ref.dano || 0));
      if (ref.danificado || ref.destruido || ref.quebrado || dano >= 20 || (ref.estado && +ref.estado.nivel >= 1)) return 'danificado';
      const M = window.MaoItens; if ((M && M.ehItem && ref.tipo && M.ehItem(ref.tipo)) || /^pc_peca_/.test(ref.tipo || '')) return 'coletavel';
    } catch (e) { /* ignora */ }
    return 'comum';
  }
  /** malhas do objeto inteiro a partir do alvo da mira (sobe até o grupo do objeto; parede/chão: a malha do próprio alvo) */
  function malhasDoAlvo(eng, hit) {
    if (!hit || !eng._group) return [];
    const out = [];
    if (hit.ref && (hit.type === 'object' || hit.type === 'item' || hit.type === 'porta' || hit.type === 'janela')) {
      const raiz = eng._group.children.find((g) => g.userData && (g.userData.objRef === hit.ref || (hit.ref.id != null && g.userData.odObjId === hit.ref.id)));
      if (raiz) raiz.traverse((m) => { if (m.isMesh && m.visible !== false && m.geometry && !(m.userData && (m.userData.semPick || m.userData.vpMarca || m.userData.rp284Marca))) out.push(m); });
    }
    /* [288ª] parede, pilar, piso…: TODAS as malhas do mesmo elemento (a parede tem um trecho por vão de porta/janela, cada um com o seu
       registro de mira; antes só o trecho exato do alvo — ou nenhum — entrava, e o destaque caía no contorno simples, fino e sem a espessura) */
    if (!out.length) (eng._pickMeshes || []).forEach((m) => { const pk = m.userData && m.userData.pick; if (pk && (pk === hit || (hit.ref && pk.ref === hit.ref && pk.type === hit.type))) out.push(m); });
    return out.filter((m) => { for (let p = m; p; p = p.parent) if (p.visible === false) return false; return true; });
  }

  function recursos(eng) {
    if (eng._sil285r) return eng._sil285r;
    const T = eng.THREE;
    const maskScene = new T.Scene(), maskMat = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
    const maskRT = new T.WebGLRenderTarget(4, 4, { depthBuffer: true });
    const quadMat = new T.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { tMask: { value: maskRT.texture }, texel: { value: new T.Vector2(0.25, 0.25) }, cor: { value: new T.Color(CORES.comum) }, esp: { value: 2 }, traco: { value: 6 }, tracejar: { value: 1 }, brilho: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: [
        'uniform sampler2D tMask; uniform vec2 texel; uniform vec3 cor; uniform float esp; uniform float traco; uniform float tracejar; uniform float brilho; varying vec2 vUv;',
        'void main(){',
        '  float m0 = texture2D(tMask, vUv).r; if (m0 > 0.5) discard;',   /* só fora da silhueta: nenhuma linha interna */
        '  float d = 0.0;',
        '  vec2 nrm = vec2(0.0);',
        '  for (int i = 0; i < 16; i++) { float a = 6.2831853 * float(i) / 16.0; vec2 dr = vec2(cos(a), sin(a)); vec2 o = dr * texel; float m1 = texture2D(tMask, vUv + o * esp).r, m2 = texture2D(tMask, vUv + o * esp * 0.5).r; d = max(d, max(m1, m2)); nrm += dr * (m1 + m2); }',
        '  if (d < 0.5) discard;',
        /* [288ª] "deve ser o mesmo estilo de tracejado da opção 'Contorno pontilhado simples'" — traço 5 px / vão 4 px AO LONGO da borda
           (posição projetada na tangente da silhueta), como o setLineDash([5, 4]) do contorno simples; antes eram faixas diagonais de 6 px */
        '  vec2 tg = length(nrm) > 1e-4 ? normalize(vec2(-nrm.y, nrm.x)) : vec2(1.0, 0.0); float tpos = dot(gl_FragCoord.xy, tg);',
        '  if (tracejar > 0.5 && mod(tpos, traco * 9.0) > traco * 5.0) discard;',
        '  gl_FragColor = vec4(cor * brilho, 1.0);',
        '}'].join('\n'),
    });
    const quadScene = new T.Scene(), quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2), quadMat); quad.frustumCulled = false; quadScene.add(quad);
    eng._sil285r = { maskScene, maskMat, maskRT, quadMat, quadScene, quadCam, w: 0, h: 0 };
    return eng._sil285r;
  }

  /* a mira continua igual; com o estilo 'silhueta', o desenho do destaque é trocado pela silhueta (guardada para o pós-processamento) */
  const u0 = E.prototype._updateHoverHighlight;
  E.prototype._updateHoverHighlight = function (camera) {
    const c = this._config || {};
    if (c.raycastHighlightStyle !== 'silhueta') { this._sil285 = null; return u0.apply(this, arguments); }
    if (pipeline(this) === 'renderer') { this._sil285 = null; return u0.apply(this, arguments); }   /* sem composer: o motor desenha o simples */
    const d2 = this._drawOutline2D, sob = this._tryOutlineSobelPass, st0 = c.raycastHighlightStyle;
    this._drawOutline2D = () => {}; this._tryOutlineSobelPass = () => true; c.raycastHighlightStyle = 'outline2d';
    let r; try { r = u0.apply(this, arguments); } finally { this._drawOutline2D = d2; this._tryOutlineSobelPass = sob; c.raycastHighlightStyle = st0; }
    const hit = this._miraAtual, agora = performance.now();
    /* [287ª] "não deve ficar alternando o brilho do destaque": com a mira passando por frestas do objeto (pixel perfect), o raio acerta/erra
       quadro a quadro e a silhueta acendia/apagava. Agora ela segura 0,35 s depois de perder o alvo (e troca direto para outro alvo). */
    if (!hit) {
      if (this._sil285 && agora - (this._sil285.t || 0) < 350) return r;
      /* [288ª] o contorno simples de reserva (chão) também segura 0,35 s — a tela dele é apagada a cada mira e piscava quando o raio errava um quadro */
      if (!this._sil285 && this._sil288d2 && agora - this._sil288d2.t < 350) { try { contornoReserva(this, this._sil288d2.hit, camera, cfgDe(this)); } catch (e) { /* ignora */ } return r; }
      this._sil285 = null; this._sil288d2 = null; return r;
    }
    if (this._sil285 && (this._sil285.hit === hit || (hit.ref && this._sil285.hit && this._sil285.hit.ref === hit.ref))) { this._sil285.t = agora; return r; }
    /* [289ª] "ao apontar para o objeto piso ou para o chão, o destaque tracejado amarelo fica oscilando o brilho ainda": um piso rente ao chão
       empata com o chão no raio e a mira alternava piso ↔ chão a cada teste (silhueta azul ↔ contorno amarelo). Com um objeto destacado há
       menos de 0,6 s, o chão não toma o lugar dele. */
    if (hit.type === 'floor' && this._sil285 && agora - (this._sil285.t || 0) < 600) return r;
    const meshes = malhasDoAlvo(this, hit), cfg = cfgDe(this);
    this._sil285 = meshes.length && hit.type !== 'floor' ? { hit, meshes, t: agora, cor: cfg.raycastSilCores285 === false ? corDe(cfg, 'comum') : corDe(cfg, estadoDe(hit.ref)) } : null;
    if (!this._sil285) { this._sil288d2 = { hit, t: agora }; try { contornoReserva(this, hit, camera, cfg); } catch (e) { /* ignora */ } }   /* sem malha (chão): contorno com a cor e o traço da silhueta */
    return r;
  };
  /** [289ª] contorno de reserva (chão / alvo sem malha) no estilo da silhueta: cor do estado (as cores escolhíveis), traço 5/4 px e a
   *  espessura escolhida — antes era o contorno simples amarelo (que "não está definindo como uma das cores possíveis") */
  function contornoReserva(eng, hit, camera, cfg) {
    if (!eng._outlineCtx || !hit || !hit.obb || !hit.center) return;
    const T = eng.THREE, cvs = eng._outlineCanvas, w = cvs.width, h = cvs.height; if (!w || !h) return;
    const { half, rotY, shape, segments } = hit.obb, c = Math.cos(rotY || 0), s = Math.sin(rotY || 0), pts = [];
    const loc = eng._outlineLocalPoints ? eng._outlineLocalPoints(shape, half, segments) : [];
    for (const lp of loc) { const wx = lp.x * c + lp.z * s, wz = -lp.x * s + lp.z * c, v = new T.Vector3(hit.center.x + wx, hit.center.y + lp.y, hit.center.z + wz).project(eng.camera3); if (v.z > 1) return; pts.push({ x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h }); }
    if (pts.length < 3) return; const hull = eng._convexHull2D ? eng._convexHull2D(pts) : pts; if (hull.length < 2) return;
    const est = cfg.raycastSilCores285 === false ? 'comum' : estadoDe(hit.ref), cor = '#' + corDe(cfg, est).toString(16).padStart(6, '0'), g = eng._outlineCtx, dpr = Math.max(1, w / Math.max(1, (eng.renderer.domElement && eng.renderer.domElement.clientWidth) || w));
    g.save(); g.strokeStyle = cor; g.globalAlpha = cfg.raycastSilPulsar287 === true ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(performance.now() / 160)) : 1; g.lineWidth = Math.max(1, (+cfg.raycastSilEspessura285 || 2)) * Math.min(2, dpr);
    g.setLineDash(cfg.raycastSilTracejado285 === false ? [] : [5 * Math.min(2, dpr), 4 * Math.min(2, dpr)]); g.beginPath(); g.moveTo(hull[0].x, hull[0].y); for (let i = 1; i < hull.length; i++) g.lineTo(hull[i].x, hull[i].y); g.closePath(); g.stroke(); g.restore();
  }
  /** chamado logo depois do renderer.render() principal (js/engine3d.js _presentFrame0) — target: null (framebuffer) ou o render target */
  E.prototype._posRender285 = function (target, w, h) {
    const S = this._sil285; if (!S || !S.meshes.length || !(w > 0 && h > 0)) return;
    if ((this._config || {}).raycastHighlightStyle !== 'silhueta' || pipeline(this) === 'renderer') return;
    const T = this.THREE, R = this.renderer, res = recursos(this), cfg = cfgDe(this);
    if (res.w !== w || res.h !== h) { res.maskRT.setSize(w, h); res.quadMat.uniforms.texel.value.set(1 / w, 1 / h); res.w = w; res.h = h; }
    while (res.maskScene.children.length) res.maskScene.remove(res.maskScene.children[0]);
    S.meshes.forEach((m) => { m.updateWorldMatrix(true, false); const c = new T.Mesh(m.geometry, res.maskMat); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); c.frustumCulled = false; res.maskScene.add(c); });
    const U = res.quadMat.uniforms, dpr = Math.max(1, w / Math.max(1, (R.domElement && R.domElement.clientWidth) || w));
    U.cor.value.setHex(S.cor); U.esp.value = Math.max(1, (+cfg.raycastSilEspessura285 || 2)) * Math.min(2, dpr); U.traco.value = Math.min(2, dpr);   /* [288ª] escala do traço (5/4 px × dpr) */ U.tracejar.value = cfg.raycastSilTracejado285 === false ? 0 : 1;
    /* [287ª] intermitência (brilho pulsando) só se ligada — padrão: desligada, destaque constante como o contorno simples */
    U.brilho.value = cfg.raycastSilPulsar287 === true ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(performance.now() / 160)) : 1;
    const cc = new T.Color(); R.getClearColor(cc); const ca = R.getClearAlpha(), auto = R.autoClear, vp = new T.Vector4(); R.getViewport(vp);
    try {
      R.setRenderTarget(res.maskRT); R.setClearColor(0x000000, 1); R.setViewport(0, 0, w, h); R.autoClear = true; R.render(res.maskScene, this.camera3);
      R.setRenderTarget(target); R.setViewport(0, 0, w, h); R.autoClear = false; R.render(res.quadScene, res.quadCam);
    } finally { R.autoClear = auto; R.setClearColor(cc, ca); R.setRenderTarget(target); R.setViewport(vp); }
  };

  /* ─────────────── Configurações 3D: estilo 'silhueta' × pipeline (estados guardados ao trocar) ─────────────── */
  function aplicarPipeline(novo) {
    const MC = window.MapConfig; if (!MC || !MC.set) return;
    const c = MC._cache || {}, patch = { render3DPipeline285: novo };
    if (novo === 'renderer') {
      /* renderer.render(): a silhueta (pós-processamento) não pode ficar ativa — guarda o estilo escolhido e usa o simples */
      if (c.raycastHighlightStyle === 'silhueta') { patch.raycastHighlightStyleGuardado285 = 'silhueta'; patch.raycastHighlightStyle = 'outline2d'; }
    } else if (c.raycastHighlightStyleGuardado285) { patch.raycastHighlightStyle = c.raycastHighlightStyleGuardado285; patch.raycastHighlightStyleGuardado285 = null; }
    return MC.set(patch);
  }
  window.Silhueta285 = { estadoDe, malhasDoAlvo, aplicarPipeline, CORES, corDe };
})();
