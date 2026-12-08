/* js/core/CameraEngine.js — [162ª rodada, 05/10/2026] Câmeras IP virtuais do CFTV (window.CameraEngine).
 *
 * Pedido (prompt 9): "classe SecurityCamera: cada câmera do cenário tem um THREE.PerspectiveCamera (câmera IP virtual) e um THREE.WebGLRenderTarget
 * [...] a imagem é aplicada como textura viva na tela do monitor da guarita ou dentro de um aplicativo do sistema operacional dos PCs [...] otimização
 * de GPU: as câmeras só atualizam o RenderTarget se o usuário estiver olhando para o monitor da central ou mexendo no software de CFTV [...]
 * PTZ com Tween.js girando Y e X da malha da câmera [...] dispose() dos RenderTargets desativados".
 *
 * OTIMIZAÇÃO DA RENDERIZAÇÃO CÍCLICA (o que custa e como foi contido):
 *   1. Render target SÓ existe enquanto alguém pede a imagem ("consumidor": um quadro do mosaico do monitor visível na tela, ou o app de CFTV
 *      aberto). Quem pede chama `solicitar(id)` a cada quadro; sem pedido por 5 s → o render target é DESCARTADO (rt.dispose(): libera a textura
 *      e o depth buffer na GPU) e a câmera volta a custar zero.
 *   2. Orçamento por quadro: no máximo 2 câmeras renderizadas por quadro, em rodízio (a que está há mais tempo sem atualizar vai primeiro), e cada
 *      câmera no máximo a ~12 quadros/s. Com 9 câmeras no mosaico, o custo extra fica em ~2 renderizações de 320×180 por quadro.
 *   3. Resolução baixa (320×180 = 0,06 MP, ~1/30 da tela) e sem stencil: a imagem vai num quadro de 1/4 ou 1/9 do monitor.
 *   4. O monitor da guarita só "pede" imagem se estiver dentro do campo de visão da câmera do usuário, a menos de 15 m e de frente para ele.
 *   5. Câmera sem energia/sem rede: nem renderiza — a tela mostra ESTÁTICA gerada no fragment shader (ruído por hash, sem textura nem CPU).
 *   6. Visão noturna: de noite a câmera "liga o IR" — a tela converte a imagem para preto e branco e clareia (no shader da tela).
 *
 * DADOS (com o mapa): obj.cftv = { pan, tilt (graus), zoom (1…zoomMax), gravacao: { modo: 'continua'|'movimento'|'desligada', dias, resolucao } }
 *   obj.cftvMon = { layout: 'auto'|1|4|9, pagina, foco: camId|null }   (central de monitoramento)
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos, IR = () => window.InfraRede, NM = () => window.NetworkManager;
  const RES = { w: 320, h: 180 }, ASPECT = 16 / 9, MAX_POR_QUADRO = 2, INTERVALO_MS = 80, DESCARTE_MS = 5000;
  const TIPOS_CAM = () => (window.SegurancaMalhas ? SegurancaMalhas.CAMERAS : {});
  const ehCamera = (tipo) => !!TIPOS_CAM()[tipo];
  const RAD = Math.PI / 180;

  // shader da tela: imagem da câmera, estática (offline), IR noturno (P&B), borda vermelha de alerta
  const TELA_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const TELA_FRAG = `uniform sampler2D uMapa; uniform float uTemMapa; uniform float uEstatica; uniform float uIR; uniform float uTempo; uniform float uAlerta; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 c = uTemMapa > 0.5 ? texture2D(uMapa, vUv).rgb : vec3(0.02);
  if (uIR > 0.5) { float l = dot(c, vec3(0.299, 0.587, 0.114)); c = vec3(clamp(l * 2.4 + 0.04, 0.0, 1.0)); }
  if (uEstatica > 0.5) { float n = h(floor(vUv * vec2(160.0, 90.0)) + floor(uTempo * 24.0)); c = vec3(n * 0.75 + 0.1); }
  float b = step(vUv.x, 0.012) + step(0.988, vUv.x) + step(vUv.y, 0.02) + step(0.98, vUv.y);
  if (uAlerta > 0.5 && b > 0.0) c = mix(c, vec3(1.0, 0.1, 0.1), 0.5 + 0.5 * sin(uTempo * 9.0));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
  const tempo = { value: 0 };

  const CameraEngine = {
    RES, tempo, ehCamera,
    _cams: new Map(),     // id → { cam: PerspectiveCamera, rt: WebGLRenderTarget|null, pedido, render, canvases:Set }
    _tw: new Map(),       // id → tween PTZ em andamento
    spec(o) { return TIPOS_CAM()[o.tipo] || null; },
    dados(o) { const s = this.spec(o) || {}; return Object.assign({ pan: 0, tilt: s.tilt || 20, zoom: 1, gravacao: { modo: 'continua', dias: 30, resolucao: s.resolucao || '1920×1080' } }, o.cftv || {}); },
    rtMalha(id) { const e = window.View3D && View3D._engine; return e && e._segRT ? e._segRT.get(id) : null; },
    cameras(map) { return (map && map.objects || []).filter((o) => ehCamera(o.tipo)); },
    /** Câmera ligada e com link? */
    online(map, o) { return !!(IR() && IR().status(map, o).online); },

    // ─────────────── pose / PTZ ───────────────
    /** Aplica pan/tilt (graus) dos dados do objeto aos grupos da malha. */
    aplicarPose(rt, imediato) { if (!rt || !rt.pan) return; const d = this.dados(rt.obj); rt.pan.rotation.y = -d.pan * RAD; rt.tilt.rotation.x = d.tilt * RAD; void imediato; },
    /** Comando PTZ (o Tween.js anima a malha física; ao terminar, grava a pose no mapa). Câmeras fixas aceitam o ajuste de mira manual. */
    ptz(id, cmd) {
      const map = IT().mapaAtivo(), o = IT().obj(id, map); if (!o) return false; const s = this.spec(o); if (!s) return false;
      const d = this.dados(o), alvo = { pan: d.pan, tilt: d.tilt, zoom: d.zoom };
      if (cmd.preset) Object.assign(alvo, cmd.preset);
      if (cmd.dPan) alvo.pan = s.ptz ? ((alvo.pan + cmd.dPan) % 360 + 360) % 360 : Math.max(-60, Math.min(60, alvo.pan + cmd.dPan));
      if (cmd.dTilt) alvo.tilt = Math.max(s.ptz ? -15 : -10, Math.min(90, alvo.tilt + cmd.dTilt));
      if (cmd.dZoom) alvo.zoom = Math.max(1, Math.min(s.zoomMax || 1, alvo.zoom * cmd.dZoom));
      if (!IR().energizado(map, o).ok) { InfraUI.toast('📹 Câmera sem energia — o PTZ não responde.', 'error'); return false; }
      const anterior = this._tw.get(id); if (anterior) try { anterior.stop(); } catch (e) { /* ignora */ }
      // velocidade do PTZ: ~120°/s (speed domes de mercado giram 80–240°/s); câmeras fixas: ajuste rápido
      let dp = alvo.pan - d.pan; if (s.ptz) { if (dp > 180) dp -= 360; if (dp < -180) dp += 360; }
      const k = { pan: d.pan, tilt: d.tilt, zoom: d.zoom }, fim = { pan: d.pan + dp, tilt: alvo.tilt, zoom: alvo.zoom };
      const ms = Math.max(250, Math.max(Math.abs(dp), Math.abs(alvo.tilt - d.tilt)) / 120 * 1000 + Math.abs(Math.log(alvo.zoom / d.zoom)) * 400);
      const grava = (v, salvar) => { IT().paraTodos(id, (x) => { x.cftv = Object.assign({}, x.cftv || {}, { pan: Math.round((((v.pan % 360) + 360) % 360) * 10) / 10, tilt: Math.round(v.tilt * 10) / 10, zoom: Math.round(v.zoom * 100) / 100 }); }); const rt = this.rtMalha(id); if (rt) this.aplicarPose(rt); if (salvar) IT().salvar(map); };
      if (!window.TWEEN || !(window.View3D && View3D._running)) { grava(fim, true); return true; }
      const tw = new TWEEN.Tween(k).to(fim, ms).easing(TWEEN.Easing.Quadratic.InOut).onUpdate(() => grava(k, false)).onComplete(() => { this._tw.delete(id); grava(fim, true); }).start();
      this._tw.set(id, tw); if (window.AudioFX && AudioFX.tocarSomMotor) { AudioFX.tocarSomMotor(true); setTimeout(() => AudioFX.tocarSomMotor(false), ms); }
      return true;
    },
    gravarConfig(id, patch) { IT().gravar(id, 'cftv', patch, { refazer: false }); },

    // ─────────────── render targets ───────────────
    /** Pede a imagem da câmera `id` neste quadro (cria o render target se ainda não existe). */
    solicitar(id) { let c = this._cams.get(id); if (!c) { c = { cam: null, rt: null, pedido: 0, render: 0, canvases: new Set() }; this._cams.set(id, c); } c.pedido = performance.now(); return c; },
    textura(id) { const c = this._cams.get(id); return c && c.rt ? c.rt.texture : null; },
    _garantirRT(eng, c) {
      const T = eng.THREE;
      if (!c.cam) c.cam = new T.PerspectiveCamera(50, ASPECT, 0.05, 80);
      if (!c.rt) { c.rt = new T.WebGLRenderTarget(RES.w, RES.h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true, stencilBuffer: false }); if (T.SRGBColorSpace) c.rt.texture.colorSpace = T.SRGBColorSpace; }
    },
    /** Pose da câmera virtual = lente da malha (posição + eixo +z local); FOV horizontal pelo zoom óptico. */
    _poseVirtual(eng, rtM, c) {
      const T = eng.THREE, s = rtM.spec || this.spec(rtM.obj), d = this.dados(rtM.obj);
      rtM.lente.updateWorldMatrix(true, false);
      const p = new T.Vector3().setFromMatrixPosition(rtM.lente.matrixWorld), f = new T.Vector3(0, 0, 1).transformDirection(rtM.lente.matrixWorld);
      c.cam.position.copy(p).addScaledVector(f, 0.02); c.cam.up.set(0, 1, 0); c.cam.lookAt(p.clone().add(f));
      // zoom óptico: tan(HFOV/2) = tan(HFOV_grande/2) / zoom (a distância focal multiplica); câmeras varifocais (LPR) vão até fovTele
      const hfMax = (s.fov || 90) * RAD, hfMin = (s.fovTele || s.fov || 90) * RAD, z = Math.max(1, d.zoom || 1);
      const hf = Math.max(hfMin, 2 * Math.atan(Math.tan(hfMax / 2) / z));
      const vf = 2 * Math.atan(Math.tan(hf / 2) / ASPECT) / RAD;
      if (Math.abs(c.cam.fov - vf) > 0.01) { c.cam.fov = vf; c.cam.updateProjectionMatrix(); }
    },
    /** Por quadro (loop do 3D): renderiza no máximo MAX_POR_QUADRO câmeras pedidas, em rodízio; descarta os render targets sem uso. */
    quadro(view, eng, dt) {
      tempo.value = (tempo.value + dt) % 1000;
      if (!eng || !eng.renderer || !eng.scene) return;
      const agora = performance.now(), map = view._map, fila = [];
      this._cams.forEach((c, id) => {
        if (agora - c.pedido > DESCARTE_MS) { this._descartar(c); this._cams.delete(id); return; }
        if (agora - c.pedido > 400 || agora - c.render < INTERVALO_MS) return;
        const rtM = this.rtMalha(id); if (!rtM || !rtM.lente || !rtM.grupo.parent) return;
        const o = (map.objects || []).find((x) => x.id === id); if (!o || !this.online(map, o)) return;   // offline: estática no shader, nada a renderizar
        fila.push({ c, rtM, id });
      });
      this._rondas(view, eng);
      fila.sort((a, b) => a.c.render - b.c.render).slice(0, MAX_POR_QUADRO).forEach(({ c, rtM, id }) => this._renderizar(eng, c, rtM, id));
      this._monitores(view, eng);
    },
    /** [213ª] RONDA (varredura de patrulha) das speed domes. Pedido verbatim: "Câmeras que giram de um lado para o outro devem estar nos
     *  corredores." Como o "pattern scan"/"patrol" de PTZ de mercado: a cabeça vai e volta entre dois limites
     *  (pan = centro ± amplitude) num período fixo; o movimento é senoidal (desacelera nas pontas, como o motor de passo com rampa).
     *  obj.cftv.ronda = { ativa, amplitude (°), periodo (s) }. Só gira com energia (status reavaliado a cada 2 s) e não briga com um
     *  comando PTZ manual em andamento (tween). A pose é só visual — não grava no mapa a cada quadro. */
    _rondas(view, eng) {
      if (!eng._segRT) return; const map = view._map, agora = performance.now(), t = agora / 1000;
      eng._segRT.forEach((rt, id) => {
        if (rt.classe !== 'camera' || !rt.pan || !rt.obj || !rt.obj.cftv || !rt.obj.cftv.ronda || !rt.obj.cftv.ronda.ativa || this._tw.has(id)) return;
        let g = rt.grupo || rt.pan, vis = true; while (g) { if (g.visible === false) { vis = false; break; } g = g.parent; } if (!vis) return;   /* câmera oculta (outro andar do prédio): não gira nem consulta energia */
        if (!rt._tRonda || agora - rt._tRonda > 4000 + (rt.obj.id.length % 7) * 150) { rt._tRonda = agora; rt._rondaOk = this.online(map, rt.obj); }
        if (!rt._rondaOk) return;
        const r = rt.obj.cftv.ronda, d = this.dados(rt.obj), A = Math.max(5, Math.min(170, +r.amplitude || 60)), T = Math.max(4, +r.periodo || 20);
        const fase = ((rt.obj.id || '').length * 1.7) % (2 * Math.PI), pan = d.pan + A * Math.sin(2 * Math.PI * t / T + fase);
        rt.pan.rotation.y = -pan * RAD; rt.panRonda = pan;
      });
    },
    _renderizar(eng, c, rtM, id) {
      this._garantirRT(eng, c); this._poseVirtual(eng, rtM, c);
      const R = eng.renderer, antes = R.getRenderTarget(), fx = eng._envFX, ceu = fx && fx.ceu, ceuPos = ceu ? ceu.position.clone() : null;
      if (ceu) ceu.position.copy(c.cam.position);   // o céu acompanha a câmera que está renderizando
      const ocultos = []; (eng._segOcultarEmRT || []).forEach((m) => { if (m.visible) { m.visible = false; ocultos.push(m); } });
      try { R.setRenderTarget(c.rt); R.clear(); R.render(eng.scene, c.cam); } catch (e) { console.warn('[CFTV] render:', e); }
      R.setRenderTarget(antes);
      ocultos.forEach((m) => { m.visible = true; });
      if (ceu) ceu.position.copy(ceuPos);
      c.render = performance.now();
      // canvases do app de CFTV (DOM): copia os pixels do render target (≤ 5 quadros/s por canvas)
      if (c.canvases.size && performance.now() - (c.copia || 0) > 200) { c.copia = performance.now(); this._copiar(eng, c); }
      void id;
    },
    _copiar(eng, c) {
      const buf = c.buf || (c.buf = new Uint8Array(RES.w * RES.h * 4));
      try { eng.renderer.readRenderTargetPixels(c.rt, 0, 0, RES.w, RES.h, buf); } catch (e) { return; }
      c.canvases.forEach((cv) => {
        if (!cv.isConnected) { c.canvases.delete(cv); return; }
        const g = cv.getContext('2d'), img = c.img || (c.img = g.createImageData(RES.w, RES.h)), d = img.data;
        for (let y = 0; y < RES.h; y++) d.set(buf.subarray((RES.h - 1 - y) * RES.w * 4, (RES.h - y) * RES.w * 4), y * RES.w * 4);   // WebGL lê de baixo para cima
        if (cv.width !== RES.w) { cv.width = RES.w; cv.height = RES.h; }
        g.putImageData(img, 0, 0);
        if (cv._ir) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#000'; g.fillRect(0, 0, RES.w, RES.h); g.globalCompositeOperation = 'source-over'; }
      });
    },
    /** Liga um <canvas> do app ao vídeo da câmera (pede a imagem enquanto o canvas estiver na página). */
    assinarCanvas(id, cv) { const c = this.solicitar(id); c.canvases.add(cv); return c; },
    _descartar(c) { if (c.rt) { c.rt.dispose(); c.rt = null; } c.canvases.clear(); },
    descartarTudo() { this._cams.forEach((c) => this._descartar(c)); this._cams.clear(); },

    // ─────────────── central de monitoramento (monitor 43″ com mosaico) ───────────────
    /** Câmeras que o NVR enxerga (mesma rede, com caminho físico) — as outras aparecem como "SEM CONEXÃO". */
    camerasDoMonitor(map, mon) {
      const cams = this.cameras(map), monOk = IR().status(map, mon).online;
      return cams.map((o) => { const on = this.online(map, o), alc = monOk && on && NM() ? NM().alcanca(map, mon, o) : false; return { o, online: on, alcanca: alc }; });
    },
    layoutDe(mon, n) { const l = (mon.cftvMon || {}).layout; if (l === 1 || l === 4 || l === 9) return l; return n <= 1 ? 1 : n <= 4 ? 4 : 9; },
    /** Cria os planos do mosaico (um material de tela por quadro) e o plano de legendas. */
    montarMosaico(rtM) {
      const eng = window.View3D && View3D._engine; if (!eng || !rtM.tela) return; const T = eng.THREE;
      rtM.quadros.forEach((q) => { q.mesh.geometry.dispose(); q.mesh.material.dispose(); rtM.tela.remove(q.mesh); const i = eng._pickMeshes.indexOf(q.mesh); if (i >= 0) eng._pickMeshes.splice(i, 1); }); rtM.quadros = [];
      if (rtM.legenda) { rtM.legenda.mesh.geometry.dispose(); rtM.legenda.mesh.material.dispose(); rtM.legenda.tex.dispose(); rtM.tela.remove(rtM.legenda.mesh); rtM.legenda = null; }
      const map = View3D._map, info = this.camerasDoMonitor(map, rtM.obj), dmon = rtM.obj.cftvMon || {}, foco = dmon.foco && info.find((x) => x.o.id === dmon.foco);
      const N = foco ? 1 : this.layoutDe(rtM.obj, info.length), lado = Math.round(Math.sqrt(N)), w = rtM.telaW / lado, h = rtM.telaH / lado, pag = Math.max(0, +dmon.pagina || 0);
      const lista = foco ? [foco] : info.slice(pag * N, pag * N + N);
      for (let i = 0; i < N; i++) {
        const mat = new T.ShaderMaterial({ vertexShader: TELA_VERT, fragmentShader: TELA_FRAG, uniforms: { uMapa: { value: null }, uTemMapa: { value: 0 }, uEstatica: { value: 1 }, uIR: { value: 0 }, uTempo: tempo, uAlerta: { value: 0 } } });
        const m = new T.Mesh(new T.PlaneGeometry(w * 0.985, h * 0.975), mat); m.position.set(-rtM.telaW / 2 + w * (i % lado + 0.5), rtM.telaH / 2 - h * (Math.floor(i / lado) + 0.5), 0.001);
        m.userData.segParte = 'quadro:' + i; m.userData.pick = rtM.grupo.children[0] && rtM.grupo.children[0].userData.pick; rtM.tela.add(m);
        if (m.userData.pick) eng._pickMeshes.push(m);
        rtM.quadros.push({ mesh: m, camId: lista[i] ? lista[i].o.id : null });
      }
      // legendas (nome, data/hora, REC, alertas) — canvas 1024×576 atualizado 1×/s
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 576; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
      const lm = new T.Mesh(new T.PlaneGeometry(rtM.telaW, rtM.telaH), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); lm.position.z = 0.002; lm.raycast = () => {}; rtM.tela.add(lm);
      rtM.legenda = { mesh: lm, tex, cv, sig: '' }; rtM.mosaicoSig = this._sigMosaico(map, rtM.obj, rtM);
    },
    _sigMosaico(map, mon, rtM) { const l = this.camerasDoMonitor(map, mon); if (rtM) rtM._alc = new Map(l.map((x) => [x.o.id, x.online && x.alcanca])); return JSON.stringify([l.map((x) => [x.o.id, x.alcanca, x.online]), mon.cftvMon || {}]); },   /* [213ª] guarda o alcance de cada câmera (reaproveitado pelos quadros) */
    /** Monitores visíveis pedem as imagens; atualiza materiais (vídeo/estática/IR/alerta) e legendas. */
    _monitores(view, eng) {
      if (!eng._segRT) return; const map = view._map, cam = eng.camera3; if (!cam) return;
      const agora = performance.now(), T = eng.THREE, noite = !!(window.TimeManager && TimeManager.estado.noite);
      const fr = this._frustum || (this._frustum = new T.Frustum()), pm = this._pm || (this._pm = new T.Matrix4());
      pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
      const alertas = window.SecurityManager ? SecurityManager.camerasEmAlerta() : new Set();
      eng._segRT.forEach((rtM, id) => {
        if (rtM.classe !== 'monitor') return;
        if (!rtM.grupo.parent) { eng._segRT.delete(id); return; }
        const p = new T.Vector3(); rtM.grupo.getWorldPosition(p);
        /* [213ª] mosaico/alcance refeitos a cada 3 s e só com o monitor a menos de 25 m (antes: 1 s, todos os monitores do mapa — no
           arranha-céu, com ~40 câmeras, isso custava ~1 s de BFS de rede por segundo mesmo com o monitor a 20 andares de distância) */
        const perto = p.distanceTo(cam.position) < 25;
        if (!rtM.mosaicoSig || (perto && agora - (rtM._tSig || 0) > 3000)) { rtM._tSig = agora; const sig = this._sigMosaico(map, rtM.obj, rtM); if (sig !== rtM.mosaicoSig) this.montarMosaico(rtM); }
        const frente = new T.Vector3(0, 0, 1).applyQuaternion(rtM.grupo.getWorldQuaternion(new T.Quaternion()));
        const visivel = fr.containsPoint(p) && p.distanceTo(cam.position) < 15 && frente.dot(cam.position.clone().sub(p)) > 0;
        if (!rtM._tMon || agora - rtM._tMon > 1000) { rtM._tMon = agora; rtM._monOk = IR().status(map, rtM.obj).online; }   /* [242ª] estado de rede/energia do monitor 1×/s (era a cada quadro) */
        const monOk = rtM._monOk;
        rtM.quadros.forEach((q) => {
          const u = q.mesh.material.uniforms, info = q.camId && (map.objects || []).find((x) => x.id === q.camId);
          if (perto && agora - (q._tVivo || 0) > 1000) { q._tVivo = agora; q._vivo = !!(monOk && info && (rtM._alc && rtM._alc.has(info.id) ? rtM._alc.get(info.id) : (this.online(map, info) && NM() && NM().alcanca(map, rtM.obj, info)))); }   /* [213ª] usa o alcance guardado pelo mosaico */   // rede/energia reavaliadas 1×/s (BFS), não a cada quadro
          const vivo = q._vivo;
          if (visivel && vivo) this.solicitar(q.camId);
          const tex = vivo ? this.textura(q.camId) : null;
          u.uMapa.value = tex; u.uTemMapa.value = tex ? 1 : 0; u.uEstatica.value = monOk && q.camId && !vivo ? 1 : 0; u.uIR.value = noite ? 1 : 0; u.uAlerta.value = q.camId && alertas.has(q.camId) ? 1 : 0;
          if (!monOk) { u.uTemMapa.value = 0; u.uEstatica.value = 0; }
        });
        if (rtM.legenda && (perto || !rtM.legenda.t) && agora - (rtM.legenda.t || 0) > 1000) { rtM.legenda.t = agora; this._legenda(map, rtM, monOk, alertas); }   /* [242ª] legenda (ping de cada câmera) só do monitor a menos de 25 m */
        if (rtM.led && rtM.led.material.emissive) rtM.led.material.emissiveIntensity = monOk ? 1 : 0;
      });
    },
    _legenda(map, rtM, monOk, alertas) {
      const L = rtM.legenda, g = L.cv.getContext('2d'), W = L.cv.width, H = L.cv.height; g.clearRect(0, 0, W, H);
      if (!monOk) { g.fillStyle = '#111'; g.fillRect(0, 0, W, H); g.fillStyle = '#555'; g.font = '28px sans-serif'; g.textAlign = 'center'; g.fillText('SEM ENERGIA / SEM REDE', W / 2, H / 2); L.tex.needsUpdate = true; return; }
      const n = rtM.quadros.length, lado = Math.round(Math.sqrt(n)), w = W / lado, h = H / lado, agora = new Date(), tm = window.TimeManager;
      const hora = tm ? tm.horaTexto() + ':' + String(agora.getSeconds()).padStart(2, '0') : agora.toLocaleTimeString('pt-BR');
      g.font = (lado > 2 ? 15 : lado > 1 ? 18 : 24) + 'px monospace'; g.textBaseline = 'top';
      rtM.quadros.forEach((q, i) => {
        const x = (i % lado) * w, y = Math.floor(i / lado) * h, o = q.camId && (map.objects || []).find((k) => k.id === q.camId);
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 4, y + 4, w * 0.62, lado > 2 ? 20 : 26);
        g.fillStyle = '#e8edf3'; g.fillText(o ? 'CAM ' + String(i + 1).padStart(2, '0') + ' ' + (o.nome || '').slice(0, 16) : '— vazio —', x + 8, y + 7);
        if (o) { g.fillStyle = '#e8edf3'; g.fillText(hora, x + 8, y + h - (lado > 2 ? 22 : 30)); const gr = this.dados(o).gravacao; if (gr.modo !== 'desligada') { g.fillStyle = '#ef4444'; g.fillText('● REC', x + w - (lado > 2 ? 70 : 90), y + 7); } }
        if (o && !NM().alcanca(map, rtM.obj, o)) { g.fillStyle = '#fbbf24'; g.fillText(this.online(map, o) ? 'SEM CONEXÃO COM O NVR' : 'CÂMERA OFFLINE', x + 8, y + h / 2); }
        if (o && alertas.has(o.id)) { g.fillStyle = '#ff4040'; g.fillText('⚠ ALARME', x + 8, y + h / 2 + 22); }
      });
      L.tex.needsUpdate = true;
    },
    /** LED das câmeras: aceso (vermelho fraco) quando ligadas; piscando forte durante o alarme (SecurityManager). */
    leds(view, eng, piscaAlarme) {
      if (!eng._segRT) return; const map = view._map, on = ((performance.now() / 300) | 0) % 2 === 0;
      const Dsp = window.Desempenho;
      eng._segRT.forEach((rt) => {
        if (rt.classe !== 'camera' || !rt.led || !rt.led.material.emissive) return;
        if (Dsp && Dsp.ativo && rt._tOk && !Dsp.ativo(rt.obj)) return;   /* [242ª] câmera fora dos chunks ativos: LED parado no último estado */
        const ok = (rt._tOk && performance.now() - rt._tOk < 1500) ? rt._ok : (rt._ok = this.online(map, rt.obj), rt._tOk = performance.now(), rt._ok);
        rt.led.material.emissiveIntensity = piscaAlarme ? (on ? 2.5 : 0) : ok ? 0.6 : 0;
      });
    },
  };
  window.CameraEngine = CameraEngine;
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => CameraEngine.quadro(view, eng, dt));
})();
