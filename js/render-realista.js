/* =====================================================================================================================
 * js/render-realista.js — RENDER REALISTA DO "VER EM 3D" (window.RenderRealista)
 *
 * [296ª rodada, 27/10/2026] Pedidos (verbatim): "-No 'Ver em 3D', deve ter como gerar um render super realista da cena. Quando for pela
 * perspectiva do personagem, apenas pega a perspectiva do personagem no momento em que se deu o início do render, pois deve ser possível não
 * travar e continuar fluido o fps." e "Deve ser possível configurar se a neblina participará do render ou não e outras configurações."
 *
 * [297ª rodada, 28/10/2026] Pedidos (verbatim): "Quanto ao render, não entendi, a render não ficou tão bom quanto um frame em tempo real. Pois o
 * frame em tempo real e com resolução menor está mais nítido do que o render de horas. Achei que seria mais realista. Talvez para ser como
 * aquelas renderizações do Blender deva ter texturas específicas. Renders realistas do Blender ainda sim demoram bem menos e produzem bons
 * resultados. Algo demorou demais e não produziu um tão bom resultado. Cada opção deve poder ser ativada e desativada."
 * + o prompt anexo (2_prompt-IA_render_realista.txt): BVH na GPU, amostragem por importância, texturas PBR completas (cor, normal, rugosidade,
 * metal) com filtro anisotrópico, iluminação por HDRI e um filtro de redução de ruído que preserva as bordas; manter as configurações, a vista
 * com arrastar/zoom e a barra de 0 a 100 %.
 *
 * O QUE CAUSAVA O "BORRÃO" (diagnóstico da 297ª):
 *   1. texturas num atlas de 128 px por textura, amostradas sem mipmaps → desenho borrado de perto e serrilhado de longe;
 *   2. nenhum filtro de ruído: com poucas amostras/pixel o path tracing é granulado e precisa de centenas de amostras para limpar;
 *   3. mapeamento de tons ACES escurecendo/esmaecendo tudo, enquanto o 3D em tempo real não usa mapeamento de tons — o render parecia "lavado";
 *   4. a luz do céu só chegava por raios sorteados em cosseno (sem amostragem por importância) → muito ruído em interiores;
 *   5. o render dividia a placa de vídeo com o 3D, que continuava desenhando ~60 quadros por segundo.
 * O QUE MUDOU:
 *   • TEXTURAS NÍTIDAS: atlas de 256 px por textura (alta) ou 128 px (média), com MIPMAPS + filtro anisotrópico e nível de detalhe escolhido pela
 *     área do pixel na superfície (o mesmo critério da GPU no tempo real); mapas PBR: normal (relevo em espaço tangente, tangentes pelo
 *     triângulo), rugosidade (canal G) e metal (canal B), como no three.js.
 *   • ILUMINAÇÃO DE AMBIENTE com AMOSTRAGEM POR IMPORTÂNCIA: o céu do cenário (ou um HDRI .hdr carregado, lido aqui mesmo — formato Radiance
 *     RGBE com RLE, sem biblioteca) vira um mapa equirretangular; a luz é sorteada pela distribuição de brilho do mapa (CDF marginal +
 *     condicional, busca binária no shader) e combinada com a amostragem do material por MIS (heurística da potência).
 *   • FILTRO DE RUÍDO QUE PRESERVA BORDAS: À-trous guiado (Dammertz et al. 2010, a base do SVGF): no 1º toque de cada bloco são gravados a
 *     normal, a distância e a cor da superfície (albedo); o ruído é filtrado na luz "desmodulada" (cor ÷ albedo) com pesos que param nas bordas
 *     de normal, distância e brilho, e a textura é devolvida depois (× albedo) — o desenho das texturas não borra.
 *   • TONS "Neutro" (Khronos PBR Neutral, padrão): cores como no 3D em tempo real; só os brilhos acima de ~0,8 são comprimidos.
 *   • MOTOR "Rasterizado acumulado": o mesmo desenho do 3D em tempo real (todos os materiais e texturas do jogo), em blocos na resolução do
 *     render, com sorteio dentro do pixel (superamostragem) e o Sol sorteado num disco a cada amostra (sombras suaves) — em segundos.
 *   • "Pausar o 3D durante o render": o quadro do 3D deixa de ser desenhado e a placa de vídeo fica toda para o render.
 *   • CADA OPÇÃO LIGA E DESLIGA (caixa de marcar), inclusive as numéricas (meta de amostras, luz indireta, limite de brilho, exposição…).
 * JavaScript global puro; funciona em file:///. Sem dependências novas.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TW = 4096, TILE_PT = 128, TILE_RA = 1024, TILE_EX = 512, MAXLUZ = 16;
  const CHAVE_CFG = 'renderRealista297', CHAVE_ANT = 'renderRealista296';
  const PADRAO = {
    motor: 'pathtracing', camera: 'jogador', resolucao: 'fullhd',
    amostrasOn: true, amostras: 128, sppPassada: 1, jitter: true,
    indiretaOn: true, ricochetes: 4, roleta: true, reflexos: true, refracao: true,
    solOn: true, solK: 1, sombrasSuaves: true, ceuOn: true, ceuK: 1, ceuFonte: 'luzes', luzesCena: true,
    hdriOn: false, hdriK: 1, hdriRot: 0, hdriFundo: true,
    neblina: true, neblinaDens: 1, neblinaSol: true, neblinaSolK: 1,
    texturas: true, mapasPBR: true, texRes: 'alta',
    denoise: true, denoiseForca: 1,
    dof: false, abertura: 1.5, focoAuto: true, foco: 3,
    exposicaoOn: false, exposicao: 1, tons: 'neutro',
    limiteOn: true, limite: 12,
    fluidez: 'equilibrada', pausar3D: false,
    distancia: 80, triangulos: 400000,
  };
  const RES = { hd: [1280, 720, 'HD 1280 × 720'], fullhd: [1920, 1080, 'Full HD 1920 × 1080'], qhd: [2560, 1440, '2K 2560 × 1440'], uhd: [3840, 2160, '4K 3840 × 2160'], tela: [0, 0, 'Tamanho da tela do 3D'], camera: [0, 0, 'Resolução da câmera escolhida'] };
  const FLUIDEZ = { maxima: [55, 'Máxima (o 3D quase não sente)'], equilibrada: [40, 'Equilibrada'], rapida: [20, 'Render mais rápido (3D mais lento)'] };
  const cfgLer = () => { try { const v = localStorage.getItem(CHAVE_CFG); return Object.assign({}, PADRAO, JSON.parse(v || '{}')); } catch (e) { return Object.assign({}, PADRAO); } };
  const cfgGravar = (c) => { try { localStorage.setItem(CHAVE_CFG, JSON.stringify(c)); localStorage.removeItem(CHAVE_ANT); } catch (e) { /* ignora */ } };
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { duration: 2600, type: t }); } catch (e) { /* ignora */ } };
  let HDRI = null;   /* { nome, w, h, data: Float32Array RGB } — arquivo .hdr carregado nesta sessão */

  /* ═════════════════════════════════════ SHADERS ═════════════════════════════════════ */
  const VERT = 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const FRAG_PT = `
precision highp float; precision highp int; precision highp sampler2D;
#define PI 3.14159265359
uniform sampler2D uTri; uniform sampler2D uBvh; uniform sampler2D uMat; uniform sampler2D uAtlas;
uniform float uNcel; uniform float uCelPx; uniform bool uTexOn; uniform bool uPbrOn;
uniform vec2 uRes; uniform int uSample; uniform int uSpp;
uniform vec3 uCamPos; uniform vec3 uCamR; uniform vec3 uCamU; uniform vec3 uCamF; uniform float uTanH; uniform float uAspect;
uniform float uAperture; uniform float uFocus; uniform bool uJitter;
uniform int uBounces; uniform bool uRefl; uniform bool uRefr; uniform bool uRoleta;
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uSunCos;
uniform sampler2D uEnv; uniform sampler2D uEnvC; uniform sampler2D uEnvM; uniform ivec2 uEnvSz; uniform float uEnvK; uniform float uEnvRot; uniform bool uEnvOn;
uniform vec3 uBgZen; uniform vec3 uBgHor; uniform vec3 uBgGnd; uniform bool uBgEnv; uniform float uBgK; uniform bool uBgRefl;
uniform bool uFog; uniform int uFogTipo; uniform float uFogA; uniform float uFogB; uniform float uFogDens; uniform vec3 uFogCol; uniform bool uFogSun; uniform float uFogSunK;
uniform int uNL; uniform vec4 uLPos[${MAXLUZ}]; uniform vec4 uLCol[${MAXLUZ}]; uniform vec4 uLDir[${MAXLUZ}];
uniform float uClamp;
out highp vec4 fragOut;
uint seed;
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(){ seed = pcg(seed); return float(seed) * (1.0 / 4294967296.0); }
vec4 tf(sampler2D s, int i){ return texelFetch(s, ivec2(i & 4095, i >> 12), 0); }
vec3 s2l(vec3 c){ return pow(max(c, vec3(0.0)), vec3(2.2)); }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void onb(vec3 n, out vec3 t, out vec3 b){ float s = n.z >= 0.0 ? 1.0 : -1.0; float a = -1.0 / (s + n.z); float bb = n.x * n.y * a; t = vec3(1.0 + s * n.x * n.x * a, s * bb, -s * n.x); b = vec3(bb, s + n.y * n.y * a, -n.y); }
vec3 cosDir(vec3 n){ float u = rnd(), v = rnd(); float r = sqrt(u), ph = 2.0 * PI * v; vec3 t, b; onb(n, t, b); return normalize(t * r * cos(ph) + b * r * sin(ph) + n * sqrt(max(0.0, 1.0 - u))); }
vec3 coneDir(vec3 n, float cmax){ float z = 1.0 - rnd() * (1.0 - cmax), ph = 2.0 * PI * rnd(), r = sqrt(max(0.0, 1.0 - z * z)); vec3 t, b; onb(n, t, b); return normalize(t * r * cos(ph) + b * r * sin(ph) + n * z); }
vec3 ggxH(vec3 n, float a){ float u = rnd(), v = rnd(); float ph = 2.0 * PI * u; float ct = sqrt((1.0 - v) / (1.0 + (a * a - 1.0) * v)); float st = sqrt(max(0.0, 1.0 - ct * ct)); vec3 t, b; onb(n, t, b); return normalize(t * st * cos(ph) + b * st * sin(ph) + n * ct); }
float D_GGX(float NoH, float a){ float a2 = a * a; float d = NoH * NoH * (a2 - 1.0) + 1.0; return a2 / (PI * d * d + 1e-7); }
float G1(float NoX, float a){ float k = a * 0.5; return NoX / (NoX * (1.0 - k) + k); }
vec3 FS(vec3 F0, float c){ return F0 + (1.0 - F0) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }
/* atlas: célula c (uNcel por linha), coordenada f (repete), nível de detalhe lod (mipmaps); o recuo da borda cresce com o nível */
vec4 atl(float cell, vec2 f, bool flipV, float lod){
  f = fract(f); if (flipV) f.y = 1.0 - f.y; float ins = (0.5 * exp2(lod) + 0.5) / uCelPx; f = clamp(f, vec2(ins), vec2(1.0 - ins));
  int c = int(cell + 0.5), nc = int(uNcel + 0.5); vec2 o = vec2(float(c - (c / nc) * nc), uNcel - 1.0 - float(c / nc)) / uNcel;
  return textureLod(uAtlas, o + f / uNcel, lod);
}
vec2 uvMat(vec2 uv, vec4 m3, vec4 m4){ return vec2(m3.x * uv.x + m3.y * uv.y + m3.z, m4.x * uv.x + m4.y * uv.y + m4.z); }
/* nível de detalhe: lado do pixel na superfície (m) × texels por metro da textura naquele triângulo */
float lodDe(float t, float tpm, int b){ float fp = b == 0 ? t * 2.0 * uTanH / uRes.y : 0.004 + t * 0.01; return clamp(log2(max(1e-6, fp * tpm)), 0.0, 4.0); }
bool triHit(vec3 ro, vec3 rd, vec3 a, vec3 b, vec3 c, out float t, out float u, out float v){
  vec3 e1 = b - a, e2 = c - a, p = cross(rd, e2); float det = dot(e1, p); if (abs(det) < 1e-12) return false; float id = 1.0 / det;
  vec3 s = ro - a; u = dot(s, p) * id; if (u < 0.0 || u > 1.0) return false; vec3 q = cross(s, e1); v = dot(rd, q) * id; if (v < 0.0 || u + v > 1.0) return false;
  t = dot(e2, q) * id; return t > 1e-5;
}
float boxHit(vec3 ro, vec3 inv, vec3 mn, vec3 mx, float tmax){ vec3 t0 = (mn - ro) * inv, t1 = (mx - ro) * inv; vec3 a = min(t0, t1), b = max(t0, t1); float tn = max(max(a.x, a.y), max(a.z, 0.0)), tf2 = min(min(b.x, b.y), min(b.z, tmax)); return tn <= tf2 ? tn : 1e30; }
bool alfaPassa(int tri, float u, float v){
  if (!uTexOn) return false;
  vec4 t1 = tf(uTri, tri * 8 + 1); if (t1.w < 0.0) return false;
  int mi = int(tf(uTri, tri * 8).w); vec4 m3 = tf(uMat, mi * 6 + 3), m4 = tf(uMat, mi * 6 + 4);
  vec4 t6 = tf(uTri, tri * 8 + 6), t7 = tf(uTri, tri * 8 + 7); vec2 uv = (1.0 - u - v) * t6.xy + u * t6.zw + v * t7.xy;
  int fl = int(m3.w + 0.5); return atl(t1.w, uvMat(uv, m3, m4), (fl & 2) != 0, 1.0).a < m4.w;
}
vec4 trace(vec3 ro, vec3 rd, float tmax, out int triOut){
  vec3 inv = 1.0 / vec3(abs(rd.x) > 1e-9 ? rd.x : 1e-9, abs(rd.y) > 1e-9 ? rd.y : 1e-9, abs(rd.z) > 1e-9 ? rd.z : 1e-9);
  float best = tmax; float bu = 0.0, bv = 0.0; triOut = -1;
  int stack[48]; int sp = 0; stack[sp++] = 0;
  for (int it = 0; it < 6000; it++) {
    if (sp == 0) break; int node = stack[--sp];
    vec4 n0 = tf(uBvh, node * 2), n1 = tf(uBvh, node * 2 + 1);
    if (boxHit(ro, inv, n0.xyz, n1.xyz, best) >= 1e29) continue;
    if (n1.w < 0.0) {
      int st = int(n0.w), cnt = int(-n1.w);
      for (int k = 0; k < 8; k++) { if (k >= cnt) break; int tri = st + k; vec3 a = tf(uTri, tri * 8).xyz, b = tf(uTri, tri * 8 + 1).xyz, c = tf(uTri, tri * 8 + 2).xyz; float t, u, v;
        if (triHit(ro, rd, a, b, c, t, u, v) && t < best) { if (alfaPassa(tri, u, v)) continue; best = t; bu = u; bv = v; triOut = tri; } }
    } else {
      int code = int(n0.w + 0.5); int l = code / 4, ax = code - l * 4, r = int(n1.w + 0.5);
      bool neg = (ax == 0 ? rd.x : ax == 1 ? rd.y : rd.z) < 0.0;
      if (sp < 46) { stack[sp++] = neg ? l : r; stack[sp++] = neg ? r : l; }
    }
  }
  return vec4(best, bu, bv, 0.0);
}
vec3 shadow(vec3 ro, vec3 rd, float tmax){
  vec3 inv = 1.0 / vec3(abs(rd.x) > 1e-9 ? rd.x : 1e-9, abs(rd.y) > 1e-9 ? rd.y : 1e-9, abs(rd.z) > 1e-9 ? rd.z : 1e-9);
  vec3 at = vec3(1.0); int stack[48]; int sp = 0; stack[sp++] = 0;
  for (int it = 0; it < 6000; it++) {
    if (sp == 0) break; int node = stack[--sp];
    vec4 n0 = tf(uBvh, node * 2), n1 = tf(uBvh, node * 2 + 1);
    if (boxHit(ro, inv, n0.xyz, n1.xyz, tmax) >= 1e29) continue;
    if (n1.w < 0.0) {
      int st = int(n0.w), cnt = int(-n1.w);
      for (int k = 0; k < 8; k++) { if (k >= cnt) break; int tri = st + k; vec4 A = tf(uTri, tri * 8), B = tf(uTri, tri * 8 + 1), C = tf(uTri, tri * 8 + 2); float t, u, v;
        if (triHit(ro, rd, A.xyz, B.xyz, C.xyz, t, u, v) && t < tmax) { if (alfaPassa(tri, u, v)) continue;
          if (C.w > 0.5) { int mi = int(A.w); vec4 m0 = tf(uMat, mi * 6), m2 = tf(uMat, mi * 6 + 2); at *= m2.x > 0.0 ? mix(vec3(1.0), m0.rgb, 0.35) * 0.92 : vec3(1.0 - m2.z); if (lum(at) < 0.01) return vec3(0.0); }
          else return vec3(0.0); } }
    } else { int code = int(n0.w + 0.5); int l = code / 4; int r = int(n1.w + 0.5); if (sp < 46) { stack[sp++] = l; stack[sp++] = r; } }
  }
  return at;
}
/* ── ambiente (céu do cenário ou HDRI) equirretangular: rgb = brilho, a = densidade de probabilidade por área do mapa ── */
vec2 dirUV(vec3 d){ return vec2(fract(atan(d.z, d.x) * (0.5 / PI) + 0.5 + uEnvRot), acos(clamp(d.y, -1.0, 1.0)) / PI); }
vec3 uvDir(vec2 uv){ float ph = (uv.x - 0.5 - uEnvRot) * 2.0 * PI, th = uv.y * PI; return vec3(sin(th) * cos(ph), cos(th), sin(th) * sin(ph)); }
vec3 envL(vec3 d){ return uEnvOn ? texture(uEnv, dirUV(d)).rgb * uEnvK : vec3(0.0); }
float envPdf(vec3 d){ vec2 uv = dirUV(d); float st = sin(uv.y * PI); if (st < 1e-4) return 0.0; ivec2 p = clamp(ivec2(uv * vec2(uEnvSz)), ivec2(0), uEnvSz - 1); return texelFetch(uEnv, p, 0).a / (2.0 * PI * PI * st); }
vec3 envAmostra(out float pdf){
  float u1 = rnd(), u2 = rnd(); int lo = 0, hi = uEnvSz.y - 1;
  for (int s = 0; s < 14; s++) { if (lo >= hi) break; int m = (lo + hi) / 2; if (texelFetch(uEnvM, ivec2(m, 0), 0).r < u1) lo = m + 1; else hi = m; }
  int j = lo; lo = 0; hi = uEnvSz.x - 1;
  for (int s = 0; s < 14; s++) { if (lo >= hi) break; int m = (lo + hi) / 2; if (texelFetch(uEnvC, ivec2(m, j), 0).r < u2) lo = m + 1; else hi = m; }
  vec2 uv = (vec2(float(lo), float(j)) + vec2(rnd(), rnd())) / vec2(uEnvSz);
  vec3 d = uvDir(uv); pdf = envPdf(d); return d;
}
vec3 fundo(vec3 d){ if (uBgEnv) return texture(uEnv, dirUV(d)).rgb * uBgK; float y = d.y; return y >= 0.0 ? mix(uBgHor, uBgZen, pow(y, 0.6)) : mix(uBgHor, uBgGnd, pow(min(1.0, -y * 4.0), 0.5)); }
float fogF(float s){ float d = s * uFogDens; if (uFogTipo == 0) return clamp((d - uFogA) / max(1e-3, uFogB - uFogA), 0.0, 1.0); float x = uFogA * d; return 1.0 - exp(-x * x); }
float fogD(float s){ float d = s * uFogDens; if (uFogTipo == 0) return (d > uFogA && d < uFogB) ? uFogDens / max(1e-3, uFogB - uFogA) : 0.0; float x = uFogA * d; return 2.0 * uFogA * uFogA * d * uFogDens * exp(-x * x); }
float hg(float c, float g){ float g2 = g * g; return (1.0 - g2) / (4.0 * PI * pow(max(1e-4, 1.0 + g2 - 2.0 * g * c), 1.5)); }
vec3 brdf(vec3 N, vec3 V, vec3 L, vec3 alb, float rough, float metal){
  float NoL = dot(N, L), NoV = max(dot(N, V), 1e-4); if (NoL <= 0.0) return vec3(0.0);
  if (!uRefl) return alb / PI * NoL;
  vec3 F0 = mix(vec3(0.04), alb, metal), H = normalize(V + L); float NoH = max(dot(N, H), 0.0), VoH = max(dot(V, H), 0.0), a = max(rough * rough, 0.02);
  vec3 F = FS(F0, VoH); vec3 spec = D_GGX(NoH, a) * G1(NoV, a) * G1(NoL, a) * F / (4.0 * NoV * NoL + 1e-4);
  return (alb * (1.0 - metal) * (1.0 - F) / PI + spec) * NoL;
}
vec3 luzDireta(vec3 p, vec3 N, vec3 Ng, vec3 V, vec3 alb, float rough, float metal, float pEsp){
  vec3 L0 = vec3(0.0);
  if (uSunCol.r + uSunCol.g + uSunCol.b > 0.0) { vec3 Ls = coneDir(uSunDir, uSunCos); if (dot(N, Ls) > 0.0 && dot(Ng, Ls) > -0.05) { vec3 vis = shadow(p + Ng * 2e-3, Ls, 1e30); if (vis.r + vis.g + vis.b > 0.0) L0 += brdf(N, V, Ls, alb, rough, metal) * uSunCol * vis; } }
  /* céu/HDRI por amostragem por importância, com MIS (heurística da potência) contra a amostragem difusa */
  if (uEnvOn) { float pe; vec3 Le = envAmostra(pe); float NoL = dot(N, Le); if (NoL > 0.0 && pe > 1e-6 && dot(Ng, Le) > 0.0) { vec3 vis = shadow(p + Ng * 2e-3, Le, 1e30); if (vis.r + vis.g + vis.b > 0.0) { float pb = (1.0 - pEsp) * NoL / PI; float w = pe * pe / (pe * pe + pb * pb); L0 += brdf(N, V, Le, alb, rough, metal) * envL(Le) * vis * (w / pe); } } }
  if (uNL > 0) { int i = min(int(rnd() * float(uNL)), uNL - 1); vec3 lp = uLPos[i].xyz + (vec3(rnd(), rnd(), rnd()) - 0.5) * 0.06; vec3 dl = lp - p; float d2 = max(dot(dl, dl), 1e-4), d = sqrt(d2); vec3 L = dl / d;
    float rng = uLPos[i].w; float win = rng > 0.0 ? pow(clamp(1.0 - pow(d / rng, 4.0), 0.0, 1.0), 2.0) : 1.0;
    float sp = uLDir[i].w > -1.5 ? smoothstep(uLDir[i].w, uLCol[i].w, dot(-L, uLDir[i].xyz)) : 1.0;
    if (win * sp > 0.0 && dot(N, L) > 0.0) { vec3 vis = shadow(p + Ng * 2e-3, L, d - 0.03); L0 += brdf(N, V, L, alb, rough, metal) * uLCol[i].rgb * (win * sp / d2) * vis * float(uNL); } }
  return L0;
}
/* material no ponto atingido: cor com textura + mapas PBR (normal, rugosidade, metal) */
struct Sup { vec3 alb; float rough; float metal; vec3 N; vec3 Ng; bool entrando; vec3 em; float trans; float ior; float opac; int fl; };
Sup superficie(int tri, vec4 h, vec3 ro, vec3 rd, int b){
  Sup S; vec4 A = tf(uTri, tri * 8), B = tf(uTri, tri * 8 + 1), C = tf(uTri, tri * 8 + 2);
  vec4 n0 = tf(uTri, tri * 8 + 3), n1 = tf(uTri, tri * 8 + 4), n2 = tf(uTri, tri * 8 + 5);
  float w = 1.0 - h.y - h.z; vec3 p = ro + rd * h.x;
  vec3 e1 = B.xyz - A.xyz, e2 = C.xyz - A.xyz, cr = cross(e1, e2); S.Ng = normalize(cr); S.entrando = dot(S.Ng, rd) < 0.0; if (!S.entrando) S.Ng = -S.Ng;
  vec3 N = normalize(w * n0.xyz + h.y * n1.xyz + h.z * n2.xyz); if (dot(N, N) < 0.5 || any(isnan(N))) N = S.Ng; if (dot(N, S.Ng) < 0.0) N = -N;
  int mi = int(A.w); vec4 m0 = tf(uMat, mi * 6), m1 = tf(uMat, mi * 6 + 1), m2 = tf(uMat, mi * 6 + 2), m3 = tf(uMat, mi * 6 + 3), m4 = tf(uMat, mi * 6 + 4), m5 = tf(uMat, mi * 6 + 5);
  S.fl = int(m3.w + 0.5); S.alb = m0.rgb; S.rough = clamp(m0.a, 0.02, 1.0); S.metal = m1.a; S.em = m1.rgb; S.trans = m2.x; S.ior = max(1.01, m2.y); S.opac = m2.z;
  bool flip = (S.fl & 2) != 0;
  if (uTexOn && m2.w >= 0.0) {
    if ((S.fl & 4) != 0) { vec3 bw = pow(abs(N), vec3(4.0)); bw /= max(1e-4, bw.x + bw.y + bw.z); vec3 q = p * m3.x; float ld = lodDe(h.x, uCelPx * m3.x, b);
      S.alb *= s2l(atl(m2.w, q.zy, false, ld).rgb * bw.x + atl(m2.w, q.xz, false, ld).rgb * bw.y + atl(m2.w, q.xy, false, ld).rgb * bw.z) * m3.y; }
    else {
      vec4 t6 = tf(uTri, tri * 8 + 6), t7 = tf(uTri, tri * 8 + 7); vec2 u0 = uvMat(t6.xy, m3, m4), u1 = uvMat(t6.zw, m3, m4), u2 = uvMat(t7.xy, m3, m4), uv = w * u0 + h.y * u1 + h.z * u2;
      vec2 d1 = u1 - u0, d2 = u2 - u0; float aUV = abs(d1.x * d2.y - d1.y * d2.x), aW = length(cr); float tpm = uCelPx * sqrt(aUV / max(1e-12, aW)); float ld = lodDe(h.x, tpm, b);
      S.alb *= s2l(atl(m2.w, uv, flip, ld).rgb);
      if (uPbrOn) {
        if (m5.y >= 0.0) S.rough = clamp(S.rough * atl(m5.y, uv, flip, ld).g, 0.02, 1.0);
        if (m5.z >= 0.0) S.metal = clamp(S.metal * atl(m5.z, uv, flip, ld).b, 0.0, 1.0);
        if (m5.x >= 0.0) {   /* normal map em espaço tangente (tangentes pelo triângulo) */
          float det = d1.x * d2.y - d1.y * d2.x; if (abs(det) > 1e-12) {
            float r = 1.0 / det; vec3 Tg = normalize((e1 * d2.y - e2 * d1.y) * r), Bt = normalize((e2 * d1.x - e1 * d2.x) * r); if (flip) Bt = -Bt;
            Tg = normalize(Tg - N * dot(N, Tg)); Bt = normalize(cross(N, Tg)) * sign(dot(cross(N, Tg), Bt) + 1e-6);
            vec3 tn = atl(m5.x, uv, flip, ld).xyz * 2.0 - 1.0; tn.xy *= m5.w; vec3 Nn = normalize(Tg * tn.x + Bt * tn.y + N * max(0.05, tn.z));
            if (dot(Nn, S.Ng) > 0.05) N = Nn;
          } }
      }
    }
  }
  S.N = N; return S;
}
vec3 caminho(vec3 ro, vec3 rd){
  vec3 L = vec3(0.0), thr = vec3(1.0); bool soEspecular = true, ultDif = false; float pbUlt = 0.0; int b = 0;
  for (int it = 0; it < 40; it++) {
    if (b > uBounces) break;
    int tri; vec4 h = trace(ro, rd, 1e30, tri);
    if (uFog && tri >= 0) {
      float f = fogF(h.x);
      if (f > 0.0) {
        vec3 add = uFogCol * (uFogSun ? 0.75 : 1.0) * f;
        if (uFogSun) { float tl = uFogTipo == 0 ? min(h.x, uFogB / uFogDens) : h.x; float s = rnd() * tl; vec3 Ls = coneDir(uSunDir, uSunCos); vec3 vis = shadow(ro + rd * s, Ls, 1e30); add += uSunCol * vis * hg(dot(rd, Ls), 0.6) * uFogSunK * 4.0 * fogD(s) * tl; }
        L += thr * add; thr *= 1.0 - f; if (f >= 0.999) break;
      }
    }
    if (tri < 0) {
      if (b == 0 && soEspecular) L += thr * fundo(rd);   /* o fundo visto direto pela câmera (ou através de vidro) */
      else if (soEspecular && uBgRefl) L += thr * fundo(rd);   /* reflexo nítido do fundo só quando o fundo é a própria luz (HDRI / "cor do fundo") */
      else if (ultDif && uEnvOn) { float pe = envPdf(rd); L += thr * envL(rd) * (pbUlt * pbUlt / (pbUlt * pbUlt + pe * pe + 1e-12)); }   /* MIS: parte da amostragem do material */
      else L += thr * envL(rd);
      break;
    }
    Sup S = superficie(tri, h, ro, rd, b);
    vec3 p = ro + rd * h.x, N = S.N, Ng = S.Ng, V = -rd;
    if (S.opac < 0.999 && S.trans <= 0.0 && rnd() > S.opac) { ro = p + rd * 1e-3; continue; }
    L += thr * S.em;
    if (S.trans > 0.0) {
      vec3 Nm = S.rough > 0.08 ? ggxH(N, S.rough * S.rough) : N; if (dot(Nm, V) <= 0.0) Nm = N;
      float ci = clamp(dot(Nm, V), 0.0, 1.0), r0 = (1.0 - S.ior) / (1.0 + S.ior); r0 *= r0; float F = uRefl ? r0 + (1.0 - r0) * pow(1.0 - ci, 5.0) : 0.0;
      if (rnd() < F) { rd = reflect(rd, Nm); ro = p + Ng * 1e-3; }
      else if ((S.fl & 1) != 0 || !uRefr) { ro = p - Ng * 1e-3; thr *= mix(vec3(1.0), S.alb, S.trans * 0.35) * 0.96; }
      else { float eta = S.entrando ? 1.0 / S.ior : S.ior; vec3 rr = refract(rd, Nm, eta); if (dot(rr, rr) < 0.5) { rd = reflect(rd, Nm); ro = p + Ng * 1e-3; } else { rd = normalize(rr); ro = p - Ng * 1e-3; thr *= mix(vec3(1.0), S.alb, S.trans * 0.5); } }
      continue;
    }
    float NoV = max(dot(N, V), 1e-4);
    vec3 F0 = mix(vec3(0.04), S.alb, S.metal); float pEsp = uRefl ? clamp(mix(lum(FS(F0, NoV)), 1.0, S.metal), 0.0, 1.0) : 0.0; if (uRefl && S.metal < 0.5) pEsp = clamp(pEsp, 0.04, 0.9);
    L += thr * luzDireta(p, N, Ng, V, S.alb, S.rough, S.metal, pEsp);
    if (b >= uBounces) break;   /* sem luz indireta: só a direta deste ponto */
    if (rnd() < pEsp) {
      float a = max(S.rough * S.rough, 0.002); vec3 H = ggxH(N, a); vec3 Ld = reflect(rd, H); float NoL = dot(N, Ld); if (NoL <= 0.0 || dot(Ng, Ld) <= 0.0) break;
      float NoH = max(dot(N, H), 1e-4), VoH = max(dot(V, H), 1e-4); vec3 F = FS(F0, VoH);
      thr *= F * G1(NoV, a) * G1(NoL, a) * VoH / (NoV * NoH) / pEsp; rd = Ld; ultDif = false; if (S.rough > 0.25) soEspecular = false;
    } else {
      rd = cosDir(N); if (dot(rd, Ng) <= 0.0) rd = Ng; thr *= (uRefl ? S.alb * (1.0 - S.metal) : S.alb) / max(1e-3, 1.0 - pEsp); soEspecular = false; ultDif = true; pbUlt = (1.0 - pEsp) * max(dot(N, rd), 0.0) / PI;
    }
    ro = p + Ng * 1e-3; b++;
    if (uRoleta && b >= 3) { float q = clamp(max(thr.r, max(thr.g, thr.b)), 0.05, 0.95); if (rnd() > q) break; thr /= q; }
    if (max(thr.r, max(thr.g, thr.b)) < 1e-4) break;
  }
  return L;
}
void main(){
#if MODO == 0
  vec3 soma = vec3(0.0);
  for (int k = 0; k < 16; k++) {
    if (k >= uSpp) break;
    seed = pcg(uint(gl_FragCoord.x) + pcg(uint(gl_FragCoord.y) + pcg(uint(uSample * 16 + k) * 9781u)));
    vec2 j = uJitter ? vec2(rnd(), rnd()) : vec2(0.5);
    vec2 ndc = ((floor(gl_FragCoord.xy) + j) / uRes) * 2.0 - 1.0;
    vec3 dir = normalize(uCamF + uCamR * ndc.x * uTanH * uAspect + uCamU * ndc.y * uTanH), ro = uCamPos;
    if (uAperture > 0.0) { vec3 fp = ro + dir * (uFocus / max(1e-3, dot(dir, uCamF))); float r = sqrt(rnd()) * uAperture, ph = 2.0 * PI * rnd(); ro += uCamR * r * cos(ph) + uCamU * r * sin(ph); dir = normalize(fp - ro); }
    vec3 c = caminho(ro, dir); if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
    float l = lum(c); if (l > uClamp) c *= uClamp / l;
    soma += c;
  }
  fragOut = vec4(soma, float(uSpp));
#else
  /* guias do filtro de ruído (1º toque no centro do pixel): MODO 1 = normal + distância; MODO 2 = cor da superfície (albedo) */
  seed = pcg(uint(gl_FragCoord.x) * 3u + pcg(uint(gl_FragCoord.y)));
  vec2 ndc = (floor(gl_FragCoord.xy) + 0.5) / uRes * 2.0 - 1.0;
  vec3 dir = normalize(uCamF + uCamR * ndc.x * uTanH * uAspect + uCamU * ndc.y * uTanH), ro = uCamPos;
  int tri; vec4 h = trace(ro, dir, 1e30, tri);
  for (int it = 0; it < 6; it++) {   /* atravessa vidro fino para guiar pelo que se vê atrás dele */
    if (tri < 0) break; Sup S0 = superficie(tri, h, ro, dir, 0); if (!(S0.trans > 0.0 && (S0.fl & 1) != 0)) break; ro = ro + dir * h.x + dir * 1e-3; h = trace(ro, dir, 1e30, tri);
  }
  if (tri < 0) { fragOut = MODO == 1 ? vec4(0.0, 0.0, 0.0, -1.0) : vec4(1.0); }
  else { Sup S = superficie(tri, h, ro, dir, 0);
#if MODO == 1
    fragOut = vec4(S.N, h.x);
#else
    vec3 a = S.trans > 0.0 ? vec3(1.0) : mix(S.alb, vec3(max(S.alb.r, max(S.alb.g, S.alb.b))), S.metal * 0.5); fragOut = vec4(max(a, vec3(0.02)), 1.0);
#endif
  }
#endif
}`;
  /* filtro À-trous guiado (5×5, passos 1, 2, 4, 8, 16) na luz desmodulada (cor ÷ albedo) */
  const FRAG_ATROUS = `
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uCor; uniform sampler2D uAcc; uniform sampler2D uN; uniform sampler2D uA; uniform int uPasso; uniform bool uPrimeiro; uniform float uSig; uniform ivec2 uTam;
out highp vec4 fragOut;
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 entra(ivec2 q){ if (!uPrimeiro) return texelFetch(uCor, q, 0).rgb; vec4 a = texelFetch(uAcc, q, 0); vec3 c = a.a > 0.0 ? a.rgb / a.a : vec3(0.0); return c / max(texelFetch(uA, q, 0).rgb, vec3(0.02)); }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); vec3 c0 = entra(p); vec4 n0 = texelFetch(uN, p, 0);
  if (n0.w < 0.0) { fragOut = vec4(c0, 1.0); return; }
  float l0 = lum(c0); vec3 s = vec3(0.0); float ws = 0.0; float k[3] = float[3](0.375, 0.25, 0.0625);
  for (int dy = -2; dy <= 2; dy++) for (int dx = -2; dx <= 2; dx++) {
    ivec2 q = p + ivec2(dx, dy) * uPasso; if (q.x < 0 || q.y < 0 || q.x >= uTam.x || q.y >= uTam.y) continue;
    vec4 nq = texelFetch(uN, q, 0); if (nq.w < 0.0) continue; vec3 cq = entra(q);
    float wn = pow(max(0.0, dot(n0.xyz, nq.xyz)), 64.0);
    float wz = exp(-abs(n0.w - nq.w) / (0.015 * n0.w * float(uPasso) + 1e-3));
    float wl = exp(-abs(l0 - lum(cq)) / (uSig * (0.5 * (l0 + lum(cq)) + 0.05) * sqrt(float(uPasso)) + 1e-4));
    float w = k[abs(dx)] * k[abs(dy)] * wn * wz * wl; s += cq * w; ws += w;
  }
  fragOut = vec4(ws > 1e-8 ? s / ws : c0, 1.0);
}`;
  /* soma de um bloco do motor rasterizado no acumulador */
  const FRAG_SOMA = `
precision highp float; precision highp sampler2D;
uniform sampler2D uTmp; uniform vec2 uOrig; uniform vec2 uTile;
out highp vec4 fragOut;
void main(){ vec2 q = (gl_FragCoord.xy - uOrig) / uTile; fragOut = vec4(texture(uTmp, q).rgb, 1.0); }`;
  const FRAG_TOM = `
precision highp float; precision highp sampler2D;
uniform sampler2D uAcc; uniform sampler2D uDen; uniform sampler2D uA; uniform sampler2D uN; uniform bool uUsaDen; uniform vec2 uOrig; uniform float uExp; uniform int uTom;
out highp vec4 fragOut;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
/* "Neutro": compressão de brilhos do Khronos PBR Neutral SEM o "pé" (o desconto de até 0,04 nos escuros afundava as sombras e deixava o render
   mais escuro que o 3D em tempo real, que não usa mapeamento de tons) — abaixo de 0,76 a cor é idêntica à do 3D. */
vec3 neutro(vec3 c){ float pk = max(c.r, max(c.g, c.b)); const float sc = 0.76; if (pk < sc) return c;
  const float d = 1.0 - sc; float np = 1.0 - d * d / (pk + d - sc); c *= np / pk; float g = 1.0 - 1.0 / (0.15 * (pk - np) + 1.0); return mix(c, vec3(np), g); }
vec3 srgb(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
void main(){
  ivec2 p = ivec2(uOrig) + ivec2(gl_FragCoord.xy);
  vec4 s = texelFetch(uAcc, p, 0); vec3 c = s.a > 0.0 ? s.rgb / s.a : vec3(0.0);
  if (uUsaDen && texelFetch(uN, p, 0).w >= 0.0) c = texelFetch(uDen, p, 0).rgb * max(texelFetch(uA, p, 0).rgb, vec3(0.02));
  c *= uExp;
  if (uTom == 0) c = neutro(c); else if (uTom == 1) c = aces(c * 0.8); else if (uTom == 2) c = c / (1.0 + c);
  fragOut = vec4(srgb(c), 1.0);
}`;

  /* ═════════════════════════════════════ FOTOGRAFIA DA CENA ═════════════════════════════════════ */
  function corLin(T, c) { return c ? new T.Color().copy(c) : new T.Color(1, 1, 1); }
  function escolherMalhas(eng, cam, cfg) {
    const T = eng.THREE, out = [], fr = new T.Frustum(), mm = new T.Matrix4(), sph = new T.Sphere(), cp = cam.position;
    const c2 = cam.clone(); c2.far = 400; c2.updateProjectionMatrix(); mm.multiplyMatrices(c2.projectionMatrix, c2.matrixWorldInverse); fr.setFromProjectionMatrix(mm);
    eng.scene.updateMatrixWorld();
    eng.scene.traverseVisible((o) => {
      if (!o.isMesh || o.isSprite || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      if (o.layers && cam.layers && !o.layers.test(cam.layers)) return;   /* [297ª] o que a câmera do 3D não desenha (ex.: o corpo do personagem em 1ª pessoa) */
      const ud = o.userData || {}; if (ud.gizmo || ud.helper || ud.semRender || ud.hudOnly || ud.rr296Ignorar || ud.escGuia297) return;
      let p = o.parent; while (p) { if (p.userData && (p.userData.escGuia297 || p.userData.rr296Ignorar)) return; p = p.parent; }
      const mats = Array.isArray(o.material) ? o.material : [o.material]; if (!mats.some((m) => m && m.visible !== false && !m.wireframe && m.colorWrite !== false && !(m.opacity <= 0.001) && !(m.transparent && m.opacity < 0.02))) return;
      const m0 = mats[0]; if (m0 && (m0.isShaderMaterial || m0.isRawShaderMaterial) && (m0.side === T.BackSide || (m0.transparent && m0.depthWrite === false))) return;
      const g = o.geometry; try { if (o.isInstancedMesh) { if (!o.boundingSphere && o.computeBoundingSphere) o.computeBoundingSphere(); } else if (!g.boundingSphere) g.computeBoundingSphere(); } catch (e) { /* ignora */ }
      const bs = o.isInstancedMesh && o.boundingSphere ? o.boundingSphere : g.boundingSphere; if (!bs) return;
      sph.copy(bs); sph.applyMatrix4(o.matrixWorld);
      if (sph.radius > 5000 && m0 && m0.side === T.BackSide) return;
      const dist = Math.max(0, sph.center.distanceTo(cp) - sph.radius);
      if (!(dist <= cfg.distancia || (dist <= 400 && fr.intersectsSphere(sph)))) return;
      const nt = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
      out.push({ o, dist, nt });
    });
    out.sort((a, b) => a.dist - b.dist);
    let soma = 0; const sel = []; for (const e of out) { if (soma + e.nt > cfg.triangulos) continue; soma += e.nt; sel.push(e); }
    return { sel, total: soma, descartadas: out.length - sel.length };
  }
  /** materiais → tabela (6 texels por material) + atlas de texturas (cor, normal, rugosidade, metal) */
  function criarRegistroMateriais(eng, cfg) {
    const CELL = cfg.texRes === 'media' ? 128 : 256, NCEL = 16, ATL = CELL * NCEL, MAXCEL = NCEL * NCEL;
    const T = eng.THREE, lista = [], porChave = new Map(), atlasCv = document.createElement('canvas'); atlasCv.width = atlasCv.height = ATL;
    const ag = atlasCv.getContext('2d'); ag.fillStyle = '#ffffff'; ag.fillRect(0, 0, ATL, ATL);
    const celulas = new Map(); let nCel = 0, branca = -1;
    const celulaBranca = () => { if (branca < 0 && nCel < MAXCEL) branca = nCel++; return branca; };   /* o atlas começa branco */
    function celulaDe(tex) {
      if (!cfg.texturas || !tex || !tex.image) return -1; if (celulas.has(tex.uuid)) return celulas.get(tex.uuid); if (nCel >= MAXCEL) return -1;
      let img = tex.image; const cx = (nCel % NCEL) * CELL, cy = Math.floor(nCel / NCEL) * CELL;
      try {
        if (img.data && img.width && img.height && !(img instanceof HTMLCanvasElement)) {
          const dd = img.data; if (!(dd instanceof Uint8Array || dd instanceof Uint8ClampedArray) || dd.length < img.width * img.height * 4) { celulas.set(tex.uuid, -1); return -1; }
          const tc = document.createElement('canvas'); tc.width = img.width; tc.height = img.height; tc.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(dd.buffer, dd.byteOffset, img.width * img.height * 4), img.width, img.height), 0, 0); img = tc;
        }
        if (!(img.width || img.videoWidth)) { celulas.set(tex.uuid, -1); return -1; }
        const tst = document.createElement('canvas'); tst.width = tst.height = 1; const tg = tst.getContext('2d'); tg.drawImage(img, 0, 0, 1, 1); tg.getImageData(0, 0, 1, 1);
        ag.clearRect(cx, cy, CELL, CELL); ag.imageSmoothingQuality = 'high'; ag.drawImage(img, cx, cy, CELL, CELL);
      } catch (e) { celulas.set(tex.uuid, -1); return -1; }
      celulas.set(tex.uuid, nCel); return nCel++;
    }
    function triplanarDe(m) {
      try { const u = eng.renderer.properties.get(m).uniforms; if (!u) return null;
        for (const [t, k] of [['tBib296', 'kBib296'], ['tTri284', 'kTri284'], ['tTri286', 'kTri286']]) if (u[t] && u[t].value && u[k]) return { tex: u[t].value, k: +u[k].value || 1, ganho: t === 'tBib296' ? 1.12 : 1 };
      } catch (e) { /* ignora */ }
      return null;
    }
    function indice(m) {
      const ch = m ? m.uuid : 'nulo'; if (porChave.has(ch)) return porChave.get(ch);
      const d = new Float32Array(24); let alb = new T.Color(0.7, 0.7, 0.7), rough = 0.9, metal = 0, em = new T.Color(0, 0, 0), trans = 0, ior = 1.5, opac = 1, cel = -1, flags = 0, alfa = 0, uvm = new T.Matrix3(), tri = null, cN = -1, cR = -1, cM = -1, nS = 1;
      if (m) {
        if (m.color) alb = corLin(T, m.color);
        if (m.isMeshStandardMaterial) { rough = m.roughness; metal = m.metalness; }
        else if (m.isMeshPhongMaterial) { rough = Math.max(0.05, Math.min(1, Math.sqrt(2 / ((m.shininess || 30) + 2)))); metal = 0; }
        else if (m.isMeshBasicMaterial) { em = alb.clone(); alb = new T.Color(0, 0, 0); rough = 1; }
        else if (m.isShaderMaterial || m.isRawShaderMaterial) { const u = m.uniforms || {}; const c = (u.color || u.uColor || u.cor || u.uCor || u.diffuse || {}).value; if (c && c.isColor) alb = c.clone(); }
        if (m.emissive && (m.emissiveIntensity || 0) > 0) em.add(m.emissive.clone().multiplyScalar(m.emissiveIntensity));
        if (m.isMeshPhysicalMaterial && m.transmission > 0) { trans = m.transmission; ior = m.ior || 1.5; if (!(m.thickness >= 0.02)) flags |= 1; }
        else if (m.transparent && m.opacity <= 0.62) { trans = 1 - m.opacity * 0.5; flags |= 1; }
        else if (m.transparent && m.opacity < 0.999) opac = m.opacity;
        tri = triplanarDe(m);
        if (tri) { cel = celulaDe(tri.tex); if (cel >= 0) flags |= 4; }
        else if (m.map) {
          cel = celulaDe(m.map);
          if (cel >= 0) { m.map.updateMatrix(); uvm = m.map.matrix.clone(); if (m.map.flipY === false) flags |= 2; if (m.alphaTest > 0) alfa = m.alphaTest; else if (m.transparent && m.opacity > 0.62) alfa = 0.5; }
        }
        if (cfg.mapasPBR && cfg.texturas && !tri) {   /* mapas PBR: mesma transformação de UV do mapa de cor (sem mapa de cor, a do próprio mapa) */
          const ref = m.map || m.normalMap || m.roughnessMap || m.metalnessMap;
          if (ref && !m.map) { ref.updateMatrix(); uvm = ref.matrix.clone(); if (ref.flipY === false) flags |= 2; }
          if (m.normalMap) { cN = celulaDe(m.normalMap); nS = m.normalScale ? (m.normalScale.x + m.normalScale.y) / 2 : 1; }
          if (m.roughnessMap) cR = celulaDe(m.roughnessMap);
          if (m.metalnessMap) cM = celulaDe(m.metalnessMap);
          if (cel < 0 && (cN >= 0 || cR >= 0 || cM >= 0)) cel = celulaBranca();   /* precisa das UVs mesmo sem mapa de cor */
        }
      }
      const e = uvm.elements;
      d.set([alb.r, alb.g, alb.b, rough, em.r, em.g, em.b, metal, trans, ior, opac, cel, tri ? tri.k : e[0], tri ? tri.ganho : e[3], e[6], flags, e[1], e[4], e[7], alfa || 2, cN, cR, cM, nS]);
      const i = lista.length; lista.push(d); porChave.set(ch, i);
      return i;
    }
    return { indice, lista, atlasCv, CELL, NCEL, get nCel() { return nCel; }, alfaDe: (i) => (lista[i][19] <= 1 && lista[i][11] >= 0 && !(lista[i][15] & 4) ? lista[i][11] : -1), transpDe: (i) => (lista[i][8] > 0 || lista[i][10] < 0.999 ? 1 : 0) };
  }
  function* extrair(eng, sel, cfg, R, saida) {
    const T = eng.THREE, M = new T.Matrix4(), Mi = new T.Matrix4(), N3 = new T.Matrix3(), v = new T.Vector3(), n = new T.Vector3();
    const cap = cfg.triangulos; const P = new Float32Array(cap * 9), NN = new Float32Array(cap * 9), UV = new Float32Array(cap * 6), MI = new Int32Array(cap);
    let nt = 0, k = 0;
    for (const e of sel) {
      const o = e.o, g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, idx = g.index;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const grupos = g.groups && g.groups.length && Array.isArray(o.material) ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
      const nInst = o.isInstancedMesh ? o.count : 1;
      for (let ins = 0; ins < nInst; ins++) {
        if (o.isInstancedMesh) { o.getMatrixAt(ins, Mi); M.multiplyMatrices(o.matrixWorld, Mi); } else M.copy(o.matrixWorld);
        N3.getNormalMatrix(M);
        for (const gr of grupos) {
          const mat = mats[gr.materialIndex || 0] || mats[0]; if (!mat || mat.visible === false || mat.wireframe) continue;
          const mi = R.indice(mat), ini = gr.start, fim = Math.min(gr.start + gr.count, idx ? idx.count : pos.count);
          for (let i = ini; i + 2 < fim; i += 3) {
            if (nt >= cap) { saida.nt = nt; saida.P = P; saida.NN = NN; saida.UV = UV; saida.MI = MI; return; }
            for (let c = 0; c < 3; c++) {
              const vi = idx ? idx.getX(i + c) : i + c;
              v.fromBufferAttribute(pos, vi).applyMatrix4(M); P[nt * 9 + c * 3] = v.x; P[nt * 9 + c * 3 + 1] = v.y; P[nt * 9 + c * 3 + 2] = v.z;
              if (nor) { n.fromBufferAttribute(nor, vi).applyMatrix3(N3).normalize(); NN[nt * 9 + c * 3] = n.x; NN[nt * 9 + c * 3 + 1] = n.y; NN[nt * 9 + c * 3 + 2] = n.z; }
              if (uv) { UV[nt * 6 + c * 2] = uv.getX(vi); UV[nt * 6 + c * 2 + 1] = uv.getY(vi); }
            }
            if (!nor) { const o9 = nt * 9, ax = P[o9 + 3] - P[o9], ay = P[o9 + 4] - P[o9 + 1], az = P[o9 + 5] - P[o9 + 2], bx = P[o9 + 6] - P[o9], by = P[o9 + 7] - P[o9 + 1], bz = P[o9 + 8] - P[o9 + 2]; let cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx; const l = Math.hypot(cx, cy, cz) || 1; cx /= l; cy /= l; cz /= l; for (let c = 0; c < 3; c++) { NN[o9 + c * 3] = cx; NN[o9 + c * 3 + 1] = cy; NN[o9 + c * 3 + 2] = cz; } }
            MI[nt] = mi; nt++;
            if (++k % 3000 === 0) { saida.nt = nt; yield nt; }
          }
        }
      }
    }
    saida.nt = nt; saida.P = P; saida.NN = NN; saida.UV = UV; saida.MI = MI;
  }
  function* construirBVH(s, saida) {
    const N = s.nt, P = s.P, cx = new Float32Array(N), cy = new Float32Array(N), cz = new Float32Array(N), bmn = new Float32Array(N * 3), bmx = new Float32Array(N * 3), id = new Uint32Array(N);
    for (let i = 0; i < N; i++) { const o = i * 9; const x0 = Math.min(P[o], P[o + 3], P[o + 6]), y0 = Math.min(P[o + 1], P[o + 4], P[o + 7]), z0 = Math.min(P[o + 2], P[o + 5], P[o + 8]), x1 = Math.max(P[o], P[o + 3], P[o + 6]), y1 = Math.max(P[o + 1], P[o + 4], P[o + 7]), z1 = Math.max(P[o + 2], P[o + 5], P[o + 8]);
      bmn[i * 3] = x0; bmn[i * 3 + 1] = y0; bmn[i * 3 + 2] = z0; bmx[i * 3] = x1; bmx[i * 3 + 1] = y1; bmx[i * 3 + 2] = z1; cx[i] = (x0 + x1) / 2; cy[i] = (y0 + y1) / 2; cz[i] = (z0 + z1) / 2; id[i] = i; if (i % 20000 === 0) yield 0; }
    const maxN = Math.max(1, 2 * N), nmn = new Float32Array(maxN * 3), nmx = new Float32Array(maxN * 3), na = new Float32Array(maxN), nb = new Float32Array(maxN);
    let nNos = 1; const pilha = [[0, 0, N]]; const BINS = 12, bc = new Int32Array(BINS), bbn = new Float32Array(BINS * 3), bbx = new Float32Array(BINS * 3), C = [cx, cy, cz];
    let passos = 0;
    while (pilha.length) {
      const [no, ini, fim] = pilha.pop(); const cnt = fim - ini;
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, c0x = Infinity, c0y = Infinity, c0z = Infinity, c1x = -Infinity, c1y = -Infinity, c1z = -Infinity;
      for (let i = ini; i < fim; i++) { const t = id[i]; if (bmn[t * 3] < x0) x0 = bmn[t * 3]; if (bmn[t * 3 + 1] < y0) y0 = bmn[t * 3 + 1]; if (bmn[t * 3 + 2] < z0) z0 = bmn[t * 3 + 2]; if (bmx[t * 3] > x1) x1 = bmx[t * 3]; if (bmx[t * 3 + 1] > y1) y1 = bmx[t * 3 + 1]; if (bmx[t * 3 + 2] > z1) z1 = bmx[t * 3 + 2];
        if (cx[t] < c0x) c0x = cx[t]; if (cy[t] < c0y) c0y = cy[t]; if (cz[t] < c0z) c0z = cz[t]; if (cx[t] > c1x) c1x = cx[t]; if (cy[t] > c1y) c1y = cy[t]; if (cz[t] > c1z) c1z = cz[t]; }
      nmn[no * 3] = x0; nmn[no * 3 + 1] = y0; nmn[no * 3 + 2] = z0; nmx[no * 3] = x1; nmx[no * 3 + 1] = y1; nmx[no * 3 + 2] = z1;
      const ex = [c1x - c0x, c1y - c0y, c1z - c0z], ax = ex[0] >= ex[1] && ex[0] >= ex[2] ? 0 : ex[1] >= ex[2] ? 1 : 2, c0 = [c0x, c0y, c0z][ax], ext = ex[ax];
      if ((cnt <= 4 || ext < 1e-7) && cnt <= 8) { na[no] = ini; nb[no] = -cnt; if (++passos % 512 === 0) yield 0; continue; }
      let corte = -1, meio = -1;
      if (ext >= 1e-7) {
        bc.fill(0); bbn.fill(Infinity); bbx.fill(-Infinity); const CA = C[ax], k = BINS / ext;
        for (let i = ini; i < fim; i++) { const t = id[i]; const b = Math.min(BINS - 1, ((CA[t] - c0) * k) | 0); bc[b]++; for (let q = 0; q < 3; q++) { if (bmn[t * 3 + q] < bbn[b * 3 + q]) bbn[b * 3 + q] = bmn[t * 3 + q]; if (bmx[t * 3 + q] > bbx[b * 3 + q]) bbx[b * 3 + q] = bmx[t * 3 + q]; } }
        let melhor = Infinity; const area = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; return dx < 0 ? 0 : 2 * (dx * dy + dy * dz + dz * dx); };
        for (let s2 = 1; s2 < BINS; s2++) {
          let nl = 0, nr = 0; const ln = [Infinity, Infinity, Infinity], lx = [-Infinity, -Infinity, -Infinity], rn = [Infinity, Infinity, Infinity], rx = [-Infinity, -Infinity, -Infinity];
          for (let b = 0; b < BINS; b++) { if (!bc[b]) continue; const L = b < s2; if (L) nl += bc[b]; else nr += bc[b]; const mn = L ? ln : rn, mx = L ? lx : rx; for (let q = 0; q < 3; q++) { if (bbn[b * 3 + q] < mn[q]) mn[q] = bbn[b * 3 + q]; if (bbx[b * 3 + q] > mx[q]) mx[q] = bbx[b * 3 + q]; } }
          if (!nl || !nr) continue; const custo = nl * area(ln, lx) + nr * area(rn, rx); if (custo < melhor) { melhor = custo; corte = s2; }
        }
        if (corte > 0) { let i = ini, j = fim - 1; while (i <= j) { const t = id[i]; const b = Math.min(BINS - 1, ((CA[t] - c0) * k) | 0); if (b < corte) i++; else { id[i] = id[j]; id[j] = t; j--; } } meio = i; }
      }
      if (!(corte > 0) || meio <= ini || meio >= fim) meio = ini + (cnt >> 1);
      const l = nNos++, r = nNos++; na[no] = l * 4 + ax; nb[no] = r;
      pilha.push([r, meio, fim]); pilha.push([l, ini, meio]);
      if (++passos % 256 === 0) yield 0;
    }
    saida.id = id; saida.nNos = nNos; saida.nmn = nmn; saida.nmx = nmx; saida.na = na; saida.nb = nb;
  }
  function texturaDados(T, f32, texels) {
    const linhas = Math.max(1, Math.ceil(texels / TW)), d = new Float32Array(TW * linhas * 4); d.set(f32.subarray(0, Math.min(f32.length, d.length)));
    const t = new T.DataTexture(d, TW, linhas, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.flipY = false; t.needsUpdate = true; return t;
  }
  function* montarTexturas(T, s, b, R, saida, R3) {
    const N = s.nt, tri = new Float32Array(N * 32);
    for (let i = 0; i < N; i++) {
      const t = b.id[i], o = i * 32, mi = s.MI[t];
      for (let c = 0; c < 3; c++) { tri[o + c * 4] = s.P[t * 9 + c * 3]; tri[o + c * 4 + 1] = s.P[t * 9 + c * 3 + 1]; tri[o + c * 4 + 2] = s.P[t * 9 + c * 3 + 2];
        tri[o + 12 + c * 4] = s.NN[t * 9 + c * 3]; tri[o + 12 + c * 4 + 1] = s.NN[t * 9 + c * 3 + 1]; tri[o + 12 + c * 4 + 2] = s.NN[t * 9 + c * 3 + 2]; }
      tri[o + 3] = mi; tri[o + 7] = R.alfaDe(mi); tri[o + 11] = R.transpDe(mi);
      tri[o + 24] = s.UV[t * 6]; tri[o + 25] = s.UV[t * 6 + 1]; tri[o + 26] = s.UV[t * 6 + 2]; tri[o + 27] = s.UV[t * 6 + 3]; tri[o + 28] = s.UV[t * 6 + 4]; tri[o + 29] = s.UV[t * 6 + 5];
      if (i % 40000 === 0) yield 0;
    }
    const nos = new Float32Array(b.nNos * 8);
    for (let i = 0; i < b.nNos; i++) { const o = i * 8; nos[o] = b.nmn[i * 3]; nos[o + 1] = b.nmn[i * 3 + 1]; nos[o + 2] = b.nmn[i * 3 + 2]; nos[o + 3] = b.na[i]; nos[o + 4] = b.nmx[i * 3]; nos[o + 5] = b.nmx[i * 3 + 1]; nos[o + 6] = b.nmx[i * 3 + 2]; nos[o + 7] = b.nb[i]; }
    yield 0;
    const mats = new Float32Array(Math.max(1, R.lista.length) * 24); R.lista.forEach((d, i) => mats.set(d, i * 24));
    saida.tTri = texturaDados(T, tri, N * 8); saida.tBvh = texturaDados(T, nos, b.nNos * 2); saida.tMat = texturaDados(T, mats, Math.max(1, R.lista.length) * 6);
    /* atlas com mipmaps (nítido de perto, sem serrilhado de longe) e filtro anisotrópico */
    const at = new T.CanvasTexture(R.atlasCv); at.generateMipmaps = true; at.minFilter = T.LinearMipmapLinearFilter; at.magFilter = T.LinearFilter; at.wrapS = at.wrapT = T.ClampToEdgeWrapping; at.flipY = true;
    try { at.anisotropy = Math.min(8, R3.capabilities.getMaxAnisotropy()); } catch (e) { /* ignora */ }
    at.needsUpdate = true; saida.tAtlas = at;
  }

  /* ═════════════════════════════════════ AMBIENTE: CÉU DO CENÁRIO OU HDRI (.hdr) ═════════════════════════════════════ */
  /** leitor de Radiance .hdr (RGBE, com ou sem RLE "nova") → { w, h, data: Float32Array RGB } — sem biblioteca */
  function lerHDR(buf) {
    let pos = 0; const linha = () => { let s = ''; while (pos < buf.length && buf[pos] !== 10) s += String.fromCharCode(buf[pos++]); pos++; return s; };
    let l = linha(); if (!/^#\?/.test(l)) throw new Error('não é um arquivo .hdr (Radiance)');
    while (pos < buf.length) { l = linha(); if (l === '') break; if (/^FORMAT=/.test(l) && !/32-bit_rle_rgbe/.test(l)) throw new Error('formato não suportado: ' + l); }
    const res = linha(), m = res.match(/-Y\s+(\d+)\s+\+X\s+(\d+)/); if (!m) throw new Error('orientação não suportada: ' + res);
    const H = +m[1], W = +m[2], out = new Float32Array(W * H * 3), sc = new Uint8Array(W * 4);
    for (let y = 0; y < H; y++) {
      if (W >= 8 && W < 32768 && buf[pos] === 2 && buf[pos + 1] === 2 && !(buf[pos + 2] & 0x80)) {
        pos += 4;
        for (let ch = 0; ch < 4; ch++) { let x = 0; while (x < W && pos < buf.length) { let c = buf[pos++]; if (c > 128) { c -= 128; const v = buf[pos++]; while (c-- > 0 && x < W) sc[(x++) * 4 + ch] = v; } else { while (c-- > 0 && x < W) sc[(x++) * 4 + ch] = buf[pos++]; } } }
      } else { for (let x = 0; x < W * 4; x++) sc[x] = buf[pos++]; }
      for (let x = 0; x < W; x++) { const e = sc[x * 4 + 3], f = e ? Math.pow(2, e - 136) : 0, o = (y * W + x) * 3; out[o] = sc[x * 4] * f; out[o + 1] = sc[x * 4 + 1] * f; out[o + 2] = sc[x * 4 + 2] * f; }
    }
    return { w: W, h: H, data: out };
  }
  /** mapa equirretangular do ambiente + CDFs (marginal e condicional) para a amostragem por importância */
  function montarAmbiente(T, cfg, luz, floatLinear) {
    let w, h, rgb;
    if (cfg.hdriOn && HDRI) {   /* reduz para até 1024 × 512 (média em caixa) */
      const f = Math.max(1, Math.ceil(HDRI.w / 1024)); w = Math.max(8, Math.floor(HDRI.w / f)); h = Math.max(4, Math.floor(HDRI.h / f)); rgb = new Float32Array(w * h * 3);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, g = 0, b = 0, n = 0; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) { const sx = x * f + i, sy = y * f + j; if (sx >= HDRI.w || sy >= HDRI.h) continue; const o = (sy * HDRI.w + sx) * 3; r += HDRI.data[o]; g += HDRI.data[o + 1]; b += HDRI.data[o + 2]; n++; } const o = (y * w + x) * 3; rgb[o] = r / n; rgb[o + 1] = g / n; rgb[o + 2] = b / n; }
    } else {   /* céu do cenário: a luz de ambiente do 3D (céu/chão da luz hemisférica) ou o gradiente do fundo (horizonte → zênite) */
      w = 256; h = 128; rgb = new Float32Array(w * h * 3);
      for (let y = 0; y < h; y++) { const th = (y + 0.5) / h * Math.PI, dy = Math.cos(th); let c;
        if (luz.envSky) { const t = Math.min(1, Math.max(0, (dy + 0.08) / 0.16)), k = t * t * (3 - 2 * t); c = [luz.envGnd.r + (luz.envSky.r - luz.envGnd.r) * k, luz.envGnd.g + (luz.envSky.g - luz.envGnd.g) * k, luz.envGnd.b + (luz.envSky.b - luz.envGnd.b) * k]; }
        else if (dy >= 0) { const t = Math.pow(dy, 0.6); c = [luz.bgHor.r + (luz.bgZen.r - luz.bgHor.r) * t, luz.bgHor.g + (luz.bgZen.g - luz.bgHor.g) * t, luz.bgHor.b + (luz.bgZen.b - luz.bgHor.b) * t]; }
        else { const t = Math.pow(Math.min(1, -dy * 4), 0.5); c = [luz.bgHor.r + (luz.bgGnd.r - luz.bgHor.r) * t, luz.bgHor.g + (luz.bgGnd.g - luz.bgHor.g) * t, luz.bgHor.b + (luz.bgGnd.b - luz.bgHor.b) * t]; }
        for (let x = 0; x < w; x++) rgb.set(c, (y * w + x) * 3); }
    }
    const f = new Float32Array(w * h); let tot = 0;
    for (let y = 0; y < h; y++) { const st = Math.sin((y + 0.5) / h * Math.PI); for (let x = 0; x < w; x++) { const o = (y * w + x) * 3, v = (0.2126 * rgb[o] + 0.7152 * rgb[o + 1] + 0.0722 * rgb[o + 2] + 1e-6) * st; f[y * w + x] = v; tot += v; } }
    const media = tot / (w * h), px = new Float32Array(w * h * 4), cond = new Float32Array(w * h * 4), marg = new Float32Array(h * 4);
    let acM = 0; const somaLinha = new Float32Array(h); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) s += f[y * w + x]; somaLinha[y] = s; }
    for (let y = 0; y < h; y++) {
      let ac = 0; for (let x = 0; x < w; x++) { ac += f[y * w + x]; cond[(y * w + x) * 4] = somaLinha[y] > 0 ? ac / somaLinha[y] : (x + 1) / w; }
      acM += somaLinha[y]; marg[y * 4] = acM / tot;
      for (let x = 0; x < w; x++) { const o = (y * w + x), q = o * 3; px[o * 4] = rgb[q]; px[o * 4 + 1] = rgb[q + 1]; px[o * 4 + 2] = rgb[q + 2]; px[o * 4 + 3] = f[o] / media; }
    }
    const mk = (d, ww, hh, lin) => { const t = new T.DataTexture(d, ww, hh, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = lin && floatLinear ? T.LinearFilter : T.NearestFilter; t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.generateMipmaps = false; t.flipY = false; t.needsUpdate = true; return t; };
    return { env: mk(px, w, h, true), cond: mk(cond, w, h, false), marg: mk(marg, h, 1, false), w, h, hdri: !!(cfg.hdriOn && HDRI) };
  }

  /* ═════════════════════════════════════ CÂMERA, LUZES, CÉU, NEBLINA ═════════════════════════════════════ */
  function camerasDoMapa() {
    const V = window.View3D, fotos = (V && V._map && V._map.fotos) || [];
    return fotos.filter((f) => f && Number.isFinite(+f.x) && Number.isFinite(+f.y)).map((f, i) => ({ id: f.id, rotulo: (f.__cameraObjeto ? '📷 ' : '🖼️ ') + (f.nome || ('Câmera ' + (i + 1))), f }));
  }
  function cameraThree(T, f, mapa) {
    if (window.CameraPin && typeof CameraPin.paraThree === 'function') { const c = CameraPin.paraThree(f, T, mapa); if (c) return c; }
    const cam = new T.PerspectiveCamera(60, 16 / 9, 0.05, 2000), y = (f.piso || 0) * ((mapa && mapa.alturaPiso) || 2.8) + (f.altura != null ? +f.altura : 1.6);
    const yaw = Math.PI - (f.dirAngulo || 0), p = f.rotPerp || 0; cam.position.set(+f.x, y, +f.y);
    cam.lookAt(+f.x - Math.cos(p) * Math.sin(yaw), y - Math.sin(p), +f.y + Math.cos(p) * Math.cos(yaw)); if (f.roll) cam.rotateZ(-f.roll); cam.updateMatrixWorld(true); return cam;
  }
  function luzesECeu(eng, cam, cfg) {
    const T = eng.THREE, sc = eng.scene; let sol = null, solI = 0; const pts = [], hemis = [], ambs = [];
    sc.traverseVisible((o) => {
      if (o.isHemisphereLight && o.intensity > 0) hemis.push(o); else if (o.isAmbientLight && o.intensity > 0) ambs.push(o);
      if (o.isDirectionalLight && o.intensity > solI) { sol = o; solI = o.intensity; }
      else if ((o.isPointLight || o.isSpotLight) && o.intensity > 0) pts.push(o);
    });
    const out = { sunDir: new T.Vector3(0.3, 0.8, 0.2).normalize(), sunCol: new T.Color(0, 0, 0), luzes: [], sol };
    if (sol) { const a = new T.Vector3(), b = new T.Vector3(); sol.getWorldPosition(a); (sol.target ? sol.target.getWorldPosition(b) : b.set(0, 0, 0)); out.sunDir.copy(a.sub(b)).normalize(); if (cfg.solOn) out.sunCol.copy(sol.color).multiplyScalar(sol.intensity * cfg.solK); }
    const cp = cam.position, wp = new T.Vector3();
    if (cfg.luzesCena) {
      pts.forEach((l) => { l.getWorldPosition(wp); l._rr296d = wp.distanceTo(cp); l._rr296p = wp.clone(); });
      pts.filter((l) => l._rr296d < Math.max(cfg.distancia, 40)).sort((a, b) => b.intensity / Math.max(1, b._rr296d * b._rr296d) - a.intensity / Math.max(1, a._rr296d * a._rr296d)).slice(0, MAXLUZ).forEach((l) => {
        const c = l.color.clone().multiplyScalar(l.intensity); let dir = [0, -1, 0], cosO = -2, cosI = 1;
        if (l.isSpotLight) { const t = new T.Vector3(); l.target.getWorldPosition(t); const d = t.sub(l._rr296p).normalize(); dir = [d.x, d.y, d.z]; cosO = Math.cos(l.angle); cosI = Math.cos(l.angle * (1 - (l.penumbra || 0))); }
        out.luzes.push({ p: [l._rr296p.x, l._rr296p.y, l._rr296p.z, l.distance || 0], c: [c.r, c.g, c.b, cosI], d: [dir[0], dir[1], dir[2], cosO] });
      });
    }
    const bg = sc.background && sc.background.isColor ? sc.background.clone() : (sc.fog ? sc.fog.color.clone() : new T.Color(0.55, 0.68, 0.85));
    out.bgHor = bg; out.bgZen = bg.clone().lerp(new T.Color(0.16, 0.32, 0.62), 0.35); out.bgGnd = new T.Color(0.12, 0.12, 0.13).lerp(bg, 0.15);
    /* [297ª] luz do céu = a MESMA luz de ambiente do 3D em tempo real (HemisphereLight + AmbientLight das Configurações 3D): no three.js a luz
       hemisférica dá irradiância "cor × intensidade" e o difuso é cor × albedo/π; um céu uniforme de radiância L dá L × albedo no path tracing
       → L = cor × intensidade / π. Assim o render tem o mesmo clima de luz do quadro em tempo real (antes usava a cor do fundo inteira e
       ficava azulado/claro demais). A opção "cor do fundo" mantém o céu aberto da 296ª. */
    if (cfg.ceuFonte !== 'fundo' && (hemis.length || ambs.length)) {
      const ks = new T.Color(0, 0, 0), kg = new T.Color(0, 0, 0);
      hemis.forEach((h) => { ks.add(h.color.clone().multiplyScalar(h.intensity)); kg.add(h.groundColor.clone().multiplyScalar(h.intensity)); });
      ambs.forEach((a) => { const c = a.color.clone().multiplyScalar(a.intensity); ks.add(c); kg.add(c); });
      out.envSky = ks.multiplyScalar(1 / Math.PI); out.envGnd = kg.multiplyScalar(1 / Math.PI);
    }
    const f = sc.fog; out.fog = null;
    if (f && cfg.neblina) {
      if (f.isFogExp2) out.fog = { tipo: 1, a: f.density, b: 0, cor: f.color.clone() };
      else out.fog = { tipo: 0, a: Math.max(0, f.near), b: Math.max(f.near + 0.01, f.far), cor: f.color.clone() };
    }
    return out;
  }

  /* ═════════════════════════════════════ SESSÃO DE RENDER ═════════════════════════════════════ */
  let S = null;
  function iniciar(cfg) {
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng._ready || !eng.renderer) { toast('Abra o "Ver em 3D" primeiro.', 'warn'); return; }
    const T = eng.THREE, R = eng.renderer, gl = R.getContext();
    if (!(R.capabilities && R.capabilities.isWebGL2)) { toast('O render realista precisa de WebGL 2.', 'danger'); return; }
    if (!R.extensions.has('EXT_color_buffer_float')) { toast('Esta placa de vídeo não grava em textura float (EXT_color_buffer_float) — o render realista não está disponível.', 'danger'); return; }
    parar();
    cfg = Object.assign({}, PADRAO, cfg || {});
    let cam, resCam = null;
    if (cfg.camera && cfg.camera !== 'jogador') { const it = camerasDoMapa().find((c) => c.id === cfg.camera); if (it) { cam = cameraThree(T, it.f, V._map); const cp = it.f.camProps || {}; if (cp.resolutionX && cp.resolutionY) resCam = [cp.resolutionX, cp.resolutionY]; } }
    if (!cam) { const c3 = eng.camera3 || eng.camera; c3.updateMatrixWorld(true); cam = c3.clone(); cam.updateMatrixWorld(true); }
    let [W, H] = RES[cfg.resolucao] || RES.fullhd;
    if (cfg.resolucao === 'tela') { const cv = R.domElement; W = cv.clientWidth || cv.width; H = cv.clientHeight || cv.height; }
    if (cfg.resolucao === 'camera') { if (resCam) [W, H] = resCam; else [W, H] = [1920, 1080]; }
    W = Math.max(16, Math.min(7680, W | 0)); H = Math.max(16, Math.min(4320, H | 0));
    const floatBlend = R.extensions.has('EXT_float_blend');
    const raster = cfg.motor === 'raster';
    S = { eng, T, R, gl, cfg, cam, W, H, raster, fase: raster ? 'raster' : 'coleta', t0: performance.now(), amostra: 0, feitos: 0, blocos: [], kBlocos: raster ? 0.5 : 2, ultimo: 0, base: [], lidas: [], pbos: [], sujos: new Set(), pausado: false, floatBlend, tile: raster ? TILE_RA : TILE_PT };
    S.meta = cfg.amostrasOn ? Math.max(1, cfg.amostras | 0) : Infinity;
    if (!floatBlend && S.meta > 512) S.meta = 512;
    S.luz = luzesECeu(eng, cam, cfg);
    abrirJanela();
    const fwd = new T.Vector3(); cam.getWorldDirection(fwd);
    S.camF = fwd.clone(); S.camR = new T.Vector3().crossVectors(fwd, cam.up.clone().applyQuaternion(cam.quaternion)).normalize(); S.camU = new T.Vector3().crossVectors(S.camR, fwd).normalize(); S.camP = new T.Vector3(); cam.getWorldPosition(S.camP);
    S.tanH = Math.tan((cam.fov || 60) * Math.PI / 360) / (cam.zoom || 1);
    if (cfg.pausar3D) pausar3D(true);
    if (raster) prepararRaster();
    else {
      const esc = escolherMalhas(eng, cam, cfg); S.nMalhas = esc.sel.length;
      S.reg = criarRegistroMateriais(eng, cfg); S.dados = {}; S.bvh = {}; S.tex = {};
      S.gen = (function* () { yield* extrair(eng, esc.sel, cfg, S.reg, S.dados); S.fase = 'bvh'; yield* construirBVH(S.dados, S.bvh); S.fase = 'texturas'; yield* montarTexturas(T, S.dados, S.bvh, S.reg, S.tex, R); })();
      S.estimado = esc.total;
    }
    S.raf = requestAnimationFrame(quadro);
  }
  /** "Pausar o 3D durante o render": o quadro do 3D deixa de ser desenhado (a placa de vídeo fica para o render) */
  function pausar3D(on) {
    const eng = S && S.eng; if (!eng) return;
    if (on && !eng._rr297Render) { eng._rr297Render = eng.render; eng.render = function () { /* pausado pelo render realista */ }; mostrarAviso3D(true); }
    else if (!on && eng._rr297Render) { eng.render = eng._rr297Render; delete eng._rr297Render; mostrarAviso3D(false); }
  }
  function mostrarAviso3D(on) {
    const V = window.View3D, c = V && (V._container || (V._engine && V._engine.renderer && V._engine.renderer.domElement.parentElement)); let el = document.getElementById('rr297-aviso'); if (!on) { if (el) el.remove(); return; }
    if (!el && c) { el = document.createElement('div'); el.id = 'rr297-aviso'; el.style.cssText = 'position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);z-index:40;background:rgba(15,23,42,.85);color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;pointer-events:none;text-align:center'; el.textContent = '⏸ 3D pausado enquanto o render usa a placa de vídeo (desmarque em ⚙️ do render, ou feche o render)'; c.appendChild(el); }
  }
  function alvos() {
    const { T, W, H } = S, tipo = S.floatBlend ? T.FloatType : T.HalfFloatType;
    S.acc = new T.WebGLRenderTarget(W, H, { type: tipo, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
    S.ldr = new T.WebGLRenderTarget(TILE_EX, TILE_EX, { type: T.UnsignedByteType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, stencilBuffer: false });
    S.camO = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); S.cena = new T.Scene(); S.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); S.quad.frustumCulled = false; S.cena.add(S.quad);
    S.matTom = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG_TOM, depthTest: false, depthWrite: false, blending: T.NoBlending,
      uniforms: { uAcc: { value: S.acc.texture }, uDen: { value: null }, uA: { value: null }, uN: { value: null }, uUsaDen: { value: false }, uOrig: { value: new T.Vector2() }, uExp: { value: S.cfg.exposicaoOn ? S.cfg.exposicao : 1 }, uTom: { value: { neutro: 0, aces: 1, reinhard: 2, linear: 3 }[S.cfg.tons] ?? 0 } } });
    S.blocos = []; for (let y = 0; y < H; y += S.tile) for (let x = 0; x < W; x += S.tile) S.blocos.push({ x, y, w: Math.min(S.tile, W - x), h: Math.min(S.tile, H - y), n: 0, feat: false });
    S.blocos.sort((a, b) => Math.hypot(a.x + a.w / 2 - W / 2, a.y + a.h / 2 - H / 2) - Math.hypot(b.x + b.w / 2 - W / 2, b.y + b.h / 2 - H / 2));
    S.exib = []; for (let y = 0; y < H; y += TILE_EX) for (let x = 0; x < W; x += TILE_EX) S.exib.push({ x, y, w: Math.min(TILE_EX, W - x), h: Math.min(TILE_EX, H - y) });
    S.nEx = Math.ceil(W / TILE_EX);
    S.prox = 0;
    const R = S.R, ant = R.getRenderTarget(), cc = new T.Color(); R.getClearColor(cc); const ca = R.getClearAlpha();
    R.setRenderTarget(S.acc); R.setClearColor(0x000000, 0); R.clear(true, false, false); R.setRenderTarget(ant); R.setClearColor(cc, ca);
  }
  /** marca para reexibir os quadros de exibição (512 px) que um bloco de render cobre */
  function marcar(b) {
    const x0 = Math.floor(b.x / TILE_EX), x1 = Math.floor((b.x + b.w - 1) / TILE_EX), y0 = Math.floor(b.y / TILE_EX), y1 = Math.floor((b.y + b.h - 1) / TILE_EX);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) S.sujos.add(S.exib[y * S.nEx + x]);
  }
  function prepararGPU() {
    const { T, R, W, H, luz, cfg } = S;
    alvos();
    const L = luz.luzes, pad = (a, n) => { const o = []; for (let i = 0; i < MAXLUZ; i++) o.push(new T.Vector4(...(a[i] || [0, 0, 0, n]))); return o; };
    const foco = cfg.focoAuto ? focoAuto() : Math.max(0.05, cfg.foco);
    S.amb = montarAmbiente(T, cfg, luz, R.extensions.has('OES_texture_float_linear'));
    const ehHdri = S.amb.hdri;
    const U = {
      uTri: { value: S.tex.tTri }, uBvh: { value: S.tex.tBvh }, uMat: { value: S.tex.tMat }, uAtlas: { value: S.tex.tAtlas },
      uNcel: { value: S.reg.NCEL }, uCelPx: { value: S.reg.CELL }, uTexOn: { value: !!cfg.texturas }, uPbrOn: { value: !!cfg.mapasPBR },
      uRes: { value: new T.Vector2(W, H) }, uSample: { value: 0 }, uSpp: { value: Math.max(1, Math.min(16, cfg.sppPassada | 0)) },
      uCamPos: { value: S.camP }, uCamR: { value: S.camR }, uCamU: { value: S.camU }, uCamF: { value: S.camF }, uTanH: { value: S.tanH }, uAspect: { value: W / H },
      uAperture: { value: cfg.dof ? Math.max(0, cfg.abertura) / 100 : 0 }, uFocus: { value: foco }, uJitter: { value: !!cfg.jitter },
      uBounces: { value: cfg.indiretaOn ? Math.max(1, Math.min(12, cfg.ricochetes | 0)) : 0 }, uRefl: { value: !!cfg.reflexos }, uRefr: { value: !!cfg.refracao }, uRoleta: { value: !!cfg.roleta },
      uSunDir: { value: luz.sunDir }, uSunCol: { value: new T.Vector3(luz.sunCol.r, luz.sunCol.g, luz.sunCol.b) }, uSunCos: { value: Math.cos((cfg.sombrasSuaves ? 0.6 : 0.05) * Math.PI / 180) },
      uEnv: { value: S.amb.env }, uEnvC: { value: S.amb.cond }, uEnvM: { value: S.amb.marg }, uEnvSz: { value: [S.amb.w, S.amb.h] }, uEnvK: { value: ehHdri ? cfg.hdriK : cfg.ceuK }, uEnvRot: { value: ehHdri ? (cfg.hdriRot || 0) / 360 : 0 },
      uEnvOn: { value: ehHdri ? true : !!cfg.ceuOn },
      uBgZen: { value: luz.bgZen }, uBgHor: { value: luz.bgHor }, uBgGnd: { value: luz.bgGnd }, uBgEnv: { value: ehHdri && !!cfg.hdriFundo }, uBgK: { value: ehHdri ? cfg.hdriK : 1 }, uBgRefl: { value: ehHdri ? !!cfg.hdriFundo : !luz.envSky },
      uFog: { value: !!luz.fog }, uFogTipo: { value: luz.fog ? luz.fog.tipo : 0 }, uFogA: { value: luz.fog ? luz.fog.a : 0 }, uFogB: { value: luz.fog ? luz.fog.b : 1 }, uFogDens: { value: Math.max(0.01, cfg.neblinaDens) }, uFogCol: { value: luz.fog ? luz.fog.cor : new T.Color(0, 0, 0) }, uFogSun: { value: !!(luz.fog && cfg.neblinaSol) }, uFogSunK: { value: cfg.neblinaSolK },
      uNL: { value: L.length }, uLPos: { value: pad(L.map((l) => l.p), 0) }, uLCol: { value: pad(L.map((l) => l.c), 1) }, uLDir: { value: pad(L.map((l) => l.d), -2) },
      uClamp: { value: cfg.limiteOn ? Math.max(1, cfg.limite) : 1e9 },
    };
    const mat = (modo, blend) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG_PT, defines: { MODO: modo }, depthTest: false, depthWrite: false, uniforms: U,
      blending: blend ? T.CustomBlending : T.NoBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor });
    S.matPT = mat(0, true);
    if (cfg.denoise) {
      const mk = (tp) => new T.WebGLRenderTarget(W, H, { type: tp, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, stencilBuffer: false });
      S.rtN = mk(T.FloatType); S.rtA = mk(T.HalfFloatType); S.rtD = [mk(T.HalfFloatType), mk(T.HalfFloatType)];
      S.matFN = mat(1, false); S.matFA = mat(2, false);
      S.matAt = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG_ATROUS, depthTest: false, depthWrite: false, blending: T.NoBlending,
        uniforms: { uCor: { value: null }, uAcc: { value: S.acc.texture }, uN: { value: S.rtN.texture }, uA: { value: S.rtA.texture }, uPasso: { value: 1 }, uPrimeiro: { value: true }, uSig: { value: 1 }, uTam: { value: [W, H] } } });
      S.matTom.uniforms.uA.value = S.rtA.texture; S.matTom.uniforms.uN.value = S.rtN.texture;
    }
    S.fase = 'render'; S.tRender = performance.now();
  }
  function focoAuto() {
    try { const T = S.T, rc = new T.Raycaster(S.camP.clone(), S.camF.clone().normalize(), 0.05, 500); const hs = rc.intersectObjects(S.eng.scene.children, true).filter((h) => h.object.isMesh && h.object.visible); if (hs.length) return hs[0].distance; } catch (e) { /* ignora */ }
    return 5;
  }
  function conferirPrograma(mat, nome) {
    const p = S.R.properties.get(mat).currentProgram, gl = S.gl; if (!p || !p.program) return;
    if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) { let log = ''; try { const sh = gl.getAttachedShaders(p.program) || []; log = sh.map((x) => gl.getShaderInfoLog(x) || '').join(' ').slice(0, 400); } catch (e) { /* ignora */ } throw new Error('o shader de ' + nome + ' não compilou nesta placa de vídeo. ' + log); }
  }
  function desenhar(mat, alvo, vp, sc) {
    const { R } = S; S.quad.material = mat; alvo.viewport.set(vp[0], vp[1], vp[2], vp[3]); if (sc) { alvo.scissor.set(sc[0], sc[1], sc[2], sc[3]); alvo.scissorTest = true; } else alvo.scissorTest = false;
    R.setRenderTarget(alvo); R.render(S.cena, S.camO); alvo.scissorTest = false;
  }
  function renderBloco(b) {
    const u = S.matPT.uniforms, full = [0, 0, S.W, S.H], sc = [b.x, b.y, b.w, b.h];
    if (S.matFN && !b.feat) { desenhar(S.matFN, S.rtN, full, sc); desenhar(S.matFA, S.rtA, full, sc); b.feat = true; if (!S.okF) { conferirPrograma(S.matFN, 'guias do filtro'); S.okF = true; } }
    u.uSample.value = S.amostra % 100000000;
    desenhar(S.matPT, S.acc, full, sc);
    if (!S.okPT) { conferirPrograma(S.matPT, 'path tracing'); S.okPT = true; }
    b.n += u.uSpp.value; S.feitos += u.uSpp.value; if (!S.matAt || !S.denPronto) marcar(b);
  }
  /** filtro de ruído (À-trous guiado) na imagem inteira; a janela passa a mostrar a versão filtrada */
  function filtrar() {
    if (!S.matAt) return; const m = S.matAt.uniforms, full = [0, 0, S.W, S.H], spp = Math.max(1, Math.min(...S.blocos.map((b) => b.n)));
    m.uSig.value = Math.max(0.05, (S.cfg.denoiseForca || 1) * 1.6 / Math.sqrt(spp));
    let src = null, k = 0;
    for (let i = 0; i < 5; i++) { m.uPasso.value = 1 << i; m.uPrimeiro.value = i === 0; m.uCor.value = src; const dst = S.rtD[k]; desenhar(S.matAt, dst, full, null); src = dst.texture; k = 1 - k; }
    if (!S.okAt) { conferirPrograma(S.matAt, 'filtro de ruído'); S.okAt = true; }
    S.matTom.uniforms.uDen.value = src; S.matTom.uniforms.uUsaDen.value = true; S.denPronto = true; S.tDen = performance.now(); S.denSpp = spp;
    S.exib.forEach((e) => S.sujos.add(e));
  }
  /* ── motor rasterizado acumulado: o desenho do 3D em blocos, superamostrado, com o Sol sorteado num disco ── */
  function prepararRaster() {
    const { T, W, H } = S;
    alvos();
    S.rtTmp = new T.WebGLRenderTarget(TILE_RA, TILE_RA, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: true, stencilBuffer: false });
    S.matSoma = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG_SOMA, depthTest: false, depthWrite: false, uniforms: { uTmp: { value: S.rtTmp.texture }, uOrig: { value: new T.Vector2() }, uTile: { value: new T.Vector2(TILE_RA, TILE_RA) } },
      blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor });
    S.camR3 = S.cam.clone(); S.camR3.aspect = W / H; S.camR3.updateProjectionMatrix();
    S.fase = 'render'; S.tRender = performance.now();
  }
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  function renderBlocoRaster(b) {
    const { R, T, W, H, cfg } = S, sc = S.eng.scene, c = S.camR3, n = S.amostra + 1;
    const jx = cfg.jitter ? halton(n, 2) - 0.5 : 0, jy = cfg.jitter ? halton(n, 3) - 0.5 : 0;
    c.setViewOffset(W, H, b.x + jx, H - b.y - b.h + jy, b.w, b.h); c.updateProjectionMatrix();
    /* Sol sorteado num disco (sombras suaves) — a mesma posição para todos os blocos desta amostra */
    const sol = S.luz.sol; let guard = null;
    if (sol && cfg.sombrasSuaves) {
      if (S.solAmostra !== S.amostra) { S.solAmostra = S.amostra; const base = sol.position.clone(), tgt = sol.target ? sol.target.position : new T.Vector3(), d = base.distanceTo(tgt), r = d * Math.tan(1.2 * Math.PI / 180) * Math.sqrt(halton(n, 5)), a = 2 * Math.PI * halton(n, 7); const ax = new T.Vector3().subVectors(base, tgt).normalize(), u = new T.Vector3(0, 1, 0).cross(ax); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); const v = ax.clone().cross(u); S.solOff = u.multiplyScalar(Math.cos(a) * r).add(v.multiplyScalar(Math.sin(a) * r)); }
      guard = sol.position.clone(); sol.position.add(S.solOff); sol.updateMatrixWorld(); R.shadowMap.needsUpdate = true;
    }
    const fog0 = sc.fog; if (!cfg.neblina) sc.fog = null;
    try {
      S.rtTmp.viewport.set(0, 0, b.w, b.h); S.rtTmp.scissorTest = false;
      R.setRenderTarget(S.rtTmp); const ac = R.autoClear; R.autoClear = true; R.clear(); R.render(sc, c); R.autoClear = ac;
    } finally { sc.fog = fog0; if (guard) { sol.position.copy(guard); sol.updateMatrixWorld(); R.shadowMap.needsUpdate = true; } c.clearViewOffset(); }
    S.matSoma.uniforms.uOrig.value.set(b.x, b.y);
    desenhar(S.matSoma, S.acc, [0, 0, S.W, S.H], [b.x, b.y, b.w, b.h]);
    b.n += 1; S.feitos += 1; marcar(b);
  }
  function exibirBloco(b) {
    const { R, gl } = S; if (S.lidas.length >= 6) return false;
    S.matTom.uniforms.uOrig.value.set(b.x, b.y); S.quad.material = S.matTom;
    S.ldr.viewport.set(0, 0, b.w, b.h); S.ldr.scissorTest = false;
    R.setRenderTarget(S.ldr); R.render(S.cena, S.camO);
    if (!S.okTom) { conferirPrograma(S.matTom, 'tons'); S.okTom = true; }
    const bytes = b.w * b.h * 4; let pbo = S.pbos.pop(); if (!pbo) pbo = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_READ);
    gl.readPixels(0, 0, b.w, b.h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    S.lidas.push({ b, pbo, sync, bytes }); return true;
  }
  function colherLeituras() {
    const { gl } = S; const resto = [];
    for (const l of S.lidas) {
      const st = gl.getSyncParameter(l.sync, gl.SYNC_STATUS);
      if (st !== gl.SIGNALED) { resto.push(l); continue; }
      gl.deleteSync(l.sync); const px = new Uint8Array(l.bytes);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, l.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); S.pbos.push(l.pbo);
      const { b } = l, im = S.ctx.createImageData(b.w, b.h), row = b.w * 4;
      for (let y = 0; y < b.h; y++) im.data.set(px.subarray((b.h - 1 - y) * row, (b.h - y) * row), y * row);
      S.ctx.putImageData(im, b.x, S.H - b.y - b.h);
    }
    S.lidas = resto;
  }
  function exibirSujos(max) { let k = 0; for (const b of S.sujos) { if (k >= max || !exibirBloco(b)) break; S.sujos.delete(b); k++; } }
  function quadro(agora) {
    if (!S) return; S.raf = requestAnimationFrame(quadro);
    const dt = S.ultimo ? agora - S.ultimo : 16; S.ultimo = agora;
    const V = window.View3D; if (!V || V._engine !== S.eng || !S.eng._ready) { status('O 3D foi fechado — render interrompido.'); pararGPU(); return; }
    if (document.hidden || S.pausado) { atualizarBarra(); return; }
    const alvo = S.cfg.pausar3D ? 33 : 1000 / (FLUIDEZ[S.cfg.fluidez] || FLUIDEZ.equilibrada)[0];
    if (S.base.length < 12) { S.base.push(dt); if (S.fase !== 'render') { atualizarBarra(); return; } }
    const baseDt = S.cfg.pausar3D ? 4 : (S.base.slice().sort((a, b) => a - b)[Math.floor(S.base.length / 2)] || 16), limiteDt = Math.max(alvo, baseDt * 1.12);
    const { R } = S;
    try {
      if (S.fase !== 'render' && S.fase !== 'pronto') {
        const fatia = Math.max(3, Math.min(S.cfg.pausar3D ? 28 : 14, limiteDt - baseDt)); const t0 = performance.now();
        while (performance.now() - t0 < fatia) { const r = S.gen.next(); if (r.done) { prepararGPU(); break; } }
        atualizarBarra(); return;
      }
      if (S.fase === 'render') {
        if (dt > limiteDt * 1.15) S.kBlocos = Math.max(S.raster ? 0.25 : 0.34, S.kBlocos * 0.7); else if (dt < limiteDt * 0.95) S.kBlocos = Math.min(S.raster ? 8 : 64, S.kBlocos + (S.raster ? 0.1 : 0.34));
        S.acum = (S.acum || 0) + S.kBlocos; let n = Math.floor(S.acum); S.acum -= n;
        const ant = R.getRenderTarget(), ac = R.autoClear; R.autoClear = false;
        try {
          while (n-- > 0) {
            const b = S.blocos[S.prox]; if (S.raster) renderBlocoRaster(b); else renderBloco(b); S.prox++;
            if (S.prox >= S.blocos.length) { S.prox = 0; S.amostra++; if (S.matAt && (!S.denPronto || performance.now() - (S.tDen || 0) > 1500 || S.blocos[0].n >= S.meta)) filtrar(); }
            if (S.prox === 0 && S.blocos[0].n >= S.meta) break;
          }
          const ag = performance.now(); if (!S.tExib || ag - S.tExib > 100) { S.tExib = ag; exibirSujos(3); }
        } finally { R.setRenderTarget(ant); R.autoClear = ac; }
        if (S.blocos.every((b) => b.n >= S.meta)) { S.fase = 'pronto'; S.tFim = performance.now(); if (S.matAt && S.denSpp !== Math.min(...S.blocos.map((b) => b.n))) { const ant2 = R.getRenderTarget(); try { filtrar(); } finally { R.setRenderTarget(ant2); } } }
      }
      if (S.fase === 'pronto') {
        if (S.sujos.size) { const ant = R.getRenderTarget(); try { exibirSujos(4); } finally { R.setRenderTarget(ant); } }
        else if (!S.lidas.length && S.cfg.pausar3D) pausar3D(false);
      }
      if (S.lidas.length) colherLeituras();
    } catch (e) { console.error('[Render realista]', e); status('Erro no render: ' + (e && e.message || e)); pararGPU(); return; }
    atualizarBarra();
  }
  function pararGPU() {
    if (!S) return; if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0;
    pausar3D(false);
    try { const gl = S.gl; (S.lidas || []).forEach((l) => { gl.deleteSync(l.sync); gl.deleteBuffer(l.pbo); }); (S.pbos || []).forEach((p) => gl.deleteBuffer(p)); } catch (e) { /* ignora */ }
    S.lidas = []; S.pbos = [];
    ['acc', 'ldr', 'rtN', 'rtA', 'rtTmp'].forEach((k) => { if (S[k]) { S[k].dispose(); S[k] = null; } });
    if (S.rtD) { S.rtD.forEach((r) => r.dispose()); S.rtD = null; }
    ['tTri', 'tBvh', 'tMat', 'tAtlas'].forEach((k) => { if (S.tex && S.tex[k]) { S.tex[k].dispose(); S.tex[k] = null; } });
    if (S.amb) { ['env', 'cond', 'marg'].forEach((k) => S.amb[k] && S.amb[k].dispose()); S.amb = null; }
    ['matPT', 'matTom', 'matFN', 'matFA', 'matAt', 'matSoma'].forEach((k) => { if (S[k]) { S[k].dispose(); S[k] = null; } });
    if (S.quad) { S.quad.geometry.dispose(); S.quad = null; }
    S.dados = null; S.bvh = null; S.gen = null; if (S.fase !== 'pronto') S.fase = 'parado';
  }
  function parar() { if (S) pararGPU(); }

  /* ═════════════════════════════════════ JANELA ═════════════════════════════════════ */
  let J = null;
  function css() {
    if (document.getElementById('rr297-css')) return; const st = document.createElement('style'); st.id = 'rr297-css';
    st.textContent = '.rr296-jan{position:fixed;z-index:100050;left:60px;top:70px;width:min(860px,calc(100vw - 24px));height:min(600px,calc(100vh - 90px));min-width:300px;min-height:220px;resize:both;overflow:hidden;display:flex;flex-direction:column;background:var(--surface,#14171c);color:var(--text,#e5e7eb);border:1px solid rgba(127,127,127,.35);border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.5);font-size:13px}'
      + '.rr296-cab{display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:move;user-select:none;border-bottom:1px solid rgba(127,127,127,.25)}.rr296-cab b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rr296-cab button{cursor:pointer}'
      + '.rr296-barra{height:6px;background:rgba(127,127,127,.25);margin:0 8px;border-radius:3px;overflow:hidden}.rr296-prog{height:100%;width:0;background:linear-gradient(90deg,#3b82f6,#22c55e);transition:width .25s}'
      + '.rr296-st{font-size:11.5px;opacity:.8;padding:3px 10px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rr296-vista{position:relative;flex:1;overflow:hidden;background:repeating-conic-gradient(#20242b 0 25%,#1a1d23 0 50%) 0 0/20px 20px;cursor:grab;touch-action:none}.rr296-vista.arr{cursor:grabbing}'
      + '.rr296-vista canvas{position:absolute;left:0;top:0;transform-origin:0 0;image-rendering:auto;box-shadow:0 0 0 1px rgba(255,255,255,.12)}'
      + '.rr296-cfg{position:absolute;inset:0;overflow:auto;background:var(--surface,#14171c);padding:10px 14px;z-index:2;cursor:auto}.rr296-cfg h4{margin:12px 0 4px;font-size:12.5px;opacity:.85}'
      + '.rr296-cfg label{display:flex;align-items:center;gap:8px;margin:4px 0}.rr296-cfg label>span{flex:0 0 228px}.rr296-cfg select,.rr296-cfg input[type=number]{flex:1;min-width:0}.rr296-cfg .nota{font-size:11.5px;opacity:.7;margin:2px 0 6px}'
      + '.rr296-cfg .op{display:flex;align-items:center;gap:8px;margin:4px 0}.rr296-cfg .op>input[type=checkbox]{width:auto;flex:none;margin:0}.rr296-cfg .op>span{flex:0 0 200px}.rr296-cfg .op.off>:not(input[type=checkbox]):not(span){opacity:.4;pointer-events:none}.rr296-cfg .op.off>span{opacity:.6}'
      + '.rr296-cfg .linha{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.rr296-cfg.raster .so-pt{opacity:.4}@media (max-width:560px){.rr296-cfg label>span,.rr296-cfg .op>span{flex-basis:130px}}';
    (document.head || document.documentElement).appendChild(st);
  }
  function status(t) { if (J) J.querySelector('.rr296-st').textContent = t; }
  const fmtT = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + (s % 60) + ' s'; };
  function atualizarBarra() {
    if (!J || !S) return; const bar = J.querySelector('.rr296-prog'); let pct = 0, txt = '';
    if (S.fase === 'coleta') { pct = Math.min(30, 30 * ((S.dados && S.dados.nt) || 0) / Math.max(1, Math.min(S.estimado, S.cfg.triangulos))); txt = 'Fotografando a cena: ' + ((S.dados && S.dados.nt) || 0).toLocaleString('pt-BR') + ' triângulos de ' + S.nMalhas + ' malhas…'; }
    else if (S.fase === 'bvh') { pct = 32; txt = 'Organizando a geometria (BVH) — ' + (S.dados.nt || 0).toLocaleString('pt-BR') + ' triângulos…'; }
    else if (S.fase === 'texturas') { pct = 36; txt = 'Enviando para a placa de vídeo…'; }
    else if (S.fase === 'render' || S.fase === 'pronto') {
      const amin = Math.min(...S.blocos.map((b) => b.n)), meta = S.meta, fin = Number.isFinite(meta);
      const tot = fin ? S.blocos.length * meta : 1, f = fin ? Math.min(tot, S.blocos.reduce((a, b) => a + Math.min(b.n, meta), 0)) : 0;
      pct = fin ? (S.raster ? 0 : 38) + (S.raster ? 100 : 62) * f / Math.max(1, tot) : 100 * (1 - 1 / (1 + amin / 64));
      const dec = performance.now() - S.tRender, rest = fin && f > 0 && S.fase === 'render' ? dec * (tot - f) / f : 0;
      txt = (S.fase === 'pronto' ? '✅ Pronto' : (S.pausado ? '⏸ Pausado' : '🔆 Refinando')) + ' · ' + (fin ? amin + '/' + meta : amin + ' (sem meta)') + ' amostras/pixel · ' + S.W + '×' + S.H + ' · ' + (S.raster ? 'rasterizado' : 'path tracing' + (S.matAt ? ' + filtro de ruído' : '')) + ' · ' + fmtT((S.fase === 'pronto' ? S.tFim : performance.now()) - S.tRender) + (rest ? ' · falta ~' + fmtT(rest) : '') + ' · ' + S.kBlocos.toFixed(1) + ' blocos/quadro';
    } else if (S.fase === 'parado') txt = 'Parado.';
    if (S.fase === 'pronto') pct = 100;
    bar.style.width = pct.toFixed(1) + '%'; bar.title = Math.floor(pct) + ' %';
    status((S.fase === 'render' || S.fase === 'pronto' ? Math.floor(pct) + ' % · ' : '') + txt); const bp = J.querySelector('[data-rr="pausa"]'); if (bp) bp.textContent = S.pausado ? '▶' : '⏸';
  }
  function criarJanela() {
    css(); J = document.createElement('div'); J.className = 'rr296-jan';
    J.innerHTML = '<div class="rr296-cab"><b>📸 Render realista</b><button class="btn sm secondary" data-rr="pausa" title="Pausar / continuar">⏸</button><button class="btn sm secondary" data-rr="mais" title="Refinar mais (dobra a meta de amostras)">➕</button><button class="btn sm secondary" data-rr="caber" title="Caber na janela (duplo clique na imagem)">⤢</button><button class="btn sm secondary" data-rr="png" title="Salvar a imagem (PNG)">💾 PNG</button><button class="btn sm secondary" data-rr="cfg" title="Configurações e novo render">⚙️</button><button class="btn sm secondary" data-rr="fechar" title="Fechar (interrompe o render)">✕</button></div>'
      + '<div class="rr296-barra"><div class="rr296-prog"></div></div><div class="rr296-st"></div><div class="rr296-vista"><canvas width="16" height="9"></canvas></div>';
    document.body.appendChild(J); ligarJanela();
  }
  function abrirJanela() {
    if (!J) criarJanela();
    J.style.display = 'flex';
    const cv = J.querySelector('canvas');
    if (S) { cv.width = S.W; cv.height = S.H; S.ctx = cv.getContext('2d'); S.ctx.fillStyle = '#0d0f12'; S.ctx.fillRect(0, 0, S.W, S.H); S.cv = cv; const c = J.querySelector('.rr296-cfg'); if (c) c.remove(); setTimeout(caber, 0); }
  }
  let vz = { s: 1, x: 0, y: 0 };
  function aplicarVista() { const cv = J && J.querySelector('canvas'); if (cv) cv.style.transform = 'translate(' + vz.x + 'px,' + vz.y + 'px) scale(' + vz.s + ')'; }
  function caber() { const v = J && J.querySelector('.rr296-vista'), cv = J && J.querySelector('canvas'); if (!v || !cv) return; const s = Math.min(v.clientWidth / cv.width, v.clientHeight / cv.height) * 0.98; vz = { s, x: (v.clientWidth - cv.width * s) / 2, y: (v.clientHeight - cv.height * s) / 2 }; aplicarVista(); }
  function ligarJanela() {
    const cab = J.querySelector('.rr296-cab'), vista = J.querySelector('.rr296-vista');
    let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; arr = { x: e.clientX - J.offsetLeft, y: e.clientY - J.offsetTop }; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; J.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - arr.x)) + 'px'; J.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - arr.y)) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    let pan = null;
    vista.addEventListener('pointerdown', (e) => { if (e.target.closest('.rr296-cfg')) return; pan = { x: e.clientX - vz.x, y: e.clientY - vz.y }; vista.classList.add('arr'); vista.setPointerCapture(e.pointerId); });
    vista.addEventListener('pointermove', (e) => { if (!pan) return; vz.x = e.clientX - pan.x; vz.y = e.clientY - pan.y; aplicarVista(); });
    vista.addEventListener('pointerup', () => { pan = null; vista.classList.remove('arr'); });
    vista.addEventListener('wheel', (e) => { if (e.target.closest('.rr296-cfg')) return; e.preventDefault(); const r = vista.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, k = Math.exp(-e.deltaY * 0.0015), s2 = Math.max(0.05, Math.min(16, vz.s * k)); vz.x = mx - (mx - vz.x) * (s2 / vz.s); vz.y = my - (my - vz.y) * (s2 / vz.s); vz.s = s2; aplicarVista(); }, { passive: false });
    vista.addEventListener('dblclick', (e) => { if (!e.target.closest('.rr296-cfg')) caber(); });
    J.addEventListener('keydown', (e) => e.stopPropagation()); J.addEventListener('keyup', (e) => e.stopPropagation());
    J.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rr]'); if (!b) return; const a = b.dataset.rr;
      if (a === 'fechar') { parar(); J.remove(); J = null; S = null; }
      else if (a === 'pausa' && S) { S.pausado = !S.pausado; atualizarBarra(); }
      else if (a === 'mais' && S && (S.fase === 'render' || S.fase === 'pronto') && S.acc) { if (!Number.isFinite(S.meta)) return; S.meta = Math.min(S.floatBlend ? 65536 : 1024, S.meta * 2); if (S.fase === 'pronto') { S.fase = 'render'; if (S.cfg.pausar3D) pausar3D(true); } toast('Meta: ' + S.meta + ' amostras por pixel.'); }
      else if (a === 'caber') caber();
      else if (a === 'png') salvarPNG();
      else if (a === 'cfg') mostrarCfg();
    });
  }
  function salvarPNG() {
    const cv = J && J.querySelector('canvas'); if (!cv || !S) return;
    cv.toBlob((bl) => { if (!bl) return; const a = document.createElement('a'), d = new Date(); a.download = 'render-realista-' + d.toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.png'; a.href = URL.createObjectURL(bl); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }, 'image/png');
  }
  function mostrarCfg() {
    if (!J) { criarJanela(); status('Escolha a câmera e as configurações e clique em Iniciar.'); }
    J.style.display = 'flex'; const velho = J.querySelector('.rr296-cfg'); if (velho) velho.remove();
    const c = cfgLer(), V = window.View3D, temNeb = !!(V && V._engine && V._engine.scene && V._engine.scene.fog);
    const sel = (k, ops) => '<select data-k="' + k + '">' + ops.map(([v, r]) => '<option value="' + v + '"' + (String(c[k]) === String(v) ? ' selected' : '') + '>' + r + '</option>').join('') + '</select>';
    const num = (k, mn, mx, st) => '<input type="number" data-k="' + k + '" min="' + mn + '" max="' + mx + '" step="' + st + '" value="' + c[k] + '">';
    /* linha com caixa de marcar (liga/desliga) + o valor da opção — [297ª] "Cada opção deve poder ser ativada e desativada." */
    const op = (chk, rot, ctrl, tit, cls) => '<div class="op' + (chk && !c[chk] ? ' off' : '') + (cls ? ' ' + cls : '') + '" title="' + (tit || '') + '">' + (chk ? '<input type="checkbox" data-k="' + chk + '"' + (c[chk] ? ' checked' : '') + '>' : '<input type="checkbox" checked disabled style="visibility:hidden">') + '<span>' + rot + '</span>' + (ctrl || '') + '</div>';
    const cams = [['jogador', '🧍 Visão do personagem (fotografada no clique em Iniciar)']].concat(camerasDoMapa().map((x) => [x.id, x.rotulo]));
    const d = document.createElement('div'); d.className = 'rr296-cfg' + (c.motor === 'raster' ? ' raster' : '');
    d.innerHTML = '<h4>⚙️ Motor</h4>'
      + '<label><span>Motor do render</span>' + sel('motor', [['pathtracing', 'Path tracing (luz física: reflexos, luz indireta, vidro)'], ['raster', 'Rasterizado acumulado (o visual do 3D, nítido, em segundos)']]) + '</label>'
      + '<div class="nota">Path tracing: a luz quica de verdade, com filtro de ruído que preserva as bordas. Rasterizado acumulado: o mesmo visual do 3D em tempo real (todas as texturas e materiais), superamostrado e com sombras suaves — as opções marcadas (PT) só valem no path tracing.</div>'
      + '<h4>🎥 Câmera e imagem</h4>'
      + '<label><span>Câmera</span>' + sel('camera', cams) + '</label>'
      + '<label><span>Resolução</span>' + sel('resolucao', Object.keys(RES).map((k) => [k, RES[k][2]])) + '</label>'
      + op('amostrasOn', 'Parar em (amostras/pixel)', num('amostras', 1, 65536, 1), 'Desmarcado: refina sem parar até você pausar ou fechar. Com o filtro de ruído, 32–128 já ficam limpas.')
      + op(null, 'Amostras por bloco a cada passada (PT)', num('sppPassada', 1, 16, 1), '1 = mais fluido; 4 = termina antes', 'so-pt')
      + op('jitter', 'Anti-serrilhado (sorteio dentro do pixel)', '', 'Bordas lisas (superamostragem)')
      + op('pausar3D', 'Pausar o 3D durante o render', '', 'O quadro do 3D deixa de ser desenhado e a placa de vídeo fica toda para o render (muito mais rápido). Volta sozinho ao terminar ou fechar.')
      + '<h4>💡 Luz</h4>'
      + op('indiretaOn', 'Luz indireta: ricochetes (PT)', num('ricochetes', 1, 12, 1), 'Desmarcado: só luz direta (rápido). 2 = rápido; 4 = interiores bons; 8 = cantos escuros corretos', 'so-pt')
      + op('roleta', 'Roleta-russa (corta caminhos fracos) (PT)', '', 'Mais rápido com a mesma média; desmarcado = todos os caminhos até o fim', 'so-pt')
      + op('reflexos', 'Reflexos (metais, vernizes, pisos polidos) (PT)', '', '', 'so-pt') + op('refracao', 'Refração (vidros grossos desviam a luz) (PT)', '', 'Desmarcado: vidro fino', 'so-pt')
      + op('solOn', 'Sol (intensidade ×)', num('solK', 0, 10, 0.1)) + op('sombrasSuaves', 'Sombras suaves (o Sol como disco)', '')
      + op('ceuOn', 'Luz do céu (intensidade ×) (PT)', num('ceuK', 0, 10, 0.1), 'Iluminação do céu do cenário, amostrada por importância', 'so-pt')
      + '<label class="so-pt"><span>De onde vem a luz do céu (PT)</span>' + sel('ceuFonte', [['luzes', 'Luz de ambiente do 3D (igual ao tempo real)'], ['fundo', 'Cor do fundo (céu aberto, mais claro)']]) + '</label>'
      + op('luzesCena', 'Luzes do cenário (até 16 mais fortes) (PT)', '', '', 'so-pt')
      + op('hdriOn', 'HDRI de ambiente (.hdr) (PT)', '<input type="file" accept=".hdr" data-hdri style="flex:1;min-width:0">', 'Mapa de ambiente Radiance .hdr (32 bits): ilumina e reflete na cena, amostrado por importância. Fica carregado nesta sessão.', 'so-pt')
      + '<div class="nota" data-hdri-nome>' + (HDRI ? 'Carregado: ' + HDRI.nome + ' (' + HDRI.w + ' × ' + HDRI.h + ')' : 'Nenhum HDRI carregado — vale o céu do cenário.') + '</div>'
      + op(null, 'Intensidade do HDRI (×)', num('hdriK', 0, 50, 0.1), '', 'so-pt') + op(null, 'Girar o HDRI (graus)', num('hdriRot', -360, 360, 1), '', 'so-pt') + op('hdriFundo', 'HDRI visível como fundo', '', 'Desmarcado: o fundo continua o céu do cenário', 'so-pt')
      + '<h4>🌫️ Neblina</h4>' + (temNeb ? '' : '<div class="nota">A cena não tem neblina agora (Configurações 3D) — as opções abaixo não terão efeito.</div>')
      + op('neblina', 'A neblina participa do render', '', 'Desmarcado: o render ignora a neblina')
      + op(null, 'Densidade da neblina (×) (PT)', num('neblinaDens', 0.05, 20, 0.05), '', 'so-pt') + op('neblinaSol', 'Raios de sol na neblina (força ×) (PT)', num('neblinaSolK', 0, 10, 0.1), 'A luz do Sol espalhada na neblina, com as sombras dos objetos', 'so-pt')
      + '<h4>🖼️ Texturas e nitidez</h4>'
      + op('texturas', 'Texturas dos materiais (PT)', sel('texRes', [['alta', 'Alta (256 px por textura, mipmaps)'], ['media', 'Média (128 px)']]), '', 'so-pt')
      + op('mapasPBR', 'Mapas PBR: normal, rugosidade, metal (PT)', '', 'Relevo e acabamento de cada ponto do material', 'so-pt')
      + op('denoise', 'Filtro de ruído que preserva bordas (força ×) (PT)', num('denoiseForca', 0.1, 5, 0.1), 'À-trous guiado por normal, distância e cor da superfície: limpa o granulado sem borrar as texturas', 'so-pt')
      + '<h4>📷 Lente e tons</h4>'
      + op('dof', 'Profundidade de campo: abertura (cm) (PT)', num('abertura', 0, 50, 0.1), '', 'so-pt') + op('focoAuto', 'Foco automático (centro da imagem)', '', '', 'so-pt') + op(null, 'Distância de foco (m) se manual', num('foco', 0.05, 2000, 0.1), '', 'so-pt')
      + op('exposicaoOn', 'Exposição personalizada (×)', num('exposicao', 0.05, 20, 0.05), 'Desmarcado: 1 (como o 3D)')
      + '<label><span>Mapeamento de tons</span>' + sel('tons', [['neutro', 'Neutro (cores como no 3D; padrão)'], ['aces', 'ACES (filme)'], ['reinhard', 'Reinhard (suave)'], ['linear', 'Linear (corta o claro)']]) + '</label>'
      + op('limiteOn', 'Limite de brilho por amostra (anti "vagalumes") (PT)', num('limite', 1, 1000, 1), '', 'so-pt')
      + '<h4>⚡ Desempenho</h4>'
      + '<label><span>Fluidez do 3D durante o render</span>' + sel('fluidez', Object.keys(FLUIDEZ).map((k) => [k, FLUIDEZ[k][1]])) + '</label>'
      + op(null, 'Geometria até (m) em volta (PT)', num('distancia', 5, 2000, 5), 'Além disso, só o que está no campo de visão (até 400 m)', 'so-pt')
      + '<label class="so-pt"><span>Orçamento de triângulos (PT)</span>' + sel('triangulos', [[150000, '150 mil (leve)'], [400000, '400 mil'], [800000, '800 mil'], [1500000, '1,5 milhão (pesado)']]) + '</label>'
      + '<div class="nota">O render usa a mesma placa de vídeo do 3D, em pequenos blocos por quadro. Andar ou girar a câmera depois de iniciar não muda o enquadramento; no rasterizado, objetos que se moverem durante o render entram nas amostras seguintes.</div>'
      + '<div class="linha"><button class="btn btn-primary btn-sm" data-rr2="ini">▶ Iniciar render</button><button class="btn btn-sm" data-rr2="pad">↺ Padrões</button>' + (S && S.acc ? '<button class="btn btn-sm" data-rr2="volta">Voltar à imagem</button>' : '') + '</div>';
    J.querySelector('.rr296-vista').appendChild(d);
    const ler = () => { const o = cfgLer(); d.querySelectorAll('[data-k]').forEach((el) => { const k = el.dataset.k; if (el.type === 'checkbox') o[k] = el.checked; else if (el.type === 'number' || typeof PADRAO[k] === 'number') { const v = parseFloat(String(el.value).replace(',', '.')); if (Number.isFinite(v)) o[k] = v; } else o[k] = el.value; }); return o; };
    d.addEventListener('change', (e) => {
      if (e.target.matches('input[type=checkbox][data-k]')) { const op2 = e.target.closest('.op'); if (op2) op2.classList.toggle('off', !e.target.checked); }
      if (e.target.dataset.k === 'motor') d.classList.toggle('raster', e.target.value === 'raster');
      if (e.target.matches('[data-hdri]')) {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        const r = new FileReader(); r.onload = () => { try { const h = lerHDR(new Uint8Array(r.result)); HDRI = Object.assign({ nome: f.name }, h); const nt = d.querySelector('[data-hdri-nome]'); if (nt) nt.textContent = 'Carregado: ' + f.name + ' (' + h.w + ' × ' + h.h + ')'; const ck = d.querySelector('[data-k="hdriOn"]'); if (ck && !ck.checked) { ck.checked = true; ck.closest('.op').classList.remove('off'); } cfgGravar(ler()); toast('🌅 HDRI carregado: ' + f.name); } catch (er) { toast('Não foi possível ler o .hdr: ' + er.message, 'danger'); } };
        r.readAsArrayBuffer(f); return;
      }
      cfgGravar(ler());
    });
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-rr2]'); if (!b) return; if (b.dataset.rr2 === 'ini') { const o = ler(); cfgGravar(o); if (o.hdriOn && !HDRI && o.motor !== 'raster') toast('Nenhum HDRI carregado — vale o céu do cenário.', 'warn'); iniciar(o); } else if (b.dataset.rr2 === 'pad') { cfgGravar(PADRAO); mostrarCfg(); } else d.remove(); });
  }

  setInterval(() => {
    const ref = document.getElementById('v3d-search'); if (!ref || document.getElementById('v3d-render-realista')) return;
    /* [317ª] "No 'Ver em 3D', no cabeçalho, há o botão 'Render'. Este botão deve ficar no botão lateral direito, no botão vertical 'Ferramentas',
       junto com os demais." — vira ferramenta (classe v3d-btn-ferr: some do cabeçalho, salvo com "ferramentas no cabeçalho") e entra na lista */
    const V = window.View3D; if (V && Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-render-realista')) V._FERRAMENTAS_CABECALHO = ['v3d-render-realista'].concat(V._FERRAMENTAS_CABECALHO);
    const b = document.createElement('button'); b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-render-realista'; b.textContent = '📸 Render';
    b.title = 'Render realista desta vista ou de um objeto Câmera (path tracing com filtro de ruído, ou rasterizado acumulado) — numa janela, sem travar o 3D';
    b.addEventListener('click', (e) => { e.stopPropagation(); mostrarCfg(); }); ref.insertAdjacentElement('afterend', b);
  }, 1000);
  /* [375ª B] já está de fábrica? → o botão ↺ fica esmaecido (js/fabrica-375.js) */
  (window.FABRICA375 = window.FABRICA375 || []).push(['[data-rr2="pad"]', () => { const c = cfgLer(); return Object.keys(PADRAO).every((k) => JSON.stringify(c[k]) === JSON.stringify(PADRAO[k])); }]);
  window.RenderRealista = { abrir: mostrarCfg, iniciar, parar, cameraThree, camerasDoMapa, lerHDR, get sessao() { return S; }, PADRAO, definirHDRI: (h) => { HDRI = h; } };
})();
