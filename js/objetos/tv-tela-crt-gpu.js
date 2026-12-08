/* =====================================================================================================================
 * js/objetos/tv-tela-crt-gpu.js — [323ª rodada, 02/11/2026] A TELA DA TV/MONITOR DE TUBO NO CENÁRIO, SIMULADA NA PLACA DE VÍDEO
 * (window.TelaCRTGPU)
 *
 * Pedido verbatim: "No painel de estudo, na aba varredura, até uma imagem entrelaçada com 343 linhas aparece nítida, só que, na televisão do
 * cenário, fica muito pouco nítido. Estruture algum jeito para que a imagem exibida na televisão do cenário fique como no modo estudo (aba
 * varredura), considerando as interferências de sinal do antena (deve haver um controle para isso), deixe o controle de interferência como
 * seria realmente, por padrão. Aplique duplo buffering ou outro método para atingir um alto nível de realismo, tanto no entrelaçado quanto do
 * progressivo, em qualquer frequência, número de linhas e sistema usados."
 *
 * ANTES: a tela era um canvas de 256 × 192 (a imagem do canal + chuvisco por getImageData + faixas escuras), 15 vezes por segundo, esticado
 * no vidro — borrado de perto e sem a estrutura real do tubo.
 * AGORA (por aparelho, só no 3D principal; nos estudos e apresentações continua o canvas):
 *   1. CONTEÚDO: o programa do canal (ou a tela do PC, no monitor) num canvas de 512 × 384, ~30 vezes por segundo — só a imagem "de estúdio",
 *      sem efeito nenhum.
 *   2. FÓSFORO EM BUFFER DUPLO (ping-pong de dois render targets, A → B → A…): uma textura com UMA LINHA POR LINHA ATIVA do padrão escolhido
 *      (320 no 343, 377 no 405, 400 no 441, 480 no 525, 576 no 625, 737 no 819, 1035 no 1125) × 640 amostras. A cada quadro do 3D um shader
 *      calcula, para cada linha, QUANDO o feixe passou por ela no intervalo [t0, t1] — com a geometria de tempo de verdade: campos por
 *      segundo do padrão, linhas por campo, intervalo vertical, entrelaçado (campo ímpar/par, cada linha a cada 2 campos) ou progressivo
 *      (todas a cada campo), e a posição horizontal dentro da linha — e soma a energia depositada com o decaimento exponencial desde aquele
 *      instante (persistência do fósforo + da visão, τ ≈ 45 ms). O que não foi varrido só decai. A fórmula é exata para qualquer passo de
 *      tempo (n varreduras no intervalo: E·e^(−(t1−ts)/τ)·(1 − e^(−nP/τ))), então funciona a 30, 60 ou 144 quadros por segundo e com
 *      qualquer combinação de linhas, campos e rede elétrica — e o entrelaçado mostra o "pente" em movimento e o tremor de linha, como no tubo.
 *   3. SINAL ANALÓGICO no mesmo shader: luminância e crominância com faixas diferentes (Y ~4,2 MHz no sistema M, 5 no PAL, 6 no SECAM;
 *      croma ~1,3 MHz — a cor "escorre" um pouco), decodificação conforme o sistema (cor errada → preto e branco), rolagem vertical sem trava,
 *      barras de zumbido da rede, troca de canal (some e volta rolando) e a INTERFERÊNCIA DA ANTENA: chuvisco (ruído de faixa limitada, em
 *      riscos horizontais como o de verdade), fantasma (eco de multipercurso deslocado), perda de cor com sinal fraco (o "color killer"),
 *      perda de sincronismo horizontal (linhas rasgando) e vertical.
 *      Controle (painel da TV › 📶 Interferência): "Real (pela antena)" — o PADRÃO: vem da antena (interna/externa/nenhuma), das hastes e da
 *      distância às emissoras, como num aparelho de verdade — ou fixa: nenhuma, leve, moderada, forte, só chiado.
 *   4. VIDRO: o feixe com perfil gaussiano (mais largo quando a linha é clara — o "blooming"), as linhas visíveis de perto, a máscara de
 *      sombra com tríades em delta (TV), grade de abertura em faixas ou máscara de fendas (painel), no passo real (~0,75 mm na TV, ~0,27 mm
 *      no monitor) — some suavemente quando fica menor que o pixel da tela (sem moiré) —, o escurecimento dos cantos e o preto do vidro.
 *      Ligar: o tubo aquece e a imagem cresce em ~1,5 s.
 * JavaScript global puro; funciona em file:///. Sem WebGL2/float: render targets de 8 bits (funciona igual, com menos precisão no rastro).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const LARG = 640;   /* amostras por linha no buffer do fósforo */
  const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const VS_TELA = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  /* passo do fósforo: lê A (quadro anterior), escreve B */
  const FS_FOSFORO = `
    precision highp float;
    uniform sampler2D uPrev, uSrc;
    uniform float uRolaVel, uRasgo;
    uniform float uT0, uT1, uTau, uLin, uAtivas, uCampos, uProg, uQ, uCor, uRola, uZumb, uSeed, uBwY, uBwC, uFant, uApaga, uLig, uRuidoExtra;
    varying vec2 vUv;
    float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 yiq(vec3 c) { return vec3(dot(c, vec3(0.299, 0.587, 0.114)), dot(c, vec3(0.596, -0.274, -0.322)), dot(c, vec3(0.211, -0.523, 0.312))); }
    vec3 rgb(vec3 y) { return vec3(y.x + 0.956 * y.y + 0.621 * y.z, y.x - 0.272 * y.y - 0.647 * y.z, y.x - 1.106 * y.y + 1.703 * y.z); }
    vec3 amostra(vec2 p) { return texture2D(uSrc, vec2(clamp(p.x, 0.0, 1.0), 1.0 - p.y)).rgb; }
    vec3 sinal(float r, float t) {
      float v = (r + 0.5) / uAtivas, x = vUv.x;
      if (uRola > 0.5) { v = fract(v + t * uRolaVel); if (v > 0.955) return vec3(0.0); x += sin(t * 11.0) * 0.005; }   /* [324ª] velocidade pela diferença V-HOLD × sinal */
      if (uRasgo > 0.001) x += uRasgo * (fract(v * 2.5 + t * 0.9) - 0.5) * 0.6;   /* [324ª] H-HOLD fora: faixas diagonais */   /* sem trava vertical: rola, com a barra do intervalo */
      float ruim = clamp((0.45 - uQ) / 0.45, 0.0, 1.0);
      x += (h1(vec2(r, floor(t * 25.0))) - 0.5) * 0.06 * ruim * ruim;                                                  /* sincronismo H fraco: linhas tremem */
      if (ruim > 0.55 && h1(vec2(floor(r / 9.0), floor(t * 6.0))) > 0.93) x += 0.08 * (h1(vec2(r, t)) - 0.3);           /* rasgos */
      vec3 c0 = yiq(amostra(vec2(x, v)));
      float Y = (yiq(amostra(vec2(x - uBwY, v))).x + 2.0 * c0.x + yiq(amostra(vec2(x + uBwY, v))).x) * 0.25;          /* faixa da luminância */
      vec2 C = (yiq(amostra(vec2(x - 2.0 * uBwC, v))).yz + yiq(amostra(vec2(x - uBwC, v))).yz * 2.0 + c0.yz * 2.0 + yiq(amostra(vec2(x + uBwC, v))).yz * 2.0 + yiq(amostra(vec2(x + 2.0 * uBwC, v))).yz) / 8.0;   /* croma: faixa menor */
      if (uFant > 0.001) { vec3 f = yiq(amostra(vec2(x - 0.045, v))); Y += f.x * uFant; C += f.yz * uFant * 0.6; }     /* fantasma (multipercurso) */
      float neve = pow(clamp(1.0 - uQ, 0.0, 1.0), 1.1) + uRuidoExtra;
      float nx = vUv.x * 420.0, a = h1(vec2(floor(nx), r * 1.7 + uSeed)), b = h1(vec2(floor(nx) + 1.0, r * 1.7 + uSeed));
      float n = mix(a, b, smoothstep(0.0, 1.0, fract(nx)));
      float agc = mix(1.0, 0.55, clamp(neve, 0.0, 1.0));                                                               /* o CAG sobe o ganho: o contraste cai e o ruído aparece */
      Y = Y * agc * (1.0 - 0.75 * clamp(neve, 0.0, 1.0)) + (n * n * 1.25 - 0.05) * clamp(neve, 0.0, 1.0) * 0.95;
      C *= uCor * smoothstep(0.28, 0.55, uQ);                                                                          /* "color killer": sem cor com sinal fraco */
      C += (vec2(h1(vec2(nx, r + uSeed * 3.1)), h1(vec2(r, nx + uSeed))) - 0.5) * 0.08 * neve * uCor;
      if (uZumb > 0.0) Y *= 1.0 - 0.3 * pow(0.5 + 0.5 * cos(6.2831853 * 2.0 * (v - t * uZumb * 0.12)), 6.0);           /* barras de zumbido */
      return max(rgb(vec3(Y, C)), vec3(0.0)) * uLig;
    }
    void main() {
      float r = floor((1.0 - vUv.y) * uAtivas);
      float Lf = uProg > 0.5 ? uLin : uLin * 0.5, Af = uProg > 0.5 ? uAtivas : uAtivas * 0.5, Bf = max(0.0, Lf - Af);
      float Tf = 1.0 / uCampos, P = uProg > 0.5 ? Tf : 2.0 * Tf;
      float par = uProg > 0.5 ? 0.0 : mod(r, 2.0), k = uProg > 0.5 ? Bf + r : Bf + floor(r * 0.5);
      float fase = par * Tf + (k + 0.5 * par + 0.18 + 0.82 * vUv.x) / Lf * Tf;                                           /* instante da passagem (dentro do quadro) */
      float n1 = floor((uT1 - fase) / P), n0 = floor((uT0 - fase) / P), n = min(n1 - n0, 60.0), ts = fase + n1 * P;
      vec3 c = texture2D(uPrev, vUv).rgb * exp(-(uT1 - uT0) / uTau) * uApaga;
      if (n >= 1.0) c += sinal(r, ts) * exp(-(uT1 - ts) / uTau) * (1.0 - exp(-n * P / uTau));
      gl_FragColor = vec4(c, 1.0);
    }`;
  /* o vidro: perfil do feixe, linhas, máscara, cantos */
  const FS_TELA = `
    uniform sampler2D uFos;
    uniform float uAtivas, uTriades, uMasc, uBrilho, uAsp;
    varying vec2 vUv;
    void main() {
      vec2 uv = (vUv - 0.5) * vec2(0.955, 0.95) + 0.5;                                                                 /* overscan: as bordas da imagem ficam escondidas */
      float rc = (1.0 - uv.y) * uAtivas, fw = fwidth(rc), r0 = floor(rc);
      vec3 acc = vec3(0.0);
      for (int i = -1; i <= 1; i++) {
        float ri = r0 + float(i); if (ri < 0.0 || ri >= uAtivas) continue;
        vec3 c = texture2D(uFos, vec2(uv.x, 1.0 - (ri + 0.5) / uAtivas)).rgb;
        float l = clamp(dot(c, vec3(0.3, 0.59, 0.11)), 0.0, 1.0), s = mix(0.27, 0.5, l), d = rc - (ri + 0.5);           /* linha clara = feixe mais largo */
        acc += c * exp(-0.5 * d * d / (s * s)) * (0.3989 / s);
      }
      vec3 med = (texture2D(uFos, vec2(uv.x, uv.y + 0.25 / uAtivas)).rgb + texture2D(uFos, vec2(uv.x, uv.y - 0.25 / uAtivas)).rgb) * 0.5;
      vec3 col = mix(acc, med, smoothstep(0.45, 1.3, fw));                                                              /* de longe: média (sem moiré) */
      /* máscara: 0 = tríades em delta (máscara de sombra), 1 = grade de abertura (faixas), 2 = máscara de fendas */
      vec2 mp = vec2(uv.x * uTriades, (1.0 - uv.y) * uTriades / uAsp);
      float km = 1.0 - smoothstep(0.33, 0.9, fwidth(mp.x * 3.0));
      vec3 m = vec3(1.0);
      if (km > 0.001) {
        if (uMasc < 0.5) {
          float lin = floor(mp.y / 0.866), xo = mp.x + mod(lin, 2.0) * 0.5, sub = floor(fract(xo) * 3.0);
          vec2 f = vec2(fract(xo), fract(mp.y / 0.866)), cc = vec2((sub + 0.5) / 3.0, sub == 1.0 ? 0.3 : 0.7);
          float pt = smoothstep(0.62, 0.3, length((f - cc) * vec2(3.0, 1.9)));
          m = vec3(sub == 0.0 ? 1.0 : 0.0, sub == 1.0 ? 1.0 : 0.0, sub == 2.0 ? 1.0 : 0.0) * pt * 3.4 + 0.05;
        } else {
          float sub = floor(fract(mp.x) * 3.0), e = abs(fract(mp.x * 3.0) - 0.5);
          float faixa = smoothstep(0.5, 0.32, e);
          if (uMasc > 1.5) { float fy = fract(mp.y * 0.55 + (sub == 1.0 ? 0.5 : 0.0)); faixa *= smoothstep(0.0, 0.1, fy) * smoothstep(1.0, 0.9, fy); }
          m = vec3(sub == 0.0 ? 1.0 : 0.0, sub == 1.0 ? 1.0 : 0.0, sub == 2.0 ? 1.0 : 0.0) * faixa * 3.1 + 0.04;
        }
        m = mix(vec3(1.0), m, km);
      }
      col *= m;
      vec2 d2 = (vUv - 0.5) * 2.0; col *= 1.0 - 0.22 * dot(d2 * d2, vec2(0.5));
      col = col * uBrilho + vec3(0.010, 0.013, 0.012);                                                                 /* preto do vidro (cinza-esverdeado) */
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`;

  const LISTA = new Map();   /* id → estado da tela GPU */
  let _desligada = false;
  const ativa = () => !_desligada && (((window.View3D && View3D._engine && View3D._engine._config) || {}).telaCrtGpu323 !== false);
  /** só no 3D principal (os estudos/apresentações têm outro contexto WebGL: lá continua o canvas) */
  function pode(c) {
    if (!ativa() || !c || !c.engine) return false;
    const V = window.View3D; return !!(V && V._engine && c.engine === V._engine && c.engine.renderer);
  }
  function criar(T, id, tipo, ren) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384;
    const src = new T.CanvasTexture(cv); if (T.SRGBColorSpace) src.colorSpace = T.SRGBColorSpace; src.minFilter = T.LinearFilter; src.generateMipmaps = false;
    const gl2 = ren && ren.capabilities && ren.capabilities.isWebGL2, ext = gl2 && ren.extensions && (ren.extensions.has('EXT_color_buffer_float') || ren.extensions.has('EXT_color_buffer_half_float'));
    const tipoTex = ext ? T.HalfFloatType : T.UnsignedByteType;
    const mk = (h) => new T.WebGLRenderTarget(LARG, h, { type: tipoTex, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
    const pass = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_FOSFORO, depthTest: false, depthWrite: false,
      uniforms: { uPrev: { value: null }, uSrc: { value: src }, uT0: { value: 0 }, uT1: { value: 0 }, uTau: { value: 0.045 }, uLin: { value: 525 }, uAtivas: { value: 480 }, uCampos: { value: 60 }, uProg: { value: 0 }, uQ: { value: 1 }, uCor: { value: 1 }, uRola: { value: 0 }, uZumb: { value: 0 }, uSeed: { value: 0 }, uBwY: { value: 0.0012 }, uBwC: { value: 0.004 }, uFant: { value: 0 }, uApaga: { value: 1 }, uLig: { value: 1 }, uRuidoExtra: { value: 0 }, uRolaVel: { value: 0.35 }, uRasgo: { value: 0 } } });
    const cena = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2), pass); quad.frustumCulled = false; cena.add(quad);
    const mat = new T.ShaderMaterial({ vertexShader: VS_TELA, fragmentShader: FS_TELA, toneMapped: false,
      uniforms: { uFos: { value: null }, uAtivas: { value: 480 }, uTriades: { value: 530 }, uMasc: { value: tipo === 'tv' ? 0 : 1 }, uBrilho: { value: 1.05 }, uAsp: { value: 0.75 } } });
    if (mat.extensions) mat.extensions.derivatives = true;
    mat.userData.crt297 = id; mat.userData.gpu323 = true;
    const e = { T, id, tipo, cv, ctx: cv.getContext('2d'), src, mk, rt: [null, null], i: 0, h: 0, pass, cena, cam, mat, t0: performance.now() / 1000, tSim: null, tCont: 0, ren };
    return e;
  }
  /** material do vidro para o build (por aparelho) */
  function material(T, o, tipo, c) {
    const id = o.id || '_mao'; let e = LISTA.get(id);
    if (!e || e.T !== T || e.ren !== c.engine.renderer) { if (e) liberar(e); e = criar(T, id, tipo, c.engine.renderer); LISTA.set(id, e); }
    e.tipo = tipo; e.ligadoEm = e.ligadoEm || performance.now(); return e.mat;
  }
  function liberar(e) { try { e.rt.forEach((r) => r && r.dispose()); e.src.dispose(); e.pass.dispose(); e.mat.dispose(); } catch (er) { /* ignora */ } }
  /**
   * Um passo da simulação (chamado a cada quadro do 3D, antes de desenhar a cena): p = { lin, ativas, campos, prog, q, cor, rola, zumbido,
   * fantasma, bwY, bwC, lig (0…1), triades, masc, apagar } — o conteúdo (e.ctx, 512 × 384) já desenhado por quem chama quando mudou.
   */
  function passo(ren, e, p) {
    if (!ren || !e) return;
    const T = e.T, h = Math.max(16, Math.round(p.ativas || 480));
    if (e.h !== h) { e.rt.forEach((r) => r && r.dispose()); e.rt = [e.mk(h), e.mk(h)]; e.h = h; const ant = ren.getRenderTarget(); e.rt.forEach((r) => { ren.setRenderTarget(r); ren.setClearColor(0x000000, 1); ren.clear(true, false, false); }); ren.setRenderTarget(ant); }
    const agora = performance.now() / 1000 - e.t0, t0 = e.tSim == null ? agora - 0.05 : e.tSim; e.tSim = agora;
    const U = e.pass.uniforms, A = e.rt[e.i], B = e.rt[1 - e.i];
    U.uPrev.value = A.texture; U.uT0.value = t0; U.uT1.value = Math.max(t0 + 1e-5, agora);
    U.uLin.value = p.lin; U.uAtivas.value = h; U.uCampos.value = p.campos; U.uProg.value = p.prog ? 1 : 0; U.uQ.value = p.q; U.uCor.value = p.cor ? 1 : 0; U.uRola.value = p.rola ? 1 : 0;
    U.uZumb.value = p.zumbido || 0; U.uSeed.value = (agora * 61.7) % 1000; U.uBwY.value = p.bwY; U.uBwC.value = p.bwC; U.uFant.value = p.fantasma || 0; U.uApaga.value = p.apagar ? 0 : 1; U.uLig.value = p.lig; U.uTau.value = p.tau || 0.045;
    U.uRuidoExtra.value = p.ruidoExtra || 0; U.uRolaVel.value = p.rolaVel || 0.35; U.uRasgo.value = p.rasgo || 0;
    const ant = ren.getRenderTarget(), autoClear = ren.autoClear, xr = ren.xr && ren.xr.enabled;
    try { if (ren.xr) ren.xr.enabled = false; ren.autoClear = false; ren.setRenderTarget(B); ren.render(e.cena, e.cam); }
    finally { ren.setRenderTarget(ant); ren.autoClear = autoClear; if (ren.xr) ren.xr.enabled = xr; }
    e.i = 1 - e.i;
    const M = e.mat.uniforms; M.uFos.value = B.texture; M.uAtivas.value = h; M.uTriades.value = p.triades || 530; M.uMasc.value = p.masc != null ? p.masc : (e.tipo === 'tv' ? 0 : 1); M.uBrilho.value = p.brilho || 1.05;
  }
  /** a GPU falhou (shader não compilou, contexto perdido…): volta para o canvas de antes */
  function desligar(motivo) { if (_desligada) return; _desligada = true; console.warn('[TelaCRTGPU] usando a tela em canvas:', motivo); LISTA.forEach(liberar); LISTA.clear(); }
  /* larguras de faixa por sistema (MHz): luminância e crominância — a linha ativa dura ~52,6 µs */
  const BW = { palm: [4.2, 1.3], ntsc: [4.2, 1.3], pal: [5.0, 1.3], secam: [6.0, 1.5], pb: [4.2, 0] };
  const larguraUv = (mhz) => (mhz > 0 ? 0.5 / (2 * mhz * 1e6 * 52.6e-6) : 0);   /* meio ciclo da maior frequência, em fração da largura */
  window.TelaCRTGPU = { pode, material, passo, desligar, liberar, LISTA, BW, larguraUv, ativa };
})();
