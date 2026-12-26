/* js/chuva-torrencial.js — [336ª] CHUVA TORRENCIAL OTIMIZADA (gotas na GPU, cortinas de chuva, respingos, abrigo por mapa de alturas)
 * (window.ChuvaTorrencial336).
 *
 * Pedido (verbatim): "Sobre o 'Tempo e Clima' do app, deve ter chuvas mais torrenciais. Pesquise em sites de engines como a Unreal 3D e
 * Unity 3D e sites especializados sobre como fazer chuvas e tempestades de forma otimizada. Depois, implemente na engine do nosso app."
 *
 * O QUE AS ENGINES FAZEM (pesquisa — assets/pesquisas/…-336): a chuva é uma CAIXA DE PARTÍCULAS PRESA À CÂMERA, animada inteira na GPU (o
 * vertex shader calcula a posição de cada gota pelo tempo: nada é escrito pela CPU a cada quadro — NVIDIA "Rain", Tatarchuk/ATI "Toy Shop",
 * Niagara/VFX Graph); a chuva forte ganha "cortinas" (camadas de riscos rolando em cilindros em volta da câmera) em vez de milhões de gotas;
 * respingos no chão são partículas curtas; e para não chover dentro de casa usa-se um MAPA DE OCLUSÃO visto de cima (a altura do telhado em
 * cada ponto — o "rain occlusion" do Unreal/Unity), testado no próprio shader. A visibilidade cai (neblina), o vento inclina as gotas e os
 * relâmpagos ficam mais frequentes.
 *
 * O QUE FOI FEITO:
 *   • "🌊 Temporal" no painel Tempo e clima (e "Intensidade da chuva" vai até 300 %): tempestade com chuva torrencial — até 3× as gotas,
 *     neblina mais densa, vento mais forte (gotas inclinadas), relâmpagos a cada 6–14 s.
 *   • GOTAS NA GPU (padrão ligado; Configurações 3D › 🌦️ Tempo e clima): uma InstancedBufferGeometry com um quad por gota; o vertex shader
 *     dá a altura (tempo × velocidade, com "mod" na altura da caixa), prende a gota em volta da câmera ("mod" no x/z — a chuva não "anda" com
 *     você), inclina pelo vento e vira o risco para a câmera. A CPU não toca nas gotas: 30 mil gotas custam o mesmo que 5 mil.
 *   • ABRIGO: um mapa de alturas de 64 × 64 (40 m em volta da câmera) com o topo das coberturas (o mesmo índice de telhados/lajes/pisos
 *     suspensos e cômodos que a chuva já usava) — a gota abaixo do telhado some no shader; refeito só quando você anda mais de 2 m ou as
 *     coberturas mudam.
 *   • CORTINAS DE CHUVA (só na chuva forte): dois cilindros abertos em volta da câmera com riscos procedurais rolando para baixo (shader,
 *     sem textura); somem quando você está debaixo de um teto.
 *   • RESPINGOS: quads deitados no chão (ou no telhado de baixo), cada um com o seu ciclo curto de vida no shader; nada de CPU por quadro.
 *   • Desligando "Gotas na GPU", volta a chuva de antes (InstancedMesh com a CPU movendo até 5 mil gotas).
 * JavaScript global puro; sem dependências novas (o three.js do app); funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const gpuOn = () => cfg().chuvaGPU336 !== false;
  const MAXI = 3;   /* intensidade máxima (300 %) */

  /* ─────────────── estado lógico: intensidade até 300 %, temporal ─────────────── */
  function instalarEstado() {
    const W = window.WeatherEnvironmentSystem; if (!W || W._t336) return !!(W && W._t336); W._t336 = true;
    W.setIntensidadeChuva = function (v) { this.intensidadeChuva = Math.max(0, Math.min(MAXI, +v || 0)); this.salvar(); };
    W.densidadeChuva = function () { return Math.max(0, Math.min(MAXI, this.atual.chuva * this.intensidadeChuva)); };
    const d0 = W.deserialize.bind(W);
    W.deserialize = function (d) { const r = d0(d); if (d && isFinite(+d.intensidadeChuva)) this.intensidadeChuva = Math.max(0, Math.min(MAXI, +d.intensidadeChuva)); return r; };
    W.temporal = function () { return this.estado === 'STORM' && this.intensidadeChuva > 1.5; };
    W.setTemporal = function () { this.intensidadeChuva = MAXI; this.setEstado('STORM'); this.salvar(); };
    return true;
  }

  /* ─────────────── shaders ─────────────── */
  const VS_GOTA = `
    attribute vec3 aOff; attribute float aVel;
    uniform float uTime, uR, uH, uBaseY, uComp, uLarg;
    uniform vec3 uCam; uniform vec2 uIncl, uOccOrig; uniform float uOccTam, uOccOn;
    uniform sampler2D uOcc;
    varying float vA; varying float vT;
    void main() {
      float fall = mod(uTime * aVel + aOff.y * uH, uH);
      vec3 p;
      p.x = uCam.x + mod(aOff.x - uCam.x + uR + uIncl.x * fall, 2.0 * uR) - uR;
      p.z = uCam.z + mod(aOff.z - uCam.z + uR + uIncl.y * fall, 2.0 * uR) - uR;
      p.y = uBaseY + uH - fall;
      float roof = -1.0e9;
      if (uOccOn > 0.5) { vec2 uv = (p.xz - uOccOrig) / uOccTam; if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) roof = texture2D(uOcc, uv).r; }
      vec3 dir = normalize(vec3(uIncl.x, -1.0, uIncl.y));
      vec3 vista = normalize(p - cameraPosition);
      vec3 lado = normalize(cross(dir, vista)) * uLarg;
      vec3 w = p + lado * (position.x) - dir * (position.y * uComp);
      float d = length(p.xz - uCam.xz);
      float dc = length(p - cameraPosition);
      vA = (1.0 - smoothstep(uR * 0.55, uR, d)) * smoothstep(0.5, 2.2, dc) * (p.y < roof ? 0.0 : 1.0) * (p.y < 0.0 ? 0.0 : 1.0);   /* some perto da lente (gota gigante) e longe (borda da caixa) */
      vT = position.y;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      if (vA <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
  const FS_GOTA = `
    uniform vec3 uCor; uniform float uOpac; varying float vA; varying float vT;
    void main() { float a = uOpac * vA * smoothstep(0.0, 0.35, vT) * (1.0 - smoothstep(0.75, 1.0, vT)); if (a < 0.01) discard; gl_FragColor = vec4(uCor, a); }`;
  const VS_CORT = `
    varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const FS_CORT = `
    uniform float uTime, uOpac, uVel, uCol; uniform vec3 uCor; varying vec2 vUv;
    float h(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      float col = floor(vUv.x * uCol), r = h(col), r2 = h(col + 17.3);
      float y = fract(vUv.y * (2.0 + r * 3.0) + uTime * uVel * (0.7 + r2 * 0.6) + r * 10.0);
      float risco = smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.08, 0.5, y));
      float fx = abs(fract(vUv.x * uCol) - 0.5); risco *= 1.0 - smoothstep(0.08, 0.2, fx);
      float a = risco * uOpac * step(0.35, r2) * smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
      if (a < 0.01) discard; gl_FragColor = vec4(uCor, a);
    }`;
  const VS_RESP = `
    attribute vec3 aOff; uniform float uTime, uR, uGround; uniform vec3 uCam; uniform vec2 uOccOrig; uniform float uOccTam, uOccOn; uniform sampler2D uOcc;
    varying float vVida; varying vec2 vXY;
    void main() {
      float vida = fract(uTime * (1.6 + aOff.y * 1.2) + aOff.y * 7.0);
      float ciclo = floor(uTime * (1.6 + aOff.y * 1.2) + aOff.y * 7.0);
      float jx = fract(sin(ciclo * 12.9898 + aOff.x * 78.233) * 43758.5453) - 0.5, jz = fract(sin(ciclo * 39.346 + aOff.z * 11.135) * 24634.6345) - 0.5;
      vec3 p; p.x = uCam.x + mod(aOff.x + jx * 3.0 - uCam.x + uR, 2.0 * uR) - uR; p.z = uCam.z + mod(aOff.z + jz * 3.0 - uCam.z + uR, 2.0 * uR) - uR;
      float y = uGround, ok = 1.0;
      if (uOccOn > 0.5) { vec2 uv = (p.xz - uOccOrig) / uOccTam; if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) { float roof = texture2D(uOcc, uv).r; if (roof > -1.0e8) { if (roof < uCam.y - 0.3) y = roof; else ok = 0.0; } } }
      p.y = y + 0.012;
      float s = (0.03 + 0.16 * vida) * ok;
      vVida = vida; vXY = position.xy;
      vec3 w = p + vec3(position.x * s, 0.0, position.y * s);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      if (ok < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
  const FS_RESP = `
    uniform vec3 uCor; uniform float uOpac; varying float vVida; varying vec2 vXY;
    void main() { float r = length(vXY) * 2.0; float anel = smoothstep(0.55, 0.8, r) * (1.0 - smoothstep(0.85, 1.0, r)); float a = anel * (1.0 - vVida) * uOpac; if (a < 0.01) discard; gl_FragColor = vec4(uCor, a); }`;

  /* ─────────────── sistema por motor ─────────────── */
  class ChuvaGPU {
    constructor(fx) { this.fx = fx; this.E = fx.engine; this.T = this.E.THREE; this.t = 0; this.occ = null; this.N = 0; }
    _occTex() {
      if (this.occ) return this.occ; const T = this.T, n = 64, dados = new Float32Array(n * n).fill(-1e9);
      const tex = new T.DataTexture(dados, n, n, T.RedFormat, T.FloatType); tex.magFilter = tex.minFilter = T.NearestFilter; tex.needsUpdate = true;
      this.occ = { tex, dados, n, tam: 40, orig: new T.Vector2(), cx: 1e9, cz: 1e9, by: 1e9, sig: null }; return this.occ;
    }
    _rasterOcc(cam, baseY, H) {
      const o = this._occTex(), fx = this.fx; try { fx._atualizarCoberturas(); if (Math.random() < 0.02 || !fx._abrigo) fx._atualizarAbrigo(); } catch (e) { /* ignora */ }
      const sig = (fx._cobSig || 0) + ':' + (fx._abrigoSig || '');
      if (Math.abs(cam.x - o.cx) < 2 && Math.abs(cam.z - o.cz) < 2 && Math.abs(baseY - o.by) < 1 && sig === o.sig) return;
      o.cx = cam.x; o.cz = cam.z; o.by = baseY; o.sig = sig; o.orig.set(cam.x - o.tam / 2, cam.z - o.tam / 2);
      const n = o.n, cel = o.tam / n, ate = baseY + H;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = o.orig.x + (i + 0.5) * cel, z = o.orig.y + (j + 0.5) * cel;
        let v = -1e9; try { v = fx._tetoEm(x, z, ate); if (fx._coberto(x, z)) v = Math.max(v, 1e4); } catch (e) { /* ignora */ }
        o.dados[j * n + i] = v;
      }
      o.tex.needsUpdate = true;
    }
    _criar(max) {
      const T = this.T; this.descartar();
      const R = 20, H = 18, quad = new T.InstancedBufferGeometry();
      quad.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
      const off = new Float32Array(max * 3), vel = new Float32Array(max);
      for (let i = 0; i < max; i++) { off[i * 3] = (Math.random() * 2 - 1) * R; off[i * 3 + 1] = Math.random(); off[i * 3 + 2] = (Math.random() * 2 - 1) * R; vel[i] = 8.5 + Math.random() * 3; }
      quad.setAttribute('aOff', new T.InstancedBufferAttribute(off, 3)); quad.setAttribute('aVel', new T.InstancedBufferAttribute(vel, 1)); quad.instanceCount = max;
      const o = this._occTex();
      const U = { uTime: { value: 0 }, uR: { value: R }, uH: { value: H }, uBaseY: { value: 0 }, uComp: { value: 0.5 }, uLarg: { value: 0.008 }, uCam: { value: new T.Vector3() }, uIncl: { value: new T.Vector2() }, uOccOrig: { value: o.orig }, uOccTam: { value: o.tam }, uOccOn: { value: 1 }, uOcc: { value: o.tex }, uCor: { value: new T.Color(0xb7cde3) }, uOpac: { value: 0.45 } };
      const mat = new T.ShaderMaterial({ uniforms: U, vertexShader: VS_GOTA, fragmentShader: FS_GOTA, transparent: true, depthWrite: false, side: T.DoubleSide });
      const m = new T.Mesh(quad, mat); m.frustumCulled = false; m.renderOrder = 5; m.raycast = () => {}; m.userData.semPick = true; m.userData.skip2D = true; m.name = 'clima:chuva-gpu'; this.E.scene.add(m);
      /* cortinas */
      const cort = [3.2, 6.5].map((r, k) => { const g = new T.CylinderGeometry(r, r, 14, 24, 1, true); const mt = new T.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uOpac: { value: 0 }, uVel: { value: 1.6 + k * 0.5 }, uCol: { value: 90 + k * 60 }, uCor: { value: new T.Color(0xc9d9ea) } }, vertexShader: VS_CORT, fragmentShader: FS_CORT, transparent: true, depthWrite: false, side: T.DoubleSide });
        const c = new T.Mesh(g, mt); c.frustumCulled = false; c.renderOrder = 6; c.raycast = () => {}; c.userData.semPick = true; c.userData.skip2D = true; c.name = 'clima:cortina'; this.E.scene.add(c); return c; });
      /* respingos */
      const nr = 1600, pg = new T.InstancedBufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); pg.setIndex([0, 1, 2, 0, 2, 3]);
      const po = new Float32Array(nr * 3); for (let i = 0; i < nr; i++) { po[i * 3] = (Math.random() * 2 - 1) * 9; po[i * 3 + 1] = Math.random(); po[i * 3 + 2] = (Math.random() * 2 - 1) * 9; }
      pg.setAttribute('aOff', new T.InstancedBufferAttribute(po, 3)); pg.instanceCount = nr;
      const pm = new T.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uR: { value: 9 }, uGround: { value: 0 }, uCam: { value: new T.Vector3() }, uOccOrig: { value: o.orig }, uOccTam: { value: o.tam }, uOccOn: { value: 1 }, uOcc: { value: o.tex }, uCor: { value: new T.Color(0xdfe9f3) }, uOpac: { value: 0.5 } }, vertexShader: VS_RESP, fragmentShader: FS_RESP, transparent: true, depthWrite: false, side: T.DoubleSide });
      const resp = new T.Mesh(pg, pm); resp.frustumCulled = false; resp.renderOrder = 4; resp.raycast = () => {}; resp.userData.semPick = true; resp.userData.skip2D = true; resp.name = 'clima:respingos'; this.E.scene.add(resp);
      this.g = { m, mat, quad, max, R, H, cort, resp, nr };
    }
    descartar() {
      const g = this.g; if (!g) return; this.g = null;
      [g.m, g.resp].concat(g.cort).forEach((x) => { if (x.parent) x.parent.remove(x); x.geometry.dispose(); x.material.dispose(); });
    }
    dispose() { this.descartar(); if (this.occ) { this.occ.tex.dispose(); this.occ = null; } }
    quadro(dt, cam, W, dens) {
      const max = Math.max(5000, Math.min(60000, +cfg().chuvaGotas336 || 30000));
      if (!this.g || this.g.max !== max) this._criar(max);
      const g = this.g, U = g.mat.uniforms;
      /* [366ª] chuva fina (garoa): gotas lentas (~1/3 da velocidade), curtas e finas, mais transparentes; a transição é suave */
      const alvoG = W.estado === 'DRIZZLE' ? 1 : 0; this._garoa = this._garoa == null ? alvoG : this._garoa + (alvoG - this._garoa) * Math.min(1, dt * 0.6); const gr = this._garoa;
      this.t += dt * (1 - 0.65 * gr);
      const aP = +((window.View3D && View3D._map && View3D._map.alturaPiso) || 2.8);
      const baseY = Math.max(0, cam.y - 4), vento = (W.atual && W.atual.vento) || 0, temp = W.estado === 'STORM';
      const incl = temp ? Math.min(0.55, vento * 0.12) : vento * 0.04, ang = this.t * 0.03;
      this._rasterOcc(cam, baseY, g.H);
      g.quad.instanceCount = Math.round(max * Math.min(1, dens / MAXI * (1 + 2 * gr)));
      U.uTime.value = this.t; U.uCam.value.set(cam.x, cam.y, cam.z); U.uBaseY.value = baseY; U.uIncl.value.set(Math.cos(ang) * incl, Math.sin(ang) * incl);
      U.uComp.value = (0.38 + Math.min(0.5, dens * 0.12)) * (1 - 0.7 * gr); U.uLarg.value = (0.006 + Math.min(0.006, dens * 0.002)) * (1 - 0.35 * gr); U.uOpac.value = Math.min(0.75, 0.32 + dens * 0.12) * (1 - 0.4 * gr);
      /* cortinas: só na chuva forte e fora do abrigo */
      const o = this.occ, ci = o ? Math.floor((cam.x - o.orig.x) / (o.tam / o.n)) : -1, cj = o ? Math.floor((cam.z - o.orig.y) / (o.tam / o.n)) : -1;
      const tetoAqui = o && ci >= 0 && cj >= 0 && ci < o.n && cj < o.n ? o.dados[cj * o.n + ci] : -1e9, abrigado = tetoAqui > cam.y;
      const opC = cfg().chuvaCortinas336 === false || abrigado ? 0 : Math.max(0, Math.min(0.5, (dens - 0.9) * 0.3));
      g.cort.forEach((c, k) => { c.visible = opC > 0.01; c.position.set(cam.x, cam.y + 2, cam.z); c.rotation.z = (k ? -1 : 1) * incl * 0.6; c.material.uniforms.uTime.value = this.t; c.material.uniforms.uOpac.value = opC * (k ? 0.8 : 1); });
      /* respingos */
      const ur = g.resp.material.uniforms; g.resp.visible = cfg().chuvaRespingos336 !== false && dens > 0.25;
      ur.uTime.value = this.t; ur.uCam.value.set(cam.x, cam.y, cam.z); ur.uGround.value = 0;   /* [341ª] "Respingos da chuva aparecem no ar com a gravidade desligada [...] só em superfícies reais": o chão dos respingos era o piso do andar em que a CÂMERA está (altura da câmera arredondada para baixo) — voando a 20 m, respingavam a 19,6 m no ar. Agora: o chão do mapa (0) e, por cima dele, só as coberturas/lajes/pisos de verdade do mapa de alturas (uOcc) */ ur.uOpac.value = Math.min(0.6, 0.25 + dens * 0.12);
      g.resp.geometry.instanceCount = Math.round(g.nr * Math.min(1, dens / 2));
    }
  }

  /* ─────────────── gancho no visual do clima (WeatherFX) ─────────────── */
  function instalarFX() {
    const W = window.WeatherEnvironmentSystem, FX = W && W.WeatherFX; if (!FX || !FX.prototype || FX.prototype._t336) return !!(FX && FX.prototype && FX.prototype._t336);
    FX.prototype._t336 = true;
    const q0 = FX.prototype.quadro, d0 = FX.prototype.dispose;
    FX.prototype.quadro = function (dt, cam, Wx, c) {
      const usaGPU = gpuOn() && this.engine && this.engine.THREE && this.engine.THREE.InstancedBufferGeometry;
      const dens = (c && c.chuvaAtiva === false) ? 0 : Wx.densidadeChuva();
      /* temporal: neblina mais densa e relâmpagos mais frequentes */
      if (Wx.temporal && Wx.temporal() && !Wx._tw) { const P = Wx.PARAMS.STORM; Wx.atual.nevoa = P.nevoa * (1 + 0.45 * (Wx.intensidadeChuva - 1)); Wx.atual.vento = P.vento * (1 + 0.3 * (Wx.intensidadeChuva - 1)); if (this._raio && this._raio.prox > 14000) this._raio.prox = 6000 + Math.random() * 8000; }
      const r = q0.call(this, dt, cam, Wx, usaGPU ? Object.assign({}, c, { chuvaAtiva: false }) : c);
      if (usaGPU && dens > 0.002) { if (!this._gpu336) this._gpu336 = new ChuvaGPU(this); try { this._gpu336.quadro(dt, cam, Wx, dens); } catch (e) { if (!this._gpuErro) { this._gpuErro = true; console.warn('[Chuva GPU]', e); } } }
      else if (this._gpu336 && this._gpu336.g) this._gpu336.descartar();
      return r;
    };
    FX.prototype.dispose = function () { try { if (this._gpu336) this._gpu336.dispose(); } catch (e) { /* ignora */ } this._gpu336 = null; return d0.apply(this, arguments); };
    return true;
  }
  (function tentar(n) { const a = instalarEstado(), b = instalarFX(); if (!(a && b) && n < 200) setTimeout(() => tentar(n + 1), 150); })(0);

  /* ─────────────── painel Tempo e clima: intensidade até 300 % e botão "🌊 Temporal" ─────────────── */
  setInterval(() => {
    const W = window.WeatherEnvironmentSystem, sl = document.getElementById('amb-chuva'); if (!W || !sl) return;
    if (sl.max !== String(MAXI)) { sl.max = String(MAXI); sl.value = String(W.intensidadeChuva); const sp = sl.closest('label') && sl.closest('label').querySelector('span'); if (sp) sp.textContent = 'Intensidade da chuva (até 300 % = torrencial)'; }
    const i = sl.closest('label') && sl.closest('label').querySelector('i'); if (i) { const t = Math.round(W.intensidadeChuva * 100) + ' %'; if (i.textContent !== t) i.textContent = t; }
    const lin = document.querySelector('[data-clima="STORM"]'); const box = lin && lin.parentNode;
    if (box && !box.querySelector('.t336-temporal')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm secondary t336-temporal'; b.textContent = '🌊 Temporal'; b.title = 'Tempestade com chuva torrencial: 300 % das gotas, cortinas de chuva, respingos, neblina densa, vento forte e relâmpagos frequentes';
      b.addEventListener('click', () => { W.setTemporal(); try { const p = document.getElementById('amb-chuva'); if (p) p.value = String(MAXI); } catch (e) { /* ignora */ } });
      box.appendChild(b);
    }
    const bt = box && box.querySelector('.t336-temporal'); if (bt) bt.classList.toggle('infra-bt-on', !!W.temporal());
  }, 600);
  /* Configurações 3D › 🌦️ Tempo e clima: opções da chuva */
  setInterval(() => {
    const ref = document.getElementById('mc-amb-ceu'), sec = ref && ref.closest('.mapconfig-section'); if (!sec || document.getElementById('mc-chuva336')) return;
    const c = cfg(), box = document.createElement('div'); box.id = 'mc-chuva336'; box.style.marginTop = '8px';
    box.innerHTML = '<label class="radio-opt"><input type="checkbox" id="mc-chuva-gpu336"' + (c.chuvaGPU336 !== false ? ' checked' : '') + '><span><span class="t">Chuva na GPU (padrão)</span><br><span class="d">As gotas são animadas na placa de vídeo (a CPU não mexe nelas): muito mais gotas pelo mesmo custo, com abrigo debaixo de telhados. Desligado: a chuva de antes (até 5 mil gotas).</span></span></label>'
      + '<label class="field" style="margin-top:6px"><span class="lbl">Gotas na chuva mais forte</span><select id="mc-chuva-gotas336">' + [15000, 30000, 60000].map((v) => '<option value="' + v + '"' + ((+c.chuvaGotas336 || 30000) === v ? ' selected' : '') + '>' + v.toLocaleString('pt-BR') + (v === 30000 ? ' (padrão)' : '') + '</option>').join('') + '</select><span class="d">Na chuva comum usa ' + '20 %; na tempestade, 33 %; no 🌊 Temporal, todas.</span></label>'
      + '<label class="radio-opt" style="margin-top:6px"><input type="checkbox" id="mc-chuva-cort336"' + (c.chuvaCortinas336 !== false ? ' checked' : '') + '><span><span class="t">Cortinas de chuva na chuva forte</span><br><span class="d">Camadas de riscos em volta da câmera (dão o volume de um temporal sem milhões de gotas); somem debaixo de um teto.</span></span></label>'
      + '<label class="radio-opt" style="margin-top:6px"><input type="checkbox" id="mc-chuva-resp336"' + (c.chuvaRespingos336 !== false ? ' checked' : '') + '><span><span class="t">Respingos no chão</span><br><span class="d">Pequenos anéis no chão e nos telhados abaixo de você.</span></span></label>';
    sec.appendChild(box);
    const set = (k, v) => { try { MapConfig.set({ [k]: v }); } catch (e) { /* ignora */ } };
    box.querySelector('#mc-chuva-gpu336').addEventListener('change', (e) => set('chuvaGPU336', e.target.checked));
    box.querySelector('#mc-chuva-gotas336').addEventListener('change', (e) => set('chuvaGotas336', +e.target.value));
    box.querySelector('#mc-chuva-cort336').addEventListener('change', (e) => set('chuvaCortinas336', e.target.checked));
    box.querySelector('#mc-chuva-resp336').addEventListener('change', (e) => set('chuvaRespingos336', e.target.checked));
  }, 900);
  window.ChuvaTorrencial336 = { ChuvaGPU, MAXI };
})();
