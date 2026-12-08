/* js/core/AudioSynthesizer.js — [168ª rodada, 05/10/2026] Síntese procedural de áudio (window.AudioSynthesizer).
 *
 * Pedido: "Para economizar memória de armazenamento (IndexedDB) e processamento de carregamento, crie uma classe de síntese matemática que gere
 * bips e ruídos sob demanda utilizando audioContext.createOscillator() e GainNode." Nenhum arquivo de áudio: tudo é calculado na hora (Web Audio API).
 * Isso também resolve o file:/// (o app aberto direto do arquivo não pode fazer fetch de .mp3/.wav locais).
 *
 * Cada gerador recebe (ctx, destino, opções) e liga sua saída em `destino` (um GainNode, o painel de um PositionalAudio ou ctx.destination).
 *   - Eventos curtos (clique, bip, voz) se desligam sozinhos: osc.stop(t) agenda o fim e o nó é coletado pelo navegador.
 *   - Contínuos (sirene, ventoinha, chuva, vento, zumbido, máquina) devolvem um "handle": { saida, parar(), ...ajustes }. parar() faz um fade de
 *     40 ms (sem estalo), para os osciladores/fontes e desconecta todos os nós — é o que o AudioManager chama no culling acústico e na limpeza.
 *
 * FÓRMULAS (t em segundos a partir do disparo):
 *   - Clique de interruptor/porta: f(t) = f0 · (f1/f0)^(t/dur)  (rampa exponencial 300 → 150 Hz em 0,05 s);  A(t) = forca · e^(−t/τ), τ = dur/4.
 *   - Bip do POST: senoide pura de 800 Hz sustentada por EXATAMENTE 0,15 s (ataque e soltura de 4 ms dentro dos 0,15 s, para não estalar).
 *   - Sirene: f(t) = fc + Δ · tri(t/T), com fc = (600+1200)/2 = 900 Hz, Δ = 300 Hz e tri() a onda TRIANGULAR (subida e descida LINEARES no tempo):
 *     um LFO triangular de 1/T Hz com ganho Δ somado à frequência do oscilador principal → varre 600 ↔ 1200 Hz continuamente.
 *   - Ventoinha: zumbido de pás f_pás = (rpm/60) · nPás (7 pás) + ruído rosa filtrado (passa-faixa em 200 + 600·carga Hz). Carga 0..1 sobe o rpm.
 *   - Mosquito: dente-de-serra ~560 Hz com vibrato senoidal de 7 Hz (±30 Hz) e um segundo oscilador desafinado (+33 Hz) → batimento de 33 Hz.
 *   - Ruídos: branco (x = rand·2−1), rosa (filtro de Paul Kellet, −3 dB/oitava) e marrom (integração com vazamento: y = 0,98·y + 0,02·x).
 */
(function () {
  'use strict';
  const cacheRuido = new WeakMap();   // ctx → { branco, rosa, marrom } (AudioBuffers de 2 s, gerados uma vez por contexto)

  /** [222ª] Buffer de ruído EMENDÁVEL: gera n + m amostras e funde as m do fim nas m do começo com crossfade de potência constante
   *  (sen/cos, certo para ruído sem correlação) — o laço não tem degrau, nem queda de volume, nem estalo. Antes a emenda era uma rampa até o 1º
   *  valor (o volume caía nos últimos 20 ms a cada 2 s: dava para ouvir a chuva "recomeçar"). `seg` permite laços longos e de durações
   *  diferentes por camada (períodos que não coincidem = sem repetição perceptível). */
  function ruido(ctx, tipo, seg) {
    let c = cacheRuido.get(ctx); if (!c) { c = {}; cacheRuido.set(ctx, c); }
    const chave = tipo + '|' + (seg || 2); if (c[chave]) return c[chave];
    const n = Math.floor(ctx.sampleRate * (seg || 2)), m = Math.floor(ctx.sampleRate * 0.25), a = new Float32Array(n + m), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, y = 0;
    for (let i = 0; i < n + m; i++) {
      const x = Math.random() * 2 - 1;
      if (tipo === 'branco') a[i] = x;
      else if (tipo === 'rosa') {   // Paul Kellet (aprox. −3 dB/oitava)
        b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759; b2 = 0.969 * b2 + x * 0.153852; b3 = 0.8665 * b3 + x * 0.3104856;
        b4 = 0.55 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.016898; a[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
      } else { y = 0.98 * y + 0.02 * x; a[i] = y * 3.5; }   // marrom (−6 dB/oitava)
    }
    for (let i = 0; i < n; i++) d[i] = a[i];
    for (let i = 0; i < m; i++) { const k = (i / m) * Math.PI / 2; d[i] = a[i] * Math.sin(k) + a[n + i] * Math.cos(k); }   /* o fim (a[n…]) continua no começo */
    return (c[chave] = buf);
  }
  function fonteRuido(ctx, tipo, seg) { const s = ctx.createBufferSource(); s.buffer = ruido(ctx, tipo, seg); s.loop = true; s._ofs = Math.random() * s.buffer.duration; return s; }   /* [222ª] começa num ponto sorteado, mas o laço volta ao 0 (onde está a emenda): antes loopStart sorteado fazia o laço pular para o meio do buffer = descontinuidade audível */

  /** Monta o "handle" de um som contínuo: fade-in, parar() com fade-out, desconexão de todos os nós. */
  function handle(ctx, destino, saida, fontes, nos, vol) {
    const t = ctx.currentTime; saida.gain.setValueAtTime(0.0001, t); saida.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.06);
    saida.connect(destino); fontes.forEach((f) => { if (f._ofs) f.start(t, f._ofs); else f.start(t); });
    let parado = false;
    return {
      saida,
      volume(v) { if (parado) return; saida.gain.setTargetAtTime(Math.max(0.0001, v), ctx.currentTime, 0.08); },
      parar() {
        if (parado) return; parado = true; const t1 = ctx.currentTime;
        try { saida.gain.cancelScheduledValues(t1); saida.gain.setValueAtTime(Math.max(0.0001, saida.gain.value), t1); saida.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.04); } catch (e) { /* ignora */ }
        fontes.forEach((f) => { try { f.stop(t1 + 0.05); } catch (e) { /* já parado */ } });
        setTimeout(() => { nos.concat(fontes, [saida]).forEach((n) => { try { n.disconnect(); } catch (e) { /* ignora */ } }); }, 120);
      },
      get parado() { return parado; },
    };
  }

  const AudioSynthesizer = {
    ruido,
    /** Interruptor / porta batendo: pulso senoidal curto 300 → 150 Hz em 0,05 s. `forca` (0..1) = volume (velocidade da porta, força do dedo). */
    clique(ctx, destino, opc = {}) {
      const forca = Math.max(0.02, Math.min(1, opc.forca == null ? 0.6 : opc.forca)), f0 = opc.f0 || 300, f1 = opc.f1 || 150, dur = opc.dur || 0.05, t = ctx.currentTime + (opc.atraso || 0);
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(forca * 0.9, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(destino); o.start(t); o.stop(t + dur + 0.02);
      // porta: um "baque" grave de ruído marrom junto (só quando bate com força)
      if (opc.baque && forca > 0.15) { const s = fonteRuido(ctx, 'marrom'), lp = ctx.createBiquadFilter(), g2 = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 180; g2.gain.setValueAtTime(forca * 1.2, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); s.connect(lp); lp.connect(g2); g2.connect(destino); s.start(t); s.stop(t + 0.2); }
      setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignora */ } }, (dur + 0.3 + (opc.atraso || 0)) * 1000);
      return dur;
    },
    /** Bip do POST: senoide pura de 800 Hz por exatamente 0,15 s. `vezes` > 1 = bips de erro (longos, 0,5 s, separados por 0,25 s). */
    bip(ctx, destino, opc = {}) {
      const f = opc.freq || 800, dur = opc.dur || 0.15, vol = opc.vol == null ? 0.25 : opc.vol, vezes = opc.vezes || 1, pausa = opc.pausa || 0.25;
      for (let i = 0; i < vezes; i++) {
        const t = ctx.currentTime + (opc.atraso || 0) + i * (dur + pausa), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setValueAtTime(vol, t + dur - 0.004); g.gain.linearRampToValueAtTime(0, t + dur);
        o.connect(g); g.connect(destino); o.start(t); o.stop(t + dur);
        setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignora */ } }, (t - ctx.currentTime + dur + 0.2) * 1000);
      }
      return vezes * (dur + pausa);
    },
    /** Sirene contínua: varre 600 ↔ 1200 Hz com LFO TRIANGULAR (linear no tempo). periodo = segundos de um ciclo completo. */
    sirene(ctx, destino, opc = {}) {
      const fMin = opc.fMin || 600, fMax = opc.fMax || 1200, T = opc.periodo || 1.6;
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), prof = ctx.createGain(), sat = ctx.createWaveShaper(), saida = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = (fMin + fMax) / 2; lfo.type = 'triangle'; lfo.frequency.value = 1 / T; prof.gain.value = (fMax - fMin) / 2;
      const curva = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curva[i] = Math.tanh(2.2 * x); } sat.curve = curva;   // corneta: leve saturação
      lfo.connect(prof); prof.connect(o.frequency); o.connect(sat); sat.connect(saida);
      return handle(ctx, destino, saida, [o, lfo], [prof, sat], opc.vol == null ? 0.18 : opc.vol);
    },
    /** Ventoinha / cooler: zumbido das pás + ruído de ar. setCarga(0..1): processador sob estresse = mais rpm (pitch e volume sobem). */
    ventoinha(ctx, destino, opc = {}) {
      const pas = opc.pas || 7, rpm = (c) => 900 + 1700 * c, s = fonteRuido(ctx, 'rosa'), bp = ctx.createBiquadFilter(), o = ctx.createOscillator(), go = ctx.createGain(), saida = ctx.createGain();
      bp.type = 'bandpass'; bp.Q.value = 0.7; o.type = 'triangle'; go.gain.value = 0.08;
      const aplicar = (c, rapido) => { const t = ctx.currentTime, k = rapido ? 0.01 : 0.6; bp.frequency.setTargetAtTime(200 + 600 * c, t, k); o.frequency.setTargetAtTime(rpm(c) / 60 * pas, t, k); s.playbackRate.setTargetAtTime(0.85 + 0.35 * c, t, k); };
      aplicar(opc.carga == null ? 0.3 : opc.carga, true);
      s.connect(bp); bp.connect(saida); o.connect(go); go.connect(saida);
      const h = handle(ctx, destino, saida, [s, o], [bp, go], opc.vol == null ? 0.35 : opc.vol);
      h.setCarga = (c) => { if (!h.parado) aplicar(Math.max(0, Math.min(1, c)), false); };
      return h;
    },
    /** [222ª] Chuva em 3 camadas, sem repetição perceptível (pedido: "O som da chuva tem que ter uma transição mais suave, pois está dando para
     *  perceber quando reinicia"): (1) chiado — ruído branco de 7,3 s em passa-alta 900 Hz + passa-baixa ~6,5 kHz; (2) corpo — ruído rosa de 11,9 s
     *  em passa-baixa 1,1 kHz (o "rumor" grave); (3) gotas — senoides curtas (8–20 ms) com a altura caindo, em instantes sorteados (processo de
     *  Poisson), pan aleatório. Em vez de LFO periódico, a intensidade e o brilho "respiram" por passeio aleatório lento. Laços de durações
     *  diferentes e emendas por crossfade → o ouvido não acha o ponto em que o laço recomeça. h.setIntensidade(0..1) muda a densidade das gotas. */
    chuva(ctx, destino, opc = {}) {
      const s1 = fonteRuido(ctx, 'branco', 7.3), s2 = fonteRuido(ctx, 'rosa', 11.9), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), lp2 = ctx.createBiquadFilter(),
        g1 = ctx.createGain(), g2 = ctx.createGain(), gGotas = ctx.createGain(), saida = ctx.createGain();
      hp.type = 'highpass'; hp.frequency.value = 900; lp.type = 'lowpass'; lp.frequency.value = 6500; lp2.type = 'lowpass'; lp2.frequency.value = 1100;
      g1.gain.value = 0.55; g2.gain.value = 0.5; gGotas.gain.value = 0.6;
      s1.connect(hp); hp.connect(lp); lp.connect(g1); g1.connect(saida); s2.connect(lp2); lp2.connect(g2); g2.connect(saida); gGotas.connect(saida);
      const h = handle(ctx, destino, saida, [s1, s2], [hp, lp, lp2, g1, g2, gGotas], opc.vol == null ? 0.3 : opc.vol);
      let intens = opc.intensidade == null ? 0.6 : opc.intensidade, prox = ctx.currentTime + 0.1, rw = 0;
      const gota = (t) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), dur = 0.008 + Math.random() * 0.012, f0 = 1600 + Math.random() * 3200, pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (0.55 + Math.random() * 0.2), t + dur);
        const a = 0.02 + Math.random() * Math.random() * 0.12;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; g.connect(pan); pan.connect(gGotas); } else g.connect(gGotas);
        o.start(t); o.stop(t + dur + 0.01); o.onended = () => { try { o.disconnect(); g.disconnect(); if (pan) pan.disconnect(); } catch (e) { /* ignora */ } };
      };
      const tick = setInterval(() => {
        if (h.parado) { clearInterval(tick); return; }
        const ag = ctx.currentTime, ate = ag + 0.25, taxa = 6 + intens * 40;   /* gotas por segundo */
        if (prox < ag) prox = ag + 0.01;
        while (prox < ate) { gota(prox); prox += -Math.log(1 - Math.random()) / taxa; }   /* intervalos exponenciais (Poisson) */
        rw = Math.max(-1, Math.min(1, rw + (Math.random() * 2 - 1) * 0.12));   /* passeio aleatório: respiração sem período */
        lp.frequency.setTargetAtTime(6200 + rw * 900, ag, 1.2); g1.gain.setTargetAtTime(0.5 + rw * 0.08, ag, 1.5); g2.gain.setTargetAtTime(0.45 - rw * 0.06, ag, 2);
      }, 120);
      const parar0 = h.parar; h.parar = () => { clearInterval(tick); parar0(); };
      h.setIntensidade = (v) => { intens = Math.max(0, Math.min(1, +v || 0)); };
      return h;
    },
    /** Vento: ruído marrom em passa-baixa com rajadas (LFO lento no filtro e no volume). setForca(0..1). */
    vento(ctx, destino, opc = {}) {
      const s = fonteRuido(ctx, 'marrom'), lp = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lfoF = ctx.createGain(), lfo2 = ctx.createOscillator(), trem = ctx.createGain(), lfoA = ctx.createGain(), saida = ctx.createGain();
      lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.value = 380; lfo.frequency.value = 0.09; lfoF.gain.value = 220; lfo2.frequency.value = 0.23; lfoA.gain.value = 0.35; trem.gain.value = 0.65;
      lfo.connect(lfoF); lfoF.connect(lp.frequency); lfo2.connect(lfoA); lfoA.connect(trem.gain); s.connect(lp); lp.connect(trem); trem.connect(saida);
      const h = handle(ctx, destino, saida, [s, lfo, lfo2], [lp, lfoF, lfoA, trem], opc.vol == null ? 0.3 : opc.vol);
      h.setForca = (f) => { if (!h.parado) lp.frequency.setTargetAtTime(260 + 900 * Math.max(0, Math.min(1, f)), ctx.currentTime, 1.5); };
      return h;
    },
    /** Zumbido de mosquitos: agudo e oscilante (vibrato + batimento entre dois osciladores). */
    zumbido(ctx, destino, opc = {}) {
      const a = ctx.createOscillator(), b = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain(), bp = ctx.createBiquadFilter(), trem = ctx.createOscillator(), tg = ctx.createGain(), am = ctx.createGain(), saida = ctx.createGain();
      a.type = 'sawtooth'; b.type = 'sawtooth'; a.frequency.value = 560; b.frequency.value = 593; vib.frequency.value = 7; vg.gain.value = 30; bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = 3;
      trem.frequency.value = 0.7; tg.gain.value = 0.35; am.gain.value = 0.65;
      vib.connect(vg); vg.connect(a.frequency); vg.connect(b.frequency); a.connect(bp); b.connect(bp); bp.connect(am); trem.connect(tg); tg.connect(am.gain); am.connect(saida);
      return handle(ctx, destino, saida, [a, b, vib, trem], [vg, bp, tg, am], opc.vol == null ? 0.05 : opc.vol);
    },
    /** Máquina (chiller, torre, switch de rack): ronco de motor (60/120 Hz) + ruído de ar grave. `tipo`: 'chiller' | 'switch'. */
    maquina(ctx, destino, opc = {}) {
      const sw = opc.tipo === 'switch', s = fonteRuido(ctx, sw ? 'rosa' : 'marrom'), f = ctx.createBiquadFilter(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), go = ctx.createGain(), saida = ctx.createGain();
      f.type = sw ? 'bandpass' : 'lowpass'; f.frequency.value = sw ? 2200 : 420; f.Q.value = sw ? 0.6 : 1; o.type = 'sawtooth'; o.frequency.value = sw ? 240 : 60; o2.type = 'sine'; o2.frequency.value = sw ? 480 : 120; go.gain.value = sw ? 0.02 : 0.12;
      s.connect(f); f.connect(saida); o.connect(go); o2.connect(go); go.connect(saida);
      return handle(ctx, destino, saida, [s, o, o2], [f, go], opc.vol == null ? (sw ? 0.12 : 0.45) : opc.vol);
    },
    /** Voz curta dos personagens: 'ovelha' = "bé-é" expressivo (serra com vibrato rápido e formante); 'urso' = "hm" grave e sóbrio. humor 0..1. */
    voz(ctx, destino, perfil, opc = {}) {
      const t = ctx.currentTime + (opc.atraso || 0), humor = opc.humor == null ? 0.6 : opc.humor, out = ctx.createGain(); out.gain.value = opc.vol == null ? 0.35 : opc.vol; out.connect(destino);
      if (perfil === 'ovelha') {
        const n = opc.silabas || (humor > 0.7 ? 3 : 2);
        for (let i = 0; i < n; i++) {
          const t0 = t + i * 0.2, o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), f = 380 + humor * 160 + (i === n - 1 ? 40 : 0);
          o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f * 0.92, t0 + 0.18); v.frequency.value = 11; vg.gain.value = 22; bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 2.2;
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.9, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
          v.connect(vg); vg.connect(o.frequency); o.connect(bp); bp.connect(g); g.connect(out); o.start(t0); v.start(t0); o.stop(t0 + 0.2); v.stop(t0 + 0.2);
        }
      } else {
        [[150, 0.22], [120, 0.3]].slice(0, humor > 0.5 ? 2 : 1).forEach(([f, d], i) => {
          const t0 = t + i * 0.26, o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
          o.type = 'triangle'; o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f * 0.9, t0 + d); lp.type = 'lowpass'; lp.frequency.value = 700;
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.8, t0 + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
          o.connect(lp); lp.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + 0.02);
        });
      }
      setTimeout(() => { try { out.disconnect(); } catch (e) { /* ignora */ } }, (t - ctx.currentTime + 1.2) * 1000);
    },
    /** Trovão: ruído marrom grave com ataque rápido e cauda longa (antes ficava em EnvironmentTimeSystem). */
    trovao(ctx, destino, opc = {}) {
      const dur = 2.6, s = fonteRuido(ctx, 'marrom'), lp = ctx.createBiquadFilter(), g = ctx.createGain(), t0 = ctx.currentTime + (opc.atraso == null ? 0.8 : opc.atraso);
      lp.type = 'lowpass'; lp.frequency.value = 220; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(opc.vol || 0.9, t0 + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(lp); lp.connect(g); g.connect(destino); s.start(t0); s.stop(t0 + dur);
      setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignora */ } }, (t0 - ctx.currentTime + dur + 0.3) * 1000);
    },
  };
  window.AudioSynthesizer = AudioSynthesizer;
})();
