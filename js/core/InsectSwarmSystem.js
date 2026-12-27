/* js/core/InsectSwarmSystem.js — [161ª rodada, 05/10/2026] Insetos voando em volta das lâmpadas (window.InsectSwarmSystem).
 *
 * Pedido (prompt 17): "THREE.Points [...] 200 a 500 partículas como vértices de UMA geometria, uma chamada de desenho [...] ShaderMaterial com
 * textura alfa minúscula (8×8) [...] no Vertex Shader, uTargetPosition (centro da luminária ativa) e uTime; órbita com sin/cos + ruído 3D no GLSL
 * com ID único por partícula [...] lâmpada desligada (interruptor ou disjuntor) → alvo vai ao chão e as partículas somem aos poucos [...]
 * incandescente = mais partículas; LED = −75 % [...] mais insetos quando o clima passa de STORM para uma noite quente e limpa [...] setEnabled(bool)
 * remove o sistema da cena (100 % de economia) [...] salvar as âncoras por lâmpada no IndexedDB [...] dispose ao deletar".
 *
 * A FÍSICA DE ATRAÇÃO (aproximação comportamental, toda na GPU):
 *   - Cada inseto tem um ID (aId), uma fase e um raio de órbita próprios (atributos fixos — sobem para a GPU UMA vez).
 *   - Posição = alvo + órbita elíptica inclinada (cos/sen do tempo com velocidade angular própria) + RUÍDO de gradiente 3D (Perlin) amostrado em
 *     (ID, tempo): é o "zigue-zague" de inseto batendo asa. O ruído desloca mais quanto mais longe da lâmpada (perto da luz o voo fica mais "preso").
 *   - "Atração" (fototaxia): o raio de órbita encolhe em direção à lâmpada com o tempo (k·sen² pulsante) e volta — os insetos "batem" na luz e
 *     se afastam, como mariposas.
 *   - A CPU só atualiza 4 números por quadro para TODOS os enxames (uTime compartilhado) e o alvo/opacidade quando a lâmpada muda (evento).
 *
 * DENSIDADE (pesquisa: Universidade de Bristol — lâmpada de filamento atraiu ~80 % dos insetos; fluorescente ~15 %; LED 2–3 %):
 *   incandescente 400 · fluorescente 200 · LED 100 (−75 %); × noite quente (> 18 °C ≈ 1, frio < 12 °C ≈ 0,2); chuva/tempestade = 0; até 3 h depois
 *   de uma tempestade, noite limpa = ×1,5. De dia não há enxame (insetos noturnos).
 *
 * DADOS: obj.eletrica.lampada = 'led'|'fluorescente'|'incandescente' (tipo de lâmpada da luminária, painel ⚡) e map.ambiente.insetos =
 *   { ativo, ancoras: [{ lampId, offset:[x,y,z], quantidade }] }.
 */
(function () {
  'use strict';
  const TM = () => window.TimeManager, WS = () => window.WeatherEnvironmentSystem, IT = () => window.InfraTipos;
  const POR_TIPO = { incandescente: 400, fluorescente: 200, led: 100 };
  const MAX_ENXAMES = 8;   // só os 8 mais próximos da câmera (cada enxame = 1 draw call)

  const VERT = `attribute float aId; attribute vec3 aFase;
uniform float uTime; uniform vec3 uTarget; uniform float uRaio; uniform float uTam; uniform float uQueda;
varying float vA;
// ruído de gradiente 3D (Perlin clássico) — hash por seno, interpolação quíntica
vec3 hash3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453123); }
float ruido(vec3 p){
  vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(dot(hash3(i), f), dot(hash3(i + vec3(1,0,0)), f - vec3(1,0,0)), u.x),
                 mix(dot(hash3(i + vec3(0,1,0)), f - vec3(0,1,0)), dot(hash3(i + vec3(1,1,0)), f - vec3(1,1,0)), u.x), u.y),
             mix(mix(dot(hash3(i + vec3(0,0,1)), f - vec3(0,0,1)), dot(hash3(i + vec3(1,0,1)), f - vec3(1,0,1)), u.x),
                 mix(dot(hash3(i + vec3(0,1,1)), f - vec3(0,1,1)), dot(hash3(i + vec3(1,1,1)), f - vec3(1,1,1)), u.x), u.y), u.z);
}
void main(){
  float t = uTime * (0.6 + aFase.z * 0.9) + aFase.x * 6.2831;
  // fototaxia: o raio pulsa em direção à lâmpada (bate na luz e se afasta)
  float r = uRaio * (0.25 + 0.75 * aFase.y) * (0.55 + 0.45 * abs(sin(uTime * 0.35 + aId * 0.37)));
  vec3 orbita = vec3(cos(t) * r, sin(t * 1.7 + aId) * r * 0.45, sin(t) * r * (0.7 + 0.3 * aFase.z));
  vec3 caos = vec3(ruido(vec3(aId * 0.13, uTime * 1.9, 0.0)), ruido(vec3(aId * 0.17, 3.1, uTime * 1.7)), ruido(vec3(5.2, aId * 0.11, uTime * 2.1))) * (0.15 + r * 0.55);
  vec3 p = uTarget + orbita + caos;
  p.y = mix(p.y, uTarget.y - 2.5 + aFase.y * 0.05, uQueda);                // lâmpada apagou: pousam/descem
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uTam * (260.0 / -mv.z), 1.0, 9.0);
  vA = 1.0 - uQueda * 0.6;
}`;
  const FRAG = `uniform sampler2D uMapa; uniform float uOpac; uniform vec3 uCor; varying float vA;
void main(){
  float a = texture2D(uMapa, gl_PointCoord).a * uOpac * vA;
  if (a < 0.03) discard;
  gl_FragColor = vec4(uCor, a);
  #include <colorspace_fragment>
}`;

  /** Textura alfa 8×8: ponto borrado (corpo do inseto em voo rápido). */
  let _tex = null;
  function textura(T) {
    if (_tex) return _tex; const N = 8, d = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (x + 0.5) / N - 0.5, dy = (y + 0.5) / N - 0.5, r = Math.sqrt(dx * dx + dy * dy * 1.6) * 2; const i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = 40; d[i + 3] = Math.round(255 * Math.max(0, 1 - r) ** 1.4); }
    _tex = new T.DataTexture(d, N, N, T.RGBAFormat); _tex.needsUpdate = true; _tex.magFilter = T.LinearFilter; _tex.minFilter = T.LinearFilter; _tex.userData.compartilhado = true; return _tex;
  }

  class InsectSwarm {
    constructor(engine, lampId, quantidade) {
      const T = engine.THREE; this.engine = engine; this.lampId = lampId; this.max = 400;
      const g = new T.BufferGeometry(), n = this.max, pos = new Float32Array(n * 3), id = new Float32Array(n), fase = new Float32Array(n * 3);
      let s = 0; for (const ch of String(lampId)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < n; i++) { id[i] = i + rnd() * 1000; fase[i * 3] = rnd(); fase[i * 3 + 1] = rnd(); fase[i * 3 + 2] = rnd(); }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aId', new T.BufferAttribute(id, 1)); g.setAttribute('aFase', new T.BufferAttribute(fase, 3));
      g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);   // a posição real é calculada no shader
      this.mat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
        uniforms: { uTime: InsectSwarmSystem.tempo, uTarget: { value: new T.Vector3() }, uRaio: { value: 0.55 }, uTam: { value: 0.022 }, uQueda: { value: 0 }, uOpac: { value: 0 }, uCor: { value: new T.Color(0xd9cfae) }, uMapa: { value: textura(T) } } });   // perto da lâmpada o inseto aparece iluminado (pontinho claro)
      this.pts = new T.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 4; this.pts.raycast = () => {}; this.pts.userData.semPick = true; this.pts.userData.skip2D = true; this.pts.name = 'insetos:' + lampId;
      this.setQuantidade(quantidade); engine.scene.add(this.pts); this.ligada = null; this._tw = null;
    }
    setQuantidade(q) { this.quantidade = Math.max(0, Math.min(this.max, Math.round(q))); this.pts.geometry.setDrawRange(0, this.quantidade); }
    setAlvo(x, y, z) { this.mat.uniforms.uTarget.value.set(x, y, z); }
    /** Lâmpada acesa: aparecem (opacidade 1, voando). Apagada: descem e somem aos poucos (Tween.js). */
    setLigada(on) {
      if (this.ligada === on) return; this.ligada = on;
      const u = this.mat.uniforms, k = { o: u.uOpac.value, q: u.uQueda.value }, alvo = on ? { o: 1, q: 0 } : { o: 0, q: 1 };
      if (this._tw) try { this._tw.stop(); } catch (e) { /* ignora */ }
      if (!window.TWEEN) { u.uOpac.value = alvo.o; u.uQueda.value = alvo.q; return; }
      this._tw = new TWEEN.Tween(k).to(alvo, on ? 2500 : 4000).easing(TWEEN.Easing.Quadratic.InOut).onUpdate(() => { u.uOpac.value = k.o; u.uQueda.value = k.q; }).onComplete(() => { this._tw = null; }).start();
    }
    visivel() { return this.mat.uniforms.uOpac.value > 0.01 && this.quantidade > 0; }
    dispose() { if (this._tw) try { this._tw.stop(); } catch (e) { /* ignora */ } if (this.pts.parent) this.pts.parent.remove(this.pts); this.pts.geometry.dispose(); this.mat.dispose(); }
  }

  const InsectSwarmSystem = {
    tempo: { value: 0 },   // uniform compartilhado por todos os enxames
    enabled: true,
    _posTempestade: -1e9,  // hora (absoluta, em horas do cenário) do fim da última tempestade
    /** Liga/desliga o sistema inteiro: desligado, remove TODOS os Points da cena (zero custo). */
    setEnabled(on) {
      this.enabled = !!on; if (window.MapConfig) MapConfig.set({ ambienteInsetos: this.enabled });
      if (!this.enabled) this.limpar();
      this.salvar();
    },
    ativo() { const c = (window.MapConfig && MapConfig._cache) || {}; return this.enabled && c.ambienteInsetos !== false; },
    limpar(eng) { eng = eng || (window.View3D && View3D._engine); if (!eng || !eng._enxames) return; eng._enxames.forEach((s) => s.dispose()); eng._enxames.clear(); },
    tipoLampada(o) { const e = (o && o.eletrica) || {}; return POR_TIPO[e.lampada] ? e.lampada : 'led'; },
    /** Fator do ambiente: noite, temperatura, chuva e "noite quente depois da tempestade". */
    fatorAmbiente() {
      const tm = TM(), W = WS(); if (!tm) return 1;
      if (!tm.estado.noite) return 0;
      if (W && (W.estado === 'RAIN' || W.estado === 'STORM')) return 0;
      const T = tm.estado.temperatura == null ? tm.temperaturaExterna() : tm.estado.temperatura;
      let f = Math.max(0.2, Math.min(1.2, (T - 10) / 10));                 // 12 °C → 0,2; 20 °C → 1; 22 °C+ → 1,2
      const agoraH = tm.diaDoAno() * 24 + tm.hora();
      if (W && W.estado === 'CLEAN' && agoraH - this._posTempestade < 3) f *= 1.5;
      if (W && W.estado === 'CLOUDY') f *= 0.7;
      return f;
    },
    /** Passo (~2×/s): escolhe as lâmpadas mais próximas, ajusta quantidade, alvo e se estão acesas. */
    passo() {
      const v = window.View3D, eng = v && v._engine, map = v && v._map, E = window.Eletrica; if (!eng || !eng._ready || !map || !E || !v._running) return;
      if (!eng._enxames) eng._enxames = new Map();
      if (!this.ativo()) { if (eng._enxames.size) this.limpar(eng); return; }
      const fAmb = this.fatorAmbiente(), st = E.estado, simOn = !!(map.eletrica && map.eletrica.ativo && st && st.res && st.mapaId === map.id);
      const cam = eng.camera3 ? eng.camera3.position : { x: 0, y: 0, z: 0 };
      const pkPorId = new Map(); (eng.pickables || []).forEach((p) => { if (p && p.type === 'object' && p.ref) pkPorId.set(p.ref.id, p); });   /* [241ª] antes: find nos itens para CADA lâmpada (2.856 × 4.000 no campus, 2×/s) */
      const lamps = (window.Desempenho && Desempenho.daClasse ? Desempenho.daClasse(map, 'lampadas', (t) => E.classeDe(t) === 'lampada') : (map.objects || [])).filter((o) => E.classeDe(o.tipo) === 'lampada' && o.visibility !== false).map((o) => {
        const pk = pkPorId.get(o.id), pos = pk ? pk.pos : null;
        return pos ? { o, pos, d: Math.hypot(pos.x - cam.x, pos.y - cam.y, pos.z - cam.z), hy: pk.obb ? pk.obb.half.y : 0.05 } : null;
      }).filter(Boolean).sort((a, b) => a.d - b.d).slice(0, MAX_ENXAMES);
      const vivos = new Set(), ancoras = [];
      lamps.forEach((L) => {
        const acesa = !simOn || st.res.alimentados.has(L.o.id), luzOn = E.eDe(L.o).ligado !== false || simOn;
        const q = POR_TIPO[this.tipoLampada(L.o)] * fAmb, quer = acesa && luzOn && q >= 1 && L.d < 40;
        let s = eng._enxames.get(L.o.id);
        if (!s && !quer) return;
        if (!s) { s = new InsectSwarm(eng, L.o.id, q); eng._enxames.set(L.o.id, s); }
        vivos.add(L.o.id);
        const off = [0, -L.hy - 0.18, 0];
        s.setAlvo(L.pos.x + off[0], L.pos.y + off[1], L.pos.z + off[2]);
        if (quer) s.setQuantidade(q);
        s.setLigada(quer);
        ancoras.push({ lampId: L.o.id, offset: off.map((x) => Math.round(x * 1000) / 1000), quantidade: Math.round(q), tipo: this.tipoLampada(L.o) });
      });
      // enxames de lâmpadas que saíram do conjunto (longe/apagadas há tempo) ou foram apagadas do mapa: liberam a GPU
      eng._enxames.forEach((s, id) => { if (!vivos.has(id) || (!s.ligada && !s.visivel())) { s.dispose(); eng._enxames.delete(id); } });
      const sig = JSON.stringify(ancoras); if (sig !== this._sigAnc) { this._sigAnc = sig; this._ancoras = ancoras; this.salvar(map, { silencioso: true }); }   /* [184ª] insetos se espalhando = simulação: sem indicador */
    },
    serialize() { return { ativo: this.enabled, ancoras: this._ancoras || [] }; },
    deserialize(d) { d = d || {}; this.enabled = d.ativo !== false; this._ancoras = Array.isArray(d.ancoras) ? d.ancoras : []; return this; },
    salvar(map, opc) { map = map || (TM() && TM().Mapas.ativo()); if (map && TM()) TM().Mapas.gravar(map, 'insetos', this.serialize(), opc); },
  };
  window.InsectSwarmSystem = InsectSwarmSystem;
  window.InsectSwarm = InsectSwarm;
  if (TM()) {
    let mapaId = null;
    TM().on('onTick', () => { const m = TM().Mapas.ativo(); if (m && m.id !== mapaId) { mapaId = m.id; InsectSwarmSystem.deserialize((m.ambiente || {}).insetos); } try { InsectSwarmSystem.passo(); } catch (e) { console.warn('[Insetos]', e); } });
  }
  if (WS()) WS().on((e) => { if (e.antes === 'STORM' && TM()) InsectSwarmSystem._posTempestade = TM().diaDoAno() * 24 + TM().hora(); });
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt) => { InsectSwarmSystem.tempo.value = (InsectSwarmSystem.tempo.value + dt) % 3600; });

  // tipo de lâmpada no painel das luminárias (bloco próprio, abaixo do ⚡ Elétrica)
  function ganchoPainel() {
    if (!window.ObjectTypes) return;
    ['luminaria', 'luminaria-mesa'].forEach((tipo) => {
      const def = ObjectTypes.get(tipo); if (!def || def._insetos) return; def._insetos = true;
      const p0 = def.panelHtml, w0 = def.wirePanel;
      def.panelHtml = function (obj, ctx) { let h = ''; try { h = p0 ? p0.call(this, obj, ctx) || '' : ''; } catch (e) { h = ''; } const t = InsectSwarmSystem.tipoLampada(obj); return h + `<div class="map-panel-section"><div class="map-panel-section-title">🦟 Lâmpada e insetos</div><label class="map-panel-field" title="Lâmpadas de filamento atraem muito mais insetos (calor e UV); LED atrai ~75 % menos (Univ. de Bristol)."><span>Tipo de lâmpada</span><select id="ins-lamp">${[['led', 'LED'], ['fluorescente', 'Fluorescente'], ['incandescente', 'Incandescente (antiga)']].map(([v, r]) => `<option value="${v}"${t === v ? ' selected' : ''}>${r}</option>`).join('')}</select></label></div>`; };
      def.wirePanel = function (panel, obj, ctx, salvarCampo) { try { if (w0) w0.call(this, panel, obj, ctx, salvarCampo); } catch (e) { console.warn(e); } panel.querySelector('#ins-lamp')?.addEventListener('change', (e) => { IT().gravar(obj.id, 'eletrica', { lampada: e.target.value }, { refazer: false }); InsectSwarmSystem._sigAnc = ''; }); };
    });
  }
  ganchoPainel(); document.addEventListener('DOMContentLoaded', ganchoPainel);

  if (window.MapConfigExtras) MapConfigExtras.registrar({
    id: 'insetos', ordem: 12,
    html: (c) => `<div class="mapconfig-section"><h4>🦟 Insetos nas lâmpadas</h4><label class="radio-opt"><input type="checkbox" id="mc-insetos" ${c.ambienteInsetos !== false ? 'checked' : ''}><span><span class="t">Enxames em volta das lâmpadas acesas (à noite)</span><br><span class="d">Uma chamada de desenho por lâmpada (até 8, as mais próximas). Desligado: nada é desenhado.</span></span></label></div>`,
    wire: (modal) => { modal.querySelector('#mc-insetos')?.addEventListener('change', (e) => InsectSwarmSystem.setEnabled(e.target.checked)); },
  });
})();
