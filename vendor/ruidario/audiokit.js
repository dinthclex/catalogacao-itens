/* ruidario/audiokit.js — [222ª] AudioKit: motor de áudio robusto inspirado no Tone.js e no howler.js (window.AudioKit), sem dependências.
 *
 * Pedido: "Implemente áudio de forma mais robusta… Biblioteca como a Tone.js, motores de áudio como howler.js… Coloque mais recursos baseados em
 * tone.js e howler.js." O app funciona offline e por file:/// sem bibliotecas externas, então as IDEIAS dessas bibliotecas foram reimplementadas
 * aqui, em cima da Web Audio API:
 *
 *  ROBUSTEZ (howler.js): um só AudioContext (o do app, AudioFX._ctx, quando existe); destrava no 1º gesto e VOLTA A DESTRAVAR sempre que o
 *   navegador suspender (aba escondida, iOS "interrupted", fone desconectado); "auto-suspend" do contexto próprio após 30 s sem som; limitador
 *   mestre (DynamicsCompressor) para nunca estourar; limite de vozes por som (pool) que reaproveita a mais antiga; erros nunca derrubam o app.
 *  SONS (howler.js): AudioKit.Som({ fonte, sprite, volume, loop, rate, pool, pan }) → play(sprite) devolve um id; stop/pause/resume, fade,
 *   volume, rate, pan, pos (3D HRTF), on('end'), duração; cache dos buffers; fontes: parâmetros do sfxr, AudioBuffer, gerador ou URL (http).
 *  SÍNTESE (Tone.js): Synth (osciladores seno/quadrada/serra/triângulo, FM e AM, ADSR, filtro com envelope, portamento), PolySynth (vozes com
 *   roubo da mais antiga), NoiseSynth, MembraneSynth (bumbo), MetalSynth (prato), notas por nome ('C4', 'A#3') ou Hz.
 *  EFEITOS (Tone.js): Reverb (resposta ao impulso gerada), FeedbackDelay, PingPongDelay, Distortion, Chorus, Phaser, Tremolo, AutoFilter,
 *   BitCrusher, Compressor, Filter e EQ3 — todos com mistura seco/molhado (wet) e encadeáveis (AudioKit.cadeia).
 *  TEMPO (Tone.js / "A Tale of Two Clocks"): Transport com BPM e agendamento antecipado (relógio do áudio + setInterval de 25 ms olhando 100 ms à
 *   frente), Sequence (passos por subdivisão '4n', '8n', '16n') e Loop.
 *  RENDER: AudioKit.renderizar(duração, montar) usa OfflineAudioContext para transformar um trecho (sequência, efeito) em WAV.
 */
(function (raiz) {
  'use strict';
  const AK = {};
  let _ctx = null, _mestre = null, _limitador = null, _analisador = null, _proprio = false, _ultimoSom = 0, _mudo = false, _vol = 0.9;
  const _aoDestravar = [];

  // ─────────────────────────── contexto e robustez ───────────────────────────
  function criarContexto() {
    const A = raiz.AudioFX;
    if (A && A._ensureUnlockListeners) A._ensureUnlockListeners();
    if (A && A._ctx) return A._ctx;   /* no app: o mesmo contexto do resto do som (um só relógio, um só destravamento) */
    const AC = raiz.AudioContext || raiz.webkitAudioContext; if (!AC) return null;
    _proprio = true;
    const c = new AC({ latencyHint: 'interactive' });
    if (A) A._ctx = c;
    return c;
  }
  /** Contexto de áudio (cria na 1ª chamada; num navegador sem Web Audio devolve null e nada quebra). */
  AK.ctx = function () {
    if (_ctx && _ctx.state !== 'closed') return _ctx;
    try { _ctx = criarContexto(); } catch (e) { _ctx = null; }
    if (_ctx) {
      _mestre = _ctx.createGain(); _limitador = _ctx.createDynamicsCompressor(); _analisador = _ctx.createAnalyser();
      _limitador.threshold.value = -3; _limitador.knee.value = 4; _limitador.ratio.value = 20; _limitador.attack.value = 0.002; _limitador.release.value = 0.2;
      _analisador.fftSize = 2048;
      _mestre.connect(_limitador); _limitador.connect(_analisador);
      const U = raiz.UnifiedAudioManager, d = U && U.destino && U.destino('sintetizador');
      _analisador.connect(d || _ctx.destination);
      _mestre.gain.value = _mudo ? 0 : _vol;
      try { _ctx.onstatechange = () => { if (_ctx.state === 'running') { while (_aoDestravar.length) { try { _aoDestravar.shift()(); } catch (e) { /* ignora */ } } } }; } catch (e) { /* ignora */ }
    }
    return _ctx;
  };
  AK.estado = () => (_ctx ? _ctx.state : 'sem-contexto');
  AK.agora = () => (AK.ctx() ? _ctx.currentTime : 0);
  /** Destino padrão de tudo do AudioKit (passa pelo limitador e pelo volume geral). */
  AK.saida = () => (AK.ctx() ? _mestre : null);
  AK.analisador = () => (AK.ctx() ? _analisador : null);
  AK.destravar = function () {
    const c = AK.ctx(); if (!c) return Promise.resolve(false);
    if (c.state === 'running') return Promise.resolve(true);
    try { return c.resume().then(() => c.state === 'running').catch(() => false); } catch (e) { return Promise.resolve(false); }
  };
  AK.aoDestravar = function (fn) { if (_ctx && _ctx.state === 'running') fn(); else _aoDestravar.push(fn); };
  /* destrava em TODO gesto enquanto o contexto não estiver rodando (não só no 1º: o navegador pode suspender de novo) */
  if (typeof document !== 'undefined') {
    const gesto = () => { if (_ctx && _ctx.state !== 'running' && _ctx.state !== 'closed') AK.destravar(); };
    ['pointerdown', 'keydown', 'touchend'].forEach((ev) => document.addEventListener(ev, gesto, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) gesto(); });
    setInterval(() => {   /* auto-suspend (só do contexto próprio, na página à parte): 30 s sem som → suspende; o próximo play retoma */
      if (_proprio && _ctx && _ctx.state === 'running' && _vozesAtivas() === 0 && !Transport.rodando && performance.now() - _ultimoSom > 30000) { try { _ctx.suspend(); } catch (e) { /* ignora */ } }
    }, 5000);
  }
  AK.volume = function (v) { if (v == null) return _vol; _vol = Math.max(0, Math.min(1, +v)); if (_mestre) _mestre.gain.setTargetAtTime(_mudo ? 0 : _vol, _ctx.currentTime, 0.03); return _vol; };
  AK.mudo = function (m) { if (m == null) return _mudo; _mudo = !!m; AK.volume(_vol); return _mudo; };
  const marcarSom = () => { _ultimoSom = performance.now(); if (_ctx && _ctx.state === 'suspended') AK.destravar(); };

  /** Nível RMS (0..1) e forma de onda da saída do AudioKit (medidores da interface). */
  AK.nivel = function () { if (!_analisador) return 0; const a = new Float32Array(_analisador.fftSize); _analisador.getFloatTimeDomainData(a); let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s / a.length); };

  // ─────────────────────────── notas e tempo ───────────────────────────
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  /** 'A4' → 440; 'C#3', 'Db3'; número = Hz; 'm69' = nota MIDI. */
  AK.freq = function (n) {
    if (typeof n === 'number') return n;
    const s = String(n).trim(); if (/^m\d+$/.test(s)) return 440 * Math.pow(2, (+s.slice(1) - 69) / 12);
    const m = s.match(/^([A-Ga-g])([#b]?)(-?\d)$/); if (!m) return +s || 440;
    const midi = (+m[3] + 1) * 12 + SEMI[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 440 * Math.pow(2, (midi - 69) / 12);
  };
  AK.midi = (n) => Math.round(69 + 12 * Math.log2(AK.freq(n) / 440));
  AK.nomeNota = function (midi) { const N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']; return N[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1); };
  /** Duração em segundos: número, '4n' (semínima), '8n', '16n', '2n', '1m' (compasso 4/4), '8t' (tercina), '4n.' (pontuada). */
  AK.dur = function (d, bpm) {
    if (typeof d === 'number') return d;
    const b = bpm || Transport.bpm, s = String(d), m = s.match(/^(\d+)(n|m|t)(\.?)$/); if (!m) return +s || 0.25;
    const sem = 60 / b; let v = m[2] === 'm' ? sem * 4 * +m[1] : sem * 4 / +m[1]; if (m[2] === 't') v *= 2 / 3; if (m[3]) v *= 1.5; return v;
  };

  // ─────────────────────────── utilitários de nós ───────────────────────────
  const CTX = (c) => c || AK.ctx();
  function ruidoBuffer(ctx, tipo, seg) {
    const n = Math.floor(ctx.sampleRate * (seg || 2)), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0, y = 0;
    for (let i = 0; i < n; i++) { const x = Math.random() * 2 - 1; if (tipo === 'rosa') { b0 = 0.99765 * b0 + x * 0.099046; b1 = 0.963 * b1 + x * 0.2965164; b2 = 0.57 * b2 + x * 1.0526913; d[i] = (b0 + b1 + b2 + x * 0.1848) * 0.2; } else if (tipo === 'marrom') { y = 0.98 * y + 0.02 * x; d[i] = y * 3.5; } else d[i] = x; }
    return b;
  }
  const _ruidos = new WeakMap();
  AK.ruido = function (ctx, tipo) { ctx = CTX(ctx); let c = _ruidos.get(ctx); if (!c) { c = {}; _ruidos.set(ctx, c); } return c[tipo || 'branco'] || (c[tipo || 'branco'] = ruidoBuffer(ctx, tipo, 3)); };
  /** ADSR num AudioParam: ataque até `pico`, decai até sustentação·pico, segura até `t + dur` e solta em `r`. Devolve o instante final. */
  function adsr(param, t, env, pico, dur) {
    const a = Math.max(0.001, env.a), d = Math.max(0.001, env.d), s = Math.max(0, Math.min(1, env.s)), r = Math.max(0.005, env.r);
    param.cancelScheduledValues(t); param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(pico, t + a);
    param.setTargetAtTime(Math.max(0.0001, pico * s), t + a, d / 3);
    if (dur != null) { const tr = t + Math.max(dur, a); param.setTargetAtTime(0.0001, tr, r / 4); return tr + r; }
    return null;
  }
  /* [227ª] soltura agendada para o FUTURO (tocar(nota, dur) / render offline): `param.value` ainda é o valor de AGORA, não o do instante da
   *  soltura — o setValueAtTime fazia o volume pular para ~0 de uma vez (estalo; com acorde + filtro ressonante + reverb chegava a estourar o WAV).
   *  No futuro, só a curva de soltura é acrescentada (continua do valor que a curva terá naquele instante). */
  function soltar(param, t, r, futuro) { try { if (!futuro) { param.cancelScheduledValues(t); param.setValueAtTime(Math.max(0.0001, param.value), t); } param.setTargetAtTime(0.0001, t, Math.max(0.005, r) / 4); } catch (e) { /* ignora */ } }

  // ─────────────────────────── efeitos ───────────────────────────
  /** Base: entrada → (seco) → saída e entrada → [processo] → (molhado) → saída. */
  class Efeito {
    constructor(ctx, wet) { this.ctx = CTX(ctx); const c = this.ctx; this.entrada = c.createGain(); this.saida = c.createGain(); this._seco = c.createGain(); this._molhado = c.createGain(); this.entrada.connect(this._seco); this._seco.connect(this.saida); this._molhado.connect(this.saida); this.wet(wet == null ? 0.5 : wet); }
    wet(v) { if (v == null) return this._wet; this._wet = Math.max(0, Math.min(1, v)); const t = this.ctx.currentTime; this._seco.gain.setTargetAtTime(Math.cos(this._wet * Math.PI / 2), t, 0.02); this._molhado.gain.setTargetAtTime(Math.sin(this._wet * Math.PI / 2), t, 0.02); return this._wet; }
    connect(d) { this.saida.connect(d.entrada || d); return d; }
    disconnect() { try { this.saida.disconnect(); } catch (e) { /* ignora */ } }
    dispose() { [this.entrada, this.saida, this._seco, this._molhado].concat(this._nos || []).forEach((n) => { try { n.disconnect(); } catch (e) { /* ignora */ } try { n.stop && n.stop(); } catch (e) { /* ignora */ } }); }
  }
  class Reverb extends Efeito {
    /** decay (s) e preDelay (s): a resposta ao impulso é ruído estéreo com queda exponencial (−60 dB no fim) — reverberação "de sala" sintética. */
    constructor(o = {}, ctx) { super(ctx, o.wet == null ? 0.35 : o.wet); this.conv = this.ctx.createConvolver(); this.pre = this.ctx.createDelay(1); this.entrada.connect(this.pre); this.pre.connect(this.conv); this.conv.connect(this._molhado); this._nos = [this.conv, this.pre]; this.configurar(o.decay || 2.2, o.preDelay || 0.01); }
    configurar(decay, preDelay) {
      const c = this.ctx, n = Math.floor(c.sampleRate * Math.max(0.1, decay)), ir = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2) * Math.exp(-6.9 * i / n); }
      this.conv.buffer = ir; this.pre.delayTime.value = Math.max(0, preDelay || 0); this.decay = decay;
    }
  }
  class FeedbackDelay extends Efeito {
    constructor(o = {}, ctx) { super(ctx, o.wet == null ? 0.35 : o.wet); const c = this.ctx; this.d = c.createDelay(4); this.fb = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = o.corte || 5000;
      this.d.delayTime.value = AK.dur(o.tempo || '8n'); this.fb.gain.value = o.feedback == null ? 0.4 : o.feedback;
      this.entrada.connect(this.d); this.d.connect(this.lp); this.lp.connect(this.fb); this.fb.connect(this.d); this.lp.connect(this._molhado); this._nos = [this.d, this.fb, this.lp]; }
    tempo(v) { this.d.delayTime.setTargetAtTime(AK.dur(v), this.ctx.currentTime, 0.05); }
    feedback(v) { this.fb.gain.setTargetAtTime(Math.min(0.95, v), this.ctx.currentTime, 0.05); }
  }
  class PingPongDelay extends Efeito {
    constructor(o = {}, ctx) { super(ctx, o.wet == null ? 0.35 : o.wet); const c = this.ctx, t = AK.dur(o.tempo || '8n'), f = o.feedback == null ? 0.4 : o.feedback;
      this.dl = c.createDelay(4); this.dr = c.createDelay(4); this.gl = c.createGain(); this.gr = c.createGain(); this.m = c.createChannelMerger(2);
      this.dl.delayTime.value = t; this.dr.delayTime.value = t; this.gl.gain.value = f; this.gr.gain.value = f;
      this.entrada.connect(this.dl); this.dl.connect(this.gl); this.gl.connect(this.dr); this.dr.connect(this.gr); this.gr.connect(this.dl);
      this.dl.connect(this.m, 0, 0); this.dr.connect(this.m, 0, 1); this.m.connect(this._molhado); this._nos = [this.dl, this.dr, this.gl, this.gr, this.m]; }
  }
  class Distortion extends Efeito {
    constructor(o = {}, ctx) { super(ctx, o.wet == null ? 1 : o.wet); this.ws = this.ctx.createWaveShaper(); this.ws.oversample = '4x'; this.entrada.connect(this.ws); this.ws.connect(this._molhado); this._nos = [this.ws]; this.quantidade(o.quantidade == null ? 0.4 : o.quantidade); }
    quantidade(a) { const k = a * 100, n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (3 + k) * x * 20 * Math.PI / 180 / (Math.PI + k * Math.abs(x)); } this.ws.curve = c; }
  }
  class BitCrusher extends Efeito {
    constructor(o = {}, ctx) { super(ctx, o.wet == null ? 1 : o.wet); this.ws = this.ctx.createWaveShaper(); this.entrada.connect(this.ws); this.ws.connect(this._molhado); this._nos = [this.ws]; this.bits(o.bits || 4); }
    bits(b) { const q = Math.pow(2, Math.max(1, b) - 1), n = 4096, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = Math.round(x * q) / q; } this.ws.curve = c; }
  }
  class LfoEfeito extends Efeito {
    _lfo(freq, prof, alvo, tipo) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = tipo || 'sine'; o.frequency.value = freq; g.gain.value = prof; o.connect(g); g.connect(alvo); o.start(); (this._nos = this._nos || []).push(o, g); return { o, g }; }
  }
  class Chorus extends LfoEfeito {
    constructor(o = {}, ctx) { super(ctx, o.wet == null ? 0.5 : o.wet); const c = this.ctx, m = c.createChannelMerger(2); this._nos = [m];
      [0, 1].forEach((ch) => { const d = c.createDelay(0.1); d.delayTime.value = (o.atraso || 0.0035) + ch * 0.002; this.entrada.connect(d); d.connect(m, 0, ch); this._nos.push(d); this._lfo((o.freq || 1.5) * (ch ? 1.1 : 1), (o.profundidade || 0.7) * 0.002, d.delayTime); });
      m.connect(this._molhado); }
  }
  class Tremolo extends LfoEfeito {
    constructor(o = {}, ctx) { super(ctx, o.wet == null ? 1 : o.wet); this.g = this.ctx.createGain(); this.g.gain.value = 1 - (o.profundidade || 0.5) / 2; this.entrada.connect(this.g); this.g.connect(this._molhado); this._nos = [this.g]; this._lfo(o.freq || 6, (o.profundidade || 0.5) / 2, this.g.gain); }
  }
  class AutoFilter extends LfoEfeito {
    constructor(o = {}, ctx) { super(ctx, o.wet == null ? 1 : o.wet); this.f = this.ctx.createBiquadFilter(); this.f.type = o.tipo || 'lowpass'; this.f.Q.value = o.q || 4; this.f.frequency.value = o.base || 800; this.entrada.connect(this.f); this.f.connect(this._molhado); this._nos = [this.f]; this._lfo(o.freq || 1, o.oitavas ? (o.base || 800) * o.oitavas : 600, this.f.frequency); }
  }
  class Phaser extends LfoEfeito {
    constructor(o = {}, ctx) { super(ctx, o.wet == null ? 0.5 : o.wet); let ant = this.entrada; this._nos = [];
      for (let i = 0; i < (o.estagios || 4); i++) { const f = this.ctx.createBiquadFilter(); f.type = 'allpass'; f.frequency.value = (o.base || 500) * (1 + i * 0.6); f.Q.value = o.q || 0.8; ant.connect(f); ant = f; this._nos.push(f); this._lfo(o.freq || 0.5, (o.base || 500) * 0.8, f.frequency); }
      ant.connect(this._molhado); }
  }
  class Compressor extends Efeito {
    constructor(o = {}, ctx) { super(ctx, 1); const k = this.k = this.ctx.createDynamicsCompressor(); k.threshold.value = o.limiar == null ? -24 : o.limiar; k.ratio.value = o.razao || 4; k.attack.value = o.ataque == null ? 0.01 : o.ataque; k.release.value = o.soltura == null ? 0.2 : o.soltura; this.entrada.connect(k); k.connect(this._molhado); this._nos = [k]; }
  }
  class Filter extends Efeito {
    constructor(o = {}, ctx) { super(ctx, 1); const f = this.f = this.ctx.createBiquadFilter(); f.type = o.tipo || 'lowpass'; f.frequency.value = o.freq || 1200; f.Q.value = o.q == null ? 1 : o.q; if (o.ganho) f.gain.value = o.ganho; this.entrada.connect(f); f.connect(this._molhado); this._nos = [f]; }
    freq(v, t) { this.f.frequency.setTargetAtTime(v, this.ctx.currentTime, t || 0.03); }
  }
  class EQ3 extends Efeito {
    constructor(o = {}, ctx) { super(ctx, 1); const c = this.ctx, g = (tipo, f, gan) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.gain.value = gan || 0; return b; };
      this.grave = g('lowshelf', o.corteGrave || 250, o.grave); this.medio = g('peaking', 1000, o.medio); this.agudo = g('highshelf', o.corteAgudo || 4000, o.agudo); this.medio.Q.value = 0.8;
      this.entrada.connect(this.grave); this.grave.connect(this.medio); this.medio.connect(this.agudo); this.agudo.connect(this._molhado); this._nos = [this.grave, this.medio, this.agudo]; }
  }
  Object.assign(AK, { Efeito, Reverb, FeedbackDelay, PingPongDelay, Distortion, BitCrusher, Chorus, Tremolo, AutoFilter, Phaser, Compressor, Filter, EQ3 });
  AK.EFEITOS = [
    { id: 'reverb', rot: 'Reverb', classe: Reverb, dica: 'Ambiente/sala: cópias que somem aos poucos.' }, { id: 'delay', rot: 'Eco (delay)', classe: FeedbackDelay, dica: 'Repetições com realimentação.' },
    { id: 'pingpong', rot: 'Eco pingue-pongue', classe: PingPongDelay, dica: 'Ecos alternando esquerda/direita.' }, { id: 'distorcao', rot: 'Distorção', classe: Distortion, dica: 'Saturação da onda.' },
    { id: 'bitcrusher', rot: 'Bit crusher', classe: BitCrusher, dica: 'Poucos bits: som de console antigo.' }, { id: 'chorus', rot: 'Chorus', classe: Chorus, dica: 'Cópias levemente desafinadas (som largo).' },
    { id: 'phaser', rot: 'Phaser', classe: Phaser, dica: 'Filtros passa-tudo que varrem (som que "gira").' }, { id: 'tremolo', rot: 'Tremolo', classe: Tremolo, dica: 'Volume pulsando.' },
    { id: 'autofiltro', rot: 'Autofiltro', classe: AutoFilter, dica: 'Filtro que abre e fecha sozinho (wah).' }, { id: 'compressor', rot: 'Compressor', classe: Compressor, dica: 'Aproxima partes fortes e fracas.' },
  ];
  /** Liga uma lista de efeitos em série e devolve { entrada, saida, efeitos, dispose }. */
  AK.cadeia = function (efeitos, destino, ctx) {
    const c = CTX(ctx), ent = c.createGain(); let ant = ent; (efeitos || []).forEach((e) => { ant.connect(e.entrada); ant = e.saida; });
    if (destino) ant.connect(destino.entrada || destino);
    return { entrada: ent, saida: ant, efeitos, dispose() { try { ent.disconnect(); } catch (e) { /* ignora */ } (efeitos || []).forEach((e) => e.dispose()); } };
  };

  // ─────────────────────────── sintetizadores ───────────────────────────
  const _vozes = new Set();
  const _vozesAtivas = () => _vozes.size;
  class Synth {
    /** o: { onda: 'sine'|'square'|'sawtooth'|'triangle'|'fm'|'am'|'pwm', env: {a,d,s,r}, filtro: {tipo, freq, q, env (oitavas)}, harmonia (FM/AM), indice (FM),
     *       detune (cents), portamento (s), volume (0..1) } */
    constructor(o = {}, ctx) { this.ctx = CTX(ctx); this.o = Object.assign({ onda: 'triangle', env: { a: 0.005, d: 0.15, s: 0.5, r: 0.4 }, volume: 0.6, detune: 0, harmonia: 2, indice: 3 }, o); this.saida = this.ctx.createGain(); this.saida.gain.value = 1; this._ultFreq = null; }
    connect(d) { this.saida.connect(d.entrada || d); return d; }
    /** Cria uma voz (nós) para a nota; devolve { parar(t), freq(f) }. */
    _voz(f, t, vel) {
      const c = this.ctx, o = this.o, g = c.createGain(), nos = [g], fontes = [];
      let alvo = g;
      if (o.filtro) { const fl = c.createBiquadFilter(); fl.type = o.filtro.tipo || 'lowpass'; fl.Q.value = o.filtro.q == null ? 1 : o.filtro.q; const base = o.filtro.freq || 1200; fl.frequency.value = base; if (o.filtro.env) { fl.frequency.setValueAtTime(base, t); fl.frequency.exponentialRampToValueAtTime(Math.min(18000, base * Math.pow(2, o.filtro.env)), t + Math.max(0.005, o.env.a)); fl.frequency.setTargetAtTime(base, t + o.env.a, Math.max(0.02, o.env.d) / 2); } fl.connect(g); alvo = fl; nos.push(fl); }
      const osc = c.createOscillator(); fontes.push(osc);
      const ondaBase = /^(sine|square|sawtooth|triangle)$/.test(o.onda) ? o.onda : 'sine';
      osc.type = ondaBase; osc.detune.value = o.detune || 0;
      if (this._ultFreq && o.portamento) { osc.frequency.setValueAtTime(this._ultFreq, t); osc.frequency.exponentialRampToValueAtTime(f, t + o.portamento); } else osc.frequency.setValueAtTime(f, t);
      if (o.onda === 'fm' || o.onda === 'am') {   /* modulador: FM soma na frequência (índice × f·harmonia); AM multiplica o volume */
        const mod = c.createOscillator(), mg = c.createGain(); mod.frequency.value = f * (o.harmonia || 2); fontes.push(mod); nos.push(mg);
        if (o.onda === 'fm') { mg.gain.value = f * (o.indice || 3); mod.connect(mg); mg.connect(osc.frequency); osc.connect(alvo); }
        else { const am = c.createGain(); am.gain.value = 0.5; mg.gain.value = 0.5; mod.connect(mg); mg.connect(am.gain); osc.connect(am); am.connect(alvo); nos.push(am); }
      } else if (o.onda === 'pwm') {   /* PWM: duas serras defasadas (uma invertida) = pulso de largura variável */
        const o2 = c.createOscillator(), inv = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); o2.type = 'sawtooth'; osc.type = 'sawtooth'; o2.frequency.setValueAtTime(f, t); inv.gain.value = -1; lfo.frequency.value = 0.4; lg.gain.value = 0.3 / f;
        fontes.push(o2, lfo); nos.push(inv, lg); osc.connect(alvo); o2.connect(inv); inv.connect(alvo);
      } else osc.connect(alvo);
      g.connect(this.saida);
      const pico = (o.volume == null ? 0.6 : o.volume) * (vel == null ? 1 : vel);
      fontes.forEach((s) => s.start(t));
      this._ultFreq = f; marcarSom();
      const voz = { g, fontes, nos, fim: null,
        parar: (tp) => { const t1 = Math.max(tp || c.currentTime, c.currentTime); soltar(g.gain, t1, o.env.r, t1 > c.currentTime + 0.02); const fim = t1 + o.env.r * 1.5 + 0.05; fontes.forEach((s) => { try { s.stop(fim); } catch (e) { /* ignora */ } }); voz.fim = fim; setTimeout(() => this._limpar(voz), (fim - c.currentTime) * 1000 + 100); },
        freq: (nf, tp) => fontes[0].frequency.setTargetAtTime(nf, tp || c.currentTime, 0.01) };
      voz.pico = pico; _vozes.add(voz);
      return voz;
    }
    _limpar(v) { _vozes.delete(v); v.fontes.concat(v.nos).forEach((n) => { try { n.disconnect(); } catch (e) { /* ignora */ } }); }
    /** Toca uma nota por um tempo (como triggerAttackRelease do Tone.js). */
    tocar(nota, dur, t, vel) {
      const c = this.ctx; if (!c) return null; const t0 = t == null ? c.currentTime + 0.005 : t, f = AK.freq(nota), dd = AK.dur(dur == null ? '8n' : dur);
      const v = this._voz(f, t0, vel); adsr(v.g.gain, t0, this.o.env, v.pico, null); v.parar(t0 + dd); return v;
    }
    /** Liga uma nota (teclado) até soltar() — como triggerAttack/triggerRelease. */
    ligar(nota, t, vel) { const c = this.ctx; const t0 = t == null ? c.currentTime + 0.003 : t, v = this._voz(AK.freq(nota), t0, vel); adsr(v.g.gain, t0, this.o.env, v.pico, null); return v; }
    dispose() { try { this.saida.disconnect(); } catch (e) { /* ignora */ } }
  }
  class PolySynth {
    /** Várias notas ao mesmo tempo; passou do limite de vozes, a mais antiga é liberada (roubo de voz). */
    constructor(o = {}, ctx) { this.synth = new Synth(o, ctx); this.max = o.vozes || 8; this.ativas = new Map(); this.saida = this.synth.saida; this.ctx = this.synth.ctx; }
    get o() { return this.synth.o; }
    connect(d) { return this.synth.connect(d); }
    ligar(nota, t, vel) { const k = AK.midi(nota); this.soltar(nota, t); if (this.ativas.size >= this.max) { const [k0, v0] = this.ativas.entries().next().value; v0.parar(t); this.ativas.delete(k0); } const v = this.synth.ligar(nota, t, vel); this.ativas.set(k, v); return v; }
    soltar(nota, t) { const k = AK.midi(nota), v = this.ativas.get(k); if (v) { v.parar(t); this.ativas.delete(k); } }
    soltarTudo() { this.ativas.forEach((v) => v.parar()); this.ativas.clear(); }
    tocar(notas, dur, t, vel) { return [].concat(notas).map((n) => this.synth.tocar(n, dur, t, vel)); }
    dispose() { this.soltarTudo(); this.synth.dispose(); }
  }
  class NoiseSynth {
    /** Ruído com envelope e filtro (caixa, chimbal, vento curto). o: { cor: 'branco'|'rosa'|'marrom', env, filtro: {tipo, freq, q}, volume } */
    constructor(o = {}, ctx) { this.ctx = CTX(ctx); this.o = Object.assign({ cor: 'branco', env: { a: 0.001, d: 0.12, s: 0, r: 0.05 }, volume: 0.5 }, o); this.saida = this.ctx.createGain(); }
    connect(d) { this.saida.connect(d.entrada || d); return d; }
    tocar(dur, t, vel) {
      const c = this.ctx, o = this.o, t0 = t == null ? c.currentTime + 0.005 : t, s = c.createBufferSource(), g = c.createGain(); s.buffer = AK.ruido(c, o.cor); s.loop = true; s.loopStart = Math.random();
      let ult = s; if (o.filtro) { const f = c.createBiquadFilter(); f.type = o.filtro.tipo || 'highpass'; f.frequency.value = o.filtro.freq || 6000; f.Q.value = o.filtro.q || 0.7; s.connect(f); ult = f; }
      ult.connect(g); g.connect(this.saida); const fim = adsr(g.gain, t0, o.env, (o.volume || 0.5) * (vel == null ? 1 : vel), AK.dur(dur == null ? '16n' : dur));
      s.start(t0, Math.random() * 2); s.stop(fim + 0.05); s.onended = () => { try { s.disconnect(); g.disconnect(); } catch (e) { /* ignora */ } }; marcarSom();
    }
  }
  class MembraneSynth {
    /** Bumbo / tom: senoide com queda rápida de frequência (oitavas) e decaimento. */
    constructor(o = {}, ctx) { this.ctx = CTX(ctx); this.o = Object.assign({ oitavas: 4, queda: 0.05, decaimento: 0.45, volume: 0.9 }, o); this.saida = this.ctx.createGain(); }
    connect(d) { this.saida.connect(d.entrada || d); return d; }
    tocar(nota, t, vel) {
      const c = this.ctx, o = this.o, t0 = t == null ? c.currentTime + 0.005 : t, f = AK.freq(nota || 'C1'), osc = c.createOscillator(), g = c.createGain();
      osc.frequency.setValueAtTime(f * Math.pow(2, o.oitavas), t0); osc.frequency.exponentialRampToValueAtTime(f, t0 + o.queda);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime((o.volume) * (vel == null ? 1 : vel), t0 + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.decaimento);
      osc.connect(g); g.connect(this.saida); osc.start(t0); osc.stop(t0 + o.decaimento + 0.05); osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (e) { /* ignora */ } }; marcarSom();
    }
  }
  class MetalSynth {
    /** Prato / sino metálico: 6 quadradas em razões inarmônicas (as do TR-808) num passa-alta, decaimento curto. */
    constructor(o = {}, ctx) { this.ctx = CTX(ctx); this.o = Object.assign({ freq: 200, decaimento: 0.3, volume: 0.25, corte: 7000 }, o); this.saida = this.ctx.createGain(); }
    connect(d) { this.saida.connect(d.entrada || d); return d; }
    tocar(t, vel) {
      const c = this.ctx, o = this.o, t0 = t == null ? c.currentTime + 0.005 : t, hp = c.createBiquadFilter(), g = c.createGain(); hp.type = 'highpass'; hp.frequency.value = o.corte;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(o.volume * (vel == null ? 1 : vel), t0 + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.decaimento);
      const osc = [2, 3, 4.16, 5.43, 6.79, 8.21].map((r) => { const x = c.createOscillator(); x.type = 'square'; x.frequency.value = o.freq * r; x.connect(hp); x.start(t0); x.stop(t0 + o.decaimento + 0.05); return x; });
      hp.connect(g); g.connect(this.saida); osc[0].onended = () => { osc.forEach((x) => { try { x.disconnect(); } catch (e) { /* ignora */ } }); try { hp.disconnect(); g.disconnect(); } catch (e) { /* ignora */ } }; marcarSom();
    }
  }
  Object.assign(AK, { Synth, PolySynth, NoiseSynth, MembraneSynth, MetalSynth });
  AK.ONDAS_SYNTH = [{ id: 'sine', rot: 'Senoide' }, { id: 'triangle', rot: 'Triângulo' }, { id: 'square', rot: 'Quadrada' }, { id: 'sawtooth', rot: 'Serra' }, { id: 'fm', rot: 'FM' }, { id: 'am', rot: 'AM' }, { id: 'pwm', rot: 'PWM' }];

  // ─────────────────────────── Transport (agendamento antecipado) ───────────────────────────
  const Transport = {
    bpm: 120, rodando: false, _eventos: new Set(), _t: null, _inicio: 0, olharFrente: 0.1, intervalo: 25,
    /** Agenda fn(tempoDoAudio, passo) a cada `sub` ('16n'…) enquanto o transporte roda. Devolve um objeto com cancelar(). */
    repetir(fn, sub, opc) { const ev = { fn, sub: sub || '4n', prox: null, passo: 0, ativo: true, opc: opc || {}, cancelar() { ev.ativo = false; Transport._eventos.delete(ev); } }; this._eventos.add(ev); if (this.rodando) ev.prox = AK.agora() + 0.05; return ev; },
    iniciar() {
      const c = AK.ctx(); if (!c || this.rodando) return; AK.destravar(); this.rodando = true; this._inicio = c.currentTime + 0.05;
      this._eventos.forEach((e) => { e.prox = this._inicio; e.passo = 0; });
      const tick = () => {
        if (!this.rodando) return; const ag = c.currentTime + this.olharFrente;
        this._eventos.forEach((e) => { if (!e.ativo) return; let guard = 0; while (e.prox < ag && guard++ < 64) { try { e.fn(e.prox, e.passo); } catch (er) { console.warn('[AudioKit] erro num evento do Transport', er); } e.passo++; e.prox += AK.dur(e.sub, this.bpm); } });
        marcarSom();
      };
      tick(); this._t = setInterval(tick, this.intervalo);
    },
    parar() { this.rodando = false; clearInterval(this._t); this._t = null; },
    limpar() { this.parar(); this._eventos.clear(); },
  };
  AK.Transport = Transport;
  /** Sequência: lista de passos (nota, null = pausa, ou array = acorde) tocada por `fn(tempo, valor, i)` a cada subdivisão. */
  class Sequence {
    constructor(fn, passos, sub) { this.fn = fn; this.passos = passos; this.sub = sub || '16n'; this.ev = null; this.atual = -1; }
    iniciar() { if (this.ev) return this; this.ev = Transport.repetir((t, p) => { const i = p % this.passos.length; this.atual = i; const v = this.passos[i]; if (v != null && v !== false) this.fn(t, v, i); }, this.sub); return this; }
    parar() { if (this.ev) this.ev.cancelar(); this.ev = null; this.atual = -1; return this; }
  }
  class Loop { constructor(fn, intervalo) { this.fn = fn; this.intervalo = intervalo || '4n'; this.ev = null; } iniciar() { if (!this.ev) this.ev = Transport.repetir((t) => this.fn(t), this.intervalo); return this; } parar() { if (this.ev) this.ev.cancelar(); this.ev = null; return this; } }
  Object.assign(AK, { Sequence, Loop });

  // ─────────────────────────── Som (estilo howler.js) ───────────────────────────
  const _bufCache = new Map();
  let _idSeq = 0;
  class Som {
    /** o: { fonte: { sfxr: params } | { buffer: AudioBuffer } | { gerador: (ctx) => AudioBuffer } | { url },
     *       sprite: { nome: [inícioMs, duraçãoMs, loop?] }, volume=1, loop=false, rate=1, pool=5, pan=0, destino } */
    constructor(o = {}) {
      this.o = Object.assign({ volume: 1, loop: false, rate: 1, pool: 5, pan: 0 }, o); this.vozes = new Map(); this._ev = {}; this.buffer = null; this.estado = 'carregando';
      this._fila = []; this._carregar();
    }
    _carregar() {
      const f = this.o.fonte || {}, c = AK.ctx();
      const ok = (b) => { this.buffer = b; this.estado = 'pronto'; this._emitir('load'); const q = this._fila.splice(0); q.forEach((a) => this.play(a.sprite, a.id)); };
      const erro = (e) => { this.estado = 'erro'; this._emitir('loaderror', e); };
      try {
        if (!c) return erro(new Error('Web Audio indisponível'));
        if (f.buffer) return ok(f.buffer);
        if (f.sfxr && raiz.Sfxr) return ok(raiz.Sfxr.buffer(c, f.sfxr));
        if (f.gerador) return ok(f.gerador(c));
        if (f.url) {
          if (_bufCache.has(f.url)) return ok(_bufCache.get(f.url));
          if (typeof location !== 'undefined' && location.protocol === 'file:') return erro(new Error('file:/// não lê áudio local — use sfxr/gerador'));
          fetch(f.url).then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => c.decodeAudioData(ab, res, rej))).then((b) => { _bufCache.set(f.url, b); ok(b); }).catch(erro);
          return;
        }
        erro(new Error('sem fonte'));
      } catch (e) { erro(e); }
    }
    on(ev, fn) { (this._ev[ev] = this._ev[ev] || []).push(fn); return this; }
    off(ev, fn) { if (!fn) delete this._ev[ev]; else this._ev[ev] = (this._ev[ev] || []).filter((x) => x !== fn); return this; }
    _emitir(ev, ...a) { (this._ev[ev] || []).forEach((fn) => { try { fn(...a); } catch (e) { /* ignora */ } }); }
    duracao(sprite) { if (sprite && this.o.sprite && this.o.sprite[sprite]) return this.o.sprite[sprite][1] / 1000; return this.buffer ? this.buffer.duration : 0; }
    /** Toca (o sprite, se dado). Devolve o id da voz. Passou do pool: a voz mais antiga deste som é parada (sem estalo). */
    play(sprite, idReuso) {
      const c = AK.ctx(); if (!c) return null; marcarSom();
      if (typeof sprite === 'number') { const v = this.vozes.get(sprite); if (v && v.pausada) return this._retomar(v); sprite = undefined; }
      const id = idReuso || ++_idSeq;
      if (this.estado !== 'pronto') { if (this.estado === 'carregando') this._fila.push({ sprite, id }); return id; }
      if (this.vozes.size >= this.o.pool) { const [k0] = this.vozes.keys(); this.stop(k0); }
      const sp = sprite && this.o.sprite && this.o.sprite[sprite], ini = sp ? sp[0] / 1000 : 0, dur = sp ? sp[1] / 1000 : this.buffer.duration, loop = sp ? !!sp[2] : this.o.loop;
      const v = { id, sprite, ini, dur, loop, rate: this.o.rate, vol: this.o.volume, pan: this.o.pan, pausada: false, offset: 0 };
      this._montar(v, 0); this.vozes.set(id, v); this._emitir('play', id); return id;
    }
    _montar(v, offset) {
      const c = AK.ctx(), s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buffer; s.playbackRate.value = v.rate;
      let ult = g;
      if (v.pos) { const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 1; p.positionX ? (p.positionX.value = v.pos[0], p.positionY.value = v.pos[1], p.positionZ.value = v.pos[2]) : p.setPosition(v.pos[0], v.pos[1], v.pos[2]); g.connect(p); ult = p; v.panner = p; }
      else if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = v.pan || 0; g.connect(p); ult = p; v.panner = p; }
      ult.connect(this.o.destino || AK.saida());
      g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.linearRampToValueAtTime(v.vol, c.currentTime + 0.004);   /* 4 ms de entrada: sem estalo */
      if (v.loop) { s.loop = true; s.loopStart = v.ini; s.loopEnd = v.ini + v.dur; s.start(c.currentTime, v.ini + offset); }
      else s.start(c.currentTime, v.ini + offset, Math.max(0.001, v.dur - offset));
      v.src = s; v.g = g; v.t0 = c.currentTime - offset / v.rate;
      s.onended = () => { if (v.src !== s || v.pausada) return; this._desmontar(v); this.vozes.delete(v.id); this._emitir('end', v.id); };
    }
    _desmontar(v) { [v.src, v.g, v.panner].forEach((n) => { if (n) try { n.disconnect(); } catch (e) { /* ignora */ } }); }
    _ids(id) { return id == null ? [...this.vozes.keys()] : [id]; }
    stop(id) {
      const c = AK.ctx(); this._ids(id).forEach((k) => { const v = this.vozes.get(k); if (!v) return; this.vozes.delete(k);
        try { const t = c.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0.0001, t + 0.015); v.src.stop(t + 0.02); } catch (e) { /* ignora */ }
        setTimeout(() => this._desmontar(v), 60); this._emitir('stop', k); });
      return this;
    }
    pause(id) { const c = AK.ctx(); this._ids(id).forEach((k) => { const v = this.vozes.get(k); if (!v || v.pausada) return; v.offset = ((c.currentTime - v.t0) * v.rate) % (v.loop ? v.dur : Infinity); v.pausada = true; try { v.src.stop(); } catch (e) { /* ignora */ } this._desmontar(v); this._emitir('pause', k); }); return this; }
    _retomar(v) { v.pausada = false; this._montar(v, Math.min(v.offset, v.dur - 0.001)); return v.id; }
    /** Fade de `de` para `para` em `ms` (como howler.fade). */
    fade(de, para, ms, id) { const c = AK.ctx(); this._ids(id).forEach((k) => { const v = this.vozes.get(k); if (!v || !v.g) return; const t = c.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(Math.max(0.0001, de), t); v.g.gain.linearRampToValueAtTime(Math.max(0.0001, para), t + ms / 1000); v.vol = para; setTimeout(() => this._emitir('fade', k), ms); }); return this; }
    volume(vol, id) { if (vol == null) return this.o.volume; const c = AK.ctx(); if (id == null) this.o.volume = vol; this._ids(id).forEach((k) => { const v = this.vozes.get(k); if (v && v.g) { v.vol = vol; v.g.gain.setTargetAtTime(vol, c.currentTime, 0.02); } }); return this; }
    rate(r, id) { if (r == null) return this.o.rate; if (id == null) this.o.rate = r; this._ids(id).forEach((k) => { const v = this.vozes.get(k); if (v && v.src) { v.rate = r; v.src.playbackRate.setTargetAtTime(r, AK.ctx().currentTime, 0.02); } }); return this; }
    loop(l, id) { if (l == null) return this.o.loop; if (id == null) this.o.loop = !!l; this._ids(id).forEach((k) => { const v = this.vozes.get(k); if (v && v.src) { v.loop = !!l; v.src.loop = !!l; } }); return this; }
    pan(p, id) { if (p == null) return this.o.pan; if (id == null) this.o.pan = p; this._ids(id).forEach((k) => { const v = this.vozes.get(k); if (v && v.panner && v.panner.pan) { v.pan = p; v.panner.pan.setTargetAtTime(p, AK.ctx().currentTime, 0.02); } }); return this; }
    /** Posição 3D (HRTF) da voz; o ouvinte fica em AudioKit.ouvinte(x, y, z, frente). */
    pos(x, y, z, id) { this._ids(id).forEach((k) => { const v = this.vozes.get(k); if (!v) return; v.pos = [x, y, z]; if (v.panner && v.panner.positionX) { v.panner.positionX.value = x; v.panner.positionY.value = y; v.panner.positionZ.value = z; } }); return this; }
    playing(id) { if (id != null) { const v = this.vozes.get(id); return !!(v && !v.pausada); } return [...this.vozes.values()].some((v) => !v.pausada); }
    unload() { this.stop(); this.buffer = null; this.estado = 'descarregado'; this._ev = {}; }
  }
  AK.Som = Som;
  AK.ouvinte = function (x, y, z, fx, fz) { const c = AK.ctx(); if (!c) return; const L = c.listener; if (L.positionX) { L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z; if (fx != null) { L.forwardX.value = fx; L.forwardY.value = 0; L.forwardZ.value = fz; } } else if (L.setPosition) { L.setPosition(x, y, z); if (fx != null) L.setOrientation(fx, 0, fz, 0, 1, 0); } };
  /** Atalho: toca um efeito sfxr direto (sem criar Som). Devolve a duração. */
  AK.tocarSfxr = function (params, opc) { const c = AK.ctx(); if (!c || !raiz.Sfxr) return 0; const o = opc || {}, s = c.createBufferSource(), g = c.createGain(); s.buffer = raiz.Sfxr.buffer(c, params); g.gain.value = o.volume == null ? 1 : o.volume; s.playbackRate.value = o.rate || 1; s.connect(g); g.connect(o.destino || AK.saida()); s.start(o.t || 0); s.onended = () => { try { s.disconnect(); g.disconnect(); } catch (e) { /* ignora */ } }; marcarSom(); return s.buffer.duration; };

  // ─────────────────────────── render offline e WAV ───────────────────────────
  /** Renderiza `dur` segundos: montar(ctxOffline, destino) agenda os sons; devolve Promise<AudioBuffer>. */
  AK.renderizar = function (dur, montar, opc) {
    const OAC = raiz.OfflineAudioContext || raiz.webkitOfflineAudioContext; if (!OAC) return Promise.reject(new Error('OfflineAudioContext indisponível'));
    const taxa = (opc && opc.taxa) || 44100, c = new OAC(2, Math.ceil(dur * taxa), taxa), lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.ratio.value = 20; lim.connect(c.destination);
    montar(c, lim); return c.startRendering ? new Promise((res, rej) => { const p = c.startRendering(); if (p && p.then) p.then(res, rej); else c.oncomplete = (e) => res(e.renderedBuffer); }) : Promise.reject(new Error('sem startRendering'));
  };
  /** AudioBuffer → WAV 16 bits (estéreo se tiver 2 canais). */
  AK.wav = function (buf) {
    const nc = Math.min(2, buf.numberOfChannels), n = buf.length, taxa = buf.sampleRate, ab = new ArrayBuffer(44 + n * nc * 2), v = new DataView(ab), ch = [];
    for (let i = 0; i < nc; i++) ch.push(buf.getChannelData(i));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * nc * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nc, true); v.setUint32(24, taxa, true); v.setUint32(28, taxa * nc * 2, true); v.setUint16(32, nc * 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * nc * 2, true);
    let o = 44; for (let i = 0; i < n; i++) for (let k = 0; k < nc; k++) { const s = Math.max(-1, Math.min(1, ch[k][i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
    return ab;
  };
  AK.baixar = function (arrayBuffer, nome) { try { const b = new Blob([arrayBuffer], { type: 'audio/wav' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome || 'som.wav'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return true; } catch (e) { return false; } };
  AK.pararTudo = function () { Transport.parar(); _vozes.forEach((v) => { try { v.parar(); } catch (e) { /* ignora */ } }); };
  AK._vozes = _vozes;

  if (typeof module !== 'undefined' && module.exports) module.exports = AK; else raiz.AudioKit = AK;
})(typeof window !== 'undefined' ? window : globalThis);
