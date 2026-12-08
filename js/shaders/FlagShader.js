/* js/shaders/FlagShader.js — [161ª rodada, 05/10/2026] Shader de balanço da bandeira (window.FlagShader).
 *
 * Pedido (prompt 14): "NÃO utilize motores de física de tecidos baseados em CPU [...] THREE.ShaderMaterial customizado [...] no VERTEX SHADER,
 * modifique a coordenada Z dos vértices com ondas senoidais combinando tempo e posição horizontal:
 *   position.z += sin(position.x * 2.0 + uTime * speed) * amplitude * (position.x / flagWidth)
 * (multiplicar pela proporção da largura garante que a ponta presa ao mastro fique estática e só a ponta livre balance)".
 *
 * A MATEMÁTICA DA ONDA (tudo na GPU, nenhuma conta por vértice na CPU):
 *   - k = x / L (0 no mastro, 1 na ponta livre). A amplitude cresce com k: o tecido preso não se mexe, a ponta "chicoteia".
 *   - onda principal: sen(f·x − ω·t). O sinal de MENOS faz a onda VIAJAR do mastro para a ponta (fase constante ⇒ x = ω·t/f cresce com t),
 *     que é o que o vento faz com o tecido. (A fórmula do prompt usa "+", que faria a onda andar da ponta para o mastro.)
 *   - onda secundária, mais lenta e que também varia com a altura (y): quebra a simetria — a bandeira não ondula como uma "telha".
 *   - k² na queda vertical: a ponta livre cede um pouco com a gravidade quando o vento enfraquece.
 *   - Iluminação: a inclinação da onda (derivada ∂z/∂x) dá a normal aproximada; uma luz difusa simples clareia/escurece as dobras — sem
 *     calcular normais na CPU.
 *   - uSpeed = 0 congela a animação NA HORA (a onda fica parada no formato do último instante): é o "isWindEnabled = false" do painel.
 *
 * OTIMIZAÇÃO: o uniform uTime é UM objeto compartilhado por TODAS as bandeiras (`FlagShader.tempo`) — o loop do 3D atualiza um único número
 * por quadro, não importa quantas bandeiras existam. Vento/força (uSpeed/uAmp) só mudam quando o clima muda (evento), não por quadro.
 */
(function () {
  'use strict';
  const VERT = `uniform float uTime; uniform float uSpeed; uniform float uAmp; uniform float uFreq; uniform float uLargura; uniform float uAltura;
varying vec2 vUv; varying float vLuz;
#include <common>
#include <fog_pars_vertex>
void main(){
  vUv = uv;
  vec3 p = position;
  float k = clamp(p.x / uLargura, 0.0, 1.0);                               // 0 no mastro, 1 na ponta livre
  float fase = p.x * uFreq - uTime * uSpeed;                                // onda viajando do mastro para a ponta
  float fase2 = p.x * uFreq * 0.55 + p.y * 1.7 - uTime * uSpeed * 0.63;
  float z = sin(fase) * uAmp * k + sin(fase2) * uAmp * 0.35 * k;
  p.z += z;
  p.y -= k * k * uAltura * 0.04 * (1.0 - clamp(uAmp * 6.0, 0.0, 1.0));     // ponta cede quando quase não venta
  // normal aproximada pela derivada da onda: dz/dx
  float dzdx = cos(fase) * uFreq * uAmp * k + cos(fase2) * uFreq * 0.55 * uAmp * 0.35 * k + (sin(fase) + 0.35 * sin(fase2)) * uAmp / uLargura;
  vec3 n = normalize(vec3(-dzdx, 0.0, 1.0));
  vLuz = 0.62 + 0.38 * abs(dot(n, normalize(vec3(0.35, 0.4, 0.85))));
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
  const FRAG = `uniform sampler2D uMapa; uniform float uBrilho;
varying vec2 vUv; varying float vLuz;
#include <common>
#include <fog_pars_fragment>
void main(){
  vec4 c = texture2D(uMapa, vUv);
  if (c.a < 0.5) discard;   // [165ª] Nepal: bandeira não retangular (fora do recorte o canvas é transparente)
  gl_FragColor = vec4(c.rgb * vLuz * uBrilho, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

  const FlagShader = {
    VERT, FRAG,
    /** uniform compartilhado por todas as bandeiras */
    tempo: { value: 0 },
    /** Material de uma bandeira. `tex` = textura da estampa; L/H = largura e altura do pano (m). */
    material(T, tex, L, H) {
      const u = T.UniformsUtils.merge([T.UniformsLib.fog, { uSpeed: { value: 3.2 }, uAmp: { value: 0.06 }, uFreq: { value: 2.0 }, uLargura: { value: L }, uAltura: { value: H }, uMapa: { value: tex }, uBrilho: { value: 1 } }]);
      u.uTime = this.tempo;   // mesmo objeto para todas (merge clona; reatribuímos a referência compartilhada)
      u.uMapa.value = tex;    // a textura não pode ser clonada pelo merge
      return new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: T.DoubleSide, fog: true });
    },
    /** Vento → uniforms. vento = parâmetro do clima (0,4 limpo … 3,2 tempestade). Desligado (isWindEnabled = false) → uSpeed = 0. */
    aplicarVento(mat, vento, ligado, L) {
      if (!mat || !mat.uniforms) return;
      const v = Math.max(0, +vento || 0.4);
      mat.uniforms.uSpeed.value = ligado ? 2.4 + 1.9 * v : 0;                         // rad/s: brisa ≈ 3,2; tempestade ≈ 8,5
      mat.uniforms.uAmp.value = Math.min(0.06 + 0.055 * v, 0.24) * Math.max(0.12, Math.min(1.6, (L || 1.3) / 1.3));   // m (proporcional ao tamanho da bandeira; [165ª] mín. 0,12 para a bandeira de mesa)
      mat.uniforms.uFreq.value = (2.0 + 0.35 * v) / Math.max(0.3, (L || 1.3) / 1.3);  // mais ondas curtas com vento forte
    },
    /** Por quadro: avança o relógio do shader (um número para todas as bandeiras). */
    tick(dt) { this.tempo.value = (this.tempo.value + dt) % 10000; },
  };
  window.FlagShader = FlagShader;
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt) => FlagShader.tick(dt));
})();
