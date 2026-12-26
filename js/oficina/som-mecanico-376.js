/* =====================================================================================================================
 * js/oficina/som-mecanico-376.js — [376ª] SONS PROCEDURAIS DE MANIVELAS, ENGRENAGENS, PRENSAS, RELÉS E CONTAS (window.SomMec376).
 *
 * Pedido: "Pesquise sobre como poder melhor reproduzir os áudios das manivelas, engrenagens, metais rangendo e outras peças. Áudios procedurais."
 *
 * O QUE A PESQUISA INDICOU (nota 276):
 *  • BATIDA = soma de modos. Uma peça batida soa numas poucas frequências que não são múltiplas entre si e somem depressa (barra livre: 1 : 2,76 :
 *    5,40 : 8,93). O material está em quanto cada modo dura: latão canta, madeira e cerâmica calam logo. Um oscilador só soa como bipe.
 *  • RANGIDO = prende e solta. A peça gruda, a força cresce, ela escapa num estalo e gruda de novo. São pulsos: poucos por segundo com pouca força,
 *    centenas com muita, sempre irregulares, e o corpo da madeira (62,5 a 790 Hz) dá o timbre. Não é um tom contínuo.
 *  • ARRASTO = ruído filtrado, com o volume preso à velocidade.
 *  • O som tem de sair do MOVIMENTO: um estalo por dente que passa, não um ritmo à parte. Por isso quem chama é a pose da máquina.
 * COMO FICOU: cada batida é calculada uma vez em um buffer (4 variantes) e tocada com pequena mudança de altura: custo quase nulo. Os rangidos são
 * pulsos agendados dentro do próprio quadro. Tudo passa pelo contexto único do app e pela categoria "Mecanismos" do painel 🔊 Som, com raio de audição.
 * JavaScript global puro; nenhum arquivo de som; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CH = 'catalogo.mecanica376', AM = () => window.UnifiedAudioManager; let pr = { on: true, raio: 15 }; try { pr = Object.assign(pr, JSON.parse(localStorage.getItem(CH) || '{}')); } catch (e) { /* padrão */ }
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)); let B = null, ctxB = null, vivos = 0;
  function ctx() { const F = window.AudioFX; if (F && F._ensureUnlockListeners) F._ensureUnlockListeners(); let c = F && F._ctx; if (!c) { const G = navigator.userActivation; if (G && !G.hasBeenActive) return null; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { c = new C(); } catch (e) { return null; } } if (c.state === 'suspended') c.resume().catch(() => {}); return c; }
  const saida = (c) => { const A = AM(); return (A && A.destino && A.destino('mecanica')) || c.destination; };

  /* ═════════ batidas calculadas ═════════ */
  /** modos: [frequência, amplitude, duração (s até −60 dB)]; queda: [f0, f1, dur, amp] = grave que desce; ruido: [amp, dur, f, q] */
  function bater(sr, d, o) {
    const n = Math.ceil(sr * d), a = new Float32Array(n), R = Math.random; (o.modos || []).forEach(([f, g, t]) => { const w = 2 * Math.PI * f / sr, k = Math.exp(-6.9 / (t * sr)); let e = g; const p = R() * 0.6; for (let i = 0; i < n; i++) { a[i] += Math.sin(w * i + p) * e; e *= k; } });
    (o.quedas || []).forEach(([f0, f1, t, g, ini]) => { let ph = 0; const m = Math.floor(t * sr), q = Math.floor((ini || 0) * sr); for (let i = 0; i < m && i + q < n; i++) { const u = i / m; ph += 2 * Math.PI * f0 * Math.pow(f1 / f0, u) / sr; a[i + q] += Math.sin(ph) * g * Math.pow(1 - u, 2); } });
    (o.ruidos || []).forEach(([g, t, f, q, ini]) => { const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), b0 = al / (1 + al), a1 = -2 * Math.cos(w) / (1 + al), a2 = (1 - al) / (1 + al), i0 = Math.floor((ini || 0) * sr); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const k = Math.exp(-6.9 / (t * sr)); let e = g * 3; for (let i = i0; i < n; i++) { const x = (R() * 2 - 1) * e; e *= k; const y = b0 * x - b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; a[i] += y; } });
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(a[i])); const at = Math.floor(sr * 0.0006); for (let i = 0; i < n; i++) a[i] = a[i] / (m || 1) * (i < at ? i / at : 1) * Math.min(1, (n - i) / 200); return a;
  }
  const barra = (f, g, t) => [[f, g, t], [f * 2.756, g * 0.6, t * 0.55], [f * 5.404, g * 0.3, t * 0.3]], v = (a, b) => a + Math.random() * (b - a);
  const REC = {
    dente: [0.09, () => ({ modos: barra(v(1400, 2100), 0.7, 0.05), ruidos: [[0.8, 0.008, 2600, 1.5]] })],
    dente_ferro: [0.12, () => ({ modos: barra(v(620, 860), 0.7, 0.07), ruidos: [[0.9, 0.012, 1500, 1.2]] })],
    vaium: [0.14, () => ({ modos: barra(v(1180, 1320), 0.25, 0.09), quedas: [[680, 520, 0.02, 0.8], [920, 180, 0.045, 1, 0.018]], ruidos: [[0.6, 0.006, 2400, 1.4], [0.7, 0.008, 2000, 1.4, 0.018]] })],
    carimbo: [0.5, () => ({ quedas: [[160, 42, 0.12, 1], [1180, 840, 0.09, 0.35]], modos: [[1180, 0.18, 0.32], [1930, 0.1, 0.2], [2740, 0.07, 0.14]], ruidos: [[0.7, 0.02, 900, 0.8]] })],
    baque: [0.45, () => ({ quedas: [[95, 35, 0.18, 1]], modos: [[125, 0.35, 0.16], [250, 0.2, 0.1], [395, 0.14, 0.07]], ruidos: [[0.6, 0.03, 320, 0.8]] })],
    madeira: [0.12, () => ({ modos: [[v(480, 620), 0.8, 0.04], [v(1050, 1300), 0.4, 0.025], [v(1900, 2300), 0.2, 0.015]], ruidos: [[0.6, 0.008, 1200, 1]] })],
    conta: [0.08, () => { const f = v(950, 1250); return { modos: [[f, 0.8, 0.03], [f * 2.3, 0.5, 0.018], [f * 3.9, 0.3, 0.01]], ruidos: [[0.5, 0.004, 3200, 1]] }; }],
    ceramica: [0.06, () => { const f = v(2200, 3400); return { modos: [[f, 0.8, 0.022], [f * 1.62, 0.5, 0.015], [f * 2.41, 0.3, 0.01]], ruidos: [[0.4, 0.003, 4200, 1]] }; }],
    rele: [0.07, () => { const f = v(1750, 2150); return { modos: [[f, 0.6, 0.012], [f * 1.74, 0.5, 0.009], [f * 2.71, 0.35, 0.006], [240, 0.35, 0.03]], ruidos: [[0.9, 0.004, 3400, 0.9], [0.35, 0.003, 3000, 0.9, 0.0032]] }; }],
    rele_solta: [0.07, () => { const f = v(1250, 1500); return { modos: [[f, 0.55, 0.012], [f * 1.8, 0.35, 0.008], [190, 0.3, 0.03]], ruidos: [[0.6, 0.004, 2200, 0.9], [0.4, 0.003, 2400, 0.9, 0.0045], [0.2, 0.003, 2400, 0.9, 0.0075]] }; }],
    chave: [0.1, () => ({ quedas: [[300, 150, 0.03, 0.8]], modos: [[2300, 0.3, 0.015]], ruidos: [[0.7, 0.006, 2600, 1]] })],
    trava: [0.2, () => ({ modos: barra(v(420, 520), 0.8, 0.12), ruidos: [[0.8, 0.012, 1300, 1]] })],
    fita: [0.08, () => ({ modos: [[v(720, 860), 0.4, 0.02]], ruidos: [[0.8, 0.03, 2800, 0.7]] })],
    folha: [0.4, () => ({ ruidos: [[0.7, 0.3, 2600, 0.5], [0.4, 0.12, 5200, 0.6, 0.05]] })],
    boneca: [0.2, () => ({ quedas: [[150, 80, 0.06, 0.7]], ruidos: [[1, 0.06, 420, 0.7], [0.3, 0.09, 1800, 0.7, 0.02]] })],
    escapa: [0.012, () => ({ ruidos: [[1, 0.003, 900, 0.5]], modos: [[v(300, 500), 0.4, 0.006]] })],
    gota: [0.12, () => ({ quedas: [[420, 980, 0.05, 0.8]] })],
  };
  function banco(c) { if (B && ctxB === c) return B; B = {}; ctxB = c; const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16; } B.ruido = n; return B; }
  function buf(c, k) { const b = banco(c); if (!b[k]) { const r = REC[k]; if (!r) return null; b[k] = [0, 1, 2, 3].map(() => { const a = bater(c.sampleRate, r[0], r[1]()), q = c.createBuffer(1, a.length, c.sampleRate); q.copyToChannel(a, 0); return q; }); } return b[k][Math.floor(Math.random() * 4)]; }

  /* nomes para as legendas do modo Acessibilidade */
  const NOMES = { dente: 'engrenagem', dente_ferro: 'engrenagem de ferro', vaium: 'vai-um', carimbo: 'carimbo', baque: 'baque', madeira: 'batida na madeira', conta: 'contas batendo', ceramica: 'tipos de cerâmica', rele: 'relé armando', rele_solta: 'relé soltando', chave: 'chave', trava: 'trava', fita: 'fita andando', folha: 'folha de papel', boneca: 'tinta nos tipos', escapa: 'estalo', gota: 'gota', a_madeira: 'madeira rangendo', a_metal: 'metal rangendo', a_trilho: 'carro no trilho', a_escova: 'escova', a_baren: 'esfregando o papel', a_papel: 'papel deslizando', a_eixo: 'eixo girando' };

  /* ═════════ atritos ═════════ */
  /* pulsos: ritmo mín. e máx. por segundo; corpo: [f, Q]; ou ruído contínuo: f0..f1, q */
  const ATR = {
    madeira: { p: [4, 95], corpo: [[62.5, 1], [125, 1], [250, 2], [395, 2], [560, 3], [790, 3]], g: 5 },
    metal: { p: [60, 330], corpo: [[1180, 22], [1730, 28], [2950, 30], [640, 8]], g: 2.6 },
    trilho: { r: [280, 550], q: 0.8, t: 'lowpass', g: 0.9 }, escova: { r: [900, 1500], q: 0.9, t: 'bandpass', g: 1.3 }, baren: { r: [600, 1100], q: 1.4, t: 'bandpass', g: 1.5 }, papel: { r: [1800, 3200], q: 0.7, t: 'bandpass', g: 0.7 }, eixo: { r: [160, 340], q: 1.1, t: 'bandpass', g: 1.4 },
  };
  /** uma fonte por máquina: bate(nome, volume, altura, atraso) · atrito(tipo, velocidade 0..1, dt) · pos(distância, lado) · fecha() */
  function fonte(o) {
    o = o || {}; const c = ctx(); if (!c) return null; const g = c.createGain(), lp = c.createBiquadFilter(), pan = c.createStereoPanner ? c.createStereoPanner() : null; lp.type = 'lowpass'; lp.frequency.value = 16000; g.gain.value = o.vol == null ? 1 : o.vol; g.connect(lp); if (pan) { lp.connect(pan); pan.connect(saida(c)); } else lp.connect(saida(c)); const A = {}; let aberto = true, ger = 1; vivos++;
    const F = { c, get aberto() { return aberto; },
      bate(k, vol, alt, atraso) { if (F.onde && window.Acess376 && Acess376.on) Acess376.som(F.onde, { rotulo: NOMES[k] || 'mecanismo', cat: 'mecanica', forca: vol }); if (!pr.on || !aberto || ger < 0.004 || F.n > 40) return; const b = buf(c, k); if (!b) return; const s = c.createBufferSource(), q = c.createGain(); s.buffer = b; s.playbackRate.value = (alt || 1) * v(0.96, 1.04); q.gain.value = (vol == null ? 0.5 : vol); s.connect(q); q.connect(g); F.n++; s.onended = () => { F.n--; q.disconnect(); }; s.start(c.currentTime + (atraso || 0)); },
      atrito(k, vel, dt) { const q = ATR[k]; if (!q || !aberto) return; if (vel > 0.05 && F.onde && window.Acess376 && Acess376.on) Acess376.cont('atr:' + (F.onde.id || k), F.onde, { rotulo: NOMES['a_' + k] || 'atrito', cat: 'mecanica', forca: 0.5 }); vel = pr.on ? cl(vel, 0, 1) : 0; let a = A[k]; if (!a) { if (vel < 0.02) return; a = A[k] = { ent: c.createGain(), fase: 0, ult: 0 }; if (q.p) { a.ent.gain.value = q.g; q.corpo.forEach(([f, Q]) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = Q; a.ent.connect(b); b.connect(g); }); } else { a.src = c.createBufferSource(); a.src.buffer = banco(c).ruido; a.src.loop = true; a.f = c.createBiquadFilter(); a.f.type = q.t; a.f.Q.value = q.q; a.ent.gain.value = 0; a.src.connect(a.f); a.f.connect(a.ent); a.ent.connect(g); a.src.start(0, Math.random() * 1.5); } }
        const t = c.currentTime; if (!q.p) { a.ent.gain.setTargetAtTime(vel < 0.02 ? 0 : q.g * Math.sqrt(vel) * 0.5, t, 0.04); a.f.frequency.setTargetAtTime(q.r[0] + (q.r[1] - q.r[0]) * vel, t, 0.05); return; } if (vel < 0.02 || ger < 0.004) return; dt = Math.min(dt || 0.016, 0.08); const r = q.p[0] + (q.p[1] - q.p[0]) * vel * vel; let u = 0, n = 0; while (n++ < 16) { if (a.prox == null) a.prox = v(0.5, 2) / r; if (u + a.prox > dt) { a.prox -= dt - u; break; } u += a.prox; const s = c.createBufferSource(), e = c.createGain(); s.buffer = buf(c, 'escapa'); s.playbackRate.value = v(0.8, 1.25); e.gain.value = Math.min(1, Math.sqrt(a.prox * r)) * (0.35 + vel * 0.5); s.connect(e); e.connect(a.ent); s.onended = () => e.disconnect(); s.start(t + u); a.prox = null; } },
      quieto() { Object.keys(A).forEach((k) => { if (A[k].src) A[k].ent.gain.setTargetAtTime(0, c.currentTime, 0.05); }); },
      pos(d, lado) { ger = Math.pow(Math.max(0, 1 - d / pr.raio), 2); const t = c.currentTime; g.gain.setTargetAtTime(ger * (o.vol == null ? 1 : o.vol), t, 0.05); lp.frequency.setTargetAtTime(cl(16000 - d * 900, 2200, 16000), t, 0.1); if (pan) pan.pan.setTargetAtTime(cl(lado || 0, -0.8, 0.8), t, 0.05); return ger; },
      fecha() { if (!aberto) return; aberto = false; vivos--; Object.keys(A).forEach((k) => { try { if (A[k].src) A[k].src.stop(); } catch (e) { /* já parou */ } }); setTimeout(() => { try { g.disconnect(); lp.disconnect(); if (pan) pan.disconnect(); } catch (e) { /* ignora */ } }, 600); }, n: 0 }; return F;
  }
  /** distância e lado de um ponto do mundo em relação à câmera do Ver em 3D */
  function ouvir(cam, x, z) { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz) || 1e-6, y = cam.yaw || 0; return [d, -(dx * Math.cos(y) + dz * Math.sin(y)) / d * 0.8]; }
  function definir(p) { Object.assign(pr, p); try { localStorage.setItem(CH, JSON.stringify(pr)); } catch (e) { /* só nesta sessão */ } }

  /* painel 🔊 Som: liga/desliga e raio */
  (function vai(n) {
    const A = AM(), P = A && A.Painel; if (!P || !P.render) { if (n < 200) setTimeout(() => vai(n + 1), 300); return; } if (P._mec376) return; P._mec376 = true; const r0 = P.render.bind(P);
    P.render = function () { r0(); const c = this._p && this._p.corpo; if (!c) return; const b = document.createElement('div'); b.innerHTML = '<div style="font-weight:700;margin:12px 0 6px">⚙️ Mecanismos</div><label style="display:flex;gap:8px;align-items:center;margin:4px 0" title="Manivelas, engrenagens, prensas, relés e ábacos: sons calculados na hora, presos ao movimento das peças"><input type="checkbox" data-m376="on"' + (pr.on ? ' checked' : '') + '> Sons das máquinas ligados</label><label style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:13px">Ouvir até <input type="range" min="5" max="50" step="1" data-m376="raio" value="' + pr.raio + '" style="flex:1"><span>' + pr.raio + ' m</span></label><div style="font-size:12px;opacity:.75">O volume é o da barra "Mecanismos" acima.</div>'; const R = b.querySelector('[data-m376=raio]'); const apaga = () => { R.disabled = !pr.on; R.parentNode.style.opacity = pr.on ? 1 : 0.45; }; apaga(); b.querySelector('[data-m376=on]').onchange = (e) => { definir({ on: e.target.checked }); apaga(); }; R.oninput = () => { definir({ raio: +R.value }); R.nextElementSibling.textContent = R.value + ' m'; }; const ref = c.querySelector('#au-ruidario'); (ref && ref.parentElement ? ref.parentElement : c.lastElementChild).insertAdjacentElement('beforebegin', b); };
  })(0);
  window.SomMec376 = { fonte, ouvir, prefs: pr, definir, saida, REC, ATR, bater, get vivos() { return vivos; } };
})();
