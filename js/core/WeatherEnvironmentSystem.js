/* js/core/WeatherEnvironmentSystem.js — [161ª rodada, 05/10/2026] Clima do cenário: Limpo, Nublado, Chuva e Tempestade (window.WeatherEnvironmentSystem).
 *
 * Pedido (prompt 13_tempo): "máquina de estados climáticos CLEAN, CLOUDY, RAIN, STORM [...] chuva ultraleve em GPU com THREE.InstancedMesh (até
 * 5.000 gotas numa única chamada de desenho) [...] nuvens por plano texturizado com ruído e UV deslizando com o vento [...] FogExp2 alaranjado no
 * amanhecer/entardecer [...] relâmpago = AmbientLight branco-azulada por 100 ms [...] salvar o estado e a intensidade da chuva; ao voltar para
 * CLEAN remover a InstancedMesh e liberar a GPU (geometry.dispose / material.dispose)".
 *
 * POR QUE InstancedMesh: 5.000 gotas como 5.000 Mesh = 5.000 chamadas de desenho por quadro (a CPU passa o quadro inteiro só "conversando" com a
 * GPU). Com InstancedMesh é UMA chamada: a geometria da gota (um cilindro de 3 lados) sobe uma vez e cada instância só tem a sua matriz 4×4 num
 * buffer. A cada quadro só mudamos a TRANSLAÇÃO de cada matriz (3 floats por gota, escritos direto no Float32Array de instanceMatrix) e marcamos
 * `needsUpdate` — nada de criar objetos, nada de compor matrizes inteiras.
 *
 * MÁQUINA DE ESTADOS: o estado lógico muda na hora (os outros motores leem `TimeManager.fatorClima()`/`ajusteClima()` já com o valor novo), e o
 * VISUAL (opacidade das nuvens, neblina, luz, densidade da chuva) faz uma transição suave de alguns segundos com o Tween.js do app (window.TWEEN).
 *   CLEAN  — céu limpo: intensidade solar 100 %, sem nuvens (o plano de nuvens nem existe na cena).
 *   CLOUDY — nublado: nuvens 0,5 cinza-claro, intensidade solar 10 % (o prompt pede: "geração das telhas fotovoltaicas cai a quase zero"), −2 °C.
 *   RAIN   — chuva: nuvens 0,75, neblina mais densa, gotas (60 % do máximo), −4 °C.
 *   STORM  — tempestade: nuvens 0,9 chumbo, gotas inclinadas pelo vento (100 %), relâmpagos a cada 15–30 s, −6 °C.
 *
 * PERSISTÊNCIA: map.ambiente.clima = { estado, intensidadeChuva, automatico } (IndexedDB, junto com o mapa).
 */
(function () {
  'use strict';
  const TM = () => window.TimeManager;
  const ESTADOS = { CLEAN: 'CLEAN', CLOUDY: 'CLOUDY', DRIZZLE: 'DRIZZLE', RAIN: 'RAIN', STORM: 'STORM' };
  /** Parâmetros-alvo de cada estado (o visual interpola entre eles). */
  const PARAMS = {
    CLEAN:  { rotulo: 'Limpo',      icone: '☀️', nublado: 0.00, opNuvem: 0.00, corNuvem: 0xffffff, solar: 1.00, temp: 0,  chuva: 0.0, nevoa: 1.00, vento: 0.4 },
    CLOUDY: { rotulo: 'Nublado',    icone: '⛅', nublado: 0.55, opNuvem: 0.50, corNuvem: 0xd8dce1, solar: 0.10, temp: -2, chuva: 0.0, nevoa: 1.35, vento: 1.0 },
    /* [366ª] "Chuva mais fina (garoa), otimizada como nas engines": poucas gotas, curtas, finas e lentas (~3 m/s), sem cortinas nem respingos */
    DRIZZLE: { rotulo: 'Chuva fina', icone: '🌦️', nublado: 0.66, opNuvem: 0.62, corNuvem: 0xb4bac2, solar: 0.20, temp: -3, chuva: 0.14, nevoa: 1.60, vento: 0.7 },
    RAIN:   { rotulo: 'Chuva',      icone: '🌧️', nublado: 0.78, opNuvem: 0.75, corNuvem: 0x8e959d, solar: 0.10, temp: -4, chuva: 0.6, nevoa: 1.90, vento: 1.6 },
    STORM:  { rotulo: 'Tempestade', icone: '⛈️', nublado: 0.95, opNuvem: 0.90, corNuvem: 0x3c424a, solar: 0.10, temp: -6, chuva: 1.0, nevoa: 2.60, vento: 3.2 },
  };
  const NUM = ['nublado', 'opNuvem', 'solar', 'temp', 'chuva', 'nevoa', 'vento'];
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpCor = (a, b, t) => { const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255; return (Math.round(lerp(ar, br, t)) << 16) | (Math.round(lerp(ag, bg, t)) << 8) | Math.round(lerp(ab, bb, t)); };

  class WeatherEnvironmentSystem {
    constructor() {
      this.estado = ESTADOS.CLEAN;
      this.intensidadeChuva = 1;          // multiplicador do usuário (0–1) sobre a densidade do estado
      this.automatico = false;            // troca de clima sozinho a cada 2–6 h simuladas
      this.transicaoMs = 5000;
      this.atual = Object.assign({}, PARAMS.CLEAN);   // parâmetros VISUAIS do momento (interpolados)
      this._tw = null;
      this._mapaId = null;
      this._proxAuto = null;
      this._ouvintes = [];
    }
    get ESTADOS() { return ESTADOS; }
    get PARAMS() { return PARAMS; }
    on(fn) { this._ouvintes.push(fn); return () => { const i = this._ouvintes.indexOf(fn); if (i >= 0) this._ouvintes.splice(i, 1); }; }

    /** Muda o estado climático (com transição visual suave). */
    setEstado(estado, opc = {}) {
      if (!PARAMS[estado]) return false;
      const antes = this.estado; this.estado = estado;
      const de = Object.assign({}, this.atual), para = PARAMS[estado], k = { t: 0 };
      const aplicar = (t) => { NUM.forEach((n) => { this.atual[n] = lerp(de[n], para[n], t); }); this.atual.corNuvem = lerpCor(de.corNuvem, para.corNuvem, t); this.atual.rotulo = para.rotulo; this.atual.icone = para.icone; };
      if (this._tw) { try { this._tw.stop(); } catch (e) { /* ignora */ } this._tw = null; }
      const ms = opc.imediato ? 0 : this.transicaoMs;
      if (!ms || !window.TWEEN) aplicar(1);
      else this._tw = new TWEEN.Tween(k).to({ t: 1 }, ms).easing(TWEEN.Easing.Sinusoidal.InOut).onUpdate(() => aplicar(k.t)).onComplete(() => { this._tw = null; aplicar(1); }).start();
      // sem o 3D aberto o TWEEN não é atualizado (o loop do 3D é quem chama TWEEN.update): termina por tempo
      if (ms && window.TWEEN) { clearTimeout(this._tFim); this._tFim = setTimeout(() => { if (this._tw && !(window.View3D && View3D._running)) { try { this._tw.stop(); } catch (e) { /* ignora */ } this._tw = null; aplicar(1); } }, ms + 200); }
      if (antes !== estado) {
        this._ouvintes.forEach((fn) => { try { fn({ estado, antes }); } catch (e) { /* ignora */ } });
        if (TM()) { TM().emit('onWeatherChanged', { estado, antes, params: para }); TM().estado.temperatura = null; TM().estado.intensidade = null; }
      }
      if (opc.salvar !== false) this.salvar();
      return true;
    }
    setIntensidadeChuva(v) { this.intensidadeChuva = Math.max(0, Math.min(1, +v || 0)); this.salvar(); }
    setAutomatico(on) { this.automatico = !!on; this._proxAuto = null; this.salvar(); }

    /** Densidade final da chuva (0–1) = estado (interpolado) × escolha do usuário. */
    densidadeChuva() { return Math.max(0, Math.min(1, this.atual.chuva * this.intensidadeChuva)); }
    /** Fatores lidos pelos outros motores (estado LÓGICO, não o visual em transição). */
    fatorSolar() { return PARAMS[this.estado].solar; }
    ajusteTemperatura() { return PARAMS[this.estado].temp; }

    /** Passo lógico (chamado pelo TimeManager a cada ~500 ms via onTick): carrega o clima do mapa e, no modo automático, sorteia o próximo clima. */
    passo(info) {
      const map = TM() && TM().Mapas.ativo();
      if (map && map.id !== this._mapaId) { this._mapaId = map.id; this.deserialize((map.ambiente || {}).clima); }
      if (!this.automatico || !TM()) return;
      const agoraH = TM().diaDoAno() * 24 + (info ? info.hora : TM().hora());
      if (this._proxAuto == null) this._proxAuto = agoraH + 2 + Math.random() * 4;
      if (agoraH >= this._proxAuto) {
        this._proxAuto = agoraH + 2 + Math.random() * 4;
        // cadeia de Markov simples: o tempo tende a mudar para um estado vizinho (limpo ↔ nublado ↔ chuva ↔ tempestade)
        const ordem = ['CLEAN', 'CLOUDY', 'DRIZZLE', 'RAIN', 'STORM'], i = ordem.indexOf(this.estado), r = Math.random();   /* [366ª] + chuva fina entre nublado e chuva */
        const j = Math.max(0, Math.min(4, i + (r < 0.45 ? -1 : r < 0.8 ? 1 : 0) + (i === 4 && r < 0.9 ? -1 : 0)));
        if (j !== i) this.setEstado(ordem[j]);
      }
    }

    serialize() { return { estado: this.estado, intensidadeChuva: this.intensidadeChuva, automatico: this.automatico }; }
    deserialize(d) {
      d = d || {};
      this.intensidadeChuva = isFinite(+d.intensidadeChuva) ? Math.max(0, Math.min(1, +d.intensidadeChuva)) : 1;
      this.automatico = !!d.automatico;
      this.setEstado(PARAMS[d.estado] ? d.estado : ESTADOS.CLEAN, { imediato: true, salvar: false });
      return this;
    }
    salvar(map) { const tm = TM(); map = map || (tm && tm.Mapas.ativo()); if (map && tm) tm.Mapas.gravar(map, 'clima', this.serialize()); }
  }

  // ═════════════════════════════ VISUAL (por Engine3D) ═════════════════════════════
  /** Textura de nuvens: ruído de valor 2D "tileável" (fbm de 5 oitavas com wrap), gerada UMA vez em canvas 256×256 — leve, sem arquivo externo. */
  let _texNuvemCanvas = null;
  function canvasNuvens() {
    if (_texNuvemCanvas) return _texNuvemCanvas;
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(N, N);
    let seed = 1337; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const oitavas = [4, 8, 16, 32, 64].map((g) => { const v = new Float32Array(g * g); for (let i = 0; i < v.length; i++) v[i] = rnd(); return { g, v }; });
    const suave = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0, amp = 0.5, tot = 0;
      oitavas.forEach(({ g, v }) => {
        const fx = x / N * g, fy = y / N * g, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = suave(fx - x0), ty = suave(fy - y0);
        const at = (i, j) => v[((j % g + g) % g) * g + ((i % g + g) % g)];
        const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx, b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
        s += (a + (b - a) * ty) * amp; tot += amp; amp *= 0.55;
      });
      const n = s / tot, a = Math.max(0, Math.min(1, (n - 0.38) * 2.4));   // contraste: buracos de céu entre as nuvens
      const k = (y * N + x) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = Math.round(a * 255);
    }
    ctx.putImageData(img, 0, 0); _texNuvemCanvas = cv; return cv;
  }

  /** Visual do clima numa Engine3D: chuva (InstancedMesh), nuvens (plano com ruído), relâmpagos (AmbientLight). */
  class WeatherFX {
    constructor(engine) { this.engine = engine; this.chuva = null; this.nuvens = null; this._raio = { prox: 8000 + Math.random() * 10000, ativo: 0, salvo: null }; this._abrigo = null; this._abrigoSig = ''; }
    get THREE() { return this.engine.THREE; }

    // ─────────── chuva ───────────
    /** Cria a InstancedMesh com `max` gotas (só quando há chuva). */
    _criarChuva(max) {
      const T = this.THREE;
      const geo = new T.CylinderGeometry(0.004, 0.004, 0.38, 3, 1, true);   // gota "esticada" pelo motion blur: 38 cm × 4 mm, 3 lados
      const mat = new T.MeshBasicMaterial({ color: 0xaecbe8, transparent: true, opacity: 0.42, depthWrite: false, fog: true });
      const im = new T.InstancedMesh(geo, mat, max);
      im.instanceMatrix.setUsage(T.DynamicDrawUsage);   // buffer reescrito todo quadro: avisa o driver
      im.frustumCulled = false;                          // a caixa de chuva acompanha a câmera: sempre "em volta" dela
      im.raycast = () => {}; im.userData.semPick = true; im.userData.skip2D = true; im.renderOrder = 5; im.name = 'clima:chuva';
      const R = 18, n = max;
      this.chuva = { im, max, R, alturaTopo: 16, px: new Float32Array(n), py: new Float32Array(n), pz: new Float32Array(n), vel: new Float32Array(n), teto: new Float32Array(n).fill(-1e9), oculta: new Uint8Array(n), sujo: new Uint8Array(n).fill(1), inclin: 0, cx: 0, cz: 0 };
      try { const cam = window.View3D && View3D._camera; if (cam) { this.chuva.cx = +cam.x || 0; this.chuva.cz = +cam.z || 0; this.chuva.baseY = Math.max(0, (+cam.y || 0) - 3); } this._cobT = 0; this._cobSig = null; this._atualizarCoberturas(); } catch (e) { /* ignora */ }   /* [311ª] tetos prontos antes das primeiras gotas */
      for (let i = 0; i < n; i++) this._nascer(i, true);
      this.engine.scene.add(im);
    }
    /** Remove a chuva da cena e LIBERA a GPU (pedido explícito do prompt: geometry.dispose + material.dispose). */
    _descartarChuva() {
      if (!this.chuva) return;
      const im = this.chuva.im; if (im.parent) im.parent.remove(im);
      im.geometry.dispose(); im.material.dispose(); if (im.dispose) im.dispose();
      this.chuva = null;
    }
    /** Cômodos (polígonos) cobertos: a chuva não cai dentro do prédio. Refeito só quando a lista de cômodos muda. */
    _atualizarAbrigo() {
      const map = window.View3D && View3D._map, cs = (map && map.eletrica && map.eletrica.comodos) || [];
      const sig = cs.length + ':' + cs.map((c) => c.id + (c.pontos || []).length).join(',');
      if (sig === this._abrigoSig) return; this._abrigoSig = sig;
      this._abrigo = cs.map((c) => { const p = (c.pontos || []).map((q) => [+q[0], +q[1]]); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); return { p, x0, x1, z0, z1 }; }).filter((c) => c.p.length >= 3);
    }
    /* [311ª] pedido verbatim: "Ao se estar com uma 'cobertura' por cima, a chuva não deve pegar. Atualmente continua chovendo, mesmo estando
       embaixo de um piso, por exemplo." — antes só os cômodos (polígonos da elétrica) abrigavam. Agora toda peça que COBRE (piso/laje acima do
       chão, teto, forro, telha/telhado, cobertura, marquise, cúpula, abóbada, toldo, prédios inteiros) vira um teto: a gota que nasce em cima
       dele morre ao bater no topo dele, e embaixo dele não chove. Índice em grade de 10 m, refeito quando os objetos do mapa mudam. */
    _atualizarCoberturas() {
      const map = window.View3D && View3D._map, os = (map && map.objects) || [], agora = performance.now();
      if (this._cobT && agora - this._cobT < 1500) return; this._cobT = agora;
      let h = os.length; for (let i = 0; i < os.length; i += Math.max(1, Math.floor(os.length / 200))) { const o = os[i]; h = (h * 31 + Math.round((+o.x || 0) * 10) + Math.round((+o.y || 0) * 10) + Math.round((+o.elevacao || 0) * 10)) | 0; }
      if (window.Ocultos331) h = (h * 31 + Ocultos331.assinatura(map)) | 0;   /* [331ª] ocultar/mostrar refaz as coberturas */
      if (h === this._cobSig && map === this._cobMapa) return; this._cobSig = h; this._cobMapa = map;
      const H = +(map && map.alturaPiso) || 2.8, RX = /^(piso|laje|teto|forro|telha|telhado|cobertura|marquise|cupula|abobada|toldo|pergolado|cobertura-translucida|predio-|residencial-predio|edificio|arranha|megatorre|galpao|hospital|escola-|igreja-|teatro-|estacao-|biblioteca|museu|quartel|delegacia|lan-house|lavanderia|oficina-mecanica|posto-combustivel|guarita)/;
      const lista = []; os.forEach((o) => {
        const t = String(o.tipo || ''); if (/^piso_|^piso-patamares/.test(t)) return;
        if (window.Ocultos331 ? Ocultos331.semColisao(o, map) : (o.visibility === false || o.visivel === false)) return;   /* [331ª] oculto: só deixa de cobrir com "invisível e sem colisão" */
        const y0 = (+o.piso || 0) * H + (+o.elevacao || 0), top = y0 + Math.max(0.02, +o.altura || 0.1), conhecido = RX.test(t), predio = conhecido && !/^(piso|laje|teto|forro|telha|telhado|cobertura|marquise|cupula|abobada|toldo|pergolado)/.test(t);
        if (!predio && y0 < 0.5) return;   /* piso no chão não abriga ninguém */
        /* [329ª] pedido verbatim: "Sobre a chuva, estando embaixo de alguma cobertura, objeto extenso encima, não deve ter chuva embaixo do
           objeto, pois o personagem está embaixo desse objeto extento que serve de cobertura." — antes só os tipos da lista (piso, laje,
           telhado, marquise...) cobriam. Agora QUALQUER objeto suspenso (base a 1,2 m ou mais do chão) que seja extenso na horizontal
           (os dois lados com 0,25 m ou mais e ao menos 0,35 m² de planta) também é teto: viga-parapeito/quebra-sol (inclusive a perna do T,
           que sai da caixa — ObjDet.extensao2D), passarelas, toldos de outros módulos, placas, vigas largas, mesas altas... Peças finas
           na vertical (placa em pé, poste) não contam. */
        const a = +o.angulo || 0, hw0 = Math.max(0.05, +o.largura || 1) / 2, hd0 = Math.max(0.05, +o.profundidade || 1) / 2;
        let x0 = -hw0, x1 = hw0, z0 = -hd0, z1 = hd0;
        if (!conhecido) {
          if (y0 < 1.2) return;
          try { const e = window.ObjDet && ObjDet.extensao2D && ObjDet.extensao2D(o); if (Array.isArray(e) && e.length >= 4 && e.every(Number.isFinite)) { x0 = Math.min(x0, e[0]); z0 = Math.min(z0, e[1]); x1 = Math.max(x1, e[2]); z1 = Math.max(z1, e[3]); } } catch (er) { /* ignora */ }
          const lw = x1 - x0, ld = z1 - z0; if (Math.min(lw, ld) < 0.25 || lw * ld < 0.35) return;
        }
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ca = Math.cos(a), sa = Math.sin(a);
        lista.push({ cx: (+o.x || 0) + mx * ca - mz * sa, cz: (+o.y || 0) + mx * sa + mz * ca, ca, sa, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, top });
      });
      const g = new Map(), C = 10; lista.forEach((r) => { const ext = Math.hypot(r.hw, r.hd); for (let i = Math.floor((r.cx - ext) / C); i <= Math.floor((r.cx + ext) / C); i++) for (let j = Math.floor((r.cz - ext) / C); j <= Math.floor((r.cz + ext) / C); j++) { const k = i + ',' + j; let l = g.get(k); if (!l) g.set(k, (l = [])); l.push(r); } });
      this._cob = g; this._cobN = lista.length;
      /* [311ª] as gotas que já estão no ar (inclusive as que nasceram antes de existir o índice) passam a respeitar os tetos novos */
      const c = this.chuva; if (c) { const bY = c.baseY || 0; for (let i = 0; i < c.max; i++) { c.teto[i] = this._tetoEm(c.px[i], c.pz[i], bY + c.alturaTopo); if (bY + c.py[i] < c.teto[i]) c.py[i] = c.alturaTopo * (0.85 + Math.random() * 0.15); } }
    }
    /** topo do teto mais alto em (x, z) que fica abaixo de `ateY` (ou −1e9 se nada cobre) */
    _tetoEm(x, z, ateY) {
      const g = this._cob; if (!g || !this._cobN) return -1e9; const l = g.get(Math.floor(x / 10) + ',' + Math.floor(z / 10)); if (!l) return -1e9; let best = -1e9;
      for (const r of l) { if (r.top > ateY || r.top <= best) continue; const dx = x - r.cx, dz = z - r.cz, lx = dx * r.ca + dz * r.sa, lz = -dx * r.sa + dz * r.ca; if (Math.abs(lx) <= r.hw && Math.abs(lz) <= r.hd) best = r.top; }
      return best;
    }
    _coberto(x, z) {
      const A = this._abrigo; if (!A || !A.length) return false;
      for (const c of A) {
        if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) continue;
        let dentro = false; const p = c.p;   // ponto-dentro-de-polígono (raio horizontal)
        for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if (((p[i][1] > z) !== (p[j][1] > z)) && (x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0])) dentro = !dentro; }
        if (dentro) return true;
      }
      return false;
    }
    _nascer(i, inicio) {
      const c = this.chuva, R = c.R;
      c.px[i] = c.cx + (Math.random() * 2 - 1) * R; c.pz[i] = c.cz + (Math.random() * 2 - 1) * R;
      c.py[i] = inicio ? Math.random() * c.alturaTopo : c.alturaTopo * (0.85 + Math.random() * 0.15);
      c.vel[i] = 8.5 + Math.random() * 2.5;   // gota de chuva: ~9 m/s (velocidade terminal)
      const oc = this._coberto(c.px[i], c.pz[i]) ? 1 : 0; if (oc !== c.oculta[i]) c.sujo[i] = 1; c.oculta[i] = oc;
      const baseY = c.baseY || 0; c.teto[i] = this._tetoEm(c.px[i], c.pz[i], baseY + c.alturaTopo);   /* [311ª] a gota morre ao bater no teto que está embaixo dela */
      if (baseY + c.py[i] < c.teto[i]) c.py[i] = c.alturaTopo * (0.85 + Math.random() * 0.15);
    }
    /** Por quadro: desce as gotas (só a translação de cada matriz) e recicla as que passaram do chão. */
    _quadroChuva(dt, cam, densidade, vento, tempestade) {
      const c = this.chuva, arr = c.im.instanceMatrix.array, n = c.max;
      const ativas = Math.round(n * densidade);
      c.im.count = ativas;                                 // desenha só as primeiras `ativas` instâncias (a densidade muda sem recriar nada)
      c.cx = cam.x; c.cz = cam.z;
      const baseY = Math.max(0, cam.y - 3); c.baseY = baseY; this._atualizarCoberturas();
      // inclinação pelo vento (tempestade): mesma rotação para todas → a parte 3×3 da matriz é constante; só muda quando o vento muda
      const ang = tempestade ? Math.min(0.5, vento * 0.11) : vento * 0.03;
      const reescreverRot = Math.abs(ang - c.inclin) > 1e-3 || !c._rotOk; c.inclin = ang; c._rotOk = true;
      const cs = Math.cos(ang), sn = Math.sin(ang), deriva = Math.tan(ang) * 9.5;
      for (let i = 0; i < ativas; i++) {
        c.py[i] -= c.vel[i] * dt; c.px[i] += deriva * dt;
        // recicla: passou do chão, ou ficou fora da caixa que acompanha a câmera
        if (c.py[i] < 0 || baseY + c.py[i] < c.teto[i] || c.px[i] - c.cx > c.R || c.cx - c.px[i] > c.R || c.pz[i] - c.cz > c.R || c.cz - c.pz[i] > c.R) { this._nascer(i, false); c.py[i] = c.alturaTopo * (0.6 + Math.random() * 0.4); }
        const k = i * 16;
        if (reescreverRot || c.sujo[i]) {
          c.sujo[i] = 0;
          const s = c.oculta[i] ? 0 : 1;   // gota sob o telhado: escala 0 (some sem mexer na contagem)
          arr[k] = cs * s; arr[k + 1] = -sn * s; arr[k + 2] = 0; arr[k + 3] = 0;
          arr[k + 4] = sn * s; arr[k + 5] = cs * s; arr[k + 6] = 0; arr[k + 7] = 0;
          arr[k + 8] = 0; arr[k + 9] = 0; arr[k + 10] = s; arr[k + 11] = 0; arr[k + 15] = 1;
        }
        arr[k + 12] = c.px[i]; arr[k + 13] = baseY + c.py[i]; arr[k + 14] = c.pz[i];
      }
      c.im.instanceMatrix.needsUpdate = true;
    }

    // ─────────── nuvens ───────────
    _criarNuvens() {
      const T = this.THREE, tex = new T.CanvasTexture(canvasNuvens());
      tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(3, 3);
      const mat = new T.MeshBasicMaterial({ color: 0xffffff, alphaMap: null, map: tex, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, fog: false });
      const m = new T.Mesh(new T.PlaneGeometry(700, 700), mat);
      m.rotation.x = Math.PI / 2; m.renderOrder = -1500; m.raycast = () => {}; m.userData.semPick = true; m.userData.skip2D = true; m.name = 'clima:nuvens';
      this.engine.scene.add(m); this.nuvens = { m, tex };
    }
    _descartarNuvens() {
      if (!this.nuvens) return; const { m, tex } = this.nuvens;
      if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); tex.dispose(); this.nuvens = null;
    }

    // ─────────── relâmpago ───────────
    /** Clarão: a AmbientLight vira branco-azulada intensa por 100 ms (às vezes duas vezes), sem criar luz nova na cena. */
    _relampago() {
      const amb = this.engine._ambientLight; if (!amb) return;
      const salvo = { cor: amb.color.getHex(), i: amb.intensity };
      const flash = (ms, depois) => { amb.color.setHex(0xd6e6ff); amb.intensity = 3.2; this._raio.ativo = 1; setTimeout(() => { amb.color.setHex(salvo.cor); amb.intensity = salvo.i; this._raio.ativo = 0; if (depois) setTimeout(depois, 70); }, ms); };
      flash(100, Math.random() < 0.5 ? () => flash(60) : null);
      if (window.AmbienteSom) try { AmbienteSom.trovao(0.6 + Math.random() * 1.4); } catch (e) { /* ignora */ }
    }

    /** Por quadro (só faz trabalho de verdade quando há chuva/nuvens/tempestade). */
    quadro(dt, cam, W, cfg) {
      const P = W.atual, dens = cfg.chuvaAtiva === false ? 0 : W.densidadeChuva();
      // chuva: cria quando começa, descarta (dispose) quando para
      if (dens > 0.002) {
        const max = Math.max(500, Math.min(5000, +cfg.maxGotas || 5000));
        if (this.chuva && this.chuva.max !== max) this._descartarChuva();
        if (!this.chuva) { this._atualizarAbrigo(); this._criarChuva(max); }
        if (Math.random() < 0.01) this._atualizarAbrigo();
        this._quadroChuva(dt, cam, dens, P.vento, W.estado === 'STORM');
      } else if (this.chuva) this._descartarChuva();
      // nuvens: opacidade e cor interpoladas; UV desliza com o vento
      if (P.opNuvem > 0.005) {
        if (!this.nuvens) this._criarNuvens();
        const m = this.nuvens.m; m.material.opacity = P.opNuvem; m.material.color.setHex(P.corNuvem);
        m.position.set(cam.x, Math.max(45, cam.y + 40), cam.z);
        this.nuvens.tex.offset.x += P.vento * 0.0009 * dt; this.nuvens.tex.offset.y += P.vento * 0.0003 * dt;
      } else if (this.nuvens) this._descartarNuvens();
      // relâmpagos só na tempestade, em intervalos aleatórios de 15–30 s
      if (W.estado === 'STORM' && cfg.relampagos !== false) {
        this._raio.prox -= dt * 1000;
        if (this._raio.prox <= 0) { this._raio.prox = 15000 + Math.random() * 15000; this._relampago(); }
      }
    }
    flashAtivo() { return !!this._raio.ativo; }
    dispose() { this._descartarChuva(); this._descartarNuvens(); }
  }

  const W = new WeatherEnvironmentSystem();
  W.WeatherFX = WeatherFX; W.WeatherEnvironmentSystem = WeatherEnvironmentSystem;
  window.WeatherEnvironmentSystem = W;
  // liga o clima ao relógio: a intensidade solar e a temperatura passam a considerar o estado do tempo
  if (window.TimeManager) {
    TimeManager.fatorClima = () => W.fatorSolar();
    TimeManager.ajusteClima = () => W.ajusteTemperatura();
    TimeManager.on('onTick', (info) => W.passo(info));
  }
})();
