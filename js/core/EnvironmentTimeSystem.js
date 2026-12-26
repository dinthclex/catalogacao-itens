/* js/core/EnvironmentTimeSystem.js — [161ª rodada, 05/10/2026] Céu procedural, Sol, sombras, neblina atmosférica e luzes internas noturnas no
 * "Ver em 3D" (window.EnvironmentTimeSystem) + painel "🌦️ Tempo e clima".
 *
 * Pedidos (prompts 12_tempo e 13_tempo):
 *   - céu "puramente matemático, sem texturas pesadas" → ShaderMaterial de gradiente numa esfera em volta da câmera (zênite/horizonte/disco e brilho
 *     do Sol/estrelas calculados no fragment shader pela direção do Sol). O addon THREE.Sky não faz parte do three.global.js do app; o prompt aceita
 *     "ou um ShaderMaterial de gradiente customizado".
 *   - "a cada atualização do relógio, calcule a posição do Sol (hora + dia do ano) e atualize o uniform sunPosition e UMA DirectionalLight" → a
 *     DirectionalLight que a Engine3D já tem (`_dirLight`) passa a seguir a posição solar real (TimeManager.sol, equações da NOAA).
 *   - "do pôr do sol ao amanhecer, castShadow = false e intensidade 0" → noite = Sol abaixo do horizonte (no inverno ~17h40, no verão ~19h em SP);
 *     o mapa de sombras inteiro deixa de ser desenhado. Também sem sombras com o céu muito encoberto (luz difusa não faz sombra dura).
 *   - "FogExp2 alaranjado/rosado no amanhecer e entardecer, reduzindo o plano de corte da câmera" → a neblina da cena vira FogExp2 com a cor do
 *     horizonte; densidade maior perto do horizonte do Sol e com clima ruim; o `far` da câmera encolhe até onde a neblina já esconde tudo.
 *   - "toggleNightLighting(isNight)": ao anoitecer, um Tween.js leva a intensidade das luzes das luminárias (e o tom das lâmpadas) até o máximo, de
 *     forma gradual; ao amanhecer volta ao nível de dia.
 *
 * CUSTO: céu = 1 draw call (esfera de 24×12 segmentos, sem textura). Tudo o que depende da hora/clima é recalculado só nos passos do relógio
 * (~2×/s) ou durante uma transição de clima; por quadro só se move a esfera/Lua com a câmera e o que o clima precisar (chuva/nuvens).
 *
 * Configurações (Configurações 3D › 🌦️ Tempo e clima, globais do app): ambienteCeu (padrão ligado), ambienteNeblina, ambienteLuzesNoturnas,
 * ambienteLuzDia (0–1, nível das luzes internas de dia), ambienteBrilhoNoite (luz mínima à noite), ambienteMaxGotas (500–5000), ambienteRelampagos.
 */
(function () {
  'use strict';
  const TM = () => window.TimeManager, WS = () => window.WeatherEnvironmentSystem, UI = () => window.InfraUI;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ceuAtivo = () => cfg().ambienteCeu !== false;
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpCor = (a, b, t) => { const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255; return (Math.round(lerp(ar, br, t)) << 16) | (Math.round(lerp(ag, bg, t)) << 8) | Math.round(lerp(ab, bb, t)); };

  // ───────────────────────── paleta do céu pela ELEVAÇÃO do Sol (graus) ─────────────────────────
  const PARADAS = [
    { e: -18, zen: 0x02040c, hor: 0x070c1a, sol: 0x000000, chao: 0x050608 },
    { e: -6, zen: 0x0b1630, hor: 0x283055, sol: 0x402030, chao: 0x0c0d12 },
    { e: -2, zen: 0x1d2e5c, hor: 0xd9785a, sol: 0xff6a3a, chao: 0x1a1718 },
    { e: 2, zen: 0x3c5f9e, hor: 0xffa36b, sol: 0xff8a40, chao: 0x2a2624 },
    { e: 8, zen: 0x3f78c9, hor: 0xffd2a0, sol: 0xffc070, chao: 0x34363a },
    { e: 20, zen: 0x2f6fd6, hor: 0xb9d6f2, sol: 0xfff0d0, chao: 0x3a3d43 },
    { e: 90, zen: 0x1f5fc8, hor: 0xa8cbef, sol: 0xfff8e8, chao: 0x3a3d43 },
  ];
  function paleta(elev) {
    let a = PARADAS[0], b = PARADAS[PARADAS.length - 1];
    if (elev <= a.e) b = a; else for (let i = 0; i < PARADAS.length - 1; i++) if (elev >= PARADAS[i].e && elev <= PARADAS[i + 1].e) { a = PARADAS[i]; b = PARADAS[i + 1]; break; }
    const t = a === b ? 0 : (elev - a.e) / (b.e - a.e);
    return { zen: lerpCor(a.zen, b.zen, t), hor: lerpCor(a.hor, b.hor, t), sol: lerpCor(a.sol, b.sol, t), chao: lerpCor(a.chao, b.chao, t) };
  }

  // ───────────────────────── shader do céu ─────────────────────────
  const VERT = `varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  p.z = p.w * 0.99999;   // sempre no fundo (plano de corte distante), sem depender do raio da esfera
  gl_Position = p;
}`;
  const FRAG = `uniform vec3 uSunDir; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uGround; uniform vec3 uSunColor;
uniform float uNublado; uniform float uNoite; uniform float uFlash; uniform float uSunVis;
uniform vec3 uFogCor; uniform float uFogForca; uniform float uFogFaixa;
varying vec3 vDir;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = h >= 0.0 ? mix(uHorizon, uZenith, pow(h, 0.45)) : mix(uHorizon, uGround, clamp(-h * 5.0, 0.0, 1.0));
  float mu = max(dot(d, uSunDir), 0.0);
  // brilho em volta do Sol (espalhamento de Mie aproximado por potências do cosseno) e o disco (~0,5°)
  vec3 brilho = uSunColor * (pow(mu, 8.0) * 0.30 + pow(mu, 90.0) * 0.55) * uSunVis;
  float disco = smoothstep(0.99955, 0.99975, mu) * uSunVis;
  col += brilho * (1.0 - uNublado * 0.85);
  col = mix(col, uSunColor * 1.5 + 0.2, disco * (1.0 - uNublado));
  // estrelas: hash da direção quantizada (só à noite, céu limpo, acima do horizonte)
  if (uNoite > 0.01 && h > 0.0) { float s = step(0.9977, hash(floor(d * 420.0))); col += vec3(s) * uNoite * (1.0 - uNublado) * 0.85 * smoothstep(0.0, 0.2, h); }
  // céu encoberto: dessatura para o cinza das nuvens
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, vec3(lum) * 0.92, uNublado * 0.85);
  // [294ª] neblina cobrindo o horizonte: abaixo do horizonte, a cor da neblina; acima, some numa faixa de altura que depende de quão fechada ela está
  if (uFogForca > 0.0) { float fh = h <= 0.0 ? 1.0 : 1.0 - smoothstep(0.0, uFogFaixa, h); col = mix(col, uFogCor, fh * uFogForca); }
  col += vec3(0.75, 0.82, 1.0) * uFlash;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

  // ───────────────────────── som (trovão sintetizado, Web Audio — mesmo contexto de js/audio.js) ─────────────────────────
  const AmbienteSom = {
    trovao(atrasoS) {
      const A = window.AudioFX; if (!A) return; if (A._ensureUnlockListeners) A._ensureUnlockListeners();
      const ctx = A._ctx; if (!ctx || ctx.state !== 'running') return;
      const dur = 2.6, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
      let ult = 0; for (let i = 0; i < n; i++) { ult = ult * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = ult * 9; }   // ruído marrom (grave)
      const src = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
      const t0 = ctx.currentTime + (atrasoS || 0.8); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.9, t0 + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.buffer = buf; src.connect(lp); lp.connect(g); g.connect(ctx.destination); src.start(t0); src.stop(t0 + dur);
    },
  };
  window.AmbienteSom = AmbienteSom;

  // ───────────────────────── luzes internas (toggleNightLighting) ─────────────────────────
  const Luzes = {
    f: null, alvo: null, _tw: null,
    nivelDia() { const v = cfg().ambienteLuzDia; return isFinite(+v) ? Math.max(0, Math.min(1, +v)) : 0.35; },
    /** Pedido: "interpolar suavemente a intensidade e o tom emissivo das lâmpadas [...] dos cômodos com circuitos ativos, ligando-as de forma gradual". */
    toggleNightLighting(isNight, imediato) {
      const alvo = cfg().ambienteLuzesNoturnas === false ? 1 : (isNight ? 1 : this.nivelDia());
      if (this.f == null || imediato || !window.TWEEN) { this.f = alvo; this.alvo = alvo; this.aplicar(); return; }
      if (this.alvo === alvo) return; this.alvo = alvo;
      if (this._tw) try { this._tw.stop(); } catch (e) { /* ignora */ }
      const k = { f: this.f };
      this._tw = new TWEEN.Tween(k).to({ f: alvo }, 3200).easing(TWEEN.Easing.Quadratic.InOut).onUpdate(() => { this.f = k.f; this.aplicar(); }).onComplete(() => { this._tw = null; this.f = alvo; this.aplicar(); }).start();
    },
    /** Aplica o fator atual às luzes das luminárias e às malhas delas (só as energizadas; as apagadas pelo sistema elétrico ficam apagadas). */
    aplicar() {
      const eng = window.View3D && View3D._engine, E = window.Eletrica; if (!eng || !eng.scene || !E || this.f == null) return;
      const map = View3D._map; if (!map) return;
      const st = E.estado, simOn = !!(map.eletrica && map.eletrica.ativo && st && st.res && st.mapaId === map.id);
      const f = ceuAtivo() ? this.f : 1;
      const lamp = new Map(); (map.objects || []).forEach((o) => { if (E.classeDe(o.tipo) === 'lampada') lamp.set(o.id, !simOn || st.res.alimentados.has(o.id)); });
      if (!lamp.size) return;
      (eng._dynamicLights || []).forEach((l) => {
        const id = l.userData && l.userData.ownerObjId; if (!lamp.has(id)) return;
        if (l.userData._intensidadeOriginal === undefined) l.userData._intensidadeOriginal = l.intensity || 1;
        l.intensity = lamp.get(id) ? l.userData._intensidadeOriginal * f * (simOn && E.fatorDimmer ? E.fatorDimmer(map, id) : 1) : 0;   /* [250ª] dimmer */
      });
      const comLamp = new Set(); (eng._pickMeshes || []).forEach((m) => { const r = m.userData && m.userData.odLampada && m.userData.pick && m.userData.pick.ref; if (r) comLamp.add(r.id); });   // [189ª] luminárias detalhadas (ObjDet)
      (eng._pickMeshes || []).forEach((m) => {
        const r = m.userData && m.userData.pick && m.userData.pick.ref; if (!r || !lamp.has(r.id) || !lamp.get(r.id) || !m.material || Array.isArray(m.material)) return;
        if (comLamp.has(r.id) && !m.userData.odLampada) return;   // [189ª] carcaça, haste, cúpula de metal… ficam na cor delas; só a lâmpada/difusor muda
        if (!m.userData.envLuz) { m.material = m.material.clone(); m.userData.envLuz = { cor: m.material.color ? m.material.color.getHex() : null, emis: m.material.emissive ? m.material.emissive.getHex() : null, ei: m.material.emissiveIntensity }; }
        const b = m.userData.envLuz, mt = m.material;
        if (m.userData.odLampada) { if (b.ei != null) mt.emissiveIntensity = b.ei * (0.35 + 0.65 * f) * (simOn && E.fatorDimmer ? E.fatorDimmer(map, r.id) : 1); return; }   // [189ª] a lâmpada mantém a cor da temperatura escolhida; só o brilho acompanha a noite
        if (mt.emissive && b.emis != null) mt.emissive.setHex(lerpCor(b.emis, 0xffd98a, 0.75 * f));            // tom emissivo quente
        else if (mt.color && b.cor != null) mt.color.setHex(lerpCor(lerpCor(b.cor, 0x6c7480, 0.6), b.cor, f)); // material sem emissivo (tubo): cor clara = acesa
      });
    },
  };

  // ───────────────────────── céu/Sol/neblina numa Engine3D ─────────────────────────
  function fxDe(eng) {
    if (!eng._envFX) eng._envFX = { ligado: false, ceu: null, sombra: null, farBase: null, fogOriginal: null, weather: WS() ? new (WS().WeatherFX)(eng) : null };
    return eng._envFX;
  }
  function criarCeu(eng) {
    const T = eng.THREE, fx = fxDe(eng);
    const mat = new T.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: T.BackSide, depthWrite: false, depthTest: true, fog: false,
      uniforms: { uSunDir: { value: new T.Vector3(0, 1, 0) }, uZenith: { value: new T.Color() }, uHorizon: { value: new T.Color() }, uGround: { value: new T.Color() }, uSunColor: { value: new T.Color() }, uNublado: { value: 0 }, uNoite: { value: 0 }, uFlash: { value: 0 }, uSunVis: { value: 1 }, uFogCor: { value: new T.Color() }, uFogForca: { value: 0 }, uFogFaixa: { value: 0.1 } },
    });
    /* [378ª] com "Low poly" ligado a esfera do céu era montada com 6 × 4 faces, como os objetos. Um triângulo desse tamanho passa por trás da câmera e é
       cortado bem em cima dela, onde a conta da perspectiva divide por zero: ele não era desenhado e ficavam faixas claras nos lados da tela. */
    const Esfera = T.SphereGeometry._original || T.SphereGeometry, m = new T.Mesh(new Esfera(10, 24, 12), mat);
    m.frustumCulled = false; m.renderOrder = -3000; m.raycast = () => {}; m.userData.semPick = true; m.userData.skip2D = true; m.name = 'ambiente:ceu';
    eng.scene.add(m); fx.ceu = m;
  }
  function descartarCeu(eng) { const fx = fxDe(eng); if (!fx.ceu) return; if (fx.ceu.parent) fx.ceu.parent.remove(fx.ceu); fx.ceu.geometry.dispose(); fx.ceu.material.dispose(); fx.ceu = null; }

  /** Desliga tudo e devolve a cena ao comportamento antigo (paleta por hora, neblina linear, Sol/Lua originais). */
  function desligar(eng) {
    const fx = fxDe(eng); if (!fx.ligado) return; fx.ligado = false;
    descartarCeu(eng); if (fx.weather) fx.weather.dispose();
    if (fx.fogOriginal) { eng.scene.fog = fx.fogOriginal; fx.fogOriginal = null; }
    if (eng.camera3 && fx.farBase) { eng.camera3.far = fx.farBase; eng.camera3.updateProjectionMatrix(); }
    if (eng._sunMesh) eng._sunMesh.visible = true;
    try { eng._aplicarSombras(); ORIG.updateSky.call(eng); } catch (e) { /* ignora */ }
    Luzes.f = null; Luzes.toggleNightLighting(false, true);
  }

  /** Aplica hora + clima no motor (passos do relógio, transições de clima e ao abrir o 3D). */
  function aplicar(eng) {
    if (!eng || !eng.scene || !eng.THREE || !TM()) return;
    const T = eng.THREE, fx = fxDe(eng), tm = TM(), W = WS(), c = cfg();
    if (!ceuAtivo()) { desligar(eng); return; }
    if (!fx.ligado) { fx.ligado = true; fx.fogOriginal = eng.scene.fog; fx.sombraLigada = null; }
    if (!fx.ceu) criarCeu(eng);
    const s = tm.sol(), elev = s.elevacao, P = W ? W.atual : { nublado: 0, nevoa: 1, corNuvem: 0xffffff }, nub = P.nublado || 0;
    const pal = paleta(elev), cinza = lerpCor(0xc9ced6, 0x3a3f47, sstep(0.55, 0.95, nub));
    const hor = lerpCor(pal.hor, lerpCor(cinza, pal.hor, 0.25), nub * 0.85), zen = lerpCor(pal.zen, cinza, nub * 0.8);
    // céu
    const u = fx.ceu.material.uniforms;
    u.uSunDir.value.set(s.dir.x, s.dir.y, s.dir.z); u.uZenith.value.setHex(zen); u.uHorizon.value.setHex(hor); u.uGround.value.setHex(pal.chao); u.uSunColor.value.setHex(pal.sol);
    u.uNublado.value = nub; u.uNoite.value = sstep(-4, -12, elev); u.uSunVis.value = sstep(-1.5, 1, elev);
    if (!eng.scene.background || !eng.scene.background.isColor) eng.scene.background = new T.Color();
    eng.scene.background.setHex(hor);
    // Sol: a DirectionalLight da engine segue a posição solar; à noite intensidade 0 e SEM sombras
    const dl = eng._dirLight, diaClaro = elev > 0;
    if (dl) {
      dl.intensity = diaClaro ? 0.95 * sstep(0, 10, elev) * lerp(1, 0.18, nub) : 0;
      dl.color.setHex(lerpCor(0xffa060, 0xffffff, sstep(2, 25, elev)));
      const sombraCfg = eng._sombrasAtivas ? eng._sombrasAtivas() : false;
      const sombra = !!(sombraCfg && diaClaro && nub < 0.7);
      if (dl.castShadow !== sombra) dl.castShadow = sombra;   // trocar castShadow recompila os materiais: só quando muda de fato
      if (diaClaro) { eng._sunDir = new T.Vector3(s.dir.x, s.dir.y, s.dir.z).normalize(); dl.position.copy(eng._sunDir).multiplyScalar(10); }
    }
    if (eng._sunMesh) eng._sunMesh.visible = false;   // o disco do Sol agora é desenhado pelo shader do céu
    // luz de céu/ambiente: a paleta por hora da engine (já usando a hora do TimeManager) com o clima e um mínimo à noite
    if (eng._hemiLight) { const base = eng._hemiLight.userData.envBase || 0; const pal0 = eng._skyPalette ? eng._skyPalette(T) : null; const hI = pal0 ? pal0.hemiI : 0.6; const minNoite = isFinite(+c.ambienteBrilhoNoite) && c.ambienteBrilhoNoite !== null && c.ambienteBrilhoNoite !== '' ? +c.ambienteBrilhoNoite : 0.25; eng._hemiLight.intensity = Math.max(minNoite, hI * (1 - 0.3 * nub)) + base;
      /* [378ª] a COR da luz do céu e a luz ambiente só eram refeitas a cada 30 s: ao mudar a hora, o cenário ficava até meio minuto com a cor de antes (noite azulada e clara, depois escurecia de uma vez) */
      if (pal0) { eng._hemiLight.color.setHex(pal0.hemiSky); eng._hemiLight.groundColor.setHex(pal0.hemiGround); if (eng._ambientLight) { const q = eng._config && eng._config.luzAmbienteIntensidade; eng._ambientLight.intensity = pal0.amb * (q == null ? 1 : q); } } }
    // neblina atmosférica: FogExp2 com a cor do horizonte; mais densa no nascer/pôr e com clima ruim
    const rd = Math.max(eng._renderDistance ? eng._renderDistance() : 30, eng._rdCidade ? eng._rdCidade() : 0);   /* [195ª] prédios altos: neblina/corte até a distância da cidade (o descarte de objetos pequenos continua pela distância de renderização) */
    /* [292ª] "Neblina marca o limite da cena" (cartão 🚀 Prioridade FPS — pedido: "priorize o FPS, mesmo que com 4m de distância e neblina
       ligada para gerar uma ideia de limite de cena"): neblina LINEAR da cor do horizonte, limpa até 40 % da distância de renderização e
       cobrindo tudo no fim dela; o plano de corte (far) fica logo depois (o que está além nem é desenhado). Trocar Fog ↔ FogExp2 recompila os
       materiais uma vez (o aquecedor da 292ª refaz em segundo plano). */
    const lim292 = window.Desempenho292 && Desempenho292.neblinaNoLimite && Desempenho292.neblinaNoLimite() && !eng._semNeblinaInterior;
    if (lim292) {
      const rdL = Math.max(1, eng._renderDistance ? eng._renderDistance() : 30);
      /* [378ª] CAUSA de o campo "Começo da neblina" não ter efeito: a conta estava em dois lugares. A do motor (_fogNear, js/desempenho.js) lia o campo; esta tinha 40 % fixo e
         roda depois dela, a cada mudança de configuração e de 30 em 30 s. Agora as duas usam a do motor. */
      const ini = eng._fogNear ? eng._fogNear(rdL) : rdL * 0.4;
      if (!(eng.scene.fog && eng.scene.fog.isFog)) eng.scene.fog = new T.Fog(hor, ini, rdL);
      eng.scene.fog.color.setHex(hor); eng.scene.fog.near = ini; eng.scene.fog.far = rdL;
      if (eng.camera3) { const cf = +c.cameraZFar, far = Math.max(rdL + 0.5, isFinite(cf) && cf > 0 ? Math.min(cf, rdL + 2) : rdL + 0.5); fx.farBase = far; if (Math.abs(eng.camera3.far - far) > 0.05) { eng.camera3.far = far; eng.camera3.updateProjectionMatrix(); } }
    } else
    if (c.neblina3DAtiva === false || c.ambienteNeblina === false || eng._semNeblinaInterior || (eng._semNeblinaPredios && Object.keys(eng._semNeblinaPredios).some((k) => eng._semNeblinaPredios[k]))) {   /* [234ª] museu e biblioteca: sem neblina dentro */ if (!(eng.scene.fog && eng.scene.fog.isFogExp2))   /* [233ª] _semNeblinaInterior: dentro da sala do teatro/ópera */ eng.scene.fog = new T.FogExp2(hor, 0); eng.scene.fog.density = 0; }
    else {
      if (!(eng.scene.fog && eng.scene.fog.isFogExp2)) eng.scene.fog = new T.FogExp2(hor, 0.02);
      const crep = Math.exp(-Math.pow((elev - 1) / 6, 2));            // pico de "hora dourada" perto do horizonte
      const dens = (1.15 / Math.max(8, rd)) * (P.nevoa || 1) * (1 + 0.7 * crep);
      eng.scene.fog.density = dens; eng.scene.fog.color.setHex(lerpCor(hor, 0xf0a090, 0.25 * crep * (1 - nub)));
      // plano de corte: onde a neblina já esconde 99,9 % (e^-(d·ρ)² = 0,001 → d·ρ ≈ 2,63) não adianta desenhar nada
      if (eng.camera3) {
        const cf = c.cameraZFar, base = eng._clipFarOverride != null ? eng._clipFarOverride : (isFinite(+cf) && +cf > 0 ? +cf : Math.max(rd * 2.4, 60));
        fx.farBase = base; const piso = isFinite(+cf) && +cf > 0 ? Math.min(25, +cf) : 25, far = Math.max(piso, Math.min(base, 2.63 / dens));   /* [244ª] o "Fim" (far) escolhido pelo usuário vale mesmo abaixo de 25 m (antes: Fim = 10 m virava 25 m sempre que a neblina estava ligada) */
        if (Math.abs(eng.camera3.far - far) > 0.5) { eng.camera3.far = far; eng.camera3.updateProjectionMatrix(); }
      }
    }
    fx.ultimaAplicacao = performance.now();
  }

  /* [294ª] "No 'Ver em 3D', ao ativar a neblina, a parte do horizonte também deveria ficar com a neblina. Deve ter o jeito que fica atualmente
     e um jeito que cubra o horizonte com a neblina." — Configurações 3D › "Neblina no horizonte": 'atual' (como antes: só os objetos se
     dissolvem; o céu continua limpo até a linha do horizonte) ou 'cobrir': o céu se mistura à cor da neblina — totalmente abaixo do horizonte
     e numa faixa acima dele cuja altura sai da visibilidade da neblina: uma camada de ~40 m de altura vista até a distância V em que ela já
     esconde tudo (FogExp2: V = 2,63/ρ; linear: V = far) ocupa até atan(40/V) acima do horizonte (entre ~2° e ~35°). Sem o céu calculado
     (céu antigo), o fundo da cena passa a ter a cor da neblina. Por quadro: só uniforms (sem recompilar nada). */
  function neblinaHorizonte(eng) {
    if (!eng || !eng.scene) return;
    const c = cfg(), fog = eng.scene.fog, ligada = !!fog && c.neblina3DAtiva !== false && c.neblinaHorizonte === 'cobrir';
    const fx = eng._envFX, ceu = fx && fx.ligado && fx.ceu;
    if (ceu) {
      const u = ceu.material.uniforms; if (!u.uFogForca) return;
      if (!ligada) { u.uFogForca.value = 0; return; }
      const V = fog.isFogExp2 ? 2.63 / Math.max(1e-5, fog.density) : Math.max(0.5, fog.far || 100);
      u.uFogCor.value.copy(fog.color); u.uFogForca.value = 1; u.uFogFaixa.value = Math.max(0.035, Math.min(0.6, 40 / V));
      if (eng.scene.background && eng.scene.background.isColor) eng.scene.background.copy(fog.color);
    } else if (ligada && eng.scene.background && eng.scene.background.isColor) {
      eng._fundoNeblina294 = true; eng.scene.background.copy(fog.color);
    } else if (eng._fundoNeblina294) { eng._fundoNeblina294 = false; try { if (eng._updateSky) eng._updateSky(); } catch (e) { /* ignora */ } }   /* volta a cor do céu antigo */
  }

  // ───────────────────────── patch da Engine3D ─────────────────────────
  const ORIG = {};
  function patchEngine() {
    const E = window.Engine3D; if (!E || E.prototype._envPatch) return; E.prototype._envPatch = true;
    ORIG.hora = E.prototype._horaAtualConfigurada; ORIG.updateSky = E.prototype._updateSky;
    // a paleta antiga (luz de céu/ambiente por hora) passa a usar a MESMA hora do TimeManager (cenário ou relógio do app)
    E.prototype._horaAtualConfigurada = function () { return (ceuAtivo() && TM()) ? TM().hora() : ORIG.hora.call(this); };
    // a atualização periódica antiga (a cada 30 s) continua rodando; logo depois reaplicamos o céu/Sol/neblina novos por cima
    E.prototype._updateSky = function () { ORIG.updateSky.call(this); try { if (ceuAtivo() && this._envFX && this._envFX.ligado) aplicar(this); } catch (e) { console.warn('[Ambiente] céu:', e); } };
  }
  patchEngine(); document.addEventListener('DOMContentLoaded', patchEngine);
  // as luzes de lâmpadas: o sistema elétrico reaplica a intensidade cheia quando muda algo — reaplicamos o fator logo depois
  function patchEletrica() { const E = window.Eletrica; if (!E || E._envPatch) return; E._envPatch = true; const a = E.aplicar3D.bind(E); E.aplicar3D = function () { a(); try { Luzes.aplicar(); } catch (e) { /* ignora */ } }; }
  patchEletrica(); document.addEventListener('DOMContentLoaded', patchEletrica);

  // ───────────────────────── tick (chamado pelo loop do View3D) ─────────────────────────
  const ETS = {
    Luzes, aplicar, desligar, paleta,
    /** [161ª] funções chamadas a cada quadro do 3D: fn(delta, view, engine) */
    porQuadro: [],
    /** Por quadro: acumula o tempo (a lógica só roda a cada ~500 ms), segue a câmera com o céu e anima o clima. */
    tick(t, delta, view) {
      const eng = view && view._engine; if (!eng || !eng._ready || !eng.scene || !TM()) return;
      patchEngine(); patchEletrica();
      // ganchos por quadro dos outros módulos (bandeiras: 1 uniform de tempo; insetos; etiquetas de texto…) — rodam mesmo com o céu antigo
      /* [238ª] o 1º quadro depois de abrir o 3D chegava com delta NEGATIVO (relógio do quadro anterior de outra sessão: −4,4 s medido) —
         os temporizadores dos ganchos (ex.: a casca opaca dos arranha-céus, od-setores.js) ficavam segundos sem rodar. */
      if (!(delta > 0)) delta = 0; else if (delta > 0.25) delta = 0.25;
      this.porQuadro.forEach((fn) => { try { fn(delta, view, eng); } catch (e) { console.warn('[Ambiente] gancho:', e); } });
      try { neblinaHorizonte(eng); } catch (e) { /* ignora */ }
      const passou = TM().acumular(delta * 1000), fx = fxDe(eng), W = WS();
      if (!ceuAtivo()) { if (fx.ligado) desligar(eng); return; }
      const emTransicao = W && W._tw;
      if (passou || !fx.ligado || emTransicao) aplicar(eng);
      if (passou) { this.atualizarHud(view); if (Luzes.f == null) Luzes.toggleNightLighting(!!TM().estado.noite, true); }
      const cam = eng.camera3; if (!cam || !fx.ceu) return;
      fx.ceu.position.copy(cam.position);
      // Lua: oposta ao Sol, acompanha a câmera (só acima do horizonte)
      const m = eng._moonMesh, s = TM().estado.dir;
      if (m && s) { const R = Math.max(30, cam.far * 0.8); m.visible = -s.y > 0.03; if (m.visible) { m.position.set(cam.position.x - s.x * R, cam.position.y - s.y * R, cam.position.z - s.z * R); m.scale.setScalar(R * 0.022); } }
      // relâmpago clareia também o céu
      if (fx.weather) { fx.weather.quadro(Math.min(0.12, delta), cam.position, W, { maxGotas: cfg().ambienteMaxGotas, relampagos: cfg().ambienteRelampagos }); fx.ceu.material.uniforms.uFlash.value = fx.weather.flashAtivo() ? 0.55 : 0; }
    },
    atualizarHud(view) {
      const el = view && view._container && view._container.querySelector('#v3d-clima'); if (!el) return;
      const tm = TM(), W = WS(), st = tm.estado;
      el.textContent = (st.noite && (!W || W.estado === 'CLEAN') ? '🌙' : (W ? W.atual.icone || '☀️' : '☀️')) + ' ' + tm.horaTexto() + ' · ' + UI().num(st.temperatura == null ? tm.temperaturaExterna() : st.temperatura, 1) + ' °C';
      el.title = 'Tempo e clima: ' + tm.dataTexto() + ' (' + tm.estacao() + '), ' + (W ? W.atual.rotulo : '') + ', Sol a ' + UI().num(st.elevacao, 0) + '° — clique para abrir o painel';
    },
  };
  window.EnvironmentTimeSystem = ETS;

  // relógio → luzes internas
  if (TM()) TM().on('onNightChanged', (e) => Luzes.toggleNightLighting(e.noite));

  // ───────────────────────── painel "🌦️ Tempo e clima" ─────────────────────────
  const AmbienteUI = {
    abrir() {
      const p = UI().painel('amb-painel', '🌦️ Tempo e clima', { largura: 440, aoFechar: () => clearInterval(this._t) });
      this._p = p; this.render(); clearInterval(this._t); this._t = setInterval(() => { if (!document.getElementById('amb-painel')) { clearInterval(this._t); return; } this.render(true); }, 1000);
    },
    render(soEstado) {
      const p = this._p; if (!p || !document.getElementById('amb-painel')) return;
      const tm = TM(), W = WS(), st = tm.estado, c = cfg(), esc = UI().esc, num = UI().num;
      const s = tm.sol(), np = tm.nascerPor(), posto = tm.postoTarifario(), T = st.temperatura == null ? tm.temperaturaExterna() : st.temperatura;
      const hh = (h) => (h == null ? '—' : tm.horaTexto(h));
      const kpi = `<div class="infra-kpi">
        <div>Hora<b>${tm.horaTexto()}</b>${esc(tm.dataTexto())} · ${esc(tm.estacao())}</div>
        <div>Clima<b>${W ? W.atual.icone + ' ' + esc(PARAMS_ROT(W.estado)) : '—'}</b>${W && W._tw ? 'em transição…' : 'luz solar ' + Math.round((st.intensidade || 0) * 100) + ' %'}</div>
        <div>Temperatura externa<b>${num(T, 1)} °C</b>${st.noite ? '🌙 noite' : '☀️ dia'}</div>
        <div>Sol<b>${num(s.elevacao, 1)}° / ${num(s.azimute, 0)}°</b>nasce ${hh(np.nascer)} · põe ${hh(np.por)}</div>
        <div>Tarifa agora<b>${esc(posto.ponta ? 'PONTA' : 'Fora de ponta')}</b>${UI().reais(posto.tarifa)}/kWh</div>
        <div>Carga elétrica<b>${num((st.potenciaW || 0) / 1000, 2)} kW</b>ponta ${num(tm.kWh.ponta, 2)} · fora ${num(tm.kWh.foraPonta, 2)} kWh</div></div>`;
      if (soEstado && p.corpo.querySelector('#amb-kpi')) { p.corpo.querySelector('#amb-kpi').innerHTML = kpi; const cv = p.corpo.querySelector('#amb-kwh'); if (cv) this._grafico(cv); const hr = p.corpo.querySelector('#amb-hora'); if (hr && document.activeElement !== hr) hr.value = tm.hora().toFixed(2); return; }
      const cen = tm.fonte === 'cenario';
      p.corpo.innerHTML = `<div id="amb-kpi">${kpi}</div>
        <div class="pcb-sec">Relógio</div>
        <div class="infra-lin"><label><input type="radio" name="amb-fonte" value="relogio" ${cen ? '' : 'checked'}> Hora do app (Configurações › Hora do dia)</label><label><input type="radio" name="amb-fonte" value="cenario" ${cen ? 'checked' : ''}> Relógio do cenário (salvo com o mapa)</label></div>
        <label class="pcb-slot"><span>Hora (${tm.horaTexto()})</span><input type="range" id="amb-hora" min="0" max="23.99" step="0.05" value="${tm.hora().toFixed(2)}"><i></i></label>
        <label class="pcb-slot"><span>Dia do ano (${tm.diaDoAno()})</span><input type="range" id="amb-dia" min="1" max="365" step="1" value="${tm.diaDoAno()}"><i></i></label>
        <label class="pcb-slot" title="Segundos do cenário por segundo real (relógio do cenário)"><span>Velocidade</span><select id="amb-vel">${[[0, '⏸ parado'], [1, '1× (tempo real)'], [60, '60× (1 min/s)'], [300, '300× (5 min/s)'], [900, '900× (15 min/s)'], [3600, '3600× (1 h/s)']].map(([v, r]) => `<option value="${v}"${+tm.velocidade === v ? ' selected' : ''}>${r}</option>`).join('')}</select><i></i></label>
        <div class="pcb-sec">Clima</div>
        <div class="infra-lin">${W ? Object.keys(W.PARAMS).map((k) => `<button type="button" class="btn sm secondary${W.estado === k ? ' infra-bt-on' : ''}" data-clima="${k}">${W.PARAMS[k].icone} ${W.PARAMS[k].rotulo}</button>`).join('') : ''}</div>
        <label class="pcb-slot"><span>Intensidade da chuva</span><input type="range" id="amb-chuva" min="0" max="1" step="0.05" value="${W ? W.intensidadeChuva : 1}"><i></i></label>
        <div class="infra-lin"><label><input type="checkbox" id="amb-auto" ${W && W.automatico ? 'checked' : ''}> Clima automático (muda sozinho a cada 2–6 h do cenário)</label></div>
        <div class="pcb-sec">Local e temperatura</div>
        <div class="infra-lin"><span style="font-size:12px">Lat.</span><input id="amb-lat" style="width:70px" value="${tm.latitude}"><span style="font-size:12px">Long.</span><input id="amb-lon" style="width:70px" value="${tm.longitude}"><span style="font-size:12px">Fuso</span><input id="amb-fuso" style="width:46px" value="${tm.fuso}"><button type="button" class="btn sm secondary" id="amb-sp" title="São Paulo (padrão)">SP</button></div>
        <label class="pcb-slot" title="Soma à curva de temperatura (normais do INMET): cenário mais quente ou mais frio"><span>Ajuste de temperatura</span><input type="range" id="amb-aj" min="-10" max="10" step="0.5" value="${tm.ajusteTemp}"><i>${num(tm.ajusteTemp, 1)} °C</i></label>
        <div class="pcb-sec">Consumo por hora do dia (kWh) — vermelho = ponta</div>
        <canvas id="amb-kwh" height="80"></canvas>
        <div class="infra-lin"><span style="font-size:12px">Custo estimado: <b>${UI().reais(tm.kWh.custo)}</b> (fora de ponta ${UI().reais(tm.tarifa.foraPonta)}/kWh, ponta ${UI().reais(tm.tarifa.ponta)}/kWh)</span><button type="button" class="btn sm secondary" id="amb-zerar">Zerar</button></div>
        <div class="pcb-sec">Visual (todos os mapas)</div>
        <div class="infra-lin"><label><input type="checkbox" id="amb-ceu" ${c.ambienteCeu !== false ? 'checked' : ''}> Céu e Sol simulados</label><label><input type="checkbox" id="amb-nev" ${c.ambienteNeblina !== false ? 'checked' : ''}> Neblina atmosférica</label><label><input type="checkbox" id="amb-luz" ${c.ambienteLuzesNoturnas !== false ? 'checked' : ''}> Luzes internas acendem à noite</label><label><input type="checkbox" id="amb-raio" ${c.ambienteRelampagos !== false ? 'checked' : ''}> Relâmpagos</label></div>
        <label class="pcb-slot"><span>Máximo de gotas</span><select id="amb-gotas">${[1000, 2500, 5000].map((v) => `<option value="${v}"${(+c.ambienteMaxGotas || 5000) === v ? ' selected' : ''}>${v.toLocaleString('pt-BR')}</option>`).join('')}</select><i></i></label>`;
      this._grafico(p.corpo.querySelector('#amb-kwh'));
      const q = (s2) => p.corpo.querySelector(s2), set = (patch) => window.MapConfig && MapConfig.set(patch).then(() => this.render());
      p.corpo.querySelectorAll('input[name=amb-fonte]').forEach((r) => { r.onchange = () => { tm.setFonte(r.value); this.render(); }; });
      q('#amb-hora').oninput = (e) => { tm.setHora(+e.target.value); this.render(true); };
      q('#amb-hora').onchange = () => this.render();
      q('#amb-dia').onchange = (e) => { tm.setDia(+e.target.value); this.render(); };
      q('#amb-vel').onchange = (e) => { if (tm.fonte !== 'cenario') tm.setFonte('cenario'); tm.setVelocidade(+e.target.value); this.render(); };
      p.corpo.querySelectorAll('[data-clima]').forEach((b) => { b.onclick = () => { W.setEstado(b.getAttribute('data-clima')); this.render(); }; });
      q('#amb-chuva').onchange = (e) => W && W.setIntensidadeChuva(+e.target.value);
      q('#amb-auto').onchange = (e) => W && W.setAutomatico(e.target.checked);
      ['#amb-lat', '#amb-lon', '#amb-fuso'].forEach((k) => { q(k).onchange = () => { tm.setLocal(q('#amb-lat').value.replace(',', '.'), q('#amb-lon').value.replace(',', '.'), q('#amb-fuso').value.replace(',', '.')); this.render(); }; });
      q('#amb-sp').onclick = () => { tm.setLocal(-23.55, -46.63, -3); this.render(); };
      q('#amb-aj').onchange = (e) => { tm.setAjusteTemperatura(+e.target.value); this.render(); };
      q('#amb-zerar').onclick = () => { tm.zerarConsumo(); this.render(); };
      q('#amb-ceu').onchange = (e) => set({ ambienteCeu: e.target.checked });
      q('#amb-nev').onchange = (e) => set({ ambienteNeblina: e.target.checked });
      q('#amb-luz').onchange = (e) => { set({ ambienteLuzesNoturnas: e.target.checked }); setTimeout(() => Luzes.toggleNightLighting(!!tm.estado.noite, true), 50); };
      q('#amb-raio').onchange = (e) => set({ ambienteRelampagos: e.target.checked });
      q('#amb-gotas').onchange = (e) => set({ ambienteMaxGotas: +e.target.value });
    },
    _grafico(cv) { const tm = TM(); UI().barras(cv, tm.kWh.porHora, { rotulos: tm.kWh.porHora.map((_, i) => i + 'h'), cor: (i) => (i >= tm.PONTA.inicio && i < tm.PONTA.fim ? '#ef4444' : '#3b82f6') }); },
  };
  const PARAMS_ROT = (k) => (WS() && WS().PARAMS[k] ? WS().PARAMS[k].rotulo : k);
  window.AmbienteUI = AmbienteUI;
  // botões do HUD do 3D (o template do View3D tem #v3d-ambiente e #v3d-clima)
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-ambiente, #v3d-clima'); if (b) { e.stopPropagation(); AmbienteUI.abrir(); } }, true);

  // seção nas Configurações 3D
  if (window.MapConfigExtras) MapConfigExtras.registrar({
    id: 'ambiente', ordem: 10,
    html: (c) => `<div class="mapconfig-section"><h4>🌦️ Tempo e clima</h4>
      <span class="d" style="display:block;margin-bottom:6px">Céu calculado pela posição real do Sol (hora e dia do ano), sombras desligadas à noite, neblina de amanhecer/entardecer, chuva, nuvens e relâmpagos. A hora, o dia, a velocidade do relógio e o clima ficam salvos em cada mapa.</span>
      <label class="radio-opt"><input type="checkbox" id="mc-amb-ceu" ${c.ambienteCeu !== false ? 'checked' : ''}><span><span class="t">Céu e Sol simulados</span><br><span class="d">Desligado: volta ao céu antigo (cor por hora).</span></span></label>
      <label class="radio-opt"><input type="checkbox" id="mc-amb-luz" ${c.ambienteLuzesNoturnas !== false ? 'checked' : ''}><span><span class="t">Luzes internas acendem à noite (gradual)</span></span></label>
      <button type="button" class="btn secondary block" id="mc-amb-abrir" style="margin-top:6px">🌦️ Abrir painel de Tempo e clima</button></div>`,
    wire: (modal, c, mc) => {
      modal.querySelector('#mc-amb-ceu')?.addEventListener('change', (e) => mc.set({ ambienteCeu: e.target.checked }));
      modal.querySelector('#mc-amb-luz')?.addEventListener('change', (e) => mc.set({ ambienteLuzesNoturnas: e.target.checked }));
      modal.querySelector('#mc-amb-abrir')?.addEventListener('click', () => AmbienteUI.abrir());
    },
  });
})();
