/* js/chuva-3d.js — [345ª rodada] CHUVA DE TEMPORAL EM 3D DE VERDADE: gotas presas ao mundo (também na altura), respingos onde e quando
 * cada gota cai, tudo pelo mesmo relógio (window.Chuva3D345).
 *
 * Pedido (343ª, item 14): a chuva de temporal deve ser 3D de verdade e em sincronia — não uma passada na tela.
 *
 * Causa (js/chuva-torrencial.js, 336ª):
 *   • a coluna de gotas era posta a partir da altura da CÂMERA (uBaseY = olho − 4 m): subir ou descer arrastava a chuva inteira junto —
 *     só no x/z a gota ficava presa ao mundo;
 *   • na chuva forte, as "cortinas" são dois cilindros com riscos rolando, presos à câmera — é a "passada na tela";
 *   • os respingos eram outra população, sorteada à parte: apareciam em lugares e instantes que não tinham nada a ver com as gotas;
 *   • o tempo de cada sistema era a soma dos dt do próprio quadro (cada janela/visão com o seu).
 *
 * O que faz (Configurações 3D › 🌦️ Tempo e clima › "Chuva 3D de verdade", padrão ligado):
 *   • GOTA PRESA AO MUNDO nos três eixos: a altura "absoluta" da gota é q = fase × H − t × velocidade; o shader mostra a cópia dela que cai
 *     na janela de ±9 m em volta do olho (mod em y, como já era em x/z) — andar, subir ou descer não move a chuva; a gota se apaga
 *     suavemente nas bordas da janela. O vento inclina a trajetória de verdade (x/z mudam com a altura, não só o risco).
 *   • RESPINGO NA GOTA: os respingos usam as MESMAS gotas (mesmos atributos, segunda malha): cada gota, quando a sua altura passa pelo chão
 *     (ou pela laje/telhado debaixo dela, pelo mapa de coberturas), abre um anel ali por 0,32 s — onde e quando ela cai.
 *   • MESMO RELÓGIO: gotas e respingos usam o relógio do computador (segundos), não a soma dos quadros — duas visões do mesmo lugar mostram a
 *     mesma chuva, e a chuva não "acelera" nem "atrasa" quando o fps varia.
 *   • SEM CORTINAS: com a chuva 3D, os cilindros presos à câmera ficam desligados; a densidade vem das gotas (até 60 mil, na GPU).
 *   Desligando a opção, volta a chuva da 336ª.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligado = () => cfg().chuva3D345 !== false;
  const VIDA = 0.32;
  const relogio = () => (Date.now() / 1000) % 3600;

  const VS_GOTA3D = `
    attribute vec3 aOff; attribute float aVel;
    uniform float uTime, uR, uH, uBaseY, uComp, uLarg;
    uniform vec3 uCam; uniform vec2 uIncl, uOccOrig; uniform float uOccTam, uOccOn;
    uniform sampler2D uOcc;
    varying float vA; varying float vT;
    /* chuva3D345 */
    void main() {
      float q = aOff.y * uH - uTime * aVel;
      float y = uCam.y + mod(q - uCam.y + uH * 0.5, uH) - uH * 0.5;
      vec3 p; p.y = y;
      p.x = uCam.x + mod(aOff.x - uIncl.x * y - uCam.x + uR, 2.0 * uR) - uR;
      p.z = uCam.z + mod(aOff.z - uIncl.y * y - uCam.z + uR, 2.0 * uR) - uR;
      float roof = -1.0e9;
      if (uOccOn > 0.5) { vec2 uv = (p.xz - uOccOrig) / uOccTam; if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) roof = texture2D(uOcc, uv).r; }
      vec3 dir = normalize(vec3(uIncl.x, -1.0, uIncl.y));
      vec3 vista = normalize(p - cameraPosition);
      vec3 lado = normalize(cross(dir, vista)) * uLarg;
      vec3 w = p + lado * (position.x) - dir * (position.y * uComp);
      float d = length(p.xz - uCam.xz);
      float dc = length(p - cameraPosition);
      vA = (1.0 - smoothstep(uR * 0.55, uR, d)) * smoothstep(0.5, 2.2, dc) * smoothstep(0.0, 1.5, uH * 0.5 - abs(y - uCam.y)) * (p.y < roof ? 0.0 : 1.0) * (p.y < 0.0 ? 0.0 : 1.0);
      vT = position.y;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      if (vA <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
  const VS_RESP3D = `
    attribute vec3 aOff; attribute float aVel;
    uniform float uTime, uR, uH, uGround, uVida; uniform vec3 uCam; uniform vec2 uIncl, uOccOrig; uniform float uOccTam, uOccOn; uniform sampler2D uOcc;
    varying float vVida; varying vec2 vXY;
    void main() {
      float g = uGround, ok = 1.0;
      vec3 p;
      p.x = uCam.x + mod(aOff.x - uIncl.x * g - uCam.x + uR, 2.0 * uR) - uR;
      p.z = uCam.z + mod(aOff.z - uIncl.y * g - uCam.z + uR, 2.0 * uR) - uR;
      if (uOccOn > 0.5) { vec2 uv = (p.xz - uOccOrig) / uOccTam; if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) { float roof = texture2D(uOcc, uv).r; if (roof > -1.0e8) { if (roof < uCam.y - 0.3) g = roof; else ok = 0.0; } } }
      float q = aOff.y * uH - uTime * aVel;
      float u = mod(q - g, uH);
      float vida = ((uH - u) / aVel) / uVida;
      if (vida > 1.0 || abs(g - uCam.y) > uH * 0.5) ok = 0.0;
      if (length(p.xz - uCam.xz) > uR * 0.9) ok = 0.0;
      p.y = g + 0.012;
      float s = (0.03 + 0.16 * vida) * ok;
      vVida = clamp(vida, 0.0, 1.0); vXY = position.xy;
      vec3 w = p + vec3(position.x * s, 0.0, position.y * s);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      if (ok < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
  const FS_RESP3D = `
    uniform vec3 uCor; uniform float uOpac; varying float vVida; varying vec2 vXY;
    void main() { float r = length(vXY) * 2.0; float anel = smoothstep(0.55, 0.8, r) * (1.0 - smoothstep(0.85, 1.0, r)); float a = anel * (1.0 - vVida) * uOpac; if (a < 0.01) discard; gl_FragColor = vec4(uCor, a); }`;

  function montar3D(gpu) {
    const g = gpu.g, T = gpu.T; if (!g || g.r345) return;
    const U = g.mat.uniforms;
    const m3 = new T.ShaderMaterial({ uniforms: U, vertexShader: VS_GOTA3D, fragmentShader: g.mat.fragmentShader, transparent: true, depthWrite: false, side: T.DoubleSide });
    g.mat0 = g.mat; g.m.material = m3; g.mat3 = m3;
    const pg = new T.InstancedBufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); pg.setIndex([0, 1, 2, 0, 2, 3]);
    pg.setAttribute('aOff', g.quad.getAttribute('aOff')); pg.setAttribute('aVel', g.quad.getAttribute('aVel')); pg.instanceCount = g.quad.instanceCount;
    const o = gpu._occTex();
    const pu = { uTime: U.uTime, uR: { value: g.R }, uH: U.uH, uGround: { value: 0 }, uVida: { value: VIDA }, uCam: U.uCam, uIncl: U.uIncl, uOccOrig: { value: o.orig }, uOccTam: { value: o.tam }, uOccOn: { value: 1 }, uOcc: { value: o.tex }, uCor: { value: new T.Color(0xdfe9f3) }, uOpac: { value: 0.5 } };
    const pm = new T.ShaderMaterial({ uniforms: pu, vertexShader: VS_RESP3D, fragmentShader: FS_RESP3D, transparent: true, depthWrite: false, side: T.DoubleSide });
    const r = new T.Mesh(pg, pm); r.frustumCulled = false; r.renderOrder = 4; r.raycast = () => {}; r.userData.semPick = true; r.userData.skip2D = true; r.name = 'clima:respingos-3d'; gpu.E.scene.add(r);
    g.r345 = r;
  }
  function desmontar3D(g) {
    if (!g || !g.r345) return;
    if (g.r345.parent) g.r345.parent.remove(g.r345); g.r345.material.dispose(); g.r345.geometry.dispose(); g.r345 = null;
    if (g.mat0) { g.m.material = g.mat0; g.mat = g.mat0; } if (g.mat3) { g.mat3.dispose(); g.mat3 = null; }
  }
  function instalar() {
    const C = window.ChuvaTorrencial336, G = C && C.ChuvaGPU; if (!G || !G.prototype) return false; if (G.prototype._c345) return true; G.prototype._c345 = true;
    const q0 = G.prototype.quadro, d0 = G.prototype.descartar;
    G.prototype.descartar = function () { try { desmontar3D(this.g); } catch (e) { /* ignora */ } return d0.apply(this, arguments); };
    G.prototype.quadro = function (dt, cam, W, dens) {
      const r = q0.apply(this, arguments), g = this.g; if (!g) return r;
      if (!ligado()) { if (g.r345) desmontar3D(g); return r; }
      if (!g.r345) montar3D(this);
      const t = relogio(); g.mat.uniforms.uTime.value = t; this.t345 = t;
      g.cort.forEach((c) => { c.visible = false; });
      g.resp.visible = false;
      const resp = g.r345; resp.visible = cfg().chuvaRespingos336 !== false && dens > 0.25; resp.geometry.instanceCount = g.quad.instanceCount;
      return r;
    };
    return true;
  }
  /* opção nas Configurações 3D › 🌦️ Tempo e clima (logo depois das opções da chuva da 336ª) */
  setInterval(() => {
    const box = document.getElementById('mc-chuva336'); if (!box || document.getElementById('mc-chuva3d345')) return;
    const l = document.createElement('label'); l.className = 'radio-opt'; l.style.marginTop = '6px';
    l.innerHTML = '<input type="checkbox" id="mc-chuva3d345"' + (ligado() ? ' checked' : '') + '><span><span class="t">Chuva 3D de verdade (padrão)</span><br><span class="d">As gotas ficam presas ao mundo também na altura (subir ou descer não arrasta a chuva), o vento inclina a queda e cada respingo aparece onde e quando uma gota cai. Sem as cortinas presas à câmera.</span></span>';
    box.insertBefore(l, box.firstChild.nextSibling);
    l.querySelector('input').addEventListener('change', (e) => { try { MapConfig.set({ chuva3D345: e.target.checked }); } catch (er) { /* ignora */ } });
  }, 900);
  window.Chuva3D345 = { ligado, relogio, VIDA, VS_GOTA3D, VS_RESP3D };
  let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 200) clearInterval(iv); }, 200);
})();
