/* =====================================================================================================================
 * js/core/AmbienteMusical.js — [227ª] MÚSICA DE FUNDO GERADA NA HORA + SONS 3D DO LUGAR (window.AmbienteMusical).
 *
 * Pedido: "Pesquise sobre músicas de fundo suaves e sons de ambiente para jogos de realidade simulada. Faça algumas músicas e implemente
 * sons de ambiente 3D. Coloque opções no painel Som (🔊 Som, pelo '+' da direita → botão vertical 'Ferramentas')."
 * Linha seguida (pesquisa na seção 40 do arquivo de pesquisa): música adaptativa/generativa discreta, como nos jogos de simulação — pads
 * lentos, piano/caixinha esparsa em escala pentatônica (nenhuma nota "erra"), muito espaço (reverb), sem batida marcada, volume baixo e
 * pausas; frases que nunca se repetem igual (o "Music for Airports" do Eno; as trilhas de C418/Minecraft e de Animal Crossing/Stardew).
 * Nada de arquivo: tudo é sintetizado com Web Audio (funciona em file:/// e offline), no mesmo AudioContext do UnifiedAudioManager, nos
 * barramentos novos "🎵 Música de fundo" e "🌳 Sons do lugar" (volume e mudo próprios no painel 🔊 Som).
 *
 * MÚSICAS (3 estilos, cada execução é uma variação nova — botão "🎲 Nova variação"):
 *   ☁️ Calmo — Cmaj7 · Am7 · Fmaj7 · G6 a 66 bpm: pad quente, baixo macio e piano pentatônico esparso.
 *   🌿 Contemplativo — E · C#m · A · B a 84 bpm: caixinha de música/sinos com eco, pad bem baixo.
 *   🌙 Noturno — Am9 · Fmaj7 · Dm9 · Em7 a 56 bpm: pad escuro (filtro fechado), notas graves e um sino agudo de vez em quando.
 *   Toca enquanto o "Ver em 3D" está aberto (ou sempre, se marcado), com entrada e saída suaves; o agendamento é antecipado (~0,6 s).
 * SONS DO LUGAR (3D, caem com a distância e mudam de lado — fontes do UnifiedAudioManager, com o mesmo culling):
 *   relógio → tique-taque; planta/árvore → pássaros (de dia); geladeira/bebedouro/ar-condicionado → zumbido; ventilador → sopro.
 *   Fundo sem posição: passarinhos distantes de dia e grilos à noite (segue o relógio do cenário — TimeManager).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CHAVE = 'catalogo.ambienteMusical';
  const AM = () => window.UnifiedAudioManager || window.AudioManager;
  const ESTILOS = {
    calmo: { rotulo: '☁️ Calmo (pad + piano)', bpm: 66, tonica: 60, escala: [0, 2, 4, 7, 9], acordes: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 4]], compassos: 2, pad: { onda: 'triangle', corte: 1100, vol: 0.05 }, baixo: 0.08, mel: { prob: 0.34, timbre: 'piano', vol: 0.11, oit: 12 } },
    contemplativo: { rotulo: '🌿 Contemplativo (caixinha de música)', bpm: 84, tonica: 64, escala: [0, 2, 4, 7, 9], acordes: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], compassos: 2, pad: { onda: 'sine', corte: 900, vol: 0.03 }, baixo: 0.05, mel: { prob: 0.5, timbre: 'sino', vol: 0.08, oit: 12 } },
    noturno: { rotulo: '🌙 Noturno (menor, suave)', bpm: 56, tonica: 57, escala: [0, 3, 5, 7, 10], acordes: [[0, 3, 7, 10, 14], [-4, 0, 3, 7], [-7, -4, 0, 3, 7], [-5, -2, 2, 5]], compassos: 2, pad: { onda: 'sawtooth', corte: 620, vol: 0.035 }, baixo: 0.07, mel: { prob: 0.22, timbre: 'piano', vol: 0.1, oit: 0, sino: 0.12 } },
  };
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || 'null') || {}; } catch (e) { return {}; } };
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  /** Resposta ao impulso sintética (ruído estéreo com queda exponencial) — reverb "de sala grande". */
  function impulso(ctx, seg) {
    const n = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5); }
    return b;
  }

  /** Motor de uma música: agenda notas à frente do relógio do áudio. */
  class Musica {
    constructor(ctx, destino, estilo, semente) {
      this.ctx = ctx; this.e = ESTILOS[estilo] || ESTILOS.calmo; this.estilo = estilo;
      this.rnd = (() => { let s = (semente >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; })();
      const c = ctx; this.saida = c.createGain(); this.saida.gain.value = 0.0001; this.saida.connect(destino);
      this.seco = c.createGain(); this.seco.gain.value = 0.75; this.seco.connect(this.saida);
      this.rev = c.createConvolver(); this.rev.buffer = impulso(c, 3.6); this.revG = c.createGain(); this.revG.gain.value = 0.55; this.rev.connect(this.revG); this.revG.connect(this.saida);
      this.eco = c.createDelay(2); this.eco.delayTime.value = 60 / this.e.bpm * 0.75; this.ecoFb = c.createGain(); this.ecoFb.gain.value = 0.32; this.ecoF = c.createBiquadFilter(); this.ecoF.type = 'lowpass'; this.ecoF.frequency.value = 2400;
      this.eco.connect(this.ecoF); this.ecoF.connect(this.ecoFb); this.ecoFb.connect(this.eco); this.ecoF.connect(this.seco); this.ecoF.connect(this.rev);
      this.barramento = c.createGain(); this.barramento.connect(this.seco); this.barramento.connect(this.rev);
      this.melBus = c.createGain(); this.melBus.connect(this.barramento); this.melBus.connect(this.eco);
      this.beat = 60 / this.e.bpm; this.t0 = c.currentTime + 0.2; this.prox = 0; this.ultNota = this.e.tonica + this.e.mel.oit; this.notas = 0; this.vivo = true;
      this.saida.gain.setTargetAtTime(1, c.currentTime, 1.2);
      this._iv = setInterval(() => this._agendar(), 120); this._agendar();
    }
    _agendar() {
      if (!this.vivo) return;
      const lim = this.ctx.currentTime + 0.6;
      while (this.t0 + this.prox * this.beat / 2 < lim) { this._colcheia(this.prox, this.t0 + this.prox * this.beat / 2); this.prox++; }
    }
    /** Uma colcheia (meio tempo): acorde no início de cada acorde, baixo nos tempos 1 e 3, melodia aleatória (mais densa a cada 4 compassos). */
    _colcheia(k, t) {
      const e = this.e, porComp = 8, comp = Math.floor(k / porComp), pos = k % porComp, ia = Math.floor(comp / e.compassos) % e.acordes.length, ac = e.acordes[ia];
      const durAc = e.compassos * 4 * this.beat;
      if (pos === 0 && comp % e.compassos === 0 && e.pad) ac.forEach((g) => this._pad(e.tonica + g, t, durAc));
      if (e.baixo && (pos === 0 || pos === 4)) this._baixo(e.tonica + ac[0] - 24, t, this.beat * 1.8);
      const frase = Math.floor(comp / 2) % 4, densidade = frase === 3 ? 0.35 : frase === 1 ? 1.15 : 1;   // respiro a cada 8 compassos
      const p = e.mel.prob * densidade * (pos % 2 === 0 ? 1.1 : 0.7);
      if (this.rnd() < p) {
        const forte = pos === 0 || pos === 4, base = e.tonica + e.mel.oit;
        const cands = []; for (let o = -12; o <= 12; o += 12) e.escala.forEach((g) => cands.push(base + g + o));
        const tons = ac.map((g) => ((g % 12) + 12) % 12);
        let pool = cands.filter((n) => Math.abs(n - this.ultNota) <= 7 && n >= base - 7 && n <= base + 16);
        if (forte) { const ct = pool.filter((n) => tons.indexOf(((n - e.tonica) % 12 + 12) % 12) >= 0); if (ct.length) pool = ct; }
        if (!pool.length) pool = cands;
        const n = pool[Math.floor(this.rnd() * pool.length)]; this.ultNota = n; this.notas++;
        this._nota(n, t, e.mel.timbre, e.mel.vol * (forte ? 1 : 0.75));
      }
      if (e.mel.sino && pos === 0 && this.rnd() < e.mel.sino) this._nota(e.tonica + 24 + e.escala[Math.floor(this.rnd() * e.escala.length)], t + this.beat, 'sino', 0.05);
    }
    _pad(midi, t, dur) {
      const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter(), P = this.e.pad;
      f.type = 'lowpass'; f.frequency.value = P.corte; f.Q.value = 0.4; g.gain.value = 0.0001; g.connect(this.barramento); f.connect(g);
      const a = Math.min(2.2, dur * 0.3), fim = t + dur + 0.2;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(P.vol, t + a); g.gain.setTargetAtTime(0.0001, t + dur - 0.4, 0.9);
      [-7, 7].forEach((det) => { const o = c.createOscillator(); o.type = P.onda; o.frequency.value = hz(midi); o.detune.value = det; o.connect(f); o.start(t); o.stop(fim + 3); o.onended = () => { try { o.disconnect(); } catch (er) { /* ignora */ } }; });
      setTimeout(() => { try { g.disconnect(); f.disconnect(); } catch (er) { /* ignora */ } }, (fim + 4 - c.currentTime) * 1000);
    }
    _baixo(midi, t, dur) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = hz(midi);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(this.e.baixo, t + 0.05); g.gain.setTargetAtTime(0.0001, t + dur * 0.5, dur * 0.35);
      o.connect(g); g.connect(this.barramento); o.start(t); o.stop(t + dur + 1.5); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (er) { /* ignora */ } };
    }
    /** piano: seno + triângulo uma oitava acima, ataque rápido e queda longa; sino: seno + parcial inarmônico (×3,5) com queda bem longa. */
    _nota(midi, t, timbre, vol) {
      const c = this.ctx, g = c.createGain(), dec = timbre === 'sino' ? 3.2 : 1.6, f0 = hz(midi);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.setTargetAtTime(0.0001, t + 0.02, dec / 3.5); g.connect(this.melBus);
      const parciais = timbre === 'sino' ? [[1, 1], [3.5, 0.25], [6.2, 0.08]] : [[1, 1], [2, 0.35], [3, 0.12]];
      parciais.forEach(([m, a]) => { const o = c.createOscillator(), og = c.createGain(); o.type = m === 2 && timbre !== 'sino' ? 'triangle' : 'sine'; o.frequency.value = f0 * m; og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + dec + 0.5); o.onended = () => { try { o.disconnect(); og.disconnect(); } catch (er) { /* ignora */ } }; });
      setTimeout(() => { try { g.disconnect(); } catch (er) { /* ignora */ } }, (t + dec + 1 - c.currentTime) * 1000);
    }
    parar(fadeS) {
      if (!this.vivo) return; this.vivo = false; clearInterval(this._iv);
      const c = this.ctx, d = fadeS == null ? 1.5 : fadeS; this.saida.gain.cancelScheduledValues(c.currentTime); this.saida.gain.setTargetAtTime(0.0001, c.currentTime, d / 3);
      setTimeout(() => { [this.saida, this.seco, this.rev, this.revG, this.eco, this.ecoFb, this.ecoF, this.barramento, this.melBus].forEach((n) => { try { n.disconnect(); } catch (e) { /* ignora */ } }); }, (d + 5) * 1000);
    }
  }

  /* ---------- geradores dos sons do lugar (gerador(ctx, destino) → { parar() }) ---------- */
  const G = {
    relogio(ctx, dest) {
      const g = ctx.createGain(); g.gain.value = 0.5; g.connect(dest); let n = 0, vivo = true;
      const tic = () => { if (!vivo) return; const t = ctx.currentTime + 0.02, o = ctx.createOscillator(), e = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = n % 2 ? 2600 : 3300; f.Q.value = 8; o.type = 'square'; o.frequency.value = n % 2 ? 1300 : 1650; e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.35, t + 0.002); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.035); o.connect(f); f.connect(e); e.connect(g); o.start(t); o.stop(t + 0.05); o.onended = () => { try { o.disconnect(); f.disconnect(); e.disconnect(); } catch (er) { /* ignora */ } }; n++; };
      tic(); const iv = setInterval(tic, 1000);
      return { parar() { vivo = false; clearInterval(iv); setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignora */ } }, 200); } };
    },
    passaro(ctx, dest, opc) {
      const g = ctx.createGain(); g.gain.value = (opc && opc.vol) || 0.25; g.connect(dest); let vivo = true, tm = null;
      const canto = () => {
        if (!vivo) return;
        const t0 = ctx.currentTime + 0.05, sil = 2 + Math.floor(Math.random() * 5), base = 2200 + Math.random() * 2600;
        for (let i = 0; i < sil; i++) {
          const t = t0 + i * (0.09 + Math.random() * 0.08), d = 0.05 + Math.random() * 0.07, o = ctx.createOscillator(), e = ctx.createGain(), f1 = base * (0.85 + Math.random() * 0.3);
          o.type = 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f1 * (Math.random() < 0.5 ? 1.45 : 0.7), t + d);
          e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.5, t + d * 0.25); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
          o.connect(e); e.connect(g); o.start(t); o.stop(t + d + 0.02); o.onended = () => { try { o.disconnect(); e.disconnect(); } catch (er) { /* ignora */ } };
        }
        tm = setTimeout(canto, 1800 + Math.random() * 5200);
      };
      tm = setTimeout(canto, Math.random() * 1500);
      return { parar() { vivo = false; clearTimeout(tm); setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignora */ } }, 800); } };
    },
    grilos(ctx, dest, opc) {
      const g = ctx.createGain(); g.gain.value = (opc && opc.vol) || 0.05; g.connect(dest); let vivo = true, tm = null;
      const cri = () => {
        if (!vivo) return; const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, t0 = ctx.currentTime + 0.03, fq = 4300 + Math.random() * 900;
        if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(g); }
        for (let i = 0; i < 3; i++) { const t = t0 + i * 0.045, o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.value = fq; e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.6, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.032); o.connect(e); e.connect(pan || g); o.start(t); o.stop(t + 0.04); o.onended = () => { try { o.disconnect(); e.disconnect(); } catch (er) { /* ignora */ } }; }
        setTimeout(() => { try { pan && pan.disconnect(); } catch (er) { /* ignora */ } }, 600);
        tm = setTimeout(cri, 350 + Math.random() * 700);
      };
      cri();
      return { parar() { vivo = false; clearTimeout(tm); setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignora */ } }, 400); } };
    },
    zumbido(ctx, dest, opc) {
      const g = ctx.createGain(); g.gain.value = (opc && opc.vol) || 0.05; g.connect(dest);
      const f = (opc && opc.freq) || 60, os = [[f, 1], [f * 2, 0.5], [f * 3, 0.18]].map(([fr, a]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = fr; og.gain.value = a; o.connect(og); og.connect(g); o.start(); return [o, og]; });
      const n = ctx.createBufferSource(), nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.buffer = nb; n.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = (opc && opc.ar) || 900; nf.Q.value = 0.7; const ng = ctx.createGain(); ng.gain.value = (opc && opc.ruido) || 0.25; n.connect(nf); nf.connect(ng); ng.connect(g); n.start();
      return { parar() { os.forEach(([o, og]) => { try { o.stop(); o.disconnect(); og.disconnect(); } catch (e) { /* ignora */ } }); try { n.stop(); n.disconnect(); nf.disconnect(); ng.disconnect(); g.disconnect(); } catch (e) { /* ignora */ } } };
    },
  };
  /** Qual som do lugar cada tipo de objeto faz. */
  function somDoObjeto(o) {
    const t = String(o.tipo || '');
    if (t === 'relogio') return { g: (c, d) => G.relogio(c, d), vol: 1.2, dist: 8 };
    if (t === 'planta' || /arvore|palmeira|jardim|arbusto/.test(t)) return { g: (c, d) => G.passaro(c, d, { vol: 0.22 }), vol: 1.4, dist: 22, dia: true };
    if (t === 'geladeira') return { g: (c, d) => G.zumbido(c, d, { freq: 55, vol: 0.05, ar: 600 }), vol: 1.2, dist: 7 };
    if (t === 'bebedouro') return { g: (c, d) => G.zumbido(c, d, { freq: 60, vol: 0.035, ar: 700 }), vol: 1.1, dist: 6 };
    if (t === 'ar-condicionado') return { g: (c, d) => G.zumbido(c, d, { freq: 50, vol: 0.03, ar: 1400, ruido: 0.6 }), vol: 1.3, dist: 10 };
    if (t === 'ventilador') return { g: (c, d) => G.zumbido(c, d, { freq: 40, vol: 0.02, ar: 500, ruido: 0.9 }), vol: 1.3, dist: 8 };
    return null;
  }

  const AMB = {
    ESTILOS, G,
    prefs: Object.assign({ musica: false, estilo: 'calmo', fora3D: false, lugar: true, fundo: true, semente: 1 }, ler()),
    _mus: null, _fundo: null, _fundoTipo: null,
    salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(this.prefs)); } catch (e) { /* ignora */ } },
    definir(p) { Object.assign(this.prefs, p || {}); this.salvar(); this.atualizar(true); },
    em3D() { const V = window.View3D; return !!(V && V._engine && V._container && V._container.isConnected); },
    hora() { try { return window.TimeManager && TimeManager.hora ? TimeManager.hora() : new Date().getHours(); } catch (e) { return 12; } },
    /** Liga/desliga a música e o fundo conforme as preferências e onde o usuário está. */
    atualizar(forcar) {
      const am = AM(); if (!am || !am.ctx || !am.prefs || !am.prefs.ativo) { this._pararMusica(); this._pararFundo(); return; }
      const querMus = this.prefs.musica && (this.prefs.fora3D || this.em3D()) && !am.prefs.mudo.musica;
      if (querMus && (!this._mus || this._mus.estilo !== this.prefs.estilo || forcar === 'nova')) { this._pararMusica(); this._mus = new Musica(am.ctx, am.destino('musica'), this.prefs.estilo, this.prefs.semente); }
      else if (!querMus) this._pararMusica();
      const h = this.hora(), tipo = this.prefs.fundo && this.prefs.lugar && this.em3D() && !am.prefs.mudo.ambiente3d ? (h >= 6 && h < 18.5 ? 'passaros' : 'grilos') : null;
      if (tipo !== this._fundoTipo) { this._pararFundo(); if (tipo) this._fundo = tipo === 'passaros' ? G.passaro(am.ctx, am.destino('ambiente3d'), { vol: 0.05 }) : G.grilos(am.ctx, am.destino('ambiente3d'), { vol: 0.035 }); this._fundoTipo = tipo; }
    },
    novaVariacao() { this.prefs.semente = (Math.random() * 1e9) >>> 0; this.salvar(); this.atualizar('nova'); },
    _pararMusica() { if (this._mus) { this._mus.parar(); this._mus = null; } },
    _pararFundo() { if (this._fundo) { try { this._fundo.parar(); } catch (e) { /* ignora */ } } this._fundo = null; this._fundoTipo = null; },
    /** Fontes 3D dos objetos (chamado junto com o laço de som do 3D, a cada 250 ms). */
    lugar(map) {
      const am = AM(); if (!am || !map) return; const vivos = new Set(), h = this.hora();
      if (this.prefs.lugar) (map.objects || []).forEach((o) => {
        const s = somDoObjeto(o); if (!s) return; if (s.dia && !(h >= 6 && h < 18.5)) return;
        const id = 'amb3d:' + o.id; vivos.add(id);
        if (!am.fontes.has(id)) am.createSpatialSource(o.id, s.g, { id, cat: 'ambiente3d', continuo: true, vol: s.vol, distMax: s.dist, rotulo: 'som do lugar: ' + o.tipo });
      });
      am.fontes.forEach((f, id) => { if (id.indexOf('amb3d:') === 0 && !vivos.has(id)) am.remover(id); });
    },
    estado() { return { musica: !!this._mus, estilo: this._mus && this._mus.estilo, notas: this._mus ? this._mus.notas : 0, fundo: this._fundoTipo, fontes: (() => { const am = AM(); let n = 0; if (am) am.fontes.forEach((f, id) => { if (id.indexOf('amb3d:') === 0) n++; }); return n; })() }; },
  };

  /* ---------- ganchos no UnifiedAudioManager: laço do 3D e painel 🔊 Som ---------- */
  function instalar() {
    const am = AM(); if (!am || am._amb) return !!am; am._amb = true;
    const q0 = am.quadro.bind(am); let tU = 0;
    am.quadro = function (dt, view, eng) { q0(dt, view, eng); const t = performance.now(); if (t - tU > 250 && this.prefs.ativo && this.ctx) { tU = t; try { AMB.lugar(view && view._map); AMB.atualizar(); } catch (e) { console.warn('[AmbienteMusical]', e); } } };
    setInterval(() => { try { if (am.ctx) AMB.atualizar(); } catch (e) { /* ignora */ } }, 1000);   // fora do 3D: para a música (ou mantém, se "tocar sempre")
    const P = am.Painel;
    if (P && P.render && !P._amb) {
      P._amb = true; const r0 = P.render.bind(P);
      P.render = function () {
        r0(); const c = this._p && this._p.corpo; if (!c) return; const pr = AMB.prefs;
        const box = document.createElement('div'); box.className = 'amb-caixa';
        box.innerHTML = `<div style="font-weight:700;margin:12px 0 6px">🎵 Música e sons do lugar</div>
          <label style="display:flex;gap:8px;align-items:center;margin:4px 0" title="Música gerada na hora (sem arquivos): nunca se repete igual, volume baixo, sem batida marcada"><input type="checkbox" id="amb-mus" ${pr.musica ? 'checked' : ''}> Música de fundo</label>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0"><select id="amb-estilo" style="flex:1">${Object.keys(ESTILOS).map((k) => `<option value="${k}" ${pr.estilo === k ? 'selected' : ''}>${ESTILOS[k].rotulo}</option>`).join('')}</select>
            <button type="button" class="btn sm secondary" id="amb-nova" title="Gera outra variação do mesmo estilo">🎲 Nova variação</button></div>
          <label style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:13px" title="Desmarcado: a música só toca com o Ver em 3D aberto"><input type="checkbox" id="amb-fora" ${pr.fora3D ? 'checked' : ''}> Tocar também fora do 3D</label>
          <label style="display:flex;gap:8px;align-items:center;margin:4px 0" title="Relógios fazem tique-taque, plantas têm pássaros (de dia), geladeira/bebedouro/ar-condicionado zumbem, ventilador sopra — som 3D que cai com a distância"><input type="checkbox" id="amb-lugar" ${pr.lugar ? 'checked' : ''}> Sons 3D do lugar (objetos)</label>
          <label style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:13px" title="Passarinhos distantes de dia, grilos à noite (segue o relógio do cenário)"><input type="checkbox" id="amb-fundo" ${pr.fundo ? 'checked' : ''}> Fundo: pássaros de dia, grilos à noite</label>
          <p style="font-size:12px;opacity:.75;margin:4px 0 0">Volumes nas barras "🎵 Música de fundo" e "🌳 Sons do lugar" acima.</p>`;
        const ref = c.querySelector('#au-ruidario'); (ref && ref.parentElement ? ref.parentElement : c.lastElementChild).insertAdjacentElement('beforebegin', box);
        const liga = () => { if (!am.pronto() && window.InfraUI) InfraUI.toast('Clique em qualquer lugar da página para liberar o som e tente de novo.', 'error', 3000); };
        box.querySelector('#amb-mus').onchange = (e) => { liga(); AMB.definir({ musica: e.target.checked }); };
        box.querySelector('#amb-estilo').onchange = (e) => AMB.definir({ estilo: e.target.value });
        box.querySelector('#amb-nova').onclick = () => { liga(); AMB.novaVariacao(); };
        box.querySelector('#amb-fora').onchange = (e) => AMB.definir({ fora3D: e.target.checked });
        box.querySelector('#amb-lugar').onchange = (e) => { AMB.definir({ lugar: e.target.checked }); if (!e.target.checked) am.fontes.forEach((f, id) => { if (id.indexOf('amb3d:') === 0) am.remover(id); }); };
        box.querySelector('#amb-fundo').onchange = (e) => AMB.definir({ fundo: e.target.checked });
      };
    }
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); }
  window.AmbienteMusical = AMB;
  window.AmbienteMusicalMusica = Musica;
})();
