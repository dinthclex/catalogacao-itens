/* =====================================================================================================================
 * js/objetos/od-civico.js — [237ª rodada, 13/10/2026] KIT COMUM DOS EDIFÍCIOS CÍVICOS E RELIGIOSOS (window.ODCivico).
 *
 * Usado por od-escolas.js, od-torres-relogio.js, od-igrejas.js e od-cemiterios.js (pesquisa §50):
 *   • categoria "Cidade: escolas, igrejas, cemitérios e torres do relógio" na grade de Objetos;
 *   • síntese de som (Web Audio, sem arquivos): sino de bronze com os parciais reais (hum 0,5 · prime 1 · terça menor 1,2 · quinta 1,5 ·
 *     nominal 2 · …), campainha elétrica escolar (martelo a ~25 golpes/s), sirene escolar, sinal musical de 3 notas, órgão (registro de
 *     flautado com quintas), coro em uníssono (ison bizantino), murmúrio da assembleia, salva de tiros e toque de silêncio (corneta);
 *   • som posicionado pelo UnifiedAudioManager (cai com a distância, passa pelo barramento) — sem ele, um AudioContext próprio com o
 *     volume calculado pela distância da câmera;
 *   • voz (speechSynthesis pt-BR) com legenda na tela; escadas (degraus + rampa de colisão); placas de texto; pequenas multidões de robôs
 *     humanoides (Humanoide) que andam até pontos e voltam.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const C = {};
  C.TAU = Math.PI * 2;
  C.esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  C.toast = (m, tipo, dur) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: tipo || 'info', duration: dur || 2400 }); } catch (e) { /* ignora */ } };
  C.cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ── categoria ── */
  C.categoria = function () {
    const CT = window.ObjCategorias; if (!CT || !CT.CATEGORIAS || CT.CATEGORIAS.some((x) => x.id === 'civico')) return;
    const i = CT.CATEGORIAS.findIndex((x) => x.id === 'outros');
    CT.CATEGORIAS.splice(i < 0 ? CT.CATEGORIAS.length : i, 0, { id: 'civico', label: 'Cidade: escolas, igrejas, cemitérios e torres do relógio', cor: '#b45309', icone: '⛪' });
  };
  C.definirCategoria = (tipo) => { C.categoria(); const CT = window.ObjCategorias; if (CT && CT.definir) CT.definir(tipo, 'civico'); };

  /* ── tempo do cenário ── */
  C.hora = () => { const T = window.TimeManager; try { return T && T.horaExata ? T.horaExata() : (T && T.hora ? T.hora() : null); } catch (e) { return null; } };
  C.horaOuRelogio = () => { const h = C.hora(); if (h != null && isFinite(h)) return h; const d = new Date(); return d.getHours() + d.getMinutes() / 60 + (d.getSeconds() + d.getMilliseconds() / 1000) / 3600; };
  C.diaSemana = () => { const T = window.TimeManager; try { return T && T.diaDaSemana ? T.diaDaSemana() : new Date().getDay(); } catch (e) { return new Date().getDay(); } };
  C.hhmm = (h) => String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60 + 1e-6)).padStart(2, '0');

  /** [237ª] os edifícios cívicos são vistos de longe (mesma distância da cidade: neblina/corte até a distância configurada) */
  C.vistoDeLonge = (view) => { const eng = view && view._engine; if (eng && !eng._rdCidade && window.ODPredio && ODPredio.instalarDistanciaCidade) ODPredio.instalarDistanciaCidade(eng); };
  /* ── coordenadas locais ── */
  C.camLocal = function (R, cam) { R.g.updateWorldMatrix(true, false); const inv = (R._inv || (R._inv = new R.T.Matrix4())).copy(R.g.matrixWorld).invert(); return (R._v || (R._v = new R.T.Vector3())).set(cam.x, cam.y, cam.z).applyMatrix4(inv); };
  C.mundo = function (R, x, y, z) { R.g.updateWorldMatrix(true, false); return new R.T.Vector3(x, y, z).applyMatrix4(R.g.matrixWorld); };

  /* ── áudio ── */
  C.AM = () => window.UnifiedAudioManager || window.AudioManager;
  C.ctxProprio = () => { try { return C._ctx || (C._ctx = new (window.AudioContext || window.webkitAudioContext)()); } catch (e) { return null; } };
  /** Toca gerador(ctx, dest) → duração (s) na posição de mundo p. opc: { cat, ref, rolloff, vol } */
  C.tocarEm = function (p, gerador, opc) {
    opc = opc || {}; const A = C.AM();
    if (A && A.tocarEm && A.pronto && A.pronto()) { try { return A.tocarEm({ x: p.x, y: p.y, z: p.z }, gerador, { cat: opc.cat || 'efeitos', refDistance: opc.ref || 6, rolloff: opc.rolloff == null ? 0.9 : opc.rolloff, modelo: 'inverse', vol: opc.vol == null ? 1 : opc.vol }); } catch (e) { /* cai no próprio */ } }
    const ctx = C.ctxProprio(); if (!ctx) return null; try { if (ctx.state === 'suspended') ctx.resume(); } catch (e) { /* ignora */ }
    const V = window.View3D, cam = V && V._camera; let vol = opc.vol == null ? 1 : opc.vol;
    if (cam) { const d = Math.hypot(p.x - cam.x, (p.y || 0) - cam.y, p.z - cam.z), ref = opc.ref || 6; vol *= ref / (ref + (opc.rolloff == null ? 0.9 : opc.rolloff) * Math.max(0, d - ref)); }
    if (vol < 0.01) return null;
    const g = ctx.createGain(); g.gain.value = vol; g.connect(ctx.destination); let dur = 1; try { dur = gerador(ctx, g) || 1; } catch (e) { /* ignora */ }
    setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignora */ } }, (dur + 1) * 1000); return 'proprio';
  };
  /** Sino de bronze: parciais de um sino afinado (hum, prime, terça menor, quinta, nominal, terça maior superior, quarta, quinta superior, oitava dupla). */
  const PARCIAIS = [[0.5, 0.55, 1.0], [1, 0.9, 0.62], [1.19, 0.6, 0.45], [1.5, 0.35, 0.36], [2, 0.5, 0.3], [2.51, 0.22, 0.22], [2.66, 0.18, 0.2], [3.01, 0.16, 0.16], [4.07, 0.1, 0.12]];
  C.sino = function (ctx, dest, f, vel, sust) {
    const t = ctx.currentTime + 0.02, s = sust || 6, v = vel == null ? 0.8 : vel;
    PARCIAIS.forEach(([r, a, dk]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * r * (1 + (Math.random() - 0.5) * 0.002); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18 * a * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + s * dk * 1.6); o.connect(g); g.connect(dest); o.start(t); o.stop(t + s * dk * 1.6 + 0.1); });
    /* golpe do martelo (ruído curto) */
    const n = Math.floor(ctx.sampleRate * 0.03), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / 5));
    const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), gg = ctx.createGain(); src.buffer = b; hp.type = 'highpass'; hp.frequency.value = 1800; gg.gain.value = 0.12 * v; src.connect(hp); hp.connect(gg); gg.connect(dest); src.start(t);
    return s * 1.6;
  };
  /** Campainha elétrica escolar: badalo batendo a ~25 Hz numa campânula de ~2,1 kHz. */
  C.campainha = function (ctx, dest, seg) {
    const t = ctx.currentTime + 0.02, T = seg || 4, o = ctx.createOscillator(), o2 = ctx.createOscillator(), bp = ctx.createBiquadFilter(), am = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = 2100; o2.type = 'square'; o2.frequency.value = 2650; bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = 3;
    lfo.type = 'square'; lfo.frequency.value = 25; lg.gain.value = 0.5; am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
    o.connect(bp); o2.connect(bp); bp.connect(am); am.connect(g); g.connect(dest); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.03); g.gain.setValueAtTime(0.16, t + T); g.gain.linearRampToValueAtTime(0.0001, t + T + 0.25);
    [o, o2, lfo].forEach((x) => { x.start(t); x.stop(t + T + 0.3); }); return T + 0.3;
  };
  /** [363ª G] "Detalhe e torne-as funcionais com toque de sirene de verdade (som)." — antes era uma dente-de-serra com rampa LINEAR (soava como
   *  um sintetizador). Uma sirene de motor real é um ROTOR com furos girando diante de um ESTATOR com furos: o ar sai em pulsos, a altura do
   *  som = furos × rotação ÷ 60 e o motor tem INÉRCIA — acelera em exponencial (≈1 s), fica no máximo e, desligado, desacelera devagar (≈1,6 s,
   *  o "uivo" descendente). Síntese: (1) onda de pulsos com ciclo de trabalho 40 % (série de Fourier de um trem de pulsos — o som "rasgado" do
   *  ar cortado); (2) 2º anel do rotor com 12/10 dos furos (sirene de dois tons, intervalo de terça menor); (3) sopro de ar (ruído em
   *  passa-faixa que acompanha a rotação); (4) ressonância da corneta (filtro de pico ~1,1 kHz) e leve desbalanceamento do rotor (vibrato
   *  5,5 Hz, 0,4 %). O volume segue a rotação (sirene parada não soa). seg = tempo com o motor ligado. Devolve a duração total. */
  C.sirene = function (ctx, dest, seg, opc) {
    const o2 = opc || {}, t = ctx.currentTime + 0.02, T = seg || 5, fMax = o2.fMax || 980, tSob = 1.0, tDes = 1.6, tFim = t + T, dur = T + tDes * 3;
    const N = 24, re = new Float32Array(N), im = new Float32Array(N), duty = 0.4; for (let n = 1; n < N; n++) im[n] = Math.sin(n * Math.PI * duty) / n;
    const onda = ctx.createPeriodicWave(re, im), mk = (mult, vol) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.setPeriodicWave(onda); o.frequency.setValueAtTime(fMax * mult * 0.06, t); o.frequency.setTargetAtTime(fMax * mult, t, tSob); o.frequency.setTargetAtTime(fMax * mult * 0.05, tFim, tDes); g.gain.value = vol; o.connect(g); return { o, g }; };
    const A = mk(1, 0.55), B = mk(1.2, 0.33), vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.5; vg.gain.value = fMax * 0.004; vib.connect(vg); vg.connect(A.o.frequency); vg.connect(B.o.frequency);
    const n = Math.floor(ctx.sampleRate * 2), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ru = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gr = ctx.createGain(); ru.buffer = b; ru.loop = true; bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(fMax * 0.15, t); bp.frequency.setTargetAtTime(fMax * 2, t, tSob); bp.frequency.setTargetAtTime(fMax * 0.1, tFim, tDes); gr.gain.value = 0.25; ru.connect(bp); bp.connect(gr);
    const pico = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), env = ctx.createGain(); pico.type = 'peaking'; pico.frequency.value = 1100; pico.Q.value = 1.4; pico.gain.value = 6; lp.type = 'lowpass'; lp.frequency.value = 4500;
    [A.g, B.g, gr].forEach((x) => x.connect(pico)); pico.connect(lp); lp.connect(env); env.connect(dest);
    env.gain.setValueAtTime(0.0001, t); env.gain.setTargetAtTime(0.13, t, tSob * 0.8); env.gain.setTargetAtTime(0.0001, tFim, tDes * 0.8);
    [A.o, B.o, vib, ru].forEach((x) => { x.start(t); x.stop(t + dur); });
    setTimeout(() => { try { env.disconnect(); } catch (e) { /* ignora */ } }, (dur + 0.5) * 1000); return dur;
  };
  /** Sinal musical (3 notas descendentes, como nas escolas com "sinal eletrônico"). */
  C.sinalMusical = function (ctx, dest) { [[784, 0], [659, 0.55], [523, 1.1], [784, 2.0], [659, 2.55], [523, 3.1]].forEach(([f, dt]) => { const t = ctx.currentTime + 0.02 + dt, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 1.3); }); return 4.5; };
  /** Reverberação de sala (resposta ao impulso sintética, tempo tr em segundos). */
  C.reverb = function (ctx, dest, tr, mol) {
    const n = Math.floor(ctx.sampleRate * Math.min(9, tr)), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-6.9 * (i / ctx.sampleRate) / tr); }
    const ent = ctx.createGain(), seco = ctx.createGain(), cv = ctx.createConvolver(), g = ctx.createGain(); cv.buffer = b; seco.gain.value = 0.7; g.gain.value = mol == null ? 0.5 : mol;
    ent.connect(seco); seco.connect(dest); ent.connect(cv); cv.connect(g); g.connect(dest); return ent;
  };
  /** Ambiente contínuo de igreja: órgão (flautado 8' + 4' + quinta), coro em uníssono (ison) ou teclado suave; murmúrio opcional. Devolve { parar }. */
  C.ambienteIgreja = function (ctx, dest, estilo, tr) {
    const ent = C.reverb(ctx, dest, tr || 4, 0.6), mestre = ctx.createGain(); mestre.gain.value = 0; mestre.connect(ent); const t0 = ctx.currentTime; mestre.gain.linearRampToValueAtTime(1, t0 + 3);
    const vozes = [], ACORDES = estilo === 'coro' ? [[50], [50], [52], [50]] : estilo === 'teclado' ? [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]] : [[48, 55, 60, 64, 67], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62]];
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12); let k = 0, vivo = true;
    function acorde() {
      if (!vivo) return; const t = ctx.currentTime, notas = ACORDES[k++ % ACORDES.length];
      vozes.splice(0).forEach((v) => { try { v.g.gain.setTargetAtTime(0.0001, t, 0.8); v.os.forEach((o) => o.stop(t + 4)); } catch (e) { /* ignora */ } });
      notas.forEach((m) => {
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.setTargetAtTime(estilo === 'coro' ? 0.05 : 0.022, t, 0.9); g.connect(mestre); const os = [];
        const parc = estilo === 'coro' ? [[1, 'sawtooth', 0.6], [1.003, 'sawtooth', 0.6]] : estilo === 'teclado' ? [[1, 'sine', 1], [2, 'sine', 0.25]] : [[1, 'sine', 1], [2, 'sine', 0.55], [3, 'sine', 0.3], [4, 'sine', 0.18]];
        parc.forEach(([r, tipo, a]) => { const o = ctx.createOscillator(), ga = ctx.createGain(); o.type = tipo; o.frequency.value = mtof(m) * r; ga.gain.value = a; if (estilo === 'coro') { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; o.connect(lp); lp.connect(ga); } else o.connect(ga); ga.connect(g); o.start(t); os.push(o); });
        vozes.push({ g, os });
      });
      C._timer = setTimeout(acorde, estilo === 'coro' ? 9000 : 7000);
    }
    acorde();
    return { ent, parar() { vivo = false; clearTimeout(C._timer); const t = ctx.currentTime; try { mestre.gain.setTargetAtTime(0.0001, t, 0.6); } catch (e) { /* ignora */ } vozes.forEach((v) => v.os.forEach((o) => { try { o.stop(t + 3); } catch (e) { /* ignora */ } })); setTimeout(() => { try { mestre.disconnect(); } catch (e) { /* ignora */ } }, 3500); } };
  };
  /** Salva de tiros (honras militares): 3 disparos. */
  C.salva = function (ctx, dest) { for (let k = 0; k < 3; k++) { const t = ctx.currentTime + 0.05 + k * 2.2, n = Math.floor(ctx.sampleRate * 0.6), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.07)); const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; lp.type = 'lowpass'; lp.frequency.value = 2500; g.gain.value = 0.6; s.connect(lp); lp.connect(g); g.connect(dest); s.start(t); } return 7; };
  /** Toque de silêncio (corneta, só as notas naturais G–C–E–G). */
  C.toqueSilencio = function (ctx, dest) {
    const N = [[67, 0.6], [67, 0.25], [72, 1.6], [67, 0.6], [72, 0.25], [76, 1.6], [67, 0.6], [72, 0.25], [76, 0.9], [67, 0.6], [72, 0.25], [76, 0.9], [67, 0.6], [72, 0.25], [76, 2.2]];
    let t = ctx.currentTime + 0.05; N.forEach(([m, dur]) => { const f = 440 * Math.pow(2, (m - 69) / 12), o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = f * 4; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.06); g.gain.setTargetAtTime(0.0001, t + dur * 0.92, 0.05); o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o2.start(t); o.stop(t + dur + 0.2); o2.stop(t + dur + 0.2); t += dur + 0.05; }); return t - ctx.currentTime + 0.4;
  };

  /* ── voz e legenda ── */
  C.legenda = function (txt) {
    let d = document.getElementById('civ-legenda'); if (!txt) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement('div'); d.id = 'civ-legenda'; d.className = 'civ-legenda'; document.body.appendChild(d); } d.textContent = txt;
  };
  /** Fala (pt-BR) com legenda; onfim é chamado ao terminar (ou por um tempo estimado sem voz disponível). Devolve o tempo estimado (s). */
  C.falar = function (texto, opc) {
    opc = opc || {}; const est = 1.2 + texto.length * 0.065; C.legenda(opc.legenda === false ? null : (opc.titulo ? opc.titulo + ': ' : '') + texto);
    const fim = () => { clearTimeout(C._tFala); C._tFala = setTimeout(() => { if (C._falaId === id) { C.legenda(null); if (opc.onfim) opc.onfim(); } }, 400); };
    const id = C._falaId = (C._falaId || 0) + 1; const ss = window.speechSynthesis;
    if (!ss || !window.SpeechSynthesisUtterance || opc.mudo) { C._tFala2 = setTimeout(fim, est * 1000); return est; }
    try {
      if (!opc.fila) ss.cancel(); const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR'; const vs = ss.getVoices() || [], vz = vs.find((v) => /pt[-_]BR/i.test(v.lang)) || vs.find((v) => /^pt/i.test(v.lang)); if (vz) u.voice = vz;
      u.rate = opc.rate || 0.95; u.pitch = opc.pitch || 1; u.volume = opc.vol == null ? 1 : opc.vol; u.onend = fim; u.onerror = fim; ss.speak(u);
      C._tFala2 = setTimeout(fim, (est + 4) * 1000);   /* garantia caso o onend não venha */
    } catch (e) { C._tFala2 = setTimeout(fim, est * 1000); }
    return est;
  };
  C.calar = function () { C._falaId = (C._falaId || 0) + 1; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignora */ } C.legenda(null); };

  /* ── geometria ── */
  /** Placa com texto (CanvasTexture). linhas: [texto] ou [[texto, tamanho, cor]]. Devolve MeshBasicMaterial (dispose pelo chamador). */
  C.placaMat = function (T, linhas, opc) {
    opc = opc || {}; const w = opc.w || 512, h = opc.h || 128, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    g.fillStyle = opc.fundo || '#1f2937'; g.fillRect(0, 0, w, h); if (opc.borda) { g.strokeStyle = opc.borda; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); }
    const L = linhas.map((l) => (Array.isArray(l) ? l : [l])); let y = h / 2 - (L.length - 1) * (h / (L.length + 1)) / 2;
    L.forEach(([t, tam, cor]) => { g.fillStyle = cor || opc.cor || '#f8fafc'; g.font = (opc.peso || 'bold') + ' ' + (tam || Math.round(h / (L.length + 1.2))) + 'px ' + (opc.fonte || 'Georgia, serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, y); y += h / (L.length + 1); });
    const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: tx, side: opc.dupla ? T.DoubleSide : T.FrontSide });
  };
  /** Degraus de uma escada reta (no Pecas P) + rampa de colisão em out.rampas. eixo 'z' ou 'x'; sobe +1 (y cresce com o eixo) ou −1. */
  C.escada = function (P, mat, out, x, z, w, comp, y0, y1, eixo, sobe, espelho) {
    const n = Math.max(2, Math.round(Math.abs(y1 - y0) / 0.18)), dh = (y1 - y0) / n, dl = comp / n;
    for (let i = 0; i < n; i++) {
      const s = sobe > 0 ? i : n - 1 - i, c = -comp / 2 + dl * (s + 0.5), yt = y0 + dh * (i + 1), hh = Math.max(0.04, espelho ? dh : yt - y0);
      if (eixo === 'z') P.caixa(w, hh, dl, x, yt - hh / 2, z + c, mat); else P.caixa(dl, hh, w, x + c, yt - hh / 2, z, mat);
    }
    if (out) out.rampas.push({ x, z, w: eixo === 'z' ? w : comp, d: eixo === 'z' ? comp : w, y0, y1, eixo, sobe });
  };
  /** Telhado de duas águas (cumeeira em x ou z). */
  C.duasAguas = function (P, mat, x, y, z, w, d, h, eixo, beiral) {
    const T = P.T, b = beiral == null ? 0.4 : beiral, s = new T.Shape(), L = (eixo === 'x' ? d : w) / 2 + b; s.moveTo(-L, 0); s.lineTo(L, 0); s.lineTo(0, h); s.lineTo(-L, 0);
    const comp = (eixo === 'x' ? w : d) + b * 2, g = new T.ExtrudeGeometry(s, { depth: comp, bevelEnabled: false }); g.translate(0, 0, -comp / 2); if (eixo === 'x') g.rotateY(Math.PI / 2);
    P.add(g, mat, x, y, z);
  };
  /** Pirâmide de base quadrada (telhado de torre / coruchéu). */
  C.piramide = function (P, mat, x, y, z, lado, h, lados) { P.cil(0.001, lado / Math.SQRT2, h, x, y + h / 2, z, mat, { seg: lados || 4, ry: Math.PI / 4 }); };
  /** Arco (meia-volta ou ogival) como Shape vazado para portas/janelas. */
  C.arcoShape = function (T, w, h, tipo) {
    const s = new T.Shape(), r = w / 2, hb = Math.max(0.01, h - (tipo === 'ogival' ? w * 0.85 : tipo === 'ferradura' ? r * 1.25 : r));
    s.moveTo(-r, 0); s.lineTo(-r, hb);
    if (tipo === 'ogival') { s.quadraticCurveTo(-r, hb + w * 0.6, 0, hb + w * 0.85); s.quadraticCurveTo(r, hb + w * 0.6, r, hb); }
    else if (tipo === 'ferradura') { s.absarc(0, hb, r * 1.1, Math.PI + 0.45, -0.45, true); }
    else s.absarc(0, hb, r, Math.PI, 0, true);
    s.lineTo(r, 0); s.lineTo(-r, 0); return s;
  };

  /* ── multidão de robôs humanoides ── */
  /** Cria n robôs (papel 'artista', cores) em pai; devolve { lista, passo(dt), dispose() }. Cada item: { H, g, alvo, vel, acao } */
  C.multidao = function (T, pai, n, opc) {
    opc = opc || {}; const lista = []; if (!window.Humanoide) return { lista, passo() {}, dispose() {} };
    for (let i = 0; i < n; i++) {
      const cor = Array.isArray(opc.cores) ? opc.cores[i % opc.cores.length] : (opc.cor != null ? opc.cor : 0x1f2937), H = Humanoide.criar(T, { papel: opc.papel || 'artista', cor });
      H.g.scale.setScalar(opc.escala ? (Array.isArray(opc.escala) ? opc.escala[i % opc.escala.length] : opc.escala) : 1); pai.add(H.g); lista.push({ H, g: H.g, alvo: null, vel: opc.vel || 1.1, acao: 'parado', i });
    }
    return {
      lista,
      passo(dt) {
        lista.forEach((r) => {
          if (r.alvo) {
            const g = r.g, dx = r.alvo.x - g.position.x, dz = r.alvo.z - g.position.z, d = Math.hypot(dx, dz);
            if (d < 0.08) { g.position.x = r.alvo.x; g.position.z = r.alvo.z; const cb = r.alvo.cb; r.alvo = null; if (r.olhar != null) g.rotation.y = r.olhar; r.H.tocar(r.acao || 'parado', 0.3); if (cb) cb(r); }
            else { const p = Math.min(d, r.vel * dt); g.position.x += dx / d * p; g.position.z += dz / d * p; if (r.alvo.y != null) g.position.y += (r.alvo.y - g.position.y) * Math.min(1, dt * 3); g.rotation.y = Math.atan2(-dz, dx); r.H.tocar('andar', 0.25); }
          }
          r.H.mixer.update(dt);
        });
      },
      ir(r, x, z, cb, olhar, acao, y) { r.alvo = { x, z, cb, y }; r.olhar = olhar; r.acao = acao || 'parado'; },
      dispose() { lista.forEach((r) => { try { r.H.dispose(); } catch (e) { /* ignora */ } }); lista.length = 0; },
    };
  };

  /** Liberação genérica de um grupo de interior (geometrias e materiais não compartilhados). */
  C.descartarGrupo = function (g, mats) {
    if (!g) return; if (g.parent) g.parent.remove(g);
    g.traverse((x) => { if (x.userData && x.userData.roboHumanoide) return; if (x.geometry) x.geometry.dispose(); if (x.material && !(x.material.userData && x.material.userData.odCompartilhado)) { [].concat(x.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); } });
    (mats || []).forEach((m) => { try { if (m.map) m.map.dispose(); m.dispose(); } catch (e) { /* ignora */ } });
  };

  /** [237ª] Documentação do objeto (janela "Documentação" — js/objdocs-dados.js, carregado depois deste kit): fila aplicada quando existir. */
  const _docs = []; C.docs = (tipo, d) => { _docs.push([tipo, d]); aplicarDocs(); };
  function aplicarDocs() { const OD = window.ObjDocsDados; if (!OD || !OD.D) { if (!aplicarDocs._t) aplicarDocs._t = setTimeout(() => { aplicarDocs._t = null; aplicarDocs(); }, 800); return; } _docs.splice(0).forEach(([t, d]) => { OD.D[t] = Object.assign({}, OD.D[t] || {}, d); }); }

  window.ODCivico = C;
})();
