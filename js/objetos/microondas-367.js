/* js/objetos/microondas-367.js — [367ª rodada, lote 4] MICRO-ONDAS FUNCIONAL (window.Microondas367)
 *
 * Pedido (verbatim): "Sobre o objeto Microondas (e suas VARIAÇÕES), deve ser possível interagir no cenário 3D com o botão de interação E.
 * Deve ser possível abrir e fechar, colocar um copo com água ou café ou comida em um pote e programar algum tempo para esquentar o que for
 * colocado ali. Deve ter a animação da fumaça por, conta de ter sido aquecido po algum tempo, após aquecer e dependendo do tempo de
 * aquecimento. Deve haver som de funcionamento, timer e relógio (quando não está aquecendo algo). Deve ser possível abrir o microondas, deve
 * ter a placa, o magnetron, o prato, o motor de passo (que move a prato), os fios, o fusível, as ligações para o cabo de energia, luz interna
 * (quando está em funcionamento), poder tirar a carcaça metálica, deve ter a parte onde as microondas atuam em uma caixa mais interna. A caixa
 * de fora deve ter algumas aberturas (recortes para passagem de ar. Faça isso com texturas)."
 *
 * Antes: 'micro-ondas' (js/objetos/od-copa-clima.js) era uma caixa com porta e painel pintados — sem interação, sem interior.
 * Agora (os 2 modelos, 20 L branco e 30 L inox, mais o de embutir 25 L):
 *  • CAVIDADE (caixa interna esmaltada onde as micro-ondas atuam) com a tampa de mica do guia de ondas, a lâmpada interna (acende só quando
 *    está funcionando) e o PRATO de vidro sobre o anel de roletes; embaixo da cavidade, o MOTOR síncrono ("de passo") que gira o prato.
 *  • COMPARTIMENTO DE MÁQUINAS (atrás do painel): MAGNETRON com aletas e antena, transformador de alta tensão, capacitor e diodo de alta
 *    tensão, ventilador, PLACA de controle (relés, chips), FUSÍVEL de vidro no porta-fusível, bloco de ligação do CABO DE ENERGIA (o cabo sai
 *    por trás) e os FIOS ligando tudo.
 *  • CARCAÇA metálica em "U" (tampo + laterais) e chapa de trás com as aberturas de ventilação desenhadas em textura; tira/põe pela janela do
 *    aparelho ou pelo painel de propriedades (obj.mo367.semCarcaca).
 *  • PORTA com dobradiça à esquerda (E na porta abre/fecha; parte móvel do ObjDet) e visor com a tela perfurada (vê-se a luz e o prato).
 *  • E no aparelho abre a janela "🍲 Micro-ondas": tempo (+30 s, 1, 2, 5 min ou digitado), potência, ▶ Iniciar / ⏸ Pausar / ⏹ Cancelar,
 *    abrir/fechar a porta, pôr/tirar copo de água, xícara de café ou pote de comida e a temperatura dele, tirar/pôr a carcaça.
 *  • Funcionamento: o visor mostra o RELÓGIO quando parado, a contagem regressiva quando aquece e "End" no fim (3 bipes); som de funcionamento
 *    (zumbido do transformador + ventilador), bipe de tecla; abrir a porta pausa (trava de segurança, como no aparelho real). O conteúdo esquenta
 *    pela potência (P·t = m·c·ΔT; 800 W úteis no 20 L) e esfria devagar; acima de ~55 °C solta VAPOR (mais tempo aquecido = mais vapor), que
 *    sai pela porta quando ela é aberta.
 *  • Energia: com a simulação elétrica ligada, precisa de uma tomada energizada a até 2 m (ou da opção "Funciona mesmo sem energia elétrica").
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const V3 = () => window.View3D;
  const mapa = () => { const v = V3(); return (v && v._map) || (window.MapView && MapView._map) || null; };
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CONTEUDO = {
    nada: { rot: 'Vazio', m: 0, c: 0 },
    agua: { rot: 'Copo de água (250 mL)', m: 250, c: 4.18 },
    cafe: { rot: 'Xícara de café (180 mL)', m: 180, c: 4.18 },
    comida: { rot: 'Pote de comida (350 g)', m: 350, c: 3.0 },
  };
  const cfg = (o) => Object.assign({ conteudo: 'nada', semCarcaca: false, potencia: 100 }, (o && o.mo367) || {});

  // ─────────────────────────── estado de cada aparelho (não vai para o mapa) ───────────────────────────
  const RT = new Map();   // id → { T, rodando, pausado, restante, total, fimEm, aquecido, ultimoBip }
  const rt = (id) => { let r = RT.get(id); if (!r) { r = { T: 25, rodando: false, pausado: false, restante: 0, total: 0, fim: 0, aquecido: 0 }; RT.set(id, r); } return r; };

  // ─────────────────────────── som (WebAudio, só depois de um gesto da pessoa) ───────────────────────────
  let AC = null, hum = null;
  function ac() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } return AC; }
  function bip(n, f, quem) {
    if (quem) if (window.Acess376) Acess376.som(quem, { rotulo: 'bipe do micro-ondas', cat: 'maquinas' }); 
    const a = ac(); if (!a) return; for (let i = 0; i < (n || 1); i++) {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.32; o.type = 'square'; o.frequency.value = f || 2100;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.01); g.gain.setValueAtTime(0.05, t + (n > 1 ? 0.22 : 0.07)); g.gain.linearRampToValueAtTime(0, t + (n > 1 ? 0.25 : 0.09));
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.3);
    }
  }
  function zumbido(liga) {
    const a = liga ? ac() : AC; if (!a) return;
    if (liga && !hum) {
      const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 120; o2.type = 'triangle'; o2.frequency.value = 60;                  /* transformador (2 × 60 Hz) */
      const n = a.createBufferSource(), buf = a.createBuffer(1, a.sampleRate, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.buffer = buf; n.loop = true; f.type = 'lowpass'; f.frequency.value = 900;                                      /* ventilador (ruído filtrado) */
      const gn = a.createGain(); gn.gain.value = 0.35; n.connect(f); f.connect(gn); gn.connect(g);
      const go = a.createGain(); go.gain.value = 0.25; o.connect(go); o2.connect(go); go.connect(g);
      g.gain.value = 0; g.gain.linearRampToValueAtTime(0.045, a.currentTime + 0.4); g.connect(a.destination);
      o.start(); o2.start(); n.start(); hum = { o, o2, n, g };
    } else if (!liga && hum) { const h = hum; hum = null; try { h.g.gain.linearRampToValueAtTime(0, AC.currentTime + 0.25); setTimeout(() => { try { h.o.stop(); h.o2.stop(); h.n.stop(); } catch (e) { /* ignora */ } }, 400); } catch (e) { /* ignora */ } }
  }
  const algumRodando = () => [...RT.values()].some((r) => r.rodando);

  // ─────────────────────────── energia ───────────────────────────
  function energizado(o) {
    if (o.semEnergia367) return true;
    const m = mapa(); if (!m || !m.eletrica || !m.eletrica.ativo) return true;   /* simulação elétrica desligada = energia ideal */
    const tom = (m.objects || []).filter((t) => t && /tomada/i.test(t.tipo || '') && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(t, o) : (t.piso || 0) === (o.piso || 0)) && Math.hypot(t.x - o.x, t.y - o.y) <= 2);
    try { const S = window.PCSim; if (S && S.tomadaEnergizada) return tom.some((t) => S.tomadaEnergizada(m, t.id)); } catch (e) { /* ignora */ }
    return tom.length > 0;
  }

  // ─────────────────────────── modelo 3D ───────────────────────────
  function texVent(K, cor, chave) {
    return K.textura('mo367vent_' + chave, (g, w, h) => {
      g.fillStyle = cor; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);   /* leve escovado */
      g.fillStyle = '#101113';
      for (let c = 0; c < 2; c++) for (let r = 0; r < 9; r++) { const x = w * (0.62 + c * 0.17), y = h * (0.18 + r * 0.07); g.beginPath(); g.roundRect ? g.roundRect(x, y, w * 0.12, h * 0.025, 3) : g.rect(x, y, w * 0.12, h * 0.025); g.fill(); }
      for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const x = w * (0.06 + c * 0.07), y = h * (0.7 + r * 0.045); g.fillRect(x, y, w * 0.05, h * 0.02); }
    }, 256, 256, { roughness: 0.4, metalness: cor === '#c4c9ce' ? 0.7 : 0.1 });
  }
  function texJanela(K) {
    return K.textura('mo367visor', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(14,15,17,0.55)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(8,8,10,0.95)'; for (let y = 0; y < h; y += 4) for (let x = (y / 4 % 2) * 2; x < w; x += 4) g.fillRect(x, y, 2, 2); }, 128, 96, { transparent: true, depthWrite: false, roughness: 0.2 });
  }
  function microondas(P, c, s) {
    const { K, W, H, D, T, obj } = c, f = cfg(obj), inox = !!s.inox;
    const corHex = inox ? 0xc4c9ce : (c.cor || 0xf2f2f0), corCss = inox ? '#c4c9ce' : '#' + (corHex >>> 0).toString(16).padStart(6, '0');
    const corpo = inox ? K.metal(0xc4c9ce, 0.3) : K.pintado(corHex), chapa = K.metal(0xaeb4ba, 0.45), esmalte = K.pintado(0xece9e1), preto = K.plastico(0x141518, 0.35);
    const pain = Math.min(0.13, W * 0.27), y0 = 0.045, x0 = -W / 2 + 0.02, cw = W - pain - 0.035, x1 = x0 + cw, yT = H - 0.03, cd = D - 0.07, zc = -0.01, ch = yT - y0, cx = (x0 + x1) / 2;
    const zF = zc + cd / 2;   /* boca da cavidade */
    /* chassi (base) e pés */
    P.caixa(W - 0.004, 0.008, D - 0.004, 0, 0.012, 0, chapa);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.cil(0.012, 0.012, 0.008, sx * (W / 2 - 0.04), 0.004, sz * (D / 2 - 0.04), K.borracha(), { seg: 10 }));
    /* CAVIDADE (caixa interna onde as micro-ondas atuam): fundo, teto, laterais e fundo de trás — esmalte claro */
    const e = 0.004;
    P.caixa(cw, e, cd, cx, y0, zc, esmalte); P.caixa(cw, e, cd, cx, yT, zc, esmalte);
    P.caixa(e, ch, cd, x0, y0 + ch / 2, zc, esmalte); P.caixa(e, ch, cd, x1, y0 + ch / 2, zc, esmalte); P.caixa(cw, ch, e, cx, y0 + ch / 2, zc - cd / 2, esmalte);
    P.caixa(0.002, ch * 0.32, cd * 0.3, x1 - 0.003, y0 + ch * 0.62, zc - cd * 0.12, K.pintado(0xd9c7a1));   /* tampa de mica do guia de ondas */
    /* frente (moldura em volta da boca da cavidade) */
    const zM = zF + 0.004, mf = 0.008;
    P.caixa(x0 + W / 2 - 0.007, H - 0.02, mf, (-W / 2 + 0.007 + x0) / 2, H / 2, zM, corpo);
    P.caixa(W / 2 - pain - x1, H - 0.02, mf, (x1 + W / 2 - pain) / 2, H / 2, zM, corpo);
    P.caixa(cw, y0 - 0.016, mf, cx, (y0 + 0.016) / 2, zM, corpo); P.caixa(cw, H - yT - 0.004, mf, cx, (yT + H - 0.004) / 2, zM, corpo);
    /* PAINEL de controle (coluna da direita) */
    const xp = W / 2 - pain / 2, zp = D / 2 - 0.012;
    P.caixa(pain - 0.004, H - 0.016, 0.014, xp, H / 2, zp, K.plastico(0x1c1d20, 0.35), { r: 0.004 });
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) P.caixa(pain * 0.2, 0.014, 0.004, xp - pain * 0.26 + k * pain * 0.26, H * 0.62 - r * 0.026, zp + 0.008, K.plastico(0xb9bec4));
    P.caixa(pain * 0.34, 0.02, 0.005, xp - pain * 0.19, H * 0.22, zp + 0.008, K.plastico(0x16a34a));   /* iniciar */
    P.caixa(pain * 0.34, 0.02, 0.005, xp + pain * 0.19, H * 0.22, zp + 0.008, K.plastico(0xdc2626));   /* parar */
    P.caixa(pain * 0.6, 0.024, 0.006, xp, H * 0.1, zp + 0.008, K.plastico(0x9aa0a6));                  /* botão de abrir a porta */
    /* compartimento de máquinas (entre a cavidade e a lateral direita, atrás do painel) */
    const xm0 = x1 + e, xm1 = W / 2 - 0.006, xmc = (xm0 + xm1) / 2, wm = xm1 - xm0;
    /* magnetron: corpo, aletas, ímãs e antena entrando na cavidade pelo guia */
    const ym = y0 + ch * 0.62, zmg = zc - cd * 0.12;
    P.caixa(wm * 0.55, 0.075, 0.075, xm0 + wm * 0.32, ym, zmg, K.metal(0xb9bdc2, 0.35));
    for (let i = 0; i < 6; i++) P.caixa(wm * 0.5, 0.002, 0.09, xm0 + wm * 0.32, ym - 0.03 + i * 0.012, zmg, K.metal(0xd7dadd, 0.3));
    [-1, 1].forEach((k) => P.cil(0.024, 0.024, 0.012, xm0 + wm * 0.32, ym + k * 0.044, zmg, K.metal(0x5b6066, 0.5), { seg: 16 }));
    P.cil(0.009, 0.011, wm * 0.2, xm0 + 0.002, ym, zmg, K.metal(0xd6d9dc, 0.25), { rz: Math.PI / 2, seg: 12 });   /* antena */
    P.caixa(0.012, 0.012, 0.03, xm0 + wm * 0.62, ym + 0.02, zmg + 0.03, K.plastico(0xf1f1ef));                 /* bornes do filamento */
    /* transformador de alta tensão (núcleo de chapas + bobinas de cobre) */
    const ytr = 0.02 + 0.04, ztr = -D / 2 + 0.07;
    P.caixa(wm * 0.8, 0.07, 0.075, xmc, ytr, ztr, K.metal(0x3f4348, 0.6));
    [-1, 1].forEach((k) => P.caixa(wm * 0.86, 0.035, 0.03, xmc, ytr, ztr + k * 0.022, K.metal(0xb87333, 0.35)));
    /* capacitor e diodo de alta tensão */
    P.cil(0.02, 0.02, 0.08, xmc, 0.04, ztr + 0.085, K.metal(0xc8ccd0, 0.3), { rx: Math.PI / 2, seg: 14 });
    P.cil(0.004, 0.004, 0.03, xmc + wm * 0.3, 0.04, ztr + 0.085, K.plastico(0x111111), { rx: Math.PI / 2, seg: 8 });
    /* ventilador (atrás do magnetron) */
    P.sub(xmc, ym, -D / 2 + 0.02, { parte: 'ventoinha367' }, (Q) => { Q.cil(0.015, 0.015, 0.012, 0, 0, 0, K.plastico(0x2b2d31), { rx: Math.PI / 2, seg: 12 }); for (let i = 0; i < 5; i++) Q.caixa(0.012, Math.min(0.05, wm * 0.45), 0.003, 0, 0, 0.002, K.plastico(0x55595e), { rz: i / 5 * TAU }); });
    /* placa de controle (atrás do painel) com relés e chips */
    const zpl = D / 2 - 0.032, ypl = H * 0.5;
    P.caixa(pain * 0.8, H * 0.6, 0.002, xp, ypl, zpl, K.pintado(0x166534));
    [[0.3, 0.2, 0x1d4ed8, 0.014], [-0.25, 0.2, 0x1d4ed8, 0.014], [0, -0.1, 0x111111, 0.008], [0.25, -0.25, 0x111111, 0.006], [-0.25, -0.3, 0xe5e7eb, 0.01]].forEach(([dx, dy, cor, t]) => P.caixa(pain * 0.18, H * 0.06, t, xp + dx * pain, ypl + dy * H, zpl - t / 2 - 0.001, K.plastico(cor)));
    /* FUSÍVEL (vidro + terminais) no porta-fusível */
    const yfu = H - 0.05, zfu = -D / 2 + 0.06;
    P.caixa(0.012, 0.01, 0.045, xmc, yfu - 0.008, zfu, K.plastico(0x2b2b2b));
    P.cil(0.0035, 0.0035, 0.03, xmc, yfu, zfu, K.vidro(0xdbeafe, 0.45), { rx: Math.PI / 2, seg: 10 });
    [-1, 1].forEach((k) => P.cil(0.0042, 0.0042, 0.006, xmc, yfu, zfu + k * 0.016, K.metal(0xd6d9dc, 0.25), { rx: Math.PI / 2, seg: 10 }));
    /* bloco de ligação do cabo de energia (fase, neutro, terra) e o cabo saindo por trás */
    const ybl = 0.035, zbl = -D / 2 + 0.018;
    P.caixa(0.03, 0.016, 0.014, xmc - wm * 0.15, ybl, zbl, K.plastico(0xf5f5f4));
    [0x111111, 0x2563eb, 0x16a34a].forEach((cor, i) => P.cil(0.002, 0.002, 0.012, xmc - wm * 0.15 - 0.009 + i * 0.009, ybl + 0.01, zbl, K.metal(0xb87333, 0.3), { seg: 6 }));
    P.tubo([[xmc - wm * 0.15, ybl, zbl - 0.006], [xmc - wm * 0.15, ybl, -D / 2 - 0.05], [xmc - wm * 0.2, 0.006, -D / 2 - 0.14]], 0.0035, K.plastico(0x1a1a1a), { cabo: 1, curvo: true, seg: 6 });
    /* FIOS: tomada → fusível → placa → transformador → magnetron; lâmpada e motor */
    const fio = (pts, cor) => P.tubo(pts, 0.0012, K.plastico(cor), { cabo: 1, curvo: true, seg: 4 });
    fio([[xmc - wm * 0.15 - 0.009, ybl + 0.016, zbl], [xmc - wm * 0.1, H * 0.5, -D / 2 + 0.03], [xmc, yfu, zfu - 0.02]], 0x111111);
    fio([[xmc, yfu, zfu + 0.02], [xmc + wm * 0.2, H * 0.75, 0], [xp, ypl + H * 0.2, zpl - 0.004]], 0xdc2626);
    fio([[xp, ypl - H * 0.2, zpl - 0.004], [xmc + wm * 0.2, 0.08, 0], [xmc, ytr + 0.035, ztr]], 0xe5e7eb);
    fio([[xmc - wm * 0.2, ytr + 0.035, ztr], [xmc - wm * 0.3, ym - 0.02, zmg - 0.02], [xm0 + wm * 0.62, ym + 0.02, zmg + 0.03]], 0x2563eb);
    fio([[xp - pain * 0.3, ypl + H * 0.1, zpl - 0.004], [x1 + 0.01, yT - 0.01, zc + cd * 0.3]], 0xf59e0b);
    /* MOTOR do prato (embaixo da cavidade) e o acoplador */
    P.cil(0.03, 0.03, 0.02, cx, 0.016 + 0.01, zc, K.plastico(0xf5f5f4), { seg: 18 });
    P.cil(0.012, 0.012, 0.006, cx, 0.016 + 0.023, zc, K.metal(0x9aa0a6, 0.4), { seg: 12 });
    /* LÂMPADA interna (canto de cima, atrás da grade) — material próprio: acende quando funciona */
    const matLamp = new T.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffd27a, emissiveIntensity: 0, roughness: 0.3 });
    P.sub(x1 - 0.012, yT - 0.012, zc + cd * 0.3, { parte: 'lampada367' }, (Q) => Q.esfera(0.008, 0, 0, 0, matLamp, { seg: 10, segV: 8 }));
    /* PRATO de vidro + anel de roletes (gira) com o conteúdo no centro */
    const rp = Math.min(cw, cd) / 2 - 0.012, conteudo = CONTEUDO[f.conteudo] ? f.conteudo : 'nada';
    P.toro(rp * 0.55, 0.003, cx, y0 + 0.006, zc, K.plastico(0x2b2d31), { rx: Math.PI / 2, seg: 28 });
    P.sub(cx, y0 + 0.012, zc, { parte: 'prato367' }, (Q) => {
      Q.cil(rp, rp, 0.005, 0, 0, 0, K.vidro(0xe6f2f2, 0.55), { seg: 36 });
      Q.cil(0.014, 0.014, 0.012, 0, -0.008, 0, K.plastico(0x2b2d31), { seg: 10 });
      if (conteudo === 'agua' || conteudo === 'cafe') {
        const cafe = conteudo === 'cafe', r = cafe ? 0.038 : 0.035, h = cafe ? 0.075 : 0.11;
        if (cafe) { Q.add(new T.CylinderGeometry(r, r * 0.86, h, 20, 1, true), K.pintado(0xf8fafc), 0, 0.0025 + h / 2, 0, {}); Q.cil(r * 0.86, r * 0.86, 0.004, 0, 0.0045, 0, K.pintado(0xf8fafc), { seg: 20 }); Q.toro(0.02, 0.005, r + 0.012, 0.0025 + h * 0.55, 0, K.pintado(0xf8fafc), { seg: 14, segT: 6 }); Q.cil(r * 0.96, r * 0.96, 0.004, 0, 0.0025 + h * 0.82, 0, K.plastico(0x3b2416, 0.15), { seg: 20 }); }
        else { Q.add(new T.CylinderGeometry(r, r * 0.85, h, 20, 1, true), K.vidro(0xeaf6ff, 0.3), 0, 0.0025 + h / 2, 0, {}); Q.cil(r * 0.83, r * 0.8, h * 0.78, 0, 0.0025 + h * 0.4, 0, K.vidro(0x8ec5ff, 0.45), { seg: 20 }); }
      } else if (conteudo === 'comida') {
        Q.torno([[0.035, 0.0025], [0.06, 0.012], [0.068, 0.05], [0.066, 0.052], [0.058, 0.014], [0.033, 0.006]], 0, 0, 0, K.plastico(0xf1f5f9, 0.4), { seg: 24 });
        Q.esfera(0.06, 0, 0.03, 0, K.plastico(0xb45309, 0.8), { seg: 18, segV: 8, thetaL: Math.PI / 2, sy: 0.35 });
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; Q.esfera(0.008, Math.cos(a) * 0.03, 0.045, Math.sin(a) * 0.03, K.plastico(i % 2 ? 0x16a34a : 0xdc2626, 0.7), { seg: 8, segV: 6 }); }
      }
    });
    /* CARCAÇA metálica (tampo + laterais em "U" e a chapa de trás) com as aberturas de ventilação em textura */
    if (!f.semCarcaca) {
      const tv = texVent(K, corCss, inox ? 'inox' : String(corHex));
      P.sub(0, 0, 0, { parte: 'carcaca367' }, (Q) => {
        Q.caixa(W, 0.006, D - 0.004, 0, H - 0.003, -0.002, corpo, { tinta: !inox });
        Q.caixa(0.006, H - 0.006, D - 0.01, -W / 2 + 0.003, (H - 0.006) / 2, 0.001, corpo, { tinta: !inox });
        Q.add(new T.BoxGeometry(0.006, H - 0.006, D - 0.01), tv, W / 2 - 0.003, (H - 0.006) / 2, 0.001, {});    /* lateral direita com as aberturas */
        Q.add(new T.BoxGeometry(W - 0.004, H - 0.006, 0.006), tv, 0, (H - 0.006) / 2, -D / 2 + 0.003, {});        /* chapa de trás com as aberturas */
      });
    }
    /* PORTA (dobradiça à esquerda) com o visor perfurado */
    const wd = W - pain - 0.006, hd = H - 0.02;
    P.sub(-W / 2 + 0.002, 0.01, D / 2 - 0.004, { movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.75, rotulos: ['abrir a porta do micro-ondas', 'fechar a porta do micro-ondas'] } }, (Q) => {
      const b = 0.028;
      Q.caixa(wd, b, 0.024, wd / 2, b / 2, 0.012, preto); Q.caixa(wd, b, 0.024, wd / 2, hd - b / 2, 0.012, preto);
      Q.caixa(b, hd - 2 * b, 0.024, b / 2, hd / 2, 0.012, preto); Q.caixa(b * 1.6, hd - 2 * b, 0.024, wd - b * 0.8, hd / 2, 0.012, preto);
      Q.add(new T.PlaneGeometry(wd - b * 2.6, hd - 2 * b), texJanela(K), (wd - b * 0.6) / 2, hd / 2, 0.0245, {});
      Q.add(new T.PlaneGeometry(wd - b * 2.6, hd - 2 * b), K.vidro(0x1f2937, 0.25), (wd - b * 0.6) / 2, hd / 2, 0.002, {});
      Q.caixa(0.012, hd * 0.6, 0.012, wd - b * 0.8, hd / 2, 0.03, K.plastico(0x2b2d31), { r: 0.004 });   /* puxador */
    });
    c.mo367 = { painel: { x: xp, y: H * 0.8, z: zp + 0.0075, w: pain * 0.76, h: 0.03 }, vapor: { x: cx, y: y0 + 0.13, z: zc, topo: yT - 0.01, boca: zF }, matLamp };
  }
  /** depois de montar: visor (canvas próprio), vapor e a ligação para o laço por quadro */
  const VIS = new Map();   // id → { tex, cv, sig }
  function visorDe(T, id) {
    let v = VIS.get(id); if (v && v.T === T) return v;
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 48; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    v = { T, cv, tex, mat: new T.MeshBasicMaterial({ map: tex, toneMapped: false }), sig: '' }; VIS.set(id, v); return v;
  }
  function pintarVisor(v, txt, aceso) {
    const sig = txt + '|' + aceso; if (sig === v.sig) return; v.sig = sig;
    const g = v.cv.getContext('2d'); g.fillStyle = '#04110a'; g.fillRect(0, 0, 160, 48); g.fillStyle = aceso ? '#4dff8a' : '#2b8f52'; g.font = 'bold 34px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 80, 26); v.tex.needsUpdate = true;
  }
  const NOS = new Map();   // id → { g, obj, prato, lamp, vapor:{pts, dados}, ctx }
  function depois(g, c) {
    if (c.wf || !c.mo367) return; const T = c.T, o = c.obj, P = c.mo367.painel;
    const v = visorDe(T, o.id || '_x'); v.sig = ''; pintarVisor(v, relogio(), false); const m = new T.Mesh(new T.PlaneGeometry(P.w, P.h), v.mat); m.position.set(P.x, P.y, P.z); m.userData.semAssar = true; g.add(m);
    let prato = null, lamp = null; g.traverse((x) => { const p = x.userData && x.userData.parte; if (p === 'prato367') prato = x; else if (p === 'lampada367') lamp = x; });
    const N = 60, pos = new Float32Array(N * 3), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ color: 0xf4f6f8, size: 0.03, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true }));
    pts.frustumCulled = false; pts.visible = false; pts.userData.semAssar = true; pts.userData.semPick = true; g.add(pts);
    const dados = []; for (let i = 0; i < N; i++) { dados.push({ vida: -Math.random() * 3, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0 }); pos[i * 3 + 1] = -50; }
    NOS.set(o.id, { g, obj: o, prato, lamp, matLamp: c.mo367.matLamp, vapor: { pts, dados, cfg: c.mo367.vapor }, visor: v });
  }

  // ─────────────────────────── funcionamento ───────────────────────────
  const potW = (o) => { const m = String(o.modelo || ''); return (m === 'mo30' ? 1000 : m === 'embutir' ? 900 : 800) * (cfg(o).potencia / 100); };
  function portaAberta(o) { const n = NOS.get(o.id); if (n) { let k = null; n.g.traverse((x) => { const mv = x.userData && x.userData.odMovel; if (mv && mv.chave === 'porta') k = mv.k; }); if (k != null) return k > 0.5; } return !!(o.abertos && o.abertos.porta); }
  function iniciar(o, seg) {
    ac(); const r = rt(o.id);
    if (portaAberta(o)) { bip(2, 900, o); toast('🚪 Feche a porta para ligar (trava de segurança).', 'warn'); return false; }
    if (!energizado(o)) { bip(2, 900, o); toast('🔌 Sem energia: ligue o micro-ondas numa tomada energizada (até 2 m) ou marque "Funciona mesmo sem energia elétrica".', 'error'); return false; }
    if (seg) { r.restante = (r.rodando || r.pausado ? r.restante : 0) + seg; r.total = Math.max(r.total, r.restante); }
    if (r.restante <= 0) r.restante = 30;
    r.rodando = true; r.pausado = false; r.fim = 0; bip(1, 0, o); zumbido(true); return true;
  }
  function pausar(o) { const r = rt(o.id); if (!r.rodando) return; r.rodando = false; r.pausado = true; bip(1, 0, o); if (!algumRodando()) zumbido(false); }
  function cancelar(o) { const r = rt(o.id); r.rodando = false; r.pausado = false; r.restante = 0; r.fim = 0; bip(1, 0, o); if (!algumRodando()) zumbido(false); }
  function gravarCfg(o, patch) {
    if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(o.id, 'mo367', patch);
    else { o.mo367 = Object.assign({}, o.mo367 || {}, patch); try { const v = V3(); if (v && v._engine && v._engine.rebuildObjectIncremental) v._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }
  }
  function porConteudo(o, k) {
    if (k !== 'nada' && !portaAberta(o)) { toast('🚪 Abra a porta para pôr algo no prato.', 'warn'); return false; }
    const r = rt(o.id); if (k !== cfg(o).conteudo) { r.T = 25; r.aquecido = 0; }
    gravarCfg(o, { conteudo: k }); return true;
  }
  function alternarPorta(o) {
    const n = NOS.get(o.id); let alvo = null; if (n) n.g.traverse((x) => { if (x.userData && x.userData.odMovel && x.userData.odMovel.chave === 'porta') alvo = x; });
    const I = window.Interacao; if (alvo && I && I.alternarMovel) { I.alternarMovel(alvo); return; }
    /* sem acesso direto à animação: grava o estado e refaz */
    const ab = Object.assign({}, o.abertos || {}); ab.porta = !portaAberta(o); o.abertos = ab; if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id);
  }
  function relogio() { try { const TM = window.TimeManager; if (TM && TM.estado && TM.estado.hora != null) { const h = TM.estado.hora; return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); } } catch (e) { /* ignora */ } const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function textoVisor(o) { const r = rt(o.id); if (r.rodando) return mmss(r.restante); if (r.pausado) return Math.floor(performance.now() / 500) % 2 ? mmss(r.restante) : ''; if (r.fim && performance.now() - r.fim < 60000) return 'End'; return relogio(); }

  /** laço por quadro (EnvironmentTimeSystem.porQuadro) */
  let _t0 = performance.now();
  function quadro(dt) {
    const agora = performance.now(); dt = Math.min(0.1, dt || (agora - _t0) / 1000); _t0 = agora;
    NOS.forEach((n, id) => {
      if (!n.g.parent) { NOS.delete(id); return; }
      const o = n.obj, r = rt(id), f = cfg(o), C = CONTEUDO[f.conteudo] || CONTEUDO.nada;
      if (r.rodando) {
        if (portaAberta(o)) { pausar(o); toast('⏸ Porta aberta: o micro-ondas pausou.', 'info'); }
        else {
          r.restante -= dt; if (window.Acess376) Acess376.cont('mo:' + id, o, { rotulo: 'micro-ondas funcionando', cat: 'maquinas', forca: 0.5 }); 
          if (C.m > 0) { r.T = Math.min(100, r.T + potW(o) * 0.8 * dt / (C.m * C.c)); r.aquecido += dt; }
          if (r.restante <= 0) { r.rodando = false; r.restante = 0; r.fim = agora; bip(3, 0, o); if (!algumRodando()) zumbido(false); }
        }
      } else if (r.T > 25) r.T = 25 + (r.T - 25) * Math.exp(-dt / 600);   /* esfria devagar (constante de 10 min) */
      /* prato gira (≈ 5 rpm), luz interna, ventoinha */
      if (n.prato && r.rodando) n.prato.rotation.y += dt * TAU * 5 / 60;
      if (n.matLamp) n.matLamp.emissiveIntensity = r.rodando || portaAberta(o) ? 1.6 : 0;
      n.visor && pintarVisor(n.visor, textoVisor(o), r.rodando);
      /* vapor: acima de ~55 °C; mais quente = mais partículas; porta aberta = sai pela frente */
      const V = n.vapor, it = C.m > 0 ? Math.max(0, Math.min(1, (r.T - 55) / 40)) : 0; V.pts.visible = it > 0.02;
      if (V.pts.visible) {
        const ab = portaAberta(o), P = V.pts.geometry.attributes.position, cf = V.cfg; V.pts.material.opacity = 0.18 + it * 0.4;
        V.dados.forEach((d, i) => {
          d.vida -= dt;
          if (d.vida <= 0) { if (Math.random() > it * 0.9 + 0.05) { d.y = -50; P.setXYZ(i, 0, -50, 0); d.vida = 0.3 + Math.random(); return; } d.vida = 1.8 + Math.random() * 2.2; d.x = cf.x + (Math.random() - 0.5) * 0.04; d.z = cf.z + (Math.random() - 0.5) * 0.04; d.y = cf.y; d.vx = (Math.random() - 0.5) * 0.02; d.vz = (Math.random() - 0.5) * 0.02 + (ab ? 0.05 : 0); d.vy = 0.04 + Math.random() * 0.05; }
          d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
          if (!ab) { if (d.y > cf.topo) { d.y = cf.topo; d.vy = 0; d.vx *= 1.02; } if (d.z > cf.boca - 0.01) d.z = cf.boca - 0.01; }
          else if (d.z > cf.boca) d.vy += 0.03 * dt;
          P.setXYZ(i, d.x, d.y, d.z);
        });
        P.needsUpdate = true;
      }
    });
    atualizarJanela();
  }

  // ─────────────────────────── janela do aparelho ───────────────────────────
  let JAN = null;
  function abrirJanela(o) {
    ac(); const F = window.Ferr344; if (!F) return;
    if (JAN) try { JAN.fechar(); } catch (e) { /* ignora */ }
    const j = F.janela({ classe: 'mo367', titulo: '🍲 Micro-ondas', sub: o.nome || (o.modelo === 'mo30' ? '30 L inox' : '20 L'), largura: 420, aoFechar: () => { JAN = null; } }); JAN = j; j.obj = o;
    const ops = Object.keys(CONTEUDO).map((k) => '<option value="' + k + '">' + esc(CONTEUDO[k].rot) + '</option>').join('');
    j.corpo.innerHTML = '<div class="jLinha" style="justify-content:space-between"><b data-mo="visor" style="font:700 22px/28px monospace;height:28px;display:inline-block;box-sizing:content-box;background:#04110a;color:#4dff8a;padding:4px 10px;border-radius:6px;min-width:90px;text-align:center">--</b><span data-mo="estado" class="jDica"></span></div>'
      + '<h4>Tempo</h4><div class="jLinha"><button class="btn secondary sm" data-t="30">+30 s</button><button class="btn secondary sm" data-t="60">1 min</button><button class="btn secondary sm" data-t="120">2 min</button><button class="btn secondary sm" data-t="300">5 min</button>'
      + '<input type="text" data-mo="tempo" placeholder="m:ss" style="width:64px"><button class="btn secondary sm" data-a="definir">Definir</button></div>'
      + '<div class="jLinha"><span>Potência</span><select data-mo="pot"><option value="100">Alta (100 %)</option><option value="70">Média-alta (70 %)</option><option value="50">Média (50 %)</option><option value="30">Baixa / descongelar (30 %)</option></select></div>'
      + '<div class="jLinha"><button class="btn sm" data-a="iniciar">▶ Iniciar</button><button class="btn secondary sm" data-a="pausar">⏸ Pausar</button><button class="btn secondary sm" data-a="cancelar">⏹ Cancelar</button><button class="btn secondary sm" data-a="porta">🚪 Abrir/fechar a porta</button></div>'
      + '<h4>No prato</h4><div class="jLinha"><select data-mo="cont">' + ops + '</select><span data-mo="temp" class="jDica"></span></div>'
      + '<h4>Por dentro</h4><div class="jLinha"><label><input type="checkbox" data-mo="carc"> Sem a carcaça (mostra magnetron, transformador, placa, fusível, fios e motor do prato)</label></div>'
      + '<div class="jDica">E na porta abre/fecha; abrir a porta pausa o aquecimento. Acima de ~55 °C o conteúdo solta vapor.</div>';
    const q = (s) => j.corpo.querySelector(s);
    q('[data-mo="pot"]').value = String(cfg(o).potencia); q('[data-mo="cont"]').value = cfg(o).conteudo; q('[data-mo="carc"]').checked = !!cfg(o).semCarcaca;
    j.corpo.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { const r = rt(o.id); bip(1, 0, o); if (r.rodando) r.restante += +b.dataset.t; else { r.restante = (r.pausado ? r.restante : 0) + +b.dataset.t; r.pausado = true; } atualizarJanela(true); }));
    q('[data-a="definir"]').addEventListener('click', () => { const s = String(q('[data-mo="tempo"]').value || '').trim(), m = /^(\d+)(?::(\d{1,2}))?$/.exec(s); if (!m) { toast('Tempo em m:ss (ex.: 1:30) ou em segundos.', 'warn'); return; } const seg = m[2] != null ? +m[1] * 60 + +m[2] : +m[1]; const r = rt(o.id); r.restante = seg; if (!r.rodando) r.pausado = true; bip(1, 0, o); atualizarJanela(true); });
    q('[data-mo="pot"]').addEventListener('change', (e) => { o.mo367 = Object.assign({}, o.mo367 || {}, { potencia: +e.target.value }); bip(1, 0, o); });
    q('[data-a="iniciar"]').addEventListener('click', () => { iniciar(o, rt(o.id).restante > 0 ? 0 : 30); atualizarJanela(true); });
    q('[data-a="pausar"]').addEventListener('click', () => { pausar(o); atualizarJanela(true); });
    q('[data-a="cancelar"]').addEventListener('click', () => { cancelar(o); atualizarJanela(true); });
    q('[data-a="porta"]').addEventListener('click', () => { alternarPorta(o); setTimeout(() => atualizarJanela(true), 700); });
    q('[data-mo="cont"]').addEventListener('change', (e) => { if (!porConteudo(o, e.target.value)) e.target.value = cfg(o).conteudo; atualizarJanela(true); });
    q('[data-mo="carc"]').addEventListener('change', (e) => { gravarCfg(o, { semCarcaca: e.target.checked }); });
    atualizarJanela(true);
  }
  let _tJ = 0;
  function atualizarJanela(ja) {
    if (!JAN || !JAN.el.isConnected) return; const agora = performance.now(); if (!ja && agora - _tJ < 250) return; _tJ = agora;
    const o = JAN.obj, r = rt(o.id), C = CONTEUDO[cfg(o).conteudo] || CONTEUDO.nada, q = (s) => JAN.corpo.querySelector(s);
    const vis = q('[data-mo="visor"]'); if (vis) { const tv = textoVisor(o);   /* [369ª lote 8] "quando a porta abre, o display de tempo desaparece em vez de piscar, o que desloca os botões": a fase apagada do pisca trocava o texto por ' ' e o visor encolhia; agora o texto fica e só a cor dos dígitos pisca (o lugar do visor não muda) */
      if (tv) { vis.textContent = tv; vis.style.color = ''; } else { vis.textContent = mmss(r.restante); vis.style.color = 'transparent'; } }
    const est = q('[data-mo="estado"]'); if (est) est.textContent = (r.rodando ? 'Aquecendo — ' + Math.round(potW(o)) + ' W' : r.pausado ? 'Pausado' : r.fim && agora - r.fim < 60000 ? 'Pronto!' : 'Parado (mostra o relógio)') + (portaAberta(o) ? ' · porta aberta' : '') + (energizado(o) ? '' : ' · SEM ENERGIA');
    const t = q('[data-mo="temp"]'); if (t) t.textContent = C.m > 0 ? Math.round(r.T) + ' °C' + (r.T > 55 ? ' · soltando vapor' : '') + (r.aquecido ? ' · aquecido por ' + mmss(r.aquecido) : '') : '';
    const sc = q('[data-mo="cont"]'); if (sc && document.activeElement !== sc && sc.value !== cfg(o).conteudo) sc.value = cfg(o).conteudo;
  }

  // ─────────────────────────── painel de propriedades ───────────────────────────
  function painelExtra(o) {
    const f = cfg(o), ops = Object.keys(CONTEUDO).map((k) => '<option value="' + k + '"' + (k === f.conteudo ? ' selected' : '') + '>' + esc(CONTEUDO[k].rot) + '</option>').join('');
    return '<div class="map-panel-section mo367"><div class="map-panel-section-title">🍲 Micro-ondas</div>'
      + '<label class="map-panel-field"><span>No prato</span><select data-mo367="conteudo">' + ops + '</select></label>'
      + '<label class="map-panel-field"><span>Carcaça</span><select data-mo367="semCarcaca"><option value="0"' + (f.semCarcaca ? '' : ' selected') + '>Com a carcaça</option><option value="1"' + (f.semCarcaca ? ' selected' : '') + '>Sem a carcaça (vê-se o interior)</option></select></label>'
      + '<div style="font-size:11px;opacity:.75">No "Ver em 3D": E no aparelho abre o painel (tempo, potência, iniciar); E na porta abre/fecha.</div></div>';
  }
  function wireExtra(panel, o, ctx, salvarCampo) {
    panel.querySelectorAll('[data-mo367]').forEach((s) => s.addEventListener('change', () => { const k = s.dataset.mo367, v = k === 'semCarcaca' ? s.value === '1' : s.value; salvarCampo({ mo367: Object.assign({}, o.mo367 || {}, { [k]: v }) }); }));
  }

  // ─────────────────────────── registro ───────────────────────────
  function registrar() {
    const OD = window.ObjDet; if (!OD || !OD.registrar) return false; if (registrar.feito) return true; registrar.feito = true;
    OD.registrar('micro-ondas', { padrao: 'mo20', painelExtra, wireExtra, modelos: {
      mo20: { rotulo: 'Micro-ondas 20 L branco — 44 × 33 × 26 cm (800 W)', info: 'Funcional: E abre o painel (tempo, potência), E na porta abre/fecha; interior com magnetron, transformador, placa, fusível, motor do prato e luz', w: 0.44, d: 0.33, h: 0.26, build: (P, c) => microondas(P, c, {}), depois },
      mo30: { rotulo: 'Micro-ondas 30 L inox — 52 × 40 × 31 cm (1000 W)', info: 'Funcional, como o de 20 L', w: 0.52, d: 0.4, h: 0.31, build: (P, c) => microondas(P, c, { inox: true }), depois },
      embutir: { rotulo: 'Micro-ondas de embutir 25 L preto — 59,5 × 40 × 38 cm (900 W)', info: 'Para nicho de armário', w: 0.595, d: 0.4, h: 0.38, build: (P, c) => { c.cor = c.cor || 0x1f2023; microondas(P, c, {}); }, depois },
    } });
    return true;
  }
  function registrarE() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (registrarE.feito) return true; registrarE.feito = true;
    /* prioridade 19: logo abaixo das partes móveis (20) — E na PORTA abre/fecha; no resto do aparelho, o painel */
    I.registrar({ id: 'micro-ondas367', prioridade: 19, alvo(m) { if (!m.obj || m.obj.tipo !== 'micro-ondas' || m.dist > 2.6) return null; const r = rt(m.obj.id); return { rotulo: r.rodando ? 'ver o micro-ondas (aquecendo ' + mmss(r.restante) + ')' : 'usar o micro-ondas', executar: () => abrirJanela(m.obj) }; } });
    return true;
  }
  function ligarQuadro() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) return false; if (ligarQuadro.feito) return true; ligarQuadro.feito = true; E.porQuadro.push(quadro); return true; }
  let n = 0; (function tentar() { const a = registrar(), b = registrarE(), c = ligarQuadro(); if ((!a || !b || !c) && ++n < 200) setTimeout(tentar, 300); })();
  window.Microondas367 = { CONTEUDO, rt, iniciar, pausar, cancelar, porConteudo, abrirJanela, energizado, portaAberta, alternarPorta, _NOS: NOS, _quadro: quadro };
})();
