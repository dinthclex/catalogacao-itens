/* =====================================================================================================================
 * js/celula-unica-378.js — [378ª] CÉLULA ÚNICA: cada pedaço do cenário numa malha só, com um material só e níveis de detalhe
 *   (window.CelulaUnica378)
 *
 * Pedido (literal): "Assim como você, faço testes em um PC que renderiza por software no navegador. [...] Pesquise sobre as melhores técnicas
 * para otimizar e tornar fluido (sem travadinhas) a experiência. Como engines e programas de modelagem e renerização 3D fazem esse processo
 * [...] A meta é deixar em torno de 10 a 15 fps. [...] Planos de corte, LOD, novas técnicas, refinar recursos existentes. Deixe como padrão
 * para a otimização."
 *
 * CAUSA MEDIDA (mapa de 7.436 peças e 1.807 paredes, 500 × 300, desenho por software): cada chamada de desenho custa ~0,1 ms (troca de material,
 * de textura e de buffer), cada mil triângulos ~0,07 ms, e os materiais (luz por pixel + relevo de paralaxe + sombra) 60 a 120 ms por quadro. O
 * 🔥 Assar juntava as peças de uma célula POR MATERIAL: 500 a 900 chamadas por quadro, com 128 programas de shader diferentes.
 *
 * O QUE FAZ, na hora de assar uma célula (js/assador.js chama montar()):
 *  1. UM MATERIAL SÓ. As texturas viram camadas de uma "textura em camadas" (TEXTURE_2D_ARRAY): a repetição do tijolo/piso continua sendo a da
 *     placa, sem emenda, e a célula inteira sai em 1 ou 2 chamadas. Pisos com textura própria embaixo e nas laterais e paredes pintadas também
 *     entram (a face escolhe a camada pela normal; a tinta é aplicada na imagem, uma vez).
 *  2. LUZ NO VÉRTICE. Sol, céu e luz ambiente são calculados por vértice e o pixel só multiplica textura × luz e mistura a neblina: em parede,
 *     piso e móvel de faces planas o resultado é o mesmo da conta por pixel. As lâmpadas (à noite) continuam por pixel.
 *  3. NÍVEIS DE DETALHE POR ERRO EM PIXELS (como o HLOD das engines): cada peça é simplificada (meshoptimizer) com erro de 1, 2,8, 8 e 24 cm;
 *     cada bloco de 3 m usa o nível cujo erro, na distância dele, fica abaixo de ~1 pixel da tela. Os níveis dividem os mesmos vértices (só mudam os
 *     índices) e os blocos à vista saem numa chamada só (WEBGL_multi_draw), do mais perto para o mais longe; bloco atrás de parede não sai.
 *  4. NADA MUDA PARA QUEM EDITA: clique, seleção, propriedades, portas que abrem e "refazer esta peça" continuam no 🔥 Assar (a faixa de cada peça
 *     fica anotada em todos os níveis; a peça que se mexe sai da malha na hora).
 *
 * Configurações 3D › 🚀 Renderização do cenário › "Célula única". Chave: MapConfig.celula378 = { modo: 'auto'|'ligada'|'desligada', lado, erro, niveis }.
 * 'auto' = ligada quando o 3D é desenhado por software. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.CelulaUnica378) return;
  const C0 = () => (window.MapConfig && MapConfig._cache) || {};
  const PADRAO = { modo: 'auto', lado: 256, erro: 1.25, niveis: true, sombra: true, mover: 1.8 };
  const cfg = () => Object.assign({}, PADRAO, C0().celula378 || {});
  const est = { ativa: false, malhas: 0, tri: [0, 0, 0, 0, 0], faixas: 0, triQuadro: 0, camadasA: 0, camadasD: 0, mb: 0, fora: {}, porNivel: [0, 0, 0, 0, 0], simplificadas: 0, reusadas: 0, msSimplificar: 0, motivos: {} };
  let T = null, S = null;   /* S = estado (texturas, materiais) do renderizador atual */

  /* ───────── quando vale ───────── */
  const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i; let soft = null;
  const nomeGL = (gl) => { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || ''); };
  /** Na 1ª abertura, as opções são decididas ANTES de o motor criar o desenhista. Sem esta pergunta a um canvas de um ponto, a resposta era "não sei":
   *  o Modo leve se ligava sozinho no mapa grande (10 m de alcance, sem texturas), e o ajuste para quem não tem placa de vídeo já achava tudo mexido. */
  function sondar() {
    if (soft != null) return soft;
    try { const c = document.createElement('canvas'); c.width = c.height = 1; const gl = c.getContext('webgl2'); if (!gl) return false; soft = SOFT.test(nomeGL(gl)); const p = gl.getExtension('WEBGL_lose_context'); if (p) p.loseContext(); } catch (e) { return false; }
    return soft;
  }
  function porSoftware(eng) {
    if (soft != null) return soft; const R = eng && eng.renderer; if (!R) return sondar();
    try { soft = SOFT.test(nomeGL(R.getContext())); } catch (e) { soft = false; }
    return soft;
  }
  /** a célula vai ser usada quando o motor estiver pronto? (o mesmo que `ativa`, mas responde antes de existir o desenhista) */
  function prevista(eng) {
    if (eng && eng.renderer) return ativa(eng); const c = cfg(); if (c.modo === 'desligada' || (window.Superficie375 && Superficie375.cfg().modo !== 'padrao')) return false;
    return c.modo === 'ligada' || porSoftware(eng);
  }
  function ativa(eng) {
    eng = eng || (window.View3D && View3D._engine); const c = cfg(); if (!eng || c.modo === 'desligada' || eng.mode === 'wireframe') return false;
    if (window.Superficie375 && Superficie375.cfg().modo !== 'padrao') return false;   /* a pessoa escolheu outro jeito de juntar as superfícies */
    { const CC = window.CompiladorCena354, s = CC && CC.estado && CC.estado(); if (s && !s.modoCel) return false; }   /* cenário compilado do jeito com placa de vídeo: as malhas já são dele, juntar outra vez desenharia tudo em dobro */
    const R = eng.renderer; if (!R || !R.capabilities || !R.capabilities.isWebGL2) return false;
    return c.modo === 'ligada' || porSoftware(eng);
  }

  /* ───────── texturas em camadas ───────── */
  const cvs = {}; function tela(n) { let c = cvs[n]; if (!c) { c = document.createElement('canvas'); c.width = c.height = n; c.g = c.getContext('2d', { willReadFrequently: true }); cvs[n] = c; } return c; }
  function novaPilha(lado, cap, max) {
    const t = new T.DataArrayTexture(null, lado, lado, cap); t.version = 0; t.generateMipmaps = false; t.userData = { compartilhado: true, odCompartilhado: true };
    const P = { lado, cap, max, n: 0, t, mapa: new Map(), pend: [], gl: null, niveis: Math.log2(lado) + 1 }; criarGL(P); return P;
  }
  function criarGL(P) {
    const R = S.R, gl = R.getContext(), pr = R.properties.get(P.t), velha = pr.__webglTexture, capV = P.capGL || 0; const nt = gl.createTexture(); R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D_ARRAY, nt);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, P.niveis, gl.RGBA8, P.lado, P.lado, P.cap);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    if (velha && capV) {   /* cresceu: copia as camadas que já existem, de textura para textura */
      const fb = gl.createFramebuffer(), ant = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      for (let i = 0; i < P.n; i++) for (let n = 0; n < P.niveis; n++) { const l = P.lado >> n; gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, velha, n, i); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, n, 0, 0, i, 0, 0, l, l); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, ant); gl.deleteFramebuffer(fb); gl.deleteTexture(velha);
    }
    pr.__webglTexture = nt; pr.__webglInit = true; pr.__version = 0; P.capGL = P.cap; P.gl = nt;
  }
  function enviar(P, i, px) {   /* px: Uint8ClampedArray lado² × 4, linha 0 = v 0 */
    const gl = S.R.getContext(), st = S.R.state; st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D_ARRAY, P.gl);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    let a = new Uint8Array(px.buffer, px.byteOffset, px.length), l = P.lado;
    for (let n = 0; n < P.niveis; n++) {
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, n, 0, 0, i, l, l, 1, gl.RGBA, gl.UNSIGNED_BYTE, a); if (l === 1) break;
      const m = l >> 1, b = new Uint8Array(m * m * 4), L4 = l * 4;
      for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const s = y * 2 * L4 + x * 8, d = (y * m + x) * 4; b[d] = (a[s] + a[s + 4] + a[s + L4] + a[s + L4 + 4] + 2) >> 2; b[d + 1] = (a[s + 1] + a[s + 5] + a[s + L4 + 1] + a[s + L4 + 5] + 2) >> 2; b[d + 2] = (a[s + 2] + a[s + 6] + a[s + L4 + 2] + a[s + L4 + 6] + 2) >> 2; b[d + 3] = (a[s + 3] + a[s + 7] + a[s + L4 + 3] + a[s + L4 + 7] + 2) >> 2; }
      a = b; l = m;
    }
  }
  const imgDe = (t) => { const im = t && (t.image || (t.source && t.source.data)); return im && (im.width || im.naturalWidth || im.videoWidth) ? im : null; };
  const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  /** pixels da camada: imagem redimensionada (linha 0 = v 0), com a tinta/tom aplicados se houver */
  function pixels(im, lado, vira, tinta, extra, ku, kv) {
    const c = tela(lado), g = c.g, lw = lado / (ku || 1), lh = lado / (kv || 1), por = (f) => { for (let y = 0; y < lado; y += lh) for (let x = 0; x < lado; x += lw) g.drawImage(f, x, y, lw, lh); }; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, lado, lado); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (vira) { g.translate(0, lado); g.scale(1, -1); }
    if (im.data && im.width && !(im instanceof HTMLElement)) { let k = im._cv378; if (!k) { k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const d = im.data, nc = Math.round(d.length / (im.width * im.height)), I = new ImageData(im.width, im.height), f = d instanceof Float32Array ? 255 : 1; for (let i = 0, n = im.width * im.height; i < n; i++) { I.data[i * 4] = d[i * nc] * f; I.data[i * 4 + 1] = (nc > 1 ? d[i * nc + 1] : d[i * nc]) * f; I.data[i * 4 + 2] = (nc > 2 ? d[i * nc + 2] : d[i * nc]) * f; I.data[i * 4 + 3] = nc > 3 ? d[i * nc + 3] * f : 255; } k.getContext('2d').putImageData(I, 0, 0); try { im._cv378 = k; } catch (e) { /* ignora */ } } por(k); }
    else por(im);
    if (extra) { try { extra(g, lado); } catch (e) { /* ignora */ } }
    g.restore(); const I = g.getImageData(0, 0, lado, lado), d = I.data;
    if (tinta) pintar(d, tinta);
    return d;
  }
  /* a mesma conta do shader de js/texturas-360.js (tinta com cobertura, mantendo o claro/escuro da textura; tom; ação do tempo na média) */
  function pintar(d, c) {
    let soma = 0, n = 0; for (let i = 0; i < d.length; i += 64) { soma += (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; n++; }
    const lum = Math.max(0.05, soma / Math.max(1, n)), t = c.tinta, a = t ? t[3] : 0, tom = c.tom * (1 - 0.2 * c.tempo);
    for (let i = 0; i < d.length; i += 4) {
      let r = LIN[d[i]], g = LIN[d[i + 1]], b = LIN[d[i + 2]]; const l = 0.299 * r + 0.587 * g + 0.114 * b, q = Math.min(1.25, 0.78 + 0.22 * l / lum);
      if (a) { r += (t[0] * q - r) * a; g += (t[1] * q - g) * a; b += (t[2] * q - b) * a; }
      d[i] = 255 * srgb(Math.min(1, r * tom)); d[i + 1] = 255 * srgb(Math.min(1, g * tom)); d[i + 2] = 255 * srgb(Math.min(1, b * tom));
    }
  }
  const idImg = new WeakMap(); let nImg = 0; const chaveObj = (o) => { let k = idImg.get(o); if (!k) { k = ++nImg; idImg.set(o, k); } return k; };
  /** número da camada desta textura na pilha P (−1 = não coube) */
  const viraDe = (t) => t.flipY !== false && !(t.isDataTexture && t.flipY !== true);
  const chCam = (t, tinta, chX) => { const im = imgDe(t); return (im ? 'i' + chaveObj(im) : 't' + t.uuid) + (viraDe(t) ? 'v' : '') + (tinta ? tinta.ch : '') + (chX || ''); };
  /** há lugar na pilha para a textura desta superfície? (cheia → a peça fica com o material próprio; antes ela entrava sem textura, branca) */
  function cabeNaPilha(q, novas) { const x = q.x || (q.x = superficie(q)); if (!x.mp) return true; const ch = chCam(x.mp, x.tinta, x.chX); if (S.A.mapa.has(ch) || S.D.mapa.has(ch) || novas.has(ch)) return true; if (S.A.n + novas.size >= S.A.max - 1) return false; novas.add(ch); return true; }
  /**
   * Imagem comprida (letreiro 8:1, faixa, régua): a camada é quadrada e, esticada nela, o tamanho do pixel na tela era decidido pela direção curta — a poucos
   * metros o texto do letreiro virava um borrão. Ela entra k vezes, uma ao lado da outra (k = a potência de 2 mais perto da proporção), e o uv é dividido por
   * k: a proporção fica certa e a repetição continua sem emenda.
   */
  function copias(im) { const w = im && (im.naturalWidth || im.videoWidth || im.width), h = im && (im.naturalHeight || im.videoHeight || im.height); if (!w || !h) return [1, 1]; const r = Math.log2(w / h); if (Math.abs(r) < 1.5) return [1, 1]; const k = 1 << Math.min(4, Math.round(Math.abs(r))); return r > 0 ? [1, k] : [k, 1]; }
  const verDe = (t) => t.version - (t._filtros379 || 0);   /* [379ª] trocar o filtro não é desenho novo (js/ritmo-375.js) */
  function camada(P, t, tinta, extra, chX) {
    const im = imgDe(t), vira = viraDe(t), ch = chCam(t, tinta, chX);
    let e = P.mapa.get(ch); if (e) { if (e.t !== t && verDe(t) > verDe(e.t)) e.t = t; return e.i; }
    if (P.n >= P.max) return -1; if (P.n >= P.cap) { P.cap = Math.min(P.max, P.cap * 2); criarGL(P); }
    const kk = extra ? [1, 1] : copias(im); e = { i: P.n++, t, vira, tinta, extra, v: -1, im: null, ku: kk[0], kv: kk[1] }; P.mapa.set(ch, e); if (!subir(P, e)) { const b = new Uint8ClampedArray(P.lado * P.lado * 4).fill(255); enviar(P, e.i, b); P.pend.push(e); } P.lista = null; return e.i;
  }
  function subir(P, e) {
    const im = imgDe(e.t); if (!im || (im.tagName === 'IMG' && !im.complete)) return false;
    try { const d = pixels(im, P.lado, e.vira, e.tinta, e.extra, e.ku, e.kv); e.alfa = 0; let ra = 0; for (let i = 3; i < d.length; i += 16) if (d[i] < 245) { ra++; } e.alfa = ra / (d.length / 16); enviar(P, e.i, d); e.v = verDe(e.t); e.im = im; if (window.TexturasSoltas379) TexturasSoltas379.anotar(im); /* [379ª] a camada tem a cópia dela: o desenho original pode ser compactado */ return true; } catch (er) { est.erroTex = String(er && er.message || er); e.v = verDe(e.t); e.im = im; return true; }
  }
  const infoCamada = (P, i) => { if (!P.lista) { P.lista = []; P.mapa.forEach((e) => { P.lista[e.i] = e; }); } return P.lista[i]; };
  /** imagens que terminaram de carregar e canvas redesenhados (relógio, cartaz trocado…): sobem de novo, poucas por quadro */
  function vigiarTexturas() {
    [S.A, S.D].forEach((P) => {
      if (P.pend.length) P.pend = P.pend.filter((e) => !subir(P, e)); if (!P.n) return; let feitas = 0;
      for (let k = 0; k < 6 && feitas < 1; k++) { P.k = ((P.k || 0) + 1) % P.n; const e = infoCamada(P, P.k); if (e && e.v >= 0 && (verDe(e.t) !== e.v || imgDe(e.t) !== e.im) && performance.now() - (e.tS || 0) > 1500) { e.tS = performance.now(); if (subir(P, e)) feitas++; } }
    });
  }

  /* ───────── o material ───────── */
  const GL_PT = 'uniform highp sampler2D uPartes; attribute float aParte; mat4 daParte() { int i = int(aParte + 0.5); ivec2 q = ivec2((i & 255) << 2, i >> 8); return mat4(texelFetch(uPartes, q, 0), texelFetch(uPartes, q + ivec2(1, 0), 0), texelFetch(uPartes, q + ivec2(2, 0), 0), texelFetch(uPartes, q + ivec2(3, 0), 0)); }';   /* matriz da parte (ver "o que se mexe") */
  const VERT = [
    '#ifdef PARTES', GL_PT, '#endif',
    'attribute vec4 aNor; attribute vec4 aCor; attribute vec4 aExt;',
    'uniform float uPix; uniform vec4 uNev; uniform vec3 uCeuM; uniform vec3 uZenM; uniform vec3 uChaoM; varying vec3 vUvc; varying float vProf;',
    '#include <common>', '#include <lights_pars_begin>',
    '#ifdef SOMBRA_C', '#include <shadowmap_pars_vertex>', 'varying vec3 vInd; varying vec3 vDir;', '#ifdef DOIS_LADOS', 'varying vec3 vIndT; varying vec3 vDirT;', '#endif',
    '#else', 'varying vec3 vLuz;', '#ifdef DOIS_LADOS', 'varying vec3 vLuzT;', '#endif', '#endif',
    '#ifdef MISTURA', 'varying float vOpa;', '#endif',
    '#if NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0', 'varying vec3 vPosV; varying vec3 vNorV; varying vec3 vAlb;', '#endif',
    'vec3 paraLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }',
    'vec3 paraTela2(vec3 c) { c = max(c, vec3(0.0)); vec3 s = mix(c * 12.92, 1.055 * pow(c, vec3(0.41666)) - 0.055, step(vec3(0.0031308), c)); return s * s; }',   /* cor de tela ao quadrado: o pixel só tira a raiz */
    'vec3 indireta(vec3 n) { vec3 i = ambientLightColor;', '#if NUM_HEMI_LIGHTS > 0', 'for (int k = 0; k < NUM_HEMI_LIGHTS; k++) i += getHemisphereLightIrradiance(hemisphereLights[k], n);', '#endif', 'return i * RECIPROCAL_PI; }',
    'vec3 direta(vec3 n) { vec3 d = vec3(0.0);', '#if NUM_DIR_LIGHTS > 0', 'for (int k = 0; k < NUM_DIR_LIGHTS; k++) d += max(dot(n, directionalLights[k].direction), 0.0) * directionalLights[k].color;', '#endif', 'return d * RECIPROCAL_PI; }',
    /* metal (esquadria de alumínio, eletrocalha, inox): o material próprio dele só mostra o reflexo do céu e do chão (mapa de ambiente de
       js/core/MaterialLibrary.js); sem isto a esquadria saía com a cor da parede. É o mesmo degradê, calculado na direção refletida de cada canto. */
    'vec3 reflexo(vec3 v, vec3 n) { float y = dot(reflect(normalize(v), n), (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); return 1.2 * (y > 0.0 ? mix(uCeuM, uZenM, pow(y, 0.6)) : mix(uCeuM, uChaoM, pow(-y, 0.35))); }',
    'void main() {',
    '#ifdef USE_INSTANCING', 'vec4 pm = instanceMatrix * vec4(position, 1.0); vec3 nm = mat3(instanceMatrix) * aNor.xyz;', '#elif defined(PARTES)', 'mat4 MP = daParte(); vec4 pm = MP * vec4(position, 1.0); vec3 nm = mat3(MP) * aNor.xyz;', '#else', 'vec4 pm = vec4(position, 1.0); vec3 nm = aNor.xyz;', '#endif',
    'vec3 n = normalize(normalMatrix * nm); vec4 mv = modelViewMatrix * pm;',
    'vec3 alb = paraLin(aCor.rgb);', '#ifdef USE_INSTANCING_COLOR', 'alb *= instanceColor;', '#endif',
    'float bp = aExt.y;',
    'vec3 ind = indireta(n), dir = direta(n);',
    '#ifndef MISTURA', 'float me = 1.0 - aCor.a; if (me > 0.01) { ind = mix(ind, reflexo(mv.xyz, n), me); dir *= 1.0 - me; }', '#endif',
    '#ifdef SOMBRA_C', 'vInd = paraTela2(alb * mix(ind, vec3(1.0), bp)); vDir = paraTela2(alb * mix(ind + dir, vec3(1.0), bp));',
    '#ifdef DOIS_LADOS', '{ vec3 i2 = indireta(-n), d2 = direta(-n); vIndT = paraTela2(alb * mix(i2, vec3(1.0), bp)); vDirT = paraTela2(alb * mix(i2 + d2, vec3(1.0), bp)); }', '#endif',
    '{ vec3 transformedNormal = n; vec4 worldPosition = modelMatrix * pm;', '#include <shadowmap_vertex>', '}',
    '#else', 'vLuz = paraTela2(alb * mix(ind + dir, vec3(1.0), bp));', '#ifdef DOIS_LADOS', 'vLuzT = paraTela2(alb * mix(indireta(-n) + direta(-n), vec3(1.0), bp));', '#endif', '#endif',
    '#ifdef MISTURA', 'vOpa = aCor.a;', '#endif',
    '#if NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0', 'vPosV = mv.xyz; vNorV = n; vAlb = alb * (1.0 - bp);', '#endif',
    'vUvc = vec3(uv, floor(aExt.x * 255.0 + 0.5));',
    'float pd = -mv.z; vProf = aExt.w > 0.5 ? 0.0 : (uNev.x < 1.5 ? pd * uNev.y : (pd - uNev.y) / max(0.001, uNev.z - uNev.y));',
    /* polygonOffset: aproxima do olho sem mudar o lugar na tela. Como o de verdade, cresce com a inclinação (a profundidade que um pixel cobre naquela
       face): sem essa parte, o piso xadrez da lavanderia, 8 mm abaixo da laje, sumia debaixo dela */
    'if (aExt.z > 0.002) { float cs = max(abs(dot(n, normalize(mv.xyz))), 0.05); mv.xyz *= 1.0 - min(0.025, aExt.z * 255.0 * (0.0002 + uPix * sqrt(1.0 - cs * cs) / cs)); }',
    'gl_Position = projectionMatrix * mv; }'].join('\n');
  const FRAG = [
    'precision mediump sampler2DArray; uniform sampler2DArray uTex; uniform vec3 uCorNev; uniform vec4 uNev; uniform float uLinear; uniform float uLig;',
    'varying vec3 vUvc; varying float vProf;',
    '#include <common>', '#include <packing>', '#include <lights_pars_begin>',
    '#ifdef SOMBRA_C', '#include <shadowmap_pars_fragment>', 'varying vec3 vInd; varying vec3 vDir;', '#ifdef DOIS_LADOS', 'varying vec3 vIndT; varying vec3 vDirT;', '#endif',
    '#else', 'varying vec3 vLuz;', '#ifdef DOIS_LADOS', 'varying vec3 vLuzT;', '#endif', '#endif',
    '#ifdef MISTURA', 'varying float vOpa;', '#endif',
    '#if NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0', 'varying vec3 vPosV; varying vec3 vNorV; varying vec3 vAlb;', '#endif',
    'void main() {',
    'vec4 t = texture(uTex, vUvc);',
    '#ifdef RECORTE', 'if (t.a < 0.45) discard;', '#endif',
    '#ifdef SOMBRA_C', 'float s = 1.0;', '#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0', 'if (receiveShadow) s = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);', '#endif',
    '#ifdef DOIS_LADOS', 'vec3 L = gl_FrontFacing ? mix(vInd, vDir, s) : mix(vIndT, vDirT, s);', '#else', 'vec3 L = mix(vInd, vDir, s);', '#endif',
    '#else', '#ifdef DOIS_LADOS', 'vec3 L = gl_FrontFacing ? vLuz : vLuzT;', '#else', 'vec3 L = vLuz;', '#endif', '#endif',
    'vec3 c = t.rgb * t.rgb * L;',
    '#if NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0', 'if (uLig > 0.5) { vec3 nn = normalize(vNorV); if (!gl_FrontFacing) nn = -nn; vec3 lp = vec3(0.0); IncidentLight il;',
    '#if NUM_POINT_LIGHTS > 0', 'for (int k = 0; k < NUM_POINT_LIGHTS; k++) { getPointLightInfo(pointLights[k], vPosV, il); if (il.visible) lp += max(dot(nn, il.direction), 0.0) * il.color; }', '#endif',
    '#if NUM_SPOT_LIGHTS > 0', 'for (int k = 0; k < NUM_SPOT_LIGHTS; k++) { getSpotLightInfo(spotLights[k], vPosV, il); if (il.visible) lp += max(dot(nn, il.direction), 0.0) * il.color; }', '#endif',
    'if (lp.r + lp.g + lp.b > 0.0005) { vec3 lin = pow(c, vec3(1.1)) + t.rgb * t.rgb * vAlb * lp * RECIPROCAL_PI; c = pow(lin, vec3(0.90909)); } }', '#endif',
    'float f = uNev.x < 0.5 ? 0.0 : (uNev.x < 1.5 ? 1.0 - exp(-vProf * vProf) : smoothstep(0.0, 1.0, vProf));',
    /* neblina misturada na cor de TELA quando se desenha direto no canvas, como o three.js faz (fog_fragment vem depois da conversão de cor); na conta
       linear ela clareava demais o que é escuro: a 20 m uma porta preta já saía cinza */
    'vec3 o; if (uLinear > 0.5) o = pow(mix(c, uCorNev, f), vec3(1.1)); else o = mix(sqrt(c), sqrt(uCorNev), f);',
    '#ifdef MISTURA', 'gl_FragColor = vec4(o, vOpa * t.a);', '#else', 'gl_FragColor = vec4(o, 1.0);', '#endif', '}'].join('\n');
  const TIPOS = { f: { lado: 0, def: {} }, d: { lado: 2, def: { DOIS_LADOS: '' } }, a: { lado: 2, def: { DOIS_LADOS: '', RECORTE: '' } }, v: { lado: 2, def: { DOIS_LADOS: '', MISTURA: '' }, mistura: true } };
  function material(tipo, pilha, pt) {
    const ch = tipo + pilha + (pt ? 'P' : ''); let m = S.mats.get(ch); if (m) return m; const q = TIPOS[tipo], P = S[pilha];
    const u = T.UniformsUtils.merge([T.UniformsLib.lights, { uPix: { value: 0.005 }, uNev: { value: new T.Vector4(0, 0, 0, 0) }, uCorNev: { value: new T.Vector3(1, 1, 1) }, uCeuM: { value: new T.Vector3() }, uZenM: { value: new T.Vector3() }, uChaoM: { value: new T.Vector3() }, uLinear: { value: 0 }, uLig: { value: 0 } }]); u.uTex = { value: P.t }; if (pt) u.uPartes = { value: PT.tx };
    m = new T.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, lights: true, fog: false, side: q.lado, defines: Object.assign({}, q.def, S.sombra ? { SOMBRA_C: '' } : {}, pt ? { PARTES: '' } : {}) });
    if (q.mistura) { m.transparent = true; m.depthWrite = false; } m.name = 'celula378-' + ch; m.userData = { compartilhado: true, odCompartilhado: true, semShader293: true, celula378: true }; m.toneMapped = false; S.mats.set(ch, m); return m;
  }
  /* LUZ PONTUAL SÓ ONDE CHEGA. Medido: a cena tem sempre 6 luzes pontuais (o "pool" de js/residencia-chunks.js, para o número não mudar e nenhum shader
   * recompilar), quase sempre apagadas — e cada PIXEL calculava distância, queda e brilho das 6: metade do custo das células (29 → 14 ms por quadro).
   * Agora a malha pergunta antes se alguma luz acesa a alcança (uLig) e, no pixel, a conta para na distância (ver luzesBaratas). */
  function alcanca(u, geo, cam) {
    const P = u.pointLights && u.pointLights.value, Q = u.spotLights && u.spotLights.value; if (!(P && P.length) && !(Q && Q.length)) return 0; const s = geo.boundingSphere; if (!s) return 1;
    const e = cam.matrixWorldInverse.elements, c = s.center, x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13], z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14];
    for (let k = 0; k < 2; k++) { const L = k ? Q : P; if (L) for (let i = 0; i < L.length; i++) { const l = L[i]; if (!l || !l.color || l.color.r + l.color.g + l.color.b <= 0) continue; const dx = x - l.position.x, dy = y - l.position.y, dz = z - l.position.z, d2 = dx * dx + dy * dy + dz * dz, r = s.radius, R = (l.distance > 0 ? l.distance : 1e6) + r; if (d2 >= R * R) continue; if (!k) return 1; const D = l.direction, a = -(dx * D.x + dy * D.y + dz * D.z), cs = l.coneCos; if (cs * Math.sqrt(Math.max(0, d2 - a * a)) - Math.sqrt(Math.max(0, 1 - cs * cs)) * a > r) continue; return 1; } } return 0;   /* foco: também o cone */
  }
  const antesDeDesenhar = function (R, cena, cam, geo, mat) { const u = mat.uniforms; if (!u || !u.uLinear) return; const v = R.getRenderTarget() ? 1 : 0, l = alcanca(u, geo, cam); if (u.uLinear.value !== v || u.uLig.value !== l) { u.uLinear.value = v; u.uLig.value = l; mat.uniformsNeedUpdate = true; } };
  /** os shaders do próprio three.js (Standard, Lambert, Phong): luz pontual ou de foco que não chega ao pixel não paga a conta do brilho. O resultado é
   *  idêntico — a queda da luz é zero a partir do alcance dela —, só não se calcula o que daria zero. */
  function luzesBaratas(T0) {
    const C = T0 && T0.ShaderChunk; if (!C || C.__luz378) return; C.__luz378 = true;
    const a = 'vec3 lVector = pointLight.position - geometryPosition;\n\t\tlight.direction = normalize( lVector );\n\t\tfloat lightDistance = length( lVector );\n\t\tlight.color = pointLight.color;\n\t\tlight.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );\n\t\tlight.visible = ( light.color != vec3( 0.0 ) );';
    const b = 'vec3 lVector = pointLight.position - geometryPosition;\n\t\tfloat d2 = dot( lVector, lVector );\n\t\tlight.direction = vec3( 0.0, 0.0, 1.0 ); light.color = vec3( 0.0 ); light.visible = false;\n\t\tif ( pointLight.color.r + pointLight.color.g + pointLight.color.b > 0.0 && ( pointLight.distance <= 0.0 || pointLight.decay <= 0.0 || d2 < pointLight.distance * pointLight.distance ) ) {\n\t\t\tfloat lightDistance = sqrt( d2 );\n\t\t\tlight.direction = lVector / max( lightDistance, 0.00001 );\n\t\t\tlight.color = pointLight.color * getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );\n\t\t\tlight.visible = ( light.color != vec3( 0.0 ) );\n\t\t}';
    est.luzes = 'inalterado'; if (C.lights_pars_begin.indexOf(a) >= 0) { C.lights_pars_begin = C.lights_pars_begin.replace(a, b); est.luzes = 'distância'; }
    const s = C.lights_fragment_begin, i = s.indexOf('PointLight pointLight;'), j = s.indexOf('DirectionalLight directionalLight;'); if (i >= 0 && j > i) { C.lights_fragment_begin = s.slice(0, i) + s.slice(i, j).split('RE_Direct( directLight,').join('if ( directLight.visible ) RE_Direct( directLight,') + s.slice(j); est.luzes += ' + brilho'; }
  }

  function preparar(eng) {
    T = eng.THREE || window.THREE; if (S && S.R === eng.renderer) return S; soltar();
    const R = eng.renderer, c = cfg(); S = { R, eng, mats: new Map(), malhas: new Set(), sombra: false }; S.sombra = querSombra(eng);
    S.A = novaPilha(c.lado, 32, c.lado > 256 ? 128 : 288); S.D = novaPilha(512, 8, 64);
    const br = new Uint8ClampedArray(c.lado * c.lado * 4).fill(255); enviar(S.A, 0, br); S.A.n = 1; S.A.mapa.set('branca', { i: 0, t: { version: 0 }, v: -1 }); const bd = new Uint8ClampedArray(512 * 512 * 4).fill(255); enviar(S.D, 0, bd); S.D.n = 1; S.D.mapa.set('branca', { i: 0, t: { version: 0 }, v: -1 });
    if (!R.domElement.__cu378) { R.domElement.__cu378 = true; R.domElement.addEventListener('webglcontextrestored', () => { soltar(); try { Assador.refazerTudo(); } catch (e) { /* ignora */ } }); }
    return S;
  }
  function soltar() { if (!S) return; largarPartes(); if (PT.tx) { PT.tx.dispose(); PT.tx = null; PT.cap = 0; } if (S.profP) S.profP.dispose(); try { const gl = S.R.getContext(); [S.A, S.D].forEach((P) => { if (P && P.gl) gl.deleteTexture(P.gl); }); S.mats.forEach((m) => m.dispose()); } catch (e) { /* ignora */ } S = null; soft = null; }
  const querSombra = (eng) => { const c = cfg(); if (c.sombra === false) return false; const R = eng.renderer; return !!(R.shadowMap && R.shadowMap.enabled && C0().sombras3D !== 'desligadas'); };

  /* ───────── que tipo de superfície é esta? (null = fica no material próprio) ───────── */
  const SEM = Function.prototype.toString.call(function () {}); let obPad = null;
  function remendo(m) {   /* '' = shader comum; 'piso' = laterais/embaixo próprias; 'tinta'; outro texto = motivo para ficar de fora */
    if (!T) T = window.THREE || View3D._engine.THREE;   /* num mapa sem paredes, a primeira pergunta (cabe) vem antes de estado(): dava erro e nenhuma célula era montada */
    const u = m.userData || {}; if (!obPad) obPad = T.Material.prototype.onBeforeCompile; let f = m.onBeforeCompile; if (f && f !== obPad && u.pom316 && window.Monumentos316 && Monumentos316.antesDoPom) f = Monumentos316.antesDoPom.get(m) || obPad;   /* o relevo por paralaxe não entra (é o que mais pesa por software) */
    if (!f || f === obPad || f.toString().length < 40) return u.inj281 ? 'piso' : ''; if (u.t360) return 'tinta'; if (u.inj281) return 'piso'; if (u.perto367 || u.plano378) return ''; if (u.piso263) return granilite(m) ? 'granilite' : 'piso263'; return 'shader';
  }
  function granilite(m) { const PR = window.PisosReferencia; try { const x = PR && PR.texturas && PR.texturas(T, m.userData.piso263); return x && x.graos ? x : null; } catch (e) { return null; } }
  function classe(m) {
    if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial || m.isMeshToonMaterial)) return { fora: 'tipo ' + m.type };
    if (m.alphaMap || m.wireframe || m.depthTest === false || m.colorWrite === false || m.stencilWrite || (m.blending != null && m.blending !== 1) || (m.clippingPlanes && m.clippingPlanes.length) || m.alphaHash) return { fora: 'mistura/recorte próprio' };
    const mp = m.map; if (mp && (mp.isVideoTexture || mp.isRenderTargetTexture || mp.isCompressedTexture || mp.channel)) return { fora: 'textura viva' };
    let r = remendo(m); if (r === 'shader' && !mp) r = '';   /* sem textura o assado já ignorava o remendo (a cor vai por vértice) */
    if (r && r !== 'piso' && r !== 'tinta' && r !== 'granilite') return { fora: r };
    const op = m.transmission > 0.05 ? Math.min(m.opacity, 1 - 0.75 * m.transmission) : (m.transparent ? m.opacity : 1); let tipo = m.side === 2 ? 'd' : 'f';
    if (m.alphaTest > 0 && mp) tipo = 'a'; else if ((m.transparent || m.transmission > 0.05) && (op < 0.985 || mp)) tipo = 'v';
    return { tipo, op, r, mp, k: m };
  }
  /** tinta/tom/tempo do material (userData.chaveAssador = 't360:' + JSON) */
  function tintaDe(m) {
    const s = String(m.userData && m.userData.chaveAssador || ''); if (s.indexOf('t360:') !== 0) return null; let n = 0, f = 5; for (; f < s.length; f++) { if (s[f] === '[') n++; else if (s[f] === ']' && --n === 0) { f++; break; } }
    try { const j = JSON.parse(s.slice(5, f)), c = j[0] ? new T.Color(j[0][0] || '#ffffff') : null; return { tinta: c ? [c.r, c.g, c.b, Math.max(0, Math.min(100, +j[0][1] || 0)) / 100] : null, tom: 1 + Math.max(-80, Math.min(80, +j[1] || 0)) / 100, tempo: Math.max(0, Math.min(100, +j[2] || 0)) / 100, ch: s.slice(5, f) }; } catch (e) { return null; }
  }

  /* ───────── simplificação por peça (com cache por modelo) ───────── */
  const ERRO = [0, 0.01, 0.028, 0.08, 0.24], NN = ERRO.length, FINO = 0.5;   /* FINO: barra com menos que isto × o erro do nível some (com 0,75 os caixilhos de 5 cm das janelas sumiam a partir de 12 m) */
  const LOD = new Map(); let MS = null, msP = null;
  function meshopt() { const M = window.MeshoptSimplifier; if (M && !msP) msP = M.ready.then(() => { MS = M; }).catch(() => { /* sem wasm: só o nível cheio */ }); }
  meshopt();
  const VAZIO = new Uint32Array(0);
  /** vértices no mesmo ponto (um por normal/uv), da mesma cor: primeiro da lista + próximo */
  function gemeos(pos, nv, cor) { const M = new Map(), prim = new Int32Array(nv), prox = new Int32Array(nv).fill(-1); for (let i = 0; i < nv; i++) { const k = Math.round(pos[i * 3] * 2e4) + ',' + Math.round(pos[i * 3 + 1] * 2e4) + ',' + Math.round(pos[i * 3 + 2] * 2e4) + (cor ? '|' + cor[i] : ''), q = M.get(k); if (q == null) { M.set(k, i); prim[i] = i; } else { prim[i] = q; prox[i] = prox[q]; prox[q] = i; } } return { prim, prox, cor }; }
  /** depois de juntar faces, cada canto usa o vértice gêmeo cuja normal mais combina com a face (senão a parede simplificada pega a luz da face vizinha).
   *  Sem gêmeo que sirva, vale o vértice mais próximo que combine, a menos de 1,5 × o erro do nível: numa telha de 6 mm a face de baixo passava a usar a
   *  crista de cima, e numa porta fina a frente usava os cantos de trás — o telhado e as paredes compridas ficavam manchados, um tom por célula. */
  function normais(g, v0, nv, pos, ix, G, e) {
    const N = g.attributes.normal; if (!N) return; let gr = null; const ce = Math.max(0.004, (e || 0) * 1.5), hc = (x, y, z) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
    for (let t = 0; t + 2 < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (let k = 0; k < 3; k++) { const i = ix[t + k]; let m = i, md = nx * N.getX(v0 + i) + ny * N.getY(v0 + i) + nz * N.getZ(v0 + i); for (let q = G.prim[i]; q >= 0; q = G.prox[q]) { const d = nx * N.getX(v0 + q) + ny * N.getY(v0 + q) + nz * N.getZ(v0 + q); if (d > md + 1e-9) { md = d; m = q; } }
        const l = e ? Math.sqrt(nx * nx + ny * ny + nz * nz) : 0;
        if (l > 1e-12 && md < 0.93 * l) {   /* canto arredondado (normal a 45°) numa face plana grande também mancha: procura o vértice da própria face */
          if (!gr) { gr = new Map(); for (let j = 0; j < nv; j++) { const q = hc(Math.floor(pos[j * 3] / ce), Math.floor(pos[j * 3 + 1] / ce), Math.floor(pos[j * 3 + 2] / ce)), w = gr.get(q); if (w) w.push(j); else gr.set(q, [j]); } }
          const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2], X = Math.floor(px / ce), Y = Math.floor(py / ce), Z = Math.floor(pz / ce), o1 = ix[t + (k + 1) % 3] * 3, o2 = ix[t + (k + 2) % 3] * 3; let bd = ce * ce, b2 = bd, m2 = -1;
          for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
            const w = gr.get(hc(X + x, Y + y, Z + z)); if (!w) continue;
            for (let r = 0; r < w.length; r++) {
              const j = w[r], a3 = pos[j * 3], b3 = pos[j * 3 + 1], c3 = pos[j * 3 + 2], d2 = (a3 - px) * (a3 - px) + (b3 - py) * (b3 - py) + (c3 - pz) * (c3 - pz); if ((d2 >= bd && d2 >= b2) || (G.cor && G.cor[j] !== G.cor[i])) continue; const dt = nx * N.getX(v0 + j) + ny * N.getY(v0 + j) + nz * N.getZ(v0 + j), bom = dt >= 0.97 * l; if (bom ? d2 >= bd : (dt < 0.75 * l || d2 >= b2)) continue;
              if (Math.abs(a3 - pos[o1]) + Math.abs(b3 - pos[o1 + 1]) + Math.abs(c3 - pos[o1 + 2]) < 1e-5 || Math.abs(a3 - pos[o2]) + Math.abs(b3 - pos[o2 + 1]) + Math.abs(c3 - pos[o2 + 2]) < 1e-5) continue; if (bom) { bd = d2; m = j; } else { b2 = d2; m2 = j; }
            }
          }
          if (bd >= ce * ce && m2 >= 0 && md < 0.6 * l) m = m2;
        }
        ix[t + k] = m; }
    }
  }
  /** área de frente para cada um dos 6 lados: a casca fina que perde a face de fora (e mostra o miolo) perde área — essa simplificação é recusada */
  function areas(pos, ix) { const A = [0, 0, 0, 0, 0, 0]; for (let t = 0; t + 2 < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (let k = 0; k < 3; k++) if (n[k] > 0) A[k] += n[k]; else A[k + 3] -= n[k]; } return A; }
  const perdeu = (A, B, e, f) => { const mx = Math.max(...A); for (let k = 0; k < 6; k++) if (A[k] > mx * 0.12 && A[k] > 8 * e * e && B[k] < A[k] * (f || 0.62)) return true; return false; };
  /** pedaços soltos (sem vértice em comum) de um conjunto de triângulos: [{ ix, d (medidas da caixa, da maior para a menor), c (caixa) }] */
  function pedacos(pos, base) {
    const nt = base.length / 3, M = new Map(), pai = new Int32Array(nt), vt = new Int32Array(base.length); for (let i = 0; i < nt; i++) pai[i] = i; const raiz = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
    for (let i = 0; i < base.length; i++) { const o = base[i] * 3, k = (Math.imul(Math.round(pos[o] * 5e3), 73856093) ^ Math.imul(Math.round(pos[o + 1] * 5e3), 19349663) ^ Math.imul(Math.round(pos[o + 2] * 5e3), 83492791)) >>> 0, t = (i / 3) | 0, q = M.get(k); if (q == null) M.set(k, t); else { const a = raiz(q), b = raiz(t); if (a !== b) pai[b] = a; } }
    void vt; const G = new Map(); for (let t = 0; t < nt; t++) { const r = raiz(t); let q = G.get(r); if (!q) { q = { l: [], c: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] }; G.set(r, q); } for (let k = 0; k < 3; k++) { const v = base[t * 3 + k], o = v * 3, c = q.c; q.l.push(v); for (let m = 0; m < 3; m++) { const x = pos[o + m]; if (x < c[m]) c[m] = x; if (x > c[m + 3]) c[m + 3] = x; } } }
    return [...G.values()].map((q) => ({ ix: q.l, c: q.c, d: [q.c[3] - q.c[0], q.c[4] - q.c[1], q.c[5] - q.c[2]].sort((a, b) => b - a) }));
  }
  /** cada pedaço solto é conferido sozinho: num conjunto grande, o aro fino da porta da lavadora achatava (perdia metade da espessura e aparecia pontilhado)
   *  sem mudar a soma do conjunto. O pedaço que perdeu mais de 28% da superfície, e ainda tem espessura para aparecer, fica com o nível anterior. */
  function medirPedacos(pos, PD, nv) { if (PD.pv) return; const pv = PD.pv = new Int32Array(nv).fill(-1); PD.forEach((q, i) => { for (let k = 0; k < q.ix.length; k++) pv[q.ix[k]] = i; if (q.a === undefined) { const m = medida(pos, q.ix); q.a = m[0]; q.e = m[1]; } }); }
  /** tubo, aro e puxador de 1 a 2 pixels de espessura nesta distância: tirar um terço da grossura deles vira um pontilhado. Ficam com os triângulos do nível anterior. (Os mais finos que isso já não aparecem; os mais grossos aguentam o erro do nível). Devolve [os que simplificam, os que ficam] */
  function separarFinos(pos, PD, cur, e, nv) {
    const ate = e < 0.05 ? 3 * e : 1.5 * e; medirPedacos(pos, PD, nv); let F = null; PD.forEach((q, i) => { if (q.e >= FINO * e && q.e < ate && q.ix.length > 36) (F || (F = new Set())).add(i); }); if (!F) return [cur, null];
    const pv = PD.pv, a = [], b = []; for (let t = 0; t + 2 < cur.length; t += 3) (F.has(pv[cur[t]]) ? b : a).push(cur[t], cur[t + 1], cur[t + 2]); return [new Uint32Array(a), b];
  }
  function porPedaco(pos, PD, cur, r, e, nv) {
    medirPedacos(pos, PD, nv); const pv = PD.pv, A = new Float64Array(PD.length); for (let t = 0; t + 2 < r.length; t += 3) { const p = pv[r[t]]; if (p < 0) continue; const a = r[t] * 3, b = r[t + 1] * 3, c = r[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; A[p] += Math.sqrt(x * x + y * y + z * z); }
    let ruins = null; PD.forEach((q, i) => { if (A[i] < 0.72 * q.a && (q.e <= 0 || q.e > 0.7 * e) && q.a > 4 * e * e) (ruins || (ruins = new Set())).add(i); }); if (!ruins) return r;
    const o = []; for (let t = 0; t + 2 < r.length; t += 3) if (!ruins.has(pv[r[t]])) o.push(r[t], r[t + 1], r[t + 2]); for (let t = 0; t + 2 < cur.length; t += 3) if (ruins.has(pv[cur[t]])) o.push(cur[t], cur[t + 1], cur[t + 2]); return new Uint32Array(o);
  }
  /** superfície e espessura (4 × volume ÷ superfície: o diâmetro de um tubo) de um pedaço */
  function medida(pos, ix) { let s = 0, v = 0; const o = ix[0] * 3, ox = pos[o], oy = pos[o + 1], oz = pos[o + 2]; for (let t = 0; t + 2 < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, px = pos[a] - ox, py = pos[a + 1] - oy, pz = pos[a + 2] - oz, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; s += Math.sqrt(x * x + y * y + z * z); v += px * x + py * y + pz * z; } return [s, s > 0 ? 4 * (Math.abs(v) / 6) / (s / 2) : 0]; }
  /** peça grande feita de muitos pedaços (forro com perfis, grade, telhado): vira partes de 3 m, cada uma com o nível de detalhe da distância dela */
  const PART = new WeakMap();
  function partir(p, v0, nv, esc) {
    const g = p.g, e = p.rel.elements; if (p.c < 720) return null; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (Math.max((bb.max.x - bb.min.x) * esc[0], (bb.max.y - bb.min.y) * esc[1], (bb.max.z - bb.min.z) * esc[2]) < 5) return null;
    let M = PART.get(g); if (!M) { M = new Map(); PART.set(g, M); } const ch = p.s + ',' + p.c + '|' + e.map((x) => x.toFixed(3)).join(','); let R = M.get(ch); if (R !== undefined) return R;
    const P = g.attributes.position, pos = new Float32Array(nv * 3), ix = g.index && g.index.array, base = new Uint32Array(p.c); for (let i = 0; i < nv; i++) { const x = P.getX(v0 + i), y = P.getY(v0 + i), z = P.getZ(v0 + i); pos[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } for (let i = 0; i < p.c; i++) base[i] = (ix ? ix[p.s + i] : p.s + i) - v0;
    const B = new Map(), por = (k, l, trava) => { let q = B.get(k); if (!q) { q = { l: [], trava }; B.set(k, q); } for (let i = 0; i < l.length; i++) q.l.push(l[i]); }, bl = (x, y, z, t) => Math.floor(x / t) + ',' + Math.floor(y / t) + ',' + Math.floor(z / t);
    pedacos(pos, base).forEach((q, i) => { const c = q.c; if (q.d[0] <= 4.5) por(bl((c[0] + c[3]) / 2, (c[1] + c[4]) / 2, (c[2] + c[5]) / 2, BL), q.ix, false); else if (q.ix.length < 1800) por('~' + (q.ix.length > 180 ? i : ''), q.ix, false); else for (let t = 0; t + 2 < q.ix.length; t += 3) { const a = q.ix[t] * 3, b = q.ix[t + 1] * 3, d = q.ix[t + 2] * 3; por('g' + bl((pos[a] + pos[b] + pos[d]) / 3, (pos[a + 1] + pos[b + 1] + pos[d + 1]) / 3, (pos[a + 2] + pos[b + 2] + pos[d + 2]) / 3, 6), [q.ix[t], q.ix[t + 1], q.ix[t + 2]], true); } });
    if (B.size < 2) { M.set(ch, null); return null; }
    R = []; B.forEach((q) => { const mp = new Map(), l = new Uint32Array(q.l.length); q.l.forEach((v, i) => { let n = mp.get(v); if (n == null) { n = mp.size; mp.set(v, n); } l[i] = n; }); const h = new T.BufferGeometry(), vs = [...mp.keys()]; ['position', 'normal', 'uv', 'color'].forEach((nome) => { const a = g.attributes[nome]; if (!a) return; const k = a.itemSize, u = new Float32Array(vs.length * k); for (let i = 0; i < vs.length; i++) for (let j = 0; j < k; j++) u[i * k + j] = j === 0 ? a.getX(v0 + vs[i]) : j === 1 ? a.getY(v0 + vs[i]) : j === 2 ? a.getZ(v0 + vs[i]) : a.getW(v0 + vs[i]); h.setAttribute(nome, new T.BufferAttribute(u, k)); }); h.setIndex(new T.BufferAttribute(l, 1)); h.userData.trava378 = q.trava; R.push(h); });
    M.set(ch, R); est.partidas = (est.partidas || 0) + 1; return R;
  }
  /** níveis de UM conjunto de triângulos da mesma cor; devolve [null, nível 1, …] (null = igual ao anterior) */
  function niveisCor(g, v0, nv, pos, base, cor) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let i = 0; i < base.length; i++) { const o = base[i] * 3, x = pos[o], y = pos[o + 1], z = pos[o + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const d = [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => b - a), L = new Array(NN).fill(null), trava = g.userData && g.userData.trava378 ? ['LockBorder'] : []; let cur = base, pub = base, G2 = null, A0 = null, PD = base.length >= 72 ? pedacos(pos, base) : null;
    for (let n = 1; n < NN; n++) {
      const e = ERRO[n]; if (cur === VAZIO || d[0] < 2.2 * e || d[1] < FINO * e) { L[n] = cur = pub = VAZIO; continue; }
      /* pedaço solto pequeno ou fino demais para aparecer a esta distância (parafuso, arame, perfil do forro): sai — medido um a um, não pela caixa do conjunto */
      if (PD) { const f = PD.filter((q) => q.d[0] >= 2.2 * e && q.d[1] >= FINO * e); if (f.length < PD.length) { if (!f.length) { L[n] = cur = pub = VAZIO; continue; } let t = 0; f.forEach((q) => { t += q.ix.length; }); const u = new Uint32Array(t); let o = 0; f.forEach((q) => { u.set(q.ix, o); o += q.ix.length; }); cur = pub = u; base = u; A0 = null; PD = f; } }
      if (!MS || cur.length <= 36) { L[n] = pub; continue; }
      /* 'Permissive': sem ele, canto de caixa (3 normais no mesmo ponto) fica travado e uma viga em U continua com 28 triângulos até com 20 cm de erro */
      try {
        const sf = PD ? separarFinos(pos, PD, cur, e, nv) : [cur, null], alvo = sf[0], fica = sf[1], com = (q) => { if (!fica) return q; const u = new Uint32Array(q.length + fica.length); u.set(q, 0); u.set(fica, q.length); return u; };
        let r = alvo.length ? com(MS.simplify(alvo, pos, 3, 0, e, ['ErrorAbsolute', 'Prune', 'Permissive'].concat(trava))[0]) : cur; est.simplificadas++; if (!r.length) { if (d[0] > 6 * e && d[1] > 2 * e) { L[n] = pub; continue; } L[n] = cur = pub = VAZIO; continue; }
        if (r.length < cur.length) { if (!A0) A0 = areas(pos, base); if (perdeu(A0, areas(pos, r), e)) { r = com(MS.simplify(alvo, pos, 3, 0, e * 0.4, ['ErrorAbsolute', 'Permissive'].concat(trava))[0]); if (!r.length || perdeu(A0, areas(pos, r), e)) { L[n] = pub; est.recusadas = (est.recusadas || 0) + 1; continue; } } if (PD) r = porPedaco(pos, PD, cur, r, e, nv); cur = new Uint32Array(r); pub = cur.slice(); normais(g, v0, nv, pos, pub, G2 || (G2 = gemeos(pos, nv, cor)), e); }   /* o próximo nível parte da malha costurada (cur), não da que teve cantos trocados */
        L[n] = pub;
      } catch (er) { L[n] = pub; }
    }
    return L;
  }
  /** todos os níveis de uma parte. Modelo com cor por vértice (várias peças de cores diferentes numa malha): cada cor é simplificada sozinha — juntas, o
   *  gabinete preto pegava a cor clara da peça vizinha. Roda aqui ou no trabalhador (outra thread): só depende dos argumentos. */
  function niveisTudo(g, v0, nv, pos, base, cor) {
    let grupos = null; if (cor) { const M = new Map(); for (let t = 0; t < base.length; t += 3) { const k = cor[base[t]]; let q = M.get(k); if (!q) { q = []; M.set(k, q); } q.push(base[t], base[t + 1], base[t + 2]); } if (M.size > 1 && M.size <= 64) grupos = [...M.values()].map((a) => new Uint32Array(a)); }
    if (!grupos) return niveisCor(g, v0, nv, pos, base, cor);
    const Q = grupos.map((b) => { const q = niveisCor(g, v0, nv, pos, b, cor); q.b = b; return q; }), L = new Array(NN).fill(null);
    for (let n = 1; n < NN; n++) { let t = 0; Q.forEach((q) => { t += (q[n] || q.b).length; }); const u = new Uint32Array(t); let o = 0; Q.forEach((q) => { const a = q[n] || q.b; u.set(a, o); o += a.length; }); L[n] = u; }
    return L;
  }
  const chaveNivel = (s, c, esc, hash, vc) => hash + '|' + s + '|' + c + '|' + esc.map((x) => x.toFixed(3)).join(',') + (vc ? 'c' : '');
  function dadosNivel(g, s, c, v0, nv, esc, vc) {
    const P = g.attributes.position, pos = new Float32Array(nv * 3); let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < nv; i++) { const x = P.getX(v0 + i) * esc[0], y = P.getY(v0 + i) * esc[1], z = P.getZ(v0 + i) * esc[2]; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const ix = g.index && g.index.array, base = new Uint32Array(c); for (let i = 0; i < c; i++) base[i] = (ix ? ix[s + i] : s + i) - v0;
    let cor = null; const C = vc && g.attributes.color; if (C) { cor = new Uint16Array(nv); for (let i = 0; i < nv; i++) cor[i] = ((C.getX(v0 + i) * 31) << 10) | ((C.getY(v0 + i) * 31) << 5) | (C.getZ(v0 + i) * 31); }
    return { pos, base, cor, caixa: [x0, y0, z0, x1, y1, z1] };
  }
  /* ───────── a simplificação guardada no navegador ─────────
   * "Deixe como padrão para a otimização" + "tornar fluido (sem travadinhas)": a simplificação depende só da geometria, então a tabela feita numa abertura
   * serve em todas as outras. Com a fila parada há alguns segundos ela vai para o banco do 🏗️ Compilar ('compilador354'; "Esquecer as tabelas" apaga) e
   * volta antes da primeira célula: a segunda abertura do mapa não simplifica nada. Guarda os 6 mapas mais recentes, até 48 MB cada. */
  const TAB = { id: null, ix: null, lendo: 0, novas: 0, usadas: new Set(), salvoEm: 0, mb: 0, gravando: false, ocioso: 0 }, VT = '5:' + FINO + ':' + ERRO.join(','), CHT = (id) => 'niveis378|' + id, KN = NN - 1;
  function banco(modo, fn) { return new Promise((res) => { try { const r = indexedDB.open('compilador354', 1); r.onupgradeneeded = () => r.result.createObjectStore('pvs'); r.onerror = r.onblocked = () => res(null); r.onsuccess = () => { const b = r.result; try { const tx = b.transaction('pvs', modo), q = fn(tx.objectStore('pvs')); tx.oncomplete = () => { b.close(); res(q ? q.result : null); }; tx.onerror = tx.onabort = () => { b.close(); res(null); }; } catch (e) { b.close(); res(null); } }; } catch (e) { res(null); } }); }
  function lerTabela(id) {
    if (!id || TAB.id === id) return; Object.assign(TAB, { id, ix: null, novas: 0, salvoEm: 0, mb: 0, lendo: performance.now() }); TAB.usadas.clear();
    banco('readonly', (s) => s.get(CHT(id))).then((v) => {
      if (TAB.id !== id) return; TAB.lendo = 0; if (!v || v.v !== VT || !v.ch) return; const n = v.ch.length, on = new Uint32Array(n); let a = 0, b = 0;
      for (let i = 0; i < n; i++) { let t = 0; for (let k = 0; k < KN; k++) t += Math.max(0, v.tam[i * KN + k]); if (v.gr[i]) { on[i] = b; b += t; } else { on[i] = a; a += t; } }
      TAB.v = v; TAB.on = on; TAB.ix = new Map(v.ch.map((c, i) => [c, i])); TAB.mb = (v.d16.byteLength + v.d32.byteLength) / 1048576;
    });
  }
  /** níveis de uma parte: da memória ou da tabela guardada (vistas dos dados lidos, sem copiar) */
  function niveisProntos(ch) {
    TAB.usadas.add(ch); let L = LOD.get(ch); if (L) return L; const i = TAB.ix ? TAB.ix.get(ch) : undefined; if (i === undefined) return null; const v = TAB.v, d = v.gr[i] ? v.d32 : v.d16; let o = TAB.on[i]; L = [null];
    for (let k = 0; k < KN; k++) { const t = v.tam[i * KN + k]; if (t === -2) L.push(L[k]); else if (t === -1) L.push(null); else if (t === 0) L.push(VAZIO); else { L.push(d.subarray(o, o + t)); o += t; } }
    L.caixa = Array.from(v.cx.subarray(i * 6, i * 6 + 6)); LOD.set(ch, L); est.doNavegador = (est.doNavegador || 0) + 1; return L;
  }
  async function guardarTabela() {
    const id = TAB.id; if (!id || TAB.gravando || !TAB.usadas.size) return 0; TAB.gravando = true; TAB.novas = 0; TAB.salvoEm = performance.now();
    try {
      let t0 = performance.now(), n16 = 0, n32 = 0; const itens = [], folga = async () => { if (performance.now() - t0 > 7) { await new Promise((r) => setTimeout(r, 12)); t0 = performance.now(); } };
      for (const ch of [...TAB.usadas]) {
        const L = LOD.get(ch) || (TAB.ix && TAB.ix.has(ch) ? niveisProntos(ch) : null); if (!L) continue; let g = 0, t = 0; for (let k = 1; k <= KN; k++) { const a = L[k]; if (!a || a === L[k - 1]) continue; t += a.length; if (!g && !(a instanceof Uint16Array)) for (let i = 0; i < a.length; i++) if (a[i] > 65535) { g = 1; break; } }
        if ((g ? n16 * 2 + (n32 + t) * 4 : (n16 + t) * 2 + n32 * 4) > 48e6) break; if (g) n32 += t; else n16 += t; itens.push([ch, L, g]); await folga();
      }
      if (TAB.id !== id) return 0; const n = itens.length, d16 = new Uint16Array(n16), d32 = new Uint32Array(n32), tam = new Int32Array(n * KN), gr = new Uint8Array(n), cx = new Float32Array(n * 6); let a = 0, b = 0;
      for (let i = 0; i < n; i++) { const [, L, g] = itens[i]; gr[i] = g; cx.set(L.caixa, i * 6); for (let k = 1; k <= KN; k++) { const x = L[k]; let t = x ? x.length : -1; if (x && k > 1 && x === L[k - 1]) t = -2; else if (t > 0) { if (g) { d32.set(x, b); b += t; } else { d16.set(x, a); a += t; } } tam[i * KN + k - 1] = t; } if (!(i & 31)) await folga(); }
      await banco('readwrite', (s) => s.put({ v: VT, em: Date.now(), ch: itens.map((x) => x[0]), tam, gr, cx, d16, d32 }, CHT(id))); TAB.mb = (d16.byteLength + d32.byteLength) / 1048576; est.guardadas = n;
      let M = []; try { M = JSON.parse(localStorage.getItem('celula378.mapas') || '[]'); } catch (e) { M = []; } M = [id].concat(M.filter((x) => x !== id)); const fora = M.splice(6); try { localStorage.setItem('celula378.mapas', JSON.stringify(M)); } catch (e) { /* ignora */ } if (fora.length) await banco('readwrite', (s) => { fora.forEach((x) => s.delete(CHT(x))); return null; });
      return TAB.mb;
    } catch (e) { console.warn('[CelulaUnica378] tabela', e); return 0; } finally { TAB.gravando = false; }
  }
  const parado = () => { const AS = window.Assador; return !PED.size && !(AS && ((AS._fila378 && AS._fila378.size) || AS._ger378)); };
  function vigiarTabela() { const ag = performance.now(); if (!parado()) { TAB.ocioso = ag; return; } if (TAB.novas >= 40 && !TAB.gravando && ag - TAB.ocioso > 8000 && ag - TAB.salvoEm > (TAB.salvoEm ? 90000 : 0)) guardarTabela(); }
  function guardar(ch, L, caixa) { TAB.novas++; TAB.usadas.add(ch); L.caixa = caixa; LOD.set(ch, L); if (LOD.size > 6000) { const k = LOD.keys().next().value; LOD.delete(k); } return L; }
  /** índices (relativos ao 1º vértice da parte) dos níveis 1 em diante; null no lugar = igual ao nível anterior. L.caixa = caixa da parte (já com a escala) */
  function niveisDe(g, s, c, v0, nv, esc, hash, vc) {
    const ch = chaveNivel(s, c, esc, hash, vc); let L = niveisProntos(ch); if (L) { est.reusadas++; return L; } const t0 = performance.now();
    const D = dadosNivel(g, s, c, v0, nv, esc, vc); L = niveisTudo(g, v0, nv, D.pos, D.base, D.cor); est.msSimplificar += performance.now() - t0;
    if (!MS) { L.caixa = D.caixa; return L; }   /* o wasm ainda não abriu: não guarda */
    return guardar(ch, L, D.caixa);
  }
  /* ───────── o trabalhador: a simplificação em OUTRA THREAD ─────────
   * Medido andando pelo mapa grande: uma única peça pesada (forro, gabinete, telhado) prendia o quadro por 60 a 120 ms dentro do simplificador, e uma
   * chamada do WebAssembly não pode ser fatiada. As engines fazem isso fora da thread do desenho (streaming/HLOD em tarefas de fundo): aqui, um Worker
   * montado com o texto do próprio simplificador (funciona em file:///). A célula espera a resposta sem prender o quadro — as peças continuam desenhadas
   * uma a uma até ela ficar pronta. Sem Worker (navegador antigo), faz aqui mesmo, em fatias. */
  let TB = null; const PED = new Map(); let nPed = 0;
  function trabalhador() {
    if (TB !== null) return TB || null; const fab = window.MeshoptSimplifierFabrica; if (!fab || typeof Worker === 'undefined' || cfg().trabalhador === false) { TB = false; return null; }
    try {
      const txt = "'use strict';var ERRO=" + JSON.stringify(ERRO) + ',NN=' + NN + ',FINO=' + FINO + ',VAZIO=new Uint32Array(0),est={simplificadas:0,recusadas:0},MS=null,PF=[];\nvar M0=(' + fab.toString() + ')();\nvar perdeu=' + perdeu.toString() + ';\n' + [gemeos, normais, areas, pedacos, medida, medirPedacos, separarFinos, porPedaco, niveisCor, niveisTudo].map((f) => f.toString()).join('\n')
        + '\nfunction fazer(d){var L=null,t0=performance.now();try{var N=d.nor,g={userData:{trava378:d.trava},attributes:{normal:N?{getX:function(i){return N[i*3]},getY:function(i){return N[i*3+1]},getZ:function(i){return N[i*3+2]}}:null}};L=niveisTudo(g,0,d.nv,d.pos,d.base,d.cor)}catch(e){L=null}postMessage({id:d.id,L:L,ms:performance.now()-t0,s:est.simplificadas,r:est.recusadas});est.simplificadas=est.recusadas=0}'
        + '\nM0.ready.then(function(){MS=M0;PF.forEach(fazer);PF=[]},function(){postMessage({falhou:1})});onmessage=function(e){if(MS)fazer(e.data);else PF.push(e.data)};';
      const url = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' })); TB = new Worker(url);
      const desistir = () => { try { TB && TB.terminate(); } catch (e) { /* ignora */ } TB = false; PED.forEach((q) => { q.pronto = true; }); PED.clear(); est.trabalhador = 'parou'; };
      TB.onerror = desistir;
      TB.onmessage = (e) => { const d = e.data; if (d.falhou) { desistir(); return; } const q = PED.get(d.id); if (!q) return; PED.delete(d.id); if (d.L) { if (!LOD.has(q.ch)) guardar(q.ch, d.L, q.caixa); } q.pronto = true; est.naThread = (est.naThread || 0) + 1; est.msThread = (est.msThread || 0) + d.ms; est.simplificadas += d.s || 0; est.recusadas = (est.recusadas || 0) + (d.r || 0); };
      est.trabalhador = 'ligado';
    } catch (e) { TB = false; est.trabalhador = 'indisponível'; }
    return TB || null;
  }
  const pedindo = new Map();   /* chave → pedido em andamento (a mesma peça em duas células pede uma vez só) */
  function pedir(g, s, c, v0, nv, esc, hash, vc) {
    const ch = chaveNivel(s, c, esc, hash, vc); if (niveisProntos(ch)) return null; let q = pedindo.get(ch); if (q && !q.pronto) return q;
    const D = dadosNivel(g, s, c, v0, nv, esc, vc), N = g.attributes.normal; let nor = null; if (N) { nor = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) { nor[i * 3] = N.getX(v0 + i); nor[i * 3 + 1] = N.getY(v0 + i); nor[i * 3 + 2] = N.getZ(v0 + i); } }
    q = { ch, caixa: D.caixa, pronto: false, t: performance.now() }; const id = ++nPed; PED.set(id, q); pedindo.set(ch, q); if (pedindo.size > 400) pedindo.forEach((x, k) => { if (x.pronto) pedindo.delete(k); });
    const m = { id, nv, pos: D.pos, base: D.base, cor: D.cor, nor, trava: !!(g.userData && g.userData.trava378) }; TB.postMessage(m, [D.pos.buffer, D.base.buffer].concat(D.cor ? [D.cor.buffer] : [], nor ? [nor.buffer] : [])); return q;
  }
  const soNumero = new WeakMap(); let nGeo = 0; const idGeo = (g) => { let k = soNumero.get(g); if (!k) { k = 'g' + (++nGeo); soNumero.set(g, k); } return k; };

  let sincrono = false;   /* montagem de uma vez só (Compilar, 'tudo'): sem esperar o trabalhador */
  /* ───────── montar uma célula ───────── */
  const cru = (a, n) => (a && a.array && !a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === n && a.array instanceof Float32Array ? a.array : null);
  /**
   * baldes: Map(chave → partes), cand: Map(assinatura → partes) do assador. Tira deles o que entra na célula única e devolve as malhas prontas.
   * parte = { g, s, c, mat, rel (matriz), cast, rec, cor, no354 }.
   */
  function* montar(eng, k, baldes, cand, FP) {   /* FP: lista das partes que se mexem (ver "o que se mexe"): cada parte é um bloco, sem partir */
    preparar(eng); if (!sincrono) { lerTabela(eng.mapData && eng.mapData.id); if (TAB.lendo) yield { espera: () => !TAB.lendo || performance.now() - TAB.lendo > 2500 }; }
    const grupos = new Map(), memo = new Map(), niv = cfg().niveis !== false; let conta = 0, nGr = 0; const geoHash = window.Assador && Assador.geoHash;
    const classeDe = (m) => { let q = memo.get(m); if (!q) { q = classe(m); memo.set(m, q); } return q; };
    const fila = [], novasTx = new Set(); [baldes, cand].forEach((M) => M.forEach((ps, ch) => { const q = classeDe(ps[0].mat); if (q.fora) { est.fora[q.fora] = (est.fora[q.fora] || 0) + 1; return; } if (!cabeNaPilha(q, novasTx)) { est.fora['pilha de texturas cheia'] = (est.fora['pilha de texturas cheia'] || 0) + 1; return; } M.delete(ch); ps.forEach((p) => fila.push(p)); }));
    if (!fila.length) return []; const longo = niv && !FP ? compridoDe(fila) : 0;
    if (niv && !FP) for (let i = 0, nf = fila.length; i < nf; i++) { const p = fila[i], g = p.g; if (p.c < 720) continue; let v0 = Infinity, v1 = -1; const ix = g.index && g.index.array; if (ix) { for (let k = p.s; k < p.s + p.c; k++) { const v = ix[k]; if (v < v0) v0 = v; if (v > v1) v1 = v; } } else { v0 = p.s; v1 = p.s + p.c - 1; } const e = p.rel.elements, R = partir(p, v0, v1 - v0 + 1, [Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])]); if (R) { fila[i] = null; R.forEach((h) => fila.push(Object.assign({}, p, { g: h, s: 0, c: h.index.count }))); yield; } }
    const faixa = (p) => { if (p.v0 != null) return; const ix = p.g.index && p.g.index.array; let v0 = p.s, v1 = p.s + p.c - 1; if (ix) { v0 = Infinity; v1 = -1; for (let i = p.s; i < p.s + p.c; i++) { const v = ix[i]; if (v < v0) v0 = v; if (v > v1) v1 = v; } } p.v0 = v0; p.nv = v1 - v0 + 1; const e = p.rel.elements; p.esc = [Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])]; };
    if (niv && !sincrono && trabalhador()) {   /* as peças pesadas vão para a outra thread; a célula espera (as leves são feitas aqui, mais abaixo) */
      const esp = []; for (const p of fila) { if (!p || p.c < 240) continue; faixa(p); const q = pedir(p.g, p.s, p.c, p.v0, p.nv, p.esc, geoHash ? geoHash(p.g) : idGeo(p.g), p.mat.vertexColors === true); if (q) esp.push(q); if ((conta += p.c) > 24000) { conta = 0; yield; } }
      const t0 = performance.now(); if (esp.length) yield { espera: () => performance.now() - t0 > 15000 || esp.every((q) => q.pronto) }; conta = 0;
    }
    for (const p of fila) {
      if (!p) continue; faixa(p);
      const q = classeDe(p.mat), g = p.g, ix = g.index && g.index.array, v0 = p.v0;
      const nv = p.nv, e = p.rel.elements, esc = p.esc;
      const x = q.x || (q.x = superficie(q)); let pilha = 'A', cam = 0;
      if (q.tipo === 'v') pilha = 'D';
      if (x.mp) { if (pilha === 'A' && nitida(p, q, v0, nv, esc)) pilha = 'D'; cam = camada(S[pilha], x.mp, x.tinta, x.extra, x.chX); if (cam < 0 && pilha === 'D' && q.tipo !== 'v') { pilha = 'A'; cam = camada(S.A, x.mp, x.tinta, x.extra, x.chX); } if (cam < 0) cam = 0; }
      if (q.tipo === 'v' && x.mp && q.op >= 0.985 && !(p.mat.opacity < 0.985)) { const inf = infoCamada(S.D, cam); if (inf && inf.v >= 0 && !(inf.alfa > 0)) { p.semMistura = true; } }   /* "transparente" sem nenhum pixel transparente: vai com as opacas */
      const tipo = p.semMistura ? 'd' : q.tipo, ch = tipo + (p.semMistura ? 'D' : pilha); let G = grupos.get(ch); if (!G) { G = { tipo, pilha: p.semMistura ? 'D' : pilha, FP, L: [], nv: 0, ni: new Array(NN).fill(0), cast: false, rec: false }; grupos.set(ch, G); }
      let ls = null; if (niv && p.c > 0) { ls = niveisDe(g, p.s, p.c, v0, nv, esc, geoHash ? geoHash(g) : idGeo(g), p.mat.vertexColors === true); conta += p.c > 300 ? p.c : 20; }
      const n = new Array(NN).fill(0); n[0] = p.c; if (niv) for (let i = 1; i < NN; i++) n[i] = ls[i] ? ls[i].length : n[i - 1];
      let bc = FP ? 'p' + p.parte : niv ? blocoDe(ls.caixa, e, esc, longo) : ''; if (bc === '~' && p.c >= 180) bc = '~' + (nGr++);   /* peça grande com muitos triângulos: bloco só dela */
      G.L.push({ p, q, x, cam, v0, nv, ls, n, b: bc }); G.nv += nv; for (let i = 0; i < NN; i++) G.ni[i] += n[i]; G.cast = G.cast || p.cast; G.rec = G.rec || p.rec;
      if (conta > 9000) { conta = 0; yield; }
    }
    const malhas = [];
    for (const G of grupos.values()) { G.longo = !!longo; const m = yield* escrever(G, k, niv); if (m) malhas.push(m); yield; }
    return malhas;
  }
  /* [bloco] dentro da célula de 12 m as peças pequenas ficam em blocos de 3 m (cada um com o seu nível de detalhe, o seu corte por campo de visão e
     por parede); o que passa de 4,5 m (piso, parede, viga) fica junto no bloco da célula */
  const BL = 3;
  /* OBJETO COMPRIDO (uma avenida de 3 km é um objeto só, com 6 mil faixas, meios-fios e tachões): em blocos de 3 m o último nível não tinha o que juntar, e a
     avenida ia inteira para o desenho mesmo a 600 m. Dez delas gastavam o limite de triângulos do quadro, e os prédios da cidade é que sumiam. Aqui os
     blocos crescem com o comprimento (até 48 m), são sempre escolhidos um a um, e o que tem menos de 25 cm de largura (bloco 'f…') não sai quando fica
     com menos de meio ponto na tela: de longe ele só pontilhava a imagem. */
  const LONGO = 120;
  function compridoDe(fila) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of fila) { if (!p) continue; const e = p.rel.elements, g = p.g; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; for (let i = 0; i < 8; i++) { const x = i & 1 ? b.max.x : b.min.x, y = i & 2 ? b.max.y : b.min.y, z = i & 4 ? b.max.z : b.min.z, X = e[0] * x + e[4] * y + e[8] * z, Z = e[2] * x + e[6] * y + e[10] * z; if (X + e[12] < x0) x0 = X + e[12]; if (X + e[12] > x1) x1 = X + e[12]; if (Z + e[14] < z0) z0 = Z + e[14]; if (Z + e[14] > z1) z1 = Z + e[14]; } } const s = Math.max(x1 - x0, z1 - z0); return s > LONGO ? Math.min(48, Math.max(BL, s / 60)) : 0; }
  function blocoDe(c, e, esc, longo) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; const sx = 1 / (esc[0] || 1), sy = 1 / (esc[1] || 1), sz = 1 / (esc[2] || 1);
    for (let i = 0; i < 8; i++) { const x = (i & 1 ? c[3] : c[0]) * sx, y = (i & 2 ? c[4] : c[1]) * sy, z = (i & 4 ? c[5] : c[2]) * sz, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z; }
    if (longo) { const a = x1 - x0, b = y1 - y0, d = z1 - z0, M = Math.max(a, b, d); if (M > longo * 1.5) return '~'; return (a + b + d - M - Math.min(a, b, d) < 0.25 ? 'f' : '') + Math.floor((x0 + x1) / 2 / longo) + ',' + Math.floor((y0 + y1) / 2 / longo) + ',' + Math.floor((z0 + z1) / 2 / longo); }
    if (Math.max(x1 - x0, y1 - y0, z1 - z0) > 4.5) return '~'; return Math.floor((x0 + x1) / 2 / BL) + ',' + Math.floor((y0 + y1) / 2 / BL) + ',' + Math.floor((z0 + z1) / 2 / BL);
  }
  /** o que a superfície mostra: textura (ou nenhuma), tinta, cores; pisos com laterais/embaixo próprios trazem os três conjuntos */
  function superficie(q) {
    const m = q.k, x = { mp: q.mp || null, cor: m.color ? [m.color.r, m.color.g, m.color.b] : [1, 1, 1], tinta: null, bp: 0, neb: m.fog === false ? 1 : 0, puxa: m.polygonOffset ? Math.max(0, Math.min(8, -(m.polygonOffsetFactor || 0) + 0.25 * -(m.polygonOffsetUnits || 0))) : 0 };
    if (m.isMeshBasicMaterial) x.bp = 1;
    else if (m.emissive) { const f = m.emissiveIntensity == null ? 1 : m.emissiveIntensity, er = m.emissive.r * f, eg = m.emissive.g * f, eb = m.emissive.b * f, le = 0.3 * er + 0.59 * eg + 0.11 * eb, lc = 0.3 * x.cor[0] + 0.59 * x.cor[1] + 0.11 * x.cor[2]; if (le > 0.02) { if (m.emissiveMap && m.emissiveMap !== q.mp) x.mp = m.emissiveMap; if (le >= 0.4 * lc) { x.bp = 1; x.cor = [Math.min(1, er), Math.min(1, eg), Math.min(1, eb)]; } else x.bp = Math.min(1, le / Math.max(0.02, lc)); } }
    x.me = m.envMap && m.metalness >= 0.5 && !x.bp ? Math.min(1, m.metalness) : 0;
    if (q.r === 'tinta') { const t = tintaDe(m); if (t) { if (x.mp) { x.tinta = t; x.cor = [1, 1, 1]; if (m.color && (m.color.r < 0.99 || m.color.g < 0.99 || m.color.b < 0.99)) { x.cor = t.tinta && t.tinta[3] > 0.6 ? [1, 1, 1] : [m.color.r, m.color.g, m.color.b]; } } else { const c = x.cor, a = t.tinta ? t.tinta[3] : 0, l = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2], f = Math.min(1.25, 0.78 + 0.22 * l / 0.7), k = t.tom * (1 - 0.2 * t.tempo); x.cor = [0, 1, 2].map((i) => Math.min(1, (c[i] + ((t.tinta ? t.tinta[i] * f : c[i]) - c[i]) * a) * k)); } } }
    if (q.r === 'granilite') { const g = granilite(m); if (g && g.juntas) { const J = g.juntas; x.nitida = true; x.chX = 'j' + chaveObj(J); x.extra = (c, lado) => { c.fillStyle = '#' + new T.Color(J.cor).getHexString(); const sx = lado / J.W, sy = lado / J.D; J.linhas.forEach((l) => { const h = Math.max(0.55 / (l.v ? sx : sy), l.hw); if (l.v) c.fillRect((l.c - h) * sx, lado - l.b * sy, 2 * h * sx, (l.b - l.a) * sy); else c.fillRect(l.a * sx, lado - (l.c + h) * sy, (l.b - l.a) * sx, 2 * h * sy); }); }; } }
    const i = m.userData && m.userData.inj281; if (i && (i.lado || i.baixo)) { x.faces = {}; ['lado', 'baixo'].forEach((n) => { const o = i[n]; if (!o) return; const c = new T.Color(o.cor != null ? o.cor : 0xffffff); x.faces[n] = { mp: o.mapa || null, cor: [c.r, c.g, c.b] }; }); }
    /* metal sem mapa de ambiente (a maioria das ferragens): no material original a cor difusa cai com a metalicidade. Sem isto a peça saía clara na malha
       da célula e escura fora dela — mudava de cor ao ser mexida */
    if (!x.bp && !x.me && m.metalness > 0.02 && !m.metalnessMap) { const f = Math.max(0.04, 1 - m.metalness); x.cor = x.cor.map((c) => c * f); if (x.faces) Object.values(x.faces).forEach((o) => { o.cor = o.cor.map((c) => c * f); }); }
    return x;
  }
  /** textura grande que aparece uma vez só (cartaz, quadro, letreiro) ou placa de mais de ~1,3 m por repetição: camada de 512 */
  function nitida(p, q, v0, nv, esc) {
    if (q.x.nitida) return true; const im = imgDe(q.x.mp); if (!im || Math.max(im.width || im.naturalWidth || 0, im.height || im.naturalHeight || 0) < 400) return false;
    const U = p.g.attributes.uv, P = p.g.attributes.position; if (!U) return false; const t = q.x.mp; if (t.matrixAutoUpdate) t.updateMatrix(); const tm = t.matrix.elements; let mu = 0;
    /* metros por repetição, medidos nas arestas dos primeiros triângulos */
    const ix = p.g.index && p.g.index.array; let L = 0, D = 0; for (let i = 0; i + 2 < Math.min(p.c, 36); i += 3) { const a = ix ? ix[p.s + i] : p.s + i, b = ix ? ix[p.s + i + 1] : p.s + i + 1; const du = U.getX(a) - U.getX(b), dv = U.getY(a) - U.getY(b), u = Math.hypot(tm[0] * du + tm[3] * dv, tm[1] * du + tm[4] * dv), d = Math.hypot((P.getX(a) - P.getX(b)) * esc[0], (P.getY(a) - P.getY(b)) * esc[1], (P.getZ(a) - P.getZ(b)) * esc[2]); if (u > 1e-4) { L += u; D += d; } mu = Math.max(mu, u); }
    if (!L) return false; const mpr = D / L; return mpr > 1.3 || (mu <= 1.05 && mpr > 0.35);
  }
  /** simplifica separadamente as faces viradas para cada um dos 6 lados */
  function porLado(ix, P, e) {
    const S = [[], [], [], [], [], []], o = []; for (let t = 0; t + 2 < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z); if (X + Y + Z < 1e-9) continue; S[X >= Y && X >= Z ? (x > 0 ? 0 : 3) : Y >= Z ? (y > 0 ? 1 : 4) : (z > 0 ? 2 : 5)].push(ix[t], ix[t + 1], ix[t + 2]); }
    const soma = (q) => { const A = areas(P, q); return A[0] + A[1] + A[2] + A[3] + A[4] + A[5]; };
    S.forEach((s) => { if (!s.length) return; const s0 = soma(s); if (s0 < e * e) return; let q = s; if (s.length > 6) { const z = MS.simplify(new Uint32Array(s), P, 3, 0, e, ['ErrorAbsolute', 'Permissive'])[0]; if (z.length && z.length < s.length && soma(z) > 0.7 * s0) q = z; } for (let i = 0; i < q.length; i++) o.push(q[i]); });
    return new Uint32Array(o);
  }
  /**
   * Último nível (o das células mais longe, onde 24 cm são 1 pixel): as peças do mesmo bloco, textura e cor são simplificadas JUNTAS — as 25 placas do
   * forro ou as 40 aletas de uma grade viram uma chapa só (como o "HLOD"/malha substituta das engines). Peça por peça, cada caixa pararia em 12
   * triângulos. Escreve por cima dos índices do último nível e devolve quantos índices sobraram.
   */
  function* procurador(blocos, ind, pos, nor, ext, cor, f0, G) {
    const U = NN - 1; let w = f0[U], total = 0; if (!MS) return 0; const t0 = performance.now(), e = ERRO[U]; let tf = t0;
    for (const B of blocos) {
      if (performance.now() - tf > 6) { yield; tf = performance.now(); }
      const s = B.ini[U], n = B.n[U]; B.ini[U] = w; if (n < 180) { for (let i = 0; i < n; i++) ind[w + i] = ind[s + i]; w += n; total += n; continue; }
      const M = new Map(); for (let t = s; t < s + n; t += 3) { const o = ind[t] * 4, q = ext[o] * 65536 + ((cor[o] >> 4) << 8) + ((cor[o + 1] >> 4) << 4) + (cor[o + 2] >> 4) + (ext[o + 1] > 127 ? 1e9 : 0); let l = M.get(q); if (!l) { l = []; M.set(q, l); } l.push(ind[t], ind[t + 1], ind[t + 2]); }
      const out = [];
      M.forEach((l) => {
        if (l.length < 72) { for (let i = 0; i < l.length; i++) out.push(l[i]); return; }
        const mp = new Map(), ids = [], ix = new Uint32Array(l.length); for (let i = 0; i < l.length; i++) { let v = mp.get(l[i]); if (v == null) { v = ids.length; mp.set(l[i], v); ids.push(l[i]); } ix[i] = v; } const P = new Float32Array(ids.length * 3); ids.forEach((v, i) => { P[i * 3] = pos[v * 3]; P[i * 3 + 1] = pos[v * 3 + 1]; P[i * 3 + 2] = pos[v * 3 + 2]; });
        /* Dois caminhos, fica o menor que ainda cobre a mesma silhueta: (a) costurar os cantos a menos de 24 cm uns dos outros e depois juntar as placas do
           mesmo plano; (b) só juntar. Junta-se lado por lado: numa chapa fina a face de cima e a de baixo passam a usar os MESMOS cantos, e o simplificador
           trava aresta com mais de duas faces (o forro de uma sala parava em 40 triângulos; assim são 4). Duas chapas paralelas que viram uma perdem metade
           da área somada sem perder nada da silhueta: por isso o limite aqui é 0,4 (e não 0,62). */
        const A = areas(P, ix), serve = (q) => q && q.length && q.length <= l.length * 0.7 && !perdeu(A, areas(P, q), e * 0.5, 0.4); let r = null, a = null, b = null;
        try { a = MS.simplifySloppy(ix, P, 3, null, 0, e / (MS.getScale(P, 3) || 1))[0]; if (a && a.length > 12) a = porLado(a, P, e); } catch (er) { a = null; }
        try { b = porLado(ix, P, e); } catch (er) { b = null; } if (serve(a)) r = a; if (serve(b) && (!r || b.length < r.length)) r = b;
        if (!r) { for (let i = 0; i < l.length; i++) out.push(l[i]); est.procRec = (est.procRec || 0) + 1; return; }
        const N = { attributes: { normal: { getX: (i) => nor[ids[i] * 4], getY: (i) => nor[ids[i] * 4 + 1], getZ: (i) => nor[ids[i] * 4 + 2] } } }, q = new Uint32Array(r); normais(N, 0, ids.length, P, q, gemeos(P, ids.length, null), e); for (let i = 0; i < q.length; i++) out.push(ids[q[i]]); est.procurados = (est.procurados || 0) + 1;
      });
      for (let i = 0; i < out.length; i++) ind[w + i] = out[i]; B.n[U] = out.length; w += out.length; total += out.length;
    }
    const antes = G.ni[U]; G.ni[U] = total; est.msSimplificar += performance.now() - t0; return antes - total;
  }
  function* escrever(G, k, niv) {
    const nv = G.nv, tot = niv ? G.ni.reduce((a, b) => a + b, 0) : G.ni[0]; if (niv) G.L.sort((a, b) => (a.b < b.b ? -1 : a.b > b.b ? 1 : 0)); if (!tot || !nv) return null; if (nv > 4e6) { est.fora['célula enorme'] = (est.fora['célula enorme'] || 0) + 1; }
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), cor = new Uint8Array(nv * 4), uv = new Float32Array(nv * 2), ext = new Uint8Array(nv * 4), par = G.FP ? new Float32Array(nv) : null; let ind = nv > 65535 ? new Uint32Array(tot) : new Uint16Array(tot);
    const nm = new T.Matrix3(), fx = new Map(), ULT = NN - 1, f0 = [], at = [], blocos = [], P = S[G.pilha], lado = P.lado, bord = 0.5 / lado; let ov = 0, conta = 0; const c8 = (v) => 255 * srgb(Math.min(1, Math.max(0, v))); { let o = 0; for (let i = 0; i < (niv ? NN : 1); i++) { f0.push(o); at.push(o); o += G.ni[i]; } } let BA = null;
    for (const it of G.L) {
      if (niv && (!BA || BA.k !== it.b)) { BA = { k: it.b, c: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], ini: at.slice(), n: new Array(NN).fill(0) }; blocos.push(BA); }
      const { p, x, v0 } = it, g = p.g, m = p.mat, e = p.rel.elements, PA = cru(g.attributes.position, 3), P0 = g.attributes.position, N = g.attributes.normal, NA = cru(N, 3), U = g.attributes.uv, UA = cru(U, 2), C = m.vertexColors ? g.attributes.color : null; nm.getNormalMatrix(p.rel); const n3 = nm.elements;
      const dt = e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]), avesso = (dt < 0) !== (m.side === 1), sn = m.side === 1 ? -1 : 1;
      const mt = (t) => { if (!t) return null; if (t.matrixAutoUpdate !== false) t.updateMatrix(); return { m: t.matrix.elements, cs: t.wrapS === 1001, ct: t.wrapT === 1001, ku: 1, kv: 1 }; }, esc2 = (o, cam) => { const q = o && infoCamada(P, cam); if (q) { o.ku = 1 / q.ku; o.kv = 1 / q.kv; } return o; }, TM = x.mp ? esc2(mt(x.mp), it.cam) : null, F = x.faces; let FL = null, FB = null;
      if (F) { const f = (o) => { if (!o) return null; const cam = o.mp ? Math.max(0, camada(P, o.mp)) : 0; return { t: o.mp ? esc2(mt(o.mp), cam) : null, cam, r: c8(o.cor[0]), g: c8(o.cor[1]), b: c8(o.cor[2]) }; }; FL = f(F.lado); FB = f(F.baixo); }
      const tg = p.tinge, cr = tg ? [x.cor[0] * tg[0], x.cor[1] * tg[1], x.cor[2] * tg[2]] : x.cor, r0 = c8(cr[0]), g0 = c8(cr[1]), b0 = c8(cr[2]), op = Math.round(255 * (it.q.tipo === 'v' ? it.q.op : 1 - (x.me || 0))), bp = Math.round(255 * x.bp), px = Math.round(x.puxa), nb = x.neb ? 255 : 0;
      for (let i = 0; i < it.nv; i++) {
        const v = v0 + i, v3 = v * 3, o = ov + i, o3 = o * 3, o4 = o * 4, X = PA ? PA[v3] : P0.getX(v), Y = PA ? PA[v3 + 1] : P0.getY(v), Z = PA ? PA[v3 + 2] : P0.getZ(v);
        const wx = pos[o3] = e[0] * X + e[4] * Y + e[8] * Z + e[12], wy = pos[o3 + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13], wz = pos[o3 + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14];
        if (BA) { const c = BA.c; if (wx < c[0]) c[0] = wx; if (wy < c[1]) c[1] = wy; if (wz < c[2]) c[2] = wz; if (wx > c[3]) c[3] = wx; if (wy > c[4]) c[4] = wy; if (wz > c[5]) c[5] = wz; }
        let a = 0, b = 1, c = 0; if (N) { a = NA ? NA[v3] : N.getX(v); b = NA ? NA[v3 + 1] : N.getY(v); c = NA ? NA[v3 + 2] : N.getZ(v); } let nx = n3[0] * a + n3[3] * b + n3[6] * c, ny = n3[1] * a + n3[4] * b + n3[7] * c, nz = n3[2] * a + n3[5] * b + n3[8] * c; const l = (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1) * sn; nx /= l; ny /= l; nz /= l;
        nor[o4] = nx * 127; nor[o4 + 1] = ny * 127; nor[o4 + 2] = nz * 127;
        let tm = TM, cam = it.cam, R = r0, Gc = g0, B = b0, u = U ? (UA ? UA[v * 2] : U.getX(v)) : 0, w = U ? (UA ? UA[v * 2 + 1] : U.getY(v)) : 0;
        if (FB && ny < -0.5) { tm = FB.t; cam = FB.cam; R = FB.r; Gc = FB.g; B = FB.b; } else if (FL && ny > -0.5 && ny < 0.5) { tm = FL.t; cam = FL.cam; R = FL.r; Gc = FL.g; B = FL.b; u = Math.abs(nx) > Math.abs(nz) ? wz : wx; w = wy; }
        if (tm) { const M = tm.m, uu = M[0] * u + M[3] * w + M[6]; w = M[1] * u + M[4] * w + M[7]; u = uu; if (tm.cs) { const b = bord / tm.ku; u = Math.min(1 - b, Math.max(b, u)); } if (tm.ct) { const b = bord / tm.kv; w = Math.min(1 - b, Math.max(b, w)); } u *= tm.ku; w *= tm.kv; }
        uv[o * 2] = u; uv[o * 2 + 1] = w;
        if (C) { cor[o4] = c8(cr[0] * C.getX(v)); cor[o4 + 1] = c8(cr[1] * C.getY(v)); cor[o4 + 2] = c8(cr[2] * C.getZ(v)); } else { cor[o4] = R; cor[o4 + 1] = Gc; cor[o4 + 2] = B; } cor[o4 + 3] = C && C.itemSize === 4 ? op * C.getW(v) : op;
        ext[o4] = cam; ext[o4 + 1] = bp; ext[o4 + 2] = px; ext[o4 + 3] = nb;
      }
      if (par) par.fill(G.FP[p.parte].i, ov, ov + it.nv); const ix = g.index && g.index.array; let ant = null, faixas = null; if (p.no354) { faixas = fx.get(p.no354); if (!faixas) { faixas = []; fx.set(p.no354, faixas); } }
      for (let n = 0; n < (niv ? NN : 1); n++) {
        const s = at[n], ct = it.n[n]; let src = n ? it.ls[n] || ant : null; if (n && it.ls[n]) ant = it.ls[n]; if (!ct) continue;
        if (src) for (let i = 0; i < ct; i++) ind[s + i] = src[i] + ov; else for (let i = 0; i < ct; i++) ind[s + i] = (ix ? ix[p.s + i] : p.s + i) - v0 + ov;
        if (avesso) for (let i = s; i + 2 < s + ct; i += 3) { const t = ind[i + 1]; ind[i + 1] = ind[i + 2]; ind[i + 2] = t; }
        if (faixas && n < ULT) faixas.push(s, ct);   /* o último nível é refeito por bloco (procurador): não tem faixa por peça */ at[n] += ct; if (BA) BA.n[n] += ct;
      }
      ov += it.nv; conta += it.nv; if (conta > 9000) { conta = 0; yield; }
    }
    const tT = niv ? tot - (yield* procurador(blocos, ind, pos, nor, ext, cor, f0, G)) : tot; if (tT < tot) ind = ind.slice(0, tT); yield;
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('aNor', new T.BufferAttribute(nor, 4, true)); geo.setAttribute('aCor', new T.BufferAttribute(cor, 4, true)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('aExt', new T.BufferAttribute(ext, 4, true)); geo.setIndex(new T.BufferAttribute(ind, 1)); if (par) { geo.setAttribute('aParte', new T.BufferAttribute(par, 1)); blocos.forEach((b) => { const c = b.c; b.f = +b.k.slice(1); b.s = [(c[0] + c[3]) / 2, (c[1] + c[4]) / 2, (c[2] + c[5]) / 2, Math.hypot(c[3] - c[0], c[4] - c[1], c[5] - c[2]) / 2]; }); }
    geo.computeBoundingBox(); geo.boundingSphere = geo.boundingBox.getBoundingSphere(new T.Sphere()); geo.userData.faixas354 = fx; geo.userData._arestas = Math.round(tot / 2);
    if (niv && !par && (G.tipo === 'f' || G.tipo === 'd') && window.OclusaoSoft378) { const o = OclusaoSoft378.colher(pos, ind, f0[2], G.ni[2], G.tipo === 'd'); if (o) geo.userData.oc378 = o; }   /* as superfícies grandes desta malha tapam o que está atrás */
    const me = new T.Mesh(geo, material(G.tipo, G.pilha, !!par)); geo.setDrawRange(0, G.ni[0]);
    me.name = 'celula378'; me.castShadow = G.cast && G.tipo !== 'v'; me.receiveShadow = G.rec; me.matrixAutoUpdate = false; me.updateMatrix(); me.onBeforeRender = antesDeDesenhar;
    me.userData = { assadorMesh: true, semPick: true, semOrcamento: true, semLod372: true, celula: k, celula378: true, partes: G.L.length, lod378: niv ? { ini: f0, n: G.ni.slice(), at: 0, blocos: blocos.length > 1 || par ? blocos : null, by: nv > 65535 ? 4 : 2, longo: !!G.longo } : null };
    if (niv) { me.isBatchedMesh = true; me._multiDrawStarts = new Int32Array(blocos.length + 1); me._multiDrawCounts = new Int32Array(blocos.length + 1); me._multiDrawCount = 1; me._multiDrawCounts[0] = G.ni[0]; me._matricesTexture = null; if (me.castShadow) me.customDepthMaterial = par ? profundidadeP() : profundidade(); }   /* várias faixas do mesmo buffer numa chamada só (WEBGL_multi_draw) */
    return me;
  }

  /* ───────── peças paradas (as que o 🔥 Assar não aceita por tipo, ou que ninguém mandou assar) ─────────
   * Computadores, monitores, tomadas, racks, letreiros, prédios… ficavam sempre fora da fusão, porque PODEM se mexer — e cada um deles são 5 a 30
   * chamadas de desenho. Aqui, como o "static batching" das engines com vigia: a peça que fica 1,5 s sem mudar nada entra na célula; a parte que
   * depois se mexe (gira, abre, acende, troca de tela) sai da malha na hora e volta quando sossega (com espera cada vez maior para quem não para). */
  const BIT = 1 << 30, VIVO = new WeakMap(), VOLTAS = new WeakMap(), OBS = new WeakMap(), POR = new Map(); let lista = null, cur = 0, reconf = 0, ids = new Set(), soltas = [];
  const SEMPRE = /^(robo|carro|onibus|caminhao|moto|bicicleta|pedestre|humanoide|animal\d|ave\d|cao\d|gato\d|pomba|inseto|aranha|teia|colmeia|formigueiro|setor-render|arranha-ceu|megatorre|edificio-modular|montador|gerador-cidade|terreno|elevador|biblia|livro)/;
  const cHex = (c) => (c && c.getHex ? c.getHex() : 0);
  /** a geometria completa da malha (o nível de detalhe por malha, js/lod-malhas-372.js, troca n.geometry conforme a distância) */
  const geoDe = (n) => { const g = n.geometry; return (g && g.userData && g.userData.lod372 && g._orig372) || g; };
  function sig(n) {
    const e = n.matrixWorld.elements, g = geoDe(n), ks = Array.isArray(n.material) ? n.material : [n.material]; let m = 0; for (let i = 0; i < ks.length; i++) { const k = ks[i]; if (!k) continue; m = m * 7 + (k.id || 0) * 3 + cHex(k.color) * 0.001 + cHex(k.emissive) * 0.0013 * (k.emissiveIntensity == null ? 1 : k.emissiveIntensity) + (k.opacity || 0) * 11 + (k.visible === false ? 5 : 0) + (k.map ? k.map.version * 0.37 + (k.map.offset ? k.map.offset.x * 13 + k.map.offset.y * 17 : 0) : 0) + (k.emissiveMap && k.emissiveMap !== k.map ? k.emissiveMap.version * 0.41 : 0); }
    return [e[0] + e[1] * 2.1 + e[2] * 3.3 + e[4] * 1.7 + e[5] * 2.3 + e[6] * 3.7 + e[8] * 1.3 + e[9] * 2.9 + e[10] * 3.1 + e[12] * 5.3 + e[13] * 7.1 + e[14] * 6.7, m + (g ? g.id * 0.5 + (g.attributes && g.attributes.position ? (g.attributes.position.version || 0) * 0.21 : 0) + (g.drawRange && Number.isFinite(g.drawRange.count) ? g.drawRange.count * 0.017 : 0) : 0) + (n.isInstancedMesh ? n.instanceMatrix.version * 0.53 + n.count * 0.19 : 0)];
  }
  /* escondida por decisão da própria peça (tampa retirada, tela apagada…), não pelos cortes do motor */
  /* 2 = a malha não está mais no objeto (os cabos de um computador são refeitos em blocos: o bloco velho sai do grupo e continuava desenhado na célula) */
  function escondida(n, top) { let p = n; while (p && p !== top) { if (p.visible === false && !(p.userData && (p.userData.corte372 || p.userData.vivoCorte === true))) return true; p = p.parent; } return p ? false : 2; }
  const igual = (a, b) => Math.abs(a[0] - b[0]) < 2e-4 && Math.abs(a[1] - b[1]) < 1e-3;
  function sigTopo(top) { let a = 0, b = 0, q = 0; top.traverse((n) => { if (!n.isMesh || !n.geometry) return; const s = sig(n); q++; a += s[0] * (1 + (q % 7) * 0.13); b += s[1]; if (escondida(n, top)) b += q * 3.7; }); return [a, b, q]; }
  function porFolha(top) { const F = new Map(); let q = 0; top.traverse((n) => { if (n.isMesh && n.geometry && ++q <= 3000) F.set(n, [sig(n), escondida(n, top)]); }); return q > 3000 ? null : { F, pos: top.matrixWorld.elements.slice() }; }
  /** as malhas que mudaram desde a olhada anterior; null = o objeto inteiro anda, quase tudo se mexe ou a lista de malhas mudou */
  function quaisMexem(top, f) {
    if (!f) return null; const e = top.matrixWorld.elements; for (let i = 0; i < 16; i++) if (Math.abs(e[i] - f.pos[i]) > 1e-4) return null; const M = []; let n = 0, nova = 0;
    top.traverse((x) => { if (!x.isMesh || !x.geometry) return; n++; const a = f.F.get(x); if (!a) { nova++; M.push(x); return; } const s = sig(x); if (!igual(a[0], s) || a[1] !== escondida(x, top)) M.push(x); });
    return nova > n * 0.3 || M.length > n * 0.6 || n - M.length < 3 ? null : M;
  }
  function vigiavel(eng, top, ref) {
    if (cfg().vigia === false || ref.visibility === false || ref.edificioId || SEMPRE.test(String(ref.tipo || ''))) return false; const u = top.userData; if (u.hlodRaiz || u.bkChunk || u.bkPool || u.superficie375 || u.temporario || u.odGira || top.isSprite) return false;
    const pk = u.pick; if (pk && !/^(object|wall|porta|janela)$/.test(pk.type || 'object')) return false;
    let o = OBS.get(top); if (o && o.ok) return true; const ag = performance.now(); if (o && ag < o.prox) { reconf = Math.min(reconf || Infinity, o.prox + 30); return false; }
    if (window.LodAberturas375 && LodAberturas375.falta && LodAberturas375.falta(top)) { const q = o || { n: 0 }; q.lod = (q.lod || 0) + 1; if (q.lod < 40) { if (!o) { q.s = [NaN, NaN, -1]; q.f = null; } q.prox = ag + 500; OBS.set(top, q); reconf = Math.min(reconf || Infinity, ag + 530); return false; } }   /* vai ser simplificado já já (js/lod-aberturas-375.js): funde depois, uma vez só */
    top.updateMatrixWorld(true); const s = sigTopo(top); if (!s[2]) return false;
    if (!o) { OBS.set(top, { s, n: 0, prox: ag + 1500, f: porFolha(top) }); reconf = Math.min(reconf || Infinity, ag + 1530); return false; }
    if (igual(o.s, s) && o.s[2] === s[2]) { o.ok = true; o.f = null; return true; }
    /* um relógio de torre, uma lavanderia com as máquinas ligadas: o motor não para, mas a torre e o prédio estão parados. Só o que mudou entre as duas
       olhadas fica de fora (e é olhado de novo quando sossegar); antes, uma peça girando deixava o objeto inteiro fora da célula (30 a 60 chamadas). */
    const M = cfg().parcial === false ? null : quaisMexem(top, o.f); if (M) { o.parcial = true; M.forEach((n) => { VIVO.set(n, { c: 6, t: ag, s: sig(n), e: { ref } }); soltas.push(n); }); o.ok = true; o.f = null; est.parciais = (est.parciais || 0) + 1; return true; }
    o.s = s; o.f = porFolha(top); o.n++; o.prox = ag + Math.min(60000, 1500 * Math.pow(2, o.n)); if (o.n < 7) reconf = Math.min(reconf || Infinity, o.prox + 30); return false;
  }
  const vivo = (n) => VIVO.has(n);
  /** todas as partes cabem no material único? */
  function cabe(ps) { for (const p of ps) if (classe(p.mat).fora) return false; return true; }
  const instanciadaOk = (n) => n.count > 0 && !(n.userData && (n.userData.assadorMesh || n.userData.semAssar || n.userData._setorInst)) && n.geometry && n.geometry.attributes.position && n.count * ((n.geometry.index ? n.geometry.index.count : n.geometry.attributes.position.count) / 3) <= 120000;
  function esconder(n, dono) { const u = n.userData; if (dono) u.dono378 = dono; else delete u.dono378; if (u.cel378 != null) return; u.cel378 = n.layers.mask & 1 ? n.layers.mask : (u._oclusao || u._oclGPU ? n.layers.mask | 1 : n.layers.mask); delete u._oclusao; delete u._oclGPU; n.layers.mask = BIT; }
  function mostrar(n) { const u = n.userData; delete u.dono378; if (u.cel378 == null) return; n.layers.mask = u.cel378; delete u.cel378; }   /* dono378 = 1: quem desenha é a malha das partes que se mexem, não a da célula */
  function vigiar(eng, k, tops) {
    const L = []; tops.forEach((info, top) => { if (!info.vig) return; ids.add(info.vig.id); info.folhas.forEach((n, i) => L.push({ n, top, ref: info.vig, k, s: info.sigs[i] || sig(n) })); }); if (L.length) POR.set(k, L); else POR.delete(k); lista = null;
    prepararRaio(T);
  }
  /** o clique e a mira continuam achando a malha original (escondida pela camada BIT, não pelo .visible) */
  let raioPronto = false; function prepararRaio(T0) { if (raioPronto || !T0 || !T0.Raycaster) return; raioPronto = true; ['intersectObject', 'intersectObjects'].forEach((f) => { const f0 = T0.Raycaster.prototype[f]; T0.Raycaster.prototype[f] = function () { this.layers.mask |= BIT; return f0.apply(this, arguments); }; }); }
  function largar(k) { if (POR.delete(k)) lista = null; }
  const temVivo = (id) => ids.has(id);
  /** tira uma folha da malha da célula dela, agora */
  function soltar1(eng, e) {
    const C = eng._as && eng._as.celulas.get(e.k); if (C) C.malhas.forEach((m) => { const fx = m.geometry && m.geometry.userData.faixas354, a = fx && fx.get(e.n); if (!a) return; const ix = m.geometry.index, A = ix.array; for (let i = 0; i < a.length; i += 2) { const s = a[i], v = A[s]; A.fill(v, s, s + a[i + 1]); if (ix.addUpdateRange) ix.addUpdateRange(s, a[i + 1]); } fx.delete(e.n); ix.needsUpdate = true; });
    /* peça de um objeto que já tem motor funcionando: volta só depois de ~1,5 min parada (cada volta refaz a célula de 12 m inteira) */
    const ob = OBS.get(e.top), ag = performance.now(), V = VOLTAS.get(e.n); mostrar(e.n); const h = VIVO.get(e.n) || { c: V && ag - V.t < 600000 ? V.c : ob && ob.parcial ? 5 : 0 }; h.c++; h.t = ag; h.s = sig(e.n); h.e = e; VIVO.set(e.n, h); soltas.push(e.n); est.soltas = (est.soltas || 0) + 1;
  }
  function vigilancia(eng) {
    if (reconf && performance.now() > reconf) { reconf = 0; Assador.sujo = true; }
    if (!lista) { lista = []; POR.forEach((L) => L.forEach((e) => lista.push(e))); ids = new Set(lista.map((e) => e.ref.id)); est.vigiadas = lista.length; }
    const n = lista.length; let fora = null; for (let i = 0, q = Math.min(n, 700); i < q; i++) { cur = (cur + 1) % n; const e = lista[cur]; if (e.x) continue; const m = e.n; if (m.layers.mask !== BIT) m.layers.mask = BIT; const s1 = sig(m), oc = escondida(m, e.top), mot = !e.top.parent ? 'saiu da cena' : oc === 2 ? 'saiu do objeto' : oc ? 'escondida' : e.ref.visibility === false ? 'objeto oculto' : Math.abs(s1[0] - e.s[0]) >= 2e-4 ? 'mexeu' : Math.abs(s1[1] - e.s[1]) >= 1e-3 ? 'mudou material/geometria' : ''; if (mot) { e.x = true; est.motivos[mot] = (est.motivos[mot] || 0) + 1; est.ultSolta = [e.ref.tipo, mot, e.s, s1, m]; (fora || (fora = [])).push(e); } }
    if (fora) { fora.forEach((e) => { soltar1(eng, e); if (e.n !== e.top && !e.n.parent) { Assador._sujoC.add(e.k); Assador.sujo = true; } const L = POR.get(e.k); if (L) { const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); } }); lista = null; }
    /* quem mexeu e sossegou volta: 3 s na primeira vez, o dobro a cada nova (até 5 min). A conta fica em VOLTAS: ela morria junto com a volta, e uma
       peça que se mexe de tempos em tempos (um ponteiro, um bicho que olha para o lado) refazia a célula de 12 m a cada 3 segundos, para sempre */
    if (soltas.length && performance.now() - (vigilancia.t || 0) > 700) { const ag = vigilancia.t = performance.now(); soltas = soltas.filter((n2) => { const h = VIVO.get(n2); if (!h) return false; let p = n2; while (p && p !== eng._group) p = p.parent; if (!p) { VIVO.delete(n2); return false; } const s = sig(n2); if (!igual(s, h.s)) { h.s = s; h.t = ag; return true; } if (ag - h.t < Math.min(300000, 1500 * Math.pow(2, h.c))) return true; VIVO.delete(n2); VOLTAS.set(n2, { c: h.c, t: ag }); try { if (h.e.k != null) Assador._sujoC.add(h.e.k); else Assador.marcarSujo(h.e.ref); Assador.sujo = true; } catch (e) { /* ignora */ } return false; }); }
  }

  /* ───────── o que se mexe: uma malha só, com a matriz de cada parte numa textura ─────────
   * "Faça testes com algum outro mapa que você possa construir e melhor poder identificar pontos para melhoria, identificação de gargalos": no mapa dos objetos
   * animados (336 objetos), 700 das 850 chamadas de desenho eram pedaços soltos — cada braço, roda e tampa que se mexe são 1 a 6 malhas, cada uma com o
   * sombreador completo. Juntar por braço não resolvia (quase todo grupo que gira tem uma malha só). Aqui é como a "skinning" rígida das engines: os vértices
   * de TODAS as partes que se mexem por perto ficam num buffer só, cada um com o número da parte, e o vertex shader busca a matriz da parte numa textura
   * reescrita a cada quadro com o matrixWorld que a animação já calculou. Girar, andar, abrir ou sumir não refaz malha nenhuma; o corte por campo de visão e o
   * nível de detalhe continuam por parte. As originais ficam escondidas pela camada (o clique e a mira seguem nelas); se uma muda de cor ou de textura, volta
   * a ser desenhada sozinha na hora, e fica fora por um tempo cada vez maior. */
  const PT = { E: new Set(), L: new Map(), fila: [], obra: null, cur: 0, visto: new WeakMap(), obs: new WeakMap(), fora: new WeakMap(), tx: null, cap: 0, livres: [], n: 0, g: null, vez: 0, tJunta: 0, est: { partes: 0, malhas: 0, feitas: 0, soltas: 0, chamadas: 0 } };
  const PTR = 80, proprio = (n, k) => Object.prototype.hasOwnProperty.call(n, k);
  function servePt(n) {
    const u = n.userData; if (n.isSkinnedMesh || n.isInstancedMesh || n.isBatchedMesh || !(n.layers.mask & 1) || !n.geometry || !n.material || Array.isArray(n.material) || u.cel378 != null || u.assadorMesh || u.assadorUiFolha || u.superficie375 || n.renderOrder || proprio(n, 'onBeforeRender') || proprio(n, 'onAfterRender') || proprio(n, 'customDepthMaterial')) return false;
    const g = geoDe(n), a = g.attributes; if (!a.position || !a.normal || a.position.usage === 35048 || (g.morphAttributes && Object.keys(g.morphAttributes).length) || (g.index ? g.index.count : a.position.count) > 60000) return false;
    const h = PT.fora.get(n); if (h && performance.now() < h.ate) return false; const q = classe(n.material); return !q.fora && q.tipo !== 'v';
  }
  function castigo(n, t) { const h = PT.fora.get(n) || { c: 0 }; h.c++; h.ate = performance.now() + (t || Math.min(300000, 3000 * Math.pow(2, h.c))); PT.fora.set(n, h); }
  function largarParte(f) { if (f.morta) return; f.morta = true; if (PT.L.get(f.n) === f) { PT.L.delete(f.n); if (f.n.userData.dono378) mostrar(f.n); } }
  function largarE(E) { E.folhas.forEach((f) => { largarParte(f); PT.livres.push(f.i); }); E.malhas.forEach((m) => { if (m.parent) m.parent.remove(m); m.geometry.dispose(); }); PT.E.delete(E); }
  function largarPartes() { [...PT.E].forEach(largarE); PT.fila = []; PT.obra = null; PT.livres = []; PT.n = 0; if (PT.g && PT.g.parent) PT.g.parent.remove(PT.g); PT.g = null; }
  function lugarPt(qt) {   /* garante lugar para mais qt partes na textura (1.024 de largura = 256 matrizes por linha) */
    if (PT.n - PT.livres.length + qt > 8192) return false; let cap = PT.cap || 1024; while (PT.n + qt > cap) cap *= 2; if (cap === PT.cap && PT.tx) return true;
    const A = new Float32Array(cap * 16); if (PT.tx) { A.set(PT.tx.image.data.subarray(0, PT.n * 16)); PT.tx.dispose(); } PT.cap = cap; PT.tx = new T.DataTexture(A, 1024, cap / 256, T.RGBAFormat, T.FloatType); PT.tx.needsUpdate = true; S.mats.forEach((m) => { if (m.uniforms && m.uniforms.uPartes) m.uniforms.uPartes.value = PT.tx; }); if (S.profP) S.profP.userData.u.uPartes.value = PT.tx; return true;
  }
  function procurarPt(eng) {
    const G = eng._group.children, n = G.length, c = eng.camera3.position, t0 = performance.now(); if (!n) return;
    for (let i = 0; i < 6000 && i < n && ((i & 15) || performance.now() - t0 < 1.2); i++) {
      PT.cur = (PT.cur + 1) % n; const top = G[PT.cur], u = top.userData; if (!u || u.assadorRaiz || u.hlodRaiz || u.comp354 || u.assadorUiFora || !top.visible) continue; const w = top.matrixWorld.elements, dx = w[12] - c.x, dz = w[14] - c.z; if (dx * dx + dz * dz > PTR * PTR) continue;
      const v = PT.visto.get(top); if (v && t0 - v < 2500) continue; PT.visto.set(top, t0);
      top.traverseVisible((x) => { if (!x.isMesh || PT.L.has(x)) return; if (x.isSkinnedMesh) { nivelOssos(x); return; } if (!servePt(x)) return; const s = sig(x)[1], a = PT.obs.get(x); PT.obs.set(x, s); if (a === undefined || Math.abs(a - s) > 1e-3) return; if (!PT.fila.length) PT.t1 = t0; PT.fila.push({ n: x, top }); });
    }
  }
  function* fazerPt(eng, J) {
    const baldes = new Map(), F = []; let v = 0, vt = 0; const I = new T.Matrix4();
    for (const { n, top } of J.L) {
      if (!top.parent || (PT.L.has(n) && !J.troca)) continue; if (!J.troca && !servePt(n)) continue; const w = n.matrixWorld.elements, sx = Math.hypot(w[0], w[1], w[2]), sy = Math.hypot(w[4], w[5], w[6]), sz = Math.hypot(w[8], w[9], w[10]); if (!(sx > 1e-4 && sy > 1e-4 && sz > 1e-4)) continue;
      const k = n.matrixWorld.determinant() < 0 ? -1 : 1, r = Assador.partesDe(n, I); if (!r.todas || !r.out.length) { castigo(n, 6e5); continue; } const f = { n, top, mat: n.material, geo: geoDe(n), s: sig(n)[1], e: [k / sx, 1 / sy, 1 / sz], i: -1, k: 1, nv: 0, on: false, morta: false }, id = F.length;
      r.out.forEach((p) => { p.rel = new T.Matrix4().makeScale(k * sx, sy, sz); p.parte = id; baldes.set('p' + baldes.size, [p]); }); F.push(f); v += n.geometry.attributes.position.count; vt += n.geometry.attributes.position.count; if (v > 6000) { v = 0; yield; } if (vt > 90000 || F.length >= 300) break;
    }
    if (!F.length || !lugarPt(F.length)) return null; F.forEach((f) => { f.i = PT.livres.length ? PT.livres.pop() : PT.n++; }); J.F = F;
    const ms = yield* montar(eng, 'partes', baldes, new Map(), F); if (baldes.size) { ms.forEach((m) => m.geometry.dispose()); F.forEach((f) => PT.livres.push(f.i)); return null; } return ms;
  }
  /** os lotes pequenos (ou com muita parte que já saiu) viram um só, sem piscar: o velho continua desenhando até o novo ficar pronto */
  function juntarPt() {
    const ag = performance.now(); if (ag - PT.tJunta < 9000) return; PT.tJunta = ag; const Q = [...PT.E].map((E) => ({ E, v: E.folhas.reduce((a, f) => a + (f.morta ? 0 : 1), 0) })); Q.forEach((q) => { if (!q.v) largarE(q.E); });
    const P = Q.filter((q) => q.v && (q.v < 140 || q.v < q.E.folhas.length * 0.6)).sort((a, b) => a.v - b.v); if (P.length < 4 && !P.some((q) => q.v < q.E.folhas.length * 0.4 && q.E.folhas.length > 20)) return;
    const L = []; for (const q of P) { if (L.length + q.v > 280) break; q.E.folhas.forEach((f) => { if (!f.morta) L.push({ n: f.n, top: f.top }); }); } if (L.length > 1) PT.obra = { L, troca: true };
  }
  function partes(eng) {
    if (cfg().rigidas === false) { if (PT.E.size) largarPartes(); return; } const AS = window.Assador, raiz = eng._as.raiz; if (!AS || !AS.partesDe) return;
    if (PT.g && PT.g.parent !== raiz) largarPartes(); if (!PT.g) { PT.g = new T.Group(); PT.g.name = 'partes378'; PT.g.userData = { semPick: true, semOrcamento: true, semAssar: true }; raiz.add(PT.g); }
    if (AS._fila378.size > 6 || S.A.n >= S.A.max - 4) return; const t0 = performance.now(), lim = eng._andando378 && eng._andando378() ? 2 : Math.max(4, Math.min(16, (eng._ms378 || 0) * 0.09));
    if (!PT.obra) { procurarPt(eng); if (PT.fila.length && (PT.fila.length >= 200 || t0 - PT.t1 > 2600)) PT.obra = { L: PT.fila.splice(0, 300) }; else if (!PT.fila.length) juntarPt(); if (!PT.obra) return; }
    const J = PT.obra; if (J.espera && !J.espera()) return; J.espera = null; if (!J.it) J.it = fazerPt(eng, J);
    while (performance.now() - t0 < lim) {
      let r; try { r = J.it.next(); } catch (e) { console.warn('[CelulaUnica378] partes', e); PT.obra = null; J.L.forEach((q) => castigo(q.n, 6e5)); if (J.F) J.F.forEach((f) => { if (f.i >= 0) PT.livres.push(f.i); }); return; }
      if (!r.done) { if (r.value && r.value.espera) { J.espera = r.value.espera; return; } continue; } PT.obra = null; const ms = r.value; if (!ms || !ms.length) { if (!J.troca) J.L.forEach((q) => { if (!PT.fora.has(q.n)) castigo(q.n, 60000); }); return; }
      const E = { malhas: ms, folhas: J.F }; J.F.forEach((f) => { const a = PT.L.get(f.n); if (a) { a.morta = true; } PT.L.set(f.n, f); }); ms.forEach((m) => { m.frustumCulled = false; m.geometry.boundingSphere.radius = PTR; m.userData.partes378 = true; m.userData.nv378 = m.userData.lod378; delete m.userData.lod378; m.visible = false; PT.g.add(m); }); PT.E.add(E); PT.est.feitas++; return;
    }
  }
  /** roda dentro do render, depois que o three.js atualizou as matrizes: matriz, corte e nível de cada parte */
  function desenharPartes(eng, p, nivel, tudo) {
    if (!PT.E.size || !PT.g || !PT.tx) return; const D = PT.tx.image.data, ag = performance.now(), vz = PT.vez = (PT.vez + 1) & 3; let np = 0, nm = 0; const OC = !tudo && window.OclusaoParedes293 ? OclusaoParedes293.vista(eng) : null, OS = !tudo && window.OclusaoSoft378 && OclusaoSoft378.ligada() ? OclusaoSoft378 : null;
    PT.E.forEach((E) => {
      for (let j = 0; j < E.folhas.length; j++) {
        const f = E.folhas[j]; f.on = false; if (f.morta) continue; const n = f.n, u = n.userData, top = f.top; if (!top.parent) { largarParte(f); continue; }
        if (n.material !== f.mat || (n.geometry !== f.geo && geoDe(n) !== f.geo)) { if (u.dono378) mostrar(n); if (!f.tr) f.tr = ag; else if (ag - f.tr > 4000) { castigo(n); largarParte(f); } continue; } f.tr = 0;
        if ((j & 3) === vz && Math.abs(sig(n)[1] - f.s) > 1e-3) { castigo(n); largarParte(f); PT.est.soltas++; continue; }
        if (u.cel378 == null) { if (!(n.layers.mask & 1)) continue; esconder(n, 1); } else if (!u.dono378) continue;   /* na malha da célula: é ela quem desenha */
        let q = n; while (q && q !== top && q.visible) q = q.parent; if (q !== top) { if (!q) largarParte(f); continue; } if (!top.visible) continue;
        const w = n.matrixWorld.elements, o = f.i * 16, a = f.e[0], b = f.e[1], c = f.e[2]; D[o] = w[0] * a; D[o + 1] = w[1] * a; D[o + 2] = w[2] * a; D[o + 3] = 0; D[o + 4] = w[4] * b; D[o + 5] = w[5] * b; D[o + 6] = w[6] * b; D[o + 7] = 0; D[o + 8] = w[8] * c; D[o + 9] = w[9] * c; D[o + 10] = w[10] * c; D[o + 11] = 0; D[o + 12] = w[12]; D[o + 13] = w[13]; D[o + 14] = w[14]; D[o + 15] = 1;
        f.k = Math.sqrt(D[o] * D[o] + D[o + 1] * D[o + 1] + D[o + 2] * D[o + 2]); f.on = f.k > 1e-4; np++;
      }
      for (const m of E.malhas) {
        const L = m.userData.nv378, B = L.blocos, st = m._multiDrawStarts, ct = m._multiDrawCounts; let qt = 0, soma = 0; ORD.length = 0;
        for (let k = 0; k < B.length; k++) {
          const q = B[k], f = E.folhas[q.f]; if (!f.on) continue; const o = f.i * 16, s = q.s, x = D[o] * s[0] + D[o + 4] * s[1] + D[o + 8] * s[2] + D[o + 12], y = D[o + 1] * s[0] + D[o + 5] * s[1] + D[o + 9] * s[2] + D[o + 13], z = D[o + 2] * s[0] + D[o + 6] * s[1] + D[o + 10] * s[2] + D[o + 14], r = s[3] * f.k;
          if (!tudo) { let fr = false; for (let i = 0; i < 24; i += 4) if (PL[i] * x + PL[i + 1] * y + PL[i + 2] * z + PL[i + 3] < -r) { fr = true; break; } if (fr || (OC && !OS && !OC(x - r, z - r, x + r, z + r)) || (OS && OS.tapada(x - r, y - r, z - r, x + r, y + r, z + r))) continue; }
          const dx = x - p.x, dy = y - p.y, dz = z - p.z, d = Math.max(0, Math.sqrt(dx * dx + dy * dy + dz * dz) - r), v = nivel(d / f.k); if (!q.n[v]) continue; q.d = d; q.w = v; ORD.push(q);
        }
        if (ORD.length > 1) ORD.sort((x, y) => x.d - y.d); for (let k = 0; k < ORD.length; k++) { const q = ORD[k]; st[qt] = q.ini[q.w] * L.by; ct[qt] = q.n[q.w]; soma += q.n[q.w]; qt++; }
        m.visible = qt > 0; m._multiDrawCount = qt; m.geometry.drawRange.start = 0; m.geometry.drawRange.count = soma; if (qt) { m.geometry.boundingSphere.center.set(p.x, p.y, p.z); nm++; }
      }
    });
    PT.tx.needsUpdate = true; PT.est.partes = np; PT.est.malhas = nm;
  }
  /** cena desenhada com um material imposto (scene.overrideMaterial): ele não conhece as matrizes — nesse desenho aparecem as originais */
  function originaisPt(sim) { if (!PT.g) return; PT.g.visible = !sim; PT.L.forEach((f) => { const u = f.n.userData; if (u.dono378 && u.cel378 != null) f.n.layers.mask = sim ? u.cel378 : BIT; }); }
  /** Personagem com ossos (gente, bichos, robôs): a malha se dobra a cada quadro e não dá para juntar — mas de longe não precisa de todos os triângulos. Os
   *  níveis usam os MESMOS vértices (e os mesmos pesos nos ossos); só a lista de triângulos muda, na hora de desenhar cada um, pela distância dele. */
  const OSG = new WeakMap(); function nivelOssos(m) {
    const u = m.userData, g = m.geometry; if (u.os378 === g || cfg().ossos === false) return; const pos = g.attributes.position, ix = g.index; if (!ix || ix.count < 900 || Array.isArray(m.material) || !g.attributes.normal || (u.os378 === undefined && (proprio(m, 'onBeforeRender') || proprio(m, 'onAfterRender'))) || (g.morphAttributes && Object.keys(g.morphAttributes).length) || g.drawRange.count !== Infinity) { if (u.os378 === undefined) u.os378 = g; return; }
    let E = OSG.get(g); if (!E) {
      const w = m.matrixWorld.elements, esc = [Math.hypot(w[0], w[1], w[2]) || 1, Math.hypot(w[4], w[5], w[6]) || 1, Math.hypot(w[8], w[9], w[10]) || 1], hash = Assador.geoHash ? Assador.geoHash(g) : idGeo(g), vc = m.material.vertexColors === true, ch = chaveNivel(0, ix.count, esc, 'o' + hash, vc);
      let L = niveisProntos(ch); if (!L) { if (!MS) return; if (trabalhador()) { pedir(g, 0, ix.count, 0, pos.count, esc, 'o' + hash, vc); return; } L = niveisDe(g, 0, ix.count, 0, pos.count, esc, 'o' + hash, vc); }
      E = { ix: [ix] }; for (let k = 1; k < NN; k++) { const a = L[k]; E.ix.push(a && a.length >= 60 && a !== L[k - 1] ? new T.BufferAttribute(pos.count > 65535 ? new Uint32Array(a) : new Uint16Array(a), 1) : E.ix[k - 1]); } OSG.set(g, E); est.ossos = (est.ossos || 0) + 1;
    }
    u.os378 = g; m.onBeforeRender = function (R, cena, cam, geo) { const e = OSG.get(geo); if (!e) return; const w = this.matrixWorld.elements, p = cam.position, d = Math.max(0, Math.hypot(w[12] - p.x, w[13] - p.y, w[14] - p.z) - 1); geo.index = e.ix[nivelD(d)]; }; m.onAfterRender = function (R, cena, cam, geo) { const e = OSG.get(geo); if (e) geo.index = e.ix[0]; };
  }

  /* ───────── a cada quadro: nível por distância, neblina, texturas ───────── */
  function quadro(eng) {
    if (!S || S.eng !== eng || !eng._as) return; if (!eng.camera3) return; instalarDesenho(eng); ganchoNoLugar(eng);
    const fg = eng.scene.fog, u0 = S.nev || (S.nev = new T.Vector4()), cn = S.corN || (S.corN = new T.Vector3());
    if (!fg) u0.set(0, 0, 0, 0); else if (fg.isFogExp2) u0.set(1, fg.density, 0, 0); else u0.set(2, fg.near, fg.far, 0);
    if (fg) { const q = S.cT || (S.cT = new T.Color()); q.copy(fg.color).convertLinearToSRGB(); cn.set(q.r * q.r, q.g * q.g, q.b * q.b); }
    { const A = S.amb || (S.amb = { c: new T.Color(), z: new T.Color(), g: new T.Color(), a: new T.Color(0x2a5aa0), b: new T.Color(0x2a2b2d), k: '' }), bg = eng.scene.background, W = window.WeatherEnvironmentSystem, nb = W && W.atual ? W.atual.nublado || 0 : 0, h = bg && bg.isColor ? bg.getHex() : 0x8fb4d8, k = h + '|' + nb.toFixed(1);
      if (A.k !== k) { A.k = k; A.c.setHex(h); A.z.copy(A.c).lerp(A.a, 0.35 * (1 - nb)); A.g.copy(A.b).lerp(A.c, 0.15); const ML = window.MaterialLibrary; if (ML && ML.neutro) [A.c, A.z, A.g].forEach(ML.neutro); } }
    const pix = 2 * Math.tan((eng.camera3.fov || 60) * Math.PI / 360) / Math.max(50, eng._rtPixelH || eng.renderer.domElement.height || 300) / (eng.camera3.zoom || 1);
    S.mats.forEach((m) => { const q = m.uniforms, A = S.amb; q.uPix.value = pix; q.uNev.value.copy(u0); q.uCorNev.value.copy(cn); q.uCeuM.value.set(A.c.r, A.c.g, A.c.b); q.uZenM.value.set(A.z.r, A.z.g, A.z.b); q.uChaoM.value.set(A.g.r, A.g.g, A.g.b); });
    const sb = querSombra(eng); if (sb !== S.sombra) { S.sombra = sb; S.mats.forEach((m) => { if (sb) m.defines.SOMBRA_C = ''; else delete m.defines.SOMBRA_C; m.needsUpdate = true; }); }
    vigilancia(eng); partes(eng); vigiarTexturas(); vigiarTabela(); est.pt = PT.est; est.camadasA = S.A.n; est.camadasD = S.D.n;
  }
  function profundidade() { let m = S.prof; if (!m) { m = S.prof = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.onBeforeCompile = (sh) => { sh.vertexShader = '#undef USE_BATCHING\n' + sh.vertexShader; }; m.customProgramCacheKey = () => 'cel378prof'; m.userData = { compartilhado: true }; } return m; }
  function profundidadeP() { let m = S.profP; if (!m) { const u = { uPartes: { value: PT.tx } }; m = S.profP = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.onBeforeCompile = (sh) => { sh.uniforms.uPartes = u.uPartes; sh.vertexShader = '#undef USE_BATCHING\n' + GL_PT + '\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (daParte() * vec4(position, 1.0)).xyz;'); }; m.customProgramCacheKey = () => 'cel378profP'; m.userData = { compartilhado: true, u }; } return m; }
  /* ───────── na hora de desenhar: o que de cada célula entra, e em que nível ─────────
   * Roda dentro do renderer.render (com a câmera definitiva do quadro): célula longe = uma faixa só, no nível dela; célula perto = bloco a bloco
   * (campo de visão, parede na frente, nível pelo erro em pixels), do mais perto para o mais longe — assim o que fica atrás nem é pintado. */
  let PM = null, FR = null; const PL = new Float64Array(24), DD = new Float64Array(NN), ORD = [], OQ = [];
  /** DEGRADAÇÃO AO MOVER (o "Adaptive Degradation" do 3ds Max e o "guaranteed frame rate" do Navisworks): com o quadro lento e a câmera em movimento, o
   *  erro aceito na silhueta cresce aos poucos (até ×c.mover); parou, volta ao detalhe cheio em ~3 quadros. Nada muda de posição nem some. */
  function mover(eng, c) {
    const q = eng._mv378, alvo = (+c.mover > 1 && q && performance.now() - q.t < 260 && eng._ms378 > 60) ? Math.min(4, +c.mover) : 1, a = est.fx || 1; return Math.abs(alvo - a) < 0.03 ? alvo : a + (alvo - a) * 0.4;
  }
  const nivelD = (d) => { for (let i = NN - 1; i > 0; i--) if (d >= DD[i]) return i; return 0; };
  /* o que não entra na célula (mostrador de elevador, visor, plaqueta com desenho próprio) é uma malha à parte, e cada uma custa uma chamada mesmo
     quando ocupa menos de um ponto da tela: na cidade de teste eram 72 visores de 20 cm a mais de 100 m. Abaixo de 0,7 ponto, não vai para o desenho. */
  function miudo(m, tudo, f, dist) {
    const u = m.userData; if (!u.assadorMesh || m.isInstancedMesh || !m.geometry) return; let some = false;
    if (!tudo) { let e = u.lado378; if (e === undefined) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; e = u.lado378 = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); } if (e < 3) { const b = m.geometry.boundingBox; some = e * f < 0.7 * dist(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z); } }
    if (some) { if (m.layers.mask & 1) { u.mascara378 = m.layers.mask; m.layers.mask = 0; } } else if (u.mascara378) { m.layers.mask = u.mascara378; u.mascara378 = 0; }
  }
  function escolher(eng, cam, tudo, simples) {   /* simples: material imposto à cena toda (scene.overrideMaterial) — sem faixas múltiplas, que dependem do nosso shader */
    const c = cfg(), R = eng.renderer, h = (cam.isPerspectiveCamera ? (eng._rtPixelH || R.domElement.height || 300) : 300), px = Math.max(0.3, +c.erro || 1.25) * (est.fx = tudo ? 1 : mover(eng, c)), f = h / (2 * Math.tan((cam.fov || 60) * Math.PI / 360)) * (cam.zoom || 1), p = cam.position; if (!PM) { PM = new T.Matrix4(); FR = new T.Frustum(); }
    for (let i = 1; i < NN; i++) DD[i] = ERRO[i] * f / px;
    /* [379ª] "As peças não podem desaparecer; longe, usar caixas ou imagens simples, com distância configurável" e "Estando desligado, os objetos são desenhados conforme a sua malha".
       CAUSA: com "Elementos longe da câmera: caixas", js/longe-375.js trocava a malha da célula por um recorte dela, e a lista de faixas da célula apontava para fora do recorte: a placa
       recusava o desenho e gabinetes, torres e paredes sumiam. Aqui a opção vale dentro da própria célula: caixas ou impostores = o nível mais simples a partir da distância escolhida;
       desligado = malha completa a qualquer distância. */
    const LJ = window.Longe375 ? Longe375.cfg() : null; if (LJ && LJ.modo !== 'auto') for (let i = 1; i < NN; i++) DD[i] = LJ.modo === 'desligado' ? Infinity : Math.min(DD[i], LJ.dist);
    cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM); for (let i = 0; i < 6; i++) { const q = FR.planes[i]; PL[i * 4] = q.normal.x; PL[i * 4 + 1] = q.normal.y; PL[i * 4 + 2] = q.normal.z; PL[i * 4 + 3] = q.constant; }
    const fora = (a, b, d, e2, g, i2) => { for (let i = 0; i < 24; i += 4) { const x = PL[i], y = PL[i + 1], z = PL[i + 2]; if (x * (x > 0 ? e2 : a) + y * (y > 0 ? g : b) + z * (z > 0 ? i2 : d) + PL[i + 3] < 0) return true; } return false; };
    const dist = (a, b, d, e2, g, i2) => { const dx = p.x < a ? a - p.x : p.x > e2 ? p.x - e2 : 0, dy = p.y < b ? b - p.y : p.y > g ? p.y - g : 0, dz = p.z < d ? d - p.z : p.z > i2 ? p.z - i2 : 0; return Math.sqrt(dx * dx + dy * dy + dz * dz); };
    const nivel = nivelD, OC = !tudo && window.OclusaoParedes293 ? OclusaoParedes293.vista(eng) : null, F = eng._as.raiz.children, t = est.tri; let nm = 0, tri = 0, nf = 0; t.fill(0); est.porNivel.fill(0);
    /* o que está atrás de parede, piso ou prédio (js/oclusao-software-378.js) */
    const OS = window.OclusaoSoft378; let so = false; if (OS) { OS.desligar(); if (!tudo) { OQ.length = 0; for (let i = 0; i < F.length; i++) { const m = F[i], g = m.geometry; if (!g || !g.userData.oc378) continue; const b = g.boundingBox; if (fora(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z) || dist(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z) > 60) continue; OQ.push({ geo: g, oc: g.userData.oc378 }); } so = OS.preparar(PM, p, OQ); } }
    for (let i = 0; i < F.length; i++) {
      const m = F[i], L = m.userData.lod378; if (!L) { miudo(m, tudo, f, dist); continue; } const b = m.geometry.boundingBox, a0 = b.min.x, a1 = b.min.y, a2 = b.min.z, b0 = b.max.x, b1 = b.max.y, b2 = b.max.z; if (!tudo && (fora(a0, a1, a2, b0, b1, b2) || (so && OS.tapada(a0, a1, a2, b0, b1, b2)))) { m._multiDrawCount = 0; m.geometry.drawRange.count = 0; m.visible = false; continue; } m.visible = true;
      const d = dist(a0, a1, a2, b0, b1, b2); let v = nivel(d); if (m.isBatchedMesh === simples) m.isBatchedMesh = !simples; if (simples) { m.geometry.drawRange.start = L.ini[v]; m.geometry.drawRange.count = L.n[v]; continue; } m.geometry.drawRange.start = 0; const st = m._multiDrawStarts, ct = m._multiDrawCounts; let n = 0, soma = 0;
      if (tudo || !L.blocos || (v >= NN - 1 && !so && !L.longo)) { st[0] = L.ini[v] * L.by; ct[0] = L.n[v]; soma = L.n[v]; n = soma ? 1 : 0; t[v] += soma / 3; }
      else if (v >= NN - 1 && !L.longo) {   /* longe: um nível só, mas os blocos tapados ficam de fora (os vizinhos à vista seguem numa faixa só) */
        const B = L.blocos; let fim = -1; for (let k = 0; k < B.length; k++) { const q = B[k], c6 = q.c, qn = q.n[v]; if (!qn || OS.tapada(c6[0], c6[1], c6[2], c6[3], c6[4], c6[5])) continue; if (q.ini[v] === fim) ct[n - 1] += qn; else { st[n] = q.ini[v] * L.by; ct[n++] = qn; } fim = q.ini[v] + qn; soma += qn; } t[v] += soma / 3;
      }
      else {
        const B = L.blocos; ORD.length = 0; for (let k = 0; k < B.length; k++) { const q = B[k], c6 = q.c; if (fora(c6[0], c6[1], c6[2], c6[3], c6[4], c6[5])) continue; if (OC && !so && q.k !== '~' && !OC(c6[0], c6[2], c6[3], c6[5])) continue; if (so && OS.tapada(c6[0], c6[1], c6[2], c6[3], c6[4], c6[5])) continue; const dq = dist(c6[0], c6[1], c6[2], c6[3], c6[4], c6[5]), w = nivel(dq); if (!q.n[w] || (L.longo && dq > f * 0.5 && q.k[0] === 'f')) continue; q.d = q.k === '~' ? 1e6 : dq; q.w = w; ORD.push(q); }
        if (ORD.length > 1) ORD.sort((x, y) => x.d - y.d); for (let k = 0; k < ORD.length; k++) { const q = ORD[k], w = q.w; st[n] = q.ini[w] * L.by; ct[n] = q.n[w]; soma += q.n[w]; t[w] += q.n[w] / 3; n++; }
      }
      m._multiDrawCount = n; m.geometry.drawRange.count = soma; est.porNivel[v]++; nm++; nf += n; tri += soma / 3;
    }
    est.malhas = nm; est.faixas = nf; est.triQuadro = Math.round(tri);
  }
  /* Outro módulo pode trocar o renderer.render por um instante (as medições fazem isso) e, ao devolver o que guardou, tirar o nosso do caminho: as células
   * passavam a sair com TODOS os níveis de detalhe de uma vez, sem corte nenhum. Três quadros desenhados sem passar por aqui → instala de novo. */
  function ganchoNoLugar(eng) {
    const f = eng.renderer.info.render.frame; if (S.fr !== undefined && f > S.fr && S.pass === S.passV) { if (++S.semG >= 3 && (S.reinst = (S.reinst || 0) + 1) <= 6) { S.semG = 0; eng.renderer.__cu378 = false; instalarDesenho(eng); est.reinstalado = S.reinst; } } else S.semG = 0; S.fr = f; S.passV = S.pass = S.pass || 0;
  }
  /** o three.js chama isto dentro do render, logo depois de atualizar as matrizes e antes de montar a lista do que desenhar */
  function ganchoCena(cena) { if (cena.__pt378) return; cena.__pt378 = true; const ob = cena.onBeforeRender; cena.onBeforeRender = function (R, c, cam) { const a = S && S.aoDesenhar; if (a && a.cam === cam) { S.aoDesenhar = null; try { desenharPartes(S.eng, cam.position, nivelD, a.tudo); } catch (e) { if (!est.erroPt) { est.erroPt = String(e && e.stack || e).slice(0, 300); console.warn('[378ª] partes que se mexem', e); } } } return ob.apply(this, arguments); }; }
  function instalarDesenho(eng) {
    const R = eng.renderer; if (!R || R.__cu378) return; R.__cu378 = true; if (window.OclusaoSoft378) OclusaoSoft378.instalar(T); const r0 = R.render;
    R.render = function (cena, cam) { const E = S && S.eng; if (E && cena === E.scene && E._as && !cena.__cu378) { cena.__cu378 = true; S.pass = (S.pass || 0) + 1; try { const sm = this.shadowMap, sombra = S.sombra && sm.enabled && (sm.autoUpdate || sm.needsUpdate); const sp = !!cena.overrideMaterial, td = sp || sombra || cam !== E.camera3; escolher(E, cam, td, sp); if (PT.E.size) { ganchoCena(cena); if (sp) originaisPt(true); else S.aoDesenhar = { cam, tudo: td }; } } catch (e) { if (!est.erro) { est.erro = String(e && e.stack || e).slice(0, 300); console.warn('[378ª] célula única', e); } } const sp2 = !!cena.overrideMaterial; try { return r0.apply(this, arguments); } finally { cena.__cu378 = false; if (window.OclusaoSoft378) OclusaoSoft378.desligar(); if (S) S.aoDesenhar = null; if (sp2 && PT.E.size) originaisPt(false); } } const os = window.OclusaoSoft378; if (!os || !os.ligada()) return r0.apply(this, arguments); os.pausar(true); try { return r0.apply(this, arguments); } finally { os.pausar(false); } };   /* espelho, minimapa… desenhados no meio do quadro: outra câmera, outra oclusão */
  }
  /* liga/desliga: o assador refaz as células com o tamanho certo */
  let antes = null;
  function conferir(eng) {
    const AS = window.Assador; if (!AS || !eng || !eng._group) return; const a = ativa(eng), alvo = a ? 12 : 40, sig = a + '|' + alvo + '|' + cfg().lado + '|' + cfg().niveis; est.ativa = a;
    if (antes === sig && AS.CELULA === alvo) return; const muda = antes !== null || AS.CELULA !== alvo; antes = sig; if (muda) { AS.descartarTudo(eng); AS.CELULA = alvo; AS.sujo = true; AS._forcar = true; setTimeout(() => { AS._forcar = false; }, 1500); if (S && !a) soltar(); else if (S && S.A.lado !== cfg().lado) soltar(); }
  }
  /** 🏗️ Compilar com a célula única: monta TODAS as células agora (em vez de aos poucos, andando), espera a simplificação e guarda a tabela. */
  async function montarTudo(eng, prog, parar) {
    const AS = window.Assador, t0 = performance.now(), dorme = (ms) => new Promise((r) => setTimeout(r, ms)), s0 = est.simplificadas, n0 = est.doNavegador || 0; lerTabela(eng.mapData && eng.mapData.id); while (TAB.lendo && performance.now() - TAB.lendo < 5000) await dorme(30);
    eng._group.updateMatrixWorld(false); AS.sujo = false; AS.sincronizar(eng); let total = Math.max(1, AS._fila378.size), tp = 0, voltas = 0;
    while (!parar()) {
      if (!AS._fila378.size && !AS._ger378) { if (AS.sujo || (AS._sujoC && AS._sujoC.size)) { if (++voltas > 40) break; AS.sujo = false; AS.sincronizar(eng); total = Math.max(total, AS._fila378.size); if (!AS._fila378.size) break; } else break; }
      AS.processarFila(eng, 50); const ag = performance.now(); if (ag - tp > 250) { tp = ag; const f = 1 - AS._fila378.size / total; prog(f, 'Montando as células: ' + (total - AS._fila378.size) + ' de ' + total + ' · simplificações feitas ' + (est.simplificadas - s0).toLocaleString('pt-BR') + ', lidas do navegador ' + ((est.doNavegador || 0) - n0).toLocaleString('pt-BR')); } await dorme(PED.size ? 6 : 0);
    }
    const mb = parar() ? 0 : await guardarTabela(), A = AS.estat || {}; return { celulas: A.celulas || 0, pecas: A.folhas || 0, simplificadas: est.simplificadas - s0, lidas: (est.doNavegador || 0) - n0, partes: TAB.usadas.size, mb, ms: Math.round(performance.now() - t0) };
  }
  /* o three.js entra na página na primeira vez que o 3D abre: o ajuste das luzes é feito assim que ele chega, antes do primeiro shader */
  (function espera(n) { if (window.THREE && window.THREE.ShaderChunk) luzesBaratas(window.THREE); else { const E = window.Engine3D || (typeof Engine3D !== 'undefined' ? Engine3D : null); if (E && E._loadThree && !E.__luz378) { E.__luz378 = true; const f = E._loadThree; E._loadThree = function () { const p = f.apply(this, arguments); return p && p.then ? p.then((T0) => { luzesBaratas(T0 || window.THREE); return T0; }) : p; }; } else if (n < 200 && !(E && E.__luz378)) setTimeout(() => espera(n + 1), 60); } })(0);
  window.CelulaUnica378 = { prevista, _prova: { niveisTudo, dadosNivel, perdeu, areas, pedacos, medida, partir }, partes: PT, montarTudo, guardarTabela, tabela: TAB, sincrono: (v) => { sincrono = !!v; }, prepararRaio, sig, vigiavel, vivo, cabe, instanciadaOk, esconder, mostrar, vigiar, largar, temVivo, BIT, cfg, est, PADRAO, ERRO, ativa, montar, quadro, conferir, soltar, porSoftware, classe: (m, T0) => { T = T || T0 || window.THREE; return classe(m); }, estado: () => S };
})();
