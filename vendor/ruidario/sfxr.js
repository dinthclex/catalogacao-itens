/* ruidario/sfxr.js — [222ª] Gerador de efeitos sonoros no estilo sfxr / Bfxr (window.Sfxr).
 *
 * Pedido: "Faça um sintetizador semelhante ao Bfxr (https://www.bfxr.net/) para que se possa gerar sons também."
 * Implementação própria do algoritmo clássico do sfxr (DrPetter, 2007) — o mesmo que o Bfxr e o jsfxr estendem — mais as extensões do Bfxr:
 * mais formas de onda (triângulo, "breaker", tangente, assobio, ruído rosa, ruído de bits), harmônicos, compressão e "bit crush".
 * Nada de arquivo de áudio: cada som é um conjunto de ~30 números (0..1 ou −1..1) e o gerador calcula as amostras na hora.
 *
 * COMO O SOM É CALCULADO (por amostra, a 44 100 Hz, com 8× de superamostragem para não "serrilhar"):
 *   1. Período da onda (em amostras): fperiod = 100 / (base² + 0,001). A cada amostra o período é multiplicado por fslide = 1 − rampa³·0,01
 *      (deslize de frequência) e fslide += fdslide = −aceleração³·0,000001 (o deslize acelera). Período acima de 100/(limite² + 0,001) → para.
 *   2. Vibrato: período × (1 + sen(fase)·força·0,5), fase += velocidade²·0,01.
 *   3. Arpejo: depois de (1 − velArp)²·20000 + 32 amostras o período é multiplicado por (1 − mod²·0,9) (sobe) ou (1 + mod²·10) (desce).
 *   4. Onda: quadrada (ciclo de trabalho 0,5 − duty·0,5, que desliza), serra, senoide, ruído (32 valores sorteados por ciclo) e as do Bfxr.
 *   5. Filtro passa-baixa ressonante (w = corte³·0,1; amortecimento 5/(1 + res²·20)·(0,01 + w)) e passa-alta (corte²·0,1), ambos com rampa.
 *   6. "Phaser"/flanger: soma a amostra com ela mesma atrasada de deslocamento²·1020 amostras (até 1023), atraso que também desliza.
 *   7. Envelope: ataque (linear 0→1), sustentação (1 + (1 − t)·2·punch: o "soco" no início) e decaimento (linear 1→0); durações = valor²·100000.
 *   8. Repetição: depois de (1 − repetir)²·20000 + 32 amostras os parâmetros de frequência voltam ao início (o envelope não).
 *   9. Bfxr: harmônicos (soma das oitavas com queda), compressão (|s|^c), bit crush (segura a amostra e reduz os bits), volume e limitador suave.
 * Presets como no sfxr: moeda, laser, explosão, power-up, dano, pulo, bip e aleatório, mais mutação. Exporta WAV (PCM 16 bits).
 * JavaScript global, sem dependências; serve no app (Ruidário, scripts, AudioKit) e na página à parte ruidario/index.html.
 */
(function (raiz) {
  'use strict';
  const ONDAS = [
    { id: 'quadrada', rot: 'Quadrada' }, { id: 'serra', rot: 'Serra' }, { id: 'senoide', rot: 'Senoide' }, { id: 'ruido', rot: 'Ruído' },
    { id: 'triangulo', rot: 'Triângulo' }, { id: 'breaker', rot: 'Breaker' }, { id: 'tangente', rot: 'Tangente' }, { id: 'assobio', rot: 'Assobio' },
    { id: 'rosa', rot: 'Ruído rosa' }, { id: 'bits', rot: 'Ruído de bits' },
  ];
  /** Parâmetros: chave → [rótulo, mín, máx, padrão, grupo, dica]. */
  const PARAMS = {
    attack: ['Ataque', 0, 1, 0, 'Envelope', 'Tempo para o volume subir do zero ao máximo.'],
    sustain: ['Sustentação', 0, 1, 0.3, 'Envelope', 'Tempo que o som fica no volume máximo.'],
    punch: ['Soco', 0, 1, 0, 'Envelope', 'Reforço de volume no começo da sustentação (dá "pancada").'],
    decay: ['Decaimento', 0, 1, 0.4, 'Envelope', 'Tempo para o volume cair até o zero.'],
    freq: ['Frequência inicial', 0, 1, 0.3, 'Frequência', 'Altura do som no começo.'],
    freqLimite: ['Frequência mínima', 0, 1, 0, 'Frequência', 'Se a frequência cair abaixo disto, o som termina.'],
    rampa: ['Deslize', -1, 1, 0, 'Frequência', 'Sobe (+) ou desce (−) a frequência ao longo do som.'],
    rampaDelta: ['Aceleração do deslize', -1, 1, 0, 'Frequência', 'O deslize fica mais rápido (+) ou mais lento (−) com o tempo.'],
    vibForca: ['Vibrato (força)', 0, 1, 0, 'Vibrato', 'Quanto a altura oscila.'],
    vibVel: ['Vibrato (velocidade)', 0, 1, 0, 'Vibrato', 'Rapidez da oscilação.'],
    arpMod: ['Arpejo (salto)', -1, 1, 0, 'Arpejo', 'Salto de altura no meio do som (+ sobe, − desce) — o "plim" da moeda.'],
    arpVel: ['Arpejo (quando)', 0, 1, 0, 'Arpejo', 'Quanto tempo até o salto.'],
    duty: ['Ciclo da quadrada', 0, 1, 0, 'Onda', 'Largura do pulso da onda quadrada (timbre "fino" × "cheio").'],
    dutyRampa: ['Deslize do ciclo', -1, 1, 0, 'Onda', 'O ciclo muda ao longo do som.'],
    repetir: ['Repetição', 0, 1, 0, 'Repetição', 'Reinicia a frequência periodicamente (sirenes, alarmes, metralhadora).'],
    phaser: ['Flanger (atraso)', -1, 1, 0, 'Flanger', 'Soma o som com uma cópia atrasada (efeito "jato").'],
    phaserRampa: ['Flanger (deslize)', -1, 1, 0, 'Flanger', 'O atraso muda ao longo do som.'],
    lpf: ['Passa-baixa (corte)', 0, 1, 1, 'Filtros', 'Corta os agudos acima do valor (1 = sem filtro).'],
    lpfRampa: ['Passa-baixa (deslize)', -1, 1, 0, 'Filtros', 'O corte abre (+) ou fecha (−) com o tempo.'],
    lpfRes: ['Passa-baixa (ressonância)', 0, 1, 0, 'Filtros', 'Realça a frequência do corte (som "molhado").'],
    hpf: ['Passa-alta (corte)', 0, 1, 0, 'Filtros', 'Corta os graves abaixo do valor.'],
    hpfRampa: ['Passa-alta (deslize)', -1, 1, 0, 'Filtros', 'O corte sobe (+) ou desce (−) com o tempo.'],
    harmonicos: ['Harmônicos', 0, 1, 0, 'Bfxr', 'Soma oitavas acima (som mais rico).'],
    harmQueda: ['Queda dos harmônicos', 0, 1, 0.5, 'Bfxr', 'Quanto cada harmônico é mais fraco que o anterior.'],
    compressao: ['Compressão', 0, 1, 0.3, 'Bfxr', 'Aproxima partes fracas e fortes (som mais "alto").'],
    bitcrush: ['Bit crush (taxa)', 0, 1, 0, 'Bfxr', 'Reduz a taxa de amostragem (som de console antigo).'],
    bitcrushRampa: ['Bit crush (deslize)', -1, 1, 0, 'Bfxr', 'A redução muda com o tempo.'],
    volume: ['Volume', 0, 1, 0.5, 'Saída', 'Volume final do efeito.'],
  };
  const CHAVES = Object.keys(PARAMS);
  const SR = 44100;

  function padrao() { const p = { onda: 'quadrada' }; CHAVES.forEach((k) => { p[k] = PARAMS[k][3]; }); return p; }
  function limitar(p) {
    const q = Object.assign(padrao(), p || {});
    if (!ONDAS.some((o) => o.id === q.onda)) q.onda = 'quadrada';
    CHAVES.forEach((k) => { const d = PARAMS[k]; let v = +q[k]; if (!Number.isFinite(v)) v = d[3]; q[k] = Math.max(d[1], Math.min(d[2], v)); });
    return q;
  }

  /** Gerador pseudoaleatório com semente (mesmo som a cada render do mesmo conjunto de números + semente). */
  function rng(semente) { let s = (semente >>> 0) || 0x9e3779b9; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  /** Calcula as amostras (Float32Array, −1..1). opc: { taxa=44100, maxSeg=6 }. */
  function gerar(params, opc) {
    const p = limitar(params), o = opc || {}, taxa = o.taxa || SR, maxN = Math.floor((o.maxSeg || 6) * taxa), rnd = rng(p.semente || 12345), escalaT = taxa / SR;
    const ondaI = ONDAS.findIndex((x) => x.id === p.onda);
    let fperiod, period, fmaxperiod, fslide, fdslide, squareDuty, squareSlide, arpMod, arpTime, arpLimit;
    let fltp = 0, fltdp = 0, fltw, fltwD, fltdmp, fltphp = 0, flthp, flthpD, vibPhase = 0, vibSpeed, vibAmp, envVol = 0, envStage = 0, envTime = 0;
    const envLen = [0, 0, 0];
    let fphase, fdphase, iphase, ipp = 0, repTime = 0, repLimit, phase = 0;
    const phaserBuf = new Float32Array(1024), noiseBuf = new Float32Array(32);
    let rosaB = [0, 0, 0, 0, 0, 0, 0], bitsReg = 0x7fff;
    const preencherRuido = () => { for (let i = 0; i < 32; i++) noiseBuf[i] = rnd() * 2 - 1; };
    function reiniciar(repeticao) {
      fperiod = 100 / (p.freq * p.freq + 0.001); period = Math.floor(fperiod);
      fmaxperiod = 100 / (p.freqLimite * p.freqLimite + 0.001);
      fslide = 1 - Math.pow(p.rampa, 3) * 0.01; fdslide = -Math.pow(p.rampaDelta, 3) * 0.000001;
      squareDuty = 0.5 - p.duty * 0.5; squareSlide = -p.dutyRampa * 0.00005;
      arpMod = p.arpMod >= 0 ? 1 - p.arpMod * p.arpMod * 0.9 : 1 + p.arpMod * p.arpMod * 10;
      arpTime = 0; arpLimit = Math.floor(Math.pow(1 - p.arpVel, 2) * 20000 + 32); if (p.arpVel === 1 || p.arpMod === 0) arpLimit = 0;
      if (repeticao) return;
      fltp = 0; fltdp = 0; fltw = Math.pow(p.lpf, 3) * 0.1; fltwD = 1 + p.lpfRampa * 0.0001;
      fltdmp = 5 / (1 + p.lpfRes * p.lpfRes * 20) * (0.01 + fltw); if (fltdmp > 0.8) fltdmp = 0.8;
      fltphp = 0; flthp = p.hpf * p.hpf * 0.1; flthpD = 1 + p.hpfRampa * 0.0003;
      vibPhase = 0; vibSpeed = p.vibVel * p.vibVel * 0.01; vibAmp = p.vibForca * 0.5;
      envVol = 0; envStage = 0; envTime = 0;
      envLen[0] = Math.max(1, p.attack * p.attack * 100000); envLen[1] = Math.max(1, p.sustain * p.sustain * 100000); envLen[2] = Math.max(1, p.decay * p.decay * 100000);
      fphase = p.phaser * p.phaser * 1020 * Math.sign(p.phaser); fdphase = p.phaserRampa * p.phaserRampa * Math.sign(p.phaserRampa);
      iphase = Math.abs(Math.floor(fphase)); ipp = 0; phaserBuf.fill(0); preencherRuido();
      repTime = 0; repLimit = Math.floor(Math.pow(1 - p.repetir, 2) * 20000 + 32); if (p.repetir === 0) repLimit = 0;
    }
    reiniciar(false);
    const nHarm = Math.round(p.harmonicos * 6), quedaH = 1 - p.harmQueda * 0.9;
    let crushFase = 0, crushAmostra = 0, crushVel = 1 - p.bitcrush * 0.97, crushD = -p.bitcrushRampa * 0.000002;
    const comp = 1 - p.compressao * 0.7;   // expoente: 1 = sem compressão
    const amostraOnda = (fp, ph, per) => {
      switch (ondaI) {
        case 0: return fp < squareDuty ? 0.5 : -0.5;
        case 1: return 1 - fp * 2;
        case 2: return Math.sin(fp * 2 * Math.PI);
        case 3: return noiseBuf[Math.floor(ph * 32 / per) % 32];
        case 4: return Math.abs(1 - fp * 2) * 2 - 1;                                   /* triângulo */
        case 5: { const x = fp + 0.5 - Math.floor(fp + 0.5); return Math.abs(1 - x * x * 2) - 1; }   /* breaker (Bfxr) */
        case 6: return Math.max(-1, Math.min(1, Math.tan(Math.PI * fp) * 0.3));          /* tangente */
        case 7: return 0.75 * Math.sin(fp * 2 * Math.PI) + 0.25 * Math.sin(fp * 40 * Math.PI);   /* assobio (fundamental + 20º harmônico) */
        case 8: { const w = noiseBuf[Math.floor(ph * 32 / per) % 32]; rosaB[0] = 0.99886 * rosaB[0] + w * 0.0555179; rosaB[1] = 0.99332 * rosaB[1] + w * 0.0750759; rosaB[2] = 0.969 * rosaB[2] + w * 0.153852; rosaB[3] = 0.8665 * rosaB[3] + w * 0.3104856; rosaB[4] = 0.55 * rosaB[4] + w * 0.5329522; rosaB[5] = -0.7616 * rosaB[5] - w * 0.016898; const r = (rosaB[0] + rosaB[1] + rosaB[2] + rosaB[3] + rosaB[4] + rosaB[5] + rosaB[6] + w * 0.5362) * 0.11; rosaB[6] = w * 0.115926; return r * 3; }
        case 9: return (bitsReg & 1) ? 0.5 : -0.5;                                        /* ruído de bits (registrador LFSR, como o NES) */
        default: return 0;
      }
    };
    const saida = new Float32Array(maxN); let n = 0, tocando = true;
    const passosAmostra = escalaT;   // amostras do sfxr por amostra de saída (taxas diferentes de 44,1 kHz)
    let acc = 0;
    while (tocando && n < maxN) {
      acc += 1 / passosAmostra;
      let soma = 0, k = 0;
      while (acc >= 1 && tocando) {
        acc -= 1; k++;
        repTime++; if (repLimit !== 0 && repTime >= repLimit) { repTime = 0; reiniciar(true); }
        arpTime++; if (arpLimit !== 0 && arpTime >= arpLimit) { arpLimit = 0; fperiod *= arpMod; }
        fslide += fdslide; fperiod *= fslide;
        if (fperiod > fmaxperiod) { fperiod = fmaxperiod; if (p.freqLimite > 0) { tocando = false; break; } }
        let rfperiod = fperiod; if (vibAmp > 0) { vibPhase += vibSpeed; rfperiod = fperiod * (1 + Math.sin(vibPhase) * vibAmp); }
        period = Math.floor(rfperiod); if (period < 8) period = 8;
        squareDuty += squareSlide; if (squareDuty < 0) squareDuty = 0; if (squareDuty > 0.5) squareDuty = 0.5;
        envTime++; if (envTime > envLen[envStage]) { envTime = 0; envStage++; if (envStage === 3) { tocando = false; break; } }
        if (envStage === 0) envVol = envTime / envLen[0];
        else if (envStage === 1) envVol = 1 + Math.pow(1 - envTime / envLen[1], 1) * 2 * p.punch;
        else envVol = 1 - envTime / envLen[2];
        fphase += fdphase; iphase = Math.abs(Math.floor(fphase)); if (iphase > 1023) iphase = 1023;
        if (flthpD !== 0) { flthp *= flthpD; if (flthp < 0.00001) flthp = 0.00001; if (flthp > 0.1) flthp = 0.1; }
        let ss = 0;
        for (let si = 0; si < 8; si++) {
          phase++;
          if (phase >= period) { phase %= period; if (ondaI === 3 || ondaI === 8) preencherRuido(); if (ondaI === 9) { const bit = ((bitsReg >> 0) ^ (bitsReg >> 1)) & 1; bitsReg = (bitsReg >> 1) | (bit << 14); } }
          const fp = phase / period;
          let s = amostraOnda(fp, phase, period);
          if (nHarm > 0 && ondaI !== 3 && ondaI !== 8 && ondaI !== 9) { let a = 1, tot = 1; for (let h = 1; h <= nHarm; h++) { a *= quedaH; const fh = (fp * (h + 1)) % 1; s += amostraOnda(fh, phase, period) * a; tot += a; } s /= tot; }
          const pp = fltp; fltw *= fltwD; if (fltw < 0) fltw = 0; if (fltw > 0.1) fltw = 0.1;
          if (p.lpf !== 1) { fltdp += (s - fltp) * fltw; fltdp -= fltdp * fltdmp; } else { fltp = s; fltdp = 0; }
          fltp += fltdp;
          fltphp += fltp - pp; fltphp -= fltphp * flthp; s = fltphp;
          phaserBuf[ipp & 1023] = s; s += phaserBuf[(ipp - iphase + 1024) & 1023]; ipp = (ipp + 1) & 1023;
          ss += s * envVol;
        }
        soma += ss / 8;
      }
      if (k === 0) { saida[n++] = saida[n - 2] || 0; continue; }
      let v = soma / k;
      /* Bfxr: compressão e bit crush */
      if (comp !== 1) v = Math.sign(v) * Math.pow(Math.abs(v), comp);
      crushVel += crushD; if (crushVel < 0.02) crushVel = 0.02; if (crushVel > 1) crushVel = 1;
      crushFase += crushVel; if (crushFase >= 1) { crushFase -= 1; crushAmostra = v; } if (p.bitcrush > 0) { const bitsQ = 2 + Math.round((1 - p.bitcrush) * 14), q = Math.pow(2, bitsQ - 1); v = Math.round(crushAmostra * q) / q; }
      v *= p.volume * 1.2;
      v = Math.tanh(v);   /* limitador suave: nunca passa de ±1 (sem estalo de saturação) */
      saida[n++] = v;
    }
    /* rampa curtinha no fim (3 ms) para não estalar quando o som é cortado pelo limite de duração */
    const r = Math.min(n, Math.floor(taxa * 0.003)); for (let i = 0; i < r; i++) saida[n - 1 - i] *= i / r;
    return saida.subarray(0, Math.max(1, n));
  }

  // ─────────────────────────── presets (receitas do sfxr) ───────────────────────────
  function presetDe(tipo, semente) {
    const R = rng(semente == null ? (Math.random() * 4294967296) >>> 0 : semente), frnd = (x) => R() * x, rnd = (n) => Math.floor(R() * (n + 1));
    const p = padrao(); p.semente = (R() * 4294967296) >>> 0;
    switch (tipo) {
      case 'moeda':
        p.freq = 0.4 + frnd(0.5); p.attack = 0; p.sustain = frnd(0.1); p.decay = 0.1 + frnd(0.4); p.punch = 0.3 + frnd(0.3);
        if (rnd(1)) { p.arpVel = 0.5 + frnd(0.2); p.arpMod = 0.2 + frnd(0.4); }
        break;
      case 'laser':
        p.onda = ['quadrada', 'serra', 'senoide'][rnd(2)]; if (p.onda === 'senoide' && rnd(1)) p.onda = ['quadrada', 'serra'][rnd(1)];
        p.freq = 0.5 + frnd(0.5); p.freqLimite = Math.max(0.2, p.freq - 0.2 - frnd(0.6)); p.rampa = -0.15 - frnd(0.2);
        if (rnd(2) === 0) { p.freq = 0.3 + frnd(0.6); p.freqLimite = frnd(0.1); p.rampa = -0.35 - frnd(0.3); }
        if (rnd(1)) { p.duty = frnd(0.5); p.dutyRampa = frnd(0.2); } else { p.duty = 0.4 + frnd(0.5); p.dutyRampa = -frnd(0.7); }
        p.attack = 0; p.sustain = 0.1 + frnd(0.2); p.decay = frnd(0.4); if (rnd(1)) p.punch = frnd(0.3);
        if (rnd(2) === 0) { p.phaser = frnd(0.2); p.phaserRampa = -frnd(0.2); }
        if (rnd(1)) p.hpf = frnd(0.3);
        break;
      case 'explosao':
        p.onda = 'ruido';
        if (rnd(1)) { p.freq = 0.1 + frnd(0.4); p.rampa = -0.1 + frnd(0.4); } else { p.freq = 0.2 + frnd(0.7); p.rampa = -0.2 - frnd(0.2); }
        p.freq *= p.freq; if (rnd(4) === 0) p.rampa = 0; if (rnd(2) === 0) p.repetir = 0.3 + frnd(0.5);
        p.attack = 0; p.sustain = 0.1 + frnd(0.3); p.decay = frnd(0.5);
        if (rnd(1) === 0) { p.phaser = -0.3 + frnd(0.9); p.phaserRampa = -frnd(0.3); }
        p.punch = 0.2 + frnd(0.6); if (rnd(1)) { p.vibForca = frnd(0.7); p.vibVel = frnd(0.6); }
        if (rnd(2) === 0) { p.arpVel = 0.6 + frnd(0.3); p.arpMod = 0.8 - frnd(1.6); }
        p.compressao = 0.5;
        break;
      case 'powerup':
        if (rnd(1)) p.onda = 'serra'; else p.duty = frnd(0.6);
        if (rnd(1)) { p.freq = 0.2 + frnd(0.3); p.rampa = 0.1 + frnd(0.4); p.repetir = 0.4 + frnd(0.4); } else { p.freq = 0.2 + frnd(0.3); p.rampa = 0.05 + frnd(0.2); if (rnd(1)) { p.vibForca = frnd(0.7); p.vibVel = frnd(0.6); } }
        p.attack = 0; p.sustain = frnd(0.4); p.decay = 0.1 + frnd(0.4);
        break;
      case 'dano':
        p.onda = ['quadrada', 'serra', 'ruido'][rnd(2)]; if (p.onda === 'quadrada') p.duty = frnd(0.6);
        p.freq = 0.2 + frnd(0.6); p.rampa = -0.3 - frnd(0.4); p.attack = 0; p.sustain = frnd(0.1); p.decay = 0.1 + frnd(0.2);
        if (rnd(1)) p.hpf = frnd(0.3);
        break;
      case 'pulo':
        p.onda = 'quadrada'; p.duty = frnd(0.6); p.freq = 0.3 + frnd(0.3); p.rampa = 0.1 + frnd(0.2);
        p.attack = 0; p.sustain = 0.1 + frnd(0.3); p.decay = 0.1 + frnd(0.2);
        if (rnd(1)) p.hpf = frnd(0.3); if (rnd(1)) p.lpf = 1 - frnd(0.6);
        break;
      case 'bip':
        p.onda = ['quadrada', 'serra'][rnd(1)]; if (p.onda === 'quadrada') p.duty = frnd(0.6);
        p.freq = 0.2 + frnd(0.4); p.attack = 0; p.sustain = 0.1 + frnd(0.1); p.decay = frnd(0.2); p.hpf = 0.1;
        break;
      case 'clique':   /* extra: clique de interface curtíssimo */
        p.onda = ['quadrada', 'ruido', 'triangulo'][rnd(2)]; p.freq = 0.45 + frnd(0.35); p.attack = 0; p.sustain = frnd(0.03); p.decay = 0.05 + frnd(0.08); p.hpf = 0.15 + frnd(0.2);
        break;
      case 'sino':     /* extra: sino/campainha (harmônicos + decaimento longo) */
        p.onda = ['senoide', 'triangulo'][rnd(1)]; p.freq = 0.45 + frnd(0.3); p.attack = 0; p.sustain = frnd(0.05); p.decay = 0.45 + frnd(0.35); p.punch = 0.4 + frnd(0.3);
        p.harmonicos = 0.4 + frnd(0.5); p.harmQueda = 0.3 + frnd(0.4); p.vibForca = frnd(0.08); p.vibVel = 0.5 + frnd(0.3);
        break;
      default: {   /* aleatório (receita do sfxr) */
        const s3 = (x) => x * x * x, s2 = (x) => x * x;
        p.onda = ONDAS[rnd(ONDAS.length - 1)].id;
        p.freq = s2(frnd(2) - 1); if (rnd(1)) p.freq = s3(frnd(2) - 1) + 0.5; p.freq = Math.max(0, Math.min(1, p.freq));
        p.rampa = Math.pow(frnd(2) - 1, 5); if (p.freq > 0.7 && p.rampa > 0.2) p.rampa = -p.rampa; if (p.freq < 0.2 && p.rampa < -0.05) p.rampa = -p.rampa;
        p.rampaDelta = s3(frnd(2) - 1); p.duty = Math.abs(frnd(2) - 1); p.dutyRampa = s3(frnd(2) - 1);
        p.vibForca = Math.abs(s3(frnd(2) - 1)); p.vibVel = Math.abs(frnd(2) - 1);
        p.attack = Math.abs(s3(frnd(2) - 1)); p.sustain = s2(frnd(2) - 1); p.decay = Math.abs(frnd(2) - 1); p.punch = s2(frnd(0.8));
        if (p.attack + p.sustain + p.decay < 0.2) { p.sustain += 0.2 + frnd(0.3); p.decay += 0.2 + frnd(0.3); }
        p.lpfRes = Math.abs(frnd(2) - 1); p.lpf = 1 - s3(frnd(1)); p.lpfRampa = s3(frnd(2) - 1); if (p.lpf < 0.1 && p.lpfRampa < -0.05) p.lpfRampa = -p.lpfRampa;
        p.hpf = Math.pow(frnd(1), 5); p.hpfRampa = Math.pow(frnd(2) - 1, 5);
        p.phaser = s3(frnd(2) - 1); p.phaserRampa = s3(frnd(2) - 1);
        p.repetir = Math.abs(frnd(2) - 1) * (rnd(2) === 0 ? 1 : 0); p.arpVel = Math.abs(frnd(2) - 1); p.arpMod = frnd(2) - 1;
      }
    }
    return limitar(p);
  }
  const PRESETS = [
    { id: 'moeda', rot: '🪙 Moeda', dica: 'Pegar item / moeda (sobe com um "plim").' }, { id: 'laser', rot: '🔫 Laser', dica: 'Tiro / disparo que desce.' },
    { id: 'explosao', rot: '💥 Explosão', dica: 'Ruído grave com soco.' }, { id: 'powerup', rot: '⭐ Power-up', dica: 'Subida brilhante, às vezes repetida.' },
    { id: 'dano', rot: '🤕 Dano', dica: 'Pancada curta que desce.' }, { id: 'pulo', rot: '🦘 Pulo', dica: 'Subida curta.' },
    { id: 'bip', rot: '🔘 Bip', dica: 'Bip de menu / seleção.' }, { id: 'clique', rot: '🖱️ Clique', dica: 'Clique de interface curtíssimo.' },
    { id: 'sino', rot: '🔔 Sino', dica: 'Campainha com harmônicos.' }, { id: 'aleatorio', rot: '🎲 Aleatório', dica: 'Qualquer coisa (receita aleatória do sfxr).' },
  ];

  /** Mutação: cada parâmetro muda ±5 % com 50 % de chance (como o botão "Mutate" do sfxr/Bfxr). */
  function mutar(params, forca) {
    const p = limitar(params), f = forca == null ? 0.05 : forca;
    CHAVES.forEach((k) => { if (k === 'volume') return; if (Math.random() < 0.5) p[k] += (Math.random() * 2 - 1) * f * (PARAMS[k][2] - PARAMS[k][1]); });
    p.semente = (Math.random() * 4294967296) >>> 0;
    return limitar(p);
  }

  // ─────────────────────────── exportação ───────────────────────────
  /** WAV PCM 16 bits mono → ArrayBuffer. */
  function wav(amostras, taxa) {
    const t = taxa || SR, n = amostras.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, t, true); v.setUint32(28, t * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const s = Math.max(-1, Math.min(1, amostras[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
    return buf;
  }
  /** AudioBuffer pronto para tocar no contexto (cache por conteúdo dos parâmetros). */
  const _cacheBuf = new WeakMap();
  function chave(p) { const q = limitar(p); return q.onda + '|' + (q.semente || 0) + '|' + CHAVES.map((k) => (+q[k]).toFixed(4)).join(','); }
  function buffer(ctx, params) {
    let c = _cacheBuf.get(ctx); if (!c) { c = new Map(); _cacheBuf.set(ctx, c); }
    const k = chave(params); if (c.has(k)) return c.get(k);
    const a = gerar(params, { taxa: ctx.sampleRate }), b = ctx.createBuffer(1, a.length, ctx.sampleRate); b.copyToChannel ? b.copyToChannel(a, 0) : b.getChannelData(0).set(a);
    if (c.size > 200) c.delete(c.keys().next().value);
    c.set(k, b); return b;
  }
  /** Texto curto para copiar/colar (JSON compacto com 3 casas). */
  function codigo(params) { const q = limitar(params), o = { o: q.onda, s: q.semente || 0 }; CHAVES.forEach((k) => { if (Math.abs(q[k] - PARAMS[k][3]) > 1e-4) o[k] = +(+q[k]).toFixed(3); }); return 'rdo1:' + JSON.stringify(o); }
  function deCodigo(txt) {
    const t = String(txt || '').trim(); if (!/^rdo1:/.test(t)) return null;
    try { const o = JSON.parse(t.slice(5)), p = padrao(); p.onda = o.o || 'quadrada'; p.semente = o.s || 0; CHAVES.forEach((k) => { if (o[k] != null) p[k] = o[k]; }); return limitar(p); } catch (e) { return null; }
  }
  function duracao(params) { return gerar(params, { taxa: 8000 }).length / 8000; }

  const API = { ONDAS, PARAMS, CHAVES, PRESETS, SR, padrao, limitar, gerar, presetDe, mutar, wav, buffer, codigo, deCodigo, duracao };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Sfxr = API;
})(typeof window !== 'undefined' ? window : globalThis);
